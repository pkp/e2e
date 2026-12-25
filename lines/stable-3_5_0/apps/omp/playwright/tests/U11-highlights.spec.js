// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U11-highlights.spec.js
 *
 * Highlights — the OMP suite of stable-3_5_0, one test per canonical
 * scenario (S1–S4, all common), in the press's words: Press Manager,
 * Series editor, the press's home page.
 * Spec: lines/stable-3_5_0/docs/specs/U11-highlights.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out):
 * - 🐞 A1, A3, A4, A5, A10, A11, A12, OMP1 and ❓ A2, A6, A8, A9. Where a
 *   scenario meets one, the test goes round it: S1 leaves "Title",
 *   "Description" and "Button Label" alone in the edit it closes without
 *   "Save" (A4), has its picture refused on "Add Highlight" alone and
 *   reads that message's letters without the gaps between them (A11), and
 *   reads the picture's alternate text only after "Restore Original" (A9);
 *   S4 reads nothing of the row after the refused edit is closed (A4) and
 *   never presses "Save" on the site's panel (A5).
 *
 * Seeding: scenario endpoints only. Every scenario runs on its own scratch
 * press with throwaway accounts (footnotes s1–s4), because a highlight
 * changes the press's home page (A1, A7). The highlights are added through
 * the panel, the surface under test. S1's manager-level role without
 * "Permit changes to Settings" is a `customRoles[]` entry of level
 * `manager`, whose box arrives unticked. S4's press has French under "UI"
 * and "Forms" (`context.supportedLocales`, `supportedFormLocales`); its site
 * bullet only reads the site's screens and leaves nothing behind.
 *
 * The files are made in the test: `notes.txt`, "photo.jpg" (the PNG fixture
 * under another name) and S3's JPEG, drawn in the browser. Signed-out reads
 * run in browser contexts with an empty storage state (patterns.md, parallel
 * lesson 8). Every absence is a settled read paired with a positive control
 * taken the same way (M4, M6); "no email" is bounded by a discussion's email
 * the test sends itself, and read by recipient (A8). Waits are web-first or
 * on the answer of the request a press sends (A5). Everything runs in the
 * parallel `omp` project.
 */
const path = require('node:path');
const fs = require('node:fs/promises');
const {test: base, expect} = require('../support/fixtures.js');
const {
    HighlightsTab,
    SiteHighlightsTab,
    HomeCarousel,
    websiteSettingsUrl,
    writeJpeg,
} = require('../pages/HighlightsPages.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {SettingsPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');

const PK = 'publicknowledge';
const PK_PREFIX = '/en';
const PNG = path.resolve(__dirname, '../fixtures/files/profile-image-400.png');
const ACCESS_DENIED = 'The current role does not have access to this operation.';
const REQUIRED = 'This field is required.';
const REQUIRED_IN_ENGLISH = 'You must complete this field in English.';
const REFUSED_TYPE = "You can't upload files of this type.";
const REFUSED_PICTURE = 'There was an error uploading this image.';
const PREVIEW_TEXT = 'Preview of the currently selected image.';
const NOT_SAVED_3 =
    'The form was not saved because 3 error(s) were encountered. Please correct these errors and try again.';
const CFP = {
    title: 'Call for papers',
    description: 'Submissions open until June.',
    url: 'https://example.org/cfp',
    buttonLabel: 'Read more',
};
const CONFERENCE = {
    title: 'Annual conference',
    description: 'Programme and registration.',
    url: 'https://example.org/conference',
    buttonLabel: 'Register',
};
const CONFERENCE_ALT = 'Conference hall';
const OPEN_DAY = {title: 'Open day', url: 'https://example.org/open-day', buttonLabel: 'Visit'};
const BOOKS = {title: 'New book series', url: 'https://example.org/books', buttonLabel: 'Browse'};

const test = base.extend({
    /** Opens a signed-out page in a browser context of its own, with no session and no language chosen yet. */
    openSignedOut: async ({browser, baseURL}, use) => {
        const contexts = [];
        await use(async () => {
            const context = await browser.newContext({
                baseURL,
                storageState: {cookies: [], origins: []},
                reducedMotion: 'reduce',
            });
            contexts.push(context);
            return context.newPage();
        });
        await Promise.all(contexts.map((context) => context.close().catch(() => {})));
    },
    /** A visitor's page: a second browser, signed out (parallel lesson 8). */
    visitor: async ({openSignedOut}, use) => {
        await use(await openSignedOut());
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u11${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A scratch press user spec; its address names app + test. */
function scratchUser(tag, key, given, family, roles) {
    return {
        username: `${tag}${key}`,
        givenName: given,
        familyName: family,
        email: `${tag}${key}@mail.test`,
        roles,
    };
}

/** The press home page URL of the seeded press (bilingual → /en prefix). */
function pkHome() {
    return `/index.php/${PK}${PK_PREFIX}`;
}

/** Open the press's Website settings › Setup › Highlights as `page`'s user. */
async function openHighlights(page, contextPath, {locale = 'en'} = {}) {
    const tab = new HighlightsTab(page);
    await tab.goto(contextPath, {locale});
    return tab;
}

/** Open the press's dashboard as `page`'s user, the side menu drawn. */
async function openMenu(page, contextPath) {
    const menu = new SettingsPages(page, contextPath);
    await page.goto(`/index.php/${contextPath}/submissions`);
    await expect(menu.nav.locator('[role="button"][aria-controls]').first()).toBeVisible({timeout: 30_000});
    return menu;
}

test.describe('Highlights (U11)', () => {
    test('S1: add, edit and delete a highlight', {tag: ['@smoke']}, async ({asUser, ompApi, pkpMail, visitor}, testInfo) => {
        test.setTimeout(480_000);
        const tag = makeTag('s1', testInfo);
        const manager = scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']);
        const seriesEditor = scratchUser(tag, 'se', 'Sela', 'Series', ['sectionEditor']);
        const author = scratchUser(tag, 'au', 'Ada', 'Author', ['author']);
        const reader = scratchUser(tag, 'rd', 'Rosa', 'Reader', ['reader']);
        const deskManager = scratchUser(tag, 'dm', 'Dora', 'Desk', ['desk']);
        await ompApi.createContext({
            tag,
            customRoles: [{key: 'desk', level: 'manager', name: 'Desk manager', abbrev: 'DM'}],
            users: [manager, seriesEditor, author, reader, deskManager],
        });

        const page = await (await asUser(manager.username)).newPage();
        /** Every question the browser itself asks (none is expected). */
        const browserAsked = [];
        page.on('dialog', (dialog) => {
            browserAsked.push(`${dialog.type()}: ${dialog.message()}`);
            dialog.accept().catch(() => {});
        });
        const tab = await openHighlights(page, tag);
        const home = new HomeCarousel(visitor);

        // The empty list: "No items found." with "Order" and "Add Highlight"
        // above it; signed out, the home page carries no carousel (the
        // page's content block is the settled read; Rules 3, 5, 9).
        await expect(tab.noItems()).toBeVisible();
        await expect(tab.orderButton()).toBeVisible();
        await expect(tab.addButton()).toBeVisible();
        await expect(tab.rows()).toHaveCount(0);
        await home.goto(tag);
        await expect(home.block()).toHaveCount(0);

        // An empty save: the five fields, none marked required; "Save" with
        // nothing filled is refused in place: the message under the three
        // fields, "Please correct 3 errors." and "Jump to next error" beside
        // "Save" at the foot, "Save" grayed out, and the three "Go to …"
        // buttons for a screen reader only (Fields). The page notice: at that
        // same "Save" the page reads "The form was not saved because 3
        // error(s) …" and the notice goes after a few seconds (the panel's
        // count, still on, is the control; Fields).
        let panel = await tab.openAdd();
        await expect(panel.label(panel.titleField())).toHaveText('Title');
        await expect(panel.label(panel.descriptionField())).toHaveText('Description');
        await expect(panel.label(panel.urlField())).toHaveText('URL');
        await expect(panel.label(panel.buttonLabelField())).toHaveText('Button Label');
        await expect(panel.label(panel.imageField())).toHaveText('Image');
        await expect(panel.requiredMarkers()).toHaveCount(0);
        await panel.saveRefused('Please correct 3 errors.');
        await expect(panel.pageNotice(NOT_SAVED_3)).toBeVisible();
        await expect(panel.fieldError(panel.titleField())).toHaveText(REQUIRED);
        await expect(panel.fieldError(panel.urlField())).toHaveText(REQUIRED);
        await expect(panel.fieldError(panel.buttonLabelField())).toHaveText(REQUIRED);
        await expect(panel.fieldError(panel.descriptionField())).toHaveCount(0);
        await expect(panel.fieldError(panel.imageField())).toHaveCount(0);
        await panel.expectSummaryBesideSave();
        for (const field of ['Title', 'URL', 'Button Label']) {
            await panel.expectScreenReaderOnly(panel.goToErrorButton(field, REQUIRED));
        }
        await expect(panel.saveButton()).toBeDisabled();
        await expect(panel.pageNotice(NOT_SAVED_3)).toHaveCount(0, {timeout: 30_000});
        await expect(panel.errorSummary()).toContainText('Please correct 3 errors.');

        // The jump to the first error: from the panel's foot, "Title" out of
        // view, "Jump to next error" brings it into view (Fields).
        await panel.scrollToFoot();
        await expect(panel.titleField()).not.toBeInViewport();
        await panel.jumpToErrorButton().click();
        await expect(panel.titleField()).toBeInViewport({ratio: 1});

        // The first highlight: the four text fields, no image, "Save": the
        // panel closes and "Call for papers" is the only row, with no
        // reload (a window marker set before the save survives it); signed
        // out, the slide is the first block under the header, alone,
        // without arrows or a dot (Rules 2, 4, 5, 14).
        await panel.fill(CFP);
        await expect(panel.saveButton()).toBeEnabled();
        await page.evaluate(() => {
            // @ts-ignore a marker on the window the save must not reload away
            window.__u11NoReload = true;
        });
        await panel.save();
        await expect(tab.titles()).toHaveText([CFP.title]);
        // @ts-ignore the marker
        expect(await page.evaluate(() => window.__u11NoReload)).toBe(true);
        await home.goto(tag);
        await expect(home.block()).toHaveCount(1);
        await expect(home.firstBlock()).toHaveClass(/highlights/);
        await expect(home.slides()).toHaveCount(1);
        let slide = home.slide(CFP.title);
        await expect(home.title(slide)).toHaveText(CFP.title);
        await expect(home.description(slide)).toHaveText(CFP.description);
        await expect(home.button(slide)).toHaveText(CFP.buttonLabel);
        await expect(home.prev()).toBeHidden();
        await expect(home.next()).toBeHidden();
        await expect(home.pagination()).toBeHidden();

        // The second highlight, with a picture: a text file is listed in the
        // box with "Remove file" and the refusal under it, counted beside
        // "Save", with "Save" and "Upload File" grayed out and nothing sent
        // (the PNG's upload request is the control); the PNG clears the count
        // and the message, and its preview and "Alternate text" stand in
        // place of the box and "notes.txt" (Fields; Rules 4, 5, 10).
        const notes = testInfo.outputPath('notes.txt');
        await fs.writeFile(notes, `Notes for ${tag}\n`);
        let uploads = 0;
        page.on('request', (request) => {
            if (/temporaryFiles/.test(request.url()) && request.method() === 'POST') {
                uploads += 1;
            }
        });
        panel = await tab.openAdd();
        await panel.fill(CONFERENCE);
        await panel.dropRefusedFile(notes, REFUSED_TYPE);
        await panel.expectDrawn(panel.refusedFile('notes.txt'));
        await panel.expectDrawn(panel.removeFileLink());
        await panel.expectDrawn(panel.fieldError(panel.imageField()));
        await expect(panel.preview()).toHaveCount(0);
        await expect(panel.errorSummary()).toContainText('Please correct one error.');
        await panel.expectSummaryBesideSave();
        await panel.expectScreenReaderOnly(panel.goToErrorButton('Image', REFUSED_TYPE));
        await expect(panel.saveButton()).toBeDisabled();
        await panel.expectDrawn(panel.uploadFileButton());
        await expect(panel.uploadFileButton()).toBeDisabled();
        expect(uploads).toBe(0);
        await panel.uploadImage(PNG);
        expect(uploads).toBe(1);
        await expect(panel.errorSummary()).toHaveCount(0);
        await expect(panel.fieldError(panel.imageField())).toHaveCount(0);
        await panel.expectDrawn(panel.preview());
        await expect(panel.preview()).toHaveAttribute('alt', PREVIEW_TEXT);
        await panel.expectDrawn(panel.altTextInput());
        await panel.expectScreenReaderOnly(panel.refusedFile('notes.txt'));
        await panel.expectScreenReaderOnly(panel.uploadFileButton());
        await panel.altTextInput().fill(CONFERENCE_ALT);
        await panel.save();
        await expect(tab.titles()).toHaveText([CFP.title, CONFERENCE.title]);
        await home.goto(tag);
        await expect(home.titles()).toHaveText([CFP.title, CONFERENCE.title]);
        await expect(home.prev()).toBeVisible();
        await expect(home.next()).toBeVisible();
        await expect(home.pagination()).toBeVisible();
        await expect(home.dots()).toHaveCount(2);
        slide = home.slide(CONFERENCE.title);
        await expect(home.image(slide)).toHaveCount(1);
        await expect(home.image(slide)).toHaveAttribute('alt', CONFERENCE_ALT);
        await home.goNext(CONFERENCE.title);
        await home.expectPictureLoaded(slide);
        await expect(home.image(home.slide(CFP.title))).toHaveCount(0);

        // An edit closed without "Save": another address and another
        // alternate text, the close control: nothing asks (the "Delete
        // Highlight" dialog below is the control of the read), and "Edit"
        // again shows the saved values (Rule 6a).
        panel = await tab.openEdit(CONFERENCE.title);
        await expect(panel.urlInput()).toHaveValue(CONFERENCE.url);
        await panel.urlInput().fill('https://example.org/changed');
        await expect(panel.altTextInput()).toHaveValue(CONFERENCE_ALT);
        await panel.altTextInput().fill('Main hall');
        await expect(panel.altTextInput()).toHaveValue('Main hall');
        await panel.close();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        expect(browserAsked).toEqual([]);
        panel = await tab.openEdit(CONFERENCE.title);
        await expect(panel.urlInput()).toHaveValue(CONFERENCE.url);
        await expect(panel.altTextInput()).toHaveValue(CONFERENCE_ALT);

        // Edit: that panel is filled in, the picture previewed; "Remove"
        // clears it with its "Alternate text" box and brings back the drop
        // box and "Upload File"; "Restore Original" brings back both;
        // "Remove" again, a new title, "Save": the row reads the new title in
        // place and the slide is text-only (Fields; Rules 6, 10a).
        await panel.expectRich('title', CONFERENCE.title);
        await panel.expectRich('description', CONFERENCE.description);
        await expect(panel.buttonLabelInput()).toHaveValue(CONFERENCE.buttonLabel);
        await panel.expectDrawn(panel.preview());
        await panel.expectScreenReaderOnly(panel.uploadFileButton());
        await panel.removeImageButton().click();
        await expect(panel.preview()).toHaveCount(0);
        await expect(panel.altTextInput()).toHaveCount(0);
        await panel.expectDrawn(panel.dropBox());
        await panel.expectDrawn(panel.uploadFileButton());
        await panel.restoreImageButton().click();
        await panel.expectDrawn(panel.preview());
        await expect(panel.altTextInput()).toHaveValue(CONFERENCE_ALT);
        await panel.removeImageButton().click();
        await expect(panel.preview()).toHaveCount(0);
        const edited = `${CONFERENCE.title} 2027`;
        await panel.typeRich('title', edited);
        await panel.save();
        await expect(tab.titles()).toHaveText([CFP.title, edited]);
        await home.goto(tag);
        await expect(home.titles()).toHaveText([CFP.title, edited]);
        await expect(home.image(home.slide(edited))).toHaveCount(0);
        await expect(home.description(home.slide(edited))).toHaveText(CONFERENCE.description);
        await expect(home.button(home.slide(edited))).toHaveAttribute('href', CONFERENCE.url);

        // Delete: the dialog's sentence with "Yes" and "No"; "No" keeps the
        // row, "Yes" removes it; signed out, "Call for papers" is alone
        // again (Rules 4, 8).
        await tab.openDelete(edited);
        await expect(tab.deleteDialog()).toContainText(
            `Are you sure you want to delete ${edited}? This action can not be undone.`
        );
        await expect(tab.deleteDialog().getByRole('button', {name: 'Yes', exact: true})).toBeVisible();
        await expect(tab.deleteDialog().getByRole('button', {name: 'No', exact: true})).toBeVisible();
        await tab.answerDelete('No');
        await expect(tab.titles()).toHaveText([CFP.title, edited]);
        await tab.openDelete(edited);
        await tab.answerDelete('Yes');
        await expect(tab.titles()).toHaveText([CFP.title]);
        await home.goto(tag);
        await expect(home.titles()).toHaveText([CFP.title]);
        await expect(home.prev()).toBeHidden();
        await expect(home.next()).toBeHidden();
        await expect(home.pagination()).toBeHidden();

        // A picture refused at "Save": a PNG named "photo.jpg" keeps the
        // panel open with the message under "Image", and nothing is added;
        // "Remove", then "Save", adds "Open day" once, without a picture
        // (Rules 5, 10b).
        const photo = testInfo.outputPath('photo.jpg');
        await fs.copyFile(PNG, photo);
        panel = await tab.openAdd();
        await panel.fill(OPEN_DAY);
        await panel.uploadImage(photo);
        await panel.saveRefused('Please correct one error.');
        await panel.expectPictureError(REFUSED_PICTURE);
        await home.goto(tag);
        await expect(home.titles()).toHaveText([CFP.title]);
        await expect(home.pagination()).toBeHidden();
        await panel.removeImageButton().click();
        await expect(panel.preview()).toHaveCount(0);
        await panel.save();
        await expect(tab.titles()).toHaveText([CFP.title, OPEN_DAY.title]);
        await home.goto(tag);
        await expect(home.titles()).toHaveText([CFP.title, OPEN_DAY.title]);
        await expect(home.button(home.slide(OPEN_DAY.title))).toHaveText(OPEN_DAY.buttonLabel);
        await expect(home.image(home.slide(OPEN_DAY.title))).toHaveCount(0);

        // Nothing else happens: the header's Tasks panel holds no task after
        // these saves and deletes (control: a seeded submission raises one,
        // read the same way); the only email that names this press is the one
        // of a discussion the manager then opens with the author, which
        // bounds the read (Side effects).
        const tasks = new TasksPanel(page);
        await page.reload();
        await tab.openTab();
        await tasks.expectCount(0);
        await tasks.open();
        await expect(tasks.noItems()).toBeVisible();
        await expect(tasks.rows()).toHaveCount(0);
        await tasks.close();
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author.username,
            title: `Submission ${tag}`,
        });
        await page.reload();
        await tasks.expectCount(1);
        await tasks.open();
        await expect(tasks.rows()).toHaveCount(1);
        await tasks.close();
        const subject = `Control ${tag}`;
        const discussions = new DiscussionList(page, tag, {heading: 'Pre-Review Discussions'});
        await discussions.gotoEditorial(submissionId, 'workflow_1');
        await discussions.addDiscussion({
            subject,
            message: `Control message ${tag}.`,
            tick: [`${author.givenName} ${author.familyName}`],
        });
        const control = {to: author.email, subject};
        for (const {email} of [manager, seriesEditor, reader, deskManager]) {
            await pkpMail.expectNone({to: email, afterControl: control});
        }
        expect(await pkpMail.count({to: author.email})).toBe(1);
        expect(await pkpMail.count({to: '@', contains: tag}), 'emails that name this press').toBe(1);

        // A manager-level role that may not change settings: no "Settings" in
        // its menu (control: the Press Manager's menu, read the same way), and
        // the access-denied page at the address the manager used (Actors
        // row 1).
        const managerMenu = await openMenu(page, tag);
        await expect(managerMenu.settingsGroupHeader).toHaveCount(1);
        const deskPage = await (await asUser(deskManager.username)).newPage();
        const deskMenu = await openMenu(deskPage, tag);
        await expect(deskMenu.settingsGroupHeader).toHaveCount(0);
        await expect(deskMenu.nav.getByText('Settings', {exact: true})).toHaveCount(0);

        // Control: the series editor, the author and the reader get the
        // access-denied page there too, and no Highlights tab (Actors row 1).
        for (const user of [deskManager, seriesEditor, author, reader]) {
            const other = user === deskManager ? deskPage : await (await asUser(user.username)).newPage();
            await other.goto(websiteSettingsUrl(tag));
            await expect(other.getByText(ACCESS_DENIED)).toBeVisible({timeout: 30_000});
            await expect(other.locator('.highlightsListPanel')).toHaveCount(0);
            await expect(other.locator('#setup-button')).toHaveCount(0);
        }
    });

    test('S2: reorder the highlights', async ({asUser, ompApi, visitor}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const manager = scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']);
        await ompApi.createContext({tag, users: [manager]});

        const page = await (await asUser(manager.username)).newPage();
        const tab = await openHighlights(page, tag);
        const home = new HomeCarousel(visitor);
        const titles = ['First', 'Second', 'Third'];
        for (const title of titles) {
            await tab.add({title, url: `https://example.org/${title.toLowerCase()}`, buttonLabel: 'Open'});
        }
        await expect(tab.titles()).toHaveText(titles);

        // Control: before "Save Order", signed out, the slides come in the
        // order they were added (Rules 4, 5).
        await home.goto(tag);
        await expect(home.titles()).toHaveText(titles);

        // Ordering mode: "Order" gives way to "Save Order" and "Cancel",
        // "Add Highlight" is grayed out, each row's "Edit" and "Delete"
        // give way to an up and a down arrow (Rule 9).
        await tab.enterOrdering();
        await expect(tab.cancelOrderButton()).toBeVisible();
        await expect(tab.orderButton()).toHaveCount(0);
        await expect(tab.addButton()).toBeDisabled();
        for (const title of titles) {
            await expect(tab.editButton(title)).toHaveCount(0);
            await expect(tab.deleteButton(title)).toHaveCount(0);
            await expect(tab.upArrow(title)).toBeVisible();
            await expect(tab.downArrow(title)).toBeVisible();
        }

        // The ends: the first row's up arrow and the last row's down arrow
        // move nothing (Rule 9).
        await tab.upArrow('First').click();
        await tab.downArrow('Third').click();
        await expect(tab.titles()).toHaveText(titles);

        // A move saved: "Third" up twice, "Save Order": ordering mode
        // ends with the rows still moved; a reload shows the same order;
        // signed out, the slides follow it as "Next slide" walks them
        // (Rules 4, 9, 9a).
        const moved = ['Third', 'First', 'Second'];
        await tab.upArrow('Third').click();
        await expect(tab.titles()).toHaveText(['First', 'Third', 'Second']);
        await tab.upArrow('Third').click();
        await expect(tab.titles()).toHaveText(moved);
        await tab.saveOrder();
        await expect(tab.saveOrderButton()).toHaveCount(0);
        await expect(tab.cancelOrderButton()).toHaveCount(0);
        await expect(tab.addButton()).toBeEnabled();
        for (const title of titles) {
            await expect(tab.editButton(title)).toBeVisible();
            await expect(tab.deleteButton(title)).toBeVisible();
        }
        await expect(tab.titles()).toHaveText(moved);
        await tab.goto(tag);
        await expect(tab.titles()).toHaveText(moved);
        await home.goto(tag);
        await expect(home.titles()).toHaveText(moved);
        await expect(home.title(home.activeSlide())).toHaveText('Third');
        await home.goNext('First');
        await home.goNext('Second');

        // A new highlight after a saved order: "Fourth" is the last row,
        // under "Second", and the last slide (Rules 5, 7).
        await tab.add({title: 'Fourth', url: 'https://example.org/fourth', buttonLabel: 'Open'});
        await expect(tab.titles()).toHaveText([...moved, 'Fourth']);
        await home.goto(tag);
        await expect(home.titles()).toHaveText([...moved, 'Fourth']);
    });

    test('S3: read the carousel as a visitor', async ({asUser, ompApi, visitor}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const manager = scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']);
        await ompApi.createContext({tag, users: [manager]});

        // The given: three highlights added through the panel, the second
        // with a JPEG picture and its alternate text, the third with no
        // description (footnote s3).
        const page = await (await asUser(manager.username)).newPage();
        const tab = await openHighlights(page, tag);
        await tab.add(CFP);
        const jpeg = await writeJpeg(page, testInfo.outputPath('hall.jpg'));
        const panel = await tab.openAdd();
        await panel.fill(CONFERENCE);
        await panel.uploadImage(jpeg);
        await panel.altTextInput().fill(CONFERENCE_ALT);
        await panel.save();
        await tab.add(BOOKS);
        await expect(tab.titles()).toHaveText([CFP.title, CONFERENCE.title, BOOKS.title]);

        // The first slide: the carousel is the first block under the
        // header, "Call for papers" on, the two arrows and three dots,
        // "Previous slide" disabled (Rules 2, 4).
        const home = new HomeCarousel(visitor);
        await home.goto(tag);
        await expect(home.firstBlock()).toHaveClass(/highlights/);
        await expect(home.heading()).toHaveText('Highlights');
        await expect(home.slides()).toHaveCount(3);
        let slide = home.activeSlide();
        await expect(home.title(slide)).toHaveText(CFP.title);
        await expect(home.description(slide)).toHaveText(CFP.description);
        await expect(home.button(slide)).toHaveText(CFP.buttonLabel);
        await expect(home.prev()).toBeVisible();
        await expect(home.next()).toBeVisible();
        await expect(home.prev()).toHaveAccessibleName('Previous slide');
        await expect(home.next()).toHaveAccessibleName('Next slide');
        await expect(home.dots()).toHaveCount(3);
        await expect(home.prev()).toHaveAttribute('aria-disabled', 'true');
        // An enabled button carries aria-disabled="false" or no such
        // attribute at all, by the swiper version (12.2.0 removes it).
        await expect(home.next()).not.toHaveAttribute('aria-disabled', 'true');
        await expect(home.dots().nth(0)).toHaveClass(/swiper-pagination-bullet-active/);

        // The button: its link is the address exactly as typed, and
        // pressing it takes the browser there (the outside address is
        // answered by a stub, since the test installs reach none; Actors
        // row 4; Rule 4).
        await expect(home.button(slide)).toHaveAttribute('href', CFP.url);
        await visitor.route('https://example.org/**', (route) =>
            route.fulfill({status: 200, contentType: 'text/html', body: '<html><body>stub</body></html>'})
        );
        await home.button(slide).click();
        await expect(visitor).toHaveURL(CFP.url);
        await visitor.unroute('https://example.org/**');

        // The second slide: "Next slide" shows the picture with its
        // description, the headline, the text and "Register"; the second
        // dot is the one on (Rules 4, 10, 10b).
        await home.goto(tag);
        await home.goNext(CONFERENCE.title);
        slide = home.activeSlide();
        await expect(home.image(slide)).toHaveCount(1);
        await expect(home.image(slide)).toHaveAttribute('alt', CONFERENCE_ALT);
        await home.expectPictureLoaded(slide);
        await expect(home.description(slide)).toHaveText(CONFERENCE.description);
        await expect(home.button(slide)).toHaveText(CONFERENCE.buttonLabel);
        await expect(home.button(slide)).toHaveAttribute('href', CONFERENCE.url);
        await expect(home.dots().nth(1)).toHaveClass(/swiper-pagination-bullet-active/);
        await expect(home.dots().nth(0)).not.toHaveClass(/swiper-pagination-bullet-active/);
        await expect(home.prev()).not.toHaveAttribute('aria-disabled', 'true');

        // The last slide: headline and "Browse" only, no description (the
        // theme prints an empty description block; the earlier slides'
        // filled ones are the control); "Next slide" is disabled and
        // "Previous slide" is not (Fields "Description"; Rule 4).
        await home.goNext(BOOKS.title);
        slide = home.activeSlide();
        await expect(home.button(slide)).toHaveText(BOOKS.buttonLabel);
        await expect(home.button(slide)).toHaveAttribute('href', BOOKS.url);
        await expect(home.description(slide)).toHaveText('');
        await expect(home.image(slide)).toHaveCount(0);
        await expect(home.next()).toHaveAttribute('aria-disabled', 'true');
        await expect(home.prev()).not.toHaveAttribute('aria-disabled', 'true');
        await expect(home.dots().nth(2)).toHaveClass(/swiper-pagination-bullet-active/);

        // Control: the seeded press's home page shows none of the three
        // slides (Rule 1).
        await visitor.goto(pkHome());
        await expect(home.pageBlock()).toBeAttached({timeout: 30_000});
        for (const title of [CFP.title, CONFERENCE.title, BOOKS.title]) {
            await expect(home.slide(title)).toHaveCount(0);
        }
    });

    test('S4: highlights in a second language', async ({asUser, ompApi, visitor, openSignedOut}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const manager = scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']);
        await ompApi.createContext({
            tag,
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: [manager],
        });
        const FR = 'fr_CA';
        const APPEL = 'Appel à contributions';

        // The given: "Call for papers" entered in English only.
        const page = await (await asUser(manager.username)).newPage();
        const tab = await openHighlights(page, tag);
        await tab.add({title: CFP.title, url: CFP.url, buttonLabel: CFP.buttonLabel});

        // The two-language panel: the language button shows "Title in
        // French", "Description in French" and "Button Label in French"
        // (Fields; Rule 11).
        let panel = await tab.openAdd();
        await expect(panel.titleField(FR)).toBeHidden();
        await panel.localeToggle('French').click();
        await expect(panel.titleField(FR)).toBeVisible();
        await expect(panel.label(panel.titleField(FR))).toContainText('Title in French');
        await expect(panel.descriptionField(FR)).toBeVisible();
        await expect(panel.label(panel.descriptionField(FR))).toContainText('Description in French');
        await expect(panel.buttonLabelField(FR)).toBeVisible();
        await expect(panel.label(panel.buttonLabelField(FR))).toContainText('Button Label in French');

        // The language counts: each of the six boxes carries the globe icon,
        // and pointing at it shows "0/2 languages completed"; "URL", entered
        // once, has none (Fields; Rule 11).
        for (const field of [
            panel.titleField(),
            panel.titleField(FR),
            panel.descriptionField(),
            panel.descriptionField(FR),
            panel.buttonLabelField(),
            panel.buttonLabelField(FR),
        ]) {
            await panel.expectGlobeTooltip(field, '0/2 languages completed');
        }
        await expect(panel.languageCount(panel.urlField())).toHaveCount(0);

        // A French-only save refused: "Please correct 2 errors." with the
        // message under "Title" and "Button Label", nothing under the
        // French boxes (Fields; Rule 11).
        await panel.fill({title: APPEL, buttonLabel: 'Lire', locale: FR});
        await panel.fill({url: 'https://example.org/appel'});
        await panel.saveRefused('Please correct 2 errors.');
        await expect(panel.fieldError(panel.titleField())).toHaveText(REQUIRED);
        await expect(panel.fieldError(panel.buttonLabelField())).toHaveText(REQUIRED);
        await expect(panel.fieldError(panel.titleField(FR))).toHaveCount(0);
        await expect(panel.fieldError(panel.buttonLabelField(FR))).toHaveCount(0);
        await expect(panel.fieldError(panel.urlField())).toHaveCount(0);

        // Saved in both languages: "Second call" is the last row (Rules 5, 11).
        await panel.fill({title: 'Second call', buttonLabel: 'Read on'});
        await panel.save();
        await expect(tab.titles()).toHaveText([CFP.title, 'Second call']);

        // The list in French: the side tab reads "En vedette" instead of
        // "Highlights"; the rows read "Call for papers" (no French title, so
        // its primary-language one) and "Appel à contributions" (Rule 11).
        await tab.goto(tag, {locale: FR});
        await expect(tab.sideTab()).toHaveText('En vedette');
        await expect(tab.titles()).toHaveText([CFP.title, APPEL]);

        // The slides in French: signed out, one slide in its
        // primary-language text and the other in French (Rule 11).
        const home = new HomeCarousel(visitor);
        await home.goto(tag, {locale: FR});
        await expect(home.titles()).toHaveText([CFP.title, APPEL]);
        await expect(home.button(home.slide(CFP.title))).toHaveText(CFP.buttonLabel);
        await expect(home.button(home.slide(APPEL))).toHaveText('Lire');

        // An edit emptying the primary language: with "/en" back in the
        // address, "Second call" opens with its French text under the language
        // button; "Title" cleared is refused with "You must complete this
        // field in English." (Fields "Title"; Rules 6, 11).
        await tab.goto(tag, {locale: 'en'});
        panel = await tab.openEdit('Second call');
        await panel.expectRich('title', 'Second call');
        await panel.localeToggle('French').click();
        await panel.expectRich('title', APPEL, FR);
        await expect(panel.buttonLabelInput(FR)).toHaveValue('Lire');
        await panel.typeRich('title', '');
        await panel.saveRefused('Please correct one error.');
        await expect(panel.fieldError(panel.titleField())).toHaveText(REQUIRED_IN_ENGLISH);
        await panel.close();

        // The site's highlights, Site Administrator: the empty list with
        // "Order" and "Add Highlight"; the panel's French boxes, closed with
        // "Save" left alone; signed out, the site's address opens the site's
        // home page, which lists the presses and carries no carousel (the
        // press's own, read above the same way, is the control; Actors row 2;
        // Rules 3, 11, 12, 13).
        const admin = await (await asUser('admin')).newPage();
        const site = new SiteHighlightsTab(admin);
        await site.goto();
        await expect(site.noItems()).toBeVisible();
        await expect(site.rows()).toHaveCount(0);
        await expect(site.orderButton()).toBeVisible();
        await expect(site.addButton()).toBeVisible();
        panel = await site.openAdd();
        await expect(panel.titleField(FR)).toBeHidden();
        await panel.localeToggle('French').click();
        await expect(panel.titleField(FR)).toBeVisible();
        await expect(panel.label(panel.titleField(FR))).toContainText('Title in French');
        await expect(panel.descriptionField(FR)).toBeVisible();
        await expect(panel.label(panel.descriptionField(FR))).toContainText('Description in French');
        await expect(panel.buttonLabelField(FR)).toBeVisible();
        await expect(panel.label(panel.buttonLabelField(FR))).toContainText('Button Label in French');
        await panel.close();
        await expect(site.noItems()).toBeVisible();
        const siteHome = new HomeCarousel(await openSignedOut());
        await siteHome.goto('index');
        await expect(siteHome.pressList()).toBeVisible();
        for (const press of [PK, tag]) {
            await expect(siteHome.listedPress(press)).toHaveCount(1);
        }
        await expect(siteHome.block()).toHaveCount(0);

        // Control: signed out, the home page in English shows "Second
        // call" with the button "Read on" (Rule 11).
        await home.goto(tag, {locale: 'en'});
        await expect(home.titles()).toHaveText([CFP.title, 'Second call']);
        await expect(home.button(home.slide('Second call'))).toHaveText('Read on');
    });
});
