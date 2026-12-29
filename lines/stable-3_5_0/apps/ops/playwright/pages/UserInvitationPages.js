/**
 * @file playwright/pages/UserInvitationPages.js
 *
 * OPS feature POMs for the user-invitations suite (U6).
 *
 * Its surfaces:
 * - UsersRolesPage — Settings → Users & Roles (Users tab): the Invitations
 *   table + "Invite to a role" button (UserInvitationManager.vue) above the
 *   Current Users list (UserAccessManager.vue), and the Roles tab's grid
 *   with its "Create New Role" window (U28 scenario 17).
 * - SendInvitationWizard — {ctx}/invitation/create/userRoleAssignment (and the
 *   edit/editUser modes of the same wizard).
 * - AcceptInvitationWizard — the emailed accept-link flow
 *   ({ctx}/invitation/accept?id=…&key=…).
 * - InvitationUnavailablePage, DeclineInvitationPage — the emailed links'
 *   other landings.
 * - MastheadPages — the public "Editorial Masthead" and "Editorial History",
 *   read for one member's line under a role.
 *
 * Selector sources: lib/ui-library/src/managers/UserInvitationManager/*,
 * src/pages/userInvitation/*, src/pages/acceptInvitation/*; English strings
 * from lib/pkp/locale/en/invitation.po + the OPS overrides in
 * locale/en/invitation.po ("Create OPS account", "Accept And Continue to OPS",
 * "Server Masthead", "The user does not have a role in this server", …).
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {waitForJQueryIdle} = require('../support/legacy.js');

/** Today as the server stamps it (the suite and the PHP servers run in UTC). */
const today = () => new Date().toISOString().slice(0, 10);

/** Text that is exactly `text`, the template's padding aside. */
const exactly = (text) => new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);

/**
 * A value shown under its level-4 heading, not in a box ("Homepage URL",
 * "Country of affiliation"): the read-only lines of both wizards.
 */
const shownUnder = (page, heading) =>
    page.locator(`xpath=//h4[normalize-space()="${heading}"]/following-sibling::*[1]//p`);

/** Wait out the modal store's close window (patterns.md pitfall 4) before a dialog is opened again. */
const pastModalCloseWindow = (page) => page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500)));

/** What "Remove Role" asks on a member's last role (Rule 13). */
const LAST_ROLE_QUESTION =
    'Are you sure you want to remove this role? The user will lose access and permissions associated with it. ' +
    'As this is their only role, they will be assigned the default Reader role instead.';

exports.UsersRolesPage = class UsersRolesPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
        this.inviteToRoleButton = page.getByRole('button', {name: 'Invite to a role'});
        this.invitationsHeading = page.getByRole('heading', {name: /^Invitations/});
        // The Current Users search (the Invitations table has none).
        this.userSearchInput = page.getByRole('searchbox');
        // The table by its counted accessible name ("Current Users (2)"); a
        // settled read of the list bounded by a row it must hold (PRINCIPLES M4).
        this.usersTable = page.getByRole('table', {name: /Current Users \(/});
    }

    /** Users & Roles is open again after the send wizard was left (Rule 15). */
    async expectOpen() {
        await expect(this.page).toHaveURL(/\/management\/settings\/access/);
        await expect(this.inviteToRoleButton).toBeVisible();
    }

    /** The h3 label above the Invitations table with its count, e.g. "Invitations (1)". */
    invitationsCountHeading(count) {
        return this.page.getByRole('heading', {name: `Invitations (${count})`});
    }

    /**
     * Navigate to Users & Roles and wait for the Invitations table fetch.
     * With a `locale` the address names it
     * (`/{context}/{locale}/management/settings/access`); the page's
     * headings are then translated or raw keys (U03 screen-notes), so the
     * language-neutral search box is the landmark instead. Opening the
     * screen in another language flips the session's language for every
     * later screen, so a later English read names `/en/` itself.
     *
     * @param {{locale?: string|null}} [options]
     */
    async goto({locale = null} = {}) {
        const invitationsFetch = this.page.waitForResponse(
            (r) => r.url().includes('/invitations/userRoleAssignment') && r.request().method() === 'GET'
        );
        const localePart = locale ? `/${locale}` : '';
        await this.page.goto(
            this.contextUrl(this.contextPath, `${localePart}/management/settings/access`)
        );
        await invitationsFetch;
        if (locale) {
            await expect(this.userSearchInput.first()).toBeVisible({timeout: 30_000});
        } else {
            await expect(this.invitationsHeading).toBeVisible();
        }
    }

    /**
     * Switch to the "Roles" tab (a legacy grid, `#roleGridContainer`) and
     * wait for its first row. Call after `goto()`.
     */
    async openRolesTab() {
        await this.page.getByRole('tab', {name: 'Roles', exact: true}).click();
        await expect(this.roleRows().first()).toBeVisible({timeout: 30_000});
    }

    /** The Roles grid's data rows. */
    roleRows() {
        return this.page.locator('#roleGridContainer tr.gridRow');
    }

    /** The "Create New Role" window's form (a legacy modal, `#userGroupForm`). */
    roleForm() {
        return this.page.locator('form#userGroupForm');
    }

    /** The role window's "Permission level" select. */
    permissionLevel() {
        return this.roleForm().getByRole('combobox', {name: /^Permission level/});
    }

    /**
     * The role window's "Stage Assignment" block (`#userGroupStageContainer`:
     * the "Stage Assignment" label over the stage boxes). The app shows and
     * hides it with a 600 ms jQuery animation the harness's motion switch
     * does not reach (U28 screen-notes).
     */
    stageAssignment() {
        return this.roleForm().locator('#userGroupStageContainer');
    }

    /**
     * A "Stage Assignment" box by its stage name, found by its label whether
     * shown or hidden (a role locator drops it once the block is hidden).
     *
     * @param {string} stage
     */
    stageBox(stage) {
        return this.stageAssignment().getByLabel(stage, {exact: true});
    }

    /**
     * Press the Roles grid's "Create New Role" and return the window's form,
     * loaded and settled. Call after `openRolesTab()`.
     */
    async openCreateRole() {
        await this.page.locator('#roleGridContainer')
            .getByRole('link', {name: 'Create New Role', exact: true})
            .click();
        await expect(this.permissionLevel()).toBeVisible({timeout: 30_000});
        await this.settleRoleForm();
        return this.roleForm();
    }

    /**
     * Choose a "Permission level" in the role window and wait for the
     * "Stage Assignment" block's show/hide animation to end.
     *
     * @param {string} label
     */
    async choosePermissionLevel(label) {
        await this.permissionLevel().selectOption({label});
        await this.settleRoleForm();
    }

    /** jQuery idle and no element `:animated` (the block's slide). */
    async settleRoleForm() {
        await waitForJQueryIdle(this.page);
        await this.page.waitForFunction(
            // eslint-disable-next-line no-undef
            () => !window.jQuery || window.jQuery(':animated').length === 0,
            null,
            {timeout: 30_000}
        );
    }

    /**
     * A pending-invitation row (status cell always reads "Invited {date}",
     * which distinguishes it from a Current Users row with the same email).
     *
     * @param {string} email
     */
    invitationRow(email) {
        return this.page.getByRole('row').filter({hasText: email}).filter({hasText: 'Invited'});
    }

    /**
     * Open an action from a pending invitation row's ⋯ menu.
     *
     * @param {string} email
     * @param {string} actionLabel 'Edit' | 'Cancel Invite'
     */
    async openInvitationAction(email, actionLabel) {
        await this.invitationRow(email)
            .getByRole('button', {name: 'Invitation management options'})
            .click();
        await this.page.getByRole('menuitem', {name: actionLabel, exact: true}).click();
    }

    /**
     * Filter the Current Users list. The Search component submits the phrase
     * only on Enter (Search.vue), so type and press Enter; then wait until
     * the table shows the answer's rows. A row sought may have been listed
     * all along, and a menu opened on it closes when the answer redraws it.
     *
     * @param {string} phrase
     */
    async searchUsers(phrase) {
        await this.userSearchInput.fill('');
        await this.userSearchInput.pressSequentially(phrase, {delay: 20});
        const answer = this.page.waitForResponse(
            (r) =>
                /\/api\/v1\/users\?/.test(r.url()) &&
                new URL(r.url()).searchParams.get('searchPhrase') === phrase,
            {timeout: 30_000}
        );
        await this.userSearchInput.press('Enter');
        const {items} = await (await answer).json();
        const rows = this.page.getByRole('table', {name: /^Current Users \(/}).locator('tbody tr');
        await expect(rows).toHaveCount(Math.max(items.length, 1));
        for (const [i, user] of items.entries()) {
            await expect(rows.nth(i)).toContainText(user.email);
        }
    }

    /**
     * `searchUsers()` on the screen in another language, where the table's
     * name is translated or a raw key: the table is found by the row of the
     * email address sought, which no language changes, and the read is
     * bounded by the list's own answer and its row count.
     *
     * @param {string} phrase
     * @param {string} email the email address of a user the phrase finds
     */
    async searchUsersInAnyLanguage(phrase, email) {
        await this.userSearchInput.fill('');
        await this.userSearchInput.pressSequentially(phrase, {delay: 20});
        const answer = this.page.waitForResponse(
            (r) =>
                /\/api\/v1\/users\?/.test(r.url()) &&
                new URL(r.url()).searchParams.get('searchPhrase') === phrase,
            {timeout: 30_000}
        );
        await this.userSearchInput.press('Enter');
        const {items} = await (await answer).json();
        const table = this.page.getByRole('table').filter({has: this.page.getByRole('row').filter({hasText: email})});
        await expect(table.locator('tbody tr')).toHaveCount(items.length);
    }

    /**
     * A Current Users row: carries at least one held role name, never the
     * "Invited {date}" status text.
     *
     * @param {string} text e.g. the user's unique given name
     */
    userRow(text) {
        return this.page
            .getByRole('row')
            .filter({hasText: text})
            .filter({hasNotText: 'Invited'});
    }

    /**
     * Open the row's ⋯ menu → Edit on a Current Users row (routes to the send
     * wizard in editUser mode at management/settings/user/{id}).
     * The row has exactly one button (the actions dropdown); its accessible
     * name is not relied on (the label's locale key renders raw — spec A7).
     *
     * @param {string} text unique row text (given name)
     */
    async openUserEdit(text) {
        const row = this.userRow(text);
        await expect(row).toBeVisible();
        await row.getByRole('button').click();
        await this.page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
        await this.page.waitForURL(/management\/settings\/user\/\d+/, {waitUntil: 'commit'});
        await expect(this.page.getByRole('heading', {name: /Enter details/})).toBeVisible({timeout: 30_000});
    }
};

exports.SendInvitationWizard = class SendInvitationWizard extends BasePage {
    constructor(page) {
        super(page);
        this.searchInput = page.getByLabel(/Search for a user by email address/);
        this.searchUserButton = page.getByRole('button', {name: 'Search User', exact: true});
        this.saveAndContinueButton = page.getByRole('button', {name: 'Save And Continue'});
        this.sendButton = page.getByRole('button', {name: 'Invite user to the role'});
        this.addAnotherRoleButton = page.getByRole('button', {name: 'Add Another Role'});
        this.userNotFoundMessage = page.getByText('The user does not have a role in this server');
        this.userFoundMessage = page.getByText('The user already exists in the server');
        // Accessible names of required form fields include the "* Required" suffix.
        this.emailField = page.getByLabel(/^Email/);
        this.subjectInput = page.locator('input[name="subject"]');
        this.sentDialog = page.getByRole('dialog').filter({hasText: 'Invitation Sent'});
        // The step headings ("STEP n - …").
        this.searchHeading = page.getByRole('heading', {name: /^STEP \d+ - Search User/});
        this.detailsHeading = page.getByRole('heading', {name: /^STEP \d+ - Enter details/});
        // "Search User" pressed with an empty box (Fields).
        this.searchEmptyError = page.getByText('Provide at least one search criteria.', {exact: true});
        // The steps' "Cancel", and the question it asks from "Enter details" on (Rule 15).
        this.cancelButton = page.locator('.buttonRow').getByRole('button', {name: 'Cancel', exact: true});
        this.cancelDialog = page
            .getByRole('dialog')
            .filter({hasText: 'Are you sure you want to cancel this invitation?'});
        this.cancelInviteButton = this.cancelDialog.getByRole('button', {name: 'Cancel Invite', exact: true});
        this.goBackButton = this.cancelDialog.getByRole('button', {name: 'Go Back', exact: true});
        // The roles table's masthead column (gone when the masthead is not
        // based on enrollments).
        this.mastheadColumn = page.getByRole('columnheader', {name: 'Server Masthead', exact: true});
        this.startDateColumn = page.getByRole('columnheader', {name: 'Start Date', exact: true});
        // A member's Edit page: "View more details" under the Affiliation (Fields).
        this.moreDetailsButton = page.getByRole('button', {name: 'View more details', exact: true});
        // The compose step's "Email Templates": its search box and its list.
        this.findTemplateField = page.getByRole('searchbox', {name: 'Find Template'});
        this.templateButtons = page.getByRole('list', {name: 'Search Results'}).getByRole('button');
        // New-role rows are the ones carrying the "Select a new role" field
        // (current-role rows render the role and dates as plain text).
        // Matched by text, not label: duplicate field ids across rows break
        // the label-for association on every row after the first.
        this.newRoleRows = page.getByRole('row').filter({hasText: 'Select a new role'});
        // The compose step's Message box is a TinyMCE iframe; its body is the
        // text the step shows (what the sent email's body is compared to).
        this.bodyEditor = page.frameLocator('iframe').locator('body');
        // The steps rail (its list carries a raw locale token as its name,
        // register A7, so it is found by its content).
        this.stepsList = page.locator('main').getByRole('list').filter({hasText: 'Enter details'});
        // Rule 13's immediate-action dialogs on an existing member's roles table.
        this.mastheadDialog = page.getByRole('dialog', {name: 'Confirm masthead visibility change'});
        this.removeRoleDialog = page.getByRole('dialog', {name: 'Remove Role'});
        this.removeRoleConfirmButton = this.removeRoleDialog.getByRole('button', {name: 'Remove Role', exact: true});
        // The app's generic "Error" dialog (a failed request's raw message).
        this.errorDialog = page
            .getByRole('dialog')
            .filter({has: page.getByRole('heading', {name: 'Error', exact: true})});
        // Rule 14: the disabled-user warning, a heading over its instructions
        // (on the search path and on the users list's Edit path alike).
        this.disabledUserHeading = page.getByRole('heading', {name: 'The user is currently disabled.'});
        this.disabledUserInstructions = page.getByText(
            'You cannot assign them a role while they are disabled. Please enable the user first to invite them to a role.'
        );
        // The read-only details block's first field (existing user): "Email address", or "Email" where a fresh install resolves the twice-defined key `user.email` from user.po.
        this.emailAddressHeading = page.getByRole('heading', {name: /^Email( address)?$/});
        // The "Invitation Sent" dialog's one button (Rule 15).
        this.viewAllUsersButton = this.sentDialog.getByRole('button', {name: 'View All Users'});
        // The page a role the wizard bars lands on (Actors row 2).
        this.accessDeniedText = page.getByText('The current role does not have access to this operation.');
        // "Search User" pressed with the box empty (Fields).
        this.emptySearchError = page.getByText('Provide at least one search criteria.', {exact: true});
        // The step row's own "Back" and "Cancel" (Rule 15), and the question
        // "Cancel" asks from "Enter details" on.
        this.backButton = page.locator('main').getByRole('button', {name: 'Back', exact: true});
        this.cancelButton = page.locator('main').getByRole('button', {name: 'Cancel', exact: true});
        this.cancelInvitationDialog = page.getByRole('dialog', {name: 'Cancel Invitation'});
    }

    /** An inline error or message of the step by its whole text. */
    stepError(text) {
        return this.page.locator('main').getByText(text, {exact: true});
    }

    /**
     * Press "Remove Role" on a current-role row and confirm with "Remove
     * Role" (Rules 13, 13a, 14); resolves once the role is ended and the
     * confirmation gone.
     *
     * @param {import('@playwright/test').Locator} row a `currentRoleRow()`
     */
    async removeRole(row) {
        await this.removeRoleButton(row).click();
        await expect(this.removeRoleDialog).toBeVisible();
        await expect(this.removeRoleDialog).toContainText(
            'Are you sure you want to remove this role? The user will lose access and permissions associated with it.'
        );
        const ended = this.page.waitForResponse((r) => r.url().includes('/endRole/'));
        await this.removeRoleDialog.getByRole('button', {name: 'Remove Role'}).click();
        expect((await ended).status()).toBe(200);
        await expect(this.removeRoleDialog).toBeHidden();
    }

    /**
     * A current-role row that has ended: its End Date and "User Removed From
     * Role" in place of its button (Rule 13).
     *
     * @param {import('@playwright/test').Locator} row a `currentRoleRow()`
     * @param {string} endDate YYYY-MM-DD
     */
    async expectRoleEnded(row, endDate) {
        await expect(row).toHaveCount(1);
        await expect(row.getByRole('cell').nth(2)).toHaveText(endDate);
        await expect(row).toContainText('User Removed From Role');
        await expect(this.removeRoleButton(row)).toHaveCount(0);
    }

    /** The "Invitation Sent" dialog's sentence for the searched address (Rule 15). */
    sentMessage(email) {
        return `${email} has been invited to a new role in OPS. The invitation is listed under Invitations on the Users & Roles page while it awaits their answer.`;
    }

    /** Press the step's "Cancel" and wait for the "Cancel Invitation" question (Rule 15). */
    async openCancelDialog() {
        await this.cancelButton.click();
        await expect(this.cancelDialog).toBeVisible();
    }

    /** "Go Back": the question closes, the step stays. */
    async goBack() {
        await this.goBackButton.click();
        await expect(this.cancelDialog).toBeHidden();
        await pastModalCloseWindow(this.page);
    }

    /**
     * Collect the searches the page sends from now on (GET `users` with a
     * `searchPhrase`). Returns the live array of their URLs.
     */
    trackSearches() {
        const urls = [];
        this.page.on('request', (r) => {
            if (/\/api\/v1\/users\?.*searchPhrase=/.test(r.url())) urls.push(r.url());
        });
        return urls;
    }

    /** A template of the compose step's list by its name (the button goes on with the body's first words). */
    templateButton(name) {
        return this.templateButtons.filter({hasText: name});
    }

    /** A read-only line of a member's details by its heading ("Homepage URL"). */
    detailLine(heading) {
        return shownUnder(this.page, heading);
    }

    /**
     * The search step whatever the screens' language: the box by its name,
     * the step's own button as the last of the footer; returns once "Enter
     * details" shows its role row.
     *
     * @param {string} phrase
     */
    async searchInAnyLanguage(phrase) {
        await this.page.locator('input[name="search"]').fill(phrase);
        await this.page.locator('.buttonRow').getByRole('button').last().click();
        await expect(this.page.locator('select[name="userGroupId"]')).toHaveCount(1);
    }

    /**
     * The send wizard's own address, as "Invite to a role" opens it
     * (Actors row 2).
     *
     * @param {string} contextPath
     */
    createAddress(contextPath) {
        return this.contextUrl(contextPath, '/invitation/create/userRoleAssignment');
    }

    /**
     * The address "Edit Invitation" opens, ending in the invitation's
     * number (Actors row 3).
     *
     * @param {string} contextPath
     * @param {string|number} id
     */
    editAddress(contextPath, id) {
        return this.contextUrl(contextPath, `/invitation/edit/${id}`);
    }

    /**
     * The invitation's number at the end of the edit wizard's address
     * the browser holds (after "Edit Invitation").
     */
    async invitationIdFromAddress() {
        await this.page.waitForURL(/\/invitation\/edit\/\d+/, {waitUntil: 'commit'});
        return /** @type {RegExpMatchArray} */ (this.page.url().match(/\/invitation\/edit\/(\d+)/))[1];
    }

    /**
     * A form-language button above the name fields on "Enter details",
     * named for the language ("French", "English"; Fields).
     *
     * @param {string} language
     */
    languageButton(language) {
        return this.page.locator('main').getByRole('button', {name: language, exact: true});
    }

    /**
     * A name box of "Enter details" by its exact accessible name: "Given
     * Name", "Family Name", or a form language's "Given Name in French".
     * (The language boxes' <label> text opens with the language's name, so
     * a label regex anchored on "Given Name" misses them.)
     *
     * @param {string} name
     */
    nameBox(name) {
        return this.page.locator('main').getByRole('textbox', {name, exact: true});
    }

    /** A step heading ("STEP 1 - Enter details", the compose step's, ...). */
    stepHeading(name) {
        return this.page.getByRole('heading', {name});
    }

    /** A pill of the steps rail ("Search User", "Enter details", ...). */
    stepPill(name) {
        return this.stepsList.getByRole('listitem').filter({hasText: name});
    }

    /**
     * The visible text of the main region on the "Enter details" step, read
     * once the step is on screen. Two walks for the same address read the
     * same text (Rule 3's "no hint of a pending invitation").
     */
    async readDetailsStep() {
        await expect(this.stepHeading(/Enter details/)).toBeVisible();
        // Read settled, as `readBody()`: the text counts once two reads a
        // beat apart agree, so a step still drawing its fields under the
        // heading is not taken (.reports/flake-s26/fixC/diagnosis.md).
        const read = async () => (await this.page.locator('main').innerText()).replace(/\s+/g, ' ').trim();
        let last = null;
        let text = '';
        await expect
            .poll(
                async () => {
                    text = await read();
                    const same = text === last;
                    last = text;
                    return same;
                },
                {timeout: 30_000, intervals: [250]}
            )
            .toBe(true);
        // The role drop-down lists the roles in an order a fresh install does
        // not fix (CI moved "Journal editor" last once, ci-triage "U06 S1"), so
        // its options count as a set: written in sorted order, the rest as text.
        const options = (await this.page.getByLabel(/^Select a new role/).last().locator('option').allInnerTexts())
            .map((o) => o.replace(/\s+/g, ' ').trim())
            .filter(Boolean);
        const listed = options.join(' ');
        if (options.length && text.includes(listed)) {
            text = text.replace(listed, [...options].sort().join(' '));
        }
        return text;
    }

    /**
     * The compose step's Message body as the editor shows it (its variables
     * still unsubstituted, e.g. "{$RECIPIENTNAME}"), read settled: non-empty
     * and the same across two reads.
     */
    async readBody() {
        await expect(this.bodyEditor).not.toHaveText('');
        let last = await this.bodyEditor.innerText();
        await expect
            .poll(async () => {
                const now = await this.bodyEditor.innerText();
                const same = now === last;
                last = now;
                return same;
            })
            .toBe(true);
        return last;
    }

    /**
     * A role an existing member holds or held, in the roles table: the row
     * whose first cell reads the role (Rules 13, 13a); the new-role rows
     * ("Select a new role") are excluded by their text, as `newRoleRows` is
     * matched. A role removed and taken again has two such rows (Rule 13d):
     * narrow them with `endedRow` or `activeRow`.
     *
     * @param {string} role the role's visible name ("Author")
     */
    currentRoleRow(role) {
        return this.page
            .getByRole('row')
            .filter({has: this.page.getByRole('cell', {name: role, exact: true})})
            .filter({hasNotText: 'Select a new role'});
    }

    /** The row of a role that has ended ("User Removed From Role"). */
    endedRow(role) {
        return this.currentRoleRow(role).filter({hasText: 'User Removed From Role'});
    }

    /** The row of a role still held (its "Remove Role" button is there). */
    activeRow(role) {
        return this.currentRoleRow(role).filter({has: this.page.getByRole('button', {name: 'Remove Role'})});
    }

    /** A roles-table row's Start Date and End Date cells (role, start, end, masthead). */
    startDateCell(row) {
        return row.getByRole('cell').nth(1);
    }

    endDateCell(row) {
        return row.getByRole('cell').nth(2);
    }

    /** Press "Remove Role" on a current-role row; the dialog that opens is left open. */
    async pressRemoveRole(row) {
        await this.removeRoleButton(row).click();
        await expect(this.removeRoleDialog).toBeVisible();
    }

    /** The open confirmation is the one a last role gets: it goes on with the default Reader role (Rule 13). */
    async expectLastRoleQuestion() {
        await expect(this.removeRoleDialog).toContainText(LAST_ROLE_QUESTION);
        await expect(this.removeRoleDialog.getByRole('button')).toHaveText(['Remove Role', 'Cancel']);
    }

    /**
     * "Remove Role" on the open confirmation: the removal is taken, the
     * dialog closes, and the role's row reads as ended today (Rule 13).
     *
     * @param {string} role
     */
    async confirmRemoveRole(role) {
        const ended = this.page.waitForResponse((r) => r.url().includes('/endRole/'));
        await this.removeRoleConfirmButton.click();
        expect((await ended).status()).toBe(200);
        await expect(this.removeRoleDialog).toBeHidden();
        await pastModalCloseWindow(this.page);
        await this.expectRemoved(role);
    }

    /** A removed role's row: still there, End Date today, "User Removed From Role" for its button. */
    async expectRemoved(role) {
        const row = this.currentRoleRow(role);
        await expect(row).toHaveCount(1);
        await expect(row).toContainText('User Removed From Role');
        await expect(this.endDateCell(row)).toHaveText(today());
        await expect(this.removeRoleButton(row)).toHaveCount(0);
    }

    /** The Server Masthead select of a current-role row (values "true"/"false"). */
    mastheadSelect(row) {
        return row.getByRole('combobox');
    }

    /**
     * The option a current-role row's masthead select shows chosen, by its
     * label ("Does not appear on the masthead").
     */
    mastheadChoice(row) {
        return this.mastheadSelect(row).locator('option:checked');
    }

    /** The "Remove Role" button of a current-role row. */
    removeRoleButton(row) {
        return row.getByRole('button', {name: 'Remove Role'});
    }

    /**
     * The masthead select of the i-th NEW role row (0-based). It carries no
     * accessible name from the second row on (register A8), so it is found
     * by its form name; no such select on a server whose masthead is not
     * based on enrollments.
     *
     * @param {number} i
     */
    newRoleMastheadSelect(i) {
        return this.newRoleRows.nth(i).locator('select[name="masthead"]');
    }

    /** The role select of the i-th NEW role row, and its option by exact text. */
    newRoleSelect(i) {
        return this.newRoleRows.nth(i).locator('select[name="userGroupId"]');
    }

    newRoleOption(i, role) {
        return this.newRoleSelect(i).locator('option').filter({hasText: exactly(role)});
    }

    /** The Start Date box of the i-th NEW role row. */
    newRoleStartDate(i) {
        return this.newRoleRows.nth(i).locator('input[name="dateStart"]');
    }

    /** "Add Another Role": one more row, waited for. */
    async addRoleRow() {
        const before = await this.newRoleRows.count();
        await this.addAnotherRoleButton.click();
        await expect(this.newRoleRows).toHaveCount(before + 1);
    }

    /**
     * Resolve once `upper` sits above `lower` on the page (both visible),
     * read settled through their boxes: "above the new-role row", "above
     * their details" (Rules 13a, 14).
     *
     * @param {import('@playwright/test').Locator} upper
     * @param {import('@playwright/test').Locator} lower
     */
    async expectAbove(upper, lower) {
        await expect(upper).toBeVisible();
        await expect(lower).toBeVisible();
        await expect
            .poll(async () => {
                const a = await upper.boundingBox();
                const b = await lower.boundingBox();
                return !!a && !!b && a.y + a.height <= b.y;
            })
            .toBe(true);
    }

    /**
     * Change a current-role row's masthead select and wait for "Confirm
     * masthead visibility change" (Rules 13, 13a).
     *
     * @param {import('@playwright/test').Locator} row a `currentRoleRow()`
     * @param {string} label 'Appear on the masthead' | 'Does not appear on the masthead'
     */
    async chooseMasthead(row, label) {
        await this.mastheadSelect(row).selectOption({label});
        await expect(this.mastheadDialog).toBeVisible();
    }

    /** "Cancel" on the open masthead confirmation; resolves once it is gone. */
    async cancelMastheadChange() {
        await this.mastheadDialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(this.mastheadDialog).toBeHidden();
        await pastModalCloseWindow(this.page);
    }

    /**
     * "Confirm" on the open masthead confirmation: the change is taken, the
     * dialog closes, no "Error" window follows. The rows behind an open
     * dialog are aria-hidden, so nothing is read before it closes.
     */
    async confirmMastheadChange() {
        const saved = this.page.waitForResponse((r) => r.url().includes('/masthead/'));
        await this.mastheadDialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        expect((await saved).ok()).toBe(true);
        await expect(this.mastheadDialog).toBeHidden();
        await pastModalCloseWindow(this.page);
        await expect(this.errorDialog).toHaveCount(0);
    }

    /**
     * Press "View All Users" on the "Invitation Sent" dialog and wait for
     * the browser to reach Users & Roles (Rule 15).
     */
    async pressViewAllUsers() {
        await this.viewAllUsersButton.click();
        await this.page.waitForURL(/\/management\/settings\/access/, {waitUntil: 'commit'});
    }

    /** The inline "This field is required." errors inside a row. */
    requiredErrors(row) {
        return row.getByText('This field is required.');
    }

    async expectSearchStep() {
        await expect(this.searchInput).toBeVisible();
    }

    /** Step 1: enter the phrase and advance (one click shows the found/not-found note and moves to Enter details). */
    async searchAndContinue(phrase) {
        await this.searchInput.fill(phrase);
        await this.searchUserButton.click();
    }

    /** New-invitee details form (existing users show read-only text instead). */
    async fillGivenName(name) {
        await this.page.getByLabel(/^Given Name/).first().fill(name);
    }

    /**
     * Fill the i-th NEW role row (0-based), its role not chosen yet: a role
     * once chosen is disabled in its own list, and choosing it again waits
     * for ever. Assumes the row exists — create mode starts with one empty
     * row; use addRoleRow() otherwise.
     *
     * @param {number} i
     * @param {{role: string, dateStart: string, masthead: string|null}} options
     *   masthead: 'Appear on the masthead' | 'Does not appear on the
     *   masthead', or null to leave the masthead alone
     */
    async fillNewRoleRow(i, {role, dateStart, masthead}) {
        await this.newRoleSelect(i).selectOption({label: role});
        await this.newRoleStartDate(i).fill(dateStart);
        if (masthead !== null) {
            await this.newRoleMastheadSelect(i).selectOption({label: masthead});
        }
    }

    /**
     * Compose step: wait for the stored template to finish loading (filling
     * earlier would be overwritten): with English screens the subject holds
     * a value by then.
     */
    async composeReady() {
        await expect(this.subjectInput).toBeVisible();
        await expect(this.subjectInput).not.toHaveValue('');
        await expect(this.page.locator('.composer__loadingTemplateMask')).toHaveCount(0);
    }

    /** Compose step: the template loaded, replace the subject. */
    async setSubject(subject) {
        await this.composeReady();
        await this.subjectInput.fill(subject);
    }

    /** Final send; resolves once the "Invitation Sent" dialog is up. */
    async sendAndAwaitConfirmation() {
        await this.sendButton.click();
        await expect(this.sentDialog).toBeVisible();
        await expect(this.sentDialog.getByRole('button', {name: 'View All Users'})).toBeVisible();
    }
};

exports.AcceptInvitationWizard = class AcceptInvitationWizard extends BasePage {
    constructor(page) {
        super(page);
        this.skipOrcidButton = page.getByRole('button', {name: 'Skip ORCID verification'});
        // The ORCID step (Rules 5, 7): shown only when ORCID is on for the
        // server and the recipient has no verified iD. Exact: the rail's
        // current pill is also a button named "1 Verify ORCID iD".
        this.verifyOrcidButton = page.getByRole('button', {name: 'Verify ORCID iD', exact: true});
        this.orcidStepHeading = page.getByRole('heading', {name: /Verify ORCID iD/});
        this.createAccountHeading = page.getByRole('heading', {name: /Create OPS account/});
        // Every inline error the open step shows, and those under Username
        // and under Password (Fields).
        this.fieldErrors = page.locator('.pkpFieldError__message').filter({visible: true});
        this.usernameError = this.errorUnder('Username');
        this.passwordError = this.errorUnder('Password');
        // "Create OPS account" (Rules 5, 9; Fields "Accept wizard").
        this.passwordHint = page.getByText(/^It should be at least \d+ characters long/);
        this.privacyStatementLink = page.getByRole('link', {name: 'Privacy Statement'});
        // The steps rail, found by the review step every recipient gets.
        this.stepsList = page.locator('main').getByRole('list').filter({hasText: 'Review & create account'});
        // Required-field accessible names carry the "* Required" suffix.
        this.usernameInput = page.getByLabel(/^Username/);
        this.passwordInput = page.getByLabel(/^Password/);
        this.privacyCheckbox = page.getByRole('checkbox');
        this.saveAndContinueButton = page.getByRole('button', {name: 'Save and continue'});
        this.reviewHeading = page.getByRole('heading', {name: /Review & create account/});
        this.acceptButton = page.getByRole('button', {name: 'Accept And Continue to OPS'});
        this.acceptedDialog = page
            .getByRole('dialog')
            .filter({hasText: "You've been assigned a new role in OPS"});
        this.refusalDialog = page
            .getByRole('dialog')
            .filter({hasText: "Invitation not accepted. You're logged in as a different user."});
        this.logoutButton = this.refusalDialog.getByRole('button', {name: 'Logout'});
        // "Enter details" (new invitee): the name the manager entered arrives here.
        this.givenNameInput = page.getByLabel(/^Given Name/).first();
        this.familyNameInput = page.getByLabel(/^Family Name/).first();
        this.enterDetailsHeading = page.getByRole('heading', {name: /Enter details/});
        this.countrySelect = page.getByLabel(/^Country of affiliation/);
        // The review step's "Edit" beside "User Details".
        this.editButton = page.getByRole('button', {name: 'Edit', exact: true});
        // Rule 17a: the wizard's own "Back", beside the forward button on
        // every step but the first (scoped to main; no other "Back" there).
        this.backButton = page.locator('main').getByRole('button', {name: 'Back', exact: true});
        // An existing user's review step (Fields, accept wizard): the "User
        // Details" block with its "ORCID iD" line.
        this.userDetailsHeading = page.getByRole('heading', {name: 'User Details', exact: true});
        this.orcidNotVerifiedText = page.getByText(
            'Not verified. You can verify your ORCID iD from your profile section in OPS.'
        );
        // Rule 17: the steps' "Cancel" and its question.
        this.cancelButton = page.getByRole('button', {name: 'Cancel', exact: true});
        this.cancelDialog = page.getByRole('dialog', {name: 'Cancel Role Invitation Process?'});
        this.cancelProcessButton = this.cancelDialog.getByRole('button', {name: 'Cancel Invitation Process'});
        this.goBackButton = this.cancelDialog.getByRole('button', {name: 'Go Back'});
    }

    /** Press the step's "Cancel"; resolves once "Cancel Role Invitation Process?" is open. */
    async openCancelDialog() {
        await this.cancelButton.click();
        await expect(this.cancelDialog).toBeVisible();
    }

    /**
     * Open an emailed accept link and wait for the wizard to have loaded the
     * invitation: before that the first step already shows, and what is typed
     * there is emptied (A21).
     */
    async open(url) {
        await this.page.goto(url);
        await this.settled();
    }

    /** The page has announced "Loaded": the invitation's data is in (A21). Also after a reload or a Back. */
    async settled() {
        await expect(this.page.getByText('Loaded', {exact: true})).toHaveCount(1, {timeout: 30_000});
    }

    /** The inline error under a box of "Create OPS account", by the box's label. */
    errorUnder(label) {
        return this.page
            .locator('.pkpFormField')
            .filter({has: this.page.getByLabel(label)})
            .locator('.pkpFieldError__message');
    }

    /** A form-language button above the name fields on "Enter details" ("English"). */
    languageButton(language) {
        return this.page.locator('main').getByRole('button', {name: language, exact: true});
    }

    /** A name box on "Enter details" by its language: `nameBox('givenName', 'en')`. */
    nameBox(field, locale) {
        return this.page.locator(`input[name="${field}-${locale}"]`);
    }

    /** A line of the review by its heading ("Username", "Country of affiliation"). */
    reviewLine(heading) {
        return shownUnder(this.page, heading);
    }

    /** A role's row in the review's "Roles" table. */
    reviewRoleRow(role) {
        return this.page
            .getByRole('table', {name: 'Roles'})
            .getByRole('row')
            .filter({has: this.page.getByRole('rowheader', {name: role, exact: true})});
    }

    /**
     * "Skip ORCID verification" → the next step (Rule 7). Pressed once the
     * page has announced "Loaded": until its invitation request is answered
     * the step's buttons already show, and the answer then opens the first
     * step again (`AcceptInvitationPageStore.js`, `onMounted`), undoing a
     * press made before it.
     */
    async skipOrcid() {
        await this.settled();
        await this.skipOrcidButton.click();
    }

    /** A pill of the steps rail ("Verify ORCID iD", "Create OPS account", ...). */
    stepPill(name) {
        return this.stepsList.getByRole('listitem').filter({hasText: name});
    }

    /**
     * "Create OPS account": type a username and a password, tick the privacy
     * consent and press "Save and continue", without waiting for the step to
     * change (it stays when one of them is refused).
     */
    async submitAccount({username, password}) {
        await expect(this.createAccountHeading).toBeVisible();
        await this.usernameInput.fill(username);
        await this.passwordInput.fill(password);
        await this.privacyCheckbox.check();
        await this.saveAndContinueButton.click();
    }

    /** The option the Country select shows as chosen (its label, e.g. "Canada"). */
    selectedCountry() {
        return this.countrySelect.locator('option:checked');
    }

    /** "Enter details": choose a Country and press "Save and continue" (names left as they are). */
    async chooseCountryAndContinue(country) {
        await expect(this.enterDetailsHeading).toBeVisible();
        await this.countrySelect.selectOption({label: country});
        await this.saveAndContinueButton.click();
    }

    /** Final accept; resolves once the new-role dialog is up. */
    async acceptAndAwaitConfirmation() {
        await this.acceptButton.click();
        await expect(this.acceptedDialog).toBeVisible();
        await expect(
            this.acceptedDialog.getByRole('button', {name: 'View All Submissions'})
        ).toBeVisible();
    }
};

/** The generic invitation-link landing for spent links (Rule 4). */
exports.InvitationUnavailablePage = class InvitationUnavailablePage extends BasePage {
    constructor(page) {
        super(page);
        this.heading = page.getByRole('heading', {name: 'Invitation Unavailable'});
        this.description = page.getByText('This invitation is no longer available');
        this.loginButton = page.getByRole('link', {name: 'Login', exact: true});
        this.registerButton = page.getByRole('link', {name: 'Register', exact: true});
    }

    async expectShown() {
        await expect(this.heading).toBeVisible();
        await expect(this.description).toBeVisible();
        await expect(this.loginButton).toBeVisible();
        await expect(this.registerButton).toBeVisible();
    }
};

/** The emailed decline-link confirmation page (Rule 10). */
exports.DeclineInvitationPage = class DeclineInvitationPage extends BasePage {
    constructor(page) {
        super(page);
        this.heading = page.getByRole('heading', {name: 'Decline Invitation'});
        this.description = page.getByText('Are you sure you want to decline this invitation?');
        this.confirmButton = page.getByRole('button', {name: 'Confirm Decline Invitation'});
    }
};

/** The public pages that list the masthead's members (Rules 13, 13d). */
exports.MastheadPages = class MastheadPages extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    /** "Editorial Masthead" (`about/editorialMasthead`). */
    async gotoMasthead() {
        await this.page.goto(this.contextUrl(this.contextPath, '/about/editorialMasthead'));
        await expect(this.page.getByRole('heading', {name: 'Editorial Masthead', level: 1})).toBeVisible();
    }

    /** "Editorial History" (`about/editorialHistory`). */
    async gotoHistory() {
        await this.page.goto(this.contextUrl(this.contextPath, '/about/editorialHistory'));
        await expect(this.page.getByRole('heading', {name: 'Editorial History Page', level: 1})).toBeVisible();
    }

    /** The member's line in the list under a role's heading. */
    memberUnder(role, memberName) {
        return this.page
            .locator(`xpath=//h2[normalize-space()="${role}"]/following-sibling::*[1][self::ul]/li`)
            .filter({hasText: memberName});
    }

    /** The member's lines on the whole page, under whatever role. */
    memberLines(memberName) {
        return this.page.getByRole('main').getByRole('listitem').filter({hasText: memberName});
    }
};
