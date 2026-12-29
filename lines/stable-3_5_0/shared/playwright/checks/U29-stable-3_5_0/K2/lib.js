// U29 "Review setup & review forms" on stable-3_5_0, claim check K2: helpers of k2.js (the entry script, which says how
// to run it). Two helper sets of U27-stable-3_5_0 side by side: ../K1/lib.js (on U27's K3/lib.js: the "Setup" form, "Add
// Reviewer", "Edit", "Send Reminder", mails) and U27's K4/lib.js (`R`: the review window, "Confirm", "Thank Reviewer",
// the reviewer's wizard). Here: a scratch context, "Setup" set on screen, the round status box, a mailed link opened
// signed out, the submission wizard's steps, the daily task on a server of the script's own. Nothing here asserts.
const makeK1 = require('../K1/lib');
const makeR = require('../../U27-stable-3_5_0/K4/lib');

module.exports = (app) => {
    const K = makeK1(app); const R = makeR(app);
    const {T, flat, sleep, idle, kit, snap, fact, isOMP, LINE, linkIn, mask, actor, SLIDERS} = K;
    const part = (n, f) => K.part(n, async () => { R.state.part = n; await f(); });

    async function context(prefix, people, extra = {}) {
        const J = kit.tag(`u29vk2${prefix}`); const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles]]) => { u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`; return {username: u[k], givenName: g, familyName: f, roles}; });
        const {context: cx, admin, ...rest} = extra; if (admin) users.push({username: 'admin', roles: admin});
        const r = await app.api.createContext({tag: J, context: {name: `K2 ${prefix} ${J}`, acronym: 'KT', contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users, ...rest});
        fact(`context-${prefix}`, {J, id: r.contextId}); return {J, id: r.contextId, u: {...u, admin: 'admin'}, name};
    }

    // ---- "Setup" ------------------------------------------------------------------
    const BOX = {restrict: 'restrictReviewerFileAccess', key: 'reviewerAccessKeysEnabled', suggest: 'reviewerSuggestionEnabled'};
    /** "Setup" opened by the tabs, the named fields changed, "Save", then the form read again after a reload. */
    async function set(a, ctx, v, label) {
        await K.openSetup(a, ctx); const o = {before: await K.formValues(a)};
        if (v.mode) await K.mode(a, v.mode).check();
        for (const k of ['response', 'completion', 'minimum']) if (v[k] !== undefined) await K.num(a, k).fill(String(v[k]));
        for (const [k, n] of Object.entries(BOX)) if (v[k] !== undefined) await K.setup(a).locator(`input[name="${n}"]`).setChecked(v[k]);
        for (const [i, d] of Object.entries(v.sliders || {})) { await K.handle(a, i).focus(); await a.page.keyboard.press('Home'); for (let n = 0; n < d; n++) await a.page.keyboard.press('ArrowRight'); }
        const s = await K.save(a, {ms: 2500}); o.saved = {http: s.http, notices: s.notices, dialogs: s.dialogs};
        await K.reopenSetup(a); o.after = await K.formValues(a); o.snap = (await snap(a, label)).name; return o;
    }

    // ---- the round status box -------------------------------------------------------
    /** Heading and every line of the box, in order. */
    const box = (a) => a.page.evaluate(() => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0;
        const h = [...document.querySelectorAll('h3')].filter((x) => vis(x) && /Status$/.test(f(x.innerText)))[0]; if (!h) return null;
        return [f(h.innerText), ...[...h.parentElement.querySelectorAll('p, li')].filter(vis).map((p) => f(p.innerText))];
    });
    /** The box and the rows' states as they stand; `s` given: read again after the workflow is opened anew. */
    async function state(a, s, label, round) {
        const o = {}; const rowsNow = async () => (await a.page.locator('[data-cy="reviewer-manager"] tbody tr').evaluateAll((e) => e.map((r) => [...r.querySelectorAll('td, th')].slice(0, 2).map((c) => c.innerText.replace(/\s+/g, ' ').trim()).join(' | '))));
        if (label && !label.startsWith('!')) { await idle(a.page); await sleep(600); o.now = await box(a); }
        await K.openWf(a, s, round); await a.page.locator('h3').filter({hasText: /Status$/}).first().waitFor({timeout: 15000}).catch(() => {});
        o.reloaded = await box(a); o.rows = await rowsNow(); if (label) o.snap = (await snap(a, label.replace('!', ''))).name; return o;
    }

    // ---- "Add Reviewer" as this chunk reads it -----------------------------------------
    const plus = (ymd) => (ymd ? Math.round((Date.parse(ymd) - Date.parse(K.day(0))) / 864e5) : ymd);
    /** The window opened, a reviewer picked, its type and dates read; left by "Cancel" unless `keep`. */
    async function preset(a, s, who, label, {keep = false, round} = {}) {
        await K.openWf(a, s, round); await K.openAdd(a); await K.pick(a, who); const f = await K.form(a);
        const o = {type: f.types.find((x) => x[0] === '*'), types: f.types.length, response: f.dates.responseDueDate.box, review: f.dates.reviewDueDate.box, days: [plus(f.dates.responseDueDate.box), plus(f.dates.reviewDueDate.box)], publicBox: /public/i.test(f.lines.join(' ')), snap: (await snap(a, label)).name};
        if (!keep) { const l = await K.leave(a, 'cancel', 'accept', `${label}-left`); o.left = {asked: l.asked.map((d) => d.message), stillOpen: l.stillOpen}; }
        return o;
    }
    const TYPE = {anon: 'Anonymous Reviewer/Anonymous Author', disclosed: 'Anonymous Reviewer/Disclosed Author', open: 'Open'};
    const chooseType = (a, label) => K.win(a).getByRole('radio', {name: label, exact: true}).check();
    /** The window's other two ways to a request, read or filled in and left open. */
    async function other(a, s, mode, fill) {
        await K.openWf(a, s); await K.openAdd(a); const id = mode === 'create' ? 'createReviewerForm' : 'enrollExistingReviewerForm';
        await K.win(a).locator('a:visible').filter({hasText: mode === 'create' ? /Create New Reviewer/ : /Enroll Existing User/}).first().click();
        await a.page.locator(`form#${id}`).last().waitFor({timeout: T}); await K.letterReady(a); await idle(a.page); await sleep(900);
        if (fill) await fill(a.page.locator(`form#${id}`).last()); const f = await K.form(a);
        return {type: f.types.find((x) => x[0] === '*'), days: [plus(f.dates.responseDueDate.box), plus(f.dates.reviewDueDate.box)]};
    }
    /** "Edit" of a row: its type and dates, left by "Cancel". */
    async function edit(a, s, who, label) { await K.openWf(a, s); const row = await K.rowText(a, who); await K.open(a, who, 'edit'); const r = await K.read(a, 'edit'); const o = {row, type: r.types.find((x) => x[0] === '*'), days: [plus(r.dates.responseDueDate.box), plus(r.dates.reviewDueDate.box)], snap: (await snap(a, label)).name}; await K.leave3(a, 'edit', 'cancel', null, `${label}-left`); return o; }

    // ---- the reviewer --------------------------------------------------------------------
    /** What the wizard's open step shows: the type, the due dates, the files with their links. */
    async function step(v, label) {
        await idle(v.page); await sleep(900); const s = await snap(v, label);
        const o = await v.page.evaluate(() => {
            const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0; const m = document.querySelector('main') || document.body; const t = m.innerText;
            return {tab: f((document.querySelector('[role=tab][aria-selected=true]') || {}).innerText), type: (t.match(/Review Type\s+([^\n]+)/) || [])[1], filesHeading: /Review Files/.test(t), files: [...m.querySelectorAll('[id^="reviewFiles"] tr.gridRow, [id*="reviewfiles" i] tr.gridRow')].filter(vis).map((r) => f(r.innerText)), links: [...m.querySelectorAll('a')].filter((e) => vis(e) && /\.(pdf|txt|docx?)/i.test(e.innerText)).map((e) => f(e.innerText)),
                dates: [...m.querySelectorAll('input[type=text]')].filter(vis).map((i) => `${i.id.replace(/-\w+$/, '')}=${i.value}`)};
        });
        o.snap = s.name; return o;
    }
    /** An address opened by someone signed out, in a browser of their own. */
    async function land(link, label, base = app) {
        const v = await actor(null); const to = link.replace(/^https?:\/\/[^/]+/, base.baseURL); const r = await v.page.goto(to).catch((e) => ({status: () => flat(e.message, 160)})); await idle(v.page).catch(() => {}); await sleep(500); const s = await snap(v, label);
        const o = {status: r && r.status(), url: mask(v.page.url()), title: s.s.title, step: flat(await v.page.locator('[role=tab][aria-selected=true]').first().innerText({timeout: 1500}).catch(() => null)), text: flat(s.s.text && (s.s.text.main || s.s.text.header), 200), snap: s.name}; await v.close(); return o;
    }
    const hrefs = (m) => [...new Set((((m || {}).html || '').match(/href=(["'])[^"']*\1/g) || []).map((x) => mask(x.slice(6, -1).replace(/&amp;/g, '&'))))];
    const reviewLink = (m) => (m ? linkIn(m.html, /invitation\/accept|reviewer\/submission|reviewer\/\?/i) || linkIn(m.html, /submission/i) : null);
    /** A message in short: subject, sender, whether its link carries a key. */
    const letter = (m) => (m ? {subject: m.subject, from: m.from && `${m.from.Name} <${m.from.Address}>`, keyed: /invitation\/accept\?.*key=/.test(m.html), links: hrefs(m), text: flat(m.text, 420)} : null);

    // ---- the submission wizard ---------------------------------------------------------------
    const h1 = (a) => a.page.locator('main h1').first().innerText().then((x) => flat(x, 90).replace(/ ?Save for Later$/, '')).catch(() => null);
    /** The draft's wizard: where it opens and its steps in order. */
    async function wizard(a, ctx, id, label) {
        await a.page.goto(`/index.php/${ctx}/submission?id=${id}`); await idle(a.page); await a.page.locator('.pkpSteps').first().waitFor({timeout: T}).catch(() => {}); await sleep(700);
        const steps = await a.page.locator('.pkpSteps .pkpStep, .pkpSteps li').evaluateAll((e) => [...new Set(e.map((x) => x.textContent.replace(/\s+/g, ' ').trim()))]); return {h1: await h1(a), steps, snap: (await snap(a, label)).name};
    }
    /** "Continue" pressed until the step's heading shows; every heading met. */
    async function walkTo(a, name) {
        const met = [await h1(a)];
        for (let i = 0; i < 7 && !new RegExp(`: ${name}$`).test(met[met.length - 1] || ''); i++) { const was = met[met.length - 1]; await a.page.getByRole('button', {name: 'Continue', exact: true}).filter({visible: true}).first().click(); for (let k = 0; k < 40 && (await h1(a)) === was; k++) await sleep(150); await idle(a.page); met.push(await h1(a)); }
        return met;
    }

    // ---- the daily task, on a server of the script's own -----------------------------------------
    /**
     * A copy of the install for the clocks. Nothing of another context stays able to send from it: its queued jobs and
     * the other contexts' reminder days are cleared in the copy before the first run.
     */
    async function own(mine) {
        const S = await kit.ownServer(app); const O = module.exports(S.app); const t = app.contextTables; O.st.part = K.state.part; O.R.state.part = K.state.part;
        O.db('delete from jobs'); O.db(`delete from ${t.settings} where setting_name like 'numDays%' and ${t.id} not in (${mine.join(',')})`);
        /** The task as cron starts it, then the jobs it queued. */
        const run = () => { const x = kit.cli(S.app, 'lib/pkp/tools/scheduler.php', ['test', '--name=PKP\\task\\ReviewReminder']); const q = Number(O.db('select count(*) from jobs')); const j = kit.cli(S.app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); return {task: flat(x.stdout + x.stderr, 200), queued: q, jobs: flat(j.stdout + j.stderr, 300), left: Number(O.db('select count(*) from jobs')), failed: O.db('select count(*) from failed_jobs')}; };
        const who = (s, u) => `submission_id=${s.id} and reviewer_id=(select user_id from users where username='${u}')`;
        /** The assignment's dates put at days from today (null empties): the days that pass, which no screen can. */
        const when = (s, u, v) => O.db(`update review_assignments set ${Object.entries(v).map(([k, d]) => `${k}=${d === null ? 'null' : typeof d === 'string' ? d : `current_date + interval '${d} days'`}`).join(', ')} where ${who(s, u)}`);
        /** `n` days go by: every date of the request moves back. */
        const pass = (s, u, n) => O.db(`update review_assignments set ${['date_assigned', 'date_notified', 'date_confirmed', 'date_reminded', 'date_response_due', 'date_due'].map((c) => `${c} = ${c} - interval '${n} days'`).join(', ')} where ${who(s, u)}`);
        const dates = (s, u) => O.db(`select date_response_due, date_due, date_reminded, reminder_was_automatic, date_confirmed is not null from review_assignments where ${who(s, u)}`);
        return {O, S, run, when, pass, dates, close: async () => { await O.closeAll(); S.close(); }};
    }
    return {...K, st: K.state, R, part, context, set, box, state, statusRow: R.row, plus, preset, TYPE, chooseType, other, editOf: edit, step, land, hrefs, reviewLink, letter, h1, wizard, walkTo, own, SLIDERS, LINE, isOMP};
};
