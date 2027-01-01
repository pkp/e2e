// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U48-jats-and-body-text.spec.js
 *
 * JATS & Body Text: the OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (S1–S8 and S10–S14; S9 is the press's and
 * the preprint server's), and seven `test.fixme`.
 * Spec: lines/stable-3_5_0/docs/specs/U48-jats-and-body-text.md
 *
 * Deliberately NOT covered, by register ID (the spec's Coverage section is
 * the record of everything else left out): A6, A7 (S1 reads the galley's
 * text only), A10, A11 (S3 leaves the Funding Coordinator's "Download"
 * unpressed), A13, A20, A29, A31, A32 (S12 reads the page in the article's
 * language), A33 (S13 drops with the page at its top).
 *
 * The `test.fixme`s stand for the faults of this version's own that the
 * rules state with no register entry, each beside the scenario it touches
 * and naming the ci-triage row it waits on: Rules 2d and 2e (twice) beside
 * S1, Rules 3b and 4a beside S13, Rules 2c and 8 beside S14.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. S2–S6, S10 and S13 run on publicknowledge on their own
 * scratch submissions (`manager.maya`, submitter `author.alex`; S3's and
 * S13's `layouteditor.leo` and S3's `assistant.rita` as participants), the
 * others on scratch journals with throwaway accounts (the username twice as
 * password), as footnote v says. No key makes a contributor's preferred
 * name, a page number, a second version or a file uploaded by anyone but
 * `admin`: those are typed or pressed on screen. S13's "second.xml" is
 * written to the test's own output folder.
 *
 * Every absence is read settled and paired with a positive control (M4,
 * M6): the page's buttons are read as one exact list; S1's mailbox silence
 * is bounded by a "Notify" the test sends to a spare account of its own
 * journal (A8); a refused upload is bounded by its own answer, and read as
 * not stored on the page opened again. "No message" is read on a throwaway
 * account's page (S1), or counted from a mark set before the step (S13),
 * since a notice another test left for a shared account shows on any page
 * of it. A file is dragged with the browser's own drag events. Everything
 * runs in the parallel `ojs` project.
 */
const fs = require('fs');
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {FileList} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {pastCloseWindow} = require('../../../../shared/playwright/pages/IdentifiersPages.js');
const {WebsitePluginsPage, markNotices, notices, expectFreshNotice} = require('../../../../shared/playwright/pages/PluginsPages.js');
const {CitationStyleSettings} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {ReferencesPage} = require('../../../../shared/playwright/pages/CitationsPages.js');
const {OaiRepository} = require('../../../../shared/playwright/pages/OaiPages.js');
const {
    JATS_TEXT: TEXT,
    JatsPage,
    bodyPart,
    articleLinks,
    jatsLink,
    openArticle,
    gotoDownload,
    gotoText,
    serverStamp,
    browserStamp,
} = require('../../../../shared/playwright/pages/JatsBodyTextPages.js');
const {PublicationScreen} = require('../pages/PublicationMetadataPages.js');
const {ContributorsPanel, stubRegistryRecords} = require('../pages/ContributorPages.js');

const JOURNAL = 'publicknowledge';
const MANAGER = 'manager.maya';
const AUTHOR = 'author.alex';
const LAYOUT_EDITOR = 'layouteditor.leo';
const PRODUCTION = ['skipExternalReview', 'sendToProduction'];
const REF_ALPHA = 'Alpha, A. (2020). First reference.';
const REF_BETA = 'Beta, B. (2021). Second reference.';
const REF_GAMMA = 'Gamma, C. (2022). Third reference. https://doi.org/10.1234/x.';
const FIXTURE_TITLE = 'A JATS fixture article';
const FIXTURE_BODY = 'The body text of the JATS fixture, one paragraph.';
const SECOND_TITLE = 'A second JATS article';
const REVISED_TITLE =
    'Revised JATS article with lined, raised and lowered words and <i>species names</i>';
const PUBLISHED_ISSUE = {volume: 1, number: 1, year: 2025};
const UNPUBLISHED_ISSUE = {volume: 3, number: 1, year: 2028};
const JATS_PLUGIN = 'jatstemplateplugin';
const ROLE_REFUSED = 'The current role does not have access to this operation.';
const FILES = path.join(__dirname, '..', 'fixtures', 'files');
const fixture = (name) => path.join(FILES, name);
const ARTICLE_XML = fixture('article.xml');

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u48${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * Seed a scratch journal with a throwaway Journal Manager and the Author
 * Ada Alder, and `extra` accounts; returns the usernames.
 */
async function seedJournal(ojsApi, tag, {extra = [], ...keys} = {}) {
    const users = [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Alder', ['author']), ...extra];
    await ojsApi.createContext({tag, users, ...keys});
    return {manager: `${tag}mg`, author: `${tag}au`};
}

/** An article in Production on the seeded journal, by its seeded author. */
function seedArticle(ojsApi, tag, keys = {}) {
    return ojsApi.createSubmission({tag, context: JOURNAL, submitter: AUTHOR, title: `Article ${tag}`, decisions: PRODUCTION, ...keys});
}

/** A page as `username`: the workflow of `contextPath` and its "JATS XML" page. */
async function pageAs(asUser, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    const frame = new PublicationScreen(page, contextPath);
    return {page, frame, jats: new JatsPage(page, frame)};
}

/** A signed-out visitor's page (an explicit empty state, patterns.md lesson 8). */
async function visitorPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    return context.newPage();
}

/** The Tasks bell's number (0 without a badge). */
async function bellCount(page) {
    const bell = page.getByRole('button', {name: /^Tasks/});
    await expect(bell).toBeVisible({timeout: 30_000});
    const text = flat(await bell.innerText());
    const match = text.match(/^Tasks(?: (\d+))?$/);
    if (!match) {
        throw new Error(`the bell reads "${text}"`);
    }
    return match[1] ? Number(match[1]) : 0;
}

/**
 * No notice since the last `markNotices`, once the page has had the time to
 * draw one after the step's answer: the place they show in is there, and
 * holds none.
 */
async function expectNoFreshNotice(page) {
    await pastCloseWindow(page);
    await expect(page.locator('.app__notifications')).toBeAttached();
    await expect(notices(page, undefined, {fresh: true})).toHaveCount(0);
}

/** Whitespace folded, ends trimmed. */
const flat = (text) => (text || '').replace(/\s+/g, ' ').trim();

/** The "Last Modification at {date} by {username}" line, parsed. */
function modificationLine(text) {
    const match = flat(text).match(/^Last Modification at (\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) by (\S+)$/);
    if (!match) {
        throw new Error(`the line reads "${text}"`);
    }
    return {date: match[1], username: match[2]};
}

/** A date read in a line or a name stands between two others (inclusive). */
function expectBetween(value, from, to) {
    expect(value >= from && value <= to, `${value} between ${from} and ${to}`).toBe(true);
}

/** The generated XML's download: "jats-{n}-{date}-{time}.xml", by the browser's clock. */
async function downloadGenerated(page, jats, versionNumber) {
    const from = await browserStamp(page);
    const saved = await jats.download();
    const to = await browserStamp(page);
    const name = saved.name.match(/^jats-(\d+)-(\d{8}-\d{6})\.xml$/);
    expect(name, saved.name).not.toBeNull();
    expect(name?.[1]).toBe(versionNumber);
    expectBetween(name?.[2] ?? '', from, to);
    return saved;
}

/** The History lines whose event names `name` (in quotes), newest first, as "{user} | {event}". */
async function historyNaming(page, frame, name) {
    const log = new ActivityLogWindow(page, frame);
    await log.open();
    const lines = (await log.historyLines()).filter((line) => line.event.includes(`"${name}"`));
    await log.close();
    await pastCloseWindow(page);
    return lines.map((line) => `${line.user} | ${line.event}`);
}

/** The XML's references, each with its text and any markup in it. */
const references = (xml) => [...xml.matchAll(/<mixed-citation[^>]*>([\s\S]*?)<\/mixed-citation>/g)].map((m) => flat(m[1]));

/** Write "second.xml" to the test's own output folder: article.xml under another title. */
function writeSecondFile(testInfo) {
    const file = testInfo.outputPath('second.xml');
    fs.mkdirSync(path.dirname(file), {recursive: true});
    const text = fs.readFileSync(ARTICLE_XML, 'utf8');
    expect(text).toContain(FIXTURE_TITLE);
    fs.writeFileSync(file, text.replace(FIXTURE_TITLE, SECOND_TITLE));
    return file;
}

/** Fill a contributor's window (the seeded submitter has no Country, which "Save" requires) and save. */
async function editAda(panel, fill) {
    const dialog = await panel.openEdit('Ada Alder');
    await panel.fillPerson(dialog, {country: 'Iceland'});
    await fill(dialog);
    await panel.saveContributor(dialog);
}

test.describe('JATS & Body Text', () => {
    test('S1: the generated JATS XML, an upload and a delete', {tag: '@smoke'}, async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        const spare = `${tag}x`;
        const {manager, author} = await seedJournal(ojsApi, tag, {extra: [user(spare, 'Xena', 'Spare', ['author'])]});
        const [submission, control] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: 'JATS scenario article',
                abstract: 'An abstract about the sea.',
                keywords: ['tides'],
                citationsRaw: [REF_ALPHA, REF_BETA],
                decisions: PRODUCTION,
                galleys: [{label: 'HTML', file: 'article.html'}],
            }),
            ojsApi.createSubmission({tag: `${tag}c`, context: tag, submitter: spare}),
        ]);
        const {page, frame, jats} = await pageAs(asUser, manager, tag);

        // The generated XML: the headings, "Upload" and "Download" on the
        // heading's right and no "Delete"; the XML below, the generated
        // line under it (Fields; Rule 1).
        await frame.gotoEditorial(submission.submissionId);
        const bell = await bellCount(page);
        await jats.openFromMenu();
        await expect(frame.heading()).toHaveText('Publication: JATS XML');
        await expect(jats.boxHeading()).toHaveText(TEXT.boxHeading);
        await jats.expectButtons(['Upload', 'Download']);
        await expect
            .poll(async () => {
                const heading = await jats.boxHeading().boundingBox();
                const upload = await jats.button('Upload').boundingBox();
                const download = await jats.button('Download').boundingBox();
                const xmlBox = await jats.xml().boundingBox();
                const line = await jats.line().boundingBox();
                if (!heading || !upload || !download || !xmlBox || !line) return 'not on screen';
                return [
                    upload.x > heading.x && download.x > upload.x,
                    xmlBox.y >= upload.y + upload.height,
                    line.y >= xmlBox.y + xmlBox.height,
                ];
            })
            .toEqual([true, true, true]);
        await expect(jats.line()).toHaveText(TEXT.generatedLine);

        // What the XML carries: the journal's name, the section, the title,
        // the keyword, the contributor with their email, and at the end both
        // references (Rule 2).
        let xml = await jats.xmlText();
        expect(xml).toContain(`<journal-title xml:lang="en">Scratch context ${tag}</journal-title>`);
        expect(xml).toContain('<subject>Articles</subject>');
        expect(xml).toMatch(/<article-title[^>]*>JATS scenario article<\/article-title>/);
        expect(xml).toContain('<kwd>tides</kwd>');
        expect(xml).toContain('<surname>Alder</surname>');
        expect(xml).toContain('<given-names>Ada</given-names>');
        expect(xml).toContain(`<email>${mailOf(author)}</email>`);
        expect(xml).toMatch(/<ref-list>[\s\S]*<\/ref-list>\s*<\/back>\s*<\/article>$/);
        expect(references(xml)).toEqual([REF_ALPHA, REF_BETA]);

        // What it leaves out: the abstract, and with no issue a publication
        // date; the date submitted is there (Rules 2, 2c).
        expect(xml).not.toContain('An abstract about the sea.');
        expect(xml).toMatch(/<event event-type="received">[\s\S]*?<year>\d{4}<\/year>/);
        expect(xml).not.toMatch(/<pub-date/);

        // The HTML galley's text in the body part (Rule 2a); "Pages" empty:
        // no first page, last page or page count (Rule 2b).
        expect(bodyPart(xml)).toContain('A small HTML file');
        expect(xml).not.toMatch(/<fpage|<lpage|<page-count/);

        // A metadata change, with formatting: each word in its own markup,
        // the typed tag as text (Rules 1, 2).
        await frame.selectPage('Title & Abstract');
        await frame.typeInto('title', REVISED_TITLE);
        await frame.formatTitleWord('lined', 'Underline');
        await frame.formatTitleWord('raised', 'Superscript');
        await frame.formatTitleWord('lowered', 'Subscript');
        await frame.saveForm();
        await jats.openFromMenu();
        await expect(jats.xml()).toContainText('Revised JATS article');
        xml = await jats.xmlText();
        expect(flat(xml.match(/<article-title[^>]*>([\s\S]*?)<\/article-title>/)?.[1])).toBe(
            'Revised JATS article with <underline>lined</underline>, <sup>raised</sup> and <sub>lowered</sub> words and &lt;i&gt;species names&lt;/i&gt;'
        );

        // A preferred public name, beside the given and the family name
        // (Rule 2).
        await frame.selectPage('Contributors');
        const contributors = new ContributorsPanel(page);
        await editAda(contributors, (dialog) => contributors.fillPerson(dialog, {preferred: 'A. C. Alder'}));
        await jats.openFromMenu();
        await expect(jats.xml()).toContainText('A. C. Alder');
        xml = await jats.xmlText();
        expect(xml).toMatch(/<string-name[^>]*>A\. C\. Alder<\/string-name>/);
        expect(xml).toContain('<surname>Alder</surname>');
        expect(xml).toContain('<given-names>Ada</given-names>');

        // The page numbers: "99-120" in "Pages" (Rule 2b).
        await frame.openIssuePage();
        await frame.saveEntry('pages', '99-120');
        await jats.openFromMenu();
        await expect(jats.xml()).toContainText('<fpage>99</fpage>');
        xml = await jats.xmlText();
        expect(xml).toContain('<lpage>120</lpage>');
        expect(xml).toMatch(/<page-count count="22"\s*\/>/);

        // A reference with a DOI: third in the list, as typed, its address
        // plain text (Rule 2).
        const referencesPage = new ReferencesPage(page, frame);
        await referencesPage.open();
        await referencesPage.typeLastLine(REF_GAMMA);
        await referencesPage.save();
        await jats.openFromMenu();
        await expect(jats.xml()).toContainText('Third reference.');
        expect(references(await jats.xmlText())).toEqual([REF_ALPHA, REF_BETA, REF_GAMMA]);

        // "Download" of the generated XML, {n} the number after "/version/"
        // in the "Preview" address (Rule 7).
        const previewAddress = await frame.pressPreview();
        const versionNumber = previewAddress.match(/\/version\/(\d+)$/)?.[1] ?? '';
        await jats.open(submission.submissionId);
        await downloadGenerated(page, jats, versionNumber);

        // "Upload": the file's XML and title, the line with the server's
        // time and the manager's username, "Delete" in the place of
        // "Upload"; no message (Rule 3; Fields, the line under the XML).
        await markNotices(page);
        const from = serverStamp(new Date(Date.now() - 2000));
        await jats.upload(ARTICLE_XML);
        const to = serverStamp(new Date(Date.now() + 2000));
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await expect(jats.xml()).not.toContainText('Revised JATS article');
        const line = modificationLine(await jats.line().innerText());
        expect(line.username).toBe(manager);
        expectBetween(line.date, from, to);
        await jats.expectButtons(['Delete', 'Download']);
        await expectNoFreshNotice(page);

        // The uploaded file's "Download" (Rule 7).
        let saved = await jats.download();
        expect(saved.name).toBe('article.xml');
        expect(saved.text).toBe(fs.readFileSync(ARTICLE_XML, 'utf8'));

        // "Delete", then "Cancel": the window's text and buttons; the file
        // stays (Rule 5).
        const dialog = await jats.openDelete();
        await expect(dialog).toContainText(TEXT.deleteMessage);
        await expect(dialog.getByRole('button', {name: TEXT.deleteButton, exact: true})).toBeVisible();
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await jats.cancelDelete();
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await jats.expectButtons(['Delete', 'Download']);

        // "Delete JATS File": the generated XML again (Rules 1, 5).
        await jats.openDelete();
        await jats.confirmDelete();
        await expect(jats.xml()).toContainText('Revised JATS article');
        await expect(jats.xml()).not.toContainText(FIXTURE_TITLE);
        await expect(jats.line()).toHaveText(TEXT.generatedLine);
        await jats.expectButtons(['Upload', 'Download']);

        // The History: the upload and the delete, both the manager's (Side
        // effects).
        const history = await historyNaming(page, frame, 'article.xml');
        expect(history.some((l) => /^Mona Manager \| Revision "article\.xml" was uploaded for file \d+\.$/.test(l)), JSON.stringify(history)).toBe(true);
        expect(history).toContain(`Mona Manager | A file "article.xml" was deleted for submission ${submission.submissionId} by ${manager}.`);

        // Control: "Download" saves a generated file again (Rules 5, 7).
        saved = await downloadGenerated(page, jats, versionNumber);
        expect(saved.text).toContain('Revised JATS article');

        // No notice: the Tasks bell's number unchanged on a fresh page
        // (Side effects).
        await frame.gotoEditorial(submission.submissionId);
        expect(await bellCount(page)).toBe(bell);

        // No email about any of it: bounded by the one mail the test sends
        // itself, a "Notify" to the spare (Side effects; A8).
        await frame.gotoWorkflow(control.submissionId);
        await frame.openStage('Submission');
        await frame.notifyParticipant('Xena Spare', `<p>Control ${tag}</p>`);
        const afterControl = {to: mailOf(spare), contains: `Control ${tag}`};
        await pkpMail.expectNone({to: mailOf(author), afterControl});
        await pkpMail.expectNone({to: mailOf(manager), afterControl});
    });

    // The app's fault, stated in Rule 2d: the sentence is the code of the
    // license's badge, shown as text. Enabled when it reads as a sentence.
    test.fixme('S1: a Creative Commons license is named in a sentence (Rule 2d: the XML gives the code of its badge; ci-triage "Found by the 3.5 build-out of U48")', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s1l', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const {submissionId} = await ojsApi.createSubmission({tag, context: tag, submitter: author, decisions: PRODUCTION});
        const {frame, jats} = await pageAs(asUser, manager, tag);
        await frame.openPublicationPage(submissionId, 'Permissions & Disclosure');
        await frame.savePermission('licenseUrl', 'https://creativecommons.org/licenses/by/4.0');
        await jats.openFromMenu();
        await expect(jats.xml()).toContainText('xlink:href="https://creativecommons.org/licenses/by/4.0"');
        const sentence = flat((await jats.xmlText()).match(/<license-p>([\s\S]*?)<\/license-p>/)?.[1]);
        expect(sentence).toContain('Creative Commons Attribution 4.0 International License');
        expect(sentence).not.toMatch(/&lt;|<img|<a /);
    });

    // The app's fault, stated in Rule 2e: a biography's accented letters are
    // garbled. Enabled when they read as typed.
    test.fixme('S1: an accented letter in a biography reads as typed (Rule 2e: "Müller" reads "MÃ¼ller"; ci-triage "Found by the 3.5 build-out of U48")', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s1b', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const {submissionId} = await ojsApi.createSubmission({tag, context: tag, submitter: author, decisions: PRODUCTION});
        const {page, frame, jats} = await pageAs(asUser, manager, tag);
        await frame.gotoEditorial(submissionId);
        await frame.selectPage('Contributors');
        const contributors = new ContributorsPanel(page);
        await editAda(contributors, () => frame.setRichText('contributor-biography-control-en', '<p>A pupil of Müller.</p>'));
        await jats.openFromMenu();
        await expect(jats.xml()).toContainText('A pupil of');
        const biography = flat((await jats.xmlText()).match(/<bio[^>]*>([\s\S]*?)<\/bio>/)?.[1]);
        expect(biography).toBe('<p>A pupil of Müller.</p>');
    });

    // The app's fault, stated in Rule 2e: the homepage is tied to the
    // affiliation of the contributor before. Enabled when it is not.
    test.fixme('S1: a homepage is not tied to another contributor\'s affiliation (Rule 2e: it is; ci-triage "Found by the 3.5 build-out of U48")', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s1h', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const {submissionId} = await ojsApi.createSubmission({tag, context: tag, submitter: author, decisions: PRODUCTION});
        const {page, frame, jats} = await pageAs(asUser, manager, tag);
        await stubRegistryRecords(page, []);
        await frame.gotoEditorial(submissionId);
        await frame.selectPage('Contributors');
        const contributors = new ContributorsPanel(page);
        await editAda(contributors, (dialog) => contributors.addTypedInstitution(dialog, 'Kestrel University'));
        const dialog = await contributors.openAdd();
        await contributors.fillPerson(dialog, {given: 'Dan', family: 'Dogwood', email: `${tag}d@mail.test`, country: 'Iceland'});
        await contributors.fillUrl(dialog, 'https://dan.example.org');
        await contributors.pickRole(dialog, 'Author');
        await contributors.saveContributor(dialog);
        await jats.openFromMenu();
        await expect(jats.xml()).toContainText('https://dan.example.org');
        const xml = await jats.xmlText();
        expect(xml).toMatch(/<aff id="aff-1">\s*<institution[^>]*>Kestrel University</);
        const homepage = xml.match(/<\w+([^>]*)>https:\/\/dan\.example\.org</);
        expect(homepage, 'the homepage in the XML').not.toBeNull();
        expect(homepage?.[1]).not.toContain('aff');
    });

    test('S2: no "Body Text" page, and no Word file sent to one', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s2', testInfo);
        const {submissionId} = await seedArticle(ojsApi, tag, {files: [{file: 'article.docx'}]});
        const {page, frame} = await pageAs(asUser, MANAGER, JOURNAL);

        // The "Publication" group: no "Body Text"; control: "JATS XML"
        // (Purpose).
        await frame.gotoEditorial(submissionId);
        const pages = await frame.publicationPages();
        expect(pages).toContain('JATS XML');
        expect(pages).not.toContain('Body Text');

        // The Word file's row: its whole menu, with no "Send to Text Editor"
        // (Purpose).
        await frame.selectStage('Submission');
        const files = new FileList(page, frame, 'Submission Files');
        expect(await files.menuEntries(files.row('article.docx'))).toEqual(['Edit', 'More Information', 'Delete']);
    });

    test('S3: roles that may not edit the publication', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const jatsFile = {jats: {file: 'article.xml'}};
        const leo = {username: LAYOUT_EDITOR, role: 'layoutEditor'};
        const [without, permitted, review] = await Promise.all([
            seedArticle(ojsApi, tag, {...jatsFile, participants: [leo]}),
            seedArticle(ojsApi, `${tag}p`, {...jatsFile, participants: [{...leo, canChangeMetadata: true}]}),
            seedArticle(ojsApi, `${tag}r`, {
                ...jatsFile,
                decisions: ['sendExternalReview'],
                participants: [{username: 'assistant.rita', role: 'funding'}],
            }),
        ]);

        // The Layout Editor without the permission: "Download" alone, which
        // saves the file (Actors rows 1, 2; Settings bullet 2).
        const le = await pageAs(asUser, LAYOUT_EDITOR, JOURNAL);
        await le.jats.open(without.submissionId);
        await expect(le.jats.xml()).toContainText(FIXTURE_TITLE);
        await le.jats.expectButtons(['Download']);
        expect((await le.jats.download()).name).toBe('article.xml');

        // The Layout Editor with the permission: "Delete" too (Actors row 2;
        // Settings bullet 2).
        await le.jats.open(permitted.submissionId);
        await expect(le.jats.xml()).toContainText(FIXTURE_TITLE);
        await le.jats.expectButtons(['Delete', 'Download']);

        // The Funding Coordinator in Review: "Download" alone, left
        // unpressed (Actors rows 1, 2; A11).
        const fc = await pageAs(asUser, 'assistant.rita', JOURNAL);
        await fc.jats.open(review.submissionId);
        await expect(fc.jats.xml()).toContainText(FIXTURE_TITLE);
        await fc.jats.expectButtons(['Download']);

        // Control: the Journal Manager on the first article (Actors row 2).
        const jm = await pageAs(asUser, MANAGER, JOURNAL);
        await jm.jats.open(without.submissionId);
        await expect(jm.jats.xml()).toContainText(FIXTURE_TITLE);
        await jm.jats.expectButtons(['Delete', 'Download']);
    });

    test('S4: no "JATS XML" link on a published article\'s page', async ({asUser, ojsApi, browser, baseURL}, testInfo) => {
        const tag = makeTag('s4', testInfo);
        const [uploaded, galley] = await Promise.all([
            seedArticle(ojsApi, tag, {galleys: [{label: 'PDF', file: 'article.pdf'}], jats: {file: 'article.xml'}, published: true}),
            seedArticle(ojsApi, `${tag}g`, {galleys: [{label: 'XML', file: 'article.xml'}], published: true}),
        ]);
        const visitor = await visitorPage(browser, baseURL);

        // The article's page: "PDF" and no "JATS XML" (Rule 6).
        await openArticle(visitor, JOURNAL, uploaded.submissionId);
        await expect(articleLinks(visitor)).toHaveText(['PDF']);
        await expect(jatsLink(visitor)).toHaveCount(0);

        // No box to publish it: the uploaded XML, and nothing to tick
        // (Rule 6).
        const {frame, jats} = await pageAs(asUser, MANAGER, JOURNAL);
        await jats.open(uploaded.submissionId);
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await jats.expectNoChoice();
        await expect(frame.primaryColumn()).not.toContainText('Make available with publication');

        // Control: the second article's page lists the "XML" galley (Rule 6).
        await openArticle(visitor, JOURNAL, galley.submissionId);
        await expect(articleLinks(visitor)).toHaveText(['XML']);
    });

    test('S5: no "JATS XML" link on the preview of an unpublished article', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const {submissionId} = await seedArticle(ojsApi, tag, {
            galleys: [{label: 'PDF', file: 'article.pdf'}],
            jats: {file: 'article.xml'},
        });
        const {page, frame, jats} = await pageAs(asUser, MANAGER, JOURNAL);

        // "Preview": the notice, "PDF" (the control) and no "JATS XML"
        // (Rule 6).
        await frame.gotoEditorial(submissionId);
        await frame.headerButton('Preview').click();
        await expect(frame.previewNotice()).toBeVisible({timeout: 30_000});
        await expect(articleLinks(page)).toHaveText(['PDF']);
        await expect(jatsLink(page)).toHaveCount(0);

        // Control: the workflow's page shows the uploaded file (Rule 3).
        await jats.open(submissionId);
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
    });

    test('S6: a new version keeps the JATS file', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s6', testInfo);
        const {submissionId} = await seedArticle(ojsApi, tag, {jats: {file: 'article.xml'}, published: true});
        const {page, frame, jats} = await pageAs(asUser, MANAGER, JOURNAL);

        // The published version's page: "Download" alone, the line naming
        // the uploader (Fields; Rule 8).
        await jats.open(submissionId);
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await jats.expectButtons(['Download']);
        const noted = flat(await jats.line().innerText());
        expect(modificationLine(noted).username).toBe('admin');
        const before = await historyNaming(page, frame, 'article.xml');

        // "Create New Version": version 2 has the file, with "Delete", its
        // line the moment of the version and still the uploader (Rule 9).
        const from = serverStamp(new Date(Date.now() - 2000));
        await frame.createNewVersion();
        const to = serverStamp(new Date(Date.now() + 2000));
        await frame.expectVersion(2);
        await jats.openFromMenu();
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await jats.expectButtons(['Delete', 'Download']);
        const copy = modificationLine(await jats.line().innerText());
        expect(copy.username).toBe('admin');
        expectBetween(copy.date, from, to);

        // The copy in the History, under the manager's name (Side effects).
        const after = await historyNaming(page, frame, 'article.xml');
        expect(after.length, JSON.stringify(after)).toBe(before.length + 1);
        expect(after[0]).toMatch(/^Maya Manager \| .*"article\.xml"/);
        expect(before.every((l) => l.startsWith('admin admin | ')), JSON.stringify(before)).toBe(true);

        // The copy is a file of its own: deleting it leaves the generated
        // XML (Rules 1, 5, 9).
        await jats.openDelete();
        await jats.confirmDelete();
        await expect(jats.line()).toHaveText(TEXT.generatedLine);
        await expect(jats.xml()).not.toContainText(FIXTURE_TITLE);

        // Control: version 1 still has its file and its line (Rules 1, 9).
        await frame.chooseVersion(1);
        await jats.expectLoaded();
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await expect(jats.line()).toHaveText(noted);
    });

    test('S7: "JATS Template Plugin" off and on', async ({asUser, ojsApi, browser, baseURL}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        const [productionEditor, layoutEditor] = [`${tag}pe`, `${tag}le`];
        const {manager, author} = await seedJournal(ojsApi, tag, {
            issues: [{...PUBLISHED_ISSUE, published: true}],
            plugins: {oaimetadataformatplugin_jats: {enabled: true}},
            extra: [
                user(productionEditor, 'Petra', 'Production', ['productionEditor']),
                user(layoutEditor, 'Lars', 'Layout', ['layoutEditor']),
            ],
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Plugin ${tag}`,
            decisions: PRODUCTION,
            files: [{file: 'article.xml', list: 'productionReady'}],
            published: true,
            issue: PUBLISHED_ISSUE,
        });
        const {page, frame, jats} = await pageAs(asUser, manager, tag);
        const visitor = await visitorPage(browser, baseURL);
        const oai = new OaiRepository(String(baseURL), tag);
        /** The visitor's harvest: the article's one record holds the file's body text. */
        const expectHarvested = async () => {
            await visitor.goto(oai.url('verb=ListRecords&metadataPrefix=jats'));
            const list = await oai.listRecords({metadataPrefix: 'jats'});
            expect(list.records).toHaveLength(1);
            await expect.poll(async () => (await visitor.content()).includes(FIXTURE_BODY), {timeout: 30_000}).toBe(true);
        };

        // The link to a production ready file: the manager's saves the file,
        // the visitor's answers "404 Not Found" (Rule 2; Settings bullet 1).
        await jats.open(submissionId);
        await expect(jats.line()).toHaveText(TEXT.generatedLine);
        const links = [...(await jats.xmlText()).matchAll(/xlink:href="([^"]*jatsTemplate\/download[^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
        expect(links).toHaveLength(1);
        const link = links[0];
        expect((await gotoDownload(page, link)).name).toBe('article.xml');
        expect((await gotoText(visitor, link)).text).toContain(TEXT.notFound);

        // The file handed to harvesters (Rule 6).
        await expectHarvested();

        // The Layout Editor turned away from Settings › Website (Actors row
        // 3).
        const le = await pageAs(asUser, layoutEditor, tag);
        const settingsUrl = new WebsitePluginsPage(le.page, tag).url();
        await le.frame.expectAccessDeniedPage(settingsUrl, ROLE_REFUSED);

        // The Production Editor switches it off (Actors row 3).
        const pe = await pageAs(asUser, productionEditor, tag);
        const plugins = new WebsitePluginsPage(pe.page, tag);
        await plugins.goto();
        const question = await plugins.list.pressTicked(JATS_PLUGIN);
        await expect(question.getByRole('button', {name: 'OK', exact: true})).toBeVisible();
        await expect(question.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await markNotices(pe.page);
        await plugins.list.confirmDisable(JATS_PLUGIN);
        await expectFreshNotice(pe.page, 'The plugin "JATS Template Plugin" has been disabled.');

        // The "JATS XML" page, plugin off: generated all the same (Settings
        // bullet 1; Rule 1).
        await jats.open(submissionId);
        await expect(jats.xml()).toContainText(`Plugin ${tag}`);
        await expect(jats.line()).toHaveText(TEXT.generatedLine);
        await jats.expectButtons(['Download']);

        // The link, plugin off (Settings bullet 1).
        expect((await gotoText(page, link)).text).toContain(TEXT.notFound);

        // Harvesters, plugin off: the file all the same (Rule 6; Settings
        // bullet 1).
        await expectHarvested();

        // Control: ticked again, the link saves the file again (Actors row
        // 3; Settings bullet 1).
        await plugins.goto();
        await markNotices(pe.page);
        await plugins.list.tick(JATS_PLUGIN);
        await expectFreshNotice(pe.page, 'The plugin "JATS Template Plugin" has been enabled.');
        expect((await gotoDownload(page, link)).name).toBe('article.xml');
    });

    test('S8: no "JATS XML" link for a signed-in Reader either', async ({ojsApi, browser, baseURL}, testInfo) => {
        const tag = makeTag('s8', testInfo);
        const reader = `${tag}rd`;
        const {author} = await seedJournal(ojsApi, tag, {
            restrictArticleAccess: true,
            issues: [{...PUBLISHED_ISSUE, published: true}],
            extra: [user(reader, 'Rhea', 'Reader', ['reader'])],
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Registered ${tag}`,
            decisions: PRODUCTION,
            galleys: [{label: 'PDF', file: 'article.pdf'}],
            jats: {file: 'article.xml'},
            published: true,
            issue: PUBLISHED_ISSUE,
        });
        const page = await visitorPage(browser, baseURL);
        // "PDF" both times is the control ("Requires Login…" may follow it
        // for a visitor).
        const expectPdfAlone = async () => {
            await openArticle(page, tag, submissionId);
            await expect(articleLinks(page)).toHaveText([/^\s*PDF\b/]);
            await expect(jatsLink(page)).toHaveCount(0);
        };

        // Signed out, then signed in (Rule 6).
        await expectPdfAlone();
        const login = new LoginPage(page);
        await login.gotoContext(tag);
        await login.signIn(reader, `${reader}${reader}`);
        await expectPdfAlone();
        await expect(page.locator('nav, header').getByText(reader, {exact: false}).first()).toBeAttached();
    });

    test('S10: no "Export": the XML\'s full text comes from a galley\'s file', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s10', testInfo);
        const article = (key, file) => seedArticle(ojsApi, `${tag}${key}`, file ? {galleys: [{label: 'Galley', file}]} : {});
        const [none, pdf, markdown, xml, text] = await Promise.all([
            article('n'),
            article('p', 'article.pdf'),
            article('m', 'notes.md'),
            article('x', 'article.xml'),
            article('t', 'not-an-image.txt'),
        ]);
        const {frame, jats} = await pageAs(asUser, MANAGER, JOURNAL);
        /** The body part of an article's generated XML, that article's own (its title is in it). */
        const bodyOf = async ({submissionId}, key) => {
            await jats.open(submissionId);
            await expect(jats.xml()).toContainText(`Article ${tag}${key}`);
            await expect(jats.line()).toHaveText(TEXT.generatedLine);
            return bodyPart(await jats.xmlText());
        };

        // No galley: "Upload" and "Download" alone, no "Export"; an empty
        // body part (Fields; Rule 2a).
        expect(await bodyOf(none, 'n')).toBe('');
        await jats.expectButtons(['Upload', 'Download']);
        await expect(frame.primaryColumn().getByRole('button', {name: /Export/})).toHaveCount(0);

        // A PDF galley, and a Markdown one: empty again (Rule 2a).
        expect(await bodyOf(pdf, 'p')).toBe('');
        expect(await bodyOf(markdown, 'm')).toBe('');

        // An XML galley, and the control, a text file (Rule 2a).
        expect(await bodyOf(xml, 'x')).toContain(FIXTURE_BODY);
        expect(await bodyOf(text, 't')).toContain('This is a plain-text file, not an image.');
    });

    test('S11: no "Citation style": references as written, and the publisher\'s place', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s11', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            publisherInstitution: 'Kestrel Press',
            context: {country: 'IS'},
            plugins: {citationstylelanguageplugin: {enabled: true}},
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            citationsRaw: [REF_ALPHA, REF_BETA],
            decisions: PRODUCTION,
        });
        const {page, frame, jats} = await pageAs(asUser, manager, tag);
        /** The XML's publisher: its name and the text of its place, tags aside from `<country>`. */
        const publisher = (xml) => ({
            name: flat(xml.match(/<publisher-name>([\s\S]*?)<\/publisher-name>/)?.[1]),
            place: flat(xml.match(/<publisher-loc>([\s\S]*?)<country>/)?.[1] ?? 'no publisher-loc with a country'),
            country: flat(xml.match(/<publisher-loc>[\s\S]*?<country>([\s\S]*?)<\/country>/)?.[1]),
        });

        // No style to choose, and both references as written (Fields; Rule
        // 2).
        await jats.open(submissionId);
        await jats.expectNoChoice();
        await jats.expectButtons(['Upload', 'Download']);
        await expect(frame.primaryColumn()).not.toContainText('Citation style');
        let xml = await jats.xmlText();
        expect(references(xml)).toEqual([REF_ALPHA, REF_BETA]);

        // "Publisher Location" empty: the name and the country, no place
        // (Settings bullet 3).
        expect(publisher(xml)).toEqual({name: 'Kestrel Press', place: '', country: 'IS'});

        // "Publisher Location" filled in: the place beside the country
        // (Rule 2; Settings bullet 3).
        const settings = new CitationStyleSettings(page, tag);
        await settings.openPlugins();
        await settings.openSettings();
        await expect(settings.publisherLocationBox()).toHaveValue('');
        await settings.publisherLocationBox().fill('Reykjavík');
        expect((await settings.save()).ok()).toBe(true);
        await jats.open(submissionId);
        xml = await jats.xmlText();
        expect(publisher(xml)).toEqual({name: 'Kestrel Press', place: 'Reykjavík', country: 'IS'});

        // Control: both references as written (Rule 2).
        expect(references(xml)).toEqual([REF_ALPHA, REF_BETA]);
    });

    test('S12: one XML for an article in two languages', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s12', testInfo);
        const locales = ['en', 'fr_CA'];
        const {manager, author} = await seedJournal(ojsApi, tag, {
            context: {
                name: {en: 'Journal of Tides', fr_CA: 'Revue des marées'},
                supportedLocales: locales,
                supportedFormLocales: locales,
                supportedSubmissionLocales: locales,
            },
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: {en: 'Tides of the north', fr_CA: 'Marées du nord'},
            subtitle: {en: 'A field study', fr_CA: 'Une étude de terrain'},
            decisions: PRODUCTION,
        });
        const {jats} = await pageAs(asUser, manager, tag);

        // No language to choose: one XML, "Upload" and "Download" (Fields).
        await jats.open(submissionId);
        await jats.expectButtons(['Upload', 'Download']);
        await jats.expectNoChoice();
        const xml = flat(await jats.xmlText());
        expect(xml.match(/<article /g)).toHaveLength(1);

        // Both languages in the XML (Rules 2, 2f).
        const titles = xml.match(/<title-group>([\s\S]*?)<\/title-group>/)?.[1] ?? '';
        expect(titles).toMatch(/<article-title xml:lang="en">Tides of the north<\/article-title>/);
        expect(titles).toMatch(/<subtitle xml:lang="en">A field study<\/subtitle>/);
        expect(titles).toMatch(
            /<trans-title-group xml:lang="fr-CA">\s*<trans-title>Marées du nord<\/trans-title>\s*<trans-subtitle>Une étude de terrain<\/trans-subtitle>\s*<\/trans-title-group>/
        );

        // Control: the journal's name in both (Rule 2).
        expect(xml).toContain('<journal-title xml:lang="en">Journal of Tides</journal-title>');
        expect(xml).toMatch(/<trans-title-group xml:lang="fr-CA">\s*<trans-title>Revue des marées<\/trans-title>/);
    });

    test('S13: a file dropped on the page, and a second file refused', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s13', testInfo);
        const second = writeSecondFile(testInfo);
        const [first, twoWindows, together] = await Promise.all([
            seedArticle(ojsApi, tag, {participants: [{username: LAYOUT_EDITOR, role: 'layoutEditor'}]}),
            seedArticle(ojsApi, `${tag}w`),
            seedArticle(ojsApi, `${tag}t`),
        ]);

        // The Layout Editor's drop: refused with nothing said, the loading
        // sign staying; the page opened again shows the generated XML
        // (Rules 3a, 3b).
        const le = await pageAs(asUser, LAYOUT_EDITOR, JOURNAL);
        await le.jats.open(first.submissionId);
        await markNotices(le.page);
        expect((await le.jats.dropOnPage(ARTICLE_XML)).ok()).toBe(false);
        await le.jats.expectStillLoading();
        await expectNoFreshNotice(le.page);
        await le.jats.leaveAndReopen();
        await expect(le.jats.line()).toHaveText(TEXT.generatedLine);
        await expect(le.jats.xml()).toContainText(`Article ${tag}`);

        // The drop area: over the whole workflow below its header, the page
        // at its top (Rule 3a, A33).
        const {page, frame, jats} = await pageAs(asUser, MANAGER, JOURNAL);
        await jats.open(first.submissionId);
        await jats.expectButtons(['Upload', 'Download']);
        const uploads = [];
        page.on('request', (r) => {
            if (r.method() === 'POST' && /\/jats$/.test(new URL(r.url()).pathname)) uploads.push(r.url());
        });
        const drag = await jats.dragOver(ARTICLE_XML);
        await jats.expectDropAreaBelowHeader();

        // Dropped on the header: the area goes and nothing is uploaded; the
        // next drop is the control (Rule 3a).
        await drag.drop(await jats.headerPoint());
        await expect(jats.dropArea()).not.toHaveClass(/-isDragging/);
        await pastCloseWindow(page);
        expect(uploads).toEqual([]);
        await expect(jats.line()).toHaveText(TEXT.generatedLine);
        await jats.expectButtons(['Upload', 'Download']);

        // Dropped on the page: the file's XML, its line, "Delete" in the
        // place of "Upload" (Rules 3, 3a).
        expect((await jats.dropOnPage(ARTICLE_XML)).ok()).toBe(true);
        expect(uploads).toHaveLength(1);
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await jats.expectButtons(['Delete', 'Download']);
        const noted = flat(await jats.line().innerText());
        expect(modificationLine(noted).username).toBe(MANAGER);

        // A second file over the first: refused with nothing said, and the
        // first file kept (Rules 3a, 3b, 4). The loading sign is read on the
        // page opened again: in the visit that took the first file none
        // comes (Rule 3b).
        const expectFirstKept = async () => {
            await jats.leaveAndReopen();
            await expect(jats.xml()).toContainText(FIXTURE_TITLE);
            await expect(jats.line()).toHaveText(noted);
        };
        await markNotices(page);
        expect((await jats.dropOnPage(second)).ok()).toBe(false);
        await expectNoFreshNotice(page);
        await expectFirstKept();
        expect((await jats.dropOnPage(second)).ok()).toBe(false);
        await jats.expectStillLoading();
        await expectNoFreshNotice(page);
        await expectFirstKept();

        // "Upload" on a page opened earlier: refused in the second window,
        // the first window's file kept (Rules 3b, 4).
        const other = await pageAs(asUser, MANAGER, JOURNAL);
        await jats.open(twoWindows.submissionId);
        await other.jats.open(twoWindows.submissionId);
        await jats.expectButtons(['Upload', 'Download']);
        await other.jats.expectButtons(['Upload', 'Download']);
        await jats.upload(ARTICLE_XML);
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await markNotices(other.page);
        expect((await other.jats.chooseFile(second)).ok()).toBe(false);
        await other.jats.expectStillLoading();
        await expectNoFreshNotice(other.page);
        await other.jats.leaveAndReopen();
        await expect(other.jats.xml()).toContainText(FIXTURE_TITLE);
        await expect(other.jats.xml()).not.toContainText(SECOND_TITLE);

        // Two files dropped together, the server taking the first handed over
        // first: it is stored and shown with its line, nothing said of the
        // other; the same on the page opened again (Rule 4b). The other order
        // is the next test's.
        await jats.open(together.submissionId);
        await markNotices(page);
        const [taken, refused] = await jats.dropTogether([ARTICLE_XML, second], ARTICLE_XML);
        expect(taken.ok()).toBe(true);
        expect(refused.ok()).toBe(false);
        await pastCloseWindow(page); // the page's own handling of the refusal
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await jats.expectButtons(['Delete', 'Download']);
        const kept = flat(await jats.line().innerText());
        expect(modificationLine(kept).username).toBe(MANAGER);
        await expectNoFreshNotice(page);
        await jats.leaveAndReopen();
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await expect(jats.line()).toHaveText(kept);

        // Control: the file refused twice is taken where no other is stored
        // (Rules 3a, 4, 5).
        await jats.openDelete();
        await jats.confirmDelete();
        await jats.leaveAndReopen();
        await expect(jats.line()).toHaveText(TEXT.generatedLine);
        expect((await jats.dropOnPage(second)).ok()).toBe(true);
        await expect(jats.xml()).toContainText(SECOND_TITLE);
        await expect(frame.errorDialog()).toHaveCount(0);
    });

    // The app's fault (flake diagnosis 2027-01-01, u48s13; the finding is for
    // Rule 4b): the second file is stored, and the page keeps its loading
    // sign. Enabled when the page shows the file that was stored.
    test.fixme('S13: of two files dropped together, the one the server takes first is shown, whichever it is (Rule 4b: the loading sign stays when it is the second; ci-triage "OJS U48 S13 two files dropped at once")', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s13t', testInfo);
        const second = writeSecondFile(testInfo);
        const {submissionId} = await seedArticle(ojsApi, tag);
        const {jats} = await pageAs(asUser, MANAGER, JOURNAL);
        await jats.open(submissionId);
        const [taken, refused] = await jats.dropTogether([ARTICLE_XML, second], second);
        expect(taken.ok()).toBe(true);
        expect(refused.ok()).toBe(false);
        await expect(jats.xml()).toContainText(SECOND_TITLE);
        await jats.expectButtons(['Delete', 'Download']);
    });

    // The app's fault, stated in Rule 4a: the page shows the first file
    // again, and "Download" saves a refusal. Enabled when it shows and saves
    // the second.
    test.fixme('S13: a second upload in one visit shows and saves the new file (Rule 4a: the first one shows again; ci-triage "Found by the 3.5 build-out of U48")', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s13a', testInfo);
        const second = writeSecondFile(testInfo);
        const {submissionId} = await seedArticle(ojsApi, tag);
        const {jats} = await pageAs(asUser, MANAGER, JOURNAL);
        await jats.open(submissionId);
        await jats.upload(ARTICLE_XML);
        await expect(jats.xml()).toContainText(FIXTURE_TITLE);
        await jats.openDelete();
        await jats.confirmDelete();
        await jats.upload(second);
        await expect(jats.xml()).toContainText(SECOND_TITLE);
        const saved = await jats.download();
        expect(saved.name).toBe('second.xml');
        expect(saved.text).toContain(SECOND_TITLE);
    });

    // The app's fault, stated in Rule 3b: the request fails on the server
    // and the page says nothing. Enabled when a message names the limit.
    test.fixme('S13: a file over the server\'s upload limit is refused with a message (Rule 3b: the page keeps its loading sign; ci-triage "Found by the 3.5 build-out of U48")', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s13b', testInfo);
        const big = testInfo.outputPath('big.xml');
        fs.mkdirSync(path.dirname(big), {recursive: true});
        // The test server takes 2 MB (its PHP's upload_max_filesize).
        fs.writeFileSync(big, fs.readFileSync(ARTICLE_XML, 'utf8').replace('</body>', `<!--${'x'.repeat(2.5 * 1024 * 1024)}--></body>`));
        const {submissionId} = await seedArticle(ojsApi, tag);
        const {page, jats} = await pageAs(asUser, MANAGER, JOURNAL);
        await jats.open(submissionId);
        expect((await jats.chooseFile(big)).ok()).toBe(false);
        await expect(page.getByText(/Files larger than .+ can not be uploaded\./)).toBeVisible();
    });

    test('S14: a published version is locked', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s14', testInfo);
        const editor = `${tag}ed`;
        const {manager, author} = await seedJournal(ojsApi, tag, {
            issues: [{...PUBLISHED_ISSUE, published: true}, UNPUBLISHED_ISSUE],
            extra: [user(editor, 'Edda', 'Editor', ['editor', 'author'])],
        });
        const own = {context: tag, submitter: editor, decisions: PRODUCTION, participants: [{username: editor, role: 'editor'}]};
        const [published, scheduled, unpublished] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                decisions: PRODUCTION,
                published: true,
                issue: PUBLISHED_ISSUE,
                datePublished: '2025-03-15',
            }),
            ojsApi.createSubmission({...own, tag: `${tag}s`, published: true, issue: UNPUBLISHED_ISSUE}),
            ojsApi.createSubmission({...own, tag: `${tag}u`}),
        ]);
        const {frame, jats} = await pageAs(asUser, manager, tag);

        // The published version: "Download" alone (Rule 8), and its
        // publication date (Rule 2c).
        await jats.open(published.submissionId);
        await frame.expectPublicationStatus('Published');
        await jats.expectButtons(['Download']);
        const dates = [...flat(await jats.xmlText()).matchAll(/<pub-date[^>]*>([\s\S]*?)<\/pub-date>/g)].map((m) => m[1].replace(/\s/g, ''));
        expect(dates).toEqual(['<day>15</day><month>03</month><year>2025</year>']);

        // "Unpublish": "Upload" is back (Rule 8).
        await frame.unpublish();
        await frame.expectPublicationStatus('Unscheduled');
        await jats.openFromMenu();
        await jats.expectButtons(['Upload', 'Download']);

        // A scheduled version is not locked for the manager (Rule 8).
        await jats.open(scheduled.submissionId);
        await frame.expectPublicationStatus('Scheduled');
        await jats.expectButtons(['Upload', 'Download']);

        // The Editor who is also the Author: "Download" alone there (Actors
        // preamble; Rule 8).
        const ed = await pageAs(asUser, editor, tag);
        await ed.jats.open(scheduled.submissionId);
        await ed.jats.expectButtons(['Download']);

        // Control: their article neither scheduled nor published (Actors row
        // 2).
        await ed.jats.open(unpublished.submissionId);
        await ed.jats.expectButtons(['Upload', 'Download']);
    });

    // The app's fault, stated in Rule 2c: the XML gives 1 January 1970.
    // Enabled when it gives the issue's date.
    test.fixme('S14: a new version in a published issue gives the issue\'s date (Rule 2c: it gives 1 January 1970; ci-triage "Found by the 3.5 build-out of U48")', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s14d', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            issues: [{...PUBLISHED_ISSUE, published: true, datePublished: '2025-03-04'}],
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            decisions: PRODUCTION,
            published: true,
            issue: PUBLISHED_ISSUE,
            datePublished: '2025-03-15',
        });
        const {frame, jats} = await pageAs(asUser, manager, tag);
        await frame.gotoEditorial(submissionId);
        await frame.createNewVersion();
        await frame.expectVersion(2);
        await jats.openFromMenu();
        const dates = [...flat(await jats.xmlText()).matchAll(/<pub-date[^>]*>([\s\S]*?)<\/pub-date>/g)].map((m) => m[1].replace(/\s/g, ''));
        expect(dates).toEqual(['<day>04</day><month>03</month><year>2025</year>']);
    });

    // The app's fault, stated in Rule 8: the file is stored as the version's
    // JATS file. Enabled when the drop is refused.
    test.fixme('S14: a file dropped on a published version is refused (Rule 8: it is stored; ci-triage "Found by the 3.5 build-out of U48")', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s14p', testInfo);
        const {submissionId} = await seedArticle(ojsApi, tag, {published: true});
        const {jats} = await pageAs(asUser, MANAGER, JOURNAL);
        await jats.open(submissionId);
        await jats.expectButtons(['Download']);
        await jats.dropOnPage(ARTICLE_XML);
        await jats.leaveAndReopen();
        await expect(jats.line()).toHaveText(TEXT.generatedLine);
        await expect(jats.xml()).not.toContainText(FIXTURE_TITLE);
    });
});
