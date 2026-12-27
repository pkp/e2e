// @ts-check
/**
 * @file playwright/tests/U16-categories.spec.js
 *
 * Categories — OMP suite for stable-3_5_0: one test per canonical scenario
 * the press runs, S1 to S6, S9 (common), S10 ({OJS OMP}), S8 and S11 ({OMP}),
 * in the press's own words: the Press Manager, Settings › Press ›
 * "Categories", a book's "Catalog Entry" page, "Order of monographs", "Press
 * editor", "Series editor", "Titles". S7 is {OJS OPS}. No scenario waits for
 * background jobs, so everything runs in the parallel `omp` project.
 * Spec: lines/stable-3_5_0/docs/specs/U16-categories.md
 *
 * Two `test.fixme`s stand beside S1 and S9 for the app's own faults, each
 * asserting what the spec says should happen (docs/tracking/ci-triage.md,
 * the row 'Not traced: the older "Categories" tab and window…'): the order
 * lost at "Add Category" (Rule 2b), and the editors and the picture lost
 * after a refused path (Fields, the category window). Their ordinary tests
 * assert an order only of seeded categories or after "Done", and tick no
 * editor and choose no picture before a refusal by the server.
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * the spec's Coverage section is the record of everything else left out):
 * A3, A6, A7, A8, A9, A10, A14, A17, A21, A22, A23, A24, A29, A30, A31, A32,
 * A33, A34, A35, OMP3, OMP4, OPS1.
 *
 * Seeding: scenario endpoints only, as footnote s says. Every scenario runs
 * on its own scratch press with throwaway accounts (the username twice as
 * password); `categories[]` seeds the tree in the list's order. S5 also reads
 * the seeded press. S6's second version is made on screen before the
 * scenario starts (no key makes one), S8's sidebar box and the block's
 * "Settings" are changed on screen, S10's Funding Coordinator is ticked
 * there. The visitor is a browser context with an empty storage state
 * (patterns.md, parallel lesson 8); every signed-in actor gets their own
 * `asUser` context. Every absence is read settled and paired with a positive
 * control taken the same way (M4, M6); mailbox silences are bounded by a
 * control mail (A8 of PRINCIPLES).
 */
const path = require('path');
const {test: base, expect} = require('../support/fixtures.js');
const {
    UNSAVED_QUESTION,
    CategoriesTab,
    CategoryWindow,
    CategoryPicker,
    CategoryPage,
    BrowseBlock,
    BrowseBlockSettings,
    PublicationEntryPage,
} = require('../../../../shared/playwright/pages/CategoriesPages.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {PluginsTab} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {onPostgres} = require('../../../../shared/playwright/support/database.js');
const {legacyLoadsSettled} = require('../../../../shared/playwright/support/legacy.js');
const {MonographLandingPage} = require('../pages/MonographLandingPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const wizard = require('../pages/SubmissionWizardPages.js');

const PRODUCTION = ['skipExternalReview', 'sendToProduction'];
const PICTURE = path.join(__dirname, '..', 'fixtures', 'files', 'profile-image-400.png');
/** Any file with the ending will do (footnote s): a one-pixel picture. */
const GIF = {
    name: 'picture.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
};
const EVE_BOX = 'Assign Eve Editor as Press editor';
const REQUIRED = 'This field is required.';
const PATH_TAKEN = 'The category path already exists. Please enter a unique path.';
const NOTHING_YET = 'No titles have been published yet.';
const AS = 'Applied Science';
const CS = 'Applied Science > Computer Science';
const ENG = 'Applied Science > Engineering';
const ASSIGNED_SUBJECT = 'You have been assigned as an editor on a submission to';

/** A visitor's page: a second browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
        const page = await context.newPage();
        await use(page);
        await context.close();
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u16${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles, extra = {}) {
    return {username, givenName, familyName, email: mailOf(username), roles, ...extra};
}

/**
 * A scratch press with a throwaway Press Manager (`${tag}mg`) and
 * Author (`${tag}au`), plus `extra` accounts and context keys.
 */
async function seedPress(ompApi, tag, {extra = [], ...keys} = {}) {
    await ompApi.createContext({
        tag,
        users: [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Author', ['author']), ...extra],
        ...keys,
    });
    return {manager: `${tag}mg`, author: `${tag}au`};
}

/** A book by the press's Author, placed in `categories` and published unless `keys` says otherwise. */
async function seedBook(ompApi, tag, n, title, categories, keys = {published: true}) {
    return ompApi.createSubmission({tag: `${tag}a${n}`, context: tag, submitter: `${tag}au`, title, categories, ...keys});
}

/** A page of an actor's own signed-in browser context. */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Collect every question the browser itself asks on a page, answering "OK". */
function browserQuestions(page) {
    const asked = [];
    page.on('dialog', (dialog) => {
        asked.push(`${dialog.type()}: ${dialog.message()}`);
        dialog.accept().catch(() => {});
    });
    return asked;
}

/** `locator` at the top right of `frame`: in its right half, above `below`, read once the boxes have settled. */
async function expectTopRight(locator, frame, below, what) {
    await expect(async () => {
        const box = await locator.boundingBox();
        const outer = await frame.boundingBox();
        const under = await below.boundingBox();
        expect(box && outer && under, `${what}: all have a box`).toBeTruthy();
        expect(box.x + box.width / 2, what).toBeGreaterThan(outer.x + outer.width / 2);
        expect(box.y + box.height, what).toBeLessThanOrEqual(under.y + 1);
    }).toPass({timeout: 5_000});
}

/** A book's workflow on its "Catalog Entry" page, once the form is drawn. */
async function openCatalogEntry(pub, submissionId) {
    await pub.gotoEditorial(submissionId);
    await pub.openEntryPage();
}

/** Press the open "Catalog Entry" page's "Save": the version's write is accepted and "Saved" shows. */
async function saveEntry(page, contextPath) {
    const answer = await new PublicationEntryPage(page, contextPath, {entry: 'Catalog Entry'}).save();
    expect(answer.status(), 'the save of "Catalog Entry"').toBe(200);
}

/**
 * A category page's picture opened at its own address, in a browser of its
 * own (a fresh context, so that no copy kept from an earlier read stands in
 * for the server's answer): its size in pixels.
 */
async function pictureAtItsAddress(browser, baseURL, cat) {
    await expect(cat.picture()).toBeVisible();
    const src = await cat.picture().getAttribute('src');
    expect(src, 'the picture has an address').toBeTruthy();
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
    try {
        const page = await context.newPage();
        const response = await page.goto(src);
        expect(response && response.status(), `${src} answers 200`).toBe(200);
        const img = page.locator('img').first();
        await expect.poll(() => img.evaluate((el) => (/** @type {HTMLImageElement} */ (el)).naturalWidth), {timeout: 30_000}).toBeGreaterThan(0);
        return await img.evaluate((el) => {
            const i = /** @type {HTMLImageElement} */ (el);
            return {width: i.naturalWidth, height: i.naturalHeight};
        });
    } finally {
        await context.close();
    }
}

/**
 * A submission list filtered by one category through the "Filters" window's
 * tick boxes, bounded by the list's reload.
 */
async function filterByCategory(page, contextPath, line, {view = 'active', heading = 'Active submissions'} = {}) {
    const dash = new EditorialDashboardPage(page, contextPath);
    await dash.goto(`?currentViewId=${view}`);
    await dash.expectViewHeading(heading);
    const picker = new CategoryPicker(page, await dash.openFilters());
    await picker.box(line).check();
    await applyFilters(dash, line);
    return dash;
}

/** "Apply Filters", bounded by the list's reload and the filter's chip. */
async function applyFilters(dash, line) {
    const reloaded = dash.listReload();
    await dash.applyFilters();
    await reloaded;
    await expect(dash.filterChipButton(`Categories: ${line}`)).toBeVisible();
}

/** Open a draft's wizard, or take the one just reloaded, and wait for its first step. */
async function openWizard(page, contextPath, submissionId) {
    await page.goto(wizard.wizardUrl(contextPath, submissionId));
    await wizard.expectWizardOpen(page);
}

/** Press "Continue" from the step the wizard stands on until "For the Editors" shows. */
async function toForTheEditors(page) {
    await wizard.continueUntil(page, wizard.STEPS.editors);
    await expect(wizard.richTextBody(page, wizard.CONTROLS.editorNote)).toBeVisible({timeout: 30_000});
}

/** An item of "Review"'s "For the Editors" panel by its label. */
function editorsReviewItem(page, label) {
    return wizard.reviewItem(wizard.reviewPanel(page, wizard.STEPS.editors), label);
}

/** Settings › Workflow › Submission › "Metadata": the form and its two "Categories" choices. */
async function openCategoriesSetting(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/management/settings/workflow`);
    await page.locator('#metadata-button').click();
    const no = page.getByRole('radio', {name: 'No, do not show authors this field.', exact: true});
    const yes = page.getByRole('radio', {name: 'Yes, add a categories field to the submission wizard.', exact: true});
    await expect(no).toBeVisible({timeout: 30_000});
    const form = page.locator('form').filter({has: no});
    const save = async () => {
        const saved = page.waitForResponse((r) => r.url().includes('/api/v1/contexts/') && r.request().method() === 'POST', {timeout: 30_000});
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).status()).toBe(200);
        await expect(form.locator('[role="status"]').filter({hasText: 'Saved'}).first()).toBeVisible({timeout: 30_000});
    };
    return {form, no, yes, save};
}

test.describe('Categories', () => {
    test('S1: Build the category tree', async ({asUser, browser, baseURL, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager, author} = await seedPress(ompApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            extra: [user(`${tag}ed`, 'Eve', 'Editor', ['editor'])],
        });
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Placement ${tag}`,
            decisions: PRODUCTION,
        });
        const page = await actorPage(asUser, manager);
        const tab = new CategoriesTab(page, tag);
        const pub = new PublishScreen(page, tag);
        const picker = new CategoryPicker(page);
        const cat = new CategoryPage(visitor, tag);

        // A press with no category: "Add Category" at the top right, no
        // "Order", "No Items"; the book's "Catalog Entry" page has no "Categories"
        // field, its "Date Published" box being the read's control.
        await tab.goto();
        await expect(tab.heading()).toBeVisible();
        await expect(tab.emptyLine()).toBeVisible();
        await expect(tab.emptyLine()).toHaveText('No Items');
        await expect(tab.rows()).toHaveCount(0);
        await expectTopRight(tab.addLink(), tab.grid(), tab.emptyLine(), '"Add Category" at the list\'s top right');
        await expect(tab.orderLink()).toBeHidden();
        await openCatalogEntry(pub, submissionId);
        await expect(pub.entryBox('datePublished')).toBeVisible();
        await expect(picker.field()).toHaveCount(0);

        // The window's fields (Fields).
        await tab.goto();
        let win = await tab.openAdd();
        await expect(win.heading()).toBeVisible();
        await expect(win.cancelLink()).toBeVisible();
        await expect(win.okButton()).toBeVisible();
        await expect(win.parentChosen()).toHaveText('None');
        await expect(win.pathLine()).toHaveText(new RegExp(`^\\s*The category's URL will be:\\s+\\S+/index\\.php/${tag}/(en/)?catalog/category/path\\s*$`));
        await expect(win.form()).toContainText('Order of monographs');
        await expect(win.orderChosen()).toHaveText('Title (A-Z)');
        await expect(win.form()).toContainText('Editorial Assignments');
        await expect(win.form()).toContainText(
            'Select the editorial users who should be assigned automatically to all new submissions to this category.'
        );
        expect(await win.editorLabels()).toEqual([EVE_BOX]);
        await expect(win.editorBox(EVE_BOX)).not.toBeChecked();

        // "OK" with nothing typed: refused in the browser, nothing sent, the
        // tick kept (Fields, the category window; Rule 4).
        await win.editorBox(EVE_BOX).check();
        expect(await win.saveRefusedInPlace(win.fieldError('path')), 'nothing sent').toBe(0);
        await expect(win.fieldError('name[en]')).toHaveText(REQUIRED);
        await expect(win.fieldError('path')).toHaveText(REQUIRED);
        await expect(win.heading()).toBeVisible();
        await expect(win.editorBox(EVE_BOX)).toBeChecked();

        // A top-level category, in two languages: the French box shows once
        // "Name" has the focus (the refusal put it there, so it is taken away
        // first); saved, no message, "No Items" under it.
        await win.pathBox().click();
        await expect(win.nameBox('fr_CA')).toBeHidden();
        await win.nameBox().click();
        await expect(win.nameBox('fr_CA')).toBeVisible();
        await win.nameBox().fill('Science');
        await win.nameBox('fr_CA').fill('Sciences');
        await win.pathBox().fill('science');
        await win.save();
        await expect(tab.notices()).toHaveCount(0);
        await tab.expectRows(['Science']);
        await expect(tab.noItemsUnder('Science')).toBeVisible();
        await expect(tab.noItemsUnder('Science')).toHaveText('No Items');

        // Refused paths: one taken, then one with a space (its message's
        // words are A9's); the window stays open (Fields, "Path"; Rule 4).
        win = await tab.openAdd();
        await win.nameBox().fill('Arts');
        await win.pathBox().fill('science');
        await win.saveRefused();
        await expect(win.fieldError('path')).toHaveText(PATH_TAKEN);
        await expect(tab.notices().first()).toBeVisible();
        await expect(win.nameBox()).toHaveValue('Arts');
        await win.pathBox().fill('my arts');
        await win.saveRefused();
        await expect(win.fieldError('path')).not.toHaveText(PATH_TAKEN);
        await expect(win.fieldError('path')).toHaveText(/\S/);
        await expect(win.heading()).toBeVisible();

        // Spaces around a path are dropped; "Order" now shows (Rules 2, 4, 6).
        await win.pathBox().fill(' arts ');
        await win.save();
        await tab.expectRows(['Science', 'Arts']);
        await expect(tab.orderLink()).toBeVisible();
        win = await tab.openEdit('Arts');
        await expect(win.pathBox()).toHaveValue('arts');
        await win.cancel();

        // A path in capitals: on PostgreSQL "Crafts" with "ARTS" saves
        // beside "Arts"; on MySQL or MariaDB it is refused as taken, "crafts"
        // saves, and "category/ARTS" opens "Arts" (Rules 4, 5a).
        win = await tab.openAdd();
        await win.nameBox().fill('Crafts');
        await win.pathBox().fill('ARTS');
        if (onPostgres) {
            await win.save();
        } else {
            await win.saveRefused();
            await expect(win.fieldError('path')).toHaveText(PATH_TAKEN);
            await win.pathBox().fill('crafts');
            await win.save();
            await cat.goto('ARTS');
            await expect(cat.heading()).toHaveText('Arts');
        }
        await tab.expectRowsAnyOrder(['Science', 'Arts', 'Crafts']);

        // Sub-categories: "Physics" in place of "No Items", then "Chemistry"
        // last under "Science" (Rules 1, 2).
        win = await tab.openAdd();
        await win.nameBox().fill('Physics');
        await win.pathBox().fill('physics');
        await win.parentSelect().selectOption({label: 'Science'});
        await win.save();
        await tab.expectUnder('Science', ['Physics']);
        await expect(tab.noItemsUnder('Science')).toBeHidden();
        await expect(tab.noItemsUnder('Arts')).toBeVisible();
        win = await tab.openAdd();
        await win.nameBox().fill('Chemistry');
        await win.pathBox().fill('chemistry');
        await win.parentSelect().selectOption({label: 'Science'});
        await win.save();
        await tab.expectUnder('Science', ['Physics', 'Chemistry']);

        // "Close", Escape and "Cancel" on a changed window (Fields).
        win = await tab.openEdit('Crafts');
        await win.nameBox().fill('Handicrafts');
        await win.leaveBox();
        expect(await win.close('dismiss')).toEqual([UNSAVED_QUESTION]);
        await expect(win.nameBox()).toHaveValue('Handicrafts');
        expect(await win.escape('accept')).toEqual([UNSAVED_QUESTION]);
        await tab.expectRowsAnyOrder(['Science', '— Physics', '— Chemistry', 'Arts', 'Crafts']);
        win = await tab.openEdit('Crafts');
        await win.nameBox().fill('Handicrafts');
        await win.leaveBox();
        expect(await win.cancel(), 'nothing asks').toEqual([]);
        await tab.expectRowsAnyOrder(['Science', '— Physics', '— Chemistry', 'Arts', 'Crafts']);

        // "Edit Category": the saved values, the parent grayed out, "Insert
        // Tag" with none to offer, a description typed (Rules 1, 6).
        win = await tab.openEdit('Science');
        await expect(win.nameBox()).toHaveValue('Science');
        await expect(win.nameBox('fr_CA')).toHaveValue('Sciences');
        await expect(win.pathBox()).toHaveValue('science');
        await expect(win.editorBox(EVE_BOX)).toBeChecked();
        await expect(win.parentSelect()).toBeDisabled();
        await win.expectNoTags();
        await win.typeDescription('Work in the natural sciences.');

        // The picture: a .gif refused, a PNG taken, saved with a new path
        // and shown as a small copy with "Delete" (Rules 4, 6).
        await win.chooseCover(GIF);
        await expect(win.uploadError()).toHaveText(/File extension error\./);
        await win.uploadCover(PICTURE);
        await expect(win.uploadedFileName()).toHaveText('profile-image-400.png');
        await expect(win.changeFileButton()).toBeVisible();
        await win.pathBox().fill('natural-science');
        await expect(tab.notices()).toHaveCount(0, {timeout: 30_000});
        await win.save();
        await expect(tab.notices()).toHaveCount(0);
        win = await tab.openEdit('Science');
        await expect(win.preview()).toBeVisible();
        await expect(win.deletePictureLink()).toBeVisible();
        await expect(win.editorBox(EVE_BOX)).toBeChecked();
        await win.cancel();

        // The visitor's page, with nothing listed yet (Rules 9, 11, 12).
        await cat.goto('natural-science');
        expect(await cat.crumbs()).toEqual(['Home', 'Science']);
        await expect(cat.crumbLinks()).toHaveText(['Home']);
        await expect(cat.heading()).toHaveText('Science');
        await expect(cat.picture()).toBeVisible();
        await expect.poll(async () => (await cat.pictureSize()).naturalWidth, {timeout: 30_000}).toBe(100);
        expect((await cat.pictureSize()).naturalHeight).toBe(100);
        await expect(cat.description()).toHaveText('Work in the natural sciences.');
        await expect(cat.subcategories().getByRole('heading')).toHaveText('Subcategories');
        await expect(cat.subcategoryLinks()).toHaveCount(2);
        for (const name of ['Physics', 'Chemistry']) {
            await expect(cat.subcategoryLinks().filter({hasText: name})).toHaveCount(1);
        }
        await expect(cat.count()).toHaveText('0 Titles');
        await expect(cat.emptyLine(NOTHING_YET)).toBeVisible();
        await expect(cat.items()).toHaveCount(0);

        // The old address and the address in capitals (Rules 5, 5a, 13).
        await cat.expectBareNotFound('science');
        await cat.goto('arts');
        await expect(cat.heading()).toHaveText('Arts');
        if (onPostgres) {
            await cat.goto('ARTS');
            await expect(cat.heading()).toHaveText('Crafts');
        }

        // A path changed only in letter case, and an address in other
        // capitals, per database (Rules 4, 5, 5a, 13).
        win = await tab.openEdit('Science');
        await expect(win.pathBox()).toHaveValue('natural-science');
        await win.pathBox().fill('NATURAL-SCIENCE');
        await win.save();
        await cat.goto('NATURAL-SCIENCE');
        await expect(cat.heading()).toHaveText('Science');
        if (onPostgres) {
            await cat.expectBareNotFound('natural-science');
            await cat.expectBareNotFound('Arts');
        } else {
            await cat.goto('natural-science');
            await expect(cat.heading()).toHaveText('Science');
            await cat.goto('Arts');
            await expect(cat.heading()).toHaveText('Arts');
        }

        // Other cover sizes {OMP} (Settings bullet 6; Rule 12): 106 and 100
        // become 50 and 40. "Science", saved again without a new picture,
        // keeps its 100 × 100 small copy; "Arts", given the same 400 × 400
        // PNG, gets one of 40 × 40, each read at its own address.
        const website = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});
        await website.goto();
        const advanced = await website.open('advanced');
        const maxWidth = advanced.form.getByLabel('Cover Image Max Width', {exact: true});
        const maxHeight = advanced.form.getByLabel('Cover Image Max Height', {exact: true});
        await expect(maxWidth).toHaveValue('106');
        await expect(maxHeight).toHaveValue('100');
        await maxWidth.fill('50');
        await maxHeight.fill('40');
        await advanced.save();
        await tab.goto();
        win = await tab.openEdit('Science');
        await win.save();
        await cat.goto('NATURAL-SCIENCE');
        await expect(cat.heading()).toHaveText('Science');
        expect(await pictureAtItsAddress(browser, baseURL, cat), 'the small copy kept').toEqual({width: 100, height: 100});
        win = await tab.openEdit('Arts');
        await win.uploadCover(PICTURE);
        await win.save();
        await cat.goto('arts');
        await expect(cat.heading()).toHaveText('Arts');
        expect(await pictureAtItsAddress(browser, baseURL, cat), 'a small copy at the new sizes').toEqual({width: 40, height: 40});

        // The picture deleted, the window left by "Cancel"; the description
        // stays (Rule 12b). The page showed the picture above.
        await cat.goto('NATURAL-SCIENCE');
        await expect(cat.picture()).toBeVisible();
        win = await tab.openEdit('Science');
        const question = await win.openDeletePicture();
        await expect(question.root()).toContainText('Are you sure you wish to delete this item? This action cannot be undone.');
        await win.confirmDeletePicture(question);
        await win.cancel();
        await cat.reload();
        await expect(cat.description()).toHaveText('Work in the natural sciences.');
        await expect(cat.picture()).toHaveCount(0);

        // Control: the book's "Catalog Entry" page, reloaded, holds "Categories"
        // with one tick box per category, none ticked (Rule 16).
        await openCatalogEntry(pub, submissionId);
        await page.reload();
        await expect(picker.boxes()).toHaveCount(5, {timeout: 30_000});
        const boxes = await picker.read();
        expect(boxes.map((b) => b.line).sort()).toEqual(['Arts', 'Crafts', 'Science', 'Science > Chemistry', 'Science > Physics']);
        expect(boxes.filter((b) => b.checked)).toEqual([]);
    });

    // The app's fault, stated in Fields, "The category window": an "OK"
    // refused for the path comes back with every "Editorial Assignments" box
    // unticked, so the next "OK" saves the category without its editors.
    // Enabled when the ticks survive the refusal.
    test.fixme('S1: the editors ticked in the window survive a refused path (Fields, the category window: every "Editorial Assignments" box comes back unticked; ci-triage "Not traced: the older "Categories" tab and window")', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s1f', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
            extra: [user(`${tag}ed`, 'Eve', 'Editor', ['editor'])],
            categories: [{path: 'science', title: 'Science'}],
        });
        const tab = new CategoriesTab(await actorPage(asUser, manager), tag);
        await tab.goto();
        let win = await tab.openAdd();
        await win.nameBox().fill('Arts');
        await win.pathBox().fill('science');
        await win.editorBox(EVE_BOX).check();
        await win.uploadCover(PICTURE);
        await win.saveRefused();
        await expect(win.fieldError('path')).toHaveText(PATH_TAKEN);
        await expect(win.editorBox(EVE_BOX)).toBeChecked();
        await expect(win.uploadedFileName()).toHaveText('profile-image-400.png');
        await win.pathBox().fill('arts');
        await win.save();
        win = await tab.openEdit('Arts');
        await expect(win.editorBox(EVE_BOX)).toBeChecked();
        await expect(win.preview()).toBeVisible();
    });

    test('S2: Remove a category, its sub-categories first', async ({asUser, ompApi, pkpMail, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager, author} = await seedPress(ompApi, tag, {
            categories: [
                {path: 'arts', title: 'Arts'},
                {
                    path: 'history',
                    title: 'History',
                    children: [
                        {path: 'modern-history', title: 'Modern History'},
                        {path: 'cold-war', title: 'Cold War'},
                    ],
                },
            ],
        });
        const empires = await seedBook(ompApi, tag, 1, 'Empires', ['history']);
        const posters = await seedBook(ompApi, tag, 2, 'Wall Posters', ['cold-war', 'arts']);

        // Before the removals, as the visitor reads them: the controls of
        // the later absences.
        const landing = new MonographLandingPage(visitor, tag);
        await landing.goto(empires.submissionId);
        await expect(landing.categoryLinks()).toHaveText(['History']);
        await landing.goto(posters.submissionId);
        await expect(landing.categoryLinks()).toHaveCount(2);
        await expect(landing.categoryLinks().filter({hasText: 'Cold War'})).toHaveCount(1);

        const page = await actorPage(asUser, manager);
        const tab = new CategoriesTab(page, tag);
        await tab.goto();
        await tab.expectRows(['Arts', 'History', '— Modern History', '— Cold War']);
        const tasks = new TasksPanel(page);
        await expect(tasks.bell()).toBeVisible();
        const tasksBefore = await tasks.count();
        const managerMailBefore = await pkpMail.count({to: mailOf(manager)});
        const authorMailBefore = await pkpMail.count({to: mailOf(author)});

        // The rows' links (Rules 3, 7).
        for (const name of ['Arts', 'Modern History', 'Cold War']) {
            await expect(tab.arrow(name)).toBeVisible();
        }
        await expect(tab.arrow('History')).toHaveCount(0);
        await expect(tab.strip('History').getByRole('link', {name: 'Remove', exact: true})).toHaveCount(0);
        await tab.openStrip('Arts');
        await expect(tab.stripLinks('Arts')).toHaveText(['Remove']);
        await tab.closeStrip('Arts');

        // "Cancel" (Fields, the questions before removing; Rules 3, 7).
        await tab.openStrip('Cold War');
        await expect(tab.stripLinks('Cold War')).toHaveText(['Edit', 'Remove']);
        let question = await tab.openRemove('Cold War', 'Confirm');
        await expect(question.root()).toContainText('Are you sure you wish to remove this category?');
        await question.answer('Cancel');
        await tab.expectRows(['Arts', 'History', '— Modern History', '— Cold War']);

        // A sub-category removed, then the last one, then the category: no
        // message at any of them (Rule 7).
        question = await tab.openRemove('Cold War', 'Confirm');
        await tab.confirmRemove(question, 'Cold War');
        await expect(tab.notices()).toHaveCount(0);
        await tab.expectRows(['Arts', 'History', '— Modern History']);
        await expect(tab.arrow('History')).toHaveCount(0);
        question = await tab.openRemove('Modern History', 'Confirm');
        await tab.confirmRemove(question, 'Modern History');
        await tab.expectRows(['Arts', 'History']);
        await expect(tab.arrow('History')).toBeVisible();
        question = await tab.openRemove('History', 'Delete');
        await expect(question.root()).toContainText('Are you sure you wish to delete this item? This action cannot be undone.');
        await tab.confirmRemove(question, 'History');
        await expect(tab.notices()).toHaveCount(0);
        await tab.expectRows(['Arts']);

        // The visitor's side (Rules 7, 13; Side effects).
        await landing.goto(empires.submissionId);
        await expect(landing.title()).toHaveText('Empires');
        await expect(landing.categoriesLabel()).toHaveCount(0);
        await expect(landing.sideColumn().getByRole('link', {name: 'History', exact: true})).toHaveCount(0);
        await landing.goto(posters.submissionId);
        await expect(landing.title()).toHaveText('Wall Posters');
        await expect(landing.categoryLinks()).toHaveText(['Arts']);
        const cat = new CategoryPage(visitor, tag);
        for (const gone of ['history', 'modern-history', 'cold-war']) {
            await cat.expectBareNotFound(gone);
        }

        // The submission lists' filter holds "Arts" alone (Side effects).
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto('?currentViewId=active');
        await new CategoryPicker(page, await dash.openFilters()).expectBoxes(['Arts']);

        // No email, no notice: bounded by a "Reset Password" mail the
        // visitor asks for to the manager's address (Side effects).
        await visitor.goto(`/index.php/${tag}/login/lostPassword`);
        await visitor.locator('form#lostPasswordForm input#email').fill(mailOf(manager));
        await visitor.locator('form#lostPasswordForm').getByRole('button', {name: 'Reset Password'}).click();
        await pkpMail.find({to: mailOf(manager), subject: 'Password Reset Confirmation'});
        expect(await pkpMail.count({to: mailOf(manager)})).toBe(managerMailBefore + 1);
        expect(await pkpMail.count({to: mailOf(author)})).toBe(authorMailBefore);
        await tab.goto();
        await tasks.expectCount(tasksBefore);

        // Control: "Arts" still opens and lists "Wall Posters" (Rule 7).
        await cat.goto('arts');
        await expect(cat.heading()).toHaveText('Arts');
        await expect(cat.itemTitles()).toHaveText(['Wall Posters']);
    });

    test('S3: Place an article in categories', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const editor = `${tag}se`;
        const reader = `${tag}sr`;
        const {manager, author} = await seedPress(ompApi, tag, {
            extra: [user(editor, 'Sol', 'Sectioned', ['sectionEditor']), user(reader, 'Rae', 'Readonly', ['sectionEditor'])],
            categories: [
                {path: 'arts', title: 'Arts'},
                {
                    path: 'applied-science',
                    title: AS,
                    children: [
                        {path: 'computer-science', title: 'Computer Science'},
                        {path: 'engineering', title: 'Engineering'},
                    ],
                },
            ],
        });
        const title = `Vision Book ${tag}`;
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title,
            decisions: PRODUCTION,
            participants: [
                {username: editor, role: 'sectionEditor'},
                {username: reader, role: 'sectionEditor', canChangeMetadata: false},
            ],
        });
        const LINES = ['Arts', AS, CS, ENG];

        // Control: the "Arts" filter, applied before "The field", does not
        // list the book (Rule 17).
        const managerPage = await actorPage(asUser, manager);
        let dash = await filterByCategory(managerPage, tag, 'Arts');
        await expect(dash.noItemsRow().or(dash.emptyState()).first()).toBeVisible();
        await expect(dash.row(title)).toHaveCount(0);

        // The field, then two boxes ticked, their parent not (Rules 2, 16).
        const page = await actorPage(asUser, editor);
        const asked = browserQuestions(page);
        const pub = new PublishScreen(page, tag);
        const picker = new CategoryPicker(page);
        await openCatalogEntry(pub, submissionId);
        await picker.expectBoxes(LINES);
        await picker.box(ENG).check();
        await picker.box('Arts').check();
        await picker.expectBoxes(LINES, ['Arts', ENG]);

        // Leaving without saving: nothing asks, nothing is kept (Rule 16b).
        await pub.selectPage('Title & Abstract');
        await pub.openEntryPage();
        await picker.expectBoxes(LINES);
        expect(asked, 'nothing asks').toEqual([]);

        // Saved, and read after a reload (Rules 16b, 16c).
        await picker.box(ENG).check();
        await picker.box('Arts').check();
        await saveEntry(page, tag);
        await page.reload();
        await picker.expectBoxes(LINES, ['Arts', ENG]);

        // A saved category unticked, not saved: it is back (Rule 16b).
        await picker.box('Arts').uncheck();
        await picker.expectBoxes(LINES, [ENG]);
        await pub.selectPage('Title & Abstract');
        await pub.openEntryPage();
        await picker.expectBoxes(LINES, ['Arts', ENG]);
        expect(asked, 'nothing asks').toEqual([]);

        // An editor who may not change the version: "Save" stays grayed out
        // whatever they tick (Rule 16b).
        const otherPage = await actorPage(asUser, reader);
        const otherPub = new PublishScreen(otherPage, tag);
        const otherPicker = new CategoryPicker(otherPage);
        await openCatalogEntry(otherPub, submissionId);
        await otherPicker.expectBoxes(LINES, ['Arts', ENG]);
        await expect(otherPub.pageSave()).toBeDisabled();
        await otherPicker.box(AS).check();
        await otherPicker.expectBoxes(LINES, ['Arts', AS, ENG]);
        await expect(otherPub.pageSave()).toBeDisabled();
        await otherPage.reload();
        await otherPicker.expectBoxes(LINES, ['Arts', ENG]);

        // The filter (Press Manager): by the category itself, never by its
        // parent (Rule 17).
        dash = await filterByCategory(managerPage, tag, 'Arts');
        await expect(dash.row(title)).toHaveCount(1);
        dash = await filterByCategory(managerPage, tag, ENG);
        await expect(dash.row(title)).toHaveCount(1);
        dash = await filterByCategory(managerPage, tag, AS);
        await expect(dash.noItemsRow().or(dash.emptyState()).first()).toBeVisible();
        await expect(dash.row(title)).toHaveCount(0);
    });

    test('S4: The author picks categories while submitting', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const single = (title) => ({path: title.toLowerCase(), title});
        const {manager, author} = await seedPress(ompApi, tag, {
            categories: [
                single('Arts'),
                {path: 'applied-science', title: AS, children: [single('Engineering')]},
                ...['Botany', 'Chemistry', 'Economics', 'History', 'Law', 'Music', 'Philosophy'].map(single),
            ],
        });
        const draft = (n) =>
            ompApi.createSubmission({
                tag: `${tag}d${n}`,
                context: tag,
                submitter: author,
                title: `Draft ${n} ${tag}`,
                submitted: false,
                files: [{file: 'article.pdf'}],
            });
        const first = await draft(1);
        const second = await draft(2);
        const LINES = ['Arts', AS, ENG, 'Botany', 'Chemistry', 'Economics', 'History', 'Law', 'Music', 'Philosophy'];

        // Control: before the first "Save" on Settings the Author's step has
        // no "Categories" field; "Cover Note to Editor" is the read's
        // control (Settings bullet 1).
        const authorPage = await actorPage(asUser, author);
        const picker = new CategoryPicker(authorPage);
        await openWizard(authorPage, tag, first.submissionId);
        await toForTheEditors(authorPage);
        await expect(picker.field()).toHaveCount(0);

        // The setting stands at "No"; "Yes" is chosen and saved.
        const page = await actorPage(asUser, manager);
        let setting = await openCategoriesSetting(page, tag);
        await expect(setting.form).toContainText(
            'Should the submitting author be asked to select a category when they make a new submission?'
        );
        await expect(setting.no).toBeChecked();
        await expect(setting.yes).not.toBeChecked();
        await setting.yes.check();
        await setting.save();

        // The Author's step, reloaded: ten tick boxes, none ticked (Fields,
        // the picker; Actors row 3).
        await authorPage.reload();
        await wizard.expectWizardOpen(authorPage);
        await toForTheEditors(authorPage);
        await expect(picker.description()).toHaveText('Select only the categories that are appropriate for your submission.');
        await picker.expectBoxes(LINES);

        // A category picked, shown on "Review" (Rule 16).
        await picker.box('Arts').check();
        await wizard.openReview(authorPage);
        await expect(editorsReviewItem(authorPage, 'Categories')).toHaveText(/^\s*Categories\s*Arts\s*$/);

        // The editor's side (Rule 16).
        await wizard.confirmSubmit(authorPage);
        const pub = new PublishScreen(page, tag);
        const placed = new CategoryPicker(page);
        await openCatalogEntry(pub, first.submissionId);
        await placed.expectBoxes(LINES, ['Arts']);

        // The typing box in "Filters" (Rules 16a, 17).
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto('?currentViewId=active');
        const filter = new CategoryPicker(page, await dash.openFilters());
        await expect(filter.typingBox()).toBeVisible();
        await expect(filter.boxes()).toHaveCount(0);
        await filter.type('art');
        await filter.choose('Arts');
        await applyFilters(dash, 'Arts');
        await expect(dash.row(`Draft 1 ${tag}`)).toHaveCount(1);

        // An eleventh category (Rule 4).
        const tab = new CategoriesTab(page, tag);
        await tab.goto();
        const win = await tab.openAdd();
        await win.nameBox().fill('Zoology');
        await win.pathBox().fill('zoology');
        await win.save();
        await tab.expectLast('Zoology');

        // The typing box in the wizard (Fields, the picker; Rule 16a). No
        // letters are left in the box (A30).
        await openWizard(authorPage, tag, second.submissionId);
        await toForTheEditors(authorPage);
        await expect(picker.typingBox()).toBeVisible();
        await expect(picker.typingBox()).toHaveValue('');
        await expect(picker.boxes()).toHaveCount(0);
        await expect(picker.chips()).toHaveCount(0);
        await picker.type('sci');
        await expect(picker.options()).toHaveText([AS, ENG]);
        await picker.choose(ENG);
        await expect(picker.chips()).toHaveCount(1);
        await expect(picker.chips()).toContainText(ENG);
        await picker.type('SCI');
        await expect(picker.options()).toHaveText([AS]);
        await picker.choose(AS);
        await expect(picker.chips()).toHaveCount(2);
        await picker.removeButton(AS).click();
        await expect(picker.chips()).toHaveCount(1);
        await expect(picker.removeButton(ENG)).toBeVisible();

        // "Review" (Fields, the picker).
        await wizard.openReview(authorPage);
        await expect(editorsReviewItem(authorPage, 'Categories')).toHaveText(
            /^\s*Categories\s*Applied Science > Engineering\s*$/
        );

        // "No" again: the field is gone from the step and from "Review", the
        // draft's category stays (Settings bullet 1).
        setting = await openCategoriesSetting(page, tag);
        await expect(setting.yes).toBeChecked();
        await setting.no.check();
        await setting.save();
        await authorPage.reload();
        await wizard.expectWizardOpen(authorPage);
        await toForTheEditors(authorPage);
        await expect(picker.field()).toHaveCount(0);
        await wizard.openReview(authorPage);
        await expect(editorsReviewItem(authorPage, 'Cover Note to Editor')).toBeVisible();
        await expect(editorsReviewItem(authorPage, 'Categories')).toHaveCount(0);
        await wizard.confirmSubmit(authorPage);
        await openCatalogEntry(pub, second.submissionId);
        await expect(placed.boxes()).toHaveCount(11);
        expect((await placed.read()).filter((b) => b.checked).map((b) => b.line)).toEqual([ENG]);
    });

    test('S5: A visitor browses by category', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
            itemsPerPage: 2,
            categories: [
                {
                    path: 'science',
                    title: 'Science',
                    children: [
                        {path: 'astronomy', title: 'Astronomy'},
                        {path: 'physics', title: 'Physics'},
                    ],
                },
            ],
        });
        const out = (datePublished) => ({published: true, ...(datePublished ? {datePublished} : {})});
        await seedBook(ompApi, tag, 1, 'Sun Study', ['science'], out());
        await seedBook(ompApi, tag, 2, 'Moon Study', ['science'], out());
        await seedBook(ompApi, tag, 3, 'Alpha Result', ['physics'], out('2024-03-02'));
        await seedBook(ompApi, tag, 4, 'Beta Result', ['physics'], out('2024-03-03'));
        await seedBook(ompApi, tag, 5, 'Gamma Result', ['physics'], out('2024-03-01'));
        await seedBook(ompApi, tag, 6, 'Draft Theory', ['physics'], {});
        const cat = new CategoryPage(visitor, tag);

        // A parent's page (Rules 2, 8, 9, 10, 11).
        await cat.goto('science');
        expect(await cat.crumbs()).toEqual(['Home', 'Science']);
        await expect(cat.crumbLinks()).toHaveText(['Home']);
        await expect(cat.crumbLink('Home')).toHaveAttribute('href', new RegExp(`/index\\.php/${tag}(/en)?(/index)?$`));
        await expect(cat.heading()).toHaveText('Science');
        await expect(cat.subcategoryLinks()).toHaveText(['Astronomy', 'Physics']);
        await expect(cat.itemTitles()).toHaveText(['Moon Study', 'Sun Study']);
        await expect(cat.paging()).toHaveCount(0);

        // A sub-category's page, over two pages; the three listed books
        // are the control that "Draft Theory" is not (Rules 8, 9, 10, 11).
        await cat.subcategoryLinks().filter({hasText: 'Physics'}).click();
        await expect(cat.heading()).toHaveText('Physics');
        expect(await cat.crumbs()).toEqual(['Home', 'Science', 'Physics']);
        await expect(cat.crumbLinks()).toHaveText(['Home', 'Science']);
        await expect(cat.count()).toHaveText('3 Titles');
        await expect(cat.subcategories()).toHaveCount(0);
        const firstPage = async () => {
            await expect(cat.itemTitles()).toHaveText(['Alpha Result', 'Beta Result']);
            await expect(cat.paging()).toContainText('1-2 of 3');
            await expect(cat.pageLink('Next')).toBeVisible();
            await expect(cat.pageLink('Previous')).toHaveCount(0);
        };
        await firstPage();
        await cat.pageLink('Next').click();
        await expect(visitor).toHaveURL(/\/category\/physics\/2$/);
        await expect(cat.itemTitles()).toHaveText(['Gamma Result']);
        await expect(cat.paging()).toContainText('3-3 of 3');
        await expect(cat.pageLink('Previous')).toBeVisible();
        await expect(cat.pageLink('Next')).toHaveCount(0);
        await cat.pageLink('Previous').click();
        await firstPage();

        // The heading over the list, drawn at a phone's width and at a wide
        // window's (Fields, the category's page).
        await expect(cat.listHeading()).toHaveText('All Books');
        const {height} = visitor.viewportSize();
        for (const width of [390, 1280]) {
            await visitor.setViewportSize({width, height});
            await expect.poll(() => cat.listHeadingDrawn(), {message: `"All Books" at ${width} pixels`}).toBe(true);
        }

        // Back up the breadcrumb (Rule 11), then an unknown address (Rule 13).
        await cat.crumbLink('Science').click();
        await expect(cat.heading()).toHaveText('Science');
        await expect(visitor).toHaveURL(/\/category\/science$/);
        await expect(cat.itemTitles()).toHaveText(['Moon Study', 'Sun Study']);
        await cat.expectBareNotFound('nowhere');

        // Another order (Press Manager), each read by the visitor (Rule
        // 10; Settings bullet 3); the count stays 3 (Rule 8).
        const tab = new CategoriesTab(await actorPage(asUser, manager), tag);
        await tab.goto();
        for (const [order, titles] of [
            ['Title (Z-A)', ['Gamma Result', 'Beta Result']],
            ['Publication date (oldest first)', ['Gamma Result', 'Alpha Result']],
            ['Publication date (newest first)', ['Beta Result', 'Alpha Result']],
        ]) {
            const win = await tab.openEdit('Physics');
            await win.orderSelect().selectOption({label: order});
            await win.save();
            await cat.goto('physics');
            await expect(cat.itemTitles(), order).toHaveText(titles);
            await expect(cat.count()).toHaveText('3 Titles');
        }

        // The seeded press's pages {OMP}, only read (Fields, the category's
        // page); its counts vary with earlier runs.
        const seeded = new CategoryPage(visitor, 'publicknowledge', {locale: 'en'});
        await seeded.goto('applied-science');
        await expect(seeded.heading()).toHaveText(AS);
        expect(await seeded.crumbs()).toEqual(['Home', AS]);
        await expect(seeded.count()).toHaveText(/^\s*\d+ Titles\s*$/);
        await expect(seeded.subcategoryLinks()).toHaveText(['Computer Science', 'Engineering']);
    });

    test('S6: An article joins and leaves a category\'s page', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
            categories: [
                {path: 'science', title: 'Science'},
                {path: 'oceans', title: 'Oceans'},
                {path: 'rivers', title: 'Rivers'},
            ],
        });
        const out = {published: true};
        await seedBook(ompApi, tag, 1, 'Sun Study', ['science'], out);
        const moon = await seedBook(ompApi, tag, 2, 'Moon Study', ['science'], out);
        const late = await seedBook(ompApi, tag, 3, 'Late Study', ['science'], {decisions: PRODUCTION});
        const star = await seedBook(ompApi, tag, 4, 'Star Study', ['oceans'], out);
        const LINES = ['Science', 'Oceans', 'Rivers'];

        const page = await actorPage(asUser, manager);
        const pub = new PublishScreen(page, tag);
        const picker = new CategoryPicker(page);
        const cat = new CategoryPage(visitor, tag);
        const landing = new MonographLandingPage(visitor, tag);
        const published = {view: 'published', heading: 'Published'};

        // The given: "Star Study"'s second version, made on screen and moved
        // from "Oceans" to "Rivers" (footnote s: no key makes one).
        await pub.gotoEditorial(star.submissionId);
        await pub.selectPage('Title & Abstract');
        await pub.createNewVersion();
        // The panel may land on "Workflow: Copyediting": back to the version.
        await pub.selectPage('Title & Abstract');
        await pub.expectVersion(2);
        await pub.openEntryPage();
        await picker.expectBoxes(LINES, ['Oceans']);
        await picker.box('Oceans').uncheck();
        await picker.box('Rivers').check();
        await saveEntry(page, tag);
        await page.reload();
        await picker.expectBoxes(LINES, ['Rivers']);

        // Published: "Late Study" joins at once (Rules 8a, 17; Side effects).
        await cat.goto('science');
        await expect(cat.count()).toHaveText('2 Titles');
        await expect(cat.itemTitles()).toHaveText(['Moon Study', 'Sun Study']);
        await pub.gotoEditorial(late.submissionId);
        await pub.selectPage('Title & Abstract');
        await pub.publish();
        await cat.reload();
        await expect(cat.count()).toHaveText('3 Titles');
        await expect(cat.itemTitles()).toHaveText(['Late Study', 'Moon Study', 'Sun Study']);
        await landing.goto(late.submissionId);
        await expect(landing.categoryLinks()).toHaveText(['Science']);

        // Unpublished: "Moon Study" leaves at once (Rule 8a).
        await pub.gotoEditorial(moon.submissionId);
        await pub.selectPage('Title & Abstract');
        await pub.takeBack('Unpublish');
        await cat.goto('science');
        await expect(cat.count()).toHaveText('2 Titles');
        await expect(cat.itemTitles()).toHaveText(['Late Study', 'Sun Study']);

        // Moved while published: at once too (Rule 8a).
        await openCatalogEntry(pub, late.submissionId);
        await picker.expectBoxes(LINES, ['Science']);
        await picker.box('Science').uncheck();
        await picker.box('Oceans').check();
        await saveEntry(page, tag);
        await cat.reload();
        await expect(cat.itemTitles()).toHaveText(['Sun Study']);
        await cat.goto('oceans');
        await expect(cat.itemTitles()).toHaveText(['Late Study', 'Star Study']);

        // What readers see of "Star Study": listed on `on`, not on `off`, its
        // own page naming `names`.
        const oceans = {path: 'oceans', with: ['Late Study', 'Star Study'], without: ['Late Study']};
        const rivers = {path: 'rivers', with: ['Star Study'], without: []};
        const expectStarOn = async (on, off) => {
            await cat.goto(on.path);
            await expect(cat.itemTitles()).toHaveText(on.with);
            await cat.goto(off.path);
            await expect(cat.count()).toHaveText(`${off.without.length} Titles`);
            await expect(cat.itemTitles()).toHaveText(off.without);
        };
        const expectFilters = async (finds, misses) => {
            let dash = await filterByCategory(page, tag, finds, published);
            await expect(dash.row('Star Study')).toHaveCount(1);
            dash = await filterByCategory(page, tag, misses, published);
            await expect(dash.row('Star Study')).toHaveCount(0);
            return dash;
        };

        // A new version waiting changes nothing (Rules 8b, 17a). "Rivers"
        // holds no published book, so its list is empty.
        await expectStarOn(oceans, rivers);
        await landing.goto(star.submissionId);
        await expect(landing.categoryLinks()).toHaveText(['Oceans']);
        const empty = await expectFilters('Oceans', 'Rivers');
        await expect(empty.noItemsRow().or(empty.emptyState()).first()).toBeVisible();

        // The new version published (Rules 8c, 17a). "Oceans" still finds
        // "Late Study", the control that its list has drawn.
        const chooseStar = async (version) => {
            await pub.gotoEditorial(star.submissionId);
            await pub.selectPage('Title & Abstract');
            await pub.chooseVersion(version);
            await pub.expectVersion(version);
        };
        const publishSecond = async () => {
            await chooseStar(2);
            await pub.publish();
        };
        await publishSecond();
        await expectStarOn(rivers, oceans);
        await landing.goto(star.submissionId);
        await expect(landing.categoryLinks()).toHaveText(['Rivers']);
        const others = await expectFilters('Rivers', 'Oceans');
        await expect(others.row('Late Study')).toHaveCount(1);

        // The current version unpublished, the first staying (Rule 8c).
        await chooseStar(2);
        await pub.takeBack('Unpublish');
        await expectStarOn(oceans, rivers);

        // The earlier version unpublished, the second published again (Rule 8c).
        await publishSecond();
        await chooseStar(1);
        await pub.expectPublicationStatus('Published');
        await pub.takeBack('Unpublish');
        await expectStarOn(rivers, oceans);

        // Control: "Sun Study" stayed listed throughout (Rule 8).
        await cat.goto('science');
        await expect(cat.itemTitles()).toHaveText(['Sun Study']);
    });

    test('S8: The press\'s "Browse" block', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
            categories: [
                {path: 'science', title: 'Science', children: [{path: 'physics', title: 'Physics'}]},
                {path: 'arts', title: 'Arts'},
            ],
        });
        const cat = new CategoryPage(visitor, tag);
        const block = new BrowseBlock(visitor);
        const DRAWN = [
            {name: 'Science', indented: false},
            {name: 'Physics', indented: true},
            {name: 'Arts', indented: false},
        ];

        // Control: before the "Save" the visitor's "Arts" page has no
        // "Browse" block (Settings bullet 7); the page's heading is the read.
        await cat.goto('arts');
        await expect(cat.heading()).toHaveText('Arts');
        await expect(block.root()).toHaveCount(0);

        // Placed: "Sidebar" holds "Browse Block", unticked; ticked and saved
        // (Settings bullet 7).
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag, {thumbnailField: 'pressThumbnail'});
        await settings.goto();
        const setup = await settings.open('appearance-setup');
        await expect(setup.sidebar.box('Browse Block')).toBeVisible();
        await expect(setup.sidebar.box('Browse Block')).not.toBeChecked();
        await setup.sidebar.box('Browse Block').check();
        await setup.save();

        // The block: "Browse", the line "Categories" and the links in the
        // manager's order, "Physics" indented; "Arts" marked, grayed with a
        // grey bar (Rules 2, 15).
        await cat.goto('arts');
        await expect(block.title()).toHaveText('Browse');
        await expect(block.categories()).toHaveCount(1);
        await expect(block.submenuLinks()).toHaveCount(3);
        expect(await block.entries()).toEqual(DRAWN);
        expect(await block.markedNames()).toEqual(['Arts']);
        const marked = await block.look('Arts');
        const plain = await block.look('Science');
        expect(marked.color).not.toBe(plain.color);
        expect(parseFloat(marked.barWidth)).toBeGreaterThan(0);
        expect(marked.barStyle).toBe('solid');
        const [r, g, b] = (marked.barColor.match(/\d+/g) || []).map(Number);
        expect(r === g && g === b, `the bar is grey (${marked.barColor})`).toBe(true);
        expect(plain.barStyle).toBe('none');

        // Another category's link: "Science" opens its page, marked alone
        // (Rule 15).
        await block.link('Science').click();
        await expect(cat.heading()).toHaveText('Science');
        await expect(visitor).toHaveURL(/\/category\/science$/);
        expect(await block.markedNames()).toEqual(['Science']);

        // The window's "Close" and "Cancel" (Settings bullet 8): with
        // "Categories" unticked, "Close" makes the browser ask; "Cancel" there
        // keeps the window, "OK" closes it. The window's own "Cancel" asks
        // nothing (the question "Close" raised, caught by the same listener,
        // is the positive control; the window gone bounds the wait). The
        // visitor's reloaded block still lists the categories.
        const plugins = new PluginsTab(page, tag);
        const blockSettings = new BrowseBlockSettings(page);
        const asked = [];
        let answer = 'dismiss';
        page.on('dialog', (dialog) => {
            asked.push(dialog.message());
            (answer === 'accept' ? dialog.accept() : dialog.dismiss()).catch(() => {});
        });
        await plugins.goto();
        await blockSettings.open(plugins);
        await blockSettings.box('Categories').uncheck();
        await blockSettings.root().getByRole('button', {name: 'Close', exact: true}).click();
        await expect.poll(() => asked).toEqual([UNSAVED_QUESTION]);
        await expect(blockSettings.group()).toBeVisible();
        await expect(blockSettings.box('Categories')).not.toBeChecked();
        answer = 'accept';
        await blockSettings.leave('Close');
        expect(asked).toEqual([UNSAVED_QUESTION, UNSAVED_QUESTION]);
        await plugins.goto();
        await blockSettings.open(plugins);
        await blockSettings.box('Categories').uncheck();
        await blockSettings.leave('Cancel');
        expect(asked, 'the window\'s own "Cancel" asks nothing').toHaveLength(2);
        await cat.reload();
        await expect(cat.heading()).toHaveText('Science');
        await expect(block.categories()).toHaveCount(1);
        expect(await block.entries()).toEqual(DRAWN);

        // "Categories" unticked: the window's "Browse Possibilities" with its
        // three boxes ticked; "Categories" unticked and saved; the reloaded
        // block keeps "Browse" and "New Releases" (the positive control) but
        // has no line "Categories" and no category link (Settings bullet 8;
        // Rule 15).
        await plugins.goto();
        await blockSettings.open(plugins);
        await expect(blockSettings.group()).toBeVisible();
        expect(await blockSettings.boxes()).toEqual([
            {name: 'New releases', checked: true},
            {name: 'Categories', checked: true},
            {name: 'Series', checked: true},
        ]);
        await blockSettings.box('Categories').uncheck();
        expect(await blockSettings.save()).toBe(200);
        await cat.reload();
        await expect(cat.heading()).toHaveText('Science');
        await expect(block.title()).toHaveText('Browse');
        await expect(block.link('New Releases')).toBeVisible();
        await expect(block.categories()).toHaveCount(0);
        await expect(block.root()).not.toContainText('Categories');
        for (const name of ['Arts', 'Physics', 'Science']) {
            await expect(block.link(name)).toHaveCount(0);
        }

        // Control: "Arts"'s own page still opens, headed "Arts": only the
        // block lost its list (Settings bullet 8).
        await cat.goto('arts');
        await expect(cat.heading()).toHaveText('Arts');
        await expect(block.link('New Releases')).toBeVisible();
    });

    test('S9: Order the categories, and give one another parent', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
            sidebar: ['browseblockplugin'],
            categories: [
                {path: 'arts', title: 'Arts'},
                {
                    path: 'science',
                    title: 'Science',
                    children: [
                        {path: 'physics', title: 'Physics'},
                        {path: 'chemistry', title: 'Chemistry'},
                    ],
                },
                {path: 'history', title: 'History'},
            ],
        });
        await seedBook(ompApi, tag, 1, 'Sun Study', ['physics']);
        const cat = new CategoryPage(visitor, tag);
        const block = new BrowseBlock(visitor);

        // Control: before "Done" the visitor's block reads the seeded order
        // (Rule 2).
        await cat.goto('science');
        await expect(block.submenuLinks()).toHaveText(['Arts', 'Science', 'Physics', 'Chemistry', 'History']);

        // The keyboard (Rule 3a).
        const page = await actorPage(asUser, manager);
        const asked = browserQuestions(page);
        const tab = new CategoriesTab(page, tag);
        await tab.goto();
        await tab.expectRows(['Arts', 'Science', '— Physics', '— Chemistry', 'History']);
        await tab.tabTo(tab.nameLink('Arts'));
        await page.keyboard.press('Enter');
        let win = new CategoryWindow(page);
        await win.expectOpen();
        await expect(win.heading()).toBeVisible();
        await win.cancel();
        await tab.tabButton().focus();
        await tab.tabTo(tab.arrow('Arts'));
        await page.keyboard.press('Enter');
        await expect(tab.stripLinks('Arts')).toHaveText(['Remove']);
        await tab.closeStrip('Arts');

        // "Order": "Add Category" opens nothing meanwhile (Rule 2a); "A new
        // category" below is the control that it does otherwise.
        await tab.startOrdering();
        await tab.addLink().click();
        await legacyLoadsSettled(page);
        await expect(win.form()).toHaveCount(0);
        await expect(tab.doneLink()).toBeVisible();

        // "Done": the new order, no message (Rules 2, 2a; Side effects).
        await tab.drag('History', 'Arts');
        await tab.expectRows(['History', 'Arts', 'Science', '— Physics', '— Chemistry']);
        await tab.drag('Chemistry', 'Physics');
        const ORDERED = ['History', 'Arts', 'Science', '— Chemistry', '— Physics'];
        await tab.expectRows(ORDERED);
        await tab.done();
        await expect(tab.notices()).toHaveCount(0);
        await tab.expectRows(ORDERED);

        // The visitor's side (Rule 2).
        await cat.goto('science');
        await expect(cat.subcategoryLinks()).toHaveText(['Chemistry', 'Physics']);
        await expect(block.submenuLinks()).toHaveText(['History', 'Arts', 'Science', 'Chemistry', 'Physics']);

        // Left before "Done": another tab and back keeps it, a reload drops
        // it, and nothing asks (Rule 2a).
        const MOVED = ['Arts', 'History', 'Science', '— Chemistry', '— Physics'];
        await tab.startOrdering();
        await tab.drag('Arts', 'History');
        await tab.expectRows(MOVED);
        await tab.leaveFor('Masthead');
        await tab.openTab();
        await tab.expectRows(MOVED);
        await expect(tab.doneLink()).toBeVisible();
        await expect(tab.cancelOrderingLink()).toBeVisible();
        await tab.reload();
        await tab.expectRows(ORDERED);
        expect(asked, 'nothing asks').toEqual([]);

        // "Cancel ordering" (Rule 2a; the "No Items" lines are A33's).
        await tab.startOrdering();
        await tab.drag('Arts', 'History');
        await tab.expectRows(MOVED);
        await tab.cancelOrdering();
        await tab.expectRows(ORDERED);
        await tab.reload();
        await tab.expectRows(ORDERED);

        // Another parent (Fields, "Parent Category"; Rules 1, 11).
        win = await tab.openEdit('Physics');
        await expect(win.parentChosen()).toHaveText('Science');
        await expect(win.parentOptions()).toHaveCount(4);
        expect((await win.parentOptions().allTextContents()).map((t) => t.trim()).sort()).toEqual(['Arts', 'History', 'None', 'Science']);
        await win.parentSelect().selectOption({label: 'Arts'});
        await win.save();
        await tab.expectRows(['History', 'Arts', '— Physics', 'Science', '— Chemistry']);
        await cat.goto('physics');
        expect(await cat.crumbs()).toEqual(['Home', 'Arts', 'Physics']);
        await expect(cat.itemTitles()).toHaveText(['Sun Study']);

        // No parent: a top-level category, wherever it stands (Rules 1, 11).
        win = await tab.openEdit('Physics');
        await win.parentSelect().selectOption({label: 'None'});
        await win.save();
        await tab.expectRowsAnyOrder(['History', 'Arts', 'Physics', 'Science', '— Chemistry']);
        await expect(tab.nameLink('Physics')).toBeVisible();
        await expect(tab.nameLink('Chemistry')).toHaveCount(0);
        await cat.reload();
        expect(await cat.crumbs()).toEqual(['Home', 'Physics']);

        // A new category goes last; the others' places are Rule 2b's.
        win = await tab.openAdd();
        await win.nameBox().fill('Zoology');
        await win.pathBox().fill('zoology');
        await win.save();
        await tab.expectLast('Zoology');
        await tab.expectRowsAnyOrder(['History', 'Arts', 'Physics', 'Science', '— Chemistry', 'Zoology']);
    });

    // The app's fault, stated in Rule 2b: "Add Category" numbers all the
    // press's categories afresh without regard to their order, so the order
    // set with "Order" is lost. Enabled when it lasts.
    test.fixme('S9: the order set with "Order" lasts through "Add Category" (Rule 2b: the earlier categories change places; ci-triage "Not traced: the older "Categories" tab and window")', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s9f', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
            categories: [
                {path: 'arts', title: 'Arts'},
                {
                    path: 'science',
                    title: 'Science',
                    children: [
                        {path: 'physics', title: 'Physics'},
                        {path: 'chemistry', title: 'Chemistry'},
                    ],
                },
                {path: 'history', title: 'History'},
            ],
        });
        const tab = new CategoriesTab(await actorPage(asUser, manager), tag);
        await tab.goto();
        await tab.startOrdering();
        await tab.drag('History', 'Arts');
        await tab.drag('Chemistry', 'Physics');
        await tab.done();
        await tab.expectRows(['History', 'Arts', 'Science', '— Chemistry', '— Physics']);
        const win = await tab.openAdd();
        await win.nameBox().fill('Optics');
        await win.pathBox().fill('optics');
        await win.parentSelect().selectOption({label: 'Science'});
        await win.save();
        await tab.expectRows(['History', 'Arts', 'Science', '— Chemistry', '— Physics', '— Optics']);
    });

    test('S10: A category\'s editors are assigned when a submission arrives', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const paula = `${tag}pp`;
        const sam = `${tag}ss`;
        const dan = `${tag}dd`;
        const una = `${tag}us`;
        const flo = `${tag}ff`;
        const {manager, author} = await seedPress(ompApi, tag, {
            submitWithCategories: true,
            series: [{path: 'alpha', title: 'Alpha series'}],
            roles: {copyeditor: {stages: {submission: true}}},
            categories: [
                {path: 'arts', title: 'Arts'},
                {path: 'science', title: 'Science', children: [{path: 'physics', title: 'Physics'}]},
            ],
            extra: [
                user(paula, 'Paula', 'Physics', ['sectionEditor'], {categories: ['physics']}),
                user(sam, 'Sam', 'Section', ['sectionEditor'], {categories: ['physics'], series: ['alpha']}),
                user(dan, 'Dan', 'Disabled', ['sectionEditor'], {categories: ['physics'], disabled: true}),
                user(una, 'Una', 'Science', ['sectionEditor'], {categories: ['science']}),
                user(flo, 'Flo', 'Funding', ['funding']),
                user(`${tag}cc`, 'Cora', 'Copy', ['copyeditor']),
                user(`${tag}pe`, 'Petra', 'Production', ['productionEditor']),
            ],
        });
        const draft = (n) =>
            ompApi.createSubmission({
                tag: `${tag}d${n}`,
                context: tag,
                submitter: author,
                title: `Arrival ${n} ${tag}`,
                submitted: false,
                files: [{file: 'article.pdf'}],
            });
        const first = await draft(1);
        const second = await draft(2);

        // Whom the window offers: these five and nobody else, none ticked
        // (Fields, "Editorial Assignments").
        const page = await actorPage(asUser, manager);
        const tab = new CategoriesTab(page, tag);
        await tab.goto();
        let win = await tab.openEdit('Arts');
        const FLO_BOX = 'Assign Flo Funding as Funding coordinator';
        expect((await win.editorLabels()).sort()).toEqual(
            [
                'Assign Paula Physics as Series editor',
                'Assign Sam Section as Series editor',
                'Assign Una Science as Series editor',
                FLO_BOX,
                'Assign Cora Copy as Copyeditor',
            ].sort()
        );
        await expect(win.tickedEditorBoxes()).toHaveCount(0);

        // A user ticked (Rules 4, 6).
        await win.editorBox(FLO_BOX).check();
        await win.save();
        win = await tab.openEdit('Arts');
        await expect(win.editorBox(FLO_BOX)).toBeChecked();
        await expect(win.tickedEditorBoxes()).toHaveCount(1);
        await win.cancel();

        // The submission arrives (Rules 18, 18a).
        const authorPage = await actorPage(asUser, author);
        const picker = new CategoryPicker(authorPage);
        const submit = async (submissionId, lines) => {
            await openWizard(authorPage, tag, submissionId);
            await toForTheEditors(authorPage);
            await picker.expectBoxes(['Arts', 'Science', 'Science > Physics']);
            for (const line of lines) await picker.box(line).check();
            await wizard.seriesRadio(authorPage, 'Alpha series').check();
            await wizard.openReview(authorPage);
            await wizard.confirmSubmit(authorPage);
        };
        await submit(first.submissionId, ['Arts', 'Science > Physics']);
        const participants = new ParticipantsPanel(page, tag);
        await participants.goto(first.submissionId);
        await expect(participants.row('Paula Physics', 'Series editor')).toHaveCount(1);
        await expect(participants.row('Sam Section', 'Series editor')).toHaveCount(1);
        await expect(participants.row('Flo Funding', 'Funding coordinator')).toHaveCount(1);
        await expect(participants.row('Una Science')).toHaveCount(0);
        await expect(participants.row('Dan Disabled')).toHaveCount(0);

        // The emails: one each for Paula Physics and Sam Section, none for
        // the others, bounded by Paula's (Rule 18a; Side effects).
        const assigned = {contains: `Arrival 1 ${tag}`, subject: ASSIGNED_SUBJECT};
        for (const username of [paula, sam]) {
            await pkpMail.find({to: mailOf(username), ...assigned});
            expect(await pkpMail.count({to: mailOf(username), subject: ASSIGNED_SUBJECT}), username).toBe(1);
        }
        for (const username of [flo, una, dan]) {
            await pkpMail.expectNone({to: mailOf(username), subject: ASSIGNED_SUBJECT, afterControl: {to: mailOf(paula), ...assigned}});
        }

        // The editor's list (Rule 18a).
        const paulaDash = new EditorialDashboardPage(await actorPage(asUser, paula), tag);
        await paulaDash.goto('?currentViewId=assigned-to-me');
        await paulaDash.expectViewHeading('Assigned to me');
        await expect(paulaDash.row(`Arrival 1 ${tag}`)).toHaveCount(1);

        // Control: no category ticked, the section's editor alone (Rule 18).
        await submit(second.submissionId, []);
        await participants.goto(second.submissionId);
        await expect(participants.row('Sam Section', 'Series editor')).toHaveCount(1);
        await expect(participants.row('Paula Physics')).toHaveCount(0);
        await expect(participants.row('Flo Funding')).toHaveCount(0);
    });

    test('S11: Featured books and the series position on a press\'s category page', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
            categories: [{path: 'oceans', title: 'Oceans'}],
            series: [{path: 'alpha', title: 'Alpha series'}],
        });
        const inSeries = (seriesPosition) => ({published: true, series: 'alpha', seriesPosition});
        await seedBook(ompApi, tag, 1, 'Alder Atlas', ['oceans'], inSeries('2'));
        await seedBook(ompApi, tag, 2, 'Birch Book', ['oceans'], inSeries('1'));
        await seedBook(ompApi, tag, 3, 'Cedar Chart', ['oceans'], {...inSeries('3'), featured: [{in: 'category', path: 'oceans'}]});
        await seedBook(ompApi, tag, 4, 'Elm Essay', ['oceans'], {published: true, featured: [{in: 'catalog'}]});

        // By title: the book featured in the category first, the one featured
        // elsewhere in its place (Rule 10).
        const cat = new CategoryPage(visitor, tag);
        await cat.goto('oceans');
        await expect(cat.listHeading()).toHaveText('All Books');
        await expect(cat.itemTitles()).toHaveText(['Cedar Chart', 'Alder Atlas', 'Birch Book', 'Elm Essay']);

        // By series position (Rule 10; Settings bullet 3). Where the book with
        // no position stands is stated for PostgreSQL only; elsewhere the
        // three others are read in their order.
        const tab = new CategoriesTab(await actorPage(asUser, manager), tag);
        await tab.goto();
        for (const [order, titles] of [
            ['Series position (lowest first)', ['Cedar Chart', 'Birch Book', 'Alder Atlas', 'Elm Essay']],
            ['Series position (highest first)', ['Cedar Chart', 'Elm Essay', 'Alder Atlas', 'Birch Book']],
        ]) {
            const win = await tab.openEdit('Oceans');
            await win.orderSelect().selectOption({label: order});
            await win.save();
            await cat.reload();
            await expect(cat.itemTitles()).toHaveCount(4);
            if (onPostgres) {
                await expect(cat.itemTitles(), order).toHaveText(titles);
            } else {
                await expect(cat.itemTitles().filter({hasNotText: 'Elm Essay'}), order).toHaveText(titles.filter((t) => t !== 'Elm Essay'));
            }
        }

        // Control: the order stands in the window (Rule 6).
        const win = await tab.openEdit('Oceans');
        await expect(win.orderChosen()).toHaveText('Series position (highest first)');
        await win.cancel();
    });
});
