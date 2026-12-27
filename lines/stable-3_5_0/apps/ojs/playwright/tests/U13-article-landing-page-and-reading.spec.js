// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U13-article-landing-page-and-reading.spec.js
 *
 * Article landing page & reading — the OJS suite of stable-3_5_0, one test
 * per canonical scenario the spec runs on a journal: S1–S8, S11 and S12
 * (common), S9 and S14 ({OJS}); S13 {OJS} is in
 * serial/U13-article-landing-page-and-reading.spec.js, since its "Similar
 * Articles" needs the queue drained; S10 is the preprint server's.
 * Spec: lines/stable-3_5_0/docs/specs/U13-article-landing-page-and-reading.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A3, A5, A6, A7, A8, A9, A10, A12,
 * A13, A14, A17, A19, A20, A21, OJS3, OJS6, OJS7, OJS8, OJS9, OJS14, OJS15,
 * OJS16, OJS17, OJS18, OJS19, OJS20, OJS21, OJS22, OJS23, OJS24, OJS25,
 * OJS26; A4 and the OPS entries are the preprint server's.
 *
 * Seeding: scenario endpoints only (footnote s). publicknowledge and the
 * seeded roster are read-only: S1, S4 and S7's control publish their own
 * articles there; every other test has a scratch journal with throwaway
 * accounts (the username twice as password). What no key makes on this
 * version is made on screen as the journal's own manager: a second or third
 * version (S3, S11) and contributors beside the submitter (S12).
 *
 * The visitor is the fixture `page`, whose context is signed out; every
 * signed-in actor is opened through `asUser`. Every absence is read on a
 * page that has settled and paired with a positive control (M4, M6); S6's
 * mailbox silence is bounded by the email a new version sends a spare
 * author (A8). A printed "today" is compared with the day the thing it dates
 * was made (`daysOf`), so a run over midnight holds. Waits are web-first or
 * bounded by the screen's own answer (A5). Everything here runs in the
 * parallel `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {RolesTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    LANDING_TEXT: TEXT,
    ArticleLandingPage,
    ArticleSummaries,
    CitationStyleSettings,
    GalleyReaderPage,
    PublicationFactsSettings,
    CITATION_STYLES,
    addressPattern,
    escapeRe,
    expectLoginPage,
    expectNotFoundPage,
    flat,
    longDate,
    todayCandidates,
} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {StatsPage, utcDay, dayLabel} = require('../../../../shared/playwright/pages/UsageStatsPages.js');

const JOURNAL = 'publicknowledge';
const MANAGER = 'manager.maya';
const AUTHOR = 'author.alex';
const READER = 'reader.rosa';
const COPYEDITOR = 'copyeditor.carla';
/** S4's Section Editor of "Reviews" alone, so assigned to none of its "Articles" submissions. */
const SECTION_EDITOR = 'sectioneditor.ravi';

const REMOTE_URL = 'https://example.org/paper';
const COVER = {file: 'profile-image-400.png'};
const DOI_PREFIX = '10.1234';
const REFERENCES = [
    'Smith, J. (2020). Ridge data. https://example.org/ridge.',
    'Jones, K. (2021). Coastal survey.',
    'Lee, P. (2019). Kelp maps. ftp://files.example.org/kelp.csv',
    'Ortiz, M. (2018). Shore notes. www.example.org/page and doi:10.1234/abc',
];

const CSL_ON = {citationstylelanguageplugin: {enabled: true}};
const ALL_FORMATS = Object.keys(CITATION_STYLES);
const RIS = 'Endnote/Zotero/Mendeley (RIS)';
const ALL_DOWNLOADS = [RIS, 'BibTeX'];

/** The seeded journal's published issue, and a scratch journal's. */
const ISSUE_2014 = {volume: 1, number: 2, year: 2014};
const ISSUE_2026 = {volume: 1, number: 1, year: 2026};
const LABEL_2026 = 'Vol. 1 No. 1 (2026)';
/** Carried to Production, unpublished. */
const TO_PRODUCTION = ['sendExternalReview', 'accept', 'sendToProduction'];
const NEW_VERSION_SUBJECT = 'A new version was created for';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u13${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * Seed a scratch journal with a throwaway Journal Manager and an Author
 * (`authorName`, "Ada Author" by default), and `extra` accounts; returns the
 * usernames and the context's answer.
 */
async function seedJournal(ojsApi, tag, {authorName = ['Ada', 'Author'], extra = [], ...keys} = {}) {
    const users = [
        user(`${tag}mg`, 'Mona', 'Manager', ['manager']),
        user(`${tag}au`, authorName[0], authorName[1], ['author']),
        ...extra,
    ];
    const context = await ojsApi.createContext({tag, users, ...keys});
    return {manager: `${tag}mg`, author: `${tag}au`, context};
}

/** Run `action`; returns its result and the days it may have been stamped with. */
async function daysOf(action) {
    const before = todayCandidates();
    const result = await action();
    return {result, days: [...new Set([...before, ...todayCandidates()])]};
}

/** A signed-in page of a user. */
async function pageOf(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Open an article's workflow on "Title & Abstract" of its newest version, or of version `number`. */
async function openVersion(screen, submissionId, number = null) {
    await screen.gotoEditorial(submissionId);
    await screen.selectPage('Title & Abstract');
    if (number !== null) {
        await screen.chooseVersion(number);
    }
}

/** Publish the version shown, which carries a published issue already. */
async function publishShown(screen) {
    await screen.pressPublishDirect('Publish');
    await screen.confirmPublishing('Publish');
    await screen.expectPublicationStatus('Published');
}

/** Press "Preview" in the workflow's header and wait for the article's own address (its number or URL Path). */
async function pressHeaderPreview(frame, landing, id) {
    await expect(frame.headerButton('Preview')).toBeVisible({timeout: 30_000});
    await frame.headerButton('Preview').click();
    await landing.page.waitForURL(addressPattern(`/article/view/${id}`), {timeout: 30_000});
    await landing.expectLoaded();
}

/** Press "Preview" on a version made beside a published one: its version address, which is returned. */
async function pressVersionPreview(screen, landing) {
    await screen.publishingControl('Preview').click();
    await landing.page.waitForURL(/\/article\/view\/[^/]+\/version\/\d+$/, {timeout: 30_000});
    await landing.expectLoaded();
    return landing.page.url();
}

/** A citation without its access date, the server's today: a run that crosses midnight reads two days. */
const undated = (citation) => citation.replace(/Accessed: \S+ \d{1,2}, \d{4}/, 'Accessed:');

/** The citation shown, on one line. */
const citationText = async (landing) => flat(await landing.citation().innerText());

test.describe('article landing page and reading', () => {
    test('S1: a published article\'s page', {tag: '@smoke'}, async ({page, ojsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s1', testInfo);
        const {result: [tidal, harbour], days} = await daysOf(() =>
            Promise.all([
                ojsApi.createSubmission({
                    tag,
                    context: JOURNAL,
                    submitter: AUTHOR,
                    title: 'Tidal Patterns in Coastal Waters',
                    subtitle: 'A field study',
                    keywords: ['tide', 'current'],
                    coverImage: COVER,
                    categories: ['eng'],
                    citationsRaw: REFERENCES,
                    section: 'ART',
                    galleys: [{label: 'PDF', file: 'article.pdf'}],
                    published: true,
                    issue: ISSUE_2014,
                }),
                ojsApi.createSubmission({
                    tag: `${tag}h`,
                    context: JOURNAL,
                    submitter: AUTHOR,
                    title: 'Harbour Notes',
                    section: 'ART',
                    published: true,
                    issue: ISSUE_2014,
                }),
            ])
        );
        const landing = new ArticleLandingPage(page, JOURNAL, {locale: 'en'});
        const tidalTitle = 'Tidal Patterns in Coastal Waters';

        // The main column: the address, the breadcrumb and its links, the
        // title and subtitle, then the keywords in the order typed, as plain
        // text, and "Abstract" (Fields; Rules 6, 9).
        await landing.goto(tidal.submissionId);
        await expect(page).toHaveURL(landing.urlPattern(tidal.submissionId));
        await expect(landing.breadcrumb()).toHaveText('Home / Archives / Vol. 1 No. 2 (2014) / Articles');
        await expect(landing.breadcrumbLinks()).toHaveText(['Home', 'Archives', 'Vol. 1 No. 2 (2014)']);
        await expect(landing.title()).toHaveText(tidalTitle);
        await expect(landing.subtitle()).toHaveText('A field study');
        await expect(landing.contributors()).toHaveCount(1);
        await expect(landing.contributors()).toContainText('Alex Author');
        await expect(landing.keywords()).toHaveText('Keywords: tide, current');
        await expect(landing.keywords().getByRole('link')).toHaveCount(0);
        await expect(landing.mainSection('Abstract')).toContainText(`Seeded abstract for ${tag}.`);
        expect(await landing.mainOutline()).toEqual(['authors', 'Keywords:', 'Abstract', 'References']);

        // "References": four paragraphs in order; the two full addresses are
        // links opening in the same tab, the final "." outside the first;
        // "www.…" and "doi:…" stay plain text (Rule 18).
        const references = landing.references();
        await expect(references.heading).toBeVisible();
        await expect(references.paragraphs).toHaveText(REFERENCES);
        const ridge = references.paragraphs.nth(0).getByRole('link');
        await expect(ridge).toHaveText('https://example.org/ridge');
        await expect(ridge).toHaveAttribute('href', 'https://example.org/ridge');
        await expect(ridge).not.toHaveAttribute('target', /./);
        await expect(references.paragraphs.nth(1).getByRole('link')).toHaveCount(0);
        const kelp = references.paragraphs.nth(2).getByRole('link');
        await expect(kelp).toHaveText('ftp://files.example.org/kelp.csv');
        await expect(kelp).toHaveAttribute('href', 'ftp://files.example.org/kelp.csv');
        await expect(references.paragraphs.nth(3).getByRole('link')).toHaveCount(0);

        // The side column top to bottom: no "Versions" with one version; the
        // issue a link, the section plain text, the category a link (Fields,
        // the side column; Rule 8).
        expect(await landing.sideOutline()).toEqual(['cover image', 'PDF', 'Published', 'Issue', 'Section', 'Categories']);
        await expect(landing.coverImage().locator('img')).toBeVisible();
        expect(days).toContain(flat(await landing.publishedValue().innerText()));
        await expect(landing.versionsPart()).toHaveCount(0);
        await expect(landing.sideValue('Issue').getByRole('link')).toHaveText('Vol. 1 No. 2 (2014)');
        await expect(landing.sideValue('Section')).toHaveText('Articles');
        await expect(landing.sideValue('Section').getByRole('link')).toHaveCount(0);
        await expect(landing.sideValue('Categories').getByRole('link')).toHaveText(['Engineering']);

        // The links in the side column: the issue's page, then the
        // category's page (Fields, the side column).
        await landing.sideValue('Issue').getByRole('link').click();
        await expect(page).toHaveURL(/\/issue\/view\/\d+$/);
        await expect(page.getByRole('heading', {level: 1})).toContainText('Vol. 1 No. 2 (2014)');
        await landing.goto(tidal.submissionId);
        await landing.sideValue('Categories').getByRole('link', {name: 'Engineering', exact: true}).click();
        await expect(page).toHaveURL(/\/catalog\/category\/[\w./-]+$/);
        await expect(page.getByRole('heading', {level: 1})).toHaveText('Engineering');

        // The old supplementary-file address: with the "PDF" link's number
        // after the article's, and with nothing after it, "404 Not Found"
        // (Rules 10b, 13d).
        await landing.goto(tidal.submissionId);
        const article = landing.url(tidal.submissionId);
        const pdfHref = await landing.galleyLink('PDF').getAttribute('href');
        const pdfNumber = (pdfHref || '').match(addressPattern(article, '/(\\d+)'));
        expect(pdfNumber, `the PDF link ${pdfHref} is ${article}/{number}`).not.toBeNull();
        await expectNotFoundPage(page, landing.suppFileUrl(tidal.submissionId, pdfNumber[1]));
        await expectNotFoundPage(page, landing.suppFileUrl(tidal.submissionId));

        // An article with little in it: the breadcrumb, the title, the
        // contributor and no other heading than these (Rule 6).
        await landing.goto(harbour.submissionId);
        await expect(landing.breadcrumb()).toHaveText('Home / Archives / Vol. 1 No. 2 (2014) / Articles');
        await expect(landing.contributors()).toHaveCount(1);
        expect(await landing.visibleHeadings()).toEqual(['Harbour Notes', 'Abstract', 'Published', 'Issue', 'Section']);

        // Control: none of what "Harbour Notes" lacks is on its page, all of
        // it on the other article's; neither page has a list of
        // recommendations (Rule 6; Settings bullets 8, 9).
        const parts = [
            landing.keywords(),
            landing.references().heading,
            landing.sideItem('Categories'),
            landing.coverImage(),
        ];
        for (const part of parts) {
            await expect(part).toHaveCount(0);
        }
        await expect(landing.sameAuthorList()).toHaveCount(0);
        await expect(landing.similarList()).toHaveCount(0);
        await landing.goto(tidal.submissionId);
        await expect(landing.title()).toHaveText(tidalTitle);
        for (const part of parts) {
            await expect(part).toHaveCount(1);
        }
        await expect(landing.sameAuthorList()).toHaveCount(0);
        await expect(landing.similarList()).toHaveCount(0);
    });

    test('S2: opening each galley', async ({page, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const {author} = await seedJournal(ojsApi, tag, {
            context: {name: 'Tidal Letters'},
            doiPrefix: DOI_PREFIX,
            plugins: CSL_ON,
            components: {'Field Notes': {metadata: 'document'}},
        });
        const [tidal, harbour] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: 'Tidal Patterns',
                subtitle: 'A field study',
                galleys: [
                    {label: 'PDF', file: 'article.pdf', urlPath: 'pdf'},
                    {label: 'HTML', file: 'article.html', genre: 'Field Notes'},
                    {label: 'XML', file: 'article.xml'},
                    {label: 'Remote', urlRemote: REMOTE_URL},
                    {label: 'Data', file: 'notes.md', genre: 'Data Set'},
                ],
                published: true,
            }),
            ojsApi.createSubmission({
                tag: `${tag}h`,
                context: tag,
                submitter: author,
                title: 'Harbour Currents',
                urlPath: 'harbour-currents',
                galleys: [{label: 'PDF', file: 'article.pdf'}],
                published: true,
            }),
        ]);
        const landing = new ArticleLandingPage(page, tag);
        const reader = new GalleyReaderPage(page);
        const article = landing.url(tidal.submissionId);

        // The two lists, each in its order, "Data" alone in the one below;
        // no visible heading, a screen reader's over each; the "PDF" link
        // ends in its URL Path, "HTML" in a number (Rules 10, 10b).
        await landing.goto(tidal.submissionId);
        await expect(landing.galleyLinks()).toHaveText(['PDF', 'HTML', 'XML', 'Remote']);
        await expect(landing.additionalFileLinks()).toHaveText(['Data']);
        expect((await landing.sideOutline()).slice(0, 6)).toEqual(['PDF', 'HTML', 'XML', 'Remote', 'Data', 'Published']);
        await expect(landing.galleyListHeading()).toHaveText(TEXT.downloadsHeading);
        await expect(landing.additionalFilesHeading()).toHaveText(TEXT.additionalFilesHeading);
        await expect(landing.galleyLink('PDF')).toHaveAttribute('href', addressPattern(article, '/pdf'));
        await expect(landing.galleyLink('HTML')).toHaveAttribute('href', addressPattern(article, '/\\d+'));

        // The "DOI:" line: the DOI as its full address, a link to it
        // (Fields, the landing page).
        const doiPattern = new RegExp(`^\\s*https://doi\\.org/${escapeRe(DOI_PREFIX)}/\\S+\\s*$`);
        await expect(landing.doiLine()).toHaveCount(1);
        await expect(landing.doiLine().locator('h2.label')).toHaveText('DOI:');
        await expect(landing.doiLink()).toHaveText(doiPattern);
        const doi = flat(await landing.doiLink().innerText());
        await expect(landing.doiLink()).toHaveAttribute('href', doi);

        // The citation of an article with a DOI: "APA" carries the DOI and
        // not the article's address, "Vancouver" the address (Rule 15).
        const apa = await citationText(landing);
        expect(apa).toContain('Tidal Patterns: A field study');
        expect(apa).toContain(doi);
        expect(apa).not.toContain(article);
        await landing.openFormats();
        expect(await landing.chooseFormat('Vancouver')).toContain(article);

        // The PDF reader: the bar, "Download" read "Download PDF", the
        // viewer's controls and document, the tab without the subtitle;
        // "Download"; the title and the arrow open the article's page
        // (Fields, the PDF reader page; Rules 11, 12).
        await landing.openGalley('PDF');
        await expect(page).toHaveURL(addressPattern(article, '/pdf'));
        await reader.expectLoaded();
        await expect(reader.returnLink()).toBeVisible();
        await expect(reader.titleLink()).toHaveText('Tidal Patterns');
        await expect(reader.downloadLink()).toContainText(TEXT.download);
        await expect(reader.downloadLinkName()).toHaveText(TEXT.downloadPdf);
        for (const control of ['pageNumber', 'zoomInButton', 'scaleSelect', 'viewFindButton', 'printButton']) {
            await expect(reader.pdfControl(control)).toBeVisible({timeout: 30_000});
        }
        await expect.poll(() => reader.pdfPageCount(), {timeout: 30_000}).toBeGreaterThan(0);
        await expect(page).toHaveTitle(TEXT.pdfTitle('Tidal Patterns'));
        expect(await reader.download()).toBe('article.pdf');
        await reader.titleLink().click();
        await expect(page).toHaveURL(addressPattern(article));
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await page.goBack();
        await reader.expectLoaded();
        await reader.returnLink().click();
        await expect(page).toHaveURL(addressPattern(article));
        await expect(landing.title()).toHaveText('Tidal Patterns');

        // The HTML reader: the arrow read "Return to Article Details", the
        // title, no "Download", the full text without its picture, the tab
        // with the subtitle and the journal; the arrow opens the page
        // (Fields, the HTML reader page; Rule 11).
        await landing.openGalley('HTML');
        await reader.expectLoaded();
        await expect(reader.returnLinkName()).toHaveText(TEXT.returnToArticle);
        await expect(reader.titleLink()).toHaveText('Tidal Patterns');
        await expect(reader.downloadLink()).toHaveCount(0);
        await expect(reader.htmlFrame().locator('body')).toContainText('A small HTML file', {timeout: 30_000});
        const picture = reader.htmlFrame().locator('img');
        await expect(picture).toHaveCount(1);
        await expect
            .poll(() => picture.evaluate((img) => {
                const {complete, naturalWidth} = /** @type {HTMLImageElement} */ (img);
                return {complete, naturalWidth};
            }))
            .toEqual({complete: true, naturalWidth: 0});
        await expect(page).toHaveTitle('View of Tidal Patterns: A field study | Tidal Letters');
        await reader.returnLink().click();
        await expect(page).toHaveURL(addressPattern(article));
        await expect(landing.title()).toHaveText('Tidal Patterns');

        // The XML galley: the Lens reader fills the window, the text at the
        // left of "Contents" and "Info"; none of the journal's own furniture
        // is there; Back returns to the article's page (Rule 11).
        await landing.openGalley('XML');
        await expect(page).toHaveURL(addressPattern(article, '/\\d+'));
        const paragraph = reader.lens().getByText('The body text of the JATS fixture, one paragraph.').first();
        await expect(paragraph).toBeVisible({timeout: 30_000});
        const textBox = await paragraph.boundingBox();
        for (const tab of ['Contents', 'Info']) {
            await expect(reader.lensPanelTab(tab)).toBeVisible();
            const tabBox = await reader.lensPanelTab(tab).boundingBox();
            expect(tabBox.x, `"${tab}" stands to the right of the text`).toBeGreaterThan(textBox.x + textBox.width - 1);
        }
        await expect(reader.siteHeader()).toHaveCount(0);
        await expect(reader.bar()).toHaveCount(0);
        await expect(reader.returnLink()).toHaveCount(0);
        await expect(reader.downloadLink()).toHaveCount(0);
        await expect(page.locator(`a[href$="${article}"]`)).toHaveCount(0);
        await expect(page).toHaveTitle('Tidal Patterns | Tidal Letters');
        await page.goBack();
        await expect(page).toHaveURL(addressPattern(article));
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await expect(reader.siteHeader()).toHaveCount(1);

        // A file with no reader downloads, the browser staying (Rule 11).
        const data = await landing.downloadGalley('Data');
        expect(data.name).toBe('notes.md');
        expect(data.stayed).toBe(true);
        await expect(page).toHaveURL(addressPattern(article));

        // The remote galley takes the browser to its address (Rule 11).
        await page.context().route('https://example.org/**', (route) =>
            route.fulfill({status: 200, contentType: 'text/html', body: '<html><body>remote copy</body></html>'})
        );
        await landing.openGalley('Remote');
        await expect(page).toHaveURL(REMOTE_URL);

        // No such galley (Rule 13b).
        await expectNotFoundPage(page, `${article}/nosuchgalley`);

        // An article's URL Path: the number address forwards; in capitals
        // the path answers "404 Not Found"; a galley's number after the
        // number address forwards to the "PDF" link's address, the PDF
        // reader (Rules 1, 1a).
        const harbourPath = landing.url('harbour-currents');
        await page.goto(landing.url(harbour.submissionId));
        await expect(page).toHaveURL(addressPattern(harbourPath));
        await expect(landing.title()).toHaveText('Harbour Currents');
        const pdfHref = await landing.galleyLink('PDF').getAttribute('href');
        const galleyNumber = (pdfHref || '').match(addressPattern(harbourPath, '/(\\d+)'));
        expect(galleyNumber, `the PDF link ${pdfHref} is ${harbourPath}/{number}`).not.toBeNull();
        await expectNotFoundPage(page, landing.url('HARBOUR-CURRENTS'));
        await page.goto(landing.url(harbour.submissionId, {galley: galleyNumber[1]}));
        await expect(page).toHaveURL(addressPattern(harbourPath, `/${galleyNumber[1]}`));
        await reader.expectLoaded();
        await expect(reader.titleLink()).toHaveText('Harbour Currents');
        await expect.poll(() => reader.pdfPageCount(), {timeout: 30_000}).toBeGreaterThan(0);

        // Control: "Tidal Patterns", with no URL Path, stays at its number
        // address (Rule 1).
        await landing.goto(tidal.submissionId);
        await expect(page).toHaveURL(addressPattern(article));
    });

    test('S3: an older version beside the current one', async ({page, asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            plugins: CSL_ON,
            issues: [{...ISSUE_2026, published: true}],
        });
        const {result: {submissionId, galleys}, days: firstDays} = await daysOf(() =>
            ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: 'Tidal Patterns',
                galleys: [
                    {label: 'PDF', file: 'article.pdf'},
                    {label: 'Print', file: 'article.pdf', urlPath: 'print'},
                    {label: 'HTML', file: 'article.html'},
                ],
                published: true,
                issue: ISSUE_2026,
            })
        );
        // {print number}: the first version's "Print", as the seed answers it.
        const printNumber = galleys.find((g) => g.label === 'Print').id;

        // The second version, made and published on screen (footnote s).
        const screen = new PublishScreen(await pageOf(asUser, manager), tag);
        await openVersion(screen, submissionId);
        await screen.createNewVersion();
        await openVersion(screen, submissionId);
        await screen.expectVersion(2);
        await screen.saveTitle('Tidal Patterns Revised');
        const {days: secondDays} = await daysOf(() => publishShown(screen));

        const landing = new ArticleLandingPage(page, tag);
        const reader = new GalleyReaderPage(page);
        const article = landing.url(submissionId);

        // The current version's page: its title, the date line, the two
        // "Versions" entries newest first, the current one plain text, and
        // the APA citation (Rules 7, 8, 9, 15).
        await landing.goto(submissionId);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        const dateLine = flat(await landing.publishedValue().innerText());
        const dates = dateLine.match(/^(\S+) — Updated on (\S+)$/);
        expect(dates, `the date line "${dateLine}"`).not.toBeNull();
        const [, first, second] = dates;
        expect(firstDays).toContain(first);
        expect(secondDays).toContain(second);
        const older = `${first} (1)`;
        const newer = `${second} (2)`;
        await expect(landing.versionEntries()).toHaveText([newer, older]);
        await expect(landing.versionEntries().nth(0).getByRole('link')).toHaveCount(0);
        await expect(landing.versionLink(older)).toBeVisible();
        await expect(landing.citationHeading()).toHaveText(TEXT.howToCite);
        await expect(landing.citation()).toContainText('Tidal Patterns Revised');
        const currentPdfHref = await landing.galleyLink('PDF').getAttribute('href');

        // The older version's page: its own address, the notice, its title;
        // its entry plain, the current one a link; the "PDF" link under this
        // address; the citation with the article's own address (Rules 2, 5,
        // 8, 9, 10b, 15).
        await landing.versionLink(older).click();
        await expect(page).toHaveURL(addressPattern(article, '/version/\\d+'));
        const olderUrl = page.url();
        await expect(landing.notices()).toHaveText([TEXT.outdated(first)]);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await expect(landing.versionEntries()).toHaveText([newer, older]);
        await expect(landing.versionLink(newer)).toBeVisible();
        await expect(landing.versionEntries().nth(1).getByRole('link')).toHaveCount(0);
        const olderPdfHref = await landing.galleyLink('PDF').getAttribute('href');
        expect(olderPdfHref).toMatch(new RegExp(`^${escapeRe(olderUrl)}/`));
        const olderCitation = await citationText(landing);
        expect(olderCitation).toContain('Tidal Patterns');
        expect(olderCitation).not.toContain('Tidal Patterns Revised');
        expect(olderCitation).toContain(article);
        expect(olderCitation).not.toContain('/version/');

        // "most recent version" opens the article's address (Rule 5).
        await landing.noticeLink('most recent version').click();
        await expect(page).toHaveURL(addressPattern(article));
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');

        // The older version's PDF reader: its title and, between the bar and
        // the viewer (half a pixel's rounding allowed), the notice; the arrow
        // opens the article's address (Rule 12; Fields, the PDF reader page).
        await page.goBack();
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await landing.openGalley('PDF');
        await reader.expectLoaded();
        await expect(reader.titleLink()).toHaveText('Tidal Patterns');
        await expect(reader.notice()).toHaveText(TEXT.outdated(first));
        const place = await reader.noticePlacement();
        expect(place.noticeTop, `the notice ${JSON.stringify(place)} starts under the bar`).toBeGreaterThanOrEqual(place.barBottom - 0.5);
        expect(place.noticeBottom, `the notice ${JSON.stringify(place)} ends above the viewer`).toBeLessThanOrEqual(place.viewerTop + 0.5);
        await reader.returnLink().click();
        await expect(page).toHaveURL(addressPattern(article));
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');

        // The older version's document: the viewer shows it; the "Download"
        // address carries "/version/" and the older page's number; pressed,
        // it saves "article.pdf" (Rule 12; Fields, the PDF reader page).
        const olderPublication = olderUrl.match(/\/version\/(\d+)$/)[1];
        await page.goto(olderUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await landing.openGalley('PDF');
        await reader.expectLoaded();
        await expect.poll(() => reader.pdfPageCount(), {timeout: 30_000}).toBeGreaterThan(0);
        expect(await reader.downloadLink().getAttribute('href')).toContain(`/version/${olderPublication}/`);
        expect(await reader.download()).toBe('article.pdf');

        // The older version's HTML reader: the notice with the date written
        // out, the bar reading the current title, which opens the article's
        // address (Rule 12; Fields, the HTML reader page).
        await page.goto(olderUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await landing.openGalley('HTML');
        await reader.expectLoaded();
        await expect(reader.notice()).toHaveText(TEXT.outdated(longDate(first)));
        await expect(reader.titleLink()).toHaveText('Tidal Patterns Revised');
        await reader.titleLink().click();
        await expect(page).toHaveURL(addressPattern(article));
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');

        // An older galley without the version part: the older "PDF"'s number
        // opens the article's page, {print number} answers "404 Not Found"
        // (Rule 13a).
        const numberOf = (href) => {
            const match = (href || '').match(/\/(\d+)$/);
            expect(match, `the "PDF" link "${href}" ends in a number`).not.toBeNull();
            return match[1];
        };
        await page.goto(landing.url(submissionId, {galley: numberOf(olderPdfHref)}));
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        await expectNotFoundPage(page, landing.url(submissionId, {galley: printNumber}));

        // A current galley after the older version's address: the article's
        // page (Rule 13a).
        expect(numberOf(currentPdfHref)).not.toBe(numberOf(olderPdfHref));
        await page.goto(`${olderUrl}/${numberOf(currentPdfHref)}`);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');

        // A version that does not exist (Rule 2).
        await expectNotFoundPage(page, landing.url(submissionId, {version: 999999}));

        // Control: the article's address carries no notice; the older
        // version's, read the same way, carries one (Rule 5).
        await landing.goto(submissionId);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        await expect(landing.notices()).toHaveCount(0);
        await page.goto(olderUrl);
        await expect(landing.notices()).toHaveCount(1);
    });

    test('S4: an unpublished article: the preview, and "404 Not Found" for everyone else', async ({page, asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const draftPath = `tidal-draft-${tag}`;
        const [draft, scheduled, harbour] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: JOURNAL,
                submitter: AUTHOR,
                title: 'Tidal Draft',
                section: 'ART',
                urlPath: draftPath,
                decisions: TO_PRODUCTION,
                participants: [{username: COPYEDITOR, role: 'copyeditor'}],
            }),
            ojsApi.createSubmission({
                tag: `${tag}s`,
                context: JOURNAL,
                submitter: AUTHOR,
                title: 'Tidal Schedule',
                section: 'ART',
                decisions: TO_PRODUCTION,
                published: true,
                issue: {volume: 2, number: 1, year: 2015},
            }),
            // Submitted, no decision, so still at the Submission stage.
            ojsApi.createSubmission({
                tag: `${tag}h`,
                context: JOURNAL,
                submitter: AUTHOR,
                title: 'Harbour Draft',
                section: 'ART',
            }),
        ]);
        const landing = new ArticleLandingPage(page, JOURNAL, {locale: 'en'});
        const addresses = [
            landing.url(draft.submissionId),
            landing.url(draftPath),
            landing.url(scheduled.submissionId),
            landing.url('no-such-article'),
        ];

        /** A preview's page: the notice alone, the title, no date line, no "Versions" (Rule 4). */
        const expectPreviewOf = async (preview, title) => {
            await expect(preview.title()).toHaveText(title);
            await expect(preview.notices()).toHaveText([TEXT.preview]);
            await expect(preview.publishedLine()).toHaveCount(0);
            await expect(preview.versionsPart()).toHaveCount(0);
        };

        // The visitor, then the Reader, signed in: "404 Not Found" for the
        // unpublished article, at its number and at its URL Path, the
        // scheduled and an unknown one (Rule 3; Actors row 2).
        const readerPage = await pageOf(asUser, READER);
        for (const visitor of [page, readerPage]) {
            for (const url of addresses) {
                await expectNotFoundPage(visitor, url);
            }
        }

        // The Journal Manager's "Preview" in the workflow's header: the page
        // under the preview notice, the breadcrumb without an issue (Rule 4;
        // Fields, "Breadcrumb"; Actors row 2).
        const managerPage = await pageOf(asUser, MANAGER);
        const managerFrame = new WorkflowPage(managerPage, JOURNAL);
        const preview = new ArticleLandingPage(managerPage, JOURNAL, {locale: 'en'});
        await managerFrame.gotoEditorial(draft.submissionId);
        await pressHeaderPreview(managerFrame, preview, draftPath);
        const previewAddress = managerPage.url();
        await expectPreviewOf(preview, 'Tidal Draft');
        await expect(preview.breadcrumb()).toHaveText('Home / Archives / Articles');

        // "View submission": the workflow on its current stage, Production
        // (Rule 4a).
        await preview.noticeLink('View submission').click();
        await managerFrame.expectOpen(draft.submissionId);
        await managerFrame.expectStageHeading('Production');

        // The URL Path of an article never published: the number address
        // lands on it, under the same notice (Rule 1a; T-ojs-1,
        // `.reports/U13-stable-3_5_0/test-ojs-findings.md`).
        await managerPage.goto(preview.url(draft.submissionId));
        await expect(managerPage).toHaveURL(preview.urlPattern(draftPath));
        await expectPreviewOf(preview, 'Tidal Draft');

        // A scheduled article: the same notice; "View submission" opens the
        // workflow on "Title & Abstract" (Rules 4, 4a).
        await preview.goto(scheduled.submissionId);
        await expect(preview.title()).toHaveText('Tidal Schedule');
        await expect(preview.notices()).toHaveText([TEXT.preview]);
        await preview.noticeLink('View submission').click();
        await managerFrame.expectOpen(scheduled.submissionId);
        await managerFrame.expectPageHeading('Title & Abstract');

        // The assigned Copyeditor: "Preview" opens the same preview, "View
        // submission" the workflow (Actors row 2; Rule 4a).
        const copyPage = await pageOf(asUser, COPYEDITOR);
        const copyFrame = new WorkflowPage(copyPage, JOURNAL);
        const copyPreview = new ArticleLandingPage(copyPage, JOURNAL, {locale: 'en'});
        await copyFrame.gotoEditorial(draft.submissionId);
        await pressHeaderPreview(copyFrame, copyPreview, draftPath);
        await expectPreviewOf(copyPreview, 'Tidal Draft');
        await copyPreview.noticeLink('View submission').click();
        await copyFrame.expectOpen(draft.submissionId);

        // The Author: "View" on My Submissions opens a workflow with no
        // "Preview" (its header's "Library" there); the typed address opens
        // the same preview (Actors row 2; Rule 4).
        const authorPage = await pageOf(asUser, AUTHOR);
        const mySubmissions = new MySubmissionsPage(authorPage, JOURNAL);
        await mySubmissions.goto();
        await mySubmissions.searchFor(String(draft.submissionId));
        const row = authorPage
            .getByRole('row')
            .filter({hasText: 'Tidal Draft'})
            .filter({has: authorPage.getByRole('cell', {name: String(draft.submissionId), exact: true})});
        await expect(row).toHaveCount(1, {timeout: 30_000});
        const authorFrame = new WorkflowPage(authorPage, JOURNAL);
        await authorFrame.openFromRow(row, draft.submissionId);
        await expect(authorFrame.headerButton('Library')).toBeVisible({timeout: 30_000});
        await expect(authorFrame.headerButton('Preview')).toHaveCount(0);
        const authorPreview = new ArticleLandingPage(authorPage, JOURNAL, {locale: 'en'});
        await authorPreview.goto(draft.submissionId);
        await expectPreviewOf(authorPreview, 'Tidal Draft');

        // The unassigned Section Editor: the typed address opens the same
        // preview (Actors row 2; Rule 4).
        const sectionEditorPage = await pageOf(asUser, SECTION_EDITOR);
        const sectionEditorPreview = new ArticleLandingPage(sectionEditorPage, JOURNAL, {locale: 'en'});
        await sectionEditorPreview.goto(draft.submissionId);
        await expectPreviewOf(sectionEditorPreview, 'Tidal Draft');

        // An article still at the Submission stage: "404 Not Found" for the
        // three who just opened the other's preview (Actors row 2).
        for (const actor of [managerPage, authorPage, sectionEditorPage]) {
            await expectNotFoundPage(actor, landing.url(harbour.submissionId));
        }

        // Control: the address "Preview" opened is the one that answered
        // "404 Not Found" to the visitor and the Reader (Rules 3, 4).
        expect(new URL(previewAddress).pathname).toBe(landing.url(draftPath));
        expect(addresses).toContain(new URL(previewAddress).pathname);
    });

    test('S5: a journal closed to visitors', async ({page, asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s5', testInfo);
        const closedTag = `${tag}c`;
        const lockedTag = `${tag}l`;
        const readerOf = (t) => user(`${t}rd`, 'Rita', 'Reader', ['reader']);
        const [closed, locked] = await Promise.all([
            seedJournal(ojsApi, closedTag, {context: {enabled: false}, extra: [readerOf(closedTag)]}),
            seedJournal(ojsApi, lockedTag, {restrictSiteAccess: true, extra: [readerOf(lockedTag)]}),
        ]);
        const [closedArticle, lockedArticle] = await Promise.all([
            ojsApi.createSubmission({
                tag: closedTag,
                context: closedTag,
                submitter: closed.author,
                title: 'Tidal Patterns',
                galleys: [{label: 'PDF', file: 'article.pdf', urlPath: 'pdf'}],
                published: true,
            }),
            ojsApi.createSubmission({
                tag: lockedTag,
                context: lockedTag,
                submitter: locked.author,
                title: 'Tidal Patterns',
                galleys: [{label: 'PDF', file: 'article.pdf', urlPath: 'pdf'}],
                published: true,
            }),
        ]);

        for (const [contextPath, {submissionId}] of [
            [closedTag, closedArticle],
            [lockedTag, lockedArticle],
        ]) {
            // The visitor: the article's address and the galley's, the
            // Login page each time (Actors, opening paragraph; Rule 10b).
            const visitorLanding = new ArticleLandingPage(page, contextPath);
            await expectLoginPage(page, visitorLanding.url(submissionId));
            await expectLoginPage(page, visitorLanding.url(submissionId, {galley: 'pdf'}));

            // The journal's Reader, signed in: the page, and "PDF" opens the
            // PDF reader. Control: the same address that sent the visitor
            // to Login (Actors, opening paragraph; Rule 11).
            const readerPage = await (await asUser(`${contextPath}rd`)).newPage();
            const landing = new ArticleLandingPage(readerPage, contextPath);
            await landing.goto(submissionId);
            await expect(readerPage).toHaveURL(landing.urlPattern(submissionId));
            await expect(landing.title()).toHaveText('Tidal Patterns');
            await landing.openGalley('PDF');
            await expect(readerPage).toHaveURL(landing.urlPattern(submissionId, {galley: 'pdf'}));
            const reader = new GalleyReaderPage(readerPage);
            await reader.expectLoaded();
            await expect(reader.titleLink()).toHaveText('Tidal Patterns');
            await expect.poll(() => reader.pdfPageCount(), {timeout: 30_000}).toBeGreaterThan(0);
        }
    });

    test('S6: "How to Cite": another format, a download and the settings window', async ({page, asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const spare = `${tag}x`;
        const {manager, author} = await seedJournal(ojsApi, tag, {
            context: {name: 'Coastal Review'},
            plugins: CSL_ON,
            issues: [{...ISSUE_2026, published: true}],
            extra: [user(spare, 'Xena', 'Spare', ['author'])],
        });
        const [{submissionId}, harbour, control] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: 'Tidal Patterns in Coastal Waters',
                subtitle: 'A field study',
                published: true,
                issue: ISSUE_2026,
            }),
            ojsApi.createSubmission({
                tag: `${tag}h`,
                context: tag,
                submitter: author,
                title: 'Harbour Currents',
                decisions: TO_PRODUCTION,
            }),
            // The spare author's, whose new version's email bounds the silence.
            ojsApi.createSubmission({
                tag: `${tag}c`,
                context: tag,
                submitter: spare,
                title: `Control ${tag}`,
                published: true,
                issue: ISSUE_2026,
            }),
        ]);
        const landing = new ArticleLandingPage(page, tag);

        // The citation: "How to Cite" at the foot of the side column, over
        // an APA citation with the title and subtitle, the journal and the
        // address (Fields, "How to Cite"; Rule 15).
        await landing.goto(submissionId);
        const outline = await landing.sideOutline();
        expect(outline[outline.length - 1]).toBe(TEXT.howToCite);
        await expect(landing.citationHeading()).toHaveText(TEXT.howToCite);
        const apa = await citationText(landing);
        expect(apa).toContain('Tidal Patterns in Coastal Waters: A field study');
        expect(apa).toContain('Coastal Review');
        expect(apa).toContain(landing.url(submissionId));

        // "More Citation Formats": the eleven formats and the two
        // downloads under "Download Citation"; pressed again, the list
        // closes (Rule 15a).
        await landing.expectFormatsButton();
        await expect(landing.formatsButton()).toHaveAttribute('aria-expanded', 'false');
        await landing.openFormats();
        await expect(landing.formatLinks()).toHaveText(ALL_FORMATS);
        await expect(landing.downloadCitationLabel()).toHaveText(TEXT.downloadCitation);
        await expect(landing.downloadFormatLinks()).toHaveText(ALL_DOWNLOADS);
        await landing.closeFormats();

        // Another format: "IEEE" replaces the citation in place, the list
        // closes, the address stays; a reload shows APA again (Rule 15a).
        const address = page.url();
        await landing.openFormats();
        const ieee = await landing.chooseFormat('IEEE');
        expect(ieee).not.toBe(apa);
        await expect(landing.formatsButton()).toHaveAttribute('aria-expanded', 'false');
        await expect(landing.formatsList()).toBeHidden();
        expect(page.url()).toBe(address);
        await landing.reload();
        await expect.poll(() => citationText(landing)).toBe(apa);

        // A download: "BibTeX", then the RIS file, each named after the
        // title without the subtitle (Rule 15b).
        await landing.openFormats();
        expect((await landing.downloadCitation('BibTeX')).name).toBe('Tidal+Patterns+in+Coastal+Waters.bib');
        await landing.openFormats();
        expect((await landing.downloadCitation(RIS)).name).toBe('Tidal+Patterns+in+Coastal+Waters.ris');

        // The preview of an article not yet published, opened with the
        // workflow's "Preview": "IEEE" changes the citation in place and
        // "BibTeX" downloads (Rule 15c).
        const managerPage = await pageOf(asUser, manager);
        const dialogs = recordBrowserDialogs(managerPage);
        const screen = new PublishScreen(managerPage, tag);
        const preview = new ArticleLandingPage(managerPage, tag);
        await screen.gotoEditorial(harbour.submissionId);
        await pressHeaderPreview(screen, preview, harbour.submissionId);
        await expect(preview.notices()).toHaveText([TEXT.preview]);
        await expect(preview.title()).toHaveText('Harbour Currents');
        const previewAddress = managerPage.url();
        await expect(preview.citation()).toContainText('Harbour Currents');
        await preview.openFormats();
        // The page object waits for the citation to change.
        expect(await preview.chooseFormat('IEEE')).toContain('Harbour Currents');
        expect(managerPage.url()).toBe(previewAddress);
        await preview.openFormats();
        expect((await preview.downloadCitation('BibTeX')).name).toBe('Harbour+Currents.bib');

        // No email to the journal's accounts from the visitor's steps,
        // bounded by the email a new version sends the spare author (Side
        // effects; A8).
        await openVersion(screen, control.submissionId);
        await screen.createNewVersion();
        const afterControl = {to: mailOf(spare), subject: NEW_VERSION_SUBJECT, contains: `Control ${tag}`};
        await pkpMail.expectNone({to: mailOf(manager), afterControl});
        await pkpMail.expectNone({to: mailOf(author), afterControl});

        // The settings window as a new journal has it (Fields, the settings
        // window; Settings bullet 5).
        const settings = new CitationStyleSettings(managerPage, tag);
        await settings.openPlugins();
        await settings.openSettings();
        await expect(settings.primaryRadios()).toHaveCount(ALL_FORMATS.length);
        await expect(settings.checkedPrimaryRadios()).toHaveCount(0);
        await expect(settings.additionalBoxes()).toHaveCount(ALL_FORMATS.length);
        for (const name of ALL_FORMATS) {
            await expect(settings.additionalBox(name)).toBeChecked();
        }
        await expect(settings.downloadBoxes()).toHaveCount(ALL_DOWNLOADS.length);
        for (const name of ALL_DOWNLOADS) {
            await expect(settings.downloadBox(name)).toBeChecked();
        }
        await expect(settings.publisherLocationBox()).toHaveValue('');
        await expect(settings.contributorBox('Authors', 'Author')).toBeChecked();
        await expect(settings.contributorBox('Translators', 'Translator')).toBeChecked();

        // "Cancel": the window closes without a question; nothing stored
        // (Fields, "OK / Cancel").
        await settings.primaryRadio('IEEE').check();
        const asked = dialogs.messages.length;
        await settings.cancelControl().click();
        await settings.expectClosed();
        expect(dialogs.messages.slice(asked)).toEqual([]);
        await settings.openSettings();
        await expect(settings.checkedPrimaryRadios()).toHaveCount(0);

        // "Close" after a change asks; confirmed, it stores nothing
        // (Fields, "OK / Cancel").
        await settings.primaryRadio('IEEE').check();
        await settings.closeButton().click();
        await settings.expectClosed();
        expect(dialogs.messages.slice(asked)).toEqual([TEXT.formChanged]);
        await settings.openSettings();
        await expect(settings.checkedPrimaryRadios()).toHaveCount(0);

        // "OK": IEEE, "MLA" the only additional format, "BibTeX" the only
        // download, "London, U.K."; the window closes and the notice shows
        // (Fields, "OK / Cancel"; Side effects).
        await settings.primaryRadio('IEEE').check();
        for (const name of ALL_FORMATS.filter((n) => n !== 'MLA')) {
            await settings.additionalBox(name).uncheck();
        }
        await settings.downloadBox(RIS).uncheck();
        await settings.publisherLocationBox().fill('London, U.K.');
        await settings.noticeDuring(TEXT.saved, () => settings.save());

        // The visitor's page after "OK": the IEEE text noted earlier, "MLA"
        // alone, "BibTeX" alone, whose file carries the place (Rule 16).
        await landing.reload();
        await expect.poll(async () => undated(await citationText(landing))).toBe(undated(ieee));
        await landing.openFormats();
        await expect(landing.formatLinks()).toHaveText(['MLA']);
        await expect(landing.downloadFormatLinks()).toHaveText(['BibTeX']);
        const bibAfter = await landing.downloadCitation('BibTeX');
        expect(bibAfter.name).toBe('Tidal+Patterns+in+Coastal+Waters.bib');
        expect(bibAfter.text).toContain('London, U.K.');

        // Switching the plugin off: the question, the notice, no "Settings"
        // on the row; the visitor's page has no "How to Cite" (Settings
        // bullet 4; Fields, the settings window).
        await settings.openPlugins();
        await expect(settings.arrow()).toHaveCount(1);
        const question = await settings.noticeDuring(TEXT.pluginDisabled(settings.pluginName), () => settings.setEnabled(false));
        expect(question).toContain(TEXT.disableQuestion);
        await expect(settings.arrow()).toHaveCount(0);
        await expect(settings.settingsLink()).toHaveCount(0);
        await landing.reload();
        await expect(landing.title()).toHaveText('Tidal Patterns in Coastal Waters');
        await expect(landing.citationBlock()).toHaveCount(0);

        // Switching it on again: the notice; the IEEE citation is back
        // (Settings bullet 4).
        await settings.noticeDuring(TEXT.pluginEnabled(settings.pluginName), () => settings.setEnabled(true));
        await landing.reload();
        await expect(landing.citationBlock()).toHaveCount(1);
        await expect.poll(async () => undated(await citationText(landing))).toBe(undated(ieee));

        // Control: "MLA" is still the only other format (Settings bullet 4).
        await landing.openFormats();
        await expect(landing.formatLinks()).toHaveText(['MLA']);
    });

    test('S7: the PDF viewer switched off, and the downloads chart', async ({page, asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            plugins: {pdfjsviewerplugin: {enabled: false}},
            themeOptions: {displayStats: 'bar'},
        });
        const [{submissionId}, harbour, kelp, seeded] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: 'Tidal Patterns',
                galleys: [{label: 'PDF', file: 'article.pdf'}],
                published: true,
            }),
            ojsApi.createSubmission({
                tag: `${tag}h`,
                context: tag,
                submitter: author,
                title: 'Harbour Currents',
                galleys: [
                    {label: 'PDF', file: 'article.pdf'},
                    {label: 'Word', file: 'article.docx'},
                ],
                published: true,
                datePublished: '2024-03-05',
                usage: [{daysAgo: 1, fileViews: [3, 2]}],
            }),
            ojsApi.createSubmission({
                tag: `${tag}k`,
                context: tag,
                submitter: author,
                title: 'Kelp Forests',
                galleys: [{label: 'PDF', file: 'article.pdf'}],
                published: true,
                usage: [
                    {daysAgo: 2, fileViews: [2]},
                    {daysAgo: 35, fileViews: [1]},
                ],
            }),
            ojsApi.createSubmission({
                tag: `${tag}p`,
                context: JOURNAL,
                submitter: AUTHOR,
                title: 'Tidal Patterns in Coastal Waters',
                published: true,
                issue: ISSUE_2014,
            }),
        ]);
        const yesterday = utcDay(1);
        const dayBefore = utcDay(2);
        const landing = new ArticleLandingPage(page, tag);

        /** An article's drawn chart: its months and bars, the section's heading and canvas in view. */
        const chartOf = async (id, title) => {
            await landing.goto(id);
            await expect(landing.title()).toHaveText(title);
            await expect(landing.mainSection(TEXT.downloadsHeading)).toBeVisible();
            await expect(landing.downloadsChart().locator('canvas')).toBeVisible();
            await expect.poll(() => landing.chartReading(), {timeout: 30_000}).not.toBeNull();
            const chart = await landing.chartReading();
            expect(chart.type).toBe('bar');
            return chart;
        };

        // "PDF" with the viewer off downloads "article.pdf" and the browser
        // stays on the page (Settings bullet 1; Rule 11).
        await landing.goto(submissionId);
        const pdf = await landing.downloadGalley('PDF');
        expect(pdf.name).toBe('article.pdf');
        expect(pdf.stayed).toBe(true);
        await expect(page).toHaveURL(landing.urlPattern(submissionId));

        // The "Downloads" chart, empty; its twelve months by name alone, the
        // current one last, and no control beside it (Rules 17, 17a; Side
        // effects).
        const empty = await chartOf(submissionId, 'Tidal Patterns');
        expect(empty.values.filter(Boolean)).toEqual([]);
        const month = await page.evaluate(() => new Date().getMonth());
        const twelve = Array.from({length: 12}, (_, n) => MONTHS[(month + 1 + n) % 12]);
        expect(empty.labels).toEqual(twelve);
        await expect(landing.downloadsChart().locator('button, a, select, input')).toHaveCount(0);

        // Counted downloads: the same twelve months, one bar alone, and the
        // tip over it with the two galleys' downloads together (Rules 17a,
        // 17b).
        const counted = await chartOf(harbour.submissionId, 'Harbour Currents');
        expect(counted.labels).toEqual(twelve);
        const yesterdayMonth = MONTHS[Number(yesterday.slice(5, 7)) - 1];
        expect(counted.values.map((v) => v || 0)).toEqual(twelve.map((name) => (name === yesterdayMonth ? 5 : 0)));
        expect(await landing.pointAtMonth(yesterdayMonth)).toEqual({title: yesterdayMonth, lines: ['All Downloads: 5']});

        // The Journal Manager's statistics: "Files" reads 5 for yesterday
        // (Rule 17b), and 2 for the day before, "Kelp Forests"' downloads.
        const managerPage = await pageOf(asUser, manager);
        const stats = new StatsPage(managerPage, tag, 'articles');
        await stats.goto();
        await stats.pressChart('Files');
        await expect
            .poll(async () => {
                const days = Object.fromEntries(await stats.timeline());
                return [days[dayLabel(dayBefore)], days[dayLabel(yesterday)]];
            }, {timeout: 30_000})
            .toEqual(['2', '5']);

        // Downloads made before publication: no month of "Kelp Forests"'
        // chart has a bar (Rules 17a, 17b).
        const before = await chartOf(kelp.submissionId, 'Kelp Forests');
        expect(before.labels).toEqual(twelve);
        expect(before.values.filter(Boolean)).toEqual([]);

        // Control: the seeded journal, at the install default, shows no
        // "Downloads" section (Settings bullet 6).
        const seededLanding = new ArticleLandingPage(page, JOURNAL, {locale: 'en'});
        await seededLanding.goto(seeded.submissionId);
        await expect(seededLanding.mainSection('Abstract')).toBeVisible();
        await expect(seededLanding.downloadsChart()).toHaveCount(0);
        await expect(seededLanding.mainSection(TEXT.downloadsHeading)).toHaveCount(0);
    });

    test('S8: the page in French', async ({page, ojsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s8', testInfo);
        const {author} = await seedJournal(ojsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
        });
        const [{submissionId}, harbour] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: {en: 'Tidal Patterns', fr_CA: 'Motifs des marées'},
                abstract: {en: '<p>How tides move.</p>', fr_CA: '<p>Comment bougent les marées.</p>'},
                keywords: {en: ['tide'], fr_CA: ['marée']},
                galleys: [
                    {label: 'PDF', locale: 'en', file: 'article.pdf'},
                    {label: 'HTML', locale: 'fr_CA', file: 'article.html'},
                ],
                published: true,
            }),
            ojsApi.createSubmission({
                tag: `${tag}h`,
                context: tag,
                submitter: author,
                title: 'Harbour Notes',
                keywords: ['harbour'],
                published: true,
            }),
        ]);
        const landing = new ArticleLandingPage(page, tag);

        // The English page (Rules 10, 10a, 21).
        const readEnglish = async () => {
            await landing.goto(submissionId, {locale: 'en'});
            await expect(page).toHaveURL(landing.urlPattern(submissionId, {locale: 'en'}));
            await expect(landing.title()).toHaveText('Tidal Patterns');
            await expect(landing.galleyLinks()).toHaveText(['PDF', 'HTML (French (Canada))']);
        };
        await readEnglish();
        await expect(landing.keywords()).toHaveText('Keywords: tide');

        // The French page: the French title, abstract and keywords, the
        // galley languages the other way round (Rules 10, 10a, 21).
        await landing.goto(submissionId, {locale: 'fr_CA'});
        await expect(landing.title()).toHaveText('Motifs des marées');
        await expect(landing.mainSection('Résumé')).toContainText('Comment bougent les marées.');
        await expect(landing.keywords()).toHaveText('Mots-clés : marée');
        await expect(landing.galleyLinks()).toHaveText(['PDF (anglais)', 'HTML']);

        // The French PDF reader's tab (Fields, the PDF reader page).
        await landing.openGalley('PDF (anglais)');
        await new GalleyReaderPage(page).expectLoaded();
        await expect(page).toHaveTitle('Vue de Motifs des marées');

        // An article with no French keywords: its own language's (Fields,
        // the landing page).
        await landing.goto(harbour.submissionId, {locale: 'fr_CA'});
        await expect(landing.title()).toHaveText('Harbour Notes');
        await expect(landing.keywords()).toHaveText('Mots-clés : harbour');

        // Control: the English address again reads English (Rule 21).
        await readEnglish();
    });

    test('S9: the article summary on a journal\'s lists', async ({page, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s9', testInfo);
        const reviewer = `${tag}rv`;
        const {author, context} = await seedJournal(ojsApi, tag, {
            categories: [{path: 'oceans', title: 'Oceans'}],
            issues: [{...ISSUE_2026, published: true, coverImage: COVER}],
            review: {defaultReviewMode: 'open'},
            extra: [user(reviewer, 'Rena', 'Reviewer', ['externalReviewer'])],
        });
        const [tidal, harbour] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: 'Tidal Patterns',
                subtitle: 'A field study',
                coverImage: COVER,
                categories: ['oceans'],
                galleys: [
                    {label: 'PDF', file: 'article.pdf', genre: 'Article Text'},
                    {label: 'Data', file: 'notes.md', genre: 'Data Set'},
                ],
                published: true,
                issue: ISSUE_2026,
            }),
            ojsApi.createSubmission({
                tag: `${tag}h`,
                context: tag,
                submitter: author,
                title: 'Harbour Currents',
                decisions: TO_PRODUCTION,
                reviewRounds: [{reviewers: [{username: reviewer, status: 'completed', comments: 'Solid ridge data.'}]}],
                published: true,
                issue: ISSUE_2026,
            }),
        ]);
        const landing = new ArticleLandingPage(page, tag);
        const tidalAddress = addressPattern(landing.url(tidal.submissionId));
        const issueAddress = new RegExp(`/index\\.php/${tag}/issue/view/${context.issues[0].id}$`);

        // The issue's cover on an article with none of its own: a link to
        // the issue's page (Fields, the side column, "Cover image").
        await landing.goto(harbour.submissionId);
        await expect(landing.coverLink().locator('img')).toBeVisible();
        await landing.coverLink().click();
        await expect(page).toHaveURL(issueAddress);

        // No peer review on the page: neither the comment nor its writer,
        // the author's name read the same way (Rule 23).
        await landing.goto(harbour.submissionId);
        await expect(landing.title()).toHaveText('Harbour Currents');
        const wholePage = await page.locator('body').innerText();
        expect(wholePage).toContain('Ada Author');
        expect(wholePage).not.toContain('Solid ridge data.');
        expect(wholePage).not.toContain('Rena Reviewer');

        // The issue's table of contents: the article's own cover, title and
        // subtitle, author line and "PDF" alone; the title and the middle of
        // the cover open the article's page (Fields, the article summary;
        // Rule 22).
        await landing.coverLink().click();
        await expect(page).toHaveURL(issueAddress);
        const toc = new ArticleSummaries(page, page.locator('.obj_issue_toc'));
        await expect(toc.summary('Tidal Patterns')).toHaveCount(1);
        await expect(toc.coverImage('Tidal Patterns')).toBeVisible();
        await expect(toc.titleLink('Tidal Patterns')).toContainText('Tidal Patterns');
        await expect(toc.subtitle('Tidal Patterns')).toHaveText('A field study');
        await expect(toc.authors('Tidal Patterns')).toContainText('Ada Author');
        await expect(toc.galleyLinks('Tidal Patterns')).toHaveText(['PDF']);
        await toc.titleLink('Tidal Patterns').click();
        await expect(page).toHaveURL(tidalAddress);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await page.goBack();
        await expect(page).toHaveURL(issueAddress);
        await toc.coverLink('Tidal Patterns').click();
        await expect(page).toHaveURL(tidalAddress);
        await expect(landing.title()).toHaveText('Tidal Patterns');

        // "Current Issue" on the home page, from the breadcrumb's "Home":
        // "PDF" and no "Data" (Rule 22).
        await landing.breadcrumb().getByRole('link', {name: 'Home', exact: true}).click();
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${tag}(/index)?$`));
        const currentIssue = page.locator('section.current_issue');
        await expect(currentIssue.getByRole('heading', {name: 'Current Issue', exact: true})).toBeVisible();
        const current = new ArticleSummaries(page, currentIssue);
        await expect(current.summary('Tidal Patterns')).toHaveCount(1);
        await expect(current.galleyLinks('Tidal Patterns')).toHaveText(['PDF']);

        // A category page: the title and cover, no galley link (Rule 22).
        await landing.goto(tidal.submissionId);
        await landing.sideValue('Categories').getByRole('link', {name: 'Oceans', exact: true}).click();
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${tag}/catalog/category/oceans$`));
        const category = new ArticleSummaries(page);
        await expect(category.summary('Tidal Patterns')).toHaveCount(1);
        await expect(category.titleLink('Tidal Patterns')).toContainText('Tidal Patterns');
        await expect(category.coverImage('Tidal Patterns')).toBeVisible();
        await expect(category.galleyLinks('Tidal Patterns')).toHaveCount(0);

        // Control: the article's own page lists "PDF" and, in a second
        // list, "Data" (Rule 10).
        await landing.goto(tidal.submissionId);
        await expect(landing.galleyLinks()).toHaveText(['PDF']);
        await expect(landing.additionalFileLinks()).toHaveText(['Data']);
    });

    test('S11: a new version published on another day than the first', async ({page, asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s11', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            plugins: CSL_ON,
            issues: [{...ISSUE_2026, published: true}],
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            urlPath: 'tidal-patterns',
            keywords: ['tide'],
            decisions: TO_PRODUCTION,
            published: true,
            datePublished: '2024-03-01',
            issue: ISSUE_2026,
        });

        // The second version, made on screen, with no date (footnote s).
        const managerPage = await pageOf(asUser, manager);
        const screen = new PublishScreen(managerPage, tag);
        const preview = new ArticleLandingPage(managerPage, tag);
        await openVersion(screen, submissionId);
        await screen.createNewVersion();
        await screen.expectVersion(2);
        await screen.saveTitle('Tidal Patterns Revised');
        await screen.saveKeywords(['current']);
        await screen.openIssuePage();
        await screen.saveEntry('urlPath', 'tidal-patterns-revised');
        await expect(screen.entryBox('datePublished')).toHaveValue('');

        const landing = new ArticleLandingPage(page, tag);
        const revisedAddress = addressPattern(landing.url('tidal-patterns-revised'));

        // The new version's preview: its notice, title and no "Published"
        // line; "View submission" opens "Title & Abstract" (Rules 4, 4a).
        await pressVersionPreview(screen, preview);
        await expect(preview.title()).toHaveText('Tidal Patterns Revised');
        await expect(preview.notices()).toHaveText([TEXT.preview]);
        await expect(preview.publishedLine()).toHaveCount(0);
        await preview.noticeLink('View submission').click();
        await screen.expectOpen(submissionId);
        await screen.expectPageHeading('Title & Abstract');

        // A date saved on the new version: its preview's date line, and no
        // "Versions" list; the visitor still reads the first version, dated
        // alone (Rules 4, 7, 7a).
        await openVersion(screen, submissionId);
        await screen.expectVersion(2);
        await screen.openIssuePage();
        await screen.saveEntry('datePublished', '2025-06-10');
        await pressVersionPreview(screen, preview);
        await expect(preview.title()).toHaveText('Tidal Patterns Revised');
        await expect(preview.publishedValue()).toHaveText('2024-03-01 — Updated on 2025-06-10');
        await expect(preview.versionsPart()).toHaveCount(0);
        await landing.goto(submissionId);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await expect(landing.publishedValue()).toHaveText('2024-03-01');

        // The page after the publish: the old URL Path forwards to the new
        // one; the date line; "Versions", newest first (Rules 1a, 2, 7, 8).
        await openVersion(screen, submissionId);
        await screen.expectVersion(2);
        await publishShown(screen);
        await page.goto(landing.url('tidal-patterns'));
        await expect(page).toHaveURL(revisedAddress);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        await expect(landing.keywords()).toHaveText('Keywords: current');
        await expect(landing.publishedValue()).toHaveText('2024-03-01 — Updated on 2025-06-10');
        const newer = '2025-06-10 (2)';
        const older = '2024-03-01 (1)';
        await expect(landing.versionEntries()).toHaveText([newer, older]);
        await expect(landing.versionEntries().nth(0).getByRole('link')).toHaveCount(0);
        await expect(landing.versionLink(older)).toBeVisible();

        // The first year in the citation: "APA", "Chicago", "MLA" (Rule 15).
        await expect(landing.citation()).toContainText('(Original work published 2024)');
        await landing.openFormats();
        expect(await landing.chooseFormat('Chicago')).toContain('(2024) 2025');
        await landing.openFormats();
        expect(await landing.chooseFormat('MLA')).toMatch(/Tidal Patterns Revised\W*2024\b/);

        // The older version's page (Rules 5, 14).
        await landing.versionLink(older).click();
        await expect(page).toHaveURL(/\/version\/\d+$/);
        const olderUrl = page.url();
        await expect(landing.notices()).toHaveText([TEXT.outdated('2024-03-01')]);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await expect(landing.keywords()).toHaveText('Keywords: tide');

        // The first version unpublished: its address answers "404 Not
        // Found", the article's still opens the second (Rules 2, 3).
        await openVersion(screen, submissionId, 1);
        await screen.unpublish();
        await expectNotFoundPage(page, olderUrl);
        await landing.goto(submissionId);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');

        // The first version published again, last: the page is still the
        // second version's, "Versions" as before (Rules 2, 8).
        await publishShown(screen);
        await landing.goto(submissionId);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        await expect(landing.versionEntries()).toHaveText([newer, older]);

        // A third version's preview: "Versions" lists the two published ones
        // and not the version previewed (Rule 4).
        await openVersion(screen, submissionId, 2);
        await screen.createNewVersion();
        await screen.expectVersion(3);
        await screen.openIssuePage();
        await screen.saveEntry('datePublished', '2025-09-01');
        const previewAddress = await pressVersionPreview(screen, preview);
        await expect(preview.notices()).toHaveText([TEXT.preview]);
        await expect(preview.versionEntries()).toHaveText([newer, older]);

        // Control: that address answers the visitor "404 Not Found" (Rule 3).
        await expectNotFoundPage(page, previewAddress);
    });

    test('S12: contributor roles in "How to Cite"', async ({page, asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            authorName: ['Ada', 'Quill'],
            plugins: CSL_ON,
            issues: [{...ISSUE_2026, published: true}],
            customRoles: [{key: 'fieldResearcher', level: 'author', name: 'Field Researcher', abbrev: 'FR'}],
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            decisions: TO_PRODUCTION,
        });

        // The two other contributors and the publish, on screen (footnote s).
        const managerPage = await pageOf(asUser, manager);
        const screen = new PublishScreen(managerPage, tag);
        await openVersion(screen, submissionId);
        await screen.addContributor({givenName: 'Rosa', familyName: 'Fielder', email: mailOf(`${tag}rf`), role: 'Field Researcher'});
        await screen.addContributor({givenName: 'Tomas', familyName: 'Tolkner', email: mailOf(`${tag}tt`), role: 'Translator'});
        await screen.pressPublishAndPickIssue(LABEL_2026);
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');

        const landing = new ArticleLandingPage(page, tag);
        const settings = new CitationStyleSettings(managerPage, tag);
        const authorRoles = async () => (await settings.tickedContributors('Authors')).sort();

        // The "Contributors" lists (Fields, the settings window).
        await settings.openPlugins();
        await settings.openSettings();
        expect(await authorRoles()).toEqual(['Author', 'Field Researcher']);
        expect(await settings.tickedContributors('Translators')).toEqual(['Translator']);
        await settings.cancelControl().click();
        await settings.expectClosed();

        // A translator in the citation: "APA" names the two authors and the
        // translator apart; "IEEE" leaves the translator out (Rule 16).
        await landing.goto(submissionId);
        const apa = await citationText(landing);
        expect(apa).toMatch(/^Quill, A\., & Fielder, R\. \(\d{4}\)/);
        expect(apa).toContain('(T. Tolkner, Trans.)');
        await landing.openFormats();
        const ieee = await landing.chooseFormat('IEEE');
        expect(ieee).toContain('Quill');
        expect(ieee).toContain('Fielder');
        expect(ieee).not.toContain('Tolkner');

        // The translator in the RIS file: apart from the "AU" lines
        // (Rule 16).
        await landing.openFormats();
        const ris = (await landing.downloadCitation(RIS)).text.split(/\r?\n/).map((line) => line.trim());
        expect(ris.filter((line) => line.startsWith('AU'))).toEqual(['AU  - Quill, Ada', 'AU  - Fielder, Rosa']);
        expect(ris.filter((line) => line.includes('Tolkner'))).toHaveLength(1);

        // An emptied list: saved, and ticked as before when the window opens
        // again; the citation unchanged (Rule 16).
        await settings.openSettings();
        for (const box of await settings.contributorBoxes('Authors').all()) {
            await box.uncheck();
        }
        await settings.noticeDuring(TEXT.saved, () => settings.save());
        await settings.openSettings();
        expect(await authorRoles()).toEqual(['Author', 'Field Researcher']);
        await landing.reload();
        expect(await citationText(landing)).toBe(apa);

        // A role ticked in neither list: its contributor in no citation
        // (Rule 16).
        await settings.contributorBox('Authors', 'Field Researcher').uncheck();
        await settings.noticeDuring(TEXT.saved, () => settings.save());
        await landing.reload();
        const without = await citationText(landing);
        expect(without).toContain('Quill');
        expect(without).not.toContain('Fielder');
        await landing.openFormats();
        const bib = await landing.downloadCitation('BibTeX');
        expect(bib.text).toContain('Quill');
        expect(bib.text).not.toContain('Fielder');

        // A role added after the save arrives unticked in both lists
        // (Fields, the settings window; Rule 16).
        const roles = new RolesTab(managerPage, tag, {stages: []});
        await roles.goto();
        const roleWindow = await roles.openCreate();
        await roleWindow.chooseLevel('Author');
        await roleWindow.nameBox().fill('Illustrator');
        await roleWindow.abbrevBox().fill('ILL');
        await roleWindow.save();
        await settings.openPlugins();
        await settings.openSettings();
        for (const list of ['Authors', 'Translators']) {
            await expect(settings.contributorBox(list, 'Illustrator')).toHaveCount(1);
            await expect(settings.contributorBox(list, 'Illustrator')).not.toBeChecked();
        }
        expect(await authorRoles()).toEqual(['Author']);

        // Control: the contributor is still at the top of the page, and the
        // citation still names the two others (Rule 16).
        await landing.reload();
        await expect(landing.contributors().filter({hasText: 'Rosa Fielder'})).toHaveCount(1);
        await expect(landing.citation()).toContainText('Quill');
        await expect(landing.citation()).toContainText('Tolkner');
    });

    test('S14: the "Publication Facts Label plugin" switched on', async ({page, asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s14', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {plugins: {pflplugin: {enabled: true}}});
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            author: {competingInterests: 'Holds shares in Kestrel Ltd.'},
            published: true,
        });
        const landing = new ArticleLandingPage(page, tag);
        const managerPage = await pageOf(asUser, manager);
        const dialogs = recordBrowserDialogs(managerPage);
        const settings = new PublicationFactsSettings(managerPage, tag);

        // The statement on the article's page, under its contributor
        // (Rule 19b; the box itself is OJS23's).
        await landing.goto(submissionId);
        await expect(landing.competingInterests('Ada Author')).toHaveText('Holds shares in Kestrel Ltd.');

        // The settings window opens with the warning (Fields, the settings
        // window).
        await settings.openPlugins();
        await settings.openSettings();
        await expect(settings.form().getByText('Funding Plugin Not Present', {exact: true})).toBeVisible();

        // An address that is no web address: refused under its box, the
        // window open with both texts (Fields, the settings window).
        await settings.societyBox().fill('Coastal Society');
        await settings.societyUrlBox().fill('not a url');
        await settings.okButton().click();
        await expect(settings.errorUnder(settings.societyUrlBox())).toHaveText('Please enter a valid URL.');
        await expect(settings.societyBox()).toHaveValue('Coastal Society');
        await expect(settings.societyUrlBox()).toHaveValue('not a url');

        // "OK" with a web address: the window closes, the notice shows, both
        // texts are kept (Fields, the settings window).
        await settings.societyUrlBox().fill('https://example.org/society');
        await settings.noticeDuring(TEXT.saved, () => settings.save());
        await settings.openSettings();
        await expect(settings.societyBox()).toHaveValue('Coastal Society');
        await expect(settings.societyUrlBox()).toHaveValue('https://example.org/society');

        // A Scopus address that is refused: the window stays, with the
        // reason; its fields are OJS7's (Fields, the settings window).
        await settings.scopusUrlBox().fill('https://example.org/source');
        await settings.saveRefused();
        await expect(settings.form()).toContainText(
            'The Scopus URL you entered is not correct. Please read the instructions and try again.'
        );
        await settings.cancelControl().click();
        await settings.expectClosed();

        // "Cancel": no question, nothing stored (Fields, the settings
        // window).
        await settings.openSettings();
        await settings.societyBox().fill('Other Society');
        const asked = dialogs.messages.length;
        await settings.cancelControl().click();
        await settings.expectClosed();
        expect(dialogs.messages.slice(asked)).toEqual([]);
        await settings.openSettings();
        await expect(settings.societyBox()).toHaveValue('Coastal Society');
        await expect(settings.scopusUrlBox()).toHaveValue('');
        await settings.cancelControl().click();
        await settings.expectClosed();

        // Switched off: the statement is gone. Control: its contributor
        // still stands (Settings bullet 7).
        const question = await settings.noticeDuring(TEXT.pluginDisabled(settings.pluginName), () => settings.setEnabled(false));
        expect(question).toContain(TEXT.disableQuestion);
        await landing.reload();
        await expect(landing.contributors()).toHaveCount(1);
        await expect(landing.contributors()).toContainText('Ada Author');
        await expect(landing.article()).not.toContainText('Holds shares in Kestrel Ltd.');
    });
});
