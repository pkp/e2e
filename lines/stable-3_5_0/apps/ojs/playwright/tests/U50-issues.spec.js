// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U50-issues.spec.js
 *
 * Issues: the OJS suite of stable-3_5_0, the parallel part, one test per
 * canonical scenario the journal runs outside the serial project (S2, S4 to
 * S8, S10) and one `test.fixme` beside S6. S1 and S9 read the issue email,
 * and S3 the mail catcher, after the site's background jobs, so they live in
 * ./serial/U50-issues.spec.js. S11 is the press's and the preprint server's
 * absence, in the OMP and OPS trees; its journal-side control (the Journal
 * Manager's own "Issues", the visitor's "Current" and `issue/current`
 * opening "Vol. 1 No. 2 (2014)") rides in S7 here.
 * Spec: lines/stable-3_5_0/docs/specs/U50-issues.md
 *
 * Deliberately NOT covered, in both files (register IDs; the spec's Coverage
 * section is the record of everything else left out): A1 to A8, A11 to A13,
 * A15 to A19, A21 to A38. Where a scenario passes one of them, the test
 * replaces or leaves unread what the entry is about: the "Title" box's
 * arrival (A1), the date shown after a refused "Save" (A4), the deleted
 * issue's History (A12), the "Publish Issue" box on a journal that does not
 * publish online (A15), the order of articles no "Done" has placed (A22),
 * the place of an issue published after "Done" (A23) and the page a
 * download leaves the reader on (A38).
 *
 * The `test.fixme` beside S6 is a fault of this version alone, asserting
 * what should happen (docs/tracking/ci-triage.md, the row "Found by the 3.5
 * build-out of U50"): which issue is current after "Delete" on the current
 * one (Rule 19). S6 itself does not read it.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. S7 runs on publicknowledge with `manager.maya`,
 * `sectioneditor.ana`, `copyeditor.carla`, `author.alex` and `reader.rosa`
 * and only reads its seeded issues; every other test seeds its own scratch
 * journal with throwaway accounts (the username twice as password), as
 * footnote s0 says: `issues[]` with `published`, `datePublished`,
 * `description` and `galleys[]`, `publishingMode` (S8), two languages (S4),
 * `restrictArticleAccess` and `plugins` (S10), and scratch submissions
 * `published` into an `issue` (scheduled when the issue is unpublished).
 * S6's version 2 of "Coastal Winds" is a given made by the request "Create
 * New Version" sends, in the Journal Manager's session (`requestInSession`);
 * everything else there is done on screen.
 *
 * An accepted "Save" on "Issue Data" or "Access" closes the whole window, so
 * each step opens it again. Every absence is read settled and paired with a
 * positive control taken the same way (M4, M6). Browser dialogs are recorded
 * and answered on every manager page ("The data on this form has changed…").
 * The visitor is a browser context with no session (patterns.md lesson 8).
 * Waits are web-first or bounded by the screen's own answer (A5).
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {recordBrowserDialogs, captureDownload} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {DecisionWizardPage} = require('../pages/DecisionWizardPages.js');
const {requestInSession} = require('../pages/ContributorPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {
    ArticleLandingPage,
    GalleyReaderPage,
    LANDING_TEXT,
    expectLoginPage,
    expectNotFoundPage,
} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {
    ISSUES_TEXT: TEXT,
    ISSUES_REQUEST: REQUEST,
    IssuesAdmin,
    IssueReader,
} = require('../../../../shared/playwright/pages/IssuesPages.js');

const FILES = path.join(__dirname, '..', 'fixtures', 'files');
const file = (name) => path.join(FILES, name);
const PK = 'publicknowledge';
const PK_PUBLISHED = 'Vol. 1 No. 2 (2014)';
const PK_FUTURE = 'Vol. 2 No. 1 (2015)';

/**
 * S2's description on "Vol. 1 No. 2 (2026)", stored in other HTML than the
 * box's own (`<b>`, `<i>`, a link with extra attributes, `<br/>`; footnote
 * s0), and its first line as the page reads it.
 */
const TIDES_HTML =
    '<p><b>Spring tides</b> and <i>neap tides</i>: see <a href="https://example.org/" target="_blank" rel="noopener">the tide tables</a><br/>Updated yearly</p>';
const TIDES_LINE = 'Spring tides and neap tides: see the tide tables';

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u50${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/** An issue key for `issues[]` and a submission's `issue`. */
const issue = (volume, number, year, extra = {}) => ({volume, number, year, ...extra});

/**
 * Seed a scratch journal with a throwaway Journal Manager and `extra`
 * accounts; returns the manager and the context's answer.
 */
async function seedJournal(ojsApi, tag, {extra = [], ...keys} = {}) {
    const users = [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), ...extra];
    const context = await ojsApi.createContext({tag, users, ...keys});
    return {manager: `${tag}mg`, context};
}

/** A published (or, into a future issue, scheduled) scratch article. */
function article(ojsApi, tag, key, submitter, title, issueKey, extra = {}) {
    return ojsApi.createSubmission({
        tag: `${tag}${key}`,
        context: tag,
        submitter,
        title,
        published: true,
        issue: {volume: issueKey.volume, number: issueKey.number, year: issueKey.year},
        ...extra,
    });
}

/** The manager's page on the Issues page of `contextPath`, dialogs recorded. */
async function managerPage(asUser, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    return {page, issues: new IssuesAdmin(page, contextPath), dialogs: recordBrowserDialogs(page)};
}

/** A signed-out visitor (an explicit empty state, patterns.md lesson 8). */
async function visitorPage(browser, baseURL, contextPath) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    const page = await context.newPage();
    return {page, reader: new IssueReader(page, contextPath)};
}

test.describe('issues', () => {
    test('S2: an issue\'s data: its name, description, cover, URL Path and date', async ({asUser, browser, baseURL, ojsApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s2', testInfo);
        const {manager, context} = await seedJournal(ojsApi, tag, {
            issues: [issue(1, 1, 2025, {published: true, datePublished: '2025-03-01'}), issue(1, 2, 2026, {description: TIDES_HTML})],
        });
        const issueId = context.issues[0].id;
        const {page, issues, dialogs} = await managerPage(asUser, manager, tag);
        const {page: visitor, reader} = await visitorPage(browser, baseURL, tag);

        // The window: titled with the name, open on "Table of Contents",
        // three tabs and no "Access" or "Identifiers" (Rule 5).
        let name = 'Vol. 1 No. 1 (2025)';
        /** The issue's "Edit" › "Issue Data" (an accepted "Save" closes the window). */
        const openData = async (tab, issueName) => {
            const opened = await issues.openManagement(tab, issueName);
            return {win: opened, form: await opened.openData()};
        };
        await issues.goto('Back Issues');
        let win = await issues.openManagement('Back Issues', name);
        await expect(win.dialog.getByRole('heading', {level: 1})).toHaveText(`Issue Management: ${name}`);
        await expect(win.selectedTab()).toHaveText('Table of Contents');
        await expect(win.dialog.getByRole('tab')).toHaveText(['Table of Contents', 'Issue Data', 'Issue Galleys']);

        // A title: the window closes, "Your changes have been saved." and
        // the row's new name (Rules 2, 6).
        let form = await win.openData();
        await form.showBox('Title').check();
        await form.titleBox().fill('Special Issue');
        await win.saveAndClose(form);
        name = 'Vol. 1 No. 1 (2025): Special Issue';
        await expect(issues.names('Back Issues')).toHaveText([name]);

        // Fewer parts: "Number" unticked (Rule 2).
        ({win, form} = await openData('Back Issues', name));
        await form.showBox('Number').uncheck();
        await win.saveAndClose(form);
        name = 'Vol. 1 (2025): Special Issue';
        await expect(issues.names('Back Issues')).toHaveText([name]);

        // Leaving with an unsaved change: another tab, the window's "Close"
        // and, with the caret out of the changed box, the page beside the
        // window each ask; "Cancel" there keeps the window and both texts;
        // the form's "Cancel" closes it without asking, and nothing typed is
        // kept (Fields, after the "Issue Data" table).
        ({win, form} = await openData('Back Issues', name));
        await form.typeDescription('An issue about tides.');
        await form.urlPathBox().fill('tides');
        const asked = dialogs.messages.length;
        const expectKept = async (times) => {
            await expect.poll(() => dialogs.messages.slice(asked)).toEqual(Array(times).fill(TEXT.formChanged));
            await expect(win.selectedTab()).toHaveText('Issue Data');
            await expect(form.urlPathBox()).toHaveValue('tides');
            expect(await form.descriptionText()).toBe('An issue about tides.');
        };
        dialogs.answerNext('dismiss');
        await win.tab('Table of Contents').click();
        await expectKept(1);
        dialogs.answerNext('dismiss');
        await win.closeButton().click();
        await expectKept(2);
        await form.volumeBox().click();
        dialogs.answerNext('dismiss');
        await win.pressBeside();
        await expectKept(3);
        await win.cancelForm(form);
        expect(dialogs.messages.slice(asked), 'the form\'s "Cancel" asks nothing').toHaveLength(3);
        ({win, form} = await openData('Back Issues', name));
        expect(await form.descriptionText()).toBe('');
        await expect(form.urlPathBox()).toHaveValue('');

        // A URL Path: digits refused; a word opens the page, and so does
        // the address "View" opens, which carries the ID (Rules 8, 21).
        await form.urlPathBox().fill('123');
        await form.saveRefused(TEXT.urlPathNumber);
        await form.urlPathBox().fill('spring-2025');
        await win.saveAndClose(form);
        await visitor.goto(reader.issueUrl('spring-2025'));
        await expect(reader.heading()).toHaveText(name);
        const view = await issues.openInNewTab('Back Issues', name, 'View');
        expect(view.url()).toMatch(new RegExp(`/issue/view/${issueId}$`));
        await view.close();
        await visitor.goto(reader.issueUrl(issueId));
        await expect(reader.heading()).toHaveText(name);

        // "Date Published" emptied: refused under the box and in the
        // notice; a new date shows in "Published" and on the page (Rules
        // 4, 6). The date the refused form shows is A4's and not read.
        ({win, form} = await openData('Back Issues', name));
        await form.typeDate('');
        await form.saveRefused(TEXT.dateRequired);
        await expect(form.fieldError(TEXT.dateRequired)).toBeVisible();
        await form.typeDate('2025-04-01');
        await win.saveAndClose(form);
        await expect(issues.published(name)).toHaveText('2025-04-01');
        await visitor.goto(reader.issueUrl(issueId));
        await expect(reader.publishedLine()).toHaveText(/^\s*Published:\s*2025-04-01\s*$/);

        // A description and a cover; reopened, the image with "Alternate
        // text" and "Delete" (Rules 6, 7; Fields).
        ({win, form} = await openData('Back Issues', name));
        await form.typeDescription('An issue about tides.');
        const uploaded = await form.uploadCover(file('profile-image-400.png'));
        expect(uploaded.ok()).toBe(true);
        await win.saveAndClose(form);
        ({win, form} = await openData('Back Issues', name));
        await expect(form.coverImage()).toBeVisible();
        await expect(form.altTextBox()).toBeVisible();
        await expect(form.coverDeleteLink()).toBeVisible();
        await form.altTextBox().fill('A tide chart');
        await win.saveAndClose(form);

        // The reader side: the page and the archive's summary (Rule 2;
        // Fields).
        await reader.gotoHome();
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(name);
        await expect(reader.coverImage()).toBeVisible();
        await expect(reader.coverImage()).toHaveAttribute('alt', /^\s*A tide chart\s*$/);
        await expect(reader.description()).toHaveText('An issue about tides.');
        await expect(reader.publishedLine()).toHaveText(/^\s*Published:\s*2025-04-01\s*$/);
        await reader.pressHeader('Archives');
        const summary = reader.summary('Special Issue');
        await expect(summary).toHaveCount(1);
        await expect(summary.locator('a.cover img')).toBeVisible();
        await expect(summary.locator('a.title')).toHaveText('Special Issue');
        await expect(summary.locator('.series')).toHaveText('Vol. 1 (2025)');
        await expect(summary.locator('.description')).toHaveText('An issue about tides.');

        // The cover deleted: the question, then no image and no alternate
        // text; the page shows no cover (Rule 7).
        ({win, form} = await openData('Back Issues', name));
        await expect(form.coverImage()).toBeVisible();
        await form.coverDeleteLink().click();
        const question = page.getByRole('dialog').filter({hasText: TEXT.confirmDelete}).last();
        await expect(question).toBeVisible();
        await issues.answer(question, 'OK', REQUEST.deleteCover);
        // The form keeps a stale, hidden image element: read what shows.
        await expect(form.coverImage().filter({visible: true})).toHaveCount(0);
        await expect(form.altTextBox().filter({visible: true})).toHaveCount(0);
        await expect(form.urlPathBox()).toHaveValue('spring-2025');
        await visitor.goto(reader.issueUrl(issueId));
        await expect(reader.publishedLine()).toBeVisible();
        await expect(reader.coverImage()).toHaveCount(0);
        await win.cancelForm(form);

        // The other issue's description, seeded in other HTML than the
        // box's own: "Save" with nothing changed, then its "Preview" shows
        // the text with its bold, italics, link and line break (Rules 6,
        // 22; Fields, "Description"). The first "Save" on that issue.
        const other = 'Vol. 1 No. 2 (2026)';
        await issues.showTab('Future Issues');
        ({win, form} = await openData('Future Issues', other));
        await win.saveAndClose(form);
        const preview = await issues.openInNewTab('Future Issues', other, 'Preview');
        const previewReader = new IssueReader(preview, tag);
        await expect(previewReader.heading()).toHaveText(other);
        await expect(previewReader.previewNotice()).toHaveText(TEXT.preview);
        const description = previewReader.description();
        await expect(description).toHaveText(`${TIDES_LINE} Updated yearly`, {useInnerText: true});
        expect(await previewReader.descriptionLines()).toEqual([TIDES_LINE, 'Updated yearly']);
        await expect(description.locator('strong, b')).toHaveText(['Spring tides']);
        await expect(description.locator('em, i')).toHaveText(['neap tides']);
        await expect(description.getByRole('link')).toHaveText(['the tide tables']);
        await expect(description.getByRole('link', {name: 'the tide tables'})).toHaveAttribute('href', 'https://example.org/');
        await preview.close();

        // The other issue's path: a used one, then three that are not
        // letters and digits with single signs between them; each refused
        // under the box too, the typed path kept (Rule 8).
        ({win, form} = await openData('Future Issues', other));
        await form.urlPathBox().fill('spring-2025');
        await form.saveRefused(TEXT.urlPathUsed);
        for (const bad of ['a b', 'ab-', 'a..b']) {
            await form.urlPathBox().fill(bad);
            await form.saveRefused(TEXT.urlPathChars);
            await expect(form.fieldError(TEXT.urlPathChars), `"${bad}" refused`).toBeVisible();
            await expect(form.urlPathBox()).toHaveValue(bad);
        }

        // The other issue's cover: a PDF refused at once, an SVG on "Save"
        // (Rule 7).
        await form.urlPathBox().fill('');
        await form.chooseCoverRefused(file('article.pdf'));
        const svg = await form.uploadCover(file('cover.svg'));
        expect(svg.ok()).toBe(true);
        await form.saveRefused(TEXT.coverFormat);
        await win.cancelForm(form);

        // Control: an empty date and a path with single signs are saved
        // (Rules 6, 8).
        ({win, form} = await openData('Future Issues', other));
        await expect(form.dateBox()).toHaveValue('');
        await form.urlPathBox().fill('a-b_c.d');
        await win.saveAndClose(form);
        ({win, form} = await openData('Future Issues', other));
        await expect(form.urlPathBox()).toHaveValue('a-b_c.d');
        await expect(form.dateBox()).toHaveValue('');
    });

    test('S4: issue galleys and the "Full Issue"', async ({asUser, browser, baseURL, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            issues: [issue(1, 1, 2026, {published: true})],
        });
        const {issues, dialogs} = await managerPage(asUser, manager, tag);
        const NOTES = 'Notes (French (Canada))';
        const {page: visitor, reader} = await visitorPage(browser, baseURL, tag);
        const name = 'Vol. 1 No. 1 (2026)';

        // The empty tab: "No Items", "Create Issue Galley", no "Order" (Fields).
        await issues.goto('Back Issues');
        const win = await issues.openManagement('Back Issues', name);
        await win.openTab('Issue Galleys');
        await expect(win.galleyNoItems()).toBeVisible();
        await expect(win.createGalleyLink()).toBeVisible();
        await expect(win.galleyOrdering().orderLink()).toBeHidden();

        // No file: the notice (Rule 14a).
        let galley = await win.openCreateGalley();
        await galley.labelBox().fill('PDF');
        await galley.saveRefusedByServer(TEXT.fileRequired);

        // No label: under the box (Rule 14a).
        await galley.upload(file('article.pdf'));
        await galley.labelBox().fill('');
        await galley.saveButton().click();
        await expect(galley.fieldError(TEXT.fieldRequired)).toBeVisible();

        // Saved (Rule 14).
        await galley.labelBox().fill('PDF');
        await galley.save();
        await expect(win.galleyLabels()).toHaveText(['PDF']);

        // The window left with an unsaved change: "Close" asks, "Cancel"
        // there keeps the window and the text; the window's own "Cancel"
        // closes it without asking, the list unchanged (Fields).
        galley = await win.openCreateGalley();
        await galley.labelBox().fill('Draft');
        const asked = dialogs.messages.length;
        dialogs.answerNext('dismiss');
        await galley.closeButton().click();
        await expect.poll(() => dialogs.messages.slice(asked)).toEqual([TEXT.formChanged]);
        await expect(galley.labelBox()).toHaveValue('Draft');
        await galley.cancel();
        expect(dialogs.messages.slice(asked), 'the window\'s "Cancel" asks nothing').toHaveLength(1);
        await expect(win.galleyLabels()).toHaveText(['PDF']);

        // The window left after an upload alone: "Close" asks nothing, the
        // list unchanged (Fields); the question above is the control.
        galley = await win.openCreateGalley();
        expect((await galley.upload(file('notes.md'))).ok()).toBe(true);
        await galley.closeButton().click();
        await galley.expectClosed();
        expect(dialogs.messages.slice(asked), '"Close" after an upload alone asks nothing').toHaveLength(1);
        await expect(win.galleyLabels()).toHaveText(['PDF']);

        // A second galley, in French, joins the end, and "Order" shows
        // (Rule 14; Fields).
        galley = await win.openCreateGalley();
        await galley.upload(file('notes.md'));
        await galley.labelBox().fill('Notes');
        await galley.localeSelect().selectOption({label: 'French'});
        await galley.save();
        await expect(win.galleyLabels()).toHaveText(['PDF', 'Notes']);
        await expect(win.galleyOrdering().orderLink()).toBeVisible();

        // The reader side: "Full Issue" with both; "PDF" opens the PDF
        // reader, its arrow returns; "Notes" downloads (Actors row 4; Rule
        // 26; Fields).
        await reader.gotoHome();
        await reader.pressHeader('Current');
        const issueUrl = visitor.url();
        await expect(reader.fullIssueHeading()).toHaveText(TEXT.fullIssue);
        await expect(reader.galleyLinks()).toHaveText(['PDF', NOTES]);
        await reader.galleyLink('PDF').click();
        const pdf = new GalleyReaderPage(visitor);
        await pdf.expectLoaded();
        await expect(pdf.returnLinkName()).toHaveText(LANDING_TEXT.returnToIssue);
        await expect(pdf.titleLink()).toHaveText(name);
        await expect(pdf.downloadLink()).toContainText('Download');
        await expect(visitor).toHaveTitle(`View of ${name}`);
        await pdf.returnLink().click();
        await expect(reader.heading()).toHaveText(name);
        const {download} = await captureDownload(visitor, () => reader.galleyLink(NOTES).click());
        expect(download.suggestedFilename()).toMatch(/\.md$/);
        await expect(reader.heading()).toHaveText(name);

        // "Order": "Notes" dragged above "PDF" (Rule 15).
        const ordering = win.galleyOrdering();
        await ordering.start();
        await win.dragGalleyAbove('Notes', 'PDF');
        await ordering.done();
        await expect(win.galleyLabels()).toHaveText(['Notes', 'PDF']);
        await visitor.goto(issueUrl);
        await expect(reader.galleyLinks()).toHaveText([NOTES, 'PDF']);

        // A file replaced (Rule 15; Fields).
        galley = await win.openEditGalley('PDF');
        await expect(galley.labelBox()).toHaveValue('PDF');
        await expect(galley.fileLink('article.pdf')).toBeVisible();
        await galley.upload(file('replacement.pdf'));
        await galley.save();
        galley = await win.openEditGalley('PDF');
        await expect(galley.fileLink('replacement.pdf')).toBeVisible();
        await expect(galley.fileLink('article.pdf')).toHaveCount(0);
        await galley.cancel();

        // A galley deleted (Rule 15).
        const question = await win.openDeleteGalley('Notes');
        await expect(question).toContainText(TEXT.confirmDelete);
        await issues.answer(question, 'OK', REQUEST.galleyDelete);
        await expect(win.galleyLabels()).toHaveText(['PDF']);
        await visitor.goto(issueUrl);
        await expect(reader.galleyLinks()).toHaveText(['PDF']);

        // An address that names no galley: the reader's address with its
        // last number changed opens the issue's page (Rule 26).
        await reader.galleyLink('PDF').click();
        await pdf.expectLoaded();
        await expect(visitor).toHaveURL(/\/issue\/view\/\d+\/\d+$/);
        await visitor.goto(visitor.url().replace(/\d+$/, '999999'));
        await expect(reader.heading()).toHaveText(name);
        await expect(reader.galleyLinks()).toHaveText(['PDF']);
        await expect(pdf.bar()).toHaveCount(0);

        // Control: "PDF" still opens the PDF reader (Rule 26).
        await reader.galleyLink('PDF').click();
        await pdf.expectLoaded();
        await expect(pdf.titleLink()).toHaveText(name);
    });

    test('S5: the current issue and the order of "Back Issues"', async ({asUser, browser, baseURL, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const v1 = 'Vol. 1 No. 1 (2024)';
        const v2 = 'Vol. 2 No. 1 (2025)';
        const v3 = 'Vol. 3 No. 1 (2026)';
        const v4 = 'Vol. 4 No. 1 (2027)';
        const {manager} = await seedJournal(ojsApi, tag, {
            issues: [
                issue(1, 1, 2024, {published: true, datePublished: '2024-03-01'}),
                issue(3, 1, 2026, {published: true, datePublished: '2026-03-01'}),
                issue(2, 1, 2025, {published: true, datePublished: '2025-03-01'}),
                issue(4, 1, 2027),
            ],
        });
        const {page, issues, dialogs} = await managerPage(asUser, manager, tag);
        const {reader} = await visitorPage(browser, baseURL, tag);

        // Before any order: the current issue first, then newest first,
        // with "Order"; "Current" opens the current issue (Rules 20, 24).
        await issues.goto('Back Issues');
        await expect(issues.names('Back Issues')).toHaveText([v2, v3, v1]);
        await expect(issues.backOrdering().orderLink()).toBeVisible();
        await reader.gotoHome();
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(v2);

        // "Current Issue": not on the current issue's row; on another's,
        // the question, then it is current (Rules 17, 20).
        let actions = await issues.rowActionNames('Back Issues', v2);
        expect(actions).toContain('Unpublish Issue');
        expect(actions).not.toContain('Current Issue');
        const question = await issues.openQuestion('Back Issues', v3, 'Current Issue', TEXT.currentQuestion);
        await issues.answer(question, 'OK', REQUEST.current);
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(v3);
        await issues.goto('Back Issues');
        await expect(issues.names('Back Issues')).toHaveText([v3, v2, v1]);

        // "Order", then "Done": the archive follows (Rules 20, 25a).
        const ordering = issues.backOrdering();
        await ordering.start();
        await issues.dragBackIssueAbove(v1, v3);
        await ordering.done();
        await expect(issues.names('Back Issues')).toHaveText([v1, v3, v2]);
        await reader.pressHeader('Archives');
        await expect(reader.summaryTitles()).toHaveText([v1, v3, v2]);

        // "Order", then "Cancel ordering": as "Done" left it (Rule 20).
        await ordering.start();
        await issues.dragBackIssueAbove(v2, v1);
        await expect(issues.names('Back Issues')).toHaveText([v2, v1, v3]);
        await ordering.cancel();
        await expect(issues.names('Back Issues')).toHaveText([v1, v3, v2]);

        // "Order", then the page left before "Done": "Future Issues" and
        // back keep the list in "Order" with the drag; a reload asks nothing
        // and the list is as "Done" left it (Rule 20).
        await ordering.start();
        await issues.dragBackIssueAbove(v2, v1);
        await expect(issues.names('Back Issues')).toHaveText([v2, v1, v3]);
        await issues.showTab('Future Issues');
        await expect(issues.names('Future Issues')).toHaveText([v4]);
        await issues.showTab('Back Issues');
        await expect(ordering.doneLink()).toBeVisible();
        await expect(issues.names('Back Issues')).toHaveText([v2, v1, v3]);
        const asked = dialogs.messages.length;
        await page.reload();
        await issues.showTab('Back Issues');
        await expect(issues.names('Back Issues')).toHaveText([v1, v3, v2]);
        await expect(ordering.doneLink()).toBeHidden();
        expect(dialogs.messages.slice(asked), 'the reload asks nothing').toEqual([]);

        // Published later: no warning though empty, and it is current; both
        // lists hold it, wherever it lands (A23), beside the three in the
        // saved order (Rules 16, 17, 20, 25).
        await issues.showTab('Future Issues');
        const publish = await issues.openPublish(v4);
        await publish.mailBox().uncheck();
        await publish.ok();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(issues.noItems('Future Issues')).toBeVisible();
        await expect(issues.names('Future Issues')).toHaveCount(0);
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(v4);
        const others = (names) => names.map((n) => n.trim()).filter((n) => n !== v4);
        await issues.goto('Back Issues');
        await expect(issues.names('Back Issues')).toHaveCount(4);
        await expect(issues.issueRow('Back Issues', v4)).toHaveCount(1);
        expect(others(await issues.names('Back Issues').allInnerTexts())).toEqual([v1, v3, v2]);
        await reader.pressHeader('Archives');
        await expect(reader.summaryTitles()).toHaveCount(4);
        await expect(reader.summary(v4)).toHaveCount(1);
        expect(others(await reader.summaryTitles().allInnerTexts())).toEqual([v1, v3, v2]);

        // Control: the new current issue offers no "Current Issue"; the old
        // one offers it again (Rule 17).
        actions = await issues.rowActionNames('Back Issues', v4);
        expect(actions).toContain('Unpublish Issue');
        expect(actions).not.toContain('Current Issue');
        actions = await issues.rowActionNames('Back Issues', v3);
        expect(actions).toContain('Current Issue');
    });

    test('S6: "Unpublish Issue" and "Delete"', async ({asUser, browser, baseURL, ojsApi}, testInfo) => {
        test.setTimeout(480_000);
        const tag = makeTag('s6', testInfo);
        const author = `${tag}au`;
        const older = issue(1, 1, 2025);
        const newer = issue(1, 2, 2026);
        const v2025 = 'Vol. 1 No. 1 (2025)';
        const v2026 = 'Vol. 1 No. 2 (2026)';
        const {manager, context} = await seedJournal(ojsApi, tag, {
            extra: [user(author, 'Ada', 'Author', ['author'])],
            issues: [
                {...older, published: true, datePublished: '2025-03-01'},
                {...newer, published: true, datePublished: '2026-03-01'},
            ],
        });
        const olderId = context.issues[0].id;
        const [, coastal, harbour] = await Promise.all([
            article(ojsApi, tag, 'a', author, 'Tidal Patterns', older),
            article(ojsApi, tag, 'b', author, 'Coastal Winds', newer),
            article(ojsApi, tag, 'c', author, 'Harbour Lights', newer),
        ]);
        const {page, issues} = await managerPage(asUser, manager, tag);
        const {page: visitor, reader} = await visitorPage(browser, baseURL, tag);
        const screen = new PublishScreen(page, tag);
        const landing = new ArticleLandingPage(visitor, tag);
        /** "Tidal Patterns" on "Vol. 1 No. 1 (2025)"'s page, opened from "Archives" (the control). */
        const tidalOnOlder = async () => {
            await reader.gotoHome();
            await reader.pressHeader('Archives');
            await reader.summary(v2025).locator('a.title').click();
            await expect(reader.heading()).toHaveText(v2025);
            await expect(visitor).toHaveURL(new RegExp(`/issue/view/${olderId}$`));
            await expect(reader.articleLinks()).toHaveText(['Tidal Patterns']);
        };
        /** "Coastal Winds"'s workflow on "Title & Abstract": what each version's "Status:" reads. */
        const expectStatuses = async (first, second) => {
            await screen.gotoEditorial(coastal.submissionId);
            await screen.selectPage('Title & Abstract');
            await screen.expectVersion(2);
            await screen.expectPublicationStatus(second);
            await screen.chooseVersion(1);
            await screen.expectPublicationStatus(first);
        };
        /** The events of the open workflow's History. */
        const history = async () => {
            const log = new ActivityLogWindow(page, screen);
            await log.open();
            const events = (await log.historyLines()).map((l) => l.event);
            await log.close();
            return events;
        };

        // Given: "Coastal Winds"'s version 2, not published, made by the
        // request "Create New Version" sends, in the manager's session.
        await issues.goto('Back Issues');
        const created = await requestInSession(
            page,
            'POST',
            `submissions/${coastal.submissionId}/publications/${coastal.publicationId}/version`,
            {}
        );
        expect(created.status(), 'Create New Version answers 200').toBe(200);
        expect((await created.json()).version).toBe(2);

        // The pages before: "Coastal Winds" and "Harbour Lights" from the
        // current issue; "Items" 2.
        await tidalOnOlder();
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(v2026);
        const issueUrl = visitor.url();
        await reader.articleLink('Coastal Winds').click();
        await expect(landing.title()).toHaveText('Coastal Winds');
        const coastalUrl = visitor.url();
        await visitor.goto(issueUrl);
        await reader.articleLink('Harbour Lights').click();
        await expect(landing.title()).toHaveText('Harbour Lights');
        const harbourUrl = visitor.url();
        expect(harbourUrl).not.toBe(coastalUrl);
        await issues.goto('Back Issues');
        await expect(issues.items('Back Issues', v2026)).toHaveText('2');

        // "Unpublish Issue": the question; back in "Future Issues" with its
        // date kept (Rule 18).
        const unpublish = await issues.openQuestion('Back Issues', v2026, 'Unpublish Issue', TEXT.unpublishQuestion);
        await issues.answer(unpublish, 'OK', REQUEST.unpublish);
        await expect(issues.names('Back Issues')).toHaveText([v2025]);
        await issues.showTab('Future Issues');
        await expect(issues.names('Future Issues')).toHaveText([v2026]);
        let win = await issues.openManagement('Future Issues', v2026);
        const form = await win.openData();
        await expect(form.dateBox()).toHaveValue('2026-03-01');

        // The reader side: the article answers 404, no current issue, the
        // archive lists the other alone (Rules 18, 24, 25).
        await expectNotFoundPage(visitor, coastalUrl);
        await reader.gotoHome();
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(TEXT.noCurrentIssue);
        await reader.pressHeader('Archives');
        await expect(reader.summaryTitles()).toHaveText([v2025]);
        await tidalOnOlder();

        // The History (Side effects): the article has two versions, so the
        // unpublish reads in the version wording.
        await win.openTab('Table of Contents');
        await (await win.articleLink('Coastal Winds', 'Submission')).click();
        await screen.expectOpen(coastal.submissionId);
        const afterUnpublish = await history();
        expect(afterUnpublish).toContain('A version was removed from publication.');
        expect(afterUnpublish).toContain('A new version was scheduled for publication.');
        expect(afterUnpublish).not.toContain('A new version was published.');

        // A declined article: "Harbour Lights"'s workflow the same way. Its
        // version is "Scheduled" again, and neither stage entry offers
        // "Decline Submission" (Rule 16), the stages' other buttons and the
        // button's own later arrival the control.
        await issues.goto('Future Issues');
        win = await issues.openManagement('Future Issues', v2026);
        await (await win.articleLink('Harbour Lights', 'Submission')).click();
        await screen.expectOpen(harbour.submissionId);
        await screen.selectPage('Title & Abstract');
        await screen.expectPublicationStatus('Scheduled');
        const decline = screen.dialog().getByRole('button', {name: 'Decline Submission', exact: true});
        await screen.selectStage('Copyediting');
        await expect(screen.actionButton('Cancel Copyediting')).toBeVisible({timeout: 30_000});
        await expect(decline).toHaveCount(0);
        await screen.selectStage('Submission');
        await expect(screen.participantsHeading()).toBeVisible({timeout: 30_000});
        await expect(decline).toHaveCount(0);

        // "Unschedule", "Cancel Copyediting" back to the Submission stage,
        // then "Decline Submission", each email skipped: "Declined".
        await screen.selectPage('Title & Abstract');
        await screen.confirmTakeBack(await screen.openTakeBackDialog('Unschedule'), 'Unschedule');
        await screen.expectPublicationStatus('Unscheduled');
        const wizard = new DecisionWizardPage(page);
        const decide = async (stage, button, closing) => {
            await screen.selectStage(stage);
            await screen.actionButton(button).click({timeout: 30_000});
            await wizard.expectTitle(button);
            await wizard.skipEmail();
            await expect(wizard.skippedNotice()).toBeVisible({timeout: 30_000});
            await wizard.recordDecision(closing);
            await wizard.viewSubmissionSummary();
            await screen.expectOpen(harbour.submissionId);
        };
        await decide('Copyediting', 'Cancel Copyediting', 'Sent Back from Copyediting');
        await screen.expectStage('Submission');
        await decide('Submission', 'Decline Submission', 'Submission Declined');
        await screen.expectStage('Declined');

        // Published again: "Coastal Winds" opens, "Current" opens the issue,
        // which lists it alone; "Harbour Lights" stays 404 and "Items"
        // reads 1; "Coastal Winds" version 1 "Published", version 2
        // "Unpublished", and its History says so (Rules 16, 17, 18; Fields
        // "Items"; Side effects).
        await issues.goto('Future Issues');
        const publish = await issues.openPublish(v2026);
        await publish.mailBox().uncheck();
        await publish.ok();
        await visitor.goto(coastalUrl);
        await expect(landing.title()).toHaveText('Coastal Winds');
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(v2026);
        await expect(reader.articleLinks()).toHaveText(['Coastal Winds']);
        await expectNotFoundPage(visitor, harbourUrl);
        await issues.goto('Back Issues');
        await expect(issues.items('Back Issues', v2026)).toHaveText('1');
        await expectStatuses('Published', 'Unpublished');
        expect(await history()).toContain('A new version was published.');

        // "Remove" with a newer version waiting: the tab reads "No Items",
        // the page is offline, the workflow opens on version 2 (Rules 9, 12).
        await issues.goto('Back Issues');
        win = await issues.openManagement('Back Issues', v2026);
        const remove = await win.openRemove('Coastal Winds');
        await issues.answer(remove, 'OK', REQUEST.removeArticle);
        await expect(win.tocNoItems()).toBeVisible();
        await expect(win.articleRow('Coastal Winds')).toHaveCount(0);
        await expectNotFoundPage(visitor, coastalUrl);
        await expectStatuses('Unpublished', 'Unscheduled');

        // The waiting version published: the workflow opened afresh, the
        // confirmation window at once, no issue asked for (Rule 12).
        await screen.gotoEditorial(coastal.submissionId);
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion(2);
        await screen.pressPublishDirect();
        await screen.confirmPublishing('Publish');
        await expectStatuses('Unpublished', 'Published');
        await visitor.goto(coastalUrl);
        await expect(landing.title()).toHaveText('Coastal Winds');

        // "Delete": the question; the row is gone (Rule 19).
        await issues.goto('Back Issues');
        const del = await issues.openQuestion('Back Issues', v2026, 'Delete', TEXT.confirmDelete);
        await issues.answer(del, 'OK', REQUEST.deleteIssue);
        await expect(issues.names('Back Issues')).toHaveText([v2025]);

        // After the delete: the article is offline, its versions
        // "Unpublished" and "Unscheduled" (Rule 19). Its History is A12's.
        await expectNotFoundPage(visitor, coastalUrl);
        await expectStatuses('Unpublished', 'Unscheduled');

        // Control: "Tidal Patterns" stays on its issue's page (Rules 19, 25).
        await tidalOnOlder();
    });

    // The app's fault, stated in Rule 19: "Delete" on the current issue
    // leaves the journal with no current issue though another is published.
    // Enabled when the remaining published issue becomes the current one.
    test.fixme('S6: after "Delete" on the current issue, another published issue becomes the current one (Rule 19: none does; ci-triage "Found by the 3.5 build-out of U50")', async ({asUser, browser, baseURL, ojsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s6f', testInfo);
        const v2025 = 'Vol. 1 No. 1 (2025)';
        const v2026 = 'Vol. 1 No. 2 (2026)';
        const {manager} = await seedJournal(ojsApi, tag, {
            issues: [
                issue(1, 1, 2025, {published: true, datePublished: '2025-03-01'}),
                issue(1, 2, 2026, {published: true, datePublished: '2026-03-01'}),
            ],
        });
        const {issues} = await managerPage(asUser, manager, tag);
        const {page: visitor, reader} = await visitorPage(browser, baseURL, tag);

        // Control: the issue to be deleted is the current one.
        await reader.gotoHome();
        await expect(visitor.locator('.current_issue')).toContainText(v2026);
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(v2026);

        await issues.goto('Back Issues');
        const del = await issues.openQuestion('Back Issues', v2026, 'Delete', TEXT.confirmDelete);
        await issues.answer(del, 'OK', REQUEST.deleteIssue);
        await expect(issues.names('Back Issues')).toHaveText([v2025]);

        await reader.gotoHome();
        await expect(visitor.locator('.current_issue')).toContainText(v2025);
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(v2025);
        expect(await issues.rowActionNames('Back Issues', v2025)).not.toContain('Current Issue');
    });

    test('S7: who may open "Issues" and an unpublished issue\'s page', async ({asUser, browser, baseURL}) => {
        test.setTimeout(300_000);
        // The Journal Manager: the side menu's own "Issues", between "Editor
        // Dashboard" and "DOIs", and "Preview" (Actors rows 1, 2; S11's
        // control).
        const {page, issues} = await managerPage(asUser, 'manager.maya', PK);
        await issues.gotoDashboard();
        await expect(issues.issuesEntry()).toHaveCount(1);
        const names = await issues.sideMenuNames();
        const at = names.indexOf('Issues');
        expect(names.slice(at - 1, at + 2)).toEqual(['Editor Dashboard', 'Issues', 'DOIs']);
        await issues.openFromSideMenu();
        const issuesUrl = page.url();
        const preview = await issues.openInNewTab('Future Issues', PK_FUTURE, 'Preview');
        const previewReader = new IssueReader(preview, PK);
        await expect(previewReader.heading()).toHaveText(PK_FUTURE);
        await expect(previewReader.previewNotice()).toHaveText(TEXT.preview);
        const previewUrl = preview.url();
        await preview.close();

        // The Section Editor and the Copyeditor: no "Issues" entry, the
        // page refused, the preview open (Actors rows 1, 2; Rule 22).
        for (const username of ['sectioneditor.ana', 'copyeditor.carla']) {
            const {page: p, issues: menu} = await managerPage(asUser, username, PK);
            const r = new IssueReader(p, PK);
            await menu.gotoDashboard();
            // The same read finds the menu's entries ("Editor Dashboard")
            // and no entry opening the Issues page.
            await expect(menu.sideMenuEntry('Editor Dashboard')).toHaveCount(1);
            await expect(menu.issuesEntry()).toHaveCount(0);
            await expect(menu.sideMenuEntry('Issues')).toHaveCount(0);
            await p.goto(issuesUrl);
            await r.expectDenied();
            await expect(menu.grid('Future Issues')).toHaveCount(0);
            await p.goto(previewUrl);
            await expect(r.heading()).toHaveText(PK_FUTURE);
            await expect(r.previewNotice()).toHaveText(TEXT.preview);
        }

        // The Section Editor's "Issues" under "Statistics" opens the issue
        // statistics, not the Issues page (Actors row 1).
        const {page: ana, issues: anaMenu} = await managerPage(asUser, 'sectioneditor.ana', PK);
        await anaMenu.gotoDashboard();
        await anaMenu.openStatisticsIssues();
        await expect(ana.getByRole('heading', {level: 1})).toHaveText('Issues');
        await expect(ana.locator('.pkpStats')).toBeVisible();
        await expect(anaMenu.grid('Future Issues')).toHaveCount(0);

        // The Author and the Reader: both refused (Actors rows 1, 2).
        for (const username of ['author.alex', 'reader.rosa']) {
            const p = await (await asUser(username)).newPage();
            const r = new IssueReader(p, PK);
            await p.goto(issuesUrl);
            await r.expectDenied();
            await p.goto(previewUrl);
            await r.expectDenied();
            await expect(r.toc()).toHaveCount(0);
        }

        // The Reader at an address that names no issue: the access-denied
        // page, with "Invalid issue requested!" replacing its usual sentence
        // (Rule 21). The usual sentence is read first, the same way, on the
        // page the "Issues" address gives the Reader (the positive control).
        // The page's heading and breadcrumb are not read: they are U08's A3.
        const rosa = new IssueReader(await (await asUser('reader.rosa')).newPage(), PK);
        const usualSentence = rosa.page.locator('.pkp_structure_main').getByText(TEXT.roleDenied, {exact: true});
        await rosa.page.goto(issuesUrl);
        await rosa.expectDenied();
        await expect(usualSentence).toHaveCount(1);
        await rosa.page.goto(rosa.issueUrl(999999));
        await rosa.expectDenied(TEXT.invalidIssue);
        await expect(usualSentence).toHaveCount(0);
        await expect(rosa.toc()).toHaveCount(0);

        // Signed out: the Login page, for an address naming no issue too
        // (Actors rows 1, 2; Rule 21).
        const {page: visitor, reader} = await visitorPage(browser, baseURL, PK);
        await expectLoginPage(visitor, issuesUrl);
        await expectLoginPage(visitor, previewUrl);
        await expectLoginPage(visitor, reader.issueUrl(999999));

        // Control: everyone's "Current" opens the published issue, and so
        // does the journal's address followed by "issue/current" (Actors
        // row 3; Rule 24; S11's control).
        for (const username of ['manager.maya', 'sectioneditor.ana', 'copyeditor.carla', 'author.alex', 'reader.rosa']) {
            const p = await (await asUser(username)).newPage();
            const r = new IssueReader(p, PK);
            await r.gotoHome();
            await r.pressHeader('Current');
            await expect(r.heading()).toHaveText(PK_PUBLISHED);
        }
        await reader.gotoHome();
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(PK_PUBLISHED);
        await reader.goto('issue/current');
        await expect(reader.heading()).toHaveText(PK_PUBLISHED);
    });

    test('S8: a journal that requires subscriptions', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        const author = `${tag}au`;
        const first = issue(1, 1, 2026);
        const {manager} = await seedJournal(ojsApi, tag, {
            extra: [user(author, 'Ada', 'Author', ['author'])],
            publishingMode: 'subscription',
            issues: [first],
        });
        await article(ojsApi, tag, 'a', author, 'Tidal Patterns', first);
        const {issues} = await managerPage(asUser, manager, tag);
        const name = 'Vol. 1 No. 1 (2026)';

        // The window's tabs gain "Access" (Rule 5; Settings 1).
        await issues.goto('Future Issues');
        let win = await issues.openManagement('Future Issues', name);
        await expect(win.dialog.getByRole('tab')).toHaveText(['Table of Contents', 'Issue Data', 'Issue Galleys', 'Access']);

        // "Access": "Subscription", "Open access date", "Save" (Fields; Rule 3).
        let access = await win.openAccess();
        await expect(access.locator('select#accessStatus option:checked')).toHaveText('Subscription');
        await expect(access.getByText('Open access date', {exact: true})).toBeVisible();
        await expect(access.locator('input[name="openAccessDate-removed"]')).toBeVisible();
        await expect(access.getByRole('link', {name: 'Cancel', exact: true})).toBeVisible();
        await expect(access.getByRole('button', {name: 'Save', exact: true})).toBeVisible();

        // "Open Access" on the article's row, ticked and kept (Rule 13).
        await win.openTab('Table of Contents');
        await expect(win.tocColumns()).toHaveText(['Title', 'Open Access']);
        await expect(win.openAccessBox('Tidal Patterns')).not.toBeChecked();
        const ticked = await win.tickOpenAccess('Tidal Patterns');
        expect(ticked.ok()).toBe(true);
        await win.close();
        win = await issues.openManagement('Future Issues', name);
        await expect(win.openAccessBox('Tidal Patterns')).toBeChecked();

        // "Access status" changed: "Save" closes the window; reopened, the
        // status is kept and the "Open Access" column is gone (Fields, the
        // "Table of Contents" and "Access" tabs).
        access = await win.openAccess();
        await access.locator('select#accessStatus').selectOption({label: 'Open access'});
        await win.saveAccess(access);
        win = await issues.openManagement('Future Issues', name);
        await expect(win.articleRow('Tidal Patterns')).toHaveCount(1);
        await expect(win.tocColumns()).toHaveText(['Title']);
        await expect(win.openAccessBox('Tidal Patterns')).toHaveCount(0);
        access = await win.openAccess();
        await expect(access.locator('select#accessStatus option:checked')).toHaveText('Open access');
        await win.close();

        // A new issue is born "Subscription" (Rule 3; Settings 1).
        const {dialog, form} = await issues.openCreate();
        await form.volumeBox().fill('1');
        await form.numberBox().fill('2');
        await form.yearBox().fill('2026');
        await form.showBox('Title').uncheck();
        await form.save();
        await expect(dialog).toHaveCount(0);
        await expect(issues.names('Future Issues')).toHaveText([name, 'Vol. 1 No. 2 (2026)']);
        win = await issues.openManagement('Future Issues', 'Vol. 1 No. 2 (2026)');
        access = await win.openAccess();
        await expect(access.locator('select#accessStatus option:checked')).toHaveText('Subscription');
    });

    test('S10: registered readers only, with the PDF reader off', async ({browser, baseURL, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s10', testInfo);
        const readerUser = `${tag}rd`;
        await seedJournal(ojsApi, tag, {
            extra: [user(readerUser, 'Rhea', 'Reader', ['reader'])],
            restrictArticleAccess: true,
            plugins: {pdfjsviewerplugin: {enabled: false}},
            issues: [issue(1, 1, 2026, {published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]})],
        });
        const name = 'Vol. 1 No. 1 (2026)';
        const {page: visitor, reader} = await visitorPage(browser, baseURL, tag);

        // Signed out: the page opens with "PDF"; "PDF" opens the Login page
        // (Settings bullet 3).
        await reader.gotoHome();
        await reader.pressHeader('Current');
        await expect(reader.heading()).toHaveText(name);
        await expect(reader.galleyLinks()).toHaveText(['PDF']);
        await reader.galleyLink('PDF').click();
        await expect(visitor).toHaveURL(/\/login(\?|$)/);
        await expect(visitor.locator('input#username')).toBeVisible();

        // Signed in there as the Reader: "PDF" downloads instead of opening
        // the reader (Actors row 4; Settings bullets 3, 5).
        // The Login page sends the Reader on to the galley's address, which
        // may start the download itself; either way the Reader is signed in.
        const downloaded = visitor.waitForEvent('download', {timeout: 30_000}).catch(() => null);
        await new LoginPage(visitor).submitCredentials(readerUser, `${readerUser}${readerUser}`);
        await Promise.race([
            downloaded,
            visitor.waitForURL((u) => !/\/login/.test(u.pathname), {waitUntil: 'commit', timeout: 30_000}),
        ]);
        await reader.gotoHome();
        await reader.pressHeader('Current');
        await expect(reader.galleyLinks()).toHaveText(['PDF']);
        const {download} = await captureDownload(visitor, () => reader.galleyLink('PDF').click());
        expect(download.suggestedFilename()).toMatch(/\.pdf$/);
        await expect(reader.heading()).toHaveText(name);
        await expect(new GalleyReaderPage(visitor).bar()).toHaveCount(0);
    });
});
