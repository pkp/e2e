// U37 on stable-3_5_0, chunk K5: edits, other sources, disabled and leaving people (Actors "Edit"; Rules 15,
// 21, 22, 23; the "other screens" line of Side effects; register A20, A44; td24, td25, td31-td33). OJS, OMP, OPS.
//
// Re-run, from the repo root, per app (the 3.5 probe servers up, harness.md "The stable lines"):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U37-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=edit,box,notify,wizard,recommend,disabled,draft,leave \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K5/check.js
//
// and the clock in two calls under one PROBE_RUN: PART=clockA, then PART=clockB, which waits until 62 minutes
// after clockA's seed. Run everything twice (PROBE_RUN=s1, then s2). clockB reads the file clockA writes
// (outFile('clock-state.json')); no other part reads a file. Helpers: ../W1/lib.js, the version's
// StageParticipantsPages.js and ReviewStagePages.js, and the root's SectionsPages.js, UsersManagementPages.js
// and submission wizard page objects. Each part seeds a scratch context of its own (tag u37sk5).
// No assertions: each screen is saved with screen() as <part>-<nn>-<name>-<run>-<app>.json, what the part read
// is in <part>-facts-<run>-<app>.json, and a step that throws is listed under `errors`.
//
// Parts:
//   edit       "Edit" from the row and from the window, every value; a rewrite with a person added, one taken off
//              and a file; who is told; a save with nothing changed; one's own box ticked, first and last in the
//              list; a file added or deleted in a window then left; a closed discussion with a reply (15, 15a).
//   pickfile   a manager's "Select Files" while editing the Section Editor's discussion, and their own (the control).
//   box        participants with no box: an unassigned manager in other people's discussions, edited by a Section
//              Editor, an assistant, the Author and another manager; two people alone (15b, A44, A20).
//   notify     the Participants panel's "Notify" and "Assign", with and without a message (21, 433).
//   wizard     the submission wizard's comments, by an Author and by a manager, and left empty (21, 433-435).
//   recommend  a recommending editor's recommendation (21); OPS: the control, no such button.
//   disabled   an account disabled in Users & Roles, then enabled again (22).
//   draft      an editor assigned to a draft and disabled before the Author submits it, with comments and without
//              (22); LEGS=control,disabled,quiet picks some.
//   leave      people removed on the Participants panel, reviewers cancelled and unassigned (23, A20).
//   clockC      KEYS=<person,…>: the early read of the people an interrupted clockA missed.
//   clockA/B   who has "Edit", on what, open and closed, on every stage, within the hour and after it (79, 15c).
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, record, idle, tag, loc, outFile, sql} = require('../../../probe');
const L = require('../W1/lib.js');

const REPO = path.join(__dirname, '..', '..', '..', '..', '..', '..', '..');
const PARTS = (process.env.PART || 'edit,box,notify,wizard,recommend,disabled,draft,leave').split(',');
const {sleep, flat} = L;
const T = 45_000;
const FILES = '[id^="component-grid-files-query-querynotefilesgrid"]';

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
                console.log(`[${part}] ${name}: ${JSON.stringify(out === undefined ? 'done' : out).slice(0, 1800)}`);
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

/** A browser signed in as `username`; `dialogs` is what it asked. It accepts every question. */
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

const DEFS = (app) => ({
    // Seeded in this order, so the Editor's account is the oldest and their box the first.
    ...(app.name === 'ops' ? {ed: ['Edna', 'Assignedmanager', ['manager']]} : {ed: ['Edna', 'Editor', ['editor']]}),
    mgr: ['Mona', 'Manager', ['manager']],
    mg2: ['Milo', 'Secondmanager', ['manager']],
    se1: ['Sena', 'Sectioned', ['sectionEditor']],
    se2: ['Sven', 'Second', ['sectionEditor']],
    se3: ['Stella', 'Nobell', ['sectionEditor'], {notifications: {notificationNewQuery: {enabled: false}}}],
    se4: ['Silas', 'Nomail', ['sectionEditor'], {notifications: {notificationNewQuery: {email: false}}}],
    au: ['Aura', 'Author', ['author']],
    ...(app.name === 'ops'
        ? {}
        : {
              pe: ['Petra', 'Production', ['productionEditor']],
              ce: ['Cora', 'Copyeditor', ['copyeditor']],
              le: ['Lea', 'Layout', ['layoutEditor']],
              pr: ['Pia', 'Proof', ['proofreader']],
              fu: ['Fay', 'Funding', ['funding']],
              rv: ['Rita', 'Reviewer', ['externalReviewer']],
              rw: ['Ravi', 'Waiting', ['externalReviewer']],
          }),
    ...(app.name === 'ojs' ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}),
});
const ROLE = {se1: 'sectionEditor', se2: 'sectionEditor', se3: 'sectionEditor', se4: 'sectionEditor', ed: 'editor', pe: 'productionEditor', ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', fu: 'funding', ge: 'guestEditor'};

/** The scratch context and its people. `extra(people)` goes into the context scenario; `each(key)` into a user's entry. */
async function world(app, {extra = {}, each = () => ({})} = {}) {
    const t = tag('u37sk5');
    const people = {};
    const users = [];
    for (const [key, [givenName, familyName, roles, more = {}]] of Object.entries(DEFS(app))) {
        const username = `${key}${t}`;
        people[key] = {username, name: `${givenName} ${familyName}`, mail: `${username}@mail.test`};
        users.push({username, givenName, familyName, roles, ...more, ...each(key)});
    }
    const ctx = await app.api.createContext({tag: t, context: {name: `Context ${t}`}, users, ...extra});
    people.admin = {username: 'admin', name: 'admin admin'};
    return bag(app, {t, path: ctx.path, people});
}

/** The working helpers around a context (clockB makes them again from the state file). */
function bag(app, {t, path: ctxPath, people}) {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const has = (k) => !!people[k];
    let n = 0;
    const DEC = {submission: [], internal: ['sendInternalReview'], review: [isOMP ? 'skipInternalReview' : 'sendExternalReview'], copyediting: L.TO_COPYEDITING, production: L.TO_PRODUCTION};
    const round = (o) => (isOMP ? {stage: 'external', ...o} : o);
    const assign = (list) => list.filter((k) => has(Array.isArray(k) ? k[0] : k)).map((k) => {
        const [key, more] = Array.isArray(k) ? k : [k, {}];
        return {username: people[key].username, role: key === 'ed' && isOPS ? 'manager' : ROLE[key], ...more};
    });
    const seed = (stage, list, extra = {}) => {
        n += 1;
        return app.api.createSubmission({
            tag: `${t}n${n}`, context: ctxPath, submitter: people.au.username, title: `Submission ${t}n${n}`,
            participants: assign(list), ...(isOPS ? {} : {decisions: DEC[stage]}), ...extra,
        });
    };
    const TK = (title, creator, participants, more = {}) => ({title, creator: people[creator].username, participants: [...new Set(participants)].filter(has).map((k) => people[k].username), ...more});
    /** Open a stage as `key`: the Author through My Submissions, a reviewer through the review form. */
    const go = (page, key, sub, stage) => {
        if (['rv', 'rw'].includes(key)) return L.reviewerStep3(page, app, ctxPath, sub.submissionId);
        const author = key === 'au';
        const roundOf = (id) => sub.reviewRounds.find((r) => r.stageId === id).id;
        const menu = isOPS ? (author ? 'publication_discussions' : 'workflow_5')
            : stage === 'review' ? `workflow_3_${roundOf(3)}` : stage === 'internal' ? `workflow_2_${roundOf(2)}` : L.MENU_KEY[stage];
        return L.openStage(page, app, ctxPath, sub.submissionId, menu, {view: author ? 'mySubmissions' : 'editorial'});
    };
    const as = (key) => person(app, people[key].username, ctxPath);
    /** Who has how many mails about exactly `subject`, once `control` has one: {key: [{from, text, attachments}]}. */
    const mails = async (keys, subject, {control = null, tries = 10} = {}) => {
        const read = async (k) => (await L.mailbox(app, people[k].mail, subject, {n: 0, tries: 0})).filter((m) => m.subject === subject);
        for (let i = 0; control && i < tries && !(await read(control)).length; i++) await sleep(1000);
        await sleep(1500);
        const out = {};
        for (const k of keys.filter((x) => has(x) && people[x].mail)) {
            const list = await read(k);
            if (!list.length) { out[k] = 0; continue; }
            out[k] = await Promise.all(list.map(async (m) => {
                const b = await L.mailBody(app, m.id);
                return {from: b.from, text: b.text.slice(0, 260), attachments: b.attachments};
            }));
        }
        return out;
    };
    /** The person's Tasks rows, in a browser of its own. */
    const tasks = async (key) => {
        const s = await as(key);
        try {
            return (await L.tasksRows(s.page, app, ctxPath, key === 'au' ? 'mySubmissions' : 'editorial')).rows.map((r) => flat(typeof r === 'string' ? r : JSON.stringify(r), 300));
        } finally {
            await s.close();
        }
    };
    return {app, isOPS, isOMP, has, t, path: ctxPath, people, seed, TK, go, as, mails, tasks, round, DEC, stage: isOPS ? 'production' : 'copyediting', x: isOPS ? 'se2' : 'ce'};
}

/** The open "Add discussion" / "Update discussion" window as data, in one read. */
async function readWin(page) {
    const form = L.queryForm(page);
    const message = await L.readMessage(page, form).catch(() => null);
    const read = await form.evaluate((f) => {
        const vis = (n) => !!n && n.offsetParent !== null && getComputedStyle(n).visibility !== 'hidden';
        const t = (n) => (n ? n.innerText.replace(/\s+/g, ' ').trim() : null);
        const dlg = f.closest('[role="dialog"]');
        const all = (sel) => [...f.querySelectorAll(sel)].filter(vis);
        const template = f.querySelector('select[name="template"]');
        const notice = f.querySelector('[id^="queryFormNotification"]');
        const g = f.querySelector('[id^="component-grid-files-query-querynotefilesgrid"]');
        return {
            title: t(dlg && dlg.querySelector('h1, h2, .pkpModal__title')),
            boxes: [...f.querySelectorAll('label')].filter((l) => l.querySelector('input[type="checkbox"]')).map((l) => `${l.querySelector('input').checked ? '[x]' : '[ ]'} ${t(l)}`),
            template: template ? template.selectedOptions[0] && template.selectedOptions[0].text.trim() : null,
            hasTemplates: !!template,
            subject: f.querySelector('input[name="subject"]').value,
            errors: all('label.error').map(t),
            notice: notice && vis(notice) ? t(notice) : null,
            timeLine: all('.sub_label').map(t).find((x) => /minutes/.test(x)) || null,
            files: g ? [...g.querySelectorAll('tbody:not(.empty) tr.gridRow')].filter(vis).map((tr) => [...tr.querySelectorAll('td')].map(t).join(' | ')) : null,
            buttons: all('.formButtons a, .formButtons button').map(t).filter(Boolean),
        };
    });
    return {...read, message};
}

const formOpen = async (page) => (await page.locator('form#queryForm:visible').count()) > 0;
const formDialog = (page) => page.locator('[role="dialog"]').filter({has: page.locator('form#queryForm')}).last();

/** One row of the list as the page shows it now. */
async function row(page, subject) {
    const g = await L.readGrid(page);
    if (!g.present) return {list: false};
    const r = g.rows.find((x) => x.cells[0].includes(subject));
    return r ? {cells: r.cells, closed: r.closedBox && r.closedBox.checked, arrow: r.arrow} : {listed: false, names: g.rows.map((x) => x.cells[0])};
}
const names = async (page) => ((await L.readGrid(page)).rows || []).map((r) => r.cells.slice(0, 2).join(' | '));

/** The name pressed: the discussion's window as data, then closed with its own "Close". */
async function win(R, s, subject, name) {
    const dlg = await L.openDiscussion(s.page, subject);
    if (!dlg) return {listed: false};
    const {file} = await R.snap(s.page, name);
    const w = await L.readDiscussion(s.page, dlg);
    await dlg.getByRole('button', {name: 'Close', exact: true}).first().click();
    await sleep(900);
    await idle(s.page);
    return {file, title: w.title, participants: w.participants, notes: w.notes.map((x) => x.cells.join(' | ')), links: w.notes.map((x) => x.links), edit: w.editLink, leave: w.leaveDiscussion, words: /edited|updated|changed/i.test(w.text) ? w.text.slice(0, 600) : undefined};
}

/** "Edit" in the row's strip: the window as data (left open), or what the row offers. */
async function edit(R, s, subject, name) {
    const {actions} = await L.rowActions(s.page, subject);
    if (!actions.includes('Edit')) return {noEdit: actions};
    await L.openEdit(s.page, subject);
    await idle(s.page);
    await sleep(500);
    const {file} = await R.snap(s.page, name);
    return {file, strip: actions, ...(await readWin(s.page))};
}

/** "OK" pressed alone; what was asked, shown and left. */
async function ok(R, s, name) {
    const m = s.mark();
    const before = await L.boxes(s.page);
    const r = await L.pressOk(s.page);
    await sleep(700);
    const {file, notices} = await R.snap(s.page, name);
    const out = {file, before, status: r.status, open: await formOpen(s.page), notices, ...s.since(m)};
    if (out.open) {
        const w = await readWin(s.page);
        Object.assign(out, {notice: w.notice, errors: w.errors, boxes: w.boxes, subject: w.subject, message: w.message});
    }
    return out;
}

/** The top window left by "Close" or "Cancel". */
async function leaveForm(s, how = 'Close') {
    const m = s.mark();
    if (how === 'Cancel') await L.queryForm(s.page).locator('a.cancelButton, a[id^="cancelFormButton"]').last().click();
    else await formDialog(s.page).getByRole('button', {name: 'Close', exact: true}).first().click();
    await sleep(1500);
    await idle(s.page);
    return {...s.since(m), open: await formOpen(s.page)};
}
const setSubject = (page, text) => L.queryForm(page).locator('input[name="subject"]').fill(text);

/** Open the discussion, "Add Message", type, "OK". */
async function reply(s, subject, text) {
    const dlg = await L.openDiscussion(s.page, subject);
    const form = await L.openReply(s.page, dlg);
    await L.typeMessage(s.page, form, text);
    return L.pressReplyOk(s.page, form);
}

/** The boxes "Add discussion" offers, the window then closed. */
async function offered(R, s, name) {
    await L.openAdd(s.page);
    const {file} = await R.snap(s.page, name);
    const {boxes} = await readWin(s.page);
    await leaveForm(s);
    return {file, boxes};
}

/** The workflow's "Activity Log" as text lines. */
async function activityLog(R, s, name) {
    await s.page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
    const dlg = s.page.locator('[role="dialog"]').filter({has: s.page.locator('[id^="component-grid-eventlog"], [id*="eventlog"]')}).last();
    await dlg.waitFor({timeout: T});
    await idle(s.page);
    await sleep(1200);
    const {file} = await R.snap(s.page, name);
    const lines = await dlg.locator('tbody:not(.empty) tr.gridRow').evaluateAll((rs) => rs.map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
    return {file, lines};
}

const panelOf = (app, page, ctxPath) => {
    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
    return new ParticipantsPanel(page, ctxPath);
};
const panelText = (page) => page.locator('[data-cy="workflow-secondary-items"]').innerText().then((x) => flat(x, 600)).catch(() => null);

// ---------------------------------------------------------------------------------------------
/** A file through the window's own "Upload File"; what is on screen is recorded when the upload does not open. */
async function upload(R, s, fixture, name) {
    try {
        return await L.uploadInForm(s.page, L.queryForm(s.page), fixture);
    } catch (error) {
        const {file} = await R.snap(s.page, `${name}-upload-failed`);
        await s.page.screenshot({path: outFile(`${name}-upload-failed.png`)}).catch(() => {});
        throw new Error(`upload (${file}): ${error.message}`);
    }
}
async function editPart(app) {
    const R = recorder('edit'), W = await world(app), {people, stage} = W;
    R.facts.context = W.path;
    const sub = await W.seed(stage, ['ed', 'se1', 'se2', 'ce']);
    R.facts.submission = sub.submissionId;
    const A = 'Figure permissions', B = 'Figure permissions, revised', C = 'Figure permissions, third';
    const s = await W.as('se1'), m = await W.as('mgr'), e = await W.as('ed');
    const everyone = ['mgr', 'ed', 'se1', 'se2', 'ce', 'au'];
    await R.step('written by se1', async () => {
        await W.go(s.page, 'se1', sub, stage);
        const out = await L.addDiscussion(s.page, {tickNames: [people.au.name], subject: A, message: 'First words of the Section Editor.', upload: 'article.pdf'});
        return {status: out.status, open: out.formStillOpen, row: await row(s.page, A), tasksAu: await W.tasks('au'), mails: await W.mails(everyone, A, {control: 'au'})};
    });
    await R.step('window from the row', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const before = await win(R, m, A, 'mgr-window-before');
        const fromRow = await edit(R, m, A, 'mgr-edit-from-row');
        const left = await leaveForm(m);
        return {before, fromRow, left};
    });
    await R.step('window from the window, rewritten', async () => {
        const dlg = await L.openDiscussion(m.page, A);
        await loc(m.page, 'the discussion window: "Edit" beside "Participants"', dlg.locator('#readQueryContainer h4 a'));
        await dlg.locator('#readQueryContainer h4 a').first().click();
        await L.queryForm(m.page).waitFor({timeout: T});
        await idle(m.page);
        await sleep(600);
        const {file} = await R.snap(m.page, 'mgr-edit-from-window');
        const fromWindow = {file, ...(await readWin(m.page))};
        await setSubject(m.page, B);
        await L.replaceMessage(m.page, L.queryForm(m.page), 'Second words, typed by the manager.');
        await L.tick(m.page, people.se2.name);
        await L.tick(m.page, people.au.name, false);
        const save = await ok(R, m, 'mgr-rewritten-ok');
        const under = await m.page.locator('#readQueryContainer:visible').count();
        const shownUnder = under ? flat(await m.page.locator('#readQueryContainer:visible').last().innerText(), 500) : null;
        return {fromWindow, save, windowStillOpen: under, shownUnder, rowAtOnce: await row(m.page, B)};
    });
    await R.step('after the rewrite', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const out = {row: await row(m.page, B), window: await win(R, m, B, 'mgr-window-after')};
        await W.go(s.page, 'se1', sub, stage);
        out.seesSe1 = {row: await row(s.page, B), window: await win(R, s, B, 'se1-window-after')};
        const a = await W.as('au');
        await W.go(a.page, 'au', sub, stage);
        out.auList = await names(a.page);
        await R.snap(a.page, 'au-list-after');
        await a.close();
        out.mails = await W.mails(everyone, B, {control: 'se2'});
        out.tasksAu = await W.tasks('au');
        out.tasksSe2 = await W.tasks('se2');
        out.tasksSe1 = await W.tasks('se1');
        return out;
    });
    await R.step('saved with nothing changed', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const w = await edit(R, m, B, 'mgr-edit-again');
        return {window: {boxes: w.boxes, files: w.files, subject: w.subject, message: w.message}, save: await ok(R, m, 'mgr-unchanged-ok'), row: await row(m.page, B)};
    });
    await R.step('own box ticked, last in the list', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        await edit(R, m, B, 'mgr-edit-own-box');
        await setSubject(m.page, C);
        await L.tick(m.page, people.mgr.name);
        await L.tick(m.page, people.au.name);
        const save = await ok(R, m, 'mgr-own-box-ok');
        return {save, mails: await W.mails(everyone, C, {control: 'au'}), unchangedSaveMails: await W.mails(everyone, B), tasksMgr: await W.tasks('mgr'), window: await win(R, m, C, 'mgr-window-own')};
    });
    await R.step('own box ticked, first in the list', async () => {
        await W.go(e.page, 'ed', sub, stage);
        const D = 'Figure permissions, fourth';
        const w = await edit(R, e, C, 'ed-edit-own-box');
        await setSubject(e.page, D);
        await L.tick(e.page, people.ed.name);
        if (W.has('ce')) await L.tick(e.page, people.ce.name);
        const save = await ok(R, e, 'ed-own-box-ok');
        await sleep(3000);
        return {boxes: w.boxes, save, mails: await W.mails(everyone, D, {control: W.has('ce') ? 'ce' : null}), tasksEd: await W.tasks('ed'), window: await win(R, e, D, 'ed-window-own')};
    });
    await R.step('a file added by the first writer', async () => {
        const D = 'Figure permissions, fourth', F = 'Figure permissions, with notes';
        await W.go(s.page, 'se1', sub, stage);
        const w = await edit(R, s, D, 'se1-edit-add-file');
        const up = await upload(R, s, 'notes.md', 'se1-add-file');
        await setSubject(s.page, F);
        const ticked = !w.boxes.some((x) => x.startsWith('[x]') && x.includes(people.au.name));
        if (ticked) await L.tick(s.page, people.au.name);
        const save = await ok(R, s, 'se1-add-file-ok');
        await W.go(s.page, 'se1', sub, stage);
        const out = {boxes: w.boxes, before: w.files, listed: up.gridAfter, authorNewlyTicked: ticked, save, window: await win(R, s, F, 'se1-window-file-added'), mails: await W.mails(everyone, F, {control: ticked ? 'au' : null})};
        await W.go(s.page, 'se1', sub, stage);
        await edit(R, s, F, 'se1-edit-name-back');
        await setSubject(s.page, D);
        out.back = await ok(R, s, 'se1-name-back-ok');
        return out;
    });
    await R.step('files in a window edited by somebody else', async () => {
        const D = 'Figure permissions, fourth', out = {};
        for (const [key, x] of [['mgr', m], ['ed', e]]) {
            const r = (out[key] = {});
            for (const link of ['Upload File', 'Select Files']) {
                await W.go(x.page, key, sub, stage);
                await edit(R, x, D, `${key}-edit-${link.split(' ')[0]}`);
                const a = L.queryForm(x.page).locator(FILES).first().locator('a').filter({hasText: link});
                if (!(await a.count())) { r[link] = 'not offered'; continue; }
                const k = x.mark();
                await a.first().click();
                await sleep(2500);
                await idle(x.page);
                const {file} = await R.snap(x.page, `${key}-${link.split(' ')[0]}-pressed`);
                const top = x.page.locator('[role="dialog"]:visible').last();
                r[link] = {file, window: flat(await top.innerText(), 400), ...x.since(k)};
            }
        }
        return out;
    });
    await R.step('a file added, then the window left', async () => {
        const D = 'Figure permissions, fourth', out = {};
        for (const how of ['Close', 'Cancel']) {
            await W.go(s.page, 'se1', sub, stage);
            const w = await edit(R, s, D, `se1-edit-file-${how}`);
            const up = await upload(R, s, how === 'Close' ? 'profile-image-400.png' : 'article.html', `se1-file-${how}`);
            const left = await leaveForm(s, how);
            await R.snap(s.page, `se1-file-left-${how}`);
            const atOnce = await win(R, s, D, `se1-window-at-once-${how}`);
            await W.go(s.page, 'se1', sub, stage);
            out[how] = {before: w.files, listed: up.gridAfter, left, atOnce: atOnce.notes, window: await win(R, s, D, `se1-window-file-left-${how}`)};
        }
        return out;
    });
    await R.step('a file deleted, then the window left', async () => {
        const D = 'Figure permissions, fourth', out = {};
        for (const [key, x] of [['mgr', m], ['se1', s]]) {
            await W.go(x.page, key, sub, stage);
            const w = await edit(R, x, D, `${key}-edit-delete-file`);
            const g = L.queryForm(x.page).locator(FILES).first();
            const r = g.locator('tbody:not(.empty) tr.gridRow').first();
            await r.locator('a.show_extras').first().click();
            await sleep(500);
            const strip = r.locator('xpath=following-sibling::tr[1]');
            const links = (await strip.locator('a:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
            const del = strip.locator('a:visible').filter({hasText: /Delete/}).first();
            if (!(await del.count())) { out[key] = {before: w.files, links}; await leaveForm(x); continue; }
            const k = x.mark();
            await del.click();
            await sleep(1200);
            await idle(x.page);
            const q = await L.readConfirm(x.page);
            await R.snap(x.page, `${key}-delete-file-asks`);
            if (q) await q.dlg.getByRole('button', {name: 'OK', exact: true}).click();
            await sleep(1800);
            await idle(x.page);
            const {file, notices} = await R.snap(x.page, `${key}-delete-file-after`);
            const listed = flat(await g.innerText().catch(() => null), 400);
            const left = await leaveForm(x);
            await W.go(x.page, key, sub, stage);
            out[key] = {before: w.files, links, asks: q && {text: q.text, buttons: q.buttons}, file, notices, listed, ...x.since(k), left, window: await win(R, x, D, `${key}-window-file-deleted`)};
        }
        return out;
    });
    await R.step('closed, with a reply, edited', async () => {
        const D = 'Figure permissions, fourth', E = 'Figure permissions, fifth';
        await W.go(s.page, 'se1', sub, stage);
        await reply(s, D, 'A reply before the edit.');
        await W.go(m.page, 'mgr', sub, stage);
        const close = await L.pressClosedBox(m.page, D);
        const before = await row(m.page, D);
        await W.go(s.page, 'se1', sub, stage);
        const w = await edit(R, s, D, 'se1-edit-closed');
        await setSubject(s.page, E);
        const save = await ok(R, s, 'se1-edit-closed-ok');
        await W.go(s.page, 'se1', sub, stage);
        return {close: close.afterChecked, before, strip: w.strip, window: {message: w.message, files: w.files, boxes: w.boxes}, save, after: await row(s.page, E), win: await win(R, s, E, 'se1-window-closed-edited')};
    });
    await R.step('activity log', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        return activityLog(R, m, 'mgr-activity-log');
    });
    for (const p of [s, m, e]) await p.close();
}

// ---------------------------------------------------------------------------------------------
async function pickfile(app) {
    const R = recorder('pickfile'), W = await world(app), {people, stage} = W;
    R.facts.context = W.path;
    const sub = await W.seed(stage, ['se1', 'se2'], {tasks: [W.TK('Without a file', 'se1', ['se1', 'au']), W.TK('Own of the manager', 'mgr', ['mgr', 'se1'])]});
    const s = await W.as('se1'), m = await W.as('mgr');
    await R.step('a discussion with a file', async () => {
        await W.go(s.page, 'se1', sub, stage);
        const out = await L.addDiscussion(s.page, {tickNames: [people.au.name], subject: 'With a file', message: 'The file is here.', upload: 'article.pdf'});
        return {status: out.status, open: out.formStillOpen};
    });
    for (const subject of ['Without a file', 'Own of the manager']) await R.step(`the manager picks the file for ${subject}`, async () => {
        const slug = subject.split(' ')[0].toLowerCase();
        await W.go(m.page, 'mgr', sub, stage);
        await edit(R, m, subject, `mgr-edit-${slug}`);
        const k = m.mark();
        await L.queryForm(m.page).locator(FILES).first().locator('a').filter({hasText: 'Select Files'}).first().click();
        const line = m.page.locator('[role="dialog"]:visible').last().locator('tr.gridRow').filter({hasText: 'article.pdf'}).first();
        await line.waitFor({timeout: T});
        await idle(m.page);
        await line.locator('input[type="checkbox"]').first().check();
        await R.snap(m.page, `mgr-${slug}-picked`);
        await m.page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true}).click();
        await sleep(2500);
        await idle(m.page);
        const {file, notices} = await R.snap(m.page, `mgr-${slug}-picked-ok`);
        const listed = (await formOpen(m.page)) ? (await readWin(m.page)).files : null;
        const top = flat(await m.page.locator('[role="dialog"]:visible').last().innerText(), 300);
        const seen = m.since(k);
        await leaveForm(m).catch(() => {});
        await W.go(m.page, 'mgr', sub, stage);
        return {file, notices, listed, top, ...seen, window: await win(R, m, subject, `mgr-window-${slug}`)};
    });
    for (const p of [s, m]) await p.close();
}

// ---------------------------------------------------------------------------------------------
async function box(app) {
    const R = recorder('box'), W = await world(app), {people, stage} = W;
    R.facts.context = W.path;
    const sub = await W.seed(stage, ['ed', 'se1', 'se2', 'ce'], {
        tasks: [
            W.TK('With the manager', 'mgr', ['mgr', 'se1', 'au']),
            W.TK('Just two, subject', 'mgr', ['mgr', 'se1']),
            W.TK('Just two, message', 'mgr', ['mgr', 'se1']),
            W.TK('Just two, by the manager', 'mgr', ['mgr', 'se1']),
            W.TK('Own of the Author', 'au', ['au', 'se1']),
            W.TK('Two managers', 'mgr', ['mgr', 'se1']),
            W.TK('With the assigned Editor', 'ed', ['ed', 'se1', 'au']),
            ...(W.isOPS ? [] : [W.TK('Own of the assistant', 'ce', ['ce', 'se1'])]),
        ],
    });
    R.facts.submission = sub.submissionId;
    const s = await W.as('se1'), m = await W.as('mgr'), a = await W.as('au');
    /** `who` edits `subject` to `to` and presses "OK"; then each of `readers` reads the window. */
    const change = async (p, key, subject, to, readers, name) => {
        await W.go(p.page, key, sub, stage);
        const before = await win(R, p, subject, `${name}-before`);
        const w = await edit(R, p, subject, `${name}-edit`);
        if (w.noEdit) return {before, w};
        await setSubject(p.page, to);
        const save = await ok(R, p, `${name}-ok`);
        const out = {before: before.participants, boxes: w.boxes, save};
        for (const [rk, rp] of readers) {
            await W.go(rp.page, rk, sub, stage);
            const r = await row(rp.page, to);
            out[`${rk} after`] = r.listed === false ? r : {row: r.cells, participants: (await win(R, rp, to, `${name}-${rk}-after`)).participants};
        }
        return out;
    };
    await R.step('se1 edits With the manager', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const mgrBefore = await win(R, m, 'With the manager', 'mgr-with-the-manager');
        const out = await change(s, 'se1', 'With the manager', 'Without the manager', [['se1', s], ['mgr', m], ['au', a]], 'se1-with-manager');
        await W.go(s.page, 'se1', sub, stage);
        await reply(s, 'Without the manager', 'A reply after the edit.');
        return {mgrBefore: mgrBefore.participants, mgrLeaveBefore: mgrBefore.leave, ...out, replyMails: await W.mails(['mgr', 'au', 'se1'], 'Re: Without the manager', {control: 'au'}), mgrTasks: await W.tasks('mgr')};
    });
    await R.step('joined by replying', async () => {
        const out = {};
        for (const [p, key, subject] of [[a, 'au', 'Own of the Author'], ...(W.isOPS ? [] : [[null, 'ce', 'Own of the assistant']])]) {
            await W.go(m.page, 'mgr', sub, stage);
            await reply(m, subject, 'The manager joins.');
            const who = p || (await W.as(key));
            out[key] = await change(who, key, subject, `${subject}, renamed`, [[key, who], ['mgr', m]], `${key}-own`);
            if (!p) await who.close();
        }
        return out;
    });
    await R.step('a manager edits another manager\'s', async () => {
        const n = await W.as('mg2');
        await W.go(n.page, 'mg2', sub, stage);
        await reply(n, 'Two managers', 'The second manager joins.');
        const out = await change(m, 'mgr', 'Two managers', 'Two managers, renamed', [['mgr', m], ['mg2', n]], 'mgr-two-managers');
        await n.close();
        return out;
    });
    await R.step('control: an assigned Editor keeps a box', () => change(s, 'se1', 'With the assigned Editor', 'With the assigned Editor, renamed', [['se1', s]], 'se1-assigned-editor'));
    await R.step('se1 renames Just two', async () => {
        await W.go(s.page, 'se1', sub, stage);
        const w = await edit(R, s, 'Just two, subject', 'se1-just-two-edit');
        await setSubject(s.page, 'Just two, subject renamed');
        const refused = await ok(R, s, 'se1-just-two-refused');
        const again = await ok(R, s, 'se1-just-two-again');
        // Left, and read as saved.
        const left = await leaveForm(s);
        await W.go(s.page, 'se1', sub, stage);
        const list = await names(s.page);
        const stays = await win(R, s, 'Just two, subject', 'se1-just-two-stays');
        return {boxes: w.boxes, refused, again, left, list, stays: stays.participants};
    });
    await R.step('se1 changes the message alone', async () => {
        await W.go(s.page, 'se1', sub, stage);
        await edit(R, s, 'Just two, message', 'se1-just-two-message-edit');
        await L.replaceMessage(s.page, L.queryForm(s.page), 'Only the message changes.');
        return ok(R, s, 'se1-just-two-message-refused');
    });
    await R.step('se1 adds the Author', async () => {
        await W.go(s.page, 'se1', sub, stage);
        await edit(R, s, 'Just two, message', 'se1-just-two-add-edit');
        await setSubject(s.page, 'Now with the Author');
        await L.tick(s.page, people.au.name);
        const save = await ok(R, s, 'se1-just-two-add-ok');
        await W.go(m.page, 'mgr', sub, stage);
        return {save, mgrReads: await win(R, m, 'Now with the Author', 'mgr-now-with-author'), mails: await W.mails(['mgr', 'se1', 'au'], 'Now with the Author', {control: 'au'})};
    });
    await R.step('control: the manager renames their own', () => change(m, 'mgr', 'Just two, by the manager', 'Just two, by the manager, renamed', [['mgr', m], ['se1', s]], 'mgr-just-two'));
    for (const p of [s, m, a]) await p.close();
}

// ---------------------------------------------------------------------------------------------
/** The list's newest row (the last), and its window. */
async function newest(R, s, name) {
    const g = await L.readGrid(s.page);
    const last = g.rows[g.rows.length - 1];
    if (!last) return {rows: 0};
    const link = L.gridRows(s.page).last().locator('td a:not(.show_extras):not(.hide_extras)').first();
    const subject = (await link.innerText()).trim();
    return {rows: g.rows.length, cells: last.cells, subject, window: await win(R, s, subject, name)};
}

async function notify(app) {
    const R = recorder('notify'), W = await world(app), {people, stage} = W;
    R.facts.context = W.path;
    const sub = await W.seed(stage, ['ed', 'se1', 'se3', 'se4']);
    R.facts.submission = sub.submissionId;
    const m = await W.as('mgr'), s = await W.as('se1');
    const send = async (p, key, to, {template = null, text = null}, name) => {
        await W.go(p.page, key, sub, stage);
        const n0 = (await L.readGrid(p.page)).rows.length;
        const panel = panelOf(app, p.page, W.path);
        const nw = await panel.openNotify(people[to].name);
        const opened = (await R.snap(p.page, `${name}-window`)).file;
        const templates = await nw.templateOptions();
        if (template) await nw.chooseTemplate(template);
        if (text) await nw.typeMessage(text);
        const mark = p.mark();
        const r = await nw.pressNotify();
        await sleep(1200);
        await idle(p.page);
        const after = await R.snap(p.page, `${name}-sent`);
        const samePage = await names(p.page);
        await W.go(p.page, key, sub, stage);
        const out = {opened, templates, status: r.status(), notices: after.notices, ...p.since(mark), before: n0, samePage: samePage.length, ...(await newest(R, p, `${name}-row`))};
        out.mails = await W.mails(['mgr', 'se1', 'se3', 'se4', 'ed', 'au'], out.subject, {tries: 6, control: ['se3'].includes(to) ? null : to});
        return out;
    };
    const letter = W.isOPS ? 'Editor Assigned' : 'Request Copyedit';
    await R.step('mgr notifies se1, a text', () => send(m, 'mgr', 'se1', {text: 'Please look at the figures.'}, 'mgr-se1-text'));
    await R.step('mgr notifies se1, a letter', () => send(m, 'mgr', 'se1', {template: letter}, 'mgr-se1-letter'));
    await R.step('se1 notifies the Author', () => send(s, 'se1', 'au', {text: 'A question for the Author.'}, 'se1-au'));
    await R.step('se1 notifies themselves', () => send(s, 'se1', 'se1', {text: 'A note to myself.'}, 'se1-se1'));
    await R.step('tasks before the boxes', async () => ({mgr: await W.tasks('mgr'), se1: await W.tasks('se1'), au: await W.tasks('au')}));
    await R.step('mgr notifies Enable unticked', () => send(m, 'mgr', 'se3', {text: 'To the one with no bell.'}, 'mgr-se3'));
    await R.step('mgr notifies no email ticked', () => send(m, 'mgr', 'se4', {text: 'To the one with no mail.'}, 'mgr-se4'));
    await R.step('tasks of the two', async () => ({se3: await W.tasks('se3'), se4: await W.tasks('se4')}));
    await R.step('left with a text typed', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const panel = panelOf(app, m.page, W.path);
        const nw = await panel.openNotify(people.se1.name);
        const n0 = (await L.readGrid(m.page)).rows.length;
        await nw.typeMessage('Typed and left.');
        const mark = m.mark();
        await nw.root.getByRole('button', {name: 'Close', exact: true}).first().click();
        await sleep(1500);
        await R.snap(m.page, 'mgr-notify-left');
        const out = m.since(mark);
        await W.go(m.page, 'mgr', sub, stage);
        return {...out, before: n0, after: (await L.readGrid(m.page)).rows.length};
    });
    await R.step('nothing typed', async () => {
        const n0 = (await L.readGrid(m.page)).rows.length;
        const nw = await panelOf(app, m.page, W.path).openNotify(people.se1.name);
        await nw.pressNotify();
        await sleep(1500);
        const {file, notices} = await R.snap(m.page, 'mgr-notify-empty');
        const text = flat(await nw.root.innerText().catch(() => null), 500);
        await W.go(m.page, 'mgr', sub, stage);
        return {file, notices, text, before: n0, after: (await L.readGrid(m.page)).rows.length};
    });
    // "Assign", with a letter, with a text, without a message.
    const role = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name];
    for (const [to, how, r] of [['se2', 'letter', role], ...(W.isOPS ? [] : [['ce', 'text', 'Copyeditor'], ['fu', 'nothing', null]]), ...(W.isOPS ? [['mg2', 'nothing', null]] : [])]) {
        await R.step(`assign with ${how}`, async () => {
            await W.go(m.page, 'mgr', sub, stage);
            const n0 = (await L.readGrid(m.page)).rows.length;
            const panel = panelOf(app, m.page, W.path);
            const aw = await panel.openAssign();
            const options = await aw.roleOptions();
            const pick = r || options.find((o) => /Layout|Preprint Server Manager|Server Manager|Funding|Proofreader/i.test(o)) || options[1];
            await aw.chooseRole(pick);
            await aw.search('');
            const list = await aw.peopleNames();
            const who = list.includes(people[to].name) ? people[to].name : list[0];
            await aw.choosePerson(who);
            if (how === 'letter') await aw.chooseTemplate((await aw.templateOptions()).find((x) => x && !/^Discussion/.test(x)));
            if (how === 'text') await aw.typeMessage('Welcome to the stage.');
            await R.snap(m.page, `mgr-assign-${how}-filled`);
            const mark = m.mark();
            await aw.ok();
            await sleep(1200);
            const {notices} = await R.snap(m.page, `mgr-assign-${how}-ok`);
            await W.go(m.page, 'mgr', sub, stage);
            const panelNow = await panelText(m.page);
            const n1 = (await L.readGrid(m.page)).rows.length;
            const out = {options, pick, who, notices, ...m.since(mark), before: n0, after: n1, panel: panelNow};
            if (n1 > n0) {
                Object.assign(out, await newest(R, m, `mgr-assign-${how}-row`));
                out.mails = await W.mails(['mgr', to, 'se1', 'au'], out.subject, {control: to});
                out.tasks = {[to]: await W.tasks(to)};
            }
            return out;
        });
    }
    await R.step('notified people\'s lists', async () => {
        await W.go(s.page, 'se1', sub, stage);
        const out = {se1: await names(s.page)};
        await R.snap(s.page, 'se1-list-end');
        const a = await W.as('au');
        await W.go(a.page, 'au', sub, stage);
        out.au = await names(a.page);
        await R.snap(a.page, 'au-list-end');
        await a.close();
        return out;
    });
    await m.close();
    await s.close();
}

// ---------------------------------------------------------------------------------------------
const wiz = (app) => {
    const dir = path.join(REPO, 'apps', app.name, 'playwright', 'pages');
    return app.name === 'ojs' ? require(path.join(dir, 'SubmissionWizardPage.js')) : require(path.join(dir, 'SubmissionWizardPages.js'));
};
const COMMENT_BOX = 'commentsForTheEditors-commentsForTheEditors-control';
const currentStep = async (page) => flat(await page.locator('.pkpSteps__step__label--current').innerText().catch(() => ''), 80).replace(/^\d+\s*/, '');

async function typeRich(page, id, text) {
    const {waitForEditorReady} = require('../../../support/richtext.js');
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    if (text) await page.keyboard.type(text);
}

/** "Make a Submission" up to the first step. `as` is the "Submit As" choice when it is offered. */
async function begin(R, W, s, title, {as = null, name}) {
    const {page} = s;
    await page.goto(W.app.url(`/index.php/${W.path}/en/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich(page, 'startSubmission-title-control', title);
    const {data} = await R.snap(page, `${name}-start`);
    const radios = await page.getByRole('radio').evaluateAll((rs) => rs.map((r) => (r.closest('label') || r.parentElement).innerText.trim()));
    const section = page.getByRole('radio', {name: /^(Articles|Preprints)$/});
    if (await section.count()) await section.first().check();
    if (as && (await page.getByRole('radio', {name: as}).count())) await page.getByRole('radio', {name: as}).first().check();
    for (const label of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name: label});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: T});
    await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
    await idle(page);
    return {id: Number(new URL(page.url()).searchParams.get('id')), radios, asks: /Submit As/i.test(data.text.main || '')};
}

/** Every step to "Submit" and its question; `comments` goes into the comments box, wherever it stands. */
async function submitDraft(R, W, s, {comments, name, skipFile = false}) {
    const {page} = s, {app} = W, X = wiz(app);
    const out = {steps: []};
    const O = app.name === 'ojs' ? new X.SubmissionWizardPage(page, W.path) : null;
    for (let i = 0; i < 9; i++) {
        const step = await currentStep(page);
        out.steps.push(step);
        if (/(^|\s)Review$/.test(step)) break;
        if (await page.locator('#titleAbstract-abstract-control-en_ifr').isVisible().catch(() => false)) await typeRich(page, 'titleAbstract-abstract-control-en', 'An abstract.');
        if (step === 'Upload Files' && !skipFile) {
            if (O) await O.uploadFile();
            else if (app.name === 'omp') await X.uploadWizardFile(page, 'manuscript.txt');
            else await X.addGalleyFile(page, {label: 'PDF'});
        }
        if (await page.locator(`#${COMMENT_BOX}_ifr`).isVisible().catch(() => false)) {
            out.commentStep = step;
            out.commentLabel = flat(await page.locator('#commentsForTheEditors, form:has(#' + COMMENT_BOX + ')').last().innerText().catch(() => null), 300);
            if (comments) await typeRich(page, COMMENT_BOX, comments);
            await R.snap(page, `${name}-comments`);
        }
        if (app.name === 'ops' && (await page.getByRole('radio', {name: 'This preprint has not been published elsewhere.'}).isVisible().catch(() => false))) await X.setRelationStatus(page);
        if (app.name === 'omp' && step === 'For the Editors') {
            const series = page.getByRole('radio', {name: 'Main series', exact: true});
            if (await series.count()) await series.check();
        }
        await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click();
        await sleep(1200);
        await idle(page);
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    await R.snap(page, `${name}-review`);
    out.problems = flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 2000}).catch(() => ''), 500);
    const mark = s.mark();
    await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Submit', exact: true}).click();
    const dlg = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Submit', exact: true})}).last();
    await dlg.waitFor({timeout: 20_000});
    out.question = flat(await dlg.innerText(), 300);
    const answer = page.waitForResponse((r) => /\/submissions\/\d+\/submit/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await dlg.getByRole('button', {name: 'Submit', exact: true}).click();
    const r = await answer;
    out.status = r && r.status();
    await page.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 15_000}).catch(() => {});
    await idle(page);
    const {file, data, notices} = await R.snap(page, `${name}-submitted`);
    Object.assign(out, {file, notices, complete: /Submission complete/.test(data.text.main || ''), text: flat(data.text.main, 300), dialog: flat(data.text.dialog, 300), ...s.since(mark)});
    return out;
}

async function wizard(app) {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const R = recorder('wizard');
    const structure = isOMP ? {series: [{path: 'main', title: 'Main series'}]} : {sections: [isOPS ? {abbrev: 'PRE', title: 'Preprints'} : {abbrev: 'ART', title: 'Articles'}]};
    const W = await world(app, {extra: structure, each: (k) => (['se1', 'se3', 'se4'].includes(k) ? (isOMP ? {series: ['main']} : {sections: [isOPS ? 'PRE' : 'ART']}) : {})});
    const {people} = W;
    R.facts.context = W.path;
    const m = await W.as('mgr'), a = await W.as('au');
    const stage = isOPS ? 'production' : 'submission';
    await R.step('the section\'s editors', async () => {
        const {SectionsTab} = require(path.join(REPO, 'shared/playwright/pages/SectionsPages.js'));
        const tab = new SectionsTab(m.page, W.path, {tab: isOMP ? 'Series' : 'Sections', addLabel: isOMP ? 'Add Series' : 'Create Section', locale: 'en'});
        await tab.goto();
        const w = await tab.openEdit(isOMP ? 'Main series' : isOPS ? 'Preprints' : 'Articles');
        const boxes = await w.assignmentBoxes().evaluateAll((els) => els.map((e) => `${e.checked ? '[x]' : '[ ]'} ${(e.closest('label') || e.parentElement).innerText.trim()}`));
        for (const who of [people.ed.name, ...(isOPS ? [] : [people.fu.name])]) {
            const b = w.form().getByRole('checkbox', {name: new RegExp(`^Assign ${who} as `)});
            if (await b.count()) await b.first().check();
        }
        await R.snap(m.page, 'mgr-section-editors');
        const r = await w.saveAndClose();
        return {boxes, status: r.status()};
    });
    const readAll = async (id, name, keys) => {
        const sub = {submissionId: id}, out = {};
        for (const key of keys) {
            const p = key === 'mgr' ? m : key === 'au' ? a : await W.as(key);
            await W.go(p.page, key, sub, stage);
            const {file} = await R.snap(p.page, `${name}-${key}-list`);
            const g = await L.readGrid(p.page);
            out[key] = {file, heading: g.heading, rows: g.present ? g.rows.map((r) => r.cells) : g};
            if (g.present && g.rows.length) out[key].window = (await newest(R, p, `${name}-${key}-window`)).window;
            if (key === 'mgr') out.panel = await panelText(p.page);
            if (p !== m && p !== a) await p.close();
        }
        return out;
    };
    const everyone = ['mgr', 'ed', 'se1', 'se3', 'se4', 'fu', 'au'].filter(W.has);
    const SUBJECT = {ojs: 'Comments for the Editor', omp: 'Cover Note to Editor', ops: 'Comments for the Moderator'}[app.name];
    await R.step('the Author submits with comments', async () => {
        const b = await begin(R, W, a, 'With comments', {name: 'au-with'});
        const sent = await submitDraft(R, W, a, {comments: 'Please note the figures are provisional.', name: 'au-with'});
        const out = {...b, sent, lists: await readAll(b.id, 'with', ['mgr', 'se1', 'se3', 'au', ...(isOPS ? [] : ['fu'])])};
        out.mails = await W.mails(everyone, SUBJECT, {control: 'se1'});
        out.tasks = {};
        for (const k of ['au', 'se1', 'se3', 'se4', 'ed']) out.tasks[k] = await W.tasks(k);
        return out;
    });
    await R.step('the Author submits without', async () => {
        const b = await begin(R, W, a, 'Without comments', {name: 'au-without'});
        const sent = await submitDraft(R, W, a, {comments: null, name: 'au-without'});
        return {id: b.id, status: sent.status, complete: sent.complete, lists: await readAll(b.id, 'without', ['mgr', 'au'])};
    });
    await R.step('a manager submits as manager', async () => {
        const as = {ojs: /^Journal manager/i, omp: /^Press manager/i, ops: /^Preprint Server manager/i}[app.name];
        const b = await begin(R, W, m, 'By the manager', {as, name: 'mgr-own'});
        const sent = await submitDraft(R, W, m, {comments: 'The manager writes a note.', name: 'mgr-own'});
        return {...b, sent, lists: await readAll(b.id, 'by-manager', ['mgr', 'se1']), mgrMails: await W.mails(['mgr'], SUBJECT)};
    });
    await m.close();
    await a.close();
}

// ---------------------------------------------------------------------------------------------
async function recommend(app) {
    const R = recorder('recommend'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const people4 = ['ed', 'se1', ['se2', {recommendOnly: true}], ['se3', {}], ['se4', {}]];
    if (W.isOPS) {
        const sub = await W.seed('production', people4);
        await R.step('control: a Moderator who may only recommend', async () => {
            const s = await W.as('se2');
            await W.go(s.page, 'se2', sub, 'production');
            const {file, data} = await R.snap(s.page, 'se2-production');
            const buttons = (await s.page.locator('[role="dialog"] button:visible').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean);
            const out = {file, buttons, recommendWord: /recommend/i.test(data.text.dialog || ''), rows: await names(s.page)};
            await s.close();
            return out;
        });
        return;
    }
    const {DecisionPage} = require(path.join(REPO, 'lines/stable-3_5_0/apps/ojs/playwright/pages/ReviewStagePages.js'));
    for (const stage of W.isOMP ? ['internal', 'review'] : ['review']) {
        await R.step(`${stage}`, async () => {
            const sub = await W.seed(stage, people4, {reviewRounds: [stage === 'internal' ? {stage: 'internal', reviewers: []} : W.round({reviewers: []})]});
            const s = await W.as('se2');
            const decide = async (n) => {
                await W.go(s.page, 'se2', sub, stage);
                await R.snap(s.page, `${stage}-se2-before-${n}`);
                const buttons = (await s.page.locator('[role="dialog"] button:visible').allInnerTexts()).map((x) => flat(x, 60)).filter((x) => /recommend/i.test(x));
                const button = buttons.find((x) => /accept/i.test(x)) || buttons[0];
                if (!button) return {buttons};
                await s.page.getByRole('button', {name: button, exact: true}).first().click();
                await s.page.waitForURL(/decision\/record/, {timeout: T});
                await idle(s.page);
                const d = new DecisionPage(s.page);
                await d.awaitComposerLoaded();
                await sleep(800);
                const {file, data} = await R.snap(s.page, `${stage}-se2-decision-${n}`);
                const subject = await s.page.locator('input[id*="subject"], .composer__subject input').first().inputValue().catch(() => null);
                const mark = s.mark();
                await d.record();
                await idle(s.page);
                return {buttons, button, file, subject, text: flat(data.text.main, 700), ...s.since(mark)};
            };
            const out = {first: await decide(1)};
            await W.go(s.page, 'se2', sub, stage);
            out.se2 = {file: (await R.snap(s.page, `${stage}-se2-after`)).file, rows: await names(s.page), buttons: (await s.page.locator('[role="dialog"] button:visible').allInnerTexts()).map((x) => flat(x, 60)).filter((x) => /recommend/i.test(x))};
            for (const key of ['mgr', 'ed', 'se1', 'au']) {
                const p = await W.as(key);
                await W.go(p.page, key, sub, stage);
                const {file} = await R.snap(p.page, `${stage}-${key}-list`);
                const g = await L.readGrid(p.page);
                out[key] = {file, rows: g.present ? g.rows.map((r) => r.cells) : g, ...(g.present && g.rows.length ? {window: (await newest(R, p, `${stage}-${key}-window`)).window} : {})};
                await p.close();
            }
            const subject = out.mgr.window && out.mgr.window.title;
            out.subject = subject;
            if (subject) out.mails = await W.mails(['mgr', 'ed', 'se1', 'se2', 'se3', 'se4', 'au'], subject, {control: 'se1'});
            out.tasks = {};
            for (const k of ['ed', 'se1', 'se2', 'se3', 'se4']) out.tasks[k] = await W.tasks(k);
            if (out.se2.buttons.length) {
                out.second = await decide(2);
                const m = await W.as('mgr');
                await W.go(m.page, 'mgr', sub, stage);
                out.second.rows = await names(m.page);
                await R.snap(m.page, `${stage}-mgr-second`);
                await m.close();
            }
            await s.close();
            return out;
        });
    }
}

// ---------------------------------------------------------------------------------------------
/** Settings › Users & Roles: "Disable User" / "Enable User" on a person, "OK". */
async function setDisabled(R, W, s, key, disable, name) {
    const {UsersListPage} = require(path.join(REPO, 'shared/playwright/pages/UsersManagementPages.js'));
    const p = W.people[key];
    const list = new UsersListPage(s.page, W.path);
    await s.page.goto(W.app.url(`/index.php/${W.path}/en/management/settings/access`));
    await list.table.locator('tbody tr').first().waitFor({timeout: T});
    await list.search(p.username);
    await sleep(800);
    await idle(s.page);
    const r = list.table.locator('tbody tr').filter({hasText: p.name}).first();
    await r.locator('button').last().click();
    await sleep(500);
    const menu = (await s.page.getByRole('menuitem').allInnerTexts()).map((x) => x.trim());
    const item = menu.find((x) => (disable ? /disable/i : /enable/i).test(x) && (disable || !/disable/i.test(x)));
    await s.page.getByRole('menuitem', {name: item, exact: true}).click();
    const form = s.page.locator('#userDisableForm');
    await form.waitFor({timeout: T});
    await idle(s.page);
    await sleep(1000);
    await R.snap(s.page, `${name}-window`);
    await form.getByRole('button', {name: 'OK', exact: true}).click();
    await sleep(1800);
    await idle(s.page);
    const {file, notices} = await R.snap(s.page, `${name}-ok`);
    return {menu, item, file, notices, stored: sql(W.app, `SELECT disabled FROM users WHERE username = '${p.username}'`).trim()};
}

async function disabled(app) {
    const R = recorder('disabled'), W = await world(app), {people, stage, x} = W;
    R.facts.context = W.path;
    R.facts.disabledPerson = x;
    const third = W.isOPS ? 'ed' : 'se2';
    const sub = await W.seed(stage, ['ed', 'se1', 'se2', 'ce'], {
        tasks: [
            W.TK('Three of us', 'mgr', ['mgr', 'se1', x]),
            W.TK('Own of the disabled', x, [x, 'se1', 'au']),
            W.TK('Alone with the disabled', 'se1', ['se1', x]),
            W.TK('Never edited', 'se1', ['se1', x, 'au']),
        ],
    });
    R.facts.submission = sub.submissionId;
    const m = await W.as('mgr'), s = await W.as('se1');
    await R.step('a reply by the person', async () => {
        const c = await W.as(x);
        await W.go(c.page, x, sub, stage);
        await reply(c, 'Three of us', 'A reply before the account is disabled.');
        const tasks = await W.tasks(x);
        await W.go(m.page, 'mgr', sub, stage);
        const add = await offered(R, m, 'mgr-add-before');
        const panel = await panelText(m.page);
        await c.close();
        return {tasks, add, panel};
    });
    await R.step('disable', () => setDisabled(R, W, m, x, true, 'mgr-disable'));
    await R.step('read by mgr', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const out = {file: (await R.snap(m.page, 'mgr-list-disabled')).file, rows: (await L.readGrid(m.page)).rows.map((r) => r.cells), panel: await panelText(m.page)};
        out.three = await win(R, m, 'Three of us', 'mgr-three-disabled');
        out.own = await win(R, m, 'Own of the disabled', 'mgr-own-disabled');
        out.add = await offered(R, m, 'mgr-add-disabled');
        return out;
    });
    await R.step('read by se1', async () => {
        await W.go(s.page, 'se1', sub, stage);
        const out = {rows: await names(s.page), own: await win(R, s, 'Own of the disabled', 'se1-own-disabled'), add: await offered(R, s, 'se1-add-disabled')};
        const w = await edit(R, s, 'Own of the disabled', 'se1-edit-disabled');
        out.update = {boxes: w.boxes, subject: w.subject, message: w.message};
        await leaveForm(s);
        return out;
    });
    await R.step('replies', async () => {
        await W.go(s.page, 'se1', sub, stage);
        const m1 = s.mark();
        const r1 = await reply(s, 'Three of us', 'A reply while the account is disabled.');
        const r2 = await reply(s, 'Never edited', 'A reply while the account is disabled, too.');
        return {r1, r2, ...s.since(m1), three: await W.mails(['mgr', x, 'se1'], 'Re: Three of us', {control: 'mgr'}), never: await W.mails(['au', x], 'Re: Never edited', {control: 'au'})};
    });
    await R.step('"Notify" on the disabled person', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const panel = panelOf(app, m.page, W.path);
        if (!(await panel.row(people[x].name).count())) return {inPanel: false, panel: await panelText(m.page)};
        const n0 = (await L.readGrid(m.page)).rows.length;
        const nw = await panel.openNotify(people[x].name);
        await nw.typeMessage('A message to a disabled account.');
        const mark = m.mark();
        const r = await nw.pressNotify();
        await sleep(1500);
        const {file, notices, data} = await R.snap(m.page, 'mgr-notify-disabled');
        await W.go(m.page, 'mgr', sub, stage);
        return {inPanel: true, status: r.status(), file, notices, top: flat(data.text.dialog, 300), ...m.since(mark), before: n0, after: (await L.readGrid(m.page)).rows.length};
    });
    await R.step('se1 edits the disabled person\'s own', async () => {
        await W.go(s.page, 'se1', sub, stage);
        await edit(R, s, 'Own of the disabled', 'se1-edit-own');
        await setSubject(s.page, 'Own of the disabled, renamed');
        const save = await ok(R, s, 'se1-edit-own-ok');
        await W.go(s.page, 'se1', sub, stage);
        return {save, row: await row(s.page, 'Own of the disabled, renamed'), window: await win(R, s, 'Own of the disabled, renamed', 'se1-own-after')};
    });
    await R.step('se1 edits a discussion with the disabled person alone', async () => {
        await W.go(s.page, 'se1', sub, stage);
        const w = await edit(R, s, 'Alone with the disabled', 'se1-edit-alone');
        await setSubject(s.page, 'Alone, renamed');
        const refused = await ok(R, s, 'se1-edit-alone-refused');
        return {boxes: w.boxes, refused};
    });
    await R.step('mgr edits Three of us', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const w = await edit(R, m, 'Three of us', 'mgr-edit-three');
        await setSubject(m.page, 'Three of us, renamed');
        const save = await ok(R, m, 'mgr-edit-three-ok');
        await W.go(m.page, 'mgr', sub, stage);
        return {boxes: w.boxes, save, window: await win(R, m, 'Three of us, renamed', 'mgr-three-after')};
    });
    await R.step('enable', () => setDisabled(R, W, m, x, false, 'mgr-enable'));
    await R.step('enabled again', async () => {
        const out = {tasks: await W.tasks(x)};
        const c = await W.as(x);
        await W.go(c.page, x, sub, stage);
        out.list = await names(c.page);
        await R.snap(c.page, 'enabled-list');
        await c.close();
        await W.go(s.page, 'se1', sub, stage);
        out.add = await offered(R, s, 'se1-add-enabled');
        await reply(s, 'Never edited', 'A reply after the account is enabled.');
        out.never = await W.mails([x, 'au'], 'Re: Never edited', {control: x});
        return out;
    });
    // A recommendation while one of the deciding editors is disabled.
    if (!W.isOPS) {
        await R.step('a recommendation with a disabled deciding editor', async () => {
            const r = await W.seed('review', ['ed', 'se1', ['se2', {recommendOnly: true}], 'se4'], {reviewRounds: [W.round({reviewers: []})]});
            await setDisabled(R, W, m, 'se4', true, 'mgr-disable-decider');
            const {DecisionPage} = require(path.join(REPO, 'lines/stable-3_5_0/apps/ojs/playwright/pages/ReviewStagePages.js'));
            const c = await W.as('se2');
            await W.go(c.page, 'se2', r, 'review');
            await c.page.getByRole('button', {name: /^Recommend Accept/}).first().click();
            await c.page.waitForURL(/decision\/record/, {timeout: T});
            await idle(c.page);
            const d = new DecisionPage(c.page);
            await d.awaitComposerLoaded();
            await sleep(800);
            const composer = await R.snap(c.page, 'se2-recommend-disabled-decider');
            const mark = c.mark();
            await d.record();
            const out = {composer: flat(composer.data.text.main, 500), ...c.since(mark)};
            await c.close();
            await W.go(m.page, 'mgr', r, 'review');
            const last = await newest(R, m, 'mgr-recommend-disabled-decider');
            out.row = last.cells;
            out.participants = last.window && last.window.participants;
            if (last.subject) out.mails = await W.mails(['ed', 'se1', 'se4'], last.window.title, {control: 'se1'});
            return out;
        });
    }
    await m.close();
    await s.close();
}

// ---------------------------------------------------------------------------------------------
async function draft(app) {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const R = recorder('draft'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const m = await W.as('mgr'), a = await W.as('au');
    const stage = isOPS ? 'production' : 'submission';
    const role = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name];
    for (const how of (process.env.LEGS || 'control,disabled,quiet').split(',')) {
        await R.step(how, async () => {
            const who = {control: 'se1', disabled: 'se2', quiet: 'se3'}[how];
            const out = await begin(R, W, a, `Draft ${how}`, {name: `au-${how}`});
            const wizardUrl = a.page.url();
            await m.page.goto(app.url(`/index.php/${W.path}/en/dashboard/editorial?workflowSubmissionId=${out.id}`));
            await idle(m.page);
            await sleep(2000);
            const {file, data} = await R.snap(m.page, `mgr-draft-${how}`);
            out.managerSees = {file, text: flat(data.text.dialog, 500)};
            const panel = panelOf(app, m.page, W.path);
            out.assignButton = await panel.assignButton().count();
            if (out.assignButton) {
                const aw = await panel.openAssign();
                await aw.chooseRole(role);
                await aw.search('');
                await aw.choosePerson(people[who].name);
                await aw.ok();
                out.assigned = 'on screen';
            }
            await sleep(800);
            await m.page.goto(app.url(`/index.php/${W.path}/en/dashboard/editorial?workflowSubmissionId=${out.id}`));
            await idle(m.page);
            await sleep(1500);
            await R.snap(m.page, `mgr-draft-${how}-assigned`);
            out.panel = await panelText(m.page);
            if (!out.assignButton) return out;
            if (how !== 'control') out.disable = await setDisabled(R, W, m, who, true, 'mgr-disable-draft-editor');
            await a.page.goto(wizardUrl);
            await a.page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
            await idle(a.page);
            out.sent = await submitDraft(R, W, a, {comments: how === 'quiet' ? null : 'A note to the editors.', name: `au-${how}`});
            if (!out.sent.complete) {
                await a.page.screenshot({path: outFile(`draft-${how}-after-submit.png`)}).catch(() => {});
                const k = a.mark();
                const again = a.page.locator('.submissionWizard__footer').getByRole('button', {name: 'Submit', exact: true});
                out.submitOffered = (await again.count()) > 0 && (await again.isEnabled());
                await a.page.goto(wizardUrl);
                await idle(a.page);
                await sleep(1500);
                const {data: re} = await R.snap(a.page, `au-${how}-wizard-again`);
                out.wizardAgain = {url: a.page.url().replace(/^.*index\.php/, ''), text: flat(re.text.main, 300), ...a.since(k)};
            }
            await a.page.goto(app.url(`/index.php/${W.path}/en/dashboard/mySubmissions`));
            await idle(a.page);
            out.auDashboard = flat((await R.snap(a.page, `au-${how}-dashboard`)).data.text.main, 500);
            await W.go(m.page, 'mgr', {submissionId: out.id}, stage);
            const g = await L.readGrid(m.page);
            await R.snap(m.page, `mgr-after-${how}`);
            out.rows = g.present ? g.rows.map((r) => r.cells) : g;
            if (g.present && g.rows.length) {
                out.window = (await newest(R, m, `mgr-window-${how}`)).window;
                const subject = {ojs: 'Comments for the Editor', omp: 'Cover Note to Editor', ops: 'Comments for the Moderator'}[app.name];
                out.mails = await W.mails([who, 'au'], subject);
            }
            return out;
        });
    }
    await m.close();
    await a.close();
}

// ---------------------------------------------------------------------------------------------
async function leave(app) {
    const R = recorder('leave'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const stage = W.isOPS ? 'production' : 'review';
    const group = ['mgr', 'se1', 'se2', 'fu', 'au', 'ed'];
    const sub = await W.seed(stage, ['ed', 'se1', 'se2', 'fu'], {
        ...(W.isOPS ? {} : {reviewRounds: [W.round({reviewers: [{username: people.rv.username, status: 'accepted'}, {username: people.rw.username, status: 'invited'}]})]}),
        tasks: [
            W.TK('The group', 'mgr', group),
            W.TK('Kept as it was', 'mgr', group),
            W.TK('Two editors', 'se1', ['se1', 'se2']),
            ...(W.isOPS ? [] : [W.TK('With the accepted reviewer', 'se1', ['se1', 'rv']), W.TK('With the invited reviewer', 'se1', ['se1', 'rw']), W.TK('Invited reviewer and editors', 'se1', ['se1', 'ed', 'rw'])]),
        ],
    });
    R.facts.submission = sub.submissionId;
    const m = await W.as('mgr'), s = await W.as('se1');
    await R.step('before', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const out = {panel: await panelText(m.page), group: (await win(R, m, 'The group', 'mgr-group-before')).participants, add: await offered(R, m, 'mgr-add-before')};
        await W.go(s.page, 'se1', sub, stage);
        await edit(R, s, 'Two editors', 'se1-two-before');
        await setSubject(s.page, 'Two editors, renamed');
        out.renamedBefore = await ok(R, s, 'se1-two-before-ok');
        return out;
    });
    await R.step('removed on the panel', async () => {
        const out = {};
        for (const key of ['se2', 'fu', 'au', 'ed'].filter(W.has)) {
            await W.go(m.page, 'mgr', sub, stage);
            const panel = panelOf(app, m.page, W.path);
            const d = await panel.openRemove(people[key].name);
            const {data} = await R.snap(m.page, `mgr-remove-${key}`);
            await d.ok();
            await sleep(1000);
            out[key] = {asks: flat(data.text.dialog, 200), notices: (await R.snap(m.page, `mgr-removed-${key}`)).notices};
        }
        await W.go(m.page, 'mgr', sub, stage);
        out.panel = await panelText(m.page);
        return out;
    });
    if (!W.isOPS) {
        await R.step('reviewers taken off', async () => {
            const out = {};
            for (const [key, item] of [['rv', 'Cancel Reviewer'], ['rw', 'Unassign Reviewer']]) {
                await W.go(m.page, 'mgr', sub, stage);
                const r = m.page.getByRole('table', {name: 'Reviewers'}).getByRole('row').filter({hasText: people[key].name});
                await r.getByRole('button', {name: 'More Actions'}).click();
                await sleep(500);
                const menu = (await m.page.getByRole('menuitem').allInnerTexts()).map((x) => x.trim());
                await m.page.getByRole('menuitem', {name: item, exact: true}).click();
                const f = m.page.locator('form#unassignReviewerForm, form#cancelReviewForm').last();
                await f.waitFor({timeout: T});
                await idle(m.page);
                await sleep(1500);
                await R.snap(m.page, `mgr-${key}-window`);
                await f.locator('button[type="submit"], button.submitFormButton').last().click();
                await f.waitFor({state: 'hidden', timeout: T}).catch(() => {});
                await idle(m.page);
                await W.go(m.page, 'mgr', sub, stage);
                await R.snap(m.page, `mgr-${key}-after`);
                out[key] = {menu, table: flat(await m.page.getByRole('table', {name: 'Reviewers'}).innerText(), 400)};
            }
            return out;
        });
    }
    await R.step('the discussions afterwards', async () => {
        const out = {};
        await W.go(m.page, 'mgr', sub, stage);
        out.rows = (await L.readGrid(m.page)).rows.map((r) => r.cells);
        for (const subject of ['The group', 'Two editors, renamed', ...(W.isOPS ? [] : ['With the accepted reviewer', 'With the invited reviewer'])]) {
            await W.go(m.page, 'mgr', sub, stage);
            const u = await edit(R, m, subject, `mgr-update-${subject.replace(/\W+/g, '-')}`);
            out[subject] = {boxes: u.boxes};
            await leaveForm(m);
        }
        out.add = await offered(R, m, 'mgr-add-after');
        return out;
    });
    await R.step('se1 edits with the other one gone (A20)', async () => {
        await W.go(s.page, 'se1', sub, stage);
        const w = await edit(R, s, 'Two editors, renamed', 'se1-two-after');
        await setSubject(s.page, 'Two editors, again');
        return {boxes: w.boxes, refused: await ok(R, s, 'se1-two-after-refused')};
    });
    if (!W.isOPS) {
        await R.step('se1 edits the reviewers\' discussions', async () => {
            const out = {};
            for (const subject of ['With the accepted reviewer', 'With the invited reviewer', 'Invited reviewer and editors']) {
                await W.go(s.page, 'se1', sub, stage);
                const w = await edit(R, s, subject, `se1-edit-${subject.replace(/\W+/g, '-')}`);
                await setSubject(s.page, `${subject}, renamed`);
                const save = await ok(R, s, `se1-ok-${subject.replace(/\W+/g, '-')}`);
                await W.go(m.page, 'mgr', sub, stage);
                const now = (await names(m.page)).find((x) => x.includes(subject));
                out[subject] = {boxes: w.boxes, save, now, participants: (await win(R, m, subject, `mgr-saved-${subject.replace(/\W+/g, '-')}`)).participants};
            }
            return out;
        });
    }
    await R.step('mgr saves the group', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const w = await edit(R, m, 'The group', 'mgr-group-edit');
        const save = await ok(R, m, 'mgr-group-ok');
        await W.go(m.page, 'mgr', sub, stage);
        return {boxes: w.boxes, save, group: (await win(R, m, 'The group', 'mgr-group-saved')).participants, kept: (await win(R, m, 'Kept as it was', 'mgr-group-kept')).participants};
    });
    await R.step('assigned again', async () => {
        await W.go(m.page, 'mgr', sub, stage);
        const aw = await panelOf(app, m.page, W.path).openAssign();
        await aw.chooseRole({ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name]);
        await aw.search('');
        await aw.choosePerson(people.se2.name);
        await aw.ok();
        const c = await W.as('se2');
        await W.go(c.page, 'se2', sub, stage);
        const out = {rows: await names(c.page)};
        await R.snap(c.page, 'se2-assigned-again');
        await c.close();
        return out;
    });
    await m.close();
    await s.close();
}

// ---------------------------------------------------------------------------------------------
const CAST = {submission: ['mgr', 'ed', 'se1', 'ge', 'fu', 'au'], review: ['mgr', 'ed', 'se1', 'ge', 'fu', 'au', 'rv'], copyediting: ['mgr', 'pe', 'se1', 'ge', 'ce', 'au'], production: ['mgr', 'admin', 'ed', 'pe', 'se1', 'ge', 'le', 'pr', 'au']};
const stagesOf = (W) => (W.isOPS ? ['production'] : ['submission', 'review', 'copyediting', 'production']);

/** Every cast member's strip per discussion and, on their own open one, the window's time line. */
async function readEdits(R, W, subs, at, when, only = null) {
    for (const key of [...new Set(stagesOf(W).flatMap((x) => CAST[x]))].filter((k) => W.has(k) && (!only || only.includes(k)))) {
        await R.step(`${when} ${key}`, async () => {
            const s = await W.as(key), out = {};
            for (const stage of stagesOf(W).filter((x) => CAST[x].includes(key))) {
                await W.go(s.page, key, subs[stage], stage);
                const {file} = await R.snap(s.page, `${when}-${stage}-${key}-list`);
                const g = await L.readGrid(s.page);
                if (!g.present) { out[stage] = {file, list: false}; continue; }
                const strips = {};
                for (const r of g.rows) {
                    const subject = r.cells[0].replace(/^Settings\s*/, '').trim();
                    const {actions} = await L.rowActions(s.page, subject);
                    strips[subject] = {closed: r.closedBox.checked, actions};
                }
                out[stage] = {file, minute: Math.round((Date.now() - at) / 6000) / 10, strips};
                for (const subject of [`Open of ${key}`, ...(key === 'mgr' ? [] : ['Everyone, open'])]) {
                    if (!strips[subject]) continue;
                    await W.go(s.page, key, subs[stage], stage);
                    const w = await win(R, s, subject, `${when}-${stage}-${key}-window`);
                    out[stage][`window ${subject}`] = {edit: w.edit};
                    if (strips[subject].actions.includes('Edit')) {
                        const u = await edit(R, s, subject, `${when}-${stage}-${key}-update`);
                        out[stage][`window ${subject}`].timeLine = u.timeLine;
                        await leaveForm(s);
                    }
                }
            }
            await s.close();
            return out;
        });
    }
}
async function clockA(app) {
    const R = recorder('clockA'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const subs = {};
    for (const stage of stagesOf(W)) {
        const own = CAST[stage].filter((k) => W.has(k) && !['mgr', 'admin'].includes(k));
        // A blind reviewer shares a discussion with editors alone.
        const tasks = own.flatMap((k) => ['Open', 'Shut'].map((x) => W.TK(`${x} of ${k}`, k, [k, 'se2'])));
        const all = [...own.filter((k) => k !== 'rv'), 'mgr'];
        tasks.push(W.TK('Everyone, open', 'mgr', all), W.TK('Everyone, shut', 'mgr', all));
        const r = await W.seed(stage, [...own.filter((k) => !['au', 'rv'].includes(k)), 'se2'], {tasks, ...(stage === 'review' ? {reviewRounds: [W.round({reviewers: [{username: people.rv.username, status: 'accepted'}]})]} : {})});
        subs[stage] = {submissionId: r.submissionId, reviewRounds: r.reviewRounds};
    }
    const at = Date.now();
    const m = await W.as('mgr');
    for (const stage of stagesOf(W)) {
        await R.step(`closed ${stage}`, async () => {
            await W.go(m.page, 'mgr', subs[stage], stage);
            const shut = (await L.readGrid(m.page)).rows.map((r) => r.cells[0].replace(/^Settings\s*/, '').trim()).filter((x) => /shut/i.test(x));
            for (const subject of shut) await L.pressClosedBox(m.page, subject);
            return shut.length;
        });
    }
    await m.close();
    fs.writeFileSync(outFile('clock-state.json'), JSON.stringify({at, subs, t: W.t, path: W.path, people}, null, 1));
    await readEdits(R, W, subs, at, 'early');
}
/** KEYS=pe,le: the early read of people an interrupted clockA missed. */
async function clockC(app) {
    const st = JSON.parse(fs.readFileSync(outFile('clock-state.json'), 'utf8'));
    await readEdits(recorder('clockC'), bag(app, st), st.subs, st.at, 'early', (process.env.KEYS || '').split(','));
}
async function clockB(app) {
    const st = JSON.parse(fs.readFileSync(outFile('clock-state.json'), 'utf8'));
    const R = recorder('clockB'), W = bag(app, st);
    while (Date.now() - st.at < 62 * 60_000) await sleep(10_000);
    await readEdits(R, W, st.subs, st.at, 'late');
}

// ---------------------------------------------------------------------------------------------
const RUN = {edit: editPart, pickfile, box, notify, wizard, recommend, disabled, draft, leave, clockA, clockB, clockC};
forEachApp(async (app) => {
    if (app.line !== 'stable-3_5_0') throw new Error('check.js drives stable-3_5_0: put PKP_E2E_LINE=stable-3_5_0 in front');
    for (const part of PARTS) {
        if (!RUN[part]) throw new Error(`check.js: no part "${part}" (${Object.keys(RUN).join(', ')})`);
        console.log(`== ${app.name} ${part} ${new Date().toISOString()}`);
        await RUN[part](app);
    }
});
