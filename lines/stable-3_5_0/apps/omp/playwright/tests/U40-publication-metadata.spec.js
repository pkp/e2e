// @ts-check
/**
 * @file playwright/tests/U40-publication-metadata.spec.js
 *
 * Publication metadata — OMP suite of stable-3_5_0: one test per canonical
 * scenario the spec runs on a press (S1–S8, S12 and S14 common, S10 and S13
 * press-only; S9 is the journal's issue-year scenario and S11 the preprint
 * server's wizard license), in the press's own words: Press Manager,
 * monograph, the book's page. What a press does its own way rides inside the
 * common tests: no abstract requirement or word counter (OMP2, S1), the
 * copyright line printed apart from the "License" block and the label
 * "License" on a plain link (OMP1, S5, S7), the language panel that asks for
 * the title only (S6), the reset's own confirm sentence read only as "not the
 * journal's" (OMP3, S7), the Edited Volume's chapter field (OMP4, S10) and
 * the Thema subject categories (S13; no step types a category's heading in
 * full, OMP6). The bullets marked {OJS} or {OJS OPS} do not run here.
 * Spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out; 🐞 findings are never asserted as contract,
 * PRINCIPLES M3, and a claim parked on an open ❓ is not a coverage gap):
 * A2, A4, A13, A15, A19, A22, A23, A25, A27–A31, A33–A35, A38, OMP5, OMP6,
 * OPS3 (🐞); A3, A5, A6, A8, A11, A12, A14, A20, A24, A26, A32, A36, A37,
 * A39, OMP3, OMP7, OPS2 (❓).
 *
 * Seeding: scenario endpoints only, except what has no key and the spec's
 * footnotes set on screen: a press's license, terms and copyright holder, an
 * unpublished item that was published, a second version, a language taken off
 * the "Languages" list. S3, S4 and S12 run on the seeded press with the ready
 * accounts and only add their own tagged submissions; every other test (and
 * S12's other-role bullet) seeds its own scratch press with throwaway
 * accounts whose addresses carry app + test, because it changes press
 * settings, rewrites every submission in the press, or reads a mailbox.
 * publicknowledge and the seeded users are never changed (A7). Every absence
 * is a settled read paired with a positive control taken the same way; a
 * mailbox silence is bounded by a discussion email the test itself sends to
 * a second throwaway account (A8, `pkpMail.expectNone`). Everything runs in
 * the parallel `omp` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    PublicationScreen,
    BookPage,
    termControl,
    typeTerm,
    clearTerm,
    enterTerm,
    pickTerm,
    removeTerm,
    expectTermChips,
    openTermTooltip,
    closeTermTooltip,
} = require('../pages/PublicationPages.js');
const {
    FORM_TEXT,
    MetadataSettings,
    LicenseSettings,
    SubmissionLanguages,
    PermissionsTool,
} = require('../../../../shared/playwright/pages/PublicationMetadataPages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const wizard = require('../pages/SubmissionWizardPages.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {EditorialChrome} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {DiscussionList, PagePrompts} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');

const PK = 'publicknowledge';
/** The seeded press and the bilingual scratch presses print their public pages under a language. */
const PK_READER = `${PK}/en`;
const TITLE_PAGE = 'Title & Abstract';
const PERMISSIONS_PAGE = 'Permissions & Disclosure';
const IN_PRODUCTION = ['skipExternalReview', 'sendToProduction'];
const FRENCH = 'French (Canada)';
const YEAR = new Date().getFullYear();

const CC_BY = 'https://creativecommons.org/licenses/by/4.0';
const CC_BY_NC = 'https://creativecommons.org/licenses/by-nc/4.0';
const CC_BY_NAME = 'CC Attribution 4.0';
const CC_BY_SENTENCE =
    'This work is licensed under a Creative Commons Attribution 4.0 International License.';
const CC_BY_NC_SENTENCE =
    'This work is licensed under a Creative Commons Attribution-NonCommercial 4.0 International License.';
const TERMS = 'Reuse with credit.';
const STATEMENT = 'Data are held by the authors.';
const licenseSentence = (license) => `The license will be set automatically to ${license} when this is published.`;
const holderSentence = (holder) => `Copyright will be assigned automatically to ${holder} when this is published.`;
const YEAR_SENTENCE = 'The copyright year will be set automatically based on the publication date.';

const METADATA_UPDATED = 'Submission metadata updated';
/** The journal's reset sentence (Rule 14); a press asks in other words (OMP3). */
const JOURNAL_RESET_CONFIRM =
    'Are you sure you wish to reset permissions data for all articles? This action can not be undone.';
const RESET = {
    button: 'Reset Monograph Permissions',
    done: 'Monograph permissions were successfully reset.',
};
const LANGUAGE_WARNING =
    'Before changing the submission language, ensure you have filled out the following metadata fields to maintain ' +
    'system integrity. Also, note that contributor information and file names will be copied from previously entered information.';

/** S13's sentences: the Subjects help, the refusals, the wizard's Review banner. */
const THEMA_HELP =
    'Select the Thema subject categories that best describe the subject and scope of the book. ' +
    'The first category listed is treated as the main subject. Do not assign a category together ' +
    'with one of its parent categories.';
const THEMA_ONLY_HELP = 'Only Thema subject categories can be selected. Free-text subjects are not allowed.';
const THEMA_PARENT_REFUSAL =
    'Do not assign a Thema category together with one of its broader parent categories (FJ and FJH). ' +
    'Keep only the more specific category.';
const themaFreeTextRefusal = (terms) =>
    'This press only accepts subjects from the Thema subject classification. Remove these free-text ' +
    `subjects or replace them with Thema subject categories: ${terms}.`;
const WIZARD_PROBLEMS =
    'There are one or more problems that need to be fixed before you can submit. Please review the ' +
    'information below and make the requested changes.';
const THEMA_ONLY = 'Only allow Thema subject categories.';
const THEMA_ALLOW = 'Allow free-text subjects alongside Thema subject categories.';

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A rich-text box that holds this text alone, in a paragraph of its own or not. */
const holding = (text) => new RegExp(`^(<p>)?${escapeRegExp(text)}(</p>)?$`);

/** A list entry that is the typed text alone. */
const typedEntry = (text) => new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);

/** A Thema entry: its heading, its code (any code when omitted) and the word "thema". */
const themaEntry = (heading, code = '[A-Z0-9]+') =>
    new RegExp(`^\\s*${escapeRegExp(heading)}\\s*${code}\\s*thema\\s*$`);

/** A Thema entry whose code ends in FJH without being FJH. */
const OTHER_FJH_ENTRY = /[A-Z0-9]FJH\s*thema\s*$/;

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u40omp${scenario}w${testInfo.parallelIndex}${Math.random()
        .toString(36)
        .slice(2, 8)}`;
}

/** A throwaway user spec for `createContext`; its address names app + test. */
function scratchUser(tag, suffix, givenName, familyName, roles, more = {}) {
    const username = `${tag}${suffix}`;
    return {username, givenName, familyName, email: `${username}@mail.test`, roles, ...more};
}

/** The publishing screen on a new page signed in as the account. */
async function screenFor(asUser, username, contextPath) {
    return new PublicationScreen(await (await asUser(username)).newPage(), contextPath);
}

/** A participant's "Edit Assignment" on a stage; the caller answers the window. */
async function openAssignment(screen, submissionId, menuKey, name, role) {
    const panel = new ParticipantsPanel(screen.page, screen.contextPath);
    await panel.goto(submissionId, {menuKey});
    return panel.openEdit(name, role);
}

/** Tick "Allow this person to make changes to the publication…", which stands unticked, and press "OK". */
async function permitChanges(screen, submissionId, menuKey, name, role) {
    const assignment = await openAssignment(screen, submissionId, menuKey, name, role);
    await expect(assignment.metadataBox()).not.toBeChecked();
    await assignment.metadataBox().check();
    await assignment.ok();
}

/** The page's notices (the toast) carrying `text`. */
function pageNotice(page, text) {
    return page.locator('.app__notifications .pkpNotification').filter({hasText: text});
}

/** Whether `first` comes before `second` in the page's document order. */
async function comesBefore(first, second) {
    const other = await second.elementHandle();
    return first.evaluate(
        (a, b) => Boolean(b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING),
        other
    );
}

// Traces are kept for this file's failures (docs/tracking/ci-triage.md flake
// watch, 2026-09-15); the option is worker-scoped, so it cannot sit on one test.
test.use({trace: 'retain-on-failure'});

test.describe('Publication metadata (U40)', () => {
    test('S1: edit the title and abstract', {tag: '@smoke'}, async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const author = scratchUser(tag, 'au', 'Ada', 'Author', ['author']);
        const other = scratchUser(tag, 'b', 'Bea', 'Author', ['author']);
        await ompApi.createContext({
            tag,
            users: [scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']), author, other],
        });
        const [{submissionId}, otherSubmission] = await Promise.all([
            ompApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author.username,
                title: `Submission ${tag}`,
            }),
            ompApi.createSubmission({
                tag: `${tag}b`,
                context: tag,
                submitter: other.username,
                title: `Other ${tag}`,
            }),
        ]);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        const italicTitle = new RegExp(`Submission <(em|i)>${tag}</(em|i)>`);

        // The control's starting point: the log's lines before any save.
        const linesBefore = await screen.countLogLines(submissionId, METADATA_UPDATED);

        // "Title & Abstract" under its heading, its four boxes, filled with
        // what the author entered; a press counts no words (OMP2).
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        await screen.expectFields(['Prefix', 'Title', 'Subtitle', 'Abstract']);
        await expect(screen.primaryColumn().getByText('Examples: A, The', {exact: true})).toBeVisible();
        await expect(screen.prefix()).toHaveValue('');
        await screen.expectHolds('title', holding(`Submission ${tag}`));
        await screen.expectHolds('subtitle', '');
        await screen.expectHolds('abstract', holding(`Seeded abstract for ${tag}s.`));
        await expect(screen.primaryColumn().getByText(/Word Count:/)).toHaveCount(0);

        // The save: prefix, subtitle, one word of the title italic, abstract.
        await screen.prefix().fill('The');
        await screen.typeInto('subtitle', 'A field note');
        await screen.italicizeLastTitleWord(tag);
        await screen.typeInto('abstract', 'Revised abstract.');
        await screen.saveForm();

        // An empty Title: refused under the box and at the foot, unsent.
        await screen.typeInto('title', '');
        await screen.saveFormRefusedInBrowser(
            screen.fieldMessage('titleAbstract-title-control-en', FORM_TEXT.required)
        );

        // An empty Abstract: with the title back "Save" can be pressed, and
        // a press saves without an abstract (OMP2).
        await screen.typeInto('title', `Submission ${tag}`);
        await expect(screen.formSave()).toBeEnabled();
        await screen.typeInto('abstract', '');
        await screen.saveForm();
        await expect(
            screen.fieldMessage('titleAbstract-abstract-control-en', FORM_TEXT.required)
        ).toHaveCount(0);

        // After a reload everything is as saved.
        await screen.typeInto('abstract', 'Revised abstract.');
        await screen.italicizeLastTitleWord(tag);
        await screen.saveForm();
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        await expect(screen.prefix()).toHaveValue('The');
        await screen.expectHolds('subtitle', holding('A field note'));
        await screen.expectHolds('title', italicTitle);
        await screen.expectHolds('abstract', holding('Revised abstract.'));

        // The dashboard's list reads the title with its prefix.
        const dashboard = new EditorialDashboardPage(screen.page, tag);
        await dashboard.gotoView('active');
        await expect(await dashboard.findRowByTag(`Submission ${tag}`)).toContainText(`The Submission ${tag}`);

        // The log: one line per "Saved" (three), none for the refusal.
        await expect
            .poll(() => screen.countLogLines(submissionId, METADATA_UPDATED), {timeout: 30_000})
            .toBe(linesBefore + 3);
        expect(await screen.countLogLines(submissionId, METADATA_UPDATED, 'Mona Manager')).toBe(3);

        // The mailbox: nothing for the submission's Author, bounded by the
        // email of a discussion started with the other author on their own
        // monograph.
        const discussions = new DiscussionList(screen.page, tag, {heading: 'Pre-Review Discussions'});
        await discussions.gotoEditorial(otherSubmission.submissionId, 'workflow_1');
        const subject = `Control ${tag}`;
        await discussions.addDiscussion({subject, message: `Control message ${tag}.`, tick: ['Bea Author']});
        await pkpMail.expectNone({to: author.email, afterControl: {to: other.email, subject}});
    });

    test('S2: the Metadata page follows the press\'s setup', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const otherTag = `${tag}x`;
        await Promise.all([
            ompApi.createContext({
                tag,
                users: [
                    scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']),
                    scratchUser(tag, 'au', 'Ada', 'Author', ['author']),
                ],
            }),
            ompApi.createContext({
                tag: otherTag,
                users: [scratchUser(otherTag, 'au', 'Ola', 'Author', ['author'])],
            }),
        ]);
        // The suggestion sources (footnote s2): a published, an unpublished
        // and a scheduled book of this press, and a published one of another.
        const source = (suffix, keyword, more = {}) =>
            ompApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: `${tag}au`,
                title: `Source ${suffix} ${tag}`,
                keywords: [keyword],
                ...more,
            });
        const published = {decisions: IN_PRODUCTION, published: true};
        const [{submissionId}] = await Promise.all([
            ompApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${tag}`,
            }),
            source('p', 'tidal mixing', published),
            source('u', 'tidal pools'),
            source('f', 'tidal ebb', {...published, datePublished: '2031-03-04'}),
            source('o', 'tidal bores', {...published, context: otherTag, submitter: `${otherTag}au`}),
        ]);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        const settings = new MetadataSettings(screen.page, tag);
        const coverage = () => screen.box('metadata-coverage-control-en');

        // Control: what a fresh press has ticked of this feature's items
        // ("Enable references metadata" is ticked too, another feature's
        // section), and the page it makes.
        await settings.open();
        expect((await settings.tickedItems()).filter((item) => item !== 'Enable references metadata')).toEqual([
            'Enable keyword metadata',
            'Enable type metadata',
        ]);
        await expect(settings.radio('Ask the author to suggest keywords during submission.')).toBeChecked();
        await expect(settings.radio('Do not request the type from the author during submission.')).toBeChecked();
        await screen.openPublicationPage(submissionId, 'Metadata');
        await expect(screen.termBox('keywords')).toBeVisible({timeout: 30_000});
        await expect(screen.formSave()).toBeVisible();

        // Nothing enabled: the message, no "Save".
        await settings.untickEveryItem();
        await screen.openPublicationPage(submissionId, 'Metadata');
        await expect(
            screen.primaryColumn().getByText('No metadata fields are currently enabled.', {exact: true})
        ).toBeVisible({timeout: 30_000});
        await expect(screen.formSave()).toHaveCount(0);

        // Two items enabled: exactly those two.
        await settings.set({'Enable keyword metadata': true, 'Enable coverage metadata': true});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords', 'Coverage']);

        // Keywords: Enter makes a chip, its button takes it away; a term
        // nobody used before is a chip as well; both survive a reload.
        const newTerm = `benthic flux ${tag}`;
        await screen.enterTerm('keywords', 'ocean acidification');
        await screen.termChip('keywords', 'ocean acidification').click();
        await expect(screen.termChips('keywords')).toHaveCount(0);
        await screen.enterTerm('keywords', 'ocean acidification');
        await screen.enterTerm('keywords', newTerm);
        await expect(screen.termChips('keywords')).toHaveCount(2);
        await screen.saveForm();
        await screen.openPublicationPage(submissionId, 'Metadata');
        await expect(screen.termChip('keywords', 'ocean acidification')).toBeVisible({timeout: 30_000});
        await expect(screen.termChip('keywords', newTerm)).toBeVisible();
        await expect(screen.termChips('keywords')).toHaveCount(2);

        // Keyword suggestions: the stem offers the published book's term
        // alone; that term in full is listed once, as the typed text.
        await screen.typeTerm('keywords', 'tidal');
        await screen.expectTermOptions(['tidal', 'tidal mixing']);
        await screen.clearTerm('keywords');
        await screen.typeTerm('keywords', 'tidal mixing');
        await screen.expectTermOptions(['tidal mixing']);
        await screen.clearTerm('keywords');

        // Coverage off and on: the field goes and its value comes back.
        await coverage().fill('Pacific, 2020s');
        await screen.saveForm();
        await settings.set({'Enable coverage metadata': false});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords']);
        await settings.set({'Enable coverage metadata': true});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await expect(coverage()).toHaveValue('Pacific, 2020s', {timeout: 30_000});

        // Publisher ID, last on the page.
        await settings.set({'Enable for Monographs': true});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords', 'Coverage', 'Publisher ID']);
    });

    test('S3: the Author before and after publication', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: PK,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
            decisions: IN_PRODUCTION,
        });
        const author = await screenFor(asUser, 'author.alex', PK);
        const manager = await screenFor(asUser, 'manager.maya', PK);
        const prompts = new PagePrompts(author.page);
        const openAsAuthor = () => author.openPublicationPage(submissionId, TITLE_PAGE, {author: true});

        // The author view: the two pages, and no "Permissions & Disclosure",
        // which the manager's menu has.
        await openAsAuthor();
        const authorPages = await author.publicationPages();
        expect(authorPages).toEqual(expect.arrayContaining([TITLE_PAGE, 'Metadata']));
        expect(authorPages).not.toContain(PERMISSIONS_PAGE);
        await manager.openPublicationPage(submissionId, TITLE_PAGE);
        expect(await manager.publicationPages()).toContain(PERMISSIONS_PAGE);

        // The fields shown, "Save" disabled, nothing typed kept on reload.
        await author.expectHolds('title', holding(`Submission ${tag}`));
        await expect(author.formSave()).toBeDisabled();
        await author.prefix().fill('The');
        await expect(author.prefix()).toHaveValue('The');
        await openAsAuthor();
        await author.expectHolds('title', holding(`Submission ${tag}`));
        await expect(author.prefix()).toHaveValue('');

        // An unsaved edit: another page and back, no prompt, Prefix empty.
        await author.prefix().fill('The');
        await expect(author.prefix()).toHaveValue('The');
        prompts.seen.length = 0;
        await author.selectPage('Metadata');
        await expect(author.page.getByRole('dialog')).toHaveCount(1);
        await author.selectPage(TITLE_PAGE);
        await expect(author.prefix()).toHaveValue('', {timeout: 30_000});
        expect(prompts.count(), 'boxes the browser raised').toBe(0);

        // Publishing, on screen: "Status: Published".
        await manager.publish('Published');

        // The published version: the Author's banner, "Save" disabled.
        const expectReadOnly = async () => {
            await expect(author.publishedLock()).toBeVisible({timeout: 30_000});
            await expect(author.formSave()).toBeDisabled({timeout: 30_000});
        };
        await openAsAuthor();
        await expectReadOnly();

        // The permission ticked again: the published version stays read-only.
        await permitChanges(manager, submissionId, 'workflow_5', 'Alex Author', 'Author');
        const assignment = await openAssignment(manager, submissionId, 'workflow_5', 'Alex Author', 'Author');
        await expect(assignment.metadataBox()).toBeChecked();
        await assignment.cancel();
        await openAsAuthor();
        await expectReadOnly();

        // A new version: two kinds of line in the log.
        const VERSION_CREATED = 'A new version was created.';
        const updatedBefore = await manager.countLogLines(submissionId, METADATA_UPDATED);
        expect(await manager.countLogLines(submissionId, VERSION_CREATED)).toBe(0);
        await manager.openPublicationPage(submissionId, TITLE_PAGE);
        await manager.addVersion(2);
        await expect
            .poll(() => manager.countLogLines(submissionId, VERSION_CREATED), {timeout: 30_000})
            .toBe(1);
        expect(await manager.countLogLines(submissionId, METADATA_UPDATED)).toBeGreaterThan(updatedBefore);

        // The Author chooses it in "All Versions": no banner where the first
        // version has one, "Save" disabled here as well, nothing kept.
        await openAsAuthor();
        await author.chooseVersion(1);
        await expectReadOnly();
        await author.chooseVersion(2);
        await expect(author.publishedLock()).toHaveCount(0, {timeout: 30_000});
        await author.expectHolds('title', holding(`Submission ${tag}`));
        await expect(author.formSave()).toBeDisabled();
        await author.prefix().fill('The');
        await expect(author.prefix()).toHaveValue('The');
        await openAsAuthor();
        await author.expectVersion(2);
        await author.expectHolds('title', holding(`Submission ${tag}`));
        await expect(author.prefix()).toHaveValue('');

        // Each version's own copy: saved on the new one, the published one's
        // Prefix is still empty.
        await manager.openPublicationPage(submissionId, TITLE_PAGE);
        await manager.expectVersion(2);
        await manager.expectHolds('title', holding(`Submission ${tag}`));
        await manager.prefix().fill('The');
        await manager.saveForm();
        await manager.chooseVersion(1);
        await expect(manager.prefix()).toHaveValue('', {timeout: 30_000});

        // Control, before the unpublish: the manager edits the published
        // version under the warning.
        await expect(manager.publishedWarning()).toBeVisible();
        await expect(manager.formSave()).toBeEnabled();

        // After an unpublish the Author saves on the new version.
        await manager.takeBack('Unpublish');
        await openAsAuthor();
        await author.expectVersion(2);
        await expect(author.prefix()).toHaveValue('The', {timeout: 30_000});
        await expect(author.formSave()).toBeEnabled();
        await author.typeInto('subtitle', 'A field note');
        await author.saveForm();
        await openAsAuthor();
        await author.expectHolds('subtitle', holding('A field note'));
    });

    test('S4: editing a published version', async ({page, asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: PK,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
            decisions: IN_PRODUCTION,
            published: true,
        });
        const book = new BookPage(page, PK_READER);
        const screen = await screenFor(asUser, 'manager.maya', PK);
        const prompts = new PagePrompts(screen.page);

        // Control: the reader's page shows the abstract as submitted.
        await book.open(submissionId, `Submission ${tag}`);
        await expect(book.abstract()).toContainText(`Seeded abstract for ${tag}.`);

        // The banner on every Publication page.
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        const pages = await screen.onEveryPublicationPage((label) =>
            expect(screen.publishedWarning(), `the banner on "${label}"`).toBeVisible({timeout: 30_000})
        );
        expect(pages).toContain(PERMISSIONS_PAGE);

        // The save, and the reader's page after it.
        await screen.selectPage(TITLE_PAGE);
        await screen.expectHolds('abstract', holding(`Seeded abstract for ${tag}.`));
        await screen.typeInto('abstract', 'Abstract after publication.');
        await screen.saveForm();
        await book.open(submissionId, `Submission ${tag}`);
        await expect(book.abstract()).toContainText('Abstract after publication.');
        await expect(book.abstract()).not.toContainText('Seeded abstract');

        // "No" to a new version keeps the unsaved text.
        await screen.expectHolds('subtitle', '');
        await screen.typeInto('subtitle', 'Unsaved');
        await screen.declineVersionDialog(await screen.openVersionDialog());
        await screen.expectHolds('subtitle', holding('Unsaved'));

        // Unpublishing drops it, and only the unpublishing is asked about.
        await screen.takeBack('Unpublish');
        await screen.expectPublicationStatus('Unscheduled');
        await screen.expectHolds('subtitle', '');

        // The publish window closed keeps it.
        await screen.typeInto('subtitle', 'Unsaved');
        await screen.pressPublish();
        await screen.closePublishWindow();
        await screen.expectHolds('subtitle', holding('Unsaved'));

        // A stage opened drops it, with no prompt.
        await screen.selectStage('Production');
        await expect(screen.page.getByRole('dialog')).toHaveCount(1);
        await screen.selectPage(TITLE_PAGE);
        await screen.expectHolds('subtitle', '');
        expect(prompts.count(), 'boxes the browser raised').toBe(0);
    });

    test('S5: copyright and license, from the defaults to the reader', async ({page, asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const bareTag = `${tag}n`;
        const users = (context) => [
            scratchUser(context, 'mg', 'Mona', 'Manager', ['manager']),
            scratchUser(context, 'au', 'Alice', 'Probe', ['author']),
        ];
        await Promise.all([
            ompApi.createContext({tag, users: users(tag)}),
            ompApi.createContext({tag: bareTag, users: users(bareTag)}),
        ]);
        const title = `Submission ${tag}`;
        const bareTitle = `Submission ${bareTag}`;
        const [{submissionId}, {submissionId: bareId}] = await Promise.all([
            ompApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: `${tag}au`,
                title,
                decisions: IN_PRODUCTION,
            }),
            ompApi.createSubmission({
                tag: `${bareTag}s`,
                context: bareTag,
                submitter: `${bareTag}au`,
                title: bareTitle,
                decisions: IN_PRODUCTION,
                published: true,
            }),
        ]);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        await new LicenseSettings(screen.page, tag).set({holder: 'Author', license: CC_BY_NAME, terms: TERMS});
        const book = new BookPage(page, tag);
        const openPermissions = () => screen.openPublicationPage(submissionId, PERMISSIONS_PAGE);

        // The locked fields, each with its sentence and "Override".
        await openPermissions();
        await screen.expectLocked('copyrightHolder', holderSentence('Alice Probe (Author)'));
        await screen.expectLocked('copyrightYear', YEAR_SENTENCE);
        await screen.expectLocked('licenseUrl', licenseSentence(CC_BY_NAME));

        // The override.
        await screen.override('copyrightHolder', 'Example Society');
        await screen.saveForm();

        // A refused License URL, then a refused Copyright Year: the message
        // under the field, nothing saved, the field locked again on reload.
        await screen.override('licenseUrl', 'licence');
        await screen.saveFormRefusedByServer(screen.permissionMessage('licenseUrl', FORM_TEXT.badUrl));
        await openPermissions();
        await screen.expectLocked('licenseUrl', licenseSentence(CC_BY_NAME));
        await screen.override('copyrightYear', 'abcd');
        await screen.saveFormRefusedByServer(screen.permissionMessage('copyrightYear', FORM_TEXT.badInteger));
        await openPermissions();
        await screen.expectLocked('copyrightYear', YEAR_SENTENCE);
        await screen.expectOpenWith('copyrightHolder', 'Example Society');

        // Publishing fills what was left locked; all three can be edited.
        await screen.publish('Published');
        await openPermissions();
        await screen.expectOpenWith('copyrightHolder', 'Example Society');
        await screen.expectOpenWith('copyrightYear', String(YEAR));
        await screen.expectOpenWith('licenseUrl', CC_BY);

        // The reader's page: the line apart (OMP1), the badge, its sentence
        // and the terms; no statement block.
        await book.open(submissionId, title);
        await expect(book.copyrightLine()).toHaveText(`Copyright (c) ${YEAR} Example Society`);
        await expect(book.license().getByRole('heading', {name: 'License', exact: true})).toBeVisible();
        await expect(book.badge()).toHaveCount(1);
        await expect(book.license()).toContainText(CC_BY_SENTENCE);
        await expect(book.license()).toContainText(TERMS);
        await expect(book.license()).not.toContainText('Copyright (c)');
        expect(await comesBefore(book.copyrightLine(), book.license())).toBe(true);
        await expect(book.statementHeading()).toHaveCount(0);

        // Another License URL, then CC0: a plain link labelled "License" in
        // place of the badge, the terms below it.
        for (const address of ['https://example.org/license', 'https://creativecommons.org/publicdomain/zero/1.0/']) {
            await screen.savePermission('licenseUrl', address);
            await book.open(submissionId, title);
            await expect(book.licenseLink()).toHaveAttribute('href', address);
            await expect(book.badge()).toHaveCount(0);
            await expect(book.license()).not.toContainText('This work is licensed under');
            await expect(book.license()).toHaveText(new RegExp(`License\\s*License\\s*${escapeRegExp(TERMS)}\\s*$`));
            await expect(book.copyrightLine()).toHaveText(`Copyright (c) ${YEAR} Example Society`);
        }

        // No Copyright Year: the press's line is gone.
        await screen.savePermission('copyrightYear', '');
        await book.open(submissionId, title);
        await expect(book.licenseLink()).toBeVisible();
        await expect(book.copyrightLine()).toHaveCount(0);

        // The override cleared: locked again after a reload, no line.
        await screen.savePermission('copyrightHolder', '');
        await openPermissions();
        await screen.expectLocked('copyrightHolder', holderSentence('Alice Probe (Author)'));
        await book.open(submissionId, title);
        await expect(book.licenseLink()).toBeVisible();
        await expect(page.getByText('Copyright (c)')).toHaveCount(0);

        // Terms without a license: the heading and the terms, no badge. What
        // stands between the two on a press is OMP5's, left unread.
        await screen.savePermission('licenseUrl', '');
        await book.open(submissionId, title);
        await expect(book.license().getByRole('heading', {name: 'License', exact: true})).toBeVisible();
        await expect(book.license()).toContainText(TERMS);
        await expect(book.badge()).toHaveCount(0);

        // The press without a default license: the press's name, no holder
        // having been chosen, and a plain empty License URL.
        const bare = await screenFor(asUser, `${bareTag}mg`, bareTag);
        await bare.openPublicationPage(bareId, PERMISSIONS_PAGE);
        await bare.expectOpenWith('copyrightHolder', `Scratch context ${bareTag}`);
        await bare.expectOpenWith('licenseUrl', '');
        await expect(bare.permissionSentence('licenseUrl')).toHaveCount(0);

        // A default license refused, nothing saved.
        const bareSettings = new LicenseSettings(bare.page, bareTag);
        await bareSettings.open();
        await expect(bareSettings.radio('Other license URL')).toBeChecked();
        await bareSettings.saveOtherAddressRefused('example.org/license', FORM_TEXT.badUrl);
        await bareSettings.open();
        await expect(bareSettings.otherAddress()).toHaveValue('');

        // Control: no "License" block on that press's book.
        await new BookPage(page, bareTag).open(bareId, bareTitle);
        await expect(book.copyrightLine()).toHaveText(`Copyright (c) ${YEAR} Scratch context ${bareTag}`);
        await expect(book.license()).toHaveCount(0);
    });

    test('S6: change the submission language', async ({page, asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const bilingual = ['en', 'fr_CA'];
        await ompApi.createContext({
            tag,
            context: {supportedLocales: bilingual, supportedSubmissionLocales: bilingual},
            users: [
                scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']),
                scratchUser(tag, 'au', 'Ada', 'Author', ['author'], {affiliation: 'Harbour Institute'}),
            ],
        });
        const seed = (suffix, more) =>
            ompApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${suffix} ${tag}`,
                abstract: 'A short abstract.',
                decisions: IN_PRODUCTION,
                ...more,
            });
        const [{submissionId}, publishedItem, twoVersions, frenchItem] = await Promise.all([
            seed('s', {files: [{file: 'article.pdf'}]}),
            seed('p', {published: true}),
            seed('v', {published: true}),
            seed('f', {
                locale: 'fr_CA',
                title: {fr_CA: `Titre ${tag}`},
                abstract: {fr_CA: 'Un court résumé.'},
            }),
        ]);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        await new LicenseSettings(screen.page, tag).set({holder: 'Author', license: CC_BY_NAME});
        const englishTitle = `Submission s ${tag}`;
        const frenchTitle = 'Second-language title';

        const updatedBefore = await screen.countLogLines(submissionId, METADATA_UPDATED);
        const FILE_LINE = `The metadata for file "article.pdf" was edited by ${tag}mg.`;
        expect(await screen.countLogLines(submissionId, FILE_LINE)).toBe(0);

        // The readout with "Change" on the Publication pages, without it on
        // the stage screens.
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        await screen.expectLanguageOnPublicationPages('English');
        await screen.expectLanguageOnStages('English');

        // Cancel: the panel names the item and offers both languages; the
        // unsaved Subtitle stays.
        await screen.selectPage(TITLE_PAGE);
        await screen.expectHolds('title', holding(englishTitle));
        await screen.typeInto('subtitle', 'Unsaved');
        await screen.openLanguagePanel(englishTitle);
        await screen.expectPanelLanguages(['English', FRENCH], 'English');
        await screen.cancelLanguagePanel();
        await screen.expectLanguage('English', {change: true});
        await screen.expectHolds('subtitle', holding('Unsaved'));

        // The panel's boxes: the warning, a required Title and, on a press,
        // no Abstract.
        await screen.openLanguagePanel(englishTitle);
        await screen.pickPanelLanguage(FRENCH);
        await expect(screen.languagePanel()).toContainText(LANGUAGE_WARNING);
        await expect(screen.panelField('title')).toContainText('Required');
        await screen.expectPanelHolds('title', '');
        await expect(screen.panelFrame('abstract')).toHaveCount(0);
        await expect(screen.languagePanel().locator('iframe')).toHaveCount(1);

        // Confirm: the same page again, in French; English in its column,
        // the unsaved Subtitle gone.
        await screen.typeInPanel('title', frenchTitle);
        await screen.confirmLanguage(TITLE_PAGE);
        await screen.expectLanguage(FRENCH, {change: true});
        await screen.expectHolds('title', holding(frenchTitle), 'fr_CA');
        await screen.openColumn('English', 'en');
        await screen.expectHolds('title', holding(englishTitle));
        await screen.expectHolds('subtitle', '');

        // The Activity Log: the item's line and the file's.
        await expect
            .poll(() => screen.countLogLines(submissionId, METADATA_UPDATED), {timeout: 30_000})
            .toBe(updatedBefore + 1);
        expect(await screen.countLogLines(submissionId, FILE_LINE)).toBeGreaterThan(0);

        // The copied names: French boxes that read as the English ones.
        await screen.openPublicationPage(submissionId, 'Contributors');
        const contributors = new ContributorsScreen(screen.page);
        const contributor = await contributors.openRowEdit('Ada Author');
        for (const [box, name] of [['givenName', 'Ada'], ['familyName', 'Author']]) {
            for (const locale of ['fr_CA', 'en']) {
                await expect(contributor.locator(`input[name="${box}-${locale}"]`)).toHaveValue(name, {timeout: 30_000});
            }
        }
        await contributors.openAffiliationRowAction(contributor, 'Harbour Institute', 'Edit institution name');
        const affiliationNames = contributors.affiliationsField(contributor).locator('input[name="name"]');
        await expect(affiliationNames).toHaveCount(2, {timeout: 30_000});
        await expect(affiliationNames.nth(0)).toHaveValue('Harbour Institute');
        await expect(affiliationNames.nth(1)).toHaveValue('Harbour Institute');

        // Back again from "Metadata": Title arrives with the stored English
        // text, still the only box; the screen comes back on "Metadata".
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.openLanguagePanel(frenchTitle);
        await screen.pickPanelLanguage('English');
        await screen.expectPanelHolds('title', holding(englishTitle));
        await expect(screen.languagePanel().locator('iframe')).toHaveCount(1);
        await screen.confirmLanguage('Metadata');
        await screen.expectLanguage('English', {change: true});

        // Without the button: the item with two versions, then the published
        // one; the stage screens keep the readout.
        await screen.openPublicationPage(twoVersions.submissionId, TITLE_PAGE);
        await screen.addVersion(2);
        await screen.expectNoLanguageOnPublicationPages();
        await screen.expectLanguageOnStages('English');
        await screen.openPublicationPage(publishedItem.submissionId, TITLE_PAGE);
        await screen.expectPublicationStatus('Published');
        await screen.expectNoLanguageOnPublicationPages();
        await screen.expectLanguageOnStages('English');

        // Unpublished again: the readout and "Change" are back.
        await screen.selectPage(TITLE_PAGE);
        await screen.takeBack('Unpublish');
        await screen.expectLanguageOnPublicationPages('English');

        // An item in French, published: the line names the contributor, the
        // search engines get the license alone.
        await screen.openPublicationPage(frenchItem.submissionId, TITLE_PAGE);
        await screen.publish('Published');
        const book = new BookPage(page, `${tag}/en`);
        await book.open(frenchItem.submissionId, `Titre ${tag}`);
        await expect(book.copyrightLine()).toHaveText(`Copyright (c) ${YEAR} Ada Author (Author)`);
        expect(await book.rightsForSearchEngines()).toEqual([CC_BY]);
        await screen.openPublicationPage(frenchItem.submissionId, PERMISSIONS_PAGE);
        await screen.expectOpenWith('licenseUrl', CC_BY);
        await screen.expectOpenWith('copyrightHolder', '', 'fr_CA');
        await screen.languageButton('English').click();
        await expect(screen.permissionBox('copyrightHolder', 'en')).toBeVisible({timeout: 30_000});
        await screen.expectOpenWith('copyrightHolder', 'Ada Author (Author)', 'en');

        // Control: the Author's Publication pages show no readout, their
        // stage screens do.
        const author = await screenFor(asUser, `${tag}au`, tag);
        await author.openPublicationPage(submissionId, TITLE_PAGE, {author: true});
        await author.expectNoLanguageOnPublicationPages();
        await author.expectLanguageOnStages('English');
    });

    test('S7: reset every item\'s permissions', async ({page, asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const lockedTag = `${tag}k`;
        const author = scratchUser(tag, 'au', 'Ada', 'Author', ['author']);
        const other = scratchUser(tag, 'b', 'Bea', 'Author', ['author']);
        await Promise.all([
            ompApi.createContext({
                tag,
                users: [scratchUser(tag, 'ed', 'Edda', 'Editor', ['editor']), author, other],
            }),
            ompApi.createContext({
                tag: lockedTag,
                roles: {editor: {permitSettings: false}},
                users: [
                    scratchUser(lockedTag, 'ed', 'Edda', 'Editor', ['editor']),
                    scratchUser(lockedTag, 'au', 'Ola', 'Author', ['author']),
                ],
            }),
        ]);
        // The unpublished submission alone is Ada's, so that whatever reaches
        // Ada could only be about it.
        const seed = (suffix, more, submitter = other.username) =>
            ompApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter,
                title: `Submission ${suffix} ${tag}`,
                ...more,
            });
        const live = {decisions: IN_PRODUCTION, published: true};
        const [overridden, unpublished, declined, takenBack, scheduled, lockedItem] = await Promise.all([
            seed('p', {...live, copyrightHolder: 'Example Society'}),
            seed('u', {}, author.username),
            seed('d', {decisions: ['initialDecline']}),
            seed('t', {...live, datePublished: '2024-03-15'}),
            seed('f', {...live, datePublished: '2031-03-04'}),
            ompApi.createSubmission({
                tag: `${lockedTag}s`,
                context: lockedTag,
                submitter: `${lockedTag}au`,
                title: `Submission ${lockedTag}`,
                ...live,
            }),
        ]);
        const everyItem = {overridden, unpublished, declined, takenBack, scheduled};
        const pressName = `Scratch context ${tag}`;
        const screen = await screenFor(asUser, `${tag}ed`, tag);
        const openPermissions = (item) => screen.openPublicationPage(item.submissionId, PERMISSIONS_PAGE);

        await screen.openPublicationPage(takenBack.submissionId, TITLE_PAGE);
        await screen.takeBack('Unpublish');
        await screen.expectPublicationStatus('Unscheduled');

        // The default license, chosen by the Editor, shows on the
        // unpublished submission at once.
        await openPermissions(unpublished);
        await screen.expectOpenWith('licenseUrl', '');
        await new LicenseSettings(screen.page, tag).set({license: CC_BY_NAME});
        await openPermissions(unpublished);
        await screen.expectLocked('licenseUrl', licenseSentence(CC_BY_NAME));

        // Control, before OK: holder and year of the unpublished submission
        // locked and empty, the published item's holder the overridden one.
        await screen.expectLocked('copyrightHolder', holderSentence(pressName));
        await screen.expectLocked('copyrightYear', YEAR_SENTENCE);
        await openPermissions(overridden);
        await screen.expectOpenWith('copyrightHolder', 'Example Society');

        const linesBefore = {};
        for (const [name, item] of Object.entries(everyItem)) {
            linesBefore[name] = await screen.countLogLines(item.submissionId, METADATA_UPDATED, 'Edda Editor');
        }

        // The confirm box, in the press's own words (OMP3), and Cancel.
        const tool = new PermissionsTool(screen.page, tag, RESET);
        const question = await tool.press('dismiss');
        expect(question).toMatch(/reset permissions/);
        expect(question).not.toBe(JOURNAL_RESET_CONFIRM);
        await openPermissions(overridden);
        await screen.expectOpenWith('copyrightHolder', 'Example Society');

        // OK, on the tools page opened afresh; its message is waited for.
        await tool.press('accept');

        // The published item and its page.
        await openPermissions(overridden);
        await screen.expectOpenWith('copyrightHolder', pressName);
        await screen.expectOpenWith('copyrightYear', String(YEAR));
        await screen.expectOpenWith('licenseUrl', CC_BY);
        const book = new BookPage(page, tag);
        await book.open(overridden.submissionId, `Submission p ${tag}`);
        await expect(book.copyrightLine()).toHaveText(`Copyright (c) ${YEAR} ${pressName}`);
        await expect(book.badge()).toHaveCount(1);
        await expect(book.license()).toContainText(CC_BY_SENTENCE);

        // Every other submission, each with its year.
        for (const [item, year] of [
            [unpublished, YEAR],
            [declined, YEAR],
            [takenBack, 2024],
            [scheduled, 2031],
        ]) {
            await openPermissions(item);
            await screen.expectOpenWith('copyrightHolder', pressName);
            await screen.expectOpenWith('licenseUrl', CC_BY);
            await screen.expectOpenWith('copyrightYear', String(year));
        }

        // One line per item in the log, the Editor's.
        for (const [name, item] of Object.entries(everyItem)) {
            expect(
                await screen.countLogLines(item.submissionId, METADATA_UPDATED, 'Edda Editor'),
                `lines of the ${name} item`
            ).toBe(linesBefore[name] + 1);
        }

        // Nobody else is told: no email to Ada and nothing in Ada's Tasks,
        // bounded by a discussion that reaches the other author both ways.
        const discussions = new DiscussionList(screen.page, tag, {heading: 'Production Discussions'});
        await discussions.gotoEditorial(takenBack.submissionId, 'workflow_5');
        const subject = `Control ${tag}`;
        await discussions.addDiscussion({subject, message: `Control message ${tag}.`, tick: ['Bea Author']});
        await pkpMail.expectNone({to: author.email, afterControl: {to: other.email, subject}});
        const tasksOf = async (username) => {
            const own = await (await asUser(username)).newPage();
            await own.goto(`/index.php/${tag}/dashboard/mySubmissions`);
            const tasks = new TasksPanel(own);
            await tasks.open();
            return tasks;
        };
        const otherTasks = await tasksOf(other.username);
        await expect(otherTasks.row(subject)).toHaveCount(1, {timeout: 30_000});
        const authorTasks = await tasksOf(author.username);
        await expect(authorTasks.noItems()).toBeVisible({timeout: 30_000});
        await expect(authorTasks.rows()).toHaveCount(0);

        // Without a default license: that press's Editor is offered no
        // Settings (this press's is), yet Tools resets, to an empty License URL.
        const sideMenu = async (on, context) => {
            const chrome = new EditorialChrome(on);
            await on.goto(`/index.php/${context}/dashboard/editorial`);
            await chrome.waitSideMenu();
            return chrome.sideLabels();
        };
        expect(await sideMenu(screen.page, tag)).toEqual(expect.arrayContaining(['Settings', 'Tools']));
        const locked = await screenFor(asUser, `${lockedTag}ed`, lockedTag);
        const lockedMenu = await sideMenu(locked.page, lockedTag);
        expect(lockedMenu).toContain('Tools');
        expect(lockedMenu).not.toContain('Settings');
        await locked.openPublicationPage(lockedItem.submissionId, PERMISSIONS_PAGE);
        await locked.savePermission('licenseUrl', 'https://example.org/license');
        await locked.openPublicationPage(lockedItem.submissionId, PERMISSIONS_PAGE);
        await locked.expectOpenWith('licenseUrl', 'https://example.org/license');
        await new PermissionsTool(locked.page, lockedTag, RESET).press('accept');
        await locked.openPublicationPage(lockedItem.submissionId, PERMISSIONS_PAGE);
        await locked.expectOpenWith('copyrightHolder', `Scratch context ${lockedTag}`);
        await locked.expectOpenWith('licenseUrl', '');
    });

    test('S8: the data availability statement reaches the reader', async ({page, asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        await ompApi.createContext({
            tag,
            users: [
                scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']),
                scratchUser(tag, 'au', 'Ada', 'Author', ['author']),
            ],
        });
        const title = `Submission ${tag}`;
        const {submissionId, publicationId: firstVersion} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: `${tag}au`,
            title,
            decisions: IN_PRODUCTION,
        });
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        const license = new LicenseSettings(screen.page, tag);
        await license.set({license: CC_BY_NAME, terms: TERMS});
        const settings = new MetadataSettings(screen.page, tag);
        const book = new BookPage(page, tag);
        const ITEM = 'Enable data availability statement metadata';
        const FIELD = 'Data Availability Statement';

        // The setting: one more field on "Metadata", no new page.
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords', 'Type']);
        const pagesBefore = await screen.publicationPages();
        await settings.set({[ITEM]: true});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords', 'Type', FIELD]);
        expect(await screen.publicationPages()).toEqual(pagesBefore);

        // The statement, and the reader's page: above the "License" block.
        await screen.typeStatement(STATEMENT);
        await screen.saveForm();
        await screen.publish('Published');
        await book.open(submissionId, title);
        await expect(book.statementHeading()).toBeVisible();
        await expect(book.statement()).toHaveText(new RegExp(`^\\s*${FIELD}\\s*${escapeRegExp(STATEMENT)}\\s*$`));
        await expect(book.license()).toContainText(CC_BY_SENTENCE);
        expect(await comesBefore(book.statement(), book.license())).toBe(true);

        // The statement disabled: gone from "Metadata", still public.
        await settings.set({[ITEM]: false});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords', 'Type']);
        await book.open(submissionId, title);
        await expect(book.statement()).toContainText(STATEMENT);

        // An older version's page keeps the holder and license it had.
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        await screen.addVersion(2);
        await screen.selectPage(PERMISSIONS_PAGE);
        await screen.expectOpenWith('copyrightHolder', `Scratch context ${tag}`);
        await screen.permissionBox('copyrightHolder').fill('Example Society');
        await screen.savePermission('licenseUrl', CC_BY_NC);
        await screen.publish('Published');
        const expectNewest = async (terms) => {
            await book.open(submissionId, title);
            await expect(book.copyrightLine()).toHaveText(`Copyright (c) ${YEAR} Example Society`);
            await expect(book.badge()).toHaveCount(1);
            await expect(book.license()).toContainText(CC_BY_NC_SENTENCE);
            await expect(book.license()).toContainText(terms);
        };
        const expectFirst = async (terms) => {
            await book.open(submissionId, title, {version: firstVersion});
            await expect(book.copyrightLine()).toHaveText(`Copyright (c) ${YEAR} Scratch context ${tag}`);
            await expect(book.license()).toContainText(CC_BY_SENTENCE);
            await expect(book.license()).toContainText(terms);
        };
        await expectNewest(TERMS);
        await expectFirst(TERMS);

        // New License Terms: on both versions' pages.
        const newTerms = 'Reuse with credit and notice.';
        await license.set({terms: newTerms});
        await expectNewest(newTerms);
        await expectFirst(newTerms);
    });

    test('S10: a chapter license for an edited volume', async ({page, asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        // The second press is left at the install default, with no license.
        const bareTag = `${tag}n`;
        const users = (context) => [
            scratchUser(context, 'mg', 'Mona', 'Manager', ['manager']),
            scratchUser(context, 'au', 'Ada', 'Author', ['author']),
        ];
        await Promise.all([
            ompApi.createContext({tag, metadata: {dataAvailability: 'enable'}, users: users(tag)}),
            ompApi.createContext({tag: bareTag, users: users(bareTag)}),
        ]);
        const OWN_CHAPTER = 'https://example.org/own-chapter';
        const CHAPTER_LICENSE = 'https://example.org/chapter-license';
        const VOLUME_LICENSE = 'https://example.org/volume-license';
        const seed = (context, suffix, title, more) =>
            ompApi.createSubmission({
                tag: `${context}${suffix}`,
                context,
                submitter: `${context}au`,
                title: `${title} ${tag}`,
                ...more,
            });
        const [monograph, volume, second, bareVolume] = await Promise.all([
            seed(tag, 'm', 'Monograph', {workType: 'monograph'}),
            seed(tag, 'v', 'Volume', {workType: 'editedVolume'}),
            seed(tag, 'w', 'Second volume', {
                workType: 'editedVolume',
                decisions: IN_PRODUCTION,
                chapters: [
                    {title: `Chapter one ${tag}`, page: true},
                    {title: `Chapter two ${tag}`, page: true, licenseUrl: OWN_CHAPTER},
                ],
            }),
            seed(bareTag, 'v', 'Bare volume', {workType: 'editedVolume'}),
        ]);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        await new LicenseSettings(screen.page, tag).set({license: CC_BY_NAME, terms: TERMS});

        // The Edited Volume's fourth field, locked with its sentence (OMP4).
        await screen.openPublicationPage(volume.submissionId, PERMISSIONS_PAGE);
        await screen.expectFields(['Copyright Holder', 'Copyright Year', 'License URL', 'Default Chapter License URL']);
        await screen.expectLocked('chapterLicenseUrl', licenseSentence(CC_BY_NAME));

        // The override, kept after a reload.
        await screen.override('chapterLicenseUrl', CHAPTER_LICENSE);
        await screen.saveForm();
        await screen.openPublicationPage(volume.submissionId, PERMISSIONS_PAGE);
        await screen.expectOpenWith('chapterLicenseUrl', CHAPTER_LICENSE);

        // Publishing fills the field left locked, as it fills License URL.
        await screen.openPublicationPage(second.submissionId, 'Metadata');
        await screen.typeStatement(STATEMENT);
        await screen.saveForm();
        await screen.selectPage(PERMISSIONS_PAGE);
        await screen.expectLocked('chapterLicenseUrl', licenseSentence(CC_BY_NAME));
        await screen.publish('Published');
        await screen.openPublicationPage(second.submissionId, PERMISSIONS_PAGE);
        await screen.expectOpenWith('chapterLicenseUrl', CC_BY);
        await screen.expectOpenWith('licenseUrl', CC_BY);

        // The chapters' pages: the volume's line on both, the badge on the
        // first and the second's own link; neither the terms nor the
        // statement, which the book's own page shows.
        const line = `Copyright (c) ${YEAR} Scratch context ${tag}`;
        const book = new BookPage(page, tag);
        const [first, own] = second.chapters;
        const expectChapterAlone = async () => {
            await expect(book.copyrightLine()).toHaveText(line);
            await expect(page.getByText(TERMS)).toHaveCount(0);
            await expect(book.statementHeading()).toHaveCount(0);
        };
        await book.open(second.submissionId, `Chapter one ${tag}`, {chapter: first.id});
        await expect(book.license().getByRole('heading', {name: 'License', exact: true})).toBeVisible();
        await expect(book.badge()).toHaveCount(1);
        await expect(book.license()).toContainText(CC_BY_SENTENCE);
        await expectChapterAlone();
        await book.open(second.submissionId, `Chapter two ${tag}`, {chapter: own.id});
        await expect(book.licenseLink()).toHaveAttribute('href', OWN_CHAPTER);
        await expect(book.badge()).toHaveCount(0);
        await expectChapterAlone();
        await book.open(second.submissionId, `Second volume ${tag}`);
        await expect(book.copyrightLine()).toHaveText(line);
        await expect(book.license()).toContainText(TERMS);
        await expect(book.statementHeading()).toBeVisible();
        await expect(book.statement()).toContainText(STATEMENT);

        // A press with no license: the field is plain; a License URL saved
        // leaves it plain until a reload, which locks it behind that address.
        const bare = await screenFor(asUser, `${bareTag}mg`, bareTag);
        const expectPlain = async () => {
            await bare.expectOpenWith('chapterLicenseUrl', '');
            await expect(bare.permissionSentence('chapterLicenseUrl')).toHaveCount(0);
        };
        await bare.openPublicationPage(bareVolume.submissionId, PERMISSIONS_PAGE);
        await expectPlain();
        await bare.savePermission('licenseUrl', VOLUME_LICENSE);
        await expectPlain();
        await bare.openPublicationPage(bareVolume.submissionId, PERMISSIONS_PAGE);
        await bare.expectLocked('chapterLicenseUrl', licenseSentence(VOLUME_LICENSE));

        // Control: a Monograph has the three fields and not the fourth.
        await screen.openPublicationPage(monograph.submissionId, PERMISSIONS_PAGE);
        await screen.expectFields(['Copyright Holder', 'Copyright Year', 'License URL']);
    });

    test('S12: an assistant saves only with the permission', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const roleTag = `${tag}r`;
        // The Copyeditor's row carries the role's default, no permission; the
        // scratch press's manager and administrator hold two roles there.
        await ompApi.createContext({
            tag: roleTag,
            users: [
                scratchUser(roleTag, 'mg', 'Mona', 'Manager', ['manager', 'layoutEditor']),
                {username: 'admin', roles: ['manager', 'layoutEditor']},
                scratchUser(roleTag, 'au', 'Ada', 'Author', ['author']),
            ],
        });
        const [{submissionId}, assigned, unassigned] = await Promise.all([
            ompApi.createSubmission({
                tag,
                context: PK,
                submitter: 'author.alex',
                title: `Submission ${tag}`,
                decisions: ['skipExternalReview'],
                participants: [{username: 'copyeditor.carla', role: 'copyeditor'}],
            }),
            ompApi.createSubmission({
                tag: `${roleTag}a`,
                context: roleTag,
                submitter: `${roleTag}au`,
                title: `Assigned ${roleTag}`,
                decisions: IN_PRODUCTION,
                participants: [
                    {username: `${roleTag}mg`, role: 'layoutEditor'},
                    {username: 'admin', role: 'layoutEditor'},
                ],
            }),
            ompApi.createSubmission({
                tag: `${roleTag}u`,
                context: roleTag,
                submitter: `${roleTag}au`,
                title: `Unassigned ${roleTag}`,
                decisions: IN_PRODUCTION,
            }),
        ]);
        const manager = await screenFor(asUser, 'manager.maya', PK);
        const copyeditor = await screenFor(asUser, 'copyeditor.carla', PK);
        const openAs = (screen) => screen.openPublicationPage(submissionId, TITLE_PAGE);
        // Control: the manager, assigned to nothing here, saves and sees
        // "Change", before the permission and after it.
        const expectManagerSaves = async (subtitle) => {
            await openAs(manager);
            await manager.expectLanguage('English', {change: true});
            await manager.typeInto('subtitle', subtitle);
            await manager.saveForm();
        };

        // The assignment's box arrives unticked for the Copyeditor.
        const assignment = await openAssignment(manager, submissionId, 'workflow_4', 'Carla Copyeditor', 'Copyeditor');
        await expect(assignment.metadataBox()).not.toBeChecked();
        await assignment.cancel();
        await expectManagerSaves('Before');

        // The pages without the permission: "Save" disabled, the boxes can
        // be typed in (A8), nothing kept; the readout without "Change".
        await openAs(copyeditor);
        await expect(copyeditor.formSave()).toBeVisible({timeout: 30_000});
        await expect(copyeditor.formSave()).toBeDisabled();
        await copyeditor.expectHolds('subtitle', holding('Before'));
        await copyeditor.prefix().fill('The');
        await expect(copyeditor.prefix()).toHaveValue('The');
        await copyeditor.expectLanguage('English', {change: false});
        await openAs(copyeditor);
        await copyeditor.expectHolds('subtitle', holding('Before'));
        await expect(copyeditor.prefix()).toHaveValue('');

        // The permission granted, and the pages with it. No language change
        // is gone through with here (A19).
        await permitChanges(manager, submissionId, 'workflow_4', 'Carla Copyeditor', 'Copyeditor');
        await openAs(copyeditor);
        await expect(copyeditor.formSave()).toBeEnabled({timeout: 30_000});
        await copyeditor.expectLanguage('English', {change: true});
        await copyeditor.expectHolds('subtitle', holding('Before'));
        await copyeditor.prefix().fill('The');
        await copyeditor.saveForm();
        await openAs(copyeditor);
        await expect(copyeditor.prefix()).toHaveValue('The', {timeout: 30_000});
        await expectManagerSaves('After');

        // A manager, then the Site Administrator, assigned as Layout Editor
        // only: "Save" disabled there, and saving on the other submission.
        for (const [username, before] of [[`${roleTag}mg`, ''], ['admin', 'The']]) {
            const screen = await screenFor(asUser, username, roleTag);
            await screen.openPublicationPage(assigned.submissionId, TITLE_PAGE);
            await screen.expectHolds('title', holding(`Assigned ${roleTag}`));
            await expect(screen.formSave()).toBeDisabled();
            await screen.openPublicationPage(unassigned.submissionId, TITLE_PAGE);
            await screen.expectHolds('title', holding(`Unassigned ${roleTag}`));
            await expect(screen.prefix()).toHaveValue(before);
            await screen.prefix().fill('The');
            await screen.saveForm();
        }
    });

    test('S13: Thema subject categories in Subjects (press)', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const bilingual = ['en', 'fr_CA'];
        // Subjects asked for, Thema at "Allow …", Keywords at the fresh
        // press's "Ask …" (footnote s13).
        await ompApi.createContext({
            tag,
            context: {supportedLocales: bilingual, supportedSubmissionLocales: bilingual},
            metadata: {subjects: 'request', thema: 'enable'},
            users: [
                scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']),
                scratchUser(tag, 'au', 'Ada', 'Author', ['author']),
            ],
        });
        const seed = (suffix, more) =>
            ompApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${suffix} ${tag}`,
                ...more,
            });
        const [, {submissionId: bookId}, {submissionId: draftId}] = await Promise.all([
            seed('p', {decisions: IN_PRODUCTION, published: true, subjects: ['tidal mixing']}),
            seed('u', {}),
            seed('d', {abstract: 'An abstract.', submitted: false, files: [{file: 'article.pdf'}]}),
        ]);

        // The draft's chip cannot be seeded (footnote s13): the Author types
        // it while free text is allowed; "Continue" saves the step.
        const authorPage = await (await asUser(`${tag}au`)).newPage();
        const walkToEditors = async () => {
            await wizard.continueTo(authorPage, wizard.STEPS.files);
            await wizard.continueTo(authorPage, wizard.STEPS.contributors);
            await wizard.continueTo(authorPage, wizard.STEPS.editors);
        };
        await authorPage.goto(wizard.wizardUrl(tag, draftId));
        await wizard.expectWizardOpen(authorPage);
        await walkToEditors();
        const draftSubjects = termControl(authorPage, {form: 'forTheEditors'});
        await enterTerm(draftSubjects, 'coastal ecology');
        await expectTermChips(draftSubjects, ['coastal ecology']);
        await wizard.openReview(authorPage);

        const screen = await screenFor(asUser, `${tag}mg`, tag);
        const {page} = screen;
        const subjects = termControl(page);
        const refusal = subjects.field.locator('.pkpFieldError');
        const openBookMetadata = async () => {
            await screen.openPublicationPage(bookId, 'Metadata');
            await expect(subjects.box).toBeVisible({timeout: 30_000});
        };

        // The help text.
        await openBookMetadata();
        await expect(await openTermTooltip(subjects)).toHaveText(THEMA_HELP);
        await closeTermTooltip(subjects);

        // Categories after the press's terms.
        await typeTerm(subjects, 'tidal');
        await expect(subjects.options).toHaveText([
            typedEntry('tidal'),
            typedEntry('tidal mixing'),
            themaEntry('Coastal wetlands / tidal flats / mudflats'),
        ]);
        await clearTerm(subjects);

        // Categories by code, any case: FJH itself, then two whose codes
        // end in it.
        const fjhCategories = [themaEntry('Historical adventure fiction', 'FJH'), OTHER_FJH_ENTRY, OTHER_FJH_ENTRY];
        for (const code of ['FJH', 'fjh']) {
            await typeTerm(subjects, code);
            await expect(subjects.options).toHaveText([typedEntry(code), ...fjhCategories]);
            await clearTerm(subjects);
        }

        // The French column offers the French heading.
        await screen.openColumn(FRENCH, 'fr_CA');
        const frenchSubjects = termControl(page, {locale: 'fr_CA'});
        await typeTerm(frenchSubjects, 'FJH');
        await expect(
            frenchSubjects.options.filter({hasText: themaEntry('Fictions et romans d’aventures historiques', 'FJH')})
        ).toHaveCount(1);
        await clearTerm(frenchSubjects);

        // A category clicked, a code entered: a chip under the heading, and
        // the code as typed; both there after a reload.
        await pickTerm(subjects, 'FJH', 'Historical adventure fiction');
        await enterTerm(subjects, 'FJM');
        await expectTermChips(subjects, ['Historical adventure fiction', 'FJM']);
        await screen.saveForm();
        await openBookMetadata();
        await expectTermChips(subjects, ['Historical adventure fiction', 'FJM']);

        // A category beside its parent: refused with the toast and the
        // sentence, nothing saved.
        await pickTerm(subjects, 'adventure', 'Adventure / action fiction');
        await expectTermChips(subjects, ['Historical adventure fiction', 'FJM', 'Adventure / action fiction']);
        await screen.saveFormRefusedByServer(refusal);
        await expect(pageNotice(page, FORM_TEXT.notSaved)).toBeVisible({timeout: 30_000});
        await expect(refusal).toHaveText(THEMA_PARENT_REFUSAL);
        await openBookMetadata();
        await expectTermChips(subjects, ['Historical adventure fiction', 'FJM']);

        // Only Thema categories.
        const settings = new MetadataSettings(page, tag);
        await settings.open();
        await expect(settings.radio(THEMA_ALLOW)).toBeChecked();
        await settings.radio(THEMA_ONLY).check();
        await settings.save();
        await openBookMetadata();
        await expect(await openTermTooltip(subjects)).toHaveText(`${THEMA_HELP} ${THEMA_ONLY_HELP}`);
        await closeTermTooltip(subjects);
        await expectTermChips(subjects, ['Historical adventure fiction', 'FJM']);
        await expect(refusal).toHaveCount(0);

        // The list at "Only …": the category alone; Enter on "FJM" adds the
        // category; other text gets no list, and Enter nothing but an empty
        // box.
        await typeTerm(subjects, 'tidal');
        await expect(subjects.options).toHaveText([themaEntry('Coastal wetlands / tidal flats / mudflats')]);
        await clearTerm(subjects);
        await enterTerm(subjects, 'FJM');
        const threeChips = ['Historical adventure fiction', 'FJM', 'War, combat and military adventure fiction'];
        await expectTermChips(subjects, threeChips);
        expect(await typeTerm(subjects, 'Nothing like a code')).toEqual([]);
        await expect(subjects.options).toHaveCount(0);
        await subjects.box.press('Enter');
        await expect(subjects.box).toHaveValue('');
        await expectTermChips(subjects, threeChips);
        await expect(refusal).toHaveCount(0);
        await expect(page.locator('.app__notifications .pkpNotification')).toHaveCount(0);

        // A free-text chip saved earlier: refused, naming "FJM" alone; with
        // it removed the categories are saved.
        await screen.saveFormRefusedByServer(refusal);
        await expect(pageNotice(page, FORM_TEXT.notSaved)).toBeVisible({timeout: 30_000});
        await expect(refusal).toHaveText(themaFreeTextRefusal('FJM'));
        await removeTerm(subjects, 'FJM');
        await screen.saveForm();
        await openBookMetadata();
        await expectTermChips(subjects, ['Historical adventure fiction', 'War, combat and military adventure fiction']);

        // The Author's wizard: it opens on "Details", the one step the rail
        // lets the Author press; the earlier chip carries no mark, Enter on
        // "tidal" adds the category, "Continue" is refused nowhere.
        await authorPage.goto(wizard.wizardUrl(tag, draftId));
        await wizard.expectWizardOpen(authorPage);
        await wizard.expectStep(authorPage, wizard.STEPS.details);
        await expect(authorPage.locator('.pkpSteps__buttons button.pkpSteps__step__label')).toHaveCount(1);
        await expect(wizard.railEntry(authorPage, wizard.STEPS.editors)).toBeVisible();
        await walkToEditors();
        await expectTermChips(draftSubjects, ['coastal ecology']);
        await expect(draftSubjects.field.locator('.pkpFieldError')).toHaveCount(0);
        await enterTerm(draftSubjects, 'tidal');
        await expectTermChips(draftSubjects, ['coastal ecology', 'Coastal wetlands / tidal flats / mudflats']);
        const refusedSaves = [];
        const onResponse = (r) => {
            if (/\/submissions\/\d+\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET' && !r.ok()) {
                refusedSaves.push(`${r.status()} ${r.url()}`);
            }
        };
        authorPage.on('response', onResponse);
        await wizard.openReview(authorPage);
        authorPage.off('response', onResponse);
        expect(refusedSaves).toEqual([]);
        await expect(wizard.saveErrorDialog(authorPage)).toHaveCount(0);

        // "Review": the banner, the sentence above Subjects, "Submit"
        // disabled; the chip removed, neither sentence and "Submit" enabled.
        const editorsPanel = wizard.reviewPanel(authorPage, 'For the Editors (English)');
        await expect(wizard.problemsBanner(authorPage)).toHaveText(WIZARD_PROBLEMS);
        const draftRefusal = editorsPanel.getByText(themaFreeTextRefusal('coastal ecology'), {exact: true});
        await expect(draftRefusal).toBeVisible();
        expect(await comesBefore(draftRefusal, editorsPanel.getByRole('heading', {name: 'Subjects', exact: true}))).toBe(true);
        await expect(wizard.submitButton(authorPage)).toBeDisabled();
        await wizard.gotoStep(authorPage, wizard.STEPS.editors);
        await removeTerm(draftSubjects, 'coastal ecology');
        await wizard.openReview(authorPage);
        await expect(editorsPanel).toContainText('Coastal wetlands / tidal flats / mudflats');
        await expect(wizard.submitButton(authorPage)).toBeEnabled();
        await expect(wizard.problemsBanner(authorPage)).toHaveCount(0);
        await expect(editorsPanel.getByText(/This press only accepts subjects from the Thema/)).toHaveCount(0);

        // Control: Keywords list the typed text alone, no category.
        const keywords = termControl(page, {item: 'keywords'});
        await typeTerm(keywords, 'FJM');
        await expect(keywords.options).toHaveText([typedEntry('FJM')]);
        await clearTerm(keywords);
    });

    test('S14: a press that takes metadata in a second language', async ({page, asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        const bilingual = ['en', 'fr_CA'];
        await ompApi.createContext({
            tag,
            context: {supportedLocales: bilingual, supportedSubmissionLocales: bilingual},
            metadata: {keywords: 'enable', dataAvailability: 'enable'},
            users: [
                scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']),
                scratchUser(tag, 'au', 'Ada', 'Author', ['author']),
            ],
        });
        const title = `Submission ${tag}`;
        const [{submissionId}, {submissionId: secondId}] = await Promise.all([
            ompApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: `${tag}au`,
                title,
                decisions: IN_PRODUCTION,
            }),
            ompApi.createSubmission({
                tag: `${tag}b`,
                context: tag,
                submitter: `${tag}au`,
                title: `Second ${tag}`,
            }),
        ]);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        await new LicenseSettings(screen.page, tag).set({license: CC_BY_NAME, terms: TERMS});
        // The given: French taken off both columns, its row left there.
        const languages = new SubmissionLanguages(screen.page, tag);
        await languages.set(FRENCH, 'Submissions', false);
        await languages.set(FRENCH, 'Metadata', false);
        const openTitlePage = async (id, itemTitle) => {
            await screen.openPublicationPage(id, TITLE_PAGE);
            await screen.expectHolds('title', holding(itemTitle));
        };
        await openTitlePage(submissionId, title);
        await expect(screen.languageButton(FRENCH)).toHaveCount(0);

        // The language added: its button beside the English label.
        await languages.set(FRENCH, 'Metadata', true);
        await expect(await languages.columnBox(FRENCH, 'Submissions')).not.toBeChecked();
        await openTitlePage(submissionId, title);
        await expect(screen.languageButton(FRENCH)).toBeVisible();
        await expect(screen.languageBar().getByText('English', {exact: true})).toBeVisible();
        await expect(screen.languageButton('English')).toHaveCount(0);

        // The second column: every box headed with the language's name; the
        // globe of Title says the same in either column; pressed again, the
        // column goes.
        await screen.openColumn(FRENCH, 'fr_CA');
        await expect(screen.columnBoxes('fr_CA')).toHaveCount(4);
        for (const box of await screen.columnBoxes('fr_CA').all()) {
            await expect(box.locator('.pkpFormFieldLabel').first()).toContainText(FRENCH);
        }
        await screen.expectGlobe('titleAbstract-title-control-en', '1/2 languages completed');
        await screen.expectGlobe('titleAbstract-title-control-fr_CA', '1/2 languages completed');
        await screen.closeColumn(FRENCH, 'fr_CA');

        // A French title: saved, the column still open, there on reload.
        const frenchTitle = 'Un carnet de terrain';
        await screen.openColumn(FRENCH, 'fr_CA');
        await screen.typeInto('title', frenchTitle, 'fr_CA');
        await screen.saveForm();
        await expect(screen.columnBoxes('fr_CA')).toHaveCount(4);
        await openTitlePage(submissionId, title);
        await screen.openColumn(FRENCH, 'fr_CA');
        await screen.expectHolds('title', holding(frenchTitle), 'fr_CA');

        // "Metadata": English alone at first; a French keyword and statement
        // saved, the column closed by the save, both there on reload.
        const frenchStatement = 'Données chez les auteurs.';
        await screen.openPublicationPage(submissionId, 'Metadata');
        await expect(screen.termBox('keywords')).toBeVisible({timeout: 30_000});
        await expect(screen.columnBoxes('fr_CA')).toHaveCount(0);
        await screen.openColumn(FRENCH, 'fr_CA');
        await screen.enterTerm('keywords', 'marées', 'fr_CA');
        await screen.typeStatement(frenchStatement, 'fr_CA');
        await screen.saveForm();
        await expect(screen.columnBoxes('fr_CA')).toHaveCount(0, {timeout: 30_000});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.openColumn(FRENCH, 'fr_CA');
        await expect(screen.termChip('keywords', 'marées', 'fr_CA')).toBeVisible({timeout: 30_000});
        await screen.expectStatement(`<p>${frenchStatement}</p>`, 'fr_CA');

        // Not a submission language: the panel lists English alone, and
        // "Confirm" changes nothing.
        await screen.expectLanguage('English', {change: true});
        await screen.openLanguagePanel(title);
        await screen.expectPanelLanguages(['English'], 'English');
        await screen.confirmLanguage('Metadata');
        await screen.expectLanguage('English', {change: true});

        // The reader's page in each language: the French statement under the
        // English heading, the English terms on the French page.
        await screen.publish('Published');
        const english = new BookPage(page, `${tag}/en`);
        await english.open(submissionId, title);
        await expect(english.statementHeading()).toBeVisible();
        await expect(english.statement()).toContainText(frenchStatement);
        const french = new BookPage(page, `${tag}/fr_CA`);
        await french.open(submissionId, frenchTitle);
        await expect(french.badge()).toHaveCount(1);
        await expect(french.license()).toContainText(TERMS);

        // The language taken off: the submission with French text keeps the
        // button; control: the one without has none.
        await languages.set(FRENCH, 'Metadata', false);
        await openTitlePage(submissionId, title);
        await expect(screen.languageButton(FRENCH)).toBeVisible();
        await openTitlePage(secondId, `Second ${tag}`);
        await expect(screen.languageBar()).toHaveCount(0);
        await expect(screen.languageButton(FRENCH)).toHaveCount(0);
    });
});
