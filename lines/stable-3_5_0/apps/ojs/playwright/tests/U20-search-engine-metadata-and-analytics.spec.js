// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U20-search-engine-metadata-and-analytics.spec.js
 *
 * Search-engine metadata & analytics: the OJS suite of stable-3_5_0, one
 * test per canonical scenario a journal runs, S1–S8, S10 and S11, with the
 * {OJS} bullets inline ("Current", "Archive" and the issue pages in the
 * sitemap, "Future Tides" scheduled in an unpublished issue, the journal's
 * Google Scholar and Dublin Core tags). Scenario 9 {OMP} has no analogue on
 * a journal.
 * Spec: lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A1, A2, A3, A4, A5, A6, A7, A8, A9,
 * OJS1.
 *
 * Seeding: scenario endpoints only, as footnote s says; publicknowledge is
 * only read, signed out (S4). Every other scenario runs on its own scratch
 * journals, their paths the test's unique tag, with throwaway accounts (the
 * username twice as password): an Author (Ada Author) who submits every
 * article, a Journal Manager in S1, S2, S5–S8, S10 and S11, a Reader and a
 * Journal Manager in S3. The Site Administrator of S5 is the installer's
 * `admin`, whom every scratch journal enrols as a manager. No test passes
 * `plugins`: S6 and S8 change them on screen. S2's "Unpublish" and second
 * publish, S7's second version, and S11's issue "URL Path" and "Unpublish
 * Issue" are the screens'. Every signed-in actor gets its own `asUser`
 * context; the visitor is a browser context with an empty storage state
 * (patterns.md, parallel lesson 8).
 *
 * A page's source is the navigation's raw answer (what "view source" shows),
 * and the sitemap is read the same way and taken apart; every address is
 * compared by its path, since both are built from the install's base URL,
 * not the worker's port. Every absence is read settled and paired with a
 * positive control taken the same way (M4, M6): a sitemap's missing entries
 * beside the entries it lists, a missing tag beside the tags the same source
 * carries or carried one step earlier, a missing arrow beside the arrow the
 * same row shows once ticked. Everything here runs in the parallel `ojs`
 * project.
 *
 * No request leaves the machine: S8's visitor has Google's loader answered
 * with an empty script (stubGoogle), so the test asserts the app's part and
 * never the report to google-analytics.com, and S2's remote galley leads to
 * an example.org answered by the test (followOffSite).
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
    followOffSite,
    typePrefixAndItalicWord,
    headAsBuilt,
    DistributionSettings,
    PluginRow,
    HostedContexts,
} = require('../../../../shared/playwright/pages/SearchEngineMetadataPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {PublishScreen, IssuesScreen, ReaderArticle} = require('../pages/PublishSchedulePages.js');

const DESCRIPTION_HELP =
    'Provide a brief description (50-300 characters) of the journal which search engines can display when listing the journal in search results.';
const WIZARD_FIRST_TAB = 'Journal Settings';
const GENERATOR = /^Open Journal Systems \d+\.\d+\.\d+\.\d+$/;
const CUSTOM_TAG = '<meta name="u20-check" content="custom">';
const REMOTE_URL = 'https://example.org/tides';
/** The published issue most scenarios put their article in. */
const ISSUE = {volume: 1, number: 1, year: 2024};
const ISSUE_LABEL = 'Vol. 1 No. 1 (2024)';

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
    return `u20${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * A scratch journal with the throwaway Author (`${tag}au`, Ada Author) and,
 * with `manager`, a Journal Manager (`${tag}mg`), plus `extra` accounts and
 * context keys. Returns the createContext answer.
 */
async function seedJournal(ojsApi, tag, {manager = true, extra = [], ...keys} = {}) {
    return ojsApi.createContext({
        tag,
        users: [
            ...(manager ? [user(`${tag}mg`, 'Mona', 'Manager', ['manager'])] : []),
            user(`${tag}au`, 'Ada', 'Author', ['author']),
            ...extra,
        ],
        ...keys,
    });
}

/** An article (`title` a string or a locale map) submitted by the journal's Author; returns the submission answer ({submissionId, galleys}). */
async function seedArticle(ojsApi, tag, title, extra = {}) {
    return ojsApi.createSubmission({
        tag: `${tag}${(title.en || title).replace(/[^A-Za-z]/g, '').slice(0, 6).toLowerCase()}`,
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

/** A context's address (path) with an optional rest. */
function at(contextPath, rest = '') {
    return `/index.php/${contextPath}${rest}`;
}

/** An article's page (path). */
function articlePath(contextPath, submissionId) {
    return at(contextPath, `/article/view/${submissionId}`);
}

/** An issue's page (path). */
function issuePath(contextPath, issueId) {
    return at(contextPath, `/issue/view/${issueId}`);
}

/** Open an article's workflow on its "Title & Abstract", the newest version shown. */
async function openTitlePage(screen, submissionId) {
    await screen.gotoEditorial(submissionId);
    await screen.selectPage('Title & Abstract');
}

test.describe('Search-engine metadata & analytics', () => {
    test("S1: A new journal's sitemap", async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        await seedJournal(ojsApi, tag);
        const page = await actorPage(asUser, `${tag}mg`);

        // The "sitemap" link: the tab's intro under "Search Indexing"; the
        // word "sitemap" opens the journal's sitemap in a new tab (Rule 1;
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
        // "Editorial Masthead", "Contact", then a journal's "Search"; with no
        // published issue, no "Current" or "Archive" (Rules 2, 2b, 3; Fields,
        // "What the sitemap lists").
        expect(sitemap.paths).toEqual([
            at(tag),
            at(tag, '/user/register'),
            at(tag, '/login'),
            at(tag, '/about/submissions'),
            at(tag, '/about/editorialMasthead'),
            at(tag, '/about/contact'),
            at(tag, '/search'),
        ]);

        // Control: no "About the Journal" entry, beside the About pages
        // it lists (Rule 3; Settings bullet 11).
        expect(sitemap.paths).toContain(at(tag, '/about/submissions'));
        expect(sitemap.paths).not.toContain(at(tag, '/about'));
    });

    test('S2: Published work and announcements in the sitemap', async ({asUser, ojsApi, appContext, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const other = `${tag}b`;
        const future = {volume: 1, number: 2, year: 2026};
        const context = await seedJournal(ojsApi, tag, {
            enableAnnouncements: true,
            announcements: [{title: 'Call for Papers'}],
            issues: [{...ISSUE, published: true}, future],
        });
        const [issue1, issue2] = context.issues;
        const announcementId = context.announcements[0].id;
        const tidal = await seedArticle(ojsApi, tag, 'Tidal Patterns', {
            galleys: [
                {label: 'PDF', file: 'article.pdf'},
                {label: 'Remote', urlRemote: REMOTE_URL},
            ],
            published: true,
            issue: ISSUE,
        });
        const {submissionId: draftId} = await seedArticle(ojsApi, tag, 'Draft Study');
        const {submissionId: futureId} = await seedArticle(ojsApi, tag, 'Future Tides', {published: true, issue: future});
        const otherContext = await seedJournal(ojsApi, other, {manager: false, issues: [{...ISSUE, published: true}]});
        await seedArticle(ojsApi, other, 'Elsewhere', {published: true, issue: ISSUE});
        const tidalPage = articlePath(tag, tidal.submissionId);
        const galleyId = (label) => tidal.galleys.find((galley) => galley.label === label).id;
        const pdfEntry = at(tag, `/article/download/${tidal.submissionId}/${galleyId('PDF')}`);
        const remoteEntry = `${tidalPage}/${galleyId('Remote')}`;
        const tidalEntries = [tidalPage, pdfEntry, remoteEntry].sort();
        const articleEntries = (read) => read.paths.filter((p) => /\/article\//.test(p)).sort();
        const issueEntries = (read) => read.paths.filter((p) => /\/issue\/view\//.test(p));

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

        // Published work: the page of Vol. 1 No. 1 follows "Archive",
        // followed by the article's page of "Tidal Patterns" and one entry
        // for each of its two galleys, which stand in no fixed order (Rules
        // 2a, 2b; Fields, "What the sitemap lists").
        const archive = sitemap.paths.indexOf(at(tag, '/issue/archive'));
        expect(archive).toBeGreaterThan(0);
        expect(sitemap.paths.slice(archive + 1, archive + 3)).toEqual([issuePath(tag, issue1.id), tidalPage]);
        expect(sitemap.paths.slice(archive + 2, archive + 5).sort()).toEqual(tidalEntries);

        // Its galleys: the address the page's "citation_pdf_url" gives is the
        // "PDF" galley's entry, and "Remote"'s entry leads on to its own
        // address (Rule 4; Fields).
        const tidalSource = await readSource(visitor, tidalPage);
        expect(tidalSource.status).toBe(200);
        await expect(visitor.getByRole('heading', {name: 'Tidal Patterns', level: 1})).toBeVisible({timeout: 30_000});
        expect(metaContents(tidalSource, 'citation_pdf_url').map(pathOf)).toEqual([pdfEntry]);
        const remote = await followOffSite(visitor, remoteEntry, REMOTE_URL);
        expect(remote.location).toBe(REMOTE_URL);

        // Not in the sitemap: no entry opens "Draft Study" or "Future
        // Tides", none is the page of Vol. 1 No. 2, and none lies under the
        // second journal's address (Rules 2, 2a), beside the issue and the
        // article it lists.
        for (const path of sitemap.paths) {
            expect(path, 'no entry of the draft').not.toMatch(new RegExp(`/article/(view|download)/${draftId}(/|$)`));
            expect(path, 'no entry of the scheduled article').not.toMatch(new RegExp(`/article/(view|download)/${futureId}(/|$)`));
            expect(path, 'no entry under the second journal').not.toMatch(new RegExp(`^/index\\.php/${other}(/|$)`));
        }
        expect(sitemap.paths).not.toContain(issuePath(tag, issue2.id));
        expect(issueEntries(sitemap)).toEqual([issuePath(tag, issue1.id)]);
        expect(articleEntries(sitemap)).toEqual(tidalEntries);

        // Unpublished: "Unpublish" on the workflow; the reloaded sitemap
        // lists no entry of "Tidal Patterns" and still the page of Vol. 1
        // No. 1 (Rules 2, 2a; Fields, "What the sitemap lists").
        const page = await actorPage(asUser, `${tag}mg`);
        const screen = new PublishScreen(page, tag, {appContext});
        await openTitlePage(screen, tidal.submissionId);
        await screen.expectPublicationStatus('Published');
        await screen.confirmTakeBack(await screen.openTakeBackDialog('Unpublish'), 'Unpublish');
        await screen.expectPublicationStatus('Unscheduled');
        const unpublished = await readSitemap(visitor, sitemapPath(tag));
        expect(unpublished.status).toBe(200);
        expect(issueEntries(unpublished)).toEqual([issuePath(tag, issue1.id)]);
        expect(articleEntries(unpublished)).toEqual([]);

        // Published again: the issue was kept, so none is asked for; the
        // entry of its page is back (Rules 2, 2a).
        await screen.pressPublishDirect();
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
        const republished = await readSitemap(visitor, sitemapPath(tag));
        expect(republished.status).toBe(200);
        expect(republished.paths).toContain(tidalPage);

        // Control: the second journal's own sitemap lists its own Vol. 1
        // No. 1 (Rule 2).
        const second = await readSitemap(visitor, sitemapPath(other));
        expect(second.status).toBe(200);
        expect(second.paths[0]).toBe(at(other));
        expect(second.paths).toContain(issuePath(other, otherContext.issues[0].id));
    });

    test('S3: The site\'s index, and journals closed to visitors', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const open = `${tag}ow`;
        const members = `${tag}mo`;
        const hidden = `${tag}hb`;
        await seedJournal(ojsApi, open, {manager: false, context: {name: 'Open Waters'}});
        await seedJournal(ojsApi, members, {
            manager: false,
            context: {name: 'Members Only'},
            restrictSiteAccess: true,
            extra: [user(`${members}rd`, 'Rita', 'Reader', ['reader'])],
        });
        await seedJournal(ojsApi, hidden, {context: {name: 'Hidden Bay', enabled: false}});

        // The site's index: one sitemap address per journal enabled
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

        // A journal that requires sign-in: its sitemap lands on Login (Rule 6).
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

        // A journal not enabled publicly: signed out, its sitemap lands on
        // Login, whose source carries "robots" "noindex,nofollow" (Rules 6, 11).
        await visitor.goto(at(members, '/login/signOut'));
        const hiddenOut = await readSource(visitor, sitemapPath(hidden));
        expect(pathOf(hiddenOut.url)).toMatch(new RegExp(`^/index\\.php/${hidden}/login`));
        await expect(login.form).toBeVisible({timeout: 30_000});
        expect(metaContents(hiddenOut, 'robots')).toEqual(['noindex,nofollow']);

        // Its Journal Manager: the sitemap shows, home first; the home
        // page's and the Dashboard's sources carry the "robots" tag (Rules 6, 11).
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

    test('S4: Two interface languages, and the software\'s name', async ({ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        await seedJournal(ojsApi, tag, {manager: false});
        const pk = 'publicknowledge';

        // The English sitemap: every address but a PDF's download address
        // carries "/en/" after the journal's address, none "/fr_CA/" (Rule 4;
        // Settings bullet 14). Both languages are read as one snapshot, the French list the
        // English one's addresses in French: parallel tests publish on the
        // seeded journal between two single reads (readSitemapPair).
        const [english, french] = await readSitemapPair(visitor, pk);
        expect(english.status).toBe(200);
        expect(english.paths.length).toBeGreaterThan(3);
        // A PDF's download address carries no language (Rule 4).
        const pdf = new RegExp(`^/index\\.php/${pk}/article/download/`);
        for (const path of english.paths) {
            if (pdf.test(path)) continue;
            expect(path).toMatch(new RegExp(`^/index\\.php/${pk}/en(/|$)`));
            expect(path).not.toContain('/fr_CA');
        }

        // The French sitemap: every address but a PDF's download address
        // carries "/fr_CA/", none "/en/" (Rule 4).
        expect(french.status).toBe(200);
        expect(french.paths.length).toBe(english.paths.length);
        for (const path of french.paths) {
            if (pdf.test(path)) continue;
            expect(path).toMatch(new RegExp(`^/index\\.php/${pk}/fr_CA(/|$)`));
            expect(path).not.toMatch(/\/en(\/|$)/);
        }

        // The alternate links: the home page in English carries one per
        // language and an "x-default" to the address with no language;
        // "About the Journal" carries the same three, to itself (Rule 8).
        const home = await readSource(visitor, at(pk, '/en'));
        expect(home.status).toBe(200);
        const homeLinks = linksOf(home, 'alternate').filter((l) => l.hreflang);
        expect(homeLinks.map((l) => [l.hreflang, pathOf(l.href)]).sort()).toEqual(
            [
                ['en', at(pk, '/en')],
                ['fr-CA', at(pk, '/fr_CA')],
                ['x-default', at(pk)],
            ].sort()
        );
        const about = await readSource(visitor, at(pk, '/en/about'));
        expect(about.status).toBe(200);
        const aboutLinks = linksOf(about, 'alternate').filter((l) => l.hreflang);
        expect(aboutLinks).toHaveLength(3);
        const aboutTargets = Object.fromEntries(aboutLinks.map((l) => [l.hreflang, pathOf(l.href).replace(/\/index$/, '')]));
        expect(aboutTargets).toEqual({
            en: at(pk, '/en/about'),
            'fr-CA': at(pk, '/fr_CA/about'),
            'x-default': at(pk, '/about'),
        });

        // The software's name: a "generator" tag on the home page, the
        // journal's Login page and the site's home page (Rule 7).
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
        // link, beside the home page's own above (Rule 7).
        const notFound = await readSource(visitor, at(pk, '/en/no-such-page'));
        await expectNotFound(visitor, notFound);
        expect(metaContents(notFound, 'generator')).toEqual([]);
        expect(linksOf(notFound, 'alternate')).toEqual([]);

        // The site's index in each language: the seeded journal's entry
        // carries the language the index is read in, the scratch journal's
        // none (Rule 5).
        for (const locale of ['en', 'fr_CA']) {
            const index = await readSitemap(visitor, siteIndexPath({locale}));
            expect(index.status, locale).toBe(200);
            expect(index.root, locale).toBe('sitemapindex');
            const entriesOf = (path) => index.paths.filter((p) => p.startsWith(`${at(path)}/`));
            expect(entriesOf(pk), locale).toEqual([sitemapPath(pk, {locale})]);
            expect(entriesOf(tag), locale).toEqual([sitemapPath(tag)]);
        }

        // Control: the one-language scratch journal's home page carries no
        // "alternate" language link, beside its generator tag (Rule 8).
        const scratch = await readSource(visitor, at(tag));
        expect(scratch.status).toBe(200);
        expect(metaContents(scratch, 'generator')[0]).toMatch(GENERATOR);
        expect(linksOf(scratch, 'alternate').filter((l) => l.hreflang)).toEqual([]);
    });

    test('S5: "Description" and "Custom Tags" on the journal\'s pages', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const name = `Still Water ${tag}`;
        await seedJournal(ojsApi, tag, {context: {name}});
        const {submissionId: articleId} = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true});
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

        // Other public pages: the article's page and "About the Journal"
        // carry the custom tag and show "Plain words" at the top, and carry
        // no "description" tag (Rules 9, 10).
        for (const path of [articlePath(tag, articleId), at(tag, '/about')]) {
            const source = await readSource(visitor, path);
            expect(source.status, path).toBe(200);
            expect(source.body, path).toContain(CUSTOM_TAG);
            expect(metaContents(source, 'u20-check'), path).toEqual(['custom']);
            expect(metaContents(source, 'description'), path).toEqual([]);
            expect((await headAsBuilt(visitor, 'Plain words')).firstLines[0], path).toBe('Plain words');
        }

        // Pages without them: the Dashboard's source and the site's home
        // page's carry neither, beside their generator tags; nor does the
        // "404 Not Found" page (Rules 7, 10).
        const dashboard = await readSource(page, at(tag, '/dashboard'));
        expect(metaContents(dashboard, 'generator')).toHaveLength(1);
        expect(dashboard.body).not.toContain('u20-check');
        expect(dashboard.body).not.toContain('Plain words');
        const siteHome = await readSource(visitor, '/index.php/index');
        expect(metaContents(siteHome, 'generator')).toHaveLength(1);
        expect(siteHome.body).not.toContain('u20-check');
        expect(siteHome.body).not.toContain('Plain words');
        const notFound = await readSource(visitor, at(tag, '/no-such-page'));
        await expectNotFound(visitor, notFound);
        expect(notFound.body).not.toContain('u20-check');
        expect(notFound.body).not.toContain('Plain words');

        // The Settings Wizard: the Site Administrator's "Search Indexing"
        // side tab reads the description; replaced and saved, the manager's
        // tab and the home page's tag follow (Rule 24; Actors row 4).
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

    test('S6: The indexing plugins\' tags on a published article', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        await seedJournal(ojsApi, tag, {
            context: {name: 'Sea Letters', acronym: 'SL'},
            issues: [{...ISSUE, published: true}],
            enableDois: true,
            doiPrefix: '10.1234',
            enabledDoiTypes: ['publication'],
            doiCreationTime: 'publication',
        });
        const {submissionId: articleId, galleys} = await seedArticle(ojsApi, tag, 'Tidal Patterns', {
            abstract: 'Tides follow the moon.',
            citationsRaw: ['Moon, A. (2001). Tides.', 'Shore, B. (2010). Waves.'],
            copyrightHolder: 'Sea Letters',
            copyrightYear: 2024,
            datePublished: '2024-03-05',
            keywords: ['tides'],
            galleys: [{label: 'PDF', file: 'article.pdf'}],
            published: true,
            issue: ISSUE,
        });
        const page = await actorPage(asUser, `${tag}mg`);
        const article = articlePath(tag, articleId);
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

        // Google Scholar's tags (Rule 12; Fields, "What "Google Scholar
        // Indexing Plugin" writes").
        const source = await readSource(visitor, article);
        expect(source.status).toBe(200);
        expect(metaContents(source, 'gs_meta_revision')).toEqual(['1.1']);
        expect(metaContents(source, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(source, 'citation_author')).toEqual(['Ada Author']);
        expect(metaContents(source, 'citation_language')).toEqual(['en']);
        expect(metaContents(source, 'citation_abstract')).toEqual(['Tides follow the moon.']);
        expect(metaContents(source, 'citation_reference')).toHaveLength(2);
        expect(metaContents(source, 'citation_journal_title')).toEqual(['Sea Letters']);
        expect(metaContents(source, 'citation_journal_abbrev')).toEqual(['SL']);
        expect(metaContents(source, 'citation_date')).toEqual(['2024/03/05']);
        expect(metaContents(source, 'citation_volume')).toEqual(['1']);
        expect(metaContents(source, 'citation_issue')).toEqual(['1']);
        expect(metaContents(source, 'citation_keywords')).toEqual(['tides']);
        expect(metaContents(source, 'citation_abstract_html_url').map(pathOf)).toEqual([article]);
        expect(metaContents(source, 'citation_pdf_url').map(pathOf)).toEqual([
            at(tag, `/article/download/${articleId}/${galleys[0].id}`),
        ]);
        const dois = metaContents(source, 'citation_doi');
        expect(dois).toHaveLength(1);
        expect(dois[0]).toMatch(/^10\.1234\/.+/);
        // The article's own DOI: the one its page shows readers.
        await expect(visitor.getByRole('link', {name: `https://doi.org/${dois[0]}`, exact: true})).toBeVisible();

        // Dublin Core's tags, after the link naming its schema (Rule 12;
        // Fields, "What "Dublin Core Indexing Plugin" writes").
        expect(linksOf(source, 'schema.DC')).toHaveLength(1);
        const schemaAt = source.body.indexOf('rel="schema.DC"');
        const firstDc = source.body.indexOf('name="DC.');
        expect(schemaAt).toBeGreaterThan(0);
        expect(firstDc).toBeGreaterThan(schemaAt);
        expect(metaContents(source, 'DC.Title')).toEqual(['Tidal Patterns']);
        expect(metaContents(source, 'DC.Creator.PersonalName')).toEqual(['Ada Author']);
        expect(metaContents(source, 'DC.Date.created')).toEqual(['2024-03-05']);
        expect(metaContents(source, 'DC.Description')).toEqual(['Tides follow the moon.']);
        expect(metaContents(source, 'DC.Source')).toEqual(['Sea Letters']);
        expect(metaContents(source, 'DC.Type')).toEqual(['Text.Serial.Journal']);
        expect(metaContents(source, 'DC.Source.Volume')).toEqual(['1']);
        expect(metaContents(source, 'DC.Source.Issue')).toEqual(['1']);
        expect(metaContents(source, 'DC.Subject')).toEqual(['tides']);
        expect(metaContents(source, 'DC.Identifier.DOI')).toEqual(dois);
        expect(metaContents(source, 'DC.Rights')).toEqual(['Copyright (c) 2024 Sea Letters']);
        expect(metaContents(source, 'DC.Format')).toEqual(['application/pdf']);
        expect(metaContents(source, 'DC.Type.articleType')).toEqual(['Articles']);

        // Dublin Core off: the "Disable" window asks; "OK" and the notice.
        // The article's page carries no "DC." tag; the "citation_" tags
        // stay (Rule 15; Settings bullet 3).
        await dublinCore.goto();
        const asked = await dublinCore.setEnabled(false);
        expect(asked).toEqual({title: X.disableTitle, question: X.disableQuestion});
        await expect(dublinCore.notice(X.disabledNotice(X.plugins.dublinCore))).toBeVisible();
        const noDc = await readSource(visitor, article);
        expect(metasMatching(noDc, /^DC\./)).toEqual([]);
        expect(metaContents(noDc, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(noDc, 'gs_meta_revision')).toEqual(['1.1']);

        // Dublin Core on again: nothing asked, the notice; the "DC." tags
        // are back (Rule 15).
        expect(await dublinCore.setEnabled(true)).toBeNull();
        await expect(dublinCore.notice(X.enabledNotice(X.plugins.dublinCore))).toBeVisible();
        const dcBack = await readSource(visitor, article);
        expect(metaContents(dcBack, 'DC.Title')).toEqual(['Tidal Patterns']);
        expect(metaContents(dcBack, 'DC.Type.articleType')).toEqual(['Articles']);

        // Google Scholar off: no "gs_meta_revision" and no "citation_" tag;
        // the "DC." tags stay (Rule 15; Settings bullet 4).
        await scholar.goto();
        expect(await scholar.setEnabled(false)).toEqual({title: X.disableTitle, question: X.disableQuestion});
        await expect(scholar.notice(X.disabledNotice(X.plugins.googleScholar))).toBeVisible();
        const noGs = await readSource(visitor, article);
        expect(metaContents(noGs, 'gs_meta_revision')).toEqual([]);
        expect(metasMatching(noGs, /^citation_/)).toEqual([]);
        expect(metaContents(noGs, 'DC.Title')).toEqual(['Tidal Patterns']);

        // Google Scholar on again: the notice; its tags are back (Rule 15).
        expect(await scholar.setEnabled(true)).toBeNull();
        await expect(scholar.notice(X.enabledNotice(X.plugins.googleScholar))).toBeVisible();
        const gsBack = await readSource(visitor, article);
        expect(metaContents(gsBack, 'gs_meta_revision')).toEqual(['1.1']);
        expect(metaContents(gsBack, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(gsBack, 'citation_reference')).toHaveLength(2);
    });

    test("S7: An earlier version's page", async ({asUser, ojsApi, appContext, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        await seedJournal(ojsApi, tag, {issues: [{...ISSUE, published: true}]});
        const {submissionId: articleId} = await seedArticle(ojsApi, tag, 'Tidal Patterns', {
            datePublished: '2024-03-05',
            published: true,
            issue: ISSUE,
        });
        const article = articlePath(tag, articleId);
        const page = await actorPage(asUser, `${tag}mg`);
        const screen = new PublishScreen(page, tag, {appContext});

        // Control: before the new version was created, "citation_title"
        // reads "Tidal Patterns" (Rule 12).
        const first = await readSource(visitor, article);
        expect(metaContents(first, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(first, 'DC.Title')).toEqual(['Tidal Patterns']);

        // A new version: created, retitled "Tidal Patterns Revisited",
        // saved (U49 scenario 4). The article was published from
        // Copyediting, where the panel lands after "Yes", so the version's
        // page is opened afresh.
        await openTitlePage(screen, articleId);
        await screen.expectPublicationStatus('Published');
        await screen.createNewVersion();
        await openTitlePage(screen, articleId);
        await screen.expectVersion(2);
        await screen.expectPublicationStatus('Unpublished');
        await screen.saveTitle('Tidal Patterns Revisited');

        // The new version unpublished: the date tags keep the published
        // version's date, "citation_date" "2024/03/05" and "DC.Date.created"
        // "2024-03-05" (Rule 12; Fields, the date rows), beside the
        // published version's title the same source carries.
        const unpublished = await readSource(visitor, article);
        expect(unpublished.status).toBe(200);
        expect(metaContents(unpublished, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(unpublished, 'citation_date')).toEqual(['2024/03/05']);
        expect(metaContents(unpublished, 'DC.Date.created')).toEqual(['2024-03-05']);

        // Published (U49 scenario 5).
        await screen.pressPublishDirect('Publish');
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');

        // The current page: "citation_title" and "DC.Title" read "Tidal
        // Patterns Revisited" (Rule 12). Its date tags are not read (A8 ❓).
        const current = await readSource(visitor, article);
        expect(metaContents(current, 'citation_title')).toEqual(['Tidal Patterns Revisited']);
        expect(metaContents(current, 'DC.Title')).toEqual(['Tidal Patterns Revisited']);
        expect(metaContents(current, 'robots')).toEqual([]);

        // A prefix and italics in the title: typed on the published
        // version's page; both titles read them as plain text (Rule 12;
        // Fields, "citation_title", "DC.Title").
        await openTitlePage(screen, articleId);
        await screen.expectVersion(2);
        await screen.expectVersionLoaded();
        await typePrefixAndItalicWord(page, {prefix: 'The', word: 'Revisited'});
        await screen.pressEntrySave(true);
        const prefixed = await readSource(visitor, article);
        expect(metaContents(prefixed, 'citation_title')).toEqual(['The Tidal Patterns Revisited']);
        expect(metaContents(prefixed, 'DC.Title')).toEqual(['The Tidal Patterns Revisited']);

        // The earlier version's page, by its link under "Versions": no
        // "citation_" and no "DC." tag, "robots" "noindex", and a
        // "canonical" link to the current page (Rule 13).
        const versionLink = new ReaderArticle(visitor, tag)
            .versionLines()
            .getByRole('link', {name: '2024-03-05 (1)', exact: true});
        await expect(versionLink).toHaveCount(1);
        const navigated = visitor.waitForResponse((r) => r.request().isNavigationRequest() && r.request().frame() === visitor.mainFrame());
        await versionLink.click();
        const earlier = await sourceOf(visitor, await navigated);
        expect(earlier.status).toBe(200);
        expect(pathOf(earlier.url)).toMatch(new RegExp(`/article/view/${articleId}/version/\\d+$`));
        expect(metasMatching(earlier, /^citation_/)).toEqual([]);
        expect(metasMatching(earlier, /^DC\./)).toEqual([]);
        expect(metaContents(earlier, 'robots')).toEqual(['noindex']);
        expect(linksOf(earlier, 'canonical').map((l) => pathOf(l.href))).toEqual([article]);
        expect(metaContents(earlier, 'generator')).toHaveLength(1);
    });

    test('S8: "Google Analytics Plugin": the number and the script', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        await seedJournal(ojsApi, tag, {context: {name: `Tide Watch ${tag}`}});
        const {submissionId: articleId} = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true});
        const page = await actorPage(asUser, `${tag}mg`);
        const analytics = new PluginRow(page, tag, PLUGIN_IDS.googleAnalytics);
        const google = await stubGoogle(visitor);
        const dialogs = [];
        page.on('dialog', (d) => {
            dialogs.push(d.message());
            d.dismiss().catch(() => {});
        });

        // Off on a new journal: unticked under "Generic Plugins", no arrow
        // for "Settings", the description; the home page holds no
        // "googletagmanager" (Rules 18, 20).
        await analytics.goto();
        await expect(analytics.categoryHeading()).toHaveText('Generic Plugins');
        await expect(analytics.enabledBox).not.toBeChecked();
        await expect(analytics.arrow).toHaveCount(0);
        expect(flat(await analytics.description.innerText())).toMatch(new RegExp(`^${X.gaDescriptionStart.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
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

        // The script: the home page and the article's page each hold the
        // loader's address and the number, and the browser asks Google for
        // the script with the number (answered on the machine by the stub);
        // the page shows neither (Rule 19; Side effects).
        for (const path of [at(tag), articlePath(tag, articleId)]) {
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
        // generator tags (Rule 19).
        for (const [reader, path] of [
            [page, at(tag, '/dashboard')],
            [page, at(tag, '/management/settings/website')],
            [visitor, '/index.php/index'],
        ]) {
            const source = await readSource(reader, path);
            expect(metaContents(source, 'generator'), path).toHaveLength(1);
            expect(source.body, path).not.toContain('googletagmanager');
        }
        // Nor does the "404 Not Found" page (Rules 7, 19).
        const notFound = await readSource(visitor, at(tag, '/no-such-page'));
        await expectNotFound(visitor, notFound);
        expect(notFound.body).not.toContain('googletagmanager');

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

    test('S10: A journal in two languages: its texts, and an article submitted in French', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const locales = ['en', 'fr_CA'];
        await seedJournal(ojsApi, tag, {
            context: {
                name: {en: 'Sea Letters', fr_CA: 'Lettres de mer'},
                acronym: {en: 'SL', fr_CA: 'LM'},
                primaryLocale: 'en',
                supportedLocales: locales,
                supportedFormLocales: locales,
                supportedSubmissionLocales: locales,
            },
            sections: [{title: {en: 'Sea Articles', fr_CA: 'Articles de mer'}, abbrev: 'SEA'}],
            issues: [{...ISSUE, published: true}],
        });
        const {submissionId: articleId} = await seedArticle(ojsApi, tag, {en: 'The sea', fr_CA: 'La mer'}, {
            locale: 'fr_CA',
            abstract: {en: 'The sea rises.', fr_CA: 'La mer monte.'},
            copyrightHolder: {en: 'Ada Author', fr_CA: 'Ada Author'},
            copyrightYear: 2024,
            section: 'SEA',
            published: true,
            issue: ISSUE,
        });
        const englishHome = at(tag, '/en');
        const frenchHome = at(tag, '/fr_CA');

        // Control: before the first "Save", neither home page carries a
        // "description" tag, beside its generator tag (Rule 9).
        for (const path of [englishHome, frenchHome]) {
            const before = await readSource(visitor, path);
            expect(before.status, path).toBe(200);
            expect(metaContents(before, 'generator'), path).toHaveLength(1);
            expect(metaContents(before, 'description'), path).toEqual([]);
        }

        // The French boxes: "French" above the form shows its two boxes, each
        // labelled "French"; filled in French alone, "Saved" (Fields; Rule 24).
        const page = await actorPage(asUser, `${tag}mg`);
        const form = await new DistributionSettings(page, `${tag}/en`).openSearchIndexing();
        const french = await form.inLanguage('French', 'fr_CA');
        await expect(french.descriptionLabel).toHaveText('French');
        await expect(french.customTagsLabel).toHaveText('French');
        await expect(form.description).toHaveValue('');
        await expect(form.customTags).toHaveValue('');
        await french.description.fill('Lettres de la mer calme.');
        await french.customTags.fill('<meta name="u20-french" content="seul">');
        expect(await form.save()).toBe(200);

        // French alone: the English home page carries the French texts, the
        // English boxes being empty (Rules 9, 10).
        const fallback = await readSource(visitor, englishHome);
        expect(pathOf(fallback.url)).toBe(englishHome);
        expect(metaContents(fallback, 'description')).toEqual(['Lettres de la mer calme.']);
        expect(metaContents(fallback, 'u20-french')).toEqual(['seul']);

        // A text in each language: each home page carries its own language's
        // texts and not the other's (Rules 9, 10).
        await form.description.fill('Letters about still water.');
        await form.customTags.fill('<meta name="u20-english" content="only">');
        expect(await form.save()).toBe(200);
        const english = await readSource(visitor, englishHome);
        expect(metaContents(english, 'description')).toEqual(['Letters about still water.']);
        expect(metaContents(english, 'u20-english')).toEqual(['only']);
        expect(metaContents(english, 'u20-french')).toEqual([]);
        const inFrench = await readSource(visitor, frenchHome);
        expect(pathOf(inFrench.url)).toBe(frenchHome);
        expect(metaContents(inFrench, 'description')).toEqual(['Lettres de la mer calme.']);
        expect(metaContents(inFrench, 'u20-french')).toEqual(['seul']);
        expect(metaContents(inFrench, 'u20-english')).toEqual([]);

        // The French article, read in French: its own values in French, the
        // journal's in its primary language, English (Rule 14; Fields).
        const frenchPage = at(tag, `/fr_CA/article/view/${articleId}`);
        const readInFrench = await readSource(visitor, frenchPage);
        expect(readInFrench.status).toBe(200);
        expect(pathOf(readInFrench.url)).toBe(frenchPage);
        expect(metaContents(readInFrench, 'citation_title')).toEqual(['La mer']);
        expect(metaContents(readInFrench, 'citation_abstract')).toEqual(['La mer monte.']);
        expect(metaContents(readInFrench, 'citation_journal_title')).toEqual(['Sea Letters']);
        expect(metaContents(readInFrench, 'citation_journal_abbrev')).toEqual(['SL']);

        // Its Dublin Core tags: the abstract in each language (in no fixed
        // order), the copyright sentence in the page's language, the
        // journal's name and the section's title in English (Rule 14).
        expect(metaContents(readInFrench, 'DC.Title')).toEqual(['La mer']);
        expect(metaContents(readInFrench, 'DC.Title.Alternative')).toEqual(['The sea']);
        expect(metaContents(readInFrench, 'DC.Description').sort()).toEqual(['La mer monte.', 'The sea rises.']);
        expect(metaContents(readInFrench, 'DC.Source')).toEqual(['Sea Letters']);
        expect(metaContents(readInFrench, 'DC.Rights')).toEqual(['© Ada Author 2024']);
        expect(metaContents(readInFrench, 'DC.Type.articleType')).toEqual(['Sea Articles']);

        // The same page in English: both titles still read "La mer", and
        // "DC.Rights" is in English (Rule 14). The author tags are not read
        // (A6 🐞).
        const englishPage = at(tag, `/en/article/view/${articleId}`);
        const readInEnglish = await readSource(visitor, englishPage);
        expect(readInEnglish.status).toBe(200);
        expect(pathOf(readInEnglish.url)).toBe(englishPage);
        expect(metaContents(readInEnglish, 'citation_title')).toEqual(['La mer']);
        expect(metaContents(readInEnglish, 'DC.Title')).toEqual(['La mer']);
        expect(metaContents(readInEnglish, 'DC.Rights')).toEqual(['Copyright (c) 2024 Ada Author']);
    });

    test("S11: The issues in a journal's sitemap", async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const winterIssue = {volume: 1, number: 2, year: 2025};
        const winterLabel = 'Vol. 1 No. 2 (2025)';
        const context = await seedJournal(ojsApi, tag, {
            issues: [
                {...ISSUE, published: true},
                {...winterIssue, published: true},
            ],
        });
        const [issue1, issue2] = context.issues;
        const {submissionId: tidalId} = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true, issue: ISSUE});
        const {submissionId: winterId} = await seedArticle(ojsApi, tag, 'Winter Tides', {published: true, issue: winterIssue});
        const currentPath = at(tag, '/issue/current');
        const archivePath = at(tag, '/issue/archive');
        const tidalPair = [issuePath(tag, issue1.id), articlePath(tag, tidalId)];
        const winterPair = [issuePath(tag, issue2.id), articlePath(tag, winterId)];
        const issuesAndArticles = (read) => read.paths.filter((p) => /\/(issue|article)\//.test(p));
        const articleLink = (title) => visitor.locator('.pkp_structure_main').getByRole('link', {name: title, exact: true});
        const noCurrentIssue = visitor.getByRole('heading', {name: 'No Current Issue', level: 1});
        /** The page on screen is an issue's, with its one article. */
        const expectIssuePage = async (label, title) => {
            await expect(visitor.getByRole('heading', {name: label, level: 1})).toBeVisible({timeout: 30_000});
            await expect(articleLink(title)).toBeVisible();
        };

        // Issue by issue: "Current", "Archive", then each issue's page
        // followed by the page of its own article (Rules 2a, 2b).
        const sitemap = await readSitemap(visitor, sitemapPath(tag));
        expect(sitemap.status).toBe(200);
        const listed = issuesAndArticles(sitemap);
        expect(listed.slice(0, 2)).toEqual([currentPath, archivePath]);
        expect(listed).toHaveLength(6);
        for (const [issue, article] of [tidalPair, winterPair]) {
            const place = sitemap.paths.indexOf(issue);
            expect(place, issue).toBeGreaterThan(sitemap.paths.indexOf(archivePath));
            expect(sitemap.paths[place + 1]).toBe(article);
        }

        // Control: the "Current" entry opens Vol. 1 No. 2, with "Winter
        // Tides", and no "No Current Issue" (Rule 2b).
        await visitor.goto(currentPath);
        await expectIssuePage(winterLabel, 'Winter Tides');
        await expect(noCurrentIssue).toHaveCount(0);

        // An issue with a "URL Path": its entry keeps the issue's number and
        // no address holds the path; both addresses show the issue (Rule 4).
        const issues = new IssuesScreen(await actorPage(asUser, `${tag}mg`), tag);
        await issues.setUrlPath(ISSUE_LABEL, 'spring-issue');
        const withPath = await readSitemap(visitor, sitemapPath(tag));
        expect(withPath.status).toBe(200);
        expect(withPath.paths).toEqual(sitemap.paths);
        expect(withPath.body).not.toContain('spring-issue');
        for (const address of [tidalPair[0], at(tag, '/issue/view/spring-issue')]) {
            const opened = await visitor.goto(address);
            expect(opened?.status(), address).toBe(200);
            await expectIssuePage(ISSUE_LABEL, 'Tidal Patterns');
        }

        // The current issue unpublished: its entry and "Winter Tides"'s are
        // gone, "Current", "Archive" and the other issue's stay; "Current"
        // reads "No Current Issue" (Rules 2a, 2b).
        await issues.unpublish(winterLabel);
        const afterUnpublish = await readSitemap(visitor, sitemapPath(tag));
        expect(afterUnpublish.status).toBe(200);
        expect(issuesAndArticles(afterUnpublish)).toEqual([currentPath, archivePath, ...tidalPair]);
        await visitor.goto(currentPath);
        await expect(noCurrentIssue).toBeVisible({timeout: 30_000});
        await expect(articleLink('Winter Tides')).toHaveCount(0);
    });
});
