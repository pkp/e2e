// U21 / U05 / U34 / U35 claim check, chunk I1 of the incidentals of 2026-12-23, on `main`:
//   U21  Rules 14, 15, Side effects, scenario 11: "Submit" while an editor on the draft is a disabled account
//   U21, U05 Rules 5-7, U34 "Read the outcome": the emails of the wizard's comments and of a recommendation
//        against the two boxes of the "Discussion added." row (Profile › "Notifications")
//   U05  Rule 2c: where a Tasks row about a discussion leads, per role, stage and app
//
// Run per app, twice (PROBE_RUN=r1, then r2), one PART per call, from the repo root:
//   PROBE_FEATURE=incid-1223 PROBE_AGENT=ccI1 PROBE_RUN=r1 PART=draft \
//     bin/app-lock.sh shared <ojs|omp|ops> -- node bin/probe.js <app> shared/playwright/checks/U21/I1-1223/i1.js
// PART:
//   draft   the Author begins a draft on screen, a manager assigns a Section Editor (Moderator on OPS) to it on
//           screen, disables that account, the Author submits. LEGS (default all):
//             control    the editor enabled, comments typed
//             disabled   the editor disabled, comments typed
//             quiet      the editor disabled, no comments
//             assistant  {OJS OMP} a Funding Coordinator on the draft, disabled, comments typed
//           After each: the wizard at once and 12 s later, its address again, both dashboards, the panel, the
//           Activity Log, the Tasks rows and every email of the Author, the manager and the person assigned.
//   box     three editors: se1 at the defaults, se3 "Enable these types of notifications." unticked, se4 "Do not
//           send me an email…" ticked, both set on their own Profile. Then: a discussion from the panel (control),
//           the wizard's comments, {OJS OMP} a recommendation per review stage ({OPS}: no such button).
//   row     seeded discussions on the current and on an earlier stage and on a published submission, {OPS} on
//           an unposted and a posted preprint; as the Author, an editor and a manager the row is pressed in the Tasks window and the
//           landing recorded; the "needs an editor" (manager) and
//           "new version" (Author) rows beside it.
// Each part seeds a scratch context of its own (tag i23i1); no input or state file. Records, asserts nothing.
// Outputs in .reports/<PROBE_FEATURE>/<PROBE_AGENT>/: <part>-facts-<run>-<app>.json and <part>-NN-<step>-<run>-<app>.json.
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, sql, tag, serverLog} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const REPO = path.resolve(__dirname, '../../../../..');
const PARTS = (process.env.PART || 'draft,box,row').split(',');
const T = 45_000;
const COMMENT_BOX = 'commentsForTheEditors-commentsForTheEditors-control';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

function recorder(part) {
    const facts = {part, errors: []};
    let n = 0;
    return {
        facts,
        async snap(page, name, {png = false} = {}) {
            n += 1;
            const file = `${part}-${String(n).padStart(2, '0')}-${name}`;
            const data = await screen(page);
            record(file, data);
            if (png) await shot(page, file).catch(() => {});
            return {file, notices: data.notices, data};
        },
        async step(name, fn) {
            try {
                const out = await fn();
                if (out !== undefined) facts[name] = out;
                console.log(`[${part}] ${name}: ${JSON.stringify(out === undefined ? 'done' : out).slice(0, 3500)}`);
                return out;
            } catch (error) {
                const text = String((error && error.message) || error).slice(0, 700);
                facts.errors.push({step: name, error: text});
                console.log(`[${part}] ${name}: ERROR ${text}`);
                return null;
            } finally {
                record(`${part}-facts`, facts);
            }
        },
    };
}

async function person(app, username, ctxPath) {
    const b = await launch(app);
    const s = {...b, dialogs: [], bad: []};
    b.page.on('dialog', (d) => {
        s.dialogs.push({type: d.type(), message: d.message()});
        d.accept().catch(() => {});
    });
    b.page.on('response', (r) => {
        if (r.status() >= 400) s.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname.replace(/^.*index\.php/, '')}`);
    });
    await signIn(b.page, username, {contextPath: ctxPath});
    s.mark = () => ({d: s.dialogs.length, b: s.bad.length});
    s.since = (m) => ({asked: s.dialogs.slice(m.d), bad: s.bad.slice(m.b)});
    return s;
}

async function world(app) {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const t = tag('i23i1');
    const defs = {
        mgr: ['Mona', 'Manager', ['manager']],
        ed: ['Edna', 'Editor', [isOPS ? 'manager' : 'editor']],
        se1: ['Sena', 'Default', ['sectionEditor']],
        se2: ['Sven', 'Second', ['sectionEditor']],
        se3: ['Stella', 'Nobell', ['sectionEditor']],
        se4: ['Silas', 'Nomail', ['sectionEditor']],
        re: ['Rena', 'Recommender', ['sectionEditor']],
        au: ['Aura', 'Author', ['author']],
        ...(isOPS ? {} : {fu: ['Fay', 'Funding', ['funding']]}),
    };
    const people = {}, users = [];
    for (const [key, [givenName, familyName, roles]] of Object.entries(defs)) {
        const username = `${key}${t}`;
        people[key] = {username, name: `${givenName} ${familyName}`, mail: `${username}@mail.test`};
        users.push({username, givenName, familyName, roles});
    }
    const ctx = await app.api.createContext({tag: t, context: {name: `Context ${t}`}, users, ...(app.name === 'ojs' ? {issues: [{volume: 1, number: '1', year: 2026, published: true}]} : {})});
    let n = 0;
    const W = {
        app, t, isOPS, isOMP, people, path: ctx.path,
        as: (key) => person(app, people[key].username, ctx.path),
        url: (rest) => app.url(`/index.php/${ctx.path}/en/${rest}`),
        seed: (extra) => {
            n += 1;
            return app.api.createSubmission({tag: `${t}n${n}`, context: ctx.path, submitter: people.au.username, title: `Submission ${t}n${n}`, ...extra});
        },
        /** Every email of a person since `since`, oldest first. */
        async mails(key, since) {
            const res = await app.mail._search({to: people[key].mail, since});
            const out = [];
            for (const m of (res.messages || []).slice().reverse()) {
                const body = flat((await app.mail.fullMessage(m.ID)).Text, 20_000) || '';
                out.push({subject: m.Subject, from: m.From && `${m.From.Name} <${m.From.Address}>`, to: (m.To || []).map((x) => x.Address), opens: body.slice(0, 120), ends: body.slice(-200), unsubscribe: /unsubscribe/i.test(body)});
            }
            return out;
        },
        /** The person's Tasks rows, in a browser of its own. */
        async tasks(key) {
            const {TasksPanel} = require('../../../pages/NotificationsPages.js');
            const s = await W.as(key);
            try {
                await s.page.goto(W.url(`dashboard/${key === 'au' ? 'mySubmissions' : 'editorial'}`));
                await idle(s.page);
                const p = new TasksPanel(s.page);
                await p.open();
                await sleep(600);
                return (await p.rowTexts()).map((x) => flat(x, 260));
            } finally {
                await s.close();
            }
        },
        /** The workflow by address, settled; its window's text. */
        async workflow(R, s, id, name, {menu = null, author = false} = {}) {
            await s.page.goto(W.url(`dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}${menu ? `&workflowMenuKey=${menu}` : ''}`));
            await idle(s.page);
            await sleep(1500);
            const {file, data} = await R.snap(s.page, name);
            return {file, text: flat(data.text.dialog, 1500)};
        },
    };
    return W;
}
const discussionsOf = (text) => {
    const i = (text || '').search(/Tasks & Discussions Add|Tasks & Discussions/);
    return i < 0 ? null : text.slice(i, i + 700);
};

// ---------------------------------------------------------------------------------------------
// The wizard

const wiz = (app) => require(path.join(REPO, 'apps', app.name, 'playwright', 'pages', app.name === 'ojs' ? 'SubmissionWizardPage.js' : 'SubmissionWizardPages.js'));
const currentStep = async (page) => flat(await page.locator('.pkpSteps__step__label--current').innerText().catch(() => ''), 80).replace(/^\d+\s*/, '');

async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    if (text) await page.keyboard.type(text);
}

async function begin(R, W, s, title, name) {
    const {page} = s;
    await page.goto(W.url('submission'));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich(page, 'startSubmission-title-control', title);
    await R.snap(page, `${name}-start`);
    for (const label of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name: label});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: T});
    await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
    await idle(page);
    return {id: Number(new URL(page.url()).searchParams.get('id')), wizardUrl: page.url()};
}

const footerButtons = (page) => page.locator('.submissionWizard__footer button').evaluateAll((bs) => bs.map((b) => `${b.innerText.trim()}${b.disabled ? ' (disabled)' : ''}`)).catch(() => []);

/** Every step to "Submit" and its question, then what the screen says at once and 12 s later. */
async function submitDraft(R, W, s, {comments, name}) {
    const {page} = s, {app} = W, X = wiz(app);
    const out = {steps: []};
    for (let i = 0; i < 9; i++) {
        const step = await currentStep(page);
        out.steps.push(step);
        if (/(^|\s)Review$/.test(step)) break;
        if (await page.locator('#titleAbstract-abstract-control-en_ifr').isVisible().catch(() => false)) await typeRich(page, 'titleAbstract-abstract-control-en', 'An abstract.');
        if (step === 'Upload Files') {
            if (app.name === 'ojs') await new X.SubmissionWizardPage(page, W.path).uploadFile();
            else if (app.name === 'omp') await X.uploadWizardFile(page, 'manuscript.txt');
            else await X.addGalleyFile(page, {label: 'PDF'});
        }
        if (await page.locator(`#${COMMENT_BOX}_ifr`).isVisible().catch(() => false)) {
            out.commentStep = step;
            if (comments) await typeRich(page, COMMENT_BOX, comments);
        }
        if (W.isOPS && (await page.getByRole('radio', {name: 'This preprint has not been published elsewhere.'}).isVisible().catch(() => false))) await X.setRelationStatus(page);
        await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click();
        await sleep(1200);
        await idle(page);
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    const review = await R.snap(page, `${name}-review`);
    out.problems = flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 2000}).catch(() => ''), 300);
    out.commentsOnReview = comments ? (review.data.text.main || '').includes(comments) : undefined;
    const log = serverLog(app), from = log.mark(), mark = s.mark();
    await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Submit', exact: true}).click();
    const dlg = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Submit', exact: true})}).last();
    await dlg.waitFor({timeout: 20_000});
    const answer = page.waitForResponse((r) => /\/submissions\/\d+\/submit/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await dlg.getByRole('button', {name: 'Submit', exact: true}).click();
    const r = await answer;
    out.status = r && r.status();
    if (r && r.status() >= 500) out.answer = flat(await r.text().catch(() => null), 400);
    await page.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 10_000}).catch(() => {});
    await idle(page);
    const now = await R.snap(page, `${name}-pressed`, {png: true});
    Object.assign(out, {file: now.file, notices: now.notices, complete: /Submission complete/.test(now.data.text.main || ''), dialog: flat(now.data.text.dialog, 300), footer: await footerButtons(page), text: flat(now.data.text.main, 300)});
    if (!out.complete) {
        await sleep(12_000);
        const later = await R.snap(page, `${name}-pressed-12s`);
        out.later = {file: later.file, notices: later.notices, footer: await footerButtons(page), dialog: flat(later.data.text.dialog, 200), foot: flat(await page.locator('.submissionWizard__footer').innerText().catch(() => null), 200)};
    }
    out.serverLog = log.since(from, {only: `/${W.path}/`}).slice(0, 6).map((x) => flat(x, 400));
    return {...out, ...s.since(mark)};
}

/** Settings › Users & Roles: "Disable User" on a person, "OK". */
async function disable(R, W, s, key, name) {
    const {UsersListPage, DisableUserWindow} = require('../../../pages/UsersManagementPages.js');
    const p = W.people[key], list = new UsersListPage(s.page, W.path);
    await list.goto();
    await list.search(p.username);
    const row = list.row(p.name);
    await list.chooseAction(row, 'Disable User');
    const win = new DisableUserWindow(s.page, `Disable ${p.name}`);
    await win.expectForm();
    await R.snap(s.page, `${name}-window`);
    await win.ok();
    await idle(s.page);
    const {file, notices} = await R.snap(s.page, `${name}-done`);
    return {file, notices, stored: sql(W.app, `SELECT disabled FROM users WHERE username = '${p.username}'`).trim()};
}

async function draft(app) {
    const R = recorder('draft'), W = await world(app), {people, isOPS} = W;
    R.facts.context = W.path;
    const m = await W.as('mgr'), a = await W.as('au');
    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
    const editorRole = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name];
    const legs = (process.env.LEGS || `control,disabled,quiet${isOPS ? '' : ',assistant'}`).split(',');
    for (const how of legs) {
        await R.step(how, async () => {
            const who = {control: 'se1', disabled: 'se2', quiet: 'se3', assistant: 'fu'}[how];
            const out = await begin(R, W, a, `Draft ${how} ${W.t}`, `au-${how}`);
            const panel = new ParticipantsPanel(m.page, W.path);
            await panel.goto(out.id);
            const w = await panel.openAssign();
            const options = await w.roleOptions();
            const role = how === 'assistant' ? options.find((o) => /Funding/i.test(o)) : editorRole;
            await w.chooseRole(role);
            await w.search('');
            await w.choosePerson(people[who].name);
            await w.ok();
            const seen = await W.workflow(R, m, out.id, `mgr-${how}-assigned`);
            out.assigned = seen.text.includes(people[who].name);
            if (how !== 'control') out.disable = await disable(R, W, m, who, `mgr-${how}-disable`);
            const since = new Date();
            await a.page.goto('about:blank');
            await a.page.goto(out.wizardUrl);
            await a.page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
            await idle(a.page);
            out.sent = await submitDraft(R, W, a, {comments: how === 'quiet' ? null : 'A note to the editors.', name: `au-${how}`});
            // The wizard left and entered again from inside, once (leg quiet): "Back", "Continue", "Submit" if offered.
            if (!out.sent.complete && how === 'quiet') {
                const foot = a.page.locator('.submissionWizard__footer'), k2 = a.mark(), t2 = {};
                await foot.getByRole('button', {name: 'Back', exact: true}).click();
                await sleep(1200);
                await foot.getByRole('button', {name: 'Continue', exact: true}).click();
                await sleep(2500);
                await idle(a.page);
                t2.file = (await R.snap(a.page, `au-${how}-review-again`, {png: true})).file;
                t2.footer = await footerButtons(a.page);
                t2.problems = flat(await a.page.locator('.submissionWizard__review_errors').innerText({timeout: 2000}).catch(() => ''), 300);
                const again = foot.getByRole('button', {name: 'Submit', exact: true});
                if ((await again.count()) && (await again.isEnabled())) {
                    await again.click();
                    const dlg = a.page.getByRole('dialog').filter({has: a.page.getByRole('button', {name: 'Submit', exact: true})}).last();
                    await dlg.getByRole('button', {name: 'Submit', exact: true}).click();
                    await sleep(4000);
                    await idle(a.page);
                    const {file, notices, data} = await R.snap(a.page, `au-${how}-submit-again`, {png: true});
                    t2.second = {file, notices, footer: await footerButtons(a.page), text: flat(data.text.main, 250), dialog: flat(data.text.dialog, 250)};
                }
                out.fromInside = {...t2, ...a.since(k2)};
            }
            // The wizard's address opened afresh: an address that differs by its hash alone would not reload the page.
            const k = a.mark();
            await a.page.goto('about:blank');
            await a.page.goto(out.wizardUrl.replace(/#.*$/, ''));
            await idle(a.page);
            const again = await R.snap(a.page, `au-${how}-wizard-again`);
            out.wizardAgain = {file: again.file, text: flat(again.data.text.main, 250), ...a.since(k)};
            await a.page.goto(W.url('dashboard/mySubmissions'));
            await idle(a.page);
            out.auDashboard = flat((await R.snap(a.page, `au-${how}-dashboard`)).data.text.main, 700);
            const mine = await W.workflow(R, a, out.id, `au-${how}-workflow`, {author: true, menu: isOPS ? 'publication_discussions' : null});
            out.auDiscussions = discussionsOf(mine.text);
            const after = await W.workflow(R, m, out.id, `mgr-${how}-workflow`, {menu: isOPS ? 'workflow_5' : 'workflow_1'});
            out.mgrDiscussions = discussionsOf(after.text);
            // Where the manager would notice it: the "Needs editor" and "Active submissions" views.
            out.mgrViews = {};
            for (const view of ['needs-editor', 'active']) {
                await m.page.goto('about:blank');
                await m.page.goto(W.url(`dashboard/editorial?currentViewId=${view}`));
                await idle(m.page);
                await sleep(1000);
                const {data} = await R.snap(m.page, `mgr-${how}-view-${view}`);
                const at = data.text.main || '';
                out.mgrViews[view] = {heading: flat(at, 60), listed: at.includes(`Draft ${how} ${W.t}`), row: flat(at.slice(Math.max(0, at.indexOf(`Draft ${how} ${W.t}`))), 220)};
            }
            await W.workflow(R, m, out.id, `mgr-${how}-workflow-again`, {menu: isOPS ? 'workflow_5' : 'workflow_1'});
            await m.page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
            await sleep(2500);
            await idle(m.page);
            out.log = flat((await R.snap(m.page, `mgr-${how}-log`)).data.text.dialog, 1500);
            await sleep(3000);
            out.mails = {};
            for (const key of ['au', 'mgr', 'ed', who]) out.mails[key] = await W.mails(key, since);
            out.tasks = {mgr: (await W.tasks('mgr')).filter((x) => x.includes(how) || /note to the editors/.test(x)), au: await W.tasks('au')};
            out.db = {
                submission: sql(app, `SELECT submission_progress, date_submitted IS NOT NULL, stage_id FROM submissions WHERE submission_id = ${out.id}`).trim(),
                items: sql(app, `SELECT edit_task_id, title FROM edit_tasks WHERE assoc_id = ${out.id}`).trim(),
            };
            return out;
        });
    }
    await m.close();
    await a.close();
}

// ---------------------------------------------------------------------------------------------
async function setBox(R, W, key, which) {
    const {ProfilePage} = require('../../../pages/ProfilePage.js');
    const s = await W.as(key);
    try {
        const p = new ProfilePage(s.page, W.path);
        await p.goto('notifications');
        const pair = p.notificationPair('notificationNewQuery');
        if (which === 'enable') await pair.allow.uncheck();
        else await pair.email.check();
        await loc(s.page, `Profile › Notifications, "Discussion added.": the ${which} box`, which === 'enable' ? pair.allow : pair.email);
        await p.save();
        await p.goto('notifications');
        const {file} = await R.snap(s.page, `${key}-boxes`);
        return {file, allow: await pair.allow.isChecked(), noEmail: await pair.email.isChecked()};
    } finally {
        await s.close();
    }
}

async function box(app) {
    const R = recorder('box'), W = await world(app), {people, isOPS, isOMP} = W;
    R.facts.context = W.path;
    const three = ['se1', 'se3', 'se4'];
    const assign = (list) => list.map((k) => ({username: people[k].username, role: 'sectionEditor', ...(k === 're' ? {recommendOnly: true} : {})}));
    const read = async (since, control, keys = [...three, 'au']) => {
        await app.mail.find({to: people[control].mail, since, timeoutMs: 30_000}).catch(() => {});
        await sleep(4000);
        const mails = {}, tasks = {};
        for (const k of keys) mails[k] = await W.mails(k, since);
        for (const k of keys) tasks[k] = await W.tasks(k);
        return {mails, tasks};
    };
    await R.step('se3 unticks Enable', () => setBox(R, W, 'se3', 'enable'));
    await R.step('se4 ticks Do not send', () => setBox(R, W, 'se4', 'email'));

    await R.step('control: a discussion from the panel', async () => {
        const {TasksDiscussionsPanel} = require('../../../pages/TasksDiscussionsPages.js');
        const sub = await W.seed({participants: assign(three)});
        const s = await W.as('mgr');
        const panel = new TasksDiscussionsPanel(s.page, W.path, {title: isOPS ? 'Production Tasks & Discussions' : 'Desk Review Tasks & Discussions'});
        await panel.gotoEditorial(sub.submissionId, isOPS ? 'workflow_5' : 'workflow_1');
        const win = await panel.openAdd();
        await win.nameField().fill('Opened from the panel');
        for (const k of three) await win.tick(people[k].username);
        await win.typeMessage('Words of the panel.');
        const since = new Date();
        const answer = await win.saveAndAnswer();
        await R.snap(s.page, 'mgr-panel-saved');
        await s.close();
        return {status: answer.status(), ...(await read(since, 'se1', three))};
    });

    await R.step('the wizard\'s comments', async () => {
        const draftSeed = await W.seed({submitted: false, participants: assign(three)});
        const a = await W.as('au');
        await a.page.goto(W.url(`submission?id=${draftSeed.submissionId}`));
        await a.page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
        await idle(a.page);
        const since = new Date();
        const sent = await submitDraft(R, W, a, {comments: 'Words of the wizard.', name: 'au-comments'});
        await a.close();
        const m = await W.as('mgr');
        const after = await W.workflow(R, m, draftSeed.submissionId, 'mgr-comments-workflow', {menu: isOPS ? 'workflow_5' : 'workflow_1'});
        await m.close();
        return {sent, discussions: discussionsOf(after.text), ...(await read(since, 'se1'))};
    });

    if (isOPS) {
        await R.step('control: a Moderator limited to recommendations', async () => {
            const sub = await W.seed({participants: assign([...three, 're'])});
            const s = await W.as('re');
            const seen = await W.workflow(R, s, sub.submissionId, 're-workflow', {menu: 'workflow_5'});
            const buttons = (await s.page.locator('[role="dialog"] button:visible').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean);
            await s.close();
            return {limited: /Only allowed to recommend/.test(seen.text), recommendButtons: buttons.filter((x) => /recommend/i.test(x)), buttons};
        });
        return;
    }
    for (const stage of isOMP ? ['internal', 'external'] : ['external']) {
        await R.step(`a recommendation, ${stage}`, async () => {
            const sub = await W.seed({
                participants: assign([...three, 're']),
                decisions: [stage === 'internal' ? 'sendInternalReview' : isOMP ? 'skipInternalReview' : 'sendExternalReview'],
                reviewRounds: [isOMP ? {stage, reviewers: []} : {reviewers: []}],
            });
            const s = await W.as('re');
            await W.workflow(R, s, sub.submissionId, `re-${stage}-round`);
            const button = s.page.getByRole('button', {name: 'Recommend Accept', exact: true}).first();
            await button.click();
            await s.page.waitForURL(/decision\/record/, {timeout: T});
            await idle(s.page);
            await s.page.locator('.composer__loadingTemplateMask').waitFor({state: 'detached', timeout: T}).catch(() => {});
            await sleep(1000);
            const page1 = await R.snap(s.page, `re-${stage}-notify-editors`);
            const since = new Date(), mark = s.mark();
            const answered = s.page.waitForResponse((r) => /\/decisions$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST', {timeout: T});
            await s.page.getByRole('button', {name: 'Record Decision', exact: true}).click();
            const answer = await answered;
            await idle(s.page);
            const done = await R.snap(s.page, `re-${stage}-recorded`);
            const out = {status: answer.status(), to: flat((page1.data.text.main || '').match(/To\s[\s\S]{0,200}/)?.[0], 200), closing: flat(done.data.text.dialog || done.data.text.main, 250), ...s.since(mark)};
            await s.close();
            return {...out, ...(await read(since, 'se1', [...three, 're']))};
        });
    }
}

// ---------------------------------------------------------------------------------------------
async function row(app) {
    const R = recorder('row'), W = await world(app), {people, isOPS, isOMP} = W;
    R.facts.context = W.path;
    const {TasksPanel} = require('../../../pages/NotificationsPages.js');
    const all = ['mgr', 'se1', 'au'].map((k) => people[k].username);
    const TK = (title, more = {}) => ({title, creator: people.mgr.username, participants: all, message: `Message of ${title}.`, ...more});
    const participants = [{username: people.se1.username, role: 'sectionEditor'}];
    const cases = isOPS
        ? [
              {name: 'Unposted talk', seed: {participants, tasks: [TK('Unposted talk')]}},
              {name: 'Posted talk', seed: {participants, published: true, tasks: [TK('Posted talk', {stage: 'production'})]}},
          ]
        : [
              {name: 'Desk talk', seed: {participants, tasks: [TK('Desk talk')]}},
              {name: 'Review talk', seed: {participants, decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview'], reviewRounds: [isOMP ? {stage: 'external', reviewers: []} : {reviewers: []}], tasks: [TK('Review talk')]}},
              {name: 'Copyediting talk', earlier: 'Earlier talk', seed: {participants, decisions: isOMP ? ['skipInternalReview', 'accept'] : ['sendExternalReview', 'accept'], tasks: [TK('Copyediting talk'), TK('Earlier talk', {stage: 'submission'})]}},
              {name: 'Published talk', seed: {participants, published: true, ...(app.name === 'ojs' ? {issue: {volume: 1, number: '1', year: 2026}} : {}), tasks: [TK('Published talk', {stage: 'submission'})]}},
          ];
    const names = [];
    for (const c of cases) {
        await R.step(`seed ${c.name}`, async () => {
            c.id = (await W.seed(c.seed)).submissionId;
            names.push([c.name, c.id], ...(c.earlier ? [[c.earlier, c.id]] : []));
            return c.id;
        });
    }
    for (const key of ['au', 'se1', 'mgr']) {
        const s = await W.as(key);
        const home = W.url(`dashboard/${key === 'au' ? 'mySubmissions' : 'editorial'}`);
        const press = async (rowText, name) => {
            await s.page.goto(home);
            await idle(s.page);
            const p = new TasksPanel(s.page);
            await p.open();
            await sleep(500);
            const target = p.row(rowText).first();
            if (!(await target.count())) return {listed: false, rows: (await p.rowTexts()).map((x) => flat(x, 160))};
            const sentence = flat(await target.innerText(), 260);
            const href = await p.link(target).getAttribute('href');
            const mark = s.mark();
            await p.link(target).click();
            await s.page.waitForLoadState('load');
            await sleep(2500);
            await idle(s.page);
            const {file, data} = await R.snap(s.page, `${key}-${name}`, {png: true});
            const text = flat(data.text.dialog, 6000) || '';
            const heads = await s.page.locator('[role="dialog"] h2:visible, [role="dialog"] h3:visible').allInnerTexts();
            return {
                file, sentence, href: flat(href, 200), url: s.page.url().replace(/^.*index\.php/, ''), headings: heads.map((x) => flat(x, 80)),
                page: text ? undefined : flat(data.text.main, 300), discussionsPanel: discussionsOf(text), itemShown: typeof rowText === 'string' && text.includes(rowText), ...s.since(mark),
            };
        };
        for (const [name] of names) await R.step(`${key} · ${name}`, () => press(name, name.replace(/ /g, '-')));
        if (isOPS && key === 'mgr') await R.step('mgr · the "needs a moderator" row', () => press(/moderator needs to be assigned/, 'needs-moderator'));
        if (key === 'au') await R.step('au · the "new version" row', () => press(/A new version of your submission/, 'new-version'));
        if (!isOPS && key === 'mgr') await R.step('mgr · the "needs an editor" row', () => press(/editor needs to be assigned/, 'needs-editor'));
        if (isOPS && key === 'au') {
            // From the landing, the Author's own way to the discussion.
            await R.step('au · the menu entry after the landing', async () => {
                await press('Unposted talk', 'Unposted-talk-again');
                const link = s.page.getByRole('link', {name: /Discussions/}).first();
                const label = flat(await link.innerText());
                await link.click();
                await sleep(2000);
                await idle(s.page);
                const {file, data} = await R.snap(s.page, 'au-discussions-page');
                return {file, label, url: s.page.url().replace(/^.*index\.php/, ''), itemShown: (data.text.dialog || '').includes('Unposted talk')};
            });
        }
        await s.close();
    }
}

const RUN = {draft, box, row};
forEachApp(async (app) => {
    for (const part of PARTS) {
        if (!RUN[part]) throw new Error(`i1.js: no part "${part}" (${Object.keys(RUN).join(', ')})`);
        console.log(`== ${app.name} ${part} ${new Date().toISOString()}`);
        await RUN[part](app);
    }
});
