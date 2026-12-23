// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U21-submission-wizard.spec.js
 *
 * Submission wizard — the OPS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on a preprint server, in its words (server,
 * preprint, moderator, galley, "For Readers", "Comments for the Moderator"):
 * the common scenarios 1–11, 16 and 17, the journal-and-server 12, the
 * server's own 15 and 19, and one absence test for 13 (no "Reviewer
 * Suggestions" step, ever), 14 (no Submission Type) and scenario 1's
 * "Preprint server" bullet (no "Make a Submission" block). 18 is a press's.
 * Spec: lines/stable-3_5_0/docs/specs/U21-submission-wizard.md
 *
 * Not covered (register IDs; PRINCIPLES M3): OPS2, OPS3, OPS4, OPS5, OPS7,
 * OPS11, OPS12, A1, A2, A3, A4, A6, A7, A9, A10, A12, A14, A15, A17, A18,
 * A19, A21, A23, A24, A25, A26, A27, A28, A29, A31, A32, A33, A34, A36, A37,
 * A38, A39, A40, A41. (OMP* are the press's.)
 *
 * Seeding: scenario endpoints only. Drafts (`submitted: false`) on the
 * read-only `publicknowledge` server for author-only flows; scratch servers
 * with throwaway accounts wherever a setting differs from the install
 * default (the context passthrough keys: `copyrightNotice`, `metadata`,
 * `components`, `submissionAcknowledgement` and its copies,
 * `submitWithCategories` with `categories[]`, `sections[]` with `wordCount`,
 * `policy` and `abstractsNotRequired`, `supportedSubmissionLocales`, the DOI
 * keys, and the users' `affiliation`, `sections`, `disabled` and
 * `notifications`), a section is changed, or a mailbox is read (A8: every
 * mail is picked by a throwaway recipient). A draft whose upload is not the
 * point is seeded with its galley. A second or third contributor is added on
 * "Contributors" (no seed key adds one). The switches of scenarios 7, 8, 9
 * and 12 are made on the manager's own screen, as their bullets say; the
 * settings of 10 and 19 are seeded, one server each.
 *
 * S3 runs on the page's own clock, moved instead of waited out; S6 holds the
 * submission check's request while "Submit" is pressed; S11's French half
 * runs under `/fr_CA/`. Drafts are reopened only through My Submissions'
 * "Complete submission" where the step they reopen on matters (A24). All
 * tests run in the parallel `ops` project; nothing global is touched.
 */
const {test, expect} = require('../support/fixtures.js');
const {waitForJQueryIdle} = require('../support/legacy.js');
const {
    STEPS,
    SUBMIT_DIALOGS,
    CONTROLS,
    startUrl,
    wizardUrl,
    footer,
    submitButton,
    submittingToLine,
    railEntry,
    railButton,
    railUnreached,
    backButton,
    backTo,
    gotoStep,
    currentRailStep,
    submissionLine,
    sectionClosedHeading,
    stepHeadings,
    appBanner,
    notFoundHeading,
    startFormLegend,
    sectionPolicy,
    expectStep,
    expectWizardOpen,
    fillStartForm,
    submitAsGroup,
    beginSubmission,
    startTitleBody,
    startFormConfirmations,
    pressBeginSubmission,
    pageNotice,
    startFormFieldErrors,
    startTitleField,
    startFormFieldError,
    formErrors,
    formErrorGoTo,
    categoriesField,
    continueTo,
    primaryTo,
    lastSavedStatus,
    savingFlash,
    addGalleyFile,
    galleyRows,
    galleyRow,
    galleyOrderLink,
    galleyOrderDoneLink,
    galleyCancelOrderingLink,
    galleyDragHandles,
    startGalleyOrdering,
    dragGalley,
    finishGalleyOrdering,
    cancelGalleyOrdering,
    setRelationStatus,
    setRelationStatusByValue,
    checkingOverlay,
    isSubmissionCheck,
    holdSubmissionCheck,
    openReview,
    walkToReview,
    pressSubmit,
    completeHeading,
    problemsBanner,
    reviewPanel,
    editFromReviewPanel,
    confirmationHeading,
    copyrightCheckbox,
    fillRichText,
    richTextBody,
    wizardField,
    wizardFieldLabel,
    referencesBox,
    errorDialog,
    reviewItem,
    addKeyword,
    contributorRows,
    openContributorEdit,
    contributorInput,
    contributorCountry,
    contributorAffiliations,
    saveContributorEdit,
    closeContributorEdit,
    addContributor,
    confirmSubmit,
    completeAndSubmitDraft,
    saveForLater,
    resumeLink,
    cancelDraft,
    openChangeSettings,
    openDoiRow,
    doiBox,
    doiBoxes,
} = require('../pages/SubmissionWizardPages.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {closeTab} = require('../../../../shared/playwright/support/tabs.js');

const PK = 'publicknowledge';
const PK_PREFIX = '/en';

const ABSTRACT = 'An abstract for the wizard scenario.';
const FIELD_REQUIRED = 'This field is required.';
const NO_PREPRINT_TEXT = 'You must upload at least one Preprint Text file.';
const GIVEN_NAME_MISSING =
    'The given name is missing in French (Canada) for one or more of the contributors.';
const ACK_SUBJECT = 'Thank you for your submission to';
/** OPS's seeded co-author template title (OJS's reads "Submission confirmation"). */
const COAUTHOR_ACK_SUBJECT = 'Submission Acknowledgement';
const COAUTHOR_ACK_TEXT = 'You have been named as a co-author on a preprint submitted to';
const NEEDS_EDITOR_SUBJECT = 'needs an editor to be assigned';
/** The managers' Tasks line for a preprint nobody was assigned to. */
const NEEDS_EDITOR_TASK = 'A new preprint has been submitted to which a moderator needs to be assigned.';
/** The server's comments box, discussion and email title. */
const MODERATOR_NOTE = 'Comments for the Moderator';
/** The one discussions list of a preprint server, and where the Author and a manager read it. */
const DISCUSSIONS = {heading: 'Discussions'};
const AUTHOR_DISCUSSIONS = 'publication_discussions';
const PRODUCTION = 'workflow_5';
/** OPS wording of the log's submit entry (ops locale.po overrides lib/pkp's). */
const SUBMITTED_LOG_LINE = 'Preprint submitted';
const PROBLEMS_BANNER = 'There are one or more problems that need to be fixed before you can submit.';
const LONG_ABSTRACT =
    'This abstract has more words than the section allows, fourteen of them in all.';
/** The same submit's texts with the wizard in French (Side effects, note v14). */
const FRENCH = {
    comments: 'Commentaires pour le,la rédacteur-trice',
    submit: 'Soumettre',
    complete: 'Soumission complète',
    acknowledgement: 'Accusé de réception de la soumission à',
    needsEditor: /^Un-e rédacteur-trice doit être assigné-e à la nouvelle soumission/,
};

/** The required component's galley, seeded where the upload is not what a test is about. */
const WITH_GALLEY = {galleys: [{label: 'PDF', file: 'preprint.pdf'}]};

/** Parallel-safe unique tag: single alphanumeric token, ≤32 chars. */
function makeTag(testInfo, scenarioKey) {
    const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    return `${scenarioKey}opsw${testInfo.parallelIndex}${rand}`;
}

/**
 * Seed a scratch preprint server whose path is the tag, with throwaway users
 * (usernames prefixed by the tag so their mail.test addresses are unique per
 * run) and any context passthrough keys (`settings`) the scenario's given
 * names; `userExtras` adds per-user keys (a profile `affiliation`,
 * `sections`, `disabled`, `notifications`). Without `sections` the server has
 * its one section "Preprints", with no abstract word limit (`wordCount: 0`,
 * what the section window stores for an empty box). Returns {path, name,
 * users: {key: {username, email, name}}}.
 */
async function seedServer(
    opsApi,
    tag,
    userKeys,
    {locales = null, submissionLocales = null, sections = null, settings = {}, context = {}, userExtras = {}} = {}
) {
    const roleByKey = {
        manager: ['manager'],
        manager2: ['manager'],
        managerauthor: ['manager', 'author'],
        moderator: ['sectionEditor'],
        gone: ['sectionEditor'],
        author: ['author'],
        author2: ['author'],
        reader: ['reader'],
        reader2: ['reader'],
    };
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
            roles: roleByKey[key],
            ...(userExtras[key] || {}),
        };
    });
    const name = `U21 Server ${tag}`;
    const contextSpec = {name: {en: name}, ...context};
    if (locales) {
        contextSpec.supportedLocales = locales;
        contextSpec.supportedFormLocales = locales;
    }
    if (submissionLocales) {
        contextSpec.supportedSubmissionLocales = submissionLocales;
    }
    await opsApi.createContext({
        tag,
        context: contextSpec,
        users: specs,
        sections: sections || [{abbrev: 'PRE', title: {en: 'Preprints'}, wordCount: 0}],
        ...settings,
    });
    return {path: tag, name, users};
}

/** Seed a wizard-resumable draft; returns the scenario response. */
async function seedDraft(opsApi, tag, {context = PK, submitter = 'author.alex', ...rest} = {}) {
    return opsApi.createSubmission({
        tag,
        context,
        submitter,
        submitted: false,
        ...rest,
    });
}

/** Open a draft's wizard at its own address, on "Details". */
async function openDraft(page, contextPath, submissionId, options = {}) {
    await page.goto(wizardUrl(contextPath, submissionId, options));
    await expectWizardOpen(page);
}

/** The id in the wizard's address. */
function openSubmissionId(page) {
    return new URL(page.url()).searchParams.get('id');
}

/**
 * From a page with the backend sidebar, open My Submissions there and press
 * the draft's "Complete submission": the wizard opens at the draft's bare
 * address (Rule 6), on the step "Save for Later" recorded (Rule 6a).
 */
async function reopenFromMySubmissions(mySub, rowText, submissionId) {
    await expect(mySub.menuGroupLink()).toBeVisible({timeout: 30_000});
    await mySub.openView('Active submissions');
    const row = mySub.row(rowText);
    await expect(row).toBeVisible({timeout: 30_000});
    await mySub.completeSubmissionButton(row).click();
    await expectWizardOpen(mySub.page);
    expect(openSubmissionId(mySub.page)).toBe(String(submissionId));
}

/** Every address of one of a message's headers ("To", "Cc", "Bcc"), sorted. */
function addresses(message, header) {
    return (message[header] || []).map((a) => a.Address).sort();
}

/**
 * The start form's confirmation boxes all ticked (or all unticked); returns
 * how many the form offers.
 */
async function expectConfirmations(page, checked) {
    const boxes = startFormConfirmations(page);
    const offered = await boxes.count();
    for (let i = 0; i < offered; i++) {
        await expect(boxes.nth(i)).toBeChecked({checked});
    }
    return offered;
}

/** Whole-text patterns for a list of headings. */
function headingTexts(names) {
    return names.map((name) => new RegExp(`^\\s*${name}\\s*$`));
}

/**
 * On "For Readers", the comments box belongs to the step's last heading
 * (Rule 7a), as a screen reader's list of headings has it: the heading
 * before the box in the page's order is the last of the step's level-2
 * headings. The order is read, not the positions: on screen a section's
 * heading stands beside its fields, at the same height, and the page still
 * scrolls for a moment after the step has opened.
 */
async function expectCommentsBoxUnderLastHeading(page) {
    const box = wizardField(page, new RegExp(`^${MODERATOR_NOTE}`));
    await expect(box).toBeVisible();
    const {under, last} = await box.evaluate((field) => {
        const shown = [...document.querySelectorAll('main :is(h1, h2, h3, h4, h5, h6)')].filter((h) => h.checkVisibility());
        const before = shown.filter((h) => h.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING);
        const name = (h) => (h ? (h.textContent || '').trim() : null);
        return {under: name(before.at(-1)), last: name(shown.filter((h) => h.tagName === 'H2').at(-1))};
    });
    expect(last, "the step's last heading").toBeTruthy();
    expect(under, 'the heading the comments box stands under').toBe(last);
}

/**
 * As the manager of a scratch server, tick or untick the workflow settings'
 * "Disable Submissions" box (Settings → Workflow → Submission).
 */
async function setDisableSubmissions(page, contextPath, disabled) {
    await page.goto(`/index.php/${contextPath}/management/settings/workflow`);
    const checkbox = page.getByRole('checkbox', {name: 'Disable Submissions'});
    await expect(checkbox).toBeVisible({timeout: 20_000});
    if (disabled) {
        await checkbox.check();
    } else {
        await checkbox.uncheck();
    }
    const saved = page.waitForResponse(
        (r) => r.url().includes('/api/v1/contexts/') && r.ok()
    );
    await page.getByRole('button', {name: 'Save', exact: true}).click();
    await saved;
}

/** Open Settings → Server → Sections (the legacy sections grid). */
async function gotoSections(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/management/settings/context`);
    await page.getByRole('tab', {name: 'Sections'}).click();
    await waitForJQueryIdle(page);
    await expect(
        page.getByRole('link', {name: 'Create Section'})
    ).toBeVisible({timeout: 20_000});
}

/**
 * Click a legacy link/control until its AjaxModal answers — the jQuery
 * handlers (re)bind after grid refreshes, and a click that lands before
 * binding is silently lost.
 */
async function openLegacyModal(page, trigger, dialog) {
    await waitForJQueryIdle(page);
    for (let attempt = 0; ; attempt++) {
        await trigger.click();
        try {
            await expect(dialog.first()).toBeVisible({timeout: 5_000});
            return;
        } catch (error) {
            if (attempt >= 2) {
                throw error;
            }
        }
    }
}

/**
 * Set one flag of a section's grid-row Edit form (`editorRestriction` —
 * OPS's spelling of OJS's `editorRestricted` — or `isInactive`) and save.
 * A row's action links live in the NEXT `tr` (patterns.md, legacy grids).
 * Assumes gotoSections() ran.
 */
async function setSectionFlag(page, title, flagName, checked) {
    const row = page.locator('tr').filter({hasText: title}).first();
    await row.locator('a.show_extras').click();
    const dialog = page
        .getByRole('dialog')
        .filter({has: page.locator('#sectionForm')});
    const edit = row
        .locator('xpath=following-sibling::tr[1]')
        .getByRole('link', {name: 'Edit', exact: true});
    await openLegacyModal(page, edit, dialog);
    const box = dialog.locator(`input[name="${flagName}"]`);
    if (checked) {
        await box.check();
    } else {
        await box.uncheck();
    }
    await dialog.getByRole('button', {name: 'Save', exact: true}).click();
    await expect(dialog).toHaveCount(0, {timeout: 20_000});
    await waitForJQueryIdle(page);
}

/**
 * Deactivate a section via its grid row's "Inactive" checkbox (confirm
 * dialog included). Assumes gotoSections() ran.
 */
async function deactivateSection(page, title) {
    const row = page.locator('tr').filter({hasText: title}).first();
    const checkbox = row.locator('input[type="checkbox"]');
    const confirm = page
        .getByRole('dialog')
        .filter({hasText: 'Are you sure you wish to deactivate this section?'});
    await openLegacyModal(page, checkbox, confirm);
    await confirm.getByRole('button', {name: 'OK', exact: true}).click();
    await waitForJQueryIdle(page);
    await expect(checkbox).toBeChecked({timeout: 20_000});
}

/**
 * Open the manager's editorial workflow for a submission (the OPS panel has
 * no "Workflow:" heading; its "Activity Log" button is the landmark).
 */
async function openEditorial(page, contextPath, submissionId) {
    await page.goto(
        `/index.php/${contextPath}/dashboard/editorial?workflowSubmissionId=${submissionId}`
    );
    await expect(
        page.getByRole('button', {name: 'Activity Log', exact: true})
    ).toBeVisible({timeout: 30_000});
}

/**
 * On the open editorial workflow, open "Activity Log" and return the History
 * table's rows (the dialog loads them after it opens; the table bounds the
 * read).
 */
async function activityLogRows(page) {
    await page.getByRole('button', {name: 'Activity Log', exact: true}).click();
    const log = page.getByRole('dialog').filter({hasText: 'Activity Log & Notes'});
    await expect(log.getByRole('table').first()).toBeVisible({timeout: 30_000});
    return log.getByRole('row');
}

/** The author's workflow panel (the preprint's publication tabs). */
function authorWorkflow(page) {
    return page
        .getByRole('dialog')
        .filter({has: page.getByRole('navigation').getByRole('link', {name: 'Preprint', exact: true})});
}

test.describe('Submission wizard (U21)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(420_000));

    test('S1: start a submission', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s1');
        const page = await (await asUser('author.alex')).newPage();
        const mySub = new MySubmissionsPage(page, PK);
        const openStartFromSidebar = async () => {
            await mySub.startNewSubmissionLink().click();
            await page.waitForURL(
                (url) => url.pathname.endsWith('/submission') && !url.searchParams.has('id'),
                {waitUntil: 'commit', timeout: 30_000}
            );
            await expect(page.getByRole('button', {name: 'Begin Submission'})).toBeVisible({timeout: 30_000});
        };

        // The start screen: the sidebar's "Start A New Submission" (Rule 1)
        // shows the start form; publicknowledge has one open section and one
        // submission language, so neither choice renders (Rule 4). The title
        // carries a token of the tag, so My Submissions can be searched for
        // it below.
        const startToken = `${tag}w`;
        await page.goto(`/index.php/${PK}${PK_PREFIX}/dashboard/mySubmissions`);
        await openStartFromSidebar();
        await fillStartForm(page, {title: `Wizard start ${startToken}`});

        // Leaving with a title typed: before "Begin Submission", My
        // Submissions opened from the sidebar opens with nothing asked on the
        // way out (Rule 4): no browser leave-page question, bounded by the
        // arrival on the list, the positive control on the page left for.
        const asked = [];
        const onDialog = async (dialog) => {
            asked.push(`${dialog.type()}: ${dialog.message()}`);
            await dialog.accept().catch(() => {});
        };
        page.on('dialog', onDialog);
        await mySub.openView('Active submissions');
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/);
        await expect(mySub.startNewSubmissionLink()).toBeVisible();
        expect(asked).toEqual([]);
        page.off('dialog', onDialog);

        // "Begin Submission": the form filled the same way again; the wizard
        // opens on "Details" (`beginSubmission` waits for the step), with the
        // new submission's number shown above the heading (Rules 5, 7).
        await openStartFromSidebar();
        await beginSubmission(page, {title: `Wizard start ${startToken}`});
        const id = openSubmissionId(page);
        expect(Number(id)).toBeGreaterThan(0);
        await expect(submissionLine(page)).toContainText(String(id));

        // Signed in afresh in another tab (Rule 5a): the start form, reached
        // through My Submissions (the wizard's own sidebar entry is register
        // A29, not asserted), filled with a token of its own in the title. A
        // second tab of the same browser signs out and back in; back on the
        // first tab "Begin Submission" is refused: the notice shows and the
        // form stays as filled.
        const elsewhereToken = `${tag}e`;
        const elsewhere = `Signed in elsewhere ${elsewhereToken}`;
        await mySub.openView('Active submissions');
        await openStartFromSidebar();
        await fillStartForm(page, {title: elsewhere});
        const tab = await page.context().newPage();
        await tab.goto(`/index.php/${PK}/login/signOut`);
        const login = new LoginPage(tab);
        await login.gotoContext(PK);
        await login.signInRemembered('author.alex', getPassword('author.alex'), false);
        await closeTab(tab);
        const refused = await pressBeginSubmission(page);
        expect(refused.status()).toBe(403);
        await expect(
            pageNotice(
                page,
                'The form could not be submitted. You may have been logged out. Please reload the page and try again.'
            )
        ).toBeVisible();
        expect(openSubmissionId(page)).toBeNull();
        await expect(page.getByRole('button', {name: 'Begin Submission'})).toBeVisible();
        await expect(await startTitleBody(page)).toContainText(elsewhere);
        const offered = await expectConfirmations(page, true);
        // Reload the page: the form is empty (the Title box read once its
        // editor is up, the same boxes unticked).
        await page.reload();
        await expect(page.getByRole('button', {name: 'Begin Submission'})).toBeVisible({timeout: 20_000});
        await expect(await startTitleBody(page)).toHaveText('');
        expect(await expectConfirmations(page, false)).toBe(offered);
        // My Submissions lists no draft titled Signed in elsewhere: the
        // search for its token answers with no row, where the same search
        // finds the draft begun above (the control).
        await mySub.openView('Active submissions');
        await mySub.findRowByTag(startToken);
        await mySub.expectNoRowFor(elsewhereToken);

        // A required field left empty (Rule 5a): "Begin Submission" on the
        // empty form names the empty title under "Title", and the start form
        // stays.
        await openStartFromSidebar();
        await startTitleBody(page);
        await expect(startFormFieldErrors(page)).toHaveCount(0);
        await page.getByRole('button', {name: 'Begin Submission'}).click();
        await expect(startTitleField(page).getByText(FIELD_REQUIRED, {exact: true})).toBeVisible();
        await expect(page.getByRole('button', {name: 'Begin Submission'})).toBeVisible();
        expect(openSubmissionId(page)).toBeNull();

        // No affiliation: a throwaway Author (the seeder creates the account
        // with none) starts a draft the same way: the wizard opens on
        // "Details" and Contributors already lists them, as primary contact
        // (Rule 5).
        const server = await seedServer(opsApi, tag, ['author']);
        const author = server.users.author;
        const bare = await (await asUser(author.username)).newPage();
        await bare.goto(startUrl(server.path));
        await beginSubmission(bare, {title: `Submission ${tag}b`});
        await continueTo(bare, STEPS.files);
        await continueTo(bare, STEPS.contributors);
        const row = contributorRows(bare).filter({hasText: author.name});
        await expect(row).toBeVisible({timeout: 20_000});
        await expect(row.locator('.pkpBadge').filter({hasText: 'Primary Contact'})).toBeVisible();
        await expect(contributorRows(bare)).toHaveCount(1);

        // The "Preprint server" bullet (no "Make a Submission" block plugin,
        // none on the reader site) is asserted in the S13+S14 absence test.
    });

    test('S2: fill every step and submit', async ({opsApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s2');
        const server = await seedServer(opsApi, tag, ['author', 'manager']);
        const author = server.users.author;
        const mine = {context: server.path, submitter: author.username};
        const seeded = await seedDraft(opsApi, `${tag}a`, mine);
        const second = await seedDraft(opsApi, `${tag}b`, mine);
        const title = `Submission ${tag}a`;

        const page = await (await asUser(author.username)).newPage();
        await openDraft(page, server.path, seeded.submissionId);

        // Details: the title arrives pre-filled; the abstract is typed.
        await expectStep(page, STEPS.details);
        await expect(richTextBody(page, CONTROLS.title)).toHaveText(title);
        await fillRichText(page, CONTROLS.abstract, ABSTRACT);
        await continueTo(page, STEPS.files);

        // Upload Files: one galley.
        await addGalleyFile(page);
        await continueTo(page, STEPS.contributors);
        await expect(page).toHaveURL(/#contributors$/);

        // "Back" and the step rail (Rule 8): from Contributors "Back" shows
        // Upload Files again, the tab title names the step and the address's
        // "#…" part follows it; "Back" once more shows Details, which offers
        // no "Back" of its own (positive control: its "Continue", read the
        // same way).
        await backTo(page, STEPS.files);
        await expect(page).toHaveTitle(/^Make a Submission: Upload Files\b/);
        await expect(page).toHaveURL(/#files$/);
        await backTo(page, STEPS.details);
        await expect(page).toHaveTitle(/^Make a Submission: Details\b/);
        await expect(page).toHaveURL(/#details$/);
        await expect(footer(page).getByRole('button', {name: 'Continue', exact: true})).toBeVisible();
        await expect(backButton(page)).toHaveCount(0);

        // In the rail "Upload Files", already reached, is a button that
        // reopens the step directly; "Review", not yet reached, is plain
        // text, and pressing its label changes nothing.
        await expect(railButton(page, STEPS.files)).toHaveCount(1);
        await expect(railUnreached(page, /Review\s*$/)).toBeVisible();
        await expect(railButton(page, /Review\s*$/)).toHaveCount(0);
        await railEntry(page, /Review\s*$/).click();
        await expectStep(page, STEPS.details);
        await expect(page).toHaveURL(/#details$/);
        await gotoStep(page, STEPS.files);
        await expect(page).toHaveURL(/#files$/);
        await continueTo(page, STEPS.contributors);

        // Contributors already lists the author; For Readers' required
        // "Relation status" is answered.
        await expect(contributorRows(page).filter({hasText: author.name})).toBeVisible();
        await continueTo(page, STEPS.readers);
        await expect(page).toHaveURL(/#editors$/);
        await setRelationStatus(page);

        // Review: the check clears with no banner; with no copyright notice
        // there is no "Confirmation" section (scenario 16's control;
        // positive control: the panels read the same way).
        await openReview(page);
        await expect(page).toHaveURL(/#review$/);
        await expect(reviewPanel(page, 'Files')).toBeVisible();
        await expect(reviewPanel(page, 'Details')).toContainText(ABSTRACT);
        await expect(problemsBanner(page)).toHaveCount(0);
        await expect(confirmationHeading(page)).toHaveCount(0);
        await expect(copyrightCheckbox(page)).toHaveCount(0);
        await confirmSubmit(page, {message: SUBMIT_DIALOGS.moderated});
        await expect(page.getByRole('link', {name: 'Review this submission'})).toBeVisible();
        await expect(page.getByRole('link', {name: 'Create a new submission'})).toBeVisible();
        await expect(page.getByRole('link', {name: 'Return to your dashboard'})).toBeVisible();

        // Mailbox: the acknowledgement reaches the author (unique throwaway
        // recipient).
        await pkpMail.find({to: author.email, subject: ACK_SUBJECT, contains: title, timeoutMs: 30_000});

        // "Review this submission" opens the submission's workflow, in the
        // author's own view (the preprint's publication tabs).
        await page.getByRole('link', {name: 'Review this submission'}).click();
        await expect(
            authorWorkflow(page).getByRole('navigation').getByText('Title & Abstract')
        ).toBeVisible({timeout: 30_000});

        // The activity log, read by the server's manager.
        const managerPage = await (await asUser(server.users.manager.username)).newPage();
        await openEditorial(managerPage, server.path, seeded.submissionId);
        await expect(
            (await activityLogRows(managerPage)).filter({hasText: SUBMITTED_LOG_LINE})
        ).toHaveCount(1);

        // The wizard address after submitting answers "Submission complete"
        // with no "Cancel" control (Rules 6, 15, 16); control: the second,
        // unsubmitted draft answers its address with the wizard itself and
        // "Cancel" in its footer.
        await page.goto(wizardUrl(server.path, seeded.submissionId));
        await expect(completeHeading(page)).toBeVisible({timeout: 20_000});
        await expect(page.locator('#cancelSubmission')).toHaveCount(0);
        await openDraft(page, server.path, second.submissionId);
        await expect(footer(page).locator('#cancelSubmission')).toBeVisible();

        // "Back" saves (Rule 9): on the second draft (the scratch server has
        // no moderator assigned) a comment typed on For Readers and "Back"
        // straight after: the footer flashes "Saving" (watched frame by
        // frame, armed before the press) and reads "Last saved…" again.
        // Reopened from My Submissions, the box holds the text.
        const mySub = new MySubmissionsPage(page, server.path);
        const toReaders = async () => {
            await expectStep(page, STEPS.details);
            await continueTo(page, STEPS.files);
            await continueTo(page, STEPS.contributors);
            await continueTo(page, STEPS.readers);
        };
        const firstNote = 'A first note.';
        const note = 'Please note the data set is under embargo.';
        await toReaders();
        await expect(wizardField(page, new RegExp(`^${MODERATOR_NOTE}`))).toBeVisible();
        await fillRichText(page, CONTROLS.moderatorNote, firstNote);
        const backFlash = savingFlash(page, 30_000);
        await backTo(page, STEPS.contributors);
        await backFlash;
        await expect(lastSavedStatus(page)).toContainText(/Last saved .*ago/, {timeout: 30_000});
        await reopenFromMySubmissions(mySub, `${tag}b`, second.submissionId);
        await toReaders();
        await expect(richTextBody(page, CONTROLS.moderatorNote)).toHaveText(firstNote, {timeout: 30_000});

        // The browser's Back button saves the same way, one step back.
        await fillRichText(page, CONTROLS.moderatorNote, note);
        const browserBackFlash = savingFlash(page, 30_000);
        await page.goBack();
        await expectStep(page, STEPS.contributors);
        await browserBackFlash;
        await expect(lastSavedStatus(page)).toContainText(/Last saved .*ago/, {timeout: 30_000});
        await reopenFromMySubmissions(mySub, `${tag}b`, second.submissionId);

        // The comments box: it holds the new text; the draft submitted, its
        // workflow shows the comment as a discussion titled as the box is,
        // the author its only participant, and a copy arrives in the
        // author's mailbox under the same title (Side effects).
        await completeAndSubmitDraft(page, {
            galley: true,
            onReaders: () =>
                expect(richTextBody(page, CONTROLS.moderatorNote)).toHaveText(note, {timeout: 30_000}),
        });
        const discussions = new DiscussionList(page, server.path, DISCUSSIONS);
        await discussions.gotoAuthor(second.submissionId, AUTHOR_DISCUSSIONS);
        await discussions.expectNames([MODERATOR_NOTE]);
        const discussion = await discussions.openDiscussion(MODERATOR_NOTE);
        await discussion.expectParticipants([[author.name, author.username]]);
        await expect(discussion.messageRow(note)).toHaveCount(1);
        const copy = await pkpMail.find({
            to: author.email,
            subject: MODERATOR_NOTE,
            contains: 'under embargo',
            timeoutMs: 30_000,
        });
        expect(copy.To.map((r) => r.Address)).toEqual([author.email]);
    });

    test('S3: save for later and resume', async ({opsApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s3');
        const server = await seedServer(opsApi, tag, ['author']);
        const author = server.users.author;
        const seeded = await seedDraft(opsApi, tag, {
            context: server.path,
            submitter: author.username,
        });
        const second = await seedDraft(opsApi, `${tag}b`, {
            context: server.path,
            submitter: author.username,
        });
        const third = await seedDraft(opsApi, `${tag}c`, {
            context: server.path,
            submitter: author.username,
        });

        const page = await (await asUser(author.username)).newPage();
        // The wizard's autosave clock is the page's own: its timer saves
        // when a minute has passed since the last save. Install the browser
        // clock before the wizard loads so the minute can be handed to the
        // page instead of waited out (A5: no sleeps).
        await page.clock.install();
        await openDraft(page, server.path, seeded.submissionId);
        await expectStep(page, STEPS.details);

        // Autosave: type the title and stop. The wizard saves on its own
        // timer, a minute after the last save (Rule 9): the footer flashes "Saving"
        // and then ticks "Last saved {n} seconds ago". Both waits are bound
        // by the save the wizard itself sends; nothing is pressed.
        const saved = page.waitForResponse(
            (r) =>
                /\/publications\/\d+/.test(r.url()) &&
                ['POST', 'PUT'].includes(r.request().method()) &&
                r.ok(),
            {timeout: 100_000}
        );
        const flashed = savingFlash(page);
        await fillRichText(page, CONTROLS.title, 'Autosave check');
        // Typing has stopped; jump the page's clock past the wizard's
        // one-minute mark so its own timer queues the change, and once more
        // so the next turn of that timer sends it.
        await page.clock.fastForward(61_000);
        await page.clock.fastForward(1_000);
        await saved;
        await flashed;
        await expect(footer(page)).toContainText(/Last saved \d+ seconds? ago/);
        // The line above the step rail now names the draft by the saved title.
        await expect(submissionLine(page)).toContainText('Autosave check');
        await expect(submissionLine(page)).not.toContainText(`Submission ${tag}`);

        // A change typed between saves (Rule 9): the timer's minute runs
        // from the last save, not from the end of typing. Every save the
        // page sends and every "Saving" flash of the footer are counted
        // from here on (the flashes by an observer in the page, which the
        // fake clock does not touch).
        const saves = [];
        page.on('request', (r) => {
            if (/\/publications\/\d+/.test(r.url()) && ['POST', 'PUT'].includes(r.method())) {
                saves.push(r.postData() || '');
            }
        });
        await page.evaluate(() => {
            const node = document.querySelector('.submissionWizard__footer');
            window.__u21Flashes = 0;
            let saving = /Saving/.test(node.textContent || '');
            new MutationObserver(() => {
                const now = /Saving/.test(node.textContent || '');
                if (now && !saving) {
                    window.__u21Flashes++;
                }
                saving = now;
            }).observe(node, {subtree: true, childList: true, characterData: true});
        });
        const flashes = () => page.evaluate(() => window.__u21Flashes);
        // Move the page's clock until the footer reads "Last saved 40
        // seconds ago" (it refreshes every 3 s, so the reading lands at 40
        // to 42), then type in the abstract and stop.
        await page.clock.fastForward(36_000);
        await expect
            .poll(async () => {
                const text = await footer(page).innerText();
                if (!/Last saved 4[0-2] seconds ago/.test(text)) {
                    await page.clock.fastForward(1_000);
                }
                return text;
            }, {timeout: 30_000})
            .toMatch(/Last saved 4[0-2] seconds ago/);
        await fillRichText(page, CONTROLS.abstract, 'Typed between saves.');
        // 15 s after the typing (55 to 57 s after the last save) nothing has
        // been sent and the footer has not flashed (the save that follows
        // below is the bound)…
        await page.clock.fastForward(15_000);
        await expect(footer(page)).toContainText(/Last saved 5\d seconds ago/);
        expect(saves).toHaveLength(0);
        expect(await flashes()).toBe(0);
        // …and the save comes as the footer reaches "Last saved 1 minute
        // ago", about 20 s after the typing, not a minute after it: the
        // clock is moved on only 6 s more (21 to 23 s after the typing).
        const betweenSaved = page.waitForResponse(
            (r) =>
                /\/publications\/\d+/.test(r.url()) &&
                ['POST', 'PUT'].includes(r.request().method()) &&
                r.ok(),
            {timeout: 30_000}
        );
        await page.clock.fastForward(6_000);
        const between = await betweenSaved;
        expect(between.request().postData() || '').toContain('Typed+between+saves.');
        await expect.poll(flashes, {timeout: 20_000}).toBe(1);
        expect(saves).toHaveLength(1);
        await expect(footer(page)).toContainText(/Last saved \d+ seconds? ago/);
        // Then the step left untouched: the footer passes "Last saved 1
        // minute ago" again without flashing "Saving", and nothing is sent
        // (the one save above, counted the same way, is the positive
        // control).
        await page.clock.fastForward(62_000);
        await expect(footer(page)).toContainText('Last saved 1 minute ago', {timeout: 20_000});
        await page.clock.fastForward(3_000);
        await expect(footer(page)).toContainText('Last saved 1 minute ago');
        expect(saves).toHaveLength(1);
        expect(await flashes()).toBe(1);

        // "Save for Later" lands on the Saved for Later screen: a resume
        // link labeled with the author's family name and the title, and the
        // emailed-copy note (Rule 10).
        await saveForLater(page);
        await expect(resumeLink(page, 'Tester — Autosave check')).toBeVisible();
        await expect(
            page.getByText(`We have emailed a copy of this link to you at ${author.email}.`)
        ).toBeVisible();

        // The email arrives with the resume link (scenario 3).
        const message = await pkpMail.find({
            to: author.email,
            subject: 'Resume your submission',
            timeoutMs: 30_000,
        });
        const full = await pkpMail.fullMessage(message.ID);
        const match = /href="([^"]*\/submission\?id=\d+[^"]*)"/.exec(full.HTML || '');
        expect(match, 'the saved-for-later email carries the wizard link').toBeTruthy();
        const link = match[1].replace(/&amp;/g, '&');

        // Signed out, the emailed link shows the Login page (Actors).
        await page.goto(`/index.php/${server.path}/login/signOut`);
        await page.waitForURL((url) => !url.pathname.endsWith('/signOut'), {
            waitUntil: 'commit',
            timeout: 15_000,
        });
        await page.goto(link);
        await expect(page.locator('form#login')).toBeVisible({timeout: 20_000});
        await expect(page.locator('.pkpSteps__buttons')).toHaveCount(0);

        // Resume: sign in and follow the link: the wizard reopens on
        // "Details", the furthest step reached, with "Autosave check" in "Title".
        await new LoginPage(page).signIn(author.username, getPassword(author.username));
        await page.goto(link);
        await expectWizardOpen(page);
        await expectStep(page, STEPS.details);
        await expect(richTextBody(page, CONTROLS.title)).toContainText('Autosave check');

        // Saved from an earlier step (Rule 6a): a second, fresh draft walked
        // by "Continue" to "Review", "Details" reopened from the rail and
        // "Save for Later" pressed there. My Submissions reopens it on
        // "Review", the furthest step reached, not on "Details". Saved again
        // from "Upload Files" in that visit, it still reopens on "Review".
        // Only "Complete submission" (the bare wizard address) reopens it: a
        // reload or a typed "#…" address opens "Details" (register 🐞 A24,
        // not asserted).
        const mySub = new MySubmissionsPage(page, server.path);
        await openDraft(page, server.path, second.submissionId);
        await walkToReview(page, {relation: false});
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
        // (Rule 6a).
        await openDraft(page, server.path, third.submissionId);
        await continueTo(page, STEPS.files);
        await reopenFromMySubmissions(mySub, `${tag}c`, third.submissionId);
        await expectStep(page, STEPS.details);
    });

    test('S4: cancel a draft', async ({opsApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s4');
        const server = await seedServer(opsApi, tag, ['author', 'manager', 'moderator']);
        const author = server.users.author;
        const manager = server.users.manager;
        // The draft the manager cancels carries an assigned Moderator (the
        // scenario API's participants[] key — the control's seeding, not
        // the surface under test); a spare draft bounds the mailbox read.
        const other = await seedDraft(opsApi, tag, {
            context: server.path,
            submitter: author.username,
            participants: [{username: server.users.moderator.username, role: 'sectionEditor'}],
        });
        const spare = await seedDraft(opsApi, `${tag}c`, {
            context: server.path,
            submitter: author.username,
        });
        const otherUrl = wizardUrl(server.path, other.submissionId);

        // Control: the assigned Moderator gets the wizard — Save for Later
        // and Continue offered — but no "Cancel" (Rule 16).
        const moderatorPage = await (await asUser(server.users.moderator.username)).newPage();
        await moderatorPage.goto(otherUrl);
        await expectWizardOpen(moderatorPage);
        await expect(
            footer(moderatorPage).getByRole('button', {name: 'Continue', exact: true})
        ).toBeVisible();
        await expect(
            footer(moderatorPage).getByRole('button', {name: 'Save for Later', exact: true})
        ).toBeVisible();
        await expect(moderatorPage.locator('#cancelSubmission')).toHaveCount(0);

        // The Preprint Server Manager on another author's draft: the footer
        // offers "Cancel"; the warning dialog, then the "Submission
        // cancelled" screen with its two links (Rule 16; on a preprint
        // server the scenario passes only for a manager — the author's own
        // Cancel is register OPS3 and is not exercised here).
        const managerPage = await (await asUser(manager.username)).newPage();
        await managerPage.goto(otherUrl);
        await expectWizardOpen(managerPage);
        // The address noted from the address bar before cancelling, and the
        // server's design around the wizard (the header, a stylesheet, the
        // step rail): the control for the bare page below, read the same way.
        const deletedAddress = managerPage.url();
        expect(deletedAddress).toContain(`id=${other.submissionId}`);
        await expect(appBanner(managerPage)).toBeVisible();
        await expect(managerPage.locator('link[rel="stylesheet"]').first()).toBeAttached();
        await expect(footer(managerPage).locator('#cancelSubmission')).toBeVisible();
        await cancelDraft(managerPage);
        await expect(managerPage.getByRole('link', {name: 'Create a new submission'})).toBeVisible();
        await expect(managerPage.getByRole('link', {name: 'Return to your dashboard'})).toBeVisible();

        // The deleted draft's address: re-typed, it answers only a bare
        // page-not-found error without the server's design: the whole page
        // is the one line "404 Not Found", no header, no stylesheet, no
        // step rail, no links, no tab title (Rule 16).
        const response = await managerPage.goto(deletedAddress);
        expect(response.status()).toBe(404);
        await expect(notFoundHeading(managerPage)).toBeVisible({timeout: 20_000});
        await expect(managerPage.locator('body')).toHaveText('404 Not Found');
        await expect(appBanner(managerPage)).toHaveCount(0);
        await expect(managerPage.locator('link[rel="stylesheet"]')).toHaveCount(0);
        await expect(managerPage.locator('.pkpSteps')).toHaveCount(0);
        await expect(managerPage.getByRole('link')).toHaveCount(0);
        await expect(managerPage).toHaveTitle('');

        // The draft is gone from the author's My Submissions: the "Active
        // submissions" view counts the spare draft alone and lists it
        // (positive control, read the same way), and no row carries the
        // cancelled draft's title.
        const page = await (await asUser(author.username)).newPage();
        const mySub = new MySubmissionsPage(page, server.path);
        await mySub.goto();
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.row(`Submission ${tag}c`)).toBeVisible();
        await expect(mySub.row(new RegExp(`Submission ${tag}(?![a-z0-9])`))).toHaveCount(0);

        // Mailboxes: no email arrives on the cancel, in the author's
        // mailbox or the manager's. Positive control taken the same way:
        // the author's "Save for Later" on the spare draft, whose email is
        // sent after the cancel, so it bounds the silence.
        await page.goto(wizardUrl(server.path, spare.submissionId));
        await expectWizardOpen(page);
        await saveForLater(page);
        await pkpMail.find({to: author.email, subject: 'Resume your submission', timeoutMs: 30_000});
        expect(await pkpMail.count({to: author.email})).toBe(1);
        expect(await pkpMail.count({to: manager.email})).toBe(0);
    });

    test('S5: change settings midway', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s5');
        // Two open sections and two submission languages; the throwaway
        // Author's profile carries a typed affiliation (no registry
        // identifier; a bare string lands under English).
        const server = await seedServer(opsApi, tag, ['author'], {
            locales: ['en', 'fr_CA'],
            submissionLocales: ['en', 'fr_CA'],
            sections: [
                {abbrev: 'PRE', title: {en: 'Preprints'}},
                {abbrev: 'SEC', title: {en: 'Second Section'}},
            ],
            userExtras: {author: {affiliation: `Typed Institute ${tag}`}},
        });
        const author = server.users.author;

        // The draft is started as Author through the start form, so its
        // Contributors entry is the one "Begin Submission" makes, the
        // profile's affiliation copied onto it as typed text (Rule 5).
        const page = await (await asUser(author.username)).newPage();
        await page.goto(startUrl(server.path));
        await beginSubmission(page, {title: `Submission ${tag}`, section: 'Preprints', language: 'English'});
        const submissionId = openSubmissionId(page);

        // The header: what is being submitted, with a "Change" control
        // beside it (Rules 7, 11).
        await expect(submittingToLine(page)).toContainText('Submitting to the Preprints section in English.');
        await expect(submittingToLine(page).getByRole('button', {name: 'Change'})).toBeVisible();

        // "Change Submission Settings", pressed on Upload Files (a galley
        // first, so that Files is satisfied on "Review"): the panel offers
        // the section and the language; the other pair saved, the wizard
        // reloads on "Details" and the line names them.
        await continueTo(page, STEPS.files);
        await addGalleyFile(page);
        const modal = await openChangeSettings(page);
        await expect(modal.getByRole('radio', {name: 'Preprints', exact: true})).toBeChecked();
        await modal.getByRole('radio', {name: 'Second Section', exact: true}).check();
        await modal.getByRole('radio', {name: 'French (Canada)', exact: true}).check();
        await modal.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(submittingToLine(page)).toContainText(
            /Submitting to the Second Section section in French/,
            {timeout: 30_000}
        );
        await expectStep(page, STEPS.details);

        // Review, one panel per language: press "Continue" until Review: the
        // Details and For Readers panels each appear twice, once per language
        // (Rule 12); Files once (positive control, read the same way).
        await walkToReview(page);
        await expect(reviewPanel(page, /^Details \(/)).toHaveCount(2);
        await expect(reviewPanel(page, 'Details (English)')).toBeVisible();
        await expect(reviewPanel(page, 'Details (French (Canada))')).toBeVisible();
        await expect(reviewPanel(page, /^For Readers \(/)).toHaveCount(2);
        await expect(reviewPanel(page, 'For Readers (English)')).toBeVisible();
        await expect(reviewPanel(page, 'For Readers (French (Canada))')).toBeVisible();
        await expect(reviewPanel(page, 'Files')).toHaveCount(1);

        // Review, the new language's values (Rule 11, A13): the problems
        // banner; the French Details panel asks for the title (the English
        // one, holding the typed title, does not: the control read the same
        // way); the Contributors panel asks for the given name in French,
        // with no complaint about the affiliation copied from the profile
        // (the given-name sentence in the same panel is the positive
        // control); "Submit" is disabled.
        await expect(problemsBanner(page)).toContainText(PROBLEMS_BANNER);
        await expect(
            reviewItem(reviewPanel(page, 'Details (French (Canada))'), 'Title')
        ).toContainText(FIELD_REQUIRED);
        const englishTitle = reviewItem(reviewPanel(page, 'Details (English)'), 'Title');
        await expect(englishTitle).toContainText(`Submission ${tag}`);
        await expect(englishTitle).not.toContainText(FIELD_REQUIRED);
        const contributorsPanel = reviewPanel(page, 'Contributors');
        const expectGivenNameAlone = async () => {
            await expect(contributorsPanel).toContainText(GIVEN_NAME_MISSING);
            await expect(contributorsPanel.getByText(/affiliation name is missing/i)).toHaveCount(0);
            await expect(submitButton(page)).toBeDisabled();
        };
        await expectGivenNameAlone();

        // Review, the given name typed (A13): the Contributors panel's
        // "Edit" goes back to Contributors; the Author types the given name
        // in French in the entry's "Edit" window and saves. The users[]
        // builder takes no country and the window requires one, so one is
        // picked first. The window stays open and refuses until the
        // affiliation's French name is typed too; nothing is saved, and
        // "Review" still names the given name alone.
        await editFromReviewPanel(page, 'Contributors');
        await expectStep(page, STEPS.contributors);
        const entry = await openContributorEdit(page, author.name);
        await contributorCountry(entry).selectOption('CA');
        await contributorInput(entry, 'givenName-fr_CA').fill('Adèle');
        const saved = await saveContributorEdit(entry);
        expect(saved.status()).toBe(400);
        await expect(contributorAffiliations(entry)).toContainText(
            'Please provide affiliation name in the submission primary locale.'
        );
        await expect(entry).toHaveCount(1);
        await closeContributorEdit(entry);
        await continueTo(page, STEPS.readers);
        await openReview(page);
        await expectGivenNameAlone();

        // Positive control for the one-section bullets: this server's start
        // form offers the "Section" and "Submission Language" lists.
        await page.goto(startUrl(server.path));
        await expect(startFormLegend(page, 'Section')).toBeVisible({timeout: 20_000});
        await expect(startFormLegend(page, 'Submission Language')).toBeVisible();
        await expect(page.getByRole('radio', {name: 'Second Section', exact: true})).toBeVisible();
        await expect(page.getByRole('radio', {name: 'French (Canada)', exact: true})).toBeVisible();

        // One section, one language: the start form. On a second server at
        // the builder's defaults the form shows neither list; a title alone
        // begins the draft and the wizard opens on Details (Rule 4).
        const single = await seedServer(opsApi, `${tag}s`, ['author']);
        const singlePage = await (await asUser(single.users.author.username)).newPage();
        await singlePage.goto(startUrl(single.path));
        await expect(
            singlePage.getByRole('button', {name: 'Begin Submission'})
        ).toBeVisible({timeout: 20_000});
        await expect(startFormLegend(singlePage, 'Section')).toHaveCount(0);
        await expect(startFormLegend(singlePage, 'Submission Language')).toHaveCount(0);
        await expect(singlePage.getByRole('radio')).toHaveCount(0);
        await beginSubmission(singlePage, {title: 'Single section'});

        // One section, one language: the wizard header: no "Submitting to…"
        // line and no "Change" control (Rule 11; the first server's line
        // above is the control, the draft's own line here the landmark).
        await expect(submissionLine(singlePage)).toContainText('Single section');
        await expect(submittingToLine(singlePage)).toHaveCount(0);
        await expect(singlePage.getByText(/^Submitting to the/)).toHaveCount(0);
        await expect(singlePage.getByRole('button', {name: 'Change', exact: true})).toHaveCount(0);

        // Control: the first server's draft, reopened from My Submissions,
        // still names the new section and language.
        const mySub = new MySubmissionsPage(page, server.path);
        await mySub.goto();
        await reopenFromMySubmissions(mySub, tag, submissionId);
        await expect(submittingToLine(page)).toContainText(
            /Submitting to the Second Section section in French/
        );
    });

    test('S6: validation blocks an empty submission', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s6');
        const page = await (await asUser('author.alex')).newPage();
        const beginOnSeeded = async (title) => {
            await page.goto(startUrl(PK, {localePrefix: PK_PREFIX}));
            await beginSubmission(page, {title});
            return openSubmissionId(page);
        };

        // Straight to Review: a fresh draft begun on the start form, its
        // title alone typed, "Continue" alone. The problems banner; the
        // missing galley on Files (the required type is the server's
        // "Preprint Text" component, OPS1) and the abstract on Details;
        // "Submit" is disabled (Rules 12 to 14).
        await beginOnSeeded(`Submission ${tag}`);
        await walkToReview(page, {relation: false});
        await expect(problemsBanner(page)).toContainText(PROBLEMS_BANNER);
        const filesPanel = reviewPanel(page, 'Files');
        const abstractItem = reviewItem(reviewPanel(page, 'Details'), 'Abstract');
        await expect(filesPanel).toContainText(NO_PREPRINT_TEXT);
        await expect(abstractItem).toContainText(FIELD_REQUIRED);
        await expect(submitButton(page)).toBeDisabled();

        // "Edit" on the Files panel jumps back to Upload Files; with a
        // galley of the required type the file's complaint is gone (the
        // abstract's stays: the control that the check ran again).
        await editFromReviewPanel(page, 'Files');
        await expectStep(page, STEPS.files);
        await addGalleyFile(page);
        await openReview(page, {viaRail: true});
        await expect(abstractItem).toContainText(FIELD_REQUIRED);
        await expect(filesPanel).not.toContainText(NO_PREPRINT_TEXT);
        await expect(submitButton(page)).toBeDisabled();

        // Control: every item fixed (the abstract, and the server's required
        // "Relation status"): the banner is gone and "Submit" is enabled.
        await editFromReviewPanel(page, 'Details');
        await expectStep(page, STEPS.details);
        await fillRichText(page, CONTROLS.abstract, ABSTRACT);
        await gotoStep(page, STEPS.readers);
        await setRelationStatus(page);
        await openReview(page);
        await expect(abstractItem).toContainText(ABSTRACT);
        await expect(abstractItem).not.toContainText(FIELD_REQUIRED);
        await expect(problemsBanner(page)).toHaveCount(0);
        await expect(submitButton(page)).toBeEnabled();

        // A contributor named in another language only: on a bilingual
        // scratch server a second draft's co-author is named in English, then
        // the submission language is switched to French through "Change
        // Submission Settings" (Rule 11), so the co-author has a name in
        // another of the server's languages and none in the submission
        // language. Review: the banner, the Contributors panel's complaint,
        // and a disabled Submit (Rule 13).
        const server = await seedServer(opsApi, tag, ['author'], {
            locales: ['en', 'fr_CA'],
            submissionLocales: ['en', 'fr_CA'],
        });
        const bilingual = await seedDraft(opsApi, `${tag}b`, {
            context: server.path,
            submitter: server.users.author.username,
            ...WITH_GALLEY,
        });
        const second = await (await asUser(server.users.author.username)).newPage();
        await openDraft(second, server.path, bilingual.submissionId);
        await expect(submittingToLine(second)).toContainText('in English.');
        await continueTo(second, STEPS.files);
        await continueTo(second, STEPS.contributors);
        await addContributor(second, {givenName: 'Cora', email: `${tag}co@mail.test`});
        const settings = await openChangeSettings(second);
        await settings.getByRole('radio', {name: 'French (Canada)', exact: true}).check();
        await settings.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(submittingToLine(second)).toContainText('French (Canada)', {timeout: 30_000});
        await walkToReview(second);
        await expect(problemsBanner(second)).toContainText(PROBLEMS_BANNER);
        await expect(reviewPanel(second, 'Contributors')).toContainText(GIVEN_NAME_MISSING);
        await expect(submitButton(second)).toBeDisabled();

        // A section that waives abstracts (Rule 13): the seeded server's one
        // section requires an abstract, so a scratch server carries a second
        // section seeded `abstractsNotRequired: true`. A third draft begun in
        // it: its "Abstract" label carries no "Required" mark (positive
        // control: "Title" does); straight to Review, the Details panel
        // raises no abstract complaint, while the Files panel's shows the
        // check ran (the first draft's abstract complaint is the control
        // that a section can ask for one).
        const waiving = await seedServer(opsApi, `${tag}w`, ['author'], {
            sections: [
                {abbrev: 'PRE', title: {en: 'Preprints'}},
                {abbrev: 'WAV', title: {en: 'Waived'}, abstractsNotRequired: true},
            ],
        });
        const waivingPage = await (await asUser(waiving.users.author.username)).newPage();
        await waivingPage.goto(startUrl(waiving.path));
        await beginSubmission(waivingPage, {title: `Submission ${tag}w`, section: 'Waived'});
        await expect(submittingToLine(waivingPage)).toContainText('Submitting to the Waived section');
        await expect(wizardFieldLabel(waivingPage, /^Title/)).toContainText('Required');
        await expect(wizardFieldLabel(waivingPage, /^Abstract/)).toBeVisible();
        await expect(wizardFieldLabel(waivingPage, /^Abstract/)).not.toContainText('Required');
        await walkToReview(waivingPage);
        await expect(problemsBanner(waivingPage)).toContainText(PROBLEMS_BANNER);
        await expect(reviewPanel(waivingPage, 'Files')).toContainText(NO_PREPRINT_TEXT);
        const waivedDetails = reviewPanel(waivingPage, 'Details');
        await expect(reviewItem(waivedDetails, 'Abstract')).toContainText('None provided');
        await expect(waivedDetails).not.toContainText(FIELD_REQUIRED);

        // "Submit" pressed during the check (Rule 12): a fourth draft with no
        // galley. The check's own request is held back, so "Checking your
        // submission" still shows when "Submit" is pressed and confirmed; the
        // submission is refused, and the banner and the Files panel's
        // complaint show; so they do once the check is let through.
        const early = await beginOnSeeded(`Submission ${tag}h`);
        await continueTo(page, STEPS.files);
        await continueTo(page, STEPS.contributors);
        await continueTo(page, STEPS.readers);
        await setRelationStatus(page);
        const check = await holdSubmissionCheck(page);
        await continueTo(page, STEPS.review);
        await check.asked;
        await expect(checkingOverlay(page)).toBeVisible();
        const dialog = await pressSubmit(page);
        await expect(checkingOverlay(page)).toBeVisible();
        const submitted = page.waitForResponse(
            (r) =>
                r.url().includes(`/submissions/${early}/submit`) &&
                r.request().method() === 'POST' &&
                !isSubmissionCheck(r.request()),
            {timeout: 45_000}
        );
        await dialog.getByRole('button', {name: 'Submit', exact: true}).click();
        expect((await submitted).status()).toBe(400);
        await expect(problemsBanner(page)).toContainText(PROBLEMS_BANNER, {timeout: 30_000});
        await expect(filesPanel).toContainText(NO_PREPRINT_TEXT);
        const checked = page.waitForResponse((r) => isSubmissionCheck(r.request()));
        check.release();
        await checked;
        await expect(checkingOverlay(page)).toHaveCount(0);
        await expect(problemsBanner(page)).toBeVisible();
        await expect(filesPanel).toContainText(NO_PREPRINT_TEXT);
        await expect(submitButton(page)).toBeDisabled();
        await expect(completeHeading(page)).toHaveCount(0);

        // Two required file types missing: on a server that also requires the
        // Research Instrument, a draft with no galley: the Files panel names
        // both types, and after a galley of the first only the other.
        const strict = await seedServer(opsApi, `${tag}c`, ['author'], {
            settings: {components: {'Research Instrument': {required: true}}},
        });
        const two = await seedDraft(opsApi, `${tag}c`, {
            context: strict.path,
            submitter: strict.users.author.username,
        });
        const strictPage = await (await asUser(strict.users.author.username)).newPage();
        await openDraft(strictPage, strict.path, two.submissionId);
        await walkToReview(strictPage);
        const strictFiles = reviewPanel(strictPage, 'Files');
        await expect(problemsBanner(strictPage)).toContainText(PROBLEMS_BANNER);
        await expect(strictFiles).toContainText(
            /You must upload at least one of each of the following file types: (Preprint Text, Research Instrument|Research Instrument, Preprint Text)\./
        );
        await editFromReviewPanel(strictPage, 'Files');
        await expectStep(strictPage, STEPS.files);
        await addGalleyFile(strictPage);
        await openReview(strictPage, {viaRail: true});
        await expect(strictFiles).toContainText('You must upload at least one Research Instrument file.');
        await expect(strictFiles).not.toContainText(/at least one of each/);
        await expect(submitButton(strictPage)).toBeDisabled();
    });

    test('S7: the server stops accepting submissions', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s7');
        const server = await seedServer(opsApi, tag, ['manager', 'author']);

        // The bookmark: with submissions open the author's sidebar offers the
        // entry (Rule 1; the control for its absence below), and the start
        // form is filled and left open.
        const authorPage = await (await asUser(server.users.author.username)).newPage();
        const mySub = new MySubmissionsPage(authorPage, server.path);
        await mySub.goto();
        await expect(mySub.startNewSubmissionLink()).toBeVisible({timeout: 20_000});
        await authorPage.goto(startUrl(server.path));
        await fillStartForm(authorPage, {title: 'Open meanwhile'});

        // Closing: the manager, in a browser session of their own, disables
        // submissions (Rule 2).
        const managerPage = await (await asUser(server.users.manager.username)).newPage();
        await setDisableSubmissions(managerPage, server.path, true);

        // The form left open (Rule 5a): "Begin Submission" is refused with
        // the notice, nothing under a field, no wizard, the form as filled.
        const refused = await pressBeginSubmission(authorPage);
        expect(refused.ok()).toBe(false);
        await expect(
            pageNotice(authorPage, 'This server is not accepting submissions at this time.')
        ).toBeVisible();
        await expect(authorPage.getByRole('button', {name: 'Begin Submission'})).toBeVisible();
        await expect(startFormFieldErrors(authorPage)).toHaveCount(0);
        expect(openSubmissionId(authorPage)).toBeNull();
        await expect(await startTitleBody(authorPage)).toHaveText('Open meanwhile');
        await expectConfirmations(authorPage, true);

        // The sidebar and the bookmark: the entry is gone (the sidebar's own
        // list entry is the control), and the typed address shows only the
        // not-accepting notice (its first sentence; the tail is register
        // ❓ A3).
        await mySub.goto();
        await expect(mySub.menuGroupLink()).toBeVisible({timeout: 30_000});
        await expect(mySub.startNewSubmissionLink()).toHaveCount(0);
        await authorPage.goto(startUrl(server.path));
        await expect(
            authorPage.getByText(/This server is not accepting submissions at this time\./)
        ).toBeVisible({timeout: 20_000});
        await expect(authorPage.getByRole('button', {name: 'Begin Submission'})).toHaveCount(0);

        // Control: switched back on, the sidebar entry returns.
        await setDisableSubmissions(managerPage, server.path, false);
        await mySub.goto();
        await expect(mySub.startNewSubmissionLink()).toBeVisible({timeout: 20_000});
    });

    test('S8: a draft outlives the closing', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s8');
        const server = await seedServer(opsApi, tag, ['manager', 'author']);
        const seeded = await seedDraft(opsApi, tag, {
            context: server.path,
            submitter: server.users.author.username,
        });

        // The manager closes submissions after the draft was started.
        const managerPage = await (await asUser(server.users.manager.username)).newPage();
        await setDisableSubmissions(managerPage, server.path, true);

        // Control: on the closed server the author's sidebar offers no
        // "Start A New Submission" (scenario 7; its list entry is the bound).
        const page = await (await asUser(server.users.author.username)).newPage();
        const mySub = new MySubmissionsPage(page, server.path);
        await mySub.goto();
        await expect(mySub.menuGroupLink()).toBeVisible({timeout: 30_000});
        await expect(mySub.startNewSubmissionLink()).toHaveCount(0);

        // The draft still opens as the normal wizard, and completing it still
        // submits (as built, ⚠ A1 open on intent).
        await reopenFromMySubmissions(mySub, tag, seeded.submissionId);
        await completeAndSubmitDraft(page, {galley: true});
    });

    test('S9: a user with no role submits', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s9');
        // A scratch server whose roles have never been edited (Rule 3a):
        // its Preprint Server Manager, an Author with no other role, and
        // two bare readers.
        const server = await seedServer(opsApi, tag, ['manager', 'author', 'reader', 'reader2']);

        // The bare reader holds no Author role yet: the profile's Roles tab
        // shows the self-registration "Author" box unchecked. (Checked
        // before any visit to the start screen — the enrolment timing
        // itself is register OPS2 and is not asserted.)
        const readerPage = await (await asUser(server.users.reader.username)).newPage();
        await readerPage.goto(`/index.php/${server.path}/user/profile`);
        await readerPage.getByRole('tab', {name: 'Roles'}).click();
        // Other servers' role checkboxes sit collapsed in the tab's
        // "other contexts" drawer (#userGroupExtraFormFields) — this
        // server's own Author box is the one outside it.
        const authorBox = readerPage.locator(
            'xpath=//form[@id="rolesForm"]//input[starts-with(@name, "authorGroup") and not(ancestor::div[@id="userGroupExtraFormFields"])]'
        );
        await expect(authorBox).toBeVisible({timeout: 20_000});
        await expect(authorBox).not.toBeChecked();

        // The start screen admits them: type No role in "Title" and press
        // "Begin Submission": the wizard opens on its first step,
        // "Details" (Rule 3; beginSubmission waits for that step).
        await readerPage.goto(startUrl(server.path));
        await beginSubmission(readerPage, {title: 'No role'});
        await expect(submissionLine(readerPage)).toContainText('No role');

        // Afterwards the account holds the server's Author role.
        await readerPage.goto(`/index.php/${server.path}/user/profile`);
        await readerPage.getByRole('tab', {name: 'Roles'}).click();
        await expect(
            readerPage.locator(
                'xpath=//form[@id="rolesForm"]//input[starts-with(@name, "authorGroup") and not(ancestor::div[@id="userGroupExtraFormFields"])]'
            )
        ).toBeChecked({timeout: 20_000});

        // Control: the manager turns off the Author role's
        // self-registration; a second bare reader now gets "Not Allowed".
        const managerPage = await (await asUser(server.users.manager.username)).newPage();
        await managerPage.goto(`/index.php/${server.path}/management/settings/access`);
        await managerPage.locator('#roles-button').click();
        const authorRow = managerPage.locator('tr.gridRow').filter({
            has: managerPage.getByText('Author', {exact: true}),
        });
        await authorRow.locator('a.show_extras').click();
        await managerPage.getByRole('link', {name: 'Edit', exact: true}).click();
        const selfReg = managerPage.getByLabel('Allow user self-registration');
        await expect(selfReg).toBeVisible({timeout: 20_000});
        await selfReg.uncheck();
        await managerPage.getByRole('button', {name: 'OK', exact: true}).click();
        await expect(selfReg).toBeHidden({timeout: 20_000});

        // The roles that may submit: with self-registration still off, the
        // Author and the Preprint Server Manager each open "Make a
        // Submission" and get the start form, ending in "Begin Submission",
        // not the "Not Allowed" page (a preprint server has no Editor; its
        // Moderator is enrolled as Author on the visit, register OPS2, not
        // asserted). The "Not Allowed" heading's positive control is the
        // second reader's page below, read the same way.
        const authorPage = await (await asUser(server.users.author.username)).newPage();
        for (const [who, rolePage] of [['author', authorPage], ['manager', managerPage]]) {
            await rolePage.goto(startUrl(server.path));
            await expect(
                rolePage.getByRole('button', {name: 'Begin Submission'}),
                `${who}: the start form's "Begin Submission"`
            ).toBeVisible({timeout: 20_000});
            await expect(
                rolePage.getByRole('heading', {name: /Make a Submission/}).first(),
                `${who}: the start form's heading`
            ).toBeVisible();
            await expect(
                rolePage.getByRole('heading', {name: 'Not Allowed'}),
                `${who}: no "Not Allowed" page`
            ).toHaveCount(0);
        }

        const reader2Page = await (await asUser(server.users.reader2.username)).newPage();
        await reader2Page.goto(startUrl(server.path));
        await expect(
            reader2Page.getByRole('heading', {name: 'Not Allowed'})
        ).toBeVisible({timeout: 20_000});
        // The page's explanation is a raw locale code on a preprint server
        // (register OPS7, not asserted); the start form staying withheld is
        // the control.
        await expect(
            reader2Page.getByRole('button', {name: 'Begin Submission'})
        ).toHaveCount(0);
    });

    test('S10: all contributors are acknowledged', async ({opsApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s10');

        /** Seed a draft with its galley, add the contributors asked for on screen, and submit; returns the title. */
        const submitDraft = async (server, draftTag, {contributors = [], extra = {}} = {}) => {
            const author = server.users.author;
            const draft = await seedDraft(opsApi, draftTag, {
                context: server.path,
                submitter: author.username,
                ...WITH_GALLEY,
                ...extra,
            });
            const page = await (await asUser(author.username)).newPage();
            await openDraft(page, server.path, draft.submissionId);
            await completeAndSubmitDraft(page, {
                onContributors: async () => {
                    for (const contributor of contributors) {
                        await addContributor(page, contributor);
                    }
                },
            });
            await page.close();
            return `Submission ${draftTag}`;
        };

        // A fresh server's "Submission Confirmation" is all authors (the
        // default), with a second Author on it.
        const server = await seedServer(opsApi, `${tag}a`, ['author', 'author2']);
        const {author, author2} = server.users;

        // A second contributor with a distinct email, added on screen: the
        // line above the step rail and the Saved for Later link name "Tester
        // et al."; opened from that link and submitted, one acknowledgement
        // goes to the author, one to the contributor.
        const coEmail = `${tag}aco@mail.test`;
        const title = `Submission ${tag}a1`;
        const draft = await seedDraft(opsApi, `${tag}a1`, {
            context: server.path,
            submitter: author.username,
            ...WITH_GALLEY,
        });
        const page = await (await asUser(author.username)).newPage();
        await openDraft(page, server.path, draft.submissionId);
        await continueTo(page, STEPS.files);
        await continueTo(page, STEPS.contributors);
        await addContributor(page, {givenName: 'Cora', email: coEmail});
        await expect(submissionLine(page)).toHaveText(
            new RegExp(`^\\s*${draft.submissionId}\\s*/\\s*Tester et al\\.\\s*/\\s*${title}\\s*$`)
        );
        await saveForLater(page);
        await resumeLink(page, `Tester et al. — ${title}`).click();
        await expectWizardOpen(page);
        await expectStep(page, STEPS.contributors);
        await continueTo(page, STEPS.readers);
        await setRelationStatus(page);
        await openReview(page);
        await expect(problemsBanner(page)).toHaveCount(0);
        await confirmSubmit(page);
        const own = await pkpMail.find({to: author.email, contains: title, subject: ACK_SUBJECT});
        expect(addresses(await pkpMail.fullMessage(own.ID), 'To')).toEqual([author.email]);
        const co = await pkpMail.find({to: coEmail});
        expect(co.Subject).toContain(COAUTHOR_ACK_SUBJECT);
        const coFull = await pkpMail.fullMessage(co.ID);
        expect(coFull.Text).toContain(COAUTHOR_ACK_TEXT);
        expect(addresses(coFull, 'To')).toEqual([coEmail]);

        // Two authors, two more contributors: a draft on which the second
        // Author is a participant (seeded, as the manager's "Assign" leaves
        // it). One acknowledgement, addressed to both authors, greets both by
        // name and names both usernames; one other message goes to both added
        // contributors.
        const [thirdEmail, fourthEmail] = [`${tag}aco3@mail.test`, `${tag}aco4@mail.test`];
        const sharedTitle = await submitDraft(server, `${tag}a2`, {
            contributors: [
                {givenName: 'Cleo', familyName: 'Third', email: thirdEmail},
                {givenName: 'Dora', familyName: 'Fourth', email: fourthEmail},
            ],
            extra: {participants: [{username: author2.username, role: 'author'}]},
        });
        const shared = await pkpMail.find({to: author2.email, contains: sharedTitle, subject: ACK_SUBJECT});
        const sharedFull = await pkpMail.fullMessage(shared.ID);
        expect(addresses(sharedFull, 'To')).toEqual([author.email, author2.email].sort());
        for (const text of [author.name, author2.name, author.username, author2.username]) {
            expect(sharedFull.Text).toContain(text);
        }
        const named = await pkpMail.find({to: thirdEmail});
        const namedFull = await pkpMail.fullMessage(named.ID);
        expect(namedFull.Text).toContain(COAUTHOR_ACK_TEXT);
        expect(addresses(namedFull, 'To')).toEqual([thirdEmail, fourthEmail].sort());
        expect((await pkpMail.find({to: fourthEmail})).ID).toBe(named.ID);
        expect(await pkpMail.count({to: author.email, contains: sharedTitle, subject: ACK_SUBJECT})).toBe(1);
        expect(await pkpMail.count({to: thirdEmail})).toBe(1);
        expect(await pkpMail.count({to: fourthEmail})).toBe(1);

        // Control: under all authors, a submission whose only contributor is
        // the author produces exactly one acknowledgement.
        const controlTitle = await submitDraft(server, `${tag}a3`);
        await pkpMail.find({to: author.email, contains: controlTitle, subject: ACK_SUBJECT});
        expect(await pkpMail.count({to: author.email, contains: controlTitle})).toBe(1);

        // Copies: a server that copies its contact and an extra address (the
        // Emails keys). The author's acknowledgement carries both as Bcc and
        // nothing as Cc; the contributor's goes to them alone.
        const contactEmail = `${tag}ct@mail.test`;
        const copyEmail = `${tag}cc@mail.test`;
        const copying = await seedServer(opsApi, `${tag}b`, ['author'], {
            context: {contactName: 'Cora Contact', contactEmail},
            settings: {
                submissionAcknowledgement: 'allAuthors',
                copySubmissionAckPrimaryContact: true,
                copySubmissionAckAddress: copyEmail,
            },
        });
        const copiedCo = `${tag}bco@mail.test`;
        const copiedTitle = await submitDraft(copying, `${tag}b1`, {
            contributors: [{givenName: 'Cora', email: copiedCo}],
        });
        const copied = await pkpMail.find({
            to: copying.users.author.email,
            contains: copiedTitle,
            subject: ACK_SUBJECT,
        });
        const copiedFull = await pkpMail.fullMessage(copied.ID);
        expect(addresses(copiedFull, 'To')).toEqual([copying.users.author.email]);
        expect(addresses(copiedFull, 'Bcc')).toEqual([contactEmail, copyEmail].sort());
        expect(addresses(copiedFull, 'Cc')).toEqual([]);
        const alone = await pkpMail.fullMessage((await pkpMail.find({to: copiedCo})).ID);
        expect(addresses(alone, 'To')).toEqual([copiedCo]);
        expect(addresses(alone, 'Cc')).toEqual([]);
        expect(addresses(alone, 'Bcc')).toEqual([]);

        // Submitting author only: one email, in the author's mailbox; none
        // reaches the other contributor (bounded by the author's).
        const only = await seedServer(opsApi, `${tag}c`, ['author'], {
            settings: {submissionAcknowledgement: 'submittingAuthor'},
        });
        const onlyCo = `${tag}cco@mail.test`;
        const onlyTitle = await submitDraft(only, `${tag}c1`, {
            contributors: [{givenName: 'Cora', email: onlyCo}],
        });
        await pkpMail.expectNone({
            to: onlyCo,
            afterControl: {to: only.users.author.email, contains: onlyTitle},
        });
        expect(await pkpMail.count({to: only.users.author.email})).toBe(1);

        // Off: no acknowledgement arrives (bounded by the manager's
        // needs-an-editor mail for the same submission). The completion
        // screen's wording is register 🐞 A7, not asserted.
        const off = await seedServer(opsApi, `${tag}d`, ['author', 'manager'], {
            settings: {submissionAcknowledgement: 'off'},
        });
        const offTitle = await submitDraft(off, `${tag}d1`);
        await pkpMail.expectNone({
            to: off.users.author.email,
            afterControl: {to: off.users.manager.email, contains: offTitle},
        });
    });

    test('S11: moderators learn of the new submission', async ({opsApi, pkpMail, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s11');
        // One server with French as a second interface language and three
        // sections: Alpha with the Moderator assigned, Beta with nobody,
        // Gamma whose one assigned moderator has a disabled account; a second
        // manager with "Do not send me an email…" ticked for the
        // needs-an-editor alert.
        const server = await seedServer(
            opsApi,
            tag,
            ['manager', 'manager2', 'moderator', 'gone', 'author'],
            {
                locales: ['en', 'fr_CA'],
                sections: [
                    {abbrev: 'ALP', title: {en: 'Alpha'}, wordCount: 0},
                    {abbrev: 'BET', title: {en: 'Beta'}, wordCount: 0},
                    {abbrev: 'GAM', title: {en: 'Gamma'}, wordCount: 0},
                ],
                userExtras: {
                    manager2: {notifications: {notificationEditorAssignmentRequired: {email: false}}},
                    moderator: {sections: ['ALP']},
                    gone: {sections: ['GAM'], disabled: true},
                },
            }
        );
        const {manager, manager2, moderator, gone, author} = server.users;
        const authorPage = await (await asUser(author.username)).newPage();
        const submitTo = async (section, suffix) => {
            const draft = await seedDraft(opsApi, `${tag}${suffix}`, {
                context: server.path,
                submitter: author.username,
                section,
                ...WITH_GALLEY,
            });
            await openDraft(authorPage, server.path, draft.submissionId);
            await completeAndSubmitDraft(authorPage);
            return {submissionId: draft.submissionId, title: `Submission ${tag}${suffix}`};
        };

        // The section with a moderator: the submission on the Moderator's
        // Dashboard and their row in Participants.
        const staffed = await submitTo('ALP', 'a');
        const moderatorPage = await (await asUser(moderator.username)).newPage();
        await moderatorPage.goto(`/index.php/${server.path}/dashboard/editorial`);
        await new MySubmissionsPage(moderatorPage, server.path).findRowByTag(`${tag}a`);
        const moderatorParticipants = new ParticipantsPanel(moderatorPage, server.path);
        await moderatorParticipants.goto(staffed.submissionId, {menuKey: PRODUCTION});
        await expect(moderatorParticipants.row(moderator.name)).toBeVisible({timeout: 30_000});

        // The section with none: the manager's email and Tasks line. Bounded
        // by that email, sent by the later submit: no such email for the
        // submission that got its moderator (the control), and none at all in
        // the Moderator's mailbox (as built, OPS10).
        const unstaffed = await submitTo('BET', 'b');
        const alert = {to: manager.email, contains: unstaffed.title, subject: NEEDS_EDITOR_SUBJECT};
        await pkpMail.expectNone({
            to: manager.email,
            contains: staffed.title,
            subject: NEEDS_EDITOR_SUBJECT,
            afterControl: alert,
        });
        await pkpMail.expectNone({to: moderator.email, afterControl: alert});
        const openTasks = async (page) => {
            await page.goto(`/index.php/${server.path}/dashboard/editorial`);
            const tasks = new TasksPanel(page);
            await tasks.open();
            return tasks;
        };
        const managerPage = await (await asUser(manager.username)).newPage();
        const managerTasks = await openTasks(managerPage);
        await expect(managerTasks.sentence(managerTasks.row(unstaffed.title))).toContainText(NEEDS_EDITOR_TASK);

        // The manager who turned the email off: the same line in the Tasks
        // panel, and no email (bounded by the first manager's, sent by the
        // same submit).
        const quietPage = await (await asUser(manager2.username)).newPage();
        const quietTasks = await openTasks(quietPage);
        await expect(quietTasks.sentence(quietTasks.row(unstaffed.title))).toContainText(NEEDS_EDITOR_TASK);
        await pkpMail.expectNone({to: manager2.email, afterControl: alert});

        // The disabled moderator alone: the submit goes through ("Submission
        // complete", read by `completeAndSubmitDraft`), the manager gets the
        // email, and Participants does not list the disabled moderator (the
        // author's own row is the control that the panel rendered).
        const orphaned = await submitTo('GAM', 'c');
        await pkpMail.find({to: manager.email, contains: orphaned.title, subject: NEEDS_EDITOR_SUBJECT});
        const managerParticipants = new ParticipantsPanel(managerPage, server.path);
        await managerParticipants.goto(orphaned.submissionId, {menuKey: PRODUCTION});
        await expect(managerParticipants.row(author.name)).toBeVisible({timeout: 30_000});
        await expect(managerParticipants.row(gone.name)).toHaveCount(0);

        // The wizard in French: the interface's language is in the address;
        // the buttons are pressed by their place, the steps read from the
        // address. To the section with none, with a comment.
        const french = await seedDraft(opsApi, `${tag}f`, {
            context: server.path,
            submitter: author.username,
            section: 'BET',
            ...WITH_GALLEY,
        });
        const frenchTitle = `Submission ${tag}f`;
        await authorPage.goto(wizardUrl(server.path, french.submissionId, {localePrefix: '/fr_CA'}));
        await expect(authorPage.locator('.pkpSteps__buttons')).toBeVisible({timeout: 30_000});
        await primaryTo(authorPage, 'files');
        await primaryTo(authorPage, 'contributors');
        await primaryTo(authorPage, 'editors');
        await setRelationStatusByValue(authorPage, 1);
        await expect(authorPage.getByText(FRENCH.comments, {exact: true}).first()).toBeVisible();
        await fillRichText(authorPage, CONTROLS.moderatorNote, 'Une note.');
        const checked = authorPage.waitForResponse((r) => isSubmissionCheck(r.request()));
        await primaryTo(authorPage, 'review');
        await checked;
        await expect(checkingOverlay(authorPage)).toHaveCount(0);
        await footer(authorPage).getByRole('button', {name: FRENCH.submit, exact: true}).click();
        const question = authorPage.getByRole('dialog').filter({hasText: 'sera soumise à'});
        await question.getByRole('button', {name: FRENCH.submit, exact: true}).click();
        await expect(authorPage.getByRole('heading', {name: FRENCH.complete})).toBeVisible({timeout: 45_000});

        const frenchAlert = await pkpMail.find({to: manager.email, contains: frenchTitle});
        expect(frenchAlert.Subject).toMatch(FRENCH.needsEditor);
        await pkpMail.find({to: author.email, contains: frenchTitle, subject: FRENCH.acknowledgement});
        const note = await pkpMail.find({to: author.email, contains: 'Une note.'});
        expect(note.Subject).toContain(FRENCH.comments);
        const discussions = new DiscussionList(managerPage, server.path, DISCUSSIONS);
        await discussions.gotoEditorial(french.submissionId, PRODUCTION);
        await discussions.expectNames([FRENCH.comments]);
    });

    test('S12: closed and restricted sections', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s12');
        // Four open sections: Alpha with an abstract word limit of 10, Open
        // Extra with a section policy, Editors Only to be restricted, Doomed
        // to be deactivated.
        const policy = `Open Extra takes short reports only (${tag}).`;
        const server = await seedServer(opsApi, tag, ['manager', 'author'], {
            sections: [
                {abbrev: 'ALP', title: {en: 'Alpha'}, wordCount: 10},
                {abbrev: 'OPN', title: {en: 'Open Extra'}, policy: {en: `<p>${policy}</p>`}},
                {abbrev: 'EDO', title: {en: 'Editors Only'}},
                {abbrev: 'DOO', title: {en: 'Doomed'}},
            ],
        });
        const {author, manager} = server.users;
        const draftOf = (user, suffix, section, extra = {}) =>
            seedDraft(opsApi, `${tag}${suffix}`, {
                context: server.path,
                submitter: user.username,
                section,
                ...extra,
            });
        const doomed = await draftOf(author, 'a', 'DOO');
        const limited = await draftOf(author, 'w', 'ALP', WITH_GALLEY);
        const managerRestricted = await draftOf(manager, 'r', 'EDO', WITH_GALLEY);
        const managerDeactivated = await draftOf(manager, 'd', 'DOO');

        // Restricting and deactivating (the sections grid).
        const managerPage = await (await asUser(manager.username)).newPage();
        await gotoSections(managerPage, server.path);
        await setSectionFlag(managerPage, 'Editors Only', 'editorRestriction', true);
        await deactivateSection(managerPage, 'Doomed');

        // The start form: the author is offered neither section (Rule 3) …
        const authorPage = await (await asUser(author.username)).newPage();
        const sectionRadio = (page, name) => page.getByRole('radio', {name, exact: true});
        await authorPage.goto(startUrl(server.path));
        await expect(sectionRadio(authorPage, 'Alpha')).toBeVisible({timeout: 20_000});
        await expect(sectionRadio(authorPage, 'Open Extra')).toBeVisible();
        await expect(sectionRadio(authorPage, 'Editors Only')).toHaveCount(0);
        await expect(sectionRadio(authorPage, 'Doomed')).toHaveCount(0);

        // … while the manager is still offered the restricted one, not the
        // deactivated one.
        await managerPage.goto(startUrl(server.path));
        await expect(sectionRadio(managerPage, 'Editors Only')).toBeVisible({timeout: 20_000});
        await expect(sectionRadio(managerPage, 'Doomed')).toHaveCount(0);

        // A section's policy: picking Open Extra shows its policy under the
        // "Section" list, labelled with the section's title; Alpha, with
        // none, shows no policy (the control, read the same way).
        await expect(startFormLegend(authorPage, 'Section')).toBeVisible();
        await expect(sectionPolicy(authorPage, policy)).toHaveCount(0);
        await sectionRadio(authorPage, 'Open Extra').check();
        await expect(sectionPolicy(authorPage, policy)).toBeVisible();
        await expect(sectionPolicy(authorPage, policy)).toContainText('Open Extra');
        await sectionRadio(authorPage, 'Alpha').check();
        await expect(sectionRadio(authorPage, 'Alpha')).toBeChecked();
        await expect(sectionPolicy(authorPage, policy)).toHaveCount(0);

        /**
         * "Begin Submission" refused over the picked Open Extra: a reason
         * under "Section" and at the foot (its words are a raw locale code on
         * a preprint server, register OPS12, so its presence alone is read),
         * the form as filled.
         */
        const expectRefusedOverSection = async (title) => {
            const answer = await pressBeginSubmission(authorPage);
            expect(answer.status()).toBe(400);
            await expect(startFormFieldError(authorPage, 'Section')).toBeVisible({timeout: 20_000});
            await expect(startFormFieldError(authorPage, 'Section')).toHaveText(/\S/);
            await expect(formErrorGoTo(authorPage, 'Section')).toHaveCount(1);
            expect(openSubmissionId(authorPage)).toBeNull();
            await expect(await startTitleBody(authorPage)).toHaveText(title);
            await expect(sectionRadio(authorPage, 'Open Extra')).toBeChecked();
            await expectConfirmations(authorPage, true);
        };

        // The picked section restricted while the form is open (Rule 5a): the
        // manager, in a session of their own, restricts Open Extra; "Begin
        // Submission" is refused. The manager lifts the restriction again.
        const restrictedTitle = 'Restricted meanwhile';
        await fillStartForm(authorPage, {title: restrictedTitle, section: 'Open Extra'});
        await gotoSections(managerPage, server.path);
        await setSectionFlag(managerPage, 'Open Extra', 'editorRestriction', true);
        await expectRefusedOverSection(restrictedTitle);
        await setSectionFlag(managerPage, 'Open Extra', 'editorRestriction', false);

        // The picked section closed while the form is open: the form reloaded
        // and filled again with Open Extra, which the manager deactivates:
        // refused the same way, the foot counting one error, with the notice.
        const closedTitle = 'Closed meanwhile';
        await authorPage.reload();
        await fillStartForm(authorPage, {title: closedTitle, section: 'Open Extra'});
        await expect(sectionPolicy(authorPage, policy)).toBeVisible();
        await deactivateSection(managerPage, 'Open Extra');
        await expectRefusedOverSection(closedTitle);
        await expect(formErrors(authorPage)).toContainText('Please correct one error.');
        await expect(
            pageNotice(
                authorPage,
                'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.'
            )
        ).toBeVisible();
        // Reload: the start form no longer offers that section (Alpha, the
        // one open section left to an author, is applied unshown, Rule 4;
        // the form itself is the positive control).
        await authorPage.reload();
        await expect(authorPage.getByRole('button', {name: 'Begin Submission'})).toBeVisible({timeout: 20_000});
        await expect(await startTitleBody(authorPage)).toHaveText('');
        await expect(startFormLegend(authorPage, 'Section')).toHaveCount(0);
        await expect(sectionRadio(authorPage, 'Open Extra')).toHaveCount(0);
        await expect(sectionPolicy(authorPage, policy)).toHaveCount(0);
        // My Submissions: no draft titled Closed meanwhile (the author's
        // seeded Alpha draft, read on the same list, is the control).
        const authorList = new MySubmissionsPage(authorPage, server.path);
        await authorList.goto();
        await expect(authorList.row(`Submission ${tag}w`)).toBeVisible({timeout: 30_000});
        await expect(authorList.row(closedTitle)).toHaveCount(0);

        // Word limit: on the Alpha draft a 14-word abstract makes Review's
        // Details panel report the abstract as too long; Submit is disabled
        // (Rule 13).
        await openDraft(authorPage, server.path, limited.submissionId);
        await expectStep(authorPage, STEPS.details);
        await fillRichText(authorPage, CONTROLS.abstract, LONG_ABSTRACT);
        await walkToReview(authorPage);
        await expect(problemsBanner(authorPage)).toContainText(PROBLEMS_BANNER);
        await expect(reviewPanel(authorPage, 'Details')).toContainText('The abstract is too long');
        await expect(submitButton(authorPage)).toBeDisabled();

        // The line above the step rail, for the author: Alpha is the only
        // section open to them now, so their wizard names none and offers no
        // "Change" (the draft's own line is the landmark, the manager's
        // wizard below the control that the line can show).
        await expect(submissionLine(authorPage)).toContainText(`Submission ${tag}w`);
        await expect(submittingToLine(authorPage)).toHaveCount(0);
        await expect(authorPage.getByRole('button', {name: 'Change', exact: true})).toHaveCount(0);

        // A draft's section closes: the author reopening the draft in the
        // deactivated section gets the "Section Closed" page naming the
        // server, the section and the contact (Rule 17).
        const closedText = new RegExp(
            `${server.name} is not accepting submissions to the Doomed section\\. ` +
                'If you need help recovering your submission, please contact .*Site Admin'
        );
        await authorPage.goto(wizardUrl(server.path, doomed.submissionId));
        await expect(sectionClosedHeading(authorPage)).toBeVisible({timeout: 20_000});
        await expect(authorPage.getByText(closedText)).toBeVisible();
        await expect(authorPage.locator('.pkpSteps')).toHaveCount(0);

        // An editor's draft: the manager's own draft in the restricted
        // section opens as the wizard, its line naming the section with
        // "Change" beside it, and Review raises no section complaint.
        await openDraft(managerPage, server.path, managerRestricted.submissionId);
        await expect(sectionClosedHeading(managerPage)).toHaveCount(0);
        await expect(submittingToLine(managerPage)).toContainText('Submitting to the Editors Only section.');
        await expect(submittingToLine(managerPage).getByRole('button', {name: 'Change'})).toBeVisible();
        await walkToReview(managerPage);
        await expect(reviewPanel(managerPage, 'Files')).toBeVisible();
        await expect(
            managerPage.getByText(/is not accepting submissions to the Editors Only section/)
        ).toHaveCount(0);
        await expect(problemsBanner(managerPage)).toHaveCount(0);
        await expect(submitButton(managerPage)).toBeEnabled();

        // The manager's own draft in the deactivated section: the same
        // "Section Closed" page the author gets, and the wizard never opens
        // (Rule 17; the restricted draft's wizard above is the control).
        await managerPage.goto(wizardUrl(server.path, managerDeactivated.submissionId));
        await expect(sectionClosedHeading(managerPage)).toBeVisible({timeout: 20_000});
        await expect(managerPage.getByText(closedText)).toBeVisible();
        await expect(managerPage.locator('.pkpSteps')).toHaveCount(0);
        await expect(managerPage.getByRole('heading', {name: /Make a Submission/})).toHaveCount(0);

        // Every section closed: the manager deactivates the last section open
        // to authors too; the author's "Make a Submission" is the "Not
        // Allowed" page (Rule 3; the explanation is a raw locale code on a
        // preprint server, register OPS7, not asserted).
        await gotoSections(managerPage, server.path);
        await deactivateSection(managerPage, 'Alpha');
        await authorPage.goto(startUrl(server.path));
        await expect(authorPage.getByRole('heading', {name: 'Not Allowed'})).toBeVisible({timeout: 20_000});
        await expect(authorPage.getByRole('button', {name: 'Begin Submission'})).toHaveCount(0);

        // Control: a deactivated section reactivated opens the author's start
        // form again, that section applied unshown (Rule 4): no "Section"
        // list on the form, and the manager, who has two sections open, reads
        // the new draft's section above its step rail.
        await setSectionFlag(managerPage, 'Doomed', 'isInactive', false);
        await authorPage.goto(startUrl(server.path));
        await startTitleBody(authorPage);
        await expect(authorPage.getByRole('button', {name: 'Begin Submission'})).toBeVisible();
        await expect(startFormLegend(authorPage, 'Section')).toHaveCount(0);
        await beginSubmission(authorPage, {title: `Reopened ${tag}`});
        await openDraft(managerPage, server.path, openSubmissionId(authorPage));
        await expect(submittingToLine(managerPage)).toContainText('Submitting to the Doomed section.');
    });

    test('S13+S14 (absence): no Reviewer Suggestions step, no Submission Type, no reader-site block', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s13');
        const page = await (await asUser('author.alex')).newPage();

        // The start form intakes by section, never by Submission Type
        // (scenario 14 is press-only — OMP1); positive control: the form
        // itself rendered.
        await page.goto(startUrl(PK, {localePrefix: PK_PREFIX}));
        await expect(
            page.getByRole('button', {name: 'Begin Submission'})
        ).toBeVisible({timeout: 20_000});
        await expect(page.getByText('Submission Type')).toHaveCount(0);

        // A draft's wizard shows exactly the five OPS steps — no Reviewer
        // Suggestions step, ever (scenario 13's stated OPS control; OPS1).
        const seeded = await seedDraft(opsApi, tag);
        await page.goto(wizardUrl(PK, seeded.submissionId, {localePrefix: PK_PREFIX}));
        await expectWizardOpen(page);
        const labels = await page
            .locator('.pkpSteps__buttons .pkpSteps__step__label')
            .allInnerTexts();
        expect(labels.map((label) => label.trim().replace(/^\d+\s*/, ''))).toEqual([
            STEPS.details,
            STEPS.files,
            STEPS.contributors,
            STEPS.readers,
            STEPS.review,
        ]);
        await expect(railEntry(page, STEPS.reviewerSuggestions)).toHaveCount(0);

        // The workflow settings offer no Review tab to enable suggestions
        // from (the setting lives in review settings OPS does not install);
        // positive control: the Submission tab is there.
        const mayaPage = await (await asUser('manager.maya')).newPage();
        await mayaPage.goto(`/index.php/${PK}/management/settings/workflow`);
        await expect(
            mayaPage.getByRole('tab', {name: 'Submission', exact: true})
        ).toBeVisible({timeout: 20_000});
        await expect(mayaPage.getByRole('tab', {name: 'Review', exact: true})).toHaveCount(0);

        // Scenario 1's "Preprint server" bullet: the "Make a Submission"
        // block plugin is not listed under Settings › Website › Plugins
        // (Rule 1); positive control: the plugin list shows its other block
        // plugins.
        await mayaPage.goto(`/index.php/${PK}/management/settings/website`);
        await mayaPage.getByRole('tab', {name: 'Plugins', exact: true}).first().click();
        const pluginsPanel = mayaPage.getByRole('tabpanel', {name: 'Plugins'}).first();
        await expect(
            pluginsPanel.getByText('Language Toggle Block').first()
        ).toBeVisible({timeout: 20_000});
        await expect(pluginsPanel.getByText(/Make a Submission.*Block/)).toHaveCount(0);

        // …and the reader site offers no such block; positive control: the
        // site's navigation and its list of preprints rendered.
        await mayaPage.goto(`/index.php/${PK}${PK_PREFIX}`);
        await expect(
            mayaPage.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'About', exact: true})
        ).toBeVisible({timeout: 20_000});
        await expect(mayaPage.getByRole('heading', {name: 'Latest preprints'})).toBeVisible();
        await expect(mayaPage.getByText('Make a Submission')).toHaveCount(0);
    });

    test('S15: submit a preprint', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s15');
        // Author on the seeded server, on a fresh draft.
        const seeded = await seedDraft(opsApi, tag);
        const page = await (await asUser('author.alex')).newPage();
        await openDraft(page, PK, seeded.submissionId, {localePrefix: PK_PREFIX});

        // Details: the abstract typed, "Continue".
        await expectStep(page, STEPS.details);
        await fillRichText(page, CONTROLS.abstract, ABSTRACT);
        await continueTo(page, STEPS.files);

        // Upload Files: "Add File" asks for the Galley Label first, then the
        // upload demands the Preprint Component (OPS1).
        await addGalleyFile(page, {label: 'PDF'});

        // "Order" (Rule 7): a second galley the same way, labelled Appendix.
        // Before "Order" the rows carry no drag handle and neither "Done" nor
        // "Cancel ordering" shows (the control for the mode).
        await addGalleyFile(page, {label: 'Appendix'});
        await expect(galleyRows(page)).toHaveText([/PDF/, /Appendix/]);
        await expect(galleyOrderLink(page)).toBeVisible();
        await expect(galleyDragHandles(page)).toHaveCount(0);
        await expect(galleyOrderDoneLink(page)).toBeHidden();
        await expect(galleyCancelOrderingLink(page)).toBeHidden();
        await startGalleyOrdering(page);
        await expect(galleyDragHandles(page)).toHaveCount(2);
        await expect(galleyRow(page, 'PDF').locator('.pkp_linkaction_moveItem:visible')).toHaveCount(1);
        await expect(galleyRow(page, 'Appendix').locator('.pkp_linkaction_moveItem:visible')).toHaveCount(1);
        await expect(galleyCancelOrderingLink(page)).toBeVisible();
        // Drag Appendix above PDF and press "Done": "Files" lists Appendix
        // first.
        await dragGalley(page, 'Appendix', 'PDF');
        const sequence = await finishGalleyOrdering(page);
        expect(sequence.ok()).toBe(true);
        await expect(galleyRows(page)).toHaveText([/Appendix/, /PDF/]);
        await expect(galleyDragHandles(page)).toHaveCount(0);
        // Reload the page and go back to Upload Files with "Continue" when
        // the wizard shows another step (which one a reload opens is register
        // A24, not asserted): Appendix is still first.
        await page.reload();
        await expectWizardOpen(page);
        await expect(currentRailStep(page)).toBeVisible();
        if (!(await currentRailStep(page).innerText()).includes(STEPS.files)) {
            await continueTo(page, STEPS.files);
        }
        await expect(galleyRows(page)).toHaveText([/Appendix/, /PDF/], {timeout: 20_000});
        // Press "Order" again, drag PDF above Appendix and press "Cancel
        // ordering": Appendix stays first.
        await startGalleyOrdering(page);
        await dragGalley(page, 'PDF', 'Appendix');
        await cancelGalleyOrdering(page);
        await expect(galleyRows(page)).toHaveText([/Appendix/, /PDF/]);
        await expect(galleyDragHandles(page)).toHaveCount(0);

        // For Readers, the fourth step: the License, the required "Relation
        // status" question and the comments box under the last of its three
        // headings (Rule 7a). There is no Reviewer Suggestions step (the rail
        // names five steps, the control read the same way).
        await continueTo(page, STEPS.contributors);
        await continueTo(page, STEPS.readers);
        const railLabels = page.locator('.pkpSteps__buttons .pkpSteps__step__label');
        await expect(railLabels).toHaveCount(5);
        await expect(railLabels.nth(3)).toContainText(STEPS.readers);
        await expect(railEntry(page, STEPS.reviewerSuggestions)).toHaveCount(0);
        await expect(page.getByRole('radio', {name: 'CC Attribution 4.0', exact: true})).toBeVisible();
        const relationGroup = page.getByRole('group', {name: /Relation status/});
        await expect(relationGroup).toBeVisible();
        await expect(relationGroup).toContainText('Required');
        await expect(stepHeadings(page)).toHaveText(headingTexts(['License', 'Relation status', 'For Readers']));
        await expectCommentsBoxUnderLastHeading(page);

        // "Edit" on "License" and "Relation status": each panel's "Edit"
        // opens For Readers.
        await setRelationStatus(page);
        await openReview(page);
        await editFromReviewPanel(page, 'License');
        await expectStep(page, STEPS.readers);
        await openReview(page);
        await editFromReviewPanel(page, 'Relation status');
        await expectStep(page, STEPS.readers);

        // Submitting: "Submit" is enabled (what the Files panel lists is
        // OPS11's and is not asserted); its dialog says a moderator will
        // review the preprint before posting, and "Submission complete"
        // repeats it (OPS1).
        await openReview(page);
        await expect(problemsBanner(page)).toHaveCount(0);
        await confirmSubmit(page, {message: SUBMIT_DIALOGS.moderated});
        await expect(page.getByText('Once the moderator has reviewed your submission')).toBeVisible();

        // Control: the Preprint Server Manager, also an Author (a scratch
        // server: a roster account is never enrolled in a new role, A7),
        // submitting as "Preprint Server manager" in "Submit As": the dialog
        // and the completion screen say they can post it (OPS1; the missing
        // acknowledgement is register 🐞 OPS5, not asserted).
        const server = await seedServer(opsApi, tag, ['managerauthor']);
        const managerPage = await (await asUser(server.users.managerauthor.username)).newPage();
        await managerPage.goto(startUrl(server.path));
        await expect(
            submitAsGroup(managerPage).getByRole('radio', {name: 'Author', exact: true})
        ).toBeVisible({timeout: 20_000});
        await beginSubmission(managerPage, {
            title: `Submission ${tag}`,
            submitAs: 'Preprint Server manager',
        });
        // The start form leaves the abstract empty, and the section asks for
        // one.
        await fillRichText(managerPage, CONTROLS.abstract, ABSTRACT);
        await completeAndSubmitDraft(managerPage, {galley: true, message: SUBMIT_DIALOGS.canPost});
        await expect(
            managerPage.getByText('Thank you for submitting your preprint. You can now')
        ).toBeVisible();
        await expect(managerPage.getByRole('link', {name: 'post your preprint'})).toBeVisible();
    });

    test('S16: the copyright confirmation', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s16');
        const server = await seedServer(opsApi, tag, ['author', 'manager'], {
            settings: {copyrightNotice: `<p>Copyright notice ${tag}.</p>`},
        });
        const author = server.users.author;
        const seeded = await seedDraft(opsApi, tag, {
            context: server.path,
            submitter: author.username,
            ...WITH_GALLEY,
        });
        const page = await (await asUser(author.username)).newPage();
        await openDraft(page, server.path, seeded.submissionId);
        await walkToReview(page);

        // The check passes with no banner; a final "Confirmation" section
        // asks for the copyright agreement, and "Submit" stays disabled while
        // the box is unticked (Rules 12, 14).
        await expect(problemsBanner(page)).toHaveCount(0);
        await expect(confirmationHeading(page)).toBeVisible();
        await expect(page.getByText(`Copyright notice ${tag}.`)).toBeVisible();
        const box = copyrightCheckbox(page);
        await expect(box).toBeVisible();
        await expect(box).not.toBeChecked();
        await expect(submitButton(page)).toBeDisabled();

        // Tick it, submit, confirm: "Submission complete"; "Review this
        // submission" opens the workflow.
        await box.check();
        await expect(submitButton(page)).toBeEnabled();
        await confirmSubmit(page, {message: SUBMIT_DIALOGS.moderated});
        await page.getByRole('link', {name: 'Review this submission'}).click();
        await expect(
            authorWorkflow(page).getByRole('navigation').getByText('Title & Abstract')
        ).toBeVisible({timeout: 30_000});

        // The activity log, read by the server's manager: the submit's entry
        // and the copyright entry, which opens with the author's name. The
        // match is exact: the log's User column holds the same name beside
        // the entry.
        const managerPage = await (await asUser(server.users.manager.username)).newPage();
        await openEditorial(managerPage, server.path, seeded.submissionId);
        const rows = await activityLogRows(managerPage);
        await expect(rows.filter({hasText: SUBMITTED_LOG_LINE})).toHaveCount(1);
        await expect(
            rows.getByText(
                `${author.name} (${author.username}) agreed to the copyright terms for submission.`,
                {exact: true}
            )
        ).toHaveCount(1);
    });

    test('S17: required metadata blocks the submit', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s17');
        // A server whose setup requires keywords during submission, asks for
        // subjects and a data availability statement without requiring them,
        // keeps references at the fresh context's `request`, and lets authors
        // pick categories and has one.
        const server = await seedServer(opsApi, tag, ['author'], {
            settings: {
                metadata: {keywords: 'require', subjects: 'request', dataAvailability: 'request'},
                submitWithCategories: true,
                categories: [{path: `cat${tag}`, title: 'Category A'}],
            },
        });
        const author = server.users.author;
        const seeded = await seedDraft(opsApi, tag, {
            context: server.path,
            submitter: author.username,
            ...WITH_GALLEY,
        });
        const page = await (await asUser(author.username)).newPage();
        const reference = 'A reference for the wizard scenario.';

        // Saves before the keywords are typed (Rule 9): on a new draft, the
        // reference typed on "Details" with "Keywords" empty, and "Continue":
        // the step's save is answered (the bound) and no "Error" dialog
        // opens. Reopened from My Submissions, "Details" shows the title and
        // the reference.
        await page.goto(startUrl(server.path));
        await beginSubmission(page, {title: 'Keywords required'});
        const unkeyed = openSubmissionId(page);
        await expect(wizardFieldLabel(page, /^Keywords/)).toContainText('Required');
        await referencesBox(page).fill(reference);
        const detailsSaved = page.waitForResponse(
            (r) =>
                /\/publications\/\d+/.test(r.url()) &&
                ['POST', 'PUT'].includes(r.request().method()) &&
                (r.request().postData() || '').includes('citationsRaw'),
            {timeout: 30_000}
        );
        await continueTo(page, STEPS.files);
        expect((await detailsSaved).ok()).toBeTruthy();
        await expect(lastSavedStatus(page)).toContainText('Last saved', {timeout: 30_000});
        await expect(errorDialog(page)).toHaveCount(0);
        await reopenFromMySubmissions(new MySubmissionsPage(page, server.path), 'Keywords required', unkeyed);
        await expectStep(page, STEPS.details);
        await expect(richTextBody(page, CONTROLS.title)).toHaveText('Keywords required', {timeout: 30_000});
        await expect(referencesBox(page)).toHaveValue(reference);

        // "Details" on the complete draft shows a "Keywords" field, marked
        // required; it is left empty. Asked, not required: For Readers shows
        // a field for subjects and the data availability statement, neither
        // marked required (the Keywords mark is the control). The step's
        // headings, with metadata asked for, read "For Readers", "License",
        // "Relation status", the comments box under the last (Rule 7a). The
        // category picker is on the same step.
        await openDraft(page, server.path, seeded.submissionId);
        await expect(wizardField(page, /^Keywords/)).toBeVisible();
        await expect(wizardFieldLabel(page, /^Keywords/)).toContainText('Required');
        await walkToReview(page, {
            onReaders: async () => {
                await expect(wizardField(page, /^Subjects/)).toBeVisible();
                await expect(wizardFieldLabel(page, /^Subjects/)).not.toContainText('Required');
                await expect(wizardField(page, /^Data Availability Statement/)).toBeVisible();
                await expect(
                    wizardFieldLabel(page, /^Data Availability Statement/)
                ).not.toContainText('Required');
                await expect(stepHeadings(page)).toHaveText(
                    headingTexts(['For Readers', 'License', 'Relation status'])
                );
                await expectCommentsBoxUnderLastHeading(page);
                await expect(categoriesField(page)).toBeVisible();
                await expect(categoriesField(page).getByRole('checkbox', {name: 'Category A'})).not.toBeChecked();
            },
        });

        // Review: the banner, the Details panel's keywords complaint, a
        // disabled "Submit" (Rule 13).
        await expect(problemsBanner(page)).toContainText(PROBLEMS_BANNER);
        const detailsPanel = reviewPanel(page, 'Details');
        const keywordsItem = reviewItem(detailsPanel, 'Keywords');
        await expect(keywordsItem).toContainText(FIELD_REQUIRED);
        await expect(submitButton(page)).toBeDisabled();

        // "Edit" on the Details panel, the keyword typed, back to Review: the
        // complaint is gone and "Submit" is enabled. With the statement and
        // the subjects still empty, Review raises no complaint about either
        // (the keywords complaint above, read the same way, is the control).
        await editFromReviewPanel(page, 'Details');
        await expectStep(page, STEPS.details);
        await addKeyword(page, 'wizard');
        await openReview(page, {viaRail: true});
        await expect(keywordsItem).toContainText('wizard');
        await expect(detailsPanel).not.toContainText(FIELD_REQUIRED);
        const readersPanel = reviewPanel(page, 'For Readers');
        await expect(reviewItem(readersPanel, 'Subjects')).toContainText('None provided');
        await expect(reviewItem(readersPanel, 'Data Availability Statement')).toContainText('None provided');
        await expect(readersPanel).not.toContainText(FIELD_REQUIRED);
        await expect(problemsBanner(page)).toHaveCount(0);
        await expect(submitButton(page)).toBeEnabled();

        // Keywords at the install default: on the seeded server, which asks
        // for keywords without requiring them, "Details" shows a "Keywords"
        // field not marked required (the "Abstract" label's mark is the
        // control), and "Review" passes with it empty. Categories not offered
        // to authors: that server has categories but keeps "let authors pick
        // categories" at its "No", so For Readers shows no category picker
        // (the comments box on the same step is the control).
        const alexDraft = await seedDraft(opsApi, `${tag}k`, WITH_GALLEY);
        const alex = await (await asUser('author.alex')).newPage();
        await openDraft(alex, PK, alexDraft.submissionId, {localePrefix: PK_PREFIX});
        await expect(wizardFieldLabel(alex, /^Abstract/)).toContainText('Required');
        await expect(wizardField(alex, /^Keywords/)).toBeVisible();
        await expect(wizardFieldLabel(alex, /^Keywords/)).not.toContainText('Required');
        await walkToReview(alex, {
            onReaders: async () => {
                await expect(wizardField(alex, new RegExp(`^${MODERATOR_NOTE}`))).toBeVisible();
                await expect(categoriesField(alex)).toHaveCount(0);
            },
        });
        await expect(reviewItem(reviewPanel(alex, 'Details'), 'Keywords')).toContainText('None provided');
        await expect(problemsBanner(alex)).toHaveCount(0);
        await expect(submitButton(alex)).toBeEnabled();

        // Switched on, not requested; no category: a second scratch server
        // switches subjects on with "Do not request…" chosen (`enable`) and
        // lets authors pick categories but has none: For Readers shows
        // neither (the comments box is the control; the first server's step
        // above showed both). Control: its keywords item is switched off, so
        // "Details" shows no "Keywords" field (the Title field is the
        // control), and Review passes without one.
        const off = await seedServer(opsApi, `${tag}c`, ['author'], {
            settings: {metadata: {keywords: 'off', subjects: 'enable'}, submitWithCategories: true},
        });
        const offDraft = await seedDraft(opsApi, `${tag}c`, {
            context: off.path,
            submitter: off.users.author.username,
            ...WITH_GALLEY,
        });
        const offPage = await (await asUser(off.users.author.username)).newPage();
        await openDraft(offPage, off.path, offDraft.submissionId);
        await expect(wizardField(offPage, /^Title/)).toBeVisible();
        await expect(wizardField(offPage, /^Keywords/)).toHaveCount(0);
        await walkToReview(offPage, {
            onReaders: async () => {
                await expect(wizardField(offPage, new RegExp(`^${MODERATOR_NOTE}`))).toBeVisible();
                await expect(wizardField(offPage, /^Subjects/)).toHaveCount(0);
                await expect(categoriesField(offPage)).toHaveCount(0);
            },
        });
        await expect(reviewPanel(offPage, 'Files')).toBeVisible();
        await expect(problemsBanner(offPage)).toHaveCount(0);
        await expect(submitButton(offPage)).toBeEnabled();
    });

    test('S19: DOIs given at the submit', async ({opsApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u21s19');
        // The setting's states are seeded, a server each (`doiPrefix`,
        // `doiCreationTime`, `enabledDoiTypes`): the author submits a
        // preprint with one galley, labelled PDF, and the manager opens its
        // row on "DOIs".
        const submittedRow = async (suffix, settings) => {
            const server = await seedServer(opsApi, `${tag}${suffix}`, ['author', 'manager'], {settings});
            const draft = await seedDraft(opsApi, `${tag}${suffix}`, {
                context: server.path,
                submitter: server.users.author.username,
                ...WITH_GALLEY,
            });
            const page = await (await asUser(server.users.author.username)).newPage();
            await openDraft(page, server.path, draft.submissionId);
            await completeAndSubmitDraft(page);
            await page.close();
            const managerPage = await (await asUser(server.users.manager.username)).newPage();
            return openDoiRow(managerPage, server.path, draft.submissionId);
        };
        const expectNoDoi = async (row) => {
            await expect(doiBox(row, 'Preprint')).toHaveValue('');
            for (const box of await doiBoxes(row).all()) {
                await expect(box).toHaveValue('');
            }
        };
        const DOI = /^10\.1234\/\S+$/;
        const bothKinds = {doiPrefix: '10.1234', enabledDoiTypes: ['publication', 'representation']};

        // The preprint alone: one DOI, the preprint's, and none for the
        // galley.
        const alone = await submittedRow('a', {
            doiPrefix: '10.1234',
            doiCreationTime: 'production',
            enabledDoiTypes: ['publication'],
        });
        await expect(doiBox(alone, 'Preprint')).toHaveValue(DOI);
        await expect(doiBoxes(alone)).toHaveCount(1);
        await expect(doiBox(alone, 'PDF')).toHaveCount(0);

        // The galleys too: a DOI for the preprint and one for the galley.
        const both = await submittedRow('b', {...bothKinds, doiCreationTime: 'production'});
        await expect(doiBox(both, 'Preprint')).toHaveValue(DOI);
        await expect(doiBox(both, 'PDF')).toHaveValue(DOI);

        // "Upon publication", then "Never": no DOI for either (the two rows
        // above, read the same way, are the control).
        for (const [suffix, doiCreationTime] of [['c', 'publication'], ['d', 'never']]) {
            const row = await submittedRow(suffix, {...bothKinds, doiCreationTime});
            await expect(doiBox(row, 'PDF')).toHaveValue('');
            await expectNoDoi(row);
        }

        // Control: a new preprint server, with no DOI prefix.
        await expectNoDoi(await submittedRow('e', {}));
    });
});
