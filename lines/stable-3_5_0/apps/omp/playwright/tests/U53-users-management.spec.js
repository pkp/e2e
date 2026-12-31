// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U53-users-management.spec.js
 *
 * Users management — the OMP suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U53-users-management.md). One test per
 * canonical scenario, all common, in the press's own words (press, Press
 * Manager, "Hosted Presses", "Press Registration", "Series editor", the
 * reviewer roles "Internal Reviewer" and "External Reviewer"): S1 to S6 and
 * S9 here; S7 and S8, the Site Administrator's notices, run alone in
 * `serial/U53-users-management.spec.js`.
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out): A1, A2, A3, A4, A6, A7, A8, A9, A10, A12, A16,
 * A17, A18, A19, A20, A21, A23, A24, A25, A26, A27, A28, A29, A30, A31, A32.
 * Where a scenario passes one of them the test stays silent: S3 does
 * not read what "Reason for enabling user" arrives holding (A7); S4 does not
 * read "Disable User" and "Remove User" on the rows they fail on
 * (A1, A2); S5 reads neither the row kept with no role (A3) nor the
 * silence towards Quinn (A8); S8 reads the grid after a reload (A17); S9
 * does not read who stands under "Participants" (A25).
 *
 * Every test seeds its own scratch press with throwaway accounts (the
 * seeded roster and publicknowledge stay untouched); the Site Administrator
 * `admin` is enrolled as a manager of every scratch press and is the
 * signed-in actor of S1's grids and second "Users" list and of S6's window
 * with every row on offer. Every actor is opened through `asUser` (no
 * default user: a multi-actor test sets none, patterns.md "Fixture
 * selection"); sign-ins the scenarios drive by hand and the visitor of S9
 * run in fresh anonymous contexts. What S9's merged account did before the
 * merge (a reply with a file, a decision) has no seed key and is driven by
 * that account on screen. A page whose windows ask browser questions records
 * and answers them through one `PagePrompts`. Mailpit reads are scoped by
 * the throwaway recipient addresses, which carry the app and the test in the
 * seed tag, and every "no email" is bounded by a message sent to the same
 * address the same way (PRINCIPLES A8). "Today" is computed in the process's
 * zone; the suite runs with TZ=UTC, the PHP servers' clock.
 */
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {DiscussionList, PagePrompts, byLine} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {AboutPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {DecisionWizardPage} = require('../pages/DecisionWizardPages.js');
const {reviewerPanel, reviewerRow} = require('../pages/ReviewerAssignmentPages.js');
const {
    UsersListPage,
    EmailUserWindow,
    DisableUserWindow,
    RemoveUserDialog,
    MergeUserWindow,
    HostedContextsPage,
} = require('../../../../shared/playwright/pages/UsersManagementPages.js');

const appContext = require('../support/app.context.js');

const LABELS = {hostedLabel: 'Hosted Presses'};
const MANAGER_ROLE = 'Press manager';
const SERIES_EDITOR_ROLE = 'Series editor';
const DISCUSSIONS = {heading: 'Pre-Review Discussions'};
const NO_ROLE_BOX = 'Include users with no roles in this press.';
// The last column is `user.email`, which lib/pkp defines twice (common.po
// "Email address", user.po "Email"); the install's locale-file order picks
// one (U41 A19), so either label is the column (ci-triage, 2026-09-26).
const GRID_COLUMNS = ['Given Name', 'Family Name', 'Username', 'Roles', expect.stringMatching(/^Email( address)?$/)];
const ORCID_ID = '0000-0003-1419-2405';
const DISABLE_NOTE =
    "Please note that once a user is disabled, you won't be able to add them to any roles until the user is enabled again.";
const ENABLE_NOTE =
    "Once the user is enabled, they will regain access to the site, and you'll be able to invite them to roles as needed.";
const REMOVE_SENTENCE =
    'Remove this user from this press? This action will unenroll the user from all roles within this press.';
const FORM_CHANGED = 'The data on this form has changed. Do you wish to continue without saving?';
const REQUIRED = 'This field is required.';
const ROW_ACTIONS = ['Edit', 'Email', 'Login As', 'Remove User', 'Disable User', 'Merge user'];
/** Quinn Ash's name, never the opening of Quinn Ashdown's. */
const QUINN_ASH = /Quinn Ash(?!down)/;

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u53s${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** YYYY-MM-DD in the process's zone (TZ=UTC, the servers' clock). */
function today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The seeded password rule: the username twice. */
const pw = (username) => `${username}${username}`;
/** The seeded address rule. */
const mail = (username) => `${username}@mail.test`;

/** A signed-in page for an actor (a fresh `asUser` context). */
async function signedIn(asUser, username) {
    const context = await asUser(username);
    return context.newPage();
}

/** A fresh anonymous context and page (never inherits a session). */
async function anonPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    return {context, page: await context.newPage()};
}

test.describe('users management', () => {
    test('S2: email a user', async ({asUser, ompApi, pkpMail}, testInfo) => {
        const tag = makeTag(2, testInfo);
        const manager = `m${tag}`;
        const quinn = `q${tag}`;
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']},
                {username: quinn, givenName: 'Quinn', familyName: 'Ashdown', roles: ['author']},
            ],
        });
        const mp = await signedIn(asUser, manager);
        const prompts = new PagePrompts(mp);
        const list = new UsersListPage(mp, tag);
        const email = new EmailUserWindow(mp);
        await list.goto();
        const quinnRow = list.row(mail(quinn));

        // "Subject" empty (Fields, the "Email" window).
        await list.chooseAction(quinnRow, 'Email');
        await email.expectOpen();
        await expect(email.to).toHaveValue(`Quinn Ashdown <${mail(quinn)}>`);
        await expect(email.to).toBeDisabled();
        await email.typeBody('Hello');
        await email.sendButton.click();
        await expect(email.form.getByText(REQUIRED, {exact: true})).toBeVisible();
        await expect(email.form).toBeVisible();
        expect(prompts.count(), 'no message box').toBe(0);

        // "Body" empty: the browser's message box, then the notice, nothing
        // under the field, the window open.
        await email.typeSubject('Welcome aboard');
        await email.clearBody();
        await email.sendAndWait();
        await prompts.expectLast(1, {type: 'alert', message: REQUIRED});
        const bodyNotice = 'Please provide the email body text.';
        await expect(mp.locator('.app__notifications').getByText(bodyNotice)).toBeVisible();
        await expect(email.form.getByText(REQUIRED, {exact: true})).toBeHidden();
        await expect(email.form.getByText(bodyNotice)).toHaveCount(0);
        await expect(email.form).toBeVisible();

        // "Cancel" (Rules 9, 9b): no question; the mailbox is read below,
        // after the send.
        await email.cancel();
        expect(prompts.count(), 'no question on "Cancel"').toBe(1);

        // "Close" (Rule 9b): the question refused keeps the window and its
        // text, accepted it lets the window go.
        await list.chooseAction(quinnRow, 'Email');
        await email.expectOpen();
        await expect(email.subject).toHaveValue('');
        await email.typeSubject('Welcome aboard');
        prompts.dismissNext();
        await email.pressClose();
        await prompts.expectLast(2, {type: 'confirm', message: FORM_CHANGED});
        await expect(email.form).toBeVisible();
        await expect(email.subject).toHaveValue('Welcome aboard');
        await email.pressClose();
        await prompts.expectLast(3, {type: 'confirm', message: FORM_CHANGED});
        await email.expectClosed();

        // Escape (Rule 9b): no question with the cursor in the box, the
        // question of "Close" once it has left it.
        await list.chooseAction(quinnRow, 'Email');
        await email.expectOpen();
        await email.typeSubject('Welcome aboard');
        await email.pressEscape();
        await email.expectClosed();
        expect(prompts.count(), 'no question on Escape in the box').toBe(3);
        await list.chooseAction(quinnRow, 'Email');
        await email.expectOpen();
        await email.typeSubject('Welcome aboard');
        await email.pressTitle();
        await email.pressEscape();
        await prompts.expectLast(4, {type: 'confirm', message: FORM_CHANGED});
        await email.expectClosed();

        // Sent: the window closes, and no message says the email went (Rule 9).
        await list.chooseAction(quinnRow, 'Email');
        await email.expectOpen();
        await email.typeSubject('Welcome aboard');
        await email.typeBody('Thank you for your submission.');
        const refreshed = list.listAnswer();
        await email.sendAndWait();
        await email.expectClosed();
        await refreshed;
        await expect(mp.locator('.app__notifications, [role="status"]').filter({hasText: /sent/i})).toHaveCount(0);
        expect(prompts.count(), 'no message box on the send').toBe(4);

        // Quinn's mailbox: this one email, and nothing from the refused
        // tries or the windows left (Rule 9; Side effects).
        const summary = await pkpMail.find({to: mail(quinn), subject: 'Welcome aboard'});
        const message = await pkpMail.fullMessage(summary.ID);
        expect(message.From).toEqual(expect.objectContaining({Name: 'Mara Scratchmanager', Address: mail(manager)}));
        expect(message.Subject).toBe('Welcome aboard');
        expect(message.Text).toContain('Thank you for your submission.');
        expect(await pkpMail.count({to: mail(quinn)})).toBe(1);

        // Control: "Email" on the Press Manager's own row.
        await list.chooseAction(list.row(mail(manager)), 'Email');
        await email.expectOpen();
        await expect(email.to).toHaveValue(`Mara Scratchmanager <${mail(manager)}>`);
        await email.cancel();
    });

    test('S3: disable and re-enable a user', async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(3, testInfo);
        const manager = `m${tag}`;
        const quinn = `q${tag}`;
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']},
                {username: quinn, givenName: 'Quinn', familyName: 'Ashdown', roles: ['author']},
            ],
        });

        // Quinn, signed in in a second browser: her profile and the home page
        // open signed in (the control for the session reads below).
        const qp = await signedIn(asUser, quinn);
        await qp.goto(`/index.php/${tag}/user/profile`);
        await expect(qp.locator('h1.app__pageHeading')).toHaveText('Profile');
        await qp.goto(`/index.php/${tag}`);
        await expect(qp.locator('#navigationUser')).toContainText(quinn);
        await expect(qp.locator('#navigationUser').getByRole('link', {name: 'Login', exact: true})).toHaveCount(0);

        const mp = await signedIn(asUser, manager);
        const prompts = new PagePrompts(mp);
        const list = new UsersListPage(mp, tag);
        await list.goto();
        const quinnRow = list.row(mail(quinn));
        await expect(list.nameCell(quinnRow)).toHaveText('Quinn Ashdown');
        await expect(list.disabledIcon(quinnRow)).toHaveCount(0);

        // "Cancel" (Rule 10).
        const disable = new DisableUserWindow(mp, 'Disable Quinn Ashdown');
        await list.chooseAction(quinnRow, 'Disable User');
        await disable.expectForm();
        await expect(disable.rolesLine('Current Roles : Author')).toBeVisible();
        await expect(disable.dialog.getByText('Reason for disabling user', {exact: true})).toBeVisible();
        await expect(disable.sentence(DISABLE_NOTE)).toBeVisible();
        await disable.reason.fill('Spam');
        await disable.cancel();
        expect(prompts.count(), 'no question on "Cancel"').toBe(0);
        let labels = await list.menuLabels(quinnRow);
        expect(labels).toContain('Disable User');
        expect(labels).not.toContain('Enable User');

        // "Close" asks first; accepted, the account stays enabled (Rule 9b).
        await list.chooseAction(quinnRow, 'Disable User');
        await disable.expectForm();
        await disable.reason.fill('Spam');
        await disable.pressClose();
        await prompts.expectLast(1, {type: 'confirm', message: FORM_CHANGED});
        await disable.expectClosed();
        labels = await list.menuLabels(quinnRow);
        expect(labels).toContain('Disable User');
        expect(labels).not.toContain('Enable User');

        // Disabled (Rule 10; Fields "Name").
        await list.chooseAction(quinnRow, 'Disable User');
        await disable.expectForm();
        await expect(disable.reason).toHaveValue('');
        await disable.reason.fill('Spam');
        await disable.ok();
        await expect(list.disabledIcon(quinnRow)).toHaveCount(1);
        labels = await list.menuLabels(quinnRow);
        expect(labels).toContain('Enable User');
        expect(labels).not.toContain('Disable User');

        // Still listed (Rule 11).
        await expect(list.rolesCell(quinnRow)).toHaveText('Author');
        expect(labels).toEqual(expect.arrayContaining(['Edit', 'Email', 'Merge user']));

        // Quinn, in the second browser: signed out (Rule 11).
        await qp.goto(`/index.php/${tag}/user/profile`);
        await expect(qp.locator('form#login')).toBeVisible();
        expect(new URL(qp.url()).pathname).toMatch(/\/login$/);
        await qp.goto(`/index.php/${tag}`);
        await expect(qp.locator('#navigationUser').getByRole('link', {name: 'Login', exact: true})).toBeVisible();
        await expect(qp.locator('#navigationUser')).not.toContainText(quinn);

        // Quinn signs in: refused with the reason (Rule 11).
        const login = new LoginPage(qp);
        await login.gotoContext(tag);
        await login.submitCredentials(quinn, pw(quinn));
        await expect(qp.getByText('Your account has been disabled for the following reason: Spam')).toBeVisible();
        await expect(login.form).toBeVisible();

        // "Enable User" (Rule 12). What the box arrives holding is A7's claim.
        const enable = new DisableUserWindow(mp, 'Enable Quinn Ashdown');
        await list.chooseAction(quinnRow, 'Enable User');
        await enable.expectForm();
        await expect(enable.rolesLine('Current Roles : Author')).toBeVisible();
        await expect(enable.dialog.getByText('Reason for enabling user', {exact: true})).toBeVisible();
        await expect(enable.sentence(ENABLE_NOTE)).toBeVisible();
        await enable.reason.fill('');
        await enable.ok();
        await expect(list.disabledIcon(quinnRow)).toHaveCount(0);
        labels = await list.menuLabels(quinnRow);
        expect(labels).toContain('Disable User');
        expect(labels).not.toContain('Enable User');

        // Quinn signs in again (Rule 12).
        await login.gotoContext(tag);
        await login.signIn(quinn, pw(quinn));

        // Control: the reason box is empty at the next "Disable User" (Rule 12).
        await list.chooseAction(quinnRow, 'Disable User');
        await disable.expectForm();
        await expect(disable.reason).toHaveValue('');
        await disable.cancel();
    });

    test('S4: users outside the manager\'s reach', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag(4, testInfo);
        const second = `${tag}b`;
        const manager = `m${tag}`;
        const quinn = `q${tag}`;
        const nova = `n${tag}`;
        const lena = `l${tag}`;
        await ompApi.createContext({
            tag: second,
            users: [
                {username: quinn, givenName: 'Quinn', familyName: 'Ashdown', roles: ['author']},
                {username: nova, givenName: 'Nova', familyName: 'Reyes', roles: [], pastRoles: [{role: 'reader'}]},
            ],
        });
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']},
                {username: quinn, roles: ['author']},
                {username: nova, roles: ['author']},
                {username: lena, givenName: 'Lena', familyName: 'Ortiz', roles: ['author']},
            ],
        });
        const mp = await signedIn(asUser, manager);
        const list = new UsersListPage(mp, tag);
        await list.goto();

        // Quinn's row (Actors paragraph; Rule 7). "Disable User" there is A1's.
        let labels = await list.menuLabels(list.row(mail(quinn)));
        expect(labels).toEqual(expect.arrayContaining(['Edit', 'Email', 'Remove User']));
        expect(labels).not.toContain('Login As');
        expect(labels).not.toContain('Merge user');

        // The Site Administrator's row (Rules 7, 15). "Remove User" and
        // "Disable User" there are A2's and A1's.
        labels = await list.menuLabels(list.row('admin@mail.test'));
        expect(labels).toEqual(expect.arrayContaining(['Edit', 'Email']));
        expect(labels).not.toContain('Login As');
        expect(labels).not.toContain('Merge user');

        // Nova's row: an ended role elsewhere puts her out of reach (Rule 7).
        const novaRow = list.row(mail(nova));
        labels = await list.menuLabels(novaRow);
        expect(labels).toEqual(expect.arrayContaining(['Edit', 'Email']));
        expect(labels).not.toContain('Merge user');

        // Nova disabled (Actors row 4; Rules 10, 13).
        const disable = new DisableUserWindow(mp, 'Disable Nova Reyes');
        await list.chooseAction(novaRow, 'Disable User');
        await disable.expectForm();
        await expect(disable.okButton).toBeVisible();
        await disable.ok();
        await expect(list.disabledIcon(novaRow)).toHaveCount(1);
        labels = await list.menuLabels(novaRow);
        expect(labels).toContain('Enable User');
        expect(labels).not.toContain('Disable User');

        // Control: Lena, wholly within reach, is offered "Merge user" (Rule 7).
        expect(await list.menuLabels(list.row(mail(lena)))).toContain('Merge user');
    });

    test('S5: remove a user from the press', async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        const tag = makeTag(5, testInfo);
        const second = `${tag}b`;
        const manager = `m${tag}`;
        const secondManager = `mb${tag}`;
        const quinn = `q${tag}`;
        await ompApi.createContext({
            tag: second,
            users: [
                {username: secondManager, givenName: 'Bo', familyName: 'Secondmanager', roles: ['manager']},
                {username: quinn, givenName: 'Quinn', familyName: 'Ashdown', roles: ['author']},
            ],
        });
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']},
                {username: quinn, roles: ['author', 'reader']},
            ],
        });
        const mp = await signedIn(asUser, manager);
        const list = new UsersListPage(mp, tag);
        const remove = new RemoveUserDialog(mp);
        await list.goto();
        const quinnRow = list.row(mail(quinn));
        await expect(list.rolesCell(quinnRow)).toHaveText(/Author/);
        expect((await list.cellLines(list.rolesCell(quinnRow))).sort()).toEqual(['Author', 'Reader']);

        // "Cancel" (Rule 14).
        await list.chooseAction(quinnRow, 'Remove User');
        await remove.expectOpen();
        await expect(remove.dialog.getByRole('heading', {name: 'Remove', exact: true})).toBeVisible();
        await expect(remove.sentence(REMOVE_SENTENCE)).toBeVisible();
        await expect(remove.okButton).toBeVisible();
        await remove.cancel();
        expect((await list.cellLines(list.rolesCell(quinnRow))).sort()).toEqual(['Author', 'Reader']);
        expect(await list.menuLabels(quinnRow)).toContain('Remove User');

        // Removed (Rules 3, 14). The row kept with no role is A3's claim and
        // the silence towards Quinn A8's; neither is asserted.
        await list.chooseAction(quinnRow, 'Remove User');
        await remove.expectOpen();
        const refreshed = list.listAnswer();
        const removed = await remove.ok();
        expect(removed.status()).toBe(200);
        await refreshed;

        // Her menu no longer offers "Remove User" (Rule 3); "Edit" is the
        // control, and "Cancel" above left the entry in place.
        await expect
            .poll(() => list.menuLabels(quinnRow), {message: 'her menu without "Remove User"'})
            .toEqual(expect.not.arrayContaining(['Remove User']));
        expect(await list.menuLabels(quinnRow)).toContain('Edit');

        // Her roles page: Author and Reader ended today (Rule 14).
        await list.chooseAction(quinnRow, 'Edit');
        await mp.waitForURL(/\/management\/settings\/user\/\d+/, {waitUntil: 'commit'});
        const rolesTable = mp.getByRole('main').getByRole('table');
        for (const role of ['Author', 'Reader']) {
            const roleRow = rolesTable.getByRole('row').filter({has: mp.getByRole('cell', {name: role, exact: true})});
            await expect(roleRow.getByRole('cell').nth(2)).toHaveText(today());
            await expect(roleRow).toContainText('User Removed From Role');
        }

        // Quinn signs in: her account untouched (Rule 14).
        const {context, page: qp} = await anonPage(browser, baseURL);
        try {
            const login = new LoginPage(qp);
            await login.goto();
            await login.signIn(quinn, pw(quinn));
        } finally {
            await context.close();
        }

        // Control: the second press still lists her as Author (Rule 14).
        const bp = await signedIn(asUser, secondManager);
        const secondList = new UsersListPage(bp, second);
        await secondList.goto();
        await expect(secondList.rolesCell(secondList.row(mail(quinn)))).toHaveText('Author');
    });

    test('S6: merge a duplicate account', async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(6, testInfo);
        const second = `${tag}b`;
        const manager = `m${tag}`;
        const secondManager = `mb${tag}`;
        const ash = `qa${tag}`;
        const ashdown = `qd${tag}`;
        const lena = `l${tag}`;
        const tom = `t${tag}`;
        // A second press, which the Press Manager does not manage: the
        // second Press Manager and Lena Ortiz (spec note s).
        await ompApi.createContext({
            tag: second,
            users: [
                {username: secondManager, givenName: 'Bo', familyName: 'Secondmanager', roles: ['manager']},
                {username: lena, givenName: 'Lena', familyName: 'Ortiz', roles: ['author']},
            ],
        });
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']},
                {username: ash, givenName: 'Quinn', familyName: 'Ash', roles: ['author', 'reader']},
                {username: ashdown, givenName: 'Quinn', familyName: 'Ashdown', roles: ['author']},
                {username: tom, givenName: 'Tom', familyName: 'Weller', roles: ['author'], pastRoles: [{role: 'reader'}]},
                {username: secondManager, roles: ['manager']},
                {username: lena, roles: ['author']},
            ],
        });
        const submission = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: ash,
            title: 'Tidal Patterns',
        });

        // Quinn Ash, signed in in a second browser.
        const qp = await signedIn(asUser, ash);
        await qp.goto(`/index.php/${tag}/user/profile`);
        await expect(qp.locator('h1.app__pageHeading')).toHaveText('Profile');

        const mp = await signedIn(asUser, manager);
        const prompts = new PagePrompts(mp);
        const list = new UsersListPage(mp, tag);
        const merge = new MergeUserWindow(mp);
        await list.goto();

        // The "Merge user" window (Rule 16; Fields, the shared list).
        await list.chooseAction(list.row(mail(ash)), 'Merge user');
        await merge.expectOpen();
        await expect(merge.grid.title('Merge into this User')).toBeVisible();
        expect(await merge.grid.columns()).toEqual(GRID_COLUMNS);
        for (const address of ['admin@mail.test', mail(manager), mail(ash), mail(ashdown), mail(lena)]) {
            await expect(merge.grid.row(address)).toHaveCount(1);
        }
        // Offered: Quinn Ashdown's row and the manager's own (Rule 16a).
        for (const address of [mail(ashdown), mail(manager)]) {
            await expect(merge.grid.arrow(address)).toHaveCount(1);
            expect(await merge.grid.actionLabels(address), address).toContain('Merge into this User');
        }
        // Not offered: Quinn Ash's own row, the Site Administrator's, and
        // Lena's, who holds a role in a press this manager does not manage
        // (Rules 16, 16a).
        for (const address of [mail(ash), 'admin@mail.test', mail(lena)]) {
            await expect(merge.grid.arrow(address)).toHaveCount(0);
        }

        // The Site Administrator's row in the window: "Press manager", the
        // role with no start date, named like any other (Fields, the shared list).
        await expect(merge.grid.row('admin@mail.test')).toHaveCount(1);
        await expect(merge.grid.rolesCell('admin@mail.test')).toHaveText(MANAGER_ROLE);

        // The search form (Fields, the shared search form).
        await merge.grid.openSearchForm();
        await expect(merge.grid.searchInput).toHaveValue('');
        expect(await merge.grid.selectedRole()).toBe('All Roles');
        await expect(merge.grid.noRoleLabel(NO_ROLE_BOX)).toBeVisible();
        await expect(merge.grid.noRoleBox).not.toBeChecked();
        await merge.grid.search({text: 'Ashdown'});
        await expect(merge.grid.searchInput).toBeHidden();
        await expect(merge.grid.rows()).toHaveCount(1);
        await expect(merge.grid.row(mail(ashdown))).toBeVisible();

        // The role select: whoever holds or has held the role, an ended one
        // not named under "Roles" (Fields, the shared search form).
        const expectReaders = async () => {
            await expect(merge.grid.rows()).toHaveCount(2);
            await expect(merge.grid.row(mail(ash))).toBeVisible();
            await expect(merge.grid.row(mail(tom))).toBeVisible();
            await expect(merge.grid.rolesCell(mail(tom))).toHaveText('Author');
        };
        await merge.grid.openSearchForm();
        await expect(merge.grid.searchInput).toHaveValue('Ashdown');
        await merge.grid.search({text: '', role: 'Reader'});
        await expectReaders();

        // The no-role box with a role chosen adds nobody (same form).
        await merge.grid.openSearchForm();
        await expect(merge.grid.searchInput).toHaveValue('');
        expect(await merge.grid.selectedRole()).toBe('Reader');
        await merge.grid.search({text: '', includeNoRole: true});
        await expectReaders();

        // "Close": no question, nothing merged (Rule 16).
        await merge.close();
        expect(prompts.count(), 'no question on "Close"').toBe(0);
        await expect(list.row(mail(ash))).toHaveCount(1);

        // "Edit": her roles page; its address is noted (Rule 8a).
        await list.chooseAction(list.row(mail(ash)), 'Edit');
        await mp.waitForURL(/\/management\/settings\/user\/\d+$/, {waitUntil: 'commit'});
        await expect(mp.getByRole('main')).toContainText(mail(ash));
        const rolesPageAddress = mp.url();
        await list.goto();

        // "Cancel" (Rule 17).
        await list.chooseAction(list.row(mail(ash)), 'Merge user');
        await merge.expectOpen();
        await merge.mergeInto(mail(ashdown));
        expect(await merge.confirmText()).toBe(
            `Are you sure you wish to merge the account with the username "${ash}" into the account with the username "${ashdown}"? ` +
                `The account with the username "${ash}" will not exist afterwards. This action is not reversible.`
        );
        await merge.cancelConfirm();
        await expect(merge.dialog.getByRole('heading', {name: 'Merge user', exact: true})).toBeVisible();

        // Merged (Rule 17).
        await merge.mergeInto(mail(ashdown));
        const merged = await merge.confirm();
        expect(merged.status()).toBe(200);
        await merge.expectClosed();
        const ashdownRow = list.row(mail(ashdown));
        await expect(ashdownRow).toBeVisible();
        await expect(list.row(mail(ash))).toHaveCount(0);
        await expect.poll(async () => (await list.cellLines(list.rolesCell(ashdownRow))).sort()).toEqual([
            'Author',
            'Reader',
        ]);

        // The submission's Participants panel (Rule 17).
        const panel = new ParticipantsPanel(mp, tag, {appContext});
        await panel.goto(submission.submissionId);
        await expect(panel.row('Quinn Ashdown')).toHaveCount(1);
        await expect(panel.row('Quinn Ash')).toHaveCount(0);

        // Quinn Ash, in the second browser: signed out, and refused (Rule 17).
        await qp.goto(`/index.php/${tag}/user/profile`);
        await expect(qp.locator('form#login')).toBeVisible();
        const login = new LoginPage(qp);
        await login.gotoContext(tag);
        await login.submitCredentials(ash, pw(ash));
        await expect(qp.getByText('Invalid username/email or password. Please try again.')).toBeVisible();

        // Her roles page: the noted address, ending in the merged account's
        // number, which no account has now, shows only "404 Not Found"
        // (Rule 8a).
        await mp.goto(rolesPageAddress);
        await expect(mp.getByRole('heading', {level: 1})).toHaveText('404 Not Found');
        await expect(mp.locator('body')).toHaveText('404 Not Found');

        // The second Press Manager, in another browser: Lena, every press of
        // hers managed by this manager, offers "Merge into this User" (Rule 16a).
        const bp = await signedIn(asUser, secondManager);
        const bList = new UsersListPage(bp, tag);
        const bMerge = new MergeUserWindow(bp);
        await bList.goto();
        await bList.chooseAction(bList.row(mail(ashdown)), 'Merge user');
        await bMerge.expectOpen();
        await expect(bMerge.grid.row(mail(lena))).toHaveCount(1);
        await expect(bMerge.grid.arrow(mail(lena))).toHaveCount(1);
        expect(await bMerge.grid.actionLabels(mail(lena))).toContain('Merge into this User');

        // The Site Administrator, in another browser: every row but Quinn
        // Ashdown's offers "Merge into this User", the administrator's own and
        // Lena's included (Rule 16a).
        const ap = await signedIn(asUser, 'admin');
        const aList = new UsersListPage(ap, tag);
        const aMerge = new MergeUserWindow(ap);
        await aList.goto();
        await aList.chooseAction(aList.row(mail(ashdown)), 'Merge user');
        await aMerge.expectOpen();
        const others = ['admin@mail.test', mail(manager), mail(secondManager), mail(lena), mail(tom)];
        await expect(aMerge.grid.rows()).toHaveCount(others.length + 1);
        await expect(aMerge.grid.row(mail(ashdown))).toHaveCount(1);
        await expect(aMerge.grid.arrow(mail(ashdown))).toHaveCount(0);
        for (const address of others) {
            await expect(aMerge.grid.arrow(address)).toHaveCount(1);
            expect(await aMerge.grid.actionLabels(address), address).toContain('Merge into this User');
        }

        // Control: the account is gone, not left without a role (Rules 16,
        // 17). The same search finds Quinn Ashdown by her username first.
        await list.goto();
        await list.chooseAction(list.row(mail(ashdown)), 'Merge user');
        await merge.expectOpen();
        await merge.grid.search({text: ashdown, includeNoRole: true});
        await expect(merge.grid.rows()).toHaveCount(1);
        await expect(merge.grid.row(mail(ashdown))).toBeVisible();
        await merge.grid.search({text: ash, includeNoRole: true});
        await expect(merge.grid.rows()).toHaveCount(0);
    });

    test('S9: what a merge carries over to the chosen account', async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(9, testInfo);
        const manager = `m${tag}`;
        const ash = `qa${tag}`;
        const ashdown = `qd${tag}`;
        const rui = `r${tag}`;
        const lena = `l${tag}`;
        const REPLY_FILE = 'reply-note.pdf';
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']},
                {username: ash, givenName: 'Quinn', familyName: 'Ash', roles: ['author', 'sectionEditor', 'externalReviewer']},
                {username: ashdown, givenName: 'Quinn', familyName: 'Ashdown', roles: ['author']},
                {username: rui, givenName: 'Rui', familyName: 'Tanaka', roles: ['sectionEditor']},
                {username: lena, givenName: 'Lena', familyName: 'Ortiz', roles: ['author']},
            ],
        });
        const tidal = await ompApi.createSubmission({
            tag: `${tag}t`,
            context: tag,
            submitter: ash,
            title: 'Tidal Patterns',
            participants: [{username: rui, role: 'sectionEditor'}],
            files: [{file: 'article.pdf'}],
            tasks: [
                {title: 'Figure permissions', creator: ash, participants: [ash, rui], message: 'May I reuse the figures?'},
                {title: 'Data availability', creator: rui, participants: [rui, ash], message: 'Where is the data?'},
            ],
        });
        const coastal = await ompApi.createSubmission({
            tag: `${tag}c`,
            context: tag,
            submitter: lena,
            title: 'Coastal Drift',
            participants: [{username: ash, role: 'sectionEditor'}],
        });
        const reef = await ompApi.createSubmission({
            tag: `${tag}r`,
            context: tag,
            submitter: lena,
            title: 'Reef Survey',
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: ash, status: 'completed'}]}],
        });

        // The given no key makes: Quinn Ash answers "Data availability" with
        // a file and declines "Coastal Drift" (spec note s).
        const qp = await signedIn(asUser, ash);
        const ashDiscussions = new DiscussionList(qp, tag, DISCUSSIONS);
        await ashDiscussions.gotoAuthor(tidal.submissionId, 'workflow_1');
        const reply = await (await ashDiscussions.openDiscussion('Data availability')).addMessage();
        await reply.message.type('Data deposited.');
        await reply.files.upload(
            {name: REPLY_FILE, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF\n')},
            REPLY_FILE
        );
        await reply.okExpectSaved();
        const ashFrame = new WorkflowPage(qp, tag);
        await ashFrame.gotoEditorial(coastal.submissionId);
        await ashFrame.actionButton('Decline Submission').click();
        const wizard = new DecisionWizardPage(qp);
        await wizard.expectTitle('Decline Submission');
        await wizard.recordDecision('Submission Declined');

        // Merged (Rule 17).
        const mp = await signedIn(asUser, manager);
        const list = new UsersListPage(mp, tag);
        const merge = new MergeUserWindow(mp);
        await list.goto();
        await expect(list.row(mail(ash))).toHaveCount(1);
        await list.chooseAction(list.row(mail(ash)), 'Merge user');
        await merge.expectOpen();
        await merge.mergeInto(mail(ashdown));
        expect((await merge.confirm()).status()).toBe(200);
        await merge.expectClosed();
        const ashdownRow = list.row(mail(ashdown));
        await expect(list.row(mail(ash))).toHaveCount(0);
        await expect(ashdownRow).toHaveCount(1);
        await expect
            .poll(() => list.cellLines(list.rolesCell(ashdownRow)))
            .toEqual(expect.arrayContaining(['Author', SERIES_EDITOR_ROLE]));

        // A discussion Quinn Ash opened (Rule 17); beside it, one that Rui
        // Tanaka opened keeps his name.
        const discussions = new DiscussionList(mp, tag, DISCUSSIONS);
        await discussions.gotoEditorial(tidal.submissionId, 'workflow_1');
        await discussions.expectRow('Figure permissions', {from: ashdown});
        await discussions.expectRow('Data availability', {from: rui});

        // A message in another person's discussion, and the scenario's
        // control: the first message still names Rui Tanaka (Rule 17). Who
        // stands under "Participants" is A25's claim.
        const win = await discussions.openDiscussion('Data availability');
        await expect(win.messages()).toHaveCount(2);
        await expect(win.from(win.messageRow('Data deposited.'))).toHaveText(byLine(ashdown));
        await expect(win.from(win.messageRow('Where is the data?'))).toHaveText(byLine(rui));
        await win.close();

        // The files: a line for each one moved, under the manager's name
        // (Side effects, "A merge").
        const tidalLog = new ActivityLogWindow(mp, discussions.frame);
        await tidalLog.open();
        for (const file of [REPLY_FILE, 'article.pdf']) {
            const line = tidalLog.historyRow(`The metadata for file "${file}" was edited by ${manager}.`);
            await expect(line).toHaveCount(1);
            await expect(line.locator('td').nth(1)).toHaveText(/^\s*Mara Scratchmanager\s*$/);
        }

        // The decision: the line's text keeps the merged name, "User" is the
        // chosen account (Rule 17).
        const frame = new WorkflowPage(mp, tag);
        await frame.gotoEditorial(coastal.submissionId);
        const coastalLog = new ActivityLogWindow(mp, frame);
        await coastalLog.open();
        const declined = coastalLog.historyRow('Quinn Ash declined this submission.');
        await expect(declined).toHaveCount(1);
        await expect(declined.locator('td').nth(1)).toHaveText(/^\s*Quinn Ashdown\s*$/);

        // The review (Rule 17).
        await frame.gotoEditorial(reef.submissionId);
        await expect(reviewerRow(frame.dialog(), 'Quinn Ashdown')).toHaveCount(1);
        await expect(reviewerPanel(frame.dialog())).not.toContainText(QUINN_ASH);

        // "Editorial Masthead", for a visitor who is not signed in (Side
        // effects, "A merge").
        const {context, page: visitor} = await anonPage(browser, baseURL);
        try {
            const about = new AboutPages(visitor, tag);
            await about.gotoHome();
            await about.chooseFromAboutMenu('Editorial Masthead');
            await expect(about.heading).toHaveText(/^\s*Editorial Masthead\s*$/);
            await expect(about.listHeading(SERIES_EDITOR_ROLE)).toBeVisible();
            expect((await about.listNames(SERIES_EDITOR_ROLE)).sort()).toEqual(['Quinn Ashdown', 'Rui Tanaka']);
            await expect(about.pageBody).not.toContainText(QUINN_ASH);
        } finally {
            await context.close();
        }
    });

    // S1 acts as `admin` and reads no notice. S7 and S8 read the Site
    // Administrator's notices, which the next `admin` page of ANY test
    // fetches and clears (patterns.md parallel lesson 2), so they run alone
    // in the solo project: `serial/U53-users-management.spec.js`.
    test.describe('the Site Administrator\'s steps', () => {
        test.describe.configure({mode: 'default'});

        test('S1: find a user in the "Users" list', async ({asUser, ompApi}, testInfo) => {
            test.slow();
            const tag = makeTag(1, testInfo);
            const manager = `m${tag}`;
            const quinn = `q${tag}`;
            const nova = `n${tag}`;
            const second = `${tag}b`;
            const readers = Array.from({length: 28}, (_, i) => {
                const n = String(i + 1).padStart(2, '0');
                return {username: `r${n}${tag}`, givenName: `Page${n}`, familyName: 'Filler', roles: ['reader']};
            });
            await ompApi.createContext({
                tag,
                users: [
                    {username: manager, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']},
                    {
                        username: quinn,
                        givenName: 'Quinn',
                        familyName: 'Ashdown',
                        roles: ['author'],
                        affiliation: 'Harbour University',
                        orcid: ORCID_ID,
                        orcidIsVerified: false,
                    },
                    {username: nova, givenName: 'Nova', familyName: 'Reyes', roles: ['reader'], pastRoles: [{role: 'author'}]},
                    ...readers,
                ],
            });
            await ompApi.createContext({
                tag: second,
                itemsPerPage: 5,
                users: Array.from({length: 6}, (_, i) => ({
                    username: `s${i + 1}${second}`,
                    givenName: `Second${i + 1}`,
                    familyName: 'Filler',
                    roles: ['reader'],
                })),
            });

            const mp = await signedIn(asUser, manager);
            const prompts = new PagePrompts(mp);
            const list = new UsersListPage(mp, tag);

            // The page (Rules 1, 2, 4; Settings bullet 1): no "Notify" tab, the
            // other four tabs read in the same row as its control.
            await list.goto();
            await expect(list.pageHeading).toHaveText('Users & Roles');
            expect(await list.settings.topTabNames()).toEqual(['Users', 'Roles', 'Site Access Options', 'ORCID']);
            await expect(list.invitationsHeading()).toBeVisible();
            await expect(list.inviteButton).toBeVisible();
            await expect(list.invitationsTable).toBeVisible();
            await expect(list.usersHeading(32)).toBeVisible();
            const invitationsTop = (await list.invitationsTable.boundingBox()).y;
            const usersTop = (await list.table.boundingBox()).y;
            expect(invitationsTop).toBeLessThan(usersTop);

            // The first page (Rules 4, 5; Fields).
            const rows = list.rows();
            await expect(rows).toHaveCount(25);
            const adminRow = rows.nth(0);
            await expect(list.nameCell(adminRow)).toHaveText('admin admin');
            await expect(list.rolesCell(adminRow)).toHaveText(MANAGER_ROLE);
            await expect(list.startDateCell(adminRow)).toHaveText('');
            await expect(list.emailCell(rows.nth(1))).toHaveText(mail(manager));
            const quinnRow = rows.nth(2);
            await expect(list.nameCell(quinnRow)).toHaveText('Quinn Ashdown');
            await expect(list.orcidIcon(quinnRow)).toHaveCount(1);
            await expect(list.orcidIcon(rows.nth(1))).toHaveCount(0);
            await expect(list.rolesCell(quinnRow)).toHaveText('Author');
            await expect(list.startDateCell(quinnRow)).toHaveText(today());
            await expect(list.affiliationCell(quinnRow)).toHaveText('Harbour University');
            const novaRow = rows.nth(3);
            await expect(list.nameCell(novaRow)).toHaveText('Nova Reyes');
            await expect(list.rolesCell(novaRow)).toHaveText('Reader');
            await list.expectPagingLine('Showing 1 to 25 of 32');
            await expect(list.pageButton(2)).toBeVisible();

            // The row buttons' name (Rule 7; Fields, the "Current Users"
            // list; the guard of retired A5): each of the 25 rows' "…" is
            // named exactly "Options", read through the page object's
            // tolerant locator so a raw code or an old name would be caught.
            await expect(rows.getByRole('button', {name: 'Options', exact: true})).toHaveCount(25);
            for (let i = 0; i < 25; i++) {
                await expect(list.menuButton(rows.nth(i))).toHaveAccessibleName('Options');
            }

            // The second page: the last 7 rows (Rule 5).
            const lastSeven = ['22', '23', '24', '25', '26', '27', '28'].map((n) => `Page${n} Filler`);
            const names = list.table.locator('tbody tr td:first-child');
            await list.gotoListPage(2);
            await expect(names).toHaveText(lastSeven);

            // The search box on the second page (Rule 6a): a click into it
            // starts nothing; an arrow key, and the Tab key that moves into
            // it, bring the first page back.
            const expectFirstPage = async () => {
                await list.expectPagingLine('Showing 1 to 25 of 32');
                await expect(rows).toHaveCount(25);
                await expect(list.nameCell(rows.first())).toHaveText('admin admin');
            };
            await expect(list.searchBox).toHaveValue('');
            await list.expectNoSearchAfter(() => list.searchBox.click());
            await expect(list.searchBox).toBeFocused();
            await expect(names).toHaveText(lastSeven);
            await list.searchBox.press('ArrowLeft');
            await expectFirstPage();
            await list.gotoListPage(2);
            await expect(names).toHaveText(lastSeven);
            await list.inviteButton.focus();
            await mp.keyboard.press('Tab');
            await expect(list.searchBox).toBeFocused();
            await expectFirstPage();

            // The last row's menu (Rule 7; note s): a 600 px window, the
            // page's last row's (a Reader's) "…" 30 px above its bottom edge.
            // The menu opens under the button, part of it below the window's
            // edge; scrolling the page brings every action into view.
            const viewport = mp.viewportSize();
            await mp.setViewportSize({width: viewport.width, height: 600});
            const lastRow = rows.last();
            await expect(list.nameCell(lastRow)).toHaveText('Page21 Filler');
            await expect(list.rolesCell(lastRow)).toHaveText('Reader');
            await list.scrollButtonAboveBottom(lastRow, 30);
            await list.openMenu(lastRow);
            await expect
                .poll(
                    async () => {
                        const {underButton, belowWindow} = await list.menuPlacement(lastRow);
                        return {underButton: underButton >= 0, partBelowWindow: belowWindow > 0};
                    },
                    {message: 'the menu hangs under its button, past the window\'s edge'}
                )
                .toEqual({underButton: true, partBelowWindow: true});
            await expect(list.menu.getByRole('menuitem', {name: 'Merge user', exact: true})).not.toBeInViewport({ratio: 1});
            await list.wheelToEnd();
            await expect(list.menuItems).toHaveText(ROW_ACTIONS);
            for (const label of ROW_ACTIONS) {
                await expect(list.menu.getByRole('menuitem', {name: label, exact: true})).toBeInViewport({ratio: 1});
            }

            // The menu by keyboard (Rule 7).
            await list.closeMenuByKey('Escape');
            await expect(list.menuButton(lastRow)).toBeFocused();
            await mp.setViewportSize(viewport);
            await list.openMenu(rows.nth(0));
            await list.closeMenuByKey('Tab');
            await list.expectFocusOnNothing();
            await mp.keyboard.press('Tab');
            await expect(list.menuButton(rows.nth(1))).toBeFocused();

            // A search: the list follows what is typed, and Enter changes
            // nothing more (Rules 4, 6a, 6b).
            const expectQuinnAlone = async () => {
                await expect(list.usersHeading(1)).toBeVisible();
                await expect(rows).toHaveCount(1);
                await expect(list.nameCell(rows.first())).toHaveText('Quinn Ashdown');
            };
            await expect(list.usersHeading(32)).toBeVisible();
            await list.search('harbour');
            await expectQuinnAlone();
            await list.expectNoSearchAfter(() => list.searchBox.press('Enter'));
            await expectQuinnAlone();

            // An ended role found (Rule 6b).
            await list.clearSearch();
            await expect(list.searchBox).toHaveValue('');
            await expect(list.usersHeading(32)).toBeVisible();
            await expect(rows).toHaveCount(25);
            await list.search('Nova Author');
            await expect(list.usersHeading(1)).toBeVisible();
            await expect(rows).toHaveCount(1);
            await expect(list.nameCell(rows.first())).toHaveText('Nova Reyes');
            await expect(list.rolesCell(rows.first())).toHaveText('Reader');

            // A role's name in French, one of the site's languages (Rule 6b).
            await list.search('Quinn Auteur');
            await expectQuinnAlone();

            // No match: two words matching two accounts find neither (Rules 6b, 6c).
            await list.search('Quinn Nova');
            await expect(list.usersHeading(0)).toBeVisible();
            await expect(rows).toHaveCount(1);
            await expect(rows.first()).toHaveText('No Items');
            await list.expectPagingLine('Showing 0 to 0 of 0');

            // The Press Manager's own row: "Edit" and "Email" only (Rule 7).
            await list.clearSearch();
            await expect(list.usersHeading(32)).toBeVisible();
            const ownRow = rows.nth(1);
            await expect(list.emailCell(ownRow)).toHaveText(mail(manager));
            expect(await list.menuLabels(ownRow)).toEqual(['Edit', 'Email']);

            // The "Merge user" window's pages; "Close" asks nothing (Rule 16).
            const merge = new MergeUserWindow(mp);
            await list.chooseAction(list.row(mail(quinn)), 'Merge user');
            await merge.expectOpen();
            await expect(merge.grid.rows()).toHaveCount(25);
            expect(await merge.grid.pagingLine()).toMatch(/^Items per page: 10 25 50 75 100 /);
            await expect(merge.grid.pageLinks().filter({hasText: /^\s*2\s*$/})).toBeVisible();
            await merge.close();
            expect(prompts.count(), 'no question on "Close"').toBe(0);
            await expect(list.usersHeading(32)).toBeVisible();

            // The Site Administrator's grid, in a second browser (Rule 19).
            const ap = await signedIn(asUser, 'admin');
            const hosted = new HostedContextsPage(ap, LABELS);
            await hosted.gotoFromAdministration();
            await hosted.openSettingsWizard(tag);
            const grid = await hosted.openWizardTab('Users');
            await expect(grid.title('Current Users')).toBeVisible();
            expect(await grid.columns()).toEqual(GRID_COLUMNS);
            await expect(grid.searchLink()).toBeVisible();
            await expect(grid.addUserLink()).toBeVisible();
            expect(await grid.pagingLine()).toMatch(/^Items per page: 10 25 50 75 100 /);
            await expect(grid.pageLinks().filter({hasText: /^\s*2\s*$/})).toBeVisible();

            // The Site Administrator's own row on the grid: "Press manager",
            // the role with no start date, named like any other (Fields, the
            // shared list).
            await expect(grid.row('admin@mail.test')).toHaveCount(1);
            await expect(grid.rolesCell('admin@mail.test')).toHaveText(MANAGER_ROLE);

            // The second press's grid: its own "Items per page", 5, among the
            // choices and in force again after a reload (Rule 19a; Settings
            // bullet 3).
            await hosted.gotoFromAdministration();
            await hosted.openSettingsWizard(second);
            let secondGrid = await hosted.openWizardTab('Users');
            await expect(secondGrid.rows()).toHaveCount(5);
            expect(await secondGrid.pagingLine()).toMatch(/^Items per page: 5 10 25 50 75 100 1 - 5 of 7 items\b/);
            await expect(secondGrid.pageLinks().filter({hasText: /^\s*2\s*$/})).toBeVisible();
            await secondGrid.chooseItemsPerPage(10);
            await expect(secondGrid.rows()).toHaveCount(7);
            secondGrid = await hosted.reloadWizardTab('Users');
            await expect(secondGrid.rows()).toHaveCount(5);

            // The second press's "Users" list keeps its own page length (Rule
            // 5; Settings bullet 3). The first press's page button, pressed
            // above, is the control for none here.
            const secondList = new UsersListPage(ap, second);
            await secondList.goto();
            await secondList.expectPagingLine('Showing 1 to 7 of 7');
            await expect(secondList.rows()).toHaveCount(7);
            await expect(secondList.pageButton(1)).toHaveCount(0);
            await expect(secondList.pageButton(2)).toHaveCount(0);

            // Control: Quinn's row on the first press's list offers all six
            // actions (Rule 7).
            expect(await list.menuLabels(list.row(mail(quinn)))).toEqual(ROW_ACTIONS);
        });
    });
});
