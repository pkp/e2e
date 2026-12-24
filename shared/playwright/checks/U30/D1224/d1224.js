// U30 claim check, chunk D1224 (OJS): who gets the copy to the other contributors when an assigned
// co-author's account is disabled, which lines the activity log holds for a response, and the author
// who responded being disabled or removed.
// Spec: docs/specs/U30-author-response-to-reviews.md: Rules 4b and 4c, Side effects "A copy to the
// other contributors" and "The activity log", the "Submission activity log & notes" bullet, the
// "Register carries it" item on the author who responded; notes n, p, u, v.
//
// This is the only script of the chunk; it seeds its own scratch journals and reads no other file.
// OJS only (the table and the card exist nowhere else). The parts run apart, in any order:
//
//   PROBE_FEATURE=U30 PROBE_AGENT=ccD1224 PROBE_RUN=r1 PART=copy bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U30/D1224/d1224.js
//   PROBE_FEATURE=U30 PROBE_AGENT=ccD1224 PROBE_RUN=r1 PART=log  bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U30/D1224/d1224.js
//   (then both again with PROBE_RUN=r2)
//
// PART=copy: one journal, "Notify All Authors" at its default. Submissions of one Author (Ada Writer),
//   each with a contributor who has no account (Nina Noaccount, last on the list: her copy bounds the
//   others'), the co-author (Ben Beta) assigned to the review stage:
//     A  on the Contributors list, disabled before the page opens     B  not on the list, the same (control)
//     C  on the list, disabled while the page stands open             D  not on the list, the same (control)
//     E  on the list, enabled (control)      F  on the list under another address, enabled
//     H  as A, sent with the setting switched to the assigned authors only (Settings › Workflow › Emails)
//     N  the round's review not in yet       G  the Author alone, disabled while the page stands open
//   The Journal Manager sends A, B, E, F, H and G, the assigned Section Editor C and D.
// PART=log: a journal with English and French forms. L: a request, a response in two languages, each
//   editor's step and each refused or repeated one from a second editor's stale window, the log read
//   after every step. R: the same on round 2 by the co-author, who is disabled, enabled and removed.
const {forEachApp, launch, signIn, record, screen, shot, loc, note, idle, tag} = require('../../../probe');

const PARTS = (process.env.PART || 'copy,log').split(',');
const SUBJECT = 'Request For Author Response To Reviewer Feedback';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s) => (s || '').replace(/\s+/g, ' ').trim();
const LINES = {
    emailRow: /An email has been sent: Request For Author Response To Reviewer Feedback/,
    anyEmail: /An email has been sent/,
    requested: /An author response was requested for review round (\d+)\./,
    submitted: /An author response was submitted for review round (\d+)\./,
    modified: /The author response was modified for review round (\d+)\./,
    confirmed: /The author response for review round (\d+) was confirmed by an editor\./,
    reverted: /The author response confirmation was reverted for review round (\d+)\./,
    deleted: /The author response for review round (\d+) was deleted\./,
};

forEachApp(async (app) => {
    if (app.name !== 'ojs') {
        note(`${app.name}: D1224 is OJS only`);
        return;
    }
    const {expect} = require('@playwright/test');
    const P = require('../../../../../apps/ojs/playwright/pages/AuthorResponsePages.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
    const {UsersListPage, DisableUserWindow} = require('../../../pages/UsersManagementPages.js');

    const open = [];
    /** A browser of its own, signed in as `username` on the journal. */
    const actor = async (username, contextPath) => {
        const b = await launch(app);
        open.push(b);
        await signIn(b.page, username, {contextPath});
        return b.page;
    };

    const facts = {};
    /** One step: its result into the facts file at once, a failure recorded rather than thrown. */
    const step = async (part, name, fn, page = null) => {
        const at = new Date().toISOString();
        try {
            facts[name] = (await fn()) ?? 'done';
        } catch (e) {
            facts[name] = {stepFailed: String(e.message || e).slice(0, 700)};
            if (page) {
                await shot(page, `${part}-${name}-failed`).catch(() => {});
            }
        }
        record(`facts-${part}`, {[name]: {at, result: facts[name]}}, {merge: true});
        console.log(`[d1224] ${part} ${name}: ${JSON.stringify(facts[name]).slice(0, 260)}`);
        return facts[name];
    };

    /** The editor's round: the "Author Response" table, the button, the Participants panel. */
    const readRound = async (page, contextPath, submissionId, name) => {
        const table = new P.AuthorResponseTable(page);
        await new WorkflowPage(page, contextPath).gotoEditorial(submissionId);
        await table.expectVisible();
        await idle(page);
        const s = await screen(page);
        record(name, s);
        const panel = new ParticipantsPanel(page, contextPath);
        return {
            rows: (await table.rows().allInnerTexts()).map(flat),
            requestResponseEnabled: await table.requestResponseButton().isEnabled(),
            participants: (await panel.rowLines()).map((l) => l.join(' | ')),
            notices: s.notices,
        };
    };

    /** The open request page as it stands. */
    const readRequestPage = async (page, contextPath, name) => {
        const rp = new P.RequestAuthorResponsePage(page, contextPath);
        const s = await screen(page);
        record(name, s);
        return {
            to: (await rp.recipientChips().allInnerTexts()).map(flat),
            greeting: flat((await rp.messageBody().innerText())).slice(0, 90),
            subject: await rp.subject().inputValue(),
        };
    };

    /** "Request Response" pressed on the round, or the page by its address. */
    const openRequestPage = async (page, contextPath, sub, name, {typed = false} = {}) => {
        const rp = new P.RequestAuthorResponsePage(page, contextPath);
        if (typed) {
            await rp.goto(sub.id, sub.round);
        } else {
            const table = new P.AuthorResponseTable(page);
            await new WorkflowPage(page, contextPath).gotoEditorial(sub.id);
            await table.expectVisible();
            await expect(table.requestResponseButton()).toBeEnabled({timeout: 30_000});
            await table.requestResponseButton().click();
        }
        await rp.expectLoaded();
        return readRequestPage(page, contextPath, name);
    };

    /** "Submit Request" pressed: the answer's status and the dialog that shows. */
    const submitRequest = async (page, contextPath, name) => {
        const rp = new P.RequestAuthorResponsePage(page, contextPath);
        const status = await rp.pressSubmitExpectingAnswer();
        await page.getByRole('dialog').first().waitFor({state: 'visible', timeout: 30_000}).catch(() => {});
        const s = await screen(page);
        record(name, s);
        return {status, dialog: flat(s.text.dialog), notices: s.notices};
    };

    /** Every message to one address about one submission, sorted into the request and the copy. */
    const mailTo = async (address, title) => {
        const found = (await app.mail._search({to: address, contains: title})).messages || [];
        const out = [];
        for (const m of found) {
            const full = await app.mail.fullMessage(m.ID);
            const to = (full.To || []).map((t) => t.Address);
            if (!to.map((a) => a.toLowerCase()).includes(address.toLowerCase())) {
                continue;
            }
            const text = flat((full.HTML || full.Text || '').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
            out.push({
                kind: /The following email was sent to/.test(text) ? 'copy' : /Hello/.test(text.slice(0, 200)) ? 'request' : 'other',
                subject: full.Subject,
                from: full.From && full.From.Address,
                to,
                head: text.slice(0, 620),
                greeting: (text.match(/Hello [^,]*(?:, [A-Z][a-z]+ [A-Z][a-z]+)*,/) || [null])[0],
                button: !!app.mail.extractLink(full.HTML || '', 'Submit Author Response'),
            });
        }
        return out;
    };
    /** The mail of one send, read once the bounding address has its message, and three seconds on. */
    const mailOf = async (addresses, title, bound, name) => {
        await app.mail.find({to: bound, contains: title, timeoutMs: 30_000});
        await sleep(3000);
        const full = {};
        const short = {};
        for (const [who, address] of Object.entries(addresses)) {
            full[who] = await mailTo(address, title);
            short[who] = full[who].map((m) => m.kind);
        }
        record(name, full);
        const copy = Object.values(full).flat().find((m) => m.kind === 'copy');
        const request = Object.values(full).flat().find((m) => m.kind === 'request');
        return {
            received: short,
            requestTo: request && request.to,
            requestGreeting: request && request.greeting,
            copyHead: copy && copy.head.slice(0, 200),
            copyButton: copy && copy.button,
        };
    };

    /** Settings › Users & Roles › Users: the row's "Disable User" or "Enable User", "OK". */
    const setAccount = async (page, contextPath, email, fullName, action) => {
        const users = new UsersListPage(page, contextPath);
        await users.goto();
        const row = users.row(email);
        await users.chooseAction(row, `${action} User`);
        const win = new DisableUserWindow(page, `${action} ${fullName}`);
        await win.expectForm();
        if (action === 'Disable') {
            await win.reason.fill('Left the project');
        }
        await win.ok();
        await expect(users.disabledIcon(row)).toHaveCount(action === 'Disable' ? 1 : 0, {timeout: 30_000});
        const s = await screen(page);
        return {row: flat(await row.innerText()), notices: s.notices};
    };

    /** The submission's "Activity Log": every line as it reads, and how many of each kind. */
    const readLog = async (page, contextPath, submissionId, name) => {
        const wf = new WorkflowPage(page, contextPath);
        await wf.gotoEditorial(submissionId);
        await idle(page);
        const dialog = await wf.openActivityLog();
        await idle(page);
        const s = await screen(page);
        record(name, s);
        const rows = (await dialog.locator('tr.gridRow').allInnerTexts()).map(flat);
        const counts = {};
        const rounds = {};
        for (const [kind, re] of Object.entries(LINES)) {
            const hits = rows.filter((r) => re.test(r));
            counts[kind] = hits.length;
            const n = [...new Set(hits.map((r) => (r.match(re) || [])[1]).filter(Boolean))];
            if (n.length) {
                rounds[kind] = n.join(',');
            }
        }
        return {counts, rounds, lines: rows.filter((r) => /author response|Request For Author/i.test(r))};
    };

    /** On the open log: each line of a kind, its arrow, "View changes", the window's text. */
    const viewChanges = async (page, kind, name) => {
        const log = new WorkflowPage(page, '').activityLogDialog();
        const rows = log.locator('tr.gridRow').filter({hasText: LINES[kind]});
        const out = [];
        for (let i = 0; i < (await rows.count()); i++) {
            const row = rows.nth(i);
            const arrow = row.locator('a.show_extras');
            if (await arrow.count()) {
                await arrow.click();
            }
            const link = row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'View changes', exact: true});
            if (!(await link.count())) {
                out.push({line: flat(await row.innerText()), viewChanges: 'not offered'});
                continue;
            }
            await link.click();
            const win = page.getByRole('dialog', {name: 'View changes', exact: true});
            await expect(win).toContainText(/Author Response|Associated Authors/, {timeout: 30_000});
            record(`${name}-${kind}-${i + 1}`, await screen(page));
            out.push(flat(await win.innerText()));
            await win.getByRole('button', {name: 'Close'}).last().click();
            await expect(win).toHaveCount(0, {timeout: 15_000});
            await sleep(600);
        }
        return out;
    };

    /** A response window through its opener; a press before the panel's data is in leaves it blank, so a reload tries again. */
    const openWindow = async (page, opener, win) => {
        for (let i = 0; i < 4; i++) {
            await idle(page);
            await sleep(900);
            await opener();
            const up = await win.modal().waitFor({state: 'visible', timeout: 8_000}).then(() => true, () => false);
            if (up) {
                await idle(page);
                return win;
            }
            await page.reload();
        }
        throw new Error(`the window "${win.title}" did not open`);
    };
    /** "View Response" on the row of the author who responded. */
    const openView = async (page, contextPath, submissionId, author) => {
        const table = new P.AuthorResponseTable(page);
        await new WorkflowPage(page, contextPath).gotoEditorial(submissionId);
        await table.expectVisible();
        return openWindow(page, () => table.viewResponseButton(author).click({timeout: 30_000}), new P.AuthorResponseWindow(page, {editor: true}));
    };
    /** The author's card: "Submit Response", the text(s), one ticked name. */
    const respond = async (page, contextPath, submissionId, {text, french = null, tick, name}) => {
        const card = new P.AuthorResponseCard(page);
        await new WorkflowPage(page, contextPath).gotoAuthor(submissionId);
        await card.expectVisible();
        const win = await openWindow(page, () => card.submitButton().click({timeout: 30_000}), new P.AuthorResponseWindow(page));
        await win.typeBody(text);
        if (french) {
            await win.typeInLanguage('French', french);
        }
        await win.authorCheckbox(tick).check();
        record(`${name}-filled`, await screen(page));
        await win.submitButton().click();
        await win.expectClosed();
        await card.expectStatus(/A response was submitted by/i);
        const s = await screen(page);
        record(`${name}-after`, s);
        return {notices: s.notices, activityLogOffered: await page.getByRole('button', {name: 'Activity Log', exact: true}).count()};
    };

    const journal = async (prefix, context = {}) => {
        const t = tag(prefix);
        const u = {mgr: `${t}mgr`, se: `${t}sec`, fund: `${t}fnd`, rv: `${t}rev`, au: `${t}ada`, co: `${t}ben`};
        await app.api.createContext({
            tag: t,
            ...(Object.keys(context).length ? {context} : {}),
            users: [
                {username: u.mgr, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
                {username: u.se, roles: ['sectionEditor'], givenName: 'Sol', familyName: 'Section'},
                {username: u.fund, roles: ['funding'], givenName: 'Fay', familyName: 'Funding'},
                {username: u.rv, roles: ['externalReviewer'], givenName: 'Rae', familyName: 'Viewer'},
                {username: u.au, roles: ['author'], givenName: 'Ada', familyName: 'Writer'},
                {username: u.co, roles: ['author'], givenName: 'Ben', familyName: 'Beta'},
            ],
        });
        const mail = {ada: `${u.au}@mail.test`, ben: `${u.co}@mail.test`};
        /** One submission in review; `list` puts Ben on the Contributors list (his address, or another). */
        const seed = async (key, {assignBen = true, list = null, nina = true, ready = true, rounds = 1} = {}) => {
            const title = `Paper ${key} ${t}`;
            const address = `${t}nina${key.toLowerCase()}@mail.test`;
            const reviewers = [{username: u.rv, ...(ready ? {status: 'completed', confirmed: true} : {status: 'accepted'})}];
            const r = await app.api.createSubmission({
                tag: `${t}${key.toLowerCase()}`,
                context: t,
                submitter: u.au,
                title,
                decisions: ['sendExternalReview'],
                reviewRounds: Array.from({length: rounds}, () => ({reviewers})),
                participants: [
                    {username: u.se, role: 'sectionEditor'},
                    {username: u.fund, role: 'funding'},
                    ...(assignBen ? [{username: u.co, role: 'author'}] : []),
                ],
                contributors: [
                    ...(list ? [{givenName: 'Ben', familyName: 'Beta', email: list}] : []),
                    ...(nina ? [{givenName: 'Nina', familyName: 'Noaccount', email: address}] : []),
                ],
            });
            return {key, id: r.submissionId, round: r.reviewRounds[r.reviewRounds.length - 1].id, title, nina: address};
        };
        return {t, u, mail, seed};
    };

    try {
        if (PARTS.includes('copy')) {
            const part = 'copy';
            const {t, u, mail, seed} = await journal('u30dcp');
            const other = `${t}benother@mail.test`;
            const S = {
                A: await seed('A', {list: mail.ben}),
                B: await seed('B'),
                C: await seed('C', {list: mail.ben}),
                D: await seed('D'),
                E: await seed('E', {list: mail.ben}),
                F: await seed('F', {list: other}),
                H: await seed('H', {list: mail.ben}),
                N: await seed('N', {list: mail.ben, ready: false}),
                G: await seed('G', {assignBen: false}),
            };
            record('copy-seed', {t, u, S});
            const M = await actor(u.mgr, t);
            const E = await actor(u.se, t);
            const E2 = await E.context().newPage();
            const boxes = (s, more = {}) => ({...mail, nina: s.nina, ...more});
            const send = async (page, s, name) => submitRequest(page, t, `copy-${name}`);

            // The Contributors list on screen, for the premise.
            await step(part, 'contributorsA', async () => {
                await new WorkflowPage(M, t).gotoEditorial(S.A.id);
                await new WorkflowPage(M, t).selectPage('Contributors');
                await idle(M);
                const s = await screen(M);
                record('copy-contributors-A', s);
                return flat(s.text.dialog).match(/Contributors.*$/)?.[0].slice(0, 400);
            }, M);

            // Enabled: the controls.
            await step(part, 'E-open', () => openRequestPage(M, t, S.E, 'copy-E-page'), M);
            await step(part, 'E-send', () => send(M, S.E, 'E-sent'), M);
            await step(part, 'E-mail', () => mailOf(boxes(S.E), S.E.title, S.E.nina, 'copy-E-mail'));
            await step(part, 'F-open', () => openRequestPage(M, t, S.F, 'copy-F-page'), M);
            await step(part, 'F-send', () => send(M, S.F, 'F-sent'), M);
            await step(part, 'F-mail', () => mailOf(boxes(S.F, {benOther: other}), S.F.title, S.F.nina, 'copy-F-mail'));
            await step(part, 'A-round-enabled', () => readRound(M, t, S.A.id, 'copy-A-round-enabled'), M);

            // C and D open while Ben is enabled; then the manager disables him.
            await step(part, 'C-open', () => openRequestPage(E, t, S.C, 'copy-C-page'), E);
            await step(part, 'D-open', () => openRequestPage(E2, t, S.D, 'copy-D-page'), E2);
            await step(part, 'disable-ben', () => setAccount(M, t, mail.ben, 'Ben Beta', 'Disable'), M);
            await step(part, 'C-page-after-disable', () => readRequestPage(E, t, 'copy-C-page-after'), E);
            await step(part, 'C-send', () => send(E, S.C, 'C-sent'), E);
            await step(part, 'C-mail', () => mailOf(boxes(S.C), S.C.title, S.C.nina, 'copy-C-mail'));
            await step(part, 'D-page-after-disable', () => readRequestPage(E2, t, 'copy-D-page-after'), E2);
            await step(part, 'D-send', () => send(E2, S.D, 'D-sent'), E2);
            await step(part, 'D-mail', () => mailOf(boxes(S.D), S.D.title, S.D.nina, 'copy-D-mail'));

            // A and B opened with Ben already disabled.
            await step(part, 'A-round', () => readRound(M, t, S.A.id, 'copy-A-round'), M);
            await step(part, 'A-open', () => openRequestPage(M, t, S.A, 'copy-A-page'), M);
            await step(part, 'A-send', () => send(M, S.A, 'A-sent'), M);
            await step(part, 'A-mail', () => mailOf(boxes(S.A), S.A.title, S.A.nina, 'copy-A-mail'));
            await step(part, 'B-open', () => openRequestPage(M, t, S.B, 'copy-B-page'), M);
            await step(part, 'B-send', () => send(M, S.B, 'B-sent'), M);
            await step(part, 'B-mail', () => mailOf(boxes(S.B), S.B.title, S.B.nina, 'copy-B-mail'));
            await step(part, 'N-round', () => readRound(M, t, S.N.id, 'copy-N-round'), M);

            // The row and the name come back with the account; then disabled again for H.
            await step(part, 'H-round-disabled', () => readRound(M, t, S.H.id, 'copy-H-round-disabled'), M);
            await step(part, 'enable-ben', () => setAccount(M, t, mail.ben, 'Ben Beta', 'Enable'), M);
            await step(part, 'H-round-enabled', () => readRound(M, t, S.H.id, 'copy-H-round-enabled'), M);
            await step(part, 'H-page-enabled', () => openRequestPage(M, t, S.H, 'copy-H-page-enabled'), M);
            await step(part, 'disable-ben-again', () => setAccount(M, t, mail.ben, 'Ben Beta', 'Disable'), M);

            // G: the only assigned author, disabled while the page stands open, then by the address.
            await step(part, 'G-open', () => openRequestPage(E, t, S.G, 'copy-G-page'), E);
            await step(part, 'disable-ada', () => setAccount(M, t, mail.ada, 'Ada Writer', 'Disable'), M);
            await step(part, 'G-send-refused', () => send(E, S.G, 'G-refused'), E);
            await step(part, 'G-round-disabled', () => readRound(M, t, S.G.id, 'copy-G-round-disabled'), M);
            await step(part, 'G-typed', async () => {
                const rp = new P.RequestAuthorResponsePage(M, t);
                await rp.goto(S.G.id, S.G.round);
                await rp.expectLoaded();
                return readRequestPage(M, t, 'copy-G-page-typed');
            }, M);
            await step(part, 'G-typed-send', () => send(M, S.G, 'G-typed-refused'), M);
            await step(part, 'G-log-refused', () => readLog(M, t, S.G.id, 'copy-G-log-refused'), M);
            await step(part, 'enable-ada', () => setAccount(M, t, mail.ada, 'Ada Writer', 'Enable'), M);
            await step(part, 'G-mail-refused', async () => ({ada: (await mailTo(mail.ada, S.G.title)).length, nina: (await mailTo(S.G.nina, S.G.title)).length}));
            await step(part, 'G-open-again', () => openRequestPage(M, t, S.G, 'copy-G-page-again'), M);
            await step(part, 'G-send', () => send(M, S.G, 'G-sent'), M);
            await step(part, 'G-mail', () => mailOf(boxes(S.G), S.G.title, S.G.nina, 'copy-G-mail'));

            // H: the setting's other choice, Ben disabled and on the list.
            await step(part, 'setting-off', async () => {
                await M.goto(app.url(`/index.php/${t}/management/settings/workflow#emails`));
                await idle(M);
                await M.getByRole('tab', {name: 'Emails', exact: true}).click();
                const radios = M.locator('input[name="notifyAllAuthors"]');
                await radios.first().waitFor({timeout: 30_000});
                await loc(M, 'Settings › Workflow › Emails: "Notify All Authors" radios', radios);
                const state = () => radios.evaluateAll((els) => els.map((e) => ({value: e.value, checked: e.checked, label: (e.closest('label') || {}).innerText})));
                const before = await state();
                record('copy-setting-before', await screen(M));
                await M.locator('input[name="notifyAllAuthors"][value="false"]').check();
                const panel = M.getByRole('tabpanel', {name: 'Emails', exact: true});
                await panel.getByRole('button', {name: 'Save', exact: true}).first().click();
                await expect(panel.locator('[role="status"]').filter({hasText: 'Saved'})).toBeVisible({timeout: 30_000});
                record('copy-setting-after', await screen(M));
                await M.reload();
                await M.getByRole('tab', {name: 'Emails', exact: true}).click();
                await radios.first().waitFor({timeout: 30_000});
                return {before, afterReload: await state()};
            }, M);
            await step(part, 'H-open', () => openRequestPage(M, t, S.H, 'copy-H-page'), M);
            await step(part, 'H-send', () => send(M, S.H, 'H-sent'), M);
            await step(part, 'H-mail', async () => {
                const r = await mailOf(boxes(S.H), S.H.title, mail.ada, 'copy-H-mail');
                await sleep(5000);
                return {...r, ninaLater: (await mailTo(S.H.nina, S.H.title)).length, benLater: (await mailTo(mail.ben, S.H.title)).length};
            });
            // One email row per send, however many copies went out.
            for (const key of ['A', 'C', 'E', 'H']) {
                await step(part, `${key}-log`, () => readLog(M, t, S[key].id, `copy-${key}-log`), M);
            }
            await step(part, 'enable-ben-last', () => setAccount(M, t, mail.ben, 'Ben Beta', 'Enable'), M);
        }

        if (PARTS.includes('log')) {
            const part = 'log';
            const locales = ['en', 'fr_CA'];
            const {t, u, mail, seed} = await journal('u30dlg', {primaryLocale: 'en', supportedLocales: locales, supportedFormLocales: locales, supportedSubmissionLocales: locales});
            const L = await seed('L', {list: mail.ben});
            const R = await seed('R', {list: mail.ben, rounds: 2});
            record('log-seed', {t, u, L, R});
            const M = await actor(u.mgr, t);
            const E = await actor(u.se, t);
            const E2 = await E.context().newPage();
            const A = await actor(u.au, t);
            const B = await actor(u.co, t);
            const table = new P.AuthorResponseTable(M);
            const log = (name, id = L.id) => step(part, `log-${name}`, () => readLog(M, t, id, `log-${name}`), M);
            const confirmation = (page) => page.waitForResponse((r) => /\/authorResponse\/\d+\/confirmation$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 30_000});

            await log('L0-start');
            await step(part, 'L-stale-request-open', () => openRequestPage(E, t, L, 'log-L-stale-page'), E);
            await step(part, 'L-request', async () => {
                await openRequestPage(M, t, L, 'log-L-page');
                return submitRequest(M, t, 'log-L-sent');
            }, M);
            await step(part, 'L-stale-request-while-asked', () => submitRequest(E, t, 'log-L-stale-refused'), E);
            await log('L1-requested');
            await step(part, 'L-respond', () => respond(A, t, L.id, {text: 'Our answer.', french: 'Notre réponse.', tick: 'Ada Writer', name: 'log-L-respond'}), A);
            await log('L2-submitted');
            await step(part, 'L-submitted-changes', () => viewChanges(M, 'submitted', 'log-L-changes-first'), M);

            // The editor's saves: the text alone, the names alone, nothing.
            await step(part, 'L-modify-text', async () => {
                const view = await openView(M, t, L.id, 'Ada Writer');
                record('log-L-view', await screen(M));
                await view.openModify({confirm: false});
                const q = flat(await view.modifyDialog().innerText());
                await view.modifyDialog().getByRole('button', {name: 'Modify Author Response', exact: true}).click();
                const form = new P.AuthorResponseWindow(M, {modify: true});
                await form.expectOpen();
                await form.bodyReady();
                record('log-L-modify-form', await screen(M));
                const note1 = flat(await form.modal().innerText()).slice(0, 400);
                await form.fillBody('Our answer, revised.');
                return {question: q, form: note1, status: await form.saveChanges(), notices: (await screen(M)).notices};
            }, M);
            await log('L3-text');
            await step(part, 'L-modify-names', async () => {
                const form = await (await openView(M, t, L.id, 'Ada Writer')).openModify();
                await form.authorCheckbox('Ben Beta').check();
                return {status: await form.saveChanges(), notices: (await screen(M)).notices};
            }, M);
            await log('L4-names');
            await step(part, 'L-modified-changes', () => viewChanges(M, 'modified', 'log-L-changes'), M);
            await step(part, 'L-modify-nothing', async () => {
                const form = await (await openView(M, t, L.id, 'Ada Writer')).openModify();
                return {saveEnabled: await form.submitButton().isEnabled(), status: await form.saveChanges(), notices: (await screen(M)).notices};
            }, M);
            await log('L5-nothing');

            // Complete, revert and delete, each repeated from the Section Editor's stale window.
            await step(part, 'L-complete', async () => {
                const stale = await openView(E, t, L.id, 'Ada Writer');
                const view = await openView(M, t, L.id, 'Ada Writer');
                const status = await view.markAsComplete();
                const s = await screen(M);
                record('log-L-completed', s);
                const staleEnabled = await stale.markCompleteButton().isEnabled();
                const staleStatus = await stale.markAsComplete();
                const after = await screen(E);
                record('log-L-completed-stale', after);
                return {status, notices: s.notices, staleEnabled, staleStatus, staleNotices: after.notices};
            }, M);
            await log('L6-completed');
            await step(part, 'L-revert', async () => {
                const se = new P.AuthorResponseTable(E);
                await new WorkflowPage(E, t).gotoEditorial(L.id);
                await se.expectStatus('Ada Writer', /Response completed by/i);
                await se.openRowMenu('Ada Writer');
                await se.menuItem('Revert Decision').click();
                await expect(se.revertDialog()).toBeVisible({timeout: 30_000});
                await new WorkflowPage(M, t).gotoEditorial(L.id);
                await table.expectVisible();
                const status = await table.revertDecision('Ada Writer');
                const s = await screen(M);
                const answer = confirmation(E);
                await se.revertDialog().getByRole('button', {name: 'Revert Decision', exact: true}).click();
                const staleStatus = (await answer).status();
                const after = await screen(E);
                record('log-L-reverted-stale', after);
                return {status, notices: s.notices, staleStatus, staleNotices: after.notices, staleDialog: flat(after.text.dialog).slice(0, 200)};
            }, M);
            await log('L7-reverted');
            await step(part, 'L-request-typed-with-response', async () => {
                await openRequestPage(E2, t, L, 'log-L-typed-page', {typed: true});
                return submitRequest(E2, t, 'log-L-typed-refused');
            }, E2);
            await log('L8-refused-request');
            await step(part, 'L-delete', async () => {
                const se = new P.AuthorResponseTable(E);
                await new WorkflowPage(E, t).gotoEditorial(L.id);
                await se.expectVisible();
                await se.openRowMenu('Ada Writer');
                await se.menuItem('Delete').click();
                await expect(se.deleteDialog()).toBeVisible({timeout: 30_000});
                await new WorkflowPage(M, t).gotoEditorial(L.id);
                await table.expectVisible();
                await table.deleteResponse('Ada Writer');
                await table.expectStatus('Ada Writer', P.STATUS.ready);
                const answer = E.waitForResponse((r) => /\/authorResponse\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 30_000});
                await se.deleteDialog().getByRole('button', {name: 'Delete response', exact: true}).click();
                const staleStatus = (await answer).status();
                await sleep(1500);
                const after = await screen(E);
                record('log-L-deleted-stale', after);
                return {staleStatus, staleNotices: after.notices, staleDialog: flat(after.text.dialog).slice(0, 200)};
            }, M);
            await log('L9-deleted');
            await step(part, 'L-changes-at-the-end', async () => ({submitted: await viewChanges(M, 'submitted', 'log-L-end'), modified: await viewChanges(M, 'modified', 'log-L-end')}), M);

            // The same log for the other levels that open the submission.
            for (const [who, name] of [['admin', 'admin'], [u.se, 'sectionEditor'], [u.fund, 'funding']]) {
                await step(part, `L-log-as-${name}`, async () => {
                    const page = await actor(who, t);
                    await new WorkflowPage(page, t).gotoEditorial(L.id);
                    const s = await screen(page);
                    record(`log-L-workflow-as-${name}`, s);
                    if (!(await page.getByRole('button', {name: 'Activity Log', exact: true}).count())) {
                        return {activityLogOffered: false, header: flat(s.text.dialog).slice(0, 200)};
                    }
                    const r = await readLog(page, t, L.id, `log-L-as-${name}`);
                    return {counts: r.counts, submitted: await viewChanges(page, 'submitted', `log-L-as-${name}`), modified: (await viewChanges(page, 'modified', `log-L-as-${name}`)).length};
                });
            }

            // Round 2, the co-author's response in one language; he is disabled, enabled, removed.
            await step(part, 'R-request', async () => {
                await openRequestPage(M, t, R, 'log-R-page');
                return submitRequest(M, t, 'log-R-sent');
            }, M);
            await step(part, 'R-respond', () => respond(B, t, R.id, {text: 'The co-author answers.', tick: 'Ben Beta', name: 'log-R-respond'}), B);
            await log('R1-submitted', R.id);
            await step(part, 'R-submitted-changes', () => viewChanges(M, 'submitted', 'log-R-changes'), M);
            const readBen = async (name, {reload = true} = {}) => {
                if (reload) {
                    await new WorkflowPage(M, t).gotoEditorial(R.id);
                }
                await table.expectVisible();
                await expect(table.row('Ben Beta')).toHaveCount(1, {timeout: 30_000});
                await expect(table.viewResponseButton('Ben Beta')).toBeVisible({timeout: 30_000});
                const s = await screen(M);
                record(name, s);
                const rows = (await table.rows().allInnerTexts()).map(flat);
                const participants = (await new ParticipantsPanel(M, t).rowLines()).map((l) => l.join(' | '));
                await table.openRowMenu('Ben Beta');
                const menu = await M.getByRole('menuitem').evaluateAll((els) => els.map((e) => `${e.innerText.trim()}${e.getAttribute('aria-disabled') === 'true' || e.disabled || e.hasAttribute('data-disabled') ? ' (greyed)' : ''}`));
                await table.closeRowMenu();
                const win = await openWindow(M, () => table.viewResponseButton('Ben Beta').click({timeout: 30_000}), new P.AuthorResponseWindow(M, {editor: true}));
                record(`${name}-view`, await screen(M));
                const view = flat(await win.modal().innerText());
                const buttons = {modify: await win.modifyButton().isEnabled(), complete: await win.markCompleteButton().isEnabled()};
                await win.cancel();
                return {rows, participants, menu, view, buttons};
            };
            await step(part, 'R-ben-enabled', () => readBen('log-R-ben-enabled'), M);
            await step(part, 'R-disable-ben', () => setAccount(M, t, mail.ben, 'Ben Beta', 'Disable'), M);
            await step(part, 'R-ben-disabled', () => readBen('log-R-ben-disabled'), M);
            await step(part, 'R-enable-ben', () => setAccount(M, t, mail.ben, 'Ben Beta', 'Enable'), M);
            await step(part, 'R-remove-ben', async () => {
                const panel = new ParticipantsPanel(M, t);
                await panel.goto(R.id);
                await table.expectVisible();
                const dialog = await panel.openRemove('Ben Beta', 'Author');
                await dialog.ok();
                await expect(panel.row('Ben Beta', 'Author')).toHaveCount(0, {timeout: 30_000});
                return readBen('log-R-ben-removed', {reload: false});
            }, M);
            await step(part, 'R-modify', async () => {
                const form = await (await openView(M, t, R.id, 'Ben Beta')).openModify();
                await form.fillBody('The co-author answers, revised.');
                return form.saveChanges();
            }, M);
            await step(part, 'R-complete', async () => (await openView(M, t, R.id, 'Ben Beta')).markAsComplete(), M);
            await step(part, 'R-revert', async () => {
                await new WorkflowPage(M, t).gotoEditorial(R.id);
                await table.expectStatus('Ben Beta', /Response completed by/i);
                return table.revertDecision('Ben Beta');
            }, M);
            await log('R2-reverted', R.id);
            await step(part, 'R-modified-changes', () => viewChanges(M, 'modified', 'log-R-changes'), M);
            await step(part, 'R-delete', async () => {
                await new WorkflowPage(M, t).gotoEditorial(R.id);
                await table.expectVisible();
                await table.deleteResponse('Ben Beta');
                await expect(table.row('Ben Beta')).toHaveCount(0, {timeout: 30_000});
                return (await table.rows().allInnerTexts()).map(flat);
            }, M);
            await log('R3-deleted', R.id);
        }
    } finally {
        for (const b of open) {
            await b.close().catch(() => {});
        }
    }
});
