// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U40-publication-metadata.spec.js
 *
 * Publication metadata: the OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (S1 to S8, S12 and S14 common, S9 OJS alone;
 * 10 and 13 are OMP's, 11 is OPS's).
 * Spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md
 *
 * Deliberately NOT covered (register IDs; OMP* and OPS* are the press's and
 * the server's; the spec's Coverage section is the record of everything else
 * left out): A2, A4, A5, A12, A13, A15, A19, A20, A22, A23, A24, A25, A26,
 * A27, A28, A29, A30, A31, A32, A33, A34, A35, A36, A37, A38, A39.
 *
 * Seeding: scenario endpoints only. publicknowledge and the seeded roster are
 * read-only (A1, A7): S1, S3, S4 and S12 seed their own submissions there
 * with unique tags (M5); S3's second one goes into the seeded, never published
 * issue Vol. 2 No. 1 (2015). Every other test has scratch journals with
 * throwaway accounts, as has the rest of S12. A journal's default license, its
 * holder, its terms and the basis of the copyright year have no scenario key
 * and are set on Settings › Distribution › "License"; a second version, a
 * per-article License URL and a language unticked again are made on screen for
 * the same reason.
 *
 * Each silence in a mailbox is read on a throwaway address and bounded by a
 * "Notify" the test sends another account the same way (A8, M6); every other
 * absence stands beside a control read the same way. Waits are web-first (A5).
 * Everything runs in the parallel `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {IssuesScreen} = require('../pages/PublishSchedulePages.js');
const {PublicationScreen, ReaderMetadata, RESET_TEXTS} = require('../pages/PublicationMetadataPages.js');
const {ContributorsPanel, stubRegistryRecords} = require('../pages/ContributorPages.js');
const {
    FORM_TEXT,
    LicenseSettings,
    MetadataSettings,
    PermissionsTool,
    SubmissionLanguages,
} = require('../../../../shared/playwright/pages/PublicationMetadataPages.js');
const {ActivityLogWindow, linesGained} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {OaiRepository, marcValues, parseMarc} = require('../../../../shared/playwright/pages/OaiPages.js');
const {metaContents, readSource} = require('../../../../shared/playwright/pages/SearchEngineMetadataPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');

const JOURNAL = 'publicknowledge';
/** The seeded journal has several languages, so its reader addresses name one. */
const JOURNAL_READER = 'publicknowledge/en';
const MANAGER = 'manager.maya';

/** The seeded journal's published issue and the one never published (seed-facts.md). */
const PUBLISHED_LABEL = 'Vol. 1 No. 2 (2014)';
const FUTURE_LABEL = 'Vol. 2 No. 1 (2015)';

const THIS_YEAR = new Date().getUTCFullYear();
/** A scratch journal's issues: one published this year, one not yet published. */
const CURRENT = {volume: 1, number: 1, year: THIS_YEAR};
const CURRENT_LABEL = `Vol. 1 No. 1 (${THIS_YEAR})`;
const NEXT = {volume: 2, number: 1, year: THIS_YEAR + 1};
const NEXT_LABEL = `Vol. 2 No. 1 (${THIS_YEAR + 1})`;

/** A submission that skipped review and stands in Production. */
const IN_PRODUCTION = {decisions: ['skipExternalReview', 'sendToProduction']};
const BILINGUAL = {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
const FRENCH = 'French (Canada)';

const EDITOR_WARNING = 'Warning: This version has been published. Editing it may impact the published content.';
const AUTHOR_LOCK = 'This version has been published and can not be edited.';
const METADATA_UPDATED = 'Submission metadata updated';
const DISCUSSION_TEMPLATE = 'Discussion (Submission)';

const CC_BY = 'https://creativecommons.org/licenses/by/4.0';
const CC_BY_NC = 'https://creativecommons.org/licenses/by-nc/4.0';
const CC_ZERO = 'https://creativecommons.org/publicdomain/zero/1.0/';
const CC_BY_LABEL = 'CC Attribution 4.0';
const CC_BY_BADGE = 'This work is licensed under a Creative Commons Attribution 4.0 International License.';
const CC_BY_NC_BADGE =
    'This work is licensed under a Creative Commons Attribution-NonCommercial 4.0 International License.';
const TERMS = 'Reuse with credit.';

const HOLDER_SENTENCE = (holder) => `Copyright will be assigned automatically to ${holder} when this is published.`;
const YEAR_FROM_ISSUE = 'The copyright year will be set automatically when this is published in an issue.';
const YEAR_FROM_ARTICLE = 'The copyright year will be set automatically based on the publication date.';
const LICENSE_SENTENCE = 'The license will be set automatically to CC Attribution 4.0 when this is published.';
const RESET_QUESTION =
    'Are you sure you wish to reset permissions data for all articles? This action can not be undone.';

const KEYWORDS_BOX = 'Enable keyword metadata';
const COVERAGE_BOX = 'Enable coverage metadata';
const STATEMENT_BOX = 'Enable data availability statement metadata';
/** Its field is on another page (References), another feature's. */
const REFERENCES_BOX = 'Enable references metadata';

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u40${scenario}w${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** The name a scratch journal gets from its tag (scenarios.md `context`). */
const journalName = (tag) => `Scratch context ${tag}`;

/** The throwaway accounts a scratch journal can take: the suffix of the username and the account. */
const PEOPLE = {
    manager: {suffix: 'mg', givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
    author: {suffix: 'au', givenName: 'Ada', familyName: 'Author', roles: ['author']},
    spare: {suffix: 'x', givenName: 'Xena', familyName: 'Spare', roles: ['author']},
    editor: {suffix: 'ed', givenName: 'Edna', familyName: 'Editor', roles: ['editor']},
    managerLayout: {suffix: 'ml', givenName: 'Milo', familyName: 'Bothroles', roles: ['manager', 'layoutEditor']},
};

/** A scratch journal named after `tag` with a manager, an author and the people asked for; the usernames by key. */
async function seedJournal(ojsApi, tag, {people = [], users: extra = [], ...contextKeys} = {}) {
    const names = {};
    const users = ['manager', 'author', ...people].map((key) => {
        const {suffix, ...person} = PEOPLE[key];
        names[key] = `${tag}${suffix}`;
        return {username: names[key], email: mailOf(names[key]), ...person};
    });
    await ojsApi.createContext({tag, users: [...users, ...extra], ...contextKeys});
    return names;
}

/** Seed a submission titled `Fieldwork {tag}`; returns its number and title. */
async function seed(ojsApi, tag, {context = JOURNAL, submitter = 'author.alex', ...keys} = {}) {
    const title = `Fieldwork ${tag}`;
    const {submissionId} = await ojsApi.createSubmission({tag, context, submitter, title, ...keys});
    return {id: submissionId, title};
}

/** A page as a given user, plus this feature's page object for it. */
async function screenAs(asUser, appContext, username, contextPath = JOURNAL) {
    const page = await (await asUser(username)).newPage();
    return {page, screen: new PublicationScreen(page, contextPath, {appContext})};
}

/** What "History" lists for a submission, read in a freshly opened workflow. */
async function historyOf(screen, submissionId) {
    await screen.gotoEditorial(submissionId);
    const log = new ActivityLogWindow(screen.page, screen);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return lines;
}

/** The Tasks window of an account, opened on its own dashboard. */
async function openTasksOf(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/dashboard/mySubmissions`);
    const tasks = new TasksPanel(page);
    await tasks.open();
    await tasks.expectSettled();
    return tasks;
}

/** "Notify" a participant on the submission's first stage: an email and a task. */
async function notify(page, contextPath, submissionId, name, message) {
    const participants = new ParticipantsPanel(page, contextPath);
    await participants.goto(submissionId, {menuKey: 'workflow_1'});
    const window = await participants.openNotify(name);
    await window.chooseTemplate(DISCUSSION_TEMPLATE);
    await window.typeMessage(message);
    await window.send();
}

/** Tick a participant's "Allow this person to make changes to the publication…", found unticked, and press OK. */
async function allowChanges(page, contextPath, submissionId, menuKey, name) {
    const participants = new ParticipantsPanel(page, contextPath);
    await participants.goto(submissionId, {menuKey});
    const window = await participants.openEdit(name);
    await window.metadataBox().check();
    await window.ok();
}

test.describe('publication metadata', () => {
    test('S1: edit the title and abstract', {tag: '@smoke'}, async ({asUser, ojsApi, appContext, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        // The Author whose mailbox is read and the control's recipient are
        // accounts of a scratch journal who submit to the seeded one.
        const names = await seedJournal(ojsApi, tag, {people: ['spare']});
        const article = await seed(ojsApi, tag, {submitter: names.author, abstract: '<p>As submitted.</p>'});
        const control = await seed(ojsApi, makeTag('s1c', testInfo), {submitter: names.spare});
        const {page, screen} = await screenAs(asUser, appContext, MANAGER);
        const italicTitle = new RegExp(`^Fieldwork <(em|i)>${tag}</\\1>$`);
        const titleError = screen.fieldMessage('titleAbstract-title-control-en', FORM_TEXT.required);
        const abstractError = screen.fieldMessage('titleAbstract-abstract-control-en', FORM_TEXT.required);
        const before = await historyOf(screen, article.id);

        // The page, its fields and what the author entered (Rule 1; Fields).
        await screen.openPublicationPage(article.id, 'Title & Abstract');
        await screen.expectFields(['Prefix', 'Title', 'Subtitle', 'Abstract']);
        await expect(screen.primaryColumn().getByText('Examples: A, The')).toBeVisible();
        await expect(screen.prefix()).toHaveValue('');
        await screen.expectHolds('title', article.title);
        await screen.expectHolds('subtitle', '');
        await screen.expectHolds('abstract', '<p>As submitted.</p>');

        // The save (Rule 4).
        await screen.prefix().fill('The');
        await screen.italicizeLastTitleWord(tag);
        await screen.typeInto('subtitle', 'A field note');
        await screen.typeInto('abstract', 'Revised abstract.');
        await screen.saveForm();

        // An empty Title is refused in the browser (Rules 4, 5).
        await screen.typeInto('title', '');
        await screen.saveFormRefusedInBrowser(titleError);

        // The title back, "Save" can be pressed again; an empty Abstract is
        // refused before anything is sent (Rule 5).
        await screen.typeInto('title', article.title);
        await expect(screen.formSave()).toBeEnabled();
        await expect(titleError).toHaveCount(0);
        await screen.typeInto('abstract', '');
        await screen.saveFormRefusedInBrowser(abstractError);

        // Everything typed again and saved; after a reload it is as saved.
        await screen.typeInto('abstract', 'Revised abstract.');
        await screen.italicizeLastTitleWord(tag);
        await screen.saveForm();
        await screen.openPublicationPage(article.id, 'Title & Abstract');
        await expect(screen.prefix()).toHaveValue('The');
        await screen.expectHolds('title', italicTitle);
        await screen.expectHolds('subtitle', 'A field note');
        await screen.expectHolds('abstract', '<p>Revised abstract.</p>');

        // The log: one line for each "Saved", none for a refusal (Side effects).
        const after = await historyOf(screen, article.id);
        const line = {user: 'Maya Manager', event: METADATA_UPDATED};
        expect(linesGained(before, after)).toEqual({gained: [line, line], lost: []});

        // The dashboard's list reads with the prefix (Fields).
        const dashboard = new EditorialDashboardPage(page, JOURNAL);
        await dashboard.gotoView('active');
        await expect(await dashboard.findRowByTag(tag)).toContainText(`The ${article.title}`);

        // The Author's mailbox: nothing from the saves; the control is the
        // manager's "Notify" to the other account (Side effects).
        await notify(page, JOURNAL, control.id, 'Xena Spare', `Control ${tag}`);
        await pkpMail.expectNone({to: mailOf(names.author), afterControl: {to: mailOf(names.spare), contains: `Control ${tag}`}});
    });

    test('S2: the Metadata page follows the journal\'s setup', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s2', testInfo);
        const other = `${tag}b`;
        const names = await seedJournal(ojsApi, tag, {
            sections: [
                {abbrev: 'ART', title: 'Articles', wordCount: 50},
                {abbrev: 'NOA', title: 'Notes', abstractsNotRequired: true},
            ],
            issues: [NEXT],
        });
        const otherNames = await seedJournal(ojsApi, other);
        const own = {context: tag, submitter: names.author, section: 'ART'};
        const article = await seed(ojsApi, `${tag}s`, {...own, abstract: '<p>As submitted.</p>'});
        const note = await seed(ojsApi, `${tag}n`, {...own, section: 'NOA'});
        await seed(ojsApi, `${tag}p`, {...own, keywords: ['tidal mixing'], published: true});
        await seed(ojsApi, `${tag}u`, {...own, keywords: ['tidal pools']});
        await seed(ojsApi, `${tag}e`, {...own, keywords: ['tidal ebb'], published: true, issue: NEXT});
        await seed(ojsApi, `${other}o`, {
            context: other, submitter: otherNames.author, keywords: ['tidal bores'], published: true,
        });
        const context = await asUser(names.manager);
        const page = await context.newPage();
        const screen = new PublicationScreen(page, tag, {appContext});
        const settings = new MetadataSettings(page, tag);

        // Control: a fresh journal has Keywords alone ticked among the
        // page's items, at "Ask the author…", and the page shows it (Settings).
        await settings.open();
        expect((await settings.tickedItems()).filter((label) => label !== REFERENCES_BOX)).toEqual([KEYWORDS_BOX]);
        await expect(settings.radio('Ask the author to suggest keywords during submission.')).toBeChecked();
        await screen.openPublicationPage(article.id, 'Metadata');
        await screen.expectFields(['Keywords']);
        await expect(screen.formSave()).toBeVisible();

        // Nothing enabled, then two items (Rule 6).
        await settings.untickEveryItem();
        await screen.openPublicationPage(article.id, 'Metadata');
        await expect(screen.primaryColumn().getByText('No metadata fields are currently enabled.')).toBeVisible();
        await expect(screen.formSave()).toHaveCount(0);
        await screen.expectFields([]);
        await settings.set({[KEYWORDS_BOX]: true, [COVERAGE_BOX]: true});
        await screen.openPublicationPage(article.id, 'Metadata');
        await screen.expectFields(['Keywords', 'Coverage']);

        // Keywords as chips (Rule 7a).
        await screen.enterTerm('keywords', 'ocean acidification');
        await screen.termChip('keywords', 'ocean acidification').click();
        await expect(screen.termChips('keywords')).toHaveCount(0);
        await screen.enterTerm('keywords', 'ocean acidification');
        await screen.enterTerm('keywords', 'benthic flux');
        await screen.saveForm();
        await screen.openPublicationPage(article.id, 'Metadata');
        await expect(screen.termChip('keywords', 'ocean acidification')).toHaveCount(1);
        await expect(screen.termChip('keywords', 'benthic flux')).toHaveCount(1);
        await expect(screen.termChips('keywords')).toHaveCount(2);

        // The suggestions: the published submission's term, not the
        // unpublished, the scheduled nor the other journal's (Rule 7b).
        await screen.typeTerm('keywords', 'tidal');
        await screen.expectTermOptions(['tidal', 'tidal mixing']);
        await screen.clearTerm('keywords');
        await screen.typeTerm('keywords', 'tidal mixing');
        await screen.expectTermOptions(['tidal mixing']);
        await screen.clearTerm('keywords');

        // The issue published in a second window: the page left open offers
        // the scheduled article's term too (Rule 7b).
        const secondPage = await context.newPage();
        await new IssuesScreen(secondPage, tag).publish(NEXT_LABEL);
        await secondPage.close();
        await screen.typeTerm('keywords', 'tidal');
        await expect(screen.termOptions()).toHaveCount(3, {timeout: 30_000});
        await expect(screen.termOptions().first()).toHaveText('tidal');
        await expect(screen.termOptions().filter({hasText: 'tidal ebb'})).toHaveCount(1);
        await expect(screen.termOptions().filter({hasText: 'tidal mixing'})).toHaveCount(1);
        await screen.clearTerm('keywords');
        await expect(screen.termChips('keywords')).toHaveCount(2);

        // Coverage off and on again: the value is back (Rule 6).
        await screen.box('metadata-coverage-control-en').fill('Pacific, 2020s');
        await screen.saveForm();
        await settings.set({[COVERAGE_BOX]: false});
        await screen.openPublicationPage(article.id, 'Metadata');
        await screen.expectFields(['Keywords']);
        await settings.set({[COVERAGE_BOX]: true});
        await screen.openPublicationPage(article.id, 'Metadata');
        await expect(screen.box('metadata-coverage-control-en')).toHaveValue('Pacific, 2020s');

        // "Publisher ID", last on the page (Fields).
        await settings.set({'Enable for Publications': true});
        await screen.openPublicationPage(article.id, 'Metadata');
        await screen.expectFields(['Keywords', 'Coverage', 'Publisher ID']);

        // Over the word limit: the counter, the server's refusal, nothing
        // saved (Rule 5).
        const abstractId = 'titleAbstract-abstract-control-en';
        const tooLong = 'The abstract is too long. It should be 50 words or less. It is currently 51 words long.';
        await screen.openPublicationPage(article.id, 'Title & Abstract');
        await expect(screen.wordCount()).toHaveText(/^\s*Word Count: \d+\/50\s*$/, {timeout: 30_000});
        await expect(screen.wordCountMark()).toHaveCount(0);
        await screen.typeInto('abstract', Array(51).fill('over').join(' '));
        await expect(screen.wordCount()).toContainText('Word Count: 51/50');
        await expect(screen.wordCountMark()).toBeVisible();
        await screen.saveFormRefusedByServer(screen.fieldMessage(abstractId, tooLong));
        await screen.openPublicationPage(article.id, 'Title & Abstract');
        await screen.expectHolds('abstract', '<p>As submitted.</p>');

        // A section that requires no abstract (Rule 5).
        await screen.openPublicationPage(note.id, 'Title & Abstract');
        await screen.typeInto('abstract', '');
        await screen.saveForm();
        await screen.openPublicationPage(note.id, 'Title & Abstract');
        await screen.expectHolds('title', note.title);
        await screen.expectHolds('abstract', '');
    });

    test('S3: the Author before and after publication', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s3', testInfo);
        const article = await seed(ojsApi, tag, IN_PRODUCTION);
        const scheduled = await seed(ojsApi, `${tag}q`, IN_PRODUCTION);
        const {page: authorPage, screen: author} = await screenAs(asUser, appContext, 'author.alex');
        const {page: managerPage, screen: manager} = await screenAs(asUser, appContext, MANAGER);
        const authorLock = author.dialog().getByText(AUTHOR_LOCK);
        const anyBanner = author.dialog().getByText(/This version has been/);
        const openAsAuthor = (id, label = 'Title & Abstract') => author.openPublicationPage(id, label, {author: true});

        // The author view (Rule 1): two of this feature's pages, "Save"
        // disabled, nothing typed kept (Rules 2, 10).
        await openAsAuthor(article.id);
        const pages = await author.publicationPages();
        expect(pages).toEqual(expect.arrayContaining(['Title & Abstract', 'Metadata']));
        expect(pages).not.toContain('Permissions & Disclosure');
        await author.expectFields(['Prefix', 'Title', 'Subtitle', 'Abstract']);
        await expect(author.formSave()).toBeDisabled();
        await author.prefix().fill('The');
        await openAsAuthor(article.id);
        await expect(author.prefix()).toHaveValue('');

        // An unsaved edit goes without a question (Rule 10).
        const asked = recordBrowserDialogs(authorPage);
        await author.prefix().fill('The');
        await author.selectPage('Metadata');
        await expect(authorPage.getByRole('dialog')).toHaveCount(1);
        await author.selectPage('Title & Abstract');
        await expect(author.prefix()).toHaveValue('');
        expect(asked.messages).toEqual([]);
        asked.stop();

        // Published by the manager, whose own page stays editable under the
        // warning, the control of the Author's lock (Rules 8, 9).
        await manager.openPublicationPage(article.id, 'Title & Abstract');
        await manager.publishInto(PUBLISHED_LABEL);
        await manager.openPublicationPage(article.id, 'Title & Abstract');
        await expect(manager.dialog().getByText(EDITOR_WARNING)).toBeVisible();
        await expect(manager.formSave()).toBeEnabled();
        await openAsAuthor(article.id);
        await expect(authorLock).toBeVisible();
        await expect(author.formSave()).toBeDisabled();

        // The permission ticked: the published version is as read-only as
        // before (Rules 2, 9).
        await allowChanges(managerPage, JOURNAL, article.id, 'workflow_5', 'Alex Author');
        await openAsAuthor(article.id);
        await expect(authorLock).toBeVisible();
        await expect(author.formSave()).toBeDisabled();

        // A new version: its lines in the log (Side effects), and no "Save"
        // for the Author while the other is published (Rules 9, 10).
        const before = await historyOf(manager, article.id);
        await manager.openPublicationPage(article.id, 'Title & Abstract');
        await manager.createNewVersion();
        const gained = linesGained(before, await historyOf(manager, article.id)).gained;
        expect(gained).toEqual(
            expect.arrayContaining([
                {user: 'Maya Manager', event: 'A new version was created.'},
                {user: 'Maya Manager', event: METADATA_UPDATED},
            ])
        );
        await openAsAuthor(article.id);
        await author.chooseVersion(1);
        await expect(authorLock).toBeVisible();
        await author.chooseVersion(2);
        await expect(anyBanner).toHaveCount(0);
        await expect(author.formSave()).toBeDisabled();
        await author.prefix().fill('The');
        await openAsAuthor(article.id);
        await author.expectVersion(2);
        await expect(author.prefix()).toHaveValue('');

        // Each version its own copy (Rule 3).
        await manager.openPublicationPage(article.id, 'Title & Abstract');
        await manager.expectVersion(2);
        await manager.prefix().fill('The');
        await manager.saveForm();
        await manager.chooseVersion(1);
        await expect(manager.prefix()).toHaveValue('');
        await manager.chooseVersion(2);
        await expect(manager.prefix()).toHaveValue('The');

        // The published version taken back: the Author saves on the new one
        // (Rules 2, 9).
        await manager.chooseVersion(1);
        await manager.unpublish();
        await manager.expectPublicationStatus('Unpublished');
        await openAsAuthor(article.id);
        await author.expectVersion(2);
        await expect(author.formSave()).toBeEnabled();
        await author.typeInto('subtitle', 'A field note');
        await author.saveForm();
        await openAsAuthor(article.id);
        await author.expectVersion(2);
        await author.expectHolds('subtitle', 'A field note');

        // A scheduled article, the permission ticked: no "Save" and no
        // banner (Rule 9).
        await manager.openPublicationPage(scheduled.id, 'Title & Abstract');
        await manager.scheduleInto(FUTURE_LABEL);
        await allowChanges(managerPage, JOURNAL, scheduled.id, 'workflow_5', 'Alex Author');
        await openAsAuthor(scheduled.id);
        await author.expectPublicationStatus('Scheduled');
        await author.expectFields(['Prefix', 'Title', 'Subtitle', 'Abstract']);
        await expect(author.formSave()).toBeDisabled();
        await expect(anyBanner).toHaveCount(0);

        // Its permission fields: scheduling fills nothing (Rules 11, 12a).
        await manager.openPublicationPage(scheduled.id, 'Permissions & Disclosure');
        await manager.expectLocked('copyrightHolder', HOLDER_SENTENCE('Journal of Public Knowledge'));
        await manager.expectLocked('copyrightYear', YEAR_FROM_ISSUE);
        await manager.expectOpenWith('licenseUrl', '');
    });

    test('S4: editing a published version', async ({asUser, ojsApi, appContext, page: readerPage}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const article = await seed(ojsApi, tag, {...IN_PRODUCTION, abstract: '<p>As submitted.</p>', published: true});
        const {page, screen} = await screenAs(asUser, appContext, MANAGER);
        const reader = new ReaderMetadata(readerPage, JOURNAL_READER);
        const abstract = readerPage.locator('.item.abstract');

        // Control: the reader's page as submitted (Rule 8).
        await reader.expectLive(reader.url(article.id), article.title);
        await expect(abstract).toContainText('As submitted.');

        // The banner on every Publication page (Rule 8).
        await screen.openPublicationPage(article.id, 'Title & Abstract');
        const pages = await screen.publicationPages();
        expect(pages).toEqual(expect.arrayContaining(['Title & Abstract', 'Metadata', 'Permissions & Disclosure', 'Issue']));
        for (const label of pages) {
            await test.step(label, async () => {
                await screen.selectPage(label);
                await expect(screen.dialog().getByText(EDITOR_WARNING)).toBeVisible();
            });
        }

        // The save, and the reader's page (Rules 4, 8).
        await screen.selectPage('Title & Abstract');
        await screen.typeInto('abstract', 'Abstract after publication.');
        await screen.saveForm();
        await reader.expectLive(reader.url(article.id), article.title);
        await expect(abstract).toContainText('Abstract after publication.');
        await expect(abstract).not.toContainText('As submitted.');

        // "No" to a new version keeps the unsaved text (Rule 10).
        const asked = recordBrowserDialogs(page);
        await screen.typeInto('subtitle', 'Unsaved');
        await screen.declineVersionDialog(await screen.openVersionDialog());
        await screen.expectHolds('subtitle', 'Unsaved');

        // "Unpublish" drops it: its own question is the only one asked.
        await screen.confirmTakeBack(await screen.openTakeBackDialog('Unpublish'), 'Unpublish');
        await screen.expectPublicationStatus('Unscheduled');
        await screen.expectPageHeading('Title & Abstract');
        await screen.expectHolds('subtitle', '');
        await expect(page.getByRole('dialog')).toHaveCount(1);

        // The publish window opened and closed keeps it (the version has its
        // issue, so the window comes at once).
        await screen.typeInto('subtitle', 'Unsaved');
        await screen.pressPublishDirect();
        await screen.closePublishWindow();
        await screen.expectHolds('subtitle', 'Unsaved');

        // Another entry of the side menu drops it, unasked.
        await screen.selectStage('Production');
        await expect(page.getByRole('dialog')).toHaveCount(1);
        await screen.selectPage('Title & Abstract');
        await screen.expectHolds('subtitle', '');
        expect(asked.messages).toEqual([]);
        asked.stop();
    });

    test('S5: copyright and license: defaults, override, publish', async ({asUser, ojsApi, appContext, page: readerPage}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s5', testInfo);
        const plain = `${tag}b`;
        const names = await seedJournal(ojsApi, tag, {issues: [{...CURRENT, published: true}]});
        const plainNames = await seedJournal(ojsApi, plain);
        const article = await seed(ojsApi, `${tag}s`, {context: tag, submitter: names.author, ...IN_PRODUCTION});
        const unlicensed = await seed(ojsApi, `${plain}s`, {context: plain, submitter: plainNames.author, published: true});
        const {page, screen} = await screenAs(asUser, appContext, names.manager, tag);
        const reader = new ReaderMetadata(readerPage, tag);
        const holderSentence = HOLDER_SENTENCE('Ada Author (Author)');
        const copyright = `Copyright (c) ${THIS_YEAR} Example Society`;
        const openPermissions = () => screen.openPublicationPage(article.id, 'Permissions & Disclosure');
        const openLanding = () => reader.expectLive(reader.url(article.id), article.title);
        await new LicenseSettings(page, tag).set({holder: 'Author', terms: TERMS, license: CC_BY_LABEL});

        // The locked fields (Rule 11).
        await openPermissions();
        await screen.expectLocked('copyrightHolder', holderSentence);
        await screen.expectLocked('copyrightYear', YEAR_FROM_ISSUE);
        await screen.expectLocked('licenseUrl', LICENSE_SENTENCE);

        // The override (Rule 11).
        await screen.override('copyrightHolder', 'Example Society');
        await screen.saveForm();

        // Two refusals, neither saved (Rule 4).
        await screen.override('licenseUrl', 'licence');
        await screen.saveFormRefusedByServer(screen.permissionMessage('licenseUrl', FORM_TEXT.badUrl));
        await openPermissions();
        await screen.expectOpenWith('copyrightHolder', 'Example Society');
        await screen.expectLocked('licenseUrl', LICENSE_SENTENCE);
        await screen.override('copyrightYear', 'abcd');
        await screen.saveFormRefusedByServer(screen.permissionMessage('copyrightYear', FORM_TEXT.badInteger));
        await openPermissions();
        await screen.expectLocked('copyrightYear', YEAR_FROM_ISSUE);

        // Publishing fills what is empty and keeps the override (Rules 11, 12a).
        await screen.publishInto(CURRENT_LABEL);
        await openPermissions();
        await screen.expectOpenWith('copyrightHolder', 'Example Society');
        await screen.expectOpenWith('copyrightYear', String(THIS_YEAR));
        await screen.expectOpenWith('licenseUrl', CC_BY);

        // The reader's page (Rules 15a, 15b).
        await openLanding();
        await reader.expectLicenseBlock({copyright, badge: CC_BY_BADGE, terms: TERMS});
        await reader.expectNoStatement();

        // Another address, CC0, no year (Rule 15a).
        await screen.savePermission('licenseUrl', 'https://example.org/license');
        await openLanding();
        await reader.expectLicenseBlock({link: {url: 'https://example.org/license', label: copyright}, terms: TERMS});
        await screen.savePermission('licenseUrl', CC_ZERO);
        await openLanding();
        await reader.expectLicenseBlock({link: {url: CC_ZERO, label: copyright}, terms: TERMS});
        await screen.savePermission('copyrightYear', '');
        await openLanding();
        await reader.expectLicenseBlock({link: {url: CC_ZERO, label: 'Copyright (c) Example Society'}, terms: TERMS});

        // The override cleared: locked again, and no copyright line
        // (Rules 11, 15a).
        await openPermissions();
        await screen.savePermission('copyrightHolder', '');
        await openPermissions();
        await screen.expectLocked('copyrightHolder', holderSentence);
        await openLanding();
        await reader.expectLicenseBlock({link: {url: CC_ZERO, label: 'License'}, terms: TERMS});

        // Terms without a license (Rule 15a).
        await screen.savePermission('licenseUrl', '');
        await openLanding();
        await reader.expectLicenseBlock({terms: TERMS});

        // The journal without a default license (Rules 11, 12b).
        const second = await screenAs(asUser, appContext, plainNames.manager, plain);
        await second.screen.openPublicationPage(unlicensed.id, 'Permissions & Disclosure');
        await second.screen.expectOpenWith('copyrightHolder', journalName(plain));
        await second.screen.expectOpenWith('licenseUrl', '');
        await expect(second.screen.permissionSentence('licenseUrl')).toHaveCount(0);

        // An address without its "https://" is refused as a default (Settings).
        const settings = new LicenseSettings(second.page, plain);
        await settings.open();
        await settings.saveOtherAddressRefused('example.org/license', FORM_TEXT.badUrl);
        await settings.open();
        await expect(settings.otherAddress()).toHaveValue('');

        // Control: no "License" block without a license and terms (Rule 15a).
        const plainReader = new ReaderMetadata(readerPage, plain);
        await plainReader.expectLive(plainReader.url(unlicensed.id), unlicensed.title);
        await expect(plainReader.licenseBlock()).toHaveCount(0);
    });

    test('S6: change the submission language', async ({asUser, ojsApi, appContext, page: readerPage, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(480_000);
        const tag = makeTag('s6', testInfo);
        const names = await seedJournal(ojsApi, tag, {
            context: BILINGUAL,
            sections: [{abbrev: 'ART', title: 'Articles', wordCount: 5}],
            issues: [{...CURRENT, published: true}],
        });
        const own = {context: tag, submitter: names.author, abstract: '<p>A short abstract.</p>'};
        const article = await seed(ojsApi, `${tag}s`, {...own, files: [{file: 'article.pdf'}]});
        const published = await seed(ojsApi, `${tag}p`, {...own, ...IN_PRODUCTION, published: true});
        const versioned = await seed(ojsApi, `${tag}v`, {...own, ...IN_PRODUCTION, published: true});
        const frenchTitle = `Carnet ${tag}f`;
        const {submissionId: frenchId} = await ojsApi.createSubmission({
            tag: `${tag}f`,
            context: tag,
            submitter: names.author,
            locale: 'fr_CA',
            title: {fr_CA: frenchTitle},
            abstract: {fr_CA: '<p>Un court résumé.</p>'},
            ...IN_PRODUCTION,
        });
        const {page, screen} = await screenAs(asUser, appContext, names.manager, tag);
        const {screen: author} = await screenAs(asUser, appContext, names.author, tag);
        const contributors = new ContributorsPanel(page);
        await stubRegistryRecords(page);
        await new LicenseSettings(page, tag).set({holder: 'Author', license: CC_BY_LABEL});

        // The given's second version, and an institution for the copy.
        await screen.openPublicationPage(versioned.id, 'Title & Abstract');
        await screen.createNewVersion();
        await screen.openPublicationPage(article.id, 'Contributors');
        let form = await contributors.openEdit('Ada Author');
        await contributors.addTypedInstitution(form, 'Harbour Institute');
        await expect(contributors.affiliationRow(form, 'Harbour Institute')).toContainText('1 of 2 languages completed');
        await contributors.fillPerson(form, {country: 'Canada'});
        await contributors.saveContributor(form);

        // Control: the Author's Publication pages never show the readout,
        // their stage screens do, without the button (Rule 13a).
        await author.openPublicationPage(article.id, 'Title & Abstract', {author: true});
        for (const label of await author.publicationPages()) {
            await author.selectPage(label);
            await author.expectNoLanguage();
        }
        await author.selectStage('Submission');
        await author.expectLanguage('English', {change: false});

        // The readout and the button (Rule 13a).
        const before = await historyOf(screen, article.id);
        await screen.openPublicationPage(article.id, 'Title & Abstract');
        for (const label of await screen.publicationPages()) {
            await screen.selectPage(label);
            await screen.expectLanguage('English', {change: true});
        }
        await screen.selectStage('Submission');
        await screen.expectLanguage('English', {change: false});

        // "Cancel" keeps an unsaved text (Rules 10, 13b, 13c).
        await screen.selectPage('Title & Abstract');
        await screen.typeInto('subtitle', 'Unsaved');
        await screen.openLanguagePanel(article.title);
        await screen.expectPanelLanguages(['English', FRENCH], 'English');
        await screen.cancelLanguagePanel();
        await screen.expectLanguage('English', {change: true});
        await screen.expectHolds('subtitle', 'Unsaved');

        // The panel's boxes, an empty Abstract, a long one (Rule 13b).
        await screen.openLanguagePanel(article.title);
        await screen.pickPanelLanguage(FRENCH);
        await expect(screen.languagePanel()).toContainText(
            'Before changing the submission language, ensure you have filled out the following metadata fields'
        );
        await expect(screen.languagePanel()).toContainText(
            'contributor information and file names will be copied from previously entered information.'
        );
        await expect(screen.panelField('title')).toContainText('Required');
        await screen.expectPanelHolds('title', '');
        await screen.expectPanelHolds('abstract', '');
        await screen.typeInPanel('title', 'Second-language title');
        expect(await screen.confirmLanguageRefused('abstract', FORM_TEXT.required), 'changes sent').toBe(0);
        await screen.typeInPanel('abstract', 'One two three four five six seven eight nine');
        await expect(screen.panelField('abstract')).toContainText('Word Count: 9/5');
        await screen.confirmLanguageRefused(
            'abstract',
            'The abstract is too long. It should be 5 words or less. It is currently 9 words long.',
            {underField: false}
        );

        // "Confirm": the page in French, the English title in the other
        // column, the unsaved text gone (Rules 3, 10, 13c).
        await screen.typeInPanel('abstract', 'Second-language abstract.');
        await screen.confirmLanguage('Title & Abstract');
        await screen.expectLanguage(FRENCH, {change: true});
        await screen.expectHolds('title', 'Second-language title', 'fr_CA');
        await screen.expectHolds('abstract', '<p>Second-language abstract.</p>', 'fr_CA');
        await screen.openColumn('English', 'en');
        await screen.expectHolds('title', article.title);
        await screen.expectHolds('subtitle', '');

        // The log (Side effects).
        const {gained} = linesGained(before, await historyOf(screen, article.id));
        expect(gained).toHaveLength(2);
        expect(gained).toEqual(
            expect.arrayContaining([
                {user: 'Mona Manager', event: METADATA_UPDATED},
                {user: 'Mona Manager', event: `The metadata for file "article.pdf" was edited by ${names.manager}.`},
            ])
        );

        // The names copied (Rule 13c).
        await screen.openPublicationPage(article.id, 'Contributors');
        form = await contributors.openEdit('Ada Author');
        await expect(form.locator('input[name="givenName-fr_CA"]')).toHaveValue('Ada');
        await expect(form.locator('input[name="familyName-fr_CA"]')).toHaveValue('Author');
        await expect(contributors.affiliationRow(form, 'Harbour Institute')).toContainText('All translations available');
        await contributors.openAffiliationAction(form, 'Harbour Institute', 'Edit institution name');
        await expect(contributors.openNameBoxes(form)).toHaveCount(2);
        await expect(contributors.openNameBoxes(form).nth(0)).toHaveValue('Harbour Institute');
        await expect(contributors.openNameBoxes(form).nth(1)).toHaveValue('Harbour Institute');

        // Back again, from "Metadata" (Rules 13b, 13c).
        await screen.openPublicationPage(article.id, 'Metadata');
        await screen.openLanguagePanel('Second-language title');
        await screen.pickPanelLanguage('English');
        await screen.expectPanelHolds('title', article.title);
        await screen.expectPanelHolds('abstract', '<p>A short abstract.</p>');
        await screen.confirmLanguage('Metadata');
        await screen.expectLanguage('English', {change: true});

        // Without the button: a published item, and one with two versions
        // (Rule 13a).
        for (const item of [published, versioned]) {
            await test.step(item.title, async () => {
                await screen.openPublicationPage(item.id, 'Title & Abstract');
                for (const label of await screen.publicationPages()) {
                    await screen.selectPage(label);
                    await screen.expectNoLanguage();
                }
                for (const stage of ['Submission', 'Production']) {
                    await screen.selectStage(stage);
                    await screen.expectLanguage('English', {change: false});
                }
            });
        }

        // Unpublished again: both are back (Rule 13a).
        await screen.openPublicationPage(published.id, 'Title & Abstract');
        await screen.unpublish();
        for (const label of await screen.publicationPages()) {
            await screen.selectPage(label);
            await screen.expectLanguage('English', {change: true});
        }

        // An article in French, published: whom each record names (Rule 12b).
        await screen.openPublicationPage(frenchId, 'Title & Abstract');
        await screen.publishInto(CURRENT_LABEL);
        const reader = new ReaderMetadata(readerPage, `${tag}/en`);
        const source = await readSource(readerPage, reader.url(frenchId));
        await reader.expectLicenseBlock({
            copyright: `Copyright (c) ${THIS_YEAR} Ada Author (Author)`,
            badge: CC_BY_BADGE,
        });
        expect(metaContents(source, 'DC.Rights')).toEqual([CC_BY]);
        const records = (await new OaiRepository(String(baseURL), `${tag}/en`).listRecords({metadataPrefix: 'marcxml'})).records
            .map((r) => String(r.metadata))
            .filter((xml) => xml.includes(frenchTitle));
        expect(records, 'the article\'s MARC21 record').toHaveLength(1);
        expect(marcValues(parseMarc(records[0]), '540').flat().map((v) => v.trim())).toEqual([`Copyright (c) ${THIS_YEAR}`]);
        await screen.openPublicationPage(frenchId, 'Permissions & Disclosure');
        await screen.expectOpenWith('copyrightHolder', '', 'fr_CA');
        await screen.openColumn('English', 'en');
        await screen.expectOpenWith('copyrightHolder', 'Ada Author (Author)');
    });

    test('S7: reset every item\'s permissions', async ({asUser, ojsApi, appContext, page: readerPage, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s7', testInfo);
        const plain = `${tag}b`;
        const names = await seedJournal(ojsApi, tag, {people: ['editor', 'spare']});
        const plainNames = await seedJournal(ojsApi, plain, {
            people: ['editor'],
            roles: {editor: {permitSettings: false}},
        });
        const own = {context: tag, submitter: names.author};
        const published = await seed(ojsApi, `${tag}p`, {...own, published: true, copyrightHolder: 'Example Society'});
        const unpublished = await seed(ojsApi, `${tag}u`, {...own, participants: [{username: names.spare, role: 'author'}]});
        const declined = await seed(ojsApi, `${tag}d`, {...own, decisions: ['initialDecline']});
        const again = await seed(ojsApi, `${tag}r`, {...own, published: true, datePublished: '2024-03-15'});
        const linked = await seed(ojsApi, `${plain}p`, {context: plain, submitter: plainNames.author, published: true});
        const {page, screen} = await screenAs(asUser, appContext, names.editor, tag);
        const authorPage = await (await asUser(names.author)).newPage();
        const reader = new ReaderMetadata(readerPage, tag);
        const settings = new LicenseSettings(page, tag);
        const tool = new PermissionsTool(page, tag, RESET_TEXTS);
        const openPermissions = (item) => screen.openPublicationPage(item.id, 'Permissions & Disclosure');
        await settings.set({yearBasis: 'Use the article\'s publication date'});
        await screen.openPublicationPage(again.id, 'Title & Abstract');
        await screen.unpublish();

        // The default license: before it the unpublished submission's
        // License URL is plain, after it locked with the sentence; holder
        // and year are locked and empty (the control; Rules 11, 12a).
        await openPermissions(unpublished);
        await screen.expectOpenWith('licenseUrl', '');
        await settings.set({license: CC_BY_LABEL});
        await openPermissions(unpublished);
        await screen.expectLocked('licenseUrl', LICENSE_SENTENCE);
        await screen.expectLocked('copyrightHolder', HOLDER_SENTENCE(journalName(tag)));
        await screen.expectLocked('copyrightYear', YEAR_FROM_ARTICLE);

        const logs = new Map();
        for (const item of [published, unpublished, declined, again]) {
            logs.set(item.id, await historyOf(screen, item.id));
        }
        let tasks = await openTasksOf(authorPage, tag);
        const tasksBefore = (await tasks.rowTexts()).sort();
        await tasks.close();

        // The browser's box, answered "Cancel" (Rule 14a).
        expect(await tool.press('dismiss')).toBe(RESET_QUESTION);
        await openPermissions(published);
        await screen.expectOpenWith('copyrightHolder', 'Example Society');

        // Answered "OK" (Rule 14b).
        expect(await tool.press('accept')).toBe(RESET_QUESTION);
        await openPermissions(published);
        await screen.expectOpenWith('copyrightHolder', journalName(tag));
        await screen.expectOpenWith('licenseUrl', CC_BY);
        await reader.expectLive(reader.url(published.id), published.title);
        await reader.expectLicenseBlock({
            copyright: `Copyright (c) ${THIS_YEAR} ${journalName(tag)}`,
            badge: CC_BY_BADGE,
        });

        // Every other submission too, one line in each log (Rule 14b; Side
        // effects). The undated ones' year is not read (A2).
        for (const item of [unpublished, declined, again]) {
            await openPermissions(item);
            await screen.expectOpenWith('copyrightHolder', journalName(tag));
            await screen.expectOpenWith('licenseUrl', CC_BY);
        }
        await screen.expectOpenWith('copyrightYear', '2024');
        for (const item of [published, unpublished, declined, again]) {
            expect(linesGained(logs.get(item.id), await historyOf(screen, item.id)), item.title).toEqual({
                gained: [{user: 'Edna Editor', event: METADATA_UPDATED}],
                lost: [],
            });
        }

        // Nobody else is told: the controls are a "Notify" to the other
        // participant (the mailbox) and one to the Author (Tasks).
        await notify(page, tag, unpublished.id, 'Xena Spare', `Control ${tag}`);
        await pkpMail.expectNone({to: mailOf(names.author), afterControl: {to: mailOf(names.spare), contains: `Control ${tag}`}});
        await notify(page, tag, unpublished.id, 'Ada Author', `Author control ${tag}`);
        tasks = await openTasksOf(authorPage, tag);
        await expect(tasks.row(`Author control ${tag}`)).toHaveCount(1, {timeout: 30_000});
        const tasksAfter = (await tasks.rowTexts()).filter((row) => !row.includes(`Author control ${tag}`));
        expect(tasksAfter.sort()).toEqual(tasksBefore);

        // The second journal: no Settings for the Editor, and a reset with no
        // default license empties the article's own (Actors rows 5, 6; Rule 14b).
        const second = await screenAs(asUser, appContext, plainNames.editor, plain);
        await second.screen.openPublicationPage(linked.id, 'Permissions & Disclosure');
        await second.screen.savePermission('licenseUrl', 'https://example.org/license');
        await second.screen.openPublicationPage(linked.id, 'Permissions & Disclosure');
        await second.screen.expectOpenWith('licenseUrl', 'https://example.org/license');
        const secondTool = new PermissionsTool(second.page, plain, RESET_TEXTS);
        await secondTool.open();
        const menu = new EditorialDashboardPage(second.page, plain).sideNav();
        await expect(menu.getByText('Tools', {exact: true})).toHaveCount(1);
        await expect(menu.getByText('Settings', {exact: true})).toHaveCount(0);
        await expect(menu.getByText('Distribution', {exact: true})).toHaveCount(0);
        await second.page.goto(`/index.php/${plain}/management/settings/distribution`);
        await expect(second.page.getByText('The current role does not have access to this operation.')).toBeVisible();
        await secondTool.press('accept');
        await second.screen.openPublicationPage(linked.id, 'Permissions & Disclosure');
        await second.screen.expectOpenWith('licenseUrl', '');
    });

    test('S8: the data availability statement reaches the reader', async ({asUser, ojsApi, appContext, page: readerPage}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const names = await seedJournal(ojsApi, tag, {issues: [{...CURRENT, published: true}]});
        const article = await seed(ojsApi, `${tag}s`, {context: tag, submitter: names.author, ...IN_PRODUCTION});
        const {page, screen} = await screenAs(asUser, appContext, names.manager, tag);
        const reader = new ReaderMetadata(readerPage, tag);
        const metadata = new MetadataSettings(page, tag);
        const license = new LicenseSettings(page, tag);
        const statement = 'Data are held by the authors.';
        const field = 'Data Availability Statement';
        await license.set({terms: TERMS, license: CC_BY_LABEL});

        // The setting: a field on "Metadata", no page of its own (Rule 16).
        await screen.openPublicationPage(article.id, 'Metadata');
        await screen.expectFields(['Keywords']);
        const pages = await screen.publicationPages();
        await metadata.set({[STATEMENT_BOX]: true});
        await screen.openPublicationPage(article.id, 'Metadata');
        await screen.expectFields(['Keywords', field]);
        expect(await screen.publicationPages()).toEqual(pages);

        // The statement, and the reader's page (Rules 4, 15b).
        await screen.typeStatement(statement);
        await screen.saveForm();
        await screen.publishInto(CURRENT_LABEL);
        await reader.expectLive(reader.url(article.id), article.title);
        await reader.expectStatementAboveLicense(statement);

        // Disabled: the field goes, the reader keeps the text (Rules 15b, 16).
        await metadata.set({[STATEMENT_BOX]: false});
        await screen.openPublicationPage(article.id, 'Metadata');
        await screen.expectFields(['Keywords']);
        await reader.expectLive(reader.url(article.id), article.title);
        await reader.expectStatementAboveLicense(statement);

        // A second version with its own holder and license; the first one's
        // page keeps its own (Rule 15d).
        await screen.createNewVersion();
        await screen.openPublicationPage(article.id, 'Permissions & Disclosure');
        await screen.expectVersion(2);
        await screen.permissionBox('copyrightHolder').fill('Example Society');
        await screen.savePermission('licenseUrl', CC_BY_NC);
        await screen.pressPublishDirect('Publish');
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
        const newest = {copyright: `Copyright (c) ${THIS_YEAR} Example Society`, badge: CC_BY_NC_BADGE};
        const first = {copyright: `Copyright (c) ${THIS_YEAR} ${journalName(tag)}`, badge: CC_BY_BADGE};
        await reader.expectLive(reader.url(article.id), article.title);
        await reader.expectLicenseBlock({...newest, terms: TERMS});
        const firstAddress = String(await reader.versionLines().last().getByRole('link').getAttribute('href'));
        const firstVersion = reader.url(article.id, firstAddress.split('/version/')[1]);
        await reader.expectLive(firstVersion, article.title);
        await reader.expectLicenseBlock({...first, terms: TERMS});

        // New License Terms reach both (Rule 15d).
        const newTerms = 'Reuse with credit and notice.';
        await license.set({terms: newTerms});
        await reader.expectLive(reader.url(article.id), article.title);
        await reader.expectLicenseBlock({...newest, terms: newTerms});
        await reader.expectLive(firstVersion, article.title);
        await reader.expectLicenseBlock({...first, terms: newTerms});
    });

    test('S9: copyright year from the issue', async ({asUser, ojsApi, appContext, page: readerPage}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s9', testInfo);
        const lastYear = THIS_YEAR - 1;
        const later = {volume: 3, number: 1, year: THIS_YEAR + 1};
        const names = await seedJournal(ojsApi, tag, {
            issues: [
                {volume: 1, number: 1, year: lastYear, published: true, datePublished: `${lastYear}-06-15`},
                NEXT,
                later,
            ],
        });
        const own = {context: tag, submitter: names.author};
        const dated = await seed(ojsApi, `${tag}a`, {...own, ...IN_PRODUCTION});
        const undated = await seed(ojsApi, `${tag}b`, {...own, ...IN_PRODUCTION});
        const unpublished = await seed(ojsApi, `${tag}c`, {...own, ...IN_PRODUCTION});
        const scheduled = await seed(ojsApi, `${tag}d`, {...own, published: true, issue: later});
        const {page, screen} = await screenAs(asUser, appContext, names.manager, tag);
        const reader = new ReaderMetadata(readerPage, tag);
        const openPermissions = (item) => screen.openPublicationPage(item.id, 'Permissions & Disclosure');
        await new LicenseSettings(page, tag).set({license: CC_BY_LABEL});

        // Control: the year locked before the publish (Fields).
        await openPermissions(dated);
        await screen.expectLocked('copyrightYear', YEAR_FROM_ISSUE);

        // The dated issue (Rules 12c, 15a).
        await screen.publishInto(`Vol. 1 No. 1 (${lastYear})`);
        await openPermissions(dated);
        await screen.expectOpenWith('copyrightYear', String(lastYear));
        await reader.expectLive(reader.url(dated.id), dated.title);
        await reader.expectLicenseBlock({copyright: `Copyright (c) ${lastYear} ${journalName(tag)}`, badge: CC_BY_BADGE});

        // The issue without a date: nothing filled while scheduled, this
        // year once the issue is published (Rules 12a, 12c).
        await screen.openPublicationPage(undated.id, 'Title & Abstract');
        await screen.scheduleInto(NEXT_LABEL);
        await openPermissions(undated);
        await screen.expectLocked('copyrightYear', YEAR_FROM_ISSUE);
        await new IssuesScreen(page, tag).publish(NEXT_LABEL);
        await openPermissions(undated);
        await screen.expectPublicationStatus('Published');
        await screen.expectOpenWith('copyrightYear', String(THIS_YEAR));

        // The reset on the issue basis (Rule 14c).
        await openPermissions(scheduled);
        await screen.expectPublicationStatus('Scheduled');
        await screen.expectLocked('copyrightYear', YEAR_FROM_ISSUE);
        await new PermissionsTool(page, tag, RESET_TEXTS).press('accept');
        for (const [item, status, year] of [
            [dated, 'Published', lastYear],
            [unpublished, 'Unscheduled', THIS_YEAR],
            [scheduled, 'Scheduled', THIS_YEAR],
        ]) {
            await openPermissions(item);
            await screen.expectPublicationStatus(status);
            await screen.expectOpenWith('copyrightYear', String(year));
        }
    });

    test('S12: an assistant saves only with the permission', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const article = await seed(ojsApi, tag, {
            decisions: ['accept'],
            participants: [{username: 'copyeditor.carla', role: 'copyeditor'}],
        });
        const scratch = `${tag}b`;
        const names = await seedJournal(ojsApi, scratch, {
            people: ['managerLayout'],
            users: [{username: 'admin', roles: ['manager', 'layoutEditor']}],
        });
        const assigned = await seed(ojsApi, `${scratch}a`, {
            context: scratch,
            submitter: names.author,
            ...IN_PRODUCTION,
            participants: [names.managerLayout, 'admin'].map((username) => ({username, role: 'layoutEditor'})),
        });
        const unassigned = await seed(ojsApi, `${scratch}u`, {context: scratch, submitter: names.author});
        const {page: managerPage, screen: manager} = await screenAs(asUser, appContext, MANAGER);
        const {screen: copyeditor} = await screenAs(asUser, appContext, 'copyeditor.carla');

        // Control: the manager, not assigned, saves and sees "Change"
        // (Rule 2; Actors rows 3, 4).
        await manager.openPublicationPage(article.id, 'Title & Abstract');
        await manager.expectLanguage('English', {change: true});
        await manager.typeInto('subtitle', 'A field note');
        await manager.saveForm();

        // The assignment's box arrives unticked (Rule 2).
        const participants = new ParticipantsPanel(managerPage, JOURNAL);
        await participants.goto(article.id, {menuKey: 'workflow_4'});
        const window = await participants.openEdit('Carla Copyeditor');
        await expect(window.metadataBox()).not.toBeChecked();
        await window.cancel();

        // Without the permission: "Save" disabled, the fields open, nothing
        // kept, no "Change" (Rules 10, 13a; Actors rows 3, 4).
        await copyeditor.openPublicationPage(article.id, 'Title & Abstract');
        await copyeditor.expectHolds('subtitle', 'A field note');
        await expect(copyeditor.formSave()).toBeDisabled();
        await expect(copyeditor.prefix()).toBeEditable();
        await copyeditor.expectLanguage('English', {change: false});
        await copyeditor.prefix().fill('The');
        await copyeditor.openPublicationPage(article.id, 'Title & Abstract');
        await expect(copyeditor.prefix()).toHaveValue('');

        // The permission granted: "Save" and "Change" (Rules 2, 4, 13a).
        await allowChanges(managerPage, JOURNAL, article.id, 'workflow_4', 'Carla Copyeditor');
        await copyeditor.openPublicationPage(article.id, 'Title & Abstract');
        await expect(copyeditor.formSave()).toBeEnabled();
        await copyeditor.prefix().fill('The');
        await copyeditor.saveForm();
        await copyeditor.openPublicationPage(article.id, 'Title & Abstract');
        await expect(copyeditor.prefix()).toHaveValue('The');
        await copyeditor.expectLanguage('English', {change: true});

        // A manager and an administrator assigned in another role alone
        // (Rule 2; Actors row 3).
        for (const username of [names.managerLayout, 'admin']) {
            await test.step(username, async () => {
                const {screen} = await screenAs(asUser, appContext, username, scratch);
                await screen.openPublicationPage(assigned.id, 'Title & Abstract');
                await screen.expectHolds('title', assigned.title);
                await expect(screen.formSave()).toBeDisabled();
                await screen.openPublicationPage(unassigned.id, 'Title & Abstract');
                await screen.prefix().fill('The');
                await screen.saveForm();
            });
        }

        // Control: the manager's page is as before (Rule 2; Actors row 4).
        await manager.openPublicationPage(article.id, 'Title & Abstract');
        await manager.expectLanguage('English', {change: true});
        await manager.typeInto('subtitle', 'A second note');
        await manager.saveForm();
    });

    test('S14: a journal that takes metadata in a second language', async ({asUser, ojsApi, appContext, page: readerPage}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s14', testInfo);
        const names = await seedJournal(ojsApi, tag, {
            context: BILINGUAL,
            metadata: {keywords: 'enable', dataAvailability: 'enable'},
            issues: [{...CURRENT, published: true}],
        });
        const own = {context: tag, submitter: names.author};
        const article = await seed(ojsApi, `${tag}s`, {...own, ...IN_PRODUCTION});
        const other = await seed(ojsApi, `${tag}o`, own);
        const {page, screen} = await screenAs(asUser, appContext, names.manager, tag);
        const languages = new SubmissionLanguages(page, tag);
        const openTitle = (item) => screen.openPublicationPage(item.id, 'Title & Abstract');
        await new LicenseSettings(page, tag).set({terms: TERMS, license: CC_BY_LABEL});
        await languages.set(FRENCH, 'Submissions', false);
        await languages.set(FRENCH, 'Metadata', false);
        await openTitle(article);
        await screen.expectFields(['Prefix', 'Title', 'Subtitle', 'Abstract']);
        await expect(screen.languageButton(FRENCH)).toHaveCount(0);

        // The language added (Rule 3; Settings).
        await languages.set(FRENCH, 'Metadata', true);
        await expect(await languages.columnBox(FRENCH, 'Submissions')).not.toBeChecked();
        await openTitle(article);
        await expect(screen.languageButton(FRENCH)).toBeVisible();
        await expect(screen.languageBar()).toContainText('English');
        await expect(screen.languageButton('English')).toHaveCount(0);

        // The second column (Rule 3; Fields).
        await screen.openColumn(FRENCH, 'fr_CA');
        await expect(screen.columnBoxes('fr_CA')).toHaveCount(4);
        for (const box of await screen.columnBoxes('fr_CA').all()) {
            await expect(box.locator('.pkpFormFieldLabel')).toContainText(FRENCH);
        }
        for (const locale of ['en', 'fr_CA']) {
            await screen.expectGlobe(`titleAbstract-title-control-${locale}`, '1/2 languages completed');
        }
        await screen.closeColumn(FRENCH, 'fr_CA');

        // A French title: the column stays at "Save" (Rules 3, 4).
        await screen.openColumn(FRENCH, 'fr_CA');
        await screen.typeInto('title', 'Un carnet de terrain', 'fr_CA');
        await screen.saveForm();
        await expect(screen.columnBoxes('fr_CA')).toHaveCount(4);
        await openTitle(article);
        await screen.openColumn(FRENCH, 'fr_CA');
        await screen.expectHolds('title', 'Un carnet de terrain', 'fr_CA');

        // "Metadata": the column closes at "Save" (Rules 3, 7a). The page is
        // opened by its address: reached in the side menu from "Title &
        // Abstract", it keeps the column open after "Save".
        await screen.openPublicationPage(article.id, 'Metadata');
        await expect(screen.termBox('keywords')).toBeVisible();
        await expect(screen.columnBoxes('fr_CA')).toHaveCount(0);
        await screen.openColumn(FRENCH, 'fr_CA');
        await screen.enterTerm('keywords', 'marées', 'fr_CA');
        await screen.typeStatement('Données chez les auteurs.', 'fr_CA');
        await screen.saveForm();
        await expect(screen.columnBoxes('fr_CA')).toHaveCount(0);
        await screen.openPublicationPage(article.id, 'Metadata');
        await screen.openColumn(FRENCH, 'fr_CA');
        await expect(screen.termChip('keywords', 'marées', 'fr_CA')).toHaveCount(1);
        await screen.expectStatement('<p>Données chez les auteurs.</p>', 'fr_CA');

        // Not a submission language (Rule 13b).
        await screen.expectLanguage('English', {change: true});
        await screen.openLanguagePanel(article.title);
        await screen.expectPanelLanguages(['English'], 'English');
        await screen.confirmLanguage('Metadata');
        await screen.expectLanguage('English', {change: true});

        // The reader's page in each language (Rule 15c).
        await screen.publishInto(CURRENT_LABEL);
        const english = new ReaderMetadata(readerPage, `${tag}/en`);
        await english.expectLive(english.url(article.id), article.title);
        await english.expectStatementAboveLicense('Données chez les auteurs.');
        const french = new ReaderMetadata(readerPage, `${tag}/fr_CA`);
        await french.expectLive(french.url(article.id), 'Un carnet de terrain');
        await expect(readerPage.locator('html')).toHaveAttribute('lang', /^fr/);
        await expect(french.licenseBlock()).toContainText(TERMS);

        // The language taken off: its button stays where there is French
        // text and is gone where there is none, the control (Rule 3).
        await openTitle(other);
        await expect(screen.languageButton(FRENCH)).toBeVisible();
        await languages.set(FRENCH, 'Metadata', false);
        await openTitle(article);
        await expect(screen.languageButton(FRENCH)).toBeVisible();
        await openTitle(other);
        await screen.expectFields(['Prefix', 'Title', 'Subtitle', 'Abstract']);
        await expect(screen.languageButton(FRENCH)).toHaveCount(0);
    });
});
