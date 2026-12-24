// U49 on stable-3_5_0, claim check chunk K6: after publishing: what is written, "Unpublish" / "Unschedule", publishing
// again, the stage, the press's notices, emails, Activity Log, DOI, ORCID, search and catalog-record hand-over (spec
// lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md: Rules 8, 9, 9a, 10, 16, 17; the side effects "Nothing tells
// the Author", "Posted acknowledgements", "Activity log", "Passed along"; the settings "Preprint Posted" and "No switch for the
// rest"; register OPS2, OPS4, OPS6; notes b, p, q, v, w, x, z, aa, ac, f-ops2, f-ops4, f-ops6).
//
// Scratch contexts per app and run (tag u49k6<run>…): `a` (a license and "Author" as copyright holder set on screen), `b` (as
// created), `d` (DOIs "Upon publication"), `o` and `q` (ORCID on, member and public sandbox; not on part runs without `orcid`).
// PART= one or more of (comma separated, default all, this order; `seed` writes outFile('k6-seed.json'), which the others read, so a
// part alone needs a seed of the same PROBE_RUN; every part that changes a submission has its own ones, so a second run of such
// a part needs a new seed):
//   seed      contexts, users, submissions; a second contributor without an account, and the ORCID iDs, by SQL
//   license   Settings › Distribution › "License" of `a`, read and saved; must run before `cycle` and `sched`
//   cycle     P (empty date and fields), PD (date and fields filled), B (context as created): publish, unpublish ("Cancel" first),
//             publish again; after each act the pages, lists, reader page, Activity Log, emails and notices
//   sched     S (and S2 {OJS}): schedule, unschedule, schedule again, go live ({OJS} "Publish Issue" with and without its email,
//             {OMP} the daily check run by name, {OPS} unscheduled and posted)
//   versions  V: version 2 scheduled, unscheduled, published, unpublished; version 1 unpublished beside it; both; 2 alone
//   stage     {OJS OMP} CE published and CS scheduled from Copyediting, and taken back
//   notices   N and NS: every stage page per role before and after a saved date, publish, unpublish, an emptied date, a schedule
//   posted    {OPS} the emails: first post, version 2, scheduled, setting off, the older texts typed into the templates; {OJS OMP}
//             Settings › Workflow › "Emails" read as a control
//   doi       log lines and DOI status over publish, unpublish, version 2, with the DOI marked registered
//   orcid     the queued jobs after a publish and a schedule
//   search    the reader search over publish, schedule, unpublish (drains the fleet's jobs)
//   tomb      {OMP} the catalog's OAI records and the availability rows over publish, version 2, unpublish
//   lang      {OPS} the two acknowledgement templates' windows on a server with two form languages (its own context; read only)
//   settings  every settings tab's lines that speak of publishing, posting or scheduling
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U49-stable-3_5_0 PROBE_AGENT=ccK6 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K6/k6.js
// Facts: k6-facts-<run>-<app>.json; each screen k6-<label>-<run>-<app>.json / .png; parts that died: k6-summary. Nothing else is read.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, cli, drainJobs} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'license', 'cycle', 'sched', 'versions', 'stage', 'notices', 'posted', 'doi', 'orcid', 'search', 'tomb', 'lang', 'settings'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const day = (n = 0) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const FAR = '2030-01-01'; const REAL = '2025-03-15'; const CC = 'https://creativecommons.org/licenses/by/4.0';
const ID1 = 'https://sandbox.orcid.org/0000-0002-1825-0097';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The workflow panel as data. A stage entry with the coloured stripe ends in "[stripe]". */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 1200));
    if (!root) return {panel: false, others, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => (txt(b) || b.getAttribute('aria-label')) + (b.disabled ? ' [disabled]' : '')).filter(Boolean) : null);
    const [prim, act, cl, cr] = ['primary-items', 'action-items', 'controls-left', 'controls-right'].map(q);
    const editors = prim ? [...prim.querySelectorAll('iframe')].filter(vis).map((f) => `${f.id.replace(/_ifr$/, '')}=${f.contentDocument ? txt(f.contentDocument.body) : '?'}`) : null;
    const fields = prim ? [...prim.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(vis).map((x) => `${x.name || x.id}=${/checkbox|radio/.test(x.type) ? x.checked : x.value}`) : null;
    const main = root.querySelector('.pkp-modal-scroll-container') || root;
    return {panel: true, header: txt(header), headerButtons: btns(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), left: txt(cl), right: btns(cr), actions: btns(act), primary: prim ? txt(prim).slice(0, 1600) : null, editors, fields, whole: txt(main).slice(0, 6000),
        menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' ')), stripe: [...root.querySelectorAll('nav a')].filter((a) => /!border-s-8/.test(a.className)).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' ')), others};
}).catch((e) => ({error: String(e.message)}));

/** The dialog on top as data, its colours included. */
const dialogInfo = (page) => page.evaluate(() => {
    const d = [...document.querySelectorAll('[data-cy="dialog"]')].filter((e) => e.getClientRects().length > 0).pop(); if (!d) return null;
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const paint = (e) => { const c = getComputedStyle(e); return {color: c.color, background: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor} / ${c.borderLeftWidth} ${c.borderLeftColor}`}; };
    const coloured = [d, ...d.querySelectorAll('*')].map((e) => ({e, c: getComputedStyle(e)})).filter(({e, c}) => (parseFloat(c.borderLeftWidth) >= 3 || parseFloat(c.borderTopWidth) >= 3) || /negative|danger|warn/i.test(e.className && e.className.baseVal === undefined ? e.className : '')).map(({e}) => ({tag: e.tagName, cls: String(e.className).slice(0, 120), ...paint(e)})).slice(0, 8);
    return {title: txt(d.querySelector('h1, h2')), message: txt(d.querySelector('.modal-content')), buttons: [...d.querySelectorAll('button, a')].map((b) => ({name: txt(b), ...paint(b)})), coloured};
});

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const PUBLISH = isOPS ? 'Post' : 'Publish'; const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish'; const CREATE = 'Create New Version';
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry'; const PERM = 'Permissions & Disclosure'; const TA = 'Title & Abstract';
    const seedFile = outFile('k6-seed.json');
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k6 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 240)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        if (Object.keys(o).length) fact(name, o);
        record('k6-facts', facts, {merge: true}); record('k6-summary', parts, {merge: true});
    }
    const lines = (q) => String(sql(app, q)).split('\n').filter(Boolean);
    /** A second contributor, without an account, copied from the first. */
    function second(pub, email) {
        const first = lines(`select author_id from authors where publication_id=${pub} order by seq, author_id`)[0];
        const id = lines(`insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select '${email}', 1, publication_id, 1, user_group_id from authors where author_id=${first} returning author_id`)[0];
        sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) select ${id}, locale, setting_name, case when setting_name='givenName' then 'Second' else setting_value end from author_settings where author_id=${first}`);
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u49k6${RUN}`); const S = {t, subs: {}};
        const roles = {mgr: 'manager', mm: 'manager', se: 'sectionEditor', au: 'author', rd: 'reader', ...(isOPS ? {} : {le: 'layoutEditor'})};
        const doi = {enableDois: true, doiPrefix: '10.1234', doiCreationTime: 'publication', doiVersioning: false};
        const ctxs = {a: {}, b: {}, d: doi, o: {orcid: {enabled: true, apiType: 'memberSandbox'}}, q: {orcid: {enabled: true, apiType: 'publicSandbox'}}};
        for (const [c, more] of Object.entries(ctxs)) {
            await app.api.createContext({tag: `${t}${c}`, context: {contactName: 'Pat Principal', contactEmail: `${t}${c}pc@mail.test`}, users: Object.entries(roles).map(([k, r]) => ({username: `${t}${c}${k}`, roles: [r]})), ...more,
                ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}, {volume: 3, number: 1, year: 2027}, {volume: 4, number: 1, year: 2027}, {volume: 5, number: 1, year: 2027}]} : {})});
        }
        const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const C = {decisions: ['skipExternalReview']};
        const one = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {}; const live = {...P, published: true, ...one};
        const mk = async (c, k, spec, extra = false) => {
            const ctx = `${t}${c}`; const participants = [{username: `${ctx}se`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${ctx}le`, role: 'layoutEditor'}])];
            try { const r = await app.api.createSubmission({tag: `${ctx}${k}`, context: ctx, submitter: `${ctx}au`, title: `${k} k6 zq${k.toLowerCase()}${t.slice(-8)}`, participants, ...spec}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId, title: `${k} k6 zq${k.toLowerCase()}${t.slice(-8)}`, word: `zq${k.toLowerCase()}${t.slice(-8)}`}; if (extra) second(r.publicationId, `${ctx}x2@mail.test`); } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 400)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S.subs[k]));
        };
        await mk('a', 'P', P, true); await mk('a', 'PD', {...P, datePublished: REAL, copyrightHolder: 'Holder Hall', copyrightYear: 2019, ...one}, true); await mk('b', 'B', P); await mk('b', 'BD', {...P, datePublished: REAL, ...one});
        await mk('a', 'S', P, true); if (isOJS) await mk('a', 'S2', P);
        await mk('a', 'V', {...live, datePublished: REAL}, true);
        if (!isOPS) { await mk('a', 'CE', C); await mk('a', 'CS', C); }
        await mk('a', 'N', P); await mk('a', 'NS', P); if (!isOPS) await mk('a', 'NC', C);
        if (isOPS) for (const k of ['ZP', 'ZF', 'ZO', 'ZT', 'ZU']) await mk('a', k, P, true);
        await mk('d', 'DN', P); await mk('d', 'DS', P); await mk('d', 'DR', live);
        await mk('o', 'OP', P); await mk('o', 'OS', P); await mk('q', 'QP', P);
        for (const k of ['OP', 'OS', 'QP']) if (S.subs[k].pub) {
            const id = lines(`select author_id from authors where publication_id=${S.subs[k].pub} order by seq, author_id`)[0];
            for (const [n, v] of [['orcid', ID1], ['orcidIsVerified', '1'], ['orcidAccessToken', '00000000-1111-2222-3333-000000000001'], ['orcidAccessScope', '/activities/update'], ['orcidRefreshToken', '55555555-6666-7777-8888-000000000001'], ['orcidAccessExpiresOn', '2046-10-01 00:00:00']]) sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) values (${id}, '', '${n}', '${v}')`);
        }
        await mk('b', 'Q', P); await mk('b', 'QS', P); if (isOMP) await mk('b', 'T', {...P, publicationFormats: [{name: 'PDF', file: 'article.pdf'}]});
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2));
        note(`K6 [${app.name}] ${RUN}: scratch contexts ${t}{a,b,d,o,q}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', S);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const ctxOf = (k) => `${S.t}${S.subs[k].ctx}`;
    const at = (c, p) => app.url(`/index.php/${S.t}${c}/en${p}`);
    const wf = (k, view = 'editorial') => at(S.subs[k].ctx, `/dashboard/${view}?workflowSubmissionId=${S.subs[k].id}`);
    const OP = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';
    const pubUrl = (k, rest = '') => at(S.subs[k].ctx, `${OP}${S.subs[k].id}${rest}`);
    const {page, close} = await launch(app); const guest = await launch(app); const other = await launch(app);
    const errs = []; const bad = []; const sent = []; const asked = [];
    for (const p of [page, other.page, guest.page]) {
        p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 260)); });
        p.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
        p.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    }
    page.on('response', (r) => {
        const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 180)}`);
        if (q.method() !== 'GET' && /\/api\/|\$\$\$call/.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '').slice(0, 140)} ${flat(q.postData(), 240) || ''}`);
    });
    const marks = () => ({e: errs.length, b: bad.length, s: sent.length, d: asked.length});
    const since = (m) => ({errors: errs.slice(m.e), bad: bad.slice(m.b), sent: sent.slice(m.s), asked: asked.slice(m.d)});
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const top = () => page.getByRole('dialog').last();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    const as = async (who, c = 'a', pg = page) => { await signIn(pg, `${S.t}${c}${who}`, {contextPath: `${S.t}${c}`}); await idle(pg); };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await wait(500);
    }
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page); const d = await dialogInfo(page);
        record(`k6-${label}`, {...s, info: i, dialog: d}); await shot(page, `k6-${label}`).catch(() => {});
        return {header: i.header, headerButtons: i.headerButtons, heading: i.heading, left: i.left, right: i.right, stripe: i.stripe, primary: flat(i.primary, 500), fields: i.fields, editors: i.editors, dialog: d, others: d ? undefined : i.others, notices: s.notices, ...since(m)};
    }
    async function press(label, snapLabel) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)}).last();
        if (!(await l.count())) return {missing: label, menu: (await wfInfo(page)).menu};
        const m = marks(); await l.click({timeout: 10000}); await wait(900); return snap(snapLabel, m);
    }
    async function open(k, label, view) { const m = marks(); await page.goto('about:blank'); await page.goto(wf(k, view)); await settle(); return snap(label, m); }
    async function openAt(k, entry, label) { await page.goto('about:blank'); await page.goto(wf(k)); await settle(); return press(entry, label); }
    const ta = (k, label) => openAt(k, TA, label);
    async function right(name, label) {
        let b = region('controls-right').getByRole('button', {name, exact: true}); if (!(await b.count()) && isOJS && name === PUBLISH) b = region('controls-right').getByRole('button', {name: 'Schedule For Publication', exact: true});
        if (!(await b.count())) return {missing: name, right: (await wfInfo(page)).right};
        await loc(page, `controls-right: ${name}`, b); const pressed = flat(await b.first().innerText()); const m = marks(); await b.first().click({timeout: 8000}); await wait(1300); return {pressed, ...(await snap(label, m))};
    }
    const issueSelect = () => top().locator('select[name="issueId"]');
    const pickIssue = async (vol) => { const v = await issueSelect().locator('option').evaluateAll((os, x) => (os.find((o) => o.textContent.includes(`Vol. ${x} `)) || {}).value, String(vol)); await issueSelect().selectOption(v); };
    /** The publish button pressed, {OJS} the issue given when it is asked for, and the window confirmed. */
    async function publish(k, label, {vol = 1} = {}) {
        await ta(k, `${label}-ta`); const o = {press: await right(PUBLISH, `${label}-press`)}; if (o.press.missing) return o; o.pressed = o.press.pressed;
        o.issueWindow = isOJS && (await issueSelect().count()) > 0; if (o.issueWindow) { await pickIssue(vol); await top().locator('.pkpFormPage__footer button').last().click(); await wait(2200); await snap(`${label}-window`); }
        const w = page.locator('.pkpWorkflow__publishModal').last(); const b = w.locator('.pkpFormPage__footer button').last(); if (!(await b.count())) return {...o, noButton: flat(await top().innerText(), 400)};
        o.window = flat(await w.innerText(), 500); o.button = flat(await b.innerText()); if (o.issueWindow) o.logBetween = await logRows(`${label}-between`, k);
        const m = marks(); if (o.issueWindow) { await ta(k, `${label}-ta2`); await right(PUBLISH, `${label}-press2`); }
        await page.locator('.pkpWorkflow__publishModal .pkpFormPage__footer button').last().click({timeout: 8000}); await wait(2200); o.after = await snap(`${label}-after`, m); delete o.press; return o;
    }
    /** "Unpublish" / "Unschedule": the dialog read, "Cancel" pressed once when asked, then its own button. */
    async function takeBack(name, label, {cancel = false} = {}) {
        const o = {ask: await right(name, `${label}-ask`)}; if (o.ask.missing) return o; const dlg = () => page.locator('[data-cy="dialog"]').last();
        await loc(page, `the ${name} dialog's own button`, dlg().getByRole('button', {name, exact: true}));
        if (cancel) { const m = marks(); await dlg().getByRole('button', {name: 'Cancel', exact: true}).click(); await wait(1200); o.cancelled = await snap(`${label}-cancelled`, m); await right(name, `${label}-ask2`); }
        const m = marks(); await dlg().getByRole('button', {name, exact: true}).click(); await wait(2200); o.after = await snap(`${label}-done`, m); return o;
    }
    const closeTop = async () => { const b = top().getByRole('button', {name: 'Close', exact: true}).first(); if (await b.count()) await b.click({timeout: 6000}).catch(() => {}); await wait(1000); };
    const menuButton = () => region('controls-left').locator('button[aria-haspopup="menu"]').last();
    async function items() { if (!(await menuButton().count())) return null; await menuButton().click(); await page.waitForTimeout(500); const r = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await menuButton().click(); await page.waitForTimeout(400); return r; }
    async function choose(n, label) { const m = marks(); await menuButton().click(); await page.waitForTimeout(400); await page.getByRole('menuitem').nth(n - 1).click(); await page.waitForTimeout(900); await wait(); return snap(label, m); }
    async function saveField(name, value, label) { const f = region('primary-items').locator(`[name="${name}"]`).first(); if (await f.isDisabled()) { await region('primary-items').locator('.pkpFormField').filter({has: page.locator(`[name="${name}"]`)}).last().getByRole('button', {name: /Override/}).click(); await page.waitForTimeout(300); } await f.fill(value); await f.blur(); const m = marks(); await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1800); return snap(label, m); }
    async function setDate(k, value, label) { await openAt(k, ENTRY, `${label}-entry`); return saveField('datePublished', value, `${label}-saved`); }
    async function setIssue(k, vol, label) { await openAt(k, 'Issue', `${label}-page`); await region('primary-items').getByRole('button', {name: /^(Assign to Issue|Change Issue)$/}).first().click(); await wait(1500); await pickIssue(vol); const m = marks(); await top().locator('.pkpFormPage__footer button').last().click(); await wait(2000); return snap(`${label}-saved`, m); }
    async function create(k, label) { await ta(k, `${label}-ta`); const o = {ask: await right(CREATE, `${label}-ask`)}; if (o.ask.missing) return o; await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); o.after = await snap(`${label}-created`); return o; }
    const db = (k) => ({submission: lines(`select status, stage_id, current_publication_id from submissions where submission_id=${S.subs[k].id}`)[0], versions: lines(`select version, status, coalesce(date_published::text,'-')${isOJS ? ", coalesce(issue_id::text,'-')" : ''} from publications where submission_id=${S.subs[k].id} order by publication_id`)});
    async function logRows(label, k) {
        await page.goto('about:blank'); await page.goto(wf(k)); await settle(); const b = panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log'}).first(); if (!(await b.count())) return ['no Activity Log'];
        await b.click(); await wait(2200); const s = await screen(page); record(`k6-${label}`, s); await shot(page, `k6-${label}`).catch(() => {});
        return (await page.locator('[role="dialog"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 240));
    }
    const gained = (before, after) => { const left = [...before]; return after.filter((x) => { const i = left.indexOf(x); if (i < 0) return true; left.splice(i, 1); return false; }); };
    const PEOPLE = ['mgr', 'mm', 'se', 'au', 'rd', 'pc', 'x2', ...(isOPS ? [] : ['le'])];
    async function mails(c, from) { const out = {}; for (const p of PEOPLE) { const r = await app.mail._search({to: `${S.t}${c}${p}@mail.test`}); const l = (r.messages || []).filter((x) => new Date(x.Created) >= from); if (l.length) out[p] = l.map((x) => ({id: x.ID, subject: x.Subject, from: x.From && x.From.Address})); } return out; }
    async function visit(k, label, rest = '') {
        const r = await guest.page.goto(pubUrl(k, rest)); await idle(guest.page).catch(() => {}); const s = await screen(guest.page).catch(() => ({})); record(`k6-${label}`, s); const body = await guest.page.locator('body').innerText();
        return {status: r && r.status(), h1: flat(await guest.page.locator('h1').last().innerText({timeout: 2000}).catch(() => null)), dates: flat(await guest.page.locator('.date_published, .item.published').first().innerText({timeout: 1500}).catch(() => null), 200), copyright: (body.match(/Copyright.*|This work is licensed.*/g) || []).map((x) => flat(x, 200))};
    }
    /** The views of a role's own list that hold the item, read view by view from the side menu's own links. */
    async function lists(k, who, view, label) {
        const pg = other.page; await as(who, S.subs[k].ctx, pg); await pg.goto(at(S.subs[k].ctx, `/dashboard/${view}`)); await idle(pg); await pg.waitForTimeout(1200);
        const links = await pg.locator(`nav a[href*="currentViewId"], aside a[href*="currentViewId"], a[href*="dashboard/${view}?currentViewId"]`).evaluateAll((a) => [...new Map(a.map((x) => [x.href, x.innerText.replace(/\s+/g, ' ').trim()])).entries()].map(([href, t]) => ({href, t}))); const o = {views: links.map((l) => l.t), in: []};
        for (const l of links) { if (/review|revision|incomplete|needs editor|declined/i.test(l.t)) continue; await pg.goto('about:blank'); await pg.goto(l.href); await idle(pg); await pg.waitForTimeout(700); await idle(pg); const row = pg.locator('tr', {hasText: S.subs[k].title}).first(); if (await row.count()) { o.in.push(`${l.t.replace(/\s*\d+$/, '')}: ${flat(await row.innerText(), 160)}`); const s = await screen(pg); record(`k6-${label}-${who}-${(new URL(l.href).searchParams.get('currentViewId'))}`, s); } }
        return o;
    }
    /** Every page this chunk's rules speak of, as the manager, then the reader page and the lists. */
    async function state(k, label, {list = true, v} = {}) {
        const o = {ta: await ta(k, `${label}-ta`)}; if (v) o.ta = await choose(v, `${label}-ta-v`); o.items = await items(); const cut = (r) => ({left: r.left, right: r.right, fields: r.fields, editors: r.editors, primary: flat(r.primary, 260)});
        o.perm = cut(await press(PERM, `${label}-perm`)); o.entry = cut(await press(ENTRY, `${label}-entry`)); const p = isOPS || /Production/.test((await wfInfo(page)).menu.join()) ? await press('Production', `${label}-prod`) : {}; o.production = {primary: p.primary, stripe: p.stripe};
        o.ta = {header: o.ta.header, headerButtons: o.ta.headerButtons, left: o.ta.left, right: o.ta.right, stripe: o.ta.stripe}; o.reader = await visit(k, `${label}-reader`); o.db = db(k);
        if (list) o.lists = {mgr: await lists(k, 'mgr', 'editorial', label), au: await lists(k, 'au', 'mySubmissions', label)}; return o;
    }
    const lastLog = {};
    /** One act on an item, and everything it sent, logged and filed: read on screen (the log) and in the mail catcher. */
    async function act(k, label, fn) {
        if (!lastLog[k]) lastLog[k] = await logRows(`${label}-log0`, k);
        const from = new Date(Date.now() - 1000); const n0 = lines('select coalesce(max(notification_id),0) from notifications')[0]; const e0 = lines('select coalesce(max(log_id),0) from event_log')[0];
        const o = {did: await fn()}; const jobs = lines(`select substring(payload from '"displayName":"([^"]+)"') from jobs order by id desc limit 12`); drainJobs(app); await page.waitForTimeout(1200);
        const rows = await logRows(`${label}-log`, k); o.log = gained(lastLog[k], rows); lastLog[k] = rows; o.jobs = jobs;
        o.logStored = lines(`select e.message, coalesce(u.username,'-') from event_log e left join users u on u.user_id=e.user_id where e.log_id>${e0} and e.assoc_type=1048585 and e.assoc_id=${S.subs[k].id} order by e.log_id`);
        o.mails = await mails(S.subs[k].ctx, from); o.filed = lines(`select coalesce(u.username,'(no user)'), n.type, n.level from notifications n left join users u on u.user_id=n.user_id where n.notification_id>${n0} and n.assoc_type=1048585 and n.assoc_id=${S.subs[k].id} order by 1,2`); return o;
    }
    const {TasksPanel} = require('../../../pages/NotificationsPages.js');
    async function tasks(who, c, label) { const pg = other.page; await as(who, c, pg); await pg.goto(at(c, `/dashboard/${who === 'au' ? 'mySubmissions' : 'editorial'}`)); await idle(pg); const t = new TasksPanel(pg); try { await t.open(); await pg.waitForTimeout(500); const s = await screen(pg); record(`k6-${label}-tasks-${who}`, s); return (await t.rowTexts()).map((x) => flat(x, 200)); } catch (e) { return {error: String(e.message).slice(0, 200), url: rel(pg.url())}; } }
    async function publishIssue(c, name, notify, label) {
        await page.goto('about:blank'); await page.goto(at(c, '/manageIssues')); await wait(900); const row = page.locator('tr.gridRow').filter({hasText: name}).first(); await row.locator('a.show_extras').first().click(); await page.waitForTimeout(500);
        await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Publish Issue', exact: true}).click(); await wait(1200); const box = top().locator('input[name=sendIssueNotification]'); const o = {window: flat(await top().innerText(), 400), arrives: (await box.count()) ? await box.isChecked() : 'no box'};
        if (await box.count()) await box.setChecked(notify); const m = marks(); await top().getByRole('button', {name: 'OK', exact: true}).click(); await wait(3000); await snap(label, m); return {...o, ...since(m)};
    }

    try {
        await as('mgr');
        if (on('license')) await sect('license', async (o) => {
            for (const c of ['b', 'a']) {
                await as('mgr', c); await page.goto(at(c, '/management/settings/distribution#license')); await wait(1500); const form = page.locator('form').filter({has: page.locator('input[name="copyrightHolderType"]')}).first();
                const read = async () => form.locator('input:visible, select:visible').evaluateAll((e) => e.map((x) => `${x.name}[${x.value}]=${/radio|checkbox/.test(x.type) ? x.checked : 'text'} ${x.labels && x.labels[0] ? x.labels[0].innerText.replace(/\s+/g, ' ').trim().slice(0, 100) : ''}`));
                const s = await screen(page); record(`k6-li-${c}`, s); await shot(page, `k6-li-${c}`).catch(() => {}); o[c] = {arrives: await read()};
                if (c === 'a') { await form.locator('input[name="copyrightHolderType"][value="author"]').check(); await form.locator(`input[name="licenseUrl"][value="${CC}"]`).check(); const m = marks(); await form.getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500); await snap('li-a-saved', m); o.saved = since(m); await page.reload(); await wait(1500); o.reloaded = await read(); }
            }
            await as('mgr');
        });

        if (on('cycle')) await sect('cycle', async (o) => {
            for (const k of ['P', 'PD', 'B', 'BD']) {
                const x = o[k] = {}; const l = `cy-${k}`; const list = k === 'P'; await as('mgr', S.subs[k].ctx);
                if (k === 'PD') { await openAt(k, PERM, `${l}-perm`); x.licenseTyped = await saveField('licenseUrl', 'https://example.org/own-license', `${l}-perm-saved`); }
                x.s0 = await state(k, `${l}-0`, {list}); x.publish = await act(k, `${l}-pub`, () => publish(k, `${l}-pub`)); x.s1 = await state(k, `${l}-1`, {list}); if (/^B/.test(k)) continue;
                x.unpublish = await act(k, `${l}-unpub`, async () => { await ta(k, `${l}-unpub-ta`); return takeBack(UNPUBLISH, `${l}-unpub`, {cancel: true}); }); x.s2 = await state(k, `${l}-2`, {list});
                x.again = await act(k, `${l}-again`, () => publish(k, `${l}-again`)); x.s3 = await state(k, `${l}-3`, {list: false});
            }
            o.tasks = {au: await tasks('au', 'a', 'cy'), se: await tasks('se', 'a', 'cy')};
        });

        if (on('sched')) await sect('sched', async (o) => {
            await as('mgr'); for (const k of isOJS ? ['S', 'S2'] : ['S']) {
                const x = o[k] = {}; const l = `sc-${k}`; const vol = k === 'S' ? 2 : 3; if (!isOJS) await setDate(k, FAR, `${l}-date`); const full = k === 'S';
                if (full) x.s0 = await state(k, `${l}-0`); x.schedule = await act(k, `${l}-sch`, () => publish(k, `${l}-sch`, {vol})); x.s1 = await state(k, `${l}-1`, {list: full});
                if (full) { x.unschedule = await act(k, `${l}-uns`, async () => { await ta(k, `${l}-uns-ta`); return takeBack('Unschedule', `${l}-uns`, {cancel: true}); }); x.s2 = await state(k, `${l}-2`); x.again = await act(k, `${l}-again`, () => publish(k, `${l}-again`, {vol})); x.s3 = await state(k, `${l}-3`, {list: false}); }
                if (isOJS) x.live = await act(k, `${l}-live`, () => publishIssue('a', `Vol. ${vol} No. 1`, full, `${l}-issue`));
                else if (isOMP) { await setDate(k, day(-1), `${l}-due`); x.live = await act(k, `${l}-live`, async () => { const r = cli(app, 'lib/pkp/tools/scheduler.php', ['test', '--name=PKP\\task\\PublishSubmissions']); return {code: r.code, out: flat(r.stdout, 400), err: flat(r.stderr, 400)}; }); }
                else { await ta(k, `${l}-l0`); await takeBack('Unschedule', `${l}-l1`); await setDate(k, REAL, `${l}-due`); x.live = await act(k, `${l}-live`, () => publish(k, `${l}-live`)); }
                x.s4 = await state(k, `${l}-4`);
            }
            o.tasks = {au: await tasks('au', 'a', 'sc'), se: await tasks('se', 'a', 'sc')};
        });

        if (on('versions')) await sect('versions', async (o) => {
            await as('mgr'); const k = 'V'; o.s0 = await state(k, 've-0', {list: false}); const both = async (l, list = false) => ({v2: await state(k, `ve-${l}-v2`, {v: 2, list}), v1: await state(k, `ve-${l}-v1`, {v: 1, list: false})});
            o.create = await act(k, 've-new', () => create(k, 've-new')); o.draft = await both('draft'); if (isOJS) await setIssue(k, 4, 've-is2').catch((e) => { o.issueFailed = String(e.message).slice(0, 200); }); else await setDate(k, FAR, 've-far');
            o.retitled = await (async () => { await ta(k, 've-title'); const f = region('primary-items').frameLocator('iframe[id*="-title-control-en"]').first().locator('body'); await f.click(); await page.keyboard.press('End'); await page.keyboard.type(' SECOND'); await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1800); return snap('ve-title-saved'); })();
            o.schedule = await act(k, 've-sch', () => publish(k, 've-sch')); o.scheduled = await both('sch', true); o.unschedule = await act(k, 've-uns', async () => { await ta(k, 've-uns-ta'); await choose(2, 've-uns-v2'); return takeBack('Unschedule', 've-uns'); }); o.unscheduled = await both('uns');
            if (isOJS) await setIssue(k, 1, 've-is1'); else await setDate(k, '', 've-now'); o.publish2 = await act(k, 've-pub2', () => publish(k, 've-pub2')); o.published2 = await both('pub2');
            const back = (n, l) => act(k, l, async () => { await ta(k, `${l}-ta`); await choose(n, `${l}-v`); return takeBack(UNPUBLISH, l); }); const fwd = (n, l) => act(k, l, async () => { await ta(k, `${l}-pre`); await choose(n, `${l}-v`); const r = await right(PUBLISH, `${l}-press`); const b = page.locator('.pkpWorkflow__publishModal .pkpFormPage__footer button').last(); if (!(await b.count())) return r; const window = flat(await page.locator('.pkpWorkflow__publishModal').last().innerText(), 400); await b.click(); await wait(2200); return {window, after: await snap(`${l}-after`)}; });
            o.unpublish2 = await back(2, 've-un2'); o.only1 = await both('only1', true); o.again2 = await fwd(2, 've-ag2'); o.unpublish1 = await back(1, 've-un1'); o.only2 = await both('only2', true);
            o.unpublishBoth = await back(2, 've-un22'); o.none = await both('none', true); o.first2 = await fwd(2, 've-f2'); o.live2 = await both('live2', true); o.again1 = await fwd(1, 've-ag1'); o.end = await both('end');
        });

        if (on('stage') && !isOPS) await sect('stage', async (o) => {
            await as('mgr'); o.CE0 = await state('CE', 'st-CE0'); o.publish = await act('CE', 'st-CEp', () => publish('CE', 'st-CEp')); o.CE1 = await state('CE', 'st-CE1'); o.unpublish = await act('CE', 'st-CEu', async () => { await ta('CE', 'st-CEu-ta'); return takeBack(UNPUBLISH, 'st-CEu'); }); o.CE2 = await state('CE', 'st-CE2');
            if (isOMP) await setDate('CS', FAR, 'st-CSd'); o.schedule = await act('CS', 'st-CSp', () => publish('CS', 'st-CSp', {vol: 5})); o.CS1 = await state('CS', 'st-CS1'); o.unschedule = await act('CS', 'st-CSu', async () => { await ta('CS', 'st-CSu-ta'); const n = (await wfInfo(page)).right.includes('Unschedule') ? 'Unschedule' : UNPUBLISH; return takeBack(n, 'st-CSu'); }); o.CS2 = await state('CS', 'st-CS2');
        });

        if (on('notices')) await sect('notices', async (o) => {
            const STAGES = isOPS ? ['Production'] : ['Submission', ...(isOMP ? ['Internal Review', 'External Review'] : ['Review']), 'Copyediting', 'Production'];
            const read = async (k, l, who = 'mgr', pagesToo = false) => { await as(who, 'a'); const x = {}; const first = await open(k, `no-${l}-${who}`, who === 'au' ? 'mySubmissions' : 'editorial'); x.lands = {heading: first.heading, header: first.header}; const menu = (await wfInfo(page)).menu; for (const e of pagesToo ? menu.filter((z) => !/^(Workflow|Publication|Preprint|Marketing)$/.test(z)) : STAGES) { const r = await press(e, `no-${l}-${who}-${e.replace(/\W+/g, '')}`); if (r.missing) { x[e] = 'no such entry'; continue; } const w = await wfInfo(page); x[e] = {primary: flat(r.primary, 520), speaks: /Awaiting approval|catalog|published\./i.test(w.whole) ? (w.whole.match(/(Awaiting approval\.|Catalog Management|The monograph[^.]*\.[^.]*\.|Submission published\.|Status)/g) || []) : []}; } await as('mgr', 'a'); return x; };
            const roles = async (k, l) => { const x = {}; for (const w of ['mgr', 'se', ...(isOPS ? [] : ['le']), 'au']) x[w] = await read(k, l, w, w === 'mgr'); return x; };
            await as('mgr'); o.never = await roles('N', 'never'); if (!isOPS) o.copyediting = await read('NC', 'nc');
            await setDate('N', '2025-06-01', 'no-date'); o.dateSaved = await read('N', 'dated'); await setDate('N', '', 'no-undate'); o.dateEmptied = await read('N', 'undated');
            await publish('N', 'no-pub'); o.published = await roles('N', 'pub'); await ta('N', 'no-un'); await takeBack(UNPUBLISH, 'no-un'); o.unpublished = await roles('N', 'unpub'); await setDate('N', '', 'no-empty'); o.emptiedAfter = await read('N', 'empty'); await publish('N', 'no-pub2'); o.publishedAgain = await read('N', 'pub2'); await create('N', 'no-v2'); o.version2 = await read('N', 'v2'); 
            if (!isOJS) await setDate('NS', FAR, 'no-far'); await publish('NS', 'no-sch', {vol: 5}); o.scheduled = await read('NS', 'sch'); await ta('NS', 'no-uns'); const n = (await wfInfo(page)).right.includes('Unschedule') ? 'Unschedule' : UNPUBLISH; o.took = n; await takeBack(n, 'no-uns'); o.unscheduled = await read('NS', 'unsch');
        });

        if (on('posted')) await sect('posted', async (o) => {
            const {WorkflowEmailsSettingsPage} = require('../../../pages/EmailsPages.js'); await as('mgr'); const E = new WorkflowEmailsSettingsPage(page, `${S.t}a`); await E.goto(); if (E.openTab) await E.openTab().catch(() => {}); await wait(900);
            const tab = async (l) => { const s = await screen(page); record(`k6-po-${l}`, s); await shot(page, `k6-po-${l}`).catch(() => {}); return {radios: await page.locator('#emails input[type=radio]').evaluateAll((e) => e.map((x) => `${x.name}[${x.value}]=${x.checked} ${(x.closest('label') || {}).innerText || ''}`.replace(/\s+/g, ' ').trim())), says: flat(await page.locator('#emails').innerText(), 2500)}; };
            o.tab = await tab('tab'); if (!isOPS) return;
            const full = async (m) => { if (!m) return null; const f = await app.mail.fullMessage(m.id); const links = [...String(f.HTML).matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gs)].map((x) => ({href: x[1].replace(/&amp;/g, '&'), text: flat(x[2])})); return {from: f.From, to: f.To, cc: f.Cc, subject: f.Subject, text: flat(f.Text, 1500), links}; };
            const post = async (k, l) => { const r = await act(k, `po-${l}`, () => publish(k, `po-${l}`)); r.db = db(k); r.reader = await visit(k, `po-${l}-reader`); r.full = {}; for (const p of ['au', 'x2']) r.full[p] = await full((r.mails[p] || [])[0]); return r; };
            o.first = await post('ZP', 'first'); const link = o.first.full.au && o.first.full.au.links[0];
            if (link) {
                const g = guest.page; await g.goto(link.href); await idle(g); record('k6-po-link-out', await screen(g)); o.linkOut = {url: rel(g.url()), text: flat(await g.locator('body').innerText(), 300)};
                await g.locator('input[name="username"]').first().fill(`${S.t}aau`); const pw = g.locator('input[name="password"]').first(); await pw.evaluate((e) => e.removeAttribute('maxlength')); await pw.fill(`${S.t}aau${S.t}aau`); await g.locator('form#login button[type="submit"], form.login button.submit, form button.submit').first().click(); await g.waitForLoadState(); await idle(g); await g.waitForTimeout(1500); const s = await screen(g); record('k6-po-link-au', s); await shot(g, 'k6-po-link-au').catch(() => {}); o.linkAu = {url: rel(g.url()), text: flat(s.text.dialog || s.text.main, 400)};
                await g.context().clearCookies();
                await as('se', 'a', other.page); await other.page.goto(link.href); await idle(other.page); await other.page.waitForTimeout(1500); const t = await screen(other.page); record('k6-po-link-se', t); o.linkSe = {url: rel(other.page.url()), text: flat(t.text.dialog || t.text.main, 300)};
            }
            await create('ZP', 'po-v2'); o.version2 = await post('ZP', 'v2'); const l2 = o.version2.full.au && o.version2.full.au.links[0]; if (l2) { const r = await guest.page.goto(l2.href); o.link2 = {url: rel(guest.page.url()), status: r.status()}; }
            await ta('ZP', 'po-re'); await takeBack(UNPUBLISH, 'po-re'); o.again2 = await post('ZP', 'again2');
            await setDate('ZF', FAR, 'po-far'); o.scheduled = await post('ZF', 'far');
            // the texts of a server set up before the correction, typed into this server's templates
            const {ManageEmailsPage} = require('../../../pages/EmailsPages.js'); const M = new ManageEmailsPage(page, `${S.t}a`); const NAMES = ['Posted Acknowledgement', 'New Version Posted']; o.templates = {};
            const tail = async (from, to, l) => { for (const n of NAMES) { try { await M.goto(); const w = await M.openEmail(n); if (w.kind === 'several') await M.openTemplate(w.window, (await M.templateRowsRead(w.window))[0].name); const html = await M.bodyHtml(); await page.evaluate(([id, h]) => { const ed = window.tinymce.get(id); ed.setContent(h); ed.fire('change'); ed.fire('blur'); }, [M.bodyId(), html.includes(from) ? html.replace(from, to) : `${html}<p>${to}</p>`]); await wait(400); await snap(`po-tpl-${l}-${n.replace(/\W+/g, '')}`); await M.saveTemplate(); o.templates[`${l}:${n}`] = {kind: w.kind, before: flat(html, 900)}; } catch (e) { o.templates[`${l}:${n}`] = {error: String(e.message).slice(0, 300)}; await snap(`po-tpl-${l}-err`); } } };
            await page.goto(at('a', '/management/settings/manageEmails')); await wait(1500); o.names = (await page.locator('.listPanel__itemTitle').allInnerTexts()).map((x) => flat(x)).filter((x) => /post/i.test(x));
            await tail('{$contextSignature}', '{$signature}', 'old'); o.oldFirst = await post('ZT', 'old1'); await create('ZT', 'po-old-v2'); o.oldSecond = await post('ZT', 'old2'); await tail('{$signature}', '{$contextSignature}', 'new'); o.newFirst = await post('ZU', 'new1'); await create('ZU', 'po-new-v2'); o.newSecond = await post('ZU', 'new2');
            // "Do not send an email."
            await E.goto(); if (E.openTab) await E.openTab().catch(() => {}); await wait(600); await page.locator('#emails label').filter({hasText: 'Do not send an email.'}).filter({has: page.locator('input[name="postedAcknowledgement"]')}).locator('input').check(); const m = marks(); await E.saveButton().click(); await wait(1500); o.offSaved = since(m).sent; await page.reload(); await wait(1200); o.offTab = (await tab('off')).radios; o.off = await post('ZO', 'off'); await create('ZO', 'po-off-v2'); o.offV2 = await post('ZO', 'off2');
        });

        if (on('doi')) await sect('doi', async (o) => {
            await as('mgr', 'd'); const title = (k) => S.subs[k].title;
            const dois = async (l) => { await page.goto('about:blank'); await page.goto(at('d', '/dois')); await wait(1500); const s = await screen(page); record(`k6-doi-${l}`, s); await shot(page, `k6-doi-${l}`).catch(() => {}); return {rows: (await page.getByRole('listitem').filter({hasText: 'k6 zq'}).allInnerTexts()).map((x) => flat(x, 260)), stored: lines(`select s.submission_id, p.version, d.doi, d.status from publications p join submissions s using (submission_id) left join dois d on d.doi_id=p.doi_id where s.submission_id in (${['DN', 'DS', 'DR'].map((k) => S.subs[k].id).join(',')}) order by 1,2`)}; };
            const mark = async (k, l) => { await page.goto(at('d', '/dois')); await wait(1500); await page.getByRole('listitem').filter({hasText: title(k)}).getByRole('checkbox').first().check(); await page.getByRole('button', {name: 'Bulk Actions'}).first().click(); await page.waitForTimeout(400); await page.getByRole('button', {name: 'Mark DOIs Registered', exact: true}).first().click(); await page.waitForTimeout(700); const d = top(); const t = flat(await d.innerText(), 300); await d.getByRole('button', {name: /^(Mark DOIs Registered|OK|Yes)$/}).last().click(); await wait(1500); await snap(`doi-mark-${l}`); return t; };
            o.before = await dois('0'); o.publish = await act('DN', 'doi-pub', () => publish('DN', 'doi-pub')); o.after = await dois('1'); if (!isOJS) await setDate('DS', FAR, 'doi-far'); o.schedule = await act('DS', 'doi-sch', () => publish('DS', 'doi-sch', {vol: 2})); o.afterSchedule = await dois('2');
            for (const k of ['DN', 'DR']) o[`mark:${k}`] = await mark(k, k); o.marked = await dois('3');
            o.unpublish = await act('DN', 'doi-un', async () => { await ta('DN', 'doi-un-ta'); return takeBack(UNPUBLISH, 'doi-un'); }); o.afterUnpublish = await dois('4'); o.again = await act('DN', 'doi-ag', () => publish('DN', 'doi-ag')); o.afterAgain = await dois('5');
            o.create = await act('DR', 'doi-v2', () => create('DR', 'doi-v2')); o.afterCreate = await dois('6'); o.publish2 = await act('DR', 'doi-p2', () => publish('DR', 'doi-p2')); o.afterPublish2 = await dois('7');
        });

        if (on('orcid')) await sect('orcid', async (o) => {
            for (const [k, c, sched] of [['OP', 'o', false], ['OS', 'o', true], ['QP', 'q', false]]) {
                await as('mgr', c); if (sched && !isOJS) await setDate(k, FAR, `or-${k}`); const j0 = lines('select coalesce(max(id),0) from jobs')[0]; const r = await publish(k, `or-${k}`, {vol: sched ? 2 : 1});
                o[k] = {window: r.window, left: r.after && r.after.left, jobs: lines(`select substring(payload from '"displayName":"([^"]+)"') from jobs where id>${j0} order by id`), orcidJobs: lines(`select left(payload, 700) from jobs where id>${j0} and payload ilike '%orcid%' order by id`), db: db(k)};
            }
            const s = await screen(page); record('k6-or-end', s);
        });

        if (on('search')) await sect('search', async (o) => {
            await as('mgr', 'b'); const look = async (k, l) => { const r = await guest.page.goto(at('b', `/search?query=${S.subs[k].word}`)); await idle(guest.page); const s = await screen(guest.page); record(`k6-se-${l}`, s); return {status: r.status(), found: (await guest.page.locator('main, .pkp_structure_main').first().innerText()).includes(S.subs[k].title), text: flat(await guest.page.locator('main, .pkp_structure_main').first().innerText(), 260)}; };
            drainJobs(app); o.before = await look('Q', '0'); await publish('Q', 'se-pub'); o.atOnce = await look('Q', '1'); drainJobs(app); o.afterJobs = await look('Q', '2');
            await ta('Q', 'se-un'); await takeBack(UNPUBLISH, 'se-un'); o.unpublishedAtOnce = await look('Q', '3'); drainJobs(app); o.unpublished = await look('Q', '4'); await publish('Q', 'se-again'); drainJobs(app); o.again = await look('Q', '5');
            if (!isOJS) await setDate('QS', FAR, 'se-far'); await publish('QS', 'se-sch', {vol: 2}); drainJobs(app); o.scheduled = await look('QS', '6');
        });

        if (on('tomb') && isOMP) await sect('tomb', async (o) => {
            await as('mgr', 'b'); const read = async (l) => { const r = await guest.page.request.get(at('b', '/oai?verb=ListRecords&metadataPrefix=oai_dc').replace('/en/oai', '/oai')); const x = await r.text(); record(`k6-to-${l}`, {status: r.status(), xml: x.slice(0, 20000)}); const f = lines(`select publication_format_id from publication_formats pf join publications p using (publication_id) where p.submission_id=${S.subs.T.id} order by 1`); return {status: r.status(), headers: [...x.matchAll(/<header([^>]*)>\s*<identifier>([^<]*)/g)].map((m) => `${m[2]}${m[1]}`), formats: f, tombstones: lines(`select data_object_id, oai_identifier from data_object_tombstones where data_object_id in (${f.join(',') || 0}) order by 1`)}; };
            // the seed's format is approved and available already
            await openAt('T', 'Publication Formats', 'to-formats'); o.formats = flat((await wfInfo(page)).primary, 600); o.format = lines(`select is_approved, is_available from publication_formats pf join publications p using (publication_id) where p.submission_id=${S.subs.T.id}`);
            o.before = await read('0'); await publish('T', 'to-pub'); o.published = await read('1'); await create('T', 'to-v2'); await publish('T', 'to-p2'); o.published2 = await read('2'); await ta('T', 'to-u2'); await choose(2, 'to-u2v'); await takeBack(UNPUBLISH, 'to-u2'); o.back1 = await read('3'); await ta('T', 'to-u1'); await choose(1, 'to-u1v'); await takeBack(UNPUBLISH, 'to-u1'); o.none = await read('4');
        });

        if (on('lang') && isOPS) await sect('lang', async (o) => {
            const l = tag('k6l'); await app.api.createContext({tag: l, context: {contactName: 'Pat Principal', contactEmail: `${l}pc@mail.test`, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, users: [{username: `${l}mgr`, roles: ['manager']}]});
            await signIn(page, `${l}mgr`, {contextPath: l}); await idle(page);
            for (const n of ['Posted Acknowledgement', 'New Version Posted']) {
                await page.goto('about:blank'); await page.goto(app.url(`/index.php/${l}/en/management/settings/manageEmails`)); await wait(1500);
                await page.getByRole('button', {name: `Edit ${n}`}).click(); await wait(1500); const d = page.getByRole('dialog', {name: 'Edit Template'});
                const read = () => page.evaluate(() => (window.tinymce ? window.tinymce.get() : []).map((e) => `${e.id}: ${e.getContent().slice(-160)}`));
                const x = o[n] = {buttons: (await d.getByRole('button').allInnerTexts()).map((z) => flat(z)).filter(Boolean), one: await read()}; await shot(page, `k6-la-${n.replace(/\W+/g, '')}`);
                const fr = d.getByRole('button', {name: /French|fran/i}); if (await fr.count()) { await fr.first().click(); await wait(800); x.two = await read(); x.says = flat(await d.innerText(), 900); await shot(page, `k6-la-${n.replace(/\W+/g, '')}-fr`); }
            }
        });

        if (on('settings')) await sect('settings', async (o) => {
            await as('mgr', 'b'); const seen = /\bauthors?\b.*(publish|post|schedul)|(publish|post|schedul).*\bauthors?\b|self-?(post|publish)|schedul|unpublish|unpost/i;
            for (const p of ['context', 'website', 'workflow', 'distribution', 'access']) {
                await page.goto('about:blank'); await page.goto(at('b', `/management/settings/${p}`)); await wait(1200); const x = o[p] = {}; const tabs = page.locator('main [role="tab"]'); const n = await tabs.count();
                for (let i = 0; i < n; i++) { const t = tabs.nth(i); const name = flat(await t.innerText().catch(() => '')); if (/Gallery/.test(name) || !(await t.isVisible().catch(() => false))) { if (name && !/Gallery/.test(name)) { const owner = await t.evaluate((e) => { const pn = e.closest('[role="tabpanel"]'); return pn ? pn.getAttribute('aria-labelledby') || `${pn.id}-button` : null; }); if (owner) await page.locator(`[id="${owner}"]`).click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(200); } if (/Gallery/.test(name) || !(await t.isVisible().catch(() => false))) { x[`${i} ${name}`] = 'not read'; continue; } }
                    await t.click({timeout: 5000}).catch(() => {}); await wait(500); const s = await screen(page); record(`k6-set-${p}-${i}`, s); x[`${i} ${name}`] = String(s.text.main || '').split('\n').map((z) => flat(z, 300)).filter((z) => z && seen.test(z)); }
            }
        });
    } finally {
        record('k6-facts', {...facts, [`errs:${PARTS.join('+')}`]: errs, [`bad:${PARTS.join('+')}`]: bad, [`asked:${PARTS.join('+')}`]: asked}, {merge: true});
        await other.close(); await guest.close(); await close();
    }
});
