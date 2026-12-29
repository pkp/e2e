// U33 on stable-3_5_0, claim check chunk K3: the "Schedule For Publication" / "Post the preprint" shortcut, "Back To
// Copyediting", the stage after publishing, and the settings, on OJS, OMP and OPS.
// Spec: lines/stable-3_5_0/docs/specs/U33-production-stage.md, Rules 6, 7 (7a, 7b), 8 (8a-8c), Side effects "On Back To
// Copyediting", "Settings that modify behavior", register A3, A5; notes b, c, g, h, k, o, p, v6-v9, v12, v15-v17, f-a3, f-a5.
//
// PART= one or more of (comma separated, default all, this order). `seed` writes outFile('k3-seed.json'), which every other
// part reads: a part run alone needs a seed of the same PROBE_RUN, and a part that changes something (all but `short`,
// `notyet` and `menu`) needs a new seed for a second run.
//   seed      one scratch context, a user per role, a submission per question
//   short     Rule 6: the shortcut pressed as every level, then "Production" selected again; the browser's Back after it
//   version   Rule 6: version 2 made on screen, version 1 chosen under "All Versions", the shortcut, the workflow opened anew
//   notyet    {OJS OMP} "Production" of a submission in Copyediting, Review and Submission, each level (Rules 6, 7b)
//   back      {OJS OMP} accepted from review, a copyedited file, sent, "Back To Copyediting" left and recorded, both entries as each
//             level, log and mail, a second file sent again; back once more, a copyeditor assigned
//   a3        {OJS OMP} A3: the Copyediting notice standing until "Send To Production", read after the return, then recomputed by an
//             assignment; Rule 7: "Back To Copyediting" on a submission whose Author was taken off the participants
//   a3b       {OJS OMP} after `a3`: a copyeditor assigned with a message on the returned submission, the Copyediting notice read
//   sched     A5, Rule 7a: a scheduled submission's shortcut as each level, {OJS OMP} sent back
//   published Rule 8, A5: published on screen, each level, {OMP} the refused decision, "Unpublish"; one with a galley {OJS};
//             {OJS OMP} one published from Copyediting
//   roles     Settings 1: the list's boxes, every manager-level role's form, a tick and an untick in the list and in the form, the
//             members' entry and the "Assign" form each time
//   emails    Settings 2: the decision emails read, edited, prefilled; {OJS OMP} recorded by the manager with "Skip this email"
//   message   Settings 3: "Discussion (Production)", one message's subject and body edited, chosen in "Assign"; mail, discussion
//   menu      Settings 4: the workflow menu's stages
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U33-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U33-stable-3_5_0/K3/k3.js
// Reads: shared/playwright/pages/EmailsPages.js of this version. Facts: k3-facts-<run>-<app>.json; parts that stopped:
// k3-summary-<run>-<app>.json; each screen k3-<label>-<run>-<app>.json / .png.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'short', 'version', 'notyet', 'back', 'a3', 'a3b', 'sched', 'published', 'roles', 'emails', 'message', 'menu'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 500));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fx = (f) => path.resolve(__dirname, '../../../../../../../apps/ojs/playwright/fixtures/files', f);
const FUTURE = '2031-05-04';

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 900));
    if (!root) return {panel: false, url: location.href, others, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    const [prim, sec, act, cl, cr] = ['primary-items', 'secondary-items', 'action-items', 'controls-left', 'controls-right'].map(q);
    const boxes = prim ? [...prim.querySelectorAll('h3')].filter((h) => vis(h) && h.nextElementSibling && h.nextElementSibling.tagName === 'P').map((h) => `${txt(h)} | ${txt(h.nextElementSibling)}`) : [];
    const nameOf = (t) => t.getAttribute('aria-label') || txt(document.getElementById(t.getAttribute('aria-labelledby'))) || '';
    const files = {}; if (prim) for (const t of prim.querySelectorAll('table')) if (/Files/.test(nameOf(t)) && vis(t)) files[nameOf(t).replace(/\s+/g, ' ').trim()] = [...t.querySelectorAll('tbody tr')].map((r) => txt(r));
    const legacy = root.querySelector('[id^="component-grid-queries-queriesgrid"]');
    return {panel: true, url: location.href, header: txt(header), headerButtons: btns(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), boxes, primary: prim ? txt(prim).slice(0, 700) : null,
        headings: prim ? [...prim.querySelectorAll('h2,h3,h4')].filter(vis).map(txt) : null, files, discussions: legacy ? [...legacy.querySelectorAll('tbody:not(.empty) tr.gridRow')].map((r) => txt(r.querySelectorAll('td')[0]).slice(0, 200)) : null,
        actions: btns(act), primaryAction: act ? [...act.querySelectorAll('button')].filter((b) => /bg-primary/.test(b.className)).map(txt) : null, left: txt(cl), right: btns(cr), side: sec ? txt(sec).slice(0, 400) : null, assign: sec ? btns(sec).includes('Assign') : null,
        save: prim ? [...prim.querySelectorAll('button')].filter((b) => vis(b) && txt(b) === 'Save').length : 0, menu: [...root.querySelectorAll('nav a')].filter(vis).map(txt), others};
}).catch((e) => ({error: String(e.message)}));

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const SHORT = isOPS ? 'Post the preprint' : 'Schedule For Publication'; const BACK = 'Back To Copyediting';
    const seedFile = outFile('k3-seed.json');
    const facts = {}; const parts = {};
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        facts[name] = o; console.log(`[k3 ${RUN}] ${app.name} ${name}`, JSON.stringify(parts[name]).slice(0, 200));
        record('k3-facts', facts, {merge: true}); record('k3-summary', parts, {merge: true});
    }
    const PEOPLE = {mgr: ['manager', 'Mira', 'Manager'], se: ['sectionEditor', 'Sid', 'Section'], sr: ['sectionEditor', 'Rec', 'Recommender'], se2: ['sectionEditor', 'Sue', 'Sectwo'], au: ['author', 'Ava', 'Author'],
        ...(isOPS ? {eb: ['editorialBoardMember', 'Ebbe', 'Board']} : {ed: ['editor', 'Edda', 'Editor'], le: ['layoutEditor', 'Leo', 'Layout'], le2: ['layoutEditor', 'Lena', 'Layouttwo'], ce: ['copyeditor', 'Cora', 'Copyed'], mk: ['marketing', 'Max', 'Market']})};
    const name = (k) => `${PEOPLE[k][1]} ${PEOPLE[k][2]}`;

    if (on('seed')) await sect('seed', async (o) => {
        const t = tag('u33v3'); const S = {t, subs: {}};
        const now = {volume: 1, number: 1, year: 2025, published: true}; const fut = {volume: 1, number: 2, year: 2031};
        const ctx = await app.api.createContext({tag: t, context: {name: `K3 ${t}`, acronym: 'K3AC', contactName: 'K3 Contact', contactEmail: `${t}pc@mail.test`}, users: Object.entries(PEOPLE).map(([k, [r, g, f]]) => ({username: `${t}${k}`, roles: [r], givenName: g, familyName: f})), ...(isOJS ? {issues: [now, fut]} : {}), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {})});
        S.path = ctx.path || t;
        const P = (...ks) => ks.map((k) => ({username: `${t}${k}`, role: PEOPLE[k][0], ...(k === 'sr' ? {recommendOnly: true} : {})}));
        const prod = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const inCe = {decisions: ['skipExternalReview']};
        const live = {published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})}; const later = {published: true, ...(isOJS ? {issue: {volume: 1, number: 2, year: 2031}} : {datePublished: FUTURE})};
        const galley = !isOJS ? {} : {galleys: [{label: 'PDF', locale: 'en', file: 'article.pdf'}]};
        const crew = isOPS ? ['se', 'sr'] : ['se', 'sr', 'le', 'ed'];
        const specs = {short: {...prod, participants: P(...crew)}, vers: {...prod, ...live, participants: P(...crew)}, sched: {...prod, ...later, participants: P(...crew)}, publ: {...prod, participants: P(...crew)}, publg: {...prod, ...live, ...galley, participants: P(...crew)},
            gate: {...prod, participants: P(...(isOPS ? ['se', 'eb'] : ['se', 'ce', 'le']))}, mail1: {...prod, participants: P('se')}, msg: {...prod, participants: P('se')},
            ...(isOPS ? {decl: {decisions: ['decline'], participants: P('se', 'sr')}} : {cped: {...inCe, participants: P(...crew, 'ce')}, rev: {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}], participants: P('se')}, subm: {participants: P('se')},
                back: {decisions: ['sendExternalReview', 'accept'], reviewRounds: [{reviewers: []}], participants: P(...crew)}, schedb: {...prod, ...later, participants: P(...crew)}, publc: {...inCe, ...live, participants: P(...crew)}, acc: {decisions: ['sendExternalReview', 'accept'], reviewRounds: [{reviewers: []}], participants: P('se', 'ed')}, acc2: {decisions: ['sendExternalReview', 'accept'], reviewRounds: [{reviewers: []}], participants: P('se', 'ed')}, noau: {...prod, participants: P('se')}})};
        for (const [k, spec] of Object.entries(specs)) {
            const title = `${k} k3 ${t}`;
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.path, submitter: `${t}au`, title, ...spec}); S.subs[k] = {id: r.submissionId, pub: r.publicationId, title}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 500)}; console.log(`[seed ${k} FAILED]`, S.subs[k].error); }
        }
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(o, S);
        note(`K3 [${app.name}] ${RUN}: scratch context ${S.path}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8')); const u = (k) => (k === 'admin' ? 'admin' : `${S.t}${k}`); const mailOf = (k) => `${u(k)}@mail.test`;
    const at = (p) => app.url(`/index.php/${S.path}/en${p}`);
    const wf = (k, key = 'workflow_5', view = 'editorial') => at(`/dashboard/${view}?workflowSubmissionId=${S.subs[k].id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const {page, close} = await launch(app);
    const errs = []; const bad = []; const asked = []; const formsRead = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 260)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 180)}`); const m = r.url().match(/publications\/(\d+)\/_components\/titleAbstract/); if (m) formsRead.push(Number(m[1])); });
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 200)}`); await d.accept().catch(() => {}); });
    const marks = () => ({e: errs.length, b: bad.length, d: asked.length, f: formsRead.length});
    const since = (m) => { const o = {}; if (errs.length > m.e) o.errors = errs.slice(m.e); if (bad.length > m.b) o.bad = bad.slice(m.b); if (asked.length > m.d) o.asked = asked.slice(m.d); return o; };
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const top = () => page.locator('[role="dialog"]:visible').last();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    let who = null; const as = async (k) => { await signIn(page, u(k), {contextPath: S.path}); await idle(page); who = k; };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await wait(900);
    }
    const slim = (i) => { const o = {}; for (const k of ['heading', 'header', 'boxes', 'headings', 'primary', 'files', 'discussions', 'actions', 'primaryAction', 'left', 'right', 'side', 'assign', 'save']) if (i[k] != null && !(Array.isArray(i[k]) && !i[k].length) && !(k === 'files' && !Object.keys(i[k]).length)) o[k] = i[k]; if (!i.panel) o.noPanel = i.body; if (i.others && i.others.length) o.others = i.others; return o; };
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page);
        record(`k3-${label}`, {...s, info: i, who}); await shot(page, `k3-${label}`).catch(() => {});
        return {...slim(i), ...(s.notices && s.notices.length ? {notices: s.notices} : {}), ...since(m)};
    }
    async function open(k, label, key = 'workflow_5', view = 'editorial') { const m = marks(); await page.goto('about:blank'); await page.goto(wf(k, key, view)); await settle(); return snap(label, m); }
    async function press(entry, label) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last(); if (!(await l.count())) return {missing: entry, menu: (await wfInfo(page)).menu};
        const m = marks(); await l.click({timeout: 10000}); await wait(900); return snap(label, m);
    }
    /** The shortcut itself pressed: where it lands, the version its form read, the controls there. */
    async function shortcut(label) {
        const b = region('action-items').getByRole('button', {name: SHORT, exact: true}); if (!(await b.count())) return {absent: SHORT, actions: (await wfInfo(page)).actions};
        await loc(page, `Production: "${SHORT}"`, b); const m = marks(); await b.click({timeout: 10000}); await wait(1500); const r = await snap(label, m);
        return {url: rel(page.url()), form: [...new Set(formsRead.slice(m.f))], ...r};
    }
    const short = (r) => ({heading: r.heading, left: r.left, right: r.right, save: r.save, form: r.form, url: r.url, absent: r.absent, others: r.others, errors: r.errors, bad: r.bad, notices: r.notices});
    const entry = (r) => ({header: flat(r.header, 160), heading: r.heading, boxes: r.boxes, headings: r.headings, text: r.headings && r.headings.length ? undefined : flat(r.primary, 260), files: r.files, actions: r.actions, primaryAction: r.primaryAction, side: flat(r.side, 200), assign: r.assign, noPanel: r.noPanel, others: r.others, errors: r.errors, bad: r.bad});
    const chooseVersion = async (n, label) => {
        const m = marks(); const b = region('controls-left').getByRole('button', {name: 'All Versions', exact: true}); await b.click(); await page.waitForTimeout(500); const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x));
        await page.getByRole('menuitem', {name: new RegExp(`^\\s*Version ${n}\\b`)}).first().click(); await wait(1500); return {items, form: formsRead.slice(m.f), ...short(await snap(label, m))};
    };
    /** A button of the publication page's right region, then what stands on top. */
    async function right(n, label) { const b = region('controls-right').getByRole('button', {name: n, exact: true}).first(); if (!(await b.count())) return {missing: n, offered: (await wfInfo(page)).right}; const m = marks(); await b.click(); await wait(1400); const r = await snap(label, m); return {pressed: n, window: flat((r.others || []).slice(-1)[0], 400), ...since(m)}; }
    async function publish(k, label) {
        await open(k, `${label}-0`); await press('Title & Abstract', `${label}-ta`); const o = {press: await right(isOPS ? 'Post' : isOMP ? 'Publish' : 'Schedule For Publication', `${label}-press`)}; if (o.press.missing) return o;
        const sel = top().locator('select[name="issueId"]'); if (isOJS && await sel.count()) { const v = await sel.locator('option').evaluateAll((os) => (os.find((y) => y.textContent.includes('Vol. 1 No. 1')) || {}).value); await sel.selectOption(v); await top().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(2200); }
        o.window = flat(await top().innerText(), 400); const m = marks(); await top().getByRole('button', {name: isOPS ? 'Post' : 'Publish', exact: true}).last().click(); await wait(2600); o.after = short(await snap(`${label}-done`, m)); o.header = (await wfInfo(page)).header; o.samePage = entry(await press('Production', `${label}-entry`)); return o;
    }
    async function takeBack(k, n, label) { await open(k, `${label}-0`); await press('Title & Abstract', `${label}-ta`); const o = {press: await right(n, `${label}-ask`)}; if (o.press.missing) return o; const m = marks(); await top().getByRole('button', {name: n, exact: true}).last().click(); await wait(2500); o.after = short(await snap(`${label}-done`, m)); o.samePage = entry(await press('Production', `${label}-entry`)); return o; }

    // --- the decision wizard
    const subjectBox = () => page.getByRole('main').locator('input[id*="subject" i]').first();
    async function readWizard(label) {
        await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: 20000}).catch(() => {}); await wait(700); const m = marks(); const s = await screen(page); record(`k3-${label}`, {...s, who}); await shot(page, `k3-${label}`).catch(() => {});
        const main = page.getByRole('main'); return {url: rel(page.url()), headings: (await main.locator('h1:visible,h2:visible,h3:visible').allInnerTexts()).map((x) => flat(x, 120)), steps: (await main.locator('[class*="pkpSteps__step"]:visible').allInnerTexts()).map((x) => flat(x, 80)), buttons: (await main.locator('button:visible').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean),
            subject: (await subjectBox().count()) ? await subjectBox().inputValue() : null, body: await page.evaluate(() => (window.tinymce ? window.tinymce.get().filter((e) => e.getContainer() && e.getContainer().getClientRects().length).map((e) => e.getContent({format: 'text'}).replace(/\s+/g, ' ').slice(0, 900)) : [])), text: flat(await main.innerText(), 900), ...since(m)};
    }
    async function decide(button, label, {skip, tick, stopAt} = {}) {
        const o = {steps: []}; const b = region('action-items').getByRole('button', {name: button, exact: true}); await loc(page, `the decision button "${button}"`, b); await b.click(); await page.waitForURL(/decision/, {timeout: 30000}).catch(() => {}); await wait(1200);
        const main = page.getByRole('main'); const btn = (n) => main.locator('button:visible').filter({hasText: new RegExp(`^\\s*${esc(n)}\\s*$`)}).first();
        for (let i = 0; i < 6; i++) {
            const r = await readWizard(`${label}-step${i}`); o.steps.push(r); if (stopAt === i) return o;
            if (skip && await btn('Skip this email').count()) { r.pressed = 'Skip this email'; await btn('Skip this email').click(); await wait(900); r.afterSkip = flat(await main.innerText(), 400); if (await btn('Record Decision').count()) { r.recorded = true; } }
            if (tick && await main.locator('input[type=checkbox]:visible').count()) { r.boxes = await main.locator('input[type=checkbox]').evaluateAll((els) => els.map((e) => ({t: ((e.closest('li, tr, .listPanel__item, label') || e.parentElement).innerText || '').trim().replace(/\s+/g, ' ').slice(0, 120), c: e.checked}))); for (const f of tick) { const x = main.locator('li, tr, .listPanel__item').filter({hasText: f}).locator('input[type=checkbox]').first(); if (await x.count()) await x.check({force: true}); } await snap(`${label}-ticked`); }
            if (await btn('Record Decision').count()) { const m = marks(); await btn('Record Decision').click(); await page.locator('[role="dialog"]:visible').first().waitFor({timeout: 30000}).catch(() => {}); await wait(1000); Object.assign(o, since(m)); break; }
            if (!(await btn('Continue').count())) { o.stuck = true; break; } r.pressed = 'Continue'; await btn('Continue').click(); await wait(900);
        }
        o.done = flat(await top().innerText().catch(() => null), 500); o.doneButtons = (await top().locator('a:visible, button:visible').allInnerTexts().catch(() => [])).map((x) => flat(x)); await snap(`${label}-done`); return o;
    }
    async function mails(k, from) { await page.waitForTimeout(2500); const r = await app.mail._search({to: mailOf(k)}); const out = []; for (const x of (r.messages || []).filter((y) => new Date(y.Created) >= new Date(from))) { const f = await app.mail.fullMessage(x.ID); out.push({from: f.From && `${f.From.Name} <${f.From.Address}>`, subject: f.Subject, text: flat(String(f.Text).replace(/validate=\S+/g, 'validate=…'), 500)}); } return out; }
    async function log(k, label) { await open(k, `${label}-prelog`, null); await panel().getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await wait(2000); await snap(`${label}-log`); return (await page.locator('[role="dialog"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 200)); }

    // --- "Assign", files
    async function assignRoles(label) { await panel().getByRole('button', {name: 'Assign', exact: true}).first().click(); const sel = page.locator('select[name="filterUserGroupId"]').last(); await sel.waitFor({timeout: 30000}); await wait(500); const r = (await sel.locator('option').allInnerTexts()).map((x) => flat(x)); await snap(label); return r; }
    async function assign(group, k, label, {template} = {}) {
        const o = {roles: await assignRoles(`${label}-form0`)}; const form = page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last(); const sel = form.locator('select[name="filterUserGroupId"]');
        await sel.selectOption({label: (await sel.locator('option').allTextContents()).find((x) => new RegExp(`^${esc(group)}$`, 'i').test(x.trim())).trim()}); await form.locator('input[id^="namegrid-users-userselect-userselectgrid-"], input[name="name"]').first().fill(name(k)); await form.locator('form[id^="searchUserFilter"] button').first().click(); await wait(900);
        const row = form.locator('tr', {hasText: name(k)}).filter({has: page.locator('input[name="userId"]')}).first(); await row.waitFor({timeout: 20000}); await row.locator('input[name="userId"]').check({force: true}); await wait(300);
        const id = await form.locator('textarea[name="message"]').getAttribute('id'); await page.waitForFunction((i) => { const e = window.tinymce && window.tinymce.get(i); return e && e.initialized; }, id, {timeout: 30000});
        const tsel = form.locator('select[name="template"]'); o.messages = (await tsel.locator('option').allInnerTexts()).map((x) => flat(x)); if (template) { await tsel.selectOption({label: (await tsel.locator('option').allTextContents()).find((x) => x.trim() === template)}); await page.waitForFunction((i) => window.tinymce.get(i).getContent().length > 10, id, {timeout: 20000}); await idle(page); }
        o.message = flat(await page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}), id), 600); await snap(`${label}-form`); const m = marks(); await form.getByRole('button', {name: 'OK', exact: true}).last().click(); await sel.waitFor({state: 'hidden', timeout: 30000}).catch(() => { o.stillOpen = true; }); await wait(1200); return {...o, ...since(m)};
    }
    async function wizard(file) {
        const g = page.locator('select[id^="genreId"]').last(); await page.locator('input[type="file"]').last().waitFor({state: 'attached', timeout: 30000}); await wait(700);
        if (await g.count() && await g.isVisible()) { await g.selectOption(await g.locator('option').evaluateAll((os) => (os.find((x) => x.value) || {}).value)); await wait(400); }
        await page.locator('input[type="file"]').last().setInputFiles(fx(file)); await page.waitForTimeout(900); await wait(1000);
        for (const n of ['Continue', 'Continue', 'Complete']) { const b = page.getByRole('button', {name: n, exact: true}).last(); await b.waitFor({timeout: 20000}); await page.waitForFunction((e) => !e.disabled, await b.elementHandle(), {timeout: 20000}); await b.click(); await wait(1600); }
    }
    /** One file into the Copyediting entry's nth "Upload/Select Files" list (0 Draft Files, 1 Copyedited Files). */
    async function intoCopyediting(nth, file, label) {
        await region('primary-items').getByRole('button', {name: 'Upload/Select Files', exact: true}).nth(nth).click(); await wait(900); const win = page.getByRole('dialog').filter({has: page.locator('input[name="allStages"]')}).last(); await win.waitFor({timeout: 30000});
        await win.getByRole('link', {name: /Upload File/}).first().click(); await wizard(file); await wait(900); const w = top(); const box = w.locator(`tr:has-text("${file}") input[type=checkbox]`).first(); if (await box.count() && !(await box.isChecked())) await box.check({force: true}); await snap(`${label}-select`);
        await w.locator('button:visible').filter({hasText: /^\s*(OK|Save)\s*$/}).last().click(); await wait(1800); return (await snap(`${label}-after`)).files;
    }

    // --- Settings › Users & Roles › Roles
    async function gotoRoles() { await page.goto('about:blank'); await page.goto(at('/management/settings/access')); await idle(page); await page.locator('#roles-button').click(); await page.locator('#roles tr.gridRow, tr.gridRow').first().waitFor({timeout: 30000}); await wait(500); }
    const matrix = () => page.evaluate(() => { const t = [...document.querySelectorAll('table')].find((x) => [...x.querySelectorAll('thead th')].some((th) => /Role Name/.test(th.innerText))); const cols = [...t.querySelectorAll('thead th')].map((th) => th.innerText.trim()); const o = {}; for (const tr of t.querySelectorAll('tbody tr.gridRow')) { const c = [...tr.querySelectorAll('td')]; o[c[0].innerText.trim().replace(/\s+/g, ' ').replace(/^Settings\s+/, '')] = c.slice(2).map((td, i) => { const b = td.querySelector('input[type=checkbox]'); return `${cols[i + 2]}${b ? (b.checked ? ' [x]' : ' [ ]') + (b.disabled ? ' grey' : '') : ' -'}`; }); } return o; });
    const roleRow = (r) => page.locator('tr.gridRow').filter({has: page.locator('td').first().filter({hasText: new RegExp(`(^|\\s)${esc(r)}\\s*$`)})}).first();
    async function listBox(role, label) {
        await gotoRoles(); const m0 = await matrix(); const n = Object.keys(m0).find((x) => x.toLowerCase() === role.toLowerCase()); const box = roleRow(n).locator('td input[type=checkbox]').last(); await loc(page, `Roles list: the Production box of ${n}`, box); const o = {role: n, before: m0[n], disabled: await box.isDisabled()}; if (o.disabled) return o;
        const m = marks(); await box.click(); await wait(1500); const s = await snap(`${label}-pressed`, m); o.notices = s.notices; o.others = s.others; o.bad = s.bad; o.errors = s.errors; o.same = (await matrix())[n]; await gotoRoles(); o.reloaded = (await matrix())[n]; return o;
    }
    async function roleForm(role) {
        await gotoRoles(); const m0 = await matrix(); const n = Object.keys(m0).find((x) => x.toLowerCase() === role.toLowerCase()); const row = roleRow(n); await row.locator('a.show_extras').click(); await wait(400); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); const f = page.locator('form#userGroupForm'); await f.waitFor({state: 'visible', timeout: 30000}); await wait(900);
        return {f, n, stages: () => f.locator('input[name="assignedStages[]"]').evaluateAll((els) => els.map((e) => `${(e.labels && e.labels[0] ? e.labels[0].innerText : e.value).trim()}${e.checked ? ' [x]' : ' [ ]'}${e.disabled ? ' grey' : ''}${e.getClientRects().length ? '' : ' hidden'}`))};
    }
    /** The form's Production box pressed and "OK" pressed; the window and the list read after. */
    async function formBox(role, label) {
        const {f, n, stages} = await roleForm(role); const o = {role: n, heading: flat(await f.innerText(), 700), stages: await stages()}; await snap(`${label}-form`); const box = f.locator('input[name="assignedStages[]"][value="5"]'); o.disabled = await box.isDisabled(); if (o.disabled) return o;
        await box.click(); o.pressed = await stages(); const m = marks(); await f.getByRole('button', {name: 'OK', exact: true}).last().click(); await wait(1800); const s = await snap(`${label}-ok`, m); o.notices = s.notices; o.others = s.others; o.bad = s.bad; o.errors = s.errors; o.stillOpen = await f.isVisible().catch(() => false); o.listSame = (await matrix())[n]; await gotoRoles(); o.listReloaded = (await matrix())[n]; o.formAgain = await (await roleForm(role)).stages(); return o;
    }
    async function formLeft(role, label) { const {f, n} = await roleForm(role); const box = f.locator('input[name="assignedStages[]"][value="5"]'); await box.click(); await f.locator('input[name^="name"]').first().focus(); const m = marks(); await top().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1200); const s = await snap(label, m); await gotoRoles(); return {asked: s.asked, others: s.others, list: (await matrix())[n]}; }

    try {
        if (on('short')) await sect('short', async (o) => {
            for (const k of ['mgr', 'se', 'sr', ...(isOPS ? [] : ['le', 'ed']), 'admin']) { await as(k); const x = {before: entry(await open('short', `sh-${k}-0`))}; o[k] = x; x.landing = short(await shortcut(`sh-${k}-1`)); if (x.landing.absent) continue; const back = entry(await press('Production', `sh-${k}-2`)); x.again = {same: JSON.stringify({...back, header: 0}) === JSON.stringify({...x.before, header: 0}), actions: back.actions, headerSame: back.header === x.before.header, boxes: back.boxes}; }
            await as('mgr'); await page.goto(at('/dashboard/editorial')); await wait(900); await snap('sh-blist'); await page.goto(wf('short', null)); await settle(); await press('Production', 'sh-b1'); await shortcut('sh-b2'); await page.goBack().catch(() => {}); await wait(1500); const b = await snap('sh-b3'); o.browserBack = {url: rel(page.url()), heading: b.heading, actions: b.actions, noPanel: b.noPanel};
            await as('mgr'); o.log = await log('short', 'sh');
        });

        if (on('version')) await sect('version', async (o) => {
            await as('mgr'); await open('vers', 've-0'); o.one = short(await shortcut('ve-1')); o.create = await right('Create New Version', 've-c'); await top().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(3000); await snap('ve-created');
            o.pubs = String(sql(app, `select publication_id, version, status from publications where submission_id=${S.subs.vers.id} order by publication_id`)).split('\n');
            for (const k of ['mgr', 'se', ...(isOPS ? [] : ['le'])]) {
                const x = {}; o[k] = x; await as(k); x.production = entry(await open('vers', `ve-${k}-0`)); x.newest = short(await shortcut(`ve-${k}-1`)); x.choose1 = await chooseVersion(1, `ve-${k}-2`); const p = await press('Production', `ve-${k}-3`); x.productionOn1 = {actions: p.actions, boxes: p.boxes}; x.after1 = short(await shortcut(`ve-${k}-4`));
                await page.reload(); await settle(); await press('Production', `ve-${k}-5`); x.reloaded = short(await shortcut(`ve-${k}-6`)); await open('vers', `ve-${k}-7`); x.anew = short(await shortcut(`ve-${k}-8`)); x.choose1b = short(await chooseVersion(1, `ve-${k}-9`)); await chooseVersion(2, `ve-${k}-10`); await press('Production', `ve-${k}-11`); x.after2 = short(await shortcut(`ve-${k}-12`));
            }
        });

        if (!isOPS && on('notyet')) await sect('notyet', async (o) => {
            for (const [k, ws] of [['cped', ['se', 'mgr', 'ed', 'sr', 'le', 'ce', 'admin']], ['rev', ['se', 'mgr']], ['subm', ['se', 'mgr']]]) for (const w of ws) { await as(w); await open(k, `ny-${k}-${w}-0`, null); o[`${k} ${w}`] = entry(await press('Production', `ny-${k}-${w}`)); }
        });

        if (!isOPS && on('back')) await sect('back', async (o) => {
            const both = async (w, l) => { await as(w); const p = await open('back', `ba-${l}-${w}-p`); const x = {production: entry(p)}; x.copyediting = entry(await press('Copyediting', `ba-${l}-${w}-c`)); return x; };
            await as('se'); o.accepted = entry(await open('back', 'ba-0', 'workflow_4')); o.draft = await intoCopyediting(0, 'article.docx', 'ba-draft'); o.copyedited = await intoCopyediting(1, 'article.pdf', 'ba-ce1'); o.ready = entry(await open('back', 'ba-1', 'workflow_4'));
            o.send1 = await decide('Send To Production', 'ba-send1', {skip: true, tick: ['article.pdf']}); o.sent = await both('se', 'sent');
            // left with an edited subject, then with nothing changed
            const cancel = async (l, edit, caretOut) => { await open('back', `ba-${l}-0`); const r = await decide(BACK, `ba-${l}`, {stopAt: 0}); if (edit) { await subjectBox().fill('Edited and left'); if (caretOut) await subjectBox().blur(); } const m = marks(); await page.getByRole('main').locator('button:visible, a:visible').filter({hasText: /^\s*Cancel\s*$/}).first().click(); await wait(1500); const s = await snap(`ba-${l}-cancelled`, m); const y = {wizard: l === 'cancel1' ? r.steps[0] : undefined, asked: s.asked, dialog: flat(await top().innerText().catch(() => null), 300), dialogButtons: (await top().getByRole('button').allInnerTexts().catch(() => [])).map((q) => flat(q)).slice(0, 8), url: rel(page.url())}; return y; };
            await as('se'); o.cancelNothing = await cancel('cancel0', false); o.cancelEdited = await cancel('cancel1', true); for (const n of ['Keep Working', 'No', 'Cancel']) { const b = top().getByRole('button', {name: n, exact: true}); if (/decision/.test(page.url()) && await b.count()) { await b.last().click(); await wait(900); o.kept = {pressed: n, subject: await subjectBox().inputValue().catch(() => null), url: rel(page.url())}; break; } }
            const from = Date.now() - 1000; await open('back', 'ba-2'); o.back = await decide(BACK, 'ba-back'); const link = top().locator('a:visible, button:visible').first(); await link.click(); await settle(); o.landed = {url: rel(page.url()), ...entry(await snap('ba-landed'))};
            o.mail = await mails('au', from); o.mailEditors = {ed: await mails('ed', from), sr: await mails('sr', from)}; o.log = await log('back', 'ba');
            for (const w of ['se', 'mgr', 'ed', 'sr', 'le']) o[`after ${w}`] = await both(w, 'after');
            await as('au'); o['after au'] = {production: entry(await open('back', 'ba-after-au-p', 'workflow_5', 'mySubmissions')), copyediting: entry(await press('Copyediting', 'ba-after-au-c'))};
            // sent again with the first file and a new one ticked
            await as('se'); await open('back', 'ba-3', 'workflow_4'); o.second = await intoCopyediting(1, 'notes.md', 'ba-ce2'); await open('back', 'ba-4', 'workflow_4'); o.send2 = await decide('Send To Production', 'ba-send2', {skip: true, tick: ['notes.md']}); o.sentAgain = await both('se', 'again');
            // back once more, the notice recomputed by an assignment
            await open('back', 'ba-5'); o.back2 = (await decide(BACK, 'ba-back2', {skip: true})).done; o.returned2 = entry(await open('back', 'ba-6', 'workflow_4')); o.assignCe = await assign('Copyeditor', 'ce', 'ba-ce', {}); o.afterAssign = {same: (await snap('ba-7')).boxes, anew: entry(await open('back', 'ba-8', 'workflow_4')).boxes};
            await as('ed'); o.afterAssignEd = (await open('back', 'ba-9', 'workflow_4')).boxes;
        });

        if (!isOPS && on('a3')) await sect('a3', async (o) => {
            const ce = async (k, w, l) => { await as(w); const r = await open(k, `a3-${l}-${w}`, 'workflow_4'); return r.boxes || []; };
            // no discussion on the stage: "Assign a copyeditor…"; with one (the assignment's message): "Awaiting Copyedits."
            for (const [k, first] of [['acc', false], ['acc2', true]]) {
                const x = {}; o[k] = x; x.accepted = {se: await ce(k, 'se', `${k}-0`), ed: await ce(k, 'ed', `${k}-0`), mgr: await ce(k, 'mgr', `${k}-0`)}; await as('se');
                if (first) { await open(k, `a3-${k}-1`, 'workflow_4'); x.assignBefore = await assign('Copyeditor', 'ce', `a3-${k}-ce`, {template: 'Request Copyedit'}); x.withCopyeditor = {se: await ce(k, 'se', `${k}-2`), ed: await ce(k, 'ed', `${k}-2`)}; }
                await as('se'); await open(k, `a3-${k}-3`, 'workflow_4'); x.send = (await decide('Send To Production', `a3-${k}-send`, {skip: true})).done; x.sent = await ce(k, 'se', `${k}-4`); await open(k, `a3-${k}-5`); x.back = (await decide(BACK, `a3-${k}-back`, {skip: true})).done; x.returned = {se: await ce(k, 'se', `${k}-6`), ed: await ce(k, 'ed', `${k}-6`), mgr: await ce(k, 'mgr', `${k}-6`)};
                await as('se'); await open(k, `a3-${k}-7`, 'workflow_4'); x.assignAfter = await assign('Marketing and sales coordinator', 'mk', `a3-${k}-mk`, {}); x.recomputed = {se: await ce(k, 'se', `${k}-8`), ed: await ce(k, 'ed', `${k}-8`)};
            }
            await as('mgr'); await open('noau', 'a3-noau-0'); await panel().getByRole('button', {name: new RegExp(`^${esc(name('au'))}.*More Actions$`)}).first().click(); await page.waitForTimeout(500); o.authorMenu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await page.getByRole('menuitem', {name: 'Remove', exact: true}).click(); await wait(1200); o.removeAsks = flat(await top().innerText(), 300); await top().getByRole('button', {name: 'OK', exact: true}).last().click(); await wait(2000);
            const from = Date.now() - 1000; await as('se'); o.noauEntry = entry(await open('noau', 'a3-noau-1')); o.noauBack = await decide(BACK, 'a3-noau', {}); o.noauAfter = entry(await open('noau', 'a3-noau-2', 'workflow_4')); o.noauMail = await mails('au', from); o.noauLog = (await log('noau', 'a3-noau')).slice(0, 4);
        });

        if (!isOPS && on('a3b')) await sect('a3b', async (o) => {
            const read = async (w, l) => { await as(w); return (await open('acc', `a3b-${l}-${w}`, 'workflow_4')).boxes || []; };
            o.before = {se: await read('se', '0')}; o.assign = await assign('Copyeditor', 'ce', 'a3b-ce', {template: 'Request Copyedit'}); o.same = (await snap('a3b-1')).boxes || []; o.after = {se: await read('se', '2'), ed: await read('ed', '2')};
        });

        if (on('sched')) await sect('sched', async (o) => {
            for (const k of ['mgr', 'se', 'sr', ...(isOPS ? [] : ['ed', 'le'])]) { await as(k); o[k] = {production: entry(await open('sched', `sc-${k}-0`)), landing: short(await shortcut(`sc-${k}-1`))}; }
            if (isOPS) { for (const k of ['mgr', 'se', 'sr']) { await as(k); o[`declined ${k}`] = {production: entry(await open('decl', `sc-d-${k}-0`)), landing: short(await shortcut(`sc-d-${k}-1`))}; } return; }
            await as('se'); await open('schedb', 'sc-b0'); o.back = await decide(BACK, 'sc-back', {skip: true}); for (const k of ['se', 'mgr']) { await as(k); const l = await open('schedb', `sc-b-${k}-l`, null); const x = {landing: {url: rel(page.url()), header: l.header, heading: l.heading}}; o[`back ${k}`] = x; x.copyediting = entry(await press('Copyediting', `sc-b-${k}-c`)); x.production = entry(await press('Production', `sc-b-${k}-p`)); x.title = short(await press('Title & Abstract', `sc-b-${k}-t`)); }
        });

        if (on('published')) await sect('published', async (o) => {
            const levels = ['mgr', 'se', 'sr', ...(isOPS ? [] : ['ed', 'le'])]; const all = async (k, l) => { const x = {}; for (const w of levels) { await as(w); x[w] = {production: entry(await open(k, `pu-${l}-${w}-0`)), landing: short(await shortcut(`pu-${l}-${w}-1`))}; } return x; };
            await as('mgr'); o.publish = await publish('publ', 'pu-p'); o.after = await all('publ', 'after');
            if (isOMP) for (const w of ['se', 'mgr']) { await as(w); await open('publ', `pu-b-${w}-0`); const d = await decide(BACK, `pu-b-${w}`, {skip: w === 'mgr'}); o[`refused ${w}`] = {done: d.done, buttons: d.doneButtons, bad: d.bad, errors: d.errors, steps: d.steps.map((x) => x.headings)}; const ok = top().getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.click(); await wait(900); o[`refused ${w}`].afterOk = rel(page.url()); await snap(`pu-b-${w}-ok`); } const e = await open('publ', `pu-b-${w}-1`); o[`refused ${w}`].after = {header: e.header, actions: e.actions}; }
            await as('mgr'); o.unpublish = await takeBack('publ', isOPS ? 'Unpost' : 'Unpublish', 'pu-u'); o.unpublished = {}; for (const w of levels) { await as(w); o.unpublished[w] = entry(await open('publ', `pu-u-${w}`)); }
            if (isOJS) { o.galley = {}; for (const w of ['mgr', 'se']) { await as(w); o.galley[w] = entry(await open('publg', `pu-g-${w}`)); } }
            if (!isOPS) { o.fromCopyediting = {}; for (const w of levels) { await as(w); await open('publc', `pu-c-${w}-0`, null); o.fromCopyediting[w] = entry(await press('Production', `pu-c-${w}`)); } }
        });

        if (on('roles')) await sect('roles', async (o) => {
            const asst = isOPS ? 'Editorial Board Member' : 'Copyeditor'; const member = isOPS ? 'eb' : 'ce'; const only = isOPS ? 'Moderator' : 'Layout Editor'; const onlyMember = isOPS ? 'se' : 'le'; const [jm, je] = isOPS ? ['Preprint Server manager', null] : isOMP ? ['Press manager', 'Press editor'] : ['Journal manager', 'Journal editor'];
            const read = async (w, l) => { await as(w); const r = await open('gate', `ro-${l}-${w}`); return entry(r); }; const form = async (l) => { await as('mgr'); await open('gate', `ro-${l}-mgr`); return assignRoles(`ro-${l}-assign`); };
            await as('mgr'); await gotoRoles(); await snap('ro-list'); o.list = await matrix();
            for (const r of [jm, je, ...(isOPS ? [] : ['Production editor'])].filter(Boolean)) { const f = await roleForm(r); o[`form ${r}`] = {stages: await f.stages(), text: flat(await f.f.innerText(), 500)}; await snap(`ro-form-${r.replace(/\W+/g, '')}`); }
            o.default = {member: await read(member, 'default'), only: await read(onlyMember, 'default'), assign: await form('default')};
            await as('mgr'); o.tick = await listBox(asst, 'ro-tick'); o.ticked = {member: await read(member, 'ticked'), assign: await form('ticked')}; await as('mgr'); o.untick = await listBox(asst, 'ro-untick'); o.unticked = {member: await read(member, 'unticked'), assign: await form('unticked')};
            // the same on the form, both ways, and left unsaved
            await as('mgr'); o.formLeft = await formLeft(asst, 'ro-left'); o.formTick = await formBox(asst, 'ro-ftick'); o.formTicked = {member: await read(member, 'fticked'), assign: await form('fticked')}; await as('mgr'); o.formUntick = await formBox(asst, 'ro-funtick'); o.formUnticked = {member: await read(member, 'funticked'), assign: await form('funticked')};
            // a role whose only stage is Production: the form, then the list
            await as('mgr'); o.onlyForm = await formBox(only, 'ro-only-form'); o.onlyFormMember = await read(onlyMember, 'only-form'); await as('mgr'); o.onlyList = await listBox(only, 'ro-only-list'); o.onlyListMember = await read(onlyMember, 'only-list'); o.onlyListAssign = await form('only-list'); await as('mgr'); o.onlyBack = await listBox(only, 'ro-only-back'); o.onlyBackMember = await read(onlyMember, 'only-back');
            if (je) { await as('mgr'); o.managerForm = await formBox(je, 'ro-je'); await as('ed'); o.managerFormMember = entry(await open('gate', 'ro-je-ed')); }
            // the Author's box
            await as('mgr'); o.authorOff = await listBox('Author', 'ro-au-off'); await as('au'); o.authorOffRead = entry(await open('gate', 'ro-au-off-au', isOPS ? null : 'workflow_5', 'mySubmissions')); await as('mgr'); o.authorOn = await listBox('Author', 'ro-au-on'); await as('au'); o.authorOnRead = entry(await open('gate', 'ro-au-on-au', isOPS ? null : 'workflow_5', 'mySubmissions'));
        });

        if (on('emails') || on('message')) {
            const {ManageEmailsPage} = require('../../../pages/EmailsPages.js'); const E = new ManageEmailsPage(page, S.path);
            const bodyText = async () => flat(await page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}), E.bodyId()), 400);
            const save = async () => { const a = page.waitForResponse((r) => /\/api\/v1\/emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: 30000}); await E.templateWindow().getByRole('button', {name: 'Save', exact: true}).click(); const r = await a; await page.waitForTimeout(2500); await idle(page); return r.status(); };
            /** The email opened by its name in the list; its first template's name, subject, body; edited when asked. */
            const email = async (n, label, edit, row) => { await E.goto(); await E.search(n); await idle(page); const listed = (await E.rowNames()); if (!listed.some((x) => x.trim() === n)) return {listed, absent: n}; const {kind, window} = await E.openEmail(n, {search: false}); const o = {listed, kind}; if (kind === 'several') { o.rows = await E.templateRowsRead(window); o.window = await E.windowParagraphs(window); await snap(`${label}-window`); await E.openTemplate(window, row || o.rows[0].name); } await snap(`${label}-template`); o.name = (await E.nameBox().count()) ? await E.nameBox().inputValue() : null; o.subject = await E.subjectBox().inputValue(); o.body = await bodyText(); if (edit) { await E.subjectBox().fill(edit.subject); await E.typeBody(edit.body); await snap(`${label}-edited`); o.saved = await save(); } return o; };

            if (on('emails')) await sect('emails', async (o) => {
                await as('mgr'); await page.goto(at('/management/settings/workflow')); await idle(page); await page.locator('#emails-button').click(); await wait(800); await snap('em-tab'); const link = page.locator('#emails').getByRole('link', {name: 'Add and edit templates', exact: true}); o.link = await link.count(); if (o.link) { await link.click(); await E.waitForList(); o.linkLands = rel(page.url()); await snap('em-list'); }
                const names = isOPS ? ['Submission Declined', 'Reinstate Submission Declined Without Review'] : ['Submission Sent Back to Copyediting']; for (const [i, n] of names.entries()) o[n] = await email(n, `em-${i}`, {subject: `K3 subject ${i} {$submissionId}`, body: `K3 body ${i} for {$recipientName}.`});
                for (const n of isOPS ? ['Submission Sent Back to Copyediting'] : ['Reinstate Submission Declined Without Review', 'Submission Declined']) { await E.goto(); await E.search(n); await idle(page); o[`control ${n}`] = await E.rowNames(); }
                const from = Date.now() - 1000; const before = isOPS ? 'Decline Submission' : BACK; await as('se'); await open('mail1', 'em-se-0'); o.prefillSe = (await decide(before, 'em-se', {stopAt: 0})).steps[0];
                await as('mgr'); await open('mail1', 'em-mgr-0'); o.record = await decide(before, 'em-mgr', {skip: true}); o.log = await log('mail1', 'em'); o.mail = await mails('au', from);
                if (isOPS) { await open('mail1', 'em-rev-0'); o.revert = await decide('Revert Decline', 'em-rev'); o.revertMail = await mails('au', from); }
            });

            if (on('message')) await sect('message', async (o) => {
                const M = isOPS ? 'Editor Assigned' : 'Ready for Production'; await as('mgr'); o.before = await email('Discussion (Production)', 'me-0', null, M); o.edit = await email('Discussion (Production)', 'me-1', {subject: 'K3 ready {$submissionId}', body: 'K3 message for {$recipientName} on {$submissionTitle}.'}, M);
                const from = Date.now() - 1000; await as('se'); await open('msg', 'me-2'); o.assign = await assign(isOPS ? 'Moderator' : 'Layout Editor', isOPS ? 'se2' : 'le2', 'me', {template: M}); const p = await open('msg', 'me-3'); o.discussions = p.discussions; o.side = p.side; o.mail = await mails(isOPS ? 'se2' : 'le2', from);
            });
        }

        if (on('menu')) await sect('menu', async (o) => { for (const w of ['mgr', 'se']) { await as(w); await open('short', `mn-${w}`, null); const i = await wfInfo(page); o[w] = {url: rel(page.url()), heading: i.heading, menu: i.menu}; } });
    } finally { await close(); }
});
