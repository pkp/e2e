// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U06-user-invitations.spec.js
 *
 * User invitations: the OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (S1 to S8 and S10 to S16; S9 is OPS-only).
 * Spec: lines/stable-3_5_0/docs/specs/U06-user-invitations.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A2, A3, A4, A7, A8, A9, A11, A12, A13,
 * A14, A15, A17, A18, A19, A20, A21, OPS1.
 *
 * Every test seeds its own scratch journals (publicknowledge and the seeded
 * roster stay untouched); Mailpit assertions are scoped by unique throwaway
 * recipient addresses carrying app + test in the tag, plus a subject marker.
 * The accept wizard is opened through `AcceptInvitationWizard.open()`, which
 * waits for the invitation to load before anything is typed (A21).
 * "Today" is computed in the process's zone; the suite runs with TZ=UTC, the
 * PHP servers' clock (the start date the wizard stamps is compared to it).
 */
const {test, expect} = require('../support/fixtures.js');
const {
    UsersRolesPage,
    SendInvitationWizard,
    AcceptInvitationWizard,
} = require('../pages/UserInvitationPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {SiteAccessTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {AboutPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');

const ROLE = 'Copyeditor'; // offered role under test (assistant-level, masthead selectable)
const LISTED_ROLE = 'Section editor'; // a role the masthead lists (S14, S16)
const ORCID_ID = 'https://sandbox.orcid.org/0000-0002-1825-0097'; // fn-s, the sandbox example
const SHOWN = 'Appear on the masthead';
const HIDDEN = 'Does not appear on the masthead';
const MASTHEAD_SUBJECT = 'Your journal masthead visibility has been updated';
const ROLE_ENDED_SUBJECT = 'You have been removed from a role';
const OWN_SUBJECT = 'You are invited to new roles'; // the stored invitation email's
const CONSENT_REQUIRED = 'Please confirm that you have read and agree to the privacy statement';
const UNSAVED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const CLOSED_TO_REGISTRATIONS =
    'The Journal Manager will register all user accounts. Editors or Section Editors may register user accounts for reviewers.';

/** Unique per-run tag: alphanumeric, carries app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u6${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** YYYY-MM-DD in the process's zone (input[type=date] format; TZ=UTC), `ahead` days from now. */
function today(ahead = 0) {
    const d = new Date();
    d.setDate(d.getDate() + ahead);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Scratch journal + throwaway manager (+ optional extra users, + optional
 * further context keys such as `orcid`). Seeded users get email
 * `<username>@mail.test`, password username-doubled.
 */
async function seedJournal(ojsApi, tag, extraUsers = [], contextKeys = {}) {
    const manager = `mgr${tag}`;
    await ojsApi.createContext({
        tag,
        ...contextKeys,
        users: [{username: manager, roles: ['manager']}, ...extraUsers],
    });
    return {path: tag, manager};
}

/**
 * Drive the send wizard from Users & Roles as the (already signed-in) manager
 * page. `search` is the step-1 input; pass `expectExisting` for a roster hit.
 * A miss arrives on "Enter details" with the searched address already in
 * Email (Fields).
 * `onDetails(wizard)` runs on "Enter details" before the role row is filled;
 * `fillRoles(wizard)` fills the role rows (default: one row, `ROLE` from
 * today, on the masthead); `onCompose(wizard)` runs on the compose step
 * before the subject is typed; `onSent(wizard)` runs while the "Invitation
 * Sent" dialog is open. Returns the "Enter details" step's text and the
 * compose step's body as shown at send time; the "Invitation Sent" dialog's
 * "View All Users" has returned the browser to Users & Roles.
 */
async function sendInvitation(
    managerPage,
    contextPath,
    {search, expectExisting = false, givenName, subject, onDetails, fillRoles, onCompose, onSent}
) {
    const wizard = new SendInvitationWizard(managerPage);
    const usersRoles = new UsersRolesPage(managerPage, contextPath);
    await usersRoles.goto();
    await usersRoles.inviteButton.click();
    await wizard.searchAndContinue(search);
    if (expectExisting) {
        await expect(wizard.existingNotice).toBeVisible();
    } else {
        await expect(wizard.missNotice).toBeVisible();
        await expect(wizard.emailInput).toHaveValue(search);
        if (givenName) {
            await wizard.fillGivenName(givenName);
        }
    }
    const detailsText = await wizard.readDetailsStep();
    if (onDetails) {
        await onDetails(wizard);
    }
    if (fillRoles) {
        await fillRoles(wizard);
    } else {
        await wizard.fillRoleRow({role: ROLE, startDate: today()});
    }
    await wizard.saveAndContinue();
    if (onCompose) {
        await onCompose(wizard);
    }
    await wizard.setSubject(subject);
    const body = await wizard.readBody();
    await wizard.send();
    if (onSent) {
        await onSent(wizard);
    }
    await wizard.dismissSentDialog();
    return {wizard, detailsText, body};
}

/**
 * Fetch the invitation email (scoped by recipient + subject marker) and pull
 * both links, the sender, the recipients ("To" line) and the plain-text body.
 * The email template uses single-quoted hrefs, so we regex the URL directly
 * rather than via extractLink (which assumes double quotes).
 */
async function invitationLinks(pkpMail, {to, contains}) {
    const summary = await pkpMail.find({to, contains});
    const full = await pkpMail.fullMessage(summary.ID);
    const html = full.HTML;
    const grab = (op) => {
        const m = html.match(new RegExp(`href=['"]([^'"]*/invitation/${op}\\?[^'"]+)['"]`, 'i'));
        return m ? m[1].replace(/&amp;/g, '&') : null;
    };
    return {
        html,
        text: full.Text,
        subject: full.Subject,
        from: full.From,
        to: full.To,
        accept: grab('accept'),
        decline: grab('decline'),
    };
}

/**
 * The invitation email's two role lists (Side effects), "Already assigned
 * roles" and, below it, "Newly assigned roles": per list the role's name and
 * the sentences under it. A list the email does not hold is null.
 */
function roleLists(text) {
    const flat = text.replace(/\s+/g, ' ');
    const entries = (list) =>
        list &&
        Object.fromEntries(
            [...list[1].matchAll(/\d+\. -+ (.+?) -+ (.*?)(?= \d+\. -+ |$)/g)].map((m) => [m[1], m[2].trim()])
        );
    return {
        held: entries(flat.match(/ Already assigned roles -+ (.*?) -+ Newly assigned roles /)),
        offered: entries(flat.match(/ Newly assigned roles -+ (.*?) On accepting the invite,/)),
    };
}

/**
 * A compose-step body as a pattern for the sent email's text: its words in
 * their order, whitespace collapsed, each code in curly brackets
 * ("{$recipientName}") standing for whatever replaced it on sending (nothing,
 * for the held roles of a newcomer). Match it against `mailWords(text)`.
 */
function bodyPattern(body) {
    const parts = body.replace(/\s+/g, ' ').trim().split(/\{\$\w+\}/);
    return new RegExp(parts.map((part) => part.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*(.*?)\\s*'));
}

/** The words of an email's plain text: without the rules beside headings and the links' addresses. */
function mailWords(text) {
    return text.replace(/-{3,}/g, ' ').replace(/\(\s*https?:\S+\s*\)/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Signing in the usual way, in a fresh signed-out browser, succeeds. */
async function expectSignsIn(browser, baseURL, username, password) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    const loginPage = new LoginPage(await context.newPage());
    await loginPage.goto();
    await loginPage.signIn(username, password);
    await context.close();
}

/** The page an answered or cancelled invitation's link shows (Rule 4). */
const unavailable = (page) => page.getByRole('heading', {name: 'Invitation Unavailable'});

test.describe('user invitations', () => {
    test('S1: manager invites a newcomer to a role', {tag: '@smoke'}, async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const subject = `Invitation${tag}`;
        const sectionEditor = `se${tag}`;
        const editor = `ed${tag}`;
        const otherAuthor = `oth${tag}`;
        const otherEmail = `${otherAuthor}@mail.test`;
        // A throwaway Section Editor, and an Editor whose role has "Permit
        // changes to Settings" unticked (fn-s; scenarios.md `roles`).
        const {path, manager} = await seedJournal(
            ojsApi,
            tag,
            [
                {username: sectionEditor, roles: ['sectionEditor']},
                {username: editor, roles: ['editor']},
            ],
            {roles: {editor: {permitSettings: false}}}
        );
        // The second scratch journal, whose Author has no role in the first.
        await ojsApi.createContext({tag: `${tag}b`, users: [{username: otherAuthor, roles: ['author']}]});

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        const usersRoles = new UsersRolesPage(managerPage, path);
        const wizard = new SendInvitationWizard(managerPage);
        const questions = recordBrowserDialogs(managerPage);

        // "Cancel" on "Search User": Users & Roles is back on that one press,
        // no question asked (Rule 15; "Cancel" on "Enter details" below asks).
        await usersRoles.goto();
        await usersRoles.inviteButton.click();
        await expect(wizard.stepHeading(/Search User/)).toBeVisible();
        await wizard.cancelButton.click();
        await expect(managerPage).toHaveURL(new RegExp(`/${path}/management/settings/access$`));
        await expect(usersRoles.pageHeading).toBeVisible();
        expect(questions.messages).toEqual([]);

        // "Search User" left empty: the step stays with its sentence (Fields).
        await usersRoles.inviteButton.click();
        await expect(wizard.stepHeading(/Search User/)).toBeVisible();
        await expect(wizard.searchInput).toHaveValue('');
        await wizard.searchContinueButton.click();
        await expect(wizard.emptySearchError).toBeVisible();
        await expect(wizard.stepHeading(/Search User/)).toBeVisible();
        await expect(wizard.stepHeading(/Enter details/)).toHaveCount(0);

        // Enter in the search box: nothing happens. The button's press that
        // follows is the control: it sends the one search of the two.
        const searches = [];
        const countSearch = (r) => {
            if (/\/api\/v1\/users\?/.test(r.url())) searches.push(r.url());
        };
        managerPage.on('request', countSearch);
        await wizard.searchInput.fill(otherEmail);
        await wizard.searchInput.press('Enter');
        await expect(wizard.stepHeading(/Search User/)).toBeVisible();
        await expect(wizard.searchInput).toHaveValue(otherEmail);

        // An account of another journal: a miss, its address in the Email
        // field as for a newcomer (Fields).
        await wizard.searchContinueButton.click();
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(wizard.missNotice).toBeVisible();
        await expect(wizard.emailInput).toHaveValue(otherEmail);
        managerPage.off('request', countSearch);
        expect(searches).toHaveLength(1);

        // The browser's own Back on "Enter details": the first press changes
        // the address alone, the second opens Users & Roles (Rule 15a).
        await expect(managerPage).toHaveURL(/\/invitation\/create\/userRoleAssignment#userDetails$/);
        await managerPage.goBack();
        await expect(managerPage).toHaveURL(/\/invitation\/create\/userRoleAssignment$/);
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();
        await expect(wizard.emailInput).toHaveValue(otherEmail);
        await managerPage.goBack();
        await expect(managerPage).toHaveURL(new RegExp(`/${path}/management/settings/access$`));
        await expect(usersRoles.pageHeading).toBeVisible();

        // An address with no dot after the "@": "Enter details" opens with
        // its Email field empty (Fields; the address above is the control).
        await usersRoles.inviteButton.click();
        await wizard.searchAndContinue(`new${tag}@localhost`);
        await expect(wizard.missNotice).toBeVisible();
        await expect(wizard.emailInput).toHaveValue('');

        // "Cancel" on "Enter details", nothing typed there: the question with
        // its two answers; "Go Back" returns to the step (Rule 15).
        await wizard.openCancelDialog();
        await expect(wizard.cancelDialog).toContainText('Cancel Invitation');
        await expect(wizard.cancelDialog.getByRole('button')).toHaveText(['Cancel Invite', 'Go Back']);
        await wizard.cancelDialog.getByRole('button', {name: 'Go Back'}).click();
        await expect(wizard.cancelDialog).toBeHidden();
        await expect(wizard.stepHeading(/Enter details/)).toBeVisible();

        // A reload of "Enter details": an empty "Search User", no question
        // (Rule 15a).
        await managerPage.reload();
        await expect(wizard.stepHeading(/Search User/)).toBeVisible();
        await expect(wizard.stepHeading(/Enter details/)).toHaveCount(0);
        await expect(wizard.searchInput).toHaveValue('');
        expect(questions.messages).toEqual([]);

        // "Search User": the miss answers "The user does not have a role in
        // this journal" and "Enter details" arrives with the address in Email
        // (sendInvitation, which opens the wizard afresh: after the reload
        // above the rail does not mark "Search User" as done, and the second
        // walk below is compared with this one). "Enter details": the new row's masthead select
        // starts blank; Reviewer replaces it with fixed text, nothing to
        // select, "Does not appear on the masthead" on a new journal, which
        // lists no reviewers (Fields). The role row helper then picks the
        // offered role, which brings the select back.
        const first = await sendInvitation(managerPage, path, {
            search: recipient,
            givenName: 'Nova',
            subject,
            onDetails: async () => {
                const row = wizard.newRoleRow();
                const masthead = wizard.newRoleMastheadSelect(row);
                await expect(masthead).toHaveValue('');
                await expect(row.getByRole('combobox')).toHaveCount(2);
                await row.getByLabel(/^Select a new role/).selectOption({label: 'Reviewer'});
                await expect(row.getByText(HIDDEN, {exact: true})).toBeVisible();
                await expect(masthead).toHaveCount(0);
                await expect(row.getByRole('combobox')).toHaveCount(1);
            },
            // "Find Template" on the compose step: the invitation's own
            // template alone until something is typed; another one picked
            // replaces the subject and the body at once; the invitation's own
            // picked again brings its subject and body back (Fields).
            onCompose: async () => {
                const ownBody = await wizard.readBody();
                expect(ownBody).toContain('you have been invited by');
                await expect(wizard.subjectInput).toHaveValue(OWN_SUBJECT);
                await expect(wizard.templateResults).toHaveCount(1);
                await expect(wizard.template('User Invited to Role Notification')).toBeVisible();
                await wizard.findTemplate('Password');
                await wizard.template('Password Reset Confirm').click();
                await expect(wizard.subjectInput).toHaveValue('Password Reset Confirmation');
                await expect(wizard.bodyEditor).toContainText('request to reset your password');
                await expect(wizard.bodyEditor).not.toContainText('you have been invited by');
                await expect(managerPage.getByRole('dialog')).toHaveCount(0);
                await wizard.findTemplate('');
                await expect(wizard.templateResults).toHaveCount(1);
                await wizard.template('User Invited to Role Notification').click();
                await expect(wizard.subjectInput).toHaveValue(OWN_SUBJECT);
                await expect(wizard.bodyEditor).toContainText('you have been invited by');
                expect(await wizard.readBody()).toBe(ownBody);
            },
            // The "Invitation Sent" dialog reads the sentence of Rule 15,
            // {email} the address searched.
            onSent: async () => {
                await expect(wizard.sentDialog).toContainText(
                    `${recipient} has been invited to a new role in OJS. The invitation is listed under Invitations on the Users & Roles page while it awaits their answer.`
                );
            },
        });
        expect(questions.messages).toEqual([]);
        questions.stop();

        // "View All Users" returned the browser to Users & Roles (Rule 15),
        // where the Invitations table shows the row as "Invited {date}".
        await expect(managerPage).toHaveURL(new RegExp(`/${path}/management/settings/access`));
        await expect(usersRoles.invitationsHeading(1)).toBeVisible();
        const row = usersRoles.invitationRow(recipient);
        await expect(row).toBeVisible();
        await expect(row).toContainText(`Invited ${today()}`);
        await expect(row).toContainText(ROLE);

        // The recipient's mailbox holds the invitation, sent from the Journal
        // Manager, listing the offered role with its start date and masthead
        // visibility and the accept and decline links (Side effects).
        const links = await invitationLinks(pkpMail, {to: recipient, contains: subject});
        expect(links.from.Address).toBe(`${manager}@mail.test`);
        const mailText = links.text.replace(/\s+/g, ' ');
        expect(mailText).toContain('Newly assigned roles');
        expect(mailText).toContain(ROLE);
        expect(mailText).toContain(`Starting from ${today()}`);
        expect(mailText).toMatch(new RegExp(`masthead as an? ${ROLE}`));
        expect(links.accept).toContain('/invitation/accept');
        expect(links.decline).toContain('/invitation/decline');

        // The greeting opens "Dear Nova,", the Given Name entered on "Enter
        // details" (Side effects).
        expect(mailText).toContain('Dear Nova,');

        // The subject is the marker typed on the compose step, the body that
        // step's text word for word, with the names and the role lines in
        // place of its codes in curly brackets (Side effects).
        expect(links.subject).toBe(subject);
        expect(first.body).toMatch(/\{\$\w+\}/);
        expect(mailWords(links.text)).toMatch(bodyPattern(first.body));
        expect(mailText).not.toMatch(/\{\$/);

        // A second send to the same address: the wizard gives no hint that a
        // pending invitation exists (the "Enter details" step reads exactly as
        // on the first walk), and afterwards the Invitations table holds only
        // the newer row (Rule 3). The second email bounds the table read.
        const second = await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        expect(second.detailsText).toBe(first.detailsText);
        await expect.poll(() => pkpMail.count({to: recipient, contains: subject})).toBe(2);
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(1)).toBeVisible();
        await expect(usersRoles.invitationRow(recipient)).toHaveCount(1);

        // The wizard's address, typed: the Journal Manager's own typing
        // opens "Search User" (the positive control), while the Section
        // Editor and the Editor without "Permit changes to Settings", each in
        // a browser of their own, get the access-denied page (Actors row 2).
        const address = first.wizard.createAddress(path);
        await managerPage.goto(address);
        await expect(first.wizard.stepHeading(/Search User/)).toBeVisible();
        await expect(first.wizard.searchInput).toBeVisible();
        for (const username of [sectionEditor, editor]) {
            const deniedPage = await (await asUser(username)).newPage();
            const denied = new SendInvitationWizard(deniedPage);
            await deniedPage.goto(address);
            await expect(denied.accessDenied).toBeVisible();
            await expect(denied.searchInput).toHaveCount(0);
            await expect(denied.stepHeading(/Search User/)).toHaveCount(0);
        }

        // The same address, signed out (the fixture page has no session):
        // the sign-in screen opens.
        await page.goto(address);
        await expect(page).toHaveURL(new RegExp(`/${path}/login`));
        await new LoginPage(page).expectForm();
        await expect(new SendInvitationWizard(page).searchInput).toHaveCount(0);

        // Control: under Current Users the address has no row, the manager's
        // own row bounding the list read (Rule 9).
        await usersRoles.goto();
        await expect(usersRoles.userRow(`${manager}@mail.test`)).toBeVisible();
        await expect(usersRoles.usersTable).not.toContainText(recipient);
    });

    test('S2: newcomer accepts and gets an account', {tag: '@smoke'}, async ({page, asUser, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const subject = `Invitation${tag}`;
        const username = `acc${tag}`;
        const password = `Password${tag}`;
        const {path, manager} = await seedJournal(ojsApi, tag);

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        const links = await invitationLinks(pkpMail, {to: recipient, contains: subject});
        const usersRoles = new UsersRolesPage(managerPage, path);

        // Signed out, the accept link opens the wizard on "Create OJS account"
        // with no "Verify ORCID iD" step, ORCID being off on this journal
        // (Rule 5; the rail's own "Create OJS account" pill is the control).
        const wizard = new AcceptInvitationWizard(page);
        await wizard.open(links.accept);
        await wizard.expectOnAccountStep();
        await expect(wizard.stepPill('Create OJS account')).toBeVisible();
        await expect(wizard.stepPill('Verify ORCID iD')).toHaveCount(0);
        await expect(page.getByText('Verify ORCID iD')).toHaveCount(0);

        /** The step stayed on "Create OJS account" with exactly these messages. */
        const expectRefused = async (messages) => {
            await expect(wizard.fieldErrors).toContainText(messages);
            await wizard.expectOnAccountStep();
            await expect(wizard.stepHeading(/Enter details/)).toHaveCount(0);
        };

        // "Create OJS account" left empty: the consent's sentence alone; with
        // the consent ticked, one under each empty box (Fields).
        await wizard.saveAndContinueButton.click();
        await expectRefused([CONSENT_REQUIRED]);
        await wizard.privacyCheckbox.check();
        await wizard.saveAndContinueButton.click();
        await expectRefused(['The username field cannot be null.', 'The password field cannot be null.']);
        await wizard.expectAbove(wizard.usernameInput, wizard.fieldErrors.first());
        await wizard.expectAbove(wizard.fieldErrors.first(), wizard.passwordInput);
        await wizard.expectAbove(wizard.passwordInput, wizard.fieldErrors.last());

        // "Create OJS account": the chosen username and password, the consent
        // still ticked. A username of 33 characters is refused under its
        // field (Fields).
        await expect(wizard.privacyCheckbox).toBeChecked();
        await wizard.submitAccount({username: 'a'.repeat(33), password});
        await expectRefused(['This may not be greater than 32 characters.']);
        await wizard.expectAbove(wizard.usernameInput, wizard.fieldErrors.first());
        await wizard.expectAbove(wizard.fieldErrors.first(), wizard.passwordInput);

        // The Password field states its minimum (six characters on a default
        // install); Pass5 is refused under it (Fields, Settings). The
        // accepted password below is the control.
        await expect(wizard.passwordHint).toHaveText(/at least 6 characters long/);
        await wizard.submitAccount({username, password: 'Pass5'});
        await expectRefused(['This must be at least 6 characters.']);
        await wizard.expectAbove(wizard.passwordInput, wizard.fieldErrors.first());

        // A username already in use, the Journal Manager's: the sentence
        // shows under Username and the step stays (Fields; the chosen
        // username's "Save and continue" below is the control).
        await wizard.submitAccount({username: manager, password});
        await expectRefused([`There is already an existing user with the username ${manager}. Try another one.`]);
        await wizard.expectAbove(wizard.usernameInput, wizard.fieldErrors.first());
        await wizard.expectAbove(wizard.fieldErrors.first(), wizard.passwordInput);

        // "Cancel" on "Enter details": "Cancel Invitation Process" lands the
        // signed-out newcomer on the sign-in screen, and the manager's row
        // still reads "Invited {date}" (Rule 17).
        await wizard.createAccount({username, password});
        await wizard.expectOnDetailsStep();
        await wizard.cancelProcess();
        await page.waitForURL(/\/login/, {waitUntil: 'commit'});
        await new LoginPage(page).expectForm();
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(1)).toBeVisible();
        await expect(usersRoles.invitationRow(recipient)).toContainText(`Invited ${today()}`);

        /**
         * "Create OJS account" as a reopened link shows it: the saved username
         * kept, the Password box empty, the consent unticked (Rules 17, 17a).
         */
        const expectReopened = async () => {
            await wizard.expectLoaded();
            await wizard.expectOnAccountStep();
            await expect(wizard.usernameInput).toHaveValue(username);
            await expect(wizard.passwordInput).toHaveValue('');
            await expect(wizard.privacyCheckbox).not.toBeChecked();
        };

        // The accept link, reopened (Rule 17; the kept username is the control).
        await wizard.open(links.accept);
        await expectReopened();

        // "Privacy Statement" in the consent's label: the journal's page in
        // the same tab, with no question; the browser's own Back reopens the
        // step, the username saved before still there (Fields). The password
        // retyped and the consent ticked.
        const questions = recordBrowserDialogs(page);
        await wizard.privacyStatementLink.click();
        await expect(page).toHaveURL(new RegExp(`/${path}/about/privacy$`));
        await expect(page.getByRole('heading', {name: 'Privacy Statement', level: 1})).toBeVisible();
        expect(page.context().pages()).toHaveLength(1);
        expect(questions.messages).toEqual([]);
        questions.stop();
        await page.goBack();
        await expectReopened();
        await wizard.resumeAccount(password);

        // "Enter details" arrives holding the Given Name the Journal Manager
        // entered (Fields, accept wizard).
        await wizard.expectOnDetailsStep();
        await expect(wizard.givenNameInput).toHaveValue('Nova');

        // The wizard's own "Back" on "Enter details", nothing typed there:
        // "Create OJS account" with the username, the password and the
        // privacy consent as they were left (Rule 17a); "Save and continue"
        // opens "Enter details" again, where Quill and Canada go in.
        await wizard.back();
        await wizard.expectOnAccountStep();
        await expect(wizard.stepHeading(/Enter details/)).toHaveCount(0);
        await expect(wizard.usernameInput).toHaveValue(username);
        await expect(wizard.passwordInput).toHaveValue(password);
        await expect(wizard.privacyCheckbox).toBeChecked();
        await wizard.saveAndContinueButton.click();
        await wizard.expectOnDetailsStep();
        await wizard.familyNameInput.fill('Quill');
        await wizard.fillDetails({country: 'CA'});

        // "Review & create account": the username and Canada; its Edit button
        // reopens "Enter details", whose "Save and continue" returns here.
        await wizard.expectOnReviewStep();
        await expect(wizard.reviewValue('Username')).toHaveText(username);
        await expect(wizard.reviewValue('Country of affiliation')).toHaveText('Canada');
        await wizard.editButton.click();
        await wizard.expectOnDetailsStep();
        await expect(wizard.countrySelect).toBeVisible();
        await wizard.saveAndContinueButton.click();
        await wizard.expectOnReviewStep();

        // The manager's Invitations row meanwhile: the name saved on "Enter
        // details" beside the address the invitation was sent to (Rule 11a).
        await usersRoles.goto();
        await expect(usersRoles.invitationRow(recipient)).toContainText('Nova Quill');

        // A reload of "Review & create account": "Create OJS account" as a
        // reopened link shows it; retyped, "Save and continue" opens "Enter
        // details" with what that step last saved, whose "Save and continue"
        // returns to the review step (Rule 17a).
        await wizard.reload();
        await expect(wizard.stepHeading(/Review & create account/)).toHaveCount(0);
        await expectReopened();
        await wizard.resumeAccount(password);
        await wizard.expectOnDetailsStep();
        await expect(wizard.givenNameInput).toHaveValue('Nova');
        await expect(wizard.familyNameInput).toHaveValue('Quill');
        await expect(wizard.countrySelect.locator('option:checked')).toHaveText('Canada');
        await wizard.saveAndContinueButton.click();
        await wizard.expectOnReviewStep();
        await expect(wizard.reviewValue('Username')).toHaveText(username);

        // The browser's own Back on the review step: the step stays, and only
        // the end of the address changes (Rule 17a).
        await expect(page).toHaveURL(/#userCreateReview$/);
        const reviewAddress = page.url();
        await page.goBack();
        await expect(page).not.toHaveURL(/#userCreateReview$/);
        expect(page.url().replace(/#.*$/, '')).toBe(reviewAddress.replace(/#.*$/, ''));
        await wizard.expectOnReviewStep();
        await expect(wizard.acceptButton).toBeVisible();
        await expect(wizard.stepHeading(/Enter details/)).toHaveCount(0);

        // "Accept And Continue to OJS": a dialog announces the new role, whose
        // "View All Submissions" leads out of the wizard (Rule 8). Where it
        // lands is register A4, not asserted.
        await wizard.accept();
        await wizard.viewAllSubmissionsButton.click();
        await page.waitForURL((url) => !url.pathname.includes('/invitation/'), {waitUntil: 'commit'});

        // The new credentials work via a fresh sign-in.
        await expectSignsIn(browser, baseURL, username, password);

        // Control: the invitation's row is gone from the manager's Invitations
        // table, beside the account now holding the role (Rule 11).
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(0)).toBeVisible();
        await expect(usersRoles.invitationRow(recipient)).toHaveCount(0);
        await usersRoles.expectRoleDates(recipient, {[ROLE]: today()});
    });

    test('S3: existing user accepts an additional role', async ({page, asUser, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const invitee = `ex${tag}`;
        const inviteeEmail = `${invitee}@mail.test`;
        const disabledUser = `dis${tag}`;
        const disabledEmail = `${disabledUser}@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedJournal(ojsApi, tag, [
            {username: invitee, roles: ['author', 'reader']},
            {username: disabledUser, roles: ['author', 'reader'], disabled: true},
        ]);

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        const usersRoles = new UsersRolesPage(managerPage, path);
        const wizard = new SendInvitationWizard(managerPage);
        const authorRow = wizard.currentRoleRow('Author');
        const readerRow = wizard.currentRoleRow('Reader');
        const mastheadRequests = [];
        managerPage.on('request', (r) => {
            if (r.url().includes('/masthead/')) mastheadRequests.push(r.url());
        });

        /** Rule 14's inactive half, the same on both paths: no role row, two buttons shown but inactive. */
        const expectNoRoleToAdd = async () => {
            await expect(wizard.disabledWarning).toBeVisible();
            await expect(wizard.disabledInstructions).toBeVisible();
            await expect(wizard.addAnotherRoleButton).toBeVisible();
            await expect(wizard.addAnotherRoleButton).toBeDisabled();
            await expect(wizard.saveAndContinueButton).toBeVisible();
            await expect(wizard.saveAndContinueButton).toBeDisabled();
            // The step holds no new-role row (the enabled user's search below
            // is the control).
            await expect(wizard.roleRows()).toHaveCount(2);
            await expect(wizard.newRoleSelects).toHaveCount(0);
        };

        // The disabled user on "Search User": the warning with its
        // instructions, no role row to add, each held role with an active
        // masthead select and an active "Remove Role" (Rule 14).
        await usersRoles.goto();
        await usersRoles.inviteButton.click();
        await wizard.searchAndContinue(disabledEmail);
        await expectNoRoleToAdd();
        for (const row of [authorRow, readerRow]) {
            await expect(wizard.mastheadSelect(row)).toBeEnabled();
            await expect(wizard.mastheadSelect(row)).toHaveValue('true');
            await expect(wizard.removeRoleButton(row)).toBeEnabled();
        }

        // The disabled user's masthead select: "Confirm" applies the change at
        // once (Rule 14; the email it sends is register A9, not read).
        await wizard.confirmMasthead(authorRow, HIDDEN);

        // Edit on the disabled user's row, Users & Roles reached by its typed
        // address: the same warning above their details and current roles,
        // the same inactive buttons, the Author row on the new choice.
        await usersRoles.goto();
        await usersRoles.editUser(disabledEmail);
        await expectNoRoleToAdd();
        await wizard.expectAbove(wizard.disabledWarning, managerPage.getByText(disabledEmail).first());
        await wizard.expectAbove(wizard.disabledWarning, authorRow);
        await expect(wizard.mastheadSelect(authorRow)).toHaveValue('false');
        await expect(wizard.mastheadSelect(readerRow)).toHaveValue('true');

        // The disabled user's "Remove Role" on the Reader row: the row stays,
        // ended today, and still no role can be added (Rules 13, 14; this
        // email is A9's too).
        await wizard.openRemoveRole(readerRow);
        await wizard.confirmRemoveRole();
        await wizard.expectRoleEnded(readerRow, 'Reader', today());
        await expect(wizard.removeRoleButton(authorRow)).toBeEnabled();
        await expectNoRoleToAdd();

        // The user's address in capitals: a miss, the address in the Email
        // field as for a newcomer (Fields; the exact address below is found).
        await usersRoles.goto();
        await usersRoles.inviteButton.click();
        await wizard.searchAndContinue(inviteeEmail.toUpperCase());
        await expect(wizard.missNotice).toBeVisible();
        await expect(wizard.existingNotice).toHaveCount(0);
        await expect(wizard.emailInput).toHaveValue(inviteeEmail.toUpperCase());

        // "Search User": the user exists, their details shown read-only (no
        // Email or name field; the Email box just read is the control).
        await usersRoles.goto();
        await usersRoles.inviteButton.click();
        await wizard.searchAndContinue(inviteeEmail);
        await expect(wizard.existingNotice).toBeVisible();
        await expect(managerPage.locator('main').getByText(inviteeEmail)).toBeVisible();
        await expect(wizard.disabledWarning).toHaveCount(0);
        await expect(wizard.emailInput).toHaveCount(0);
        await expect(managerPage.getByLabel(/^Given Name/)).toHaveCount(0);
        await expect(managerPage.getByLabel(/^Family Name/)).toHaveCount(0);

        // The held roles on "Enter details": above the new-role row, each with
        // a masthead select and "Remove Role" (Rule 13a), and neither offered
        // under "Select a new role" (Fields; the offered role is the control).
        await expect(wizard.newRoleSelects).toHaveCount(1);
        for (const row of [authorRow, readerRow]) {
            await expect(wizard.mastheadSelect(row)).toHaveValue('true');
            await expect(wizard.removeRoleButton(row)).toBeVisible();
            await wizard.expectAbove(row, wizard.newRoleRow());
        }
        await expect(wizard.roleOption(wizard.newRoleRow(), ROLE)).toHaveCount(1);
        await expect(wizard.roleOption(wizard.newRoleRow(), 'Author')).toHaveCount(0);
        await expect(wizard.roleOption(wizard.newRoleRow(), 'Reader')).toHaveCount(0);

        // "Cancel" on the masthead confirmation: the select is back on "Appear
        // on the masthead" and nothing changed, no request made (Rule 13a;
        // the "Confirm" below is the control, one request and one email).
        mastheadRequests.length = 0;
        await wizard.pickMasthead(authorRow, HIDDEN);
        await wizard.mastheadDialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(wizard.mastheadDialog).toBeHidden();
        await expect(wizard.mastheadSelect(authorRow)).toHaveValue('true');
        expect(mastheadRequests).toHaveLength(0);

        // "Confirm" on the masthead confirmation: the change applies at once
        // and the user's mailbox holds the masthead email (Rule 13a, Side
        // effects).
        await wizard.confirmMasthead(authorRow, HIDDEN);
        expect(mastheadRequests).toHaveLength(1);
        await pkpMail.find({to: inviteeEmail, subject: MASTHEAD_SUBJECT});

        // "Remove Role" on the Reader row, the new-role row filled in first:
        // the role ends at once, the new-role row keeps what was filled in,
        // and the user's mailbox holds the removal email (Rule 13a).
        await wizard.fillRoleRow({role: ROLE, startDate: today()});
        await wizard.openRemoveRole(readerRow);
        await wizard.confirmRemoveRole();
        await wizard.expectRoleEnded(readerRow, 'Reader', today());
        const filledRow = wizard.newRoleRow();
        await expect(filledRow.locator('select[name="userGroupId"] option:checked')).toHaveText(ROLE);
        await expect(filledRow.locator('input[name="dateStart"]')).toHaveValue(today());
        await expect(wizard.newRoleMastheadSelect(filledRow).locator('option:checked')).toHaveText(SHOWN);
        await pkpMail.find({to: inviteeEmail, subject: ROLE_ENDED_SUBJECT});

        // Leaving without sending, by typing the Users & Roles address: no
        // question is asked and the Invitations table gains no row (Rule 15);
        // Edit on the user's row shows both changes, which stay though
        // nothing was sent (Rule 13a).
        const questions = recordBrowserDialogs(managerPage);
        await usersRoles.goto();
        expect(questions.messages).toEqual([]);
        questions.stop();
        await expect(usersRoles.invitationsHeading(0)).toBeVisible();
        await expect(usersRoles.userRow(inviteeEmail)).toBeVisible();
        await expect(usersRoles.invitationRow(inviteeEmail)).toHaveCount(0);
        await usersRoles.editUser(inviteeEmail);
        await expect(wizard.mastheadSelect(authorRow)).toHaveValue('false');
        await wizard.expectRoleEnded(readerRow, 'Reader', today());

        // "Enter details" and the compose step: back on Users & Roles, the same
        // search, one new role row, sent.
        await sendInvitation(managerPage, path, {search: inviteeEmail, expectExisting: true, subject});

        // The recipient's mailbox: Author under "Already assigned roles" and,
        // below that, the offered role under "Newly assigned roles"; Author's
        // line carries the sentence of the choice confirmed above (Side
        // effects, Rule 13a), the offered role's "will appear" sentence being
        // the control. The masthead email came once: the "Cancel" above sent
        // none.
        const links = await invitationLinks(pkpMail, {to: inviteeEmail, contains: subject});
        const {held, offered} = roleLists(links.text);
        expect(Object.keys(held)).toContain('Author');
        expect(held.Author).toMatch(/Your name will not appear in .+'s masthead as an? Author\.$/);
        expect(Object.keys(offered)).toEqual([ROLE]);
        expect(offered[ROLE]).toMatch(new RegExp(`Your name will appear in .+'s masthead as an? ${ROLE}\\.$`));
        expect(await pkpMail.count({to: inviteeEmail, subject: MASTHEAD_SUBJECT})).toBe(1);

        // Signed out, the review step opens directly: no password prompt, no
        // account fields (Rule 6; ORCID off per Rule 5).
        const acceptWizard = new AcceptInvitationWizard(page);
        await acceptWizard.open(links.accept);
        await acceptWizard.expectOnReviewStep();
        await expect(acceptWizard.acceptButton).toBeVisible();
        await expect(acceptWizard.passwordInput).toHaveCount(0);
        await expect(acceptWizard.usernameInput).toHaveCount(0);

        // The link opened, the accept button not pressed: the manager's row
        // still reads "Invited {date}" (Rule 5).
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(1)).toBeVisible();
        await expect(usersRoles.invitationRow(inviteeEmail)).toContainText(`Invited ${today()}`);

        await acceptWizard.accept();

        // Signing in the usual way succeeds (the landing itself is register
        // A4, not asserted)...
        await expectSignsIn(browser, baseURL, invitee, invitee + invitee);

        // ...and the user's row under Current Users lists Author and the
        // offered role. Control: the invitation's row is gone (Rule 11), where
        // it still stood before the accept button was pressed.
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(0)).toBeVisible();
        await expect(usersRoles.invitationRow(inviteeEmail)).toHaveCount(0);
        await usersRoles.expectRoleDates(inviteeEmail, {Author: today(), [ROLE]: today()});

        // The Journal Manager's mailbox: no email about the acceptance (Side
        // effects, "No notice to the inviter"). The bound is a mail sent after
        // it: the Author row's choice put back, which emails the user again.
        await usersRoles.editUser(inviteeEmail);
        await wizard.confirmMasthead(authorRow, SHOWN);
        await expect.poll(() => pkpMail.count({to: inviteeEmail, subject: MASTHEAD_SUBJECT})).toBe(2);
        expect(await pkpMail.count({to: `${manager}@mail.test`})).toBe(0);
    });

    test('S4: recipient declines', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const author = `ex${tag}`;
        const authorEmail = `${author}@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedJournal(ojsApi, tag, [{username: author, roles: ['author']}]);

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        const usersRoles = new UsersRolesPage(managerPage, path);
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        const links = await invitationLinks(pkpMail, {to: recipient, contains: subject});
        await sendInvitation(managerPage, path, {search: authorEmail, expectExisting: true, subject});
        const authorLinks = await invitationLinks(pkpMail, {to: authorEmail, contains: subject});
        const confirmDecline = (p) => p.getByRole('button', {name: 'Confirm Decline Invitation'});

        // The decline link asks for confirmation; only the button declines (Rule 10).
        await page.goto(links.decline);
        await expect(page.getByRole('heading', {name: 'Decline Invitation'})).toBeVisible();
        await expect(page.getByText('Are you sure you want to decline this invitation?')).toBeVisible();

        // The page open, not yet confirmed: the manager's row still reads
        // "Invited {date}" (Rule 10).
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(2)).toBeVisible();
        await expect(usersRoles.invitationRow(recipient)).toContainText(`Invited ${today()}`);

        await confirmDecline(page).click();
        await page.waitForURL(/\/login/, {waitUntil: 'commit'});

        // No role granted, row gone: the Author's row, still there, bounds the
        // Invitations read and the manager's the users list's.
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(1)).toBeVisible();
        await expect(usersRoles.invitationRow(authorEmail)).toBeVisible();
        await expect(usersRoles.invitationRow(recipient)).toHaveCount(0);
        await expect(usersRoles.userRow(`${manager}@mail.test`)).toBeVisible();
        await expect(usersRoles.usersTable).not.toContainText(recipient);

        // The Author's decline link, signed in: the Author's My Submissions,
        // still signed in; that row is gone too and the Author holds Author
        // alone (Rule 10).
        const authorPage = await (await asUser(author)).newPage();
        await authorPage.goto(authorLinks.decline);
        await confirmDecline(authorPage).click();
        await new MySubmissionsPage(authorPage, path).expectLanded();
        await expect(new LoginPage(authorPage).form).toHaveCount(0);
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(0)).toBeVisible();
        await expect(usersRoles.invitationRow(authorEmail)).toHaveCount(0);
        await usersRoles.expectRoleDates(authorEmail, {Author: today()});

        // The manager closes the journal to registration; "Register" on the
        // first recipient's "Invitation Unavailable" then opens the page that
        // says so (Rule 4a).
        const access = new SiteAccessTab(managerPage, path);
        await access.goto();
        await access.radio(CLOSED_TO_REGISTRATIONS).check();
        expect((await access.save()).status()).toBe(200);
        await page.goto(links.accept);
        await expect(unavailable(page)).toBeVisible();
        await page.getByRole('link', {name: 'Register', exact: true}).click();
        await expect(page).toHaveURL(new RegExp(`/${path}/user/register$`));
        await expect(page.getByText('This journal is currently not accepting user registrations.')).toBeVisible();

        // Control: both emailed links of both invitations now show
        // "Invitation Unavailable" (Rule 4).
        for (const link of [links.accept, links.decline, authorLinks.accept, authorLinks.decline]) {
            await page.goto(link);
            await expect(unavailable(page)).toBeVisible();
            await expect(confirmDecline(page)).toHaveCount(0);
        }
    });

    test('S5: manager cancels a pending invitation', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedJournal(ojsApi, tag);

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        const links = await invitationLinks(pkpMail, {to: recipient, contains: subject});

        const usersRoles = new UsersRolesPage(managerPage, path);
        await usersRoles.goto();
        const row = usersRoles.invitationRow(recipient);
        await expect(row).toBeVisible();
        await usersRoles.rowAction(row, 'Cancel Invite');

        // The confirmation recaps the invitee: email, role, status and
        // affiliation (none was entered, so the label stands alone; Rule 16).
        const dialog = managerPage.getByRole('dialog').filter({hasText: 'Cancel Invitation'});
        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText(recipient);
        await expect(dialog).toContainText(ROLE);
        await expect(dialog).toContainText(`Invited ${today()}`);
        await expect(dialog).toContainText('Affiliation:');
        await dialog.getByRole('button', {name: 'Cancel Invitation', exact: true}).click();

        // The row disappears; the accept link shows "Invitation Unavailable"
        // with Login and Register (Rules 4, 16).
        await expect(usersRoles.invitationsHeading(0)).toBeVisible();
        await expect(usersRoles.invitationRow(recipient)).toHaveCount(0);
        const button = (p, name) => p.getByRole('link', {name, exact: true});
        await page.goto(links.accept);
        await expect(unavailable(page)).toBeVisible();
        await expect(button(page, 'Login')).toBeVisible();
        await expect(button(page, 'Register')).toBeVisible();

        // The same link in the Journal Manager's browser: the same page with
        // both buttons; "Login" opens the Dashboard's "Assigned to me", their
        // usual landing page, "Register" the page titled "Registration
        // complete" (Rule 4a).
        await managerPage.goto(links.accept);
        await expect(unavailable(managerPage)).toBeVisible();
        await expect(button(managerPage, 'Register')).toBeVisible();
        await button(managerPage, 'Login').click();
        await expect(managerPage).toHaveURL(/\/dashboard\/editorial\?currentViewId=assigned-to-me/);
        await new EditorialDashboardPage(managerPage, path).expectViewHeading('Assigned to me');
        await managerPage.goto(links.accept);
        await expect(unavailable(managerPage)).toBeVisible();
        await button(managerPage, 'Register').click();
        await expect(managerPage).toHaveTitle(/^Registration complete/);

        // Control: the same accept link with the last two characters of its
        // key cut off shows a not-found error, never the "Invitation
        // Unavailable" page just read (Rule 4).
        expect(links.accept).toMatch(/[?&]key=\w{3,}$/);
        const truncated = await page.goto(links.accept.slice(0, -2));
        expect(truncated && truncated.status()).toBe(404);
        await expect(page.getByRole('heading', {name: '404 Not Found'})).toBeVisible();
        await expect(unavailable(page)).toHaveCount(0);
    });

    test('S6: manager edits a pending invitation (edit = replace)', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const firstMarker = `${tag}first`;
        const secondMarker = `${tag}second`;
        const {path, manager} = await seedJournal(ojsApi, tag);
        // The second scratch journal, managed by the same Journal Manager: a
        // second request naming the existing account (fn-s).
        const otherPath = `${tag}b`;
        await ojsApi.createContext({tag: otherPath, users: [{username: manager, roles: ['manager']}]});

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject: firstMarker});
        const firstLinks = await invitationLinks(pkpMail, {to: recipient, contains: firstMarker});

        const usersRoles = new UsersRolesPage(managerPage, path);
        await usersRoles.goto();
        await usersRoles.rowAction(usersRoles.invitationRow(recipient), 'Edit');

        // The warning dialog announces cancel-and-resend (Rule 12).
        const dialog = managerPage.getByRole('dialog').filter({hasText: 'Edit Invitation'});
        await expect(dialog).toContainText('the current invitation will be canceled');
        await dialog.getByRole('button', {name: 'Edit Invitation'}).click();

        // The wizard reopens prefilled, without the search step, the
        // browser's address ending in the invitation's number.
        const wizard = new SendInvitationWizard(managerPage);
        await expect(wizard.stepHeading(/STEP 1 - Enter details/)).toBeVisible();
        await expect(wizard.stepPill('Enter details')).toBeVisible();
        await expect(wizard.stepPill('Search User')).toHaveCount(0);
        await expect(wizard.emailInput).toHaveValue(recipient);
        await expect(managerPage).toHaveURL(new RegExp(`/${path}/invitation/edit/\\d+$`));
        const editAddress = managerPage.url();

        // The number under the second journal's address: "404 Not Found";
        // the first journal's address with a number no invitation has: the
        // same page (Actors row 3).
        const notFound = managerPage.getByRole('heading', {name: '404 Not Found'});
        for (const address of [
            editAddress.replace(`/${path}/`, `/${otherPath}/`),
            editAddress.replace(/\/edit\/\d+$/, '/edit/99999999'),
        ]) {
            const response = await managerPage.goto(address);
            expect(response && response.status()).toBe(404);
            await expect(notFound).toBeVisible();
            await expect(wizard.emailInput).toHaveCount(0);
            await expect(wizard.stepHeading(/Enter details/)).toHaveCount(0);
        }

        // The number under its own journal's address, typed: the edit wizard
        // opens prefilled (the positive control for the two pages above).
        await managerPage.goto(editAddress);
        await expect(wizard.stepHeading(/STEP 1 - Enter details/)).toBeVisible();
        await expect(wizard.stepPill('Search User')).toHaveCount(0);
        await expect(wizard.emailInput).toHaveValue(recipient);
        await expect(notFound).toHaveCount(0);

        // Change the role set and send the replacement (the prefilled row is a
        // "Select a new role" row — the newcomer has no current groups).
        await wizard.fillRoleRow({role: 'Author', startDate: today()});
        await wizard.saveAndContinue();
        await wizard.setSubject(secondMarker);
        await wizard.send();
        await wizard.dismissSentDialog();

        // The second email's links work (positive control): its accept link
        // opens the accept wizard, its decline link the "Decline Invitation"
        // page (left unconfirmed)...
        const secondLinks = await invitationLinks(pkpMail, {to: recipient, contains: secondMarker});
        await page.goto(secondLinks.accept);
        const acceptWizard = new AcceptInvitationWizard(page);
        await acceptWizard.expectOnAccountStep();
        const declineHeading = page.getByRole('heading', {name: 'Decline Invitation'});
        const confirmDecline = page.getByRole('button', {name: 'Confirm Decline Invitation'});
        await page.goto(secondLinks.decline);
        await expect(declineHeading).toBeVisible();
        await expect(confirmDecline).toBeVisible();

        // ...while the first email's links no longer do: its accept link
        // opens no accept wizard, its decline link no "Decline Invitation"
        // page (Rule 12; the page they show is register A3, not asserted).
        await page.goto(firstLinks.accept);
        await expect(acceptWizard.stepHeading(/Create OJS account/)).toHaveCount(0);
        await expect(acceptWizard.acceptButton).toHaveCount(0);
        await page.goto(firstLinks.decline);
        await expect(declineHeading).toHaveCount(0);
        await expect(confirmDecline).toHaveCount(0);
    });

    test('S7: wrong person signed in is refused until they log out', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const invitee = `ex${tag}`;
        const inviteeEmail = `${invitee}@mail.test`;
        const bystander = `by${tag}`;
        const newcomer = `rcpt${tag}n@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedJournal(ojsApi, tag, [
            {username: invitee, roles: ['author']},
            {username: bystander, roles: ['author']},
        ]);

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        await sendInvitation(managerPage, path, {search: inviteeEmail, expectExisting: true, subject});
        const links = await invitationLinks(pkpMail, {to: inviteeEmail, contains: subject});

        const page = await (await asUser(bystander)).newPage();
        const wizard = new AcceptInvitationWizard(page);
        const loginPage = new LoginPage(page);
        /** Rule 6's refusal, with its "Logout" button. */
        const expectRefused = async () => {
            await expect(wizard.refusal).toContainText('You\'re logged in as a different user.');
            await expect(wizard.logoutButton).toBeVisible();
        };

        // The accept link in the bystander's browser: refused. Escape closes
        // the refusal and leads out of the wizard to the bystander's My
        // Submissions, still signed in (Rule 6).
        await page.goto(links.accept);
        await expectRefused();
        await page.keyboard.press('Escape'); // lint-ok: escape the scenario's own step, on the refusal window
        await new MySubmissionsPage(page, path).expectLanded();
        await expect(wizard.refusal).toHaveCount(0);
        await expect(loginPage.form).toHaveCount(0);

        // A newcomer's invitation, sent with no name: greeted by the address
        // (Side effects).
        await sendInvitation(managerPage, path, {
            search: newcomer,
            subject,
            onDetails: async (sendWizard) => {
                await expect(sendWizard.givenNameInput).toHaveValue('');
                await expect(sendWizard.familyNameInput).toHaveValue('');
            },
        });
        const newcomerLinks = await invitationLinks(pkpMail, {to: newcomer, contains: subject});
        expect(newcomerLinks.text.replace(/\s+/g, ' ')).toContain(`Dear ${newcomer},`);

        // The newcomer's decline link in the bystander's browser: the
        // confirmation page, whoever is signed in (Rule 10), left unconfirmed.
        await page.goto(newcomerLinks.decline);
        await expect(page.getByRole('heading', {name: 'Decline Invitation'})).toBeVisible();
        await expect(page.getByRole('button', {name: 'Confirm Decline Invitation'})).toBeVisible();
        await expect(wizard.refusal).toHaveCount(0);

        // The newcomer's accept link there: the same refusal (Rule 6).
        await page.goto(newcomerLinks.accept);
        await expectRefused();

        // Control: "Logout" genuinely ends the session (Rule 6), and the
        // reopened link starts the real flow: the newcomer's on "Create OJS
        // account", the member's on the review step, with no password prompt.
        await wizard.logoutButton.click();
        await loginPage.expectForm();
        await wizard.open(newcomerLinks.accept);
        await wizard.expectOnAccountStep();
        await expect(wizard.passwordInput).toBeVisible();
        await expect(wizard.refusal).toHaveCount(0);
        await wizard.open(links.accept);
        await wizard.expectOnReviewStep();
        await expect(wizard.acceptButton).toBeVisible();
        await expect(wizard.passwordInput).toHaveCount(0);
        await expect(wizard.refusal).toHaveCount(0);
    });

    test('S8: manager proposes a role via the user row', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedJournal(ojsApi, tag, [
            {username: member, roles: ['author', 'reader', 'externalReviewer']},
        ]);

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        const usersRoles = new UsersRolesPage(managerPage, path);
        await usersRoles.goto();
        await usersRoles.editUser(memberEmail);

        // The wizard opens on the member's details with no search step; the
        // roles table shows the current roles with Remove Role and masthead
        // controls (Rule 13).
        const wizard = new SendInvitationWizard(managerPage);
        await expect(wizard.stepPill('Enter details')).toBeVisible();
        await expect(wizard.stepPill('Search User')).toHaveCount(0);
        await expect(managerPage.getByText(memberEmail).first()).toBeVisible();
        const authorRow = wizard.currentRoleRow('Author');
        const readerRow = wizard.currentRoleRow('Reader');
        const reviewerRow = wizard.currentRoleRow('Reviewer');
        for (const row of [authorRow, readerRow, reviewerRow]) {
            await expect(wizard.removeRoleButton(row)).toBeVisible();
        }
        await expect(wizard.mastheadSelect(authorRow)).toHaveValue('true');
        await expect(wizard.mastheadSelect(readerRow)).toHaveValue('true');

        // "View more details": seven more read-only lines, each "--" (Fields).
        const moreLines = [
            'Homepage URL',
            'Phone',
            'Working Languages',
            'Reviewing interests',
            'Bio Statement',
            'Mailing Address',
            'Signature',
        ];
        await expect(wizard.detailValue('Affiliation')).toHaveCount(1);
        for (const line of moreLines) {
            await expect(wizard.detailValue(line)).toHaveCount(0);
        }
        await wizard.viewMoreButton.click();
        for (const line of moreLines) {
            await expect(wizard.detailValue(line)).toHaveText('--');
        }

        // "Cancel", nothing changed: the browser's own question; refused, the
        // page stays as it was (Rule 15).
        const questions = recordBrowserDialogs(managerPage, {fallback: 'dismiss'});
        const editAddress = managerPage.url();
        await wizard.cancelButton.click();
        await expect.poll(() => questions.messages).toEqual([UNSAVED_QUESTION]);
        questions.stop();
        await expect(wizard.stepHeading(/STEP 1 - Enter details/)).toBeVisible();
        await expect(managerPage).toHaveURL(editAddress);
        await expect(wizard.detailValue('Phone')).toHaveText('--');
        await expect(wizard.roleRows()).toHaveCount(3);

        // The masthead control on the Author row: pick the other value; the
        // confirmation says the member will be notified; confirm: the change
        // takes effect at once and the member's mailbox holds the masthead
        // email (Rule 13, Side effects).
        await wizard.pickMasthead(authorRow, HIDDEN);
        await expect(wizard.mastheadDialog).toContainText('The user will be notified of this change.');
        const mastheadSaved = managerPage.waitForResponse((r) => r.url().includes('/masthead/'));
        await wizard.mastheadDialog.getByRole('button', {name: 'Confirm'}).click();
        expect((await mastheadSaved).status()).toBe(200);
        await expect(wizard.mastheadDialog).toBeHidden();
        await expect(wizard.mastheadSelect(authorRow)).toHaveValue('false');
        await pkpMail.find({to: memberEmail, subject: MASTHEAD_SUBJECT});

        // The Reviewer row: fixed text where the other rows have a select; its
        // "Remove Role" works as on any role, the email naming it (Rule 13).
        await expect(reviewerRow.getByText(HIDDEN, {exact: true})).toBeVisible();
        await expect(wizard.mastheadSelect(reviewerRow)).toHaveCount(0);
        await wizard.openRemoveRole(reviewerRow);
        await wizard.confirmRemoveRole();
        await wizard.expectRoleEnded(reviewerRow, 'Reviewer', today());
        await pkpMail.find({to: memberEmail, subject: ROLE_ENDED_SUBJECT, contains: 'the role of Reviewer'});

        // Remove Role on the Reader row: the confirmation asks "Are you sure
        // you want to remove this role? …" and says nothing of an email;
        // confirmed, the row stays, ended today, and the member's mailbox
        // holds the removal email (Rule 13, Side effects). The Author row's
        // button is the control.
        await wizard.openRemoveRole(readerRow);
        await expect(wizard.removeRoleDialog).toContainText(
            'Are you sure you want to remove this role? The user will lose access and permissions associated with it.'
        );
        await expect(wizard.removeRoleDialog).not.toContainText(/notified|email/i);
        await wizard.confirmRemoveRole();
        await wizard.expectRoleEnded(readerRow, 'Reader', today());
        await expect(wizard.removeRoleButton(authorRow)).toBeVisible();
        await pkpMail.find({to: memberEmail, subject: ROLE_ENDED_SUBJECT, contains: 'the role of Reader'});

        // Remove Role on the Author row, now the last active role: the
        // question goes on "As this is their only role, …"; confirmed, the
        // row ends like the others, and a second Reader row joins the ended
        // one: held from today, off the masthead (Rule 13; the removals above,
        // whose question lacks the sentence, are the control).
        await wizard.openRemoveRole(authorRow);
        await wizard.expectLastRoleQuestion();
        await wizard.confirmRemoveRole();
        await wizard.expectRoleEnded(authorRow, 'Author', today());
        await pkpMail.find({to: memberEmail, subject: ROLE_ENDED_SUBJECT, contains: 'the role of Author'});
        await expect(readerRow).toHaveCount(2);
        await wizard.expectRoleEnded(wizard.endedRow(readerRow), 'Reader', today());
        const heldReaderRow = wizard.heldRow(readerRow);
        await expect(heldReaderRow).toHaveCount(1);
        await expect(heldReaderRow.getByRole('cell').nth(1)).toHaveText(today());
        await expect(heldReaderRow.getByRole('cell').nth(2)).toHaveText('---');
        await expect(wizard.mastheadSelect(heldReaderRow)).toHaveValue('false');

        // Remove Role on that Reader row, the last role again: no question
        // opens; a "Remove Role" dialog answers "You cannot remove the role.
        // …" with a single "Close" button; after "Close" the row keeps its
        // Remove Role button and masthead select (Rule 13).
        await wizard.openRemoveRole(heldReaderRow);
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
        await wizard.addAnotherRoleButton.click();
        await expect(wizard.saveAndContinueButton).toBeEnabled();
        await wizard.saveAndContinueButton.click();
        const newRow = wizard.newRoleRow();
        await expect(wizard.requiredErrors(newRow)).toHaveCount(3);
        await expect(wizard.stepHeading(/STEP 1 - Enter details/)).toBeVisible();

        // The filled row: fill it in and send: the member receives an
        // invitation email.
        await wizard.fillRoleRow({role: ROLE, startDate: today()});
        await wizard.saveAndContinue();
        await wizard.setSubject(subject);
        await wizard.send();
        await wizard.dismissSentDialog();

        // The member is emailed, but the added role is only a proposal: not on
        // the account yet (the visible row bounds the list read).
        const links = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(1)).toBeVisible();
        const memberRow = usersRoles.userRow(memberEmail);
        await expect(memberRow).toBeVisible();
        await expect(memberRow).not.toContainText(ROLE);

        // The member accepts (scenario 3's flow) — only then the role lands.
        const acceptWizard = new AcceptInvitationWizard(page);
        await acceptWizard.open(links.accept);
        await acceptWizard.expectOnReviewStep();
        await acceptWizard.accept();

        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(0)).toBeVisible();
        await usersRoles.expectRoleDates(memberEmail, {Reader: today(), [ROLE]: today()});

        // Control: the removals and the masthead change took effect at once,
        // read back on the reopened wizard (Rule 13).
        await usersRoles.editUser(memberEmail);
        await expect(wizard.removeRoleButton(wizard.currentRoleRow(ROLE))).toBeVisible();
        await expect(wizard.mastheadSelect(authorRow)).toHaveValue('false');
        await wizard.expectRoleEnded(authorRow, 'Author', today());
        await wizard.expectRoleEnded(wizard.endedRow(readerRow), 'Reader', today());
        await expect(wizard.heldRow(readerRow)).toHaveCount(1);
        await wizard.expectRoleEnded(reviewerRow, 'Reviewer', today());
    });

    test('S10: the ORCID step shows only to a recipient without a verified iD', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const recipient = `rcpt${tag}@mail.test`;
        const invitee = `ex${tag}`;
        const inviteeEmail = `${invitee}@mail.test`;
        const unverified = `un${tag}`;
        const unverifiedEmail = `${unverified}@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedJournal(
            ojsApi,
            tag,
            [
                {username: invitee, roles: ['author'], orcid: ORCID_ID, orcidIsVerified: true},
                {username: unverified, roles: ['author'], orcid: ORCID_ID, orcidIsVerified: false},
            ],
            {orcid: {}}
        );

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();

        // A newcomer's invitation, as in scenario 1.
        await sendInvitation(managerPage, path, {search: recipient, givenName: 'Nova', subject});
        const newcomerLinks = await invitationLinks(pkpMail, {to: recipient, contains: subject});

        // The newcomer's accept link, signed out: the wizard opens on "Verify
        // ORCID iD", offering "Verify ORCID iD" and "Skip ORCID verification"
        // and no other Continue button (Rules 5, 7). "Verify ORCID iD" stays
        // unpressed (ORCID's sign-in never completes on a test install).
        const wizard = new AcceptInvitationWizard(page);
        await wizard.open(newcomerLinks.accept);
        await wizard.expectOnOrcidStep();
        await expect(wizard.stepPill('Verify ORCID iD')).toBeVisible();
        await expect(wizard.verifyOrcidButton).toBeVisible();
        await expect(wizard.skipOrcidButton).toBeVisible();
        await expect(wizard.saveAndContinueButton).toHaveCount(0);
        await expect(page.getByRole('button', {name: /continue/i})).toHaveCount(0);

        // "Cancel" on "Verify ORCID iD": "Cancel Role Invitation Process?"
        // with "Cancel Invitation Process" and "Go Back"; "Go Back" returns
        // to the step (Rule 17).
        await wizard.openCancelDialog();
        await expect(wizard.cancelProcessButton).toBeVisible();
        await expect(wizard.goBackButton).toBeVisible();
        await wizard.goBackButton.click();
        await expect(wizard.cancelDialog).toBeHidden();
        await wizard.expectOnOrcidStep();
        await expect(wizard.verifyOrcidButton).toBeVisible();
        await expect(wizard.skipOrcidButton).toBeVisible();

        // "Cancel" again, then "Cancel Invitation Process": the signed-out
        // newcomer lands on the sign-in screen (Rule 17).
        await wizard.cancelProcess();
        await page.waitForURL(/\/login/, {waitUntil: 'commit'});
        await new LoginPage(page).expectForm();

        // The manager's Users & Roles: the newcomer's row still reads
        // "Invited {date}", the one invitation sent so far (Rule 17).
        const usersRoles = new UsersRolesPage(managerPage, path);
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(1)).toBeVisible();
        await expect(usersRoles.invitationRow(recipient)).toContainText(`Invited ${today()}`);

        // The newcomer's accept link, reopened signed out: "Verify ORCID iD"
        // again, its first step with ORCID on (Rules 5, 17); no "Create OJS
        // account" before it is passed.
        await wizard.open(newcomerLinks.accept);
        await wizard.expectOnOrcidStep();
        await expect(wizard.verifyOrcidButton).toBeVisible();
        await expect(wizard.skipOrcidButton).toBeVisible();
        await expect(wizard.stepHeading(/Create OJS account/)).toHaveCount(0);

        // "Skip ORCID verification": "Create OJS account" opens (Rule 5), with
        // its own "Save and continue" (the control for the step above).
        await wizard.skipOrcid();
        await wizard.expectOnAccountStep();
        await expect(wizard.saveAndContinueButton).toBeVisible();

        // The user whose iD is not verified, invited as in scenario 3: the
        // wizard opens on "Verify ORCID iD"; skipped, the review step shows
        // the iD itself, not the "Not verified" advice (Rule 5; Fields).
        await sendInvitation(managerPage, path, {search: unverifiedEmail, expectExisting: true, subject});
        const unverifiedLinks = await invitationLinks(pkpMail, {to: unverifiedEmail, contains: subject});
        await wizard.open(unverifiedLinks.accept);
        await wizard.expectOnOrcidStep();
        await expect(wizard.stepHeading(/Review & create account/)).toHaveCount(0);
        await wizard.skipOrcid();
        await wizard.expectOnReviewStep();
        await expect(wizard.userDetailsOrcidHeading).toBeVisible();
        await expect(wizard.userDetailsSection.getByText(ORCID_ID, {exact: true})).toBeVisible();
        await expect(wizard.notVerifiedAdvice).toHaveCount(0);

        // The verified user's invitation, as in scenario 3.
        await sendInvitation(managerPage, path, {search: inviteeEmail, expectExisting: true, subject});
        const userLinks = await invitationLinks(pkpMail, {to: inviteeEmail, contains: subject});

        // Control: that accept link, signed out, opens the review step directly
        // with no "Verify ORCID iD" step (Rule 5), and "User Details" shows the
        // user's seeded iD itself under "ORCID iD", not the "Not verified"
        // advice (Fields, accept wizard; fn s, f-a19).
        await wizard.open(userLinks.accept);
        await wizard.expectOnReviewStep();
        await expect(wizard.stepPill('Review & create account')).toBeVisible();
        await expect(wizard.stepPill('Verify ORCID iD')).toHaveCount(0);
        await expect(page.getByText('Verify ORCID iD')).toHaveCount(0);
        await expect(wizard.acceptButton).toBeVisible();
        await expect(wizard.userDetailsOrcidHeading).toBeVisible();
        await expect(wizard.userDetailsSection.getByText(ORCID_ID, {exact: true})).toBeVisible();
        await expect(wizard.notVerifiedAdvice).toHaveCount(0);
    });

    test('S11: an existing user cancels the accept wizard, and the invitation waits', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const invitee = `ex${tag}`;
        const inviteeEmail = `${invitee}@mail.test`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedJournal(ojsApi, tag, [{username: invitee, roles: ['author']}]);

        // The pending invitation, sent as in scenario 3 (ORCID off: no
        // `orcid` key on the context).
        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        await sendInvitation(managerPage, path, {search: inviteeEmail, expectExisting: true, subject});
        const links = await invitationLinks(pkpMail, {to: inviteeEmail, contains: subject});
        const usersRoles = new UsersRolesPage(managerPage, path);
        const sendWizard = new SendInvitationWizard(managerPage);

        // The accept link, signed out (the fixture page is the user's own,
        // signed-out browser): "Review & create account" with no "Verify ORCID
        // iD" step (Rule 5).
        const wizard = new AcceptInvitationWizard(page);
        await wizard.open(links.accept);
        await wizard.expectOnReviewStep();
        await expect(wizard.stepPill('Review & create account')).toBeVisible();
        await expect(wizard.stepPill('Verify ORCID iD')).toHaveCount(0);
        await expect(page.getByText('Verify ORCID iD')).toHaveCount(0);

        // "Cancel" and "Go Back": the question, its two answers; "Go Back"
        // returns to the review step (Rule 17).
        await wizard.openCancelDialog();
        await expect(wizard.cancelDialog).toContainText(
            /Are you sure you want to cancel\? Canceling now will stop the role acceptance process, and you['’]ll need to restart from the invitation email to accept the role again\./
        );
        await expect(wizard.cancelProcessButton).toBeVisible();
        await expect(wizard.goBackButton).toBeVisible();
        await wizard.goBackButton.click();
        await expect(wizard.cancelDialog).toBeHidden();
        await wizard.expectOnReviewStep();
        await expect(wizard.acceptButton).toBeVisible();

        // "Cancel Invitation Process", signed out: the sign-in screen; signing
        // in there opens My Submissions (Rule 17).
        await wizard.cancelProcess();
        await page.waitForURL(/\/login/, {waitUntil: 'commit'});
        const loginPage = new LoginPage(page);
        await loginPage.expectForm();
        await loginPage.signIn(invitee, invitee + invitee);
        const mySubmissions = new MySubmissionsPage(page, path);
        await mySubmissions.expectLanded();

        // The manager's Users & Roles: the row still reads "Invited {date}",
        // and Edit on the user's row shows Author alone in the roles table: the
        // cancel declined nothing and changed no role (Rule 17).
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(1)).toBeVisible();
        await expect(usersRoles.invitationRow(inviteeEmail)).toContainText(`Invited ${today()}`);
        await usersRoles.editUser(inviteeEmail);
        await expect(sendWizard.roleRows()).toHaveCount(1);
        await expect(sendWizard.removeRoleButton(sendWizard.currentRoleRow('Author'))).toBeVisible();
        await expect(sendWizard.currentRoleRow(ROLE)).toHaveCount(0);

        // The accept link, signed in as the user: the same review step
        // (Rules 6, 17).
        await wizard.open(links.accept);
        await wizard.expectOnReviewStep();
        await expect(wizard.acceptButton).toBeVisible();
        await expect(wizard.passwordInput).toHaveCount(0);

        // "Cancel Invitation Process", signed in: My Submissions, the user
        // still signed in (no sign-in form on the way; Rule 17).
        await wizard.cancelProcess();
        await mySubmissions.expectLanded();
        await expect(loginPage.form).toHaveCount(0);

        // Control: the link once more, still signed in; "Accept And Continue to
        // OJS", then the closing dialog's "View All Submissions": the
        // Dashboard's "Assigned to me", still signed in (Rule 9); on the
        // manager's side the row is gone and Edit on the user's row shows
        // Author and the offered role (Rules 8, 11).
        await wizard.open(links.accept);
        await wizard.expectOnReviewStep();
        await wizard.accept();
        await wizard.viewAllSubmissionsButton.click();
        await expect(page).toHaveURL(/\/dashboard\/editorial\?currentViewId=assigned-to-me/);
        await new EditorialDashboardPage(page, path).expectViewHeading('Assigned to me');
        await expect(loginPage.form).toHaveCount(0);

        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(0)).toBeVisible();
        await expect(usersRoles.invitationRow(inviteeEmail)).toHaveCount(0);
        await usersRoles.editUser(inviteeEmail);
        await expect(sendWizard.roleRows()).toHaveCount(2);
        await expect(sendWizard.removeRoleButton(sendWizard.currentRoleRow('Author'))).toBeVisible();
        await expect(sendWizard.removeRoleButton(sendWizard.currentRoleRow(ROLE))).toBeVisible();
    });

    test("S12: the invitation greets the newcomer by the name in the journal's language", async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const manager = `mgr${tag}`;
        const frPath = `${tag}fr`;
        const enPath = `${tag}en`;
        const rcptA = `rcpt${tag}a@mail.test`;
        const rcptB = `rcpt${tag}b@mail.test`;
        const subjectA = `Invitation${tag}a`;
        const subjectB = `Invitation${tag}b`;
        const languages = ['en', 'fr_CA'];
        // The first journal French with English as its second form language,
        // its Journal Manager named in French only; the second English with
        // French as its second form language, the same Journal Manager named
        // again (fn-s). The site's primary language is English.
        await ojsApi.createContext({
            tag: frPath,
            context: {primaryLocale: 'fr_CA', supportedLocales: languages, supportedFormLocales: languages},
            users: [{username: manager, roles: ['manager'], givenName: {fr_CA: 'Mia'}, familyName: {fr_CA: 'Mgr'}}],
        });
        await ojsApi.createContext({
            tag: enPath,
            context: {supportedLocales: languages, supportedFormLocales: languages},
            users: [{username: manager, roles: ['manager']}],
        });

        // The manager's screens stay in English: every address of the French
        // journal is opened under `/en/` (fn-s).
        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();

        // A newcomer named in both languages, on the French journal: the
        // French name in Given Name and Family Name, the English one in the
        // "in English" boxes, open on arrival below the "English" button,
        // English being the site's primary language (Fields).
        await sendInvitation(managerPage, `${frPath}/en`, {
            search: rcptA,
            subject: subjectA,
            onDetails: async (wizard) => {
                const givenEnglish = wizard.nameInLanguage('Given Name', 'English');
                const familyEnglish = wizard.nameInLanguage('Family Name', 'English');
                await wizard.expectAbove(wizard.formLanguageButton('English'), givenEnglish);
                await wizard.expectAbove(wizard.formLanguageButton('English'), familyEnglish);
                await wizard.givenNameInput.fill('Eva');
                await wizard.familyNameInput.fill('Anglais');
                await givenEnglish.fill('Eve');
                await familyEnglish.fill('English');
            },
        });

        // The first newcomer's mailbox: "Dear Eva Anglais,", the name in the
        // journal's primary language although the manager's screens are in
        // English, Eva Anglais on the "To" line too; "You have been invited
        // by" names the Journal Manager by their French name (Side effects).
        const first = await invitationLinks(pkpMail, {to: rcptA, contains: subjectA});
        const firstText = first.text.replace(/\s+/g, ' ');
        expect(firstText).toContain('Dear Eva Anglais,');
        expect(first.to.map((r) => r.Name)).toEqual(['Eva Anglais']);
        expect(firstText).toMatch(/you have been invited by Mia Mgr\b/i);

        // A newcomer named only in French, on the English journal: "French"
        // opens "Given Name in French" and "Family Name in French" (Fields);
        // Given Name and Family Name stay empty.
        await sendInvitation(managerPage, `${enPath}/en`, {
            search: rcptB,
            subject: subjectB,
            onDetails: async (wizard) => {
                const givenFrench = wizard.nameInLanguage('Given Name', 'French');
                const familyFrench = wizard.nameInLanguage('Family Name', 'French');
                await expect(givenFrench).toBeHidden();
                await wizard.formLanguageButton('French').click();
                await expect(givenFrench).toBeVisible();
                await expect(familyFrench).toBeVisible();
                await givenFrench.fill('Anne');
                await familyFrench.fill('Dupont');
                await expect(wizard.givenNameInput).toHaveValue('');
                await expect(wizard.familyNameInput).toHaveValue('');
            },
        });

        // The second newcomer's mailbox: "Dear Anne Dupont,", the one
        // language a name was entered in, Anne Dupont on the "To" line too
        // (Side effects).
        const second = await invitationLinks(pkpMail, {to: rcptB, contains: subjectB});
        expect(second.text.replace(/\s+/g, ' ')).toContain('Dear Anne Dupont,');
        expect(second.to.map((r) => r.Name)).toEqual(['Anne Dupont']);

        // Control: Eve English, the name entered in the language of the
        // manager's screens, is neither in the first email's greeting nor on
        // its "To" line, where Eva Anglais was read above (Side effects).
        expect(firstText).not.toContain('Dear Eve');
        expect(firstText).not.toContain('Eve English');
        expect(first.to.map((r) => r.Name).join(' ')).not.toContain('Eve');
    });

    test('S13: an invitation on a journal whose forms are in French only', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const manager = `mgr${tag}`;
        const rcptA = `rcpt${tag}a@mail.test`;
        const rcptB = `rcpt${tag}b@mail.test`;
        const subject = `Invitation${tag}`;
        await ojsApi.createContext({
            tag,
            context: {
                primaryLocale: 'fr_CA',
                supportedLocales: ['fr_CA', 'en'],
                supportedFormLocales: ['fr_CA'],
                name: {en: `Scratch ${tag}`, fr_CA: `Essai ${tag}`},
            },
            users: [{username: manager, roles: ['manager']}],
        });

        // The manager's screens in English: the journal's addresses are opened
        // under `/en/` (fn-s).
        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        const usersRoles = new UsersRolesPage(managerPage, `${tag}/en`);

        // The name boxes on "Enter details": the "English" button above them,
        // shown selected, the English boxes open beside the French ones
        // (that they stand "below" them is finding T-ojs-1, not asserted);
        // pressed, it hides them, pressed again it brings them back (Fields;
        // Settings, "Forms"). French names alone are then typed and sent.
        await sendInvitation(managerPage, `${tag}/en`, {
            search: rcptA,
            subject,
            onDetails: async (wizard) => {
                const givenEnglish = wizard.nameInLanguage('Given Name', 'English');
                const familyEnglish = wizard.nameInLanguage('Family Name', 'English');
                await wizard.expectLanguageSelected('English', true);
                await wizard.expectAbove(wizard.formLanguageButton('English'), wizard.givenNameInput);
                await expect(givenEnglish).toBeVisible();
                await expect(familyEnglish).toBeVisible();
                await wizard.formLanguageButton('English').click();
                await wizard.expectLanguageSelected('English', false);
                await expect(givenEnglish).toBeHidden();
                await expect(familyEnglish).toBeHidden();
                await expect(wizard.givenNameInput).toBeVisible();
                await wizard.formLanguageButton('English').click();
                await expect(givenEnglish).toBeVisible();
                await expect(familyEnglish).toBeVisible();
                await wizard.givenNameInput.fill('Aline');
                await wizard.familyNameInput.fill('Encre');
                await expect(givenEnglish).toHaveValue('');
                await expect(familyEnglish).toHaveValue('');
            },
        });

        // The newcomer's mailbox (Side effects).
        const links = await invitationLinks(pkpMail, {to: rcptA, contains: subject});
        expect(links.text.replace(/\s+/g, ' ')).toContain('Dear Aline Encre,');

        // The same step with the manager's screens in French: the English
        // boxes of both names open on arrival, beside the French ones
        // (Fields). The wizard is left by typing the Users & Roles address,
        // in English again.
        const main = managerPage.locator('main');
        await managerPage.goto(usersRoles.contextUrl(tag, '/fr_CA/management/settings/access'));
        await main.getByRole('button', {name: 'Inviter à un rôle'}).click();
        await main.locator('input[name="search"]').fill(rcptB);
        await main.getByRole('button', {name: 'Chercher une personne', exact: true}).click();
        await expect(managerPage.getByLabel(/^Prénom/).first()).toBeVisible();
        await expect(managerPage.getByLabel(/^Nom de famille/).first()).toBeVisible();
        await expect(managerPage.getByLabel(/Prénom en anglais/)).toBeVisible();
        await expect(managerPage.getByLabel(/Nom de famille en anglais/)).toBeVisible();
        await new SendInvitationWizard(managerPage).expectLanguageSelected('anglais', true);
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(1)).toBeVisible();
        await expect(usersRoles.invitationRow(rcptB)).toHaveCount(0);

        // The newcomer's "Enter details", the screens in English (a French
        // journal's link opens in French): the "English" button, the French
        // names, the English boxes open and empty (Fields, accept wizard).
        const wizard = new AcceptInvitationWizard(page);
        const givenEnglish = wizard.nameInLanguage('Given Name', 'English');
        const familyEnglish = wizard.nameInLanguage('Family Name', 'English');
        await wizard.open(links.accept.replace(/\/(?:fr_CA\/)?invitation\//, '/en/invitation/'));
        await wizard.createAccount({username: `acc${tag}`, password: `Password${tag}`});
        await wizard.expectOnDetailsStep();
        await expect(wizard.formLanguageButton('English')).toBeVisible();
        await expect(wizard.givenNameInput).toHaveValue('Aline');
        await expect(wizard.familyNameInput).toHaveValue('Encre');
        await expect(givenEnglish).toBeVisible();
        await expect(familyEnglish).toBeVisible();
        await expect(givenEnglish).toHaveValue('');
        await expect(familyEnglish).toHaveValue('');

        // "Save and continue" with the French names alone: the review step;
        // its Edit button shows the English boxes holding the same names.
        await wizard.fillDetails({country: 'CA'});
        await wizard.expectOnReviewStep();
        await wizard.editButton.click();
        await wizard.expectOnDetailsStep();
        await expect(givenEnglish).toHaveValue('Aline');
        await expect(familyEnglish).toHaveValue('Encre');

        // Control: nothing changed, accepted; the newcomer's row under Current
        // Users, in English, reads the name typed in French alone.
        await wizard.saveAndContinueButton.click();
        await wizard.expectOnReviewStep();
        await wizard.accept();
        await usersRoles.goto();
        await expect(usersRoles.invitationsHeading(0)).toBeVisible();
        await expect(usersRoles.userRow(rcptA)).toContainText('Aline Encre');
    });

    test('S14: a removed role is taken again', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const memberName = `Regina ${tag}`;
        const subject = `Invitation${tag}`;
        const {path, manager} = await seedJournal(ojsApi, tag, [
            {username: member, roles: ['sectionEditor', 'author', 'reader'], givenName: 'Regina', familyName: tag},
        ]);

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        const usersRoles = new UsersRolesPage(managerPage, path);
        const wizard = new SendInvitationWizard(managerPage);
        const listedRows = wizard.currentRoleRow(LISTED_ROLE);
        const authorRow = wizard.currentRoleRow('Author');

        // The public pages, signed out.
        const about = new AboutPages(page, path);
        const openAbout = async (which, heading) => {
            await about.goto(which);
            await expect(about.heading).toHaveText(new RegExp(`^\\s*${heading}`));
        };

        // Two roles removed: both rows stay, ended today, each still on
        // "Appear on the masthead" (Rule 13).
        await usersRoles.goto();
        await usersRoles.editUser(memberEmail);
        for (const [row, role] of [[listedRows, LISTED_ROLE], [authorRow, 'Author']]) {
            await wizard.openRemoveRole(row);
            await wizard.confirmRemoveRole();
            await wizard.expectRoleEnded(row, role, today());
            await expect(wizard.mastheadSelect(row)).toHaveValue('true');
        }

        // "Editorial History": the member under Section Editor, a role the
        // masthead lists, and not under Author (Rule 13).
        await openAbout('history', 'Editorial History');
        await expect(about.listEntry(LISTED_ROLE, memberName)).toHaveCount(1);
        await expect(about.listHeading('Author')).toHaveCount(0);
        await expect(about.main.locator('.name').filter({hasText: memberName})).toHaveCount(1);

        // "Select a new role": both removed roles are offered again (Rule 13d;
        // Reader, still held, is not). Section Editor is taken again and sent.
        await wizard.addAnotherRoleButton.click();
        const newRow = wizard.newRoleRow();
        await expect(wizard.roleOption(newRow, LISTED_ROLE)).toHaveCount(1);
        await expect(wizard.roleOption(newRow, 'Author')).toHaveCount(1);
        await expect(wizard.roleOption(newRow, 'Reader')).toHaveCount(0);
        await wizard.fillRoleRow({role: LISTED_ROLE, startDate: today()});
        await wizard.saveAndContinue();
        await wizard.setSubject(subject);
        await wizard.send();
        await wizard.dismissSentDialog();

        // The member accepts, signed out: a dialog announces the new role.
        const links = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});
        const acceptWizard = new AcceptInvitationWizard(page);
        await acceptWizard.open(links.accept);
        await acceptWizard.expectOnReviewStep();
        await acceptWizard.accept();

        // Two rows for one role: the ended one and a current one, each with
        // its own masthead select (Rule 13d).
        const endedRow = listedRows.filter({hasText: 'User Removed From Role'});
        const currentRow = listedRows.filter({has: managerPage.getByRole('button', {name: 'Remove Role'})});
        await usersRoles.goto();
        await usersRoles.editUser(memberEmail);
        await expect(listedRows).toHaveCount(2);
        await wizard.expectRoleEnded(endedRow, LISTED_ROLE, today());
        await expect(currentRow).toHaveCount(1);
        await expect(wizard.mastheadSelect(endedRow)).toHaveValue('true');
        await expect(wizard.mastheadSelect(currentRow)).toHaveValue('true');

        // The two public pages: "Editorial Masthead" by the current row,
        // "Editorial History" by the ended one (Rule 13d).
        await openAbout('masthead', 'Editorial Masthead');
        await expect(about.listEntry(LISTED_ROLE, memberName)).toHaveCount(1);
        await openAbout('history', 'Editorial History');
        await expect(about.listEntry(LISTED_ROLE, memberName)).toHaveCount(1);

        // The ended row's masthead select: the change at once, and the
        // member's mailbox holds the masthead email (Rule 13).
        await wizard.confirmMasthead(endedRow, HIDDEN);
        await expect(wizard.mastheadSelect(currentRow)).toHaveValue('true');
        await pkpMail.find({to: memberEmail, subject: MASTHEAD_SUBJECT});

        // Control: "Editorial History" no longer lists the member, while
        // "Editorial Masthead" still does (Rule 13d).
        await openAbout('history', 'Editorial History');
        await expect(about.main.locator('.name').filter({hasText: memberName})).toHaveCount(0);
        await openAbout('masthead', 'Editorial Masthead');
        await expect(about.listEntry(LISTED_ROLE, memberName)).toHaveCount(1);
    });

    test('S15: an invitation with two roles, one from a past day and one from a later day', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s15', testInfo);
        const member = `ex${tag}`;
        const memberEmail = `${member}@mail.test`;
        const subject = `Invitation${tag}`;
        const nextSubject = `Next${tag}`;
        const [pastRole, laterRole, thirdRole] = [ROLE, 'Proofreader', 'Editorial Board Member'];
        const pastDay = '2026-10-01';
        const laterDay = today(60);
        const {path, manager} = await seedJournal(ojsApi, tag, [{username: member, roles: ['author']}]);

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();
        const usersRoles = new UsersRolesPage(managerPage, path);

        // The two role rows: in the second the first row's role is listed but
        // cannot be picked (Fields; the second role is the control).
        const {wizard} = await sendInvitation(managerPage, path, {
            search: memberEmail,
            expectExisting: true,
            subject,
            fillRoles: async (w) => {
                await w.fillRoleRow({role: pastRole, startDate: pastDay, masthead: SHOWN});
                await w.addAnotherRoleButton.click();
                await expect(w.newRoleRows()).toHaveCount(2);
                await expect(w.roleOption(w.newRoleRow(), pastRole)).toBeDisabled();
                await expect(w.roleOption(w.newRoleRow(), laterRole)).toBeEnabled();
                await w.fillRoleRow({role: laterRole, startDate: laterDay, masthead: HIDDEN});
            },
        });

        // The member's mailbox: Author under "Already assigned roles" and,
        // below that, both offered roles with the dates typed (Side effects).
        const links = await invitationLinks(pkpMail, {to: memberEmail, contains: subject});
        const first = roleLists(links.text);
        expect(Object.keys(first.held)).toEqual(['Author']);
        expect(Object.keys(first.offered).sort()).toEqual([pastRole, laterRole].sort());
        expect(first.offered[pastRole]).toContain(`Starting from ${pastDay}`);
        expect(first.offered[laterRole]).toContain(`Starting from ${laterDay}`);

        // The accept page, signed out: both roles with the dates typed.
        const acceptWizard = new AcceptInvitationWizard(page);
        await acceptWizard.open(links.accept);
        await acceptWizard.expectOnReviewStep();
        await expect(acceptWizard.reviewRoleRow(pastRole)).toContainText(pastDay);
        await expect(acceptWizard.reviewRoleRow(laterRole)).toContainText(laterDay);
        await acceptWizard.accept();

        // The member's Edit page: the past start moved to today, the day of
        // accepting, the later one as typed (Rule 8).
        await usersRoles.goto();
        await usersRoles.editUser(memberEmail);
        await expect(wizard.currentRoleRow(pastRole).getByRole('cell').nth(1)).toHaveText(today());
        await expect(wizard.currentRoleRow(laterRole).getByRole('cell').nth(1)).toHaveText(laterDay);

        // The next invitation: Author and the first role under "Already
        // assigned roles", not the second, which has not started (Side
        // effects).
        await sendInvitation(managerPage, path, {
            search: memberEmail,
            expectExisting: true,
            subject: nextSubject,
            fillRoles: (w) => w.fillRoleRow({role: thirdRole, startDate: today()}),
        });
        const next = roleLists((await invitationLinks(pkpMail, {to: memberEmail, contains: nextSubject})).text);
        expect(Object.keys(next.held).sort()).toEqual(['Author', pastRole].sort());
        expect(Object.keys(next.offered)).toEqual([thirdRole]);

        // Control: Current Users does show the second role, with its later
        // date, beside Author and the first role (Rule 8, Side effects).
        await usersRoles.goto();
        await usersRoles.expectRoleDates(memberEmail, {Author: today(), [pastRole]: today(), [laterRole]: laterDay});
    });

    test("S16: the masthead choice follows the journal's masthead settings", async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s16', testInfo);
        const subject = `Invitation${tag}`;
        const {path: newJournal, manager} = await seedJournal(ojsApi, tag);
        const users = [{username: manager, roles: ['manager']}];
        const listsReviewers = `${tag}r`;
        const noEnrollment = `${tag}n`;
        await ojsApi.createContext({tag: listsReviewers, users, enableEnrollmentMastheadReviewers: true});
        await ojsApi.createContext({tag: noEnrollment, users, enableEnrollmentMasthead: false});

        const managerCtx = await asUser(manager);
        const managerPage = await managerCtx.newPage();

        /** Invite `to` on a journal; the offered roles of the email that arrives. */
        const offeredTo = async (contextPath, to, fillRoles) => {
            await sendInvitation(managerPage, contextPath, {search: to, subject, fillRoles});
            return roleLists((await invitationLinks(pkpMail, {to, contains: subject})).text).offered;
        };
        /** Reviewer picked: the fixed text stands where the select was (Fields). */
        const pickReviewer = (fixedText) => async (wizard) => {
            const row = wizard.newRoleRow();
            await expect(wizard.newRoleMastheadSelect(row)).toHaveCount(1);
            await wizard.fillRoleRow({role: 'Reviewer', startDate: today(), masthead: null});
            await expect(row.getByText(fixedText, {exact: true})).toBeVisible();
            await expect(wizard.newRoleMastheadSelect(row)).toHaveCount(0);
        };

        // A Reviewer on the new journal: "Does not appear on the masthead",
        // and the email gives the start date alone (Fields, Side effects).
        expect(await offeredTo(newJournal, `rcpt${tag}a@mail.test`, pickReviewer(HIDDEN))).toEqual({
            Reviewer: `Starting from ${today()}`,
        });

        // A Reviewer on the journal that lists its reviewers: "Appear on the
        // masthead", and the email adds its sentence.
        const listed = await offeredTo(listsReviewers, `rcpt${tag}b@mail.test`, pickReviewer(SHOWN));
        expect(Object.keys(listed)).toEqual(['Reviewer']);
        expect(listed.Reviewer).toMatch(
            new RegExp(`^Starting from ${today()} Your name will appear in the .+'s masthead as an? Reviewer\\.$`)
        );

        // The journal whose masthead is not based on enrollments: no "Journal
        // Masthead" column, no choice asked, the start date alone in the email
        // (the "Start Date" column and the new journal below are the controls).
        const without = await offeredTo(noEnrollment, `rcpt${tag}c@mail.test`, async (wizard) => {
            await expect(wizard.roleColumn('Start Date')).toBeVisible();
            await expect(wizard.roleColumn('Journal Masthead')).toHaveCount(0);
            await wizard.fillRoleRow({role: LISTED_ROLE, startDate: today(), masthead: null});
            await expect(wizard.newRoleMastheadSelect(wizard.newRoleRow())).toHaveCount(0);
        });
        expect(without).toEqual({[LISTED_ROLE]: `Starting from ${today()}`});

        // Control: the same role on the new journal, whose column is there with
        // its select, blank; the email carries the sentence of the choice.
        const withChoice = await offeredTo(newJournal, `rcpt${tag}d@mail.test`, async (wizard) => {
            await expect(wizard.roleColumn('Start Date')).toBeVisible();
            await expect(wizard.roleColumn('Journal Masthead')).toBeVisible();
            await expect(wizard.newRoleMastheadSelect(wizard.newRoleRow())).toHaveValue('');
            await wizard.fillRoleRow({role: LISTED_ROLE, startDate: today(), masthead: SHOWN});
        });
        expect(Object.keys(withChoice)).toEqual([LISTED_ROLE]);
        expect(withChoice[LISTED_ROLE]).toMatch(
            new RegExp(`^Starting from ${today()} Your name will appear in the .+'s masthead as an? ${LISTED_ROLE}\\.$`)
        );
    });
});
