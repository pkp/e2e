// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U41-contributors-and-affiliations.spec.js
 *
 * Contributors & affiliations — the OMP suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U41-contributors-and-affiliations.md). One
 * test per canonical scenario the spec runs on a press, in the press's own
 * words (Press Manager, Series editor, monograph, book page, catalog list):
 * the common scenarios 1–9 and 12–14 with their {OMP} parts, the press's
 * own 10 and the journal-and-press 11. Scenario 15 is a journal's and a
 * preprint server's. A `test.fixme` stands beside S5 for a fault of this
 * version: a removed role takes its contributors with it (Rule 13).
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out): A1, A2, A3, A5, A7, A8, A9, A10, A11, A16,
 * A19, A24, A27, A28, A32, A37, A38, A39, A40, A41, A42, A43, A44, A45,
 * A46, A47, A48, A49. Where a scenario passes one of them the test stays
 * silent: S3 reads the publish window's own sentence (A2); S4 closes the
 * "Error" window after "Add" with a handler (A5), finds every institution
 * by its text or its record's address, never by its place (A40), and
 * reopens "Edit" before each failed search (A11) and before "Remove
 * institution" (A41); S5 and S13 choose a role by its name (A43); S6 finds
 * the ROR mark by its address (A9). A contributor copied from an account
 * gets its Country at its first save (A16).
 *
 * Seeding: scenario endpoints only; publicknowledge and the roster are
 * read-only (A1, A7). S2, S9 and S12 run on the seeded press as
 * `manager.maya` and `author.alex`; the others on scratch presses with
 * throwaway accounts, because they read a mailbox (S1, S3), change settings
 * or roles (S4, S5, S8, S13, S14), read a whole listing (S6, S7, S10) or a
 * reviewer's request (S11). S10's volume is submitted, taken to Copyediting
 * and published on the screen, no seed key existing for "Volume Editor".
 * Contributors past the submitter's own are added on the form. The
 * browser's registry search is answered by the test on every page that
 * types an institution; "Université de Montréal" is put into the install's
 * registry copy with `POST site` `rors`, "Simon Fraser University" never.
 * The wizard's address with "#contributors" opens on "Details" (*Submission
 * wizard*), so S9 and S14 go on to the step from there.
 * S12 sends footnote s12's edits, which no screen sends, in the Press
 * Manager's signed-in session. Every absence is read settled and paired
 * with a positive control (M4, M6). Everything runs in the parallel `omp`
 * project.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage, ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow, linesGained} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {ReviewerAssignmentsPage, ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {RolesTab, replayWhenFirstRow} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {closeMenu} = require('../../../../shared/playwright/support/menus.js');
const {waitForJQueryIdle} = require('../../../../shared/playwright/support/legacy.js');
const {ContributorsScreen, stubRegistryRecords} = require('../pages/ContributorPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {walkDecisionWizard} = require('../pages/ReviewStagePages.js');
const {
    STEPS,
    FR,
    wizardUrl,
    startUrl,
    beginSubmission,
    expectWizardOpen,
    continueUntil,
    openReview,
    problemsBanner,
    confirmSubmit,
} = require('../pages/SubmissionWizardPages.js');

const PK = 'publicknowledge';
const MANAGER = 'manager.maya';
const AUTHOR = 'author.alex';
const AUTHOR_NAME = 'Alex Author';
const SECTION_EDITOR = 'sectioneditor.ana';
/** The history line "Set Primary Contact" writes (Side effects). */
const METADATA_UPDATED = 'Submission metadata updated';
const REQUIRED = 'This field is required.';
const PROBE = 'Probe Institute';
const TITLES_BOX = 'Show role title in contributor list';
const BOTH = ['en', 'fr_CA'];

/** Never in the install's copy of the registry, on any suite (footnote s4). */
const SFU = {ror: 'https://ror.org/0213rcc28', name: 'Simon Fraser University', country: 'Canada'};
/** Put into the copy with `POST site` `rors`: its display name is French. */
const MONTREAL = {
    ror: 'https://ror.org/0161xgx34',
    name: 'Université de Montréal',
    english: 'University of Montreal',
    country: 'Canada',
    names: [
        {lang: 'fr', types: ['ror_display', 'label'], value: 'Université de Montréal'},
        {lang: 'en', types: ['label'], value: 'University of Montreal'},
    ],
};
const MONTREAL_COPY = {id: MONTREAL.ror, status: 'active', names: MONTREAL.names};

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u41${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A scratch press user. */
function scratchUser(tag, key, givenName, familyName, roles, extra = {}) {
    return {
        username: `${tag}${key}`,
        givenName,
        familyName,
        email: `${tag}${key}@mail.test`,
        roles,
        ...extra,
    };
}

/** A scratch press with a manager and an author; `users` adds to them. */
function pressSpec(tag, {users = [], ...extra} = {}) {
    return {
        tag,
        ...extra,
        users: [
            scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']),
            scratchUser(tag, 'au', 'Ada', 'Author', ['author']),
            ...users,
        ],
    };
}

/** Open a submission's workflow, then its Publication area's "Contributors". */
async function openContributors(page, contextPath, submissionId, {author = false} = {}) {
    const frame = new WorkflowPage(page, contextPath);
    await (author ? frame.gotoAuthor(submissionId) : frame.gotoEditorial(submissionId));
    const screen = new ContributorsScreen(page);
    await screen.openFromWorkflow();
    return screen;
}

/** Each row, in order, carries the name at its place, and there are no others. */
async function expectRows(screen, names) {
    await expect(screen.rows()).toHaveCount(names.length, {timeout: 30_000});
    for (const [i, name] of names.entries()) {
        await expect(screen.rows().nth(i)).toContainText(name);
    }
}

/** "Preview" reads `formats` ({Abbreviated, 'Publication Lists', Full}, whole values). */
async function expectPreview(screen, formats) {
    const preview = await screen.openPreview();
    for (const [format, value] of Object.entries(formats)) {
        await expect(screen.previewValue(preview, format), `"${format}"`).toHaveText(value, {timeout: 30_000});
    }
    await screen.closePreview(preview);
}

/** A field's message stands on red. */
async function expectInRed(message) {
    await expect(
        message.locator('xpath=ancestor-or-self::*[contains(concat(" ", @class, " "), " pkpFieldError ")][1]')
    ).toHaveCSS('background-color', 'rgb(208, 10, 108)');
}

/** The delete dialog's question for a contributor's name. */
function deleteQuestion(name) {
    return `Are you sure you want to remove ${name} as a contributor? This action can not be undone.`;
}

/**
 * In "Order" mode, move the second of two rows, `name`, up. The panel
 * fetches the publication again after "Preview" and after every save, and
 * the answer puts the rows back if it comes after the move
 * (`.reports/U41-stable-3_5_0/tomp/rep.log`), so the move is made again
 * until it stands.
 */
async function moveUp(screen, name) {
    await expect(async () => {
        if (!(await screen.saveOrderButton().isVisible())) {
            await screen.orderButton().click({timeout: 2_000});
        }
        await screen.increasePositionButton(name).click({timeout: 2_000});
        await expect(screen.rows().first()).toContainText(name, {timeout: 2_000});
    }).toPass({intervals: [500, 1_000], timeout: 30_000});
}

/**
 * Move `name` up and "Save Order": passes only when the rows redrawn from
 * the answer have `name` first; an answer that is not OK ends it.
 */
async function moveFirstAndSave(page, screen, name) {
    let refused = null;
    await expect(async () => {
        await moveUp(screen, name);
        const saved = page.waitForResponse(
            (r) => r.url().includes('/contributors/saveOrder') && r.request().method() === 'POST',
            {timeout: 35_000}
        );
        saved.catch(() => {}); // consumed by the await below
        await screen.saveOrderButton().click({timeout: 2_000});
        const response = await saved;
        if (!response.ok()) {
            refused = `"Save Order" answered ${response.status()}: ${(await response.text().catch(() => '')).slice(0, 600)}`;
            return;
        }
        await expect(screen.orderButton()).toBeVisible({timeout: 5_000});
        await expect(screen.rows().first()).toContainText(name, {timeout: 5_000});
    }).toPass({intervals: [1_000, 2_000], timeout: 120_000});
    expect(refused, 'the order save').toBeNull();
}

/** The open workflow's "History" lines; the window is closed again. */
async function readHistory(page, contextPath) {
    const log = new ActivityLogWindow(page, new WorkflowPage(page, contextPath));
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    expect(lines.length, 'the submission has history lines').toBeGreaterThan(0);
    return lines;
}

/** What "History" gained since `before`, by the lines' sentences; nothing was lost. */
async function historyGained(page, contextPath, before) {
    const {gained, lost} = linesGained(before, await readHistory(page, contextPath));
    expect(lost, 'lines that went').toEqual([]);
    return gained.map(({event}) => event);
}

/**
 * No email to `targets`, bounded by a discussion the manager opens with
 * another author on that author's own monograph.
 */
async function expectNoMail(page, pkpMail, {tag, otherSubmissionId, other, targets}) {
    const subject = `Control ${tag}`;
    const discussions = new DiscussionList(page, tag, {heading: 'Pre-Review Discussions'});
    await discussions.gotoEditorial(otherSubmissionId, 'workflow_1');
    await discussions.addDiscussion({
        subject,
        message: `Control message ${tag}.`,
        tick: [`${other.givenName} ${other.familyName}`],
    });
    for (const to of targets) {
        await pkpMail.expectNone({to, afterControl: {to: other.email, subject}});
    }
}

// --- The reader's pages

/** The book page's credits. */
function authorsBlock(page) {
    return page.locator('.item.authors');
}

/** The book page's contributors, one block each while there are fewer than five. */
function credits(page) {
    return authorsBlock(page).locator('.sub_item');
}

/** The book page's credited names, in order, whole. */
async function expectCredited(page, names) {
    await expect(credits(page).locator('.label')).toHaveText(names, {timeout: 30_000});
}

function bookUrl(contextPath, submissionId) {
    return `/index.php/${contextPath}/catalog/book/${submissionId}`;
}

/** The author line of a book in any of the press's listings (a listing can show it twice). */
function authorLines(page, title) {
    return page.locator('.obj_monograph_summary').filter({hasText: title}).locator('.author');
}

/** Every line of the book on the page, one at least, reads `text`. */
async function expectAuthorLines(page, title, text) {
    const lines = authorLines(page, title);
    await expect(lines.first()).toBeVisible({timeout: 30_000});
    await expect(lines).toHaveText(new Array(await lines.count()).fill(text));
}

// --- Settings

const CI_SETTING =
    'Require submitting Authors to file a Competing Interest (CI) statement with their submission.';

/** Tick or untick the competing-interests requirement on the workflow settings' Metadata screen. */
async function setCompetingInterests(page, contextPath, on) {
    await page.goto(`/index.php/${contextPath}/management/settings/workflow`);
    await page.locator('#metadata-button').click();
    const form = page.locator('form').filter({has: page.getByRole('checkbox', {name: CI_SETTING})});
    await expect(form.getByRole('checkbox', {name: CI_SETTING})).toBeVisible({timeout: 30_000});
    await form.getByRole('checkbox', {name: CI_SETTING}).setChecked(on);
    const saved = page.waitForResponse(
        (r) => r.url().includes('/api/v1/contexts/') && r.request().method() === 'POST',
        {timeout: 30_000}
    );
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    expect((await saved).ok(), 'the settings save').toBe(true);
}

/**
 * Settings › Website › "Setup" › "Languages": untick French under
 * "Metadata" in "Submission Languages".
 */
async function untickFrenchMetadata(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/en/management/settings/website`);
    await page.locator('#setup-button').click();
    await page.locator('#languages-button').filter({visible: true}).click();
    const box = page
        .locator('[id="submissionLanguageGridContainer"]')
        .filter({visible: true})
        .locator('input[id^="select-cell-fr_CA-submissionMetadataLocale"]');
    await expect(box).toBeChecked({timeout: 30_000});
    await waitForJQueryIdle(page);
    const answered = page.waitForResponse(
        (r) => /\/submission-language-grid\//.test(r.url()) && r.request().method() === 'POST',
        {timeout: 30_000}
    );
    await box.click();
    expect((await answered).ok(), 'the language\'s untick').toBe(true);
    await waitForJQueryIdle(page);
    await expect(box).not.toBeChecked({timeout: 30_000});
}

/**
 * Send a request to the press's API in the page's own signed-in session,
 * the way a screen does (its API address and CSRF token read off the
 * page): footnote s12's program edits, which no screen sends (Rule 4a).
 */
async function apiInSession(page, method, path, body) {
    const {base, csrfToken} = await page.evaluate(() => {
        const pkp = /** @type {any} */ (window).pkp || {};
        return {
            base: (pkp.context && pkp.context.apiBaseUrl) || null,
            csrfToken: (pkp.currentUser && pkp.currentUser.csrfToken) || null,
        };
    });
    expect(base, 'the page carries the press\'s API address').toBeTruthy();
    expect(csrfToken, 'the page carries a CSRF token').toBeTruthy();
    return page.request.fetch(`${String(base).replace(/\/$/, '')}/${path}`, {
        method,
        headers: {'X-Csrf-Token': String(csrfToken)},
        ...(body === undefined ? {} : {data: body}),
        failOnStatusCode: false,
    });
}

/** Pick a registry institution in an open form and "Add" it; its entry's row. */
async function addRegistryInstitution(screen, dialog, record) {
    await (await screen.searchRegistry(dialog, record.name, record.ror)).click();
    await screen.addPickedRegistryEntry(dialog);
    const row = screen.registryAffiliationRow(dialog, record.ror);
    await expect(row).toBeVisible({timeout: 30_000});
    return row;
}

test.describe('Contributors & affiliations (U41)', () => {
    test('S1: maintain the contributor list', {tag: '@smoke'}, async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s1', testInfo);
        const editor = scratchUser(tag, 'se', 'Sena', 'Series', ['sectionEditor']);
        const other = scratchUser(tag, 'ob', 'Bea', 'Other', ['author']);
        const spec = pressSpec(tag, {users: [editor, other]});
        const [manager, author] = spec.users;
        await ompApi.createContext(spec);
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author.username,
            title: `Submission ${tag}`,
            participants: [{username: editor.username, role: 'sectionEditor'}],
        });
        const otherSubmission = await ompApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: other.username,
            title: `Other ${tag}`,
        });
        const alanEmail = `${tag}alan@mail.test`;

        const page = await (await asUser(manager.username)).newPage();
        const asked = recordBrowserDialogs(page);
        await stubRegistryRecords(page, []);
        let screen = await openContributors(page, tag, submissionId);
        const frame = new WorkflowPage(page, tag);

        // "Contributors": second in the Publication area, right after
        // "Title & Abstract"; the three buttons above the rows, and the
        // submitting author's row (Rules 2, 3, 10).
        expect((await frame.publicationPages()).slice(0, 2)).toEqual(['Title & Abstract', 'Contributors']);
        await expect(screen.panel().getByRole('heading', {name: 'Contributors', exact: true})).toBeVisible();
        await expect(screen.orderButton()).toBeVisible();
        await expect(screen.previewButton()).toBeVisible();
        await expect(screen.addContributorButton()).toBeVisible();
        await expectRows(screen, ['Ada Author']);
        const adaRow = screen.row('Ada Author');
        await expect(screen.roleBadge('Ada Author', 'Author')).toBeVisible();
        await expect(screen.primaryContactBadge('Ada Author')).toBeVisible();
        await expect(adaRow.getByRole('button', {name: 'Edit', exact: true})).toBeVisible();
        await expect(adaRow.getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
        const historyBefore = await readHistory(page, tag);

        // An empty save (Fields).
        let dialog = await screen.openAdd();
        await screen.saveButton(dialog).click();
        await expect(screen.errorSummary(dialog)).toHaveText(/Please correct 3 errors\./, {timeout: 30_000});
        const flagged = [/^Given Name/, /^Email/, /^Country/];
        for (const label of flagged) {
            await expect(screen.requiredError(dialog, label)).toBeVisible();
            await expectInRed(screen.requiredError(dialog, label));
        }
        await expect(screen.jumpToNextError(dialog)).toBeVisible();
        await expect(screen.saveButton(dialog)).toBeDisabled();
        // The list a screen reader reads at the foot, drawn nowhere; the
        // foot's own line, measured the same way, is drawn.
        await expect(screen.screenReaderErrors(dialog)).toHaveCount(3);
        for (const name of [
            `Go to Given Name: ${REQUIRED}`,
            /^Go to Email( address)?: This field is required\.$/,
            `Go to Country: ${REQUIRED}`,
        ]) {
            await expect(screen.screenReaderError(dialog, name)).toHaveCount(1);
        }
        const listBox = await screen.screenReaderListBox(dialog);
        expect(Math.max(listBox.width, listBox.height), 'the list is not drawn').toBeLessThanOrEqual(1);
        const jumpBox = await screen.drawnBox(screen.jumpToNextError(dialog));
        expect(Math.min(jumpBox.width, jumpBox.height), 'control: the foot is drawn').toBeGreaterThan(1);
        await screen.fillPersonFields(dialog, {given: 'Alan'});
        await expect(screen.requiredError(dialog, /^Given Name/)).toHaveCount(0);
        await expect(screen.requiredError(dialog, /^Email/)).toBeVisible();
        await expect(screen.requiredError(dialog, /^Country/)).toBeVisible();
        await expect(screen.saveButton(dialog)).toBeDisabled();

        // What the server refuses (Fields).
        await screen.fillPersonFields(dialog, {given: '   ', email: 'not-an-address', country: 'Canada'});
        await screen.homepageBox(dialog).fill('www.example.org');
        await screen.pickRole(dialog, 'Author');
        await expect(screen.saveButton(dialog)).toBeEnabled();
        const refused = page.waitForResponse(
            (r) => r.url().includes('/contributors') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await screen.saveButton(dialog).click();
        expect((await refused).status()).toBe(400);
        const notices = page.locator('.pkpNotification');
        await expect(
            notices.filter({
                hasText:
                    'The form was not saved because 3 error(s) were encountered. Please correct these errors and try again.',
            })
        ).toBeVisible({timeout: 30_000});
        await expect(screen.requiredError(dialog, /^Given Name/)).toBeVisible();
        await expect(screen.field(dialog, /^Email/).locator('.pkpFieldError')).toHaveText(/\S/);
        await expect(screen.fieldError(dialog, /^Homepage URL/, 'This is not a valid URL.')).toBeVisible();
        await expect(screen.errorSummary(dialog)).toHaveText(/Please correct 3 errors\./);
        await expect(dialog).toBeVisible();
        await expect(screen.rowsBehindWindow()).toHaveCount(1);

        // The person (Rule 4; Fields "Homepage URL").
        await screen.fillPersonFields(dialog, {given: 'Alan', email: alanEmail});
        await screen.homepageBox(dialog).fill('http://www.example.org');
        await screen.savePanel(dialog);
        await expectRows(screen, ['Ada Author', 'Alan']);
        await expect(screen.roleBadge('Alan', 'Author')).toBeVisible();

        // Two more people, at the end of the list (Rules 3, 4, 6).
        await screen.addContributor({given: 'Casey', family: 'Probe', email: 'casey@example.test'});
        await screen.addContributor({given: 'Robin', family: 'Vale', email: 'robin@example.test'});
        await expectRows(screen, ['Ada Author', 'Alan', 'Casey Probe', 'Robin Vale']);
        await expect(screen.roleBadge('Casey Probe', 'Author')).toBeVisible();
        await expect(screen.roleBadge('Robin Vale', 'Author')).toBeVisible();

        // Edit (Rule 4).
        dialog = await screen.openRowEdit('Alan');
        await expect(screen.homepageBox(dialog)).toHaveValue('http://www.example.org');
        await screen.fillPersonFields(dialog, {family: 'Mwandenga'});
        await screen.savePanel(dialog);
        await expect(screen.row('Alan Mwandenga')).toBeVisible();

        // From here to the reloads no contributor is written; "Close" and
        // the Escape key ask nothing and show no notice (Rule 4).
        const writes = [];
        const onWrite = (request) => {
            if (request.url().includes('/contributors') && request.method() !== 'GET') {
                writes.push(`${request.method()} ${request.url()}`);
            }
        };
        page.on('request', onWrite);
        await expect(notices).toHaveCount(0, {timeout: 30_000});
        /** The workflow is the one window left: a question would be a second. */
        const expectNothingAsked = async () => {
            await expect(screen.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});
            await expect(page.getByRole('dialog')).toHaveCount(1);
            await expect(notices).toHaveCount(0);
            expect(asked.messages, 'questions the browser asked').toEqual([]);
        };
        dialog = await screen.openRowEdit('Alan Mwandenga');
        await screen.fillPersonFields(dialog, {family: 'Closed'});
        await screen.closePanel(dialog);
        await expectNothingAsked();
        dialog = await screen.openRowEdit('Alan Mwandenga');
        await screen.fillPersonFields(dialog, {family: 'Escaped'});
        await screen.escapePanel(dialog);
        await expectNothingAsked();
        await screen.reload();
        await expect(screen.row('Alan Mwandenga')).toBeVisible();
        await expect(screen.row('Closed')).toHaveCount(0);
        await expect(screen.row('Escaped')).toHaveCount(0);

        // Escape inside two boxes (Rule 4).
        dialog = await screen.openRowEdit('Alan Mwandenga');
        await screen.typeRich(dialog, /^Bio Statement/, 'Alan walks.');
        await screen.escapeLeavesOpen(dialog);
        await screen.typeInstitution(dialog, 'Probe');
        await expect(screen.affiliationSearchBox(dialog)).toHaveValue('Probe');
        await screen.escapeLeavesOpen(dialog);
        await expect(screen.affiliationSearchBox(dialog)).toHaveValue('');
        await screen.escapePanel(dialog);
        await expectNothingAsked();

        // A click beside the panel, a reload and "Back" (Rule 4). The
        // dashboard is opened first, so there is a page to go back to.
        dialog = await screen.openRowEdit('Alan Mwandenga');
        await screen.fillPersonFields(dialog, {family: 'Beside'});
        await screen.clickBesidePanel(dialog);
        await expectNothingAsked();
        dialog = await screen.openRowEdit('Alan Mwandenga');
        await screen.fillPersonFields(dialog, {family: 'Reloaded'});
        await screen.reload();
        await expectNothingAsked();
        const address = page.url();
        await page.goto(`/index.php/${tag}/dashboard/editorial`);
        await expect(page.getByRole('searchbox').first()).toBeVisible({timeout: 30_000});
        await page.goto(address);
        await expect(screen.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});
        dialog = await screen.openRowEdit('Alan Mwandenga');
        await screen.fillPersonFields(dialog, {family: 'Gone'});
        await page.goBack();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        expect(asked.messages, 'questions the browser asked').toEqual([]);
        screen = await openContributors(page, tag, submissionId);
        await expectRows(screen, ['Ada Author', 'Alan Mwandenga', 'Casey Probe', 'Robin Vale']);
        page.off('request', onWrite);
        expect(writes, 'contributor writes sent by the ways out').toEqual([]);

        // Delete (Rule 5).
        let confirm = await screen.openRowDelete('Casey Probe');
        await expect(confirm).toContainText(deleteQuestion('Casey Probe'));
        await confirm.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(confirm).toHaveCount(0, {timeout: 30_000});
        await expect(screen.row('Casey Probe')).toBeVisible();
        confirm = await screen.openRowDelete('Casey Probe');
        await screen.confirmDelete(confirm, 'Casey Probe');
        await expectRows(screen, ['Ada Author', 'Alan Mwandenga', 'Robin Vale']);

        // The Series editor removes a contributor being edited (Rule 5).
        dialog = await screen.openRowEdit('Robin Vale');
        await screen.fillPersonFields(dialog, {family: 'Renamed'});
        const editorPage = await (await asUser(editor.username)).newPage();
        const editorScreen = await openContributors(editorPage, tag, submissionId);
        await expect(editorScreen.rows()).toHaveCount(3, {timeout: 30_000});
        await editorScreen.deleteContributor('Robin Vale');
        await expectRows(editorScreen, ['Ada Author', 'Alan Mwandenga']);

        // "Save" on the removed contributor (Rule 4).
        await screen.saveButton(dialog).click();
        await expect(notices.filter({hasText: 'The requested resource was not found.'})).toBeVisible({
            timeout: 30_000,
        });
        await expect(dialog).toBeVisible();
        await expect(screen.familyNameBox(dialog)).toHaveValue('Renamed');
        await screen.closePanel(dialog);
        await expect(screen.row('Robin Vale')).toBeVisible();
        await screen.reload();
        await expectRows(screen, ['Ada Author', 'Alan Mwandenga']);

        // Nothing else happened: "History" as it was (Side effects).
        expect(await historyGained(page, tag, historyBefore)).toEqual([]);

        // Control: "Set Primary Contact" adds its one line.
        await screen.setPrimaryContact('Alan Mwandenga');
        await expect(screen.primaryContactBadge('Alan Mwandenga')).toBeVisible({timeout: 30_000});
        expect(await historyGained(page, tag, historyBefore)).toEqual([METADATA_UPDATED]);

        // No email from these saves (Side effects).
        await expectNoMail(page, pkpMail, {
            tag,
            otherSubmissionId: otherSubmission.submissionId,
            other,
            targets: [author.email, alanEmail],
        });
    });

    test('S2: reorder and preview the display formats', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const added = 'Cara Ceeder';
        const preferred = 'Dr. Ilse Moravec';
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: PK,
            submitter: AUTHOR,
            title: `Submission ${tag}`,
            published: true,
        });
        const page = await (await asUser(MANAGER)).newPage();
        await stubRegistryRecords(page, []);
        const screen = await openContributors(page, PK, submissionId);
        await screen.addContributor({given: 'Cara', family: 'Ceeder', email: `${tag}cara@mail.test`});

        // Preview and the Control, before any "Save Order": the submitting
        // author first on every reload (Rules 6, 7).
        for (let i = 0; i < 2; i++) {
            await screen.reload();
            await expectRows(screen, [AUTHOR_NAME, added]);
        }
        await expectPreview(screen, {Abbreviated: 'Author et al.', Full: `${AUTHOR_NAME}, ${added} (Author)`});

        // Save Order (Rule 6): the arrows stand in for the row's buttons
        // and the "Primary Contact" badge.
        await expect(screen.primaryContactBadge(AUTHOR_NAME)).toBeVisible();
        await screen.orderButton().click();
        for (const name of [AUTHOR_NAME, added]) {
            await expect(screen.increasePositionButton(name)).toBeVisible();
            await expect(screen.decreasePositionButton(name)).toBeVisible();
            await expect(screen.row(name).getByRole('button', {name: 'Edit', exact: true})).toHaveCount(0);
            await expect(screen.row(name).getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);
        }
        await expect(screen.setPrimaryContactButton(added)).toHaveCount(0);
        await expect(screen.primaryContactBadge(AUTHOR_NAME)).toHaveCount(0);
        await moveFirstAndSave(page, screen, added);
        await screen.reload();
        await expectRows(screen, [added, AUTHOR_NAME]);
        await expectPreview(screen, {Abbreviated: 'Ceeder et al.'});

        // Cancel (Rule 6).
        await moveUp(screen, AUTHOR_NAME);
        await screen.cancelOrderingButton().click();
        await expect(screen.orderButton()).toBeVisible();
        await expectRows(screen, [added, AUTHOR_NAME]);

        // A Preferred Public Name (Fields; Rules 3, 5, 6, 7).
        let dialog = await screen.openRowEdit(added);
        await screen.fillPersonFields(dialog, {preferred});
        await screen.savePanel(dialog);
        await expectRows(screen, [preferred, AUTHOR_NAME]);
        await expect(screen.row(added)).toHaveCount(0);
        await expectPreview(screen, {
            Full: `${preferred}, ${AUTHOR_NAME} (Author)`,
            'Publication Lists': `${preferred}, ${AUTHOR_NAME} (Author)`,
            Abbreviated: 'Ceeder et al.',
        });
        await screen.orderButton().click();
        await expect(screen.increasePositionButton(preferred)).toBeVisible();
        await expect(screen.decreasePositionButton(preferred)).toBeVisible();
        await screen.cancelOrderingButton().click();
        const confirm = await screen.openRowDelete(preferred);
        await expect(confirm).toContainText(deleteQuestion(preferred));
        await confirm.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(confirm).toHaveCount(0, {timeout: 30_000});
        await expect(screen.row(preferred)).toBeVisible();
        dialog = await screen.openRowEdit(preferred);
        await expect(screen.givenNameBox(dialog)).toHaveValue('Cara');
        await expect(screen.familyNameBox(dialog)).toHaveValue('Ceeder');
        await expect(screen.preferredNameBox(dialog)).toHaveValue(preferred);
        await screen.fillPersonFields(dialog, {preferred: ''});
        await screen.savePanel(dialog);
        await expectRows(screen, [added, AUTHOR_NAME]);

        // A new version (Rule 1; Fields).
        dialog = await screen.openRowEdit(added);
        await screen.addTypedInstitution(dialog, PROBE);
        await screen.savePanel(dialog);
        const frame = new WorkflowPage(page, PK);
        await expect(frame.publishingControl('Unpublish')).toBeVisible();
        await frame.createNewVersion();
        await frame.selectPage('Contributors');
        await frame.expectVersion(2);
        await expectRows(screen, [added, AUTHOR_NAME]);
        await expect(screen.roleBadge(added, 'Author')).toBeVisible();
        await expect(screen.roleBadge(AUTHOR_NAME, 'Author')).toBeVisible();
        await expect(screen.primaryContactBadge(AUTHOR_NAME)).toBeVisible();
        dialog = await screen.openRowEdit(added);
        await expect(screen.affiliationRow(dialog, PROBE)).toBeVisible({timeout: 30_000});

        // The last institution removed (Fields; Rule 4a).
        await screen.removeInstitution(dialog, PROBE);
        await screen.savePanel(dialog);
        await screen.reload();
        await frame.expectVersion(2);
        dialog = await screen.openRowEdit(added);
        await expect(screen.affiliationSearchBox(dialog)).toBeVisible();
        await expect(screen.affiliationsField(dialog).locator('tbody tr')).toHaveCount(1);
        await expect(screen.affiliationRow(dialog, PROBE)).toHaveCount(0);
        await screen.closePanel(dialog);
    });

    test('S3: move the primary contact', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const other = scratchUser(tag, 'ob', 'Bea', 'Other', ['author']);
        const spec = pressSpec(tag, {users: [other]});
        const [manager, author] = spec.users;
        await ompApi.createContext(spec);
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author.username,
            title: `Submission ${tag}`,
            decisions: ['skipExternalReview', 'sendToProduction'],
        });
        const otherSubmission = await ompApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: other.username,
            title: `Other ${tag}`,
        });
        const caraEmail = `${tag}cara@mail.test`;
        const page = await (await asUser(manager.username)).newPage();
        const screen = await openContributors(page, tag, submissionId);
        await screen.addContributor({given: 'Cara', family: 'Ceeder', email: caraEmail});
        const before = await readHistory(page, tag);

        // "Set Primary Contact" (Rule 10).
        await expect(screen.primaryContactBadge('Ada Author')).toBeVisible();
        await expect(screen.setPrimaryContactButton('Ada Author')).toHaveCount(0);
        await expect(screen.setPrimaryContactButton('Cara Ceeder')).toBeVisible();
        await expect(screen.primaryContactBadge('Cara Ceeder')).toHaveCount(0);
        await screen.setPrimaryContact('Cara Ceeder');
        await expect(screen.primaryContactBadge('Cara Ceeder')).toBeVisible({timeout: 30_000});
        await expect(screen.primaryContactBadge('Ada Author')).toHaveCount(0);
        await expect(screen.setPrimaryContactButton('Ada Author')).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(1);

        // The log (Side effects).
        expect(await historyGained(page, tag, before)).toEqual([METADATA_UPDATED]);

        // Deleting the primary contact; the Control: "History" holds the
        // same lines right after the delete (Rules 5, 10).
        let beforeDelete = await readHistory(page, tag);
        await screen.deleteContributor('Cara Ceeder');
        await expectRows(screen, ['Ada Author']);
        await expect(screen.setPrimaryContactButton('Ada Author')).toBeVisible();
        await expect(screen.primaryContactBadge('Ada Author')).toHaveCount(0);
        expect(await historyGained(page, tag, beforeDelete)).toEqual([]);

        // The publish window.
        const publishing = new PublishScreen(page, tag);
        await publishing.pressPublish();
        await publishing.expectConfirmation();
        await publishing.closePublishWindow();
        await publishing.expectPublicationStatus('Unscheduled');

        // The last contributor (Rule 5).
        await expectPreview(screen, {
            Abbreviated: 'Author',
            'Publication Lists': 'Ada Author (Author)',
            Full: 'Ada Author (Author)',
        });
        beforeDelete = await readHistory(page, tag);
        await screen.deleteContributor('Ada Author');
        await expect(screen.emptyMessage()).toBeVisible();
        await expect(screen.rows()).toHaveCount(0);
        await expect(screen.orderButton()).toBeVisible();
        await expect(screen.addContributorButton()).toBeVisible();
        await expectPreview(screen, {Abbreviated: '', 'Publication Lists': '', Full: ''});
        expect(await historyGained(page, tag, beforeDelete)).toEqual([]);

        // The mailbox (Side effects).
        await expectNoMail(page, pkpMail, {
            tag,
            otherSubmissionId: otherSubmission.submissionId,
            other,
            targets: [author.email, caraEmail],
        });
    });

    test('S4: record affiliations, typed and registry-backed', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s4', testInfo);
        const person = 'Nadia Okoro';
        const refusal = 'Please provide affiliation name in the submission primary locale.';
        await ompApi.setSite({rors: [MONTREAL_COPY]});
        await ompApi.createContext(
            pressSpec(tag, {context: {supportedLocales: BOTH, supportedSubmissionLocales: BOTH}})
        );
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: `${tag}au`,
            title: `Submission ${tag}`,
            locale: 'en',
        });
        const page = await (await asUser(`${tag}mg`)).newPage();
        const registry = await stubRegistryRecords(page, [SFU, MONTREAL]);
        const screen = await openContributors(page, tag, submissionId);
        await screen.addContributor({given: 'Nadia', family: 'Okoro', email: `${tag}nadia@mail.test`});

        // A typed institution (Fields).
        let dialog = await screen.openRowEdit(person);
        await screen.typeInstitution(dialog, 'P');
        await expect(screen.suggestions(dialog)).toHaveText(['P']);
        await expect(screen.suggestions(dialog).locator('a, svg')).toHaveCount(0);
        await screen.affiliationSearchBox(dialog).pressSequentially('robe Institute');
        await expect(screen.suggestion(dialog, PROBE)).toBeVisible();
        await expect(screen.affiliationAddButton(dialog)).toHaveCount(0);
        await screen.suggestion(dialog, PROBE).click();
        await screen.affiliationAddButton(dialog).click();
        const probeRow = screen.affiliationRow(dialog, PROBE);
        await expect(probeRow).toBeVisible({timeout: 30_000});
        await expect(await screen.openAffiliationRowMenu(dialog, PROBE)).toHaveText([
            'Edit institution name',
            'Remove institution',
        ]);
        await closeMenu(page);

        /** `text` stands picked in the box, which takes no typing; "Remove {text}" frees it. */
        const expectPickedAndFree = async (text) => {
            const box = screen.affiliationSearchBox(dialog);
            await expect(screen.selectedEntryRemoveButton(dialog, text)).toBeVisible({timeout: 30_000});
            await expect(box).toBeDisabled();
            await expect(screen.affiliationAddButton(dialog)).toBeVisible();
            await screen.selectedEntryRemoveButton(dialog, text).click();
            await expect(screen.selectedEntryRemoveButton(dialog, text)).toHaveCount(0);
            await expect(box).toBeEnabled();
            await box.fill('x');
            await expect(box).toHaveValue('x');
            await box.fill('');
        };

        // Text left in the box (Fields).
        await screen.typeInstitution(dialog, 'Tabbed Institute');
        await screen.affiliationSearchBox(dialog).press('Tab');
        await expectPickedAndFree('Tabbed Institute');

        // The per-language names (Fields).
        await expect(probeRow).toContainText('1 of 2 languages completed');
        await screen.openAffiliationRowAction(dialog, PROBE, 'Edit institution name');
        const boxes = screen.affiliationNameBoxes(dialog, PROBE);
        await expect(boxes).toHaveCount(2);
        await expect(probeRow).toContainText('Type the institution name in English');
        await expect(probeRow).toContainText('Type the institution name in French (Canada)');
        await expect(boxes.first()).toHaveValue(PROBE);
        await expect(boxes.nth(1)).toHaveValue('');

        // An empty primary-language name (Fields). The emptied row has no
        // name to be found by; the name boxes in the field are its own.
        const field = screen.affiliationsField(dialog);
        await boxes.first().fill('');
        await screen.saveButton(dialog).click();
        await expect(field.getByText(refusal)).toBeVisible({timeout: 30_000});
        await expect(screen.errorSummary(dialog)).toHaveText(/Please correct one error\./);
        await expect(dialog).toBeVisible();
        await field.locator('input[name="name"]').first().fill(PROBE);
        await expect(probeRow).toBeVisible();

        // A registry-backed institution (Fields). The "Error" window that
        // can follow "Add" (A5) is closed whenever it shows, never read.
        const suggestion = await screen.searchRegistry(dialog, SFU.name, SFU.ror);
        await expect(suggestion).toContainText(SFU.name);
        await expect(suggestion).toContainText(SFU.country);
        await expect(suggestion.locator('svg').first()).toBeVisible();
        await expect(suggestion.locator(`a[href="${SFU.ror}"]`)).toBeVisible();
        const errorOk = screen.errorDialog().getByRole('button', {name: 'OK', exact: true});
        await page.addLocatorHandler(errorOk, async () => {
            await errorOk.click();
        });
        await suggestion.click();
        await screen.addPickedRegistryEntry(dialog);
        const sfuRow = screen.registryAffiliationRow(dialog, SFU.ror);
        await expect(sfuRow).toBeVisible({timeout: 30_000});
        await expect(await screen.openAffiliationRowMenu(dialog, sfuRow)).toHaveText(['Remove institution']);
        await closeMenu(page);

        // A registry-backed institution the copy holds (Rule 16).
        await expect(await addRegistryInstitution(screen, dialog, MONTREAL)).toContainText(MONTREAL.name);

        // All saved (Rules 4, 16; Fields).
        await screen.savePanel(dialog);
        await page.removeLocatorHandler(errorOk);
        dialog = await screen.openRowEdit(person);
        await expect(screen.affiliationsField(dialog).locator('tbody tr')).toHaveCount(4, {timeout: 30_000});
        await expect(screen.affiliationRow(dialog, PROBE)).toBeVisible();
        await expect(screen.registryAffiliationRow(dialog, SFU.ror)).toBeVisible();
        await expect(screen.registryAffiliationRow(dialog, MONTREAL.ror)).toContainText(MONTREAL.english);

        // A refused "Edit" saves nothing (Fields; Rule 4).
        await screen.openAffiliationRowAction(dialog, PROBE, 'Edit institution name');
        await screen.affiliationNameBoxes(dialog, PROBE).first().fill('');
        await screen.saveButton(dialog).click();
        await expect(screen.affiliationsField(dialog).getByText(refusal)).toBeVisible({timeout: 30_000});
        await screen.closePanel(dialog);
        await screen.reload();
        dialog = await screen.openRowEdit(person);
        await expect(screen.affiliationRow(dialog, PROBE)).toBeVisible({timeout: 30_000});
        await screen.openAffiliationRowAction(dialog, PROBE, 'Edit institution name');
        await expect(screen.affiliationNameBoxes(dialog, PROBE).first()).toHaveValue(PROBE);
        // Control: the second language's box stayed empty, and the saves
        // above went through with it (Fields).
        await expect(screen.affiliationNameBoxes(dialog, PROBE).nth(1)).toHaveValue('');
        await expect(screen.affiliationRow(dialog, PROBE)).toContainText('1 of 2 languages completed');
        await screen.closePanel(dialog);

        // Removing one (Fields).
        dialog = await screen.openRowEdit(person);
        await screen.openAffiliationRowAction(dialog, PROBE, 'Remove institution');
        const question = screen.removeInstitutionDialog();
        await expect(question.getByText('Are you sure?')).toBeVisible();
        await expect(question).toContainText(`The affiliation ${PROBE} will be deleted.`);
        await question.getByRole('button', {name: 'Yes', exact: true}).click();
        await expect(question).toHaveCount(0, {timeout: 30_000});
        await expect(screen.affiliationRow(dialog, PROBE)).toHaveCount(0);
        await expect(screen.registryAffiliationRow(dialog, SFU.ror)).toBeVisible();

        // A failed registry search, then no connection to the registry
        // (Fields).
        const failures = [
            {
                how: 429,
                text: 'Busy Institute',
                message:
                    'Too many requests have been sent to the ROR API. Please wait a moment before continuing to search.',
            },
            {
                how: 503,
                text: 'Down Institute',
                message:
                    'The ROR API service is currently unavailable. Please refresh the page or try again later.',
            },
            {
                how: 410,
                text: 'Gone Institute',
                message:
                    'The ROR API service in this installation is deprecated. Please contact your system administrator.',
            },
            {
                how: 'unreachable',
                text: 'Lost Institute',
                message: 'An unexpected error has occurred. Please reload the page and try again.',
            },
        ];
        for (const [index, {how, text, message}] of failures.entries()) {
            if (index > 0) {
                dialog = await screen.openRowEdit(person);
            }
            const unreachable = how === 'unreachable';
            registry.failWith(/** @type {any} */ (how));
            await screen.pasteInstitution(dialog, text, {unreachable});
            const window = unreachable ? screen.errorDialog() : screen.registryErrorDialog();
            await expect(window).toContainText(message, {timeout: 30_000});
            await window.getByRole('button', {name: 'OK', exact: true}).click();
            await expect(window).toHaveCount(0, {timeout: 30_000});
            registry.failWith(null);
            await expectPickedAndFree(text);
            await screen.closePanel(dialog);
        }
    });

    test('S5: manage the press contributor roles', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(600_000);
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s5', testInfo);
            const editor = scratchUser(tag, 'se', 'Sena', 'Series', ['sectionEditor']);
            await ompApi.createContext(pressSpec(tag, {users: [editor]}));
            const {submissionId} = await ompApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${tag}`,
                participants: [{username: editor.username, role: 'sectionEditor'}],
            });
            const defaults = ['Author', 'Volume editor', 'Chapter Author', 'Translator'];
            const page = await (await asUser(`${tag}mg`)).newPage();
            const roles = new RolesTab(page, tag, {stages: []});

            /** The contributor's "Edit" offers these roles, in any order, with `chosen` chosen. */
            const expectOffered = async (dialog, names, chosen) => {
                await expect(screen.roleChoices(dialog)).toHaveCount(names.length);
                for (const name of names) {
                    await expect(screen.roleRadio(dialog, name)).toBeChecked({checked: name === chosen});
                }
            };

            // The roles on offer (Rule 11; Fields).
            let screen = await openContributors(page, tag, submissionId);
            let dialog = await screen.openRowEdit('Ada Author');
            await expectOffered(dialog, defaults, 'Author');
            await screen.closePanel(dialog);

            // The assigned Series editor (Actors row 4).
            await roles.goto();
            const editorPage = await (await asUser(editor.username)).newPage();
            await new WorkflowPage(editorPage, tag).expectAccessDeniedPage(page.url(), ACCESS_DENIED.role);
            await expect(editorPage.locator('#roleGridContainer')).toHaveCount(0);

            // "Create New Role" (Rules 11, 12; Fields).
            let win = await roles.openCreate();
            await win.chooseLevel('Author');
            await win.nameBox().fill('Guest author');
            await win.abbrevBox().fill('GA');
            await expect(win.optionBox(TITLES_BOX)).not.toBeChecked();
            await win.save();
            await expect(roles.row('Guest author')).toBeVisible();
            screen = await openContributors(page, tag, submissionId);
            dialog = await screen.openRowEdit('Ada Author');
            await expectOffered(dialog, [...defaults, 'Guest author'], 'Author');

            // The role on a contributor (Rules 3, 7, 11).
            await screen.pickRole(dialog, 'Guest author');
            await screen.fillPersonFields(dialog, {country: 'Canada'});
            await screen.savePanel(dialog);
            await expect(screen.roleBadge('Ada Author', 'Guest author')).toBeVisible();
            await expect(screen.roleBadge('Ada Author', 'Author')).toHaveCount(0);
            await expectPreview(screen, {Full: 'Ada Author'});

            // Renamed, with its title shown (Rules 7, 11, 12).
            await roles.goto();
            win = await roles.openEdit('Guest author');
            await win.nameBox().fill('Invited author');
            await win.optionBox(TITLES_BOX).check();
            await win.save();
            await expect(roles.row('Invited author')).toBeVisible();
            screen = await openContributors(page, tag, submissionId);
            await expect(screen.roleBadge('Ada Author', 'Invited author')).toBeVisible();
            await expectPreview(screen, {Full: 'Ada Author (Invited author)'});

            // Two roles that cannot be removed (Rule 13).
            await roles.goto();
            for (const [name, notice] of [
                ['Author', "Can't remove Author role. Currently 1 user(s) is/are assigned to it."],
                ['Translator', "The role Translator is a default one and can't be removed."],
            ]) {
                await (await roles.openRemove(name)).ok();
                await expect(roles.notice(notice)).toBeVisible({timeout: 30_000});
                await expect(roles.row(name)).toBeVisible();
            }
            await roles.reload();
            await expect(roles.row('Author')).toBeVisible();
            await expect(roles.row('Translator')).toBeVisible();

            // The contributor moved off the role (Rules 3, 13).
            screen = await openContributors(page, tag, submissionId);
            dialog = await screen.openRowEdit('Ada Author');
            await screen.pickRole(dialog, 'Author');
            await screen.savePanel(dialog);
            await expect(screen.roleBadge('Ada Author', 'Author')).toBeVisible();

            // "Remove"; the Control is the same "Remove" and "OK" that
            // refused the two above (Rules 11, 13; Fields).
            await roles.goto();
            const remove = await roles.openRemove('Invited author');
            expect(await remove.text()).toContain(
                'You are about to remove this role from this context. This operation will also delete related settings and all the users assignments to this role. Do you want to continue?'
            );
            await remove.ok();
            await expect(roles.notice('Invited author role removed.')).toBeVisible({timeout: 30_000});
            await expect(roles.row('Invited author')).toHaveCount(0);
            screen = await openContributors(page, tag, submissionId);
            await expectRows(screen, ['Ada Author']);
            await expect(screen.roleBadge('Ada Author', 'Author')).toBeVisible();
            dialog = await screen.openRowEdit('Ada Author');
            await expectOffered(dialog, defaults, 'Author');
            await screen.closePanel(dialog);
        });
    });

    // "Remove" counts the users who hold the role and never the
    // contributors, and the database deletes these with the role: the
    // contributor is gone from the list with no word of it (Rule 13;
    // docs/tracking/ci-triage.md, the row on the "Remove" of a role).
    test.fixme('S5: a contributor whose role is removed stays listed, or the removal is refused (Rule 13; ci-triage, the "Remove" of a role on Settings › Users & Roles › "Roles")', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(600_000);
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s5r', testInfo);
            await ompApi.createContext(pressSpec(tag));
            const {submissionId} = await ompApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${tag}`,
            });
            const page = await (await asUser(`${tag}mg`)).newPage();
            const roles = new RolesTab(page, tag, {stages: []});
            await roles.goto();
            const win = await roles.openCreate();
            await win.chooseLevel('Author');
            await win.nameBox().fill('Guest author');
            await win.abbrevBox().fill('GA');
            await win.save();
            let screen = await openContributors(page, tag, submissionId);
            await screen.addContributor({
                given: 'Noor',
                family: 'Haddad',
                email: `${tag}noor@mail.test`,
                role: 'Guest author',
            });
            await roles.goto();
            await (await roles.openRemove('Guest author')).ok();
            screen = await openContributors(page, tag, submissionId);
            await expectRows(screen, ['Ada Author', 'Noor Haddad']);
        });
    });

    test('S6: readers see the contributors', async ({asUser, ompApi, page}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s6', testInfo);
        await ompApi.setSite({rors: [MONTREAL_COPY]});
        await ompApi.createContext(pressSpec(tag));
        const seedBook = (key, title) =>
            ompApi.createSubmission({
                tag: `${tag}${key}`,
                context: tag,
                submitter: `${tag}au`,
                title,
                published: true,
            });
        const two = await seedBook('s', `Submission ${tag}`);
        const five = await seedBook('f', `Quintet ${tag}`);

        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        await stubRegistryRecords(managerPage, [MONTREAL]);
        let screen = await openContributors(managerPage, tag, two.submissionId);
        let dialog = await screen.openRowEdit('Ada Author');
        await screen.fillPersonFields(dialog, {country: 'Canada'});
        await screen.addTypedInstitution(dialog, PROBE);
        await screen.typeRich(dialog, /^Bio Statement/, 'Ada maps harbours.');
        await screen.savePanel(dialog);
        /** Add a contributor with the registry-backed institution. */
        const addAffiliated = async ({given, family, role}) => {
            const form = await screen.openAdd();
            await screen.fillPersonFields(form, {
                given,
                family,
                email: `${tag}${given.toLowerCase()}@mail.test`,
                country: 'Canada',
            });
            await screen.pickRole(form, role);
            await addRegistryInstitution(screen, form, MONTREAL);
            await screen.savePanel(form);
            await expect(screen.row(`${given} ${family}`)).toBeVisible({timeout: 30_000});
        };
        await addAffiliated({given: 'Tomas', family: 'Varga', role: 'Translator'});

        // Control: the workflow's list marks the primary contact (Rules 3,
        // 10).
        await expectRows(screen, ['Ada Author', 'Tomas Varga']);
        await expect(screen.primaryContactBadge('Ada Author')).toBeVisible();

        screen = await openContributors(managerPage, tag, five.submissionId);
        await screen.addContributor({given: 'Bo', family: 'Second', email: `${tag}bo@mail.test`});
        await addAffiliated({given: 'Cy', family: 'Third', role: 'Author'});
        await screen.addContributor({given: 'Di', family: 'Fourth', email: `${tag}di@mail.test`});
        await screen.addContributor({given: 'Ed', family: 'Fifth', email: `${tag}ed@mail.test`});
        await expectRows(screen, ['Ada Author', 'Bo Second', 'Cy Third', 'Di Fourth', 'Ed Fifth']);

        // The landing page (Rules 14, 16): a book page prints no role.
        await page.goto(bookUrl(tag, two.submissionId));
        await expectCredited(page, ['Ada Author', 'Tomas Varga']);
        await expect(credits(page).first().locator('.affiliation')).toHaveText(PROBE);
        await expect(credits(page).nth(1).locator('.affiliation span')).toHaveText(MONTREAL.english);
        const mark = credits(page).nth(1).locator(`a[href="${MONTREAL.ror}"]`);
        await expect(mark).toHaveCount(1);
        await expect(mark.locator('svg')).toBeVisible();
        await expect(authorsBlock(page)).not.toContainText('Translator');
        await expect(authorsBlock(page)).not.toContainText('(');
        await expect(page.locator('body')).not.toContainText('Primary Contact');

        // "Author Biography" (Rule 14).
        const bios = page.locator('.item.author_bios');
        await expect(bios.locator('h2')).toHaveText('Author Biography');
        await expect(bios.locator('.sub_item')).toHaveCount(1);
        await expect(bios.locator('.sub_item .label')).toHaveText(`Ada Author, ${PROBE}`);
        await expect(bios.locator('.sub_item .value')).toHaveText('Ada maps harbours.');

        // A listing; no contact mark there either (Rules 7, 10, 15).
        await page.goto(`/index.php/${tag}/catalog`);
        await expectAuthorLines(page, `Submission ${tag}`, 'Ada Author (Author); Tomas Varga (Translator)');
        await expect(page.locator('body')).not.toContainText('Primary Contact');

        // A book with five contributors (Rule 14; OMP1): the third has the
        // same registry-backed institution, without its mark here.
        await page.goto(bookUrl(tag, five.submissionId));
        await expect(authorsBlock(page)).toHaveText(
            `Authors Ada Author; Bo Second; Cy Third, ${MONTREAL.english}; Di Fourth; Ed Fifth`,
            {timeout: 30_000}
        );
        await expect(credits(page)).toHaveCount(0);
        await expect(authorsBlock(page).locator('a, svg')).toHaveCount(0);
    });

    test('S7: keep a contributor out of publication lists', async ({asUser, ompApi, page}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s7', testInfo);
        const title = `Submission ${tag}`;
        await ompApi.createContext(
            pressSpec(tag, {
                displayNewReleases: true,
                series: [{path: 'harbours', title: 'Harbours'}],
                categories: [{path: 'maps', title: 'Maps'}],
            })
        );
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: `${tag}au`,
            title,
            series: 'harbours',
            categories: ['maps'],
            newRelease: [{in: 'catalog'}],
            published: true,
        });
        const listings = ['catalog', 'index', 'catalog/newReleases', 'catalog/series/harbours', 'catalog/category/maps'];
        /** Every listing's line for the book reads `text`. */
        const expectListings = async (text) => {
            for (const path of listings) {
                await page.goto(`/index.php/${tag}/${path}`);
                await expectAuthorLines(page, title, text);
            }
        };

        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        const screen = await openContributors(managerPage, tag, submissionId);
        let dialog = await screen.openRowEdit('Ada Author');
        await screen.fillPersonFields(dialog, {country: 'Canada'});
        await screen.savePanel(dialog);
        await screen.addContributor({
            given: 'Tomas',
            family: 'Varga',
            email: `${tag}tomas@mail.test`,
            role: 'Translator',
        });
        const both = 'Ada Author (Author); Tomas Varga (Translator)';

        // "Save" with nothing changed (Rule 6).
        await screen.reload();
        await expectRows(screen, ['Ada Author', 'Tomas Varga']);
        dialog = await screen.openRowEdit('Ada Author');
        await screen.savePanel(dialog);
        await screen.reload();
        await expectRows(screen, ['Ada Author', 'Tomas Varga']);
        await page.goto(bookUrl(tag, submissionId));
        await expectCredited(page, ['Ada Author', 'Tomas Varga']);

        // Control: before any untick the two formats, and the listings,
        // read the same (Rule 7).
        await expectPreview(screen, {'Publication Lists': both, Full: both});
        await expectListings(both);

        // The untick (Rule 8; Fields).
        dialog = await screen.openRowEdit('Tomas Varga');
        await expect(screen.publicationListsBox(dialog)).toBeChecked();
        await screen.publicationListsBox(dialog).uncheck();
        await screen.savePanel(dialog);
        await expectPreview(screen, {'Publication Lists': 'Ada Author (Author)', Full: both});

        // The reader pages and the press's other listings (Rules 8, 14,
        // 15).
        await page.goto(bookUrl(tag, submissionId));
        await expectCredited(page, ['Ada Author', 'Tomas Varga']);
        await expectListings('Ada Author (Author)');

        // "Abbreviated" ignores the tick (Rule 8).
        dialog = await screen.openRowEdit('Tomas Varga');
        await screen.publicationListsBox(dialog).check();
        await screen.savePanel(dialog);
        dialog = await screen.openRowEdit('Ada Author');
        await screen.publicationListsBox(dialog).uncheck();
        await screen.savePanel(dialog);
        await expectPreview(screen, {
            'Publication Lists': 'Tomas Varga (Translator)',
            Abbreviated: 'Author et al.',
            Full: both,
        });
    });

    test('S8: require competing interests', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const label = /^Competing Interests/;
        const statement = 'No competing interests.';
        await ompApi.createContext(pressSpec(tag));
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: `${tag}au`,
            title: `Submission ${tag}`,
        });
        const page = await (await asUser(`${tag}mg`)).newPage();
        /** The contributor's "Edit", opened afresh, its form drawn. */
        const openEdit = async () => {
            const screen = await openContributors(page, tag, submissionId);
            const dialog = await screen.openRowEdit('Ada Author');
            await expect(screen.emailBox(dialog)).toBeVisible();
            return {screen, dialog};
        };

        // Control: no such field before the tick (Settings; Fields).
        let {screen, dialog} = await openEdit();
        await expect(screen.field(dialog, label)).toHaveCount(0);
        await screen.closePanel(dialog);

        // The setting (Settings; Fields).
        await setCompetingInterests(page, tag, true);
        ({screen, dialog} = await openEdit());
        await expect(screen.field(dialog, label)).toBeVisible();
        await expect(screen.requiredMark(dialog, label)).toHaveCount(1);

        // An empty statement (Fields).
        await screen.fillPersonFields(dialog, {country: 'Canada'});
        await screen.saveButton(dialog).click();
        await expect(screen.errorSummary(dialog)).toHaveText(/Please correct one error\./, {timeout: 30_000});
        await expect(screen.requiredError(dialog, label)).toBeVisible();
        await expectInRed(screen.requiredError(dialog, label));

        // A statement (Rule 4; Fields).
        await screen.typeRich(dialog, label, statement);
        await screen.savePanel(dialog);

        // The setting off (Settings).
        await setCompetingInterests(page, tag, false);
        ({screen, dialog} = await openEdit());
        await expect(screen.field(dialog, label)).toHaveCount(0);
        await screen.closePanel(dialog);

        // The setting on again (Settings).
        await setCompetingInterests(page, tag, true);
        ({screen, dialog} = await openEdit());
        await expect(screen.field(dialog, label)).toBeVisible();
        await expect(screen.richBody(dialog, label)).toHaveText(statement);
        await screen.closePanel(dialog);
    });

    test('S9: the read-only list', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s9', testInfo);
        const added = 'Cara Ceeder';
        const own = await ompApi.createSubmission({
            tag,
            context: PK,
            submitter: AUTHOR,
            title: `Submission ${tag}`,
        });
        const draft = await ompApi.createSubmission({
            tag: `${tag}d`,
            context: PK,
            submitter: AUTHOR,
            title: `Draft ${tag}`,
            submitted: false,
        });
        const managerPage = await (await asUser(MANAGER)).newPage();
        const managed = await openContributors(managerPage, PK, own.submissionId);
        await managed.addContributor({given: 'Cara', family: 'Ceeder', email: `${tag}cara@mail.test`});

        /** The rows with their "Author" badges and "Preview" alone; no "Primary Contact" badge (Rule 9). */
        const expectReadOnly = async (screen, names) => {
            await screen.expectPreviewAlone(names);
            for (const name of names) {
                await expect(screen.roleBadge(name, 'Author')).toBeVisible();
            }
            await expect(screen.panel()).not.toContainText('Primary Contact');
        };
        /** The list above its rows and every row, with the editing controls (Rules 2, 3). */
        const expectControls = async (screen, names) => {
            await expectRows(screen, names);
            await expect(screen.orderButton()).toBeVisible();
            await expect(screen.previewButton()).toBeVisible();
            await expect(screen.addContributorButton()).toBeVisible();
            for (const name of names) {
                for (const button of ['Edit', 'Delete']) {
                    await expect(screen.row(name).getByRole('button', {name: button, exact: true})).toBeVisible();
                }
            }
        };

        // Control: the Press Manager's list of the same submission.
        await expectControls(managed, [AUTHOR_NAME, added]);
        await expect(managed.primaryContactBadge(AUTHOR_NAME)).toBeVisible();
        await expect(managed.setPrimaryContactButton(added)).toBeVisible();

        // The Author's list, and Preview (Rules 7, 9; Actors row 2).
        const authorPage = await (await asUser(AUTHOR)).newPage();
        const screen = await openContributors(authorPage, PK, own.submissionId, {author: true});
        await expectReadOnly(screen, [AUTHOR_NAME, added]);
        const full = `${AUTHOR_NAME}, ${added} (Author)`;
        await expectPreview(screen, {Abbreviated: 'Author et al.', 'Publication Lists': full, Full: full});

        // The wizard's Contributors step (Actors row 3).
        await authorPage.goto(wizardUrl(PK, draft.submissionId, {localePrefix: '/en'}));
        await expectWizardOpen(authorPage);
        await continueUntil(authorPage, STEPS.contributors);
        const wizardList = new ContributorsScreen(authorPage);
        await expect(
            wizardList.panel().getByRole('heading', {name: 'List of Contributors', exact: true})
        ).toBeVisible();
        await expectControls(wizardList, [AUTHOR_NAME]);
        const draftAddress = authorPage.url();
        expect(draftAddress).toContain(`id=${draft.submissionId}#contributors`);

        // A Press Manager on the draft (Actors row 3).
        await managerPage.goto(draftAddress);
        await expectWizardOpen(managerPage);
        await continueUntil(managerPage, STEPS.contributors);
        await expectControls(new ContributorsScreen(managerPage), [AUTHOR_NAME]);

        // A Series editor on the draft (Actors row 3).
        const editorPage = await (await asUser(SECTION_EDITOR)).newPage();
        await new WorkflowPage(editorPage, PK).expectAccessDeniedPage(draftAddress, ACCESS_DENIED.role);
        await expect(editorPage.locator('.contributorsListPanel')).toHaveCount(0);

        // On a scratch press: the Copyeditor and the Press Manager who is
        // its Copyeditor, on a monograph published from Copyediting (Rule
        // 9; Actors row 2).
        const copyeditor = scratchUser(tag, 'ce', 'Cleo', 'Copy', ['copyeditor']);
        const second = scratchUser(tag, 'mc', 'Mila', 'Second', ['manager', 'copyeditor']);
        const third = scratchUser(tag, 'ma', 'Mika', 'Third', ['manager', 'author']);
        await ompApi.createContext(pressSpec(tag, {users: [copyeditor, second, third]}));
        const published = await ompApi.createSubmission({
            tag: `${tag}p`,
            context: tag,
            submitter: `${tag}au`,
            title: `Published ${tag}`,
            published: true,
            participants: [copyeditor, second].map(({username}) => ({username, role: 'copyeditor'})),
        });
        const thirds = await ompApi.createSubmission({
            tag: `${tag}m`,
            context: tag,
            submitter: third.username,
            title: `Thirds ${tag}`,
        });
        for (const {username} of [copyeditor, second]) {
            const assistantPage = await (await asUser(username)).newPage();
            await expectReadOnly(await openContributors(assistantPage, tag, published.submissionId), ['Ada Author']);
        }

        // A Press Manager who is only its Author, from My Submissions
        // (Actors row 2).
        const thirdPage = await (await asUser(third.username)).newPage();
        const mine = new MySubmissionsPage(thirdPage, tag);
        await mine.goto();
        await new WorkflowPage(thirdPage, tag).openFromRow(
            await mine.findRowByTag(`Thirds ${tag}`),
            thirds.submissionId
        );
        const thirdScreen = new ContributorsScreen(thirdPage);
        await thirdScreen.openFromWorkflow();
        await expectReadOnly(thirdScreen, ['Mika Third']);
        // Control: another Press Manager's list of the published monograph.
        const scratchManagerPage = await (await asUser(`${tag}mg`)).newPage();
        const scratchManaged = await openContributors(scratchManagerPage, tag, published.submissionId);
        await expectControls(scratchManaged, ['Ada Author']);
        await expect(scratchManaged.primaryContactBadge('Ada Author')).toBeVisible();
    });

    test('S10: an Edited Volume credits its volume editors', async ({asUser, ompApi, page}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s10', testInfo);
        await ompApi.createContext(pressSpec(tag));
        const volume = await ompApi.createSubmission({
            tag: `${tag}v`,
            context: tag,
            submitter: `${tag}au`,
            title: `Volume ${tag}`,
            workType: 'editedVolume',
            submitted: false,
            files: [{file: 'article.pdf'}],
        });
        const monograph = await ompApi.createSubmission({
            tag: `${tag}m`,
            context: tag,
            submitter: `${tag}au`,
            title: `Monograph ${tag}`,
            published: true,
        });

        // The Given: the two contributors added in the wizard, "Volume
        // Editor" ticked for the second alone; the volume submitted, taken
        // to Copyediting and published on the screen.
        const authorPage = await (await asUser(`${tag}au`)).newPage();
        await authorPage.goto(wizardUrl(tag, volume.submissionId));
        await expectWizardOpen(authorPage);
        await continueUntil(authorPage, STEPS.contributors);
        const wizardList = new ContributorsScreen(authorPage);
        const dialog = await wizardList.openAdd();
        await wizardList.fillPersonFields(dialog, {
            given: 'Vera',
            family: 'Volume',
            email: `${tag}vera@mail.test`,
            country: 'Canada',
        });
        await wizardList.pickRole(dialog, 'Author');
        await expect(wizardList.volumeEditorBox(dialog)).not.toBeChecked();
        await wizardList.volumeEditorBox(dialog).check();
        await wizardList.savePanel(dialog);
        await wizardList.addContributor({
            given: 'Rolf',
            family: 'Rolle',
            email: `${tag}rolf@mail.test`,
            role: 'Volume editor',
        });
        await expectRows(wizardList, ['Ada Author', 'Vera Volume', 'Rolf Rolle']);
        await continueUntil(authorPage, STEPS.editors);
        await openReview(authorPage);
        await expect(problemsBanner(authorPage)).toHaveCount(0);
        await confirmSubmit(authorPage);

        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        const publishing = new PublishScreen(managerPage, tag);
        await publishing.gotoEditorial(volume.submissionId);
        await publishing.dialog().getByRole('button', {name: 'Accept and Skip Review', exact: true}).click();
        await managerPage.waitForURL(/\/decision\//, {waitUntil: 'commit', timeout: 30_000});
        await walkDecisionWizard(managerPage);
        await publishing.gotoEditorial(volume.submissionId);
        await publishing.expectStage('Copyediting');
        await publishing.selectPage('Contributors');
        await publishing.publish();
        const screen = await openContributors(managerPage, tag, monograph.submissionId);
        await screen.addContributor({
            given: 'Mia',
            family: 'Mono',
            email: `${tag}mia@mail.test`,
            role: 'Translator',
        });

        // The book page (Rule 14; OMP2).
        await page.goto(bookUrl(tag, volume.submissionId));
        await expectCredited(page, ['Vera Volume (ed)']);
        await expect(authorsBlock(page)).toHaveText('Authors Vera Volume (ed)');

        // The catalog list (Rules 7, 15; OMP2).
        await page.goto(`/index.php/${tag}/catalog`);
        await expectAuthorLines(page, `Volume ${tag}`, 'Ada Author, Vera Volume (Author); Rolf Rolle (Volume editor)');

        // Control: a two-contributor monograph's book page credits both, in
        // list order (Rule 14).
        await page.goto(bookUrl(tag, monograph.submissionId));
        await expectCredited(page, ['Ada Author', 'Mia Mono']);
    });

    test('S11: an anonymous reviewer is shown no authors', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        /** A scratch press with a monograph in external review and the reviewer's accepted request. */
        const seedReview = async (scenario, extra) => {
            const tag = makeTag(scenario, testInfo);
            const spec = pressSpec(tag, {
                ...extra,
                users: [scratchUser(tag, 'rv', 'Rex', 'Reviewer', ['externalReviewer'])],
            });
            const author = spec.users[1];
            author.givenName = 'Quilla';
            author.familyName = `Brandt${tag}`;
            await ompApi.createContext(spec);
            await ompApi.createSubmission({
                tag: `${tag}r`,
                context: tag,
                submitter: author.username,
                title: `Review ${tag}`,
                abstract:
                    'A survey of harbour maps drawn before the first printed charts, with the towns, the soundings and the lights each one names, and what later pilots made of them.',
                decisions: ['sendExternalReview'],
                reviewRounds: [{reviewers: [{username: `${tag}rv`, status: 'accepted'}]}],
            });
            return {tag, author, name: `Quilla ${author.familyName}`};
        };
        /**
         * As the reviewer, open the request from the dashboard, go to "1.
         * Request" and press "View All Submission Details". Returns the
         * window's text and every answer the browser received from the
         * dashboard to the closed window, `{url, text}`.
         */
        const readAsReviewer = async ({tag}) => {
            const page = await (await asUser(`${tag}rv`)).newPage();
            const answers = [];
            page.on('response', (response) => {
                const type = response.headers()['content-type'] || '';
                if (response.status() < 300 && /text|json|xml|javascript/.test(type)) {
                    answers.push(
                        response.text().then(
                            (text) => ({url: response.url(), text}),
                            () => ({url: response.url(), text: ''})
                        )
                    );
                }
            });
            const list = new ReviewerAssignmentsPage(page, tag);
            await list.goto('actionRequired');
            const row = list.row(`Review ${tag}`);
            await expect(row).toBeVisible({timeout: 30_000});
            await list.openWizard(row, 'Finish review');
            const wizard = new ReviewWizardPage(page, tag);
            await wizard.selectStep(1);
            const details = await wizard.openSubmissionDetails();
            await expect(details.getByRole('heading', {name: `Review ${tag}`, exact: true})).toBeVisible();
            const text = (await details.innerText()).replace(/\s+/g, ' ');
            await wizard.closeDialog(details);
            return {text, answers: await Promise.all(answers)};
        };
        /** The answers read whole name the monograph: the list's, the page's and the window's. */
        const expectCaptured = (answers, tag) => {
            for (const address of [/reviewerAssignments/, /\/reviewer\/submission/, /view-submission-metadata/]) {
                expect(
                    answers.some(({url, text}) => address.test(url) && text.includes(`Review ${tag}`)),
                    `an answer of ${address} names the monograph`
                ).toBe(true);
            }
        };

        // The anonymous assignment, and what the browser received (Rule
        // 17).
        const anonymous = await seedReview('s11a', {});
        const hidden = await readAsReviewer(anonymous);
        expect(hidden.text).toContain('A survey of harbour maps');
        expect(hidden.text).not.toContain('Quilla');
        expect(hidden.text).not.toContain(anonymous.author.familyName);
        expectCaptured(hidden.answers, anonymous.tag);
        const naming = (answers, {author}) =>
            answers
                .filter(({text}) => ['Quilla', author.familyName, author.email].some((s) => text.includes(s)))
                .map(({url}) => url);
        expect(naming(hidden.answers, anonymous), 'answers that name the contributor').toEqual([]);

        // Control: "Anonymous Reviewer/Disclosed Author" (Rule 17).
        const disclosed = await seedReview('s11b', {review: {defaultReviewMode: 'anonymous'}});
        const shown = await readAsReviewer(disclosed);
        expect(shown.text).toContain(`Review ${disclosed.tag} ${disclosed.name} (Author) A survey of harbour maps`);
        expectCaptured(shown.answers, disclosed.tag);
        expect(naming(shown.answers, disclosed)).toContainEqual(
            expect.stringContaining('view-submission-metadata')
        );
    });

    test('S12: a contributor edited by a program', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const {submissionId, publicationId} = await ompApi.createSubmission({
            tag,
            context: PK,
            submitter: AUTHOR,
            title: `Submission ${tag}`,
        });
        const page = await (await asUser(MANAGER)).newPage();
        await stubRegistryRecords(page, []);

        // "Copyeditor"'s number, off the press's "Roles" tab.
        const roles = new RolesTab(page, PK, {stages: []});
        await roles.goto();
        const copyeditorRow = await roles.row('Copyeditor').getAttribute('id');
        const copyeditor = Number((copyeditorRow || '').match(/-row-(\d+)$/)?.[1]);
        expect(copyeditor, `the number in "${copyeditorRow}"`).toBeGreaterThan(0);

        // The Given: "Robin Okafor", with a typed institution.
        const screen = await openContributors(page, PK, submissionId);
        const dialog = await screen.openAdd();
        await screen.fillPersonFields(dialog, {
            given: 'Robin',
            family: 'Okafor',
            email: 'robin@example.test',
            country: 'Canada',
        });
        await screen.pickRole(dialog, 'Author');
        await screen.addTypedInstitution(dialog, PROBE);
        const added = page.waitForResponse(
            (r) => r.url().includes('/contributors') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await screen.savePanel(dialog);
        const {id} = await (await added).json();
        const contributor = `submissions/${submissionId}/publications/${publicationId}/contributors/${id}`;

        /** After a reload: the row, its badge, and what its "Edit" shows. */
        const expectContributor = async (name, {email, institution}) => {
            await screen.reload();
            await expectRows(screen, [AUTHOR_NAME, name]);
            await expect(screen.roleBadge(name, 'Author')).toBeVisible();
            const edit = await screen.openRowEdit(name);
            await expect(screen.emailBox(edit)).toHaveValue(email, {timeout: 30_000});
            await expect(screen.chosenCountry(edit)).toHaveText('Canada');
            await expect(screen.affiliationSearchBox(edit)).toBeVisible();
            await expect(screen.affiliationsField(edit).locator('tbody tr')).toHaveCount(institution ? 2 : 1);
            await expect(screen.affiliationRow(edit, PROBE)).toHaveCount(institution ? 1 : 0);
            await screen.closePanel(edit);
        };
        const edit = (body) => apiInSession(page, 'PUT', contributor, body);
        const expectTaken = async (body) => {
            const answer = await edit(body);
            expect(answer.status(), `the edit answered ${await answer.text()}`).toBe(200);
        };

        // An edit that resends the affiliations (Rule 4a).
        const read = await apiInSession(page, 'GET', contributor);
        expect(read.status(), 'the read of the contributor').toBe(200);
        const record = await read.json();
        expect(record.affiliations).toHaveLength(1);
        await expectTaken({givenName: {en: 'Dana'}, affiliations: record.affiliations});
        await expectContributor('Dana Okafor', {email: 'robin@example.test', institution: true});

        // An edit of the given name alone (Rule 4a "Fields left out").
        await expectTaken({givenName: {en: 'Kim'}});
        await expectContributor('Kim Okafor', {email: 'robin@example.test', institution: true});

        // The email sent empty (Rule 4a).
        let refusal = await edit({email: ''});
        expect(refusal.status()).toBe(400);
        const {email: messages, ...others} = await refusal.json();
        expect(others, 'the other fields refused').toEqual({});
        expect([...messages].sort()).toEqual([
            REQUIRED,
            'This is not a valid email address.',
            'This is not a valid string.',
        ]);
        await expectContributor('Kim Okafor', {email: 'robin@example.test', institution: true});

        // A role that is not Author-level (Rule 4a).
        refusal = await edit({userGroupId: copyeditor, email: 'kim@example.test'});
        expect(refusal.status()).toBe(400);
        expect(await refusal.text()).toContain('Missing or invalid user group!');
        await expectContributor('Kim Okafor', {email: 'robin@example.test', institution: true});

        // The affiliations sent as an empty list (Rule 4a "Fields left
        // out").
        await expectTaken({affiliations: []});
        await expectContributor('Kim Okafor', {email: 'robin@example.test', institution: false});

        // Control: the refused role edit goes through with "Author" (Rule
        // 4a).
        await expectTaken({userGroupId: record.userGroupId, email: 'kim@example.test'});
        await expectContributor('Kim Okafor', {email: 'kim@example.test', institution: false});
    });

    test("S13: role names in the reader's language", async ({asUser, ompApi, page}, testInfo) => {
        test.setTimeout(600_000);
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s13', testInfo);
            const title = `Submission ${tag}`;
            const preferred = 'Dr. Ilse Moravec';
            await ompApi.createContext(
                pressSpec(tag, {
                    context: {primaryLocale: 'en', supportedLocales: BOTH, supportedFormLocales: BOTH},
                })
            );
            const {submissionId} = await ompApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: `${tag}au`,
                title,
                published: true,
            });
            const second = await ompApi.createSubmission({
                tag: `${tag}t`,
                context: tag,
                submitter: `${tag}au`,
                title: `Second ${tag}`,
            });
            /**
             * The book page's credits, which print no role, and the
             * catalog's line in one language, read signed out; the page's
             * own `lang` shows the address took.
             */
            const expectPages = async (locale, names, line) => {
                const lang = locale === 'en' ? /^en/ : /^fr/;
                await page.goto(`/index.php/${tag}/${locale}/catalog/book/${submissionId}`);
                await expect(page.locator('html')).toHaveAttribute('lang', lang);
                await expect(credits(page)).toHaveText(names, {timeout: 30_000});
                await page.goto(`/index.php/${tag}/${locale}/catalog`);
                await expect(page.locator('html')).toHaveAttribute('lang', lang);
                await expectAuthorLines(page, title, line);
            };

            // The French pages before (Rules 11, 14, 15a).
            await expectPages('fr_CA', ['Ada Author'], 'Ada Author (Auteur-e)');
            await expectPages('en', ['Ada Author'], 'Ada Author (Author)');

            // "Add Contributor" with French under "Forms" alone (Settings;
            // Rules 3, 4, 6).
            const managerPage = await (await asUser(`${tag}mg`)).newPage();
            const drafted = await openContributors(managerPage, `${tag}/en`, second.submissionId);
            await drafted.addContributor({given: 'Claire', email: 'claire@example.test'});
            await expect(drafted.roleBadge('Claire', 'Author')).toBeVisible();
            await drafted.reload();
            await expectRows(drafted, ['Ada Author', 'Claire']);

            // The role's French name changed (Rules 11, 12).
            const roles = new RolesTab(managerPage, tag, {stages: []});
            await roles.goto();
            let win = await roles.openEdit('Author');
            await expect(win.nameBox('en')).toHaveValue('Author');
            await expect(win.nameBox('fr_CA')).toHaveValue('Auteur-e');
            // The French box shows while the English one has the focus.
            await win.nameBox('en').click();
            await win.nameBox('fr_CA').fill('Autrice');
            await win.title.click();
            await expect(win.nameBox('fr_CA')).toBeHidden();
            await win.save();

            // A role named in English alone (Rules 3, 12).
            win = await roles.openCreate();
            await win.chooseLevel('Author');
            await win.nameBox('en').fill('Guest author');
            await win.abbrevBox('en').fill('GA');
            await expect(win.nameBox('fr_CA')).toHaveValue('');
            await win.optionBox(TITLES_BOX).check();
            await win.save();
            await expect(roles.row('Guest author')).toBeVisible();
            const screen = await openContributors(managerPage, `${tag}/en`, submissionId);
            await screen.addContributor({
                given: 'Noor',
                family: 'Haddad',
                email: 'noor@example.test',
                role: 'Guest author',
            });
            await expect(screen.roleBadge('Noor Haddad', 'Guest author')).toBeVisible();

            // A Preferred Public Name saved in English alone (Fields; Rule
            // 3); the French address, which switches the session's
            // language, is the manager's last read.
            const dialog = await screen.openRowEdit('Ada Author');
            await screen.fillPersonFields(dialog, {preferred, country: 'Canada'});
            await screen.savePanel(dialog);
            await expectRows(screen, [preferred, 'Noor Haddad']);
            await expect(screen.row('Ada Author')).toHaveCount(0);
            const address = managerPage.url();
            expect(address).toContain(`/${tag}/en/`);
            await managerPage.goto(address.replace(`/${tag}/en/`, `/${tag}/fr_CA/`));
            await expect(managerPage.locator('html')).toHaveAttribute('lang', /^fr/);
            await expectRows(screen, ['Ada Author', 'Noor Haddad']);
            await expect(screen.panel()).not.toContainText(preferred);

            // The French pages after, and the Control in English (Fields
            // "Preferred Public Name"; Rules 12, 14, 15, 15a).
            await expectPages(
                'fr_CA',
                ['Ada Author', 'Noor Haddad'],
                'Ada Author (Autrice); Noor Haddad (Guest author)'
            );
            await expectPages(
                'en',
                [preferred, 'Noor Haddad'],
                `${preferred} (Author); Noor Haddad (Guest author)`
            );
        });
    });

    test("S14: a submission in a language the author's profile lacks", async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s14', testInfo);
        const person = 'Quilla Brandt';
        const institute = 'Quayside Harbour Institute';
        const fresh = 'Fresh Institute';
        const spec = pressSpec(tag, {
            context: {supportedLocales: BOTH, supportedFormLocales: BOTH, supportedSubmissionLocales: BOTH},
        });
        Object.assign(spec.users[1], {
            givenName: 'Quilla',
            familyName: 'Brandt',
            affiliation: {en: institute},
        });
        await ompApi.createContext(spec);
        const english = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: `${tag}au`,
            title: `Submission ${tag}`,
            locale: 'en',
        });

        // The contributor in English screens (Cross-feature interactions).
        const authorPage = await (await asUser(`${tag}au`)).newPage();
        await stubRegistryRecords(authorPage, []);
        await authorPage.goto(startUrl(tag, {localePrefix: '/en'}));
        const draftId = await beginSubmission(authorPage, {
            title: 'Essai',
            workType: /^Monograph/,
            language: 'French (Canada)',
        });
        await continueUntil(authorPage, STEPS.contributors);
        const wizardList = new ContributorsScreen(authorPage);
        await expectRows(wizardList, [person]);
        const address = authorPage.url();
        expect(address).toContain(`/${tag}/en/submission?id=${draftId}#contributors`);

        // The same row in French screens (Cross-feature interactions).
        await authorPage.goto(address.replace(`/${tag}/en/`, `/${tag}/fr_CA/`));
        await expect(authorPage.locator('html')).toHaveAttribute('lang', /^fr/);
        await expectWizardOpen(authorPage, FR);
        await continueUntil(authorPage, FR.steps.contributors, FR);
        await expectRows(wizardList, ['Quilla']);
        await expect(wizardList.panel()).not.toContainText('Brandt');

        // The copied institution (Cross-feature interactions; Fields).
        await authorPage.goto(address);
        await expect(authorPage.locator('html')).toHaveAttribute('lang', /^en/);
        await expectWizardOpen(authorPage);
        await continueUntil(authorPage, STEPS.contributors);
        await expectRows(wizardList, [person]);
        let dialog = await wizardList.openRowEdit(person);
        const copied = wizardList.affiliationRow(dialog, institute);
        await expect(copied).toContainText('All translations available', {timeout: 30_000});
        await wizardList.openAffiliationRowAction(dialog, institute, 'Edit institution name');
        const copiedBoxes = wizardList.affiliationNameBoxes(dialog, institute);
        await expect(copiedBoxes).toHaveCount(2);
        await expect(copied).toContainText('Type the institution name in French (Canada)');
        await expect(copied).toContainText('Type the institution name in English');
        await expect(copiedBoxes.first()).toHaveValue(institute);
        await expect(copiedBoxes.nth(1)).toHaveValue(institute);
        await wizardList.closePanel(dialog);

        // French unticked under "Metadata" (Fields; Actors row 3).
        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        await stubRegistryRecords(managerPage, []);
        recordBrowserDialogs(managerPage);
        await untickFrenchMetadata(managerPage, tag);
        await managerPage.goto(address);
        await expectWizardOpen(managerPage);
        await continueUntil(managerPage, STEPS.contributors);
        let screen = new ContributorsScreen(managerPage);
        dialog = await screen.openRowEdit(person);
        await screen.fillPersonFields(dialog, {country: 'Canada'});
        await screen.addTypedInstitution(dialog, fresh);
        await expect(screen.affiliationRow(dialog, fresh)).toContainText('1 of 2 languages completed');
        await screen.openAffiliationRowAction(dialog, fresh, 'Edit institution name');
        await expect(screen.affiliationNameBoxes(dialog, fresh)).toHaveCount(2);
        await expect(screen.affiliationRow(dialog, fresh)).toContainText(
            'Type the institution name in French (Canada)'
        );
        await expect(screen.affiliationRow(dialog, fresh)).toContainText('Type the institution name in English');
        await screen.savePanel(dialog);

        // Control: the submission in English (Fields).
        screen = await openContributors(managerPage, `${tag}/en`, english.submissionId);
        dialog = await screen.openRowEdit(person);
        await screen.addTypedInstitution(dialog, fresh);
        await expect(screen.affiliationRow(dialog, fresh)).toContainText('All translations available');
        await screen.openAffiliationRowAction(dialog, fresh, 'Edit institution name');
        await expect(screen.affiliationNameBoxes(dialog, fresh)).toHaveCount(1);
        await expect(screen.affiliationRow(dialog, fresh)).toContainText('Type the institution name in English');
        await expect(screen.affiliationRow(dialog, fresh)).not.toContainText('French');
        await screen.closePanel(dialog);
    });
});
