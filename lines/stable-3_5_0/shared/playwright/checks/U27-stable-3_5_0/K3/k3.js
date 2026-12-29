// U27 "Reviewer assignment & management" on stable-3_5_0: claim check chunk K3, the dates: the date boxes, "Edit",
// "Resend Review Request", the reminders, the one-click link, the site's time zone. Spec:
// lines/stable-3_5_0/docs/specs/U27-reviewer-assignment-and-management.md: Fields row "Response Due Date / Review Due Date",
// "Edit Review window", "Send Review Reminder window", "Resend Review Request window"; Rules 9, 11 (Edit), 12, 13, 19; Side
// effects "Editing an assignment", "Manual reminder", "Automatic reminders", "Reinstating / resending"; Settings "Weeks to
// respond", "Automatic reminder day-offsets", "Reviewer one-click access", "The site's time zone"; register A8, A9, A11, A12,
// A15, A16, A17, A37, A44, A45, A46, A54, A62; notes v4, v5, v10, v11.
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U27-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U27-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 [PARTS=pickers,edit] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp> \
//       lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K3/k3.js
//   then PROBE_RUN=s2 (an independent run: every part seeds its own scratch journal or press; nothing on publicknowledge).
//
// PARTS (comma list, default all). Needs Mailpit. No other script's output is read. `auto` and `zone` drive the kit's
// ownServer(): the lock is needed for their seeding and the copy only.
//   pickers   Fields' date row, Rule 9, A8, A16, A17, A45, A46: inverted, equal, another format, impossible, past and emptied
//             dates in "Add Reviewer", "Edit" and "Resend Review Request", read in the box, on the row, in "Edit" again, in the email
//   ways      "Edit Review": its labels by the request's state, and its ways out ("Cancel", "Close" answered both ways, Escape,
//             the caret in or out of the box) after each kind of change; the same for the resend and reminder windows
//   notify    Rule 12, Side effects "Editing", A11, A12, v10: what each kind of edit sends, the opt-outs, the Unsubscribe page
//   files     Rule 11's Edit half: the warning, saving none, what the reviewer's page lists after each save
//   remind    "Review Reminder" window, v5, Rule 13, A15: by role, both variants, an alternate template, History, the Review Report
//   resend    "Resend Review Request" window, Rule 19, Side effects, A9, A37, A44; "Reinstate Reviewer"'s email and log line
//   calendar  A54: what a screen reader reaches of the calendar in each window opened after another, the resend window included
//   otherdates A54's other windows: {OJS} a back issue's "Date Published", {OMP} a chapter's, each opened twice on one page
//   defaults  Rule 9, Settings: the proposed dates with the weeks set, emptied on the screen, and on a journal made on "Create …"
//   oneclick  v11, Rule 13, Settings "Reviewer one-click access": the links in the letters and emails, opened signed out
//   auto      Side effects "Automatic reminders", A15: the scheduled task run on a server of the script's own
//   zone      A62, Settings "The site's time zone": servers of the script's own at UTC, west of it (another day and the same
//             day as UTC) and east of it. ZONES=utc,west,near,east narrows
//   int       {OMP} the Internal Review stage: "Edit", "Send Reminder", "Resend Review Request"
//
// STEPS=resend-message,labels narrows a part to the named steps (those that lean on an earlier step need it named too).
//
// Outputs in .reports/<feature>/<agent>/: <part>-facts-<run>-<app>.json (every read, keyed by step), <part>-NNN-<label>-<run>-<app>.json
// and .png (screen() of each screen), the kit's run record. No assertions: the reader judges. Helpers: ./lib.js, ../K2/lib.js
// (whose log lines say "k2").
const {forEachApp} = require('../../../probe');
const makeLib = require('./lib');

const ALL = ['pickers', 'ways', 'notify', 'files', 'remind', 'resend', 'calendar', 'otherdates', 'defaults', 'oneclick', 'auto', 'zone', 'int'];
const PARTS = process.env.PARTS && process.env.PARTS !== 'all' ? process.env.PARTS.split(',') : ALL;

forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[k3] ops: no Reviewers panel (K2 part ops); skipped'); return; }
    const K = makeLib(app);
    const {isOMP, T, SEND, RR, kit, db, fact, sect: sect0, part, actor, snap, context, submission, mail, openWf, rows, flat, sleep, idle, day, mails, brief, tasksOf, activityLog, LINE,
        openAdd, menu, open, read, slim, type3: type, pickDay, calendar, send, leave3: leave, history, reviewReport, linkIn, here, mask, db1, reviewer, rowOf, rowText, values, form, W} = K;
    const STEPS = process.env.STEPS ? process.env.STEPS.split(',') : null;
    const sect = (k, f) => (STEPS && !STEPS.includes(k) ? null : sect0(k, f));
    const on = (p) => PARTS.includes(p) && (p !== 'int' || isOMP);
    const page_ = (f) => require(`${LINE}/shared/playwright/pages/${f}`);
    const STAFF = {mg: ['Mona', 'Manager', ['manager']], ed: ['Edda', 'Editorly', ['editor']], se: ['Sena', 'Sectionly', ['sectionEditor']], fc: ['Fern', 'Fundly', ['funding']],
        ...(isOMP ? {} : {ge: ['Gina', 'Guestly', ['guestEditor']]}), au: ['Avery', 'Authorly', ['author']]};
    const TEAM = (c) => [{username: c.u.ed, role: 'editor'}, {username: c.u.se, role: 'sectionEditor'}, {username: c.u.fc, role: 'funding'}, ...(isOMP ? [] : [{username: c.u.ge, role: 'guestEditor'}])];
    const LEVELS = ['mg', 'ed', 'se', ...(isOMP ? [] : ['ge']), 'fc'];
    const rev = (g, f = 'Dately') => [g, f, ['externalReviewer']];
    const WEEKS = {numWeeksPerResponse: 2, numWeeksPerReview: 6};
    const FILE = isOMP ? {file: 'article.pdf', genre: 'Book Manuscript'} : {file: 'article.pdf'};
    const on1 = (c, list) => list.map(([k, status]) => ({username: c.u[k], ...(status ? {status} : {})}));
    const words = async (a, kind) => { const f = W(a, kind).locator('iframe').first().contentFrame().locator('body'); await f.click(); await f.press('End'); await f.pressSequentially(' More words.'); await W(a, kind).getByRole('heading').first().click(); };
    const pickAdd = async (a, c, k) => { await openAdd(a); await K.pick(a, c.name[k]); };
    const reopen = async (a, c, s, k, label) => { const o = {row: await rowText(a, c.name[k])}; await open(a, c.name[k], 'edit'); o.samePage = await values(a, 'edit'); await leave(a, 'edit', 'cancel', null, `${label}-reread`); await openWf(a, s); o.rowReloaded = await rowText(a, c.name[k]); await open(a, c.name[k], 'edit'); o.reloaded = await values(a, 'edit'); await leave(a, 'edit', 'cancel', null, `${label}-reread2`); return o; };
    const mailDates = (ms) => ms.map((m) => ({subject: m.subject, from: m.from && m.from.Address, dates: (m.text.match(/\d{4}-\d{2}-\d{2}/g) || []), about: flat((m.text.match(/.{0,60}\d{4}-\d{2}-\d{2}/g) || []).join(' // '), 400)}));

    // ========================================================================================= pickers
    if (on('pickers')) await part('pickers', async () => {
        const N = ['Ada', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gil', 'Hal', 'Ida', 'Jon', 'Kay', 'Lou', 'Max', 'Nell', 'Otto', 'Pia', 'Quin', 'Rob', 'Sue', 'Tim'];
        const keys = N.map((_, i) => `r${String.fromCharCode(65 + i)}`);
        const c = await context('p', {...STAFF, ...Object.fromEntries(keys.map((k, i) => [k, rev(N[i])]))}, {review: WEEKS});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [...['rI', 'rJ', 'rK', 'rL', 'rM', 'rN'].map((k) => [k, 'accepted']), ...['rO', 'rP', 'rQ', 'rR', 'rS', 'rT'].map((k) => [k, 'declined'])])})]});
        const a = await actor(c.u.ed, c.J); await openWf(a, s);
        // [key, window, response typed, review typed, refused?]; null leaves the box as it was
        const CASES = {
            'add-inverted': ['rA', 'add', day(30), day(10), true], 'add-equal': ['rA', 'add', day(20), day(20)], 'add-format': ['rB', 'add', null, '11/12/2030'], 'add-format-response': ['rC', 'add', '11/12/2026', null],
            'add-impossible': ['rD', 'add', null, '2030-02-30'], 'add-impossible-response': ['rE', 'add', '2027-01-32', null], 'add-past': ['rF', 'add', day(-10), day(-5)], 'add-emptied': ['rG', 'add', null, '', true],
            'edit-inverted': ['rI', 'edit', day(30), day(10), true], 'edit-equal': ['rI', 'edit', day(25), day(25)], 'edit-format': ['rJ', 'edit', null, '11/12/2030'], 'edit-format-short': ['rJ', 'edit', null, '2030-3-4'],
            'edit-impossible': ['rK', 'edit', null, '2030-02-30'], 'edit-impossible-response': ['rL', 'edit', '2027-01-32', null], 'edit-past': ['rM', 'edit', day(-10), day(-5)], 'edit-emptied': ['rN', 'edit', null, '', true],
            'resend-inverted': ['rO', 'resend', day(30), day(10), true], 'resend-equal': ['rO', 'resend', day(20), day(20)], 'resend-format': ['rP', 'resend', null, '11/12/2030'], 'resend-impossible': ['rQ', 'resend', null, '2030-02-30'],
            'resend-past': ['rR', 'resend', day(-10), day(-5)], 'resend-emptied': ['rS', 'resend', null, '', true],
        };
        for (const [k, [who, kind, resp, rv, refused]] of Object.entries(CASES)) await sect(k, async (o) => {
            await openWf(a, s); const label = k; o.rowBefore = await rowText(a, c.name[who]);
            if (kind === 'add') await pickAdd(a, c, who); else await open(a, c.name[who], kind);
            const r0 = await read(a, kind); o.proposed = r0.dates; o.guidance = r0.lines.filter((x) => /greater or equal/.test(x)); if (/inverted/.test(k)) o.lines = r0.lines;
            if (resp !== null) o.response = await type(a, kind, 'responseDueDate', resp);
            if (rv !== null) o.review = await type(a, kind, 'reviewDueDate', rv);
            o.before = await values(a, kind); o.snapBefore = (await snap(a, `${label}-filled`)).name;
            o.sent = await send(a, kind, label, {expectFail: !!refused, watch: /inverted/.test(k)});
            if (o.sent.windowOpen) o.left = await leave(a, kind, 'cancel', null, `${label}-left`);
            o.stored = db1(s.id, c.u[who]); o.rowSamePage = await rowText(a, c.name[who]);
            if (!refused) Object.assign(o, await reopen(a, c, s, who, label)); else { await openWf(a, s); o.rowReloaded = await rowText(a, c.name[who]); }
            const ms = await mails(mail(c.u[who]), o.sent.since, {wait: refused ? 3000 : 8000}); o.mails = mailDates(ms);
        });
    });

    // ========================================================================================= ways
    if (on('ways')) await part('ways', async () => {
        const FORMS = [{title: 'Short form', elements: [{question: 'Is it sound?', type: 'textarea'}]}];
        const c = await context('w', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), rD: rev('Dan'), rE: rev('Eva'), rF: rev('Finn')}, {review: WEEKS, reviewForms: FORMS});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({files: [FILE], reviewers: on1(c, [['rA', 'accepted'], ['rB'], ['rC', 'declined'], ['rD', 'completed'], ['rE'], ['rF', 'accepted']])})]});
        const a = await actor(c.u.ed, c.J);
        await sect('labels', async (o) => { for (const [st, k] of [['accepted', 'rA'], ['invited', 'rB'], ['declined', 'rC'], ['completed', 'rD']]) { await openWf(a, s); await open(a, c.name[k], 'edit'); const r = await read(a, 'edit'); o[st] = {...slim(r), lines: r.lines, controls: r.controls.map((x) => [x.tag, x.label || x.text, x.checked, x.disabled].filter((y) => y !== undefined && y !== null).join(' '))}; o[st].snap = (await snap(a, `labels-${st}`)).name; o[st].leave = await leave(a, 'edit', 'close', 'accept', `labels-${st}-left`); } });
        const CHANGE = {
            nothing: async () => null,
            reviewDate: () => pickDay(a, 'edit', 'reviewDueDate', day(50)), responseDate: () => pickDay(a, 'edit', 'responseDueDate', day(8)),
            type: async () => { await W(a, 'edit').getByRole('radio', {name: 'Open', exact: true}).check(); return (await read(a, 'edit')).types; },
            form: async () => { await W(a, 'edit').locator('select[name="reviewFormId"]').selectOption({label: 'Short form'}); return (await read(a, 'edit')).reviewForm; },
            file: async () => { await W(a, 'edit').locator('input[name^="selectedFiles"]').first().uncheck(); await sleep(500); return (await read(a, 'edit')).files; },
            typedCaretIn: () => type(a, 'edit', 'reviewDueDate', day(51), {blur: false}), typedCaretOut: () => type(a, 'edit', 'reviewDueDate', day(51)),
        };
        for (const [k, change] of Object.entries(CHANGE)) await sect(`edit-${k}`, async (o) => {
            for (const [how, answers] of [['cancel', ['dismiss']], ['close', ['dismiss', 'accept']], ...(['nothing', 'reviewDate', 'typedCaretIn', 'typedCaretOut'].includes(k) ? [['escape', ['dismiss', 'accept']]] : [])]) {
                await openWf(a, s); await open(a, c.name.rA, 'edit'); const before = slim(await read(a, 'edit')); const e = o[how] = {before: before.dates, changed: await change()};
                for (const ans of answers) { if (await K.isOpenW(a, 'edit')) e[ans] = await leave(a, 'edit', how, ans, `${k}-${how}-${ans}`); }
                if (await K.isOpenW(a, 'edit')) { e.fallback = await leave(a, 'edit', 'cancel', 'accept', `${k}-${how}-fallback`); }
                e.row = await rowText(a, c.name.rA); e.panelStillThere = await rowOf(a, c.name.rA).isVisible().catch(() => false);
                if (!e.panelStillThere) await openWf(a, s);
                await open(a, c.name.rA, 'edit'); e.samePage = slim(await read(a, 'edit')); await leave(a, 'edit', 'cancel', null, `${k}-${how}-r1`);
                await openWf(a, s); await open(a, c.name.rA, 'edit'); e.reloaded = slim(await read(a, 'edit')); await leave(a, 'edit', 'cancel', null, `${k}-${how}-r2`);
            }
        });
        await sect('resend', async (o) => { for (const [how, answers] of [['cancel', ['dismiss']], ['close', ['dismiss', 'accept']]]) for (const ch of [false, true]) { await openWf(a, s); await open(a, c.name.rC, 'resend'); const e = o[`${how}-${ch ? 'changed' : 'untouched'}`] = {}; if (ch) e.changed = await pickDay(a, 'resend', 'reviewDueDate', day(50)); for (const ans of answers) if (await K.isOpenW(a, 'resend')) e[ans] = await leave(a, 'resend', how, ans, `resend-${how}-${ch}-${ans}`); e.row = await rowText(a, c.name.rC); await open(a, c.name.rC, 'resend'); e.again = await values(a, 'resend'); await leave(a, 'resend', 'cancel', null, `resend-${how}-${ch}-r`); } o.stored = db1(s.id, c.u.rC); });
        await sect('resend-message', async (o) => { // only the letter changed, then the window's "Close"
            await openWf(a, s); await open(a, c.name.rC, 'resend'); await words(a, 'resend'); o.close = await leave(a, 'resend', 'close', 'dismiss', 'resend-message-close'); if (await K.isOpenW(a, 'resend')) o.accept = await leave(a, 'resend', 'close', 'accept', 'resend-message-accept');
            await open(a, c.name.rC, 'resend'); o.again = /More words/.test((await read(a, 'resend')).letter || ''); await leave(a, 'resend', 'cancel', null, 'resend-message-r');
            await open(a, c.name.rC, 'resend'); await W(a, 'resend').getByRole('checkbox', {name: 'Do not send email to Reviewer.'}).check(); o.box = await leave(a, 'resend', 'close', 'dismiss', 'resend-box-close'); if (await K.isOpenW(a, 'resend')) await leave(a, 'resend', 'close', 'accept', 'resend-box-accept');
        });
        await sect('remind', async (o) => {
            await openWf(a, s); await open(a, c.name.rF, 'edit'); await type(a, 'edit', 'responseDueDate', day(-10)); await type(a, 'edit', 'reviewDueDate', day(-3)); o.overdue = (await send(a, 'edit', 'remind-overdue')).answer;
            for (const [how, answers] of [['cancel', ['dismiss']], ['close', ['dismiss', 'accept']]]) for (const ch of [false, true]) { await openWf(a, s); await open(a, c.name.rF, 'remind'); const e = o[`${how}-${ch ? 'changed' : 'untouched'}`] = {}; if (ch) { await words(a, 'remind'); } for (const ans of answers) if (await K.isOpenW(a, 'remind')) e[ans] = await leave(a, 'remind', how, ans, `remind-${how}-${ch}-${ans}`); e.row = await rowText(a, c.name.rF); }
            o.stored = db1(s.id, c.u.rF);
        });
    });

    // ========================================================================================= notify
    if (on('notify')) await part('notify', async () => {
        const FORMS = [{title: 'Short form', elements: [{question: 'Is it sound?', type: 'textarea'}]}];
        const RK = ['rA', 'rB', 'rC', 'rD', 'rE', 'rF', 'rG', 'rH', 'rI']; const N = ['Ada', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gil', 'Hal', 'Ida'];
        const c = await context('n', {...STAFF, ...Object.fromEntries(RK.map((k, i) => [k, rev(N[i])]))}, {review: WEEKS, reviewForms: FORMS});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({files: [FILE, FILE], reviewers: on1(c, RK.map((k) => [k, k === 'rH' ? 'completed' : k === 'rI' ? 'declined' : 'accepted']))})]});
        const a = await actor(c.u.ed, c.J); await openWf(a, s);
        const edit = async (who, change, label, act = a) => { const o = {}; await openWf(act, s); await open(act, c.name[who], 'edit'); o.changed = await change(act); o.sent = await send(act, 'edit', label); o.stored = db1(s.id, c.u[who]); const ms = await mails(mail(c.u[who]), o.sent.since, {wait: 6000}); o.mails = ms.map((m) => ({subject: m.subject, from: m.from, text: m.text})); o.taskRows = db(`select n.type, n.level, count(*) from notifications n join users u on u.user_id=n.user_id where u.username='${c.u[who]}' group by 1,2 order by 1`); o.raw = ms; return o; };
        const keep = (o) => { const {raw, ...x} = o; return x; };
        const D = (r, v) => async (x) => ({...(r ? {response: await type(x, 'edit', 'responseDueDate', r)} : {}), ...(v ? {review: await type(x, 'edit', 'reviewDueDate', v)} : {})});
        let link = null, profileLink = null;
        await sect('review-date', async (o) => { const e = await edit('rA', D(null, day(50)), 'review-date'); Object.assign(o, keep(e)); if (e.raw[0]) { link = here(linkIn(e.raw[0].html, /unsubscribe/i)); o.links = (e.raw[0].html.match(/href="[^"]*"/g) || []).map(mask); profileLink = link; } const t = await tasksOf(c.u.rA, c.J, 'tasks-rA'); o.tasks = t.rows; await t.a.close(); });
        await sect('response-date', async (o) => { Object.assign(o, keep(await edit('rB', D(day(9), null), 'response-date'))); });
        await sect('type', async (o) => { Object.assign(o, keep(await edit('rC', async (x) => { await W(x, 'edit').getByRole('radio', {name: 'Open', exact: true}).check(); return 'Open'; }, 'type'))); const t = await tasksOf(c.u.rC, c.J, 'tasks-rC'); o.tasks = t.rows; await t.a.close(); });
        await sect('files-only', async (o) => { Object.assign(o, keep(await edit('rD', async (x) => { await W(x, 'edit').locator('input[name^="selectedFiles"]').first().uncheck(); await sleep(400); return (await read(x, 'edit')).files; }, 'files-only'))); const t = await tasksOf(c.u.rD, c.J, 'tasks-rD'); o.tasks = t.rows; await t.a.close(); });
        await sect('form-only', async (o) => { Object.assign(o, keep(await edit('rE', async (x) => { await W(x, 'edit').locator('select[name="reviewFormId"]').selectOption({label: 'Short form'}); return (await read(x, 'edit')).reviewForm; }, 'form-only'))); const t = await tasksOf(c.u.rE, c.J, 'tasks-rE'); o.tasks = t.rows; await t.a.close(); });
        await sect('nothing', async (o) => { Object.assign(o, keep(await edit('rF', async () => 'nothing', 'nothing'))); });
        await sect('completed', async (o) => { Object.assign(o, keep(await edit('rH', D(null, day(55)), 'completed'))); });
        await sect('declined', async (o) => { Object.assign(o, keep(await edit('rI', D(null, day(55)), 'declined'))); });
        for (const k of LEVELS.filter((x) => x !== 'ed')) await sect(`by-${k}`, async (o) => { const x = await actor(c.u[k], c.J); Object.assign(o, keep(await edit('rG', D(null, day({mg: 60, se: 61, ge: 62, fc: 63}[k])), `by-${k}`, x))); await x.close(); });
        await sect('unsubscribe', async (o) => {
            const v = await actor(null); o.link = mask(link); const r = await v.page.goto(link); await idle(v.page); o.status = r.status(); o.page = flat(await v.page.locator('form#unsubscribeNotificationForm').locator('xpath=ancestor::*[contains(@class,"page")][1]').innerText().catch(() => null), 900);
            o.boxes = await v.page.locator('form#unsubscribeNotificationForm label').allInnerTexts().then((x) => x.map((y) => flat(y))); o.snap = (await snap(v, 'unsubscribe-page')).name;
            await v.page.locator('form#unsubscribeNotificationForm').getByRole('button', {name: 'Unsubscribe', exact: true}).click(); await idle(v.page); await sleep(800); o.after = flat((await snap(v, 'unsubscribe-after')).s.text.main, 500); await v.close();
            o.next = keep(await edit('rA', D(null, day(52)), 'after-unsubscribe'));
        });
        await sect('profile', async (o) => { // every "don't email me" ticked, every "Enable" unticked, on Profile › "Notifications"
            const v = await actor(c.u.rB, c.J); await v.page.goto(`/index.php/${c.J}/user/profile`); await idle(v.page); await v.page.getByRole('tab', {name: 'Notifications', exact: true}).or(v.page.getByRole('link', {name: 'Notifications', exact: true})).first().click();
            const f = v.page.locator('form#notificationSettingsForm'); await f.waitFor({timeout: T}); await idle(v.page); o.text = flat(await f.innerText(), 3000);
            for (const b of await f.locator('input[type="checkbox"]').all()) { const l = flat(await b.evaluate((e) => ((e.labels && e.labels[0]) || e.closest('label') || {}).innerText || '')); if (await b.isEnabled()) await b.setChecked(/do not|don't/i.test(l)); }
            await f.getByRole('button', {name: 'Save', exact: true}).click(); await idle(v.page); await sleep(800); o.saved = (await snap(v, 'profile-saved')).notices;
            await v.page.goto(`/index.php/${c.J}/user/profile`); await idle(v.page); await v.page.getByRole('tab', {name: 'Notifications', exact: true}).or(v.page.getByRole('link', {name: 'Notifications', exact: true})).first().click(); await f.waitFor({timeout: T}); await idle(v.page); await sleep(500); o.boxes = await f.locator('input[type="checkbox"]').evaluateAll((els) => els.reduce((m, e) => { const l = (((e.labels && e.labels[0]) || e.closest('label') || {}).innerText || '').replace(/\s+/g, ' ').trim(); const k = `${e.checked ? '*' : '-'}${l}`; m[k] = (m[k] || 0) + 1; return m; }, {})); await v.close();
            o.next = keep(await edit('rB', D(null, day(53)), 'after-profile')); const t = await tasksOf(c.u.rB, c.J, 'tasks-rB'); o.tasks = t.rows; await t.a.close();
        });
    });

    // ========================================================================================= files
    if (on('files')) await part('files', async () => {
        const c = await context('f', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo')}, {review: WEEKS});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({files: [FILE, {...FILE, file: 'notes.md'}], reviewers: on1(c, [['rB', 'accepted']])})]});
        const s0 = await submission(c, 'q', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [['rC', 'accepted']])})]});
        const a = await actor(c.u.ed, c.J);
        const boxes = (kind) => W(a, kind).locator('input[name^="selectedFiles"]');
        const seen = async (sub, k, label) => { const v = await reviewer(c, k, sub); const grid = v.page.locator('[id*="reviewFiles"], #reviewFiles').first(); await grid.waitFor({timeout: 8000}).catch(() => {}); const sn = await snap(v, label); const r = {files: ['article.pdf', 'notes.md'].filter((f) => (sn.s.text.main || '').includes(f)), text: flat(((sn.s.text.main || '').match(/Review Files[\s\S]{0,300}/) || [])[0], 300), snap: sn.name}; await v.close(); return r; };
        await sect('add-one-of-two', async (o) => {
            await openWf(a, s); await pickAdd(a, c, 'rA'); await W(a, 'add').locator('#filesAccordian h3, #filesAccordian a').first().click().catch(() => {}); await sleep(800);
            o.arrives = slim(await read(a, 'add')); await boxes('add').nth(0).uncheck({force: true}); o.unticked = slim(await read(a, 'add')); await snap(a, 'add-one'); o.sent = await send(a, 'add', 'add-one'); o.seen = await seen(s, 'rA', 'add-one-reviewer');
        });
        await sect('edit-swap', async (o) => { await openWf(a, s); await open(a, c.name.rA, 'edit'); o.arrives = slim(await read(a, 'edit')); const b = boxes('edit'); for (let i = 0; i < await b.count(); i++) await b.nth(i).setChecked(!(await b.nth(i).isChecked())); await sleep(500); o.swapped = slim(await read(a, 'edit')); o.sent = await send(a, 'edit', 'edit-swap'); o.seen = await seen(s, 'rA', 'edit-swap-reviewer'); });
        await sect('edit-none', async (o) => {
            await openWf(a, s); await open(a, c.name.rA, 'edit'); const b = boxes('edit'); const st = []; const see = async (what) => { await sleep(500); const r = await read(a, 'edit'); st.push({what, files: r.files, warning: r.noFiles}); };
            await see('arrives'); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isChecked()) await b.nth(i).uncheck(); await see('all unticked'); await snap(a, 'edit-none-warning'); await b.first().check(); await see('one ticked'); await b.first().uncheck(); await see('none again'); o.steps = st;
            o.sent = await send(a, 'edit', 'edit-none'); o.grants = db(`select count(*) from review_files rf join review_assignments ra on ra.review_id=rf.review_id join users u on u.user_id=ra.reviewer_id where u.username='${c.u.rA}'`); o.seen = await seen(s, 'rA', 'edit-none-reviewer');
            await openWf(a, s); await open(a, c.name.rA, 'edit'); await sleep(600); o.reopened = slim(await read(a, 'edit')); await snap(a, 'edit-none-reopened'); await leave(a, 'edit', 'cancel', null, 'edit-none-left');
        });
        await sect('round-without-files', async (o) => { await openWf(a, s0); await open(a, c.name.rC, 'edit'); await sleep(600); const r = await read(a, 'edit'); o.edit = {...slim(r), lines: r.lines}; await snap(a, 'nofiles-edit'); o.sent = await send(a, 'edit', 'nofiles-edit'); await openWf(a, s0); await pickAdd(a, c, 'rA'); const f = await read(a, 'add'); o.add = {noFiles: f.noFiles, files: f.files}; await snap(a, 'nofiles-add'); await leave(a, 'add', 'cancel', null, 'nofiles-add-left'); });
    });

    // ========================================================================================= remind
    if (on('remind')) await part('remind', async () => {
        const c = await context('r', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), rD: rev('Dan'), rE: rev('Eva'), rF: rev('Finn'), rG: rev('Gil')}, {review: WEEKS});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [['rA'], ['rB', 'accepted'], ['rC'], ['rD', 'accepted'], ['rE'], ['rF', 'accepted'], ['rG']])})]});
        await sect('template', async (o) => { const m = await actor(c.u.mg, c.J); const E = page_('EmailsPages.js'); const M = new E.ManageEmailsPage(m.page, c.J); await M.goto(); const w = await M.openMailable('Review Reminder'); await M.addTemplate(w, {name: 'Alt reminder', subject: 'Alt reminder subject', bodyHtml: '<p>The alternate reminder says hello.</p>'}); o.rows = await M.templateRowsRead(w); o.snap = (await snap(m, 'template')).name; await m.close(); });
        const a = await actor(c.u.ed, c.J);
        const late = async (k, r, v) => { await openWf(a, s); await open(a, c.name[k], 'edit'); if (r) await type(a, 'edit', 'responseDueDate', r); if (v) await type(a, 'edit', 'reviewDueDate', v); const x = await send(a, 'edit', `late-${k}`); return {closed: !x.windowOpen, stored: db1(s.id, c.u[k])}; };
        await sect('overdue', async (o) => { o.rA = await late('rA', day(-3), day(20)); o.rB = await late('rB', day(-12), day(-2)); o.rE = await late('rE', day(-3), day(20)); o.rF = await late('rF', day(-12), day(-2)); await openWf(a, s); o.rows = await rows(a); });
        await sect('on-schedule', async (o) => { for (const k of ['rC', 'rD']) { await openWf(a, s); o[k] = {row: await rowText(a, c.name[k]), button: await rowOf(a, c.name[k]).getByRole('button', {name: 'Send Reminder'}).count(), menu: await menu(a, c.name[k])}; } o.lateMenu = await menu(a, c.name.rA); });
        for (const lv of LEVELS) await sect(`window-${lv}`, async (o) => { const x = lv === 'ed' ? a : await actor(c.u[lv], c.J); for (const k of ['rA', 'rB']) { await openWf(x, s); await open(x, c.name[k], 'remind'); const r = await read(x, 'remind'); o[k] = {title: r.title, lines: r.lines, controls: r.controls, letter: r.letter, links: r.letterLinks && r.letterLinks.map(mask), snap: (await snap(x, `window-${lv}-${k}`)).name}; await leave(x, 'remind', 'cancel', null, `window-${lv}-${k}-left`); } if (x !== a) await x.close(); });
        const remind = async (k, label) => { await openWf(a, s); await open(a, c.name[k], 'remind'); const r = await send(a, 'remind', label); const ms = await mails(mail(c.u[k]), r.since); return {sent: r, mails: brief(ms), row: await rowText(a, c.name[k]), history: await history(a, c.name[k], `${label}-history`), stored: db1(s.id, c.u[k])}; };
        for (const k of ['rA', 'rB', 'rE']) await sect(`send-${k}`, async (o) => Object.assign(o, await remind(k, `send-${k}`)));
        await sect('report-before', async (o) => { const m = await actor(c.u.mg, c.J); Object.assign(o, await reviewReport(m, c.J, 'Dately')); await m.close(); });
        await sect('log', async (o) => Object.assign(o, await activityLog(a, s, 'log')));
        await sect('accepts', async (o) => { const v = await reviewer(c, 'rA', s); await v.wizard.accept(); await v.close(); await openWf(a, s); o.row = await rowText(a, c.name.rA); o.history = await history(a, c.name.rA, 'accepts-history'); o.stored = db1(s.id, c.u.rA); });
        await sect('declines', async (o) => { const v = await reviewer(c, 'rE', s); await v.wizard.decline(); await v.close(); await openWf(a, s); o.row = await rowText(a, c.name.rE); o.history = await history(a, c.name.rE, 'declines-history'); o.stored = db1(s.id, c.u.rE); });
        await sect('report-after', async (o) => { const m = await actor(c.u.mg, c.J); Object.assign(o, await reviewReport(m, c.J, 'Dately')); await m.close(); });
        await sect('again-after-response', async (o) => { o.late = await late('rA', day(-12), day(-2)); Object.assign(o, await remind('rA', 'again')); });
        await sect('submits', async (o) => { const v = await reviewer(c, 'rB', s); const w = v.wizard; await v.page.getByRole('button', {name: /Save and continue|Accept Review/i}).first().waitFor({timeout: T}); await w.accept(); await w.continueToStep3(); await w.typeComments('A short review.'); if (!isOMP) await w.chooseRecommendation('Accept Submission'); await w.submitReview(); await w.expectCompleted(); await v.close(); await openWf(a, s); o.row = await rowText(a, c.name.rB); o.history = await history(a, c.name.rB, 'submits-history'); });
        await sect('emptied-message', async (o) => { // the sweep: the message emptied, as "Email Reviewer" and "Add Reviewer" let one do
            await openWf(a, s); await open(a, c.name.rF, 'remind'); const f = W(a, 'remind').locator('iframe').first().contentFrame().locator('body'); await f.click(); await f.press('ControlOrMeta+a'); await f.press('Delete'); await W(a, 'remind').getByRole('heading').first().click(); await sleep(400); o.letter = (await read(a, 'remind')).letter;
            o.sent = await send(a, 'remind', 'emptied', {expectFail: true}); await sleep(2500); o.windowLater = await K.isOpenW(a, 'remind'); o.mails = brief(await mails(mail(c.u.rF), o.sent.since)); o.stored = db1(s.id, c.u.rF); await openWf(a, s); o.history = await history(a, c.name.rF, 'emptied-history');
        });
    });

    // ========================================================================================= resend
    if (on('resend')) await part('resend', async () => {
        const c = await context('s', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), rD: rev('Dan'), rE: rev('Eva'), rF: rev('Finn'), rG: rev('Gil')}, {review: WEEKS});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [['rA', 'declined'], ['rB', 'declined'], ['rC', 'declined'], ['rD', 'declined'], ['rE', 'accepted'], ['rF', 'declined'], ['rG', 'accepted']])})]});
        const a = await actor(c.u.ed, c.J);
        for (const lv of LEVELS) await sect(`window-${lv}`, async (o) => { const x = lv === 'ed' ? a : await actor(c.u[lv], c.J); await openWf(x, s); o.menu = await menu(x, c.name.rA); await open(x, c.name.rA, 'resend'); const r = await read(x, 'resend'); Object.assign(o, {title: r.title, lines: r.lines, controls: r.controls, dates: r.dates, letter: r.letter, snap: (await snap(x, `window-${lv}`)).name}); await leave(x, 'resend', 'cancel', null, `window-${lv}-left`); if (x !== a) await x.close(); });
        const after = async (k, o, label) => { o.row = await rowText(a, c.name[k]); o.menu = await menu(a, c.name[k]); o.stored = db1(s.id, c.u[k]); o.mails = brief(await mails(mail(c.u[k]), o.sent.since, {wait: 7000})); await openWf(a, s); o.rowReloaded = await rowText(a, c.name[k]); o.history = await history(a, c.name[k], `${label}-history`); };
        await sect('as-proposed', async (o) => { await openWf(a, s); o.storedBefore = db1(s.id, c.u.rA); await open(a, c.name.rA, 'resend'); o.dates = await values(a, 'resend'); o.sent = await send(a, 'resend', 'as-proposed'); await after('rA', o, 'as-proposed'); });
        await sect('picked', async (o) => { await openWf(a, s); await open(a, c.name.rB, 'edit'); await type(a, 'edit', 'responseDueDate', day(-20)); await type(a, 'edit', 'reviewDueDate', day(-15)); await send(a, 'edit', 'picked-old'); await openWf(a, s); o.storedBefore = db1(s.id, c.u.rB); o.rowBefore = await rowText(a, c.name.rB); await open(a, c.name.rB, 'resend'); o.proposed = await values(a, 'resend'); o.letterBefore = (await read(a, 'resend')).letter; o.response = await pickDay(a, 'resend', 'responseDueDate', day(21)); o.review = await pickDay(a, 'resend', 'reviewDueDate', day(35)); o.letterAfter = (await read(a, 'resend')).letter; o.sent = await send(a, 'resend', 'picked'); await after('rB', o, 'picked'); });
        await sect('skipped', async (o) => { await openWf(a, s); await open(a, c.name.rC, 'resend'); await W(a, 'resend').getByRole('checkbox', {name: 'Do not send email to Reviewer.'}).check(); o.sent = await send(a, 'resend', 'skipped'); await after('rC', o, 'skipped'); });
        await sect('emptied-message', async (o) => { await openWf(a, s); await open(a, c.name.rF, 'resend'); const f = W(a, 'resend').locator('iframe').first().contentFrame().locator('body'); await f.click(); await f.press('ControlOrMeta+a'); await f.press('Delete'); await W(a, 'resend').getByRole('heading').first().click(); await sleep(400); o.sent = await send(a, 'resend', 'emptied', {expectFail: true}); await sleep(2500); o.windowLater = await K.isOpenW(a, 'resend'); if (o.windowLater) await leave(a, 'resend', 'close', 'accept', 'emptied-left'); await openWf(a, s); await after('rF', o, 'emptied'); });
        await sect('tasks', async (o) => { const t = await tasksOf(c.u.rA, c.J, 'tasks-rA'); o.rows = t.rows; await t.a.close(); });
        await sect('answers', async (o) => { let v = await reviewer(c, 'rA', s); o.step1 = flat((await snap(v, 'answers-step1')).s.text.main, 1500); await v.wizard.accept(); await v.close(); v = await reviewer(c, 'rB', s); await v.wizard.decline(); await v.close(); await openWf(a, s); for (const k of ['rA', 'rB']) o[k] = {row: await rowText(a, c.name[k]), menu: await menu(a, c.name[k])}; });
        await sect('reinstate', async (o) => { // the "Cancel Reviewer" window first, then "Reinstate Reviewer", once sending and once skipping
            for (const [k, skip] of [['rE', false], ['rG', true]]) { const e = o[k] = {}; await openWf(a, s); await rowOf(a, c.name[k]).getByRole('button', {name: /More Actions/}).click(); await a.page.getByRole('menuitem', {name: 'Cancel Reviewer', exact: true}).click(); const f = a.page.locator('form#unassignReviewerForm'); await f.waitFor({timeout: T}); await idle(a.page); await sleep(1500); await f.locator('input[name="skipEmail"]').check(); await f.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: T}); await idle(a.page); await openWf(a, s); e.rowCancelled = await rowText(a, c.name[k]); await open(a, c.name[k], 'reinstate'); const r = await read(a, 'reinstate'); e.lines = r.lines; e.letter = r.letter; if (skip) await W(a, 'reinstate').getByRole('checkbox', {name: 'Do not send email to Reviewer.'}).check(); e.sent = await send(a, 'reinstate', `reinstate-${k}`); await after(k, e, `reinstate-${k}`); }
        });
        await sect('log', async (o) => { Object.assign(o, await activityLog(a, s, 'log')); o.submission = s.id; });
    });

    // ========================================================================================= calendar
    if (on('calendar')) await part('calendar', async () => {
        const c = await context('c', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), rD: rev('Dan')}, {review: WEEKS});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [['rA'], ['rB', 'accepted'], ['rC', 'declined']])})]});
        const seq = {resendFirst: ['resend', 'resend', 'edit', 'add'], editFirst: ['edit', 'resend'], addFirst: ['add', 'resend', 'add'], dashFirst: ['dash', 'dash']};
        const WHO = {resend: 'rC', edit: 'rB', add: 'rD'};
        for (const lv of ['ed', 'se']) { const a = await actor(c.u[lv], c.J); for (const [k, kinds] of Object.entries(seq)) await sect(`${lv}-${k}`, async (o) => {
            if (k === 'dashFirst') { await a.page.goto('about:blank'); await a.page.goto(`/index.php/${c.J}/dashboard/editorial?currentViewId=assigned-to-me`); await idle(a.page); await sleep(800); } else { await a.page.goto('about:blank'); await openWf(a, s); }
            o.windows = [];
            for (const [i, kind] of kinds.entries()) {
                if (kind === 'add') await pickAdd(a, c, WHO.add);
                else if (kind === 'dash') {
                    const pop = a.page.getByRole('button', {name: 'Edit Due Date', exact: true}); const ind = a.page.locator('#app-main table tbody tr').first().getByRole('button', {name: /View more details/});
                    for (let n = 0; n < 4 && !(await pop.isVisible().catch(() => false)); n++) { await ind.nth(i % 2).click(); await sleep(1200); }
                    await pop.click(); await K.ready(a, 'edit');
                } else await open(a, c.name[WHO[kind]], kind);
                const w = kind === 'dash' ? 'edit' : kind; const e = {n: i + 1, kind, ...(await calendar(a, w))}; e.snap = (await snap(a, `${lv}-${k}-${i + 1}-${kind}`)).name; o.windows.push(e);
                e.left = (await leave(a, w, 'cancel', null, `${lv}-${k}-${i + 1}-left`)).stillOpen;
            }
        }); await a.close(); }
        const a = await actor(c.u.ed, c.J); await a.page.goto('about:blank'); await openWf(a, s);
        for (const n of [1, 2]) await sect(`keys-window-${n}`, async (o) => { // the calendar's keys and a mouse pick, in the page's first and second window; the box as a screen reader has it
            await open(a, c.name.rB, 'edit'); const b = W(a, 'edit').getByRole('textbox', {name: 'Response Due Date'}); const v = async () => (await values(a, 'edit')).responseDueDate;
            o.before = await v(); await b.focus(); await sleep(500); await b.press('Control+ArrowRight'); await b.press('Control+ArrowDown'); await b.press('Enter'); await sleep(600); o.afterKeys = await v();
            o.box = await b.ariaSnapshot(); o.describedBy = await b.getAttribute('aria-describedby'); o.placeholder = await b.getAttribute('placeholder'); await K.out(a, 'edit');
            o.afterMouse = await pickDay(a, 'edit', 'responseDueDate', day(9)); await leave(a, 'edit', 'cancel', null, `keys-${n}-left`);
        });
        await a.close();
    });

    // ========================================================================================= otherdates (A54's other windows)
    if (on('otherdates')) await part('otherdates', async () => {
        const read2 = async (a, dlg, o) => { // opened from the window's own "Date Published" box
            const b = dlg.locator('input.hasDatepicker:visible').first(); await b.waitFor({timeout: T}); await b.scrollIntoViewIfNeeded(); await b.click(); const cal = a.page.locator('#ui-datepicker-div'); await cal.waitFor({timeout: T}); await sleep(300);
            o.ariaHidden = await cal.getAttribute('aria-hidden'); o.ax = await kit.axExposure(a.page, '#ui-datepicker-div'); o.box = await b.ariaSnapshot(); o.snap = (await snap(a, `otherdates-${o.n}`)).name;
            await dlg.getByRole('heading').first().click(); await sleep(400); a.answer = 'accept';
        };
        if (!isOMP) {
            const c = await context('i', {...STAFF}, {issues: [{volume: 7, number: '1', year: 2026, published: true, datePublished: '2026-03-02'}]});
            const a = await actor(c.u.mg, c.J); const I = new (page_('IdentifiersPages.js').IssuesPage)(a.page, c.J); await I.open({back: true});
            await sect('issue', async (o) => { o.windows = []; for (const n of [1, 2]) { const e = {n: `issue-${n}`}; const link = a.page.locator('tr.row_controls:visible').getByRole('link', {name: 'Edit', exact: true}).first(); if (await link.isVisible().catch(() => false)) { await link.click(); await I.editWindow('Vol. 7 No. 1 (2026)').waitFor({timeout: T}); await idle(a.page); } else await I.openEdit('Vol. 7 No. 1 (2026)'); const d = I.editWindow('Vol. 7 No. 1 (2026)'); await d.getByRole('tab', {name: 'Issue Data'}).or(d.getByRole('link', {name: 'Issue Data', exact: true})).first().click(); await read2(a, d, e); o.windows.push(e); await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await d.waitFor({state: 'hidden', timeout: T}); await idle(a.page); await sleep(500); } });
            await a.close();
        } else {
            const c = await context('i', {...STAFF});
            const s = await submission(c, 's', {participants: TEAM(c), enableChapterPublicationDates: true, chapters: [{title: 'Chapter One', datePublished: '2026-03-02'}]});
            const a = await actor(c.u.mg, c.J); await a.page.goto(`/index.php/${c.J}/dashboard/editorial?workflowSubmissionId=${s.id}`); await idle(a.page);
            const nav = a.page.getByRole('link', {name: 'Chapters', exact: true}).or(a.page.getByRole('button', {name: 'Chapters', exact: true})).first(); await nav.waitFor({timeout: T}); await nav.click(); await idle(a.page); await sleep(800);
            const C = new (require(`${LINE}/apps/omp/playwright/pages/ChapterPages.js`).ChapterList)(a.page);
            await sect('chapter', async (o) => { o.windows = []; for (const n of [1, 2]) { const e = {n: `chapter-${n}`}; const w = await C.openEdit('Chapter One'); const d = w.dialog(); await read2(a, d, e); o.windows.push(e); await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await d.waitFor({state: 'hidden', timeout: T}); await idle(a.page); await sleep(500); } });
            await a.close();
        }
    });

    // ========================================================================================= defaults
    const propose = async (a, c, s, spare, declined, label) => { // the pairs of all three add modes and of the resend window
        const o = {}; const dates = async () => { const d = (await form(a)).dates; return `${d.responseDueDate.box}/${d.reviewDueDate.box} posts ${d.responseDueDate.posts}/${d.reviewDueDate.posts}`; };
        const link = (re) => K.win(a).locator('a:visible').filter({hasText: re}).first();
        if (spare) { await openWf(a, s); await openAdd(a); await K.pick(a, spare); o.search = await dates(); await snap(a, `${label}-search`); await leave(a, 'add', 'cancel', null, `${label}-search-left`); }
        for (const [k, re, id] of [['create', /Create New Reviewer/, 'createReviewerForm'], ['enroll', /Enroll Existing User/, 'enrollExistingReviewerForm']]) { await openWf(a, s); await openAdd(a); await link(re).click(); await a.page.locator(`form#${id}`).last().waitFor({timeout: T}); await K.letterReady(a); await idle(a.page); await sleep(700); o[k] = await dates(); await snap(a, `${label}-${k}`); await K.leave(a, 'close', 'accept', `${label}-${k}-left`); }
        if (declined) { await openWf(a, s); await open(a, declined, 'resend'); const d = await values(a, 'resend'); o.resend = `${d.responseDueDate.box}/${d.reviewDueDate.box} posts ${d.responseDueDate.posts}/${d.reviewDueDate.posts}`; await snap(a, `${label}-resend`); await leave(a, 'resend', 'cancel', null, `${label}-resend-left`); }
        return o;
    };
    if (on('defaults')) await part('defaults', async () => {
        const PEOPLE = {...STAFF, rA: rev('Ada'), rD: rev('Dora')};
        const setup = async (c, how, label) => { const m = await actor(c.u ? c.u.mg : 'admin', c.J); const {ReviewSettingsPage} = page_('ReviewSettingsPages.js'); const P = new ReviewSettingsPage(m.page, c.J); await P.goto('Setup'); await idle(m.page); const f = P.setup.form; const v = (n) => f.locator(`input[name="${n}"]`); const o = {arrives: [await v('numWeeksPerResponse').inputValue(), await v('numWeeksPerReview').inputValue()]}; if (how) { await v('numWeeksPerResponse').fill(how[0]); await v('numWeeksPerReview').fill(how[1]); await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(m.page); const q = await snap(m, `${label}-setup`); o.notices = q.notices; o.errors = await f.locator('.pkpFieldError').allInnerTexts(); await P.goto('Setup'); await idle(m.page); o.reloaded = [await v('numWeeksPerResponse').inputValue(), await v('numWeeksPerReview').inputValue()]; } await m.close(); return o; };
        for (const [k, weeks] of Object.entries({set: ['1', '10'], emptied: ['', ''], zero: ['0', '0']})) await sect(k, async (o) => {
            const c = await context(k.slice(0, 1), PEOPLE, {review: WEEKS}); const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [['rD', 'declined']])})]});
            o.today = day(0); o.setup = await setup(c, weeks, k); o.settings = db(`select setting_name, setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=${c.id} and setting_name like 'numWeeks%' order by 1`);
            const a = await actor(c.u.ed, c.J); Object.assign(o, await propose(a, c, s, c.name.rA, c.name.rD, k)); await a.close();
        });
        await sect('unset', async (o) => { // a scratch context whose weeks have no stored value at all
            const c = await context('u', PEOPLE); const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [['rD', 'declined']])})]});
            o.settings = db(`select setting_name, setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=${c.id} and setting_name like 'numWeeks%' order by 1`); const a = await actor(c.u.ed, c.J); Object.assign(o, await propose(a, c, s, c.name.rA, c.name.rD, 'unset')); await a.close();
        });
        await sect('made', async (o) => { // a journal or press made on "Create Journal" / "Create Press"
            const word = isOMP ? 'Press' : 'Journal'; const J = kit.tag('u27vk3m'); const a = await actor('admin', null);
            await a.page.goto('/index.php/index/en/admin/contexts'); await a.page.getByRole('link', {name: `Create ${word}`, exact: true}).click(); await a.page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(a.page); await sleep(500);
            const f = a.page.locator('form').filter({has: a.page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K3 made ${J}`); await f.locator('[id^="context-acronym-control"]').first().fill('KM'); await f.locator('[id^="context-urlPath-control"]').fill(J); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${J}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = a.page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status(); await sleep(2500);
            const r = await app.api.createSubmission({tag: `${J}s`, context: J, submitter: 'admin', title: `Study ${J}`, decisions: SEND, reviewRounds: [RR({reviewers: []})]}); const s = {id: r.submissionId, rounds: r.reviewRounds, ctx: J};
            o.today = day(0); o.setup = await setup({J}, null, 'made'); Object.assign(o, await propose(a, {J}, s, null, null, 'made'));
        });
    });

    // ========================================================================================= oneclick
    /** A link opened by someone signed out, in a browser of their own. */
    const land = async (link, label) => { const v = await actor(null); const r = await v.page.goto(here(link)).catch((e) => ({status: () => flat(e.message, 160)})); await idle(v.page).catch(() => {}); await sleep(500); const s = await snap(v, label); const o = {status: r && r.status(), url: mask(v.page.url()), title: s.s.title, text: flat(s.s.text && (s.s.text.main || s.s.text.header), 220), signedInAs: await v.page.evaluate(() => (window.pkp && window.pkp.currentUser ? window.pkp.currentUser.username : null)).catch(() => null), snap: s.name}; await v.close(); return o; };
    const reviewLink = (m) => (m ? linkIn(m.html, /invitation\/accept|reviewer\/submission|reviewer\/\?/i) || linkIn(m.html, /submission/i) : null);
    if (on('oneclick')) await part('oneclick', async () => {
        const people = {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), rD: rev('Dan'), rE: rev('Eva'), rF: rev('Finn')};
        const c = await context('o', people, {review: WEEKS}); const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [['rD', 'declined']])})]}); const s2 = await submission(c, 'q', {participants: TEAM(c), reviewRounds: [RR({reviewers: []})]});
        const inv = (k) => db(`select i.status, i.expiry_date::date, i.created_at::date from invitations i join users u on u.user_id=i.user_id where u.username='${c.u[k]}' and i.type='reviewerAccess' order by i.invitation_id`);
        const a = await actor(c.u.ed, c.J);
        const add = async (sub, k, label) => { await openWf(a, sub); await pickAdd(a, c, k); const r = await read(a, 'add'); const o = {letterLinks: r.letterLinks, letterTail: r.letter && r.letter.slice(-420), dates: r.dates}; o.sent = await send(a, 'add', label); const m = (await mails(mail(c.u[k]), o.sent.since))[0]; o.subject = m && m.subject; o.raw = reviewLink(m); o.link = mask(o.raw); return o; };
        const late = async (k) => { await openWf(a, s); await open(a, c.name[k], 'edit'); await type(a, 'edit', 'responseDueDate', day(-10)); await type(a, 'edit', 'reviewDueDate', day(-3)); const r = await send(a, 'edit', `late-${k}`); const m = (await mails(mail(c.u[k]), r.since)).filter((x) => /changed/i.test(x.subject))[0]; return {row: await rowText(a, c.name[k]), noticeLink: mask(reviewLink(m)), noticeHrefs: m && (m.html.match(/href="[^"]*"/g) || []).map((x) => mask(x.slice(6, -1)))}; };
        const remind = async (k, label) => { await openWf(a, s); await open(a, c.name[k], 'remind'); const r = await read(a, 'remind'); const o = {letterLinks: r.letterLinks, letter: r.letter}; o.sent = await send(a, 'remind', label); const m = (await mails(mail(c.u[k]), o.sent.since)).filter((x) => /reminder/i.test(x.subject))[0]; o.subject = m && m.subject; o.raw = reviewLink(m); o.link = mask(o.raw); return o; };
        await sect('off', async (o) => { Object.assign(o, await add(s, 'rA', 'off-add')); o.landed = await land(o.raw, 'off-landed'); delete o.raw; });
        await sect('switch-on', async (o) => { const m = await actor(c.u.mg, c.J); const {ReviewSettingsPage} = page_('ReviewSettingsPages.js'); const P = new ReviewSettingsPage(m.page, c.J); await P.goto('Setup'); await idle(m.page); const b = P.setup.form.locator('input[name="reviewerAccessKeysEnabled"]'); o.before = await b.isChecked(); o.label = flat(await b.evaluate((e) => e.closest('label').innerText)); await b.check(); await P.setup.form.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(m.page); o.notices = (await snap(m, 'switch-on')).notices; await m.close(); });
        let first = null, second = null;
        await sect('request', async (o) => { Object.assign(o, await add(s, 'rB', 'request-add')); first = o.raw; delete o.raw; o.first = await land(first, 'request-first'); o.twice = await land(first, 'request-twice'); o.invitation = inv('rB'); o.reviewDue = db1(s.id, c.u.rB); });
        await sect('edited', async (o) => { Object.assign(o, await late('rB')); o.requestLink = await land(first, 'edited-request-link'); });
        await sect('reminder', async (o) => { Object.assign(o, await remind('rB', 'reminder')); second = o.raw; delete o.raw; o.requestLink = await land(first, 'reminder-request-link'); o.reminderLink = await land(second, 'reminder-link'); o.twice = await land(second, 'reminder-link-twice'); o.invitation = inv('rB'); });
        await sect('second-reminder', async (o) => { Object.assign(o, await remind('rB', 'reminder2')); const third = o.raw; delete o.raw; o.firstReminderLink = await land(second, 'reminder2-old'); o.newest = await land(third, 'reminder2-new'); second = third; });
        await sect('accepted', async (o) => { const v = await actor(null); await v.page.goto(here(second)); await idle(v.page); const {ReviewWizardPage} = page_('ReviewerPages.js'); await new ReviewWizardPage(v.page, c.J).accept(); await v.close(); o.landed = await land(second, 'accepted-link'); o.invitation = inv('rB'); });
        await sect('another-request', async (o) => { // the same reviewer asked for a second submission of the journal
            const one = await add(s, 'rC', 'another-first'); const l1 = one.raw; o.before = await land(l1, 'another-first-before'); const two = await add(s2, 'rC', 'another-second'); o.firstLink = await land(l1, 'another-first-after'); o.secondLink = await land(two.raw, 'another-second-after'); o.invitation = inv('rC');
        });
        await sect('window-cancelled', async (o) => { // the reminder window opened and left with "Cancel": does the request's link outlive it?
            const e = await add(s, 'rF', 'wincancel-add'); const l = e.raw; o.before = await land(l, 'wincancel-before'); o.late = (await late('rF')).row; o.beforeOpening = await land(l, 'wincancel-late'); const t = new Date(Date.now() - 500);
            await openWf(a, s); await open(a, c.name.rF, 'remind'); o.whileOpen = await land(l, 'wincancel-open'); await leave(a, 'remind', 'cancel', null, 'wincancel-left'); o.after = await land(l, 'wincancel-after'); o.mailsSince = brief(await mails(mail(c.u.rF), t, {wait: 3000})); o.history = await history(a, c.name.rF, 'wincancel-history');
        });
        await sect('resent', async (o) => { await openWf(a, s); await open(a, c.name.rD, 'resend'); const r = await read(a, 'resend'); o.letterLinks = r.letterLinks; o.letter = r.letter; o.sent = await send(a, 'resend', 'resent'); const m = (await mails(mail(c.u.rD), o.sent.since))[0]; o.hrefs = m && (m.html.match(/href="[^"]*"/g) || []).map((x) => mask(x.slice(6, -1))); o.text = m && m.text; o.landed = m && await land(reviewLink(m), 'resent-landed'); });
        await sect('deadline', async (o) => { // the invitation's own end, moved to an hour ago: no screen sets it
            const e = await add(s, 'rE', 'deadline-add'); const l = e.raw; o.before = await land(l, 'deadline-before'); o.invitation = inv('rE'); o.reviewDue = db1(s.id, c.u.rE); db(`update invitations set expiry_date = now() at time zone 'utc' - interval '1 hour' where user_id=(select user_id from users where username='${c.u.rE}')`); o.after = await land(l, 'deadline-after');
        });
        await sect('switched-off', async (o) => { const m = await actor(c.u.mg, c.J); const {ReviewSettingsPage} = page_('ReviewSettingsPages.js'); const P = new ReviewSettingsPage(m.page, c.J); await P.goto('Setup'); await idle(m.page); await P.setup.form.locator('input[name="reviewerAccessKeysEnabled"]').uncheck(); await P.setup.form.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(m.page); await m.close(); o.link = await land(second, 'switched-off-link'); });
    });

    // ========================================================================================= auto
    if (on('auto')) await part('auto', async () => {
        const PEOPLE = {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo')};
        const seed = async (k, review) => { const c = await context(k, PEOPLE, {review: {numWeeksPerResponse: 1, numWeeksPerReview: 1, ...review}}); const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [['rA'], ['rB', 'accepted'], ['rC', 'declined']])})]}); return {c, s}; };
        const X = {none: await seed('a', {}), before: await seed('b', {numDaysBeforeReviewResponseReminderDue: 14, numDaysBeforeReviewSubmitReminderDue: 14}), keyed: await seed('k', {numDaysBeforeReviewResponseReminderDue: 14, numDaysBeforeReviewSubmitReminderDue: 14, reviewerAccessKeysEnabled: true})};
        const own = await kit.ownServer(app); const O = makeLib(own.app); O.state.part = 'auto';
        const run = () => { const t = kit.cli(own.app, 'lib/pkp/tools/scheduler.php', ['test', '--name=PKP\\task\\ReviewReminder']); const j = kit.cli(own.app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); return {task: flat(t.stdout + t.stderr, 300), jobs: flat(j.stdout + j.stderr, 900)}; };
        try {
            const since = new Date(Date.now() - 1000);
            await sect('first-run', async (o) => { o.ran = run(); for (const [k, {c}] of Object.entries(X)) for (const r of ['rA', 'rB', 'rC']) o[`${k}-${r}`] = (await mails(mail(c.u[r]), since, {wait: k === 'before' && r === 'rA' ? 8000 : 1500})).map((m) => ({subject: m.subject, from: m.from, replyTo: m.replyTo, text: flat(m.text, 700), links: (m.html.match(/href="[^"]*"/g) || []).map((x) => mask(x.slice(6, -1)))})); });
            const {c, s} = X.before; const a = await O.actor(c.u.ed, c.J);
            await sect('screens', async (o) => { await O.openWf(a, s); o.rows = await O.rows(a); for (const r of ['rA', 'rB']) o[r] = await O.history(a, c.name[r], `history-${r}`); o.log = (await O.activityLog(a, s, 'log')).rows; });
            await sect('none', async (o) => { const x = await O.actor(X.none.c.u.ed, X.none.c.J); await O.openWf(x, X.none.s); o.rA = await O.history(x, X.none.c.name.rA, 'none-history'); await x.close(); });
            await sect('accepts', async (o) => { const v = await O.reviewer(c, 'rA', s); await v.wizard.accept(); await v.close(); await O.openWf(a, s); o.row = await O.rowText(a, c.name.rA); o.history = await O.history(a, c.name.rA, 'accepts-history'); const t = new Date(Date.now() - 1000); o.ran = run(); o.mails = O.brief(await O.mails(mail(c.u.rA), t)); await O.openWf(a, s); o.historyAfter = await O.history(a, c.name.rA, 'accepts-history-after'); o.again = run(); });
            await sect('keyed-links', async (o) => { for (const r of ['rA', 'rB']) { const m = (await mails(mail(X.keyed.c.u[r]), since))[0]; const l = reviewLink(m); o[r] = {subject: m && m.subject, link: mask(l)}; if (l) { const v = await O.actor(null); const g = await v.page.goto(l.replace(/^https?:\/\/[^/]+/, own.app.baseURL)).catch((e) => ({status: () => flat(e.message)})); await idle(v.page).catch(() => {}); const sn = await O.snap(v, `keyed-${r}`); Object.assign(o[r], {status: g && g.status(), url: mask(v.page.url()), text: flat(sn.s.text && sn.s.text.main, 300), snap: sn.name}); await v.close(); } } });
        } finally { await O.closeAll(); own.close(); }
    });

    // ========================================================================================= zone
    if (on('zone')) await part('zone', async () => {
        const ZONES = {utc: 'UTC', west: 'America/Vancouver', near: 'Atlantic/Azores', east: 'Pacific/Auckland'}; const want = (process.env.ZONES || 'utc,west,near,east').split(',');
        const c = await context('z', {...STAFF, rD: rev('Dora'), rA: rev('Uma'), rB: rev('Wes'), rC: rev('Nia'), rE: rev('Eve')}, {review: {numWeeksPerResponse: 3, numWeeksPerReview: 5}});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: on1(c, [['rD', 'declined']])})]});
        db(`update user_user_groups set date_start = now() - interval '2 days' where user_id in (select user_id from users where username like '${c.J}%')`); // west of UTC a role dated now starts hours ahead
        const SP = {utc: 'rA', west: 'rB', near: 'rC', east: 'rE'}; const dayIn = (z, n = 0) => new Intl.DateTimeFormat('en-CA', {timeZone: z}).format(new Date(Date.now() + n * 864e5));
        for (const [k, z] of Object.entries(ZONES)) if (want.includes(k)) await sect(k, async (o) => {
            const own = await kit.ownServer(app, {config: [['general', 'time_zone', `"${z}"`]]}); const O = makeLib(own.app); O.state.part = 'zone';
            try {
                Object.assign(o, {zone: z, utcNow: new Date().toISOString(), today: dayIn(z), plus3: dayIn(z, 21), plus5: dayIn(z, 35)});
                const readAll = async (a, l) => { const e = {}; const d = async () => { const x = (await O.form(a)).dates; return `${x.responseDueDate.box}/${x.reviewDueDate.box}`; }; const lk = (re) => O.win(a).locator('a:visible').filter({hasText: re}).first();
                    await O.openWf(a, s); await O.openAdd(a); await O.pick(a, c.name[SP[k]]); e.search = await d(); await O.snap(a, `${k}-${l}-search`); await O.leave3(a, 'add', 'cancel', null, `${k}-${l}-x`);
                    for (const [m, re, id] of [['create', /Create New Reviewer/, 'createReviewerForm'], ['enroll', /Enroll Existing User/, 'enrollExistingReviewerForm']]) { await O.openWf(a, s); await O.openAdd(a); await lk(re).click(); await a.page.locator(`form#${id}`).last().waitFor({timeout: T}); await O.letterReady(a); await idle(a.page); await sleep(700); e[m] = await d(); await O.snap(a, `${k}-${l}-${m}`); await O.leave(a, 'close', 'accept', `${k}-${l}-${m}-x`); }
                    await O.openWf(a, s); await O.open(a, c.name.rD, 'resend'); const x = await O.values(a, 'resend'); e.resend = `${x.responseDueDate.box}/${x.reviewDueDate.box}`; await O.snap(a, `${k}-${l}-resend`); await O.leave3(a, 'resend', 'cancel', null, `${k}-${l}-resend-x`); return e; };
                const se = await O.actor(c.u.se, c.J); o.se = await readAll(se, 'se'); await se.close(); const a = await O.actor(c.u.ed, c.J); o.ed = await readAll(a, 'ed');
                await O.openWf(a, s); await O.openAdd(a); await O.pick(a, c.name[SP[k]]); o.sent = await O.send(a, 'add', `${k}-add`); o.stored = O.db1(s.id, c.u[SP[k]]); o.mail = mailDates(await O.mails(mail(c.u[SP[k]]), o.sent.since)); await O.openWf(a, s); o.row = await O.rowText(a, c.name[SP[k]]); await O.open(a, c.name[SP[k]], 'edit'); o.edit = await O.values(a, 'edit'); await O.snap(a, `${k}-edit`); await O.leave3(a, 'edit', 'cancel', null, `${k}-edit-x`);
                const v = await O.reviewer(c, SP[k], s); o.reviewer = flat(((await O.snap(v, `${k}-reviewer`)).s.text.main || '').match(/Review Schedule[\s\S]{0,300}/)?.[0], 300); o.reviewerBoxes = await v.page.locator('main input[type="text"], .pkp_form input[type="text"]').evaluateAll((e) => e.map((x) => `${x.id.replace(/-\w+$/, '')}=${x.value}`)); 
            } finally { await O.closeAll(); own.close(); }
        });
    });

    // ========================================================================================= int
    if (on('int')) await part('int', async () => {
        const IR = (g) => [g, 'Innerly', ['internalReviewer']]; const c = await context('i', {...STAFF, rA: IR('Ada'), rB: IR('Ben'), rC: IR('Cleo')}, {review: WEEKS});
        const s = await submission(c, 's', {decisions: ['sendInternalReview'], participants: TEAM(c), reviewRounds: [{stage: 'internal', files: [FILE], reviewers: on1(c, [['rA'], ['rB', 'accepted'], ['rC', 'declined']])}]});
        const a = await actor(c.u.se, c.J);
        await sect('edit', async (o) => { await openWf(a, s); await open(a, c.name.rB, 'edit'); o.window = await read(a, 'edit'); await type(a, 'edit', 'responseDueDate', day(30)); await type(a, 'edit', 'reviewDueDate', day(10)); o.inverted = await send(a, 'edit', 'inverted', {expectFail: true}); await type(a, 'edit', 'responseDueDate', day(-10)); await type(a, 'edit', 'reviewDueDate', day(-3)); await W(a, 'edit').locator('input[name^="selectedFiles"]').first().uncheck(); await sleep(400); o.warning = (await read(a, 'edit')).noFiles; o.sent = await send(a, 'edit', 'edit'); o.mails = brief(await mails(mail(c.u.rB), o.sent.since)); o.row = await rowText(a, c.name.rB); });
        await sect('remind', async (o) => { await openWf(a, s); await open(a, c.name.rB, 'remind'); o.window = await read(a, 'remind'); o.sent = await send(a, 'remind', 'remind'); o.mails = brief(await mails(mail(c.u.rB), o.sent.since)); o.history = await history(a, c.name.rB, 'remind-history'); });
        await sect('resend', async (o) => { await openWf(a, s); await open(a, c.name.rC, 'resend'); o.window = await read(a, 'resend'); o.sent = await send(a, 'resend', 'resend'); o.mails = brief(await mails(mail(c.u.rC), o.sent.since)); o.row = await rowText(a, c.name.rC); });
        await sect('log', async (o) => Object.assign(o, await activityLog(a, s, 'log')));
    });
    kit.note(`k3.js ${PARTS.join(',')} run ${K.RUN} done on ${app.name}`);
});
