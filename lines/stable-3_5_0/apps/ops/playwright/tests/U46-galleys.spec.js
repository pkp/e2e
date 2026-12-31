// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U46-galleys.spec.js
 *
 * Galleys — the OPS suite of stable-3_5_0, one test per canonical scenario
 * the spec runs on a preprint server (S1–S3 and S9 common; S6–S8 {OPS}; S4
 * is the journal's, in the OJS tree, and S5 the press's, in the OMP tree),
 * in the preprint server's own words: the Preprint Server Manager, a
 * preprint, the "Preprint" group whose pages are headed "Preprint: …", the
 * component "Preprint Text", the fixtures "preprint.pdf" and
 * "preprint.html", the Moderator, "Post" and "Unpost", a posted preprint and
 * its page `preprint/view/{id}`. S3's bullet on the HTML galley's text is
 * the journal's {OJS}.
 * Spec: lines/stable-3_5_0/docs/specs/U46-galleys.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract; the spec's Coverage section is the
 * record of everything else left out): A1, A5, A6, A7, A8, A10, A11, A12,
 * A13, OJS4, OJS5, OPS2, OPS3. Those the scenarios pass are read neither
 * way: the "Edit" window's title only finds it (A1), the arrows are pressed
 * by position (A5), no list order is asserted before one is saved (A7), the
 * red notices of a refused "URL Path" are not read (A8), S7's Moderator
 * without "Permissions" only opens "Edit" (OPS2), and S6's Author presses
 * "Change File" on their own galley and on one without a file (OPS3).
 *
 * Seeding: scenario endpoints only. Every test runs on a scratch preprint
 * server with throwaway accounts (the username twice as password) and a
 * `sections[]` entry, as footnote s says: without one "Title & Abstract"
 * answers 500. `context.supportedSubmissionLocales` (S2, S3),
 * `roles.author.permitMetadataEdit: false` (S8, whose section also waives
 * the abstract the start form leaves empty), the submission's `galleys[]`,
 * `published` and `participants[]` with `canChangeMetadata` (S7, S9). S6
 * posts and unposts its first preprint on screen, since a seeded posting
 * leaves the Author's "Permissions" box ticked. S3 types the URL Path and
 * uses "Create New Version"; no key does either.
 *
 * Every absence is read settled and paired with a positive control taken
 * the same way (M4, M6); S2's mailbox silence is bounded by a discussion
 * the manager opens with a spare account of its own server (A8). Browser
 * dialogs are recorded and answered on every page. Everything runs in the
 * parallel `ops` project.
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    GALLEYS_TEXT: TEXT,
    GalleyManager,
    galleyUploadWizard,
    readerGalleyLinks,
    followRemoteGalley,
} = require('../../../../shared/playwright/pages/GalleysPages.js');
const {
    createNewVersion,
    expectPrecedes,
    postPreprint,
    setEditAssignmentPermission,
    unpostPreprint,
} = require('../pages/PublicationPages.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {ProductionStagePage} = require('../pages/ProductionStagePages.js');
const {startUrl, beginSubmission, completeAndSubmitDraft} = require('../pages/SubmissionWizardPages.js');

const COMPONENT = 'Preprint Text';
const ENGLISH = 'English';
const FRENCH = 'French (Canada)';
const REMOTE_URL = 'https://example.org/paper';
const FILES = path.join(__dirname, '..', 'fixtures', 'files');
const PREPRINT_PDF = path.join(FILES, 'preprint.pdf');
const REPLACEMENT_PDF = path.join(FILES, 'replacement.pdf');
/** The row menu of whoever manages the galleys, a remote galley's, and the read-only one. */
const MENU_FULL = ['Edit', 'Change File', 'Delete'];
const MENU_REMOTE = ['Edit', 'Delete'];
const MENU_VIEW = ['View'];
/** The My Submissions view that lists posted preprints. */
const POSTED_VIEW = 'Published';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u46${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/** The Author `seedServer()` makes, as "Participants" names them. */
const AUTHOR_NAME = 'Ada Author';

/**
 * Seed a scratch preprint server at the path `tag` with a throwaway Preprint
 * Server Manager and Author, and `extra` accounts; returns the usernames.
 */
async function seedServer(opsApi, tag, {extra = [], ...keys} = {}) {
    const users = [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Author', ['author']), ...extra];
    await opsApi.createContext({
        tag,
        users,
        sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}],
        ...keys,
    });
    return {manager: `${tag}mg`, author: `${tag}au`};
}

/**
 * A page as `username`: the workflow frame of `contextPath` (the "Preprint"
 * group), the Galleys page object, My Submissions, and a recorder of every
 * browser dialog (answered "OK" unless the test queues "Cancel").
 */
async function pageAs(asUser, appContext, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    const frame = new WorkflowPage(page, contextPath, {appContext, labels: {publicationGroup: 'Preprint'}});
    return {
        page,
        frame,
        galleys: new GalleyManager(page, frame),
        mySubmissions: new MySubmissionsPage(page, contextPath),
        dialogs: recordBrowserDialogs(page),
    };
}

/**
 * A preprint opened with its row's "View" on My Submissions, then "Preprint"
 * › "Galleys". `word` is the title's word only this preprint has.
 */
async function openFromMySubmissions({mySubmissions, frame, galleys}, word, submissionId, {view = null} = {}) {
    await mySubmissions.goto();
    if (view) {
        await mySubmissions.openView(view);
    }
    await frame.openFromRow(await mySubmissions.findRowByTag(word), submissionId);
    await galleys.openPage();
}

/** The whole set: "Order" above the list, "Add galley" below it, and the full menu on `label`. */
async function expectManages(galleys, label) {
    await expect(galleys.row(label)).toHaveCount(1, {timeout: 30_000});
    await expectPrecedes(galleys.orderButton(), galleys.table());
    await expectPrecedes(galleys.table(), galleys.addButton());
    expect(await galleys.menuOffers(label)).toEqual(MENU_FULL);
}

/** The read-only list: `label` listed, no "Order", no "Add galley", and "View" alone in its menu. */
async function expectViewOnly(galleys, label) {
    await expect(galleys.row(label)).toHaveCount(1, {timeout: 30_000});
    expect(await galleys.menuOffers(label)).toEqual(MENU_VIEW);
    await expect(galleys.orderButton()).toHaveCount(0);
    await expect(galleys.addButton()).toHaveCount(0);
}

/** The upload wizard is open on its first step, asking for the component. */
async function expectWizardAsksComponent(page) {
    const wizard = galleyUploadWizard(page);
    await wizard.expectOpen();
    await expect(wizard.componentSelect()).toBeVisible();
}

/** No upload wizard: read once the list has reloaded after the save, which is when one would have opened. */
async function expectNoWizard(page) {
    await expect(galleyUploadWizard(page).dialog()).toHaveCount(0);
}

/** A signed-out reader page (an explicit empty state, patterns.md lesson 8). */
async function readerPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    return context.newPage();
}

/** The posted preprint's page on the server's public site, its galley links reading `links` in order. */
async function expectReaderLinks(page, contextPath, submissionId, links) {
    await page.goto(`/index.php/${contextPath}/preprint/view/${submissionId}`);
    await expect(readerGalleyLinks(page)).toHaveText(links, {timeout: 30_000});
}

/**
 * No toast at the top right: the status area is there (its own control)
 * and holds no `.pkpNotification`.
 */
async function expectNoNotice(page) {
    await expect(page.locator('.app__notifications')).toBeAttached();
    await expect(page.locator('.app__notifications .pkpNotification')).toHaveCount(0);
}

test.describe('galleys', () => {
    test('S1: build a galley and its file', {tag: '@smoke'}, async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s1', testInfo);
        const {manager, author} = await seedServer(opsApi, tag);
        const {submissionId} = await opsApi.createSubmission({tag, context: tag, submitter: author, title: `Galleys ${tag}`});
        const {page, frame, galleys, dialogs} = await pageAs(asUser, appContext, manager, tag);

        // An empty page: the heading, the table "Galleys" with "No Items",
        // "Add galley" below it and no "Order" (Fields; Rule 12).
        await galleys.open(submissionId);
        await expect(frame.heading()).toHaveText('Preprint: Galleys');
        await expect(galleys.tableLabel()).toBeVisible();
        await expect(galleys.noItems()).toHaveText(TEXT.noItems);
        await expectPrecedes(galleys.table(), galleys.addButton());
        await expect(galleys.orderButton()).toHaveCount(0);

        // "Create New Galley": its fields and help lines; the remote box
        // swaps the address box and "URL Path" both ways (Fields).
        let win = await galleys.openCreate();
        await expect(win.form()).toContainText(TEXT.labelHelp);
        await expect(win.selectedLocale()).toHaveText(ENGLISH);
        await expect(win.form()).toContainText(TEXT.remoteBox);
        await expect(win.remoteBox()).not.toBeChecked();
        await expect(win.urlPathBox()).toBeVisible();
        await expect(win.form()).toContainText(TEXT.urlPathHelp);
        await expect(win.remoteUrlBox()).toBeHidden();
        await win.setRemote(true);
        await expect(win.remoteUrlBox()).toBeVisible();
        await expect(win.form()).toContainText(TEXT.remoteUrl);
        await expect(win.urlPathBox()).toBeHidden();
        await win.setRemote(false);
        await expect(win.remoteUrlBox()).toBeHidden();
        await expect(win.urlPathBox()).toBeVisible();

        // "Close" and "Cancel": the header "Close" asks, "Cancel" keeps the
        // window and the text; the form's "Cancel" closes without asking
        // (Rules 2a, 6a).
        await win.type(win.labelBox(), 'Draft');
        dialogs.answerNext('dismiss');
        await win.closeButton().click();
        await expect.poll(() => dialogs.messages).toEqual([TEXT.formChanged]);
        await expect(win.dialog()).toBeVisible();
        await expect(win.labelBox()).toHaveValue('Draft');
        await win.cancel();
        expect(dialogs.messages, 'the form\'s "Cancel" asks nothing').toEqual([TEXT.formChanged]);
        await expect(galleys.noItems()).toHaveText(TEXT.noItems);
        // With nothing typed the header "Close" closes without asking.
        win = await galleys.openCreate();
        await win.close();
        expect(dialogs.messages, '"Close" with nothing typed asks nothing').toEqual([TEXT.formChanged]);

        // "Close" after a refused "Save": "123" in "URL Path" is refused in
        // place of the help line, the window and both boxes kept; the header
        // "Close", nothing changed since, closes without asking (Rules 5,
        // 6a).
        win = await galleys.openCreate();
        await expect(win.form()).toContainText(TEXT.urlPathHelp);
        await win.type(win.labelBox(), 'Draft');
        await win.type(win.urlPathBox(), '123');
        await win.saveRefused();
        await expect(win.form()).toContainText(TEXT.urlPathNumber);
        await expect(win.form()).not.toContainText(TEXT.urlPathHelp);
        await expect(win.labelBox()).toHaveValue('Draft');
        await expect(win.urlPathBox()).toHaveValue('123');
        await win.close();
        expect(dialogs.messages, '"Close" after the refusal asks nothing').toEqual([TEXT.formChanged]);
        await expect(galleys.noItems()).toHaveText(TEXT.noItems);
        await expect(galleys.rows()).toHaveCount(0);

        // "Galley Label" left empty: refused under the box, nothing sent,
        // the window stays (Fields).
        win = await galleys.openCreate();
        expect(await win.saveRefusedInBrowser()).toBe(0);
        await expect(win.form()).toContainText(TEXT.required);
        await expect(win.dialog()).toBeVisible();

        // "Add galley" with a file: "Save" opens the upload wizard on its
        // component step; after "Complete" the row "PDF", "English", its
        // label downloading "preprint.pdf" (Rule 2; Fields, Name).
        await win.type(win.labelBox(), 'PDF');
        await win.save();
        await expectWizardAsksComponent(page);
        await galleys.uploadInWizard({component: COMPONENT, file: PREPRINT_PDF, name: 'preprint.pdf'});
        await galleys.expectLabels(['PDF']);
        await expect(galleys.languageCell('PDF')).toHaveText(ENGLISH);
        expect(await galleys.downloadedName('PDF')).toBe('preprint.pdf');

        // The row menu, with no "More Information" (Fields, More Actions;
        // Actors rows 2 and 4).
        expect(await galleys.menuOffers('PDF')).toEqual(MENU_FULL);

        // A galley left without a file: plain-text label ("PDF"'s link is
        // the control); its "Change File" asks for the component again, and
        // so does its "Edit" › "Save", after which the row reads the new
        // label, still plain text (Rules 2b, 6c).
        win = await galleys.openCreate();
        await win.type(win.labelBox(), 'HTML');
        await win.save();
        await galleys.cancelWizard();
        await galleys.expectLabels(['PDF', 'HTML']);
        await expect(galleys.nameLink('PDF')).toBeVisible();
        await expect(galleys.nameLink('HTML')).toHaveCount(0);
        expect(await galleys.menuOffers('HTML')).toEqual(MENU_FULL);
        await galleys.openChangeFile('HTML');
        await expectWizardAsksComponent(page);
        await galleys.cancelWizard();
        win = await galleys.openEdit('HTML');
        await win.type(win.labelBox(), 'HTML2');
        await win.saveIntoWizard();
        await expectWizardAsksComponent(page);
        await galleys.cancelWizard();
        await galleys.expectLabels(['PDF', 'HTML2']);
        await expect(galleys.nameLink('PDF')).toBeVisible();
        await expect(galleys.nameLink('HTML2')).toHaveCount(0);

        // A remote galley: no upload wizard, a plain-text label, "Edit" and
        // "Delete" (Rule 4). Made local, it gets the wizard, and after its
        // "Cancel" the full menu (Rule 4a).
        win = await galleys.openCreate();
        await win.type(win.labelBox(), 'Remote');
        await win.setRemote(true);
        await win.type(win.remoteUrlBox(), REMOTE_URL);
        await win.saveIntoList();
        await galleys.expectLabels(['PDF', 'HTML2', 'Remote']);
        await expectNoWizard(page);
        await expect(galleys.nameLink('PDF')).toBeVisible();
        await expect(galleys.nameLink('Remote')).toHaveCount(0);
        expect(await galleys.menuOffers('Remote')).toEqual(MENU_REMOTE);
        win = await galleys.openEdit('Remote');
        await expect(win.remoteBox()).toBeChecked();
        await win.setRemote(false);
        await win.saveIntoWizard();
        await expectWizardAsksComponent(page);
        await galleys.cancelWizard();
        await expect(galleys.row('Remote')).toBeVisible();
        expect(await galleys.menuOffers('Remote')).toEqual(MENU_FULL);

        // The box ticked, the address left empty: a local galley, which gets
        // the upload wizard; its next "Edit" shows the box unticked (Rules
        // 2b, 4c, 6c).
        win = await galleys.openCreate();
        await win.type(win.labelBox(), 'Data');
        await win.setRemote(true);
        await expect(win.remoteUrlBox()).toHaveValue('');
        await win.save();
        await expectWizardAsksComponent(page);
        await galleys.cancelWizard();
        await galleys.expectLabels(['PDF', 'HTML2', 'Remote', 'Data']);
        await expect(galleys.nameLink('PDF')).toBeVisible();
        await expect(galleys.nameLink('Data')).toHaveCount(0);
        expect(await galleys.menuOffers('Data')).toEqual(MENU_FULL);
        win = await galleys.openEdit('Data');
        await expect(win.remoteBox()).not.toBeChecked();
        await win.cancel();

        // A galley with a file made remote: no wizard, a plain-text label,
        // "Edit" and "Delete" only, the box and the address kept (Rules 4,
        // 4b). Local again: no wizard either, the link to "preprint.pdf" and
        // the full menu back (Rule 4b; Fields, Name and More Actions).
        win = await galleys.openEdit('PDF');
        await win.setRemote(true);
        await win.type(win.remoteUrlBox(), REMOTE_URL);
        await win.saveIntoList();
        await expect(galleys.nameLink('PDF')).toHaveCount(0, {timeout: 30_000});
        await expect(galleys.row('PDF')).toBeVisible();
        await expectNoWizard(page);
        expect(await galleys.menuOffers('PDF')).toEqual(MENU_REMOTE);
        win = await galleys.openEdit('PDF');
        await expect(win.remoteBox()).toBeChecked();
        await expect(win.remoteUrlBox()).toHaveValue(REMOTE_URL);
        await win.setRemote(false);
        await win.saveIntoList();
        await expect(galleys.nameLink('PDF')).toBeVisible({timeout: 30_000});
        await expectNoWizard(page);
        expect(await galleys.downloadedName('PDF')).toBe('preprint.pdf');
        expect(await galleys.menuOffers('PDF')).toEqual(MENU_FULL);

        // "Change File": the label stays "PDF", the link downloads the new
        // file (Rule 3).
        await galleys.openChangeFile('PDF');
        await galleys.uploadInWizard({file: REPLACEMENT_PDF, name: 'replacement.pdf'});
        await galleys.expectLabels(['PDF', 'HTML2', 'Remote', 'Data']);
        expect(await galleys.downloadedName('PDF')).toBe('replacement.pdf');

        // Control: "Order" now shows above the list (Fields).
        await expectPrecedes(galleys.orderButton(), galleys.table());
    });

    test('S2: edit, order and delete galleys', async ({asUser, opsApi, pkpMail, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const spare = `${tag}x`;
        const {manager, author} = await seedServer(opsApi, tag, {
            context: {supportedSubmissionLocales: ['en', 'fr_CA']},
            extra: [user(spare, 'Xena', 'Spare', ['author'])],
        });
        const [{submissionId}, control] = await Promise.all([
            opsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                galleys: [
                    {label: 'PDF', locale: 'en', file: 'preprint.pdf'},
                    {label: 'HTML', locale: 'en', file: 'preprint.html'},
                ],
            }),
            opsApi.createSubmission({tag: `${tag}c`, context: tag, submitter: spare}),
        ]);
        const {page, frame, galleys, dialogs} = await pageAs(asUser, appContext, manager, tag);

        // The "Language" list with a second submission language (Fields,
        // Language; Settings bullet 3).
        await galleys.open(submissionId);
        let win = await galleys.openEdit('PDF');
        await expect(win.labelBox()).toHaveValue('PDF');
        await expect(win.selectedLocale()).toHaveText(ENGLISH);
        expect(await win.localeOptions()).toEqual([ENGLISH, FRENCH]);

        // Leaving with unsaved changes: the header "Close" asks, "OK"
        // closes and keeps "PDF"; the form's "Cancel" closes without asking
        // (Rule 6a).
        await win.type(win.labelBox(), 'PDF draft');
        await win.close();
        expect(dialogs.messages, 'the header "Close" asks').toEqual([TEXT.formChanged]);
        await galleys.expectLabels(['PDF', 'HTML']);
        win = await galleys.openEdit('PDF');
        await win.type(win.labelBox(), 'PDF draft');
        await win.cancel();
        expect(dialogs.messages, 'the form\'s "Cancel" asks nothing').toEqual([TEXT.formChanged]);
        await galleys.expectLabels(['PDF', 'HTML']);

        // Escape with the caret in the box: nothing asked, the window stays;
        // the heading's press, which only a window still open takes, bounds
        // the read. Then Escape asks, "Cancel" keeps the window; a press
        // beside the window asks again, "OK" closes it (Rules 6a, 6d).
        win = await galleys.openEdit('PDF');
        await win.labelBox().fill('PDF draft');
        await expect(win.labelBox()).toBeFocused();
        await win.pressEscape();
        await win.pressHeading();
        await expect(win.labelBox()).not.toBeFocused();
        await expect(win.labelBox()).toHaveValue('PDF draft');
        expect(dialogs.messages, 'Escape with the caret in the box asks nothing').toHaveLength(1);
        dialogs.answerNext('dismiss');
        await win.pressEscape();
        await expect.poll(() => dialogs.messages).toEqual([TEXT.formChanged, TEXT.formChanged]);
        await expect(win.dialog()).toBeVisible();
        await expect(win.labelBox()).toHaveValue('PDF draft');
        await win.pressBeside();
        await win.expectClosed();
        expect(dialogs.messages).toEqual([TEXT.formChanged, TEXT.formChanged, TEXT.formChanged]);
        await galleys.expectLabels(['PDF', 'HTML']);

        // Edit and save: no upload wizard, and the row reads "PDF2" and
        // "French (Canada)" at once, with no notice (Rules 6, 6c).
        win = await galleys.openEdit('PDF');
        await win.type(win.labelBox(), 'PDF2');
        await win.chooseLocale(FRENCH);
        await win.saveIntoList();
        await galleys.expectLabels(['PDF2', 'HTML']);
        await expect(galleys.languageCell('PDF2')).toHaveText(FRENCH);
        await expectNoWizard(page);
        await expectNoNotice(page);

        // "URL Path" refusals: each replaces the help line under the box
        // and keeps the window; "pdf_v1.x" saves (Rule 5).
        win = await galleys.openEdit('PDF2');
        await win.type(win.urlPathBox(), 'pdf');
        await win.saveIntoList();
        win = await galleys.openEdit('HTML');
        await expect(win.form()).toContainText(TEXT.urlPathHelp);
        for (const [value, message] of [
            ['123', TEXT.urlPathNumber],
            ['my galley', TEXT.urlPathCharacters],
            ['pdf', TEXT.urlPathUsed],
        ]) {
            await win.type(win.urlPathBox(), value);
            await win.saveRefused();
            await expect(win.form()).toContainText(message);
            await expect(win.form()).not.toContainText(TEXT.urlPathHelp);
        }
        await win.type(win.urlPathBox(), 'pdf_v1.x');
        await win.saveIntoList();

        // Ordering mode: "Save Order", arrows in place of "…", no
        // "Cancel", "Add galley" still below; the first row's up arrow and
        // the last row's down arrow move nothing (Rule 8a). The order is
        // read as found; the reload also takes A8's notices away.
        await galleys.reload();
        await galleys.expectLabels(['PDF2', 'HTML']);
        const before = await galleys.labels();
        const swapped = [before[1], before[0]];
        await galleys.startOrdering();
        await expect(galleys.orderButton()).toHaveCount(0);
        for (const label of before) {
            await expect(galleys.rowButtons(label)).toHaveCount(2);
            await expect(galleys.menuButton(label)).toHaveCount(0);
        }
        await expect(galleys.cancelButton()).toHaveCount(0);
        await expectPrecedes(galleys.table(), galleys.addButton());
        await galleys.upArrow(before[0]).click();
        await galleys.downArrow(before[1]).click();
        await galleys.expectOrder(before);

        // Leaving without saving: the swap is gone after "Title & Abstract"
        // and back (Rule 8c). The swap itself is the control.
        await galleys.downArrow(before[0]).click();
        await galleys.expectOrder(swapped);
        await frame.selectPage('Title & Abstract');
        await galleys.openPage();
        await galleys.expectOrder(before);

        // "Save Order": back to "Order" and the "…" buttons; the order
        // holds after a reload (Rule 8b).
        await galleys.startOrdering();
        await galleys.downArrow(before[0]).click();
        await galleys.expectOrder(swapped);
        await galleys.saveOrder();
        await expect(galleys.saveOrderButton()).toHaveCount(0);
        for (const label of before) {
            await expect(galleys.menuButton(label)).toBeVisible();
        }
        await galleys.reload();
        await galleys.expectOrder(swapped);

        // "Delete", then "Cancel": the dialog's title, question and
        // buttons; the row stays (Rule 9).
        const dialog = await galleys.openDelete('HTML');
        await expect(dialog).toContainText(TEXT.deleteQuestion);
        await expect(dialog.getByRole('button', {name: 'OK', exact: true})).toBeVisible();
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await galleys.cancelDelete();
        await galleys.expectOrder(swapped);

        // "Delete", then "OK": the row goes, with no notice (Rule 9).
        await galleys.deleteGalley('HTML');
        await galleys.expectLabels(['PDF2']);
        await expectNoNotice(page);

        // The Activity Log's delete line (Side effects).
        const log = new ActivityLogWindow(page, frame);
        await log.open();
        const events = (await log.historyLines()).map((line) => line.event);
        expect(events).toContain(`A file "preprint.html" was deleted for submission ${submissionId} by ${manager}.`);
        await log.close();

        // No email about any of it: bounded by the one mail the test sends
        // itself, a discussion with the spare on the spare's own preprint
        // (Side effects; A8). Who opens a discussion is not emailed.
        const subject = `Control ${tag}`;
        const stage = new ProductionStagePage(page, tag, {appContext});
        await stage.gotoProduction(control.submissionId);
        await stage.discussions.expectOpen();
        await stage.discussions.addDiscussion({subject, message: `Control message ${tag}.`, tick: ['Xena Spare']});
        const afterControl = {to: mailOf(spare), subject};
        await pkpMail.expectNone({to: mailOf(author), afterControl});
        expect(await pkpMail.count({to: mailOf(manager)}), 'the manager\'s emails').toBe(0);
        expect(await pkpMail.count({to: mailOf(spare)}), 'the spare account\'s emails').toBe(1);

        // Control: "PDF2" still downloads "preprint.pdf" (Rule 9).
        await galleys.open(submissionId);
        expect(await galleys.downloadedName('PDF2')).toBe('preprint.pdf');
    });

    test('S3: a posted version\'s galleys, its readers and a new version', async ({asUser, opsApi, browser, baseURL, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const {manager, author} = await seedServer(opsApi, tag, {
            context: {supportedSubmissionLocales: ['en', 'fr_CA']},
        });
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            galleys: [
                {label: 'PDF', locale: 'en', file: 'preprint.pdf'},
                {label: 'HTML', locale: 'fr_CA', file: 'preprint.html'},
                {label: 'Remote', locale: 'en', urlRemote: REMOTE_URL},
            ],
            published: true,
        });
        const {page, frame, galleys} = await pageAs(asUser, appContext, manager, tag);
        const reader = await readerPage(browser, baseURL);

        // The posted version's page (Rule 10).
        await galleys.open(submissionId);
        await frame.expectPublicationStatus('Posted');
        await galleys.expectLabels(['PDF', 'HTML', 'Remote']);
        await expectManages(galleys, 'PDF');

        // No new dependent files on a posted version: the list is there,
        // loaded, without "Upload File" (Rule 10; Fields, Dependent Files).
        // Version 2's copy, below, is the control.
        let win = await galleys.openEdit('HTML');
        await win.expectDependentFiles();
        await expect(win.dependentUploadLink()).toHaveCount(0);
        await win.cancel();

        // The remote galley: plain-text label, "Edit" and "Delete" alone;
        // its "Edit" holds the ticked box and the address; the box swaps the
        // boxes and empties the address; "Cancel" keeps what was saved
        // (Rules 4, 6a; Fields).
        await expect(galleys.nameLink('PDF')).toBeVisible();
        await expect(galleys.nameLink('Remote')).toHaveCount(0);
        expect(await galleys.menuOffers('Remote')).toEqual(MENU_REMOTE);
        win = await galleys.openEdit('Remote');
        await expect(win.remoteBox()).toBeChecked();
        await expect(win.remoteUrlBox()).toHaveValue(REMOTE_URL);
        await expect(win.urlPathBox()).toBeHidden();
        await win.setRemote(false);
        await expect(win.remoteUrlBox()).toBeHidden();
        await expect(win.urlPathBox()).toBeVisible();
        await win.setRemote(true);
        await expect(win.remoteUrlBox()).toBeVisible();
        await expect(win.remoteUrlBox()).toHaveValue('');
        await win.cancel();
        win = await galleys.openEdit('Remote');
        await expect(win.remoteBox()).toBeChecked();
        await expect(win.remoteUrlBox()).toHaveValue(REMOTE_URL);
        await win.cancel();

        // A URL Path and an order on the posted version (Rules 8b, 10).
        win = await galleys.openEdit('PDF');
        await win.type(win.urlPathBox(), 'pdf');
        await win.saveIntoList();
        await galleys.startOrdering();
        await galleys.arrange(['Remote', 'PDF', 'HTML']);
        await galleys.saveOrder();
        await galleys.expectOrder(['Remote', 'PDF', 'HTML']);

        // The reader's page: the links in that order, the French galley's
        // language in brackets; "PDF" ends in its path, "HTML" in a number;
        // "Remote" opens the remote address (Side effects).
        await expectReaderLinks(reader, tag, submissionId, ['Remote', 'PDF', `HTML (${FRENCH})`]);
        await expect(readerGalleyLinks(reader).nth(1)).toHaveAttribute('href', /\/pdf$/);
        await expect(readerGalleyLinks(reader).nth(2)).toHaveAttribute('href', /\/\d+$/);
        await followRemoteGalley(reader, readerGalleyLinks(reader).first(), REMOTE_URL);

        // A change reaches readers at once (Rule 10).
        win = await galleys.openEdit('PDF');
        await win.type(win.labelBox(), 'PDF (corrected)');
        await win.saveIntoList();
        await galleys.expectOrder(['Remote', 'PDF (corrected)', 'HTML']);
        await expectReaderLinks(reader, tag, submissionId, ['Remote', 'PDF (corrected)', `HTML (${FRENCH})`]);

        // The new version's copies: same labels, languages, order, remote
        // address and URL Path; the HTML copy's "Dependent Files" offers
        // "Upload File" (Rules 10, 11).
        await frame.expectPublishingControls(['Unpost', 'Create New Version']);
        await createNewVersion(page);
        await frame.expectVersion(2);
        await galleys.openPage();
        await frame.chooseVersion(2);
        await galleys.expectOrder(['Remote', 'PDF (corrected)', 'HTML']);
        await expect(galleys.languageCell('Remote')).toHaveText(ENGLISH);
        await expect(galleys.languageCell('PDF (corrected)')).toHaveText(ENGLISH);
        await expect(galleys.languageCell('HTML')).toHaveText(FRENCH);
        win = await galleys.openEdit('Remote');
        await expect(win.remoteUrlBox()).toHaveValue(REMOTE_URL);
        await win.cancel();
        win = await galleys.openEdit('HTML');
        await win.expectDependentFiles();
        await expect(win.dependentUploadLink()).toBeVisible();
        await win.cancel();
        win = await galleys.openEdit('PDF (corrected)');
        await expect(win.urlPathBox()).toHaveValue('pdf');

        // Changing the copies: "PDF v2" saves with the path "pdf" the
        // posted galley also has, and gets a file of its own; "Remote" is
        // deleted (Rules 3, 5, 11).
        await win.type(win.labelBox(), 'PDF v2');
        await win.saveIntoList();
        await galleys.expectOrder(['Remote', 'PDF v2', 'HTML']);
        await galleys.openChangeFile('PDF v2');
        await galleys.uploadInWizard({file: REPLACEMENT_PDF, name: 'replacement.pdf'});
        expect(await galleys.downloadedName('PDF v2')).toBe('replacement.pdf');
        await galleys.deleteGalley('Remote');
        await galleys.expectOrder(['PDF v2', 'HTML']);

        // The earlier version untouched, its file too (Rules 1, 11).
        await frame.chooseVersion(1);
        await galleys.expectOrder(['Remote', 'PDF (corrected)', 'HTML']);
        expect(await galleys.downloadedName('PDF (corrected)')).toBe('preprint.pdf');

        // The reader's page beside version 2 (Rule 11; Side effects).
        await expectReaderLinks(reader, tag, submissionId, ['Remote', 'PDF (corrected)', `HTML (${FRENCH})`]);

        // The posted version's galley deleted: gone for the reader too
        // (Rules 9, 10).
        await galleys.deleteGalley('HTML');
        await galleys.expectOrder(['Remote', 'PDF (corrected)']);
        await expectReaderLinks(reader, tag, submissionId, ['Remote', 'PDF (corrected)']);

        // Control: version 2 still lists its copy, with its file (Rule 11).
        await frame.chooseVersion(2);
        await galleys.expectOrder(['PDF v2', 'HTML']);
        expect(await galleys.downloadedName('HTML')).toBe('preprint.html');
    });

    test('S6: the preprint\'s Author before and after posting', async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const {manager, author} = await seedServer(opsApi, tag);
        const [first, second] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}a`, context: tag, submitter: author, title: `First ${tag}a`}),
            opsApi.createSubmission({
                tag: `${tag}b`,
                context: tag,
                submitter: author,
                title: `Second ${tag}b`,
                galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}],
                published: true,
            }),
        ]);

        // The Author, before posting: "No Items" and "Add galley"; a galley
        // with the Author's own file; "Order" shows (Actors row 2; Rule 2).
        const au = await pageAs(asUser, appContext, author, tag);
        await openFromMySubmissions(au, `${tag}a`, first.submissionId);
        await expect(au.galleys.noItems()).toHaveText(TEXT.noItems);
        await expectPrecedes(au.galleys.table(), au.galleys.addButton());
        await expect(au.galleys.orderButton()).toHaveCount(0);
        await au.galleys.addGalley({label: 'PDF', component: COMPONENT, file: PREPRINT_PDF, name: 'preprint.pdf'});
        await au.galleys.expectLabels(['PDF']);
        expect(await au.galleys.downloadedName('PDF')).toBe('preprint.pdf');

        // The Author's row menu, with no "More Information" (Actors rows 2
        // and 4).
        await expectManages(au.galleys, 'PDF');

        // "Change File" on the Author's own galley (Actors row 2; Rule 3).
        await au.galleys.openChangeFile('PDF');
        await au.galleys.uploadInWizard({file: REPLACEMENT_PDF, name: 'replacement.pdf'});
        await au.galleys.expectLabels(['PDF']);
        expect(await au.galleys.downloadedName('PDF')).toBe('replacement.pdf');

        // "Edit" (Actors row 2; Rule 6).
        const win = await au.galleys.openEdit('PDF');
        await win.type(win.labelBox(), 'PDF (author)');
        await win.saveIntoList();
        await au.galleys.expectLabels(['PDF (author)']);

        // "Change File" on a galley the manager left without a file: the
        // Author gives it one (Actors row 2; Rule 2b).
        const mg = await pageAs(asUser, appContext, manager, tag);
        await mg.galleys.open(first.submissionId);
        const added = await mg.galleys.openCreate();
        await added.type(added.labelBox(), 'Print');
        await added.save();
        await mg.galleys.cancelWizard();
        await mg.galleys.expectLabels(['PDF (author)', 'Print']);
        await au.page.reload();
        await au.frame.expectOpen(first.submissionId);
        await au.galleys.openPage();
        await expect(au.galleys.nameLink('PDF (author)')).toBeVisible({timeout: 30_000});
        await expect(au.galleys.row('Print')).toBeVisible();
        await expect(au.galleys.nameLink('Print')).toHaveCount(0);
        await au.galleys.openChangeFile('Print');
        await expectWizardAsksComponent(au.page);
        await au.galleys.uploadInWizard({component: COMPONENT, file: PREPRINT_PDF, name: 'preprint.pdf'});
        expect(await au.galleys.downloadedName('Print')).toBe('preprint.pdf');

        // The Author, after posting: only "View", which opens "View Galley"
        // read-only (Actors row 3; Rule 7).
        await openFromMySubmissions(au, `${tag}b`, second.submissionId, {view: POSTED_VIEW});
        await expectViewOnly(au.galleys, 'PDF');
        const view = await au.galleys.openView('PDF');
        await expect(view.labelBox()).toHaveValue('PDF');
        await view.expectReadOnly();
        await view.close();

        // Posted, then taken back with "Unpost": the first preprint stays
        // read-only for its Author (Actors row 3; Rule 7).
        await mg.frame.selectPage('Title & Abstract');
        await postPreprint(mg.page);
        await mg.frame.expectPublicationStatus('Posted');
        await unpostPreprint(mg.page);
        await mg.frame.expectPublicationStatus('Unposted');
        await openFromMySubmissions(au, `${tag}a`, first.submissionId);
        await au.frame.expectPublicationStatus('Unposted');
        await au.galleys.expectLabels(['PDF (author)', 'Print']);
        await expectViewOnly(au.galleys, 'PDF (author)');

        // "Permissions" ticked again: the whole set is back (Actors rows 2
        // and 3).
        await mg.frame.selectStage('Production');
        await setEditAssignmentPermission(mg.page, AUTHOR_NAME, true);
        await au.page.reload();
        await au.frame.expectOpen(first.submissionId);
        await au.galleys.openPage();
        await expectManages(au.galleys, 'PDF (author)');

        // Control: the Preprint Server Manager on the posted preprint
        // (Actors row 2; Rule 10).
        await mg.galleys.open(second.submissionId);
        await mg.frame.expectPublicationStatus('Posted');
        await expectManages(mg.galleys, 'PDF');
    });

    test('S7: a Moderator\'s galleys and the "Permissions" box', async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        const moderator = `${tag}md`;
        const {author} = await seedServer(opsApi, tag, {
            extra: [user(moderator, 'Mia', 'Moderator', ['sectionEditor'])],
        });
        const seed = (suffix, canChangeMetadata, more = {}) =>
            opsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: author,
                galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}],
                participants: [{username: moderator, role: 'sectionEditor', canChangeMetadata}],
                ...more,
            });
        const [ticked, unticked, posted] = await Promise.all([
            seed('a', true),
            seed('b', false),
            seed('c', false, {published: true}),
        ]);
        const md = await pageAs(asUser, appContext, moderator, tag);

        // "Permissions" ticked, before posting: "Edit" saves (Actors row 2).
        await md.galleys.open(ticked.submissionId);
        let win = await md.galleys.openEdit('PDF');
        await win.type(win.labelBox(), 'PDF2');
        await win.saveIntoList();
        await md.galleys.expectLabels(['PDF2']);

        // "Permissions" unticked, before posting: "Edit" opens read-only
        // (Actors row 2; Rule 7; OPS2).
        await md.galleys.open(unticked.submissionId);
        win = await md.galleys.openEdit('PDF');
        await expect(win.labelBox()).toHaveValue('PDF');
        await win.expectReadOnly();
        await win.close();

        // "Permissions" unticked, after posting: "Edit" saves (Actors row 2;
        // Rule 10).
        await md.galleys.open(posted.submissionId);
        await md.frame.expectPublicationStatus('Posted');
        win = await md.galleys.openEdit('PDF');
        await win.type(win.labelBox(), 'PDF posted');
        await win.saveIntoList();
        await md.galleys.expectLabels(['PDF posted']);

        // Control: the first preprint's "Edit", opened the same way, lets
        // its fields be changed and has "Save" and "Cancel" (Actors row 2).
        await md.galleys.open(ticked.submissionId);
        win = await md.galleys.openEdit('PDF2');
        await win.expectEditable();
        const count = await win.fields().count();
        for (let i = 0; i < count; i++) {
            await expect(win.fields().nth(i)).toBeEnabled();
        }
        await win.cancel();
    });

    test('S8: the Author role without "Permit submission metadata edit."', async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        const {manager, author} = await seedServer(opsApi, tag, {
            roles: {author: {permitMetadataEdit: false}},
            // The start form leaves the abstract empty; the section's waiver
            // keeps the wizard on the galley.
            sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0, abstractsNotRequired: true}],
        });

        // A galley added in the submission wizard: a new submission, "Add
        // File" with the label "PDF" and "preprint.pdf", submitted
        // (Settings bullet 4).
        const au = await pageAs(asUser, appContext, author, tag);
        await au.page.goto(startUrl(tag));
        await beginSubmission(au.page, {title: `Wizard galley ${tag}`});
        const submissionId = Number(new URL(au.page.url()).searchParams.get('id'));
        expect(submissionId).toBeGreaterThan(0);
        await completeAndSubmitDraft(au.page, {galley: true});

        // The "Galleys" page after submitting: "View" alone (Actors row 3;
        // Rule 7; Settings bullet 4).
        await openFromMySubmissions(au, tag, submissionId);
        await au.galleys.expectLabels(['PDF']);
        await expectViewOnly(au.galleys, 'PDF');

        // Control: the Preprint Server Manager opens the same page (Actors
        // row 2).
        const mg = await pageAs(asUser, appContext, manager, tag);
        await mg.galleys.open(submissionId);
        await mg.galleys.expectLabels(['PDF']);
        await expectManages(mg.galleys, 'PDF');
    });

    test('S9: an editor\'s own submission', async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s9', testInfo);
        const editor = `${tag}ed`;
        await seedServer(opsApi, tag, {
            extra: [user(editor, 'Eve', 'Editor', ['author', 'sectionEditor'])],
        });
        const seed = (suffix, more = {}) =>
            opsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: editor,
                title: `Own ${tag}${suffix}`,
                galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}],
                ...more,
            });
        const [first, second] = await Promise.all([
            seed('a'),
            seed('b', {participants: [{username: editor, role: 'sectionEditor', canChangeMetadata: false}]}),
        ]);
        const ed = await pageAs(asUser, appContext, editor, tag);
        /** Any "Galleys" entry of the side menu, a folded group's included. */
        const galleysEntry = () => ed.frame.menu().locator('a').filter({hasText: /^\s*Galleys\s*$/});

        // Only its Author, from the editorial dashboard: the workflow opens,
        // and its side menu, drawn in one pass with its "Production" entry,
        // lists no "Galleys" (Actors row 2).
        await ed.page.goto(ed.frame.editorialUrl(first.submissionId));
        await ed.frame.expectOpen(first.submissionId);
        await expect(ed.frame.stageLink('Production')).toBeVisible({timeout: 30_000});
        await ed.frame.expectVersionLoaded();
        await expect(galleysEntry()).toHaveCount(0);

        // Only its Author, from My Submissions: what a preprint's Author has
        // before posting, the whole set (Actors row 2; OPS1).
        await openFromMySubmissions(ed, `${tag}a`, first.submissionId);
        await ed.galleys.expectLabels(['PDF']);
        await expectManages(ed.galleys, 'PDF');

        // Moderator too, from the editorial dashboard. The same menu read on
        // the same kind of address, "Galleys" listed, is the control of the
        // absence above (Actors row 2).
        await ed.page.goto(ed.frame.editorialUrl(second.submissionId));
        await ed.frame.expectOpen(second.submissionId);
        await expect(ed.frame.stageLink('Production')).toBeVisible({timeout: 30_000});
        await expect(galleysEntry()).toHaveCount(1);
        await ed.galleys.openPage();
        await ed.galleys.expectLabels(['PDF']);
        await expectManages(ed.galleys, 'PDF');
        const win = await ed.galleys.openEdit('PDF');
        await win.expectEditable();
        await win.type(win.labelBox(), 'PDF (editor)');
        await win.saveIntoList();
        await ed.galleys.expectLabels(['PDF (editor)']);

        // Moderator too, from My Submissions (Actors row 2).
        await openFromMySubmissions(ed, `${tag}b`, second.submissionId);
        await ed.galleys.expectLabels(['PDF (editor)']);
        await expectManages(ed.galleys, 'PDF (editor)');
    });
});
