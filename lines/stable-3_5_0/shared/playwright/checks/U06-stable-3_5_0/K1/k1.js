// U06 on stable-3_5_0, claim check, chunk K1: the send wizard and the Invitations table. Spec: Purpose, Actors (the
// sending rows), Fields (the send wizard), Rules 1, 3, 11, 12, 15, 16, Settings `"Forms" languages`, register A3, A8,
// A12, A14, A15, A17. Holds what main's kept scripts (SW22, Ks27, S02, H13D of shared/playwright/checks/U06/), run on
// this version, leave open. Helpers in lib.js. Every part seeds its own scratch contexts (tag u06sk1…) and changes
// nothing site-wide.
//
// PART=… (default all, in this order):
//   roles     per permission level that opens Users & Roles: the button, a send with an edited subject and body, the
//             row's menu, "Edit Invitation", "Cancel Invite" dismissed and confirmed; the made-up type as other roles
//   search    the search step: empty, Enter, username, email in another case, spaces, ORCID iD bare, a part of a name,
//             an account of another journal; what the details step then holds; the Email box's own refusals; a member's
//             address in capitals sent and its link opened
//   rows      the role rows: names of one, two and three rows, a label pressed, blank fields, Reviewer, "Remove Role",
//             a member's Edit page
//   nav       "Cancel" on every step with nothing typed and with something typed, the three ways in; "Back" and the
//             steps line; the browser's Back; leaving from the compose step; an emptied subject; the template finder
//   states    statuses, six rows and the pager, a wizard left half-way, an invitation past its deadline, a member
//             invited twice, the same address in two journals, "Edit Invitation" opened and left, a stale table
//   lang      the language buttons of the name boxes: English and French journals, both screen languages, a journal
//             with French alone; the greeting; "Forms" ticked and unticked on Settings › Website › Languages
//   logs      A14 and A17: the PHP messages each way into the wizard writes, one and two form languages, with and
//             without names, in English and in French
//   settings  "Enrollment-based Masthead" and "Reviewers" on and off; the Roles tab's names beside the role select's
//   again     A15's second way ("Edit Invitation", names, "Back") on an invitation sent without names, with both and
//             with one; the row of an account of another journal after its holder opened the emailed link
//   change    A3's reach: a second email change on Profile › Contact, then the first message's links
//
// Run (per app; twice, PROBE_RUN=s2 then s3; s1 was an aborted shakedown):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s2 PROBE_FEATURE=U06-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U06-stable-3_5_0/K1/k1.js
// Facts: k1-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. Records, asserts nothing.
const path = require('path');
const {forEachApp, launch, signIn, signOut, record, loc, note, idle, tag, sql, serverLog} = require('../../../probe');
const L = require('./lib.js');
const {T, flat, rel, sleep, today, invTable, usersTable, rowsOf, newRow, snap, access, wiz, dialogOf, open, press, search, fillRow, toCompose, invite, send, mailOf, shown, land, rowMenu, editInvitation, phpSince} = L;

// The page objects of the version driven: without PKP_E2E_LINE this script drives `main` (shared/playwright/checks/U06/I1229/).
const LINE = path.resolve(__dirname, /^stable/.test(process.env.PKP_E2E_LINE || '') ? '../../../../..' : '../../../../../../..');
const ROLE = {ojs: 'Copyeditor', omp: 'Copyeditor', ops: 'Moderator'};
const ROLE2 = {ojs: 'Proofreader', omp: 'Proofreader', ops: 'Editorial Board Member'};
const ORCID_ID = 'https://sandbox.orcid.org/0000-0002-1694-233X';
const FR = {supportedLocales: ['en', 'fr_CA']};
const lastButton = async (page) => { await page.locator('main button').last().click(); await sleep(700); await idle(page); };

const PARTS = {
    async roles(app, F, S, t) {
        const levels = app.name === 'ops' ? [['mgr', 'manager']] : [['mgr', 'manager'], ['ped', 'productionEditor'], ['edi', 'editor']];
        await app.api.createContext({tag: t, users: [...levels, ['aut', 'author']].map(([k, r]) => ({username: `${k}${t}`, roles: [r]}))});
        const p = await S.page();
        for (const [k, user] of [['admin', 'admin'], ...levels.map(([x]) => [x, `${x}${t}`])]) {
            await S.step(k, async () => {
                const to = `r${k}${t}@mail.test`;
                await signIn(p, user);
                await access(p, t);
                await snap(p, `roles-${k}-users`);
                const o = F[k] = {buttons: await p.getByRole('button', {name: 'Invite to a role'}).count(), tab: await p.locator('main [role="tab"][aria-selected="true"]').first().innerText()};
                await p.getByRole('button', {name: 'Invite to a role'}).click();
                await p.locator('input[name="search"]').waitFor({timeout: T});
                o.wizard = rel(p.url());
                await search(p, to);
                await fillRow(p, {role: ROLE[app.name]});
                await toCompose(p);
                const body = p.frameLocator('iframe').first().locator('body');
                await body.click();
                await p.keyboard.press('Control+End');
                await p.keyboard.type(` Extra words ${t}${k}.`);
                await p.locator('input[name="subject"]').click();
                o.sent = await invite(p, `Edited subject ${t}${k}`);
                o.dialogButtons = (await dialogOf(p)).buttons;
                await p.getByRole('button', {name: 'View All Users'}).click();
                await p.waitForURL(/management\/settings\/access/, {timeout: T});
                await p.locator('main table tbody tr').first().waitFor({timeout: T});
                await idle(p);
                o.landed = rel(p.url());
                const m = await mailOf(app, to, `Edited subject ${t}${k}`);
                o.mail = {subject: m.subject, extra: m.body.includes(`Extra words ${t}${k}.`)};
                o.menu = await editInvitation(p, t, to, `roles-${k}-edit`);
                o.edit = await wiz(p);
                await access(p, t);
                const row = () => invTable(p).locator('tbody tr').filter({hasText: to});
                await rowMenu(p, row(), 'Cancel Invite');
                o.cancelDialog = await dialogOf(p);
                await p.getByRole('dialog').last().getByRole('button', {name: 'Cancel', exact: true}).click();
                await sleep(600);
                o.rowAfterDismiss = await row().count();
                await rowMenu(p, row(), 'Cancel Invite');
                await p.getByRole('dialog').last().getByRole('button', {name: 'Cancel Invitation', exact: true}).click();
                await sleep(1500);
                await idle(p);
                o.rowAfterCancel = await row().count();
                await access(p, t);
                o.rowAfterReload = await row().count();
            });
        }
        await S.step('madeUpType', async () => {
            const v = await S.page('visitor');
            F.madeUp = {signedOut: await land(v, `/index.php/${t}/invitation/create/nosuchtype`, 'roles-nosuchtype-signed-out')};
            await signIn(p, `aut${t}`);
            F.madeUp.author = await land(p, `/index.php/${t}/invitation/create/nosuchtype`, 'roles-nosuchtype-author');
            F.madeUp.authorAccess = await land(p, `/index.php/${t}/management/settings/access`, 'roles-author-access');
            await signIn(p, `mgr${t}`);
            for (const w of ['nosuchtype', 'reviewerAccess', 'registrationAccess', 'changeProfileEmail', '123', '']) F.madeUp[`manager:${w}`] = await land(p, `/index.php/${t}/invitation/create${w ? `/${w}` : ''}`, `roles-type-${w || 'none'}`);
        });
    },

    async search(app, F, S, t) {
        await app.api.createContext({tag: `${t}o`, users: [{username: `oth${t}`, givenName: 'Otto', familyName: 'Elsewhere', roles: ['author']}]});
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']},
            {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', affiliation: 'Member Institute', roles: ['author', 'reader'], orcid: ORCID_ID, orcidIsVerified: true}]});
        const p = await S.page();
        await signIn(p, `mgr${t}`);
        await S.step('empty', async () => {
            await open(p, t);
            await loc(p, 'Send wizard: search box', p.locator('input[name="search"]'));
            await press(p, 'Search User');
            F.empty = await wiz(p);
            await snap(p, 'search-empty');
            await p.locator('input[name="search"]').fill('   ');
            await press(p, 'Search User');
            F.spaces = await wiz(p);
            await p.locator('input[name="search"]').fill(`mem${t}@mail.test`);
            await p.locator('input[name="search"]').press('Enter');
            await sleep(1500);
            await idle(p);
            F.enterKey = await wiz(p);
            await snap(p, 'search-enter');
        });
        F.phrases = {};
        for (const [k, q] of [['email', `mem${t}@mail.test`], ['username', `mem${t}`], ['emailCapitals', `MEM${t}@mail.test`], ['usernameCapitals', `MEM${t}`], ['emailPadded', `  mem${t}@mail.test `],
            ['orcidBare', ORCID_ID.split('/').pop()], ['orcidUrl', ORCID_ID], ['givenName', 'Mira'], ['fullName', 'Mira Member'], ['otherJournalEmail', `oth${t}@mail.test`], ['otherJournalUsername', `oth${t}`],
            ['newcomer', `new${t}@mail.test`], ['noDot', `new${t}@localhost`], ['words', 'nobody at all']]) {
            await S.step(`phrase-${k}`, async () => {
                await open(p, t);
                await search(p, q);
                const w = await wiz(p);
                F.phrases[k] = {q, message: w.message, step: w.step, boxes: w.boxes, readOnly: w.readOnly, rows: w.rows, buttons: w.buttons};
                await snap(p, `search-${k}`);
            });
        }
        await S.step('emailBox', async () => {
            F.emailBox = {};
            for (const [k, v] of [['blank', ''], ['malformed', 'notanemail'], ['noDot', `new${t}@localhost`], ['memberAddress', `mem${t}@mail.test`], ['otherAccountAddress', `oth${t}@mail.test`], ['corrected', `fixed${t}@mail.test`]]) {
                await open(p, t);
                await search(p, 'nobody at all');
                await p.locator('input[name="inviteeEmail"]').fill(v);
                await fillRow(p, {role: ROLE[app.name]});
                await press(p, 'Save And Continue');
                const s = await snap(p, `search-emailbox-${k}`);
                const w = await wiz(p);
                F.emailBox[k] = {step: w.step, errors: w.errors, boxes: w.boxes, notices: s.notices, summary: flat((s.text.main.match(/\d+ errors? detected[^\n]*/) || [''])[0])};
                if (['memberAddress', 'otherAccountAddress'].includes(k) && /STEP 3/.test(w.step)) {
                    // the stored subject arrives after the step: typed over earlier, the marker is lost
                    await p.waitForFunction(() => document.querySelector('input[name="subject"]')?.value, null, {timeout: T});
                    F.emailBox[k].sent = await invite(p, `Box${t}${k}`);
                    await access(p, t);
                    F.emailBox[k].rows = (await rowsOf(invTable(p))).filter((r) => r.toLowerCase().includes(v));
                    const m = await mailOf(app, v, `Box${t}${k}`);
                    F.emailBox[k].mail = shown(m);
                    const q = await S.page('visitor');
                    F.emailBox[k].link = await land(q, m.accept, `search-emailbox-${k}-accept`);
                }
            }
        });
        await S.step('capitalsSent', async () => {
            const to = `MEM${t}@mail.test`;
            const o = F.capitals = {};
            o.sent = await send(p, t, {to, given: 'Typed', role: ROLE[app.name], marker: `Caps${t}`});
            await access(p, t);
            o.rows = await rowsOf(invTable(p));
            const m = await mailOf(app, to, `Caps${t}`);
            o.mail = shown(m);
            o.stored = sql(app, `select invitation_id, user_id, email, status from invitations where lower(email) = lower('${to}') or user_id = (select user_id from users where username = 'mem${t}') order by 1`).split('\n');
            const v = await S.page('visitor');
            o.link = await land(v, m.accept, 'search-capitals-accept');
            o.after = sql(app, `select count(*) from users where lower(email) = lower('${to}')`);
        });
        await S.step('memberByUsernameSent', async () => {
            const o = F.member = {};
            o.sent = await send(p, t, {to: `mem${t}`, role: ROLE2[app.name], marker: `Mem${t}`});
            await access(p, t);
            o.rows = await rowsOf(invTable(p));
            await rowMenu(p, invTable(p).locator('tbody tr').filter({hasText: 'Mira Member'}).first(), 'Cancel Invite');
            o.cancelDialog = await dialogOf(p);
            await snap(p, 'search-member-cancel-dialog');
            await p.getByRole('dialog').last().getByRole('button', {name: 'Cancel', exact: true}).click();
            await editInvitation(p, t, 'Mira Member');
            o.edit = await wiz(p);
            await snap(p, 'search-member-edit-invitation');
        });
    },

    async rows(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author', 'reader']}]});
        const p = await S.page();
        await signIn(p, `mgr${t}`);
        const names = async () => {
            const out = [];
            for (const r of await p.locator('main tbody tr').all()) for (const c of await r.locator('select, input').all()) out.push(`${await c.getAttribute('name')}: ${flat((await c.ariaSnapshot()).split('\n')[0], 200)}`);
            return out;
        };
        const label = async (n, text) => {
            await p.locator('main tbody tr').nth(n).locator('label').filter({hasText: text}).first().click();
            return p.evaluate(() => { const rows = [...document.querySelectorAll('main tbody tr')]; const e = document.activeElement; return {field: e.getAttribute('name'), row: rows.findIndex((r) => r.contains(e)) + 1}; });
        };
        await S.step('names', async () => {
            await open(p, t);
            await search(p, `n${t}@mail.test`);
            F.one = await wiz(p);
            F.names1 = await names();
            await press(p, 'Add Another Role');
            F.names2 = await names();
            F.labelRow2 = await label(1, 'Start Date');
            F.labelRow1 = await label(0, 'Start Date');
            await press(p, 'Add Another Role');
            F.names3 = await names();
            await snap(p, 'rows-three');
        });
        await S.step('blank', async () => {
            await open(p, t);
            await search(p, `b${t}@mail.test`);
            await press(p, 'Save And Continue');
            F.blank = await wiz(p);
            await snap(p, 'rows-blank-refused');
            await fillRow(p, {role: ROLE[app.name], date: null});
            await press(p, 'Save And Continue');
            F.dateBlank = await wiz(p);
            await fillRow(p, {date: '2020-01-01', masthead: null});
            F.dateErrorAfterTyping = (await wiz(p)).errors;
            await press(p, 'Save And Continue');
            F.pastDate = await wiz(p);
            await snap(p, 'rows-past-date');
        });
        await S.step('twoRoles', async () => {
            await open(p, t);
            await search(p, `w${t}@mail.test`);
            await fillRow(p, {role: ROLE[app.name]});
            await press(p, 'Add Another Role');
            F.optionsRow2 = await newRow(p, 1).locator('select[name="userGroupId"] option').evaluateAll((os) => os.map((o) => `${o.textContent.trim()}${o.disabled ? ' [off]' : ''}`));
            await press(p, 'Save And Continue');
            F.secondBlank = await wiz(p);
            await newRow(p, 0).getByRole('button', {name: 'Remove Role'}).click();
            await sleep(500);
            F.firstRemoved = await wiz(p);
            await fillRow(p, {role: ROLE2[app.name], masthead: 'Does not appear on the masthead'});
            await toCompose(p);
            F.twoSent = await invite(p, `Rows${t}`);
            const m = await mailOf(app, `w${t}@mail.test`, `Rows${t}`);
            F.twoMail = m.roles;
        });
        if (app.name !== 'ops') await S.step('reviewer', async () => {
            await open(p, t);
            await search(p, `v${t}@mail.test`);
            const label2 = app.name === 'ojs' ? 'Reviewer' : 'Internal Reviewer';
            await fillRow(p, {role: label2, masthead: null});
            F.reviewer = await wiz(p);
            await toCompose(p);
            F.reviewerSent = await invite(p, `Rev${t}`);
        });
        await S.step('memberEdit', async () => {
            await access(p, t);
            await rowMenu(p, usersTable(p).locator('tbody tr').filter({hasText: `mem${t}@`}), /^Edit$/);
            await p.locator('select[name="masthead"]').first().waitFor({timeout: T});
            await idle(p);
            F.memberEdit = await wiz(p);
            F.memberNames = await names();
            F.heldHaveDateInputs = await p.locator('main tbody input').count();
            await press(p, 'Add Another Role');
            F.memberNamesAdded = await names();
            F.memberLabelLast = await label(2, 'Start Date');
            await snap(p, 'rows-member-edit');
        });
    },

    async nav(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author']}, {username: `two${t}`, givenName: 'Tom', familyName: 'Second', roles: ['author']}]});
        const p = await S.page();
        const asked = [];
        p.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
        await signIn(p, `mgr${t}`);
        const cancel = async (name) => {
            asked.length = 0;
            await p.locator('main').getByRole('button', {name: 'Cancel', exact: true}).last().click();
            await sleep(1200);
            await idle(p);
            const d = await dialogOf(p);
            await snap(p, `nav-cancel-${name}`);
            const o = {dialog: d, browser: [...asked], url: rel(p.url())};
            if (d) {
                await p.getByRole('dialog').last().getByRole('button', {name: 'Go Back'}).click();
                await sleep(600);
                o.afterGoBack = {url: rel(p.url()), dialog: await dialogOf(p), boxes: (await wiz(p)).boxes};
                await p.locator('main').getByRole('button', {name: 'Cancel', exact: true}).last().click();
                await p.getByRole('dialog').last().getByRole('button', {name: 'Cancel Invite'}).click();
                await p.waitForURL(/settings\/access/, {timeout: T}).catch(() => {});
                await idle(p);
                o.afterConfirm = rel(p.url());
            }
            return o;
        };
        F.cancel = {};
        await S.step('cancelCreate', async () => {
            await open(p, t); F.cancel.searchUntouched = await cancel('search-untouched');
            await open(p, t); await p.locator('input[name="search"]').fill('typed only'); F.cancel.searchTyped = await cancel('search-typed');
            await open(p, t); await search(p, `c${t}@mail.test`); F.cancel.detailsUntouched = await cancel('details-untouched');
            await open(p, t); await search(p, `mem${t}`); F.cancel.memberUntouched = await cancel('member-untouched');
            await open(p, t); await search(p, `c${t}@mail.test`); await fillRow(p, {role: ROLE[app.name]}); await toCompose(p); F.cancel.compose = await cancel('compose');
            F.cancel.rows = await rowsOf(invTable(p));
        });
        const to = `e${t}@mail.test`;
        await S.step('cancelEdit', async () => {
            F.sent = await send(p, t, {to, given: 'Eva', family: 'First', role: ROLE[app.name], marker: `Nav${t}`});
            await editInvitation(p, t, to); F.cancel.editUntouched = await cancel('edit-untouched');
            await editInvitation(p, t, to); await p.locator('input[name^="givenName"]').first().fill('Evita'); F.cancel.editTyped = await cancel('edit-typed');
            const member = async () => { await access(p, t); await rowMenu(p, usersTable(p).locator('tbody tr').filter({hasText: `mem${t}@`}), /^Edit$/); await p.locator('select[name="masthead"]').first().waitFor({timeout: T}); await idle(p); };
            await member(); F.cancel.memberEditUntouched = await cancel('member-edit-untouched');
            await member(); await press(p, 'Add Another Role'); F.cancel.memberEditChanged = await cancel('member-edit-changed');
            await access(p, t); F.cancel.rowsAfter = await rowsOf(invTable(p));
        });
        // A15's second way: "Edit Invitation", names typed, on to the email step, "Back", sent; the role row beside them
        await S.step('editBack', async () => {
            const o = F.editBack = {};
            await editInvitation(p, t, to);
            await p.locator('input[name^="givenName"]').first().fill('Changed');
            await p.locator('input[name^="familyName"]').first().fill('Later');
            await fillRow(p, {role: ROLE2[app.name], masthead: 'Does not appear on the masthead'});
            await toCompose(p);
            await press(p, 'Back');
            o.back = await wiz(p);
            await snap(p, 'nav-edit-back');
            await toCompose(p);
            o.sent = await invite(p, `EditBack${t}`);
            await access(p, t);
            o.rows = await rowsOf(invTable(p));
            o.mail = shown(await mailOf(app, to, `EditBack${t}`));
        });
        await S.step('createBack', async () => {
            const o = F.createBack = {};
            await open(p, t);
            await search(p, `k${t}@mail.test`);
            await p.locator('input[name^="givenName"]').first().fill('Kim');
            await fillRow(p, {role: ROLE[app.name]});
            await toCompose(p);
            await p.locator('input[name="subject"]').fill('Typed subject');
            await press(p, 'Back');
            o.back = await wiz(p);
            await toCompose(p);
            o.subjectAgain = await p.locator('input[name="subject"]').inputValue();
            o.sent = await invite(p, `CreateBack${t}`);
            await access(p, t);
            o.rows = await rowsOf(invTable(p));
        });
        // The steps line's "Search User" pressed in place of "Back"
        await S.step('stepsLine', async () => {
            const o = F.stepsLine = {};
            const stepBack = async () => { await p.getByRole('list', {name: 'Complete the steps for this invitation'}).getByRole('button', {name: /Search User/}).click(); await p.locator('input[name="search"]').waitFor({timeout: T}); await idle(p); };
            await open(p, t);
            await search(p, `l1${t}@mail.test`);
            await p.locator('input[name^="givenName"]').first().fill('Lina');
            await fillRow(p, {role: ROLE[app.name]});
            await stepBack();
            o.searchStep = await wiz(p);
            await search(p, `l2${t}@mail.test`);
            o.otherNewcomer = await wiz(p);
            await toCompose(p);
            o.sent = await invite(p, `Line${t}`);
            await access(p, t);
            o.rows = (await rowsOf(invTable(p))).filter((r) => /l[12]u06/.test(r));
            // the control: the same with "Back"
            await open(p, t);
            await search(p, `two${t}`);
            await press(p, 'Back');
            await search(p, `l4${t}@mail.test`);
            o.controlBack = await wiz(p);
        });
        await S.step('browserBack', async () => {
            const o = F.browserBack = {};
            await access(p, t);
            await p.getByRole('button', {name: 'Invite to a role'}).click();
            await p.locator('input[name="search"]').waitFor({timeout: T});
            await search(p, `h${t}@mail.test`);
            await p.locator('input[name^="givenName"]').first().fill('Hal');
            o.before = rel(p.url());
            await p.goBack().catch(() => {});
            await sleep(1200);
            await idle(p);
            o.first = await wiz(p);
            await snap(p, 'nav-browser-back-1');
            await p.goBack().catch(() => {});
            await sleep(1200);
            await idle(p);
            o.second = {url: rel(p.url()), h1: flat(await p.locator('h1').first().innerText().catch(() => ''))};
        });
        await S.step('reload', async () => {
            await open(p, t);
            await search(p, `h${t}@mail.test`);
            await p.locator('input[name^="givenName"]').first().fill('Hal');
            asked.length = 0;
            await p.reload();
            await idle(p);
            F.reload = {asked: [...asked], ...(await wiz(p))};
            await snap(p, 'nav-reload-details');
        });
        await S.step('leaveCompose', async () => {
            const o = F.leaveCompose = {};
            await access(p, t);
            o.rowsBefore = await rowsOf(invTable(p));
            await open(p, t);
            await search(p, `q${t}@mail.test`);
            await fillRow(p, {role: ROLE[app.name]});
            await toCompose(p);
            asked.length = 0;
            await p.locator('main').getByRole('link', {name: 'Users & Roles'}).click();
            await p.waitForURL(/settings\/access/, {timeout: T});
            await idle(p);
            o.asked = [...asked];
            o.url = rel(p.url());
            o.rowsAfter = await rowsOf(invTable(p));
            o.stored = sql(app, `select status, expiry_date is null from invitations where email = 'q${t}@mail.test'`);
        });
        await S.step('compose', async () => {
            const o = F.compose = {};
            await open(p, t);
            await search(p, `s${t}@mail.test`);
            await fillRow(p, {role: ROLE[app.name]});
            await toCompose(p);
            const s = await snap(p, 'nav-compose');
            o.boxes = await p.locator('main input, main textarea').evaluateAll((es) => es.filter((e) => e.getClientRects().length).map((e) => `${e.name || e.id}=${e.value}`));
            o.text = flat(s.text.main, 900);
            await p.locator('input[name="subject"]').fill('');
            await p.locator('main').getByRole('button', {name: 'Invite user to the role'}).click();
            await sleep(2500);
            await idle(p);
            const e = await snap(p, 'nav-compose-no-subject');
            o.noSubject = {dialog: await dialogOf(p), notices: e.notices, wiz: await wiz(p), main: flat(e.text.main, 700)};
            if (o.noSubject.dialog) o.noSubjectMail = shown(await mailOf(app, `s${t}@mail.test`, `/invitation/accept`));
        });
        await S.step('templates', async () => {
            const o = F.templates = {};
            await open(p, t);
            await search(p, `y${t}@mail.test`);
            await fillRow(p, {role: ROLE[app.name]});
            await toCompose(p);
            const results = () => p.getByRole('list', {name: 'Search Results'}).getByRole('button').allInnerTexts().then((a) => a.map((x) => flat(x, 60)));
            const bodyText = () => p.frameLocator('iframe').first().locator('body').innerText().then((x) => flat(x, 160));
            o.start = await results();
            const find = p.getByRole('searchbox', {name: 'Find Template'});
            for (const q of ['Password', 'Decline', 'zzznothing']) {
                await find.fill('');
                await find.pressSequentially(q, {delay: 20});
                await sleep(1500);
                await idle(p);
                o[q] = await results();
                await snap(p, `nav-templates-${q}`);
            }
            await find.fill('');
            await find.pressSequentially('Password Reset', {delay: 20});
            await sleep(1500);
            await idle(p);
            o.before = {subject: await p.locator('input[name="subject"]').inputValue(), body: await bodyText()};
            await p.getByRole('list', {name: 'Search Results'}).getByRole('button').first().click();
            await sleep(2000);
            await idle(p);
            o.picked = {subject: await p.locator('input[name="subject"]').inputValue(), body: await bodyText(), dialog: await dialogOf(p)};
            await snap(p, 'nav-templates-picked');
            await find.fill('');
            await sleep(1500);
            await idle(p);
            o.cleared = await results();
            const own = p.getByRole('list', {name: 'Search Results'}).getByRole('button').filter({hasText: 'User Invited to Role'});
            const def = (await own.count()) ? own.first() : p.locator('main button').filter({hasText: 'User Invited to Role'}).first();
            await def.click();
            await sleep(2000);
            await idle(p);
            o.pickedOwn = {subject: await p.locator('input[name="subject"]').inputValue(), body: await bodyText()};
        });
    },

    async states(app, F, S, t) {
        const users = [{username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author']}];
        await app.api.createContext({tag: t, users});
        await app.api.createContext({tag: `${t}b`, users: [{username: `mgr${t}`, roles: ['manager']}]});
        const p = await S.page();
        const v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        const role = ROLE[app.name];
        const mails = {};
        const stored = () => sql(app, `select coalesce(email, 'user'), status, expiry_date is null from invitations where context_id in (select context_id from invitations where email like '%${t}@mail.test' limit 1) order by invitation_id`).split('\n');
        await S.step('six', async () => {
            F.sent = [];
            for (const k of ['a', 'b', 'c', 'd', 'e', 'f']) {
                F.sent.push(await send(p, t, {to: `${k}${t}@mail.test`, given: `N${k}`, family: 'Six', role, marker: `St${t}${k}`}));
                mails[k] = await mailOf(app, `${k}${t}@mail.test`, `St${t}${k}`);
            }
            await access(p, t);
            const table = async () => ({heading: flat(await p.locator('main h3').first().innerText()), rows: await rowsOf(invTable(p))});
            F.page1 = await table();
            await snap(p, 'states-page-1');
            await p.locator('main').getByRole('button', {name: /^Next/}).first().click();
            await sleep(1000);
            await idle(p);
            F.page2 = await table();
            await snap(p, 'states-page-2');
            F.statuses = stored();
        });
        await S.step('leave', async () => {
            const o = F.leaves = {};
            await signOut(v).catch(() => {});
            await land(v, mails.a.decline, 'states-decline');
            await v.getByRole('button', {name: 'Confirm Decline Invitation'}).click();
            await v.waitForURL(/\/login/, {waitUntil: 'commit', timeout: T}).catch(() => {});
            await idle(v);
            // past its deadline: the stored deadline moved back, no screen does it
            sql(app, `update invitations set expiry_date = now() at time zone 'utc' - interval '1 day' where email = 'b${t}@mail.test'`);
            o.expiredAccept = await land(v, mails.b.accept, 'states-expired-accept');
            o.expiredDecline = await land(v, mails.b.decline, 'states-expired-decline');
            await access(p, t);
            o.rows = await rowsOf(invTable(p));
            o.stored = stored();
            await snap(p, 'states-after-decline-and-deadline');
            // the control: a pending one still opens
            o.pending = await land(v, mails.c.accept, 'states-pending-accept');
        });
        await S.step('memberTwice', async () => {
            const o = F.memberTwice = {};
            const m = `mem${t}@mail.test`;
            await send(p, t, {to: m, role, marker: `M1${t}`});
            const one = await mailOf(app, m, `M1${t}`);
            await open(p, t);
            await search(p, `mem${t}`);
            o.secondDetails = await wiz(p);
            await fillRow(p, {role: ROLE2[app.name]});
            await toCompose(p);
            o.secondSent = await invite(p, `M2${t}`);
            const two = await mailOf(app, m, `M2${t}`);
            await access(p, t);
            o.rows = (await rowsOf(invTable(p))).filter((r) => r.includes(m));
            const next = p.locator('main').getByRole('button', {name: /^Next/}).first();
            if (!o.rows.length && (await next.isEnabled().catch(() => false))) { await next.click(); await sleep(1000); await idle(p); o.rows = (await rowsOf(invTable(p))).filter((r) => r.includes(m)); }
            o.first = await land(v, one.accept, 'states-member-first-link');
            o.firstDecline = await land(v, one.decline, 'states-member-first-decline');
            o.second = await land(v, two.accept, 'states-member-second-link');
        });
        await S.step('twoJournals', async () => {
            const o = F.twoJournals = {};
            const to = `c${t}@mail.test`;
            await send(p, `${t}b`, {to, role, marker: `Other${t}`});
            const other = await mailOf(app, to, `Other${t}`);
            await access(p, `${t}b`);
            o.rowsB = await rowsOf(invTable(p));
            o.linkA = await land(v, mails.c.accept, 'states-two-journals-a');
            o.linkB = await land(v, other.accept, 'states-two-journals-b');
        });
        await S.step('editLeft', async () => {
            const o = F.editLeft = {};
            const to = `d${t}@mail.test`;
            await editInvitation(p, t, to);
            o.prefilled = await wiz(p);
            await fillRow(p, {role: ROLE2[app.name]});
            await toCompose(p);
            await access(p, t);
            o.row = (await rowsOf(invTable(p))).filter((r) => r.includes(to));
            o.oldLink = await land(v, mails.d.accept, 'states-edit-left-old-link');
        });
        await S.step('stale', async () => {
            const o = F.stale = {};
            const to = `e${t}@mail.test`;
            await access(p, t);
            const second = await S.page('second');
            await signIn(second, `mgr${t}`);
            await access(second, t);
            await land(v, mails.e.decline, 'states-stale-decline');
            await v.getByRole('button', {name: 'Confirm Decline Invitation'}).click();
            await v.waitForURL(/\/login/, {waitUntil: 'commit', timeout: T}).catch(() => {});
            await idle(v);
            await rowMenu(p, invTable(p).locator('tbody tr').filter({hasText: to}), 'Cancel Invite');
            await p.getByRole('dialog').last().getByRole('button', {name: 'Cancel Invitation', exact: true}).click();
            await sleep(2000);
            await idle(p);
            const s = await snap(p, 'states-stale-cancel');
            o.cancel = {dialog: await dialogOf(p), notices: s.notices, rows: await rowsOf(invTable(p).first()).catch(() => null)};
            await rowMenu(second, invTable(second).locator('tbody tr').filter({hasText: to}), /^Edit$/);
            await second.getByRole('dialog').last().getByRole('button', {name: 'Edit Invitation', exact: true}).click();
            await sleep(2500);
            await idle(second);
            const e = await snap(second, 'states-stale-edit');
            o.edit = {url: rel(e.url), main: flat(e.text.main, 200)};
        });
    },

    async lang(app, F, S, t) {
        const J = {en: `${t}e`, fr: `${t}f`, fo: `${t}o`, tick: `${t}k`};
        const mgr = [{username: `mgr${t}`, roles: ['manager']}];
        const name = {en: `English name ${t}`, fr_CA: `Nom francais ${t}`};
        await app.api.createContext({tag: J.en, context: {...FR, supportedFormLocales: ['en', 'fr_CA'], name}, users: mgr});
        await app.api.createContext({tag: J.fr, context: {...FR, primaryLocale: 'fr_CA', supportedFormLocales: ['fr_CA', 'en'], name}, users: mgr});
        await app.api.createContext({tag: J.fo, context: {...FR, primaryLocale: 'fr_CA', supportedFormLocales: ['fr_CA'], name}, users: mgr});
        await app.api.createContext({tag: J.tick, context: {...FR, name: {en: name.en}}, users: mgr});
        const p = await S.page();
        const v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        F.sitePrimary = sql(app, 'select primary_locale from site');
        F.boxes = {};
        const lookAt = async (ctx, l, key) => {
            await open(p, ctx, l);
            await p.locator('input[name="search"]').fill(`${key}${t}@mail.test`);
            await lastButton(p);
            await p.locator('select[name="userGroupId"]').first().waitFor({timeout: T});
            await idle(p);
            const pick = (w) => ({languages: w.languages, boxes: w.boxes, completed: w.completed});
            const o = {arrives: pick(await wiz(p))};
            await snap(p, `lang-${key}-arrives`);
            const btns = p.locator('main .pkpFormLocales button');
            for (let i = 0, n = await btns.count(); i < n; i++) {
                const b = btns.nth(i);
                const label = flat(await b.innerText());
                await b.click();
                await sleep(400);
                o[`${label} pressed`] = pick(await wiz(p));
                await b.click();
                await sleep(400);
                o[`${label} pressed again`] = pick(await wiz(p));
            }
            return o;
        };
        for (const [key, ctx, l] of [['enEn', J.en, '/en'], ['enFr', J.en, '/fr_CA'], ['frEn', J.fr, '/en'], ['frFr', J.fr, '/fr_CA'], ['foEn', J.fo, '/en'], ['foFr', J.fo, '/fr_CA'], ['oneLanguage', J.tick, '/en']]) {
            await S.step(`boxes-${key}`, async () => { F.boxes[key] = await lookAt(ctx, l, key.toLowerCase()); });
        }
        // The greeting: which name, by which box was filled
        F.greeting = {};
        for (const [key, ctx, fill] of [['frBoth', J.fr, {en: 'Nova', fr_CA: 'Noemie'}], ['frEnglishOnly', J.fr, {en: 'Nova'}], ['frFrenchOnly', J.fr, {fr_CA: 'Noemie'}], ['foFrench', J.fo, {fr_CA: 'Noemie'}], ['foEnglish', J.fo, {en: 'Nova'}], ['enFrenchOnly', J.en, {fr_CA: 'Noemie'}]]) {
            await S.step(`greeting-${key}`, async () => {
                const to = `g${key.toLowerCase()}${t}@mail.test`;
                await open(p, ctx, '/en');
                await search(p, to);
                for (const [l, val] of Object.entries(fill)) {
                    const box = p.locator(`input[name="givenName-${l}"]`);
                    if (!(await box.isVisible().catch(() => false))) await p.locator('main .pkpFormLocales button').first().click();
                    await box.fill(val);
                }
                await newRow(p).locator('select[name="userGroupId"]').selectOption({index: 3});
                await fillRow(p, {});
                await toCompose(p);
                await snap(p, `lang-compose-${key}`);
                const sent = await invite(p, `Gr${t}${key}`);
                const m = await mailOf(app, to, `Gr${t}${key}`);
                F.greeting[key] = {sent, to: m.to, greeting: m.greeting, start: flat(m.body, 260)};
                await access(p, ctx, '/en');
                F.greeting[key].row = (await rowsOf(invTable(p))).filter((r) => r.includes(to));
                F.greeting[key].accept = m.accept;
            });
        }
        // The accept wizard's own boxes on a journal with French alone under "Forms"
        for (const key of ['foFrench', 'frBoth']) await S.step(`accept-${key}`, async () => {
            const r = await land(v, F.greeting[key].accept.replace(/\/fr_CA\/invitation|\/invitation/, '/en/invitation'), `lang-accept-${key}-1`);
            await v.locator('input[name="username"]').waitFor({timeout: T});
            await v.locator('input[name="username"]').fill(`acc${key.toLowerCase()}${t}`.slice(0, 32));
            await v.locator('input[name="password"]').fill(`Password${t}`);
            await v.locator('main input[type="checkbox"]').first().check();
            await lastButton(v);
            await v.locator('input[name^="givenName"]').first().waitFor({timeout: T});
            await idle(v);
            const w = await wiz(v);
            await snap(v, `lang-accept-${key}-details`);
            F[`accept-${key}`] = {url: r.url, languages: w.languages, boxes: w.boxes, completed: w.completed};
        });
        for (const g of Object.values(F.greeting)) g.accept = undefined;
        // "Forms" ticked and unticked on Settings › Website › Setup › Languages
        await S.step('tick', async () => {
            const o = F.tick = {};
            const flip = async (key) => {
                await p.goto(`/index.php/${J.tick}/en/management/settings/website`);
                await p.locator('#setup-button').click();
                await p.locator('#languages-button:visible').click();
                const box = p.locator('input[id^="select-cell-fr_CA-formLocale"]').first();
                await box.waitFor({timeout: T});
                await idle(p);
                const before = await box.isChecked();
                const answered = p.waitForResponse((r) => r.request().method() === 'POST' && /language-grid\//.test(r.url()), {timeout: T}).catch(() => null);
                await box.click();
                const r = await answered;
                await sleep(1200);
                await idle(p);
                await snap(p, `lang-forms-${key}`);
                return {before, status: r && r.status(), after: await box.isChecked()};
            };
            o.ticked = await flip('ticked');
            o.boxes = await lookAt(J.tick, '/en', 'ticked');
            o.unticked = await flip('unticked');
            o.boxesAfter = await lookAt(J.tick, '/en', 'unticked');
        });
    },

    async logs(app, F, S, t) {
        const J = {one: `${t}a`, two: `${t}b`};
        const people = [{username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author']}];
        await app.api.createContext({tag: J.one, users: people});
        await app.api.createContext({tag: J.two, context: {...FR, supportedFormLocales: ['en', 'fr_CA']}, users: people});
        const log = serverLog(app);
        const p = await S.page();
        await signIn(p, `mgr${t}`);
        const during = async (ctx, fn) => { const from = log.mark(); await fn(); await sleep(700); return phpSince(log, from, ctx); };
        for (const [k, ctx] of Object.entries(J)) {
            await S.step(k, async () => {
                const o = F[k] = {};
                const cases = {nameless: {}, family: {family: 'Onlyfamily'}, given: {given: 'Onlygiven'}, both: {given: 'Ines', family: 'Both'}};
                o.create = await during(ctx, () => open(p, ctx));
                for (const [c, n] of Object.entries(cases)) o[`send-${c}`] = await during(ctx, () => send(p, ctx, {to: `${c}${t}@mail.test`, ...n, role: ROLE[app.name], marker: `Log${t}${c}`}));
                for (const c of Object.keys(cases)) {
                    o[`edit-${c}`] = {log: await during(ctx, () => editInvitation(p, ctx, `${c}${t}@mail.test`))};
                    const s = await snap(p, `logs-${k}-edit-${c}`);
                    Object.assign(o[`edit-${c}`], {h1: (await wiz(p)).h1, under: flat((s.text.main.match(/You are viewing[^\n]*/) || [''])[0])});
                }
                const url = rel(p.url());
                o.member = await during(ctx, async () => { await access(p, ctx); await rowMenu(p, usersTable(p).locator('tbody tr').filter({hasText: `mem${t}@`}), /^Edit$/); await p.locator('select[name="masthead"]').first().waitFor({timeout: T}); await idle(p); });
                if (k === 'two') {
                    const fr = url.replace(`/${ctx}/en/`, `/${ctx}/`).replace(`/${ctx}/`, `/${ctx}/fr_CA/`);
                    o.editInFrench = {url: fr, log: await during(ctx, async () => { await p.goto(fr); await p.locator('select[name="userGroupId"]').first().waitFor({timeout: T}); await idle(p); })};
                    const s = await snap(p, 'logs-two-edit-in-french');
                    Object.assign(o.editInFrench, {wiz: await wiz(p), main: flat(s.text.main, 300)});
                }
            });
        }
    },

    async settings(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author']}]});
        const p = await S.page();
        await signIn(p, `mgr${t}`);
        const {WebsiteSettings} = require(path.join(LINE, 'shared/playwright/pages/AppearancePages.js'));
        const reviewer = {ojs: 'Reviewer', omp: 'External Reviewer', ops: null}[app.name];
        const look = async (key) => {
            await open(p, t);
            await search(p, `s${key.toLowerCase()}${t}@mail.test`);
            const o = {columns: (await wiz(p)).columns, row: (await wiz(p)).rows};
            if (reviewer) { await fillRow(p, {role: reviewer, masthead: null}); o.reviewer = (await wiz(p)).rows; }
            await fillRow(p, {role: ROLE[app.name], masthead: null});
            o.other = (await wiz(p)).rows;
            if (await p.locator('select[name="masthead"]').count()) o.valueAfterReviewer = await p.locator('select[name="masthead"]').first().locator('option:checked').innerText().catch(() => '(blank)');
            await snap(p, `settings-${key}`);
            return o;
        };
        const save = async (key, fn) => {
            const w = new WebsiteSettings(p, t);
            await w.goto();
            const form = await w.open('appearance-masthead');
            const state = async () => ({enrollment: await form.enrollmentBox.isChecked(), reviewers: (await form.reviewersBox.count()) ? await form.reviewersBox.isChecked() : 'none'});
            const before = await state();
            await fn(form);
            const answered = p.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
            await form.saveButton.click();
            const r = await answered;
            await idle(p);
            const after = await state();
            await snap(p, `settings-form-${key}`);
            return {before, after, status: r.status()};
        };
        await S.step('default', async () => { F.default = await look('default'); });
        if (reviewer) await S.step('reviewersOn', async () => { F.saveReviewers = await save('reviewers', (f) => f.reviewersBox.check()); F.reviewersOn = await look('reviewersOn'); });
        await S.step('enrollmentOff', async () => {
            F.saveOff = await save('off', (f) => f.enrollmentBox.uncheck());
            F.off = await look('off');
            const to = `soff${t}@mail.test`;
            await toCompose(p);
            F.offSent = await invite(p, `Off${t}`);
            F.offMail = (await mailOf(app, to, `Off${t}`)).roles;
            await open(p, t);
            await search(p, `mem${t}`);
            F.offMember = await wiz(p);
        });
        await S.step('enrollmentOn', async () => { F.saveOn = await save('on', (f) => f.enrollmentBox.check()); F.on = await look('on'); });
        await S.step('roles', async () => {
            await open(p, t);
            await search(p, `z${t}@mail.test`);
            const offered = await newRow(p).locator('select[name="userGroupId"] option').allInnerTexts();
            await p.goto(`/index.php/${t}/management/settings/access`);
            await p.getByRole('tab', {name: 'Roles', exact: true}).click();
            await p.locator('#roleGridContainer tbody tr.gridRow').first().waitFor({timeout: T});
            await idle(p);
            await snap(p, 'settings-roles-tab');
            const tab = await p.locator('#roleGridContainer tbody tr.gridRow [id$="-name"] .label').allInnerTexts();
            const a = offered.map((x) => x.trim()).filter(Boolean).sort();
            const b = tab.map((x) => x.trim()).sort();
            F.roles = {offered: a, tab: b, onlyOffered: a.filter((x) => !b.includes(x)), onlyTab: b.filter((x) => !a.includes(x)), paging: flat(await p.locator('#roleGridContainer').innerText()).match(/\d+ - \d+ of \d+[^.]*/)?.[0] || null};
        });
    },

    async change(app, F, S, t) {
        await app.api.createContext({tag: t, context: {contactName: 'Ursula Contact'}, users: [{username: `aut${t}`, givenName: 'Una', familyName: 'Mover', roles: ['author']}]});
        const p = await S.page();
        const v = await S.page('visitor');
        await signIn(p, `aut${t}`, {contextPath: t});
        const form = p.locator('form#contactForm');
        const ask = async (to) => {
            await p.goto(`/index.php/${t}/user/profile/contact`);
            await form.waitFor({state: 'visible', timeout: T});
            await idle(p);
            const pending = form.locator('button[name="action"][value="cancelPendingEmail"]');
            const o = {readonly: await form.locator('[name="email"]').evaluate((e) => e.readOnly), cancelOffered: await pending.count(), note: flat(await form.innerText(), 260)};
            if (o.readonly) return o;
            if (!(await form.locator('[name="country"]').inputValue())) await form.locator('[name="country"]').selectOption('CA');
            await form.locator('[name="email"]').fill(to);
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(1500);
            await idle(p);
            o.saved = flat(await form.innerText(), 260);
            return o;
        };
        await S.step('twice', async () => {
            const from = `aut${t}@mail.test`;
            F.first = await ask(`n1${t}@mail.test`);
            const m1 = await mailOf(app, from, `n1${t}@mail.test`);
            F.pendingAgain = await ask(`n2${t}@mail.test`);
            await snap(p, 'change-pending');
            F.links1 = shown(m1);
            if (F.pendingAgain.readonly) {
                F.withdrawnBy = 'its own cancel button';
                await form.locator('button[name="action"][value="cancelPendingEmail"]').click();
                await sleep(1500);
                await idle(p);
                F.second = await ask(`n2${t}@mail.test`);
            }
            const m2 = await mailOf(app, from, `n2${t}@mail.test`);
            F.firstLink = await land(v, m1.accept, 'change-first-link');
            F.firstDecline = await land(v, m1.decline, 'change-first-decline');
            F.secondDecline = await land(v, m2.decline, 'change-second-decline');
            F.stored = sql(app, `select type, status from invitations where user_id = (select user_id from users where username = 'aut${t}') order by invitation_id`).split('\n');
        });
    },
    async again(app, F, S, t) {
        await app.api.createContext({tag: `${t}b`, users: [{username: `oth${t}`, givenName: 'Olga', familyName: 'Other', roles: ['author']}]});
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}]});
        const p = await S.page();
        const v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        // A15's second way: three invitations edited, names typed, on to the email step, "Back", sent as shown
        for (const [k, first] of [['nameless', {}], ['named', {given: 'Eva', family: 'First'}], ['givenOnly', {given: 'Eva'}]]) await S.step(`edit-${k}`, async () => {
            const o = F[`edit-${k}`] = {};
            const to = `${k}${t}@mail.test`;
            await send(p, t, {to, ...first, role: ROLE[app.name], marker: `One${t}${k}`});
            await editInvitation(p, t, to);
            await p.locator('input[name^="givenName"]').first().fill('Sue');
            await p.locator('input[name^="familyName"]').first().fill('Same');
            await toCompose(p);
            await press(p, 'Back');
            o.back = (await wiz(p)).boxes;
            await snap(p, `again-edit-${k}-back`);
            await toCompose(p);
            await invite(p, `Two${t}${k}`);
            await access(p, t);
            o.row = (await rowsOf(invTable(p))).filter((r) => r.includes(to));
            const m = await mailOf(app, to, `Two${t}${k}`);
            o.mail = {to: m.to, greeting: m.greeting};
        });
        // The row of somebody with an account in another journal, before and after they open the emailed link
        await S.step('openedLink', async () => {
            const o = F.openedLink = {};
            const to = `oth${t}@mail.test`;
            const fresh = `fresh${t}@mail.test`;
            await send(p, t, {to, given: 'Olga', family: 'Typed', role: ROLE[app.name], marker: `Op${t}`});
            await send(p, t, {to: fresh, given: 'Fred', family: 'Fresh', role: ROLE[app.name], marker: `Fr${t}`});
            const mine = async () => (await rowsOf(invTable(p))).filter((r) => !/(nameless|named|givenOnly)u06/.test(r));
            await access(p, t);
            o.before = await mine();
            o.link = await land(v, (await mailOf(app, to, `Op${t}`)).accept, 'again-opened-link');
            await land(v, (await mailOf(app, fresh, `Fr${t}`)).accept, 'again-opened-link-newcomer');
            await access(p, t);
            const all = async () => { const a = await mine(); const nx = p.getByRole('button', {name: /Next/}).first(); if (await nx.count() && await nx.isEnabled()) { await nx.click(); await sleep(1500); await idle(p); a.push(...await mine()); } return a; };
            await snap(p, 'again-opened-table');
            o.after = await all();
            await access(p, t);
            o.afterReload = await all();
            const row = invTable(p).locator('tbody tr').filter({hasNotText: '@'}).filter({hasText: 'Invited'}).first();
            o.blankRows = await invTable(p).locator('tbody tr').filter({hasNotText: '@'}).filter({hasText: 'Invited'}).count();
            if (o.blankRows) {
                await rowMenu(p, row, /^Cancel Invite$/);
                await p.getByRole('dialog').last().waitFor({timeout: 5000}).catch(() => {});
                o.cancelDialog = await dialogOf(p);
                await snap(p, 'again-opened-cancel');
                await access(p, t);
                if (await row.count()) {
                    await rowMenu(p, row, /^Edit$/);
                    const d = p.getByRole('dialog').last();
                    await d.waitFor({timeout: 5000}).catch(() => {});
                    o.editDialog = await dialogOf(p);
                    if (o.editDialog) { await d.getByRole('button', {name: 'Edit Invitation', exact: true}).click(); await sleep(3000); await idle(p); await snap(p, 'again-opened-edit'); o.edit = await wiz(p); }
                }
            }
        });
    },
};

forEachApp(async (app) => {
    const parts = process.env.PART ? process.env.PART.split(',') : Object.keys(PARTS);
    for (const part of parts) {
        const t = tag('u06sk1');
        const F = {app: app.name, run: process.env.PROBE_RUN || null, tag: t, errors: {}};
        const open_ = {};
        const S = {
            async page(name = 'manager') { if (!open_[name]) open_[name] = await launch(app); return open_[name].page; },
            async step(name, fn) {
                try { await fn(); } catch (e) {
                    F.errors[name] = String(e.message || e).split('\n').slice(0, 3).join(' ').slice(0, 400);
                    console.log(`[${app.name}] ${part}/${name} FAILED: ${F.errors[name]}`);
                    if (open_.manager) await snap(open_.manager.page, `${part}-failed-${name}`).catch(() => {});
                }
                record(`k1-${part}`, F);
            },
        };
        try { await PARTS[part](app, F, S, t); } catch (e) { F.errors.top = String(e.stack || e).slice(0, 800); console.log(`[${app.name}] ${part} FAILED: ${e.message}`); }
        finally { record(`k1-${part}`, F); for (const b of Object.values(open_)) await b.close().catch(() => {}); }
        console.log(`[${app.name}] ${part} done, errors: ${Object.keys(F.errors).join(', ') || 'none'}`);
    }
});
