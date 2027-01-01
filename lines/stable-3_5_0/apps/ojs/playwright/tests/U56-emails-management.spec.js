// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U56-emails-management.spec.js
 *
 * Emails management — OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (scenarios 1–6, all common).
 * Spec: lines/stable-3_5_0/docs/specs/U56-emails-management.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register —
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap): A2 🐞, A4
 * 🐞, A5 🐞, A6 ❓, A12 🐞, A13 ❓, A14 🐞, A15 ❓. Where a test passes through one
 * it leaves the finding's own claim unasserted either way: S1 reads the
 * list's order without the three ORCID rows (A2) and no description's cut
 * (A15); S3 finds the "Add Template" window as "Edit Template" or "Add
 * Template" (A4); S3 and S6 read the "Remove Template" sentence up to the
 * template's name (A5); S4 reads the one-template window's "Save" and not
 * whether it offers anything else (A6), reads the installed signature on a
 * journal never renamed or moved (A13), and neither looks for the
 * "Signature" field nor types in it once it was saved empty (A14); S5 reads
 * the French rows' buttons by their screen-reader name, not their visible
 * word (A12). The spec's Coverage section records the rest.
 *
 * Seeding (footnote s): scenario 1 reads `publicknowledge` only, as
 * `manager.maya` and `sectioneditor.ana`; scenarios 2–6 each run on their
 * own scratch journal from `POST scenarios/context` with a throwaway
 * Journal Manager. Scenario 4 has French under "UI" (`supportedLocales`)
 * and not under "Forms", a throwaway Author with three drafts and a second
 * one with one, whose wizard is opened at the journal's `/fr_CA/` address;
 * scenario 5 has French under both (`supportedFormLocales` too) and one
 * such Author with one draft. The drafts carry the wizard's required file;
 * the second contributor of scenario 4's third draft is added on the
 * wizard's "Contributors" step, since the version refuses the key
 * `contributors[]`. Scenarios 3 and 5 read `publicknowledge` as
 * `manager.maya` in a second browser. Every actor is opened through
 * `asUser` (no default user: a multi-actor test sets none, patterns.md
 * "Fixture selection"). The confirmations are read in Mailpit by each
 * Author's throwaway address, the "(Other Authors)" one by the second
 * contributor's (PRINCIPLES A8); the submission confirmation is sent by
 * the wizard's submit itself, so no job queue is drained and the suite
 * runs in the parallel project.
 */
const {test, expect} = require('../support/fixtures.js');
const {SubmissionWizardPage, FRENCH_LABELS} = require('../pages/SubmissionWizardPage.js');
const {ContributorsPanel} = require('../pages/ContributorPages.js');
const {
    ManageEmailsPage,
    WorkflowEmailsSettingsPage,
    isRedLettering,
} = require('../../../../shared/playwright/pages/EmailsPages.js');
const {LanguageMenu} = require('../../../../shared/playwright/pages/LanguagesPages.js');

const SEEDED = 'publicknowledge';
const LIST_COUNT = 67;
const REGISTRATION_EMAIL = 'Validate Email (Journal Registration)';
const ACK_EMAIL = 'Submission Confirmation';
/** The journal's own placeholders "Insert Content" offers in its emails (Rule 2). */
const JOURNAL_PLACEHOLDERS = [
    '{$contextName}',
    '{$contextUrl}',
    '{$contextAcronym}',
    '{$contactName}',
    '{$contactEmail}',
    '{$mailingAddress}',
    '{$passwordLostUrl}',
    '{$submissionsUrl}',
    '{$userProfileUrl}',
];
const SITE_PLACEHOLDERS = ['{$siteTitle}', '{$siteSignature}', '{$siteContactName}', '{$siteContactEmail}'];
const ACCESS_DENIED = 'The current role does not have access to this operation.';
const FILTER_BLOCKS = [
    {heading: null, buttons: ['Submission', 'Review', 'Copyediting', 'Production', 'Other']},
    {heading: 'Sent From', buttons: ['Editor', 'Reviewer', 'Assistant', 'Reader', 'Subscription Manager', 'System']},
    {heading: 'Sent To', buttons: ['Editor', 'Reviewer', 'Assistant', 'Author', 'Reader', 'Subscription Manager']},
];
const READER_SENT = [
    'Purchase Individual Subscription',
    'Purchase Institutional Subscription',
    'Renew Individual Subscription',
    'Renew Institutional Subscription',
];
const WINDOW_EXPLANATION =
    'Add and edit templates that you would like to make available to the user when they are sending this email. ' +
    'The default will be loaded automatically, and the user will be able to quickly load any other templates you add here.';
const REQUIRED = 'This field is required.';
const RESET_ALL_SENTENCE =
    'If you reset all templates, all modifications to the email templates will be lost. Do you want to confirm this operation?';

/** The "Emails" tab's text at the install defaults, line by line; CONTACT stands for the principal contact line. */
const CONTACT = Symbol('contact');
const TAB_LINES = [
    'Manage Emails',
    'Edit the messages sent in emails from this journal.',
    'Email Templates',
    'Add and edit templates for all of the emails sent by the system.',
    'Signature',
    'Emails sent automatically on behalf of the journal will have the following signature added.',
    'Insert Content',
    'New Submission',
    'Configure the email notifications to send when a new submission is made.',
    'Submission Confirmation',
    'Who should receive an email when a new submission is completed.',
    'Send an email to all authors.',
    'Send an email to the submitting author only.',
    'Do not send an email.',
    'Notify Primary Contact',
    "Send a copy of the submission acknowledgement email to this journal's primary contact.",
    CONTACT,
    'No',
    'Notify Anyone',
    'A copy of the submission acknowledgement email will be sent to any of the email addresses entered here. ' +
        'Separate multiple email addresses with a comma. Example: one@example.com,two@example.com',
    'Editorial Decisions',
    'Configure the email notifications to send to authors when an editorial decision is recorded.',
    'Notify All Authors',
    'Who should receive a notification email when an editorial decision is recorded?',
    'Send an email notification to all authors of the submission.',
    'Only send an email to authors assigned to the submission workflow. Usually, this is the submitting author.',
    'For Editors',
    'Configure the email notifications to send to editors.',
    'Editorial statistics',
    'Whether or not to send a monthly email to editors with the editorial statistics of the journal, such as accept ' +
        'and decline rates. Editors can unsubscribe from this email from their user profile.',
    'Send a monthly email to editors.',
    'Do not send the email to editors.',
    'Advanced',
    'Bounce Address',
    'In order to send undeliverable emails to a bounce address, the site administrator must enable the ' +
        'allow_envelope_sender option in the site configuration file. Server configuration may be required, as ' +
        'indicated in the OJS documentation.',
    'Save',
];

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u56s${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account of the scratch journal, named by the tag. */
function person(tag, key, givenName, familyName, roles) {
    return {username: `${tag}${key}`, givenName, familyName, email: `${tag}${key}@mail.test`, roles};
}

/** A scratch journal with a throwaway Journal Manager (and `extraUsers`); returns the manager's username. */
async function seedScratchJournal(ojsApi, tag, {context, extraUsers = []} = {}) {
    const manager = person(tag, 'mg', 'Mona', 'Manager', ['manager']);
    const spec = {tag, users: [manager, ...extraUsers]};
    if (context) {
        spec.context = context;
    }
    await ojsApi.createContext(spec);
    return manager.username;
}

/** A signed-in page for an actor (a fresh `asUser` context). */
async function signedIn(asUser, username) {
    const context = await asUser(username);
    return context.newPage();
}

/** An Author's draft carrying the file the wizard needs, ready to submit. */
async function seedDraft(ojsApi, tag, n, author) {
    return ojsApi.createSubmission({
        tag: `${tag}d${n}`,
        context: tag,
        submitter: author.username,
        title: `Draft ${n} ${tag}`,
        submitted: false,
        files: [{file: 'article.pdf'}],
    });
}

/** The Author submits a seeded draft through the wizard; `onContributors` acts on that step. */
async function submitDraft(page, tag, draft, {onContributors} = {}) {
    const wizard = new SubmissionWizardPage(page, tag);
    await wizard.goto(draft.submissionId);
    await wizard.expectStep('Details');
    await wizard.continueTo('Upload Files');
    await wizard.continueTo('Contributors');
    if (onContributors) {
        await onContributors();
    }
    await wizard.continueTo('For the Editors');
    await wizard.continueToReview(draft.submissionId);
    await wizard.submitAndConfirm();
}

/** The same with the Author's screens in French: the wizard at the journal's French address. */
async function submitDraftInFrench(page, tag, draft) {
    const wizard = new SubmissionWizardPage(page, `${tag}/fr_CA`, {labels: FRENCH_LABELS});
    await wizard.goto(draft.submissionId);
    await wizard.expectStep('Détails');
    await wizard.primaryTo('files');
    await wizard.primaryTo('contributors');
    await wizard.primaryTo('editors');
    const checked = wizard.armValidation(draft.submissionId);
    await wizard.primaryTo('review');
    await checked;
    await wizard.submitAndConfirm();
}

/** Text without tags, whitespace folded. */
const plain = (html) =>
    html
        .replace(/<\/p>|<br\s*\/?>/g, ' ')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

test.describe('emails management', () => {
    test('S1: the seeded journal\'s email list: search, filters, and who may open it', async ({asUser}) => {
        test.slow();
        const mp = await signedIn(asUser, 'manager.maya');

        // The way in (Fields, both screens).
        const tab = new WorkflowEmailsSettingsPage(mp, SEEDED);
        await tab.goto();
        const lines = await tab.lines();
        expect(lines.slice(0, 4)).toEqual([
            'Manage Emails',
            'Edit the messages sent in emails from this journal.',
            'Email Templates',
            'Add and edit templates for all of the emails sent by the system.',
        ]);
        await expect(tab.manageEmailsLink()).toHaveText('Add and edit templates');
        const manage = await tab.openManageEmails();
        await expect(mp).toHaveURL(/\/management\/settings\/manageEmails/);
        await expect(manage.pageHeading()).toBeVisible();
        await expect(manage.listHeading()).toBeVisible();
        await expect(mp.getByRole('searchbox', {name: 'Search by name or description'})).toBeVisible();
        await expect(manage.resetAllButton()).toBeVisible();
        expect(await isRedLettering(manage.resetAllButton()), '"Reset All" in red lettering').toBe(true);
        await expect(manage.filtersHeading()).toBeVisible();

        // The list (Rule 6): 67 rows, sorted by name, each a bold name, a
        // description and an "Edit".
        await expect(manage.rows()).toHaveCount(LIST_COUNT);
        const rows = await manage.rowsRead();
        for (const row of rows) {
            expect(row.name, 'every row has a name').toBeTruthy();
            expect(row.description, `"${row.name}" has a description`).toBeTruthy();
            expect(row.bold, `"${row.name}" in bold`).toBe(true);
        }
        await expect(manage.list.getByRole('button', {name: /^Edit /})).toHaveCount(LIST_COUNT);
        await expect(manage.editButton(REGISTRATION_EMAIL)).toHaveCount(1);
        const names = rows.map((r) => r.name);
        const byName = names.filter((n) => !/^orcid/.test(n));
        expect(byName, 'sorted by name').toEqual([...byName].sort());
        expect(names).toEqual(expect.arrayContaining([REGISTRATION_EMAIL, 'Issue Published Notify', 'Subscription Notify']));

        // Search (Rule 7): typed without Enter, the list narrows by itself
        // to the rows holding the words; a phrase nothing holds; the "×".
        await manage.search('submission declined');
        await expect(manage.rows()).not.toHaveCount(LIST_COUNT);
        const found = await manage.rowsRead();
        expect(found.map((r) => r.name)).toEqual(expect.arrayContaining(['Submission Declined', 'Submission Declined (Pre-Review)']));
        for (const row of found) {
            expect(`${row.name} ${row.description}`.toLowerCase(), `"${row.name}" holds the words`).toContain('submission declined');
        }
        await manage.search('Zebra crossing');
        await expect(manage.noItems()).toBeVisible();
        await expect(manage.rows()).toHaveCount(0);
        await manage.clearSearchButton().click();
        await expect(manage.rows()).toHaveCount(LIST_COUNT);
        await expect(manage.searchBox()).toHaveValue('');

        // The filter buttons, in order (Rule 8).
        expect(await manage.filterBlocks()).toEqual(FILTER_BLOCKS);

        // "Sent From" › "Reader": marked with its "×", the four
        // subscription purchase and renewal emails; pressed again, the
        // whole list (Rule 8).
        const reader = manage.filterButton('Reader', 0);
        await reader.click();
        await expect(reader).toHaveClass(/-isActive/);
        await expect(manage.filterRemove('Reader')).toBeVisible();
        await expect(manage.rowTitles()).toHaveText(READER_SENT);
        await reader.click();
        await expect(reader).not.toHaveClass(/-isActive/);
        await expect(manage.filterRemove('Reader')).toHaveCount(0);
        await expect(manage.rows()).toHaveCount(LIST_COUNT);

        // "Submission", then a search: marked, fewer rows; the "×" of the
        // box ends the search alone, the "×" beside the button unmarks it
        // (Rules 7, 8).
        const submission = manage.filterButton('Submission');
        await submission.click();
        await expect(submission).toHaveClass(/-isActive/);
        await expect(manage.rows()).not.toHaveCount(LIST_COUNT);
        const filtered = await manage.rowNames();
        expect(filtered.length).toBeGreaterThan(0);
        expect(filtered.length).toBeLessThan(LIST_COUNT);
        await manage.search('Zebra crossing');
        await expect(manage.noItems()).toBeVisible();
        await expect(manage.rows()).toHaveCount(0);
        await manage.clearSearchButton().click();
        await expect(manage.searchBox()).toHaveValue('');
        await expect(manage.rowTitles()).toHaveText(filtered);
        await expect(submission).toHaveClass(/-isActive/);
        await manage.filterRemove('Submission').click();
        await expect(submission).not.toHaveClass(/-isActive/);
        await expect(manage.markedFilters()).toHaveCount(0);
        await expect(manage.rows()).toHaveCount(LIST_COUNT);

        // Forgotten on reload (Rule 8).
        await submission.click();
        await expect(submission).toHaveClass(/-isActive/);
        await manage.search('submission declined');
        await expect.poll(() => manage.rows().count()).toBeLessThan(filtered.length);
        await manage.reload();
        await expect(manage.rows()).toHaveCount(LIST_COUNT);
        await expect(manage.markedFilters()).toHaveCount(0);
        await expect(manage.filterButton('Submission')).not.toHaveClass(/-isActive/);
        await expect(manage.searchBox()).toHaveValue('');

        // The Section Editor, at the two addresses the Journal Manager's
        // browser shows (Actors row 1).
        const tabAddress = tab.url();
        const manageAddress = manage.url();
        const sp = await signedIn(asUser, 'sectioneditor.ana');
        for (const address of [tabAddress, manageAddress]) {
            await sp.goto(address);
            await expect(sp.getByText(ACCESS_DENIED, {exact: true})).toBeVisible();
            await expect(sp.locator('#emails')).toHaveCount(0);
            await expect(sp.locator('.manageEmails__listPanel')).toHaveCount(0);
        }

        // Control: the Journal Manager at the same two addresses.
        await mp.goto(tabAddress);
        await tab.openTab();
        await expect(tab.manageEmailsLink()).toBeVisible();
        await expect(mp.getByText(ACCESS_DENIED)).toHaveCount(0);
        await manage.goto();
        await expect(manage.rows()).toHaveCount(LIST_COUNT);
    });

    test('S2: save the "Emails" tab, and the rows its choices take off the list', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(2, testInfo);
        const manager = await seedScratchJournal(ojsApi, tag);
        const mp = await signedIn(asUser, manager);
        const tab = new WorkflowEmailsSettingsPage(mp, tag);

        // The tab at its defaults (Fields, the "Emails" tab; Rule 5).
        await tab.goto();
        await expect(tab.pageHeading).toHaveText('Workflow Settings');
        const lines = await tab.lines();
        const contactLine = lines.find((l) => l.startsWith('Yes, send a copy to'));
        expect(contactLine).toMatch(/^Yes, send a copy to \S+@\S+$/);
        expect(lines).toEqual(TAB_LINES.map((l) => (l === CONTACT ? contactLine : l)));
        await expect(tab.saveButton()).toHaveCount(1);
        expect(await tab.checkedValue('submissionAcknowledgement')).toBe('allAuthors');
        expect(await tab.checkedValue('copySubmissionAckPrimaryContact')).toBe('false');
        await expect(tab.notifyAnyoneBox()).toHaveValue('');
        expect(await tab.checkedValue('notifyAllAuthors')).toBe('true');
        expect(await tab.checkedValue('editorialStatsEmail')).toBe('true');
        await expect(tab.panel.locator('input[name="envelopeSender"]')).toHaveCount(0);

        // A one-template email edited (Rules 9, 11).
        let manage = await tab.openManageEmails();
        const stats = await manage.openEmail('Statistics Report Notification', {spinner: true});
        expect(stats.kind).toBe('one');
        await manage.subjectBox().fill('Monthly figures');
        await manage.saveTemplate();

        // A bad address refused (Rules 1, 13; Fields, the "Emails" tab).
        await tab.goto();
        await tab.choose('editorialStatsEmail', 'false');
        await tab.notifyAnyoneBox().fill('not-an-email');
        expect(await tab.pressSave()).toBe(400);
        await expect(tab.fieldError('copySubmissionAckAddress')).toHaveText('One or more of these email addresses is not valid.');
        await expect(tab.notSavedNotice(1)).toBeVisible();
        await expect(tab.footer()).toContainText('Please correct one error.');
        await expect(tab.savedStatus()).toHaveCount(0);
        await tab.goto();
        expect(await tab.checkedValue('editorialStatsEmail')).toBe('true');
        await expect(tab.notifyAnyoneBox()).toHaveValue('');

        // A change left unsaved (Rule 1).
        await tab.choose('editorialStatsEmail', 'false');
        await tab.tab('Submission').click();
        await expect(tab.panel).toBeHidden();
        await tab.openTab();
        expect(await tab.checkedValue('editorialStatsEmail')).toBe('false');
        const asked = [];
        mp.on('dialog', async (d) => {
            asked.push(d.type());
            await d.accept();
        });
        await mp.goto(tab.contextUrl(tag, '/management/settings/context'));
        await expect(mp).toHaveURL(/\/management\/settings\/context/);
        expect(asked, 'nothing asks before leaving').toEqual([]);
        await tab.goto();
        expect(await tab.checkedValue('editorialStatsEmail')).toBe('true');

        // Choices saved (Rule 1).
        await tab.choose('submissionAcknowledgement', 'submittingAuthor');
        await tab.choose('notifyAllAuthors', 'false');
        await tab.choose('editorialStatsEmail', 'false');
        await tab.save();
        await tab.goto();
        expect(await tab.checkedValue('submissionAcknowledgement')).toBe('submittingAuthor');
        expect(await tab.checkedValue('notifyAllAuthors')).toBe('false');
        expect(await tab.checkedValue('editorialStatsEmail')).toBe('false');

        // The rows they take off (Rule 3), each searched; the confirmation
        // keeps its row.
        manage = await tab.openManageEmails();
        for (const name of ['Submission Confirmation (Other Authors)', 'Notify Other Authors', 'Statistics Report Notification']) {
            await manage.search(name);
            await expect(manage.rows()).not.toHaveCount(LIST_COUNT);
            await expect(manage.mailableRow(name)).toHaveCount(0);
        }
        await manage.search(ACK_EMAIL);
        await expect(manage.mailableRow(ACK_EMAIL)).toHaveCount(1);

        // No confirmation at all (Rules 3, 4): the copy fields go before
        // any "Save"; both confirmation rows leave the list.
        await tab.goto();
        await expect(tab.radios('copySubmissionAckPrimaryContact').first()).toBeVisible();
        await expect(tab.notifyAnyoneBox()).toBeVisible();
        await tab.radioByLabel('Do not send an email.').check();
        await expect(tab.radios('copySubmissionAckPrimaryContact')).toHaveCount(0);
        await expect(tab.notifyAnyoneBox()).toHaveCount(0);
        await expect(tab.radios('notifyAllAuthors').first()).toBeVisible();
        await tab.save();
        // Reopened: the off choice shown, the copy fields still hidden
        // (Rules 1, 4).
        await tab.goto();
        await expect(tab.field('submissionAcknowledgement').getByRole('radio', {name: 'Do not send an email.', exact: true})).toBeChecked();
        await expect(tab.radios('copySubmissionAckPrimaryContact')).toHaveCount(0);
        await expect(tab.notifyAnyoneBox()).toHaveCount(0);
        manage = await tab.openManageEmails();
        await manage.search('Submission Declined');
        await expect(manage.mailableRow('Submission Declined')).toHaveCount(1);
        await manage.search(ACK_EMAIL);
        await expect(manage.rows()).not.toHaveCount(LIST_COUNT);
        await expect(manage.mailableRow(ACK_EMAIL)).toHaveCount(0);
        await expect(manage.mailableRow('Submission Confirmation (Other Authors)')).toHaveCount(0);

        // The choices set back (Rule 3): every row back, the edited
        // template as saved.
        await tab.goto();
        await tab.choose('submissionAcknowledgement', 'allAuthors');
        await tab.choose('notifyAllAuthors', 'true');
        await tab.choose('editorialStatsEmail', 'true');
        await tab.save();
        manage = await tab.openManageEmails();
        for (const name of [ACK_EMAIL, 'Submission Confirmation (Other Authors)', 'Notify Other Authors', 'Statistics Report Notification']) {
            await expect(manage.mailableRow(name), `"${name}" is listed again`).toHaveCount(1);
        }
        // Control: the whole list, as with the tab at its defaults (Rule 6).
        await expect(manage.rows()).toHaveCount(LIST_COUNT);
        const reopened = await manage.openEmail('Statistics Report Notification');
        expect(reopened.kind).toBe('one');
        await expect(manage.subjectBox()).toHaveValue('Monthly figures');
    });

    test('S3: edit, add, reset and remove the templates of an email', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(3, testInfo);
        const manager = await seedScratchJournal(ojsApi, tag);
        const mp = await signedIn(asUser, manager);
        const tab = new WorkflowEmailsSettingsPage(mp, tag);
        const EMAIL = 'Submission Declined';

        // The email's window (Rules 9, 10; Fields, the email's window).
        await tab.goto();
        const manage = await tab.openManageEmails();
        await manage.search(EMAIL);
        await expect(manage.mailableRow(EMAIL)).toHaveCount(1);
        const description = (await manage.rowsRead()).find((r) => r.name === EMAIL)?.description;
        const opened = await manage.openEmail(EMAIL, {search: false, spinner: true});
        expect(opened.kind).toBe('several');
        const win = opened.window;
        await expect(win.getByRole('heading', {name: EMAIL, exact: true})).toBeVisible();
        const box = await manage.templatesHeadingBox(win);
        const viewport = mp.viewportSize();
        expect(box && viewport && box.x > viewport.width / 20, 'the window sits over the right of the page').toBe(true);
        expect(await manage.windowParagraphs(win)).toEqual([description, WINDOW_EXPLANATION]);
        await expect(manage.templatesHeading(win)).toBeVisible();
        await expect(manage.addTemplateButton(win)).toBeVisible();
        const installed = await manage.templateRowsRead(win);
        expect(installed).toHaveLength(1);
        expect(installed[0].badges).toEqual(['Default']);
        expect(installed[0].buttons).toEqual(['Edit']);
        const installedName = installed[0].name;
        expect(installedName).toBeTruthy();

        // The default edited (Rules 10, 11).
        await manage.openTemplate(win, installedName);
        await expect(manage.nameBox()).toHaveValue(installedName);
        const installedSubject = await manage.subjectBox().inputValue();
        expect(installedSubject).toBeTruthy();
        expect(plain(await manage.bodyHtml())).not.toBe('');
        await manage.nameBox().fill('Decline, edited');
        await manage.subjectBox().fill('About your submission');
        await manage.typeBody('We cannot take your submission further.');
        await manage.saveTemplate();
        expect(await manage.templateRowsRead(win)).toEqual([{name: 'Decline, edited', badges: ['Default'], buttons: ['Edit', 'Reset']}]);

        // The seeded journal's Journal Manager keeps its own text (Rule 11).
        const sp = await signedIn(asUser, 'manager.maya');
        const seeded = new ManageEmailsPage(sp, SEEDED);
        await seeded.goto();
        const seededOpened = await seeded.openEmail(EMAIL);
        expect(await seeded.templateRowsRead(seededOpened.window)).toEqual([
            {name: installedName, badges: ['Default'], buttons: ['Edit']},
        ]);
        await seeded.openTemplate(seededOpened.window, installedName);
        await expect(seeded.subjectBox()).toHaveValue(installedSubject);
        await seeded.closeWindow(seeded.templateWindow());

        // A save refused (Rule 13).
        const addForm = await manage.openAddTemplate(win);
        await expect(manage.nameBox()).toHaveValue('');
        await expect(manage.subjectBox()).toHaveValue('');
        expect(plain(await manage.bodyHtml())).toBe('');
        const refused = await manage.pressTemplateSave();
        expect(refused.status).toBe(400);
        await expect(manage.notSavedNotice(3)).toBeVisible();
        await expect(addForm).toBeVisible();
        for (const field of ['name', 'subject', 'body']) {
            await expect(manage.templateFieldError(field), `the message under "${field}"`).toHaveText(REQUIRED);
        }
        await expect(manage.templateFooter()).toContainText('Please correct 3 errors.');
        await expect(manage.jumpToErrorButton()).toBeVisible();
        await expect(manage.templateSaveButton()).toBeDisabled();
        await manage.nameBox().fill('Short decline');
        await expect(manage.templateFieldError('name')).toHaveCount(0);
        await expect(manage.templateFieldError('subject')).toHaveText(REQUIRED);
        await expect(manage.templateSaveButton()).toBeDisabled();
        await manage.subjectBox().fill('A short decline');
        await expect(manage.templateFieldError('subject')).toHaveCount(0);
        await expect(manage.templateFieldError('body')).toHaveText(REQUIRED);
        await expect(manage.templateSaveButton()).toBeDisabled();
        await manage.typeBody('Dear');
        await expect(manage.templateSaveButton()).toBeEnabled();

        // "Insert Content" (Rule 14).
        const insert = await manage.openInsertContent();
        const placeholders = await manage.insertContentRows(insert);
        expect(placeholders.length).toBeGreaterThan(0);
        for (const row of placeholders) {
            expect(row.value, 'each placeholder shown as written').toMatch(/^\{\$\w+\}$/);
            expect(row.description, `${row.value} has a description`).toBeTruthy();
            expect(row.insert, `${row.value} has "Insert"`).toBe(true);
        }
        expect(placeholders.map((r) => r.value)).toContain('{$recipientName}');
        await manage.insertPlaceholder(insert, '{$recipientName}');
        await expect(insert).toBeHidden();
        expect(await manage.bodyHtml()).toMatch(/Dear\s*\{\$recipientName\}/);
        const tagText = manage.bodyFrame().locator('.pkpTag, [data-symbolic], .mceNonEditable').filter({hasText: /recipientName/i});
        await expect(tagText).toHaveCount(1);
        expect(await tagText.evaluate((el) => getComputedStyle(el).textTransform)).toBe('uppercase');

        // The template added (Rules 10, 12).
        await manage.saveTemplate();
        expect(await manage.templateRowsRead(win)).toEqual([
            {name: 'Decline, edited', badges: ['Default'], buttons: ['Edit', 'Reset']},
            {name: 'Short decline', badges: [], buttons: ['Edit', 'Remove']},
        ]);
        const rowsSaved = await manage.templateRowsRead(win);

        // Spaces alone (Rule 13): refused in "Name" and "Subject", saved in
        // "Body".
        await manage.openTemplate(win, 'Short decline');
        await manage.nameBox().fill('   ');
        await manage.subjectBox().fill('   ');
        const spaces = await manage.pressTemplateSave();
        expect(spaces.status).toBe(400);
        await expect(manage.templateFieldError('name')).toHaveText(REQUIRED);
        await expect(manage.templateFieldError('subject')).toHaveText(REQUIRED);
        await expect(manage.templateFieldError('body')).toHaveCount(0);
        await expect(manage.templateFooter()).toContainText('Please correct 2 errors.');
        await expect(manage.templateWindow()).toBeVisible();
        await manage.nameBox().fill('Short decline');
        await manage.subjectBox().fill('A short decline');
        await manage.typeBody('   ');
        await manage.saveTemplate();
        await manage.expectTemplateRows(win, rowsSaved);
        await manage.openTemplate(win, 'Short decline');
        await expect(manage.subjectBox()).toHaveValue('A short decline');
        const spacesBody = await manage.bodyHtml();
        expect(spacesBody, 'the spaces are kept').toMatch(/&nbsp;|\u00a0/);
        expect(plain(spacesBody), '"Body" holds no words').toBe('');
        await manage.closeWindow(manage.templateWindow());

        // Closed without saving (Rule 15).
        await manage.openTemplate(win, 'Short decline');
        await manage.subjectBox().fill('Unsaved subject');
        await expect(manage.subjectBox()).toBeFocused();
        const asked = [];
        mp.on('dialog', async (d) => {
            asked.push(d.type());
            await d.accept();
        });
        await manage.closeWithEscape(manage.templateWindow());
        await expect(win).toBeVisible();
        await manage.expectTemplateRows(win, rowsSaved);
        await manage.openTemplate(win, 'Short decline');
        await expect(manage.subjectBox()).toHaveValue('Unsaved subject');
        await manage.closeWindow(manage.templateWindow());
        await manage.openTemplate(win, 'Decline, edited');
        await manage.closeWindow(manage.templateWindow());
        await manage.openTemplate(win, 'Short decline');
        await expect(manage.subjectBox()).toHaveValue('A short decline');

        // Escape in "Body", and a press beside the window (Rule 15).
        await manage.pressEscapeInBody();
        await expect(manage.templateWindow()).toBeVisible();
        await expect(manage.subjectBox()).toHaveValue('A short decline');
        await manage.closeBeside(manage.templateWindow());
        await expect(win).toBeVisible();
        await manage.expectTemplateRows(win, rowsSaved);

        // Unsaved text saved after all (Rule 15).
        await manage.openTemplate(win, 'Short decline');
        await manage.subjectBox().fill('A kept subject');
        await manage.closeWindow(manage.templateWindow());
        await manage.openTemplate(win, 'Short decline');
        await expect(manage.subjectBox()).toHaveValue('A kept subject');
        await manage.saveTemplate();
        await manage.openTemplate(win, 'Decline, edited');
        await manage.closeWindow(manage.templateWindow());
        await manage.openTemplate(win, 'Short decline');
        await expect(manage.subjectBox()).toHaveValue('A kept subject');
        await manage.closeWindow(manage.templateWindow());
        expect(asked, 'nothing asks on closing').toEqual([]);

        // "Reset" (Rule 16): left by "Cancel", Escape or a press beside it,
        // it changes nothing; confirmed, the installed name, subject and
        // body, and no "Reset".
        const resetConfirm = await manage.openRowConfirmation(win, 'Decline, edited', 'Reset');
        await expect(resetConfirm).toContainText(
            `Are you sure you want to reset the subject and body to their defaults for the template ${EMAIL}?`
        );
        expect(await isRedLettering(manage.confirmationButton('Reset Template', 'Reset Template'))).toBe(true);
        await manage.leaveConfirmation('Reset Template', 'cancel');
        await manage.expectTemplateRows(win, rowsSaved);
        for (const way of ['escape', 'beside']) {
            await manage.openRowConfirmation(win, 'Decline, edited', 'Reset');
            await manage.leaveConfirmation('Reset Template', way);
            await expect(win).toBeVisible();
            await manage.expectTemplateRows(win, rowsSaved);
        }
        await manage.openRowConfirmation(win, 'Decline, edited', 'Reset');
        await manage.confirmRowAction('Reset Template');
        await manage.expectTemplateRows(win, [
            {name: installedName, badges: ['Default'], buttons: ['Edit']},
            {name: 'Short decline', badges: [], buttons: ['Edit', 'Remove']},
        ]);
        await manage.openTemplate(win, installedName);
        await expect(manage.subjectBox()).toHaveValue(installedSubject);
        await manage.closeWindow(manage.templateWindow());

        // "Remove" (Rules 16, 17): the same ways out, then the row gone.
        const removeConfirm = await manage.openRowConfirmation(win, 'Short decline', 'Remove');
        await expect(removeConfirm).toContainText('Are you sure you want to delete the template');
        expect(await isRedLettering(manage.confirmationButton('Remove Template', 'Remove Template'))).toBe(true);
        await manage.leaveConfirmation('Remove Template', 'cancel');
        await expect(manage.templateRow(win, 'Short decline')).toHaveCount(1);
        for (const way of ['escape', 'beside']) {
            await manage.openRowConfirmation(win, 'Short decline', 'Remove');
            await manage.leaveConfirmation('Remove Template', way);
            await expect(win).toBeVisible();
            await expect(manage.templateRow(win, 'Short decline')).toHaveCount(1);
        }
        await manage.openRowConfirmation(win, 'Short decline', 'Remove');
        await manage.confirmRowAction('Remove Template');
        await expect(manage.templateRow(win, 'Short decline')).toHaveCount(0);
        await expect(manage.templateRow(win, installedName)).toHaveCount(1);

        // Control (Rules 10, 17).
        await manage.reload();
        const again = await manage.openEmail(EMAIL);
        await expect(manage.templateRows(again.window)).toHaveCount(1);
        expect(await manage.templateRowsRead(again.window)).toEqual([{name: installedName, badges: ['Default'], buttons: ['Edit']}]);
    });

    test('S4: the journal\'s signature, a one-template email, and "Reset All"', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag(4, testInfo);
        const author = person(tag, 'au', 'Ada', 'Author', ['author']);
        const frenchAuthor = person(tag, 'fa', 'Flore', 'Auteure', ['author']);
        const coauthorEmail = `${tag}co@mail.test`;
        const journalName = `Scratch context ${tag}`;
        const SIGNATURE = 'The Scratch Journal team';
        const EDITED_BODY = 'Thank you for your submission.';
        const manager = await seedScratchJournal(ojsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA']},
            extraUsers: [author, frenchAuthor],
        });
        const drafts = [];
        for (const n of [1, 2, 3]) {
            drafts.push(await seedDraft(ojsApi, tag, n, author));
        }
        const frenchDraft = await seedDraft(ojsApi, tag, 4, frenchAuthor);
        const mp = await signedIn(asUser, manager);
        const ap = await signedIn(asUser, author.username);
        const tab = new WorkflowEmailsSettingsPage(mp, tag);

        // The signature as installed (Rule 2).
        await tab.goto();
        const installedSignature = await tab.signatureHtml();
        const link = installedSignature.match(/This is an automated message from <a href="([^"]+)">([^<]+)<\/a>\./);
        expect(link, 'the automated-message line with the journal\'s name as a link').not.toBeNull();
        expect(link?.[1]).toMatch(new RegExp(`/index\\.php/${tag}$`));
        expect(link?.[2]).toBe(journalName);
        expect(plain(installedSignature)).toBe(`— This is an automated message from ${journalName}.`);

        // The signature changed (Rule 1; Settings bullet 1).
        await tab.typeSignature(SIGNATURE);
        await tab.save();

        // The Author's first submission: the confirmation ends with the
        // signature (Rule 2).
        await submitDraft(ap, tag, drafts[0]);
        const first = await pkpMail.find({to: author.email, contains: `Draft 1 ${tag}`, timeoutMs: 30_000});
        const firstFull = await pkpMail.fullMessage(first.ID);
        expect(firstFull.Subject).toBe(`Thank you for your submission to ${journalName}`);
        expect((firstFull.Text || '').trim().endsWith(SIGNATURE), 'the confirmation ends with the signature').toBe(true);

        // A one-template email (Rules 9, 11, 18).
        const manage = await tab.openManageEmails();
        const ack = await manage.openEmail(ACK_EMAIL, {spinner: true});
        expect(ack.kind).toBe('one');
        await expect(manage.nameBox()).toHaveValue(ACK_EMAIL);
        expect(await manage.subjectBox().inputValue()).toBeTruthy();
        const installedBody = await manage.bodyHtml();
        expect(installedBody).toContain('{$contextSignature}');
        await expect(manage.templateSaveButton()).toBeVisible();
        await manage.typeBody(EDITED_BODY);
        await manage.saveTemplate();

        // The Author's second submission: the edited text, no signature
        // (Rule 2; Side effects).
        await submitDraft(ap, tag, drafts[1]);
        await expect.poll(() => pkpMail.count({to: author.email}), {timeout: 30_000}).toBe(2);
        const second = (await pkpMail.inboxFor(author.email)).find((m) => m.ID !== first.ID);
        const secondFull = await pkpMail.fullMessage(second.ID);
        expect(secondFull.Text || '').toContain(EDITED_BODY);
        expect(secondFull.Text || '').not.toContain(SIGNATURE);

        // The second Author's submission, in French (Rules 2, 20): the
        // installed French text, with the signature at its end.
        const fp = await signedIn(asUser, frenchAuthor.username);
        await submitDraftInFrench(fp, tag, frenchDraft);
        const french = await pkpMail.find({to: frenchAuthor.email, contains: `Draft 4 ${tag}`, timeoutMs: 30_000});
        const frenchFull = await pkpMail.fullMessage(french.ID);
        expect(frenchFull.Subject).toBe(`Accusé de réception de la soumission à ${journalName}`);
        const frenchText = (frenchFull.Text || '').replace(/\s+/g, ' ').trim();
        expect(frenchText).toContain("Nous vous remercions d'avoir soumis le manuscrit intitulé");
        expect(frenchText, 'not the edited text').not.toContain(EDITED_BODY);
        expect(frenchText.endsWith(SIGNATURE), 'the French confirmation ends with the signature').toBe(true);

        // The site's placeholders (Rules 2, 14, 15).
        const reset = await manage.openEmail('Password Reset Confirm');
        expect(reset.kind).toBe('one');
        const resetBody = await manage.bodyHtml();
        const insert = await manage.openInsertContent();
        const values = (await manage.insertContentRows(insert)).map((r) => r.value);
        expect(values).toEqual(expect.arrayContaining(SITE_PLACEHOLDERS));
        expect(values.filter((v) => JOURNAL_PLACEHOLDERS.includes(v)), 'none of the journal\'s own').toEqual([]);
        await manage.insertPlaceholder(insert, '{$siteTitle}');
        await expect(insert).toBeHidden();
        const asked = [];
        mp.on('dialog', async (d) => {
            asked.push(d.type());
            await d.accept();
        });
        await manage.closeWindow(manage.templateWindow());
        expect(asked, 'nothing asks on closing').toEqual([]);
        await manage.openEmail('Password Reset Confirm');
        expect(await manage.bodyHtml(), 'nothing stored').toBe(resetBody);
        await manage.closeWindow(manage.templateWindow());

        // A default saved unchanged (Rule 10).
        const declined = await manage.openEmail('Submission Declined');
        const [untouched] = await manage.templateRowsRead(declined.window);
        await manage.expectTemplateRows(declined.window, [{name: untouched.name, badges: ['Default'], buttons: ['Edit']}]);
        await manage.openTemplate(declined.window, untouched.name);
        await manage.saveTemplate();
        const savedRow = {name: untouched.name, badges: ['Default'], buttons: ['Edit', 'Reset']};
        await manage.expectTemplateRows(declined.window, [savedRow]);

        // An added template (Rule 12).
        await manage.openAddTemplate(declined.window);
        await manage.nameBox().fill('Short decline');
        await manage.subjectBox().fill('A short decline');
        await manage.typeBody('We cannot take it further.');
        await manage.saveTemplate();
        const addedRow = {name: 'Short decline', badges: [], buttons: ['Edit', 'Remove']};
        await manage.expectTemplateRows(declined.window, [savedRow, addedRow]);

        // "Reset All" left without confirming (Rules 16, 19).
        await manage.reload();
        const resetAll = await manage.openResetAll();
        await expect(resetAll).toContainText(RESET_ALL_SENTENCE);
        expect(await isRedLettering(manage.confirmationButton('Reset All', 'Reset All'))).toBe(true);
        await manage.leaveConfirmation('Reset All', 'cancel');
        for (const way of ['escape', 'beside']) {
            await manage.openResetAll();
            await manage.leaveConfirmation('Reset All', way);
        }
        const stillAdded = await manage.openEmail('Submission Declined');
        await manage.expectTemplateRows(stillAdded.window, [savedRow, addedRow]);

        // "Reset All" confirmed (Rule 19): the page reloads, the installed
        // text is back and the added template is gone.
        await manage.reload();
        await manage.openResetAll();
        await manage.confirmResetAll();
        await manage.openEmail(ACK_EMAIL);
        expect(await manage.bodyHtml()).toBe(installedBody);
        await manage.closeWindow(manage.templateWindow());
        const afterReset = await manage.openEmail('Submission Declined');
        await manage.expectTemplateRows(afterReset.window, [{name: untouched.name, badges: ['Default'], buttons: ['Edit']}]);

        // The signature after "Reset All" (Rule 19): untouched.
        await tab.goto();
        expect(plain(await tab.signatureHtml())).toBe(SIGNATURE);

        // The signature emptied (Rule 2a): "Saved". What becomes of the
        // field is A14, read neither way.
        await tab.clearSignature();
        await tab.save();

        // The Author's third submission, with no signature (Rule 2a;
        // Settings bullet 1): the confirmation ends on its template's own
        // last line, and the second contributor's "(Other Authors)" on
        // "Kind regards," with no name after it.
        const contributors = new ContributorsPanel(ap);
        await submitDraft(ap, tag, drafts[2], {
            onContributors: () =>
                contributors.addContributor({
                    given: 'Cleo',
                    family: 'Coauthor',
                    email: coauthorEmail,
                    country: 'Iceland',
                    role: 'Author',
                }),
        });
        const third = await pkpMail.find({to: author.email, contains: `Draft 3 ${tag}`, timeoutMs: 30_000});
        const thirdFull = await pkpMail.fullMessage(third.ID);
        expect(thirdFull.Subject).toBe(`Thank you for your submission to ${journalName}`);
        const thirdText = (thirdFull.Text || '').trim();
        expect(thirdText.endsWith(`Thank you for considering ${journalName} as a venue for your work.`), 'the confirmation ends on its own last line').toBe(true);
        expect(thirdText, 'not the changed signature').not.toContain(SIGNATURE);
        expect(thirdText, 'no dash line').not.toContain('—');
        expect(thirdText, 'no automated-message line').not.toContain('This is an automated message from');
        const other = await pkpMail.find({to: coauthorEmail, contains: `Draft 3 ${tag}`, timeoutMs: 30_000});
        const otherFull = await pkpMail.fullMessage(other.ID);
        expect(otherFull.Subject).toBe('Submission confirmation');
        const otherText = (otherFull.Text || '').trim();
        expect(otherText).toContain('Dear Cleo Coauthor,');
        expect(otherText.endsWith('Kind regards,'), '"(Other Authors)" ends with "Kind regards," and no name').toBe(true);
        expect(await pkpMail.count({to: author.email}), 'three confirmations in all').toBe(3);

        // Control (Rules 2a, 19): the tab's other choices are untouched.
        await tab.goto({signature: false});
        expect(await tab.checkedValue('submissionAcknowledgement')).toBe('allAuthors');
    });

    test('S5: templates in two languages', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag(5, testInfo);
        const author = person(tag, 'au', 'Ada', 'Author', ['author']);
        const FRENCH_BODY = 'Merci pour votre envoi.';
        const manager = await seedScratchJournal(ojsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            extraUsers: [author],
        });
        const draft = await seedDraft(ojsApi, tag, 1, author);
        const mp = await signedIn(asUser, manager);
        const tab = new WorkflowEmailsSettingsPage(mp, tag);
        const EMAIL = 'Review Request';

        // The language button (Rule 20).
        await tab.goto();
        const manage = await tab.openManageEmails();
        const opened = await manage.openEmail(EMAIL);
        const win = opened.window;
        const [defaultRow] = await manage.templateRowsRead(win);
        const form = await manage.openTemplate(win, defaultRow.name);
        await expect(manage.languageButton('French')).toBeVisible();
        await expect(form.getByText('English', {exact: true})).toBeVisible();
        for (const field of ['name', 'subject', 'body']) {
            await expect(manage.languageCount(field), `the count under "${field}"`).toHaveText('2/2 languages completed');
        }

        // The French twins (Rule 20).
        await expect(manage.nameBox('fr_CA')).toBeHidden();
        await manage.languageButton('French').click();
        await expect(manage.nameBox('fr_CA')).toBeVisible();
        await expect(manage.subjectBox('fr_CA')).toBeVisible();
        await expect(mp.locator(`#${manage.bodyId('fr_CA')}_ifr`)).toBeVisible();
        for (const field of ['name', 'subject', 'body']) {
            await expect(manage.templateField(field, 'fr_CA').locator('label, .pkpFormFieldLabel').first()).toContainText('French');
        }
        await manage.languageButton('French').click();
        await expect(manage.nameBox('fr_CA')).toBeHidden();
        await expect(manage.subjectBox('fr_CA')).toBeHidden();
        await expect(manage.nameBox('en')).toBeVisible();

        // The English subject emptied (Rules 13, 15, 20).
        await manage.subjectBox('en').fill('');
        const refused = await manage.pressTemplateSave();
        expect(refused.status).toBe(400);
        await expect(form).toBeVisible();
        await expect(manage.templateFieldError('subject', 'en')).toHaveText('You must complete this field in English.');
        await expect(manage.templateFooter()).toContainText('Please correct one error.');
        const asked = [];
        mp.on('dialog', async (d) => {
            asked.push(d.type());
            await d.accept();
        });
        await manage.closeWindow(form);
        expect(asked, 'nothing asks on closing').toEqual([]);

        // A template added in French only (Rules 13, 20).
        await manage.openAddTemplate(win);
        await manage.languageButton('French').click();
        await manage.nameBox('fr_CA').fill('Refus court');
        await manage.subjectBox('fr_CA').fill('Un refus court');
        await manage.typeBody('Nous ne pouvons pas poursuivre.', {locale: 'fr_CA'});
        const frenchOnly = await manage.pressTemplateSave();
        expect(frenchOnly.status).toBe(400);
        for (const field of ['name', 'subject', 'body']) {
            await expect(manage.templateFieldError(field, 'en'), `the message under the English "${field}"`).toHaveText(REQUIRED);
        }
        await expect(manage.templateFooter()).toContainText('Please correct 3 errors.');

        // English added, a French field emptied (Rule 20).
        await manage.nameBox('en').fill('Short decline');
        await manage.subjectBox('en').fill('A short decline');
        await manage.typeBody('We cannot take it further.');
        await manage.subjectBox('fr_CA').fill('');
        await manage.saveTemplate();
        expect(await manage.templateRowsRead(win)).toEqual([
            {name: defaultRow.name, badges: ['Default'], buttons: ['Edit']},
            {name: 'Short decline', badges: [], buttons: ['Edit', 'Remove']},
        ]);
        await manage.openTemplate(win, 'Short decline');
        await expect(manage.languageCount('subject')).toHaveText('1/2 languages completed');
        await expect(manage.languageCount('name')).toHaveText('2/2 languages completed');
        await manage.languageButton('French').click();
        await expect(manage.subjectBox('fr_CA')).toBeVisible();
        await expect(manage.subjectBox('fr_CA')).toHaveValue('');
        await expect(manage.nameBox('fr_CA')).toHaveValue('Refus court');

        // The French confirmation reworded (Rules 11, 20): the back arrow
        // on both windows, then the one-template email, its French boxes
        // hidden at first.
        await manage.closeWindow(manage.templateWindow());
        await manage.closeWindow(win);
        const ack = await manage.openEmail(ACK_EMAIL);
        expect(ack.kind).toBe('one');
        await expect(manage.languageButton('French')).toBeVisible();
        await expect(manage.subjectBox('en')).toBeVisible();
        await expect(manage.nameBox('fr_CA')).toBeHidden();
        await expect(manage.subjectBox('fr_CA')).toBeHidden();
        await manage.languageButton('French').click();
        await expect(manage.subjectBox('fr_CA')).toBeVisible();
        await manage.typeBody(FRENCH_BODY, {locale: 'fr_CA'});
        await manage.saveTemplate();

        // The Author's submission, in French (Side effects).
        const ap = await signedIn(asUser, author.username);
        await submitDraftInFrench(ap, tag, draft);
        const sent = await pkpMail.find({to: author.email, contains: FRENCH_BODY, timeoutMs: 30_000});
        const sentFull = await pkpMail.fullMessage(sent.ID);
        expect(sentFull.Subject).toBe(`Accusé de réception de la soumission à Scratch context ${tag}`);
        expect((sentFull.Text || '').trim()).toBe(FRENCH_BODY);

        // "Gérer les courriels" (Rule 6a): French through "Change
        // Language". A row named by a code (A2, "##…##") passes; the rows'
        // visible "Edit" is A12, read neither way.
        await new LanguageMenu(mp).choose('français', 'fr_CA');
        await expect(mp).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA/management/settings/manageEmails`));
        await manage.waitForList();
        await expect(mp.getByRole('heading', {name: 'Gérer les courriels', exact: true, level: 1})).toBeVisible();
        await expect(manage.pageHeading()).toHaveCount(0);
        await expect(manage.rows()).toHaveCount(LIST_COUNT);
        const french = await manage.rowsRead();
        const frenchNames = french.map((r) => r.name);
        expect(frenchNames).toContain('Confirmation de soumission');
        // The English name gone, read beside its French one above.
        expect(frenchNames).not.toContain(ACK_EMAIL);
        for (const row of french) {
            expect(row.description, `"${row.name}" has a description`).toBeTruthy();
            await expect(manage.mailableRow(row.name).getByRole('button'), `the button of "${row.name}"`).toHaveAccessibleName(`Modifier ${row.name}`);
        }

        // The French boxes, on French screens (Rule 20): both languages'
        // boxes from the start, with no press on a language button.
        const inFrench = await manage.openEmail('Confirmation de soumission', {search: false, verb: 'Modifier'});
        expect(inFrench.kind).toBe('one');
        for (const locale of ['en', 'fr_CA']) {
            await expect(manage.nameBox(locale)).toBeVisible();
            await expect(manage.subjectBox(locale)).toBeVisible();
            await expect(mp.locator(`#${manage.bodyId(locale)}_ifr`)).toBeVisible();
        }
        expect(plain(await manage.bodyHtml('fr_CA'))).toBe(FRENCH_BODY);

        // Control: the seeded journal's window has no language button (Rule 20).
        const sp = await signedIn(asUser, 'manager.maya');
        const seeded = new ManageEmailsPage(sp, SEEDED);
        await seeded.goto();
        const seededOpened = await seeded.openEmail(EMAIL);
        await seeded.openTemplate(seededOpened.window, defaultRow.name);
        await expect(seeded.nameBox('en')).toBeVisible();
        await expect(seeded.templateSaveButton()).toBeVisible();
        await expect(seeded.languageButton('French')).toHaveCount(0);
        await expect(seeded.languageCount('subject')).toHaveCount(0);
    });

    test('S6: the further templates of the discussion emails', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(6, testInfo);
        const manager = await seedScratchJournal(ojsApi, tag);
        const mp = await signedIn(asUser, manager);
        const tab = new WorkflowEmailsSettingsPage(mp, tag);
        const PRODUCTION = 'Discussion (Production)';
        /** Each email's further templates (Rule 10), "Discussion (Production)" last. */
        const FURTHER = {
            'Discussion (Submission)': ['Assign Editor'],
            'Discussion (Review)': ['Assign Editor'],
            'Discussion (Copyediting)': ['Request Copyedit'],
            [PRODUCTION]: ['Assign Editor', 'Galleys Complete', 'Ready for Production'],
        };
        const further = (name) => ({name, badges: [], buttons: ['Edit', 'Remove']});

        /** The window lists the default row alone in front, then exactly `names`, in any order. */
        async function expectWindow(manage, win, names) {
            await expect(manage.templateRows(win)).toHaveCount(names.length + 1);
            const [first, ...others] = await manage.templateRowsRead(win);
            expect(first.name).toBeTruthy();
            expect(first).toEqual({name: first.name, badges: ['Default'], buttons: ['Edit']});
            const inOrder = [...others].sort((a, b) => a.name.localeCompare(b.name));
            expect(inOrder).toEqual([...names].sort((a, b) => a.localeCompare(b)).map(further));
        }

        // No row of their own (Rules 7, 21).
        await tab.goto();
        const manage = await tab.openManageEmails();
        await expect(manage.rows()).toHaveCount(LIST_COUNT);
        await manage.search('Request Copyedit');
        await expect(manage.noItems()).toBeVisible();
        await expect(manage.rows()).toHaveCount(0);
        await manage.clearSearchButton().click();
        await expect(manage.rows()).toHaveCount(LIST_COUNT);

        // The installed ones (Rule 10), the last window left open.
        let win;
        for (const [email, names] of Object.entries(FURTHER)) {
            const opened = await manage.openEmail(email, {search: false});
            expect(opened.kind).toBe('several');
            win = opened.window;
            await expectWindow(manage, win, names);
            if (email !== PRODUCTION) {
                await manage.closeWindow(win);
            }
        }

        // One added (Rule 12): last when saved, among the others when the
        // window is opened again, at a place not judged.
        await manage.openAddTemplate(win);
        await manage.nameBox().fill('Author query');
        await manage.subjectBox().fill('A question for the author');
        await manage.typeBody('Please answer the question below.');
        await manage.saveTemplate();
        await expect(manage.templateRows(win)).toHaveCount(5);
        expect((await manage.templateRowsRead(win)).at(-1)).toEqual(further('Author query'));
        await manage.closeWindow(win);
        ({window: win} = await manage.openEmail(PRODUCTION, {search: false}));
        await expectWindow(manage, win, [...FURTHER[PRODUCTION], 'Author query']);

        // One edited (Rule 18): no "Reset" on its row.
        await manage.openTemplate(win, 'Assign Editor');
        const installedSubject = await manage.subjectBox().inputValue();
        expect(installedSubject).toBeTruthy();
        await manage.subjectBox().fill('Please take this submission');
        await manage.saveTemplate();
        await expectWindow(manage, win, [...FURTHER[PRODUCTION], 'Author query']);
        await manage.openTemplate(win, 'Assign Editor');
        await expect(manage.subjectBox()).toHaveValue('Please take this submission');
        await manage.closeWindow(manage.templateWindow());

        // One removed (Rule 17): gone, and still gone after a reload. The
        // name in the confirmation's sentence is A5, not read.
        const removeConfirm = await manage.openRowConfirmation(win, 'Galleys Complete', 'Remove');
        await expect(removeConfirm).toContainText('Are you sure you want to delete the template');
        await manage.confirmRowAction('Remove Template');
        const left = ['Assign Editor', 'Ready for Production', 'Author query'];
        await expectWindow(manage, win, left);
        await manage.reload();
        ({window: win} = await manage.openEmail(PRODUCTION, {search: false}));
        await expectWindow(manage, win, left);

        // "Reset All" (Rule 19): the installed ones all back, with their
        // installed text, and the added one gone.
        await manage.reload();
        await manage.openResetAll();
        await manage.confirmResetAll();
        ({window: win} = await manage.openEmail(PRODUCTION, {search: false}));
        await expectWindow(manage, win, FURTHER[PRODUCTION]);
        await expect(manage.templateRow(win, 'Author query')).toHaveCount(0);
        await manage.openTemplate(win, 'Assign Editor');
        await expect(manage.subjectBox()).toHaveValue(installedSubject);

        // Control (Rule 10): an email that is no discussion email has its
        // default alone.
        await manage.closeWindow(manage.templateWindow());
        await manage.closeWindow(win);
        const declined = await manage.openEmail('Submission Declined', {search: false});
        await expectWindow(manage, declined.window, []);
    });
});
