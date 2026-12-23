// U37 "Discussions" on stable-3_5_0, claim check chunk K1: the stage's list and its rows, on OJS, OMP
// and OPS (the spec's Purpose, Actors, Rules 1-5, 17 and 19, register A12). Entry script; the only other
// script it needs is ../W1/lib.js (the list's and windows' locators and helpers). No assertions: every
// screen is saved with screen() as <part>-<nn>-<name>-<run>-<app>.json, and what a part read is in
// <part>-facts-<run>-<app>.json. A step that fails is recorded under `errors` and the part goes on.
//
// Re-run, one part per process, each part twice (PROBE_RUN=s1, then s2); the version's probe servers must
// be up. Each part makes its own scratch context, accounts and submissions and touches nothing else:
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U37-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K1/k1.js
//
// PART (a comma-separated list; the default is every part but the clock's two):
//   stages    every stage's list as the Journal Manager and the Author (heading, columns, buttons, the
//             empty line); no due date, owner, start, complete or history anywhere; Settings › Workflow's
//             tabs and the emails list; a decision recorded on screen and the next stage's list
//   roles     the lists of Submission, Copyediting and Production, one account per permission level:
//             rows, "Add discussion", "Order", strips, "Closed" boxes, the discussion's window
//   assigned  manager-level people assigned to the submission, in a manager-level role and in another one
//   review    {OJS OMP} the review stages, the Reviewer's form at each step, completed, declined, cancelled
//   rows      one list from empty to four rows: cells, "—", "Order", "Closed", a closed one's replies, "Delete"
//   round2    {OJS OMP} a second review round's list; every app: a list of 30, and "Order" by a Section
//             Editor who does not see every row
//   earlySave the control for clockB's late "OK": the Author's same edit within the hour
//   clockA    the one-hour limit: discussions seeded by each role, read at once; the state goes to
//             clock-state-<run>-<app>.json (outFile('clock-state.json')), which clockB reads
//   clockB    started 45 minutes or more after clockA under the same PROBE_RUN: waits for minute 57, opens
//             the Author's "Edit", waits past the hour, presses "OK", then reads every role's row again
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, outFile} = require('../../../probe');
const L = require('../W1/lib.js');
const {sleep, flat} = L;

const ALL = ['stages', 'roles', 'assigned', 'review', 'rows', 'round2', 'earlySave'];
const PARTS = (process.env.PART || ALL.join(',')).split(',').map((s) => s.trim()).filter(Boolean);

// ---------------------------------------------------------------------------------------------
// Bookkeeping, scratch data.

function recorder(part) {
    const facts = {part, startedAt: new Date().toISOString(), errors: []};
    let n = 0;
    return {
        facts,
        async snap(page, name) {
            n += 1;
            const data = await screen(page);
            const file = `${part}-${String(n).padStart(2, '0')}-${name}`;
            record(file, data);
            return {...data, file};
        },
        async step(name, fn) {
            try {
                const out = await fn();
                if (out !== undefined) facts[name] = out;
                console.log(`[${part}] ${name}: ${JSON.stringify(out === undefined ? 'done' : out).slice(0, 700)}`);
                return out;
            } catch (error) {
                const m = String(error && error.message ? error.message : error).slice(0, 700);
                facts.errors.push({step: name, error: m});
                console.log(`[${part}] ${name}: ERROR ${m}`);
                return null;
            } finally {
                record(`${part}-facts`, facts);
            }
        },
    };
}

const NAMES = {
    mgr: ['Mona', 'Manager', ['manager']], mg2: ['Mina', 'Secondmanager', ['manager']],
    ed: ['Edda', 'Editorly', ['editor']], pe: ['Pelle', 'Productioned', ['productionEditor']],
    se: ['Sena', 'Sectioned', ['sectionEditor']], se2: ['Sven', 'Othersection', ['sectionEditor']],
    ge: ['Gwen', 'Guested', ['guestEditor']],
    ce: ['Cora', 'Copyedit', ['copyeditor']], le: ['Leif', 'Layouter', ['layoutEditor']],
    pr: ['Pru', 'Proofer', ['proofreader']], fc: ['Finn', 'Funder', ['funding']],
    au: ['Aura', 'Author', ['author']],
    mse: ['Maja', 'Managersection', ['manager', 'sectionEditor']],
    mce: ['Milo', 'Managercopy', ['manager', 'copyeditor']],
    mau: ['Maud', 'Managerauthor', ['manager', 'author']],
    rva: ['Rhea', 'Accepting', ['externalReviewer']], rvi: ['Rory', 'Invited', ['externalReviewer']],
    rvd: ['Rita', 'Declining', ['externalReviewer']], rvx: ['Rolf', 'Cancelled', ['externalReviewer']],
    rvc: ['Rosa', 'Completing', ['externalReviewer']],
    rin: ['Ines', 'Internal', ['internalReviewer']],
};
/** Who each app's scratch context holds: OMP has no Guest Editor, OPS five roles only. */
function castOf(app, keys) {
    const none = {ojs: ['rin'], omp: ['ge'], ops: ['ed', 'pe', 'ge', 'ce', 'le', 'pr', 'fc', 'mce', 'rva', 'rvi', 'rvd', 'rvx', 'rvc', 'rin']}[app.name];
    return keys.filter((k) => !none.includes(k));
}

async function context(app, prefix, keys, {adminRoles = null, ...extra} = {}) {
    const t = tag(`u37sk1${prefix}`);
    const people = {};
    for (const k of castOf(app, keys)) {
        const [givenName, familyName, roles] = NAMES[k];
        const username = `${k}${t}`;
        people[k] = {key: k, username, givenName, familyName, roles, name: `${givenName} ${familyName}`, mail: `${username}@mail.test`};
    }
    const users = Object.values(people).map(({username, givenName, familyName, roles}) => ({username, givenName, familyName, roles}));
    if (adminRoles) users.push({username: 'admin', roles: adminRoles});
    const ctx = await app.api.createContext({tag: t, context: {name: `Context ${t}`}, users, ...extra});
    people.admin = {key: 'admin', username: 'admin', name: 'admin admin'};
    return {t, path: ctx.path, people, has: (k) => !!people[k]};
}

/** Decisions that leave a submission on Production, and the review rounds they pass. */
const toProduction = (app) => (app.name === 'ops' ? {} : {decisions: ['skipExternalReview', 'sendToProduction']});
function throughReview(app, {stop = 'production', rounds = [{reviewers: []}], internal = [{stage: 'internal', reviewers: []}]} = {}) {
    if (app.name === 'ops') return {};
    const tail = {review: [], copyediting: ['accept'], production: ['accept', 'sendToProduction']}[stop];
    if (app.name === 'omp') {
        return {decisions: ['sendInternalReview', 'sendExternalReview', ...tail], reviewRounds: [...internal, ...rounds.map((r) => ({stage: 'external', ...r}))]};
    }
    return {decisions: ['sendExternalReview', ...tail], reviewRounds: rounds};
}

const ROLE_KEY = {se: 'sectionEditor', se2: 'sectionEditor', ge: 'guestEditor', ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', fc: 'funding'};
const participantsOf = (C, keys) => keys.filter((k) => C.has(k)).map((k) => ({username: C.people[k].username, role: ROLE_KEY[k]}));

async function submission(app, C, suffix, spec) {
    const {submitter = 'au', tasks = [], ...rest} = spec;
    return app.api.createSubmission({
        tag: `${C.t}${suffix}`, context: C.path, submitter: C.people[submitter].username, title: `Submission ${C.t}${suffix}`,
        ...rest,
        ...(tasks.length ? {tasks: tasks.map(({by, to, ...x}) => ({creator: C.people[by].username, participants: [...new Set(to)].filter((k) => C.has(k)).map((k) => C.people[k].username), ...x}))} : {}),
    });
}

/** A browser signed in as one of the cast; browser questions are kept in `asked` and accepted. */
async function as(app, C, key) {
    const b = await launch(app);
    b.asked = [];
    b.answer = 'accept';
    b.page.on('dialog', (d) => {
        b.asked.push({type: d.type(), message: d.message()});
        (b.answer === 'accept' || d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {});
    });
    await signIn(b.page, C.people[key].username, {contextPath: C.path});
    b.key = key;
    return b;
}

const AUTHOR_KEYS = new Set(['au']);
const viewOf = (key) => (AUTHOR_KEYS.has(key) ? 'mySubmissions' : 'editorial');
/** The menu key of a stage's list; a preprint's Author finds it at the Preprint entry "Discussions". */
const menuKey = (app, key, stage) => (app.name === 'ops' && AUTHOR_KEYS.has(key) ? 'publication_discussions' : stage);
async function open(b, app, C, id, stage, opts = {}) {
    await L.openStage(b.page, app, C.path, id, menuKey(app, b.key, stage), {view: viewOf(b.key), ...opts});
    // The workflow page can put an "Error" window over itself as it loads (a manager assigned as the
    // Author, on Copyediting): kept in `errorWindows`, its "OK" pressed.
    for (let i = 0; i < 3; i++) {
        const err = b.page.locator('[role="dialog"]:visible').filter({has: b.page.getByRole('heading', {name: 'Error', exact: true})}).last();
        if (!(await err.count())) break;
        (b.errorWindows = b.errorWindows || []).push(`${stage} (${opts.view || viewOf(b.key)}): ${flat(await err.innerText(), 200)}`);
        await err.getByRole('button', {name: 'OK', exact: true}).click();
        await sleep(700);
        await idle(b.page);
    }
}

// ---------------------------------------------------------------------------------------------
// Reads.

const orderLink = (page) => L.grid(page).locator('.header a.pkp_linkaction_orderItems, .header a:text-is("Order")').first();
const cancelLink = (form) => form.locator('a.cancelButton, a[id^="cancelFormButton"]').last();

/** The list's furniture as a person sees it: what is visible in its header and around its table. */
async function furniture(page) {
    const g = L.grid(page);
    if (!(await g.count())) return {present: false};
    const base = await L.readGrid(page);
    const more = await g.evaluate((el) => {
        const vis = (n) => !!n && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden';
        const t = (n) => (n ? n.innerText.replace(/\s+/g, ' ').trim() : null);
        const table = el.querySelector('table');
        const box = (n) => { const r = n.getBoundingClientRect(); return {x: Math.round(r.x), y: Math.round(r.y), right: Math.round(r.right)}; };
        return {
            visibleHeaderLinks: [...el.querySelectorAll('.header a')].filter(vis).map((a) => ({text: t(a), ...box(a)})),
            table: table && box(table),
            headerText: t(el.querySelector('.header')),
            wholeText: t(el).slice(0, 1500),
            finishControls: [...el.querySelectorAll('.order_finish_controls a')].filter(vis).map((a) => ({text: t(a), ...box(a)})),
        };
    });
    return {...base, ...more};
}

/** Every row's strip, by its place in the list: the links offered, and "Delete"'s colour. */
async function strips(page) {
    const rows = L.gridRows(page);
    const out = [];
    for (let i = 0; i < (await rows.count()); i++) {
        const row = rows.nth(i);
        const name = flat(await row.locator('td').first().innerText(), 80);
        const arrow = row.locator('a.show_extras').first();
        if (!(await arrow.count()) || !(await arrow.isVisible())) { out.push({name, arrow: false, actions: []}); continue; }
        await arrow.click();
        await sleep(350);
        const links = row.locator('xpath=following-sibling::tr[1]').locator('a:visible');
        const actions = await links.evaluateAll((as) => as.map((a) => ({text: a.innerText.trim(), color: getComputedStyle(a).color})));
        out.push({name, arrow: true, actions: actions.map((a) => a.text), deleteColor: (actions.find((a) => a.text === 'Delete') || {}).color, editColor: (actions.find((a) => a.text === 'Edit') || {}).color});
    }
    return out;
}

/** One person's view of a stage's list, short: rows, buttons, boxes, strips. */
async function view(R, b, name) {
    const g = await furniture(b.page);
    await R.snap(b.page, name);
    if (!g.present) return {present: false, url: b.page.url(), text: flat(await b.page.locator('body').innerText(), 500)};
    const s = await strips(b.page);
    return {
        heading: g.heading,
        links: g.visibleHeaderLinks.map((a) => a.text),
        emptyLine: g.emptyLine,
        rows: g.rows.map((r, i) => ({
            name: s[i] && s[i].name.replace(/^Settings /, ''),
            strip: s[i] && (s[i].arrow ? s[i].actions.join('+') : 'no arrow'),
            closed: r.closedBox && `${r.closedBox.checked ? 'ticked' : 'unticked'}${r.closedBox.disabled ? ', greyed' : ''}`,
            replies: r.cells[3],
        })),
    };
}

/** A discussion's window, short; closed again with its own "Close". */
async function windowOf(R, b, subject, name) {
    const d = await L.openDiscussion(b.page, subject);
    if (!d) return null;
    await R.snap(b.page, name);
    const w = await L.readDiscussion(b.page, d);
    await L.closeWindow(b.page, d);
    return {title: w.title, participants: w.participants, edit: w.editLink, addMessage: w.addMessage, leave: w.leaveDiscussion, notes: (w.notes || []).map((n) => ({text: flat(n.cells.join(' | '), 160), arrow: n.arrow})), text: flat(w.text, 700)};
}

/** Add Message, a text, "OK", in the window of a row. */
async function reply(b, subject, text) {
    const d = await L.openDiscussion(b.page, subject);
    if (!d) return {row: false};
    const f = await L.openReply(b.page, d);
    await L.typeMessage(b.page, f, text);
    return L.pressReplyOk(b.page, f);
}

const TASK_WORDS = /\bdue\b|deadline|owner|responsible|assignee|\bstart\b|begin|complete|history|\btask\b/gi;
const taskWords = (text) => [...new Set((String(text || '').match(TASK_WORDS) || []).map((w) => w.toLowerCase()))];

/** The names of the list's rows, in order. */
const order = async (page) => (await L.readGrid(page)).rows.map((r) => r.cells[0].replace(/^Settings /, ''));

/** The "Order" mode's drag: row `from` dropped above row `to`, with the mouse. */
async function drag(page, from, to) {
    const rows = L.gridRows(page);
    await rows.nth(from).scrollIntoViewIfNeeded();
    const a = await rows.nth(from).boundingBox();
    const z = await rows.nth(to).boundingBox();
    const x = a.x + Math.min(300, a.width / 2);
    await page.mouse.move(x, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, a.y + a.height / 2 - 12, {steps: 4});
    await page.mouse.move(x, z.y + 3, {steps: 25});
    await sleep(300);
    await page.mouse.up();
    await sleep(700);
}

/** Send a decision from the workflow page's button on to its end. */
async function decide(R, app, b, button, label) {
    const page = b.page;
    await page.getByRole('button', {name: button, exact: true}).first().click();
    await page.waitForURL(/decision\/record/, {timeout: 45_000});
    await idle(page);
    for (let i = 0; i < 8; i++) {
        await sleep(1500);
        await idle(page);
        await R.snap(page, `${label}-step${i + 1}`);
        const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
        if (await rec.isVisible().catch(() => false)) {
            const saved = page.waitForResponse((r) => /\/decisions/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000});
            await rec.click();
            const st = (await saved).status();
            await sleep(1500);
            await idle(page);
            const done = await R.snap(page, `${label}-done`);
            return {status: st, dialog: flat(done.text.dialog, 300)};
        }
        await page.getByRole('button', {name: 'Continue', exact: true}).click();
    }
    return {status: null};
}

// ---------------------------------------------------------------------------------------------
// stages: td1, td2.
async function stages(app) {
    const R = recorder('stages');
    const {step, snap, facts} = R;
    const C = await context(app, 'st', ['mgr', 'se', 'ce', 'au']);
    facts.context = C.path;
    const ops = app.name === 'ops';
    const all = await submission(app, C, 'a', {participants: participantsOf(C, ['se', 'ce']), ...throughReview(app)});
    const fresh = ops ? null : await submission(app, C, 'b', {participants: participantsOf(C, ['se', 'ce'])});
    const rounds = Object.fromEntries((all.reviewRounds || []).map((r) => [r.stageId, r.id]));
    const keys = ops ? {production: 'workflow_5'} : {
        submission: 'workflow_1',
        ...(app.name === 'omp' ? {internalReview: `workflow_2_${rounds[2]}`} : {}),
        review: `workflow_3_${rounds[3]}`, copyediting: 'workflow_4', production: 'workflow_5',
    };
    const m = await as(app, C, 'mgr');
    const a = await as(app, C, 'au');
    for (const b of [m, a]) {
        for (const [stage, key] of Object.entries(keys)) {
            await step(`${b.key}-${stage}`, async () => {
                await open(b, app, C, all.submissionId, key);
                const g = await furniture(b.page);
                const data = await snap(b.page, `${b.key}-${stage}`);
                if (b.key === 'mgr') await shot(b.page, `stages-${b.key}-${stage}`);
                return {...g, lists: await b.page.locator('[id^="component-grid-queries-queriesgrid"]').count(), menu: flat((data.text.dialog || '').slice(0, 900), 900)};
            });
        }
    }
    await step('authorMenu', () => a.page.locator('[role="dialog"] nav, [role="dialog"] [data-cy="workflow-menu"], [role="dialog"] [data-pc-name="panelmenu"]').first().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean)));
    await loc(m.page, "the stage's discussion list", L.grid(m.page));

    // No due date, owner, start, complete or history: the two windows, the discussion's window, the strip.
    const last = 'workflow_5';
    await step('addWindow', async () => {
        await open(m, app, C, all.submissionId, last);
        const f = await L.openAdd(m.page);
        await snap(m.page, 'mgr-add-window');
        const r = await L.readForm(m.page, f);
        return {title: r.title, text: r.text, templates: r.templates, taskWords: taskWords(r.text.replace(/\{[^}]*\}/g, ''))};
    });
    await step('saveOne', async () => {
        const f = L.queryForm(m.page);
        await L.tick(m.page, C.people.se.name);
        await f.locator('input[name="subject"]').fill('Cover image');
        await L.typeMessage(m.page, f, 'Which image goes on the cover?');
        return L.pressOk(m.page, f);
    });
    await step('updateWindow', async () => {
        await open(m, app, C, all.submissionId, last);
        const f = await L.openEdit(m.page, 'Cover image');
        await snap(m.page, 'mgr-update-window');
        const r = await L.readForm(m.page, f);
        await cancelLink(f).click();
        await sleep(1000);
        return {title: r.title, text: r.text, taskWords: taskWords(r.text)};
    });
    await step('window', async () => {
        await open(m, app, C, all.submissionId, last);
        const s = await strips(m.page);
        const w = await windowOf(R, m, 'Cover image', 'mgr-window');
        return {strips: s, ...w, taskWords: taskWords(w.text)};
    });
    await step('settingsTabs', async () => {
        await m.page.goto(app.url(`/index.php/${C.path}/en/management/settings/workflow`));
        await idle(m.page);
        const d = await snap(m.page, 'mgr-settings-workflow');
        return {tabs: (await m.page.getByRole('tab').allInnerTexts()).map((t) => t.trim()), discussionWord: /discussion/i.test(d.text.main)};
    });
    await step('emailsList', async () => {
        await m.page.goto(app.url(`/index.php/${C.path}/en/management/settings/manageEmails`));
        await idle(m.page);
        const search = m.page.getByRole('searchbox').first();
        if (await search.count()) { await search.fill('Discussion'); await search.press('Enter'); await sleep(1500); await idle(m.page); }
        const d = await snap(m.page, 'mgr-manage-emails');
        return {names: (d.text.main || '').split('\n').map((x) => x.trim()).filter((x) => /^Discussion/.test(x))};
    });

    // A decision recorded on screen; the next stage's list.
    if (!ops) {
        const s = await as(app, C, 'se');
        await step('sendForReview', async () => {
            await open(s, app, C, fresh.submissionId, 'workflow_1');
            const before = await furniture(s.page);
            const buttons = (await s.page.locator('[role="dialog"] button:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
            const name = buttons.find((t) => /^Send for (Internal )?Review$/i.test(t)) || buttons.find((t) => /review/i.test(t) && !/participant/i.test(t));
            const done = await decide(R, app, s, name, 'se-send-review');
            await s.page.goto(app.url(`/index.php/${C.path}/en/dashboard/editorial?workflowSubmissionId=${fresh.submissionId}`));
            await idle(s.page);
            await L.grid(s.page).waitFor({timeout: 45_000});
            await idle(s.page);
            await sleep(500);
            const after = await furniture(s.page);
            await snap(s.page, 'se-after-send');
            return {pressed: name, before: {heading: before.heading, emptyLine: before.emptyLine}, done, after: {url: s.page.url(), heading: after.heading, rows: after.rows, emptyLine: after.emptyLine}};
        });
        await step('acceptFromReview', async () => {
            const x = await submission(app, C, 'c', {participants: participantsOf(C, ['se', 'ce']), ...throughReview(app, {stop: 'review'})});
            const round = x.reviewRounds.find((r) => r.stageId === 3);
            await open(s, app, C, x.submissionId, `workflow_3_${round.id}`);
            const done = await decide(R, app, s, 'Accept Submission', 'se-accept');
            await open(m, app, C, x.submissionId, 'workflow_4');
            const g4 = await furniture(m.page);
            await snap(m.page, 'mgr-copyediting-after-accept');
            await open(s, app, C, x.submissionId, 'workflow_4');
            const done2 = await decide(R, app, s, 'Send To Production', 'se-to-production');
            await open(m, app, C, x.submissionId, 'workflow_5');
            const g5 = await furniture(m.page);
            await snap(m.page, 'mgr-production-after-send');
            return {done, copyediting: {heading: g4.heading, rows: g4.rows, emptyLine: g4.emptyLine}, done2, production: {heading: g5.heading, rows: g5.rows, emptyLine: g5.emptyLine}};
        });
    }
}

// ---------------------------------------------------------------------------------------------
// roles: td3 (unassigned), td4 on Submission, Copyediting, Production.
async function roles(app) {
    const R = recorder('roles');
    const {step, snap, facts} = R;
    const C = await context(app, 'ro', ['mgr', 'mg2', 'ed', 'pe', 'se', 'se2', 'ge', 'ce', 'le', 'pr', 'fc', 'au', 'mse', 'mce', 'mau']);
    facts.context = C.path;
    const ops = app.name === 'ops';
    const people = {submission: ['se', 'ge', 'fc', 'au'], copyediting: ['se', 'ge', 'ce', 'au'], production: ['se', 'ge', 'le', 'pr', 'au']};
    const stageKey = {submission: 'workflow_1', copyediting: 'workflow_4', production: 'workflow_5'};
    const stagesHere = ops ? ['production'] : ['submission', 'copyediting', 'production'];
    const tasks = [];
    for (const stage of stagesHere) {
        const here = people[stage].filter((k) => C.has(k));
        tasks.push({title: 'Private talk', by: 'mg2', to: ['mg2', 'se2'], stage});
        tasks.push({title: 'Everyone in', by: 'mg2', to: ['mg2', 'se2', ...here], stage});
        for (const k of here) tasks.push({title: `Own ${k}`, by: k, to: [k, 'se2'], stage});
    }
    const sub = await submission(app, C, 'a', {participants: participantsOf(C, ['se', 'se2', 'ge', 'ce', 'le', 'pr', 'fc']), ...toProduction(app), tasks});
    const id = sub.submissionId;
    const matrix = {};
    facts.matrix = matrix;
    const windows = {};
    facts.windows = windows;

    const unassigned = ['mgr', 'ed', 'pe', 'mse', 'mce', 'mau', 'admin'].filter((k) => k === 'admin' || C.has(k));
    const everyone = [...unassigned, ...['se', 'ge', 'fc', 'ce', 'le', 'pr', 'au'].filter((k) => C.has(k))];
    const browsers = {};
    for (const k of everyone) {
        await step(`view-${k}`, async () => {
            const b = (browsers[k] = await as(app, C, k));
            matrix[k] = {};
            windows[k] = {};
            for (const stage of stagesHere) {
                const mine = unassigned.includes(k) || people[stage].includes(k);
                await open(b, app, C, id, stageKey[stage], {wait: mine});
                if (!mine) await sleep(2500);
                matrix[k][stage] = await view(R, b, `${k}-${stage}`);
                if (!matrix[k][stage].heading) continue;
                // An unassigned manager-level person's windows: on the last stage alone.
                if (unassigned.includes(k) && k !== 'mgr' && stage !== stagesHere[stagesHere.length - 1]) continue;
                await open(b, app, C, id, stageKey[stage]);
                windows[k][stage] = {everyone: await windowOf(R, b, 'Everyone in', `${k}-${stage}-window`)};
                if (stage === stagesHere[stagesHere.length - 1] || !unassigned.includes(k)) {
                    await open(b, app, C, id, stageKey[stage]);
                    const f = await L.openAdd(b.page);
                    const r = await L.readForm(b.page, f);
                    await snap(b.page, `${k}-${stage}-add`);
                    windows[k][stage].add = {title: r.title, boxes: r.boxes, editNotice: /You can update this discussion[^.]*\./.exec(r.text)?.[0] || null};
                    await b.page.locator('[role="dialog"]').filter({has: f}).last().getByRole('button', {name: 'Close', exact: true}).first().click();
                    await sleep(1500);
                    await idle(b.page);
                }
            }
            if (!unassigned.includes(k) || k === 'mgr') await shot(b.page, `roles-${k}-last-stage`);
            return matrix[k];
        });
    }

    // A manager-level person who is not a participant replies and becomes one.
    const last = stagesHere[stagesHere.length - 1];
    await step('managerReplyJoins', async () => {
        const b = browsers.mgr;
        await open(b, app, C, id, stageKey[last]);
        const before = await windowOf(R, b, 'Private talk', 'mgr-private-before');
        await open(b, app, C, id, stageKey[last]);
        const sent = await reply(b, 'Private talk', 'The manager joins in.');
        await open(b, app, C, id, stageKey[last]);
        const after = await windowOf(R, b, 'Private talk', 'mgr-private-after');
        return {before: before.participants, sent, after: after.participants, leave: [before.leave, after.leave]};
    });

    // Who presses "Closed", on what: every role on "Everyone in" of their stage, then on its own.
    const press = {};
    facts.press = press;
    for (const [k, stage] of [['se', last], ['ge', last], ['fc', 'submission'], ['ce', 'copyediting'], ['le', 'production'], ['pr', 'production'], ['mgr', last], ['admin', last], ['ed', last], ['pe', last]]) {
        if (!browsers[k] || !stagesHere.includes(stage)) continue;
        await step(`close-${k}`, async () => {
            const b = browsers[k];
            const out = {};
            await open(b, app, C, id, stageKey[stage]);
            out.close = await L.pressClosedBox(b.page, 'Everyone in');
            await open(b, app, C, id, stageKey[stage]);
            out.afterReload = (await view(R, b, `${k}-closed-${stage}`)).rows;
            // A person reads the closed one's strip on the others' pages too.
            if (k === 'se' || k === 'ce' || k === 'fc') {
                const other = browsers.au;
                await open(other, app, C, id, stageKey[stage]);
                out.authorSeesClosed = (await view(R, other, `au-closed-by-${k}`)).rows;
            }
            await open(b, app, C, id, stageKey[stage]);
            out.reopen = await L.pressClosedBox(b.page, 'Everyone in');
            await open(b, app, C, id, stageKey[stage]);
            out.afterReopen = (await L.readGrid(b.page)).rows.map((r) => [r.cells[0], r.closedBox && r.closedBox.checked]);
            out.asked = b.asked.slice();
            return (press[k] = out);
        });
    }
    await step('greyed-au', async () => {
        const b = browsers.au;
        await open(b, app, C, id, stageKey[last]);
        const box = L.gridRow(b.page, 'Own au').locator('input[type="checkbox"]').first();
        const at = await box.boundingBox();
        const html = await box.evaluate((el) => el.closest('td').outerHTML.replace(/\s+/g, ' ').slice(0, 500));
        await b.page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
        await sleep(1500);
        await open(b, app, C, id, stageKey[last]);
        return {disabled: await box.isDisabled(), checkedAfterPress: await box.isChecked(), html};
    });

    // The last person on the stage: an assistant's reply and an Author's reply on a closed discussion.
    await step('replyOnClosed', async () => {
        const b = browsers.mgr;
        await open(b, app, C, id, stageKey[last]);
        await L.pressClosedBox(b.page, 'Own au');
        const a = browsers.au;
        await open(a, app, C, id, stageKey[last]);
        const w = await windowOf(R, a, 'Own au', 'au-own-closed-window');
        await open(a, app, C, id, stageKey[last]);
        const sent = await reply(a, 'Own au', 'One more thing.');
        await open(a, app, C, id, stageKey[last]);
        return {addMessage: w.addMessage, text: w.text, sent, rows: (await view(R, a, 'au-after-reply-on-own-closed')).rows};
    });
    for (const b of Object.values(browsers)) await b.close();
}

// ---------------------------------------------------------------------------------------------
// assigned: td3's assigned half.
async function assigned(app) {
    const R = recorder('assigned');
    const {step, snap, facts} = R;
    const ops = app.name === 'ops';
    // On a preprint server the manager-level role that can be assigned is the Preprint Server Manager.
    const C = await context(app, 'as', ['mgr', 'mg2', 'ed', 'pe', 'se', 'ce', 'mse', 'mce', 'mau', 'au'], {adminRoles: ['sectionEditor']});
    facts.context = C.path;
    const as2 = (k, role) => (C.has(k) ? [{username: C.people[k].username, role}] : []);
    const list = ['ed', 'pe', 'mse', 'mce', 'mau', ...(ops ? ['mgr'] : [])].filter((k) => C.has(k));
    const everyone4 = ['mg2', 'se', 'admin', ...list];
    const stage = ops ? 'production' : 'copyediting';
    const key = ops ? 'workflow_5' : 'workflow_4';
    const tasksAt = (st, who) => [
        {title: 'Private talk', by: 'mg2', to: ['mg2', 'se'], stage: st},
        {title: 'Everyone in', by: 'mg2', to: ['mg2', 'se', ...who], stage: st},
        ...who.map((k) => ({title: `Own ${k}`, by: k, to: [k, 'se'], stage: st})),
    ];
    const tasks = [
        ...tasksAt(stage, everyone4.filter((k) => k !== 'mg2' && k !== 'se')),
        ...(ops ? [] : tasksAt('submission', ['ed', 'mse', 'mau', 'admin'])),
        ...(ops ? [] : tasksAt('production', ['ed', 'pe', 'mse', 'mau', 'admin'])),
    ];
    const sub = await submission(app, C, 'a', {
        submitter: 'mau',
        participants: [
            ...as2('se', 'sectionEditor'), ...as2('ed', 'editor'), ...as2('pe', 'productionEditor'), ...as2('mse', 'sectionEditor'),
            ...as2('mce', 'copyeditor'), ...(ops ? as2('mgr', 'manager') : []), {username: 'admin', role: 'sectionEditor'},
        ],
        ...toProduction(app), tasks,
    });
    const id = sub.submissionId;
    // Another's reply in "Everyone in", for the strip a reply offers.
    const s = await as(app, C, 'se');
    await step('seReply', async () => {
        await open(s, app, C, id, key);
        return reply(s, 'Everyone in', 'A reply by the section editor.');
    });
    const matrix = {};
    facts.matrix = matrix;
    const stagesHere = ops ? {production: 'workflow_5'} : {submission: 'workflow_1', copyediting: 'workflow_4', production: 'workflow_5'};
    for (const k of [...list, 'admin']) {
        await step(`view-${k}`, async () => {
            const b = await as(app, C, k);
            matrix[k] = {};
            try {
                for (const [st, mk] of Object.entries(stagesHere)) {
                    await open(b, app, C, id, mk, {wait: false});
                    await L.grid(b.page).waitFor({timeout: 12_000}).catch(() => {});
                    await idle(b.page);
                    await sleep(400);
                    matrix[k][st] = await view(R, b, `${k}-${st}`);
                }
                // The four things that follow the journal roles, on the stage everybody shares.
                if (k === 'mau' && !ops) {
                    await open(b, app, C, id, key, {view: 'mySubmissions'});
                    matrix[k].mySubmissions = await view(R, b, `${k}-my-submissions`);
                }
                await open(b, app, C, id, key);
                const out = {errorWindows: b.errorWindows};
                const d = await L.openDiscussion(b.page, 'Everyone in');
                if (d) {
                    const w = await L.readDiscussion(b.page, d);
                    out.leave = w.leaveDiscussion;
                    out.edit = w.editLink;
                    out.participants = w.participants;
                    const other = d.locator(`${L.notesGridSel} tbody:not(.empty) tr.gridRow`).filter({hasText: 'A reply by the section editor.'}).first();
                    out.replyArrow = (await other.locator('a.show_extras').count()) > 0;
                    if (out.replyArrow) {
                        await other.locator('a.show_extras').first().click();
                        await sleep(500);
                        out.replyStrip = (await other.locator('xpath=following-sibling::tr[1]').locator('a:visible').allInnerTexts()).map((t) => t.trim());
                    }
                    await snap(b.page, `${k}-window-everyone`);
                    await L.closeWindow(b.page, d);
                }
                await open(b, app, C, id, key);
                const f = await L.openAdd(b.page);
                const r = await L.readForm(b.page, f);
                await f.locator('[id^="component-grid-files-query-querynotefilesgrid"]').first().waitFor({timeout: 30_000}).catch(() => {});
                out.templates = r.templates;
                out.boxes = r.boxes;
                out.fileLinks = (await f.locator('[id^="component-grid-files-query-querynotefilesgrid"] a:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
                await snap(b.page, `${k}-add`);
                await b.page.locator('[role="dialog"]').filter({has: f}).last().getByRole('button', {name: 'Close', exact: true}).first().click();
                await sleep(1200);
                matrix[k].journalRoles = out;
            } finally {
                await b.close();
            }
            return matrix[k];
        });
    }
    await s.close();
}

// ---------------------------------------------------------------------------------------------
// review: td4 on the review stages, the Reviewer's form.
async function review(app) {
    if (app.name === 'ops') return;
    const R = recorder('review');
    const {step, snap, facts} = R;
    const omp = app.name === 'omp';
    const C = await context(app, 'rv', ['mgr', 'mg2', 'ed', 'pe', 'se', 'se2', 'ge', 'fc', 'au', 'rva', 'rvi', 'rvd', 'rvx', 'rvc', 'rin']);
    facts.context = C.path;
    const P = C.people;
    const rv = (k, status) => ({username: P[k].username, status});
    const own = (stage, keys) => keys.filter((k) => C.has(k)).map((k) => ({title: `Own ${k}`, by: k, to: [k, 'se'], stage}));
    const sub = await submission(app, C, 'a', {
        participants: participantsOf(C, ['se', 'se2', 'ge', 'fc']),
        ...throughReview(app, {stop: 'review', internal: [{stage: 'internal', reviewers: omp ? [rv('rin', 'accepted')] : []}], rounds: [{reviewers: [rv('rva', 'accepted'), rv('rvi', 'invited'), rv('rvd', 'declined'), rv('rvx', 'accepted'), rv('rvc', 'completed')]}]}),
        tasks: [
            {title: 'Private talk', by: 'mg2', to: ['mg2', 'se2'], stage: 'review'},
            {title: 'Team talk', by: 'mg2', to: ['mg2', 'se', 'ge', 'fc', 'au'], stage: 'review'},
            ...['rva', 'rvi', 'rvd', 'rvx', 'rvc'].map((k) => ({title: `Asked ${k}`, by: 'se', to: ['se', k], stage: 'review'})),
            ...own('review', ['fc', 'au', 'ge', 'rva', 'rvc']),
            ...(omp ? [{title: 'Internal private', by: 'mg2', to: ['mg2', 'se2'], stage: 'internalReview'}, {title: 'Internal team', by: 'mg2', to: ['mg2', 'se', 'fc', 'au'], stage: 'internalReview'}, ...own('internalReview', ['fc', 'au'])] : []),
        ],
    });
    const id = sub.submissionId;
    const key3 = `workflow_3_${sub.reviewRounds.find((r) => r.stageId === 3).id}`;
    const keys = {review: key3, ...(omp ? {internalReview: `workflow_2_${sub.reviewRounds.find((r) => r.stageId === 2).id}`} : {})};
    const matrix = {};
    facts.matrix = matrix;
    for (const k of ['mgr', 'ed', 'pe', 'admin', 'se', 'ge', 'fc', 'au'].filter((x) => x === 'admin' || C.has(x))) {
        await step(`view-${k}`, async () => {
            const b = await as(app, C, k);
            matrix[k] = {};
            try {
                for (const [st, mk] of Object.entries(keys)) {
                    await open(b, app, C, id, mk);
                    matrix[k][st] = await view(R, b, `${k}-${st}`);
                    await open(b, app, C, id, mk);
                    const w = await windowOf(R, b, st === 'review' ? 'Team talk' : 'Internal team', `${k}-${st}-window`);
                    matrix[k][`${st}Window`] = w && {edit: w.edit, addMessage: w.addMessage, leave: w.leave};
                }
                if (k === 'fc' || k === 'ge') {
                    await open(b, app, C, id, key3);
                    matrix[k].close = await L.pressClosedBox(b.page, 'Team talk');
                    await open(b, app, C, id, key3);
                    matrix[k].reopen = await L.pressClosedBox(b.page, 'Team talk');
                }
            } finally {
                await b.close();
            }
            return matrix[k];
        });
    }

    // The Reviewer's form. What each step shows; the list only where it is on screen.
    const url = app.url(`/index.php/${C.path}/en/reviewer/submission/${id}`);
    const visibleGrid = async (page) => (await page.locator('[id^="component-grid-queries-queriesgrid"]:visible').count()) > 0;
    const tabs = (page) => page.locator('#reviewTabs li[role="tab"], #reviewTabs [role="tab"]').evaluateAll((ts) => ts.map((t) => `${t.innerText.replace(/\s+/g, ' ').trim()}${t.getAttribute('aria-selected') === 'true' ? ' (current)' : ''}${t.getAttribute('aria-disabled') === 'true' || t.classList.contains('ui-state-disabled') ? ' (disabled)' : ''}`));
    const pressNext = async (page, names) => {
        for (const name of names) {
            const btn = page.getByRole('button', {name, exact: true}).filter({visible: true}).first();
            if (await btn.count()) {
                const privacy = page.locator('input[name="privacyConsent"]:visible');
                if (await privacy.count()) await privacy.check();
                await btn.click();
                await sleep(1800);
                await idle(page);
                return name;
            }
        }
        return null;
    };
    const walkSteps = async (b, label) => {
        const out = {};
        await b.page.goto(url);
        await idle(b.page);
        await sleep(800);
        await snap(b.page, `${label}-step1`);
        out.step1 = {tabs: await tabs(b.page), list: await visibleGrid(b.page)};
        out.press1 = await pressNext(b.page, ['Accept Review, Continue to Step #2', 'Save and continue']);
        await snap(b.page, `${label}-step2`);
        out.step2 = {tabs: await tabs(b.page), list: await visibleGrid(b.page)};
        out.press2 = await pressNext(b.page, ['Continue to Step #3']);
        await L.grid(b.page).waitFor({timeout: 30_000}).catch(() => {});
        await idle(b.page);
        await sleep(600);
        out.step3 = {tabs: await tabs(b.page), list: await visibleGrid(b.page)};
        out.view = await view(R, b, `${label}-step3`);
        await shot(b.page, `review-${label}-step3`);
        return out;
    };
    for (const k of ['rva', 'rvi', ...(omp ? ['rin'] : [])]) {
        await step(`reviewer-${k}`, async () => {
            const b = await as(app, C, k);
            try {
                const out = await walkSteps(b, k);
                if (k === 'rva') {
                    out.ownWindow = await windowOf(R, b, 'Own rva', 'rva-own-window');
                    out.askedWindow = await windowOf(R, b, 'Asked rva', 'rva-asked-window');
                    out.landsAgain = await (async () => { await b.page.goto(url); await idle(b.page); await L.grid(b.page).waitFor({timeout: 30_000}).catch(() => {}); return {tabs: await tabs(b.page), list: await visibleGrid(b.page)}; })();
                    const f = await L.openAdd(b.page);
                    const r = await L.readForm(b.page, f);
                    await snap(b.page, 'rva-add-window');
                    out.add = {boxes: r.boxes, templates: r.templates, timeLine: /You can update this discussion[^.]*\./.exec(r.text)?.[0] || null};
                    await b.page.locator('[role="dialog"]').filter({has: f}).last().getByRole('button', {name: 'Close', exact: true}).first().click();
                    await sleep(1200);
                }
                return out;
            } finally {
                await b.close();
            }
        });
    }
    await step('reviewer-completed', async () => {
        const b = await as(app, C, 'rvc');
        try {
            await b.page.goto(url);
            await idle(b.page);
            await L.grid(b.page).waitFor({timeout: 30_000}).catch(() => {});
            await idle(b.page);
            const out = {tabs: await tabs(b.page), list: await visibleGrid(b.page), view: await view(R, b, 'rvc-completed')};
            await shot(b.page, 'review-rvc-completed');
            out.window = await windowOf(R, b, 'Asked rvc', 'rvc-window');
            return out;
        } finally {
            await b.close();
        }
    });
    await step('reviewer-declined', async () => {
        const b = await as(app, C, 'rvd');
        try {
            await b.page.goto(url);
            await idle(b.page);
            await sleep(2500);
            const d = await snap(b.page, 'rvd-declined');
            return {url: b.page.url(), tabs: await tabs(b.page), list: await visibleGrid(b.page), text: flat(d.text.main, 900)};
        } finally {
            await b.close();
        }
    });
    await step('reviewer-cancelled', async () => {
        const b = await as(app, C, 'rvx');
        const s = await as(app, C, 'se');
        try {
            const before = await walkSteps(b, 'rvx');
            await open(s, app, C, id, key3);
            const row = s.page.getByRole('table', {name: 'Reviewers'}).getByRole('row').filter({hasText: P.rvx.name});
            await row.getByRole('button', {name: 'More Actions'}).click();
            await sleep(500);
            await s.page.getByRole('menuitem', {name: 'Cancel Reviewer', exact: true}).click();
            const cf = s.page.locator('form#unassignReviewerForm, form#cancelReviewForm').last();
            await cf.waitFor({timeout: 30_000});
            await idle(s.page);
            await sleep(1500);
            await cf.locator('button[type="submit"], button.submitFormButton').last().click();
            await cf.waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
            await idle(s.page);
            await open(s, app, C, id, key3);
            const list = await view(R, s, 'se-after-cancel');
            await b.page.goto(url);
            await idle(b.page);
            await sleep(2500);
            const d = await snap(b.page, 'rvx-cancelled');
            return {before: before.step3, listed: list.rows, url: b.page.url(), list: await visibleGrid(b.page), text: flat(d.text.main || (await b.page.locator('body').innerText()), 600)};
        } finally {
            await b.close();
            await s.close();
        }
    });
}

// ---------------------------------------------------------------------------------------------
// rows: td5, td6, td28, td30.
async function rows(app) {
    const R = recorder('rows');
    const {step, snap, facts} = R;
    const C = await context(app, 'rw', ['mgr', 'se', 'ce', 'au']);
    facts.context = C.path;
    const P = C.people;
    const key = 'workflow_5';
    const FIRST = 'R&D figures, draft 2';
    const sub = await submission(app, C, 'a', {participants: participantsOf(C, ['se']), ...toProduction(app)});
    const id = sub.submissionId;
    const m = await as(app, C, 'mgr');
    const s = await as(app, C, 'se');
    const a = await as(app, C, 'au');
    const at = (b) => open(b, app, C, id, key);
    const orderShown = async (b) => { const l = orderLink(b.page); return (await l.count()) > 0 && (await l.isVisible()); };
    const brief = async (b) => {
        const g = await L.readGrid(b.page);
        return {rows: g.rows.map((r) => [...r.cells.slice(0, 4), r.closedBox && (r.closedBox.checked ? 'closed' : 'open')].join(' | ')), empty: g.emptyLine, order: await orderShown(b)};
    };
    const mails = async (k, subject) => (await L.mailbox(app, P[k].mail, subject, {tries: 1})).map((x) => x.subject);

    await step('empty', async () => { await at(m); await snap(m.page, 'mgr-empty'); await shot(m.page, 'rows-mgr-empty'); return {...(await furniture(m.page)), order: await orderShown(m)}; });
    await step('addFirst', async () => {
        const out = await L.addDiscussion(m.page, {tickNames: [P.se.name, P.au.name], subject: FIRST, message: 'Please look at figure 1.'});
        const snapd = await snap(m.page, 'mgr-one-row');
        const now = await brief(m);
        await at(m);
        const again = await furniture(m.page);
        return {out, now, notices: snapd.notices, reload: again.rows, order: await orderShown(m), links: again.visibleHeaderLinks};
    });
    await step('firstWindow', () => windowOf(R, m, FIRST, 'mgr-first-window'));
    await step('mailAndTasks', async () => {
        const seMail = await L.mailbox(app, P.se.mail, 'figures', {page: s.page});
        const t = await L.tasksRows(s.page, app, C.path);
        const own = await L.tasksRows(m.page, app, C.path);
        return {se: seMail.map((x) => `${x.from} | ${x.subject}`), seTasks: t.rows, mgrMail: await mails('mgr', 'figures'), mgrTasks: own.rows};
    });
    await step('addSecond', async () => {
        await at(m);
        const out = await L.addDiscussion(m.page, {tickNames: [P.se.name], subject: 'Second thread', message: 'About the second.'});
        await snap(m.page, 'mgr-two-rows');
        const now = await brief(m);
        await at(m);
        return {out, now, reload: await brief(m)};
    });
    await step('addThirdBySe', async () => {
        await at(s);
        const out = await L.addDiscussion(s.page, {tickNames: [P.au.name], subject: 'Third thread', message: 'About the third.'});
        const now = await brief(s);
        await at(m);
        await at(a);
        return {out, se: now, mgr: await brief(m), au: await brief(a)};
    });
    await step('replies', async () => {
        const out = {};
        await at(s);
        out.r1 = await reply(s, FIRST, 'Figure 1 looks fine.');
        out.seNow = await brief(s);
        await at(m);
        out.after1 = await brief(m);
        await snap(m.page, 'mgr-after-first-reply');
        out.r2 = await reply(m, FIRST, 'Thank you.');
        out.mgrNow = await brief(m);
        await at(m);
        out.after2 = await brief(m);
        await shot(m.page, 'rows-mgr-after-replies');
        return out;
    });

    // "—": the row of a discussion never saved. "Add discussion" left open in another window of the same
    // person makes one; the way out of the window (Rule 9) is chunk K2's, read here once with "Cancel".
    const others = [];
    await step('neverSaved', async () => {
        const out = {};
        const a2 = await as(app, C, 'au');
        const s2 = await as(app, C, 'se');
        others.push(a2, s2);
        await at(a2);
        const f = await L.openAdd(a2.page);
        out.timeLine = /You can update this discussion[^.]*\./.exec(await f.innerText())?.[0] || null;
        await at(a); out.au = await view(R, a, 'au-dash-row');
        await at(s); out.seBeforeOwn = await view(R, s, 'se-no-dash-row');
        await at(s2);
        await L.openAdd(s2.page);
        await at(s); out.se = await view(R, s, 'se-own-dash-row');
        await at(m); out.mgr = await view(R, m, 'mgr-dash-rows');
        await shot(m.page, 'rows-mgr-dash-rows');
        // The "—" pressed by its name.
        await at(a);
        await L.gridRows(a.page).filter({hasText: '—'}).last().locator('a').filter({hasText: '—'}).first().click();
        await sleep(2500);
        await idle(a.page);
        const d = await snap(a.page, 'au-dash-window');
        out.dashWindow = flat(d.text.dialog, 500);
        await L.closeWindow(a.page, L.queryWindow(a.page));
        return out;
    });
    // "Cancel" leaves the row in the list; what the person does next decides whether it stays, so both
    // are read: the page left at once, and the page kept for some seconds first.
    await step('cancelLink', async () => {
        const out = {};
        for (const [who, wait] of [['mgr', 1500], ['mgr', 12_000], ['au', 1500], ['au', 12_000]]) {
            const b = await as(app, C, who);
            const sent = [];
            b.page.on('request', (r) => { if (/delete-query/i.test(r.url())) sent.push('sent'); });
            b.page.on('requestfailed', (r) => { if (/delete-query/i.test(r.url())) sent.push(`failed ${r.failure() && r.failure().errorText}`); });
            b.page.on('requestfinished', (r) => { if (/delete-query/i.test(r.url())) sent.push('finished'); });
            await at(b);
            const r = {before: (await order(b.page)).length};
            const f = await L.openAdd(b.page);
            await cancelLink(f).click();
            await sleep(wait);
            r.atOnce = (await order(b.page)).length;
            r.sentWhileThere = sent.length;
            await at(b);
            r.afterLoad = (await order(b.page)).length;
            await sleep(1500);
            await at(m);
            r.managersList = (await order(m.page)).length;
            r.deleteRequests = sent.slice();
            out[`${who}-${wait}`] = r;
            await b.close();
        }
        return out;
    });
    const deleteRow = async (b, name, answer, label) => {
        const {strip, actions} = await L.rowActions(b.page, name);
        if (!strip) return {actions};
        await strip.getByRole('link', {name: 'Delete', exact: true}).click();
        await sleep(900);
        const c = await L.readConfirm(b.page);
        await snap(b.page, `${label}-question`);
        const out = {question: c && {text: c.text, buttons: c.buttons}};
        const resp = answer === 'OK' ? b.page.waitForResponse((r) => /delete-query/i.test(r.url()), {timeout: 20_000}).catch(() => null) : null;
        await c.dlg.getByRole('button', {name: answer, exact: true}).click();
        if (resp) { const r = await resp; out.status = r && r.status(); }
        await sleep(1500);
        await idle(b.page);
        const d = await snap(b.page, `${label}-after`);
        out.notices = d.notices;
        out.now = (await brief(b)).rows;
        await at(b);
        out.reload = (await brief(b)).rows;
        return out;
    };
    await step('deleteOwnDash', async () => { await at(a); const au = await deleteRow(a, '—', 'OK', 'au-delete-dash'); await at(s); const se = await deleteRow(s, '—', 'OK', 'se-delete-dash'); for (const b of others) await b.close();
        // The rows "Cancel" left: the manager deletes them, so that the parts below start from three.
        for (let i = 0; i < 8; i++) { await at(m); if (!(await order(m.page)).includes('—')) break; await deleteRow(m, '—', 'OK', 'mgr-delete-dash'); }
        return {au, se, mgr: await brief(m)}; });

    // "Order".
    const enterOrder = async (b) => { await orderLink(b.page).click(); await sleep(700); };
    const finish = (b, text) => L.grid(b.page).locator('.order_finish_controls a:visible').filter({hasText: text}).first();
    await step('orderDone', async () => {
        const out = {};
        await at(m);
        out.before = await order(m.page);
        await loc(m.page, 'the list\'s "Order"', orderLink(m.page));
        await enterOrder(m);
        await snap(m.page, 'mgr-order-mode');
        await shot(m.page, 'rows-mgr-order-mode');
        const f = await furniture(m.page);
        out.mode = {headerLinks: f.visibleHeaderLinks, table: f.table, controls: f.finishControls};
        await drag(m.page, 2, 0);
        out.dragged = await order(m.page);
        await snap(m.page, 'mgr-order-dragged');
        const saved = m.page.waitForResponse((r) => /save-sequence/i.test(r.url()), {timeout: 15_000}).catch(() => null);
        await finish(m, 'Done').click();
        const r = await saved;
        await sleep(800);
        await idle(m.page);
        out.saved = r && r.status();
        out.now = await order(m.page);
        out.orderBack = await orderShown(m);
        await at(m); out.reload = await order(m.page);
        await at(s); out.se = await order(s.page);
        await at(a); out.au = await order(a.page);
        return out;
    });
    await step('fourth', async () => {
        await at(s);
        const out = await L.addDiscussion(s.page, {tickNames: [P.au.name], subject: 'Fourth thread', message: 'About the fourth.'});
        const seNow = await order(s.page);
        await at(m);
        return {out, seNow, mgr: await order(m.page)};
    });
    await step('orderCancel', async () => {
        const out = {};
        await at(m);
        out.before = await order(m.page);
        await enterOrder(m);
        await drag(m.page, 3, 0);
        out.dragged = await order(m.page);
        const n = m.asked.length;
        await finish(m, 'Cancel ordering').click();
        await sleep(900);
        out.now = await order(m.page);
        await snap(m.page, 'mgr-order-cancelled');
        out.asked = m.asked.slice(n);
        await at(m); out.reload = await order(m.page);
        return out;
    });
    await step('orderLeft', async () => {
        const out = {};
        await at(m);
        await enterOrder(m);
        await drag(m.page, 3, 0);
        out.dragged = await order(m.page);
        const n = m.asked.length;
        // Another entry of the side menu, then back.
        const entry = app.name === 'ops' ? /^Title & Abstract$/ : /^Copyediting$/;
        await m.page.locator('[role="dialog"]').getByRole('link', {name: entry}).or(m.page.locator('[role="dialog"]').getByRole('button', {name: entry})).or(m.page.locator('[role="dialog"] [role="treeitem"]').filter({hasText: entry})).first().click();
        await sleep(2000);
        await idle(m.page);
        const d = await snap(m.page, 'mgr-order-left');
        out.asked = m.asked.slice(n);
        out.dialog = flat(d.text.dialog, 200);
        out.url = m.page.url();
        await at(m); out.reload = await order(m.page);
        return out;
    });
    await step('orderBySe', async () => {
        const out = {};
        await at(s);
        out.offered = await orderShown(s);
        out.before = await order(s.page);
        await enterOrder(s);
        await drag(s.page, 1, 0);
        const saved = s.page.waitForResponse((r) => /save-sequence/i.test(r.url()), {timeout: 15_000}).catch(() => null);
        await finish(s, 'Done').click();
        const r = await saved;
        await sleep(800);
        out.saved = r && r.status();
        await at(s); out.reload = await order(s.page);
        await at(m); out.mgr = await order(m.page);
        await at(a); out.au = await order(a.page); out.auOffered = await orderShown(a);
        return out;
    });

    // "Closed".
    await step('close', async () => {
        const out = {};
        await at(m);
        out.before = await brief(m);
        const n = m.asked.length;
        out.press = await L.pressClosedBox(m.page, FIRST);
        const d = await snap(m.page, 'mgr-closed');
        await shot(m.page, 'rows-mgr-closed');
        out.asked = m.asked.slice(n);
        out.notices = d.notices;
        out.now = await brief(m);
        await at(m); out.reload = await view(R, m, 'mgr-closed-reload');
        await at(m); out.window = await windowOf(R, m, FIRST, 'mgr-closed-window');
        await at(s); out.se = await view(R, s, 'se-closed');
        await at(a); out.au = await view(R, a, 'au-closed');
        return out;
    });
    await step('closedReplies', async () => {
        const out = {};
        await at(m);
        out.writer = await reply(m, FIRST, 'A note while closed.');
        await at(m); out.afterWriter = await brief(m);
        await at(a);
        out.other = await reply(a, FIRST, 'The author answers.');
        out.auNow = await brief(a);
        await at(m); out.afterOther = await brief(m);
        await snap(m.page, 'mgr-reopened-by-reply');
        return out;
    });
    await step('closeReopen', async () => {
        const out = {};
        await L.mailbox(app, P.se.mail, 'Re: R', {n: 1});
        out.mailBefore = {se: await mails('se', 'figures'), au: await mails('au', 'figures')};
        const tasksBefore = (await L.tasksRows(s.page, app, C.path)).rows;
        await at(m);
        const n = m.asked.length;
        out.close = await L.pressClosedBox(m.page, FIRST);
        await at(m); out.closed = await brief(m);
        out.reopen = await L.pressClosedBox(m.page, FIRST);
        await snap(m.page, 'mgr-reopened');
        await at(m); out.reopened = await brief(m);
        out.asked = m.asked.slice(n);
        // The control: a later discussion's email arrives; the closing's and the reopening's do not exist.
        await L.addDiscussion(m.page, {tickNames: [P.se.name, P.au.name], subject: 'Control thread', message: 'Control.'});
        await L.mailbox(app, P.se.mail, 'Control thread', {page: s.page});
        await L.mailbox(app, P.au.mail, 'Control thread', {page: a.page});
        out.mailAfter = {se: await mails('se', 'figures'), au: await mails('au', 'figures')};
        out.tasksBefore = tasksBefore;
        out.tasksAfter = (await L.tasksRows(s.page, app, C.path)).rows;
        return out;
    });
    await step('activityLog', async () => {
        await at(m);
        await m.page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
        await sleep(2500);
        await idle(m.page);
        const d = await snap(m.page, 'mgr-activity-log');
        return {text: flat(d.text.dialog, 2500), closingWords: (d.text.dialog.match(/clos|reopen/gi) || [])};
    });

    // "Delete".
    await step('delete', async () => {
        const out = {};
        await at(s);
        out.seStrip = (await L.rowActions(s.page, 'Control thread')).actions;
        out.seTasksBefore = (await L.tasksRows(s.page, app, C.path)).rows;
        out.auTasksBefore = (await L.tasksRows(a.page, app, C.path, 'mySubmissions')).rows;
        out.mailBefore = {se: (await L.mailbox(app, P.se.mail, '', {tries: 1})).length, au: (await L.mailbox(app, P.au.mail, '', {tries: 1})).length};
        await at(m);
        out.cancel = await deleteRow(m, 'Control thread', 'Cancel', 'mgr-delete-cancel');
        await at(s); // the Section Editor's page still lists the row when it goes
        out.ok = await deleteRow(m, 'Control thread', 'OK', 'mgr-delete-ok');
        await L.gridRow(s.page, 'Control thread').locator('a').filter({hasText: 'Control thread'}).first().click();
        await sleep(3000);
        await idle(s.page);
        const st = await snap(s.page, 'se-press-deleted');
        out.staleRow = {dialog: flat(st.text.dialog, 400), notices: st.notices};
        await shot(s.page, 'rows-se-press-deleted');
        await at(s); out.se = await brief(s);
        await at(a); out.au = await brief(a);
        out.seTasks = (await L.tasksRows(s.page, app, C.path)).rows;
        out.auTasks = (await L.tasksRows(a.page, app, C.path, 'mySubmissions')).rows;
        // The control for "nobody is emailed": a later discussion's email is the only new one.
        await at(m);
        await L.addDiscussion(m.page, {tickNames: [P.se.name, P.au.name], subject: 'After deleting', message: 'Control.'});
        await L.mailbox(app, P.se.mail, 'After deleting', {page: s.page});
        await L.mailbox(app, P.au.mail, 'After deleting', {page: a.page});
        out.mailAfter = {se: (await L.mailbox(app, P.se.mail, '', {tries: 1})).map((x) => x.subject), au: (await L.mailbox(app, P.au.mail, '', {tries: 1})).map((x) => x.subject)};
        return out;
    });
    await step('deleteClosed', async () => {
        const out = {};
        await at(m);
        await L.pressClosedBox(m.page, 'Second thread');
        await at(m);
        out.strip = (await L.rowActions(m.page, 'Second thread')).actions;
        out.ok = await deleteRow(m, 'Second thread', 'OK', 'mgr-delete-closed');
        return out;
    });
    await step('downToOne', async () => {
        const out = {};
        for (const name of ['After deleting', 'Fourth thread', 'Third thread']) { await at(m); await deleteRow(m, name, 'OK', 'mgr-delete-more'); }
        out.one = await brief(m);
        return out;
    });
    await m.close(); await s.close(); await a.close();
}

// ---------------------------------------------------------------------------------------------
// round2: the second round's list; a list of 30.
async function round2(app) {
    const R = recorder('round2');
    const {step, snap, facts} = R;
    const C = await context(app, 'r2', ['mgr', 'se', 'se2', 'au']);
    facts.context = C.path;
    await step('thirty', async () => {
        const tasks = Array.from({length: 30}, (_, i) => ({title: `Thread ${String(i + 1).padStart(2, '0')}`, by: 'se', to: ['se', 'au'], stage: 'production'}));
        const x = await submission(app, C, 'z', {participants: participantsOf(C, ['se']), ...toProduction(app), tasks});
        const m = await as(app, C, 'mgr');
        await open(m, app, C, x.submissionId, 'workflow_5');
        const g = await furniture(m.page);
        await snap(m.page, 'mgr-thirty');
        await m.close();
        return {count: g.rows.length, first: g.rows[0].cells[0], last: g.rows[g.rows.length - 1].cells[0], pager: /items per page|of \d+ items/i.test(g.wholeText)};
    });
    // "Done" by somebody who does not see every row.
    await step('orderWithHidden', async () => {
        const x = await submission(app, C, 'h', {
            participants: participantsOf(C, ['se', 'se2']), ...toProduction(app),
            tasks: [['Alpha', 'se'], ['Hidden one', 'se2'], ['Beta', 'se'], ['Hidden two', 'se2'], ['Gamma', 'se']].map(([title, by]) => ({title, by, to: [by, 'au'], stage: 'production'})),
        });
        const m = await as(app, C, 'mgr');
        const s = await as(app, C, 'se');
        const go = (b) => open(b, app, C, x.submissionId, 'workflow_5');
        const out = {};
        await go(m); out.mgrBefore = await order(m.page);
        await go(s); out.seBefore = await order(s.page);
        await orderLink(s.page).click();
        await sleep(700);
        await drag(s.page, 2, 0);
        await L.grid(s.page).locator('.order_finish_controls a:visible').filter({hasText: 'Done'}).first().click();
        await sleep(2000);
        await idle(s.page);
        await go(s); out.seAfter = await order(s.page);
        await go(m); out.mgrAfter = await order(m.page);
        await snap(m.page, 'mgr-after-se-order');
        await m.close(); await s.close();
        return out;
    });
    if (app.name === 'ops') return;
    const sub = await submission(app, C, 'a', {
        participants: participantsOf(C, ['se']), ...throughReview(app, {stop: 'review'}),
        tasks: [{title: 'Round one talk', by: 'se', to: ['se', 'au'], stage: 'review'}],
    });
    const id = sub.submissionId;
    const r1 = sub.reviewRounds.find((r) => r.stageId === 3).id;
    const s = await as(app, C, 'se');
    await step('revisions', async () => {
        await open(s, app, C, id, `workflow_3_${r1}`);
        await s.page.getByRole('button', {name: 'Request Revisions', exact: true}).click();
        const modal = s.page.getByRole('dialog').filter({hasText: 'Require New Review Round'});
        await modal.getByRole('radio').first().waitFor({timeout: 30_000});
        await modal.getByRole('radio').nth(1).check();
        await snap(s.page, 'se-revisions-choice');
        const next = modal.locator('button:visible').filter({hasText: /Next|Continue|OK|Request Revisions/}).last();
        await next.click();
        await s.page.waitForURL(/decision\/record/, {timeout: 45_000});
        return finishFrom(R, s, 'se-revisions');
    });
    await step('secondRound', async () => {
        await open(s, app, C, id, `workflow_3_${r1}`);
        const done = await decide(R, app, s, 'Create New Review Round', 'se-new-round');
        await s.page.goto(app.url(`/index.php/${C.path}/en/dashboard/editorial?workflowSubmissionId=${id}`));
        await idle(s.page);
        await L.grid(s.page).waitFor({timeout: 45_000});
        await idle(s.page);
        await sleep(600);
        const d = await snap(s.page, 'se-round2');
        await shot(s.page, 'round2-se-round2');
        const out = {done, url: s.page.url(), roundOnScreen: /Round 2/.test(d.text.dialog), round2: await L.readGrid(s.page)};
        out.add = await L.addDiscussion(s.page, {tickNames: [C.people.au.name], subject: 'Round two talk', message: 'In round 2.'});
        out.round2After = await order(s.page);
        await open(s, app, C, id, `workflow_3_${r1}`);
        out.round1 = await order(s.page);
        await snap(s.page, 'se-round1-again');
        const a = await as(app, C, 'au');
        const key2 = new URL(out.url).searchParams.get('workflowMenuKey');
        await open(a, app, C, id, key2);
        out.author2 = await order(a.page);
        await snap(a.page, 'au-round2');
        await a.close();
        return out;
    });
    await s.close();
}
/** A decision wizard already open, walked to its end. */
async function finishFrom(R, b, label) {
    const page = b.page;
    await idle(page);
    for (let i = 0; i < 8; i++) {
        await sleep(1500);
        await idle(page);
        await R.snap(page, `${label}-step${i + 1}`);
        const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
        if (await rec.isVisible().catch(() => false)) {
            const saved = page.waitForResponse((r) => /\/decisions/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000});
            await rec.click();
            return {status: (await saved).status()};
        }
        await page.getByRole('button', {name: 'Continue', exact: true}).click();
    }
    return {status: null};
}

// ---------------------------------------------------------------------------------------------
// clockA, clockB: td26, A12.
const clockCast = (app) => (app.name === 'ops' ? ['se', 'au'] : ['se', 'ce', 'au', 'rva']);
async function readOwn(R, app, C, st, k, label) {
    const b = await as(app, C, k);
    try {
        const out = {minutes: Math.round((Date.now() - st.at) / 6000) / 10};
        const stage = k === 'rva' ? st.review : st.prod;
        const land = async () => {
            if (k === 'rva') await L.reviewerStep3(b.page, app, C.path, stage.id);
            else await open(b, app, C, stage.id, stage.key);
        };
        await land();
        out.view = await view(R, b, `${label}-${k}-list`);
        await land();
        const w = await windowOf(R, b, `Own ${k}`, `${label}-${k}-window`);
        out.windowEdit = w && w.edit;
        await land();
        const f = await L.openEdit(b.page, `Own ${k}`).catch(() => null);
        if (f) {
            const r = await L.readForm(b.page, f);
            await R.snap(b.page, `${label}-${k}-update`);
            out.update = {title: r.title, timeLine: /You can update this discussion[^.]*\./.exec(r.text)?.[0] || null, subject: r.subject};
            await cancelLink(f).click();
            await sleep(800);
        }
        return out;
    } finally {
        await b.close();
    }
}
async function clockA(app) {
    const R = recorder('clockA');
    const {step, facts} = R;
    const C = await context(app, 'ck', ['mgr', 'mg2', 'se', 'se2', 'ce', 'au', 'rva']);
    facts.context = C.path;
    const st = {at: 0};
    const ops = app.name === 'ops';
    const team = participantsOf(C, ['se', 'se2', 'ce']);
    if (!ops) {
        const r = await submission(app, C, 'r', {participants: team, ...throughReview(app, {stop: 'review', rounds: [{reviewers: [{username: C.people.rva.username, status: 'accepted'}]}]}), tasks: [{title: 'Own rva', by: 'rva', to: ['rva', 'se'], stage: 'review'}]});
        st.review = {id: r.submissionId, key: `workflow_3_${r.reviewRounds.find((x) => x.stageId === 3).id}`};
    }
    const stage = ops ? 'production' : 'copyediting';
    const p = await submission(app, C, 'p', {
        participants: team, ...(ops ? {} : {decisions: ['skipExternalReview']}),
        tasks: [...['se', 'ce', 'au'].filter((k) => C.has(k)).map((k) => ({title: `Own ${k}`, by: k, to: [k, 'se2'], stage})), {title: 'Late save', by: 'au', to: ['au', 'se2'], stage}],
    });
    st.prod = {id: p.submissionId, key: ops ? 'workflow_5' : 'workflow_4'};
    st.at = Date.now();
    st.C = {t: C.t, path: C.path, people: C.people};
    for (const k of clockCast(app)) await step(`early-${k}`, () => readOwn(R, app, C, st, k, 'early'));
    fs.writeFileSync(outFile('clock-state.json'), JSON.stringify(st, null, 1));
}
async function clockB(app) {
    const R = recorder('clockB');
    const {step, snap} = R;
    const st = JSON.parse(fs.readFileSync(outFile('clock-state.json'), 'utf8'));
    const C = {...st.C, has: (k) => !!st.C.people[k]};
    const minute = () => (Date.now() - st.at) / 60_000;
    const until = async (m) => { while (minute() < m) await sleep(Math.min(20_000, Math.max(500, (m - minute()) * 60_000))); };
    if (minute() < 57.5) {
        await until(57);
        await step('lateSave', async () => {
            const b = await as(app, C, 'au');
            try {
                await open(b, app, C, st.prod.id, st.prod.key);
                const f = await L.openEdit(b.page, 'Late save');
                const r = await L.readForm(b.page, f);
                await snap(b.page, 'au-late-open');
                const out = {openedAt: minute(), timeLine: /You can update this discussion[^.]*\./.exec(r.text)?.[0] || null};
                await f.locator('input[name="subject"]').fill('Late save changed');
                await until(61.5);
                out.pressedAt = minute();
                out.ok = await L.pressOk(b.page, f);
                await sleep(1500);
                const d = await snap(b.page, 'au-late-ok');
                await shot(b.page, 'clockB-au-late-ok');
                out.notices = d.notices;
                out.asked = b.asked;
                out.dialog = flat(d.text.dialog, 1000);
                await open(b, app, C, st.prod.id, st.prod.key);
                out.reload = await order(b.page);
                return out;
            } finally {
                await b.close();
            }
        });
    }
    await until(61.5);
    for (const k of clockCast(app)) await step(`late-${k}`, () => readOwn(R, app, C, st, k, 'late'));
    // Editors keep "Edit" on the Author's discussion after the hour.
    await step('late-mgr', async () => {
        const b = await as(app, C, 'mgr');
        try { await open(b, app, C, st.prod.id, st.prod.key); return await view(R, b, 'late-mgr-list'); } finally { await b.close(); }
    });
}

// earlySave: the same edit as clockB's lateSave, by the same role, minutes after the first message.
async function earlySave(app) {
    const {step, facts, snap} = recorder('earlySave');
    const C = await context(app, 'es', ['mgr', 'se', 'se2', 'ce', 'au']);
    facts.context = C.path;
    const ops = app.name === 'ops';
    const p = await submission(app, C, 'e', {
        participants: participantsOf(C, ['se', 'se2', 'ce']), ...(ops ? {} : {decisions: ['skipExternalReview']}),
        tasks: [{title: 'Early save', by: 'au', to: ['au', 'se2'], stage: ops ? 'production' : 'copyediting'}],
    });
    await step('save', async () => {
        const b = await as(app, C, 'au');
        try {
            const key = ops ? 'workflow_5' : 'workflow_4';
            await open(b, app, C, p.submissionId, key);
            const f = await L.openEdit(b.page, 'Early save');
            await f.locator('input[name="subject"]').fill('Early save changed');
            const ok = await L.pressOk(b.page, f);
            const d = await snap(b.page, 'au-after-ok');
            await open(b, app, C, p.submissionId, key);
            return {ok, notices: d.notices, reload: await order(b.page)};
        } finally {
            await b.close();
        }
    });
}

const RUN = {stages, roles, assigned, review, rows, round2, earlySave, clockA, clockB};
forEachApp(async (app) => {
    if (app.line !== 'stable-3_5_0') throw new Error('k1.js drives stable-3_5_0: put PKP_E2E_LINE=stable-3_5_0 in front');
    for (const part of PARTS) {
        if (!RUN[part]) throw new Error(`k1.js: no part "${part}" (${Object.keys(RUN).join(', ')})`);
        await RUN[part](app);
    }
});
