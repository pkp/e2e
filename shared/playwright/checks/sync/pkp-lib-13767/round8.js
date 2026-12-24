// PR review check — pkp/pkp-lib#13767 round 8: ui-library#1053 4a3ec765e8 + pkp-lib#13776 9c163348e7 +
// crossref-ojs#136 fb2420373a + ojs#6060 820c2fa5fc. The saved order is the order of first citation in every
// style, sent only when the text's citations changed; a save waits for a style that is still loading; the
// PDF's references heading follows the text's language.
//
//   LEGS=style PROBE_FEATURE=pr-13767 PROBE_AGENT=r8style node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-13767/round8.js
//   One leg per process (each seeds its own journal, so the legs run side by side):
//   style      APA, Beta cited before Alpha, Save; a style-only change, Save; a reload: order, posted keys, "Unsaved Changes"
//   slow       the APA file delayed 5 s, Save pressed while it loads, text typed meanwhile; then a style whose file fails
//   rapid      the publication's refetch delayed 5 s after a save: typing goes on, another citation, a second save
//   fr         French text: its order, the preview's heading in French, then the English text saved without a citation change
//   published  a published version: the order after a save
//   html       "Export to HTML", the galley's file
// No assertions: facts per leg go to result files; the reader judges.
const {forEachApp, launch, signIn, shot, record, idle, tag, apiAs, sql} = require('../../../probe');
const T = 20_000;
const LEG = process.env.LEGS;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const REFS = ['Alpha, A. (2020). First reference title.', 'Beta, B. (2021). Second reference title.', 'Gamma, C. (2019). Third reference title.', 'An unstructured reference written as free text only, 1999.'];
const STRUCT = ['Alpha', 'Beta', 'Gamma'].map((familyName, i) => ({title: `${['First', 'Second', 'Third'][i]} reference title`, authors: [{givenName: 'Ann', familyName}],
    date: ['2020-03-04', '2021-05-06', '2019-07-08'][i], sourceName: 'Journal of Tests', sourceType: 'journal', type: 'journal-article', volume: '1', issue: '1', firstPage: '1', lastPage: '2'}));
const short = (raw) => (/^(Alpha|Beta|Gamma)/.exec(raw || '') || [null, 'Unstructured'])[1];

forEachApp(async (app) => {
    const fact = (k, v) => { record('facts', {[`${LEG}.${k}`]: v}, {merge: true}); console.log(`[r8 ${LEG}]`, k, JSON.stringify(v).slice(0, 1800)); };
    const t = tag('r13767');
    const p = `${t}j`;
    const j = await app.api.createContext({tag: p, context: {name: `PR13767 r8 ${p}`, acronym: 'PRRE', contactName: 'PR Contact', contactEmail: `${p}c@mail.test`,
        supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, plugins: {citationstylelanguageplugin: {enabled: true}},
        users: [{username: `${p}mgr`, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'}, {username: `${p}au`, roles: ['author'], givenName: 'Ava', familyName: 'Author'}]});
    const J = j.path || p;
    const r = await app.api.createSubmission({tag: `${t}s`, context: J, submitter: `${p}au`, title: `PR13767 ${LEG} ${t}`, citationsRaw: REFS,
        ...(LEG === 'published' ? {published: true} : {decisions: ['skipExternalReview', 'sendToProduction']})});
    const s = {id: r.submissionId, pub: r.publicationId};
    const {page, close} = await launch(app);
    const errors = [];
    page.on('pageerror', (e) => errors.push(flat(e.message, 300)));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    const posts = [];
    page.on('request', (q) => { if (q.method() !== 'GET' && /\/bodyText/.test(q.url())) posts.push({url: q.url(), body: q.postData(), at: Date.now()}); });
    await signIn(page, `${p}mgr`);
    const R = () => page.locator('.sciflow-body-text').first();
    const editor = () => page.locator('sciflow-editor [contenteditable]').first();
    const refs = () => R().locator('details[data-sidebar-section="references"]');
    const select = () => R().locator('#sciflow-citation-style');
    const enabled = () => page.waitForFunction(() => { const e = document.querySelector('#sciflow-citation-style'); return e && !e.disabled; }, null, {timeout: T});
    const pub = async () => (await apiAs(page, 'GET', `submissions/${s.id}/publications/${s.pub}`)).json();
    async function open() {
        await page.goto(app.url(`/index.php/${J}/dashboard/editorial?workflowSubmissionId=${s.id}&workflowMenuKey=publication_${s.pub}_bodyText`));
        await idle(page);
        await editor().waitFor({state: 'visible', timeout: T});
        await enabled();
        await sleep(600);
    }
    await open();
    const items = ((await pub()).citations || []).sort((a, b) => a.seq - b.seq);
    const names = Object.fromEntries(items.map((c) => [c.id, short(c.rawCitation)]));
    for (const [i, f] of STRUCT.entries()) {
        const q = await apiAs(page, 'PUT', `submissions/${s.id}/publications/${s.pub}/citations/${items[i].id}`, f);
        if (!q.ok()) fact(`structure${i}`, {status: q.status(), body: flat(await q.text(), 300)});
    }
    await open();
    const order = () => sql(app, `select citation_id, seq from citations where publication_id = ${s.pub} order by seq`).split('\n').filter(Boolean).map((l) => `${names[l.split('|')[0]]}:${l.split('|')[1]}`).join(' ');
    const line = async (n) => { await editor().click(); await page.keyboard.press('ControlOrMeta+Home'); for (let i = 0; i < n; i++) await page.keyboard.press('ArrowDown'); await page.keyboard.press('Home'); await sleep(200); };
    async function paragraphs(n) { await editor().click(); for (let i = 1; i <= n; i++) { await page.keyboard.type(`Para ${i}.`); if (i < n) await page.keyboard.press('Enter'); } await sleep(200); }
    async function showRefs() { if (!(await select().isVisible().catch(() => false))) { await refs().locator('summary').click(); await sleep(300); } }
    async function cite(n, who) { await line(n); await showRefs(); await refs().locator('li').filter({hasText: who}).first().getByRole('button', {name: 'Cite'}).click(); await sleep(400); }
    const saveBtn = () => R().getByRole('button', {name: /^(Save|Saved)$/}).first();
    const parse = (q) => { try { const b = JSON.parse(q.body); return {locale: new URL(q.url).searchParams.get('contentLocale'), keys: Object.keys(b), style: b.citationStyle, order: b.citationOrder && b.citationOrder.map((i) => names[i] || i), cites: [...JSON.stringify(b.doc).matchAll(/"type":"citation".*?"text":"(.*?)"/g)].map((m) => m[1]), text: flat([...JSON.stringify(b.doc).matchAll(/"text":"(.*?)"/g)].map((m) => m[1]).join('|'), 300)}; } catch (e) { return {error: e.message, body: flat(q.body, 200)}; } };
    async function saved(n) { for (let i = 0; i < 60 && posts.length <= n; i++) await sleep(200); await idle(page); await sleep(500); return posts.slice(n).map(parse); }
    async function save() { const n = posts.length; await saveBtn().click(); return saved(n); }
    const state = () => page.evaluate(() => { const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const e = document.querySelector('sciflow-editor [contenteditable]'); const sel = document.querySelector('#sciflow-citation-style');
        const sec = document.querySelector('.sciflow-body-text details[data-sidebar-section="references"]');
        return {text: f(e && e.innerText), cites: e ? [...e.querySelectorAll('cite')].map((c) => f(c.innerText)) : null, style: sel && sel.value, unsaved: /Unsaved Changes/.test(document.body.innerText), focusInEditor: !!document.activeElement && document.activeElement.tagName === 'SCIFLOW-EDITOR',
            list: sec ? [...sec.querySelectorAll('section')].map((g) => [f(g.querySelector('h4') && g.querySelector('h4').innerText), ...[...g.querySelectorAll('li')].map((li) => f(li.innerText).slice(0, 40))]) : null}; });
    async function preview(name) {
        await R().getByRole('button', {name: 'Export'}).first().click();
        await page.getByRole('menuitem', {name: 'Preview: PDF'}).first().click();
        const f = page.locator('.body-text-pdf-preview iframe').first();
        await f.waitFor({state: 'attached', timeout: T}).catch(() => {});
        await sleep(1200);
        fact(name, await page.frameLocator('.body-text-pdf-preview iframe').first().locator('body').evaluate((b) => { const x = b.querySelector('section.body-text-bibliography'); return {heading: x && x.querySelector('h1').textContent, entries: x && [...x.children].slice(1).map((c) => c.innerText.replace(/\s+/g, ' ').slice(0, 110)), styles: [...b.querySelectorAll('cite')].map((c) => `${c.textContent}|${c.getAttribute('data-style')}`)}; }).catch((e) => ({error: flat(e.message, 300)})));
        await shot(page, `${LEG}-${name}`).catch(() => {});
        await open();
    }

    fact('start', {order: order(), state: await state()});
    if (LEG === 'style') {
        await paragraphs(2); await cite(0, 'Beta'); await cite(1, 'Alpha');
        await showRefs(); await select().selectOption('apa'); await sleep(300); await enabled(); await sleep(500);
        fact('save1', await save()); fact('after1', {order: order(), state: await state()});
        await open(); fact('reloaded', await state());
        await showRefs(); await select().selectOption('ieee'); await sleep(300); await enabled(); await sleep(500);
        fact('styleOnlySave', await save()); fact('after2', {order: order(), state: await state()});
        await preview('preview');
    }
    if (LEG === 'slow') {
        await page.route(/citation-styles\/apa\.csl/, async (q) => { await sleep(5000); await q.continue(); });
        await page.route(/citation-styles\/(modern-language-association|mla|vancouver|nlm-citation-sequence)[^/]*\.csl/, (q) => q.abort());
        await paragraphs(2); await cite(0, 'Beta'); await cite(1, 'Alpha');
        fact('save1', await save());
        await showRefs(); fact('options', await select().locator('option').evaluateAll((o) => o.map((x) => x.value)));
        const n = posts.length; const at = Date.now();
        await select().selectOption('apa'); await sleep(200);
        await saveBtn().click().catch((e) => fact('clickError', flat(e.message, 200)));
        await editor().click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(' While loading.');
        fact('saveWhileLoading', {sent: await saved(n), waitedMs: posts[n] && posts[n].at - at}); fact('after', {order: order(), state: await state()});
        const bad = (await select().locator('option').evaluateAll((o) => o.map((x) => x.value))).find((v) => /modern-language|mla|vancouver|nlm/.test(v));
        await showRefs(); await select().selectOption(bad); await sleep(1500);
        fact('failedStyle', {bad, state: await state(), notice: flat(await refs().innerText(), 300)});
        await editor().click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(' After failure.');
        fact('saveAfterFailure', await save()); await preview('preview');
    }
    if (LEG === 'rapid') {
        await paragraphs(3); await cite(0, 'Gamma');
        await page.route(new RegExp(`/submissions/${s.id}(/publications/${s.pub})?(\\?|$)`), async (q) => { if (q.request().method() === 'GET') await sleep(5000); await q.continue().catch(() => {}); });
        const n = posts.length; await saveBtn().click();
        for (let i = 0; i < 60 && posts.length <= n; i++) await sleep(100);
        await sleep(900);
        await cite(1, 'Beta'); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(' typed');
        const m = posts.length; await saveBtn().click(); for (let i = 0; i < 60 && posts.length <= m; i++) await sleep(100);
        await editor().click(); await page.keyboard.press('ControlOrMeta+End');
        for (let i = 0; i < 12; i++) { await page.keyboard.type(` w${i}`); await sleep(700); }
        await idle(page); await sleep(1500);
        fact('sent', posts.slice(n).map(parse)); fact('after', {order: order(), state: await state()});
    }
    if (LEG === 'fr') {
        await paragraphs(2); await cite(0, 'Beta'); await cite(1, 'Alpha');
        fact('enSave', await save()); fact('enOrder', order());
        const lang = async (n) => { await R().locator('..').getByRole('button', {name: n}).first().click().catch(async () => page.getByRole('button', {name: n}).first().click()); await sleep(1500); await idle(page); await editor().waitFor({state: 'visible', timeout: T}); await enabled(); await sleep(600); };
        await lang(/French/);
        fact('frOpened', await state());
        await paragraphs(2); await cite(0, 'Gamma'); await cite(1, 'Beta');
        fact('frSave', await save()); fact('frOrder', order()); await shot(page, 'fr-editor').catch(() => {});
        await R().getByRole('button', {name: 'Export'}).first().click(); await page.getByRole('menuitem', {name: 'Preview: PDF'}).first().click(); await sleep(2500);
        fact('frPreview', await page.frameLocator('.body-text-pdf-preview iframe').first().locator('section.body-text-bibliography').innerText().then((x) => flat(x, 400)).catch((e) => flat(e.message, 200)));
        await shot(page, 'fr-preview').catch(() => {});
        await open();
        fact('enReopened', await state());
        await editor().click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(' More.');
        fact('enSave2', await save()); fact('enOrder2', order());
        await preview('enPreview');
    }
    if (LEG === 'published') {
        await paragraphs(2); await cite(0, 'Gamma'); await cite(1, 'Beta');
        fact('save', await save()); fact('after', {order: order(), status: (await pub()).status, raw: flat((await pub()).citationsRaw, 300)});
    }
    if (LEG === 'html') {
        await paragraphs(2); await cite(0, 'Gamma'); await cite(1, 'Beta');
        await R().getByRole('button', {name: 'Export'}).first().click(); await page.getByRole('menuitem', {name: 'Export to HTML'}).first().click(); await sleep(2500); await idle(page);
        fact('status', flat(await R().locator('..').innerText(), 250));
        const g = (await pub()).galleys || []; fact('galleys', g.map((x) => `${x.label}:${x.file && x.file.mimetype}`));
        const u = g[0] && g[0].file && g[0].file.url; if (u) { const h = await (await page.request.get(u)).text(); fact('file', {section: /<section/.test(h), cites: [...h.matchAll(/<cite[^>]*>.*?<\/cite>/g)].map((m) => flat(m[0], 250))}); }
    }
    fact('pageErrors', errors);
    await close();
});
