// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U18-web-feeds.spec.js
 *
 * Web feeds: the OPS suite of stable-3_5_0, one test per canonical scenario,
 * S1–S9, all common to the three apps, in the server's own words: a posted
 * preprint is the feeds' item, its page `preprint/view/{id}`, the Preprint
 * Server Manager the "Journal Manager", "Post" / "Unpost" the workflow's
 * publish and unpublish, "Display web feed links on homepage only." the new
 * server's choice, "Section: Preprints" its section line. The {OJS} bullets
 * (issues, "Archives", the current-issue choice) and scenario 2's Translator
 * {OJS OMP} have no end on a server.
 * Spec: lines/stable-3_5_0/docs/specs/U18-web-feeds.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A1, A2, A3, A4, A8, A9, A10, OPS1.
 *
 * Seeding: scenario endpoints only, as footnote s says; publicknowledge and
 * the seeded roster are not used. Every scenario runs on its own scratch
 * server, its path the test's unique tag, with throwaway accounts (the
 * username twice as password): an Author who submits every preprint, a
 * Preprint Server Manager in S2–S7, Readers in S8. Preprints are posted by
 * the submission scenario, a second apart on the server's clock where a test
 * reads their order (the feeds sort by a stamp kept to the second); S2's
 * title edits, "Unpost", "Post", new version and contributor, and S7's
 * "Post", are the screens'. S2 and S7 seed the server's own section with a
 * word limit of 0, without which "Title & Abstract" does not open. Every
 * signed-in actor gets its own `asUser` context; the visitor is a browser
 * context with an empty storage state (patterns.md, parallel lesson 8).
 *
 * The feeds are read with the visitor's request context and parsed
 * (WebFeedPages.readFeed); the RSS 1.0 address is also opened in the
 * browser, which downloads "rss.rdf", and the Atom and RSS 2.0 addresses
 * show as text. Every absence is read settled and paired with a positive
 * control taken the same way (M4, M6): a feed's whole list of titles beside
 * the absent title, the header's feed links counted on a page that is
 * loaded, a row's arrow counted before and after, the "Sidebar" list's other
 * box beside the missing one. Everything here runs in the parallel `ops`
 * project.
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
    pastCloseWindow,
} = require('../../../../shared/playwright/pages/WebFeedPages.js');
const {SidebarSetup} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {SettingsPages, SettingsForm} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {todayCandidates} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {createNewVersion, postPreprint, unpostPreprint} = require('../pages/PublicationPages.js');
const {PublicUserMenu} = require('../pages/LoginSessionsPages.js');

const ALL_PAGES = 'Display web feed links on all application pages.';
const HOMEPAGE = 'Display web feed links on homepage only.';
const PREPRINT_PAGE = 'preprint/view';
/** A new server's own section, with the word limit "Title & Abstract" needs to open (footnote s). */
const OWN_SECTION = [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}];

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
    return `u18${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * A scratch preprint server with the throwaway Author (`${tag}au`, Ada
 * Author) and, with `manager`, a Preprint Server Manager (`${tag}mg`),
 * plus `extra` accounts and context keys. Returns the createContext answer.
 */
async function seedServer(opsApi, tag, {manager = true, extra = [], ...keys} = {}) {
    return opsApi.createContext({
        tag,
        users: [
            ...(manager ? [user(`${tag}mg`, 'Mona', 'Manager', ['manager'])] : []),
            user(`${tag}au`, 'Ada', 'Author', ['author']),
            ...extra,
        ],
        ...keys,
    });
}

/** A preprint submitted by the server's Author; returns the submission answer. */
async function seedPreprint(opsApi, tag, title, extra = {}) {
    return opsApi.createSubmission({
        tag: `${tag}${title.replace(/[^A-Za-z]/g, '').slice(0, 6).toLowerCase()}`,
        context: tag,
        submitter: `${tag}au`,
        title,
        ...extra,
    });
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
 * stamped to the second, so preprints seeded within one second tie in the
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

/** Expect each of the three feeds to list exactly `titles`, in whatever order. */
async function expectFeedTitlesInAnyOrder(visitor, tag, titles) {
    const all = await titlesOfAll(visitor, tag);
    for (const type of FEED_TYPES) {
        expect([...all[type]].sort(), `the ${type} feed's items`).toEqual([...titles].sort());
    }
}

/** A feed's one item with this title. */
function itemOf(feed, title) {
    const found = feed.items.filter((i) => i.title === title);
    expect(found, `items titled "${title}"`).toHaveLength(1);
    return found[0];
}

/** The workflow of a preprint, in the server's words. */
function workflowOf(page, tag, appContext) {
    return new WorkflowPage(page, tag, {appContext, labels: {publicationGroup: 'Preprint'}});
}

/** The three feed addresses of a server (paths), sorted as discoveryHrefs sorts them. */
function feedPaths(tag) {
    return FEED_TYPES.map((type) => feedPath(tag, type)).sort();
}

test.describe('Web feeds', () => {
    test('S1: The three feeds of a journal with a published article', async ({opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const other = `${tag}b`;
        await seedServer(opsApi, tag, {manager: false, context: {name: 'Sea Letters'}});
        const {submissionId: preprintId} = await seedPreprint(opsApi, tag, '<i>Tidal</i> Patterns', {
            abstract: 'Tides follow the moon.',
            published: true,
            datePublished: '2024-03-05',
        });
        await seedPreprint(opsApi, tag, 'Draft Study');
        await seedServer(opsApi, other, {manager: false});
        await seedPreprint(opsApi, other, 'Elsewhere', {published: true});
        const pages = new PublicPages(visitor, tag);
        const home = new RegExp(`/index\\.php/${tag}$`);
        const preprintPage = new RegExp(`/index\\.php/${tag}/${PREPRINT_PAGE}/${preprintId}$`);

        // The Atom feed: the browser shows marked-up text with no tab title;
        // titled "Sea Letters", linked to the home page, one item "Tidal
        // Patterns" in plain text (the exact title below: the seeded one has
        // "Tidal" in italics) with its page, "Ada Author", the abstract and
        // the date (Rules 1, 7, 8; Fields).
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
        expect(atom.items[0].link).toMatch(preprintPage);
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
        expect(rss2.items[0].link).toMatch(preprintPage);
        expect(rss2.items[0].authors).toEqual(['Ada Author (Author)']);
        expect(rss2.items[0].date).toBe('Tue, 05 Mar 2024 00:00:00 +0000');
        expect(rss2.language).toBe('en');

        // The RSS 1.0 feed: the browser downloads "rss.rdf", which holds the
        // same item, dated "2024-03-05", and the language "en" (Rule 2).
        const rdf = await downloadFeed(visitor, feedPath(tag, 'rss'));
        expect(rdf.filename).toBe(W.downloadName);
        expect(rdf.items.map((i) => i.title)).toEqual(['Tidal Patterns']);
        expect(rdf.items[0].link).toMatch(preprintPage);
        expect(rdf.items[0].date).toBe('2024-03-05');
        expect(rdf.language).toBe('en');
        expect(feeds.rss.items.map((i) => i.title)).toEqual(['Tidal Patterns']);

        // Not in the feeds: "Draft Study" and "Elsewhere", beside the one
        // item each lists (Rule 3; "Future Tides" is {OJS}).
        for (const [type, feed] of [...Object.entries(feeds), ['downloaded rss', rdf]]) {
            for (const absent of ['Draft Study', 'Elsewhere']) {
                expect(feed.body, `${absent} in the ${type} feed`).not.toContain(absent);
            }
        }

        // The item's link: it opens the preprint's page of "Tidal Patterns",
        // where "Tidal" is in italics (Rule 7; Fields).
        await visitor.goto(atom.items[0].link);
        await expect(visitor.locator('h1.page_title')).toHaveText('Tidal Patterns', {timeout: 30_000});
        await expect(visitor.locator('h1.page_title i')).toHaveText('Tidal');

        // Other gateway addresses: the gateway alone lands on the home page;
        // an unknown plugin name answers "404 Not Found" (Rule 15).
        await pages.open('/gateway');
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${tag}(/index)?$`));
        await expect(pages.homeBlock()).toHaveCount(1);
        await expect(visitor).toHaveTitle('Sea Letters');
        await pages.expectNotFound(gatewayPath(tag, '/plugin/NoSuchPlugin/atom'));

        // Control: the second server's Atom feed holds "Elsewhere" (Rule 3).
        const elsewhere = await readFeed(visitor.request, feedPath(other, 'atom'), 'atom');
        expect(elsewhere.status).toBe(200);
        expect(elsewhere.items.map((i) => i.title)).toEqual(['Elsewhere']);
    });

    test('S2: The feeds follow publishing', async ({asUser, opsApi, visitor, appContext}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        await seedServer(opsApi, tag, {sections: OWN_SECTION});
        const tidal = await seedPreprint(opsApi, tag, 'Tidal Patterns', {published: true, datePublished: '2024-03-05'});
        await nextServerSecond(visitor.request);
        await seedPreprint(opsApi, tag, 'Coral Reefs', {published: true});
        const page = await actorPage(asUser, `${tag}mg`);
        const workflow = workflowOf(page, tag, appContext);

        // Before: each feed lists "Coral Reefs", then "Tidal Patterns" (Rules 2, 3, 4).
        await expectFeedTitles(visitor, tag, ['Coral Reefs', 'Tidal Patterns']);

        // An edited title: the three feeds show the new title in the old
        // place, below "Coral Reefs" (Rule 4b); then the title is changed
        // back. Each save falls in a later second than the last change of
        // "Coral Reefs", so an edit that moved the item would show it first.
        await workflow.gotoEditorial(tidal.submissionId);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectPublicationStatus('Posted');
        await nextServerSecond(visitor.request);
        for (const title of ['Tidal Patterns and Currents', 'Tidal Patterns']) {
            await workflow.saveTitle(title);
            await expectFeedTitles(visitor, tag, ['Coral Reefs', title]);
        }

        // Unpublished: "Unpost" on the workflow; each feed lists "Coral
        // Reefs" alone (Rule 3).
        await workflow.expectPublicationStatus('Posted');
        await unpostPreprint(page);
        await workflow.expectPublicationStatus('Unposted');
        await expectFeedTitles(visitor, tag, ['Coral Reefs']);

        // Published again: "Post"; each feed lists the two; their order is
        // A8's and is not read from here on (Rule 3).
        await postPreprint(page);
        await workflow.expectPublicationStatus('Posted');
        await expectFeedTitlesInAnyOrder(visitor, tag, ['Coral Reefs', 'Tidal Patterns']);

        // A second version, retitled, with Cara Listed added, and posted: the
        // item reads "Tidal Patterns Revisited" and carries the new version's
        // date, no longer 2024-03-05 (Rule 7; Fields, "What each item
        // carries"). A new server's one contributor role is Author, so "Add
        // Contributor" asks for none.
        await createNewVersion(page);
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectVersion(2);
        await workflow.expectPublicationStatus('Unpublished');
        await workflow.saveTitle('Tidal Patterns Revisited');
        await workflow.addContributor({givenName: 'Cara', familyName: 'Listed', email: 'cara.listed@example.org', country: 'CA'});
        await pastCloseWindow(page);
        await postPreprint(page);
        await workflow.expectPublicationStatus('Posted');
        const feeds = await readAll(visitor, tag);
        const today = todayCandidates();
        for (const type of FEED_TYPES) {
            const titles = feeds[type].items.map((i) => i.title);
            expect([...titles].sort(), `the ${type} feed's items`).toEqual(['Coral Reefs', 'Tidal Patterns Revisited']);
            expect(feeds[type].body, `the old title in the ${type} feed`).not.toMatch(/Tidal Patterns(?! Revisited)/);
            const item = itemOf(feeds[type], 'Tidal Patterns Revisited');
            const shown = type === 'rss2' ? new Date(item.date).toISOString() : item.date;
            expect(today, `the ${type} date ${item.date}`).toContain(shown.slice(0, 10));
        }

        // Several contributors: the RSS 2.0 authors line names both with
        // their one role; Atom and RSS 1.0 give one name each, with no role
        // (Rule 7a; Fields, "What each item carries").
        expect(itemOf(feeds.rss2, 'Tidal Patterns Revisited').authors).toEqual(['Ada Author, Cara Listed (Author)']);
        for (const type of ['atom', 'rss']) {
            expect(itemOf(feeds[type], 'Tidal Patterns Revisited').authors, `the ${type} names`).toEqual(['Ada Author', 'Cara Listed']);
        }

        // Control: "Coral Reefs" stayed in the three feeds throughout: every
        // list above names it (Rule 3).
    });

    test('S3: The "Latest publications" box, and the plugin switched off', async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        await seedServer(opsApi, tag, {plugins: {webfeedplugin: {enabled: true, settings: {recentItems: 5}}}});
        const {submissionId: preprintId} = await seedPreprint(opsApi, tag, 'Tidal Patterns', {published: true});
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
        // home page, "About the Server" and the preprint's page (Rule 11).
        for (const open of [() => pages.home(), () => pages.about(), () => pages.article(preprintId, {pagePath: PREPRINT_PAGE})]) {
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
        await expect(pages.homeBlock()).toHaveCount(1);
        await expect(box.block).toHaveCount(0);
        await expect(discoveryLinks(visitor)).toHaveCount(0);
        for (const type of FEED_TYPES) {
            await pages.expectNotFound(feedPath(tag, type));
        }

        // "Sidebar" no longer lists "Web Feed Plugin" while it lists the
        // other box; the tab is left unsaved (Rule 14).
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

    test('S4: Where the feeds are advertised', async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        await seedServer(opsApi, tag);
        const {submissionId: preprintId} = await seedPreprint(opsApi, tag, 'Tidal Patterns', {published: true});
        const page = await actorPage(asUser, `${tag}mg`);
        const pages = new PublicPages(visitor, tag);
        const plugins = new WebFeedPluginRow(page, tag);
        const three = feedPaths(tag);
        const openPreprint = () => pages.article(preprintId, {pagePath: PREPRINT_PAGE});

        // The plugin's window: "Web Feed Plugin" ticked under "Generic
        // Plugins"; the window titled "Web Feed Plugin" with its
        // description, the heading "Settings", "Display web feed links on
        // homepage only." chosen, 30, "Include identifiers…" unticked,
        // "Cancel" and "OK" (Rule 1; Fields).
        await plugins.goto();
        await expect(plugins.enabledBox).toBeChecked();
        await expect(plugins.categoryHeading()).toHaveText('Generic Plugins');
        let window = await plugins.openSettings();
        await expect(window.title).toHaveText(W.pluginName);
        await expect(window.description).toContainText(W.descriptionFirst);
        await expect(window.description).toContainText(W.descriptionSecond);
        await expect(window.heading).toHaveText(W.settingsHeading);
        await expect(window.labelled('radio', HOMEPAGE)).toBeChecked();
        expect(await window.chosen('displayPage')).toBe('homepage');
        await expect(window.numberBoxNamed(W.numberLabel)).toHaveValue('30');
        await expect(window.labelled('checkbox', W.includeIdentifiers)).not.toBeChecked();
        await expect(window.okButton).toBeVisible();
        await expect(window.cancelLink).toBeVisible();
        await window.cancel();

        // A new server's discovery links: the home page carries the three
        // (Rule 12).
        await pages.home();
        expect(await discoveryHrefs(visitor)).toEqual(three);

        // Control: before the first "OK", "About the Server" and the
        // preprint's page carry no feed link (Rule 12).
        for (const open of [() => pages.about(), openPreprint]) {
            await open();
            await expect(discoveryLinks(visitor)).toHaveCount(0);
        }

        // "…on all application pages.": "OK" closes the window with "Your
        // changes have been saved."; About and the preprint's page now carry
        // the three (Rules 12, 16; Side effects).
        await plugins.goto();
        window = await plugins.openSettings();
        await window.labelled('radio', ALL_PAGES).check();
        await window.okAccepted();
        for (const open of [() => pages.about(), openPreprint]) {
            await open();
            expect(await discoveryHrefs(visitor)).toEqual(three);
        }
    });

    test('S5: Which articles, and how many', async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        await seedServer(opsApi, tag, {
            categories: [
                {path: 'cat-one', title: 'Cat One'},
                {path: 'cat-two', title: 'Cat Two'},
            ],
        });
        await seedPreprint(opsApi, tag, 'Alpha', {published: true, datePublished: '2024-03-03'});
        await nextServerSecond(visitor.request);
        await seedPreprint(opsApi, tag, 'Beta', {published: true, datePublished: '2024-03-02'});
        await nextServerSecond(visitor.request);
        await seedPreprint(opsApi, tag, 'Gamma', {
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
        /** The words of `terms` among an item's subject terms, in the item's order. */
        const among = (item, terms) => item.terms.filter((t) => terms.includes(t));

        // The latest submitted first: "Gamma", "Beta", "Alpha", although
        // "Alpha" carries the latest date; "Gamma" carries its categories,
        // keywords, subject and discipline, one term each, worded as entered,
        // the categories and the keywords each in their own order, and the
        // abstract alone (Rules 2, 4, 9c; Fields, "What each item carries");
        // control: no "Categories:" line yet (Rule 9).
        let feeds = await readAll(visitor, tag);
        expect(feeds.atom.items.map((i) => i.date.slice(0, 10))).toEqual(['2024-03-01', '2024-03-02', '2024-03-03']);
        for (const type of FEED_TYPES) {
            expect(feeds[type].items.map((i) => i.title), `the ${type} feed's items`).toEqual(['Gamma', 'Beta', 'Alpha']);
            const gamma = itemOf(feeds[type], 'Gamma');
            expect(among(gamma, ['Cat One', 'Cat Two']), `"Gamma"'s ${type} categories`).toEqual(['Cat One', 'Cat Two']);
            expect(among(gamma, ['tides', 'moon']), `"Gamma"'s ${type} keywords`).toEqual(['tides', 'moon']);
            expect(among(gamma, ['Oceanography']), `"Gamma"'s ${type} subject`).toEqual(['Oceanography']);
            expect(among(gamma, ['Marine science']), `"Gamma"'s ${type} discipline`).toEqual(['Marine science']);
            expect(gamma.summary, `"Gamma"'s ${type} summary`).toBe('Currents turn at dusk.');
            expect(gamma.summaryLines.some((l) => l.startsWith('Categories:')), 'a "Categories:" line').toBe(false);
        }

        // "Include identifiers…" ticked: "Gamma"'s summary opens with
        // "Section: Preprints", "Categories: Cat One, Cat Two", "Keywords:
        // tides, moon", "Subjects: Oceanography" and "Disciplines: Marine
        // science", then an empty line and the abstract (Rules 9, 9c;
        // Settings bullet 5).
        await plugins.goto();
        let window = await plugins.openSettings();
        await window.labelled('checkbox', W.includeIdentifiers).check();
        await window.okAccepted();
        feeds = await readAll(visitor, tag);
        for (const type of FEED_TYPES) {
            expect(itemOf(feeds[type], 'Gamma').summaryLines, `"Gamma"'s ${type} summary`).toEqual([
                'Section: Preprints',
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

    test('S6: The window\'s number box, "Cancel" and leaving unsaved', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        await seedServer(opsApi, tag);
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
        /** The window as a new server has it: the homepage choice, 30, the box unticked. */
        const expectUnsaved = async (window) => {
            await expect(window.labelled('radio', HOMEPAGE)).toBeChecked();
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

        // The back arrow after a change: the browser's question, accepted;
        // the window closes and nothing is saved.
        await window.typeNumber('5');
        await window.closeByArrow();
        expect(dialogs).toEqual([{type: 'confirm', message: W.leaveQuestion}]);
        window = await openWindow();
        await expect(window.numberBox).toHaveValue('30');

        // Leaving the page, the caret out of the box: the browser asks
        // whether to leave; nothing saved.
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

    test('S7: A journal with nothing published, and the feed\'s description', async ({asUser, opsApi, appContext, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const other = makeTag('s7b', testInfo);
        await seedServer(opsApi, tag, {
            sections: OWN_SECTION,
            context: {name: 'Quiet Waters', acronym: 'QW', country: 'CA', contactName: 'Pat Contact', contactEmail: 'pat.contact@example.org'},
        });
        const firstLight = await seedPreprint(opsApi, tag, 'First Light');
        await seedServer(opsApi, other, {manager: false});
        await seedPreprint(opsApi, other, 'Open Study', {published: true});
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
        // second server's Atom feed, which lists "Open Study", read before and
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

        // The RSS 2.0 feed, once "First Light" is posted: "Quiet Waters", in
        // "en", with that one item (Rules 1, 3; Fields); until then the
        // address is A1's and stays unopened.
        const workflow = workflowOf(page, tag, appContext);
        await workflow.gotoEditorial(firstLight.submissionId);
        await workflow.selectPage('Title & Abstract');
        await postPreprint(page);
        await workflow.expectPublicationStatus('Posted');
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

        // "Server Summary" replaces it, its tags written out [A6] (Rule 8;
        // Settings bullet 9).
        const masthead = await settings.openJournalTab('Masthead');
        await masthead.typeRich('masthead-description-control', 'A journal of quiet seas.');
        await masthead.save();
        expect((await readAtom()).description).toBe('<p>A journal of quiet seas.</p>');
    });

    test('S8: A journal closed to visitors', async ({opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const other = `${tag}b`;
        const hidden = `${tag}c`;
        const reader = `${tag}rd`;
        const hiddenReader = `${hidden}rd`;
        await seedServer(opsApi, tag, {
            manager: false,
            restrictSiteAccess: true,
            extra: [user(reader, 'Rita', 'Reader', ['reader'])],
        });
        await seedPreprint(opsApi, tag, 'Tidal Patterns', {published: true});
        await seedServer(opsApi, other, {manager: false});
        await seedPreprint(opsApi, other, 'Open Study', {published: true});
        await seedServer(opsApi, hidden, {
            manager: false,
            context: {name: 'Hidden Letters', enabled: false},
            extra: [user(hiddenReader, 'Hugo', 'Reader', ['reader'])],
        });
        await seedPreprint(opsApi, hidden, 'Hidden Study', {published: true});
        const pages = new PublicPages(visitor, tag);

        // Control: before the sign-in, the second server's Atom feed shows
        // and lists "Open Study" (Rule 13).
        const open = await openFeedInBrowser(visitor, feedPath(other, 'atom'));
        expect(open.status).toBe(200);
        expect(open.contentType).toMatch(/^application\/atom\+xml/);
        const openAtom = await readFeed(visitor.request, feedPath(other, 'atom'), 'atom');
        expect(openAtom.items.map((i) => i.title)).toEqual(['Open Study']);

        // Signed out: each of the three addresses opens the Login page in
        // place of the feed (Rule 13; Settings bullet 7).
        for (const type of ['rss2', 'rss', 'atom']) {
            await pages.expectLogin(feedPath(tag, type));
            await expect(visitor).toHaveURL(new RegExp(`source=.*${encodeURIComponent(feedPath(tag, type)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
        }

        // Signed in there as the Reader: the three show their feed, listing
        // "Tidal Patterns" (Rules 3, 13).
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

        // A server not enabled publicly, signed in: the same Reader, with no
        // role there, reads its Atom feed (Rule 13).
        const hiddenShown = await openFeedInBrowser(visitor, feedPath(hidden, 'atom'));
        expect(hiddenShown.status).toBe(200);
        expect(hiddenShown.contentType).toMatch(/^application\/atom\+xml/);
        const hiddenAtom = await readFeed(visitor.request, feedPath(hidden, 'atom'), 'atom');
        expect(hiddenAtom.items.map((i) => i.title)).toEqual(['Hidden Study']);

        // Signed out, the same address opens the Login page; the third
        // server's own Reader signs in there and lands on that server's home
        // page, not on the feed (Rule 13; Settings bullet 8).
        await pages.home();
        await new PublicUserMenu(visitor).logout(reader);
        const hiddenPages = new PublicPages(visitor, hidden);
        await hiddenPages.expectLogin(feedPath(hidden, 'atom'));
        await new LoginPage(visitor).signIn(hiddenReader, `${hiddenReader}${hiddenReader}`);
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${hidden}(/index)?$`));
        await expect(hiddenPages.homeBlock()).toHaveCount(1);
        await expect(visitor).toHaveTitle('Hidden Letters');
    });

    test('S9: The feeds read in French', async ({opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const locales = ['en', 'fr_CA'];
        await seedServer(opsApi, tag, {
            manager: false,
            context: {
                name: {en: 'Sea Letters', fr_CA: 'Lettres de mer'},
                description: {en: 'Letters on the sea.', fr_CA: 'Lettres sur la mer.'},
                primaryLocale: 'en',
                supportedLocales: locales,
                supportedFormLocales: locales,
                supportedSubmissionLocales: locales,
            },
        });
        await opsApi.createSubmission({
            tag: `${tag}tidal`,
            context: tag,
            submitter: `${tag}au`,
            title: {en: 'Tidal Patterns', fr_CA: 'Motifs des marées'},
            abstract: {en: 'Tides follow the moon.', fr_CA: 'Les marées suivent la lune.'},
            copyrightHolder: {en: 'Ada Author', fr_CA: 'Ada Author'},
            copyrightYear: 2024,
            published: true,
        });
        const french = (type) => feedPath(tag, type, {locale: 'fr_CA'});
        /** The title, the description and the one item, in French (Rule 10). */
        const expectFrench = (feed) => {
            expect(feed.title).toBe('Lettres de mer');
            expect(feed.description).toContain('Lettres sur la mer.');
            expect(feed.items.map((i) => i.title)).toEqual(['Motifs des marées']);
            expect(feed.items[0].summary).toBe('Les marées suivent la lune.');
        };

        // The Atom feed in French (Rule 10).
        const atom = await readFeed(visitor.request, french('atom'), 'atom');
        expect(atom.status).toBe(200);
        expectFrench(atom);
        expect(atom.items[0].rights).toBe('© Ada Author 2024');

        // The RSS 2.0 feed in French: "fr-CA", the role "Auteur-e".
        const rss2 = await readFeed(visitor.request, french('rss2'), 'rss2');
        expect(rss2.status).toBe(200);
        expectFrench(rss2);
        expect(rss2.language).toBe('fr-CA');
        expect(rss2.items[0].authors).toEqual(['Ada Author (Auteur-e)']);
        expect(rss2.items[0].rights).toContain('© Ada Author 2024');

        // The RSS 1.0 feed in French: the download "rss.rdf".
        const rdf = await downloadFeed(visitor, french('rss'));
        expect(rdf.filename).toBe(W.downloadName);
        expectFrench(rdf);
        expect(rdf.language).toBe('fr-CA');
        expect(rdf.items[0].rights).toContain('© Ada Author 2024');

        // Control: the RSS 2.0 feed at the English address (Rule 10; Fields).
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
