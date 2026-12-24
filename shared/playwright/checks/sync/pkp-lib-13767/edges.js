// PR review check — pkp/pkp-lib#13767 round 8, two edges of the PDF's References: LEGS=lang (item 6: submission
// languages the application is not translated into) and LEGS=ama (item 7: a journal offering only a style the
// editor leaves out). One leg per process; facts only, the reader judges.
//   LEGS=ama PROBE_FEATURE=pr-13767 PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-13767/edges.js
const {forEachApp, launch, signIn, shot, record, screen, idle, tag, apiAs, sql} = require('../../../probe');
const LEG = process.env.LEGS;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1200) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
forEachApp(async (app) => {
    const P = '../../../pages/';
    const {WorkflowPage} = require(P + 'WorkflowPage.js');
    const {BodyTextPage} = require(P + 'JatsBodyTextPages.js');
    const fact = (k, v) => { record(`facts-${LEG}`, {[k]: v}, {merge: true}); console.log(`[${LEG}]`, k, JSON.stringify(v).slice(0, 1800)); };
    const p = tag('rr137678');
    const langs = LEG === 'lang' ? ['en', 'sw', 'et'] : ['en'];
    const LP = require(P + 'LanguagesPages.js');
    const j = await app.api.createContext({tag: p, context: {name: `RR13767 ${p}`, acronym: 'RRC', contactName: 'PR Contact', contactEmail: `${p}c@mail.test`, supportedLocales: ['en'], supportedSubmissionLocales: ['en']},
        plugins: {citationstylelanguageplugin: {enabled: true}},
        users: [{username: `${p}mgr`, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'}, {username: `${p}au`, roles: ['author'], givenName: 'Ava', familyName: 'Author'}]});
    const J = j.path || p;
    const r = await app.api.createSubmission({tag: `${p}s`, context: J, submitter: `${p}au`, title: `RR13767 ${p}`, citationsRaw: ['Alpha, A. (2020). First reference title.', 'Beta, B. (2021). Second reference title.'], decisions: ['skipExternalReview', 'sendToProduction']});
    const {page, close} = await launch(app);
    try {
        await signIn(page, `${p}mgr`);
        const frame = new WorkflowPage(page, J);
        const body = new BodyTextPage(page, frame);
        const preview = async (name) => {
            await page.getByRole('button', {name: 'Export', exact: true}).click();
            await page.getByRole('menuitem', {name: 'Preview: PDF'}).click();
            await sleep(3000);
            const open = await page.locator('.body-text-pdf-preview').isVisible();
            const out = {previewOpen: open};
            if (open) out.section = await page.frameLocator('.body-text-pdf-preview iframe').first().locator('section.body-text-bibliography').innerText({timeout: 5000}).then(flat).catch((e) => flat(e.message, 200));
            const dialogs = page.getByRole('dialog', {name: 'Error'});
            out.error = await dialogs.count() ? flat(await dialogs.last().innerText()) : null;
            fact(name, out);
            await shot(page, name, {viewport: true});
            return open;
        };
        const cite = async () => {
            await body.typeAtEnd('Text ');
            if (!(await body.referenceItems().first().isVisible())) await body.sectionHeading('references').click();
            await body.citeButton(body.referenceItems().first()).click();
            await sleep(700);
        };
        if (LEG === 'lang') {
            const tab = new LP.JournalLanguagesTab(page, J);
            await tab.goto();
            const win = await tab.openAddRemove();
            for (const l of ['sw', 'et']) await win.box(l).check();
            fact('add', (await win.save()).status());
            await idle(page); await sleep(800);
            for (const l of ['sw', 'et']) { const o = await tab.pressSubmission(l, 'submissionLocale').catch((e) => ({alerts: flat(e.message, 300)})); fact(`tick-${l}`, {status: o.response && o.response.status(), alerts: o.alerts}); }
            await shot(page, 'languages', {viewport: true});
            fact('supported', sql(app, `select setting_name, setting_value from journal_settings s join journals j using (journal_id) where j.path='${J}' and setting_name like 'supported%'`));
        }
        if (LEG === 'ama') {
            const row = sql(app, `select context_id from (select ${app.contextTables ? app.contextTables.id : 'journal_id'} as context_id from journals where path='${J}') x`).trim();
            fact('context', row);
            await body.open(r.submissionId, r.publicationId);
            await cite();
            fact('stylesBefore', await body.citationStyle().locator('option').allInnerTexts());
            fact('citesBefore', await body.citations().allInnerTexts());
            await preview('preview-control');
            await page.goto(app.url(`/index.php/${J}/management/settings/website#plugins`));
            await idle(page);
            await page.locator('#plugins-button').click();
            await idle(page);
            const tr = page.locator('tr[id*="citationstylelanguageplugin"]').first();
            await tr.waitFor({timeout: 30000});
            await tr.locator('a.show_extras').click();
            await page.locator('a[id*="citationstylelanguageplugin-settings"]').first().click();
            const boxes = page.locator('input[name="enabledCitationStyles[]"]');
            await boxes.first().waitFor({timeout: 30000});
            await sleep(800);
            for (const b of await boxes.all()) await b.setChecked((await b.inputValue()) === 'ama');
            await shot(page, 'plugin-settings', {viewport: true});
            const form = page.locator('form').filter({has: boxes.first()});
            await form.locator('button[type="submit"], button.submitFormButton').first().click();
            await idle(page); await sleep(800);
            fact('setting', sql(app, `select setting_value from plugin_settings where plugin_name='citationstylelanguageplugin' and context_id=${row} and setting_name='enabledCitationStyles'`));
        }
        await body.open(r.submissionId, r.publicationId);
        if (LEG === 'lang') {
            const names = await body.languageButtons().allInnerTexts();
            fact('languages', names);
            for (const n of names) {
                if (!(await body.pressedLanguage().innerText()).includes(n)) await body.chooseLanguage(flat(n));
                await body.citationStyle().waitFor({state: 'attached'});
                await sleep(800);
                await cite();
                await preview(`preview-${flat(n).split(' ')[0]}`);
                fact(`save-${n}`, null);
                await page.locator('.body-text-pdf-preview button').first().click().catch(() => {});
                await body.open(r.submissionId, r.publicationId);
            }
            for (const l of langs) {
                const a = await (await apiAs(page, 'GET', `submissions/${r.submissionId}/publications/${r.publicationId}/bodyText?contentLocale=${l}`)).json();
                fact(`api-${l}`, a.bibliographyHeading);
            }
        } else {
            await sleep(1500);
            const html = [];
            page.on('response', (q) => { if (/\/bodyText/.test(q.url()) && q.request().method() !== 'GET') html.push(q.status()); });
            await cite();
            fact('stylesAfter', {options: await body.citationStyle().locator('option').allInnerTexts(), disabled: await body.citationStyle().isDisabled(), refs: flat(await body.section('references').innerText(), 400)});
            fact('citesAfter', await body.citations().allInnerTexts());
            const ok = await preview('preview-ama');
            if (!ok) {
                await page.getByRole('dialog', {name: 'Error'}).last().getByRole('button', {name: 'OK'}).click().catch(() => {});
                await sleep(800);
                await page.getByRole('button', {name: 'Export', exact: true}).click();
                await page.getByRole('menuitem', {name: 'Export to HTML'}).click();
                await sleep(3000);
                fact('exportHtml', {statuses: html, line: flat(await page.locator('.sciflow-body-text__document-bar p[role="status"]').innerText().catch(() => null))});
            }
        }
    } catch (e) { fact('scriptError', flat(e.stack, 900)); await shot(page, `err-${LEG}`, {viewport: true}).catch(() => {}); } finally { await close(); }
});
