// U37 on stable-3_5_0, chunk K2: the "Add discussion" window (Fields, Rules 6, 7, 7a, 7e, 8, 8a, 9, 11;
// register A11, A38, A41, A42; td7, td10, td13, td14, td17). OJS, OMP and OPS.
//
// Re-run, from the repo root, per app (the 3.5 probe servers up, harness.md "The stable lines"):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U37-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 [PART=w,r,t,v,u,c,p,l] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K2/check.js
//
// Run it twice (PROBE_RUN=s1, then s2). It reads no file another script writes; its helpers are
// ../W1/lib.js. Each part seeds a scratch context of its own (tag u37sk2) and touches nothing else.
// No assertions: each screen is saved with screen() as <part>-<nn>-<name>-<run>-<app>.json, what the
// part read is in <part>-facts-<run>-<app>.json, and a step that throws is listed under `errors`.
//
// Parts (all when PART is not set):
//   w  who is offered and what the window holds, per stage and per permission level; "Update
//      discussion" against "Add discussion" for the same person (Rules 6, 7, 7a, 7e; Fields).
//   r  what "OK" refuses, as each permission level, the message box's buttons, the save (8, 8a, 11a, 11b).
//   t  the message box's other buttons ("Insert Tag", "Source code", "Fullscreen") and a picture uploaded
//      through "Insert/edit image", as the Section Editor and as the Author; a predefined message
//      through a refusal and a "Close".
//   v  the same window at step 3 of a Reviewer's review form: refusals, ways out, the row left (OJS, OMP).
//   u  the "—" row while the window is open and after each way of leaving it (9, 11c, A11, A38).
//   c  what becomes of the row "Cancel" leaves when its page is left, and of a discussion saved from that
//      row: the window's script asks for the row's deletion once more as the page unloads (A38).
//   p  the browser's leave-page prompt (11d).
//   l  subjects of 255, 256 and 300 characters (A41).
const {forEachApp, launch, signIn, screen, record, idle, tag, loc, note, serverLog} = require('../../../probe');
const L = require('../W1/lib.js');

const PARTS = (process.env.PART || 'w,r,t,v,u,c,p,l').split(',');
const {sleep, flat} = L;
const DASH = '—';

const cancelLink = (page) => L.queryForm(page).locator('a.cancelButton, a[id^="cancelFormButton"]').last();
const windowOf = (page) => page.locator('[role="dialog"]').filter({has: page.locator('form#queryForm')}).last();
const closeControl = (page) => windowOf(page).getByRole('button', {name: 'Close', exact: true}).first();
const subjectBox = (page) => L.queryForm(page).locator('input[name="subject"]');
const formOpen = async (page) => (await page.locator('form#queryForm:visible').count()) > 0;

/** A recorder for one part: numbered snapshots, facts, steps that never throw. */
function recorder(part) {
    const facts = {part, errors: []};
    let n = 0;
    const R = {
        facts,
        async snap(page, name) {
            n += 1;
            const file = `${part}-${String(n).padStart(2, '0')}-${name}`;
            const data = await screen(page);
            record(file, data);
            return {file, notices: data.notices};
        },
        async step(name, fn) {
            try {
                const out = await fn();
                if (out !== undefined) facts[name] = out;
                console.log(`[${part}] ${name}: ${JSON.stringify(out === undefined ? 'done' : out).slice(0, 1200)}`);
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
    return R;
}

/** A browser signed in as `username`: what it asked (`dialogs`), what its window sent (`sent`), and the next answer (`answer`). */
async function person(app, username, ctxPath) {
    const b = await launch(app);
    const s = {...b, dialogs: [], sent: [], answer: 'accept', leave: 'accept'};
    b.page.on('dialog', (d) => {
        const answer = d.type() === 'beforeunload' ? s.leave : s.answer;
        s.dialogs.push({type: d.type(), message: d.message(), answered: answer});
        (answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
    });
    b.page.on('response', async (r) => {
        const hit = /queries-?grid[^/]*\/(add-?query|edit-?query|update-?query|delete-?query)/i.exec(r.url());
        if (!hit) return;
        const row = {op: hit[1], status: r.status(), json: null};
        s.sent.push(row);
        const body = await r.text().catch(() => null);
        if (body == null) return;
        try {
            row.json = JSON.parse(body).status;
        } catch {
            row.json = `not JSON: ${flat(body, 160)}`;
        }
    });
    await signIn(b.page, username, {contextPath: ctxPath});
    return s;
}

/** Press "OK" alone. Reads what was sent, what the window says, and what its boxes hold. */
async function ok(R, s, name) {
    const n = s.sent.length, d = s.dialogs.length, page = s.page;
    const button = L.queryForm(page).locator('button[type="submit"], button.submitFormButton').last();
    if (await button.isDisabled()) return {file: (await R.snap(page, name)).file, okGreyed: true, ...(await state(page))};
    await button.click();
    await sleep(1500);
    await idle(page);
    await sleep(1200);
    const {file, notices} = await R.snap(page, name);
    const out = {file, sent: s.sent.slice(n), asked: s.dialogs.slice(d), notices, open: await formOpen(page)};
    if (out.open) Object.assign(out, await state(page));
    return out;
}

/**
 * The open window as data, in one read: L.readForm waits out 30 s for each notice that is not there.
 * `errors` are the marks under a box as "{the box's label} › {text}"; `notice` is the block on top.
 */
async function readWin(page) {
    const form = L.queryForm(page);
    const message = await L.readMessage(page, form).catch(() => null);
    const read = await form.evaluate((f) => {
        const vis = (n) => !!n && n.offsetParent !== null && getComputedStyle(n).visibility !== 'hidden';
        const t = (n) => (n ? n.innerText.replace(/\s+/g, ' ').trim() : null);
        const dlg = f.closest('[role="dialog"]');
        const all = (sel) => [...f.querySelectorAll(sel)].filter(vis);
        const template = f.querySelector('select[name="template"]');
        const button = f.querySelector('button[type="submit"], button.submitFormButton');
        const notice = f.querySelector('[id^="queryFormNotification"]');
        const attached = f.querySelector('[id^="component-grid-files-query-querynotefilesgrid"]');
        return {
            title: t(dlg && dlg.querySelector('h1, h2, .pkpModal__title')),
            boxes: [...f.querySelectorAll('label')].filter((l) => l.querySelector('input[type="checkbox"]')).map((l) => `${l.querySelector('input').checked ? '[x]' : '[ ]'} ${t(l)}`),
            template: template ? {lines: [...template.options].map((o) => o.text.trim()), chosen: template.selectedOptions[0] && template.selectedOptions[0].text.trim()} : null,
            subject: f.querySelector('input[name="subject"]').value,
            errors: all('label.error').map((e) => `${t((e.closest('.section') || f).querySelector('label:not(.error)'))} › ${t(e)}`),
            notice: notice && vis(notice) ? t(notice) : null,
            timeLine: all('.sub_label').map(t).find((x) => /minutes/.test(x)) || null,
            files: t(attached),
            buttons: all('.formButtons a, .formButtons button').map(t).filter(Boolean),
            spinner: all('.formButtons .pkp_spinner.is_visible').length,
            okGreyed: button.disabled,
            text: t(f),
        };
    });
    return {...read, message};
}

/** The parts of the open window a refusal can change. */
async function state(page) {
    const {title, boxes, subject, message, errors, notice, template, files, spinner, okGreyed} = await readWin(page);
    return {title, boxes, subject: subject.length > 60 ? `${subject.length} characters` : subject, message, errors, notice, chosen: template && template.chosen, files, spinner, okGreyed};
}

/** The list as the page shows it now: each row's cells, and how many rows are named "—". */
async function list(page) {
    const g = await L.readGrid(page);
    if (!g.present) return {present: false};
    const names = g.rows.map((r) => r.cells[0].replace(/^Settings\s*/, ''));
    return {names: names.map((x) => (x.length > 60 ? `${x.length} characters` : x)), dashes: names.filter((x) => x === DASH).length, from: g.rows.map((r) => r.cells[1]), rows: g.rows.length};
}

const dashRow = (page) => L.gridRows(page).filter({hasText: DASH}).last();

/** The last "—" row's strip: its links. */
async function dashStrip(page) {
    const row = dashRow(page);
    if (!(await row.count())) return {row: false};
    if (!(await row.locator('a.show_extras, a.hide_extras').count())) return {row: true, arrow: false};
    if (await row.locator('a.show_extras').count()) await row.locator('a.show_extras').first().click();
    await sleep(500);
    const strip = row.locator('xpath=following-sibling::tr[1]');
    return {row: true, arrow: true, actions: (await strip.locator('a:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean)};
}

/** The scratch context and its people, by app. */
async function world(app) {
    const isOPS = app.name === 'ops', isOJS = app.name === 'ojs';
    const t = tag('u37sk2');
    const defs = {
        mgr: ['Mona', 'Manager', ['manager']],
        se1: ['Sena', 'Sectioned', ['sectionEditor']],
        se2: ['Sven', 'Second', ['sectionEditor']],
        se3: ['Stan', 'Stranger', ['sectionEditor']],
        ms: ['Mara', 'Managersection', ['manager', 'sectionEditor']],
        au: ['Aura', 'Author', ['author']],
        ...(isOPS
            ? {mg2: ['Milo', 'Assignedmanager', ['manager']], tw: ['Tova', 'Twolevels', ['sectionEditor', 'author']], db: ['Dora', 'Double', ['sectionEditor', 'author']]}
            : {
                  ed: ['Edna', 'Editor', ['editor']],
                  ed2: ['Egon', 'Unassigned', ['editor']],
                  pe: ['Petra', 'Production', ['productionEditor']],
                  ce: ['Cora', 'Copyeditor', ['copyeditor', 'layoutEditor']],
                  tw: ['Tova', 'Twolevels', ['sectionEditor', 'copyeditor']],
                  db: ['Dora', 'Double', ['layoutEditor', 'proofreader']],
                  tr: ['Tess', 'Translator', ['author', 'translator']],
                  fu: ['Fay', 'Funding', ['funding']],
                  rv: ['Rita', 'Reviewer', ['externalReviewer']],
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
    let n = 0;
    const DEC = {submission: [], review: ['sendExternalReview'], copyediting: L.TO_COPYEDITING, production: L.TO_PRODUCTION};
    const seed = (stage, assign, extra = {}) => {
        n += 1;
        return app.api.createSubmission({
            tag: `${t}n${n}`, context: ctx.path, submitter: people.au.username, title: `Submission ${t}n${n}`,
            participants: assign.map(([k, role]) => ({username: people[k].username, role})),
            ...(isOPS ? {} : {decisions: DEC[stage]}), ...extra,
        });
    };
    /** Open the stage as `key`: the Author's side goes through My Submissions. */
    const go = (page, key, sub, stage) => {
        const author = ['au', 'tr'].includes(key);
        const menu = isOPS ? (author ? 'publication_discussions' : 'workflow_5') : stage === 'review' ? `workflow_3_${sub.reviewRounds[0].id}` : L.MENU_KEY[stage];
        return L.openStage(page, app, ctx.path, sub.submissionId, menu, {view: author ? 'mySubmissions' : 'editorial'});
    };
    const as = (key) => person(app, people[key].username, ctx.path);
    /** The list loaded again without leaving the page: another entry of the window's side menu, then the stage's. */
    const hop = async (page, key, stage) => {
        const label = {submission: 'Submission', copyediting: 'Copyediting', production: 'Production'}[stage];
        const [away, back] = isOPS ? ['Galleys', key === 'au' ? 'Discussions' : 'Production'] : [stage === 'submission' ? 'Production' : 'Submission', label];
        for (const name of [away, back]) {
            await page.getByRole('treeitem', {name, exact: true}).getByRole('link').first().click();
            await sleep(700);
            await idle(page);
        }
        await L.grid(page).waitFor({timeout: 45_000});
        await idle(page);
        await sleep(400);
    };
    /** How many rows named "—" a manager's fresh load of the list shows. */
    const watcher = async (key = 'mgr') => {
        const b = await as(key);
        return {count: async (sub, stage) => (await go(b.page, key, sub, stage), (await list(b.page)).dashes), list: async (sub, stage) => (await go(b.page, key, sub, stage), list(b.page)), close: b.close, page: b.page};
    };
    /** The deletions the server was asked for on this context since a mark. */
    const log = serverLog(app);
    const deletions = (from) => log.requests(from, {only: `/${ctx.path}/`}).filter((r) => /delete-query/.test(r.path)).map((r) => r.status);
    return {hop, watcher, log, deletions, app, isOPS, isOJS, t, path: ctx.path, people, seed, go, as, stages: isOPS ? ['production'] : ['submission', 'review', 'copyediting', 'production']};
}

// ---------------------------------------------------------------------------------------------
async function w(app) {
    const R = recorder('w'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const has = (k) => !!people[k];
    const assign = {
        submission: [['se1', 'sectionEditor'], ['se2', 'sectionEditor'], ['ms', 'sectionEditor'], ['tw', 'sectionEditor'], ['ed', 'editor'], ['tr', 'translator'], ['fu', 'funding'], ['ge', 'guestEditor'], ['ce', 'copyeditor']],
        production: [['se1', 'sectionEditor'], ['se2', 'sectionEditor'], ['ms', 'sectionEditor'], ['tw', 'sectionEditor'], ['ed', 'editor'], ['pe', 'productionEditor'], ['db', 'layoutEditor'], ['db', 'proofreader'], ['ge', 'guestEditor'], ['tr', 'translator']],
    };
    assign.review = assign.submission;
    assign.copyediting = [['ce', 'copyeditor'], ...assign.submission.filter(([k]) => !['ce', 'tw'].includes(k)), ['tw', 'copyeditor'], ['pe', 'productionEditor']];
    if (W.isOPS) assign.production = [['se1', 'sectionEditor'], ['se2', 'sectionEditor'], ['ms', 'sectionEditor'], ['tw', 'sectionEditor'], ['mg2', 'manager'], ['db', 'sectionEditor'], ['db', 'author']];
    const subs = {};
    for (const stage of W.stages) {
        const T = (title, creator, participants) => ({title, creator: people[creator].username, participants: participants.map((k) => people[k].username)});
        subs[stage] = await W.seed(stage, assign[stage].filter(([k]) => has(k)), {
            tasks: [T('Manager wrote', 'mgr', ['mgr', 'se1', 'au']), T('Author wrote', 'au', ['au', 'se1'])],
            ...(stage === 'review' ? {reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), reviewers: [{username: people.rv.username, status: 'accepted'}]}]} : {}),
        });
    }
    const viewers = {
        submission: ['mgr', 'admin', 'ed', 'ed2', 'se1', 'ge', 'ms', 'tw', 'fu', 'au', 'tr'],
        review: ['mgr', 'se1', 'fu', 'au'],
        copyediting: ['mgr', 'se1', 'ce', 'tw', 'pe', 'au'],
        production: ['mgr', 'admin', 'ed', 'pe', 'mg2', 'se1', 'ms', 'tw', 'db', 'au'],
    };
    const keys = [...new Set(W.stages.flatMap((s) => viewers[s]))].filter(has);
    for (const key of keys) {
        const s = await W.as(key);
        for (const stage of W.stages.filter((x) => viewers[x].includes(key))) {
            await R.step(`${stage} ${key}`, async () => {
                await W.go(s.page, key, subs[stage], stage);
                const behind = await R.snap(s.page, `${stage}-${key}-page`);
                await L.openAdd(s.page);
                const {file} = await R.snap(s.page, `${stage}-${key}-add`);
                const read = await readWin(s.page);
                const out = {file, behind: behind.file, title: read.title, boxes: read.boxes, template: read.template, timeLine: read.timeLine, buttons: read.buttons, text: read.text};
                await closeControl(s.page).click();
                await sleep(1200);
                await idle(s.page);
                // "Update discussion", for whoever is offered "Edit" on either seeded discussion.
                for (const subject of ['Manager wrote', 'Author wrote']) {
                    const row = L.gridRow(s.page, subject);
                    if (!(await row.count())) continue;
                    const {actions} = await L.rowActions(s.page, subject);
                    if (!actions.includes('Edit')) {
                        (out.noEdit = out.noEdit || []).push(subject);
                        continue;
                    }
                    await L.openEdit(s.page, subject);
                    const shot = await R.snap(s.page, `${stage}-${key}-edit-${subject.split(' ')[0]}`);
                    const r = await readWin(s.page);
                    const names = (b) => b.map((x) => x.slice(4)).sort().join(' | ');
                    out[`edit ${subject}`] = {file: shot.file, title: r.title, boxes: r.boxes, sameOffered: names(r.boxes) === names(read.boxes), subject: r.subject, message: r.message, timeLine: r.timeLine};
                    await closeControl(s.page).click();
                    await sleep(1200);
                    await idle(s.page);
                }
                return out;
            });
        }
        await s.close();
    }
    // The reviewer's window at step 3 of the review form.
    if (!W.isOPS) {
        const s = await W.as('rv');
        await R.step('review rv', async () => {
            await L.reviewerStep3(s.page, app, W.path, subs.review.submissionId);
            await L.openAdd(s.page);
            const {file} = await R.snap(s.page, 'review-rv-add');
            const read = await readWin(s.page);
            return {file, title: read.title, boxes: read.boxes, template: read.template, timeLine: read.timeLine, buttons: read.buttons, text: read.text};
        });
        await s.close();
    }
}

// ---------------------------------------------------------------------------------------------
async function r(app) {
    const R = recorder('r'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const stage = W.isOPS ? 'production' : 'copyediting';
    const sub = await W.seed(stage, [['se1', 'sectionEditor'], ['se2', 'sectionEditor'], ...(W.isOPS ? [] : [['ce', 'copyeditor']])]);
    R.facts.submission = sub.submissionId;
    for (const key of ['se1', 'mgr', 'admin', ...(W.isOPS ? [] : ['ce']), 'au']) {
        const s = await W.as(key), page = s.page, me = people[key].name;
        const other = key === 'se1' ? people.se2.name : people.se1.name;
        const third = key === 'au' ? people.se2.name : people.au.name;
        const open = async () => {
            await W.go(page, key, sub, stage);
            return L.openAdd(page);
        };
        const set = async (subject, message) => {
            if (subject != null) await subjectBox(page).fill(subject);
            if (message != null) await L.replaceMessage(page, L.queryForm(page), message);
        };
        await R.step(`${key} both empty`, async () => {
            await open();
            return ok(R, s, `${key}-both-empty`);
        });
        await R.step(`${key} subject only`, async () => {
            await set(`Subject of ${key}`, null);
            return ok(R, s, `${key}-subject-only`);
        });
        await R.step(`${key} message only`, async () => {
            await set('', `Message of ${key}`);
            return ok(R, s, `${key}-message-only`);
        });
        await R.step(`${key} only oneself`, async () => {
            await set(`Subject of ${key}`, null);
            return ok(R, s, `${key}-only-oneself`);
        });
        await R.step(`${key} pressed again`, () => ok(R, s, `${key}-pressed-again`));
        await R.step(`${key} one other alone`, async () => {
            await L.tick(page, other);
            await L.tick(page, me, false);
            return {before: await L.boxes(page), ...(await ok(R, s, `${key}-one-other-alone`))};
        });
        await R.step(`${key} nobody`, async () => {
            await L.tick(page, me, false);
            return {before: await L.boxes(page), ...(await ok(R, s, `${key}-nobody`))};
        });
        if (key === 'se1') {
            await R.step('se1 spaces for subject', async () => {
                await L.tick(page, other);
                await set('   ', null);
                return ok(R, s, 'se1-spaces-subject');
            });
            await R.step('se1 no message, two ticked', async () => {
                await L.tick(page, other);
                await set('Two ticked, no message', '');
                return ok(R, s, 'se1-no-message-two-ticked');
            });
            await R.step('se1 message typed then emptied', async () => {
                await L.tick(page, other);
                await set('Message emptied again', 'Typed');
                await subjectBox(page).focus();
                await sleep(500);
                await L.replaceMessage(page, L.queryForm(page), '');
                await subjectBox(page).focus();
                await sleep(800);
                const {errors} = await state(page);
                return {errorsBeforeOk: errors, ...(await ok(R, s, 'se1-message-emptied'))};
            });
            await R.step('se1 spaces for message', async () => {
                if (!(await formOpen(page))) await open();
                await L.tick(page, other);
                await set('Spaces in the message', '   ');
                const out = await ok(R, s, 'se1-spaces-message');
                if (out.open) return out;
                const dlg = await L.openDiscussion(page, 'Spaces in the message');
                out.window = dlg && (await L.readDiscussion(page, dlg)).notes;
                await R.snap(page, 'se1-spaces-message-window');
                return out;
            });
            await R.step('se1 a file through a refusal', async () => {
                await open();
                await set('With a file', 'A file is attached');
                const up = await L.uploadInForm(page, L.queryForm(page), 'article.pdf');
                return {uploaded: up.gridAfter, ...(await ok(R, s, 'se1-file-refused'))};
            });
        }
        await R.step(`${key} two others without oneself`, async () => {
            if (!(await formOpen(page))) await open();
            const subject = `Without ${key}`;
            await set(subject, `Message without ${key}`);
            await L.tick(page, other);
            await L.tick(page, third);
            await L.tick(page, me, false);
            const since = new Date();
            const out = {before: await L.boxes(page), ...(await ok(R, s, `${key}-two-others`)), samePage: await list(page)};
            await W.go(page, key, sub, stage);
            out.reloaded = await list(page);
            await R.snap(page, `${key}-two-others-reloaded`);
            const m = await W.as('mgr');
            await W.go(m.page, 'mgr', sub, stage);
            out.managerList = await list(m.page);
            const dlg = await L.openDiscussion(m.page, subject);
            if (dlg) out.window = (await L.readDiscussion(m.page, dlg)).participants;
            await R.snap(m.page, `${key}-two-others-window`);
            await m.close();
            out.mails = {};
            for (const n of [other, third, me]) {
                const p = Object.values(people).find((x) => x.name === n);
                if (p.mail) out.mails[n] = (await L.mailbox(app, p.mail, subject, {n: n === me ? 0 : 1, page})).length;
            }
            out.since = since.toISOString();
            return out;
        });
        await R.step(`${key} saved with oneself`, async () => {
            await open();
            await set(`With ${key}`, `Message with ${key}`);
            await L.tick(page, other);
            const out = {...(await ok(R, s, `${key}-saved`)), samePage: await list(page)};
            const p = Object.values(people).find((x) => x.name === other);
            const o = await person(app, p.username, W.path);
            out.tasksOfOther = (await L.tasksRows(o.page, app, W.path)).rows.filter((x) => JSON.stringify(x).includes(`With ${key}`));
            await o.close();
            return out;
        });
        if (key === 'se1') {
            await R.step('toolbar', async () => {
                await open();
                const form = L.queryForm(page);
                const id = await L.editorId(page, form);
                const out = {buttons: await form.locator('.tox-tbtn').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || b.title))};
                const html = () => page.evaluate((i) => window.tinymce.get(i).getContent(), id);
                await L.replaceMessage(page, form, 'Plain words');
                for (const name of ['Bold', 'Italic', 'Underline']) {
                    const b = form.locator(`.tox-tbtn[aria-label="${name}"]`).first();
                    if (!(await b.count())) continue;
                    await page.frameLocator(`#${id}_ifr`).locator('body').press('ControlOrMeta+a');
                    await b.click();
                    out[name] = await html();
                }
                for (const b of await form.locator('.tox-tbtn').all()) {
                    const name = (await b.getAttribute('aria-label')) || '';
                    if (!/link|image|upload/i.test(name) || (await b.isDisabled())) continue;
                    await b.click();
                    await sleep(700);
                    const dlg = page.locator('.tox-dialog:visible').last();
                    out[name] = (await dlg.count()) ? flat(await dlg.innerText(), 200) : 'no window';
                    await R.snap(page, `toolbar-${name.replace(/\W+/g, '-')}`);
                    if (await dlg.count()) await dlg.getByRole('button', {name: 'Cancel', exact: true}).click().catch(() => {});
                    await sleep(400);
                }
                await loc(page, 'Add discussion: the message box buttons', form.locator('.tox-tbtn'));
                await loc(page, 'Add discussion: "Cancel"', cancelLink(page));
                await loc(page, 'Add discussion: the window\'s "Close"', closeControl(page));
                await subjectBox(page).fill('Formatted');
                await L.tick(page, other);
                out.save = await ok(R, s, 'formatted-saved');
                return out;
            });
        }
        await s.close();
    }
}

// ---------------------------------------------------------------------------------------------
async function t(app) {
    const R = recorder('t'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const stage = W.isOPS ? 'production' : 'submission';
    const sub = await W.seed(stage, [['se1', 'sectionEditor'], ['se2', 'sectionEditor']]);
    for (const key of ['se1', 'au']) {
        const s = await W.as(key), page = s.page;
        await W.go(page, key, sub, stage);
        await L.openAdd(page);
        const form = L.queryForm(page);
        const id = await L.editorId(page, form);
        const button = (name) => form.locator(`.tox-tbtn[aria-label="${name}"]`).first();
        const boxWindow = () => page.locator('.tox-dialog:visible').last();
        for (const name of ['Insert Tag', 'Source code', 'Fullscreen']) {
            await R.step(`${key} ${name}`, async () => {
                const before = await page.evaluate((i) => window.tinymce.get(i).getContent(), id);
                const d = s.dialogs.length;
                await button(name).click();
                await sleep(1200);
                const {file, notices} = await R.snap(page, `${key}-${name.replace(/\W+/g, '-')}`);
                const out = {file, notices, asked: s.dialogs.slice(d), window: (await boxWindow().count()) ? flat(await boxWindow().innerText(), 300) : null, menu: flat(await page.locator('.tox-menu:visible').allInnerTexts().then((x) => x.join(' | ')), 200), fullscreen: await page.locator('.tox-fullscreen').count(), changed: before !== (await page.evaluate((i) => window.tinymce.get(i).getContent(), id))};
                if (name === 'Fullscreen') await button(name).click();
                else if (out.window) await boxWindow().getByRole('button', {name: /^(Cancel|Close)$/}).last().click();
                await sleep(500);
                return out;
            });
        }
        await R.step(`${key} picture`, async () => {
            await button('Insert/edit image').click();
            await boxWindow().waitFor({timeout: 10_000});
            await boxWindow().getByRole('tab', {name: 'Upload', exact: true}).click();
            const up = page.waitForResponse((r) => /_uploadPublicFile/.test(r.url()), {timeout: 20_000}).catch(() => null);
            await boxWindow().locator('input[type="file"]').setInputFiles(L.fx('profile-image-400.png'));
            const r = await up;
            await sleep(1500);
            const {file, notices} = await R.snap(page, `${key}-picture`);
            const out = {file, notices, upload: r && r.status(), window: (await boxWindow().count()) ? flat(await boxWindow().innerText(), 300) : null};
            await boxWindow().getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(800);
            await subjectBox(page).fill(`Picture by ${key}`);
            await L.tick(page, people.se2.name);
            out.save = await ok(R, s, `${key}-picture-saved`);
            const dlg = await L.openDiscussion(page, `Picture by ${key}`);
            out.shown = dlg && (await dlg.locator(`${L.notesGridSel} img`).evaluateAll((is) => is.map((x) => ({width: x.naturalWidth, src: x.getAttribute('src').slice(-60)}))));
            return out;
        });
        if (key === 'se1') {
            await R.step('se1 predefined message, refused, then changed and closed', async () => {
                await W.go(page, key, sub, stage);
                await L.openAdd(page);
                const choose = async () => {
                    await L.queryForm(page).locator('select[name="template"]').selectOption({index: 1});
                    await sleep(1500);
                    await idle(page);
                };
                await choose();
                const chosen = await state(page);
                const refused = await ok(R, s, 'se1-predefined-refused');
                await choose();
                const d = s.dialogs.length;
                s.answer = 'dismiss';
                await closeControl(page).click();
                await sleep(1200);
                const out = {chosen, refused, close: {asked: s.dialogs.slice(d), open: await formOpen(page)}};
                s.answer = 'accept';
                await closeControl(page).click();
                await sleep(1200);
                return out;
            });
        }
        await s.close();
    }
}

// ---------------------------------------------------------------------------------------------
async function v(app) {
    if (app.name === 'ops') return;
    const R = recorder('v'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const seed = () => W.seed('review', [['se1', 'sectionEditor']], {reviewRounds: [{...(W.isOJS ? {} : {stage: 'external'}), reviewers: [{username: people.rv.username, status: 'accepted'}]}]});
    const mgr = await W.watcher('mgr');
    const sub = await seed();
    const s = await W.as('rv'), page = s.page;
    const go = (on) => L.reviewerStep3(page, app, W.path, on.submissionId);
    await R.step('refusals', async () => {
        await go(sub);
        await L.openAdd(page);
        const out = {empty: await ok(R, s, 'rv-both-empty')};
        await subjectBox(page).fill('Reviewer asks');
        out.subjectOnly = await ok(R, s, 'rv-subject-only');
        await L.replaceMessage(page, L.queryForm(page), 'Message of the reviewer');
        await L.tick(page, people.se1.name);
        await L.tick(page, people.rv.name, false);
        out.oneOtherAlone = await ok(R, s, 'rv-one-other-alone');
        await L.tick(page, people.se1.name);
        out.saved = await ok(R, s, 'rv-saved');
        out.list = await list(page);
        out.managerSees = await mgr.list(sub, 'review');
        return out;
    });
    for (const way of ['close', 'cancel']) {
        await R.step(`subject ${way}`, async () => {
            const on = await seed();
            await go(on);
            await L.openAdd(page);
            await subjectBox(page).fill('Unsaved subject');
            await subjectBox(page).press('Tab');
            const d = s.dialogs.length;
            await (way === 'close' ? closeControl(page) : cancelLink(page)).click();
            await sleep(1500);
            const {file} = await R.snap(page, `rv-subject-${way}`);
            const out = {file, asked: s.dialogs.slice(d).map((x) => x.message), open: await formOpen(page), managerSees: await mgr.count(on, 'review')};
            if (way === 'cancel') {
                // The reviewer's own list in a second browser, the first page kept open.
                const b = await W.as('rv');
                await L.reviewerStep3(b.page, app, W.path, on.submissionId);
                Object.assign(out, {own: await list(b.page), strip: await dashStrip(b.page), row: (await R.snap(b.page, 'rv-row-left')).file});
                await dashRow(b.page).locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Delete', exact: true}).click();
                await sleep(1000);
                const confirm = await L.readConfirm(b.page);
                if (confirm) await confirm.dlg.getByRole('button', {name: 'OK', exact: true}).click();
                await sleep(1500);
                out.deleted = {confirm: confirm && confirm.text, own: (await list(b.page)).dashes, managerSees: await mgr.count(on, 'review')};
                await b.close();
            }
            return out;
        });
    }
    await s.close();
    await mgr.close();
}

// ---------------------------------------------------------------------------------------------
async function u(app) {
    const R = recorder('u'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const stage = W.isOPS ? 'production' : 'copyediting';
    const assign = [['se1', 'sectionEditor'], ['se2', 'sectionEditor'], ...(W.isOPS ? [['mg2', 'manager']] : [['ce', 'copyeditor'], ['ed', 'editor']])];
    const watchers = ['mgr', 'admin', W.isOPS ? 'mg2' : 'ed', 'se2', 'au', ...(W.isOPS ? [] : ['ce'])];

    // While the window is open: who sees the "—" row.
    const sub = await W.seed(stage, assign);
    const s = await W.as('se1');
    await R.step('open window, others look', async () => {
        await W.go(s.page, 'se1', sub, stage);
        const out = {before: await list(s.page)};
        await L.openAdd(s.page);
        out.ownPageBehind = await list(s.page);
        for (const k of watchers) {
            const b = await W.as(k);
            await W.go(b.page, k, sub, stage);
            out[k] = {...(await list(b.page)), strip: await dashStrip(b.page)};
            await R.snap(b.page, `while-open-${k}`);
            await b.close();
        }
        const again = await W.as('se1');
        await W.go(again.page, 'se1', sub, stage);
        out.se1OtherBrowser = {...(await list(again.page)), strip: await dashStrip(again.page)};
        await again.close();
        await closeControl(s.page).click();
        await sleep(1500);
        await idle(s.page);
        out.afterClose = await list(s.page);
        await W.go(s.page, 'se1', sub, stage);
        out.afterCloseReload = await list(s.page);
        return out;
    });

    // Every way out. Each on a submission's list of its own per person, counted before and after.
    const ways = {
        cancel: (page) => cancelLink(page).click(),
        close: (page) => closeControl(page).click(),
        escape: (page) => page.keyboard.press('Escape'),
    };
    const changes = {
        untouched: async () => {},
        subject: async (page) => {
            await subjectBox(page).fill('Unsaved subject');
            await subjectBox(page).press('Tab');
            await subjectBox(page).focus();
        },
        subjectStillTyping: async (page) => {
            await subjectBox(page).click();
            await page.keyboard.type('Still typing');
        },
        messageOnly: async (page) => {
            await L.typeMessage(page, L.queryForm(page), 'Only the message was typed');
        },
        tickOnly: async (page, key) => {
            await L.tick(page, key === 'se1' ? people.se2.name : people.se1.name);
        },
        refused: async (page) => {
            await subjectBox(page).fill('Refused subject');
            await L.typeMessage(page, L.queryForm(page), 'Refused message');
            return L.pressOk(page);
        },
        refusedThenTyped: async (page) => {
            await subjectBox(page).fill('Refused subject');
            await L.typeMessage(page, L.queryForm(page), 'Refused message');
            await L.pressOk(page);
            await subjectBox(page).fill('Refused, then changed');
            await subjectBox(page).press('Tab');
            await subjectBox(page).focus();
        },
    };
    const leave = async (b, key, target, change, way) => {
        const page = b.page;
        const out = {before: await look(key).count(target, stage)};
        await W.go(page, key, target, stage);
        await L.openAdd(page);
        await changes[change](page, key);
        await sleep(400);
        const d = b.dialogs.length, n = b.sent.length;
        if (way !== 'cancel') {
            b.answer = 'dismiss';
            await ways[way](page);
            await sleep(1500);
            out.first = {asked: b.dialogs.slice(d), sent: b.sent.slice(n), open: await formOpen(page)};
            if (out.first.open) {
                const st = await state(page);
                out.first.holds = {subject: st.subject, message: st.message, boxes: st.boxes};
                b.answer = 'accept';
                const d2 = b.dialogs.length;
                await ways[way](page);
                await sleep(1500);
                out.second = {asked: b.dialogs.slice(d2), open: await formOpen(page)};
            }
        } else {
            await ways.cancel(page);
            await sleep(1500);
        }
        await idle(page);
        const {file, notices} = await R.snap(page, `${key}-${change}-${way}`);
        Object.assign(out, {file, notices, asked: b.dialogs.slice(d).map((x) => x.message), sent: b.sent.slice(n), open: await formOpen(page), samePage: (await list(page)).dashes});
        out.managerSees = (await look(key).count(target, stage)) - out.before;
        const mark = W.log.mark();
        b.leave = 'accept';
        await W.go(page, key, target, stage);
        out.ownAfterReload = (await list(page)).dashes;
        out.managerAfterReload = (await look(key).count(target, stage)) - out.before;
        out.deletionsOnReload = W.deletions(mark);
        return out;
    };
    const mgr = await W.watcher('mgr'), adm = await W.watcher('admin');
    const look = (key) => (key === 'mgr' ? adm : mgr);
    const target = await W.seed(stage, assign);
    for (const change of Object.keys(changes)) for (const way of Object.keys(ways)) await R.step(`se1 ${change} ${way}`, () => leave(s, 'se1', target, change, way));

    /** "Add discussion" and "Cancel", the page kept; the list loaded again in it. */
    const leaveDash = async (b, key, on) => {
        await W.go(b.page, key, on, stage);
        await L.openAdd(b.page);
        await cancelLink(b.page).click();
        await sleep(1200);
        await W.hop(b.page, key, stage);
        return list(b.page);
    };
    // The row left, for each person, and what each offers; the opener's page stays open meanwhile.
    const left = await W.seed(stage, assign);
    await R.step('row left, own page', async () => ({...(await leaveDash(s, 'se1', left)), strip: await dashStrip(s.page), ...(await R.snap(s.page, 'row-left-own-page'))}));
    for (const k of ['se1', ...watchers]) {
        await R.step(`row left ${k}`, async () => {
            const b = await W.as(k);
            await W.go(b.page, k, left, stage);
            const out = {...(await list(b.page)), strip: await dashStrip(b.page), ...(await R.snap(b.page, `row-left-${k}`))};
            await b.close();
            return out;
        });
    }
    const editDash = async (b, key, on, subject, how) => {
        const page = b.page;
        await dashStrip(page);
        await dashRow(page).locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
        await L.queryForm(page).waitFor({timeout: 45_000});
        await idle(page);
        await L.editorId(page, L.queryForm(page));
        const {file} = await R.snap(page, `${key}-dash-edit`);
        const out = {file, window: await state(page)};
        if (how === 'close') {
            await closeControl(page).click();
            await sleep(1500);
        } else {
            await subjectBox(page).fill(subject);
            await L.typeMessage(page, L.queryForm(page), `Message for ${subject}`);
            await L.tick(page, key === 'se1' ? people.se2.name : people.se1.name);
            out.ok = await ok(R, b, `${key}-dash-edit-ok`);
        }
        out.samePage = await list(page);
        out.managerSees = await look(key).list(on, stage);
        return out;
    };
    const deleteDash = async (b, key, on) => {
        const page = b.page;
        const strip = await dashStrip(page);
        const before = (await list(page)).dashes;
        await dashRow(page).locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Delete', exact: true}).click();
        await sleep(1000);
        const confirm = await L.readConfirm(page);
        const {file} = await R.snap(page, `${key}-dash-delete`);
        if (confirm) await confirm.dlg.getByRole('button', {name: 'OK', exact: true}).click();
        await sleep(1500);
        await idle(page);
        return {before, strip, file, confirm: confirm && {text: confirm.text, buttons: confirm.buttons}, samePage: (await list(page)).dashes, managerSees: await look(key).count(on, stage)};
    };
    // The "—" name pressed, then "Edit" left with "Close", "Edit" and "OK", and "Delete".
    await R.step('dash name pressed', async () => {
        const b = await W.as('se1');
        await W.go(b.page, 'se1', left, stage);
        await dashRow(b.page).locator('td a:not(.show_extras):not(.hide_extras)').first().click();
        await sleep(2000);
        await idle(b.page);
        const {file} = await R.snap(b.page, 'dash-window');
        const dlg = L.queryWindow(b.page);
        const window = (await dlg.count()) ? await L.readDiscussion(b.page, dlg) : null;
        await b.close();
        return {file, window};
    });
    await R.step('se1 dash edit closed', () => editDash(s, 'se1', left, null, 'close'));
    await R.step('se1 dash edit saved', () => editDash(s, 'se1', left, 'Filled in later', 'ok'));
    const others = await W.seed(stage, assign);
    await R.step('se1 dash delete', async () => (await leaveDash(s, 'se1', others), deleteDash(s, 'se1', others)));
    const m2 = await W.as('mgr');
    await R.step("mgr deletes se1's dash", async () => {
        await leaveDash(s, 'se1', others);
        await W.go(m2.page, 'mgr', others, stage);
        return deleteDash(m2, 'mgr', others);
    });
    // The other levels: "Cancel" and "Close", and their own row's strip, "Edit" and "Delete".
    for (const k of ['mgr', 'admin', ...(W.isOPS ? [] : ['ed', 'ce']), 'au']) {
        const b = await W.as(k);
        const own = await W.seed(stage, assign);
        await R.step(`${k} subject close`, () => leave(b, k, own, 'subject', 'close'));
        await R.step(`${k} untouched cancel`, () => leave(b, k, own, 'untouched', 'cancel'));
        await R.step(`${k} subject cancel`, () => leave(b, k, own, 'subject', 'cancel'));
        const kept = await W.seed(stage, assign);
        await R.step(`${k} dash edit saved`, async () => (await leaveDash(b, k, kept), editDash(b, k, kept, `Filled in by ${k}`, 'ok')));
        const gone = await W.seed(stage, assign);
        await R.step(`${k} dash delete`, async () => (await leaveDash(b, k, gone), deleteDash(b, k, gone)));
        await b.close();
    }
    // A manager deletes the "—" row while its window is still being filled in.
    await R.step('deleted while open', async () => {
        const own = await W.seed(stage, assign);
        await W.go(s.page, 'se1', own, stage);
        await L.openAdd(s.page);
        await subjectBox(s.page).fill('Row deleted meanwhile');
        await L.typeMessage(s.page, L.queryForm(s.page), 'Typed while the manager deletes the row');
        await L.tick(s.page, people.se2.name);
        await W.go(m2.page, 'mgr', own, stage);
        const del = await deleteDash(m2, 'mgr', own);
        const out = {del, ok: await ok(R, s, 'deleted-while-open-ok')};
        s.answer = 'accept';
        await W.go(s.page, 'se1', own, stage);
        out.reloaded = await list(s.page);
        return out;
    });
    await m2.close();
    await mgr.close();
    await adm.close();
    await s.close();
}

// ---------------------------------------------------------------------------------------------
async function c(app) {
    const R = recorder('c'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const stage = W.isOPS ? 'production' : 'copyediting';
    const assign = [['se1', 'sectionEditor'], ['se2', 'sectionEditor']];
    const adm = await W.watcher('admin');
    const exits = {
        reload: (b) => b.page.reload().then(() => idle(b.page)),
        address: (b) => b.page.goto(app.url(`/index.php/${W.path}/en/user/profile`)).then(() => idle(b.page)),
        tabClosed: (b) => b.page.close(),
    };
    for (const key of ['se1', 'mgr']) {
        for (const [exit, go] of Object.entries(exits)) {
            // "Cancel", then the page is left: the manager's list before and after, three times.
            await R.step(`${key} cancel, ${exit}`, async () => {
                const tries = [];
                for (let i = 0; i < 3; i++) {
                    const b = await W.as(key), sub = await W.seed(stage, assign);
                    await W.go(b.page, key, sub, stage);
                    await L.openAdd(b.page);
                    await cancelLink(b.page).click();
                    await sleep(1500);
                    const before = await adm.count(sub, stage), mark = W.log.mark();
                    await go(b);
                    await sleep(2500);
                    tries.push({before, after: await adm.count(sub, stage), deletions: W.deletions(mark)});
                    await b.close();
                }
                return tries;
            });
            // The row "Cancel" left filled in with "Edit" and "OK" in the same page, then the page is left.
            await R.step(`${key} saved from the row, ${exit}`, async () => {
                const tries = [];
                for (let i = 0; i < 3; i++) {
                    const b = await W.as(key), page = b.page, sub = await W.seed(stage, assign);
                    await W.go(page, key, sub, stage);
                    await L.openAdd(page);
                    await cancelLink(page).click();
                    await sleep(1200);
                    await W.hop(page, key, stage);
                    await dashStrip(page);
                    await dashRow(page).locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
                    await L.queryForm(page).waitFor({timeout: 45_000});
                    await idle(page);
                    await L.editorId(page, L.queryForm(page));
                    await subjectBox(page).fill('Saved from the row');
                    await L.typeMessage(page, L.queryForm(page), 'Saved for good');
                    await L.tick(page, people.se2.name);
                    const saved = await ok(R, b, `${key}-saved-from-row-${exit}-${i}`);
                    const before = await adm.list(sub, stage), mark = W.log.mark();
                    await go(b);
                    await sleep(2500);
                    const after = await adm.list(sub, stage);
                    if (i === 0) await R.snap(adm.page, `${key}-saved-from-row-${exit}-after`);
                    tries.push({closed: !saved.open, before: before.names, after: after.names, deletions: W.deletions(mark)});
                    await b.close();
                }
                return tries;
            });
        }
    }
    await adm.close();
}

// ---------------------------------------------------------------------------------------------
async function p(app) {
    const R = recorder('p'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const stage = W.isOPS ? 'production' : 'submission';
    const kinds = {
        untouched: async () => {},
        typed: async (page) => {
            await subjectBox(page).fill('Unsaved subject');
            await subjectBox(page).press('Tab');
        },
        messageOnly: async (page) => {
            await L.typeMessage(page, L.queryForm(page), 'Only the message was typed');
            await subjectBox(page).focus();
        },
        refused: async (page) => {
            await subjectBox(page).fill('Refused subject');
            await L.typeMessage(page, L.queryForm(page), 'Refused message');
            await L.pressOk(page);
        },
    };
    const mgr = await W.watcher('mgr');
    for (const key of ['se1', 'au']) {
        const s = await W.as(key), page = s.page;
        for (const [kind, change] of Object.entries(kinds)) {
            if (key === 'au' && kind !== 'typed') continue;
            for (const exit of ['reload', 'address']) {
                await R.step(`${key} ${kind} ${exit}`, async () => {
                    const sub = await W.seed(stage, [['se1', 'sectionEditor'], ['se2', 'sectionEditor']]);
                    await W.go(page, key, sub, stage);
                    await L.openAdd(page);
                    await change(page);
                    await sleep(500);
                    const mark = W.log.mark();
                    const out = {before: await mgr.count(sub, stage)}, d = s.dialogs.length;
                    const go = () => (exit === 'reload' ? page.reload() : page.goto(app.url(`/index.php/${W.path}/en/user/profile`)));
                    s.leave = 'dismiss';
                    const stayed = await Promise.race([go().then(() => 'left', (e) => `stayed: ${String(e.message).split('\n')[0].slice(0, 80)}`), sleep(8000).then(() => 'stayed (no navigation in 8 s)')]);
                    out.afterStay = {asked: s.dialogs.slice(d), result: stayed, open: await formOpen(page)};
                    if (out.afterStay.open) out.afterStay.subject = await subjectBox(page).inputValue();
                    s.leave = 'accept';
                    if (stayed !== 'left') {
                        const d2 = s.dialogs.length;
                        await go().catch(() => {});
                        out.afterLeave = {asked: s.dialogs.slice(d2), open: await formOpen(page)};
                    }
                    await idle(page);
                    await sleep(1500);
                    out.deletions = W.deletions(mark);
                    out.managerSees = await mgr.count(sub, stage);
                    await W.go(page, key, sub, stage);
                    out.list = await list(page);
                    await R.snap(page, `${key}-${kind}-${exit}`);
                    return out;
                });
            }
        }
        await s.close();
    }
    await mgr.close();
}

// ---------------------------------------------------------------------------------------------
async function l(app) {
    const R = recorder('l'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const stage = W.isOPS ? 'production' : 'submission';
    const sub = await W.seed(stage, [['se1', 'sectionEditor'], ['se2', 'sectionEditor']]);
    const s = await W.as('se1'), page = s.page;
    const subjectOf = (n, c = 'x') => `S${n} ${c.repeat(n - String(n).length - 2)}`;
    await R.step('limit of the box', async () => {
        await W.go(page, 'se1', sub, stage);
        await L.openAdd(page);
        const out = {maxlength: await subjectBox(page).getAttribute('maxlength'), text: flat(await L.queryForm(page).innerText(), 900)};
        await closeControl(page).click();
        return out;
    });
    for (const [n, c] of [[255, 'x'], [255, 'é'], [256, 'x'], [300, 'x']]) {
        await R.step(`${n} ${c}`, async () => {
            await W.go(page, 'se1', sub, stage);
            const before = await list(page);
            await L.openAdd(page);
            await subjectBox(page).fill(subjectOf(n, c));
            await L.typeMessage(page, L.queryForm(page), `A subject of ${n} characters`);
            await L.tick(page, people.se2.name);
            const out = {before, ok: await ok(R, s, `subject-${n}-${c === 'x' ? 'plain' : 'accent'}`)};
            if (out.ok.open && n === 256) {
                out.again = await ok(R, s, 'subject-256-again');
                await subjectBox(page).fill('Shortened after the refusal');
                await subjectBox(page).press('Tab');
                await sleep(600);
                out.shortened = await ok(R, s, 'subject-256-shortened');
                const d = s.dialogs.length;
                await cancelLink(page).click();
                await sleep(1500);
                out.cancelled = {asked: s.dialogs.slice(d), open: await formOpen(page)};
            } else if (out.ok.open) {
                const d = s.dialogs.length;
                await closeControl(page).click();
                await sleep(1500);
                out.closed = {asked: s.dialogs.slice(d), open: await formOpen(page), sent: s.sent.slice(-1)};
            }
            out.samePage = await list(page);
            await W.go(page, 'se1', sub, stage);
            out.reloaded = await list(page);
            await R.snap(page, `subject-${n}-${c === 'x' ? 'plain' : 'accent'}-reloaded`);
            return out;
        });
    }
    await R.step('update to 256', async () => {
        await W.go(page, 'se1', sub, stage);
        await L.addDiscussion(page, {tickNames: [people.se2.name], subject: 'To be renamed', message: 'Short at first'});
        await L.openEdit(page, 'To be renamed');
        await subjectBox(page).fill(subjectOf(256));
        const out = {ok: await ok(R, s, 'update-256')};
        await W.go(page, 'se1', sub, stage);
        out.reloaded = await list(page);
        return out;
    });
    await s.close();
}

forEachApp(async (app) => {
    for (const [name, part] of Object.entries({w, r, t, v, u, c, p, l})) {
        if (!PARTS.includes(name)) continue;
        const t0 = Date.now();
        await part(app).catch((e) => console.log(`PART ${name} ${app.name} FAILED: ${e.stack}`));
        console.log(`PART ${name} ${app.name}: ${Math.round((Date.now() - t0) / 1000)} s`);
    }
});
