/**
 * @file playwright/pages/UserInvitationPages.js
 *
 * OMP page objects for the user-invitations feature (spec:
 * lines/stable-3_5_0/docs/specs/U06-user-invitations.md, RUNBOOK step 8).
 *
 * Four surfaces:
 * - UsersAccessPage — Settings → Users & Roles (Users tab): the Invitations
 *   table, "Invite to a role", and the Current Users list.
 * - SendInvitationWizard — the send wizard (create / edit / editUser modes).
 * - AcceptInvitationWizard — the recipient-side accept wizard.
 * - MastheadPages — the public "Editorial Masthead" and "Editorial History",
 *   read for one member's line under a role.
 *
 * OMP vocabulary throughout: press, Press Masthead, "Accept And Continue to
 * OMP", "Create OMP account".
 */
const {expect} = require('../support/fixtures.js');

const today = () => new Date().toISOString().slice(0, 10);

/** Text that is exactly `text`, the template's padding aside. */
const exactly = (text) => new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);

/**
 * A value shown under its level-4 heading, not in a box ("Homepage URL",
 * "Country of affiliation"): the read-only lines of both wizards.
 */
const shownUnder = (page, heading) =>
    page.locator(`xpath=//h4[normalize-space()="${heading}"]/following-sibling::*[1]//p`);

/** What "Remove Role" asks on a member's last role (Rule 13). */
const LAST_ROLE_QUESTION =
    'Are you sure you want to remove this role? The user will lose access and permissions associated with it. ' +
    'As this is their only role, they will be assigned the default Reader role instead.';

class UsersAccessPage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath scratch press urlPath
     */
    constructor(page, contextPath) {
        this.page = page;
        this.contextPath = contextPath;
        this.inviteButton = page.getByRole('button', {name: 'Invite to a role'});
        this.invitationsTable = page.getByRole('table', {name: /Invitations \(\d+\)/});
        this.usersTable = page.getByRole('table', {name: /Current Users \(\d+\)/});
    }

    /**
     * Open the screen; with a `locale` the address names it
     * (`/{context}/{locale}/management/settings/access`), the page's
     * buttons are translated (or raw keys, U03 screen-notes) and the search
     * box is the landmark instead. Opening it in another language flips the
     * session's language for every later screen.
     */
    async goto({locale = null} = {}) {
        const localePart = locale ? `/${locale}` : '';
        await this.page.goto(`/index.php/${this.contextPath}${localePart}/management/settings/access`);
        if (locale) {
            await expect(this.page.getByRole('searchbox').first()).toBeVisible({timeout: 30_000});
        } else {
            await expect(this.inviteButton).toBeVisible();
        }
    }

    /** Users & Roles is open again after the send wizard was left (Rule 15). */
    async expectOpen() {
        await expect(this.page).toHaveURL(/\/management\/settings\/access/);
        await expect(this.inviteButton).toBeVisible();
    }

    /** "Invite to a role": the wizard's "Search User" step, ready. */
    async openWizard() {
        await this.inviteButton.click();
        await expect(this.page.getByLabel(/Search for a user by email address/)).toBeVisible();
    }

    /**
     * The send wizard's own address, the one "Invite to a role" opens
     * (Actors row 2), as a visitor types it.
     */
    inviteWizardPath() {
        return `/index.php/${this.contextPath}/invitation/create/userRoleAssignment`;
    }

    /** The invitations-table heading carries the live row count. */
    async expectInvitationCount(n) {
        await expect(
            this.page.getByText(`Invitations (${n})`, {exact: true}),
        ).toBeVisible();
    }

    /** An invitations-table row identified by unique text (recipient email). */
    invitationRow(text) {
        return this.invitationsTable.getByRole('row').filter({hasText: text});
    }

    /** Open the row's ellipsis menu and pick an action (menu portals to the page root). */
    async invitationRowAction(rowText, actionLabel) {
        await this.invitationRow(rowText)
            .getByRole('button', {name: /^Options$|management options/i})
            .click();
        await this.page.getByRole('menuitem', {name: actionLabel}).click();
    }

    /**
     * Filter the Current Users list and wait for the list's own response to
     * the full phrase — presence AND absence assertions after this call are
     * bounded by the filter's response (PRINCIPLES M4).
     */
    async searchUsers(phrase) {
        const box = this.page.getByRole('searchbox').first();
        await box.click();
        await box.fill(''); // a second search on the same page starts from an empty box
        await box.pressSequentially(phrase);
        const settled = this.page.waitForResponse(
            (r) =>
                r.url().includes('/users') &&
                decodeURIComponent(r.url()).includes(`searchPhrase=${phrase}`),
        );
        await box.press('Enter'); // the Search component submits on Enter only
        await settled;
    }

    /** The status an invitations row reads on the day of sending ("Invited {date}", Rule 11). */
    invitedOn(date = today()) {
        return `Invited ${date}`;
    }

    /**
     * Filter the users list to one member and open their row's "Edit": the
     * wizard in editUser mode, landed on its details step.
     */
    async openUserEdit(rowText) {
        await this.searchUsers(rowText);
        await this.userRowAction(rowText, 'Edit');
        await expect(this.page.getByRole('heading', {name: /Enter details/})).toBeVisible({timeout: 30_000});
    }

    /** A Current Users row identified by unique text (seeded given name = tag). */
    userRow(text) {
        return this.usersTable.getByRole('row').filter({hasText: text});
    }

    /**
     * Open the user row's ellipsis menu and pick an action. The dropdown's
     * accessible name is "Options" since pkp/ui-library#1065
     * (pkp/pkp-lib#13527; before it the raw ##userAccess.management.options##
     * token, U53 A5, retired), so match either, without asserting either.
     */
    async userRowAction(rowText, actionLabel) {
        await this.userRow(rowText)
            .getByRole('button', {name: /^Options$|management[. ]options|^More Actions$/i})
            .click();
        await this.page.getByRole('menuitem', {name: actionLabel}).click();
    }
}

class SendInvitationWizard {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
        // Footer buttons live in the ButtonRow; the Steps rail renders same-named
        // step pills as buttons, so scope every wizard-nav click to the row.
        this.footer = page.locator('.buttonRow');
        this.searchField = page.getByLabel(/Search for a user by email address/);
        this.addRoleButton = page.getByRole('button', {name: 'Add Another Role'});
        this.sentDialog = page
            .locator('[data-cy="dialog"]')
            .filter({hasText: 'Invitation Sent'});
        this.subjectField = page.getByLabel('Subject');
        /** The compose step's body: a TinyMCE editor, its text inside the iframe. */
        this.composeBody = page.frameLocator('iframe').first().locator('body');
        /** Rule 13's masthead confirmation (editUser mode). */
        this.mastheadDialog = page
            .locator('[data-cy="dialog"]')
            .filter({hasText: 'Confirm masthead visibility change'});
        /** Rule 13's Remove Role dialog: the confirmation on a removable row, the refusal on a last role. */
        this.removeRoleDialog = page
            .locator('[data-cy="dialog"]')
            .filter({has: page.getByRole('heading', {name: 'Remove Role'})});
        /** The confirmation's confirm button (absent on the last-role refusal). */
        this.removeRoleConfirmButton = this.removeRoleDialog.getByRole('button', {name: 'Remove Role', exact: true});
        /** The last-role refusal's single button. */
        this.removeRoleCloseButton = this.removeRoleDialog.getByRole('button', {name: 'Close', exact: true});
        /** The app's generic "Error" window (a failed request's raw message). */
        this.errorDialog = page
            .locator('[data-cy="dialog"]')
            .filter({has: page.getByRole('heading', {name: 'Error', exact: true})});
        /** The step headings ("STEP n - …"). */
        this.searchHeading = page.getByRole('heading', {name: /^STEP \d+ - Search User/});
        this.detailsHeading = page.getByRole('heading', {name: /^STEP \d+ - Enter details/});
        /** "Search User" pressed with an empty box (Fields). */
        this.searchEmptyError = page.getByText('Provide at least one search criteria.', {exact: true});
        /** The search's miss, under the step's heading (Fields). */
        this.missMessage = page.getByText('The user does not have a role in this press');
        /** The footer "Cancel"'s question from "Enter details" on (Rule 15). */
        this.cancelDialog = page
            .locator('[data-cy="dialog"]')
            .filter({hasText: 'Are you sure you want to cancel this invitation?'});
        this.cancelInviteButton = this.cancelDialog.getByRole('button', {name: 'Cancel Invite', exact: true});
        this.goBackButton = this.cancelDialog.getByRole('button', {name: 'Go Back', exact: true});
        /** The roles table's masthead column (gone when the masthead is not based on enrollments). */
        this.mastheadColumn = page.getByRole('columnheader', {name: 'Press Masthead', exact: true});
        /** A member's Edit page: "View more details" under the Affiliation (Fields). */
        this.moreDetailsButton = page.getByRole('button', {name: 'View more details', exact: true});
        /** The compose step's "Email Templates": its search box and its list. */
        this.findTemplateField = page.getByRole('searchbox', {name: 'Find Template'});
        this.templateButtons = page.getByRole('list', {name: 'Search Results'}).getByRole('button');
        /** "Enter details"'s Email field (a new invitee; read-only text for a member). */
        this.emailField = page.getByRole('textbox', {name: /^Email/});
        /** Rule 14's warning heading and the instruction under it. */
        this.disabledWarning = page.getByRole('heading', {name: 'The user is currently disabled.'});
        this.disabledInstructions = page.getByText(
            'You cannot assign them a role while they are disabled. Please enable the user first to invite them to a role.',
        );
        /** The read-only details block's first heading ("Email address", or "Email" where a fresh install resolves the twice-defined key `user.email` from user.po). */
        this.detailsEmailHeading = page.getByRole('heading', {name: /^Email( address)?$/});
        this.saveAndContinueButton = this.footerButton('Save And Continue');
        /** "Search User" pressed with the box empty (Fields). */
        this.emptySearchError = page.getByText('Provide at least one search criteria.');
        /** What "Enter details" says of a phrase the search did not match to a user of this press (Fields). */
        this.notFoundMessage = page.getByText('The user does not have a role in this press');
        /** The inline error under "Enter details"'s Email address box. */
        this.emailError = page
            .locator('.pkpFormField')
            .filter({has: this.emailField})
            .locator('.pkpFieldError__message');
        /** Rule 15's question behind the footer's "Cancel", from "Enter details" on. */
        this.cancelInviteDialog = page.getByRole('dialog', {name: 'Cancel Invitation'});
    }

    /** The current step's heading ("STEP n - <name>"). */
    stepHeading(name) {
        return this.page.getByRole('heading', {name: new RegExp(`STEP \\d+ - ${name}`)});
    }

    /**
     * Collect every user search the page sends from now on
     * (`users?searchPhrase=…`). Returns the live array of their URLs.
     */
    trackSearchRequests() {
        const urls = [];
        this.page.on('request', (r) => {
            if (/[?&]searchPhrase=/.test(r.url())) urls.push(r.url());
        });
        return urls;
    }

    /**
     * Press the footer's "Cancel" on a member's Edit page and refuse the
     * browser's own question (Rule 15). Returns what the browser asked, as
     * `<type>: <message>` lines. The press returns once the question is
     * answered, a `confirm()` holding the page until then.
     */
    async cancelAndRefuse() {
        const asked = [];
        const refuse = async (d) => {
            asked.push(`${d.type()}: ${d.message()}`);
            await d.dismiss();
        };
        this.page.on('dialog', refuse);
        await this.footerButton('Cancel').click();
        this.page.off('dialog', refuse);
        return asked;
    }

    /**
     * The rows of the roles the member holds or held (no role select in
     * them), a reviewer role's row with its fixed masthead text included,
     * which `currentRoleRow()` leaves out. With a name, that role's row.
     */
    heldRoleRows(roleName = null) {
        const rows = this.rolesTable
            .locator('tbody tr')
            .filter({hasNot: this.page.locator('select[name="userGroupId"]')});
        return roleName === null ? rows : rows.filter({hasText: roleName});
    }

    /**
     * "Remove Role" on a held role's row, confirmed with "Remove Role"; the
     * question is asserted, the removal's answer and the modal store's close
     * window waited out.
     */
    async removeHeldRole(roleName) {
        await this.heldRoleRows(roleName).getByRole('button', {name: 'Remove Role'}).click();
        await expect(this.removeRoleDialog).toContainText(
            'Are you sure you want to remove this role? The user will lose access and permissions associated with it.',
        );
        const answered = this.page.waitForResponse((r) => /\/users\/\d+\/endRole\//.test(r.url()));
        await this.removeRoleConfirmButton.click();
        expect((await answered).ok()).toBe(true);
        await expect(this.removeRoleDialog).toBeHidden();
        await this.pastModalCloseWindow();
    }

    /** A held role's row once ended: End Date today, "User Removed From Role" in place of its button (Rule 13). */
    async expectRoleEnded(roleName) {
        const row = this.heldRoleRows(roleName);
        await expect(row).toHaveCount(1);
        await expect(row).toContainText('User Removed From Role');
        await expect(row.getByRole('button', {name: 'Remove Role'})).toHaveCount(0);
        await expect(this.endDateCell(row)).toHaveText(today());
    }

    /**
     * A form-language button above the name fields on "Enter details"
     * ("French", "English"): it shows or hides that language's name boxes.
     */
    localeButton(language) {
        return this.page.locator('.pkpFormLocales').getByRole('button', {name: language, exact: true});
    }

    /** A read-only line of a member's details by its heading ("Homepage URL"). */
    detailLine(heading) {
        return shownUnder(this.page, heading);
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

    /** Press the footer's "Cancel" and wait for the "Cancel Invitation" question (Rule 15). */
    async openCancelDialog() {
        await this.footerButton('Cancel').click();
        await expect(this.cancelDialog).toBeVisible();
    }

    /** "Go Back": the question closes, the step stays. */
    async goBack() {
        await this.goBackButton.click();
        await expect(this.cancelDialog).toBeHidden();
        await this.pastModalCloseWindow();
    }

    /**
     * A name box on "Enter details" by its exact label: "Given Name" is the
     * press's primary language, "Given Name in French" another form language.
     * By the accessible name: the label element also holds a hidden language
     * tag ("French Given Name in French"), so an exact getByLabel misses it.
     */
    nameField(label) {
        return this.page.getByRole('textbox', {name: label, exact: true});
    }

    /** The "Invitation Sent" dialog's sentence for the searched address (Rule 15). */
    sentMessage(email) {
        return `${email} has been invited to a new role in OMP. The invitation is listed under Invitations on the Users & Roles page while it awaits their answer.`;
    }

    /** Wait out the modal store's close window (patterns.md pitfall 4) before reopening a dialog. */
    async pastModalCloseWindow() {
        await this.page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500)));
    }

    /**
     * Collect every masthead request the page sends from now on
     * (`users/{id}/masthead/{userUserGroupId}`, a PUT tunnelled as POST).
     * Returns the live array of their URLs.
     */
    trackMastheadRequests() {
        const urls = [];
        this.page.on('request', (r) => {
            if (/\/users\/\d+\/masthead\//.test(r.url())) urls.push(r.url());
        });
        return urls;
    }

    /** True once `first` sits before `second` in the document (both present). */
    async precedes(first, second) {
        const a = await first.first().elementHandle();
        const b = await second.first().elementHandle();
        if (!a || !b) return false;
        return a.evaluate((x, y) => !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING), b);
    }

    footerButton(name) {
        return this.footer.getByRole('button', {name, exact: true});
    }

    /**
     * The compose step, its template loaded: the subject holds a value and
     * the mask is gone (with English screens; in French both boxes arrive
     * empty, Side effects).
     */
    async composeReady() {
        await expect(this.subjectField).toBeVisible();
        await expect(this.subjectField).not.toHaveValue('');
        await expect(this.page.locator('.composer__loadingTemplateMask')).toHaveCount(0);
    }

    /**
     * The compose step's body as the screen shows it (placeholders such as
     * `{$RECIPIENTNAME}` unsubstituted), after the template has loaded.
     */
    async composeBodyText() {
        await this.composeReady();
        await expect(this.composeBody).toContainText('Accept Invitation');
        return this.composeBody.innerText();
    }

    /** A template of the compose step's list by its name (the button goes on with the body's first words). */
    templateButton(name) {
        return this.templateButtons.filter({hasText: name});
    }

    /**
     * A role the person holds or held, in the roles table (Rules 13, 13a):
     * the row whose first cell reads the role and that has no role select. A
     * role removed and taken again has two such rows (Rule 13d): narrow them
     * with `endedRow` or `activeRow`.
     */
    currentRoleRow(roleName) {
        return this.page
            .getByRole('row')
            .filter({has: this.page.getByRole('cell', {name: roleName, exact: true})})
            .filter({hasNot: this.page.locator('select[name="userGroupId"]')});
    }

    /** The row of a role that has ended ("User Removed From Role"). */
    endedRow(roleName) {
        return this.currentRoleRow(roleName).filter({hasText: 'User Removed From Role'});
    }

    /** The row of a role still held (its "Remove Role" button is there). */
    activeRow(roleName) {
        return this.currentRoleRow(roleName).filter({has: this.page.getByRole('button', {name: 'Remove Role'})});
    }

    /** A held role's "Remove Role" button. */
    removeRoleButton(roleName) {
        return this.currentRoleRow(roleName).getByRole('button', {name: 'Remove Role'});
    }

    /** The masthead select of a held role's row, the row by its role or as a locator. */
    mastheadSelect(role) {
        return this._heldRow(role).locator('select[name="masthead"]');
    }

    _heldRow(role) {
        return typeof role === 'string' ? this.currentRoleRow(role) : role;
    }

    /**
     * Choose a value in a held role's masthead select (`'true'` appear,
     * `'false'` not) and wait for the confirmation to open.
     */
    async pickMasthead(role, value) {
        await this.mastheadSelect(role).selectOption(value);
        await expect(this.mastheadDialog).toBeVisible();
    }

    /**
     * Pick the other masthead value on a held role's row and return it,
     * leaving the confirmation dialog open ("Confirm" / "Cancel").
     */
    async pickOtherMasthead(role) {
        const other = (await this.mastheadSelect(role).inputValue()) === 'true' ? 'false' : 'true';
        await this.pickMasthead(role, other);
        return other;
    }

    /**
     * "Confirm" on the open masthead confirmation, waiting for the masthead
     * request's answer: accepted, the dialog closed, no "Error" window.
     */
    async confirmMasthead() {
        const answered = this.page.waitForResponse((r) => /\/users\/\d+\/masthead\//.test(r.url()));
        await this.mastheadDialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        expect((await answered).ok()).toBe(true);
        await expect(this.mastheadDialog).toBeHidden();
        await this.pastModalCloseWindow();
        await expect(this.errorDialog).toHaveCount(0);
    }

    /**
     * "Cancel" on the open masthead confirmation (Rule 13a): the dialog
     * closes; the modal store's close window is waited out.
     */
    async cancelMasthead() {
        await this.mastheadDialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(this.mastheadDialog).toBeHidden();
        await this.pastModalCloseWindow();
    }

    /** Press "Remove Role" on a held role's row; the dialog that opens is left open. */
    async pressRemoveRole(roleName) {
        await this.removeRoleButton(roleName).click();
        await expect(this.removeRoleDialog).toBeVisible();
    }

    /** The open confirmation is the one a last role gets: it goes on with the default Reader role (Rule 13). */
    async expectLastRoleQuestion() {
        await expect(this.removeRoleDialog).toContainText(LAST_ROLE_QUESTION);
        await expect(this.removeRoleDialog.getByRole('button')).toHaveText(['Remove Role', 'Cancel']);
    }

    /** "Remove Role" on the open confirmation: it closes, and the row reads as ended today (Rule 13). */
    async confirmRemoveRole(roleName) {
        await this.removeRoleConfirmButton.click();
        await expect(this.removeRoleDialog).toBeHidden();
        await this.pastModalCloseWindow();
        await this.expectRemoved(roleName);
    }

    /** A removed role's row: still there, End Date today, "User Removed From Role" for its button. */
    async expectRemoved(roleName) {
        const row = this.currentRoleRow(roleName);
        await expect(row).toHaveCount(1);
        await expect(row).toContainText('User Removed From Role');
        await expect(this.endDateCell(row)).toHaveText(today());
        await expect(this.removeRoleButton(roleName)).toHaveCount(0);
    }

    /** A roles-table row's START DATE and END DATE cells (role, start, end, masthead). */
    startDateCell(row) {
        return row.locator('td, th').nth(1);
    }

    endDateCell(row) {
        return row.locator('td, th').nth(2);
    }

    /** Inline field errors inside one new-role row (`.pkpFieldError__message`). */
    rowFieldErrors(row) {
        return row.locator('.pkpFieldError__message');
    }

    /** A new-role row's role select, masthead select and start date box. */
    rowRoleSelect(row) {
        return row.locator('select[name="userGroupId"]');
    }

    /** An option of a new-role row's role select by its exact text. */
    rowRoleOption(row, role) {
        return this.rowRoleSelect(row).locator('option').filter({hasText: exactly(role)});
    }

    rowMastheadSelect(row) {
        return row.locator('select[name="masthead"]');
    }

    /** Fill one new-role row already on screen. masthead: null for a reviewer role (fixed text). */
    async fillRow(row, {role, startDate = today(), masthead = 'Appear on the masthead'}) {
        await this.rowRoleSelect(row).selectOption({label: role});
        await row.locator('input[name="dateStart"]').fill(startDate);
        if (masthead !== null) {
            await this.rowMastheadSelect(row).selectOption({label: masthead});
        }
    }

    /** Press "View All Users" in the "Invitation Sent" dialog and wait for Users & Roles. */
    async viewAllUsers() {
        await this.sentDialog.getByRole('button', {name: 'View All Users'}).click();
        await this.page.waitForURL(/\/management\/settings\/access/, {waitUntil: 'commit'});
    }

    /** Step 1 — enter a search term and advance ("Search User" is the step's own next button). */
    async searchFor(term) {
        await this.searchField.fill(term);
        await this.footerButton('Search User').click();
    }

    /**
     * The search step whatever the screens' language: the box by its name,
     * the step's own button as the last of the footer; returns once "Enter
     * details" shows its role row.
     */
    async searchInAnyLanguage(term) {
        await this.page.locator('input[name="search"]').fill(term);
        await this.footer.getByRole('button').last().click();
        await expect(this.newRoleRows()).toHaveCount(1);
    }

    /**
     * A new-role row's controls, located by their stable name= attributes:
     * the roles table re-uses form-control ids across rows, so label-based
     * lookups mis-target on every row after the first.
     */
    newRoleRows() {
        return this.page
            .getByRole('row')
            .filter({has: this.page.locator('select[name="userGroupId"]')});
    }

    /**
     * Add one new-role row and fill it. Pass masthead: null for reviewer
     * roles — their masthead is fixed text, not a select.
     */
    async addRole({role, startDate = today(), masthead = 'Appear on the masthead'}) {
        const rows = this.newRoleRows();
        // The details step may pre-render one empty role row (create mode);
        // reuse it. Only press "Add Another Role" when every row is taken, and
        // wait for the appended row before filling — filling races otherwise.
        const before = await rows.count();
        const lastIsEmpty =
            before > 0 &&
            (await rows.last().locator('select[name="userGroupId"]').inputValue()) === '';
        if (!lastIsEmpty) {
            await this.addEmptyRow();
        }
        await this.fillRow(rows.last(), {role, startDate, masthead});
    }

    /** "Add Another Role": one more row, returned once it is there. */
    async addEmptyRow() {
        const rows = this.newRoleRows();
        const before = await rows.count();
        await this.addRoleButton.click();
        await expect(rows).toHaveCount(before + 1);
        return rows.nth(before);
    }

    async saveAndContinue() {
        await this.footerButton('Save And Continue').click();
    }

    /** Compose step: wait out the template load, set a unique subject, send. */
    async composeAndSend(subject) {
        await this.composeReady();
        await this.subjectField.fill(subject);
        await this.footerButton('Invite user to the role').click();
        await expect(this.sentDialog).toBeVisible();
        await expect(
            this.sentDialog.getByRole('button', {name: 'View All Users'}),
        ).toBeVisible();
    }
}

class AcceptInvitationWizard {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
        this.footer = page.locator('.buttonRow');
        this.usernameField = page.getByLabel('Username');
        this.passwordField = page.getByLabel('Password');
        this.privacyCheckbox = page.getByRole('checkbox');
        this.acceptButton = this.footer.getByRole('button', {
            name: 'Accept And Continue to OMP',
        });
        this.acceptedDialog = page
            .locator('[data-cy="dialog"]')
            .filter({hasText: "You've been assigned a new role in OMP"});
        /** The wizard's step rail (its accessible name is a raw locale key, A7). */
        this.stepsList = page.getByRole('list').filter({hasText: 'Review & create account'}).last();
        /** The ORCID step's two buttons (Rule 7). */
        this.verifyOrcidButton = page.getByRole('button', {name: 'Verify ORCID iD', exact: true});
        this.skipOrcidButton = page.getByRole('button', {name: 'Skip ORCID verification'});
        /** The consent label's link (Settings: Privacy Statement). */
        this.privacyStatementLink = page.getByRole('link', {name: 'Privacy Statement'});
        /** The Password field's helper text stating the site minimum. */
        this.passwordDescription = page.getByText(/It should be at least \d+ characters long/);
        /** Every inline error the open step shows. */
        this.fieldErrors = page.locator('.pkpFieldError__message').filter({visible: true});
        /** The inline error under Username and under Password (Fields). */
        this.usernameError = page
            .locator('.pkpFormField')
            .filter({has: page.getByLabel('Username')})
            .locator('.pkpFieldError__message');
        this.passwordError = page
            .locator('.pkpFormField')
            .filter({has: page.getByLabel('Password')})
            .locator('.pkpFieldError__message');
        /** Rule 6's refusal while somebody else is signed in, and its one button. */
        this.refusalDialog = page
            .getByRole('dialog')
            .filter({hasText: "Invitation not accepted. You're logged in as a different user."});
        this.logoutButton = this.refusalDialog.getByRole('button', {name: 'Logout'});
        /** Rule 17's question behind the footer's "Cancel". */
        this.cancelDialog = page.getByRole('dialog').filter({hasText: 'Cancel Role Invitation Process?'});
        this.cancelProcessButton = this.cancelDialog.getByRole('button', {name: 'Cancel Invitation Process', exact: true});
        this.goBackButton = this.cancelDialog.getByRole('button', {name: 'Go Back', exact: true});
        /** The wizard's own "Back" beside the forward button (Rule 17a), not the browser's. */
        this.backButton = this.footer.getByRole('button', {name: 'Back', exact: true});
        /** "Enter details": the Country of affiliation select. */
        this.countrySelect = page.getByLabel('Country of affiliation');
        /** "Enter details": the first Given Name box (the press's primary language). */
        this.givenNameField = page.getByLabel(/Given Name/).first();
        this.familyNameField = page.getByLabel(/Family Name/).first();
        /** The review step's "Edit" beside "User Details". */
        this.editButton = page.getByRole('button', {name: 'Edit', exact: true});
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

    /** A form-language button above the name fields on "Enter details" ("English"). */
    localeButton(language) {
        return this.page.locator('.pkpFormLocales').getByRole('button', {name: language, exact: true});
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
    reviewRoleRow(roleName) {
        return this.page
            .getByRole('table', {name: 'Roles'})
            .getByRole('row')
            .filter({has: this.page.getByRole('rowheader', {name: roleName, exact: true})});
    }

    /** The option the Country of affiliation select currently shows. */
    selectedCountry() {
        return this.countrySelect.locator('option:checked');
    }

    /** "Enter details": choose a Country and press "Save and continue", typing nothing else. */
    async chooseCountryAndContinue(country = 'Canada') {
        await this.countrySelect.selectOption({label: country});
        await this.footerButton('Save and continue').click();
    }

    /**
     * A review step's text shown under its "User Details" heading: a
     * paragraph reading `text` whose nearest preceding level-3 heading is
     * "User Details" (the next one is "Roles").
     */
    underUserDetails(text) {
        return this.page.locator(
            `xpath=//p[normalize-space()="${text}"][preceding::h3[1][normalize-space()="User Details"]]`,
        );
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

    /** Press the footer's "Cancel" and wait for "Cancel Role Invitation Process?" (Rule 17). */
    async openCancelDialog() {
        await this.footerButton('Cancel').click();
        await expect(this.cancelDialog).toBeVisible();
    }

    /** "Go Back": the question closes; the modal store's close window is waited out before any reopening. */
    async goBack() {
        await this.goBackButton.click();
        await expect(this.cancelDialog).toBeHidden();
        await this.page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500)));
    }

    /** "Cancel Invitation Process", waiting for the browser to leave the accept page. */
    async cancelProcess() {
        const left = this.page.waitForURL((url) => !/\/invitation\//.test(url.pathname), {waitUntil: 'commit', timeout: 30_000});
        await this.cancelProcessButton.click();
        await left;
    }

    /** The closing dialog's "View All Submissions" (Rule 8), waiting for the browser to leave the accept page. */
    async viewAllSubmissions() {
        const left = this.page.waitForURL((url) => !/\/invitation\//.test(url.pathname), {waitUntil: 'commit', timeout: 30_000});
        await this.acceptedDialog.getByRole('button', {name: 'View All Submissions'}).click();
        await left;
    }

    footerButton(name) {
        return this.footer.getByRole('button', {name, exact: true});
    }

    /** The current step's heading ("STEP n - <name>"). */
    stepHeading(name) {
        return this.page.getByRole('heading', {name: new RegExp(`STEP \\d+ - ${name}`)});
    }

    /**
     * Type a username and a password on "Create OMP account", tick the
     * privacy consent and press "Save and continue", without waiting for the
     * step to change (it stays when the step refuses one of them).
     */
    async submitAccount({username, password}) {
        await this.usernameField.fill(username);
        await this.passwordField.fill(password);
        if (!(await this.privacyCheckbox.isChecked())) {
            await this.privacyCheckbox.check();
        }
        await this.footerButton('Save and continue').click();
    }

    /** Final step: accept and expect the closing dialog. */
    async accept() {
        await this.acceptButton.click();
        await expect(this.acceptedDialog).toBeVisible();
        await expect(
            this.acceptedDialog.getByRole('button', {name: 'View All Submissions'}),
        ).toBeVisible();
    }
}

class MastheadPages {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath scratch press urlPath
     */
    constructor(page, contextPath) {
        this.page = page;
        this.contextPath = contextPath;
        this.main = page.getByRole('main');
    }

    /** "Editorial Masthead" (`about/editorialMasthead`). */
    async gotoMasthead() {
        await this.page.goto(`/index.php/${this.contextPath}/about/editorialMasthead`);
        await expect(this.page.getByRole('heading', {name: 'Editorial Masthead', level: 1})).toBeVisible();
    }

    /** "Editorial History" (`about/editorialHistory`). */
    async gotoHistory() {
        await this.page.goto(`/index.php/${this.contextPath}/about/editorialHistory`);
        await expect(this.page.getByRole('heading', {name: 'Editorial History Page', level: 1})).toBeVisible();
    }

    /** The member's line in the list under a role's heading. */
    memberUnder(roleName, memberName) {
        return this.page
            .locator(`xpath=//h2[normalize-space()="${roleName}"]/following-sibling::*[1][self::ul]/li`)
            .filter({hasText: memberName});
    }

    /** The member's lines on the whole page, under whatever role. */
    memberLines(memberName) {
        return this.main.getByRole('listitem').filter({hasText: memberName});
    }
}

module.exports = {UsersAccessPage, SendInvitationWizard, AcceptInvitationWizard, MastheadPages, today};
