// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U06-user-invitations.spec.js
 *
 * User invitations — OMP suite (spec:
 * lines/stable-3_5_0/docs/specs/U06-user-invitations.md). One test per
 * canonical scenario the spec runs on a press (1–8 and 10–16, all common, in
 * OMP vocabulary: press, Press Manager, Press Masthead, "Create OMP account",
 * "Accept And Continue to OMP"; the offered roles per fn-s); scenario 9 is
 * OPS-only.
 *
 * Not covered, by register ID (the spec's Coverage section is the record
 * of everything else left out): A2, A3, A4, A7, A8, A9, A11, A12, A13,
 * A14, A15, A17, A18, A19, A20, A21.
 *
 * All mutating state lives in per-test scratch presses seeded through the
 * scenario endpoints; `publicknowledge` and the seeded roster are untouched.
 * Mailpit assertions are scoped to unique throwaway recipients naming app +
 * test (rcpt<tag>@mail.test, tag = u6s<N>ompw<worker><rand>) plus the
 * subject marker typed on the compose step (Invitation<tag>, fn-s) or the
 * app's own subject.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    UsersAccessPage,
    SendInvitationWizard,
    AcceptInvitationWizard,
    MastheadPages,
    today,
} = require('../pages/UserInvitationPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {SiteAccessTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');

const APPEAR = 'Appear on the masthead';
const NOT_APPEAR = 'Does not appear on the masthead';
const MASTHEAD_SUBJECT = 'Your journal masthead visibility has been updated';
const REMOVAL_SUBJECT = 'You have been removed from a role';
/** Site Access Options: the press closed to registrations. */
const PRESS_REGISTERS =
    'The Press Manager will register all user accounts. Editors or Section Editors may register user accounts for reviewers.';
const REFUSED_PAGE = 'The current role does not have access to this operation.';

/** Scenario 10's seeded sandbox iD, verified on one account and not on the other (fn-s). */
const SANDBOX_ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

/** Parallel-safe unique tag: single alphanumeric token, ≤32 chars. */
function makeTag(testInfo, scenarioKey) {
    const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    return `${scenarioKey}ompw${testInfo.parallelIndex}${rand}`;
}

/** Scratch press + throwaway manager (+ optional extra users, + context keys such as `orcid`). */
async function seedPress(ompApi, tag, extraUsers = [], extraKeys = {}) {
    const manager = `mgr${tag}`;
    await ompApi.createContext({
        tag,
        ...extraKeys,
        users: [
            {username: manager, roles: ['manager'], givenName: `Mgr${tag}`},
            ...extraUsers,
        ],
    });
    return {path: tag, manager};
}

/** The name a scratch press is given by default. */
const pressName = (path) => `Scratch context ${path}`;

/** The day `days` from today, as the start-date box takes it. */
function dayFromToday(days) {
    return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Text on one line, for a read across the email's line breaks. */
const flat = (text) => text.replace(/\s+/g, ' ');

/**
 * "Invite to a role" from Users & Roles and "Search User" with an address no
 * account of the press has: the miss, and "Enter details" with the address
 * in its Email field.
 */
async function searchNewUser(mgrPage, {contextPath, email}) {
    const access = new UsersAccessPage(mgrPage, contextPath);
    const wizard = new SendInvitationWizard(mgrPage);
    await access.goto();
    await access.openWizard();
    await wizard.searchFor(email);
    await expect(wizard.missMessage).toBeVisible();
    await expect(wizard.emailField).toHaveValue(email);
    return {access, wizard};
}

/** The same with a member's exact address: the wizard confirms them and shows them read-only. */
async function searchMember(mgrPage, {contextPath, email}) {
    const access = new UsersAccessPage(mgrPage, contextPath);
    const wizard = new SendInvitationWizard(mgrPage);
    await access.goto();
    await access.openWizard();
    await wizard.searchFor(email);
    await expect(mgrPage.getByText('The user already exists in the press')).toBeVisible();
    // Existing users get a read-only summary, not editable personal fields.
    await expect(mgrPage.getByText(email).first()).toBeVisible();
    await expect(wizard.emailField).toHaveCount(0);
    return {access, wizard};
}

/**
 * Drive the send wizard for a NEW invitee from Users & Roles through the
 * "Invitation Sent" dialog; no `givenName` leaves both name boxes empty.
 */
async function sendNewUserInvitation(mgrPage, {contextPath, email, givenName = null, role, subject}) {
    const {access, wizard} = await searchNewUser(mgrPage, {contextPath, email});
    if (givenName) {
        await wizard.nameField('Given Name').fill(givenName);
    }
    await wizard.addRole({role});
    await wizard.saveAndContinue();
    await wizard.composeAndSend(subject);
    return {access};
}

/** Drive the send wizard for an EXISTING press member found by exact email. */
async function sendExistingUserInvitation(mgrPage, {contextPath, email, role, masthead, subject}) {
    const {access, wizard} = await searchMember(mgrPage, {contextPath, email});
    await wizard.addRole({role, masthead});
    await wizard.saveAndContinue();
    await wizard.composeAndSend(subject);
    return access;
}

/** Pull the invitation email scoped by recipient + unique subject marker. */
async function fetchInvitationEmail(pkpMail, {to, marker}) {
    const summary = await pkpMail.find({to, contains: marker});
    const full = await pkpMail.fullMessage(summary.ID);
    return {
        from: full.From,
        subject: full.Subject,
        text: full.Text,
        html: full.HTML,
        acceptUrl: pkpMail.extractLink(full.HTML, 'Accept Invitation'),
        declineUrl: pkpMail.extractLink(full.HTML, 'Decline Invitation'),
    };
}

/**
 * The email's two role lists, each `{role, from, masthead}`: the role's name,
 * its "Starting from …" line and its masthead sentence (null when the role
 * carries none).
 */
function emailRoles(text) {
    const lines = text
        .split('\n')
        .map((l) => flat(l).trim())
        .filter((l) => l && !/^-+$/.test(l) && !/^\d+\.$/.test(l));
    const lists = {held: [], offered: []};
    let list = null;
    lines.forEach((line, i) => {
        if (line === 'Already assigned roles') list = lists.held;
        if (line === 'Newly assigned roles') list = lists.offered;
        if (list && line.startsWith('Starting from ')) {
            const next = lines[i + 1] || '';
            list.push({role: lines[i - 1], from: line, masthead: next.startsWith('Your name will') ? next : null});
        }
    });
    return lists;
}

/**
 * A body's words on one line: without the plain-text email's rules (`----`),
 * list numbers and link addresses, which the compose step does not show.
 */
const emailWords = (text) =>
    flat(text.replace(/\( https?:\/\/\S+ \)/g, ' ').replace(/^\s*(-+|\d+\.)\s*$/gm, ' ')).trim();

/** The emailed sentence of a masthead choice (its "a" before every role is A7's). */
const willAppear = (path, role) => `Your name will appear in the ${pressName(path)}'s masthead as a ${role}.`;
const willNotAppear = (path, role) => `Your name will not appear in ${pressName(path)}'s masthead as a ${role}.`;

/** An invitee's email the app sends by itself, by its subject (and a phrase of its text). */
async function fetchNotice(pkpMail, {to, subject, contains}) {
    const summary = await pkpMail.find({to, subject, contains});
    const full = await pkpMail.fullMessage(summary.ID);
    expect(full.Subject).toBe(subject);
    return flat(full.Text);
}

/** Both emailed links of a settled invitation show "Invitation Unavailable" (Rule 4). */
async function expectUnavailable(page, urls) {
    for (const url of urls) {
        await page.goto(url);
        await expect(page.getByRole('heading', {name: 'Invitation Unavailable'})).toBeVisible();
    }
}

test.describe('User invitations (U6)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(180_000));

    test('S1: manager invites a newcomer to a role', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        const tag = makeTag(testInfo, 'u6s1');
        const recipient = `rcpt${tag}@mail.test`;
        const marker = `Invitation${tag}`;
        // A throwaway Series Editor (`sectionEditor`) and a throwaway Press
        // editor whose role has "Permit changes to Settings" unticked (fn-s).
        const sectionEditor = `se${tag}`;
        const editor = `ed${tag}`;
        const {path, manager} = await seedPress(
            ompApi,
            tag,
            [
                {username: sectionEditor, roles: ['sectionEditor']},
                {username: editor, roles: ['editor']},
            ],
            {roles: {editor: {permitSettings: false}}},
        );
        // A second scratch press with a throwaway Author, whose address is a
        // miss on the first.
        const outsider = `oth${tag}`;
        const outsiderEmail = `${outsider}@mail.test`;
        await ompApi.createContext({tag: `${tag}b`, users: [{username: outsider, roles: ['author']}]});

        const mgrPage = await (await asUser(manager)).newPage();
        const questions = recordBrowserDialogs(mgrPage);
        const access = new UsersAccessPage(mgrPage, path);
        const wizard = new SendInvitationWizard(mgrPage);

        // Users & Roles, "Invite to a role".
        await access.goto();
        await access.openWizard();
        // The wizard's own address, typed by the other accounts below.
        await expect(mgrPage).toHaveURL(new RegExp(`/${path}/(en/)?invitation/create/userRoleAssignment$`));

        // "Cancel" on "Search User": Users & Roles is back, no question asked
        // in the page (it would keep the wizard open) or by the browser
        // (Rule 15; the "Cancel" on "Enter details" below is the control).
        await wizard.footerButton('Cancel').click();
        await access.expectOpen();
        expect(questions.messages).toEqual([]);

        // "Search User" left empty: refused, the step stays (Fields).
        await access.openWizard();
        const searches = wizard.trackSearches();
        await wizard.footerButton('Search User').click();
        await expect(wizard.searchEmptyError).toBeVisible();
        await expect(wizard.searchHeading).toBeVisible();
        await expect(wizard.searchField).toHaveValue('');

        // Enter in the search box: nothing happens, the step stays. The
        // button's own search just after is the one search the page sends in
        // all, which bounds what Enter did (Fields).
        await wizard.searchField.fill(outsiderEmail);
        await wizard.searchField.press('Enter');
        await expect(wizard.searchHeading).toBeVisible();
        await expect(wizard.searchField).toHaveValue(outsiderEmail);
        await expect(wizard.missMessage).toHaveCount(0);

        // An account of another press: a miss, that address in the Email
        // field, as for a newcomer (Fields).
        await wizard.footerButton('Search User').click();
        await expect(wizard.missMessage).toBeVisible();
        await expect(wizard.detailsHeading).toBeVisible();
        await expect(wizard.emailField).toHaveValue(outsiderEmail);
        await expect(wizard.nameField('Given Name')).toHaveValue('');
        expect(searches).toHaveLength(1);

        // The browser's own Back on "Enter details": once, only the address
        // changes; twice, Users & Roles opens (Rule 15a).
        await expect(mgrPage).toHaveURL(/\/invitation\/create\/userRoleAssignment#userDetails$/);
        await mgrPage.goBack();
        await expect(mgrPage).toHaveURL(/\/invitation\/create\/userRoleAssignment$/);
        await expect(wizard.detailsHeading).toBeVisible();
        await expect(wizard.emailField).toHaveValue(outsiderEmail);
        await expect(wizard.searchHeading).toHaveCount(0);
        await mgrPage.goBack();
        await access.expectOpen();

        // An address with no dot after the "@": "Enter details" opens with its
        // Email field empty (Fields; the address above is the control).
        await access.openWizard();
        await wizard.searchFor(`new${tag}@localhost`);
        await expect(wizard.missMessage).toBeVisible();
        await expect(wizard.emailField).toHaveValue('');

        // "Cancel" on "Enter details", nothing typed there: the question and
        // its two buttons; "Go Back" keeps the step (Rule 15).
        await wizard.openCancelDialog();
        await expect(wizard.cancelDialog.getByRole('heading', {name: 'Cancel Invitation', exact: true})).toBeVisible();
        await expect(wizard.cancelInviteButton).toBeVisible();
        await expect(wizard.goBackButton).toBeVisible();
        await wizard.goBack();
        await expect(wizard.detailsHeading).toBeVisible();

        // A reload of "Enter details": an empty "Search User", no question
        // (Rule 15a).
        await mgrPage.reload();
        await expect(wizard.searchHeading).toBeVisible();
        await expect(wizard.searchField).toHaveValue('');
        await expect(wizard.detailsHeading).toHaveCount(0);
        expect(questions.messages).toEqual([]);

        // "Search User": an address no account uses; the wizard answers that
        // the user has no role here and moves to "Enter details", the
        // address already in its Email field.
        await wizard.searchFor(recipient);
        await expect(wizard.missMessage).toBeVisible();
        await expect(wizard.emailField).toHaveValue(recipient);

        // "Enter details": Given Name Nova; the role row's masthead select
        // starts blank once the offered role is picked. Picking External
        // Reviewer instead shows fixed text with no select (its positive
        // control: the select just read on Author): "Does not appear on the
        // masthead", as reviewers are not listed on a new press.
        await wizard.nameField('Given Name').fill('Nova');
        await expect(wizard.newRoleRows()).toHaveCount(1);
        const roleRow = wizard.newRoleRows().first();
        await wizard.rowRoleSelect(roleRow).selectOption({label: 'Author'});
        await expect(wizard.rowMastheadSelect(roleRow)).toHaveCount(1);
        await expect(wizard.rowMastheadSelect(roleRow)).toHaveValue('');
        await wizard.rowRoleSelect(roleRow).selectOption({label: 'External Reviewer'});
        await expect(wizard.rowMastheadSelect(roleRow)).toHaveCount(0);
        await expect(roleRow).toContainText(NOT_APPEAR);
        await wizard.fillRow(roleRow, {role: 'Author'});
        await expect(wizard.rowMastheadSelect(roleRow)).toHaveValue('true');
        await wizard.saveAndContinue();

        // "Find Template" on the compose step: the list holds the invitation's
        // own template alone; "Password" finds others; picking one replaces
        // the subject and the body at once, with no question; with the box
        // cleared, the invitation's own brings both back (Fields).
        const bodyText = await wizard.composeBodyText();
        const ownSubject = await wizard.subjectField.inputValue();
        await expect(wizard.templateButtons).toHaveCount(1);
        await expect(wizard.templateButtons).toContainText('User Invited to Role Notification');
        await wizard.findTemplateField.pressSequentially('Password');
        await expect(wizard.templateButton('Password Reset Confirm')).toBeVisible();
        await wizard.templateButton('Password Reset Confirm').click();
        await expect(wizard.subjectField).toHaveValue('Password Reset Confirmation');
        await expect(wizard.composeBody).toContainText('We have received a request to reset your password');
        await expect(wizard.composeBody).not.toContainText('Accept Invitation');
        await expect(mgrPage.getByRole('dialog')).toHaveCount(0);
        await wizard.findTemplateField.fill('');
        await expect(wizard.templateButtons).toHaveCount(1);
        await wizard.templateButton('User Invited to Role Notification').click();
        await expect(wizard.subjectField).toHaveValue(ownSubject);
        await expect.poll(async () => flat(await wizard.composeBody.innerText())).toBe(flat(bodyText));

        // The compose step: the subject marker; "Invite user to the role"
        // shows "Invitation Sent".
        await wizard.composeAndSend(marker);

        // The "Invitation Sent" dialog: "{email} has been invited to a new role
        // in OMP. The invitation is listed under Invitations on the Users &
        // Roles page while it awaits their answer." (Rule 15).
        await expect(wizard.sentDialog).toContainText(wizard.sentMessage(recipient));

        // "View All Users": the browser returns to Users & Roles, where the
        // pending row reads "Invited {date}".
        await wizard.viewAllUsers();
        await expect(access.inviteButton).toBeVisible();
        await access.expectInvitationCount(1);
        const row = access.invitationRow(recipient);
        await expect(row).toBeVisible();
        await expect(row).toContainText(access.invitedOn());
        await expect(row).toContainText('Author');

        // The recipient's mailbox: sent from the Press Manager, listing the
        // offered role with its start date and masthead visibility, and the
        // accept and decline links.
        const email = await fetchInvitationEmail(pkpMail, {to: recipient, marker});
        expect(email.from.Address).toBe(`${manager}@mail.test`);
        expect(email.from.Name).toBe(`Mgr${tag}`);
        expect(emailRoles(email.text)).toEqual({
            held: [],
            offered: [{role: 'Author', from: `Starting from ${today()}`, masthead: willAppear(path, 'Author')}],
        });
        expect(email.acceptUrl).toBeTruthy();
        expect(email.declineUrl).toBeTruthy();

        // The greeting: "Dear Nova,", the Given Name entered on "Enter details".
        expect(email.text).toContain('Dear Nova,');

        // The email's subject is the marker typed on the compose step; its body
        // is that step's text word for word, the two names and the role lines
        // standing in for the codes in curly brackets (Side effects).
        expect(email.subject).toBe(marker);
        const sentRoles = `Newly assigned roles Author Starting from ${today()} ${willAppear(path, 'Author')}`;
        expect(bodyText).toMatch(/\{\$rolesAdded\}/i); // the codes stood there unreplaced
        expect(emailWords(email.text)).toBe(
            emailWords(
                bodyText
                    .replace(/\{\$recipientName\}/gi, 'Nova')
                    .replace(/\{\$inviterName\}/gi, `Mgr${tag}`)
                    .replace(/\{\$existingRoles\}/gi, '')
                    .replace(/\{\$rolesAdded\}/gi, sentRoles),
            ),
        );

        // A second send to the same address: the wizard answers exactly as the
        // first time (positive control) and gives no hint of the pending
        // invitation; afterwards the Invitations table holds only the newer
        // row, one for that address, the count read settled.
        await searchNewUser(mgrPage, {contextPath: path, email: recipient});
        const hint = mgrPage.getByText(/pending invitation|already (been )?invited|existing invitation/i);
        await expect(hint).toHaveCount(0);
        await wizard.nameField('Given Name').fill('Nova');
        await wizard.addRole({role: 'Author'});
        await wizard.saveAndContinue();
        await wizard.composeReady();
        await expect(hint).toHaveCount(0);
        await wizard.composeAndSend(`${marker}again`);
        await fetchInvitationEmail(pkpMail, {to: recipient, marker: `${marker}again`});
        await access.goto();
        await access.expectInvitationCount(1);
        await expect(access.invitationRow(recipient)).toHaveCount(1);
        await expect(access.invitationRow(recipient)).toContainText(access.invitedOn());

        // The wizard's address, typed by the Series Editor and by the Press
        // editor without "Permit changes to Settings", each signed in in a
        // browser of their own: the access-denied page, no wizard (Actors
        // row 2; the Press Manager's own opening above is the positive
        // control).
        for (const other of [sectionEditor, editor]) {
            const otherPage = await (await asUser(other)).newPage();
            await otherPage.goto(access.inviteWizardPath());
            await expect(otherPage).toHaveURL(/\/user\/authorizationDenied/);
            await expect(otherPage.getByText(REFUSED_PAGE)).toBeVisible();
            await expect(otherPage.getByLabel(/Search for a user by email address/)).toHaveCount(0);
        }

        // The same address, signed out (a browser where nobody is signed in):
        // the sign-in screen opens.
        await page.goto(access.inviteWizardPath());
        await expect(page).toHaveURL(/\/login\?source=/);
        await new LoginPage(page).expectForm();
        await expect(page.getByLabel(/Search for a user by email address/)).toHaveCount(0);

        // Control: under Current Users the address has no row (Rule 9); the
        // absence read is bounded by the list's own filtered response.
        await access.searchUsers(recipient);
        await expect(access.userRow(recipient)).toHaveCount(0);
        await access.searchUsers(`Mgr${tag}`);
        await expect(access.userRow(`Mgr${tag}`)).toHaveCount(1);
    });

    test('S2: newcomer accepts and gets an account', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        const tag = makeTag(testInfo, 'u6s2');
        const recipient = `rcpt${tag}@mail.test`;
        const marker = `Invitation${tag}`;
        const {path, manager} = await seedPress(ompApi, tag);

        const mgrPage = await (await asUser(manager)).newPage();
        const {access} = await sendNewUserInvitation(mgrPage, {
            contextPath: path,
            email: recipient,
            givenName: 'Nova',
            role: 'Author',
            subject: marker,
        });

        const {acceptUrl} = await fetchInvitationEmail(pkpMail, {to: recipient, marker});

        // The accept link: the wizard opens on "Create OMP account" with no
        // "Verify ORCID iD" step, ORCID being off on this press (Rule 5); the
        // step rail (positive control) lists the account step and not the
        // ORCID one.
        const questions = recordBrowserDialogs(page);
        const wizard = new AcceptInvitationWizard(page);
        const username = `acc${tag}`;
        const password = `Password${tag}`;
        await wizard.open(acceptUrl);
        await expect(wizard.stepHeading('Create OMP account')).toBeVisible();
        await expect(wizard.stepsList).toContainText('Create OMP account');
        await expect(wizard.stepsList).not.toContainText('Verify ORCID iD');
        await expect(wizard.verifyOrcidButton).toHaveCount(0);
        const expectStayed = async () => {
            await expect(wizard.stepHeading('Create OMP account')).toBeVisible();
            await expect(wizard.stepHeading('Enter details')).toHaveCount(0);
        };

        // "Create OMP account" left empty: only the consent's sentence shows;
        // with the consent ticked, one under each empty box (Fields).
        await wizard.footerButton('Save and continue').click();
        await expect(wizard.fieldErrors).toHaveText([
            'Please confirm that you have read and agree to the privacy statement',
        ]);
        await expectStayed();
        await wizard.privacyCheckbox.check();
        await wizard.footerButton('Save and continue').click();
        await expect(wizard.usernameError).toHaveText('The username field cannot be null.');
        await expect(wizard.passwordError).toHaveText('The password field cannot be null.');
        await expectStayed();

        // A username that is too long: 33 characters are refused under the
        // field, which keeps them (Fields).
        await wizard.submitAccount({username: 'a'.repeat(33), password});
        await expect(wizard.usernameError).toHaveText('This may not be greater than 32 characters.');
        await expect(wizard.usernameField).toHaveValue('a'.repeat(33));
        await expectStayed();

        // The password's minimum: the field states six characters (a default
        // install); Pass5 is refused under the field (Fields, Settings).
        await expect(wizard.passwordDescription).toContainText('at least 6 characters');
        await wizard.submitAccount({username, password: 'Pass5'});
        await expect(wizard.passwordError).toHaveText('This must be at least 6 characters.');
        await expect(wizard.passwordField).toHaveAttribute('aria-invalid', 'true');
        await expect(wizard.usernameError).toHaveCount(0);
        await expectStayed();

        // A username already in use: the Press Manager's, with a valid
        // password (Fields).
        await wizard.submitAccount({username: manager, password});
        await expect(wizard.usernameError).toHaveText(
            `There is already an existing user with the username ${manager}. Try another one.`,
        );
        await expectStayed();

        // The chosen username advances (the positive control for the
        // refusals): "Enter details" opens.
        await wizard.submitAccount({username, password});
        await expect(wizard.stepHeading('Enter details')).toBeVisible();

        // "Cancel" on "Enter details", then "Cancel Invitation Process": the
        // sign-in screen opens, and the manager's row still reads "Invited
        // {date}" (Rule 17).
        await wizard.openCancelDialog();
        await wizard.cancelProcess();
        await expect(page).toHaveURL(/\/login/);
        await new LoginPage(page).expectForm();
        await access.goto();
        await access.expectInvitationCount(1);
        await expect(access.invitationRow(recipient)).toContainText(access.invitedOn());

        // The accept link, reopened: "Create OMP account" with the chosen
        // username still in its box (the positive control), the Password box
        // empty and the privacy consent unticked (Rule 17).
        const expectAccountStepReopened = async () => {
            await wizard.settled();
            await expect(wizard.stepHeading('Create OMP account')).toBeVisible();
            await expect(wizard.usernameField).toHaveValue(username);
            await expect(wizard.passwordField).toHaveValue('');
            await expect(wizard.privacyCheckbox).not.toBeChecked();
        };
        await page.goto(acceptUrl);
        await expectAccountStepReopened();

        // "Privacy Statement" in the consent's label: the press's Privacy
        // Statement opens in the same tab, with no question; the browser's own
        // Back reopens the step, the saved username kept (Fields).
        await wizard.privacyStatementLink.click();
        await expect(page).toHaveURL(new RegExp(`/${path}/about/privacy$`));
        await expect(page.getByRole('heading', {name: 'Privacy Statement', level: 1})).toBeVisible();
        expect(page.context().pages()).toHaveLength(1);
        expect(questions.messages).toEqual([]);
        await page.goBack();
        await expectAccountStepReopened();
        await wizard.submitAccount({username, password});
        await expect(wizard.stepHeading('Enter details')).toBeVisible();
        // "Enter details" arrives holding the name the manager entered.
        await expect(wizard.givenNameField).toHaveValue('Nova');

        // The wizard's own "Back" on "Enter details", nothing typed there
        // (A18 is the typed-names case, not asserted): "Create OMP account"
        // with the username, the password and the consent as left (Rule 17a).
        await wizard.backButton.click();
        await expect(wizard.stepHeading('Create OMP account')).toBeVisible();
        await expect(wizard.stepHeading('Enter details')).toHaveCount(0);
        await expect(wizard.usernameField).toHaveValue(username);
        await expect(wizard.passwordField).toHaveValue(password);
        await expect(wizard.privacyCheckbox).toBeChecked();
        // "Save and continue": "Enter details" again; Family Name Quill,
        // Country of affiliation Canada, onwards.
        await wizard.footerButton('Save and continue').click();
        await expect(wizard.stepHeading('Enter details')).toBeVisible();
        await wizard.familyNameField.fill('Quill');
        await wizard.chooseCountryAndContinue('Canada');

        // Review & create account: the chosen username and Canada; its Edit
        // button reopens the details step, whose "Save and continue" returns.
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();
        await expect(wizard.reviewLine('Username')).toHaveText(username);
        await expect(wizard.reviewLine('Country of affiliation')).toHaveText('Canada');
        await wizard.editButton.click();
        await expect(wizard.stepHeading('Enter details')).toBeVisible();
        await expect(wizard.countrySelect).toBeVisible();
        await wizard.footerButton('Save and continue').click();
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();

        // The manager's Invitations row meanwhile: the name saved on "Enter
        // details" beside the invitation's address (Rule 11a).
        await access.goto();
        await access.expectInvitationCount(1);
        await expect(access.invitationRow(recipient)).toContainText('Nova Quill');

        // A reload of "Review & create account": "Create OMP account" as a
        // reopened link shows it (Rule 17a). Retyped and continued, "Enter
        // details" holds what that step last saved; "Save and continue"
        // reaches the review again.
        await page.reload();
        await expectAccountStepReopened();
        await expect(wizard.stepHeading('Review & create account')).toHaveCount(0);
        await wizard.submitAccount({username, password});
        await expect(wizard.stepHeading('Enter details')).toBeVisible();
        await expect(wizard.givenNameField).toHaveValue('Nova');
        await expect(wizard.familyNameField).toHaveValue('Quill');
        await expect(wizard.selectedCountry()).toHaveText('Canada');
        await wizard.footerButton('Save and continue').click();
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();

        // The browser's own Back on the review: the step stays open, and only
        // the end of the address changes (Rule 17a).
        await expect(page).toHaveURL(/#userCreateReview$/);
        const reviewUrl = page.url();
        await page.goBack();
        await expect(page).not.toHaveURL(reviewUrl);
        expect(page.url().split('#')[0]).toBe(reviewUrl.split('#')[0]);
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();
        await expect(wizard.stepHeading('Enter details')).toHaveCount(0);

        // "Accept And Continue to OMP": a dialog announces the new role.
        await wizard.accept();

        // The sign-in screen: the new credentials (the fn-s pair, not the
        // roster rule) sign in on the press's own Login page; the wizard's own
        // session state after accepting is register finding A4, not asserted.
        const login = new LoginPage(page);
        await login.gotoContext(path);
        await login.signIn(username, password);
        await page.goto(`/index.php/${path}/dashboard`);
        await expect(page).not.toHaveURL(/\/login/);

        // Control: the pending row is gone beside the account now holding the
        // role (Rule 11).
        await access.goto();
        await access.expectInvitationCount(0);
        await expect(access.invitationRow(recipient)).toHaveCount(0);
        await access.searchUsers(recipient);
        const userRow = access.userRow(recipient);
        await expect(userRow).toBeVisible();
        await expect(userRow).toContainText('Nova Quill');
        await expect(userRow).toContainText('Author');
    });

    test('S3: existing user accepts an additional role', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        testInfo.setTimeout(300_000);
        const tag = makeTag(testInfo, 'u6s3');
        const recipient = `rcpt${tag}@mail.test`;
        const disabledEmail = `rcpt${tag}d@mail.test`;
        const marker = `Invitation${tag}`;
        const invitee = `usr${tag}`;
        const {path, manager} = await seedPress(ompApi, tag, [
            {
                username: invitee,
                roles: ['author', 'reader'],
                email: recipient,
                givenName: `Inv${tag}`,
                familyName: 'Existing',
            },
            {
                username: `dis${tag}`,
                roles: ['author', 'reader'],
                email: disabledEmail,
                givenName: `Dis${tag}`,
                familyName: 'Disabled',
                disabled: true,
            },
        ]);

        const mgrPage = await (await asUser(manager)).newPage();
        const questions = recordBrowserDialogs(mgrPage);
        const access = new UsersAccessPage(mgrPage, path);
        const wizard = new SendInvitationWizard(mgrPage);
        const mastheadRequests = wizard.trackMastheadRequests();
        const expectNoRoleCanBeAdded = async () => {
            await expect(wizard.addRoleButton).toBeVisible();
            await expect(wizard.addRoleButton).toBeDisabled();
            await expect(wizard.saveAndContinueButton).toBeVisible();
            await expect(wizard.saveAndContinueButton).toBeDisabled();
            await expect(wizard.newRoleRows()).toHaveCount(0);
        };

        // The disabled user on "Search User": the warning with its
        // instructions, no role row, "Add Another Role" and "Save And
        // Continue" shown but inactive; the Author and the Reader role they
        // hold listed, each with an active masthead select and an active
        // "Remove Role" (Rule 14). The enabled user's search below is the
        // positive control for the row and the two buttons.
        await access.goto();
        await access.openWizard();
        await wizard.searchFor(disabledEmail);
        await expect(wizard.disabledWarning).toBeVisible();
        await expect(wizard.disabledInstructions).toBeVisible();
        await expectNoRoleCanBeAdded();
        for (const role of ['Author', 'Reader']) {
            await expect(wizard.currentRoleRow(role)).toHaveCount(1);
            await expect(wizard.mastheadSelect(role)).toBeEnabled();
            await expect(wizard.removeRoleButton(role)).toBeEnabled();
        }

        // The disabled user's masthead select, on this path: the change applies
        // at once (Rule 14; the Edit page below reads it back). The email it
        // sends is A9's, not read.
        await wizard.pickMasthead('Author', 'false');
        await wizard.confirmMasthead();
        await expect(wizard.mastheadSelect('Author')).toHaveValue('false');

        // Edit on the disabled user's row (Users & Roles reached by typing its
        // address): the same warning above their details and current roles,
        // the two buttons inactive, the Author row as just changed (Rule 14).
        await access.goto();
        await access.openUserEdit(`Dis${tag}`);
        await expect(wizard.disabledWarning).toBeVisible();
        await expect(wizard.disabledInstructions).toBeVisible();
        await expect.poll(() => wizard.precedes(wizard.disabledWarning, wizard.detailsEmailHeading)).toBe(true);
        await expect.poll(() => wizard.precedes(wizard.disabledWarning, wizard.currentRoleRow('Author'))).toBe(true);
        await expect(mgrPage.getByText(disabledEmail)).toBeVisible();
        await expectNoRoleCanBeAdded();
        await expect(wizard.mastheadSelect('Author')).toBeEnabled();
        await expect(wizard.mastheadSelect('Author').locator('option:checked')).toHaveText(NOT_APPEAR);
        await expect(wizard.mastheadSelect('Reader').locator('option:checked')).toHaveText(APPEAR);
        await expect(wizard.removeRoleButton('Author')).toBeEnabled();

        // The disabled user's "Remove Role", on this path: the Reader row stays
        // as ended today, the two buttons still inactive (Rules 13, 14). Its
        // email is A9's too, not read.
        await wizard.pressRemoveRole('Reader');
        await wizard.confirmRemoveRole('Reader');
        await expectNoRoleCanBeAdded();

        // The user's address in capitals: a miss, "Enter details" with that
        // address in its Email field, as for a newcomer (Fields).
        await searchNewUser(mgrPage, {contextPath: path, email: recipient.toUpperCase()});
        await expect(wizard.nameField('Given Name')).toHaveValue('');
        await expect(wizard.currentRoleRow('Author')).toHaveCount(0);

        // "Search User" with the exact address: the wizard confirms the user
        // exists and shows their details read-only, with an empty new-role row
        // and both buttons active (the control for the disabled user's).
        await searchMember(mgrPage, {contextPath: path, email: recipient});
        await expect(wizard.nameField('Given Name')).toHaveCount(0);
        await expect(wizard.newRoleRows()).toHaveCount(1);
        await expect(wizard.addRoleButton).toBeEnabled();
        await expect(wizard.saveAndContinueButton).toBeEnabled();
        await expect(wizard.disabledWarning).toHaveCount(0);

        // The held roles on "Enter details": Author and Reader listed above the
        // new-role row with a masthead select and "Remove Role" (Rule 13a), and
        // "Select a new role" offers neither (Fields; Copyeditor is the control).
        const newRow = wizard.newRoleRows().first();
        for (const role of ['Author', 'Reader']) {
            await expect(wizard.currentRoleRow(role)).toHaveCount(1);
            await expect(wizard.mastheadSelect(role)).toHaveValue('true');
            await expect(wizard.removeRoleButton(role)).toBeVisible();
            await expect.poll(() => wizard.precedes(wizard.currentRoleRow(role), wizard.newRoleRows())).toBe(true);
        }
        await expect(wizard.rowRoleOption(newRow, 'Copyeditor')).toHaveCount(1);
        await expect(wizard.rowRoleOption(newRow, 'Author')).toHaveCount(0);
        await expect(wizard.rowRoleOption(newRow, 'Reader')).toHaveCount(0);

        // "Cancel" on the masthead confirmation: the select is back on "Appear
        // on the masthead" and nothing is sent (the masthead request count,
        // read after "Confirm" below sends exactly one more).
        const sentBefore = mastheadRequests.length;
        await wizard.pickMasthead('Author', 'false');
        await wizard.cancelMasthead();
        await expect(wizard.mastheadSelect('Author')).toHaveValue('true');

        // "Confirm": the change applies at once while the wizard stays open,
        // and the user is emailed (Rule 13a, Side effects).
        await wizard.pickMasthead('Author', 'false');
        await wizard.confirmMasthead();
        expect(mastheadRequests).toHaveLength(sentBefore + 1);
        await expect(wizard.mastheadSelect('Author')).toHaveValue('false');
        await expect(wizard.detailsHeading).toBeVisible();
        const mastheadNotice = await fetchNotice(pkpMail, {to: recipient, subject: MASTHEAD_SUBJECT});
        expect(mastheadNotice).toContain('for the role Author');
        expect(mastheadNotice).toContain(`New setting: ${NOT_APPEAR}`);

        // "Remove Role" on the Reader row with the new-role row filled in: the
        // role ends at once, the new-role row keeps what it holds, and the user
        // is emailed (Rule 13a, Side effects).
        await wizard.fillRow(newRow, {role: 'Copyeditor'});
        await wizard.pressRemoveRole('Reader');
        await wizard.confirmRemoveRole('Reader');
        await expect(wizard.newRoleRows()).toHaveCount(1);
        await expect(wizard.rowRoleSelect(newRow).locator('option:checked')).toHaveText('Copyeditor');
        await expect(newRow.locator('input[name="dateStart"]')).toHaveValue(today());
        await expect(wizard.rowMastheadSelect(newRow)).toHaveValue('true');
        expect(await fetchNotice(pkpMail, {to: recipient, subject: REMOVAL_SUBJECT})).toContain('the role of Reader');

        // Leaving without sending: typing the Users & Roles address asks no
        // question and adds no invitation row; Edit on the user's row shows
        // both changes kept (Rules 13a, 15).
        await access.goto();
        expect(questions.messages).toEqual([]);
        await access.expectInvitationCount(0);
        await expect(access.invitationRow(recipient)).toHaveCount(0);
        await access.openUserEdit(`Inv${tag}`);
        await expect(wizard.currentRoleRow('Author')).toHaveCount(1);
        await expect(wizard.mastheadSelect('Author').locator('option:checked')).toHaveText(NOT_APPEAR);
        await wizard.expectRemoved('Reader');
        expect(mastheadRequests).toHaveLength(sentBefore + 1);

        // "Enter details" and the compose step: the invitation to a further
        // role (Copyeditor, fn-s), sent.
        await sendExistingUserInvitation(mgrPage, {
            contextPath: path,
            email: recipient,
            role: 'Copyeditor',
            subject: marker,
        });

        // The recipient's mailbox: Author under "Already assigned roles" and,
        // below that, Copyeditor under "Newly assigned roles"; the Author line
        // carries the sentence of the choice confirmed above (Rule 13a).
        const {acceptUrl, text} = await fetchInvitationEmail(pkpMail, {to: recipient, marker});
        expect(text.indexOf('Already assigned roles')).toBeGreaterThan(-1);
        expect(text.indexOf('Newly assigned roles')).toBeGreaterThan(text.indexOf('Already assigned roles'));
        expect(emailRoles(text)).toEqual({
            held: [{role: 'Author', from: `Starting from ${today()}`, masthead: willNotAppear(path, 'Author')}],
            offered: [{role: 'Copyeditor', from: `Starting from ${today()}`, masthead: willAppear(path, 'Copyeditor')}],
        });

        // Signed out, the review step opens directly: no password prompt, no
        // account fields.
        const wizardIn = new AcceptInvitationWizard(page);
        await wizardIn.open(acceptUrl);
        await expect(wizardIn.stepHeading('Review & create account')).toBeVisible();
        await expect(wizardIn.usernameField).toHaveCount(0);
        await expect(wizardIn.passwordField).toHaveCount(0);
        await expect(wizardIn.reviewRoleRow('Copyeditor')).toBeVisible();

        // The link opened, the accept button not pressed: the manager's row
        // still reads "Invited {date}" (Rule 5), the count read settled.
        await access.goto();
        await access.expectInvitationCount(1);
        await expect(access.invitationRow(recipient)).toContainText(access.invitedOn());

        await wizardIn.accept();

        // The sign-in screen: signing in the usual way succeeds (where the
        // accept left the browser is register finding A4, not asserted).
        const login = new LoginPage(page);
        await login.gotoContext(path);
        await login.signIn(invitee, invitee + invitee);
        await expect(page).not.toHaveURL(/\/login/);

        // The user's row under Current Users lists Author and the offered
        // role; Control: the pending row is gone (it stood there before the
        // press).
        await access.goto();
        await access.expectInvitationCount(0);
        await expect(access.invitationRow(recipient)).toHaveCount(0);
        await access.searchUsers(`Inv${tag}`);
        const userRow = access.userRow(`Inv${tag}`);
        await expect(userRow).toBeVisible();
        await expect(userRow).toContainText('Author');
        await expect(userRow).toContainText('Copyeditor');

        // The Press Manager's mailbox: no email about the acceptance ("No
        // notice to the inviter"). The bound is a message sent after it: the
        // removal of the role just accepted, which emails the member. The page
        // is opened afresh: the list sends no request for the phrase it holds.
        await access.goto();
        await access.openUserEdit(`Inv${tag}`);
        await wizard.pressRemoveRole('Copyeditor');
        await wizard.confirmRemoveRole('Copyeditor');
        await pkpMail.expectNone({
            to: `${manager}@mail.test`,
            afterControl: {to: recipient, contains: 'the role of Copyeditor'},
        });
    });

    test('S4: recipient declines the invitation', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        testInfo.setTimeout(240_000);
        const tag = makeTag(testInfo, 'u6s4');
        const recipient = `rcpt${tag}@mail.test`;
        const marker = `Invitation${tag}`;
        const author = `aut${tag}`;
        const authorEmail = `${author}@mail.test`;
        const {path, manager} = await seedPress(ompApi, tag, [
            {username: author, roles: ['author'], givenName: `Aut${tag}`, familyName: 'Declining'},
        ]);

        // The two pending invitations: the newcomer's and the Author's to a
        // further role.
        const mgrPage = await (await asUser(manager)).newPage();
        const {access} = await sendNewUserInvitation(mgrPage, {
            contextPath: path,
            email: recipient,
            givenName: 'Nova',
            role: 'Author',
            subject: marker,
        });
        await sendExistingUserInvitation(mgrPage, {
            contextPath: path,
            email: authorEmail,
            role: 'Copyeditor',
            subject: `${marker}aut`,
        });
        const first = await fetchInvitationEmail(pkpMail, {to: recipient, marker});
        const second = await fetchInvitationEmail(pkpMail, {to: authorEmail, marker: `${marker}aut`});
        const declineHeading = (p) => p.getByRole('heading', {name: 'Decline Invitation'});
        const confirmDecline = (p) => p.getByRole('button', {name: 'Confirm Decline Invitation'});

        // The decline link opens a "Decline Invitation" page asking for
        // confirmation.
        await page.goto(first.declineUrl);
        await expect(declineHeading(page)).toBeVisible();
        await expect(confirmDecline(page)).toBeVisible();

        // The page open, not yet confirmed: the manager's row still reads
        // "Invited {date}" (Rule 10).
        await access.goto();
        await access.expectInvitationCount(2);
        await expect(access.invitationRow(recipient)).toContainText(access.invitedOn());

        // Confirming declines: the browser lands on the sign-in page, the row
        // is gone and no role was granted (no account was created). The
        // absence read is bounded by the user list's own filtered response.
        await confirmDecline(page).click();
        await page.waitForURL(/\/login/, {waitUntil: 'commit'});
        await new LoginPage(page).expectForm();
        await access.goto();
        await access.expectInvitationCount(1);
        await expect(access.invitationRow(recipient)).toHaveCount(0);
        await expect(access.invitationRow(authorEmail)).toBeVisible();
        await access.searchUsers(recipient);
        await expect(access.userRow(recipient)).toHaveCount(0);

        // The Author's decline link, signed in: My Submissions opens, the
        // Author still signed in; that row is gone too, and the Author's row
        // lists Author alone (Rule 10).
        const authorPage = await (await asUser(author)).newPage();
        await authorPage.goto(second.declineUrl);
        await expect(declineHeading(authorPage)).toBeVisible();
        await confirmDecline(authorPage).click();
        await authorPage.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit'});
        await expect(authorPage.getByRole('heading', {level: 1})).toContainText('Active submissions');
        await access.goto();
        await access.expectInvitationCount(0);
        await access.searchUsers(`Aut${tag}`);
        const authorRow = access.userRow(`Aut${tag}`);
        await expect(authorRow).toHaveCount(1);
        await expect(authorRow).toContainText('Author');
        await expect(authorRow).not.toContainText('Copyeditor');

        // The press closed to registrations by the manager; then "Register" on
        // "Invitation Unavailable", signed out: the page says that the press is
        // closed to registration (Rule 4a).
        const siteAccess = new SiteAccessTab(mgrPage, path);
        await siteAccess.goto();
        await siteAccess.radio(PRESS_REGISTERS).check();
        await siteAccess.save();
        await expectUnavailable(page, [first.acceptUrl]);
        await page.getByRole('link', {name: 'Register', exact: true}).click();
        await expect(page).toHaveURL(new RegExp(`/${path}/user/register$`));
        await expect(page.getByRole('main')).toContainText(
            'This press is currently not accepting user registrations.',
        );
        await expect(page.locator('form#register')).toHaveCount(0);

        // Control: both emailed links of both invitations now show "Invitation
        // Unavailable" (Rule 4).
        await expectUnavailable(page, [first.acceptUrl, first.declineUrl, second.acceptUrl, second.declineUrl]);
    });

    test('S5: manager cancels a pending invitation', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        const tag = makeTag(testInfo, 'u6s5');
        const recipient = `rcpt${tag}@mail.test`;
        const marker = `Invitation${tag}`;
        const {path, manager} = await seedPress(ompApi, tag);

        const mgrPage = await (await asUser(manager)).newPage();
        const {access} = await sendNewUserInvitation(mgrPage, {
            contextPath: path,
            email: recipient,
            givenName: 'Nova',
            role: 'Author',
            subject: marker,
        });
        const {acceptUrl} = await fetchInvitationEmail(pkpMail, {to: recipient, marker});

        // Row menu → Cancel Invite; the dialog recaps the invitee (email,
        // role, status, affiliation).
        await access.goto();
        await access.expectInvitationCount(1);
        await access.invitationRowAction(recipient, 'Cancel Invite');
        const dialog = mgrPage
            .locator('[data-cy="dialog"]')
            .filter({hasText: 'Cancel Invitation'});
        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText(recipient);
        await expect(dialog).toContainText('Author');
        await expect(dialog).toContainText('Invited');
        await expect(dialog).toContainText('Affiliation');
        await dialog
            .getByRole('button', {name: 'Cancel Invitation', exact: true})
            .click();

        // The row disappears; the accept link renders the unavailable page
        // with Login and Register.
        await access.expectInvitationCount(0);
        await expect(access.invitationRow(recipient)).toHaveCount(0);
        const expectUnavailablePage = async (p) => {
            await expectUnavailable(p, [acceptUrl]);
            await expect(p.getByRole('link', {name: 'Login', exact: true})).toBeVisible();
            await expect(p.getByRole('link', {name: 'Register', exact: true})).toBeVisible();
        };
        await expectUnavailablePage(page);

        // The same link, somebody signed in (the Press Manager): the same page
        // with both buttons; "Login" leads to their usual landing page,
        // "Register" to "Registration complete" (Rule 4a).
        await expectUnavailablePage(mgrPage);
        await mgrPage.getByRole('link', {name: 'Login', exact: true}).click();
        await expect(mgrPage).toHaveURL(/\/dashboard\/editorial\?.*currentViewId=assigned-to-me/);
        await expect(mgrPage.getByRole('heading', {level: 1})).toContainText('Assigned to me');
        await expectUnavailablePage(mgrPage);
        await mgrPage.getByRole('link', {name: 'Register', exact: true}).click();
        await expect(mgrPage).toHaveTitle(/^Registration complete/);
        await expect(mgrPage.getByRole('heading', {name: 'Registration complete', level: 1})).toBeVisible();

        // Control: the same link with the last two characters of its key cut
        // off shows "404 Not Found", never the "Invitation Unavailable" page
        // (Rule 4); the cancelled link's page above is the positive control.
        expect(acceptUrl).toMatch(/[?&]key=[^&]{3,}$/);
        const truncated = acceptUrl.slice(0, -2);
        const response = await page.goto(truncated);
        expect(response?.status()).toBe(404);
        await expect(page.getByText('404 Not Found').first()).toBeVisible();
        await expect(
            page.getByRole('heading', {name: 'Invitation Unavailable'}),
        ).toHaveCount(0);
    });

    test('S6: manager edits a pending invitation, replacing it', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        const tag = makeTag(testInfo, 'u6s6');
        const recipient = `rcpt${tag}@mail.test`;
        const {path, manager} = await seedPress(ompApi, tag);
        // A second scratch press the same Press Manager also manages: a second
        // scenario request naming the existing account (fn-s).
        const otherPath = `${tag}b`;
        await ompApi.createContext({tag: otherPath, users: [{username: manager, roles: ['manager']}]});

        const mgrPage = await (await asUser(manager)).newPage();
        const {access} = await sendNewUserInvitation(mgrPage, {
            contextPath: path,
            email: recipient,
            givenName: 'Nova',
            role: 'Author',
            subject: `Invitation${tag}first`,
        });
        const first = await fetchInvitationEmail(pkpMail, {to: recipient, marker: `${tag}first`});

        // Row menu → Edit; a dialog warns the invitation will be replaced.
        await access.goto();
        await access.invitationRowAction(recipient, 'Edit');
        const editDialog = mgrPage
            .locator('[data-cy="dialog"]')
            .filter({hasText: 'Edit Invitation'});
        await expect(editDialog).toContainText(/current invitation will be canceled/);
        await editDialog
            .getByRole('button', {name: 'Edit Invitation', exact: true})
            .click();

        // The wizard reopens prefilled, without the search step, the browser's
        // address ending in the invitation's number.
        const wizard = new SendInvitationWizard(mgrPage);
        await expect(mgrPage.getByRole('textbox', {name: /^Email/})).toHaveValue(recipient);
        await expect(
            mgrPage.getByRole('button', {name: 'Search User'}),
        ).toHaveCount(0);
        await expect(mgrPage).toHaveURL(/\/invitation\/edit\/\d+$/);
        const editUrl = new URL(mgrPage.url());
        const editPath = editUrl.pathname;
        expect(editPath).toContain(`/${path}/`);

        // The number under the second press's address: "404 Not Found"; the
        // first press's address with 99999999, a number no invitation has,
        // shows the same page (Actors row 3).
        const notFoundReads = [
            editPath.replace(`/${path}/`, `/${otherPath}/`),
            editPath.replace(/\/\d+$/, '/99999999'),
        ];
        for (const typed of notFoundReads) {
            const response = await mgrPage.goto(typed);
            expect(response?.status()).toBe(404);
            await expect(mgrPage.getByText('404 Not Found').first()).toBeVisible();
            await expect(mgrPage.getByRole('textbox', {name: /^Email/})).toHaveCount(0);
        }

        // The number under its own press's address: the edit wizard opens
        // prefilled (the positive control for the two reads above).
        await mgrPage.goto(editPath);
        await expect(mgrPage.getByRole('textbox', {name: /^Email/})).toHaveValue(recipient);
        await expect(mgrPage.getByText('404 Not Found')).toHaveCount(0);

        // Change the role set, type the second marker and send.
        await wizard.addRole({role: 'Copyeditor'});
        await wizard.saveAndContinue();
        await wizard.composeAndSend(`Invitation${tag}second`);

        // The recipient's mailbox holds a second invitation email whose links
        // work: its accept link opens the accept wizard...
        const second = await fetchInvitationEmail(pkpMail, {to: recipient, marker: `${tag}second`});
        expect(second.acceptUrl).not.toBe(first.acceptUrl);
        const acceptWizard = new AcceptInvitationWizard(page);
        await page.goto(second.acceptUrl);
        await expect(acceptWizard.stepHeading('Create OMP account')).toBeVisible();

        // ...the first email's links no longer do (the dead link's bare 404 is
        // register finding A3 — assert only that neither flow opens, in either
        // page shape): its accept link opens no accept wizard...
        await page.goto(first.acceptUrl);
        await expect(
            page.getByText(/not found|Invitation Unavailable/i).first(),
        ).toBeVisible();
        await expect(acceptWizard.stepHeading('Create OMP account')).toHaveCount(0);
        await expect(page.getByLabel('Username')).toHaveCount(0);

        // ...and its decline link no "Decline Invitation" page. (The second
        // email's decline link is not pressed: it would decline the live
        // invitation whose accept link opened the wizard above.)
        expect(first.declineUrl).toBeTruthy();
        await page.goto(first.declineUrl);
        await expect(
            page.getByText(/not found|Invitation Unavailable/i).first(),
        ).toBeVisible();
        await expect(page.getByRole('heading', {name: 'Decline Invitation'})).toHaveCount(0);
        await expect(page.getByRole('button', {name: 'Confirm Decline Invitation'})).toHaveCount(0);
    });

    test('S7: wrong person signed in is refused and can log out', async ({ompApi, asUser, pkpMail}, testInfo) => {
        testInfo.setTimeout(240_000);
        const tag = makeTag(testInfo, 'u6s7');
        const recipient = `rcpt${tag}@mail.test`;
        const newcomer = `rcpt${tag}n@mail.test`;
        const marker = `Invitation${tag}`;
        const bystander = `bys${tag}`;
        const {path, manager} = await seedPress(ompApi, tag, [
            {
                username: `usr${tag}`,
                roles: ['author'],
                email: recipient,
                givenName: `Inv${tag}`,
                familyName: 'Existing',
            },
            {username: bystander, roles: ['author']},
        ]);

        // The member's invitation to a further role.
        const mgrPage = await (await asUser(manager)).newPage();
        await sendExistingUserInvitation(mgrPage, {
            contextPath: path,
            email: recipient,
            role: 'External Reviewer',
            masthead: null, // a reviewer role's masthead is fixed text, not a select
            subject: marker,
        });
        const member = await fetchInvitationEmail(pkpMail, {to: recipient, marker});

        // The accept link in the bystander's browser: refused, "Logout" the
        // one button offered (Rule 6).
        const page = await (await asUser(bystander)).newPage();
        const wizard = new AcceptInvitationWizard(page);
        await page.goto(member.acceptUrl);
        await expect(wizard.refusalDialog).toBeVisible();
        await expect(wizard.logoutButton).toBeVisible();
        await expect(wizard.refusalDialog.getByRole('button')).toHaveCount(1);

        // Escape on the refusal: it closes, the wizard is left, and the
        // bystander's My Submissions opens, still signed in (Rule 6).
        await page.keyboard.press('Escape'); // lint-ok: escape the scenario's own step, on the refusal window
        await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit'});
        await expect(page.getByRole('heading', {level: 1})).toContainText('Active submissions');
        await expect(wizard.refusalDialog).toHaveCount(0);

        // A newcomer's invitation, sent with no name: the email greets them by
        // their address (Side effects).
        await sendNewUserInvitation(mgrPage, {
            contextPath: path,
            email: newcomer,
            role: 'Author',
            subject: `${marker}n`,
        });
        const nameless = await fetchInvitationEmail(pkpMail, {to: newcomer, marker: `${marker}n`});
        expect(nameless.text).toContain(`Dear ${newcomer},`);

        // The newcomer's decline link in the bystander's browser: the "Decline
        // Invitation" page opens, whoever is signed in (Rule 10); left
        // unconfirmed.
        await page.goto(nameless.declineUrl);
        await expect(page.getByRole('heading', {name: 'Decline Invitation'})).toBeVisible();
        await expect(page.getByRole('button', {name: 'Confirm Decline Invitation'})).toBeVisible();
        await expect(wizard.refusalDialog).toHaveCount(0);

        // The newcomer's accept link in the bystander's browser: the same
        // refusal (Rule 6).
        await page.goto(nameless.acceptUrl);
        await expect(wizard.refusalDialog).toBeVisible();

        // Control: "Logout" genuinely ends the session...
        await wizard.logoutButton.click();
        await page.waitForURL(/\/login/, {waitUntil: 'commit'});
        await new LoginPage(page).expectForm();
        await page.goto(`/index.php/${path}/dashboard/mySubmissions`);
        await expect(page).toHaveURL(/\/login/);

        // ...and the links, reopened, start the real flow: the newcomer's on
        // "Create OMP account", the member's on the review (Rules 5, 6).
        await wizard.open(nameless.acceptUrl);
        await expect(wizard.stepHeading('Create OMP account')).toBeVisible();
        await expect(wizard.usernameField).toBeVisible();
        await expect(wizard.refusalDialog).toHaveCount(0);
        await wizard.open(member.acceptUrl);
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();
        await expect(wizard.acceptButton).toBeVisible();
        await expect(wizard.refusalDialog).toHaveCount(0);
    });

    test('S8: manager proposes a role via the user row', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        const tag = makeTag(testInfo, 'u6s8');
        const recipient = `rcpt${tag}@mail.test`;
        const marker = `Invitation${tag}`;
        const member = `usr${tag}`;
        const {path, manager} = await seedPress(ompApi, tag, [
            {
                username: member,
                roles: ['author', 'reader', 'externalReviewer'],
                email: recipient,
                givenName: `Inv${tag}`,
                familyName: 'Member',
            },
        ]);

        const mgrPage = await (await asUser(manager)).newPage();
        const access = new UsersAccessPage(mgrPage, path);
        const wizard = new SendInvitationWizard(mgrPage);

        // Users list → row Edit opens the wizard on the member's details, with
        // no search step; the roles table shows the current roles with Remove
        // Role and masthead controls.
        await access.goto();
        await access.searchUsers(`Inv${tag}`);
        await access.userRowAction(`Inv${tag}`, 'Edit');
        await expect(
            mgrPage.getByRole('button', {name: 'Search User'}),
        ).toHaveCount(0);
        for (const role of ['Author', 'Reader']) {
            await expect(wizard.currentRoleRow(role)).toHaveCount(1);
            await expect(wizard.removeRoleButton(role)).toBeVisible();
            await expect(wizard.mastheadSelect(role)).toBeVisible();
        }

        // "View more details": seven read-only lines are added, each reading
        // "--", nothing being filled in on the profile (Fields).
        const moreLines = [
            'Homepage URL',
            'Phone',
            'Working Languages',
            'Reviewing interests',
            'Bio Statement',
            'Mailing Address',
            'Signature',
        ];
        for (const line of moreLines) {
            await expect(wizard.detailLine(line)).toHaveCount(0);
        }
        await wizard.moreDetailsButton.click();
        for (const line of moreLines) {
            await expect(wizard.detailLine(line)).toHaveText('--');
        }

        // "Cancel", nothing changed: the browser's own question; refused, the
        // page stays as it was (Rule 15).
        const questions = recordBrowserDialogs(mgrPage);
        questions.answerNext('dismiss');
        const editUrl = mgrPage.url();
        await wizard.footerButton('Cancel').click();
        await expect
            .poll(() => questions.messages)
            .toEqual(['The data on this form has changed. Do you wish to continue without saving?']);
        expect(questions.types).toEqual(['confirm']);
        questions.stop();
        await expect(wizard.detailsHeading).toBeVisible();
        await expect(wizard.currentRoleRow('Author')).toHaveCount(1);
        await expect(wizard.detailLine('Signature')).toHaveText('--');
        expect(mgrPage.url()).toBe(editUrl);

        // The masthead control on the Author row: pick the other value; the
        // confirmation says the member will be notified; confirm. The change
        // takes effect at once (the select holds the new value, and still
        // after a reload), and the member is emailed (Rule 13, Side effects).
        const other = await wizard.pickOtherMasthead('Author');
        await expect(wizard.mastheadDialog).toContainText('The user will be notified of this change.');
        await wizard.confirmMasthead();
        await expect(wizard.mastheadSelect('Author')).toHaveValue(other);
        const mastheadNotice = await fetchNotice(pkpMail, {to: recipient, subject: MASTHEAD_SUBJECT});
        expect(mastheadNotice).toContain('for the role Author');
        expect(mastheadNotice).toContain(`New setting: ${other === 'true' ? APPEAR : NOT_APPEAR}`);
        await mgrPage.reload();
        await expect(wizard.currentRoleRow('Author')).toHaveCount(1);
        await expect(wizard.mastheadSelect('Author')).toHaveValue(other);

        // The External Reviewer row: the fixed text where the other rows have a
        // select; "Remove Role" ends it like any role, and the member is
        // emailed, the role named (Rule 13, Side effects).
        await expect(wizard.currentRoleRow('External Reviewer')).toHaveCount(1);
        await expect(wizard.currentRoleRow('External Reviewer')).toContainText(NOT_APPEAR);
        await expect(wizard.mastheadSelect('External Reviewer')).toHaveCount(0);
        await wizard.pressRemoveRole('External Reviewer');
        await wizard.confirmRemoveRole('External Reviewer');
        expect(
            await fetchNotice(pkpMail, {to: recipient, subject: REMOVAL_SUBJECT, contains: 'the role of External Reviewer'}),
        ).toContain('removed from the following role');

        // Remove Role on the Reader row: the confirmation asks the removal
        // question and says nothing of an email; confirm with "Remove Role".
        // The row stays in the roles table with its End Date set to today and
        // "User Removed From Role" in place of its button, and the member's
        // mailbox holds "You have been removed from a role" (Rule 13).
        await wizard.pressRemoveRole('Reader');
        await expect(wizard.removeRoleDialog).toContainText(
            'Are you sure you want to remove this role? The user will lose access and permissions associated with it.',
        );
        await expect(wizard.removeRoleDialog).not.toContainText(/notified|email/i);
        await expect(wizard.removeRoleConfirmButton).toBeVisible();
        await wizard.confirmRemoveRole('Reader');
        await expect(wizard.endDateCell(wizard.currentRoleRow('Author'))).toHaveText('---');
        await fetchNotice(pkpMail, {to: recipient, subject: REMOVAL_SUBJECT, contains: 'the role of Reader'});

        // Remove Role on the Author row, now the last active role: the
        // question goes on "As this is their only role, …"; confirmed, the
        // row ends like the others, and a second Reader row joins the ended
        // one: held from today, off the masthead (Rule 13; the removals above,
        // whose question lacks the sentence, are the control).
        await wizard.pressRemoveRole('Author');
        await wizard.expectLastRoleQuestion();
        await wizard.confirmRemoveRole('Author');
        await fetchNotice(pkpMail, {to: recipient, subject: REMOVAL_SUBJECT, contains: 'the role of Author'});
        await expect(wizard.currentRoleRow('Reader')).toHaveCount(2);
        await expect(wizard.endedRow('Reader')).toHaveCount(1);
        const heldReaderRow = wizard.activeRow('Reader');
        await expect(heldReaderRow).toHaveCount(1);
        await expect(heldReaderRow.locator('td, th').nth(1)).toHaveText(today());
        await expect(wizard.endDateCell(heldReaderRow)).toHaveText('---');
        await expect(wizard.mastheadSelect(heldReaderRow)).toHaveValue('false');

        // Remove Role on that Reader row, the last role again: no question
        // opens; a "Remove Role" dialog answers the refusal with a single
        // "Close" button. After "Close" the row keeps its Remove Role button
        // and masthead select (Rule 13).
        await wizard.pressRemoveRole('Reader');
        await expect(wizard.removeRoleDialog).toContainText(
            'You cannot remove the role. At least one role must be assigned to the user.',
        );
        await expect(wizard.removeRoleDialog.getByRole('button')).toHaveCount(1);
        await expect(wizard.removeRoleConfirmButton).toHaveCount(0);
        await expect(wizard.removeRoleCloseButton).toBeVisible();
        await wizard.removeRoleCloseButton.click();
        await expect(wizard.removeRoleDialog).toBeHidden();
        await expect(heldReaderRow).toHaveCount(1);
        await expect(wizard.mastheadSelect(heldReaderRow)).toHaveValue('false');

        // "Save And Continue" on the details step stays inactive until a new
        // role row is added.
        const saveAndContinue = wizard.footerButton('Save And Continue');
        await expect(saveAndContinue).toBeDisabled();
        await expect(wizard.newRoleRows()).toHaveCount(0);

        // An empty role row: add one and leave it empty: the button activates;
        // press it: the missing role fields are rejected with inline errors
        // and the step stays.
        await wizard.addRoleButton.click();
        await expect(wizard.newRoleRows()).toHaveCount(1);
        await expect(saveAndContinue).toBeEnabled();
        await saveAndContinue.click();
        const emptyRow = wizard.newRoleRows().first();
        await expect(wizard.rowFieldErrors(emptyRow)).toHaveCount(3);
        await expect(wizard.rowFieldErrors(emptyRow).first()).toHaveText('This field is required.');
        await expect(mgrPage.getByRole('heading', {name: /Enter details/})).toBeVisible();
        await expect(wizard.subjectField).toHaveCount(0);

        // The filled row: fill it in and send: the member receives an
        // invitation email.
        await wizard.addRole({role: 'Copyeditor'});
        await wizard.saveAndContinue();
        await wizard.composeAndSend(marker);
        const {acceptUrl} = await fetchInvitationEmail(pkpMail, {to: recipient, marker});

        // Control: the role is NOT on the account yet (the removal and the
        // masthead change above took effect at once; the proposal waits).
        await access.goto();
        await access.expectInvitationCount(1);
        await access.searchUsers(`Inv${tag}`);
        const rowBefore = access.userRow(`Inv${tag}`);
        await expect(rowBefore).toBeVisible();
        await expect(rowBefore).toContainText('Reader');
        await expect(rowBefore).not.toContainText('Author');
        await expect(rowBefore).not.toContainText('Copyeditor');

        // The member accepts (scenario 3's flow) — only then the role lands.
        const acceptWizard = new AcceptInvitationWizard(page);
        await page.goto(acceptUrl);
        await expect(acceptWizard.stepHeading('Review & create account')).toBeVisible();
        await acceptWizard.accept();

        await access.goto();
        await access.expectInvitationCount(0);
        await access.searchUsers(`Inv${tag}`);
        const rowAfter = access.userRow(`Inv${tag}`);
        await expect(rowAfter).toBeVisible();
        await expect(rowAfter).toContainText('Copyeditor');
    });

    test('S10: the ORCID step shows only to a recipient without a verified iD', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        const tag = makeTag(testInfo, 'u6s10');
        const newcomer = `rcpt${tag}@mail.test`;
        const verifiedEmail = `rcpt${tag}v@mail.test`;
        const unverifiedEmail = `rcpt${tag}u@mail.test`;
        const verifiedUser = `usr${tag}`;
        const {path, manager} = await seedPress(
            ompApi,
            tag,
            [
                {
                    username: verifiedUser,
                    roles: ['author'],
                    email: verifiedEmail,
                    givenName: `Ver${tag}`,
                    familyName: 'Verified',
                    orcid: SANDBOX_ORCID,
                    orcidIsVerified: true,
                },
                {
                    username: `unv${tag}`,
                    roles: ['author'],
                    email: unverifiedEmail,
                    givenName: `Unv${tag}`,
                    familyName: 'Unverified',
                    orcid: SANDBOX_ORCID,
                    orcidIsVerified: false,
                },
            ],
            {orcid: {}},
        );

        // A newcomer's invitation, as in scenario 1.
        const mgrPage = await (await asUser(manager)).newPage();
        const {access} = await sendNewUserInvitation(mgrPage, {
            contextPath: path,
            email: newcomer,
            givenName: 'Nova',
            role: 'Author',
            subject: `Invitation${tag}`,
        });
        const newcomerMail = await fetchInvitationEmail(pkpMail, {to: newcomer, marker: `Invitation${tag}`});

        // The newcomer's accept link, signed out: the wizard opens on "Verify
        // ORCID iD", offering "Verify ORCID iD" and "Skip ORCID verification"
        // and no other Continue button (Rules 5, 7). "Verify ORCID iD" is
        // never pressed (ORCID's sign-in cannot complete on a test install).
        const wizard = new AcceptInvitationWizard(page);
        await page.goto(newcomerMail.acceptUrl);
        await expect(wizard.stepHeading('Verify ORCID iD')).toBeVisible();
        await expect(wizard.stepsList).toContainText('Verify ORCID iD');
        await expect(wizard.verifyOrcidButton).toBeVisible();
        await expect(wizard.skipOrcidButton).toBeVisible();
        await expect(wizard.footerButton('Cancel')).toBeVisible();
        await expect(wizard.footerButton('Save and continue')).toHaveCount(0);
        await expect(page.getByRole('button', {name: /continue/i})).toHaveCount(0);

        // "Cancel" on "Verify ORCID iD": "Cancel Role Invitation Process?"
        // opens with "Cancel Invitation Process" and "Go Back"; "Go Back"
        // returns to the step (Rule 17).
        await wizard.openCancelDialog();
        await expect(wizard.cancelProcessButton).toBeVisible();
        await expect(wizard.goBackButton).toBeVisible();
        await wizard.goBack();
        await expect(wizard.cancelDialog).toHaveCount(0);
        await expect(wizard.stepHeading('Verify ORCID iD')).toBeVisible();
        await expect(wizard.skipOrcidButton).toBeVisible();

        // "Cancel Invitation Process" on "Verify ORCID iD": the sign-in screen
        // opens for the signed-out newcomer (Rule 17).
        await wizard.openCancelDialog();
        await wizard.cancelProcess();
        await expect(page).toHaveURL(/\/login/);
        await new LoginPage(page).expectForm();

        // The manager's Users & Roles, in the manager's own browser: the
        // newcomer's row still reads "Invited {date}" (Rule 17).
        await access.goto();
        await access.expectInvitationCount(1);
        await expect(access.invitationRow(newcomer)).toContainText(access.invitedOn());

        // The newcomer's accept link, reopened signed out: "Verify ORCID iD"
        // again, its first step as Rule 5 shapes it with ORCID on, both of
        // its buttons offered and no footer Continue (Rule 17).
        await page.goto(newcomerMail.acceptUrl);
        await expect(wizard.stepHeading('Verify ORCID iD')).toBeVisible();
        await expect(wizard.stepHeading('Create OMP account')).toHaveCount(0);
        await expect(wizard.verifyOrcidButton).toBeVisible();
        await expect(wizard.skipOrcidButton).toBeVisible();
        await expect(wizard.footerButton('Save and continue')).toHaveCount(0);

        // "Skip ORCID verification": "Create OMP account" opens, with the
        // footer's own Continue button (the positive control for its absence
        // on the ORCID step).
        await wizard.skipOrcid();
        await expect(wizard.stepHeading('Create OMP account')).toBeVisible();
        await expect(wizard.footerButton('Save and continue')).toBeVisible();

        // The user whose iD is not verified, invited to a further role: "Verify
        // ORCID iD" first; after "Skip ORCID verification" the review shows the
        // iD itself under "User Details", not the "Not verified" advice (Rule 5;
        // Fields, accept wizard).
        await sendExistingUserInvitation(mgrPage, {
            contextPath: path,
            email: unverifiedEmail,
            role: 'External Reviewer',
            masthead: null,
            subject: `Invitation${tag}u`,
        });
        const unverifiedMail = await fetchInvitationEmail(pkpMail, {to: unverifiedEmail, marker: `Invitation${tag}u`});
        await page.goto(unverifiedMail.acceptUrl);
        await expect(wizard.stepHeading('Verify ORCID iD')).toBeVisible();
        await expect(wizard.stepHeading('Review & create account')).toHaveCount(0);
        await wizard.skipOrcid();
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();
        await expect(wizard.underUserDetails(SANDBOX_ORCID)).toBeVisible();
        await expect(page.getByText(/Not verified\./)).toHaveCount(0);

        // The verified user's invitation to a further role, as in scenario 3.
        await sendExistingUserInvitation(mgrPage, {
            contextPath: path,
            email: verifiedEmail,
            role: 'External Reviewer',
            masthead: null,
            subject: `Invitation${tag}v`,
        });
        const verifiedMail = await fetchInvitationEmail(pkpMail, {to: verifiedEmail, marker: `Invitation${tag}v`});

        // Control: that accept link, signed out, opens the review step
        // directly with no "Verify ORCID iD" step (Rule 5), and the step shows
        // the seeded iD under "User Details", not the "Not verified" advice
        // (Fields, accept wizard; fn-a19).
        await page.goto(verifiedMail.acceptUrl);
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();
        await expect(wizard.stepsList).not.toContainText('Verify ORCID iD');
        await expect(wizard.verifyOrcidButton).toHaveCount(0);
        await expect(wizard.skipOrcidButton).toHaveCount(0);
        await expect(wizard.reviewRoleRow('External Reviewer')).toBeVisible();
        await expect(wizard.acceptButton).toBeVisible();
        await expect(page.getByRole('heading', {name: 'User Details', level: 3})).toBeVisible();
        await expect(page.getByRole('heading', {name: 'ORCID iD', level: 4})).toBeVisible();
        await expect(wizard.underUserDetails(SANDBOX_ORCID)).toBeVisible();
        await expect(page.getByText(/Not verified\./)).toHaveCount(0);
    });

    test('S11: an existing user cancels the accept wizard, and the invitation waits', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        testInfo.setTimeout(240_000);
        const tag = makeTag(testInfo, 'u6s11');
        const recipient = `rcpt${tag}@mail.test`;
        const marker = `Invitation${tag}`;
        const invitee = `usr${tag}`;
        const {path, manager} = await seedPress(ompApi, tag, [
            {
                username: invitee,
                roles: ['author'],
                email: recipient,
                givenName: `Inv${tag}`,
                familyName: 'Existing',
            },
        ]);

        // The pending invitation to a further role, sent by the Press Manager
        // through "Search User" and one new role row (Copyeditor, fn-s).
        const mgrPage = await (await asUser(manager)).newPage();
        const access = await sendExistingUserInvitation(mgrPage, {
            contextPath: path,
            email: recipient,
            role: 'Copyeditor',
            subject: marker,
        });
        const {acceptUrl} = await fetchInvitationEmail(pkpMail, {to: recipient, marker});
        const mgrWizard = new SendInvitationWizard(mgrPage);

        // The accept link, signed out (the user's own browser, `page`): the
        // wizard opens on "Review & create account" with no "Verify ORCID iD"
        // step, ORCID being off (Rule 5).
        const wizard = new AcceptInvitationWizard(page);
        await page.goto(acceptUrl);
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();
        await expect(wizard.stepsList).toContainText('Review & create account');
        await expect(wizard.stepsList).not.toContainText('Verify ORCID iD');
        await expect(wizard.verifyOrcidButton).toHaveCount(0);

        // "Cancel" and "Go Back": the question and its two buttons; "Go Back"
        // returns to the review step (Rule 17).
        await wizard.openCancelDialog();
        // (the screen's apostrophe is the typographic one)
        await expect(wizard.cancelDialog).toContainText(
            /Are you sure you want to cancel\? Canceling now will stop the role acceptance process, and you[’']ll need to restart from the invitation email to accept the role again\./,
        );
        await expect(wizard.cancelProcessButton).toBeVisible();
        await expect(wizard.goBackButton).toBeVisible();
        await wizard.goBack();
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();
        await expect(wizard.acceptButton).toBeVisible();

        // "Cancel Invitation Process", signed out: the sign-in screen; signing
        // in there as the user opens My Submissions (Rule 17).
        await wizard.openCancelDialog();
        await wizard.cancelProcess();
        await expect(page).toHaveURL(/\/login/);
        const login = new LoginPage(page);
        await login.expectForm();
        await login.signIn(invitee, invitee + invitee);
        await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit'});
        await expect(page.getByRole('heading', {level: 1})).toContainText('Active submissions');

        // The manager's Users & Roles: the row still reads "Invited {date}",
        // and Edit on the user's row shows Author alone in the roles table
        // (the Copyeditor row the accept adds below is the positive control).
        await access.goto();
        await access.expectInvitationCount(1);
        await expect(access.invitationRow(recipient)).toContainText(access.invitedOn());
        await access.openUserEdit(`Inv${tag}`);
        await expect(mgrWizard.currentRoleRow('Author')).toHaveCount(1);
        await expect(mgrWizard.currentRoleRow('Copyeditor')).toHaveCount(0);

        // The accept link, signed in as the user: the same review step opens
        // (Rules 6, 17).
        await page.goto(acceptUrl);
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();
        await expect(wizard.acceptButton).toBeVisible();
        await expect(wizard.usernameField).toHaveCount(0);

        // "Cancel Invitation Process", signed in: My Submissions opens, the
        // user still signed in (Rule 17).
        await wizard.openCancelDialog();
        await wizard.cancelProcess();
        await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit'});
        await expect(page.getByRole('heading', {level: 1})).toContainText('Active submissions');
        await expect(page).not.toHaveURL(/\/login/);

        // Control: the link once more, still signed in; "Accept And Continue
        // to OMP", then "View All Submissions": the Dashboard's "Assigned to
        // me", still signed in (Rule 9); the row leaves the Invitations table
        // and Edit on the user's row shows Author and Copyeditor (Rules 8, 11).
        await page.goto(acceptUrl);
        await expect(wizard.stepHeading('Review & create account')).toBeVisible();
        await wizard.accept();
        await wizard.viewAllSubmissions();
        await expect(page).toHaveURL(/\/dashboard\/editorial\?.*currentViewId=assigned-to-me/);
        await expect(page.getByRole('heading', {level: 1})).toContainText('Assigned to me');

        await access.goto();
        await access.expectInvitationCount(0);
        await expect(access.invitationRow(recipient)).toHaveCount(0);
        await access.openUserEdit(`Inv${tag}`);
        await expect(mgrWizard.currentRoleRow('Author')).toHaveCount(1);
        await expect(mgrWizard.currentRoleRow('Copyeditor')).toHaveCount(1);
    });

    test('S12: the invitation greets the newcomer by the name in the press\'s language', async ({ompApi, asUser, pkpMail}, testInfo) => {
        testInfo.setTimeout(240_000);
        const tag = makeTag(testInfo, 'u6s12');
        const frPath = `${tag}fr`;
        const enPath = `${tag}en`;
        const manager = `mgr${tag}`;
        const first = `rcpt${tag}a@mail.test`;
        const second = `rcpt${tag}b@mail.test`;
        // The first press French with English as its second form language,
        // its Press Manager named in French only (Mia Mgr); the second press
        // English with French as its second form language, the same Press
        // Manager named by a second scenario request (fn-s). The site's
        // primary language is English on the test installs.
        await ompApi.createContext({
            tag: frPath,
            context: {primaryLocale: 'fr_CA', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: [{username: manager, roles: ['manager'], givenName: {fr_CA: 'Mia'}, familyName: {fr_CA: 'Mgr'}}],
        });
        await ompApi.createContext({
            tag: enPath,
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: [{username: manager, roles: ['manager']}],
        });

        const mgrPage = await (await asUser(manager)).newPage();
        const wizard = new SendInvitationWizard(mgrPage);

        // A newcomer named in both languages, on the French press, the
        // manager's screens in English (its addresses under /en/): "Search
        // User", then "Enter details", where Given Name and Family Name are
        // the press's primary language, French. The English boxes are already
        // open below the "English" button, English being the site's primary
        // language (Fields): they are filled without pressing it.
        const frAccess = new UsersAccessPage(mgrPage, frPath);
        await frAccess.goto({locale: 'en'});
        await expect(frAccess.inviteButton).toBeVisible();
        await frAccess.inviteButton.click();
        await expect(wizard.searchField).toBeVisible();
        await wizard.searchFor(first);
        await expect(mgrPage.getByText('The user does not have a role in this press')).toBeVisible();
        await wizard.nameField('Given Name').fill('Eva');
        await wizard.nameField('Family Name').fill('Anglais');
        await expect(wizard.localeButton('English')).toBeVisible();
        await expect(wizard.nameField('Given Name in English')).toBeVisible();
        await expect(wizard.nameField('Family Name in English')).toBeVisible();
        await wizard.nameField('Given Name in English').fill('Eve');
        await wizard.nameField('Family Name in English').fill('English');
        await wizard.addRole({role: 'Author'});
        await wizard.saveAndContinue();
        await wizard.composeAndSend(`Invitation${tag}a`);

        // The first newcomer's mailbox: "Dear Eva Anglais,", the name in the
        // press's primary language although the manager's screens are in
        // English, Eva Anglais on the "To" line, and "You have been invited
        // by" the Press Manager's French name (Side effects).
        const firstSummary = await pkpMail.find({to: first, contains: `Invitation${tag}a`});
        const firstMail = await pkpMail.fullMessage(firstSummary.ID);
        const firstText = firstMail.Text.replace(/\s+/g, ' ');
        expect(firstText).toContain('Dear Eva Anglais,');
        expect(firstMail.To.map((r) => r.Name)).toEqual(['Eva Anglais']);
        expect(firstText).toContain('invited by Mia Mgr');

        // A newcomer named only in French, on the English press: "French"
        // opens "Given Name in French" and "Family Name in French" (hidden
        // before the press); Anne Dupont typed there, Given Name and Family
        // Name left empty.
        const enAccess = new UsersAccessPage(mgrPage, enPath);
        await enAccess.goto({locale: 'en'});
        await expect(enAccess.inviteButton).toBeVisible();
        await enAccess.inviteButton.click();
        await expect(wizard.searchField).toBeVisible();
        await wizard.searchFor(second);
        await expect(mgrPage.getByText('The user does not have a role in this press')).toBeVisible();
        await expect(wizard.nameField('Given Name')).toBeVisible();
        await expect(wizard.nameField('Given Name in French')).toBeHidden();
        await wizard.localeButton('French').click();
        await expect(wizard.nameField('Given Name in French')).toBeVisible();
        await expect(wizard.nameField('Family Name in French')).toBeVisible();
        await wizard.nameField('Given Name in French').fill('Anne');
        await wizard.nameField('Family Name in French').fill('Dupont');
        await expect(wizard.nameField('Given Name')).toHaveValue('');
        await expect(wizard.nameField('Family Name')).toHaveValue('');
        await wizard.addRole({role: 'Author'});
        await wizard.saveAndContinue();
        await wizard.composeAndSend(`Invitation${tag}b`);

        // The second newcomer's mailbox: "Dear Anne Dupont,", the one
        // language a name was entered in, and Anne Dupont on the "To" line.
        const secondSummary = await pkpMail.find({to: second, contains: `Invitation${tag}b`});
        const secondMail = await pkpMail.fullMessage(secondSummary.ID);
        expect(secondMail.Text.replace(/\s+/g, ' ')).toContain('Dear Anne Dupont,');
        expect(secondMail.To.map((r) => r.Name)).toEqual(['Anne Dupont']);

        // Control: Eve English, the name entered in the language of the
        // manager's screens, is neither in the first email's greeting nor on
        // its "To" line (the greeting and the line read above are the
        // positive control).
        expect(firstText).not.toMatch(/Dear Eve\b/);
        expect(firstText).not.toContain('Eve English');
        expect(firstMail.To.map((r) => r.Name).join(' ')).not.toContain('Eve');
    });

    test('S13: an invitation on a press whose forms are in French only', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        testInfo.setTimeout(240_000);
        const tag = makeTag(testInfo, 'u6s13');
        const manager = `mgr${tag}`;
        const first = `rcpt${tag}a@mail.test`;
        const second = `rcpt${tag}b@mail.test`;
        // French first and French alone under "Forms", on a site whose primary
        // language is English (the test installs'); the manager's addresses are
        // opened under /en/, the step in French under /fr_CA/ (fn-s).
        await ompApi.createContext({
            tag,
            context: {
                name: {en: `Press ${tag}`, fr_CA: `Presse ${tag}`},
                primaryLocale: 'fr_CA',
                supportedLocales: ['fr_CA', 'en'],
                supportedFormLocales: ['fr_CA'],
            },
            users: [{username: manager, roles: ['manager']}],
        });

        const mgrPage = await (await asUser(manager)).newPage();
        const wizard = new SendInvitationWizard(mgrPage);
        const access = new UsersAccessPage(mgrPage, tag);

        // The name boxes on "Enter details": the "English" button shown
        // selected, the English boxes open below the French ones; the button
        // hides them, and pressed again brings them back (Fields; Settings,
        // "Forms").
        await access.goto({locale: 'en'});
        await access.openWizard();
        await wizard.searchFor(first);
        await expect(wizard.missMessage).toBeVisible();
        const english = wizard.localeButton('English');
        const englishBoxes = [wizard.nameField('Given Name in English'), wizard.nameField('Family Name in English')];
        await expect(english).toBeVisible();
        await expect(english).toHaveClass(/--isActive/);
        for (const box of englishBoxes) await expect(box).toBeVisible();
        await expect.poll(() => wizard.precedes(english, wizard.nameField('Given Name'))).toBe(true);
        await expect
            .poll(() => wizard.precedes(wizard.nameField('Given Name'), wizard.nameField('Given Name in English')))
            .toBe(true);
        await expect
            .poll(() => wizard.precedes(wizard.nameField('Family Name'), wizard.nameField('Family Name in English')))
            .toBe(true);
        await english.click();
        for (const box of englishBoxes) await expect(box).toBeHidden();
        await expect(english).not.toHaveClass(/--isActive/);
        await expect(wizard.nameField('Given Name')).toBeVisible();
        await english.click();
        for (const box of englishBoxes) await expect(box).toBeVisible();

        // French names alone: Aline Encre, the English boxes left empty; sent.
        await wizard.nameField('Given Name').fill('Aline');
        await wizard.nameField('Family Name').fill('Encre');
        for (const box of englishBoxes) await expect(box).toHaveValue('');
        await wizard.addRole({role: 'Author'});
        await wizard.saveAndContinue();
        await wizard.composeAndSend(`Invitation${tag}`);

        // The newcomer's mailbox: "Dear Aline Encre," (Side effects).
        const {acceptUrl, text} = await fetchInvitationEmail(pkpMail, {to: first, marker: `Invitation${tag}`});
        expect(flat(text)).toContain('Dear Aline Encre,');

        // The same step with the manager's screens in French: the English boxes
        // of both names are again open on arrival, beside the French ones
        // (Fields). The wizard is left by typing the address of Users & Roles.
        await access.goto({locale: 'fr_CA'});
        await mgrPage.getByRole('button', {name: 'Inviter à un rôle', exact: true}).click();
        await wizard.searchInAnyLanguage(second);
        await expect(wizard.localeButton('anglais')).toHaveClass(/--isActive/);
        for (const label of ['Prénom', 'Prénom en anglais', 'Nom de famille', 'Nom de famille en anglais']) {
            await expect(wizard.nameField(label)).toBeVisible();
            await expect(wizard.nameField(label)).toHaveValue('');
        }
        await access.goto({locale: 'en'});

        // The newcomer's "Enter details", signed out, the screens in English:
        // the "English" button too, the French names there and the English
        // boxes, open, empty (Fields, accept wizard).
        const accept = new AcceptInvitationWizard(page);
        await accept.open(acceptUrl.replace(new RegExp(`/${tag}/(fr_CA/)?`), `/${tag}/en/`));
        await expect(accept.stepHeading('Create OMP account')).toBeVisible();
        await accept.submitAccount({username: `acc${tag}`, password: `Password${tag}`});
        await expect(accept.stepHeading('Enter details')).toBeVisible();
        await expect(accept.localeButton('English')).toBeVisible();
        await expect(accept.nameBox('givenName', 'fr_CA')).toHaveValue('Aline');
        await expect(accept.nameBox('familyName', 'fr_CA')).toHaveValue('Encre');
        for (const field of ['givenName', 'familyName']) {
            await expect(accept.nameBox(field, 'en')).toBeVisible();
            await expect(accept.nameBox(field, 'en')).toHaveValue('');
        }

        // "Save and continue" with the French names alone: the review opens;
        // its Edit button shows the English boxes holding the same names.
        await accept.chooseCountryAndContinue('Canada');
        await expect(accept.stepHeading('Review & create account')).toBeVisible();
        await accept.editButton.click();
        await expect(accept.stepHeading('Enter details')).toBeVisible();
        await expect(accept.nameBox('givenName', 'en')).toHaveValue('Aline');
        await expect(accept.nameBox('familyName', 'en')).toHaveValue('Encre');
        await expect(accept.nameBox('givenName', 'fr_CA')).toHaveValue('Aline');

        // Control: accepted with nothing changed, the newcomer's row under
        // Current Users, in English, reads the name typed in French alone.
        await accept.footerButton('Save and continue').click();
        await expect(accept.stepHeading('Review & create account')).toBeVisible();
        await accept.accept();
        await access.goto({locale: 'en'});
        await access.searchUsers(first);
        await expect(access.userRow(first)).toHaveCount(1);
        await expect(access.userRow(first)).toContainText('Aline Encre');
    });

    test('S14: a removed role is taken again', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        testInfo.setTimeout(240_000);
        const tag = makeTag(testInfo, 'u6s14');
        const recipient = `rcpt${tag}@mail.test`;
        const marker = `Invitation${tag}`;
        const memberName = `Mem${tag} Returning`;
        const role = 'Series editor';
        const {path, manager} = await seedPress(ompApi, tag, [
            {
                username: `usr${tag}`,
                roles: ['sectionEditor', 'author', 'reader'],
                email: recipient,
                givenName: `Mem${tag}`,
                familyName: 'Returning',
            },
        ]);

        const mgrPage = await (await asUser(manager)).newPage();
        const access = new UsersAccessPage(mgrPage, path);
        const wizard = new SendInvitationWizard(mgrPage);
        const pages = new MastheadPages(page, path);

        // Two roles removed: both rows stay, ended today, "Appear on the
        // masthead" still in their selects (Rule 13).
        await access.goto();
        await access.openUserEdit(`Mem${tag}`);
        const editUrl = mgrPage.url();
        for (const removed of [role, 'Author']) {
            await wizard.pressRemoveRole(removed);
            await wizard.confirmRemoveRole(removed);
        }
        for (const removed of [role, 'Author']) {
            await wizard.expectRemoved(removed);
            await expect(wizard.mastheadSelect(removed).locator('option:checked')).toHaveText(APPEAR);
        }

        // "Editorial History", signed out: the member under Series Editor, the
        // role the masthead lists, and nowhere else, so not under Author.
        await pages.gotoHistory();
        await expect(pages.memberUnder(role, memberName)).toHaveCount(1);
        await expect(pages.memberUnder('Author', memberName)).toHaveCount(0);
        await expect(pages.memberLines(memberName)).toHaveCount(1);

        // "Select a new role" on the Edit page offers both again, and not
        // Reader, still held (Rule 13d); Series Editor chosen and sent.
        const newRow = await wizard.addEmptyRow();
        await expect(wizard.rowRoleOption(newRow, role)).toHaveCount(1);
        await expect(wizard.rowRoleOption(newRow, 'Author')).toHaveCount(1);
        await expect(wizard.rowRoleOption(newRow, 'Reader')).toHaveCount(0);
        await wizard.fillRow(newRow, {role});
        await wizard.saveAndContinue();
        await wizard.composeAndSend(marker);
        const {acceptUrl} = await fetchInvitationEmail(pkpMail, {to: recipient, marker});

        // The member accepts, signed out: a dialog announces the new role
        // (Rule 8).
        const accept = new AcceptInvitationWizard(page);
        await accept.open(acceptUrl);
        await expect(accept.stepHeading('Review & create account')).toBeVisible();
        await accept.accept();

        // Two rows for one role on the member's Edit page: the ended one and a
        // current one, each with its own masthead select (Rule 13d).
        await mgrPage.goto(editUrl);
        await expect(wizard.currentRoleRow(role)).toHaveCount(2);
        const ended = wizard.endedRow(role);
        const current = wizard.activeRow(role);
        await expect(ended).toHaveCount(1);
        await expect(current).toHaveCount(1);
        await expect(wizard.endDateCell(current)).toHaveText('---');
        await expect(wizard.mastheadSelect(ended).locator('option:checked')).toHaveText(APPEAR);
        await expect(wizard.mastheadSelect(current).locator('option:checked')).toHaveText(APPEAR);

        // The two public pages, signed out: the masthead lists the member by
        // the current row, the history by the ended one (Rule 13d).
        await pages.gotoMasthead();
        await expect(pages.memberUnder(role, memberName)).toHaveCount(1);
        await pages.gotoHistory();
        await expect(pages.memberUnder(role, memberName)).toHaveCount(1);

        // The ended row's masthead select: the change takes effect at once, and
        // the member is emailed (Rule 13).
        await wizard.pickMasthead(ended, 'false');
        await wizard.confirmMasthead();
        await expect(wizard.mastheadSelect(ended).locator('option:checked')).toHaveText(NOT_APPEAR);
        const notice = await fetchNotice(pkpMail, {to: recipient, subject: MASTHEAD_SUBJECT});
        expect(notice).toContain(`for the role ${role}`);
        expect(notice).toContain(`New setting: ${NOT_APPEAR}`);

        // Control: the history no longer lists the member, while the masthead
        // still does, the current row's choice untouched (Rule 13d).
        await pages.gotoHistory();
        await expect(pages.memberLines(memberName)).toHaveCount(0);
        await pages.gotoMasthead();
        await expect(pages.memberUnder(role, memberName)).toHaveCount(1);
        await expect(wizard.mastheadSelect(current).locator('option:checked')).toHaveText(APPEAR);
    });

    test('S15: an invitation with two roles, one from a past day and one from a later day', async ({ompApi, asUser, pkpMail, page}, testInfo) => {
        testInfo.setTimeout(240_000);
        const tag = makeTag(testInfo, 'u6s15');
        const recipient = `rcpt${tag}@mail.test`;
        const marker = `Invitation${tag}`;
        const pastDay = '2026-10-01';
        const laterDay = dayFromToday(60);
        const [firstRole, secondRole, thirdRole] = ['Copyeditor', 'Proofreader', 'Editorial Board Member'];
        const {path, manager} = await seedPress(ompApi, tag, [
            {
                username: `usr${tag}`,
                roles: ['author'],
                email: recipient,
                givenName: `Mem${tag}`,
                familyName: 'Dated',
            },
        ]);
        const mgrPage = await (await asUser(manager)).newPage();

        // The first role row: Copyeditor from a day in the past.
        const {access, wizard} = await searchMember(mgrPage, {contextPath: path, email: recipient});
        await wizard.addRole({role: firstRole, startDate: pastDay});

        // The second: its list holds the first role, which cannot be picked
        // (Fields); Proofreader, 60 days ahead, not on the masthead; sent.
        const secondRow = await wizard.addEmptyRow();
        await expect(wizard.rowRoleOption(secondRow, firstRole)).toHaveCount(1);
        await expect(wizard.rowRoleOption(secondRow, firstRole)).toBeDisabled();
        await expect(wizard.rowRoleOption(secondRow, secondRole)).toBeEnabled();
        await wizard.fillRow(secondRow, {role: secondRole, startDate: laterDay, masthead: NOT_APPEAR});
        await wizard.saveAndContinue();
        await wizard.composeAndSend(marker);

        // The member's mailbox: Author held, both offered roles below, each
        // with the date typed (Side effects; Rule 8).
        const mail = await fetchInvitationEmail(pkpMail, {to: recipient, marker});
        expect(mail.text.indexOf('Newly assigned roles')).toBeGreaterThan(mail.text.indexOf('Already assigned roles'));
        const roles = emailRoles(mail.text);
        expect(roles.held.map((r) => r.role)).toEqual(['Author']);
        expect(roles.offered).toHaveLength(2);
        expect(roles.offered).toEqual(
            expect.arrayContaining([
                {role: firstRole, from: `Starting from ${pastDay}`, masthead: willAppear(path, firstRole)},
                {role: secondRole, from: `Starting from ${laterDay}`, masthead: willNotAppear(path, secondRole)},
            ]),
        );

        // The accept page, signed out: both roles with the dates typed
        // (Rule 8); accepted.
        const accept = new AcceptInvitationWizard(page);
        await accept.open(mail.acceptUrl);
        await expect(accept.stepHeading('Review & create account')).toBeVisible();
        await expect(accept.reviewRoleRow(firstRole)).toContainText(pastDay);
        await expect(accept.reviewRoleRow(secondRole)).toContainText(laterDay);
        await accept.accept();

        // The member's Edit page: the first role from today, the day of
        // accepting, the second from the later day typed (Rule 8).
        await access.goto();
        await access.openUserEdit(`Mem${tag}`);
        await expect(wizard.startDateCell(wizard.currentRoleRow(firstRole))).toHaveText(today());
        await expect(wizard.startDateCell(wizard.currentRoleRow(secondRole))).toHaveText(laterDay);

        // The next invitation: its email lists Author and the first role as
        // held, and not the second, which has not started (Side effects). The
        // app gives the two held roles no order.
        await sendExistingUserInvitation(mgrPage, {
            contextPath: path,
            email: recipient,
            role: thirdRole,
            subject: `${marker}next`,
        });
        const next = emailRoles((await fetchInvitationEmail(pkpMail, {to: recipient, marker: `${marker}next`})).text);
        expect(next.held.map((r) => r.role).sort()).toEqual(['Author', firstRole]);
        expect(next.offered.map((r) => r.role)).toEqual([thirdRole]);

        // Control: the member's row under Current Users does show the second
        // role, with its later date, beside the two others with today's
        // (Rule 8, Side effects).
        await access.goto();
        await access.searchUsers(`Mem${tag}`);
        const row = access.userRow(`Mem${tag}`);
        await expect(row).toHaveCount(1);
        for (const shown of ['Author', firstRole, secondRole, today(), laterDay]) {
            await expect(row).toContainText(shown);
        }
        await expect(row).not.toContainText(pastDay);
    });

    test('S16: the masthead choice follows the press\'s masthead settings', async ({ompApi, asUser, pkpMail}, testInfo) => {
        testInfo.setTimeout(240_000);
        const tag = makeTag(testInfo, 'u6s16');
        const marker = `Invitation${tag}`;
        const invitee = (letter) => `rcpt${tag}${letter}@mail.test`;
        // Three presses of one Press Manager: a new press's masthead settings,
        // "Enable listing of reviewers on the masthead" ticked, and "Present a
        // masthead based on user enrollments" unticked.
        const {path, manager} = await seedPress(ompApi, tag);
        const reviewersPath = `${tag}r`;
        const noEnrollmentPath = `${tag}n`;
        const users = [{username: manager, roles: ['manager']}];
        await ompApi.createContext({tag: reviewersPath, enableEnrollmentMastheadReviewers: true, users});
        await ompApi.createContext({tag: noEnrollmentPath, enableEnrollmentMasthead: false, users});

        const mgrPage = await (await asUser(manager)).newPage();
        const startingToday = `Starting from ${today()}`;
        /** Send the open wizard's row and return the roles its email offers. */
        const sendAndReadOffer = async (wizard, email, letter) => {
            await wizard.saveAndContinue();
            await wizard.composeAndSend(`${marker}${letter}`);
            const {text} = await fetchInvitationEmail(pkpMail, {to: email, marker: `${marker}${letter}`});
            return emailRoles(text).offered;
        };
        /** Pick External Reviewer: the fixed text stands where the select was. */
        const pickReviewer = async (wizard, fixedText) => {
            const row = wizard.newRoleRows().first();
            await expect(wizard.rowMastheadSelect(row)).toHaveCount(1);
            await wizard.fillRow(row, {role: 'External Reviewer', masthead: null});
            await expect(wizard.rowMastheadSelect(row)).toHaveCount(0);
            await expect(row.getByRole('cell', {name: fixedText, exact: true})).toBeVisible();
        };

        // A Reviewer on the new press: "Does not appear on the masthead"
        // (Fields), and the email has "Starting from {date}" alone for the role
        // (Side effects).
        let {wizard} = await searchNewUser(mgrPage, {contextPath: path, email: invitee('a')});
        await pickReviewer(wizard, NOT_APPEAR);
        expect(await sendAndReadOffer(wizard, invitee('a'), 'a')).toEqual([
            {role: 'External Reviewer', from: startingToday, masthead: null},
        ]);

        // A Reviewer on the press that lists its reviewers: "Appear on the
        // masthead", and the email says so.
        ({wizard} = await searchNewUser(mgrPage, {contextPath: reviewersPath, email: invitee('b')}));
        await pickReviewer(wizard, APPEAR);
        expect(await sendAndReadOffer(wizard, invitee('b'), 'b')).toEqual([
            {
                role: 'External Reviewer',
                from: startingToday,
                masthead: willAppear(reviewersPath, 'External Reviewer'),
            },
        ]);

        // The press whose masthead is not based on enrollments: no "Press
        // Masthead" column and no choice asked (the control below shows both);
        // the email has "Starting from {date}" alone.
        ({wizard} = await searchNewUser(mgrPage, {contextPath: noEnrollmentPath, email: invitee('c')}));
        await expect(mgrPage.getByRole('columnheader', {name: 'Start Date', exact: true})).toBeVisible();
        await expect(wizard.mastheadColumn).toHaveCount(0);
        const row = wizard.newRoleRows().first();
        await wizard.fillRow(row, {role: 'Series editor', masthead: null});
        await expect(wizard.rowMastheadSelect(row)).toHaveCount(0);
        await expect(row).not.toContainText(/on the masthead/);
        expect(await sendAndReadOffer(wizard, invitee('c'), 'c')).toEqual([
            {role: 'Series editor', from: startingToday, masthead: null},
        ]);

        // Control: the same role on the new press: the column is there with its
        // select, blank; "Appear on the masthead" chosen, the email says so.
        ({wizard} = await searchNewUser(mgrPage, {contextPath: path, email: invitee('d')}));
        await expect(wizard.mastheadColumn).toBeVisible();
        await wizard.fillRow(row, {role: 'Series editor', masthead: null});
        await expect(wizard.rowMastheadSelect(row)).toHaveValue('');
        await wizard.rowMastheadSelect(row).selectOption({label: APPEAR});
        expect(await sendAndReadOffer(wizard, invitee('d'), 'd')).toEqual([
            {role: 'Series editor', from: startingToday, masthead: willAppear(path, 'Series editor')},
        ]);
    });
});
