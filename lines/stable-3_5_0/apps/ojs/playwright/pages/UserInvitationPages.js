/**
 * @file playwright/pages/UserInvitationPages.js
 *
 * OJS-local Page Objects for the user-invitations feature (spec:
 * lines/stable-3_5_0/docs/specs/U06-user-invitations.md).
 *
 * Three surfaces:
 * - UsersRolesPage — Settings → Users & Roles (Users tab): the Invitations
 *   table (+ row menu) and the Current Users list (+ row menu).
 * - SendInvitationWizard — {journal}/invitation/create|edit/... and the
 *   editUser mode reached from a user row's Edit action.
 * - AcceptInvitationWizard — the emailed accept-link flow.
 *
 * Labels are the live locale strings (lib/pkp/locale/en/invitation.po,
 * locale/en/invitation.po) — required fields carry a screen-reader
 * "* Required" suffix in their accessible name, hence the ^-anchored regexes.
 * The role rows' fields are found by their `name` attribute: from the second
 * row on they have no accessible name (U06 register A8).
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');

/** Matches a text that is exactly `text`, padding aside. */
const whole = (text) => new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);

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
        this.pageHeading = page.getByRole('heading', {name: 'Users & Roles'});
        this.inviteButton = page.getByRole('button', {name: 'Invite to a role'});
        this.invitationsTable = page.getByRole('table', {name: /Invitations \(/});
        this.usersTable = page.getByRole('table', {name: /Current Users \(/});
    }

    async goto() {
        await this.page.goto(this.contextUrl(this.contextPath, '/management/settings/access'));
        await expect(this.pageHeading).toBeVisible();
    }

    /** "Invite to a role": the wizard opens on "Search User". */
    async openInvite() {
        await this.inviteButton.click();
        await expect(this.page.getByRole('heading', {name: /STEP 1 - Search User/})).toBeVisible();
    }

    /** Users & Roles is the page on screen (reached by a button, not by `goto()`). */
    async expectOpen() {
        await expect(this.page).toHaveURL(new RegExp(`/${this.contextPath}/management/settings/access(?:[?#]|$)`));
        await expect(this.pageHeading).toBeVisible();
    }

    /** The h3 label above the Invitations table, e.g. "Invitations (1)". */
    invitationsHeading(count) {
        return this.page.getByRole('heading', {name: `Invitations (${count})`});
    }

    /** Invitations-table row for a recipient email. */
    invitationRow(email) {
        return this.invitationsTable.getByRole('row').filter({hasText: email});
    }

    /** Current-Users row for a user email. */
    userRow(email) {
        return this.usersTable.getByRole('row').filter({hasText: email});
    }

    /**
     * The roles a user's row lists under "Roles", each with the date beside
     * it under "Start Date" (two cells whose lines run in step), compared as
     * a set: the row gives its roles in no promised order.
     *
     * @param {string} email
     * @param {Record<string, string>} expected role name → YYYY-MM-DD
     */
    async expectRoleDates(email, expected) {
        const row = this.userRow(email);
        await expect(row).toBeVisible();
        await expect
            .poll(() =>
                row.evaluate((tr) => {
                    const heads = [...tr.closest('table').querySelectorAll('thead th')].map((th) => th.textContent.trim());
                    const lines = (head) =>
                        [...tr.cells[heads.indexOf(head)].children].map((line) => line.textContent.trim()).filter(Boolean);
                    const dates = lines('Start Date');
                    return Object.fromEntries(lines('Roles').map((role, i) => [role, dates[i]]));
                })
            )
            .toEqual(expected);
    }

    /**
     * Open a row's actions menu and click one item. The menu's button is
     * named "Options" on a user, "Invitation management options" on an invitation.
     *
     * @param {import('@playwright/test').Locator} row
     * @param {string|RegExp} itemLabel
     */
    async rowAction(row, itemLabel) {
        await row.getByRole('button', {name: /^Options$|management options$/}).click();
        await this.page.getByRole('menuitem', {name: itemLabel}).click();
    }

    /**
     * "Edit" on a user's row, and the number its page's address ends in
     * (`management/settings/user/{number}`), the one the hand-built Login As
     * address takes (U01 Rule 14b).
     *
     * @param {import('@playwright/test').Locator} row
     * @returns {Promise<number>}
     */
    async editAddressNumber(row) {
        await this.rowAction(row, /^\s*Edit\s*$/);
        await this.page.waitForURL(/\/management\/settings\/user\/\d+$/, {waitUntil: 'commit', timeout: 30_000});
        return Number(new URL(this.page.url()).pathname.split('/').pop());
    }

    /**
     * Edit on a user's row in the Current Users list: the wizard in editUser
     * mode, on its "Enter details" step with no search step (Rule 13).
     *
     * @param {string} email
     */
    async editUser(email) {
        await this.rowAction(this.userRow(email), /^Edit$/);
        await expect(this.page.getByRole('heading', {name: /STEP 1 - Enter details/})).toBeVisible();
    }
};

exports.SendInvitationWizard = class SendInvitationWizard extends BasePage {
    constructor(page) {
        super(page);
        this.searchInput = page.getByLabel(/Search for a user by email address/);
        // "Search User" also names the step-1 pill; exact match hits the button.
        this.searchContinueButton = page.getByRole('button', {name: 'Search User', exact: true});
        this.saveAndContinueButton = page.getByRole('button', {name: 'Save And Continue'});
        this.addAnotherRoleButton = page.getByRole('button', {name: 'Add Another Role'});
        this.subjectInput = page.getByLabel(/^Subject/);
        this.sendButton = page.getByRole('button', {name: 'Invite user to the role'});
        this.sentDialog = page.getByRole('dialog').filter({hasText: 'Invitation Sent'});
        this.emailInput = page.getByLabel(/^Email/);
        // The compose step's Message box is a TinyMCE iframe; its body is the
        // text the step shows (and what the sent email's body is compared to).
        this.bodyEditor = page.frameLocator('iframe').locator('body');
        // The steps rail, found by its content: its list was named by the raw
        // ##invitation.wizard.completeSteps## token until pkp/pkp-lib#13497 gave it a name.
        this.stepsList = page.locator('main').getByRole('list').filter({hasText: 'Enter details'});
        // "Search User" pressed with an empty box (Fields).
        this.emptySearchError = page.getByText('Provide at least one search criteria.');
        // Rule 15: "Cancel" beside the forward button; from "Enter details"
        // on it asks this question.
        this.cancelButton = page.locator('main').getByRole('button', {name: 'Cancel', exact: true});
        this.cancelDialog = page.getByRole('dialog').filter({hasText: 'Are you sure you want to cancel this invitation?'});
        // "Email Templates" on the compose step (Fields): the box and the
        // templates listed under it.
        this.findTemplateInput = page.getByRole('searchbox', {name: 'Find Template'});
        this.templateResults = page.getByRole('list', {name: 'Search Results'}).getByRole('button');
        // A member's Edit page: the read-only lines' button (Fields).
        this.viewMoreButton = page.locator('main').getByRole('button', {name: 'View more details', exact: true});
        // Rule 13's immediate-action dialogs on an existing member's roles table.
        this.mastheadDialog = page.getByRole('dialog', {name: 'Confirm masthead visibility change'});
        this.removeRoleDialog = page.getByRole('dialog', {name: 'Remove Role'});
        // "Search User"'s two answers (Fields, Rule 13a).
        this.missNotice = page.getByText('The user does not have a role in this journal');
        this.existingNotice = page.getByText('The user already exists in the journal');
        // Rule 14: the disabled-user warning (a heading) and its instructions,
        // on the search path and on the users list's Edit path alike.
        this.disabledWarning = page.getByRole('heading', {name: 'The user is currently disabled.'});
        this.disabledInstructions = page.getByText(
            'You cannot assign them a role while they are disabled. Please enable the user first to invite them to a role.'
        );
        // Every new-role row's role select (none on a disabled user's step).
        this.newRoleSelects = page.locator('select[name="userGroupId"]');
        // The name boxes in the journal's primary language ("Given Name",
        // "Family Name"); a second form language's boxes are `nameInLanguage`.
        this.givenNameInput = page.getByLabel(/^Given Name/).first();
        this.familyNameInput = page.getByLabel(/^Family Name/).first();
        // Actors row 2: the page a typed wizard address answers a role that
        // does not open Users & Roles with.
        this.accessDenied = page.getByText('The current role does not have access to this operation.', {exact: true});
        // "Search User" pressed with the box empty (Fields).
        this.emptySearchError = page.getByText('Provide at least one search criteria.');
        // Rule 15: "Cancel" and "Back" beside the forward button, and the
        // question "Cancel" asks on the create wizard's "Enter details".
        this.cancelButton = page.locator('main').getByRole('button', {name: 'Cancel', exact: true});
        this.backButton = page.locator('main').getByRole('button', {name: 'Back', exact: true});
        this.cancelDialog = page.getByRole('dialog', {name: 'Cancel Invitation'});
        this.cancelInviteButton = this.cancelDialog.getByRole('button', {name: 'Cancel Invite', exact: true});
    }

    /**
     * The address "Invite to a role" opens (Actors row 2), for typing it.
     *
     * @param {string} contextPath
     */
    createAddress(contextPath) {
        return this.contextUrl(contextPath, '/invitation/create/userRoleAssignment');
    }

    /**
     * The button above the name fields named for a second form language
     * ("French", "English"; Fields).
     *
     * @param {string} language the language's name as the screen shows it
     */
    formLanguageButton(language) {
        return this.page.locator('main').getByRole('button', {name: language, exact: true});
    }

    /**
     * A name box in a second form language ("Given Name in French"). Its
     * label carries a hidden language prefix while the box is hidden, so
     * the name is matched unanchored.
     *
     * @param {'Given Name'|'Family Name'} field
     * @param {string} language
     */
    nameInLanguage(field, language) {
        return this.page.getByLabel(new RegExp(`${field} in ${language}`));
    }

    /**
     * The language button shown selected (its boxes open) or not (Fields).
     *
     * @param {string} language
     * @param {boolean} selected
     */
    async expectLanguageSelected(language, selected) {
        const marked = expect(this.formLanguageButton(language));
        await (selected ? marked : marked.not).toHaveClass(/pkpFormLocales__locale--isActive/);
    }

    /** A column of the roles table by its heading ("Journal Masthead"). */
    roleColumn(name) {
        return this.page.locator('main').getByRole('columnheader', {name, exact: true});
    }

    /** The value a member's read-only line shows under its label ("Phone"). */
    detailValue(label) {
        return this.page.locator('main').getByRole('heading', {name: label, exact: true, level: 4}).locator('xpath=following-sibling::*[1]');
    }

    /** A listed email template by its name, on the compose step. */
    template(name) {
        return this.templateResults.filter({hasText: name});
    }

    stepHeading(name) {
        return this.page.getByRole('heading', {name});
    }

    /** A pill of the steps rail ("Search User", "Enter details", …). */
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
        const options = (await this.newRoleSelects.last().locator('option').allInnerTexts())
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
     * A current-role row of an existing member's roles table (editUser mode),
     * by the role's name: the rows that carry a "Journal Masthead" select and
     * "Remove Role" (Rule 13). The new-role rows (a "Select a new role"
     * combobox, whose options also name roles) are excluded.
     *
     * @param {string} role the role's visible name ("Author")
     */
    currentRoleRow(role) {
        return this.page
            .getByRole('row')
            .filter({hasText: role})
            .filter({hasNot: this.page.locator('select[name="userGroupId"]')});
    }

    /** The Journal Masthead select of a current-role row (values "true"/"false"). */
    mastheadSelect(row) {
        return row.getByRole('combobox');
    }

    /** The "Remove Role" button of a current-role row. */
    removeRoleButton(row) {
        return row.getByRole('button', {name: 'Remove Role'});
    }

    /**
     * "Confirm" on the masthead confirmation of a held or a removed role's
     * row: the change answered by the server, the window gone, the select on
     * the new choice (Rules 13, 13a, 14).
     */
    async confirmMasthead(row, label) {
        await this.pickMasthead(row, label);
        const saved = this.page.waitForResponse((r) => r.url().includes('/masthead/'));
        await this.mastheadDialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        expect((await saved).status()).toBe(200);
        await expect(this.mastheadDialog).toBeHidden();
        await expect(this.mastheadSelect(row).locator('option:checked')).toHaveText(label);
    }

    /** "Remove Role" on a held role's row: its confirmation is open. */
    async openRemoveRole(row) {
        await this.removeRoleButton(row).click();
        await expect(this.removeRoleDialog).toBeVisible();
    }

    /** The open confirmation is the one a last role gets: it goes on with the default Reader role (Rule 13). */
    async expectLastRoleQuestion() {
        await expect(this.removeRoleDialog).toContainText(LAST_ROLE_QUESTION);
        await expect(this.removeRoleDialog.getByRole('button')).toHaveText(['Remove Role', 'Cancel']);
    }

    /** The ended one among a role's rows ("User Removed From Role"; Rule 13). */
    endedRow(rows) {
        return rows.filter({hasText: 'User Removed From Role'});
    }

    /** The held one among a role's rows (its "Remove Role" button is there). */
    heldRow(rows) {
        return rows.filter({has: this.page.getByRole('button', {name: 'Remove Role'})});
    }

    /** "Remove Role" in the open confirmation: answered by the server, the window gone. */
    async confirmRemoveRole() {
        const ended = this.page.waitForResponse((r) => r.url().includes('/endRole/'));
        await this.removeRoleDialog.getByRole('button', {name: 'Remove Role'}).click();
        expect((await ended).status()).toBe(200);
        await expect(this.removeRoleDialog).toBeHidden();
    }

    /**
     * A removed role's row (Rule 13): one row, still in the table, its End
     * Date the day given, "User Removed From Role" in place of its button.
     */
    async expectRoleEnded(row, role, day) {
        await expect(row).toHaveCount(1);
        const cells = row.getByRole('cell');
        await expect(cells.first()).toHaveText(whole(role));
        await expect(cells.nth(2)).toHaveText(whole(day));
        await expect(cells.last()).toHaveText(whole('User Removed From Role'));
        await expect(this.removeRoleButton(row)).toHaveCount(0);
    }

    /**
     * The roles table's body rows, held and new alike (the header row
     * carries column headers, no cells).
     */
    roleRows() {
        return this.page.locator('main').getByRole('row').filter({has: this.page.getByRole('cell')});
    }

    /**
     * A new-role row's masthead select. A Reviewer row has none, only a
     * fixed text, and no row has one while the masthead is not based on
     * enrollments.
     */
    newRoleMastheadSelect(row) {
        return row.locator('select[name="masthead"]');
    }

    /**
     * Type in "Find Template" (replacing what it holds). The box searches on
     * the keys' release, so the text is typed key by key.
     */
    async findTemplate(phrase) {
        await this.findTemplateInput.selectText();
        if (phrase) {
            await this.findTemplateInput.pressSequentially(phrase);
        } else {
            await this.findTemplateInput.press('Backspace');
        }
    }

    /**
     * Pick a held role's masthead value and wait for its confirmation
     * (Rule 13, 13a) without answering it.
     *
     * @param {import('@playwright/test').Locator} row a current-role row
     * @param {string} label "Appear on the masthead" / "Does not appear on the masthead"
     */
    async pickMasthead(row, label) {
        await this.mastheadSelect(row).selectOption({label});
        await expect(this.mastheadDialog).toBeVisible();
    }

    /**
     * `upper` sits above `lower` on the page, read once both are shown
     * (polled: the step may still be laying out).
     */
    async expectAbove(upper, lower) {
        await expect(upper).toBeVisible();
        await expect(lower).toBeVisible();
        await expect
            .poll(async () => {
                const [a, b] = [await upper.boundingBox(), await lower.boundingBox()];
                return Boolean(a && b && a.y + a.height <= b.y);
            })
            .toBe(true);
    }

    /** The new-role rows (each carrying a "Select a new role" select), in page order. */
    newRoleRows() {
        return this.page.getByRole('row').filter({has: this.page.locator('select[name="userGroupId"]')});
    }

    /** The newest new-role row. */
    newRoleRow() {
        return this.newRoleRows().last();
    }

    /** An option of a new-role row's role list, by the role's name. */
    roleOption(row, role) {
        return row.locator('select[name="userGroupId"] option').filter({hasText: whole(role)});
    }

    /** The inline "This field is required." errors inside a row. */
    requiredErrors(row) {
        return row.getByText('This field is required.');
    }

    /** "Cancel" on "Enter details" or the compose step: its question is open (Rule 15). */
    async openCancelDialog() {
        await this.cancelButton.click();
        await expect(this.cancelDialog).toBeVisible();
    }

    /** Step 1 — search, then land on "Enter details". */
    async searchAndContinue(email) {
        await expect(this.stepHeading(/Search User/)).toBeVisible();
        await this.searchInput.fill(email);
        await this.searchContinueButton.click();
        await expect(this.stepHeading(/Enter details/)).toBeVisible();
    }

    async fillGivenName(givenName) {
        await this.givenNameInput.fill(givenName);
    }

    /**
     * Fill the newest new-role row (the row that carries a "Select a new
     * role" select). Scoping to that row matters in editUser mode, where the
     * current-role rows also carry a Journal Masthead select whose change opens
     * a confirmation dialog (Rule 13).
     *
     * @param {{role: string, startDate: string, masthead?: string|null}} options
     *   role/masthead are the visible option labels; startDate is YYYY-MM-DD.
     *   `masthead: null` picks nothing there: a Reviewer row has no select,
     *   nor has any row while the masthead is not based on enrollments.
     */
    async fillRoleRow({role, startDate, masthead = 'Appear on the masthead'}) {
        const row = this.newRoleRow();
        await row.locator('select[name="userGroupId"]').selectOption({label: role});
        await row.locator('input[name="dateStart"]').fill(startDate);
        if (masthead !== null) {
            await this.newRoleMastheadSelect(row).selectOption({label: masthead});
        }
    }

    /** Details step → compose step (POST add + PUT populate happen here). */
    async saveAndContinue() {
        await this.saveAndContinueButton.click();
        await expect(this.subjectInput).toBeVisible();
        // The subject prefills from the stored template (or the edited
        // invitation's payload); waiting for it prevents a late prefill from
        // overwriting the subject this test is about to set.
        await expect(this.subjectInput).not.toHaveValue('');
    }

    async setSubject(subject) {
        await this.subjectInput.fill(subject);
    }

    /** Compose step → "Invitation Sent" dialog (PUT populate + PUT invite). */
    async send() {
        await this.sendButton.click();
        await expect(this.sentDialog).toBeVisible();
    }

    /**
     * The success dialog's only button, "View All Users": the browser
     * returns to Users & Roles (Rule 15).
     */
    async dismissSentDialog() {
        await this.sentDialog.getByRole('button', {name: 'View All Users'}).click();
        await expect(this.page).toHaveURL(/\/management\/settings\/access(?:[?#]|$)/);
        await expect(this.page.getByRole('heading', {name: 'Users & Roles'})).toBeVisible();
    }
};

exports.AcceptInvitationWizard = class AcceptInvitationWizard extends BasePage {
    constructor(page) {
        super(page);
        this.usernameInput = page.getByLabel(/^Username/);
        this.passwordInput = page.getByLabel(/^Password/);
        this.privacyCheckbox = page.getByRole('checkbox');
        // Every message shown under a field of the open step.
        this.fieldErrors = page.locator('main .pkpFieldError__message').filter({visible: true});
        this.saveAndContinueButton = page.getByRole('button', {name: 'Save and continue'});
        this.acceptButton = page.getByRole('button', {name: 'Accept And Continue to OJS'});
        this.acceptedDialog = page
            .getByRole('dialog')
            .filter({hasText: "You've been assigned a new role in OJS"});
        // The ORCID step (Rules 5, 7): shown only when ORCID is on for the
        // journal and the recipient has no verified iD.
        // Exact: the rail's current pill is also a button named "1 Verify ORCID iD".
        this.verifyOrcidButton = page.getByRole('button', {name: 'Verify ORCID iD', exact: true});
        this.skipOrcidButton = page.getByRole('button', {name: 'Skip ORCID verification'});
        // "Create OJS account" (Rules 5, 9; Fields "Accept wizard").
        this.passwordHint = page.getByText(/^It should be at least \d+ characters long/);
        this.privacyStatementLink = page.getByRole('link', {name: 'Privacy Statement'});
        // The steps rail, found by the review step every recipient gets.
        this.stepsList = page.locator('main').getByRole('list').filter({hasText: 'Review & create account'});
        // "Enter details" (new invitees): the name the manager entered arrives here.
        // Every step's inputs stay in the page while another step shows, so
        // these read their stored values from any step.
        this.givenNameInput = page.getByLabel(/^Given Name/).first();
        this.familyNameInput = page.getByLabel(/^Family Name/).first();
        this.countrySelect = page.getByLabel(/^Country of affiliation/);
        // The review step's button back to "Enter details" (Fields).
        this.editButton = page.getByRole('button', {name: 'Edit', exact: true});
        // Rule 6: the refusal shown while somebody else is signed in.
        this.refusal = page.getByRole('dialog').filter({hasText: 'Invitation not accepted'});
        this.logoutButton = this.refusal.getByRole('button', {name: 'Logout'});
        // Rule 17a: the wizard's own "Back", beside the forward button on
        // every step but the first.
        this.backButton = page.getByRole('button', {name: 'Back', exact: true});
        // "Review & create account" of an existing user: the "User Details"
        // section holding the "ORCID iD" line (Fields, accept wizard).
        this.userDetailsSection = page.getByRole('heading', {name: 'User Details', level: 3}).locator('xpath=../..');
        this.userDetailsOrcidHeading = this.userDetailsSection.getByRole('heading', {name: 'ORCID iD', level: 4});
        this.notVerifiedAdvice = page.getByText(/^Not verified\. You can verify your ORCID iD/);
        // Rule 17: "Cancel" beside the forward button, its question and answers.
        this.cancelButton = page.getByRole('button', {name: 'Cancel', exact: true});
        this.cancelDialog = page.getByRole('dialog').filter({hasText: 'Cancel Role Invitation Process?'});
        this.cancelProcessButton = this.cancelDialog.getByRole('button', {name: 'Cancel Invitation Process'});
        this.goBackButton = this.cancelDialog.getByRole('button', {name: 'Go Back'});
        // The closing dialog's way out (Rules 8, 9).
        this.viewAllSubmissionsButton = this.acceptedDialog.getByRole('button', {name: 'View All Submissions'});
    }

    /**
     * The invitation is in: the page has announced "Loaded". Until then the
     * first step already shows, and what is typed or pressed there is undone
     * when the answer comes (register A21; `AcceptInvitationPageStore.js`,
     * `onMounted`).
     */
    async expectLoaded() {
        await expect(this.page.getByText('Loaded', {exact: true})).toHaveCount(1, {timeout: 30_000});
    }

    /** Open an emailed accept link and wait for the invitation to load. */
    async open(link) {
        await this.page.goto(link);
        await this.expectLoaded();
    }

    /** Reload the wizard's page and wait for the invitation to load. */
    async reload() {
        await this.page.reload();
        await this.expectLoaded();
    }

    /** The button above the name fields named for a second form language (Fields). */
    formLanguageButton(language) {
        return this.page.locator('main').getByRole('button', {name: language, exact: true});
    }

    /** A name box in a second form language ("Given Name in English"). */
    nameInLanguage(field, language) {
        return this.page.getByLabel(new RegExp(`${field} in ${language}`));
    }

    /** The value the review step shows under a label ("Username", "Country of affiliation"). */
    reviewValue(label) {
        return this.page
            .getByRole('heading', {name: label, exact: true, level: 4})
            .filter({visible: true})
            .locator('xpath=following-sibling::*[1]');
    }

    /** An offered role's row in the review step's "Roles" table. */
    reviewRoleRow(role) {
        return this.page.getByRole('table', {name: 'Roles'}).getByRole('row').filter({hasText: role});
    }

    stepHeading(name) {
        return this.page.getByRole('heading', {name});
    }

    /** A pill of the steps rail ("Verify ORCID iD", "Create OJS account", …). */
    stepPill(name) {
        return this.stepsList.getByRole('listitem').filter({hasText: name});
    }

    async expectOnOrcidStep() {
        await expect(this.stepHeading(/Verify ORCID iD/)).toBeVisible();
    }

    async expectOnAccountStep() {
        await expect(this.stepHeading(/Create OJS account/)).toBeVisible();
    }

    /**
     * `upper` sits above `lower` on the page, read once both are shown
     * (polled: the step may still be laying out).
     */
    async expectAbove(upper, lower) {
        await expect(upper).toBeVisible();
        await expect(lower).toBeVisible();
        await expect
            .poll(async () => {
                const [a, b] = [await upper.boundingBox(), await lower.boundingBox()];
                return Boolean(a && b && a.y + a.height <= b.y);
            })
            .toBe(true);
    }

    /**
     * "Skip ORCID verification" → the next step (Rule 7), pressed once the
     * invitation has loaded (`expectLoaded`).
     */
    async skipOrcid() {
        await this.expectLoaded();
        await this.skipOrcidButton.click();
    }

    /**
     * Fill the account step and press "Save and continue" without expecting
     * the next step (for a refused password, whose inline error is read by
     * `fieldError`).
     */
    async submitAccount({username, password}) {
        await this.expectOnAccountStep();
        await this.usernameInput.fill(username);
        await this.passwordInput.fill(password);
        await this.privacyCheckbox.check();
        await this.saveAndContinueButton.click();
    }

    /** An inline field error by its text. */
    fieldError(text) {
        return this.page.getByText(text);
    }

    /** "Create OJS account" step (new invitees; ORCID is off in test contexts). */
    async createAccount({username, password}) {
        await expect(this.stepHeading(/Create OJS account/)).toBeVisible();
        await this.usernameInput.fill(username);
        await this.passwordInput.fill(password);
        await this.privacyCheckbox.check();
        await this.saveAndContinueButton.click();
    }

    async expectOnDetailsStep() {
        await expect(this.stepHeading(/Enter details/)).toBeVisible();
    }

    /** "Cancel" → the "Cancel Role Invitation Process?" question (Rule 17). */
    async openCancelDialog() {
        await this.cancelButton.click();
        await expect(this.cancelDialog).toBeVisible();
    }

    /** "Cancel" → "Cancel Invitation Process"; the caller reads the landing (Rule 17). */
    async cancelProcess() {
        await this.openCancelDialog();
        await this.cancelProcessButton.click();
    }

    /** "Enter details" step (new invitees); a `givenName` left out is not typed. */
    async fillDetails({givenName, country}) {
        await expect(this.stepHeading(/Enter details/)).toBeVisible();
        if (givenName !== undefined) {
            await this.givenNameInput.fill(givenName);
        }
        await this.countrySelect.selectOption(country);
        await this.saveAndContinueButton.click();
    }

    /** The wizard's own "Back" (not the browser's): one step back (Rule 17a). */
    async back() {
        await this.backButton.click();
    }

    /**
     * "Create OJS account" reached again with the username kept: retype the
     * password, tick the consent, "Save and continue" (Rules 17, 17a).
     */
    async resumeAccount(password) {
        await this.expectOnAccountStep();
        await this.passwordInput.fill(password);
        await this.privacyCheckbox.check();
        await this.saveAndContinueButton.click();
    }

    async expectOnReviewStep() {
        await expect(this.stepHeading(/Review & create account/)).toBeVisible();
    }

    /** Final button → "You've been assigned a new role" dialog. */
    async accept() {
        await this.acceptButton.click();
        await expect(this.acceptedDialog).toBeVisible();
    }
};
