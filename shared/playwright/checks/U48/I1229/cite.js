// U48 claim check, chunk I1229 (incidentals of 2026-12-24 and 2026-12-25), OJS only: "Citation style" with no style
// the editor can format, and typing after "Cite" on "Body Text".
// Spec: docs/specs/U48-jats-and-body-text.md Rules 15, 17, 17a, register A28.
//
//   styles   "Additional Citation Formats" of the Citation Style Language window ticked as each set below, then
//            "Body Text" of an article never saved: the select, the citation, the "Cited" group, "Save", a reload,
//            "Export" › "Export to HTML" (the galley downloaded) and "Preview: PDF". Sets: AMA, ACS, Turabian alone;
//            the three together; none ticked; AMA and APA (control). And a text saved in "APA" before, opened with
//            AMA alone ticked.
//   typing   "Cite" pressed, then keys, each on a fresh page: at a paragraph's end, mid-sentence, after End, after
//            ArrowRight, after a click in the text, after a click past its end, Enter then a new paragraph, words
//            and then Enter and more words, at 60 ms
//            and at 250 ms a key; "Cite" pressed from the keyboard; then "Save" and a reload. In Chromium.
//   firefox  the first three legs of `typing` in Firefox (the session's cookies carried over).
//
// This is the only script of the rows; it seeds its own scratch journals and reads no other file. Twice each:
//   PART=styles PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK1 PROBE_RUN=r1 bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U48/I1229/cite.js
//   PART=typing, PART=firefox: the same line.  Facts in cite-facts-<part>[-<run>]-ojs.json; no assertions.
const {firefox} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag} = require('../../../probe');
const PARTS = (process.env.PART || 'styles,typing').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
process.on('unhandledRejection', (e) => console.log('[left over]', String(e.message || e).slice(0, 160)));
const flat = (s, n = 500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const {BodyTextPage} = require('../../../pages/JatsBodyTextPages.js');
    const {CitationStyleSettings} = require('../../../pages/ArticleLandingPages.js');
    const {BodyTextExport, ExportedGalleys} = require('../../../../../apps/ojs/playwright/pages/BodyTextExportPages.js');
    const step = async (part, name, fn, page) => {
        let v;
        try { v = (await fn()) ?? 'done'; } catch (e) {
            v = {FAILED: String(e.message || e).slice(0, 600)};
            if (page) await shot(page, `cite-${part}-${name}-failed`, {viewport: true}).catch(() => {});
        }
        record(`cite-facts-${part}`, {[name]: v}, {merge: true});
        console.log(`[${part}] ${name}: ${JSON.stringify(v).slice(0, 900)}`);
        return v;
    };
    const journal = async (prefix) => {
        const t = tag(prefix);
        const c = await app.api.createContext({
            tag: t, context: {name: 'Tidal Review', acronym: 'TR', contactName: 'Mia Manager', contactEmail: `${t}c@mail.test`},
            plugins: {citationstylelanguageplugin: {enabled: true}},
            users: [{username: `${t}mgr`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Alpha'}],
        });
        const J = c.path || t;
        const article = (k) => app.api.createSubmission({
            tag: `${t}${k}`, context: J, submitter: `${t}au`, title: `Tidal ${k}`,
            citationsRaw: ['Alpha, A. (2020). First reference.', 'Beta, B. (2021). Second reference.'], decisions: ['skipExternalReview', 'sendToProduction'],
        });
        return {t, J, article};
    };
    const pages = (page, J) => ({body: new BodyTextPage(page, new WorkflowPage(page, J)), frame: new WorkflowPage(page, J)});
    const readText = async (body) => ({
        text: await body.editorText(),
        paragraphs: (await body.paragraphs().allInnerTexts()).map((x) => flat(x)),
        citations: (await body.citations().allInnerTexts()).map((x) => flat(x)),
        unsaved: await body.unsavedBadge().isVisible(),
    });
    const refs = async (body) => {
        if (!(await body.referenceItems().first().isVisible())) await body.sectionHeading('references').click();
    };

    if (PARTS.includes('styles')) {
        const {t, J, article} = await journal('ik1sty');
        const S = {};
        for (const k of ['ama', 'acs', 'turabian', 'three', 'none', 'control', 'saved']) S[k] = await article(k);
        record('cite-seed-styles', {J, S});
        const {page, close} = await launch(app);
        page.on('dialog', (d) => d.accept().catch(() => {}));
        try {
            await signIn(page, `${t}mgr`, {contextPath: J});
            const {body, frame} = pages(page, J);
            const settings = new CitationStyleSettings(page, J);
            const tick = async (names) => {
                await settings.openPlugins();
                await settings.openSettings();
                const boxes = settings.additionalBoxes();
                const labels = await boxes.evaluateAll((els) => els.map((e) => (e.closest('label') || e.parentElement).textContent.replace(/\s+/g, ' ').trim()));
                for (let i = 0; i < labels.length; i++) await boxes.nth(i).setChecked(names.includes(labels[i]));
                const out = {offered: labels, primary: await settings.checkedPrimaryRadios().count()};
                await settings.save();
                await settings.openPlugins();
                await settings.openSettings();
                out.ticked = await boxes.evaluateAll((els) => els.filter((e) => e.checked).map((e) => (e.closest('label') || e.parentElement).textContent.replace(/\s+/g, ' ').trim()));
                return out;
            };
            const readStyle = async () => ({
                options: await body.citationStyle().locator('option').evaluateAll((os) => os.map((o) => ({label: o.textContent.trim(), selected: o.selected, disabled: o.disabled}))),
                greyed: await body.citationStyle().isDisabled(),
                headings: await body.referenceGroupHeadings().allInnerTexts(),
                items: (await body.referenceItems().allInnerTexts()).map((x) => flat(x, 160)),
            });
            const walk = async (k) => {
                await body.open(S[k].submissionId, S[k].publicationId);
                await sleep(1000);
                await refs(body);
                const out = {arrives: {...(await readStyle()), ...(await readText(body))}};
                if (!out.arrives.citations.length) {
                    await body.typeAtEnd('Text ');
                    await body.citeButton(body.referenceItems().first()).click();
                    await sleep(700);
                }
                await loc(page, 'Body Text › "References": the "Citation style" select', body.citationStyle());
                out.cited = {...(await readStyle()), ...(await readText(body))};
                record(`cite-styles-${k}`, await screen(page));
                await shot(page, `cite-styles-${k}`, {viewport: true});
                const saved = await body.save();
                out.save = {status: saved.status ? (typeof saved.status === 'function' ? saved.status() : saved.status) : (saved.response && saved.response.status()), label: saved.label};
                await sleep(800);
                await body.reload();
                await sleep(1000);
                await refs(body);
                out.reloaded = {...(await readStyle()), ...(await readText(body))};
                const exp = new BodyTextExport(page, frame);
                await exp.openPdfPreview().catch(async () => { out.previewRefused = flat((await screen(page)).text.dialog, 600); });
                if (!out.previewRefused) {
                    await sleep(1500);
                    out.preview = flat(await exp.previewBody().innerText(), 700);
                    await shot(page, `cite-styles-${k}-preview`, {viewport: true});
                }
                await body.open(S[k].submissionId, S[k].publicationId);
                await sleep(800);
                const answer = await exp.exportToHtml();
                out.html = {status: answer.status()};
                await sleep(1500);
                out.html.line = flat(await exp.status().innerText().catch(() => null));
                out.html.dialog = flat(await page.getByRole('dialog', {name: 'Error'}).last().innerText({timeout: 1000}).catch(() => null));
                if (answer.ok()) {
                    await frame.selectPage('Galleys');
                    await idle(page);
                    const file = await new ExportedGalleys(page, frame).downloadByLink('HTML');
                    const src = String(file.text || file.body || file.content || file.buffer || JSON.stringify(file));
                    out.html.file = flat(src.replace(/<style[\s\S]*?<\/style>/g, '').replace(/^[\s\S]*<body[^>]*>/, ''), 900);
                }
                return out;
            };
            // the text saved in "APA" while the plugin's settings are as they come
            await step('styles', 'saved-before', async () => {
                await body.open(S.saved.submissionId, S.saved.publicationId);
                await sleep(1000);
                await refs(body);
                await body.typeAtEnd('Text ');
                await body.citeButton(body.referenceItems().first()).click();
                await sleep(500);
                await body.citationStyle().selectOption({label: 'APA'});
                await sleep(700);
                const read = {...(await readStyle()), ...(await readText(body))};
                await body.save();
                await sleep(800);
                return read;
            }, page);
            for (const [k, names] of [['ama', ['AMA']], ['saved', null], ['acs', ['ACS']], ['turabian', ['Turabian']], ['three', ['ACS', 'AMA', 'Turabian']], ['none', []], ['control', ['AMA', 'APA']]]) {
                if (names) await step('styles', `${k}-ticked`, () => tick(names), page);
                await step('styles', k, () => walk(k), page);
            }
        } finally {
            await close();
        }
    }

    if (PARTS.includes('typing') || PARTS.includes('firefox')) {
        const {t, J, article} = await journal('ik1typ');
        const {page, close} = await launch(app);
        page.on('dialog', (d) => d.accept().catch(() => {}));
        const drive = async (pg, name, delay, fn) => {
            const s = await article(name.replace(/[^a-z0-9]/gi, ''));
            const {body} = pages(pg, J);
            await body.open(s.submissionId, s.publicationId);
            await sleep(1000);
            const type = (x) => pg.keyboard.type(x, {delay});
            const cite = async (n = 0) => { await refs(body); await body.citeButton(body.referenceItems().nth(n)).click(); await sleep(700); };
            const out = {};
            const read = async (k) => { out[k] = await readText(body); };
            await body.editor().click();
            await fn({body, type, cite, read, s, pg});
            await sleep(500);
            await read('end');
            out.caretIn = await pg.evaluate(() => {
                const root = document.querySelector('sciflow-editor');
                const sel = root && root.shadowRoot && root.shadowRoot.getSelection ? root.shadowRoot.getSelection() : document.getSelection();
                const n = sel && sel.anchorNode;
                const e = n && (n.nodeType === 1 ? n : n.parentElement);
                return e ? {tag: e.tagName, inCitation: !!e.closest('cite'), offset: sel.anchorOffset} : null;
            });
            record(`cite-typing-${name}`, await screen(pg));
            await shot(pg, `cite-typing-${name}`, {viewport: true});
            return {...out, id: s};
        };
        const legs = (pg, pre, delay) => ({
            [`${pre}paragraph-end`]: [delay, async ({type, cite, read}) => { await type('Start '); await cite(); await read('cited'); await type(' typed straight on'); await sleep(400); await read('typed'); }],
            [`${pre}mid-sentence`]: [delay, async ({type, cite, read, pg: p}) => { await type('One  two.'); for (let i = 0; i < 5; i++) { await p.keyboard.press('ArrowLeft'); await sleep(60); } await cite(); await read('cited'); await type(' mid'); }],
            [`${pre}enter`]: [delay, async ({type, cite, read, pg: p}) => { await type('Start '); await cite(); await read('cited'); await p.keyboard.press('Enter'); await type('Second paragraph'); }],
        });
        const more = {
            'typed-then-enter': [60, async ({type, cite, read, pg: p}) => { await type('Start '); await cite(); await type(' typed straight on'); await sleep(500); await read('typed'); await p.keyboard.press('Enter'); await type('Second para'); await sleep(300); await read('second'); await p.keyboard.press('Enter'); await type('Third para'); }],
            'end-key': [60, async ({type, cite, read, pg: p}) => { await type('Start '); await cite(); await read('cited'); await p.keyboard.press('End'); await type(' after End'); }],
            'arrow-right': [60, async ({type, cite, read, pg: p}) => { await type('Start '); await cite(); await read('cited'); await p.keyboard.press('ArrowRight'); await sleep(60); await type(' after arrow'); }],
            'click-in-text': [60, async ({body, type, cite, read, pg: p}) => { await type('Start '); await cite(); await read('cited'); const b = await body.paragraphs().first().boundingBox(); await p.mouse.click(b.x + 8, b.y + b.height / 2); await sleep(400); await type('X'); }],
            'click-past-end': [60, async ({body, type, cite, read, pg: p}) => { await type('Start '); await cite(); await read('cited'); const b = await body.paragraphs().first().boundingBox(); await p.mouse.click(b.x + b.width - 20, b.y + b.height / 2); await sleep(400); await type(' past the end'); }],
            'text-first': [60, async ({body, type, cite, read, pg: p}) => { await type('Start end.'); for (let i = 0; i < 4; i++) { await p.keyboard.press('ArrowLeft'); await sleep(60); } await cite(); await read('cited'); const b = await body.paragraphs().first().boundingBox(); await p.mouse.click(b.x + b.width - 20, b.y + b.height / 2); await sleep(400); await type(' More.'); }],
            'keyboard-cite': [60, async ({body, type, read, pg: p}) => { await type('Start '); await refs(body); const btn = body.citeButton(body.referenceItems().first()); await btn.focus(); await p.keyboard.press('Enter'); await sleep(700); await read('cited'); out_focus.push(await p.evaluate(() => document.activeElement.tagName)); await type(' after key'); }],
            'slow-250ms': [250, async ({type, cite, read}) => { await type('Start '); await cite(); await read('cited'); await type(' slowly'); }],
            'save-reload': [60, async ({body, type, cite, read}) => { await type('Start '); await cite(); await type(' lost words'); await sleep(300); await read('typed'); await body.save(); await sleep(900); await read('saved'); await body.reload(); await sleep(1000); await read('reloaded'); }],
            'no-cite-control': [60, async ({type}) => { await type('Start typed straight on'); }],
        };
        const out_focus = [];
        try {
            await signIn(page, `${t}mgr`, {contextPath: J});
            if (PARTS.includes('typing')) for (const [name, [delay, fn]] of Object.entries({...legs(page, '', 60), ...more})) await step('typing', name, () => drive(page, name, delay, fn), page);
            if (PARTS.includes('typing')) await step('typing', 'keyboard-cite-focus', async () => out_focus);
            if (PARTS.includes('firefox')) await step('typing', 'firefox', async () => {
                const ff = await firefox.launch();
                try {
                    const c = await ff.newContext({baseURL: new URL(page.url()).origin, storageState: await page.context().storageState(), viewport: {width: 1280, height: 900}});
                    const fp = await c.newPage();
                    const res = {version: ff.version()};
                    for (const [name, [delay, fn]] of Object.entries(legs(fp, 'firefox-', 60))) res[name] = await drive(fp, name, delay, fn).catch((e) => ({FAILED: String(e.message).slice(0, 300)}));
                    return res;
                } finally { await ff.close(); }
            });
        } finally {
            await close();
        }
    }
});
