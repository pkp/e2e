// U49 on stable-3_5_0, claim check chunk K3: a version's states, the confirmation window, scheduling by date on a press and
// a preprint server, the ORCID warnings, what blocks publishing, French (spec
// lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md: Rules 1, 4, 6, 7, the setting "Enable ORCID
// functionality", register A10, OMP1, OPS1, OPS5, retired A3, A7, A8, OJS4; notes g, l, n, o, f-a10, f-omp1, f-ops1, f-ops5).
//
// Two scratch contexts per app and run (tag u49k3<run>…): `a` with ORCID off, `o` with ORCID on (sandbox, dummy
// credentials), both with French. PART= one or more of (comma separated, default all but `site`, this order; `seed` writes
// outFile('k3-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN; every part that
// changes a submission has its own ones, and a second run of such a part needs a new seed):
//   seed     contexts, users, submissions; the contributors' ORCID iDs by SQL (ORCID's own sign-in cannot complete here)
//   states   Rule 1: the readout and "All Versions" as manager and Author through publish, version 2, schedule, unpublish
//   window   Rule 4: the window as each may-publish role, closed, confirmed without a reload, on version 2; {OPS} "Relations"
//   orcid    Rule 4: the warning list per combination of iDs, beside a refusal, after a confirm; the same with ORCID off
//   date     Rule 6 {OMP OPS}: empty, future, day after tomorrow, today, past, typed and not saved
//   task     Rule 6 {OMP OPS}: the daily check: the install's list of scheduled tasks, the task run, what it leaves; the way round
//   block    Rule 7: the refusals per stage and decline; {OPS} the author block
//   french   A10: every window, dialog, the entry page and the Activity Log in French
//   site     ORCID enabled in Site Settings and taken back: changes the whole install, so run it under the EXCLUSIVE lock
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U49-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K3/k3.js
//   PART=site … bin/app-lock.sh exclusive ojs -- …
// Facts: k3-facts-<run>-<app>.json; each screen k3-<label>-<run>-<app>.json / .png; parts that died: k3-summary.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, cli, rawKeys, drainJobs} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'states', 'window', 'orcid', 'date', 'task', 'block', 'french'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const day = (n = 0) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const FAR = '2030-01-01'; const PAST = '2025-01-10';
const ID1 = 'https://sandbox.orcid.org/0000-0002-1825-0097'; const ID2 = 'https://sandbox.orcid.org/0000-0001-5109-3700';

/** The workflow panel as data. */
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
    const dot = cl ? [...cl.querySelectorAll('span.rounded-full')].map((d) => ({cls: d.className, color: getComputedStyle(d).backgroundColor}))[0] : null;
    const field = prim ? prim.querySelector('[name="datePublished"]') : null;
    const box = field ? field.closest('.pkpFormField') : null;
    return {panel: true, header: txt(header), headerButtons: btns(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), left: txt(cl), dot, right: btns(cr), actions: btns(act),
        primary: prim ? txt(prim).slice(0, 700) : null, date: field ? {value: field.value, disabled: field.disabled, field: txt(box)} : null,
        menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' ')), others};
}).catch((e) => ({error: String(e.message)}));

/** The publish window as data: its title, its warning box, its text, its own buttons. */
const pubWindow = (page) => page.evaluate(() => {
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const m = [...document.querySelectorAll('.pkpWorkflow__publishModal')].filter((e) => e.getClientRects().length > 0).pop();
    if (!m) return null;
    const d = m.closest('[role=dialog]');
    const labelled = d && d.getAttribute('aria-labelledby') ? document.getElementById(d.getAttribute('aria-labelledby')) : null;
    const warn = m.querySelector('.pkpNotification--warning');
    return {title: txt(labelled) || txt(d && d.querySelector('h1, h2')), warning: warn ? {heading: txt(warn.querySelector('strong')), lines: [...warn.querySelectorAll('li')].map(txt)} : null,
        warningFirst: warn ? !!(warn.compareDocumentPosition(m.querySelector('form')) & Node.DOCUMENT_POSITION_FOLLOWING) : null,
        text: txt(m.querySelector('form')), requirements: [...m.querySelectorAll('form li')].map(txt), related: [...m.querySelectorAll('form table')].map(txt), links: [...m.querySelectorAll('form a')].map((a) => `${txt(a)} -> ${a.getAttribute('href')}`),
        buttons: [...m.querySelectorAll('button')].map((b) => txt(b) + (b.disabled ? ' [disabled]' : ''))};
});

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const PUBLISH = isOJS ? 'Schedule For Publication' : isOMP ? 'Publish' : 'Post'; const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish';
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const seedFile = outFile('k3-seed.json');
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k3 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 240)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        record('k3-facts', facts, {merge: true}); record('k3-summary', parts, {merge: true});
    }
    const authorsOf = (pub) => String(sql(app, `select author_id from authors where publication_id=${pub} order by seq, author_id`)).split('\n').filter(Boolean);
    /** The version's contributors made to hold these iDs: [[iD or null, verified], …]; extra contributors are copies of the first. */
    function setOrcids(pub, list) {
        const [first] = authorsOf(pub);
        for (let n = 1; n < list.length; n++) {
            const id = sql(app, `insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select 'k3x${n}@mail.test', 1, publication_id, ${n}, user_group_id from authors where author_id=${first} returning author_id`).split('\n')[0];
            sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) select ${id}, locale, setting_name, case when setting_name='givenName' then 'Extra${n}' else setting_value end from author_settings where author_id=${first} and setting_name not like 'orcid%'`);
        }
        authorsOf(pub).forEach((id, n) => {
            const [orcid, verified] = list[n] || []; if (!orcid) return;
            const rows = [['orcid', orcid], ...(verified ? [['orcidIsVerified', '1'], ['orcidAccessToken', `00000000-1111-2222-3333-${id.padStart(12, '0')}`], ['orcidAccessScope', '/authenticate'], ['orcidRefreshToken', `55555555-6666-7777-8888-${id.padStart(12, '0')}`], ['orcidAccessExpiresOn', '2046-10-01 00:00:00']] : [])];
            for (const [k, v] of rows) sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) values (${id}, '', '${k}', '${v}')`);
        });
        return String(sql(app, `select a.seq, a.author_id, coalesce(max(s.setting_value) filter (where s.setting_name='orcid'),'-'), count(*) filter (where s.setting_name='orcidAccessToken') from authors a left join author_settings s on s.author_id=a.author_id where a.publication_id=${pub} group by 1,2 order by 1`)).split('\n');
    }
    const IDS = {
        none: [[null]], unauth: [[ID1, false]], verified: [[ID1, true]], unauthTwice: [[ID1, false], [ID1, false]], verifiedTwice: [[ID1, true], [ID1, true]], verifiedTwo: [[ID1, true], [ID2, true]],
        verifiedThenUnauth: [[ID1, true], [ID1, false]], unauthThenVerified: [[ID1, false], [ID1, true]], both: [[ID1, true], [ID1, true], [ID2, false]], noneAndUnauth: [[null], [ID2, false]],
    };

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u49k3${RUN}`); const S = {path: {}, subs: {}, orcid: {}};
        const users = (p) => [{username: `${p}mgr`, roles: ['manager']}, {username: `${p}au`, roles: ['author']}, ...(isOPS ? [{username: `${p}mx`, roles: ['manager', 'author']}] : [{username: `${p}ed`, roles: ['editor']}, {username: `${p}pe`, roles: ['productionEditor']}])];
        for (const c of ['a', 'o']) {
            const p = `${t}${c}`; S.path[c] = p;
            await app.api.createContext({tag: p, context: {contactName: `Contact ${p}`, contactEmail: `${p}c@mail.test`, supportedLocales: ['en', 'fr_CA']}, users: users(p),
                ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {}), ...(c === 'o' ? {orcid: {enabled: true}} : {})});
        }
        const mk = async (c, k, spec = {}, who = 'au') => {
            const p = S.path[c];
            try { const r = await app.api.createSubmission({tag: `${p}${k}`, context: p, submitter: `${p}${who}`, title: `${k} k3 ${t}`, ...spec}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 400)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S.subs[k]));
        };
        const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const issue = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
        const now = {published: true, ...issue}; const X = {decisions: [isOPS ? 'decline' : 'initialDecline']};
        for (const k of ['R1', 'W', 'WF', 'DE', 'DF', 'D2', 'DT', 'DP', 'DU', 'T1', 'T2', 'T5']) await mk('a', k, P);
        await mk('a', 'W2', {...P, ...now}); if (!isOJS) { await mk('a', 'T3', {...P, ...now}); await mk('a', 'T4', {...P, ...now}); }
        if (isOPS) { await mk('a', 'RL', P); await mk('a', 'MX', {participants: [{username: `${S.path.a}mx`, role: 'manager'}]}, 'mx'); await mk('a', 'MXD', {...X, participants: [{username: `${S.path.a}mx`, role: 'manager'}]}, 'mx'); }
        await mk('a', 'GX', X);
        if (!isOPS) {
            const ext = {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}]};
            await mk('a', 'GS'); await mk('a', 'GR', ext); await mk('a', 'GC', {decisions: ['skipExternalReview']}); await mk('a', 'GY', {decisions: ['sendExternalReview', 'decline'], reviewRounds: [{reviewers: []}]});
            if (isOMP) { await mk('a', 'GI', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}]}); await mk('a', 'GJ', {decisions: ['sendInternalReview', 'declineInternal'], reviewRounds: [{stage: 'internal', reviewers: []}]}); }
        }
        await mk('a', 'FR', P); await mk('a', 'FP', P); await mk('a', 'FX', X); if (!isOPS) await mk('a', 'FS'); if (isOPS) { await mk('a', 'FM', {participants: [{username: `${S.path.a}mx`, role: 'manager'}]}, 'mx'); }
        for (const k of ['unauth', 'verifiedTwice']) { await mk('a', `off_${k}`, P); if (S.subs[`off_${k}`].pub) S.orcid[`off_${k}`] = setOrcids(S.subs[`off_${k}`].pub, IDS[k]); }
        for (const [k, l] of Object.entries(IDS)) { await mk('o', k, P); if (S.subs[k].pub) S.orcid[k] = setOrcids(S.subs[k].pub, l); }
        await mk('o', 'declinedUnauth', X); if (S.subs.declinedUnauth.pub) S.orcid.declinedUnauth = setOrcids(S.subs.declinedUnauth.pub, IDS.unauth);
        await mk('o', 'frBoth', P); if (S.subs.frBoth.pub) S.orcid.frBoth = setOrcids(S.subs.frBoth.pub, IDS.both);
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2));
        note(`K3 [${app.name}] ${RUN}: scratch contexts ${t}a (ORCID off), ${t}o (ORCID on); ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', S);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    let lang = 'en';
    const at = (c, p) => app.url(`/index.php/${S.path[c]}/${lang}${p}`);
    const wf = (k) => at(S.subs[k].ctx, `/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`);
    const mine = (k) => at(S.subs[k].ctx, `/dashboard/mySubmissions?workflowSubmissionId=${S.subs[k].id}`);
    const publicPath = (k) => app.url(`/index.php/${S.path[S.subs[k].ctx]}/en${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${S.subs[k].id}`);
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
    const as = async (who, c = 'a') => { lang = 'en'; await signIn(page, who === 'admin' ? 'admin' : `${S.path[c]}${who}`, {contextPath: S.path[c]}); await idle(page); };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await wait(500);
    }
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page); const w = await pubWindow(page); const codes = lang === 'en' ? undefined : await rawKeys(page);
        record(`k3-${label}`, {...s, info: i, window: w, codes}); await shot(page, `k3-${label}`).catch(() => {});
        return {header: i.header, heading: i.heading, left: i.left, dot: i.dot, right: i.right, date: i.date, others: w ? undefined : i.others, window: w, notices: s.notices, ...(codes ? {codes: codes.map((c) => c.key || c.text || JSON.stringify(c)).slice(0, 60)} : {}), ...since(m)};
    }
    /** One side-menu entry pressed, by its English text or (in French) by its place among the entries. */
    async function press(label, snapLabel) {
        const l = typeof label === 'number' ? panel().locator('nav a:visible').nth(label) : panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).last();
        if (!(await l.count())) return {missing: label, menu: (await wfInfo(page)).menu};
        const m = marks(); await l.click({timeout: 10000}); await wait(900); return snap(snapLabel, m);
    }
    async function openAt(k, entry, label, u = wf) { const m = marks(); await page.goto('about:blank'); await page.goto(u(k)); await settle(); const r = await press(entry, label); return {...r, ...since(m)}; }
    const ta = (k, label, u) => openAt(k, 'Title & Abstract', label, u);
    /** One control at the top right pressed: by name, or 'first' / 'last' in French. */
    async function right(name, label) {
        const all = region('controls-right').getByRole('button'); let b = name === 'first' ? all.first() : name === 'last' ? all.last() : region('controls-right').getByRole('button', {name, exact: true});
        if (!(await b.count()) && isOJS && name === PUBLISH) b = region('controls-right').getByRole('button', {name: 'Publish', exact: true});
        if (!(await b.count())) return {missing: name, right: (await wfInfo(page)).right};
        await loc(page, `controls-right: ${name}`, b); const pressed = flat(await b.first().innerText()); const m = marks(); await b.first().click({timeout: 8000}); await wait(1500); return {pressed, ...(await snap(label, m))};
    }
    const issueSelect = () => top().locator('select[name="issueId"]');
    const pickIssue = async (vol) => { const v = await issueSelect().locator('option').evaluateAll((os, x) => (os.find((o) => o.textContent.includes(`Vol. ${x} `)) || {}).value, String(vol)); await issueSelect().selectOption(v); };
    const footer = () => top().locator('.pkpFormPage__footer button').last();
    const confirmButton = () => page.locator('.pkpWorkflow__publishModal .pkpFormPage__footer button').last();
    /** The publish button pressed and (on a journal) the issue given; stops at the confirmation window. */
    async function toWindow(label, {name = PUBLISH, issue = 1} = {}) {
        const o = {press: await right(name, `${label}-press`)}; if (o.press.missing) return o;
        if (isOJS && await issueSelect().count()) { o.issueWindow = flat(await top().innerText(), 400); await pickIssue(issue); const m = marks(); await footer().click(); await wait(2200); await page.locator('.pkpWorkflow__publishModal').last().waitFor({timeout: 15000}).catch(() => {}); await wait(300); o.issueSaved = await snap(`${label}-window`, m); }
        o.window = await pubWindow(page); return o;
    }
    /** The window's own confirm button pressed, and the page read at once. `reload` proves whether the page was loaded anew. */
    async function confirm(label) {
        const b = confirmButton(); if (!(await b.count())) return {missing: 'confirm button'};
        await page.evaluate(() => { window.__k3 = 1; }); const m = marks(); const name = flat(await b.innerText()); await b.click({timeout: 8000}); await wait(2200);
        const r = await snap(label, m); return {confirmed: name, samePage: await page.evaluate(() => window.__k3 === 1), windowGone: !(await page.locator('.pkpWorkflow__publishModal:visible').count()), ...r};
    }
    async function publish(label, opts) { const w = await toWindow(label, opts); const after = w.window && w.window.buttons.length ? await confirm(`${label}-after`) : null; return {...w, after}; }
    const closeTop = async () => { const b = top().getByRole('button', {name: /^(Close|Fermer)$/}).first(); const ok = await b.count(); if (ok) await b.click({timeout: 6000}).catch(() => {}); await wait(1000); return !!ok; };
    /** An "are you sure" dialog behind a control at the top right: read, then answered with its first button that is not a "No" or "Cancel". */
    async function sure(name, label) {
        const o = {press: await right(name, `${label}-ask`)}; if (o.press.missing) return o;
        const d = top(); o.dialog = flat(await d.innerText(), 400); o.buttons = (await d.getByRole('button').allInnerTexts()).map((x) => flat(x));
        const idx = o.buttons.findIndex((x) => x && !/^(Close|Fermer|No|Non|Cancel|Annuler)$/.test(x)); const m = marks(); await d.getByRole('button').nth(idx).click({timeout: 8000}); await wait(2200); o.after = await snap(`${label}-done`, m); return o;
    }
    const menuButton = () => region('controls-left').locator('button[aria-haspopup="menu"]').first();
    async function items() {
        if (!(await menuButton().count())) return null;
        await menuButton().click(); await page.waitForTimeout(500); const r = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await menuButton().click(); await page.waitForTimeout(400); return r;
    }
    async function choose(n, label) { const m = marks(); await menuButton().click(); await page.waitForTimeout(400); await page.getByRole('menuitem').nth(n - 1).click(); await page.waitForTimeout(900); await wait(); return snap(label, m); }
    /** The entry page's date typed and (unless `save` is false) saved. */
    async function setDate(value, label, {save = true, entry = ENTRY} = {}) {
        const o = {page: await press(entry, `${label}-page`)}; const f = region('primary-items').locator('[name="datePublished"]').first(); await loc(page, 'the entry page: the publication date box', f); await f.fill(value);
        if (!save) return o;
        const b = region('primary-items').locator('.pkpFormPage__footer button').last(); o.saveEnabled = await b.isEnabled(); if (o.saveEnabled) { const m = marks(); await b.click(); await wait(1800); o.saved = await snap(`${label}-saved`, m); } return o;
    }
    async function setIssue(vol, label) { const o = {page: await press('Issue', `${label}-page`)}; await region('primary-items').getByRole('button', {name: /^(Assign to Issue|Change Issue)$/}).first().click(); await wait(1500); await pickIssue(vol); const m = marks(); await footer().click(); await wait(2000); o.saved = await snap(`${label}-saved`, m); return o; }
    async function visitor(k) { const r = await guest.page.goto(publicPath(k)); await idle(guest.page).catch(() => {}); return {status: r && r.status(), url: rel(guest.page.url()), title: await guest.page.title(), text: flat(await guest.page.locator('body').innerText(), 260)}; }
    const db = (k) => ({submission: sql(app, `select status, stage_id, current_publication_id from submissions where submission_id=${S.subs[k].id}`), publications: String(sql(app, `select publication_id, version, status, coalesce(date_published::text,'-')${isOJS ? ", coalesce(issue_id::text,'-')" : ''} from publications where submission_id=${S.subs[k].id} order by publication_id`)).split('\n')});
    async function log(label) {
        const b = panel().locator('[data-cy="sidemodal-header"]').getByRole('button').filter({hasText: /Activity Log|Journal|activit/i}).first(); if (!(await b.count())) return {missing: 'Activity Log', offered: (await wfInfo(page)).headerButtons};
        await b.click(); await wait(2500); const s = await screen(page); const codes = await rawKeys(page); record(`k3-${label}`, {...s, codes}); await shot(page, `k3-${label}`).catch(() => {});
        const rows = (await page.locator('[role="dialog"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 200)); await closeTop(); return {rows, codes: codes.map((c) => c.key || c.text || JSON.stringify(c)).slice(0, 40)};
    }
    const mails = async (k, from) => { const to = `${S.path[S.subs[k].ctx]}au@mail.test`; const n = await app.mail.count({to, since: from}).catch((e) => String(e.message)); const first = n ? await app.mail.find({to, since: from, timeoutMs: 2000}).catch(() => null) : null; return {to, count: n, subject: first && first.Subject}; };

    try {
        if (on('states')) await sect('states', async () => {
            const read = async (l, versions) => {
                const o = {};
                for (const [who, u] of [['mgr', wf], ['au', mine]]) { await as(who); const x = {newest: await ta('R1', `st-${l}-${who}`, u)}; x.items = await items(); for (let v = 1; v <= versions; v++) if (versions > 1) x[`v${v}`] = await choose(v, `st-${l}-${who}-v${v}`); o[who] = x; }
                o.db = db('R1'); await as('mgr'); return o;
            };
            await as('mgr'); const o = {}; await ta('R1', 'st-open');
            // the readout on every page of the publication, as manager and Author
            for (const [who, u] of [['mgr', wf], ['au', mine]]) { await as(who); await ta('R1', `st-pages-${who}`, u); const menu = (await wfInfo(page)).menu; o[`pages:${who}`] = {}; for (const e of menu.slice(menu.indexOf('Title & Abstract'))) { const r = await press(e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), `st-pages-${who}-${e.replace(/\W+/g, '')}`); o[`pages:${who}`][e] = {heading: r.heading, left: r.left, dot: r.dot, errors: r.errors, bad: r.bad}; } }
            await as('mgr'); await ta('R1', 'st-a'); o.chosen = isOJS ? await setIssue(1, 'st-issue') : await setDate(FAR, 'st-date'); o.chosenRead = await read('chosen', 1); if (!isOJS) { await ta('R1', 'st-b'); await setDate('', 'st-nodate'); }
            await ta('R1', 'st-c'); o.publish = await publish('st-pub1'); o.published = await read('one', 1);
            await ta('R1', 'st-d'); o.create = await sure('Create New Version', 'st-create'); o.two = await read('two', 2);
            await ta('R1', 'st-e'); if (isOJS) await setIssue(2, 'st-issue2'); else await setDate(FAR, 'st-date2'); await press('Title & Abstract', 'st-e2'); o.schedule = await publish('st-sched2'); o.scheduled = await read('sched', 2);
            await ta('R1', 'st-f'); o.unschedule = await sure('Unschedule', 'st-unsched'); o.unscheduled = await read('unsched', 2);
            await ta('R1', 'st-g'); if (isOJS) await setIssue(1, 'st-issue3'); else await setDate('', 'st-date3'); await press('Title & Abstract', 'st-g2'); o.publish2 = await publish('st-pub2'); o.both = await read('both', 2);
            await ta('R1', 'st-h'); await choose(2, 'st-h2'); o.unpublish2 = await sure(UNPUBLISH, 'st-unpub2'); o.back = await read('back', 2);
            await ta('R1', 'st-i'); await choose(1, 'st-i1'); o.unpublish1 = await sure(UNPUBLISH, 'st-unpub1'); o.none = await read('none', 2);
            fact('states', o);
        });

        if (on('window')) await sect('window', async () => {
            const o = {roles: {}};
            for (const who of isOPS ? ['mgr', 'admin'] : ['mgr', 'ed', 'pe', 'admin']) { await as(who); await ta('W', `wi-${who}`); o.roles[who] = await toWindow(`wi-${who}`); o.roles[who].closed = await closeTop(); o.roles[who].after = await snap(`wi-${who}-closed`); }
            o.closedDb = db('W'); await as('mgr'); await ta('W', 'wi-c'); o.confirmed = await publish('wi-c'); o.list = await items(); o.db = db('W'); await page.reload(); await settle(); o.reloaded = await press('Title & Abstract', 'wi-re'); o.visitor = await visitor('W');
            if (isOJS) { await ta('WF', 'wi-f'); o.future = await publish('wi-f', {issue: 2}); o.futureDb = db('WF'); }
            await ta('W2', 'wi-v'); await sure('Create New Version', 'wi-v-create'); await choose(2, 'wi-v-2'); o.version2 = await publish('wi-v2'); o.version2Db = db('W2');
            // the dashboard's own list after the publish (retired A3, A8)
            await page.goto('about:blank'); await page.goto(at('a', '/dashboard/editorial?currentViewId=published')); await wait(1500); const s = await screen(page); record('k3-wi-list', s); await shot(page, 'k3-wi-list').catch(() => {}); o.dashboard = {listed: String(s.text.main || '').includes('W k3 '), text: flat(s.text.main, 900)};
            fact('window', o);
            if (isOPS) {
                const r = {}; const root = () => panel().locator('.pkpWorkflow__publicationRelation');
                const relation = async (label, value, doi) => {
                    await ta('RL', `${label}-ta`); const x = {}; await root().getByRole('button').first().click(); await wait(600); const f = root().locator('.pkpDropdown__content'); x.choices = (await f.locator('label.pkpFormField--options__option').allInnerTexts()).map((y) => flat(y)); x.ticked = await f.locator('input[name="relationStatus"]:checked').evaluateAll((e) => e.map((y) => y.value));
                    if (value != null) { await f.locator('label.pkpFormField--options__option').nth(value).click(); await wait(400); if (doi !== undefined) await f.locator('input[name="vorDoi"]').fill(doi); const m = marks(); await f.locator('.pkpFormPage__footer button').last().click(); await wait(1500); x.saved = since(m); }
                    await snap(`${label}-relation`); await ta('RL', `${label}-ta2`); x.go = await toWindow(label); x.closed = await closeTop(); return x;
                };
                r.fresh = await relation('rl-0'); r.choices = r.fresh.choices;
                for (let n = 0; n < r.choices.length; n++) r[`choice${n}`] = await relation(`rl-${n + 1}`, n, n === r.choices.length - 1 ? '' : undefined);
                r.withDoi = await relation('rl-doi', r.choices.length - 1, 'https://doi.org/10.1234/k3'); await ta('RL', 'rl-end'); r.posted = await publish('rl-post'); r.db = sql(app, `select setting_name, setting_value from publication_settings where publication_id=${S.subs.RL.pub} and setting_name in ('relationStatus','vorDoi')`); fact('relations', r);
            }
        });

        if (on('orcid')) await sect('orcid', async () => {
            const o = {};
            await as('mgr', 'o');
            for (const k of [...Object.keys(IDS), 'declinedUnauth']) { if (!S.subs[k].id) { o[k] = S.subs[k]; continue; } await ta(k, `or-${k}`); o[k] = {ids: S.orcid[k], go: await toWindow(`or-${k}`)}; if (['unauth', 'verifiedTwice', 'verified', 'both'].includes(k)) { o[k].after = await confirm(`or-${k}-after`); await page.waitForTimeout(1500); o[k].later = await snap(`or-${k}-later`); o[k].db = db(k); o[k].visitor = await visitor(k); } else o[k].closed = await closeTop(); }
            // the Contributors page shows the iDs the SQL gave
            o.contributors = await openAt('unauthTwice', 'Contributors', 'or-contributors'); o.contributorsText = flat(await region('primary-items').innerText(), 500);
            await as('mgr', 'a'); for (const k of ['off_unauth', 'off_verifiedTwice']) { await ta(k, `or-${k}`); o[k] = {ids: S.orcid[k], go: await toWindow(`or-${k}`)}; o[k].closed = await closeTop(); }
            await page.goto('about:blank'); for (const c of ['o', 'a']) { await as('mgr', c); await page.goto(at(c, '/management/settings/access#orcidSettings')); await wait(1200); const s = await screen(page); record(`k3-or-tab-${c}`, s); await shot(page, `k3-or-tab-${c}`).catch(() => {}); o[`tab:${c}`] = {tabs: (await page.getByRole('main').getByRole('tab').allInnerTexts()).map((x) => flat(x)), selected: flat(await page.getByRole('main').locator('[role="tab"][aria-selected="true"]').first().innerText().catch(() => null)), enabled: await page.locator('input[name="orcidEnabled"]').first().isChecked().catch(() => 'no box'), label: flat(await page.locator('input[name="orcidEnabled"]').first().locator('xpath=ancestor::label[1]').innerText().catch(() => null))}; }
            fact('orcid', o);
        });

        if (on('date') && !isOJS) await sect('date', async () => {
            const o = {today: day(0)}; await as('mgr');
            for (const [k, v] of [['DE', ''], ['DF', FAR], ['D2', day(2)], ['DT', day(0)], ['DP', PAST]]) {
                const x = {typed: v}; await ta(k, `da-${k}`); x.set = await setDate(v, `da-${k}`); await press('Title & Abstract', `da-${k}-ta`); const from = new Date(); x.go = await publish(`da-${k}`); x.db = db(k);
                if (isOPS && k === 'DF') { await drainJobs(app); await page.waitForTimeout(1500); x.mail = await mails(k, from); }
                x.entry = await press(ENTRY, `da-${k}-entry`); await page.reload(); await settle(); x.reloaded = await press('Title & Abstract', `da-${k}-re`); x.production = await press('Production', `da-${k}-prod`); x.visitor = await visitor(k); o[k] = x;
            }
            // a future date typed and not saved, then the publish button; the side menu first
            const u = {}; await ta('DU', 'da-DU'); await setDate(FAR, 'da-DU', {save: false}); await press('Title & Abstract', 'da-DU-away'); u.backTo = await press(ENTRY, 'da-DU-back'); await region('primary-items').locator('[name="datePublished"]').first().fill(FAR); u.go = await publish('da-DU'); u.db = db('DU'); u.entry = await snap('da-DU-entry'); u.visitor = await visitor('DU'); o.DU = u;
            fact('date', o);
        });

        if (on('task') && !isOJS) await sect('task', async () => {
            const o = {today: day(0)}; const TASK = 'PKP\\task\\PublishSubmissions'; await as('mgr');
            for (const k of ['T1', 'T2', 'T5']) { await ta(k, `ta-${k}`); await setDate(FAR, `ta-${k}`); await press('Title & Abstract', `ta-${k}-ta`); o[k] = {schedule: await publish(`ta-${k}`), db0: db(k)}; }
            // T3: version 2 scheduled beside a published version 1; T4: the same, version 1 taken back first
            for (const k of ['T3', 'T4']) { await ta(k, `ta-${k}`); o[k] = {create: await sure('Create New Version', `ta-${k}-create`)}; await ta(k, `ta-${k}-b`); if (k === 'T4') { await choose(1, 'ta-T4-v1'); o[k].unpublish = await sure(UNPUBLISH, 'ta-T4-unpub'); await choose(2, 'ta-T4-v2'); } await setDate(FAR, `ta-${k}`); await press('Title & Abstract', `ta-${k}-ta`); o[k].schedule = await publish(`ta-${k}`); o[k].db0 = db(k); }
            // the date moved on the scheduled version's own page where the page lets it, else in the database
            const move = async (k, d) => { await openAt(k, ENTRY, `ta-${k}-move`); const r = await setDate(d, `ta-${k}-move`); const pub = String(sql(app, `select max(publication_id) from publications where submission_id=${S.subs[k].id}`)); const stored = sql(app, `select date_published from publications where publication_id=${pub}`); if (stored !== d) { sql(app, `update publications set date_published='${d}' where publication_id=${pub}`); r.bySql = true; } r.db = db(k); r.reloaded = await ta(k, `ta-${k}-moved`); return r; };
            o.T1.move = await move('T1', day(-1)); o.T5.move = await move('T5', day(0)); o.T3.move = await move('T3', day(-1)); o.T4.move = await move('T4', day(-1));
            const list = cli(app, 'lib/pkp/tools/scheduler.php', ['list']); o.list = {code: list.code, out: list.stdout.split('\n').map((x) => x.trim()).filter(Boolean), err: flat(list.stderr, 300)};
            const run = cli(app, 'lib/pkp/tools/scheduler.php', ['test', `--name=${TASK}`]); o.run = {code: run.code, out: flat(run.stdout, 500), err: flat(run.stderr, 500)}; const due = isOPS ? cli(app, 'lib/pkp/tools/scheduler.php', ['run']) : null; o.due = due && {code: due.code, out: flat(due.stdout, 500), err: flat(due.stderr, 300)};
            for (const k of ['T1', 'T2', 'T5', 'T3', 'T4']) { o[k].db1 = db(k); o[k].page = await ta(k, `ta-${k}-end`); o[k].items = await items(); o[k].visitor = await visitor(k); }
            // the way round: T1 (the date gone by), T2 (the date still ahead: posted again as it is, then with the date cleared)
            for (const k of isOPS ? ['T1', 'T2'] : ['T2']) { await ta(k, `ta-${k}-r`); o[k].unschedule = await sure('Unschedule', `ta-${k}-r`); o[k].again = await publish(`ta-${k}-r`); o[k].db2 = db(k); o[k].visitor2 = await visitor(k); }
            await ta('T2', 'ta-T2-s'); await sure('Unschedule', 'ta-T2-s'); await setDate('', 'ta-T2-s'); await press('Title & Abstract', 'ta-T2-s-ta'); o.T2.cleared = await publish('ta-T2-s'); o.T2.db3 = db('T2'); o.T2.visitor3 = await visitor('T2');
            fact('task', o);
        });

        if (on('block')) await sect('block', async () => {
            const o = {}; await as('mgr');
            for (const k of ['GX', 'GS', 'GR', 'GI', 'GC', 'GY', 'GJ']) { if (!S.subs[k]) continue; if (!S.subs[k].id) { o[k] = S.subs[k]; continue; } const l = await openAt(k, 'Title & Abstract', `bl-${k}`); o[k] = {header: l.header, right: l.right, go: await toWindow(`bl-${k}`), db: db(k)}; o[k].closed = await closeTop(); o[k].after = await snap(`bl-${k}-closed`); }
            if (isOPS) { await as('mx'); for (const k of ['MX', 'MXD']) { await ta(k, `bl-${k}`); o[k] = {go: await toWindow(`bl-${k}`), db: db(k)}; o[k].closed = await closeTop(); } }
            // what the active stage's page offers: is there a decline once Copyediting is reached?
            await as('mgr'); for (const [k, st] of isOPS ? [['T2', 'Production'], ['MX', 'Production']] : [['GC', 'Copyediting'], ['W', 'Production'], ['off_unauth', 'Production']]) { const r = await openAt(k, st, `bl-${k}-stage`); const i = await wfInfo(page); o[`stage:${k}`] = {heading: r.heading, actions: i.actions}; }
            fact('block', o);
        });

        if (on('french')) await sect('french', async () => {
            const o = {}; await as('mgr'); await ta('FR', 'fr-menu'); const menu = (await wfInfo(page)).menu; const nth = (e) => menu.indexOf(e); const T = nth('Title & Abstract'); const E = nth(ENTRY); const french = () => { lang = 'fr_CA'; };
            french(); const go = async (k, label, e = T) => { await page.goto('about:blank'); await page.goto(wf(k)); await settle(); return press(e, label); };
            o.entry = await go('FR', 'fr-entry', E); o.entryText = flat(await region('primary-items').innerText(), 1200); o.landing = await go('FR', 'fr-ta');
            const act = async (label, opts) => { const w = await toWindow(label, {name: 'last', ...opts}); const after = await confirm(`${label}-after`); return {...w, after}; };
            // version 1: scheduled, taken off, published, taken back, published again
            if (!isOJS) { await press(E, 'fr-e1'); await setDate(FAR, 'fr-d1', {entry: E}); await press(T, 'fr-t1'); }
            o.schedule = await act('fr-sched', {issue: 2}); await go('FR', 'fr-s1'); o.unschedule = await sure('last', 'fr-unsched'); await go('FR', 'fr-s2');
            const back = async (l) => { if (!isOJS) { await press(E, `${l}-e`); await setDate('', `${l}-d`, {entry: E}); await press(T, `${l}-t`); return; } await press(E, `${l}-e`); await region('primary-items').locator('.pkpFormField--selectIssue button').last().click(); await wait(1500); o[`${l}:issueWindow`] = await snap(`${l}-issue`); await pickIssue(1); await footer().click(); await wait(2000); await press(T, `${l}-t`); };
            await back('fr-b1'); o.publish = await act('fr-pub'); await go('FR', 'fr-p1'); o.unpublish = await sure('first', 'fr-unpub'); await go('FR', 'fr-p2'); o.publishAgain = await act('fr-pub2');
            // version 2: made, scheduled, taken off, published, taken back
            await go('FR', 'fr-v'); o.create = await sure('last', 'fr-create'); await go('FR', 'fr-v2'); o.items = await items();
            if (isOJS) { await press(E, 'fr-v2-e'); await region('primary-items').locator('.pkpFormField--selectIssue button').last().click(); await wait(1500); await pickIssue(2); await footer().click(); await wait(2000); await press(T, 'fr-v2-t'); } else { await press(E, 'fr-v2-e'); await setDate(FAR, 'fr-v2-d', {entry: E}); await press(T, 'fr-v2-t'); }
            o.schedule2 = await act('fr-sched2'); await go('FR', 'fr-v3'); await choose(2, 'fr-v3-2'); o.unschedule2 = await sure('last', 'fr-unsched2'); await go('FR', 'fr-v4'); await choose(2, 'fr-v4-2'); await back('fr-b2'); o.publish2 = await act('fr-pub3'); await go('FR', 'fr-v5'); await choose(2, 'fr-v5-2'); o.unpublish2 = await sure('first', 'fr-unpub2');
            await go('FR', 'fr-log-open'); o.log = await log('fr-log'); o.db = db('FR');
            // a date gone by (a journal has words of its own for it), the refusals, the ORCID list
            await go('FP', 'fr-fp', E); await region('primary-items').locator('[name="datePublished"]').first().fill(PAST); await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1500); await press(T, 'fr-fp-t'); o.past = await toWindow('fr-past', {name: 'last'}); await closeTop();
            await go('FX', 'fr-fx'); o.declined = await toWindow('fr-declined', {name: 'last'}); await closeTop(); if (!isOPS) { await go('FS', 'fr-fs'); o.stage = await toWindow('fr-stage', {name: 'last'}); await closeTop(); }
            await as('mgr', 'o'); french(); await go('frBoth', 'fr-or'); o.orcid = await toWindow('fr-orcid', {name: 'last'}); await closeTop();
            if (isOPS) { await as('mx'); french(); await go('FM', 'fr-fm'); o.own = await toWindow('fr-own', {name: 'last'}); await closeTop(); }
            lang = 'en'; await as('mgr'); await ta('FR', 'fr-log-en-open'); o.logEnglish = await log('fr-log-en');
            fact('french', o);
        });

        if (process.env.PART && on('site')) await sect('site', async () => {
            const o = {}; const names = "setting_name like 'orcid%'"; const rows = () => String(sql(app, `select setting_name, setting_value from site_settings where ${names} order by 1`)).split('\n').filter(Boolean); o.before = rows();
            const save = async (enable, label) => {
                await as('admin'); await page.goto(app.url('/index.php/index/en/admin/settings#orcidSiteSettings')); await wait(1500); const x = {tabs: (await page.getByRole('main').getByRole('tab').allInnerTexts()).map((y) => flat(y))}; const form = page.locator('form').filter({has: page.locator('input[name="orcidEnabled"]')}).last(); const box = form.locator('input[name="orcidEnabled"]'); x.arrives = await box.isChecked(); x.form = flat(await form.innerText(), 700);
                await box.setChecked(enable); await wait(500); if (enable) { const sel = form.locator('select[name="orcidApiType"]'); if (await sel.count()) await sel.selectOption('publicSandbox'); await form.locator('input[name="orcidClientId"]').fill('APP-TEST'); await form.locator('input[name="orcidClientSecret"]').fill('test-secret'); }
                const m = marks(); await form.locator('.pkpFormPage__footer button').last().click(); await wait(1500); record(`k3-${label}`, await screen(page)); await shot(page, `k3-${label}`).catch(() => {}); x.saved = since(m); x.rows = rows(); return x;
            };
            const look = async (label) => { await as('mgr'); await ta('off_unauth', `${label}-ta`); const w = await toWindow(label); await closeTop(); return w.window; };
            o.off = await look('si-off');
            try { o.enable = await save(true, 'si-enable'); o.on = await look('si-on'); await page.goto(at('a', '/management/settings/access#orcidSettings')); await wait(1200); record('k3-si-journal-tab', await screen(page)); o.journalTab = flat(await page.getByRole('main').innerText(), 700); } finally {
                o.disable = await save(false, 'si-disable'); sql(app, `delete from site_settings where ${names}`); for (const r of o.before) { const [n, ...v] = r.split('|'); sql(app, `insert into site_settings (setting_name, locale, setting_value) values ('${n}', '', '${v.join('|')}')`); } o.after = rows();
            }
            o.offAgain = await look('si-off2'); fact('site', o);
        });
    } finally {
        record('k3-facts', {...facts, [`errs:${PARTS.join('+')}`]: errs, [`bad:${PARTS.join('+')}`]: bad, [`asked:${PARTS.join('+')}`]: asked}, {merge: true});
        await guest.close(); await close();
    }
});
