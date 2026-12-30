// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U42-citations-and-references.spec.js
 *
 * Citations & references — OJS suite, one test per canonical scenario
 * (S1–S9).
 * Spec: lines/stable-3_5_0/docs/specs/U42-citations-and-references.md
 *
 * Deliberately NOT covered, by register ID (a 🐞 is never asserted as the
 * contract; the spec's Coverage section is the record of everything else
 * left out): A24, A30, A32.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. S1–S3 run on publicknowledge on their own scratch
 * submissions (a unique tag, M5); S1's submitter and the mailbox control's
 * recipient are throwaway accounts made on a scratch journal of their own,
 * so the mailbox read is scoped to an address nobody else writes to (A8).
 * S4–S9 run on scratch journals with throwaway accounts, as footnote s
 * says. S4 changes the References setting on the Settings screen because
 * that screen is what the scenario tests. A link of a published page is
 * pressed with example.org stubbed in the page's own context (the browser
 * is not behind the install's dead proxy), and only the address it opens
 * is read.
 *
 * Every absence is read settled and paired with a positive control taken
 * the same way (M4, M6). Waits are web-first or bounded by the screen's own
 * API answer (A5). Everything runs in the parallel `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    CITATIONS_TEXT: TEXT,
    ReferencesPage,
    WizardCitations,
    ReferencesSettings,
    landingReferences,
    expectTopToBottom,
    expectNothingAsked,
    questionWindow,
    expectItalic,
    expectLowered,
    opensInSameTab,
} = require('../../../../shared/playwright/pages/CitationsPages.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {
    ReviewerAssignmentsPage,
    ReviewWizardPage,
} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {PublicationScreen} = require('../pages/PublicationMetadataPages.js');
const {PublishScreen, ReaderArticle} = require('../pages/PublishSchedulePages.js');
const {SubmissionWizardPage} = require('../pages/SubmissionWizardPage.js');

const JOURNAL = 'publicknowledge';
const MANAGER = 'manager.maya';
const AUTHOR = 'author.alex';
const SECTION_EDITOR = 'sectioneditor.ana';
/** The seeded accounts' names, as the Activity Log's "User" column shows them. */
const MANAGER_NAME = 'Maya Manager';
const SECTION_EDITOR_NAME = 'Ana Section Editor';
/** The wizard's steps, in order. */
const STEPS = ['Details', 'Upload Files', 'Contributors', 'For the Editors', 'Review'];
/** "Details"' fields, top to bottom, at the install defaults. */
const DETAILS_FIELDS = ['Title', 'Keywords', 'Abstract', 'References'];
/** Scenarios 6 and 7: a dataset cited as a reference. */
const DATASET = 'Ocean temperature records 2024 https://doi.org/10.1234/data';

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u42${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/** Seed a scratch journal with a throwaway manager and author, more accounts as `[key, given name, role]`, and any context keys. */
async function seedJournal(ojsApi, tag, {more = [], ...context} = {}) {
    const accounts = [['mg', 'Mona', 'manager'], ['au', 'Ada', 'author'], ...more];
    await ojsApi.createContext({
        tag,
        users: accounts.map(([key, givenName, role]) => user(`${tag}${key}`, givenName, 'Tester', [role])),
        ...context,
    });
    return Object.fromEntries(accounts.map(([key]) => [key, `${tag}${key}`]));
}

/** A page as `username`, with a browser-dialog recorder and the workflow frame of `contextPath`. */
async function pageAs(asUser, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    return {page, dialogs: recordBrowserDialogs(page), frame: new WorkflowPage(page, contextPath)};
}

/** Open a submission's workflow (editorial, or the Author's view) and its "References" page. */
async function openReferences({page, frame}, submissionId, {author = false} = {}) {
    await (author ? frame.gotoAuthor(submissionId) : frame.gotoEditorial(submissionId));
    const refs = new ReferencesPage(page, frame);
    await refs.open();
    return refs;
}

/** A draft open in the wizard, as `page`'s account, on the step the wizard opens it at. */
async function openWizard(page, contextPath, submissionId, step = 'Details') {
    const wizard = new SubmissionWizardPage(page, contextPath);
    await wizard.goto(submissionId);
    await wizard.expectStep(step);
    return {wizard, cit: new WizardCitations(page), submissionId};
}

/** Leave "Details" with the References box changed: "Continue" saves the step at once (Rule 8). */
async function continueSaving({wizard, submissionId}) {
    const saved = wizard.armFieldSave(submissionId, 'citationsRaw');
    await wizard.continueTo('Upload Files');
    expect((await saved).ok(), 'the step\'s save of the references').toBe(true);
}

/** "Continue" on each step from `from` until "Review", its check over. */
async function continueToReview({wizard, submissionId}, from = 'Details') {
    for (const step of STEPS.slice(STEPS.indexOf(from) + 1, -1)) {
        await wizard.continueTo(step);
    }
    await wizard.continueToReview(submissionId);
    await expect(wizard.checkingOverlay()).toHaveCount(0, {timeout: 30_000});
}

/** An article's landing page as a reader opens it: loaded, its "References" block to read. */
async function openLanding(page, contextPath, submissionId, title) {
    const article = new ReaderArticle(page, contextPath);
    await article.expectLive(article.url(submissionId), title);
    return landingReferences(page);
}

/** The page has no "References" block: no heading and no section (read on the loaded page). */
async function expectNoReferencesBlock(page) {
    await expect(landingReferences(page).block).toHaveCount(0);
    await expect(page.getByRole('heading', {name: 'References'})).toHaveCount(0);
}

/** The names under "User" of the open workflow's "Submission metadata updated" lines, newest first. */
async function metadataUpdatedBy({page, frame}) {
    const log = new ActivityLogWindow(page, frame);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return {
        users: lines.filter((line) => line.event === TEXT.logEvent).map((line) => line.user),
        events: lines.map((line) => line.event),
    };
}

test.describe('citations and references', () => {
    test('S1: maintain the reference list', {tag: '@smoke'}, async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const author = `${tag}au`;
        const spare = `${tag}x`;
        await ojsApi.createContext({
            tag,
            users: [user(author, 'Ada', 'Author', ['author']), user(spare, 'Xena', 'Spare', ['author'])],
        });
        const [{submissionId}, control] = await Promise.all([
            ojsApi.createSubmission({tag, context: JOURNAL, submitter: author, title: `Submission ${tag}`}),
            ojsApi.createSubmission({tag: `${tag}c`, context: JOURNAL, submitter: spare, title: `Submission ${tag}c`}),
        ]);

        const manager = await pageAs(asUser, MANAGER, JOURNAL);
        const {frame} = manager;
        const refs = await openReferences(manager, submissionId);

        // "References": the heading, the box, empty (the control) and with
        // no required mark, its help text, and "Save" (Rule 3).
        await expect(frame.heading()).toHaveText('Publication: References');
        await expect(refs.labelledBox()).toBeVisible();
        await refs.expectLines([]);
        await expect(refs.requiredMark()).toHaveCount(0);
        await expect(refs.help()).toBeVisible();
        await expect(refs.saveButton()).toBeEnabled();

        // Several lines at once: "Saving", then "Saved"; the box shows the
        // list as stored (Rule 4).
        await refs.fill([
            'Alpha  study  2020',
            '',
            '  Beta trial 2021  ',
            'Gamma report 2022',
            'Beta trial 2021',
            'Delta notes C:\\data',
        ]);
        await refs.save({readSaving: true});
        await refs.expectLines([
            'Alpha study 2020',
            'Beta trial 2021',
            'Gamma report 2022',
            'Beta trial 2021',
            'Delta notes C:data',
        ]);

        // Change, move, remove and add: the list as edited, still there
        // after another page (Rule 5).
        const FOUR = ['Gamma report 2022', 'Alpha study 2020, revised', 'Beta trial 2021', 'Epsilon note 2024'];
        await refs.fill(FOUR);
        await refs.save();
        await refs.leaveAndReopen();
        await refs.expectLines(FOUR);

        // A "Save" with nothing changed (Rule 4).
        await refs.save();
        await refs.expectLines(FOUR);

        // Text typed and not saved: gone after another page, and after the
        // workflow screen is closed, without a question (Fields &
        // validation, last paragraph).
        await refs.typeLastLine('Zeta draft 2025');
        await refs.leaveAndReopen();
        await expectNothingAsked(manager.page, manager.dialogs);
        await refs.expectLines(FOUR);
        await refs.typeLastLine('Zeta draft 2025');
        await frame.close();
        await expectNothingAsked(manager.page, manager.dialogs);
        await openReferences(manager, submissionId);
        await refs.expectLines(FOUR);

        // The Author's read-only page: the same box and list, "Save" grayed
        // out, before and after typing (Rule 7); the control: the manager's
        // "Save" above, read the same way.
        const own = await openReferences(await pageAs(asUser, author, JOURNAL), submissionId, {author: true});
        await own.expectLines(FOUR);
        await expect(own.saveButton()).toBeDisabled();
        await own.typeLastLine('Zeta draft 2025');
        await expect(own.saveButton()).toBeDisabled();

        // Emptying the box: no confirmation, "Saved", and the list is gone
        // (Rule 5).
        await openReferences(manager, submissionId);
        await refs.expectLines(FOUR);
        await refs.fill([]);
        await refs.save();
        await expectNothingAsked(manager.page, manager.dialogs);
        await refs.leaveAndReopen();
        await refs.expectLines([]);

        // The Activity Log: one line for each of the four presses of
        // "Save", none of them saying what changed: no line names a
        // reference (Side effects bullet 1).
        const log = await metadataUpdatedBy(manager);
        expect(log.users.filter((name) => name === MANAGER_NAME)).toHaveLength(4);
        expect(log.events.filter((event) => /study|trial|report|note|draft|reference/i.test(event))).toEqual([]);

        // No email about the references: the submitter's address holds
        // nothing, once the manager's "Notify" to the spare, sent the same
        // way, has arrived (Side effects bullet 2).
        const notify = new PublicationScreen(manager.page, JOURNAL);
        await notify.gotoWorkflow(control.submissionId);
        await notify.openStage('Submission');
        await notify.notifyParticipant('Xena Spare', `<p>Control ${tag}</p>`);
        await pkpMail.expectNone({
            to: mailOf(author),
            afterControl: {to: mailOf(spare), contains: `Control ${tag}`},
        });
    });

    test('S2: type references while submitting', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const draft = (key, extra = {}) =>
            ojsApi.createSubmission({
                tag: `${tag}${key}`,
                context: JOURNAL,
                submitter: AUTHOR,
                title: `Submission ${tag}${key}`,
                submitted: false,
                files: [{file: 'article.pdf'}],
                ...extra,
            });
        const [first, second] = await Promise.all([
            draft('a'),
            draft('b', {participants: [{username: SECTION_EDITOR, role: 'sectionEditor'}]}),
        ]);
        const authorPage = await (await asUser(AUTHOR)).newPage();
        const manager = await pageAs(asUser, MANAGER, JOURNAL);

        const theFirst = async () => {
            // The "Details" step: the box after the title, keywords and
            // abstract, with its help text, not required; no "Back" (Rule
            // 8), which the next step has.
            const open = await openWizard(authorPage, JOURNAL, first.submissionId);
            const {wizard, cit} = open;
            await cit.expectStepFields(DETAILS_FIELDS);
            await expect(cit.referencesHelp()).toBeVisible();
            await expect(cit.referencesRequiredMark()).toHaveCount(0);
            await expect(wizard.continueButton()).toBeVisible();
            await expect(wizard.backButton()).toHaveCount(0);
            await wizard.continueTo('Upload Files');
            await expect(wizard.backButton()).toBeVisible();

            // An empty box on "Review" (Rule 8).
            await continueToReview(open, 'Upload Files');
            await cit.expectReviewReferences([]);

            // A repeated line: saved by "Continue", listed on "Review"
            // with the repeat kept (Rules 4, 8).
            const THREE = ['Beta trial 2021', 'Alpha study 2020', 'Beta trial 2021'];
            await wizard.gotoStep('Details');
            await cit.fill(THREE);
            await continueSaving(open);
            await continueToReview(open, 'Upload Files');
            await cit.expectReviewReferences(THREE);

            // "Save for Later", then the draft opened again, on "Review"
            // (Rule 8).
            await wizard.gotoStep('Details');
            await cit.typeLastLine('Delta paper 2023');
            await wizard.saveForLater();
            await openWizard(authorPage, JOURNAL, first.submissionId, 'Review');
            await cit.expectReviewReferences([...THREE, 'Delta paper 2023']);

            // The step rail to "Review": the line listed with single
            // spaces, while the box keeps it as typed; then "Submit" ›
            // "Submit" (Rule 8).
            await wizard.gotoStep('Details');
            const typed = [...THREE, 'Epsilon   note   2024'];
            const stored = [...THREE, 'Epsilon note 2024'];
            await cit.fill(typed);
            const saved = wizard.armFieldSave(first.submissionId, 'citationsRaw');
            await wizard.gotoStep('Review');
            expect((await saved).ok(), 'the step rail\'s save of the references').toBe(true);
            await cit.expectReviewReferences(stored);
            await wizard.gotoStep('Details');
            await cit.expectLines(typed);
            await wizard.gotoStep('Review');
            await cit.expectReviewReferences(stored);
            await wizard.submitAndConfirm();
            return stored;
        };

        const theSecond = async () => {
            // The Journal Manager in the wizard, from the dashboard's
            // "Complete submission": the abstract and the box changed
            // together, both saved by "Continue"; then "Details" left
            // unchanged (Actors row 3).
            const dash = new EditorialDashboardPage(manager.page, JOURNAL);
            const row = await dash.rowInView('initial-review', `${tag}b`);
            await dash.completeSubmissionButton(row).click();
            const wizard = new SubmissionWizardPage(manager.page, JOURNAL);
            const cit = new WizardCitations(manager.page);
            await wizard.expectLoaded();
            await wizard.expectStep('Details');
            await wizard.fillRichText('titleAbstract-abstract-control-en', 'A study of tides.');
            await cit.fill(['Gamma report 2022']);
            const abstractSaved = wizard.armFieldSave(second.submissionId, 'abstract');
            await continueSaving({wizard, submissionId: second.submissionId});
            expect((await abstractSaved).ok(), 'the step\'s save of the abstract').toBe(true);
            await wizard.gotoStep('Details');
            await wizard.continueTo('Upload Files');

            // The assigned Section Editor in the wizard (Actors row 3).
            const sectionPage = await (await asUser(SECTION_EDITOR)).newPage();
            const section = await openWizard(sectionPage, JOURNAL, second.submissionId);
            await section.cit.expectLines(['Gamma report 2022']);
            await section.cit.typeLastLine('Delta paper 2023');
            await continueSaving(section);
        };

        // The two drafts are apart from each other: side by side.
        const [stored] = await Promise.all([theFirst(), theSecond()]);

        // The Journal Manager's list of the first, and the control: the
        // four lines and no other (Rules 1, 4, 5, 8). Beside it the Author
        // completes the second.
        await Promise.all([
            (async () => {
                const refs = await openReferences(manager, first.submissionId);
                await refs.expectLines(stored);
            })(),
            (async () => {
                const open = await openWizard(authorPage, JOURNAL, second.submissionId);
                await continueToReview(open);
                await open.cit.expectReviewReferences(['Gamma report 2022', 'Delta paper 2023']);
                await open.wizard.submitAndConfirm();
            })(),
        ]);

        // The second's Activity Log: two lines for the Journal Manager's
        // one changed step, none for the unchanged one, one for the
        // Section Editor's (Side effects bullet 1).
        await manager.frame.gotoEditorial(second.submissionId);
        const {users} = await metadataUpdatedBy(manager);
        expect(users.filter((name) => name === MANAGER_NAME)).toHaveLength(2);
        expect(users.filter((name) => name === SECTION_EDITOR_NAME)).toHaveLength(1);
    });

    test('S3: read a published item\'s references', async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const title = (key) => `Submission ${tag}${key}`;
        const published = (key, citationsRaw) =>
            ojsApi.createSubmission({
                tag: `${tag}${key}`,
                context: JOURNAL,
                submitter: AUTHOR,
                title: title(key),
                published: true,
                ...(citationsRaw ? {citationsRaw} : {}),
            });
        const LINKS = [
            'Kappa survey 2018 https://example.org/kappa.',
            'Mu letter 2012 https://example.org/why? yes',
            'Quote study 2013 https://example.org/a"b',
            'Lambda note 2011 https://example.org/kilo\'s-page',
            'Nu report 2014 HTTPS://example.org/up',
            'Xi report 2015 https://exämple.org/x',
        ];
        const HTML = [
            'Omicron review 2016, <em>Nature</em>',
            'Rho <span>study</span> of H<sub>2</sub>O 2017',
            '<script>var k2=1;</script>Script report 2018',
            'See <a href="https://example.org/one">one</a> and https://example.org/two',
        ];
        const [first, second, third, fourth] = await Promise.all([
            published('a', ['Zulu report 2019', 'Alpha study 2020 https://example.org/alpha']),
            published('b'),
            published('c', LINKS),
            published('d', HTML),
        ]);
        const READER = `${JOURNAL}/en`;
        await page.context().route(/^https:\/\/example\.org\//, (route) =>
            route.fulfill({status: 200, contentType: 'text/html', body: '<html><body>example.org</body></html>'})
        );

        // The "References" block and its linked address, in the same tab
        // (Rules 10, 10a).
        let refs = await openLanding(page, READER, first.submissionId, title('a'));
        await expect(refs.heading).toBeVisible();
        await expect(refs.paragraphs).toHaveText(['Zulu report 2019', 'Alpha study 2020 https://example.org/alpha']);
        const alpha = refs.paragraphs.nth(1).getByRole('link');
        await expect(alpha).toHaveText(['https://example.org/alpha']);
        await opensInSameTab(page, alpha, 'https://example.org/alpha');

        // Control: the page with no references has no block (Rule 10).
        await openLanding(page, READER, second.submissionId, title('b'));
        await expectNoReferencesBlock(page);

        // The third item: every reference as written; where each link ends
        // and what it opens; the two addresses that stay plain (Rule 10a).
        refs = await openLanding(page, READER, third.submissionId, title('c'));
        await expect(refs.paragraphs).toHaveText(LINKS);
        const linkOf = (index) => refs.paragraphs.nth(index).getByRole('link');
        for (const [index, text, address] of /** @type {Array<[number, string, string]>} */ ([
            [0, 'https://example.org/kappa', 'https://example.org/kappa'],
            [1, 'https://example.org/why?', 'https://example.org/why?'],
            [2, 'https://example.org/a"b', 'https://example.org/a'],
            [3, 'https://example.org/kilo\'s-page', 'https://example.org/kilo\'s-page'],
        ])) {
            await expect(linkOf(index)).toHaveText([text]);
            await opensInSameTab(page, linkOf(index), address);
        }
        await expect(linkOf(4)).toHaveCount(0);
        await expect(linkOf(5)).toHaveCount(0);

        // HTML in a reference: the allowed tags work, the others go, their
        // content kept, a script with what it holds (Rule 10b).
        refs = await openLanding(page, READER, fourth.submissionId, title('d'));
        await expect(refs.paragraphs).toHaveText([
            'Omicron review 2016, Nature',
            'Rho study of H2O 2017',
            'Script report 2018',
            'See one and https://example.org/two',
        ]);
        await expect(refs.paragraphs.nth(0).locator('em')).toHaveText(['Nature']);
        await expectItalic(refs.paragraphs.nth(0).locator('em'));
        await expect(refs.paragraphs.nth(1).locator('sub')).toHaveText(['2']);
        await expectLowered(refs.paragraphs.nth(1).locator('sub'));

        // A reference's own link stays, and no other address in it becomes
        // one (Rule 10b).
        const one = refs.paragraphs.nth(3).getByRole('link');
        await expect(one).toHaveText(['one']);
        await opensInSameTab(page, one, 'https://example.org/one');

        // The tags in the workflow, as typed (Rule 10b).
        const manager = await pageAs(asUser, MANAGER, JOURNAL);
        const box = await openReferences(manager, fourth.submissionId);
        await box.expectLines(HTML);

        // A reference added after publication: the line above the box,
        // "Saved", and the reference third on the page's next load (Rules
        // 3, 10).
        await openReferences(manager, first.submissionId);
        await expectTopToBottom([box.publishedWarning(), box.box()]);
        await box.typeLastLine('Beta trial 2021');
        await box.save();
        refs = await openLanding(page, READER, first.submissionId, title('a'));
        await expect(refs.paragraphs).toHaveText([
            'Zulu report 2019',
            'Alpha study 2020 https://example.org/alpha',
            'Beta trial 2021',
        ]);
    });

    test('S4: the journal\'s References setting', async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const people = await seedJournal(ojsApi, tag, {
            more: [['ed', 'Edda', 'editor'], ['pe', 'Petra', 'productionEditor']],
        });
        const pubTitle = `Submission ${tag}p`;
        const [pub, draft] = await Promise.all([
            ojsApi.createSubmission({
                tag: `${tag}p`,
                context: tag,
                submitter: people.au,
                title: pubTitle,
                citationsRaw: 'Alpha study 2020',
                published: true,
            }),
            ojsApi.createSubmission({
                tag: `${tag}d`,
                context: tag,
                submitter: people.au,
                title: `Submission ${tag}d`,
                submitted: false,
                files: [{file: 'article.pdf'}],
            }),
        ]);

        const manager = await pageAs(asUser, people.mg, tag);
        const settings = new ReferencesSettings((await pageAs(asUser, people.mg, tag)).page, tag);
        const authorPage = await (await asUser(people.au)).newPage();
        /** The pages the published submission's Publication area lists. */
        const publicationPages = async () => {
            await manager.frame.gotoEditorial(pub.submissionId);
            return await manager.frame.publicationPages();
        };
        /** The Author's "Details" step has the title, keywords and abstract, and no References box. */
        const expectNoBox = async () => {
            const {cit} = await openWizard(authorPage, tag, draft.submissionId);
            await cit.expectStepFields(DETAILS_FIELDS.slice(0, 3));
            await expect(cit.referencesBox()).toHaveCount(0);
        };

        // Control: before the first change the Author's step has the box,
        // not required, and the Publication area lists "References" (Rules
        // 2, 8).
        const [pagesBefore] = await Promise.all([
            publicationPages(),
            (async () => {
                const {cit} = await openWizard(authorPage, tag, draft.submissionId);
                await cit.expectStepFields(DETAILS_FIELDS);
                await expect(cit.referencesRequiredMark()).toHaveCount(0);
            })(),
        ]);
        expect(pagesBefore).toContain('References');

        // "Do not request…": no box in the wizard, the workflow's page
        // stays (Rule 2; Settings bullet 1).
        await settings.open();
        await settings.expectLevel('ask');
        await settings.saveLevel('doNotRequest');
        const [pagesNotRequested] = await Promise.all([publicationPages(), expectNoBox()]);
        expect(pagesNotRequested).toEqual(pagesBefore);

        // Switched off: no page either, while the published item's page
        // keeps its block (Rules 2, 10).
        await settings.saveLevel('off');
        await settings.expectLevel('off');
        const [pagesOff] = await Promise.all([
            publicationPages(),
            expectNoBox(),
            (async () => {
                const refs = await openLanding(page, tag, pub.submissionId, pubTitle);
                await expect(refs.heading).toBeVisible();
                await expect(refs.paragraphs).toHaveText(['Alpha study 2020']);
            })(),
        ]);
        expect(pagesOff).toEqual(pagesBefore.filter((label) => label !== 'References'));

        // "Require…": the page is back with its list (Rule 2).
        await settings.saveLevel('require');
        const refs = new ReferencesPage(manager.page, manager.frame);
        const required = async () => {
            // Marked required; empty, it stops the submission on "Review",
            // the message above "References" and "Submit" grayed out
            // (Rule 8).
            const open = await openWizard(authorPage, tag, draft.submissionId);
            const {wizard, cit} = open;
            await cit.expectStepFields(DETAILS_FIELDS);
            await expect(cit.referencesRequiredMark()).toBeVisible();
            await cit.expectLines([]);
            await expect(cit.referencesError()).toHaveCount(0);
            await continueToReview(open);
            await cit.expectReviewReferences([]);
            await expect(cit.reviewWarnings()).toHaveText([TEXT.required]);
            await expectTopToBottom([
                cit.reviewWarnings(),
                cit.reviewItem().getByRole('heading', {name: 'References', exact: true}),
            ]);
            await expect(wizard.submitButton()).toBeDisabled();

            // The refused box (Rule 8).
            await wizard.gotoStep('Details');
            await expect(cit.referencesError()).toHaveText(TEXT.required);

            // The box filled: the submission completes (Rule 8).
            await cit.fill(['Gamma report 2022']);
            await continueSaving(open);
            await continueToReview(open, 'Upload Files');
            await cit.expectReviewReferences(['Gamma report 2022']);
            await expect(cit.reviewWarnings()).toHaveCount(0);
            await wizard.submitAndConfirm();
        };
        await Promise.all([
            (async () => {
                expect(await publicationPages()).toEqual(pagesBefore);
                await refs.open();
                await refs.expectLines(['Alpha study 2020']);
            })(),
            required(),
        ]);

        // The workflow's page at "Require…": the new submission's list, no
        // required mark, and an empty box is saved (Rules 5, 8).
        await openReferences(manager, draft.submissionId);
        await refs.expectLines(['Gamma report 2022']);
        await expect(refs.requiredMark()).toHaveCount(0);
        await refs.fill([]);
        await refs.save();
        await refs.expectLines([]);

        // An Editor and a Production Editor save the setting (Actors row
        // 6): the choice is still there on a new load.
        for (const [username, level] of /** @type {Array<[string, 'doNotRequest' | 'ask']>} */ ([
            [people.ed, 'doNotRequest'],
            [people.pe, 'ask'],
        ])) {
            const own = new ReferencesSettings((await pageAs(asUser, username, tag)).page, tag);
            await own.open();
            await own.saveLevel(level);
            await own.open();
            await own.expectLevel(level);
        }
    });

    test('S5: no metadata lookup: a reference is its text alone', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const people = await seedJournal(ojsApi, tag);
        const FIRST = 'Alpha study 2020. https://doi.org/10.1234/abcd';
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: people.au,
            title: `Submission ${tag}s`,
            citationsRaw: FIRST,
        });
        const manager = await pageAs(asUser, people.mg, tag);
        const settingsPage = (await pageAs(asUser, people.mg, tag)).page;

        await Promise.all([
            // The "Metadata" settings: the box, ticked with "Ask…" (the
            // control), its three choices, and nothing about looking
            // references up (Rule 6; Settings bullet 1).
            (async () => {
                const settings = new ReferencesSettings(settingsPage, tag);
                await settings.open();
                await settings.expectLevel('ask');
                await settings.expectOnlyTheLevels();
            })(),
            // The "References" page: under the version and publishing
            // controls the box with the reference whole and "Save", and
            // nothing else (Rules 3, 6).
            (async () => {
                const refs = await openReferences(manager, submissionId);
                await expectTopToBottom([manager.frame.controlsLeft(), refs.box(), refs.saveButton()]);
                await refs.expectLines([FIRST]);
                await refs.expectOnlyTheBox();

                // Another reference with a DOI: both as typed after a
                // reload, nothing added to either (Rules 4, 6).
                await refs.typeLastLine('Beta trial 2021 doi:10.1234/efgh');
                await refs.save();
                await manager.page.reload();
                await manager.frame.expectOpen(submissionId);
                await refs.open();
                await refs.expectLines([FIRST, 'Beta trial 2021 doi:10.1234/efgh']);
                await refs.expectOnlyTheBox();
            })(),
        ]);
    });

    test('S6: no list of datasets in the workflow: a dataset is a reference', async ({asUser, ojsApi, page}, testInfo) => {
        const tag = makeTag('s6', testInfo);
        const people = await seedJournal(ojsApi, tag);
        const title = `Submission ${tag}p`;
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}p`,
            context: tag,
            submitter: people.au,
            title,
            published: true,
        });
        const manager = await pageAs(asUser, people.mg, tag);
        const settings = new ReferencesSettings((await pageAs(asUser, people.mg, tag)).page, tag);

        await Promise.all([
            // The "Metadata" settings: an item "References" and none for
            // data citations (Rule 6; Settings bullet 1).
            (async () => {
                await settings.open();
                await expect(settings.itemNames().filter({hasText: /^\s*References\s*$/})).toHaveCount(1);
                await expect(settings.itemNames().filter({hasText: /data citation|dataset/i})).toHaveCount(0);
                await expect(settings.form()).not.toContainText(/data citation/i);
            })(),
            // Control: before the save the landing page has no block
            // (Rule 10).
            (async () => {
                await openLanding(page, tag, submissionId, title);
                await expectNoReferencesBlock(page);
            })(),
            // The Publication area: "References" and no page for datasets
            // (Rule 6; "Metadata" is another page's name).
            (async () => {
                await manager.frame.gotoEditorial(submissionId);
                const pages = await manager.frame.publicationPages();
                expect(pages).toContain('References');
                expect(pages.filter((label) => /\bdata\b|dataset/i.test(label))).toEqual([]);
            })(),
        ]);

        // A dataset among the references, a line like the other (Rules 4,
        // 6), and on the Reader's page, its address a link (Rules 6, 10).
        const refs = await openReferences(manager, submissionId);
        await refs.fill(['Alpha study 2020', DATASET]);
        await refs.save();
        await refs.expectLines(['Alpha study 2020', DATASET]);
        const shown = await openLanding(page, tag, submissionId, title);
        await expect(shown.paragraphs).toHaveText(['Alpha study 2020', DATASET]);
        const link = shown.paragraphs.nth(1).getByRole('link');
        await expect(link).toHaveText(['https://doi.org/10.1234/data']);
        await expect(link).toHaveAttribute('href', 'https://doi.org/10.1234/data');
    });

    test('S7: no list of datasets while submitting', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s7', testInfo);
        const locales = ['en', 'fr_CA'];
        const people = await seedJournal(ojsApi, tag, {
            context: {supportedLocales: locales, supportedSubmissionLocales: locales, supportedFormLocales: locales},
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: people.au,
            title: `Submission ${tag}s`,
            locale: 'en',
            submitted: false,
            files: [{file: 'article.pdf'}],
        });
        const open = await openWizard(await (await asUser(people.au)).newPage(), tag, submissionId);
        const {wizard, cit} = open;

        // The "Details" step: its four fields, the References box with its
        // help text among them (the control), and no list (Rules 6, 8);
        // the next step's list of files is read the same way.
        await cit.expectStepFields(DETAILS_FIELDS);
        await expect(cit.referencesHelp()).toBeVisible();
        await expect(cit.stepLists()).toHaveCount(0);

        // A dataset typed as a reference (Rules 6, 8).
        await cit.fill(['Alpha study 2020', DATASET]);
        await continueSaving(open);
        await expect(cit.stepLists()).toHaveCount(1);
        await continueToReview(open, 'Upload Files');

        // On "Review", one "Details" section per language: the two lines
        // under the English one's "References" and no dataset apart from
        // them; no "References" in the French one (Rules 6, 8).
        await expect(cit.reviewItemNames('Details (English)')).toHaveText(DETAILS_FIELDS);
        await cit.expectReviewReferences(['Alpha study 2020', DATASET], 'Details (English)');
        await expect(cit.reviewItemNames('Details (French (Canada))')).toHaveText(DETAILS_FIELDS.slice(0, 3));
        await wizard.submitAndConfirm();

        // The Journal Manager's list (Rules 1, 8).
        const refs = await openReferences(await pageAs(asUser, people.mg, tag), submissionId);
        await refs.expectLines(['Alpha study 2020', DATASET]);
    });

    test('S8: a new version copies the references', async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const people = await seedJournal(ojsApi, tag);
        const title = `Submission ${tag}p`;
        const FIRST = ['Alpha study 2020', 'Beta trial 2021'];
        const SECOND = ['Alpha study 2020', 'Gamma report 2022'];
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}p`,
            context: tag,
            submitter: people.au,
            title,
            citationsRaw: FIRST,
            published: true,
        });
        const manager = await pageAs(asUser, people.mg, tag);
        const {frame} = manager;
        const publish = new PublishScreen(manager.page, tag);

        // The new version: the copies, in order (Rule 9). Its question is
        // the control of "nothing is asked" below, read the same way.
        const refs = await openReferences(manager, submissionId);
        await frame.expectVersion(1);
        const question = await publish.openVersionDialog();
        await expect(questionWindow(manager.page)).toHaveCount(1);
        await publish.declineVersionDialog(question);
        await publish.createNewVersion();
        await refs.open();
        await frame.expectVersion(2);
        await refs.expectLines(FIRST);

        // Another version chosen with text not saved: nothing is asked,
        // and the text is gone (Rule 1; Fields & validation, last
        // paragraph).
        await refs.typeLastLine('Zeta draft 2025');
        await refs.chooseVersion(1);
        await expectNothingAsked(manager.page, manager.dialogs);
        await refs.expectLines(FIRST);
        await refs.chooseVersion(2);
        await refs.expectLines(FIRST);

        // Changes on the new version (Rules 5, 9).
        await refs.fill(SECOND);
        await refs.save();
        await refs.expectLines(SECOND);

        // What readers see meanwhile (Rules 1, 10).
        const shown = await openLanding(page, tag, submissionId, title);
        await expect(shown.paragraphs).toHaveText(FIRST);

        // Version 2 published with text not saved: the publish window does
        // not mention it, and the published list lacks it (Rule 10; Fields
        // & validation, last paragraph).
        await refs.typeLastLine('Zeta draft 2025');
        await publish.pressPublishDirect('Publish');
        await expect(publish.confirmationBody()).toContainText('All publication requirements have been met.');
        await expect(publish.publishWindow()).not.toContainText(/Zeta draft|reference|saved/i);
        await publish.confirmPublishing('Publish');
        await openLanding(page, tag, submissionId, title);
        await expect(shown.paragraphs).toHaveText(SECOND);

        // Control: version 1 keeps its list, in the workflow and on its own
        // page, opened from the landing page's "Versions" (Rules 1, 9).
        await Promise.all([
            (async () => {
                await openReferences(manager, submissionId);
                await refs.expectLines(SECOND);
                await refs.chooseVersion(1);
                await refs.expectLines(FIRST);
            })(),
            (async () => {
                const article = new ReaderArticle(page, tag);
                await article.versionLines().getByRole('link', {name: /\(1\)$/}).click();
                await expect(article.notice()).toBeVisible({timeout: 30_000});
                await expect(shown.paragraphs).toHaveText(FIRST);
            })(),
        ]);
    });

    test('S9: what a Reviewer sees', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s9', testInfo);

        /** One journal: its review read by the Reviewer, its "References" page by the Journal Manager. */
        const walk = async (path, defaultReviewMode) => {
            const people = await seedJournal(ojsApi, path, {
                more: [['rv', 'Rita', 'externalReviewer']],
                review: {defaultReviewMode},
            });
            const title = `Submission ${path}s`;
            const abstract = `Tides of ${path}.`;
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${path}s`,
                context: path,
                submitter: people.au,
                title,
                abstract,
                citationsRaw: 'Alpha study 2020',
                decisions: ['sendExternalReview'],
                reviewRounds: [{reviewers: [{username: people.rv, status: 'accepted'}]}],
            });

            const page = await (await asUser(people.rv)).newPage();
            const list = new ReviewerAssignmentsPage(page, path);
            await list.goto('actionRequired');
            const row = list.row(title);
            await expect(row).toBeVisible({timeout: 30_000});
            await list.openWizard(row, 'Finish review');
            const review = new ReviewWizardPage(page, path);
            await review.expectOpen();
            await review.selectStep(1);

            // The window: the title and the abstract, no reference (Rule
            // 11).
            const details = await review.openSubmissionDetails();
            await expect(details).toContainText(title, {timeout: 30_000});
            await expect(details).toContainText(abstract, {timeout: 30_000});
            await expect(details).not.toContainText(/References|Alpha study 2020/);
            await review.closeDialog(details);

            // The step itself: the same (Rule 11; Actors row 5).
            const step = page.locator('body');
            await expect(step).toContainText(abstract);
            await expect(step).not.toContainText('Alpha study 2020');
            await expect(page.getByText('References', {exact: true})).toHaveCount(0);

            // Control: the submission has the reference (Rules 1, 3).
            const refs = await openReferences(await pageAs(asUser, people.mg, path), submissionId);
            await refs.expectLines(['Alpha study 2020']);
        };

        // The disclosed-author review and the anonymous one, side by side.
        await Promise.all([walk(`${tag}a`, 'anonymous'), walk(`${tag}b`, 'doubleAnonymous')]);
    });
});
