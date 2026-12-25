// PR review check — pkp/pkp-lib#13767 round 9: ui-library#1053 3c4b70ddfd + pkp-lib#13776 c10de7e377 +
// crossref-ojs#136 fb2420373a + ojs#6060 f207dc1f2e. A journal offering only a style the editor leaves out (AMA)
// falls back to IEEE, shown greyed as "IEEE (fallback)" and never saved; the messages of the order's validation.
//
//   LEGS=new PROBE_FEATURE=pr-13767 PROBE_AGENT=r9new node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-13767/round9.js
//   One leg per process (each seeds its own journal):
//   new    AMA only, no saved text: the select, a citation, Save (keys and status), reload, the PDF preview, "Export to HTML";
//          then APA ticked again: what the text opens in, what a save sends
//   apa    a text saved in APA, then AMA only: the select, a save, reload, the PDF preview; then AMA and IEEE
//   api    PUT with a citationOrder that is no list, that repeats an id, that is empty, that holds a word, and a style not enabled
// No assertions: facts per leg go to result files; the reader judges.
const {forEachApp, launch, signIn, shot, record, idle, tag, apiAs, sql} = require('../../../probe');
const LEG = process.env.LEGS;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1200) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const STRUCT = ['Alpha', 'Beta'].map((familyName, i) => ({title: `${['First', 'Second'][i]} reference title`, authors: [{givenName: 'Ann', familyName}],
    date: ['2020-03-04', '2021-05-06'][i], sourceName: 'Journal of Tests', sourceType: 'journal', type: 'journal-article', volume: '1', issue: '1', firstPage: '1', lastPage: '2'}));

forEachApp(async (app) => {
    const P = '../../../pages/';
    const {WorkflowPage} = require(P + 'WorkflowPage.js');
    const {BodyTextPage} = require(P + 'JatsBodyTextPages.js');
    const fact = (k, v) => { record(`facts-r9-${LEG}`, {[k]: v}, {merge: true}); console.log(`[r9 ${LEG}]`, k, JSON.stringify(v).slice(0, 1800)); };
    const p = tag('rr137679');
    const j = await app.api.createContext({tag: p, context: {name: `RR13767 ${p}`, acronym: 'RRC', contactName: 'PR Contact', contactEmail: `${p}c@mail.test`, supportedLocales: ['en'], supportedSubmissionLocales: ['en']},
        plugins: {citationstylelanguageplugin: {enabled: true}},
        users: [{username: `${p}mgr`, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'}, {username: `${p}au`, roles: ['author'], givenName: 'Ava', familyName: 'Author'}]});
    const J = j.path || p;
    const r = await app.api.createSubmission({tag: `${p}s`, context: J, submitter: `${p}au`, title: `RR13767 ${p}`, citationsRaw: ['Alpha, A. (2020). First reference title.', 'Beta, B. (2021). Second reference title.'], decisions: ['skipExternalReview', 'sendToProduction']});
    const {page, close} = await launch(app);
    const errors = [];
    page.on('pageerror', (e) => errors.push(flat(e.message, 300)));
    page.on('dialog', (d) => d.accept().catch(() => {}));
    const puts = [];
    page.on('response', async (q) => {
        if (q.request().method() === 'GET' || !/\/bodyText\?/.test(q.url())) return;
        const b = JSON.parse(q.request().postData() || '{}');
        puts.push({status: q.status(), keys: Object.keys(b), style: b.citationStyle, order: b.citationOrder});
    });
    const api = `submissions/${r.submissionId}/publications/${r.publicationId}`;
    try {
        await signIn(page, `${p}mgr`);
        await page.goto(app.url(`/index.php/${J}/dashboard/editorial`));
        await idle(page);
        const items = (await (await apiAs(page, 'GET', api)).json()).citations.sort((a, b) => a.seq - b.seq);
        for (const [i, f] of STRUCT.entries()) {
            const q = await apiAs(page, 'PUT', `${api}/citations/${items[i].id}`, f);
            if (!q.ok()) fact(`structure${i}`, {status: q.status(), body: flat(await q.text(), 300)});
        }
        if (LEG === 'api') {
            const doc = {type: 'doc', content: [{type: 'paragraph', content: [{type: 'text', text: 'Hello'}]}]};
            const [a, b] = items.map((c) => c.id);
            for (const [name, extra] of Object.entries({string: {citationOrder: 'abc'}, object: {citationOrder: {x: a}}, repeated: {citationOrder: [a, a]}, word: {citationOrder: ['x']}, nothing: {citationOrder: null}, empty: {citationOrder: []}, style: {citationStyle: 'ama'}, good: {citationOrder: [b, a]}})) {
                const q = await apiAs(page, 'PUT', `${api}/bodyText?contentLocale=en`, {doc, ...extra});
                fact(name, {status: q.status(), body: q.ok() ? 'ok' : flat(await q.text(), 400)});
            }
            return;
        }
        const body = new BodyTextPage(page, new WorkflowPage(page, J));
        const styles = async (keep) => {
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
            for (const b of await boxes.all()) await b.setChecked(keep.includes(await b.inputValue()));
            const form = page.locator('form').filter({has: boxes.first()});
            await form.locator('button[type="submit"], button.submitFormButton').first().click();
            await idle(page); await sleep(800);
            fact(`setting-${keep.join('+')}`, sql(app, `select setting_value from plugin_settings where plugin_name='citationstylelanguageplugin' and setting_name='enabledCitationStyles' order by context_id desc limit 1`));
        };
        const open = async () => { await body.open(r.submissionId, r.publicationId); await sleep(2000); };
        const state = async (name) => {
            const sel = body.citationStyle();
            fact(name, {select: await sel.evaluate((e) => ({value: e.value, disabled: e.disabled, shown: e.selectedOptions[0] && e.selectedOptions[0].textContent.trim(), options: [...e.options].map((o) => `${o.textContent.trim()}${o.disabled ? ' (greyed)' : ''}`)})),
                cites: await body.citations().allInnerTexts(), unsaved: /Unsaved Changes/.test(await page.locator('body').innerText()), errors: errors.splice(0)});
            await shot(page, name, {viewport: true});
        };
        const cite = async (n) => {
            await body.typeAtEnd(' Text ');
            if (!(await body.referenceItems().first().isVisible())) await body.sectionHeading('references').click();
            await body.citeButton(body.referenceItems().nth(n)).click();
            await sleep(700);
        };
        const save = async (name) => {
            const n = puts.length;
            await page.locator('.sciflow-body-text').first().getByRole('button', {name: /^(Save|Saved)$/}).first().click();
            for (let i = 0; i < 50 && puts.length <= n; i++) await sleep(200);
            await idle(page); await sleep(1000);
            fact(name, puts.slice(n));
        };
        const preview = async (name) => {
            await page.getByRole('button', {name: 'Export', exact: true}).click();
            await page.getByRole('menuitem', {name: 'Preview: PDF'}).click();
            await sleep(3500);
            const out = {open: await page.locator('.body-text-pdf-preview').isVisible()};
            if (out.open) out.section = await page.frameLocator('.body-text-pdf-preview iframe').first().locator('section.body-text-bibliography').innerText({timeout: 5000}).then(flat).catch((e) => flat(e.message, 200));
            const d = page.getByRole('dialog', {name: 'Error'});
            out.error = await d.count() ? flat(await d.last().innerText()) : null;
            fact(name, out);
            await shot(page, name, {viewport: true});
        };
        if (LEG === 'new') {
            await styles(['ama']);
            await open(); await state('ama-open');
            await cite(1); await cite(0); await state('ama-cited');
            await save('ama-save'); await state('ama-saved');
            await cite(1); await save('ama-save2');
            await open(); await state('ama-reload');
            await preview('ama-preview');
            await open();
            const n = puts.length;
            const posts = [];
            page.on('response', (q) => { if (q.request().method() === 'POST' && /api\/v1/.test(q.url())) posts.push(`${q.status()} ${q.url().split('/api/v1/')[1]}`); });
            await page.getByRole('button', {name: 'Export', exact: true}).click();
            await page.getByRole('menuitem', {name: 'Export to HTML'}).click();
            await sleep(4000);
            fact('ama-html', {posts, puts: puts.slice(n), dialog: await page.getByRole('dialog', {name: 'Error'}).count()});
            await shot(page, 'ama-html', {viewport: true});
            await styles(['ama', 'apa']);
            await open(); await state('apa-again');
            await save('apa-again-save');
            await open(); await state('apa-again-reload');
        }
        if (LEG === 'apa') {
            await open(); await cite(1); await cite(0);
            await body.citationStyle().selectOption('apa'); await sleep(2500);
            await state('apa-chosen'); await save('apa-save');
            await styles(['ama']);
            await open(); await state('ama-open');
            await cite(1); await save('ama-save');
            await open(); await state('ama-reload');
            await preview('ama-preview');
            await styles(['ama', 'ieee']);
            await open(); await state('ieee-offered');
            await body.citationStyle().selectOption('ieee'); await sleep(2500);
            await state('ieee-chosen'); await save('ieee-save');
            await open(); await state('ieee-reload');
        }
    } catch (e) { fact('scriptError', flat(e.stack, 900)); await shot(page, `err-${LEG}`, {viewport: true}).catch(() => {}); } finally { await close(); }
});
