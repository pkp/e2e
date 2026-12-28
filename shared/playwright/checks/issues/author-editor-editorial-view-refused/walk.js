// Issue report U24 A12, A13, OPS6 (housekeeping 2026-10-21; widened 2026-12-28): a journal, press or
// preprint server manager who is the submission's Author, opening it at the editorial dashboard's
// address, gets the editorial view, whose panels and buttons the server then refuses.
//
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"), `publicknowledge`.
// The role is given on screen (admin › Users & Roles › "Invite to a role", accepted from the email),
// so reset the fleet before a run that grants. The kit builds nothing.
//
// Modes (MODE, a comma list taken in this order, default `walk`):
//   walk   the Steps on the review round (OPS Production): the author-editor's "Active submissions" row;
//          the editorial address of their own submission; OJS/OMP "Request Revisions" › "Next"; OPS
//          "Post the preprint"; the My Submissions address and `dbarnes` on the same address (controls).
//   mail   `dbarnes` opens a discussion with the author-editor on the stage; the author-editor follows
//          the "Reply to this comment at #…" link of their email.
//   answer after `mail`: the author-editor opens the mailed discussion in the editorial view, reads it and
//          answers it; `dbarnes` reads the answer.
//   revise OJS: an author asked for revisions (submission 13) presses "Upload" in the editorial view and in
//          their own.
//   reach  the same view on the other stages, each submission with its own author given the role: every
//          reached stage and round pressed (its dialog), every button of the decision area, "Return to
//          Workflow", and on a round with reviewers "Add Reviewer", "Upload" and a reviewer's menu;
//          `dbarnes` on the one in Production (control).
//   land   only where the editorial address of each authored submission lands (the check with a fix in).
//   both   the author-editor assigned to their submission as editor too ("Participants" › "Assign").
//   nb     the neighbour check for a fix: the author-editor on a submission that is not theirs, the one
//          `both` assigned as editor too, and `dbarnes` on the authored one, all keep the editorial view.
//   keys   the editorial address with `currentViewId` and the stage's `workflowMenuKey` (or KEY's) added.
//   role   alone: ROLE=sub|asst, the author is given a Section editor (OMP Series editor, OPS Moderator)
//          or an assistant role (Copyeditor; OPS Editorial Board Member) instead.
// GRANT=0 skips the giving of roles, for a second run on the same fleet; SUB=<ids> narrows `reach`, and
// PRESS=<decisions|return|tools|none> what it presses.
//
// Reset:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:    PROBE_FEATURE=<feature> PROBE_AGENT=<id> MODE=walk,mail,reach,both,nb bin/app-lock.sh shared ojs -- \
//           node bin/probe.js ojs shared/playwright/checks/issues/author-editor-editorial-view-refused/walk.js
// 3.5:    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=<feature>-3_5 … (same command)
// Facts:  .reports/<feature>/<id>/aev-<modes>-<run>-<app>.json
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, serverLog, sql} = require('../../../probe');
const {flat, wfInfo, settle, dismissError, filesForReview, inviteToRole, acceptInvitation,
    pressAndWait, topWindow, pagesFor, assignParticipant} = require('./lib');

const MODE = process.env.MODE || 'walk';
const on = (m) => MODE.split(',').includes(m);
const RUNTAG = MODE === 'role' ? `role-${process.env.ROLE || 'sub'}` : MODE.replace(/,/g, '-');
const TAG = process.env.PROBE_AGENT;
const CASES = {
    ojs: {sub: 2, author: 'ccorino', authorName: 'Carlo Corino', role: 'Journal editor', sub_: 'Section editor', asst: 'Copyeditor', other: 4, title: 'The influence of lactation', menuKey: 'workflow_3_2', panel: 'Review Tasks & Discussions'},
    omp: {sub: 2, author: 'afinkel', authorName: 'Alvin Finkel', role: 'Press editor', sub_: 'Series editor', asst: 'Copyeditor', other: 3, title: 'The West and Beyond', menuKey: 'workflow_3_2', panel: 'Review Tasks & Discussions'},
    ops: {sub: 1, author: 'ccorino', authorName: 'Carlo Corino', role: 'Preprint Server manager', sub_: 'Moderator', asst: 'Editorial Board Member', other: 2, title: 'The influence of lactation', menuKey: 'workflow_5', panel: 'Production Tasks & Discussions'},
};

// The other submissions of `reach`, each with its one author and the manager-level role given to them.
// `press` names what is pressed there; `both` is the author assigned as editor too.
const REACH = {
    ojs: [
        {sub: 2, author: 'ccorino', role: 'Journal editor', what: 'review', press: ['decisions']},
        {sub: 7, author: 'dsokoloff', role: 'Journal editor', what: 'review, with reviewers', press: ['tools']},
        {sub: 3, author: 'ckwantes', role: 'Journal editor', what: 'Copyediting', press: ['decisions']},
        {sub: 5, author: 'ddiouf', role: 'Production editor', what: 'Production', press: ['decisions'], control: true},
        {sub: 17, author: 'vkarbasizaed', role: 'Journal manager', what: 'published', press: ['return']},
        {sub: 18, author: 'vwilliamson', role: 'Journal editor', what: 'declined', press: ['decisions']},
    ],
    omp: [
        {sub: 2, author: 'afinkel', role: 'Press editor', what: 'external review', press: ['decisions']},
        {sub: 12, author: 'lelder', role: 'Press editor', what: 'internal review, with reviewers', press: ['tools', 'decisions']},
        {sub: 1, author: 'aclark', role: 'Press editor', what: 'Copyediting', press: ['decisions']},
        {sub: 4, author: 'bbeaty', role: 'Production editor', what: 'Production', press: ['decisions'], control: true},
        {sub: 5, author: 'callan', role: 'Press manager', what: 'published', press: ['return']},
    ],
    ops: [
        {sub: 1, author: 'ccorino', role: 'Preprint Server manager', what: 'Production', press: ['decisions']},
        {sub: 4, author: 'ddiouf', role: 'Preprint Server manager', what: 'declined', press: ['decisions']},
        {sub: 2, author: 'ckwantes', role: 'Preprint Server manager', what: 'posted', press: ['return']},
    ],
};
const BOTH = {
    ojs: {sub: 10, author: 'jnovak', name: 'John Novak', role: 'Journal editor', menuKey: 'workflow_3'},
    omp: {sub: 16, author: 'mpower', name: 'Michael Power', role: 'Press editor', menuKey: 'workflow_3'},
    ops: {sub: 4, author: 'ddiouf', name: 'Diaga Diouf', role: 'Preprint Server manager', menuKey: 'workflow_5'},
};

forEachApp(async (app) => {
    const c = CASES[app.name];
    const RUN = process.env.PROBE_RUN || 'main';
    const o = {app: app.name, line: app.line || 'main', mode: MODE, run: RUN, case: c};
    const {page, close} = await launch(app);
    const log = serverLog(app);
    const from = log.mark();
    const bad = [];
    page.on('response', async (r) => {
        if (r.status() < 400) return;
        const u = r.url().replace(/^https?:\/\/[^/]+/, '');
        const body = /\/api\//.test(u) ? await r.text().then((t) => flat(t, 200)).catch(() => null) : null;
        bad.push({status: r.status(), method: r.request().method(), url: u.slice(0, 200), body});
    });
    const say = (k, v) => console.log(`[aev ${app.name} ${MODE} ${RUN}] ${k}`, JSON.stringify(v).slice(0, 1500));
    const step = async (key, fn) => {
        const b0 = bad.length;
        try { o[key] = await fn(); } catch (e) { o[key] = {threw: flat(e.message, 300)}; console.log(`[${key} FAILED]`); }
        if (o[key] && typeof o[key] === 'object' && bad.length > b0) o[key].bad = bad.slice(b0);
        say(key, o[key]);
    };
    const rel = (u) => u.replace(app.baseURL, '');
    const menuKey = () => { try { return new URL(page.url()).searchParams.get('workflowMenuKey'); } catch (e) { return null; } };
    const snap = async (label) => {
        const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message, 200)}));
        const info = await wfInfo(page);
        record(`aev-${label}-${RUNTAG}-${RUN}`, {...s, info});
        await shot(page, `aev-${label}-${RUNTAG}-${RUN}`).catch(() => {});
        return {url: rel(page.url()), title: s.title, key: menuKey(), info, notices: s.notices};
    };
    const dash = (id) => `/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`;
    const mine = (id) => `/index.php/${app.contextPath}/en/dashboard/mySubmissions?workflowSubmissionId=${id}`;
    const openDash = async (id, label) => {
        await page.goto(app.url(dash(id)));
        await settle(page);
        const r = await snap(label);
        r.errorDialog = await dismissError(page);
        r.filesForReview = await filesForReview(page);
        r.afterOk = await wfInfo(page);
        return r;
    };
    const groupsOf = (u) => sql(app, `select string_agg(s.setting_value, ', ' order by ug.user_group_id) from users u join user_user_groups uug on uug.user_id=u.user_id join user_groups ug on ug.user_group_id=uug.user_group_id join user_group_settings s on s.user_group_id=ug.user_group_id and s.setting_name='name' and s.locale='en' where u.username='${u}' and (uug.date_end is null or uug.date_end > now())`).trim();
    try {
        // Precondition: each author is given the role on screen.
        const people = [];
        const need = (author, role) => { if (!people.some((p) => p.author === author)) people.push({author, role}); };
        if (MODE === 'role') need(c.author, process.env.ROLE === 'asst' ? c.asst : c.sub_);
        else {
            if (['walk', 'mail', 'answer', 'nb', 'keys', 'land'].some(on)) need(c.author, c.role);
            if (on('reach') || on('land')) REACH[app.name].forEach((x) => need(x.author, x.role));
            if (on('revise') && app.name === 'ojs') need('lkumiega', 'Journal editor');
            if (on('both')) need(BOTH[app.name].author, BOTH[app.name].role);
        }
        if (process.env.GRANT !== '0') {
            await signIn(page, 'admin', {contextPath: app.contextPath});
            for (const p of people) {
                const subject = `Invitation ${TAG} ${app.name} ${RUN} ${p.author}`;
                const since = new Date();
                await step(`invite:${p.author}`, () => inviteToRole(page, app, {email: `${p.author}@mailinator.com`, role: p.role, subject}));
                await step(`accept:${p.author}`, () => acceptInvitation(app, {email: `${p.author}@mailinator.com`, subject, since}));
            }
            await signOut(page).catch(() => {});
        }
        o.groups = Object.fromEntries(people.map((p) => [p.author, groupsOf(p.author)]));
        say('groups', o.groups);
        const as = async (u) => { await signOut(page).catch(() => {}); await signIn(page, u, {contextPath: app.contextPath}); await idle(page); };
        const state = (id) => sql(app, `select stage_id, status, (select count(*) from edit_decisions d where d.submission_id=s.submission_id) from submissions s where submission_id=${Number(id)}`).trim();
        const actionButtons = () => page.locator('[data-cy="workflow-action-items"] button:visible');

        if (on('walk')) {
            // 1. sign in as the author-editor
            await signIn(page, c.author, {contextPath: app.contextPath});
            await idle(page);
            // 2. Submissions › "Active submissions": the authored submission's row
            await step('activeList', async () => {
                const link = page.getByRole('link', {name: /^Active submissions/}).first();
                if (await link.isVisible().catch(() => false)) await link.click();
                else await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?currentViewId=active`));
                await idle(page);
                const row = page.getByRole('row').filter({hasText: c.title}).first();
                await row.waitFor({timeout: 15_000}).catch(() => {});
                const r = await snap('active');
                return {url: r.url, rowText: flat(await row.innerText().catch(() => null), 300),
                    viewButtons: await row.getByRole('button', {name: /^View/}).count().catch(() => null)};
            });
            // 3.–4. the editorial dashboard address of their own submission
            await step('dash', () => openDash(c.sub, 'dash'));
            if (app.name !== 'ops') {
                // 5. "Request Revisions" › "Next"
                await step('requestRevisions', async () => {
                    const act = page.locator('[data-cy="workflow-action-items"] button').filter({hasText: /^\s*Request Revisions\s*$/}).first();
                    if (!(await act.isVisible().catch(() => false))) return {offered: false, url: rel(page.url()), info: await wfInfo(page)};
                    await pressAndWait(page, act);
                    const win = await snap('revisions-window');
                    const radio = page.getByRole('radio', {name: /Require New Review Round/});
                    if (await radio.isVisible().catch(() => false)) await radio.check();
                    const next = page.locator('[role=dialog]:visible button').filter({hasText: /^\s*Next\s*$/}).last();
                    let after = null;
                    if (await next.isVisible().catch(() => false)) {
                        await pressAndWait(page, next, 10_000);
                        const n = await screen(page).catch(() => ({text: {}}));
                        await shot(page, `aev-revisions-next-${RUN}`).catch(() => {});
                        after = {url: rel(page.url()), title: n.title, main: flat(n.text && n.text.main, 300)};
                    }
                    return {offered: true, window: flat(win.info.dialogs && win.info.dialogs.join(' | '), 300), after};
                });
            } else {
                // 6. "Post the preprint"
                await step('post', async () => {
                    const before = menuKey();
                    const act = page.locator('[data-cy="workflow-action-items"] button').filter({hasText: /^\s*Post the preprint\s*$/}).first();
                    if (!(await act.isVisible().catch(() => false))) return {offered: false, url: rel(page.url()), info: await wfInfo(page)};
                    await pressAndWait(page, act);
                    const r = await snap('post');
                    return {offered: true, keyBefore: before, keyAfter: r.key, heading: r.info.heading, dialogs: r.info.dialogs, notices: r.notices};
                });
            }
            // 7. control: the My Submissions address
            await step('mine', async () => {
                await page.goto(app.url(mine(c.sub)));
                await settle(page);
                const r = await snap('mine');
                return {url: r.url, heading: r.info.heading, actions: r.info.actions, dialogs: r.info.dialogs, primary: flat(r.info.primary, 300)};
            });
            await signOut(page).catch(() => {});
            // control: dbarnes on the same address
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            await idle(page);
            await step('ctlBarnes', () => openDash(c.sub, 'ctl-dbarnes'));
            if (app.name === 'ops') {
                await step('ctlBarnesPost', async () => {
                    const act = page.locator('[data-cy="workflow-action-items"] button').filter({hasText: /^\s*Post the preprint\s*$/}).first();
                    if (!(await act.isVisible().catch(() => false))) return {offered: false};
                    await pressAndWait(page, act);
                    const r = await snap('ctl-dbarnes-post');
                    return {offered: true, keyAfter: r.key, heading: r.info.heading};
                });
            }
            await signOut(page).catch(() => {});
        }

        if (on('mail')) {
            // dbarnes opens a discussion with the author-editor on the stage; the author-editor
            // follows the "Reply to this comment at #…" link in the last line of their email
            const T = pagesFor(app, 'TasksDiscussionsPages.js');
            const NAME = `Proof query ${TAG}`;
            const since2 = new Date(Date.now() - 2000);
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            await step('mailAdd', async () => {
                if (T.DiscussionList) { // 3.5: "Add discussion" in the stage's discussions
                    const list = new T.DiscussionList(page, app.contextPath, {heading: app.name === 'ops' ? 'Discussions' : 'Review Discussions'});
                    await list.gotoEditorial(c.sub, c.menuKey);
                    await list.addDiscussion({subject: NAME, message: 'Please check this.', tick: [c.authorName]});
                    return {saved: true};
                }
                const panel = new T.TasksDiscussionsPanel(page, app.contextPath, {title: c.panel});
                await panel.gotoEditorial(c.sub, c.menuKey);
                const add = await panel.openAdd();
                await add.nameField().fill(NAME);
                await add.tick(c.author);
                await add.typeMessage('Please check this.');
                const answer = await add.saveAndAnswer();
                await idle(page);
                return {status: answer.status()};
            });
            await step('mailFooter', async () => {
                for (let i = 0; i < 12; i++) {
                    const res = await app.fleetMail._search({to: `${c.author}@mailinator.com`, subject: NAME, since: since2});
                    const m = (res.messages || [])[0];
                    if (m) {
                        const full = await app.fleetMail.fullMessage(m.ID);
                        const link = app.fleetMail.extractLink(full.HTML || '', /^#\d+/);
                        o.footerLink = link;
                        return {subject: m.Subject, link, footerText: flat((full.Text || '').slice((full.Text || '').lastIndexOf('—')), 300)};
                    }
                    await page.reload().catch(() => {});
                    await idle(page).catch(() => {});
                }
                return {mail: null};
            });
            await signOut(page).catch(() => {});
            if (o.footerLink) {
                await signIn(page, c.author, {contextPath: app.contextPath});
                await idle(page);
                await step('mailFollow', async () => {
                    await page.goto(o.footerLink);
                    await settle(page);
                    const r = await snap('mail-follow');
                    r.errorDialog = await dismissError(page);
                    return {url: r.url, heading: r.info.heading, actions: r.info.actions, headerButtons: r.info.headerButtons, errorDialog: r.errorDialog};
                });
                await signOut(page).catch(() => {});
            }
        }
        if (on('answer')) {
            // the author-editor opens the mailed discussion in the editorial view (after `mail`), reads it, answers it
            const T = pagesFor(app, 'TasksDiscussionsPages.js');
            const NAME = `Proof query ${TAG}`;
            const TEXT = 'Checked, thank you.';
            await as(c.author);
            await step('answer', async () => {
                await page.goto(app.url(dash(c.sub)));
                await settle(page);
                const r = {errorDialog: await dismissError(page), address: rel(page.url())};
                if (T.DiscussionList) { // 3.5
                    const list = new T.DiscussionList(page, app.contextPath, {heading: app.name === 'ops' ? 'Discussions' : 'Review Discussions'});
                    const win = await list.openDiscussion(NAME);
                    r.read = await topWindow(page);
                    const reply = await win.addMessage();
                    await reply.message.type(TEXT);
                    await reply.okExpectSaved();
                    r.afterReply = await topWindow(page);
                } else {
                    const win = await new T.TasksDiscussionsPanel(page, app.contextPath, {title: c.panel}).openItem(NAME);
                    r.read = await win.messages().allInnerTexts();
                    await win.addNewMessage();
                    await win.typeReply(TEXT);
                    await win.saveReply();
                    r.afterReply = (await win.messages().allInnerTexts()).map((t) => flat(t));
                }
                await shot(page, `aev-answer-${RUN}`).catch(() => {});
                return r;
            });
            // what the other side then reads
            await as('dbarnes');
            await step('answerSeen', async () => {
                if (T.DiscussionList) {
                    const list = new T.DiscussionList(page, app.contextPath, {heading: app.name === 'ops' ? 'Discussions' : 'Review Discussions'});
                    await list.gotoEditorial(c.sub, c.menuKey);
                    await list.openDiscussion(NAME);
                    return {text: await topWindow(page)};
                }
                const panel = new T.TasksDiscussionsPanel(page, app.contextPath, {title: c.panel});
                await panel.gotoEditorial(c.sub, c.menuKey);
                return {messages: (await (await panel.openItem(NAME)).messages().allInnerTexts()).map((t) => flat(t))};
            });
            await signOut(page).catch(() => {});
        }

        if (on('revise') && app.name === 'ojs') {
            // an author asked for revisions: "Upload" beside "Revisions Uploaded" in the editorial view and in their own
            await as('lkumiega');
            for (const [key, address] of [['reviseEditorial', dash(13)], ['reviseMine', mine(13)]]) {
                await step(key, async () => {
                    await page.goto(app.url(address));
                    await settle(page);
                    const r = {errorDialog: await dismissError(page), info: await wfInfo(page)};
                    const b = page.locator('[data-cy="workflow-primary-items"] button:visible, [data-cy="workflow-action-items"] button:visible').filter({hasText: /^\s*Upload/});
                    r.offered = (await b.allInnerTexts()).map((t) => flat(t));
                    if (r.offered.length) { await pressAndWait(page, b.first()); r.window = await topWindow(page); await shot(page, `aev-${key}-${RUN}`).catch(() => {}); }
                    return r;
                });
            }
            await signOut(page).catch(() => {});
        }

        if (on('land')) {
            for (const x of REACH[app.name]) {
                await as(x.author);
                await step(`land:${x.sub}`, async () => {
                    await page.goto(app.url(dash(x.sub)));
                    await settle(page);
                    const r = await snap(`land-${x.sub}`);
                    return {url: r.url, title: r.title, heading: r.info.heading, actions: r.info.actions, header: r.info.headerButtons, dialogs: r.info.dialogs};
                });
            }
        }

        // what `reach` presses on a submission
        const pressed = (x, k) => x.press.includes(k) && (!process.env.PRESS || process.env.PRESS.split(',').includes(k));
        if (on('reach')) {
            for (const x of REACH[app.name].filter((y) => !process.env.SUB || process.env.SUB.split(',').includes(String(y.sub)))) {
                await as(x.author);
                const fresh = async () => { await page.goto(app.url(dash(x.sub))); await settle(page); return dismissError(page); };
                await step(`reach:${x.sub}:${x.what}`, async () => {
                    const r = {before: state(x.sub)};
                    await page.goto(app.url(dash(x.sub)));
                    await settle(page);
                    const s = await snap(`reach-${x.sub}`);
                    r.landing = {heading: s.info.heading, header: s.info.headerButtons, menu: s.info.menu, error: await dismissError(page)};
                    // every stage entry and round of the "Workflow" group
                    r.entries = [];
                    const end = s.info.menu ? s.info.menu.findIndex((t) => /^(Publication|Preprint|Marketing)$/.test(t)) : -1;
                    const names = (s.info.menu || []).slice(0, end < 0 ? undefined : end).filter((t) => t !== 'Workflow' && !/^Review Round/.test(t));
                    const links = page.locator('[data-cy="sidemodal-header"]').locator('xpath=ancestor::*[@role="dialog"][1]').locator('nav a:visible');
                    const texts = async () => (await links.allInnerTexts()).map((t) => flat(t));
                    const read = async (label, link) => {
                        const b0 = bad.length;
                        await link.click({timeout: 8000});
                        await settle(page);
                        const info = await wfInfo(page);
                        r.entries.push({entry: label, heading: info.heading, actions: info.actions, error: await dismissError(page), files: await filesForReview(page),
                            refused: bad.slice(b0).map((y) => `${y.status} ${y.url.replace(/^.*\/api\/v1/, '')}`)});
                    };
                    for (const t of names) {
                        const at = async () => (await texts()).indexOf(t);
                        await read(t, links.nth(await at()));
                        if (!/Review$/.test(t)) continue;
                        // the review stage's own entry folds and unfolds its rounds: unfold them, then press each
                        const rounds = async () => { const all = await texts(); const k = all.indexOf(t) + 1; let n = 0; while (/^Review Round/.test(all[k + n] || '')) n++; return {k, n}; };
                        if (!(await rounds()).n) { await links.nth(await at()).click({timeout: 8000}); await settle(page); await dismissError(page); }
                        const {k, n} = await rounds();
                        for (let i = 0; i < n; i++) await read(`${t} › ${(await texts())[k + i]}`, links.nth(k + i));
                    }
                    return r;
                });
                if (pressed(x, 'decisions')) {
                    await step(`decisions:${x.sub}`, async () => {
                        await fresh();
                        if (app.name === 'ops') { await page.locator('nav a:visible').filter({hasText: /^\s*Production\s*$/}).last().click(); await settle(page); await dismissError(page); }
                        const offered = (await wfInfo(page)).actions;
                        const key = menuKey();
                        const presses = [];
                        for (const name of offered.filter((n) => !/^Delete$/.test(n))) {
                            await page.goto(app.url(`${dash(x.sub)}${key ? `&workflowMenuKey=${key}` : ''}`));
                            await settle(page); await dismissError(page);
                            const got = await pressAndWait(page, actionButtons().filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first());
                            const n = await screen(page).catch(() => ({text: {}}));
                            presses.push({name, ...got, url: rel(page.url()), key: menuKey(), window: got.opened ? await topWindow(page) : null,
                                page: /authorizationDenied/.test(page.url()) ? flat(n.text && n.text.main, 200) : undefined, notices: n.notices});
                        }
                        return {offered, presses, after: state(x.sub)};
                    });
                }
                if (pressed(x, 'return')) {
                    await step(`return:${x.sub}`, async () => {
                        await fresh();
                        const b = page.locator('[data-cy="sidemodal-header"] button:visible').filter({hasText: /^\s*Return to Workflow\s*$/});
                        if (!(await b.count())) return {offered: false, header: (await wfInfo(page)).headerButtons};
                        await pressAndWait(page, b.first());
                        const asks = await topWindow(page);
                        await pressAndWait(page, page.locator('[role=dialog]:visible button').filter({hasText: /^\s*Confirm\s*$/}).last());
                        await page.locator('[role=dialog]:visible').filter({hasText: /^\s*Error/}).last().waitFor({timeout: 8000}).catch(() => {});
                        const answer = await topWindow(page);
                        await shot(page, `aev-return-${x.sub}-${RUN}`).catch(() => {});
                        await fresh();
                        return {offered: true, asks, answer, after: state(x.sub), stillOffered: await b.count()};
                    });
                }
                if (pressed(x, 'tools')) {
                    await step(`tools:${x.sub}`, async () => {
                        await fresh();
                        const prim = page.locator('[data-cy="workflow-primary-items"]');
                        const out = {rows: (await prim.locator('tbody tr').allInnerTexts()).map((t) => flat(t, 160)), presses: []};
                        for (const name of ['Add Reviewer', 'Upload']) {
                            const b = prim.locator('button:visible').filter({hasText: new RegExp(`^\\s*${name}`)});
                            if (!(await b.count())) { out.presses.push({name, offered: false}); continue; }
                            const got = await pressAndWait(page, b.first());
                            out.presses.push({name, ...got, window: got.opened ? await topWindow(page) : null});
                            await fresh();
                        }
                        const dots = prim.getByRole('button', {name: /More Actions/}).first();
                        await dots.click();
                        await page.getByRole('menuitem').first().waitFor({timeout: 5000});
                        out.menu = (await page.getByRole('menuitem').allInnerTexts()).map((t) => flat(t));
                        for (const item of out.menu.filter((t) => /^(Edit|Unassign Reviewer|Cancel Reviewer|Email Reviewer|History|Editorial Notes)$/.test(t))) {
                            await fresh();
                            await dots.click();
                            const entry = page.getByRole('menuitem').filter({hasText: new RegExp(`^\\s*${item}\\s*$`)}).first();
                            if (!(await entry.waitFor({timeout: 5000}).then(() => true).catch(() => false))) {
                                out.presses.push({name: item, missing: true, menuNow: (await page.getByRole('menuitem').allInnerTexts()).map((t) => flat(t))});
                                continue;
                            }
                            const got = await pressAndWait(page, entry);
                            out.presses.push({name: item, ...got, window: got.opened ? await topWindow(page) : null});
                        }
                        return out;
                    });
                }
                if (x.control && !process.env.PRESS) {
                    await as('dbarnes');
                    await step(`control:${x.sub}`, async () => {
                        const r = await openDash(x.sub, `ctl-${x.sub}`);
                        const b = actionButtons().filter({hasText: /^\s*Schedule For Publication\s*$/});
                        if (!(await b.count())) return {heading: r.info.heading, errorDialog: r.errorDialog, offered: r.info.actions};
                        await pressAndWait(page, b.first());
                        await settle(page);
                        return {heading: r.info.heading, errorDialog: r.errorDialog, after: (await wfInfo(page)).heading, key: menuKey()};
                    });
                }
            }
        }

        if (on('both')) {
            const x = BOTH[app.name];
            await as('dbarnes');
            const round = sql(app, `select max(review_round_id) from review_rounds where submission_id=${x.sub}`).trim();
            await step('bothAssign', () => assignParticipant(page, app, x.sub, {...x, menuKey: round ? `workflow_3_${round}` : x.menuKey}));
            await as(x.author);
            await step('bothDash', () => openDash(x.sub, 'both-dash'));
        }

        if (on('nb')) {
            // the author-editor on a submission that is not theirs: the editorial view must stay
            await signIn(page, c.author, {contextPath: app.contextPath});
            await idle(page);
            await step('nbOther', () => openDash(c.other, 'nb-other'));
            // the author-editor assigned as editor too (needs `both` before it): the editorial view must stay
            await as(BOTH[app.name].author);
            await step('nbBoth', () => openDash(BOTH[app.name].sub, 'nb-both'));
            await signOut(page).catch(() => {});
            // dbarnes (an editor, not an author of it) on the authored submission: the editorial view must stay
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            await idle(page);
            await step('nbBarnes', () => openDash(c.sub, 'nb-dbarnes'));
            await signOut(page).catch(() => {});
        }

        if (MODE === 'role') {
            // the author given a Section editor (Series editor, Moderator) or an assistant role
            // instead: the same editorial address of their own submission
            await signIn(page, c.author, {contextPath: app.contextPath});
            await idle(page);
            await step('roleDash', () => openDash(c.sub, 'role-dash'));
            await signOut(page).catch(() => {});
        }

        if (on('keys')) {
            // the editorial address with the query values the dashboard adds (a stage's menu key,
            // the list view): where does it land
            await signIn(page, c.author, {contextPath: app.contextPath});
            await idle(page);
            await step('keysDash', async () => {
                await page.goto(app.url(`${dash(c.sub)}&currentViewId=assigned-to-me&workflowMenuKey=${process.env.KEY || c.menuKey}`));
                await settle(page);
                const r = await snap('keys');
                return {url: r.url, key: r.key, heading: r.info.heading, actions: r.info.actions, dialogs: r.info.dialogs};
            });
            await signOut(page).catch(() => {});
        }

    } catch (e) {
        o.fatal = flat(e.stack || e.message, 800);
    } finally {
        o.allBad = bad;
        o.serverLog = log.since(from).slice(0, 20).map((l) => flat(l, 400));
        record(`aev-${RUNTAG}-${RUN}`, o);
        say('done', {fatal: o.fatal, bad: bad.length, serverLog: o.serverLog.length});
        await close();
    }
});
