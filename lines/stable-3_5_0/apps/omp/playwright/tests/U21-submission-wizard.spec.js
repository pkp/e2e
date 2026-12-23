// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U21-submission-wizard.spec.js
 *
 * Submission wizard — the OMP suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on a press, in the press's words (press,
 * monograph, "Submission Type", "Cover Note to Editor", "Series editor"):
 * the common scenarios 1–11, 16 and 17, the journal-and-press 13, the
 * press's own 14 and 18, and the press's half of 12, the absence of any
 * section (OMP1).
 * Spec: lines/stable-3_5_0/docs/specs/U21-submission-wizard.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - 🐞 A4, A6, A7, A18, A19, A24, A25, A29, OMP2, OMP4;
 *   ❓ A2, A9, A15, OMP5.
 *
 * Seeding: scenario endpoints only. Drafts (`submitted: false`) on the
 * read-only seeded press for the author-only flows; scratch presses with
 * throwaway accounts wherever a setting differs from the install default or
 * a mailbox is read (A8: every mail is picked by a throwaway recipient). A
 * draft that only has to be complete is seeded with its file. A second or
 * third contributor is added on "Contributors" (no seed key adds one). On
 * screen, as the spec's footnote s says: the switches of S7, S8, S9, S13 and
 * S18, and each draft's series. S11's editors are seeded with their series
 * and category (`users[].series`, `users[].categories`), S10's three
 * "Submission Confirmation" settings one press each.
 * S3 runs on the page's own clock, moved instead of waited out; S6 holds the
 * submission check's request while "Submit" is pressed. S11's French half
 * runs under `/fr_CA/`, the walk in the words of `FR`.
 *
 * Every absence is read settled and paired with a positive control taken the
 * same way (M4, M6). Waits are web-first or on the answer of the request a
 * press sends (A5). Drafts are reopened only through My Submissions'
 * "Complete submission" where the step they reopen on matters.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    STEPS,
    FR,
    CONTROLS,
    startUrl,
    wizardUrl,
    footer,
    submitButton,
    submittingToLine,
    submissionLine,
    railEntry,
    railButton,
    backButton,
    backTo,
    expectStep,
    gotoStep,
    expectWizardOpen,
    fillStartForm,
    beginSubmission,
    beginButton,
    submissionIdOf,
    fieldErrors,
    startTitleError,
    startTitleBody,
    startChecklistBox,
    startPrivacyBox,
    pressBeginSubmissionRefused,
    pageNotice,
    categoriesField,
    seriesRadio,
    continueTo,
    continueUntil,
    stepSave,
    watchSaving,
    savingSeen,
    uploadWizardFile,
    openReview,
    checkingOverlay,
    openReviewHoldingCheck,
    pressSubmitRefused,
    problemsBanner,
    reviewPanel,
    confirmationHeading,
    copyrightCheckbox,
    fillRichText,
    richTextBody,
    wizardField,
    wizardFieldLabel,
    reviewItem,
    startFormLegend,
    referencesBox,
    saveErrorDialog,
    addKeyword,
    contributorRows,
    openContributorEdit,
    contributorInput,
    contributorCountry,
    contributorAffiliations,
    contributorVolumeEditorBox,
    saveContributorEdit,
    closeContributorEdit,
    addContributor,
    confirmSubmit,
    completeHeading,
    completeAndSubmitDraft,
    saveForLater,
    cancelDraft,
    openChangeSettings,
    setSeriesClosedToAuthors,
    deactivateSeries,
    openMakeSubmissionPluginRow,
} = require('../pages/SubmissionWizardPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {closeTab} = require('../../../../shared/playwright/support/tabs.js');

const PK = 'publicknowledge';
const PK_PREFIX = '/en';

const WORK_TYPES = {
    monograph: 'Monograph: Authors are associated with the book as a whole.',
    editedVolume: 'Edited Volume: Authors are associated with their own chapter.',
};

const ACK_SUBJECT = 'Thank you for your submission';
const COAUTHOR_ACK_SUBJECT = 'Submission confirmation';
const NEEDS_EDITOR_SUBJECT = 'needs an editor to be assigned';
const ASSIGNED_SUBJECT = 'You have been assigned as an editor on a submission';
const RESUME_SUBJECT = 'Resume your submission';
const NEEDS_EDITOR_TASK = 'A new monograph has been submitted to which an editor needs to be assigned.';
/** The press's comments box, its discussion and its email share one title. */
const EDITOR_NOTE = 'Cover Note to Editor';
/** The same titles and subjects with the interface in French. */
const FRENCH = {
    editorNote: 'Note de couverture pour le rédacteur en chef',
    ack: 'Accusé de réception de la soumission',
    needsEditor: 'Un-e rédacteur-trice doit être assigné-e à la nouvelle soumission',
    assigned: 'Travail éditorial',
};
/** The Submission stage's discussion list. */
const DISCUSSIONS = 'Pre-Review Discussions';
const SUBMITTED_LOG_LINE = 'Initial submission completed.';
const PROBLEMS = 'There are one or more problems that need to be fixed before you can submit.';
const NO_MANUSCRIPT = 'You must upload at least one Book Manuscript file.';
const REQUIRED = 'This field is required.';
const START_NEW = 'Start A New Submission';

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A whole text, however its whitespace is laid out. */
const wholeText = (text) => new RegExp(`^\\s*${escapeRegExp(text).replace(/ /g, '\\s+')}\\s*$`);

/** Parallel-safe unique tag: single alphanumeric token, ≤32 chars. */
function makeTag(testInfo, scenarioKey) {
    const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    return `${scenarioKey}ompw${testInfo.parallelIndex}${rand}`;
}

/** The role keys of an account named after its role; any other key gives its own `roles`. */
const ROLES = {
    manager: ['manager'],
    editor: ['editor'],
    productionEditor: ['productionEditor'],
    seriesEditor: ['sectionEditor'],
    author: ['author'],
    author2: ['author'],
    translator: ['translator'],
    volumeEditor: ['volumeEditor'],
    reader: ['reader'],
    reader2: ['reader'],
};

/**
 * Seed a scratch press whose path is the tag, with throwaway users
 * (usernames prefixed by the tag so their mail.test addresses are unique
 * per run) and any context passthrough keys (`settings`) the scenario's
 * given names; `userExtras` adds per-account keys (`affiliation`, `series`,
 * `roles`, …). Returns {path, name, users: {key: {username, email, name}}}.
 */
async function seedPress(ompApi, tag, userKeys, {settings = {}, context = {}, userExtras = {}} = {}) {
    const users = {};
    const specs = userKeys.map((key) => {
        const username = `${tag}${key}`;
        const givenName = `U21${key}`;
        users[key] = {username, email: `${username}@mail.test`, name: `${givenName} Tester`};
        return {
            username,
            givenName,
            familyName: 'Tester',
            email: `${username}@mail.test`,
            roles: ROLES[key],
            ...(userExtras[key] || {}),
        };
    });
    const name = `U21 Press ${tag}`;
    await ompApi.createContext({
        tag,
        context: {name: {en: name}, ...context},
        users: specs,
        ...settings,
    });
    return {path: tag, name, users};
}

/** Seed a wizard-resumable draft titled "Submission {tag}"; returns the scenario response. */
async function seedDraft(ompApi, tag, {context = PK, submitter = 'author.alex', ...rest} = {}) {
    return ompApi.createSubmission({
        tag,
        context,
        submitter,
        submitted: false,
        ...rest,
    });
}

/** Open a draft's wizard by its address. */
async function openDraft(page, contextPath, submissionId, options = {}) {
    await page.goto(wizardUrl(contextPath, submissionId, options));
    await expectWizardOpen(page);
}

/**
 * Open My Submissions from the sidebar and press the draft's "Complete
 * submission"; the wizard opens on that draft.
 */
async function reopenFromMySubmissions(mySub, draftTag, submissionId) {
    await mySub.openView('Active submissions');
    const row = await mySub.findRowByTag(draftTag);
    await mySub.completeSubmissionButton(row).click();
    await expectWizardOpen(mySub.page);
    expect(submissionIdOf(mySub.page)).toBe(submissionId);
}

/** The Saved for Later screen's link back into the wizard. */
function resumeLinkOf(page, submissionId) {
    return page.locator(`a[href*="/submission?id=${submissionId}"]`);
}

/**
 * As the press manager of a scratch press, tick or untick the workflow
 * settings' "Disable Submissions" box (Settings → Workflow → Submission).
 */
async function setDisableSubmissions(page, contextPath, disabled) {
    await page.goto(`/index.php/${contextPath}/management/settings/workflow`);
    const checkbox = page.getByRole('checkbox', {name: 'Disable Submissions'});
    await expect(checkbox).toBeVisible({timeout: 20_000});
    await checkbox.setChecked(disabled);
    const saved = page.waitForResponse(
        (r) => r.url().includes('/api/v1/contexts/') && r.ok()
    );
    await page.getByRole('button', {name: 'Save', exact: true}).click();
    await saved;
}

/**
 * In a second tab of the given browser context, sign out through the user
 * menu's "Logout" and sign back in on the Login page (scenario 1's other
 * tab): the session, and with it the form token, is renewed, while the
 * first tab keeps the page it had. The tab is closed afterwards.
 */
async function signOutAndBackIn(context, username) {
    const tab = await context.newPage();
    await tab.goto(`/index.php/${PK}${PK_PREFIX}/dashboard/mySubmissions`);
    const userNav = tab.locator('[data-cy="app-user-nav"]').last();
    await userNav.locator('> button').click();
    await userNav.locator('nav').getByRole('link', {name: 'Logout', exact: true}).click();
    await tab.waitForURL(/\/login/, {waitUntil: 'commit', timeout: 30_000});
    const login = new LoginPage(tab);
    await login.expectForm();
    await login.signIn(username, getPassword(username));
    await expect(tab).not.toHaveURL(/\/login/);
    await closeTab(tab);
}

/** A contributor of a scenario 10 draft, for `addContributor`. */
const coauthor = (tag, email) => ({givenName: `Coauthor${tag}`, email});

/** The addresses a mail goes to, sorted. */
const addresses = (list) => (list || []).map((r) => r.Address).sort();

/** A mail's text, its markup dropped and its whitespace folded. */
const mailText = (full) =>
    (full.HTML || full.Text || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ');

test.describe('Submission wizard (U21)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(300_000));

    test('S1: start a submission from the dashboard sidebar', async ({ompApi, asUser, browser, baseURL}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s1');
        const alexContext = await asUser('author.alex');
        const page = await alexContext.newPage();

        // The start screen: the sidebar offers "Start A New Submission"
        // (Rule 1), which opens the "Make a Submission" start form; a press
        // asks for the Submission Type in place of a section (OMP1).
        await page.goto(`/index.php/${PK}${PK_PREFIX}/dashboard/mySubmissions`);
        const mySub = new MySubmissionsPage(page, PK);
        const startNew = async () => {
            await mySub.startNewSubmissionLink().click();
            await page.waitForURL((url) => /\/submission$/.test(url.pathname) && !url.searchParams.has('id'), {
                waitUntil: 'commit',
                timeout: 30_000,
            });
        };
        await startNew();
        await fillStartForm(page, {title: `Wizard start ${tag}`});

        // Leaving with a title typed: My Submissions opens from the sidebar
        // with nothing asked on the way out (Rule 4): no browser leave
        // question (one would hold the page on the start form) and no window
        // over the list; the list's own heading bounds the read.
        const asked = [];
        const onDialog = async (dialog) => {
            asked.push(dialog.type());
            await dialog.accept();
        };
        page.on('dialog', onDialog);
        await mySub.openView('Active submissions');
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/);
        await expect(mySub.startNewSubmissionLink()).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        expect(asked, 'no question on leaving the start form').toEqual([]);
        page.off('dialog', onDialog);

        // "Begin Submission": the form filled the same way again; the wizard
        // opens on "Details", the new submission's number above the heading
        // (Rules 5, 7).
        await startNew();
        const id = await beginSubmission(page, {title: `Wizard start ${tag}`});
        expect(id).toBeGreaterThan(0);
        await expect(submissionLine(page)).toHaveText(new RegExp(`^\\s*${id}\\b`));
        await expect(page.getByRole('heading', {name: 'Make a Submission: Details'})).toBeVisible();

        // Signed in afresh in another tab: from My Submissions (A29), the
        // form filled with Signed in elsewhere; a second tab of the same
        // browser signs out and back in, which renews the form token; back
        // on the first tab "Begin Submission" is refused (Rule 5a): 403, the
        // notice, and the form stays as filled.
        const elsewhere = `Signed in elsewhere ${tag}`;
        await mySub.openView('Active submissions');
        await startNew();
        await fillStartForm(page, {title: elsewhere});
        await signOutAndBackIn(alexContext, 'author.alex');
        const refused = await pressBeginSubmissionRefused(page);
        expect(refused.status(), 'Begin Submission refused with the old form token').toBe(403);
        await expect(
            pageNotice(
                page,
                'The form could not be submitted. You may have been logged out. Please reload the page and try again.'
            )
        ).toBeVisible();
        await expect(page).not.toHaveURL(/[?&]id=\d+/);
        await expect(page.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible();
        await expect(await startTitleBody(page)).toHaveText(elsewhere);
        await expect(startChecklistBox(page)).toBeChecked();
        await expect(startPrivacyBox(page)).toBeChecked();
        // Reload: the form is empty (the box is read once its editor is
        // ready, the unticked boxes the same way as the ticked ones above).
        await page.reload();
        await expect(page.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible({timeout: 20_000});
        await expect(await startTitleBody(page)).toHaveText('');
        await expect(startChecklistBox(page)).not.toBeChecked();
        await expect(startPrivacyBox(page)).not.toBeChecked();
        // My Submissions lists no draft titled Signed in elsewhere: the
        // search for the tag lists this test's first draft (the positive
        // control, from the same answer) and nothing else.
        await mySub.openView('Active submissions');
        const started = await mySub.findRowByTag(tag);
        await expect(started).toContainText(`Wizard start ${tag}`);
        await expect(mySub.row(tag)).toHaveCount(1);
        await expect(mySub.row(elsewhere)).toHaveCount(0);

        // A required field left empty: "Begin Submission" on the empty form
        // puts the reason under "Title", and the start form stays.
        await startNew();
        await expect(await startTitleBody(page)).toHaveText('');
        await beginButton(page).click();
        await expect(startTitleError(page)).toHaveText(wholeText(REQUIRED));
        await expect(beginButton(page)).toBeVisible();
        await expect(page).not.toHaveURL(/[?&]id=\d+/);

        // No affiliation: a throwaway Author (the seeder creates the account
        // with none) starts a draft the same way: the wizard opens on
        // "Details", and "Contributors" already lists them as the primary
        // contact (Rule 5). The press has the "Make a Submission" block in
        // its sidebar, for the next bullet.
        const press = await seedPress(ompApi, tag, ['author'], {
            settings: {
                plugins: {makesubmissionblockplugin: {enabled: true}},
                sidebar: ['makesubmissionblockplugin'],
            },
        });
        const author = press.users.author;
        const bare = await (await asUser(author.username)).newPage();
        await bare.goto(startUrl(press.path));
        await beginSubmission(bare, {title: `Submission ${tag}b`});
        await continueUntil(bare, STEPS.contributors);
        const row = contributorRows(bare).filter({hasText: author.name});
        await expect(row).toBeVisible({timeout: 20_000});
        await expect(row.locator('.pkpBadge').filter({hasText: 'Primary Contact'})).toBeVisible();
        await expect(contributorRows(bare)).toHaveCount(1);

        // The reader site's block: a signed-out visitor presses its link on
        // the press's home: the submissions information page opens.
        const visitorContext = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
        try {
            const visitor = await visitorContext.newPage();
            await visitor.goto(`/index.php/${press.path}`);
            await visitor
                .locator('.block_make_submission')
                .getByRole('link', {name: 'Make a Submission', exact: true})
                .click();
            await visitor.waitForURL(/\/about\/submissions$/, {timeout: 30_000});
            await expect(visitor.getByRole('heading', {level: 1, name: 'Submissions', exact: true})).toBeVisible();
        } finally {
            await visitorContext.close();
        }

        // Control: on the seeded press, whose block was never touched, the
        // Press Manager's plugins list has the "Make a Submission" block,
        // switched off.
        const maya = await (await asUser('manager.maya')).newPage();
        const plugin = await openMakeSubmissionPluginRow(maya, PK, {localePrefix: PK_PREFIX});
        await expect(plugin).toContainText('"Make a Submission" Block');
        await expect(plugin.locator('input[type="checkbox"]')).not.toBeChecked();
    });

    test('S2: fill every step and submit; the acknowledgement arrives', async ({ompApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s2');
        const press = await seedPress(ompApi, tag, ['author', 'manager']);
        const author = press.users.author;
        const own = {context: press.path, submitter: author.username};
        const first = await seedDraft(ompApi, tag, own);
        const second = await seedDraft(ompApi, `${tag}b`, own);
        const third = await seedDraft(ompApi, `${tag}c`, own);

        const page = await (await asUser(author.username)).newPage();
        const mySub = new MySubmissionsPage(page, press.path);
        await openDraft(page, press.path, first.submissionId);

        // Details: the title arrives pre-filled (a press demands no
        // abstract, OMP1). Upload Files: one file.
        await expectStep(page, STEPS.details);
        await expect(richTextBody(page, CONTROLS.title)).toHaveText(`Submission ${tag}`);
        await continueTo(page, STEPS.files);
        await uploadWizardFile(page, `ms-${tag}.txt`);
        const filesHash = new URL(page.url()).hash;
        expect(filesHash, 'each step has its own "#…" part').toMatch(/^#./);
        const filesHashRe = new RegExp(`${escapeRegExp(filesHash)}$`);
        await continueTo(page, STEPS.contributors);

        // "Back" and the step rail (Rule 8): from "Contributors", "Back"
        // shows "Upload Files" again, named in the tab title, the address's
        // "#…" part changing with the step; once more, "Details", which
        // offers no "Back" (its "Continue", read the same way, is the
        // positive control).
        await expect(page).not.toHaveURL(filesHashRe);
        await backTo(page, STEPS.files);
        await expect(page).toHaveTitle(/^Make a Submission: Upload Files\b/);
        await expect(page).toHaveURL(filesHashRe);
        await backTo(page, STEPS.details);
        await expect(page).not.toHaveURL(filesHashRe);
        await expect(footer(page).getByRole('button', {name: 'Continue', exact: true})).toBeVisible();
        await expect(backButton(page)).toHaveCount(0);

        // In the rail, "Upload Files", already reached, is a button and
        // reopens directly; "Review", not yet reached, is plain text, and
        // pressing it changes nothing.
        await expect(railButton(page, /Upload Files\s*$/)).toHaveCount(1);
        await expect(railEntry(page, /Review\s*$/)).toBeVisible();
        await expect(railButton(page, /Review\s*$/)).toHaveCount(0);
        await railEntry(page, /Review\s*$/).click();
        await expectStep(page, STEPS.details);
        await gotoStep(page, STEPS.files);
        await expect(page).toHaveURL(filesHashRe);

        // Contributors already lists you; For the Editors is passed as it is.
        await continueTo(page, STEPS.contributors);
        await expect(contributorRows(page)).toHaveCount(1);
        await expect(contributorRows(page).filter({hasText: author.name})).toBeVisible();
        await continueTo(page, STEPS.editors);

        // Review: the check clears with no banner, and with no copyright
        // notice on this press there is no "Confirmation" section (scenario
        // 16's control; the Files panel is the positive control). The dialog
        // names the submission and the press.
        await openReview(page);
        await expect(reviewPanel(page, 'Files').getByRole('heading', {name: 'Files'})).toBeVisible();
        await expect(problemsBanner(page)).toHaveCount(0);
        await expect(confirmationHeading(page)).toHaveCount(0);
        await expect(copyrightCheckbox(page)).toHaveCount(0);
        await confirmSubmit(page, {
            question:
                `The submission, Submission ${tag}, will be submitted to ${press.name} for editorial review. ` +
                'Are you sure you want to complete this submission?',
        });
        await expect(page.getByRole('link', {name: 'Review this submission'})).toBeVisible();
        await expect(page.getByRole('link', {name: 'Create a new submission'})).toBeVisible();
        await expect(page.getByRole('link', {name: 'Return to your dashboard'})).toBeVisible();

        // Mailbox: the acknowledgement (Side effects).
        await pkpMail.find({to: author.email, subject: ACK_SUBJECT, contains: `Submission ${tag}`, timeoutMs: 30_000});

        // "Review this submission" opens the submission's workflow.
        await page.getByRole('link', {name: 'Review this submission'}).click();
        await new WorkflowPage(page, press.path).expectOpen(first.submissionId);

        // The activity log, read by the Press Manager on the workflow.
        const managerPage = await (await asUser(press.users.manager.username)).newPage();
        const workflow = new WorkflowPage(managerPage, press.path);
        await workflow.gotoEditorial(first.submissionId);
        await workflow.openActivityLog();
        await expect(workflow.activityLogRow(SUBMITTED_LOG_LINE)).toHaveCount(1);

        // The wizard address after submitting answers "Submission complete"
        // with no "Cancel" (Rules 6, 15, 16). Control: the third draft, not
        // submitted, answers its address with the wizard and "Cancel" in its
        // footer.
        await page.goto(wizardUrl(press.path, first.submissionId));
        await expect(completeHeading(page)).toBeVisible({timeout: 20_000});
        await expect(page.locator('#cancelSubmission')).toHaveCount(0);
        await openDraft(page, press.path, third.submissionId);
        await expect(footer(page).locator('#cancelSubmission')).toBeVisible();

        // "Back" saves (Rule 9): on the second draft (no series, so no
        // editor), a note typed in "Cover Note to Editor" and "Back" pressed
        // straight after: the footer flashes "Saving" and reads "Last
        // saved…" again; reopened from My Submissions, the box holds it.
        const note = 'Please note the data set is under embargo.';
        await openDraft(page, press.path, second.submissionId);
        await continueTo(page, STEPS.files);
        await uploadWizardFile(page, `ms-${tag}b.txt`);
        await continueUntil(page, STEPS.editors);
        await expect(wizardField(page, new RegExp(`^${EDITOR_NOTE}`))).toBeVisible();
        await watchSaving(page);
        const savedByBack = stepSave(page);
        await fillRichText(page, CONTROLS.editorNote, 'A first note.');
        await backTo(page, STEPS.contributors);
        await savedByBack;
        await expect.poll(() => savingSeen(page), {message: 'the footer flashed "Saving"'}).toBeGreaterThan(0);
        await expect(footer(page)).toContainText(/Last saved/);
        await reopenFromMySubmissions(mySub, `${tag}b`, second.submissionId);
        await continueUntil(page, STEPS.editors);
        await expect(richTextBody(page, CONTROLS.editorNote)).toHaveText('A first note.');

        // The browser's Back button saves: the text replaced and the
        // browser's own Back pressed straight after.
        await watchSaving(page);
        const savedByBrowser = stepSave(page);
        await fillRichText(page, CONTROLS.editorNote, note);
        await page.goBack();
        await expectStep(page, STEPS.contributors);
        await savedByBrowser;
        await expect.poll(() => savingSeen(page), {message: 'the footer flashed "Saving"'}).toBeGreaterThan(0);
        await expect(footer(page)).toContainText(/Last saved/);
        await reopenFromMySubmissions(mySub, `${tag}b`, second.submissionId);
        await continueUntil(page, STEPS.editors);
        await expect(richTextBody(page, CONTROLS.editorNote)).toHaveText(note);

        // The comments box: submitted, the workflow shows the comment as a
        // discussion titled as the box is, the author its only participant,
        // and a copy under the same title reaches their mailbox alone.
        await openReview(page);
        await expect(problemsBanner(page)).toHaveCount(0);
        await confirmSubmit(page);
        await page.getByRole('link', {name: 'Review this submission'}).click();
        const discussions = new DiscussionList(page, press.path, {heading: DISCUSSIONS});
        await discussions.expectOpen();
        await discussions.expectNames([EDITOR_NOTE]);
        await discussions.expectRow(EDITOR_NOTE, {from: author.username});
        const discussion = await discussions.openDiscussion(EDITOR_NOTE);
        await discussion.expectParticipants([[author.name, author.username]]);
        await expect(discussion.messageRow(note)).toHaveCount(1);
        const copy = await pkpMail.find({
            to: author.email,
            subject: EDITOR_NOTE,
            contains: 'under embargo',
            timeoutMs: 30_000,
        });
        expect(addresses(copy.To)).toEqual([author.email]);
    });

    test('S3: save for later and resume from the emailed link', async ({ompApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s3');
        const press = await seedPress(ompApi, tag, ['author']);
        const author = press.users.author;
        const own = {context: press.path, submitter: author.username};
        const seeded = await seedDraft(ompApi, tag, own);
        const second = await seedDraft(ompApi, `${tag}b`, own);
        const third = await seedDraft(ompApi, `${tag}c`, own);

        const page = await (await asUser(author.username)).newPage();
        // The wizard's autosave clock is the page's own: its timer saves
        // when a minute has passed since the last save. Install the browser
        // clock before the wizard loads so the minute can be handed to the
        // page instead of waited out (A5: no sleeps).
        await page.clock.install();
        await openDraft(page, press.path, seeded.submissionId);
        await expectStep(page, STEPS.details);

        // Every step save the page sends is noted with the phase it was sent
        // in, and every "Saving" the footer shows is counted by an observer
        // in the page (the page's clock drives neither).
        const writes = [];
        let phase = 'title';
        const onRequest = (r) => {
            if (/\/publications\/\d+(\?|$)/.test(r.url()) && ['POST', 'PUT'].includes(r.method())) {
                writes.push(phase);
            }
        };
        page.on('request', onRequest);

        // Autosave: type the title and stop. As the minute since the wizard
        // opened passes, the wizard saves on its own timer (Rule 9): the
        // footer flashes "Saving", then ticks "Last saved {n} seconds ago".
        // Nothing is pressed. The line above the rail names the draft anew.
        await watchSaving(page);
        await fillRichText(page, CONTROLS.title, 'Autosave check');
        const saved = stepSave(page);
        await page.clock.fastForward(61_000);
        await page.clock.fastForward(1_000);
        await saved;
        await expect.poll(() => savingSeen(page), {timeout: 15_000}).toBeGreaterThan(0);
        await expect(footer(page)).toContainText(/Last saved \d+ seconds? ago/);
        await expect(submissionLine(page)).toHaveText(
            new RegExp(`^\\s*${seeded.submissionId}\\s*/\\s*Tester\\s*/\\s*Autosave check\\s*$`)
        );
        expect(writes).toEqual(['title']);

        // A change typed between saves: the timer's minute counts from the
        // last save, not from the end of the typing. Move the page's clock
        // until the footer reads "Last saved 40 seconds ago", then type in
        // the abstract and stop.
        phase = 'between';
        await watchSaving(page);
        await page.clock.fastForward(39_000);
        await expect(footer(page)).toContainText(/Last saved 4\d seconds ago/);
        await fillRichText(page, CONTROLS.abstract, 'Typed between saves.');
        expect(writes, 'typing alone sends nothing').toEqual(['title']);
        // About 20 seconds after the typing the change goes out. The wait is
        // bounded at 15 s of real time, so a save timed a full minute from
        // the typing (40 s of the page's clock still to go) could not arrive
        // inside it.
        const between = stepSave(page, {timeout: 15_000});
        await page.clock.fastForward(20_000);
        await page.clock.fastForward(1_000);
        await between;
        await expect.poll(() => savingSeen(page), {timeout: 15_000}).toBeGreaterThan(0);
        await expect(footer(page)).toContainText(/Last saved \d+ seconds? ago/);
        expect(writes).toEqual(['title', 'between']);

        // Then leave the step untouched: the footer passes "Last saved 1
        // minute ago" again (two more turns of the timer after it) without
        // flashing "Saving" and with no save sent. Positive control taken
        // the same way: one more change typed afterwards goes out on the
        // timer's next turns, counted by the same listener and observer.
        phase = 'untouched';
        await watchSaving(page);
        await page.clock.fastForward(61_000);
        await page.clock.fastForward(1_000);
        await page.clock.fastForward(1_000);
        await expect(footer(page)).toContainText('Last saved 1 minute ago');
        expect(await savingSeen(page)).toBe(0);
        expect(writes).toEqual(['title', 'between']);
        phase = 'control';
        const control = stepSave(page, {timeout: 15_000});
        await fillRichText(page, CONTROLS.abstract, 'Typed between saves, again.');
        await page.clock.fastForward(1_000);
        await page.clock.fastForward(1_000);
        await control;
        await expect.poll(() => savingSeen(page), {timeout: 15_000}).toBeGreaterThan(0);
        expect(writes).toEqual(['title', 'between', 'control']);
        page.off('request', onRequest);

        // "Save for Later": the link back into the wizard, labelled with the
        // author's family name and the title, and the note about the copy
        // (Rule 10).
        await saveForLater(page);
        const resumeLink = resumeLinkOf(page, seeded.submissionId);
        await expect(resumeLink).toHaveText(wholeText('Tester — Autosave check'));
        await expect(
            page.getByText(`We have emailed a copy of this link to you at ${author.email}.`)
        ).toBeVisible();

        // Mailbox: the email with that link.
        const message = await pkpMail.find({to: author.email, subject: RESUME_SUBJECT, timeoutMs: 30_000});
        const full = await pkpMail.fullMessage(message.ID);
        const match = /href="([^"]*\/submission\?id=\d+[^"]*)"/.exec(full.HTML || '');
        expect(match, 'the saved-for-later email carries the wizard link').toBeTruthy();
        const link = /** @type {RegExpExecArray} */ (match)[1].replace(/&amp;/g, '&');
        expect(new URL(link).searchParams.get('id')).toBe(String(seeded.submissionId));

        // Signed out, the emailed link shows the Login page (Actors).
        await page.goto(`/index.php/${press.path}/login/signOut`);
        await page.waitForURL((url) => !url.pathname.endsWith('/signOut'), {
            waitUntil: 'commit',
            timeout: 15_000,
        });
        await page.goto(link);
        await expect(page.locator('form#login')).toBeVisible({timeout: 20_000});
        await expect(page.locator('.pkpSteps__buttons')).toHaveCount(0);

        // Resume: sign in and follow the link: the wizard reopens on
        // "Details", the furthest step the draft had reached.
        await new LoginPage(page).signIn(author.username, getPassword(author.username));
        await page.goto(link);
        await expectWizardOpen(page);
        await expectStep(page, STEPS.details);
        await expect(richTextBody(page, CONTROLS.title)).toHaveText('Autosave check');

        // Saved from an earlier step (Rule 6a): a second, fresh draft is
        // walked by "Continue" to "Review", "Details" reopened from the rail
        // and "Save for Later" pressed there. My Submissions reopens it on
        // "Review", the furthest step reached; saved again from "Upload
        // Files" in that visit, it reopens on "Review" again.
        const mySub = new MySubmissionsPage(page, press.path);
        await openDraft(page, press.path, second.submissionId);
        await continueUntil(page, STEPS.editors);
        await openReview(page);
        await gotoStep(page, STEPS.details);
        await saveForLater(page);
        await reopenFromMySubmissions(mySub, `${tag}b`, second.submissionId);
        await expectStep(page, STEPS.review);
        await gotoStep(page, STEPS.files);
        await saveForLater(page);
        await reopenFromMySubmissions(mySub, `${tag}b`, second.submissionId);
        await expectStep(page, STEPS.review);

        // Control: a third draft, moved to "Upload Files" by "Continue" and
        // never saved for later, reopens from My Submissions at "Details"
        // (Rule 6).
        await openDraft(page, press.path, third.submissionId);
        await continueTo(page, STEPS.files);
        await reopenFromMySubmissions(mySub, `${tag}c`, third.submissionId);
        await expectStep(page, STEPS.details);
    });

    test('S4: cancel a draft; a manager cancels another author\'s; an assigned series editor gets no Cancel', async ({ompApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s4');
        const press = await seedPress(ompApi, tag, ['author', 'manager', 'seriesEditor']);
        const author = press.users.author;
        const manager = press.users.manager;
        const own = await seedDraft(ompApi, tag, {
            context: press.path,
            submitter: author.username,
        });
        // The manager's and the Series Editor's draft: the editor is
        // assigned as a participant (the given the tooling builds: the
        // same row the Participants panel's "Assign Participant" writes).
        const other = await seedDraft(ompApi, `${tag}b`, {
            context: press.path,
            submitter: author.username,
            participants: [{username: press.users.seriesEditor.username, role: 'sectionEditor'}],
        });
        const spare = await seedDraft(ompApi, `${tag}c`, {
            context: press.path,
            submitter: author.username,
        });
        const ownUrl = wizardUrl(press.path, own.submissionId);
        const otherUrl = wizardUrl(press.path, other.submissionId);

        // Control: the assigned Series Editor gets the wizard — Save for
        // Later and Continue offered — but no "Cancel" (Rule 16).
        const editorPage = await (await asUser(press.users.seriesEditor.username)).newPage();
        await editorPage.goto(otherUrl);
        await expectWizardOpen(editorPage);
        await expect(
            footer(editorPage).getByRole('button', {name: 'Continue', exact: true})
        ).toBeVisible();
        await expect(
            footer(editorPage).getByRole('button', {name: 'Save for Later', exact: true})
        ).toBeVisible();
        await expect(editorPage.locator('#cancelSubmission')).toHaveCount(0);

        // The submitting author cancels their own draft: warning dialog,
        // then the "Submission cancelled" screen with its two links
        // (Rule 16, scenario 4).
        const page = await (await asUser(author.username)).newPage();
        await page.goto(ownUrl);
        await expectWizardOpen(page);
        // (Positive control for the bare 404 below: the wizard page comes
        // dressed in the press's design — stylesheets and the page
        // heading — read the same way there.)
        await expect(page.locator('link[rel="stylesheet"]').first()).toBeAttached();
        await expect(page.getByRole('heading', {level: 1}).first()).toBeVisible();
        await cancelDraft(page);
        await expect(page.getByRole('link', {name: 'Create a new submission'})).toBeVisible();
        await expect(page.getByRole('link', {name: 'Return to your dashboard'})).toBeVisible();

        // The draft is gone from My Submissions: the author's "Active
        // submissions" view counts the two drafts left and lists them
        // (positive control, read the same way), and no row carries the
        // cancelled draft's title.
        const mySub = new MySubmissionsPage(page, press.path);
        await mySub.goto();
        await mySub.expectViewHeading('Active submissions', 2);
        await expect(mySub.row(`Submission ${tag}b`)).toBeVisible();
        await expect(mySub.row(`Submission ${tag}c`)).toBeVisible();
        await expect(mySub.row(new RegExp(`Submission ${tag}(?![a-z0-9])`))).toHaveCount(0);

        // The deleted draft's wizard address, noted before cancelling, now
        // answers only a bare page-not-found error without the press's
        // design: the whole page is the one line "404 Not Found", no
        // stylesheet, no tab title (Rule 16; the wizard page above is the
        // control).
        const response = await page.goto(ownUrl);
        expect(response.status()).toBe(404);
        await expect(page.locator('body')).toHaveText('404 Not Found');
        await expect(page.getByRole('heading', {name: '404 Not Found'})).toBeVisible();
        await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0);
        await expect(page).toHaveTitle('');

        // The Press Manager on another author's draft: the footer offers
        // "Cancel"; confirming lands on "Submission cancelled".
        const managerPage = await (await asUser(manager.username)).newPage();
        await managerPage.goto(otherUrl);
        await expectWizardOpen(managerPage);
        await expect(footer(managerPage).locator('#cancelSubmission')).toBeVisible();
        await cancelDraft(managerPage);

        // Mailboxes: no email arrives on either cancel, in the author's
        // mailbox or the manager's. Positive control taken the same way:
        // the author's "Save for Later" on the spare draft, whose email is
        // sent after both cancels, so it bounds the silence.
        await page.goto(wizardUrl(press.path, spare.submissionId));
        await expectWizardOpen(page);
        await saveForLater(page);
        await pkpMail.find({to: author.email, subject: 'Resume your submission', timeoutMs: 30_000});
        expect(await pkpMail.count({to: author.email})).toBe(1);
        expect(await pkpMail.count({to: manager.email})).toBe(0);
    });

    test('S5: change the submission settings midway (work type and language — OMP1)', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s5');

        // The first press: two submission languages (the given; a press has
        // no sections — OMP1), a throwaway Author whose profile carries a
        // typed affiliation (no registry record), and the draft they start
        // as Author through the start form, in English: starting it copies
        // the profile's affiliation onto their Contributors entry (Rule 5).
        const affiliation = `Typed University ${tag}`;
        const press = await seedPress(ompApi, tag, ['author'], {
            context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
            userExtras: {author: {affiliation}},
        });
        const author = press.users.author;

        const page = await (await asUser(author.username)).newPage();
        await page.goto(startUrl(press.path));
        await beginSubmission(page, {title: `Submission ${tag}`, language: 'English'});
        // The copy is there before the change: the Contributors step's
        // entry for the author lists the profile's affiliation.
        await continueUntil(page, STEPS.contributors);
        const entry = await openContributorEdit(page, author.name);
        await expect(contributorAffiliations(entry)).toContainText(affiliation);
        await closeContributorEdit(entry);

        // The header: the press states the work type and the language with a "Change"
        // control (Rules 7, 11 / OMP1).
        await expect(submittingToLine(page)).toContainText('Submitting a Monograph in English.');

        // "Change Submission Settings", pressed on "Upload Files", offers
        // the Submission Type pair and the language.
        await gotoStep(page, STEPS.files);
        const modal = await openChangeSettings(page);
        const monograph = modal.getByRole('radio', {name: WORK_TYPES.monograph});
        await expect(monograph).toBeChecked();
        await expect(
            modal.getByRole('radio', {name: WORK_TYPES.editedVolume})
        ).toBeVisible();
        await expect(modal.getByRole('radio', {name: 'English', exact: true})).toBeChecked();
        await expect(modal.getByRole('radio', {name: 'French (Canada)', exact: true})).toBeVisible();

        // Pick the other type and the other language and save: the wizard
        // reloads on "Details" and the line names the new type and language.
        await modal.getByRole('radio', {name: WORK_TYPES.editedVolume}).check();
        await modal.getByRole('radio', {name: 'French (Canada)', exact: true}).check();
        await modal.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(submittingToLine(page)).toContainText(
            'Submitting an Edited Volume in French (Canada).',
            {timeout: 30_000}
        );
        await expectStep(page, STEPS.details);

        // Review, one panel per language: the Details and For the Editors
        // panels each appear twice, once per language (Rule 12); Files once
        // (positive control, read the same way).
        await continueUntil(page, STEPS.editors);
        await openReview(page);
        await expect(reviewPanel(page, /^Details \(/)).toHaveCount(2);
        await expect(reviewPanel(page, 'Details (English)')).toBeVisible();
        await expect(reviewPanel(page, 'Details (French (Canada))')).toBeVisible();
        await expect(reviewPanel(page, /^For the Editors \(/)).toHaveCount(2);
        await expect(reviewPanel(page, 'For the Editors (English)')).toBeVisible();
        await expect(reviewPanel(page, 'For the Editors (French (Canada))')).toBeVisible();
        await expect(reviewPanel(page, 'Files')).toHaveCount(1);

        // Review, the new language's values: on the same "Review" the
        // problems banner appears; the French Details panel asks for the
        // title in French (the English one, typed on the start form, is
        // the positive control read the same way), and the Contributors
        // panel for your given name in French, with no complaint yet about
        // the affiliation copied from your profile (A13; the copy itself
        // was read above). "Submit" is disabled.
        await expect(problemsBanner(page)).toContainText(PROBLEMS);
        await expect(reviewItem(reviewPanel(page, 'Details (French (Canada))'), 'Title')).toContainText(REQUIRED);
        const englishTitle = reviewItem(reviewPanel(page, 'Details (English)'), 'Title');
        await expect(englishTitle).toContainText(`Submission ${tag}`);
        await expect(englishTitle).not.toContainText(REQUIRED);
        const contributorsPanel = reviewPanel(page, 'Contributors');
        const givenNameMissing = 'The given name is missing in French (Canada) for one or more of the contributors.';
        // The given-name complaint is the positive control of the
        // affiliation's absence: the same panel, read the same way, once
        // the submission check has answered (openReview).
        await expect(contributorsPanel).toContainText(givenNameMissing);
        await expect(contributorsPanel).not.toContainText('The affiliation name is missing');
        await expect(submitButton(page)).toBeDisabled();

        // Review, the given name typed (A13): the Contributors panel's
        // "Edit" returns to the step; in the entry's "Edit" window the
        // Author types the given name in French and presses "Save" (the
        // users builder seeds no country and the window requires one, so one
        // is picked first): the window stays open and refuses under
        // "Affiliations". Nothing is saved: closed, and "Continue" pressed
        // until "Review", the panel still names only the given name. (An
        // Edited Volume's window also refuses the "Volume Editor" box as it
        // arrives, so the box is ticked and unticked first: T-omp-2.)
        await contributorsPanel.getByRole('button', {name: 'Edit', exact: true}).click();
        await expectStep(page, STEPS.contributors);
        const frEntry = await openContributorEdit(page, author.name);
        await contributorCountry(frEntry).selectOption({label: 'Canada'});
        await contributorInput(frEntry, 'givenName-fr_CA').fill('U21auteur');
        await contributorVolumeEditorBox(frEntry).check();
        await contributorVolumeEditorBox(frEntry).uncheck();
        const saved = await saveContributorEdit(frEntry);
        expect(saved.status()).toBe(400);
        await expect(contributorAffiliations(frEntry)).toContainText(
            'Please provide affiliation name in the submission primary locale.'
        );
        await expect(frEntry).toHaveCount(1);
        await closeContributorEdit(frEntry);
        await continueUntil(page, STEPS.editors);
        await openReview(page);
        await expect(contributorsPanel).toContainText(givenNameMissing);
        await expect(contributorsPanel).not.toContainText('The affiliation name is missing');
        await expect(submitButton(page)).toBeDisabled();

        // One section, one language: the start form. On a second press at
        // the builder's defaults (one submission language; no section on a
        // press ever), "Make a Submission" shows no "Submission Language"
        // list — the first, bilingual press's start form does (positive
        // control, read the same way) — while a press asks for the
        // Submission Type as always (OMP1). Begin: the wizard opens on
        // "Details".
        await page.goto(startUrl(press.path));
        await expect(startFormLegend(page, 'Submission Type')).toBeVisible({timeout: 20_000});
        await expect(startFormLegend(page, 'Submission Language')).toBeVisible();
        const single = await seedPress(ompApi, `${tag}s`, ['author']);
        const singlePage = await (await asUser(single.users.author.username)).newPage();
        await singlePage.goto(startUrl(single.path));
        await expect(startFormLegend(singlePage, 'Submission Type')).toBeVisible({timeout: 20_000});
        await expect(singlePage.getByRole('radio', {name: WORK_TYPES.monograph})).toBeVisible();
        await expect(startFormLegend(singlePage, 'Submission Language')).toHaveCount(0);
        await beginSubmission(singlePage, {title: 'Single section'});

        // One section, one language: the wizard header. With one language
        // the header names no language, but on a press the work-type line
        // and its "Change" control remain (Rule 11 / OMP1).
        await expect(submittingToLine(singlePage)).toHaveText(/^\s*Submitting a Monograph\.\s*Change\s*$/);
        await expect(submittingToLine(singlePage).getByRole('button', {name: 'Change'})).toBeVisible();

        // Control: the first press's draft, reopened from My Submissions,
        // still names the new type and language.
        const mySub = new MySubmissionsPage(page, press.path);
        await mySub.goto();
        const row = await mySub.findRowByTag(tag);
        await mySub.completeSubmissionButton(row).click();
        await expectWizardOpen(page);
        await expect(submittingToLine(page)).toContainText('Submitting an Edited Volume in French (Canada).');
    });

    test('S6: validation blocks an empty submission until the file is fixed', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s6');
        const seeded = await seedDraft(ompApi, tag);
        const pk = {localePrefix: PK_PREFIX};

        const page = await (await asUser('author.alex')).newPage();
        await openDraft(page, PK, seeded.submissionId, pk);

        // Straight to Review on "Continue" alone: the problems banner, the
        // required file type's complaint on the Files panel, and a disabled
        // "Submit" (Rules 12–14; a press demands no abstract, OMP1).
        await continueUntil(page, STEPS.editors);
        await openReview(page);
        await expect(problemsBanner(page)).toContainText(PROBLEMS);
        const filesPanel = reviewPanel(page, 'Files');
        await expect(filesPanel).toContainText(NO_MANUSCRIPT);
        await expect(submitButton(page)).toBeDisabled();

        // "Edit" jumps back to "Upload Files"; with a file of that type the
        // complaint is gone. Control: with every item fixed the banner is
        // gone and "Submit" enabled.
        await filesPanel.getByRole('button', {name: 'Edit', exact: true}).click();
        await expectStep(page, STEPS.files);
        await uploadWizardFile(page, `ms-${tag}.txt`);
        await openReview(page, {viaRail: true});
        await expect(filesPanel).toContainText(`ms-${tag}.txt`);
        await expect(filesPanel).not.toContainText('You must upload');
        await expect(problemsBanner(page)).toHaveCount(0);
        await expect(submitButton(page)).toBeEnabled();

        // A section that waives abstracts: a press has no section at intake
        // and never requires an abstract (OMP1, Rule 13). On a draft begun
        // from the start form, so with nothing filled in, the "Abstract"
        // label carries no "Required" mark ("Title" does, the positive
        // control), and the Details panel's Abstract item reads "None
        // provided" with no complaint (the Files panel's is the control).
        await page.goto(startUrl(PK, pk));
        await beginSubmission(page, {title: `Submission ${tag}w`});
        await expect(wizardFieldLabel(page, /^Title/)).toContainText('Required');
        await expect(wizardFieldLabel(page, /^Abstract/)).toBeVisible();
        await expect(wizardFieldLabel(page, /^Abstract/)).not.toContainText('Required');
        await continueUntil(page, STEPS.editors);
        await openReview(page);
        await expect(problemsBanner(page)).toBeVisible();
        await expect(reviewPanel(page, 'Files')).toContainText(NO_MANUSCRIPT);
        const abstractItem = reviewItem(reviewPanel(page, 'Details'), 'Abstract');
        await expect(abstractItem).toContainText('None provided');
        await expect(reviewPanel(page, 'Details')).not.toContainText(REQUIRED);

        // "Submit" pressed during the check: on a draft with no file, the
        // check's request held so "Checking your submission" still shows
        // while "Submit" is pressed and confirmed: the server refuses, the
        // banner and the Files panel's complaint show, and the draft is not
        // submitted (its address still answers with the wizard).
        const early = await seedDraft(ompApi, `${tag}e`);
        await openDraft(page, PK, early.submissionId, pk);
        await continueUntil(page, STEPS.editors);
        const check = await openReviewHoldingCheck(page);
        await expect(problemsBanner(page)).toHaveCount(0);
        const refusal = await pressSubmitRefused(page);
        expect(refusal.status(), 'the submit is refused').toBe(400);
        await expect(checkingOverlay(page), 'the check had not answered').toHaveCount(1);
        await expect(problemsBanner(page)).toContainText(PROBLEMS);
        await expect(reviewPanel(page, 'Files')).toContainText(NO_MANUSCRIPT);
        await check.release();
        await expect(problemsBanner(page)).toContainText(PROBLEMS);
        await expect(reviewPanel(page, 'Files')).toContainText(NO_MANUSCRIPT);
        await openDraft(page, PK, early.submissionId, pk);
        await expect(completeHeading(page)).toHaveCount(0);

        // A contributor named in another language only: on a bilingual
        // scratch press the author is named in both languages; the co-author
        // is added in English, then the submission language is switched to
        // French (Canada) with "Change", leaving the co-author without a
        // name in it. Review: the banner, the Contributors panel's
        // complaint, and a disabled "Submit" (Rule 13). The press also marks
        // two file types as required, for the last bullet.
        const press = await seedPress(ompApi, tag, ['author'], {
            context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
            userExtras: {
                author: {
                    givenName: {en: 'U21author', fr_CA: 'U21auteur'},
                    familyName: {en: 'Tester', fr_CA: 'Testeur'},
                },
            },
        });
        const author = press.users.author;
        const bilingual = await seedDraft(ompApi, `${tag}b`, {
            context: press.path,
            submitter: author.username,
        });
        const second = await (await asUser(author.username)).newPage();
        await openDraft(second, press.path, bilingual.submissionId);
        await expect(submittingToLine(second)).toContainText('Submitting a Monograph in English.');
        await continueTo(second, STEPS.files);
        await uploadWizardFile(second, `ms-${tag}b.txt`);
        await continueTo(second, STEPS.contributors);
        await addContributor(second, coauthor(tag, `${tag}co@mail.test`));
        const settings = await openChangeSettings(second);
        await settings.getByRole('radio', {name: 'French (Canada)'}).check();
        await settings.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(submittingToLine(second)).toContainText('French (Canada)', {timeout: 30_000});
        await expectStep(second, STEPS.details);
        await continueUntil(second, STEPS.editors);
        await openReview(second);
        await expect(problemsBanner(second)).toContainText(PROBLEMS);
        await expect(reviewPanel(second, 'Contributors')).toContainText(
            'The given name is missing in French (Canada) for one or more of the contributors.'
        );
        await expect(submitButton(second)).toBeDisabled();

        // Two required file types missing: on a press that requires a
        // Glossary beside the Book Manuscript, the Files panel names both;
        // with a Book Manuscript uploaded it names the Glossary alone.
        const twoTypes = await seedPress(ompApi, `${tag}t`, ['author'], {
            settings: {components: {Glossary: {required: true}}},
        });
        const bare = await seedDraft(ompApi, `${tag}t`, {
            context: twoTypes.path,
            submitter: twoTypes.users.author.username,
        });
        const typesPage = await (await asUser(twoTypes.users.author.username)).newPage();
        await openDraft(typesPage, twoTypes.path, bare.submissionId);
        await continueUntil(typesPage, STEPS.editors);
        await openReview(typesPage);
        const typesPanel = reviewPanel(typesPage, 'Files');
        await expect(typesPanel).toContainText(
            /You must upload at least one of each of the following file types: (Book Manuscript, Glossary|Glossary, Book Manuscript)\./
        );
        await typesPanel.getByRole('button', {name: 'Edit', exact: true}).click();
        await expectStep(typesPage, STEPS.files);
        await uploadWizardFile(typesPage, `ms-${tag}t.txt`);
        await openReview(typesPage, {viaRail: true});
        await expect(typesPanel).toContainText('You must upload at least one Glossary file.');
        await expect(typesPanel).not.toContainText('one of each');
    });

    test('S7: the press stops accepting submissions', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s7');
        const press = await seedPress(ompApi, tag, ['manager', 'author']);

        // The bookmark: with submissions open the author's sidebar offers
        // the entry (Rule 1, the positive control of its absence below); the
        // start screen's address is the bookmark. One tab keeps the form
        // open, filled with Open meanwhile.
        const authorContext = await asUser(press.users.author.username);
        const authorPage = await authorContext.newPage();
        const entry = authorPage.getByRole('link', {name: START_NEW});
        await authorPage.goto(`/index.php/${press.path}/dashboard/mySubmissions`);
        await expect(entry).toBeVisible({timeout: 20_000});
        await entry.click();
        await fillStartForm(authorPage, {title: 'Open meanwhile'});
        const bookmark = authorPage.url();
        expect(new URL(bookmark).pathname).toMatch(/\/submission$/);

        // Closing: the Press Manager, in a browser session of their own,
        // switches submissions off (Rule 2).
        const managerPage = await (await asUser(press.users.manager.username)).newPage();
        await setDisableSubmissions(managerPage, press.path, true);

        // The form left open: "Begin Submission" is refused with the notice,
        // nothing under a field, the form as filled (Rule 5a).
        const refused = await pressBeginSubmissionRefused(authorPage);
        expect(refused.status()).toBe(403);
        await expect(
            pageNotice(authorPage, 'This press is not accepting submissions at this time.')
        ).toBeVisible();
        await expect(fieldErrors(authorPage)).toHaveCount(0);
        await expect(authorPage).not.toHaveURL(/[?&]id=\d+/);
        await expect(await startTitleBody(authorPage)).toHaveText('Open meanwhile');
        await expect(startChecklistBox(authorPage)).toBeChecked();
        await expect(startPrivacyBox(authorPage)).toBeChecked();

        // The sidebar and the bookmark: the entry is gone (the list's own
        // heading bounds the read), and the bookmark shows only the notice
        // (A3, as shown).
        const mySub = new MySubmissionsPage(authorPage, press.path);
        await mySub.goto();
        await expect(entry).toHaveCount(0);
        await authorPage.goto(bookmark);
        await expect(
            authorPage.getByText(
                'This press is not accepting submissions at this time. Visit the workflow settings to allow submissions.'
            )
        ).toBeVisible({timeout: 20_000});
        await expect(beginButton(authorPage)).toHaveCount(0);

        // Control: switched back on, the sidebar entry returns.
        await setDisableSubmissions(managerPage, press.path, false);
        await mySub.goto();
        await expect(entry).toBeVisible({timeout: 20_000});
    });

    test('S8: a draft outlives the closing and still submits', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s8');
        const press = await seedPress(ompApi, tag, ['manager', 'author']);
        const seeded = await seedDraft(ompApi, tag, {
            context: press.path,
            submitter: press.users.author.username,
        });

        // The manager closes submissions after the draft was started.
        const managerPage = await (await asUser(press.users.manager.username)).newPage();
        await setDisableSubmissions(managerPage, press.path, true);

        // The author's draft still opens as the normal wizard, and
        // completing it still submits (as built, A1).
        const page = await (await asUser(press.users.author.username)).newPage();
        await openDraft(page, press.path, seeded.submissionId);
        await expect(
            page.getByText('This press is not accepting submissions at this time', {exact: false})
        ).toHaveCount(0);
        await completeAndSubmitDraft(page, `ms-${tag}.txt`);

        // Control: on the same closed press the author's sidebar offers no
        // "Start A New Submission" (scenario 7).
        await new MySubmissionsPage(page, press.path).goto();
        await expect(page.getByRole('link', {name: START_NEW})).toHaveCount(0);
    });

    test('S9: a user with no submitting role is enrolled as Author; without self-registration the start screen refuses', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s9');
        // A fresh scratch press (its roles never edited, Rule 3a) with a
        // Press Manager, a Press editor, a Production editor, a Series
        // editor, an Author, a Translator and a Volume editor, each holding
        // that one role, and two roleless readers.
        const press = await seedPress(ompApi, tag, [
            'manager', 'editor', 'productionEditor', 'seriesEditor', 'author',
            'translator', 'volumeEditor', 'reader', 'reader2',
        ]);

        // The bare reader holds no Author role yet: the profile's Roles tab
        // shows the self-registration "Author" box unchecked.
        // (The Roles tab lists every context on the site; the current
        // press's list renders first — scope to it.)
        const currentContextAuthorBox = (page) =>
            page
                .getByRole('tabpanel', {name: 'Roles'})
                .getByRole('list')
                .first()
                .getByRole('checkbox', {name: 'Author', exact: true});
        const readerPage = await (await asUser(press.users.reader.username)).newPage();
        await readerPage.goto(`/index.php/${press.path}/user/profile`);
        await readerPage.getByRole('tab', {name: 'Roles'}).click();
        await expect(currentContextAuthorBox(readerPage)).toBeVisible({timeout: 20_000});
        await expect(currentContextAuthorBox(readerPage)).not.toBeChecked();

        // The start screen admits them: type No role in "Title" and press
        // "Begin Submission": the wizard opens on its first step, "Details"
        // (Rule 3).
        await readerPage.goto(startUrl(press.path));
        await beginSubmission(readerPage, {title: 'No role'});
        await expect(readerPage.getByRole('heading', {name: 'Make a Submission: Details'})).toBeVisible();

        // Afterwards the account holds the press's Author role.
        await readerPage.goto(`/index.php/${press.path}/user/profile`);
        await readerPage.getByRole('tab', {name: 'Roles'}).click();
        await expect(currentContextAuthorBox(readerPage)).toBeChecked({timeout: 20_000});

        // An Editor and a Production Editor, in their own role: the wizard
        // opens on "Details" with no name between the number and the title,
        // "Contributors" lists nobody (its "Add Contributor" is the positive
        // control of a loaded list, and the Translator's row below of the
        // read), and the Saved for Later link has no name before the dash.
        for (const key of ['editor', 'productionEditor']) {
            const ownPage = await (await asUser(press.users[key].username)).newPage();
            await ownPage.goto(startUrl(press.path));
            const id = await beginSubmission(ownPage, {title: "Editor's own"});
            await expect(submissionLine(ownPage), key).toHaveText(
                new RegExp(`^\\s*${id}\\s*/\\s*Editor's own\\s*$`)
            );
            await continueUntil(ownPage, STEPS.contributors);
            await expect(ownPage.getByRole('button', {name: 'Add Contributor'})).toBeVisible();
            await expect(contributorRows(ownPage), key).toHaveCount(0);
            await saveForLater(ownPage);
            await expect(resumeLinkOf(ownPage, id), key).toHaveText(wholeText("— Editor's own"));
        }

        // A Translator and, on a press, a Volume editor, in their own role:
        // "Contributors" lists them in it, as the primary contact.
        for (const [key, role] of [['translator', 'Translator'], ['volumeEditor', 'Volume editor']]) {
            const ownPage = await (await asUser(press.users[key].username)).newPage();
            await ownPage.goto(startUrl(press.path));
            await beginSubmission(ownPage, {title: `${role}'s own`});
            await continueUntil(ownPage, STEPS.contributors);
            await expect(contributorRows(ownPage)).toHaveCount(1);
            const own = contributorRows(ownPage).filter({hasText: press.users[key].name});
            await expect(own.locator('.pkpBadge').filter({hasText: wholeText(role)})).toBeVisible();
            await expect(own.locator('.pkpBadge').filter({hasText: 'Primary Contact'})).toBeVisible();
        }

        // Self-registration off: the manager turns off self-registration on the press's
        // self-registering author-role groups — OMP ships TWO (Author and
        // Chapter Author), and the gate only closes when no author-role
        // group self-registers (Rule 3).
        const managerPage = await (await asUser(press.users.manager.username)).newPage();
        await managerPage.goto(`/index.php/${press.path}/management/settings/access`);
        await managerPage.locator('#roles-button').click();
        for (const roleName of ['Author', 'Chapter Author']) {
            // (Every author-category row carries an "Author"
            // permission-level cell — match the NAME cell alone.)
            const nameCell = managerPage.locator(
                `tr.gridRow td.first_column:has(span.label:text-is("${roleName}"))`
            );
            await nameCell.locator('a.show_extras').click();
            await managerPage.getByRole('link', {name: 'Edit', exact: true}).click();
            const selfReg = managerPage.getByLabel('Allow user self-registration');
            await expect(selfReg).toBeVisible({timeout: 20_000});
            await selfReg.uncheck();
            await managerPage.getByRole('button', {name: 'OK', exact: true}).click();
            await expect(selfReg).toBeHidden({timeout: 20_000});
        }

        // The roles that may submit: with self-registration still off, the
        // Press editor, the Series editor and the Author each open "Make a
        // Submission" and get the start form, ending in "Begin Submission",
        // not "Not Allowed" (Rule 3; the Press Manager is A25's case and
        // not read here). The page is only opened: a roleless Series
        // editor's "Begin Submission" is A9's.
        for (const key of ['editor', 'seriesEditor', 'author']) {
            const rolePage = await (await asUser(press.users[key].username)).newPage();
            await rolePage.goto(startUrl(press.path));
            await expect(
                beginButton(rolePage),
                `${key}: the start form's "Begin Submission"`
            ).toBeVisible({timeout: 20_000});
            await expect(
                rolePage.getByRole('heading', {name: 'Not Allowed'}),
                `${key}: no "Not Allowed" page`
            ).toHaveCount(0);
        }

        // Control: the second bare reader gets "Not Allowed".
        const reader2Page = await (await asUser(press.users.reader2.username)).newPage();
        await reader2Page.goto(startUrl(press.path));
        await expect(
            reader2Page.getByRole('heading', {name: 'Not Allowed'})
        ).toBeVisible({timeout: 20_000});
        await expect(
            reader2Page.getByText(/authors must be registered by the editorial staff/)
        ).toBeVisible();
    });

    test('S10: all contributors are acknowledged', async ({ompApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s10');
        const press = await seedPress(ompApi, tag, ['author', 'author2']);
        const {author, author2} = press.users;
        const own = {context: press.path, submitter: author.username, files: [{file: 'article.pdf'}]};
        const contributorEmail = `${tag}contrib@mail.test`;
        const seeded = await seedDraft(ompApi, tag, own);
        const page = await (await asUser(author.username)).newPage();

        // A second contributor: under all authors (the default), a second
        // contributor with their own address changes the line above the rail
        // and the Saved for Later link to "Tester et al."; the draft opened
        // by that link and submitted gives two acknowledgements, the
        // author's and the other contributor's (Side effects).
        await openDraft(page, press.path, seeded.submissionId);
        await continueUntil(page, STEPS.contributors);
        await addContributor(page, coauthor(tag, contributorEmail));
        await expect(submissionLine(page)).toHaveText(
            new RegExp(`^\\s*${seeded.submissionId}\\s*/\\s*Tester et al\\.\\s*/\\s*Submission ${tag}\\s*$`)
        );
        await saveForLater(page);
        const link = resumeLinkOf(page, seeded.submissionId);
        await expect(link).toHaveText(wholeText(`Tester et al. — Submission ${tag}`));
        await link.click();
        await expectWizardOpen(page);
        await expectStep(page, STEPS.contributors);
        await continueTo(page, STEPS.editors);
        await openReview(page);
        await expect(problemsBanner(page)).toHaveCount(0);
        await confirmSubmit(page);
        await pkpMail.find({to: author.email, subject: ACK_SUBJECT, contains: `Submission ${tag}`, timeoutMs: 30_000});
        await pkpMail.find({to: contributorEmail, subject: COAUTHOR_ACK_SUBJECT, timeoutMs: 30_000});
        expect(await pkpMail.count({to: author.email, subject: ACK_SUBJECT})).toBe(1);
        expect(await pkpMail.count({to: contributorEmail})).toBe(1);

        // Two authors, two more contributors: the second Author is a
        // participant on the draft; one acknowledgement addressed to both
        // authors, greeting both and naming both usernames, and one message
        // to both added contributors.
        const twoTag = `${tag}t`;
        const two = await seedDraft(ompApi, twoTag, {
            ...own,
            participants: [{username: author2.username, role: 'author'}],
        });
        const added = [`${twoTag}one@mail.test`, `${twoTag}two@mail.test`];
        await openDraft(page, press.path, two.submissionId);
        await completeAndSubmitDraft(page, null, {
            contributors: [
                {givenName: `One${twoTag}`, email: added[0]},
                {givenName: `Two${twoTag}`, email: added[1]},
            ],
        });
        const toAuthors = {subject: ACK_SUBJECT, contains: `Submission ${twoTag}`};
        const both = await pkpMail.find({to: author2.email, ...toAuthors, timeoutMs: 30_000});
        const bothFull = await pkpMail.fullMessage(both.ID);
        expect(addresses(bothFull.To)).toEqual([author.email, author2.email].sort());
        const greeting = mailText(bothFull);
        expect([
            `Dear ${author.name}, ${author2.name}`,
            `Dear ${author2.name}, ${author.name}`,
        ].some((text) => greeting.includes(text)), `greets both by name: ${greeting}`).toBe(true);
        expect(greeting).toContain(author.username);
        expect(greeting).toContain(author2.username);
        expect(await pkpMail.count({to: author.email, ...toAuthors})).toBe(1);
        const toAdded = await pkpMail.find({to: added[0], timeoutMs: 30_000});
        const addedFull = await pkpMail.fullMessage(toAdded.ID);
        expect(addresses(addedFull.To)).toEqual([...added].sort());
        expect(mailText(addedFull)).toContain(
            `You have been named as a co-author on a submission to ${press.name}`
        );
        expect(await pkpMail.count({to: added[0]})).toBe(1);
        expect(await pkpMail.count({to: added[1]})).toBe(1);

        // Copies: a press whose Emails screen copies the press contact and
        // an extra address. The author's acknowledgement carries both as
        // blind copies, neither as a visible one; the other contributor's
        // message goes to them alone.
        const copiesTag = `${tag}c`;
        const contactEmail = `${copiesTag}contact@mail.test`;
        const extraEmail = `${copiesTag}extra@mail.test`;
        const submitWithCoauthor = async (scratch, scratchTag) => {
            const draft = await seedDraft(ompApi, scratchTag, {
                ...own,
                context: scratch.path,
                submitter: scratch.users.author.username,
            });
            const authorPage = await (await asUser(scratch.users.author.username)).newPage();
            await openDraft(authorPage, scratch.path, draft.submissionId);
            const email = `${scratchTag}contrib@mail.test`;
            await completeAndSubmitDraft(authorPage, null, {contributors: [coauthor(scratchTag, email)]});
            return email;
        };
        const copies = await seedPress(ompApi, copiesTag, ['author'], {
            context: {contactName: 'U21 Contact', contactEmail},
            settings: {copySubmissionAckPrimaryContact: true, copySubmissionAckAddress: extraEmail},
        });
        const copiesContributor = await submitWithCoauthor(copies, copiesTag);
        const ack = await pkpMail.find({to: copies.users.author.email, subject: ACK_SUBJECT, timeoutMs: 30_000});
        const ackFull = await pkpMail.fullMessage(ack.ID);
        expect(addresses(ackFull.Bcc)).toEqual([contactEmail, extraEmail].sort());
        expect(addresses(ackFull.To)).toEqual([copies.users.author.email]);
        expect(addresses(ackFull.Cc)).toEqual([]);
        const coauthorAck = await pkpMail.find({to: copiesContributor, subject: COAUTHOR_ACK_SUBJECT, timeoutMs: 30_000});
        const coauthorFull = await pkpMail.fullMessage(coauthorAck.ID);
        expect(addresses(coauthorFull.To)).toEqual([copiesContributor]);
        expect(addresses(coauthorFull.Cc)).toEqual([]);
        expect(addresses(coauthorFull.Bcc)).toEqual([]);

        // Submitting author only: one email, in the author's mailbox; none
        // reaches the other contributor (the author's own bounds the wait).
        const onlyTag = `${tag}o`;
        const only = await seedPress(ompApi, onlyTag, ['author'], {
            settings: {submissionAcknowledgement: 'submittingAuthor'},
        });
        const onlyContributor = await submitWithCoauthor(only, onlyTag);
        await pkpMail.expectNone({
            to: onlyContributor,
            afterControl: {to: only.users.author.email, subject: ACK_SUBJECT, timeoutMs: 30_000},
        });
        expect(await pkpMail.count({to: only.users.author.email, subject: ACK_SUBJECT})).toBe(1);

        // Off: no acknowledgement arrives, to the author or the other
        // contributor (the needs-an-editor email to the press manager, sent
        // by the same submit, bounds the wait).
        const offTag = `${tag}f`;
        const off = await seedPress(ompApi, offTag, ['author', 'manager'], {
            settings: {submissionAcknowledgement: 'off'},
        });
        const offContributor = await submitWithCoauthor(off, offTag);
        const control = {to: off.users.manager.email, subject: NEEDS_EDITOR_SUBJECT, contains: offTag, timeoutMs: 30_000};
        await pkpMail.expectNone({to: off.users.author.email, subject: ACK_SUBJECT, afterControl: control});
        await pkpMail.expectNone({to: offContributor, afterControl: control});

        // Control: under all authors, a submission whose only contributor is
        // the author produces one acknowledgement.
        const soloTag = `${tag}s`;
        const solo = await seedDraft(ompApi, soloTag, own);
        await openDraft(page, press.path, solo.submissionId);
        await completeAndSubmitDraft(page, null);
        const soloAck = {to: author.email, subject: ACK_SUBJECT, contains: `Submission ${soloTag}`};
        await pkpMail.find({...soloAck, timeoutMs: 30_000});
        expect(await pkpMail.count(soloAck)).toBe(1);
    });

    test('S11: editors learn of the new submission', async ({ompApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s11');

        // A press with French as its second interface language and three
        // series: Alpha with a Series Editor, Beta with none, Gamma with one
        // whose account is disabled; a category authors may pick, with a
        // second Series Editor assigned to it; a second Press Manager with
        // the alert's email turned off.
        const press = await seedPress(
            ompApi,
            tag,
            ['manager', 'manager2', 'author', 'seriesEditor', 'categoryEditor', 'disabledEditor'],
            {
                context: {supportedLocales: ['en', 'fr_CA']},
                settings: {
                    series: [
                        {path: 'alpha', title: 'Alpha series'},
                        {path: 'beta', title: 'Beta series'},
                        {path: 'gamma', title: 'Gamma series'},
                    ],
                    submitWithCategories: true,
                    categories: [{path: 'arts', title: 'Arts'}],
                },
                userExtras: {
                    manager2: {
                        roles: ['manager'],
                        notifications: {notificationEditorAssignmentRequired: {email: false}},
                    },
                    seriesEditor: {series: ['alpha']},
                    categoryEditor: {roles: ['sectionEditor'], categories: ['arts']},
                    disabledEditor: {roles: ['sectionEditor'], series: ['gamma'], disabled: true},
                },
            }
        );
        const {manager, manager2, author, seriesEditor, categoryEditor, disabledEditor} = press.users;
        const managerPage = await (await asUser(manager.username)).newPage();

        const authorPage = await (await asUser(author.username)).newPage();
        const submitTo = async (key, options) => {
            const draft = await seedDraft(ompApi, `${tag}${key}`, {
                context: press.path,
                submitter: author.username,
                files: [{file: 'article.pdf'}],
            });
            await openDraft(authorPage, press.path, draft.submissionId);
            await completeAndSubmitDraft(authorPage, null, options);
            return {id: draft.submissionId, title: `Submission ${tag}${key}`};
        };
        const participants = new ParticipantsPanel(managerPage, press.path);
        const needsEditor = (to, title) => ({to: to.email, subject: NEEDS_EDITOR_SUBJECT, contains: title});

        // The section with an editor: the assignment email reaches the
        // Series Editor, the submission is on their dashboard, and the
        // Participants panel lists them.
        const first = await submitTo('a', {series: 'Alpha series'});
        await pkpMail.find({to: seriesEditor.email, subject: ASSIGNED_SUBJECT, timeoutMs: 30_000});
        const editorPage = await (await asUser(seriesEditor.username)).newPage();
        await editorPage.goto(`/index.php/${press.path}/dashboard/editorial?currentViewId=assigned-to-me`);
        await expect(editorPage.getByRole('row').filter({hasText: first.title})).toBeVisible({timeout: 30_000});
        await participants.goto(first.id);
        await expect(participants.row(seriesEditor.name, 'Series editor')).toHaveCount(1);

        // The section with none: the manager's "needs an editor" email and
        // the line in the header's Tasks panel.
        const second = await submitTo('b', {series: 'Beta series'});
        await pkpMail.find({...needsEditor(manager, second.title), timeoutMs: 30_000});
        const expectTask = async (page) => {
            await page.goto(`/index.php/${press.path}/dashboard/editorial`);
            const tasks = new TasksPanel(page);
            await tasks.open();
            await expect(tasks.row(NEEDS_EDITOR_TASK).filter({hasText: second.title})).toHaveCount(1);
        };
        await expectTask(managerPage);

        // The manager who turned the email off: the same line in Tasks, and
        // no email (the first manager's, of the same submit, is the control).
        await expectTask(await (await asUser(manager2.username)).newPage());
        await pkpMail.expectNone({
            ...needsEditor(manager2, second.title),
            afterControl: {...needsEditor(manager, second.title), timeoutMs: 30_000},
        });

        // The category's editor alone: the series has none, the category
        // picked has one: the assignment email reaches them, the panel lists
        // them. That no alert goes out is read after the next submission's.
        const third = await submitTo('c', {series: 'Beta series', category: 'Arts'});
        await pkpMail.find({to: categoryEditor.email, subject: ASSIGNED_SUBJECT, timeoutMs: 30_000});
        await participants.goto(third.id);
        await expect(participants.row(categoryEditor.name, 'Series editor')).toHaveCount(1);

        // The disabled editor alone: the submission goes in, the manager is
        // alerted, and the panel lists the author and not the disabled
        // editor.
        const fourth = await submitTo('d', {series: 'Gamma series'});
        const afterControl = {...needsEditor(manager, fourth.title), timeoutMs: 30_000};
        await pkpMail.find(afterControl);
        await pkpMail.expectNone({...needsEditor(manager, third.title), afterControl});
        await participants.goto(fourth.id);
        await expect(participants.row(author.name)).toHaveCount(1);
        await expect(participants.row(disabledEditor.name)).toHaveCount(0);

        // The wizard in French: a submission to the series with none, with a
        // note: the acknowledgement and the alert arrive in French, and the
        // discussion and the email with the note carry the box's French
        // title.
        const submitInFrench = async (title, options) => {
            await authorPage.goto(startUrl(press.path, {localePrefix: '/fr_CA'}));
            const id = await beginSubmission(authorPage, {title, words: FR});
            await completeAndSubmitDraft(authorPage, `${title}.txt`, {...options, words: FR});
            return id;
        };
        const french = `Titre${tag}`;
        const frenchId = await submitInFrench(french, {series: 'Beta series', editorNote: 'Une note.'});
        await pkpMail.find({to: author.email, subject: FRENCH.ack, contains: french, timeoutMs: 30_000});
        await pkpMail.find({to: manager.email, subject: FRENCH.needsEditor, contains: french, timeoutMs: 30_000});
        await pkpMail.find({to: author.email, subject: FRENCH.editorNote, contains: 'Une note.', timeoutMs: 30_000});
        const discussions = new DiscussionList(managerPage, press.path, {heading: DISCUSSIONS});
        await discussions.gotoEditorial(frenchId, 'workflow_1');
        await discussions.expectNames([FRENCH.editorNote]);
        // Another, to the series with an editor: their email is in French.
        await submitInFrench(`${french}b`, {series: 'Alpha series'});
        await pkpMail.find({to: seriesEditor.email, subject: FRENCH.assigned, timeoutMs: 30_000});

        // Control: the manager's mailbox holds no alert for the first
        // submission, the one that got its editor (read after the alert of a
        // later one).
        await pkpMail.expectNone({...needsEditor(manager, first.title), afterControl});
    });

    test('S12 (absence): a press intakes by work type — no section anywhere', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s12');
        const page = await (await asUser('author.alex')).newPage();

        // The start form asks for the Submission Type (positive control)
        // and offers no Section field (OMP1 — Rule 17 has no press
        // analogue).
        await page.goto(startUrl(PK, {localePrefix: PK_PREFIX}));
        await expect(
            page.getByRole('radio', {name: WORK_TYPES.monograph})
        ).toBeVisible({timeout: 20_000});
        await expect(page.locator('legend', {hasText: 'Section'})).toHaveCount(0);

        // "Change Submission Settings" on a draft likewise offers the type
        // pair (positive control) and no Section choice.
        const seeded = await seedDraft(ompApi, tag);
        await openDraft(page, PK, seeded.submissionId, {localePrefix: PK_PREFIX});
        const modal = await openChangeSettings(page);
        await expect(
            modal.getByRole('radio', {name: WORK_TYPES.monograph})
        ).toBeVisible();
        await expect(
            modal.getByRole('radio', {name: WORK_TYPES.editedVolume})
        ).toBeVisible();
        await expect(modal.locator('legend', {hasText: 'Section'})).toHaveCount(0);
    });

    test('S13: the Reviewer Suggestions step appears when the press asks for it', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s13');
        const press = await seedPress(ompApi, tag, ['manager', 'author']);
        const seeded = await seedDraft(ompApi, tag, {
            context: press.path,
            submitter: press.users.author.username,
        });

        // Control: with the setting off (a fresh press's default), the rail
        // shows Review but no Reviewer Suggestions step (Rule 7).
        const page = await (await asUser(press.users.author.username)).newPage();
        await openDraft(page, press.path, seeded.submissionId);
        await expect(railEntry(page, STEPS.review)).toBeVisible();
        await expect(railEntry(page, STEPS.reviewerSuggestions)).toHaveCount(0);

        // The manager enables "Reviewer Suggestion at Submission"
        // (Settings → Workflow → Review, scenario 13).
        const managerPage = await (await asUser(press.users.manager.username)).newPage();
        await managerPage.goto(`/index.php/${press.path}/management/settings/workflow`);
        await managerPage.locator('#review-button').click();
        const toggle = managerPage.getByRole('checkbox', {
            name: 'Allow authors to suggest potential reviewers at submission process',
        });
        await expect(toggle).toBeVisible({timeout: 20_000});
        await toggle.check();
        const saved = managerPage.waitForResponse(
            (r) => r.url().includes('/api/v1/contexts/') && r.ok()
        );
        await managerPage
            .locator('#reviewSetup')
            .getByRole('button', {name: 'Save', exact: true})
            .click();
        await saved;

        // A new draft's wizard shows the step before Review, and the Review
        // step gains the empty suggestions panel.
        const fresh = await seedDraft(ompApi, `${tag}b`, {
            context: press.path,
            submitter: press.users.author.username,
        });
        await openDraft(page, press.path, fresh.submissionId);
        await expect(railEntry(page, STEPS.reviewerSuggestions)).toBeVisible();
        const labels = await page
            .locator('.pkpSteps__buttons .pkpSteps__step__label')
            .allInnerTexts();
        const order = labels.map((label) => label.trim().replace(/^\d+\s*/, ''));
        expect(order.indexOf(STEPS.reviewerSuggestions)).toBeLessThan(
            order.indexOf(STEPS.review)
        );

        await continueUntil(page, STEPS.editors);
        await continueTo(page, STEPS.reviewerSuggestions);
        await openReview(page);
        await expect(
            page.getByText('No reviewers have been suggested for this submission.')
        ).toBeVisible();
    });

    test('S14: submit a monograph or an edited volume (OMP1)', async ({asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s14');
        const page = await (await asUser('author.alex')).newPage();

        // The start form asks for the Submission Type; choose Edited
        // Volume (scenario 14).
        await page.goto(startUrl(PK, {localePrefix: PK_PREFIX}));
        await beginSubmission(page, {
            title: `Submission ${tag}`,
            workType: WORK_TYPES.editedVolume,
        });
        await expect(submittingToLine(page)).toContainText(
            'Submitting an Edited Volume.'
        );

        // The Details step lists the book's Chapters…
        await expect(
            page.getByText('Chapters', {exact: true}).first()
        ).toBeVisible({timeout: 20_000});

        // …and switching back to Monograph changes only the header line —
        // the Chapters section stays.
        const modal = await openChangeSettings(page);
        await modal.getByRole('radio', {name: WORK_TYPES.monograph}).check();
        await modal.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(submittingToLine(page)).toContainText('Submitting a Monograph.', {
            timeout: 30_000,
        });
        await expectStep(page, STEPS.details);
        await expect(
            page.getByText('Chapters', {exact: true}).first()
        ).toBeVisible({timeout: 20_000});

        // For the Editors offers the optional Series choice, "None"
        // preselected (the press has series).
        await continueUntil(page, STEPS.editors);
        const noneRadio = page.getByRole('radio', {name: 'None', exact: true});
        await expect(noneRadio).toBeVisible({timeout: 20_000});
        await expect(noneRadio).toBeChecked();
        await expect(page.getByRole('radio', {name: 'Monographs', exact: true})).toBeVisible();
        await expect(page.getByRole('radio', {name: 'Textbooks', exact: true})).toBeVisible();

        // Review: "Edit" on the "Chapters" panel opens "Details".
        await openReview(page);
        await reviewPanel(page, 'Chapters').getByRole('button', {name: 'Edit', exact: true}).click();
        await expectStep(page, STEPS.details);
    });

    test('S16: the copyright confirmation gates Submit and is logged', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s16');

        // A press with a copyright notice (seeded through `copyrightNotice`),
        // a complete draft at Review (scenario 16).
        const press = await seedPress(ompApi, tag, ['author', 'manager'], {
            settings: {copyrightNotice: `<p>Copyright notice ${tag}.</p>`},
        });
        const author = press.users.author;
        const seeded = await seedDraft(ompApi, tag, {
            context: press.path,
            submitter: author.username,
        });
        const page = await (await asUser(author.username)).newPage();
        await openDraft(page, press.path, seeded.submissionId);
        await continueTo(page, STEPS.files);
        await uploadWizardFile(page, `ms-${tag}.txt`);
        await continueUntil(page, STEPS.editors);
        await openReview(page);

        // The check passes with no banner; a final "Confirmation" section
        // asks for the copyright agreement, and "Submit" stays disabled
        // while the box is unticked (Rules 12, 14).
        await expect(problemsBanner(page)).toHaveCount(0);
        await expect(confirmationHeading(page)).toBeVisible();
        await expect(page.getByText(`Copyright notice ${tag}.`)).toBeVisible();
        const box = copyrightCheckbox(page);
        await expect(box).toBeVisible();
        await expect(box).not.toBeChecked();
        await expect(submitButton(page)).toBeDisabled();

        // Tick it, submit, confirm: "Submission complete".
        await box.check();
        await expect(submitButton(page)).toBeEnabled();
        await confirmSubmit(page);

        // "Review this submission" opens the workflow; its activity log,
        // read by the Press Manager, holds the submit's entry and one that
        // opens with the author's full name (Side effects). The match is
        // exact: the log's User column holds the same name beside the entry.
        await page.getByRole('link', {name: 'Review this submission'}).click();
        await new WorkflowPage(page, press.path).expectOpen(seeded.submissionId);
        const managerPage = await (await asUser(press.users.manager.username)).newPage();
        const workflow = new WorkflowPage(managerPage, press.path);
        await workflow.gotoEditorial(seeded.submissionId);
        await workflow.openActivityLog();
        await expect(workflow.activityLogRow(SUBMITTED_LOG_LINE)).toHaveCount(1);
        await expect(
            workflow
                .activityLogDialog()
                .getByText(
                    `${author.name} (${author.username}) agreed to the copyright terms for submission.`,
                    {exact: true}
                )
        ).toHaveCount(1);
    });

    test('S17: required metadata blocks the submit', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s17');

        // A press whose setup requires keywords during submission, asks for
        // subjects and a data availability statement without requiring them,
        // keeps references at the install default (`request`), and lets
        // authors pick categories and has one.
        const press = await seedPress(ompApi, tag, ['author'], {
            settings: {
                metadata: {keywords: 'require', subjects: 'request', dataAvailability: 'request'},
                submitWithCategories: true,
                categories: [{path: 'cata', title: 'Category A'}],
            },
        });
        const author = press.users.author;
        const page = await (await asUser(author.username)).newPage();

        // Saves before the keywords are typed: a draft started there with
        // Keywords required in "Title"; on "Details" the reference typed,
        // "Keywords" left empty and "Continue" pressed: the step's save is
        // taken and no "Error" dialog opens, the arrival on "Upload Files"
        // bounding the read. Reopened from My Submissions, "Details" shows
        // the title and the reference.
        const reference = 'A reference for the wizard scenario.';
        const title = `Keywords required ${tag}`;
        await page.goto(startUrl(press.path));
        const started = await beginSubmission(page, {title});
        await expect(wizardFieldLabel(page, /^Keywords/)).toContainText('Required');
        await referencesBox(page).fill(reference);
        const detailsSaved = page.waitForResponse(
            (r) =>
                /\/publications\/\d+(\?|$)/.test(r.url()) &&
                ['POST', 'PUT'].includes(r.request().method())
        );
        await continueTo(page, STEPS.files);
        expect((await detailsSaved).status(), 'the Details save is taken').toBe(200);
        await expect(footer(page)).toContainText(/Last saved/);
        await expect(saveErrorDialog(page)).toHaveCount(0);
        await reopenFromMySubmissions(new MySubmissionsPage(page, press.path), tag, started);
        await expectStep(page, STEPS.details);
        await expect(richTextBody(page, CONTROLS.title)).toHaveText(title);
        await expect(referencesBox(page)).toHaveValue(reference);

        // "Details": on a complete draft the step shows a "Keywords" field;
        // it stays empty.
        const seeded = await seedDraft(ompApi, `${tag}b`, {
            context: press.path,
            submitter: author.username,
            files: [{file: 'article.pdf'}],
        });
        await openDraft(page, press.path, seeded.submissionId);
        await expect(wizardField(page, /^Keywords/)).toBeVisible();
        await expect(wizardFieldLabel(page, /^Keywords/)).toContainText('Required');
        await continueUntil(page, STEPS.editors);

        // Asked, not required: "For the Editors" shows a field for subjects
        // and a data availability statement, neither marked required; both
        // stay empty. The category picker is there too (Rule 7).
        await expect(wizardField(page, /^Subjects/)).toBeVisible();
        await expect(wizardFieldLabel(page, /^Subjects/)).not.toContainText('Required');
        await expect(wizardField(page, /^Data Availability Statement/)).toBeVisible();
        await expect(wizardFieldLabel(page, /^Data Availability Statement/)).not.toContainText('Required');
        await expect(categoriesField(page)).toBeVisible();
        await expect(categoriesField(page).getByRole('checkbox', {name: 'Category A', exact: true})).toBeVisible();

        // Review: the problems banner, the keywords complaint on the Details
        // panel, and a disabled "Submit" (Rule 13). The two asked fields
        // read "None provided" with no complaint (the keywords item, read
        // the same way, is the positive control).
        await openReview(page);
        await expect(problemsBanner(page)).toContainText(PROBLEMS);
        const detailsPanel = reviewPanel(page, 'Details');
        const keywordsItem = reviewItem(detailsPanel, 'Keywords');
        await expect(keywordsItem).toContainText(REQUIRED);
        await expect(submitButton(page)).toBeDisabled();
        const editorsPanel = reviewPanel(page, 'For the Editors');
        const subjectsItem = reviewItem(editorsPanel, 'Subjects');
        const dataItem = reviewItem(editorsPanel, 'Data Availability Statement');
        await expect(subjectsItem).toContainText('None provided');
        await expect(dataItem).toContainText('None provided');
        await expect(editorsPanel).not.toContainText(REQUIRED);

        // "Edit" on the Details panel, type wizard in "Keywords", return:
        // the complaint is gone and "Submit" is enabled, the two asked
        // fields still empty.
        await detailsPanel.getByRole('button', {name: 'Edit', exact: true}).click();
        await expectStep(page, STEPS.details);
        await addKeyword(page, 'wizard');
        await openReview(page, {viaRail: true});
        await expect(keywordsItem).toContainText('wizard');
        await expect(keywordsItem).not.toContainText(REQUIRED);
        await expect(problemsBanner(page)).toHaveCount(0);
        await expect(submitButton(page)).toBeEnabled();
        await expect(subjectsItem).toContainText('None provided');
        await expect(dataItem).toContainText('None provided');

        // Keywords at the install default: on the seeded press "Details"
        // shows a "Keywords" field not marked required (the "Title" label's
        // mark is the positive control), and "Review" passes with it empty.
        const alexDraft = await seedDraft(ompApi, `${tag}d`, {files: [{file: 'article.pdf'}]});
        const alex = await (await asUser('author.alex')).newPage();
        await openDraft(alex, PK, alexDraft.submissionId, {localePrefix: PK_PREFIX});
        await expect(wizardFieldLabel(alex, /^Title/)).toContainText('Required');
        await expect(wizardField(alex, /^Keywords/)).toBeVisible();
        await expect(wizardFieldLabel(alex, /^Keywords/)).not.toContainText('Required');
        await continueUntil(alex, STEPS.editors);
        // Categories not offered to authors: that press has categories but
        // does not let authors pick them: no picker (the step's own note
        // box, and the picker on the first press, read the same way, are the
        // positive controls).
        await expect(wizardField(alex, new RegExp(`^${EDITOR_NOTE}`))).toBeVisible();
        await expect(categoriesField(alex)).toHaveCount(0);
        await openReview(alex);
        await expect(reviewItem(reviewPanel(alex, 'Details'), 'Keywords')).toContainText('None provided');
        await expect(problemsBanner(alex)).toHaveCount(0);
        await expect(submitButton(alex)).toBeEnabled();

        // A second scratch press: subjects switched on with "Do not request
        // subjects…" chosen (`enable`), authors let to pick categories but
        // no category there, and keywords switched off.
        const offTag = `${tag}c`;
        const off = await seedPress(ompApi, offTag, ['author'], {
            settings: {
                metadata: {keywords: 'off', subjects: 'enable'},
                submitWithCategories: true,
            },
        });
        const control = await seedDraft(ompApi, offTag, {
            context: off.path,
            submitter: off.users.author.username,
            files: [{file: 'article.pdf'}],
        });
        const offPage = await (await asUser(off.users.author.username)).newPage();
        await openDraft(offPage, off.path, control.submissionId);
        // Control: "Details" shows no "Keywords" field (the Title field is
        // the positive control) and "Review" passes without one.
        await expect(wizardField(offPage, /^Title/)).toBeVisible();
        await expect(wizardField(offPage, /^Keywords/)).toHaveCount(0);
        await continueUntil(offPage, STEPS.editors);
        // Switched on, not requested; no category: "For the Editors" shows
        // neither a field for subjects nor the picker (its note box, and the
        // first press's field and picker, are the positive controls).
        await expect(wizardField(offPage, new RegExp(`^${EDITOR_NOTE}`))).toBeVisible();
        await expect(wizardField(offPage, /^Subjects/)).toHaveCount(0);
        await expect(categoriesField(offPage)).toHaveCount(0);
        await openReview(offPage);
        await expect(reviewPanel(offPage, 'Details')).toBeVisible();
        await expect(problemsBanner(offPage)).toHaveCount(0);
        await expect(submitButton(offPage)).toBeEnabled();
    });

    test("S18: a press's series closes mid-draft", async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s18');
        const press = await seedPress(ompApi, tag, ['manager', 'seriesEditor', 'author'], {
            context: {contactName: 'U21 Contact', contactEmail: `${tag}contact@mail.test`},
            settings: {
                series: [
                    {path: 'alpha', title: 'Alpha series'},
                    {path: 'beta', title: 'Beta series'},
                ],
            },
            userExtras: {seriesEditor: {roles: ['sectionEditor', 'author']}},
        });

        // The given: each account's own draft with the first series picked on
        // "For the Editors" and saved for later; the Author also has one with
        // no series.
        const seat = {};
        for (const key of ['manager', 'seriesEditor', 'author']) {
            const {username} = press.users[key];
            const draft = await seedDraft(ompApi, `${tag}${key.slice(0, 1)}`, {context: press.path, submitter: username});
            const page = await (await asUser(username)).newPage();
            await openDraft(page, press.path, draft.submissionId);
            await continueUntil(page, STEPS.editors);
            await seriesRadio(page, 'Alpha series').check();
            await saveForLater(page);
            seat[key] = {page, id: draft.submissionId};
        }
        const noSeries = await seedDraft(ompApi, `${tag}n`, {
            context: press.path,
            submitter: press.users.author.username,
        });
        const reopen = ({page, id}) => page.goto(wizardUrl(press.path, id));
        const expectOpens = async (who) => {
            await reopen(who);
            await expectWizardOpen(who.page);
            await expect(who.page.getByRole('heading', {name: 'Section Closed'})).toHaveCount(0);
        };
        const expectClosed = async (who) => {
            await reopen(who);
            await expect(who.page.getByRole('heading', {name: 'Section Closed', exact: true})).toBeVisible({timeout: 20_000});
            await expect(who.page.locator('main, body').first()).toContainText(
                `${press.name} is not accepting submissions to the Alpha series series. ` +
                    'If you need help recovering your submission, please contact U21 Contact'
            );
            await expect(who.page.locator('.submissionWizard')).toHaveCount(0);
        };
        // (Positive control: with the series open, the author's draft opens.)
        await expectOpens(seat.author);

        // Closed to authors: the box ticked in the series window; the
        // author's draft answers with the "Section Closed" page, while the
        // Press Manager's and the Series Editor's own drafts open (Rule 17).
        const settings = await (await asUser(press.users.manager.username)).newPage();
        await setSeriesClosedToAuthors(settings, press.path, 'Alpha series', true);
        await expectClosed(seat.author);
        await expectOpens(seat.manager);
        await expectOpens(seat.seriesEditor);

        // Deactivated instead: the author's draft and the Press Manager's
        // both give that page.
        await setSeriesClosedToAuthors(settings, press.path, 'Alpha series', false);
        await expectOpens(seat.author);
        await deactivateSeries(settings, press.path, 'Alpha series');
        await expectClosed(seat.author);
        await expectClosed(seat.manager);

        // Control: the author's draft with no series opens, and "For the
        // Editors" lists the second series and not the first.
        const {page} = seat.author;
        await openDraft(page, press.path, noSeries.submissionId);
        await continueUntil(page, STEPS.editors);
        await expect(seriesRadio(page, 'Beta series')).toBeVisible();
        await expect(seriesRadio(page, 'Alpha series')).toHaveCount(0);
    });
});
