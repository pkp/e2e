// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U20-search-engine-metadata-and-analytics.spec.js
 *
 * Search-engine metadata & analytics — OMP suite, one test per canonical
 * scenario, in the press's own words (Press Manager, a book's page at
 * `catalog/book/{id}`, the wizard's first tab "Setup", "…of the press…"):
 * S1–S8 and S10, common to the three apps, with the {OMP} bullets inline,
 * and S9 {OMP}, a chapter's page and the book's file view pages. The {OJS}
 * and {OPS} bullets (issues, galleys, a server with no Dublin Core plugin)
 * and scenario 11 {OJS} have no press end and are not run here.
 * Spec: lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - OMP3 🐞, OMP5 🐞: no page's "DC.Type" is read but the book's
 *   ("Text.Book"), and no file view page's "DC.Identifier.URI".
 * - OMP7 🐞: no URN is assigned.
 * - A1 🐞, A5 🐞, A7 🐞: no description with a quote mark or markup, no
 *   expired announcement, no "&" in an abstract.
 * - A2 🐞: S8 never reads the plugin's description on a press nor the
 *   "Check Status" paragraph; the window's first sentence only.
 * - A3 ❓: the site's own Plugins list is never opened. A4 ❓ is read where
 *   S1 and S2 state it (a press lists "Catalog", "New Releases" and its
 *   category pages).
 * - A6 🐞: S10 reads no author tag of the book submitted in French.
 * - A8 ❓: S7 reads the book page's date tags while the new version is
 *   unpublished only; once it is published they are not read.
 * - A9 ❓: no contributor has a "Preferred Public Name".
 *
 * Seeding: scenario endpoints only, as footnote s says; publicknowledge is
 * only read (S4, signed out). Every other scenario runs on its own scratch
 * presses, their paths the test's unique tag, with throwaway accounts (the
 * username twice as password): an Author (Ada Author) who submits every
 * book, a Press Manager, and in S3 two Readers. The Site Administrator of
 * S5 is the installer's `admin`, whom every scratch press enrols as a
 * manager. No key adds a second contributor or makes a second version here,
 * so S9's Ben Writer and S7's new version are the screens', as are the
 * unpublish and the second publish of S2. No test passes `plugins`: the
 * plugins are as a new press has them and S6 and S8 change them on screen;
 * "Description", "Custom Tags" and the Google Analytics number are typed on
 * their own screens. Every signed-in actor gets its own `asUser` context;
 * the visitor is a browser context with an empty storage state (patterns.md,
 * parallel lesson 8), and signs in and out itself in S3.
 *
 * A page's source is the navigation's raw answer (what "view source"
 * shows), and the sitemap is read the same way and taken apart; the
 * addresses both carry are built from the install's base URL, not the
 * worker's port, so every address is compared, and opened, by its path.
 * Every Settings › Website › "Plugins" load fires the Plugin Gallery grid's
 * server 500 (*Plugins management*'s finding), and a file page's viewer logs
 * "PDFJS is not defined" (*Monograph landing page*'s): neither is asserted
 * here, and S6, S7 and S9 read a file page's source only, never its viewer.
 * Every absence is read settled and paired with a positive control taken the
 * same way (M4, M6): a sitemap's missing entries beside the entries it
 * lists, a missing tag beside the tags the same source carries or carried
 * one step earlier. Everything here runs in the parallel `omp` project: each
 * test's settings and plugins are its own scratch press's.
 * S8 keeps the visitor's browser on the machine (stubGoogle: Google's
 * loader answered with an empty script, google-analytics.com aborted), so
 * it asserts the app's part, the source's loader and number and the
 * browser's request for the loader, and never the report to
 * google-analytics.com, which Rule 19 ties to Google's script loading.
 */
const {test: base, expect} = require('../support/fixtures.js');
const {
    SEM_TEXT: X,
    PLUGIN_IDS,
    stubGoogle,
    flat,
    sitemapPath,
    siteIndexPath,
    pathOf,
    readSitemap,
    readSitemapPair,
    readSource,
    sourceOf,
    metaContents,
    metasMatching,
    linksOf,
    expectNotFound,
    downloadFrom,
    typePrefixAndItalicWord,
    headAsBuilt,
    DistributionSettings,
    PluginRow,
    HostedContexts,
} = require('../../../../shared/playwright/pages/SearchEngineMetadataPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {PublishScreen, ReaderBook} = require('../pages/PublishSchedulePages.js');
const {SeriesPage} = require('../pages/SeriesPages.js');
const {ChapterList} = require('../pages/ChapterPages.js');

const DESCRIPTION_HELP =
    'Provide a brief description (50-300 characters) of the press which search engines can display when listing the press in search results.';
const WIZARD_FIRST_TAB = 'Setup';
const GENERATOR = /^Open Monograph Press \d+\.\d+\.\d+\.\d+$/;
const CUSTOM_TAG = '<meta name="u20-check" content="custom">';
const PDF_FORMAT = [{name: 'PDF', file: 'article.pdf'}];
/** The copyright line of S6's book in English. */
const COPYRIGHT = 'Copyright (c) 2024 Sea Letters';
/** Books (and, in S9, chapters) are given DOIs when they are published. */
const DOIS = {enableDois: true, doiPrefix: '10.1234', doiCreationTime: 'publication'};
/** S6's "Tide Tables": two PDF files, an HTML, an XML and a Markdown file, each open access, no ISBN. */
const TABLES_FORMATS = [
    {name: 'PDF', file: 'article.pdf'},
    {name: 'PDF Two', file: 'replacement.pdf'},
    {name: 'HTML', file: 'article.html'},
    {name: 'XML', file: 'article.xml'},
    {name: 'Notes', file: 'notes.md'},
];

/** The address of a book file's view page. */
const VIEW_ADDRESS = /\/catalog\/view\//;

/** A visitor's page: a second browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
        const page = await context.newPage();
        await use(page);
        await context.close();
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u20${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * A scratch press with the throwaway Author (`${tag}au`, Ada Author) and,
 * with `manager`, a Press Manager (`${tag}mg`), plus `extra` accounts and
 * context keys. Returns the createContext answer.
 */
async function seedPress(ompApi, tag, {manager = true, extra = [], ...keys} = {}) {
    return ompApi.createContext({
        tag,
        users: [
            ...(manager ? [user(`${tag}mg`, 'Mona', 'Manager', ['manager'])] : []),
            user(`${tag}au`, 'Ada', 'Author', ['author']),
            ...extra,
        ],
        ...keys,
    });
}

/** A book submitted by the press's Author; returns the createSubmission answer ({submissionId, publicationFormats, …}). */
async function seedBook(ompApi, tag, title, extra = {}) {
    return ompApi.createSubmission({
        tag: `${tag}${title.replace(/[^A-Za-z]/g, '').slice(0, 6).toLowerCase()}`,
        context: tag,
        submitter: `${tag}au`,
        title,
        ...extra,
    });
}

/** A signed-in actor's page (its own `asUser` context). */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** A press's address (path) with an optional rest. */
function at(contextPath, rest = '') {
    return `/index.php/${contextPath}${rest}`;
}

/** A book's page (path). */
function bookPath(contextPath, submissionId) {
    return at(contextPath, `/catalog/book/${submissionId}`);
}

/** A book file's view page (path): the book's, the format's and the file's numbers. */
function filePath(contextPath, submissionId, format) {
    return at(contextPath, `/catalog/view/${submissionId}/${format.id}/${format.submissionFileId}`);
}

/** A book file's download address (path), as "citation_pdf_url" names a PDF: no language in it. */
function fileDownloadPath(contextPath, submissionId, format) {
    return at(contextPath, `/catalog/download/${submissionId}/${format.id}/${format.submissionFileId}`);
}

/** A format's download link (the file's link) on a book or chapter page, by the format's name. */
function formatLink(page, name) {
    return page.locator('a.cmp_download_link').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)});
}

/** A chapter with a page of its own, by its link in the open book page's table of contents. */
function chapterLink(page, title) {
    return page.getByRole('link', {name: title, exact: true});
}

/**
 * Press a link (one match) and read the page it opens as "view source"
 * shows it: the main frame's navigation answer whose address matches.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} link
 * @param {RegExp} address
 */
async function followLink(page, link, address) {
    await expect(link).toHaveCount(1, {timeout: 30_000});
    const navigated = page.waitForResponse(
        (r) => r.request().isNavigationRequest() && r.request().frame() === page.mainFrame() && address.test(r.url()),
        {timeout: 30_000}
    );
    await link.click();
    return sourceOf(page, await navigated);
}

/** An address that names no page: "404 Not Found"; returns its source, read. */
async function readNotFound(page, address) {
    const source = await readSource(page, address);
    await expectNotFound(page, source);
    return source;
}

/** The "alternate" links of a source that name a language, as [language, path], sorted. */
function languageLinks(source) {
    return linksOf(source, 'alternate')
        .filter((l) => l.hreflang)
        .map((l) => [l.hreflang, pathOf(l.href).replace(/\/index$/, '')])
        .sort();
}

/** Open a book's workflow on its newest version's "Title & Abstract". */
async function openTitlePage(screen, submissionId) {
    await screen.gotoEditorial(submissionId);
    await screen.selectPage('Title & Abstract');
}

/** Press "Save" on an open publication page: the version's write answers and "Saved" shows. */
async function savePublicationPage(page, screen) {
    const saved = page.waitForResponse(
        (r) => r.request().method() !== 'GET' && /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname),
        {timeout: 30_000}
    );
    await screen.pageSave().click();
    expect((await saved).ok(), "the page's save").toBe(true);
    await expect(screen.primaryColumn().getByRole('status').filter({hasText: 'Saved'})).toBeVisible({timeout: 30_000});
}

test.describe('Search-engine metadata & analytics', () => {
    test("S1: A new press's sitemap", async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        await seedPress(ompApi, tag);
        const page = await actorPage(asUser, `${tag}mg`);

        // The "sitemap" link: the tab's intro under "Search Indexing"; the
        // word "sitemap" opens the press's sitemap in a new tab (Rule 1;
        // Fields, the "Search Indexing" tab).
        const form = await new DistributionSettings(page, tag).openSearchIndexing();
        await expect(form.heading).toHaveText(X.indexingTab);
        await expect(form.intro).toHaveText(X.indexingIntro);
        const popupOpened = page.waitForEvent('popup');
        await form.sitemapLink.click();
        const popup = await popupOpened;
        await popup.waitForLoadState('domcontentloaded');
        expect(pathOf(popup.url())).toBe(sitemapPath(tag));
        await expect(popup.locator('body')).toContainText('<urlset');
        await expect(page).toHaveURL(/\/management\/settings\/distribution/);

        // The sitemap: marked-up text, a list of entries, each holding one
        // address and nothing else (Rule 1).
        const sitemap = await readSitemap(visitor, sitemapPath(tag));
        expect(sitemap.status).toBe(200);
        expect(sitemap.contentType).toMatch(/xml/);
        expect(sitemap.root).toBe('urlset');
        expect(flat(sitemap.shown)).toContain(X.xmlViewer);
        expect(sitemap.entries.length).toBeGreaterThan(0);
        for (const entry of sitemap.entries) {
            expect(entry.children, `the entry ${entry.loc}`).toEqual(['loc']);
        }
        expect(sitemap.body).not.toMatch(/<lastmod|<priority|<changefreq/);

        // Its entries, in order: home, "Register", "Login", "Submissions",
        // "Editorial Masthead", "Contact", then a press's "Catalog" and "New
        // Releases" (Rules 2, 3; Fields, "What the sitemap lists"; A4).
        expect(sitemap.paths).toEqual([
            at(tag),
            at(tag, '/user/register'),
            at(tag, '/login'),
            at(tag, '/about/submissions'),
            at(tag, '/about/editorialMasthead'),
            at(tag, '/about/contact'),
            at(tag, '/catalog'),
            at(tag, '/catalog/newReleases'),
        ]);

        // Control: no "About the Press" entry, beside the About pages it
        // lists (Rule 3; Settings bullet 11).
        expect(sitemap.paths).toContain(at(tag, '/about/submissions'));
        expect(sitemap.paths).not.toContain(at(tag, '/about'));
    });

    test('S2: Published work and announcements in the sitemap', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const other = `${tag}b`;
        const context = await seedPress(ompApi, tag, {
            enableAnnouncements: true,
            announcements: [{title: 'Call for Papers'}],
            categories: [{path: 'cat-one', title: 'Cat One'}],
            series: [{path: 'sea-series', title: 'Sea Series'}],
        });
        const announcementId = context.announcements[0].id;
        const tidal = await seedBook(ompApi, tag, 'Tidal Patterns', {
            published: true,
            publicationFormats: PDF_FORMAT,
            chapters: [{title: 'Chapter One Tides', page: true}, {title: 'Chapter Two Calm'}],
        });
        const tidalId = tidal.submissionId;
        const [pdf] = tidal.publicationFormats;
        const [chapterOne, chapterTwo] = tidal.chapters;
        const chapterPath = bookPath(tag, tidalId) + `/chapter/${chapterOne.id}`;
        const draft = await seedBook(ompApi, tag, 'Draft Study', {submitted: true});
        await seedPress(ompApi, other, {manager: false});
        const elsewhere = await seedBook(ompApi, other, 'Elsewhere', {published: true});
        const screen = new PublishScreen(await actorPage(asUser, `${tag}mg`), tag);

        // Announcements: after "Login", "Announcements", then the page of
        // "Call for Papers"; that entry opens the announcement (Rule 3;
        // Settings bullet 9).
        const sitemap = await readSitemap(visitor, sitemapPath(tag));
        expect(sitemap.status).toBe(200);
        const login = sitemap.paths.indexOf(at(tag, '/login'));
        expect(login).toBeGreaterThan(0);
        expect(sitemap.paths.slice(login + 1, login + 3)).toEqual([
            at(tag, '/announcement'),
            at(tag, `/announcement/view/${announcementId}`),
        ]);
        await visitor.goto(sitemap.paths[login + 2]);
        await expect(visitor.getByRole('heading', {name: 'Call for Papers', level: 1})).toBeVisible({timeout: 30_000});

        // Published work: the book's page follows "Catalog", then one
        // chapter page, then the download address of its "PDF" file; after
        // "New Releases" the page of "Sea Series", then that of "Cat One"
        // (Rules 2, 4; Fields, "What the sitemap lists").
        const catalog = sitemap.paths.indexOf(at(tag, '/catalog'));
        expect(catalog).toBeGreaterThan(0);
        expect(sitemap.paths.slice(catalog + 1, catalog + 4)).toEqual([
            bookPath(tag, tidalId),
            chapterPath,
            fileDownloadPath(tag, tidalId, pdf),
        ]);
        const releases = sitemap.paths.indexOf(at(tag, '/catalog/newReleases'));
        expect(releases).toBeGreaterThan(catalog);
        expect(sitemap.paths.slice(releases + 1)).toEqual([at(tag, '/catalog/series/sea-series'), at(tag, '/catalog/category/cat-one')]);

        // A chapter on its own page: its entry opens the page of "Chapter
        // One Tides", the one chapter listed; "Chapter Two Calm", its box
        // unticked, has no entry (Fields, "What the sitemap lists";
        // Settings bullet 15).
        const chapterEntries = sitemap.paths.filter((p) => p.includes('/chapter/'));
        expect(chapterEntries).toEqual([chapterPath]);
        expect(sitemap.paths).not.toContain(bookPath(tag, tidalId) + `/chapter/${chapterTwo.id}`);
        await visitor.goto(chapterPath);
        await expect(visitor.getByRole('heading', {name: 'Chapter One Tides', level: 1})).toBeVisible({timeout: 30_000});
        await expect(visitor.getByRole('heading', {name: 'Chapter Two Calm'})).toHaveCount(0);

        // A series: the entry after "New Releases" opens the page headed
        // "Sea Series": its trail, the tab's title and its book-less list
        // (Fields, "What the sitemap lists"; Sections).
        const series = new SeriesPage(visitor, tag);
        await visitor.goto(sitemap.paths[releases + 1]);
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${tag}/catalog/series/sea-series$`));
        await expect(series.heading()).toHaveText('Sea Series', {timeout: 30_000});
        await expect(series.root().locator('.cmp_breadcrumbs')).toHaveText(/^\s*Home\s*\/\s*Sea Series\s*$/);
        await expect(visitor).toHaveTitle(/^Sea Series\b/);
        await expect(series.count()).toHaveText('0 Titles');
        await expect(series.root().getByRole('heading', {name: 'All Books', level: 2, exact: true})).toBeVisible();
        await expect(series.root().getByText('No titles have been published yet.', {exact: true})).toBeVisible();

        // Not in the sitemap: no entry opens "Draft Study", and none lies
        // under the second press's address (Rule 2), beside the book it lists.
        for (const path of sitemap.paths) {
            expect(path, 'no entry of the draft').not.toMatch(new RegExp(`/catalog/(book|view|download)/${draft.submissionId}(/|$)`));
            expect(path, 'no entry under the second press').not.toMatch(new RegExp(`^/index\\.php/${other}(/|$)`));
        }
        expect(sitemap.paths).toContain(bookPath(tag, tidalId));

        // Unpublished: the Press Manager unpublishes "Tidal Patterns" on its
        // workflow; the reloaded sitemap holds none of its entries, beside
        // the entries it still lists (Rule 2).
        await openTitlePage(screen, tidalId);
        await screen.expectPublicationStatus('Published');
        await screen.takeBack('Unpublish');
        await screen.expectPublicationStatus('Unscheduled');
        const unpublished = await readSitemap(visitor, sitemapPath(tag));
        expect(unpublished.status).toBe(200);
        expect(unpublished.paths).toContain(at(tag, '/catalog'));
        expect(unpublished.paths).toContain(at(tag, '/catalog/category/cat-one'));
        expect(unpublished.paths).toContain(at(tag, '/catalog/series/sea-series'));
        for (const path of unpublished.paths) {
            expect(path, 'no entry of the unpublished book').not.toMatch(new RegExp(`/catalog/(book|view|download)/${tidalId}(/|$)`));
        }

        // Published again: the entry of its page is back (Rule 2).
        await screen.publish();
        const again = await readSitemap(visitor, sitemapPath(tag));
        expect(again.status).toBe(200);
        expect(again.paths).toContain(bookPath(tag, tidalId));

        // Control: the second press's own sitemap lists the page of
        // "Elsewhere", its home page first (Rule 2).
        const second = await readSitemap(visitor, sitemapPath(other));
        expect(second.status).toBe(200);
        expect(second.paths[0]).toBe(at(other));
        expect(second.paths).toContain(bookPath(other, elsewhere.submissionId));
    });

    test("S3: The site's index, and presses closed to visitors", async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const open = `${tag}ow`;
        const members = `${tag}mo`;
        const hidden = `${tag}hb`;
        const quiet = `${tag}qs`;
        await seedPress(ompApi, open, {manager: false, context: {name: 'Open Waters'}});
        await seedPress(ompApi, members, {
            manager: false,
            context: {name: 'Members Only'},
            restrictSiteAccess: true,
            extra: [user(`${members}rd`, 'Rita', 'Reader', ['reader'])],
        });
        await seedPress(ompApi, hidden, {context: {name: 'Hidden Bay', enabled: false}});
        await seedPress(ompApi, quiet, {
            manager: false,
            context: {name: 'Quiet Shelf'},
            restrictMonographAccess: true,
            extra: [user(`${quiet}rd`, 'Rowan', 'Reader', ['reader'])],
        });
        const shelved = await seedBook(ompApi, quiet, 'Tidal Patterns', {published: true, publicationFormats: PDF_FORMAT});

        // The site's index: one sitemap address per press enabled
        // publicly, "Open Waters" and "Members Only" among them, none for
        // "Hidden Bay" (Rule 5; Settings bullets 7, 8).
        const index = await readSitemap(visitor, siteIndexPath());
        expect(index.status).toBe(200);
        expect(index.contentType).toMatch(/xml/);
        expect(index.root).toBe('sitemapindex');
        expect(flat(index.shown)).toContain(X.xmlViewer);
        expect(index.paths.filter((p) => p === sitemapPath(open))).toHaveLength(1);
        expect(index.paths.filter((p) => p === sitemapPath(members))).toHaveLength(1);
        expect(index.paths.filter((p) => p.startsWith(at(hidden)))).toEqual([]);

        // A press that requires sign-in: its sitemap lands on Login (Rule 6).
        const login = new LoginPage(visitor);
        await visitor.goto(sitemapPath(members));
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${members}/login`));
        await expect(login.form).toBeVisible({timeout: 30_000});

        // Its Reader: signed in there, the sitemap shows, home first (Rule 6).
        await login.signIn(`${members}rd`, getPassword(`${members}rd`));
        const asReader = await readSitemap(visitor, sitemapPath(members));
        expect(asReader.status).toBe(200);
        expect(asReader.root).toBe('urlset');
        expect(asReader.paths[0]).toBe(at(members));

        // A press not enabled publicly: signed out, its sitemap lands on
        // Login, whose source carries "robots" "noindex,nofollow" (Rules 6, 11).
        await visitor.goto(at(members, '/login/signOut'));
        const hiddenOut = await readSource(visitor, sitemapPath(hidden));
        expect(pathOf(hiddenOut.url)).toMatch(new RegExp(`^/index\\.php/${hidden}/login`));
        await expect(login.form).toBeVisible({timeout: 30_000});
        expect(metaContents(hiddenOut, 'robots')).toEqual(['noindex,nofollow']);

        // Its Press Manager: the sitemap shows, home first; the home page's
        // and the Dashboard's sources carry the "robots" tag (Rules 6, 11).
        const manager = await actorPage(asUser, `${hidden}mg`);
        const asManager = await readSitemap(manager, sitemapPath(hidden));
        expect(asManager.status).toBe(200);
        expect(asManager.root).toBe('urlset');
        expect(asManager.paths[0]).toBe(at(hidden));
        const hiddenHome = await readSource(manager, at(hidden));
        expect(pathOf(hiddenHome.url)).toMatch(new RegExp(`^/index\\.php/${hidden}(/index)?$`));
        expect(metaContents(hiddenHome, 'robots')).toEqual(['noindex,nofollow']);
        const dashboard = await readSource(manager, at(hidden, '/dashboard'));
        expect(pathOf(dashboard.url)).toMatch(/\/dashboard/);
        expect(metaContents(dashboard, 'robots')).toEqual(['noindex,nofollow']);

        // A press that asks for a login to open its files: signed out, the
        // book's page opens and names one "citation_pdf_url"; its address
        // lands on Login. The press's Reader, signed in, opens the same
        // address and the browser saves the file (Rules 12a, 12b; Settings bullet 16).
        const shelfPage = await readSource(visitor, bookPath(quiet, shelved.submissionId));
        expect(shelfPage.status).toBe(200);
        expect(pathOf(shelfPage.url)).toBe(bookPath(quiet, shelved.submissionId));
        expect(metaContents(shelfPage, 'citation_title')).toEqual(['Tidal Patterns']);
        const shelfPdf = metaContents(shelfPage, 'citation_pdf_url').map(pathOf);
        expect(shelfPdf).toEqual([fileDownloadPath(quiet, shelved.submissionId, shelved.publicationFormats[0])]);
        await visitor.goto(shelfPdf[0]);
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${quiet}/login`));
        await expect(login.form).toBeVisible({timeout: 30_000});
        const reader = await actorPage(asUser, `${quiet}rd`);
        expect(await downloadFrom(reader, shelfPdf[0])).toBe('article.pdf');

        // Control: signed out, "Open Waters"'s sitemap opens, home first,
        // and its home page carries no "robots" tag beside its generator
        // (Rules 1, 6, 11).
        const openSitemap = await readSitemap(visitor, sitemapPath(open));
        expect(openSitemap.status).toBe(200);
        expect(openSitemap.paths[0]).toBe(at(open));
        const openHome = await readSource(visitor, at(open));
        expect(metaContents(openHome, 'generator')).toHaveLength(1);
        expect(metaContents(openHome, 'robots')).toEqual([]);
    });

    test("S4: Two interface languages, and the software's name", async ({ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        await seedPress(ompApi, tag, {manager: false});
        const pk = 'publicknowledge';

        // The English sitemap: every address carries "/en/" after the
        // press's address, none "/fr_CA/" (Rule 4; Settings bullet 14).
        // Both languages are read as one snapshot, the French list the
        // English one's addresses in French: parallel tests publish on the
        // seeded press between two single reads (readSitemapPair).
        const [english, french] = await readSitemapPair(visitor, pk);
        expect(english.status).toBe(200);
        expect(english.paths.length).toBeGreaterThan(3);
        // A PDF's download address carries no language (Rule 4).
        const pdf = new RegExp(`^/index\\.php/${pk}/catalog/download/`);
        for (const path of english.paths) {
            if (pdf.test(path)) continue;
            expect(path).toMatch(new RegExp(`^/index\\.php/${pk}/en(/|$)`));
            expect(path).not.toContain('/fr_CA');
        }

        // The French sitemap: every address carries "/fr_CA/", none "/en/" (Rule 4).
        expect(french.status).toBe(200);
        expect(french.paths.length).toBe(english.paths.length);
        for (const path of french.paths) {
            if (pdf.test(path)) continue;
            expect(path).toMatch(new RegExp(`^/index\\.php/${pk}/fr_CA(/|$)`));
            expect(path).not.toMatch(/\/en(\/|$)/);
        }

        // The alternate links: the home page in English carries one per
        // language and an "x-default" to the address with no language;
        // "About the Press" carries the same three, to itself (Rule 8).
        const home = await readSource(visitor, at(pk, '/en'));
        expect(home.status).toBe(200);
        expect(languageLinks(home)).toEqual([
            ['en', at(pk, '/en')],
            ['fr-CA', at(pk, '/fr_CA')],
            ['x-default', at(pk)],
        ]);
        const about = await readSource(visitor, at(pk, '/en/about'));
        expect(about.status).toBe(200);
        expect(languageLinks(about)).toEqual([
            ['en', at(pk, '/en/about')],
            ['fr-CA', at(pk, '/fr_CA/about')],
            ['x-default', at(pk, '/about')],
        ]);

        // The software's name: a "generator" tag on the home page, the
        // press's Login page and the site's home page (Rule 7).
        expect(metaContents(home, 'generator')).toHaveLength(1);
        expect(metaContents(home, 'generator')[0]).toMatch(GENERATOR);
        const loginPage = await readSource(visitor, at(pk, '/en/login'));
        expect(loginPage.status).toBe(200);
        expect(metaContents(loginPage, 'generator')[0]).toMatch(GENERATOR);
        const siteHome = await readSource(visitor, '/index.php/index');
        expect(siteHome.status).toBe(200);
        expect(pathOf(siteHome.url)).toMatch(/^\/index\.php\/index(\/en)?$/);
        expect(metaContents(siteHome, 'generator')[0]).toMatch(GENERATOR);

        // The "404 Not Found" page: no "generator" tag and no "alternate"
        // link, both of which the home page above carries (Rule 7).
        const nowhere = await readNotFound(visitor, at(pk, '/en/no-such-page'));
        expect(metaContents(nowhere, 'generator')).toEqual([]);
        expect(linksOf(nowhere, 'alternate')).toEqual([]);

        // The site's index in each language: the seeded press's sitemap in
        // that language, the one-language press's with none (Rule 5).
        for (const language of ['en', 'fr_CA']) {
            const index = await readSitemap(visitor, siteIndexPath({locale: language}));
            expect(index.status, language).toBe(200);
            expect(index.root, language).toBe('sitemapindex');
            expect(index.paths.filter((p) => p.startsWith(`${at(pk)}/`)), language).toEqual([sitemapPath(pk, {locale: language})]);
            expect(index.paths.filter((p) => p.startsWith(`${at(tag)}/`)), language).toEqual([sitemapPath(tag)]);
        }

        // Control: the one-language scratch press's home page carries no
        // "alternate" language link, beside its generator tag (Rule 8).
        const scratch = await readSource(visitor, at(tag));
        expect(scratch.status).toBe(200);
        expect(metaContents(scratch, 'generator')[0]).toMatch(GENERATOR);
        expect(languageLinks(scratch)).toEqual([]);
    });

    test('S5: "Description" and "Custom Tags" on the press\'s pages', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const name = `Still Water ${tag}`;
        await seedPress(ompApi, tag, {context: {name}});
        const {submissionId: bookId} = await seedBook(ompApi, tag, 'Tidal Patterns', {published: true});
        const page = await actorPage(asUser, `${tag}mg`);
        const settings = new DistributionSettings(page, tag);

        // Control: before the first "Save", the home page carries no
        // "description" tag, beside its generator tag; the style sheets
        // sit in its hidden header (Rule 9).
        const before = await readSource(visitor, at(tag));
        expect(metaContents(before, 'generator')).toHaveLength(1);
        expect(metaContents(before, 'description')).toEqual([]);
        const builtBefore = await headAsBuilt(visitor);
        expect(builtBefore.stylesheetsInHead).toBeGreaterThan(0);
        expect(builtBefore.stylesheetsInBody).toBe(0);

        // The tab: both boxes empty; the help icon of "Description" (Fields).
        const form = await settings.openSearchIndexing();
        await expect(form.description).toHaveValue('');
        await expect(form.customTags).toHaveValue('');
        expect(await form.helpShown(form.descriptionHelpButton)).toBe(DESCRIPTION_HELP);

        // Saved: "Description", then "Custom Tags" with a tag and a line of
        // plain words; "Saved" (Rule 24; Fields).
        await form.description.fill('Letters about still water.');
        await form.customTags.fill(`${CUSTOM_TAG}\nPlain words`);
        expect(await form.save()).toBe(200);

        // The home page: the "description" tag and the custom tag as typed;
        // "Plain words" shows at the top, above the header, and the style
        // sheets that follow it belong to the page's body (Rules 9, 10).
        const home = await readSource(visitor, at(tag));
        expect(metaContents(home, 'description')).toEqual(['Letters about still water.']);
        expect(home.head).toContain(CUSTOM_TAG);
        const built = await headAsBuilt(visitor, 'Plain words');
        expect(built.firstLines[0]).toBe('Plain words');
        expect(built.textAboveHeader).toBe(true);
        expect(built.stylesheetsInHead).toBe(0);
        expect(built.stylesheetsInBody).toBeGreaterThan(0);

        // Other public pages: the book's page and "About the Press" carry
        // the custom tag and show "Plain words" at the top, and carry no
        // "description" tag (Rules 9, 10).
        for (const path of [bookPath(tag, bookId), at(tag, '/about')]) {
            const source = await readSource(visitor, path);
            expect(source.status, path).toBe(200);
            expect(source.body, path).toContain(CUSTOM_TAG);
            expect(metaContents(source, 'u20-check'), path).toEqual(['custom']);
            expect(metaContents(source, 'description'), path).toEqual([]);
            expect((await headAsBuilt(visitor, 'Plain words')).firstLines[0], path).toBe('Plain words');
        }

        // Pages without them: the Dashboard's source and the site's home
        // page's carry neither, beside their generator tags, nor does the
        // "404 Not Found" page (Rules 7, 10).
        const dashboard = await readSource(page, at(tag, '/dashboard'));
        expect(metaContents(dashboard, 'generator')).toHaveLength(1);
        expect(dashboard.body).not.toContain('u20-check');
        expect(dashboard.body).not.toContain('Plain words');
        const siteHome = await readSource(visitor, '/index.php/index');
        expect(metaContents(siteHome, 'generator')).toHaveLength(1);
        expect(siteHome.body).not.toContain('u20-check');
        expect(siteHome.body).not.toContain('Plain words');
        const nowhere = await readNotFound(visitor, at(tag, '/no-such-page'));
        expect(nowhere.body).not.toContain('u20-check');
        expect(nowhere.body).not.toContain('Plain words');

        // The Settings Wizard: the Site Administrator's "Search Indexing"
        // side tab (under "Setup") reads the description; replaced and
        // saved, the manager's tab and the home page's tag follow (Rule 24;
        // Actors row 4).
        const admin = await actorPage(asUser, 'admin');
        const hosted = new HostedContexts(admin);
        await hosted.goto();
        await hosted.openWizard(name);
        const wizardForm = await hosted.openSearchIndexing(WIZARD_FIRST_TAB);
        await expect(wizardForm.description).toHaveValue('Letters about still water.');
        await wizardForm.description.fill('Notes on moving water.');
        expect(await wizardForm.save()).toBe(200);
        const reloaded = await settings.openSearchIndexing();
        await expect(reloaded.description).toHaveValue('Notes on moving water.');
        const afterWizard = await readSource(visitor, at(tag));
        expect(metaContents(afterWizard, 'description')).toEqual(['Notes on moving water.']);

        // Emptied: both boxes emptied and saved; the home page carries no
        // "description" and no custom tag and shows no "Plain words"
        // (Settings bullets 1, 2).
        await reloaded.description.fill('');
        await reloaded.customTags.fill('');
        expect(await reloaded.save()).toBe(200);
        const emptied = await readSource(visitor, at(tag));
        expect(metaContents(emptied, 'generator')).toHaveLength(1);
        expect(metaContents(emptied, 'description')).toEqual([]);
        expect(emptied.body).not.toContain('u20-check');
        expect(emptied.body).not.toContain('Plain words');
        await expect(visitor.locator('.pkp_structure_main')).toBeVisible();
        await expect(visitor.locator('body')).not.toContainText('Plain words');
    });

    test("S6: The indexing plugins' tags on a published book", async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        await seedPress(ompApi, tag, {context: {name: 'Sea Letters', acronym: 'SL'}, ...DOIS, enabledDoiTypes: ['publication']});
        const book = await seedBook(ompApi, tag, 'Tidal Patterns', {
            abstract: 'Tides follow the moon.',
            keywords: ['tides'],
            citationsRaw: ['Moon, A. (2001). Tides.', 'Shore, B. (2010). Waves.'],
            copyrightHolder: 'Sea Letters',
            copyrightYear: 2024,
            datePublished: '2024-03-05',
            publicationFormats: PDF_FORMAT,
            published: true,
        });
        const bookId = book.submissionId;
        const [pdf] = book.publicationFormats;
        const bookPage = bookPath(tag, bookId);
        const sale = await seedBook(ompApi, tag, 'Sale Tides', {
            published: true,
            publicationFormats: [{name: 'PDF', file: 'article.pdf', price: '25'}],
        });
        const tables = await seedBook(ompApi, tag, 'Tide Tables', {
            published: true,
            publicationFormats: TABLES_FORMATS,
        });
        const page = await actorPage(asUser, `${tag}mg`);
        const dublinCore = new PluginRow(page, tag, PLUGIN_IDS.dublinCore);
        const scholar = new PluginRow(page, tag, PLUGIN_IDS.googleScholar);
        const analytics = new PluginRow(page, tag, PLUGIN_IDS.googleAnalytics);

        // Control: before the first change, "Generic Plugins" lists "Google
        // Scholar Indexing Plugin" and "Dublin Core Indexing Plugin" ticked
        // and "Google Analytics Plugin" unticked (Fields, the three plugins).
        await scholar.goto();
        for (const row of [scholar, dublinCore, analytics]) {
            await expect(row.categoryHeading()).toHaveText('Generic Plugins');
        }
        await expect(scholar.name).toHaveText(X.plugins.googleScholar);
        await expect(dublinCore.name).toHaveText(X.plugins.dublinCore);
        await expect(analytics.name).toHaveText(X.plugins.googleAnalytics);
        await expect(scholar.enabledBox).toBeChecked();
        await expect(dublinCore.enabledBox).toBeChecked();
        await expect(analytics.enabledBox).not.toBeChecked();

        // Google Scholar's tags, with a press's publisher, publication date
        // and one "citation_pdf_url" (Rule 12; Fields, "What "Google Scholar
        // Indexing Plugin" writes").
        const source = await readSource(visitor, bookPage);
        expect(source.status).toBe(200);
        expect(metaContents(source, 'gs_meta_revision')).toEqual(['1.1']);
        expect(metaContents(source, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(source, 'citation_author')).toEqual(['Ada Author']);
        expect(metaContents(source, 'citation_language')).toEqual(['en']);
        expect(metaContents(source, 'citation_abstract')).toEqual(['Tides follow the moon.']);
        expect(metaContents(source, 'citation_keywords')).toEqual(['tides']);
        const bookDoi = metaContents(source, 'citation_doi');
        expect(bookDoi).toEqual([expect.stringMatching(/^10\.1234\/./)]);
        expect(metaContents(source, 'citation_reference')).toHaveLength(2);
        expect(metaContents(source, 'citation_publisher')).toEqual(['Sea Letters']);
        expect(metaContents(source, 'citation_publication_date')).toEqual(['2024-03-05']);
        expect(metaContents(source, 'citation_pdf_url')).toHaveLength(1);

        // Dublin Core's tags, after the link naming its schema; "DC.Type"
        // "Text.Book" (Rule 12; Fields, "What "Dublin Core Indexing Plugin"
        // writes").
        expect(linksOf(source, 'schema.DC')).toHaveLength(1);
        const schemaAt = source.body.indexOf('rel="schema.DC"');
        const firstDc = source.body.indexOf('name="DC.');
        expect(schemaAt).toBeGreaterThan(0);
        expect(firstDc).toBeGreaterThan(schemaAt);
        expect(metaContents(source, 'DC.Title')).toEqual(['Tidal Patterns']);
        expect(metaContents(source, 'DC.Creator.PersonalName')).toEqual(['Ada Author']);
        expect(metaContents(source, 'DC.Date.created')).toEqual(['2024-03-05']);
        expect(metaContents(source, 'DC.Description')).toEqual(['Tides follow the moon.']);
        expect(metaContents(source, 'DC.Subject')).toEqual(['tides']);
        expect(metaContents(source, 'DC.Identifier.DOI')).toEqual(bookDoi);
        expect(metaContents(source, 'DC.Rights')).toEqual([COPYRIGHT]);
        expect(metaContents(source, 'DC.Source')).toEqual(['Sea Letters']);
        expect(metaContents(source, 'DC.Type')).toEqual(['Text.Book']);

        // The PDF address: the visitor opens the address "citation_pdf_url"
        // gives (by its path, the tags carry the install's base URL) and
        // the browser saves the "PDF" format's file, article.pdf (Rule 12a).
        const [pdfUrl] = metaContents(source, 'citation_pdf_url').map(pathOf);
        expect(pdfUrl).toBe(fileDownloadPath(tag, bookId, pdf));
        expect(await downloadFrom(visitor, pdfUrl)).toBe('article.pdf');

        // A file for sale: the book's page of "Sale Tides" carries one
        // "citation_pdf_url"; its address lands the visitor on Login, where
        // the open-access one above saved the file; the press's sitemap
        // lists that same address after the book's page (Rules 4, 12b).
        const saleSource = await readSource(visitor, bookPath(tag, sale.submissionId));
        expect(saleSource.status).toBe(200);
        expect(metaContents(saleSource, 'citation_title')).toEqual(['Sale Tides']);
        const salePdf = metaContents(saleSource, 'citation_pdf_url');
        expect(salePdf).toHaveLength(1);
        expect(pathOf(salePdf[0])).toMatch(new RegExp(`/catalog/download/${sale.submissionId}/`));
        await visitor.goto(pathOf(salePdf[0]));
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${tag}/login\\?source=`));
        await expect(new LoginPage(visitor).form).toBeVisible({timeout: 30_000});
        const sitemap = await readSitemap(visitor, sitemapPath(tag));
        const saleEntry = sitemap.paths.indexOf(bookPath(tag, sale.submissionId));
        expect(saleEntry).toBeGreaterThan(0);
        expect(sitemap.paths[saleEntry + 1]).toBe(pathOf(salePdf[0]));

        // A book's several files: the book's page of "Tide Tables" carries
        // two "citation_pdf_url", the download addresses of "PDF" and "PDF
        // Two", and two "citation_fulltext_html_url", those of "HTML" and
        // "XML", each a different address. The two PDF addresses save
        // article.pdf and replacement.pdf, one each; "HTML"'s shows
        // article.html and "XML"'s saves article.xml. No tag leads to
        // "Notes"'s notes.md, beside the "Notes" link the same page shows
        // (Rule 12a; Fields, "citation_pdf_url", "citation_fulltext_html_url").
        const tablesId = tables.submissionId;
        const tablesFormat = (name) => tables.publicationFormats.find((f) => f.name === name);
        const tablesSource = await readSource(visitor, bookPath(tag, tablesId));
        expect(tablesSource.status).toBe(200);
        expect(metaContents(tablesSource, 'citation_title')).toEqual(['Tide Tables']);
        const tablesPdfs = metaContents(tablesSource, 'citation_pdf_url').map(pathOf);
        const tablesHtml = metaContents(tablesSource, 'citation_fulltext_html_url').map(pathOf);
        const tablesPath = (name) => fileDownloadPath(tag, tablesId, tablesFormat(name));
        expect([...tablesPdfs].sort()).toEqual([tablesPath('PDF'), tablesPath('PDF Two')].sort());
        expect([...tablesHtml].sort()).toEqual([tablesPath('HTML'), tablesPath('XML')].sort());
        expect(new Set([...tablesPdfs, ...tablesHtml]).size).toBe(4);
        await expect(formatLink(visitor, 'Notes')).toHaveCount(1);
        await expect(formatLink(visitor, 'Notes')).toHaveAttribute('href', new RegExp(`/${tablesFormat('Notes').id}/${tablesFormat('Notes').submissionFileId}$`));
        expect(tablesSource.metas.map((m) => pathOf(m.content || ''))).not.toContain(tablesPath('Notes'));
        const savedPdfs = [];
        for (const address of tablesPdfs) savedPdfs.push(await downloadFrom(visitor, address));
        expect(savedPdfs.sort()).toEqual(['article.pdf', 'replacement.pdf']);
        expect(await downloadFrom(visitor, tablesPath('XML'))).toBe('article.xml');
        const shownHtml = await readSource(visitor, tablesPath('HTML'));
        expect(shownHtml.status).toBe(200);
        expect(pathOf(shownHtml.url)).toBe(tablesPath('HTML'));
        await expect(visitor.getByRole('heading', {name: 'Article', level: 1})).toBeVisible({timeout: 30_000});
        await expect(visitor.getByText('A small HTML file for the "Dependent Files" scenario (U36).')).toBeVisible();
        await visitor.goto(bookPage);

        // The book's file page: the "PDF" format's link on the book's page
        // opens it; its source carries "DC." tags and no "citation_" tag, and
        // "DC.Identifier" reads the book's, the format's and the file's
        // numbers at the end of its address, joined by "/", and
        // "DC.Identifier.DOI" the book's DOI, the file having none (Rule 17).
        const file = await followLink(visitor, formatLink(visitor, 'PDF'), VIEW_ADDRESS);
        expect(file.status).toBe(200);
        expect(pathOf(file.url)).toBe(filePath(tag, bookId, pdf));
        expect(metasMatching(file, /^DC\./).length).toBeGreaterThan(0);
        expect(metasMatching(file, /^citation_/)).toEqual([]);
        expect(metaContents(file, 'gs_meta_revision')).toEqual([]);
        const numbers = pathOf(file.url).split('/').slice(-3).join('/');
        expect(numbers).toBe(`${bookId}/${pdf.id}/${pdf.submissionFileId}`);
        expect(metaContents(file, 'DC.Identifier')).toEqual([numbers]);
        expect(metaContents(file, 'DC.Identifier.DOI')).toEqual(bookDoi);

        // Dublin Core off: the "Disable" window asks; "OK" and the notice.
        // The book's page carries no "DC." tag, the "citation_" tags stay;
        // the file's page carries no "DC." tag either (Rule 15; Settings
        // bullet 3).
        await dublinCore.goto();
        const asked = await dublinCore.setEnabled(false);
        expect(asked).toEqual({title: X.disableTitle, question: X.disableQuestion});
        await expect(dublinCore.notice(X.disabledNotice(X.plugins.dublinCore))).toBeVisible();
        const noDc = await readSource(visitor, bookPage);
        expect(metasMatching(noDc, /^DC\./)).toEqual([]);
        expect(linksOf(noDc, 'schema.DC')).toEqual([]);
        expect(metaContents(noDc, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(noDc, 'gs_meta_revision')).toEqual(['1.1']);
        const noDcFile = await readSource(visitor, filePath(tag, bookId, pdf));
        expect(noDcFile.status).toBe(200);
        expect(metaContents(noDcFile, 'generator')).toHaveLength(1);
        expect(metasMatching(noDcFile, /^DC\./)).toEqual([]);

        // Dublin Core on again: nothing asked, the notice; the "DC." tags
        // are back (Rule 15).
        expect(await dublinCore.setEnabled(true)).toBeNull();
        await expect(dublinCore.notice(X.enabledNotice(X.plugins.dublinCore))).toBeVisible();
        const dcBack = await readSource(visitor, bookPage);
        expect(metaContents(dcBack, 'DC.Title')).toEqual(['Tidal Patterns']);
        expect(metaContents(dcBack, 'DC.Type')).toEqual(['Text.Book']);

        // Google Scholar off: no "gs_meta_revision" and no "citation_" tag;
        // the "DC." tags stay (Rule 15; Settings bullet 4).
        await scholar.goto();
        expect(await scholar.setEnabled(false)).toEqual({title: X.disableTitle, question: X.disableQuestion});
        await expect(scholar.notice(X.disabledNotice(X.plugins.googleScholar))).toBeVisible();
        const noGs = await readSource(visitor, bookPage);
        expect(metaContents(noGs, 'gs_meta_revision')).toEqual([]);
        expect(metasMatching(noGs, /^citation_/)).toEqual([]);
        expect(metaContents(noGs, 'DC.Title')).toEqual(['Tidal Patterns']);

        // Google Scholar on again: the notice; its tags are back (Rule 15).
        expect(await scholar.setEnabled(true)).toBeNull();
        await expect(scholar.notice(X.enabledNotice(X.plugins.googleScholar))).toBeVisible();
        const gsBack = await readSource(visitor, bookPage);
        expect(metaContents(gsBack, 'gs_meta_revision')).toEqual(['1.1']);
        expect(metaContents(gsBack, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(gsBack, 'citation_reference')).toHaveLength(2);
    });

    test("S7: An earlier version's page", async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        await seedPress(ompApi, tag);
        const book = await seedBook(ompApi, tag, 'Tidal Patterns', {
            published: true,
            datePublished: '2024-03-05',
            publicationFormats: PDF_FORMAT,
            chapters: [{title: 'Chapter One Tides', page: true}],
        });
        const bookId = book.submissionId;
        const chapterPath = bookPath(tag, bookId) + `/chapter/${book.chapters[0].id}`;
        const bookPage = bookPath(tag, bookId);
        const page = await actorPage(asUser, `${tag}mg`);
        const screen = new PublishScreen(page, tag);

        // Control: before the new version was created, "citation_title"
        // and "DC.Title" read "Tidal Patterns" (Rule 12).
        const first = await readSource(visitor, bookPage);
        expect(metaContents(first, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(first, 'DC.Title')).toEqual(['Tidal Patterns']);

        // A new version: created, retitled "Tidal Patterns Revisited" and
        // saved (U49 scenario 4). The panel lands on the stage the book was
        // published from, so the version's page is chosen first.
        await openTitlePage(screen, bookId);
        await screen.expectPublicationStatus('Published');
        await screen.createNewVersion();
        await screen.selectPage('Title & Abstract');
        await screen.chooseVersion(2);
        await screen.expectPublicationStatus('Unpublished');
        await screen.saveTitle('Tidal Patterns Revisited');

        // The new version unpublished: the book's page keeps the published
        // version's date, "citation_publication_date" and "DC.Date.created"
        // "2024-03-05" (Rule 12; Fields, the date rows).
        const unpublished = await readSource(visitor, bookPage);
        expect(unpublished.status).toBe(200);
        expect(metaContents(unpublished, 'citation_publication_date')).toEqual(['2024-03-05']);
        expect(metaContents(unpublished, 'DC.Date.created')).toEqual(['2024-03-05']);

        // Published: the new version (U49 scenario 5).
        await screen.publish();

        // The current page: "citation_title" and "DC.Title" read "Tidal
        // Patterns Revisited" (Rule 12). Its date tags are not read: which
        // day they should now carry is an open question (A8 ❓).
        const current = await readSource(visitor, bookPage);
        expect(metaContents(current, 'citation_title')).toEqual(['Tidal Patterns Revisited']);
        expect(metaContents(current, 'DC.Title')).toEqual(['Tidal Patterns Revisited']);
        expect(metaContents(current, 'robots')).toEqual([]);

        // A prefix and italics in the title: the tags carry the prefix and
        // the title with no formatting (Rule 12; Fields, "citation_title",
        // "DC.Title").
        await openTitlePage(screen, bookId);
        await screen.expectVersion(2);
        await typePrefixAndItalicWord(page, {prefix: 'The', word: 'Revisited'});
        await savePublicationPage(page, screen);
        const formatted = await readSource(visitor, bookPage);
        expect(metaContents(formatted, 'citation_title')).toEqual(['The Tidal Patterns Revisited']);
        expect(metaContents(formatted, 'DC.Title')).toEqual(['The Tidal Patterns Revisited']);

        // The earlier version's page, by its link under "Versions": no
        // "citation_" and no "DC." tag, "robots" "noindex", and a
        // "canonical" link to the current page (Rule 13).
        const versionLink = new ReaderBook(visitor, tag).versionLines().getByRole('link', {name: '2024-03-05 (1)', exact: true});
        const earlier = await followLink(visitor, versionLink, /\/version\/\d+$/);
        expect(earlier.status).toBe(200);
        expect(pathOf(earlier.url)).toMatch(new RegExp(`/catalog/book/${bookId}/version/\\d+$`));
        expect(metasMatching(earlier, /^citation_/)).toEqual([]);
        expect(metasMatching(earlier, /^DC\./)).toEqual([]);
        expect(metaContents(earlier, 'robots')).toEqual(['noindex']);
        expect(linksOf(earlier, 'canonical').map((l) => pathOf(l.href))).toEqual([bookPage]);
        expect(metaContents(earlier, 'generator')).toHaveLength(1);

        // The earlier version's chapter page: "Chapter One Tides" in that
        // page's table of contents; "robots" "noindex" and a "canonical"
        // link to the current version's book page (Rule 13).
        const oldChapter = await followLink(visitor, chapterLink(visitor, 'Chapter One Tides'), /\/chapter\/\d+$/);
        expect(oldChapter.status).toBe(200);
        expect(pathOf(oldChapter.url)).toMatch(new RegExp(`/catalog/book/${bookId}/version/\\d+/chapter/\\d+$`));
        await expect(visitor.getByRole('heading', {name: 'Chapter One Tides', level: 1})).toBeVisible({timeout: 30_000});
        expect(metaContents(oldChapter, 'robots')).toEqual(['noindex']);
        expect(linksOf(oldChapter, 'canonical').map((l) => pathOf(l.href))).toEqual([bookPage]);

        // The earlier version's file page: the "PDF" format's link on the
        // first version's page; its source carries no "DC." tag and no
        // "robots" tag, beside its generator tag (Rule 13).
        await visitor.goto(pathOf(earlier.url));
        const oldFile = await followLink(visitor, formatLink(visitor, 'PDF'), VIEW_ADDRESS);
        expect(oldFile.status).toBe(200);
        expect(pathOf(oldFile.url)).toMatch(new RegExp(`/catalog/view/${bookId}/`));
        expect(metaContents(oldFile, 'generator')).toHaveLength(1);
        expect(metasMatching(oldFile, /^DC\./)).toEqual([]);
        expect(metaContents(oldFile, 'robots')).toEqual([]);

        // The chapter in the sitemap: the book's page follows "Catalog", and
        // the entry after it is the address "Chapter One Tides" in the book
        // page's table of contents leads to, the one it had before the new
        // version; followed, it opens the chapter's page (Rule 2c; Fields,
        // "What the sitemap lists").
        const sitemap = await readSitemap(visitor, sitemapPath(tag));
        expect(sitemap.status).toBe(200);
        const catalog = sitemap.paths.indexOf(at(tag, '/catalog'));
        expect(catalog).toBeGreaterThan(0);
        expect(sitemap.paths[catalog + 1]).toBe(bookPage);
        await visitor.goto(bookPage);
        const tocLink = chapterLink(visitor, 'Chapter One Tides');
        await expect(tocLink).toHaveCount(1, {timeout: 30_000});
        const tocPath = pathOf(new URL((await tocLink.getAttribute('href')) || '', visitor.url()).href);
        expect(tocPath).toBe(chapterPath);
        expect(sitemap.paths[catalog + 2]).toBe(tocPath);
        const chapterPage = await readSource(visitor, sitemap.paths[catalog + 2]);
        expect(chapterPage.status).toBe(200);
        await expect(visitor.getByRole('heading', {name: 'Chapter One Tides', level: 1})).toBeVisible({timeout: 30_000});
        expect(pathOf(chapterPage.url)).toBe(chapterPath);
    });

    test('S8: "Google Analytics Plugin": the number and the script', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        await seedPress(ompApi, tag, {context: {name: `Tide Watch ${tag}`}});
        const {submissionId: bookId} = await seedBook(ompApi, tag, 'Tidal Patterns', {published: true});
        const page = await actorPage(asUser, `${tag}mg`);
        const analytics = new PluginRow(page, tag, PLUGIN_IDS.googleAnalytics);
        const google = await stubGoogle(visitor);
        const dialogs = [];
        page.on('dialog', (d) => {
            dialogs.push(d.message());
            d.dismiss().catch(() => {});
        });

        // Off on a new press: unticked under "Generic Plugins", no arrow for
        // "Settings" (a press's description is A2's, not read); the home
        // page holds no "googletagmanager" (Rules 18, 20).
        await analytics.goto();
        await expect(analytics.categoryHeading()).toHaveText('Generic Plugins');
        await expect(analytics.name).toHaveText(X.plugins.googleAnalytics);
        await expect(analytics.enabledBox).not.toBeChecked();
        await expect(analytics.arrow).toHaveCount(0);
        const off = await readSource(visitor, at(tag));
        expect(metaContents(off, 'generator')).toHaveLength(1);
        expect(off.body).not.toContain('googletagmanager');

        // Enabled: the notice; the row now has its arrow (Rule 15).
        expect(await analytics.setEnabled(true)).toBeNull();
        await expect(analytics.notice(X.enabledNotice(X.plugins.googleAnalytics))).toBeVisible();
        await expect(analytics.arrow).toHaveCount(1);

        // Control: ticked with no number saved, the home page still holds
        // no "googletagmanager" (Rule 19).
        const noNumber = await readSource(visitor, at(tag));
        expect(metaContents(noNumber, 'generator')).toHaveLength(1);
        expect(noNumber.body).not.toContain('googletagmanager');
        await expect(visitor.locator('.pkp_structure_main')).toBeVisible();
        expect(google.gtag, 'no request for the loader').toEqual([]);

        // The window: titled, its first paragraph, the box "Account
        // number" empty with no asterisk, then "Cancel" and "OK", above the
        // note on asterisks (Fields).
        let window = await analytics.openAnalyticsSettings();
        await expect(window.title).toHaveText(X.plugins.googleAnalytics);
        const paragraphs = await window.paragraphs();
        expect(paragraphs[0].startsWith(X.gaFirstParagraph), paragraphs[0]).toBe(true);
        await expect(window.numberBox).toHaveValue('');
        expect(flat(await window.numberLabel.innerText())).toBe(X.gaNumberLabel);
        await expect(window.requiredNote).toBeVisible();
        const order = await window.fieldOrder();
        const box = order.indexOf('[box]');
        expect(order.indexOf(paragraphs[0])).toBeLessThan(box);
        expect(box).toBeLessThan(order.indexOf('Cancel'));
        expect(order.indexOf('Cancel')).toBeLessThan(order.indexOf('OK'));
        expect(order.indexOf('OK')).toBeLessThan(order.indexOf(X.requiredNote));

        // An empty number: "This field is required." under the box, nothing
        // sent, the window stays (Fields; Rule 20).
        expect(await window.okStoppedInBrowser()).toBe(0);
        await expect(window.fieldError).toHaveText(X.required);
        await expect(window.numberBox).toBeVisible();

        // "Cancel": closes with no question; reopened, the box is empty (Rule 20).
        await window.numberBox.fill('G-CANCELLED1');
        await window.cancel();
        expect(dialogs).toEqual([]);
        window = await analytics.openAnalyticsSettings();
        await expect(window.numberBox).toHaveValue('');

        // A number saved as Google's snippet writes it: the window closes
        // with no message; reopened, the box reads the number alone
        // (Fields; Rule 20).
        await window.numberBox.fill("'G-TEST12345';");
        expect(await window.okAccepted()).toBe(200);
        // (The control for the absent message is the enabled notice read above
        // and the disabled one below, in the same place: a notice leaves the
        // page 5 s after it came, so neither can be asked for here.)
        await expect(page.locator('.pkpNotification').filter({hasText: /saved/i})).toHaveCount(0);
        window = await analytics.openAnalyticsSettings();
        await expect(window.numberBox).toHaveValue('G-TEST12345');
        await window.cancel();
        expect(dialogs).toEqual([]);

        // The script: the home page and the book's page each hold the
        // loader's address and the number, and the browser asks Google for
        // the script with the number (answered on the machine by the stub);
        // the page shows neither (Rule 19; Side effects).
        for (const path of [at(tag), bookPath(tag, bookId)]) {
            google.gtag.length = 0;
            const source = await readSource(visitor, path);
            expect(source.status, path).toBe(200);
            expect(source.body, path).toContain(X.gtagScript);
            expect(source.body, path).toContain("'G-TEST12345'");
            await expect.poll(() => google.gtag, {timeout: 30_000}).toContain(`${X.gtagScript}G-TEST12345`);
            await expect(visitor.locator('.pkp_structure_main')).toBeVisible();
            await expect(visitor.locator('body')).not.toContainText('G-TEST12345');
        }

        // Pages without it: the Dashboard, Settings › Website and the
        // site's home page hold no "googletagmanager", beside their
        // generator tags, nor does the "404 Not Found" page (Rules 7, 19).
        for (const [reader, path] of [
            [page, at(tag, '/dashboard')],
            [page, at(tag, '/management/settings/website')],
            [visitor, '/index.php/index'],
        ]) {
            const source = await readSource(reader, path);
            expect(metaContents(source, 'generator'), path).toHaveLength(1);
            expect(source.body, path).not.toContain('googletagmanager');
        }
        const nowhere = await readNotFound(visitor, at(tag, '/no-such-page'));
        expect(nowhere.body).not.toContain('googletagmanager');

        // Disabled again: the "Disable" window, "OK", the notice, no arrow;
        // the home page holds no "googletagmanager" (Rules 15, 21).
        await analytics.goto();
        expect(await analytics.setEnabled(false)).toEqual({title: X.disableTitle, question: X.disableQuestion});
        await expect(analytics.notice(X.disabledNotice(X.plugins.googleAnalytics))).toBeVisible();
        await expect(analytics.arrow).toHaveCount(0);
        const disabled = await readSource(visitor, at(tag));
        expect(metaContents(disabled, 'generator')).toHaveLength(1);
        expect(disabled.body).not.toContain('googletagmanager');

        // Enabled again: the window reads the kept number; the home page
        // holds the script with it again (Rules 19, 21).
        expect(await analytics.setEnabled(true)).toBeNull();
        window = await analytics.openAnalyticsSettings();
        await expect(window.numberBox).toHaveValue('G-TEST12345');
        await window.cancel();
        const again = await readSource(visitor, at(tag));
        expect(again.body).toContain(X.gtagScript);
        expect(again.body).toContain("'G-TEST12345'");
    });

    test("S9: A chapter's page and a book's file view pages", async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s9', testInfo);
        await seedPress(ompApi, tag, {
            ...DOIS,
            enabledDoiTypes: ['publication', 'chapter'],
            series: [
                {path: 'print-series', title: 'Print Series', printIssn: '0317-8471'},
                {path: 'online-series', title: 'Online Series', onlineIssn: '1234-5679'},
            ],
        });
        const tidal = await seedBook(ompApi, tag, 'Tidal Patterns', {
            published: true,
            datePublished: '2024-03-05',
            enableChapterPublicationDates: true,
            series: 'print-series',
            urlPath: 'sea-study',
            abstract: 'Tides follow the moon.',
            publicationFormats: [
                {
                    name: 'PDF',
                    file: 'article.pdf',
                    urlPath: 'pdf',
                    identificationCodes: [{type: 'ISBN-13 (15)', value: '9780306406157'}],
                },
                {name: 'Chapter PDF', file: 'article.pdf'},
                {name: 'Calm PDF', file: 'article.pdf'},
            ],
            chapters: [
                {
                    title: 'Chapter One Tides',
                    abstract: 'Tides turn twice a day.',
                    pages: '5-9',
                    datePublished: '2023-11-02',
                    page: true,
                    authors: [`${tag}au`],
                    files: ['publicationFormats.1'],
                },
                {title: 'Chapter Two Calm', authors: [`${tag}au`], files: ['publicationFormats.2']},
            ],
        });
        const [pdf, chapterPdf, calmPdf] = tidal.publicationFormats;
        const coastal = await seedBook(ompApi, tag, 'Coastal Notes', {
            published: true,
            series: 'online-series',
            publicationFormats: PDF_FORMAT,
        });
        const bookPage = bookPath(tag, 'sea-study');
        const chapterPath = `${bookPage}/chapter/${tidal.chapters[0].id}`;
        const lastPart = (address) => pathOf(address).split('/').pop();

        // The Given's second contributor, added on the book's
        // "Contributors" page.
        const page = await actorPage(asUser, `${tag}mg`);
        const screen = new PublishScreen(page, tag);
        await screen.gotoEditorial(tidal.submissionId);
        await screen.addContributor({givenName: 'Ben', familyName: 'Writer', email: `${tag}bw@mail.test`, role: 'Author'});

        // Control: the book's page of "Tidal Patterns" carries the book's
        // title, both authors, its date and its one ISBN (Rule 12; Fields,
        // "What "Google Scholar Indexing Plugin" writes").
        const book = await readSource(visitor, bookPage);
        expect(book.status).toBe(200);
        expect(metaContents(book, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(book, 'citation_author')).toEqual(['Ada Author', 'Ben Writer']);
        expect(metaContents(book, 'citation_publication_date')).toEqual(['2024-03-05']);
        expect(metaContents(book, 'citation_isbn')).toEqual(['9780306406157']);
        const bookDoi = metaContents(book, 'citation_doi');
        expect(bookDoi).toEqual([expect.stringMatching(/^10\.1234\/./)]);

        // The files the book's page names: one "citation_pdf_url", ending in
        // the number that ends its "PDF" link's address; "Calm PDF", linked
        // on the page too, is in none (Rule 16).
        const bookPdfs = metaContents(book, 'citation_pdf_url');
        expect(bookPdfs).toHaveLength(1);
        await expect(formatLink(visitor, 'PDF')).toHaveCount(1);
        expect(lastPart(bookPdfs[0])).toBe(lastPart((await formatLink(visitor, 'PDF').getAttribute('href')) || ''));
        expect(lastPart(bookPdfs[0])).toBe(String(pdf.submissionFileId));
        await expect(formatLink(visitor, 'Calm PDF')).toHaveCount(1);
        const calmNumber = lastPart((await formatLink(visitor, 'Calm PDF').getAttribute('href')) || '');
        expect(calmNumber).toBe(String(calmPdf.submissionFileId));
        expect(bookPdfs.map(lastPart)).not.toContain(calmNumber);
        await expect(visitor.getByText('Chapter Two Calm')).toBeVisible();
        await expect(chapterLink(visitor, 'Chapter Two Calm')).toHaveCount(0);

        // The chapter's page: "Chapter One Tides" in the table of contents
        // opens it; its tags name the chapter (title, one author, abstract,
        // date) and the book's identifiers (Rule 16; Settings bullet 15).
        const chapter = await followLink(visitor, chapterLink(visitor, 'Chapter One Tides'), /\/chapter\//);
        expect(chapter.status).toBe(200);
        expect(pathOf(chapter.url)).toBe(chapterPath);
        await expect(visitor.getByRole('heading', {name: 'Chapter One Tides', level: 1})).toBeVisible();
        expect(metaContents(chapter, 'citation_title')).toEqual(['Chapter One Tides']);
        expect(metaContents(chapter, 'citation_author')).toEqual(['Ada Author']);
        expect(metaContents(chapter, 'citation_abstract')).toEqual(['Tides turn twice a day.']);
        expect(metaContents(chapter, 'citation_publication_date')).toEqual(['2023-11-02']);
        expect(metaContents(chapter, 'DC.Title')).toEqual(['Chapter One Tides']);
        expect(metaContents(chapter, 'DC.Creator.PersonalName')).toEqual(['Ada Author']);
        expect(metaContents(chapter, 'DC.Description')).toEqual(['Tides turn twice a day.']);
        expect(metaContents(chapter, 'DC.Date.created')).toEqual(['2023-11-02']);
        expect(metaContents(chapter, 'DC.Identifier')).toEqual(['sea-study']);
        expect(metaContents(chapter, 'DC.Identifier.URI').map(pathOf)).toEqual([bookPage]);

        // The two DOIs: "citation_doi" the book's, "DC.Identifier.DOI"
        // another, the chapter's (Rule 16).
        expect(metaContents(chapter, 'citation_doi')).toEqual(bookDoi);
        const chapterDoi = metaContents(chapter, 'DC.Identifier.DOI');
        expect(chapterDoi).toEqual([expect.stringMatching(/^10\.1234\/./)]);
        expect(chapterDoi).not.toEqual(bookDoi);

        // The files the chapter's page names: "Chapter PDF"'s alone (Rule 16).
        expect(metaContents(chapter, 'citation_pdf_url').map(lastPart)).toEqual([String(chapterPdf.submissionFileId)]);

        // The whole book's file page: back on the book's page, the "PDF"
        // format's link opens `catalog/view/sea-study/pdf/{file}`; the
        // book's values and the format's ISBN; "DC.Identifier" keeps the
        // format's number in place of "pdf"; no page number, and no
        // "DC.Source.ISSN", "Print Series" having only a "Print ISSN" (Rule
        // 17).
        await visitor.goto(bookPage);
        const whole = await followLink(visitor, formatLink(visitor, 'PDF'), VIEW_ADDRESS);
        expect(whole.status).toBe(200);
        expect(pathOf(whole.url)).toBe(at(tag, `/catalog/view/sea-study/pdf/${pdf.submissionFileId}`));
        expect(metaContents(whole, 'DC.Title')).toEqual(['Tidal Patterns']);
        expect(metaContents(whole, 'DC.Creator.PersonalName')).toEqual(['Ada Author', 'Ben Writer']);
        expect(metaContents(whole, 'DC.Description')).toEqual(['Tides follow the moon.']);
        expect(metaContents(whole, 'DC.Date.created')).toEqual(['2024-03-05']);
        expect(metaContents(whole, 'DC.Identifier.ISBN')).toEqual(['9780306406157']);
        expect(metaContents(whole, 'DC.Identifier.DOI')).toEqual(bookDoi);
        expect(metaContents(whole, 'DC.Identifier')).toEqual([`sea-study/${pdf.id}/${lastPart(whole.url)}`]);
        expect(metaContents(whole, 'DC.Identifier.pageNumber')).toEqual([]);
        expect(metaContents(whole, 'DC.Source.ISSN')).toEqual([]);

        // The chapter's file page: on the chapter's page, the "Chapter PDF"
        // format's link; the chapter's values, its "Pages" and its DOI, the
        // book's abstract in no tag, no "DC.Source.ISSN" (Rule 17).
        await visitor.goto(chapterPath);
        const chapterFile = await followLink(visitor, formatLink(visitor, 'Chapter PDF'), VIEW_ADDRESS);
        expect(chapterFile.status).toBe(200);
        expect(pathOf(chapterFile.url)).toBe(at(tag, `/catalog/view/sea-study/${chapterPdf.id}/${chapterPdf.submissionFileId}`));
        expect(metaContents(chapterFile, 'DC.Title')).toEqual(['Chapter One Tides']);
        expect(metaContents(chapterFile, 'DC.Creator.PersonalName')).toEqual(['Ada Author']);
        expect(metaContents(chapterFile, 'DC.Description')).toEqual(['Tides turn twice a day.']);
        expect(metaContents(chapterFile, 'DC.Date.created')).toEqual(['2023-11-02']);
        expect(metaContents(chapterFile, 'DC.Identifier.pageNumber')).toEqual(['5-9']);
        expect(metaContents(chapterFile, 'DC.Identifier.DOI')).toEqual(chapterDoi);
        expect(metaContents(chapterFile, 'DC.Source.ISSN')).toEqual([]);

        // A series with an "Online ISSN": the "PDF" link on the book's page
        // of "Coastal Notes" opens a view page carrying it (Rule 17).
        await visitor.goto(bookPath(tag, coastal.submissionId));
        const online = await followLink(visitor, formatLink(visitor, 'PDF'), VIEW_ADDRESS);
        expect(online.status).toBe(200);
        expect(metaContents(online, 'DC.Title')).toEqual(['Coastal Notes']);
        expect(metaContents(online, 'DC.Source.ISSN')).toEqual(['1234-5679']);

        // A chapter with a DOI, its box unticked: the window says why the
        // box does not count; unticked and saved, the sitemap still lists
        // the chapter's page after the book's and the entry opens it; the
        // window opens with the box ticked again (Rule 4; Settings bullet
        // 15; Fields, "What the sitemap lists").
        await screen.gotoEditorial(tidal.submissionId);
        await screen.selectPage('Chapters');
        const chapters = new ChapterList(page);
        const window = await chapters.openEdit('Chapter One Tides');
        await expect(window.titleBox()).toHaveValue('Chapter One Tides');
        await expect(window.chapterPageBox()).toBeChecked();
        await expect(window.doiNote()).toBeVisible();
        await window.chapterPageBox().uncheck();
        await window.save();
        const sitemap = await readSitemap(visitor, sitemapPath(tag));
        expect(sitemap.status).toBe(200);
        const bookEntry = sitemap.paths.indexOf(bookPage);
        expect(bookEntry).toBeGreaterThan(sitemap.paths.indexOf(at(tag, '/catalog')));
        expect(sitemap.paths[bookEntry + 1]).toBe(chapterPath);
        const listed = await readSource(visitor, sitemap.paths[bookEntry + 1]);
        expect(listed.status).toBe(200);
        await expect(visitor.getByRole('heading', {name: 'Chapter One Tides', level: 1})).toBeVisible();
        const reopened = await chapters.openEdit('Chapter One Tides');
        await expect(reopened.chapterPageBox()).toBeChecked();
    });

    test('S10: A press in two languages: its texts, and a book submitted in French', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const languages = ['en', 'fr_CA'];
        await seedPress(ompApi, tag, {
            context: {
                name: {en: 'Sea Letters', fr_CA: 'Lettres de mer'},
                supportedLocales: languages,
                supportedFormLocales: languages,
                supportedSubmissionLocales: languages,
            },
        });
        const {submissionId: bookId} = await seedBook(ompApi, tag, 'The sea', {
            published: true,
            locale: 'fr_CA',
            title: {en: 'The sea', fr_CA: 'La mer'},
            abstract: {en: 'The sea rises.', fr_CA: 'La mer monte.'},
            copyrightHolder: {en: 'Ada Author', fr_CA: 'Ada Author'},
            copyrightYear: 2024,
        });
        const page = await actorPage(asUser, `${tag}mg`);
        const englishHome = at(tag, '/en');
        const frenchHome = at(tag, '/fr_CA');

        // Control: before the first "Save", neither home page carries a
        // "description" tag, beside its generator tag (Rule 9).
        for (const address of [englishHome, frenchHome]) {
            const before = await readSource(visitor, address);
            expect(before.status, address).toBe(200);
            expect(pathOf(before.url), address).toBe(address);
            expect(metaContents(before, 'generator'), address).toHaveLength(1);
            expect(metaContents(before, 'description'), address).toEqual([]);
        }

        // The French boxes: "French" above the form shows its two boxes,
        // each labelled "French"; the English ones stay empty (Fields; Rule
        // 24).
        const form = await new DistributionSettings(page, tag).openSearchIndexing();
        await expect(form.form.locator('[id="searchIndexing-searchDescription-control-fr_CA"]')).toBeHidden();
        const french = await form.inLanguage('French', 'fr_CA');
        await expect(french.descriptionLabel).toHaveText('French');
        await expect(french.customTagsLabel).toHaveText('French');
        await expect(french.description).toHaveValue('');
        await expect(french.customTags).toHaveValue('');
        await french.description.fill('Lettres de la mer calme.');
        await french.customTags.fill('<meta name="u20-french" content="seul">');
        await expect(form.description).toHaveValue('');
        await expect(form.customTags).toHaveValue('');
        expect(await form.save()).toBe(200);

        // French alone: the English home page takes the French texts, the
        // English boxes being empty (Rules 9, 10).
        const alone = await readSource(visitor, englishHome);
        expect(pathOf(alone.url)).toBe(englishHome);
        expect(metaContents(alone, 'description')).toEqual(['Lettres de la mer calme.']);
        expect(metaContents(alone, 'u20-french')).toEqual(['seul']);

        // A text in each language: each home page carries its own and not
        // the other's (Rules 9, 10).
        await form.description.fill('Letters about still water.');
        await form.customTags.fill('<meta name="u20-english" content="only">');
        expect(await form.save()).toBe(200);
        const inEnglish = await readSource(visitor, englishHome);
        expect(metaContents(inEnglish, 'description')).toEqual(['Letters about still water.']);
        expect(metaContents(inEnglish, 'u20-english')).toEqual(['only']);
        expect(inEnglish.body).not.toContain('u20-french');
        const inFrench = await readSource(visitor, frenchHome);
        expect(pathOf(inFrench.url)).toBe(frenchHome);
        expect(metaContents(inFrench, 'description')).toEqual(['Lettres de la mer calme.']);
        expect(metaContents(inFrench, 'u20-french')).toEqual(['seul']);
        expect(inFrench.body).not.toContain('u20-english');

        // The French book, read in French: its own values in French, the
        // press's name in English (Rule 14; Fields, "What "Google Scholar
        // Indexing Plugin" writes").
        const frenchBook = await readSource(visitor, bookPath(`${tag}/fr_CA`, bookId));
        expect(frenchBook.status).toBe(200);
        expect(pathOf(frenchBook.url)).toBe(bookPath(`${tag}/fr_CA`, bookId));
        expect(metaContents(frenchBook, 'citation_title')).toEqual(['La mer']);
        expect(metaContents(frenchBook, 'citation_abstract')).toEqual(['La mer monte.']);
        expect(metaContents(frenchBook, 'citation_publisher')).toEqual(['Sea Letters']);

        // Its Dublin Core tags: the title, the other title, the abstract in
        // each language (in no fixed order), the press's name in English and
        // the copyright line in French (Rule 14; Fields, "What "Dublin Core
        // Indexing Plugin" writes"). The author tags are not read (A6 🐞).
        expect(metaContents(frenchBook, 'DC.Title')).toEqual(['La mer']);
        expect(metaContents(frenchBook, 'DC.Title.Alternative')).toEqual(['The sea']);
        expect(metaContents(frenchBook, 'DC.Description').sort()).toEqual(['La mer monte.', 'The sea rises.']);
        expect(metaContents(frenchBook, 'DC.Source')).toEqual(['Sea Letters']);
        expect(metaContents(frenchBook, 'DC.Rights')).toEqual(['© Ada Author 2024']);

        // The same page in English: the titles stay French, the copyright
        // line turns English (Rule 14).
        const englishBook = await readSource(visitor, bookPath(`${tag}/en`, bookId));
        expect(englishBook.status).toBe(200);
        expect(pathOf(englishBook.url)).toBe(bookPath(`${tag}/en`, bookId));
        expect(metaContents(englishBook, 'citation_title')).toEqual(['La mer']);
        expect(metaContents(englishBook, 'DC.Title')).toEqual(['La mer']);
        expect(metaContents(englishBook, 'DC.Rights')).toEqual(['Copyright (c) 2024 Ada Author']);
    });
});
