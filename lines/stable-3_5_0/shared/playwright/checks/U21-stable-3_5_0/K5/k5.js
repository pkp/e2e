// U21 on stable-3_5_0, claim check K5 (2026-12-23): who is emailed, assigned and given a task when a submission goes in, the comments'
// discussion, the Activity Log, DOIs, the "Emails" settings, what a cancelled draft leaves, the step panels other features own.
// Spec: lines/stable-3_5_0/docs/specs/U21-submission-wizard.md, "Side effects", "Settings" (acknowledgement, author screening),
// "Cross-feature interactions", register A12 A17 OMP2 OPS5 OPS6 OPS10, the retired A8, notes v12, v14. Records; asserts nothing.
//
// Run per app, each PART in a call of its own, everything twice (PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U21-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=ack bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U21-stable-3_5_0/K5/k5.js        (omp, ops; s2)
// PART (comma list, default all); the cases of a part run several at once, POOL (default 4) browsers sets:
//   settings  the "Emails" screen: each choice saved and reopened, the copies, a list of two addresses with and without a space, a change left
//             unsaved; a journal as the 3.3 upgrade leaves it (its stored empty value written by SQL), then a submission to it
//   ack       To / Cc / Bcc per choice, with a second author, a contributor and the copies; an editorial submitter; a manager who submits
//             as "Author"; the address list typed with a space
//   assign    v12, A8, OPS10: editors ticked on screen under a section (series) and a category; one of them disabled; the only one disabled;
//             a category's editor alone
//   already   A17, OPS6, OPS10: editors on the draft before the submit; every role's mailbox and Tasks; the notification choices
//   comments  v14: the discussion, its participants, their mail and Tasks, the log; the acknowledgement off; no comment; the wizard in French
//   dois      a preprint server's DOI settings, and a journal's and a press's as the control
//   rest      a cancelled draft's rows and mail; the "Upload Files" and "Reviewer Suggestions" panels; a galley's row; the list; where a submission arrives
// CASES=<case,…> runs those cases of one part and records facts-<part>-<first case>.
// Every part seeds its own scratch contexts (tag prefix u21v5k5). ../K4/lib.js holds the wizard helpers; no other script or file is read.
// Outputs: .reports/U21-stable-3_5_0/ccK5/facts-<part>-<run>-<app>.json and <part>-<case>-<nn>-<name>-<run>-<app>. Never in CI.
const path = require('path');
const {forEachApp, record, note, idle, sql, tag, loc} = require('../../../probe');
const {kit, T, sleep, flat, rel, RELATION_NONE} = require('../K4/lib.js');

const ALL = ['settings', 'ack', 'assign', 'already', 'comments', 'dois', 'rest'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const CASES = process.env.CASES ? process.env.CASES.split(',') : null;
const POOL = Number(process.env.POOL || 4);
const ROOT = path.resolve(__dirname, '../../../../../../..');
const rootPage = (n) => require(path.join(ROOT, 'shared/playwright/pages', n));
const linePage = (n) => require(path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages', n));
const ASSOC_SUBMISSION = 1048585;

forEachApp(async (app) => {
    const K = kit(app);
    const {isOJS, isOMP, isOPS, ED, user} = K;
    const log = (...a) => console.log(`[k5 ${process.env.PROBE_RUN} ${app.name}]`, ...a);
    const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name];
    const EDITOR = {ojs: 'Journal editor', omp: 'Press editor'}[app.name];

    async function part(name, cases) {
        if (!PARTS.includes(name)) return;
        const F = {}, file = `facts-${name}${CASES ? `-${CASES[0]}` : ''}`;
        const run = async ([k, f]) => {
            const open = [];
            const sess = async (u, ctx) => { const S = await K.session(u, ctx, `${name}-${k}`); S.n = open.length * 30; open.push(S); return S; };
            const t0 = Date.now(), o = {};
            try { await f(sess, o); } catch (e) {
                o.ERROR = flat(e.stack || e.message, 900);
                log(`${name}.${k} ERROR ${flat(e.message, 300)}`);
                for (const S of open) await S.snap('ERROR').catch(() => {});
            }
            o.browserDialogs = open.flatMap((S) => S.dialogs);
            o.crashes = open.flatMap((S) => S.errors);
            for (const S of open) await S.close().catch(() => {});
            F[k] = o; record(file, F);
            log(`${name}.${k} ${Math.round((Date.now() - t0) / 1000)} s`);
        };
        const queue = Object.entries(cases).filter(([k, f]) => f && (!CASES || CASES.includes(k)));
        await Promise.all(Array.from({length: Math.min(POOL, queue.length)}, async (_, i) => { await sleep(i * 1500); while (queue.length) await run(queue.shift()); }));
        record(file, F);
        note(`k5.js ran part ${name}${CASES ? ` (cases ${CASES.join(',')})` : ''} on ${app.name} (${process.env.PROBE_RUN})`);
    }

    // ---- seeds
    async function newContext(k, {users, sections, context = {}, ...extra}) {
        const t = tag(`u21v5k5${k}`);
        const body = {tag: t, context: {name: `U21 K5 ${k} ${t}`, contactName: 'K5 Contact', contactEmail: `${t}c@mail.test`, ...context}, users: users(t), ...extra};
        if (isOJS) body.sections = sections || [{abbrev: 'ART', title: 'Articles'}];
        if (isOPS) body.sections = (sections || [{abbrev: 'PRE', title: 'Preprints', path: 'preprints'}]).map((s) => ({wordCount: 0, ...s})); // see K4/lib.js
        const C = await app.api.createContext(body);
        return {t, ctx: C.path || t, id: C.contextId, u: (x) => `${t}${x}`, m: (x) => `${t}${x}@mail.test`};
    }
    const people = (t) => [user(t, 'au', ['author'], 'Ada', 'Author'), user(t, 'mg', ['manager'], 'Mona', 'Manager')];
    const seed = async (C, k, submitter, extra = {}) => {
        const title = `K5 ${k} ${C.t}`;
        const D = await app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter: C.u(submitter), title, submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]}), ...extra});
        return {id: D.submissionId, title};
    };

    // ---- reads
    const mails = async (to, since) => { // oldest first; Bcc is the envelope's, as Mailpit keeps it
        const r = await app.mail._search({to, since}), out = [];
        const list = (x) => (x || []).map((a) => a.Address);
        for (const m of (r.messages || []).slice().reverse()) out.push({subject: m.Subject, from: m.From && `${m.From.Name} <${m.From.Address}>`, to: list(m.To), cc: list(m.Cc), bcc: list(m.Bcc), text: flat((await app.mail.fullMessage(m.ID)).Text, 700)});
        return out;
    };
    const mailboxes = async (C, keys, since) => { // the managers' or the author's mail bounds the wait, then three quiet seconds
        await sleep(4000);
        const o = {};
        for (const k of keys) o[k] = await mails(k.includes('@') ? k : C.m(k), since);
        return o;
    };
    const stored = (id) => sql(app, `SELECT submission_progress, date_submitted, stage_id, status FROM submissions WHERE submission_id = ${id}`).trim();
    const panel = async (S, id) => {
        const {ParticipantsPanel} = linePage('StageParticipantsPages.js');
        const x = new ParticipantsPanel(S.page, S.ctx);
        await x.goto(id); await idle(S.page); await sleep(800);
        return x;
    };
    const participants = async (S, id, name) => { const rows = await (await panel(S, id)).rowLines(); const {id: snap} = await S.snap(name); return {snap, rows}; };
    const assign = async (S, id, label, name) => {
        const w = await (await panel(S, id)).openAssign();
        const offered = await w.roleOptions();
        await w.chooseRole(label); await w.search(''); await w.choosePerson(name); await w.ok();
        return {role: label, offered};
    };
    const account = async (S, username, name, action) => { // Settings › Users & Roles: "Disable User", "OK"
        const {UsersListPage, DisableUserWindow} = rootPage('UsersManagementPages.js');
        const list = new UsersListPage(S.page, S.ctx);
        await list.goto(); await list.search(username);
        await list.chooseAction(list.row(name), `${action} User`);
        await new DisableUserWindow(S.page, `${action} ${name}`).expectOpen().catch(() => {});
        await S.page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click();
        await sleep(2000); await idle(S.page);
        return sql(app, `SELECT disabled FROM users WHERE username = '${username}'`).trim();
    };
    const tasks = async (S, name = 'tasks', where = 'editorial') => {
        const {TasksPanel} = linePage('NotificationsPages.js');
        await S.page.goto('about:blank');
        await S.page.goto(S.url(`/dashboard/${where}`)); await idle(S.page);
        const x = new TasksPanel(S.page);
        await x.open(); await sleep(600);
        const {id} = await S.snap(name);
        return {snap: id, rows: await x.rowTexts()};
    };
    const tasksOf = async (sess, C, keys, o) => { for (const k of keys) { const V = await sess(k === 'admin' ? 'admin' : C.u(k), C.ctx); const r = await tasks(V, `tasks-${k}`, ['au', 'a2'].includes(k) ? 'mySubmissions' : 'editorial'); o[k] = {snap: r.snap, rows: r.rows.filter((x) => x.includes(C.t))}; } return o; };
    const listed = async (S, list, view, title) => {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/${list}${view ? `?currentViewId=${view}` : ''}`)); await idle(p); await sleep(1000);
        const {id} = await S.snap(`list-${list}-${view || 'default'}`);
        return {snap: id, h1: flat(await p.locator('h1').first().innerText().catch(() => null), 80), row: (await p.getByRole('row').filter({hasText: title}).allInnerTexts()).map((x) => flat(x, 200))};
    };
    const openWork = async (S, list, id, menu) => {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/${list}?workflowSubmissionId=${id}${menu ? `&workflowMenuKey=${menu}` : ''}`)); await idle(p); await sleep(1500);
    };
    // the first stage's discussions list, and the window of the row named `title`
    const discussion = async (S, list, id, title, name) => {
        const p = S.page;
        await openWork(S, list, id, isOPS ? (list === 'mySubmissions' ? 'publication_discussions' : 'workflow_5') : (list === 'mySubmissions' ? null : 'workflow_1'));
        const {id: snap, s} = await S.snap(`${name}-list`);
        const text = flat(s.text && s.text.dialog, 6000) || '';
        const i = text.search(/(Pre-Review )?Discussions\s+Add discussion/);
        const o = {snap, list: i < 0 ? null : text.slice(i, i + 330), rows: (await p.locator('[role="dialog"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 160))};
        const row = p.locator('[role="dialog"] tr.gridRow').filter({hasText: title});
        if (title && await row.count()) {
            await row.first().locator('a').filter({hasText: title}).first().click();
            await p.getByRole('dialog').last().getByText('Participants', {exact: true}).first().waitFor({timeout: T}).catch(() => {});
            await idle(p); await sleep(1200);
            const w = await S.snap(`${name}-window`);
            o.window = {snap: w.id, text: flat(w.s.text && w.s.text.dialog, 900)};
        }
        return o;
    };
    const logLines = async (S, id) => {
        const p = S.page;
        await openWork(S, 'editorial', id);
        await p.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
        const top = p.getByRole('dialog').last();
        await top.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(p); await sleep(800);
        const {id: snap} = await S.snap('activity-log');
        return {snap, lines: await top.locator('tr.gridRow').evaluateAll((rows) => rows.map((tr) => { const c = tr.cloneNode(true); c.querySelectorAll('script, a.show_extras').forEach((e) => e.remove()); return [...c.querySelectorAll('td')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()).join(' | '); }))};
    };

    async function addContributor(S, given, family, email) { // on the open "Contributors" step; the seed has no contributors on this version
        const p = S.page;
        await p.getByRole('button', {name: 'Add Contributor', exact: true}).click();
        const f = p.locator('[data-cy="active-modal"]').last();
        await f.getByRole('textbox', {name: /^Given Name/}).first().fill(given); await f.getByRole('textbox', {name: /^Family Name/}).first().fill(family);
        await f.getByRole('textbox', {name: /^Email/}).fill(email); await f.getByRole('combobox', {name: /^Country/}).selectOption({label: 'Iceland'});
        const r = f.getByRole('checkbox', {name: 'Author', exact: true}).or(f.getByRole('radio', {name: 'Author', exact: true})); if (await r.count()) await r.first().check();
        await f.getByRole('button', {name: 'Save', exact: true}).click();
        await p.locator('.listPanel--contributor').getByText(`${given} ${family}`).first().waitFor({timeout: 45_000}); await idle(p).catch(() => {}); await sleep(800);
    }
    // ---- the wizard, from its address to "Review" and "Submit"; what goes in on the comments' step
    async function submit(S, id, {comment, category, series, copyright, contributors, name = 'submit'} = {}) {
        const p = S.page, o = {};
        await K.open(S, id);
        const step = async (label) => { for (let i = 0; i < 8 && (await K.curStep(p)) !== label; i++) { if ((await K.curStep(p)) === 'Details') await K.abstractIfEmpty(p); await K.next(p); } };
        if (contributors) { await step('Contributors'); await sleep(1200); for (const c of contributors) await addContributor(S, ...c); o.contributors = flat(await p.locator('.listPanel--contributor').innerText(), 400); }
        await step(ED); await sleep(1500);
        if (series) { const r = p.getByRole('radio', {name: series, exact: true}); if (await r.count()) await r.check(); else await p.locator('select[name="seriesId"], select[id*="seriesId"]').first().selectOption({label: series}); }
        if (category) { const b = p.getByRole('checkbox', {name: category, exact: true}); await b.check(); o.category = await b.isChecked(); }
        if (comment) await K.typeRich(p, K.COMMENTS, comment);
        if (isOPS) await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check();
        await sleep(500);
        o.boxTitle = flat(await p.locator('.pkpStep:not([hidden]) h2, .pkpStep:not([hidden]) h3').allInnerTexts().then((x) => x.join(' / ')).catch(() => ''), 300);
        await K.goOn(p, 'Review'); // "Reviewer Suggestions" may stand between the two
        if (copyright) { await p.getByRole('checkbox', {name: /I agree to the copyright statement/}).check(); await sleep(400); }
        o.since = new Date(Date.now() - 1000);
        const r = await K.pressSubmit(S, name);
        Object.assign(o, {complete: r.complete, text: r.text, sent: r.sent, snap: r.snap, stored: stored(id), crashes: r.crashes});
        return o;
    }

    // ---- settings, on screen
    const emails = (S) => { const {WorkflowEmailsSettingsPage} = linePage('EmailsPages.js'); return new WorkflowEmailsSettingsPage(S.page, S.ctx); };
    const radiosOf = async (P, name) => (await P.radios(name).evaluateAll((els) => els.map((i) => `${i.checked ? '*' : ''}${((i.closest('label') || {}).textContent || '').replace(/\s+/g, ' ').trim()}`)));
    const choice = (P, label) => P.field('submissionAcknowledgement').getByRole('radio', {name: label, exact: true}); // a preprint server has a second group with the same words
    const readEmails = async (P) => ({confirmation: await radiosOf(P, 'submissionAcknowledgement'), contact: await radiosOf(P, 'copySubmissionAckPrimaryContact'), anyone: await P.notifyAnyoneBox().isVisible() ? await P.notifyAnyoneBox().inputValue() : null});
    const setting = (C, name) => { const t = app.contextTables; return sql(app, `SELECT '[' || COALESCE(setting_value, 'NULL') || ']' FROM ${t.settings} WHERE ${t.id} = ${C.id} AND setting_name = '${name}'`).trim(); };
    const OFF = 'Do not send an email.', AUTHOR = 'Send an email to the submitting author only.', EVERY = 'Send an email to all authors.';
    const manageLists = async (S) => {
        const {ManageEmailsPage} = linePage('EmailsPages.js');
        const m = new ManageEmailsPage(S.page, S.ctx);
        await m.goto(); const names = await m.rowNames();
        const {id} = await S.snap('manage-emails');
        return {snap: id, count: names.length, acknowledgement: names.filter((n) => /confirmation|acknowledg/i.test(n))};
    };

    await part('settings', {
        async choices(sess, o) {
            const C = await newContext('sc', {users: people});
            const S = await sess(C.u('mg'), C.ctx), P = emails(S), p = S.page;
            await P.goto(); o.fresh = await readEmails(P); await S.snap('fresh', o.fresh);
            o.help = {confirmation: flat(await P.field('submissionAcknowledgement').innerText(), 500), contact: flat(await P.field('copySubmissionAckPrimaryContact').innerText(), 400), anyone: flat(await P.field('copySubmissionAckAddress').innerText(), 400)};
            await loc(p, 'Emails settings: "Notify Anyone"', P.notifyAnyoneBox());
            o.saved = {};
            for (const c of [AUTHOR, OFF, EVERY]) {
                await choice(P, c).check(); await sleep(300);
                const x = {offeredNow: await readEmails(P)};
                await P.save(); x.atOnce = await readEmails(P); await P.reload(); x.reloaded = await readEmails(P); x.stored = setting(C, 'submissionAcknowledgement');
                x.snap = (await S.snap(`saved-${c === OFF ? 'off' : c === EVERY ? 'all' : 'author'}`, x)).id; x.manage = c === EVERY ? undefined : await manageLists(S); await P.goto();
                o.saved[c] = x;
            }
            for (const v of ['yes', 'no']) {
                const r = P.field('copySubmissionAckPrimaryContact').getByRole('radio', {name: v === 'yes' ? /^Yes/ : /^No/});
                await r.check(); await P.save(); await P.reload(); o[`contact_${v}`] = (await readEmails(P)).contact;
            }
            // two addresses, together with another change on the same screen
            const two = [`${C.t}x1@mail.test`, `${C.t}x2@mail.test`];
            for (const [k, value] of [['list', two.join(',')], ['listSpace', two.join(', ')], ['one', two[0]]]) {
                await choice(P, k === 'one' ? EVERY : AUTHOR).check(); await P.notifyAnyoneBox().fill(value);
                const x = {typed: value, status: await P.pressSave()}; await idle(p); await sleep(700);
                x.error = (await P.fieldError('copySubmissionAckAddress').allInnerTexts()).map((y) => flat(y)); x.footer = flat(await P.footer().innerText().catch(() => ''));
                x.snap = (await S.snap(`anyone-${k}`, x)).id;
                await P.reload(); x.reloaded = await readEmails(P); x.stored = setting(C, 'copySubmissionAckAddress');
                o[k] = x;
                await choice(P, EVERY).check(); await P.notifyAnyoneBox().fill(''); await P.save(); await P.reload();
            }
            // left with a change unsaved
            await choice(P, OFF).check(); await sleep(300);
            const n = S.dialogs.length;
            await p.goto(S.url('/dashboard/editorial')); await idle(p);
            o.left = {url: rel(p.url()), dialogs: S.dialogs.slice(n)}; await P.goto(); o.left.after = await readEmails(P);
        },
        async upgraded(sess, o) { // A12: the row the 3.3 upgrade leaves for a disabled acknowledgement
            const C = await newContext('su', {users: people}), t = app.contextTables;
            sql(app, `DELETE FROM ${t.settings} WHERE ${t.id} = ${C.id} AND setting_name = 'submissionAcknowledgement'`);
            sql(app, `INSERT INTO ${t.settings} (${t.id}, setting_name, setting_value) VALUES (${C.id}, 'submissionAcknowledgement', '')`);
            const S = await sess(C.u('mg'), C.ctx), P = emails(S);
            await P.goto(); o.opened = await readEmails(P); o.snap = (await S.snap('opened', o.opened)).id; o.manage = await manageLists(S);
            const A = await sess(C.u('au'), C.ctx);
            const one = await seed(C, 'up1', 'au'); o.first = await submit(A, one.id, {name: 'first'}); o.firstMail = await mailboxes(C, ['au', 'mg'], o.first.since);
            await P.goto(); await P.save(); await P.reload(); o.savedAgain = {...(await readEmails(P)), stored: setting(C, 'submissionAcknowledgement')}; await S.snap('saved-again', o.savedAgain);
            const two = await seed(C, 'up2', 'au'); o.second = await submit(A, two.id, {name: 'second'}); o.secondMail = await mailboxes(C, ['au', 'mg'], o.second.since);
            await P.goto(); await choice(P, OFF).check(); await P.save(); await P.reload(); o.offPicked = {...(await readEmails(P)), stored: setting(C, 'submissionAcknowledgement')}; o.offManage = await manageLists(S);
        },
    });

    // ================================================================== ack
    const copies = (t, n = isOMP ? 1 : 2) => ({copySubmissionAckPrimaryContact: true, copySubmissionAckAddress: [`${t}x1@mail.test`, `${t}x2@mail.test`].slice(0, n).join(',')});
    // the draft: Ada submits, a second Author is on it and on the contributors' list, Cora and Dina have no account
    const ackCase = (setting_) => async (sess, o) => {
        const C = await newContext('a', {users: (t) => [...people(t), user(t, 'a2', ['author'], 'Olga', 'Other')]});
        const S = await sess(C.u('mg'), C.ctx);
        if (setting_) { // saved on screen
            const P = emails(S), k = copies(C.t); await P.goto(); await choice(P, setting_).check(); await sleep(300);
            o.boxes = await readEmails(P);
            if (await P.notifyAnyoneBox().isVisible()) { await P.field('copySubmissionAckPrimaryContact').getByRole('radio', {name: /^Yes/}).check(); await P.notifyAnyoneBox().fill(k.copySubmissionAckAddress); }
            await P.save(); await P.reload(); o.set = await readEmails(P);
        }
        const D = await seed(C, 'k', 'au', {participants: [{username: C.u('a2'), role: 'author'}]});
        const A = await sess(C.u('au'), C.ctx);
        o.submitted = await submit(A, D.id, {contributors: [['Cora', 'Contributor', C.m('co')], ['Dina', 'Second', C.m('di')], ['Olga', 'Other', C.m('a2')]]}); o.id = D.id;
        o.mail = await mailboxes(C, ['au', 'a2', 'co', 'di', 'c', 'x1', 'x2', 'mg'], o.submitted.since);
    };
    await part('ack', {
        fresh: ackCase(null),
        all: ackCase(EVERY),
        submitting: ackCase(AUTHOR),
        off: ackCase(OFF),
        async editorial(sess, o) { // "Submit As" an editorial role, with a contributor, comments and the copies on
            const role = isOPS ? 'manager' : 'editor';
            const C = await newContext('e', {users: (t) => [...people(t), user(t, 'ea', [role, 'author'], 'Edna', 'Editor')]});
            const M = await sess(C.u('mg'), C.ctx), P = emails(M); await P.goto();
            await P.field('copySubmissionAckPrimaryContact').getByRole('radio', {name: /^Yes/}).check(); await P.notifyAnyoneBox().fill(C.m('x1')); await P.save();
            const S = await sess(C.u('ea'), C.ctx), p = S.page;
            for (const [k, pick] of [['asEditor', /editor|manager/i], ['asAuthor', /^Author/]]) {
                const x = {}, st = await K.start(S, `K5 ${k} ${C.t}`, {role: pick, name: `${k}-start`}); x.offered = st.radios.filter((r) => r.group === 'userGroupId').map((r) => r.label);
                await K.loaded(p); await K.next(p).catch(() => {});
                if (isOPS) await K.addGalley(S, 'PDF'); else await K.uploadFile(p);
                await K.next(p); await sleep(1200);
                await addContributor(S, 'Cora', 'Contributor', C.m(`co${k.toLowerCase()}`));
                x.contributors = flat(await p.locator('.listPanel--contributor').innerText(), 300);
                x.submitted = await submit(S, st.id, {comment: `Note from ${k}.`, name: `${k}-submit`}); x.id = st.id;
                x.mail = await mailboxes(C, ['ea', `co${k.toLowerCase()}`, 'c', 'x1', 'mg'], x.submitted.since);
                x.discussion = await discussion(M, 'editorial', st.id, x.mail.ea.map((m) => m.subject).find((s) => /comments|cover note/i.test(s)) || (isOMP ? 'Cover Note to Editor' : isOPS ? 'Comments for the Moderator' : 'Comments for the Editor'), k);
                x.participants = await participants(M, st.id, `${k}-participants`);
                o[k] = x;
            }
        },
        async space(sess, o) { // "a, b" as people type it, where the screen takes it
            const C = await newContext('p', {users: people});
            const S = await sess(C.u('mg'), C.ctx), P = emails(S); await P.goto();
            await P.notifyAnyoneBox().fill(`${C.m('x1')}, ${C.m('x2')}`); o.status = await P.pressSave(); await idle(S.page); await sleep(600);
            o.error = (await P.fieldError('copySubmissionAckAddress').allInnerTexts()).map((y) => flat(y)); await P.reload(); o.set = await readEmails(P);
            const D = await seed(C, 'k', 'au'), A = await sess(C.u('au'), C.ctx);
            o.submitted = await submit(A, D.id); o.mail = await mailboxes(C, ['au', 'x1', 'x2', 'mg'], o.submitted.since);
        },
    });

    // ================================================================== assign
    const SERIES = 'Alpha series', SECTION = isOPS ? 'Preprints' : 'Articles';
    const boxesOf = (l) => l.evaluateAll((els) => els.map((e) => `${e.checked ? '*' : ''}${((e.closest('label') || (e.id && document.querySelector(`label[for="${e.id}"]`)) || {}).innerText || '').replace(/\s+/g, ' ').trim()}`));
    async function tickSection(M, names) { // [[person, role], …] under the section's (series') "Editorial Assignments"
        const {SectionsTab} = rootPage('SectionsPages.js');
        const tab = new SectionsTab(M.page, M.ctx, isOMP ? {tab: 'Series'} : {});
        await tab.goto(); const w = await tab.openEdit(isOMP ? SERIES : SECTION);
        const o = {offered: await boxesOf(w.assignmentBoxes())};
        for (const [n, r] of names) await w.checkbox(`Assign ${n} as ${r}`).check();
        o.snap = (await M.snap('section-window', o)).id;
        const r = await w.save(); await sleep(1500); await idle(M.page); o.status = r.status();
        await tab.goto(); o.grid = flat(await tab.grid().innerText(), 400);
        return o;
    }
    async function addCategory(M, name, names) { // the older "Add Category" window
        const p = M.page;
        await p.goto('about:blank'); await p.goto(M.url('/management/settings/context')); await idle(p);
        await p.locator('#categories-button').click(); await p.locator('#categoriesContainer table').first().waitFor({timeout: T}); await idle(p);
        await p.locator('#categoriesContainer').getByRole('link', {name: 'Add Category', exact: true}).click();
        const f = p.locator('form#categoryForm'); await f.locator('[name="name[en]"]').waitFor({timeout: T}); await idle(p); await sleep(500);
        const o = {offered: await boxesOf(f.locator('input[name^="subEditors"]')), hasPart: /Editorial Assignments/i.test(await f.innerText())};
        await f.locator('[name="name[en]"]').fill(name); await f.locator('[name="path"]').fill(name.toLowerCase());
        for (const [n, r] of names) await f.getByRole('checkbox', {name: `Assign ${n} as ${r}`, exact: true}).check();
        o.snap = (await M.snap('category-window', o)).id;
        const a = p.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('update-category'), {timeout: T});
        await f.getByRole('button', {name: 'OK', exact: true}).click(); o.status = (await a).status(); await idle(p); await sleep(800);
        return o;
    }
    const staff = (t) => [...people(t), user(t, 's1', ['sectionEditor'], 'Sena', 'Section'), user(t, 's2', ['sectionEditor'], 'Kari', 'Category'), user(t, 's3', ['sectionEditor'], 'Bodil', 'Both'), user(t, 's4', ['sectionEditor'], 'Nils', 'Nowhere'), ...(isOPS ? [] : [user(t, 'ed', ['editor'], 'Edna', 'Editor')])];
    const box = (k) => ({s1: ['Sena Section', SE], s2: ['Kari Category', SE], s3: ['Bodil Both', SE], ed: ['Edna Editor', EDITOR]}[k]);
    const seriesKey = isOMP ? {series: [{path: 'alpha', title: SERIES}]} : {};
    const everyone = ['au', 'mg', 's1', 's2', 's3', 's4', ...(isOPS ? [] : ['ed'])];
    async function arrival(sess, C, M, A, k, opts, readers = []) { // one submission and everything read of it
        const D = await seed(C, k, 'au'), x = {id: D.id, title: D.title};
        x.submitted = await submit(A, D.id, {series: isOMP ? SERIES : undefined, name: `${k}-submit`, ...opts});
        x.mail = await mailboxes(C, everyone, x.submitted.since);
        x.participants = await participants(M, D.id, `${k}-participants`);
        x.managerTasks = (await tasks(M, `${k}-mg-tasks`)).rows.filter((r) => r.includes(D.title));
        x.lists = {};
        for (const u of readers) { const V = await sess(C.u(u), C.ctx); x.lists[u] = await listed(V, 'editorial', 'assigned-to-me', D.title); if (!x.lists[u].row.length) x.lists[u].fallback = await listed(V, 'editorial', null, D.title); x.lists[u].tasks = (await tasks(V, `${k}-${u}-tasks`)).rows.filter((r) => r.includes(D.title)); }
        x.log = await logLines(M, D.id);
        return x;
    }
    await part('assign', {
        async both(sess, o) { // section: s1, s3 and the Editor; category: s2 and s3
            const C = await newContext('b', {users: staff, ...seriesKey, submitWithCategories: true}); o.contextId = C.id;
            const M = await sess(C.u('mg'), C.ctx), A = await sess(C.u('au'), C.ctx);
            o.section = await tickSection(M, [box('s1'), box('s3'), ...(isOPS ? [] : [box('ed')])]);
            o.category = await addCategory(M, 'Arts', isOPS ? [] : [box('s2'), box('s3')]);
            o.arrived = await arrival(sess, C, M, A, 'both', {category: 'Arts', comment: 'Hello editors.'}, ['s1', 's2', 's3', 's4']);
            o.discussion = await discussion(M, 'editorial', o.arrived.id, isOMP ? 'Cover Note to Editor' : isOPS ? 'Comments for the Moderator' : 'Comments for the Editor', 'both-discussion');
            o.disabled = await account(M, C.u('s1'), 'Sena Section', 'Disable');
            o.afterDisable = await arrival(sess, C, M, A, 'disabled', {}, []);
        },
        async onlyDisabled(sess, o) { // the section's one editor is disabled
            const C = await newContext('o', {users: staff, ...seriesKey});
            const M = await sess(C.u('mg'), C.ctx), A = await sess(C.u('au'), C.ctx);
            o.section = await tickSection(M, [box('s1')]);
            o.disabled = await account(M, C.u('s1'), 'Sena Section', 'Disable');
            o.arrived = await arrival(sess, C, M, A, 'only', {comment: 'Hello.'}, []);
        },
        categoryOnly: isOPS ? null : async (sess, o) => { // nobody under the section, one under the category
            const C = await newContext('k', {users: staff, ...seriesKey, submitWithCategories: true});
            const M = await sess(C.u('mg'), C.ctx), A = await sess(C.u('au'), C.ctx);
            o.category = await addCategory(M, 'Arts', [box('s2')]);
            o.arrived = await arrival(sess, C, M, A, 'catonly', {category: 'Arts'}, []);
        },
        noSeries: isOMP ? async (sess, o) => { // "None" as the series: the series' editors stay out
            const C = await newContext('n', {users: staff, ...seriesKey});
            const M = await sess(C.u('mg'), C.ctx), A = await sess(C.u('au'), C.ctx);
            o.section = await tickSection(M, [box('s1')]);
            o.arrived = await arrival(sess, C, M, A, 'none', {series: undefined}, []);
        } : null,
    });

    // ================================================================== already
    await part('already', {
        async roles(sess, o) { // one account per role; three managers with their own notification choices, one disabled
            const need = (x) => ({notifications: {notificationEditorAssignmentRequired: x}});
            const C = await newContext('r', {users: (t) => [...people(t), user(t, 'm2', ['manager'], 'Nora', 'Nomail', need({email: false})), user(t, 'm3', ['manager'], 'Una', 'Untick', need({enabled: false})), user(t, 'm4', ['manager'], 'Dora', 'Disabled', {disabled: true}),
                user(t, 's1', ['sectionEditor'], 'Sena', 'Section'), user(t, 's2', ['sectionEditor'], 'Quinn', 'Quiet', {notifications: {notificationSubmissionSubmitted: {email: false}}}), user(t, 's3', ['sectionEditor'], 'Idle', 'Editor'),
                ...(isOPS ? [] : [user(t, 'ed', ['editor'], 'Edna', 'Editor'), user(t, 'e2', ['editor'], 'Eve', 'Elsewhere'), user(t, 'pe', ['productionEditor'], 'Petra', 'Production'), user(t, 'fu', ['funding'], 'Fred', 'Funding'), user(t, 'ce', ['copyeditor'], 'Cleo', 'Copy'), user(t, 'rv', ['externalReviewer'], 'Rita', 'Reviewer')])]});
            const M = await sess(C.u('mg'), C.ctx), D = await seed(C, 'r', 'au');
            o.assigned = [await assign(M, D.id, SE, 'Sena Section'), await assign(M, D.id, SE, 'Quinn Quiet')];
            if (isOPS) o.assigned.push(await assign(M, D.id, o.assigned[0].offered.find((x) => /manager/i.test(x)), 'Mona Manager'));
            else o.assigned.push(await assign(M, D.id, EDITOR, 'Edna Editor'), await assign(M, D.id, o.assigned[0].offered.find((x) => /Funding/i.test(x)), 'Fred Funding'));
            o.before = await participants(M, D.id, 'before');
            const A = await sess(C.u('au'), C.ctx);
            o.submitted = await submit(A, D.id);
            const keys = ['au', 'mg', 'm2', 'm3', 'm4', 's1', 's2', 's3', ...(isOPS ? [] : ['ed', 'e2', 'pe', 'fu', 'ce', 'rv'])];
            o.mail = await mailboxes(C, keys, o.submitted.since);
            o.adminMail = (await app.mail._search({to: 'admin@mail.test', contains: C.t, since: o.submitted.since})).messages.map((m) => m.Subject);
            o.after = await participants(M, D.id, 'after');
            o.tasks = await tasksOf(sess, C, [...keys.filter((k) => !['m4', 'rv'].includes(k)), 'admin'], {});
            o.log = await logLines(M, D.id);
        },
    });

    // ================================================================== comments
    const DISC = isOMP ? 'Cover Note to Editor' : isOPS ? 'Comments for the Moderator' : 'Comments for the Editor';
    await part('comments', {
        async full(sess, o) {
            const q = (x) => ({notifications: {notificationNewQuery: x}});
            const C = await newContext('f', {copyrightNotice: '<p>Kone terms.</p>', users: (t) => [...people(t), user(t, 's1', ['sectionEditor'], 'Sena', 'Section'), user(t, 's2', ['sectionEditor'], 'Una', 'Untick', q({enabled: false})), user(t, 's3', ['sectionEditor'], 'Nora', 'Nomail', q({email: false})), user(t, 's4', ['sectionEditor'], 'Nils', 'Nowhere'), user(t, 'a2', ['author'], 'Olga', 'Other'),
                ...(isOPS ? [] : [user(t, 'ed', ['editor'], 'Edna', 'Editor'), user(t, 'fu', ['funding'], 'Fred', 'Funding'), user(t, 'ce', ['copyeditor'], 'Cleo', 'Copy')])]});
            const part_ = [['s1', 'sectionEditor'], ['s2', 'sectionEditor'], ['s3', 'sectionEditor'], ['a2', 'author'], ['mg', 'manager'], ...(isOPS ? [] : [['ed', 'editor'], ['fu', 'funding'], ['ce', 'copyeditor']])].map(([u, role]) => ({username: C.u(u), role}));
            const D = await seed(C, 'c', 'au', {participants: part_});
            const A = await sess(C.u('au'), C.ctx), M = await sess(C.u('mg'), C.ctx);
            o.before = await participants(M, D.id, 'before');
            o.submitted = await submit(A, D.id, {comment: 'A note to the editors.', copyright: true, contributors: [['Cora', 'Contributor', C.m('co')]]}); o.id = D.id;
            const keys = ['au', 'a2', 'co', 'mg', 's1', 's2', 's3', 's4', ...(isOPS ? [] : ['ed', 'fu', 'ce'])];
            o.mail = await mailboxes(C, keys, o.submitted.since);
            o.manager = await discussion(M, 'editorial', D.id, DISC, 'mg');
            o.author = await discussion(A, 'mySubmissions', D.id, DISC, 'au');
            const V = await sess(C.u('s1'), C.ctx); o.section = await discussion(V, 'editorial', D.id, DISC, 's1');
            o.tasks = await tasksOf(sess, C, keys.filter((k) => k !== 'co'), {});
            o.log = await logLines(M, D.id);
        },
        async ackOff(sess, o) { // nobody assigned, the acknowledgement off; and with the box left empty
            const C = await newContext('g', {users: people, submissionAcknowledgement: 'off', copyrightNotice: '<p>Kone terms.</p>'});
            const A = await sess(C.u('au'), C.ctx), M = await sess(C.u('mg'), C.ctx);
            for (const [k, comment] of [['typed', 'A note, acknowledgement off.'], ['empty', undefined]]) {
                const D = await seed(C, k, 'au'), x = {}; x.submitted = await submit(A, D.id, {comment, copyright: true, name: k});
                x.mail = await mailboxes(C, ['au', 'mg'], x.submitted.since); x.discussion = await discussion(M, 'editorial', D.id, DISC, k); o[k] = x;
            }
        },
        async french(sess, o) { // the wizard in French on a journal whose first language is English
            const C = await newContext('h', {context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: (t) => [...people(t), user(t, 's1', ['sectionEditor'], 'Sena', 'Section')]});
            const D = await seed(C, 'h', 'au', {participants: [{username: C.u('s1'), role: 'sectionEditor'}]});
            const A = await sess(C.u('au'), C.ctx), p = A.page;
            await p.goto(app.url(`/index.php/${C.ctx}/fr_CA/submission?id=${D.id}`)); await K.loaded(p); o.steps = [];
            const last = () => K.footer(p).locator('button').last();
            for (let i = 0; i < 7; i++) {
                const c = await K.curStep(p); o.steps.push(c);
                if (await p.locator(`#${K.COMMENTS}_ifr`).isVisible().catch(() => false)) { // the comments' step
                    await sleep(1500); await K.typeRich(p, K.COMMENTS, 'Une note.');
                    o.boxTitle = flat(await p.locator('.pkpStep:not([hidden])').filter({has: p.locator(`#${K.COMMENTS}_ifr`)}).innerText(), 1200); await A.snap('comments-step');
                    if (isOPS) await p.locator('input[type="radio"][name="relationStatus"]').first().check();
                }
                if (await p.locator('.submissionWizard__reviewPanel').first().isVisible().catch(() => false)) break;
                await last().click(); await sleep(2500); await idle(p).catch(() => {});
            }
            await p.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: T}).catch(() => {}); await sleep(800); await A.snap('review');
            o.button = flat(await last().innerText()); const since = new Date(Date.now() - 1000);
            await last().click(); const d = p.getByRole('dialog').last(); await d.waitFor({timeout: T}); o.question = flat(await d.innerText(), 400);
            await d.getByRole('button').filter({hasText: o.button}).last().click(); await sleep(4000); await idle(p); await A.snap('submitted'); o.stored = stored(D.id);
            o.mail = await mailboxes(C, ['au', 's1', 'mg'], since);
            o.title = sql(app, `SELECT n.title FROM notes n JOIN queries q ON q.query_id = n.assoc_id WHERE q.assoc_id = ${D.id}`).trim();
            const M = await sess(C.u('mg'), C.ctx); o.discussion = await discussion(M, 'editorial', D.id, o.title, 'fr');
        },
    });

    // ================================================================== dois
    const doiCase = (extra) => async (sess, o) => {
        const C = await newContext('d', {users: people, doiPrefix: '10.1234', ...extra}); o.settings = extra;
        const D = await seed(C, 'd', 'au'), A = await sess(C.u('au'), C.ctx), M = await sess(C.u('mg'), C.ctx), p = M.page;
        const {DoisPage, DoiSettings} = rootPage('DoisPages.js');
        const doiRows = () => sql(app, `SELECT doi, status FROM dois WHERE context_id = ${C.id} ORDER BY doi_id`).trim();
        o.before = doiRows(); o.submitted = await submit(A, D.id); o.after = doiRows();
        const page_ = new DoisPage(p, C.ctx); await page_.goto(); await sleep(800);
        const more = p.locator('main').getByRole('button', {name: /Show more details/i}).first(); if (await more.count()) { await more.click().catch(() => {}); await sleep(1200); }
        const {id, s} = await M.snap('dois-page'); o.page = {snap: id, text: flat(s.text.main, 900), boxes: await p.locator('main input[type="text"]').evaluateAll((els) => els.map((e) => e.value).filter(Boolean))};
        await p.goto('about:blank'); await p.goto(M.url('/management/settings/distribution#dois/doisSetup')); await idle(p); await sleep(1000); o.screen = (await M.snap('dois-settings')).id;
    };
    await part('dois', isOPS ? {
        production: doiCase({doiCreationTime: 'production', enabledDoiTypes: ['publication', 'representation']}),
        productionPreprintOnly: doiCase({doiCreationTime: 'production', enabledDoiTypes: ['publication']}),
        onPublication: doiCase({doiCreationTime: 'publication', enabledDoiTypes: ['publication', 'representation']}),
        never: doiCase({doiCreationTime: 'never', enabledDoiTypes: ['publication', 'representation']}),
        async fresh(sess, o) { // no DOI key at all: a new server
            const C = await newContext('d', {users: people}), D = await seed(C, 'd', 'au'), A = await sess(C.u('au'), C.ctx);
            o.submitted = await submit(A, D.id); o.after = sql(app, `SELECT doi, status FROM dois WHERE context_id = ${C.id}`).trim();
        },
    } : {copyediting: doiCase({doiCreationTime: 'copyediting', enabledDoiTypes: ['publication', 'representation']})});

    // ================================================================== rest
    const left = (id) => Object.fromEntries(Object.entries({
        submissions: `submissions WHERE submission_id = ${id}`, publications: `publications WHERE submission_id = ${id}`, files: `submission_files WHERE submission_id = ${id}`, assignments: `stage_assignments WHERE submission_id = ${id}`,
        discussions: `queries WHERE assoc_id = ${id} AND assoc_type = ${ASSOC_SUBMISSION}`, activityLog: `event_log WHERE assoc_id = ${id} AND assoc_type = ${ASSOC_SUBMISSION}`, emailLog: `email_log WHERE assoc_id = ${id} AND assoc_type = ${ASSOC_SUBMISSION}`, notifications: `notifications WHERE assoc_id = ${id} AND assoc_type = ${ASSOC_SUBMISSION}`,
    }).map(([k, q]) => [k, Number(sql(app, `SELECT count(*) FROM ${q}`).trim())]));
    await part('rest', {
        async cancel(sess, o) { // the author's "Cancel" (OPS: a manager's, OPS3); an editor on the draft
            const C = await newContext('x', {users: (t) => [...people(t), user(t, 's1', ['sectionEditor'], 'Sena', 'Section')]});
            const D = await seed(C, 'x', 'au');
            const M = await sess(C.u('mg'), C.ctx); o.assigned = await assign(M, D.id, SE, 'Sena Section');
            const S = isOPS ? M : await sess(C.u('au'), C.ctx), p = S.page; await K.openAt(S, D.id, 'Contributors'); await sleep(1200); await addContributor(S, 'Cora', 'Contributor', C.m('co')); await K.goOn(p, 'Review'); o.before = left(D.id);
            const files = sql(app, `SELECT file_id FROM submission_files WHERE submission_id = ${D.id}`).trim(); const since = new Date();
            await p.locator('#cancelSubmission').click(); const d = p.getByRole('dialog').last(); await d.waitFor(); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(3000); await idle(p);
            o.screen = {snap: (await S.snap('cancelled')).id, url: rel(p.url()), h1: flat(await p.locator('h1').first().innerText().catch(() => null))};
            o.after = left(D.id); o.fileRows = files ? sql(app, `SELECT count(*) FROM files WHERE file_id IN (${files.split('\n').join(',')})`).trim() : null;
            o.mail = await mailboxes(C, ['au', 'mg', 's1', 'co', 'c'], since);
        },
        ...(isOPS ? {async galley(sess, o) { // what a galley's row on "Upload Files" offers, and "Change File"
            const C = await newContext('g', {users: people}), A = await sess(C.u('au'), C.ctx), p = A.page, D = await seed(C, 'p', 'au');
            const rows = () => p.locator('.pkpStep:not([hidden]) tr.gridRow'); // the seed's galley came from the administrator, "Poster" from the author
            for (const whose of ['seeded', 'own']) {
                await K.openAt(A, D.id, 'Upload Files'); await sleep(1200); const x = o[whose] = {};
                if (whose === 'own') { await K.addGalley(A, 'Poster'); await K.openAt(A, D.id, 'Upload Files'); await sleep(1200); }
                const row = rows().filter({hasText: whose === 'own' ? 'Poster' : 'PDF'}).first(); x.row = flat(await row.innerText(), 200);
                await row.locator('a.show_extras').click(); await sleep(800); const acts = row.locator('xpath=following-sibling::tr[1]').locator('a:visible');
                x.offers = (await acts.allInnerTexts()).map((t) => flat(t, 60)); await A.snap(`${whose}-row`);
                await acts.filter({hasText: /^\s*Change File\s*$/}).click(); await sleep(2500); await idle(p); const s = await A.snap(`${whose}-change-file`); x.window = flat(s.s.text.dialog, 700);
            }
        }} : {}),
        async panels(sess, o) { // the file's row, the suggestions' step on and off, the draft's row, where the submission arrives
            for (const on of [true, false]) {
                if (isOPS && on) continue;
                const C = await newContext(on ? 'q' : 'w', {users: people, ...(isOPS ? {} : {review: {reviewerSuggestionEnabled: on}})}), x = o[on ? 'suggestionsOn' : 'suggestionsOff'] = {};
                const A = await sess(C.u('au'), C.ctx), p = A.page, D = await seed(C, 'p', 'au');
                x.steps = (await K.open(A, D.id)).rail; x.details = (await K.readStep(p)).flow.map((f) => flat(f, 80)); await A.snap('details');
                await K.abstractIfEmpty(p); await K.next(p); await sleep(1000); const u = await K.readStep(p); x.upload = {headings: u.headings, buttons: u.buttons, snap: (await A.snap('upload')).id};
                if (!isOPS) {
                    const row = p.locator('.listPanel__item--submissionFile'); x.added = await K.uploadFile(p); x.rows = (await row.allInnerTexts()).map((r) => flat(r, 200));
                    await row.first().getByRole('button', {name: /^Edit/}).click(); await sleep(1500); await idle(p); const e = await A.snap('file-edit'); x.edit = flat(e.s.text.dialog, 500);
                    await p.keyboard.press('Escape'); await sleep(1200); if (await p.locator('[data-cy="active-modal"]').count()) { await p.locator('[data-cy="active-modal"]').last().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1200); }
                    await row.first().getByRole('button', {name: /^Remove/}).click(); const d = p.getByRole('dialog').last(); await d.waitFor(); x.removeQuestion = flat(await d.innerText(), 300);
                    await d.getByRole('button').filter({hasText: /Yes|OK|Remove|Delete/}).first().click(); await sleep(1500); await idle(p); x.afterRemove = (await row.allInnerTexts()).map((r) => flat(r, 200)); await A.snap('file-removed');
                    await K.uploadFile(p); // a file again, for the submit below
                }
                await K.next(p); await sleep(1000); x.contributors = flat(await p.locator('.listPanel--contributor').innerText(), 300);
                if (on) { await K.goOn(p, 'Reviewer Suggestions'); await sleep(1000); x.suggestions = (await K.readStep(p)).buttons; await A.snap('suggestions'); }
                x.list = await listed(A, 'mySubmissions', 'incomplete-submissions', D.title);
                x.submitted = await submit(A, D.id); const M = await sess(C.u('mg'), C.ctx); await openWork(M, 'editorial', D.id);
                const w = await M.snap('arrived'); x.arrived = {url: rel(M.page.url()), text: flat(w.s.text.dialog, 260)};
            }
        },
    });
});
