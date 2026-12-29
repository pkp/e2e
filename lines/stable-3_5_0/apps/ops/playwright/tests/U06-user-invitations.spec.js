// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U06-user-invitations.spec.js
 *
 * User invitations — OPS suite, one test per canonical scenario the spec runs
 * on OPS (scenarios 1–8 and 10–16 in OPS vocabulary — preprint server,
 * Preprint Server Manager, Moderator as the offered role, "Create OPS
 * account" / "Accept And Continue to OPS" — plus the OPS-only scenario 9).
 * Spec: lines/stable-3_5_0/docs/specs/U06-user-invitations.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of the rest): A2, A3, A4, A7, A8, A9, A11, A12, A13, A14, A15, A17,
 * A18, A19, A20, A21.
 * OPS1 is S9's subject, asserted as an absence with a positive control.
 *
 * Every test but S9 seeds its own scratch preprint server (S1, S6, S12 and
 * S16 two; publicknowledge and the seeded roster stay untouched; S9 only
 * browses); Mailpit assertions are scoped by unique throwaway recipient
 * addresses carrying app + test in the tag, plus a subject marker or the
 * app's own subject. "Today" is computed in the process's zone; the suite
 * runs with TZ=UTC, the PHP servers' clock (the start date the wizard stamps
 * is compared to it).
 */
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {SiteAccessTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    UsersRolesPage,
    SendInvitationWizard,
    AcceptInvitationWizard,
    InvitationUnavailablePage,
    DeclineInvitationPage,
    MastheadPages,
} = require('../pages/UserInvitationPages.js');

const ROLE = 'Moderator'; // the offered role on OPS (fn-s)
const MASTHEAD_SHOW = 'Appear on the masthead';
const MASTHEAD_HIDE = 'Does not appear on the masthead';
const ORCID_ID = 'https://sandbox.orcid.org/0000-0002-1825-0097'; // fn-s, the sandbox example
const ROLE_ENDED_SUBJECT = 'You have been removed from a role';
const MASTHEAD_SUBJECT = 'Your journal masthead visibility has been updated';
/** Site Access Options: the server closed to registrations. */
const SERVER_REGISTERS = 'The Server Manager will register all user accounts.';

/** A literal string as a RegExp source. */
function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

/** Unique per-run tag: alphanumeric, carries app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u6${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Today as YYYY-MM-DD in the process's zone (native date input format; TZ=UTC). */
function today() {
    return new Intl.DateTimeFormat('en-CA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());
}

/** The day `days` from today, as the Start Date box takes it. */
function dayFromToday(days) {
    return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Text on one line, for a read across line breaks. */
const flat = (text) => text.replace(/\s+/g, ' ').trim();

/**
 * The "Enter details" step's own text, without the list of steps above it:
 * after a reload that list leaves "Search User" unticked (finding T-ops-2).
 */
const stepText = (detailsText) => detailsText.slice(detailsText.indexOf('STEP 2'));

/** The name a scratch server is given by default. */
const serverName = (path) => `Scratch context ${path}`;

/** The emailed sentence of a masthead choice (its "a" before every role is A7's). */
const willAppear = (path, role) => `Your name will appear in the ${serverName(path)}'s masthead as a ${role}.`;
const willNotAppear = (path, role) => `Your name will not appear in ${serverName(path)}'s masthead as a ${role}.`;

/**
 * Seed a scratch preprint server with a throwaway manager (+ extra users,
 * + further context keys such as `orcid`). Seeded users get the email
 * `<username>@mail.test` and the password username-doubled, so asUser() works.
 */
async function seedServer(pkpApi, tag, extraUsers = [], contextKeys = {}) {
    const manager = `mgr${tag}`;
    await pkpApi.createContext({
        tag,
        ...contextKeys,
        users: [{username: manager, roles: ['manager']}, ...extraUsers],
    });
    return {path: tag, manager};
}

/**
 * "Invite to a role" from Users & Roles and "Search User": `existing: true`
 * expects the searched address to resolve to an account (details shown
 * read-only); otherwise the miss, and the newcomer form with the address in
 * its Email field. Returns the wizard on "Enter details".
 */
async function searchPerson(managerPage, path, {search, existing = false}) {
    const users = new UsersRolesPage(managerPage, path);
    await users.goto();
    await users.inviteToRoleButton.click();
    const wizard = new SendInvitationWizard(managerPage);
    await wizard.expectSearchStep();
    await wizard.searchAndContinue(search);
    if (existing) {
        await expect(wizard.userFoundMessage).toBeVisible();
    } else {
        await expect(wizard.userNotFoundMessage).toBeVisible();
        await expect(wizard.emailField).toHaveValue(search);
    }
    return wizard;
}

/**
 * Drive the send wizard from Users & Roles as the (already signed-in) manager
 * page through the "Invitation Sent" dialog. No `givenName` leaves a
 * newcomer's name boxes empty. Returns the "Enter details" step's text and
 * the compose step's body as shown at send time.
 */
async function sendInvitation(managerPage, path, {search, role = ROLE, subject, givenName, existing = false}) {
    const wizard = await searchPerson(managerPage, path, {search, existing});
    if (givenName) {
        await wizard.fillGivenName(givenName);
    }
    const detailsText = await wizard.readDetailsStep();
    // The new role row's masthead select starts blank (Fields).
    await expect(wizard.newRoleMastheadSelect(0)).toHaveValue('');
    await wizard.fillNewRoleRow(0, {role, dateStart: today(), masthead: MASTHEAD_SHOW});
    const body = await composeAndSend(wizard, subject);
    return {wizard, detailsText, body};
}

/** From a filled "Enter details" to the "Invitation Sent" dialog; returns the compose step's body. */
async function composeAndSend(wizard, subject) {
    await wizard.saveAndContinueButton.click();
    await wizard.setSubject(subject);
    const body = await wizard.readBody();
    await wizard.sendAndAwaitConfirmation();
    return body;
}

/**
 * Fetch the invitation email (scoped by recipient + subject marker) and pull
 * both links, the sender, the subject and the plain-text body.
 */
async function invitationLinks(pkpMail, {to, contains}) {
    const summary = await pkpMail.find({to, contains});
    const full = await pkpMail.fullMessage(summary.ID);
    const acceptUrl = pkpMail.extractLink(full.HTML, 'Accept Invitation');
    const declineUrl = pkpMail.extractLink(full.HTML, 'Decline Invitation');
    expect(acceptUrl, 'invitation email must carry the accept link').toContain('/invitation/accept');
    expect(declineUrl, 'invitation email must carry the decline link').toContain('/invitation/decline');
    return {
        acceptUrl,
        declineUrl,
        html: full.HTML,
        text: full.Text.replace(/\s+/g, ' '),
        roles: emailRoles(full.Text),
        words: emailWords(full.Text),
        subject: full.Subject,
        from: full.From,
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
        .map(flat)
        .filter((line) => line && !/^-+$/.test(line) && !/^\d+\.$/.test(line));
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
function emailWords(text) {
    return flat(text.replace(/\( https?:\/\/\S+ \)/g, ' ').replace(/^\s*(-+|\d+\.)\s*$/gm, ' '));
}

/** An email the app sends a member by itself, by its subject (and a phrase of its text), on one line. */
async function fetchNotice(pkpMail, {to, subject, contains}) {
    const full = await pkpMail.fullMessage((await pkpMail.find({to, subject, contains})).ID);
    expect(full.Subject).toBe(subject);
    return flat(full.Text);
}

/** Sign in afresh (no cached session) on the visitor page and land signed in. */
async function signInFresh(page, username, password) {
    await page.context().clearCookies();
    const login = new LoginPage(page);
    await login.goto();
    await login.signIn(username, password);
}

test.describe('user invitations', () => {
    test('S1: manager invites a newcomer to a role', {tag: '@smoke'}, async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const subject = `Invitation${tag}`;
        // The Section Editor key seeds a Moderator on a preprint server; OPS
        // has no Editor role, so the Editor bullet has no OPS run (fn-s).
        const moderator = `mod${tag}`;
        const {path, manager} = await seedServer(pkpApi, tag, [{username: moderator, roles: ['sectionEditor']}]);
        // A second scratch server with a throwaway Author, whose address is
        // a miss on the first.
        const outsider = `oth${tag}`;
        const outsiderEmail = `${outsider}@mail.test`;
        await pkpApi.createContext({tag: `${tag}b`, users: [{username: outsider, roles: ['author']}]});

        const managerPage = await (await asUser(manager)).newPage();
        const questions = recordBrowserDialogs(managerPage);
        const users = new UsersRolesPage(managerPage, path);
        const wizard = new SendInvitationWizard(managerPage);

        // "Cancel" on "Search User": Users & Roles is back, no question asked
        // in the page (it would keep the wizard open) or by the browser
        // (Rule 15; the "Cancel" on "Enter details" below is the control).
        await users.goto();
        await users.inviteToRoleButton.click();
        await wizard.expectSearchStep();
        await wizard.cancelButton.click();
        await users.expectOpen();
        expect(questions.messages).toEqual([]);

        // "Search User" left empty: refused, the step stays (Fields).
        await users.inviteToRoleButton.click();
        await wizard.expectSearchStep();
        const searches = wizard.trackSearches();
        await wizard.searchUserButton.click();
        await expect(wizard.searchEmptyError).toBeVisible();
        await expect(wizard.searchHeading).toBeVisible();
        await expect(wizard.searchInput).toHaveValue('');

        // Enter in the search box: nothing happens, the step stays. The
        // button's own search just after is the one search the page sends in
        // all, which bounds what Enter did (Fields).
        await wizard.searchInput.fill(outsiderEmail);
        await wizard.searchInput.press('Enter');
        await expect(wizard.searchHeading).toBeVisible();
        await expect(wizard.searchInput).toHaveValue(outsiderEmail);
        await expect(wizard.userNotFoundMessage).toHaveCount(0);

        // An account of another server: a miss, that address in the Email
        // field, as for a newcomer (Fields).
        await wizard.searchUserButton.click();
        await expect(wizard.userNotFoundMessage).toBeVisible();
        await expect(wizard.detailsHeading).toBeVisible();
        await expect(wizard.emailField).toHaveValue(outsiderEmail);
        await expect(wizard.nameBox('Given Name')).toHaveValue('');
        expect(searches).toHaveLength(1);

        // The browser's own Back on "Enter details": once, only the address
        // changes; twice, Users & Roles opens (Rule 15a).
        await expect(managerPage).toHaveURL(/\/invitation\/create\/userRoleAssignment#userDetails$/);
        await managerPage.goBack();
        await expect(managerPage).toHaveURL(/\/invitation\/create\/userRoleAssignment$/);
        await expect(wizard.detailsHeading).toBeVisible();
        await expect(wizard.emailField).toHaveValue(outsiderEmail);
        await expect(wizard.searchHeading).toHaveCount(0);
        await managerPage.goBack();
        await users.expectOpen();

        // An address with no dot after the "@": "Enter details" opens with its
        // Email field empty (Fields; the address above is the control).
        await users.inviteToRoleButton.click();
        await wizard.expectSearchStep();
        await wizard.searchAndContinue(`new${tag}@localhost`);
        await expect(wizard.userNotFoundMessage).toBeVisible();
        await expect(wizard.emailField).toHaveValue('');

        // "Cancel" on "Enter details", nothing typed there: the question and
        // its two buttons; "Go Back" keeps the step (Rule 15).
        await wizard.openCancelDialog();
        await expect(
            wizard.cancelDialog.getByRole('heading', {name: 'Cancel Invitation', exact: true})
        ).toBeVisible();
        await expect(wizard.cancelInviteButton).toBeVisible();
        await expect(wizard.goBackButton).toBeVisible();
        await wizard.goBack();
        await expect(wizard.detailsHeading).toBeVisible();

        // A reload of "Enter details": an empty "Search User", no question
        // (Rule 15a).
        await managerPage.reload();
        await wizard.expectSearchStep();
        await expect(wizard.searchHeading).toBeVisible();
        await expect(wizard.searchInput).toHaveValue('');
        await expect(wizard.detailsHeading).toHaveCount(0);
        expect(questions.messages).toEqual([]);

        // "Search User": an address no account uses; the wizard answers that
        // the user has no role here and moves to "Enter details", the
        // address already in its Email field.
        await wizard.searchAndContinue(recipient);
        await expect(wizard.userNotFoundMessage).toBeVisible();
        await expect(wizard.emailField).toHaveValue(recipient);

        // "Enter details": Given Name Nova; the role row's masthead select
        // starts blank once the offered role is picked; a preprint server's
        // role select offers no reviewer role (the Moderator is the control).
        await wizard.fillGivenName('Nova');
        const firstDetails = await wizard.readDetailsStep();
        await expect(wizard.newRoleOption(0, ROLE)).toHaveCount(1);
        await expect(wizard.newRoleSelect(0).locator('option').filter({hasText: /review/i})).toHaveCount(0);
        await wizard.newRoleSelect(0).selectOption({label: ROLE});
        await expect(wizard.newRoleMastheadSelect(0)).toHaveValue('');
        await wizard.newRoleStartDate(0).fill(today());
        await wizard.newRoleMastheadSelect(0).selectOption({label: MASTHEAD_SHOW});
        await wizard.saveAndContinueButton.click();

        // "Find Template" on the compose step: the list holds the invitation's
        // own template alone; "Password" finds others; picking one replaces
        // the subject and the body at once, with no question; with the box
        // cleared, the invitation's own brings both back (Fields).
        await wizard.composeReady();
        await expect(wizard.bodyEditor).toContainText('Accept Invitation');
        const body = await wizard.readBody();
        const ownSubject = await wizard.subjectInput.inputValue();
        await expect(wizard.templateButtons).toHaveCount(1);
        await expect(wizard.templateButtons).toContainText('User Invited to Role Notification');
        await wizard.findTemplateField.pressSequentially('Password');
        await expect(wizard.templateButton('Password Reset Confirm')).toBeVisible();
        await wizard.templateButton('Password Reset Confirm').click();
        await expect(wizard.subjectInput).toHaveValue('Password Reset Confirmation');
        await expect(wizard.bodyEditor).toContainText('We have received a request to reset your password');
        await expect(wizard.bodyEditor).not.toContainText('Accept Invitation');
        await expect(managerPage.getByRole('dialog')).toHaveCount(0);
        await wizard.findTemplateField.fill('');
        await expect(wizard.templateButtons).toHaveCount(1);
        await wizard.templateButton('User Invited to Role Notification').click();
        await expect(wizard.subjectInput).toHaveValue(ownSubject);
        await expect.poll(async () => flat(await wizard.bodyEditor.innerText())).toBe(flat(body));

        // The compose step: the subject marker; "Invite user to the role"
        // shows "Invitation Sent", whose sentence names the address searched
        // and the app (Rule 15).
        await wizard.setSubject(subject);
        await wizard.sendAndAwaitConfirmation();
        await expect(wizard.sentDialog).toContainText(wizard.sentMessage(recipient));

        // "View All Users": the browser returns to Users & Roles, where the
        // Invitations table shows the row as "Invited {date}" (Rule 15).
        await wizard.pressViewAllUsers();
        await expect(users.invitationsCountHeading(1)).toBeVisible();
        const row = users.invitationRow(recipient);
        await expect(row).toBeVisible();
        await expect(row).toContainText(`Invited ${today()}`);
        await expect(row).toContainText(ROLE);

        // The recipient's mailbox holds the invitation, sent from the Preprint
        // Server Manager, listing the offered role with its start date and
        // masthead visibility and the accept and decline links (Side effects).
        const links = await invitationLinks(pkpMail, {to: recipient, contains: subject});
        expect(links.from.Address).toBe(`${manager}@mail.test`);
        expect(links.from.Name).toContain(manager);
        expect(links.roles).toEqual({
            held: [],
            offered: [{role: ROLE, from: `Starting from ${today()}`, masthead: willAppear(path, ROLE)}],
        });

        // The greeting opens "Dear Nova,", the Given Name entered on "Enter
        // details" (Side effects).
        expect(links.text).toContain('Dear Nova,');

        // The subject is the marker typed on the compose step and the body
        // that step's text word for word, the two names and the role lines
        // standing in for the codes in curly brackets (Side effects).
        expect(links.subject).toBe(subject);
        expect(body).toMatch(/\{\$rolesAdded\}/i); // the codes stood there unreplaced
        expect(links.words).toBe(
            emailWords(
                body
                    .replace(/\{\$recipientName\}/gi, 'Nova')
                    .replace(/\{\$inviterName\}/gi, links.from.Name)
                    .replace(/\{\$existingRoles\}/gi, '')
                    .replace(
                        /\{\$rolesAdded\}/gi,
                        `Newly assigned roles ${ROLE} Starting from ${today()} ${willAppear(path, ROLE)}`
                    )
            )
        );

        // A second send to the same address: the wizard gives no hint that a
        // pending invitation exists (the "Enter details" step reads exactly as
        // on the first walk, the list of steps aside), and afterwards the Invitations table holds only
        // the newer row (Rule 3). The second email bounds the table read.
        const second = await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        expect(firstDetails).toContain('STEP 2');
        expect(stepText(second.detailsText)).toBe(stepText(firstDetails));
        await expect.poll(() => pkpMail.count({to: recipient, contains: subject})).toBe(2);
        await users.goto();
        await expect(users.invitationsCountHeading(1)).toBeVisible();
        await expect(users.invitationRow(recipient)).toHaveCount(1);
        await expect(users.invitationRow(recipient)).toContainText(`Invited ${today()}`);

        // Control: under Current Users the address has no row, the manager's
        // own row bounding the list read (Rule 9).
        await expect(users.usersTable.getByRole('row').filter({hasText: `${manager}@mail.test`})).toBeVisible();
        await expect(users.usersTable).not.toContainText(recipient);

        // The wizard's own address, typed (Actors row 2). Positive control:
        // the Preprint Server Manager typing it reaches "Search User".
        const typed = new SendInvitationWizard(managerPage);
        await managerPage.goto(typed.createAddress(path));
        await typed.expectSearchStep();

        // Typed by the Moderator, signed in in a browser of their own: the
        // access-denied page, and no wizard.
        const moderatorPage = await (await asUser(moderator)).newPage();
        const barred = new SendInvitationWizard(moderatorPage);
        await moderatorPage.goto(barred.createAddress(path));
        await expect(moderatorPage).toHaveURL(/\/user\/authorizationDenied/);
        await expect(barred.accessDeniedText).toBeVisible();
        await expect(barred.searchInput).toHaveCount(0);

        // Typed in a browser where nobody is signed in: the sign-in screen,
        // and no wizard.
        const visitor = new SendInvitationWizard(page);
        await page.goto(visitor.createAddress(path));
        await expect(page).toHaveURL(/\/login\?source=/);
        await new LoginPage(page).expectForm();
        await expect(visitor.searchInput).toHaveCount(0);
    });

    test('S2: newcomer accepts and gets an account', {tag: '@smoke'}, async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const subject = `Invitation${tag}`;
        const username = `acc${tag}`;
        const password = `Password${tag}`;
        const {path, manager} = await seedServer(pkpApi, tag);

        const managerPage = await (await asUser(manager)).newPage();
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        const links = await invitationLinks(pkpMail, {to: recipient, contains: subject});

        // Signed out, the accept link opens the wizard on "Create OPS account"
        // with no "Verify ORCID iD" step, ORCID being off on this server
        // (Rule 5; the rail's own "Create OPS account" pill is the control).
        const questions = recordBrowserDialogs(page);
        const wizard = new AcceptInvitationWizard(page);
        await wizard.open(links.acceptUrl);
        await expect(wizard.createAccountHeading).toBeVisible();
        await expect(wizard.stepPill('Create OPS account')).toBeVisible();
        await expect(wizard.stepPill('Verify ORCID iD')).toHaveCount(0);
        await expect(page.getByText('Verify ORCID iD')).toHaveCount(0);

        const expectStayed = async () => {
            await expect(wizard.createAccountHeading).toBeVisible();
            await expect(wizard.enterDetailsHeading).toHaveCount(0);
        };

        // "Create OPS account" left empty: only the consent's sentence shows;
        // with the consent ticked, one under each empty box (Fields).
        await wizard.saveAndContinueButton.click();
        await expect(wizard.fieldErrors).toHaveText([
            'Please confirm that you have read and agree to the privacy statement',
        ]);
        await expectStayed();
        await wizard.privacyCheckbox.check();
        await wizard.saveAndContinueButton.click();
        await expect(wizard.usernameError).toHaveText('The username field cannot be null.');
        await expect(wizard.passwordError).toHaveText('The password field cannot be null.');
        await expectStayed();

        // A username that is too long: 33 characters are refused under the
        // field, which keeps them (Fields).
        await wizard.submitAccount({username: 'a'.repeat(33), password});
        await expect(wizard.usernameError).toHaveText('This may not be greater than 32 characters.');
        await expect(wizard.usernameInput).toHaveValue('a'.repeat(33));
        await expectStayed();

        // The Password field states its minimum (six characters on a default
        // install); Pass5 is refused under the field and the step does not
        // advance (Fields, Settings). The accepted password below is the
        // control.
        await expect(wizard.passwordHint).toHaveText(/at least 6 characters long/);
        await wizard.submitAccount({username, password: 'Pass5'});
        await expect(wizard.passwordError).toHaveText('This must be at least 6 characters.');
        await expect(wizard.usernameError).toHaveCount(0);
        await expectStayed();

        // A username already in use, the Preprint Server Manager's: refused
        // under the field, the step stays (Fields, accept wizard).
        await wizard.submitAccount({username: manager, password});
        await expect(wizard.usernameError).toHaveText(
            `There is already an existing user with the username ${manager}. Try another one.`
        );
        await expectStayed();

        // The chosen username retyped: "Enter details" opens (the control
        // for the refusals above). "Cancel" there, then "Cancel
        // Invitation Process": a signed-out newcomer lands on the sign-in
        // screen, and the manager's row still reads "Invited {date}"
        // (Rule 17).
        await wizard.submitAccount({username, password});
        await expect(wizard.enterDetailsHeading).toBeVisible();
        await wizard.openCancelDialog();
        await wizard.cancelProcessButton.click();
        await page.waitForURL(/\/login/, {waitUntil: 'commit'});
        await new LoginPage(page).expectForm();
        const users = new UsersRolesPage(managerPage, path);
        await users.goto();
        await expect(users.invitationsCountHeading(1)).toBeVisible();
        await expect(users.invitationRow(recipient)).toContainText(`Invited ${today()}`);

        // The accept link, reopened: "Create OPS account" with the chosen
        // username still in its box, the Password box empty and the privacy
        // consent unticked (Rule 17; the kept username is the settled
        // read's control).
        const expectAccountStepReopened = async () => {
            await wizard.settled();
            await expect(wizard.createAccountHeading).toBeVisible();
            await expect(wizard.usernameInput).toHaveValue(username);
            await expect(wizard.passwordInput).toHaveValue('');
            await expect(wizard.privacyCheckbox).not.toBeChecked();
        };
        await wizard.open(links.acceptUrl);
        await expectAccountStepReopened();

        // "Privacy Statement" in the consent's label: the server's Privacy
        // Statement opens in the same tab, with no question; the browser's
        // own Back reopens the step, the saved username kept (Fields). The
        // password retyped, the consent ticked, "Save and continue".
        await wizard.privacyStatementLink.click();
        await expect(page).toHaveURL(new RegExp(`/${path}/about/privacy$`));
        await expect(page.getByRole('heading', {name: 'Privacy Statement', level: 1})).toBeVisible();
        expect(page.context().pages()).toHaveLength(1);
        expect(questions.messages).toEqual([]);
        await page.goBack();
        await expectAccountStepReopened();
        await wizard.submitAccount({username, password});

        // "Enter details": Given Name already reads Nova, the name the
        // manager entered (Fields, accept wizard).
        await expect(wizard.enterDetailsHeading).toBeVisible();
        await expect(wizard.givenNameInput).toHaveValue('Nova');

        // The wizard's "Back" on "Enter details", nothing typed there
        // (f-a18): "Create OPS account" with the username, the password and
        // the consent as they were left (Rule 17a). "Save and continue":
        // "Enter details" again; Family Name Quill, Country Canada, "Save
        // and continue".
        await wizard.backButton.click();
        await expect(wizard.createAccountHeading).toBeVisible();
        await expect(wizard.enterDetailsHeading).toHaveCount(0);
        await expect(wizard.usernameInput).toHaveValue(username);
        await expect(wizard.passwordInput).toHaveValue(password);
        await expect(wizard.privacyCheckbox).toBeChecked();
        await wizard.saveAndContinueButton.click();
        await expect(wizard.enterDetailsHeading).toBeVisible();
        await expect(wizard.createAccountHeading).toHaveCount(0);
        await wizard.familyNameInput.fill('Quill');
        await wizard.chooseCountryAndContinue('Canada');

        // Review & create account: the summary shows the chosen username,
        // Canada and the offered role; its Edit button reopens the details
        // step, whose "Save and continue" returns here.
        await expect(wizard.reviewHeading).toBeVisible();
        await expect(wizard.reviewLine('Username')).toHaveText(username);
        await expect(wizard.reviewLine('Country of affiliation')).toHaveText('Canada');
        await expect(wizard.reviewRoleRow(ROLE)).toBeVisible();
        await wizard.editButton.click();
        await expect(wizard.enterDetailsHeading).toBeVisible();
        await expect(wizard.givenNameInput).toBeVisible();
        await wizard.saveAndContinueButton.click();
        await expect(wizard.reviewHeading).toBeVisible();

        // The manager's Invitations row meanwhile: the name saved on "Enter
        // details" beside the invitation's address (Rule 11a).
        await users.goto();
        await expect(users.invitationsCountHeading(1)).toBeVisible();
        await expect(users.invitationRow(recipient)).toContainText('Nova Quill');

        // A reload of "Review & create account": "Create OPS account" with
        // the chosen username in its box (the settled read's control), the
        // Password box empty and the consent unticked (Rule 17a). Retyped
        // and ticked, "Save and continue": "Enter details" holding what that
        // step last saved, Nova, Quill and Canada (Rule 17a);
        // "Save and continue": the review step again.
        await page.reload();
        await expectAccountStepReopened();
        await expect(wizard.reviewHeading).toHaveCount(0);
        await wizard.submitAccount({username, password});
        await expect(wizard.enterDetailsHeading).toBeVisible();
        await expect(wizard.givenNameInput).toHaveValue('Nova');
        await expect(wizard.familyNameInput).toHaveValue('Quill');
        await expect(wizard.selectedCountry()).toHaveText('Canada');
        await wizard.saveAndContinueButton.click();
        await expect(wizard.reviewHeading).toBeVisible();
        await expect(wizard.reviewLine('Username')).toHaveText(username);

        // The browser's own Back on the review: the step stays open, and only
        // the end of the address changes (Rule 17a).
        await expect(page).toHaveURL(/#userCreateReview$/);
        const reviewUrl = page.url();
        await page.goBack();
        await expect(page).not.toHaveURL(reviewUrl);
        expect(page.url().split('#')[0]).toBe(reviewUrl.split('#')[0]);
        await expect(wizard.reviewHeading).toBeVisible();
        await expect(wizard.enterDetailsHeading).toHaveCount(0);

        // "Accept And Continue to OPS": a dialog announces the new role.
        await wizard.acceptAndAwaitConfirmation();
        await wizard.acceptedDialog.getByRole('button', {name: 'View All Submissions'}).click();

        // Spec behavior around A4 (not asserted): wherever the dialog button
        // lands, signing in with the new credentials succeeds.
        await signInFresh(page, username, password);

        // Control: the invitation's row is gone from the manager's Invitations
        // table, beside the account now holding the role (Rule 11).
        await users.goto();
        await expect(users.invitationsCountHeading(0)).toBeVisible();
        await expect(users.invitationRow(recipient)).toHaveCount(0);
        const userRow = users.userRow(recipient);
        await expect(userRow).toBeVisible();
        await expect(userRow).toContainText(ROLE);
    });

    test('S3: existing user accepts an additional role', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const disabled = `dis${tag}`;
        const disabledEmail = `${disabled}@mail.test`;
        const subject = `Invitation${tag}`;
        // Both hold Author and Reader, seeded "Appear on the masthead" (the
        // `masthead` key omitted); the second one's account is disabled.
        const {path, manager} = await seedServer(pkpApi, tag, [
            {username: member, roles: ['author', 'reader']},
            {username: disabled, roles: ['author', 'reader'], disabled: true},
        ]);

        const managerPage = await (await asUser(manager)).newPage();
        const users = new UsersRolesPage(managerPage, path);
        const sendWizard = new SendInvitationWizard(managerPage);
        const expectNoRoleCanBeAdded = async () => {
            await expect(sendWizard.addAnotherRoleButton).toBeVisible();
            await expect(sendWizard.addAnotherRoleButton).toBeDisabled();
            await expect(sendWizard.saveAndContinueButton).toBeVisible();
            await expect(sendWizard.saveAndContinueButton).toBeDisabled();
            await expect(sendWizard.newRoleRows).toHaveCount(0);
        };

        // The disabled user on "Search User": "The user is currently
        // disabled." with the instructions to enable them first; no role row
        // can be added ("Add Another Role" and "Save And Continue" shown but
        // inactive, no new-role row); the Author and the Reader role they
        // hold are listed, each with an active masthead select and an active
        // "Remove Role" (Rule 14).
        await users.goto();
        await users.inviteToRoleButton.click();
        await sendWizard.expectSearchStep();
        await sendWizard.searchAndContinue(disabledEmail);
        await expect(sendWizard.disabledUserHeading).toBeVisible();
        await expect(sendWizard.disabledUserInstructions).toBeVisible();
        await expectNoRoleCanBeAdded();
        for (const role of ['Author', 'Reader']) {
            const row = sendWizard.currentRoleRow(role);
            await expect(sendWizard.mastheadSelect(row)).toBeEnabled();
            await expect(sendWizard.removeRoleButton(row)).toBeEnabled();
        }

        // The disabled user's masthead select, on this path: the change
        // applies at once (Rule 14; the Edit page below reads it back). The
        // email it sends is A9's, not read.
        const disabledAuthorRow = sendWizard.currentRoleRow('Author');
        await sendWizard.chooseMasthead(disabledAuthorRow, MASTHEAD_HIDE);
        await sendWizard.confirmMastheadChange();
        await expect(sendWizard.mastheadChoice(disabledAuthorRow)).toHaveText(MASTHEAD_HIDE);

        // Edit on the disabled user's row, Users & Roles reached by typing
        // its address: the same warning above their details and current
        // roles, the same two inactive buttons, the Author row as just
        // changed (Rule 14; the Reader row is the control).
        await users.goto();
        await users.openUserEdit(disabledEmail);
        await sendWizard.expectAbove(sendWizard.disabledUserHeading, sendWizard.emailAddressHeading);
        await sendWizard.expectAbove(sendWizard.disabledUserHeading, disabledAuthorRow);
        await expect(sendWizard.disabledUserInstructions).toBeVisible();
        await expect(managerPage.getByText(disabledEmail)).toBeVisible();
        await expectNoRoleCanBeAdded();
        await expect(sendWizard.mastheadChoice(disabledAuthorRow)).toHaveText(MASTHEAD_HIDE);
        await expect(sendWizard.mastheadChoice(sendWizard.currentRoleRow('Reader'))).toHaveText(MASTHEAD_SHOW);

        // The disabled user's "Remove Role", on this path: the Reader row
        // stays as ended today, the two buttons still inactive (Rules 13,
        // 14). Its email is A9's too, not read.
        await sendWizard.pressRemoveRole(sendWizard.currentRoleRow('Reader'));
        await sendWizard.confirmRemoveRole('Reader');
        await expectNoRoleCanBeAdded();

        // The member's address in capitals: a miss, "Enter details" with that
        // address in its Email field, as for a newcomer (Fields).
        await searchPerson(managerPage, path, {search: memberEmail.toUpperCase()});
        await expect(sendWizard.nameBox('Given Name')).toHaveValue('');
        await expect(sendWizard.currentRoleRow('Author')).toHaveCount(0);

        // "Search User" for the enabled member: the wizard confirms the user
        // exists and shows their details read-only, without the disabled
        // warning (the control for the two reads above).
        await searchPerson(managerPage, path, {search: memberEmail, existing: true});
        await expect(managerPage.getByText(memberEmail)).toBeVisible();
        // Read-only: no editable personal fields for an existing user.
        await expect(sendWizard.emailAddressHeading).toBeVisible();
        await expect(managerPage.getByLabel(/^Given Name/)).toHaveCount(0);
        await expect(sendWizard.emailField).toHaveCount(0);
        await expect(sendWizard.disabledUserHeading).toHaveCount(0);

        // The held roles on "Enter details": Author and Reader listed above
        // the new-role row, each with a masthead select (on "Appear on the
        // masthead") and "Remove Role" (Rule 13a); "Select a new role" offers
        // neither (Fields; the Moderator is the control).
        const authorRow = sendWizard.currentRoleRow('Author');
        await expect(sendWizard.newRoleRows).toHaveCount(1);
        await expect(sendWizard.addAnotherRoleButton).toBeEnabled();
        await expect(sendWizard.saveAndContinueButton).toBeEnabled();
        for (const role of ['Author', 'Reader']) {
            const row = sendWizard.currentRoleRow(role);
            await sendWizard.expectAbove(row, sendWizard.newRoleRows.first());
            await expect(sendWizard.mastheadSelect(row)).toHaveValue('true');
            await expect(sendWizard.mastheadChoice(row)).toHaveText(MASTHEAD_SHOW);
            await expect(sendWizard.removeRoleButton(row)).toBeVisible();
        }
        await expect(sendWizard.newRoleOption(0, ROLE)).toHaveCount(1);
        await expect(sendWizard.newRoleOption(0, 'Author')).toHaveCount(0);
        await expect(sendWizard.newRoleOption(0, 'Reader')).toHaveCount(0);

        // The page's own masthead saves, counted to bound "nothing changed".
        const mastheadSaves = [];
        managerPage.on('request', (r) => {
            if (r.url().includes('/masthead/')) {
                mastheadSaves.push(r.url());
            }
        });

        // "Cancel" on the confirmation: the select is back on "Appear on the
        // masthead" and nothing changed: no save was sent (Rule 13a). The
        // "Confirm" below, sending one, is the control.
        await sendWizard.chooseMasthead(authorRow, MASTHEAD_HIDE);
        await sendWizard.cancelMastheadChange();
        await expect(sendWizard.mastheadSelect(authorRow)).toHaveValue('true');
        await expect(sendWizard.mastheadChoice(authorRow)).toHaveText(MASTHEAD_SHOW);
        expect(mastheadSaves).toHaveLength(0);

        // "Confirm": the change applies at once (one save sent, the select on
        // the new choice), and the member is emailed (Rule 13a, Side effects).
        await sendWizard.chooseMasthead(authorRow, MASTHEAD_HIDE);
        await sendWizard.confirmMastheadChange();
        expect(mastheadSaves).toHaveLength(1);
        await expect(sendWizard.mastheadSelect(authorRow)).toHaveValue('false');
        const mastheadNotice = await fetchNotice(pkpMail, {to: memberEmail, subject: MASTHEAD_SUBJECT});
        expect(mastheadNotice).toContain('for the role Author');
        expect(mastheadNotice).toContain(`New setting: ${MASTHEAD_HIDE}`);

        // "Remove Role" on the Reader row with the new-role row filled in: the
        // role ends at once, the new-role row keeps what it holds, and the
        // member is emailed (Rule 13a, Side effects).
        await sendWizard.fillNewRoleRow(0, {role: ROLE, dateStart: today(), masthead: MASTHEAD_SHOW});
        await sendWizard.pressRemoveRole(sendWizard.currentRoleRow('Reader'));
        await sendWizard.confirmRemoveRole('Reader');
        await expect(sendWizard.newRoleRows).toHaveCount(1);
        await expect(sendWizard.newRoleSelect(0).locator('option:checked')).toHaveText(ROLE);
        await expect(sendWizard.newRoleStartDate(0)).toHaveValue(today());
        await expect(sendWizard.newRoleMastheadSelect(0)).toHaveValue('true');
        expect(await fetchNotice(pkpMail, {to: memberEmail, subject: ROLE_ENDED_SUBJECT})).toContain(
            'the role of Reader'
        );

        // Leaving without sending, by typing the Users & Roles address: no
        // question is asked and the Invitations table gains no row (Rule 15);
        // Edit on the member's row shows "Does not appear on the masthead" on
        // the Author row and "User Removed From Role" on the Reader row: both
        // changes stay though nothing was sent (Rule 13a).
        const questions = recordBrowserDialogs(managerPage);
        await users.goto();
        questions.stop();
        expect(questions.messages).toEqual([]);
        await expect(users.invitationsCountHeading(0)).toBeVisible();
        await expect(users.userRow(memberEmail)).toBeVisible();
        await expect(users.invitationRow(memberEmail)).toHaveCount(0);
        await users.openUserEdit(memberEmail);
        await expect(sendWizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(sendWizard.mastheadSelect(authorRow)).toHaveValue('false');
        await expect(sendWizard.mastheadChoice(authorRow)).toHaveText(MASTHEAD_HIDE);
        await sendWizard.expectRemoved('Reader');

        // "Enter details" and the compose step: back on Users & Roles, the
        // same search, one new role row, sent.
        await sendInvitation(managerPage, path, {search: memberEmail, existing: true, subject});

        // The recipient's mailbox: Author under "Already assigned roles" and,
        // below that, the offered role under "Newly assigned roles"; the
        // Author line carries the sentence of the choice confirmed above
        // (Rule 13a, Side effects).
        const links = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});
        expect(links.text).toMatch(/Already assigned roles.*Newly assigned roles/);
        expect(links.roles).toEqual({
            held: [{role: 'Author', from: `Starting from ${today()}`, masthead: willNotAppear(path, 'Author')}],
            offered: [{role: ROLE, from: `Starting from ${today()}`, masthead: willAppear(path, ROLE)}],
        });

        // Recipient (signed out): the review step opens directly — no
        // password prompt, no account fields (Rule 6; ORCID off per Rule 5).
        const wizard = new AcceptInvitationWizard(page);
        await wizard.open(links.acceptUrl);
        await expect(wizard.reviewHeading).toBeVisible();
        await expect(wizard.acceptButton).toBeVisible();
        await expect(page.getByText(ROLE)).toBeVisible();
        await expect(wizard.usernameInput).toHaveCount(0);
        await expect(wizard.passwordInput).toHaveCount(0);

        // The link opened, the accept button not pressed: the manager's row
        // still reads "Invited {date}" (Rule 5).
        await users.goto();
        await expect(users.invitationsCountHeading(1)).toBeVisible();
        await expect(users.invitationRow(memberEmail)).toContainText(`Invited ${today()}`);

        await wizard.acceptAndAwaitConfirmation();

        // Spec behavior around A4 (not asserted): signing in the usual way works.
        await signInFresh(page, member, member + member);

        // The manager sees the member under Current Users with Author and
        // the offered role. Control: the invitation's row is gone (Rule 11),
        // where it still stood before the accept button was pressed.
        await users.goto();
        await expect(users.invitationsCountHeading(0)).toBeVisible();
        await expect(users.invitationRow(memberEmail)).toHaveCount(0);
        const memberRow = users.userRow(memberEmail);
        await expect(memberRow).toBeVisible();
        await expect(memberRow).toContainText('Author');
        await expect(memberRow).toContainText(ROLE);

        // The Preprint Server Manager's mailbox: no email about the acceptance
        // ("No notice to the inviter"). The bound is a message sent after it:
        // the removal of the role just accepted, which emails the member.
        await users.openUserEdit(memberEmail);
        await sendWizard.pressRemoveRole(sendWizard.currentRoleRow(ROLE));
        await sendWizard.confirmRemoveRole(ROLE);
        await pkpMail.expectNone({
            to: `${manager}@mail.test`,
            afterControl: {to: memberEmail, contains: `the role of ${ROLE}`},
        });
    });

    test('S4: recipient declines', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const subject = `Invitation${tag}`;
        const author = `aut${tag}`;
        const authorEmail = `${author}@mail.test`;
        const {path, manager} = await seedServer(pkpApi, tag, [{username: author, roles: ['author']}]);

        // The two pending invitations: the newcomer's, and the Author's to a
        // further role.
        const managerPage = await (await asUser(manager)).newPage();
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        await sendInvitation(managerPage, path, {search: authorEmail, existing: true, subject});
        const links = await invitationLinks(pkpMail, {to: recipient, contains: subject});
        const authorLinks = await invitationLinks(pkpMail, {to: authorEmail, contains: subject});

        // The decline link opens a confirmation page; only confirming declines.
        await page.goto(links.declineUrl);
        const decline = new DeclineInvitationPage(page);
        await expect(decline.heading).toBeVisible();
        await expect(decline.description).toBeVisible();

        // The page open, not yet confirmed: the manager's row still reads
        // "Invited {date}" (Rule 10).
        const users = new UsersRolesPage(managerPage, path);
        await users.goto();
        await expect(users.invitationsCountHeading(2)).toBeVisible();
        await expect(users.invitationRow(recipient)).toContainText(`Invited ${today()}`);

        await decline.confirmButton.click();
        // The browser moves to the sign-in page (Rule 10).
        await page.waitForURL(/\/login/, {waitUntil: 'commit'});
        await new LoginPage(page).expectForm();

        // No role granted, row gone: no account was created for the newcomer
        // (the manager's own row bounds the users list read, the Author's
        // invitation the other).
        await users.goto();
        await expect(users.invitationsCountHeading(1)).toBeVisible();
        await expect(users.invitationRow(authorEmail)).toBeVisible();
        await expect(users.invitationRow(recipient)).toHaveCount(0);
        await expect(users.usersTable.getByRole('row').filter({hasText: `${manager}@mail.test`})).toBeVisible();
        await expect(users.usersTable).not.toContainText(recipient);

        // The Author's decline link, signed in: My Submissions opens, the
        // Author still signed in; that row is gone too, and the Author's row
        // under Current Users lists Author alone (Rule 10).
        const authorPage = await (await asUser(author)).newPage();
        const authorDecline = new DeclineInvitationPage(authorPage);
        await authorPage.goto(authorLinks.declineUrl);
        await expect(authorDecline.heading).toBeVisible();
        await authorDecline.confirmButton.click();
        await authorPage.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit'});
        await new MySubmissionsPage(authorPage, path).expectViewHeading('Active submissions');
        await users.goto();
        await expect(users.invitationsCountHeading(0)).toBeVisible();
        await expect(users.userRow(authorEmail)).toHaveCount(1);
        await expect(users.userRow(authorEmail)).toContainText('Author');
        await expect(users.userRow(authorEmail)).not.toContainText(ROLE);

        // "Site Access Options": the Preprint Server Manager closes the server
        // to registrations. "Register" on "Invitation Unavailable", signed
        // out: the page says the server is closed to registration (Rule 4a).
        const siteAccess = new SiteAccessTab(managerPage, path);
        await siteAccess.goto();
        await siteAccess.radio(SERVER_REGISTERS).check();
        expect((await siteAccess.save()).status()).toBe(200);
        const unavailable = new InvitationUnavailablePage(page);
        await page.goto(links.acceptUrl);
        await unavailable.expectShown();
        await unavailable.registerButton.click();
        await expect(page).toHaveURL(new RegExp(`/${path}/user/register$`));
        await expect(page.getByRole('main')).toContainText(
            'This server is currently not accepting user registrations.'
        );
        await expect(page.locator('form#register')).toHaveCount(0);

        // Control: both emailed links of both invitations now show
        // "Invitation Unavailable" (Rule 4).
        for (const url of [links.acceptUrl, links.declineUrl, authorLinks.acceptUrl, authorLinks.declineUrl]) {
            await page.goto(url);
            await unavailable.expectShown();
        }
    });

    test('S5: manager cancels a pending invitation', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedServer(pkpApi, tag);

        const managerPage = await (await asUser(manager)).newPage();
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        const links = await invitationLinks(pkpMail, {to: recipient, contains: subject});

        const users = new UsersRolesPage(managerPage, path);
        await users.goto();
        await users.openInvitationAction(recipient, 'Cancel Invite');

        // The confirmation dialog recaps the invitee: email, role, status, affiliation.
        const dialog = managerPage.getByRole('dialog').filter({hasText: 'Cancel Invitation'});
        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText(recipient);
        await expect(dialog).toContainText(ROLE);
        await expect(dialog).toContainText('Invited');
        await expect(dialog).toContainText('Affiliation');

        // Confirm; the row disappears (bounded by the list's own refetch).
        const refetch = managerPage.waitForResponse(
            (r) => r.url().includes('/invitations/userRoleAssignment') && r.request().method() === 'GET'
        );
        await dialog.getByRole('button', {name: 'Cancel Invitation', exact: true}).click();
        await refetch;
        await expect(users.invitationsCountHeading(0)).toBeVisible();
        await expect(users.invitationRow(recipient)).toHaveCount(0);

        // The recipient's accept link now shows "Invitation Unavailable" with
        // Login and Register buttons (Rules 4, 16).
        const unavailable = new InvitationUnavailablePage(page);
        await page.goto(links.acceptUrl);
        await unavailable.expectShown();

        // The same link, somebody signed in (the Preprint Server Manager): the
        // same page with both buttons; "Login" leads to their usual landing
        // page, "Register" to "Registration complete" (Rule 4a).
        const signedIn = new InvitationUnavailablePage(managerPage);
        await managerPage.goto(links.acceptUrl);
        await signedIn.expectShown();
        await signedIn.loginButton.click();
        await new EditorialDashboardPage(managerPage, path).expectLanded();
        await managerPage.goto(links.acceptUrl);
        await signedIn.expectShown();
        await signedIn.registerButton.click();
        await expect(managerPage).toHaveTitle(/^Registration complete/);
        await expect(managerPage.getByRole('heading', {name: 'Registration complete', level: 1})).toBeVisible();

        // Control: the same accept link with the last two characters of its
        // key cut off shows "404 Not Found", never the "Invitation
        // Unavailable" page just read (Rule 4).
        expect(links.acceptUrl).toMatch(/[?&]key=[^&]{3,}$/);
        const truncated = await page.goto(links.acceptUrl.slice(0, -2));
        expect(truncated && truncated.status()).toBe(404);
        await expect(page.getByRole('heading', {name: '404 Not Found'})).toBeVisible();
        await expect(unavailable.heading).toHaveCount(0);
    });

    test('S6: manager edits a pending invitation (edit = replace)', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const firstMarker = `${tag}first`;
        const secondMarker = `${tag}second`;
        const {path, manager} = await seedServer(pkpApi, tag);
        // A second scratch server the same Preprint Server Manager manages:
        // a second scenario request naming the existing account (fn-s).
        const otherPath = `${tag}b`;
        await pkpApi.createContext({tag: otherPath, users: [{username: manager, roles: ['manager']}]});

        const managerPage = await (await asUser(manager)).newPage();
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject: firstMarker});
        const first = await invitationLinks(pkpMail, {to: recipient, contains: firstMarker});

        const users = new UsersRolesPage(managerPage, path);
        await users.goto();
        await users.openInvitationAction(recipient, 'Edit');

        // A dialog warns the current invitation will be canceled and a new one
        // sent (Rule 12). Proceed.
        const editDialog = managerPage.getByRole('dialog').filter({hasText: 'Edit Invitation'});
        await expect(editDialog).toBeVisible();
        await expect(editDialog).toContainText('the current invitation will be canceled');
        await editDialog.getByRole('button', {name: 'Edit Invitation'}).click();

        // The wizard reopens prefilled, without the search step, the
        // browser's address ending in the invitation's number.
        const wizard = new SendInvitationWizard(managerPage);
        const id = await wizard.invitationIdFromAddress();
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(wizard.stepPill('Enter details')).toBeVisible();
        await expect(wizard.stepPill('Search User')).toHaveCount(0);
        await expect(wizard.emailField).toHaveValue(recipient);
        await expect(wizard.searchInput).toHaveCount(0);

        // The number under the second server's address: "404 Not Found",
        // no wizard; a number no invitation has under the first server's
        // address shows the same page (Actors row 3).
        for (const address of [wizard.editAddress(otherPath, id), wizard.editAddress(path, 99999999)]) {
            const response = await managerPage.goto(address);
            expect(response && response.status(), address).toBe(404);
            await expect(managerPage.getByRole('heading', {name: '404 Not Found'})).toBeVisible();
            await expect(wizard.stepHeading(/Enter details/)).toHaveCount(0);
            await expect(wizard.emailField).toHaveCount(0);
        }

        // The number under its own server's address (the control): the
        // edit wizard opens prefilled.
        await managerPage.goto(wizard.editAddress(path, id));
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(wizard.stepPill('Search User')).toHaveCount(0);
        await expect(wizard.emailField).toHaveValue(recipient);
        // Change the role set: keep Moderator, add a second role; replace the
        // subject with the second marker and send.
        await wizard.addAnotherRoleButton.click();
        await wizard.fillNewRoleRow(1, {role: 'Author', dateStart: today(), masthead: MASTHEAD_HIDE});
        await wizard.saveAndContinueButton.click();
        await wizard.setSubject(secondMarker);
        await wizard.sendAndAwaitConfirmation();

        // The mailbox holds a second invitation whose links work (the
        // positive control): its accept link opens the accept wizard…
        const second = await invitationLinks(pkpMail, {to: recipient, contains: secondMarker});
        const acceptWizard = new AcceptInvitationWizard(page);
        await acceptWizard.open(second.acceptUrl);
        await expect(acceptWizard.createAccountHeading).toBeVisible();

        // …and its decline link the "Decline Invitation" page (opened, not
        // confirmed: that would decline the live invitation)…
        const decline = new DeclineInvitationPage(page);
        await page.goto(second.declineUrl);
        await expect(decline.heading).toBeVisible();
        await expect(decline.confirmButton).toBeVisible();

        // …while the first email's links no longer do (Rule 12; the exact
        // error rendering is register A3, not asserted): its accept link
        // opens no accept wizard, its decline link no "Decline Invitation"
        // page.
        await page.goto(first.acceptUrl);
        await expect(acceptWizard.createAccountHeading).toHaveCount(0);
        await expect(acceptWizard.acceptButton).toHaveCount(0);
        await page.goto(first.declineUrl);
        await expect(decline.heading).toHaveCount(0);
        await expect(decline.confirmButton).toHaveCount(0);
    });

    test('S7: wrong person signed in is refused until they log out', async ({asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const bystander = `by${tag}`;
        const newcomer = `rcpt${tag}n@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedServer(pkpApi, tag, [
            {username: member, roles: ['author']},
            {username: bystander, roles: ['author']},
        ]);

        // The member's invitation, as in scenario 3: their mailbox holds the
        // accept link.
        const managerPage = await (await asUser(manager)).newPage();
        await sendInvitation(managerPage, path, {search: memberEmail, existing: true, subject});
        const links = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});

        // A signed-in user who is not the invitee opens the accept link: refused.
        const bystanderPage = await (await asUser(bystander)).newPage();
        const wizard = new AcceptInvitationWizard(bystanderPage);
        await bystanderPage.goto(links.acceptUrl);
        await expect(wizard.refusalDialog).toBeVisible();
        await expect(wizard.refusalDialog).toContainText('Invitation not accepted');
        await expect(wizard.refusalDialog).toContainText(
            'Please log out and sign in with the correct account'
        );

        await expect(wizard.logoutButton).toBeVisible();

        // Escape on the refusal: it closes, the wizard is left, and the
        // bystander's My Submissions opens, still signed in (Rule 6).
        await bystanderPage.keyboard.press('Escape'); // lint-ok: escape the refusal's own Escape is the step (S7)
        await bystanderPage.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit'});
        await new MySubmissionsPage(bystanderPage, path).expectViewHeading('Active submissions');
        await expect(wizard.refusalDialog).toHaveCount(0);

        // A newcomer's invitation, sent with no name: the email greets them by
        // their address (Side effects).
        await sendInvitation(managerPage, path, {search: newcomer, subject});
        const nameless = await invitationLinks(pkpMail, {to: newcomer, contains: subject});
        expect(nameless.text).toContain(`Dear ${newcomer},`);

        // The newcomer's decline link in the bystander's browser: the "Decline
        // Invitation" page opens, whoever is signed in (Rule 10); left
        // unconfirmed.
        const decline = new DeclineInvitationPage(bystanderPage);
        await bystanderPage.goto(nameless.declineUrl);
        await expect(decline.heading).toBeVisible();
        await expect(decline.confirmButton).toBeVisible();
        await expect(wizard.refusalDialog).toHaveCount(0);

        // The newcomer's accept link in the bystander's browser: the same
        // refusal, a newcomer's link being refused to anybody signed in
        // (Rule 6).
        await bystanderPage.goto(nameless.acceptUrl);
        await expect(wizard.refusalDialog).toBeVisible();

        // Control: "Logout" genuinely ends that session (Rule 6)…
        await wizard.logoutButton.click();
        await bystanderPage.waitForURL((url) => !url.href.includes('/invitation/accept'), {
            waitUntil: 'commit',
        });
        await bystanderPage.goto(`/index.php/${path}/user/profile`);
        await bystanderPage.waitForURL(/\/login/, {waitUntil: 'commit'});

        // …and the links, reopened signed out, start the real flow: the
        // newcomer's on "Create OPS account", the member's on the review step,
        // no password prompt, no account fields (Rules 5, 6).
        await wizard.open(nameless.acceptUrl);
        await expect(wizard.createAccountHeading).toBeVisible();
        await expect(wizard.usernameInput).toBeVisible();
        await expect(wizard.refusalDialog).toHaveCount(0);
        await wizard.open(links.acceptUrl);
        await expect(wizard.reviewHeading).toBeVisible();
        await expect(wizard.acceptButton).toBeVisible();
        await expect(wizard.reviewRoleRow(ROLE)).toBeVisible();
        await expect(wizard.passwordInput).toHaveCount(0);
        await expect(wizard.refusalDialog).toHaveCount(0);
    });

    test('S8: manager proposes a role via the user row', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedServer(pkpApi, tag, [{username: member, roles: ['author', 'reader']}]);

        const managerPage = await (await asUser(manager)).newPage();
        const users = new UsersRolesPage(managerPage, path);
        await users.goto();
        await users.openUserEdit(memberEmail);

        // The wizard opens on the member's details with no search step; the
        // roles table shows the current roles with Remove Role and masthead
        // controls (Rule 13).
        const wizard = new SendInvitationWizard(managerPage);
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(wizard.stepPill('Enter details')).toBeVisible();
        await expect(wizard.stepPill('Search User')).toHaveCount(0);
        await expect(managerPage.getByText(memberEmail).first()).toBeVisible();
        await expect(wizard.searchInput).toHaveCount(0);
        const authorRow = wizard.currentRoleRow('Author');
        const readerRow = wizard.currentRoleRow('Reader');
        await expect(wizard.removeRoleButton(authorRow)).toBeVisible();
        await expect(wizard.removeRoleButton(readerRow)).toBeVisible();
        await expect(wizard.mastheadSelect(authorRow)).toHaveValue('true');
        await expect(wizard.mastheadSelect(readerRow)).toHaveValue('true');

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
        const questions = recordBrowserDialogs(managerPage);
        questions.answerNext('dismiss');
        const editUrl = managerPage.url();
        await wizard.cancelButton.click();
        await expect
            .poll(() => questions.messages)
            .toEqual(['The data on this form has changed. Do you wish to continue without saving?']);
        expect(questions.types).toEqual(['confirm']);
        questions.stop();
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(authorRow).toHaveCount(1);
        await expect(wizard.detailLine('Signature')).toHaveText('--');
        expect(managerPage.url()).toBe(editUrl);

        // The masthead control on the Author row: pick the other value; the
        // confirmation says the member will be notified; confirm. The change
        // takes effect at once, read settled: the select holds the new value,
        // and still after a reload; the member is emailed (Rule 13, Side
        // effects).
        await wizard.chooseMasthead(authorRow, MASTHEAD_HIDE);
        await expect(wizard.mastheadDialog).toContainText('The user will be notified of this change.');
        await wizard.confirmMastheadChange();
        await expect(wizard.mastheadSelect(authorRow)).toHaveValue('false');
        const mastheadNotice = await fetchNotice(pkpMail, {to: memberEmail, subject: MASTHEAD_SUBJECT});
        expect(mastheadNotice).toContain('for the role Author');
        expect(mastheadNotice).toContain(`New setting: ${MASTHEAD_HIDE}`);
        await managerPage.reload();
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(wizard.mastheadSelect(authorRow)).toHaveValue('false');

        // Remove Role on the Reader row: the confirmation asks "Are you sure
        // you want to remove this role? …" and says nothing of an email;
        // confirm with "Remove Role": the row stays in the roles table with
        // its End Date set to today and "User Removed From Role" in place of
        // its button (the Author row's button and blank End Date are the
        // control), and the member's mailbox holds "You have been removed
        // from a role" (Rule 13, Side effects).
        await wizard.pressRemoveRole(readerRow);
        await expect(wizard.removeRoleDialog).toContainText(
            'Are you sure you want to remove this role? The user will lose access and permissions associated with it.'
        );
        await expect(wizard.removeRoleDialog).not.toContainText(/notified|email/i);
        await expect(wizard.removeRoleDialog.getByRole('button')).toHaveText(['Remove Role', 'Cancel']);
        await wizard.confirmRemoveRole('Reader');
        await expect(readerRow.getByRole('cell')).toContainText(['Reader', today(), today(), /masthead/, 'User Removed From Role']);
        await expect(wizard.endDateCell(authorRow)).toHaveText('---');
        await expect(wizard.removeRoleButton(authorRow)).toBeVisible();
        expect(await fetchNotice(pkpMail, {to: memberEmail, subject: ROLE_ENDED_SUBJECT})).toContain(
            'the role of Reader'
        );

        // Remove Role on the Author row, now the last active role: the
        // question goes on "As this is their only role, …"; confirmed, the
        // row ends like the Reader row, and a second Reader row joins the
        // ended one: held from today, off the masthead (Rule 13; the removal
        // above, whose question lacks the sentence, is the control).
        await wizard.pressRemoveRole(authorRow);
        await wizard.expectLastRoleQuestion();
        await wizard.confirmRemoveRole('Author');
        expect(
            await fetchNotice(pkpMail, {to: memberEmail, subject: ROLE_ENDED_SUBJECT, contains: 'the role of Author'})
        ).toContain('the role of Author');
        await expect(readerRow).toHaveCount(2);
        await expect(wizard.endedRow('Reader')).toHaveCount(1);
        const heldReaderRow = wizard.activeRow('Reader');
        await expect(heldReaderRow).toHaveCount(1);
        await expect(wizard.startDateCell(heldReaderRow)).toHaveText(today());
        await expect(wizard.endDateCell(heldReaderRow)).toHaveText('---');
        await expect(wizard.mastheadSelect(heldReaderRow)).toHaveValue('false');

        // Remove Role on that Reader row, the last role again: no question
        // opens; a "Remove Role" dialog answers "You cannot remove the role.
        // …" with a single "Close" button; after "Close" the row keeps its
        // Remove Role button and masthead select (Rule 13).
        await wizard.pressRemoveRole(heldReaderRow);
        await expect(wizard.removeRoleDialog).toContainText(
            'You cannot remove the role. At least one role must be assigned to the user.'
        );
        await expect(wizard.removeRoleDialog).not.toContainText('Are you sure');
        await expect(wizard.removeRoleDialog.getByRole('button')).toHaveText(['Close']);
        await wizard.removeRoleDialog.getByRole('button', {name: 'Close'}).click();
        await expect(wizard.removeRoleDialog).toBeHidden();
        await expect(wizard.removeRoleButton(heldReaderRow)).toBeVisible();
        await expect(wizard.mastheadSelect(heldReaderRow)).toHaveValue('false');

        // "Save And Continue" on the details step stays inactive until a new
        // role row is added; an empty row activates it, and pressing it
        // rejects the missing role fields with inline errors (Rule 13).
        await expect(wizard.saveAndContinueButton).toBeDisabled();
        await expect(wizard.newRoleRows).toHaveCount(0);
        await wizard.addAnotherRoleButton.click();
        await expect(wizard.newRoleRows).toHaveCount(1);
        await expect(wizard.saveAndContinueButton).toBeEnabled();
        await wizard.saveAndContinueButton.click();
        await expect(wizard.requiredErrors(wizard.newRoleRows.first())).toHaveCount(3);
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(wizard.subjectInput).toHaveCount(0);

        // The filled row: fill it in and send: the member receives an
        // invitation email.
        await wizard.fillNewRoleRow(0, {role: ROLE, dateStart: today(), masthead: MASTHEAD_SHOW});
        await wizard.saveAndContinueButton.click();
        await wizard.setSubject(subject);
        await wizard.sendAndAwaitConfirmation();

        // The member is emailed, but the added role is only a proposal: not on
        // the account yet (the visible row bounds the list read).
        const links = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});
        await users.goto();
        await expect(users.invitationsCountHeading(1)).toBeVisible();
        const memberRow = users.userRow(memberEmail);
        await expect(memberRow).toBeVisible();
        await expect(memberRow).toContainText('Reader');
        await expect(memberRow).not.toContainText('Author');
        await expect(memberRow).not.toContainText(ROLE);

        // The member accepts (scenario 3's flow) — only then the role lands.
        const acceptWizard = new AcceptInvitationWizard(page);
        await acceptWizard.open(links.acceptUrl);
        await expect(acceptWizard.reviewHeading).toBeVisible();
        await acceptWizard.acceptAndAwaitConfirmation();

        await users.goto();
        await expect(users.invitationsCountHeading(0)).toBeVisible();
        await expect(users.userRow(memberEmail)).toContainText(ROLE);

        // Control: the removal and the masthead change took effect at once,
        // read back on the reopened wizard (Rule 13).
        await users.openUserEdit(memberEmail);
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(wizard.removeRoleButton(wizard.currentRoleRow(ROLE))).toBeVisible();
        await expect(wizard.mastheadSelect(wizard.currentRoleRow('Author'))).toHaveValue('false');
        await wizard.expectRoleEnded(wizard.currentRoleRow('Author'), today());
        await expect(wizard.endedRow('Reader')).toHaveCount(1);
        await expect(wizard.activeRow('Reader')).toHaveCount(1);
    });

    test('S9 {OPS}: the invitation template is missing from the Emails screen', async ({asUser}) => {
        // Read-only browsing on the seeded server as its Preprint Server
        // Manager. Deliverability of the invitation email on this same server
        // is scenario 1's assertion (the spec names it as this scenario's
        // send-side positive control).
        const page = await (await asUser('manager.maya')).newPage();
        await page.goto('/index.php/publicknowledge/management/settings/manageEmails');
        await expect(page.getByRole('heading', {name: 'Manage Emails'})).toBeVisible();

        // The Search component submits the phrase only on Enter (Search.vue).
        const search = page.getByRole('searchbox');

        // Positive control, taken the same way: another stored template is
        // findable and offers Edit.
        await search.pressSequentially('Password Reset Confirm', {delay: 20});
        await search.press('Enter');
        await expect(page.getByText('Password Reset Confirm', {exact: true})).toBeVisible();
        await expect(
            page.getByRole('button', {name: 'Edit Password Reset Confirm'})
        ).toBeVisible();
        // The filter is genuinely applied (other templates are gone) before
        // the absence claim is made the same way.
        await expect(page.getByText('Statistics Report Notification', {exact: true})).toHaveCount(0);

        // The invitation template has no row: the list answers "No items found."
        await search.fill('');
        await search.pressSequentially('User Invited to Role Notification', {delay: 20});
        await search.press('Enter');
        await expect(page.getByText('No items found.')).toBeVisible();
        await expect(page.getByText('User Invited to Role Notification')).toHaveCount(0);
    });

    test('S10: the ORCID step shows only to a recipient without a verified iD', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const unverified = `unv${tag}`;
        const unverifiedEmail = `${unverified}@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedServer(
            pkpApi,
            tag,
            [
                {username: member, roles: ['author'], orcid: ORCID_ID, orcidIsVerified: true},
                {username: unverified, roles: ['author'], orcid: ORCID_ID, orcidIsVerified: false},
            ],
            {orcid: {}}
        );

        const managerPage = await (await asUser(manager)).newPage();

        // A newcomer's invitation, as in scenario 1.
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        const newcomerLinks = await invitationLinks(pkpMail, {to: recipient, contains: subject});

        // The newcomer's accept link, signed out: the wizard opens on "Verify
        // ORCID iD", offering "Verify ORCID iD" and "Skip ORCID verification"
        // and no other Continue button (Rules 5, 7). "Verify ORCID iD" stays
        // unpressed (ORCID's sign-in never completes on a test install).
        await page.goto(newcomerLinks.acceptUrl);
        const wizard = new AcceptInvitationWizard(page);
        await expect(wizard.orcidStepHeading).toBeVisible();
        await expect(wizard.stepPill('Verify ORCID iD')).toBeVisible();
        await expect(wizard.verifyOrcidButton).toBeVisible();
        await expect(wizard.skipOrcidButton).toBeVisible();
        await expect(wizard.saveAndContinueButton).toHaveCount(0);
        await expect(page.getByRole('button', {name: /continue/i})).toHaveCount(0);

        // "Cancel" on "Verify ORCID iD": "Cancel Role Invitation Process?"
        // with its two buttons; "Go Back" returns to the step (Rule 17).
        await wizard.openCancelDialog();
        await expect(wizard.cancelDialog.getByRole('button')).toHaveText(['Cancel Invitation Process', 'Go Back']);
        await wizard.goBackButton.click();
        await expect(wizard.cancelDialog).toBeHidden();
        await expect(wizard.orcidStepHeading).toBeVisible();
        await expect(wizard.verifyOrcidButton).toBeVisible();
        await expect(wizard.skipOrcidButton).toBeVisible();

        // "Cancel" again, then "Cancel Invitation Process": the sign-in
        // screen, the newcomer signed out (Rule 17).
        await wizard.openCancelDialog();
        await wizard.cancelProcessButton.click();
        await page.waitForURL(/\/login/, {waitUntil: 'commit'});
        await new LoginPage(page).expectForm();
        await expect(wizard.orcidStepHeading).toHaveCount(0);

        // The manager's Users & Roles, in the manager's own browser: the
        // newcomer's row still reads "Invited {date}" (Rule 17).
        const users = new UsersRolesPage(managerPage, path);
        await users.goto();
        await expect(users.invitationsCountHeading(1)).toBeVisible();
        await expect(users.invitationRow(recipient)).toContainText(`Invited ${today()}`);

        // The newcomer's accept link, reopened signed out: the wizard opens on
        // "Verify ORCID iD" again, its first step (Rules 5, 17).
        await page.goto(newcomerLinks.acceptUrl);
        await expect(wizard.orcidStepHeading).toHaveText('STEP 1 - Verify ORCID iD');
        await expect(wizard.stepPill('Verify ORCID iD')).toBeVisible();
        await expect(wizard.verifyOrcidButton).toBeVisible();
        await expect(wizard.skipOrcidButton).toBeVisible();
        await expect(wizard.createAccountHeading).toHaveCount(0);

        // "Skip ORCID verification": "Create OPS account" opens (Rule 5), with
        // its own "Save and continue" (the control for the step above).
        await wizard.skipOrcid();
        await expect(wizard.createAccountHeading).toBeVisible();
        await expect(wizard.saveAndContinueButton).toBeVisible();

        // The user whose iD is not verified, invited to a further role:
        // "Verify ORCID iD" first; after "Skip ORCID verification" the review
        // shows the iD itself under "User Details", not the "Not verified"
        // advice (Rule 5; Fields, accept wizard).
        const expectOrcidUnderUserDetails = async () => {
            await expect(wizard.userDetailsHeading).toBeVisible();
            await expect(page.locator('main')).toContainText(new RegExp(`User Details\\s*ORCID iD\\s*${escapeRegExp(ORCID_ID)}`));
            await expect(page.getByText(ORCID_ID, {exact: true})).toBeVisible();
            await expect(wizard.orcidNotVerifiedText).toHaveCount(0);
        };
        await sendInvitation(managerPage, path, {search: unverifiedEmail, existing: true, subject});
        const unverifiedLinks = await invitationLinks(pkpMail, {to: unverifiedEmail, contains: subject});
        await page.goto(unverifiedLinks.acceptUrl);
        await expect(wizard.orcidStepHeading).toBeVisible();
        await expect(wizard.reviewHeading).toHaveCount(0);
        await wizard.skipOrcid();
        await expect(wizard.reviewHeading).toBeVisible();
        await expectOrcidUnderUserDetails();

        // The verified user's invitation, as in scenario 3.
        await sendInvitation(managerPage, path, {search: memberEmail, existing: true, subject});
        const memberLinks = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});

        // Control: that accept link, signed out, opens the review step directly
        // with no "Verify ORCID iD" step (Rule 5); the step shows the seeded
        // iD itself under "User Details", not the "Not verified" advice
        // (Fields, accept wizard; the iD is the absence's control).
        await page.goto(memberLinks.acceptUrl);
        await expect(wizard.reviewHeading).toBeVisible();
        await expect(wizard.stepPill('Review & create account')).toBeVisible();
        await expect(wizard.stepPill('Verify ORCID iD')).toHaveCount(0);
        await expect(page.getByText('Verify ORCID iD')).toHaveCount(0);
        await expect(wizard.acceptButton).toBeVisible();
        await expectOrcidUnderUserDetails();
    });

    test('S11: an existing user cancels the accept wizard, and the invitation waits', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const subject = `Invitation${tag}`;
        // ORCID off: the context omits the `orcid` key (fn-s).
        const {path, manager} = await seedServer(pkpApi, tag, [{username: member, roles: ['author']}]);

        // The pending invitation to Moderator, sent as in scenario 3
        // ("Search User", one new role row).
        const managerPage = await (await asUser(manager)).newPage();
        await sendInvitation(managerPage, path, {search: memberEmail, existing: true, subject});
        const links = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});
        const users = new UsersRolesPage(managerPage, path);

        // The user's own browser, signed out (the fixture page: no default
        // user in this file).
        const userPage = page;
        const wizard = new AcceptInvitationWizard(userPage);
        const mySubmissions = new MySubmissionsPage(userPage, path);

        // The accept link, signed out: the wizard opens on "Review &
        // create account", with no "Verify ORCID iD" step (Rule 5; the
        // rail's own review pill is the control).
        await wizard.open(links.acceptUrl);
        await expect(wizard.reviewHeading).toBeVisible();
        await expect(wizard.stepPill('Review & create account')).toBeVisible();
        await expect(wizard.stepPill('Verify ORCID iD')).toHaveCount(0);
        await expect(userPage.getByText('Verify ORCID iD')).toHaveCount(0);

        // "Cancel" and "Go Back": the question, its two buttons; "Go Back"
        // returns to the review step (Rule 17).
        await wizard.openCancelDialog();
        await expect(wizard.cancelDialog).toContainText(
            /Are you sure you want to cancel\? Canceling now will stop the role acceptance process, and you['’]ll need to restart from the invitation email to accept the role again\./
        );
        await expect(wizard.cancelDialog.getByRole('button')).toHaveText(['Cancel Invitation Process', 'Go Back']);
        await wizard.goBackButton.click();
        await expect(wizard.cancelDialog).toBeHidden();
        await expect(wizard.reviewHeading).toBeVisible();
        await expect(wizard.acceptButton).toBeVisible();

        // "Cancel Invitation Process", signed out: the sign-in screen;
        // signing in there opens My Submissions (Rule 17).
        await wizard.openCancelDialog();
        await wizard.cancelProcessButton.click();
        await userPage.waitForURL(/\/login/, {waitUntil: 'commit'});
        const login = new LoginPage(userPage);
        await login.expectForm();
        await login.signIn(member, member + member);
        await expect(userPage).toHaveURL(/\/dashboard\/mySubmissions/);
        await mySubmissions.expectViewHeading('Active submissions');

        // The manager's Users & Roles: the row still reads "Invited
        // {date}", and Edit on the user's row shows Author alone in the
        // roles table: the cancel declined nothing and changed no role
        // (Rule 17).
        await users.goto();
        await expect(users.invitationsCountHeading(1)).toBeVisible();
        await expect(users.invitationRow(memberEmail)).toContainText(`Invited ${today()}`);
        await users.openUserEdit(memberEmail);
        const sendWizard = new SendInvitationWizard(managerPage);
        await expect(sendWizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(sendWizard.removeRoleButton(sendWizard.currentRoleRow('Author'))).toBeVisible();
        await expect(sendWizard.currentRoleRow(ROLE)).toHaveCount(0);

        // The accept link, signed in as the user: the same review step
        // (Rules 6, 17).
        await wizard.open(links.acceptUrl);
        await expect(wizard.reviewHeading).toBeVisible();
        await expect(wizard.acceptButton).toBeVisible();
        await expect(userPage.getByText(ROLE)).toBeVisible();
        await expect(wizard.usernameInput).toHaveCount(0);
        await expect(wizard.passwordInput).toHaveCount(0);

        // "Cancel Invitation Process", signed in: My Submissions opens,
        // the user still signed in (the private list rendered, not the
        // sign-in form) (Rule 17).
        await wizard.openCancelDialog();
        await wizard.cancelProcessButton.click();
        await userPage.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit'});
        await mySubmissions.expectViewHeading('Active submissions');
        await expect(login.form).toHaveCount(0);

        // Control: the link once more, still signed in; accept, then the
        // dialog's "View All Submissions": the Dashboard's "Assigned to
        // me" opens, the user still signed in (Rule 9); on the manager's
        // Users & Roles the row is gone while Edit on the user's row
        // shows Author and the offered role (Rules 8, 11).
        await wizard.open(links.acceptUrl);
        await expect(wizard.reviewHeading).toBeVisible();
        await wizard.acceptAndAwaitConfirmation();
        await wizard.acceptedDialog.getByRole('button', {name: 'View All Submissions'}).click();
        await new EditorialDashboardPage(userPage, path).expectLanded();
        await expect(login.form).toHaveCount(0);

        await users.goto();
        await expect(users.invitationsCountHeading(0)).toBeVisible();
        await expect(users.invitationRow(memberEmail)).toHaveCount(0);
        await users.openUserEdit(memberEmail);
        await expect(sendWizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(sendWizard.removeRoleButton(sendWizard.currentRoleRow('Author'))).toBeVisible();
        await expect(sendWizard.removeRoleButton(sendWizard.currentRoleRow(ROLE))).toBeVisible();
    });

    test("S12: the invitation greets the newcomer by the name in the server's language", async ({asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const manager = `mgr${tag}`;
        const frenchPath = tag;
        const englishPath = `${tag}b`;
        const firstRecipient = `rcpt${tag}a@mail.test`;
        const secondRecipient = `rcpt${tag}b@mail.test`;
        const subject = `Invitation${tag}`;
        // The first server French, English its second form language, its
        // Preprint Server Manager named in French only; the second English,
        // French its second form language, the same manager (fn-s). The
        // site's primary language is English on the test installs.
        await pkpApi.createContext({
            tag: frenchPath,
            context: {primaryLocale: 'fr_CA', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: [{username: manager, roles: ['manager'], givenName: {fr_CA: 'Mia'}, familyName: {fr_CA: 'Mgr'}}],
        });
        await pkpApi.createContext({
            tag: englishPath,
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: [{username: manager, roles: ['manager']}],
        });

        const managerPage = await (await asUser(manager)).newPage();
        const wizard = new SendInvitationWizard(managerPage);

        /** Role row as in scenario 1, then the compose step's marker, sent. */
        const addRoleAndSend = async () => {
            await wizard.fillNewRoleRow(0, {role: ROLE, dateStart: today(), masthead: MASTHEAD_SHOW});
            await wizard.saveAndContinueButton.click();
            await wizard.setSubject(subject);
            await wizard.sendAndAwaitConfirmation();
        };

        /** The invitation email's whitespace-collapsed text and "To" names. */
        const readMail = async (to) => {
            const full = await pkpMail.fullMessage((await pkpMail.find({to, contains: subject})).ID);
            return {text: full.Text.replace(/\s+/g, ' '), toNames: full.To.map((t) => t.Name)};
        };

        // A newcomer named in both languages, on the French server, the
        // manager's screens in English through its /en/ addresses.
        const frenchUsers = new UsersRolesPage(managerPage, frenchPath);
        await frenchUsers.goto({locale: 'en'});
        await expect(frenchUsers.invitationsCountHeading(0)).toBeVisible();
        await frenchUsers.inviteToRoleButton.click();
        await wizard.expectSearchStep();
        await wizard.searchAndContinue(firstRecipient);
        await expect(wizard.userNotFoundMessage).toBeVisible();
        await expect(wizard.emailField).toHaveValue(firstRecipient);
        await wizard.nameBox('Given Name').fill('Eva');
        await wizard.nameBox('Family Name').fill('Anglais');
        // The English boxes are already open below the "English" button,
        // English being the site's primary language (Fields): filled without
        // pressing it.
        await expect(wizard.languageButton('English')).toBeVisible();
        await expect(wizard.nameBox('Given Name in English')).toBeVisible();
        await expect(wizard.nameBox('Family Name in English')).toBeVisible();
        await wizard.nameBox('Given Name in English').fill('Eve');
        await wizard.nameBox('Family Name in English').fill('English');
        await addRoleAndSend();

        // The first newcomer's mailbox: "Dear Eva Anglais,", the name in the
        // server's primary language, on the "To" line too; "invited by"
        // names the manager by their French name (Side effects).
        const firstMail = await readMail(firstRecipient);
        expect(firstMail.text).toContain('Dear Eva Anglais,');
        expect(firstMail.toNames).toEqual(['Eva Anglais']);
        expect(firstMail.text).toContain('invited by Mia Mgr to');

        // A newcomer named only in French, on the English server: "French"
        // opens "Given Name in French" and "Family Name in French" (Fields);
        // Given Name and Family Name stay empty.
        const englishUsers = new UsersRolesPage(managerPage, englishPath);
        await englishUsers.goto();
        await englishUsers.inviteToRoleButton.click();
        await wizard.expectSearchStep();
        await wizard.searchAndContinue(secondRecipient);
        await expect(wizard.userNotFoundMessage).toBeVisible();
        await expect(wizard.nameBox('Given Name')).toBeVisible();
        await expect(wizard.nameBox('Given Name in French')).toBeHidden();
        await wizard.languageButton('French').click();
        await expect(wizard.nameBox('Given Name in French')).toBeVisible();
        await expect(wizard.nameBox('Family Name in French')).toBeVisible();
        await wizard.nameBox('Given Name in French').fill('Anne');
        await wizard.nameBox('Family Name in French').fill('Dupont');
        await expect(wizard.nameBox('Given Name')).toHaveValue('');
        await expect(wizard.nameBox('Family Name')).toHaveValue('');
        await addRoleAndSend();

        // The second newcomer's mailbox: "Dear Anne Dupont,", the one
        // language a name was entered in, on the "To" line too.
        const secondMail = await readMail(secondRecipient);
        expect(secondMail.text).toContain('Dear Anne Dupont,');
        expect(secondMail.toNames).toEqual(['Anne Dupont']);

        // Control: Eve English, the name in the language of the manager's
        // screens, is in neither the first email's greeting nor its "To"
        // line (the greeting read above bounds it).
        expect(firstMail.text).not.toContain('Dear Eve');
        expect(firstMail.text).not.toContain('Eve English');
        expect(firstMail.toNames.join(' ')).not.toContain('Eve');
    });

    test('S13: an invitation on a server whose forms are in French only', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const manager = `mgr${tag}`;
        const firstRecipient = `rcpt${tag}a@mail.test`;
        const secondRecipient = `rcpt${tag}b@mail.test`;
        const subject = `Invitation${tag}`;
        // French first and French alone under "Forms", on a site whose primary
        // language is English (the test installs'); the manager's addresses
        // are opened under /en/, the step in French under /fr_CA/ (fn-s).
        await pkpApi.createContext({
            tag,
            context: {
                name: {en: `Server ${tag}`, fr_CA: `Serveur ${tag}`},
                primaryLocale: 'fr_CA',
                supportedLocales: ['fr_CA', 'en'],
                supportedFormLocales: ['fr_CA'],
            },
            users: [{username: manager, roles: ['manager']}],
        });

        const managerPage = await (await asUser(manager)).newPage();
        const users = new UsersRolesPage(managerPage, tag);
        const wizard = new SendInvitationWizard(managerPage);

        // The name boxes on "Enter details": the "English" button above the
        // fields, shown selected, the English boxes open beside the French
        // ones (that they stand "below" them is finding T-ops-1, not
        // asserted); the button hides them, and pressed again brings them back (Fields; Settings,
        // "Forms").
        await users.goto({locale: 'en'});
        await users.inviteToRoleButton.click();
        await wizard.expectSearchStep();
        await wizard.searchAndContinue(firstRecipient);
        await expect(wizard.userNotFoundMessage).toBeVisible();
        const english = wizard.languageButton('English');
        const englishBoxes = [wizard.nameBox('Given Name in English'), wizard.nameBox('Family Name in English')];
        await expect(english).toBeVisible();
        await expect(english).toHaveClass(/--isActive/);
        for (const box of englishBoxes) {
            await expect(box).toBeVisible();
        }
        await wizard.expectAbove(english, wizard.nameBox('Given Name'));
        await english.click();
        for (const box of englishBoxes) {
            await expect(box).toBeHidden();
        }
        await expect(english).not.toHaveClass(/--isActive/);
        await expect(wizard.nameBox('Given Name')).toBeVisible();
        await expect(wizard.nameBox('Family Name')).toBeVisible();
        await english.click();
        for (const box of englishBoxes) {
            await expect(box).toBeVisible();
        }

        // French names alone: Aline Encre, the English boxes left empty; sent.
        await wizard.nameBox('Given Name').fill('Aline');
        await wizard.nameBox('Family Name').fill('Encre');
        for (const box of englishBoxes) {
            await expect(box).toHaveValue('');
        }
        await wizard.fillNewRoleRow(0, {role: ROLE, dateStart: today(), masthead: MASTHEAD_SHOW});
        await composeAndSend(wizard, subject);

        // The newcomer's mailbox: "Dear Aline Encre," (Side effects).
        const links = await invitationLinks(pkpMail, {to: firstRecipient, contains: subject});
        expect(links.text).toContain('Dear Aline Encre,');

        // The same step with the manager's screens in French: the English
        // boxes of both names are again open on arrival, beside the French
        // ones (Fields). The wizard is left by typing the address of Users &
        // Roles.
        await users.goto({locale: 'fr_CA'});
        await managerPage.getByRole('button', {name: 'Inviter à un rôle', exact: true}).click();
        await wizard.searchInAnyLanguage(secondRecipient);
        await expect(wizard.languageButton('anglais')).toHaveClass(/--isActive/);
        for (const label of ['Prénom', 'Prénom en anglais', 'Nom de famille', 'Nom de famille en anglais']) {
            await expect(wizard.nameBox(label)).toBeVisible();
            await expect(wizard.nameBox(label)).toHaveValue('');
        }
        await users.goto({locale: 'en'});

        // The newcomer's "Enter details", signed out, the screens in English:
        // the "English" button too, the French names there and the English
        // boxes, open, empty (Fields, accept wizard; Settings, "Forms").
        const accept = new AcceptInvitationWizard(page);
        await accept.open(links.acceptUrl.replace(new RegExp(`/${tag}/(fr_CA/)?`), `/${tag}/en/`));
        await accept.submitAccount({username: `acc${tag}`, password: `Password${tag}`});
        await expect(accept.enterDetailsHeading).toBeVisible();
        await expect(accept.languageButton('English')).toBeVisible();
        await expect(accept.nameBox('givenName', 'fr_CA')).toHaveValue('Aline');
        await expect(accept.nameBox('familyName', 'fr_CA')).toHaveValue('Encre');
        for (const field of ['givenName', 'familyName']) {
            await expect(accept.nameBox(field, 'en')).toBeVisible();
            await expect(accept.nameBox(field, 'en')).toHaveValue('');
        }

        // "Save and continue" with the French names alone: the review opens;
        // its Edit button shows the English boxes holding the same names.
        await accept.chooseCountryAndContinue('Canada');
        await expect(accept.reviewHeading).toBeVisible();
        await accept.editButton.click();
        await expect(accept.enterDetailsHeading).toBeVisible();
        await expect(accept.nameBox('givenName', 'en')).toBeVisible();
        await expect(accept.nameBox('givenName', 'en')).toHaveValue('Aline');
        await expect(accept.nameBox('familyName', 'en')).toHaveValue('Encre');
        await expect(accept.nameBox('givenName', 'fr_CA')).toHaveValue('Aline');

        // Control: accepted with nothing changed, the newcomer's row under
        // Current Users, in English, reads the name typed in French alone.
        await accept.saveAndContinueButton.click();
        await expect(accept.reviewHeading).toBeVisible();
        await accept.acceptAndAwaitConfirmation();
        await users.goto({locale: 'en'});
        await expect(users.userRow(firstRecipient)).toHaveCount(1);
        await expect(users.userRow(firstRecipient)).toContainText('Aline Encre');
    });

    test('S14: a removed role is taken again', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const memberName = `Mem${tag} Returning`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedServer(pkpApi, tag, [
            {
                username: member,
                roles: ['sectionEditor', 'author', 'reader'], // a Moderator on a preprint server
                givenName: `Mem${tag}`,
                familyName: 'Returning',
            },
        ]);

        const managerPage = await (await asUser(manager)).newPage();
        const users = new UsersRolesPage(managerPage, path);
        const wizard = new SendInvitationWizard(managerPage);
        const mastheadPages = new MastheadPages(page, path);

        // Two roles removed: both rows stay, ended today, "Appear on the
        // masthead" still in their selects (Rule 13).
        await users.goto();
        await users.openUserEdit(memberEmail);
        const editUrl = managerPage.url();
        for (const role of [ROLE, 'Author']) {
            await wizard.pressRemoveRole(wizard.currentRoleRow(role));
            await wizard.confirmRemoveRole(role);
        }
        for (const role of [ROLE, 'Author']) {
            await wizard.expectRemoved(role);
            await expect(wizard.mastheadChoice(wizard.currentRoleRow(role))).toHaveText(MASTHEAD_SHOW);
        }

        // "Editorial History", signed out: the member under Moderator, the
        // role the masthead lists, and nowhere else, so not under Author.
        await mastheadPages.gotoHistory();
        await expect(mastheadPages.memberUnder(ROLE, memberName)).toHaveCount(1);
        await expect(mastheadPages.memberUnder('Author', memberName)).toHaveCount(0);
        await expect(mastheadPages.memberLines(memberName)).toHaveCount(1);

        // "Select a new role" on the Edit page offers both again, and not
        // Reader, still held (Rule 13d); Moderator chosen and sent.
        await wizard.addRoleRow();
        await expect(wizard.newRoleOption(0, ROLE)).toHaveCount(1);
        await expect(wizard.newRoleOption(0, 'Author')).toHaveCount(1);
        await expect(wizard.newRoleOption(0, 'Reader')).toHaveCount(0);
        await wizard.fillNewRoleRow(0, {role: ROLE, dateStart: today(), masthead: MASTHEAD_SHOW});
        await composeAndSend(wizard, subject);
        const links = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});

        // The member accepts, signed out: a dialog announces the new role
        // (Rule 8).
        const accept = new AcceptInvitationWizard(page);
        await accept.open(links.acceptUrl);
        await expect(accept.reviewHeading).toBeVisible();
        await accept.acceptAndAwaitConfirmation();

        // Two rows for one role on the member's Edit page: the ended one and a
        // current one, each with its own masthead select (Rule 13d).
        await managerPage.goto(editUrl);
        await expect(wizard.currentRoleRow(ROLE)).toHaveCount(2);
        const ended = wizard.endedRow(ROLE);
        const current = wizard.activeRow(ROLE);
        await expect(ended).toHaveCount(1);
        await expect(current).toHaveCount(1);
        await expect(wizard.endDateCell(current)).toHaveText('---');
        await expect(wizard.mastheadChoice(ended)).toHaveText(MASTHEAD_SHOW);
        await expect(wizard.mastheadChoice(current)).toHaveText(MASTHEAD_SHOW);

        // The two public pages, signed out: the masthead lists the member by
        // the current row, the history by the ended one (Rule 13d).
        await mastheadPages.gotoMasthead();
        await expect(mastheadPages.memberUnder(ROLE, memberName)).toHaveCount(1);
        await mastheadPages.gotoHistory();
        await expect(mastheadPages.memberUnder(ROLE, memberName)).toHaveCount(1);

        // The ended row's masthead select: the change takes effect at once,
        // and the member is emailed (Rule 13).
        await wizard.chooseMasthead(ended, MASTHEAD_HIDE);
        await wizard.confirmMastheadChange();
        await expect(wizard.mastheadChoice(ended)).toHaveText(MASTHEAD_HIDE);
        const notice = await fetchNotice(pkpMail, {to: memberEmail, subject: MASTHEAD_SUBJECT});
        expect(notice).toContain(`for the role ${ROLE}`);
        expect(notice).toContain(`New setting: ${MASTHEAD_HIDE}`);

        // Control: the history no longer lists the member, while the masthead
        // still does, the current row's choice untouched (Rule 13d).
        await mastheadPages.gotoHistory();
        await expect(mastheadPages.memberLines(memberName)).toHaveCount(0);
        await mastheadPages.gotoMasthead();
        await expect(mastheadPages.memberUnder(ROLE, memberName)).toHaveCount(1);
        await expect(wizard.mastheadChoice(current)).toHaveText(MASTHEAD_SHOW);
    });

    test('S15: an invitation with two roles, one from a past day and one from a later day', async ({page, asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s15', testInfo);
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const subject = `Invitation${tag}`;
        const pastDay = '2026-10-01';
        const laterDay = dayFromToday(60);
        const [firstRole, secondRole, thirdRole] = [ROLE, 'Editorial Board Member', 'Reader']; // fn-s
        const {path, manager} = await seedServer(pkpApi, tag, [{username: member, roles: ['author']}]);

        // The first role row: Moderator from a day in the past.
        const managerPage = await (await asUser(manager)).newPage();
        const wizard = await searchPerson(managerPage, path, {search: memberEmail, existing: true});
        await wizard.fillNewRoleRow(0, {role: firstRole, dateStart: pastDay, masthead: MASTHEAD_SHOW});

        // The second: its list holds the first role, which cannot be picked
        // (Fields); Editorial Board Member, 60 days ahead, not on the
        // masthead; sent.
        await wizard.addRoleRow();
        await expect(wizard.newRoleOption(1, firstRole)).toHaveCount(1);
        await expect(wizard.newRoleOption(1, firstRole)).toBeDisabled();
        await expect(wizard.newRoleOption(1, secondRole)).toBeEnabled();
        await wizard.fillNewRoleRow(1, {role: secondRole, dateStart: laterDay, masthead: MASTHEAD_HIDE});
        await composeAndSend(wizard, subject);

        // The member's mailbox: Author held, both offered roles below, each
        // with the date typed (Side effects; Rule 8). The two offered roles
        // are read in no particular order.
        const links = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});
        expect(links.text).toMatch(/Already assigned roles.*Newly assigned roles/);
        expect(links.roles.held.map((r) => r.role)).toEqual(['Author']);
        expect(links.roles.offered).toHaveLength(2);
        expect(links.roles.offered).toEqual(
            expect.arrayContaining([
                {role: firstRole, from: `Starting from ${pastDay}`, masthead: willAppear(path, firstRole)},
                {role: secondRole, from: `Starting from ${laterDay}`, masthead: willNotAppear(path, secondRole)},
            ])
        );

        // The accept page, signed out: both roles with the dates typed
        // (Rule 8); accepted.
        const accept = new AcceptInvitationWizard(page);
        await accept.open(links.acceptUrl);
        await expect(accept.reviewHeading).toBeVisible();
        await expect(accept.reviewRoleRow(firstRole)).toContainText(pastDay);
        await expect(accept.reviewRoleRow(secondRole)).toContainText(laterDay);
        await accept.acceptAndAwaitConfirmation();

        // The member's Edit page: the first role from today, the day of
        // accepting, the second from the later day typed (Rule 8).
        const users = new UsersRolesPage(managerPage, path);
        await users.goto();
        await users.openUserEdit(memberEmail);
        await expect(wizard.startDateCell(wizard.currentRoleRow(firstRole))).toHaveText(today());
        await expect(wizard.startDateCell(wizard.currentRoleRow(secondRole))).toHaveText(laterDay);

        // The next invitation: its email lists Author and the first role as
        // held, and not the second, which has not started (Side effects). The
        // app gives the two held roles no order.
        await sendInvitation(managerPage, path, {
            search: memberEmail,
            existing: true,
            role: thirdRole,
            subject: `Next${tag}`,
        });
        const next = (await invitationLinks(pkpMail, {to: memberEmail, contains: `Next${tag}`})).roles;
        expect(next.held.map((r) => r.role).sort()).toEqual(['Author', firstRole].sort());
        expect(next.offered.map((r) => r.role)).toEqual([thirdRole]);

        // Control: the member's row under Current Users does show the second
        // role, with its later date, beside the two others with today's
        // (Rule 8, Side effects).
        await users.goto();
        const row = users.userRow(memberEmail);
        await expect(row).toHaveCount(1);
        for (const shown of ['Author', firstRole, secondRole, today(), laterDay]) {
            await expect(row).toContainText(shown);
        }
        await expect(row).not.toContainText(pastDay);
    });

    test("S16: the masthead choice follows the server's masthead settings", async ({asUser, pkpApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s16', testInfo);
        const subject = `Invitation${tag}`;
        const thirdRecipient = `rcpt${tag}c@mail.test`;
        const fourthRecipient = `rcpt${tag}d@mail.test`;
        // Two servers of one Preprint Server Manager: a new server's masthead
        // settings, and "Present a masthead based on user enrollments"
        // unticked. A preprint server offers no reviewer role, so the
        // Reviewer bullets and their third server have no run here (fn-s).
        const {path, manager} = await seedServer(pkpApi, tag);
        const noEnrollmentPath = `${tag}n`;
        await pkpApi.createContext({
            tag: noEnrollmentPath,
            enableEnrollmentMasthead: false,
            users: [{username: manager, roles: ['manager']}],
        });
        const managerPage = await (await asUser(manager)).newPage();
        const startingToday = `Starting from ${today()}`;

        // The server whose masthead is not based on enrollments: no "Server
        // Masthead" column and no choice asked (the control below shows both);
        // the email has "Starting from {date}" alone for the role.
        let wizard = await searchPerson(managerPage, noEnrollmentPath, {search: thirdRecipient});
        await expect(wizard.startDateColumn).toBeVisible();
        await expect(wizard.mastheadColumn).toHaveCount(0);
        await wizard.fillNewRoleRow(0, {role: ROLE, dateStart: today(), masthead: null});
        await expect(wizard.newRoleMastheadSelect(0)).toHaveCount(0);
        await expect(wizard.newRoleRows.first()).not.toContainText(/on the masthead/);
        await composeAndSend(wizard, subject);
        const without = await invitationLinks(pkpMail, {to: thirdRecipient, contains: subject});
        expect(without.roles.offered).toEqual([{role: ROLE, from: startingToday, masthead: null}]);

        // Control: the same role on the new server: the column is there with
        // its select, blank; "Appear on the masthead" chosen, the email says
        // so (Fields, Side effects).
        wizard = await searchPerson(managerPage, path, {search: fourthRecipient});
        await expect(wizard.mastheadColumn).toBeVisible();
        await wizard.fillNewRoleRow(0, {role: ROLE, dateStart: today(), masthead: null});
        await expect(wizard.newRoleMastheadSelect(0)).toHaveValue('');
        await wizard.newRoleMastheadSelect(0).selectOption({label: MASTHEAD_SHOW});
        await composeAndSend(wizard, subject);
        const listed = await invitationLinks(pkpMail, {to: fourthRecipient, contains: subject});
        expect(listed.roles.offered).toEqual([{role: ROLE, from: startingToday, masthead: willAppear(path, ROLE)}]);
    });
});
