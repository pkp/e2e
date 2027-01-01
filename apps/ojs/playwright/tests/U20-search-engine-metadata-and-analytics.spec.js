// @ts-check
/**
 * @file playwright/tests/U20-search-engine-metadata-and-analytics.spec.js
 *
 * Search-engine metadata & analytics — OJS suite, one test per canonical
 * scenario: S1–S8, S10 and S11, all common to the three apps, with the
 * {OJS} bullets inline ("Search", "Current", "Archive", the issue pages and
 * the galleys' addresses in the sitemap, "Future Tides" scheduled in an
 * unpublished issue, the current issue unpublished, the journal's Google
 * Scholar and Dublin Core tags, the article in French) and the {OMP} and
 * {OPS} bullets skipped. S9 is {OMP} alone.
 * Spec: docs/specs/U20-search-engine-metadata-and-analytics.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A1 🐞, A2 🐞, A5 🐞, A6 🐞 (S11 reads no author tag of "Marées"), A7 🐞,
 *   OJS1 🐞 (no "DC.Source.URI" is read), OJS3 🐞.
 * - A3 ❓, A4 ❓, A8 ❓ (S7 reads no date tag once the new version is
 *   published), A9 ❓, A10 ❓, OJS4 ❓.
 *
 * Seeding: scenario endpoints only, as footnote s says; publicknowledge and
 * the seeded roster are only read (S4, signed out). Every other scenario
 * runs on its own scratch journals, their paths the test's unique tag,
 * with throwaway accounts (the username twice as password): an Author
 * (Ada Author) who submits every article, a Journal Manager in S1, S2,
 * S5–S8, S10 and S11, a Reader and a Journal Manager in S3. The Site
 * Administrator of S5 is the installer's `admin`, whom every scratch journal enrols as a
 * manager. No test passes `plugins`: the plugins are as a new journal has
 * them and S6 and S8 change them on screen; "Description", "Custom Tags"
 * and the Google Analytics number are typed on their own screens. The
 * later versions of S7 and S10 are the screens' ("Create New Version"), and
 * so are the "Prefix", the two contributors that are no persons and the
 * publish of S6's "Salt and sea", which no key covers. Every
 * signed-in actor gets its own `asUser` context; the visitor is a browser
 * context with an empty storage state (patterns.md, parallel lesson 8).
 * A page's source is the navigation's raw answer (what "view source"
 * shows), and the sitemap is read the same way and taken apart; the
 * addresses both carry are built from the install's base URL, not the
 * worker's port, so every address is compared by its path. Every Settings
 * › Website › "Plugins" load fires the Plugin Gallery grid's server 500
 * (U62's finding): not asserted here. Every absence is read settled and
 * paired with a positive control taken the same way (M4, M6): a sitemap's
 * missing entries beside the entries it lists, a missing tag beside the
 * tags the same source carries or carried one step earlier, a missing
 * arrow beside the arrow the same row shows once ticked. S6's remote galley
 * names example.org: its address is read from the answer that leads on to
 * it, never opened. Everything here
 * runs in the parallel `ojs` project: each test's settings and plugins are
 * its own scratch journal's.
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
    readNotFound,
    leadsTo,
    metaContents,
    metasMatching,
    linksOf,
    headAsBuilt,
    DistributionSettings,
    PluginRow,
    HostedContexts,
    createVersion,
    addContributor,
} = require('../../../../shared/playwright/pages/SearchEngineMetadataPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {ArticleLandingPage} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {SettingsPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {DoiSettings} = require('../../../../shared/playwright/pages/DoisPages.js');
const {IssuesAdmin, ISSUES_TEXT, ISSUES_REQUEST} = require('../../../../shared/playwright/pages/IssuesPages.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');

const DESCRIPTION_HELP =
    'Provide a brief description (50-300 characters) of the journal which search engines can display when listing the journal in search results.';
const WIZARD_FIRST_TAB = 'Journal Settings';
const GENERATOR = /^Open Journal Systems \d+\.\d+\.\d+\.\d+$/;
const CUSTOM_TAG = '<meta name="u20-check" content="custom">';
const REMOTE_PDF = 'https://example.org/remote.pdf';
const FRENCH_TAG = '<meta name="u20-french" content="oui">';
const PUBLISH_QUESTION = 'Are you sure you want to publish this?';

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

/**
 * An article submitted by the journal's Author; `extra` may give the title
 * again as a locale map. Returns the createSubmission answer.
 */
async function seedItem(ojsApi, tag, title, extra = {}) {
    return ojsApi.createSubmission({
        tag: `${tag}${title.replace(/[^A-Za-z]/g, '').slice(0, 6).toLowerCase()}`,
        context: tag,
        submitter: `${tag}au`,
        title,
        ...extra,
    });
}

/** seedItem, returning the submission id alone. */
async function seedArticle(ojsApi, tag, title, extra = {}) {
    return (await seedItem(ojsApi, tag, title, extra)).submissionId;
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

/** A PDF galley's download address (path). */
function downloadPath(contextPath, submissionId, galleyId) {
    return at(contextPath, `/article/download/${submissionId}/${galleyId}`);
}

/** The tags of a source that carry the journal's name and initials, by tag. */
function nameTags(source) {
    return Object.fromEntries(
        ['citation_journal_title', 'citation_journal_abbrev', 'DC.Source'].map((name) => [name, metaContents(source, name)])
    );
}

/** What nameTags reads under a journal's name and initials. */
function named(name, initials) {
    return {citation_journal_title: [name], citation_journal_abbrev: [initials], 'DC.Source': [name]};
}

/**
 * Publish the version shown on the workflow: the publish button, the
 * "Review Publishing Details" panel when it opens (its version selects
 * filled only when empty; the page object returns it once its "Issue
 * Assignment" preselection is in; the U13 S3 flake), then the window's
 * "Publish". The page object presses a swallowed press again (U49 fn-k).
 * `noIssue` chooses "Don't Assign To An Issue" in the panel; `inIssue` names
 * the issue the window must say the article is published in.
 *
 * @param {PublishScreen} pub
 * @param {{noIssue?: boolean, inIssue?: string}} [options]
 */
async function publishShown(pub, {noIssue = false, inIssue = ''} = {}) {
    const confirmation = pub.confirmationDialog(PUBLISH_QUESTION);
    const panel = await pub.pressPublish({or: confirmation});
    if (panel) {
        const stage = panel.locator('select[name="versionStage"]');
        if (!(await stage.inputValue())) await stage.selectOption('VoR');
        const minor = panel.locator('select[name="versionIsMinor"]');
        if ((await minor.isVisible()) && !(await minor.inputValue())) await minor.selectOption('false');
        if (noIssue) await panel.getByRole('radio', {name: "Don't Assign To An Issue"}).check();
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
    }
    await expect(confirmation).toBeVisible({timeout: 30_000});
    if (inIssue) await expect(confirmation).toContainText(`published immediately in ${inIssue}`);
    await pub.confirmPublish(confirmation, 'Publish');
    await pub.expectStatus('Published');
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

    test('S2: Published work and announcements in the sitemap', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const other = `${tag}b`;
        const context = await seedJournal(ojsApi, tag, {
            enableAnnouncements: true,
            announcements: [{title: 'Call for Papers'}],
            // The last published entry is the current issue.
            issues: [
                {volume: 9, number: 4, year: 2023, published: true},
                {volume: 1, number: 1, year: 2024, published: true},
                {volume: 1, number: 2, year: 2026},
            ],
        });
        const [backIssue, issue1, issue2] = context.issues;
        const announcementId = context.announcements[0].id;
        const tidal = await seedItem(ojsApi, tag, 'Tidal Patterns', {
            galleys: [{label: 'PDF', file: 'article.pdf'}],
            published: true,
            issue: {volume: 1, number: 1, year: 2024},
        });
        const tidalId = tidal.submissionId;
        const tidalPdf = downloadPath(tag, tidalId, tidal.galleys[0].id);
        const draftId = await seedArticle(ojsApi, tag, 'Draft Study');
        const futureId = await seedArticle(ojsApi, tag, 'Future Tides', {published: true, issue: {volume: 1, number: 2, year: 2026}});
        const otherContext = await seedJournal(ojsApi, other, {manager: false, issues: [{volume: 1, number: 1, year: 2024, published: true}]});
        const elsewhereId = await seedArticle(ojsApi, other, 'Elsewhere', {published: true, issue: {volume: 1, number: 1, year: 2024}});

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

        // Published work: the pages of Vol. 1 No. 1 and Vol. 9 No. 4 follow
        // "Archive", and the article's page of "Tidal Patterns" is listed,
        // followed by its "PDF" galley's download address (Rules 2a, 2b).
        const issuePage = (issue) => at(tag, `/issue/view/${issue.id}`);
        const archive = sitemap.paths.indexOf(at(tag, '/issue/archive'));
        expect(archive).toBeGreaterThan(0);
        const issuePages = sitemap.paths.filter((path) => path.startsWith(at(tag, '/issue/view/')));
        expect([...issuePages].sort()).toEqual([issuePage(issue1), issuePage(backIssue)].sort());
        expect(issuePages).toContain(sitemap.paths[archive + 1]);
        const listedAt = sitemap.paths.indexOf(articlePath(tag, tidalId));
        expect(listedAt).toBeGreaterThan(archive);
        expect(sitemap.paths[listedAt + 1]).toBe(tidalPdf);

        // Not in the sitemap: no entry opens "Draft Study" or "Future
        // Tides", none is the page of Vol. 1 No. 2, and none lies under the
        // second journal's address (Rule 2), beside the issue it lists.
        for (const path of sitemap.paths) {
            expect(path, 'no entry of the draft').not.toMatch(new RegExp(`/article/view/${draftId}(/|$)`));
            expect(path, 'no entry of the scheduled article').not.toMatch(new RegExp(`/article/view/${futureId}(/|$)`));
            expect(path, 'no entry under the second journal').not.toMatch(new RegExp(`^/index\\.php/${other}(/|$)`));
        }
        expect(sitemap.paths).not.toContain(at(tag, `/issue/view/${issue2.id}`));
        expect(sitemap.paths).toContain(at(tag, `/issue/view/${issue1.id}`));

        // Unpublished: the article's page and its galley's address are gone,
        // its issue still listed (Rule 2).
        const ofTidal = (list) => list.paths.filter((path) => new RegExp(`/article/(view|download)/${tidalId}(/|$)`).test(path));
        expect(ofTidal(sitemap)).toEqual([articlePath(tag, tidalId), tidalPdf]);
        const page = await actorPage(asUser, `${tag}mg`);
        const pub = new PublishScreen(page, tag);
        await pub.gotoWorkflow(tidalId);
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Published');
        await pub.unpublish();
        const unpublished = await readSitemap(visitor, sitemapPath(tag));
        expect(unpublished.status).toBe(200);
        expect(unpublished.paths).toContain(issuePage(issue1));
        expect(ofTidal(unpublished)).toEqual([]);

        // Published again, in Vol. 1 No. 1 as before: both are back (Rule 2).
        await publishShown(pub, {inIssue: 'Vol. 1 No. 1 (2024)'});
        const back = await readSitemap(visitor, sitemapPath(tag));
        expect(ofTidal(back)).toEqual([articlePath(tag, tidalId), tidalPdf]);

        // The current issue unpublished: its page and the article's are
        // gone; "Current", "Archive" and the back issue stay, and "Current"
        // opens "No Current Issue" (Rules 2a, 2b).
        const issues = new IssuesAdmin(page, tag);
        await issues.goto('Back Issues');
        const question = await issues.openQuestion('Back Issues', 'Vol. 1 No. 1 (2024)', 'Unpublish Issue', ISSUES_TEXT.unpublishQuestion);
        await issues.answer(question, 'OK', ISSUES_REQUEST.unpublish);
        await expect(issues.names('Back Issues')).toHaveText(['Vol. 9 No. 4 (2023)']);
        const noCurrent = await readSitemap(visitor, sitemapPath(tag));
        expect(noCurrent.status).toBe(200);
        expect(noCurrent.paths).toContain(at(tag, '/issue/current'));
        expect(noCurrent.paths).toContain(at(tag, '/issue/archive'));
        expect(noCurrent.paths.filter((path) => path.startsWith(at(tag, '/issue/view/')))).toEqual([issuePage(backIssue)]);
        expect(ofTidal(noCurrent)).toEqual([]);
        await visitor.goto(at(tag, '/issue/current'));
        await expect(visitor.getByRole('heading', {name: ISSUES_TEXT.noCurrentIssue, level: 1})).toBeVisible({timeout: 30_000});

        // Control: the second journal's own sitemap lists the page of
        // "Elsewhere" and its own Vol. 1 No. 1 (Rule 2).
        const second = await readSitemap(visitor, sitemapPath(other));
        expect(second.status).toBe(200);
        expect(second.paths).toContain(articlePath(other, elsewhereId));
        expect(second.paths).toContain(at(other, `/issue/view/${otherContext.issues[0].id}`));
        expect(second.paths[0]).toBe(at(other));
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

        // The English sitemap: every address carries "/en/" after the
        // journal's address, none "/fr_CA/" (Rule 4; Settings bullet 14).
        // Both languages are read as one snapshot, the French list the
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

        // The "404 Not Found" page: neither a "generator" tag nor an
        // "alternate" link, which the home page above carries (Rule 7).
        const missing = await readNotFound(visitor, at(pk, '/en/no-such-page'));
        expect(metaContents(missing, 'generator')).toEqual([]);
        expect(linksOf(missing, 'alternate')).toEqual([]);

        // The site's index in English, then in French: the seeded journal's
        // sitemap in that language, the scratch journal's with none (Rule 5;
        // Settings bullet 14). Other tests' journals are listed beside them.
        for (const locale of ['en', 'fr_CA']) {
            const index = await readSitemap(visitor, sitemapPath('index', {locale}));
            expect(index.status, locale).toBe(200);
            expect(index.root, locale).toBe('sitemapindex');
            expect(index.paths.filter((path) => path.startsWith(`${at(pk)}/`)), locale).toEqual([sitemapPath(pk, {locale})]);
            expect(index.paths.filter((path) => path.startsWith(`${at(tag)}/`)), locale).toEqual([sitemapPath(tag)]);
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
        const articleId = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true});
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
        // page's carry neither, beside their generator tags (Rule 10).
        const dashboard = await readSource(page, at(tag, '/dashboard'));
        expect(metaContents(dashboard, 'generator')).toHaveLength(1);
        expect(dashboard.body).not.toContain('u20-check');
        expect(dashboard.body).not.toContain('Plain words');
        const siteHome = await readSource(visitor, '/index.php/index');
        expect(metaContents(siteHome, 'generator')).toHaveLength(1);
        expect(siteHome.body).not.toContain('u20-check');
        expect(siteHome.body).not.toContain('Plain words');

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
            issues: [{volume: 1, number: 1, year: 2024, published: true}],
            enableDois: true,
            doiPrefix: '10.1234',
            doiCreationTime: 'publication',
        });
        const tidal = await seedItem(ojsApi, tag, 'Tidal Patterns', {
            abstract: 'Tides follow the moon.',
            citationsRaw: ['Moon, A. (2001). Tides.', 'Shore, B. (2010). Waves.'],
            datePublished: '2024-03-05',
            keywords: ['tides'],
            galleys: [
                {label: 'PDF', file: 'article.pdf'},
                {label: 'Remote PDF', urlRemote: REMOTE_PDF},
            ],
            published: true,
            issue: {volume: 1, number: 1, year: 2024},
        });
        const articleId = tidal.submissionId;
        const [pdfGalley, remoteGalley] = tidal.galleys;
        const page = await actorPage(asUser, `${tag}mg`);
        const article = articlePath(tag, articleId);

        // The given "Salt and sea", finished on screen: an organization and
        // an anonymous contributor after Ada Author, "The" in "Prefix", then
        // published in no issue (no key covers them; footnote s).
        const salt = await seedItem(ojsApi, tag, 'Salt and sea', {title: 'Salt and <em>sea</em>'});
        const pub = new PublishScreen(page, tag);
        await pub.gotoVersionPage(salt.submissionId, salt.publicationId, 'contributors', 'Contributors');
        await addContributor(page, 'Organization or group', {organizationName: 'Tide Collective', country: 'Canada'});
        await pub.gotoVersionPage(salt.submissionId, salt.publicationId, 'contributors', 'Contributors');
        await addContributor(page, 'Anonymous');
        await pub.gotoVersionPage(salt.submissionId, salt.publicationId, 'titleAbstract', 'Title & Abstract');
        await page.locator('input[name="prefix-en"]').fill('The');
        await pub.save();
        await publishShown(pub, {noIssue: true});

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
        expect(metaContents(source, 'citation_pdf_url')).toHaveLength(1);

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
        expect(metaContents(source, 'DC.Format')).toEqual(['application/pdf']);
        expect(metaContents(source, 'DC.Type.articleType')).toEqual(['Articles']);

        // The DOI: "citation_doi" and "DC.Identifier.DOI" hold the one the
        // page shows after "DOI:" (Fields, the two tag tables).
        const doiLink = new ArticleLandingPage(visitor, tag).doiLink();
        await expect(doiLink).toHaveText(/10\.1234\/\S+/);
        const doi = flat(await doiLink.innerText()).replace(/^.*?(?=10\.1234\/)/, '');
        expect(metaContents(source, 'citation_doi')).toEqual([doi]);
        expect(metaContents(source, 'DC.Identifier.DOI')).toEqual([doi]);

        // A prefix, formatting and other contributors: both titles read "The
        // Salt and sea" with no markup, and the author tags the three names
        // in the list's order (Fields, the two tag tables).
        const saltSource = await readSource(visitor, articlePath(tag, salt.submissionId));
        expect(saltSource.status).toBe(200);
        const names = ['Ada Author', 'Tide Collective', 'Anonymous'];
        expect(metaContents(saltSource, 'citation_title')).toEqual(['The Salt and sea']);
        expect(metaContents(saltSource, 'citation_author')).toEqual(names);
        expect(metaContents(saltSource, 'DC.Title')).toEqual(['The Salt and sea']);
        expect(metaContents(saltSource, 'DC.Creator.PersonalName')).toEqual(names);

        // A remote galley: the one "citation_pdf_url" is the "PDF" galley's
        // and there is no "citation_fulltext_html_url"; the sitemap lists,
        // after the article's page, that address, then the remote galley's,
        // which leads on to the other site (read from the answer, never
        // opened) (Fields; Rule 4).
        const pdfUrl = downloadPath(tag, articleId, pdfGalley.id);
        const remoteUrl = at(tag, `/article/view/${articleId}/${remoteGalley.id}`);
        expect(metaContents(source, 'citation_pdf_url').map(pathOf)).toEqual([pdfUrl]);
        expect(metaContents(source, 'citation_fulltext_html_url')).toEqual([]);
        const sitemap = await readSitemap(visitor, sitemapPath(tag));
        const articleAt = sitemap.paths.indexOf(article);
        expect(articleAt).toBeGreaterThan(0);
        expect(sitemap.paths.slice(articleAt, articleAt + 3)).toEqual([article, pdfUrl, remoteUrl]);
        expect(await leadsTo(visitor, remoteUrl)).toBe(REMOTE_PDF);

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

    test("S7: An earlier version's page", async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        await seedJournal(ojsApi, tag);
        // Published with the date 2024-03-05, in no issue (a seed without
        // one publishes at once; footnote s).
        const articleId = await seedArticle(ojsApi, tag, 'Tidal Patterns', {datePublished: '2024-03-05', published: true});
        const article = articlePath(tag, articleId);
        const page = await actorPage(asUser, `${tag}mg`);
        const pub = new PublishScreen(page, tag);

        // Control: before the new version was created, "citation_title"
        // reads "Tidal Patterns" (Rule 12).
        const first = await readSource(visitor, article);
        expect(metaContents(first, 'citation_title')).toEqual(['Tidal Patterns']);
        expect(metaContents(first, 'DC.Title')).toEqual(['Tidal Patterns']);

        // A new version: created, retitled "Tidal Patterns Revisited",
        // saved (U49 scenario 4).
        await pub.gotoWorkflow(articleId);
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Published');
        const dialog = await pub.openCreateVersionDialog();
        await pub.confirmVersionDialog(dialog);
        await pub.openVersionEntry('Version of Record 1.1', 'Title & Abstract');
        await pub.setRichText('titleAbstract-title-control-en', 'Tidal Patterns Revisited');
        await pub.save();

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
        await publishShown(pub);

        // The current page: "citation_title" and "DC.Title" read "Tidal
        // Patterns Revisited" (Rule 12). Its date tags are not read (A8 ❓).
        const current = await readSource(visitor, article);
        expect(metaContents(current, 'citation_title')).toEqual(['Tidal Patterns Revisited']);
        expect(metaContents(current, 'DC.Title')).toEqual(['Tidal Patterns Revisited']);
        expect(metaContents(current, 'robots')).toEqual([]);

        // The earlier version's page, by its link under "Versions": no
        // "citation_" and no "DC." tag, "robots" "noindex", and a
        // "canonical" link to the current page (Rule 13).
        const versionLink = visitor
            .locator('.item.published .versions li')
            .filter({hasText: 'Version of Record 1.0'})
            .getByRole('link');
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
        const articleId = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true});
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

        // The "404 Not Found" page: no "googletagmanager", with the number
        // the home page above carries still saved (Rules 7, 19).
        const missing = await readNotFound(visitor, at(tag, '/no-such-page'));
        expect(missing.body).not.toContain('googletagmanager');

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

    test('S10: The journal renamed after publication', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s10', testInfo);
        // "Masthead" refuses a "Save" without a country, "DOIs" one without
        // a prefix (footnote s).
        await seedJournal(ojsApi, tag, {
            context: {name: 'Old Tides', acronym: 'OTD', country: 'CA'},
            doiPrefix: '10.1234',
            doiVersioning: false,
        });
        const tidal = await seedItem(ojsApi, tag, 'Tidal Patterns', {published: true});
        const later = await seedItem(ojsApi, tag, 'Later Tides');
        const article = articlePath(tag, tidal.submissionId);
        const page = await actorPage(asUser, `${tag}mg`);
        const pub = new PublishScreen(page, tag);

        // Control: before the journal was renamed, the tags of its name read
        // "Old Tides" (Rule 12c).
        const before = await readSource(visitor, article);
        expect(before.status).toBe(200);
        expect(nameTags(before)).toEqual(named('Old Tides', 'OTD'));

        // Renamed: "Masthead", the title and the initials, "Save".
        const masthead = await new SettingsPages(page, tag).openJournalTab('Masthead');
        await expect(masthead.control('masthead-name-control')).toHaveValue('Old Tides');
        await expect(masthead.control('masthead-acronym-control')).toHaveValue('OTD');
        await masthead.control('masthead-name-control').fill('New Tides');
        await masthead.control('masthead-acronym-control').fill('NTD');
        await masthead.save();

        // The article published before keeps the old name (Rule 12c).
        expect(nameTags(await readSource(visitor, article))).toEqual(named('Old Tides', 'OTD'));

        // An article published after carries the new one (Rule 12c).
        await pub.gotoVersionPage(later.submissionId, later.publicationId, 'titleAbstract', 'Title & Abstract');
        await publishShown(pub);
        const laterSource = await readSource(visitor, articlePath(tag, later.submissionId));
        expect(metaContents(laterSource, 'citation_title')).toEqual(['Later Tides']);
        expect(nameTags(laterSource)).toEqual(named('New Tides', 'NTD'));

        // A major version, "DOI Versioning" "No": retitled and published,
        // it reads its own title and still the old name (Rule 12c; Settings
        // bullet 17).
        await pub.gotoVersionPage(tidal.submissionId, tidal.publicationId, 'titleAbstract', 'Title & Abstract');
        await pub.expectStatus('Published');
        const second = await createVersion(page, 'Major Revision');
        await pub.gotoVersionPage(tidal.submissionId, second, 'titleAbstract', 'Title & Abstract');
        await pub.setRichText('titleAbstract-title-control-en', 'Tidal Patterns Revisited');
        await pub.save();
        await publishShown(pub);
        await expect(pub.versionMenuItem('Version of Record 2.0')).toBeVisible();
        const major = await readSource(visitor, article);
        expect(metaContents(major, 'citation_title')).toEqual(['Tidal Patterns Revisited']);
        expect(nameTags(major)).toEqual(named('Old Tides', 'OTD'));

        // A major version, "DOI Versioning" "Yes": the setting saved on
        // "DOIs", the next major version carries the new name (Rule 12c;
        // Settings bullet 17).
        const dois = new DoiSettings(page, tag);
        await dois.goto('Setup');
        await expect(dois.versioningRadio('No')).toBeChecked();
        await dois.versioningRadio('Yes').check();
        await dois.save(dois.setup);
        await pub.gotoVersionPage(tidal.submissionId, second, 'titleAbstract', 'Title & Abstract');
        await pub.expectStatus('Published');
        const third = await createVersion(page, 'Major Revision');
        await pub.gotoVersionPage(tidal.submissionId, third, 'titleAbstract', 'Title & Abstract');
        await publishShown(pub);
        await expect(pub.versionMenuItem('Version of Record 3.0')).toBeVisible();
        const versioned = await readSource(visitor, article);
        expect(metaContents(versioned, 'citation_title')).toEqual(['Tidal Patterns Revisited']);
        expect(nameTags(versioned)).toEqual(named('New Tides', 'NTD'));
    });

    test('S11: A journal in English and French', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const both = ['en', 'fr_CA'];
        await seedJournal(ojsApi, tag, {
            context: {primaryLocale: 'en', supportedLocales: both, supportedFormLocales: both, supportedSubmissionLocales: both},
            sections: [{title: {en: 'Sea Articles', fr_CA: 'Articles de mer'}, abbrev: 'SEA'}],
        });
        const tidalId = await seedArticle(ojsApi, tag, 'Tidal Patterns', {
            copyrightHolder: 'Tide Society',
            copyrightYear: 2024,
            published: true,
        });
        const mareesId = await seedArticle(ojsApi, tag, 'Marées', {
            locale: 'fr_CA',
            title: {fr_CA: 'Marées'},
            abstract: {fr_CA: 'Les marées suivent la lune.'},
            published: true,
        });
        const page = await actorPage(asUser, `${tag}mg`);

        // Control: before the "Save", the English home page carries neither
        // tag, beside its generator tag (Rules 9, 10).
        const before = await readSource(visitor, at(tag, '/en'));
        expect(before.status).toBe(200);
        expect(metaContents(before, 'generator')).toHaveLength(1);
        expect(metaContents(before, 'description')).toEqual([]);
        expect(metaContents(before, 'u20-french')).toEqual([]);

        // The French boxes alone: "French" above the form, its two boxes
        // typed, the English ones left empty, "Saved" (Fields; Rule 24).
        const form = await new DistributionSettings(page, tag).openSearchIndexing();
        const french = await form.showLanguage('French', 'fr_CA');
        await french.description.fill('Lettres sur les eaux calmes.');
        await french.customTags.fill(FRENCH_TAG);
        await expect(form.description).toHaveValue('');
        await expect(form.customTags).toHaveValue('');
        expect(await french.save()).toBe(200);

        // The English home page carries the French description and the
        // French custom tag as typed (Rules 9, 10).
        const home = await readSource(visitor, at(tag, '/en'));
        expect(home.status).toBe(200);
        expect(metaContents(home, 'description')).toEqual(['Lettres sur les eaux calmes.']);
        expect(home.head).toContain(FRENCH_TAG);
        expect(metaContents(home, 'u20-french')).toEqual(['oui']);

        // The copyright sentence, in English and in French (Rule 14; Fields,
        // "DC.Rights").
        for (const [locale, sentence] of [
            ['en', 'Copyright (c) 2024 Tide Society'],
            ['fr_CA', '© Tide Society 2024'],
        ]) {
            const source = await readSource(visitor, at(tag, `/${locale}/article/view/${tidalId}`));
            expect(source.status, locale).toBe(200);
            expect(pathOf(source.url)).toBe(at(tag, `/${locale}/article/view/${tidalId}`));
            expect(metaContents(source, 'DC.Rights'), locale).toEqual([sentence]);
        }

        // An article in French: its title, and its section's title in the
        // journal's primary language, in both languages (Rule 14). Its
        // author tags are not read (A6 🐞).
        for (const locale of both) {
            const source = await readSource(visitor, at(tag, `/${locale}/article/view/${mareesId}`));
            expect(source.status, locale).toBe(200);
            expect(pathOf(source.url)).toBe(at(tag, `/${locale}/article/view/${mareesId}`));
            expect(metaContents(source, 'DC.Title'), locale).toEqual(['Marées']);
            expect(metaContents(source, 'DC.Type.articleType'), locale).toEqual(['Sea Articles']);
        }
    });
});
