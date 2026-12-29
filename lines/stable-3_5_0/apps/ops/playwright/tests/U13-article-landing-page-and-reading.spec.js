// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U13-article-landing-page-and-reading.spec.js
 *
 * Article landing page & reading — the OPS suite of stable-3_5_0, one test
 * per canonical scenario the spec runs on a preprint server (S1 to S8, S10
 * {OPS}, S11, S12), in the server's own words: the preprint's page
 * `preprint/view/{number}`, "Posted" for "Published", the label line
 * "Preprint / Version {number}", "Post" and "Unpost", the "Preprint entry"
 * page, "Latest preprints". An {OJS} bullet inside one of them is not run
 * here; S9, S13 and S14 are the journal's.
 * Spec: lines/stable-3_5_0/docs/specs/U13-article-landing-page-and-reading.md
 *
 * Deliberately NOT covered (register IDs; PRINCIPLES M3): A3, A4, A5, A6,
 * A7, A8, A9, A10, A12, A13, A14, A17, A19, A20, A21, OPS1, OPS2, OPS3, OPS5,
 * OPS6, OPS7, OPS8, OPS9, OPS10, OPS11. (OPS4, the HTML galley that
 * downloads, is S2's bullet; the OJS entries are the journal's.)
 *
 * Seeding: scenario endpoints only (footnote s). S1, S4 and S7's control
 * publish their own preprints on publicknowledge; every other test has a
 * scratch server with throwaway accounts, whose section has an abstract word
 * limit, since "Title & Abstract" does not open without one on this version.
 * Made on screen because no key makes them: every second and third version
 * (S3, S11) and S12's two added contributors. S7's counted downloads name
 * their days by date, and every line that prints the day of the run is read
 * against the days its step can have run on (`dated()`), so a run may cross
 * midnight.
 *
 * The visitor is the fixture `page` (no user is set in this file, so it has
 * no session); every other actor comes from `asUser`. Every absence is a
 * settled read paired with a positive control taken the same way (M4, M6);
 * S6's silence is bounded by a discussion the Manager opens with a spare
 * account of the same server (A8). Everything runs in the parallel `ops`
 * project: a category's page lists posted preprints without a queued job.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {PublicLook} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {RolesTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {
    LANDING_TEXT: TEXT,
    CITATION_STYLES,
    ArticleLandingPage,
    GalleyReaderPage,
    CitationStyleSettings,
    ArticleSummaries,
    expectNotFoundPage,
    expectLoginPage,
    addressPattern,
    escapeRe,
    flat,
    whole,
} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {
    PublicationScreen,
    createNewVersion,
    keywordsField,
    postPreprint,
    saveDatePosted,
    unpostPreprint,
} = require('../pages/PublicationPages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const {StatsPage, utcDay, dayLabel} = require('../../../../shared/playwright/pages/UsageStatsPages.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');

const SERVER = 'publicknowledge';
const AUTHOR = 'author.alex';
const REMOTE_URL = 'https://example.org/paper';
const FORMATS = Object.keys(CITATION_STYLES);
const DOWNLOADS = ['Endnote/Zotero/Mendeley (RIS)', 'BibTeX'];
const RIS = DOWNLOADS[0];
const CSL = 'Citation Style Language';
const CSL_ON = {citationstylelanguageplugin: {enabled: true}};
const LATEST = 'Latest preprints';
const ENTRY_PAGE = 'Preprint entry';
/** The lists of the citation settings' "Contributors" part, by the name their boxes carry. */
const AUTHORS = 'groupAuthor';
const TRANSLATORS = 'groupTranslator';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u13${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6)}`;
}

/** Today as the pages write it (the servers' clock is UTC, `Y-m-d`). */
function today() {
    return new Date().toISOString().slice(0, 10);
}

/**
 * Run a step the app stamps with the day; returns its result and `day`, the
 * day it carries as a RegExp source (either of two when midnight passed
 * meanwhile).
 */
async function dated(step) {
    const before = today();
    const result = await step();
    return {result, day: `(?:${[...new Set([before, today()])].join('|')})`};
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * Seed a scratch preprint server with a throwaway Preprint Server Manager
 * and Author (`authorName` where a scenario names them; and `extra`
 * accounts); returns the usernames.
 */
async function seedServer(opsApi, tag, {extra = [], authorName = ['Ada', 'Author'], ...keys} = {}) {
    const manager = `${tag}mg`;
    const author = `${tag}au`;
    await opsApi.createContext({
        tag,
        sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}],
        users: [user(manager, 'Mona', 'Manager', ['manager']), user(author, authorName[0], authorName[1], ['author']), ...extra],
        ...keys,
    });
    return {manager, author};
}

/** The preprint page of a server (`preprint/view/…`); `locale` "en" on a bilingual server. */
function landingOf(page, contextPath, locale = '') {
    return new ArticleLandingPage(page, contextPath, {op: 'preprint', locale});
}

/** A page as a given user, with the workflow window's page objects on it. */
async function workflowAs(asUser, appContext, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    return {
        page,
        workflow: new WorkflowPage(page, contextPath, {appContext, labels: {publicationGroup: 'Preprint'}}),
        screen: new PublicationScreen(page),
    };
}

/** An element's words, spaces collapsed. */
async function textOf(locator) {
    return flat(await locator.innerText());
}

/** A summary's details line reads `expected` (its spaces collapsed, which a RegExp needs). */
async function expectDetails(summaries, title, expected) {
    await expect.poll(() => textOf(summaries.details(title)), {timeout: 30_000}).toMatch(expected);
}

/** The server's home page, its "Latest preprints" list on screen. */
async function openHome(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/index`);
    await expect(page.getByRole('heading', {name: LATEST, exact: true})).toBeVisible({timeout: 30_000});
    return new ArticleSummaries(page);
}

/** Press "Preview" in the open workflow's header: the preprint's page, loaded, on the same page. */
async function previewFromHeader(workflow, contextPath, locale = '') {
    await workflow.headerButton('Preview').click();
    await workflow.page.waitForURL((url) => /\/preprint\/view\/[^/]+$/.test(url.pathname), {waitUntil: 'commit', timeout: 30_000});
    const preview = landingOf(workflow.page, contextPath, locale);
    await preview.expectLoaded();
    return preview;
}

/**
 * Press the "Preview" beside "Post", on the open version; returns the
 * version's address. PublicationPages' `pressPreview` waits for a number in
 * it, and a preprint with a URL Path has that instead.
 */
async function previewVersion(page) {
    await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Preview', exact: true}).click();
    await page.waitForURL(/\/preprint\/view\/[^/]+\/version\/\d+$/, {waitUntil: 'commit', timeout: 30_000});
    return page.url();
}

/** The notice "This is a preview and has not been published. View submission" of a page. */
function previewNotice(landing) {
    return landing.notices().filter({hasText: whole(TEXT.preview)});
}

/** Open the list and choose a format; returns the citation then shown. */
async function citeAs(landing, format) {
    await landing.openFormats();
    return landing.chooseFormat(format);
}

/** Open the list (it may still stand open after a download) and take a download format. */
async function downloadAs(landing, format) {
    if ((await landing.formatsButton().getAttribute('aria-expanded')) !== 'true') {
        await landing.openFormats();
    }
    return landing.downloadCitation(format);
}

/** The citation reads the APA one once the page is loaded again. */
async function expectCitation(landing, expected) {
    await expect.poll(() => textOf(landing.citation())).toBe(expected);
}

/** A contributor role's box under "Authors" or "Translators" in the open citation settings. */
function roleBox(csl, list, role) {
    return csl.form().getByRole('listitem').filter({hasText: whole(role)}).locator(`input[name="${list}[]"]`);
}

/** The open window's list offers `offered`, alphabetically as the window has them, and has `ticked` ticked. */
async function expectRoles(csl, list, offered, ticked) {
    const boxes = csl.form().locator(`input[name="${list}[]"]`);
    const read = () =>
        boxes.evaluateAll((els) =>
            els.map((el) => {
                const box = /** @type {HTMLInputElement} */ (el);
                return [(box.closest('li')?.textContent || '').replace(/\s+/g, ' ').trim(), box.checked];
            })
        );
    await expect.poll(read, {timeout: 30_000}).toEqual(offered.map((role) => [role, ticked.includes(role)]));
}

/** A `YYYY-MM-DD` day's month as the "Downloads" chart names it ("Oct"). */
function monthName(iso) {
    return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {month: 'short', timeZone: 'UTC'});
}

/** The twelve months the chart names, the current one last. */
function lastTwelveMonths() {
    const now = new Date();
    return Array.from({length: 12}, (_, i) =>
        monthName(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1)).toISOString().slice(0, 10))
    );
}

/**
 * The "Downloads" section: its heading, a bar chart naming the last twelve
 * months, and nothing to press or choose beside it (Rules 17, 17a). Returns
 * each month's figure.
 */
async function readChart(look) {
    await expect(look.downloadsHeading).toHaveText('Downloads');
    const chart = await look.chartRead();
    expect(chart.type).toBe('bar');
    expect(chart.months).toEqual(lastTwelveMonths());
    await expect(look.downloadsControls).toHaveCount(0);
    return chart;
}

/** The months that have a bar. */
function monthsWithBar(chart) {
    return chart.months.filter((_, i) => chart.values[i]);
}

test.describe('article landing page and reading', () => {
    test('S1: a published preprint\'s page', {tag: '@smoke'}, async ({page, opsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s1', testInfo);
        const refs = [
            'Smith, J. (2020). Ridge data. https://example.org/ridge.',
            'Jones, K. (2021). Coastal survey.',
            'Lee, P. (2019). Kelp maps. ftp://files.example.org/kelp.csv',
            'Ortiz, M. (2018). Shore notes. www.example.org/page and doi:10.1234/abc',
        ];
        const {result: tidal, day} = await dated(() => opsApi.createSubmission({
            tag: `${tag}a`,
            context: SERVER,
            submitter: AUTHOR,
            title: 'Tidal Patterns in Coastal Waters',
            subtitle: 'A field study',
            keywords: ['tide', 'current'],
            coverImage: {file: 'profile-image-400.png'},
            categories: ['eng'],
            citationsRaw: refs,
            galleys: [{label: 'PDF', file: 'preprint.pdf'}],
            published: true,
        }));
        const harbour = await opsApi.createSubmission({
            tag: `${tag}b`,
            context: SERVER,
            submitter: AUTHOR,
            title: 'Harbour Notes',
            published: true,
        });
        const landing = landingOf(page, SERVER, 'en');

        // The main column (Fields, the landing page; Rules 6, 9).
        await landing.goto(tidal.submissionId);
        await expect(landing.breadcrumb()).toHaveText('Home / Preprints');
        await expect(landing.breadcrumbLinks()).toHaveText(['Home']);
        await expect(landing.labelLineParts()).toHaveText(['Preprint', '/', 'Version 1']);
        await expect(landing.title()).toHaveText('Tidal Patterns in Coastal Waters');
        await expect(landing.subtitle()).toHaveText('A field study');
        await expect(landing.contributors().locator('.name')).toHaveText(['Alex Author']);
        await expect(landing.keywords()).toHaveText('Keywords: tide, current');
        await expect(landing.keywords().getByRole('link')).toHaveCount(0);
        await expect(landing.mainSection('Abstract')).toContainText(`Seeded abstract for ${tag}a.`);
        await expect.poll(() => landing.mainOutline()).toEqual(['authors', 'Keywords:', 'Abstract', 'References']);

        // "References": four paragraphs in the order given; the two full
        // addresses are links in the same tab, the final "." left out, and
        // "www…" and "doi:…" are plain text (Rule 18).
        const references = landing.references();
        await expect(references.heading).toBeVisible();
        await expect(references.paragraphs).toHaveText(refs);
        const links = references.block.getByRole('link');
        await expect(links).toHaveText(['https://example.org/ridge', 'ftp://files.example.org/kelp.csv']);
        await expect(links.nth(0)).toHaveAttribute('href', 'https://example.org/ridge');
        await expect(links.nth(1)).toHaveAttribute('href', 'ftp://files.example.org/kelp.csv');
        await expect(references.block.locator('a[target]')).toHaveCount(0);

        // The side column, top to bottom, with no "Versions" under the date
        // (Fields, the side column; Rule 8).
        await expect.poll(() => landing.sideOutline()).toEqual(['cover image', 'PDF', 'Posted', 'Categories']);
        await expect(landing.coverImage().locator('img')).toBeVisible();
        await expect(landing.publishedValue()).toHaveText(new RegExp(`^\\s*${day}\\s*$`));
        await expect(landing.versionsPart()).toHaveCount(0);
        const category = landing.sideValue('Categories').getByRole('link');
        await expect(category).toHaveText(['Applied Science > Engineering']);

        // The links in the side column: the category's page (Fields).
        await category.click();
        await expect(page).toHaveURL(addressPattern(`/index.php/${SERVER}/en/preprints/category/eng`));
        await expect(page.getByRole('heading', {level: 1})).toContainText('Engineering');

        // An article with little in it (Rule 6).
        await landing.goto(harbour.submissionId);
        await expect(landing.breadcrumb()).toHaveText('Home / Preprints');
        await expect(landing.contributors().locator('.name')).toHaveText(['Alex Author']);
        await expect(landing.mainSection('Abstract')).toContainText(`Seeded abstract for ${tag}b.`);
        await expect.poll(() => landing.visibleHeadings()).toEqual(['Harbour Notes', 'Abstract', 'Posted']);

        // Control: none of the four parts the first preprint showed through
        // the same locators (Rule 6).
        await expect(landing.keywords()).toHaveCount(0);
        await expect(landing.references().block).toHaveCount(0);
        await expect(landing.sideItem('Categories')).toHaveCount(0);
        await expect(landing.coverImage()).toHaveCount(0);
    });

    test('S2: opening each galley', async ({page, opsApi, baseURL}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const {author} = await seedServer(opsApi, tag, {
            doiPrefix: '10.1234',
            plugins: CSL_ON,
            components: {'Field Notes': {metadata: 'document'}},
        });
        const tidal = await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            subtitle: 'A field study',
            galleys: [
                {label: 'PDF', file: 'preprint.pdf', urlPath: 'pdf'},
                {label: 'HTML', file: 'preprint.html', genre: 'Field Notes'},
                {label: 'Remote', urlRemote: REMOTE_URL},
                {label: 'Data', file: 'not-an-image.txt', genre: 'Data Set'},
            ],
            published: true,
        });
        const harbour = await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: author,
            title: 'Harbour Currents',
            urlPath: 'harbour-currents',
            galleys: [{label: 'PDF', file: 'preprint.pdf'}],
            published: true,
        });
        const landing = landingOf(page, tag);
        const reader = new GalleyReaderPage(page);
        const id = tidal.submissionId;
        const articleUrl = landing.urlPattern(id);

        // The two lists: in the saved order, no heading the eye sees, the two
        // a screen reader reads; "PDF" by its URL Path, "HTML" by its number
        // (Rules 10, 10b).
        await landing.goto(id);
        await expect(landing.galleyLinks()).toHaveText(['PDF', 'HTML', 'Remote']);
        await expect(landing.additionalFileLinks()).toHaveText(['Data']);
        await expect(landing.galleyListHeadings()).toHaveText([TEXT.downloadsHeading, TEXT.additionalFilesHeading]);
        await expect(landing.galleyListHeading()).toHaveText(TEXT.downloadsHeading);
        await expect(landing.additionalFilesHeading()).toHaveText(TEXT.additionalFilesHeading);
        await expect(landing.galleyLink('PDF')).toHaveAttribute('href', addressPattern(landing.url(id), '/pdf'));
        await expect(landing.galleyLink('HTML')).toHaveAttribute('href', addressPattern(landing.url(id), '/\\d+'));

        // The "DOI:" line: the DOI as its full address, a link to it (Fields).
        await expect(landing.doiLine().locator('h2.label')).toHaveText('DOI:');
        await expect(landing.doiLink()).toHaveText(/^\s*https:\/\/doi\.org\/10\.1234\/\S+\s*$/);
        const doiAddress = await textOf(landing.doiLink());
        await expect(landing.doiLink()).toHaveAttribute('href', doiAddress);

        // The citation of an article with a DOI: "APA" has the DOI where the
        // address would stand; "Vancouver" has the address (Rule 15).
        const address = `${baseURL}${landing.url(id)}`;
        await expect(landing.citation()).toContainText('Tidal Patterns: A field study');
        await expect(landing.citation()).toContainText(doiAddress);
        await expect(landing.citation()).not.toContainText(address);
        expect(await citeAs(landing, 'Vancouver')).toContain(address);

        // The PDF reader (Fields, the PDF reader page; Rules 11, 12).
        await landing.openGalley('PDF');
        await reader.expectLoaded();
        await expect(page).toHaveURL(addressPattern(landing.url(id), '/pdf'));
        await expect(reader.returnLink()).toBeVisible();
        await expect(reader.returnLink().locator(':scope > :not(.pkp_screen_reader)')).toHaveCount(0);
        await expect(reader.titleLink()).toHaveText('Tidal Patterns');
        await expect(reader.downloadLink().locator('.label')).toHaveText(TEXT.download);
        await expect(reader.downloadLinkName()).toHaveText(TEXT.downloadPdf);
        await expect.poll(() => reader.pdfPageCount(), {timeout: 30_000}).toBeGreaterThan(0);
        for (const control of ['pageNumber', 'scaleSelect', 'viewFindButton', 'printButton']) {
            await expect(reader.pdfControl(control)).toBeVisible();
        }
        await expect(page).toHaveTitle(TEXT.pdfTitle('Tidal Patterns'));
        expect(await reader.download()).toBe('preprint.pdf');
        await reader.titleLink().click();
        await expect(page).toHaveURL(articleUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await page.goBack();
        await reader.expectLoaded();
        await reader.returnLink().click();
        await expect(page).toHaveURL(articleUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns');

        // The HTML galley downloads and the browser stays (OPS4; Rule 11).
        const html = await landing.downloadGalley('HTML');
        expect(html).toMatchObject({name: 'preprint.html', stayed: true});
        await expect(page).toHaveURL(articleUrl);

        // A file with no reader: "Data" downloads too (Rule 11).
        const data = await landing.downloadGalley('Data');
        expect(data).toMatchObject({name: 'not-an-image.txt', stayed: true});
        await expect(page).toHaveURL(articleUrl);

        // The remote galley: its address, answered here in the browser (Rule 11).
        await page.context().route('https://example.org/**', (route) =>
            route.fulfill({status: 200, contentType: 'text/html', body: '<html><body>remote copy</body></html>'})
        );
        await landing.openGalley('Remote');
        await expect(page).toHaveURL(REMOTE_URL);

        // No such galley (Rule 13b).
        await expectNotFoundPage(page, landing.url(id, {galley: 'nosuchgalley'}));

        // An article's URL Path: the number lands on it; typed in capitals it
        // is not found (Rules 1, 1a).
        await landing.goto(harbour.submissionId);
        await expect(page).toHaveURL(landing.urlPattern('harbour-currents'));
        await expect(landing.title()).toHaveText('Harbour Currents');
        await expectNotFoundPage(page, landing.url('HARBOUR-CURRENTS'));

        // Control: a preprint with no URL Path stays at its number (Rule 1).
        await landing.goto(id);
        await expect(page).toHaveURL(articleUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns');
    });

    test('S3: an older version beside the current one', async ({page, asUser, opsApi, appContext, baseURL}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const {manager, author} = await seedServer(opsApi, tag, {plugins: CSL_ON});
        const {result: submission, day: firstDay} = await dated(() => opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            galleys: [
                {label: 'PDF', file: 'preprint.pdf'},
                {label: 'Print', file: 'preprint.pdf', urlPath: 'print'},
            ],
            published: true,
        }));
        const id = submission.submissionId;
        const printNumber = submission.galleys.find((g) => g.label === 'Print').id;

        // The given: the second version, made, retitled and posted on screen.
        const {page: managerPage, workflow} = await workflowAs(asUser, appContext, manager, tag);
        await workflow.gotoEditorial(id);
        await workflow.selectPage('Title & Abstract');
        await createNewVersion(managerPage);
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectVersion(2);
        await workflow.saveTitle('Tidal Patterns Revised');
        const {day: secondDay} = await dated(() => postPreprint(managerPage));

        // The current version's page (Rules 7, 8, 9, 15).
        const landing = landingOf(page, tag);
        const articleUrl = landing.urlPattern(id);
        await landing.goto(id);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        await expect(landing.publishedValue()).toHaveText(new RegExp(`^\\s*${firstDay} — Updated on ${secondDay}\\s*$`));
        const [first, second] = (await textOf(landing.publishedValue())).split(' — Updated on ');
        const olderName = `${first} (1)`;
        const currentName = `${second} (2)`;
        await expect(landing.versionEntries()).toHaveText([currentName, olderName]);
        await expect(landing.versionEntries().first().getByRole('link')).toHaveCount(0);
        await expect(landing.versionLink(olderName)).toHaveCount(1);
        await expect(landing.labelLineParts()).toHaveText(['Preprint', '/', 'Version 2']);
        await expect(landing.citationHeading()).toHaveText(TEXT.howToCite);
        await expect(landing.citation()).toContainText('Tidal Patterns Revised');
        const currentPdfNumber = (await landing.galleyLink('PDF').getAttribute('href') || '').split('/').pop() || '';
        expect(currentPdfNumber).toMatch(/^\d+$/);

        // Control: no outdated notice at the article's address (Rule 5).
        await expect(landing.notices()).toHaveCount(0);

        // The older version's page (Rules 2, 5, 8, 9, 10b, 15).
        await landing.versionLink(olderName).click();
        await expect(page).toHaveURL(addressPattern(landing.url(id), '/version/\\d+'));
        const olderPath = new URL(page.url()).pathname;
        const olderVersion = olderPath.split('/').pop();
        await expect(landing.notices()).toHaveText([TEXT.outdated(first)]);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await expect(landing.versionEntries()).toHaveText([currentName, olderName]);
        await expect(landing.versionEntries().nth(1).getByRole('link')).toHaveCount(0);
        await expect(landing.versionLink(currentName)).toHaveAttribute('href', articleUrl);
        await expect(landing.labelLineParts()).toHaveText(['Preprint', '/', 'Version 1']);
        await expect(landing.galleyLink('PDF')).toHaveAttribute('href', new RegExp(`^${escapeRe(`${baseURL}${olderPath}`)}/\\d+$`));
        const olderPdfNumber = (await landing.galleyLink('PDF').getAttribute('href') || '').split('/').pop() || '';
        await expect(landing.citation()).toContainText('Tidal Patterns');
        await expect(landing.citation()).not.toContainText('Revised');
        await expect(landing.citation()).toContainText(`${baseURL}${landing.url(id)}`);
        await expect(landing.citation()).not.toContainText('/version/');

        // "most recent version" (Rule 5).
        await landing.noticeLink('most recent version').click();
        await expect(page).toHaveURL(articleUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');

        // The older version's PDF reader: its title, the notice between the
        // bar and the viewer, the arrow to the article's address (Rule 12;
        // Fields, the PDF reader page).
        await page.goBack();
        await expect(page).toHaveURL(addressPattern(olderPath));
        await landing.openGalley('PDF');
        const reader = new GalleyReaderPage(page);
        await reader.expectLoaded();
        await expect(reader.titleLink()).toHaveText('Tidal Patterns');
        await expect(reader.notice()).toHaveText(TEXT.outdated(first));
        const place = await reader.noticePlacement();
        expect(place.noticeTop).toBeGreaterThanOrEqual(place.barBottom - 1);
        expect(place.viewerTop).toBeGreaterThanOrEqual(place.noticeBottom - 1);
        await reader.returnLink().click();
        await expect(page).toHaveURL(articleUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');

        // The older version's document: shown, and "Download" told apart by
        // its address, the file being both versions' (Rule 12).
        await page.goto(olderPath);
        await expect(landing.notices()).toHaveText([TEXT.outdated(first)]);
        await landing.openGalley('PDF');
        await reader.expectLoaded();
        await expect(reader.titleLink()).toHaveText('Tidal Patterns');
        await expect.poll(() => reader.pdfPageCount(), {timeout: 30_000}).toBeGreaterThan(0);
        await expect(reader.downloadLink()).toHaveAttribute('href', new RegExp(`/version/${olderVersion}/`));
        expect(await reader.download()).toBe('preprint.pdf');

        // An older galley without the version part: "PDF"'s number opens the
        // article's page, "Print"'s, which has a URL Path, is not found
        // (Rule 13a).
        await page.goto(landing.url(id, {galley: olderPdfNumber}));
        await expect(page).toHaveURL(articleUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        await expect(landing.notices()).toHaveCount(0);
        await expectNotFoundPage(page, landing.url(id, {galley: printNumber}));

        // A current galley after the older version's address (Rule 13a).
        await page.goto(`${olderPath}/${currentPdfNumber}`);
        await expect(page).toHaveURL(articleUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        await expect(landing.notices()).toHaveCount(0);

        // A version that does not exist (Rule 2).
        await expectNotFoundPage(page, landing.url(id, {version: 999999}));

        // The home page's summary (Fields, the article summary).
        const summaries = await openHome(page, tag);
        await expectDetails(summaries, 'Tidal Patterns Revised', / - Versions: 2$/);
    });

    test('S4: an unpublished preprint: the preview, and "404 Not Found" for everyone else', async ({page, asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s4', testInfo);
        const urlPath = `tidal-draft-${tag}`;
        const draft = await opsApi.createSubmission({
            tag,
            context: SERVER,
            submitter: AUTHOR,
            title: 'Tidal Draft',
            urlPath,
            participants: [{username: 'sectioneditor.ana', role: 'sectionEditor'}],
        });
        const id = draft.submissionId;
        const visitorView = landingOf(page, SERVER, 'en');

        // The visitor, and the Reader signed in (Rule 3; Actors row 2).
        const readerPage = await (await asUser('reader.rosa')).newPage();
        for (const somebody of [page, readerPage]) {
            await expectNotFoundPage(somebody, visitorView.url(id));
            await expectNotFoundPage(somebody, visitorView.url(urlPath));
            await expectNotFoundPage(somebody, visitorView.url('no-such-article'));
        }

        /** The preview of "Tidal Draft" is on screen, under its notice alone. */
        const expectPreview = async (view) => {
            await expect(view.title()).toHaveText('Tidal Draft');
            await expect(view.notices()).toHaveText([TEXT.preview]);
        };

        // The Manager's "Preview" (Rule 4; Actors row 2).
        const {page: managerPage, workflow} = await workflowAs(asUser, appContext, 'manager.maya', SERVER);
        await workflow.gotoEditorial(id);
        const preview = await previewFromHeader(workflow, SERVER, 'en');
        await expectPreview(preview);
        await expect(preview.mainSection('Abstract')).toContainText(`Seeded abstract for ${tag}.`);
        await expect(preview.publishedLine()).toHaveCount(0);
        await expect(preview.versionsPart()).toHaveCount(0);
        await expect(preview.labelLineParts()).toHaveText(['Preprint', '/', 'Version 1']);

        // Control: an address the visitor and the Reader were refused, the
        // URL Path one (Rules 1a, 3, 4).
        const pathAddress = new RegExp(`/index\\.php/${SERVER}(/en)?/preprint/view/${urlPath}$`);
        await expect(managerPage).toHaveURL(pathAddress);

        // "View submission": the workflow on its current stage (Rule 4a).
        await preview.noticeLink('View submission').click();
        await workflow.expectOpen(id);
        await workflow.expectStage('Production');
        await workflow.expectSelected('Production');

        // The URL Path before publication: a preprint never posted is at it
        // already, and its number forwards there (Rule 1a).
        await preview.goto(id);
        await expect(managerPage).toHaveURL(pathAddress);
        await expectPreview(preview);

        // The assigned Section Editor: the same preview, and the workflow
        // from its notice (Actors row 2; Rule 4a).
        const {workflow: assigned} = await workflowAs(asUser, appContext, 'sectioneditor.ana', SERVER);
        await assigned.gotoEditorial(id);
        const assignedView = await previewFromHeader(assigned, SERVER, 'en');
        await expectPreview(assignedView);
        await assignedView.noticeLink('View submission').click();
        await assigned.expectOpen(id);
        await expect(assigned.headerButton('Preview')).toBeVisible({timeout: 30_000});

        // The Author: no "Preview" in the workflow "View" opens (the two
        // above, read the same way, had it), and the same preview at the
        // typed address; "View submission" is left alone (A5; Actors row 2;
        // Rule 4). The row is told by its ID cell. The Author's panel lands on
        // "Title & Abstract", which the seeded server's section, with no
        // abstract word limit stored, answers with an "Error" window over the
        // panel: `openPanelSettled()` waits for that answer and presses "OK",
        // or the reads below find no panel behind the window.
        const {page: authorPage, workflow: authorFrame} = await workflowAs(asUser, appContext, AUTHOR, SERVER);
        const mySubmissions = new MySubmissionsPage(authorPage, SERVER);
        await mySubmissions.goto();
        await mySubmissions.searchFor(String(id));
        const row = mySubmissions.row('Tidal Draft').filter({has: authorPage.getByRole('cell', {name: String(id), exact: true})});
        await expect(row).toHaveCount(1, {timeout: 30_000});
        await mySubmissions.openPanelSettled(() => mySubmissions.viewButton(row).click());
        await authorFrame.expectOpen(id);
        await authorFrame.expectVersionLoaded();
        await expect(authorFrame.headerButton('Library')).toBeVisible({timeout: 30_000});
        await expect(authorFrame.headerButton('Preview')).toHaveCount(0);
        const authorView = landingOf(authorPage, SERVER, 'en');
        await authorView.goto(id);
        await expectPreview(authorView);

        // The unassigned Section Editor: the same preview at the typed
        // address (A5; Actors row 2; Rule 4).
        const unassignedView = landingOf(await (await asUser('sectioneditor.omar')).newPage(), SERVER, 'en');
        await unassignedView.goto(id);
        await expectPreview(unassignedView);
    });

    test('S5: a server closed to visitors', async ({page, asUser, opsApi}, testInfo) => {
        test.setTimeout(240_000);
        const servers = [];
        for (const [suffix, keys] of [
            ['d', {context: {enabled: false}}],
            ['r', {restrictSiteAccess: true}],
        ]) {
            const tag = makeTag(`s5${suffix}`, testInfo);
            const reader = `${tag}rd`;
            const {author} = await seedServer(opsApi, tag, {...keys, extra: [user(reader, 'Rhea', 'Reader', ['reader'])]});
            const submission = await opsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: 'Tidal Patterns',
                galleys: [{label: 'PDF', file: 'preprint.pdf', urlPath: 'pdf'}],
                published: true,
            });
            servers.push({tag, reader, id: submission.submissionId});
        }

        for (const server of servers) {
            // The visitor: the preprint's address and its galley's address
            // "/pdf" each end on the Login page (Actors, opening paragraph;
            // Rule 10b).
            const visitorView = landingOf(page, server.tag);
            await expectLoginPage(page, visitorView.url(server.id));
            await expectLoginPage(page, visitorView.url(server.id, {galley: 'pdf'}));

            // Its Reader, signed in: the page headed "Tidal Patterns"; "PDF"
            // opens the PDF reader page (Actors, opening paragraph; Rule 11).
            // Control: at the address that sent the visitor to Login.
            const readerPage = await (await asUser(server.reader)).newPage();
            const landing = landingOf(readerPage, server.tag);
            await landing.goto(server.id);
            await expect(readerPage).toHaveURL(landing.urlPattern(server.id));
            await expect(landing.title()).toHaveText('Tidal Patterns');
            await landing.openGalley('PDF');
            const reader = new GalleyReaderPage(readerPage);
            await reader.expectLoaded();
            await expect(readerPage).toHaveURL(landing.urlPattern(server.id, {galley: 'pdf'}));
            await expect(reader.titleLink()).toHaveText('Tidal Patterns');
        }
    });

    test('S6: "How to Cite": another format, a download and the settings window', async ({page, asUser, opsApi, appContext, pkpMail, baseURL}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const spare = `${tag}x`;
        const {manager, author} = await seedServer(opsApi, tag, {
            context: {name: 'Coastal Preprints'},
            plugins: CSL_ON,
            extra: [user(spare, 'Xena', 'Spare', ['author'])],
        });
        const tidal = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns in Coastal Waters',
            subtitle: 'A field study',
            published: true,
        });
        const harbour = await opsApi.createSubmission({tag: `${tag}h`, context: tag, submitter: author, title: 'Harbour Currents'});
        const control = await opsApi.createSubmission({tag: `${tag}c`, context: tag, submitter: spare, title: `Control ${tag}`});
        const id = tidal.submissionId;
        const landing = landingOf(page, tag);

        // The citation (Fields, "How to Cite"; Rule 15).
        await landing.goto(id);
        await expect(landing.citationHeading()).toHaveText(TEXT.howToCite);
        const apa = await textOf(landing.citation());
        expect(apa).toContain('Tidal Patterns in Coastal Waters: A field study');
        expect(apa).toContain('In Coastal Preprints');
        expect(apa).toContain(`${baseURL}${landing.url(id)}`);

        // "More Citation Formats": the eleven formats, "Download Citation"
        // with its two; pressed again, the list closes (Rule 15a).
        await landing.expectFormatsButton();
        await landing.openFormats();
        await expect(landing.formatLinks()).toHaveText(FORMATS);
        await expect(landing.downloadCitationLabel()).toHaveText(TEXT.downloadCitation);
        await expect(landing.downloadFormatLinks()).toHaveText(DOWNLOADS);
        await landing.closeFormats();

        // Another format, in place; a reload shows APA again (Rule 15a).
        const addressBefore = page.url();
        const ieee = await citeAs(landing, 'IEEE');
        expect(ieee).toContain('Tidal Patterns in Coastal Waters');
        await expect(landing.formatsList()).toBeHidden();
        await expect(landing.formatsButton()).toHaveAttribute('aria-expanded', 'false');
        expect(page.url()).toBe(addressBefore);
        await landing.reload();
        await expectCitation(landing, apa);

        // A download: the two files, named without the subtitle (A8; Rule 15b).
        expect((await downloadAs(landing, 'BibTeX')).name).toBe('Tidal+Patterns+in+Coastal+Waters.bib');
        expect((await downloadAs(landing, RIS)).name).toBe('Tidal+Patterns+in+Coastal+Waters.ris');

        // The preview of an article not yet published (Rule 15c).
        const {page: managerPage, workflow} = await workflowAs(asUser, appContext, manager, tag);
        const dialogs = recordBrowserDialogs(managerPage);
        await workflow.gotoEditorial(harbour.submissionId);
        const preview = await previewFromHeader(workflow, tag);
        await expect(preview.title()).toHaveText('Harbour Currents');
        await expect(previewNotice(preview)).toHaveCount(1);
        expect(await citeAs(preview, 'IEEE')).toContain('Harbour Currents');
        expect((await downloadAs(preview, 'BibTeX')).name).toBe('Harbour+Currents.bib');

        // No email: bounded by a discussion opened with the spare account,
        // whose email reaches the spare; its opener gets none (Side effects; A8).
        const discussion = `Control ${tag}`;
        const discussions = new DiscussionList(managerPage, tag, {heading: 'Discussions'});
        await discussions.gotoEditorial(control.submissionId, 'workflow_5');
        await discussions.addDiscussion({subject: discussion, message: `Control message ${tag}.`, tick: ['Xena Spare']});
        await pkpMail.expectNone({to: mailOf(author), afterControl: {to: mailOf(spare), subject: discussion}});
        expect(await pkpMail.count({to: mailOf(manager)})).toBe(0);

        // The settings window as it first opens (Fields; Settings bullet 5).
        const csl = new CitationStyleSettings(managerPage, tag);
        await csl.openPlugins();
        await csl.openSettings();
        await expect(csl.primaryRadios()).toHaveCount(FORMATS.length);
        await expect(csl.checkedPrimaryRadios()).toHaveCount(0);
        await expect(csl.additionalBoxes()).toHaveCount(FORMATS.length);
        await expect(csl.checkedAdditionalBoxes()).toHaveCount(FORMATS.length);
        await expect(csl.downloadBoxes()).toHaveCount(DOWNLOADS.length);
        await expect(csl.checkedDownloadBoxes()).toHaveCount(DOWNLOADS.length);
        await expect(csl.publisherLocationBox()).toHaveValue('');
        await expectRoles(csl, AUTHORS, ['Author'], ['Author']);

        /** Open the window again: every format offered, none chosen. */
        const expectNoneChosen = async () => {
            await csl.openSettings();
            await expect(csl.primaryRadios()).toHaveCount(FORMATS.length);
            await expect(csl.checkedPrimaryRadios()).toHaveCount(0);
        };

        // "Cancel" closes without a question and stores nothing (Fields).
        await csl.primaryRadio('IEEE').check();
        const askedBeforeCancel = dialogs.messages.length;
        await csl.cancelControl().click();
        await csl.expectClosed();
        expect(dialogs.messages.slice(askedBeforeCancel)).toEqual([]);
        await expectNoneChosen();

        // "Close" after a change asks; confirmed, nothing is stored (Fields).
        await csl.primaryRadio('IEEE').check();
        const askedBeforeClose = dialogs.messages.length;
        await csl.closeButton().click();
        await expect.poll(() => dialogs.messages.slice(askedBeforeClose)).toEqual([TEXT.formChanged]);
        await csl.expectClosed();
        await expectNoneChosen();

        // "OK" (Fields; Side effects).
        await csl.primaryRadio('IEEE').check();
        for (const name of FORMATS) {
            await csl.additionalBox(name).setChecked(name === 'MLA');
        }
        await csl.downloadBox(RIS).uncheck();
        await csl.publisherLocationBox().fill('London, U.K.');
        const saved = await csl.noticeDuring(TEXT.saved, () => csl.save());
        expect(saved.ok(), `settings save answered ${saved.status()}`).toBe(true);

        // The visitor's page after "OK": the IEEE text noted, now with the
        // place in it; "MLA" and "BibTeX" alone (Rule 16).
        await landing.reload();
        await expect(landing.citation()).toContainText('London, U.K.');
        const ieeePlaced = await textOf(landing.citation());
        expect(ieeePlaced.replace(/London, U\.K\.,\s*/, '')).toBe(ieee);
        await landing.openFormats();
        await expect(landing.formatLinks()).toHaveText(['MLA']);
        await expect(landing.downloadCitationLabel()).toHaveText(TEXT.downloadCitation);
        await expect(landing.downloadFormatLinks()).toHaveText(['BibTeX']);

        // "Publisher Location" in the download (Rule 16).
        const bib = await landing.downloadCitation('BibTeX');
        expect(bib.name).toBe('Tidal+Patterns+in+Coastal+Waters.bib');
        expect(bib.text).toContain('London, U.K.');

        // Switching the plugin off (Settings bullet 4; Fields).
        await csl.openPlugins();
        await expect(csl.enabledBox()).toBeChecked();
        await expect(csl.arrow()).toHaveCount(1);
        const question = await csl.noticeDuring(TEXT.pluginDisabled(CSL), () => csl.setEnabled(false));
        expect(question).toContain(TEXT.disableQuestion);
        await expect(csl.enabledBox()).not.toBeChecked();
        await expect(csl.arrow()).toHaveCount(0);
        await expect(csl.settingsLink()).toHaveCount(0);
        await landing.reload();
        await expect(landing.mainSection('Abstract')).toBeVisible();
        await expect(landing.citationBlock()).toHaveCount(0);

        // Switching it on again (Settings bullet 4).
        await csl.noticeDuring(TEXT.pluginEnabled(CSL), () => csl.setEnabled(true));
        await expect(csl.enabledBox()).toBeChecked();
        await landing.reload();
        await expectCitation(landing, ieeePlaced);

        // Control: "MLA" alone still, the settings kept (Settings bullet 4).
        await landing.openFormats();
        await expect(landing.formatLinks()).toHaveText(['MLA']);
    });

    test('S7: the PDF viewer switched off, and the downloads chart', async ({page, asUser, opsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        const {manager, author} = await seedServer(opsApi, tag, {
            plugins: {pdfjsviewerplugin: {enabled: false}},
            themeOptions: {displayStats: 'bar'},
        });
        const [yesterday, dayBefore, monthBefore] = [utcDay(1), utcDay(2), utcDay(35)];
        const tidal = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            galleys: [{label: 'PDF', file: 'preprint.pdf'}],
            published: true,
        });
        const harbour = await opsApi.createSubmission({
            tag: `${tag}h`,
            context: tag,
            submitter: author,
            title: 'Harbour Currents',
            datePublished: '2024-03-05',
            galleys: [
                {label: 'PDF', file: 'preprint.pdf'},
                {label: 'Word', file: 'preprint.docx'},
            ],
            published: true,
            usage: [{date: yesterday, fileViews: [3, 2]}],
        });
        const kelp = await opsApi.createSubmission({
            tag: `${tag}k`,
            context: tag,
            submitter: author,
            title: 'Kelp Forests',
            galleys: [
                {label: 'PDF', file: 'preprint.pdf'},
                {label: 'Data', file: 'not-an-image.txt', genre: 'Data Set'},
            ],
            published: true,
            usage: [
                {date: dayBefore, fileViews: [2, 1]},
                {date: monthBefore, fileViews: [1]},
            ],
        });
        const seeded = await opsApi.createSubmission({
            tag: `${tag}p`,
            context: SERVER,
            submitter: AUTHOR,
            title: 'Tidal Patterns in Coastal Waters',
            published: true,
        });
        const landing = landingOf(page, tag);
        const look = new PublicLook(page, tag);

        // "PDF" with the viewer off downloads (Settings bullet 1; Rule 11).
        await landing.goto(tidal.submissionId);
        expect(await landing.downloadGalley('PDF')).toMatchObject({name: 'preprint.pdf', stayed: true});
        await expect(page).toHaveURL(landing.urlPattern(tidal.submissionId));

        // The "Downloads" chart, empty, and its months (A3; Rules 17, 17a).
        await expect(landing.mainSection('Downloads')).toHaveCount(1);
        expect(monthsWithBar(await readChart(look))).toEqual([]);

        // Counted downloads: the same twelve months on a preprint of 2024,
        // one bar, of yesterday's month (Rules 17a, 17b).
        await landing.goto(harbour.submissionId);
        await expect(landing.title()).toHaveText('Harbour Currents');
        const counted = await readChart(look);
        const month = monthName(yesterday);
        expect(monthsWithBar(counted)).toEqual([month]);
        expect(await look.pointAtMonth(counted.months.indexOf(month))).toEqual({title: month, lines: ['All Downloads: 5']});

        // The preprint summary's count (Side effects; Fields, the summary).
        await expectDetails(await openHome(page, tag), 'Harbour Currents', /^Downloads: 5 - Submitted /);

        // The Manager's statistics: "Files" reads the bar's figure for
        // yesterday (Rule 17b).
        const stats = new StatsPage(await (await asUser(manager)).newPage(), tag, 'articles');
        await stats.goto();
        await expect(stats.heading).toHaveText('Preprints');
        await stats.pressChart('Files');
        const onDay = async (day) => Object.fromEntries(await stats.timeline())[dayLabel(day)];
        await expect.poll(() => onDay(yesterday), {timeout: 30_000}).toBe('5');

        // Downloads made before publication: counted there, in no bar of the
        // preprint's own chart (A3; Rules 17a, 17b).
        await expect.poll(() => onDay(dayBefore), {timeout: 30_000}).toBe('2');
        await landing.goto(kelp.submissionId);
        await expect(landing.title()).toHaveText('Kelp Forests');
        expect(monthsWithBar(await readChart(look))).toEqual([]);

        // The summary counts what the chart leaves out (Side effects).
        await expectDetails(await openHome(page, tag), 'Kelp Forests', /^Downloads: 4 - Submitted /);

        // Control: the seeded server shows no chart (Settings bullet 6).
        const seededLanding = landingOf(page, SERVER, 'en');
        await seededLanding.goto(seeded.submissionId);
        await expect(seededLanding.mainSection('Abstract')).toBeVisible();
        await expect(seededLanding.mainSection('Downloads')).toHaveCount(0);
        await expect(seededLanding.downloadsChart()).toHaveCount(0);
    });

    test('S8: the page in French', async ({page, opsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s8', testInfo);
        const {author} = await seedServer(opsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
        });
        const tidal = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            locale: 'en',
            title: {en: 'Tidal Patterns', fr_CA: 'Motifs des marées'},
            abstract: {en: 'How tides move.', fr_CA: 'Comment bougent les marées.'},
            keywords: {en: ['tide'], fr_CA: ['marée']},
            galleys: [
                {label: 'PDF', locale: 'en', file: 'preprint.pdf'},
                {label: 'HTML', locale: 'fr_CA', file: 'preprint.html'},
            ],
            published: true,
        });
        await opsApi.createSubmission({
            tag: `${tag}n`,
            context: tag,
            submitter: author,
            locale: 'en',
            title: {en: 'Harbour Notes'},
            abstract: {en: 'Notes from the harbour.'},
            keywords: {en: ['harbour']},
            published: true,
        });
        const id = tidal.submissionId;
        const english = landingOf(page, tag, 'en');
        const french = landingOf(page, tag, 'fr_CA');

        // The English page (Rules 10, 10a, 21).
        await english.goto(id);
        await expect(english.title()).toHaveText('Tidal Patterns');
        await expect(english.keywords()).toHaveText('Keywords: tide');
        await expect(english.mainSection('Abstract')).toContainText('How tides move.');
        await expect(english.galleyLinks()).toHaveText(['PDF', 'HTML (French (Canada))']);

        // The French page; its keywords' label is OPS7's (Rules 10, 10a, 21).
        await french.goto(id);
        await expect(french.title()).toHaveText('Motifs des marées');
        await expect(french.mainSection('Résumé')).toContainText('Comment bougent les marées.');
        await expect(french.mainSection('Résumé')).not.toContainText('How tides move.');
        await expect(french.labelLineParts()).toHaveText(['Prépublication', '/', 'Version 1']);
        await expect(french.galleyLinks()).toHaveText(['PDF (anglais)', 'HTML']);

        // An article with no French keywords: the French home page lists it
        // with its own, the other with the French one (Fields, the summary).
        await page.goto(`/index.php/${tag}/fr_CA`);
        const summaries = new ArticleSummaries(page);
        await expect(summaries.keywords('Harbour Notes')).toHaveText(['harbour']);
        await expect(summaries.keywords('Motifs des marées')).toHaveText(['marée']);

        // Control: the English address again (Rule 21).
        await english.goto(id);
        await expect(english.title()).toHaveText('Tidal Patterns');
        await expect(english.galleyLinks()).toHaveText(['PDF', 'HTML (French (Canada))']);
    });

    test('S10: the preprint summary on a preprint server\'s lists', async ({page, opsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s10', testInfo);
        const {author} = await seedServer(opsApi, tag, {categories: [{path: 'oceans', title: 'Oceans'}]});
        const {result: submission, day} = await dated(() => opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            subtitle: 'A field study',
            coverImage: {file: 'profile-image-400.png'},
            keywords: ['tide', 'current'],
            categories: ['oceans'],
            galleys: [{label: 'PDF', file: 'preprint.pdf'}],
            published: true,
        }));
        const id = submission.submissionId;
        const landing = landingOf(page, tag);

        /** The summary's parts, on "Latest preprints" and on "Archives" (its details line ends at the date). */
        const expectFullSummary = async (summaries) => {
            await expect(summaries.summary('Tidal Patterns')).toHaveCount(1);
            await expect(summaries.coverImage('Tidal Patterns')).toBeVisible();
            await expect(summaries.coverLink('Tidal Patterns')).toHaveAttribute('href', landing.urlPattern(id));
            await expect(summaries.titleLink('Tidal Patterns')).toHaveText(/^\s*Tidal Patterns\s+A field study\s*$/);
            await expect(summaries.subtitle('Tidal Patterns')).toHaveText('A field study');
            await expect(summaries.authors('Tidal Patterns')).toContainText('Ada Author');
            await expect(summaries.keywords('Tidal Patterns')).toHaveText(['tide', 'current']);
            await expectDetails(summaries, 'Tidal Patterns', new RegExp(`^Downloads: 0 - Submitted ${day} - Posted ${day}$`));
            await expect(summaries.galleyLinks('Tidal Patterns')).toHaveText(['PDF']);
        };

        // "Latest preprints" (OPS6; Fields, the article summary; Rule 22;
        // Side effects).
        const home = await openHome(page, tag);
        await expectFullSummary(home);

        // Control: no " - Versions:" part (S3 reads it; Fields).
        await expect(home.details('Tidal Patterns')).not.toContainText('Versions');
        await home.titleLink('Tidal Patterns').click();
        await expect(page).toHaveURL(landing.urlPattern(id));
        await expect(landing.title()).toHaveText('Tidal Patterns');

        // "Archives" in the main menu (Fields, the article summary).
        await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Archives', exact: true}).click();
        await expect(page.getByRole('heading', {level: 1})).toHaveText('Archives');
        await expectFullSummary(new ArticleSummaries(page));

        // A category page: listed, with no galley link (the lists above, read
        // the same way, had "PDF") (Rule 22).
        await landing.goto(id);
        await landing.sideValue('Categories').getByRole('link', {name: 'Oceans', exact: true}).click();
        await expect(page).toHaveURL(addressPattern(`/index.php/${tag}/preprints/category/oceans`));
        const category = new ArticleSummaries(page);
        await expect(category.titleLink('Tidal Patterns')).toBeVisible();
        await expect(category.galleyLinks('Tidal Patterns')).toHaveCount(0);
        await expect(category.summary('Tidal Patterns').locator('a.obj_galley_link')).toHaveCount(0);
    });

    test('S11: a new version posted on another day than the first', async ({page, asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s11', testInfo);
        const {manager, author} = await seedServer(opsApi, tag, {plugins: CSL_ON});
        const submission = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            urlPath: 'tidal-patterns',
            keywords: ['tide'],
            datePublished: '2024-03-01',
            published: true,
        });
        const id = submission.submissionId;

        // The given: version 2, made on screen, not posted, with its own
        // title, keyword and URL Path and no date.
        const {page: managerPage, workflow, screen} = await workflowAs(asUser, appContext, manager, tag);
        await workflow.gotoEditorial(id);
        await workflow.selectPage('Title & Abstract');
        await createNewVersion(managerPage);
        await workflow.expectVersion(2);
        await workflow.selectPage('Title & Abstract');
        await workflow.saveTitle('Tidal Patterns Revised');
        await workflow.selectPage('Metadata');
        const keywords = keywordsField(managerPage);
        await keywords.getByRole('button', {name: 'Remove tide'}).click();
        const keywordBox = keywords.getByRole('combobox', {name: 'Keywords'});
        await keywordBox.fill('current');
        await keywordBox.press('Enter');
        await expect(keywords.getByRole('button', {name: 'Remove current'})).toBeVisible();
        await expect(keywords.getByRole('button', {name: 'Remove tide'})).toHaveCount(0);
        await screen.save();
        await workflow.selectPage(ENTRY_PAGE);
        await expect(screen.input('issueEntry', 'datePublished')).toHaveValue('');
        await screen.input('issueEntry', 'urlPath').fill('tidal-patterns-revised');
        await screen.save();

        // The new version's preview (OPS1; Rules 4, 4a).
        const preview = landingOf(managerPage, tag);
        await previewVersion(managerPage);
        await preview.expectLoaded();
        await expect(previewNotice(preview)).toHaveCount(1);
        await expect(preview.title()).toHaveText('Tidal Patterns Revised');
        await expect(preview.publishedLine()).toHaveCount(0);
        await preview.noticeLink('View submission').click();
        await workflow.expectOpen(id);
        await workflow.expectPageHeading('Title & Abstract');

        // A date saved on the new version (Rules 4, 7, 7a).
        await workflow.expectVersion(2);
        await workflow.selectPage(ENTRY_PAGE);
        await saveDatePosted(screen, '2025-06-10');
        await previewVersion(managerPage);
        await preview.expectLoaded();
        await expect(preview.publishedLine().locator('.label')).toHaveText('Posted');
        await expect(preview.publishedValue()).toHaveText('2024-03-01 — Updated on 2025-06-10');
        await expect(preview.versionsPart()).toHaveCount(0);
        const landing = landingOf(page, tag);
        await landing.goto('tidal-patterns');
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await expect(landing.publishedValue()).toHaveText('2024-03-01');

        // The page after the publish (Rules 1a, 2, 7, 8).
        await workflow.gotoEditorial(id);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectVersion(2);
        await postPreprint(managerPage);
        const revisedUrl = landing.urlPattern('tidal-patterns-revised');
        await landing.goto('tidal-patterns');
        await expect(page).toHaveURL(revisedUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        await expect(landing.keywords()).toHaveText('Keywords: current');
        await expect(landing.publishedValue()).toHaveText('2024-03-01 — Updated on 2025-06-10');
        const versions = ['2025-06-10 (2)', '2024-03-01 (1)'];
        await expect(landing.versionEntries()).toHaveText(versions);
        await expect(landing.versionsPart().getByRole('link')).toHaveText([versions[1]]);

        // The first year in the citation (Rule 15).
        await expect(landing.citation()).toContainText('(Original work published 2024)');
        expect(await citeAs(landing, 'Chicago')).toContain('(2024) 2025');
        expect(await citeAs(landing, 'MLA')).toMatch(/Tidal Patterns Revised\W+2024\b/);

        // The older version's page (Rules 5, 14).
        await landing.versionLink(versions[1]).click();
        await expect(landing.notices()).toHaveText([TEXT.outdated('2024-03-01')]);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        await expect(landing.keywords()).toHaveText('Keywords: tide');
        await expect(page).toHaveURL(/\/version\/\d+$/);
        const olderAddress = page.url();

        // The first version unposted (A12; Rules 2, 3).
        await workflow.chooseVersion(1);
        await unpostPreprint(managerPage);
        await expectNotFoundPage(page, olderAddress);
        await landing.goto('tidal-patterns-revised');
        await expect(page).toHaveURL(revisedUrl);
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');

        // The first version posted again (Rules 2, 8).
        await workflow.expectVersion(1);
        await postPreprint(managerPage);
        await landing.goto('tidal-patterns-revised');
        await expect(landing.title()).toHaveText('Tidal Patterns Revised');
        await expect(landing.versionEntries()).toHaveText([/\(2\)\s*$/, /\(1\)\s*$/]);

        // A third version's preview lists the other two (OPS1; Rule 4).
        await workflow.gotoEditorial(id);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectVersion(2);
        await createNewVersion(managerPage);
        await workflow.expectVersion(3);
        await workflow.selectPage(ENTRY_PAGE);
        await saveDatePosted(screen, '2025-09-01');
        const previewAddress = await previewVersion(managerPage);
        await preview.expectLoaded();
        await expect(previewNotice(preview)).toHaveCount(1);
        await expect(preview.versionEntries()).toHaveText([/\(2\)\s*$/, /\(1\)\s*$/]);

        // Control: that address is not found for the visitor (Rule 3).
        await expectNotFoundPage(page, previewAddress);
    });

    test('S12: contributor roles in "How to Cite"', async ({page, asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const {manager, author} = await seedServer(opsApi, tag, {
            authorName: ['Ada', 'Quill'],
            plugins: CSL_ON,
            customRoles: [
                {key: 'fieldResearcher', level: 'author', name: 'Field Researcher', abbrev: 'FR'},
                {key: 'translator', level: 'author', name: 'Translator', abbrev: 'TR'},
            ],
        });
        const {submissionId: id} = await opsApi.createSubmission({tag, context: tag, submitter: author, title: 'Tidal Patterns'});

        // The given: the two other contributors added on screen, each with
        // their role, and the preprint posted.
        const {page: managerPage, workflow} = await workflowAs(asUser, appContext, manager, tag);
        await workflow.gotoEditorial(id);
        const contributors = new ContributorsScreen(managerPage);
        await contributors.openFromWorkflow();
        for (const [given, family, role] of [['Rosa', 'Fielder', 'Field Researcher'], ['Tomas', 'Tolkner', 'Translator']]) {
            const panel = await contributors.openAddPanel();
            await contributors.fillPerson({given, family, email: mailOf(`${tag}${given.toLowerCase()}`), country: 'Canada'});
            await panel.getByRole('radio', {name: role, exact: true}).check();
            await contributors.saveForm(panel);
            await expect(contributors.roleBadge(`${given} ${family}`, role)).toBeVisible({timeout: 30_000});
        }
        await workflow.selectPage('Title & Abstract');
        await postPreprint(managerPage);

        const csl = new CitationStyleSettings(managerPage, tag);
        const roles = ['Author', 'Field Researcher', 'Translator'];
        const pressOk = async () => {
            const saved = await csl.noticeDuring(TEXT.saved, () => csl.save());
            expect(saved.ok(), `settings save answered ${saved.status()}`).toBe(true);
        };

        // The "Contributors" lists: every role under "Authors", none under
        // "Translators"; "Translator" is ticked there too (Fields).
        await csl.openPlugins();
        await csl.openSettings();
        await expectRoles(csl, AUTHORS, roles, roles);
        await expectRoles(csl, TRANSLATORS, roles, []);
        await roleBox(csl, TRANSLATORS, 'Translator').check();
        await pressOk();

        // A translator in the citation (Rule 16).
        const landing = landingOf(page, tag);
        await landing.goto(id);
        await expect(landing.citation()).toContainText(/Quill.*Fielder.*Tidal Patterns.*Tolkner \(Trans\.\)/);
        const apa = await textOf(landing.citation());
        const ieee = await citeAs(landing, 'IEEE');
        expect(ieee).toMatch(/Quill.*Fielder/);
        expect(ieee).not.toContain('Tolkner');

        // The translator in the RIS file, apart from the authors (A8, A21;
        // Rule 16).
        const ris = (await downloadAs(landing, RIS)).text.split(/\r?\n/).map((line) => line.trim());
        expect(ris.filter((line) => /^AU\s/.test(line))).toEqual([expect.stringContaining('Quill'), expect.stringContaining('Fielder')]);
        expect(ris.filter((line) => line.includes('Tolkner'))).toHaveLength(1);

        // An emptied list comes back, and the citation stays (Rule 16).
        await csl.openSettings();
        for (const role of roles) {
            await roleBox(csl, AUTHORS, role).uncheck();
        }
        await expectRoles(csl, AUTHORS, roles, []);
        await pressOk();
        await csl.openSettings();
        await expect(roleBox(csl, AUTHORS, 'Author')).toBeChecked();
        await expect(roleBox(csl, AUTHORS, 'Field Researcher')).toBeChecked();
        await landing.reload();
        await expectCitation(landing, apa);

        // A role ticked in neither list (Rule 16).
        await roleBox(csl, AUTHORS, 'Field Researcher').uncheck();
        await expect(roleBox(csl, TRANSLATORS, 'Field Researcher')).not.toBeChecked();
        await pressOk();
        await landing.reload();
        await expect(landing.citation()).toContainText('Quill');
        await expect(landing.citation()).not.toContainText('Fielder');
        const bib = (await downloadAs(landing, 'BibTeX')).text;
        expect(bib).toContain('Quill');
        expect(bib).not.toContain('Fielder');

        // A role added after the save is ticked in neither list (Fields;
        // Rule 16).
        const rolesTab = new RolesTab(managerPage, tag, {stages: ['Production']});
        await rolesTab.goto();
        const window = await rolesTab.openCreate();
        await window.chooseLevel('Author');
        await window.nameBox().fill('Illustrator');
        await window.abbrevBox().fill('ILL');
        await window.save();
        await expect(rolesTab.row('Illustrator')).toHaveCount(1);
        await csl.openPlugins();
        await csl.openSettings();
        await expect(roleBox(csl, AUTHORS, 'Author')).toBeChecked();
        await expect(roleBox(csl, AUTHORS, 'Illustrator')).not.toBeChecked();
        await expect(roleBox(csl, TRANSLATORS, 'Illustrator')).not.toBeChecked();

        // Control: Rosa Fielder is still a contributor of the page, and the
        // citation still names the other two (Rule 16).
        await landing.reload();
        await expect(landing.contributors().locator('.name')).toHaveText(['Ada Quill', 'Rosa Fielder', 'Tomas Tolkner']);
        await expect(landing.citation()).toContainText('Quill');
        await expect(landing.citation()).toContainText('Tolkner');
    });
});
