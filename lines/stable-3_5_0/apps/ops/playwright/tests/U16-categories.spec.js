// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U16-categories.spec.js
 *
 * Categories — OPS suite for stable-3_5_0: one test per canonical scenario
 * the preprint server runs, S1 to S6, S9 (common) and S7 ({OJS OPS}), in the
 * server's own words: the Preprint Server Manager, the Moderator
 * (`sectionEditor`), Settings › Server › "Categories", a preprint's
 * "Preprint entry" page, "Order of preprints", "Post" and "Unpost", the
 * wizard's "For Readers" step, the address `preprints/category/{path}`. S8
 * and S11 are the press's, S10 is {OJS OMP}. No scenario waits for
 * background jobs, so everything runs in the parallel `ops` project.
 * Spec: lines/stable-3_5_0/docs/specs/U16-categories.md
 *
 * Two `test.fixme`s stand beside S1 and S9 for the app's own faults, each
 * asserting what the spec says should happen (docs/tracking/ci-triage.md,
 * the row 'Not traced: the older "Categories" tab and window…'): the order
 * lost at "Add Category" (Rule 2b), and the picture lost after a refused
 * path (Fields, the category window; the editors lost with it are read by
 * the OJS and OMP suites, since a preprint server's window has none to
 * tick). Their ordinary tests assert an order only of seeded categories or
 * after "Done", and choose no picture before a refusal by the server.
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * the spec's Coverage section is the record of everything else left out):
 * A3, A6, A7, A8, A9, A10, A14, A17, A21, A22, A23, A24, A29, A30, A31, A32,
 * A33, A34, A35, OMP3, OMP4, OPS1.
 *
 * Whether the "Preprint entry" page names a sub-category's parent is left
 * unjudged by S1, S3 and S4: its boxes are read by the category's own name
 * (`EntryPicker`).
 *
 * Seeding: scenario endpoints only, as footnote s says. Every scenario runs
 * on its own scratch server with throwaway accounts (the username twice as
 * password), its section with an abstract word limit, since "Title &
 * Abstract" does not open without one on this version; `categories[]` seeds
 * the tree in the list's order. S6's second version is made on screen before
 * the scenario starts (no key makes one), S7's plugin and sidebar box are
 * ticked on screen. The visitor is a browser context with an empty storage
 * state (patterns.md, parallel lesson 8); every signed-in actor gets their
 * own `asUser` context. Every absence is read settled and paired with a
 * positive control taken the same way (M4, M6); S2's mailbox silence is
 * bounded by a mail the test causes afterwards.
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
} = require('../../../../shared/playwright/pages/CategoriesPages.js');
const {ArticleLandingPage} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {SettingsForm} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {PluginsTab} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {onPostgres} = require('../../../../shared/playwright/support/database.js');
const {legacyLoadsSettled} = require('../../../../shared/playwright/support/legacy.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {PublicationScreen, createNewVersion, postPreprint, unpostPreprint} = require('../pages/PublicationPages.js');
const wizard = require('../pages/SubmissionWizardPages.js');

const PICTURE = path.join(__dirname, '..', 'fixtures', 'files', 'profile-image-400.png');
/** Any file with the ending will do (footnote s): a one-pixel picture. */
const GIF = {
    name: 'picture.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
};
const REQUIRED = 'This field is required.';
const PATH_TAKEN = 'The category path already exists. Please enter a unique path.';
const NOTHING_YET = 'Nothing has been published in this category yet.';
const AS = 'Applied Science';
const ENG = 'Applied Science > Engineering';
const ENTRY_PAGE = 'Preprint entry';
/** The address word of a preprint server's category pages. */
const WORD = {word: 'preprints'};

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
    return `u16${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * A scratch preprint server with a throwaway Preprint Server Manager
 * (`${tag}mg`) and Author (`${tag}au`), plus `extra` accounts and context
 * keys.
 */
async function seedServer(opsApi, tag, {extra = [], ...keys} = {}) {
    await opsApi.createContext({
        tag,
        sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}],
        users: [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Author', ['author']), ...extra],
        ...keys,
    });
    return {manager: `${tag}mg`, author: `${tag}au`};
}

/** A preprint by the server's Author, placed in `categories` and posted unless `keys` says otherwise. */
async function seedPreprint(opsApi, tag, n, title, categories, keys = {published: true}) {
    return opsApi.createSubmission({tag: `${tag}a${n}`, context: tag, submitter: `${tag}au`, title, categories, ...keys});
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

/** The category links a preprint's page names under "Categories". */
function categoryLinks(landing) {
    return landing.sideItem('Categories').getByRole('link');
}

/**
 * The tick boxes of the "Preprint entry" page, by the category's own name:
 * whether the page names a sub-category's parent before it is left unjudged
 * (S3), so "Applied Science > Engineering" and "Engineering" read alike.
 */
class EntryPicker extends CategoryPicker {
    box(name) {
        return this.field().getByRole('checkbox', {name: new RegExp(`(^|> )${name}$`)});
    }

    async read() {
        return (await super.read()).map(({line, checked}) => ({line: line.split(' > ').pop(), checked}));
    }
}

/** The workflow panel of a preprint, its version readouts and its "Preprint" pages. */
function workflowOn(page, contextPath, appContext) {
    return new WorkflowPage(page, contextPath, {appContext, labels: {publicationGroup: 'Preprint'}});
}

/** Open a preprint's workflow on its "Preprint entry" page, once the page's form is drawn. */
async function openEntry(workflow, submissionId) {
    await workflow.gotoEditorial(submissionId);
    await workflow.selectPage(ENTRY_PAGE);
    await expect(new PublicationScreen(workflow.page).input('issueEntry', 'datePublished')).toBeVisible({timeout: 30_000});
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

/** Press "Continue" from the step a freshly opened wizard stands on until "For Readers" shows. */
async function toForReaders(page) {
    await wizard.expectStep(page, wizard.STEPS.details);
    await wizard.continueTo(page, wizard.STEPS.files);
    await wizard.continueTo(page, wizard.STEPS.contributors);
    await wizard.continueTo(page, wizard.STEPS.readers);
    await expect(page.getByRole('radio', {name: 'This preprint has not been published elsewhere.'})).toBeVisible({timeout: 30_000});
}

/** An item of the "For Readers" part of "Review", by its label. */
function readersReviewItem(page, label) {
    return wizard
        .reviewPanel(page, 'For Readers')
        .locator('.submissionWizard__reviewPanel__item')
        .filter({has: page.getByText(label, {exact: true})});
}

/** Settings › Workflow › Submission › "Metadata": the form and its two "Categories" choices. */
async function openCategoriesSetting(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/management/settings/workflow`);
    await page.locator('#metadata-button').click();
    const settings = new SettingsForm(page, 'input[name="submitWithCategories"]');
    await settings.ready();
    return {
        form: settings.form,
        no: settings.form.getByRole('radio', {name: 'No, do not show authors this field.', exact: true}),
        yes: settings.form.getByRole('radio', {name: 'Yes, add a categories field to the submission wizard.', exact: true}),
        save: () => settings.save(),
    };
}

test.describe('Categories', () => {
    test('S1: Build the category tree', async ({asUser, opsApi, visitor, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager, author} = await seedServer(opsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
        });
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Placement ${tag}`,
        });
        const page = await actorPage(asUser, manager);
        const tab = new CategoriesTab(page, tag);
        const workflow = workflowOn(page, tag, appContext);
        const picker = new EntryPicker(page);
        const cat = new CategoryPage(visitor, tag, WORD);

        // A server with no category: "Add Category" at the top right, no
        // "Order", "No Items"; the preprint's "Preprint entry" page has no
        // "Categories" field, its "Date Posted" box being the read's control.
        await tab.goto();
        await expect(tab.heading()).toBeVisible();
        await expect(tab.emptyLine()).toBeVisible();
        await expect(tab.emptyLine()).toHaveText('No Items');
        await expect(tab.rows()).toHaveCount(0);
        await expectTopRight(tab.addLink(), tab.grid(), tab.emptyLine(), '"Add Category" at the list\'s top right');
        await expect(tab.orderLink()).toBeHidden();
        await openEntry(workflow, submissionId);
        await expect(picker.field()).toHaveCount(0);

        // The window's fields (Fields); what stands under the sentence of
        // "Editorial Assignments" is OPS1's.
        await tab.goto();
        let win = await tab.openAdd();
        await expect(win.heading()).toBeVisible();
        await expect(win.cancelLink()).toBeVisible();
        await expect(win.okButton()).toBeVisible();
        await expect(win.parentChosen()).toHaveText('None');
        await expect(win.pathLine()).toHaveText(new RegExp(`^\\s*The category's URL will be:\\s+\\S+/index\\.php/${tag}/(en/)?preprints/category/path\\s*$`));
        await expect(win.form()).toContainText('Order of preprints');
        await expect(win.orderChosen()).toHaveText('Title (A-Z)');
        await expect(win.form()).toContainText('Editorial Assignments');
        await expect(win.form()).toContainText(
            'Select the editorial users who should be assigned automatically to all new submissions to this category.'
        );

        // "OK" with nothing typed: refused in the browser, nothing sent
        // (Fields, the category window; Rule 4).
        expect(await win.saveRefusedInPlace(win.fieldError('path')), 'nothing sent').toBe(0);
        await expect(win.fieldError('name[en]')).toHaveText(REQUIRED);
        await expect(win.fieldError('path')).toHaveText(REQUIRED);
        await expect(win.heading()).toBeVisible();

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
        await expect(cat.count()).toHaveText('0 Items');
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

        // Control: the "Preprint entry" page, reloaded, holds "Categories" with
        // one tick box per category, none ticked (Rule 16).
        await openEntry(workflow, submissionId);
        await page.reload();
        await expect(picker.boxes()).toHaveCount(5, {timeout: 30_000});
        const boxes = await picker.read();
        expect(boxes.map((b) => b.line).sort()).toEqual(['Arts', 'Chemistry', 'Crafts', 'Physics', 'Science']);
        expect(boxes.filter((b) => b.checked)).toEqual([]);
    });

    // The app's fault, stated in Fields, "The category window": an "OK"
    // refused for the path comes back with the chosen picture gone, so the
    // next "OK" saves the category without it (a preprint server's window has
    // no "Editorial Assignments" box to lose: OPS1). Enabled when the picture
    // survives the refusal.
    test.fixme('S1: the picture chosen in the window survives a refused path (Fields, the category window: the chosen picture is gone from the window; ci-triage "Not traced: the older "Categories" tab and window")', async ({asUser, opsApi}, testInfo) => {
        const tag = makeTag('s1f', testInfo);
        const {manager} = await seedServer(opsApi, tag, {categories: [{path: 'science', title: 'Science'}]});
        const tab = new CategoriesTab(await actorPage(asUser, manager), tag);
        await tab.goto();
        let win = await tab.openAdd();
        await win.nameBox().fill('Arts');
        await win.pathBox().fill('science');
        await win.uploadCover(PICTURE);
        await expect(win.uploadedFileName()).toHaveText('profile-image-400.png');
        await win.saveRefused();
        await expect(win.fieldError('path')).toHaveText(PATH_TAKEN);
        await expect(win.uploadedFileName()).toHaveText('profile-image-400.png');
        await win.pathBox().fill('arts');
        await win.save();
        win = await tab.openEdit('Arts');
        await expect(win.preview()).toBeVisible();
    });

    test('S2: Remove a category, its sub-categories first', async ({asUser, opsApi, pkpMail, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager, author} = await seedServer(opsApi, tag, {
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
        const empires = await seedPreprint(opsApi, tag, 1, 'Empires', ['history']);
        const posters = await seedPreprint(opsApi, tag, 2, 'Wall Posters', ['cold-war', 'arts']);

        // Before the removals, as the visitor reads them: the controls of
        // the later absences.
        const landing = new ArticleLandingPage(visitor, tag, {op: 'preprint'});
        await landing.goto(empires.submissionId);
        await expect(categoryLinks(landing)).toHaveText(['History']);
        await landing.goto(posters.submissionId);
        await expect(categoryLinks(landing)).toHaveCount(2);
        await expect(categoryLinks(landing).filter({hasText: 'Cold War'})).toHaveCount(1);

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
        await expect(landing.sideItem('Categories')).toHaveCount(0);
        await expect(landing.sideColumn().getByRole('link', {name: 'History', exact: true})).toHaveCount(0);
        await landing.goto(posters.submissionId);
        await expect(landing.title()).toHaveText('Wall Posters');
        await expect(categoryLinks(landing)).toHaveText(['Arts']);
        const cat = new CategoryPage(visitor, tag, WORD);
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

    test('S3: Place a preprint in categories', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const editor = `${tag}se`;
        const reader = `${tag}sr`;
        const {manager, author} = await seedServer(opsApi, tag, {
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
        const title = `Vision Paper ${tag}`;
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title,
            participants: [
                {username: editor, role: 'sectionEditor'},
                {username: reader, role: 'sectionEditor', canChangeMetadata: false},
            ],
        });
        const LINES = ['Arts', AS, 'Computer Science', 'Engineering'];

        // Control: the "Arts" filter, applied before "The field", does not
        // list the preprint (Rule 17).
        const managerPage = await actorPage(asUser, manager);
        let dash = await filterByCategory(managerPage, tag, 'Arts');
        await expect(dash.noItemsRow().or(dash.emptyState()).first()).toBeVisible();
        await expect(dash.row(title)).toHaveCount(0);

        // The field, then two boxes ticked, their parent not (Rules 2, 16).
        const page = await actorPage(asUser, editor);
        const asked = browserQuestions(page);
        const workflow = workflowOn(page, tag, appContext);
        const screen = new PublicationScreen(page);
        const picker = new EntryPicker(page);
        await openEntry(workflow, submissionId);
        await picker.expectBoxes(LINES);
        await picker.box('Engineering').check();
        await picker.box('Arts').check();
        await picker.expectBoxes(LINES, ['Arts', 'Engineering']);

        // Leaving without saving: nothing asks, nothing is kept (Rule 16b).
        await workflow.selectPage('Title & Abstract');
        await workflow.selectPage(ENTRY_PAGE);
        await picker.expectBoxes(LINES);
        expect(asked, 'nothing asks').toEqual([]);

        // Saved, and read after a reload (Rule 16b).
        await picker.box('Engineering').check();
        await picker.box('Arts').check();
        await screen.save();
        await page.reload();
        await picker.expectBoxes(LINES, ['Arts', 'Engineering']);

        // A saved category unticked, not saved: it is back (Rule 16b).
        await picker.box('Arts').uncheck();
        await picker.expectBoxes(LINES, ['Engineering']);
        await workflow.selectPage('Title & Abstract');
        await workflow.selectPage(ENTRY_PAGE);
        await picker.expectBoxes(LINES, ['Arts', 'Engineering']);
        expect(asked, 'nothing asks').toEqual([]);

        // An editor who may not change the version: "Save" stays grayed out
        // whatever they tick (Rule 16b).
        const otherPage = await actorPage(asUser, reader);
        const otherWorkflow = workflowOn(otherPage, tag, appContext);
        const otherScreen = new PublicationScreen(otherPage);
        const otherPicker = new EntryPicker(otherPage);
        await openEntry(otherWorkflow, submissionId);
        await otherPicker.expectBoxes(LINES, ['Arts', 'Engineering']);
        await expect(otherScreen.saveButton()).toBeDisabled();
        await otherPicker.box(AS).check();
        await otherPicker.expectBoxes(LINES, ['Arts', AS, 'Engineering']);
        await expect(otherScreen.saveButton()).toBeDisabled();
        await otherPage.reload();
        await otherPicker.expectBoxes(LINES, ['Arts', 'Engineering']);

        // The filter (Preprint Server Manager): by the category itself, never
        // by its parent (Rule 17).
        dash = await filterByCategory(managerPage, tag, 'Arts');
        await expect(dash.row(title)).toHaveCount(1);
        dash = await filterByCategory(managerPage, tag, ENG);
        await expect(dash.row(title)).toHaveCount(1);
        dash = await filterByCategory(managerPage, tag, AS);
        await expect(dash.noItemsRow().or(dash.emptyState()).first()).toBeVisible();
        await expect(dash.row(title)).toHaveCount(0);
    });

    test('S4: The author picks categories while submitting', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const single = (title) => ({path: title.toLowerCase(), title});
        const {manager, author} = await seedServer(opsApi, tag, {
            categories: [
                single('Arts'),
                {path: 'applied-science', title: AS, children: [single('Engineering')]},
                ...['Botany', 'Chemistry', 'Economics', 'History', 'Law', 'Music', 'Philosophy'].map(single),
            ],
        });
        const draft = (n) =>
            opsApi.createSubmission({
                tag: `${tag}d${n}`,
                context: tag,
                submitter: author,
                title: `Draft ${n} ${tag}`,
                submitted: false,
                galleys: [{label: 'PDF', file: 'preprint.pdf'}],
            });
        const first = await draft(1);
        const second = await draft(2);
        const LINES = ['Arts', AS, ENG, 'Botany', 'Chemistry', 'Economics', 'History', 'Law', 'Music', 'Philosophy'];

        // Control: before the first "Save" on Settings the Author's step has
        // no "Categories" field; "Relation status" is the read's control
        // (Settings bullet 1).
        const authorPage = await actorPage(asUser, author);
        const picker = new CategoryPicker(authorPage);
        await authorPage.goto(wizard.wizardUrl(tag, first.submissionId));
        await toForReaders(authorPage);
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
        await toForReaders(authorPage);
        await expect(picker.description()).toHaveText('Select only the categories that are appropriate for your submission.');
        await picker.expectBoxes(LINES);

        // A category picked, shown on "Review" (Rule 16).
        await picker.box('Arts').check();
        await wizard.setRelationStatus(authorPage);
        await wizard.openReview(authorPage);
        await expect(readersReviewItem(authorPage, 'Categories')).toHaveText(/^\s*Categories\s*Arts\s*$/);

        // The editor's side (Rule 16).
        await wizard.confirmSubmit(authorPage);
        const workflow = workflowOn(page, tag, appContext);
        const placed = new EntryPicker(page);
        await openEntry(workflow, first.submissionId);
        await placed.expectBoxes(LINES.map((line) => line.split(' > ').pop()), ['Arts']);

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
        await authorPage.goto(wizard.wizardUrl(tag, second.submissionId));
        await toForReaders(authorPage);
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
        await wizard.setRelationStatus(authorPage);
        await wizard.openReview(authorPage);
        await expect(readersReviewItem(authorPage, 'Categories')).toHaveText(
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
        await toForReaders(authorPage);
        await expect(picker.field()).toHaveCount(0);
        await wizard.openReview(authorPage);
        await expect(readersReviewItem(authorPage, 'Comments for the Moderator')).toBeVisible();
        await expect(readersReviewItem(authorPage, 'Categories')).toHaveCount(0);
        await wizard.confirmSubmit(authorPage);
        await openEntry(workflow, second.submissionId);
        await expect(placed.boxes()).toHaveCount(11);
        expect((await placed.read()).filter((b) => b.checked).map((b) => b.line)).toEqual(['Engineering']);
    });

    test('S5: A visitor browses by category', async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {manager} = await seedServer(opsApi, tag, {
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
        await seedPreprint(opsApi, tag, 1, 'Sun Study', ['science'], out());
        await seedPreprint(opsApi, tag, 2, 'Moon Study', ['science'], out());
        await seedPreprint(opsApi, tag, 3, 'Alpha Result', ['physics'], out('2024-03-02'));
        await seedPreprint(opsApi, tag, 4, 'Beta Result', ['physics'], out('2024-03-03'));
        await seedPreprint(opsApi, tag, 5, 'Gamma Result', ['physics'], out('2024-03-01'));
        await seedPreprint(opsApi, tag, 6, 'Draft Theory', ['physics'], {});
        const cat = new CategoryPage(visitor, tag, WORD);

        // A parent's page (Rules 2, 8, 9, 10, 11).
        await cat.goto('science');
        expect(await cat.crumbs()).toEqual(['Home', 'Science']);
        await expect(cat.crumbLinks()).toHaveText(['Home']);
        await expect(cat.crumbLink('Home')).toHaveAttribute('href', new RegExp(`/index\\.php/${tag}(/en)?(/index)?$`));
        await expect(cat.heading()).toHaveText('Science');
        await expect(cat.subcategoryLinks()).toHaveText(['Astronomy', 'Physics']);
        await expect(cat.itemTitles()).toHaveText(['Moon Study', 'Sun Study']);
        await expect(cat.paging()).toHaveCount(0);

        // A sub-category's page, over two pages; the three listed
        // preprints are the control that "Draft Theory" is not (Rules 8, 9,
        // 10, 11).
        await cat.subcategoryLinks().filter({hasText: 'Physics'}).click();
        await expect(cat.heading()).toHaveText('Physics');
        expect(await cat.crumbs()).toEqual(['Home', 'Science', 'Physics']);
        await expect(cat.crumbLinks()).toHaveText(['Home', 'Science']);
        await expect(cat.count()).toHaveText('3 Items');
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

        // The heading over the list, drawn in a phone's width alone (Fields,
        // the category's page).
        await expect(cat.listHeading()).toHaveText('All Items');
        const {height} = visitor.viewportSize();
        await visitor.setViewportSize({width: 390, height});
        await expect.poll(() => cat.listHeadingDrawn(), {message: '"All Items" at 390 pixels'}).toBe(true);
        await visitor.setViewportSize({width: 1280, height});
        await expect.poll(() => cat.listHeadingDrawn(), {message: '"All Items" at 1280 pixels'}).toBe(false);

        // Back up the breadcrumb (Rule 11), then an unknown address (Rule 13).
        await cat.crumbLink('Science').click();
        await expect(cat.heading()).toHaveText('Science');
        await expect(visitor).toHaveURL(/\/category\/science$/);
        await expect(cat.itemTitles()).toHaveText(['Moon Study', 'Sun Study']);
        await cat.expectBareNotFound('nowhere');

        // Another order (Preprint Server Manager), each read by the visitor (Rule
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
            await expect(cat.count()).toHaveText('3 Items');
        }
    });

    test('S6: A preprint joins and leaves a category\'s page', async ({asUser, opsApi, visitor, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {manager} = await seedServer(opsApi, tag, {
            categories: [
                {path: 'science', title: 'Science'},
                {path: 'oceans', title: 'Oceans'},
                {path: 'rivers', title: 'Rivers'},
            ],
        });
        const out = {published: true};
        await seedPreprint(opsApi, tag, 1, 'Sun Study', ['science'], out);
        const moon = await seedPreprint(opsApi, tag, 2, 'Moon Study', ['science'], out);
        const late = await seedPreprint(opsApi, tag, 3, 'Late Study', ['science'], {});
        const star = await seedPreprint(opsApi, tag, 4, 'Star Study', ['oceans'], out);
        const LINES = ['Science', 'Oceans', 'Rivers'];

        const page = await actorPage(asUser, manager);
        const workflow = workflowOn(page, tag, appContext);
        const screen = new PublicationScreen(page);
        const picker = new EntryPicker(page);
        const cat = new CategoryPage(visitor, tag, WORD);
        const landing = new ArticleLandingPage(visitor, tag, {op: 'preprint'});
        const published = {view: 'published', heading: 'Published'};

        // The given: "Star Study"'s second version, made on screen and moved
        // from "Oceans" to "Rivers" (footnote s: no key makes one).
        await workflow.gotoEditorial(star.submissionId);
        await workflow.selectPage('Title & Abstract');
        await createNewVersion(page);
        await workflow.expectVersion(2);
        await workflow.selectPage(ENTRY_PAGE);
        await workflow.expectVersion(2);
        await picker.expectBoxes(LINES, ['Oceans']);
        await picker.box('Oceans').uncheck();
        await picker.box('Rivers').check();
        await screen.save();
        await page.reload();
        await picker.expectBoxes(LINES, ['Rivers']);

        // Posted: "Late Study" joins at once (Rules 8a, 17; Side effects).
        await cat.goto('science');
        await expect(cat.count()).toHaveText('2 Items');
        await expect(cat.itemTitles()).toHaveText(['Moon Study', 'Sun Study']);
        await workflow.gotoEditorial(late.submissionId);
        await workflow.selectPage('Title & Abstract');
        await postPreprint(page);
        await workflow.expectPublicationStatus('Posted');
        await cat.reload();
        await expect(cat.count()).toHaveText('3 Items');
        await expect(cat.itemTitles()).toHaveText(['Late Study', 'Moon Study', 'Sun Study']);
        await landing.goto(late.submissionId);
        await expect(categoryLinks(landing)).toHaveText(['Science']);

        // Unposted: "Moon Study" leaves at once (Rule 8a).
        await workflow.gotoEditorial(moon.submissionId);
        await workflow.selectPage('Title & Abstract');
        await unpostPreprint(page);
        await cat.goto('science');
        await expect(cat.count()).toHaveText('2 Items');
        await expect(cat.itemTitles()).toHaveText(['Late Study', 'Sun Study']);

        // Moved while posted: at once too (Rule 8a).
        await openEntry(workflow, late.submissionId);
        await picker.expectBoxes(LINES, ['Science']);
        await picker.box('Science').uncheck();
        await picker.box('Oceans').check();
        await screen.save();
        await cat.reload();
        await expect(cat.itemTitles()).toHaveText(['Sun Study']);
        await cat.goto('oceans');
        await expect(cat.itemTitles()).toHaveText(['Late Study', 'Star Study']);

        // What readers see of "Star Study": listed on `on`, not on `off`.
        const oceans = {path: 'oceans', with: ['Late Study', 'Star Study'], without: ['Late Study']};
        const rivers = {path: 'rivers', with: ['Star Study'], without: []};
        const expectStarOn = async (on, off) => {
            await cat.goto(on.path);
            await expect(cat.itemTitles()).toHaveText(on.with);
            await cat.goto(off.path);
            await expect(cat.count()).toHaveText(`${off.without.length} Items`);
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
        // holds no posted preprint, so its list is empty.
        await expectStarOn(oceans, rivers);
        await landing.goto(star.submissionId);
        await expect(categoryLinks(landing)).toHaveText(['Oceans']);
        const empty = await expectFilters('Oceans', 'Rivers');
        await expect(empty.noItemsRow().or(empty.emptyState()).first()).toBeVisible();

        // The new version posted (Rules 8c, 17a). "Oceans" still finds
        // "Late Study", the control that its list has drawn.
        const chooseStar = async (version) => {
            await workflow.gotoEditorial(star.submissionId);
            await workflow.selectPage('Title & Abstract');
            await workflow.chooseVersion(version);
            await workflow.expectVersion(version);
        };
        const postSecond = async () => {
            await chooseStar(2);
            await postPreprint(page);
            await workflow.expectPublicationStatus('Posted');
        };
        await postSecond();
        await expectStarOn(rivers, oceans);
        await landing.goto(star.submissionId);
        await expect(categoryLinks(landing)).toHaveText(['Rivers']);
        const others = await expectFilters('Rivers', 'Oceans');
        await expect(others.row('Late Study')).toHaveCount(1);

        // The current version unposted, the first staying (Rule 8c).
        await chooseStar(2);
        await unpostPreprint(page);
        await expectStarOn(oceans, rivers);

        // The earlier version unposted, the second posted again (Rule 8c).
        await postSecond();
        await chooseStar(1);
        await workflow.expectPublicationStatus('Posted');
        await unpostPreprint(page);
        await expectStarOn(rivers, oceans);

        // Control: "Sun Study" stayed listed throughout (Rule 8).
        await cat.goto('science');
        await expect(cat.itemTitles()).toHaveText(['Sun Study']);
    });

    test('S7: The "Browse" block on a preprint server', async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const {manager} = await seedServer(opsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            categories: [
                {path: 'arts', title: {en: 'Arts', fr_CA: 'Beaux-arts'}},
                {path: 'zoology', title: {en: 'Zoology', fr_CA: 'Animaux'}},
                {
                    path: 'science',
                    title: {en: 'Science', fr_CA: 'Sciences'},
                    children: [{path: 'physics', title: {en: 'Physics', fr_CA: 'Physique'}}],
                },
                {path: 'topology', title: {en: 'Topology'}},
                {path: 'mathematics', title: {en: 'Mathematics'}},
            ],
        });
        const cat = new CategoryPage(visitor, tag, WORD);
        const block = new BrowseBlock(visitor);
        /** The block's six links, "Physics" alone indented. */
        const drawn = (names) => names.map((name, i) => ({name, indented: i === 3}));

        // Control: before the "Save" the visitor's "Arts" page has no
        // "Browse" block (Settings bullet 7); the page's heading is the read.
        await cat.goto('arts', {locale: 'en'});
        await expect(cat.heading()).toHaveText('Arts');
        await expect(block.root()).toHaveCount(0);

        // "Sidebar" before the plugin: no box "Browse Block"; "Language
        // Toggle Block" in the same list is the read's control, and "Placed"
        // below the positive one (Settings bullet 7).
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag, {thumbnailField: 'serverThumbnail'});
        await settings.goto();
        let setup = await settings.open('appearance-setup');
        await expect(setup.sidebar.box('Language Toggle Block')).toBeVisible();
        await expect(setup.sidebar.row('Browse Block')).toHaveCount(0);

        // The plugin: "Browse Block" unticked, then ticked (Settings bullet 7).
        const plugins = new PluginsTab(page, tag);
        await plugins.goto();
        await expect(plugins.enabledBox('browseblockplugin')).not.toBeChecked();
        expect(await plugins.enable('browseblockplugin')).toBe(200);
        await expect(plugins.enabledBox('browseblockplugin')).toBeChecked();

        // Placed: "Sidebar" holds "Browse Block", unticked; ticked and saved.
        await settings.goto();
        setup = await settings.open('appearance-setup');
        await expect(setup.sidebar.box('Browse Block')).toBeVisible();
        await expect(setup.sidebar.box('Browse Block')).not.toBeChecked();
        await setup.sidebar.box('Browse Block').check();
        await setup.save();

        // The block: "Browse", the line "Categories", the six links in the
        // manager's order, "Physics" indented; "Arts" marked, grayed with a
        // grey bar (Rules 2, 14).
        await cat.goto('arts', {locale: 'en'});
        await expect(block.root().getByRole('heading', {name: 'Browse', exact: true})).toBeVisible();
        await expect(block.categories()).toHaveCount(1);
        await expect(block.links()).toHaveCount(6);
        expect(await block.entries()).toEqual(drawn(['Arts', 'Zoology', 'Science', 'Physics', 'Topology', 'Mathematics']));
        expect(await block.markedNames()).toEqual(['Arts']);
        const marked = await block.look('Arts');
        const plain = await block.look('Science');
        expect(marked.color).not.toBe(plain.color);
        expect(parseFloat(marked.barWidth)).toBeGreaterThan(0);
        expect(marked.barStyle).toBe('solid');
        const [r, g, b] = (marked.barColor.match(/\d+/g) || []).map(Number);
        expect(r === g && g === b, `the bar is grey (${marked.barColor})`).toBe(true);
        expect(plain.barStyle).toBe('none');

        // Another category's link: "Physics" opens its page, marked alone
        // (Rule 14).
        await block.link('Physics').click();
        await expect(cat.heading()).toHaveText('Physics');
        await expect(visitor).toHaveURL(/\/category\/physics$/);
        expect(await block.markedNames()).toEqual(['Physics']);

        // In French: the same places, "Topology" and "Mathematics" by their
        // English names (Rule 2).
        await cat.goto('arts', {locale: 'fr_CA'});
        await expect(block.links()).toHaveCount(6);
        expect(await block.entries('Catégories')).toEqual(
            drawn(['Beaux-arts', 'Animaux', 'Sciences', 'Physique', 'Topology', 'Mathematics'])
        );
    });

    test('S9: Order the categories, and give one another parent', async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const {manager} = await seedServer(opsApi, tag, {
            plugins: {browseblockplugin: {enabled: true}},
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
        await seedPreprint(opsApi, tag, 1, 'Sun Study', ['physics']);
        const cat = new CategoryPage(visitor, tag, WORD);
        const block = new BrowseBlock(visitor);

        // Control: before "Done" the visitor's block reads the seeded order
        // (Rule 2).
        await cat.goto('science');
        await expect(block.links()).toHaveText(['Arts', 'Science', 'Physics', 'Chemistry', 'History']);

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
        await expect(block.links()).toHaveText(['History', 'Arts', 'Science', 'Chemistry', 'Physics']);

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
    // server's categories afresh without regard to their order, so the order
    // set with "Order" is lost. Enabled when it lasts.
    test.fixme('S9: the order set with "Order" lasts through "Add Category" (Rule 2b: the earlier categories change places; ci-triage "Not traced: the older "Categories" tab and window")', async ({asUser, opsApi}, testInfo) => {
        const tag = makeTag('s9f', testInfo);
        const {manager} = await seedServer(opsApi, tag, {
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
});
