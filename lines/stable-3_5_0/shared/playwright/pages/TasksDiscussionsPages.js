// @ts-check
/**
 * @file shared/playwright/pages/TasksDiscussionsPages.js
 *
 * Discussions, shared by the three app suites (feature spec:
 * docs/specs/U37-tasks-and-discussions.md):
 * - `DiscussionList` — a stage's list ("Production Discussions", a preprint
 *   server's "Discussions"): heading, "Add discussion", "Order", the rows
 *   with their cells, "Closed" box and strip ("Edit", "Delete"); the same
 *   list stands in the workflow (editorial and author views) and on the
 *   reviewer's review form;
 * - `DiscussionForm` — the "Add discussion" / "Update discussion" window:
 *   "Participants", the predefined messages, "Subject", "Message",
 *   "Attached Files", "OK" and its refusals, "Cancel", "Close", Escape;
 * - `DiscussionWindow` — the window a row's name opens: participants,
 *   messages, "Edit", "Add Message", "Leave Discussion", a reply's "Delete";
 * - `ReplyForm` — the form "Add Message" opens in that window;
 * - `AttachedFiles` — the "Attached Files" list of either form;
 * - `UploadFileWindow` — "Upload a Discussion File", three steps;
 * - `SelectFilesWindow` — "Select Files";
 * - `InformationCenter` — a file's "More Information" window;
 * - `ConfirmDialog` — the app's small question windows ("Delete", "Leave
 *   Discussion"), found by their sentence;
 * - `PagePrompts` — the browser's own boxes (alert, confirm, leave-page).
 *
 * App neutrality (PRINCIPLES M2): the strings here are lib/pkp's, the same
 * in the three apps. What differs per app (the list's heading, the role
 * names beside a person, the predefined messages, the stage keys, the label
 * of the upload's component drop-down) is passed in by the suite.
 *
 * DOM facts the locators rely on (`.reports/U37-stable-3_5_0/screen-notes.md`):
 * - the list is a legacy grid, `div[id^="component-grid-queries-queriesgrid"]`;
 *   its rows' ids open the same way, hence the `div`; a row is `tr.gridRow`,
 *   its arrow `a.show_extras` (`a.hide_extras` once open) and its strip the
 *   NEXT table row; "Order" is always in the DOM and hidden under two rows;
 * - the add and edit form is `form#queryForm`, the reply form `form#noteForm`;
 *   "Message" is TinyMCE over `textarea[name="comment"]`; "OK" is a button,
 *   "Cancel" a link;
 * - a refused "OK" answers with the form again, so every locator is read
 *   afresh, and its reason stands for a few seconds in the block on top of
 *   the window or, that block out of sight, in a page notice: `refusal()`
 *   reads both. The reason is a notice the server keeps for the ACCOUNT
 *   until any page of it fetches it, so a test that reads one signs in as a
 *   throwaway account no other test uses (patterns.md parallel lesson 2);
 * - closing a new window ("Close", Escape) sends `delete-query`, closing a
 *   discussion's window over an open reply form `delete-note`; "Cancel"
 *   sends nothing until the page is left;
 * - a closed window keeps its slot for 450 ms, and an opener pressed inside
 *   it opens nothing (patterns.md pitfall 4f): every close here waits it out.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {WorkflowPage} = require('./WorkflowPage.js');
const {workflowAddress} = require('../support/workflow-address.js');
const {waitForLegacyFormSettled, legacyAnswerApplied, legacyLoadsSettled, legacyTabLoaded} = require('../support/legacy.js');
const {waitForEditorReady} = require('../support/richtext.js');
const {motionEnded} = require('../support/motion.js');

/** The lib/pkp texts the spec quotes, the same in the three apps. */
const TEXT = {
    columns: ['Name', 'From', 'Last Reply', 'Replies', 'Closed'],
    noItems: 'No Items',
    noFiles: 'No Files',
    unsaved: '—',
    addTitle: 'Add discussion',
    editTitle: 'Update discussion',
    templatesLabel: 'Choose a predefined message to use, or fill out the form below.',
    requiredLine: 'Required fields are marked with an asterisk: *',
    required: 'This field is required.',
    errorsOccurred: 'Errors occurred processing this form',
    messageRequired: 'A discussion message is required.',
    subjectRequired: 'A discussion subject is required.',
    twoParticipants:
        'Please ensure that you have filled out the message field and included someone other than yourself in the discussion.',
    anonymity:
        'A discussion can not be created with the selected participants because it would impact the anonymity of the review process.',
    notAssigned: 'A selected participant is not assigned to this stage.',
    changed: 'The data on this form has changed. Do you wish to continue without saving?',
    noPermission: 'You do not have permission to access this discussion.',
    invalidDiscussion: 'Invalid discussion.',
    deleteQuestion: 'Are you sure you wish to delete this item? This action cannot be undone.',
    leaveQuestion:
        'If you leave this discussion you will no longer be notified of new messages. Would you like to leave the discussion?',
    selectFilesLine: 'Files can be attached for inclusion in this discussion from the list below.',
    selectFilesList: 'Discussion Files',
    allStages: 'Show files from all accessible workflow stages.',
    fileNotAuthorized: 'The current user is not authorized to access the specified submission file.',
    uploadTitle: 'Upload a Discussion File',
    uploadSteps: ['1. Upload File', '2. Review Details', '3. Confirm'],
    revisionQuestion: 'If you are uploading a revision of an existing file, please indicate which file.',
    notARevision: 'This is not a revision of an existing file',
    fileActions: ['More Information', 'Edit', 'Delete'],
};

const LIST = 'div[id^="component-grid-queries-queriesgrid"]';
const NOTES = 'div[id^="component-grid-queries-querynotesgrid"]';
const FILES = 'div[id^="component-grid-files-query-querynotefilesgrid"]';
const ARROW = 'a.show_extras, a.hide_extras';
/** A cell's own link; its arrow and the hidden "Order" handle stand outside the container. */
const NAME_LINK = '.gridCellContainer a';
const SELECT_ALL = process.platform === 'darwin' ? 'Meta+A' : 'Control+A';

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** An anchored, whitespace-tolerant RegExp for an exact text. */
const exactText = (text) => new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);

/** A text with its whitespace folded. */
const flat = (text) => (text || '').replace(/\s+/g, ' ').trim();

/** The time format of the list's and the messages' "From": "2026-12-22 06:36 PM". */
const DATE_TIME = '\\d{4}-\\d{2}-\\d{2} \\d{1,2}:\\d{2} [AP]M';

/** A cell that holds a username with the date and time under it. */
const byLine = (username) => new RegExp(`^\\s*${escapeRegExp(username)}\\s*${DATE_TIME}\\s*$`);

/**
 * Past a closed window's slot (450 ms) and its opener's late focus (300 ms),
 * on a page timer started after the close, so it falls due after the app's.
 */
async function pastWindowClose(page) {
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500)));
    await legacyLoadsSettled(page);
}

/** The answer of a legacy grid's operation ("update-query"), armed before the press. */
function answerOf(page, op) {
    return page.waitForResponse((r) => new RegExp(`/${op}(\\?|$)`, 'i').test(r.url()) && r.request().method() === 'POST', {
        timeout: 45_000,
    });
}

/** Open a grid row's strip (idempotent) and return it: the table row after it. */
async function openStrip(row) {
    const strip = row.locator('xpath=following-sibling::tr[1]');
    const arrow = row.locator(ARROW).first();
    await expect(arrow).toBeVisible({timeout: 30_000});
    if (await row.locator('a.show_extras').count()) {
        await arrow.click();
    }
    await expect(strip.locator('a').first()).toBeVisible();
    return strip;
}

/** A strip's offers, in order, polled until they are `labels`. */
async function expectStrip(row, labels) {
    const strip = await openStrip(row);
    await expect(strip.locator('a:visible')).toHaveText(labels.map(exactText));
    return strip;
}

/** The "Message" box of a form: TinyMCE over `textarea[name="comment"]`. */
class MessageBox {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {() => import('@playwright/test').Locator} form
     */
    constructor(page, form) {
        this.page = page;
        this.form = form;
    }

    /** The editor's body, to read or to assert on. */
    body() {
        return this.form().frameLocator('iframe[id$="_ifr"]').locator('body');
    }

    async ready() {
        const box = this.form().locator('textarea[name="comment"]');
        await expect(box).toBeAttached({timeout: 30_000});
        await waitForEditorReady(this.page, /** @type {string} */ (await box.getAttribute('id')));
    }

    /** Replace what the box holds with `text`, typed. */
    async type(text) {
        await this.ready();
        await this.body().click();
        await this.page.keyboard.press(SELECT_ALL);
        await this.page.keyboard.press('Delete');
        await this.page.keyboard.type(text);
        await expect(this.body()).toHaveText(exactText(text));
    }
}

/**
 * A small question of the app's own ("Delete", "Leave Discussion"), found by
 * its sentence.
 */
class ConfirmDialog {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} sentence
     */
    constructor(page, sentence) {
        this.page = page;
        this.sentence = sentence;
        this.root = page.getByRole('dialog').filter({hasText: sentence}).last();
    }

    button(label) {
        return this.root.getByRole('button', {name: label, exact: true});
    }

    /** The question is on screen with its sentence, "OK" and "Cancel". */
    async expectOpen() {
        await expect(this.root.getByText(this.sentence, {exact: true})).toBeVisible({timeout: 30_000});
        await expect(this.button('OK')).toBeVisible();
        await expect(this.button('Cancel')).toBeVisible();
    }

    /** "Cancel": the question goes and nothing is sent. */
    async cancel() {
        await this.button('Cancel').click();
        await expect(this.root).toHaveCount(0, {timeout: 30_000});
        await pastWindowClose(this.page);
    }

    /**
     * Leave a question whose "OK" was refused: it stays with both buttons
     * greyed, and Escape closes it alone, the window under it stays.
     */
    async leaveRefused() {
        await expect(this.button('OK')).toBeDisabled();
        await expect(this.button('Cancel')).toBeDisabled();
        await this.page.keyboard.press('Escape'); // lint-ok: escape leaves the question alone, the window under it stays
        await expect(this.root).toHaveCount(0, {timeout: 30_000});
        await pastWindowClose(this.page);
    }

    /** "OK", with the answer of the operation it sends ("delete-query"). */
    async ok(op) {
        const answered = answerOf(this.page, op);
        await this.button('OK').click();
        const response = await answered;
        await expect(this.root).toHaveCount(0, {timeout: 30_000});
        await pastWindowClose(this.page);
        return response;
    }
}

/**
 * The browser's own boxes a page raises (`alert`, `confirm`, the leave-page
 * `beforeunload` prompt), recorded as `{type, message, answer}` in order.
 * Every box is accepted, so a navigation that meets one goes on, unless
 * `dismissNext()` queued "Cancel" for the next one. Register it before the
 * page's first move and attach no other `dialog` listener to the page.
 */
class PagePrompts {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
        /** @type {{type: string, message: string, answer: string}[]} */
        this.seen = [];
        /** @type {string[]} */
        this.queue = [];
        page.on('dialog', (dialog) => {
            const answer = this.queue.shift() || 'accept';
            this.seen.push({type: dialog.type(), message: dialog.message(), answer});
            (answer === 'accept' ? dialog.accept() : dialog.dismiss()).catch(() => {});
        });
    }

    /** Answer the next box "Cancel" (stay) instead of "OK". */
    dismissNext() {
        this.queue.push('dismiss');
    }

    /** How many boxes the page raised so far. */
    count() {
        return this.seen.length;
    }

    /** The last box raised. */
    last() {
        return this.seen[this.seen.length - 1];
    }

    /** Wait until the page raised exactly `count` boxes, the last of them `{type, message}`. */
    async expectLast(count, {type, message = null}) {
        await expect.poll(() => this.count(), {timeout: 30_000, message: `the browser raised box ${count}`}).toBe(count);
        expect(this.last().type).toBe(type);
        if (message !== null) {
            expect(this.last().message).toBe(message);
        }
    }

    /**
     * Reload the way the browser's own button does, with "stay" queued for
     * the prompt it raises: nothing loads, so nothing waits for a load.
     * Returns once the prompt was raised.
     */
    async reloadAndStay() {
        const before = this.count();
        this.dismissNext();
        await this.page.evaluate(() => window.location.reload()).catch(() => {});
        await this.expectLast(before + 1, {type: 'beforeunload'});
    }
}

/** The "Upload a Discussion File" window (three steps). */
class UploadFileWindow {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
        this.root = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')});
    }

    title() {
        return this.root.locator('h1, h2').first();
    }

    steps() {
        return this.root.getByRole('tab');
    }

    async expectOpen() {
        await legacyTabLoaded(this.root, TEXT.uploadSteps[0]);
        await expect(this.fileInput()).toBeAttached({timeout: 30_000});
        await expect(this.title()).toHaveText(exactText(TEXT.uploadTitle));
        await expect(this.steps()).toHaveText(TEXT.uploadSteps.map(exactText));
    }

    /** The component drop-down ("Article Component"); its label is the app's. */
    componentSelect() {
        return this.root.locator('select[name="genreId"]');
    }

    /** The step's text, for the component's label and the revision question. */
    text(text) {
        return this.root.getByText(text, {exact: false}).first();
    }

    /** The revision drop-down, there once the message has a file. */
    revisionSelect() {
        return this.root.locator('select[name="revisedFileId"]');
    }

    fileInput() {
        return this.root.locator('input[type="file"]');
    }

    button(label) {
        return this.root.getByRole('button', {name: label, exact: true});
    }

    /** Step 1: the first entry of the component drop-down (or `component`, by label), then the file. */
    async attach(file, {component = null} = {}) {
        const select = this.componentSelect();
        await expect(select).toBeVisible();
        const choice = component
            ? {label: component}
            : {
                  value: await select
                      .locator('option')
                      .evaluateAll((options) => options.map((o) => /** @type {HTMLOptionElement} */ (o).value).find(Boolean)),
              };
        await select.selectOption(/** @type {any} */ (choice));
        await this.fileInput().setInputFiles(file);
        await expect(this.button('Continue')).toBeEnabled({timeout: 30_000});
    }

    /** "Continue" to step 2, which shows the file's name. */
    async continueToDetails(name) {
        await this.button('Continue').click();
        await legacyTabLoaded(this.root, TEXT.uploadSteps[1]);
        await expect(this.root.locator('input[name^="name"]').first()).toHaveValue(name);
    }

    /** "Continue" to step 3. */
    async continueToConfirm() {
        await this.button('Continue').click();
        await legacyTabLoaded(this.root, TEXT.uploadSteps[2]);
    }

    /** "Complete": the window closes. */
    async complete() {
        await this.button('Complete').click();
        await expect(this.root).toHaveCount(0, {timeout: 30_000});
        await pastWindowClose(this.page);
    }
}

/** The "Select Files" window. */
class SelectFilesWindow {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
        this.root = page.getByRole('dialog').filter({has: page.locator('form#manageQueryNoteFilesForm')}).last();
        this.form = this.root.locator('form#manageQueryNoteFilesForm');
    }

    title() {
        return this.root.locator('h1, h2').first();
    }

    async expectOpen() {
        await expect(this.form).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(this.page, this.root);
        await legacyLoadsSettled(this.page);
        await expect(this.title()).toHaveText(exactText('Select Files'));
        await expect(this.form.getByText(TEXT.selectFilesLine, {exact: true})).toBeVisible();
        await expect(this.form.getByRole('heading', {name: TEXT.selectFilesList, exact: true})).toBeVisible();
    }

    /** The file rows (a stage's heading row has no box). */
    rows() {
        return this.form.locator('tr.gridRow').filter({has: this.page.locator('input[type="checkbox"]')});
    }

    row(name) {
        return this.rows().filter({hasText: name});
    }

    box(name) {
        return this.row(name).locator('input[type="checkbox"]').first();
    }

    /** The empty list's line. */
    noItems() {
        return this.form.locator('tbody.empty:visible').getByText(TEXT.noItems, {exact: true});
    }

    /** Tick "Show files from all accessible workflow stages."; the list is fetched again. */
    async showAllStages() {
        const box = this.root.getByRole('checkbox', {name: TEXT.allStages});
        await box.check();
        await legacyLoadsSettled(this.page);
        await expect(box).toBeChecked();
    }

    /** A file's arrow and "Delete": the question it asks. */
    async pressDelete(name) {
        const strip = await openStrip(this.row(name));
        await strip.getByRole('link', {name: 'Delete', exact: true}).click();
        const question = new ConfirmDialog(this.page, TEXT.deleteQuestion);
        await question.expectOpen();
        return question;
    }

    /** "OK": the window closes and the form's list is fetched again. */
    async ok() {
        const answered = answerOf(this.page, 'update-query-note-files');
        await this.root.getByRole('button', {name: 'OK', exact: true}).click();
        await answered;
        await expect(this.form).toBeHidden({timeout: 30_000});
        await pastWindowClose(this.page);
    }
}

/** The "Information Center" window over a form's window. */
class InformationCenter {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
        this.root = page.locator('[role="dialog"]').filter({hasText: 'Information Center'}).last();
    }

    async expectOpen() {
        await expect(this.root.locator('h1, h2').filter({hasText: 'Information Center'}).first()).toBeVisible({timeout: 30_000});
        await legacyLoadsSettled(this.page);
    }

    /** Its own "Close", found by text: role reads find no "Close" in this window (patterns.md pitfall 18). */
    async close() {
        await this.root.locator('button:visible').filter({hasText: /^\s*Close\s*$/}).first().click();
        await expect(this.page.locator('[role="dialog"]').filter({hasText: 'Information Center'})).toHaveCount(0, {timeout: 30_000});
        await pastWindowClose(this.page);
    }
}

/** The "Attached Files" list of the add, edit or reply form. */
class AttachedFiles {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {() => import('@playwright/test').Locator} form
     */
    constructor(page, form) {
        this.page = page;
        this.form = form;
    }

    root() {
        return this.form().locator(FILES).first();
    }

    heading() {
        return this.root().getByRole('heading', {name: 'Attached Files', exact: true});
    }

    /** The links at the list's top, polled until they are `labels` ("Search", "Upload File", "Select Files"). */
    async expectOffers(labels) {
        await expect(this.root().locator('.header a:visible')).toHaveText(labels.map(exactText));
    }

    offer(label) {
        return this.root().locator('.header a').filter({hasText: exactText(label)});
    }

    /** The empty list's line, "No Files". */
    noFiles() {
        return this.root().locator('tbody.empty:visible').getByText(TEXT.noFiles, {exact: true});
    }

    rows() {
        return this.root().locator('tbody:not(.empty) tr.gridRow');
    }

    row(name) {
        return this.rows().filter({hasText: name});
    }

    /** "Upload File": the window on its first step. */
    async openUpload() {
        await this.offer('Upload File').click();
        const win = new UploadFileWindow(this.page);
        await win.expectOpen();
        return win;
    }

    /** "Upload File" through its three steps; the list then holds the file. */
    async upload(file, name) {
        const win = await this.openUpload();
        await win.attach(file);
        await win.continueToDetails(name);
        await win.continueToConfirm();
        await win.complete();
        await expect(this.row(name)).toHaveCount(1, {timeout: 30_000});
    }

    /** "Select Files": its window. */
    async openSelect() {
        await this.offer('Select Files').click();
        const win = new SelectFilesWindow(this.page);
        await win.expectOpen();
        return win;
    }

    /** A file's arrow offers exactly `labels`; the strip stays open and is returned. */
    async expectFileStrip(name, labels = TEXT.fileActions) {
        return expectStrip(this.row(name), labels);
    }

    /** A file's "More Information": "Information Center". */
    async openMoreInformation(name) {
        const strip = await openStrip(this.row(name));
        await strip.getByRole('link', {name: 'More Information', exact: true}).click();
        const win = new InformationCenter(this.page);
        await win.expectOpen();
        return win;
    }

    /** A file's "Delete", its question answered "OK"; the list no longer holds it. */
    async deleteFile(name) {
        const strip = await openStrip(this.row(name));
        await strip.getByRole('link', {name: 'Delete', exact: true}).click();
        const question = new ConfirmDialog(this.page, TEXT.deleteQuestion);
        await question.expectOpen();
        await question.ok('delete-file');
        await expect(this.row(name)).toHaveCount(0, {timeout: 30_000});
    }
}

/**
 * A refused "OK"'s reason, wherever it stands: the block on top of the
 * window (`[id^="queryFormNotification"]`, `[id^="queryNoteFormNotification"]`)
 * or the page notice at the top right. It fades after a few seconds.
 */
function refusalOf(page, form, text) {
    return form()
        .locator('[id^="queryFormNotification"], [id^="queryNoteFormNotification"]')
        .getByText(text)
        .or(page.locator('.app__notifications .pkpNotification').getByText(text))
        .first();
}

/** The "Add discussion" / "Update discussion" window. */
class DiscussionForm {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {{isNew: boolean}} options `isNew`: "Add discussion", whose "Close" takes its row away
     */
    constructor(page, {isNew}) {
        this.page = page;
        this.isNew = isNew;
        const form = () => this.form();
        this.message = new MessageBox(page, form);
        this.files = new AttachedFiles(page, form);
    }

    form() {
        return this.page.locator('form#queryForm:visible').last();
    }

    /** The window around the form. */
    dialog() {
        return this.page.locator('[role="dialog"]').filter({has: this.page.locator('form#queryForm:visible')}).last();
    }

    title() {
        return this.dialog().locator('h1, h2').first();
    }

    /** The window is open, titled, its files list and editor in, and stands still. */
    async expectOpen() {
        await expect(this.form()).toBeVisible({timeout: 45_000});
        await this.settled();
        await expect(this.title()).toHaveText(exactText(this.isNew ? TEXT.addTitle : TEXT.editTitle));
    }

    async settled() {
        await waitForLegacyFormSettled(this.page, this.form());
        await legacyLoadsSettled(this.page);
        await expect(this.files.root()).toBeVisible({timeout: 30_000});
        await this.message.ready();
    }

    async expectClosed() {
        await expect(this.page.locator('form#queryForm:visible')).toHaveCount(0, {timeout: 30_000});
        await pastWindowClose(this.page);
    }

    // --- "Participants"

    /** Every person's label, "{full name}, {roles}". */
    participantLabels() {
        return this.form().locator('label').filter({has: this.page.locator('input[name="users[]"]')});
    }

    /** The labels as a set, polled until they are `labels` (the app's own order is not claimed). */
    async expectParticipants(labels) {
        await expect
            .poll(async () => (await this.participantLabels().allInnerTexts()).map(flat).sort(), {
                message: 'the people offered under "Participants"',
            })
            .toEqual([...labels].sort());
    }

    /** One person's box, by full name. */
    participantBox(fullName) {
        return this.participantLabels()
            .filter({hasText: new RegExp(`^\\s*${escapeRegExp(fullName)},`)})
            .locator('input[name="users[]"]');
    }

    async tick(...fullNames) {
        for (const name of fullNames) {
            await this.participantBox(name).check();
        }
    }

    async untick(...fullNames) {
        for (const name of fullNames) {
            await this.participantBox(name).uncheck();
        }
    }

    /** The people ticked are exactly `fullNames`. */
    async expectTicked(fullNames) {
        await expect
            .poll(
                async () =>
                    (
                        await this.participantLabels().evaluateAll((labels) =>
                            labels
                                .filter((l) => /** @type {HTMLInputElement} */ (l.querySelector('input')).checked)
                                .map((l) => (l.textContent || '').replace(/\s+/g, ' ').trim().split(',')[0])
                        )
                    ).sort(),
                {message: 'the people ticked under "Participants"'}
            )
            .toEqual([...fullNames].sort());
    }

    // --- The predefined messages

    templates() {
        return this.form().locator('select[name="template"]');
    }

    templatesLabel() {
        return this.form().getByText(TEXT.templatesLabel, {exact: true});
    }

    /** The drop-down opens blank and offers `names`, in this order, after its blank line. */
    async expectTemplates(names) {
        await expect(this.templates().locator('option')).toHaveText([/^\s*$/, ...names.map(exactText)]);
        await expect(this.templates().locator('option:checked')).toHaveText(/^\s*$/);
    }

    /** Choose a predefined message by name; its text is fetched and put in at once. */
    async chooseTemplate(name) {
        await this.message.ready();
        const answered = answerOf(this.page, 'fetch-template-body');
        await this.templates().selectOption({label: name});
        const response = await answered;
        await legacyLoadsSettled(this.page);
        return response;
    }

    /** Choose the blank line at the drop-down's top. */
    async chooseBlankTemplate() {
        const answered = answerOf(this.page, 'fetch-template-body');
        await this.templates().selectOption({index: 0});
        const response = await answered;
        await legacyLoadsSettled(this.page);
        return response;
    }

    // --- The fields

    subject() {
        return this.form().locator('input[name="subject"]');
    }

    /** The message under "Subject" ("This field is required."). */
    subjectError() {
        return this.form().locator('label.error[for^="subject"]:visible');
    }

    /** Every field's own error mark. */
    fieldErrors() {
        return this.form().locator('label.error:visible');
    }

    /** The form's section headings and box labels, "*" left out, for what fields it holds. */
    async fieldLabels() {
        return this.form().evaluate((form) => {
            const visible = (el) => el.getClientRects().length > 0;
            return [...form.querySelectorAll('.section > label, .section > span.label, .section > ul > label')]
                .filter(visible)
                .map((el) => (el.textContent || '').replace(/[\s*]+/g, ' ').trim())
                .filter(Boolean);
        });
    }

    /** Every control a person can fill in, by its name attribute. */
    async controlNames() {
        return this.form().evaluate((form) => [
            ...new Set(
                [...form.querySelectorAll('input:not([type="hidden"]), select, textarea')]
                    .filter((el) => !el.closest('[id^="component-grid-files"]'))
                    .map((el) => el.getAttribute('name') || '')
                    .filter(Boolean)
            ),
        ]);
    }

    /** "You can update this discussion for {n} minutes." */
    timeLine() {
        return this.form().getByText(/^\s*You can update this discussion for \d+ minutes\.\s*$/);
    }

    okButton() {
        return this.form().getByRole('button', {name: 'OK', exact: true}).last();
    }

    cancelLink() {
        return this.form().getByRole('link', {name: 'Cancel', exact: true}).last();
    }

    closeButton() {
        return this.dialog().getByRole('button', {name: 'Close', exact: true}).first();
    }

    // --- Ways out

    /** "OK" with the form saved: the window closes and the list is fetched again. */
    async okExpectSaved() {
        await waitForLegacyFormSettled(this.page, this.form());
        const answered = answerOf(this.page, 'update-query');
        await this.okButton().click();
        await answered;
        await this.expectClosed();
    }

    /** "OK" with "Subject" empty: the window's own check stops it; nothing is sent. */
    async okExpectSubjectRequired() {
        const sent = [];
        const watch = (request) => /update-query/.test(request.url()) && sent.push(request.url());
        this.page.on('request', watch);
        await waitForLegacyFormSettled(this.page, this.form());
        await this.okButton().click();
        await expect(this.subjectError()).toHaveText(exactText(TEXT.required));
        this.page.off('request', watch);
        expect(sent, '"OK" sent nothing').toEqual([]);
    }

    refusal(text) {
        return refusalOf(this.page, () => this.form(), text);
    }

    /** "OK" refused by the server with `reason`; the window stays open and comes back settled. */
    async okExpectRefused(reason) {
        await waitForLegacyFormSettled(this.page, this.form());
        const answered = answerOf(this.page, 'update-query');
        await this.okButton().click();
        await answered;
        await expect(this.refusal(reason)).toBeVisible({timeout: 15_000});
        await legacyAnswerApplied(this.page, 'queryForm');
        await this.settled();
    }

    /** "Cancel": the window closes at once. Its row stays until the page is left. */
    async cancel() {
        await this.cancelLink().click();
        await this.expectClosed();
    }

    /** The window's "Close" control, pressed only: the caller reads what the browser asks. */
    async pressClose() {
        await this.closeButton().click();
    }

    /** Escape, pressed only: the caller reads what the browser asks. */
    async pressEscape() {
        await this.page.keyboard.press('Escape'); // lint-ok: escape the scenario presses Escape on this window
    }

    /** "Close" with the window closing (a question the browser asks is answered by `PagePrompts`). */
    async close() {
        const deleted = this.isNew ? answerOf(this.page, 'delete-query') : null;
        await this.pressClose();
        await deleted;
        await this.expectClosed();
    }
}

/** The reply form in a discussion's window. */
class ReplyForm {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
        const form = () => this.form();
        this.message = new MessageBox(page, form);
        this.files = new AttachedFiles(page, form);
    }

    form() {
        return this.page.locator('form#noteForm:visible').last();
    }

    async expectOpen() {
        await expect(this.form()).toBeVisible({timeout: 45_000});
        await this.settled();
    }

    async settled() {
        await waitForLegacyFormSettled(this.page, this.form());
        await legacyLoadsSettled(this.page);
        await expect(this.files.root()).toBeVisible({timeout: 30_000});
        await this.message.ready();
    }

    okButton() {
        return this.form().getByRole('button', {name: 'OK', exact: true}).last();
    }

    cancelLink() {
        return this.form().getByRole('link', {name: 'Cancel', exact: true}).last();
    }

    refusal(text) {
        return refusalOf(this.page, () => this.form(), text);
    }

    /** "OK" alone, once the form stands still; the caller reads what follows. */
    async pressOk() {
        await waitForLegacyFormSettled(this.page, this.form());
        await this.okButton().click();
    }

    /** "OK" with the reply saved: the discussion's window closes with it. */
    async okExpectSaved() {
        const answered = answerOf(this.page, 'insert-note');
        await this.pressOk();
        await answered;
        await expect(this.page.locator('#readQueryContainer:visible')).toHaveCount(0, {timeout: 30_000});
        await pastWindowClose(this.page);
    }

    /** "OK" refused with `reason`; the form stays. */
    async okExpectRefused(reason) {
        const answered = answerOf(this.page, 'insert-note');
        await this.pressOk();
        await answered;
        await expect(this.refusal(reason)).toBeVisible({timeout: 15_000});
        await legacyAnswerApplied(this.page, 'noteForm');
        await this.settled();
    }
}

/** The window a row's name opens. */
class DiscussionWindow {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} subject its title
     */
    constructor(page, subject) {
        this.page = page;
        this.subject = subject;
    }

    container() {
        return this.page.locator('#readQueryContainer:visible').last();
    }

    dialog() {
        return this.page.locator('[role="dialog"]').filter({has: this.page.locator('#readQueryContainer:visible')}).last();
    }

    title() {
        return this.dialog().locator('h1, h2').first();
    }

    async expectOpen() {
        await expect(this.container()).toBeVisible({timeout: 45_000});
        await this.settled();
        await expect(this.title()).toHaveText(exactText(this.subject));
    }

    /** The participants and the messages are in. */
    async settled() {
        await expect(this.participants().first()).toBeVisible({timeout: 30_000});
        await expect(this.messages().first()).toBeVisible({timeout: 30_000});
        await legacyLoadsSettled(this.page);
    }

    /** The participants' lines, "{full name} ({username})". */
    participants() {
        return this.container().locator('#participantsListPlaceholder li');
    }

    /** The participants are exactly these people, `[fullName, username]`, in any order. */
    async expectParticipants(people) {
        await expect
            .poll(async () => (await this.participants().allInnerTexts()).map(flat).sort(), {
                message: 'the discussion\'s participants',
                timeout: 30_000,
            })
            .toEqual(people.map(([fullName, username]) => `${fullName} (${username})`).sort());
    }

    /** "Edit" beside "Participants". */
    editLink() {
        return this.container().locator('h4').getByRole('link', {name: 'Edit', exact: true});
    }

    columnHeads() {
        return this.container().locator(`${NOTES} thead th`);
    }

    /** The messages' rows, oldest first. */
    messages() {
        return this.container().locator(`${NOTES} tbody:not(.empty) tr.gridRow`);
    }

    /** The message rows that hold `text`. */
    messageRow(text) {
        return this.messages().filter({hasText: text});
    }

    /** What a message row's "Note" holds (its text, then its files' links), the arrow before it left out. */
    note(row) {
        return row.locator('td').nth(0).locator('.gridCellContainer');
    }

    /** A message row's "From" cell. */
    from(row) {
        return row.locator('td').nth(1);
    }

    /** A message's file links. */
    fileLinks(row) {
        return row.locator('td').nth(0).locator(NAME_LINK);
    }

    fileLink(row, name) {
        return this.fileLinks(row).filter({hasText: exactText(name)});
    }

    /**
     * Press a message's file link and return the download. The link action
     * tells its list "the data changed" two seconds later, and the messages
     * are fetched again (patterns.md pitfall 10f): returns once they are.
     */
    async download(row, name) {
        const list = await this.container().locator(`${NOTES} table`).first().elementHandle();
        const started = this.page.waitForEvent('download', {timeout: 30_000});
        await this.fileLink(row, name).click();
        const download = await started;
        await this.page.waitForFunction((el) => !(/** @type {Element} */ (el).isConnected), list, {timeout: 30_000});
        await list?.dispose();
        await this.settled();
        return download;
    }

    /** A message's arrow (none on the first message, nor for a person who may not delete it). */
    arrow(row) {
        return row.locator(ARROW);
    }

    /** A reply's arrow offers exactly `labels`. */
    async expectStrip(row, labels) {
        return expectStrip(row, labels);
    }

    /** A reply's "Delete": the question it asks. */
    async pressDelete(row) {
        const strip = await openStrip(row);
        await strip.getByRole('link', {name: 'Delete', exact: true}).click();
        const question = new ConfirmDialog(this.page, TEXT.deleteQuestion);
        await question.expectOpen();
        return question;
    }

    addMessageLink() {
        return this.container().getByRole('link', {name: 'Add Message', exact: true});
    }

    leaveLink() {
        return this.container().locator('.leaveQueryForm a');
    }

    /** Every link and button a person sees in the window's body, by text. */
    async controls() {
        return (await this.container().locator('a:visible, button:visible').allInnerTexts()).map(flat).filter(Boolean);
    }

    /** "Add Message": the reply form, settled. */
    async addMessage() {
        await this.addMessageLink().click();
        const form = new ReplyForm(this.page);
        await form.expectOpen();
        return form;
    }

    /** "Edit" beside "Participants": "Update discussion" over this window. */
    async edit() {
        await this.editLink().click();
        const form = new DiscussionForm(this.page, {isNew: false});
        await form.expectOpen();
        return form;
    }

    /** "Leave Discussion": the question it asks. */
    async pressLeave() {
        await this.leaveLink().click();
        const question = new ConfirmDialog(this.page, TEXT.leaveQuestion);
        await question.expectOpen();
        return question;
    }

    async expectClosed() {
        await expect(this.page.locator('#readQueryContainer:visible')).toHaveCount(0, {timeout: 30_000});
        await pastWindowClose(this.page);
    }

    /** The window's "Close". Over an open reply form it also takes the unsent message away. */
    async close() {
        const deleted = (await this.page.locator('form#noteForm:visible').count()) ? answerOf(this.page, 'delete-note') : null;
        await this.dialog().getByRole('button', {name: 'Close', exact: true}).first().click();
        await deleted;
        await this.expectClosed();
    }
}

/** A stage's list of discussions. */
class DiscussionList extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{heading: string}} options `heading`: the app's name of the list ("Production Discussions")
     */
    constructor(page, contextPath, {heading}) {
        super(page);
        this.contextPath = contextPath;
        this.headingText = heading;
        /** The workflow window's frame around the list. */
        this.frame = new WorkflowPage(page, contextPath);
    }

    /** The stage by its menu key ("workflow_5", "workflow_3_{round id}"), editorial view. */
    async gotoEditorial(submissionId, menuKey) {
        await this.page.goto(workflowAddress(this.contextPath, submissionId, {menuKey}));
        await this.expectOpen();
    }

    /** The same in the author's view (a preprint server's key is "publication_discussions"). */
    async gotoAuthor(submissionId, menuKey) {
        await this.page.goto(workflowAddress(this.contextPath, submissionId, {author: true, menuKey}));
        await this.expectOpen();
    }

    /** Load the page again. */
    async reload() {
        await this.page.reload();
        await this.expectOpen();
    }

    /** The list is on screen under its heading, loaded. */
    async expectOpen() {
        await expect(this.root()).toBeVisible({timeout: 45_000});
        await expect(this.heading()).toHaveText(exactText(this.headingText));
        await expect(this.root().locator('tr.gridRow, tbody.empty').filter({visible: true}).first()).toBeVisible({timeout: 30_000});
        await legacyLoadsSettled(this.page);
    }

    root() {
        return this.page.locator(LIST).filter({visible: true}).first();
    }

    heading() {
        return this.root().locator('.header h4').first();
    }

    columnHeads() {
        return this.root().locator('thead th');
    }

    addLink() {
        return this.root().locator('.header').getByRole('link', {name: 'Add discussion', exact: true});
    }

    /** "Order" (in the DOM always, shown once the list holds two rows). */
    orderLink() {
        return this.root().locator('.header a').filter({hasText: exactText('Order')});
    }

    /** The empty list's line. */
    noItems() {
        return this.root().locator('tbody.empty:visible').getByText(TEXT.noItems, {exact: true});
    }

    /** The list reads "No Items" and holds no row. */
    async expectEmpty() {
        await expect(this.noItems()).toBeVisible();
        await expect(this.rows()).toHaveCount(0);
    }

    // --- Rows

    rows() {
        return this.root().locator('tbody:not(.empty) tr.gridRow');
    }

    nameLinks() {
        return this.rows().locator(`td:first-child ${NAME_LINK}`);
    }

    /** The row of that exact name ("—" for one never saved). */
    row(subject) {
        return this.rows().filter({has: this.page.locator(`td:first-child ${NAME_LINK}`, {hasText: exactText(subject)})});
    }

    /** The list holds exactly these discussions, in this order. */
    async expectNames(subjects) {
        await expect(this.nameLinks()).toHaveText(subjects.map(exactText), {timeout: 30_000});
    }

    cell(subject, column) {
        return this.row(subject).locator('td').nth(TEXT.columns.indexOf(column));
    }

    /**
     * A row's cells: `from` and `lastReply` are usernames (each read with a
     * date and time), `lastReply: null` reads "-".
     */
    async expectRow(subject, {from, lastReply, replies, closed}) {
        await expect(this.row(subject)).toHaveCount(1, {timeout: 30_000});
        if (from !== undefined) {
            await expect(this.cell(subject, 'From')).toHaveText(byLine(from));
        }
        if (lastReply !== undefined) {
            await expect(this.cell(subject, 'Last Reply')).toHaveText(lastReply === null ? /^\s*-\s*$/ : byLine(lastReply));
        }
        if (replies !== undefined) {
            await expect(this.cell(subject, 'Replies')).toHaveText(exactText(String(replies)));
        }
        if (closed !== undefined) {
            await expect(this.closedBox(subject)).toBeChecked({checked: closed});
        }
    }

    closedBox(subject) {
        return this.cell(subject, 'Closed').locator('input[type="checkbox"]');
    }

    /** Press a row's "Closed" box; returns once the change is saved and the row drawn again. */
    async setClosed(subject, closed) {
        const answered = answerOf(this.page, closed ? 'close-query' : 'open-query');
        await this.closedBox(subject).click();
        await answered;
        await legacyLoadsSettled(this.page);
        await expect(this.closedBox(subject)).toBeChecked({checked: closed});
    }

    /** The arrow before a row's name (none when the row offers nothing). */
    arrow(subject) {
        return this.row(subject).locator(ARROW);
    }

    /** A row's strip offers exactly `labels`; it stays open. */
    async expectStrip(subject, labels) {
        return expectStrip(this.row(subject), labels);
    }

    /** "Delete" in the strip is drawn in red, "Edit" is not. */
    async expectDeleteRed(subject) {
        const strip = await openStrip(this.row(subject));
        const isRed = (label) =>
            strip.getByRole('link', {name: label, exact: true}).evaluate((el) => {
                const [r, g, b] = (getComputedStyle(el).color.match(/\d+/g) || []).map(Number);
                return r > 150 && r > 3 * g && r > 1.5 * b;
            });
        await expect.poll(() => isRed('Delete'), {message: '"Delete" is red'}).toBe(true);
        expect(await isRed('Edit'), '"Edit" is not red').toBe(false);
    }

    // --- Windows

    /** "Add discussion": its window, settled. */
    async openAdd() {
        await this.addLink().click();
        const form = new DiscussionForm(this.page, {isNew: true});
        await form.expectOpen();
        return form;
    }

    /** "Add discussion", filled in and saved with "OK". */
    async addDiscussion({subject, message, tick = [], untick = []}) {
        const form = await this.openAdd();
        await form.subject().fill(subject);
        await form.message.type(message);
        await form.untick(...untick);
        await form.tick(...tick);
        await form.okExpectSaved();
    }

    /** The strip's "Edit": "Update discussion", settled. */
    async openEdit(subject) {
        const strip = await openStrip(this.row(subject));
        await strip.getByRole('link', {name: 'Edit', exact: true}).click();
        const form = new DiscussionForm(this.page, {isNew: false});
        await form.expectOpen();
        return form;
    }

    /** Press a row's name: the discussion's window, settled. */
    async openDiscussion(subject) {
        await this.row(subject).locator(`td:first-child ${NAME_LINK}`).click();
        const win = new DiscussionWindow(this.page, subject);
        await win.expectOpen();
        return win;
    }

    /** Press the name of a discussion deleted since the list loaded: the window that says so. */
    async openDeleted(subject) {
        await this.row(subject).locator(`td:first-child ${NAME_LINK}`).click();
        const win = this.page.getByRole('dialog').filter({hasText: TEXT.invalidDiscussion}).last();
        await expect(win.getByText(TEXT.invalidDiscussion, {exact: true})).toBeVisible({timeout: 30_000});
        await expect(this.page.locator('#readQueryContainer')).toHaveCount(0);
        return win;
    }

    /**
     * The strip's "Delete": the question it asks. `index` picks one of the
     * rows when several discussions share the name ("Request Copyedit" sent
     * twice, U32 S3); without it the name must be one row's.
     */
    async pressDelete(subject, {index = null} = {}) {
        const row = this.row(subject);
        const strip = await openStrip(index === null ? row : row.nth(index));
        await strip.getByRole('link', {name: 'Delete', exact: true}).click();
        const question = new ConfirmDialog(this.page, TEXT.deleteQuestion);
        await question.expectOpen();
        return question;
    }

    // --- "Order"

    /** "Done" or "Cancel ordering", under the list while it is being ordered. */
    orderControl(label) {
        return this.root().locator('.order_finish_controls a').filter({hasText: exactText(label)});
    }

    /** Press "Order": "Done" and "Cancel ordering" show under the list. */
    async startOrdering() {
        await this.orderLink().click();
        await expect(this.orderControl('Done')).toBeVisible();
        await expect(this.orderControl('Cancel ordering')).toBeVisible();
    }

    /** Drag row `subject` onto row `target` with the mouse, slowly enough for the list to follow. */
    async drag(subject, target) {
        const [from, to] = [this.row(subject), this.row(target)];
        await from.scrollIntoViewIfNeeded();
        await motionEnded(from);
        const a = await from.boundingBox();
        const z = await to.boundingBox();
        if (!a || !z) {
            throw new Error(`DiscussionList.drag: "${subject}" or "${target}" is not on screen`);
        }
        const up = z.y < a.y;
        const x = a.x + Math.min(300, a.width / 2);
        const start = a.y + a.height / 2;
        await this.page.mouse.move(x, start);
        await this.page.mouse.down();
        await this.page.mouse.move(x, start + (up ? -12 : 12), {steps: 4});
        await this.page.mouse.move(x, up ? z.y + 3 : z.y + z.height - 3, {steps: 25});
        await this.page.mouse.up();
        await legacyLoadsSettled(this.page);
    }

    /** "Done": the new order is saved. */
    async finishOrdering() {
        const answered = answerOf(this.page, 'save-sequence');
        await this.orderControl('Done').click();
        await answered;
        await legacyLoadsSettled(this.page);
        await expect(this.orderControl('Done')).toBeHidden();
    }

    /** "Cancel ordering": the rows go back. */
    async cancelOrdering() {
        await this.orderControl('Cancel ordering').click();
        await expect(this.orderControl('Cancel ordering')).toBeHidden();
        await legacyLoadsSettled(this.page);
    }
}

module.exports = {
    TEXT,
    DiscussionList,
    DiscussionForm,
    DiscussionWindow,
    ReplyForm,
    AttachedFiles,
    UploadFileWindow,
    SelectFilesWindow,
    InformationCenter,
    ConfirmDialog,
    PagePrompts,
    exactText,
    flat,
    byLine,
};
