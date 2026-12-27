// U13 on stable-3_5_0, claim check chunk K4: "How to Cite" and the "Citation Style Language" settings window
// (spec lines/stable-3_5_0/docs/specs/U13-article-landing-page-and-reading.md: Fields 148–169, Rules 15–16, Settings 4–5, the
// "citation settings" side effect; register A7, A8, A9, A14, retired OJS1, OJS11; notes h, i, o, q11, q12, q19, q26).
//
// Scratch contexts per app and run (tag u13k4<run>): …d a new journal (server) as it comes, English and French; …r the plugin on and a role of the
// author level added before the settings window was ever saved ("Essayist"; {OPS} "Interpreter" too); …p the plugin on, unpublished items;
// …x the plugin and DOIs on. OMP: …d alone (a press with the plugin off, one book), the control for A7, A8, A9 and the contributor boxes.
// PART= one or more of (comma separated; default all, this order; `seed` writes outFile('k4-seed.json'), which the others read; every part but
// `window`, `keys` and `doi` changes its context once, so running it again needs a new seed, that is another PROBE_RUN):
//   seed      contexts, users, submissions
//   window    …d: the plugin's row off and on, the page without and with the block; the window as it opens; "Cancel", "Close" (the question refused, then
//             accepted) and leaving the page after a change; "Close" with nothing changed
//   formats   …d: A (long title, one version), D (2024-03-01, pages 12-34, then a second version today), G (2026-03-01, then today), E (both versions
//             today), M (markup, an ampersand and accents in the title): all eleven formats, both files, a reload, the older versions, the French page; R and R2 (Cyrillic titles, over and under 60 bytes): the files' names
//   keys      …d: the list by keyboard: the region's accessibility, where the focus goes, Escape, a press outside the list
//   masthead  …d: a new name and abbreviation saved on Settings › Journal (Server) › "Masthead", then the abbreviation emptied; A after each
//   effects   …d: IEEE first, "MLA" and the RIS file alone, "London, U.K."; every format with London, then Paris; no download; no format; neither;
//             the plugin off ("Cancel", then "OK") and on again
//   roles     …r: T (an Author, a Translator {OJS}, an Essayist): cited with the window never saved, saved untouched, and after each change of the boxes; a role
//             made on Settings › Users & Roles after the save, and T2 with a contributor in it
//   preview   …p: the Journal Manager: "MLA" and both files on the preview of each unpublished item of the seed
//   doi       …x: the address a citation prints when the article has a DOI
//   omp       a press: the book page's formats and files, the window, no format ticked, no contributor box ticked
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U13-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U13-stable-3_5_0/K4/k4.js
// Facts: k4-facts-<run>-<app>.json; each screen k4-<label>-<run>-<app>.json / .png; the parts that died: k4-summary. No assertions.
const fs = require('fs'); const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, serverLog} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'window', 'formats', 'keys', 'masthead', 'effects', 'roles', 'preview', 'doi', 'omp'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
for (const p of PARTS) if (!ALL.includes(p)) throw new Error(`no part ${p}`);
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FIRST = '2024-03-01'; const SPRING = '2026-03-01';
const STYLES = {ABNT: 'associacao-brasileira-de-normas-tecnicas', ACM: 'acm-sig-proceedings', ACS: 'acs-nano', AMA: 'ama', APA: 'apa', Chicago: 'chicago-author-date', Harvard: 'harvard-cite-them-right',
    IEEE: 'ieee', MLA: 'modern-language-association', Turabian: 'turabian-fullnote-bibliography', Vancouver: 'vancouver'};
const EVERY = Object.keys(STYLES);

/** The "How to Cite" block of the page on screen, as data. */
const BLOCK = () => {
    const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null); const v = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const o = {h1: t(document.querySelector('h1')), tab: document.title, notices: [...document.querySelectorAll('.cmp_notification')].map(t)};
    const c = document.getElementById('citationOutput'); if (!c) return {...o, present: false, headings: [...document.querySelectorAll('h2, h3')].map(t).filter((x) => /cite|citer/i.test(x))};
    const block = c.closest('.item.citation') || c.closest('.item'); const list = document.getElementById('cslCitationFormats'); const btn = document.querySelector('[aria-controls="cslCitationFormats"]');
    const uls = list ? [...list.querySelectorAll('ul')] : []; const links = (u) => [...u.querySelectorAll('a')].map((a) => ({text: t(a) || a.textContent.replace(/\s+/g, ' ').trim(), shown: v(a), href: (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}));
    const dl = uls.find((u) => u.querySelector('a[href*="/download/"]')); const st = uls.find((u) => u.querySelector('[data-load-citation]'));
    return {...o, present: true, heading: t(block && block.querySelector('h2, h3')), citation: t(c), html: c.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 1500), links: [...c.querySelectorAll('a')].map((a) => `${t(a)} -> ${a.getAttribute('href')}`),
        number: [...c.querySelectorAll('.csl-left-margin')].map((e) => ({text: e.textContent, shown: v(e)})), region: {role: c.getAttribute('role'), live: c.getAttribute('aria-live'), label: c.getAttribute('aria-label')},
        button: btn ? {text: t(btn), expanded: btn.getAttribute('aria-expanded'), shown: v(btn)} : null, listShown: v(list), formats: st ? links(st).map((x) => x.text) : [], downloadHeading: list ? [...list.querySelectorAll('.label')].map((x) => x.textContent.trim()) : [],
        downloads: dl ? links(dl).map((x) => x.text) : [], opacity: c.style.opacity};
};
const WF = () => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'); const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]'); const root = header && (header.closest('[role=dialog]') || header.parentElement); if (!root) return {panel: false};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`); const prim = q('primary-items');
    return {left: txt(q('controls-left')), right: q('controls-right') && [...q('controls-right').querySelectorAll('button, a')].filter(vis).map(txt), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')),
        fields: prim && [...prim.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(vis).map((x) => `${x.name || x.id}=${/checkbox|radio/.test(x.type) ? x.checked : x.value}`), primary: prim && txt(prim).slice(0, 900), menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' '))};
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs'; const isOPS = app.name === 'ops'; const isOMP = app.name === 'omp';
    const PUBLISH = isOPS ? 'Post' : 'Publish'; const ENTRY = isOPS ? 'Preprint entry' : 'Issue'; const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const TA = 'Title & Abstract';
    const seedFile = outFile('k4-seed.json'); const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k4 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 300)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 8).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        fact(name, o); record('k4-facts', facts, {merge: true}); record('k4-summary', parts, {merge: true});
    }
    const NAME = isOPS ? 'Harbour Quay Preprints' : isOMP ? 'Harbour Quay Press' : 'Harbour Quay Review';

    if (on('seed')) await sect('seed', async (o) => {
        const t = tag(`u13k4${RUN}`); const S = {t, subs: {}};
        const people = {mgr: ['manager', 'Mia', 'Manager'], se: ['sectionEditor', 'Sam', 'Section'], sx: ['sectionEditor', 'Sue', 'Second'], au: ['author', 'Ada', 'Quillfeather'], rd: ['reader', 'Rae', 'Reader'],
            ...(isOJS ? {ed: ['editor', 'Eve', 'Editor'], ca: ['copyeditor', 'Cal', 'Copy'], cx: ['copyeditor', 'Cid', 'Copytwo'], sm: ['subscriptionManager', 'Sol', 'Subscriptions']} : {}), ...(isOPS ? {eb: ['editorialBoardMember', 'Edna', 'Board']} : {})};
        const mkCtx = async (c, spec, who = Object.keys(people)) => {
            const p = `${t}${c}`;
            await app.api.createContext({tag: p, users: who.map((k) => ({username: `${p}${k}`, roles: [people[k][0]], givenName: people[k][1], familyName: people[k][2]})),
                ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), // a section with no word limit stored makes "Title & Abstract" answer 500 (NOTES.md)
                ...(isOJS ? {issues: [{volume: 1, number: 2, year: 2026, published: true}, {volume: 9, number: 9, year: 2031}]} : {}),
                ...spec, context: {name: NAME, acronym: 'HQR', country: 'CA', contactName: 'Pat Principal', contactEmail: `${p}pc@mail.test`, ...(spec.context || {})}});
        };
        const csl = {plugins: {citationstylelanguageplugin: {enabled: true}}}; const two = ['en', 'fr_CA'];
        const mk = async (c, k, title, spec) => {
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: `${t}${c}`, submitter: `${t}${c}au`, title, abstract: 'A short abstract.', ...spec}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId, title: title.en || title}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 500)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S.subs[k]));
        };
        if (isOMP) { await mkCtx('d', {}, ['mgr', 'au']); await mk('d', 'B', 'Kestrels of the northern ridge', {published: true}); } else {
            const prod = isOJS ? {decisions: ['skipExternalReview', 'sendToProduction']} : {}; const live = {...prod, published: true, ...(isOJS ? {issue: {volume: 1, number: 2, year: 2026}} : {})};
            await mkCtx('d', {context: {supportedLocales: two, supportedFormLocales: two, supportedSubmissionLocales: two}});
            await mk('d', 'A', 'Kestrel migration corridors along the northern ridge and their seasonal shifts', {...live, subtitle: 'A field study', galleys: [{label: 'PDF', file: PDF}], keywords: ['kestrel', 'ridge']});
            await mk('d', 'D', 'Tidal patterns first', {...prod}); await mk('d', 'G', 'Gannet counts first', {...live, datePublished: SPRING}); await mk('d', 'E', 'Eider counts first', {...live});
            await mk('d', 'M', 'Études & relevés: the <i>Zostera</i> meadows of Pårup, their "edge" and the café where señor Ünal ate', {...live});
            await mk('d', 'R', 'Сезонные миграции пустельги вдоль северного хребта', {...live}); await mk('d', 'R2', 'Сезонные миграции пустельги', {...live}); // the 60th byte of R's title falls inside a letter
            const essay = [{key: 'essay', level: 'author', name: 'Essayist', abbrev: 'ES'}, ...(isOPS ? [{key: 'interp', level: 'author', name: 'Interpreter', abbrev: 'IN'}] : [])];
            await mkCtx('r', {...csl, customRoles: essay}, ['mgr', 'au']); await mk('r', 'T', 'Reed beds in translation', {...prod}); await mk('r', 'T2', 'Reed beds annotated', {...prod});
            await mkCtx('p', {...csl}); const se = {username: `${t}pse`, role: 'sectionEditor'};
            await mk('p', 'U1', 'Not published yet', {...prod, participants: [se]});
            if (isOJS) {
                await mk('p', 'SC', 'Scheduled for later', {...prod, published: true, issue: {volume: 9, number: 9, year: 2031}, participants: [se]});
            }
            await mk('p', 'NV', 'Published then revised', {...live, datePublished: FIRST, participants: [se]});
            await mkCtx('x', {...csl, enableDois: true, doiPrefix: '10.1234', doiVersioning: true, doiCreationTime: 'publication', enabledDoiTypes: ['publication']}, ['mgr', 'au']);
            await mk('x', 'X', 'Oystercatchers with a DOI', {...live});
        }
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(facts, {ids: S}); o.subs = S.subs;
        note(`K4 [${app.name}] ${RUN}: scratch contexts ${t}${isOMP ? '{d}' : '{d,r,p,x}'}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8')); const ctx = (k) => `${S.t}${S.subs[k].ctx}`; const lines = (q) => String(sql(app, q)).split('\n');
    const view = isOPS ? 'preprint/view' : isOMP ? 'catalog/book' : 'article/view'; const pubPath = (k, rest = '', l = 'en') => `/index.php/${ctx(k)}/${l ? `${l}/` : ''}${view}/${S.subs[k].id}${rest}`;
    const {page, close} = await launch(app); const guest = await launch(app); const other = await launch(app);
    const asked = []; let answer = 'accept'; const bad = [];
    for (const [p, who] of [[page, 'editor'], [guest.page, 'visitor'], [other.page, 'other']]) {
        p.on('dialog', async (d) => { asked.push(`${who} ${d.type()}: ${d.message().slice(0, 160)} -> ${answer}`); await (answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {}); });
        p.on('response', (r) => { if (r.status() >= 400) bad.push(`${who} ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 180)}`); });
    }
    const slog = serverLog(app); const from = slog.mark();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    const as = async (who, c, pg = page) => { await signIn(pg, who === 'admin' ? 'admin' : `${S.t}${c}${who}`, {contextPath: `${S.t}${c}`}); await idle(pg); };
    async function snap(label, extra, pg = page) { const s = await screen(pg).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`k4-${label}`, {...s, info: extra}); await shot(pg, `k4-${label}`).catch(() => {}); return s; }

    // ---- the workflow ----------------------------------------------------------------------------------------------------
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]'); const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`); const top = () => page.getByRole('dialog').last();
    async function wsnap(label) { const i = await page.evaluate(WF).catch((e) => ({error: String(e.message)})); const s = await snap(label, i); return {...i, notices: s.notices, dialog: flat(s.text && s.text.dialog, 300)}; }
    async function openAt(k, entry, label) {
        for (let n = 1; ; n++) { // on a busy fleet the panel can redraw under the press: open it again
            await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx(k)}/en/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`));
            try {
                await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 40000}); await wait(800);
                const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last(); if (!(await l.count())) throw new Error(`no menu entry ${entry}: ${JSON.stringify((await page.evaluate(WF)).menu)}`);
                await l.click({timeout: 10000}); await wait(900); return await wsnap(label);
            } catch (e) { if (n === 3) throw e; console.log(`[k4] ${label}: opened again (${flat(e.message, 80)})`); }
        }
    }
    async function right(name, label) {
        const b = region('controls-right').getByRole('button', {name: isOJS && name === PUBLISH ? /^(Publish|Schedule For Publication)$/ : new RegExp(`^${esc(name)}$`)}); await b.first().waitFor({timeout: 15000}).catch(() => {});
        if (!(await b.count())) throw new Error(`no button ${name}: ${JSON.stringify((await page.evaluate(WF)).right)}`); await b.first().click({timeout: 8000}); await wait(1300); return wsnap(label);
    }
    const save = async (label) => { await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1800); return wsnap(label); };
    const db = (k) => lines(`select version, publication_id, status, coalesce(date_published::text,'-') from publications where submission_id=${S.subs[k].id} order by publication_id`);
    const pubOf = (k, n) => (db(k).map((r) => r.split('|')).find((r) => Number(r[0]) === n) || [])[1];
    async function publish(k, label) {
        await openAt(k, TA, `${label}-ta`); await right(PUBLISH, `${label}-press`);
        const sel = top().locator('select[name="issueId"]');
        if (isOJS && (await sel.count())) { const v = await sel.locator('option').evaluateAll((os) => (os.find((x) => x.textContent.includes('Vol. 1 ')) || {}).value); await sel.selectOption(v); await top().locator('.pkpFormPage__footer button').last().click(); await wait(2200); }
        await page.locator('.pkpWorkflow__publishModal').last().locator('.pkpFormPage__footer button').last().click({timeout: 8000}); await wait(2200); await wsnap(`${label}-after`); return db(k);
    }
    async function create(k, label) { await openAt(k, TA, `${label}-ta`); await right('Create New Version', `${label}-ask`); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); await wsnap(`${label}-created`); return db(k); }
    async function retitle(k, text, label) {
        await openAt(k, TA, `${label}-title`); const f = region('primary-items').locator('iframe[id*="title-control-en"]').first(); const id = (await f.getAttribute('id')).replace(/_ifr$/, ''); await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: 30000});
        await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(text); await page.waitForTimeout(300); return (await save(`${label}-title-saved`)).notices;
    }
    async function entry(values, k, label) {
        await openAt(k, ENTRY, `${label}-entry`);
        for (const [name, value] of Object.entries(values)) { const f = region('primary-items').locator(`[name="${name}"]`).first(); if (!(await f.count())) return {missing: name, fields: (await page.evaluate(WF)).fields}; await f.fill(value); await f.blur(); }
        const s = await save(`${label}-entry-saved`); return {fields: s.fields, db: db(k)};
    }
    async function contributor(k, givenName, familyName, role, label) {
        await openAt(k, 'Contributors', `${label}-list`); await region('primary-items').getByRole('button', {name: 'Add Contributor', exact: true}).click();
        const f = page.locator('[data-cy="active-modal"]').filter({has: page.locator('[name="givenName-en"]')}); await f.locator('[name="givenName-en"]').waitFor({timeout: 30000}); await wait(500);
        await f.locator('[name="givenName-en"]').fill(givenName); if (familyName) await f.locator('[name="familyName-en"]').fill(familyName); await f.locator('[name="email"]').fill(`${givenName.toLowerCase()}${S.t}@mail.test`); await f.locator('select[name="country"]').selectOption('CA');
        const roles = (await f.locator('input[name="userGroupId"]').evaluateAll((els) => els.map((e) => `${(e.closest('label') || e.parentElement).innerText.trim()}=${e.checked}`)));
        await f.getByRole('radio', {name: role, exact: true}).check(); await snap(`${label}-form`, {roles}); await f.getByRole('button', {name: 'Save', exact: true}).click(); await f.waitFor({state: 'detached', timeout: 30000}); await wait(800);
        const s = await wsnap(`${label}-added`); return {roles, list: flat(s.primary, 500)};
    }

    // ---- the plugin's row and window ----------------------------------------------------------------------------------------
    const csl = () => page.locator('#pluginGridContainer tr.gridRow[id$="-row-citationstylelanguageplugin"]'); const under = () => page.locator('#pluginGridContainer tr[id$="-row-citationstylelanguageplugin"] + tr');
    async function plugins(c = 'd') { await page.goto(app.url(`/index.php/${S.t}${c}/en/management/settings/website`)); await idle(page); await page.locator('#plugins-button').first().click(); await csl().waitFor({timeout: 30000}); await wait(500); }
    async function row() {
        const o = {text: flat(await csl().innerText()), ticked: await csl().getByRole('checkbox').first().isChecked()}; const x = csl().locator('a.show_extras').first();
        if (await x.count()) { await x.click(); await page.waitForTimeout(500); o.under = (await under().locator('a').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.innerText.trim()))).filter(Boolean); await csl().locator('a.hide_extras').first().click().catch(() => {}); } else o.under = 'no arrow'; return o;
    }
    /** Press the row's box; `reply` answers the question an untick asks. */
    async function tick(label, reply = 'OK') {
        const o = {before: await csl().getByRole('checkbox').first().isChecked()}; const n = asked.length; await csl().getByRole('checkbox').first().click({noWaitAfter: true}); await page.waitForTimeout(900);
        const d = page.locator('[role="dialog"]:visible').last(); if (await d.count()) { o.question = flat(await d.innerText(), 300); await snap(`${label}-question`); await d.getByRole('button', {name: reply, exact: true}).click(); }
        await wait(1200); const s = await snap(label); o.notices = s.notices; o.asked = asked.slice(n); o.after = await csl().getByRole('checkbox').first().isChecked(); return o;
    }
    const form = () => page.locator('#citationStyleLanguageSettingsForm');
    async function openWin(c = 'd') {
        await plugins(c); await csl().locator('a.show_extras').first().click(); await page.waitForTimeout(500); await under().getByRole('link', {name: 'Settings', exact: true}).first().click();
        await form().locator('input[name="publisherLocation"]').waitFor({timeout: 30000}); await wait(600);
    }
    const winState = () => form().evaluate((root) => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const lab = (i) => t(root.querySelector(`label[for="${i.id}"]`) || i.closest('label')); const boxes = (n) => [...root.querySelectorAll(`input[name="${n}"]`)]; const d = root.closest('[role=dialog]');
        const tick = (n) => ({ticked: boxes(n).filter((i) => i.checked).map(lab), not: boxes(n).filter((i) => !i.checked).map(lab)});
        return {title: t(d && d.querySelector('h1, h2')), primary: tick('primaryCitationStyle'), formats: tick('enabledCitationStyles[]'), downloads: tick('enabledCitationDownloads[]'), authors: tick('groupAuthor[]'), translators: tick('groupTranslator[]'), editors: tick('groupEditor[]'), chapterAuthors: tick('groupChapterAuthor[]'),
            location: root.querySelector('input[name="publisherLocation"]').value, required: root.querySelectorAll('[required], .required, .req').length, buttons: [...root.querySelectorAll('button, a')].filter((b) => b.offsetParent !== null).map(t).filter(Boolean), text: t(root)};
    });
    const LISTS = {primary: 'primaryCitationStyle', formats: 'enabledCitationStyles[]', downloads: 'enabledCitationDownloads[]', authors: 'groupAuthor[]', translators: 'groupTranslator[]', editors: 'groupEditor[]', chapterAuthors: 'groupChapterAuthor[]'};
    /** set: {primary: 'IEEE', formats: [labels], downloads: [labels], authors: [labels], translators: [labels], location}: each named list is left with exactly the labels given. */
    async function fill(set) {
        for (const [k, v] of Object.entries(set)) {
            if (k === 'location') { await form().locator('input[name="publisherLocation"]').fill(v); await form().locator('input[name="publisherLocation"]').blur(); continue; }
            for (const b of await form().locator(`input[name="${LISTS[k]}"]`).all()) {
                const l = await b.evaluate((i) => { const root = i.closest('form'); return (root.querySelector(`label[for="${i.id}"]`) && i.id && root.querySelectorAll(`[id="${i.id}"]`).length === 1 ? root.querySelector(`label[for="${i.id}"]`) : i.closest('label')).innerText.trim(); });
                if (k === 'primary') { if (l === v) await b.check(); } else if ((await b.isChecked()) !== v.includes(l)) await b.click();
            }
        }
    }
    async function ok(set, label, c = 'd') {
        await openWin(c); await fill(set); const o = {filled: await winState()}; delete o.filled.text; await snap(`${label}-filled`); const n = asked.length;
        const r = page.waitForResponse((x) => x.request().method() === 'POST' && /save=(1|true)/.test(x.url()), {timeout: 20000}).catch(() => null); await form().getByRole('button', {name: 'OK', exact: true}).click(); const resp = await r; await wait(1300);
        const s = await snap(`${label}-saved`); o.status = resp && resp.status(); o.open = await form().isVisible().catch(() => false); o.notices = s.notices; o.asked = asked.slice(n);
        await openWin(c); o.again = await winState(); delete o.again.text; await snap(`${label}-reopened`, o.again); return o;
    }

    // ---- the item's page ----------------------------------------------------------------------------------------------------
    async function open(address, label, pg = guest.page) { const r = await pg.goto(app.url(address)); await idle(pg); await pg.waitForTimeout(300); const b = await pg.evaluate(BLOCK); await snap(label, {block: b, status: r && r.status()}, pg); return {status: r && r.status(), at: rel(pg.url()), ...b}; }
    const btn = (pg) => pg.locator('[aria-controls="cslCitationFormats"]').first();
    const unfold = async (pg) => { if ((await btn(pg).getAttribute('aria-expanded')) !== 'true') { await btn(pg).click(); await pg.waitForTimeout(250); } };
    const cited = async (pg) => flat(await pg.locator('#citationOutput').innerText(), 1500);
    async function choose(name, pg = guest.page) {
        await unfold(pg); const was = await cited(pg); const at = pg.url();
        const w = pg.waitForResponse((r) => /citationstylelanguage\/get/.test(r.url()), {timeout: 15000}).catch(() => null); await pg.locator('#cslCitationFormats [data-load-citation]').filter({hasText: new RegExp(`^\\s*${esc(name)}\\s*$`)}).click(); const r = await w; await idle(pg); await pg.waitForTimeout(500);
        const b = await pg.evaluate(BLOCK); return {citation: b.citation, status: r && r.status(), changed: b.citation !== was, listShown: b.listShown, expanded: b.button && b.button.expanded, stayed: pg.url() === at, links: b.links, number: b.number.length ? b.number : undefined, opacity: b.opacity};
    }
    /** Every named format in turn: {name: citation}, and whatever strayed from "changes in place, closes the list". */
    async function formats(pg = guest.page, list = EVERY) { const o = {}; const odd = []; for (const f of list) { const c = await choose(f, pg); o[f] = c.citation; if (c.status !== 200 || c.listShown || c.expanded !== 'false' || !c.stayed || c.opacity !== '1' || c.number) odd.push({f, ...c, citation: undefined, links: undefined}); } if (odd.length) o.odd = odd; return o; }
    async function download(name, label, pg = guest.page) {
        await unfold(pg); const a = pg.locator('#cslCitationFormats a[href*="/download/"]').filter({hasText: name}).first(); if (!(await a.count())) return {offered: false}; const at = pg.url();
        const dl = pg.waitForEvent('download', {timeout: 15000}).catch(() => null); const w = pg.waitForResponse((r) => /citationstylelanguage\/download/.test(r.url()), {timeout: 15000}).catch(() => null); await a.click(); const r = await w; const h = r ? r.headers() : {};
        const o = {status: r && r.status(), disposition: h['content-disposition']};
        if (/attachment/.test(o.disposition || '')) { const d = await dl; if (d) { o.file = d.suggestedFilename(); o.text = fs.readFileSync(await d.path(), 'utf8').slice(0, 2500); } } else { await idle(pg); await pg.waitForTimeout(400); o.url = rel(pg.url()); o.page = flat(await pg.locator('body').innerText(), 200); await snap(`${label}-refused`, o, pg); await pg.goto(at); await idle(pg); }
        return o;
    }
    const files = async (label, pg = guest.page) => ({ris: await download(/RIS/, `${label}-ris`, pg), bib: await download('BibTeX', `${label}-bib`, pg)});
    const everything = async (address, label, pg = guest.page) => { const b = await open(address, label, pg); if (!b.present) return b; return {status: b.status, at: b.at, h1: b.h1, first: b.citation, links: b.links, formats: await formats(pg), ...(await files(label, pg))}; };

    // ============================================================================================================ window
    if (on('window') && !isOMP) await sect('window', async (o) => {
        o.pageOff = await open(pubPath('A'), 'wi-page-off'); await as('mgr', 'd'); await plugins(); o.rowOff = await row(); await snap('wi-row-off', o.rowOff); await loc(page, 'Website › Plugins: the "Citation Style Language" row', csl());
        if (!o.rowOff.ticked) o.enable = await tick('wi-enable'); o.rowOn = await row(); await plugins(); o.rowOnAgain = await row(); await snap('wi-row-on', o.rowOnAgain); o.pageOn = await open(pubPath('A'), 'wi-page-on');
        await openWin(); o.defaults = await winState(); await snap('wi-defaults', o.defaults); await loc(page, 'CSL settings: the form', form()); await loc(page, 'CSL settings: an "Authors" box', form().locator('input[name="groupAuthor[]"]')); await loc(page, 'CSL settings: a "Translators" box', form().locator('input[name="groupTranslator[]"]'));
        const change = {primary: 'Vancouver', formats: ['AMA'], downloads: ['BibTeX'], authors: [], translators: ['Author'], location: 'Cancelled City'}; const short = async () => { await openWin(); const w = await winState(); delete w.text; return w; };
        const shut = async (how, label) => { const n = asked.length; if (how === 'Cancel') await form().getByRole('link', {name: 'Cancel', exact: true}).click(); else await page.getByRole('dialog').filter({has: form()}).last().getByRole('button', {name: 'Close', exact: true}).click(); await wait(900); const s = await snap(label); return {asked: asked.slice(n), open: await form().isVisible().catch(() => false), notices: s.notices, dialog: flat(s.text && s.text.dialog, 200)}; };
        await fill(change); o.cancel = await shut('Cancel', 'wi-cancel'); o.afterCancel = await short(); o.closeUntouched = await shut('Close', 'wi-close-untouched');
        await openWin(); await fill(change); answer = 'dismiss'; o.closeRefused = await shut('Close', 'wi-close-refused'); answer = 'accept'; o.keptAfterRefusal = await winState().then((w) => ({location: w.location, primary: w.primary.ticked}), (e) => String(e.message).slice(0, 100)); if (!o.closeRefused.open) await openWin(); o.closeAccepted = await shut('Close', 'wi-close-accepted'); o.afterClose = await short();
        await fill(change); const n = asked.length; await page.goto(app.url(`/index.php/${S.t}d/en/management/settings/context`)).catch((e) => { o.leaveError = flat(e.message, 200); }); await idle(page); o.leave = {asked: asked.slice(n), at: rel(page.url())}; o.afterLeave = await short(); await snap('wi-after-leave', o.afterLeave);
    });

    // ============================================================================================================ formats
    if (on('formats') && !isOMP) await sect('formats', async (o) => {
        await as('mgr', 'd'); await plugins(); if (!(await row()).ticked) await tick('fo-enable');
        o.D1 = await entry({datePublished: FIRST, pages: '12-34'}, 'D', 'fo-D1'); if (o.D1.missing) o.D1b = await entry({datePublished: FIRST}, 'D', 'fo-D1b'); o.D1pub = await publish('D', 'fo-D1');
        for (const [k, t2] of [['D', 'Tidal patterns second'], ['G', 'Gannet counts second'], ['E', 'Eider counts second']]) { o[`${k}2`] = await create(k, `fo-${k}2`); await retitle(k, t2, `fo-${k}2`); o[`${k}2pub`] = await publish(k, `fo-${k}2p`); }
        o.A = await everything(pubPath('A'), 'fo-A'); await loc(guest.page, 'Item page: the citation', guest.page.locator('#citationOutput')); await loc(guest.page, 'Item page: a citation format', guest.page.locator('#cslCitationFormats [data-load-citation]'));
        // the list opened and closed by the button; a format chosen, the page reloaded
        await open(pubPath('A'), 'fo-A-again'); const g = guest.page; const state = async () => { const b = await g.evaluate(BLOCK); return {expanded: b.button.expanded, shown: b.listShown, formats: b.formats, heading: b.downloadHeading, downloads: b.downloads}; };
        o.toggle = [await state()]; await btn(g).click(); await g.waitForTimeout(300); o.toggle.push(await state()); await snap('fo-A-list', null, g); await btn(g).click(); await g.waitForTimeout(300); o.toggle.push(await state());
        o.ieee = await choose('IEEE'); await snap('fo-A-ieee', o.ieee, g); await g.reload(); await idle(g); o.reloaded = await cited(g);
        o.D = await everything(pubPath('D'), 'fo-D'); o.Dolder = await everything(pubPath('D', `/version/${pubOf('D', 1)}`), 'fo-D-older'); o.G = await everything(pubPath('G'), 'fo-G'); o.Golder = (await open(pubPath('G', `/version/${pubOf('G', 1)}`), 'fo-G-older')).citation;
        o.E = await everything(pubPath('E'), 'fo-E'); o.Eolder = (await open(pubPath('E', `/version/${pubOf('E', 1)}`), 'fo-E-older')).citation; o.M = await everything(pubPath('M'), 'fo-M'); o.Afr = await everything(pubPath('A', '', 'fr_CA'), 'fo-A-fr');
        for (const k of ['R', 'R2']) if (S.subs[k]) { o[k] = {first: (await open(pubPath(k), `fo-${k}`)).citation, files: await files(`fo-${k}`)}; }
    });

    // ============================================================================================================ keys
    if (on('keys') && !isOMP) await sect('keys', async (o) => {
        const g = guest.page; await open(pubPath('A'), 'ke-page'); const cdp = await g.context().newCDPSession(g);
        const ax = async (sel) => { const {root} = await cdp.send('DOM.getDocument'); const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector: sel}); const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {nodeId, fetchRelatives: false}); const n = nodes[0]; return {role: n.role && n.role.value, name: n.name && n.name.value, ignored: n.ignored, props: Object.fromEntries((n.properties || []).map((p) => [p.name, p.value.value]))}; };
        const focus = () => g.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return {tag: a.tagName, text: (a.innerText || '').trim().slice(0, 60), shown: a !== document.body && r.width > 0, outline: a === document.body ? null : getComputedStyle(a).outlineStyle}; });
        const look = (n) => g.evaluate((i) => { const e = i < 0 ? document.querySelector('[aria-controls="cslCitationFormats"]') : document.querySelectorAll('#cslCitationFormats a')[i]; const c = getComputedStyle(e); return Object.fromEntries(['outlineStyle', 'outlineWidth', 'color', 'backgroundColor', 'boxShadow', 'borderTopColor', 'borderBottomColor', 'textDecorationLine', 'fontWeight'].map((k) => [k, c[k]])); }, n);
        await btn(g).click(); o.linkPlain = await look(8); await btn(g).click(); await g.mouse.move(5, 5); await g.evaluate(() => document.activeElement.blur()); await g.waitForTimeout(400); o.buttonPlain = await look(-1);
        o.region = await ax('#citationOutput'); o.button = await ax('[aria-controls="cslCitationFormats"]'); await btn(g).focus(); o.onButton = await focus(); await g.waitForTimeout(400); o.buttonFocused = await look(-1); await g.keyboard.press('Enter'); await g.waitForTimeout(300); o.opened = (await g.evaluate(BLOCK)).listShown; o.steps = [];
        for (let i = 0; i < 14; i++) { await g.keyboard.press('Tab'); const f = await focus(); o.steps.push(`${f.tag} ${f.text} outline=${f.outline}`); if (f.text === 'MLA') break; }
        await g.waitForTimeout(400); o.linkFocused = await look(8); await shot(g, 'k4-ke-focus-window', {viewport: true}); await snap('ke-on-mla', null, g); const was = await cited(g); await g.keyboard.press('Enter'); await idle(g); await g.waitForTimeout(700); o.after = {changed: (await cited(g)) !== was, listShown: (await g.evaluate(BLOCK)).listShown, focus: await focus()}; o.regionAfter = await ax('#citationOutput'); await g.keyboard.press('Tab'); o.nextTab = await focus(); await snap('ke-after', o.after, g);
        await btn(g).click(); await g.waitForTimeout(300); await g.keyboard.press('Escape'); await g.waitForTimeout(300); o.escapeLeavesOpen = (await g.evaluate(BLOCK)).listShown; await g.locator('h1').first().click(); await g.waitForTimeout(300); o.outsideLeavesOpen = (await g.evaluate(BLOCK)).listShown;
    });

    // ============================================================================================================ masthead
    if (on('masthead') && !isOMP) await sect('masthead', async (o) => {
        await as('mgr', 'd'); await plugins(); if (!(await row()).ticked) await tick('ma-enable');
        const masthead = async (values, label) => {
            const go = async () => { await page.goto(app.url(`/index.php/${S.t}d/en/management/settings/context`)); await idle(page); await page.locator('#masthead-button').first().click().catch(() => {}); await page.locator('[id^="masthead-name-control"]').first().waitFor({timeout: 30000}); await wait(900); };
            const read = () => page.evaluate(() => [...document.querySelectorAll('input[id^="masthead-"]')].filter((i) => /name|abbreviation|acronym/i.test(i.id)).map((i) => `${i.id}=${i.value}`)); await go(); const r = {before: await read()};
            for (const [k, v] of Object.entries(values)) { const b = page.locator(`[id^="masthead-${k}-control-en"]`).first(); await b.fill(v); await b.blur(); }
            const f = page.locator('form').filter({has: page.locator('[id^="masthead-name-control"]')}).first(); await f.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); await snap(`${label}-saved`); r.foot = flat(await f.locator('.pkpFormPage__footer').innerText().catch(() => null), 200); await go(); r.after = await read(); await snap(`${label}-reloaded`, r.after); return r;
        };
        const labels = async () => page.evaluate(() => [...document.querySelectorAll('[id^="masthead-"]')].filter((i) => /name-control-en|abbreviation-control-en|acronym-control-en/.test(i.id)).map((i) => { const l = document.querySelector(`label[for="${i.id}"]`); return `${i.id}: ${l ? l.innerText.trim() : '?'}`; }));
        o.start = await everything(pubPath('A'), 'ma-A-start'); o.first = await masthead({name: `${NAME} Renamed`, abbreviation: 'Harb. Quay R.'}, 'ma-new'); o.labels = await labels(); o.renamed = await everything(pubPath('A'), 'ma-A-new');
        if (await guest.page.locator('#citationOutput').count()) o.Aversion = null; const older = pubOf('D', 1); if (older) o.Dolder = (await open(pubPath('D', `/version/${older}`), 'ma-D-older')).citation;
        o.second = await masthead({abbreviation: ''}, 'ma-empty'); o.emptied = await everything(pubPath('A'), 'ma-A-empty');
    });

    // ============================================================================================================ effects
    if (on('effects') && !isOMP) await sect('effects', async (o) => {
        await as('mgr', 'd'); await plugins(); if (!(await row()).ticked) await tick('ef-enable'); const RIS = 'Endnote/Zotero/Mendeley (RIS)';
        const look = async (label) => { const b = await open(pubPath('A'), label); const r = {first: b.citation, number: b.number, formats: b.formats, heading: b.downloadHeading, downloads: b.downloads, button: b.button}; await btn(guest.page).click(); await guest.page.waitForTimeout(400); const x = await guest.page.evaluate(BLOCK); r.pressed = {shown: x.listShown, expanded: x.button.expanded}; await snap(`${label}-pressed`, r, guest.page); return r; };
        o.before = await look('ef-before'); o.untouched = await ok({}, 'ef-untouched'); o.untouchedPage = await look('ef-untouched-page');
        o.one = await ok({primary: 'IEEE', formats: ['MLA'], downloads: [RIS], location: 'London, U.K.'}, 'ef-one'); o.onePage = await look('ef-one-page'); o.oneMla = await choose('MLA'); o.oneFiles = await files('ef-one'); await guest.page.reload(); await idle(guest.page); o.oneReload = await cited(guest.page); if (pubOf('D', 2)) o.oneD = (await open(pubPath('D'), 'ef-one-D')).citation;
        o.london = await ok({formats: EVERY, downloads: [RIS, 'BibTeX']}, 'ef-london'); o.londonPage = await everything(pubPath('A'), 'ef-london-A'); o.paris = await ok({location: 'Paris, France'}, 'ef-paris'); o.parisPage = await everything(pubPath('A'), 'ef-paris-A');
        o.noFile = await ok({downloads: []}, 'ef-nofile'); o.noFilePage = await look('ef-nofile-page'); o.noFormat = await ok({formats: [], downloads: [RIS, 'BibTeX']}, 'ef-noformat'); o.noFormatPage = await look('ef-noformat-page'); o.neither = await ok({downloads: []}, 'ef-neither'); o.neitherPage = await look('ef-neither-page');
        o.back = await ok({formats: ['MLA', 'APA'], downloads: ['BibTeX']}, 'ef-back'); await plugins(); o.offCancelled = await tick('ef-off-cancel', 'Cancel'); o.stillThere = (await open(pubPath('A'), 'ef-off-cancel-page')).present; await plugins(); o.off = await tick('ef-off'); o.rowOff = await row(); o.offPage = await open(pubPath('A'), 'ef-off-page');
        await plugins(); o.on = await tick('ef-on'); await openWin(); o.kept = await winState(); delete o.kept.text; await snap('ef-kept', o.kept); o.onPage = await look('ef-on-page');
    });

    // ============================================================================================================ roles
    if (on('roles') && !isOMP) await sect('roles', async (o) => {
        await as('mgr', 'r'); const TR = isOJS ? 'Translator' : 'Interpreter'; const who = (s) => ({Ada: /Quillfeather/.test(s || ''), Tomas: /Tolkner/.test(s || ''), Esme: /Ellery/.test(s || ''), Anna: /Annis/.test(s || '')});
        o.addT = await contributor('T', 'Tomas', 'Tolkner', TR, 'ro-T-tomas'); o.addE = await contributor('T', 'Esme', 'Ellery', 'Essayist', 'ro-T-esme'); o.Tpub = await publish('T', 'ro-T');
        const read = async (label, all, k = 'T') => { await open(pubPath(k), label); const f = await formats(guest.page, all ? EVERY : ['APA', 'Chicago', 'MLA', 'Turabian']); const x = await files(label); return {cited: Object.fromEntries(Object.entries(f).filter(([n]) => n !== 'odd').map(([n, s]) => [n, Object.entries(who(s)).filter(([, v]) => v).map(([w]) => w).join('+')])), texts: f, ris: x.ris.text, bib: x.bib.text}; };
        await openWin('r'); o.neverSaved = await winState(); await snap('ro-never-saved', o.neverSaved); o.asComes = await read('ro-asComes', true); o.saveUntouched = await ok({}, 'ro-untouched', 'r'); o.untouched = await read('ro-untouched-page');
        // a role made after the window was saved
        const {RolesTab} = require(path.resolve(__dirname, '../../../pages/RolesConfigurationPages.js')); const tab = new RolesTab(page, `${S.t}r`, {stages: isOPS ? ['Production'] : ['Submission', 'Review', 'Copyediting', 'Production']}); tab.url = () => app.url(`/index.php/${S.t}r/en/management/settings/access`);
        await tab.goto(); const w = await tab.openCreate(); await w.chooseLevel('Author'); await w.nameBox().fill('Annotator'); await w.abbrevBox().fill('AN'); await snap('ro-new-role'); await w.save();
        await openWin('r'); o.lateRole = await winState(); await snap('ro-late-role', o.lateRole); o.addAnna = await contributor('T2', 'Anna', 'Annis', 'Annotator', 'ro-T2-anna'); o.T2pub = await publish('T2', 'ro-T2'); o.late = await read('ro-late', false, 'T2');
        const A = (...x) => x; const steps = isOJS ? {noTranslator: {authors: A('Author', 'Essayist'), translators: []}, neither: {authors: A('Author'), translators: A('Essayist')}, both: {authors: A('Author', 'Translator', 'Essayist'), translators: A('Translator')}, asAuthor: {authors: A('Author', 'Translator'), translators: A('Annotator')}}
            : {translator: {authors: A('Author', 'Essayist'), translators: A('Interpreter')}, neither: {authors: A('Author'), translators: []}, both: {authors: A('Author', 'Interpreter', 'Essayist'), translators: A('Interpreter')}};
        for (const [n, set] of Object.entries(steps)) { o[`${n}:window`] = await ok(set, `ro-${n}`, 'r'); o[n] = await read(`ro-${n}-page`, n === 'translator'); }
        o['none:window'] = await ok({authors: [], translators: []}, 'ro-none', 'r'); o.none = await read('ro-none-page'); o.noneT2 = await read('ro-none-T2', false, 'T2');
    });

    // ============================================================================================================ preview
    if (on('preview') && !isOMP) await sect('preview', async (o) => {
        await as('mgr', 'p'); o.NV2 = await create('NV', 'pr-NV'); const v2 = pubOf('NV', 2); const items = {U1: pubPath('U1'), ...(isOJS ? {SC: pubPath('SC')} : {}), NV: pubPath('NV', `/version/${v2}`)};
        const all = ['mgr'];
        for (const who of all) {
            await as(who, 'p', other.page); o[who] = {};
            for (const [k, a] of Object.entries(items)) {
                const b = await open(a, `pr-${who}-${k}`, other.page); if (!b.present) { o[who][k] = `${b.status} ${b.h1}`; continue; }
                const n = await other.page.evaluate(() => document.body.innerText.length); const c = await choose('MLA', other.page); const grown = (await other.page.evaluate(() => document.body.innerText.length)) - n; const s = await snap(`pr-${who}-${k}-mla`, c, other.page); const d = await download('BibTeX', `pr-${who}-${k}-bib`, other.page); const r = await download(/RIS/, `pr-${who}-${k}-ris`, other.page);
                o[who][k] = {works: c.changed, get: c.status, notices: (b.notices || []).length, said: s.notices, grown, opacity: c.opacity, first: b.citation, mla: c.citation, bib: d.file || `${d.status} ${d.page}`, bibText: d.text, ris: r.file || `${r.status} ${r.page}`, risText: who === 'mgr' ? r.text : undefined};
            }
        }
        await as('mgr', 'p', other.page); await open(items.U1, 'pr-U1-formats', other.page); o.U1formats = await formats(other.page); if (isOJS) { await open(items.SC, 'pr-SC-formats', other.page); o.SCformats = await formats(other.page); } await open(items.NV, 'pr-NV-formats', other.page); o.NVformats = await formats(other.page);
    });

    // ============================================================================================================ doi
    if (on('doi') && !isOMP) await sect('doi', async (o) => { o.X = await everything(pubPath('X'), 'do-X'); o.block = flat(await guest.page.locator('.item.doi').innerText().catch(() => null)); });

    // ============================================================================================================ omp
    if (on('omp') && isOMP) await sect('omp', async (o) => {
        await as('mgr', 'd'); await plugins(); o.rowOff = await row(); if (!o.rowOff.ticked) o.enable = await tick('om-enable'); await openWin(); o.defaults = await winState(); await snap('om-defaults', o.defaults); o.book = await everything(pubPath('B'), 'om-B');
        o.place = await ok({location: 'London, U.K.'}, 'om-london'); o.bookLondon = await everything(pubPath('B'), 'om-B-london');
        o.noFormat = await ok({formats: []}, 'om-noformat'); const b = await open(pubPath('B'), 'om-B-noformat'); await btn(guest.page).click(); await guest.page.waitForTimeout(400); const x = await guest.page.evaluate(BLOCK); o.noFormatPage = {button: b.button, downloads: b.downloads, shownAfterPress: x.listShown, expanded: x.button.expanded}; await snap('om-B-noformat-pressed', o.noFormatPage, guest.page);
        o.none = await ok({formats: EVERY, authors: [], translators: [], editors: [], chapterAuthors: []}, 'om-none'); o.bookNone = (await open(pubPath('B'), 'om-B-none')).citation;
    });

    record('k4-traffic', {[PARTS.join(',')]: {asked, bad, server: slog.since(from, {only: `/${S.t}`}).slice(0, 80)}}, {merge: true});
    await close(); await guest.close(); await other.close();
});
