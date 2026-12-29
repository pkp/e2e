// U28 (stable-3_5_0) claim check, chunk K1: "My Assignments as Reviewer".
// Spec: lines/stable-3_5_0/docs/specs/U28-reviewers-review.md: Purpose (first
// and press paragraphs), Actors head and row 1, Rules 1 to 5, register A1, A5,
// A18, questions td1 and td2. One script, no other file. Nothing is asserted:
// it records screens and facts (k1-facts[-<run>]-<app>.json), the reader judges.
//
// Parts (PART=, comma list; default states,controls,people,extra; each seeds its own
// scratch contexts), OJS and OMP; on OPS only `people` runs (the roster's
// access to the list's address):
//   states    one reviewer, one request per state (answered, declined, sent
//             again, cancelled, moved on, published, two rounds, both review
//             stages {OMP}) and per due date (yesterday, today, tomorrow); the
//             editor's windows that make them; every row in the six views; the
//             row buttons pressed; the editor's side of the due day
//   controls  search box, "Sort", "Filters", the pager at 30 and 31 rows; the
//             editors' dashboard beside it
//   people    side menu, landing and the two typed addresses per role; the
//             header's "Dashboard"; the request email and its link; an earlier
//             round; a press's two guidelines; another date format
//   extra     a review submitted and one left open on submissions the editor
//             schedules or publishes on screen, in the six views; {OJS} an
//             issue picked in "Filters"
//   tz        after `states` with the same PROBE_RUN (reads its k1-state file):
//             the due-date rows on an ownServer() in a time zone on another day
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U28-stable-3_5_0 PROBE_AGENT=ccK1 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K1/k1.js
//   then PART=tz, then both again with PROBE_RUN=s2.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, outFile, ownServer} =
    require('../../../probe');

const PARTS = (process.env.PART || 'states,controls,people,extra').split(',');
const T = 30_000;
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const ymd = (d) => d.toISOString().slice(0, 10);
const VIEWS = {action: ['reviewer-action-required', 'Action Required by me'], all: ['reviewer-assignments-all', 'All assignments'], completed: ['reviewer-assignments-completed', 'Completed'],
    declined: ['reviewer-assignments-declined', 'Declined'], published: ['reviewer-assignments-published', 'Published'], archived: ['reviewer-assignments-archived', 'Archived']};

function kit(app, page) {
    const K = {who: null, dialogs: []};
    page.setDefaultTimeout(T);
    page.on('dialog', async (d) => { K.dialogs.push({type: d.type(), message: flat(d.message(), 200)}); await d.accept().catch(() => {}); });
    K.fact = (key, value) => {
        record('k1-facts', {[key]: value}, {merge: true});
        console.log(`[k1 ${app.name} +${Math.round((Date.now() - T0) / 1000)}s] ${key}: ${JSON.stringify(value).slice(0, 700)}`);
    };
    K.step = async (key, fn) => {
        try { const v = await fn(); if (v !== undefined) K.fact(key, v); return v; } catch (e) {
            K.fact(`${key}.FAILED`, flat(e.stack || e, 900));
            await K.snap(`zz-${key}`).catch(() => {});
            return null;
        }
    };
    K.snap = async (name) => { const s = await screen(page); record(name, s); await shot(page, name).catch(() => {}); return s; };
    K.url = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    K.go = async (ctx, p) => { await page.goto(K.url(ctx, p)); await idle(page); };
    K.as = async (user, ctx) => {
        if (K.who === `${user}@${ctx}`) return;
        if (K.who) await signOut(page).catch(() => {});
        await signIn(page, user, {contextPath: ctx});
        await idle(page);
        K.who = `${user}@${ctx}`;
    };
    K.out = async () => { await signOut(page).catch(() => {}); K.who = null; };

    // ---- the list
    K.settled = async () => {
        await page.locator('main table').first().waitFor({timeout: T});
        await page.waitForFunction(() => performance.getEntriesByType('resource').some((e) => /_submissions\//.test(e.name)), null, {timeout: T}).catch(() => {});
        await idle(page);
        await page.waitForFunction(() => { const t = document.querySelector('main table'); return t && !/Loading/.test(t.innerText); }, null, {timeout: T});
    };
    K.rows = () => page.evaluate(() => [...document.querySelectorAll('main table tbody tr')].map((tr) => {
        const c = [...tr.querySelectorAll('td, th')];
        const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : null);
        return {id: t(c[0]), title: t(c[1]), titleLinks: c[1] ? c[1].querySelectorAll('a, button').length : 0, activity: t(c[2]), action: t(c[3]), buttons: [...tr.querySelectorAll('button, a')].map((b) => b.innerText.trim())};
    }));
    K.head = async () => flat(await page.locator('main h1').first().innerText().catch(() => null), 100);
    /** What stands above the table: the main region's snapshot down to the table. */
    K.above = async () => (await page.locator('main').first().ariaSnapshot()).split(/\n\s*- table/)[0].split('\n').slice(1).map((l) => l.trim());
    K.view = async (ctx, v, extra = '') => { await page.goto(K.url(ctx, `/dashboard/reviewAssignments?currentViewId=${VIEWS[v][0]}${extra}`)); await K.settled(); };
    K.menu = async () => {
        const nav = page.getByRole('navigation', {name: 'Site Navigation'});
        // the counts arrive after the links, with "-" in their place
        await page.waitForFunction(() => { const n = document.querySelector('nav[aria-label="Site Navigation"]'); return !n || !/(^|\s)-\s/.test(n.innerText); }, null, {timeout: 10_000}).catch(() => {});
        return {entries: (await nav.locator('a').evaluateAll((as) => as.map((a) => ({t: a.textContent.replace(/\s+/g, ' ').trim(), seen: a.getClientRects().length > 0})))),
            startNew: await page.locator('body').getByText(/Start A New Submission|New Submission|Make a Submission/i).count()};
    };

    // ---- the editor's side
    K.wf = async (ctx, sid) => {
        await K.go(ctx, `/dashboard/editorial?workflowSubmissionId=${sid}`);
        await page.getByRole('heading', {name: /^Workflow:/}).waitFor({timeout: T});
        await page.getByRole('table', {name: 'Reviewers', exact: true}).waitFor({timeout: T});
        await idle(page); await sleep(500);
    };
    K.row = (name) => page.getByRole('table', {name: 'Reviewers', exact: true}).getByRole('row').filter({hasText: name}).first();
    K.rowMenu = async (name, item) => {
        await K.row(name).getByRole('button', {name: 'More Actions'}).click();
        await page.getByRole('menuitem').first().waitFor();
        const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x));
        await page.getByRole('menuitem', {name: item, exact: true}).click();
        return items;
    };
    /** A reviewer row's window pressed through: menu item, then the form's button of the same name (or `press`). */
    K.rowWindow = async (ctx, sid, name, item, press = item, snapName) => {
        await K.wf(ctx, sid);
        const items = await K.rowMenu(name, item);
        const btn = page.locator('form:visible').getByRole('button', {name: press, exact: true}).last();
        await btn.waitFor({timeout: T});
        await idle(page); await sleep(1200);
        if (snapName) await K.snap(snapName);
        const w = page.waitForResponse((r) => r.request().method() === 'POST' && /reviewer-grid/i.test(r.url()), {timeout: T});
        await btn.click();
        const r = await w;
        await btn.waitFor({state: 'hidden', timeout: T});
        await idle(page); await sleep(600);
        await K.wf(ctx, sid);
        return {menu: items, status: r.status(), rowAfter: flat(await K.row(name).innerText().catch(() => 'no row'), 200)};
    };
    K.pick = async (form, prefix, date) => {
        await form.locator(`input.datepicker[id^="${prefix}"]`).click();
        const p = page.locator('#ui-datepicker-div');
        await p.waitFor();
        await p.locator('select.ui-datepicker-year').selectOption(String(date.getFullYear()));
        await p.locator('select.ui-datepicker-month').selectOption(String(date.getMonth()));
        await p.locator('td:not(.ui-datepicker-other-month) a').filter({hasText: new RegExp(`^${date.getDate()}$`)}).first().click();
        await p.waitFor({state: 'hidden'});
    };
    K.dates = async (ctx, sid, name, response, review) => {
        await K.wf(ctx, sid);
        await K.rowMenu(name, 'Edit');
        const form = page.locator('form#editReviewForm');
        await form.locator('input.datepicker').first().waitFor();
        await idle(page); await sleep(800);
        const vals = () => form.locator('input.datepicker').evaluateAll((e) => e.map((x) => x.value));
        const before = await vals();
        await K.pick(form, 'responseDueDate', response);
        await K.pick(form, 'reviewDueDate', review);
        const set = await vals();
        const w = page.waitForResponse((r) => /update-review/.test(r.url()), {timeout: T});
        await page.getByRole('dialog').filter({has: form}).getByRole('button', {name: 'OK', exact: true}).click();
        await w;
        let closed = true;
        await form.waitFor({state: 'hidden', timeout: 10_000}).catch(() => { closed = false; });
        if (!closed) return {before, set, closed, text: flat(await form.innerText(), 400)};
        await K.wf(ctx, sid);
        return {before, set, closed, editorRow: flat(await K.row(name).innerText(), 250)};
    };

    // ---- the wizard
    K.wizard = async (name) => {
        await page.locator('[role="tab"]').first().waitFor({timeout: T});
        const s = await K.snap(name);
        return {url: strip(s.url), title: s.title, heading: await K.head(), tabs: await page.locator('[role="tab"]').evaluateAll((e) => e.map((x) => `${x.innerText.trim()}${x.getAttribute('aria-selected') === 'true' ? ' *' : ''}${x.getAttribute('aria-disabled') === 'true' ? ' (off)' : ''}`)),
            buttons: (await page.locator('main button:visible, main a.pkp_button:visible, main input[type=submit]:visible').evaluateAll((e) => e.map((x) => (x.innerText || x.value || '').trim()))).filter(Boolean),
            boxes: await page.locator('main input[type=text]:visible').evaluateAll((e) => e.map((x) => x.value)), previous: (s.text.main.match(/(Previous Reviews|Round \d+ Review)[^\n]*/g) || []).slice(0, 6)};
    };
    K.toStep3 = async (snapName) => {
        const vis = (n) => page.getByRole('button', {name: n}).filter({visible: true});
        const o = {};
        const one = vis(/^(Save and continue|Accept Review, Continue to Step #2)$/), two = vis('Continue to Step #3'), submit = vis('Submit Review');
        await one.or(two).or(submit).first().waitFor();
        if (await one.count()) { await one.first().click(); await two.or(submit).first().waitFor(); await idle(page); if (snapName) o.step2 = (await K.snap(`${snapName}-step2`)).text.main; }
        if (await two.count()) { await two.first().click(); await submit.first().waitFor(); await idle(page); }
        if (snapName) o.step3 = (await K.snap(`${snapName}-step3`)).text.main;
        return o;
    };
    K.submit = async (ctx, sid, text) => {
        await K.go(ctx, `/reviewer/submission/${sid}`);
        await K.toStep3();
        const frame = page.locator('iframe[id^="comments"]:not([id^="commentsPrivate"])').first();
        await frame.waitFor(); await sleep(1500);
        const body = frame.contentFrame().locator('body');
        await body.click(); await body.pressSequentially(text);
        const rec = page.locator('select[name="recommendation"]:visible');
        if (await rec.count()) await rec.selectOption({label: 'Accept Submission'});
        await page.getByRole('button', {name: 'Submit Review', exact: true}).filter({visible: true}).click();
        await page.getByRole('button', {name: 'OK', exact: true}).click();
        await page.getByRole('heading', {name: 'Review Submitted'}).waitFor({timeout: T});
        return K.wizard(`submitted-${sid}`);
    };
    return K;
}

/** A scratch context's people; the names are what the editor's rows read. */
const PEOPLE = {mg: ['Mona', 'Manager', 'manager'], se: ['Sam', 'Sectioned', 'sectionEditor'], au: ['Ada', 'Quillfeather', 'author'], rv: ['Rhea', 'Reviewer', 'externalReviewer'], r2: ['Otto', 'Secondly', 'externalReviewer']};
async function context(app, key, people, extra = {}) {
    const t = `${tag(`u28sk1${key}`)}`;
    const {context: c = {}, existing = [], ...rest} = extra;
    await app.api.createContext({tag: t, context: {name: `K1 ${key} ${t}`, contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`, ...c}, ...rest,
        users: [...Object.entries(people).map(([k, [g, f, ...roles]]) => ({username: `${t}${k}`, givenName: g, familyName: f, roles})), ...existing]});
    return {t, u: Object.fromEntries(Object.keys(people).map((k) => [k, `${t}${k}`])), s: {}};
}
async function submission(app, C, key, title, spec) {
    const r = await app.api.createSubmission({tag: `${C.t}${key.toLowerCase()}`.slice(0, 40), context: C.t, submitter: C.u.au, title, participants: [{username: C.u.se, role: 'sectionEditor'}], ...spec});
    C.s[key] = {id: r.submissionId, title};
    return r.submissionId;
}

// ==================================================================== states
async function states(app, K, page) {
    const omp = app.name === 'omp';
    const C = await context(app, 'a', {...PEOPLE, ...(omp ? {ir: ['Ines', 'Internal', 'internalReviewer'], bt: ['Bodil', 'Bothstages', 'internalReviewer', 'externalReviewer']} : {})});
    const other = await context(app, 'z', {se: PEOPLE.se, au: PEOPLE.au}, {existing: [{username: C.u.rv, roles: ['externalReviewer']}]});
    other.u.rv = C.u.rv;
    const R = (status, more = {}) => ({decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: C.u.rv, status, ...more}]}]});
    const S = {
        V1: ['invited', R('invited')], V2: ['accepted', R('accepted')], V3: ['declined', R('declined')],
        V4: ['submitted', R('completed')], V5: ['submitted and confirmed', R('completed', {confirmed: true})], V6: ['submitted, editor thanks', R('completed')], V6b: ['submitted, editor only opens it', R('completed')],
        V7: ['accepted, on Copyediting', {...R('accepted'), decisions: ['sendExternalReview', 'accept']}],
        V8: ['invited, on Production', {...R('invited'), decisions: ['sendExternalReview', 'accept', 'sendToProduction']}],
        V9: ['accepted, published', {...R('accepted'), decisions: ['sendExternalReview', 'accept', 'sendToProduction'], published: true}],
        V10: ['submitted, published', {...R('completed'), decisions: ['sendExternalReview', 'accept', 'sendToProduction'], published: true}],
        V11: ['submitted, on Copyediting', {...R('completed'), decisions: ['sendExternalReview', 'accept']}],
        V12: ['declined, on Copyediting', {...R('declined'), decisions: ['sendExternalReview', 'accept']}],
        V13: ['accepted, editor cancels', R('accepted')], V14: ['accepted, editor cancels then accepts the submission', R('accepted')],
        V15: ['declined, editor cancels', R('declined')], V16: ['invited, editor unassigns', R('invited')],
        V17: ['declined, sent again', R('declined')], V18: ['declined, sent again, response due yesterday', R('declined')], V18b: ['declined, sent again, both due today', R('declined')],
        V19: ['invited, submission declined', {...R('invited'), decisions: ['sendExternalReview', 'decline']}], V20: ['submitted, submission declined', {...R('completed'), decisions: ['sendExternalReview', 'decline']}],
        V21: ['round 1 submitted, round 2 invited', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: C.u.rv, status: 'completed'}]}, {reviewers: [{username: C.u.rv, status: 'invited'}]}]}],
        V22: ['round 1 invited, round 2 without them', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: C.u.rv, status: 'invited'}]}, {reviewers: [{username: C.u.r2, status: 'invited'}]}]}],
        V23: ['round 1 declined, round 2 accepted', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: C.u.rv, status: 'declined'}]}, {reviewers: [{username: C.u.rv, status: 'accepted'}]}]}],
        V24: ['somebody else\'s request', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: C.u.r2, status: 'invited'}]}]}],
        D0: ['accepted, review due yesterday', R('accepted')], D1: ['accepted, review due today', R('accepted')], D3: ['accepted, review due today, left', R('accepted')], D2: ['accepted, review due tomorrow', R('accepted')],
        U0: ['invited, response due yesterday', R('invited')], U1: ['invited, response due today', R('invited')], U2: ['invited, both due today', R('invited')], U3: ['invited, response due today, review due tomorrow', R('invited')],
        ...(omp ? {
            I1: ['internal accepted, on External Review', {decisions: ['sendInternalReview', 'sendExternalReview'], reviewRounds: [{stage: 'internal', reviewers: [{username: C.u.ir, status: 'accepted'}]}, {stage: 'external', reviewers: []}]}],
            I2: ['internal submitted, on External Review', {decisions: ['sendInternalReview', 'sendExternalReview'], reviewRounds: [{stage: 'internal', reviewers: [{username: C.u.ir, status: 'completed'}]}, {stage: 'external', reviewers: []}]}],
            I3: ['internal invited, on Internal Review', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: [{username: C.u.ir, status: 'invited'}]}]}],
            I4: ['internal submitted and external invited', {decisions: ['sendInternalReview', 'sendExternalReview'], reviewRounds: [{stage: 'internal', reviewers: [{username: C.u.bt, status: 'completed'}]}, {stage: 'external', reviewers: [{username: C.u.bt, status: 'invited'}]}]}],
        } : {}),
    };
    for (const [k, [label, spec]] of Object.entries(S)) {
        try { await submission(app, C, k, `${k} ${label}`, spec); } catch (e) { K.fact(`states.seed.${k}.FAILED`, flat(e.message, 400)); }
    }
    await submission(app, other, 'Z1', 'Z1 in another journal', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: C.u.rv, status: 'invited'}]}]});
    K.fact('states.seeded', {t: C.t, today: ymd(new Date()), now: new Date().toISOString(), dbNow: sql(app, 'select now()'), ids: Object.fromEntries(Object.entries(C.s).map(([k, s]) => [k, s.id]))});
    const id = (k) => C.s[k].id, RV = 'Rhea Reviewer';

    // the reviewer's list before the editor touches anything
    const readViews = async (user, name, ctx = C.t) => {
        await K.as(user, ctx);
        const o = {views: {}, where: {}};
        for (const v of Object.keys(VIEWS)) {
            await K.view(ctx, v);
            const s = await K.snap(`${name}-${v}`);
            const rows = await K.rows();
            o.views[v] = {heading: await K.head(), title: s.title, headers: await page.locator('main table thead th').allInnerTexts(), order: rows.map((r) => (r.title || r.id || '').split(' ')[0]), boxes: await page.locator('main table input').count(), menus: await page.locator('main table [aria-haspopup]').count(), foot: flat(s.text.main.split('\n').slice(-3).join(' '), 200)};
            for (const r of rows) { const k = (r.title || '').split(' ')[0]; if (/^[VDUIZ]\d/.test(k)) { const w = o.where[k] = o.where[k] || {title: r.title, in: []}; w.in.push(v); w.id = r.id; w.titleLinks = r.titleLinks; w.activity = r.activity; w.buttons = r.buttons; } }
        }
        o.menu = (await K.menu()).entries.map((e) => e.t);
        return o;
    };
    await K.step('states.before', () => readViews(C.u.rv, 'before'));

    // the editor's windows
    await K.as(C.u.se, C.t);
    await K.step('states.cancelV13', () => K.rowWindow(C.t, id('V13'), RV, 'Cancel Reviewer', 'Cancel Reviewer', 'cancel-window'));
    await K.step('states.cancelV14', () => K.rowWindow(C.t, id('V14'), RV, 'Cancel Reviewer'));
    await K.step('states.cancelV15', () => K.rowWindow(C.t, id('V15'), RV, 'Cancel Reviewer', 'Cancel Reviewer', 'cancel-declined-window'));
    await K.step('states.unassignV16', () => K.rowWindow(C.t, id('V16'), RV, 'Unassign Reviewer'));
    for (const k of ['V17', 'V18', 'V18b']) await K.step(`states.resend${k}`, () => K.rowWindow(C.t, id(k), RV, 'Resend Review Request', 'Resend Review Request', k === 'V17' ? 'resend-window' : null));
    await K.step('states.acceptV14', async () => {
        await K.wf(C.t, id('V14'));
        await page.getByRole('button', {name: 'Accept Submission', exact: true}).click();
        const record = page.getByRole('button', {name: 'Record Decision', exact: true}), next = page.getByRole('button', {name: 'Continue', exact: true});
        for (let i = 0; i < 6; i++) {
            await record.or(next).filter({visible: true}).first().waitFor();
            await page.waitForFunction(() => !document.querySelector('.composer__loadingTemplateMask'), null, {timeout: T});
            await idle(page); await sleep(800);
            if (await record.isVisible()) { await record.click(); break; }
            await next.click();
        }
        await page.getByRole('link', {name: 'View Submission'}).waitFor({timeout: T});
        return sql(app, `select stage_id, status from submissions where submission_id = ${id('V14')}`);
    });
    const plan = {D0: [day(-10), day(-1)], D1: [day(-10), day(0)], D3: [day(-10), day(0)], D2: [day(-10), day(1)], U0: [day(-1), day(14)], U1: [day(0), day(14)], U2: [day(0), day(0)], U3: [day(0), day(1)], V18: [day(-1), day(14)], V18b: [day(0), day(0)]};
    for (const [k, [a, b]] of Object.entries(plan)) await K.step(`states.dates.${k}`, () => K.dates(C.t, id(k), RV, a, b));
    // the editor reads, confirms and thanks
    const readReview = async (k) => {
        await K.wf(C.t, id(k));
        await K.row(RV).getByRole('button', {name: 'Read Review', exact: true}).click();
        await page.getByRole('button', {name: 'Confirm', exact: true}).filter({visible: true}).waitFor();
        await idle(page); await sleep(1000);
    };
    await K.step('states.openV6b', async () => { await readReview('V6b'); await page.getByRole('dialog').filter({has: page.locator('form#readReviewForm')}).getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1200); await K.wf(C.t, id('V6b')); return flat(await K.row(RV).innerText(), 200); });
    await K.step('states.thankV6', async () => {
        await readReview('V6');
        await page.getByRole('button', {name: 'Confirm', exact: true}).filter({visible: true}).click();
        await page.locator('form#readReviewForm').waitFor({state: 'hidden'}); await idle(page);
        await K.wf(C.t, id('V6'));
        const confirmed = flat(await K.row(RV).innerText(), 200);
        await K.row(RV).getByRole('button', {name: 'Thank Reviewer', exact: true}).click();
        const b = page.locator('form:visible').getByRole('button', {name: 'Thank Reviewer', exact: true}).last();
        await b.waitFor(); await idle(page); await sleep(1500);
        await b.click(); await b.waitFor({state: 'hidden'}); await idle(page);
        await K.wf(C.t, id('V6'));
        return {confirmed, thanked: flat(await K.row(RV).innerText(), 200), db: sql(app, `select considered, date_acknowledged is not null from review_assignments where submission_id = ${id('V6')}`)};
    });
    // the editors' "Reviews overdue" view (A18)
    await K.step('states.overdueView', async () => {
        const o = {};
        await K.go(C.t, '/dashboard/editorial'); await K.settled();
        await page.getByRole('navigation', {name: 'Site Navigation'}).locator('a').filter({hasText: 'Reviews overdue'}).first().click();
        await sleep(800); await K.settled();
        await K.snap('editor-reviews-overdue');
        o.heading = await K.head(); o.rows = (await K.rows()).map((r) => r.title);
        return o;
    });
    await K.step('states.editorRowD1', async () => { await K.wf(C.t, id('D1')); await K.snap('editor-row-D1'); return {text: flat(await K.row(RV).innerText()), buttons: await K.row(RV).getByRole('button').allInnerTexts()}; });

    // the reviewer's list after it, twice
    await K.step('states.after', () => readViews(C.u.rv, 'after'));
    await K.step('states.afterReload', async () => { await K.view(C.t, 'all'); const a = await K.rows(); await page.reload(); await K.settled(); const b = await K.rows(); return {same: JSON.stringify(a) === JSON.stringify(b), n: b.length}; });
    await K.step('states.other', () => readViews(C.u.rv, 'other', other.t));
    if (omp) { await K.step('states.internal', () => readViews(C.u.ir, 'internal')); await K.step('states.bothStages', () => readViews(C.u.bt, 'bothstages')); }

    // the row buttons
    const press = async (k, v, name) => {
        await K.view(C.t, v);
        const tr = page.locator('main table tbody tr').filter({hasText: new RegExp(`${k} `)}).first();
        const b = tr.getByRole('button');
        const label = flat(await b.innerText());
        await loc(page, `list row's "Actions" button "${label}"`, b);
        await b.click();
        await page.waitForURL(/reviewer\/submission/); await idle(page);
        return {label, ...(await K.wizard(name))};
    };
    await K.as(C.u.rv, C.t);
    for (const [k, v] of [['V1', 'action'], ['V2', 'action'], ['V4', 'completed'], ['V10', 'published'], ['V11', 'all'], ['V18', 'action'], ['U0', 'action'], ['D0', 'action'], ['U2', 'action'], ['V19', 'action'], ['V22', 'action']]) await K.step(`states.press.${k}`, () => press(k, v, `press-${k}`));
    // on the due day the review can still be submitted
    await K.step('states.submitD1', () => K.submit(C.t, id('D1'), 'A review submitted on its due day.'));
    await K.step('states.afterSubmit', async () => { await K.view(C.t, 'all'); await K.snap('after-submit-all'); return (await K.rows()).filter((r) => /^D1 /.test(r.title)); });
    fs.writeFileSync(outFile('k1-state.json'), JSON.stringify({...C, day: ymd(new Date())}));
    await K.out();
}

// ================================================================== controls
async function controls(app, K, page) {
    const ojs = app.name === 'ojs';
    const C = await context(app, 'b', PEOPLE, {categories: [{path: 'sci', title: 'Science', children: [{path: 'phy', title: 'Physics'}]}, {path: 'art', title: 'Arts'}],
        ...(ojs ? {sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'REV', title: 'Reviews'}], issues: [{volume: 3, number: 2, year: 2025, published: true}]} : {series: [{path: 'mono', title: 'Monographs'}]})});
    const inv = (status = 'invited') => ({decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: C.u.rv, status}]}]});
    await submission(app, C, 'N1', 'N1 Aardvark burrows', {...inv(), ...(ojs ? {section: 'ART'} : {})});
    await submission(app, C, 'N2', 'N2 Zebra stripes', {...inv('accepted'), ...(ojs ? {section: 'REV'} : {})});
    await submission(app, C, 'N3', 'N3 Marmot calls', {...inv(), categories: ['art'], ...(ojs ? {section: 'ART'} : {})});
    await submission(app, C, 'N4', 'N4 Heron flight', {...inv('accepted'), categories: ['phy'], ...(ojs ? {section: 'ART'} : {})});
    // one section, no issues, no categories; 30 requests, then 31
    const P = await context(app, 'p', PEOPLE);
    for (let i = 1; i <= 30; i++) await submission(app, P, `P${i}`, `P${i} pager`, {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: P.u.rv, status: i % 2 ? 'invited' : 'accepted'}]}]});
    // more than seven categories
    const M = await context(app, 'm', PEOPLE, {categories: 'abcdefgh'.split('').map((x) => ({path: `cat${x}`, title: `Subject ${x.toUpperCase()}`}))});
    await submission(app, M, 'M1', 'M1 many categories', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: M.u.rv, status: 'invited'}]}]});
    K.fact('controls.seeded', {b: C.t, p: P.t, m: M.t});

    const box = () => page.locator('main').getByRole('searchbox').first();
    const list = async () => ({heading: await K.head(), rows: (await K.rows()).map((r) => `${r.id}: ${r.title}`), url: strip(page.url()), above: await K.above()});
    await K.as(C.u.rv, C.t);
    // ---- search
    await K.step('controls.search', async () => {
        const o = {};
        await K.view(C.t, 'all'); await K.snap('search-0'); o.none = await list();
        o.placeholder = await box().getAttribute('placeholder');
        await loc(page, 'list search box', box());
        for (const [k, phrase] of [['title', 'Zebra'], ['nomatch', 'xylophonic'], ['number', String(C.s.N3.id)], ['author', 'Quillfeather']]) {
            await box().fill(''); await box().pressSequentially(phrase, {delay: 30}); await sleep(900); await K.settled();
            o[k] = {typed: {box: await box().inputValue(), ...(await list())}};
            await box().press('Enter'); await sleep(900); await K.settled();
            await K.snap(`search-${k}`);
            o[k].enter = {box: await box().inputValue(), ...(await list())};
        }
        await page.reload(); await K.settled(); o.reload = {box: await box().inputValue(), rows: (await K.rows()).length};
        const x = page.locator('main').getByRole('button', {name: /Clear search phrase/i});
        await loc(page, 'the X of the search box', x);
        o.x = await x.count(); await x.click(); await sleep(900); await K.settled(); await K.snap('search-cleared');
        o.cleared = {box: await box().inputValue(), x: await x.count(), ...(await list())};
        await box().pressSequentially('Zebra', {delay: 30}); await sleep(900); await K.settled();
        await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('treeitem', {name: 'Completed', exact: true}).getByRole('link').click(); await sleep(900); await K.settled();
        o.otherView = {box: await box().inputValue(), ...(await list())};
        return o;
    });
    // ---- sort
    const sortDrive = async () => {
        const o = []; const b = page.locator('main table thead').getByRole('button').first();
        o.push({at: 'before', ids: (await K.rows()).map((r) => r.id)});
        for (let i = 0; i < 3; i++) { await b.click(); await sleep(900); await K.settled(); o.push({press: i + 1, aria: await page.locator('main table thead th').first().getAttribute('aria-sort'), url: strip(page.url()).split('?')[1], ids: (await K.rows()).map((r) => r.id)}); }
        return o;
    };
    await K.step('controls.sort', async () => { await K.view(C.t, 'all'); const o = await sortDrive(); await K.snap('sorted'); return o; });
    // ---- filters
    const dlg = () => page.getByRole('dialog').filter({hasText: 'Apply Filters'}).last();
    const openF = async () => { await page.locator('main').getByRole('button', {name: 'Filters', exact: true}).click(); await dlg().getByRole('button', {name: 'Apply Filters', exact: true}).waitFor(); await idle(page); };
    const apply = async () => { await dlg().getByRole('button', {name: 'Apply Filters', exact: true}).click(); await dlg().waitFor({state: 'hidden'}); await sleep(900); await K.settled(); };
    const tick = (n) => dlg().getByRole('checkbox', {name: n, exact: true});
    const groups = async () => (await dlg().innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    const first = ojs ? 'Reviews' : 'Arts';
    await K.step('controls.filters', async () => {
        const o = {};
        await K.view(C.t, 'all'); o.none = await list();
        await openF(); await K.snap('filters-window'); o.window = await groups();
        await loc(page, 'Filters window: a tick box', tick(first));
        // left with a tick and not applied
        await tick(first).check(); const d0 = K.dialogs.length;
        await dlg().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1200); await K.settled();
        o.left = {asked: K.dialogs.slice(d0), open: await dlg().isVisible().catch(() => false), ...(await list())};
        await openF(); o.leftReopened = await tick(first).isChecked();
        await tick(first).check(); await apply(); await K.snap('filters-one'); o.one = await list();
        await page.reload(); await K.settled(); await K.snap('filters-one-reload'); o.oneReload = await list();
        const x = page.locator('main').getByRole('button', {name: /^Clear filter: /});
        await loc(page, 'the X of an applied filter', x.first());
        o.xNames = await x.evaluateAll((e) => e.map((b) => b.textContent.trim()));
        await x.first().click(); await sleep(900); await K.settled(); await K.snap('filters-x'); o.afterX = await list();
        await page.reload(); await K.settled(); o.afterXReload = await list();
        // several at once
        await openF(); if (ojs) await tick('Reviews').check(); await tick('Arts').check();
        const slider = dlg().getByRole('slider').first(); await slider.focus(); for (let i = 0; i < 3; i++) await slider.press('ArrowRight');
        if (ojs) { const c = dlg().getByRole('combobox').first(); await c.click(); await c.pressSequentially('Vol. 3', {delay: 60}); await sleep(1500); o.issueOffered = await page.getByRole('option').allInnerTexts(); if (o.issueOffered.length) await page.getByRole('option').first().click(); await sleep(400); }
        await K.snap('filters-window-several'); await apply(); await K.snap('filters-several'); o.several = await list();
        await page.reload(); await K.settled(); o.severalReload = await list();
        const clear = page.locator('main').getByRole('button', {name: 'Clear Filters', exact: true});
        o.clear = await clear.count(); await clear.click(); await sleep(900); await K.settled(); await K.snap('filters-cleared'); o.cleared = await list();
        // the window's own "Clear Filters", and a view changed under a filter
        await openF(); await tick('Physics').or(tick('Science > Physics')).first().check(); await apply(); o.sub = await list();
        await openF(); await dlg().getByRole('button', {name: 'Clear Filters', exact: true}).click(); await sleep(700); o.windowClear = {open: await dlg().isVisible(), ticked: await dlg().getByRole('checkbox', {checked: true}).count(), above: await K.above().catch(() => null)};
        await apply(); o.windowCleared = await list();
        await openF(); await tick('Arts').check(); await apply();
        await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('treeitem', {name: 'Action Required by me', exact: true}).getByRole('link').click(); await sleep(900); await K.settled(); o.otherView = await list();
        return o;
    });
    // ---- the editors' dashboard beside it
    const seen = async () => ({heading: await K.head(), rows: (await K.rows()).map((r) => `${r.id}: ${r.title}`), above: await K.above()});
    await K.step('controls.editor', async () => {
        const o = {};
        await K.as(C.u.se, C.t); await K.go(C.t, '/dashboard/editorial?currentViewId=assigned-to-me'); await K.settled(); o.none = await seen();
        for (const p of ['Zebra', 'Quillfeather', 'xylophonic']) { await box().fill(''); await box().pressSequentially(p, {delay: 30}); await box().press('Enter'); await sleep(1000); await K.settled(); o[p] = await seen(); }
        await K.snap('editor-search'); await box().fill(''); await box().press('Enter'); await K.go(C.t, '/dashboard/editorial?currentViewId=assigned-to-me'); await K.settled();
        o.sort = await sortDrive();
        await openF(); await tick(first).check(); await apply(); await K.snap('editor-filter'); o.filter = await seen();
        return o;
    });
    // ---- the pager, and the plain window
    await K.step('controls.pager', async () => {
        const o = {};
        await K.as(P.u.rv, P.t);
        const foot = async () => ({rows: (await K.rows()).map((r) => r.id).join(','), n: (await K.rows()).length, showing: flat((await page.locator('main').innerText()).match(/Showing[^\n]*/)?.[0]), pager: await page.locator('main nav button').evaluateAll((e) => e.map((b) => `${b.innerText.trim()}${b.disabled ? ' (off)' : ''}`)), url: strip(page.url()).split('?')[1]});
        await K.view(P.t, 'all'); await K.snap('pager-30'); o.thirty = await foot();
        await openF(); await K.snap('filters-window-plain'); o.window = await groups(); await dlg().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900);
        await submission(app, P, 'P31', 'P31 pager', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: P.u.rv, status: 'invited'}]}]});
        await K.view(P.t, 'all'); await K.snap('pager-31'); o.page1 = await foot();
        await loc(page, 'pager: page 2', page.locator('main').getByRole('button', {name: 'Go to Page 2'}));
        await page.locator('main').getByRole('button', {name: 'Go to Page 2'}).click(); await sleep(900); await K.settled(); await K.snap('pager-31-page2'); o.page2 = await foot();
        await page.reload(); await K.settled(); o.page2Reload = await foot();
        o.sort = (await sortDrive()).map((x) => ({...x, ids: x.ids.join(',')}));
        await K.as(P.u.se, P.t); await K.go(P.t, '/dashboard/editorial?currentViewId=assigned-to-me'); await K.settled(); o.editor1 = await foot();
        await page.locator('main').getByRole('button', {name: 'Go to Page 2'}).click(); await sleep(900); await K.settled(); await K.snap('editor-pager-page2'); o.editor2 = await foot();
        return o;
    });
    await K.step('controls.manyCategories', async () => {
        const o = {};
        await K.as(M.u.rv, M.t); await K.view(M.t, 'all'); await openF(); await K.snap('filters-window-many'); o.window = await groups();
        const c = dlg().getByRole('combobox', {name: /Categories/}).first(); await c.click(); await c.pressSequentially('Subject C', {delay: 50}); await sleep(900); o.offered = await page.getByRole('option').allInnerTexts();
        await page.getByRole('option').first().click(); await sleep(400); await apply(); await K.snap('filters-many-applied'); o.applied = await list();
        return o;
    });
    await K.out();
}

// ==================================================================== people
async function people(app, K, page) {
    const ops = app.name === 'ops', omp = app.name === 'omp', ojs = app.name === 'ojs';
    const DENIED = async (name) => { const s = await K.snap(name); return {url: strip(s.url), title: s.title, text: flat(s.text.main, 160)}; };
    // the roster on the seeded context (read only)
    const roster = ops ? ['admin', 'manager.maya', 'sectioneditor.ana', 'assistant.rita', 'author.alex', 'reader.rosa']
        : ['admin', 'manager.maya', 'editor.diana', 'sectioneditor.ana', 'copyeditor.carla', 'layouteditor.leo', 'proofreader.pia', 'assistant.rita', 'author.alex', 'reader.rosa', 'reviewer.julia', 'reviewer.amara'];
    for (const u of roster) await K.step(`people.roster.${u}`, async () => {
        const o = {};
        await K.as(u, app.contextPath); o.landing = strip(page.url());
        if (u !== 'reader.rosa') { await K.go(app.contextPath, u.startsWith('author') ? '/dashboard/mySubmissions' : u.startsWith('reviewer') ? '/dashboard/reviewAssignments' : '/dashboard/editorial'); o.menu = (await K.menu()).entries.map((e) => e.t); o.group = o.menu.some((t) => t.includes('My Assignments as Reviewer')); }
        await K.go(app.contextPath, '/dashboard/reviewAssignments'); o.list = await DENIED(`roster-${u}-list`);
        if (ops) { await K.go(app.contextPath, '/reviewer/submission/1'); o.wizard = await DENIED(`roster-${u}-wizard`); }
        return o;
    });
    if (ops) { await K.out(); return; }
    // the seeded journal's "Filters" window
    await K.step('people.seededFilters', async () => { await K.as('reviewer.julia', app.contextPath); await K.view(app.contextPath, 'all'); await page.locator('main').getByRole('button', {name: 'Filters', exact: true}).click(); await page.getByRole('button', {name: 'Apply Filters', exact: true}).waitFor(); await idle(page); const s = await K.snap('seeded-filters-window'); return s.text.dialog.split('\n').map((x) => x.trim()).filter(Boolean); });

    const C = await context(app, 'c', {...PEOPLE, ed: ['Edda', 'Editor', 'editor'], cp: ['Cora', 'Copyeditor', 'copyeditor'], fu: ['Fay', 'Funding', 'funding'], eb: ['Ebbe', 'Board', 'editorialBoardMember'], rd: ['Rosa', 'Reader', 'reader'],
        ra: ['Rolf', 'Both', 'externalReviewer', 'author'], rr: ['Rita', 'Readerly', 'externalReviewer', 'reader'], rs: ['Rune', 'Editorial', 'externalReviewer', 'sectionEditor'], xr: ['Xenia', 'Custom', 'guestrev'],
        ...(ojs ? {sm: ['Suri', 'Subscription', 'subscriptionManager']} : {ir: ['Ines', 'Internal', 'internalReviewer']})},
    {customRoles: [{key: 'guestrev', level: 'reviewer', name: 'Guest Reviewer', abbrev: 'GR'}], existing: [{username: 'admin', roles: ['externalReviewer']}],
        review: {reviewerAccessKeysEnabled: true, reviewGuidelines: 'The outside guidelines of K1.', ...(omp ? {internalReviewGuidelines: 'The inside guidelines of K1.'} : {})}});
    const one = (u, status = 'invited') => ({decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: u, status}]}]});
    await submission(app, C, 'W1', 'W1 asked', one(C.u.rv));
    for (const k of ['ra', 'rr', 'rs', 'xr']) await submission(app, C, `W${k}`, `W${k} asked`, one(C.u[k]));
    await submission(app, C, 'E1', 'E1 to be asked by email', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}]});
    await submission(app, C, 'H1', 'H1 two rounds', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: C.u.rv, status: 'completed'}]}, {reviewers: [{username: C.u.rv, status: 'accepted'}]}]});
    await submission(app, C, 'G1', 'G1 external', one(C.u.rv, 'accepted'));
    if (omp) await submission(app, C, 'G2', 'G2 internal', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: [{username: C.u.ir, status: 'accepted'}]}]});
    K.fact('people.seeded', {t: C.t, ids: Object.fromEntries(Object.entries(C.s).map(([k, s]) => [k, s.id]))});

    for (const k of Object.keys(C.u).filter((x) => x !== 'r2')) await K.step(`people.role.${k}`, async () => {
        const o = {};
        await K.as(C.u[k], C.t); const s = await K.snap(`role-${k}-landing`); o.landing = {url: strip(s.url), title: s.title, heading: await K.head()}; o.menu = await K.menu();
        await K.go(C.t, '/dashboard/reviewAssignments'); o.list = await DENIED(`role-${k}-list`); if (/reviewAssignments/.test(o.list.url)) { o.listMenu = await K.menu(); }
        await K.go(C.t, `/reviewer/submission/${C.s.W1.id}`); o.wizard = await DENIED(`role-${k}-wizard`);
        return o;
    });
    await K.step('people.adminWithRole', async () => { await K.as('admin', C.t); await K.go(C.t, '/dashboard/reviewAssignments'); const o = {list: await DENIED('admin-role-list'), menu: (await K.menu()).entries.map((e) => e.t).filter((t) => /Reviewer|by me/.test(t))}; await K.go(C.t, `/reviewer/submission/${C.s.W1.id}`); o.wizard = await DENIED('admin-role-wizard'); return o; });
    await K.step('people.signedOut', async () => { await K.out(); await K.go(C.t, '/dashboard/reviewAssignments'); return DENIED('signed-out-list'); });
    // each view chosen in the side menu, and the header's "Dashboard"
    await K.step('people.views', async () => {
        const o = {};
        await K.as(C.u.rv, C.t); await K.go(C.t, '/dashboard/reviewAssignments'); await K.settled();
        for (const [, name] of Object.values(VIEWS)) { const a = page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('treeitem', {name, exact: true}).getByRole('link'); const entry = flat(await a.innerText()); await a.click(); await sleep(700); await K.settled(); o[name] = {entry, heading: await K.head(), title: await page.title()}; }
        return o;
    });
    for (const k of ['rv', 'ra', 'rr', 'rs', 'se', 'rd']) await K.step(`people.dashboardLink.${k}`, async () => {
        await K.as(C.u[k], C.t); await page.goto(K.url(C.t, '/index')); await page.locator('[data-toggle="dropdown"]').first().waitFor({state: 'attached'});
        await page.locator('#navigationUserWrapper [data-toggle="dropdown"], .pkp_navigation_user [data-toggle="dropdown"]').first().hover(); await sleep(400);
        const a = page.locator('.pkp_navigation_user a').filter({hasText: /^\s*Dashboard/}).first();
        await K.snap(`home-${k}`); const o = {text: flat(await a.innerText()), seen: await a.isVisible()};
        await loc(page, 'reader-side header "Dashboard"', a);
        if (!o.seen) { await page.locator('.pkp_navigation_user [data-toggle="dropdown"]').first().focus(); await page.keyboard.press('ArrowDown'); await sleep(400); o.seen = await a.isVisible(); }
        await a.click({timeout: 8000}); await idle(page); o.lands = strip(page.url()); o.heading = await K.head(); return o;
    });
    // the request email
    await K.step('people.email', async () => {
        const o = {}, since = new Date();
        const {addReviewer} = require(path.join(app.suiteDir, 'pages', 'ReviewStagePages.js'));
        await K.as(C.u.se, C.t); await K.wf(C.t, C.s.E1.id);
        await addReviewer(page, 'Otto Secondly');
        await K.wf(C.t, C.s.E1.id); o.row = flat(await K.row('Otto Secondly').innerText(), 200);
        const m = await app.mail.find({to: `${C.u.r2}@mail.test`, since}); const full = await app.mail.fullMessage(m.ID);
        o.subject = m.Subject; const text = String(full.Text || full.HTML || m.Snippet); o.text = flat(text, 900);
        const link = (String(full.HTML || '') + text).match(/https?:\/\/[^\s"'<>)]*(?:invitation\/accept|reviewer\/submission)[^\s"'<>)]*/); o.link = link && strip(link[0]).replace(/key=[^&]*/, 'key=…');
        await K.out(); if (link) { await page.goto(app.url(strip(link[0]).replace(/&amp;/g, '&'))); await idle(page); o.opened = await K.wizard('email-link-opened'); o.menu = (await K.menu()).entries.map((e) => e.t); await K.go(C.t, '/dashboard/reviewAssignments'); await K.settled(); o.list = await K.rows(); }
        await K.out(); return o;
    });
    // an earlier round, and the wizard's steps on each stage
    await K.step('people.previous', async () => { await K.as(C.u.rv, C.t); await K.go(C.t, `/reviewer/submission/${C.s.H1.id}`); return K.wizard('two-rounds-wizard'); });
    for (const [k, u] of [['G1', 'rv'], ...(omp ? [['G2', 'ir']] : [])]) await K.step(`people.guidelines.${k}`, async () => {
        await K.as(C.u[u], C.t); await K.go(C.t, `/reviewer/submission/${C.s[k].id}`); const w = await K.wizard(`guidelines-${k}`); const s = await K.toStep3(`guidelines-${k}`);
        const o = {tabs: w.tabs, step2: flat(s.step2, 500), step3: flat(s.step3, 1200), recommendationWord: /Recommendation/.test(s.step3), recommendationList: await page.locator('select[name="recommendation"]').count()};
        const g = page.getByRole('link', {name: /Guidelines/}).or(page.getByRole('button', {name: /Guidelines/})).filter({visible: true}).last();
        if (await g.count()) { await g.click(); await idle(page); await sleep(800); o.window = flat((await K.snap(`guidelines-${k}-window`)).text.dialog, 300); }
        return o;
    });
    // another date format
    await K.step('people.dateFormat', async () => {
        await K.as(C.u.mg, C.t); await K.go(C.t, '/management/settings/website#setup'); await page.locator('#setup-button').click(); await idle(page);
        await page.locator('#setup').getByRole('tab', {name: /Date/}).first().click(); await idle(page);
        const f = page.locator('form').filter({has: page.locator('input[name^="dateFormatShort"]')}).last();
        await f.locator('input[name^="dateFormatShort"][value="d.m.Y"]').first().check(); await K.snap('date-format-settings');
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET'); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {saved: (await w).status()};
        await K.as(C.u.rv, C.t); await K.view(C.t, 'all'); await K.snap('date-format-list'); o.rows = (await K.rows()).map((r) => `${r.title} | ${r.activity}`); return o;
    });
    await K.out();
}

// ===================================================================== extra
async function extra(app, K, page) {
    const ojs = app.name === 'ojs';
    const NEXT = 'Vol. 4 No. 1 (2027)', BACK = 'Vol. 3 No. 2 (2025)';
    const C = await context(app, 'x', PEOPLE, ojs ? {issues: [{volume: 3, number: 2, year: 2025, published: true}, {volume: 4, number: 1, year: 2027, published: false}]} : {});
    const on = (status) => ({decisions: ['sendExternalReview', 'accept', 'sendToProduction'], reviewRounds: [{reviewers: [{username: C.u.rv, status}]}]});
    for (const [k, title, st] of [['X1', 'X1 submitted, scheduled', 'completed'], ['X2', 'X2 accepted, scheduled', 'accepted'], ['X3', 'X3 submitted, published', 'completed'], ['X4', 'X4 accepted, published', 'accepted']]) await submission(app, C, k, title, on(st));
    await K.as(C.u.mg, C.t);
    for (const k of ['X1', 'X2', 'X3', 'X4']) await K.step(`extra.publish.${k}`, async () => {
        const later = k === 'X1' || k === 'X2';
        if (ojs) {
            const {PublishScreen} = require(path.join(app.suiteDir, 'pages/PublishSchedulePages.js'));
            const sc = new PublishScreen(page, C.t); await sc.gotoEditorial(C.s[k].id); await sc.selectPage('Title & Abstract');
            await sc.pressPublishAndPickIssue(later ? NEXT : BACK); await sc.confirmPublishing(later ? 'Schedule For Publication' : 'Publish');
        } else {
            const P = require(path.join(app.suiteDir, 'pages/PublicationPages.js'));
            await K.go(C.t, `/dashboard/editorial?workflowSubmissionId=${C.s[k].id}`); await page.getByRole('heading', {name: /^Workflow:/}).waitFor();
            await P.saveCatalogEntryDatePublished(page, ymd(day(later ? 60 : -1)));
            await (later ? P.scheduleShownVersion : P.publishShownVersion)(page);
        }
        await idle(page); await K.snap(`extra-${k}-workflow`);
        return sql(app, `select stage_id, status from submissions where submission_id = ${C.s[k].id}`);
    });
    await K.step('extra.views', async () => {
        const o = {}; await K.as(C.u.rv, C.t);
        for (const v of Object.keys(VIEWS)) { await K.view(C.t, v); await K.snap(`extra-${v}`); o[v] = {heading: await K.head(), rows: (await K.rows()).map((r) => `${r.title} | ${r.activity} | ${r.action}`)}; }
        return o;
    });
    if (ojs) await K.step('extra.issueFilter', async () => {
        const o = {}, dlg = page.getByRole('dialog').filter({hasText: 'Apply Filters'}).last();
        await K.view(C.t, 'all'); o.before = (await K.rows()).map((r) => r.title);
        await page.locator('main').getByRole('button', {name: 'Filters', exact: true}).click(); await dlg.getByRole('button', {name: 'Apply Filters', exact: true}).waitFor(); await idle(page);
        const c = dlg.getByRole('combobox').first(); await c.click(); await c.pressSequentially('Vol. 3', {delay: 60}); await sleep(1500);
        o.offered = await page.getByRole('option').allInnerTexts(); await page.getByRole('option').first().click(); await sleep(400);
        await dlg.getByRole('button', {name: 'Apply Filters', exact: true}).click(); await dlg.waitFor({state: 'hidden'}); await sleep(900); await K.settled(); await K.snap('extra-issue-filter');
        o.above = await K.above(); o.rows = (await K.rows()).map((r) => r.title); o.url = strip(page.url()).split('?')[1]; return o;
    });
    await K.out();
}

// ======================================================================== tz
async function tz(app) {
    const st = JSON.parse(fs.readFileSync(outFile('k1-state.json')));
    const zone = new Date().getUTCHours() < 10 ? 'Pacific/Honolulu' : 'Pacific/Auckland';
    const own = await ownServer(app, {config: [['general', 'time_zone', `"${zone}"`]]});
    try {
        // on a western zone the fleet's role start dates are still to come and every role is refused: put them back on the copy
        sql(own.app, "UPDATE user_user_groups SET date_start = date_start - interval '2 days'");
        const {page, close} = await launch(own.app);
        try {
            const K = kit(own.app, page);
            await K.step('tz.rows', async () => {
                await K.as(st.u.rv, st.t); await K.view(st.t, 'all'); await K.snap('tz-all');
                const at = (z) => new Intl.DateTimeFormat('en-CA', {timeZone: z}).format(new Date());
                return {zone, seededOn: st.day, utcDay: at('UTC'), zoneDay: at(zone), rows: (await K.rows()).filter((r) => /^[DU]\d/.test(r.title)).map((r) => [r.title, r.activity, r.action])};
            });
        } finally { await close(); }
    } finally { await own.close(); }
}

forEachApp(async (app) => {
    const mine = app.name === 'ops' ? PARTS.filter((p) => p === 'people') : PARTS;
    for (const part of mine) {
        if (part === 'tz') { await tz(app); continue; }
        const {page, close} = await launch(app);
        const K = kit(app, page);
        try { await K.step(`part.${part}`, async () => { await {states, controls, people, extra}[part](app, K, page); return 'done'; }); } finally { await close(); }
    }
});
