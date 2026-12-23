// U37 on stable-3_5_0, chunk K4: the discussion's window, replies and files (Actors "Reply", "Leave
// Discussion", "Delete a reply", "Attach files"; Fields' reply form; Rules 12, 13, 14, 16, 18, 20; the
// Submission files bullet of Cross-feature; register A43, OPS2; td18-td23, td27, td29). OJS, OMP and OPS.
//
// Re-run, from the repo root, per app (the 3.5 probe servers up, harness.md "The stable lines"):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U37-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 [PART=win,reply,cancel,taken,files,select,strip,leave,del] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K4/check.js
//
// Run it twice (PROBE_RUN=s1, then s2). It reads no file another script writes; its helpers are
// ../W1/lib.js. Each part seeds a scratch context of its own (tag u37sk4) and touches nothing else.
// No assertions: each screen is saved with screen() as <part>-<nn>-<name>-<run>-<app>.json, what the
// part read is in <part>-facts-<run>-<app>.json, and a step that throws is listed under `errors`.
//
// Parts (all when PART is not set):
//   win     a discussion with replies and two files, its window as every permission level, open and closed;
//           the arrows and strips of its messages; a file downloaded from it as each level (12, 18, 20).
//   reply   "Add Message" as every level: "OK" empty, "OK" with spaces, "OK" with a text, on a discussion
//           closed before each reply; the row, the participants, the others' mail (13, 13a-13c).
//   cancel  every way out of the reply form, untouched and typed, with a file, after a refused "OK", and by
//           leaving the page; what the others see; what the person can do with the message left (13d, A43).
//   taken   people taken off by an edit while they have the window, or the reply form, open (13e).
//   files   "Upload File" in "Add discussion" and in a reply, step by step; its ways out; the row's cells,
//           links and strip; "Search"; the saved links, the download, the mail (14, 14a, 14d).
//   select  "Select Files" on every stage, narrow and wide, as managers, Editor, Section Editor and
//           assistants; a file ticked, attached and saved, the stage's own list before and after; a preprint's galley (14b, 14c, OPS2).
//   strip   the arrow of a file in "Select Files": "More Information", "Edit" and "Delete" pressed as Section
//           Editor and assistant, on a file of somebody's message and on the stage's own files; the window on a review stage.
//   leave   "Leave Discussion": who has it, at two, three and four participants, "Cancel", "OK" (16).
//   del     "Delete" on replies, one's own and others', its "Cancel" and "OK"; the row, the mail, the Tasks rows (18).
const {forEachApp, launch, signIn, screen, record, idle, tag, loc, note, settled} = require('../../../probe');
const L = require('../W1/lib.js');

const PARTS = (process.env.PART || 'win,reply,cancel,taken,files,select,strip,leave,del').split(',');
const {sleep, flat} = L;
const FILES_GRID = '[id^="component-grid-files-query-querynotefilesgrid"]';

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

/** A browser signed in as `username`: what it asked (`dialogs`) and what its discussion requests answered (`sent`). */
async function person(app, username, ctxPath) {
    const b = await launch(app);
    const s = {...b, dialogs: [], sent: [], answer: 'accept', leave: 'accept'};
    b.page.on('dialog', (d) => {
        const answer = d.type() === 'beforeunload' ? s.leave : s.answer;
        s.dialogs.push({type: d.type(), message: d.message(), answered: answer});
        (answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
    });
    b.page.on('response', async (r) => {
        const hit = /(?:quer(?:y|ies)[^/]*-grid|manage-file-api|file-upload-wizard|file-api)\/(add-note|insert-note|delete-note|leave-query|read-query|update-query-note-files|update-query|select-files|upload-file|save-metadata|delete-file|download-file|edit-metadata|cancel-file-upload)/i.exec(r.url());
        if (!hit) return;
        const row = {op: hit[1], status: r.status(), json: null};
        s.sent.push(row);
        if (hit[1] === 'download-file') return;
        const body = await r.text().catch(() => null);
        if (body == null) return;
        try {
            const j = JSON.parse(body);
            row.json = j.status;
            if (j.status === false) row.content = flat(typeof j.content === 'string' ? j.content.replace(/<[^>]+>/g, ' ') : JSON.stringify(j.content), 200);
        } catch {
            row.json = `not JSON: ${flat(body, 160)}`;
        }
    });
    await signIn(b.page, username, {contextPath: ctxPath});
    s.mark = () => ({n: s.sent.length, d: s.dialogs.length});
    s.since = (m) => ({sent: s.sent.slice(m.n), asked: s.dialogs.slice(m.d)});
    return s;
}

const winOpen = async (page) => (await page.locator('#readQueryContainer:visible').count()) > 0;
const formOpen = async (page) => (await page.locator('form#noteForm:visible').count()) > 0;
const replyForm = (page) => L.queryWindow(page).locator('form#noteForm').last();

/** One row of the list as the page shows it now: cells and box; null when it is not listed. */
async function row(page, subject) {
    const g = await L.readGrid(page);
    if (!g.present) return {list: false};
    const r = g.rows.find((x) => x.cells[0].includes(subject));
    if (!r) return {listed: false, names: g.rows.map((x) => x.cells[0])};
    return {listed: true, cells: r.cells, closed: r.closedBox && r.closedBox.checked};
}

/** The reply form as data: the block on top, the marks, the labels, the files list, the buttons. */
async function readReply(page) {
    const form = replyForm(page);
    if (!(await form.count())) return {open: false};
    const message = await L.readMessage(page, form).catch(() => null);
    const read = await form.evaluate((f) => {
        const vis = (n) => !!n && n.offsetParent !== null && getComputedStyle(n).visibility !== 'hidden';
        const t = (n) => (n ? n.innerText.replace(/\s+/g, ' ').trim() : null);
        const all = (sel) => [...f.querySelectorAll(sel)].filter(vis);
        const notice = f.querySelector('[id^="queryNoteFormNotification"]');
        const files = f.querySelector('[id^="component-grid-files-query-querynotefilesgrid"]');
        const box = f.closest('#readQueryContainer');
        return {
            labels: all('label').map(t).filter(Boolean),
            notice: notice && vis(notice) ? t(notice) : null,
            errors: all('label.error').map(t),
            filesTitle: files ? t(files.querySelector('.header h4, h4')) : null,
            files: files ? [...files.querySelectorAll('tbody:not(.empty) tr.gridRow')].map((tr) => [...tr.querySelectorAll('td')].map(t)) : null,
            filesText: t(files),
            buttons: all('.formButtons a, .formButtons button').map(t).filter(Boolean),
            tools: all('.tox-tbtn').map((b) => b.getAttribute('aria-label') || b.title),
            addMessageShown: vis(box.querySelector('.openNoteForm a')),
            leaveShown: vis(box.querySelector('.leaveQueryForm a')),
            text: t(f),
        };
    });
    return {open: true, message, ...read};
}

/** Every message's arrow and what its strip offers, pressed one by one. */
async function strips(page, dlg) {
    const rows = dlg.locator(`${L.notesGridSel} tbody:not(.empty) tr.gridRow`);
    const out = [];
    for (let i = 0; i < (await rows.count()); i++) {
        const r = rows.nth(i);
        const text = flat(await r.innerText(), 90);
        const arrow = r.locator('a.show_extras').first();
        if (!(await arrow.count()) || !(await arrow.isVisible())) {
            out.push({text, arrow: false});
            continue;
        }
        await arrow.click();
        await sleep(400);
        const links = (await r.locator('xpath=following-sibling::tr[1]').locator('a:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
        out.push({text, arrow: true, links});
    }
    return out;
}

/** The scratch context and its people, by app. */
async function world(app) {
    const isOPS = app.name === 'ops', isOJS = app.name === 'ojs';
    const t = tag('u37sk4');
    const defs = {
        mgr: ['Mona', 'Manager', ['manager']],
        mg2: ['Milo', 'Secondmanager', ['manager']],
        se1: ['Sena', 'Sectioned', ['sectionEditor']],
        se2: ['Sven', 'Second', ['sectionEditor']],
        ms: ['Mara', 'Managersection', ['manager', 'sectionEditor']],
        au: ['Aura', 'Author', ['author']],
        ax: ['Alma', 'Authorplus', ['author', isOPS ? 'sectionEditor' : 'copyeditor']],
        ...(isOPS
            ? {}
            : {
                  ed: ['Edna', 'Editor', ['editor']],
                  pe: ['Petra', 'Production', ['productionEditor']],
                  ce: ['Cora', 'Copyeditor', ['copyeditor']],
                  le: ['Lea', 'Layout', ['layoutEditor']],
                  fu: ['Fay', 'Funding', ['funding']],
                  rv: ['Rita', 'Reviewer', ['externalReviewer']],
                  rs: ['Rosa', 'Reviewerplus', ['externalReviewer', 'sectionEditor']],
              }),
        ...(isOJS ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}),
    };
    const people = {};
    for (const [key, [givenName, familyName, roles]] of Object.entries(defs)) {
        const username = `${key}${t}`;
        people[key] = {username, roles, givenName, familyName, name: `${givenName} ${familyName}`, mail: `${username}@mail.test`};
    }
    const ctx = await app.api.createContext({tag: t, context: {name: `Context ${t}`}, users: Object.values(people).map(({username, givenName, familyName, roles}) => ({username, givenName, familyName, roles}))});
    people.admin = {username: 'admin', name: 'admin admin'};
    const has = (k) => !!people[k];
    let n = 0;
    const DEC = {submission: [], review: ['sendExternalReview'], copyediting: L.TO_COPYEDITING, production: L.TO_PRODUCTION};
    const ROLE = {se1: 'sectionEditor', se2: 'sectionEditor', ms: 'sectionEditor', ax: 'author', ed: 'editor', pe: 'productionEditor', ce: 'copyeditor', le: 'layoutEditor', fu: 'funding', ge: 'guestEditor'};
    const seed = (stage, assign, extra = {}) => {
        n += 1;
        return app.api.createSubmission({
            tag: `${t}n${n}`, context: ctx.path, submitter: people.au.username, title: `Submission ${t}n${n}`,
            participants: assign.filter(has).map((k) => ({username: people[k].username, role: ROLE[k]})),
            ...(isOPS ? {} : {decisions: DEC[stage]}), ...extra,
        });
    };
    const T = (title, creator, participants, message) => ({title, creator: people[creator].username, participants: [...new Set(participants)].filter(has).map((k) => people[k].username), ...(message ? {message} : {})});
    /** Open the stage as `key`: an author's side goes through My Submissions, a reviewer's through the review form. */
    const go = (page, key, sub, stage) => {
        if (stage === 'review' && ['rv', 'rs'].includes(key)) return L.reviewerStep3(page, app, ctx.path, sub.submissionId);
        const author = ['au', 'ax'].includes(key);
        const menu = isOPS ? (author ? 'publication_discussions' : 'workflow_5') : stage === 'review' ? `workflow_3_${sub.reviewRounds[0].id}` : L.MENU_KEY[stage];
        return L.openStage(page, app, ctx.path, sub.submissionId, menu, {view: author ? 'mySubmissions' : 'editorial'});
    };
    const as = (key) => person(app, people[key].username, ctx.path);
    /** How many mails about `subject` whose text holds `text` each of `keys` has, once `expect` of them have one. */
    const mails = async (keys, subject, text, {tries = 6} = {}) => {
        let out = {};
        for (let i = 0; i < tries; i++) {
            out = {};
            for (const k of keys.filter((x) => has(x) && people[x].mail)) out[k] = (await L.mailbox(app, people[k].mail, subject, {n: 0, tries: 0})).filter((m) => m.snippet.includes(text)).length;
            if (Object.values(out).filter((x) => x > 0).length >= keys.length - 1) break;
            await sleep(1000);
        }
        return out;
    };
    return {app, isOPS, isOJS, has, t, path: ctx.path, people, seed, T, go, as, mails, last: isOPS ? 'production' : 'production'};
}

/** The name press, then the window as data. */
async function openWin(R, s, subject, name) {
    const dlg = await L.openDiscussion(s.page, subject);
    if (!dlg) return {listed: false};
    const {file} = await R.snap(s.page, name);
    return {dlg, file, ...(await L.readDiscussion(s.page, dlg))};
}

/** Close the discussion's window with its own "Close" and read what that asked and sent. */
async function closeWin(s) {
    const m = s.mark();
    const dlg = L.queryWindow(s.page);
    await dlg.getByRole('button', {name: 'Close', exact: true}).first().click();
    await sleep(1500);
    await idle(s.page);
    return {...s.since(m), windowOpen: await winOpen(s.page)};
}

/**
 * Close the window on top, by text: with "Information Center" up, role reads find no "Close" in it
 * (patterns.md pitfall 18).
 */
const closeTop = (page) => page.locator('[role="dialog"] button:visible').filter({hasText: /^\s*Close\s*$/}).last().click({timeout: 15_000});

/** Press the reply form's "OK" alone; what was sent and what stands afterwards. */
async function okReply(R, s, name) {
    const m = s.mark();
    await replyForm(s.page).locator('button[type="submit"], button.submitFormButton').last().click();
    await sleep(1800);
    await idle(s.page);
    await sleep(700);
    const {file, notices} = await R.snap(s.page, name);
    const out = {file, ...s.since(m), notices, windowOpen: await winOpen(s.page), formOpen: await formOpen(s.page)};
    if (out.formOpen) {
        const f = await readReply(s.page);
        Object.assign(out, {notice: f.notice, errors: f.errors, message: f.message, files: f.files});
    }
    return out;
}

// ---------------------------------------------------------------------------------------------
async function win(app) {
    const R = recorder('win'), W = await world(app), {people, has} = W;
    R.facts.context = W.path;
    const stages = W.isOPS ? ['production'] : ['production', 'copyediting', 'review'];
    const staff = {production: ['se1', 'ms', 'ed', 'pe', 'le', 'ge', 'ax'], copyediting: ['se1', 'ce', 'ax'], review: ['se1', 'fu', 'ge', 'ax']};
    const viewers = {
        production: ['admin', 'mgr', 'mg2', 'ed', 'pe', 'se1', 'ms', 'ge', 'le', 'au', 'ax'],
        copyediting: ['ce', 'au'],
        review: ['mgr', 'fu', 'au', 'rv', 'rs'],
    };
    const browsers = {};
    const as = async (k) => (browsers[k] = browsers[k] || (await W.as(k)));
    for (const stage of stages) {
        const subject = `Window on ${stage}`, reviewerSubject = 'With the reviewer';
        const sub = await W.seed(stage, staff[stage], {
            tasks: [
                W.T(subject, 'mgr', ['mgr', 'au', ...staff[stage]], 'First message'),
                ...(stage === 'review' ? [W.T(reviewerSubject, 'se1', ['se1', 'rv'], 'First to the reviewer'), W.T('With the other reviewer', 'se1', ['se1', 'rs'], 'First to the other reviewer')] : []),
            ],
            ...(stage === 'review' ? {reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), reviewers: [{username: people.rv.username, status: 'accepted'}, {username: people.rs.username, status: 'accepted'}]}]} : {}),
        });
        // Replies: the Section Editor's with two files, the Author's, an assistant's.
        const reply = async (key, subj, text, files = []) =>
            R.step(`${stage} ${key} replies to ${subj}`, async () => {
                const s = await as(key);
                await W.go(s.page, key, sub, stage);
                await L.openDiscussion(s.page, subj);
                const form = await L.openReply(s.page);
                for (const f of files) await L.uploadInForm(s.page, form, f);
                await L.typeMessage(s.page, form, text);
                return L.pressReplyOk(s.page, form);
            });
        await reply('se1', subject, 'Second, by the Section Editor', stage === 'production' ? ['article.pdf', 'figure.png'] : ['article.pdf']);
        await reply('au', subject, 'Third, by the Author');
        const helper = {production: 'le', copyediting: 'ce', review: 'fu'}[stage];
        if (has(helper)) await reply(helper, subject, 'Fourth, by the assistant');
        if (stage === 'review') {
            await reply('rv', reviewerSubject, 'Second, by the Reviewer', ['article.pdf']);
            await reply('se1', reviewerSubject, 'Third, by the Section Editor');
            await reply('rs', 'With the other reviewer', 'Second, by the other Reviewer');
            await reply('se1', 'With the other reviewer', 'Third, by the Section Editor');
        }
        for (const key of viewers[stage].filter(has)) {
            const subj = key === 'rv' ? reviewerSubject : key === 'rs' ? 'With the other reviewer' : subject;
            await R.step(`${stage} ${key} window`, async () => {
                const s = await as(key);
                await W.go(s.page, key, sub, stage);
                const w = await openWin(R, s, subj, `${stage}-${key}-window`);
                const {dlg} = w;
                if (!dlg) return w;
                if (stage === 'production' && key === 'mgr') {
                    await loc(s.page, "the discussion's window: its messages", dlg.locator(`${L.notesGridSel} tbody:not(.empty) tr.gridRow`));
                    await loc(s.page, "the discussion's window: Add Message", dlg.locator('.openNoteForm a'));
                }
                const out = {...w, dlg: undefined, footer: (await dlg.locator('.queryEditButtons a:visible, h4 a:visible').allInnerTexts()).map((x) => x.trim()).filter(Boolean)};
                // One file link pressed: the download.
                const link = dlg.locator(`${L.notesGridSel} td a:not(.show_extras):not(.hide_extras)`).filter({hasText: /article|file|\.pdf/i}).first();
                if (await link.count()) {
                    const dl = s.page.waitForEvent('download', {timeout: 20_000}).catch((e) => ({failed: e.message.slice(0, 80)}));
                    await link.click();
                    const d = await dl;
                    out.download = {link: flat(await link.innerText().catch(() => null), 80), got: d.failed || d.suggestedFilename()};
                    await sleep(2800);
                    await idle(s.page);
                }
                out.strips = await strips(s.page, dlg);
                await R.snap(s.page, `${stage}-${key}-strips`);
                out.close = await closeWin(s);
                return out;
            });
        }
        // Closed: does the window say so, and does anything in it change?
        await R.step(`${stage} closed`, async () => {
            const m = await as('mgr');
            await W.go(m.page, 'mgr', sub, stage);
            const box = await L.pressClosedBox(m.page, subject);
            const out = {box};
            for (const key of ['mgr', 'se1', 'au']) {
                const s = await as(key);
                await W.go(s.page, key, sub, stage);
                const w = await openWin(R, s, subject, `${stage}-${key}-closed-window`);
                out[key] = {row: undefined, title: w.title, addMessage: w.addMessage, edit: w.editLink, leave: w.leaveDiscussion, closedWord: /clos/i.test(w.text || '')};
                await closeWin(s);
            }
            return out;
        });
        // "Edit" beside "Participants" pressed, for whoever has it: the window it opens (Rules 12, 20).
        if (stage === 'production') {
            await R.step('edit from the window', async () => {
                const s = await as('se1');
                await W.go(s.page, 'se1', sub, stage);
                const w = await openWin(R, s, subject, 'se1-before-edit');
                await w.dlg.locator('h4 a').first().click();
                await L.queryForm(s.page).waitFor({timeout: 45_000});
                await idle(s.page);
                await L.editorId(s.page, L.queryForm(s.page));
                const {file} = await R.snap(s.page, 'se1-edit-from-window');
                const out = {file, boxes: await L.boxes(s.page)};
                await L.queryForm(s.page).locator('input[name="subject"]').fill(`${subject} renamed`);
                out.ok = await L.pressOk(s.page);
                await sleep(800);
                const after = await R.snap(s.page, 'se1-after-edit-from-window');
                out.windowStillOpen = await winOpen(s.page);
                if (out.windowStillOpen) out.window = await L.readDiscussion(s.page);
                out.after = after.file;
                return out;
            });
        }
    }
    for (const s of Object.values(browsers)) await s.close();
}

// ---------------------------------------------------------------------------------------------
async function reply(app) {
    const R = recorder('reply'), W = await world(app), {people, has} = W;
    R.facts.context = W.path;
    const keep = {};
    const as = async (k) => (keep[k] = keep[k] || (await W.as(k)));
    const runs = W.isOPS
        ? [['production', ['se1', 'mgr', 'mg2', 'admin', 'ms', 'au', 'ax']]]
        : [['copyediting', ['se1', 'mgr', 'mg2', 'admin', 'ed', 'ms', 'ce', 'ge', 'au', 'ax']], ['review', ['rv', 'au', 'fu']]];
    for (const [stage, keys] of runs) {
        const staff = stage === 'review' ? ['se1', 'fu'] : W.isOPS ? ['se1', 'ms', 'ax'] : ['se1', 'ed', 'ms', 'ce', 'ge', 'ax'];
        const sub = await W.seed(stage, staff, {
            tasks: [
                ...(stage === 'review' ? [W.T('Reply rv', 'se1', ['se1', 'rv'])] : []),
                W.T('Reply all', 'se1', ['se1', 'au', ...staff]),
                W.T('Written by the Author', 'au', ['au', 'se1']),
            ],
            ...(stage === 'review' ? {reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), reviewers: [{username: people.rv.username, status: 'accepted'}]}]} : {}),
        });
        const closer = await as('mgr');
        const oneReply = async (key, subject, {close, text}) => {
            const out = {};
            const s = await as(key);
            if (close) {
                await W.go(closer.page, 'mgr', sub, stage);
                const now = await row(closer.page, subject);
                if (!now.closed) out.closing = (await L.pressClosedBox(closer.page, subject)).afterChecked;
            }
            await W.go(s.page, key, sub, stage);
            out.before = await row(s.page, subject);
            const w = await openWin(R, s, subject, `${stage}-${key}-before`);
            out.participantsBefore = w.participants;
            await L.openReply(s.page, w.dlg);
            const shown = await R.snap(s.page, `${stage}-${key}-form`);
            const f = await readReply(s.page);
            out.form = {file: shown.file, labels: f.labels, filesTitle: f.filesTitle, buttons: f.buttons, tools: f.tools, addMessageShown: f.addMessageShown, leaveShown: f.leaveShown, text: f.text};
            out.empty = await okReply(R, s, `${stage}-${key}-ok-empty`);
            if (['se1', 'au', 'rv'].includes(key)) {
                out.emptyAgain = await okReply(R, s, `${stage}-${key}-ok-empty-again`);
            }
            await L.typeMessage(s.page, replyForm(s.page), text);
            out.saved = await okReply(R, s, `${stage}-${key}-ok`);
            out.rowSamePage = await row(s.page, subject);
            await W.go(s.page, key, sub, stage);
            out.rowReloaded = await row(s.page, subject);
            const after = await openWin(R, s, subject, `${stage}-${key}-after`);
            out.after = {participants: after.participants, notes: after.notes};
            await closeWin(s);
            out.mails = await W.mails(['mgr', 'mg2', 'se1', 'ed', 'ms', 'ce', 'ge', 'fu', 'au', 'ax', 'rv'].filter((k) => has(k) && (after.participants || []).some((p) => p.includes(people[k].username))), subject, text);
            return out;
        };
        for (const key of keys.filter(has)) {
            const subject = key === 'rv' ? 'Reply rv' : 'Reply all';
            await R.step(`${stage} ${key} open`, () => oneReply(key, subject, {close: false, text: `Open reply of ${key}`}));
            await R.step(`${stage} ${key} closed`, () => oneReply(key, subject, {close: true, text: `Closed reply of ${key}`}));
        }
        await R.step(`${stage} the Author's own closed`, () => oneReply('au', 'Written by the Author', {close: true, text: 'The Author after closing'}));
        await R.step(`${stage} the other one on the Author's closed`, () => oneReply('se1', 'Written by the Author', {close: true, text: 'The Section Editor after closing'}));
        // Spaces only.
        await R.step(`${stage} spaces`, async () => {
            const s = await as('se1');
            await W.go(s.page, 'se1', sub, stage);
            await L.openDiscussion(s.page, 'Written by the Author');
            await L.openReply(s.page);
            await L.typeMessage(s.page, replyForm(s.page), '   ');
            const out = await okReply(R, s, `${stage}-se1-spaces`);
            await W.go(s.page, 'se1', sub, stage);
            out.row = await row(s.page, 'Written by the Author');
            const w = await openWin(R, s, 'Written by the Author', `${stage}-se1-spaces-window`);
            out.notes = w.notes;
            return out;
        });
        // The row while somebody else has the reply form open.
        await R.step(`${stage} form open, seen by others`, async () => {
            const s = await as('au'), o = await as('mgr');
            await W.go(o.page, 'mgr', sub, stage);
            const before = await row(o.page, 'Reply all');
            await W.go(s.page, 'au', sub, stage);
            await L.openDiscussion(s.page, 'Reply all');
            await L.openReply(s.page);
            await W.go(o.page, 'mgr', sub, stage);
            const during = await row(o.page, 'Reply all');
            await R.snap(o.page, `${stage}-mgr-while-form-open`);
            const w = await openWin(R, o, 'Reply all', `${stage}-mgr-window-while-form-open`);
            const closed = await closeWin(s);
            await W.go(o.page, 'mgr', sub, stage);
            return {before, during, notesDuring: w.notes && w.notes.length, closed, after: await row(o.page, 'Reply all')};
        });
    }
    for (const s of Object.values(keep)) await s.close();
}

// ---------------------------------------------------------------------------------------------
async function cancel(app) {
    const R = recorder('cancel'), W = await world(app), {people, has} = W;
    R.facts.context = W.path;
    const keep = {};
    const as = async (k) => (keep[k] = keep[k] || (await W.as(k)));
    const cancelLink = (page) => replyForm(page).locator('a.cancelButton, a[id^="cancelFormButton"]').last();
    const ways = {
        cancel: async (s) => cancelLink(s.page).click(),
        close: async (s) => L.queryWindow(s.page).getByRole('button', {name: 'Close', exact: true}).first().click(),
        escape: async (s) => s.page.keyboard.press('Escape'),
        reload: async (s) => s.page.reload(),
        address: async (s) => s.page.goto(app.url(`/index.php/${W.path}/en/user/profile`)),
        tab: async (s) => s.page.close(),
    };
    const runs = W.isOPS
        ? [['production', ['se1', 'mgr', 'au']]]
        : [['copyediting', ['se1', 'mgr', 'ce', 'au']], ['review', ['rv']]];
    for (const [stage, keys] of runs) {
        const staff = W.isOPS ? ['se1', 'ax'] : stage === 'review' ? ['se1'] : ['se1', 'ce', 'ax'];
        for (const key of keys.filter(has)) {
            const plan = [
                ['cancel', 'untouched'], ['cancel', 'typed'], ['close', 'untouched'], ['close', 'typed'],
                ['close', 'refused'], ['cancel', 'refused'],
                ...(['se1', 'mgr'].includes(key) ? [['cancel', 'file'], ['close', 'file'], ['close', 'stay'], ['escape', 'untouched'], ['escape', 'typed'], ['reload', 'untouched'], ['reload', 'typed'], ['address', 'typed'], ['tab', 'typed'], ['cancel', 'tab'], ['cancel', 'reload'], ['cancel', 'address']] : []),
            ];
            const who = key === 'rv' ? ['se1', 'rv'] : ['mgr', 'au', ...staff];
            const starter = key === 'rv' ? 'se1' : 'mgr';
            const sub = await W.seed(stage, staff, {
                tasks: plan.map(([w, st]) => W.T(`${w} ${st} by ${key}`, starter, who)),
                ...(stage === 'review' ? {reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), reviewers: [{username: people.rv.username, status: 'accepted'}]}]} : {}),
            });
            const s = await as(key);
            const other = await as(key === 'se1' ? 'mgr' : 'se1');
            const otherKey = key === 'se1' ? 'mgr' : 'se1';
            // The page left with the form open and a tab closed; and what becomes of the message "Cancel" leaves
            // once its page is left (the form's script asks for the deletion again as the page unloads).
            for (const [way, state] of plan.filter(([w, st]) => w === 'tab' || (w === 'cancel' && ways[st]))) {
                const subject = `${way} ${state} by ${key}`;
                await R.step(`${stage} ${subject}, then`, async () => {
                    const p = await W.as(key), out = {};
                    await W.go(p.page, key, sub, stage);
                    await L.openDiscussion(p.page, subject);
                    const form = await L.openReply(p.page);
                    await L.typeMessage(p.page, form, `Typed by ${key} and left`);
                    if (way === 'cancel') {
                        await ways.cancel(p);
                        await sleep(1800);
                        await idle(p.page);
                    }
                    await W.go(other.page, otherKey, sub, stage);
                    out.beforeLeaving = await row(other.page, subject);
                    const m = p.mark();
                    await ways[way === 'cancel' ? state : way](p);
                    await sleep(2500);
                    out.asked = p.since(m).asked;
                    await W.go(other.page, otherKey, sub, stage);
                    out.afterLeaving = await row(other.page, subject);
                    await p.close();
                    return out;
                });
            }
            for (const [way, state] of plan.filter(([w, st]) => w !== 'tab' && !(w === 'cancel' && ways[st]))) {
                const subject = `${way} ${state} by ${key}`;
                await R.step(`${stage} ${subject}`, async () => {
                    const out = {};
                    await W.go(s.page, key, sub, stage);
                    out.before = await row(s.page, subject);
                    await L.openDiscussion(s.page, subject);
                    const form = await L.openReply(s.page);
                    if (state === 'typed' || state === 'stay') {
                        await L.typeMessage(s.page, form, `Typed by ${key} and left`);
                        // The cursor leaves the box, as it does for a person who moves to a button.
                        await form.locator(`${FILES_GRID} h4`).first().click({timeout: 5000}).catch(() => {});
                        await sleep(500);
                    }
                    if (state === 'file') out.upload = (await L.uploadInForm(s.page, form, 'article.pdf')).gridAfter;
                    if (state === 'refused') out.refused = await okReply(R, s, `${key}-${way}-${state}-refused`);
                    s.answer = state === 'stay' ? 'dismiss' : 'accept';
                    const m = s.mark();
                    await ways[way](s);
                    await sleep(1800);
                    await idle(s.page);
                    s.answer = 'accept';
                    const {file, notices} = await R.snap(s.page, `${key}-${way}-${state}`);
                    Object.assign(out, {file, notices, ...s.since(m), windowOpen: await winOpen(s.page), formOpen: await formOpen(s.page)});
                    if (state === 'stay' && out.formOpen) out.messageKept = (await readReply(s.page)).message;
                    if (!['reload', 'address'].includes(way)) out.rowSamePage = await row(s.page, subject);
                    // The others, before this person's page is left.
                    await W.go(other.page, otherKey, sub, stage);
                    out.otherRow = await row(other.page, subject);
                    const ow = await openWin(R, other, subject, `${key}-${way}-${state}-seen-by-${otherKey}`);
                    out.otherNotes = ow.notes;
                    await closeWin(other);
                    await W.go(s.page, key, sub, stage);
                    out.rowReloaded = await row(s.page, subject);
                    const w = await openWin(R, s, subject, `${key}-${way}-${state}-own-window`);
                    out.ownNotes = w.notes;
                    out.ownStrips = await strips(s.page, w.dlg);
                    await closeWin(s);
                    out.participants = w.participants;
                    return out;
                });
            }
            // The Author's Tasks row of a discussion in which the last message is an empty one.
            if (key === 'se1') await R.step(`${stage} the Author's Tasks after ${key}'s "Cancel"`, async () => {
                const a = await W.as('au');
                const {rows} = await L.tasksRows(a.page, app, W.path, 'mySubmissions');
                await R.snap(a.page, 'au-tasks-after-cancel');
                await a.close();
                return rows.filter((x) => /cancel (typed|untouched) by|close untouched by/.test(JSON.stringify(x)));
            });
            // What the person can do with the message left behind: delete it.
            await R.step(`${stage} ${key} deletes the empty message`, async () => {
                const subject = `cancel typed by ${key}`;
                await W.go(s.page, key, sub, stage);
                const w = await openWin(R, s, subject, `${key}-empty-message`);
                const rows = w.dlg.locator(`${L.notesGridSel} tbody:not(.empty) tr.gridRow`);
                const lastRow = rows.last();
                if (!(await lastRow.locator('a.show_extras').count())) return {arrow: false, notes: w.notes};
                await lastRow.locator('a.show_extras').first().click();
                await sleep(400);
                await lastRow.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Delete', exact: true}).click();
                await sleep(800);
                const c = await L.readConfirm(s.page);
                await c.dlg.getByRole('button', {name: 'OK', exact: true}).click();
                await sleep(1800);
                await idle(s.page);
                const out = {asked: {text: c.text, buttons: c.buttons}, window: (await winOpen(s.page)) ? (await L.readDiscussion(s.page)).notes : null};
                await W.go(s.page, key, sub, stage);
                out.row = await row(s.page, subject);
                return out;
            });
            // "Cancel" twice on one discussion: two empty messages?
            await R.step(`${stage} ${key} cancels twice more`, async () => {
                const subject = `close untouched by ${key}`;
                for (let i = 0; i < 2; i++) {
                    await W.go(s.page, key, sub, stage);
                    await L.openDiscussion(s.page, subject);
                    await L.openReply(s.page);
                    await cancelLink(s.page).click();
                    await sleep(1500);
                    await idle(s.page);
                }
                await W.go(other.page, otherKey, sub, stage);
                const others = await row(other.page, subject);
                await W.go(s.page, key, sub, stage);
                return {others, own: await row(s.page, subject)};
            });
        }
    }
    for (const s of Object.values(keep)) await s.close();
}

// ---------------------------------------------------------------------------------------------
async function taken(app) {
    const R = recorder('taken'), W = await world(app), {people, has} = W;
    R.facts.context = W.path;
    const stage = W.isOPS ? 'production' : 'copyediting';
    const staff = W.isOPS ? ['se1', 'se2', 'ms'] : ['se1', 'se2', 'ms', 'ce', 'ed'];
    const targets = ['mgr', 'se1', 'ms', 'ce', 'ed', 'au'].filter((k) => has(k) && (!W.isOPS || !['ce', 'ed'].includes(k)));
    const sub = await W.seed(stage, staff, {
        tasks: ['window', 'form'].map((k) => W.T(`Taken with the ${k} open`, 'mgr', ['mgr', 'au', ...staff])),
    });
    const by = await W.as('mg2');
    const s = {};
    for (const k of targets) s[k] = await W.as(k);
    for (const mode of ['window', 'form']) {
        const subject = `Taken with the ${mode} open`;
        for (const k of targets) {
            await R.step(`${mode} ${k} opens`, async () => {
                await W.go(s[k].page, k, sub, stage);
                const w = await openWin(R, s[k], subject, `${mode}-${k}-before`);
                if (mode === 'form') {
                    await L.openReply(s[k].page, w.dlg);
                    await L.typeMessage(s[k].page, replyForm(s[k].page), `Reply of ${k} after the edit`);
                }
                return {participants: w.participants, leave: w.leaveDiscussion};
            });
        }
        await R.step(`${mode} edit`, async () => {
            await W.go(by.page, 'mg2', sub, stage);
            await L.openEdit(by.page, subject);
            const before = await L.boxes(by.page);
            // Left on it: Sven Second and Milo himself; everyone else's box is unticked.
            for (const k of targets) await L.tick(by.page, people[k].name, false);
            await L.tick(by.page, people.mg2.name, true);
            await R.snap(by.page, `${mode}-edit-filled`);
            const ticked = await L.boxes(by.page);
            const ok = await L.pressOk(by.page);
            await W.go(by.page, 'mg2', sub, stage);
            const w = await openWin(R, by, subject, `${mode}-after-edit`);
            await closeWin(by);
            return {before, ticked, ok, participants: w.participants};
        });
        for (const k of targets) {
            await R.step(`${mode} ${k} replies`, async () => {
                const p = s[k], out = {}, text = `Reply of ${k} after the edit`;
                const m = p.mark();
                if (mode === 'window') {
                    await L.queryWindow(p.page).locator('.openNoteForm a').first().click();
                    await sleep(2500);
                    await idle(p.page);
                    const {file, notices} = await R.snap(p.page, `${mode}-${k}-add-message`);
                    const confirm = await L.readConfirm(p.page);
                    out.addMessage = {file, notices, ...p.since(m), formOpen: await formOpen(p.page), says: confirm && {text: confirm.text, buttons: confirm.buttons}, spinner: (await p.page.locator('.queryEditButtons.is_loading').count()) > 0, windowText: flat(await L.queryWindow(p.page).innerText().catch(() => null), 400)};
                    if (out.addMessage.formOpen) await L.typeMessage(p.page, replyForm(p.page), text);
                }
                if (await formOpen(p.page)) {
                    out.ok = await okReply(R, p, `${mode}-${k}-ok`);
                    const confirm = await L.readConfirm(p.page);
                    out.ok.says = confirm && {text: confirm.text, buttons: confirm.buttons};
                }
                await W.go(p.page, k, sub, stage);
                out.ownRow = await row(p.page, subject);
                await W.go(by.page, 'mg2', sub, stage);
                out.row = await row(by.page, subject);
                const w = await openWin(R, by, subject, `${mode}-${k}-participants-after`);
                out.participants = w.participants;
                out.lastNote = w.notes && w.notes[w.notes.length - 1].cells;
                await closeWin(by);
                return out;
            });
        }
    }
    // Everyone closes the window they were left with; the row's count once nobody has a form open.
    await R.step('everyone closes', async () => {
        const out = {};
        for (const k of targets) {
            // Each comes back to a window of their own pages above, so this is the read once all pages were left.
            await s[k].page.goto(app.url(`/index.php/${W.path}/en/user/profile`));
            await idle(s[k].page);
        }
        for (const mode of ['window', 'form']) {
            await W.go(by.page, 'mg2', sub, stage);
            const w = await openWin(R, by, `Taken with the ${mode} open`, `${mode}-everyone-gone`);
            out[mode] = {row: await row(by.page, `Taken with the ${mode} open`), notes: w.notes && w.notes.map((n) => n.cells)};
            await closeWin(by);
        }
        return out;
    });
    // A manager-level person who is not in the discussion at all: the control is part `reply`, "mg2".
    for (const p of [by, ...Object.values(s)]) await p.close();
}

// ---------------------------------------------------------------------------------------------
/** The upload wizard's window. */
const wizard = (page) => page.locator('[role="dialog"]').filter({has: page.locator('.pkp_controllers_wizard, #fileUploadWizard, [id^="fileUploadWizard"], #uploadForm')}).last();

/** "Upload File" pressed in `form`, then each step read before its button is pressed. `stop` leaves after a step with "Close". */
async function walkUpload(R, s, form, fixture, name, {rename = null, stop = null} = {}) {
    const {page} = s;
    const out = {};
    const g = form.locator(FILES_GRID).first();
    await g.waitFor({timeout: 30_000});
    await g.locator('a:has-text("Upload File")').first().click();
    const up = page.locator('#uploadForm, form[id^="uploadForm"]').last();
    await up.waitFor({timeout: 30_000});
    await idle(page);
    await sleep(600);
    const wz = wizard(page);
    const readStep = async () => ({
        title: flat(await wz.locator('h1, h2, .pkpModal__title').first().innerText().catch(() => null), 100),
        steps: (await wz.locator('[role="tab"], .ui-tabs-nav li').allInnerTexts()).map((x) => flat(x, 60)).filter((x, i, a) => x && a.indexOf(x) === i),
        buttons: (await wz.locator('button:visible, .formButtons a:visible').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean),
        text: flat(await wz.innerText(), 900),
    });
    out.step1 = {file: (await R.snap(page, `${name}-step1`)).file, ...(await readStep())};
    const genre = up.locator('select[name="genreId"]');
    if (await genre.count()) out.genres = (await genre.locator('option').allInnerTexts()).map((x) => flat(x, 60));
    const next = async (button) => {
        const b = wz.getByRole('button', {name: button, exact: true});
        await b.waitFor({timeout: 20_000});
        await b.click();
        await sleep(1800);
        await idle(page);
        await sleep(400);
    };
    if (stop === 'untouched') return {...out, ...(await leaveWizard(R, s, wz, `${name}-left`))};
    // The file alone first, no component chosen.
    if (stop !== 'component' && (await genre.count())) await genre.selectOption({index: 1});
    if (stop === 'component') {
        await next('Continue').catch((e) => (out.noFileError = e.message.slice(0, 200)));
        out.refused = {file: (await R.snap(page, `${name}-nothing-chosen`)).file, ...(await readStep())};
        return {...out, ...(await leaveWizard(R, s, wz, `${name}-left`))};
    }
    await up.locator('input[type="file"]').setInputFiles(L.fx(fixture));
    await sleep(1500);
    await idle(page);
    out.uploaded = {file: (await R.snap(page, `${name}-uploaded`)).file, ...(await readStep())};
    if (stop === 'uploaded') return {...out, ...(await leaveWizard(R, s, wz, `${name}-left`))};
    if (stop === 'cancelled') return {...out, ...(await leaveWizard(R, s, wz, `${name}-left`, 'Cancel'))};
    await next('Continue');
    out.step2 = {file: (await R.snap(page, `${name}-step2`)).file, ...(await readStep()), names: await wz.locator('input[type="text"]:visible').evaluateAll((is) => is.map((i) => i.value))};
    if (stop === 'step2') return {...out, ...(await leaveWizard(R, s, wz, `${name}-left`))};
    if (rename) await wz.locator('input[type="text"]:visible').first().fill(rename);
    await next('Continue');
    out.step3 = {file: (await R.snap(page, `${name}-step3`)).file, ...(await readStep())};
    if (stop === 'step3') return {...out, ...(await leaveWizard(R, s, wz, `${name}-left`))};
    await next('Complete');
    await sleep(800);
    out.done = {file: (await R.snap(page, `${name}-complete`)).file, wizardOpen: (await wz.count()) > 0 && (await wz.isVisible().catch(() => false)), grid: await readFiles(form)};
    return out;
}

/** The strip of the last file row of a form's list pressed open: its links; each one pressed when `press` is set. */
async function fileStrip(R, s, form, name, press = false) {
    const g = form.locator(FILES_GRID).first();
    const r = g.locator('tbody:not(.empty) tr.gridRow').first();
    const openStrip = async () => {
        if (await r.locator('a.show_extras').count()) await r.locator('a.show_extras').first().click();
        await sleep(500);
        return r.locator('xpath=following-sibling::tr[1]');
    };
    if (!(await r.locator('a.show_extras, a.hide_extras').count())) return {arrow: false};
    let strip = await openStrip();
    const out = {file: (await R.snap(s.page, `${name}-strip`)).file, links: (await strip.locator('a:visible').allInnerTexts()).map((x) => x.trim()).filter(Boolean)};
    if (!press) return out;
    for (const link of out.links) {
        const m = s.mark();
        strip = await openStrip();
        await strip.locator('a:visible').filter({hasText: link}).first().click();
        await sleep(2000);
        await idle(s.page);
        const {file, data, notices} = await R.snap(s.page, `${name}-${link.replace(/\W+/g, '-').toLowerCase()}`);
        const confirm = await L.readConfirm(s.page);
        out[link] = {file, notices, ...s.since(m), top: flat(data.text.dialog, 500)};
        if (link === 'Delete' && confirm) {
            out[link].question = {text: confirm.text, buttons: confirm.buttons};
            await confirm.dlg.getByRole('button', {name: 'OK', exact: true}).click();
            await sleep(1800);
            await idle(s.page);
            out[link].after = (await readFiles(form)).rows;
            out[link].sent = s.since(m).sent;
        } else {
            await closeTop(s.page);
            await sleep(1500);
            await idle(s.page);
        }
    }
    return out;
}

/** The wizard left by its own "Close": what it asked, what it sent, what stays in the list. */
async function leaveWizard(R, s, wz, name, how = 'Close') {
    const m = s.mark();
    if (how === 'Cancel') await wz.locator('a:visible').filter({hasText: /^\s*Cancel\s*$/}).last().click();
    else await wz.getByRole('button', {name: 'Close', exact: true}).first().click();
    await sleep(1800);
    await idle(s.page);
    const {file, notices} = await R.snap(s.page, name);
    return {left: {file, notices, ...s.since(m)}};
}

/** The form's "Attached Files" list: its title, links, column heads and rows. */
const readFiles = (form) =>
    form.locator(FILES_GRID).first().evaluate((g) => {
        const vis = (n) => !!n && n.offsetParent !== null && getComputedStyle(n).visibility !== 'hidden';
        const t = (n) => (n ? n.innerText.replace(/\s+/g, ' ').trim() : null);
        const empty = g.querySelector('tbody.empty');
        return {
            title: t(g.querySelector('.header h4, h4')),
            links: [...g.querySelectorAll('.header a, .header button')].filter(vis).map(t).filter(Boolean),
            columns: [...g.querySelectorAll('thead th')].map(t),
            rows: [...g.querySelectorAll('tbody:not(.empty) tr.gridRow')].filter(vis).map((tr) => [...tr.querySelectorAll('td')].map(t)),
            empty: empty && vis(empty) ? t(empty) : null,
        };
    });

async function files(app) {
    const R = recorder('files'), W = await world(app), {people, has} = W;
    R.facts.context = W.path;
    const stage = W.isOPS ? 'production' : 'copyediting';
    const staff = W.isOPS ? ['se1', 'se2'] : ['se1', 'se2', 'ce', 'ed'];
    const sub = await W.seed(stage, staff, {tasks: [W.T('Files here', 'se1', ['se1', 'au', ...staff])]});
    const keep = {};
    const as = async (k) => (keep[k] = keep[k] || (await W.as(k)));

    // In a reply, as the Section Editor: the three steps, a second file renamed.
    await R.step('reply upload', async () => {
        const s = await as('se1');
        await W.go(s.page, 'se1', sub, stage);
        await L.openDiscussion(s.page, 'Files here');
        const form = await L.openReply(s.page);
        const out = {empty: await readFiles(form)};
        out.first = await walkUpload(R, s, form, 'article.pdf', 'se1-reply');
        out.second = await walkUpload(R, s, form, 'figure.png', 'se1-reply-second', {rename: 'Figure renamed.png'});
        return out;
    });
    // The row: its strip, "Search", its name pressed.
    await R.step('reply file row', async () => {
        const s = await as('se1'), form = replyForm(s.page), g = form.locator(FILES_GRID).first();
        const out = {};
        out.strip = (await fileStrip(R, s, form, 'se1-file')).links;
        const search = g.locator('a.pkp_linkaction_search, a:has-text("Search")').first();
        if (await search.count()) {
            await search.click();
            await sleep(700);
            out.searchForm = flat(await g.locator('form.filter, form[id*="ilter"]').first().innerText().catch(() => null), 300);
            await R.snap(s.page, 'se1-file-search');
            const box = g.locator('form input[name="search"]').first();
            const run = async (word) => {
                await box.fill(word);
                await g.locator('form button:visible').first().click();
                await sleep(1500);
                await idle(s.page);
                const got = await readFiles(form);
                await R.snap(s.page, `se1-file-search-${word}`);
                return {word, rows: got.rows.map((x) => x.join(' | ')), empty: got.empty, boxShown: await box.isVisible().catch(() => false)};
            };
            out.search = [];
            for (const word of ['renamed', 'nosuchfile']) {
                if (!(await box.isVisible().catch(() => false))) {
                    await g.locator('a.pkp_linkaction_search, a:has-text("Search")').first().click();
                    await sleep(700);
                }
                out.search.push(await run(word));
            }
        }
        return out;
    });
    await R.step('reply with files saved', async () => {
        const s = await as('se1');
        await L.typeMessage(s.page, replyForm(s.page), 'Two files attached');
        const out = await okReply(R, s, 'se1-reply-saved');
        await W.go(s.page, 'se1', sub, stage);
        const w = await openWin(R, s, 'Files here', 'se1-window-files');
        out.notes = w.notes;
        out.downloads = [];
        for (const name of ['article.pdf', 'Figure renamed.png']) {
            const link = w.dlg.locator(`${L.notesGridSel} td a`).filter({hasText: name}).first();
            if (!(await link.count())) continue;
            const dl = s.page.waitForEvent('download', {timeout: 20_000}).catch((e) => ({failed: e.message.slice(0, 80)}));
            await link.click();
            const d = await dl;
            out.downloads.push({name, got: d.failed || d.suggestedFilename()});
            await sleep(2800);
            await idle(s.page);
        }
        out.mail = {};
        for (const k of ['au', 'se2', 'se1']) {
            const box = await L.mailbox(app, people[k].mail, 'Files here', {n: k === 'se1' ? 0 : 1, tries: k === 'se1' ? 1 : 6});
            out.mail[k] = await Promise.all(box.map((b) => L.mailBody(app, b.id).then((x) => ({subject: b.subject, attachments: x.attachments, text: x.text.slice(0, 200)}))));
        }
        return out;
    });
    // In "Add discussion", as the Author; and the wizard's ways out.
    await R.step('add upload', async () => {
        const s = await as('au');
        await W.go(s.page, 'au', sub, stage);
        const form = await L.openAdd(s.page);
        const out = {empty: await readFiles(form)};
        for (const stop of ['untouched', 'component', 'uploaded', 'cancelled', 'step2', 'step3']) {
            out[`left ${stop}`] = await walkUpload(R, s, L.queryForm(s.page), 'article.pdf', `au-add-${stop}`, {stop}).catch((e) => ({error: e.message.slice(0, 300)}));
            out[`list after ${stop}`] = (await readFiles(L.queryForm(s.page))).rows;
        }
        out.whole = await walkUpload(R, s, L.queryForm(s.page), 'notes.md', 'au-add-whole');
        await walkUpload(R, s, L.queryForm(s.page), 'article.pdf', 'au-add-extra');
        out.strip = await fileStrip(R, s, L.queryForm(s.page), 'au-add-file', true);
        const form2 = L.queryForm(s.page);
        await L.tick(s.page, people.se1.name);
        await form2.locator('input[name="subject"]').fill('From the Author with a file');
        await L.typeMessage(s.page, form2, 'My notes are attached');
        out.ok = await L.pressOk(s.page);
        await W.go(s.page, 'au', sub, stage);
        const w = await openWin(R, s, 'From the Author with a file', 'au-window-file');
        out.notes = w.notes;
        const box = await L.mailbox(app, people.se1.mail, 'From the Author with a file', {n: 1, tries: 6});
        out.mail = await Promise.all(box.map((b) => L.mailBody(app, b.id).then((x) => ({subject: b.subject, attachments: x.attachments}))));
        return out;
    });
    // The list's links for each level, in "Add discussion" and in a reply.
    for (const key of ['admin', 'mgr', 'ed', 'se1', 'ce', 'au'].filter(has)) {
        await R.step(`links ${key}`, async () => {
            const s = await as(key);
            await W.go(s.page, key, sub, stage);
            const form = await L.openAdd(s.page);
            const add = await readFiles(form);
            const {file} = await R.snap(s.page, `${key}-add-links`);
            await s.page.locator('[role="dialog"]').filter({has: form}).last().getByRole('button', {name: 'Close', exact: true}).first().click();
            await sleep(1200);
            await W.go(s.page, key, sub, stage);
            await L.openDiscussion(s.page, 'Files here');
            const rf = await L.openReply(s.page);
            const rep = await readFiles(rf);
            const snap = await R.snap(s.page, `${key}-reply-links`);
            let strip = null;
            if (['mgr', 'se1', 'ce'].includes(key)) {
                await L.uploadInForm(s.page, rf, 'article.pdf');
                strip = await fileStrip(R, s, replyForm(s.page), `${key}-reply-file`, true);
            }
            await closeWin(s);
            return {add: add.links, reply: rep.links, columns: rep.columns, files: [file, snap.file], strip};
        });
    }
    if (!W.isOPS) {
        const rsub = await W.seed('review', ['se1', 'fu'], {
            tasks: [W.T('Reviewer files', 'se1', ['se1', 'rv']), W.T('Funding files', 'se1', ['se1', 'fu'])],
            reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), reviewers: [{username: people.rv.username, status: 'accepted'}]}],
        });
        for (const [key, subject] of [['rv', 'Reviewer files'], ['fu', 'Funding files']]) {
            await R.step(`links ${key}`, async () => {
                const s = await as(key);
                await W.go(s.page, key, rsub, 'review');
                const form = await L.openAdd(s.page);
                const add = await readFiles(form);
                await R.snap(s.page, `${key}-add-links`);
                await s.page.locator('[role="dialog"]').filter({has: form}).last().getByRole('button', {name: 'Close', exact: true}).first().click();
                await sleep(1200);
                await W.go(s.page, key, rsub, 'review');
                await L.openDiscussion(s.page, subject);
                const rf = await L.openReply(s.page);
                const rep = await readFiles(rf);
                const out = {add: add.links, reply: rep.links};
                if (key === 'rv') {
                    await walkUpload(R, s, rf, 'figure.png', 'rv-reply-extra');
                    out.strip = await fileStrip(R, s, replyForm(s.page), 'rv-file', true);
                    out.upload = await walkUpload(R, s, rf, 'article.pdf', 'rv-reply');
                    await L.typeMessage(s.page, replyForm(s.page), 'The Reviewer attaches a file');
                    out.ok = await okReply(R, s, 'rv-reply-saved');
                    const w = await openWin(R, s, subject, 'rv-window-file');
                    out.notes = w.notes;
                }
                return out;
            });
        }
    }
    for (const s of Object.values(keep)) await s.close();
}

// ---------------------------------------------------------------------------------------------
const selectWin = (page) => page.locator('[role="dialog"]').filter({has: page.locator('form#manageQueryNoteFilesForm')}).last();

/** The "Select Files" window as data: its rows in order, a stage's heading line as `{stage}`. */
const readSelect = (page) =>
    selectWin(page).evaluate((d) => {
        const vis = (n) => !!n && n.offsetParent !== null && getComputedStyle(n).visibility !== 'hidden';
        const t = (n) => (n ? n.innerText.replace(/\s+/g, ' ').trim() : null);
        const f = d.querySelector('form#manageQueryNoteFilesForm');
        const all = d.querySelector('input[name="allStages"], #allStages');
        return {
            title: t(d.querySelector('h1, h2, .pkpModal__title')),
            intro: t(f.querySelector('p')),
            listTitle: t(f.querySelector('.header h4, h4')),
            headerLinks: [...f.querySelectorAll('.header a')].filter(vis).map(t).filter(Boolean),
            allStages: all ? {checked: all.checked, label: t(all.closest('label') || all.parentElement)} : null,
            columns: [...f.querySelectorAll('thead th')].map(t),
            rows: [...f.querySelectorAll('tbody tr')].filter(vis).map((tr) => {
                const box = tr.querySelector('input[type="checkbox"]');
                return `${box ? (box.checked ? '[x] ' : '[ ] ') : ''}${t(tr)}`;
            }),
            buttons: [...d.querySelectorAll('.formButtons a, .formButtons button')].filter(vis).map(t),
        };
    });

async function openSelect(page, form) {
    await form.locator(FILES_GRID).first().locator('a:has-text("Select Files")').first().click();
    await page.locator('form#manageQueryNoteFilesForm').last().waitFor({timeout: 30_000});
    await idle(page);
    await sleep(900);
}

async function widen(page, on = true) {
    const box = selectWin(page).locator('input[name="allStages"], #allStages').first();
    if (on) await box.check();
    else await box.uncheck();
    await sleep(1800);
    await idle(page);
    await sleep(400);
}

/** The first file's arrow in the "Select Files" window: what its strip offers. */
async function selectStrip(page) {
    const r = selectWin(page).locator('tbody tr.gridRow').filter({has: page.locator('input[type="checkbox"]')}).first();
    const arrow = r.locator('a.show_extras').first();
    if (!(await arrow.count()) || !(await arrow.isVisible())) return {arrow: false};
    await arrow.click();
    await sleep(500);
    return {arrow: true, links: (await r.locator('xpath=following-sibling::tr[1]').locator('a:visible').allInnerTexts()).map((x) => x.trim()).filter(Boolean)};
}

async function pressSelectOk(s) {
    const m = s.mark();
    await selectWin(s.page).locator('button[type="submit"], button.submitFormButton').last().click();
    await sleep(1800);
    await idle(s.page);
    return s.since(m);
}

async function select(app) {
    const R = recorder('select'), W = await world(app), {people, has} = W;
    R.facts.context = W.path;
    const keep = {};
    const as = async (k) => (keep[k] = keep[k] || (await W.as(k)));
    const staff = W.isOPS ? ['se1', 'se2'] : ['se1', 'se2', 'ce', 'le', 'ed'];
    // Journal and press: a file on every stage. The review round's by its seed, the submission's and the
    // production-ready one by theirs; Copyediting's own is put there on screen below.
    const decisions = ['sendExternalReview', 'accept', 'sendToProduction'];
    const sub = W.isOPS
        ? await W.seed('production', staff, {galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}], tasks: [W.T('Pick files', 'mgr', ['mgr', 'au', ...staff])]})
        : await W.seed('production', staff, {
              decisions,
              files: [{file: 'article.pdf'}, {file: 'replacement.pdf', list: 'productionReady'}],
              ...(W.isOJS ? {galleys: [{label: 'HTML', locale: 'en', file: 'article.html'}]} : {}),
              reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), files: [{file: 'article.docx'}], reviewers: []}],
              tasks: [
                  W.T('Pick files', 'mgr', ['mgr', 'au', 'se1', 'se2', 'le', 'ed']),
                  {...W.T('Pick files copyediting', 'mgr', ['mgr', 'au', 'se1', 'se2', 'ce', 'ed']), stage: 'copyediting'},
                  {...W.T('Pick files submission', 'mgr', ['mgr', 'au', 'se1']), stage: 'submission'},
              ],
          });
    R.facts.seed = sub;
    // A preprint's window before any message has a file.
    if (W.isOPS) {
        await R.step('nothing attached yet', async () => {
            const s = await as('mgr');
            await W.go(s.page, 'mgr', sub, 'production');
            await L.openDiscussion(s.page, 'Pick files');
            await openSelect(s.page, await L.openReply(s.page));
            const a = await R.snap(s.page, 'mgr-nothing-attached');
            const narrow = (await readSelect(s.page)).rows;
            await widen(s.page);
            const wide = (await readSelect(s.page)).rows;
            await selectWin(s.page).getByRole('button', {name: 'Close', exact: true}).first().click();
            await sleep(1200);
            await closeWin(s);
            return {file: a.file, narrow, wide};
        });
    }
    // A file attached to the discussion by one of its people.
    await R.step('a reply with a file', async () => {
        const s = await as('se1');
        await W.go(s.page, 'se1', sub, 'production');
        await L.openDiscussion(s.page, 'Pick files');
        const form = await L.openReply(s.page);
        const up = await L.uploadInForm(s.page, form, 'notes.md');
        await L.typeMessage(s.page, form, 'With a file');
        return {up: up.gridAfter, ok: await L.pressReplyOk(s.page, form)};
    });
    const cases = W.isOPS
        ? [['production', 'Pick files', ['mgr', 'admin', 'se1']]]
        : [
              ['production', 'Pick files', ['mgr', 'admin', 'ed', 'se1', 'le']],
              ['copyediting', 'Pick files copyediting', ['mgr', 'se1', 'ce']],
              ['submission', 'Pick files submission', ['mgr', 'se1']],
          ];
    for (const [stage, subject, keys] of cases) {
        for (const key of keys.filter(has)) {
            await R.step(`${stage} ${key} list`, async () => {
                const s = await as(key);
                await W.go(s.page, key, sub, stage);
                await L.openDiscussion(s.page, subject);
                const form = await L.openReply(s.page);
                const link = form.locator(FILES_GRID).first().locator('a:has-text("Select Files")').first();
                if (!(await link.count())) {
                    await closeWin(s);
                    return {offered: false};
                }
                await openSelect(s.page, form);
                const a = await R.snap(s.page, `${stage}-${key}-select`);
                const narrow = await readSelect(s.page);
                await widen(s.page);
                const b = await R.snap(s.page, `${stage}-${key}-select-all-stages`);
                const wide = await readSelect(s.page);
                const strip = await selectStrip(s.page);
                await widen(s.page, false);
                const back = await readSelect(s.page);
                // The window's own ways out, with nothing and with something ticked.
                const m = s.mark();
                const box = selectWin(s.page).locator('tbody tr.gridRow input[type="checkbox"]').first();
                const had = (await box.count()) > 0;
                if (had) await box.check();
                await selectWin(s.page).getByRole('button', {name: 'Close', exact: true}).first().click();
                await sleep(1500);
                await idle(s.page);
                const afterClose = {ticked: had, ...s.since(m), files: (await readFiles(replyForm(s.page))).rows};
                await closeWin(s);
                return {files: [a.file, b.file], narrow, wide: {rows: wide.rows, allStages: wide.allStages}, strip, narrowAgain: back.rows.length === narrow.rows.length, afterClose};
            });
        }
    }
    // A submission file ticked, attached on "OK", saved; its own list before and after.
    const stage = 'production', subject = 'Pick files';
    const stageLists = async (page) => {
        if (W.isOPS) return null;
        const out = {};
        for (const st of ['submission', 'production']) {
            await W.go(page, 'mgr', sub, st);
            await sleep(800);
            const {data} = await R.snap(page, `list-${st}`);
            out[st] = (data.text.dialog.match(/[\w-]+\.(pdf|docx|md)/g) || []);
        }
        return out;
    };
    await R.step('attach by selecting', async () => {
        const m = await as('mgr'), s = await as('se1');
        const out = {before: await stageLists(m.page)};
        await W.go(s.page, 'se1', sub, stage);
        await L.openDiscussion(s.page, subject);
        const form = await L.openReply(s.page);
        await openSelect(s.page, form);
        await widen(s.page);
        const rows = selectWin(s.page).locator('tbody tr.gridRow').filter({has: s.page.locator('input[type="checkbox"]')});
        const names = W.isOPS ? ['notes.md'] : ['article.pdf', 'replacement.pdf'];
        out.ticked = [];
        for (const n of names) {
            const r = rows.filter({hasText: n}).first();
            if (await r.count()) {
                await r.locator('input[type="checkbox"]').first().check();
                out.ticked.push(n);
            }
        }
        await R.snap(s.page, 'se1-ticked');
        out.selectOk = await pressSelectOk(s);
        const f = await R.snap(s.page, 'se1-attached');
        out.attached = {file: f.file, notices: f.notices, selectOpen: (await selectWin(s.page).count()) > 0, list: await readFiles(replyForm(s.page))};
        // Opened again before the save: is what is attached shown ticked? "OK" with nothing changed.
        await openSelect(s.page, replyForm(s.page));
        out.again = {file: (await R.snap(s.page, 'se1-select-again')).file, rows: (await readSelect(s.page)).rows};
        out.againOk = await pressSelectOk(s);
        out.afterAgain = (await readFiles(replyForm(s.page))).rows;
        await L.typeMessage(s.page, replyForm(s.page), 'Chosen files attached');
        out.save = await okReply(R, s, 'se1-selected-saved');
        await W.go(s.page, 'se1', sub, stage);
        const w = await openWin(R, s, subject, 'se1-selected-window');
        out.notes = w.notes;
        const link = w.dlg.locator(`${L.notesGridSel} td a`).filter({hasText: names[0]}).first();
        if (await link.count()) {
            const dl = s.page.waitForEvent('download', {timeout: 20_000}).catch((e) => ({failed: e.message.slice(0, 80)}));
            await link.click();
            const d = await dl;
            out.download = d.failed || d.suggestedFilename();
        }
        out.after = await stageLists(m.page);
        const box = await L.mailbox(app, people.au.mail, subject, {n: 1, tries: 6});
        out.mail = await Promise.all(box.map((b) => L.mailBody(app, b.id).then((x) => ({subject: b.subject, attachments: x.attachments, text: x.text.slice(0, 80)}))));
        return out;
    });
    // The same from "Add discussion".
    await R.step('attach in Add discussion', async () => {
        const s = await as('mgr');
        await W.go(s.page, 'mgr', sub, stage);
        const form = await L.openAdd(s.page);
        await openSelect(s.page, form);
        const {file} = await R.snap(s.page, 'mgr-add-select');
        const read = await readSelect(s.page);
        const box = selectWin(s.page).locator('tbody tr.gridRow input[type="checkbox"]').first();
        if (await box.count()) await box.check();
        const ok = await pressSelectOk(s);
        const list = await readFiles(L.queryForm(s.page));
        await L.tick(s.page, people.se1.name);
        await L.queryForm(s.page).locator('input[name="subject"]').fill('Chosen in Add discussion');
        await L.typeMessage(s.page, L.queryForm(s.page), 'With a chosen file');
        const save = await L.pressOk(s.page);
        await W.go(s.page, 'mgr', sub, stage);
        const w = await openWin(R, s, 'Chosen in Add discussion', 'mgr-add-selected-window');
        const out = {file, rows: read.rows, ok, list: list.rows, save, notes: w.notes};
        await closeWin(s);
        // "Update discussion": the first message's file, ticked in "Select Files"? Unticked and "OK": gone?
        await L.openEdit(s.page, 'Chosen in Add discussion');
        out.updateList = (await readFiles(L.queryForm(s.page))).rows;
        await openSelect(s.page, L.queryForm(s.page));
        out.updateSelect = {file: (await R.snap(s.page, 'mgr-update-select')).file, rows: (await readSelect(s.page)).rows};
        const ticked = selectWin(s.page).locator('tbody tr.gridRow input[type="checkbox"]:checked');
        out.updateTicked = await ticked.count();
        if (out.updateTicked) await ticked.first().uncheck();
        out.updateOk = await pressSelectOk(s);
        out.updateListAfter = (await readFiles(L.queryForm(s.page))).rows;
        await R.snap(s.page, 'mgr-update-after-untick');
        return out;
    });
    for (const s of Object.values(keep)) await s.close();
}

// ---------------------------------------------------------------------------------------------
/** In the open "Select Files" window: the row of `name`, its strip, and each link pressed; "Delete" is answered "OK". */
async function pressSelectStrip(R, s, name, label) {
    const {page} = s;
    const find = () => selectWin(page).locator('tbody tr.gridRow').filter({has: page.locator('input[type="checkbox"]')}).filter({hasText: name}).first();
    if (!(await find().count())) return {listed: false};
    const openStrip = async () => {
        const r = find();
        if (await r.locator('a.show_extras').count()) await r.locator('a.show_extras').first().click();
        await sleep(500);
        return r.locator('xpath=following-sibling::tr[1]');
    };
    const out = {links: (await (await openStrip()).locator('a:visible').allInnerTexts()).map((x) => x.trim()).filter(Boolean)};
    for (const link of out.links) {
        const m = s.mark();
        await (await openStrip()).locator('a:visible').filter({hasText: link}).first().click();
        await sleep(2000);
        await idle(page);
        const {file, data, notices} = await R.snap(page, `${label}-${link.replace(/\W+/g, '-').toLowerCase()}`);
        const confirm = await L.readConfirm(page);
        out[link] = {file, notices, ...s.since(m), top: flat(data.text.dialog, 500)};
        if (link === 'Delete') {
            if (!confirm) continue;
            out[link].question = {text: confirm.text, buttons: confirm.buttons};
            await confirm.dlg.getByRole('button', {name: 'OK', exact: true}).click();
            await sleep(2000);
            await idle(page);
            const after = await R.snap(page, `${label}-deleted`);
            Object.assign(out[link], {after: after.file, notices: after.notices, ...s.since(m), rows: (await selectWin(page).count()) ? (await readSelect(page)).rows : null});
        } else {
            await closeTop(page);
            await sleep(1500);
            await idle(page);
        }
    }
    return out;
}

async function strip(app) {
    const R = recorder('strip'), W = await world(app);
    R.facts.context = W.path;
    const keep = {};
    const as = async (k) => (keep[k] = keep[k] || (await W.as(k)));
    const stage = 'production';
    const staff = W.isOPS ? ['se1', 'se2'] : ['se1', 'le'];
    const sub = await W.seed(stage, staff, {
        ...(W.isOPS ? {} : {files: [{file: 'article.pdf'}, {file: 'replacement.pdf', list: 'productionReady'}]}),
        tasks: [W.T('Shared files', 'mgr', ['mgr', 'au', ...staff])],
    });
    // The Journal Manager's message with three files.
    await R.step('three files', async () => {
        const s = await as('mgr');
        await W.go(s.page, 'mgr', sub, stage);
        await L.openDiscussion(s.page, 'Shared files');
        const form = await L.openReply(s.page);
        for (const f of ['article.html', 'notes.md', 'figure.png']) await L.uploadInForm(s.page, form, f);
        await L.typeMessage(s.page, form, 'Three files');
        return L.pressReplyOk(s.page, form);
    });
    const plan = [
        ['se1', 'article.html', false],
        ...(W.isOPS ? [['se2', 'figure.png', false]] : [['le', 'figure.png', false], ['le', 'replacement.pdf', false], ['se1', 'article.pdf', true]]),
    ];
    for (const [key, name, wide] of plan) {
        await R.step(`${key} ${name}`, async () => {
            const s = await as(key);
            await W.go(s.page, key, sub, stage);
            await L.openDiscussion(s.page, 'Shared files');
            const form = await L.openReply(s.page);
            await openSelect(s.page, form);
            if (wide) await widen(s.page);
            const out = await pressSelectStrip(R, s, name, `${key}-${name.replace('.', '-')}`);
            const m = await as('mgr');
            await W.go(m.page, 'mgr', sub, stage);
            const w = await openWin(R, m, 'Shared files', `after-${key}-${name.replace('.', '-')}`);
            out.messageFiles = w.notes.map((n) => n.links);
            out.lists = {};
            if (!W.isOPS) {
                for (const st of ['submission', 'production']) {
                    await W.go(m.page, 'mgr', sub, st);
                    await sleep(800);
                    const {data} = await R.snap(m.page, `list-${st}-after-${key}-${name.replace('.', '-')}`);
                    out.lists[st] = data.text.dialog.match(/[\w-]+\.(pdf|docx|md|html|png)/g) || [];
                }
            }
            return out;
        });
    }
    // The review stage: the round's file, for the Section Editor, an assistant and the Journal Manager.
    if (!W.isOPS) {
        const rsub = await W.seed('review', ['se1', 'fu'], {
            files: [{file: 'article.pdf'}],
            reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), files: [{file: 'article.docx'}], reviewers: []}],
            tasks: [W.T('Round files', 'se1', ['se1', 'fu'])],
        });
        for (const key of ['se1', 'fu', 'mgr']) {
            await R.step(`review ${key}`, async () => {
                const s = await as(key);
                await W.go(s.page, key, rsub, 'review');
                await L.openDiscussion(s.page, 'Round files');
                const form = await L.openReply(s.page);
                await openSelect(s.page, form);
                const a = await R.snap(s.page, `review-${key}-select`);
                const narrow = (await readSelect(s.page)).rows;
                await widen(s.page);
                const b = await R.snap(s.page, `review-${key}-select-all-stages`);
                return {files: [a.file, b.file], narrow, wide: (await readSelect(s.page)).rows};
            });
        }
    }
    for (const s of Object.values(keep)) await s.close();
}

// ---------------------------------------------------------------------------------------------
async function leave(app) {
    const R = recorder('leave'), W = await world(app), {people, has} = W;
    R.facts.context = W.path;
    const stage = 'production';
    const staff = W.isOPS ? ['se1', 'ms', 'ax'] : ['se1', 'ms', 'ed', 'pe', 'le', 'ax'];
    const inIt = ['mgr', 'au', ...staff];
    const sub = await W.seed(stage, staff, {
        tasks: [
            W.T('Two of us', 'mgr', ['mgr', 'se1']),
            W.T('Three of us', 'mgr', ['mgr', 'se1', 'au']),
            W.T('Many of us', 'mgr', inIt),
        ],
    });
    const keep = {};
    const as = async (k) => (keep[k] = keep[k] || (await W.as(k)));
    // The Site Administrator joins the big one by a reply.
    await R.step('admin joins', async () => {
        const s = await as('admin');
        await W.go(s.page, 'admin', sub, stage);
        const before = (await openWin(R, s, 'Many of us', 'admin-before-joining')).leaveDiscussion;
        await L.openReply(s.page);
        await L.typeMessage(s.page, replyForm(s.page), 'I join');
        const ok = await L.pressReplyOk(s.page, replyForm(s.page));
        return {leaveBeforeJoining: before, ok};
    });
    for (const key of ['mgr', 'mg2', 'admin', 'ed', 'pe', 'ms', 'se1', 'le', 'au', 'ax'].filter(has)) {
        await R.step(`offered ${key}`, async () => {
            const s = await as(key), out = {};
            for (const subject of ['Two of us', 'Three of us', 'Many of us']) {
                await W.go(s.page, key, sub, stage);
                const w = await openWin(R, s, subject, `${key}-${subject.split(' ')[0]}`);
                out[subject] = w.dlg ? {count: w.participants.length, inIt: w.participants.some((p) => p.includes(people[key].username)), leave: w.leaveDiscussion} : 'not listed';
                if (w.dlg) await closeWin(s);
            }
            return out;
        });
    }
    // "Add Message" pressed: where does "Leave Discussion" go?
    const press = async (key, subject, answer) => {
        const s = await as(key), out = {};
        await W.go(s.page, key, sub, stage);
        const w = await openWin(R, s, subject, `${key}-${answer}-before`);
        out.before = w.participants;
        const m = s.mark();
        await w.dlg.locator('.leaveQueryForm a').first().click();
        await sleep(900);
        const c = await L.readConfirm(s.page);
        out.question = {file: (await R.snap(s.page, `${key}-${answer}-question`)).file, text: c && c.text, buttons: c && c.buttons};
        await c.dlg.getByRole('button', {name: answer, exact: true}).click();
        await sleep(1800);
        await idle(s.page);
        const {file, notices} = await R.snap(s.page, `${key}-${answer}-after`);
        Object.assign(out, {file, notices, ...s.since(m), windowOpen: await winOpen(s.page)});
        if (out.windowOpen) out.participantsNow = (await L.readDiscussion(s.page)).participants;
        out.rowSamePage = await row(s.page, subject);
        await W.go(s.page, key, sub, stage);
        out.rowReloaded = await row(s.page, subject);
        const o = await as('se1');
        await W.go(o.page, 'se1', sub, stage);
        const ow = await openWin(R, o, subject, `${key}-${answer}-seen-by-se1`);
        out.participantsAfter = ow.participants;
        out.leaveForOthers = ow.leaveDiscussion;
        await closeWin(o);
        return out;
    };
    await R.step('mgr Cancel', () => press('mgr', 'Three of us', 'Cancel'));
    await R.step('mgr OK of three', () => press('mgr', 'Three of us', 'OK'));
    for (const key of ['admin', 'mgr', 'ed', 'pe', 'ms'].filter(has)) await R.step(`${key} OK of many`, () => press(key, 'Many of us', 'OK'));
    // Told no more: a reply after leaving.
    const mgrTasks = async () => {
        const m = await as('mgr');
        const rows = (await L.tasksRows(m.page, app, W.path)).rows.filter((x) => JSON.stringify(x).includes('Many of us'));
        return rows;
    };
    await R.step('told after leaving', async () => {
        const s = await as('se1');
        const tasksAfterLeaving = await mgrTasks();
        await W.go(s.page, 'se1', sub, stage);
        await L.openDiscussion(s.page, 'Many of us');
        await L.openReply(s.page);
        await L.typeMessage(s.page, replyForm(s.page), 'After they left');
        const ok = await L.pressReplyOk(s.page, replyForm(s.page));
        const mails = await W.mails(['mgr', 'ed', 'pe', 'ms', 'le', 'au', 'ax'].filter(has), 'Many of us', 'After they left', {tries: 4});
        return {ok, mails, tasksAfterLeaving, tasksAfterTheReply: await mgrTasks()};
    });
    for (const s of Object.values(keep)) await s.close();
}

// ---------------------------------------------------------------------------------------------
async function del(app) {
    const R = recorder('del'), W = await world(app), {people, has} = W;
    R.facts.context = W.path;
    const keep = {};
    const as = async (k) => (keep[k] = keep[k] || (await W.as(k)));
    const runs = W.isOPS
        ? [['production', ['se1', 'ms', 'ax'], ['se1', 'mgr', 'ms', 'au', 'ax', 'admin']]]
        : [['copyediting', ['se1', 'ms', 'ce', 'ed', 'ax'], ['se1', 'mgr', 'ms', 'ce', 'ed', 'au', 'ax', 'admin']], ['review', ['se1'], ['rv']]];
    for (const [stage, staff, keys] of runs) {
        const who = stage === 'review' ? ['se1', 'rv'] : ['mgr', 'au', ...staff];
        const sub = await W.seed(stage, staff, {
            tasks: keys.map((k) => W.T(`Deleting by ${k}`, stage === 'review' ? 'se1' : 'mgr', who)),
            ...(stage === 'review' ? {reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), reviewers: [{username: people.rv.username, status: 'accepted'}]}]} : {}),
        });
        const say = async (key, subject, text) => {
            const s = await as(key);
            await W.go(s.page, key, sub, stage);
            await L.openDiscussion(s.page, subject);
            await L.openReply(s.page);
            await L.typeMessage(s.page, replyForm(s.page), text);
            return L.pressReplyOk(s.page, replyForm(s.page));
        };
        for (const key of keys.filter(has)) {
            const subject = `Deleting by ${key}`;
            const other = key === 'se1' ? 'au' : 'se1';
            await R.step(`${stage} ${key} replies in`, async () => {
                await say(other, subject, `Reply of ${other}`);
                return say(key, subject, `Reply of ${key}`);
            });
            const remove = async (text, answer, name) => {
                const s = await as(key), out = {};
                await W.go(s.page, key, sub, stage);
                out.rowBefore = await row(s.page, subject);
                const w = await openWin(R, s, subject, `${key}-${name}-before`);
                const r = w.dlg.locator(`${L.notesGridSel} tbody:not(.empty) tr.gridRow`).filter({hasText: text}).first();
                if (!(await r.locator('a.show_extras').count())) return {...out, arrow: false, first: w.notes && w.notes[0].arrow};
                await r.locator('a.show_extras').first().click();
                await sleep(400);
                const m = s.mark(), since = new Date();
                await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Delete', exact: true}).click();
                await sleep(900);
                const c = await L.readConfirm(s.page);
                out.question = {file: (await R.snap(s.page, `${key}-${name}-question`)).file, text: c && c.text, buttons: c && c.buttons};
                await c.dlg.getByRole('button', {name: answer, exact: true}).click();
                await sleep(1800);
                await idle(s.page);
                const {file, notices} = await R.snap(s.page, `${key}-${name}-after`);
                Object.assign(out, {arrow: true, file, notices, ...s.since(m), windowOpen: await winOpen(s.page)});
                if (out.windowOpen) out.notes = (await L.readDiscussion(s.page)).notes.map((n) => n.cells[0]);
                out.rowBehindWindow = await row(s.page, subject);
                await closeWin(s);
                out.rowAfterClose = await row(s.page, subject);
                await W.go(s.page, key, sub, stage);
                out.rowReloaded = await row(s.page, subject);
                await sleep(1000);
                out.newMails = {};
                for (const k of who.filter((x) => has(x) && people[x].mail)) out.newMails[k] = (await L.mailbox(app, people[k].mail, subject, {n: 0, tries: 0})).filter((x) => new Date(x.created) >= since).length;
                return out;
            };
            await R.step(`${stage} ${key} other's`, () => remove(`Reply of ${other}`, 'OK', 'others'));
            await R.step(`${stage} ${key} own, Cancel`, () => remove(`Reply of ${key}`, 'Cancel', 'own-cancel'));
            if (key === 'se1') await R.step(`${stage} ${key} tasks before`, async () => {
                const m = await as('mgr');
                return (await L.tasksRows(m.page, app, W.path)).rows.filter((x) => JSON.stringify(x).includes(subject));
            });
            await R.step(`${stage} ${key} own, OK`, () => remove(`Reply of ${key}`, 'OK', 'own'));
            if (key === 'se1') await R.step(`${stage} ${key} tasks after`, async () => {
                const m = await as('mgr');
                const got = await L.tasksRows(m.page, app, W.path);
                await R.snap(m.page, 'mgr-tasks-after-delete');
                return got.rows.filter((x) => JSON.stringify(x).includes(subject));
            });
        }
    }
    for (const s of Object.values(keep)) await s.close();
}

forEachApp(async (app) => {
    for (const [name, part] of Object.entries({win, reply, cancel, taken, files, select, strip, leave, del})) {
        if (!PARTS.includes(name)) continue;
        const t0 = Date.now();
        await part(app).catch((e) => console.log(`PART ${name} ${app.name} FAILED: ${e.stack}`));
        console.log(`PART ${name} ${app.name}: ${Math.round((Date.now() - t0) / 1000)} s`);
    }
});
