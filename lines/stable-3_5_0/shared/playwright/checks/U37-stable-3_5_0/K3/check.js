// U37 on stable-3_5_0, chunk K3: predefined messages and languages (Actors "Use a predefined message" and
// "Change the predefined messages"; Fields' drop-down; Rules 10 and 24; Settings bullet 1; register A39,
// A40; td15, td16, td34, td40). OJS, OMP and OPS.
//
// Re-run, from the repo root, per app (the 3.5 probe servers up, harness.md "The stable lines"):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U37-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 [PART=roles,adminonly,pick,save,emails,french] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/K3/check.js
//
// Run it twice (PROBE_RUN=s1, then s2). It reads no file another script writes; its helpers are
// ../W1/lib.js and the root's page object of the "Manage Emails" page (EmailsPages.js). Each part seeds
// scratch contexts of its own (tag u37sk3) and touches nothing else. No assertions: each screen is saved
// with screen() as <part>-<nn>-<name>-<run>-<app>.json, what the part read is in
// <part>-facts-<run>-<app>.json, and a step that throws is listed under `errors`.
//
// Parts (all when PART is not set):
//   roles   the drop-down per stage and per permission level, the Reviewer's window included; "Manage
//           Emails" by its address as each of them, and one template saved there by the Editor, the
//           Production editor and the Site Administrator.
//   adminonly  the same two for a Site Administrator with no manager, editor or assistant role in the
//           journal (their manager enrolment is taken off with one SQL statement, on the scratch context).
//   pick    every stage: subject, message, box and file filled, then every predefined message in turn,
//           the blank line, "OK" after it; the same drop-down in "Update discussion".
//   save    a letter saved with one and with two others ticked: the emails against the first message; the
//           same letter by an assistant role; the first message replaced in "Update discussion".
//   emails  Settings › Workflow › "Emails" › "Add and edit templates"; the discussion emails' windows; one
//           text edited, a template added, both read in "Add discussion"; then "Reset" of the
//           default and "Remove" of the added template and of a letter the install brought.
//   french  the interface in French: list, windows and predefined messages, on a journal with French
//           for the interface alone and on one with French for its forms too.
const {forEachApp, launch, signIn, screen, record, idle, tag, loc, note, sql, switchLanguage, rawKeys} = require('../../../probe');
const L = require('../W1/lib.js');

const PARTS = (process.env.PART || 'roles,adminonly,pick,save,emails,french').split(',');
const {sleep, flat} = L;
const EMAILS = '../../../../../../../shared/playwright/pages/EmailsPages.js';
const CLOSE = /^(Close|Fermer)$/;

const windowOf = (page) => page.locator('[role="dialog"]').filter({has: page.locator('form#queryForm')}).last();
const select = (page) => L.queryForm(page).locator('select[name="template"]');
const unfilled = (s) => [...new Set(String(s || '').match(/\{\$[^}]+\}|##[^#\s]+##/g) || [])];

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
                console.log(`[${part}] ${name}: ${JSON.stringify(out === undefined ? 'done' : out).slice(0, 900)}`);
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

/** A browser signed in as `username`: what it asked (`dialogs`) and what the drop-down's requests answered (`fetched`). */
async function person(app, username, ctxPath) {
    const b = await launch(app);
    const s = {...b, dialogs: [], fetched: []};
    b.page.on('dialog', (d) => {
        s.dialogs.push({type: d.type(), message: d.message()});
        d.accept().catch(() => {});
    });
    b.page.on('response', async (r) => {
        if (!/fetch-template-body/i.test(r.url())) return;
        const row = {status: r.status(), posted: r.request().postData()};
        s.fetched.push(row);
        const body = await r.text().catch(() => null);
        try {
            row.json = JSON.parse(body).status;
        } catch {
            row.json = `not JSON, ${body == null ? 'unread' : `${body.length} characters`}`;
        }
    });
    await signIn(b.page, username, {contextPath: ctxPath});
    return s;
}

/** The open "Add discussion" or "Update discussion" window as data, in one read (K2's readWin). */
async function readWin(page) {
    const form = L.queryForm(page);
    const id = await L.editorId(page, form);
    const message = await page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}), id);
    const read = await form.evaluate((f) => {
        const vis = (n) => !!n && n.offsetParent !== null && getComputedStyle(n).visibility !== 'hidden';
        const t = (n) => (n ? n.innerText.replace(/\s+/g, ' ').trim() : null);
        const dlg = f.closest('[role="dialog"]');
        const template = f.querySelector('select[name="template"]');
        const notice = f.querySelector('[id^="queryFormNotification"]');
        return {
            title: t(dlg && dlg.querySelector('h1, h2, .pkpModal__title')),
            boxes: [...f.querySelectorAll('label')].filter((l) => l.querySelector('input[type="checkbox"]')).map((l) => `${l.querySelector('input').checked ? '[x]' : '[ ]'} ${t(l)}`),
            template: template ? {label: t(f.querySelector('label[for="template"]')), lines: [...template.options].map((o) => o.text.trim()), chosen: template.selectedOptions[0] && template.selectedOptions[0].text.trim()} : null,
            subject: f.querySelector('input[name="subject"]').value,
            errors: [...f.querySelectorAll('label.error')].filter(vis).map(t),
            notice: notice && vis(notice) ? t(notice) : null,
            files: t(f.querySelector('[id^="component-grid-files-query-querynotefilesgrid"]')),
            text: t(f),
        };
    });
    return {...read, message: message.replace(/\s+/g, ' ').trim()};
}

/** Choose one line of the drop-down (by index) and nothing else; read the window at once. */
async function choose(R, s, index, name) {
    const {page} = s;
    const f = s.fetched.length, d = s.dialogs.length;
    const answered = page.waitForResponse((r) => /fetch-template-body/i.test(r.url()), {timeout: 30_000}).catch(() => null);
    await select(page).selectOption({index});
    await answered;
    await sleep(700);
    await idle(page);
    const {file, notices} = await R.snap(page, name);
    const w = await readWin(page);
    return {file, chosen: w.template.chosen, answer: s.fetched.slice(f), asked: s.dialogs.slice(d), notices, notice: w.notice, errors: w.errors, subject: w.subject, message: w.message, unfilled: unfilled(`${w.subject} ${w.message}`), boxes: w.boxes, files: w.files};
}

async function closeForm(page) {
    await windowOf(page).getByRole('button', {name: CLOSE}).first().click();
    await sleep(1200);
    await idle(page);
}

/** A scratch context with one account per permission level, and what a part seeds on it. */
async function world(app, {context = {}, users = []} = {}) {
    const isOPS = app.name === 'ops', isOJS = app.name === 'ojs', isOMP = app.name === 'omp';
    const t = tag('u37sk3');
    const defs = {
        mgr: ['Mona', 'Manager', ['manager']],
        se1: ['Sena', 'Sectioned', ['sectionEditor']],
        se2: ['Sven', 'Second', ['sectionEditor']],
        au: ['Aura', 'Author', ['author']],
        ax: ['Axel', 'Authorplus', ['author', isOPS ? 'editorialBoardMember' : 'copyeditor']],
        ...(isOPS ? {} : {
            ed: ['Edna', 'Editor', ['editor']],
            pe: ['Petra', 'Production', ['productionEditor']],
            ce: ['Cora', 'Copyeditor', ['copyeditor']],
            le: ['Lars', 'Layout', ['layoutEditor']],
            fu: ['Fay', 'Funding', ['funding']],
            rv: ['Rita', 'Reviewer', ['externalReviewer']],
        }),
        ...(isOJS ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}),
        ...(isOMP ? {rin: ['Ines', 'Internal', ['internalReviewer']]} : {}),
    };
    const people = {};
    for (const [key, [givenName, familyName, roles]] of Object.entries(defs)) {
        const username = `${key}${t}`;
        people[key] = {username, roles, givenName, familyName, name: `${givenName} ${familyName}`, mail: `${username}@mail.test`};
    }
    const ctx = await app.api.createContext({tag: t, context: {name: `Context ${t}`, ...context}, users: [...Object.values(people).map(({username, givenName, familyName, roles}) => ({username, givenName, familyName, roles})), ...users]});
    people.admin = {username: 'admin', name: 'admin admin'};
    let n = 0;
    const omp = (stage) => (isOMP ? {stage} : {});
    const STAGE = {
        submission: {},
        internal: {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: isOMP ? [{username: people.rin.username, status: 'accepted'}] : []}]},
        review: isOPS ? {} : {decisions: ['sendExternalReview'], reviewRounds: [{...omp('external'), reviewers: [{username: people.rv.username, status: 'accepted'}]}]},
        copyediting: {decisions: L.TO_COPYEDITING},
        production: isOPS ? {} : {decisions: L.TO_PRODUCTION},
    };
    const seed = (stage, assign, extra = {}) => {
        n += 1;
        return app.api.createSubmission({
            tag: `${t}n${n}`, context: ctx.path, submitter: people.au.username, title: `Letter ${t}n${n}`,
            participants: assign.filter(([k]) => people[k]).map(([k, role]) => ({username: people[k].username, role})),
            ...STAGE[stage], ...extra,
        });
    };
    /** Open the stage as `key`, in a language; the Author's side goes through My Submissions. */
    const go = async (page, key, sub, stage, lang = 'en') => {
        const author = ['au', 'ax'].includes(key);
        const round = () => (sub.reviewRounds.find((r) => r.stageId === (stage === 'internal' ? 2 : 3)) || sub.reviewRounds[0]).id;
        const menu = isOPS ? (author ? 'publication_discussions' : 'workflow_5') : stage === 'internal' ? `workflow_2_${round()}` : stage === 'review' ? `workflow_3_${round()}` : L.MENU_KEY[stage];
        await page.goto(app.url(`/index.php/${ctx.path}/${lang}/dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=${menu}`));
        await idle(page);
        await L.grid(page).waitFor({timeout: 45_000}).catch(() => {});
        await idle(page);
        await sleep(400);
    };
    const as = (key) => person(app, people[key].username, ctx.path);
    return {app, isOPS, isOJS, isOMP, t, path: ctx.path, contextId: ctx.contextId, people, has: (k) => !!people[k], seed, go, as, stages: isOPS ? ['production'] : ['submission', ...(isOMP ? ['internal'] : []), 'review', 'copyediting', 'production']};
}

const FULL = [['se1', 'sectionEditor'], ['se2', 'sectionEditor'], ['ge', 'guestEditor'], ['ax', 'author']];
const ASSIGN = {
    submission: [...FULL, ['ed', 'editor'], ['fu', 'funding']],
    internal: [...FULL, ['ed', 'editor'], ['fu', 'funding']],
    review: [...FULL, ['ed', 'editor'], ['fu', 'funding']],
    copyediting: [...FULL, ['ed', 'editor'], ['pe', 'productionEditor'], ['ce', 'copyeditor']],
    production: [...FULL, ['ed', 'editor'], ['pe', 'productionEditor'], ['le', 'layoutEditor']],
};

// ---------------------------------------------------------------------------------------------
/** "Manage Emails" by its address: what the page answers, its heading, how many emails, its Settings menu. */
async function manageEmails(app, R, W, s, key) {
    const answer = await s.page.goto(app.url(`/index.php/${W.path}/en/management/settings/manageEmails`));
    await idle(s.page);
    await sleep(500);
    const {file} = await R.snap(s.page, `address-${key}`);
    return {
        file, status: answer && answer.status(), landed: s.page.url().replace(/^.*index\.php/, ''),
        headings: (await s.page.locator('h1').allInnerTexts()).map((x) => flat(x, 80)),
        text: flat(await s.page.locator('main, body').first().innerText(), 200),
        emails: await s.page.locator('.manageEmails__listPanel .listPanel__item').count(),
    };
}

async function roles(app) {
    const R = recorder('roles'), W = await world(app);
    R.facts.context = W.path;
    const subs = {};
    for (const stage of W.stages) subs[stage] = await W.seed(stage, ASSIGN[stage]);
    const viewers = {
        submission: ['mgr', 'admin', 'ed', 'se1', 'ge', 'fu', 'au', 'ax'],
        internal: ['mgr', 'se1', 'fu', 'au'],
        review: ['mgr', 'se1', 'ge', 'fu', 'au'],
        copyediting: ['mgr', 'ed', 'pe', 'se1', 'ce', 'au', 'ax'],
        production: ['mgr', 'admin', 'ed', 'pe', 'se1', 'ge', 'le', 'au', 'ax'],
    };
    const everyone = [...Object.keys(W.people)];
    for (const key of everyone) {
        const s = await W.as(key);
        for (const stage of W.stages.filter((x) => viewers[x].includes(key))) {
            await R.step(`${stage} ${key}`, async () => {
                await W.go(s.page, key, subs[stage], stage);
                await L.openAdd(s.page);
                const {file} = await R.snap(s.page, `${stage}-${key}-add`);
                const w = await readWin(s.page);
                await closeForm(s.page);
                return {file, title: w.title, template: w.template, text: w.template ? undefined : w.text};
            });
        }
        const review = {rv: 'review', rin: 'internal'}[key];
        if (review) {
            await R.step(`${review} ${key}`, async () => {
                await L.reviewerStep3(s.page, app, W.path, subs[review].submissionId);
                await L.openAdd(s.page);
                const {file} = await R.snap(s.page, `${review}-${key}-add`);
                const w = await readWin(s.page);
                await closeForm(s.page);
                return {file, title: w.title, template: w.template, text: w.text};
            });
        }
        await R.step(`address ${key}`, async () => {
            const out = await manageEmails(app, R, W, s, key);
            if (out.emails) out.menu = await s.page.locator('nav').getByText('Settings', {exact: true}).count();
            if (out.emails && key !== 'mgr') {
                const {ManageEmailsPage} = require(EMAILS);
                const E = new ManageEmailsPage(s.page, W.path);
                const {window} = await E.openEmail('Discussion (Production)');
                await E.openTemplate(window, 'Discussion (Production)');
                await E.subjectBox().fill(`Changed by ${key}`);
                const answered = s.page.waitForResponse((r) => /\/api\/v1\/emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: 30_000});
                await E.templateWindow().getByRole('button', {name: 'Save', exact: true}).click();
                out.saved = (await answered).status();
                await sleep(2500);
                await idle(s.page);
            }
            return out;
        });
        await s.close();
    }
}

// ---------------------------------------------------------------------------------------------
async function adminonly(app) {
    const R = recorder('adminonly');
    // The Site Administrator with no manager, editor or assistant role in the journal: a Reader there.
    for (const [name, extra] of [['reader', ['reader']], ['noRole', null]]) {
        await R.step(name, async () => {
            const V = await world(app, extra ? {users: [{username: 'admin', roles: extra}]} : {});
            const sub = await V.seed('production', ASSIGN.production);
            const held = () => sql(app, `select string_agg(ug.role_id::text, ',' order by ug.role_id) from user_user_groups uug join user_groups ug on ug.user_group_id = uug.user_group_id join users u on u.user_id = uug.user_id where u.username = 'admin' and ug.context_id = ${Number(V.contextId)}`);
            const before = await held();
            const s = await V.as('admin');
            const out = {context: V.path, rolesBefore: before};
            const look = async (label) => {
                await V.go(s.page, 'admin', sub, 'production');
                const page = await R.snap(s.page, `${name}-${label}-stage`);
                const grid = await L.readGrid(s.page);
                out[label] = {file: page.file, list: grid.present, dialog: flat(page.data.text.dialog, 200), notices: page.notices, main: flat(page.data.text.main, 120)};
                if (grid.present) {
                    await L.openAdd(s.page);
                    out[label].addFile = (await R.snap(s.page, `${name}-${label}-add`)).file;
                    const w = await readWin(s.page);
                    out[label].template = w.template;
                    await closeForm(s.page);
                }
                out[label].address = await manageEmails(app, R, V, s, `${name}-${label}`);
            };
            await look('asManager');
            await sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${Number(V.contextId)} and role_id = 16)`);
            out.rolesAfter = await held();
            await look('without');
            await s.close();
            return out;
        });
    }
}

// ---------------------------------------------------------------------------------------------
async function pick(app) {
    const R = recorder('pick'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    const s = await W.as('mgr');
    for (const stage of W.stages) {
        const sub = await W.seed(stage, ASSIGN[stage], {tasks: [{title: 'Old question', creator: people.mgr.username, participants: [people.mgr.username, people.se1.username]}]});
        await R.step(`${stage} add`, async () => {
            const {page} = s;
            await W.go(page, 'mgr', sub, stage);
            const form = await L.openAdd(page);
            await form.locator('input[name="subject"]').fill('My own subject');
            await L.typeMessage(page, form, 'My own words.');
            await L.tick(page, people.se1.name);
            const upload = await L.uploadInForm(page, form, 'article.pdf');
            const {file} = await R.snap(page, `${stage}-filled`);
            const before = await readWin(page);
            const out = {title: `Letter of ${sub.submissionId}`, filled: {file, subject: before.subject, message: before.message, boxes: before.boxes, files: before.files, upload: upload.gridAfter}, lines: before.template.lines, choices: []};
            for (let i = 1; i < before.template.lines.length; i += 1) out.choices.push(await choose(R, s, i, `${stage}-choose-${i}`));
            out.blank = await choose(R, s, 0, `${stage}-choose-blank`);
            out.okAfterBlank = await L.pressOk(page);
            const saved = await R.snap(page, `${stage}-ok-after-blank`);
            out.okAfterBlank.file = saved.file;
            out.rows = (await L.readGrid(page)).rows.map((r) => r.cells[0]);
            return out;
        });
        await R.step(`${stage} blankFirst`, async () => {
            const {page} = s;
            await W.go(page, 'mgr', sub, stage);
            await L.openAdd(page);
            const fresh = await readWin(page);
            const one = await choose(R, s, 2, `${stage}-letter-first`);
            const blank = await choose(R, s, 0, `${stage}-letter-then-blank`);
            const again = await choose(R, s, 1, `${stage}-after-blank`);
            const asked = s.dialogs.length;
            await closeForm(page);
            return {fresh: {chosen: fresh.template.chosen, subject: fresh.subject, message: fresh.message}, one, blank, again, onClose: s.dialogs.slice(asked)};
        });
        await R.step(`${stage} update`, async () => {
            const {page} = s;
            await W.go(page, 'mgr', sub, stage);
            const form = await L.openEdit(page, 'Old question');
            if (!form) return {offered: false};
            const {file} = await R.snap(page, `${stage}-update`);
            const w = await readWin(page);
            const out = {file, title: w.title, template: w.template, subject: w.subject, message: w.message};
            out.chosen = await choose(R, s, 2, `${stage}-update-choose`);
            out.blank = await choose(R, s, 0, `${stage}-update-blank`);
            await closeForm(page);
            return out;
        });
    }
    await s.close();
}

// ---------------------------------------------------------------------------------------------
async function save(app) {
    const R = recorder('save'), W = await world(app), {people} = W;
    R.facts.context = W.path;
    /** Choose the letter at `index`, tick the people, "OK"; then the emails, and the window as each reader opens it. */
    const run = async (name, writer, stage, index, others, readers) => {
        const sub = await W.seed(stage, ASSIGN[stage]);
        const s = await W.as(writer);
        await W.go(s.page, writer, sub, stage);
        await L.openAdd(s.page);
        const letter = await choose(R, s, index, `${name}-chosen`);
        const notListed = [];
        for (const k of others) if (!(await L.tick(s.page, people[k].name))) notListed.push(k);
        const ticked = (await readWin(s.page)).boxes.filter((b) => b.startsWith('[x]'));
        const ok = await L.pressOk(s.page);
        const after = await R.snap(s.page, `${name}-saved`);
        const out = {letter, notListed, ticked, ok, file: after.file, notices: after.notices, mails: {}, windows: {}};
        for (const k of others) {
            const box = await L.mailbox(app, people[k].mail, letter.subject, {page: s.page});
            out.mails[k] = await Promise.all(box.map(async (m) => ({from: m.from, subject: m.subject, text: (await L.mailBody(app, m.id)).text})));
        }
        out.mails.writer = (await L.mailbox(app, people[writer].mail, letter.subject, {tries: 0})).length;
        for (const k of [writer, ...readers]) {
            const b = k === writer ? s : await W.as(k);
            await W.go(b.page, k, sub, stage);
            const dlg = await L.openDiscussion(b.page, letter.subject);
            if (dlg) {
                const {file} = await R.snap(b.page, `${name}-window-${k}`);
                const d = await L.readDiscussion(b.page, dlg);
                out.windows[k] = {file, title: d.title, participants: d.participants, first: d.notes[0].cells, unfilled: unfilled(d.notes[0].cells.join(' '))};
                await L.closeWindow(b.page, dlg);
            } else out.windows[k] = {row: false};
            if (k !== writer) await b.close();
        }
        return {s, sub, out, letter};
    };
    const [stage, index] = ['production', 2];
    const one = await R.step('one', async () => {
        const {s, out} = await run('one', 'mgr', stage, index, ['se1'], ['se1']);
        await s.close();
        return out;
    });
    if (!one) return;
    await R.step('two', async () => {
        const {s, sub, out, letter} = await run('two', 'mgr', stage, index, ['se1', 'au'], ['se1', 'au']);
        // The first message replaced in "Update discussion".
        await W.go(s.page, 'mgr', sub, stage);
        const form = await L.openEdit(s.page, letter.subject);
        const w = await readWin(s.page);
        out.update = {file: (await R.snap(s.page, 'two-update')).file, subject: w.subject, message: w.message, unfilled: unfilled(w.message)};
        await L.replaceMessage(s.page, form, 'Dear all, please begin.');
        out.updateOk = await L.pressOk(s.page);
        await W.go(s.page, 'mgr', sub, stage);
        const dlg = await L.openDiscussion(s.page, letter.subject);
        out.afterUpdate = {file: (await R.snap(s.page, 'two-window-after-update')).file, first: (await L.readDiscussion(s.page, dlg)).notes[0].cells};
        await s.close();
        return out;
    });
    await R.step('byOther', async () => {
        const {s, out} = W.isOPS ? await run('se', 'se1', 'production', 2, ['au'], ['au']) : await run('ce', 'ce', 'copyediting', 2, ['se1'], ['se1']);
        await s.close();
        return out;
    });
    if (W.isOMP) {
        await R.step('indexRequested', async () => {
            const {s, out} = await run('index', 'mgr', 'production', 4, ['se1'], ['se1']);
            await s.close();
            return out;
        });
    }
}

// ---------------------------------------------------------------------------------------------
async function emails(app) {
    const {ManageEmailsPage} = require(EMAILS);
    const R = recorder('emails'), W = await world(app);
    R.facts.context = W.path;
    const s = await W.as('mgr'), {page} = s;
    const E = new ManageEmailsPage(page, W.path);
    const NAMES = W.isOPS ? ['Discussion (Production)'] : ['Discussion (Submission)', 'Discussion (Review)', 'Discussion (Copyediting)', 'Discussion (Production)'];
    await R.step('way', async () => {
        await page.goto(app.url(`/index.php/${W.path}/en/management/settings/workflow`));
        await idle(page);
        const tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60));
        await page.locator('#emails-button').click();
        await sleep(800);
        const tab = await R.snap(page, 'tab');
        const link = page.locator('#emails').getByRole('link', {name: 'Add and edit templates', exact: true});
        const out = {tab: tab.file, tabs, links: await link.count(), line: flat(await link.locator('xpath=..').innerText())};
        await loc(page, 'Settings › Workflow › Emails: "Add and edit templates"', link);
        await link.click();
        await E.waitForList();
        await idle(page);
        const {file} = await R.snap(page, 'manage-emails');
        const rows = await E.rowsRead();
        return {...out, file, url: page.url().replace(/^.*index\.php/, ''), headings: (await page.locator('h1').allInnerTexts()).map((x) => flat(x, 80)), discussion: rows.filter((r) => /discussion/i.test(`${r.name} ${r.description}`)), alternatesListed: rows.filter((r) => /Assign Editor|Request Copyedit|Ready for Production|Galleys Complete|Index |Editor Assigned/.test(r.name)).map((r) => r.name)};
    });
    for (const name of NAMES) {
        await R.step(`window ${name}`, async () => {
            await E.goto();
            const {kind, window} = await E.openEmail(name);
            const {file} = await R.snap(page, `window-${name.replace(/\W+/g, '')}`);
            return {file, kind, paragraphs: await E.windowParagraphs(window), rows: await E.templateRowsRead(window), buttons: (await window.getByRole('button').allInnerTexts()).map((x) => flat(x, 60))};
        });
    }
    // Production: the default's text, an alternative's name and text, a template of one's own.
    const P = 'Discussion (Production)';
    const letter = W.isOPS ? 'Editor Assigned' : 'Assign Editor';
    const sub = await W.seed('production', ASSIGN.production);
    const inWindow = async (tagName) => {
        await W.go(page, 'mgr', sub, 'production');
        await L.openAdd(page);
        const lines = (await readWin(page)).template.lines;
        const out = {lines, choices: []};
        for (let i = 1; i < lines.length; i += 1) {
            const c = await choose(R, s, i, `${tagName}-choose-${i}`);
            out.choices.push({file: c.file, chosen: c.chosen, answer: c.answer.map((a) => a.status), subject: c.subject, message: flat(c.message, 160), unfilled: c.unfilled});
        }
        await closeForm(page);
        return out;
    };
    const saveTemplate = async () => {
        const answered = page.waitForResponse((r) => /\/api\/v1\/emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: 30_000});
        await E.templateWindow().getByRole('button', {name: 'Save', exact: true}).click();
        const r = await answered;
        await sleep(2500);
        await idle(page);
        return r.status();
    };
    await R.step('before', () => inWindow('before'));
    await R.step('edit', async () => {
        await E.goto();
        const {window} = await E.openEmail(P);
        const out = {};
        for (const [row, subject, body] of [[P, 'Changed default', 'Changed default text.'], [letter, 'Changed letter', 'Changed letter text for {$submissionId}.']]) {
            await E.openTemplate(window, row);
            const {file} = await R.snap(page, `edit-${row.replace(/\W+/g, '')}`);
            await E.subjectBox().fill(subject);
            await E.typeBody(body);
            out[row] = {file, status: await saveTemplate()};
        }
        // The template window left with a changed subject.
        await E.openTemplate(window, letter);
        await E.subjectBox().fill('Never saved');
        await page.keyboard.press('Tab');
        const d = s.dialogs.length;
        await E.closeButton(E.templateWindow()).click();
        await sleep(1500);
        const left = await R.snap(page, 'edit-left-unsaved');
        out.leftUnsaved = {file: left.file, asked: s.dialogs.slice(d), dialog: flat(left.data.text.dialog, 200), stillOpen: await E.templateWindow().count()};
        return out;
    });
    await R.step('add', async () => {
        await E.goto();
        const {window} = await E.openEmail(P);
        await E.openAddTemplate(window);
        const {file} = await R.snap(page, 'add-template');
        await E.nameBox().fill('Aa layout letter');
        await E.subjectBox().fill('Layout of {$submissionId}');
        await E.typeBody('Dear {$recipientName}, from {$senderName}, about {$submissionTitle}.');
        const status = await saveTemplate();
        const after = await R.snap(page, 'template-added');
        return {file, after: after.file, status, rows: await E.templateRowsRead(window)};
    });
    await R.step('after', () => inWindow('after'));
    await R.step('resetAndRemove', async () => {
        await E.goto();
        const {window} = await E.openEmail(P);
        const out = {asked: {}};
        for (const [row, press] of [[P, 'Reset'], ['Aa layout letter', 'Remove'], [letter, 'Remove']]) {
            await E.rowButton(E.templateRow(window, row), press).click();
            await sleep(700);
            const {file, data} = await R.snap(page, `${press.toLowerCase()}-asks`);
            const dlg = E.confirmation(`${press} Template`);
            out.asked[row] = {file, text: flat(data.text.dialog, 300), buttons: (await dlg.getByRole('button').allInnerTexts()).map((x) => flat(x, 60))};
            const answered = page.waitForResponse((r) => /emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: 30_000});
            await dlg.getByRole('button', {name: /^(Reset|Remove)/}).last().click();
            out.asked[row].status = (await answered).status();
            await sleep(1500);
            await idle(page);
        }
        out.rows = await E.templateRowsRead(window);
        out.file = (await R.snap(page, 'reset-and-removed')).file;
        return out;
    });
    await R.step('afterReset', () => inWindow('reset'));
    await s.close();
}

// ---------------------------------------------------------------------------------------------
async function french(app) {
    const {ManageEmailsPage} = require(EMAILS);
    const R = recorder('french');
    for (const forms of [false, true]) {
        const W = await world(app, {context: {supportedLocales: ['en', 'fr_CA'], ...(forms ? {supportedFormLocales: ['en', 'fr_CA']} : {})}});
        const {people} = W, F = forms ? 'forms-' : 'ui-';
        R.facts[`${F}context`] = W.path;
        const subs = {};
        for (const stage of W.stages.filter((x) => !forms || x === 'production')) {
            subs[stage] = await W.seed(stage, ASSIGN[stage], {tasks: [{title: 'Question ouverte', creator: people.mgr.username, participants: ['mgr', 'se1', 'au'].map((k) => people[k].username)}]});
        }
        /** The list, the window, every predefined message, "Update discussion" and the discussion's window, in French. */
        const frenchStage = async (s, key, stage, label, {choices = true} = {}) => {
            const {page} = s;
            await W.go(page, key, subs[stage], stage, 'fr_CA');
            const page1 = await R.snap(page, `${label}-page`);
            const g = await L.readGrid(page);
            const out = {file: page1.file, lang: await page.locator('html').getAttribute('lang'), heading: g.heading, actions: g.actions, columns: g.columns, rows: g.rows && g.rows.map((r) => r.cells), pageKeys: await rawKeys(page), menu: (await page.getByRole('treeitem').allInnerTexts()).map((x) => flat(x, 60))};
            const strip = await L.rowActions(page, 'Question ouverte');
            out.strip = strip.actions;
            await L.openAdd(page);
            const add = await R.snap(page, `${label}-add`);
            const w = await readWin(page);
            out.add = {file: add.file, title: w.title, template: w.template, boxes: w.boxes, text: w.text, keys: await rawKeys(page)};
            if (choices && w.template) {
                out.add.choices = [];
                for (let i = 1; i < w.template.lines.length; i += 1) {
                    const c = await choose(R, s, i, `${label}-choose-${i}`);
                    out.add.choices.push({file: c.file, chosen: c.chosen, answer: c.answer.map((a) => a.status), subject: c.subject, message: flat(c.message, 260), unfilled: c.unfilled});
                }
            }
            await closeForm(page);
            const dlg = await L.openDiscussion(page, 'Question ouverte');
            if (dlg) {
                const d = await R.snap(page, `${label}-window`);
                const read = await L.readDiscussion(page, dlg);
                out.window = {file: d.file, text: read.text, keys: await rawKeys(page)};
            }
            return out;
        };
        const s = await W.as('mgr');
        await R.step(`${F}switch`, async () => {
            await s.page.goto(app.url(`/index.php/${W.path}/en/dashboard/editorial`));
            await idle(s.page);
            await switchLanguage(s.page, 'fr_CA');
            await idle(s.page);
            return {file: (await R.snap(s.page, `${F}switched`)).file, url: s.page.url().replace(/^.*index\.php/, '')};
        });
        for (const stage of Object.keys(subs)) await R.step(`${F}${stage} mgr`, () => frenchStage(s, 'mgr', stage, `${F}${stage}-mgr`));
        if (!forms) {
            for (const key of ['au', 'se1']) {
                const b = await W.as(key);
                await R.step(`${F}production ${key}`, () => frenchStage(b, key, 'production', `${F}production-${key}`, {choices: false}));
                await b.close();
            }
        }
        // The production emails changed on the English page: a letter's text, and a template of one's own.
        await R.step(`${F}change`, async () => {
            const {page} = s;
            const E = new ManageEmailsPage(page, W.path);
            await page.goto(app.url(`/index.php/${W.path}/en/dashboard/editorial`));
            await idle(page);
            await E.goto();
            const {window} = await E.openEmail('Discussion (Production)');
            const out = {};
            const fill = async (label, name) => {
                const locales = forms ? ['en', 'fr_CA'] : ['en'];
                if (forms) {
                    const button = E.templateWindow().getByRole('button', {name: /^French/}).first();
                    if (await button.count()) await button.click();
                    await sleep(500);
                }
                out[`${label}Boxes`] = await E.templateWindow().locator('input[type="text"]').evaluateAll((a) => a.map((i) => i.name));
                for (const l of locales) {
                    if (name) await E.nameBox(l).fill(l === 'en' ? name[0] : name[1]);
                    await E.subjectBox(l).fill(l === 'en' ? `${label} English subject` : `${label} sujet français`);
                    await E.typeBody(l === 'en' ? `${label} English text` : `${label} texte français`, {locale: l});
                }
                out[label] = {file: (await R.snap(page, `${F}${label}`)).file};
                const answered = page.waitForResponse((r) => /\/api\/v1\/emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: 30_000});
                await E.templateWindow().getByRole('button', {name: 'Save', exact: true}).click();
                out[label].status = (await answered).status();
                await sleep(2500);
                await idle(page);
            };
            await E.openTemplate(window, W.isOPS ? 'Editor Assigned' : 'Assign Editor');
            await fill('Edited');
            await E.openAddTemplate(window);
            await fill('Added', ['Own letter', 'Lettre maison']);
            await page.goto(app.url(`/index.php/${W.path}/en/dashboard/editorial`));
            await idle(page);
            await switchLanguage(page, 'fr_CA');
            await idle(page);
            return out;
        });
        await R.step(`${F}production mgr changed`, async () => {
            const o = await frenchStage(s, 'mgr', 'production', `${F}changed`);
            return {file: o.add.file, template: o.add.template, choices: o.add.choices};
        });
        await R.step(`${F}english again`, async () => {
            await s.page.goto(app.url(`/index.php/${W.path}/fr_CA/dashboard/editorial`));
            await idle(s.page);
            await switchLanguage(s.page, 'en');
            await idle(s.page);
            await W.go(s.page, 'mgr', subs.production, 'production');
            await L.openAdd(s.page);
            const w = await readWin(s.page);
            const out = {file: (await R.snap(s.page, `${F}english-again`)).file, lines: w.template.lines, choices: []};
            for (let i = 1; i < w.template.lines.length; i += 1) {
                const c = await choose(R, s, i, `${F}english-again-choose-${i}`);
                out.choices.push({file: c.file, chosen: c.chosen, subject: c.subject, message: flat(c.message, 160)});
            }
            await closeForm(s.page);
            return out;
        });
        await s.close();
    }
}

const RUN = {roles, adminonly, pick, save, emails, french};
forEachApp(async (app) => {
    for (const part of PARTS) {
        console.log(`== ${app.name} ${part}`);
        await RUN[part](app);
    }
});
