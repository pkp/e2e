// U49 on stable-3_5_0, claim check chunk K2: the journal's issue in publishing (spec
// lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md, Fields "Issue" rows, Rules 3-3d, 5, 5a, 7 (fee,
// the refusal one step late), 14, 15, Settings "The journal's issues", retired OJS1-OJS8; notes f, h, j, m, o, u, ab).
//
// Scratch contexts per app and run (tag u49k2<run>…). PART= one or more of (comma separated, default all, this order;
// `seed` writes outFile('k2-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN; every
// part that changes an article has its own ones, and a second run of such a part needs a new seed):
//   seed     contexts: J1 (published and future issues), J2 (future only, one titled with an ampersand on screen), J3
//            (published only), J4 (none), F1-F4 (fee fully in force; no instructions; payments off; fee 0), DO (Crossref)
//   window   "Select an issue…": its lines per journal, "Save" on the blank and a heading, closed without choosing
//   stay     Rule 3a: a chosen issue after a closed confirmation, in Review, declined; the ways to take it off
//   version  Rule 3b: a new version's first publish, its issue changed; kept from an earlier publish
//   decide   Rule 5: issue published or not, against no, past, today's and future "Date Published"
//   live     Rule 5a: "Publish Issue", "Unpublish Issue", "Delete" with scheduled articles
//   page     Rule 14: the "Issue" page's sentence and button in each state, its window closed and saved, unsaved text
//   fee      Rule 7: the publication fee
//   retired  OJS1/6 (no summary field), OJS3 (version addresses), OJS7 (Crossref, no DOI: the window's text)
//   roles    the "Issue" page's button as Editor, Section Editor with and without the metadata permission, Author
//   stale    Rules 3c, 7: the issue deleted in a second tab while the article's workflow is open (own context, seeded here)
//   sole     Rule 15: the lone blank line of a journal without issues picked from the list, then "Save"
//   control  OMP, OPS only: no issue step, no "Issue" page, no "Issues" screen
//
// Run (OJS twice, PROBE_RUN=s1 then s2; OMP and OPS with PART=seed,control):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U49-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K2/k2.js
// Facts: k2-facts-<run>-<app>.json; each screen k2-<label>-<run>-<app>.json / .png; parts that died: k2-summary.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'window', 'stay', 'version', 'decide', 'live', 'page', 'fee', 'retired', 'roles', 'stale', 'sole', 'control'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 500));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const TODAY = new Date().toISOString().slice(0, 10);
const PUB = 'Vol. 1 No. 1 (2025)'; const FUT = 'Vol. 1 No. 2 (2025)'; const FUT2 = 'Vol. 1 No. 3 (2025)';

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 900));
    if (!root) return {panel: false, others};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    const prim = q('primary-items'); const f = prim ? prim.querySelector('.pkpFormField--selectIssue') : null; const val = (n) => { const e = prim && prim.querySelector(`[name="${n}"]`); return e ? e.value : null; };
    return {panel: true, heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), left: txt(q('controls-left')), right: btns(q('controls-right')), actions: btns(q('action-items')),
        issueField: f ? {text: txt(f), buttons: btns(f), links: [...f.querySelectorAll('a')].map((a) => `${txt(a)} -> ${a.getAttribute('href')}`)} : null, date: val('datePublished'), pages: val('pages'),
        labels: prim ? [...prim.querySelectorAll('.pkpFormFieldLabel, legend')].map(txt) : null, primary: prim ? txt(prim).slice(0, 900) : null,
        menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' ')), others};
}).catch((e) => ({error: String(e.message)}));

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const PUBLISH = isOJS ? 'Schedule For Publication' : isOMP ? 'Publish' : 'Post';
    const seedFile = outFile('k2-seed.json');
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k2 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 260)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 5).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        record('k2-facts', facts, {merge: true}); record('k2-summary', parts, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u49k2${RUN}`); const S = {t, path: {}, subs: {}, errors: {}};
        const roles = {mgr: ['manager'], se: ['sectionEditor'], sn: ['sectionEditor'], au: ['author'], ...(isOPS ? {} : {ed: ['editor']})};
        const mkCtx = async (key, extra = {}) => {
            const p = `${t}${key}`;
            await app.api.createContext({tag: p, context: {contactName: `Contact ${p}`, contactEmail: `${p}c@mail.test`},
                users: Object.entries(roles).map(([k, r]) => ({username: `${p}${k}`, roles: r})), ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...extra});
            S.path[key] = p;
        };
        const toProd = isOPS ? [] : ['skipExternalReview', 'sendToProduction'];
        const mk = async (ctx, k, spec = {}) => {
            try { const p = S.path[ctx]; const r = await app.api.createSubmission({tag: `${p}${k}`, context: p, submitter: `${p}au`, title: `${k} k2 article`, ...(toProd.length ? {decisions: toProd} : {}), ...spec}); S.subs[k] = {ctx, id: r.submissionId, pub: r.publicationId}; } catch (e) { S.errors[k] = String(e.message).slice(0, 400); }
        };
        if (!isOJS) { await mkCtx('a'); await mk('a', 'A'); fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); fact('seed', S); return; }
        const pub = {volume: 1, number: 1, year: 2025, published: true}; const fut = {volume: 1, number: 2, year: 2025};
        await mkCtx('a', {issues: [pub, fut, {volume: 1, number: 3, year: 2025}, {volume: 2, number: 1, year: 2026}, {volume: 3, number: 1, year: 2026, datePublished: '2026-06-15'}, {volume: 4, number: 1, year: 2026}]});
        const inPub = {published: true, issue: {volume: 1, number: 1, year: 2025}}; const inFut = {published: true, issue: {volume: 1, number: 2, year: 2025}};
        const part = [{username: `${S.path.a}se`, role: 'sectionEditor'}, {username: `${S.path.a}sn`, role: 'sectionEditor', canChangeMetadata: false}];
        for (const k of ['A', 'C', 'U1', 'W', 'MA', 'MB', 'MC', 'MD', 'ME', 'MF', 'MT', 'MU', 'L1', 'L2', 'L4', 'L5', 'P1', 'D1']) await mk('a', k);
        for (const k of ['ROED', 'ROSE', 'ROSN', 'ROAU']) await mk('a', k, {participants: part});
        await mk('a', 'R', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}]}); await mk('a', 'SB', {decisions: []}); await mk('a', 'X', {decisions: ['initialDecline']}); await mk('a', 'XR', {decisions: ['sendExternalReview', 'decline'], reviewRounds: [{reviewers: []}]});
        for (const k of ['V', 'L3', 'U3', 'K']) await mk('a', k, inPub); for (const k of ['U2', 'U4', 'U5']) await mk('a', k, inFut);
        await mkCtx('b', {issues: [fut]}); await mk('b', 'B'); await mkCtx('c', {issues: [pub]}); await mk('c', 'CC'); await mkCtx('d'); await mk('d', 'D');
        const pay = {enabled: true, currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay by cheque.', publicationFee: 100};
        await mkCtx('f', {issues: [pub, fut], payments: pay}); for (const k of ['F1', 'F2', 'F3']) await mk('f', k);
        const {manualInstructions, ...noInstr} = pay; await mkCtx('g', {issues: [pub], payments: noInstr}); await mk('g', 'G');
        await mkCtx('h', {issues: [pub], payments: {...pay, enabled: false}}); await mk('h', 'H'); await mkCtx('i', {issues: [pub], payments: {...pay, publicationFee: 0}}); await mk('i', 'I');
        try { await mkCtx('o', {issues: [pub], plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'Dep Ositor', depositorEmail: 'depositor@mail.test'}}}, enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication'], doiCreationTime: 'never', registrationAgency: 'crossrefplugin'}); } catch (e) { S.errors.o = String(e.message).slice(0, 500); }
        if (S.path.o) await mk('o', 'O');
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2));
        note(`K2 [${app.name}] ${RUN}: scratch contexts ${t}{a..o}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id}`).join(' ')}`);
        fact('seed', S);
    });
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    if (PARTS.length === 1 && on('seed')) return;
    const at = (ctx, p) => app.url(`/index.php/${S.path[ctx]}/en${p}`);
    const wf = (k) => at(S.subs[k].ctx, `/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`);
    const {page, close} = await launch(app); const guest = await launch(app);
    const errs = []; const bad = []; const sent = []; const asked = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 260)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
    page.on('response', (r) => {
        const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 180)}`);
        if (q.method() !== 'GET' && /\/api\//.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '').slice(0, 120)} ${flat(q.postData(), 240) || ''}`);
    });
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const marks = () => ({e: errs.length, b: bad.length, s: sent.length, d: asked.length});
    const since = (m) => ({errors: errs.slice(m.e), bad: bad.slice(m.b), sent: sent.slice(m.s), asked: asked.slice(m.d)});
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const top = () => page.getByRole('dialog').last();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    const as = async (who, ctx = 'a') => { await signIn(page, who === 'admin' ? 'admin' : `${S.path[ctx]}${who}`, {contextPath: S.path[ctx]}); await idle(page); };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await wait(500);
    }
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page);
        record(`k2-${label}`, {...s, info: i}); await shot(page, `k2-${label}`).catch(() => {});
        return {heading: i.heading, left: i.left, right: i.right, issueField: i.issueField, date: i.date, pages: i.pages, others: i.others, notices: s.notices, ...since(m)};
    }
    /** One side-menu entry pressed by its text. */
    async function press(label, snapLabel) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${label.replace(/[&]/g, '\\$&')}\\s*$`)}).last();
        if (!(await l.count())) return {missing: label, menu: (await wfInfo(page)).menu};
        const m = marks(); await l.click({timeout: 10000}); await wait(900); return snap(snapLabel, m);
    }
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    async function openAt(k, entry, label) { const m = marks(); await page.goto('about:blank'); await page.goto(wf(k)); await settle(); const r = await press(entry, label); return {...r, ...since(m)}; }
    /** One control of the right region pressed. */
    async function right(name, label) {
        let b = region('controls-right').getByRole('button', {name, exact: true}); let pressed = name;
        // beside a published version (or once unpublished) the journal's button reads "Publish"
        if (!(await b.count()) && name === PUBLISH && isOJS) { pressed = 'Publish'; b = region('controls-right').getByRole('button', {name: pressed, exact: true}); }
        if (!(await b.count())) return {missing: name, right: (await wfInfo(page)).right};
        const m = marks(); await b.click({timeout: 8000}); await wait(1500); return {pressed, ...(await snap(label, m))};
    }
    async function answer(name, label) {
        const b = top().getByRole('button', {name, exact: true}).last(); const m = marks();
        if (!(await b.count())) return {missing: name, offered: await top().getByRole('button').allInnerTexts().catch(() => null)};
        await b.click({timeout: 8000}); await wait(2000); return snap(label, m);
    }
    const sel = () => top().locator('select[name="issueId"]');
    /** The issue window: title, lines, what is selected, required mark, buttons. */
    async function readSel() {
        await sel().waitFor({timeout: 15000}); await wait(300);
        return {title: flat(await top().getByRole('heading').first().innerText().catch(() => null)), label: flat(await top().locator('.pkpFormFieldLabel').first().innerText().catch(() => null)), fields: await top().locator('select, input:not([type=hidden]), textarea').count(),
            ...(await sel().evaluate((s) => ({options: [...s.options].map((o) => o.textContent.trim()), selected: s.selectedIndex < 0 ? '(none)' : s.options[s.selectedIndex].textContent.trim(), selectedIndex: s.selectedIndex, required: s.required || s.getAttribute('aria-required')}))),
            requiredMark: await top().locator('.pkpFormFieldLabel__required').count(), buttons: (await top().getByRole('button').allInnerTexts()).map((x) => flat(x)), error: flat(await top().locator('.pkpFormField__error, .pkpFieldError').first().innerText().catch(() => null))};
    }
    async function choose(text) { await sel().waitFor({timeout: 15000}); const n = await sel().evaluate((s, x) => [...s.options].findIndex((o) => o.textContent.trim() === x), text); if (n < 0) throw new Error(`no option ${text}`); await sel().selectOption({index: n}); await page.waitForTimeout(300); return sel().evaluate((s) => (s.selectedIndex < 0 ? '(none)' : `${s.selectedIndex}: ${s.options[s.selectedIndex].textContent.trim()}`)); }
    async function closeWin(label) { const m = marks(); const b = top().getByRole('button', {name: 'Close', exact: true}).first(); await b.click({timeout: 6000}); await page.waitForTimeout(1500); await wait(800); return snap(label, m); }
    const confirmTexts = async () => ({title: flat(await top().getByRole('heading').first().innerText().catch(() => null)), text: flat(await top().innerText().catch(() => null), 700), buttons: (await top().getByRole('button').allInnerTexts()).map((x) => flat(x)).filter(Boolean)});
    const db = (k) => ({sub: sql(app, `select status, stage_id from submissions where submission_id=${S.subs[k].id}`), pubs: String(sql(app, `select p.version, p.status, coalesce(p.date_published::text,'-'), coalesce(p.issue_id::text,'-') from publications p where p.submission_id=${S.subs[k].id} order by p.publication_id`)).split('\n')});
    /** The reader page, signed out. */
    async function visit(k, label, tail = '') {
        const r = await guest.page.goto(at(S.subs[k].ctx, `/article/view/${S.subs[k].id}${tail}`)); await idle(guest.page); const body = flat(await guest.page.locator('.pkp_structure_main, body').first().innerText(), 1500) || '';
        if (label) { record(`k2-${label}`, await screen(guest.page)); await shot(guest.page, `k2-${label}`).catch(() => {}); }
        return {http: r.status(), title: await guest.page.title(), published: (body.match(/Published\s+\d{4}-\d{2}-\d{2}/) || [])[0] || null, issue: (body.match(/Issue Vol[^S]*?\(\d{4}\)/) || [])[0] || null, text: r.status() === 200 ? undefined : body.slice(0, 160)};
    }
    async function setPage(name, value, label) { const f = region('primary-items').locator(`[name="${name}"]`).first(); await f.waitFor({timeout: 15000}); await f.fill(value); const m = marks(); await region('primary-items').getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1800); return snap(label, m); }
    /** The "Issue" page's button pressed, an issue chosen and saved. */
    async function pageIssue(text, label) {
        const b = region('primary-items').locator('.pkpFormField--selectIssue').getByRole('button'); const button = flat(await b.first().innerText()); const m0 = marks(); await b.first().click(); await wait(1200);
        const window = await readSel(); await snap(`${label}-win`); const picked = await choose(text); const m = marks(); await top().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(2200); return {button, window, picked, opening: since(m0), after: await snap(label, m)};
    }
    /** The publish button with an issue already on the version, confirmed. */
    async function publishNow(k, label) {
        await openAt(k, 'Title & Abstract', `${label}-ta`); const o = {pressed: await right(PUBLISH, `${label}-window`)}; o.window = await confirmTexts();
        const name = o.window.buttons.find((x) => ['Publish', 'Post', 'Schedule For Publication'].includes(x)); o.confirmed = name || null;
        if (name) o.after = await answer(name, `${label}-after`);
        return o;
    }
    async function issuesList(ctx, tab = 'Future Issues') { await page.goto('about:blank'); await page.goto(at(ctx, '/manageIssues')); await wait(800); await page.getByRole('main').getByRole('tab', {name: tab, exact: true}).click(); await wait(900); return page.getByRole('tabpanel', {name: tab}); }
    /** A row action of the Issues page, its confirmation answered with "OK". */
    async function issueDo(ctx, tab, name, action, label) {
        const p = await issuesList(ctx, tab); const row = p.locator('tr.gridRow').filter({hasText: name}).first(); await row.locator('a.show_extras').first().click(); await page.waitForTimeout(500);
        const ctl = row.locator('xpath=following-sibling::tr[1]'); const links = (await ctl.getByRole('link').allInnerTexts()).map((x) => flat(x)); const m = marks(); await ctl.getByRole('link', {name: action, exact: true}).click(); await wait(1200);
        const w = top(); const window = flat(await w.innerText(), 500); await snap(`${label}-ask`); const box = w.locator('input[name=sendIssueNotification]'); if (await box.count()) await box.uncheck();
        await w.getByRole('button', {name: 'OK', exact: true}).click(); await wait(2500); const r = await snap(label, m); return {links, window, bad: r.bad, errors: r.errors, notices: r.notices, left: await p.locator('tr.gridRow').allInnerTexts().catch(() => null)};
    }

    try {
        if (isOJS && on('window')) await sect('window', async () => {
            await as('mgr'); const o = {}; facts.window = o; await openAt('A', 'Title & Abstract', 'wi-ta');
            await loc(page, 'publish button (OJS)', region('controls-right').getByRole('button', {name: PUBLISH, exact: true}));
            o.pressed = await right(PUBLISH, 'wi-open'); o.window = await readSel(); await loc(page, 'issue window: "Issue"', sel()); o.stacked = (await wfInfo(page)).others.length;
            o.saveBlank = await answer('Save', 'wi-save-blank'); o.afterBlank = await readSel().catch((e) => String(e.message).slice(0, 200)); o.saveEnabled = await top().getByRole('button', {name: 'Save', exact: true}).last().isEnabled();
            o.closeAfterRefusal = await closeWin('wi-closed-after-refusal'); o.dbAfter = db('A');
            for (const [k, picks] of [['future', ['--- Future Issues ---']], ['back', ['--- Back Issues ---']], ['blankAgain', [FUT, '']], ['refusedThenHeading', [null, '--- Future Issues ---']]]) {
                await openAt('A', 'Title & Abstract', `wi-${k}-ta`); o[`${k}Open`] = await right(PUBLISH, `wi-${k}-open`); o[`${k}Picked`] = [];
                for (const h of picks) { if (h === null) o[`${k}Refused`] = await answer('Save', `wi-${k}-refused`); else o[`${k}Picked`].push(await choose(h)); }
                o[`${k}Save`] = await answer('Save', `wi-${k}-saved`); o[`${k}Db`] = db('A'); o[`${k}Window`] = await sel().count(); if (o[`${k}Window`]) { o[`${k}After`] = await readSel(); await closeWin(`wi-${k}-closed`); } else { await page.waitForTimeout(3000); o[`${k}Later`] = await snap(`wi-${k}-later`); o[`${k}Page`] = await press('Issue', `wi-${k}-page`); }
            }
            await openAt('A', 'Title & Abstract', 'wi-ta2'); o.open3 = await right(PUBLISH, 'wi-open3'); o.close = await closeWin('wi-close-only'); await page.waitForTimeout(3000); o.closeLater = await snap('wi-close-later'); o.dbClose = db('A');
            o.otherButtons = await press('Metadata', 'wi-metadata'); await press('Title & Abstract', 'wi-ta3'); o.preview = (await wfInfo(page)).right; o.openAgain = await right(PUBLISH, 'wi-open-again'); o.againRead = await readSel(); await choose(FUT); o.closeWithChoice = await closeWin('wi-close-choice'); o.dbChoice = db('A');
            await openAt('A', 'Production', 'wi-prod'); const m = marks(); await region('action-items').getByRole('button', {name: PUBLISH, exact: true}).click(); await wait(1500); o.productionButton = await snap('wi-prod-pressed', m); fact('window', o);
            await as('mgr', 'b'); await page.goto(at('b', '/manageIssues')); await wait(800); await page.getByRole('link', {name: 'Create Issue', exact: true}).click(); await page.locator('input[name="volume"]').waitFor(); await wait(500);
            for (const [n, v] of [['volume', '2'], ['number', '1'], ['year', '2027'], ['title[en]', 'Arts & Crafts']]) await page.locator(`input[name="${n}"]`).fill(v);
            await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(2000); const j = facts.journals = {grid: await page.getByRole('main').locator('tr.gridRow').allInnerTexts().catch(() => null)};
            for (const [c, k] of [['b', 'B'], ['c', 'CC'], ['d', 'D']]) {
                await as('mgr', c); await openAt(k, 'Title & Abstract', `wi-${c}-ta`); const x = {pressed: await right(PUBLISH, `wi-${c}-open`)}; x.window = await readSel();
                if (c === 'd') { x.save = await answer('Save', 'wi-d-save'); x.after = await readSel(); x.close = await closeWin('wi-d-close'); x.page = await press('Issue', 'wi-d-page'); await region('primary-items').locator('.pkpFormField--selectIssue').getByRole('button').click(); await wait(1200); x.pageWindow = await readSel(); x.pageSave = await answer('Save', 'wi-d-pagesave'); x.pageAfter = await readSel(); await closeWin('wi-d-pageclose'); x.db = db('D'); }
                if (c === 'b') { await choose('Vol. 2 No. 1 (2027): Arts & Crafts').catch(async () => choose(x.window.options.find((z) => /Vol\. 2/.test(z)))); x.save = await answer('Save', 'wi-b-save'); x.confirm = await confirmTexts(); await closeWin('wi-b-close'); x.page = await press('Issue', 'wi-b-page'); }
                j[c] = x;
            }
            fact('journals', j);
        });

        if (isOJS && on('stay')) await sect('stay', async () => {
            await as('mgr');
            for (const [k, name] of [['C', FUT], ['R', FUT], ['SB', FUT], ['X', PUB], ['XR', PUB]]) {
                const o = {db0: db(k)}; facts[`stay:${k}`] = o; await openAt(k, 'Title & Abstract', `st-${k}-ta`); o.pressed = await right(PUBLISH, `st-${k}-open`); o.window = await readSel(); o.picked = await choose(name);
                o.saved = await answer('Save', `st-${k}-saved`); o.dbSaved = db(k); o.confirm = await confirmTexts(); o.closed = await closeWin(`st-${k}-closed`);
                o.again = await right(PUBLISH, `st-${k}-again`); o.againConfirm = await confirmTexts(); await closeWin(`st-${k}-again-closed`);
                o.page = await press('Issue', `st-${k}-page`); await page.reload(); await settle(); o.pageReloaded = await press('Issue', `st-${k}-page-reloaded`); await press('Title & Abstract', `st-${k}-ta2`); o.third = await right(PUBLISH, `st-${k}-third`); o.thirdConfirm = await confirmTexts(); await closeWin(`st-${k}-third-closed`); o.db = db(k);
                if (k === 'C') { // any way to take it off
                    await press('Issue', 'st-C-p2'); await region('primary-items').locator('.pkpFormField--selectIssue').getByRole('button').click(); await wait(1200); o.change = await readSel(); await sel().selectOption({index: 0}); o.changeBlank = await answer('Save', 'st-C-blank'); o.changeBlankWindow = await sel().count(); if (o.changeBlankWindow) { o.changeBlankRead = await readSel(); await closeWin('st-C-blank-closed'); } o.dbBlank = db(k); await page.reload(); await settle(); o.pageAfterBlank = await press('Issue', 'st-C-p3'); await press('Title & Abstract', 'st-C-ta9'); o.pressAfterBlank = await right(PUBLISH, 'st-C-press9'); o.pressAfterBlankSelect = await sel().count(); await closeWin('st-C-press9-closed');
                }
                fact(`stay:${k}`, o);
            }
        });

        if (isOJS && on('version')) await sect('version', async () => {
            await as('mgr'); const o = {db0: db('V')}; facts.version = o; await openAt('V', 'Title & Abstract', 've-ta'); o.create = await right('Create New Version', 've-create'); o.yes = await answer('Yes', 've-yes'); o.db1 = db('V');
            o.pressed = await right(PUBLISH, 've-open'); o.window = await confirmTexts(); await closeWin('ve-closed'); o.page = await press('Issue', 've-page'); o.change = await pageIssue(FUT, 've-change'); await press('Title & Abstract', 've-ta2'); o.pressed2 = await right(PUBLISH, 've-open2'); o.window2 = await confirmTexts();
            o.confirmed = await answer(o.window2.buttons.includes(PUBLISH) ? PUBLISH : 'Publish', 've-confirmed'); o.db2 = db('V'); o.page2 = await press('Issue', 've-page2'); o.reader = await visit('V', 've-reader'); fact('version', o);
            const u = {db0: db('K')}; await openAt('K', 'Title & Abstract', 've-K-ta'); u.unpublish = await right('Unpublish', 've-K-un'); u.done = await answer('Unpublish', 've-K-done'); u.db1 = db('K'); u.pressed = await right(PUBLISH, 've-K-open'); u.window = await confirmTexts(); await closeWin('ve-K-closed'); u.page = await press('Issue', 've-K-page'); fact('kept', u);
        });

        if (isOJS && on('decide')) await sect('decide', async () => {
            await as('mgr');
            for (const [k, name, date] of [['MA', FUT, ''], ['MB', PUB, ''], ['MC', PUB, '2025-01-10'], ['MD', FUT, '2025-01-10'], ['ME', PUB, '2030-01-01'], ['MF', FUT, '2030-01-01'], ['MT', PUB, TODAY], ['MU', FUT, TODAY]]) {
                const o = {name, date}; facts[`decide:${k}`] = o; await openAt(k, 'Issue', `de-${k}-page`); if (date) o.dateSaved = await setPage('datePublished', date, `de-${k}-date`); o.assign = await pageIssue(name, `de-${k}-assigned`); o.db0 = db(k);
                o.flow = await publishNow(k, `de-${k}`); o.db = db(k); o.page = await press('Issue', `de-${k}-page2`); o.reader = await visit(k, `de-${k}-reader`); fact(`decide:${k}`, o);
            }
        });

        if (isOJS && on('live')) await sect('live', async () => {
            await as('mgr'); const V2 = 'Vol. 2 No. 1 (2026)'; const V3 = 'Vol. 3 No. 1 (2026)'; const V4 = 'Vol. 4 No. 1 (2026)'; const all = ['L1', 'L2', 'L3', 'L4', 'L5']; const o = {today: TODAY}; facts.live = o;
            const state = async (label, ks) => { const r = {}; for (const k of ks) r[k] = {db: db(k), reader: await visit(k, `li-${label}-${k}`)}; return r; };
            await openAt('L3', 'Title & Abstract', 'li-L3-ta'); await right('Create New Version', 'li-L3-create'); await answer('Yes', 'li-L3-yes');
            for (const [k, name, date] of [['L1', V2, ''], ['L2', V2, '2025-01-10'], ['L3', V2, ''], ['L4', V2, ''], ['L5', V2, '2030-01-01'], ['P1', V3, ''], ['D1', V4, '']]) {
                await openAt(k, 'Issue', `li-${k}-page`); if (date) await setPage('datePublished', date, `li-${k}-date`); await pageIssue(name, `li-${k}-assigned`); if (k !== 'L4') { const f = await publishNow(k, `li-${k}`); o[`sched${k}`] = {window: f.window, confirmed: f.confirmed, left: f.after && f.after.left}; }
            }
            o.scheduled = await state('sched', [...all, 'P1', 'D1']);
            o.publish = await issueDo('a', 'Future Issues', V2, 'Publish Issue', 'li-publish'); o.published = await state('pub', all); const g = await guest.page.goto(at('a', '/issue/current')); o.toc = {http: g.status(), text: flat(await guest.page.locator('.obj_issue_toc').first().innerText().catch(() => null), 700)};
            o.pages = {}; for (const k of all) { const r = await openAt(k, 'Issue', `li-pub-${k}-page`); o.pages[k] = {left: r.left, field: r.issueField, date: r.date}; }
            o.unpublish = await issueDo('a', 'Back Issues', V2, 'Unpublish Issue', 'li-unpublish'); o.unpublished = await state('unpub', all); o.unpages = {}; for (const k of all) { const r = await openAt(k, 'Issue', `li-unpub-${k}-page`); o.unpages[k] = {left: r.left, field: r.issueField, date: r.date, right: r.right}; }
            o.del = await issueDo('a', 'Future Issues', V2, 'Delete', 'li-delete'); o.deleted = await state('del', all); o.delpages = {}; for (const k of all) { const r = await openAt(k, 'Issue', `li-del-${k}-page`); o.delpages[k] = {left: r.left, field: r.issueField, date: r.date, right: r.right, bad: r.bad, errors: r.errors}; }
            await openAt('L1', 'Title & Abstract', 'li-del-L1-ta'); const x = await right(PUBLISH, 'li-del-L1-press'); o.delPress = {others: x.others, bad: x.bad, errors: x.errors};
            o.publishV3 = await issueDo('a', 'Future Issues', V3, 'Publish Issue', 'li-publish3'); o.publishedV3 = await state('pub3', ['P1']); o.delV3 = await issueDo('a', 'Back Issues', V3, 'Delete', 'li-delete3'); o.deletedV3 = await state('del3', ['P1']); o.delV3page = await openAt('P1', 'Issue', 'li-del3-P1-page');
            o.delV4 = await issueDo('a', 'Future Issues', V4, 'Delete', 'li-delete4'); o.deletedV4 = await state('del4', ['D1']); o.delV4page = await openAt('D1', 'Issue', 'li-del4-D1-page'); fact('live', o);
        });

        if (isOJS && on('page')) await sect('page', async () => {
            await as('mgr'); const o = {}; facts.page = o; const btn = () => region('primary-items').locator('.pkpFormField--selectIssue').getByRole('button').first(); await openAt('U1', 'Title & Abstract', 'pa-U1-ta');
            o.first = await press('Issue', 'pa-U1'); await loc(page, '"Issue" page: the issue button', btn()); o.labels = (await wfInfo(page)).labels; const m = marks(); await btn().click(); await wait(1200); o.window = await readSel(); await snap('pa-U1-win'); o.closed = await closeWin('pa-U1-closed'); o.closedSince = since(m); o.db0 = db('U1');
            o.openAgain = (await (async () => { await btn().click(); await wait(1200); return readSel(); })()); o.blank = await answer('Save', 'pa-U1-blank'); await closeWin('pa-U1-blank-closed');
            o.assigned = await pageIssue(FUT, 'pa-U1-assigned'); o.dbAssigned = db('U1'); await page.reload(); await settle(); o.reloaded = await press('Issue', 'pa-U1-reloaded'); const s = marks(); await region('primary-items').getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1800); o.pageSave = await snap('pa-U1-pagesave', s); await page.reload(); await settle(); o.reloaded2 = await press('Issue', 'pa-U1-reloaded2'); o.db1 = db('U1');
            await btn().click(); await wait(1200); o.change = await readSel(); await closeWin('pa-U1-change-closed');
            const a = region('primary-items').locator('.pkpFormField--selectIssue a').first(); if (await a.count()) { const href = await a.getAttribute('href'); const mm = marks(); const popup = page.context().waitForEvent('page', {timeout: 4000}).catch(() => null); await a.click(); const pp = await popup; await wait(1500); const q = pp || page; o.link = {href, newTab: !!pp, url: rel(q.url()), title: await q.title(), body: flat(await q.locator('body').innerText(), 300), ...since(mm)}; await shot(q, 'k2-pa-U1-link').catch(() => {}); if (pp) await pp.close(); }
            // unsaved text on the page while the issue window saves, then left by the side menu
            const w = {}; await openAt('W', 'Issue', 'pa-W'); await region('primary-items').locator('[name="pages"]').fill('12-15'); w.assign = await pageIssue(FUT, 'pa-W-assigned'); w.db = db('W'); w.pagesDb = sql(app, `select setting_value from publication_settings where publication_id=${S.subs.W.pub} and setting_name='pages'`);
            const f = region('primary-items').locator('[name="pages"]'); await f.fill('20-25'); w.left = await press('Metadata', 'pa-W-left'); w.back = await press('Issue', 'pa-W-back'); await page.reload(); await settle(); w.reloaded = await press('Issue', 'pa-W-reloaded'); o.unsaved = w; fact('page', o);
            const u = {}; facts['page:scheduledToPublished'] = u; u.first = await openAt('U2', 'Issue', 'pa-U2'); u.toPublished = await pageIssue(PUB, 'pa-U2-pub'); u.db = db('U2'); u.reader = await visit('U2', 'pa-U2-reader'); await page.reload(); await settle(); u.reloaded = await press('Issue', 'pa-U2-reloaded'); await press('Title & Abstract', 'pa-U2-ta'); u.unschedule = await right('Unschedule', 'pa-U2-unschedule'); u.unscheduled = await answer('Unschedule', 'pa-U2-unscheduled'); u.press = await right(PUBLISH, 'pa-U2-press'); u.window = await confirmTexts(); u.confirm = await answer('Publish', 'pa-U2-confirm'); u.db2 = db('U2'); u.reader2 = await visit('U2', 'pa-U2-reader2'); fact('page:scheduledToPublished', u);
            const n = {first: await openAt('U5', 'Issue', 'pa-U5')}; facts['page:scheduledToBlank'] = n; n.toBlank = await pageIssue('', 'pa-U5-blank'); n.window = await sel().count(); if (n.window) await closeWin('pa-U5-closed'); n.db = db('U5'); await page.reload(); await settle(); n.reloaded = await press('Issue', 'pa-U5-reloaded'); await press('Title & Abstract', 'pa-U5-ta'); n.unschedule = await right('Unschedule', 'pa-U5-unschedule'); n.unscheduled = await answer('Unschedule', 'pa-U5-unscheduled'); n.press = await right(PUBLISH, 'pa-U5-press'); n.pressSelect = await sel().count(); await closeWin('pa-U5-press-closed'); n.db2 = db('U5'); fact('page:scheduledToBlank', n);
            const v = {first: await openAt('U4', 'Issue', 'pa-U4')}; v.toOther = await pageIssue(FUT2, 'pa-U4-other'); v.db = db('U4'); fact('page:scheduledToOther', v);
            const p = {first: await openAt('U3', 'Issue', 'pa-U3')}; p.primary = (await wfInfo(page)).primary; p.inputs = await region('primary-items').locator('input, select, button').count(); p.save = await region('primary-items').getByRole('button', {name: 'Save', exact: true}).evaluateAll((b) => b.map((x) => x.disabled)); fact('page:published', p);
        });

        if (isOJS && on('fee')) await sect('fee', async () => {
            await as('mgr', 'f'); const o = {}; facts.fee = o; await openAt('F2', 'Title & Abstract', 'fe-F2-ta'); o.F2open = await right(PUBLISH, 'fe-F2-open'); o.F2window = await readSel(); await choose(FUT); o.F2saved = await answer('Save', 'fe-F2-saved'); o.F2refusal = await confirmTexts(); await closeWin('fe-F2-closed'); o.F2page = await press('Issue', 'fe-F2-page'); o.F2db = db('F2');
            for (const [k, name] of [['F1', PUB], ['F3', PUB]]) { await openAt(k, 'Issue', `fe-${k}-page`); await pageIssue(name, `fe-${k}-assigned`); await press('Title & Abstract', `fe-${k}-ta`); o[`${k}open`] = await right(PUBLISH, `fe-${k}-open`); o[`${k}refusal`] = await confirmTexts(); await closeWin(`fe-${k}-closed`);
                const head = panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: /^Payments/}).first(); const want = k === 'F1' ? /^Waive/i : /^Paid/i; o[`${k}button`] = await head.count();
                if (await head.count()) { await head.click(); await wait(700); const c = page.locator('.pkpWorkflow__submissionPayments .pkpDropdown__content'); const labels = await c.locator('input[type=radio]').evaluateAll((r) => r.map((x) => ((x.closest('label') || x.parentElement).textContent || '').trim())); o[`${k}choices`] = labels; const n = labels.findIndex((x) => want.test(x)); const m = marks(); await c.locator('input[type=radio]').nth(n).check(); await c.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); o[`${k}saved`] = {picked: labels[n], ...(await snap(`fe-${k}-fee-saved`, m))}; }
                o[`${k}flow`] = await publishNow(k, `fe-${k}-go`); o[`${k}db`] = db(k); }
            fact('fee', o); const q = {};
            for (const [c, k] of [['g', 'G'], ['h', 'H'], ['i', 'I']]) { await as('mgr', c); await openAt(k, 'Issue', `fe-${k}-page`); await pageIssue(PUB, `fe-${k}-assigned`); q[k] = {header: await panel().locator('[data-cy="sidemodal-header"]').getByRole('button').allInnerTexts(), flow: await publishNow(k, `fe-${k}`), db: db(k)}; }
            fact('feePartly', q);
        });

        if (isOJS && on('retired')) await sect('retired', async () => {
            await as('mgr'); const o = {}; facts.retired = o; await openAt('U3', 'Title & Abstract', 're-ta'); o.labels = (await wfInfo(page)).labels; o.taText = (await wfInfo(page)).primary; await page.goto(at('a', '/management/settings/workflow')); await wait(800); await page.locator('#submission-button').click().catch(() => {}); await page.locator('#metadata-button').click().catch(() => {}); await wait(600);
            await snap('re-metadata'); o.metadata = flat(await page.locator('#metadata').innerText().catch(() => null), 4000); o.summaryMentioned = /plain language/i.test(o.metadata || ''); const {id, pub} = S.subs.U3; o.addresses = {};
            for (const tail of [`/version/${pub}`, '/version/abc', '/version/999999', '/version', `/version/${S.subs.V.pub}`, `/version/${pub}x`]) o.addresses[tail.replace(String(pub), '{own}').replace(String(S.subs.V.pub), '{other}')] = await visit('U3', `re-addr-${tail.replace(/\W+/g, '')}`, tail);
            o.article = id; if (S.subs.O) { await as('mgr', 'o'); await openAt('O', 'Issue', 're-O-page'); await pageIssue(PUB, 're-O-assigned'); await press('Title & Abstract', 're-O-ta'); await right(PUBLISH, 're-O-open'); o.crossrefWindow = await confirmTexts(); o.crossrefDoi = sql(app, `select count(*) from publications where submission_id=${S.subs.O.id} and doi_id is not null`); }
            fact('retired', o);
        });

        if (isOJS && on('roles')) await sect('roles', async () => {
            for (const [who, k] of [['ed', 'ROED'], ['se', 'ROSE'], ['sn', 'ROSN'], ['au', 'ROAU'], ['admin', 'U4']]) {
                await as(who); const o = {}; const m = marks(); await page.goto(who === 'au' ? at('a', `/dashboard/mySubmissions?workflowSubmissionId=${S.subs[k].id}`) : wf(k)); await settle(); o.page = await press('Issue', `ro-${who}-page`); o.since = since(m); o.right = (await wfInfo(page)).right;
                const f = region('primary-items').locator('.pkpFormField--selectIssue').getByRole('button'); o.button = await f.count(); if (o.button) { o.disabled = await f.first().isDisabled(); o.pageSave = await region('primary-items').getByRole('button', {name: 'Save', exact: true}).evaluateAll((b) => b.map((x) => x.disabled)); if (!o.disabled && who !== 'admin') { const mm = marks(); await f.first().click(); await wait(1300); o.opened = await snap(`ro-${who}-win`, mm); if (await sel().count()) { o.window = await readSel(); await choose(FUT); o.saved = await answer('Save', `ro-${who}-saved`); } } }
                o.db = db(k); fact(`roles:${who}`, o);
            }
        });

        if (isOJS && on('stale')) await sect('stale', async () => {
            const p = tag(`u49k2${RUN}st`); S.path.j = p; await app.api.createContext({tag: p, context: {contactName: `Contact ${p}`, contactEmail: `${p}c@mail.test`}, users: [{username: `${p}mgr`, roles: ['manager']}, {username: `${p}au`, roles: ['author']}], sections: [{title: 'Articles', abbrev: 'ART', wordCount: 0}], issues: [{volume: 1, number: 2, year: 2025}, {volume: 1, number: 3, year: 2025}]});
            for (const k of ['T1', 'T2', 'T3']) { const r = await app.api.createSubmission({tag: `${p}${k}`, context: p, submitter: `${p}au`, title: `${k} k2 article`, decisions: ['skipExternalReview', 'sendToProduction']}); S.subs[k] = {ctx: 'j', id: r.submissionId, pub: r.publicationId}; }
            const o = facts.stale = {}; await as('mgr', 'j'); const other = await page.context().newPage();
            const drop = async (name) => { await other.goto(at('j', '/manageIssues')); await idle(other); await other.waitForTimeout(800); const row = other.locator('tr.gridRow').filter({hasText: name}).first(); await row.locator('a.show_extras').first().click(); await other.waitForTimeout(500); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Delete', exact: true}).click(); await idle(other); await other.waitForTimeout(900); await other.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await idle(other); await other.waitForTimeout(1500); return (await other.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); };
            // T1: on the version already, deleted, then the publish button on the page still open
            await openAt('T1', 'Issue', 'sl-T1-page'); await pageIssue(FUT, 'sl-T1-assigned'); await press('Title & Abstract', 'sl-T1-ta'); o.drop1 = await drop(FUT); o.db1 = db('T1'); o.pressed = await right(PUBLISH, 'sl-T1-press'); o.select = await sel().count(); o.window = await confirmTexts(); o.closed = await closeWin('sl-T1-closed'); o.again = await right(PUBLISH, 'sl-T1-again'); o.againSelect = await sel().count(); await closeWin('sl-T1-again-closed');
            // T2: chosen in the window, deleted before "Save"
            await openAt('T2', 'Title & Abstract', 'sl-T2-ta'); await right(PUBLISH, 'sl-T2-open'); await choose(FUT2); o.drop2 = await drop(FUT2); o.save = await answer('Save', 'sl-T2-save'); o.saveRead = await sel().count() ? await readSel() : null; o.db2 = db('T2'); await other.close();
            // T3: the issue taken off with "Change Issue" and the blank choice, then the page's own "Save" without a reload
            await page.goto(at('j', '/manageIssues')); await wait(800); await page.getByRole('link', {name: 'Create Issue', exact: true}).click(); await page.locator('input[name="volume"]').waitFor(); await wait(500); for (const [n, v] of [['volume', '5'], ['number', '1'], ['year', '2027']]) await page.locator(`input[name="${n}"]`).fill(v); const box = page.locator('input[name="showTitle"]'); if (await box.count() && await box.isChecked()) await box.uncheck(); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(2000);
            await openAt('T3', 'Issue', 'sl-T3-page'); o.t3assign = (await pageIssue('Vol. 5 No. 1 (2027)', 'sl-T3-assigned')).after; o.t3db1 = db('T3'); o.t3blank = (await pageIssue('', 'sl-T3-blank')).after; o.t3db2 = db('T3'); await press('Title & Abstract', 'sl-T3-ta'); o.t3back = await press('Issue', 'sl-T3-back');
            await pageIssue('Vol. 5 No. 1 (2027)', 'sl-T3-assigned2'); await pageIssue('', 'sl-T3-blank2'); o.t3db3 = db('T3'); await setPage('pages', '7-9', 'sl-T3-pagesaved'); o.t3db4 = db('T3'); await page.reload(); await settle(); o.t3reloaded = await press('Issue', 'sl-T3-reloaded');
            await region('primary-items').locator('.pkpFormField--selectIssue').getByRole('button').click(); await wait(1200); o.controls = await top().locator('select, input:not([type=hidden]), textarea').evaluateAll((e) => e.map((x) => `${x.tagName} ${x.type} ${x.name} ${x.getClientRects().length}`));
        });

        if (isOJS && on('sole')) await sect('sole', async () => {
            await as('mgr', 'd'); const o = facts.sole = {}; await openAt('D', 'Title & Abstract', 'so-ta'); await right(PUBLISH, 'so-open'); o.window = await readSel(); o.picked = await choose(''); o.save = await answer('Save', 'so-save'); o.windowLeft = await sel().count(); await page.waitForTimeout(3000); o.later = await snap('so-later'); o.db = db('D');
        });

        if (!isOJS && on('control')) await sect('control', async () => {
            await as('mgr'); const o = {}; facts.control = o; const ta = await openAt('A', 'Title & Abstract', 'co-ta'); o.menu = (await wfInfo(page)).menu; o.right = ta.right; o.pressed = await right(PUBLISH, 'co-open'); o.window = await confirmTexts(); o.issueSelects = await page.locator('select[name="issueId"]').count(); await closeWin('co-closed'); o.closed = (await wfInfo(page)).others;
            o.issue = await press('Issue', 'co-noissue'); o.entry = await press(ENTRY, 'co-entry'); o.labels = (await wfInfo(page)).labels; o.text = (await wfInfo(page)).primary; o.nav = await page.goto(at('a', '/dashboard/editorial')).then(async () => { await wait(); return flat(await page.locator('nav, aside').first().innerText().catch(() => null), 900); }); fact('control', o);
        });
    } finally { await close(); await guest.close(); }
});
