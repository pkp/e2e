// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U21-submission-wizard.spec.js
 *
 * Submission wizard — the OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (common scenarios 1–11, 16, 17 + the
 * OJS-specific 12–13; 14 and 18 are OMP-only, 15 and 19 OPS-only).
 * Spec: lines/stable-3_5_0/docs/specs/U21-submission-wizard.md
 *
 * Deliberately NOT covered (register IDs; OMP* and OPS* are the press's
 * and the server's; the spec's Coverage section is the record of everything
 * else left out): A1, A2, A3, A4, A6, A7, A9, A10, A12, A14, A15, A17, A18,
 * A19, A21, A23, A24, A25, A26, A27, A28, A29, A31, A32, A33, A34, A36, A37,
 * A38, A39, A40, A41.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (journal-level state runs on scratch journals with throwaway
 * users, configured through the context passthrough keys: `sections[]`
 * with `wordCount` and `policy`, `supportedSubmissionLocales`,
 * `copyrightNotice`, `metadata`, `components`, `submitWithCategories` with
 * `categories[]`, `submissionAcknowledgement` and its two copy keys,
 * `plugins` with `sidebar`, and the users' `affiliation`, `sections`,
 * `categories`, `disabled` and `notifications`). The seed takes no `contributors[]` on
 * this version: a second contributor is added on the Contributors step.
 *
 * Mailpit assertions are scoped by unique throwaway recipients (PRINCIPLES
 * A8) and every silence is bounded by a control message read the same way.
 * Waits are event-based (the Review check on its own `_validateOnly`
 * response, the autosave on its own PUT and the footer's frame-level
 * "Saving" read), with no hard-coded sleeps. Everything runs in the parallel
 * `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    StartSubmissionPage,
    SubmissionWizardPage,
    FIXTURE_PDF_NAME,
} = require('../pages/SubmissionWizardPage.js');
const {WorkflowPage} = require('../pages/ReviewStagePages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {waitForJQueryIdle} = require('../support/legacy.js');
const {closeTab} = require('../../../../shared/playwright/support/tabs.js');

const JOURNAL = 'publicknowledge';
const ABSTRACT_ID = 'titleAbstract-abstract-control-en';
const ABSTRACT = 'An abstract for the wizard scenario.';
const COMMENTS_TITLE = 'Comments for the Editor';
const FIRST_NOTE = 'A first note.';
const COMMENT_FOR_EDITOR = 'Please note the data set is under embargo.';
const LONG_ABSTRACT =
    'This abstract has more words than the section allows, fourteen of them in all.';
const NO_ARTICLE_TEXT = 'You must upload at least one Article Text file.';
const FIELD_REQUIRED = 'This field is required.';
const GIVEN_NAME_MISSING =
    'The given name is missing in French (Canada) for one or more of the contributors.';
const DISCUSSIONS = {heading: 'Pre-Review Discussions'};
const SUBMISSION_STAGE = 'workflow_1';
/** The needs-an-editor email's subject and the managers' Tasks line (Side effects). */
const NEEDS_EDITOR_SUBJECT = 'A new submission needs an editor to be assigned';
const NEEDS_EDITOR_TASK = 'A new article has been submitted to which an editor needs to be assigned.';
const ASSIGNED_SUBJECT = 'You have been assigned as an editor on a submission to';
/** The same submit's texts with the wizard in French (Side effects, note v14). */
const FRENCH = {
    comments: 'Commentaires pour le rédacteur ou la rédactrice',
    complete: 'Soumission complète',
    acknowledgement: 'Accusé de réception de la soumission à',
    needsEditor: /^Un-e rédacteur-trice doit être assigné-e à la nouvelle soumission/,
    assigned: /^Vous avez été assigné\.e en tant que rédacteur\.trice/,
};

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u21${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The throwaway staff a scratch journal can ask for by name. */
const STAFF = {
    manager: ['mg', 'Mona', 'Manager'],
    sectionEditor: ['se', 'Sam', 'Sectioneditor'],
    editor: ['ed', 'Eda', 'Editor'],
    productionEditor: ['pe', 'Petra', 'Production'],
    translator: ['tr', 'Tom', 'Traducer'],
};

/**
 * Seed a scratch journal named by the tag, with a throwaway author (always)
 * and the `staff` asked for (keys of STAFF, one role each); `users` adds
 * whole `users[]` entries. Usernames/emails carry the tag so Mailpit
 * assertions stay recipient-scoped (A8). `settings` are the context spec's
 * top-level passthrough keys (scenarios.md "Configuring a scratch
 * context"); `authorNames` a locale map for the author's given/family name;
 * `authorAffiliation` the author's profile affiliation (typed text).
 */
async function seedScratchJournal(
    ojsApi,
    tag,
    {staff = [], users = [], context = {}, sections, settings = {}, authorNames, authorAffiliation} = {}
) {
    const account = (role) => {
        const [suffix, givenName, familyName] = STAFF[role];
        const username = `${tag}${suffix}`;
        return {username, givenName, familyName, email: `${username}@mail.test`, roles: [role]};
    };
    await ojsApi.createContext({
        tag,
        context,
        users: [
            {
                username: `${tag}au`,
                givenName: authorNames ? authorNames.givenName : 'Ada',
                familyName: authorNames ? authorNames.familyName : 'Author',
                email: `${tag}au@mail.test`,
                roles: ['author'],
                ...(authorAffiliation ? {affiliation: authorAffiliation} : {}),
            },
            ...staff.map(account),
            ...users,
        ],
        ...settings,
        ...(sections ? {sections} : {}),
    });
    const journal = {
        path: tag,
        name: `Scratch context ${tag}`,
        author: `${tag}au`,
        authorEmail: `${tag}au@mail.test`,
    };
    for (const [role, [suffix]] of Object.entries(STAFF)) {
        journal[role] = `${tag}${suffix}`;
        journal[`${role}Email`] = `${tag}${suffix}@mail.test`;
    }
    return journal;
}

/** Seed a wizard-resumable draft (title and abstract filled, no file unless `files` says so). */
async function seedDraft(ojsApi, tag, contextPath, submitter, extra = {}) {
    return await ojsApi.createSubmission({
        tag,
        context: contextPath,
        submitter,
        title: `Submission ${tag}`,
        submitted: false,
        ...extra,
    });
}

/** The required component's file, seeded where the upload is not what a test is about. */
const WITH_FILE = {files: [{file: FIXTURE_PDF_NAME}]};

/** Fill the start form's title and tick its two boxes (and a section, when one is offered). */
async function fillStartForm(start, title, section = null) {
    await expect(start.heading()).toBeVisible({timeout: 30_000});
    await start.fillTitle(title);
    if (section) {
        await start.sectionRadio(section).check();
    }
    await start.checklistBox().check();
    await start.privacyBox().check();
}

/** Begin a draft through the start form; returns the wizard, open on "Details", and the draft's id. */
async function beginDraft(page, contextPath, title, section = null) {
    const start = new StartSubmissionPage(page, contextPath);
    await start.goto();
    await fillStartForm(start, title, section);
    await start.begin();
    const wizard = new SubmissionWizardPage(page, contextPath);
    await wizard.expectLoaded();
    await wizard.expectStep('Details');
    return {wizard, submissionId: Number(new URL(page.url()).searchParams.get('id'))};
}

/**
 * Press "Continue" from "Details" to a checked Review. `upload` puts the
 * required Article Text file on "Upload Files"; the callbacks run on their
 * step before "Continue".
 */
async function walkToReview(wizard, submissionId, {upload = false, onContributors, onForTheEditors} = {}) {
    await wizard.expectStep('Details');
    await wizard.continueTo('Upload Files');
    if (upload) {
        await wizard.uploadFile();
    }
    await wizard.continueTo('Contributors');
    if (onContributors) {
        await onContributors();
    }
    await wizard.continueTo('For the Editors');
    if (onForTheEditors) {
        await onForTheEditors();
    }
    await wizard.continueToReview(submissionId);
}

/** Go back to "Review" from the rail and wait out the check it runs. */
async function returnToReview(wizard, submissionId) {
    const checked = wizard.armValidation(submissionId);
    await wizard.gotoStep('Review');
    await checked;
    await expect(wizard.checkingOverlay()).toHaveCount(0);
}

/**
 * Add a contributor with the given email on the Contributors step (names in
 * the form's first, primary-locale boxes only).
 */
async function addContributor(page, email, {givenName = 'Cora', familyName = 'Coauthor'} = {}) {
    await page.getByRole('button', {name: 'Add Contributor', exact: true}).click();
    // The side-modal wrapper reports visibility:hidden — anchor on inner
    // content (patterns.md locator pitfall 5).
    const modal = page.locator('[data-cy="active-modal"]').filter({hasText: 'Add Contributor'});
    await expect(modal.getByLabel(/Given Name/).first()).toBeVisible({timeout: 30_000});
    await modal.getByLabel(/Given Name/).first().fill(givenName);
    await modal.getByLabel(/Family Name/).first().fill(familyName);
    await modal.getByLabel('Email').fill(email);
    await modal.getByLabel('Country').selectOption({label: 'Canada'});
    await modal.getByRole('radio', {name: 'Author', exact: true}).check();
    await modal.getByRole('button', {name: 'Save', exact: true}).click();
    await expect(modal).toHaveCount(0, {timeout: 30_000});
    await expect(
        page.locator('.listPanel--contributor .listPanel__item').filter({hasText: `${givenName} ${familyName}`})
    ).toBeVisible({timeout: 30_000});
}

/**
 * Open My Submissions from the backend sidebar (its "Active submissions"
 * view under "My Submissions as Author") and press the draft row's
 * "Complete submission": the wizard opens at the draft's address (Rule
 * 6), on the step "Save for Later" recorded (Rule 6a).
 */
async function reopenFromMySubmissions(mySubmissions, wizard, rowText, submissionId) {
    await expect(mySubmissions.menuGroupLink()).toBeVisible({timeout: 30_000});
    await mySubmissions.openView('Active submissions');
    const row = mySubmissions.row(rowText);
    await expect(row).toBeVisible({timeout: 30_000});
    await mySubmissions.completeSubmissionButton(row).click();
    await wizard.expectLoaded();
    expect(new URL(wizard.page.url()).searchParams.get('id')).toBe(String(submissionId));
}

/**
 * Tick/untick a checkbox on a Vue settings form and save it, bounded by the
 * context API's save response.
 */
async function saveContextSettingsCheckbox(page, checkboxName, checked) {
    const box = page.getByRole('checkbox', {name: checkboxName});
    await expect(box).toBeVisible({timeout: 30_000});
    if (checked) {
        await box.check();
    } else {
        await box.uncheck();
    }
    const form = page.locator('form').filter({has: page.getByRole('checkbox', {name: checkboxName})});
    const saved = page.waitForResponse(
        (r) => r.url().includes('/api/v1/contexts/') && r.request().method() === 'POST'
    );
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const response = await saved;
    expect(response.ok()).toBeTruthy();
}

/**
 * Open a legacy settings grid row's Edit form (sections grid, roles grid):
 * expand the row's extras, follow the named action link.
 */
async function openGridRowEdit(page, rowText, editLinkName) {
    const row = page.locator('tr.gridRow').filter({hasText: rowText}).first();
    await expect(row).toBeVisible({timeout: 30_000});
    await row.locator('a.show_extras').click();
    await page.getByRole('link', {name: editLinkName, exact: true}).click();
    await waitForJQueryIdle(page);
}

/**
 * On the Sections grid already open, set one flag of a section's edit form
 * (`editorRestricted` or `isInactive`) and save; the form closes once it
 * took the change.
 */
async function setSectionFlag(managerPage, sectionTitle, flagName, checked) {
    await openGridRowEdit(managerPage, sectionTitle, 'Edit');
    const form = managerPage.locator('form#sectionForm');
    await expect(form).toBeVisible({timeout: 30_000});
    const box = form.locator(`input[name="${flagName}"]`);
    if (checked) {
        await box.check();
    } else {
        await box.uncheck();
    }
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    await expect(form).toHaveCount(0, {timeout: 30_000});
    await waitForJQueryIdle(managerPage);
}

/** Open the Sections grid of a journal's settings as the manager. */
async function openSectionsGrid(managerPage, contextPath) {
    await managerPage.goto(`/index.php/${contextPath}/management/settings/context`);
    await managerPage.locator('#sections-button').click();
    await waitForJQueryIdle(managerPage);
}

/** Open the workflow's "Activity Log & Notes" window and wait for its grid. */
async function openActivityLog(page) {
    await page.getByRole('button', {name: 'Activity Log', exact: true}).click();
    const dialog = page.getByRole('dialog').filter({hasText: 'Activity Log & Notes'});
    await expect(dialog.getByText('Event', {exact: true})).toBeVisible({timeout: 30_000});
    return dialog;
}

/** Every address of one of a message's headers ("To", "Cc", "Bcc"), sorted. */
function addresses(message, header) {
    return (message[header] || []).map((a) => a.Address).sort();
}

test.describe('submission wizard', () => {
    test('S1: start a submission', {tag: '@smoke'}, async ({asUser, ojsApi, browser, baseURL}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s1', testInfo);
        const page = await (await asUser('author.alex')).newPage();
        const mySubmissions = new MySubmissionsPage(page, JOURNAL);
        const start = new StartSubmissionPage(page, JOURNAL);
        const wizard = new SubmissionWizardPage(page, JOURNAL);
        const openStartFromSidebar = async () => {
            await mySubmissions.startNewSubmissionLink().click();
            await page.waitForURL(
                (url) => url.pathname.endsWith('/submission') && !url.searchParams.has('id'),
                {waitUntil: 'commit', timeout: 30_000}
            );
            await expect(start.heading()).toBeVisible({timeout: 30_000});
        };

        // The start screen: the sidebar's "Start A New Submission" (Rule 1)
        // shows the start form (Rule 4). The title carries a token of the
        // tag, so My Submissions can be searched for it below (patterns.md
        // parallel lesson 3).
        const startToken = `${tag}w`;
        await page.goto(`/index.php/${JOURNAL}/dashboard/mySubmissions`);
        await openStartFromSidebar();
        await fillStartForm(start, `Wizard start ${startToken}`, 'Articles');

        // Leaving with a title typed (Rule 4): My Submissions, opened from
        // the sidebar before "Begin Submission", opens with nothing asked on
        // the way out. Any browser question on leaving (a beforeunload) is
        // caught here and accepted, so it is counted instead of blocking;
        // the arrival on the list is the positive control that the way out
        // ran its course.
        const leaveQuestions = [];
        const onDialog = async (dialog) => {
            leaveQuestions.push(`${dialog.type()}: ${dialog.message()}`);
            await dialog.accept();
        };
        page.on('dialog', onDialog);
        await mySubmissions.openView('Active submissions');
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/);
        expect(leaveQuestions).toEqual([]);
        page.off('dialog', onDialog);

        // "Begin Submission": the form filled the same way again; the wizard
        // opens on "Details", with the new submission's number shown above
        // the heading (Rule 5).
        await openStartFromSidebar();
        await fillStartForm(start, `Wizard start ${startToken}`, 'Articles');
        await start.begin();
        await wizard.expectLoaded();
        await wizard.expectStep('Details');
        const submissionId = new URL(page.url()).searchParams.get('id');
        expect(Number(submissionId)).toBeGreaterThan(0);
        await expect(wizard.submissionDetailsLine()).toContainText(String(submissionId));

        // Signed in afresh in another tab (Rule 5a): the start form, reached
        // through My Submissions (the wizard's own sidebar entry is register
        // A29, not asserted), filled with a token of its own in the title; a
        // second tab of the same browser signs out and back in ("Keep me
        // logged in" unticked, so the shared account gets no remember
        // token), which renews the session and its form token. Back on the
        // first tab, "Begin Submission" is refused: the form's POST answers
        // 403, no wizard opens, the notice shows and the form stays as
        // filled.
        const elsewhereToken = `${tag}e`;
        await mySubmissions.openView('Active submissions');
        await openStartFromSidebar();
        await fillStartForm(start, `Signed in elsewhere ${elsewhereToken}`, 'Articles');
        const otherTab = await page.context().newPage();
        await otherTab.goto(`/index.php/${JOURNAL}/login/signOut`);
        const otherLogin = new LoginPage(otherTab);
        await otherLogin.gotoContext(JOURNAL);
        await otherLogin.signInRemembered('author.alex', getPassword('author.alex'), false);
        await closeTab(otherTab);
        const refused = await start.beginRefused();
        expect(refused.status()).toBe(403);
        await expect(
            start.pageNotice(
                'The form could not be submitted. You may have been logged out. Please reload the page and try again.'
            )
        ).toBeVisible();
        expect(new URL(page.url()).searchParams.get('id')).toBeNull();
        await expect(start.heading()).toBeVisible();
        await expect(start.titleEditorBody()).toContainText(`Signed in elsewhere ${elsewhereToken}`);
        await expect(start.sectionRadio('Articles')).toBeChecked();
        await expect(start.checklistBox()).toBeChecked();
        await expect(start.privacyBox()).toBeChecked();

        // A reload empties the form (the heading and the initialized Title
        // editor are the controls that it is the form, read settled).
        await page.reload();
        await expect(start.heading()).toBeVisible({timeout: 30_000});
        await start.titleReady();
        await expect(start.titleEditorBody()).toHaveText('');
        await expect(start.sectionRadio('Articles')).not.toBeChecked();
        await expect(start.checklistBox()).not.toBeChecked();
        await expect(start.privacyBox()).not.toBeChecked();

        // My Submissions lists no draft titled Signed in elsewhere: its
        // search for the title's token answers with no row, where the same
        // search for the draft begun above finds its row (the control).
        await mySubmissions.openView('Active submissions');
        await mySubmissions.findRowByTag(startToken);
        await mySubmissions.expectNoRowFor(elsewhereToken);

        // A required field left empty (Rule 5a): "Begin Submission" on the
        // empty form names the empty title under "Title", and the start form
        // stays.
        await openStartFromSidebar();
        await start.titleReady();
        await expect(start.fieldErrors()).toHaveCount(0);
        await start.beginButton().click();
        await expect(start.titleField().getByText(FIELD_REQUIRED, {exact: true})).toBeVisible();
        await expect(start.heading()).toBeVisible();
        await expect(start.beginButton()).toBeVisible();
        expect(new URL(page.url()).searchParams.get('id')).toBeNull();

        // No affiliation: a throwaway Author whose profile carries none (the
        // seeder creates it so) starts a draft the same way, and the
        // Contributors step already lists them as primary contact (Rule 5).
        // The journal also has the "Make a Submission" block enabled and
        // placed in its sidebar, for the reader-site bullet.
        const journal = await seedScratchJournal(ojsApi, tag, {
            settings: {
                plugins: {makesubmissionblockplugin: {enabled: true}},
                sidebar: ['makesubmissionblockplugin'],
            },
        });
        const bare = await (await asUser(journal.author)).newPage();
        const {wizard: bareWizard} = await beginDraft(bare, journal.path, `Submission ${tag}`);
        await bareWizard.continueTo('Upload Files');
        await bareWizard.continueTo('Contributors');
        await expect(bareWizard.contributorItem('Ada Author')).toBeVisible({timeout: 30_000});
        await expect(bareWizard.primaryContactBadge('Ada Author')).toBeVisible();

        // The reader site's block (Rule 1): a signed-out visitor presses its
        // link and lands on the journal's submissions information page.
        const visitorContext = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
        const visitor = await visitorContext.newPage();
        await visitor.goto(`/index.php/${journal.path}`);
        const block = visitor.locator('.block_make_submission');
        await expect(block).toBeVisible({timeout: 30_000});
        await block.getByRole('link', {name: 'Make a Submission'}).click();
        await expect(visitor).toHaveURL(new RegExp(`/${journal.path}/about/submissions$`), {timeout: 30_000});
        await expect(visitor.getByRole('heading', {name: 'Submissions', level: 1})).toBeVisible();
        await visitorContext.close();

        // Control: on the seeded journal, as installed, the Journal
        // Manager's Settings › Website › Plugins lists the block plugin,
        // switched off.
        const managerPage = await (await asUser('manager.maya')).newPage();
        await managerPage.goto(`/index.php/${JOURNAL}/management/settings/website`);
        await managerPage.locator('#plugins-button').click();
        const pluginRow = managerPage.locator('tr.gridRow[id$="-row-makesubmissionblockplugin"]');
        await expect(pluginRow).toBeVisible({timeout: 30_000});
        await expect(pluginRow).toContainText('"Make a Submission" Block');
        await expect(pluginRow.locator('input[type="checkbox"]')).not.toBeChecked();
    });

    test('S2: fill every step and submit', {tag: '@smoke'}, async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const journal = await seedScratchJournal(ojsApi, tag, {staff: ['manager']});
        const {submissionId} = await seedDraft(ojsApi, `${tag}a`, journal.path, journal.author);
        const second = await seedDraft(ojsApi, `${tag}b`, journal.path, journal.author);
        const title = `Submission ${tag}a`;

        const page = await (await asUser(journal.author)).newPage();
        const wizard = new SubmissionWizardPage(page, journal.path);
        await wizard.goto(submissionId);

        // Details: the title arrives pre-filled; the abstract is typed.
        await wizard.expectStep('Details');
        await expect(wizard.titleEditorBody()).toHaveText(title);
        await wizard.fillRichText(ABSTRACT_ID, ABSTRACT);
        await wizard.continueTo('Upload Files');

        // Upload Files: one file.
        await wizard.uploadFile();
        await wizard.continueTo('Contributors');

        // "Back" and the step rail (Rule 8): from Contributors, "Back" shows
        // Upload Files again, the tab title names the step and the address's
        // "#…" part follows it; a second "Back" shows Details, which offers
        // no "Back" of its own (bounded by its "Continue").
        await expect(page).toHaveURL(/#contributors$/);
        await wizard.backTo('Upload Files');
        await expect(page).toHaveTitle(/^Make a Submission: Upload Files/);
        await expect(page).toHaveURL(/#files$/);
        await wizard.backTo('Details');
        await expect(page).toHaveTitle(/^Make a Submission: Details/);
        await expect(page).toHaveURL(/#details$/);
        await expect(wizard.continueButton()).toBeVisible();
        await expect(wizard.backButton()).toHaveCount(0);
        // In the rail, Upload Files (reached) is a button that reopens the
        // step; Review (not reached) is a plain entry with nothing to click.
        await expect(wizard.railButton('Upload Files')).toBeVisible();
        await expect(wizard.railUnreached('Review')).toBeVisible();
        await expect(wizard.railButton('Review')).toHaveCount(0);
        await wizard.gotoStep('Upload Files');
        await expect(page).toHaveURL(/#files$/);
        await wizard.continueTo('Contributors');

        // Contributors already lists the author.
        await expect(wizard.contributorItem('Ada Author')).toBeVisible();
        await wizard.continueTo('For the Editors');

        // Review: the check clears with no problems banner (bounded by the
        // validation response and the rendered panels); with no copyright
        // notice there is no Confirmation section (scenario 16's control).
        await wizard.continueToReview(submissionId);
        await expect(wizard.checkingOverlay()).toHaveCount(0);
        await expect(wizard.reviewPanel('Files')).toContainText(FIXTURE_PDF_NAME);
        await expect(wizard.reviewPanel('Details')).toContainText(ABSTRACT);
        await expect(wizard.reviewPanel('For the Editors')).toBeVisible();
        await expect(wizard.errorBanner()).toHaveCount(0);
        await expect(wizard.confirmationHeading()).toHaveCount(0);
        await expect(wizard.copyrightBox()).toHaveCount(0);
        await expect(wizard.submitButton()).toBeEnabled();

        // The dialog's question (Rule 14), confirmed → "Submission complete"
        // with its three links (Rule 15).
        const dialog = await wizard.pressSubmit();
        await expect(dialog).toContainText(
            `The submission, ${title}, will be submitted to ${journal.name} for editorial review. ` +
                'Are you sure you want to complete this submission?'
        );
        await dialog.getByRole('button', {name: 'Submit', exact: true}).click();
        await expect(wizard.completeHeading()).toBeVisible({timeout: 45_000});
        await expect(page.getByRole('link', {name: 'Review this submission'})).toBeVisible();
        await expect(page.getByRole('link', {name: 'Create a new submission'})).toBeVisible();
        await expect(page.getByRole('link', {name: 'Return to your dashboard'})).toBeVisible();

        // Mailbox: the acknowledgement email arrives.
        const ack = await pkpMail.find({to: journal.authorEmail, contains: title});
        expect(ack.Subject).toContain('Thank you for your submission to');

        // "Review this submission" opens the submission's workflow.
        await page.getByRole('link', {name: 'Review this submission'}).click();
        await expect(page.getByRole('heading', {name: /^Workflow:/})).toBeVisible({timeout: 30_000});

        // The activity log, read by the Journal Manager.
        const managerPage = await (await asUser(journal.manager)).newPage();
        const workflow = new WorkflowPage(managerPage, journal.path);
        await workflow.gotoEditorial(submissionId);
        const log = await openActivityLog(managerPage);
        await expect(log.getByText('Article submitted', {exact: true})).toBeVisible();

        // The wizard address after submitting answers with "Submission
        // complete" and no "Cancel" control (Rule 15); the control is the
        // second draft, not yet submitted, whose address answers with the
        // wizard itself and "Cancel" in its footer.
        await page.goto(wizard.wizardUrl(submissionId));
        await expect(wizard.completeHeading()).toBeVisible({timeout: 30_000});
        await expect(page.getByRole('link', {name: 'Review this submission'})).toBeVisible();
        await expect(wizard.cancelButton()).toHaveCount(0);
        await wizard.goto(second.submissionId);
        await expect(wizard.cancelButton()).toBeVisible();

        // "Back" saves (Rule 9): on the second draft, whose section has no
        // editor, a comment typed on For the Editors and "Back" straight
        // after: the footer flashes "Saving" (read frame by frame, armed
        // before the press) and reads "Last saved…" again. Reopened from My
        // Submissions, the box holds the text.
        const mySubmissions = new MySubmissionsPage(page, journal.path);
        const toForTheEditors = async () => {
            await wizard.expectStep('Details');
            await wizard.continueTo('Upload Files');
            await wizard.continueTo('Contributors');
            await wizard.continueTo('For the Editors');
        };
        await toForTheEditors();
        await wizard.fillCommentsForEditor(FIRST_NOTE);
        const backFlash = wizard.waitForSavingFlash();
        await wizard.backTo('Contributors');
        await backFlash;
        await expect(wizard.lastSavedStatus()).toContainText(/Last saved .*ago/, {timeout: 30_000});
        await reopenFromMySubmissions(mySubmissions, wizard, `${tag}b`, second.submissionId);
        await toForTheEditors();
        await expect(wizard.commentsForEditorBody()).toHaveText(FIRST_NOTE, {timeout: 30_000});

        // The browser's Back button saves the same way, one step back.
        await wizard.fillCommentsForEditor(COMMENT_FOR_EDITOR);
        const browserBackFlash = wizard.waitForSavingFlash();
        await page.goBack();
        await wizard.expectStep('Contributors');
        await browserBackFlash;
        await expect(wizard.lastSavedStatus()).toContainText(/Last saved .*ago/, {timeout: 30_000});
        await reopenFromMySubmissions(mySubmissions, wizard, `${tag}b`, second.submissionId);

        // The comments box: the box holds the new text; the draft is
        // submitted, its workflow shows the comment as a discussion titled
        // as the box is, whose only participant is the author, and a copy
        // arrives in the author's mailbox under the same title (Side
        // effects).
        await walkToReview(wizard, second.submissionId, {
            upload: true,
            onForTheEditors: () =>
                expect(wizard.commentsForEditorBody()).toHaveText(COMMENT_FOR_EDITOR, {timeout: 30_000}),
        });
        await expect(wizard.errorBanner()).toHaveCount(0);
        await wizard.submitAndConfirm();
        const discussions = new DiscussionList(page, journal.path, DISCUSSIONS);
        await discussions.gotoAuthor(second.submissionId, SUBMISSION_STAGE);
        await discussions.expectNames([COMMENTS_TITLE]);
        const discussion = await discussions.openDiscussion(COMMENTS_TITLE);
        await discussion.expectParticipants([['Ada Author', journal.author]]);
        await expect(discussion.messageRow(COMMENT_FOR_EDITOR)).toHaveCount(1);
        const copy = await pkpMail.find({to: journal.authorEmail, contains: COMMENT_FOR_EDITOR});
        expect(copy.Subject).toContain(COMMENTS_TITLE);
    });

    test('S3: save for later and resume', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const journal = await seedScratchJournal(ojsApi, tag);
        const {submissionId} = await seedDraft(ojsApi, `${tag}a`, journal.path, journal.author);
        const control = await seedDraft(ojsApi, `${tag}b`, journal.path, journal.author);
        const newTitle = `Autosave check ${tag}`;

        const page = await (await asUser(journal.author)).newPage();
        const wizard = new SubmissionWizardPage(page, journal.path);
        // The wizard's autosave clock is the page's own: its timer saves
        // when a minute has passed since the last save. Install the browser
        // clock before the wizard loads so the minute can be handed to the
        // page instead of waited out (A5: no sleeps).
        await page.clock.install();
        await wizard.goto(submissionId);
        await wizard.expectStep('Details');

        // Autosave (Rule 9): type in Title and stop; with no further action
        // the wizard saves on its own clock, the footer flashing "Saving"
        // (read frame by frame) and then ticking "Last saved … ago" again
        // from the real save. Both waits are armed before typing stops. The
        // footer's reading before any save is register 🐞 A4, not asserted.
        const savingFlash = wizard.waitForSavingFlash();
        const autosaved = wizard.armAutosave(submissionId);
        await wizard.fillTitle(newTitle);
        // Typing has stopped; jump the page's clock past the wizard's
        // one-minute mark so its own timer fires the save now.
        await wizard.passAutosaveClock();
        const response = await autosaved;
        expect(response.ok()).toBeTruthy();
        await savingFlash;
        await expect(wizard.lastSavedStatus()).toContainText(/Last saved .*second.*ago/, {timeout: 30_000});
        // The line above the step rail names the draft by the saved title.
        await expect(wizard.submissionDetailsLine()).toContainText(newTitle);
        await expect(wizard.submissionDetailsLine()).not.toContainText(`Submission ${tag}`);

        // A change typed between saves (Rule 9): the minute is counted from
        // the last save, not from the end of typing. The page's clock moves
        // on 40 seconds from the save; the footer reads "Last saved 40
        // seconds ago" (the clock runs on by itself, so 40 to 49), and the
        // abstract is typed then. Moving the clock on another 21 seconds
        // brings the save, carrying the abstract, about 20 seconds after
        // the typing by the page's own clock; a minute counted from the
        // typing would hold it back another 40 seconds.
        await page.clock.fastForward(40_000);
        await expect(wizard.lastSavedStatus()).toContainText(/Last saved 4\d seconds ago/, {timeout: 30_000});
        const betweenFlash = wizard.waitForSavingFlash();
        const betweenSaved = wizard.armAutosave(submissionId);
        await wizard.fillRichText(ABSTRACT_ID, 'Typed between saves.');
        const typedAt = await page.evaluate(() => Date.now());
        await page.clock.fastForward(21_000);
        await page.clock.fastForward(1_000);
        const betweenResponse = await betweenSaved;
        const savedAt = await page.evaluate(() => Date.now());
        expect(betweenResponse.ok()).toBeTruthy();
        expect(betweenResponse.request().postData() || '').toContain('Typed+between+saves.');
        await betweenFlash;
        expect(savedAt - typedAt).toBeLessThan(45_000);
        await expect(wizard.lastSavedStatus()).toContainText(/Last saved .*second.*ago/, {timeout: 30_000});

        // Then the step is left untouched: the footer passes "Last saved 1
        // minute ago" again without flashing "Saving", a step with no
        // change sending nothing. The flash is watched inside the page from
        // here on and the step saves are counted in the browser's traffic,
        // both read once the footer has passed the minute and the page's
        // half-second save timer has had its turns (the clock moved on past
        // them), before anything else is pressed: "Save for Later" sends
        // the focused editor's state as a save of its own.
        let untouchedSaves = 0;
        page.on('request', (request) => {
            if (
                request.url().includes(`/submissions/${submissionId}/publications/`) &&
                request.method() === 'POST'
            ) {
                untouchedSaves++;
            }
        });
        await page.evaluate(() => {
            const footer = document.querySelector('.submissionWizard__footer');
            window.u21SawSaving = false;
            new MutationObserver(() => {
                const status = document.querySelector('.submissionWizard__lastSaved');
                if (status && status.textContent.includes('Saving')) {
                    window.u21SawSaving = true;
                }
            }).observe(footer, {subtree: true, childList: true, characterData: true});
        });
        await page.clock.fastForward(61_000);
        await page.clock.fastForward(1_000);
        await expect(wizard.lastSavedStatus()).toContainText('Last saved 1 minute ago', {timeout: 30_000});
        await page.clock.fastForward(1_000);
        await page.clock.fastForward(1_000);
        await expect(wizard.lastSavedStatus()).toContainText('Last saved 1 minute ago');
        expect(await page.evaluate(() => window.u21SawSaving)).toBe(false);
        expect(untouchedSaves).toBe(0);

        // Save for Later → the Saved for Later screen: a link labeled with
        // the author's family name and the title, and the emailed-copy note
        // (Rule 10).
        await wizard.saveForLater();
        await expect(wizard.resumeLink(`Author — ${newTitle}`)).toBeVisible();
        await expect(
            page.getByText(`We have emailed a copy of this link to you at ${journal.authorEmail}.`)
        ).toBeVisible();

        // Mailbox: the email with that link arrives.
        const message = await pkpMail.find({to: journal.authorEmail, contains: newTitle});
        const full = await pkpMail.fullMessage(message.ID);
        const link = pkpMail.extractLink(full.HTML, new RegExp(tag));
        expect(link).toBeTruthy();

        // Signed out, the emailed link shows the Login page.
        await page.goto(`/index.php/${journal.path}/login/signOut`);
        await page.goto(link);
        const login = new LoginPage(page);
        await expect(login.usernameInput).toBeVisible({timeout: 30_000});
        await expect(page.locator('.pkpSteps')).toHaveCount(0);

        // Resume: sign in and follow the link: the wizard reopens on
        // Details, the furthest step reached, with the typed title.
        await login.signIn(journal.author, getPassword(journal.author));
        await page.goto(link);
        await wizard.expectLoaded();
        await wizard.expectStep('Details');
        await expect(wizard.titleEditorBody()).toContainText(newTitle);

        // Saved from an earlier step (Rule 6a): a second, fresh draft walked
        // by "Continue" to Review, the rail back to Details, "Save for Later"
        // there. My Submissions, opened from the sidebar, reopens it through
        // "Complete submission" on Review, the furthest step reached, not on
        // Details. In that visit the rail back to Upload Files and "Save for
        // Later" again: it still reopens on Review. The draft is reopened
        // only through "Complete submission" (the bare wizard address, Rule
        // 6), never by a reload or a typed "#…" address, which open Details
        // (register 🐞 A24, not asserted).
        const earlier = await seedDraft(ojsApi, `${tag}c`, journal.path, journal.author);
        const mySubmissions = new MySubmissionsPage(page, journal.path);
        await wizard.goto(earlier.submissionId);
        await walkToReview(wizard, earlier.submissionId);
        await wizard.gotoStep('Details');
        await wizard.saveForLater();
        await reopenFromMySubmissions(mySubmissions, wizard, `${tag}c`, earlier.submissionId);
        await wizard.expectStep('Review');
        await wizard.gotoStep('Upload Files');
        await wizard.saveForLater();
        await reopenFromMySubmissions(mySubmissions, wizard, `${tag}c`, earlier.submissionId);
        await wizard.expectStep('Review');

        // Control: a third draft moved to Upload Files by "Continue" and
        // never saved for later reopens from My Submissions at Details
        // (Rule 6a).
        await wizard.goto(control.submissionId);
        await wizard.continueTo('Upload Files');
        await reopenFromMySubmissions(mySubmissions, wizard, `${tag}b`, control.submissionId);
        await wizard.expectStep('Details');
    });

    test('S4: cancel a draft', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        // A scratch journal so the author's and the manager's mailboxes are
        // throwaway addresses of their own (A8).
        const journal = await seedScratchJournal(ojsApi, tag, {staff: ['manager', 'sectionEditor']});
        const own = await seedDraft(ojsApi, `${tag}a`, journal.path, journal.author);
        const other = await seedDraft(ojsApi, `${tag}b`, journal.path, journal.author);
        const assigned = await seedDraft(ojsApi, `${tag}c`, journal.path, journal.author, {
            participants: [{username: journal.sectionEditor, role: 'sectionEditor'}],
        });

        // Control: the assigned Section Editor opens the draft's wizard but
        // is offered no "Cancel" (bounded by the footer's other buttons).
        const sePage = await (await asUser(journal.sectionEditor)).newPage();
        const seWizard = new SubmissionWizardPage(sePage, journal.path);
        await seWizard.goto(assigned.submissionId);
        await expect(seWizard.saveForLaterButton()).toBeVisible();
        await expect(seWizard.continueButton()).toBeVisible();
        await expect(seWizard.cancelButton()).toHaveCount(0);

        // The author's own draft is on My Submissions (positive control for
        // its disappearance below).
        const page = await (await asUser(journal.author)).newPage();
        const mySubmissions = new MySubmissionsPage(page, journal.path);
        await mySubmissions.goto();
        await mySubmissions.findRowByTag(`${tag}a`);

        // Cancel through the footer control and its warning dialog (Rule 16).
        const wizard = new SubmissionWizardPage(page, journal.path);
        await wizard.goto(own.submissionId);
        await wizard.cancelButton().click();
        await expect(wizard.cancelDialog()).toBeVisible({timeout: 30_000});
        await expect(wizard.cancelDialog()).toContainText('Cancel submission');
        await expect(wizard.cancelDialog()).toContainText(
            'Are you sure you wish to cancel this submission? This will delete the submission and all associated data. This action cannot be undone.'
        );
        await wizard.cancelDialog().getByRole('button', {name: 'OK', exact: true}).click();
        await expect(page.getByRole('heading', {name: 'Submission cancelled'})).toBeVisible({timeout: 45_000});
        await expect(page.getByRole('link', {name: 'Create a new submission'})).toBeVisible();
        await expect(page.getByRole('link', {name: 'Return to your dashboard'})).toBeVisible();

        // The draft is gone from My Submissions (its neighbour, found the
        // same way, is the control).
        await mySubmissions.goto();
        await mySubmissions.findRowByTag(`${tag}b`);
        await mySubmissions.expectNoRowFor(`${tag}a`);

        // The Journal Manager on another author's draft: its wizard offers
        // "Cancel"; confirming lands on "Submission cancelled".
        const managerPage = await (await asUser(journal.manager)).newPage();
        const managerWizard = new SubmissionWizardPage(managerPage, journal.path);
        await managerWizard.goto(other.submissionId);
        // The address noted before cancelling, and the journal's design
        // around the wizard (the control for the bare page below).
        const deletedAddress = managerPage.url();
        await expect(managerWizard.appBanner()).toBeVisible();
        await expect(managerWizard.cancelButton()).toBeVisible();
        await managerWizard.cancelAndConfirm();

        // The deleted draft's address answers only a bare page-not-found,
        // without the journal's design (Rule 16).
        await managerPage.goto(deletedAddress);
        await expect(managerWizard.notFoundHeading()).toBeVisible({timeout: 30_000});
        await expect(managerWizard.appBanner()).toHaveCount(0);
        await expect(managerPage.getByRole('link')).toHaveCount(0);
        await expect(managerPage.locator('.pkpSteps')).toHaveCount(0);

        // Mailboxes: no email arrives for either cancel. The bound is the
        // manager's own "Save for Later" on the surviving draft, whose
        // resume-link mail goes to the presser (Rule 10) and is sent after
        // both cancels; once it is in, each mailbox is counted.
        await managerWizard.goto(assigned.submissionId);
        await managerWizard.saveForLater();
        await pkpMail.find({to: journal.managerEmail, contains: `${tag}c`});
        expect(await pkpMail.count({to: journal.managerEmail})).toBe(1);
        expect(await pkpMail.count({to: journal.authorEmail})).toBe(0);
    });

    test('S5: change settings midway', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s5', testInfo);
        // A journal with two open sections and two submission languages; its
        // Author's profile carries a typed affiliation. The draft is seeded
        // with the Author as submitter in the Author role: the scenario
        // builder makes the submitter's contributor entry the way the start
        // form does (`newAuthorFromUser`), the profile's affiliation copied
        // as typed text (read on the Contributors step below).
        const journal = await seedScratchJournal(ojsApi, tag, {
            context: {
                supportedLocales: ['en', 'fr_CA'],
                supportedSubmissionLocales: ['en', 'fr_CA'],
            },
            sections: [
                {abbrev: 'ALP', title: 'Alpha'},
                {abbrev: 'BET', title: 'Beta'},
            ],
            authorAffiliation: `Typed University ${tag}`,
        });
        const {submissionId} = await seedDraft(ojsApi, tag, journal.path, journal.author, {
            section: 'ALP',
            locale: 'en',
        });

        const page = await (await asUser(journal.author)).newPage();
        const wizard = new SubmissionWizardPage(page, journal.path);
        await wizard.goto(submissionId);

        // The header names what is being submitted, with "Change" beside it
        // (Rule 7).
        await expect(wizard.submittingToLine()).toContainText('Submitting to the Alpha section in English.');
        await expect(wizard.changeButton()).toBeVisible();

        // "Change Submission Settings" (Rule 11), pressed on Upload Files:
        // the panel offers section and language; the other of each picked
        // and saved, the wizard reloads on "Details" and the line names them.
        await wizard.continueTo('Upload Files');
        const modal = await wizard.openReconfigure();
        await expect(modal.getByRole('radio', {name: 'Alpha', exact: true})).toBeChecked();
        await modal.getByRole('radio', {name: 'Beta', exact: true}).check();
        await modal.getByRole('radio', {name: /Français|French/}).check();
        await modal.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(wizard.submittingToLine()).toContainText('Beta', {timeout: 45_000});
        await expect(wizard.submittingToLine()).toContainText(/Français|French/);
        await wizard.expectStep('Details');

        // The Given: the Author's contributor entry carries the profile's
        // affiliation, typed in English only, so after the change its
        // Affiliations table asks for the new language (A13).
        await wizard.continueTo('Upload Files');
        await wizard.continueTo('Contributors');
        const contributor = await wizard.openContributorEdit('Ada Author');
        await expect(wizard.contributorAffiliations(contributor)).toContainText(
            'The primary language French (Canada) is required'
        );
        await expect(wizard.contributorAffiliations(contributor)).toContainText('1 of 2 languages completed');
        await wizard.closeContributorEdit(contributor);

        // Review, one panel per language (Rule 12): the Details and For the
        // Editors panels each appear twice, once per submission language;
        // the Files panel, not per language, appears once (the control).
        await wizard.continueTo('For the Editors');
        await wizard.continueToReview(submissionId);
        await expect(wizard.reviewPanel(/^Files$/)).toHaveCount(1);
        await expect(wizard.reviewPanel(/^Details \(/)).toHaveCount(2);
        await expect(wizard.reviewPanel(/^For the Editors \(/)).toHaveCount(2);
        await expect(wizard.reviewPanel(/^Details \(/).first()).toBeVisible();

        // Review, the new language's values (Rule 11, A13): the problems
        // banner; the French Details panel asks for the title, the English
        // one does not (the control); the Contributors panel asks for the
        // Author's given name in French and, while it is missing, raises no
        // complaint about the copied affiliation (the given-name sentence in
        // the same panel is the positive control); "Submit" is disabled.
        await expect(wizard.errorBanner()).toBeVisible();
        await expect(wizard.reviewItem(/^Details \(French/, 'Title')).toContainText(FIELD_REQUIRED);
        await expect(wizard.reviewItem(/^Details \(English/, 'Title')).toContainText(`Submission ${tag}`);
        await expect(
            wizard.reviewItem(/^Details \(English/, 'Title').getByText(FIELD_REQUIRED)
        ).toHaveCount(0);
        const expectGivenNameAlone = async () => {
            await expect(wizard.reviewPanel('Contributors')).toContainText(GIVEN_NAME_MISSING);
            await expect(
                wizard.reviewPanel('Contributors').getByText(/affiliation name is missing/i)
            ).toHaveCount(0);
            await expect(wizard.submitButton()).toBeDisabled();
        };
        await expectGivenNameAlone();

        // Review, the given name typed (A13): the Contributors panel's
        // "Edit" goes back to Contributors; the Author types the given name
        // in French in the entry's "Edit" window and saves. The users[]
        // builder takes no country, and the window requires one, so one is
        // picked first (footnote s). The window refuses the save until the
        // affiliation's French name is typed too; nothing is saved, and
        // Review still names the given name alone.
        await wizard.editFromPanel('Contributors');
        await wizard.expectStep('Contributors');
        const named = await wizard.openContributorEdit('Ada Author');
        await wizard.contributorCountry(named).selectOption('CA');
        await wizard.contributorInput(named, 'givenName-fr_CA').fill('Adèle');
        const saved = await wizard.saveContributorEdit(named);
        expect(saved.status()).toBe(400);
        await expect(wizard.contributorAffiliations(named)).toContainText(
            'Please provide affiliation name in the submission primary locale.'
        );
        await expect(named).toHaveCount(1);
        await wizard.closeContributorEdit(named);
        await wizard.continueTo('For the Editors');
        await wizard.continueToReview(submissionId);
        await expectGivenNameAlone();

        // Control for the one-section bullets: this journal's start form
        // offers the Section and Submission Language lists.
        const start = new StartSubmissionPage(page, journal.path);
        await start.goto();
        await expect(start.heading()).toBeVisible({timeout: 30_000});
        await expect(start.fieldLegend('Section')).toBeVisible();
        await expect(start.fieldLegend('Submission Language')).toBeVisible();
        await expect(start.sectionRadio('Alpha')).toBeVisible();
        await expect(start.languageRadio(/Français|French/)).toBeVisible();

        // One section, one language: the start form. On a second journal at
        // the builder's defaults the form shows neither list; a title begins
        // the draft and the wizard opens on Details (Rule 4).
        const single = await seedScratchJournal(ojsApi, `${tag}s`);
        const singlePage = await (await asUser(single.author)).newPage();
        const singleStart = new StartSubmissionPage(singlePage, single.path);
        await singleStart.goto();
        await expect(singleStart.heading()).toBeVisible({timeout: 30_000});
        await expect(singleStart.beginButton()).toBeVisible();
        await expect(singleStart.fieldLegend('Section')).toHaveCount(0);
        await expect(singleStart.fieldLegend('Submission Language')).toHaveCount(0);
        await expect(singlePage.getByRole('radio')).toHaveCount(0);
        await fillStartForm(singleStart, 'Single section');
        await singleStart.begin();
        const singleWizard = new SubmissionWizardPage(singlePage, single.path);
        await singleWizard.expectLoaded();
        await singleWizard.expectStep('Details');

        // One section, one language: the wizard header carries no
        // "Submitting to…" line and no "Change" control (Rule 11; the first
        // journal's line above is the control).
        await expect(singleWizard.submissionDetailsLine()).toContainText('Single section');
        await expect(singleWizard.submittingToLine()).toHaveCount(0);
        await expect(singlePage.getByRole('button', {name: 'Change', exact: true})).toHaveCount(0);

        // Control: the first journal's draft, reopened from My Submissions,
        // still names the new section and language.
        await page.goto(`/index.php/${journal.path}/dashboard/mySubmissions`);
        await reopenFromMySubmissions(new MySubmissionsPage(page, journal.path), wizard, tag, submissionId);
        await expect(wizard.submittingToLine()).toContainText('Beta');
        await expect(wizard.submittingToLine()).toContainText(/Français|French/);
    });

    test('S6: validation blocks an empty submission', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const page = await (await asUser('author.alex')).newPage();

        // Straight to Review: a fresh draft begun on the start form (title
        // only), "Continue" alone. The problems banner, the missing items
        // called out on their panels; "Submit" is disabled (Rules 12–13).
        const {wizard, submissionId} = await beginDraft(page, JOURNAL, `Submission ${tag}`, 'Articles');
        await walkToReview(wizard, submissionId);
        await expect(wizard.checkingOverlay()).toHaveCount(0);
        await expect(wizard.errorBanner()).toBeVisible();
        await expect(wizard.reviewPanel('Files')).toContainText(NO_ARTICLE_TEXT);
        await expect(wizard.reviewItem('Details', 'Abstract')).toContainText(FIELD_REQUIRED);
        await expect(wizard.submitButton()).toBeDisabled();

        // "Edit" on the Files panel goes back to "Upload Files"; with a file
        // of the required type the file's complaint is gone on "Review" (the
        // abstract's stays: the control that the check ran again).
        await wizard.editFromPanel('Files');
        await wizard.expectStep('Upload Files');
        await wizard.uploadFile();
        await returnToReview(wizard, submissionId);
        await expect(wizard.reviewPanel('Files')).toContainText(FIXTURE_PDF_NAME);
        await expect(wizard.reviewItem('Details', 'Abstract')).toContainText(FIELD_REQUIRED);
        await expect(wizard.errorBanner()).toBeVisible();
        await expect(wizard.reviewPanel('Files').getByText(NO_ARTICLE_TEXT)).toHaveCount(0);
        await expect(wizard.submitButton()).toBeDisabled();

        // Control: with the abstract typed too, every item is fixed: the
        // banner is gone and "Submit" is enabled.
        await wizard.editFromPanel('Details');
        await wizard.expectStep('Details');
        await wizard.fillRichText(ABSTRACT_ID, ABSTRACT);
        await returnToReview(wizard, submissionId);
        await expect(wizard.reviewItem('Details', 'Abstract')).toContainText(ABSTRACT);
        await expect(wizard.reviewPanel('Details').getByText(FIELD_REQUIRED)).toHaveCount(0);
        await expect(wizard.errorBanner()).toHaveCount(0);
        await expect(wizard.submitButton()).toBeEnabled();

        // A contributor named in another language only: on a bilingual
        // scratch journal a second draft gets a second contributor named in
        // English, then switches its submission language to French (the
        // contributor form itself requires the name in the language of the
        // moment, so the state is reached the way an author reaches it).
        // Title and abstract are seeded in both languages, and the author's
        // own names too, so the contributors complaint is the second
        // contributor's alone.
        const bilingual = await seedScratchJournal(ojsApi, `${tag}b`, {
            context: {
                supportedLocales: ['en', 'fr_CA'],
                supportedSubmissionLocales: ['en', 'fr_CA'],
            },
            authorNames: {
                givenName: {en: 'Ada', fr_CA: 'Ada'},
                familyName: {en: 'Author', fr_CA: 'Author'},
            },
        });
        const second = await seedDraft(ojsApi, `${tag}b`, bilingual.path, bilingual.author, {
            locale: 'en',
            title: {en: `Submission ${tag}b`, fr_CA: `Soumission ${tag}b`},
            abstract: {en: `Abstract for ${tag}b.`, fr_CA: `Résumé pour ${tag}b.`},
            ...WITH_FILE,
        });
        const page2 = await (await asUser(bilingual.author)).newPage();
        const wizard2 = new SubmissionWizardPage(page2, bilingual.path);
        await wizard2.goto(second.submissionId);
        await wizard2.continueTo('Upload Files');
        await wizard2.continueTo('Contributors');
        await addContributor(page2, `${tag}bco@mail.test`);
        const modal = await wizard2.openReconfigure();
        await modal.getByRole('radio', {name: /Français|French/}).check();
        await modal.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(wizard2.submittingToLine()).toContainText(/Français|French/, {timeout: 45_000});
        await walkToReview(wizard2, second.submissionId);
        await expect(wizard2.errorBanner()).toBeVisible();
        await expect(wizard2.reviewPanel('Contributors')).toContainText(GIVEN_NAME_MISSING);
        await expect(wizard2.reviewPanel(/^Files$/)).toContainText(FIXTURE_PDF_NAME);
        await expect(wizard2.submitButton()).toBeDisabled();

        // A section that waives abstracts (Rule 13): a third draft in the
        // seeded "Reviews" section reaches Review with the abstract empty
        // and the Details panel raises no abstract complaint; the file
        // complaint is the control that the check ran, the first draft's
        // abstract complaint that a section can ask for one.
        const waived = await beginDraft(page, JOURNAL, `Submission ${tag}r`, 'Reviews');
        await walkToReview(waived.wizard, waived.submissionId);
        await expect(wizard.errorBanner()).toBeVisible();
        await expect(wizard.reviewPanel('Files')).toContainText(NO_ARTICLE_TEXT);
        await expect(wizard.reviewItem('Details', 'Abstract')).toBeVisible();
        await expect(wizard.reviewPanel('Details').getByText(FIELD_REQUIRED)).toHaveCount(0);

        // "Submit" pressed during the check (Rule 12): a fourth draft, with
        // no file. The check's own request is held back, so "Checking your
        // submission" still shows when "Submit" is pressed and confirmed;
        // the submission is refused, and the banner and the Files panel's
        // complaint show, with the check let through as well.
        const early = await beginDraft(page, JOURNAL, `Submission ${tag}h`, 'Articles');
        await wizard.continueTo('Upload Files');
        await wizard.continueTo('Contributors');
        await wizard.continueTo('For the Editors');
        const check = await wizard.holdValidation(early.submissionId);
        await wizard.continueTo('Review');
        await check.asked;
        await expect(wizard.checkingOverlay()).toBeVisible();
        const dialog = await wizard.pressSubmit();
        await expect(wizard.checkingOverlay()).toBeVisible();
        const submitted = page.waitForResponse(
            (r) =>
                r.url().includes(`/submissions/${early.submissionId}/submit`) &&
                r.request().method() === 'POST' &&
                !(r.request().postData() || '').includes('_validateOnly'),
            {timeout: 45_000}
        );
        await dialog.getByRole('button', {name: 'Submit', exact: true}).click();
        expect((await submitted).status()).toBe(400);
        await expect(wizard.errorBanner()).toBeVisible({timeout: 30_000});
        await expect(wizard.reviewPanel('Files')).toContainText(NO_ARTICLE_TEXT);
        const checked = wizard.armValidation(early.submissionId);
        check.release();
        await checked;
        await expect(wizard.checkingOverlay()).toHaveCount(0);
        await expect(wizard.errorBanner()).toBeVisible();
        await expect(wizard.reviewPanel('Files')).toContainText(NO_ARTICLE_TEXT);
        await expect(wizard.submitButton()).toBeDisabled();
        await expect(wizard.completeHeading()).toHaveCount(0);

        // Two required file types missing: on a journal that also requires
        // the Research Instrument, a draft with no file; the Files panel
        // names both types, and after a file of the first only the other.
        const strict = await seedScratchJournal(ojsApi, `${tag}c`, {
            settings: {components: {'Research Instrument': {required: true}}},
        });
        const two = await seedDraft(ojsApi, `${tag}c`, strict.path, strict.author);
        const page3 = await (await asUser(strict.author)).newPage();
        const wizard3 = new SubmissionWizardPage(page3, strict.path);
        await wizard3.goto(two.submissionId);
        await walkToReview(wizard3, two.submissionId);
        await expect(wizard3.errorBanner()).toBeVisible();
        await expect(wizard3.reviewPanel('Files')).toContainText(
            /You must upload at least one of each of the following file types: (Article Text, Research Instrument|Research Instrument, Article Text)\./
        );
        await wizard3.editFromPanel('Files');
        await wizard3.expectStep('Upload Files');
        await wizard3.uploadFile();
        await returnToReview(wizard3, two.submissionId);
        await expect(wizard3.reviewPanel('Files')).toContainText(
            'You must upload at least one Research Instrument file.'
        );
        await expect(wizard3.reviewPanel('Files').getByText(/at least one of each/)).toHaveCount(0);
        await expect(wizard3.submitButton()).toBeDisabled();
    });

    test('S7: the journal stops accepting submissions', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        const journal = await seedScratchJournal(ojsApi, tag, {staff: ['manager']});

        // The bookmark: while submissions are open the author's sidebar
        // offers the entry (the control for its absence below) and the start
        // screen carries the form; it is filled and left open.
        const authorPage = await (await asUser(journal.author)).newPage();
        const mySubmissions = new MySubmissionsPage(authorPage, journal.path);
        await mySubmissions.goto();
        await expect(mySubmissions.startNewSubmissionLink()).toBeVisible();
        const start = new StartSubmissionPage(authorPage, journal.path);
        await start.goto();
        await fillStartForm(start, 'Open meanwhile');

        // Closing: the manager, in a browser session of their own, switches
        // submissions off in the workflow settings.
        const managerPage = await (await asUser(journal.manager)).newPage();
        await managerPage.goto(`/index.php/${journal.path}/management/settings/workflow`);
        await saveContextSettingsCheckbox(managerPage, 'Disable Submissions', true);

        // The form left open: "Begin Submission" is refused with the notice,
        // nothing under a field, no wizard, the form as filled.
        const refused = await start.beginRefused();
        expect(refused.ok()).toBe(false);
        await expect(start.pageNotice('This journal is not accepting submissions at this time.')).toBeVisible();
        await expect(start.heading()).toBeVisible();
        await expect(start.beginButton()).toBeVisible();
        await expect(start.fieldErrors()).toHaveCount(0);
        expect(new URL(authorPage.url()).searchParams.get('id')).toBeNull();
        await expect(start.titleEditorBody()).toHaveText('Open meanwhile');
        await expect(start.checklistBox()).toBeChecked();
        await expect(start.privacyBox()).toBeChecked();

        // The sidebar and the bookmark (Rule 2): the entry is gone from the
        // sidebar, and the typed address shows only the not-accepting notice
        // (its first sentence alone; the notice's tail is register ❓ A3).
        await mySubmissions.goto();
        await expect(mySubmissions.menuGroupLink()).toBeVisible({timeout: 30_000});
        await expect(mySubmissions.startNewSubmissionLink()).toHaveCount(0);
        await start.goto();
        await expect(start.notAcceptingNotice()).toBeVisible({timeout: 30_000});
        await expect(start.beginButton()).toHaveCount(0);

        // Control: switched back on, the author's sidebar entry returns (the
        // manager's page is still the workflow settings form).
        await saveContextSettingsCheckbox(managerPage, 'Disable Submissions', false);
        await mySubmissions.goto();
        await expect(mySubmissions.startNewSubmissionLink()).toBeVisible({timeout: 30_000});
    });

    test('S8: a draft outlives the closing', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const journal = await seedScratchJournal(ojsApi, tag, {staff: ['manager']});
        const {submissionId} = await seedDraft(ojsApi, tag, journal.path, journal.author);

        // The manager disables submissions after the draft was started.
        const managerPage = await (await asUser(journal.manager)).newPage();
        await managerPage.goto(`/index.php/${journal.path}/management/settings/workflow`);
        await saveContextSettingsCheckbox(managerPage, 'Disable Submissions', true);

        // Control: the closure is live: the start screen shows the notice,
        // and the author's sidebar offers no "Start A New Submission"
        // (scenario 7; the sidebar's own list entry is the control).
        const page = await (await asUser(journal.author)).newPage();
        const start = new StartSubmissionPage(page, journal.path);
        await start.goto();
        await expect(start.notAcceptingNotice()).toBeVisible({timeout: 30_000});
        const mySubmissions = new MySubmissionsPage(page, journal.path);
        await mySubmissions.goto();
        await expect(mySubmissions.menuGroupLink()).toBeVisible({timeout: 30_000});
        await expect(mySubmissions.startNewSubmissionLink()).toHaveCount(0);

        // The draft still opens as the normal wizard, and completing it
        // still submits (scenario 8 ⚠ A1).
        const wizard = new SubmissionWizardPage(page, journal.path);
        await wizard.goto(submissionId);
        await walkToReview(wizard, submissionId, {upload: true});
        await expect(wizard.errorBanner()).toHaveCount(0);
        await wizard.submitAndConfirm();
    });

    test('S9: a user with no role submits', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s9', testInfo);
        // The target journal, its roles never edited (Rule 3a), with a
        // Journal Manager, an Editor, a Production Editor, a Section Editor
        // and a Translator with no other role, and an Author; and a second
        // scratch context that mints two accounts holding no role in the
        // target journal.
        const journal = await seedScratchJournal(ojsApi, tag, {
            staff: ['manager', 'editor', 'productionEditor', 'sectionEditor', 'translator'],
        });
        await ojsApi.createContext({
            tag: `${tag}h`,
            users: [
                {username: `${tag}u1`, givenName: 'Uma', familyName: 'Userone', email: `${tag}u1@mail.test`, roles: ['reader']},
                {username: `${tag}u2`, givenName: 'Ugo', familyName: 'Usertwo', email: `${tag}u2@mail.test`, roles: ['reader']},
            ],
        });

        // Control for the enrolment claim: before beginning, the account is
        // not on the journal's user list at all.
        const managerPage = await (await asUser(journal.manager)).newPage();
        const usersTable = () => managerPage.getByRole('table', {name: /Current Users/});
        await managerPage.goto(`/index.php/${journal.path}/management/settings/access`);
        await expect(usersTable()).toBeVisible({timeout: 30_000});
        await expect(usersTable().getByRole('row').filter({hasText: `${tag}u1@mail.test`})).toHaveCount(0);

        // The start screen: the roleless user reaches the form, types No
        // role in "Title" and begins a submission; the wizard opens on its
        // first step, "Details" (Rule 3; `beginDraft` waits for the step).
        const u1Page = await (await asUser(`${tag}u1`)).newPage();
        const {wizard} = await beginDraft(u1Page, journal.path, 'No role');
        await expect(wizard.submissionDetailsLine()).toContainText('No role');

        // The account afterwards holds the journal's Author role: its user
        // row appears with "Author" in the Roles column.
        await managerPage.goto(`/index.php/${journal.path}/management/settings/access`);
        const u1Row = usersTable().getByRole('row').filter({hasText: `${tag}u1@mail.test`});
        await expect(u1Row).toBeVisible({timeout: 30_000});
        await expect(u1Row).toContainText('Author');

        // An Editor and a Production Editor, in their own role (Rule 3a,
        // Rule 5): the line above the step rail has no name between the
        // number and the title, Contributors lists nobody (the list itself
        // is the control), and the Saved for Later link opens on the dash.
        for (const [role, username] of [
            ['Editor', journal.editor],
            ['Production Editor', journal.productionEditor],
        ]) {
            await test.step(`${role} submits in their own role`, async () => {
                const rolePage = await (await asUser(username)).newPage();
                const own = await beginDraft(rolePage, journal.path, "Editor's own");
                await expect(own.wizard.submissionDetailsLine()).toHaveText(
                    new RegExp(`^\\s*${own.submissionId}\\s*/\\s*Editor's own\\s*$`)
                );
                await own.wizard.continueTo('Upload Files');
                await own.wizard.continueTo('Contributors');
                await expect(own.wizard.contributorsList()).toBeVisible({timeout: 30_000});
                await expect(rolePage.getByRole('button', {name: 'Add Contributor', exact: true})).toBeVisible();
                await expect(own.wizard.contributorItems()).toHaveCount(0);
                await own.wizard.saveForLater();
                await expect(own.wizard.resumeLink("— Editor's own")).toBeVisible();
                await rolePage.close();
            });
        }

        // A Translator, in their own role: Contributors lists them as
        // "Translator" and primary contact.
        const translatorPage = await (await asUser(journal.translator)).newPage();
        const translated = await beginDraft(translatorPage, journal.path, "Translator's own");
        await translated.wizard.continueTo('Upload Files');
        await translated.wizard.continueTo('Contributors');
        const listed = translated.wizard.contributorItem('Tom Traducer');
        await expect(listed).toBeVisible({timeout: 30_000});
        await expect(listed.getByText('Translator', {exact: true})).toBeVisible();
        await expect(translated.wizard.primaryContactBadge('Tom Traducer')).toBeVisible();

        // Self-registration off: the Journal Manager turns it off on the
        // journal's author-role groups that allow it, "Author" alone (the
        // manager's page is still Users & Roles, read just above).
        await managerPage.locator('#roles-button').click();
        await waitForJQueryIdle(managerPage);
        await openGridRowEdit(managerPage, 'Author', 'Edit');
        const roleForm = managerPage.locator('form#userGroupForm');
        await expect(roleForm).toBeVisible({timeout: 30_000});
        await roleForm.locator('input[name="permitSelfRegistration"]').uncheck();
        await roleForm.getByRole('button', {name: 'OK', exact: true}).click();
        await waitForJQueryIdle(managerPage);

        // The roles that may submit: with self-registration still off, the
        // Editor, the Section Editor and the Author each open "Make a
        // Submission" and get the start form, ending in "Begin Submission",
        // not the "Not Allowed" page (Rule 3). The refused read below, in
        // the same state, is the control for each absent "Not Allowed".
        for (const [role, username] of [
            ['Editor', journal.editor],
            ['Section Editor', journal.sectionEditor],
            ['Author', journal.author],
        ]) {
            await test.step(`${role} gets the start form`, async () => {
                const rolePage = await (await asUser(username)).newPage();
                const roleStart = new StartSubmissionPage(rolePage, journal.path);
                await roleStart.goto();
                await expect(roleStart.heading()).toBeVisible({timeout: 30_000});
                await expect(roleStart.beginButton()).toBeVisible();
                await expect(roleStart.notAllowedHeading()).toHaveCount(0);
                await rolePage.close();
            });
        }

        // Control: the second roleless user, in the same state.
        const u2Page = await (await asUser(`${tag}u2`)).newPage();
        const start2 = new StartSubmissionPage(u2Page, journal.path);
        await start2.goto();
        await expect(start2.notAllowedHeading()).toBeVisible({timeout: 30_000});
        await expect(
            u2Page.getByText(/You are not allowed to submit to this journal because authors must be registered by the editorial staff/)
        ).toBeVisible();
        await expect(start2.beginButton()).toHaveCount(0);
    });

    test('S10: all contributors are acknowledged', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s10', testInfo);

        /** Seed a draft with its file, add the contributors asked for on screen, and submit. */
        async function submitDraft(journal, draftTag, {contributors = [], extra = {}} = {}) {
            const draft = await seedDraft(ojsApi, draftTag, journal.path, journal.author, {...WITH_FILE, ...extra});
            const page = await (await asUser(journal.author)).newPage();
            const wizard = new SubmissionWizardPage(page, journal.path);
            await wizard.goto(draft.submissionId);
            await walkToReview(wizard, draft.submissionId, {
                onContributors: async () => {
                    for (const [email, names] of contributors) {
                        await addContributor(page, email, names);
                    }
                },
            });
            await expect(wizard.errorBanner()).toHaveCount(0);
            await wizard.submitAndConfirm();
            await page.close();
            return `Submission ${draftTag}`;
        }

        // A fresh journal's "Submission Confirmation" is all authors (the
        // default), with a second Author on it.
        const second = `${tag}a2u`;
        const journal = await seedScratchJournal(ojsApi, `${tag}a`, {
            users: [
                {username: second, givenName: 'Bea', familyName: 'Second', email: `${second}@mail.test`, roles: ['author']},
            ],
        });

        // A second contributor with a distinct email, added on screen: the
        // line above the step rail and the Saved for Later link name
        // "Author et al."; opened from that link and submitted, one
        // acknowledgement goes to the author, one to the contributor.
        const coEmail = `${tag}aco@mail.test`;
        const title = `Submission ${tag}a1`;
        const draft = await seedDraft(ojsApi, `${tag}a1`, journal.path, journal.author, WITH_FILE);
        const page = await (await asUser(journal.author)).newPage();
        const wizard = new SubmissionWizardPage(page, journal.path);
        await wizard.goto(draft.submissionId);
        await wizard.continueTo('Upload Files');
        await wizard.continueTo('Contributors');
        await addContributor(page, coEmail);
        await expect(wizard.submissionDetailsLine()).toHaveText(
            new RegExp(`^\\s*${draft.submissionId}\\s*/\\s*Author et al\\.\\s*/\\s*${title}\\s*$`)
        );
        await wizard.saveForLater();
        await wizard.resumeLink(`Author et al. — ${title}`).click();
        await wizard.expectLoaded();
        await wizard.expectStep('Contributors');
        await wizard.continueTo('For the Editors');
        await wizard.continueToReview(draft.submissionId);
        await expect(wizard.errorBanner()).toHaveCount(0);
        await wizard.submitAndConfirm();
        const own = await pkpMail.find({
            to: journal.authorEmail,
            contains: title,
            subject: 'Thank you for your submission to',
        });
        expect(addresses(await pkpMail.fullMessage(own.ID), 'To')).toEqual([journal.authorEmail]);
        const co = await pkpMail.find({to: coEmail});
        const coFull = await pkpMail.fullMessage(co.ID);
        expect(coFull.Text).toContain('You have been named as a co-author on a submission to');
        expect(addresses(coFull, 'To')).toEqual([coEmail]);

        // Two authors, two more contributors: a draft on which the second
        // Author is a participant (seeded, as the manager's "Assign" leaves
        // it). One acknowledgement, addressed to both authors, greets both
        // by name and names both usernames; one other message goes to both
        // added contributors.
        const [thirdEmail, fourthEmail] = [`${tag}aco3@mail.test`, `${tag}aco4@mail.test`];
        const sharedTitle = await submitDraft(journal, `${tag}a2`, {
            contributors: [
                [thirdEmail, {givenName: 'Cleo', familyName: 'Third'}],
                [fourthEmail, {givenName: 'Dora', familyName: 'Fourth'}],
            ],
            extra: {participants: [{username: second, role: 'author'}]},
        });
        const shared = await pkpMail.find({
            to: `${second}@mail.test`,
            contains: sharedTitle,
            subject: 'Thank you for your submission to',
        });
        const sharedFull = await pkpMail.fullMessage(shared.ID);
        expect(addresses(sharedFull, 'To')).toEqual([journal.authorEmail, `${second}@mail.test`].sort());
        for (const text of ['Ada Author', 'Bea Second', journal.author, second]) {
            expect(sharedFull.Text).toContain(text);
        }
        const named = await pkpMail.find({to: thirdEmail});
        const namedFull = await pkpMail.fullMessage(named.ID);
        expect(namedFull.Text).toContain('You have been named as a co-author on a submission to');
        expect(addresses(namedFull, 'To')).toEqual([thirdEmail, fourthEmail].sort());
        expect((await pkpMail.find({to: fourthEmail})).ID).toBe(named.ID);
        expect(
            await pkpMail.count({
                to: journal.authorEmail,
                contains: sharedTitle,
                subject: 'Thank you for your submission to',
            })
        ).toBe(1);
        expect(await pkpMail.count({to: thirdEmail})).toBe(1);
        expect(await pkpMail.count({to: fourthEmail})).toBe(1);

        // Control: under all authors, a submission whose only contributor
        // is the author produces exactly one acknowledgement.
        const controlTitle = await submitDraft(journal, `${tag}a3`);
        await pkpMail.find({to: journal.authorEmail, contains: controlTitle});
        expect(await pkpMail.count({to: journal.authorEmail, contains: controlTitle})).toBe(1);

        // Copies: a journal that copies its contact and an extra address
        // (the Emails keys). The author's acknowledgement carries both as
        // Bcc and nothing as Cc; the contributor's goes to them alone.
        const contactEmail = `${tag}ct@mail.test`;
        const copyEmail = `${tag}cc@mail.test`;
        const copying = await seedScratchJournal(ojsApi, `${tag}b`, {
            context: {contactName: 'Cora Contact', contactEmail},
            settings: {
                submissionAcknowledgement: 'allAuthors',
                copySubmissionAckPrimaryContact: true,
                copySubmissionAckAddress: copyEmail,
            },
        });
        const copiedCo = `${tag}bco@mail.test`;
        const copiedTitle = await submitDraft(copying, `${tag}b1`, {contributors: [[copiedCo]]});
        const copied = await pkpMail.find({
            to: copying.authorEmail,
            contains: copiedTitle,
            subject: 'Thank you for your submission to',
        });
        const copiedFull = await pkpMail.fullMessage(copied.ID);
        expect(addresses(copiedFull, 'To')).toEqual([copying.authorEmail]);
        expect(addresses(copiedFull, 'Bcc')).toEqual([contactEmail, copyEmail].sort());
        expect(addresses(copiedFull, 'Cc')).toEqual([]);
        const alone = await pkpMail.fullMessage((await pkpMail.find({to: copiedCo})).ID);
        expect(addresses(alone, 'To')).toEqual([copiedCo]);
        expect(addresses(alone, 'Cc')).toEqual([]);
        expect(addresses(alone, 'Bcc')).toEqual([]);

        // Submitting author only: one email, in the author's mailbox; none
        // reaches the other contributor (bounded by the author's).
        const onlyJournal = await seedScratchJournal(ojsApi, `${tag}c`, {
            settings: {submissionAcknowledgement: 'submittingAuthor'},
        });
        const onlyCo = `${tag}cco@mail.test`;
        const onlyTitle = await submitDraft(onlyJournal, `${tag}c1`, {contributors: [[onlyCo]]});
        await pkpMail.expectNone({
            to: onlyCo,
            afterControl: {to: onlyJournal.authorEmail, contains: onlyTitle},
        });
        expect(await pkpMail.count({to: onlyJournal.authorEmail})).toBe(1);

        // Off: no acknowledgement arrives (bounded by the manager's
        // needs-an-editor mail for the same submission). The completion
        // screen's wording is register 🐞 A7, not asserted.
        const offJournal = await seedScratchJournal(ojsApi, `${tag}d`, {
            staff: ['manager'],
            settings: {submissionAcknowledgement: 'off'},
        });
        const offTitle = await submitDraft(offJournal, `${tag}d1`);
        await pkpMail.expectNone({
            to: offJournal.authorEmail,
            afterControl: {to: offJournal.managerEmail, contains: offTitle},
        });
    });

    test('S11: editors learn of the new submission', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s11', testInfo);
        // One journal with French as a second interface language and three
        // sections: Alpha with the Section Editor assigned, Beta with nobody,
        // Gamma whose one assigned editor has a disabled account; a category
        // authors may pick, with a second Section Editor assigned to it; a
        // second manager with "Do not send me an email…" ticked for the
        // needs-an-editor alert.
        const quiet = `${tag}q`;
        const gone = `${tag}x`;
        const sectionEditor = `${tag}se`;
        const categoryEditor = `${tag}ce`;
        const journal = await seedScratchJournal(ojsApi, tag, {
            staff: ['manager'],
            users: [
                {
                    username: sectionEditor,
                    givenName: 'Sam',
                    familyName: 'Sectioneditor',
                    email: `${sectionEditor}@mail.test`,
                    roles: ['sectionEditor'],
                    sections: ['ALP'],
                },
                {
                    username: categoryEditor,
                    givenName: 'Cate',
                    familyName: 'Categoryeditor',
                    email: `${categoryEditor}@mail.test`,
                    roles: ['sectionEditor'],
                    categories: ['cata'],
                },
                {
                    username: gone,
                    givenName: 'Gil',
                    familyName: 'Gone',
                    email: `${gone}@mail.test`,
                    roles: ['sectionEditor'],
                    sections: ['GAM'],
                    disabled: true,
                },
                {
                    username: quiet,
                    givenName: 'Quinn',
                    familyName: 'Quiet',
                    email: `${quiet}@mail.test`,
                    roles: ['manager'],
                    notifications: {notificationEditorAssignmentRequired: {email: false}},
                },
            ],
            context: {
                supportedLocales: ['en', 'fr_CA'],
                supportedFormLocales: ['en', 'fr_CA'],
            },
            sections: [
                {abbrev: 'ALP', title: 'Alpha'},
                {abbrev: 'BET', title: 'Beta'},
                {abbrev: 'GAM', title: 'Gamma'},
            ],
            settings: {submitWithCategories: true, categories: [{path: 'cata', title: 'Category A'}]},
        });
        const authorPage = await (await asUser(journal.author)).newPage();
        const submitTo = async (section, suffix, {category} = {}) => {
            const draft = await seedDraft(ojsApi, `${tag}${suffix}`, journal.path, journal.author, {
                section,
                ...WITH_FILE,
            });
            const wizard = new SubmissionWizardPage(authorPage, journal.path);
            await wizard.goto(draft.submissionId);
            await walkToReview(wizard, draft.submissionId, {
                onForTheEditors: async () => {
                    if (category) {
                        await wizard.categoryBox(category).check();
                    }
                },
            });
            await wizard.submitAndConfirm();
            return {submissionId: draft.submissionId, title: `Submission ${tag}${suffix}`};
        };

        // The section with an editor: the assignment email, the submission
        // on the Section Editor's Dashboard, their row in Participants.
        const staffed = await submitTo('ALP', 'a');
        await pkpMail.find({to: `${sectionEditor}@mail.test`, contains: staffed.title, subject: ASSIGNED_SUBJECT});
        const sePage = await (await asUser(sectionEditor)).newPage();
        await sePage.goto(`/index.php/${journal.path}/dashboard/editorial`);
        await new MySubmissionsPage(sePage, journal.path).findRowByTag(`${tag}a`);
        const seParticipants = new ParticipantsPanel(sePage, journal.path);
        await seParticipants.goto(staffed.submissionId);
        await expect(seParticipants.row('Sam Sectioneditor')).toBeVisible({timeout: 30_000});

        // The section with none: the manager's email and Tasks line. The
        // control: no such email for the submission that got its editor,
        // submitted before (bounded by this one's).
        const unstaffed = await submitTo('BET', 'b');
        await pkpMail.expectNone({
            to: journal.managerEmail,
            contains: staffed.title,
            subject: NEEDS_EDITOR_SUBJECT,
            afterControl: {to: journal.managerEmail, contains: unstaffed.title, subject: NEEDS_EDITOR_SUBJECT},
        });
        const managerPage = await (await asUser(journal.manager)).newPage();
        const openTasks = async (page) => {
            await page.goto(`/index.php/${journal.path}/dashboard/editorial`);
            const tasks = new TasksPanel(page);
            await tasks.open();
            return tasks;
        };
        const managerTasks = await openTasks(managerPage);
        await expect(managerTasks.sentence(managerTasks.row(unstaffed.title))).toContainText(NEEDS_EDITOR_TASK);

        // The manager who turned the email off: the same line in the Tasks
        // panel, and no email (bounded by the first manager's, sent by the
        // same submit).
        const quietPage = await (await asUser(quiet)).newPage();
        const quietTasks = await openTasks(quietPage);
        await expect(quietTasks.sentence(quietTasks.row(unstaffed.title))).toContainText(NEEDS_EDITOR_TASK);
        await pkpMail.expectNone({
            to: `${quiet}@mail.test`,
            afterControl: {to: journal.managerEmail, contains: unstaffed.title, subject: NEEDS_EDITOR_SUBJECT},
        });

        // The category's editor alone: to the section with none, with the
        // category picked on For the Editors. The second Section Editor gets
        // the assignment email and stands in Participants; that the manager
        // gets no "needs an editor" email for it is read below, once the
        // email for the next submission is in.
        const categorized = await submitTo('BET', 'd', {category: 'Category A'});
        await pkpMail.find({
            to: `${categoryEditor}@mail.test`,
            contains: categorized.title,
            subject: ASSIGNED_SUBJECT,
        });
        const cePage = await (await asUser(categoryEditor)).newPage();
        const ceParticipants = new ParticipantsPanel(cePage, journal.path);
        await ceParticipants.goto(categorized.submissionId);
        await expect(ceParticipants.row('Cate Categoryeditor')).toBeVisible({timeout: 30_000});

        // The disabled editor alone: the submit goes through ("Submission
        // complete", read by `submitAndConfirm`), the manager gets the
        // email, and Participants does not list the disabled editor (the
        // author's own row is the control that the panel rendered).
        const orphaned = await submitTo('GAM', 'c');
        await pkpMail.expectNone({
            to: journal.managerEmail,
            contains: categorized.title,
            subject: NEEDS_EDITOR_SUBJECT,
            afterControl: {to: journal.managerEmail, contains: orphaned.title, subject: NEEDS_EDITOR_SUBJECT},
        });
        const managerParticipants = new ParticipantsPanel(managerPage, journal.path);
        await managerParticipants.goto(orphaned.submissionId);
        await expect(managerParticipants.row('Ada Author')).toBeVisible({timeout: 30_000});
        await expect(managerParticipants.row('Gil Gone')).toHaveCount(0);

        // The wizard in French: the interface's language is in the address;
        // the buttons are pressed by their place, the steps read from the
        // address. To the section with none, with a comment.
        const submitInFrench = async (section, suffix) => {
            const draft = await seedDraft(ojsApi, `${tag}${suffix}`, journal.path, journal.author, {
                section,
                ...WITH_FILE,
            });
            const wizard = new SubmissionWizardPage(authorPage, `${journal.path}/fr_CA`);
            await authorPage.goto(wizard.wizardUrl(draft.submissionId));
            await expect(authorPage.locator('.pkpSteps')).toBeVisible({timeout: 30_000});
            await wizard.primaryTo('files');
            await wizard.primaryTo('contributors');
            await wizard.primaryTo('editors');
            await expect(authorPage.getByText(FRENCH.comments, {exact: true}).first()).toBeVisible();
            await wizard.fillCommentsForEditor('Une note.');
            const checked = wizard.armValidation(draft.submissionId);
            await wizard.primaryTo('review');
            await checked;
            await expect(wizard.checkingOverlay()).toHaveCount(0);
            await wizard.footer().getByRole('button', {name: 'Soumettre', exact: true}).click();
            const dialog = authorPage.getByRole('dialog').filter({hasText: 'sera soumise à'});
            await dialog.getByRole('button', {name: 'Soumettre', exact: true}).click();
            await expect(authorPage.getByRole('heading', {name: FRENCH.complete})).toBeVisible({timeout: 45_000});
            return {submissionId: draft.submissionId, title: `Submission ${tag}${suffix}`};
        };
        const french = await submitInFrench('BET', 'f');
        const frenchAlert = await pkpMail.find({to: journal.managerEmail, contains: french.title});
        expect(frenchAlert.Subject).toMatch(FRENCH.needsEditor);
        const frenchAck = await pkpMail.find({
            to: journal.authorEmail,
            contains: french.title,
            subject: FRENCH.acknowledgement,
        });
        expect(frenchAck.Subject).toContain(FRENCH.acknowledgement);
        const note = await pkpMail.find({to: journal.authorEmail, contains: 'Une note.'});
        expect(note.Subject).toContain(FRENCH.comments);
        const discussions = new DiscussionList(managerPage, journal.path, DISCUSSIONS);
        await discussions.gotoEditorial(french.submissionId, SUBMISSION_STAGE);
        await discussions.expectNames([FRENCH.comments]);

        // To the section with an editor: the assignment email in French.
        const frenchStaffed = await submitInFrench('ALP', 'g');
        const frenchAssigned = await pkpMail.find({
            to: `${sectionEditor}@mail.test`,
            contains: frenchStaffed.title,
        });
        expect(frenchAssigned.Subject).toMatch(FRENCH.assigned);
    });

    test('S12: closed and restricted sections', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        // Four open sections: Alpha with an abstract word limit of 10, Beta
        // with a section policy (the `sections[].wordCount` and
        // `sections[].policy` passthroughs), Rho to be restricted, Delta to
        // be deactivated.
        const policy = `Beta takes short reports only (${tag}).`;
        const journal = await seedScratchJournal(ojsApi, tag, {
            staff: ['manager'],
            sections: [
                {abbrev: 'ALP', title: 'Alpha', wordCount: 10},
                {abbrev: 'BET', title: 'Beta', policy: `<p>${policy}</p>`},
                {abbrev: 'RHO', title: 'Rho'},
                {abbrev: 'DEL', title: 'Delta'},
            ],
        });
        // The author's draft in the section to be deactivated, one in the
        // word-limited section, and the manager's own drafts in the section
        // to be restricted and the section to be deactivated.
        const {submissionId} = await seedDraft(ojsApi, `${tag}a`, journal.path, journal.author, {
            section: 'DEL',
        });
        const limited = await seedDraft(ojsApi, `${tag}w`, journal.path, journal.author, {
            section: 'ALP',
            ...WITH_FILE,
        });
        const managerRestricted = await seedDraft(ojsApi, `${tag}r`, journal.path, journal.manager, {
            section: 'RHO',
            ...WITH_FILE,
        });
        const managerDeactivated = await seedDraft(ojsApi, `${tag}d`, journal.path, journal.manager, {
            section: 'DEL',
        });

        // Restricting and deactivating (Settings › Journal › Sections).
        const managerPage = await (await asUser(journal.manager)).newPage();
        await openSectionsGrid(managerPage, journal.path);
        await setSectionFlag(managerPage, 'Rho', 'editorRestricted', true);
        await setSectionFlag(managerPage, 'Delta', 'isInactive', true);

        // The start form: the author is offered neither section …
        const authorPage = await (await asUser(journal.author)).newPage();
        const start = new StartSubmissionPage(authorPage, journal.path);
        await start.goto();
        await expect(start.sectionRadio('Alpha')).toBeVisible({timeout: 30_000});
        await expect(start.sectionRadio('Beta')).toBeVisible();
        await expect(start.sectionRadio('Rho')).toHaveCount(0);
        await expect(start.sectionRadio('Delta')).toHaveCount(0);

        // A section's policy: picking Beta shows its policy under the
        // Section list; Alpha, with none, shows no policy (the control).
        await expect(start.sectionPolicy(policy)).toHaveCount(0);
        await start.sectionRadio('Beta').check();
        await expect(start.sectionPolicy(policy)).toBeVisible();
        await expect(start.sectionPolicy(policy)).toContainText('Beta');
        await start.sectionRadio('Alpha').check();
        await expect(start.sectionRadio('Alpha')).toBeChecked();
        await expect(start.sectionPolicy(policy)).toHaveCount(0);

        // … while the manager is still offered the restricted one, not the
        // deactivated one.
        const managerStart = new StartSubmissionPage(managerPage, journal.path);
        await managerStart.goto();
        await expect(managerStart.sectionRadio('Rho')).toBeVisible({timeout: 30_000});
        await expect(managerStart.sectionRadio('Delta')).toHaveCount(0);

        /** "Begin Submission" refused over the picked Beta: `reason` under "Section" and at the foot, the form as filled. */
        const expectRefusedOverSection = async (reason, title) => {
            const refused = await start.beginRefused();
            expect(refused.status()).toBe(400);
            await expect(start.sectionGroup().getByText(reason, {exact: true})).toBeVisible();
            await expect(start.goToErrorButton('Section', reason)).toBeVisible();
            expect(new URL(authorPage.url()).searchParams.get('id')).toBeNull();
            await expect(start.titleEditorBody()).toHaveText(title);
            await expect(start.sectionRadio('Beta')).toBeChecked();
            await expect(start.checklistBox()).toBeChecked();
            await expect(start.privacyBox()).toBeChecked();
        };

        // The picked section restricted while the form is open (Rule 5a):
        // the author's form filled with Beta picked; the manager, in a
        // browser session of their own, restricts Beta; "Begin Submission"
        // is refused. The manager lifts the restriction again.
        const restrictedToken = `${tag}m`;
        await fillStartForm(start, `Restricted meanwhile ${restrictedToken}`, 'Beta');
        await openSectionsGrid(managerPage, journal.path);
        await setSectionFlag(managerPage, 'Beta', 'editorRestricted', true);
        await expectRefusedOverSection(
            'Only editorial staff are allowed to submit to this section.',
            `Restricted meanwhile ${restrictedToken}`
        );
        await setSectionFlag(managerPage, 'Beta', 'editorRestricted', false);

        // The picked section closed while the form is open: the form
        // reloaded and filled again with Beta, which the manager then
        // deactivates: the reason under "Section", the foot's one error with
        // its "Go to Section" entry, and the notice.
        const closedToken = `${tag}c`;
        await authorPage.reload();
        await fillStartForm(start, `Closed meanwhile ${closedToken}`, 'Beta');
        await expect(start.sectionPolicy(policy)).toBeVisible();
        await setSectionFlag(managerPage, 'Beta', 'isInactive', true);
        await expectRefusedOverSection(
            'This section is no longer receiving submissions.',
            `Closed meanwhile ${closedToken}`
        );
        await expect(start.errorSummary()).toBeVisible();
        await expect(
            start.pageNotice(
                'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.'
            )
        ).toBeVisible();

        // A reload no longer offers Beta: with Alpha the one section left
        // open to the author, the form shows no "Section" choice at all
        // (Rule 4; the heading and the initialized Title editor are the
        // controls that the form is read settled). My Submissions lists no
        // draft titled Closed meanwhile: the search for its token answers
        // with no row, where the same search finds the word-limit draft
        // (the control).
        await authorPage.reload();
        await expect(start.heading()).toBeVisible({timeout: 30_000});
        await start.titleReady();
        await expect(start.titleEditorBody()).toHaveText('');
        await expect(start.fieldLegend('Section')).toHaveCount(0);
        await expect(start.sectionRadio('Beta')).toHaveCount(0);
        const authorSubmissions = new MySubmissionsPage(authorPage, journal.path);
        await authorSubmissions.openView('Active submissions');
        await authorSubmissions.findRowByTag(`${tag}w`);
        await authorSubmissions.expectNoRowFor(closedToken);

        // Word limit: on the Alpha draft, a 14-word abstract makes Review's
        // Details panel report the abstract as too long; Submit is disabled
        // (Rule 13).
        const authorWizard = new SubmissionWizardPage(authorPage, journal.path);
        await authorWizard.goto(limited.submissionId);
        await authorWizard.expectStep('Details');
        await authorWizard.fillRichText(ABSTRACT_ID, LONG_ABSTRACT);
        await walkToReview(authorWizard, limited.submissionId);
        await expect(authorWizard.errorBanner()).toBeVisible();
        await expect(authorWizard.reviewPanel('Details')).toContainText('The abstract is too long');
        await expect(authorWizard.submitButton()).toBeDisabled();

        // The line above the step rail: Alpha is the only section open to
        // the author now, so their wizard names none and offers no "Change"
        // (the line naming the draft is the control, and the manager's
        // wizard below the control that the line can show).
        await expect(authorWizard.submissionDetailsLine()).toContainText(`${tag}w`);
        await expect(authorWizard.submittingToLine()).toHaveCount(0);
        await expect(authorPage.getByRole('button', {name: 'Change', exact: true})).toHaveCount(0);

        // A draft's section closes: the author reopening the draft in the
        // deactivated section gets the "Section Closed" page naming the
        // journal, the section and the contact (Rule 17).
        const closedText = new RegExp(
            `${journal.name} is not accepting submissions to the Delta section\\. ` +
                'If you need help recovering your submission, please contact .*Site Admin'
        );
        await authorPage.goto(authorWizard.wizardUrl(submissionId));
        await expect(authorWizard.sectionClosedHeading()).toBeVisible({timeout: 30_000});
        await expect(authorPage.getByText(closedText)).toBeVisible();
        await expect(authorPage.locator('.pkpSteps')).toHaveCount(0);

        // An editor's draft: the manager's own draft in the restricted
        // section opens as the wizard, its line naming the section with
        // "Change" beside it, and Review raises no section complaint.
        const managerWizard = new SubmissionWizardPage(managerPage, journal.path);
        await managerWizard.goto(managerRestricted.submissionId);
        await expect(managerWizard.sectionClosedHeading()).toHaveCount(0);
        await expect(managerWizard.submittingToLine()).toContainText('Submitting to the Rho section.');
        await expect(managerWizard.changeButton()).toBeVisible();
        await walkToReview(managerWizard, managerRestricted.submissionId);
        await expect(managerWizard.reviewPanel('Files')).toContainText(FIXTURE_PDF_NAME);
        await expect(managerPage.getByText(/is not accepting submissions to the Rho section/)).toHaveCount(0);
        await expect(managerWizard.errorBanner()).toHaveCount(0);
        await expect(managerWizard.submitButton()).toBeEnabled();

        // The manager's own draft in the deactivated section: the same
        // "Section Closed" page the author gets, and the wizard never opens
        // (Rule 17; the restricted draft's wizard above is the control).
        await managerPage.goto(managerWizard.wizardUrl(managerDeactivated.submissionId));
        await expect(managerWizard.sectionClosedHeading()).toBeVisible({timeout: 30_000});
        await expect(managerPage.getByText(closedText)).toBeVisible();
        await expect(managerPage.locator('.pkpSteps')).toHaveCount(0);

        // Every section closed: the manager deactivates the last section
        // open to authors too; the author's "Make a Submission" is the "Not
        // Allowed" page (Rule 3).
        await openSectionsGrid(managerPage, journal.path);
        await setSectionFlag(managerPage, 'Alpha', 'isInactive', true);
        await start.goto();
        await expect(start.notAllowedHeading()).toBeVisible({timeout: 30_000});
        await expect(
            authorPage.getByText(/submissions to all sections of this journal have been deactivated or restricted/)
        ).toBeVisible();
        await expect(start.beginButton()).toHaveCount(0);

        // Control: a deactivated section reactivated opens the author's
        // start form again, that section applied unshown (Rule 4): no
        // "Section" list on the form, and the manager, who has two sections
        // open, reads the new draft's section above its step rail.
        await openSectionsGrid(managerPage, journal.path);
        await setSectionFlag(managerPage, 'Delta', 'isInactive', false);
        await start.goto();
        await expect(start.heading()).toBeVisible({timeout: 30_000});
        await start.titleReady();
        await expect(start.beginButton()).toBeVisible();
        await expect(start.fieldLegend('Section')).toHaveCount(0);
        const reopened = await beginDraft(authorPage, journal.path, `Reopened ${tag}`);
        await managerWizard.goto(reopened.submissionId);
        await expect(managerWizard.submittingToLine()).toContainText('Submitting to the Delta section.');
    });

    test('S13: suggest reviewers when asked', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const journal = await seedScratchJournal(ojsApi, tag, {staff: ['manager']});
        const {submissionId} = await seedDraft(ojsApi, tag, journal.path, journal.author);

        // Control: with the setting off (a fresh journal's default) the rail
        // has no Reviewer Suggestions step (bounded by the Review entry).
        const page = await (await asUser(journal.author)).newPage();
        const wizard = new SubmissionWizardPage(page, journal.path);
        await wizard.goto(submissionId);
        await expect(wizard.railEntry('Review')).toBeVisible();
        await expect(wizard.railEntry('Reviewer Suggestions')).toHaveCount(0);

        // The manager enables "Reviewer Suggestion at Submission" in the
        // review settings.
        const managerPage = await (await asUser(journal.manager)).newPage();
        await managerPage.goto(`/index.php/${journal.path}/management/settings/workflow`);
        await managerPage.locator('#review-button').click();
        await saveContextSettingsCheckbox(
            managerPage,
            'Allow authors to suggest potential reviewers at submission process',
            true
        );

        // The draft's wizard now shows the step before Review …
        await wizard.goto(submissionId);
        await expect(wizard.railEntry('Reviewer Suggestions')).toBeVisible({timeout: 30_000});
        const labels = await page.locator('.pkpSteps__step__label').allTextContents();
        const suggestionIndex = labels.findIndex((label) => label.includes('Reviewer Suggestions'));
        const reviewIndex = labels.findIndex((label) => /Review$/.test(label.trim()));
        expect(suggestionIndex).toBeGreaterThan(-1);
        expect(reviewIndex).toBe(suggestionIndex + 1);

        // … and the Review step gains the suggestions panel.
        await wizard.continueTo('Upload Files');
        await wizard.continueTo('Contributors');
        await wizard.continueTo('For the Editors');
        await wizard.continueTo('Reviewer Suggestions');
        await wizard.continueToReview(submissionId);
        await expect(wizard.reviewPanel('Reviewer Suggestions')).toContainText(
            'No reviewers have been suggested for this submission.'
        );
    });

    test('S16: the copyright confirmation', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s16', testInfo);
        // A journal with a copyright notice (the `copyrightNotice` passthrough).
        const journal = await seedScratchJournal(ojsApi, tag, {
            staff: ['manager'],
            settings: {copyrightNotice: `<p>Authors of ${tag} agree to the journal's copyright terms.</p>`},
        });
        const {submissionId} = await seedDraft(ojsApi, tag, journal.path, journal.author, WITH_FILE);

        const page = await (await asUser(journal.author)).newPage();
        const wizard = new SubmissionWizardPage(page, journal.path);
        await wizard.goto(submissionId);
        await walkToReview(wizard, submissionId);

        // The check passes with no banner, and a final "Confirmation"
        // section asks for the copyright agreement; Submit stays disabled
        // while the box is unticked (Rules 12, 14).
        await expect(wizard.reviewPanel('Files')).toContainText(FIXTURE_PDF_NAME);
        await expect(wizard.errorBanner()).toHaveCount(0);
        await expect(wizard.confirmationHeading()).toBeVisible();
        await expect(wizard.copyrightBox()).toBeVisible();
        await expect(wizard.copyrightBox()).not.toBeChecked();
        await expect(wizard.submitButton()).toBeDisabled();

        // Tick it, submit and confirm: "Submission complete".
        await wizard.copyrightBox().check();
        await expect(wizard.submitButton()).toBeEnabled();
        await wizard.submitAndConfirm();
        await page.getByRole('link', {name: 'Review this submission'}).click();
        await expect(page.getByRole('heading', {name: /^Workflow:/})).toBeVisible({timeout: 30_000});

        // The activity log (read on the editorial workflow screen, footnote
        // s) holds the "submission submitted" entry and a "copyright agreed"
        // entry that opens with the author's full name. The match is exact:
        // the log's User column holds the same name beside the entry.
        const managerPage = await (await asUser(journal.manager)).newPage();
        const workflow = new WorkflowPage(managerPage, journal.path);
        await workflow.gotoEditorial(submissionId);
        const log = await openActivityLog(managerPage);
        await expect(log.getByText('Article submitted', {exact: true})).toBeVisible();
        await expect(
            log.getByText(`Ada Author (${journal.author}) agreed to the copyright terms for submission.`, {
                exact: true,
            })
        ).toBeVisible();
    });

    test('S17: required metadata blocks the submit', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s17', testInfo);
        // A journal whose setup requires keywords during submission and asks
        // for subjects and a data availability statement without requiring
        // them (the `metadata` passthrough), keeps references at the fresh
        // context's "ask", and lets authors pick categories and has one
        // (`submitWithCategories`, `categories[]`).
        const journal = await seedScratchJournal(ojsApi, tag, {
            settings: {
                metadata: {keywords: 'require', subjects: 'request', dataAvailability: 'request'},
                submitWithCategories: true,
                categories: [{path: 'cata', title: 'Category A'}],
            },
        });
        const {submissionId} = await seedDraft(ojsApi, tag, journal.path, journal.author, WITH_FILE);
        const page = await (await asUser(journal.author)).newPage();
        const reference = 'A reference for the wizard scenario.';

        // Saves before the keywords are typed: on a new draft begun on the
        // start form, the reference typed on "Details" with "Keywords"
        // empty, and "Continue": the step save goes through (its answer
        // bounds the read) and no "Error" dialog opens. Reopened from My
        // Submissions, "Details" shows the title and the reference.
        const {wizard, submissionId: unkeyed} = await beginDraft(page, journal.path, 'Keywords required');
        await expect(wizard.keywordsInput()).toBeVisible();
        await wizard.referencesInput().fill(reference);
        const referenceSaved = wizard.armFieldSave(unkeyed, 'citationsRaw');
        await wizard.continueTo('Upload Files');
        expect((await referenceSaved).ok()).toBeTruthy();
        await expect(wizard.lastSavedStatus()).toContainText('Last saved', {timeout: 30_000});
        await expect(wizard.saveErrorDialog()).toHaveCount(0);
        await reopenFromMySubmissions(
            new MySubmissionsPage(page, journal.path),
            wizard,
            'Keywords required',
            unkeyed
        );
        await wizard.expectStep('Details');
        await expect(wizard.titleEditorBody()).toHaveText('Keywords required', {timeout: 30_000});
        await expect(wizard.referencesInput()).toHaveValue(reference);

        // "Details" on the complete draft shows a "Keywords" field, marked
        // required; left empty, Review shows the banner and the Details
        // panel's keywords complaint, "Submit" disabled (Rules 7, 13).
        // Asked, not required: For the Editors shows a Subjects field and
        // the Data Availability Statement, neither marked required (the
        // keywords mark is the control); both stay empty. The category
        // picker is on the same step (Rule 7).
        await wizard.goto(submissionId);
        await wizard.expectStep('Details');
        await expect(wizard.keywordsInput()).toBeVisible();
        await expect(wizard.requiredMark('titleAbstract-keywords-control-en')).toBeVisible();
        await walkToReview(wizard, submissionId, {
            onForTheEditors: async () => {
                await expect(wizard.subjectsInput()).toBeVisible();
                await expect(wizard.requiredMark('forTheEditors-subjects-control-en')).toHaveCount(0);
                await expect(wizard.dataAvailabilityEditor()).toBeVisible();
                await expect(wizard.requiredMark('forTheEditors-dataAvailability-control-en')).toHaveCount(0);
                await expect(wizard.categoriesField()).toBeVisible();
                await expect(wizard.categoryBox('Category A')).toBeVisible();
                await expect(wizard.categoryBox('Category A')).not.toBeChecked();
            },
        });
        await expect(wizard.errorBanner()).toBeVisible();
        await expect(wizard.reviewItem('Details', 'Keywords')).toContainText(FIELD_REQUIRED);
        await expect(wizard.submitButton()).toBeDisabled();

        // "Edit" the Details panel, type a keyword and return: the complaint
        // is gone and "Submit" is enabled. With the statement and the
        // subjects still empty, Review raises no complaint about either (the
        // keywords complaint above is the control).
        await wizard.editFromPanel('Details');
        await wizard.expectStep('Details');
        await wizard.addKeyword('wizard');
        await returnToReview(wizard, submissionId);
        await expect(wizard.reviewItem('Details', 'Keywords')).toContainText('wizard');
        await expect(wizard.reviewPanel('Details').getByText(FIELD_REQUIRED)).toHaveCount(0);
        await expect(wizard.reviewItem('For the Editors', 'Subjects')).toBeVisible();
        await expect(wizard.reviewItem('For the Editors', 'Data Availability Statement')).toBeVisible();
        await expect(wizard.reviewPanel('For the Editors').getByText(FIELD_REQUIRED)).toHaveCount(0);
        await expect(wizard.errorBanner()).toHaveCount(0);
        await expect(wizard.submitButton()).toBeEnabled();

        // Keywords at the install default: on the seeded journal, which asks
        // for keywords without requiring them, Details shows a "Keywords"
        // field with no required mark (the abstract's is the control), and
        // Review passes with it empty. Categories not offered to authors:
        // that journal has categories but leaves "let authors pick
        // categories" at its "No", and For the Editors shows no category
        // picker (the comments box, read on the same step, is the control
        // that it rendered).
        const seeded = await seedDraft(ojsApi, `${tag}k`, JOURNAL, 'author.alex', {section: 'ART', ...WITH_FILE});
        const alexPage = await (await asUser('author.alex')).newPage();
        const alexWizard = new SubmissionWizardPage(alexPage, JOURNAL);
        await alexWizard.goto(seeded.submissionId);
        await alexWizard.expectStep('Details');
        await expect(alexWizard.keywordsInput()).toBeVisible();
        await expect(alexWizard.requiredMark(ABSTRACT_ID)).toBeVisible();
        await expect(alexWizard.requiredMark('titleAbstract-keywords-control-en')).toHaveCount(0);
        await walkToReview(alexWizard, seeded.submissionId, {
            onForTheEditors: async () => {
                await expect(alexWizard.commentsForEditorEditor()).toBeVisible({timeout: 30_000});
                await expect(alexWizard.categoriesField()).toHaveCount(0);
                await expect(alexPage.getByText('Categories', {exact: true})).toHaveCount(0);
            },
        });
        await expect(alexWizard.reviewPanel('Files')).toContainText(FIXTURE_PDF_NAME);
        await expect(alexWizard.errorBanner()).toHaveCount(0);
        await expect(alexWizard.submitButton()).toBeEnabled();

        // Switched on, not requested; no category: a second scratch journal
        // switches subjects on with "Do not request…" chosen (`enable`) and
        // lets authors pick categories but has none: For the Editors shows
        // neither (the comments box is the control; the first journal's step
        // above showed both). Control: its keywords item is switched off, so
        // Details shows no "Keywords" field (the Title editor is the control
        // that the step rendered), and Review passes without one.
        const off = await seedScratchJournal(ojsApi, `${tag}o`, {
            settings: {metadata: {keywords: 'off', subjects: 'enable'}, submitWithCategories: true},
        });
        const offDraft = await seedDraft(ojsApi, `${tag}o`, off.path, off.author, WITH_FILE);
        const offPage = await (await asUser(off.author)).newPage();
        const offWizard = new SubmissionWizardPage(offPage, off.path);
        await offWizard.goto(offDraft.submissionId);
        await offWizard.expectStep('Details');
        await expect(offWizard.titleEditorBody()).toBeVisible();
        await expect(offWizard.keywordsInput()).toHaveCount(0);
        await expect(offPage.getByText('Keywords', {exact: true})).toHaveCount(0);
        await walkToReview(offWizard, offDraft.submissionId, {
            onForTheEditors: async () => {
                await expect(offWizard.commentsForEditorEditor()).toBeVisible({timeout: 30_000});
                await expect(offWizard.subjectsInput()).toHaveCount(0);
                await expect(offPage.getByText('Subjects', {exact: true})).toHaveCount(0);
                await expect(offWizard.categoriesField()).toHaveCount(0);
                await expect(offPage.getByText('Categories', {exact: true})).toHaveCount(0);
            },
        });
        await expect(offWizard.reviewPanel('Files')).toContainText(FIXTURE_PDF_NAME);
        await expect(offWizard.errorBanner()).toHaveCount(0);
        await expect(offWizard.submitButton()).toBeEnabled();
    });
});
