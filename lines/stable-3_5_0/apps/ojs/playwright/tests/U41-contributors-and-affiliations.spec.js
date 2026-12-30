// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U41-contributors-and-affiliations.spec.js
 *
 * Contributors & affiliations: the OJS suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on OJS (S1–S9 and S12–S14 common to the
 * three apps, S11 {OJS OMP}, S15 {OJS OPS}; scenario 10 is OMP's), and one
 * `test.fixme`.
 * Spec: lines/stable-3_5_0/docs/specs/U41-contributors-and-affiliations.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A1, A2, A3, A5, A6, A7, A8, A9, A10,
 * A11, A16, A19, A24, A27, A28, A32, A37, A38, A39, A40, A41, A42, A43, A44,
 * A45, A46, A47, A48, A49; OMP1, OMP2, OPS1 and OPS3 are the other apps'.
 *
 * The `test.fixme` stands beside S5 for a fault of this version's own with
 * no register entry (Rule 13): removing a role takes the contributors who
 * hold it away with it. It names the ci-triage row it waits on.
 *
 * Seeding: scenario endpoints only; a contributor past the submitter's own
 * is added on the form, no seed key existing for one on 3.5.
 * publicknowledge and the seeded roster are read-only for settings: S4, S5,
 * S8, S11 and S13–S15 run on scratch journals with throwaway accounts, and
 * so do S9's legs from the Guest Editor on. The seeded submitter has no
 * Country, so the first "Edit" of theirs picks one. A contributor's role is
 * picked by its name and their institutions are never read in an order.
 *
 * Mailbox silences (S1, S3) are read in the shared Mailpit at a throwaway
 * submitter's address, bounded by a mail the test itself sends the same way,
 * the manager's "Notify" on a spare account's own submission (A8, M4). The
 * Activity Log is compared as counted lines before and after
 * (`linesGained`), S1's and S3's "Set Primary Contact" being the write that
 * logs. Every absence is read settled and paired with a positive control
 * taken the same way (M6). S12's program edits are sent in the Journal
 * Manager's signed-in session (requestInSession, fn s12). The browser's
 * registry search is answered by stubRegistryRecords wherever a test types
 * an institution, so the public registry is never asked. S5, S13 and the
 * fixme run again on a fresh journal when the role they open is the first
 * row of the Roles list, which has no "Settings" arrow
 * (`replayWhenFirstRow`). Everything runs in the parallel `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    ContributorsPanel,
    registryRecord,
    requestInSession,
    stubRegistryRecords,
} = require('../pages/ContributorPages.js');
const {PublicationScreen, waitForContextSettingsSave} = require('../pages/PublicationMetadataPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {FRENCH_LABELS, StartSubmissionPage, SubmissionWizardPage} = require('../pages/SubmissionWizardPage.js');
const {ACCESS_DENIED, WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow, linesGained} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');
const {ReviewerAssignmentsPage, ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {RolesTab, replayWhenFirstRow} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {waitForJQueryIdle} = require('../../../../shared/playwright/support/legacy.js');
const {closeMenu} = require('../../../../shared/playwright/support/menus.js');

const JOURNAL = 'publicknowledge';
const MANAGER = 'manager.maya';
const MANAGER_NAME = 'Maya Manager';
/** The seeded journal's current issue, as the issue window lists it. */
const CURRENT_ISSUE = 'Vol. 1 No. 2 (2014)';
/** The "Notify" window's message, and the subject its email carries on the seeded journal. */
const NOTIFY_TEMPLATE = 'Discussion (Submission)';
const NOTIFY_SUBJECT = 'A message regarding Journal of Public Knowledge';
/** The line "Set Primary Contact" logs, as `linesGained` gives it. */
const METADATA_LINE = {user: MANAGER_NAME, event: 'Submission metadata updated'};
const REQUIRED = 'This field is required.';
const PRIMARY_NAME_REQUIRED = 'Please provide affiliation name in the submission primary locale.';
const SHOW_TITLE = 'Show role title in contributor list';

/** Two registry records: the install's own copy holds the second alone (fn s4). */
const SIMON_FRASER = {ror: 'https://ror.org/0213rcc28', name: 'Simon Fraser University', country: 'Canada'};
const MONTREAL = {
    ror: 'https://ror.org/0161xgx34',
    name: 'Université de Montréal',
    lang: 'fr',
    labels: {en: 'University of Montreal'},
    country: 'Canada',
};

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u41${scenario}w${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** The throwaway accounts of a scratch journal: username suffix, name, roles. */
const PEOPLE = {
    manager: ['mg', 'Mona', 'Manager', ['manager']],
    author: ['au', 'Ada', 'Author', ['author']],
    spare: ['x', 'Xena', 'Spare', ['author']],
    reviewer: ['rv', 'Rita', 'Reviewer', ['externalReviewer']],
    sectionEditor: ['se', 'Sela', 'Section', ['sectionEditor']],
    guestEditor: ['ge', 'Gus', 'Guest', ['guestEditor']],
    copyeditor: ['ce', 'Cora', 'Copyeditor', ['copyeditor']],
    managerCopyeditor: ['mc', 'Mila', 'Bothroles', ['manager', 'copyeditor']],
    managerAuthor: ['ma', 'Milo', 'Ownwork', ['manager', 'author']],
};

/**
 * Seed a scratch journal with a throwaway manager and author, and the
 * further people named by their `PEOPLE` key; returns the usernames by key.
 * `overrides` changes an account's fields, `spec` adds keys to the request.
 *
 * @param {any} ojsApi
 * @param {string} tag
 * @param {{people?: string[], overrides?: Record<string, object>, spec?: object}} [options]
 * @returns {Promise<Record<string, string>>}
 */
async function seedJournal(ojsApi, tag, {people = [], overrides = {}, spec = {}} = {}) {
    const usernames = {};
    const users = ['manager', 'author', ...people].map((key) => {
        const [suffix, givenName, familyName, roles] = PEOPLE[key];
        const username = `${tag}${suffix}`;
        usernames[key] = username;
        return {username, givenName, familyName, email: mailOf(username), roles, ...(overrides[key] || {})};
    });
    await ojsApi.createContext({tag, users, ...spec});
    return usernames;
}

/**
 * Open a submission's "Contributors" page by address: the workflow frame
 * and the list. `author` opens the author's view.
 */
async function openContributors(page, contextPath, submissionId, {author = false} = {}) {
    const frame = new PublishScreen(page, contextPath);
    await (author ? frame.gotoAuthor(submissionId) : frame.gotoEditorial(submissionId));
    await frame.selectPage('Contributors');
    const panel = new ContributorsPanel(page);
    await expect(panel.panel()).toBeVisible({timeout: 30_000});
    return {frame, panel};
}

/** The lines of a submission's Activity Log, read in its open workflow; "Contributors" is opened again after. */
async function readHistory(page, contextPath, submissionId) {
    const frame = new WorkflowPage(page, contextPath);
    await frame.gotoEditorial(submissionId);
    const log = new ActivityLogWindow(page, frame);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    // A closed legacy window can leave a hidden shell over the workflow
    // (patterns.md locator pitfall 4), so the page is landed on again.
    await openContributors(page, contextPath, submissionId);
    return lines;
}

/**
 * The mailbox silence, bounded: the manager's "Notify" to the spare on the
 * spare's own submission is the one mail the test sends the same way, then
 * the throwaway submitter's address must hold nothing.
 */
async function expectNoMailToSubmitter(page, pkpMail, {tag, controlSubmissionId, author, spare}) {
    const participants = new ParticipantsPanel(page, JOURNAL);
    await participants.goto(controlSubmissionId, {menuKey: 'workflow_1'});
    const notify = await participants.openNotify('Xena Spare');
    await notify.chooseTemplate(NOTIFY_TEMPLATE);
    await notify.typeMessage(`Control ${tag}`);
    await notify.send();
    await pkpMail.expectNone({
        to: mailOf(author),
        afterControl: {to: mailOf(spare), subject: NOTIFY_SUBJECT, contains: `Control ${tag}`},
    });
}

/** Press a row's "Delete": the "Delete Contributor" dialog, asking about `name`. */
async function pressDelete(panel, name) {
    await panel.row(name).getByRole('button', {name: 'Delete', exact: true}).click();
    const question = panel.deleteDialog();
    await expect(question).toBeVisible({timeout: 30_000});
    await expect(question).toContainText(
        `Are you sure you want to remove ${name} as a contributor? This action can not be undone.`
    );
    return question;
}

/** A row's "Edit" and "Delete", present (1) or absent (0). */
async function expectRowButtons(panel, name, count) {
    for (const label of ['Edit', 'Delete']) {
        await expect(panel.row(name).getByRole('button', {name: label, exact: true})).toHaveCount(count);
    }
}

/**
 * The editable list: "Order", "Preview" and "Add Contributor" above the
 * rows; the first name's row with "Primary Contact", the others' with "Set
 * Primary Contact"; "Edit" and "Delete" on each (Rules 2, 3).
 */
async function expectEditableList(panel, [primary, ...others]) {
    await expect(panel.row(primary)).toBeVisible({timeout: 30_000});
    for (const button of [panel.orderButton(), panel.previewButton(), panel.addButton()]) {
        await expect(button).toBeVisible();
    }
    await expect(panel.badge(primary, 'Primary Contact')).toBeVisible();
    for (const name of others) {
        await expect(panel.setPrimaryContactButton(name)).toBeVisible();
    }
    for (const name of [primary, ...others]) {
        await expectRowButtons(panel, name, 1);
    }
}

/**
 * The read-only list: names, "Author" badges and "Preview" alone (Rule 9;
 * the caller's editable list of the same submission is the control).
 */
async function expectReadOnlyList(panel, names) {
    await expect(panel.rows()).toHaveCount(names.length, {timeout: 30_000});
    for (const name of names) {
        await expect(panel.row(name)).toBeVisible();
        await expect(panel.badge(name, 'Author')).toBeVisible();
        await expect(panel.setPrimaryContactButton(name)).toHaveCount(0);
        await expectRowButtons(panel, name, 0);
    }
    await expect(panel.previewButton()).toBeVisible();
    await expect(panel.orderButton()).toHaveCount(0);
    await expect(panel.addButton()).toHaveCount(0);
    await expect(panel.primaryContactBadges()).toHaveCount(0);
}

/** Read "Preview" and close it: each named format reads exactly the text given. */
async function expectPreview(panel, formats) {
    const preview = await panel.openPreview();
    for (const [format, text] of Object.entries(formats)) {
        await expect(panel.previewValue(preview, format)).toHaveText(text, {timeout: 30_000});
    }
    await panel.closePanel(preview);
}

/** A signed-out page in a browser context of its own; `close` ends it. */
async function signedOut(browser) {
    const context = await browser.newContext({storageState: {cookies: [], origins: []}});
    return {reader: await context.newPage(), close: () => context.close()};
}

/** An article's landing page: its credits, one per contributor. */
async function openCredits(reader, contextPath, submissionId) {
    await reader.goto(`/index.php/${contextPath}/article/view/${submissionId}`);
    const credits = reader.locator('.item.authors ul.authors > li');
    await expect(credits.first()).toBeVisible({timeout: 30_000});
    return credits;
}

/** The author line of an article in an issue's table of contents. */
function authorLine(reader, title) {
    return reader.locator('.obj_article_summary').filter({hasText: title}).locator('.meta .authors');
}

test.describe('contributors and affiliations', () => {
    test('S1: maintain the contributor list', {tag: '@smoke'}, async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s1', testInfo);
        const controlTag = makeTag('s1c', testInfo);
        // The throwaway submitter (the mailbox the silence is read in) and
        // the spare (the control mail's recipient) live on a scratch
        // context and each submit to the seeded journal (footnote s1).
        const {author, spare} = await seedJournal(ojsApi, tag, {people: ['spare']});
        const [{submissionId}, control] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: JOURNAL,
                submitter: author,
                title: `Submission ${tag}`,
                participants: [{username: 'sectioneditor.ana', role: 'sectionEditor'}],
            }),
            ojsApi.createSubmission({
                tag: controlTag,
                context: JOURNAL,
                submitter: spare,
                title: `Submission ${controlTag}`,
            }),
        ]);

        const page = await (await asUser(MANAGER)).newPage();
        const asked = recordBrowserDialogs(page);
        await stubRegistryRecords(page);
        const historyBefore = await readHistory(page, JOURNAL, submissionId);

        // "Contributors": second in the Publication area, right after
        // "Title & Abstract"; the page is headed "Contributors" (its opener
        // waits for the heading) with the three buttons above the rows; the
        // submitting author's row (Rules 2, 3, 10).
        let {frame, panel} = await openContributors(page, JOURNAL, submissionId);
        expect((await frame.publicationPages()).slice(0, 2)).toEqual(['Title & Abstract', 'Contributors']);
        await expectEditableList(panel, ['Ada Author']);
        await expect(panel.badge('Ada Author', 'Author')).toBeVisible();

        // An empty save: the browser's own refusal under the three required
        // fields, the foot's count with "Jump to next error", "Save"
        // disabled (Fields).
        let dialog = await panel.openAdd();
        await panel.saveRefused(dialog, panel.errorSummary(dialog, 3));
        const errorUnder = (name) => panel.fieldError(panel.fieldByName(dialog, name));
        for (const name of ['givenName-en', 'email', 'country']) {
            await expect(errorUnder(name)).toContainText(REQUIRED);
        }
        await expect(panel.saveButton(dialog)).toBeDisabled();
        // The foot's list for a screen reader, not drawn on screen ("Jump to
        // next error" beside it is: the control). The Email field has two
        // labels (A19), so its entry is read by either.
        await expect(panel.screenReaderErrors(dialog)).toHaveCount(3);
        for (const entry of [
            `Go to Given Name: ${REQUIRED}`,
            /^Go to Email( address)?: This field is required\.$/,
            `Go to Country: ${REQUIRED}`,
        ]) {
            await expect(panel.screenReaderError(dialog, entry)).toHaveCount(1);
            expect(await panel.drawnOnScreen(panel.screenReaderError(dialog, entry))).toBe(false);
        }
        expect(await panel.drawnOnScreen(panel.jumpToNextError(dialog))).toBe(true);
        // "Alan" typed: only Given Name's message goes.
        await panel.fillPerson(dialog, {given: 'Alan'});
        await expect(errorUnder('givenName-en')).toHaveCount(0);
        await expect(errorUnder('email')).toContainText(REQUIRED);
        await expect(errorUnder('country')).toContainText(REQUIRED);
        await expect(panel.saveButton(dialog)).toBeDisabled();

        // What the server refuses: a Given Name of spaces, a bad Email, a
        // Homepage URL without "http://" (Fields).
        await panel.fillPerson(dialog, {given: '   ', email: 'not-an-address', country: 'Canada'});
        await panel.fillUrl(dialog, 'www.example.org');
        await panel.pickRole(dialog, 'Author');
        const refused = page.waitForResponse(
            (r) => r.url().includes('/contributors') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await panel.saveRefused(dialog, errorUnder('url'));
        expect((await refused).status()).toBe(400);
        await expect(errorUnder('url')).toContainText('This is not a valid URL.');
        await expect(errorUnder('givenName-en')).toContainText(REQUIRED);
        await expect(errorUnder('email')).toContainText(/\S/);
        await expect(panel.errorSummary(dialog, 3)).toBeVisible();
        await expect(
            panel.notices().filter({
                hasText:
                    'The form was not saved because 3 error(s) were encountered. Please correct these errors and try again.',
            })
        ).toBeVisible();

        // The person (Rule 4; Fields "Homepage URL").
        await panel.fillPerson(dialog, {given: 'Alan', email: 'alan@example.test'});
        await panel.fillUrl(dialog, 'http://www.example.org');
        await panel.saveContributor(dialog);
        await expect(panel.row('Alan')).toBeVisible({timeout: 30_000});
        await expect(panel.badge('Alan', 'Author')).toBeVisible();

        // Two more people, at the end of the list (Rules 3, 4, 6).
        for (const [given, family, email] of [
            ['Casey', 'Probe', 'casey@example.test'],
            ['Robin', 'Vale', 'robin@example.test'],
        ]) {
            await panel.addContributor({given, family, email, country: 'Canada', role: 'Author'});
            await expect(panel.rows().last()).toContainText(`${given} ${family}`);
            await expect(panel.badge(`${given} ${family}`, 'Author')).toBeVisible();
        }

        // Edit (Rule 4).
        dialog = await panel.openEdit('Alan');
        await expect(panel.control(dialog, 'url')).toHaveValue('http://www.example.org');
        await panel.fillPerson(dialog, {family: 'Mwandenga'});
        await panel.saveContributor(dialog);
        await expect(panel.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});

        // "Close" and the Escape key: the panel shuts at once, with no
        // question, in a window or by the browser, and no notice (the
        // refused save above raised one there: the control); a reload shows
        // nothing saved (Rule 4). The page is opened afresh first, so that
        // no earlier notice is on it.
        const openEditOf = async (family) => {
            const open = await panel.openEdit('Alan Mwandenga');
            await expect(panel.familyNameInput(open)).toHaveValue('Mwandenga');
            if (family) {
                await panel.fillPerson(open, {family});
            }
            return open;
        };
        const nothingAsked = async () => {
            await expect(page.getByRole('dialog').filter({hasText: /Are you sure|unsaved|discard/i})).toHaveCount(0);
            expect(asked.messages).toEqual([]);
        };
        const expectUnchanged = async () => {
            ({frame, panel} = await openContributors(page, JOURNAL, submissionId));
            await expect(panel.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});
            await expect(panel.rows()).toHaveCount(4);
        };
        await expectUnchanged();
        dialog = await openEditOf('Closed');
        await panel.closePanel(dialog);
        await nothingAsked();
        await expect(panel.notices()).toHaveCount(0);
        dialog = await openEditOf('Escaped');
        await panel.closePanelByEscape(dialog, panel.familyNameInput(dialog));
        await nothingAsked();
        await expect(panel.notices()).toHaveCount(0);
        await expectUnchanged();

        // Escape inside two boxes: in "Bio Statement" it leaves the panel
        // open, and in the institution search box the first press empties the
        // box, the second shuts the panel (Rule 4).
        dialog = await openEditOf();
        const bio = page.frameLocator('#contributor-biography-control-en_ifr').locator('body');
        await bio.click();
        await bio.press('Escape');
        const search = panel.affiliationSearchBox(dialog);
        await search.click();
        await search.pressSequentially('Probe', {delay: 15});
        await expect(panel.suggestions(dialog).first()).toBeVisible();
        await search.press('Escape');
        await expect(search).toHaveValue('');
        await expect(search).toBeEnabled();
        await expect(dialog).toBeVisible();
        await panel.closePanelByEscape(dialog, search);

        // A click beside the panel, a reload and "Back": none asks, none
        // saves (Rule 4). "Back" leaves the workflow for the dashboard page
        // opened before it.
        dialog = await openEditOf('Beside');
        await panel.closePanelByClickBeside(dialog);
        await nothingAsked();
        dialog = await openEditOf('Reloaded');
        await page.reload();
        await expect(panel.panel()).toBeVisible({timeout: 30_000});
        await expect(panel.editDialog()).toHaveCount(0);
        await nothingAsked();
        await page.goto(`/index.php/${JOURNAL}/dashboard/editorial?currentViewId=active&searchPhrase=${submissionId}`);
        await expect(page.getByRole('table').first()).toBeVisible({timeout: 30_000});
        await page.goto(frame.editorialUrl(submissionId, 'publication_contributors'));
        await expect(panel.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});
        await openEditOf('Gone');
        await page.goBack();
        await expect(panel.editDialog()).toHaveCount(0, {timeout: 30_000});
        await expect(panel.panel()).toHaveCount(0);
        await nothingAsked();
        await expectUnchanged();

        // Delete: "Cancel" keeps the row, "Delete Contributor" removes it
        // (Rule 5).
        const question = await pressDelete(panel, 'Casey Probe');
        await expect(question).toHaveAccessibleName('Delete Contributor');
        await question.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(question).toHaveCount(0, {timeout: 30_000});
        await expect(panel.row('Casey Probe')).toBeVisible();
        await panel.deleteContributor('Casey Probe');
        await expect(panel.rows()).toHaveCount(3);

        // The Section Editor removes the contributor the manager is editing
        // (Rule 5).
        dialog = await panel.openEdit('Robin Vale');
        await panel.fillPerson(dialog, {family: 'Renamed'});
        const editorPage = await (await asUser('sectioneditor.ana')).newPage();
        const {panel: editorPanel} = await openContributors(editorPage, JOURNAL, submissionId);
        await editorPanel.deleteContributor('Robin Vale');

        // "Save" on the removed contributor: the notice, the panel still open
        // with what was typed; "Close" leaves the stale row (none of whose
        // buttons is pressed, A45), a reload drops it (Rule 4).
        const notFound = page.waitForResponse(
            (r) => r.url().includes('/contributors/') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await panel.saveRefused(dialog, panel.notices().filter({hasText: 'The requested resource was not found.'}));
        expect((await notFound).status()).toBe(404);
        await expect(panel.familyNameInput(dialog)).toHaveValue('Renamed');
        await panel.closePanel(dialog);
        await expect(panel.row('Robin Vale')).toBeVisible();
        ({frame, panel} = await openContributors(page, JOURNAL, submissionId));
        await expect(panel.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});
        await expect(panel.row('Robin Vale')).toHaveCount(0);
        await expect(panel.rows()).toHaveCount(2);

        // Nothing else happens, and the Control: no line in the log from all
        // of the above, one from "Set Primary Contact" (Side effects).
        const historyAfter = await readHistory(page, JOURNAL, submissionId);
        expect(linesGained(historyBefore, historyAfter)).toEqual({gained: [], lost: []});
        await panel.setPrimaryContact('Alan Mwandenga');
        await expect(panel.badge('Alan Mwandenga', 'Primary Contact')).toBeVisible({timeout: 30_000});
        const historyControl = await readHistory(page, JOURNAL, submissionId);
        expect(linesGained(historyAfter, historyControl)).toEqual({gained: [METADATA_LINE], lost: []});

        // … and no email to the submitter, read after the control mail (A8).
        await expectNoMailToSubmitter(page, pkpMail, {tag, controlSubmissionId: control.submissionId, author, spare});
    });

    test('S2: reorder and preview the display formats', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s2', testInfo);
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: JOURNAL,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
            published: true,
        });

        const page = await (await asUser(MANAGER)).newPage();
        await stubRegistryRecords(page);
        let {frame, panel} = await openContributors(page, JOURNAL, submissionId);
        await panel.addContributor({
            given: 'Zoe',
            family: 'Zephyr',
            email: `${tag}z@mail.test`,
            country: 'Canada',
            role: 'Author',
        });
        const expectOrder = async (first, second) => {
            await expect(panel.rows()).toHaveCount(2, {timeout: 30_000});
            await expect(panel.rows().first()).toContainText(first);
            await expect(panel.rows().nth(1)).toContainText(second);
        };

        // Preview and Control, with no "Save Order" pressed yet on the
        // submission: the submitting author first, the added contributor
        // second, on every reload (Rules 6, 7).
        for (let load = 0; load < 2; load++) {
            ({frame, panel} = await openContributors(page, JOURNAL, submissionId));
            await expectOrder('Alex Author', 'Zoe Zephyr');
            await expectPreview(panel, {Abbreviated: 'Author et al.', Full: 'Alex Author, Zoe Zephyr (Author)'});
        }

        /**
         * Ordering mode on, with each row's two arrows by their names. The
         * list can be drawn again on a late answer and leave the mode, so
         * the reads repeat until they hold together (ContributorPages
         * makeFirst).
         */
        const expectArrows = async (names) => {
            await expect(async () => {
                if (!(await panel.saveOrderButton().isVisible())) {
                    await panel.orderButton().click({timeout: 2_000});
                }
                for (const name of names) {
                    for (const direction of ['Increase', 'Decrease']) {
                        await expect(
                            panel.row(name).getByRole('button', {name: `${direction} position of ${name}`, exact: true})
                        ).toBeVisible({timeout: 2_000});
                    }
                    for (const label of ['Edit', 'Delete', 'Set Primary Contact']) {
                        await expect(
                            panel.row(name).getByRole('button', {name: label, exact: true})
                        ).toHaveCount(0, {timeout: 2_000});
                    }
                }
                await expect(panel.primaryContactBadges()).toHaveCount(0, {timeout: 2_000});
            }).toPass({intervals: [1_000, 2_000], timeout: 60_000});
        };

        // Save Order: arrows in place of the row buttons and the badge (both
        // there before: the control); the second contributor moved up and
        // saved holds over a reload (Rule 6).
        await expectEditableList(panel, ['Alex Author', 'Zoe Zephyr']);
        await expectArrows(['Alex Author', 'Zoe Zephyr']);
        await panel.makeFirst('Zoe Zephyr');
        ({frame, panel} = await openContributors(page, JOURNAL, submissionId));
        await expectOrder('Zoe Zephyr', 'Alex Author');
        await expectPreview(panel, {Abbreviated: 'Zephyr et al.'});

        // Cancel: a row moved, then the saved order back (Rule 6). The move
        // is repeated until the list shows it, an arrow pressed while the
        // rows are drawn again being lost.
        await expect(async () => {
            if (!(await panel.saveOrderButton().isVisible())) {
                await panel.orderButton().click({timeout: 2_000});
            }
            await panel
                .row('Alex Author')
                .getByRole('button', {name: 'Increase position of Alex Author'})
                .click({timeout: 2_000});
            await expect(panel.rows().first()).toContainText('Alex Author', {timeout: 2_000});
        }).toPass({intervals: [1_000, 2_000], timeout: 60_000});
        await panel.cancelOrderButton().click();
        await expect(panel.orderButton()).toBeVisible({timeout: 30_000});
        await expectOrder('Zoe Zephyr', 'Alex Author');

        // A Preferred Public Name: in the row, in "Full" and "Publication
        // Lists", in the arrows' names and in the "Delete" question, while
        // "Abbreviated" keeps the family name (Fields; Rules 3, 5, 6, 7).
        const preferred = 'Dr. Ilse Moravec';
        let dialog = await panel.openEdit('Zoe Zephyr');
        await panel.fillPerson(dialog, {preferred});
        await panel.saveContributor(dialog);
        await expectOrder(preferred, 'Alex Author');
        await expect(panel.row('Zephyr')).toHaveCount(0);
        await expectPreview(panel, {
            Full: `${preferred}, Alex Author (Author)`,
            'Publication Lists': `${preferred}, Alex Author (Author)`,
            Abbreviated: 'Zephyr et al.',
        });
        await expectArrows([preferred, 'Alex Author']);
        await panel.cancelOrderButton().click();
        await expect(panel.orderButton()).toBeVisible({timeout: 30_000});
        await expectOrder(preferred, 'Alex Author');
        const question = await pressDelete(panel, preferred);
        await question.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(question).toHaveCount(0, {timeout: 30_000});
        await expectOrder(preferred, 'Alex Author');

        // Its "Edit" still holds the two names; the box emptied, the row
        // reads them again.
        dialog = await panel.openEdit(preferred);
        await expect(panel.control(dialog, 'givenName-en')).toHaveValue('Zoe');
        await expect(panel.familyNameInput(dialog)).toHaveValue('Zephyr');
        await panel.fillPerson(dialog, {preferred: ''});
        await panel.saveContributor(dialog);
        await expectOrder('Zoe Zephyr', 'Alex Author');
        await expect(panel.row(preferred)).toHaveCount(0);

        // A new version copies the list: the rows in the saved order, their
        // badges, the primary contact and the institution (Rule 1; Fields).
        dialog = await panel.openEdit('Zoe Zephyr');
        await panel.addTypedInstitution(dialog, 'Probe Institute');
        await panel.leaveInstitutionBox(dialog);
        await panel.saveContributor(dialog);
        await expect(frame.publishingControl('Unpublish')).toBeVisible();
        await frame.createNewVersion();
        await frame.selectPage('Contributors');
        await frame.expectVersion(2);
        await expectOrder('Zoe Zephyr', 'Alex Author');
        for (const name of ['Zoe Zephyr', 'Alex Author']) {
            await expect(panel.badge(name, 'Author')).toBeVisible();
        }
        await expect(panel.badge('Alex Author', 'Primary Contact')).toBeVisible();
        await expect(panel.primaryContactBadges()).toHaveCount(1);
        dialog = await panel.openEdit('Zoe Zephyr');
        await expect(panel.affiliationRow(dialog, 'Probe Institute')).toBeVisible({timeout: 30_000});
        await expect(panel.affiliationEntries(dialog)).toHaveCount(1);

        // The last institution removed stays removed (Fields; Rule 4a).
        await panel.openAffiliationAction(dialog, 'Probe Institute', 'Remove institution');
        await panel.affiliationDeleteDialog().getByRole('button', {name: 'Yes', exact: true}).click();
        await expect(panel.affiliationEntries(dialog)).toHaveCount(0, {timeout: 30_000});
        await panel.leaveInstitutionBox(dialog);
        await panel.saveContributor(dialog);
        ({frame, panel} = await openContributors(page, JOURNAL, submissionId));
        await frame.expectVersion(2);
        dialog = await panel.openEdit('Zoe Zephyr');
        await expect(panel.control(dialog, 'givenName-en')).toHaveValue('Zoe');
        await expect(panel.affiliationSearchBox(dialog)).toBeVisible();
        await expect(panel.affiliationEntries(dialog)).toHaveCount(0);
        await panel.closePanel(dialog);
    });

    test('S3: move the primary contact', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s3', testInfo);
        const controlTag = makeTag('s3c', testInfo);
        const {author, spare} = await seedJournal(ojsApi, tag, {people: ['spare']});
        const [{submissionId}, control] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: JOURNAL,
                submitter: author,
                title: `Submission ${tag}`,
                decisions: ['skipExternalReview', 'sendToProduction'],
            }),
            ojsApi.createSubmission({
                tag: controlTag,
                context: JOURNAL,
                submitter: spare,
                title: `Submission ${controlTag}`,
            }),
        ]);

        const page = await (await asUser(MANAGER)).newPage();
        let {frame, panel} = await openContributors(page, JOURNAL, submissionId);
        await panel.addContributor({
            given: 'Noa',
            family: 'Petrova',
            email: `${tag}n@mail.test`,
            country: 'Canada',
            role: 'Author',
        });
        const historyBefore = await readHistory(page, JOURNAL, submissionId);

        // "Set Primary Contact": the badge moves at once, with no
        // confirmation (Rule 10).
        await expect(panel.badge('Ada Author', 'Primary Contact')).toBeVisible({timeout: 30_000});
        await expect(panel.setPrimaryContactButton('Ada Author')).toHaveCount(0);
        await panel.setPrimaryContact('Noa Petrova');
        await expect(panel.badge('Noa Petrova', 'Primary Contact')).toBeVisible({timeout: 30_000});
        await expect(panel.setPrimaryContactButton('Noa Petrova')).toHaveCount(0);
        await expect(panel.badge('Ada Author', 'Primary Contact')).toHaveCount(0);
        await expect(panel.setPrimaryContactButton('Ada Author')).toBeVisible();
        await expect(page.getByRole('dialog').filter({hasText: 'Are you sure'})).toHaveCount(0);

        // The log: one new line (Side effects). The mailbox is read at the
        // end, after the control mail.
        const historyMoved = await readHistory(page, JOURNAL, submissionId);
        expect(linesGained(historyBefore, historyMoved)).toEqual({gained: [METADATA_LINE], lost: []});

        // Deleting the primary contact: the ordinary question, no word of
        // the contact in it or after it, and the remaining row still offers
        // "Set Primary Contact" (Rules 5, 10; A2).
        const question = await pressDelete(panel, 'Noa Petrova');
        await expect(question).not.toContainText(/primary contact/i);
        await question.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(question).toHaveCount(0, {timeout: 30_000});
        await panel.deleteContributor('Noa Petrova');
        await expect(panel.setPrimaryContactButton('Ada Author')).toBeVisible({timeout: 30_000});
        await expect(panel.primaryContactBadges()).toHaveCount(0);
        await expect(page.getByRole('dialog').filter({hasText: /Are you sure|Warning/})).toHaveCount(0);
        await expect(page.locator('.app__notifications')).toBeAttached();
        await expect(panel.notices()).toHaveCount(0);
        // Control, first half: the delete wrote nothing.
        const historyDeleted = await readHistory(page, JOURNAL, submissionId);
        expect(linesGained(historyMoved, historyDeleted)).toEqual({gained: [], lost: []});

        // The publish window: the issue picked, all requirements met, the
        // missing contact not mentioned; "Close" publishes nothing.
        await frame.expectPublicationStatus('Unscheduled');
        await frame.pressPublishAndPickIssue(CURRENT_ISSUE);
        await expect(frame.publishWindow()).toHaveAccessibleName('Schedule For Publication');
        await expect(frame.confirmationBody()).toContainText('All publication requirements have been met.');
        await expect(frame.publishWindow()).not.toContainText(/contact|contributor/i);
        await frame.closePublishWindow();
        ({frame, panel} = await openContributors(page, JOURNAL, submissionId));
        await frame.expectPublicationStatus('Unscheduled');
        await expect(frame.publishingControl('Schedule For Publication')).toBeVisible();

        // The last contributor: "No items found." under the unchanged
        // buttons, Preview's formats empty (Rule 5).
        const historyWindow = await readHistory(page, JOURNAL, submissionId);
        await panel.deleteContributor('Ada Author');
        await expect(panel.noItemsMessage()).toBeVisible({timeout: 30_000});
        await expect(panel.rows()).toHaveCount(0);
        for (const button of [panel.orderButton(), panel.previewButton(), panel.addButton()]) {
            await expect(button).toBeVisible();
        }
        await expectPreview(panel, {Abbreviated: '', 'Publication Lists': '', Full: ''});
        // Control, second half: this delete wrote nothing either.
        const historyEmptied = await readHistory(page, JOURNAL, submissionId);
        expect(linesGained(historyWindow, historyEmptied)).toEqual({gained: [], lost: []});

        // … and no email to the submitter (A8).
        await expectNoMailToSubmitter(page, pkpMail, {tag, controlSubmissionId: control.submissionId, author, spare});
    });

    test('S4: record affiliations, typed and registry-backed', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s4', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            spec: {
                context: {
                    primaryLocale: 'en',
                    supportedLocales: ['en', 'fr_CA'],
                    supportedSubmissionLocales: ['en', 'fr_CA'],
                },
            },
        });
        await ojsApi.setSite({rors: [registryRecord(MONTREAL)]});
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
        });
        const typed = 'Probe Institute';

        const page = await (await asUser(manager)).newPage();
        const registry = await stubRegistryRecords(page, [SIMON_FRASER, MONTREAL]);
        let {panel} = await openContributors(page, tag, submissionId);
        await panel.addContributor({
            given: 'Paula',
            family: 'Varga',
            email: `${tag}p@mail.test`,
            country: 'Canada',
            role: 'Author',
        });

        // A typed institution: offered from its first letter as a bare
        // label, picked and added, with two actions behind its button
        // (Fields).
        let dialog = await panel.openEdit('Paula Varga');
        const search = () => panel.affiliationSearchBox(dialog);
        await expect(panel.affiliationAddButton(dialog)).toHaveCount(0);
        await search().click();
        await search().press('P');
        await expect(panel.suggestions(dialog)).toHaveText([/^\s*P\s*$/], {timeout: 30_000});
        await expect(panel.suggestions(dialog).locator('a, svg, sub:not(:empty)')).toHaveCount(0);
        await search().pressSequentially(typed.slice(1), {delay: 15});
        await panel.suggestions(dialog).filter({hasText: typed}).first().click();
        await panel.affiliationAddButton(dialog).click();
        const typedRow = panel.affiliationRow(dialog, typed);
        await expect(typedRow).toBeVisible({timeout: 30_000});
        await expect(await panel.openAffiliationMenu(typedRow)).toHaveText([
            'Edit institution name',
            'Remove institution',
        ]);
        await closeMenu(page);

        // Text left in the box: Tab makes it a picked entry, freed by its
        // "Remove {text}" (Fields; what "Save" would do with it is A8's).
        await search().click();
        await search().pressSequentially('Tabbed Institute', {delay: 15});
        await search().press('Tab');
        await expect(panel.affiliationSelection(dialog, 'Tabbed Institute')).toBeVisible({timeout: 30_000});
        await expect(search()).toBeDisabled();
        await expect(panel.affiliationAddButton(dialog)).toBeVisible();
        await panel.affiliationDeselectButton(dialog, 'Tabbed Institute').click();
        await expect(panel.affiliationSelection(dialog, 'Tabbed Institute')).toHaveCount(0, {timeout: 30_000});
        await expect(search()).toBeEnabled();

        // The per-language names: a box per metadata language, one of the two
        // filled (Fields).
        await panel.openAffiliationAction(dialog, typed, 'Edit institution name');
        const boxes = () => panel.openNameBoxes(dialog);
        await expect(boxes()).toHaveCount(2, {timeout: 30_000});
        await expect(boxes().first()).toHaveValue(typed);
        await expect(boxes().nth(1)).toHaveValue('');
        await expect(typedRow).toContainText('Type the institution name in English');
        await expect(typedRow).toContainText('Type the institution name in French');
        await expect(typedRow).toContainText('1 of 2 languages completed');

        // An empty primary-language name is refused under the field, with one
        // error at the foot (Fields).
        const nameRefusal = () => panel.affiliationsField(dialog).getByText(PRIMARY_NAME_REQUIRED);
        await boxes().first().fill('');
        await panel.leaveInstitutionBox(dialog);
        await panel.saveRefused(dialog, panel.errorSummary(dialog, 1));
        await expect(nameRefusal().first()).toBeVisible();
        await boxes().first().fill(typed);

        // A registry-backed institution: its suggestion, its row linked to
        // the record, "Remove institution" alone (Fields). The server cannot
        // fetch this record (Rule 16), so an "Error" dialog follows "Add":
        // it is closed whenever it shows and never read (A5).
        const errorDialog = page.getByRole('dialog', {name: 'Error', exact: true});
        await page.addLocatorHandler(errorDialog, async (raised) => {
            await raised.getByRole('button', {name: 'OK', exact: true}).click();
        });
        let suggestion = await panel.searchRegistry(dialog, SIMON_FRASER.name, SIMON_FRASER.ror);
        await expect(suggestion).toContainText(SIMON_FRASER.name);
        await expect(suggestion.locator('sub')).toHaveText('Canada');
        await expect(suggestion.locator('svg').first()).toBeVisible();
        await expect(suggestion.locator(`a[href="${SIMON_FRASER.ror}"]`)).toBeVisible();
        await suggestion.click();
        await panel.addPickedRegistryEntry(dialog);
        const registryRow = panel.registryAffiliationRow(dialog, SIMON_FRASER.ror);
        await expect(registryRow).toBeVisible({timeout: 30_000});
        await expect(await panel.openAffiliationMenu(registryRow)).toHaveText(['Remove institution']);
        await closeMenu(page);

        // A registry-backed institution the install's copy holds (Rule 16).
        suggestion = await panel.searchRegistry(dialog, MONTREAL.name, MONTREAL.ror);
        await suggestion.click();
        await panel.addPickedRegistryEntry(dialog);
        await expect(panel.registryAffiliationRow(dialog, MONTREAL.ror)).toContainText(MONTREAL.name, {
            timeout: 30_000,
        });

        // All saved, read as a set (A40); the third now under its English
        // name (Rules 4, 16). Control: the second language's box stayed
        // empty and no save was refused for it.
        await panel.leaveInstitutionBox(dialog);
        await panel.saveContributor(dialog);
        dialog = await panel.openEdit('Paula Varga');
        await expect(panel.affiliationEntries(dialog)).toHaveCount(3, {timeout: 30_000});
        await expect(panel.affiliationRow(dialog, typed)).toContainText('1 of 2 languages completed');
        await expect(panel.registryAffiliationRow(dialog, SIMON_FRASER.ror)).toBeVisible();
        await expect(panel.registryAffiliationRow(dialog, MONTREAL.ror)).toContainText('University of Montreal');

        // A refused "Edit" saves nothing (Fields; Rule 4).
        await panel.openAffiliationAction(dialog, typed, 'Edit institution name');
        await expect(boxes()).toHaveCount(2, {timeout: 30_000});
        await boxes().first().fill('');
        await panel.leaveInstitutionBox(dialog);
        await panel.saveRefused(dialog, nameRefusal().first());
        await panel.closePanel(dialog);
        ({panel} = await openContributors(page, tag, submissionId));
        dialog = await panel.openEdit('Paula Varga');
        await expect(panel.affiliationRow(dialog, typed)).toBeVisible({timeout: 30_000});
        await panel.openAffiliationAction(dialog, typed, 'Edit institution name');
        await expect(boxes().first()).toHaveValue(typed, {timeout: 30_000});
        await expect(boxes().nth(1)).toHaveValue('');
        await panel.closePanel(dialog);

        // Removing one (Fields).
        dialog = await panel.openEdit('Paula Varga');
        await panel.openAffiliationAction(dialog, typed, 'Remove institution');
        const confirm = panel.affiliationDeleteDialog();
        await expect(confirm).toBeVisible({timeout: 30_000});
        await expect(confirm).toContainText('Are you sure?');
        await expect(confirm).toContainText(`The affiliation ${typed} will be deleted.`);
        await confirm.getByRole('button', {name: 'Yes', exact: true}).click();
        await expect(panel.affiliationRow(dialog, typed)).toHaveCount(0, {timeout: 30_000});
        await expect(panel.affiliationEntries(dialog)).toHaveCount(2);

        // A failed registry search, and no connection to the registry: each
        // brings its dialog; "OK" leaves the text picked in the box, which
        // takes no typing until "Remove {text}" (Fields). "Edit" is reopened
        // for each (A11).
        await page.removeLocatorHandler(errorDialog);
        const failures = [
            {
                text: 'Busy Institute',
                fail: () => registry.failWith(429),
                title: 'ROR API Error',
                message:
                    'Too many requests have been sent to the ROR API. Please wait a moment before continuing to search.',
            },
            {
                text: 'Down Institute',
                fail: () => registry.failWith(503),
                title: 'ROR API Error',
                message:
                    'The ROR API service is currently unavailable. Please refresh the page or try again later.',
            },
            {
                text: 'Gone Institute',
                fail: () => registry.failWith(410),
                title: 'ROR API Error',
                message:
                    'The ROR API service in this installation is deprecated. Please contact your system administrator.',
            },
            {
                text: 'Lost Institute',
                fail: () => registry.disconnect(),
                title: 'Error',
                message: 'An unexpected error has occurred. Please reload the page and try again.',
            },
        ];
        for (const [index, {text, fail, title, message}] of failures.entries()) {
            if (index > 0) {
                registry.answerRecords();
                await panel.closePanel(dialog);
                dialog = await panel.openEdit('Paula Varga');
            }
            await expect(search()).toBeEnabled({timeout: 30_000});
            fail();
            await panel.pasteIntoAffiliationSearch(dialog, text);
            const raised = page.getByRole('dialog', {name: title, exact: true});
            await expect(raised).toBeVisible({timeout: 30_000});
            await expect(raised).toContainText(message);
            await raised.getByRole('button', {name: 'OK', exact: true}).click();
            await expect(raised).toHaveCount(0, {timeout: 30_000});
            await expect(panel.affiliationSelection(dialog, text)).toBeVisible({timeout: 30_000});
            await expect(search()).toBeDisabled();
            await panel.affiliationDeselectButton(dialog, text).click();
            await expect(panel.affiliationSelection(dialog, text)).toHaveCount(0, {timeout: 30_000});
            await expect(search()).toBeEnabled();
            await search().fill('Ab');
            await expect(search()).toHaveValue('Ab');
        }
        await panel.closePanel(dialog);
    });

    test('S5: manage the journal\'s contributor roles', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s5', testInfo);
            const {manager, author, sectionEditor} = await seedJournal(ojsApi, tag, {people: ['sectionEditor']});
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}s`,
                participants: [{username: sectionEditor, role: 'sectionEditor'}],
            });

            const page = await (await asUser(manager)).newPage();
            const roles = new RolesTab(page, tag, {stages: []});
            let panel;
            /** The contributor's "Edit", its radios exactly these roles, whatever their order (A43). */
            const openRoleChoice = async (names) => {
                ({panel} = await openContributors(page, tag, submissionId));
                const dialog = await panel.openEdit('Ada Author');
                await expect(panel.roleRadios(dialog)).toHaveCount(names.length, {timeout: 30_000});
                for (const name of names) {
                    await expect(panel.roleRadio(dialog, name)).toBeVisible();
                }
                return dialog;
            };

            // The roles on offer: the two Author-level roles a journal is
            // created with, "Author" chosen (Rule 11; Fields).
            let dialog = await openRoleChoice(['Author', 'Translator']);
            await expect(panel.fieldOf(dialog, page.getByRole('radio', {name: 'Author', exact: true}))).toContainText(
                "Contributor's role"
            );
            await expect(panel.roleRadio(dialog, 'Author')).toBeChecked();
            await panel.closePanel(dialog);
            await roles.goto();
            for (const name of ['Author', 'Translator']) {
                await expect(roles.level(name)).toHaveText('Author');
            }

            // The assigned Section Editor is refused the roles' address
            // (Actors row 4; the Journal Manager's list is the control).
            const rolesAddress = page.url();
            const editorPage = await (await asUser(sectionEditor)).newPage();
            await new WorkflowPage(editorPage, tag).expectAccessDeniedPage(rolesAddress, ACCESS_DENIED.role);
            await expect(editorPage.locator('#roleGridContainer')).toHaveCount(0);

            // "Create New Role": one more choice on the contributor (Rules
            // 11, 12; Fields).
            let roleWindow = await roles.openCreate();
            await roleWindow.chooseLevel('Author');
            await roleWindow.nameBox().fill('Guest author');
            await roleWindow.abbrevBox().fill('GA');
            await expect(roleWindow.optionBox(SHOW_TITLE)).not.toBeChecked();
            await roleWindow.save();
            await expect(roles.row('Guest author')).toBeVisible({timeout: 30_000});
            dialog = await openRoleChoice(['Author', 'Translator', 'Guest author']);

            // The role on the contributor, its title not shown (Rules 3, 7,
            // 11). The seeded contributor has no Country (A16).
            await panel.pickRole(dialog, 'Guest author');
            await panel.fillPerson(dialog, {country: 'Canada'});
            await panel.saveContributor(dialog);
            await expect(panel.badge('Ada Author', 'Guest author')).toBeVisible({timeout: 30_000});
            await expectPreview(panel, {Full: 'Ada Author'});

            // Renamed, with its title shown (Rules 7, 11, 12).
            await roles.goto();
            roleWindow = await roles.openEdit('Guest author');
            await roleWindow.nameBox().fill('Invited author');
            await roleWindow.optionBox(SHOW_TITLE).check();
            await roleWindow.save();
            ({panel} = await openContributors(page, tag, submissionId));
            await expect(panel.badge('Ada Author', 'Invited author')).toBeVisible({timeout: 30_000});
            await expectPreview(panel, {Full: 'Ada Author (Invited author)'});

            // Two roles that cannot be removed: one a user holds, one the
            // journal was created with (Rule 13).
            await roles.goto();
            for (const [name, notice] of [
                ['Author', "Can't remove Author role. Currently 1 user(s) is/are assigned to it."],
                ['Translator', "The role Translator is a default one and can't be removed."],
            ]) {
                const removal = await roles.openRemove(name);
                await removal.ok();
                await expect(roles.notice(notice)).toBeVisible({timeout: 30_000});
                await expect(roles.row(name)).toBeVisible();
            }

            // The contributor moved off the role (Rules 3, 13).
            dialog = await openRoleChoice(['Author', 'Translator', 'Invited author']);
            await panel.pickRole(dialog, 'Author');
            await panel.saveContributor(dialog);
            await expect(panel.badge('Ada Author', 'Author')).toHaveText('Author', {timeout: 30_000});

            // "Remove", and the Control: the role the journal added itself,
            // held by nobody, goes through the same "Remove" and "OK" that
            // refused the two above; the contributor stays (Rules 11, 13).
            await roles.goto();
            const removal = await roles.openRemove('Invited author');
            expect(await removal.text()).toContain(
                'You are about to remove this role from this context. This operation will also delete related settings and all the users assignments to this role. Do you want to continue?'
            );
            await removal.ok();
            await expect(roles.notice('Invited author role removed.')).toBeVisible({timeout: 30_000});
            await expect(roles.row('Invited author')).toHaveCount(0);
            await expect(roles.row('Author')).toBeVisible();
            dialog = await openRoleChoice(['Author', 'Translator']);
            await expect(panel.rows()).toHaveCount(1);
            await expect(panel.badge('Ada Author', 'Author')).toHaveText('Author');
        });
    });

    // The app's fault, stated in Rule 13: "OK" on "Remove" deletes the role's
    // contributors with it. Enabled when the contributor is still listed
    // after it, the removal refused or their role changed.
    test.fixme('S5: a contributor whose role is removed is still listed (Rule 13: the removal deletes them from the submission; ci-triage "Found by the 3.5 build-out of U41")', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s5r', testInfo);
            const {manager, author} = await seedJournal(ojsApi, tag);
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}s`,
            });
            const page = await (await asUser(manager)).newPage();
            const roles = new RolesTab(page, tag, {stages: []});
            await roles.goto();
            const roleWindow = await roles.openCreate();
            await roleWindow.chooseLevel('Author');
            await roleWindow.nameBox().fill('Guest author');
            await roleWindow.abbrevBox().fill('GA');
            await roleWindow.save();
            let {panel} = await openContributors(page, tag, submissionId);
            await panel.addContributor({
                given: 'Noa',
                family: 'Petrova',
                email: `${tag}n@mail.test`,
                country: 'Canada',
                role: 'Guest author',
            });
            await expect(panel.badge('Noa Petrova', 'Guest author')).toBeVisible();

            await roles.goto();
            const removal = await roles.openRemove('Guest author');
            await removal.ok();
            ({panel} = await openContributors(page, tag, submissionId));
            await expect(panel.row('Ada Author')).toBeVisible({timeout: 30_000});
            await expect(panel.row('Noa Petrova')).toBeVisible();
        });
    });

    test('S6: readers see the contributors', {tag: '@smoke'}, async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        await ojsApi.setSite({rors: [registryRecord(MONTREAL)]});
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: JOURNAL,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
            published: true,
            issue: {volume: 1, number: 2, year: 2014},
        });
        const bioText = `Bio statement ${tag}`;

        // The first contributor's typed institution and Bio Statement; a
        // second contributor, a Translator, with the registry's institution.
        const managerPage = await (await asUser(MANAGER)).newPage();
        await stubRegistryRecords(managerPage, [MONTREAL]);
        let {panel} = await openContributors(managerPage, JOURNAL, submissionId);
        let dialog = await panel.openEdit('Alex Author');
        await panel.addTypedInstitution(dialog, 'Probe Institute');
        await new PublicationScreen(managerPage, JOURNAL).setRichText(
            'contributor-biography-control-en',
            `<p>${bioText}</p>`
        );
        await panel.fillPerson(dialog, {country: 'Canada'}); // none seeded (A16)
        await panel.leaveInstitutionBox(dialog);
        await panel.saveContributor(dialog);
        dialog = await panel.openAdd();
        await panel.fillPerson(dialog, {
            given: 'Noa',
            family: 'Secondi',
            email: `${tag}n@mail.test`,
            country: 'Canada',
        });
        await panel.pickRole(dialog, 'Translator');
        const suggestion = await panel.searchRegistry(dialog, MONTREAL.name, MONTREAL.ror);
        await suggestion.click();
        await panel.addPickedRegistryEntry(dialog);
        await expect(panel.registryAffiliationRow(dialog, MONTREAL.ror)).toBeVisible({timeout: 30_000});
        await panel.leaveInstitutionBox(dialog);
        await panel.saveContributor(dialog);

        // Control: the workflow's list marks the submitting author as the
        // primary contact, which no reader page does below (Rules 3, 10).
        ({panel} = await openContributors(managerPage, JOURNAL, submissionId));
        await expect(panel.rows()).toHaveCount(2, {timeout: 30_000});
        await expect(panel.rows().first()).toContainText('Alex Author');
        await expect(panel.badge('Alex Author', 'Primary Contact')).toBeVisible();

        // The landing page, signed out: both in list order, by name,
        // institution and role; the ROR mark by its address (Rules 14, 16;
        // A9).
        const credits = await openCredits(page, JOURNAL, submissionId);
        await expect(credits).toHaveCount(2);
        await expect(credits.locator('.name')).toHaveText(['Alex Author', 'Noa Secondi']);
        await expect(credits.locator('.userGroup')).toHaveText(['Author', 'Translator']);
        await expect(credits.first().locator('.affiliation')).toHaveText('Probe Institute');
        await expect(credits.nth(1).locator('.affiliation')).toContainText('University of Montreal');
        await expect(credits.nth(1).locator(`.affiliation a[href="${MONTREAL.ror}"]`)).toBeVisible();
        await expect(credits.first().locator('a[href*="ror.org"]')).toHaveCount(0);

        // "Author Biography", in the singular (Rule 14).
        const bios = page.locator('.item.author_bios');
        await expect(bios.getByRole('heading', {name: 'Author Biography', exact: true})).toBeVisible();
        await expect(bios.locator('li .label')).toHaveCount(1);
        await expect(bios.locator('li .label')).toHaveText(/^\s*Alex Author,\s+Probe Institute\s*$/);
        await expect(bios).toContainText(bioText);
        await expect(page.getByText('Primary Contact')).toHaveCount(0);

        // A listing: the issue's table of contents, and no contact mark
        // there either (Rules 7, 10, 15).
        await page.goto(`/index.php/${JOURNAL}/issue/current`);
        await expect(authorLine(page, `Submission ${tag}`)).toHaveText(
            'Alex Author (Author); Noa Secondi (Translator)',
            {timeout: 30_000}
        );
        await expect(page.getByText('Primary Contact')).toHaveCount(0);
    });

    test('S7: keep a contributor out of publication lists', async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: JOURNAL,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
            published: true,
        });
        const both = 'Alex Author (Author); Bela Brant (Translator)';

        // Scenario 6's two contributors; the submitting author's Country,
        // which the seed lacks (A16), is filled as scenario 6 fills it.
        const managerPage = await (await asUser(MANAGER)).newPage();
        let {panel} = await openContributors(managerPage, JOURNAL, submissionId);
        let dialog = await panel.openEdit('Alex Author');
        await panel.fillPerson(dialog, {country: 'Canada'});
        await panel.saveContributor(dialog);
        await panel.addContributor({
            given: 'Bela',
            family: 'Brant',
            email: `${tag}b@mail.test`,
            country: 'Canada',
            role: 'Translator',
        });

        // "Save" with nothing changed leaves the first contributor first, in
        // the list and on the landing page (Rule 6).
        dialog = await panel.openEdit('Alex Author');
        await expect(panel.control(dialog, 'givenName-en')).toHaveValue('Alex');
        await panel.saveContributor(dialog);
        ({panel} = await openContributors(managerPage, JOURNAL, submissionId));
        await expect(panel.rows()).toHaveCount(2, {timeout: 30_000});
        await expect(panel.rows().first()).toContainText('Alex Author');
        const expectBothCredited = async () =>
            expect((await openCredits(page, JOURNAL, submissionId)).locator('.name')).toHaveText([
                'Alex Author',
                'Bela Brant',
            ]);
        await expectBothCredited();

        // Control: before any untick the two formats read the same (Rule 7).
        await expectPreview(panel, {'Publication Lists': both, Full: both});

        // The untick: "Publication Lists" omits the second, "Full" keeps them
        // (Rule 8; Fields), and so does the landing page (Rule 14; what the
        // issue's list shows is A3's).
        const setTick = async (name, ticked) => {
            const edit = await panel.openEdit(name);
            await expect(panel.publicationListsBox(edit)).toBeChecked({checked: !ticked});
            await panel.publicationListsBox(edit).setChecked(ticked);
            await panel.saveContributor(edit);
        };
        await setTick('Bela Brant', false);
        await expectPreview(panel, {'Publication Lists': 'Alex Author (Author)', Full: both});
        await expectBothCredited();

        // "Abbreviated" ignores the tick (Rule 8).
        await setTick('Bela Brant', true);
        await setTick('Alex Author', false);
        await expectPreview(panel, {
            'Publication Lists': 'Bela Brant (Translator)',
            Full: both,
            Abbreviated: 'Author et al.',
        });
    });

    test('S8: require competing interests', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
        });
        const statement = 'No competing interests.';
        const statementBox = 'contributor-competingInterests-control-en';

        const page = await (await asUser(manager)).newPage();
        const editors = new PublicationScreen(page, tag);
        let panel;

        /** Tick or untick the setting on the workflow settings' Metadata screen, and save. */
        const setRequirement = async (ticked) => {
            await page.goto(`/index.php/${tag}/management/settings/workflow`);
            await page.locator('#submission-button').click();
            await page.locator('#metadata-button').click();
            const box = page.getByRole('checkbox', {
                name: 'Require submitting Authors to file a Competing Interest (CI) statement with their submission.',
            });
            await expect(box).toBeVisible({timeout: 30_000});
            await expect(box).toBeChecked({checked: !ticked});
            await box.setChecked(ticked);
            const saved = waitForContextSettingsSave(page);
            await page
                .locator('form')
                .filter({has: box})
                .getByRole('button', {name: 'Save', exact: true})
                .click();
            await saved;
        };
        /** The contributor's "Edit" and its "Competing Interests" field, there (1) or not (0). */
        const openEdit = async (count) => {
            ({panel} = await openContributors(page, tag, submissionId));
            const dialog = await panel.openEdit('Ada Author');
            const field = (label) => dialog.locator('.pkpFormField').filter({hasText: label});
            // "Bio Statement", in every form: the control of the absence.
            await expect(field('Bio Statement')).toHaveCount(1, {timeout: 30_000});
            await expect(field('Competing Interests')).toHaveCount(count);
            return {dialog, field: field('Competing Interests')};
        };

        // Control: no such field before the tick (Settings; Fields).
        let {dialog, field} = await openEdit(0);
        await panel.closePanel(dialog);

        // The setting: the field is there, and required.
        await setRequirement(true);
        ({dialog, field} = await openEdit(1));
        await expect(panel.requiredMark(field)).toHaveCount(1);

        // An empty statement: refused on the form (Fields). The seeded
        // contributor has no Country (A16), so one is picked first.
        await panel.fillPerson(dialog, {country: 'Canada'});
        await panel.saveRefused(dialog, panel.errorSummary(dialog, 1));
        await expect(panel.fieldError(field)).toContainText(REQUIRED);

        // A statement: saved (Rule 4; Fields).
        await editors.setRichText(statementBox, `<p>${statement}</p>`);
        await panel.saveContributor(dialog);

        // The setting off, the field gone; on again, the field back with the
        // statement (Settings).
        await setRequirement(false);
        ({dialog} = await openEdit(0));
        await panel.closePanel(dialog);
        await setRequirement(true);
        ({dialog} = await openEdit(1));
        expect(await editors.richTextContent(statementBox)).toContain(statement);
    });

    test('S9: the read-only list', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s9', testInfo);
        const [{submissionId}, draft] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: JOURNAL,
                submitter: 'author.alex',
                title: `Submission ${tag}`,
            }),
            ojsApi.createSubmission({
                tag: `${tag}d`,
                context: JOURNAL,
                submitter: 'author.alex',
                title: `Submission ${tag}d`,
                submitted: false,
            }),
        ]);

        // The Journal Manager adds the second contributor; the manager's
        // list is the Control (Rules 2, 3).
        const managerPage = await (await asUser(MANAGER)).newPage();
        const {panel: managerPanel} = await openContributors(managerPage, JOURNAL, submissionId);
        await managerPanel.addContributor({
            given: 'Noa',
            family: 'Second',
            email: `${tag}n@mail.test`,
            country: 'Canada',
            role: 'Author',
        });
        await expectEditableList(managerPanel, ['Alex Author', 'Noa Second']);

        // The Author's list, and its Preview (Rules 7, 9; Actors row 2).
        const authorPage = await (await asUser('author.alex')).newPage();
        const {panel: authorPanel} = await openContributors(authorPage, JOURNAL, submissionId, {author: true});
        await expectReadOnlyList(authorPanel, ['Alex Author', 'Noa Second']);
        await expectPreview(authorPanel, {
            Abbreviated: 'Author et al.',
            'Publication Lists': 'Alex Author, Noa Second (Author)',
            Full: 'Alex Author, Noa Second (Author)',
        });

        /** On the draft's wizard, from its first step to "Contributors": the editable list. */
        const expectWizardList = async (wizardPage) => {
            const wizard = new SubmissionWizardPage(wizardPage, JOURNAL);
            await wizard.expectLoaded();
            await wizard.expectStep('Details');
            await wizard.continueTo('Upload Files');
            await wizard.continueTo('Contributors');
            const panel = new ContributorsPanel(wizardPage);
            await expect(panel.panel().getByRole('heading', {name: 'List of Contributors'})).toBeVisible();
            await expect(panel.row('Alex Author')).toBeVisible({timeout: 30_000});
            for (const button of [panel.orderButton(), panel.previewButton(), panel.addButton()]) {
                await expect(button).toBeVisible();
            }
            await expectRowButtons(panel, 'Alex Author', 1);
        };
        // The Author's draft in the wizard; the Journal Manager at its
        // address; a Section Editor not assigned to it, refused there
        // (Actors row 3).
        await authorPage.goto(new SubmissionWizardPage(authorPage, JOURNAL).wizardUrl(draft.submissionId));
        await expectWizardList(authorPage);
        const draftAddress = authorPage.url();
        await managerPage.goto(draftAddress);
        await expectWizardList(managerPage);
        const editorPage = await (await asUser('sectioneditor.ana')).newPage();
        await new WorkflowPage(editorPage, JOURNAL).expectAccessDeniedPage(draftAddress, ACCESS_DENIED.role);
        await expect(new ContributorsPanel(editorPage).panel()).toHaveCount(0);

        // A scratch journal at the install defaults: a submission published
        // from Copyediting with a Guest Editor, a Copyeditor and a second
        // Journal Manager assigned as its Copyeditor, and one submitted by a
        // third Journal Manager (footnote s9).
        const scratch = makeTag('s9g', testInfo);
        const people = await seedJournal(ojsApi, scratch, {
            people: ['guestEditor', 'copyeditor', 'managerCopyeditor', 'managerAuthor'],
        });
        const published = await ojsApi.createSubmission({
            tag: `${scratch}p`,
            context: scratch,
            submitter: people.author,
            title: `Submission ${scratch}p`,
            published: true,
            participants: [
                {username: people.guestEditor, role: 'guestEditor'},
                {username: people.copyeditor, role: 'copyeditor'},
                {username: people.managerCopyeditor, role: 'copyeditor'},
            ],
        });
        const ownTag = `${scratch}o`;
        const own = await ojsApi.createSubmission({
            tag: ownTag,
            context: scratch,
            submitter: people.managerAuthor,
            title: `Submission ${ownTag}`,
        });
        const scratchPage = await (await asUser(people.manager)).newPage();
        let {panel: scratchPanel} = await openContributors(scratchPage, scratch, published.submissionId);
        await scratchPanel.addContributor({
            given: 'Robin',
            family: 'Okafor',
            email: `${scratch}r@mail.test`,
            country: 'Canada',
            role: 'Author',
        });
        await expectEditableList(scratchPanel, ['Ada Author', 'Robin Okafor']);

        // The Guest Editor, the Copyeditor and the Journal Manager who is
        // its Copyeditor: "Preview" alone (Rule 9; Actors row 2).
        for (const viewer of [people.guestEditor, people.copyeditor, people.managerCopyeditor]) {
            const viewerPage = await (await asUser(viewer)).newPage();
            await new WorkflowPage(viewerPage, scratch).dismissErrorDialogsAsTheyCome();
            const {panel} = await openContributors(viewerPage, scratch, published.submissionId);
            await expectReadOnlyList(panel, ['Ada Author', 'Robin Okafor']);
        }

        // The Journal Manager who is only its Author, from My Submissions:
        // the Author's list (Actors row 2); the first manager's list of the
        // same submission is the control.
        const ownPage = await (await asUser(people.managerAuthor)).newPage();
        const mine = new MySubmissionsPage(ownPage, scratch);
        await mine.goto();
        const ownFrame = new WorkflowPage(ownPage, scratch);
        await ownFrame.dismissErrorDialogsAsTheyCome();
        await ownFrame.openFromRow(await mine.findRowByTag(ownTag), own.submissionId);
        await ownFrame.selectPage('Contributors');
        await expectReadOnlyList(new ContributorsPanel(ownPage), ['Milo Ownwork']);
        ({panel: scratchPanel} = await openContributors(scratchPage, scratch, own.submissionId));
        await expectEditableList(scratchPanel, ['Milo Ownwork']);
    });

    test('S11: an anonymous reviewer is shown no authors', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s11', testInfo);
        const authorName = 'Quintessa Marchbanks';
        // Two scratch journals: the install defaults ("Anonymous
        // Reviewer/Anonymous Author"), and "Anonymous Reviewer/Disclosed
        // Author" as the default review type (footnote s11).
        const seedInReview = async (path, spec) => {
            const {reviewer, author} = await seedJournal(ojsApi, path, {
                people: ['reviewer'],
                overrides: {author: {givenName: 'Quintessa', familyName: 'Marchbanks'}},
                spec,
            });
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${path}s`,
                context: path,
                submitter: author,
                title: `Submission ${path}s`,
                decisions: ['sendExternalReview'],
                reviewRounds: [{reviewers: [{username: reviewer, status: 'accepted'}]}],
            });
            return {path, reviewer, author, submissionId};
        };
        const [anonymous, disclosed] = await Promise.all([
            seedInReview(`${tag}a`),
            seedInReview(`${tag}d`, {review: {defaultReviewMode: 'anonymous'}}),
        ]);

        /**
         * As the Reviewer, from the reviewer dashboard through step 1's
         * "View All Submission Details" to the closed window: the window's
         * text, checked by `readWindow`, and every answer the page got from
         * the application, scripts and styles aside.
         */
        const readAsReviewer = async ({path, reviewer}, readWindow) => {
            const page = await (await asUser(reviewer)).newPage();
            const received = [];
            page.on('response', (response) => {
                if (['document', 'xhr', 'fetch'].includes(response.request().resourceType())) {
                    received.push(
                        response.text().then(
                            (body) => ({url: response.url(), body}),
                            () => null // a redirect has no body
                        )
                    );
                }
            });
            const list = new ReviewerAssignmentsPage(page, path);
            await list.goto('actionRequired');
            await list.openWizard(list.row(`Submission ${path}s`), 'Finish review');
            const wizard = new ReviewWizardPage(page, path);
            await wizard.expectOpen();
            await wizard.selectStep(1);
            const details = await wizard.openSubmissionDetails();
            await expect(details).toContainText(`Submission ${path}s`);
            await readWindow(details);
            await wizard.closeDialog(details);
            return (await Promise.all(received)).filter(Boolean);
        };
        const naming = (answers, {author}) =>
            answers.filter(({body}) => /Quintessa|Marchbanks/.test(body) || body.includes(mailOf(author)));

        // The anonymous assignment: the title with no authors under it, and
        // nothing the browser received names them (Rule 17).
        const withheld = await readAsReviewer(anonymous, async (details) => {
            await expect(details).not.toContainText(/Quintessa|Marchbanks|\(Author\)/);
        });
        expect(withheld.length).toBeGreaterThan(0);
        expect(naming(withheld, anonymous).map(({url}) => url)).toEqual([]);

        // Control: the disclosed one shows the authors with their roles, and
        // the same reading of the traffic finds them (Rule 17).
        const shown = await readAsReviewer(disclosed, async (details) => {
            await expect(details).toContainText(`${authorName} (Author)`);
        });
        expect(naming(shown, disclosed).length).toBeGreaterThan(0);
    });

    test('S12: a contributor edited by a program', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const {submissionId, publicationId} = await ojsApi.createSubmission({
            tag,
            context: JOURNAL,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
        });
        const typed = 'Probe Institute';

        const page = await (await asUser(MANAGER)).newPage();
        await stubRegistryRecords(page);
        // "Copyeditor"'s number, off the journal's "Roles" tab (footnote s12).
        const roles = new RolesTab(page, JOURNAL, {stages: []});
        await roles.goto();
        const copyeditor = Number((await roles.row('Copyeditor').getAttribute('id')).match(/(\d+)$/)[1]);

        let {panel} = await openContributors(page, JOURNAL, submissionId);
        let dialog = await panel.openAdd();
        await panel.fillPerson(dialog, {
            given: 'Robin',
            family: 'Okafor',
            email: 'robin@example.test',
            country: 'Canada',
        });
        await panel.pickRole(dialog, 'Author');
        await panel.addTypedInstitution(dialog, typed);
        await panel.leaveInstitutionBox(dialog);
        await panel.saveContributor(dialog);

        /** A reload of "Contributors": the row, its badge, and its "Edit" read and closed. */
        const readAfterReload = async (name, {email = 'robin@example.test', institutions = [typed]} = {}) => {
            ({panel} = await openContributors(page, JOURNAL, submissionId));
            await expect(panel.rows()).toHaveCount(2, {timeout: 30_000});
            await expect(panel.row(name)).toBeVisible();
            await expect(panel.badge(name, 'Author')).toBeVisible();
            dialog = await panel.openEdit(name);
            await expect(panel.control(dialog, 'email')).toHaveValue(email, {timeout: 30_000});
            await expect(panel.control(dialog, 'country').locator('option:checked')).toHaveText('Canada');
            await expect(panel.affiliationSearchBox(dialog)).toBeVisible();
            await expect(panel.affiliationEntries(dialog)).toHaveCount(institutions.length);
            for (const institution of institutions) {
                await expect(panel.affiliationRow(dialog, institution)).toBeVisible();
            }
            await panel.closePanel(dialog);
        };
        await readAfterReload('Robin Okafor');

        const listPath = `submissions/${submissionId}/publications/${publicationId}/contributors`;
        const listed = await requestInSession(page, 'GET', listPath);
        expect(listed.status()).toBe(200);
        const contributorId = (await listed.json()).items.find((c) => c.email === 'robin@example.test').id;
        const path = `${listPath}/${contributorId}`;
        const read = await requestInSession(page, 'GET', path);
        expect(read.status()).toBe(200);
        const record = await read.json();
        expect(record.affiliations.map((a) => a.name.en)).toEqual([typed]);
        const edit = async (body, status) => {
            const answer = await requestInSession(page, 'PUT', path, body);
            const text = await answer.text();
            expect(answer.status(), text).toBe(status);
            return JSON.parse(text);
        };

        // An edit that resends the affiliations as they were read (Rule 4a).
        await edit({givenName: {en: 'Dana'}, affiliations: record.affiliations}, 200);
        await readAfterReload('Dana Okafor');

        // An edit of the given name alone (Rule 4a "Fields left out").
        await edit({givenName: {en: 'Kim'}}, 200);
        await readAfterReload('Kim Okafor');

        // The email sent empty (Rule 4a "An email sent empty").
        const emailRefusal = await edit({email: ''}, 400);
        expect(Object.keys(emailRefusal)).toEqual(['email']);
        expect([...emailRefusal.email].sort()).toEqual(
            ['This is not a valid string.', 'This is not a valid email address.', REQUIRED].sort()
        );
        await readAfterReload('Kim Okafor');

        // A role that is not Author-level (Rule 4a).
        expect(await edit({userGroupId: copyeditor, email: 'kim@example.test'}, 400)).toEqual({
            userGroupId: ['Missing or invalid user group!'],
        });
        await readAfterReload('Kim Okafor');

        // The affiliations sent as an empty list (Rule 4a "Fields left out").
        await edit({affiliations: []}, 200);
        await readAfterReload('Kim Okafor', {institutions: []});

        // Control: the refused edit goes through naming "Author" (Rule 4a).
        await edit({userGroupId: record.userGroupId, email: 'kim@example.test'}, 200);
        await readAfterReload('Kim Okafor', {email: 'kim@example.test', institutions: []});
    });

    test('S13: role names in the reader\'s language', async ({asUser, ojsApi, browser}, testInfo) => {
        test.slow();
        test.setTimeout(480_000);
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s13', testInfo);
            // English primary, French under "UI" and "Forms" alone (footnote
            // s13); the published submission in a published issue.
            const issue = {volume: 1, number: 1, year: 2026};
            const usernames = {manager: `${tag}mg`, author: `${tag}au`};
            const {issues} = await ojsApi.createContext({
                tag,
                context: {
                    primaryLocale: 'en',
                    supportedLocales: ['en', 'fr_CA'],
                    supportedFormLocales: ['en', 'fr_CA'],
                },
                users: Object.entries(usernames).map(([key, username]) => ({
                    username,
                    givenName: PEOPLE[key][1],
                    familyName: PEOPLE[key][2],
                    email: mailOf(username),
                    roles: PEOPLE[key][3],
                })),
                issues: [{...issue, published: true}],
            });
            const title = `Submission ${tag}s`;
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: usernames.author,
                title,
                published: true,
                issue,
            });
            const {submissionId: secondId} = await ojsApi.createSubmission({
                tag: `${tag}u`,
                context: tag,
                submitter: usernames.author,
                title: `Submission ${tag}u`,
            });

            /**
             * The issue's table of contents and the landing page in one
             * language, signed out, a browser context to each read: a
             * /fr_CA/ visit switches the session's language.
             */
            const expectReaderPages = async (locale, line, credited) => {
                const {reader, close} = await signedOut(browser);
                await reader.goto(`/index.php/${tag}/${locale}/issue/view/${issues[0].id}`);
                await expect(reader.locator('html')).toHaveAttribute('lang', locale === 'en' ? /^en/ : /^fr/);
                await expect(authorLine(reader, title)).toHaveText(line, {timeout: 30_000});
                const credits = await openCredits(reader, `${tag}/${locale}`, submissionId);
                await expect(credits.locator('.name')).toHaveText(credited.map(([name]) => name));
                await expect(credits.locator('.userGroup')).toHaveText(credited.map(([, role]) => role));
                await close();
            };

            // The French pages before, and the English ones (Rules 11, 14,
            // 15a).
            await expectReaderPages('fr_CA', 'Ada Author (Auteur-e)', [['Ada Author', 'Auteur-e']]);
            await expectReaderPages('en', 'Ada Author (Author)', [['Ada Author', 'Author']]);

            // "Add Contributor" with French under "Forms" alone (Settings;
            // Rules 3, 4, 6).
            const page = await (await asUser(usernames.manager)).newPage();
            let {panel} = await openContributors(page, `${tag}/en`, secondId);
            let dialog = await panel.openAdd();
            await panel.fillPerson(dialog, {given: 'Claire', email: 'claire@example.test', country: 'Canada'});
            await panel.pickRole(dialog, 'Author');
            await panel.saveContributor(dialog);
            await expect(panel.badge('Claire', 'Author')).toBeVisible({timeout: 30_000});
            ({panel} = await openContributors(page, `${tag}/en`, secondId));
            await expect(panel.rows()).toHaveCount(2, {timeout: 30_000});
            await expect(panel.rows().first()).toContainText('Ada Author');
            await expect(panel.rows().nth(1)).toContainText('Claire');

            // The role's French name changed (Rules 11, 12). The French box
            // is drawn once the English one has the focus.
            const roles = new RolesTab(page, `${tag}/en`, {stages: []});
            await roles.goto();
            let roleWindow = await roles.openEdit('Author');
            await expect(roleWindow.nameBox('en')).toHaveValue('Author');
            await expect(roleWindow.nameBox('fr_CA')).toHaveValue('Auteur-e');
            await roleWindow.nameBox('en').click();
            await roleWindow.nameBox('fr_CA').fill('Autrice');
            await roleWindow.save();

            // A role named in English alone, on a contributor of the
            // published submission (Rules 3, 12; the role chosen by name,
            // A43).
            roleWindow = await roles.openCreate();
            await roleWindow.chooseLevel('Author');
            await roleWindow.nameBox('en').fill('Guest author');
            await roleWindow.abbrevBox('en').fill('GA');
            await expect(roleWindow.nameBox('fr_CA')).toHaveValue('');
            await roleWindow.optionBox(SHOW_TITLE).check();
            await roleWindow.save();
            ({panel} = await openContributors(page, `${tag}/en`, submissionId));
            await panel.addContributor({
                given: 'Noor',
                family: 'Haddad',
                email: 'noor@example.test',
                country: 'Canada',
                role: 'Guest author',
            });
            await expect(panel.badge('Noor Haddad', 'Guest author')).toBeVisible();

            // A Preferred Public Name saved in English alone, read in both
            // languages (Fields; Rule 3); the French read is the manager's
            // last.
            dialog = await panel.openEdit('Ada Author');
            await panel.fillPerson(dialog, {preferred: 'Dr. Ilse Moravec', country: 'Canada'});
            await panel.saveContributor(dialog);
            await expect(panel.row('Dr. Ilse Moravec')).toBeVisible({timeout: 30_000});
            await expect(panel.row('Ada Author')).toHaveCount(0);
            await expect(page).toHaveURL(new RegExp(`/${tag}/en/dashboard/`));
            await page.goto(page.url().replace(`/${tag}/en/`, `/${tag}/fr_CA/`));
            await expect(page.locator('html')).toHaveAttribute('lang', /^fr/);
            await expect(panel.row('Ada Author')).toBeVisible({timeout: 30_000});
            await expect(panel.row('Dr. Ilse Moravec')).toHaveCount(0);

            // The French pages after, and the Control in English (Fields
            // "Preferred Public Name"; Rules 12, 14, 15, 15a).
            await expectReaderPages('fr_CA', 'Ada Author (Autrice); Noor Haddad (Guest author)', [
                ['Ada Author', 'Autrice'],
                ['Noor Haddad', 'Guest author'],
            ]);
            await expectReaderPages('en', 'Dr. Ilse Moravec (Author); Noor Haddad (Guest author)', [
                ['Dr. Ilse Moravec', 'Author'],
                ['Noor Haddad', 'Guest author'],
            ]);
        });
    });

    test('S14: a submission in a language the author\'s profile lacks', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s14', testInfo);
        const institution = 'Quayside Harbour Institute';
        const bothLanguages = ['en', 'fr_CA'];
        const {manager, author} = await seedJournal(ojsApi, tag, {
            overrides: {author: {givenName: 'Quilla', familyName: 'Brandt', affiliation: {en: institution}}},
            spec: {
                context: {
                    primaryLocale: 'en',
                    supportedLocales: bothLanguages,
                    supportedFormLocales: bothLanguages,
                    supportedSubmissionLocales: bothLanguages,
                },
            },
        });
        const {submissionId: englishId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            locale: 'en',
            title: `Submission ${tag}s`,
        });

        // The contributor in English screens: a submission begun in French
        // carries the author's one name (Cross-feature interactions).
        const page = await (await asUser(author)).newPage();
        await stubRegistryRecords(page);
        const start = new StartSubmissionPage(page, `${tag}/en`);
        await start.goto();
        await start.titleReady();
        await start.languageRadio('French (Canada)').check();
        await start.fillTitle('Essai');
        for (const box of [start.checklistBox(), start.privacyBox()]) {
            if (await box.isVisible()) {
                await box.check();
            }
        }
        await start.begin();
        const draftId = Number(new URL(page.url()).searchParams.get('id'));
        const toContributors = async (wizardPage) => {
            const wizard = new SubmissionWizardPage(wizardPage, `${tag}/en`);
            await wizard.goto(draftId);
            await wizard.expectStep('Details');
            await wizard.continueTo('Upload Files');
            await wizard.continueTo('Contributors');
            const panel = new ContributorsPanel(wizardPage);
            await expect(panel.rows()).toHaveCount(1, {timeout: 30_000});
            return panel;
        };
        let panel = await toContributors(page);
        await expect(panel.row('Quilla Brandt')).toBeVisible();

        // The same row in French screens (Cross-feature interactions).
        const french = new SubmissionWizardPage(page, `${tag}/fr_CA`, {labels: FRENCH_LABELS});
        await french.goto(draftId);
        await expect(page.locator('html')).toHaveAttribute('lang', /^fr/);
        await french.primaryTo('files');
        await french.primaryTo('contributors');
        await expect(panel.rows()).toHaveCount(1, {timeout: 30_000});
        await expect(panel.rows()).toContainText('Quilla');
        await expect(panel.rows()).not.toContainText('Brandt');

        /** An entry's name boxes opened: the languages they are for, and what they hold. */
        const expectNames = async (dialog, name, names) => {
            const row = panel.affiliationRow(dialog, name);
            await panel.openAffiliationAction(dialog, name, 'Edit institution name');
            await expect(panel.openNameBoxes(dialog)).toHaveCount(names.length, {timeout: 30_000});
            for (const [index, [language, value]] of names.entries()) {
                await expect(row).toContainText(`Type the institution name in ${language}`);
                await expect(panel.openNameBoxes(dialog).nth(index)).toHaveValue(value);
            }
        };

        // The copied institution, named in both languages (Fields
        // "Affiliations").
        panel = await toContributors(page);
        let dialog = await panel.openEdit('Quilla Brandt');
        await expect(panel.affiliationRow(dialog, institution)).toContainText('All translations available', {
            timeout: 30_000,
        });
        await expectNames(dialog, institution, [
            ['French (Canada)', institution],
            ['English', institution],
        ]);
        await panel.closePanel(dialog);

        // French unticked under "Metadata" (Settings › Website › "Setup" ›
        // "Languages"): the draft written in French keeps its French box, and
        // the contributor saves (Fields "Affiliations"; Actors row 3).
        const managerPage = await (await asUser(manager)).newPage();
        await stubRegistryRecords(managerPage);
        await managerPage.goto(`/index.php/${tag}/en/management/settings/website`);
        await managerPage.locator('#setup-button').click();
        await managerPage.locator('#languages-button').click();
        const metadataBox = managerPage
            .locator('#submissionLanguageGridContainer input[id^="select-cell-fr_CA-submissionMetadataLocale"]')
            .first();
        await expect(metadataBox).toBeChecked({timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        const unticked = managerPage.waitForResponse(
            (r) => /submission-language-grid\//.test(r.url()) && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await metadataBox.click();
        expect((await unticked).ok()).toBe(true);
        await waitForJQueryIdle(managerPage);
        await expect(metadataBox).not.toBeChecked({timeout: 30_000});

        panel = await toContributors(managerPage);
        dialog = await panel.openEdit('Quilla Brandt');
        await panel.fillPerson(dialog, {country: 'Canada'}); // none on the profile (A16)
        await panel.addTypedInstitution(dialog, 'Fresh Institute');
        await expect(panel.affiliationRow(dialog, 'Fresh Institute')).toContainText('1 of 2 languages completed');
        await expectNames(dialog, 'Fresh Institute', [
            ['French (Canada)', 'Fresh Institute'],
            ['English', ''],
        ]);
        await panel.leaveInstitutionBox(dialog);
        await panel.saveContributor(dialog);

        // Control: on the submission in English a fresh entry is complete
        // with its English box alone (Fields "Affiliations").
        ({panel} = await openContributors(managerPage, `${tag}/en`, englishId));
        dialog = await panel.openEdit('Quilla Brandt');
        await panel.addTypedInstitution(dialog, 'Fresh Institute');
        await expect(panel.affiliationRow(dialog, 'Fresh Institute')).toContainText('All translations available');
        await expectNames(dialog, 'Fresh Institute', [['English', 'Fresh Institute']]);
        await expect(panel.affiliationRow(dialog, 'Fresh Institute')).not.toContainText('French');
        await panel.closePanel(dialog);
    });

    test('S15: the "CRediT Plugin"\'s roles', async ({asUser, ojsApi, page: reader}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s15', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
            published: true,
        });
        const CREDIT = 'creditplugin';
        const role = 'Conceptualization';

        const page = await (await asUser(manager)).newPage();
        const plugins = new WebsitePluginsPage(page, tag);
        let panel;
        /** The contributor's "Edit", with "CRediT Roles" (1) or without (0); "Affiliations" is in both. */
        const openEdit = async (count) => {
            ({panel} = await openContributors(page, tag, submissionId));
            const dialog = await panel.openEdit('Ada Author');
            await expect(panel.affiliationsField(dialog)).toBeVisible({timeout: 30_000});
            await expect(panel.creditRolesField(dialog)).toHaveCount(count);
            return dialog;
        };

        // Control: no "CRediT Roles" before the plugin is ticked (Settings;
        // Fields).
        let dialog = await openEdit(0);
        await panel.closePanel(dialog);

        // The plugin ticked: "CRediT Roles" last in the form, fourteen boxes
        // (Fields "CRediT Roles").
        await plugins.goto();
        await plugins.list.tick(CREDIT);
        dialog = await openEdit(1);
        await expect(dialog.locator('.pkpFormField').last()).toContainText('CRediT Roles');
        await expect(panel.creditRolesField(dialog)).toContainText(
            "Please select the contributor's roles according to the NISO CRediT list."
        );
        await expect(panel.creditRoleBoxes(dialog)).toHaveCount(14);

        // A role ticked: saved, and not on the landing page (Settings).
        await panel.creditRoleBoxes(dialog, role).check();
        await panel.fillPerson(dialog, {country: 'Canada'}); // none seeded (A16)
        await panel.saveContributor(dialog);
        let credits = await openCredits(reader, tag, submissionId);
        await expect(credits.first().locator('.name')).toHaveText('Ada Author');
        await expect(reader.getByText(role)).toHaveCount(0);

        // The plugin's own setting puts it under the name (Settings; Rule
        // 14).
        await plugins.goto();
        await plugins.list.openArrow(CREDIT);
        await plugins.list.rowLink(CREDIT, 'Settings').click();
        const settings = page.locator('form').filter({hasText: 'Show CRediT roles by author names'}).last();
        await settings
            .getByRole('checkbox', {name: 'Show CRediT roles by author names on article landing pages.'})
            .check();
        const saved = page.waitForResponse(
            (r) => /\/manage\?/.test(r.url()) && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await settings.getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).ok()).toBe(true);
        await expect(settings).toHaveCount(0, {timeout: 30_000});
        credits = await openCredits(reader, tag, submissionId);
        await expect(credits.first()).toContainText(/Ada Author[\s\S]*Conceptualization/);

        // The plugin unticked, and ticked again: the field goes and comes
        // back with the role still ticked (Settings).
        await plugins.goto();
        await plugins.list.pressTicked(CREDIT);
        await plugins.list.confirmDisable(CREDIT);
        dialog = await openEdit(0);
        await panel.closePanel(dialog);
        await plugins.goto();
        await plugins.list.tick(CREDIT);
        dialog = await openEdit(1);
        await expect(panel.creditRoleBoxes(dialog, role)).toBeChecked();
        await expect(panel.creditRoleBoxes(dialog, 'Methodology')).not.toBeChecked();
    });
});
