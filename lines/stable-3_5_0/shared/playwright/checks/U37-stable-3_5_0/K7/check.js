// U37 on stable-3_5_0, chunk K7: side effects and the notification boxes (Side effects "Emails", "Tasks rows",
// "Who is not told", "The stage's notice box", "The submission's logs"; Settings, the "Discussion added." and
// "Discussion activity." boxes; the pointers to the Notifications center and the activity log; td35-td39).
// OJS, OMP, OPS.
//
// Re-run, from the repo root, per app (the 3.5 probe servers up, harness.md "The stable lines"):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U37-stable-3_5_0 PROBE_AGENT=ccK7 PROBE_RUN=s1 PART=mail,writers,rows,boxes,links,notice,review,names,log \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K7/check.js
//
// Run everything twice (PROBE_RUN=s1, then s2). No part reads another's files; each seeds a scratch context of its
// own (tag u37sk7). Helpers: ../W1/lib.js and the version's NotificationsPages.js and StageParticipantsPages.js.
// No assertions: each screen is saved with screen() as <part>-<nn>-<name>-<run>-<app>.json, what the part read is
// in <part>-facts-<run>-<app>.json, and a step that throws is listed under `errors`. An email is read whole
// (From, To, text, links, attachments); "no email" is read as the count of everything a mailbox holds, after a
// later discussion's email to the same person has arrived.
//
// Parts:
//   mail     one discussion with a file and three recipients through its life: replies by two people, an edit that
//            adds one and takes one off, close, reopen, leave, a reply deleted, the discussion deleted; after each,
//            every person's mailbox and Tasks panel (td35, td36).
//   writers  one writer per permission level, own box ticked, and one whose own box is not: who is told of the
//            discussion and of a reply (td35).
//   rows     the Tasks row of a long subject and message, of punctuation and two paragraphs, of a reply deleted
//            and of one left with "Cancel" (td36).
//   boxes    Profile › Notifications as every level sees it; each of the four boxes changed on screen by one
//            person each, then a discussion and a reply; an account disabled (td37); the tab left unsaved.
//   links    the email's two links: the submission's as each recipient, the unsubscribe page, what it does to the
//            boxes, and the link of an email whose Tasks row is gone (524-526).
//   notice   the notice box per level, on Copyediting reached with and without review and on Production, over the
//            first and second discussion, their deletion, a cancelled one, an Author's, "Notify", and a
//            discussion on an earlier stage (td38).
//   review   OJS, OMP: the footer in a reviewer's copy, per review type and per state of the review (td35).
//   names    the footer with several contributors, and with an author who has no family name (td35).
//   log      the Activity Log after each act: files uploaded, picked, in a reply, in a discussion then cancelled
//            or deleted; an edit, a close, a leave (td39, 530-531).
const path = require('path');
const {forEachApp, launch, signIn, screen, record, idle, tag} = require('../../../probe');
const L = require('../W1/lib.js');

const PARTS = (process.env.PART || 'mail,writers,rows,boxes,links,notice,review,names,log').split(',');
const {sleep, flat} = L;
const T = 45_000;
const REPO = path.join(__dirname, '..', '..', '..', '..', '..', '..', '..');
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
                console.log(`[${part}] ${name}: ${JSON.stringify(out === undefined ? 'done' : out).slice(0, 1500)}`);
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
    const s = {...b, dialogs: []};
    b.page.on('dialog', (d) => {
        s.dialogs.push({type: d.type(), message: d.message()});
        d.accept().catch(() => {});
    });
    if (username) await signIn(b.page, username, {contextPath: ctxPath});
    return s;
}

const DEFS = (app) => ({
    // Seeded in this order, so the Editor's account is the oldest and their box the first.
    ...(app.name === 'ops' ? {ed: ['Edna', 'Assignedmanager', ['manager']]} : {ed: ['Edna', 'Editor', ['editor']]}),
    mgr: ['Mona', 'Manager', ['manager']],
    se1: ['Sena', 'Sectioned', ['sectionEditor']],
    se2: ['Sven', 'Second', ['sectionEditor']],
    se3: ['Stella', 'Recommends', ['sectionEditor']],
    au: ['Aura', 'Authorson', ['author']],
    ...(app.name === 'ops' ? {} : {pe: ['Petra', 'Production', ['productionEditor']], ce: ['Cora', 'Copyeditor', ['copyeditor']], le: ['Lea', 'Layout', ['layoutEditor']]}),
    ...(app.name === 'ojs' ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}),
});
const ROLE = {ed: 'editor', se1: 'sectionEditor', se2: 'sectionEditor', se3: 'sectionEditor', pe: 'productionEditor', ce: 'copyeditor', le: 'layoutEditor', ge: 'guestEditor'};

/** A scratch context, its people and the helpers around them. `more` adds people, `extra` goes into the context scenario. */
async function world(app, {more = {}, extra = {}} = {}) {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const t = tag('u37sk7');
    const people = {}, users = [], role = {...ROLE};
    for (const [key, [givenName, familyName, roles]] of Object.entries({...DEFS(app), ...more})) {
        const username = `${key}${t}`;
        people[key] = {username, name: `${givenName} ${familyName || ''}`.trim(), mail: `${username}@mail.test`};
        users.push({username, givenName, ...(familyName ? {familyName} : {}), roles});
        if (!role[key] && roles[0]) role[key] = roles[0];
    }
    const ctx = await app.api.createContext({tag: t, context: {name: `Context ${t}`}, users, ...extra});
    people.admin = {username: 'admin', name: 'admin admin'};
    const has = (k) => !!people[k];
    const DEC = {review: [isOMP ? 'skipInternalReview' : 'sendExternalReview'], copyediting: L.TO_COPYEDITING, accepted: [isOMP ? 'skipInternalReview' : 'sendExternalReview', 'accept'], production: L.TO_PRODUCTION};
    const open = {};
    let n = 0;
    const W = {
        app, isOPS, isOMP, has, t, path: ctx.path, people,
        stage: isOPS ? 'production' : 'copyediting', x: isOPS ? 'se3' : 'ce',
        round: (o) => (isOMP ? {stage: 'external', ...o} : o),
        /** A submission of the Author's at `stage`, `list` assigned (`[key, {recommendOnly}]` for more). */
        seed(stage, list, body = {}) {
            n += 1;
            const participants = list.map((k) => (Array.isArray(k) ? k : [k, {}])).filter(([k]) => has(k))
                .map(([k, o]) => ({username: people[k].username, role: k === 'ed' && isOPS ? 'manager' : role[k], ...o}));
            return app.api.createSubmission({tag: `${t}n${n}`, context: ctx.path, submitter: people.au.username, title: `Submission ${t}n${n}`, participants, ...(isOPS ? {} : {decisions: DEC[stage]}), ...body});
        },
        TK: (title, creator, list, o = {}) => ({title, creator: people[creator].username, participants: list.filter(has).map((k) => people[k].username), ...o}),
        /** One browser per person, kept for the part. */
        async as(key) {
            if (!open[key]) open[key] = await person(app, people[key].username, ctx.path);
            return open[key];
        },
        async drop(key) {
            if (open[key]) await open[key].close();
            delete open[key];
        },
        async end() {
            for (const k of Object.keys(open)) await W.drop(k);
        },
        /** Open a stage as `key`: the Author through My Submissions, a reviewer through the review form. */
        async go(key, sub, stage = W.stage) {
            const s = await W.as(key);
            if (key.startsWith('rv')) {
                await L.reviewerStep3(s.page, app, ctx.path, sub.submissionId);
                return s;
            }
            const author = key.startsWith('au');
            const menu = isOPS ? (author ? 'publication_discussions' : 'workflow_5')
                : stage === 'review' ? `workflow_3_${sub.reviewRounds.find((r) => r.stageId === 3).id}` : L.MENU_KEY[stage];
            await L.openStage(s.page, app, ctx.path, sub.submissionId, menu, {view: author ? 'mySubmissions' : 'editorial'});
            return s;
        },
        /** Everything in a person's mailbox about this drive, oldest first: subjects only. */
        async inbox(key) {
            const r = await app.mail._search({to: people[key].mail});
            return (r.messages || []).map((m) => m.Subject).reverse();
        },
        inboxes: async (keys) => Object.fromEntries(await Promise.all(keys.filter((k) => has(k) && people[k].mail).map(async (k) => [k, await W.inbox(k)]))),
        /** Every email with exactly `subject`, whole, per person. `control`'s must be there first. */
        async mails(keys, subject, {control = null, tries = 12} = {}) {
            const read = async (k) => ((await app.mail._search({to: people[k].mail})).messages || []).filter((m) => m.Subject === subject).reverse();
            for (let i = 0; control && i < tries && !(await read(control)).length; i++) await sleep(1000);
            await sleep(1200);
            const out = {};
            for (const k of keys.filter((x) => has(x) && people[x].mail)) {
                const list = await read(k);
                out[k] = list.length ? await Promise.all(list.map((m) => whole(app, m.ID))) : 0;
            }
            return out;
        },
        /** The person's Tasks panel, row by row. */
        async tasks(key, name = null, R = null) {
            const s = await W.as(key);
            const view = key.startsWith('rv') ? 'reviewAssignments' : key.startsWith('au') ? 'mySubmissions' : 'editorial';
            const {TasksPanel} = require('../../../pages/NotificationsPages.js');
            await s.page.goto(app.url(`/index.php/${ctx.path}/en/dashboard/${view}`));
            await idle(s.page);
            const panel = new TasksPanel(s.page);
            await panel.open();
            await sleep(500);
            const file = R ? (await R.snap(s.page, name)).file : undefined;
            const rows = await panel.rowTexts();
            await panel.close().catch(() => {});
            // Only the rows of discussions; `other` counts the rest.
            const mine = rows.filter((r) => /started a discussion|replied to/.test(r));
            return {...(file ? {file} : {}), rows: mine, other: rows.length - mine.length};
        },
        async allTasks(keys, name, R) {
            const out = {};
            for (const k of keys.filter(has)) out[k] = await W.tasks(k, `${name}-tasks-${k}`, R);
            return out;
        },
    };
    return W;
}

/** One email whole: sender, text, links by their words, attachments, the unsubscribe headers. */
async function whole(app, id) {
    const m = await app.mail.fullMessage(id);
    const links = [];
    const re = /<a\b[^>]*href=(["'])([^"']+)\1[^>]*>([\s\S]*?)<\/a>/gi;
    let x;
    while ((x = re.exec(m.HTML || ''))) links.push({text: x[3].replace(/<[^>]+>/g, '').trim(), href: x[2].replace(/&amp;/g, '&')});
    const words = (m.HTML || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|div|li)>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    return {
        from: m.From ? `${m.From.Name} <${m.From.Address}>` : null,
        to: (m.To || []).map((a) => a.Address), cc: (m.Cc || []).length, bcc: (m.Bcc || []).length,
        subject: m.Subject, words: words.slice(0, 1500), links, attachments: (m.Attachments || []).map((a) => a.FileName),
    };
}

const formOpen = async (page) => (await page.locator('form#queryForm:visible').count()) > 0;
const names = async (page) => ((await L.readGrid(page)).rows || []).map((r) => r.cells.join(' | '));

/** "Add discussion": the people ticked (`own` says what the writer's own box is set to), "OK". */
async function add(W, R, key, sub, {stage = W.stage, to, own = true, subject, message, files = [], name}) {
    const s = await W.go(key, sub, stage);
    const form = await L.openAdd(s.page);
    const atOpen = await L.boxes(s.page, form);
    const missing = [];
    for (const k of to.filter(W.has)) if (!(await L.tick(s.page, W.people[k].name))) missing.push(k);
    const ownBox = own === null ? null : await L.tick(s.page, W.people[key].name, own);
    await form.locator('input[name="subject"]').fill(subject);
    const lines = Array.isArray(message) ? message : [message];
    for (let i = 0; i < lines.length; i++) {
        if (i) await s.page.keyboard.press('Enter');
        await L.typeMessage(s.page, form, lines[i]);
    }
    for (const f of files) await L.uploadInForm(s.page, form, f);
    const boxes = await L.boxes(s.page, form);
    const {file} = await R.snap(s.page, `${name}-filled`);
    const r = await L.pressOk(s.page, form);
    const after = await R.snap(s.page, `${name}-ok`);
    return {file, atOpen, boxes, missing, ownBox, status: r.status, open: r.formStillOpen, notices: after.notices};
}

/** The discussion opened, "Add Message", a text and perhaps a file, "OK". */
async function reply(W, R, key, sub, subject, text, {stage = W.stage, file = null, name} = {}) {
    const s = await W.go(key, sub, stage);
    const dlg = await L.openDiscussion(s.page, subject);
    if (!dlg) return {listed: false, list: await names(s.page)};
    const form = await L.openReply(s.page, dlg);
    await L.typeMessage(s.page, form, text);
    if (file) await L.uploadInForm(s.page, form, file);
    const r = await L.pressReplyOk(s.page, form);
    const after = await R.snap(s.page, name || `${key}-replied`);
    return {file: after.file, status: r.status, open: r.formStillOpen, notices: after.notices};
}

/** A question answered: what it said. */
async function answer(page, button) {
    await sleep(900);
    const c = await L.readConfirm(page);
    if (!c) return null;
    await c.dlg.getByRole('button', {name: button, exact: true}).click();
    await sleep(1800);
    await idle(page);
    return c.text;
}

/** The row's "Delete", answered "OK"; the page stays. */
async function deleteDiscussion(s, subject) {
    const {strip, actions} = await L.rowActions(s.page, subject);
    if (!actions.includes('Delete')) return {actions};
    const resp = s.page.waitForResponse((r) => /delete-query/i.test(r.url()), {timeout: 20_000}).catch(() => null);
    await strip.getByRole('link', {name: 'Delete', exact: true}).click();
    const question = await answer(s.page, 'OK');
    const r = await resp;
    await sleep(800);
    await idle(s.page);
    return {question, status: r && r.status(), list: await names(s.page)};
}

/** In the discussion's window, the reply holding `text`: its arrow, "Delete", "OK". */
async function deleteReply(s, subject, text) {
    const dlg = await L.openDiscussion(s.page, subject);
    const r = dlg.locator(`${L.notesGridSel} tbody:not(.empty) tr.gridRow`).filter({hasText: text}).first();
    await r.locator('a.show_extras').first().click();
    await sleep(400);
    await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Delete', exact: true}).click();
    const question = await answer(s.page, 'OK');
    return {question, notes: (await L.readDiscussion(s.page)).notes.map((x) => x.cells.join(' | '))};
}

async function leaveDiscussion(s, subject) {
    const dlg = await L.openDiscussion(s.page, subject);
    const link = dlg.locator('.leaveQueryForm a').first();
    if (!(await link.isVisible())) return {offered: false};
    await link.click();
    return {offered: true, question: await answer(s.page, 'OK')};
}

/** The Activity Log's lines, newest first, as {date, user, event}. */
async function activityLog(W, R, sub, name, stage = W.stage, key = 'mgr') {
    const s = await W.go(key, sub, stage);
    await s.page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
    const dlg = s.page.locator('[role="dialog"]').filter({has: s.page.locator('[id*="eventlog"]')}).last();
    await dlg.waitFor({timeout: T});
    await idle(s.page);
    await sleep(1200);
    const {file} = await R.snap(s.page, name);
    const lines = await dlg.locator('tbody:not(.empty) tr.gridRow').evaluateAll((rs) => rs.map((r) => [...r.querySelectorAll('td')].slice(1).map((c) => c.innerText.replace(/\s+/g, ' ').trim()).join(' | ')));
    return {file, lines};
}

/** The lines of `now` that `before` does not have (the list is newest first). */
const fresh = (before, now) => now.lines.slice(0, now.lines.length - before.lines.length);

// ---------------------------------------------------------------------------------------------
async function mail(app) {
    const R = recorder('mail'), W = await world(app), {people, x} = W;
    const A = 'Figure permissions', first = 'Please confirm the permissions for figure 2.';
    const everyone = ['mgr', 'ed', 'se1', 'se2', x, 'au'];
    const sub = await W.seed(W.stage, ['ed', 'se1', 'se2', x]);
    Object.assign(R.facts, {context: W.path, submission: sub.submissionId, people});
    const seen = {};
    const since = async (label) => {
        const now = await W.inboxes(everyone);
        const out = Object.fromEntries(everyone.map((k) => [k, now[k].slice((seen[k] || []).length)]));
        Object.assign(seen, now);
        return {label, ...out};
    };
    await since('start');
    await R.step('a new discussion', async () => {
        const save = await add(W, R, 'mgr', sub, {to: ['se1', 'au', x], subject: A, message: first, files: ['article.pdf'], name: 'mgr-add'});
        return {save, mails: await W.mails(everyone, A, {control: 'au'}), tasks: await W.allTasks(everyone, 'new', R)};
    });
    await R.step('arrived: new', () => since('new'));
    await R.step('the Author replies with a file', async () => {
        const save = await reply(W, R, 'au', sub, A, 'The permission letter is attached.', {file: 'notes.md', name: 'au-replied'});
        return {save, mails: await W.mails(everyone, `Re: ${A}`, {control: 'mgr'}), tasks: await W.allTasks(everyone, 'reply1', R)};
    });
    await R.step('arrived: first reply', () => since('reply1'));
    await R.step('the Section Editor replies', async () => {
        const save = await reply(W, R, 'se1', sub, A, 'Thank you, that settles it.', {name: 'se1-replied'});
        await sleep(2000);
        return {save, tasks: await W.allTasks(everyone, 'reply2', R)};
    });
    await R.step('arrived: second reply', () => since('reply2'));
    await R.step('the manager edits, one added, one taken off', async () => {
        const s = await W.go('mgr', sub);
        const form = await L.openEdit(s.page, A);
        await L.tick(s.page, people.se2.name);
        await L.tick(s.page, people[x].name, false);
        const {file} = await R.snap(s.page, 'mgr-edit-filled');
        const save = await L.pressOk(s.page, form);
        await sleep(2500);
        const m = await W.mails(['se2'], A, {control: 'se2'});
        return {file, save, se2: m.se2, tasks: await W.allTasks(everyone, 'edit', R)};
    });
    await R.step('arrived: edit', () => since('edit'));
    await R.step('closed', async () => { const s = await W.go('mgr', sub); return L.pressClosedBox(s.page, A); });
    await R.step('tasks after closing', () => W.allTasks(['se1', 'au'], 'closed', R));
    await R.step('reopened', async () => { const s = await W.go('mgr', sub); return L.pressClosedBox(s.page, A); });
    await R.step('the last reply deleted', async () => {
        const s = await W.go('mgr', sub);
        const out = await deleteReply(s, A, 'that settles it');
        return {...out, tasks: await W.allTasks(['mgr', 'se1', 'au'], 'reply-deleted', R)};
    });
    await R.step('the manager leaves', async () => {
        const s = await W.go('mgr', sub);
        return leaveDiscussion(s, A);
    });
    await R.step('the discussion deleted', async () => {
        const s = await W.go('mgr', sub);
        return {...(await deleteDiscussion(s, A)), tasks: await W.allTasks(everyone, 'deleted', R)};
    });
    await R.step('a later discussion to all, the control', async () => {
        const save = await add(W, R, 'mgr', sub, {to: ['ed', 'se1', 'se2', x, 'au'], subject: 'Control thread', message: 'This one is for everybody.', name: 'mgr-control'});
        await W.mails(['au'], 'Control thread', {control: 'au'});
        return save;
    });
    await R.step('arrived: close, reopen, deleted reply, leave, delete, control', () => since('rest'));
    await W.end();
}

// ---------------------------------------------------------------------------------------------
async function writers(app) {
    const R = recorder('writers'), W = await world(app), {people} = W;
    const sub = await W.seed(W.stage, ['ed', 'pe', 'se1', 'se2', 'ge', 'ce']);
    Object.assign(R.facts, {context: W.path, submission: sub.submissionId});
    for (const key of ['admin', 'mgr', 'ed', 'pe', 'se1', 'ge', 'ce', 'au'].filter(W.has)) {
        const S = `Written by ${people[key].name}`;
        await R.step(`${key} writes`, async () => {
            const save = await add(W, R, key, sub, {to: ['se2'], subject: S, message: `A word from ${people[key].name}.`, name: `${key}-add`});
            const m = await W.mails([key, 'se2'], S, {control: 'se2'});
            const out = {boxes: save.boxes, atOpen: save.atOpen, status: save.status, own: m[key], se2: m.se2, tasksWriter: (await W.tasks(key)).rows.filter((r) => r.includes(S))};
            out.answered = await reply(W, R, 'se2', sub, S, 'An answer from Sven.', {name: `${key}-se2-replied`});
            out.answers = await W.mails([key, 'se2'], `Re: ${S}`, {control: people[key].mail ? key : null});
            out.tasksAnswer = (await W.tasks(key)).rows.filter((r) => r.includes(S));
            out.repliesToo = await reply(W, R, key, sub, S, `More from ${people[key].name}.`, {name: `${key}-replied`});
            await sleep(1500);
            const both = await W.mails([key, 'se2'], `Re: ${S}`, {control: 'se2'});
            out.afterOwnReply = {writer: both[key] ? both[key].length : 0, se2: both.se2};
            out.tasksAfterOwnReply = (await W.tasks(key)).rows.filter((r) => r.includes(S));
            return out;
        });
    }
    await R.step('own box not ticked', async () => {
        const S = 'Between the other two';
        const save = await add(W, R, 'ed', sub, {to: ['se1', 'se2'], own: false, subject: S, message: 'I only pass this on.', name: 'ed-without'});
        const m = await W.mails(['ed', 'se1', 'se2'], S, {control: 'se2'});
        const r = await reply(W, R, 'se2', sub, S, 'Passed on.', {name: 'ed-without-reply'});
        const re = await W.mails(['ed', 'se1', 'se2'], `Re: ${S}`, {control: 'se1'});
        const n = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ? v.length : 0]));
        return {boxes: save.boxes, status: save.status, mails: n(m), reply: r.status, replies: n(re), tasksEd: (await W.tasks('ed')).rows.filter((x) => x.includes(S))};
    });
    await W.end();
}

// ---------------------------------------------------------------------------------------------
async function rows(app) {
    const R = recorder('rows'), W = await world(app);
    const sub = await W.seed(W.stage, ['ed', 'se1', 'se2']);
    Object.assign(R.facts, {context: W.path, submission: sub.submissionId});
    const run = (word, n) => Array.from({length: Math.ceil(n / (word.length + 5))}, (_, i) => `${word}${String(i).padStart(3, '0')} `).join('').slice(0, n).trim();
    const cases = {
        long: [run('subject', 240), [run('message', 620)]],
        marks: ['Tables & figures: "A" < "B"', ['Is 5 < 6 & 7 > 3?', 'The second paragraph.']],
    };
    for (const [name, [subject, message]] of Object.entries(cases)) await R.step(name, async () => {
        const save = await add(W, R, 'mgr', sub, {to: ['se1', 'au'], subject, message, name: `mgr-${name}`});
        const m = await W.mails(['se1'], subject, {control: 'se1'});
        const t = (await W.tasks('se1', `se1-tasks-${name}`, R)).rows[0];
        const out = {sent: {subject, message, subjectLength: subject.length, messageLength: message.join('\n').length}, status: save.status, mail: m.se1, row: t, rowLength: t && t.length};
        await reply(W, R, 'au', sub, subject.slice(0, 40), message[0], {name: `au-replied-${name}`});
        const re = await W.mails(['se1'], `Re: ${subject}`, {control: 'se1'});
        const t2 = (await W.tasks('se1', `se1-tasks-${name}-reply`, R)).rows;
        return {...out, reply: {mail: re.se1, rows: t2.slice(0, 2)}};
    });
    await R.step('a reply left with "Cancel"', async () => {
        const S = 'Left half way';
        await add(W, R, 'mgr', sub, {to: ['se1', 'au'], subject: S, message: 'The question.', name: 'mgr-left'});
        await reply(W, R, 'au', sub, S, 'The answer of the Author.', {name: 'au-replied-left'});
        const mine = (t) => t.rows.filter((r) => r.includes(S));
        const out = {before: mine(await W.tasks('se1', 'se1-tasks-left-before', R))};
        const s = await W.go('mgr', sub);
        const dlg = await L.openDiscussion(s.page, S);
        const form = await L.openReply(s.page, dlg);
        out.whileTheReplyIsOpen = mine(await W.tasks('se1', 'se1-tasks-left-open', R));
        await form.locator('a.cancelButton, a[id^="cancelFormButton"]').last().click();
        await sleep(1500);
        await idle(s.page);
        await R.snap(s.page, 'mgr-reply-cancelled');
        out.afterCancel = mine(await W.tasks('se1', 'se1-tasks-left-cancelled', R));
        out.mails = (await W.mails(['se1'], `Re: ${S}`)).se1.length;
        await W.drop('mgr');
        await sleep(1500);
        out.afterTheTabIsClosed = mine(await W.tasks('se1', 'se1-tasks-left-closed', R));
        return out;
    });
    await R.step('replies deleted', async () => {
        const S = 'Taken back';
        await add(W, R, 'mgr', sub, {to: ['se1', 'au'], subject: S, message: 'The first question.', name: 'mgr-back'});
        await reply(W, R, 'au', sub, S, 'Answer one.', {name: 'au-back-1'});
        await reply(W, R, 'au', sub, S, 'Answer two.', {name: 'au-back-2'});
        const mine = (t) => t.rows.filter((r) => r.includes(S));
        const out = {before: mine(await W.tasks('se1', 'se1-tasks-back-before', R))};
        for (const text of ['Answer two.', 'Answer one.']) {
            const s = await W.go('mgr', sub);
            out[`deleted ${text}`] = {...(await deleteReply(s, S, text)), rows: mine(await W.tasks('se1', `se1-tasks-back-${text.split(' ')[1].slice(0, 3)}`, R))};
        }
        return out;
    });
    await W.end();
}

// ---------------------------------------------------------------------------------------------
const PAIRS = {added: 'NotificationNewQuery', activity: 'NotificationQueryActivity'};
const boxId = (which, email) => (email ? `email${PAIRS[which]}` : PAIRS[which].replace('N', 'n'));
async function openNotifications(W, key) {
    const s = await W.as(key);
    await s.page.goto(W.app.url(`/index.php/${W.path}/en/user/profile/notificationSettings`));
    await idle(s.page);
    await s.page.locator('form#notificationSettingsForm').waitFor({timeout: T});
    await idle(s.page);
    return s;
}
/** The two pairs as the tab shows them. */
const readPairs = (page) => page.locator('form#notificationSettingsForm').evaluate((f, ids) => {
    const t = (n) => (n ? n.textContent.replace(/\s+/g, ' ').trim() : null);
    const out = {};
    for (const [which, allow, email] of ids) {
        const a = f.querySelector(`input#${allow}`), e = f.querySelector(`input#${email}`);
        const sec = a && a.closest('.section');
        let h = sec;
        while (h && h.tagName !== 'H4') h = h.previousElementSibling;
        const b = (x) => x && {ticked: x.checked, disabled: x.disabled, label: t(x.closest('label'))};
        out[which] = a ? {group: t(h), row: t(sec.querySelector('ul > label')), enable: b(a), noEmail: b(e)} : null;
    }
    out.rows = f.querySelectorAll('ul.checkbox_and_radiobutton > label').length;
    return out;
}, Object.keys(PAIRS).map((w) => [w, boxId(w, false), boxId(w, true)]));
async function saveNotifications(s) {
    const saved = s.page.waitForResponse((r) => /save-notification-settings/i.test(r.url()), {timeout: T});
    await s.page.locator('form#notificationSettingsForm button[type="submit"]').first().click();
    const r = await saved;
    await sleep(900);
    await idle(s.page);
    return r.status();
}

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
    await list.table.locator('tbody tr').filter({hasText: p.name}).first().locator('button').last().click();
    await sleep(500);
    await s.page.getByRole('menuitem', {name: disable ? /^\s*Disable/i : /^\s*Enable/i}).click();
    const form = s.page.locator('#userDisableForm');
    await form.waitFor({timeout: T});
    await idle(s.page);
    await sleep(1000);
    await form.getByRole('button', {name: 'OK', exact: true}).click();
    await sleep(1800);
    await idle(s.page);
    return R.snap(s.page, `${name}-ok`).then((x) => x.file);
}

async function boxes(app) {
    const isOPS = app.name === 'ops';
    const E = (n) => ['Box', n, ['sectionEditor']];
    const more = {b1: E('Addedoff'), b2: E('Addednomail'), b3: E('Activityoff'), b4: E('Activitynomail'), b5: E('Untouched'), rd: ['Rosa', 'Reader', ['reader']], ...(isOPS ? {} : {rv1: ['Rita', 'Reviewer', ['externalReviewer']]})};
    const R = recorder('boxes'), W = await world(app, {more});
    const B = ['b1', 'b2', 'b3', 'b4', 'b5'];
    const sub = await W.seed(W.stage, ['ed', ...B]);
    Object.assign(R.facts, {context: W.path, submission: sub.submissionId});
    for (const key of ['admin', 'mgr', 'ed', 'pe', 'se1', 'ge', 'ce', 'le', 'au', 'rv1', 'rd', ...B].filter(W.has)) await R.step(`defaults of ${key}`, async () => {
        const s = await openNotifications(W, key);
        const {file} = await R.snap(s.page, `${key}-tab`);
        return {file, ...(await readPairs(s.page))};
    });
    const CHANGE = {b1: ['added', false], b2: ['added', true], b3: ['activity', false], b4: ['activity', true]};
    for (const [key, [which, email]] of Object.entries(CHANGE)) await R.step(`${key} changes ${boxId(which, email)}`, async () => {
        const s = await openNotifications(W, key);
        const box = s.page.locator(`input#${boxId(which, email)}`);
        await (email ? box.check() : box.uncheck());
        const atOnce = await readPairs(s.page);
        const status = await saveNotifications(s);
        const {file, notices} = await R.snap(s.page, `${key}-saved`);
        await openNotifications(W, key);
        return {file, notices, status, atOnce: atOnce[which], reloaded: await readPairs(s.page)};
    });
    const S = 'Who hears of this';
    const n = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ? v.length : 0]));
    const tasksOf = async (name) => { const t = await W.allTasks(B, name, R); return Object.fromEntries(B.map((k) => [k, t[k].rows])); };
    await R.step('a discussion', async () => {
        const save = await add(W, R, 'mgr', sub, {to: B, subject: S, message: 'The first message.', name: 'mgr-add'});
        return {boxes: save.boxes, status: save.status, mails: n(await W.mails(B, S, {control: 'b5'})), tasks: await tasksOf('first')};
    });
    await R.step('a reply', async () => {
        const r = await reply(W, R, 'mgr', sub, S, 'The second message.', {name: 'mgr-replied'});
        return {status: r.status, mails: n(await W.mails(B, `Re: ${S}`, {control: 'b5'})), tasks: await tasksOf('reply')};
    });
    await R.step('b1 ticks "Enable" again', async () => {
        const s = await openNotifications(W, 'b1');
        await s.page.locator(`input#${boxId('added', false)}`).check();
        await saveNotifications(s);
        const old = (await W.tasks('b1')).rows;
        await add(W, R, 'mgr', sub, {to: ['b1', 'b5'], subject: 'Heard again', message: 'A new first message.', name: 'mgr-again'});
        return {old, mails: n(await W.mails(['b1', 'b5'], 'Heard again', {control: 'b5'})), rows: (await W.tasks('b1')).rows};
    });
    await R.step('a disabled account', async () => {
        const D = 'Before it was disabled';
        await add(W, R, 'mgr', sub, {to: ['b5', 'b1'], subject: D, message: 'The first message.', name: 'mgr-before-disabled'});
        await W.mails(['b1'], D, {control: 'b1'});
        const had = await W.inbox('b1');
        await W.drop('b1');
        const m = await W.as('mgr');
        const out = {disable: await setDisabled(R, W, m, 'b1', true, 'mgr-disable')};
        await reply(W, R, 'mgr', sub, D, 'A reply while the account is disabled.', {name: 'mgr-reply-disabled'});
        const later = await add(W, R, 'mgr', sub, {to: ['b5', 'b1'], subject: 'While it is disabled', message: 'A first message.', name: 'mgr-while-disabled'});
        Object.assign(out, {boxes: later.boxes, missing: later.missing, mailsB5: (await W.mails(['b5'], 'While it is disabled', {control: 'b5'})).b5.length, repliesB5: (await W.mails(['b5'], `Re: ${D}`, {control: 'b5'})).b5.length});
        out.mailsB1 = (await W.inbox('b1')).slice(had.length);
        out.enable = await setDisabled(R, W, await W.as('mgr'), 'b1', false, 'mgr-enable');
        out.tasksB1 = await W.tasks('b1', 'b1-tasks-enabled', R);
        return out;
    });
    await R.step('the tab left with a box changed', async () => {
        const s = await openNotifications(W, 'b5');
        await s.page.locator(`input#${boxId('added', false)}`).uncheck();
        const k = s.dialogs.length;
        await s.page.locator('#profileTabs a[name="contact"]').first().click();
        await sleep(1500);
        await idle(s.page);
        const {file} = await R.snap(s.page, 'b5-other-tab');
        const tabAsks = s.dialogs.slice(k);
        await openNotifications(W, 'b5');
        const kept = (await readPairs(s.page)).added.enable;
        await s.page.locator(`input#${boxId('added', false)}`).uncheck();
        const j = s.dialogs.length;
        await openNotifications(W, 'b5');
        await s.page.reload();
        await idle(s.page);
        return {file, tabAsks, kept, addressAsks: s.dialogs.slice(j), keptThen: (await readPairs(s.page)).added.enable};
    });
    await W.end();
}

// ---------------------------------------------------------------------------------------------
/** Any page as it stands, by its address, title, status, heading and first words. */
async function visit(R, page, url, name) {
    const r = await page.goto(url);
    await idle(page).catch(() => {});
    await sleep(800);
    const {file, data} = await R.snap(page, name);
    return {file, status: r && r.status(), url: page.url().replace(/^https?:\/\/[^/]+/, ''), title: await page.title(), dialog: flat(data.text.dialog, 160), words: flat(await page.locator('body').innerText(), 700)};
}
async function links(app) {
    const R = recorder('links'), W = await world(app), {people, x} = W;
    const who = ['ed', 'se1', x, 'au'];
    const sub = await W.seed(W.stage, ['ed', 'se1', 'se2', x]);
    Object.assign(R.facts, {context: W.path, submission: sub.submissionId});
    const S = 'Where the links go';
    const url = (m, re) => ((m && m.links.find((l) => re.test(l.text))) || {}).href;
    let firstMails = {}, replyMails = {};
    await R.step('a discussion and two replies', async () => {
        await add(W, R, 'mgr', sub, {to: who, subject: S, message: 'Follow the links.', name: 'mgr-add'});
        firstMails = await W.mails(who, S, {control: 'au'});
        await reply(W, R, 'se1', sub, S, 'The first reply.', {name: 'se1-reply'});
        replyMails.one = (await W.mails([x], `Re: ${S}`, {control: x}))[x][0];
        return {first: firstMails, reply: replyMails.one};
    });
    for (const key of who) await R.step(`the submission's link as ${key}`, async () => {
        const s = await W.as(key);
        return visit(R, s.page, url(firstMails[key][0], /^#/), `${key}-submission-link`);
    });
    const g = await person(app, null);
    await R.step('the submission\'s link signed out', () => visit(R, g.page, url(firstMails.au[0], /^#/), 'out-submission-link'));
    await R.step('the journal\'s link signed out', () => visit(R, g.page, url(firstMails.au[0], new RegExp(`^Context ${W.t}`)), 'out-context-link'));
    const {UnsubscribePage} = require('../../../pages/NotificationsPages.js');
    const unsub = async (link, name, {press = true} = {}) => {
        const v = await visit(R, g.page, link, name);
        const p = new UnsubscribePage(g.page);
        if (!(await p.form.count())) return {...v, form: false};
        const out = {...v, form: true, boxes: await p.boxes().evaluateAll((bs) => bs.map((b) => `${b.checked ? '[x]' : '[ ]'} ${b.id} · ${b.closest('label') ? b.closest('label').textContent.replace(/\s+/g, ' ').trim() : ''}`))};
        if (!press) return out;
        await p.unsubscribe();
        await sleep(1000);
        const after = await R.snap(g.page, `${name}-pressed`);
        return {...out, after: after.file, result: flat(await g.page.locator('body').innerText(), 600)};
    };
    await R.step('unsubscribe from a first message', async () => {
        const out = await unsub(url(firstMails.se1[0], /^unsubscribe$/i), 'se1-unsubscribe');
        const s = await openNotifications(W, 'se1');
        out.boxesAfter = await readPairs(s.page);
        await R.snap(s.page, 'se1-tab-after');
        return out;
    });
    await R.step('unsubscribe from a reply', async () => {
        const out = await unsub(url(replyMails.one, /^unsubscribe$/i), `${x}-unsubscribe-reply`);
        const s = await openNotifications(W, x);
        out.boxesAfter = await readPairs(s.page);
        return out;
    });
    await R.step('after both', async () => {
        const n = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ? v.length : 0]));
        const B = 'After unsubscribing';
        await add(W, R, 'mgr', sub, {to: who, subject: B, message: 'Who still gets this?', name: 'mgr-after'});
        const out = {first: n(await W.mails(who, B, {control: 'au'}))};
        await reply(W, R, 'mgr', sub, B, 'And this?', {name: 'mgr-after-reply'});
        out.reply = n(await W.mails(who, `Re: ${B}`, {control: 'au'}));
        for (const k of ['se1', x]) out[`tasks ${k}`] = (await W.tasks(k)).rows;
        return out;
    });
    await R.step('the link of an earlier reply', async () => {
        const C = 'Three replies';
        await add(W, R, 'mgr', sub, {to: ['ed', 'au'], subject: C, message: 'The first message.', name: 'mgr-three'});
        await reply(W, R, 'mgr', sub, C, 'Reply one.', {name: 'mgr-three-1'});
        const one = (await W.mails(['au', 'ed'], `Re: ${C}`, {control: 'au'}));
        const out = {fresh: await unsub(url(one.au[0], /^unsubscribe$/i), 'au-reply-link-fresh', {press: false})};
        await reply(W, R, 'mgr', sub, C, 'Reply two.', {name: 'mgr-three-2'});
        out.afterTheNextReply = await unsub(url(one.au[0], /^unsubscribe$/i), 'au-reply-link-old', {press: false});
        const all = (await W.mails(['au', 'ed'], `Re: ${C}`, {control: 'au'}));
        out.newest = await unsub(url(all.au[all.au.length - 1], /^unsubscribe$/i), 'au-reply-link-newest', {press: false});
        await reply(W, R, 'au', sub, C, 'Reply of the Author.', {name: 'au-three'});
        out.afterOwnReply = await unsub(url(all.au[all.au.length - 1], /^unsubscribe$/i), 'au-reply-link-own', {press: false});
        const firstMail = (await W.mails(['au'], C)).au[0];
        out.firstMessage = await unsub(url(firstMail, /^unsubscribe$/i), 'au-first-link', {press: false});
        const s = await W.go('mgr', sub);
        await deleteDiscussion(s, C);
        out.firstMessageAfterDelete = await unsub(url(firstMail, /^unsubscribe$/i), 'au-first-link-deleted', {press: false});
        const v = await W.as('au');
        out.submissionLinkAfterDelete = await visit(R, v.page, url(firstMail, /^#/), 'au-submission-link-deleted');
        return out;
    });
    await R.step('a Tasks row pressed', async () => {
        const out = {};
        for (const key of ['ed', 'se1', 'au']) {
            const s = await W.as(key);
            await W.tasks(key);
            const {TasksPanel} = require('../../../pages/NotificationsPages.js');
            const p = new TasksPanel(s.page);
            await p.open();
            await p.link(p.row('Who still gets this?').or(p.row('And this?')).first()).click();
            await s.page.waitForLoadState('load');
            await sleep(2500);
            await idle(s.page);
            const {file, data} = await R.snap(s.page, `${key}-row-pressed`);
            out[key] = {file, url: s.page.url().replace(/^https?:\/\/[^/]+/, ''), dialog: flat(data.text.dialog, 200)};
        }
        return out;
    });
    await g.close();
    await W.end();
}

// ---------------------------------------------------------------------------------------------
const NOTICES = /Assign a copyeditor using[^.]*\.|Awaiting Copyedits\.?|Assign a user to create galleys[^.]*\.|Awaiting Galleys\.?|Awaiting approval\.?|awaiting approval in the Catalog[^.]*\./gi;
/** The notice boxes on the open stage page, and the known sentences anywhere on it. */
async function noticeOf(s) {
    const panel = s.page.locator('[role="dialog"]').first();
    const read = await panel.evaluate((d) => ({
        boxes: [...d.querySelectorAll('div.border-light.p-3')].filter((b) => b.querySelector('h3') && b.querySelector('p')).map((b) => ({title: b.querySelector('h3').innerText.trim(), text: b.querySelector('p').innerText.trim()})),
        text: d.innerText,
    }));
    return {boxes: read.boxes, words: [...new Set(read.text.match(NOTICES) || [])]};
}
const short = (x) => x.boxes.map((b) => [b.title, b.text].filter(Boolean).join(' / ')).join(' + ') || (x.words.length ? `words only: ${x.words.join(' + ')}` : 'none');

async function notice(app) {
    const R = recorder('notice'), W = await world(app);
    Object.assign(R.facts, {context: W.path});
    const staff = ['ed', 'pe', 'se1', ['se3', {recommendOnly: true}], 'ge', 'ce', 'le'];
    const all = ['admin', 'mgr', 'ed', 'pe', 'se1', 'se3', 'ge', 'ce', 'le', 'au'].filter(W.has);
    const look = async (sub, stage, keys, name) => {
        const out = {};
        for (const k of keys) {
            const s = await W.go(k, sub, stage);
            const {file} = await R.snap(s.page, `${name}-${k}`);
            out[k] = `${short(await noticeOf(s))} (${file})`;
        }
        return out;
    };
    // `accepted`: Copyediting reached by accepting after review; `copyediting`: by skipping it.
    for (const seeded of W.isOPS ? ['production'] : ['accepted', 'copyediting', 'production']) {
        const stage = seeded === 'accepted' ? 'copyediting' : seeded;
        const sub = await W.seed(seeded, staff);
        R.facts[`submission ${seeded}`] = sub.submissionId;
        await R.step(`${seeded}: before`, () => look(sub, stage, all, `${seeded}-before`));
        await R.step(`${seeded}: the first discussion, with the Author alone`, async () => {
            const save = await add(W, R, 'se1', sub, {stage, to: ['au'], subject: 'Alpha thread', message: 'To the Author alone.', name: `${seeded}-se1-first`});
            const samePage = short(await noticeOf(await W.as('se1')));
            return {boxes: save.boxes, status: save.status, samePage, reloaded: await look(sub, stage, all, `${seeded}-first`)};
        });
        await R.step(`${seeded}: closed, then a second one, by the manager`, async () => {
            const m = await W.go('mgr', sub, stage);
            const closed = await L.pressClosedBox(m.page, 'Alpha thread');
            const whenClosed = await look(sub, stage, ['se1', 'ed'], `${seeded}-closed`);
            await add(W, R, 'mgr', sub, {stage, to: ['se1'], subject: 'Beta thread', message: 'A second one.', name: `${seeded}-mgr-second`});
            return {closed: closed.afterChecked, whenClosed, second: await look(sub, stage, ['se1', 'ed'], `${seeded}-second`)};
        });
        for (const subject of ['Alpha thread', 'Beta thread']) await R.step(`${seeded}: ${subject} deleted`, async () => {
            const s = await W.go('ed', sub, stage);
            const before = short(await noticeOf(s));
            const d = await deleteDiscussion(s, subject);
            await sleep(1500);
            const {file} = await R.snap(s.page, `${seeded}-ed-deleted`);
            return {before, ...d, samePage: `${short(await noticeOf(s))} (${file})`, reloaded: await look(sub, stage, subject === 'Beta thread' ? all : ['se1', 'ed'], `${seeded}-${subject.split(' ')[0]}-deleted`)};
        });
        if (seeded === 'accepted') continue;
        await R.step(`${seeded}: deleted while a "—" row is there`, async () => {
            const s = await W.go('se1', sub, stage);
            await L.openAdd(s.page);
            await L.queryForm(s.page).locator('a.cancelButton, a[id^="cancelFormButton"]').last().click();
            await sleep(1500);
            await idle(s.page);
            const cancelled = {samePage: short(await noticeOf(s)), ed: await look(sub, stage, ['ed'], `${seeded}-cancelled`)};
            await add(W, R, 'ed', sub, {stage, to: ['se3'], subject: 'Gamma thread', message: 'A third one.', name: `${seeded}-ed-third`});
            const e = await W.go('ed', sub, stage);
            const list = await names(e.page);
            const d = await deleteDiscussion(e, 'Gamma thread');
            const again = await look(sub, stage, ['ed', 'se3'], `${seeded}-dash`);
            const dash = await deleteDiscussion(await W.go('ed', sub, stage), '—');
            return {cancelled, list, left: d.list, again, dashDeleted: dash.list, then: await look(sub, stage, ['ed', 'se3'], `${seeded}-dash-deleted`)};
        });
        await W.drop('se1');
        await R.step(`${seeded}: the Author's discussion`, async () => {
            const other = await W.seed(seeded, ['ed', 'se1']);
            const before = await look(other, stage, ['se1'], `${seeded}-au-before`);
            const save = await add(W, R, 'au', other, {stage, to: ['se1'], subject: 'From the Author', message: 'A question of mine.', name: `${seeded}-au-add`});
            return {before, status: save.status, after: await look(other, stage, ['se1', 'ed'], `${seeded}-au-after`)};
        });
        await R.step(`${seeded}: "Notify"`, async () => {
            const to = W.isOPS ? 'ed' : stage === 'production' ? 'le' : 'ce';
            const other = await W.seed(seeded, ['ed', 'se1', to]);
            const before = await look(other, stage, ['se1'], `${seeded}-notify-before`);
            const m = await W.go('mgr', other, stage);
            const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
            const nw = await new ParticipantsPanel(m.page, W.path).openNotify(W.people[to].name);
            await nw.typeMessage('Please start on this one.');
            const r = await nw.pressNotify();
            await sleep(1500);
            await idle(m.page);
            return {before, status: r.status(), after: await look(other, stage, ['se1', 'ed'], `${seeded}-notify-after`), list: await names((await W.as('ed')).page)};
        });
    }
    if (!W.isOPS) await R.step('a submission in Production, a discussion on Copyediting', async () => {
        const sub = await W.seed('production', ['ed', 'se1']);
        const before = {copyediting: await look(sub, 'copyediting', ['se1', 'ed'], 'cross-copy-before'), production: await look(sub, 'production', ['se1', 'ed'], 'cross-prod-before')};
        const save = await add(W, R, 'se1', sub, {stage: 'copyediting', to: ['au'], subject: 'Back on Copyediting', message: 'One more word.', name: 'cross-se1'});
        return {before, status: save.status, copyediting: await look(sub, 'copyediting', ['se1', 'ed'], 'cross-copy-after'), production: await look(sub, 'production', ['se1', 'ed'], 'cross-prod-after')};
    });
    await W.end();
}

// ---------------------------------------------------------------------------------------------
async function review(app) {
    const R = recorder('review');
    if (app.name === 'ops') {
        await R.step('no reviewers on a preprint server', async () => 'not driven: OPS has no review stage');
        return;
    }
    const RV = (n) => ['Rita', n, ['externalReviewer']];
    for (const mode of ['doubleAnonymous', 'anonymous', 'open']) {
        const states = mode === 'doubleAnonymous' ? {rv1: 'accepted', rv2: 'invited', rv3: 'completed', rv4: 'declined'} : {rv1: 'accepted', rv2: 'invited'};
        const more = {rv1: RV('Acceptedone'), rv2: RV('Invitedone'), rv3: RV('Completedone'), rv4: RV('Declinedone')};
        const W = await world(app, {more, extra: {review: {defaultReviewMode: mode}}}), {people} = W;
        const sub = await W.seed('review', ['ed', 'se1'], {reviewRounds: [W.round({reviewers: Object.entries(states).map(([k, status]) => ({username: people[k].username, status}))})]});
        R.facts[mode] = {context: W.path, submission: sub.submissionId, states};
        const cut = (m) => (m || []).map((x) => ({from: x.from, words: x.words, links: x.links.map((l) => `${l.text} → ${l.href.replace(/^https?:\/\/[^/]+/, '').replace(/validate=[^&]+/, 'validate=…')}`)}));
        for (const key of Object.keys(states)) await R.step(`${mode}: to the ${states[key]} reviewer`, async () => {
            const S = `For the ${states[key]} reviewer`;
            const save = await add(W, R, 'se1', sub, {stage: 'review', to: [key, 'ed', ...(mode === 'open' && key === 'rv1' ? ['au'] : [])], subject: S, message: 'About your review.', name: `${mode}-se1-${key}`});
            const m = await W.mails([key, 'ed', 'au'], S, {control: 'ed'});
            return {boxes: save.boxes, missing: save.missing, status: save.status, open: save.open, reviewer: cut(m[key]), editor: cut(m.ed), author: cut(m.au)};
        });
        await R.step(`${mode}: replies`, async () => {
            const S = 'For the accepted reviewer';
            const out = {editorReplies: (await reply(W, R, 'se1', sub, S, 'One more thing.', {stage: 'review', name: `${mode}-se1-reply`})).status};
            out.reviewerCopy = cut((await W.mails(['rv1'], `Re: ${S}`, {control: 'rv1'})).rv1);
            out.tasksReviewer = await W.tasks('rv1', `${mode}-rv1-tasks`, R);
            const r = await reply(W, R, 'rv1', sub, S, 'Understood.', {stage: 'review', name: `${mode}-rv1-reply`});
            out.reviewerReplies = r;
            const m = await W.mails(['se1', 'ed', 'rv1', 'au'], `Re: ${S}`, {control: 'se1'});
            out.toSe1 = cut(m.se1);
            out.reviewerCount = m.rv1 ? m.rv1.length : 0;
            out.author = cut(m.au);
            return out;
        });
        await R.step(`${mode}: the reviewer's own discussion`, async () => {
            const S = 'From the reviewer';
            const save = await add(W, R, 'rv1', sub, {stage: 'review', to: ['se1', 'ed'], subject: S, message: 'A question about the file.', name: `${mode}-rv1-add`});
            const m = await W.mails(['rv1', 'se1'], S, {control: 'se1'});
            return {boxes: save.boxes, status: save.status, own: cut(m.rv1 || []), toSe1: cut(m.se1)};
        });
        await R.step(`${mode}: the submission's link as the reviewer`, async () => {
            const m = (await W.mails(['rv1'], 'For the accepted reviewer')).rv1[0];
            const s = await W.as('rv1');
            return visit(R, s.page, m.links.find((l) => /^#/.test(l.text)).href, `${mode}-rv1-submission-link`);
        });
        await R.step(`${mode}: the Tasks row pressed by the reviewer`, async () => {
            const s = await W.as('rv1');
            await s.page.goto(app.url(`/index.php/${W.path}/en/dashboard/reviewAssignments`));
            await idle(s.page);
            const {TasksPanel} = require('../../../pages/NotificationsPages.js');
            const p = new TasksPanel(s.page);
            await p.open();
            await p.link(p.row('For the accepted reviewer').first()).click();
            await s.page.waitForLoadState('load');
            await sleep(2500);
            await idle(s.page);
            const {file} = await R.snap(s.page, `${mode}-rv1-row-pressed`);
            return {file, url: s.page.url().replace(/^https?:\/\/[^/]+/, ''), words: flat(await s.page.locator('body').innerText(), 300)};
        });
        await W.end();
    }
}

// ---------------------------------------------------------------------------------------------
async function namesPart(app) {
    const more = {auSolo: ['Madonna', '', ['author']]};
    const R = recorder('names'), W = await world(app, {more}), {people} = W;
    R.facts.context = W.path;
    // The seed's contributors[] is for `main`'s window: here the manager adds them on the "Contributors" page.
    const CASES = {one: [], two: [['Bert', 'Coauthor']], three: [['Bert', 'Coauthor'], ['Cleo', 'Thirdauthor']], 'no family name': []};
    for (const [name, list] of Object.entries(CASES)) await R.step(name, async () => {
        const sub = await W.seed(W.stage, ['se1'], name === 'no family name' ? {submitter: people.auSolo.username} : {});
        const m0 = await W.as('mgr');
        for (const [given, family] of list) {
            await m0.page.goto(app.url(`/index.php/${W.path}/en/dashboard/editorial?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=publication_contributors`));
            await idle(m0.page);
            await m0.page.getByRole('button', {name: 'Add Contributor', exact: true}).first().click();
            const form = m0.page.locator('[role="dialog"]').filter({has: m0.page.locator('input[name="givenName-en"]')}).last();
            await form.locator('input[name="givenName-en"]').waitFor({timeout: T});
            await form.locator('input[name="givenName-en"]').fill(given);
            await form.locator('input[name="familyName-en"]').fill(family);
            await form.locator('input[name="email"]').fill(`${family.toLowerCase()}${W.t}@mail.test`);
            await form.locator('select[name="country"]').selectOption('CA');
            await R.snap(m0.page, `contributor-${family}`);
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            await form.waitFor({state: 'hidden', timeout: T});
            await idle(m0.page);
            await R.snap(m0.page, `contributor-${family}-saved`);
        }
        const S = `Footer with ${name}`;
        await add(W, R, 'mgr', sub, {to: ['se1'], subject: S, message: 'Read the last line.', name: `mgr-${name.split(' ')[0]}`});
        const m = (await W.mails(['se1'], S, {control: 'se1'})).se1;
        return {submission: sub.submissionId, words: m && m[0].words};
    });
    await W.end();
}

// ---------------------------------------------------------------------------------------------
async function log(app) {
    const R = recorder('log'), W = await world(app), {people, x} = W;
    const sub = await W.seed(W.stage, ['ed', 'se1', 'se2', x], W.isOPS ? {} : {files: [{file: 'article.pdf'}]});
    Object.assign(R.facts, {context: W.path, submission: sub.submissionId});
    let last = null;
    const after = async (name) => {
        const now = await activityLog(W, R, sub, `mgr-log-${name}`);
        const out = {file: now.file, added: last ? fresh(last, now) : now.lines};
        last = now;
        return out;
    };
    const act = (name, fn) => R.step(name, async () => {
        const did = await fn();
        return {did, ...(await after(name.replace(/[^a-z]+/gi, '-').toLowerCase()))};
    });
    const A = 'With two files', B = 'Second discussion';
    await R.step('at the start', () => after('start'));
    await act('new discussion, two files, two recipients', async () => (await add(W, R, 'se1', sub, {to: ['ed', 'au'], subject: A, message: 'Two files here.', files: ['article.pdf', 'notes.md'], name: 'se1-add'})).status);
    await act('new discussion, no file', async () => (await add(W, R, 'mgr', sub, {to: ['se1', 'se2', x], subject: B, message: 'No file here.', name: 'mgr-add'})).status);
    await act('a reply', async () => (await reply(W, R, 'au', sub, A, 'A bare reply.', {name: 'au-reply'})).status);
    await act('a reply with a file', async () => (await reply(W, R, 'au', sub, A, 'A reply with a file.', {file: 'notes.md', name: 'au-reply-file'})).status);
    // On a preprint "Select Files" has only the messages' own files: the article.pdf ticked here is the first message's.
    await act('a reply with a file of the submission', async () => {
        const s = await W.go('se1', sub);
        const form = await L.openReply(s.page, await L.openDiscussion(s.page, A));
        await form.locator(FILES).first().locator('a:has-text("Select Files")').first().click();
        const sel = s.page.locator('form#manageQueryNoteFilesForm').last();
        await sel.waitFor({timeout: T});
        await idle(s.page);
        await sleep(900);
        const ticks = () => sel.locator('tr.gridRow').evaluateAll((rs) => rs.filter((r) => r.querySelector('input[type="checkbox"]')).map((r) => `${r.querySelector('input[type="checkbox"]').checked ? '[x]' : '[ ]'} ${r.innerText.replace(/\s+/g, ' ').trim()}`));
        await R.snap(s.page, 'se1-pick-open');
        const atOpen = await ticks();
        await s.page.locator('input[name="allStages"], #allStages').last().check();
        await sleep(1800);
        await idle(s.page);
        await sel.locator('tr.gridRow').filter({hasText: 'article.pdf'}).first().locator('input[type="checkbox"]').first().check();
        const ticked = await ticks();
        await R.snap(s.page, 'se1-picked');
        await sel.locator('button[type="submit"], button.submitFormButton').last().click();
        await sleep(1800);
        await idle(s.page);
        await L.typeMessage(s.page, form, 'The file of the submission.');
        const status = (await L.pressReplyOk(s.page, form)).status;
        const w = await L.readDiscussion(s.page, await L.openDiscussion((await W.go('se1', sub)).page, A));
        return {status, atOpen, ticked, notes: w.notes.map((x) => x.cells.join(' | '))};
    });
    await act('an edit, new subject only', async () => {
        const s = await W.go('mgr', sub);
        const form = await L.openEdit(s.page, B);
        await form.locator('input[name="subject"]').fill('Second, renamed');
        return (await L.pressOk(s.page, form)).status;
    });
    await act('an edit that adds a person', async () => {
        const s = await W.go('mgr', sub);
        const form = await L.openEdit(s.page, 'Second, renamed');
        await L.tick(s.page, people.au.name);
        return (await L.pressOk(s.page, form)).status;
    });
    await act('closed', async () => { const s = await W.go('mgr', sub); return (await L.pressClosedBox(s.page, 'Second, renamed')).afterChecked; });
    await act('reopened', async () => { const s = await W.go('mgr', sub); return (await L.pressClosedBox(s.page, 'Second, renamed')).afterChecked; });
    await act('the manager leaves', async () => leaveDiscussion(await W.go('mgr', sub), 'Second, renamed'));
    await act('a reply deleted', async () => deleteReply(await W.go('mgr', sub), A, 'A bare reply'));
    await act('a reply with a file deleted', async () => deleteReply(await W.go('mgr', sub), A, 'A reply with a file'));
    await act('a file uploaded, then "Cancel"', async () => {
        const s = await W.go('se2', sub);
        const form = await L.openAdd(s.page);
        await L.uploadInForm(s.page, form, 'notes.md');
        await form.locator('a.cancelButton, a[id^="cancelFormButton"]').last().click();
        await sleep(1500);
        await idle(s.page);
        await W.drop('se2');
        return s.dialogs;
    });
    await act('the discussion without files deleted', async () => deleteDiscussion(await W.go('mgr', sub), 'Second, renamed'));
    await act('the discussion with files deleted', async () => deleteDiscussion(await W.go('mgr', sub), A));
    await W.end();
}

// ---------------------------------------------------------------------------------------------
const RUN = {mail, writers, rows, boxes, links, notice, review, names: namesPart, log};
forEachApp(async (app) => {
    if (app.line !== 'stable-3_5_0') throw new Error('check.js drives stable-3_5_0: put PKP_E2E_LINE=stable-3_5_0 in front');
    for (const part of PARTS) {
        if (!RUN[part]) throw new Error(`check.js: no part "${part}" (${Object.keys(RUN).join(', ')})`);
        console.log(`== ${app.name} ${part} ${new Date().toISOString()}`);
        await RUN[part](app);
    }
});
