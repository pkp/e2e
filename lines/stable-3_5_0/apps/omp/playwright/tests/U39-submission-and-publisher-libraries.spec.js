// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U39-submission-and-publisher-libraries.spec.js
 *
 * Submission & Publisher Libraries — the OMP suite of stable-3_5_0, one
 * test per canonical scenario the spec runs on a press (S1–S7), in the
 * press's own words: the "Press Library" (the Settings tab and the list
 * heading), the Press Manager, the Press editor, a Series editor in the
 * Section Editor's part (S3), a monograph; "Contracts" heads every type
 * list (OMP1).
 * Spec: lines/stable-3_5_0/docs/specs/U39-submission-and-publisher-libraries.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A1 🐞: S5 presses "Editor contract" only as the Translator and as the
 *   Copyeditor of the press whose Copyeditor role has the Submission stage.
 * - A6 ❓: no test reads the Author's arrow on a file someone else added.
 * - A9 🐞, A12 🐞: every download waits until the list has been drawn again
 *   (the app's two-second timer ends there) before anything else is pressed.
 * - A10 ❓: the "403 Forbidden" pages are read by their text, never by the
 *   status they are sent with.
 * - A11 🐞: S1 and S2 press Tab before Escape, a press beside the window
 *   and Back, and after an "OK" refused for a missing file leave by the
 *   foot's "Cancel".
 * - A3 🐞, A4 🐞, A5 🐞, A7 ❓.
 *
 * S1's "OK" before the upload reads the page notice of `editor.diana`, a
 * trivial notification any page of that account may fetch first
 * (parallel lesson 2); the spec puts S1 on the roster Editor.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (A1, A7). S1 runs on publicknowledge on its own monograph
 * (a unique tag, M5; series `monographs`), with no downloaded name read and
 * nothing deleted; S2–S7 run on scratch presses with throwaway accounts, as
 * footnote s says (stored names collide across workers on publicknowledge).
 * A file a Given names is seeded with `libraryFiles[]` on the context or the
 * submission; S5's second press ticks the Copyeditor's Submission stage
 * with `roles.copyeditor.stages`. Every window close, page leave and
 * sign-in change runs with a browser-dialog recorder on the page; the
 * question is asserted where S1 and S2 quote it. Downloads are read through
 * Playwright's download event; the public address through its response
 * headers in a signed-out context (headless Chromium turns an inline PDF
 * into a download), a refusal through the page's text. Every absence is
 * read settled and paired with a positive control taken the same way
 * (M4, M6). Waits are web-first (A5). Everything runs in the parallel
 * `omp` project.
 */
const fs = require('fs');
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {recordBrowserDialogs, captureDownload} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    DELETE_QUESTION,
    REQUIRED,
    DROP_PROMPT,
    FORBIDDEN,
    FILE_REQUIRED,
    NAME_REQUIRED,
    FILE_SIZE_ERROR,
    pageNotices,
    expectNoticeComesAndGoes,
    holdUploads,
    LibraryList,
    SubmissionLibraryWindow,
    PublisherLibraryTab,
    LibraryFileWindow,
    publicAddress,
    readAddress,
    expectOpensInTab,
    pastCloseWindow,
} = require('../../../../shared/playwright/pages/LibraryPages.js');
const {DecisionWizardPage, ComposerPage, LIBRARY_FILES_WINDOW} = require('../pages/DecisionWizardPages.js');
const {closeTab} = require('../../../../shared/playwright/support/tabs.js');
const {motionEnded} = require('../../../../shared/playwright/support/motion.js');

const PRESS = 'publicknowledge';
const EDITOR = 'editor.diana';
const AUTHOR = 'author.alex';

/** The press's library name: the Settings tab and the list heading (Rules 6, 9). */
const PUBLISHER_LIBRARY = 'Press Library';
/** The same with the screens in French. */
const FRENCH_PUBLISHER_LIBRARY = 'Bibliothèque de la presse';

/** The "Type" list's groups, in order (Fields "Type"; "Contracts" is a press's own, OMP1). */
const TYPES = ['Contracts', 'Marketing', 'Permissions', 'Reports', 'Other'];

/** The "Add a file" window's fields (Fields). */
const ADD_FIELDS = ['Name', 'Type', 'Description', 'File'];

/** An upload fixture's path. */
const fx = (name) => path.join(__dirname, '..', 'fixtures', 'files', name);
const ARTICLE_PDF = fx('article.pdf');
const REPLACEMENT_PDF = fx('replacement.pdf');
const ARTICLE_SIZE = fs.statSync(ARTICLE_PDF).size;
const REPLACEMENT_SIZE = fs.statSync(REPLACEMENT_PDF).size;

/** A file with nothing in it (footnote s: a buffer, not a fixture). */
const EMPTY_FILE = {name: 'empty.txt', mimeType: 'text/plain', buffer: Buffer.alloc(0)};

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u39${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** A roster or throwaway account's address. */
const mailOf = (username) => `${username}@mail.test`;

/**
 * A page as `username`, with a browser-dialog recorder (every window close,
 * page leave and navigation below may ask), the workflow frame and the
 * Submission Library window.
 */
async function pageAs(asUser, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    const dialogs = recordBrowserDialogs(page);
    const frame = new WorkflowPage(page, contextPath);
    const library = new SubmissionLibraryWindow(page, frame);
    return {page, dialogs, frame, library};
}

/** The page notice reading `text` stands at the top right of the page. */
async function expectAtTopRight(page, text) {
    const notice = pageNotices(page, text);
    await motionEnded(notice);
    const box = await notice.boundingBox();
    const viewport = page.viewportSize();
    expect(box, 'the notice has a box').toBeTruthy();
    expect(box.x + box.width / 2).toBeGreaterThan(viewport.width / 2);
    expect(box.y + box.height / 2).toBeLessThan(viewport.height / 2);
}

/**
 * The refusal of an "OK" pressed before the file has uploaded (Rule 3a):
 * the window stays open with "Early agreement" and "Permissions", nothing
 * shows inside it (its message area empty, no field refusal, the
 * sentence nowhere in the window), and the page notice appears at the top
 * right, outside the window (the positive control of the window's
 * silence), then goes by itself.
 */
async function expectRefusedBeforeUpload(page, add) {
    await expectNoticeComesAndGoes(page, FILE_REQUIRED, async () => {
        await expectAtTopRight(page, FILE_REQUIRED);
        await expect(add.heading()).toBeVisible();
        await expect(add.nameBox()).toHaveValue('Early agreement');
        await add.expectSelectedType('Permissions');
        await expect(add.messageArea()).toHaveText('');
        await expect(add.form().locator('label.error')).toHaveCount(0);
        await expect(add.dialog()).not.toContainText(FILE_REQUIRED);
    });
}

/**
 * A deleted file's download address (the address its name downloaded
 * from: `FileApiHandler` `downloadLibraryFile`, spec note s), opened in a
 * second page of the same signed-in browser: a bare page reading "403
 * Forbidden" and nothing else, no download (Rule 5). The second page is
 * closed after.
 */
async function expectDeletedDownloadForbidden(page, address) {
    expect(address).toMatch(/download-?library-?file\?.*libraryFileId=\d+/i);
    const tab = await page.context().newPage();
    try {
        const answer = await readAddress(tab, address);
        expect(answer.downloaded).toBe(false);
        await expect(tab.locator('body')).toHaveText(FORBIDDEN);
    } finally {
        await closeTab(tab);
    }
}

/** An address of a press closed to the public, typed signed out: the Login page shows, not the file (Rule 10d). */
async function expectLoginPage(page, address) {
    const answer = await readAddress(page, address);
    expect(answer.downloaded).toBe(false);
    expect(new URL(answer.url).pathname).toMatch(/\/login$/);
    await new LoginPage(page).expectForm();
}

/** A signed-out page (a fresh context without cookies), with its own dialog recorder. */
async function signedOutPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    const page = await context.newPage();
    recordBrowserDialogs(page);
    return {context, page};
}

test.describe('submission and publisher libraries', () => {
    test('S1: a file shared through the Submission Library', {tag: '@smoke'}, async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        // Given: the Editor, on a submission its Author submitted, whose
        // Submission Library is empty (footnote s, recipe 1).
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: PRESS,
            submitter: AUTHOR,
            series: 'monographs',
            title: `Submission ${tag}`,
        });

        // The submission is opened from another page of the same tab, so
        // that the browser's Back has a page to return to.
        const ed = await pageAs(asUser, EDITOR, PRESS);
        const earlierPage = `/index.php/${PRESS}/en/user/profile`;
        await ed.page.goto(earlierPage);
        await ed.frame.gotoEditorial(submissionId);

        // ── The empty window ─────────────────────────────────────────────
        // "Library": "Submission Library" with "Add a file" and "View
        // Document Library" and, under them, the five type groups, "Contracts"
        // first, each "No Items" (Rule 1; Fields "Type"; OMP1).
        await ed.library.open();
        const list = ed.library.list();
        await expect(list.actionLinks()).toHaveText(['Add a file', 'View Document Library']);
        await list.expectGroups(TYPES);
        await list.expectAllEmpty(TYPES);

        // ── "Add a file" refused ─────────────────────────────────────────
        // The window: "Name", "Type" on "Choose One", "Description", and
        // under "File" the drop area with "Upload File"; "OK" with nothing
        // filled: "This field is required." under "Name" and for "Type".
        let add = await list.openAdd();
        expect(await add.fieldLabels()).toEqual(ADD_FIELDS);
        await add.expectSelectedType('Choose One');
        await expect(add.nameBox()).toHaveValue('');
        await expect(add.descriptionBox()).toHaveValue('');
        await expect(add.uploadArea()).toContainText(DROP_PROMPT);
        await expect(add.uploadFileButton()).toBeVisible();
        await add.okButton().click();
        await expect(add.fieldError('name')).toHaveText(REQUIRED, {timeout: 30_000});
        await expect(add.fieldError('type')).toHaveText(REQUIRED);
        await expect(add.heading()).toBeVisible();

        // ── Closing a changed window ─────────────────────────────────────
        // "Draft name" typed, the close button: the browser asks; "Cancel"
        // keeps the window with the name (Rule 3b).
        await add.typeName('Draft name');
        await add.expectAsks(ed.dialogs, 'close', 'dismiss', 'Draft name');

        // ── The Escape key and a press beside the window ─────────────────
        // Tab out of "Name", Escape: the same question, "Cancel"; the page
        // beside the window: the same (Rule 3b).
        await add.leaveName();
        await add.expectAsks(ed.dialogs, 'escape', 'dismiss', 'Draft name');
        await add.expectAsks(ed.dialogs, 'beside', 'dismiss', 'Draft name');

        // ── Closed without saving ────────────────────────────────────────
        // The close button, "OK": the window closes and nothing is added.
        // Then "Add a file", "Draft name", the foot's "Cancel": closed
        // without asking, nothing added (Rules 3, 3b).
        await add.expectAsks(ed.dialogs, 'close', 'accept', 'Draft name');
        await list.expectAllEmpty(TYPES);
        const asked = ed.dialogs.messages.length;

        add = await list.openAdd();
        await add.typeName('Draft name');
        await add.cancel();
        expect(ed.dialogs.messages).toHaveLength(asked);
        await list.expectAllEmpty(TYPES);
        await list.expectNotListed('Draft name');

        // ── The browser's Back ───────────────────────────────────────────
        // "Draft name" typed and left with Tab, Back: the browser's
        // leave-page question; left: the earlier page. The submission again:
        // every group still "No Items" (Rules 3b, 3d).
        add = await list.openAdd();
        await add.typeName('Draft name');
        await add.leaveName();
        await ed.page.goBack();
        await expect(ed.page).toHaveURL(new RegExp(`${earlierPage}$`));
        expect(ed.dialogs.types.slice(asked)).toEqual(['beforeunload']);
        await ed.frame.gotoEditorial(submissionId);
        await ed.library.open();
        await list.expectAllEmpty(TYPES);

        // ── "OK" before the upload ───────────────────────────────────────
        // "Early agreement", "Permissions", no file, "OK": the window stays
        // with both values, nothing inside it, and the page notice appears
        // at the top right and goes by itself. Then article.pdf chosen, its
        // upload held back (footnote s), "OK": the same. The foot's
        // "Cancel": closed, every group "No Items" (Fields "File"; Rules
        // 3a, 3b, 3c). The close button is never pressed after the refusal
        // (A11).
        add = await list.openAdd();
        await add.nameBox().fill('Early agreement');
        await add.chooseType('Permissions');
        await expect(add.messageArea()).toBeAttached();
        const askedBefore = ed.dialogs.messages.length;
        await add.okRefused();
        await expectRefusedBeforeUpload(ed.page, add);

        const uploads = await holdUploads(ed.page);
        await add.chooseFile(ARTICLE_PDF);
        await uploads.intercepted;
        await expect(add.changeFileButton()).toHaveCount(0);
        await add.okRefused();
        await expectRefusedBeforeUpload(ed.page, add);
        await uploads.release();
        await add.cancel();
        expect(ed.dialogs.messages).toHaveLength(askedBefore);
        await list.expectAllEmpty(TYPES);
        await list.expectNotListed('Early agreement');

        // ── "Add a file" ─────────────────────────────────────────────────
        // "Author agreement", "Permissions", article.pdf: the button reads
        // "Change File"; "OK": the row under "Permissions", a link, the row
        // starting with an arrow; the other groups still "No Items" (Rules
        // 2, 3).
        add = await list.openAdd();
        await add.nameBox().fill('Author agreement');
        await add.chooseType('Permissions');
        await add.upload(ARTICLE_PDF);
        await expect(add.changeFileButton()).toBeVisible();
        await expect(add.uploadFileButton()).toHaveCount(0);
        await add.ok();
        await list.expectFiles('Permissions', ['Author agreement']);
        await expect(list.nameLink('Author agreement')).toBeVisible();
        await list.expectArrowFirst('Author agreement');
        await list.expectNotEmpty('Permissions');
        await list.expectAllEmpty(['Contracts', 'Marketing', 'Reports', 'Other']);

        // ── The Author's list ────────────────────────────────────────────
        // From "My Submissions": "Library" lists "Author agreement" under
        // "Permissions" (Actors row 1; Rule 1).
        const au = await pageAs(asUser, AUTHOR, PRESS);
        await au.frame.gotoAuthor(submissionId);
        await au.library.open();
        const auList = au.library.list();
        await auList.expectFiles('Permissions', ['Author agreement']);

        // ── The Author's download {OJS OMP} ──────────────────────────────
        // The file downloads and the page stays (Actors row 3; Rule 8a).
        const auDownload = await auList.download('Author agreement');
        expect(auDownload.download.suggestedFilename()).toMatch(/\.pdf$/);
        expect(auDownload.after).toBe(auDownload.before);
        await expect(au.library.heading()).toBeVisible();

        // ── The Author adds a file ───────────────────────────────────────
        // "Signed permission" joins "Author agreement" under "Permissions",
        // in no set order (Actors row 2; Rules 1, 3).
        add = await auList.openAdd();
        await add.add({name: 'Signed permission', type: 'Permissions', file: ARTICLE_PDF});
        await auList.expectFiles('Permissions', ['Author agreement', 'Signed permission']);

        // ── The Editor reads it ──────────────────────────────────────────
        // "Library" again: both under "Permissions"; "Signed permission"
        // downloads and the page stays (Actors row 3; Rule 8a).
        await ed.library.close();
        await ed.library.open();
        await list.expectFiles('Permissions', ['Author agreement', 'Signed permission']);
        const edDownload = await list.download('Signed permission');
        expect(edDownload.download.suggestedFilename()).toMatch(/\.pdf$/);
        expect(edDownload.after).toBe(edDownload.before);
        await expect(ed.library.heading()).toBeVisible();

        // ── Control ──────────────────────────────────────────────────────
        // "Activity Log": "History" holds lines, none naming either file
        // (Rule 12).
        await ed.library.close();
        const log = new ActivityLogWindow(ed.page, ed.frame);
        await pastCloseWindow(ed.page);
        await log.open();
        const lines = await log.historyLines();
        expect(lines.length).toBeGreaterThan(0);
        for (const line of lines) {
            expect(line.event).not.toContain('Author agreement');
            expect(line.event).not.toContain('Signed permission');
        }
    });

    test('S2: the Publisher Library on the Settings tab', async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const manager = `${tag}mg`;
        // Given: the Press Manager of a scratch press whose Press
        // Library is empty (footnote s, recipe 2).
        await ompApi.createContext({tag, context: {name: `Press ${tag}`}, users: [user(manager, 'Mona', 'Manager', ['manager'])]});

        const mg = await pageAs(asUser, manager, tag);
        const tab = new PublisherLibraryTab(mg.page, tag, PUBLISHER_LIBRARY);

        // ── The tab ──────────────────────────────────────────────────────
        // "Workflow Settings" › "Press Library": the list headed so,
        // "Add a file" above it and no "View Document Library", every group
        // "No Items" (Rules 1, 9).
        await tab.goto();
        const list = tab.list();
        await expect(list.heading()).toHaveText(PUBLISHER_LIBRARY);
        await expect(list.actionLinks()).toHaveText(['Add a file']);
        await expect(list.viewDocumentLibraryLink()).toHaveCount(0);
        await list.expectGroups(TYPES);
        await list.expectAllEmpty(TYPES);

        // ── A name of blanks ─────────────────────────────────────────────
        // Three spaces, "Other", article.pdf, "OK": the window stays and
        // the notice shows at the top right; the foot's "Cancel": closed,
        // "Other" still "No Items" (Fields "Name"; Rule 3).
        let add = await list.openAdd();
        await add.typeName('   ');
        await add.chooseType('Other');
        await add.upload(ARTICLE_PDF);
        await add.okRefused();
        await expectNoticeComesAndGoes(mg.page, NAME_REQUIRED, async () => {
            await expectAtTopRight(mg.page, NAME_REQUIRED);
            await expect(add.heading()).toBeVisible();
        });
        await add.cancel();
        await list.expectEmpty('Other');

        // ── An empty file ────────────────────────────────────────────────
        // "Empty notes", "Other", empty.txt: the area reads "File size
        // error." and offers "Upload File" again; "OK": the window stays,
        // with the notice of a missing file; "Cancel": closed, "Other"
        // still "No Items" (Fields "File"; Rule 3a).
        add = await list.openAdd();
        await add.typeName('Empty notes');
        await add.chooseType('Other');
        await add.chooseFile(EMPTY_FILE);
        await expect(add.uploadArea()).toContainText(FILE_SIZE_ERROR, {timeout: 30_000});
        await expect(add.uploadFileButton()).toBeVisible();
        await expect(add.changeFileButton()).toHaveCount(0);
        await add.okRefused();
        await expectNoticeComesAndGoes(mg.page, FILE_REQUIRED, async () => {
            await expectAtTopRight(mg.page, FILE_REQUIRED);
            await expect(add.heading()).toBeVisible();
        });
        await add.cancel();
        await list.expectEmpty('Other');
        await list.expectNotListed('Empty notes');

        // ── "Public Access" in "Add a file" ──────────────────────────────
        // Unticked, the sentence and an address ending "/downloadPublic/id";
        // "Journal guide", "Other", article.pdf, ticked, "OK": listed under
        // "Other" (Fields "Public Access"; Rule 3).
        add = await list.openAdd();
        await expect(add.publicAccessBox()).not.toBeChecked();
        await expect(add.publicAccessSentence()).toBeVisible();
        await expect(add.publicAddress()).toHaveText(/\/downloadPublic\/id$/);
        await add.add({name: 'Journal guide', type: 'Other', file: ARTICLE_PDF, publicAccess: true});
        await list.expectFiles('Other', ['Journal guide']);

        // ── A second file from the same upload ───────────────────────────
        add = await list.openAdd();
        await add.add({name: 'Internal report', type: 'Other', file: ARTICLE_PDF, publicAccess: false});
        await list.expectFiles('Other', ['Journal guide', 'Internal report']);

        // ── The downloaded names ─────────────────────────────────────────
        // "Journal guide" downloads as "article-OTH.pdf", the page staying;
        // "Internal report" as "article-OTH-1.pdf" (Rule 8a).
        const guideDownload = await list.download('Journal guide');
        expect(guideDownload.download.suggestedFilename()).toBe('article-OTH.pdf');
        expect(guideDownload.after).toBe(guideDownload.before);
        const reportDownload = await list.download('Internal report');
        expect(reportDownload.download.suggestedFilename()).toBe('article-OTH-1.pdf');

        // ── The "Edit" window ────────────────────────────────────────────
        // "Journal guide"'s "Edit": the saved "Name" and "Type", the "File"
        // lines, "Replace file", "Public Access" ticked over the press's
        // address + "/libraryFiles/downloadPublic/" + the file's number
        // (Fields; Rules 4, 10a).
        const guideId = await list.fileId('Journal guide');
        const reportId = await list.fileId('Internal report');
        const guideAddress = publicAddress(baseURL, tag, guideId);
        const reportAddress = publicAddress(baseURL, tag, reportId);
        let edit = await list.openEdit('Journal guide');
        await expect(edit.nameBox()).toHaveValue('Journal guide');
        await edit.expectSelectedType('Other');
        await expect(edit.fileLine('File Name')).toHaveText('article.pdf');
        await expect(edit.fileLine('File Size')).toHaveText(/\S/);
        await expect(edit.fileLine('Date uploaded')).toHaveText(/\S/);
        await expect(edit.replaceFileRow()).toBeVisible();
        await expect(edit.uploadArea()).toContainText(DROP_PROMPT);
        await expect(edit.publicAccessBox()).toBeChecked();
        await expect(edit.publicAccessSentence()).toBeVisible();
        await expect(edit.publicAddress()).toHaveText(guideAddress);

        // ── The changed "Edit" window left ───────────────────────────────
        // "Unsaved name" typed and left with Tab, Escape: the browser asks,
        // "Cancel"; the page beside the window: the same; the browser's
        // Back: the tab's name leaves the address, nothing is asked and the
        // window stays with the name; the foot's "Cancel": closed without
        // asking, the row unchanged (Rules 3b, 3d, 4).
        await edit.typeName('Unsaved name');
        await edit.leaveName();
        await edit.expectAsks(mg.dialogs, 'escape', 'dismiss', 'Unsaved name');
        await edit.expectAsks(mg.dialogs, 'beside', 'dismiss', 'Unsaved name');
        const asked = mg.dialogs.messages.length;
        await expect(mg.page).toHaveURL(/\/settings\/workflow#library$/);
        await mg.page.goBack();
        await expect(mg.page).toHaveURL(/\/settings\/workflow$/);
        await expect(edit.heading()).toBeVisible();
        await expect(edit.nameBox()).toHaveValue('Unsaved name');
        await edit.cancel();
        expect(mg.dialogs.messages).toHaveLength(asked);
        await list.expectFiles('Other', ['Journal guide', 'Internal report']);

        // ── The second file's address ────────────────────────────────────
        // (Rule 10a)
        edit = await list.openEdit('Internal report');
        await expect(edit.publicAccessBox()).not.toBeChecked();
        await expect(edit.publicAddress()).toHaveText(reportAddress);
        await edit.cancel();

        // ── Signed out, the public address ───────────────────────────────
        // The file opens in the browser tab (inline, a PDF); saved, it is
        // named "article-OTH.pdf" (Rule 10a).
        const out = await signedOutPage(browser, baseURL);
        try {
            expectOpensInTab(await readAddress(out.page, guideAddress), {size: ARTICLE_SIZE, name: 'article-OTH.pdf'});

            // ── "Edit" with "Replace file" ───────────────────────────────
            // "Author guide", "Permissions", replacement.pdf, "OK": listed
            // under "Permissions", "Other" keeps "Internal report" alone;
            // "Edit" again: "File Name" reads "replacement.pdf", the same
            // address (Rules 4, 10c).
            edit = await list.openEdit('Journal guide');
            await edit.nameBox().fill('Author guide');
            await edit.chooseType('Permissions');
            await edit.upload(REPLACEMENT_PDF);
            await edit.ok();
            await list.expectFiles('Permissions', ['Author guide']);
            await list.expectFiles('Other', ['Internal report']);
            edit = await list.openEdit('Author guide');
            await expect(edit.fileLine('File Name')).toHaveText('replacement.pdf');
            await expect(edit.publicAddress()).toHaveText(guideAddress);
            await edit.cancel();

            // ── The same address, the new file ───────────────────────────
            // The replacement's size, named "replacement-PER.pdf" (Rules
            // 8a, 10c).
            expectOpensInTab(await readAddress(out.page, guideAddress), {size: REPLACEMENT_SIZE, name: 'replacement-PER.pdf'});

            // ── "Delete" on the tab ──────────────────────────────────────
            // "Author guide" downloads, the page staying; its download
            // address kept. "Delete", "OK": the row goes and "Permissions"
            // reads "No Items"; signed out, "Journal guide"'s public
            // address: "403 Forbidden" (Rules 5, 8a, 10b).
            const authorGuide = await list.download('Author guide');
            expect(authorGuide.download.suggestedFilename()).toMatch(/\.pdf$/);
            expect(authorGuide.after).toBe(authorGuide.before);
            const downloadAddress = authorGuide.download.url();
            const del = await list.openDelete('Author guide');
            await expect(del.dialog()).toContainText(DELETE_QUESTION);
            await del.confirm();
            await list.expectEmpty('Permissions');
            await list.expectFiles('Other', ['Internal report']);
            await list.expectNotListed('Author guide');

            await readAddress(out.page, guideAddress);
            await expect(out.page.locator('body')).toHaveText(FORBIDDEN);

            // ── The deleted file's download address ──────────────────────
            // Press Manager, in a second page of the same signed-in
            // browser: a bare page reading "403 Forbidden" (Rule 5; the
            // guard of the retired A8). The control: before the delete
            // the same press downloaded the file (above).
            await expectDeletedDownloadForbidden(mg.page, downloadAddress);

            // ── Control ──────────────────────────────────────────────────
            // "Internal report"'s address (not public) and a number no file
            // has: "403 Forbidden" too (Rule 10b).
            await readAddress(out.page, reportAddress);
            await expect(out.page.locator('body')).toHaveText(FORBIDDEN);
            await readAddress(out.page, publicAddress(baseURL, tag, 999999));
            await expect(out.page.locator('body')).toHaveText(FORBIDDEN);
        } finally {
            await out.context.close();
        }
    });

    test('S3: the Publisher Library read from the workflow', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const manager = `${tag}mg`;
        const editor = `${tag}ed`;
        const sectionEditor = `${tag}se`;
        const author = `${tag}au`;
        // Given: a scratch press whose Press Library holds "Journal
        // guide" under "Other"; the Series editor assigned to a submission
        // with an empty Submission Library (footnote s, recipe 3).
        await ompApi.createContext({
            tag,
            context: {name: `Press ${tag}`},
            users: [
                user(manager, 'Mona', 'Manager', ['manager']),
                user(editor, 'Erin', 'Editor', ['editor']),
                user(sectionEditor, 'Sela', 'Series', ['sectionEditor']),
                user(author, 'Ava', 'Author', ['author']),
            ],
            libraryFiles: [{name: 'Journal guide', type: 'Other'}],
        });
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}`,
            participants: [{username: sectionEditor, role: 'sectionEditor'}],
        });

        // ── The Series editor's read-only list ──────────────────────────
        // "Library", "View Document Library": a second window over the
        // first, headed "Press Library", "Journal guide" under "Other";
        // no "Add a file", no arrow (Actors row 4; Rules 2, 6).
        const se = await pageAs(asUser, sectionEditor, tag);
        await se.frame.gotoEditorial(submissionId);
        await se.library.open();
        await expect(se.library.list().addFileLink()).toBeVisible();
        let vdl = await se.library.openDocumentLibrary(PUBLISHER_LIBRARY);
        await expect(se.library.dialog()).toHaveCount(1);
        let vdlList = vdl.list();
        await vdlList.expectGroups(TYPES);
        await vdlList.expectFiles('Other', ['Journal guide']);
        await vdlList.expectNoArrow('Journal guide');
        await expect(vdlList.addFileLink()).toHaveCount(0);
        await expect(vdlList.actionLinks()).toHaveCount(0);

        // ── Its download ─────────────────────────────────────────────────
        // (Actors row 6; Rules 8a, 8c)
        const seDownload = await vdlList.download('Journal guide');
        expect(seDownload.download.suggestedFilename()).toBe('article-OTH.pdf');
        expect(seDownload.after).toBe(seDownload.before);
        await expect(vdl.heading()).toBeVisible();

        // ── The Author's read-only list ──────────────────────────────────
        // (Actors rows 4, 6; Rules 6, 8c)
        const au = await pageAs(asUser, author, tag);
        await au.frame.gotoAuthor(submissionId);
        await au.library.open();
        const auVdl = await au.library.openDocumentLibrary(PUBLISHER_LIBRARY);
        const auVdlList = auVdl.list();
        await auVdlList.expectFiles('Other', ['Journal guide']);
        await auVdlList.expectNoArrow('Journal guide');
        await expect(auVdlList.addFileLink()).toHaveCount(0);
        const auDownload = await auVdlList.download('Journal guide');
        expect(auDownload.download.suggestedFilename()).toBe('article-OTH.pdf');
        expect(auDownload.after).toBe(auDownload.before);

        // ── The Editor adds from the workflow ────────────────────────────
        // The list carries "Add a file" and the row an arrow (the positive
        // control of the two reads above); "Style sheet", "Marketing",
        // article.pdf, "OK": listed under "Marketing" (Actors row 5;
        // Rules 3, 6).
        const ed = await pageAs(asUser, editor, tag);
        await ed.frame.gotoEditorial(submissionId);
        await ed.library.open();
        const edVdl = await ed.library.openDocumentLibrary(PUBLISHER_LIBRARY);
        const edVdlList = edVdl.list();
        await expect(edVdlList.addFileLink()).toBeVisible();
        await edVdlList.expectArrowFirst('Journal guide');
        const add = await edVdlList.openAdd();
        await add.add({name: 'Style sheet', type: 'Marketing', file: ARTICLE_PDF});
        await edVdlList.expectFiles('Marketing', ['Style sheet']);
        await edVdlList.expectFiles('Other', ['Journal guide']);

        // ── The tab ──────────────────────────────────────────────────────
        // (Rule 9)
        const mg = await pageAs(asUser, manager, tag);
        const tab = new PublisherLibraryTab(mg.page, tag, PUBLISHER_LIBRARY);
        await tab.goto();
        await tab.list().expectFiles('Marketing', ['Style sheet']);
        await tab.list().expectFiles('Other', ['Journal guide']);

        // ── The Series editor's list again ──────────────────────────────
        // (Rule 9)
        await vdl.close();
        await se.library.close();
        await se.library.open();
        vdl = await se.library.openDocumentLibrary(PUBLISHER_LIBRARY);
        vdlList = vdl.list();
        await vdlList.expectFiles('Marketing', ['Style sheet']);
        await vdlList.expectFiles('Other', ['Journal guide']);

        // ── Control ──────────────────────────────────────────────────────
        // "View Document Library" closed: the "Submission Library" under it
        // lists neither file, every group "No Items" (Rules 1a, 9).
        await vdl.close();
        const subList = se.library.list();
        await expect(se.library.heading()).toBeVisible();
        await subList.expectGroups(TYPES);
        await subList.expectAllEmpty(TYPES);
        await subList.expectNotListed('Journal guide');
        await subList.expectNotListed('Style sheet');
    });

    test('S4: library files attached to a decision email', async ({asUser, ompApi, pkpMail, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const manager = `${tag}mg`;
        const editor = `${tag}ed`;
        const author = `${tag}au`;
        // Given: a scratch press whose Press Library holds "Journal
        // guide"; a submission on the Submission stage whose Library holds
        // "Author contract" (Permissions, article.pdf) and "Old contract"
        // (Reports); another submission's Library "Other submission file"
        // (footnote s, recipe 4).
        const context = await ompApi.createContext({
            tag,
            context: {name: `Press ${tag}`},
            users: [
                user(manager, 'Mona', 'Manager', ['manager']),
                user(editor, 'Erin', 'Editor', ['editor']),
                user(author, 'Ava', 'Author', ['author']),
            ],
            libraryFiles: [{name: 'Journal guide', type: 'Other'}],
        });
        const title = `Decided ${tag}`;
        const decided = await ompApi.createSubmission({
            tag: `${tag}d`,
            context: tag,
            submitter: author,
            title,
            libraryFiles: [
                {name: 'Author contract', type: 'Permissions'},
                {name: 'Old contract', type: 'Reports'},
            ],
        });
        const other = await ompApi.createSubmission({
            tag: `${tag}o`,
            context: tag,
            submitter: author,
            title: `Other ${tag}`,
            libraryFiles: [{name: 'Other submission file', type: 'Other'}],
        });
        const guideId = context.libraryFiles[0].id;
        const contractId = decided.libraryFiles[0].id;

        const ed = await pageAs(asUser, editor, tag);
        await ed.frame.gotoEditorial(decided.submissionId);

        // ── The window, this submission's files only ─────────────────────
        // (Rule 1a)
        await ed.library.open();
        const list = ed.library.list();
        await list.expectFiles('Permissions', ['Author contract']);
        await list.expectFiles('Reports', ['Old contract']);
        await list.expectEmpty('Other');
        await list.expectNotListed('Other submission file');
        await list.expectNotListed('Journal guide');

        // ── The "Delete" dialog ──────────────────────────────────────────
        // "Old contract" downloads, the page staying; its download address
        // kept. Titled "Delete", its question, "OK" and "Cancel"; "Cancel":
        // the row stays; "Delete" again, "OK": gone, "Reports" "No Items"
        // (Rules 5, 8a).
        const oldContract = await list.download('Old contract');
        expect(oldContract.download.suggestedFilename()).toMatch(/\.pdf$/);
        expect(oldContract.after).toBe(oldContract.before);
        await expect(ed.library.heading()).toBeVisible();
        const downloadAddress = oldContract.download.url();
        let del = await list.openDelete('Old contract');
        await expect(del.dialog()).toContainText(DELETE_QUESTION);
        await expect(del.okButton()).toBeVisible();
        await expect(del.cancelButton()).toBeVisible();
        await del.cancel();
        await list.expectFiles('Reports', ['Old contract']);
        del = await list.openDelete('Old contract');
        await del.confirm();
        await list.expectEmpty('Reports');
        await list.expectNotListed('Old contract');
        await list.expectFiles('Permissions', ['Author contract']);

        // ── The deleted file's download address ──────────────────────────
        // In a second tab: a bare page reading "403 Forbidden"; the tab
        // closed (Rule 5; the guard of the retired A8). The control: the
        // same address downloaded the file before the delete (above).
        await expectDeletedDownloadForbidden(ed.page, downloadAddress);

        // ── "Library Files" ──────────────────────────────────────────────
        // "Decline Submission" › "Attach Files" › "Attach Library Files":
        // "Author contract" first, then "Journal guide", each "{number}
        // {Name} {type} Download"; neither "Old contract" nor "Other
        // submission file" (Rules 5, 11a).
        await ed.library.close();
        const wizard = new DecisionWizardPage(ed.page);
        const composer = new ComposerPage(ed.page);
        await ed.frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission');
        await wizard.awaitComposerLoaded();
        await composer.openAttachWindow();
        const libraryFiles = await composer.openAttachSource('Attach Library Files', LIBRARY_FILES_WINDOW);
        const items = libraryFiles.locator('.selectSubmissionFileListItem');
        await expect(items).toHaveText([
            new RegExp(`^\\s*${contractId}\\s+Author contract\\s+Permissions\\s+Download\\s*$`),
            new RegExp(`^\\s*${guideId}\\s+Journal guide\\s+Other\\s+Download\\s*$`),
        ], {timeout: 30_000});
        await expect(libraryFiles).not.toContainText('Old contract');
        await expect(libraryFiles).not.toContainText('Other submission file');

        // ── "Download" ───────────────────────────────────────────────────
        // (Rules 8, 11)
        const contractItem = items.filter({hasText: 'Author contract'});
        const {download} = await captureDownload(ed.page, () => contractItem.getByRole('link', {name: 'Download'}).click());
        expect(download.suggestedFilename()).toBe('article-PER.pdf');

        // ── Attaching ────────────────────────────────────────────────────
        // The chip reads "article-PER.pdf"; "Record Decision" (Rule 8a;
        // Side effects bullet 1).
        await composer.attachSelected(libraryFiles, 'Author contract', 'article-PER.pdf');
        await expect(composer.attachmentChips()).toHaveText([/article-PER\.pdf/]);
        await wizard.recordDecision('Submission Declined');

        // ── The Author's email ───────────────────────────────────────────
        // The decision's email carries "article-PER.pdf", not "Author
        // contract" (Side effects bullet 1).
        const mail = await pkpMail.find({to: mailOf(author), subject: 'Your submission has been declined', contains: title});
        const full = await pkpMail.fullMessage(mail.ID);
        const attached = (full.Attachments || []).map((a) => a.FileName);
        expect(attached).toEqual(['article-PER.pdf']);

        // ── The public address ───────────────────────────────────────────
        // Signed out, "Author contract"'s number: "403 Forbidden" (Rule 10b).
        const out = await signedOutPage(browser, baseURL);
        try {
            await readAddress(out.page, publicAddress(baseURL, tag, contractId));
            await expect(out.page.locator('body')).toHaveText(FORBIDDEN);
        } finally {
            await out.context.close();
        }

        // ── Control ──────────────────────────────────────────────────────
        // The other submission's "Library": "Other submission file" under
        // "Other", "Author contract" not listed (Rule 1a).
        await ed.frame.gotoEditorial(other.submissionId);
        await ed.library.open();
        await list.expectFiles('Other', ['Other submission file']);
        await list.expectEmpty('Permissions');
        await list.expectNotListed('Author contract');
    });

    test('S5: an assistant on a stage it may not open', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const tagB = `${tag}b`;
        // Given: on each of two scratch presses, a Copyeditor and a
        // Translator assigned to a submission on the Production stage whose
        // Library holds "Editor contract" under "Permissions", the Press
        // Library "Journal guide" under "Other"; the second press's
        // Copyeditor role with
        // "Submission" ticked under "Stage Assignment" (footnote s, recipe 5).
        const seed = async (press, extra = {}) => {
            await ompApi.createContext({
                tag: press,
                context: {name: `Press ${press}`},
                users: [
                    user(`${press}mg`, 'Mona', 'Manager', ['manager']),
                    user(`${press}ed`, 'Erin', 'Editor', ['editor']),
                    user(`${press}ce`, 'Cora', 'Copyeditor', ['copyeditor']),
                    user(`${press}tr`, 'Tess', 'Translator', ['translator']),
                    user(`${press}au`, 'Ava', 'Author', ['author']),
                ],
                libraryFiles: [{name: 'Journal guide', type: 'Other'}],
                ...extra,
            });
            return await ompApi.createSubmission({
                tag: `${press}s`,
                context: press,
                submitter: `${press}au`,
                title: `Submission ${press}`,
                decisions: ['sendExternalReview', 'accept', 'sendToProduction'],
                participants: [
                    {username: `${press}ce`, role: 'copyeditor'},
                    {username: `${press}tr`, role: 'translator'},
                ],
                libraryFiles: [{name: 'Editor contract', type: 'Permissions'}],
            });
        };
        const first = await seed(tag);
        const second = await seed(tagB, {roles: {copyeditor: {stages: {submission: true}}}});

        // ── The stage without its panels ─────────────────────────────────
        // "Production": the no-access box in place of the panels, "Library"
        // still in the header (Rule 1b).
        const ce = await pageAs(asUser, `${tag}ce`, tag);
        await ce.frame.gotoEditorial(first.submissionId);
        await ce.frame.menuLink('Production').click();
        await ce.frame.expectNoAccessOnly();
        await expect(ce.library.libraryButton()).toBeVisible();

        // ── The window ───────────────────────────────────────────────────
        // "Add a file" and "View Document Library"; "Editor contract" under
        // "Permissions" (Actors rows 1, 2; Rule 1b).
        await ce.library.open();
        const list = ce.library.list();
        await expect(list.actionLinks()).toHaveText(['Add a file', 'View Document Library']);
        await list.expectFiles('Permissions', ['Editor contract']);

        // ── "Add a file" ─────────────────────────────────────────────────
        // (Actors row 2; Rule 3)
        const add = await list.openAdd();
        await add.add({name: 'Copyedit note', type: 'Other', file: ARTICLE_PDF});
        await list.expectFiles('Other', ['Copyedit note']);

        // ── The Editor reads it ──────────────────────────────────────────
        // (Actors row 3; Rule 8a)
        const ed = await pageAs(asUser, `${tag}ed`, tag);
        await ed.frame.gotoEditorial(first.submissionId);
        await ed.library.open();
        const edList = ed.library.list();
        await edList.expectFiles('Other', ['Copyedit note']);
        const edDownload = await edList.download('Copyedit note');
        expect(edDownload.download.suggestedFilename()).toBe('article-OTH-1.pdf');
        expect(edDownload.after).toBe(edDownload.before);
        await expect(ed.library.heading()).toBeVisible();

        // ── The Translator's window ──────────────────────────────────────
        // From "My Submissions": both files listed; "Translation report"
        // added under "Reports"; "Editor contract" downloads, the page
        // staying (Actors intro, rows 1 to 3; Rules 3, 8a).
        const tr = await pageAs(asUser, `${tag}tr`, tag);
        await tr.frame.gotoAuthor(first.submissionId);
        await tr.library.open();
        const trList = tr.library.list();
        await trList.expectFiles('Permissions', ['Editor contract']);
        await trList.expectFiles('Other', ['Copyedit note']);
        const report = await trList.openAdd();
        await report.add({name: 'Translation report', type: 'Reports', file: ARTICLE_PDF});
        await trList.expectFiles('Reports', ['Translation report']);
        const trDownload = await trList.download('Editor contract');
        expect(trDownload.download.suggestedFilename()).toBe('article-PER.pdf');
        expect(trDownload.after).toBe(trDownload.before);
        await expect(tr.library.heading()).toBeVisible();

        // ── A Copyeditor given the Submission stage ──────────────────────
        // On the second press: "Editor contract" downloads, the page
        // staying on the workflow screen (Actors row 3; Settings bullet 1).
        const ceB = await pageAs(asUser, `${tagB}ce`, tagB);
        await ceB.frame.gotoEditorial(second.submissionId);
        await ceB.library.open();
        const bDownload = await ceB.library.list().download('Editor contract');
        expect(bDownload.download.suggestedFilename()).toBe('article-PER.pdf');
        expect(bDownload.after).toBe(bDownload.before);
        await expect(ceB.page).toHaveURL(new RegExp(`workflowSubmissionId=${second.submissionId}\\b`));
        await expect(ceB.library.heading()).toBeVisible();

        // ── Control ──────────────────────────────────────────────────────
        // First press, Copyeditor: "View Document Library" lists "Journal
        // guide" under "Other" with no "Add a file" and no arrow (the
        // Copyeditor's own "Copyedit note" row, with its arrow, and the
        // window's "Add a file" are the positive controls) (Rule 6).
        await list.expectArrowFirst('Copyedit note');
        const vdl = await ce.library.openDocumentLibrary(PUBLISHER_LIBRARY);
        const vdlList = vdl.list();
        await vdlList.expectFiles('Other', ['Journal guide']);
        await vdlList.expectNoArrow('Journal guide');
        await expect(vdlList.addFileLink()).toHaveCount(0);
    });

    test('S6: a press with two languages', async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const editor = `${tag}ed`;
        const author = `${tag}au`;
        // Given: the Editor, reading the screens in English, on a scratch
        // press whose primary language is French and whose second
        // interface and form language is English, its Press Library
        // empty, with a submission on the Submission stage (footnote s,
        // recipe 6).
        const languages = ['en', 'fr_CA'];
        await ompApi.createContext({
            tag,
            context: {
                name: {en: `Press ${tag}`, fr_CA: `Presse ${tag}`},
                primaryLocale: 'fr_CA',
                supportedLocales: languages,
                supportedFormLocales: languages,
                supportedSubmissionLocales: languages,
            },
            users: [
                user(`${tag}mg`, 'Mona', 'Manager', ['manager']),
                user(editor, 'Erin', 'Editor', ['editor']),
                user(author, 'Ava', 'Author', ['author']),
            ],
        });
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}`,
            locale: 'fr_CA',
        });
        const inEnglish = `${tag}/en`;

        // ── The boxes of "Add a file" ────────────────────────────────────
        // "Name" and "Description" show one box each, the French one; each
        // pressed, its second box opens, reading "English" in grey (Fields
        // "Name", "Description").
        const ed = await pageAs(asUser, editor, inEnglish);
        const tab = new PublisherLibraryTab(ed.page, inEnglish, PUBLISHER_LIBRARY);
        await tab.goto();
        const tabAddress = ed.page.url();
        const list = tab.list();
        let add = await list.openAdd();
        await expect(add.nameBoxIn('fr_CA')).toBeVisible();
        await expect(add.nameBoxes().filter({visible: true})).toHaveCount(1);
        await expect(add.descriptionBoxIn('fr_CA')).toBeVisible();
        await expect(add.descriptionBoxes().filter({visible: true})).toHaveCount(1);
        await add.nameBoxIn('fr_CA').click();
        await expect(add.nameBoxIn('en')).toBeVisible();
        await expect(add.nameBoxIn('en')).toHaveValue('');
        await expect(add.nameBoxIn('en')).toHaveAttribute('placeholder', 'English');
        await add.descriptionBoxIn('fr_CA').click();
        await expect(add.descriptionBoxIn('en')).toBeVisible();
        await expect(add.descriptionBoxIn('en')).toHaveValue('');
        await expect(add.descriptionBoxIn('en')).toHaveAttribute('placeholder', 'English');

        // ── A name in both languages ─────────────────────────────────────
        // "Guide des auteurs" and "Author guide", "Other", article.pdf,
        // "Public Access", "OK": listed as "Author guide" (Fields "Name";
        // Rule 3).
        await add.nameBoxIn('fr_CA').click();
        await add.nameBoxIn('fr_CA').pressSequentially('Guide des auteurs');
        await add.nameBoxIn('en').click();
        await add.nameBoxIn('en').pressSequentially('Author guide');
        await add.chooseType('Other');
        await add.upload(ARTICLE_PDF);
        await add.publicAccessBox().check();
        await add.ok();
        await list.expectFiles('Other', ['Author guide']);
        await list.expectNotListed('Guide des auteurs');

        // ── A name in the primary language alone ─────────────────────────
        // (Fields "Name")
        add = await list.openAdd();
        await add.typeName('Feuille de style');
        await expect(add.nameBoxIn('en')).toHaveValue('');
        await add.chooseType('Reports');
        await add.upload(ARTICLE_PDF);
        await add.ok();
        await list.expectFiles('Reports', ['Feuille de style']);

        // ── The address in "Edit" ────────────────────────────────────────
        // The press's address, "/en/libraryFiles/downloadPublic/" and the
        // file's number (Rule 10e).
        const guideId = await list.fileId('Author guide');
        const sheetId = await list.fileId('Feuille de style');
        const address = publicAddress(baseURL, inEnglish, guideId);
        const edit = await list.openEdit('Author guide');
        await expect(edit.publicAddress()).toHaveText(address);
        await edit.cancel();

        // ── Signed out, the address in each language ─────────────────────
        // The noted address, "fr_CA" in place of "en", then no language:
        // the file opens each time (Rule 10e).
        const out = await signedOutPage(browser, baseURL);
        try {
            for (const typed of [address, publicAddress(baseURL, `${tag}/fr_CA`, guideId), publicAddress(baseURL, tag, guideId)]) {
                expectOpensInTab(await readAddress(out.page, typed), {size: ARTICLE_SIZE});
            }
        } finally {
            await out.context.close();
        }

        // ── "Library Files" ──────────────────────────────────────────────
        // One row "{number} Author guide Other Download", one "{number}
        // Feuille de style Reports Download", no "Guide des auteurs"
        // (Fields "Name"; Rule 11a).
        await ed.frame.gotoEditorial(submissionId);
        const wizard = new DecisionWizardPage(ed.page);
        const composer = new ComposerPage(ed.page);
        await ed.frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission');
        await wizard.awaitComposerLoaded();
        await composer.openAttachWindow();
        const libraryFiles = await composer.openAttachSource('Attach Library Files', LIBRARY_FILES_WINDOW);
        const items = libraryFiles.locator('.selectSubmissionFileListItem');
        await expect(items).toHaveCount(2, {timeout: 30_000});
        await expect(items.filter({hasText: 'Author guide'})).toHaveText(
            new RegExp(`^\\s*${guideId}\\s+Author guide\\s+Other\\s+Download\\s*$`)
        );
        await expect(items.filter({hasText: 'Feuille de style'})).toHaveText(
            new RegExp(`^\\s*${sheetId}\\s+Feuille de style\\s+Reports\\s+Download\\s*$`)
        );
        await expect(libraryFiles).not.toContainText('Guide des auteurs');

        // ── Control ──────────────────────────────────────────────────────
        // In a second tab, the library tab's address with "fr_CA" in place
        // of "en": the screens in French, the list with "Guide des auteurs"
        // and "Feuille de style", no "Author guide" (Fields "Name"). Last,
        // since it turns the session's language to French.
        expect(tabAddress).toContain(`/${tag}/en/`);
        const second = await ed.page.context().newPage();
        try {
            await second.goto(tabAddress.replace(`/${tag}/en/`, `/${tag}/fr_CA/`));
            await expect(second.getByRole('heading', {name: 'Paramètres du flux des travaux', exact: true, level: 1})).toBeVisible({timeout: 30_000});
            const french = new LibraryList(second, second.getByRole('tabpanel', {name: FRENCH_PUBLISHER_LIBRARY}));
            await french.expectLoaded();
            await expect(french.heading()).toHaveText(FRENCH_PUBLISHER_LIBRARY);
            await french.expectFiles('Autre', ['Guide des auteurs']);
            await french.expectFiles('Rapports', ['Feuille de style']);
            await french.expectNotListed('Author guide');
        } finally {
            await closeTab(second);
        }
    });

    test('S7: the public address on a press closed to the public', async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        const loginAsked = `${tag}r`;
        const disabled = `${tag}d`;
        // Given: the Press Manager of two scratch presses, the first
        // asking visitors to log in, the second disabled, each Press
        // Library with "Journal guide", public, and "Internal report", not
        // (footnote s, recipe 7).
        const libraryFiles = [
            {name: 'Journal guide', type: 'Other', publicAccess: true},
            {name: 'Internal report', type: 'Other'},
        ];
        await ompApi.createContext({
            tag: loginAsked,
            context: {name: `Press ${loginAsked}`},
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(author, 'Ava', 'Author', ['author'])],
            restrictSiteAccess: true,
            libraryFiles,
        });
        await ompApi.createContext({
            tag: disabled,
            context: {name: `Press ${disabled}`, enabled: false},
            users: [user(manager, 'Mona', 'Manager', ['manager'])],
            libraryFiles,
        });

        // ── The four addresses ───────────────────────────────────────────
        // On each press's tab, the address in either file's "Edit"
        // (Fields "Public Access"; Rule 10a).
        const mg = await pageAs(asUser, manager, loginAsked);
        const addresses = {};
        for (const press of [loginAsked, disabled]) {
            const tab = new PublisherLibraryTab(mg.page, press, PUBLISHER_LIBRARY);
            await tab.goto();
            const list = tab.list();
            await list.expectFiles('Other', ['Journal guide', 'Internal report']);
            addresses[press] = {};
            for (const [name, ticked] of [['Journal guide', true], ['Internal report', false]]) {
                const address = publicAddress(baseURL, press, await list.fileId(name));
                const edit = await list.openEdit(name);
                await expect(edit.publicAccessBox()).toBeChecked({checked: ticked});
                await expect(edit.publicAddress()).toHaveText(address);
                await edit.cancel();
                addresses[press][name] = address;
            }
        }

        // ── Signed out ───────────────────────────────────────────────────
        // On either press, either file's address: the Login page, not the
        // file (Rule 10d). The controls: the same "Journal guide" addresses
        // open signed in (below).
        const out = await signedOutPage(browser, baseURL);
        try {
            for (const press of [loginAsked, disabled]) {
                await expectLoginPage(out.page, addresses[press]['Journal guide']);
                await expectLoginPage(out.page, addresses[press]['Internal report']);
            }
        } finally {
            await out.context.close();
        }

        // ── Signed in, the press that asks visitors to log in ──────────
        // Its Author: "Journal guide" opens in the browser tab (Rule 10d).
        const au = await pageAs(asUser, author, loginAsked);
        expectOpensInTab(await readAddress(au.page, addresses[loginAsked]['Journal guide']), {size: ARTICLE_SIZE});

        // ── Control ──────────────────────────────────────────────────────
        // The Press Manager on the disabled press: the file opens in the
        // browser tab (Rule 10d).
        expectOpensInTab(await readAddress(mg.page, addresses[disabled]['Journal guide']), {size: ARTICLE_SIZE});
    });
});
