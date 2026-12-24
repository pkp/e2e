// U21 claim check I1224a: the parts secondtab, disabled and cancel of i1224a.js, which requires this file (never run on its own; its
// header has the run lines). Grown from the 3.5 check's K4/k4.js. POOL (default 4) browsers at once.
//   secondtab  A6, Rule 14, row 6: the draft open in five tabs, submitted from one; "Submit" in the second, "Cancel" on "Review" and on
//              "Details" in two more, a Journal Manager's "Cancel" in a tab left open; the section closed while on "Review" (OJS, OPS);
//              OPS: the question a Preprint Server Manager gets
//   disabled   Rules 14, 14a, A34, A35, row 5: one leg per disabled account, with and without comments; two controls with nobody disabled
//   cancel     Rule 16, OPS3, row 6: the Author on "Details" and on "Review", "Delete Incomplete Submissions"; a Manager, the Site
//              Administrator, an assigned Section Editor
const path = require('path');
const {record, loc, idle, sql} = require('../../../probe');
const {kit, T, sleep, flat, rel, RELATION_NONE} = require('./lib-submit.js');

const POOL = Number(process.env.POOL || 4);
const ROOT = path.resolve(__dirname, '../../../../..');
const rootPage = (n) => require(path.join(ROOT, 'shared/playwright/pages', n));

module.exports = async function submitParts(app, {PARTS, CASES}) {
    const K = kit(app);
    const {isOJS, isOMP, isOPS, ED, user} = K;
    const log = (...a) => console.log(`[i1224a ${process.env.PROBE_RUN} ${app.name}]`, ...a);
    const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name];
    // One part: name → async (sess, o) => facts, POOL at a time, each in browsers of its own.
    async function part(name, cases) {
        if (!PARTS.includes(name)) return;
        const F = {};
        const file = `facts-${name}${CASES ? `-${CASES[0]}` : ''}`;
        const run = async ([k, f]) => {
            const open = [];
            const sess = async (u, ctx) => { const S = await K.session(u, ctx, `${name}-${k}`); S.n = open.length * 30; open.push(S); return S; };
            const t0 = Date.now(), o = {};
            try { Object.assign(o, await f(sess, o)); } catch (e) {
                o.ERROR = flat(e.stack || e.message, 900);
                log(`${name}.${k} ERROR ${flat(e.message, 300)}`);
                for (const S of open) await S.snap('ERROR').catch(() => {});
            }
            o.browserDialogs = open.flatMap((S) => S.dialogs);
            o.crashes = open.flatMap((S) => S.errors);
            for (const S of open) await S.close().catch(() => {});
            F[k] = o;
            record(file, F);
            log(`${name}.${k} ${Math.round((Date.now() - t0) / 1000)} s`);
        };
        const queue = Object.entries(cases).filter(([k, f]) => f && (!CASES || CASES.includes(k)));
        await Promise.all(Array.from({length: Math.min(POOL, queue.length)}, async (_, i) => { await sleep(i * 1500); while (queue.length) await run(queue.shift()); }));
        record(file, F);
    }
    const people = (t) => [user(t, 'au', ['author'], 'Ada', 'Author'), user(t, 'mg', ['manager'], 'Mona', 'Manager')];
    const comments = async (p, text) => { // typed on the comments' step, the wizard then on "Review"
        await K.toReviewFrom(p, ED);
        await K.typeRich(p, K.COMMENTS, text);
        if (isOPS) await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check();
        await K.next(p);
    };
    K.toReviewFrom = async (p, label) => { for (let i = 0; i < 8 && (await K.curStep(p)) !== label; i++) { if ((await K.curStep(p)) === 'Details') await K.abstractIfEmpty(p); await K.next(p); } };
    const stored = (id) => sql(app, `SELECT submission_progress, date_submitted, stage_id, status FROM submissions WHERE submission_id = ${id}`).trim();
    const logLines = async (S, id) => {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/editorial?workflowSubmissionId=${id}`)); await idle(p); await sleep(1200);
        await p.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
        await p.locator('[role="dialog"] tr.gridRow').first().waitFor({timeout: T}); await idle(p); await sleep(800);
        const lines = await p.locator('[role="dialog"] tr.gridRow').evaluateAll((rows) => rows.map((tr) => { const c = tr.cloneNode(true); c.querySelectorAll('script, a.show_extras').forEach((e) => e.remove()); return [...c.querySelectorAll('td')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()).join(' | '); }));
        const {id: snap} = await S.snap('activity-log');
        return {snap, lines: lines.filter((l) => !/metadata|Revision|uploaded/.test(l))};
    };
    const participants = async (S, id) => {
        const {ParticipantsPanel} = rootPage('StageParticipantsPages.js');
        const panel = new ParticipantsPanel(S.page, S.ctx);
        await panel.goto(id); await idle(S.page); await sleep(800);
        return panel;
    };
    const assign = async (S, id, role, name) => {
        const panel = await participants(S, id);
        const w = await panel.openAssign();
        const offered = await w.roleOptions();
        const label = role instanceof RegExp ? offered.find((x) => role.test(x)) : role;
        await w.chooseRole(label); await w.search(''); await w.choosePerson(name); await w.ok();
        const again = await participants(S, id);
        return {role: label, offered, rows: await again.rowLines()};
    };
    const account = async (S, username, name, action) => { // Settings › Users & Roles: "Disable User" / "Enable User", "OK"
        const {UsersListPage, DisableUserWindow} = rootPage('UsersManagementPages.js');
        const list = new UsersListPage(S.page, S.ctx);
        await list.goto(); await list.search(username);
        await list.chooseAction(list.row(name), `${action} User`);
        const win = new DisableUserWindow(S.page, `${action} ${name}`);
        await win.expectOpen().catch(() => {});
        const title = flat(await S.page.getByRole('dialog').last().innerText().catch(() => null), 200);
        await S.page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click();
        await sleep(2000); await idle(S.page);
        return {window: title, disabled: sql(app, `SELECT disabled FROM users WHERE username = '${username}'`).trim()};
    };
    const tasks = async (S, title) => {
        const {TasksPanel} = rootPage('NotificationsPages.js');
        await S.page.goto('about:blank');
        await S.page.goto(S.url('/dashboard/editorial')); await idle(S.page);
        if (!(await S.page.getByRole('button', {name: /^Tasks/}).count())) { await S.page.goto(S.url('/dashboard/mySubmissions')); await idle(S.page); } // an author has no editorial dashboard
        const t = new TasksPanel(S.page);
        await t.open(); await sleep(600);
        await S.snap('tasks');
        return (await t.rowTexts()).filter((x) => x.includes(title));
    };
    const listed = async (S, list, view, title) => {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/${list}?currentViewId=${view}`)); await idle(p); await sleep(1000);
        const {id} = await S.snap(`list-${list}-${view}`);
        return {snap: id, h1: flat(await p.locator('h1').first().innerText().catch(() => null), 80), row: (await p.getByRole('row').filter({hasText: title}).allInnerTexts()).map((x) => flat(x, 200))};
    };
    const workflow = async (S, list, id, menu, name) => {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/${list}?workflowSubmissionId=${id}${menu ? `&workflowMenuKey=${menu}` : ''}`)); await idle(p); await sleep(1500);
        const {id: snap, s} = await S.snap(name);
        const text = flat(s.text && s.text.dialog, 6000) || '';
        const i = text.search(/Tasks & Discussions Add|Tasks & Discussions/);
        return {snap, text: flat(text, 260), discussions: i < 0 ? null : text.slice(i, i + 500)};
    };

    const two = () => ({sections: [{abbrev: 'ALP', title: 'Alpha', ...(isOPS ? {path: 'alpha'} : {})}, {abbrev: 'BET', title: 'Beta', ...(isOPS ? {path: 'beta'} : {})}]});
    async function shut(M, how, title, series = false) { // on screen, by the manager
        const {SectionsTab} = rootPage('SectionsPages.js');
        const tab = new SectionsTab(M.page, M.ctx, series ? {tab: 'Series'} : {});
        await tab.goto();
        if (how === 'inactive') { const w = await tab.pressInactive(title); const text = flat(await w.root().innerText(), 300); const r = await tab.confirm(w); return {text, status: r.status()}; }
        const w = await tab.openEdit(title);
        const box = w.form().getByRole('checkbox', {name: /can only be submitted by|Only allow|editors and|allow authors to submit directly/i});
        const label = flat(await box.evaluate((b) => (b.labels[0] || {}).innerText));
        await box.setChecked(how === 'restricted'); const r = await w.save(); await sleep(1500);
        return {label, set: how === 'restricted', status: r.status()};
    }
    async function shutOnReview(sess, how, o) {
        const C = await K.newContext(`x${how[0]}`, {users: people, ...two()}); const D = await K.seed(C, 'x', `${C.t}au`, {section: 'ALP'});
        const S = await sess(`${C.t}au`, C.ctx), M = await sess(`${C.t}mg`, C.ctx);
        await K.openAt(S, D.id, 'Review');
        o.shut = await shut(M, how, 'Alpha');
        o.pressed = await K.pressSubmit(S, how);
        o.stored = stored(D.id);
        o.reloaded = (({status, text, links}) => ({status, text, links}))(await K.visit(S, S.wizard(D.id), `${how}-reloaded`));
        return o;
    }

    // ================================================================== secondtab
    const cancelIn = async (S, q, name) => { // "Cancel" and "OK" in a tab left open, then the step's neighbours
        await q.bringToFront(); const t0 = Date.now(), o = {step: await K.curStep(q)};
        await q.locator('#cancelSubmission').click(); await q.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(q);
        Object.assign(o, await K.state(q), {sent: S.brief(t0)}); await S.snap(name, o, q);
        return o;
    };
    await part('secondtab', {
        async tabs(sess, o) {
            const C = await K.newContext('st', {users: people}); const D = await K.seed(C, 't', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            const p2 = await p.context().newPage(); S.attach(p2);
            const p3 = await p.context().newPage(); S.attach(p3);
            const p4 = await p.context().newPage(); S.attach(p4);
            for (const [q, step] of [[p, 'Review'], [p2, 'Review'], [p3, 'Review'], [p4, 'Details']]) { await q.goto(S.wizard(D.id)); await K.loaded(q); await K.toReview2(q, step); }
            const M = await sess(`${C.t}mg`, C.ctx); await K.openAt(M, D.id, 'Review');
            await p.bringToFront(); o.first = (({complete, sent}) => ({complete, sent}))(await K.pressSubmit(S, 'tab1'));
            const since = new Date();
            const S2 = {...S, page: p2, snap: (n, f) => S.snap(n, f, p2)};
            await p2.bringToFront(); o.before = await K.state(p2); o.second = await K.pressSubmit(S2, 'tab2');
            await K.backTo(p2, ED); await K.next(p2); o.backAndContinue = await K.state(p2); await S.snap('tab2-again', o.backAndContinue, p2);
            await p2.reload(); await idle(p2); o.reloaded = flat(await p2.locator('main').first().innerText(), 200);
            o.cancelOnReview = await cancelIn(S, p3, 'tab3-cancel');
            o.cancelOnDetails = await cancelIn(S, p4, 'tab4-cancel');
            await K.toReview2(p4, 'Review'); await sleep(1500); o.detailsThenReview = await K.state(p4); await S.snap('tab4-review', o.detailsThenReview, p4);
            o.managerCancel = await cancelIn(M, M.page, 'manager-tab-cancel');
            o.stored = stored(D.id); await sleep(2000); o.mail = await K.mails(`${C.t}au@mail.test`, since);
            return o;
        },
        restricted: isOMP ? null : (sess, o) => shutOnReview(sess, 'restricted', o),
        inactive: isOMP ? null : (sess, o) => shutOnReview(sess, 'inactive', o),
        managerQuestion: !isOPS ? null : async (sess, o) => { // the question for whoever submitted as "Preprint Server manager"
            const C = await K.newContext('sq', {users: (t) => [...people(t), user(t, 'ma', ['manager', 'author'], 'Edna', 'Both')]});
            const S = await sess(`${C.t}ma`, C.ctx), p = S.page;
            Object.assign(o, {start: await K.start(S, `Manager question ${C.t}`, {role: /manager/i})}); await K.loaded(p);
            const W = require(path.join(ROOT, 'apps/ops/playwright/pages/SubmissionWizardPages.js')); // a manager's own draft has no file and no contributor
            await W.addGalleyFile(p); await K.toReview2(p, 'Contributors'); await W.addContributor(p, {givenName: 'Added', email: `${C.t}added@mail.test`});
            await K.toReview2(p, 'Review');
            o.review = await K.state(p); await S.snap('manager-review', o.review);
            if (await K.submitButton(p).isEnabled()) { await K.submitButton(p).click(); const d = K.confirmDialog(p); await d.waitFor(); o.question = flat(await d.innerText()); await S.snap('manager-question'); }
            return o;
        },
    });

    // ================================================================== disabled
    // who: the account to disable; role: its role in the "Assign" window; first/last: people assigned before and after it.
    const E = (k, role, given, family) => ({k, role, given, family});
    const legs = {
        control: {x: E('x', 'sectionEditor', 'Xena', 'Subject'), label: SE, disable: false, text: true},
        sectionNo: {x: E('x', 'sectionEditor', 'Xena', 'Subject'), label: SE, text: false},
        sectionYes: {x: E('x', 'sectionEditor', 'Xena', 'Subject'), label: SE, text: true, others: ['sectionEditor', SE], after: true},
        enabledAgain: {x: E('x', 'sectionEditor', 'Xena', 'Subject'), label: SE, text: true, enable: true},
        authorYes: {x: E('x', 'author', 'Xena', 'Subject'), label: 'Author', text: true, after: true},
        authorNo: {x: E('x', 'author', 'Xena', 'Subject'), label: 'Author', text: false},
        ...(isOPS ? {
            managerYes: {x: E('x', 'manager', 'Xena', 'Subject'), label: /manager/i, text: true},
            managerNo: {x: E('x', 'manager', 'Xena', 'Subject'), label: /manager/i, text: false},
            managerEnabled: {x: E('x', 'manager', 'Xena', 'Subject'), label: /manager/i, text: true, disable: false},
        } : {
            editorYes: {x: E('x', 'editor', 'Xena', 'Subject'), label: /^(Journal|Press) editor/i, text: true},
            editorNo: {x: E('x', 'editor', 'Xena', 'Subject'), label: /^(Journal|Press) editor/i, text: false},
            fundingYes: {x: E('x', 'funding', 'Xena', 'Subject'), label: /Funding/i, text: true, others: ['funding', /Funding/i], after: true},
            fundingNo: {x: E('x', 'funding', 'Xena', 'Subject'), label: /Funding/i, text: false},
            ...(isOJS ? {guestYes: {x: E('x', 'guestEditor', 'Xena', 'Subject'), label: 'Guest editor', text: true}, guestNo: {x: E('x', 'guestEditor', 'Xena', 'Subject'), label: 'Guest editor', text: false}} : {}),
            ownDraft: {x: E('x', 'editor', 'Xena', 'Subject'), own: true, text: true},
        }),
    };
    const legRun = (L) => async (sess, o) => {
        const C = await K.newContext('d', {copyrightNotice: '<p>Kone terms.</p>', users: (t) => [...people(t), user(t, 'x', [L.x.role], L.x.given, L.x.family),
            ...(L.others ? [user(t, 'f', [L.others[0]], 'Fred', 'First'), user(t, 'l', [L.others[0]], 'Lisa', 'Last')] : [])]});
        Object.assign(o, {leg: {role: L.x.role, comments: L.text}});
        const M = await sess(`${C.t}mg`, C.ctx);
        let D, S;
        if (L.own) { // the editor's own draft, made on screen under the editorial role
            const X = await sess(`${C.t}x`, C.ctx);
            D = {id: (await K.start(X, `Own ${C.t}`)).id, title: `Own ${C.t}`}; await K.loaded(X.page); await K.uploadFile(X.page); await sleep(1500);
            S = M;
        } else {
            D = await K.seed(C, 'd', `${C.t}au`);
            o.assigned = [];
            if (L.others) o.assigned.push(await assign(M, D.id, L.others[1], 'Fred First'));
            o.assigned.push(await assign(M, D.id, L.label, 'Xena Subject'));
            if (L.others) o.assigned.push(await assign(M, D.id, L.others[1], 'Lisa Last'));
            S = await sess(`${C.t}au`, C.ctx);
        }
        o.id = D.id;
        if (L.disable !== false) o.disable = await account(M, `${C.t}x`, 'Xena Subject', 'Disable');
        o.panelBefore = await (await participants(M, D.id)).rowLines(); await M.snap('participants-before');
        if (L.enable) o.enable = await account(M, `${C.t}x`, 'Xena Subject', 'Enable');
        const p = S.page;
        await K.open(S, D.id);
        if (L.text) await comments(p, 'A note to the editors.'); else await K.toReview2(p, 'Review');
        o.unticked = (({footer}) => footer)(await K.state(p));
        await p.getByRole('checkbox', {name: /I agree to the copyright statement/}).check(); await sleep(500);
        o.review = (({footer, banner, flagged}) => ({footer, banner, flagged}))(await K.state(p));
        o.storedBefore = stored(D.id);
        o.commentsStored = sql(app, `SELECT setting_value FROM submission_settings WHERE submission_id = ${D.id} AND setting_name = 'commentsForTheEditors'`).trim();
        const since = new Date(Date.now() - 1000);
        o.submitted = await K.pressSubmit(S, 'submit');
        if (!o.submitted.complete) {
            const t0 = Date.now();
            await K.backTo(p, ED); await K.next(p); o.backAndContinue = {...(await K.state(p)), sent: S.brief(t0)}; await S.snap('back-continue', o.backAndContinue);
        }
        o.again = (({status, url, text}) => ({status, url, text}))(await K.visit(S, S.wizard(D.id), 'address-again'));
        o.stored = stored(D.id);
        o.lists = {au: L.own ? null : await listed(S, 'mySubmissions', 'active', C.t), active: await listed(M, 'editorial', 'active', C.t), needsEditor: await listed(M, 'editorial', 'needs-editor', C.t)};
        o.workflow = await workflow(M, 'editorial', D.id, isOPS ? 'workflow_5' : 'workflow_1', 'workflow');
        o.panelAfter = await (await participants(M, D.id)).rowLines();
        if (!L.own) o.auWorkflow = await workflow(S, 'mySubmissions', D.id, isOPS ? 'publication_discussions' : null, 'au-workflow');
        o.log = await logLines(M, D.id);
        await sleep(3000);
        o.mail = {};
        for (const k of ['au', 'mg', 'x', ...(L.others ? ['f', 'l'] : [])]) o.mail[k] = await K.mails(`${C.t}${k}@mail.test`, since);
        o.tasks = await tasks(M, C.t);
        if (L.others) for (const k of ['f', 'l']) { const V = await sess(`${C.t}${k}`, C.ctx); o[`tasks_${k}`] = await tasks(V, ''); }
        o.rows = sql(app, `SELECT u.username, n.type, n.level FROM notifications n JOIN users u ON u.user_id = n.user_id WHERE u.username LIKE '${C.t}%' ORDER BY n.notification_id`).trim().split('\n').map((x) => x.replace(C.t, ''));
        if (L.after) { // the account enabled again: what waits for its owner
            await account(M, `${C.t}x`, 'Xena Subject', 'Enable');
            const V = await sess(`${C.t}x`, C.ctx); o.afterEnable = {tasks: await tasks(V, '')};
        }
        return o;
    };
    await part('disabled', Object.fromEntries(Object.entries(legs).map(([k, L]) => [k, legRun(L)])));
    // ================================================================== cancel
    const pressCancel = async (S, answer) => {
        const p = S.page, t0 = Date.now();
        await p.locator('#cancelSubmission').click();
        const d = p.getByRole('dialog').last(); await d.waitFor();
        const o = {question: flat(await d.innerText(), 400)};
        await d.getByRole('button', {name: answer, exact: true}).click(); await sleep(2500); await idle(p);
        return {...o, ...(await K.state(p)), sent: S.brief(t0)};
    };
    await part('cancel', {
        async author(sess, o) {
            const C = await K.newContext('ca', {users: people});
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            const since = new Date();
            for (const step of ['Details', 'Review']) {
                const D = await K.seed(C, `c${step}`, `${C.t}au`);
                await K.openAt(S, D.id, step);
                await loc(p, 'wizard footer: "Cancel"', p.locator('#cancelSubmission'));
                const x = {link: await p.locator('#cancelSubmission').evaluate((b) => ({text: b.innerText.trim(), classes: b.className, tag: b.tagName}))};
                x.no = await pressCancel(S, 'Cancel'); await S.snap(`${step}-question-cancelled`, x.no);
                if (step === 'Details') { await K.typeRich(p, K.TITLE(), `${D.title} changed`); }
                x.yes = await pressCancel(S, 'OK'); x.snap = (await S.snap(`${step}-ok`, x.yes)).id;
                x.text = flat(await p.locator('main').first().innerText(), 400); x.stored = stored(D.id);
                if (x.stored) { // it survived
                    await sleep(6000); x.later = await K.state(p);
                    if (step === 'Review') { await K.backTo(p, ED); await K.next(p); x.backAndContinue = await K.state(p); await S.snap('review-back-continue', x.backAndContinue); }
                    x.reopened = (({text}) => flat(text, 150))(await K.visit(S, S.wizard(D.id), `${step}-reopened`));
                } else {
                    for (const name of ['Create a new submission', 'Return to your dashboard']) {
                        await p.goto('about:blank'); await p.goto(S.url('/submission/cancelled')); await idle(p);
                        await p.locator('main').getByRole('link', {name, exact: true}).click(); await p.waitForLoadState('load'); await idle(p); await sleep(1000);
                        x[name] = {url: rel(p.url()), title: await p.title()};
                    }
                    const v = await K.visit(S, S.wizard(D.id), `${step}-gone`); x.gone = {status: v.status, title: v.title, text: v.text, links: v.links, designed: v.designed};
                    const v2 = await K.visit(S, S.url(`/submission/saved?id=${D.id}`), `${step}-gone-saved`); x.goneSaved = {status: v2.status, text: flat(v2.text, 200)};
                }
                x.list = (await listed(S, 'mySubmissions', 'incomplete-submissions', D.title)).row;
                o[step] = x;
            }
            // My Submissions › More Actions › "Delete Incomplete Submissions"
            const {MySubmissionsPage} = rootPage('MySubmissionsPage.js');
            const D = await K.seed(C, 'cl', `${C.t}au`, {title: `Listed ${C.t}`});
            const L = new MySubmissionsPage(p, C.ctx); await L.goto(); await idle(p);
            const t0 = Date.now(), b = {};
            await L.enterBulkDeleteSelection();
            await L.checkRowCheckbox(p.getByRole('row').filter({hasText: `Listed ${C.t}`}));
            await S.snap('bulk-selected');
            await L.bulkDeleteButton().click(); const d = p.getByRole('dialog').last(); await d.waitFor(); b.question = flat(await d.innerText(), 400);
            await d.getByRole('button').filter({hasText: /Delete|Yes|OK|Confirm/}).first().click(); await sleep(3000); await idle(p);
            const st = await K.state(p); Object.assign(b, {windows: st.windows, notices: st.notices, sent: S.brief(t0), stored: stored(D.id)}); await S.snap('bulk-after', b);
            o.bulk = b;
            await sleep(3000);
            o.mail = {au: await K.mails(`${C.t}au@mail.test`, since), mg: await K.mails(`${C.t}mg@mail.test`, since)};
            return o;
        },
        async manager(sess, o) {
            const C = await K.newContext('cm', {users: (t) => [...people(t), user(t, 'se', ['sectionEditor'], 'Sena', 'Section')]});
             const since = new Date();
            for (const [k, who] of [['mg', `${C.t}mg`], ['admin', 'admin'], ['se', `${C.t}se`]]) {
                const D = await K.seed(C, `m${k}`, `${C.t}au`, {participants: [{username: `${C.t}se`, role: 'sectionEditor'}]});
                const S = await sess(who, C.ctx); await K.openAt(S, D.id, 'Review');
                const x = {footer: (await K.state(S.page)).footer};
                if (await S.page.locator('#cancelSubmission').count()) { x.yes = await pressCancel(S, 'OK'); x.stored = stored(D.id); }
                await S.snap(`${k}-after`, x);
                o[k] = x;
            }
            await sleep(3000); o.mail = {au: await K.mails(`${C.t}au@mail.test`, since), se: await K.mails(`${C.t}se@mail.test`, since)};
            return o;
        },
    });
};
