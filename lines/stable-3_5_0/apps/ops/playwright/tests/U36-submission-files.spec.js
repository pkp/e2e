// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U36-submission-files.spec.js
 *
 * Submission files — the OPS suite of stable-3_5_0: S11 alone, the absence
 * scenario. A preprint server's workflow is the single Production stage and
 * lists no files (register OPS1); what is left of the feature there is the
 * upload wizard of a galley's file and of a discussion's "Attached Files",
 * and that file's "More Information". Every absence is read settled beside a
 * positive control (PRINCIPLES M4, M6).
 * Spec: lines/stable-3_5_0/docs/specs/U36-submission-files.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A1–A22, A24–A36, OJS1, OPS2. S11
 * passes A5 (what "Current file" names on "Change File") and reads it
 * neither way.
 *
 * Seeding: scenario endpoints only; the seeded server and its roster are
 * read-only (A1, A7). S11 seeds one submitted preprint of `author.alex` with
 * the galley "PDF", whose file is `admin`'s and never renamed, so the
 * manager's "Cancel" puts it back (Rule 9; spec footnote s0). No discussion
 * is saved, so no email leaves. The seeded server's section stores no
 * abstract word limit, so the Author's panel, which lands on "Title &
 * Abstract", opens under an "Error" window: `openPanelSettled()` answers it.
 */
const fs = require('fs');
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {
    UploadWizard,
    InformationCenter,
    WIZARD_STEPS,
    recordBrowserDialogs,
} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {ProductionStagePage, DISCUSSIONS_PANEL} = require('../pages/ProductionStagePages.js');
const {GalleyFilesPage} = require('../pages/SubmissionFilesPages.js');

const SERVER = 'publicknowledge';
const MANAGER = 'manager.maya';
const AUTHOR = 'author.alex';

/** The preprint server's single stage entry (OPS1). */
const OPS_STAGES = ['Production'];

/** The wizard's titles where a preprint server opens it (Rule 5). */
const GALLEY_UPLOAD = 'Upload a File Ready for Publication';

/** Step 1's component drop-down on a preprint server (Fields). */
const COMPONENT_LABEL = 'Preprint Component';
const COMPONENT_PLACEHOLDER = 'Select preprint component';
const COMPONENT = 'Preprint Text';

/** What "More Information" holds for a role it refuses (Actors row 4). */
const REFUSED = 'The current role does not have access to this operation.';

/** An upload fixture's path. */
const fx = (name) => path.join(__dirname, '..', 'fixtures', 'files', name);

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u36${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The download is saved as `name` and is that fixture, byte for byte. */
async function expectDownloadOf(download, name) {
    expect(download.suggestedFilename()).toBe(name);
    const got = fs.readFileSync(await download.path());
    expect(got.equals(fs.readFileSync(fx(name))), `the download is "${name}"`).toBe(true);
}

/** Pick another file with the upload box's "Change File", as a person does; it uploads. */
async function changeFileInBox(page, wizard, name) {
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser', {timeout: 30_000}),
        wizard.changeFileButton().click(),
    ]);
    await chooser.setFiles(fx(name));
    await expect(wizard.uploadBox()).toContainText(name, {timeout: 30_000});
    await expect(wizard.continueButton()).toBeEnabled({timeout: 30_000});
}

/**
 * On a stage's or the Author's discussions list: "Add discussion", then
 * "Upload File" in "Attached Files" through the wizard's three steps with
 * "preprint.pdf" as "Preprint Text". Returns the form's files list, which
 * then lists the file.
 */
async function attachToNewDiscussion(discussions) {
    const form = await discussions.openAdd();
    const upload = await form.files.openUpload(); // titled "Upload a Discussion File", on the three steps
    await expect(upload.text(COMPONENT_LABEL)).toBeVisible();
    await upload.attach(fx('preprint.pdf'), {component: COMPONENT});
    await upload.continueToDetails('preprint.pdf');
    await upload.continueToConfirm();
    await upload.complete();
    await expect(form.files.row('preprint.pdf')).toHaveCount(1, {timeout: 30_000});
    await expect(form.files.rows()).toHaveCount(1);
    return form.files;
}

test.describe('submission files (U36) — OPS', () => {
    test('S11: no file lists on a preprint server', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);

        // Given: a submitted preprint whose galley "PDF" holds "preprint.pdf".
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: SERVER,
            submitter: AUTHOR,
            title: `Preprint ${tag}`,
            galleys: [{label: 'PDF', file: 'preprint.pdf'}],
        });

        const page = await (await asUser(MANAGER)).newPage();
        const asked = recordBrowserDialogs(page);
        const stage = new ProductionStagePage(page, SERVER, {appContext});
        const workflow = stage.frame;
        const galleys = new GalleyFilesPage(page, workflow);

        // ── The workflow, and the control ────────────────────────────────
        // At "Production", the "Workflow" group's one entry, the stage shows
        // its "Discussions" and "Participants" panels, the scenario's
        // control, and no other panel: no file list, no "Upload" and no
        // "Upload/Select Files" (OPS1; Purpose).
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStageHeading('Production');
        await expect.poll(() => workflow.stageLabels(), {timeout: 30_000}).toEqual(OPS_STAGES);
        await stage.expectPanels();
        await expect(stage.discussionsAddButton()).toBeVisible();
        await galleys.expectNoFileLists();

        // ── A new galley's file, cancelled ───────────────────────────────
        // "Galleys" › "Add galley", "Second copy", "Save": the wizard opens
        // on its three steps, "Preprint Component" on "Select preprint
        // component" (Rule 5; Fields).
        await galleys.select();
        await galleys.expectLabels(['PDF']);
        await galleys.addGalley('Second copy');
        const wizard = new UploadWizard(page, GALLEY_UPLOAD);
        await wizard.expectOpen();
        await expect(wizard.steps()).toHaveText(WIZARD_STEPS);
        await expect(wizard.dialog().getByText(COMPONENT_LABEL).first()).toBeVisible();
        expect(await wizard.selectedText(wizard.componentSelect())).toBe(COMPONENT_PLACEHOLDER);

        // Attach "preprint.pdf" as "Preprint Text" and press "Cancel":
        // nothing asks and the window closes (Rules 7, 7a).
        await wizard.chooseComponent(COMPONENT);
        await wizard.attach(fx('preprint.pdf'), 'preprint.pdf');
        await galleys.listReloadedAfter(() => wizard.cancel());
        expect(asked.messages, '"Cancel" asks nothing').toEqual([]);

        // The page lists "Second copy" without a file: its name fetches
        // none, where the name "PDF" downloads "preprint.pdf" (Rule 7a).
        await galleys.expectLabels(['PDF', 'Second copy']);
        await expectDownloadOf(await galleys.expectNameFetchesNone('Second copy', 'PDF'), 'preprint.pdf');

        // ── "Change File", a second pick, then "Cancel" ──────────────────
        // The same wizard with an upload box and no component or file list
        // (Rule 9a). What "Current file" names is A5, read neither way.
        await galleys.choose('PDF', 'Change File');
        await wizard.expectOpen();
        await expect(wizard.steps()).toHaveText(WIZARD_STEPS);
        await wizard.expectUploadBoxShown();
        await expect(wizard.componentSelect()).toHaveCount(0);
        await expect(wizard.reviseSelect()).toHaveCount(0);

        // "replacement.pdf", then "preprint.docx" through the upload box's
        // "Change File", then "Cancel": the window closes and "PDF" serves
        // "preprint.pdf" as before (Rule 9b).
        await wizard.attach(fx('replacement.pdf'), 'replacement.pdf');
        await changeFileInBox(page, wizard, 'preprint.docx');
        await galleys.listReloadedAfter(() => wizard.cancel());
        await galleys.expectLabels(['PDF', 'Second copy']);
        await expectDownloadOf(await galleys.download('PDF'), 'preprint.pdf');

        // ── A discussion's "Attached Files" ──────────────────────────────
        // "Production" › "Add discussion" › "Upload File": "Upload a
        // Discussion File" on the same three steps; walked to "Complete",
        // "Attached Files" lists "preprint.pdf" (Purpose; Rule 5).
        await workflow.selectStage('Production');
        await stage.discussions.expectOpen();
        const files = await attachToNewDiscussion(stage.discussions);

        // ── "More Information" ───────────────────────────────────────────
        // Behind the row's arrow: "Information Center: preprint.pdf" opens
        // on "History", the first of its two tabs, whose rows include the
        // upload's line (Rules 13, 13a, 16c).
        await files.openMoreInformation('preprint.pdf');
        const info = new InformationCenter(page, 'preprint.pdf');
        await info.expectOpen();
        await expect(info.tabs()).toHaveText(['History', 'Notes']);
        await info.expectTab('History');
        await info.expectHistoryLoaded();
        await expect
            .poll(() => info.historyEvents(), {timeout: 30_000})
            .toContain(`A file "preprint.pdf" was uploaded for submission ${submissionId} by ${MANAGER}.`);

        // ── The Author, refused the same window ──────────────────────────
        // From My Submissions, "Discussions" › "Add discussion", the same
        // file attached the same way: "More Information" opens the window
        // with the refusal alone, although the file is the Author's own
        // (Actors row 4). The manager's window above is the control.
        const authorPage = await (await asUser(AUTHOR)).newPage();
        recordBrowserDialogs(authorPage);
        const mySubmissions = new MySubmissionsPage(authorPage, SERVER);
        const own = new ProductionStagePage(authorPage, SERVER, {appContext});
        await mySubmissions.goto();
        const row = await mySubmissions.findRowByTag(tag);
        await mySubmissions.openPanelSettled(() => mySubmissions.viewButton(row).click());
        await own.frame.expectOpen(submissionId);
        await own.frame.selectPage(DISCUSSIONS_PANEL);
        await own.discussions.expectOpen();
        const ownFiles = await attachToNewDiscussion(own.discussions);
        await ownFiles.openMoreInformation('preprint.pdf');
        await new GalleyFilesPage(authorPage, own.frame).expectInformationRefused('preprint.pdf', REFUSED);
    });
});
