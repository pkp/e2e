// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U18-web-feeds.spec.js
 *
 * Web feeds — the OMP suite of stable-3_5_0, one test per canonical scenario:
 * S1 to S9, all common to the three apps, in the press's own words (Press
 * Manager, a book's page at `catalog/book/{id}`, "Display web feed links on
 * homepage only.", a press's list always the latest submitted books up to the
 * number). The {OJS} bullets ("Future Tides" scheduled in an unpublished
 * issue, "…on issue pages only.", the current-issue choice, "Archives", the
 * issue pages and an issue's own PDF) have no press end and are not run here.
 * Spec: lines/stable-3_5_0/docs/specs/U18-web-feeds.md
 *
 * Deliberately NOT covered (register IDs; PRINCIPLES M3; the spec's Coverage
 * section is the record of everything else left out): A1, A2, A3, A4, A8, A10
 * (A5, A9, A11, A12 and OPS1 are a journal's or a preprint server's). Where a
 * scenario meets one, the test goes round it: S7 leaves the RSS 2.0 address
 * unopened until a book is out (A1), S5 looks for no ISBN line (A3), S4 reads
 * the header's links and never the box (A4), S2 reads which books the feeds
 * list after the second publish and never their order (A8). A6 ❓ is read
 * where S7 states it (the "Press Summary" with its tags written out).
 *
 * Seeding: scenario endpoints only, as footnote s says; publicknowledge and
 * the seeded roster are only read. Every scenario runs on its own scratch
 * press, its path the test's unique tag, with throwaway accounts (the
 * username twice as password): an Author who submits every book, a Press
 * Manager in S2 to S7, a Reader in S8 (one in the first press, one in the
 * third). Books are published by the submission scenario (`published`,
 * `datePublished`), one after another in the order the list follows, a second
 * apart on the server's clock (a submission's last change is stamped to the
 * second). S2's title edits, second publish, new version and its two added
 * contributors, and S7's first publish, are the screens' (PublishScreen). S3
 * alone passes `plugins` (the saved number 5) and no test seeds `sidebar` (S3
 * places the box on screen). S7 names the press, its initials, its Country
 * and its principal contact; S8 passes `restrictSiteAccess` on one press and
 * `context.enabled: false` on another; S9 has two languages and its texts as
 * locale maps. The empty-press reads (S6, S7) use a new scratch press:
 * publicknowledge collects the suites' published books.
 *
 * Every signed-in actor gets its own `asUser` context; the visitor is a
 * browser context with an empty storage state (patterns.md, parallel lesson
 * 8). The feeds are read with the visitor's request context and parsed
 * (WebFeedPages.readFeed); the RSS 1.0 address is also opened in the browser,
 * which downloads "rss.rdf", and the Atom and RSS 2.0 addresses show as text.
 * Every load of Settings › Website › "Plugins" fires the Plugin Gallery's
 * server 500 (Plugins management's finding): not asserted here.
 * Every absence is read settled and paired with a positive control taken the
 * same way (M4, M6): a feed's whole list of titles beside the absent title,
 * the header's feed links counted on a page that is loaded, a row's arrow
 * counted before and after, the "Sidebar" list's other boxes beside the
 * missing one. Everything here runs in the parallel `omp` project.
 */
const {test: base, expect} = require('../support/fixtures.js');
const {
    FEED_TYPES,
    WEB_FEED_TEXT: W,
    feedPath,
    gatewayPath,
    readFeed,
    downloadFeed,
    openFeedInBrowser,
    discoveryLinks,
    discoveryHrefs,
    PublicPages,
    WebFeedPluginRow,
} = require('../../../../shared/playwright/pages/WebFeedPages.js');
const {SidebarSetup} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {SettingsPages, SettingsForm} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {todayCandidates} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {logoutFromPublicMenu} = require('../pages/LoginSessionsPages.js');

const ALL_PAGES = 'Display web feed links on all application pages.';
const HOMEPAGE_ONLY = 'Display web feed links on homepage only.';
const BOOK_PAGE = 'catalog/book';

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
    return `u18${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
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

/** A book submitted by the press's Author; returns its submission id. */
async function seedBook(ompApi, tag, title, extra = {}) {
    const {submissionId} = await ompApi.createSubmission({
        tag: `${tag}${title.replace(/[^A-Za-z]/g, '').slice(0, 6).toLowerCase()}`,
        context: tag,
        submitter: `${tag}au`,
        title,
        ...extra,
    });
    return submissionId;
}

/** A "Sidebar" box's row label (the row's name, without its order buttons' words). */
function sidebarLabel(box) {
    return box.locator('xpath=ancestor::label[1]').locator('.pkpFormField--options__optionLabel').first();
}

/**
 * Wait until the server's clock (the Date header of a static file) stands at
 * least `seconds` whole seconds past where it stood when called.
 *
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {number} seconds
 */
async function serverSecondsLater(request, seconds) {
    const serverNow = async () => Date.parse((await request.head('/README.md')).headers()['date'] || '');
    const start = await serverNow();
    await expect
        .poll(serverNow, {intervals: [250], timeout: seconds * 1000 + 10_000})
        .toBeGreaterThanOrEqual(start + seconds * 1000);
}

/**
 * The next second on the server's clock. A submission's last change is
 * stamped to the second, so books seeded within one second tie in the
 * feeds' list, whose order then is the database's; the scenarios submit
 * them one after another, as a person does.
 *
 * @param {import('@playwright/test').APIRequestContext} request
 */
async function nextServerSecond(request) {
    await serverSecondsLater(request, 1);
}

/** A signed-in actor's page (its own `asUser` context). */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Read the three feeds through the visitor's request context: {atom, rss2, rss}. */
async function readAll(visitor, tag) {
    const out = {};
    for (const type of FEED_TYPES) {
        out[type] = await readFeed(visitor.request, feedPath(tag, type), type);
        expect(out[type].status, `the ${type} feed answers`).toBe(200);
        expect(out[type].contentType, `the ${type} feed is XML`).toMatch(/xml/);
    }
    return out;
}

/** The three feeds' item titles, each feed's list in order. */
async function titlesOfAll(visitor, tag) {
    const feeds = await readAll(visitor, tag);
    return Object.fromEntries(FEED_TYPES.map((type) => [type, feeds[type].items.map((i) => i.title)]));
}

/** Expect each of the three feeds to list exactly `titles`, in order. */
async function expectFeedTitles(visitor, tag, titles) {
    const all = await titlesOfAll(visitor, tag);
    for (const type of FEED_TYPES) {
        expect(all[type], `the ${type} feed's items`).toEqual(titles);
    }
}

/** Expect each of the three feeds to list exactly `titles`, whatever the order (A8). */
async function expectFeedTitleSet(visitor, tag, titles) {
    const all = await titlesOfAll(visitor, tag);
    for (const type of FEED_TYPES) {
        expect([...all[type]].sort(), `the ${type} feed's items`).toEqual([...titles].sort());
    }
}

/** The three feed addresses of a press (paths), sorted as discoveryHrefs sorts them. */
function feedPaths(tag) {
    return FEED_TYPES.map((type) => feedPath(tag, type)).sort();
}

test.describe('Web feeds', () => {
    test('S1: The three feeds of a journal with a published article', async ({ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const other = `${tag}b`;
        await seedPress(ompApi, tag, {manager: false, context: {name: 'Sea Letters'}});
        const bookId = await seedBook(ompApi, tag, '<i>Tidal</i> Patterns', {
            abstract: 'Tides follow the moon.',
            published: true,
            datePublished: '2024-03-05',
        });
        await seedBook(ompApi, tag, 'Draft Study');
        await seedPress(ompApi, other, {manager: false});
        await seedBook(ompApi, other, 'Elsewhere', {published: true});
        const pages = new PublicPages(visitor, tag);
        const home = new RegExp(`/index\\.php/${tag}$`);
        const bookPage = new RegExp(`/index\\.php/${tag}/catalog/book/${bookId}$`);

        // The Atom feed: the browser shows marked-up text with no tab title;
        // titled "Sea Letters", linked to the home page, one item "Tidal
        // Patterns", in plain text with no mark of the italics, with the
        // book's page, "Ada Author", the abstract and the date (Rules 1, 7,
        // 8; Fields).
        const atomShown = await openFeedInBrowser(visitor, feedPath(tag, 'atom'));
        expect(atomShown.status).toBe(200);
        expect(atomShown.contentType).toMatch(/^application\/atom\+xml/);
        expect(atomShown.title, 'no tab title').toBe('');
        expect(atomShown.text).toContain('Tidal Patterns');
        const feeds = await readAll(visitor, tag);
        const atom = feeds.atom;
        expect(atom.title).toBe('Sea Letters');
        expect(atom.link).toMatch(home);
        expect(atom.items.map((i) => i.title)).toEqual(['Tidal Patterns']);
        expect(atom.items[0].link).toMatch(bookPage);
        expect(atom.items[0].authors).toEqual(['Ada Author']);
        expect(atom.items[0].summary).toBe('Tides follow the moon.');
        expect(atom.items[0].date).toBe('2024-03-05T00:00:00+00:00');

        // The RSS 2.0 feed: text again, the same one item, "Ada Author
        // (Author)", the RSS date, the language "en" (Rule 2; Fields).
        const rss2Shown = await openFeedInBrowser(visitor, feedPath(tag, 'rss2'));
        expect(rss2Shown.status).toBe(200);
        expect(rss2Shown.contentType).toMatch(/^application\/rss\+xml/);
        expect(rss2Shown.title, 'no tab title').toBe('');
        expect(rss2Shown.text).toContain('Tidal Patterns');
        const rss2 = feeds.rss2;
        expect(rss2.items.map((i) => i.title)).toEqual(['Tidal Patterns']);
        expect(rss2.items[0].link).toMatch(bookPage);
        expect(rss2.items[0].authors).toEqual(['Ada Author (Author)']);
        expect(rss2.items[0].date).toBe('Tue, 05 Mar 2024 00:00:00 +0000');
        expect(rss2.language).toBe('en');

        // The RSS 1.0 feed: the browser downloads "rss.rdf", which holds the
        // same item, dated "2024-03-05", and the language "en" (Rule 2).
        const rdf = await downloadFeed(visitor, feedPath(tag, 'rss'));
        expect(rdf.filename).toBe(W.downloadName);
        expect(rdf.items.map((i) => i.title)).toEqual(['Tidal Patterns']);
        expect(rdf.items[0].link).toMatch(bookPage);
        expect(rdf.items[0].date).toBe('2024-03-05');
        expect(rdf.language).toBe('en');
        expect(feeds.rss.items.map((i) => i.title)).toEqual(['Tidal Patterns']);

        // Not in the feeds: "Draft Study" and "Elsewhere", beside the one
        // item each lists (Rule 3).
        for (const [type, feed] of [...Object.entries(feeds), ['downloaded rss', rdf]]) {
            for (const absent of ['Draft Study', 'Elsewhere']) {
                expect(feed.body, `${absent} in the ${type} feed`).not.toContain(absent);
            }
        }

        // The item's link: it opens the book's page of "Tidal Patterns",
        // where "Tidal" is in italics (Rule 7; Fields).
        await visitor.goto(atom.items[0].link);
        await expect(visitor).toHaveURL(bookPage);
        await expect(pages.mainHeading()).toHaveText('Tidal Patterns', {timeout: 30_000});
        await expect(pages.mainHeading().locator('i')).toHaveText('Tidal');
        await expect(pages.mainHeading().locator('i')).toHaveCSS('font-style', 'italic');

        // Other gateway addresses: the gateway alone lands on the home page;
        // an unknown plugin name answers "404 Not Found" (Rule 15).
        await pages.open('/gateway');
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${tag}(/index)?$`));
        await expect(pages.homePageBlock()).toHaveCount(1);
        await expect(visitor).toHaveTitle('Sea Letters');
        await pages.expectNotFound(gatewayPath(tag, '/plugin/NoSuchPlugin/atom'));

        // Control: the second press's Atom feed holds "Elsewhere" (Rule 3).
        const elsewhere = await readFeed(visitor.request, feedPath(other, 'atom'), 'atom');
        expect(elsewhere.status).toBe(200);
        expect(elsewhere.items.map((i) => i.title)).toEqual(['Elsewhere']);
    });

    test('S2: The feeds follow publishing', async ({asUser, ompApi, appContext, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        await seedPress(ompApi, tag);
        const tidalId = await seedBook(ompApi, tag, 'Tidal Patterns', {published: true, datePublished: '2024-03-05'});
        await nextServerSecond(visitor.request);
        await seedBook(ompApi, tag, 'Coral Reefs', {published: true});
        const page = await actorPage(asUser, `${tag}mg`);

        // Before: each feed lists "Coral Reefs", then "Tidal Patterns" (Rules 2, 3, 4).
        await expectFeedTitles(visitor, tag, ['Coral Reefs', 'Tidal Patterns']);

        // An edited title: the three feeds show the new title in the old
        // place, below "Coral Reefs" (Rule 4b); then the title is changed
        // back. Each save falls in a later second than the last change of
        // "Coral Reefs", so an edit that moved the item would show it first.
        const screen = new PublishScreen(page, tag, {appContext});
        await screen.gotoEditorial(tidalId);
        await screen.selectPage('Title & Abstract');
        await screen.expectPublicationStatus('Published');
        await nextServerSecond(visitor.request);
        for (const title of ['Tidal Patterns and Currents', 'Tidal Patterns']) {
            await screen.saveTitle(title);
            await expectFeedTitles(visitor, tag, ['Coral Reefs', title]);
        }

        // Unpublished: each feed lists "Coral Reefs" alone (Rule 3).
        await screen.takeBack('Unpublish');
        await screen.expectPublicationStatus('Unscheduled');
        await expectFeedTitles(visitor, tag, ['Coral Reefs']);

        // Published again: "Tidal Patterns" is listed again, together with
        // "Coral Reefs" (Rule 3); their order is A8's, not asserted.
        await screen.publish();
        await expectFeedTitleSet(visitor, tag, ['Tidal Patterns', 'Coral Reefs']);

        // A second version, retitled, with Cara Listed and Tom Turner added,
        // and published: the item reads "Tidal Patterns Revisited" and carries
        // the new version's date, no longer 2024-03-05 (Rule 7; Fields, "What
        // each item carries"). A book published from Copyediting lands on that
        // stage once the version is made.
        await screen.createNewVersion();
        await screen.expectStageHeading('Copyediting');
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion(2);
        await screen.expectPublicationStatus('Unpublished');
        await screen.saveTitle('Tidal Patterns Revisited');
        await screen.addContributor({givenName: 'Cara', familyName: 'Listed', email: 'cara.listed@example.org', role: 'Author'});
        await screen.addContributor({givenName: 'Tom', familyName: 'Turner', email: 'tom.turner@example.org', role: 'Translator'});
        await screen.publish();
        const feeds = await readAll(visitor, tag);
        const today = todayCandidates();
        for (const type of FEED_TYPES) {
            const titles = feeds[type].items.map((i) => i.title);
            expect([...titles].sort(), `the ${type} feed's items`).toEqual(['Coral Reefs', 'Tidal Patterns Revisited']);
            expect(feeds[type].body, `the old title in the ${type} feed`).not.toMatch(/Tidal Patterns(?! Revisited)/);
            const item = feeds[type].items.find((i) => i.title === 'Tidal Patterns Revisited');
            if (type === 'rss2') {
                expect(item && item.date).not.toBe('Tue, 05 Mar 2024 00:00:00 +0000');
                const shown = new Date(String(item && item.date)).toISOString().slice(0, 10);
                expect(today, `the RSS 2.0 date ${item && item.date}`).toContain(shown);
            } else {
                expect(item && item.date).not.toMatch(/^2024-03-05/);
                expect(today, `the ${type} date ${item && item.date}`).toContain(String(item && item.date).slice(0, 10));
            }
        }

        // Several contributors: the RSS 2.0 feed's one authors line names all
        // three with their roles; the Atom and RSS 1.0 feeds give one name per
        // contributor, without a role (Rule 7a; Fields).
        const authorsIn = (type) => feeds[type].items.find((i) => i.title === 'Tidal Patterns Revisited').authors;
        expect(authorsIn('rss2')).toEqual(['Ada Author, Cara Listed (Author); Tom Turner (Translator)']);
        expect(authorsIn('atom')).toEqual(['Ada Author', 'Cara Listed', 'Tom Turner']);
        expect(authorsIn('rss')).toEqual(['Ada Author', 'Cara Listed', 'Tom Turner']);

        // Control: "Coral Reefs" stayed in the three feeds throughout (Rule 3),
        // read above at every step.
        for (const type of FEED_TYPES) {
            expect(feeds[type].items.map((i) => i.title)).toContain('Coral Reefs');
        }
    });

    test('S3: The "Latest publications" box, and the plugin switched off', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        await seedPress(ompApi, tag, {plugins: {webfeedplugin: {enabled: true, settings: {recentItems: 5}}}});
        const bookId = await seedBook(ompApi, tag, 'Tidal Patterns', {published: true});
        const page = await actorPage(asUser, `${tag}mg`);
        const pages = new PublicPages(visitor, tag);
        const box = pages.box;

        // Control: before the first "Save", the home page has no "Latest
        // publications" box while its header already carries the three feed
        // links (Rules 1, 12).
        await pages.home();
        await expect(discoveryLinks(visitor)).toHaveCount(3);
        expect(await discoveryHrefs(visitor)).toEqual(feedPaths(tag));
        await expect(box.block).toHaveCount(0);

        // Placed: "Sidebar" lists "Web Feed Plugin", unticked; tick it and
        // "Save" (Settings bullet 6).
        const sidebar = new SidebarSetup(page, tag);
        await sidebar.goto();
        const feedBox = sidebar.box('WebFeedBlockPlugin');
        await expect(feedBox).toHaveCount(1);
        await expect(sidebarLabel(feedBox)).toHaveText(W.pluginName);
        await expect(feedBox).not.toBeChecked();
        expect(await sidebar.place('WebFeedBlockPlugin', true)).toBe(200);

        // The box: headed "Latest publications", three logo links, on the
        // home page, "About the Press" and the book's page (Rule 11).
        for (const open of [() => pages.home(), () => pages.about(), () => pages.article(bookId, {pagePath: BOOK_PAGE})]) {
            await open();
            await expect(box.block).toBeVisible();
            await expect(box.heading).toHaveText(W.boxHeading);
            await expect(box.links).toHaveCount(3);
            expect(await box.logoTexts()).toEqual([W.logos.atom, W.logos.rss2, W.logos.rss]);
        }

        // Its links: "Atom logo" and "RSS2 logo" show the feed as text
        // listing "Tidal Patterns"; "RSS1 logo" downloads "rss.rdf" (Rule 11).
        await pages.home();
        await box.link(W.logos.atom).click();
        await expect(visitor).toHaveURL(new RegExp(`${feedPath(tag, 'atom')}$`));
        await expect(visitor.locator('body')).toContainText('Tidal Patterns');
        await visitor.goBack();
        await expect(box.block).toBeVisible();
        await box.link(W.logos.rss2).click();
        await expect(visitor).toHaveURL(new RegExp(`${feedPath(tag, 'rss2')}$`));
        await expect(visitor.locator('body')).toContainText('Tidal Patterns');
        await visitor.goBack();
        await expect(box.block).toBeVisible();
        const download = visitor.waitForEvent('download');
        await box.link(W.logos.rss).click();
        expect((await download).suggestedFilename()).toBe(W.downloadName);

        // Switched off: untick "Web Feed Plugin" and confirm; its row keeps
        // no arrow (Rule 14a).
        const plugins = new WebFeedPluginRow(page, tag);
        await plugins.goto();
        await expect(plugins.arrow).toHaveCount(1);
        const question = await plugins.setEnabled(false);
        expect(question).toContain(W.disableQuestion);
        await expect(plugins.row).toBeVisible();
        await expect(plugins.arrow).toHaveCount(0);

        // The home page: no box and no feed link in its header; the three
        // addresses answer "404 Not Found" (Rule 14; Settings bullet 1).
        await pages.home();
        await expect(pages.homePageBlock()).toHaveCount(1);
        await expect(box.block).toHaveCount(0);
        await expect(discoveryLinks(visitor)).toHaveCount(0);
        for (const type of FEED_TYPES) {
            await pages.expectNotFound(feedPath(tag, type));
        }

        // "Sidebar" no longer lists "Web Feed Plugin" while it lists the
        // other blocks; the tab is left unsaved (Rule 14).
        await sidebar.goto();
        await expect(sidebar.box('languagetoggleblockplugin')).toHaveCount(1);
        await expect(sidebar.box('WebFeedBlockPlugin')).toHaveCount(0);
        await expect(sidebar.form).not.toContainText(W.pluginName);

        // Switched on again: the arrow opens "Settings", whose window reads
        // 5; the box, the header's feed links and the Atom feed's item are
        // back (Rules 12, 14).
        await plugins.goto();
        expect(await plugins.setEnabled(true)).toBeNull();
        await expect(plugins.arrow).toHaveCount(1);
        const window = await plugins.openSettings();
        await expect(window.numberBox).toHaveValue('5');
        await window.cancel();
        await pages.home();
        await expect(box.block).toBeVisible();
        await expect(box.links).toHaveCount(3);
        await expect(discoveryLinks(visitor)).toHaveCount(3);
        expect(await discoveryHrefs(visitor)).toEqual(feedPaths(tag));
        const atom = await readFeed(visitor.request, feedPath(tag, 'atom'), 'atom');
        expect(atom.status).toBe(200);
        expect(atom.items.map((i) => i.title)).toEqual(['Tidal Patterns']);
    });

    test('S4: Where the feeds are advertised', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        await seedPress(ompApi, tag);
        const bookId = await seedBook(ompApi, tag, 'Tidal Patterns', {published: true});
        const page = await actorPage(asUser, `${tag}mg`);
        const pages = new PublicPages(visitor, tag);
        const plugins = new WebFeedPluginRow(page, tag);
        const three = feedPaths(tag);
        const book = () => pages.article(bookId, {pagePath: BOOK_PAGE});

        // The plugin's window: "Web Feed Plugin" ticked under "Generic
        // Plugins"; the window titled "Web Feed Plugin" with its
        // description, the heading "Settings", "…on homepage only." chosen,
        // 30, "Include identifiers…" unticked, "Cancel" and "OK" (Rule 1;
        // Fields).
        await plugins.goto();
        await expect(plugins.enabledBox).toBeChecked();
        await expect(plugins.categoryHeading()).toHaveText('Generic Plugins');
        let window = await plugins.openSettings();
        await expect(window.title).toHaveText(W.pluginName);
        await expect(window.description).toContainText(W.descriptionFirst);
        await expect(window.description).toContainText(W.descriptionSecond);
        await expect(window.heading).toHaveText(W.settingsHeading);
        await expect(window.labelled('radio', HOMEPAGE_ONLY)).toBeChecked();
        expect(await window.chosen('displayPage')).toBe('homepage');
        await expect(window.numberBoxNamed(W.numberLabel)).toHaveValue('30');
        await expect(window.labelled('checkbox', W.includeIdentifiers)).not.toBeChecked();
        await expect(window.okButton).toBeVisible();
        await expect(window.cancelLink).toBeVisible();
        await window.cancel();

        // A new press's discovery links: the home page carries the three (Rule 12).
        await pages.home();
        expect(await discoveryHrefs(visitor)).toEqual(three);

        // Control: before the first "OK", "About the Press" and the book's
        // page carry no feed link (Rule 12).
        for (const open of [() => pages.about(), book]) {
            await open();
            await expect(discoveryLinks(visitor)).toHaveCount(0);
        }

        // "…on all application pages.": "OK" closes the window with "Your
        // changes have been saved."; About and the book's page now carry
        // the three (Rules 12, 16; Side effects).
        await plugins.goto();
        window = await plugins.openSettings();
        await window.labelled('radio', ALL_PAGES).check();
        await window.okAccepted();
        for (const open of [() => pages.about(), book]) {
            await open();
            expect(await discoveryHrefs(visitor)).toEqual(three);
        }
    });

    test('S5: Which articles, and how many', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        await seedPress(ompApi, tag, {
            categories: [
                {path: 'cat-one', title: 'Cat One'},
                {path: 'cat-two', title: 'Cat Two'},
            ],
        });
        await seedBook(ompApi, tag, 'Alpha', {published: true, datePublished: '2024-03-03'});
        await nextServerSecond(visitor.request);
        await seedBook(ompApi, tag, 'Beta', {published: true, datePublished: '2024-03-02'});
        await nextServerSecond(visitor.request);
        await seedBook(ompApi, tag, 'Gamma', {
            published: true,
            datePublished: '2024-03-01',
            abstract: 'Currents turn at dusk.',
            categories: ['cat-one', 'cat-two'],
            keywords: ['tides', 'moon'],
            subjects: ['Oceanography'],
            disciplines: ['Marine science'],
        });
        const page = await actorPage(asUser, `${tag}mg`);
        const plugins = new WebFeedPluginRow(page, tag);
        const gammaOf = (feed) => feed.items.find((i) => i.title === 'Gamma');
        // "Gamma"'s keywords, subject and discipline, as seeded.
        const gammaTerms = ['tides', 'moon', 'Oceanography', 'Marine science'];

        // The latest submitted first: "Gamma", "Beta", "Alpha"; "Gamma"
        // carries "Cat One", "Cat Two" and its keywords, subject and
        // discipline, one term each, worded as entered, "Cat One" before "Cat
        // Two" and "tides" before "moon", and the abstract alone (Rules 2, 4,
        // 9c; Fields, "What each item carries"); control: no "Categories:"
        // line yet (Rule 9).
        let feeds = await readAll(visitor, tag);
        for (const type of FEED_TYPES) {
            expect(feeds[type].items.map((i) => i.title), `the ${type} feed's items`).toEqual(['Gamma', 'Beta', 'Alpha']);
            const gamma = gammaOf(feeds[type]);
            expect(gamma && gamma.terms, `"Gamma"'s ${type} terms`).toEqual(expect.arrayContaining(['Cat One', 'Cat Two', ...gammaTerms]));
            for (const term of ['Cat One', 'Cat Two', ...gammaTerms]) {
                expect(gamma.terms.filter((t) => t === term), `"Gamma"'s ${type} terms: one "${term}"`).toHaveLength(1);
            }
            for (const [first, second] of [['Cat One', 'Cat Two'], ['tides', 'moon']]) {
                expect(gamma.terms.filter((t) => t === first || t === second), `"Gamma"'s ${type} terms in order`).toEqual([first, second]);
            }
            expect(gamma && gamma.summary, `"Gamma"'s ${type} summary`).toBe('Currents turn at dusk.');
            expect(gamma && gamma.summaryLines.some((l) => l.startsWith('Categories:')), 'a "Categories:" line').toBe(false);
        }

        // "Include identifiers…" ticked: "Gamma"'s summary opens with
        // "Categories: Cat One, Cat Two" (a book in no series has no
        // "Series:" line), "Keywords: tides, moon", "Subjects:
        // Oceanography" and "Disciplines: Marine science", then an empty
        // line and the abstract (Rules 9, 9c; Settings bullet 5).
        await plugins.goto();
        let window = await plugins.openSettings();
        await window.labelled('checkbox', W.includeIdentifiers).check();
        await window.okAccepted();
        feeds = await readAll(visitor, tag);
        for (const type of FEED_TYPES) {
            const gamma = gammaOf(feeds[type]);
            expect(gamma && gamma.summaryLines, `"Gamma"'s ${type} summary`).toEqual([
                'Categories: Cat One, Cat Two',
                'Keywords: tides, moon',
                'Subjects: Oceanography',
                'Disciplines: Marine science',
                '',
                'Currents turn at dusk.',
            ]);
        }

        // A number below the count: 2 lists "Gamma" and "Beta", no "Alpha"
        // (Rule 4; Settings bullet 4).
        await plugins.goto();
        window = await plugins.openSettings();
        await window.typeNumber('2');
        await window.okAccepted();
        await expectFeedTitles(visitor, tag, ['Gamma', 'Beta']);
    });

    test('S6: The window\'s number box, "Cancel" and leaving unsaved', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        await seedPress(ompApi, tag);
        const page = await actorPage(asUser, `${tag}mg`);
        const dialogs = [];
        page.on('dialog', (dialog) => {
            dialogs.push({type: dialog.type(), message: dialog.message()});
            dialog.accept().catch(() => {});
        });
        const plugins = new WebFeedPluginRow(page, tag);
        const openWindow = async () => {
            await plugins.goto();
            return plugins.openSettings();
        };
        /** The window as a new press has it: the homepage choice, 30, the box unticked. */
        const expectUnsaved = async (window) => {
            await expect(window.labelled('radio', HOMEPAGE_ONLY)).toBeChecked();
            await expect(window.numberBoxNamed(W.numberLabel)).toHaveValue('30');
            await expect(window.labelled('checkbox', W.includeIdentifiers)).not.toBeChecked();
        };

        // "Cancel": the changes dropped with no question (Fields, the window).
        let window = await openWindow();
        await window.labelled('radio', ALL_PAGES).check();
        await window.typeNumber('5');
        await window.labelled('checkbox', W.includeIdentifiers).check();
        await window.cancel();
        expect(dialogs, 'no question on "Cancel"').toEqual([]);
        window = await openWindow();
        await expectUnsaved(window);

        // The back arrow ("Close") after a change, the caret still in the box:
        // the browser's question, accepted; nothing saved.
        await window.typeNumber('5');
        await window.closeByArrow();
        expect(dialogs.map((d) => d.message)).toEqual([W.leaveQuestion]);
        window = await openWindow();
        await expect(window.numberBox).toHaveValue('30');

        // Leaving the page, once the caret has left the box (a press on the
        // window's heading): the browser asks whether to leave; nothing saved.
        dialogs.length = 0;
        await window.typeNumber('5');
        await window.leaveNumberBox();
        await page.reload();
        expect(dialogs.map((d) => d.type)).toEqual(['beforeunload']);
        window = await openWindow();
        await expect(window.numberBox).toHaveValue('30');

        // A refused number: "abc" with "Include identifiers…" ticked. The
        // window stays with the banner and the message above the
        // description, the message in place of the label, the box emptied;
        // "OK" again is stopped with "This field is required." (Rules 16a, 16b).
        await window.labelled('checkbox', W.includeIdentifiers).check();
        await window.typeNumber('abc');
        await window.okRefused();
        const above = await window.textAboveDescription();
        expect(above).toContain(W.errorsOccurred);
        expect(above).toContain(W.refusedNumber);
        await expect(window.numberBoxNamed(W.refusedNumber)).toHaveValue('');
        await expect(window.numberBoxNamed(W.numberLabel)).toHaveCount(0);
        expect(await window.okStoppedInBrowser(), 'saves sent').toBe(0);
        await expect(window.form.getByText(W.required, {exact: true})).toBeVisible();

        // The other refused values: "0", "-3", one space (Rule 16a).
        for (const value of ['0', '-3', ' ']) {
            await window.typeNumber(value);
            await window.okRefused();
            await expect(window.numberBoxNamed(W.refusedNumber), `"${value}" emptied`).toHaveValue('');
            await expect(window.form).toBeVisible();
        }

        // Control: "Cancel" and reopened, the window reads 30 with
        // "Include identifiers…" unticked: nothing was saved (Rule 16b).
        await window.cancel();
        window = await openWindow();
        await expectUnsaved(window);

        // Kept numbers: "3abc" reopens as 3, "2.5" as 2, "1000000" as
        // 1000000, each "OK" closing with "Your changes have been saved."
        // (Rule 16c).
        for (const [typed, kept] of [
            ['3abc', '3'],
            ['2.5', '2'],
            ['1000000', '1000000'],
        ]) {
            await window.typeNumber(typed);
            await window.okAccepted();
            window = await openWindow();
            await expect(window.numberBox, `"${typed}" reopened`).toHaveValue(kept);
        }
        await window.cancel();
    });

    test('S7: A journal with nothing published, and the feed\'s description', async ({asUser, ompApi, appContext, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const other = makeTag('s7b', testInfo);
        await seedPress(ompApi, tag, {
            context: {
                name: 'Quiet Waters',
                acronym: 'QW',
                country: 'CA',
                contactName: 'Pat Contact',
                contactEmail: 'pat.contact@example.org',
            },
        });
        const firstLight = await seedBook(ompApi, tag, 'First Light', {decisions: ['skipExternalReview', 'sendToProduction']});
        await seedPress(ompApi, other, {manager: false});
        await seedBook(ompApi, other, 'Open Study', {published: true});
        const page = await actorPage(asUser, `${tag}mg`);
        const home = new RegExp(`/index\\.php/${tag}$`);
        const readAtom = async (path = tag) => {
            const atom = await readFeed(visitor.request, feedPath(path, 'atom'), 'atom');
            expect(atom.status).toBe(200);
            expect(atom.contentType).toMatch(/^application\/atom\+xml/);
            return atom;
        };

        // The Atom feed: "Quiet Waters", the home page, "Pat Contact" with
        // the address, no item; control: the description empty (Rules 6, 8).
        const atom = await readAtom();
        expect(atom.title).toBe('Quiet Waters');
        expect(atom.link).toMatch(home);
        expect(atom.authorName).toBe('Pat Contact');
        expect(atom.authorEmail).toBe('pat.contact@example.org');
        expect(atom.items).toEqual([]);
        expect(atom.body).not.toContain('<entry');
        expect(atom.description).toBe('');

        // The Atom feed's date: read again ten seconds later, it is at least
        // ten seconds later, the moment of the read (Rule 6). Control: the
        // second press's Atom feed, which lists "Open Study", read before and
        // after the same wait, keeps its date (Fields, "What the feed says
        // about the journal").
        const ATOM_DATE = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/;
        const open = await readAtom(other);
        expect(open.items.map((i) => i.title)).toEqual(['Open Study']);
        expect(open.updated).toMatch(ATOM_DATE);
        expect(atom.updated).toMatch(ATOM_DATE);
        await serverSecondsLater(visitor.request, 10);
        const atomAgain = await readAtom();
        const openAgain = await readAtom(other);
        expect(atomAgain.items).toEqual([]);
        expect(
            Date.parse(String(atomAgain.updated)) - Date.parse(String(atom.updated)),
            `the empty feed's date, ${atom.updated} then ${atomAgain.updated}`
        ).toBeGreaterThanOrEqual(10_000);
        expect(openAgain.items.map((i) => i.title)).toEqual(['Open Study']);
        expect(openAgain.updated, 'the date of the feed with an item').toBe(open.updated);

        // The RSS 1.0 feed: the download "rss.rdf", titled "Quiet Waters",
        // no item (Rule 6).
        const rdf = await downloadFeed(visitor, feedPath(tag, 'rss'));
        expect(rdf.filename).toBe(W.downloadName);
        expect(rdf.title).toBe('Quiet Waters');
        expect(rdf.items).toEqual([]);
        expect(rdf.body).not.toContain('<item ');

        // The RSS 2.0 feed, once the first book is out: the Press Manager
        // publishes "First Light"; the feed "Quiet Waters", in "en", holds it
        // alone (Rules 1, 3; Fields). Until then the address is A1's.
        const screen = new PublishScreen(page, tag, {appContext});
        await screen.gotoEditorial(firstLight);
        await screen.selectPage('Title & Abstract');
        await screen.publish();
        const rss2 = await readFeed(visitor.request, feedPath(tag, 'rss2'), 'rss2');
        expect(rss2.status).toBe(200);
        expect(rss2.contentType).toMatch(/^application\/rss\+xml/);
        expect(rss2.title).toBe('Quiet Waters');
        expect(rss2.language).toBe('en');
        expect(rss2.items.map((i) => i.title)).toEqual(['First Light']);

        // The search indexing "Description" fills the description (Rule 8;
        // Settings bullet 9).
        const settings = new SettingsPages(page, tag);
        await settings.goto('distribution');
        await settings.tab('Search Indexing').click();
        const indexing = new SettingsForm(page, '[id^="searchIndexing-searchDescription-control"]');
        await indexing.ready();
        await indexing.control('searchIndexing-searchDescription-control').fill('Letters about still water.');
        await indexing.save();
        expect((await readAtom()).description).toBe('Letters about still water.');

        // The press's summary replaces it, its tags written out [A6] (Rule
        // 8; Settings bullet 9).
        const masthead = await settings.openJournalTab('Masthead');
        await masthead.typeRich('masthead-description-control', 'A journal of quiet seas.');
        await masthead.save();
        expect((await readAtom()).description).toBe('<p>A journal of quiet seas.</p>');
    });

    test('S8: A journal closed to visitors', async ({ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const other = `${tag}b`;
        const reader = `${tag}rd`;
        await seedPress(ompApi, tag, {
            manager: false,
            restrictSiteAccess: true,
            extra: [user(reader, 'Rita', 'Reader', ['reader'])],
        });
        await seedBook(ompApi, tag, 'Tidal Patterns', {published: true});
        await seedPress(ompApi, other, {manager: false});
        await seedBook(ompApi, other, 'Open Study', {published: true});
        const hidden = `${tag}c`;
        const hiddenReader = `${tag}r3`;
        await seedPress(ompApi, hidden, {
            manager: false,
            context: {name: 'Hidden Press', enabled: false},
            extra: [user(hiddenReader, 'Hugo', 'Reader', ['reader'])],
        });
        await seedBook(ompApi, hidden, 'Hidden Study', {published: true});
        const pages = new PublicPages(visitor, tag);

        // Control: before the sign-in, the second press's Atom feed shows
        // and lists "Open Study" (Rule 13).
        const open = await openFeedInBrowser(visitor, feedPath(other, 'atom'));
        expect(open.status).toBe(200);
        expect(open.contentType).toMatch(/^application\/atom\+xml/);
        const openAtom = await readFeed(visitor.request, feedPath(other, 'atom'), 'atom');
        expect(openAtom.items.map((i) => i.title)).toEqual(['Open Study']);

        // Signed out: each of the three addresses opens the Login page in
        // place of the feed (Rule 13; Settings bullet 7).
        for (const type of ['atom', 'rss2', 'rss']) {
            await pages.expectLogin(feedPath(tag, type));
            await expect(visitor).toHaveURL(new RegExp(`source=.*${encodeURIComponent(feedPath(tag, type)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
        }

        // Signed in there as the Reader: the Atom feed opens at once, and the
        // other two give theirs, listing "Tidal Patterns" (Rules 3, 13).
        await pages.expectLogin(feedPath(tag, 'atom'));
        await new LoginPage(visitor).signIn(reader, `${reader}${reader}`);
        await expect(visitor).toHaveURL(new RegExp(`${feedPath(tag, 'atom')}$`));
        await expect(visitor.locator('body')).toContainText('Tidal Patterns');
        const rss2Shown = await openFeedInBrowser(visitor, feedPath(tag, 'rss2'));
        expect(rss2Shown.contentType).toMatch(/^application\/rss\+xml/);
        expect(rss2Shown.text).toContain('Tidal Patterns');
        const rdf = await downloadFeed(visitor, feedPath(tag, 'rss'));
        expect(rdf.filename).toBe(W.downloadName);
        expect(rdf.items.map((i) => i.title)).toEqual(['Tidal Patterns']);
        await expectFeedTitles(visitor, tag, ['Tidal Patterns']);

        // A press not enabled publicly, signed in: that Reader, with no role
        // there, reads its Atom feed, listing "Hidden Study" (Rule 13).
        const hiddenAtom = feedPath(hidden, 'atom');
        const hiddenShown = await openFeedInBrowser(visitor, hiddenAtom);
        expect(hiddenShown.status).toBe(200);
        expect(hiddenShown.contentType).toMatch(/^application\/atom\+xml/);
        expect((await readFeed(visitor.request, hiddenAtom, 'atom')).items.map((i) => i.title)).toEqual(['Hidden Study']);

        // Signed out: Login in place of the feed; signing in there as that
        // press's Reader opens its home page, not the feed (Rule 13; Settings
        // bullet 8).
        await pages.home();
        await logoutFromPublicMenu(visitor, reader);
        const hiddenPages = new PublicPages(visitor, hidden);
        await hiddenPages.expectLogin(hiddenAtom);
        await new LoginPage(visitor).signIn(hiddenReader, `${hiddenReader}${hiddenReader}`);
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${hidden}(/index)?$`));
        await expect(hiddenPages.homePageBlock()).toHaveCount(1);
        await expect(visitor).toHaveTitle('Hidden Press');
    });

    test('S9: The feeds read in French', async ({ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const both = ['en', 'fr_CA'];
        await seedPress(ompApi, tag, {
            manager: false,
            context: {
                name: {en: 'Sea Letters', fr_CA: 'Lettres de mer'},
                description: {en: 'Letters on the sea.', fr_CA: 'Lettres sur la mer.'},
                primaryLocale: 'en',
                supportedLocales: both,
                supportedFormLocales: both,
                supportedSubmissionLocales: both,
            },
        });
        await ompApi.createSubmission({
            tag: `${tag}tidal`,
            context: tag,
            submitter: `${tag}au`,
            title: {en: 'Tidal Patterns', fr_CA: 'Motifs des marées'},
            abstract: {en: 'Tides follow the moon.', fr_CA: 'Les marées suivent la lune.'},
            copyrightHolder: {en: 'Ada Author', fr_CA: 'Ada Author'},
            copyrightYear: 2024,
            published: true,
        });
        const inFrench = {locale: 'fr_CA'};
        /** The channel and the one item, as the three French feeds share them. */
        const expectFrench = (feed) => {
            expect(feed.title).toBe('Lettres de mer');
            expect(feed.description).toContain('Lettres sur la mer.');
            expect(feed.items.map((i) => i.title)).toEqual(['Motifs des marées']);
            expect(feed.items[0].summary).toBe('Les marées suivent la lune.');
        };

        // The Atom feed in French (Rule 10).
        const atom = await readFeed(visitor.request, feedPath(tag, 'atom', inFrench), 'atom');
        expect(atom.status).toBe(200);
        expectFrench(atom);
        expect(atom.items[0].rights).toBe('© Ada Author 2024');

        // The RSS 2.0 feed in French: "fr-CA", the role in French (Rule 10).
        const rss2 = await readFeed(visitor.request, feedPath(tag, 'rss2', inFrench), 'rss2');
        expect(rss2.status).toBe(200);
        expectFrench(rss2);
        expect(rss2.language).toBe('fr-CA');
        expect(rss2.items[0].authors).toEqual(['Ada Author (Auteur-e)']);
        expect(rss2.items[0].rights).toContain('© Ada Author 2024');

        // The RSS 1.0 feed in French: the download "rss.rdf" (Rule 10).
        const rdf = await downloadFeed(visitor, feedPath(tag, 'rss', inFrench));
        expect(rdf.filename).toBe(W.downloadName);
        expectFrench(rdf);
        expect(rdf.language).toBe('fr-CA');
        expect(rdf.items[0].rights).toContain('© Ada Author 2024');

        // Control: the RSS 2.0 address with "/en/" gives the English texts
        // (Rule 10; Fields, "What each item carries").
        const english = await readFeed(visitor.request, feedPath(tag, 'rss2', {locale: 'en'}), 'rss2');
        expect(english.status).toBe(200);
        expect(english.title).toBe('Sea Letters');
        expect(english.language).toBe('en');
        expect(english.description).toContain('Letters on the sea.');
        expect(english.items.map((i) => i.title)).toEqual(['Tidal Patterns']);
        expect(english.items[0].summary).toBe('Tides follow the moon.');
        expect(english.items[0].authors).toEqual(['Ada Author (Author)']);
        expect(english.items[0].rights).toContain('Copyright (c) 2024 Ada Author');
    });
});
