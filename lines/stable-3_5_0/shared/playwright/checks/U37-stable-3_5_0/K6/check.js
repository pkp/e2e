// U37 on stable-3_5_0, chunk K6: the review stages (Rules 7b, 7c, 7d, 8b, 8c; Settings "The journal's review
// type"; the stage and review-form pointers of Cross-feature; register A14, OMP2, OMP3; td8, td9, td11, td12,
// td41, td42). OJS and OMP; OPS runs the parts `removed` and `where` only (it has no reviewers).
//
// Re-run, from the repo root, per app (the 3.5 probe servers up, harness.md "The stable lines"):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U37-stable-3_5_0 PROBE_AGENT=ccK6 PROBE_RUN=s1 [PART=requests,types,mode,press,removed,where] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K6/check.js
//
// Run it twice (PROBE_RUN=s1, then s2). It reads no file another script writes. Helpers: ../W1/lib.js, the
// version's ReviewerPages.js, ReviewSettingsPages.js and StageParticipantsPages.js. Each part seeds a scratch
// context of its own (tag u37sk6) and touches nothing else. No assertions: each screen is saved with screen()
// as <part>-<nn>-<name>-<run>-<app>.json, what the part read is in <part>-facts-<run>-<app>.json, and a step
// that throws is listed under `errors`.
//
// Parts (a part an app does not have is skipped):
//   requests  install-default review type: a request in every state (accepted, waiting, declined, completed,
//             cancelled, unassigned) and a second round; who is offered whom, per permission level; the
//             refusals with a request that is not running; an editor who also reviews (7b, 7d, 8b, td8).
//   types     one request of each review type, set in the "Edit" window: who is offered whom, and every
//             combination of 8b on "OK", in "Add discussion" and in "Update discussion" (7c, 7d, 8b, A14, td9, td11).
//   mode      Settings › Workflow › Review, "Default Review Mode", changed on screen, a reviewer added and
//             accepting under each (Settings bullet, td41).
//   press     {OMP} Internal and External Review of one submission (7b, 8c, OMP3, td12), and the review form's
//             list of an internal, an external and a twice-asked reviewer (OMP2, td42).
//   removed   a person taken off the stage, and {OJS OMP} a reviewer unassigned or cancelled, while "Add
//             discussion" is open in another browser (8c, td12); a manager-level person's own box.
//   where     the list on every stage in both views, the review form's own list, and what OPS lacks.
const {forEachApp, launch, signIn, screen, shot, record, idle, tag, loc} = require('../../../probe');
const L = require('../W1/lib.js');

const PARTS = (process.env.PART || 'requests,types,mode,press,removed,where').split(',');
const {sleep, flat} = L;
const T = 45_000;
const DA = 'Anonymous Reviewer/Anonymous Author', DISCLOSED = 'Anonymous Reviewer/Disclosed Author', OPEN = 'Open';

/** A recorder for one part: numbered snapshots, facts, steps that never throw. */
function recorder(part) {
    const facts = {part, errors: []};
    let n = 0;
    return {
        facts,
        async snap(page, name) {
            n += 1;
            const file = `${part}-${String(n).padStart(2, '0')}-${name}`;
            const data = await screen(page);
            record(file, data);
            return {file, notices: data.notices, data};
        },
        async step(name, fn) {
            try {
                const out = await fn();
                if (out !== undefined) facts[name] = out;
                console.log(`[${part}] ${name}: ${JSON.stringify(out === undefined ? 'done' : out).slice(0, 2400)}`);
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

/** A browser signed in as `username`; `dialogs` is what it asked, `bad` every answer of 400 or more. It accepts every question. */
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

const STAFF = (app) => ({
    mgr: ['Mona', 'Manager', ['manager']],
    se1: ['Sena', 'Sectioned', ['sectionEditor']],
    se2: ['Sven', 'Second', ['sectionEditor']],
    au: ['Aura', 'Author', ['author']],
    ...(app.name === 'ops' ? {} : {ed: ['Edna', 'Editorly', ['editor']], fu: ['Fay', 'Funding', ['funding']]}),
});
const ROLE = {se1: 'sectionEditor', se2: 'sectionEditor', ms: 'sectionEditor', er: 'sectionEditor', ed: 'editor', fu: 'funding', ge: 'guestEditor', ce: 'copyeditor'};
const RV = ['externalReviewer'];

/** A scratch context with STAFF and `more` people; `extra` goes into the context scenario. */
async function world(app, more = {}, extra = {}) {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const t = tag('u37sk6');
    const people = {}, users = [];
    for (const [key, [givenName, familyName, roles]] of Object.entries({...STAFF(app), ...more})) {
        const username = `${key.toLowerCase()}${t}`;
        people[key] = {username, name: `${givenName} ${familyName}`, mail: `${username}@mail.test`};
        users.push({username, givenName, familyName, roles});
    }
    const ctx = await app.api.createContext({tag: t, context: {name: `Context ${t}`}, users, ...extra});
    people.admin = {username: 'admin', name: 'admin admin'};
    const has = (k) => !!people[k];
    let n = 0;
    const DEC = {review: [isOMP ? 'skipInternalReview' : 'sendExternalReview'], submission: [], copyediting: L.TO_COPYEDITING, production: L.TO_PRODUCTION};
    const reviewers = (list) => list.map(([k, status]) => ({username: people[k].username, status}));
    const seed = (stage, team, {rounds = null, tasks = [], ...rest} = {}) => {
        n += 1;
        return app.api.createSubmission({
            tag: `${t}n${n}`, context: ctx.path, submitter: people.au.username, title: `Submission ${t}n${n}`,
            participants: team.filter(has).map((k) => ({username: people[k].username, role: ROLE[k]})),
            ...(isOPS ? {} : {decisions: DEC[stage] || stage}),
            ...(rounds ? {reviewRounds: rounds.map(([where, list]) => ({...(isOMP ? {stage: where} : {}), reviewers: reviewers(list)}))} : {}),
            ...(tasks.length ? {tasks: tasks.map(({by, to, ...x}) => ({creator: people[by].username, participants: to.map((k) => people[k].username), ...x}))} : {}),
            ...rest,
        });
    };
    const as = (key) => person(app, people[key].username, ctx.path);
    /** Open a stage by its menu key; the Author's side goes through My Submissions. */
    const go = (page, key, sub, menuKey) => L.openStage(page, app, ctx.path, sub.submissionId, menuKey, {view: key === 'au' ? 'mySubmissions' : 'editorial'});
    return {app, isOPS, isOMP, t, path: ctx.path, people, has, seed, as, go};
}
/** The menu key of the submission's n-th round on a stage (2 Internal Review, 3 review). */
const roundKey = (sub, stageId = 3, n = 0) => `workflow_${stageId}_${sub.reviewRounds.filter((r) => r.stageId === stageId)[n].id}`;

const formOpen = async (page) => (await page.locator('form#queryForm:visible').count()) > 0;
const formDialog = (page) => page.locator('[role="dialog"]').filter({has: page.locator('form#queryForm')}).last();

/** The open "Add discussion" / "Update discussion" window as data, in one read. */
async function readWin(page) {
    const form = L.queryForm(page);
    const message = await L.readMessage(page, form).catch(() => null);
    const read = await form.evaluate((f) => {
        const vis = (n) => !!n && n.offsetParent !== null && getComputedStyle(n).visibility !== 'hidden';
        const t = (n) => (n ? n.innerText.replace(/\s+/g, ' ').trim() : null);
        const dlg = f.closest('[role="dialog"]');
        const all = (sel) => [...f.querySelectorAll(sel)].filter(vis);
        const notice = f.querySelector('[id^="queryFormNotification"]');
        return {
            title: t(dlg && dlg.querySelector('h1, h2, .pkpModal__title')),
            boxes: [...f.querySelectorAll('label')].filter((l) => l.querySelector('input[type="checkbox"][name="users[]"]')).map((l) => `${l.querySelector('input').checked ? '[x]' : '[ ]'} ${t(l)}`),
            hasTemplates: !!f.querySelector('select[name="template"]'),
            subject: f.querySelector('input[name="subject"]').value,
            errors: all('label.error').map(t),
            notice: notice && vis(notice) ? t(notice) : null,
            timeLine: all('.sub_label').map(t).find((x) => /minutes/.test(x)) || null,
        };
    });
    return {...read, message};
}

/** The top window left by its own "Close"; what the browser asked. */
async function leaveForm(s) {
    const m = s.mark();
    await formDialog(s.page).getByRole('button', {name: 'Close', exact: true}).first().click();
    await sleep(1500);
    await idle(s.page);
    return {...s.since(m), open: await formOpen(s.page)};
}

/** The people "Add discussion" offers on the page as it stands, the window then closed (`keep` leaves it open). */
async function offered(R, s, name, {keep = false} = {}) {
    await L.openAdd(s.page);
    const {file} = await R.snap(s.page, name);
    const w = await readWin(s.page);
    if (!keep) await leaveForm(s);
    return {file, boxes: w.boxes, hasTemplates: w.hasTemplates, timeLine: w.timeLine};
}

/**
 * In the open window tick exactly these people, fill in "Subject" and "Message", press "OK" alone.
 * Opens "Add discussion" first when no window is open. Reads the refusal, or the row that came.
 */
async function press(R, s, W, keys, name) {
    if (!(await formOpen(s.page))) await L.openAdd(s.page);
    const form = L.queryForm(s.page);
    const boxes = form.locator('input[name="users[]"]');
    for (let i = 0; i < (await boxes.count()); i++) if (await boxes.nth(i).isChecked()) await boxes.nth(i).uncheck();
    const noBox = [];
    for (const k of keys) if (!(await L.tick(s.page, W.people[k].name))) noBox.push(k);
    await form.locator('input[name="subject"]').fill(name);
    if (!(await L.readMessage(s.page, form))) await L.typeMessage(s.page, form, `Message of ${name}`);
    const sent = await L.boxes(s.page);
    const m = s.mark();
    const r = await L.pressOk(s.page);
    await sleep(900);
    const {file, notices} = await R.snap(s.page, name.replace(/\W+/g, '-'));
    const out = {file, ticked: sent.filter((x) => x.startsWith('[x]')).map((x) => x.slice(4)), ...(noBox.length ? {noBox} : {}), status: r.status, saved: !(await formOpen(s.page)), pageNotices: notices, ...s.since(m)};
    if (!out.saved) {
        const w = await readWin(s.page);
        Object.assign(out, {notice: w.notice, errors: w.errors, after: w.boxes, subject: w.subject, message: w.message});
    } else {
        const g = await L.readGrid(s.page);
        const row = (g.rows || []).find((x) => x.cells[0].includes(name));
        out.row = row ? row.cells : null;
    }
    return out;
}

/** The names under "Participants" in a discussion's window, the window then closed. */
async function participants(R, s, subject, name) {
    const dlg = await L.openDiscussion(s.page, subject);
    if (!dlg) return {listed: false};
    const {file} = await R.snap(s.page, name);
    const w = await L.readDiscussion(s.page, dlg);
    await dlg.getByRole('button', {name: 'Close', exact: true}).first().click();
    await sleep(900);
    await idle(s.page);
    return {file, participants: w.participants, notes: w.notes.map((x) => x.cells.join(' | '))};
}

/** Where a refusal stands: which parts of the open window are on screen, at once and after a page notice has gone. */
async function refusalPlace(R, s, name) {
    const look = () => L.queryForm(s.page).evaluate((f) => {
        const on = (n) => { if (!n) return null; const b = n.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= window.innerHeight; };
        const notice = f.querySelector('[id^="queryFormNotification"]');
        return {
            formHeight: Math.round(f.getBoundingClientRect().height), screenHeight: window.innerHeight, formTop: Math.round(f.getBoundingClientRect().top),
            firstBoxOnScreen: on(f.querySelector('input[name="users[]"]')), okOnScreen: on(f.querySelector('button[type="submit"], button.submitFormButton')),
            block: notice ? notice.innerText.replace(/\s+/g, ' ').trim() : null, blockOnScreen: on(notice),
        };
    });
    const out = {atOnce: await look()};
    await shot(s.page, `${name}-at-once`, {viewport: true});
    await sleep(8000);
    out.pageNoticesLeft = await s.page.locator('.pkpNotification:visible').count();
    out.later = await look();
    await shot(s.page, `${name}-later`, {viewport: true});
    await L.queryForm(s.page).evaluate((f) => f.scrollIntoView({block: 'start'}));
    await sleep(500);
    out.scrolledUp = await look();
    out.file = (await R.snap(s.page, `${name}-scrolled-up`)).file;
    return out;
}

const rows = async (page) => ((await L.readGrid(page)).rows || []).map((r) => r.cells.slice(0, 2).join(' | '));

// --- the Reviewers table of a review stage --------------------------------------------------------
const reviewerRow = (page, name) => page.getByRole('table', {name: 'Reviewers'}).getByRole('row').filter({hasText: name});
async function rowMenu(page, name, item) {
    await reviewerRow(page, name).getByRole('button', {name: 'More Actions'}).click();
    await sleep(500);
    const menu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => x.trim());
    await page.getByRole('menuitem', {name: item, exact: true}).click();
    return menu;
}
/** "Cancel Reviewer" or "Unassign Reviewer", with the window's message as it opens. */
async function takeOff(R, s, name, item, label) {
    const menu = await rowMenu(s.page, name, item);
    const f = s.page.locator('form#unassignReviewerForm, form#cancelReviewForm').last();
    await f.waitFor({timeout: T});
    await idle(s.page);
    await sleep(1500);
    await R.snap(s.page, `${label}-window`);
    await f.locator('button[type="submit"], button.submitFormButton').last().click();
    await f.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(s.page);
    return menu;
}
/** The reviewer row's "Edit" window: another "Review Type", "OK". */
async function setType(R, s, name, type, label) {
    const {waitForLegacyFormSettled} = require('../../../support/legacy.js');
    await rowMenu(s.page, name, 'Edit');
    const dlg = s.page.locator('[role="dialog"]').filter({has: s.page.locator('form#editReviewForm')}).last();
    const f = dlg.locator('form#editReviewForm');
    await f.waitFor({timeout: T});
    await waitForLegacyFormSettled(s.page, dlg);
    const types = await f.locator('input[name="reviewMethod"]').evaluateAll((rs) => rs.map((r) => `${r.checked ? '(x)' : '( )'} ${(r.closest('label') || r.parentElement).innerText.trim()}`));
    await f.getByRole('radio', {name: type, exact: true}).check();
    await waitForLegacyFormSettled(s.page, dlg);
    await R.snap(s.page, label);
    await f.getByRole('button', {name: 'OK', exact: true}).click();
    await f.waitFor({state: 'hidden', timeout: T});
    await idle(s.page);
    await sleep(800);
    return {types, now: type};
}

// --- the review form ------------------------------------------------------------------------------
/** The Reviewer's form at step 3, or the completed page, whichever the request is at. */
async function reviewForm(s, W, sub) {
    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
    const wiz = new ReviewWizardPage(s.page, W.path);
    await wiz.goto(sub.submissionId);
    await idle(s.page);
    await sleep(800);
    const tabs = await s.page.getByRole('tab').evaluateAll((ts) => ts.map((x) => ({name: x.innerText.trim(), on: x.getAttribute('aria-selected') === 'true'})));
    const on = (tabs.find((x) => x.on) || {}).name || '';
    if (/^1/.test(on)) await wiz.accept();
    if (/^[12]/.test(on)) await wiz.continueToStep3();
    await L.grid(s.page).waitFor({timeout: T});
    await idle(s.page);
    await sleep(600);
    return {wiz, landedOn: on};
}
async function submitReview(s, W, wiz) {
    if (W.app.name === 'ojs') await wiz.chooseRecommendation('Accept Submission');
    await wiz.typeComments('A finished review.');
    await wiz.submitReview();
    await wiz.expectCompleted();
    await idle(s.page);
    await sleep(1500);
}
/** The names in the list on screen right after "Submit Review": step 3's list stays in the page, hidden. */
const shownRows = (page) => page.locator('div.pkp_controllers_grid[id^="component-grid-queries-queriesgrid"]').evaluateAll((gs) => gs.filter((g) => g.offsetParent !== null).map((g) => [...g.querySelectorAll('tbody:not(.empty) tr.gridRow')].map((tr) => tr.querySelector('td').innerText.replace(/\s+/g, ' ').trim())));
const listOf = async (page) => {
    const g = await L.readGrid(page);
    return {heading: g.heading, actions: g.actions, rows: (g.rows || []).map((r) => r.cells), empty: g.emptyLine};
};

// ---------------------------------------------------------------------------------------------
async function requests(app) {
    const W = await world(app, {
        ed2: ['Egon', 'Unassigned', ['editor']],
        pe: ['Petra', 'Production', ['productionEditor']],
        ms: ['Mara', 'Managersection', ['manager', 'sectionEditor']],
        er: ['Erik', 'Editsreviews', ['sectionEditor', 'externalReviewer']],
        ...(app.name === 'ojs' ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}),
        acc: ['Rhea', 'Accepted', RV], wait: ['Rory', 'Waiting', RV], dec: ['Rita', 'Declined', RV],
        com: ['Rosa', 'Completed', RV], can: ['Rolf', 'Cancelled', RV], una: ['Ruth', 'Unassigning', RV],
    });
    const R = recorder('requests'), {people} = W;
    R.facts.context = W.path;
    const team = ['ed', 'se1', 'se2', 'ms', 'fu', 'ge'];
    const sub = await W.seed('review', team, {rounds: [
        ['external', [['acc', 'accepted'], ['wait', 'invited'], ['dec', 'declined'], ['com', 'completed']]],
        ['external', [['acc', 'accepted'], ['can', 'accepted'], ['una', 'invited']]],
    ]});
    R.facts.submission = sub.submissionId;
    const r1 = roundKey(sub, 3, 0), r2 = roundKey(sub, 3, 1);
    const m = await W.as('mgr');
    await R.step('mgr before anyone is taken off', async () => {
        await W.go(m.page, 'mgr', sub, r2);
        await R.snap(m.page, 'mgr-round2');
        return offered(R, m, 'mgr-round2-add-before');
    });
    await R.step('mgr cancels and unassigns', async () => {
        const out = {};
        for (const [k, item] of [['can', 'Cancel Reviewer'], ['una', 'Unassign Reviewer']]) {
            await W.go(m.page, 'mgr', sub, r2);
            out[k] = await takeOff(R, m, people[k].name, item, `mgr-${k}`);
        }
        await W.go(m.page, 'mgr', sub, r2);
        await R.snap(m.page, 'mgr-round2-after');
        out.table = flat(await m.page.getByRole('table', {name: 'Reviewers'}).innerText(), 500);
        return out;
    });
    await m.close();
    for (const key of ['se1', 'mgr', 'ed', 'ed2', 'pe', 'ms', 'ge', 'admin', 'fu', 'au'].filter(W.has)) {
        const s = await W.as(key);
        await R.step(`offered ${key}`, async () => {
            const out = {};
            for (const [name, menu] of [['round2', r2], ...(key === 'se1' ? [['round1', r1]] : [])]) {
                await W.go(s.page, key, sub, menu);
                await R.snap(s.page, `${key}-${name}`);
                out[name] = await offered(R, s, `${key}-${name}-add`);
            }
            return out;
        });
        await s.close();
    }
    for (const key of ['acc', 'com']) {
        const s = await W.as(key);
        await R.step(`offered ${key}`, async () => {
            const {landedOn} = await reviewForm(s, W, sub);
            await R.snap(s.page, `${key}-form`);
            return {landedOn, list: await listOf(s.page), ...(await offered(R, s, `${key}-add`))};
        });
        await s.close();
    }
    const s = await W.as('se1');
    const combos = [
        ['Declined with the Author', ['se1', 'dec', 'au']], ['Cancelled with the Author', ['se1', 'can', 'au']],
        ['Completed with the Author', ['se1', 'com', 'au']], ['Waiting with accepted', ['se1', 'wait', 'acc']],
        ['Declined with cancelled', ['se1', 'dec', 'can']],
        ['Waiting and everyone who may', ['se1', 'wait', 'ed', 'se2', 'ms', 'fu', 'ge']], ['Accepted and the editors', ['se1', 'acc', 'ed']],
    ];
    await R.step('se1 opens the round', async () => { await W.go(s.page, 'se1', sub, r2); });
    for (const [name, keys] of combos) await R.step(name, () => press(R, s, W, keys.filter(W.has), name));
    await R.step('after a reload', async () => {
        await W.go(s.page, 'se1', sub, r2);
        return {rows: await rows(s.page), everyone: await participants(R, s, 'Waiting and everyone who may', 'se1-everyone-window')};
    });
    // The accepted reviewer: the email and the Tasks row, the review's address, and the address the email gives.
    for (const [k, subject] of [['acc', 'Accepted and the editors']]) await R.step(`${k} afterwards`, async () => {
        const mails = await L.mailbox(app, people[k].mail, subject, {tries: 8});
        const p = await W.as(k);
        try {
            const tasks = (await L.tasksRows(p.page, app, W.path, 'reviewAssignments')).rows;
            await p.page.goto(app.url(`/index.php/${W.path}/en/reviewer/submission/${sub.submissionId}`));
            await idle(p.page);
            await sleep(2000);
            const {file, data} = await R.snap(p.page, `${k}-review-address`);
            const out = {mails: mails.map((x) => x.subject), mailText: mails[0] && (await L.mailBody(app, mails[0].id)).text, tasks, file, page: flat(data.text.main, 300)};
            // The address the email gives for replying, opened as its reader.
            const link = ((out.mailText || '').match(/https?:[^\s)]*workflowSubmissionId=\d+/) || [])[0];
            if (link) {
                const mark = p.mark();
                await p.page.goto(link);
                await idle(p.page);
                await sleep(3000);
                const at = await R.snap(p.page, `${k}-email-link`);
                out.link = {address: link.replace(/^.*index\.php\/[^/]+/, ''), landedOn: p.page.url().replace(/^.*index\.php\/[^/]+/, ''), file: at.file, text: flat(at.data.text.dialog || at.data.text.main, 500), ...p.since(mark)};
            }
            return out;
        } finally {
            await p.close();
        }
    });
    // An assigned editor who also reviews, read by another editor.
    const sub2 = await W.seed('review', ['ed', 'se1', 'er'], {rounds: [['external', [['er', 'accepted'], ['acc', 'accepted']]]]});
    await R.step('an editor who also reviews', async () => {
        await W.go(s.page, 'se1', sub2, roundKey(sub2));
        const out = {offered: await offered(R, s, 'se1-editor-reviews-add')};
        out.withReviewer = await press(R, s, W, ['se1', 'er', 'acc'], 'Reviewing editor with a reviewer');
        out.withEditors = await press(R, s, W, ['se1', 'er', 'ed'], 'Reviewing editor with editors');
        return out;
    });
    await s.close();
}

// ---------------------------------------------------------------------------------------------
async function types(app) {
    const W = await world(app, {
        oA: ['Olga', 'Openfirst', RV], oB: ['Otto', 'Opensecond', RV], oC: ['Odile', 'Opencompleted', RV],
        oI: ['Oscar', 'Openwaiting', RV], oD: ['Orla', 'Opendeclined', RV], oX: ['Owen', 'Opencancelled', RV],
        dA: ['Dana', 'Doublefirst', RV], dB: ['Dirk', 'Doublesecond', RV],
        sA: ['Tara', 'Disclosedfirst', RV], sB: ['Tim', 'Disclosedsecond', RV],
    }, {review: {defaultReviewMode: 'open'}});
    const R = recorder('types'), {people} = W;
    R.facts.context = W.path;
    const sub = await W.seed('review', ['ed', 'se1', 'se2', 'fu'], {rounds: [['external', [
        ['oA', 'accepted'], ['oB', 'accepted'], ['oC', 'completed'], ['oI', 'invited'], ['oD', 'declined'], ['oX', 'accepted'],
        ['dA', 'accepted'], ['dB', 'accepted'], ['sA', 'accepted'], ['sB', 'accepted'],
    ]]]});
    R.facts.submission = sub.submissionId;
    const key3 = roundKey(sub);
    const m = await W.as('mgr');
    for (const [k, type] of [['dA', DA], ['dB', DA], ['sA', DISCLOSED], ['sB', DISCLOSED]]) {
        await R.step(`type of ${k}`, async () => {
            await W.go(m.page, 'mgr', sub, key3);
            return setType(R, m, people[k].name, type, `mgr-edit-${k}`);
        });
    }
    await R.step('cancel oX', async () => {
        await W.go(m.page, 'mgr', sub, key3);
        await takeOff(R, m, people.oX.name, 'Cancel Reviewer', 'mgr-oX');
        await W.go(m.page, 'mgr', sub, key3);
        await R.snap(m.page, 'mgr-round');
        return {table: flat(await m.page.getByRole('table', {name: 'Reviewers'}).innerText(), 1200)};
    });
    // Who is offered whom.
    const s = await W.as('se1'), a = await W.as('au');
    for (const [k, b] of [['mgr', m], ['se1', s], ['au', a]]) {
        await R.step(`offered ${k}`, async () => {
            await W.go(b.page, k, sub, key3);
            return offered(R, b, `${k}-add`);
        });
    }
    // The Section Editor's combinations (td11).
    for (const [name, keys] of [
        ['Two double', ['se1', 'dA', 'dB']], ['Double with the Author', ['se1', 'dA', 'au']], ['Double with open', ['se1', 'dA', 'oA']],
        ['Disclosed with the Author', ['se1', 'sA', 'au']], ['Two disclosed', ['se1', 'sA', 'sB']], ['Disclosed with open', ['se1', 'sA', 'oA']],
        ['Double with disclosed', ['se1', 'dA', 'sA']], ['Double and the Author without me', ['dA', 'au']],
        ['Double with editors and assistant', ['se1', 'dA', 'ed', 'se2', 'fu']], ['Disclosed with another editor', ['se1', 'sA', 'ed']],
        ['Two open and the Author', ['se1', 'oA', 'oB', 'au']], ['Two open alone', ['oA', 'oB']], ['Open waiting and the Author', ['se1', 'oI', 'au']],
        ['Only the double', ['se1', 'dA']],
    ]) {
        await R.step(`se1: ${name}`, () => press(R, s, W, keys, name));
        if (name === 'Two double') await R.step('where the refusal stands, long list', () => refusalPlace(R, s, 'types-refused-long'));
    }
    // "Update discussion" goes through the same check.
    await R.step('se1 edits: the Author added to a double reviewer', async () => {
        await W.go(s.page, 'se1', sub, key3);
        await L.openEdit(s.page, 'Only the double');
        const before = await readWin(s.page);
        const out = {boxes: before.boxes, refused: await press(R, s, W, ['se1', 'dA', 'au'], 'Only the double')};
        out.left = await leaveForm(s);
        await W.go(s.page, 'se1', sub, key3);
        return {...out, afterReload: await participants(R, s, 'Only the double', 'se1-only-double-window')};
    });
    // A manager who is not assigned: their own box beside an anonymous reviewer's.
    for (const [name, keys] of [['Manager and a double', ['mgr', 'dA']], ['Manager, a double and the Author', ['mgr', 'dA', 'au']]]) await R.step(name, async () => {
        if (!(await formOpen(m.page))) await W.go(m.page, 'mgr', sub, key3);
        return press(R, m, W, keys, name);
    });
    // The Author.
    await R.step('au: with an open reviewer', async () => { await W.go(a.page, 'au', sub, key3); return press(R, a, W, ['au', 'oA'], 'Author asks the open reviewer'); });
    await R.step('au: with every reviewer offered', async () => {
        await W.go(a.page, 'au', sub, key3);
        return press(R, a, W, ['au', 'se1', 'oA', 'oB', 'oC'], 'Author asks everyone');
    });
    await R.step('au: with the cancelled open reviewer', async () => {
        await W.go(a.page, 'au', sub, key3);
        const out = await press(R, a, W, ['au', 'oX'], 'Author asks the cancelled reviewer');
        out.mail = (await L.mailbox(app, people.oX.mail, 'Author asks the cancelled reviewer', {tries: 6})).map((x) => x.subject);
        return out;
    });
    await a.close();
    // The reviewers.
    for (const [k, asks] of [
        ['oA', [['Open reviewer asks the Author', ['oA', 'au']]]],
        ['oC', [['Completed open reviewer asks the Author', ['oC', 'au', 'se1']]]],
        ['dA', [['Double asks an editor', ['dA', 'se1']]]],
        ['sA', [['Disclosed asks the Author', ['sA', 'au']], ['Disclosed asks both', ['sA', 'se1', 'au']], ['Disclosed asks an editor', ['sA', 'se1']]]],
    ]) {
        const r = await W.as(k);
        await R.step(`offered ${k}`, async () => {
            const {wiz, landedOn} = await reviewForm(r, W, sub);
            const out = {landedOn, list: await listOf(r.page)};
            await R.snap(r.page, `${k}-form`);
            // A review half written behind the window: does it outlive the discussion?
            const writing = k !== 'oC';
            if (writing) await wiz.typeComments('Half a review');
            out.add = await offered(R, r, `${k}-add`);
            for (const [name, keys] of asks) out[name] = await press(R, r, W, keys, name);
            if (writing) out.commentsAfter = flat(await wiz.commentsBody.innerText(), 200);
            const mark = r.mark();
            await reviewForm(r, W, sub);
            out.afterReload = {...r.since(mark), rows: await rows(r.page), comments: writing ? flat(await wiz.commentsBody.innerText(), 200) : undefined};
            await R.snap(r.page, `${k}-form-after`);
            return out;
        });
        await r.close();
    }
    await R.step('se1 rows at the end', async () => { await W.go(s.page, 'se1', sub, key3); await R.snap(s.page, 'se1-end'); return rows(s.page); });
    await R.step('mgr rows at the end', async () => { await W.go(m.page, 'mgr', sub, key3); await R.snap(m.page, 'mgr-end'); return rows(m.page); });
    // One reviewer, "Open" in the first round and anonymous in the second, as an editor meets them.
    const sub2 = await W.seed('review', ['se1'], {rounds: [['external', [['oA', 'accepted']]], ['external', [['oA', 'accepted']]]]});
    await R.step('two rounds, two types', async () => {
        await W.go(m.page, 'mgr', sub2, roundKey(sub2, 3, 1));
        await setType(R, m, people.oA.name, DA, 'mgr-edit-oA-round2');
        await W.go(s.page, 'se1', sub2, roundKey(sub2, 3, 1));
        const out = {offered: await offered(R, s, 'se1-two-types-add'), refused: await press(R, s, W, ['se1', 'oA', 'au'], 'Two types and the Author')};
        return {...out, place: await refusalPlace(R, s, 'types-refused-short')};
    });
    await m.close();
    await s.close();
}

// ---------------------------------------------------------------------------------------------
async function mode(app) {
    const W = await world(app, {dA: ['Dana', 'Doublefirst', RV], sA: ['Tara', 'Disclosedfirst', RV], oA: ['Olga', 'Openfirst', RV]});
    const R = recorder('mode'), {people} = W;
    R.facts.context = W.path;
    const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
    const {waitForLegacyFormSettled} = require('../../../support/legacy.js');
    const sub = await W.seed('review', ['se1'], {rounds: [['external', []]]});
    R.facts.submission = sub.submissionId;
    const key3 = roundKey(sub);
    const m = await W.as('mgr'), s = await W.as('se1');
    const settings = new ReviewSettingsPage(m.page, W.path);
    const modes = () => settings.setup.form.locator('input[name="defaultReviewMode"]').evaluateAll((rs) => rs.map((r) => `${r.checked ? '(x)' : '( )'} ${r.closest('label').innerText.trim()}`));
    for (const [k, type] of [['dA', null], ['sA', DISCLOSED], ['oA', OPEN]]) {
        await R.step(`mode ${type || 'as installed'}`, async () => {
            const out = {};
            await settings.goto('Setup');
            await idle(m.page);
            out.before = await modes();
            if (type) {
                await settings.setup.modeRadio(type).check();
                await settings.setup.save();
            }
            await R.snap(m.page, `mgr-setup-${k}`);
            await settings.reloadAndOpen('Setup');
            out.afterReload = await modes();
            // "Add Reviewer" with the review type it opens on.
            await W.go(m.page, 'mgr', sub, key3);
            await m.page.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
            const dlg = m.page.getByRole('dialog').filter({has: m.page.locator('.listPanel--selectReviewer')});
            const search = dlg.locator('.listPanel--selectReviewer input.pkpSearch__input');
            await search.waitFor({timeout: T});
            await search.fill(people[k].name);
            await search.press('Enter');
            await m.page.waitForFunction(() => {
                const box = document.querySelector('#reviewerFormFooter textarea[name="personalMessage"]');
                const mce = window.tinyMCE || window.tinymce;
                return !!(box && mce && mce.get(box.id) && mce.get(box.id).initialized);
            }, undefined, {timeout: T});
            await dlg.getByText(`Select ${people[k].name}`).click();
            await idle(m.page);
            await sleep(1500);
            await waitForLegacyFormSettled(m.page, dlg);
            out.requestTypes = await dlg.locator('input[name="reviewMethod"]').evaluateAll((rs) => rs.map((r) => `${r.checked ? '(x)' : '( )'} ${(r.closest('label') || r.parentElement).innerText.trim()}`));
            await R.snap(m.page, `mgr-add-reviewer-${k}`);
            await dlg.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
            await dlg.waitFor({state: 'hidden', timeout: T});
            await idle(m.page);
            // The Reviewer accepts and reaches step 3.
            const r = await W.as(k);
            try {
                out.landedOn = (await reviewForm(r, W, sub)).landedOn;
                await R.snap(r.page, `${k}-step3`);
                out.reviewerOffered = await offered(R, r, `${k}-add`);
            } finally {
                await r.close();
            }
            return out;
        });
    }
    const a = await W.as('au');
    await R.step('the Author is offered', async () => { await W.go(a.page, 'au', sub, key3); return offered(R, a, 'au-add'); });
    await R.step('the Section Editor is offered', async () => { await W.go(s.page, 'se1', sub, key3); return offered(R, s, 'se1-add'); });
    await R.step('the Author and the open reviewer', async () => press(R, a, W, ['au', 'oA'], 'Open thread'));
    await R.step('se1: two reviewers', async () => press(R, s, W, ['se1', 'dA', 'sA'], 'Two reviewers'));
    for (const b of [m, s, a]) await b.close();
}

// ---------------------------------------------------------------------------------------------
async function pressStages(app) {
    const W = await world(app, {
        rin: ['Ines', 'Internalone', ['internalReviewer']], rex: ['Xenia', 'Externalone', RV],
        both: ['Beda', 'Bothstages', ['internalReviewer', 'externalReviewer']],
        oin: ['Olaf', 'Openinternal', ['internalReviewer']], oex: ['Oona', 'Openexternal', RV],
    });
    const R = recorder('press'), {people} = W;
    R.facts.context = W.path;
    const sub = await W.seed(['sendInternalReview', 'sendExternalReview'], ['ed', 'se1', 'fu'], {rounds: [
        ['internal', [['rin', 'accepted'], ['both', 'accepted'], ['oin', 'accepted']]],
        ['external', [['rex', 'accepted'], ['both', 'accepted'], ['oex', 'accepted']]],
    ]});
    R.facts.submission = sub.submissionId;
    const K = {internal: roundKey(sub, 2), external: roundKey(sub, 3)};
    const m = await W.as('mgr');
    for (const [k, menu] of [['oin', K.internal], ['oex', K.external]]) await R.step(`${k} made Open`, async () => {
        await W.go(m.page, 'mgr', sub, menu);
        return setType(R, m, people[k].name, OPEN, `mgr-edit-${k}`);
    });
    const s = await W.as('se1');
    for (const [stage, other, own, openOther] of [['internal', 'rex', 'rin', 'oex'], ['external', 'rin', 'rex', 'oin']]) {
        for (const [k, b] of [['se1', s], ['mgr', m]]) await R.step(`${stage}: ${k}`, async () => {
            await W.go(b.page, k, sub, K[stage]);
            await R.snap(b.page, `${stage}-${k}-page`);
            return {
                offered: await offered(R, b, `${stage}-${k}-add`),
                other: await press(R, b, W, [k, other], `${stage} ${k} other stage`),
                own: await press(R, b, W, [k, own], `${stage} ${k} own stage`),
                both: await press(R, b, W, [k, 'both'], `${stage} ${k} asked twice`),
            };
        });
        const a = await W.as('au');
        await R.step(`${stage}: au`, async () => {
            await W.go(a.page, 'au', sub, K[stage]);
            return {offered: await offered(R, a, `${stage}-au-add`), other: await press(R, a, W, ['au', openOther], `${stage} au other stage`), own: await press(R, a, W, ['au', openOther === 'oex' ? 'oin' : 'oex'], `${stage} au own stage`)};
        });
        await a.close();
    }
    // The review form's list (OMP2), with a discussion waiting on the reviewer's own stage.
    for (const [k, stage] of [['rin', 'internal'], ['rex', 'external'], ['both', 'both']]) {
        const r = await W.as(k);
        await R.step(`form of ${k}`, async () => {
            const {wiz, landedOn} = await reviewForm(r, W, sub);
            const out = {landedOn, heading: flat(await r.page.locator('h1').first().innerText(), 200), step3: await listOf(r.page)};
            await R.snap(r.page, `${k}-step3`);
            await shot(r.page, `press-${k}-step3`);
            out.offered = await offered(R, r, `${k}-step3-add`);
            out.save = await press(R, r, W, [k, 'se1'], `${k} asks at step 3`);
            if (await formOpen(r.page)) {
                out.withoutMe = await press(R, r, W, ['se1', 'ed'], `${k} asks without own box`);
                if (await formOpen(r.page)) out.left = await leaveForm(r);
            }
            await sleep(500);
            await submitReview(r, W, wiz);
            await R.snap(r.page, `${k}-completed`);
            await shot(r.page, `press-${k}-completed`);
            out.rightAfterSubmit = await shownRows(r.page);
            out.landedAgainOn = (await reviewForm(r, W, sub)).landedOn;
            out.completed = await listOf(r.page);
            await R.snap(r.page, `${k}-completed-again`);
            out.completedSave = await press(R, r, W, [k, 'se1'], `${k} asks when done`);
            out.completedAfter = (await listOf(r.page)).rows.map((x) => x.slice(0, 2).join(' | '));
            return out;
        });
        await r.close();
    }
    await R.step('the two lists at the end', async () => {
        const out = {};
        for (const stage of ['internal', 'external']) {
            await W.go(m.page, 'mgr', sub, K[stage]);
            await R.snap(m.page, `${stage}-mgr-end`);
            out[stage] = await rows(m.page);
        }
        return out;
    });
    await m.close();
    await s.close();
}

// ---------------------------------------------------------------------------------------------
async function removed(app) {
    const rv = app.name === 'ops' ? {} : {una: ['Ruth', 'Unassigning', RV], can: ['Rolf', 'Cancelled', RV]};
    const W = await world(app, {...(app.name === 'ops' ? {} : {ce: ['Cora', 'Copyeditor', ['copyeditor']]}), ...rv});
    const R = recorder('removed'), {people} = W;
    R.facts.context = W.path;
    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
    const m = await W.as('mgr'), s = await W.as('se1');
    const legs = W.isOPS ? [['production', 'workflow_5']] : [['copyediting', 'workflow_4'], ['review', null]];
    for (const [stage, menu] of legs) {
        const sub = await W.seed(stage, ['ed', 'se1', 'se2', 'fu', ...(stage === 'copyediting' ? ['ce'] : [])], stage === 'review' ? {rounds: [['external', [['una', 'invited'], ['can', 'accepted']]]]} : {});
        const key = menu || roundKey(sub);
        await R.step(`${stage}: removed while the window is open`, async () => {
            const out = {};
            await W.go(s.page, 'se1', sub, key);
            out.before = await offered(R, s, `${stage}-se1-add-before`, {keep: true});
            await W.go(m.page, 'mgr', sub, key);
            const d = await new ParticipantsPanel(m.page, W.path).openRemove(people.se2.name);
            await R.snap(m.page, `${stage}-mgr-remove`);
            await d.ok();
            await idle(m.page);
            if (stage === 'review') for (const [k, item] of [['una', 'Unassign Reviewer'], ['can', 'Cancel Reviewer']]) {
                await W.go(m.page, 'mgr', sub, key);
                await takeOff(R, m, people[k].name, item, `${stage}-mgr-${k}`);
            }
            out.stillShown = (await readWin(s.page)).boxes;
            out.refused = await press(R, s, W, ['se1', 'se2'], `${stage} removed editor`);
            if (stage === 'review') {
                // The refused window comes back without them: a second window, opened before the reviewer leaves, is needed.
                out.cancelled = await press(R, s, W, ['se1', 'can'], `${stage} cancelled reviewer`);
            }
            return out;
        });
        if (await formOpen(s.page)) await leaveForm(s);
        // A manager-level person's own box, alone with one other (8c's exception).
        await R.step(`${stage}: the manager's own box`, async () => { await W.go(m.page, 'mgr', sub, key); return press(R, m, W, ['mgr', 'se1'], `${stage} manager and editor`); });
        if (stage === 'review') {
            const sub2 = await W.seed('review', ['ed', 'se1'], {rounds: [['external', [['una', 'invited']]]]});
            await R.step('review: unassigned while the window is open', async () => {
                const out = {};
                await W.go(s.page, 'se1', sub2, roundKey(sub2));
                out.before = await offered(R, s, 'review-se1-add-unassign', {keep: true});
                await W.go(m.page, 'mgr', sub2, roundKey(sub2));
                await takeOff(R, m, people.una.name, 'Unassign Reviewer', 'review-mgr-una2');
                out.refused = await press(R, s, W, ['se1', 'una'], 'review unassigned reviewer');
                return out;
            });
            if (await formOpen(s.page)) await leaveForm(s);
        }
    }
    await m.close();
    await s.close();
}

// ---------------------------------------------------------------------------------------------
async function where(app) {
    const W = await world(app, W0(app));
    const R = recorder('where');
    R.facts.context = W.path;
    const rounds = [...(W.isOMP ? [['internal', [['rin', 'accepted']]]] : []), ['external', [['acc', 'accepted'], ['com', 'completed']]]];
    const sub = W.isOPS
        ? await W.seed('production', ['se1', 'se2'])
        : await W.seed([...(W.isOMP ? ['sendInternalReview'] : []), 'sendExternalReview', 'accept', 'sendToProduction'], ['ed', 'se1', 'se2', 'fu'], {rounds});
    const stages = W.isOPS ? {production: 'workflow_5'} : {submission: 'workflow_1', ...(W.isOMP ? {internal: roundKey(sub, 2)} : {}), review: roundKey(sub, 3), copyediting: 'workflow_4', production: 'workflow_5'};
    for (const key of ['mgr', 'au']) {
        const s = await W.as(key);
        await R.step(`lists ${key}`, async () => {
            const out = {};
            for (const [stage, menu] of Object.entries(W.isOPS && key === 'au' ? {discussions: 'publication_discussions'} : stages)) {
                await W.go(s.page, key, sub, menu);
                const {file, data} = await R.snap(s.page, `${key}-${stage}`);
                out[stage] = {file, ...(await listOf(s.page)), menu: flat((data.text.dialog || '').split('Discussions')[0], 300)};
                out[stage].offered = (await offered(R, s, `${key}-${stage}-add`)).boxes;
            }
            return out;
        });
        if (key === 'mgr') await R.step('Workflow settings tabs', async () => {
            await s.page.goto(app.url(`/index.php/${W.path}/en/management/settings/workflow`));
            await idle(s.page);
            await R.snap(s.page, 'mgr-workflow-settings');
            return s.page.locator('main').getByRole('tablist').first().getByRole('tab').allInnerTexts();
        });
        await s.close();
    }
    if (!W.isOPS) for (const key of ['com']) {
        const s = await W.as(key);
        await R.step(`form ${key}`, async () => { const {landedOn} = await reviewForm(s, W, sub); await R.snap(s.page, `${key}-form`); await loc(s.page, 'Reviewer: "Review Discussions" list on the review form', L.grid(s.page)); return {landedOn, ...(await listOf(s.page))}; });
        await s.close();
    }
}
const W0 = (app) => (app.name === 'ops' ? {} : {acc: ['Rhea', 'Accepted', RV], com: ['Rosa', 'Completed', RV], ...(app.name === 'omp' ? {rin: ['Ines', 'Internalone', ['internalReviewer']]} : {})});

const RUN = {requests, types, mode, press: pressStages, removed, where};
const ONLY_REVIEW = ['requests', 'types', 'mode'];
forEachApp(async (app) => {
    for (const p of PARTS) {
        if ((app.name === 'ops' && [...ONLY_REVIEW, 'press'].includes(p)) || (app.name === 'ojs' && p === 'press')) {
            console.log(`[${p}] ${app.name} has none, skipped`);
            continue;
        }
        console.log(`== ${p} (${app.name})`);
        try {
            await RUN[p](app);
        } catch (error) {
            console.log(`[${p}] stopped: ${error.stack}`);
            process.exitCode = 1;
        }
    }
});
