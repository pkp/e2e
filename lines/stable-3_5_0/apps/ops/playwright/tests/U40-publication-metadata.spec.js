// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U40-publication-metadata.spec.js
 *
 * Publication metadata — the OPS suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on a preprint server, in its own words
 * ("Post", "Unpost", "Posted", the "Preprint" group, the Moderator): the
 * common scenarios 1 to 8, 12 and 14, and the server's own 11 (the license
 * chosen in the wizard). Scenario 9 is a journal's, 10 and 13 a press's. A
 * bullet badged {OJS}, or said of a journal or press alone (a file's line in
 * the log, "DC.Rights", the MARC21 record), is not run here.
 * Spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md
 *
 * Deliberately NOT covered (register IDs; PRINCIPLES M3; the spec's Coverage
 * section is the record of everything else left out): A2, A3, A4, A5, A6, A8,
 * A11, A12, A13, A14, A15, A19, A20, A22, A23, A24, A25, A26, A27, A28, A29,
 * A30, A31, A32, A33, A34, A35, A36, A37, A38, A39, OPS2, OPS3. (OMP* are the
 * press's.)
 *
 * Seeding: scenario endpoints only, except what has no key and the spec's
 * footnotes set on screen: a server's license, terms and copyright holder, an
 * unposted item that was posted, a second version, a language taken off the
 * "Languages" list. Every test has scratch servers of its own with throwaway
 * accounts, also where the spec's Given names the seeded one: that server's
 * section stores no abstract word limit, so its "Title & Abstract" does not
 * open on this version. Every absence is a settled read beside a control
 * taken the same way; a mailbox's or a Tasks list's silence is bounded by a
 * discussion the test itself starts with a second throwaway account (A8).
 * Everything runs in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {PreprintScreen, PreprintPage, expectPrecedes, outdatedNotice} = require('../pages/PublicationPages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {wizardUrl, expectWizardOpen, completeAndSubmitDraft} = require('../pages/SubmissionWizardPages.js');
const {
    FORM_TEXT,
    MetadataSettings,
    LicenseSettings,
    SubmissionLanguages,
    PermissionsTool,
} = require('../../../../shared/playwright/pages/PublicationMetadataPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {DiscussionList, PagePrompts} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');

const TITLE_PAGE = 'Title & Abstract';
const PERMISSIONS_PAGE = 'Permissions & Disclosure';
const PRODUCTION = 'workflow_5';
const FRENCH = 'French (Canada)';
const BILINGUAL = {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
const YEAR = new Date().getFullYear();

const CC_BY = 'https://creativecommons.org/licenses/by/4.0';
const CC_BY_NC = 'https://creativecommons.org/licenses/by-nc/4.0';
const CC_ZERO = 'https://creativecommons.org/publicdomain/zero/1.0/';
const OTHER_LICENSE = 'https://example.org/license';
const CC_BY_NAME = 'CC Attribution 4.0';
const badgeSentence = (license) =>
    `This work is licensed under a Creative Commons ${license} 4.0 International License.`;
const CC_BY_SENTENCE = badgeSentence('Attribution');
const TERMS = 'Reuse with credit.';
const STATEMENT = 'Data are held by the authors.';
const HOLDER = 'Example Society';
const copyright = (holder, year = YEAR) => `Copyright (c) ${year} ${holder}`;

/** The sentences of the locked fields (Rule 11). */
const holderSentence = (holder) => `Copyright will be assigned automatically to ${holder} when this is posted.`;
const licenseSentence = (license) => `The license will be set automatically to ${license} when this is posted.`;
const YEAR_SENTENCE = 'The copyright year will be set automatically based on the posted date.';

const METADATA_UPDATED = 'Submission metadata updated';
const RESET_QUESTION =
    'Are you sure you wish to reset permissions data for all preprints? This action can not be undone.';
const RESET = {
    button: 'Reset Preprint Permissions',
    done: 'Preprint permissions were successfully reset.',
};
const LANGUAGE_WARNING =
    'Before changing the submission language, ensure you have filled out the following metadata fields to maintain ' +
    'system integrity. Also, note that contributor information and file names will be copied from previously entered information.';
const tooLong = (limit, count) =>
    `The abstract is too long. It should be ${limit} words or less. It is currently ${count} words long.`;

/** A section whose "Word Count" has been saved (Rule 5): 0 is no limit. */
const section = (wordCount = 0) => ({abbrev: 'PRE', title: {en: 'Preprints'}, wordCount});

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A rich-text box that holds this text alone, in a paragraph of its own or not. */
const holding = (text) => new RegExp(`^(<p>)?${escapeRegExp(text)}(</p>)?$`);

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u40ops${scenario}w${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway user spec for `createContext`; its address names app + test. */
function scratchUser(tag, suffix, givenName, familyName, roles, more = {}) {
    const username = `${tag}${suffix}`;
    return {username, givenName, familyName, email: `${username}@mail.test`, roles, ...more};
}

/** A scratch server's manager and author, `{tag}mg` and `{tag}au`. */
function people(tag) {
    return [
        scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']),
        scratchUser(tag, 'au', 'Ada', 'Author', ['author']),
    ];
}

/** The workflow panel's page object on a new page signed in as the account. */
async function screenFor(asUser, username, contextPath) {
    return new PreprintScreen(await (await asUser(username)).newPage(), contextPath);
}

/** A participant's "Edit Assignment" on the Production stage; the caller answers the window. */
async function openAssignment(screen, submissionId, name, role) {
    const panel = new ParticipantsPanel(screen.page, screen.contextPath, {labels: {publicationGroup: 'Preprint'}});
    await panel.goto(submissionId, {menuKey: PRODUCTION});
    return panel.openEdit(name, role);
}

/** Set "Allow this person to make changes to the publication…" and press "OK"; opened again, the box reads so. */
async function setPermission(screen, submissionId, name, role, allowed) {
    const assignment = await openAssignment(screen, submissionId, name, role);
    await assignment.metadataBox().setChecked(allowed);
    await assignment.ok();
    const again = await openAssignment(screen, submissionId, name, role);
    await expect(again.metadataBox()).toBeChecked({checked: allowed});
    await again.cancel();
}

/** Start a discussion on a preprint's Production stage with one more participant, named by full name. */
async function startDiscussion(screen, submissionId, subject, name) {
    const discussions = new DiscussionList(screen.page, screen.contextPath, {heading: 'Discussions'});
    await discussions.gotoEditorial(submissionId, PRODUCTION);
    await discussions.addDiscussion({subject, message: `Message of ${subject}.`, tick: [name]});
}

test.describe('Publication metadata (U40)', () => {
    test('S1: edit the title and abstract', {tag: '@smoke'}, async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const [manager, author] = people(tag);
        const other = scratchUser(tag, 'b', 'Bea', 'Author', ['author']);
        await opsApi.createContext({tag, sections: [section()], users: [manager, author, other]});
        const [{submissionId}, otherSubmission] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author.username,
                title: `Submission ${tag}`,
            }),
            opsApi.createSubmission({
                tag: `${tag}b`,
                context: tag,
                submitter: other.username,
                title: `Other ${tag}`,
            }),
        ]);
        const screen = await screenFor(asUser, manager.username, tag);
        const italicTitle = new RegExp(`Submission <(em|i)>${tag}</\\1>`);

        // The control's starting point: the log's lines before any save.
        const linesBefore = await screen.countLogLines(submissionId, METADATA_UPDATED);

        // "Title & Abstract" under its heading, its four boxes, filled with
        // what the author entered.
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        await screen.expectFields(['Prefix', 'Title', 'Subtitle', 'Abstract']);
        await expect(screen.primaryColumn().getByText('Examples: A, The', {exact: true})).toBeVisible();
        await expect(screen.prefix()).toHaveValue('');
        await screen.expectHolds('title', holding(`Submission ${tag}`));
        await screen.expectHolds('subtitle', '');
        await screen.expectHolds('abstract', holding(`Seeded abstract for ${tag}s.`));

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

        // An empty Abstract: with the title back "Save" can be pressed; the
        // abstract is refused the same way, unsent.
        await screen.typeInto('title', `Submission ${tag}`);
        await expect(screen.formSave()).toBeEnabled();
        await screen.typeInto('abstract', '');
        await screen.saveFormRefusedInBrowser(
            screen.fieldMessage('titleAbstract-abstract-control-en', FORM_TEXT.required)
        );
        await expect(screen.fieldMessage('titleAbstract-title-control-en', FORM_TEXT.required)).toHaveCount(0);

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

        // The log: one line per "Saved" (two), none for the two refusals.
        await expect
            .poll(() => screen.countLogLines(submissionId, METADATA_UPDATED), {timeout: 30_000})
            .toBe(linesBefore + 2);
        expect(await screen.countLogLines(submissionId, METADATA_UPDATED, 'Mona Manager')).toBe(2);

        // The mailbox: nothing for the preprint's Author, bounded by the
        // email of a discussion with the other author on their own preprint.
        const subject = `Control ${tag}`;
        await startDiscussion(screen, otherSubmission.submissionId, subject, 'Bea Author');
        await pkpMail.expectNone({to: author.email, afterControl: {to: other.email, subject}});
    });

    test('S2: the Metadata page follows the server\'s setup', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const otherTag = `${tag}x`;
        await Promise.all([
            opsApi.createContext({
                tag,
                sections: [
                    section(50),
                    {abbrev: 'NOA', title: {en: 'No Abstracts'}, wordCount: 0, abstractsNotRequired: true},
                ],
                users: people(tag),
            }),
            opsApi.createContext({tag: otherTag, sections: [section()], users: people(otherTag)}),
        ]);
        const seed = (suffix, more = {}) =>
            opsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${suffix} ${tag}`,
                ...more,
            });
        // The two preprints, and the suggestion sources (footnote s2): a
        // posted, an unposted and a scheduled one here, a posted one elsewhere.
        const [{submissionId}, {submissionId: secondId}] = await Promise.all([
            seed('s', {section: 'PRE'}),
            seed('n', {section: 'NOA'}),
            seed('p', {published: true, keywords: ['tidal mixing']}),
            seed('u', {keywords: ['tidal pools']}),
            seed('f', {published: true, datePublished: '2031-03-04', keywords: ['tidal ebb']}),
            seed('o', {published: true, keywords: ['tidal bores'], context: otherTag, submitter: `${otherTag}au`}),
        ]);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        const settings = new MetadataSettings(screen.page, tag);
        const coverage = () => screen.box('metadata-coverage-control-en');

        // Control: what a fresh server has ticked of this feature's items
        // ("References" is another feature's), and the page it makes.
        await settings.open();
        expect((await settings.tickedItems()).filter((item) => item !== 'Enable references metadata')).toEqual([
            'Enable keyword metadata',
        ]);
        await expect(settings.radio('Ask the author to suggest keywords during submission.')).toBeChecked();
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords']);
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

        // Keyword suggestions: the stem offers the posted preprint's term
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
        await settings.set({'Enable for Preprints': true});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords', 'Coverage', 'Publisher ID']);

        // Over the word limit: the counter and its mark, the refusal, and
        // the abstract as it was after a reload.
        const seeded = holding(`Seeded abstract for ${tag}s.`);
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        await screen.expectHolds('abstract', seeded);
        await expect(screen.wordCount()).toHaveText(/Word Count: \d+\/50/, {timeout: 30_000});
        await expect(screen.wordCountMark()).toHaveCount(0);
        await screen.typeInto('abstract', Array(51).fill('over').join(' '));
        await expect(screen.wordCount()).toHaveText(/Word Count: 51\/50/, {timeout: 30_000});
        await expect(screen.wordCountMark()).toBeVisible();
        await screen.saveFormRefusedByServer(
            screen.fieldMessage('titleAbstract-abstract-control-en', tooLong(50, 51))
        );
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        await screen.expectHolds('abstract', seeded);

        // No abstract required: the second preprint saves without one.
        await screen.openPublicationPage(secondId, TITLE_PAGE);
        await screen.expectHolds('abstract', holding(`Seeded abstract for ${tag}n.`));
        await screen.typeInto('abstract', '');
        await screen.saveForm();
        await screen.openPublicationPage(secondId, TITLE_PAGE);
        await screen.expectHolds('title', holding(`Submission n ${tag}`));
        await screen.expectHolds('abstract', '');
    });

    test('S3: the Author before and after posting', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        await opsApi.createContext({tag, sections: [section()], users: people(tag)});
        const title = `Submission ${tag}`;
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: `${tag}au`,
            title,
        });
        const author = await screenFor(asUser, `${tag}au`, tag);
        const manager = await screenFor(asUser, `${tag}mg`, tag);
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

        // "Save" is offered, and pressed on the page as it stands it saves.
        await author.expectHolds('title', holding(title));
        await expect(author.formSave()).toBeEnabled();
        await author.saveForm();

        // An unsaved edit: another page and back, no prompt, Prefix empty.
        await author.prefix().fill('The');
        await expect(author.prefix()).toHaveValue('The');
        prompts.seen.length = 0;
        await author.selectPage('Metadata');
        await expect(author.page.getByRole('dialog')).toHaveCount(1);
        await author.selectPage(TITLE_PAGE);
        await expect(author.prefix()).toHaveValue('', {timeout: 30_000});
        expect(prompts.count(), 'boxes the browser raised').toBe(0);

        // Posting, on screen: "Status: Posted".
        await manager.post();

        // The posted version: the Author's banner, "Save" disabled.
        const expectReadOnly = async () => {
            await expect(author.postedLock()).toBeVisible({timeout: 30_000});
            await expect(author.formSave()).toBeDisabled({timeout: 30_000});
        };
        await openAsAuthor();
        await expectReadOnly();

        // The permission ticked: the posted version stays read-only.
        await setPermission(manager, submissionId, 'Ada Author', 'Author', true);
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
        await expect(author.postedLock()).toHaveCount(0, {timeout: 30_000});
        await author.expectHolds('title', holding(title));
        await expect(author.formSave()).toBeDisabled();
        await author.prefix().fill('The');
        await expect(author.prefix()).toHaveValue('The');
        await openAsAuthor();
        await author.expectVersion(2);
        await author.expectHolds('title', holding(title));
        await expect(author.prefix()).toHaveValue('');

        // Each version's own copy: saved on the new one, the posted one's
        // Prefix is still empty.
        await manager.openPublicationPage(submissionId, TITLE_PAGE);
        await manager.expectVersion(2);
        await manager.expectHolds('title', holding(title));
        await manager.prefix().fill('The');
        await manager.saveForm();
        await manager.chooseVersion(1);
        await expect(manager.prefix()).toHaveValue('', {timeout: 30_000});

        // Control, before the unpost: the manager edits the posted version
        // under the warning.
        await expect(manager.postedWarning()).toBeVisible();
        await expect(manager.formSave()).toBeEnabled();

        // After an unpost the Author saves on the new version.
        await manager.unpost();
        await openAsAuthor();
        await author.expectVersion(2);
        await expect(author.prefix()).toHaveValue('The', {timeout: 30_000});
        await expect(author.formSave()).toBeEnabled();
        await author.typeInto('subtitle', 'A field note');
        await author.saveForm();
        await openAsAuthor();
        await author.expectHolds('subtitle', holding('A field note'));
    });

    test('S4: editing a posted version', async ({page, asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        await opsApi.createContext({tag, sections: [section()], users: people(tag)});
        const title = `Submission ${tag}`;
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: `${tag}au`,
            title,
            published: true,
        });
        const reader = new PreprintPage(page, tag);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        const prompts = new PagePrompts(screen.page);
        const submitted = `Seeded abstract for ${tag}s.`;

        // Control: the reader's page shows the abstract as submitted.
        await reader.open(submissionId, title);
        await expect(reader.abstract()).toContainText(submitted);

        // The banner on every page of "Preprint".
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        const pages = await screen.onEveryPublicationPage((label) =>
            expect(screen.postedWarning(), `the banner on "${label}"`).toBeVisible({timeout: 30_000})
        );
        expect(pages).toContain(PERMISSIONS_PAGE);

        // The save, and the reader's page after it.
        await screen.selectPage(TITLE_PAGE);
        await screen.expectHolds('abstract', holding(submitted));
        await screen.typeInto('abstract', 'Abstract after publication.');
        await screen.saveForm();
        await reader.open(submissionId, title);
        await expect(reader.abstract()).toContainText('Abstract after publication.');
        await expect(reader.abstract()).not.toContainText(submitted);

        // "No" to a new version keeps the unsaved text.
        await screen.expectHolds('subtitle', '');
        await screen.typeInto('subtitle', 'Unsaved');
        await screen.declineNewVersion();
        await screen.expectHolds('subtitle', holding('Unsaved'));

        // Unposting drops it, and only the unposting is asked about.
        await screen.unpost();
        await screen.expectPublicationStatus('Unposted');
        await screen.expectHolds('subtitle', '');

        // The post window closed keeps it.
        await screen.typeInto('subtitle', 'Unsaved');
        await screen.openAndClosePostWindow();
        await screen.expectHolds('subtitle', holding('Unsaved'));

        // A stage opened drops it, with no prompt.
        await screen.selectStage('Production');
        await expect(screen.page.getByRole('dialog')).toHaveCount(1);
        await screen.selectPage(TITLE_PAGE);
        await screen.expectHolds('subtitle', '');
        expect(prompts.count(), 'boxes the browser raised').toBe(0);
    });

    test('S5: copyright and license, from the defaults to the reader', async ({page, asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const bareTag = `${tag}n`;
        await Promise.all([
            opsApi.createContext({tag, sections: [section()], users: people(tag)}),
            opsApi.createContext({tag: bareTag, sections: [section()], users: people(bareTag)}),
        ]);
        const title = `Submission ${tag}`;
        const bareTitle = `Submission ${bareTag}`;
        const [{submissionId}, {submissionId: bareId}] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}s`, context: tag, submitter: `${tag}au`, title}),
            opsApi.createSubmission({
                tag: `${bareTag}s`,
                context: bareTag,
                submitter: `${bareTag}au`,
                title: bareTitle,
                published: true,
            }),
        ]);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        await new LicenseSettings(screen.page, tag).set({holder: 'Author', license: CC_BY_NAME, terms: TERMS});
        const reader = new PreprintPage(page, tag);
        const openPermissions = () => screen.openPublicationPage(submissionId, PERMISSIONS_PAGE);

        // The locked fields, each with its sentence and "Override".
        await openPermissions();
        await screen.expectLocked('copyrightHolder', holderSentence('Ada Author (Author)'));
        await screen.expectLocked('copyrightYear', YEAR_SENTENCE);
        await screen.expectLocked('licenseUrl', licenseSentence(CC_BY_NAME));

        // The override.
        await screen.override('copyrightHolder', HOLDER);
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
        await screen.expectOpenWith('copyrightHolder', HOLDER);

        // Posting fills what was left locked; all three can be edited.
        await screen.post();
        await openPermissions();
        await screen.expectOpenWith('copyrightHolder', HOLDER);
        await screen.expectOpenWith('copyrightYear', String(YEAR));
        await screen.expectOpenWith('licenseUrl', CC_BY);

        // The reader's page: the line, the badge, its sentence, the terms;
        // no statement block.
        await reader.open(submissionId, title);
        await expect(reader.badge()).toHaveCount(1);
        await reader.expectLicenseReads('License', copyright(HOLDER), CC_BY_SENTENCE, TERMS);
        await expect(reader.statementHeading()).toHaveCount(0);

        // Another License URL, then CC0: a link labelled with the line in
        // place of the badge, the terms below it.
        for (const address of [OTHER_LICENSE, CC_ZERO]) {
            await screen.savePermission('licenseUrl', address);
            await reader.open(submissionId, title);
            await expect(reader.licenseLink()).toHaveAttribute('href', address);
            await expect(reader.licenseLink()).toHaveText(copyright(HOLDER));
            await expect(reader.badge()).toHaveCount(0);
            await reader.expectLicenseReads('License', copyright(HOLDER), TERMS);
        }

        // No Copyright Year: the line without one.
        await screen.savePermission('copyrightYear', '');
        await reader.open(submissionId, title);
        await expect(reader.licenseLink()).toHaveText(`Copyright (c) ${HOLDER}`);

        // The override cleared: locked again after a reload; the link reads
        // "License" and no line shows.
        await screen.savePermission('copyrightHolder', '');
        await openPermissions();
        await screen.expectLocked('copyrightHolder', holderSentence('Ada Author (Author)'));
        await reader.open(submissionId, title);
        await expect(reader.licenseLink()).toHaveText('License');
        await expect(page.getByText('Copyright (c)')).toHaveCount(0);

        // Terms without a license: the heading and the terms alone.
        await screen.savePermission('licenseUrl', '');
        await reader.open(submissionId, title);
        await reader.expectLicenseReads('License', TERMS);
        await expect(reader.badge()).toHaveCount(0);
        await expect(reader.license().getByRole('link')).toHaveCount(0);

        // The server without a default license: the server's name, no holder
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

        // Control: no "License" block on that server's preprint.
        const bareReader = new PreprintPage(page, bareTag);
        await bareReader.open(bareId, bareTitle);
        await expect(bareReader.abstract()).toBeVisible();
        await expect(bareReader.license()).toHaveCount(0);
    });

    test('S6: change the submission language', async ({page, asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        await opsApi.createContext({
            tag,
            context: BILINGUAL,
            sections: [section(5)],
            users: [
                scratchUser(tag, 'mg', 'Mona', 'Manager', ['manager']),
                scratchUser(tag, 'au', 'Ada', 'Author', ['author'], {affiliation: 'Harbour Institute'}),
            ],
        });
        // Every abstract within the section's five words (footnote s6).
        const seed = (suffix, more) =>
            opsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${suffix} ${tag}`,
                abstract: 'A short abstract.',
                ...more,
            });
        const [{submissionId}, postedItem, twoVersions, frenchItem] = await Promise.all([
            seed('s', {}),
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
        const frenchAbstract = 'Second-language abstract.';
        const updatedBefore = await screen.countLogLines(submissionId, METADATA_UPDATED);

        // The readout with "Change" on the "Preprint" pages, without it on
        // the stage screen.
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        await screen.expectLanguageOnPublicationPages('English');
        await screen.expectLanguageOnStage('English');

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

        // The panel's boxes: the warning, a required Title and an Abstract.
        await screen.openLanguagePanel(englishTitle);
        await screen.pickPanelLanguage(FRENCH);
        await expect(screen.languagePanel()).toContainText(LANGUAGE_WARNING);
        await expect(screen.panelField('title')).toContainText('Required');
        await screen.expectPanelHolds('title', '');
        await expect(screen.panelField('abstract')).toContainText('Abstract');
        await screen.expectPanelHolds('abstract', '');

        // An empty Abstract refused, nothing sent.
        await screen.typeInPanel('title', frenchTitle);
        expect(await screen.confirmLanguageRefused('abstract', FORM_TEXT.required), 'changes sent').toBe(0);

        // A long Abstract refused: the box counts, the change comes back.
        await screen.typeInPanel('abstract', 'One two three four five six seven eight nine');
        await expect(screen.panelField('abstract')).toContainText(/Word Count: 9\/5/, {timeout: 30_000});
        await screen.confirmLanguageRefused('abstract', tooLong(5, 9), {underField: false});
        await expect(screen.languagePanel()).toBeVisible();

        // Confirm: the same page again, in French; English in its column,
        // the unsaved Subtitle gone.
        await screen.typeInPanel('abstract', frenchAbstract);
        await screen.confirmLanguage(TITLE_PAGE);
        await screen.expectLanguage(FRENCH, {change: true});
        await screen.expectHolds('title', holding(frenchTitle), 'fr_CA');
        await screen.expectHolds('abstract', holding(frenchAbstract), 'fr_CA');
        await screen.openColumn('English', 'en');
        await screen.expectHolds('title', holding(englishTitle));
        await screen.expectHolds('subtitle', '');

        // The Activity Log: the change's one line.
        await expect
            .poll(() => screen.countLogLines(submissionId, METADATA_UPDATED), {timeout: 30_000})
            .toBe(updatedBefore + 1);

        // The copied names: French boxes that read as the English ones.
        await screen.openPublicationPage(submissionId, 'Contributors');
        const contributors = new ContributorsScreen(screen.page);
        const contributor = await contributors.openEditPanel('Ada Author');
        for (const [box, name] of [['givenName', 'Ada'], ['familyName', 'Author']]) {
            for (const locale of ['fr_CA', 'en']) {
                await expect(contributors.input(box, locale)).toHaveValue(name, {timeout: 30_000});
            }
        }
        await contributors.openAffiliationAction(contributor, 'Harbour Institute', 'Edit institution name');
        const affiliationNames = contributors.affiliationsField(contributor).locator('input[name="name"]');
        await expect(affiliationNames).toHaveCount(2, {timeout: 30_000});
        await expect(affiliationNames.nth(0)).toHaveValue('Harbour Institute');
        await expect(affiliationNames.nth(1)).toHaveValue('Harbour Institute');

        // Back again from "Metadata": the boxes arrive with the stored
        // English text; the screen comes back on "Metadata".
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.openLanguagePanel(frenchTitle);
        await screen.pickPanelLanguage('English');
        await screen.expectPanelHolds('title', holding(englishTitle));
        await screen.expectPanelHolds('abstract', holding('A short abstract.'));
        await screen.confirmLanguage('Metadata');
        await screen.expectLanguage('English', {change: true});

        // Without the button: the item with two versions, then the posted
        // one; the stage screen keeps the readout.
        await screen.openPublicationPage(twoVersions.submissionId, TITLE_PAGE);
        await screen.addVersion(2);
        await screen.expectNoLanguageOnPublicationPages();
        await screen.expectLanguageOnStage('English');
        await screen.openPublicationPage(postedItem.submissionId, TITLE_PAGE);
        await screen.expectPublicationStatus('Posted');
        await screen.expectNoLanguageOnPublicationPages();
        await screen.expectLanguageOnStage('English');

        // Unposted again: the readout and "Change" are back.
        await screen.selectPage(TITLE_PAGE);
        await screen.unpost();
        await screen.expectLanguageOnPublicationPages('English');

        // An item in French, posted: the line names the contributor, whose
        // name stands in the English column, the French one open and empty.
        await screen.openPublicationPage(frenchItem.submissionId, TITLE_PAGE);
        await screen.post();
        const reader = new PreprintPage(page, `${tag}/en`);
        await reader.open(frenchItem.submissionId, `Titre ${tag}`);
        await expect(reader.license()).toContainText(copyright('Ada Author (Author)'));
        await screen.openPublicationPage(frenchItem.submissionId, PERMISSIONS_PAGE);
        await screen.expectOpenWith('licenseUrl', CC_BY);
        await screen.expectOpenWith('copyrightHolder', '', 'fr_CA');
        await screen.languageButton('English').click();
        await expect(screen.permissionBox('copyrightHolder', 'en')).toBeVisible({timeout: 30_000});
        await screen.expectOpenWith('copyrightHolder', 'Ada Author (Author)', 'en');

        // Control: the Author sees no readout anywhere; "Preprint" is all
        // the menu they have.
        const author = await screenFor(asUser, `${tag}au`, tag);
        await author.openPublicationPage(submissionId, TITLE_PAGE, {author: true});
        await author.expectNoLanguageOnPublicationPages();
        expect(await author.groupLabels()).toEqual(['Preprint']);
    });

    test('S7: reset every item\'s permissions', async ({page, asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const bareTag = `${tag}k`;
        const [manager, author] = people(tag);
        const other = scratchUser(tag, 'b', 'Bea', 'Author', ['author']);
        await Promise.all([
            opsApi.createContext({tag, sections: [section()], users: [manager, author, other]}),
            opsApi.createContext({tag: bareTag, sections: [section()], users: people(bareTag)}),
        ]);
        // The unposted submission alone is Ada's, so that whatever reaches
        // Ada could only be about it.
        const seed = (suffix, more, submitter = other.username) =>
            opsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter,
                title: `Submission ${suffix} ${tag}`,
                ...more,
            });
        const [overridden, unposted, declined, takenBack, scheduled, bareItem] = await Promise.all([
            seed('p', {published: true, copyrightHolder: HOLDER}),
            seed('u', {}, author.username),
            seed('d', {decisions: ['decline']}),
            seed('t', {published: true, datePublished: '2024-03-15'}),
            seed('f', {published: true, datePublished: '2031-03-04'}),
            opsApi.createSubmission({
                tag: `${bareTag}s`,
                context: bareTag,
                submitter: `${bareTag}au`,
                title: `Submission ${bareTag}`,
                published: true,
            }),
        ]);
        const everyItem = {overridden, unposted, declined, takenBack, scheduled};
        const serverName = `Scratch context ${tag}`;
        const screen = await screenFor(asUser, manager.username, tag);
        const openPermissions = (item) => screen.openPublicationPage(item.submissionId, PERMISSIONS_PAGE);

        await screen.openPublicationPage(takenBack.submissionId, TITLE_PAGE);
        await screen.unpost();
        await screen.expectPublicationStatus('Unposted');

        // The default license shows on the unposted submission at once.
        await openPermissions(unposted);
        await screen.expectOpenWith('licenseUrl', '');
        await new LicenseSettings(screen.page, tag).set({license: CC_BY_NAME});
        await openPermissions(unposted);
        await screen.expectLocked('licenseUrl', licenseSentence(CC_BY_NAME));

        // Control, before OK: holder and year of the unposted submission
        // locked and empty, the posted item's holder the overridden one.
        await screen.expectLocked('copyrightHolder', holderSentence(serverName));
        await screen.expectLocked('copyrightYear', YEAR_SENTENCE);
        await openPermissions(overridden);
        await screen.expectOpenWith('copyrightHolder', HOLDER);

        const linesBefore = {};
        for (const [name, item] of Object.entries(everyItem)) {
            linesBefore[name] = await screen.countLogLines(item.submissionId, METADATA_UPDATED, 'Mona Manager');
        }

        // The confirm box, and Cancel.
        const tool = new PermissionsTool(screen.page, tag, RESET);
        expect(await tool.press('dismiss')).toBe(RESET_QUESTION);
        await openPermissions(overridden);
        await screen.expectOpenWith('copyrightHolder', HOLDER);

        // OK, on the tools page opened afresh; its message is waited for.
        await tool.press('accept');

        // The posted item and its page.
        await openPermissions(overridden);
        await screen.expectOpenWith('copyrightHolder', serverName);
        await screen.expectOpenWith('copyrightYear', String(YEAR));
        await screen.expectOpenWith('licenseUrl', CC_BY);
        const reader = new PreprintPage(page, tag);
        await reader.open(overridden.submissionId, `Submission p ${tag}`);
        await expect(reader.badge()).toHaveCount(1);
        await reader.expectLicenseReads('License', copyright(serverName), CC_BY_SENTENCE);

        // Every other submission; the year of the two undated ones is left
        // unread (A2).
        for (const [item, year] of [[unposted, null], [declined, null], [takenBack, 2024], [scheduled, 2031]]) {
            await openPermissions(item);
            await screen.expectOpenWith('copyrightHolder', serverName);
            await screen.expectOpenWith('licenseUrl', CC_BY);
            if (year) {
                await screen.expectOpenWith('copyrightYear', String(year));
            }
        }

        // One line per item in the log, the manager's.
        for (const [name, item] of Object.entries(everyItem)) {
            expect(
                await screen.countLogLines(item.submissionId, METADATA_UPDATED, 'Mona Manager'),
                `lines of the ${name} item`
            ).toBe(linesBefore[name] + 1);
        }

        // Nobody else is told: no email to Ada and nothing in Ada's Tasks,
        // bounded by a discussion that reaches the other author both ways.
        const subject = `Control ${tag}`;
        await startDiscussion(screen, takenBack.submissionId, subject, 'Bea Author');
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

        // Without a default license: that server's manager still has the
        // License tab, and the reset empties the item's License URL.
        const bare = await screenFor(asUser, `${bareTag}mg`, bareTag);
        const bareSettings = new LicenseSettings(bare.page, bareTag);
        await bareSettings.open();
        await expect(bareSettings.radio('Other license URL')).toBeChecked();
        await expect(bareSettings.otherAddress()).toHaveValue('');
        await bare.openPublicationPage(bareItem.submissionId, PERMISSIONS_PAGE);
        await bare.savePermission('licenseUrl', OTHER_LICENSE);
        await bare.openPublicationPage(bareItem.submissionId, PERMISSIONS_PAGE);
        await bare.expectOpenWith('licenseUrl', OTHER_LICENSE);
        await new PermissionsTool(bare.page, bareTag, RESET).press('accept');
        await bare.openPublicationPage(bareItem.submissionId, PERMISSIONS_PAGE);
        await bare.expectOpenWith('copyrightHolder', `Scratch context ${bareTag}`);
        await bare.expectOpenWith('licenseUrl', '');
    });

    test('S8: the data availability statement reaches the reader', async ({page, asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        await opsApi.createContext({tag, sections: [section()], users: people(tag)});
        const title = `Submission ${tag}`;
        const {submissionId, publicationId: firstVersion} = await opsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: `${tag}au`,
            title,
        });
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        const license = new LicenseSettings(screen.page, tag);
        await license.set({license: CC_BY_NAME, terms: TERMS});
        const settings = new MetadataSettings(screen.page, tag);
        const reader = new PreprintPage(page, tag);
        const ITEM = 'Enable data availability statement metadata';
        const FIELD = 'Data Availability Statement';

        // The setting: one more field on "Metadata", no new page.
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords']);
        const pagesBefore = await screen.publicationPages();
        await settings.set({[ITEM]: true});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords', FIELD]);
        expect(await screen.publicationPages()).toEqual(pagesBefore);

        // The statement, and the reader's page: above the "License" block.
        await screen.typeStatement(STATEMENT);
        await screen.saveForm();
        await screen.post();
        await reader.open(submissionId, title);
        await expect(reader.statementHeading()).toBeVisible();
        await expect(reader.statement()).toHaveText(new RegExp(`^\\s*${FIELD}\\s*${escapeRegExp(STATEMENT)}\\s*$`));
        await expectPrecedes(reader.statement(), reader.license());

        // The statement disabled: gone from "Metadata", still public.
        await settings.set({[ITEM]: false});
        await screen.openPublicationPage(submissionId, 'Metadata');
        await screen.expectFields(['Keywords']);
        await reader.open(submissionId, title);
        await expect(reader.statement()).toContainText(STATEMENT);

        // An older version's page keeps the holder and license it had.
        const serverName = `Scratch context ${tag}`;
        await screen.openPublicationPage(submissionId, TITLE_PAGE);
        await screen.addVersion(2);
        await screen.selectPage(PERMISSIONS_PAGE);
        await screen.expectOpenWith('copyrightHolder', serverName);
        await screen.permissionBox('copyrightHolder').fill(HOLDER);
        await screen.savePermission('licenseUrl', CC_BY_NC);
        await screen.post();
        const expectBothVersions = async (terms) => {
            await reader.open(submissionId, title);
            await expect(outdatedNotice(page)).toHaveCount(0);
            await expect(reader.badge()).toHaveCount(1);
            await reader.expectLicenseReads(
                'License', copyright(HOLDER), badgeSentence('Attribution-NonCommercial'), terms
            );
            await reader.open(submissionId, title, {version: firstVersion});
            await expect(outdatedNotice(page)).toBeVisible();
            await expect(reader.badge()).toHaveCount(1);
            await reader.expectLicenseReads('License', copyright(serverName), CC_BY_SENTENCE, terms);
        };
        await expectBothVersions(TERMS);

        // New License Terms: on both versions' pages.
        const newTerms = 'Reuse with credit and notice.';
        await license.set({terms: newTerms});
        await expectBothVersions(newTerms);
    });

    test('S11: the license the author chose is already there', async ({page, asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        await opsApi.createContext({tag, sections: [section()], users: people(tag)});
        const seed = (suffix, more = {}) =>
            opsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${suffix} ${tag}`,
                ...more,
            });
        const [{submissionId}, {submissionId: controlId}] = await Promise.all([seed('s', {submitted: false}), seed('c')]);
        const screen = await screenFor(asUser, `${tag}mg`, tag);
        await new LicenseSettings(screen.page, tag).set({license: CC_BY_NAME});

        // The wizard: the Author chooses another license than the server's.
        const authorPage = await (await asUser(`${tag}au`)).newPage();
        await authorPage.goto(wizardUrl(tag, submissionId));
        await expectWizardOpen(authorPage);
        await completeAndSubmitDraft(authorPage, {
            galley: true,
            onReaders: async () => {
                const choice = authorPage.getByRole('radio', {name: 'CC Attribution-ShareAlike 4.0', exact: true});
                await choice.check();
                await expect(choice).toBeChecked();
            },
        });

        // "Permissions & Disclosure": the chosen address, open, over the
        // sentence that names the server's default (OPS2); the holder beside
        // it is locked.
        await screen.openPublicationPage(submissionId, PERMISSIONS_PAGE);
        await screen.expectOpenWith('licenseUrl', /^https?:\/\/creativecommons\.org\/licenses\/by-sa\/4\.0\/?$/);
        await expect(screen.permissionSentence('licenseUrl')).toHaveText(licenseSentence(CC_BY_NAME));
        await expect(screen.overrideButton('copyrightHolder')).toBeVisible();

        // The reader's page.
        await screen.post();
        const reader = new PreprintPage(page, tag);
        await reader.open(submissionId, `Submission s ${tag}`);
        await expect(reader.badge()).toHaveCount(1);
        await expect(reader.license()).toContainText(badgeSentence('Attribution-ShareAlike'));

        // Control: without a choice in the wizard the field is locked under
        // the same sentence.
        await screen.openPublicationPage(controlId, PERMISSIONS_PAGE);
        await screen.expectLocked('licenseUrl', licenseSentence(CC_BY_NAME));
    });

    test('S12: a Moderator saves only with the permission', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const roleTag = `${tag}r`;
        await Promise.all([
            opsApi.createContext({
                tag,
                sections: [section()],
                users: [...people(tag), scratchUser(tag, 'mo', 'Milo', 'Moderator', ['sectionEditor'])],
            }),
            // Its manager and administrator hold two roles there.
            opsApi.createContext({
                tag: roleTag,
                sections: [section()],
                users: [
                    scratchUser(roleTag, 'mg', 'Mona', 'Manager', ['manager', 'sectionEditor']),
                    {username: 'admin', roles: ['manager', 'sectionEditor']},
                    scratchUser(roleTag, 'au', 'Ada', 'Author', ['author']),
                ],
            }),
        ]);
        const [{submissionId}, assigned, unassigned] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${tag}`,
                participants: [{username: `${tag}mo`, role: 'sectionEditor'}],
            }),
            opsApi.createSubmission({
                tag: `${roleTag}a`,
                context: roleTag,
                submitter: `${roleTag}au`,
                title: `Assigned ${roleTag}`,
                participants: [`${roleTag}mg`, 'admin'].map((username) => ({
                    username,
                    role: 'sectionEditor',
                    canChangeMetadata: false,
                })),
            }),
            opsApi.createSubmission({
                tag: `${roleTag}u`,
                context: roleTag,
                submitter: `${roleTag}au`,
                title: `Unassigned ${roleTag}`,
            }),
        ]);
        const manager = await screenFor(asUser, `${tag}mg`, tag);
        const moderator = await screenFor(asUser, `${tag}mo`, tag);
        const openAs = (screen) => screen.openPublicationPage(submissionId, TITLE_PAGE);
        // Control: the manager, assigned to nothing here, saves and sees
        // "Change", before the permission and after it.
        const expectManagerSaves = async (subtitle) => {
            await openAs(manager);
            await manager.expectLanguage('English', {change: true});
            await manager.typeInto('subtitle', subtitle);
            await manager.saveForm();
        };

        // The assignment's box arrives ticked for the Moderator; untick it.
        const assignment = await openAssignment(manager, submissionId, 'Milo Moderator', 'Moderator');
        await expect(assignment.metadataBox()).toBeChecked();
        await assignment.cancel();
        await setPermission(manager, submissionId, 'Milo Moderator', 'Moderator', false);
        await expectManagerSaves('Before');

        // The pages without the permission: "Save" disabled, the boxes can
        // be typed in (A8), nothing kept; the readout without "Change".
        await openAs(moderator);
        await expect(moderator.formSave()).toBeVisible({timeout: 30_000});
        await expect(moderator.formSave()).toBeDisabled();
        await moderator.expectHolds('subtitle', holding('Before'));
        await moderator.prefix().fill('The');
        await expect(moderator.prefix()).toHaveValue('The');
        await moderator.expectLanguage('English', {change: false});
        await openAs(moderator);
        await moderator.expectHolds('subtitle', holding('Before'));
        await expect(moderator.prefix()).toHaveValue('');

        // The permission granted, and the pages with it. No language change
        // is gone through with here (A19).
        await setPermission(manager, submissionId, 'Milo Moderator', 'Moderator', true);
        await openAs(moderator);
        await expect(moderator.formSave()).toBeEnabled({timeout: 30_000});
        await moderator.expectLanguage('English', {change: true});
        await moderator.expectHolds('subtitle', holding('Before'));
        await moderator.prefix().fill('The');
        await moderator.saveForm();
        await openAs(moderator);
        await expect(moderator.prefix()).toHaveValue('The', {timeout: 30_000});
        await expectManagerSaves('After');

        // A manager, then the Site Administrator, assigned as Moderator only,
        // without the permission: "Save" disabled there, and saving on the
        // other submission.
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

    test('S14: a server that takes metadata in a second language', async ({page, asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        await opsApi.createContext({
            tag,
            context: BILINGUAL,
            sections: [section()],
            metadata: {keywords: 'enable', dataAvailability: 'enable'},
            users: people(tag),
        });
        const title = `Submission ${tag}`;
        const secondTitle = `Second ${tag}`;
        const [{submissionId}, {submissionId: secondId}] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}s`, context: tag, submitter: `${tag}au`, title}),
            opsApi.createSubmission({tag: `${tag}b`, context: tag, submitter: `${tag}au`, title: secondTitle}),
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
        await screen.post();
        const english = new PreprintPage(page, `${tag}/en`);
        await english.open(submissionId, title);
        await expect(english.statementHeading()).toBeVisible();
        await expect(english.statement()).toContainText(frenchStatement);
        const french = new PreprintPage(page, `${tag}/fr_CA`);
        await french.open(submissionId, frenchTitle);
        await expect(french.badge()).toHaveCount(1);
        await expect(french.license()).toContainText(TERMS);

        // The language taken off: the preprint with French text keeps the
        // button; control: the one without has none.
        await languages.set(FRENCH, 'Metadata', false);
        await openTitlePage(submissionId, title);
        await expect(screen.languageButton(FRENCH)).toBeVisible();
        await openTitlePage(secondId, secondTitle);
        await expect(screen.languageBar()).toHaveCount(0);
        await expect(screen.languageButton(FRENCH)).toHaveCount(0);
    });
});
