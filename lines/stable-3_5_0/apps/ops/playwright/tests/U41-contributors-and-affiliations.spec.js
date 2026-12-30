// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U41-contributors-and-affiliations.spec.js
 *
 * Contributors & affiliations: the OPS suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on a preprint server (S1–S9 and S12–S14
 * common to the three apps, S15 {OJS OPS}; scenario 10 is OMP's, 11 {OJS
 * OMP}), and one `test.fixme`. In the server's own words: the Publication
 * area is "Preprint", publishing is "Post", the Section Editor a Moderator,
 * the listing the archive at /preprints. The form has no "Contributor's
 * role" while "Author" is the server's one Author-level role.
 * Spec: lines/stable-3_5_0/docs/specs/U41-contributors-and-affiliations.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A1, A2, A3, A5, A6, A7, A8, A9, A10,
 * A11, A16, A19, A24, A27, A28, A32, A37, A38, A39, A40, A41, A42, A43, A44,
 * A45, A46, A47, A49, OPS3; A48, OMP1 and OMP2 are the other apps'.
 *
 * The `test.fixme` stands beside S5 for a fault of this version's own with
 * no register entry (Rule 13): removing a role takes the contributors who
 * hold it away with it. It names the ci-triage row it waits on.
 *
 * Seeding: scenario endpoints only; a contributor past the submitter's own
 * is added on the form, no seed key existing for one on 3.5.
 * publicknowledge and the seeded roster are read-only for settings: S4, S5,
 * S8 and S13–S15 run on scratch servers with throwaway accounts, and S6 on
 * one so that its archive holds the one preprint. The seeded submitter has
 * no Country, so the first "Edit" of theirs picks one. A contributor's role
 * is picked by its name and their institutions are never read in an order.
 *
 * Mailbox silences (S1, S3) are read in the shared Mailpit at a throwaway
 * submitter's address, bounded by a mail the test itself sends the same way,
 * the manager's "Notify" on a spare account's own preprint (A8, M4). The
 * Activity Log is compared as counted lines before and after
 * (`linesGained`), S1's and S3's "Set Primary Contact" being the write that
 * logs. Every absence is read settled and paired with a positive control
 * taken the same way (M6). S12's program edits are sent in the Journal
 * Manager's signed-in session (requestInSession, fn s12). The browser's
 * registry search is answered by stubRegistryRecords wherever a test types
 * an institution, so the public registry is never asked. S5, S13 and the
 * fixme run again on a fresh server when the role they open is the first
 * row of the Roles list, which has no "Settings" arrow
 * (`replayWhenFirstRow`). Everything runs in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    ContributorsScreen,
    registryRecord,
    requestInSession,
    stubRegistryRecords,
} = require('../pages/ContributorPages.js');
const {expectPrecedes, openPostWindow, saveSettingsPanel} = require('../pages/PublicationPages.js');
const {
    STEPS,
    beginSubmission,
    continueTo,
    expectStep,
    expectWizardOpen,
    primaryTo,
    wizardUrl,
} = require('../pages/SubmissionWizardPages.js');
const {ACCESS_DENIED, WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow, linesGained} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');
const {RolesTab, replayWhenFirstRow} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {waitForJQueryIdle} = require('../../../../shared/playwright/support/legacy.js');
const {closeMenu} = require('../../../../shared/playwright/support/menus.js');

const SERVER = 'publicknowledge';
const MANAGER = 'manager.maya';
const MANAGER_NAME = 'Maya Manager';
/** The "Notify" window's message, and the subject its email carries on the seeded server. */
const NOTIFY_TEMPLATE = 'Discussion (Production)';
const NOTIFY_SUBJECT = 'A message regarding Public Knowledge Preprint Server';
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

const SECTIONS = [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}];

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u41${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** The throwaway accounts of a scratch server: username suffix, name, roles. */
const PEOPLE = {
    manager: ['mg', 'Mona', 'Manager', ['manager']],
    author: ['au', 'Ada', 'Author', ['author']],
    spare: ['x', 'Xena', 'Spare', ['author']],
    sectionEditor: ['se', 'Sela', 'Section', ['sectionEditor']],
};

/**
 * Seed a scratch server with a throwaway manager and author, and the
 * further people named by their `PEOPLE` key; returns the usernames by key.
 * `overrides` changes an account's fields, `spec` adds keys to the request.
 * The server's section stores a word limit: without one "Title & Abstract"
 * answers 500 (lines/stable-3_5_0/NOTES.md).
 *
 * @param {any} opsApi
 * @param {string} tag
 * @param {{people?: string[], overrides?: Record<string, object>, spec?: object}} [options]
 * @returns {Promise<Record<string, string>>}
 */
async function seedServer(opsApi, tag, {people = [], overrides = {}, spec = {}} = {}) {
    const usernames = {};
    const users = ['manager', 'author', ...people].map((key) => {
        const [suffix, givenName, familyName, roles] = PEOPLE[key];
        const username = `${tag}${suffix}`;
        usernames[key] = username;
        return {username, givenName, familyName, email: mailOf(username), roles, ...(overrides[key] || {})};
    });
    await opsApi.createContext({tag, users, sections: SECTIONS, ...spec});
    return usernames;
}

/** The workflow's frame, whose Publication area is "Preprint" on a preprint server. */
function workflowFrame(page, contextPath) {
    return new WorkflowPage(page, contextPath, {labels: {publicationGroup: 'Preprint'}});
}

/**
 * Open a preprint's "Contributors" page by address: the workflow frame and
 * the list. `author` opens the author's view.
 */
async function openContributors(page, contextPath, submissionId, {author = false} = {}) {
    const frame = workflowFrame(page, contextPath);
    const at = {menuKey: 'publication_contributors'};
    await (author ? frame.gotoAuthor(submissionId, at) : frame.gotoEditorial(submissionId, at));
    await frame.expectPageHeading('Contributors');
    const panel = new ContributorsScreen(page);
    await expect(panel.panel()).toBeVisible({timeout: 30_000});
    return {frame, panel};
}

/** The lines of a preprint's Activity Log, read in its open workflow; "Contributors" is opened again after. */
async function readHistory(page, contextPath, submissionId) {
    const frame = workflowFrame(page, contextPath);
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
 * spare's own preprint is the one mail the test sends the same way, then
 * the throwaway submitter's address must hold nothing.
 */
async function expectNoMailToSubmitter(page, pkpMail, {tag, controlSubmissionId, author, spare}) {
    const participants = new ParticipantsPanel(page, SERVER);
    await participants.goto(controlSubmissionId);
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
    const question = panel.deleteContributorDialog();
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
    for (const button of [panel.orderButton(), panel.previewButton(), panel.addContributorButton()]) {
        await expect(button).toBeVisible();
    }
    await expect(panel.primaryContactBadge(primary)).toBeVisible();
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
        await expect(panel.roleBadge(name, 'Author')).toBeVisible();
        await expect(panel.setPrimaryContactButton(name)).toHaveCount(0);
        await expectRowButtons(panel, name, 0);
    }
    await expect(panel.previewButton()).toBeVisible();
    await expect(panel.orderButton()).toHaveCount(0);
    await expect(panel.addContributorButton()).toHaveCount(0);
    await expect(panel.primaryContactBadges()).toHaveCount(0);
}

/** Read "Preview" and close it: each named format reads exactly the text given. */
async function expectPreview(panel, formats) {
    const preview = await panel.openPreview();
    for (const [format, text] of Object.entries(formats)) {
        await expect(panel.previewValue(format)).toHaveText(text, {timeout: 30_000});
    }
    await panel.closePanel(preview);
}

/** A signed-out page in a browser context of its own; `close` ends it. */
async function signedOut(browser) {
    const context = await browser.newContext({storageState: {cookies: [], origins: []}});
    return {reader: await context.newPage(), close: () => context.close()};
}

/** A preprint's landing page: its credits, one per contributor. */
async function openCredits(reader, contextPath, submissionId) {
    await reader.goto(`/index.php/${contextPath}/preprint/view/${submissionId}`);
    const credits = reader.locator('.item.authors ul.authors > li');
    await expect(credits.first()).toBeVisible({timeout: 30_000});
    return credits;
}

/** The author line of a preprint in the archive. */
function authorLine(reader, title) {
    return reader.locator('.obj_preprint_summary').filter({hasText: title}).locator('.authors');
}

test.describe('contributors and affiliations', () => {
    test('S1: maintain the contributor list', {tag: '@smoke'}, async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s1', testInfo);
        const controlTag = makeTag('s1c', testInfo);
        // The throwaway submitter (the mailbox the silence is read in) and
        // the spare (the control mail's recipient) live on a scratch
        // context and each submit to the seeded server (footnote s1).
        const {author, spare} = await seedServer(opsApi, tag, {people: ['spare']});
        const [{submissionId}, control] = await Promise.all([
            opsApi.createSubmission({
                tag,
                context: SERVER,
                submitter: author,
                title: `Submission ${tag}`,
                participants: [{username: 'sectioneditor.ana', role: 'sectionEditor'}],
            }),
            opsApi.createSubmission({
                tag: controlTag,
                context: SERVER,
                submitter: spare,
                title: `Submission ${controlTag}`,
            }),
        ]);

        const page = await (await asUser(MANAGER)).newPage();
        const asked = recordBrowserDialogs(page);
        await stubRegistryRecords(page);
        const historyBefore = await readHistory(page, SERVER, submissionId);

        // "Contributors": second in the Publication area, right after
        // "Title & Abstract"; the page is headed "Contributors" (its opener
        // waits for the heading) with the three buttons above the rows; the
        // submitting author's row (Rules 2, 3, 10).
        let frame = workflowFrame(page, SERVER);
        await frame.gotoEditorial(submissionId);
        await frame.selectPage('Contributors');
        let panel = new ContributorsScreen(page);
        expect((await frame.publicationPages()).slice(0, 2)).toEqual(['Title & Abstract', 'Contributors']);
        await expectEditableList(panel, ['Ada Author']);
        await expect(panel.roleBadge('Ada Author', 'Author')).toBeVisible();

        // An empty save: the browser's own refusal under the three required
        // fields, the foot's count with "Jump to next error", "Save"
        // disabled (Fields).
        let dialog = await panel.openAddPanel();
        await panel.saveRefused(dialog, panel.errorSummary(dialog, 3));
        const errorUnder = (name, locale) => panel.fieldError(dialog, name, locale);
        await expect(errorUnder('givenName', 'en')).toContainText(REQUIRED);
        await expect(errorUnder('email')).toContainText(REQUIRED);
        await expect(errorUnder('country')).toContainText(REQUIRED);
        await expect(panel.saveButton(dialog)).toBeDisabled();
        // The foot's list for a screen reader, not drawn on screen ("Jump to
        // next error" beside it is: the control). The Email field has two
        // labels (A19), so its entry is read by either.
        await expect(panel.screenReaderErrorButtons(dialog)).toHaveCount(3);
        for (const entry of [
            /^Go to Given Name: This field is required\.$/,
            /^Go to Email( address)?: This field is required\.$/,
            /^Go to Country: This field is required\.$/,
        ]) {
            const named = dialog.getByRole('button', {name: entry});
            await expect(named).toHaveCount(1);
            expect(await panel.drawnOnScreen(named)).toBe(false);
        }
        expect(await panel.drawnOnScreen(panel.jumpToNextErrorButton(dialog))).toBe(true);
        // "Alan" typed: only Given Name's message goes.
        await panel.fillPerson({given: 'Alan'});
        await expect(errorUnder('givenName', 'en')).toHaveCount(0);
        await expect(errorUnder('email')).toContainText(REQUIRED);
        await expect(errorUnder('country')).toContainText(REQUIRED);
        await expect(panel.saveButton(dialog)).toBeDisabled();

        // What the server refuses: a Given Name of spaces, a bad Email, a
        // Homepage URL without "http://" (Fields).
        await panel.fillPerson({given: '   ', email: 'not-an-address', country: 'Canada'});
        await panel.fillPerson({url: 'www.example.org'});
        await expect(panel.roleRadios(dialog)).toHaveCount(0);
        const refused = page.waitForResponse(
            (r) => r.url().includes('/contributors') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await panel.saveRefused(dialog, errorUnder('url'));
        expect((await refused).status()).toBe(400);
        await expect(errorUnder('url')).toContainText('This is not a valid URL.');
        await expect(errorUnder('givenName', 'en')).toContainText(REQUIRED);
        await expect(errorUnder('email')).toContainText(/\S/);
        await expect(panel.errorSummary(dialog, 3)).toBeVisible();
        await expect(
            panel.notices().filter({
                hasText:
                    'The form was not saved because 3 error(s) were encountered. Please correct these errors and try again.',
            })
        ).toBeVisible();

        // The person (Rule 4; Fields "Homepage URL").
        await panel.fillPerson({given: 'Alan', email: 'alan@example.test'});
        await panel.fillPerson({url: 'http://www.example.org'});
        await panel.saveContributor(dialog);
        await expect(panel.row('Alan')).toBeVisible({timeout: 30_000});
        await expect(panel.roleBadge('Alan', 'Author')).toBeVisible();

        // Two more people, at the end of the list (Rules 3, 4, 6).
        for (const [given, family, email] of [
            ['Casey', 'Probe', 'casey@example.test'],
            ['Robin', 'Vale', 'robin@example.test'],
        ]) {
            await panel.addContributor({given, family, email, country: 'Canada'});
            await expect(panel.rows().last()).toContainText(`${given} ${family}`);
            await expect(panel.roleBadge(`${given} ${family}`, 'Author')).toBeVisible();
        }

        // Edit (Rule 4).
        dialog = await panel.openEditPanel('Alan');
        await expect(panel.input('url')).toHaveValue('http://www.example.org');
        await panel.fillPerson({family: 'Mwandenga'});
        await panel.saveContributor(dialog);
        await expect(panel.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});

        // "Close" and the Escape key: the panel shuts at once, with no
        // question, in a window or by the browser, and no notice (the
        // refused save above raised one there: the control); a reload shows
        // nothing saved (Rule 4). The page is opened afresh first, so that
        // no earlier notice is on it.
        const openEditOf = async (family) => {
            const open = await panel.openEditPanel('Alan Mwandenga');
            await expect(panel.input('familyName', 'en')).toHaveValue('Mwandenga');
            if (family) {
                await panel.fillPerson({family});
            }
            return open;
        };
        const nothingAsked = async () => {
            await expect(page.getByRole('dialog').filter({hasText: /Are you sure|unsaved|discard/i})).toHaveCount(0);
            expect(asked.messages).toEqual([]);
        };
        const expectUnchanged = async () => {
            ({frame, panel} = await openContributors(page, SERVER, submissionId));
            await expect(panel.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});
            await expect(panel.rows()).toHaveCount(4);
        };
        await expectUnchanged();
        dialog = await openEditOf('Closed');
        await panel.closePanel(dialog);
        await nothingAsked();
        await expect(panel.notices()).toHaveCount(0);
        dialog = await openEditOf('Escaped');
        await panel.closePanelWithEscape(dialog, panel.input('familyName', 'en'));
        await nothingAsked();
        await expect(panel.notices()).toHaveCount(0);
        await expectUnchanged();

        // Escape inside two boxes: in "Bio Statement" it leaves the panel
        // open, and in the institution search box the first press empties the
        // box, the second shuts the panel (Rule 4).
        dialog = await openEditOf();
        const bio = panel.richTextBody('biography', 'en');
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
        await panel.closePanelWithEscape(dialog, search);

        // A click beside the panel, a reload and "Back": none asks, none
        // saves (Rule 4). "Back" leaves the workflow for the dashboard page
        // opened before it.
        dialog = await openEditOf('Beside');
        await panel.closePanelByClickBeside(dialog);
        await nothingAsked();
        dialog = await openEditOf('Reloaded');
        await page.reload();
        await expect(panel.panel()).toBeVisible({timeout: 30_000});
        await expect(panel.formDialog('Edit')).toHaveCount(0);
        await nothingAsked();
        await page.goto(`/index.php/${SERVER}/dashboard/editorial?currentViewId=active&searchPhrase=${submissionId}`);
        await expect(page.getByRole('table').first()).toBeVisible({timeout: 30_000});
        await page.goto(frame.editorialUrl(submissionId, 'publication_contributors'));
        await expect(panel.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});
        await openEditOf('Gone');
        await page.goBack();
        await expect(panel.formDialog('Edit')).toHaveCount(0, {timeout: 30_000});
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
        dialog = await panel.openEditPanel('Robin Vale');
        await panel.fillPerson({family: 'Renamed'});
        const editorPage = await (await asUser('sectioneditor.ana')).newPage();
        const {panel: editorPanel} = await openContributors(editorPage, SERVER, submissionId);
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
        await expect(panel.input('familyName', 'en')).toHaveValue('Renamed');
        await panel.closePanel(dialog);
        await expect(panel.row('Robin Vale')).toBeVisible();
        ({frame, panel} = await openContributors(page, SERVER, submissionId));
        await expect(panel.row('Alan Mwandenga')).toBeVisible({timeout: 30_000});
        await expect(panel.row('Robin Vale')).toHaveCount(0);
        await expect(panel.rows()).toHaveCount(2);

        // Nothing else happens, and the Control: no line in the log from all
        // of the above, one from "Set Primary Contact" (Side effects).
        const historyAfter = await readHistory(page, SERVER, submissionId);
        expect(linesGained(historyBefore, historyAfter)).toEqual({gained: [], lost: []});
        await panel.setPrimaryContact('Alan Mwandenga');
        await expect(panel.primaryContactBadge('Alan Mwandenga')).toBeVisible({timeout: 30_000});
        const historyControl = await readHistory(page, SERVER, submissionId);
        expect(linesGained(historyAfter, historyControl)).toEqual({gained: [METADATA_LINE], lost: []});

        // … and no email to the submitter, read after the control mail (A8).
        await expectNoMailToSubmitter(page, pkpMail, {tag, controlSubmissionId: control.submissionId, author, spare});
    });

    test('S2: reorder and preview the display formats', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s2', testInfo);
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: SERVER,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
            published: true,
        });

        const page = await (await asUser(MANAGER)).newPage();
        await stubRegistryRecords(page);
        let {frame, panel} = await openContributors(page, SERVER, submissionId);
        await panel.addContributor({
            given: 'Zoe',
            family: 'Zephyr',
            email: `${tag}z@mail.test`,
            country: 'Canada',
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
            ({frame, panel} = await openContributors(page, SERVER, submissionId));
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
        ({frame, panel} = await openContributors(page, SERVER, submissionId));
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
        let dialog = await panel.openEditPanel('Zoe Zephyr');
        await panel.fillPerson({preferred});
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
        dialog = await panel.openEditPanel(preferred);
        await expect(panel.input('givenName', 'en')).toHaveValue('Zoe');
        await expect(panel.input('familyName', 'en')).toHaveValue('Zephyr');
        await panel.fillPerson({preferred: ''});
        await panel.saveContributor(dialog);
        await expectOrder('Zoe Zephyr', 'Alex Author');
        await expect(panel.row(preferred)).toHaveCount(0);

        // A new version copies the list: the rows in the saved order, their
        // badges, the primary contact and the institution (Rule 1; Fields).
        dialog = await panel.openEditPanel('Zoe Zephyr');
        await panel.addTypedInstitution(dialog, 'Probe Institute');
        await panel.leaveInstitutionBox();
        await panel.saveContributor(dialog);
        await expect(frame.publishingControl('Unpost')).toBeVisible();
        // The new version opens on "Title & Abstract", which fails under an
        // "Error" window on the seeded server (no word limit on its section,
        // NOTES.md): its "OK" is pressed whenever it shows.
        await frame.dismissErrorDialogsAsTheyCome();
        await frame.createNewVersion();
        await frame.selectPage('Contributors');
        await frame.expectVersion(2);
        await expectOrder('Zoe Zephyr', 'Alex Author');
        for (const name of ['Zoe Zephyr', 'Alex Author']) {
            await expect(panel.roleBadge(name, 'Author')).toBeVisible();
        }
        await expect(panel.primaryContactBadge('Alex Author')).toBeVisible();
        await expect(panel.primaryContactBadges()).toHaveCount(1);
        dialog = await panel.openEditPanel('Zoe Zephyr');
        await expect(panel.affiliationRow(dialog, 'Probe Institute')).toBeVisible({timeout: 30_000});
        await expect(panel.affiliationEntries(dialog)).toHaveCount(1);

        // The last institution removed stays removed (Fields; Rule 4a).
        await panel.openAffiliationAction(dialog, 'Probe Institute', 'Remove institution');
        await panel.affiliationDeleteDialog().getByRole('button', {name: 'Yes', exact: true}).click();
        await expect(panel.affiliationEntries(dialog)).toHaveCount(0, {timeout: 30_000});
        await panel.leaveInstitutionBox();
        await panel.saveContributor(dialog);
        ({frame, panel} = await openContributors(page, SERVER, submissionId));
        await frame.expectVersion(2);
        dialog = await panel.openEditPanel('Zoe Zephyr');
        await expect(panel.input('givenName', 'en')).toHaveValue('Zoe');
        await expect(panel.affiliationSearchBox(dialog)).toBeVisible();
        await expect(panel.affiliationEntries(dialog)).toHaveCount(0);
        await panel.closePanel(dialog);
    });

    test('S3: move the primary contact', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s3', testInfo);
        const controlTag = makeTag('s3c', testInfo);
        const {author, spare} = await seedServer(opsApi, tag, {people: ['spare']});
        const [{submissionId}, control] = await Promise.all([
            opsApi.createSubmission({
                tag,
                context: SERVER,
                submitter: author,
                title: `Submission ${tag}`,
            }),
            opsApi.createSubmission({
                tag: controlTag,
                context: SERVER,
                submitter: spare,
                title: `Submission ${controlTag}`,
            }),
        ]);

        const page = await (await asUser(MANAGER)).newPage();
        let {frame, panel} = await openContributors(page, SERVER, submissionId);
        await panel.addContributor({
            given: 'Noa',
            family: 'Petrova',
            email: `${tag}n@mail.test`,
            country: 'Canada',
        });
        const historyBefore = await readHistory(page, SERVER, submissionId);

        // "Set Primary Contact": the badge moves at once, with no
        // confirmation (Rule 10).
        await expect(panel.primaryContactBadge('Ada Author')).toBeVisible({timeout: 30_000});
        await expect(panel.setPrimaryContactButton('Ada Author')).toHaveCount(0);
        await panel.setPrimaryContact('Noa Petrova');
        await expect(panel.primaryContactBadge('Noa Petrova')).toBeVisible({timeout: 30_000});
        await expect(panel.setPrimaryContactButton('Noa Petrova')).toHaveCount(0);
        await expect(panel.primaryContactBadge('Ada Author')).toHaveCount(0);
        await expect(panel.setPrimaryContactButton('Ada Author')).toBeVisible();
        await expect(page.getByRole('dialog').filter({hasText: 'Are you sure'})).toHaveCount(0);

        // The log: one new line (Side effects). The mailbox is read at the
        // end, after the control mail.
        const historyMoved = await readHistory(page, SERVER, submissionId);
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
        const historyDeleted = await readHistory(page, SERVER, submissionId);
        expect(linesGained(historyMoved, historyDeleted)).toEqual({gained: [], lost: []});

        // The "Post" window: all requirements met, the missing contact not
        // mentioned; "Close" posts nothing.
        await frame.expectPublicationStatus('Unposted');
        const postWindow = await openPostWindow(page);
        await expect(postWindow).toContainText('All requirements have been met.');
        await expect(postWindow).not.toContainText(/contact|contributor/i);
        await frame.closePublishWindow();
        ({frame, panel} = await openContributors(page, SERVER, submissionId));
        await frame.expectPublicationStatus('Unposted');
        await expect(frame.publishingControl('Post')).toBeVisible();

        // The last contributor: "No items found." under the unchanged
        // buttons, Preview's formats empty (Rule 5).
        const historyWindow = await readHistory(page, SERVER, submissionId);
        await panel.deleteContributor('Ada Author');
        await expect(panel.emptyMessage()).toBeVisible({timeout: 30_000});
        await expect(panel.rows()).toHaveCount(0);
        for (const button of [panel.orderButton(), panel.previewButton(), panel.addContributorButton()]) {
            await expect(button).toBeVisible();
        }
        await expectPreview(panel, {Abbreviated: '', 'Publication Lists': '', Full: ''});
        // Control, second half: this delete wrote nothing either.
        const historyEmptied = await readHistory(page, SERVER, submissionId);
        expect(linesGained(historyWindow, historyEmptied)).toEqual({gained: [], lost: []});

        // … and no email to the submitter (A8).
        await expectNoMailToSubmitter(page, pkpMail, {tag, controlSubmissionId: control.submissionId, author, spare});
    });

    test('S4: record affiliations, typed and registry-backed', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s4', testInfo);
        const {manager, author} = await seedServer(opsApi, tag, {
            spec: {
                context: {
                    primaryLocale: 'en',
                    supportedLocales: ['en', 'fr_CA'],
                    supportedSubmissionLocales: ['en', 'fr_CA'],
                },
            },
        });
        await opsApi.setSite({rors: [registryRecord(MONTREAL)]});
        const {submissionId} = await opsApi.createSubmission({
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
        });

        // A typed institution: offered from its first letter as a bare
        // label, picked and added, with two actions behind its button
        // (Fields).
        let dialog = await panel.openEditPanel('Paula Varga');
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
        await panel.leaveInstitutionBox();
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
        await panel.leaveInstitutionBox();
        await panel.saveContributor(dialog);
        dialog = await panel.openEditPanel('Paula Varga');
        await expect(panel.affiliationEntries(dialog)).toHaveCount(3, {timeout: 30_000});
        await expect(panel.affiliationRow(dialog, typed)).toContainText('1 of 2 languages completed');
        await expect(panel.registryAffiliationRow(dialog, SIMON_FRASER.ror)).toBeVisible();
        await expect(panel.registryAffiliationRow(dialog, MONTREAL.ror)).toContainText('University of Montreal');

        // A refused "Edit" saves nothing (Fields; Rule 4).
        await panel.openAffiliationAction(dialog, typed, 'Edit institution name');
        await expect(boxes()).toHaveCount(2, {timeout: 30_000});
        await boxes().first().fill('');
        await panel.leaveInstitutionBox();
        await panel.saveRefused(dialog, nameRefusal().first());
        await panel.closePanel(dialog);
        ({panel} = await openContributors(page, tag, submissionId));
        dialog = await panel.openEditPanel('Paula Varga');
        await expect(panel.affiliationRow(dialog, typed)).toBeVisible({timeout: 30_000});
        await panel.openAffiliationAction(dialog, typed, 'Edit institution name');
        await expect(boxes().first()).toHaveValue(typed, {timeout: 30_000});
        await expect(boxes().nth(1)).toHaveValue('');
        await panel.closePanel(dialog);

        // Removing one (Fields).
        dialog = await panel.openEditPanel('Paula Varga');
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
                dialog = await panel.openEditPanel('Paula Varga');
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

    test('S5: manage the server\'s contributor roles', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s5', testInfo);
            const {manager, author, sectionEditor} = await seedServer(opsApi, tag, {people: ['sectionEditor']});
            const {submissionId} = await opsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}s`,
                participants: [{username: sectionEditor, role: 'sectionEditor'}],
            });

            const page = await (await asUser(manager)).newPage();
            const roles = new RolesTab(page, tag, {stages: []});
            let panel;
            /**
             * The contributor's "Edit": the choices of "Contributor's role",
             * whatever their order (A43), or with none named no such field,
             * "Affiliations" beside it being the control.
             */
            const openRoleChoice = async (names) => {
                ({panel} = await openContributors(page, tag, submissionId));
                const dialog = await panel.openEditPanel('Ada Author');
                await expect(panel.affiliationsField(dialog)).toBeVisible({timeout: 30_000});
                await expect(panel.roleRadios(dialog)).toHaveCount(names.length, {timeout: 30_000});
                await expect(dialog.getByText("Contributor's role")).toHaveCount(names.length ? 1 : 0);
                for (const name of names) {
                    await expect(panel.roleRadio(dialog, name)).toBeVisible();
                }
                return dialog;
            };

            // The roles on offer: "Author" is the server's one Author-level
            // role, so the form has no "Contributor's role" (Rule 11;
            // Fields).
            let dialog = await openRoleChoice([]);
            await panel.closePanel(dialog);
            await roles.goto();
            await expect(roles.level('Author')).toHaveText('Author');
            await expect(roles.level('Reader')).not.toHaveText('Author');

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
            dialog = await openRoleChoice(['Author', 'Guest author']);
            await expect(panel.roleRadio(dialog, 'Author')).toBeChecked();

            // The role on the contributor, its title not shown (Rules 3, 7,
            // 11). The seeded contributor has no Country (A16).
            await panel.roleRadio(dialog, 'Guest author').check();
            await panel.fillPerson({country: 'Canada'});
            await panel.saveContributor(dialog);
            await expect(panel.roleBadge('Ada Author', 'Guest author')).toBeVisible({timeout: 30_000});
            await expectPreview(panel, {Full: 'Ada Author'});

            // Renamed, with its title shown (Rules 7, 11, 12).
            await roles.goto();
            roleWindow = await roles.openEdit('Guest author');
            await roleWindow.nameBox().fill('Invited author');
            await roleWindow.optionBox(SHOW_TITLE).check();
            await roleWindow.save();
            ({panel} = await openContributors(page, tag, submissionId));
            await expect(panel.roleBadge('Ada Author', 'Invited author')).toBeVisible({timeout: 30_000});
            await expectPreview(panel, {Full: 'Ada Author (Invited author)'});

            // Two roles that cannot be removed: one a user holds, one the
            // server was created with (Rule 13).
            await roles.goto();
            for (const [name, notice] of [
                ['Author', "Can't remove Author role. Currently 1 user(s) is/are assigned to it."],
                ['Reader', "The role Reader is a default one and can't be removed."],
            ]) {
                const removal = await roles.openRemove(name);
                await removal.ok();
                await expect(roles.notice(notice)).toBeVisible({timeout: 30_000});
                await expect(roles.row(name)).toBeVisible();
            }

            // The contributor moved off the role (Rules 3, 13).
            dialog = await openRoleChoice(['Author', 'Invited author']);
            await panel.roleRadio(dialog, 'Author').check();
            await panel.saveContributor(dialog);
            await expect(panel.roleBadge('Ada Author', 'Author')).toHaveText('Author', {timeout: 30_000});

            // "Remove", and the Control: the role the server added itself,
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
            await openRoleChoice([]);
            await expect(panel.rows()).toHaveCount(1);
            await expect(panel.roleBadge('Ada Author', 'Author')).toHaveText('Author');
        });
    });

    // The app's fault, stated in Rule 13: "OK" on "Remove" deletes the role's
    // contributors with it. Enabled when the contributor is still listed
    // after it, the removal refused or their role changed.
    test.fixme('S5: a contributor whose role is removed is still listed (Rule 13: the removal deletes them from the submission; ci-triage "Found by the 3.5 build-out of U41")', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s5r', testInfo);
            const {manager, author} = await seedServer(opsApi, tag);
            const {submissionId} = await opsApi.createSubmission({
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
            await expect(panel.roleBadge('Noa Petrova', 'Guest author')).toBeVisible();

            await roles.goto();
            const removal = await roles.openRemove('Guest author');
            await removal.ok();
            ({panel} = await openContributors(page, tag, submissionId));
            await expect(panel.row('Ada Author')).toBeVisible({timeout: 30_000});
            await expect(panel.row('Noa Petrova')).toBeVisible();
        });
    });

    test('S6: readers see the contributors', {tag: '@smoke'}, async ({asUser, opsApi, page}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        await opsApi.setSite({rors: [registryRecord(MONTREAL)]});
        // A scratch server, whose archive holds the one preprint.
        const {manager, author} = await seedServer(opsApi, tag);
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
            published: true,
        });
        const bioText = `Bio statement ${tag}`;

        // The first contributor's typed institution and Bio Statement; a
        // second contributor, with the registry's institution.
        const managerPage = await (await asUser(manager)).newPage();
        await stubRegistryRecords(managerPage, [MONTREAL]);
        let {panel} = await openContributors(managerPage, tag, submissionId);
        let dialog = await panel.openEditPanel('Ada Author');
        await panel.addTypedInstitution(dialog, 'Probe Institute');
        await panel.fillRichText('biography', 'en', bioText);
        await panel.fillPerson({country: 'Canada'}); // none seeded (A16)
        await panel.leaveInstitutionBox();
        await panel.saveContributor(dialog);
        dialog = await panel.openAddPanel();
        await panel.fillPerson({
            given: 'Noa',
            family: 'Secondi',
            email: `${tag}n@mail.test`,
            country: 'Canada',
        });
        const suggestion = await panel.searchRegistry(dialog, MONTREAL.name, MONTREAL.ror);
        await suggestion.click();
        await panel.addPickedRegistryEntry(dialog);
        await expect(panel.registryAffiliationRow(dialog, MONTREAL.ror)).toBeVisible({timeout: 30_000});
        await panel.leaveInstitutionBox();
        await panel.saveContributor(dialog);

        // Control: the workflow's list marks the submitting author as the
        // primary contact, which no reader page does below (Rules 3, 10).
        ({panel} = await openContributors(managerPage, tag, submissionId));
        await expect(panel.rows()).toHaveCount(2, {timeout: 30_000});
        await expect(panel.rows().first()).toContainText('Ada Author');
        await expect(panel.primaryContactBadge('Ada Author')).toBeVisible();

        // The landing page, signed out: both in list order, by name and
        // institution; the ROR mark by its address (Rules 14, 16; A9).
        const credits = await openCredits(page, tag, submissionId);
        await expect(credits).toHaveCount(2);
        await expect(credits.locator('.name')).toHaveText(['Ada Author', 'Noa Secondi']);
        // No role is printed: each credit reads the name and the institution
        // alone (as shown, the ROR mark's drawing holding text of its own).
        await expect(credits).toHaveText(
            [/^\s*Ada Author\s+Probe Institute\s*$/, /^\s*Noa Secondi\s+University of Montreal\s*$/],
            {useInnerText: true}
        );
        await expect(credits.first().locator('.affiliation')).toHaveText('Probe Institute');
        await expect(credits.nth(1).locator('.affiliation')).toContainText('University of Montreal');
        await expect(credits.nth(1).locator(`.affiliation a[href="${MONTREAL.ror}"]`)).toBeVisible();
        await expect(credits.first().locator('a[href*="ror.org"]')).toHaveCount(0);

        // "Author Biography", in the singular (Rule 14).
        const bios = page.locator('.item.author_bios');
        await expect(bios.getByRole('heading', {name: 'Author Biography', exact: true})).toBeVisible();
        await expect(bios.locator('li .label')).toHaveCount(1);
        await expect(bios.locator('li .label')).toHaveText(/^\s*Ada Author,\s+Probe Institute\s*$/);
        await expect(bios).toContainText(bioText);
        await expect(page.getByText('Primary Contact')).toHaveCount(0);

        // A listing: the archive, its author line naming the role, and no
        // contact mark there either (Rules 7, 10, 15).
        await page.goto(`/index.php/${tag}/preprints`);
        await expect(authorLine(page, `Submission ${tag}s`)).toHaveText('Ada Author, Noa Secondi (Author)', {
            timeout: 30_000,
        });
        await expect(page.getByText('Primary Contact')).toHaveCount(0);
    });

    test('S7: keep a contributor out of publication lists', async ({asUser, opsApi, page}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: SERVER,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
            published: true,
        });
        const both = 'Alex Author, Bela Brant (Author)';

        // Scenario 6's two contributors; the submitting author's Country,
        // which the seed lacks (A16), is filled as scenario 6 fills it.
        const managerPage = await (await asUser(MANAGER)).newPage();
        let {panel} = await openContributors(managerPage, SERVER, submissionId);
        let dialog = await panel.openEditPanel('Alex Author');
        await panel.fillPerson({country: 'Canada'});
        await panel.saveContributor(dialog);
        await panel.addContributor({
            given: 'Bela',
            family: 'Brant',
            email: `${tag}b@mail.test`,
            country: 'Canada',
        });

        // "Save" with nothing changed leaves the first contributor first, in
        // the list and on the landing page (Rule 6).
        dialog = await panel.openEditPanel('Alex Author');
        await expect(panel.input('givenName', 'en')).toHaveValue('Alex');
        await panel.saveContributor(dialog);
        ({panel} = await openContributors(managerPage, SERVER, submissionId));
        await expect(panel.rows()).toHaveCount(2, {timeout: 30_000});
        await expect(panel.rows().first()).toContainText('Alex Author');
        const expectBothCredited = async () =>
            expect((await openCredits(page, SERVER, submissionId)).locator('.name')).toHaveText([
                'Alex Author',
                'Bela Brant',
            ]);
        await expectBothCredited();

        // Control: before any untick the two formats read the same (Rule 7).
        await expectPreview(panel, {'Publication Lists': both, Full: both});

        // The untick: "Publication Lists" omits the second, "Full" keeps them
        // (Rule 8; Fields), and so does the landing page (Rule 14; what the
        // archive shows is A3's).
        const setTick = async (name, ticked) => {
            const edit = await panel.openEditPanel(name);
            await expect(panel.includeInBrowseCheckbox(edit)).toBeChecked({checked: !ticked});
            await panel.includeInBrowseCheckbox(edit).setChecked(ticked);
            await panel.saveContributor(edit);
        };
        await setTick('Bela Brant', false);
        await expectPreview(panel, {'Publication Lists': 'Alex Author (Author)', Full: both});
        await expectBothCredited();

        // "Abbreviated" ignores the tick (Rule 8).
        await setTick('Bela Brant', true);
        await setTick('Alex Author', false);
        await expectPreview(panel, {
            'Publication Lists': 'Bela Brant (Author)',
            Full: both,
            Abbreviated: 'Author et al.',
        });
    });

    test('S8: require competing interests', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const {manager, author} = await seedServer(opsApi, tag);
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
        });
        const statement = 'No competing interests.';

        const page = await (await asUser(manager)).newPage();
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
            await saveSettingsPanel(page, page.locator('form').filter({has: box}));
        };
        /** The contributor's "Edit" and its "Competing Interests" field, there (1) or not (0). */
        const openEdit = async (count) => {
            ({panel} = await openContributors(page, tag, submissionId));
            const dialog = await panel.openEditPanel('Ada Author');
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
        // Its label is the same words as on a journal or press (Fields).
        await expect(panel.fieldLabel(field)).toHaveText(/^\s*Competing Interests\s*\*\s*Required\s*$/);

        // An empty statement: refused on the form (Fields). The seeded
        // contributor has no Country (A16), so one is picked first.
        await panel.fillPerson({country: 'Canada'});
        await panel.saveRefused(dialog, panel.errorSummary(dialog, 1));
        await expect(panel.fieldError(dialog, 'competingInterests', 'en')).toContainText(REQUIRED);

        // A statement: saved (Rule 4; Fields).
        await panel.fillRichText('competingInterests', 'en', statement);
        await panel.saveContributor(dialog);

        // The setting off, the field gone; on again, the field back with the
        // statement (Settings).
        await setRequirement(false);
        ({dialog} = await openEdit(0));
        await panel.closePanel(dialog);
        await setRequirement(true);
        await openEdit(1);
        await expect(panel.richTextBody('competingInterests', 'en')).toHaveText(statement, {timeout: 30_000});
    });

    test('S9: the read-only list', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s9', testInfo);
        const seed = (suffix, spec = {}) =>
            opsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: SERVER,
                submitter: 'author.alex',
                title: `Submission ${tag}${suffix}`,
                ...spec,
            });
        const [{submissionId}, draft, posted] = await Promise.all([
            seed('s'),
            seed('d', {submitted: false}),
            seed('p', {published: true}),
        ]);

        // The Journal Manager adds the second contributor; the manager's
        // lists are the Control (Rules 2, 3).
        const managerPage = await (await asUser(MANAGER)).newPage();
        const {panel: managerPanel} = await openContributors(managerPage, SERVER, submissionId);
        await managerPanel.addContributor({
            given: 'Noa',
            family: 'Second',
            email: `${tag}n@mail.test`,
            country: 'Canada',
        });
        await expectEditableList(managerPanel, ['Alex Author', 'Noa Second']);
        const {panel: managerPosted} = await openContributors(managerPage, SERVER, posted.submissionId);
        await expectEditableList(managerPosted, ['Alex Author']);

        // A preprint server: the submitting author's list on their own
        // not-yet-posted preprint carries the full controls (OPS1), and its
        // Preview the three formats (Rule 7).
        const authorPage = await (await asUser('author.alex')).newPage();
        const lock = authorPage.getByText('This version has been posted and can not be edited.', {exact: true});
        const {panel: authorPanel} = await openContributors(authorPage, SERVER, submissionId, {author: true});
        await expectEditableList(authorPanel, ['Alex Author', 'Noa Second']);
        await expect(lock).toHaveCount(0);
        await expectPreview(authorPanel, {
            Abbreviated: 'Author et al.',
            'Publication Lists': 'Alex Author, Noa Second (Author)',
            Full: 'Alex Author, Noa Second (Author)',
        });

        // On their posted preprint: the sentence above the rows, and
        // "Preview" alone (Actors row 2; Rule 9).
        const {panel: postedPanel} = await openContributors(authorPage, SERVER, posted.submissionId, {author: true});
        await expectReadOnlyList(postedPanel, ['Alex Author']);
        await expectPrecedes(lock, postedPanel.row('Alex Author'));
        await expectPreview(postedPanel, {Full: 'Alex Author (Author)'});

        /** On the draft's wizard, from its first step to "Contributors": the editable list. */
        const expectWizardList = async (wizardPage) => {
            await expectWizardOpen(wizardPage);
            await expectStep(wizardPage, STEPS.details);
            await continueTo(wizardPage, STEPS.files);
            await continueTo(wizardPage, STEPS.contributors);
            const panel = new ContributorsScreen(wizardPage, {root: wizardPage.locator('.listPanel--contributor')});
            await expect(panel.panel().getByRole('heading', {name: 'List of Contributors'})).toBeVisible();
            await expect(panel.row('Alex Author')).toBeVisible({timeout: 30_000});
            for (const button of [panel.orderButton(), panel.previewButton(), panel.addContributorButton()]) {
                await expect(button).toBeVisible();
            }
            await expectRowButtons(panel, 'Alex Author', 1);
        };
        // The Author's draft in the wizard; the Journal Manager at its
        // address; a Section Editor not assigned to it, refused there
        // (Actors row 3).
        await authorPage.goto(wizardUrl(SERVER, draft.submissionId));
        await expectWizardList(authorPage);
        await expect(authorPage).toHaveURL(/#contributors$/);
        const draftAddress = authorPage.url();
        await managerPage.goto(draftAddress);
        await expectWizardList(managerPage);
        const editorPage = await (await asUser('sectioneditor.ana')).newPage();
        await workflowFrame(editorPage, SERVER).expectAccessDeniedPage(draftAddress, ACCESS_DENIED.role);
        await expect(editorPage.locator('.listPanel--contributor')).toHaveCount(0);
    });

    test('S12: a contributor edited by a program', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const {submissionId, publicationId} = await opsApi.createSubmission({
            tag,
            context: SERVER,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
        });
        const typed = 'Probe Institute';

        const page = await (await asUser(MANAGER)).newPage();
        await stubRegistryRecords(page);
        // "Moderator"'s number, off the server's "Roles" tab (footnote s12).
        const roles = new RolesTab(page, SERVER, {stages: []});
        await roles.goto();
        const moderator = Number((await roles.row('Moderator').getAttribute('id')).match(/(\d+)$/)[1]);

        let {panel} = await openContributors(page, SERVER, submissionId);
        let dialog = await panel.openAddPanel();
        await panel.fillPerson({
            given: 'Robin',
            family: 'Okafor',
            email: 'robin@example.test',
            country: 'Canada',
        });
        await panel.addTypedInstitution(dialog, typed);
        await panel.leaveInstitutionBox();
        await panel.saveContributor(dialog);

        /** A reload of "Contributors": the row, its badge, and its "Edit" read and closed. */
        const readAfterReload = async (name, {email = 'robin@example.test', institutions = [typed]} = {}) => {
            ({panel} = await openContributors(page, SERVER, submissionId));
            await expect(panel.rows()).toHaveCount(2, {timeout: 30_000});
            await expect(panel.row(name)).toBeVisible();
            await expect(panel.roleBadge(name, 'Author')).toBeVisible();
            dialog = await panel.openEditPanel(name);
            await expect(panel.input('email')).toHaveValue(email, {timeout: 30_000});
            await expect(panel.input('country').locator('option:checked')).toHaveText('Canada');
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
        expect(await edit({userGroupId: moderator, email: 'kim@example.test'}, 400)).toEqual({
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

    test('S13: role names in the reader\'s language', async ({asUser, opsApi, browser}, testInfo) => {
        test.slow();
        test.setTimeout(480_000);
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s13', testInfo);
            // English primary, French under "UI" and "Forms" alone (footnote
            // s13).
            const usernames = await seedServer(opsApi, tag, {
                spec: {
                    context: {
                        primaryLocale: 'en',
                        supportedLocales: ['en', 'fr_CA'],
                        supportedFormLocales: ['en', 'fr_CA'],
                    },
                },
            });
            const title = `Submission ${tag}s`;
            const {submissionId} = await opsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: usernames.author,
                title,
                published: true,
            });
            const {submissionId: secondId} = await opsApi.createSubmission({
                tag: `${tag}u`,
                context: tag,
                submitter: usernames.author,
                title: `Submission ${tag}u`,
            });

            /**
             * The archive's author line in one language, and the landing
             * page's credits, which print no role: signed out, a browser
             * context to each read, since a /fr_CA/ visit switches the
             * session's language.
             */
            const expectReaderPages = async (locale, line, names) => {
                const {reader, close} = await signedOut(browser);
                await reader.goto(`/index.php/${tag}/${locale}/preprints`);
                await expect(reader.locator('html')).toHaveAttribute('lang', locale === 'en' ? /^en/ : /^fr/);
                await expect(authorLine(reader, title)).toHaveText(line, {timeout: 30_000});
                const credits = await openCredits(reader, `${tag}/${locale}`, submissionId);
                await expect(credits).toHaveText(names.map((name) => new RegExp(`^\\s*${name}\\s*$`)));
                await close();
            };

            // The French pages before, and the English ones (Rules 11, 14,
            // 15a).
            await expectReaderPages('fr_CA', 'Ada Author (Auteur-e)', ['Ada Author']);
            await expectReaderPages('en', 'Ada Author (Author)', ['Ada Author']);

            // "Add Contributor" with French under "Forms" alone (Settings;
            // Rules 3, 4, 6).
            const page = await (await asUser(usernames.manager)).newPage();
            let {panel} = await openContributors(page, `${tag}/en`, secondId);
            let dialog = await panel.openAddPanel();
            await panel.fillPerson({given: 'Claire', email: 'claire@example.test', country: 'Canada'});
            await expect(panel.roleRadios(dialog)).toHaveCount(0);
            await panel.saveContributor(dialog);
            await expect(panel.roleBadge('Claire', 'Author')).toBeVisible({timeout: 30_000});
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
            await expect(panel.roleBadge('Noor Haddad', 'Guest author')).toBeVisible();

            // A Preferred Public Name saved in English alone, read in both
            // languages (Fields; Rule 3); the French read is the manager's
            // last.
            dialog = await panel.openEditPanel('Ada Author');
            await panel.fillPerson({preferred: 'Dr. Ilse Moravec', country: 'Canada'});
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
                'Ada Author',
                'Noor Haddad',
            ]);
            await expectReaderPages('en', 'Dr. Ilse Moravec (Author); Noor Haddad (Guest author)', [
                'Dr\\. Ilse Moravec',
                'Noor Haddad',
            ]);
        });
    });

    test('S14: a submission in a language the author\'s profile lacks', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s14', testInfo);
        const institution = 'Quayside Harbour Institute';
        const bothLanguages = ['en', 'fr_CA'];
        const {manager, author} = await seedServer(opsApi, tag, {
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
        const {submissionId: englishId} = await opsApi.createSubmission({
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
        await page.goto(`/index.php/${tag}/en/submission`);
        await beginSubmission(page, {title: 'Essai', language: 'French (Canada)'});
        const draftId = Number(new URL(page.url()).searchParams.get('id'));
        /** The draft in the wizard, walked from its first step to "Contributors". */
        const toContributors = async (wizardPage) => {
            await wizardPage.goto(wizardUrl(tag, draftId, {localePrefix: '/en'}));
            await expectWizardOpen(wizardPage);
            await expectStep(wizardPage, STEPS.details);
            await continueTo(wizardPage, STEPS.files);
            await continueTo(wizardPage, STEPS.contributors);
            const panel = new ContributorsScreen(wizardPage, {root: wizardPage.locator('.listPanel--contributor')});
            await expect(panel.rows()).toHaveCount(1, {timeout: 30_000});
            return panel;
        };
        let panel = await toContributors(page);
        await expect(panel.row('Quilla Brandt')).toBeVisible();

        // The same row in French screens (Cross-feature interactions).
        await page.goto(wizardUrl(tag, draftId, {localePrefix: '/fr_CA'}));
        await expect(page.locator('html')).toHaveAttribute('lang', /^fr/);
        await expect(page.locator('.pkpSteps__buttons')).toBeVisible({timeout: 30_000});
        await primaryTo(page, 'files');
        await primaryTo(page, 'contributors');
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
        let dialog = await panel.openEditPanel('Quilla Brandt');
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
        dialog = await panel.openEditPanel('Quilla Brandt');
        await panel.fillPerson({country: 'Canada'}); // none on the profile (A16)
        await panel.addTypedInstitution(dialog, 'Fresh Institute');
        await expect(panel.affiliationRow(dialog, 'Fresh Institute')).toContainText('1 of 2 languages completed');
        await expectNames(dialog, 'Fresh Institute', [
            ['French (Canada)', 'Fresh Institute'],
            ['English', ''],
        ]);
        await panel.leaveInstitutionBox();
        await panel.saveContributor(dialog);

        // Control: on the submission in English a fresh entry is complete
        // with its English box alone (Fields "Affiliations").
        ({panel} = await openContributors(managerPage, `${tag}/en`, englishId));
        dialog = await panel.openEditPanel('Quilla Brandt');
        await panel.addTypedInstitution(dialog, 'Fresh Institute');
        await expect(panel.affiliationRow(dialog, 'Fresh Institute')).toContainText('All translations available');
        await expectNames(dialog, 'Fresh Institute', [['English', 'Fresh Institute']]);
        await expect(panel.affiliationRow(dialog, 'Fresh Institute')).not.toContainText('French');
        await panel.closePanel(dialog);
    });

    test('S15: the "CRediT Plugin"\'s roles', async ({asUser, opsApi, page: reader}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s15', testInfo);
        const {manager, author} = await seedServer(opsApi, tag);
        const {submissionId} = await opsApi.createSubmission({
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
            const dialog = await panel.openEditPanel('Ada Author');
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
        await panel.fillPerson({country: 'Canada'}); // none seeded (A16)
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
