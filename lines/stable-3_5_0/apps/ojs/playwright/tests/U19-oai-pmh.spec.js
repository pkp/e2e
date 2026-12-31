// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U19-oai-pmh.spec.js
 *
 * OAI-PMH: the OJS suite of stable-3_5_0, one test per canonical scenario,
 * S1–S12, and four `test.fixme`s: S1–S6, S11 and S12 common to the three
 * apps with their {OJS} bullets inline ("Future Tides" scheduled in an unpublished issue, four
 * formats, S3's empty journal, S5's "Odd Notes" with its sections named by
 * their number, S12's license terms and MARC title), S7 {OJS OPS} ("Enable
 * OAI"), S8–S10 {OJS} (MARC and RFC1807, JATS, subscriptions and DRIVER).
 * Spec: lines/stable-3_5_0/docs/specs/U19-oai-pmh.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A3, A4, A5, A6, A7, A10, A12, A14,
 * A17, A19, A21, A23, A24, A28, A29, A30, A31, A32, A33. A9 is read as
 * S10 states it.
 *
 * Four `test.fixme`s stand beside S2, S9 (two) and S11 for faults of this
 * version alone, each asserting what should happen (docs/tracking/ci-triage.md,
 * the three rows "Found by the 3.5 build-out of U19"): the addresses a
 * journal's record gives at the site-wide address (the paragraph under the
 * Dublin Core table), the volume of an uploaded JATS file that has its own
 * (Rule 22a), the collection year of an issue that shows none (the JATS
 * record), and the datestamp after a new version is unpublished (Rules 5b,
 * 20a). The ordinary tests read none of the four.
 *
 * Seeding: scenario endpoints only, as footnote s says; publicknowledge and
 * the seeded roster are not used. Every scenario runs on its own scratch
 * journals, each path the test's unique tag (plus a letter), with throwaway
 * accounts (the username twice as password): an Author "Ada Author" who
 * submits every article and, where a screen is driven, a Journal Manager;
 * S6's Site Administrator is `admin`. Articles are published by the
 * submission scenario (`published`, no `datePublished`), so every datestamp
 * and "Date" is today, UTC; with no `issue` they go into the "Vol. 1 No. 1
 * ({this year})" the seed makes. The first section's `abbrev` is a bare
 * string (a locale map stores "Array", scenarios.md). No key fills "Prefix",
 * "Pages", the version's license address or the journal's "License Terms":
 * the manager types them (S8, S9, S12). S5's "Bare Notes" is seeded "BAR",
 * whose abbreviation rows are then deleted through the app's query builder
 * in the PHP CLI (`deleteSectionAbbrev`): no screen saves an empty one. The
 * unpublishes, the publishes of S3, S6 and S11, S11's second version, "Enable
 * OAI" (S7), the plugin ticks and the JATS window (S9) and the Hosted
 * Journals window (S6) are the screens'. S6's "Sea Letters" has a `country`
 * and an `acronym`, without which that window refuses its "Save".
 *
 * Reading: the visitor is the fixture `page` (no user: signed out). The OAI
 * answers are read raw through OaiPages' OaiRepository, a fresh request
 * context per read, and the browser view ("OAI 2.0 Request Results") is
 * opened in the visitor's page where a scenario reads the page itself; a
 * signed-in reader's requests go through that person's own browser context.
 * The site-wide address lists every context on the install, so its reads are
 * GetRecord and `set`-filtered lists of the scenario's own journals. The
 * repository identifier is read from Identify, and the formats are compared
 * as a set (their order differs between installs). Every absence is read on a
 * settled answer (a whole server response) beside a positive control taken
 * the same way (M4, M6). Everything here runs in the parallel `ojs` project:
 * every setting changed is a scratch journal's own.
 */
const {execFileSync} = require('child_process');
const fs = require('fs');
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {
    SITE_PATH,
    OAI_TEXT: O,
    parseMarc,
    marcValues,
    parseRfc,
    oaiIdentifier,
    utcDate,
    recordOf,
    liveTitles,
    OaiRepository,
    OaiView,
    EnableOaiField,
    PluginGrid,
    JatsFormatWindow,
    HostedContextEditWindow,
    saveTitleAbstract,
    saveLicenseTerms,
    siteContactEmail,
} = require('../../../../shared/playwright/pages/OaiPages.js');
const {AccessSettings} = require('../../../../shared/playwright/pages/SubscriptionsPages.js');
const {GalleyManager} = require('../../../../shared/playwright/pages/GalleysPages.js');
const {PublishScreen, IssuesScreen} = require('../pages/PublishSchedulePages.js');

const M = O.messages;
const KIND = 'article';
const PDF = [{label: 'PDF', file: 'article.pdf'}];
const XML = [{label: 'XML', file: 'article.xml'}];
const HOSTED = {hostedLabel: 'Hosted Journals'};
const OAI_FORMATS = ['marcxml', 'oai_dc', 'oai_marc', 'rfc1807'];
const CC_BY = 'https://creativecommons.org/licenses/by/4.0';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u19s${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * A scratch journal with the throwaway Author (`${tag}au`, Ada Author) and,
 * with `manager`, a Journal Manager (`${tag}mg`), plus context keys.
 */
async function seedJournal(ojsApi, tag, {manager = false, ...keys} = {}) {
    return ojsApi.createContext({
        tag,
        users: [
            ...(manager ? [user(`${tag}mg`, 'Mona', 'Manager', ['manager'])] : []),
            user(`${tag}au`, 'Ada', 'Author', ['author']),
        ],
        ...keys,
    });
}

/** An article submitted by the journal's Author; returns the createSubmission answer. */
async function seedArticle(ojsApi, tag, title, extra = {}) {
    return ojsApi.createSubmission({
        tag: `${tag}${title.replace(/[^A-Za-z]/g, '').slice(0, 6).toLowerCase()}`,
        context: tag,
        submitter: `${tag}au`,
        title,
        ...extra,
    });
}

/** The page of a signed-in actor (its own `asUser` context). */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Sorted copy. */
const sorted = (list) => [...list].sort();

/** The metadata prefixes an answer lists, sorted. */
const prefixes = (answer) => sorted(answer.formats.map((f) => f.prefix));

/** Expect an answer to be the refusal `code` with `message`, and nothing else. */
function expectRefusal(answer, code, message, what) {
    expect(answer.status, `${what}: the address answers`).toBe(200);
    expect(answer.errors, `${what}: one error`).toEqual([{code, message}]);
    expect(answer.records, `${what}: no record`).toEqual([]);
}

/** Expect a GetRecord answer to hold the live Dublin Core record of `identifier` titled `title`. */
function expectLiveRecord(answer, identifier, title, what) {
    expect(answer.error, `${what}: no error`).toBeNull();
    const record = recordOf(answer, identifier);
    expect(record, `${what}: the record of ${identifier}`).toBeTruthy();
    expect(record && record.header.deleted, `${what}: not deleted`).toBe(false);
    expect(record && record.dc && record.dc.title, `${what}: its Dublin Core title`).toEqual([title]);
}

/** The identifier of the live record titled `title` in a walked list (fails when there is none or several). */
function identifierOfTitle(list, title) {
    const matches = list.records.filter((r) => r.header && !r.header.deleted && r.dc && r.dc.title[0] === title);
    expect(matches.map((r) => r.header.identifier), `one live record titled ${title}`).toHaveLength(1);
    return matches[0].header.identifier;
}

/** The repository identifier the journal's Identify names. */
async function repositoryIdentifierOf(oai) {
    const identify = await oai.identify();
    expect(identify.identify, 'Identify answers').toBeTruthy();
    return /** @type {string} */ (identify.identify && identify.identify.repositoryIdentifier);
}

/** Every page of the browser view carries the request links above and below, "About the XSLT", and "Request URL". */
async function expectViewFrame(view, requestUrl) {
    expect(await view.quickLinkNames('top')).toEqual(O.quickLinks);
    expect(await view.quickLinkNames('bottom')).toEqual(O.quickLinks);
    await expect(view.aboutXslt()).toBeVisible();
    expect(await view.value('Request URL')).toBe(requestUrl);
}

/** Open an article's workflow on its publication page "Title & Abstract". */
async function openTitlePage(pub, submissionId) {
    await pub.gotoEditorial(submissionId);
    await pub.selectPage('Title & Abstract');
}

/** Publish the version shown, which has its issue: `label` is the publish button's. */
async function publishShown(pub, label = 'Schedule For Publication') {
    await pub.pressPublishDirect(label);
    await pub.confirmPublishing('Publish');
    await pub.expectPublicationStatus('Published');
}

/** Unpublish a published article on its workflow (U49 scenario 3's way). */
async function unpublishOnScreen(pub, submissionId) {
    await openTitlePage(pub, submissionId);
    await pub.expectPublicationStatus('Published');
    await pub.unpublish();
    await pub.expectPublicationStatus('Unscheduled');
}

/** Type the version's license address on "Permissions & Disclosure" and save. */
async function saveLicenseAddress(pub, submissionId, address) {
    await pub.gotoEditorial(submissionId);
    await pub.selectPage('Permissions & Disclosure');
    await pub.primaryColumn().locator('input[name="licenseUrl"]').fill(address);
    await pub.pressEntrySave(true);
}

/** The inside of an element of a JATS document, or '' when it is empty or not there. */
function inside(xml, element) {
    return (String(xml).match(new RegExp(`<${element}(?:\\s[^>]*)?>([\\s\\S]*?)</${element}>`)) || [])[1]?.trim() || '';
}

/**
 * Delete a section's abbreviation (every locale) on a scratch journal: the
 * state an earlier version of the application left ("Bare Notes", S5,
 * Rule 7e), which no screen and no scenario key makes (the section window
 * refuses "Save" with the box empty). It runs through the app's own query
 * builder in the PHP CLI, on the fleet's config (PKP_CONFIG_FILE), so it
 * holds on every database the suites run on (PRINCIPLES D8). Returns the
 * rows deleted.
 */
function deleteSectionAbbrev(contextPath, abbrev) {
    const code = `
        define('INDEX_FILE_LOCATION', getcwd() . '/index.php');
        require 'lib/pkp/classes/cliTool/CommandLineTool.php';
        \\APP\\core\\Application::get();
        [$path, $abbrev] = json_decode($argv[1], true);
        $db = '\\Illuminate\\Support\\Facades\\DB';
        $journalId = $db::table('journals')->where('path', $path)->value('journal_id');
        $sectionId = $db::table('section_settings as s')
            ->join('sections as x', 'x.section_id', '=', 's.section_id')
            ->where('x.journal_id', $journalId)->where('s.setting_name', 'abbrev')->where('s.setting_value', $abbrev)
            ->value('s.section_id');
        echo $sectionId ? $db::table('section_settings')->where('section_id', $sectionId)->where('setting_name', 'abbrev')->delete() : 0;
    `;
    const out = execFileSync('php', ['-r', code, '--', JSON.stringify([contextPath, abbrev])], {
        cwd: process.env.PKP_APP_ROOT,
        env: process.env, // PKP_CONFIG_FILE points the CLI at the fleet's config
        encoding: 'utf8',
        timeout: 60_000,
    });
    return Number(out.trim().split('\n').pop());
}

test.describe('OAI-PMH', () => {
    test('S1: A harvester reads a journal\'s address', async ({ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(1, testInfo);
        const other = `${tag}b`;
        const issue = {volume: 1, number: 2, year: 2026};
        await seedJournal(ojsApi, tag, {
            context: {name: 'Sea Letters', contactName: 'Pat Contact', contactEmail: 'pat.contact@example.org'},
            sections: [{abbrev: 'ART', title: 'Articles'}],
            issues: [issue],
        });
        const tidal = await seedArticle(ojsApi, tag, 'Tidal Patterns', {
            abstract: 'Tides follow the moon.',
            keywords: ['tides', 'moon'],
            published: true,
            galleys: PDF,
        });
        const draft = await seedArticle(ojsApi, tag, 'Draft Study', {submitted: true});
        const future = await seedArticle(ojsApi, tag, 'Future Tides', {published: true, issue});
        await seedJournal(ojsApi, other);
        const elsewhere = await seedArticle(ojsApi, other, 'Elsewhere', {published: true});
        const oai = new OaiRepository(String(baseURL), tag);
        const address = oai.address();
        const view = new OaiView(page);
        const today = utcDate();
        const articlePage = `${baseURL}/index.php/${tag}/article/view/${tidal.submissionId}`;
        const galleyAddress = `${articlePage}/${tidal.galleys[0].id}`;

        // Identify: the page "OAI 2.0 Request Results" and the table
        // (Fields, "Identify").
        await view.open(tag, 'verb=Identify');
        await expect(page).toHaveTitle(O.pageTitle);
        await expect(view.requestType()).toHaveText('Request was of type Identify.');
        await expect(view.intro()).toHaveText(O.intro);
        expect(await view.value('Repository Name')).toBe('Sea Letters');
        expect(await view.value('Base URL')).toBe(address);
        expect(await view.value('Protocol Version')).toBe('2.0');
        expect(await view.value('Deleted Record Policy')).toBe('persistent');
        expect(await view.value('Granularity')).toBe('YYYY-MM-DDThh:mm:ssZ');
        expect(await view.value('Admin Email')).toBe('pat.contact@example.org');
        await expect(page.getByRole('heading', {name: 'OAI-Identifier', exact: true})).toBeVisible();
        expect(await view.value('Scheme')).toBe('oai');
        expect(await view.value('Delimiter')).toBe(':');
        const repo = await view.value('Repository Identifier');
        expect(repo).not.toBe('');
        expect(await view.value('Sample OAI Identifier')).toBe(oaiIdentifier(repo, KIND, 1));
        for (const words of ['Open Journal Systems', 'Public Knowledge Project', 'pkp.contact@gmail.com']) {
            await expect(view.softwareBlock(), 'the software').toContainText(words);
        }
        await expectViewFrame(view, address);
        const tidalId = oaiIdentifier(repo, KIND, tidal.submissionId);

        // ListSets: the journal, then its section "Articles" (Rule 7).
        await view.pressQuickLink('ListSets');
        await expect(view.requestType()).toHaveText('Request was of type ListSets.');
        await expect(view.setBlocks()).toHaveCount(2);
        expect(await view.setSpecs(view.setBlock('Sea Letters'))).toEqual([tag]);
        expect(await view.setSpecs(view.setBlock('Articles'))).toEqual([`${tag}:ART`]);
        await expectViewFrame(view, address);

        // ListMetadataFormats: four formats (Rule 10; the table "The formats").
        await view.pressQuickLink('ListMetadataFormats');
        await expect(view.requestType()).toHaveText('Request was of type ListMetadataFormats.');
        await expect(page.getByText(O.formatsIntro, {exact: true})).toBeVisible();
        await expect(view.formatBlocks()).toHaveCount(4);
        expect(sorted(await view.valueList('metadataPrefix'))).toEqual(OAI_FORMATS);
        await expectViewFrame(view, address);

        // ListRecords: the record of "Tidal Patterns", its identifier and its
        // section's setSpec (Rules 3, 7d; the table "A record's header").
        await view.pressQuickLink('ListRecords');
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        await expectViewFrame(view, address);
        const block = await view.findRecord(tidalId);
        expect(await view.identifierIn(block)).toBe(tidalId);
        expect(await view.setSpecs(block)).toEqual([`${tag}:ART`]);
        const list = await oai.listAll('ListRecords');
        const listed = recordOf(list, tidalId);
        expect(listed && listed.header.setSpecs).toEqual([`${tag}:ART`]);
        expect(listed && listed.dc && listed.dc.title).toEqual(['Tidal Patterns']);

        // Not listed: "Draft Study", "Future Tides" and "Elsewhere", beside
        // "Tidal Patterns" (Rule 3).
        const titles = list.records.filter((r) => r.dc).flatMap((r) => r.dc.title);
        expect(titles).toContain('Tidal Patterns');
        for (const absent of ['Draft Study', 'Future Tides', 'Elsewhere']) {
            expect(titles, `${absent} listed`).not.toContain(absent);
        }
        const identifiers = list.headers.map((h) => h.identifier);
        expect(identifiers).toContain(tidalId);
        for (const [name, item] of [['Draft Study', draft], ['Future Tides', future], ['Elsewhere', elsewhere]]) {
            expect(identifiers, `${name}'s identifier listed`).not.toContain(oaiIdentifier(repo, KIND, item.submissionId));
        }
        expect(list.records.filter((r) => r.header && r.header.setSpecs.some((s) => s.startsWith(`${tag}:`))).length).toBe(1);

        // GetRecord: the header's "oai_dc" opens the Dublin Core record
        // (Rule 11; the table "The Dublin Core record").
        await block.getByRole('link', {name: 'oai_dc', exact: true}).click();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type GetRecord.');
        await expect(view.recordHeading(tidalId)).toHaveCount(1);
        await expect(page.getByRole('heading', {name: O.dcHeading, exact: true})).toBeVisible();
        const shown = view.record(tidalId);
        expect(await view.valueList('Title', shown)).toEqual(['Tidal Patterns']);
        expect(await view.valueList('Author or Creator', shown)).toEqual(['Author, Ada']);
        expect(await view.valueList('Description', shown)).toEqual(['Tides follow the moon.']);
        expect(await view.valueList('Date', shown)).toEqual([today]);
        expect(sorted(await view.valueList('Subject and Keywords', shown))).toEqual(['moon', 'tides']);
        expect(await view.valueList('Publisher', shown)).toEqual(['Sea Letters']);
        expect(await view.valueList('Resource Type', shown)).toEqual(
            expect.arrayContaining(['info:eu-repo/semantics/article', 'info:eu-repo/semantics/publishedVersion'])
        );
        expect(await view.valueList('Format', shown)).toEqual(['application/pdf']);
        expect(await view.valueList('Resource Identifier', shown)).toEqual([articlePage]);
        expect(await view.valueList('Language', shown)).toEqual(['en']);
        await expect(view.values('Relation', shown).getByRole('link')).toHaveAttribute('href', galleyAddress);
        expect(galleyAddress.length, 'an address the page folds').toBeGreaterThan(50);
        expect(await view.valueList('Relation', shown)).toEqual(['URL URL not shown as it is very long.']);
        await expectViewFrame(view, address);
        const record = await oai.getRecord(tidalId);
        expectLiveRecord(record, tidalId, 'Tidal Patterns', 'GetRecord');
        const dc = /** @type {any} */ (recordOf(record, tidalId)).dc;
        expect(dc.relation).toEqual([galleyAddress]);
        expect(dc.identifier).toEqual([articlePage]);

        // The browser view: back on ListSets, "Records" of "Articles" lists
        // "Tidal Patterns" (Fields, "The browser view").
        await view.pressQuickLink('ListSets');
        await view.setBlock('Articles').getByRole('link', {name: 'Records', exact: true}).click();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        await expect(view.recordHeading(tidalId)).toHaveCount(1);
        expect(await view.recordIdentifiers()).toEqual([tidalId]);
        await expectViewFrame(view, address);

        // Control: the second journal's ListRecords lists "Elsewhere" (Rule 3).
        const second = await new OaiRepository(String(baseURL), other).listAll('ListRecords');
        expect(liveTitles(second)).toEqual(['Elsewhere']);
    });

    test('S2: The site-wide address answers for every journal', async ({asUser, ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        const sea = makeTag(2, testInfo);
        const hill = `${sea}h`;
        await seedJournal(ojsApi, sea, {context: {name: 'Sea Letters'}});
        await seedArticle(ojsApi, sea, 'Tidal Patterns', {published: true});
        await seedJournal(ojsApi, hill, {context: {name: 'Hill Notes'}});
        await seedArticle(ojsApi, hill, 'Mountain Air', {published: true});
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const seaOai = new OaiRepository(String(baseURL), sea);
        const hillOai = new OaiRepository(String(baseURL), hill);
        const view = new OaiView(page);
        const siteLanded = `${baseURL}/index.php/index/en/oai`;

        // Identify: the browser lands on …/index/en/oai, and "Base URL" and
        // "Request URL" read that address; "Repository Name" is empty and
        // "Admin Email" is the site's contact (Rules 16, 19a).
        await view.open(SITE_PATH, 'verb=Identify');
        await expect(page).toHaveURL(`${siteLanded}?verb=Identify`);
        expect(await view.value('Base URL')).toBe(siteLanded);
        expect(await view.value('Request URL')).toBe(siteLanded);
        const identify = await site.identify();
        expect(identify.url).toBe(`${siteLanded}?verb=Identify`);
        expect(identify.identify && identify.identify.baseURL).toBe(siteLanded);
        expect(identify.identify && identify.identify.repositoryName).toBe('');
        expect(await view.value('Repository Name')).toBe('');
        const admin = await actorPage(asUser, 'admin');
        const contactEmail = await siteContactEmail(admin);
        expect(identify.identify && identify.identify.adminEmail).toBe(contactEmail);
        expect(await view.value('Admin Email')).toBe(contactEmail);

        // A journal with one language: the address with a language in it is
        // sent on to the plain one (Fields, "The two addresses").
        await view.open(`${sea}/en`, 'verb=Identify');
        await expect(page).toHaveURL(`${seaOai.address()}?verb=Identify`);
        expect(await view.value('Base URL')).toBe(seaOai.address());
        expect(await view.value('Repository Name')).toBe('Sea Letters');

        // Each journal's record: its identifier from its own ListRecords,
        // then its Dublin Core record at the site-wide address (Rules 15, 16).
        const tidalId = identifierOfTitle(await seaOai.listAll('ListRecords'), 'Tidal Patterns');
        const mountainId = identifierOfTitle(await hillOai.listAll('ListRecords'), 'Mountain Air');
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord of Tidal Patterns');
        expectLiveRecord(await site.getRecord(mountainId), mountainId, 'Mountain Air', 'site-wide GetRecord of Mountain Air');

        // One journal's set: each journal's path lists its own article and
        // not the other's (Rules 8, 16).
        const seaSet = await site.listRecords({set: sea});
        expect(seaSet.error).toBeNull();
        expect(liveTitles(seaSet)).toEqual(['Tidal Patterns']);
        const hillSet = await site.listRecords({set: hill});
        expect(hillSet.error).toBeNull();
        expect(liveTitles(hillSet)).toEqual(['Mountain Air']);

        // Not across journals: "Sea Letters" does not hold "Mountain Air" (Rule 15).
        expectRefusal(await seaOai.getRecord(mountainId), 'idDoesNotExist', M.noIdentifier, 'Sea Letters, Mountain Air');

        // Control: "Hill Notes" does (Rule 15).
        expectLiveRecord(await hillOai.getRecord(mountainId), mountainId, 'Mountain Air', 'Hill Notes, Mountain Air');
    });

    // The app's fault, stated under the Dublin Core table: at the site-wide
    // address a journal's record gives the article's and the galleys'
    // addresses with "index" where the journal's path belongs. Enabled when
    // they are the journal's own there too.
    test.fixme('S2: a record read at the site-wide address gives the article\'s own addresses (the Dublin Core record: they say "index" for the journal\'s path; ci-triage "Found by the 3.5 build-out of U19")', async ({ojsApi, baseURL}, testInfo) => {
        const tag = makeTag('2f', testInfo);
        await seedJournal(ojsApi, tag);
        const tidal = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true, galleys: PDF});
        const oai = new OaiRepository(String(baseURL), tag);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const tidalId = oaiIdentifier(await repositoryIdentifierOf(oai), KIND, tidal.submissionId);
        const articlePage = `${baseURL}/index.php/${tag}/article/view/${tidal.submissionId}`;
        const own = {identifier: [articlePage], relation: [`${articlePage}/${tidal.galleys[0].id}`]};
        const addressesAt = async (from, what) => {
            const answer = await from.getRecord(tidalId);
            expectLiveRecord(answer, tidalId, 'Tidal Patterns', what);
            const {dc} = /** @type {any} */ (recordOf(answer, tidalId));
            return {identifier: dc.identifier, relation: dc.relation};
        };
        expect(await addressesAt(oai, 'at the journal\'s address'), 'Control: at the journal\'s address').toEqual(own);
        expect(await addressesAt(site, 'at the site-wide address'), 'at the site-wide address').toEqual(own);
    });

    test('S3: Records follow publishing', async ({asUser, ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(3, testInfo);
        const empty = `${tag}e`;
        await seedJournal(ojsApi, tag, {manager: true});
        const tidal = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true});
        await seedArticle(ojsApi, tag, 'Coral Reefs', {published: true});
        await seedJournal(ojsApi, empty, {context: {name: 'Empty Shelf'}});
        const oai = new OaiRepository(String(baseURL), tag);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const emptyOai = new OaiRepository(String(baseURL), empty);
        const view = new OaiView(page);
        const pub = new PublishScreen(await actorPage(asUser, `${tag}mg`), tag);
        const today = utcDate();

        // Before: "Tidal Patterns", then "Coral Reefs" (Rules 4b, 6).
        const before = await oai.listAll('ListRecords');
        expect(liveTitles(before)).toEqual(['Tidal Patterns', 'Coral Reefs']);
        expect(before.records.filter((r) => r.header && r.header.deleted), 'no deleted record before').toEqual([]);
        const tidalId = identifierOfTitle(before, 'Tidal Patterns');
        const coralId = identifierOfTitle(before, 'Coral Reefs');
        const tidalSets = /** @type {any} */ (recordOf(before, tidalId)).header.setSpecs;
        expectLiveRecord(await site.getRecord(coralId), coralId, 'Coral Reefs', 'Control, before');

        // Unpublished: the site-wide GetRecord shows the same identifier,
        // today's datestamp, the same set, deleted, no metadata (Rules 4, 4a).
        await unpublishOnScreen(pub, tidal.submissionId);
        const deleted = await site.getRecord(tidalId);
        expect(deleted.error).toBeNull();
        const gone = recordOf(deleted, tidalId);
        expect(gone, 'the deleted record').toBeTruthy();
        expect(gone && gone.header.deleted).toBe(true);
        // The unpublish may cross midnight UTC after `today` was taken.
        expect(gone && gone.header.datestamp).toMatch(new RegExp(`^(${today}|${utcDate()})T`));
        expect(gone && gone.header.setSpecs).toEqual(tidalSets);
        expect(gone && gone.metadata).toBeNull();
        expectLiveRecord(await site.getRecord(coralId), coralId, 'Coral Reefs', 'Control, unpublished');

        // The journal's own address: "Coral Reefs" listed live, "Tidal
        // Patterns" only as its deleted record, the same identifier with
        // "This record has been deleted." under its header (Rule 4b).
        const after = await oai.listAll('ListRecords');
        expect(liveTitles(after)).toEqual(['Coral Reefs']);
        expect(sorted(after.headers.map((h) => h.identifier))).toEqual(sorted([tidalId, coralId]));
        const ownDeleted = recordOf(after, tidalId);
        expect(ownDeleted, 'the deleted record at the journal\'s address').toBeTruthy();
        expect(ownDeleted && ownDeleted.header.deleted).toBe(true);
        expect(ownDeleted && ownDeleted.header.setSpecs).toEqual(tidalSets);
        expect(ownDeleted && ownDeleted.metadata).toBeNull();
        await view.open(tag, {verb: 'ListRecords', metadataPrefix: 'oai_dc'});
        const deletedBlock = await view.findRecord(tidalId);
        expect(await view.identifierIn(deletedBlock)).toBe(tidalId);
        await expect(deletedBlock.getByText(O.deleted, {exact: true})).toBeVisible();
        await expect(deletedBlock.getByRole('heading', {name: O.dcHeading, exact: true})).toHaveCount(0);
        const coralBlock = await view.findRecord(coralId);
        await expect(coralBlock.getByRole('heading', {name: O.dcHeading, exact: true})).toBeVisible();
        await expect(coralBlock.getByText(O.deleted, {exact: true})).toHaveCount(0);

        // ListIdentifiers at the top of the page: both identifiers (Rule 4b).
        await view.pressQuickLink('ListIdentifiers');
        await expect(view.requestType()).toHaveText('Request was of type ListIdentifiers.');
        const listedIds = (await view.valueList('OAI Identifier')).map((v) => v.replace(/\s*oai_dc\s+formats\s*$/, ''));
        expect(sorted(listedIds)).toEqual(sorted([tidalId, coralId]));

        // The journal's GetRecord: the deleted header, no Dublin Core (Rules 4b, 15).
        const ownGet = await oai.getRecord(tidalId);
        expect(ownGet.error).toBeNull();
        const ownGot = recordOf(ownGet, tidalId);
        expect(ownGot && ownGot.header.deleted).toBe(true);
        expect(ownGot && ownGot.metadata).toBeNull();
        await view.open(tag, {verb: 'GetRecord', metadataPrefix: 'oai_dc', identifier: tidalId});
        await expect(view.recordHeading(tidalId)).toHaveCount(1);
        await expect(view.record(tidalId).getByText(O.deleted, {exact: true})).toBeVisible();
        await expect(page.getByRole('heading', {name: O.dcHeading, exact: true})).toHaveCount(0);

        // Its "Earliest Datestamp": the older of the two datestamps the
        // list showed (Fields, "Identify").
        await view.pressQuickLink('Identify');
        await expect(view.requestType()).toHaveText('Request was of type Identify.');
        const stamps = sorted(after.headers.map((h) => /** @type {string} */ (h.datestamp)));
        expect(stamps).toHaveLength(2);
        expect(await view.value('Earliest Datestamp')).toBe(stamps[0]);

        // The journal's set, site-wide: "Coral Reefs" and the deleted record
        // of "Tidal Patterns" (Rule 4b).
        const siteSet = await site.listAll('ListRecords', {set: tag});
        expect(siteSet.error).toBeNull();
        expect(liveTitles(siteSet)).toEqual(['Coral Reefs']);
        expect(sorted(siteSet.headers.map((h) => h.identifier))).toEqual(sorted([tidalId, coralId]));
        const siteDeleted = recordOf(siteSet, tidalId);
        expect(siteDeleted && siteDeleted.header.deleted).toBe(true);

        // An empty journal: nothing to list, the moment of the request as
        // its "Earliest Datestamp", and no record of "Tidal Patterns" (Rules
        // 3, 4b, 15; Fields, "Identify").
        expectRefusal(await emptyOai.listRecords(), 'noRecordsMatch', M.noRecords, 'Empty Shelf ListRecords');
        const emptyIdentify = await emptyOai.identify();
        expect(emptyIdentify.identify && emptyIdentify.identify.repositoryName).toBe('Empty Shelf');
        const earliest = Date.parse(String(emptyIdentify.identify && emptyIdentify.identify.earliestDatestamp));
        const answered = Date.parse(String(emptyIdentify.responseDate));
        expect(Math.abs(earliest - answered), 'Earliest Datestamp is the moment of the request').toBeLessThanOrEqual(5_000);
        expectRefusal(await emptyOai.getRecord(tidalId), 'idDoesNotExist', M.noIdentifier, 'Empty Shelf, Tidal Patterns');

        // Published again: the record is back under the same identifier,
        // not deleted; the journal lists both (Rule 4).
        await publishShown(pub);
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord, published again');
        const again = await oai.listAll('ListRecords');
        expect(liveTitles(again)).toEqual(['Tidal Patterns', 'Coral Reefs']);
        expect(identifierOfTitle(again, 'Tidal Patterns')).toBe(tidalId);

        // Control: "Coral Reefs" throughout (Rule 3).
        expectLiveRecord(await site.getRecord(coralId), coralId, 'Coral Reefs', 'Control, published again');
    });

    test('S4: Refused requests', async ({ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(4, testInfo);
        await seedJournal(ojsApi, tag, {context: {name: 'Sea Letters'}});
        const tidal = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true});
        const oai = new OaiRepository(String(baseURL), tag);
        const view = new OaiView(page);
        const repo = await repositoryIdentifierOf(oai);
        const tidalId = oaiIdentifier(repo, KIND, tidal.submissionId);
        expectLiveRecord(await oai.getRecord(tidalId), tidalId, 'Tidal Patterns', 'the identifier as listed');
        const noSuchId = tidalId.replace(/\d+$/, '0');

        // Each refusal: "OAI Error(s)", the sentence, the code and the
        // message, in the XML and on the page (Rules 2, 10, 13, 15; the
        // table "Errors").
        const refusals = [
            ['', 'badVerb', M.badVerb],
            ['verb=identify', 'badVerb', M.badVerb],
            ['verb=ListRecords', 'badArgument', M.missing('metadataPrefix')],
            ['verb=ListSets&metadataPrefix=oai_dc', 'badArgument', M.illegal('metadataPrefix')],
            ['verb=ListRecords&metadataPrefix=jats', 'cannotDisseminateFormat', M.noFormat],
            ['verb=GetRecord&metadataPrefix=oai_dc&identifier=foo', 'badArgument', M.badIdentifier],
            [`verb=GetRecord&metadataPrefix=oai_dc&identifier=${encodeURIComponent(noSuchId)}`, 'idDoesNotExist', M.noIdentifier],
            ['verb=ListRecords&metadataPrefix=oai_dc&metadataPrefix=oai_dc', 'badArgument', M.multiple('metadataPrefix')],
            [`verb=ListRecords&metadataPrefix=oai_dc&set=${tag}&set=${tag}`, 'badArgument', M.multiple('set')],
            ['verb=Identify&verb=Identify', 'badVerb', M.badVerb],
            ['verb=ListRecords&resumptionToken=abc', 'badResumptionToken', M.badToken],
            ['verb=ListRecords&resumptionToken=abc&metadataPrefix=oai_dc', 'badArgument', M.illegal('metadataPrefix')],
        ];
        for (const [query, code, message] of refusals) {
            expectRefusal(await oai.read(query), code, message, `?${query}`);
            await view.open(tag, query);
            await expect(view.errorHeading(), `?${query}`).toBeVisible();
            await expect(view.errorIntro(), `?${query}`).toBeVisible();
            expect(await view.value('Error Code'), `?${query}`).toBe(code);
            await expect(view.errorMessage(), `?${query}`).toHaveText(message);
            await expect(view.requestType(), `?${query}: no answer`).toHaveCount(0);
        }

        // Control: Identify still answers (Rule 14).
        await view.open(tag, 'verb=Identify');
        await expect(view.requestType()).toHaveText('Request was of type Identify.');
        expect(await view.value('Repository Name')).toBe('Sea Letters');
        await expect(view.errorHeading()).toHaveCount(0);
    });

    test('S5: Asking by set and by date', async ({asUser, ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(5, testInfo);
        const odd = `${tag}o`;
        await seedJournal(ojsApi, tag, {
            sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'REV', title: 'Reviews'}],
        });
        await seedArticle(ojsApi, tag, 'Tidal Patterns', {section: 'ART', published: true});
        await seedArticle(ojsApi, tag, 'Hill Review', {section: 'REV', published: true});

        // "Odd Notes" (footnote s): "+" and "0" stored as typed; "Bare
        // Notes" seeded "BAR", then its abbreviation rows deleted (no
        // screen saves an empty one); "Lost Tides" unpublished on the
        // workflow screen by the journal's manager.
        await seedJournal(ojsApi, odd, {
            manager: true,
            context: {name: 'Odd Notes'},
            sections: [
                {abbrev: 'ART', title: 'Articles'},
                {abbrev: '+', title: 'Plus Notes'},
                {abbrev: '0', title: 'Zero Notes'},
                {abbrev: 'BAR', title: 'Bare Notes'},
                {abbrev: 'ЖУ', title: 'Beetle Notes'},
            ],
        });
        const plus = await seedArticle(ojsApi, odd, 'Plus Tides', {section: '+', published: true});
        const lost = await seedArticle(ojsApi, odd, 'Lost Tides', {section: '+', published: true});
        const zero = await seedArticle(ojsApi, odd, 'Zero Tides', {section: '0', published: true});
        const bare = await seedArticle(ojsApi, odd, 'Bare Tides', {section: 'BAR', published: true});
        expect(deleteSectionAbbrev(odd, 'BAR'), 'the abbreviation rows of "Bare Notes" deleted').toBeGreaterThan(0);
        await unpublishOnScreen(new PublishScreen(await actorPage(asUser, `${odd}mg`), odd), lost.submissionId);

        const oai = new OaiRepository(String(baseURL), tag);
        const today = utcDate();
        const tomorrow = utcDate(1);
        const yesterday = utcDate(-1);
        const both = ['Tidal Patterns', 'Hill Review'];
        const list = (args) => oai.listAll('ListRecords', args);
        const none = async (args, what) => expectRefusal(await oai.listRecords(args), 'noRecordsMatch', M.noRecords, what);

        // Sections named by their number: ListSets at "Odd Notes" gives
        // "Plus Notes", "Zero Notes" and "Bare Notes" each
        // "{path}:section-{section ID}", three different numbers; "Articles"
        // keeps its abbreviation, the control (Rule 7e).
        const oddOai = new OaiRepository(String(baseURL), odd);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const view = new OaiView(page);
        const repo = await repositoryIdentifierOf(oddOai);
        const [plusId, lostId, zeroId, bareId] = [plus, lost, zero, bare].map((s) => oaiIdentifier(repo, KIND, s.submissionId));
        const bySection = new RegExp(`^${odd}:section-(\\d+)$`);
        const rawSets = await oddOai.listSets();
        expect(rawSets.error).toBeNull();
        expect(rawSets.token ? rawSets.token.value : '', 'ListSets in one part').toBe('');
        await view.open(odd, {verb: 'ListSets'});
        await expect(view.requestType()).toHaveText('Request was of type ListSets.');
        expect(await view.setSpecOf('Articles'), 'Control: "Articles" by its abbreviation').toBe(`${odd}:ART`);
        const plusSet = await view.setSpecOf('Plus Notes');
        const zeroSet = await view.setSpecOf('Zero Notes');
        const bareSet = await view.setSpecOf('Bare Notes');
        for (const [name, spec] of [['Plus Notes', plusSet], ['Zero Notes', zeroSet], ['Bare Notes', bareSet]]) {
            expect(spec, `the set of ${name}`).toMatch(bySection);
            expect(rawSets.sets.filter((s) => s.name === name).map((s) => s.spec), `the set of ${name} in the XML`).toEqual([spec]);
        }
        expect(new Set([plusSet, zeroSet, bareSet]).size, 'three different numbers').toBe(3);

        // "ListRecords" at the top of the page: each header's one "setSpec"
        // row is its section's set; "Lost Tides" a deleted record under the
        // set of "Plus Notes" (Rules 4, 4b, 7d, 7e).
        await view.pressQuickLink('ListRecords');
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        for (const [title, id, set] of [['Plus Tides', plusId, plusSet], ['Zero Tides', zeroId, zeroSet], ['Bare Tides', bareId, bareSet]]) {
            const block = await view.findRecord(id);
            expect(await view.setSpecs(block), `the header of ${title}`).toEqual([set]);
            await expect(block.getByRole('heading', {name: O.dcHeading, exact: true}), `${title} live`).toBeVisible();
            await expect(block.getByText(O.deleted, {exact: true}), `${title} not deleted`).toHaveCount(0);
        }
        const lostBlock = await view.findRecord(lostId);
        await expect(lostBlock.getByText(O.deleted, {exact: true})).toBeVisible();
        await expect(lostBlock.getByRole('heading', {name: O.dcHeading, exact: true})).toHaveCount(0);
        expect(await view.setSpecs(lostBlock), 'the deleted header of Lost Tides').toEqual([plusSet]);

        // An abbreviation in another alphabet is written in Latin letters
        // (Rule 7a).
        await view.pressQuickLink('ListSets');
        await expect(view.requestType()).toHaveText('Request was of type ListSets.');
        expect(await view.setSpecOf('Beetle Notes')).toBe(`${odd}:ZU`);

        // Their sets, at "Odd Notes" and site-wide: each lists its own
        // records and no other (Rules 4b, 7e, 8).
        const expectSetHolds = (answer, live, ids, what) => {
            expect(answer.error, `${what}: no error`).toBeNull();
            expect(liveTitles(answer), `${what}: live records`).toEqual(live);
            expect(sorted(answer.headers.map((h) => h.identifier)), `${what}: every record`).toEqual(sorted(ids));
        };
        const plusList = await oddOai.listAll('ListRecords', {set: plusSet});
        expectSetHolds(plusList, ['Plus Tides'], [plusId, lostId], 'set of Plus Notes');
        expect(recordOf(plusList, lostId)?.header.deleted, 'Lost Tides deleted').toBe(true);
        expectSetHolds(await oddOai.listAll('ListRecords', {set: zeroSet}), ['Zero Tides'], [zeroId], 'set of Zero Notes');
        expectSetHolds(await oddOai.listAll('ListRecords', {set: bareSet}), ['Bare Tides'], [bareId], 'set of Bare Notes');
        const sitePlus = await site.listAll('ListRecords', {set: plusSet});
        expectSetHolds(sitePlus, ['Plus Tides'], [plusId, lostId], 'site-wide, set of Plus Notes');
        expect(recordOf(sitePlus, lostId)?.header.deleted, 'Lost Tides deleted, site-wide').toBe(true);

        // The abbreviation as typed: `{path}:0` matches nothing; the set of
        // "Zero Notes" above is the control (Rule 7e).
        expectRefusal(await oddOai.listRecords({set: `${odd}:0`}), 'noRecordsMatch', M.noRecords, `set=${odd}:0`);

        // A section's deleted records by date: the set of "Plus Notes"
        // with `from` tomorrow and with `until` yesterday lists nothing, the
        // deleted record of "Lost Tides" included; with `from` today it
        // lists "Plus Tides" and that deleted record (Rules 4b, 9, 9d).
        expectRefusal(await oddOai.listRecords({set: plusSet, from: tomorrow}), 'noRecordsMatch', M.noRecords, 'set of Plus Notes, from tomorrow');
        expectRefusal(await oddOai.listRecords({set: plusSet, until: yesterday}), 'noRecordsMatch', M.noRecords, 'set of Plus Notes, until yesterday');
        const plusToday = await oddOai.listAll('ListRecords', {set: plusSet, from: today});
        expectSetHolds(plusToday, ['Plus Tides'], [plusId, lostId], 'set of Plus Notes, from today');
        expect(recordOf(plusToday, lostId)?.header.deleted, 'Lost Tides deleted, from today').toBe(true);

        // The journal's set: both, in order, each datestamp today (Rules 4b, 5, 6, 8).
        const journalSet = await list({set: tag});
        expect(journalSet.error).toBeNull();
        expect(liveTitles(journalSet)).toEqual(both);
        expect(journalSet.headers.map((h) => h.datestamp.slice(0, 10))).toEqual([today, today]);

        // A section's set (Rule 8).
        expect(liveTitles(await list({set: `${tag}:ART`}))).toEqual(['Tidal Patterns']);
        expect(liveTitles(await list({set: `${tag}:REV`}))).toEqual(['Hill Review']);

        // A set the journal does not have (Rules 4b, 8).
        await none({set: 'nosuchset'}, 'set=nosuchset');

        // `from` (Rules 4b, 9).
        expect(liveTitles(await list({set: tag, from: today}))).toEqual(both);
        await none({set: tag, from: tomorrow}, 'from tomorrow');

        // `until` (Rules 4b, 9, 9c).
        expect(liveTitles(await list({set: tag, until: today}))).toEqual(both);
        await none({set: tag, until: yesterday}, 'until yesterday');

        // The time of day: `from` the later datestamp holds the records
        // bearing it, one second later nothing; `until` the earlier
        // datestamp holds the records bearing it, one second earlier
        // nothing (Rules 4b, 9, 9a).
        const shifted = (stamp, seconds) => new Date(Date.parse(stamp) + seconds * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
        const stamps = journalSet.headers.map((h) => h.datestamp);
        for (const stamp of stamps) expect(stamp, 'a datestamp to the second').toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
        const [earliest, latest] = [sorted(stamps)[0], sorted(stamps)[stamps.length - 1]];
        const bearing = (stamp) => journalSet.headers.filter((h) => h.datestamp === stamp).map((h) => h.identifier);
        const fromLatest = await list({set: tag, from: latest});
        expect(fromLatest.error, `from=${latest}`).toBeNull();
        expect(sorted(fromLatest.headers.map((h) => h.identifier)), `from=${latest}`).toEqual(sorted(bearing(latest)));
        await none({set: tag, from: shifted(latest, 1)}, `from=${shifted(latest, 1)}`);
        const untilEarliest = await list({set: tag, until: earliest});
        expect(untilEarliest.error, `until=${earliest}`).toBeNull();
        expect(sorted(untilEarliest.headers.map((h) => h.identifier)), `until=${earliest}`).toEqual(sorted(bearing(earliest)));
        await none({set: tag, until: shifted(earliest, -1)}, `until=${shifted(earliest, -1)}`);

        // Dates written wrong (Rule 9; the table "Errors").
        const [y, m, d] = today.split('-');
        expectRefusal(await oai.listRecords({set: tag, from: `${d}-${m}-${y}`}), 'badArgument', M.illegalFrom, 'from DD-MM-YYYY');
        expectRefusal(await oai.listRecords({set: tag, until: `${y}/${m}/${d}`}), 'badArgument', M.illegalUntil, 'until YYYY/MM/DD');
        expectRefusal(await oai.listRecords({set: tag, from: tomorrow, until: today}), 'badArgument', M.untilBeforeFrom, 'until before from');
        expectRefusal(await oai.listRecords({set: tag, from: today, until: `${today}T23:59:59Z`}), 'badArgument', M.granularity, 'two granularities');

        // Control: a date written right lists both (Rule 9).
        expect(liveTitles(await list({set: tag, from: '2000-01-01'}))).toEqual(both);
    });

    test('S6: A journal closed to visitors, or taken off the site', async ({asUser, ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const sea = makeTag(6, testInfo);
        const hill = `${sea}h`;
        await seedJournal(ojsApi, sea, {manager: true, context: {name: 'Sea Letters', acronym: 'SL', country: 'CA'}});
        await seedArticle(ojsApi, sea, 'Tidal Patterns', {published: true});
        const coral = await seedArticle(ojsApi, sea, 'Coral Reefs', {
            files: [{file: 'article.pdf'}],
            decisions: ['skipExternalReview', 'sendToProduction'],
        });
        await seedJournal(ojsApi, hill, {context: {name: 'Hill Notes'}, restrictSiteAccess: true});
        await seedArticle(ojsApi, hill, 'Mountain Air', {published: true});
        const seaOai = new OaiRepository(String(baseURL), sea);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const view = new OaiView(page);
        const loginOf = (path) => new RegExp(`/index\\.php/${path}/login(\\?|$)`);
        const loginForm = page.locator('input#username');

        // Sign-in required: the Login page opens in place of the answer
        // (Rule 18; Settings bullet 8).
        for (const query of ['verb=Identify', 'verb=ListRecords&metadataPrefix=oai_dc']) {
            await page.goto(`/index.php/${hill}/oai?${query}`);
            await expect(page, query).toHaveURL(loginOf(hill));
            await expect(loginForm, query).toBeVisible();
            await expect(view.heading, query).toHaveCount(0);
        }

        // Control, before the untick: Identify names "Sea Letters" (Rule 18).
        await view.open(sea, 'verb=Identify');
        expect(await view.value('Repository Name')).toBe('Sea Letters');
        await expect(loginForm).toHaveCount(0);

        // Before: the identifier from the journal's list, and its record at
        // the site-wide address.
        const tidalId = identifierOfTitle(await seaOai.listAll('ListRecords'), 'Tidal Patterns');
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord, before');

        // Taken off the site: the Site Administrator unticks "Enable this
        // journal to appear publicly on the site" and saves; the journal's
        // address sends the visitor to Login, and the site-wide record is
        // deleted (Rules 16b, 18; Settings bullet 10).
        const admin = await actorPage(asUser, 'admin');
        const edit = new HostedContextEditWindow(admin, HOSTED);
        await edit.open(sea);
        expect(await edit.publicBoxLabel()).toBe('Enable this journal to appear publicly on the site');
        await expect(edit.publicBox).toBeChecked();
        await edit.publicBox.uncheck();
        expect((await edit.save()).status(), 'the Edit window saves').toBe(200);
        await expect(edit.publicBox).toHaveCount(0);
        await page.goto(`/index.php/${sea}/oai?verb=Identify`);
        await expect(page).toHaveURL(loginOf(sea));
        await expect(loginForm).toBeVisible();
        const off = await site.getRecord(tidalId);
        expect(off.error).toBeNull();
        const offRecord = recordOf(off, tidalId);
        expect(offRecord, 'the record, off the site').toBeTruthy();
        expect(offRecord && offRecord.header.deleted).toBe(true);
        expect(offRecord && offRecord.metadata).toBeNull();

        // Published meanwhile: the Journal Manager publishes "Coral Reefs"
        // into the current issue and, signed in, is answered at the
        // journal's address: one record, the deleted one of "Tidal
        // Patterns"; "Coral Reefs" has none (Rules 16b, 18).
        const manager = await actorPage(asUser, `${sea}mg`);
        const pub = new PublishScreen(manager, sea);
        await openTitlePage(pub, coral.submissionId);
        await pub.pressPublishAndPickIssue(`Vol. 1 No. 1 (${utcDate().slice(0, 4)})`);
        await pub.confirmPublishing('Publish');
        await pub.expectPublicationStatus('Published');
        const managerView = new OaiView(manager);
        await managerView.open(sea, {verb: 'ListRecords', metadataPrefix: 'oai_dc'});
        await expect(managerView.requestType()).toHaveText('Request was of type ListRecords.');
        expect(await managerView.recordIdentifiers()).toEqual([tidalId]);
        await expect(managerView.record(tidalId).getByText(O.deleted, {exact: true})).toBeVisible();
        const whileOff = await new OaiRepository(String(baseURL), sea, {as: manager.request}).listAll('ListRecords');
        expect(whileOff.headers.map((h) => [h.identifier, h.deleted])).toEqual([[tidalId, true]]);

        // Back on the site: ticked and saved, the record is live again under
        // the same identifier, Identify names "Sea Letters", and the
        // visitor's list holds both articles and no deleted record (Rule 16b).
        await edit.open(sea);
        await expect(edit.publicBox).not.toBeChecked();
        await edit.publicBox.check();
        expect((await edit.save()).status(), 'the Edit window saves').toBe(200);
        await expect(edit.publicBox).toHaveCount(0);
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord, back on the site');
        await view.open(sea, 'verb=Identify');
        expect(await view.value('Repository Name')).toBe('Sea Letters');
        await expect(loginForm).toHaveCount(0);
        const back = await seaOai.listAll('ListRecords');
        expect(back.error).toBeNull();
        expect(liveTitles(back)).toEqual(['Tidal Patterns', 'Coral Reefs']);
        expect(back.headers.filter((h) => h.deleted), 'no deleted record').toEqual([]);
        expect(identifierOfTitle(back, 'Tidal Patterns')).toBe(tidalId);
    });

    test('S7: "Enable OAI" withholds a journal\'s records', async ({asUser, ojsApi, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(7, testInfo);
        await seedJournal(ojsApi, tag, {manager: true, context: {name: 'Sea Letters'}});
        await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true});
        const coral = await seedArticle(ojsApi, tag, 'Coral Reefs', {published: true});
        const oai = new OaiRepository(String(baseURL), tag);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const manager = await actorPage(asUser, `${tag}mg`);
        const field = new EnableOaiField(manager, tag, new AccessSettings(manager, tag));

        // The field: after "Publishing Mode", with its help line, "Enable"
        // chosen (Fields, "Enable OAI").
        await field.goto();
        await expect(field.groupLegends()).toHaveText(['Publishing Mode', O.enableOai]);
        expect(await field.groupLines()).toEqual([O.enableOai, O.enableOaiHelp, 'Enable', 'Disable']);
        await expect(field.radio('Enable')).toBeChecked();
        await expect(field.radio('Disable')).not.toBeChecked();

        // A deleted record first: the identifiers, then "Coral Reefs" unpublished.
        const list = await oai.listAll('ListRecords');
        const tidalId = identifierOfTitle(list, 'Tidal Patterns');
        const coralId = identifierOfTitle(list, 'Coral Reefs');
        await unpublishOnScreen(new PublishScreen(manager, tag), coral.submissionId);

        // Control, before "Disable": the journal's GetRecord of "Tidal Patterns" (Rule 17).
        expectLiveRecord(await oai.getRecord(tidalId), tidalId, 'Tidal Patterns', 'journal GetRecord, before');

        // "Disable": the record leaves both addresses; Identify and ListSets
        // answer as before (Rule 17; Settings bullet 1).
        await field.goto();
        expect((await field.choose('Disable')).status()).toBe(200);
        expectRefusal(await oai.getRecord(tidalId), 'idDoesNotExist', M.noIdentifier, 'journal GetRecord, disabled');
        expectRefusal(await site.getRecord(tidalId), 'idDoesNotExist', M.noIdentifier, 'site-wide GetRecord, disabled');
        expectRefusal(await oai.listMetadataFormats(tidalId), 'idDoesNotExist', M.noIdentifier, 'ListMetadataFormats, disabled');
        const identify = await oai.identify();
        expect(identify.identify && identify.identify.repositoryName).toBe('Sea Letters');
        expect((await oai.listSets()).sets).toContainEqual({spec: tag, name: 'Sea Letters'});

        // Deleted records stay: the site-wide GetRecord of "Coral Reefs",
        // the journal's own list, which holds that record alone, and its
        // "Earliest Datestamp", that record's (Rules 17, 17a).
        const coralRecord = recordOf(await site.getRecord(coralId), coralId);
        expect(coralRecord, 'the deleted record of Coral Reefs').toBeTruthy();
        expect(coralRecord && coralRecord.header.deleted).toBe(true);

        const own = await oai.listAll('ListRecords');
        expect(own.error).toBeNull();
        expect(own.headers.map((h) => [h.identifier, h.deleted])).toEqual([[coralId, true]]);
        expect(identify.identify && identify.identify.earliestDatestamp).toBe(own.headers[0].datestamp);

        // "Enable" again: the record is back under the same identifier (Rule 17).
        await field.goto();
        await expect(field.radio('Disable')).toBeChecked();
        expect((await field.choose('Enable')).status()).toBe(200);
        expectLiveRecord(await oai.getRecord(tidalId), tidalId, 'Tidal Patterns', 'journal GetRecord, enabled again');
    });

    test('S8: A journal\'s MARC and RFC1807 records', async ({asUser, ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(8, testInfo);
        const issue = {volume: 1, number: 2, year: 2026};
        await seedJournal(ojsApi, tag, {
            manager: true,
            context: {name: 'Sea Letters'},
            sections: [{abbrev: 'ART', title: 'Articles', identifyType: 'Research Article'}],
            issues: [{...issue, published: true, datePublished: '2026-02-20'}],
        });
        const tidal = await seedArticle(ojsApi, tag, 'Tidal Patterns', {
            subtitle: 'A Study',
            abstract: 'Tides follow the moon.',
            disciplines: ['Marine Science'],
            subjects: ['Oceanography'],
            copyrightHolder: 'Ada Author',
            copyrightYear: 2026,
            published: true,
            issue,
            galleys: PDF,
        });
        const loose = await seedArticle(ojsApi, tag, 'Loose Notes', {
            published: true,
            issue,
            galleys: [{label: 'Elsewhere', urlRemote: 'https://example.org/notes.pdf'}],
        });
        const today = utcDate();

        // The given no key fills: "Prefix", "Pages" and the license address,
        // typed by the manager (footnote s).
        const pub = new PublishScreen(await actorPage(asUser, `${tag}mg`), tag);
        await openTitlePage(pub, tidal.submissionId);
        await saveTitleAbstract(pub, {prefix: 'The'});
        await pub.openIssuePage();
        await pub.saveEntry('pages', '15-20');
        await saveLicenseAddress(pub, tidal.submissionId, CC_BY);

        const oai = new OaiRepository(String(baseURL), tag);
        const view = new OaiView(page);
        const pageOf = (article) => `${baseURL}/index.php/${tag}/article/view/${article.submissionId}`;

        // The formats (Rule 10).
        expect(prefixes(await oai.listMetadataFormats())).toEqual(OAI_FORMATS);

        const list = await oai.listAll('ListRecords');
        const tidalId = identifierOfTitle(list, 'The Tidal Patterns: A Study');
        const looseId = identifierOfTitle(list, 'Loose Notes');
        const metadataOf = async (identifier, format) => {
            const answer = await oai.getRecord(identifier, format);
            expect(answer.error, `${format} of ${identifier}`).toBeNull();
            const record = recordOf(answer, identifier);
            expect(record, `${format} of ${identifier}`).toBeTruthy();
            return {header: /** @type {any} */ (record).header, xml: String(record && record.metadata)};
        };
        /** The page names no format for it and shows the XML as text. */
        const expectShownAsText = async (format) => {
            await view.open(tag, {verb: 'GetRecord', metadataPrefix: format, identifier: tidalId});
            await expect(page.getByRole('heading', {name: O.unknownFormat, exact: true}), format).toBeVisible();
            await expect(view.record(tidalId).locator('.xmlSource'), format).toContainText('The Tidal Patterns');
        };

        // `marcxml`, field by number (Rule 12; the table "The MARC records");
        // 008 by its date and year, the rest of it is A34.
        await expectShownAsText('marcxml');
        const marcxml = await metadataOf(tidalId, 'marcxml');
        const marc = parseMarc(marcxml.xml);
        // The day of publication, today, as six digits, then the year.
        const DATE008 = new RegExp(`^"?${today.slice(2).replace(/-/g, '')} ${today.slice(0, 4)} `);
        const expectShared = (fields, format) => {
            const f = (number) => marcValues(fields, number).flat();
            expect(f('042'), `${format} 042`).toEqual(['dc']);
            expect(f('008'), `${format} 008`).toHaveLength(1);
            expect(f('008')[0], `${format} 008`).toMatch(DATE008);
            expect(f('100'), `${format} 100`).toEqual(['Author, Ada']);
            expect(f('245'), `${format} 245`).toEqual(['The Tidal Patterns']);
            expect(f('260'), `${format} 260`).toEqual(['Sea Letters', '2026-02-20 00:00:00']);
            expect(f('520'), `${format} 520`).toEqual(['Tides follow the moon.']);
            expect(f('540'), `${format} 540`).toEqual(['Copyright (c) 2026 Ada Author']);
            expect(f('546'), `${format} 546`).toEqual(['eng']);
            expect(f('653'), `${format} 653`).toEqual(['Marine Science', 'Oceanography']);
            expect(f('655'), `${format} 655`).toEqual(['Research Article']);
            expect(f('856'), `${format} 856`).toEqual(['application/pdf', pageOf(tidal)]);
        };
        expectShared(marc, 'marcxml');
        expect(marcValues(marc, '786').flat()).toEqual(['Sea Letters; Vol. 1 No. 2 (2026)']);
        expect(marcValues(marc, '773'), 'no 773 in marcxml').toEqual([]);
        expect(marcxml.xml).not.toContain('15-20');
        expect(marcxml.xml).not.toContain('A Study');

        // `oai_marc`: the same, with 773 in the place of 786.
        await expectShownAsText('oai_marc');
        const oaiMarcXml = await metadataOf(tidalId, 'oai_marc');
        const oaiMarc = parseMarc(oaiMarcXml.xml);
        expectShared(oaiMarc, 'oai_marc');
        expect(marcValues(oaiMarc, '773').flat()).toEqual(['Sea Letters;', 'Vol. 1 No. 2 (2026)']);
        expect(marcValues(oaiMarc, '786'), 'no 786 in oai_marc').toEqual([]);
        const others = (fields) => sorted(fields.map((x) => x.tag).filter((t) => !['008', '773', '786'].includes(t)));
        expect(others(oaiMarc), 'the same fields').toEqual(others(marc));

        // `rfc1807`, element by element (Rule 12; the table "The RFC1807
        // record"); the copyright is empty here and read in S12.
        await expectShownAsText('rfc1807');
        const rfcXml = await metadataOf(tidalId, 'rfc1807');
        const rfc = parseRfc(rfcXml.xml);
        expect(rfc['bib-version']).toEqual(['v2']);
        expect(rfc.id).toEqual([pageOf(tidal)]);
        expect(rfc.entry).toEqual([rfcXml.header.datestamp]);
        expect(rfc.organization).toEqual(['Sea Letters', 'Vol. 1 No. 2 (2026); 15-20']);
        expect(rfc.title).toEqual(['The Tidal Patterns']);
        expect(rfc.type).toEqual(['Research Article']);
        expect(rfc.author).toEqual(['Author, Ada']);
        expect(rfc.date).toEqual([today]);
        expect(rfc.other_access).toEqual([`url:${pageOf(tidal)}`]);
        expect(rfc.keyword).toEqual(['Oceanography']);
        expect(rfc.language).toEqual(['en']);
        expect(rfc.abstract).toEqual(['Tides follow the moon.']);

        // Its Dublin Core record (the table "The Dublin Core record";
        // Settings bullets 11, 13).
        const dcAnswer = await oai.getRecord(tidalId);
        expectLiveRecord(dcAnswer, tidalId, 'The Tidal Patterns: A Study', 'oai_dc GetRecord');
        const dcRecord = /** @type {any} */ (recordOf(dcAnswer, tidalId));
        expect(dcRecord.dc.subject).toEqual(['Oceanography']);
        expect(sorted(dcRecord.dc.type)).toEqual(
            sorted(['info:eu-repo/semantics/article', 'Research Article', 'info:eu-repo/semantics/publishedVersion']));
        expect(dcRecord.dc.source).toEqual(['Sea Letters; Vol. 1 No. 2 (2026); 15-20']);
        expect(dcRecord.dc.rights).toEqual(['Copyright (c) 2026 Ada Author', CC_BY]);
        expect(dcRecord.dc.format).toEqual(['application/pdf']);

        // A galley that is a link: no "Format", no third part in "Source";
        // an empty file type in 856 (the two tables).
        const looseAnswer = await oai.getRecord(looseId);
        expectLiveRecord(looseAnswer, looseId, 'Loose Notes', 'oai_dc of Loose Notes');
        const looseRecord = /** @type {any} */ (recordOf(looseAnswer, looseId));
        expect(looseRecord.dc.format).toEqual([]);
        expect(looseRecord.dc.source).toEqual(['Sea Letters; Vol. 1 No. 2 (2026)']);
        const looseMarc = await metadataOf(looseId, 'marcxml');
        expect(marcValues(parseMarc(looseMarc.xml), '856').flat()).toEqual(['', pageOf(loose)]);

        // Control: no discipline or subject reads "Array" (Rules 11, 12),
        // beside the names the records do carry.
        const looseRfc = await metadataOf(looseId, 'rfc1807');
        for (const [name, xml] of [['marcxml', marcxml.xml], ['oai_marc', oaiMarcXml.xml], ['rfc1807', rfcXml.xml], ['oai_dc', dcRecord.metadata]]) {
            expect(xml, name).toContain('Oceanography');
            expect(xml, name).not.toContain('Array');
        }
        for (const [name, xml] of [['marcxml', looseMarc.xml], ['rfc1807', looseRfc.xml], ['oai_dc', looseRecord.metadata]]) {
            expect(xml, `${name} of Loose Notes`).toContain('Loose Notes');
            expect(xml, `${name} of Loose Notes`).not.toContain('Array');
        }
    });

    test('S9: The JATS format and its window', async ({asUser, ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag(9, testInfo);
        const issue = {volume: 1, number: 2, year: 2026};
        await seedJournal(ojsApi, tag, {
            manager: true,
            context: {name: 'Sea Letters'},
            sections: [{abbrev: 'ART', title: 'Articles', identifyType: 'Research Article'}],
            issues: [{...issue, published: true}],
        });
        const tidal = await seedArticle(ojsApi, tag, 'Tidal Patterns', {
            published: true,
            issue,
            galleys: PDF,
            jats: {file: 'article.xml'},
            copyrightHolder: 'Ada Author',
            copyrightYear: 2026,
        });
        expect(tidal.jats.submissionFileId, 'the file on the "JATS XML" page').toBeTruthy();
        const marked = await seedArticle(ojsApi, tag, 'Marked Tides', {published: true, issue, galleys: XML, abstract: 'Marks on the shore.'});
        const side = await seedArticle(ojsApi, tag, 'Side Tides', {published: true, issue, galleys: [{...XML[0], genre: 'Other'}]});
        const manager = await actorPage(asUser, `${tag}mg`);
        await saveLicenseAddress(new PublishScreen(manager, tag), tidal.submissionId, CC_BY);

        const oai = new OaiRepository(String(baseURL), tag);
        const view = new OaiView(page);
        const repo = await repositoryIdentifierOf(oai);
        const [tidalId, markedId, sideId] = [tidal, marked, side].map((a) => oaiIdentifier(repo, KIND, a.submissionId));
        const journalPath = `${baseURL}/index.php/${tag}/article`;
        const FILE_PARAGRAPH = 'The body text of the JATS fixture, one paragraph.';
        const FILE_REFERENCE = 'A cited work';
        const jatsOf = async (identifier) => {
            const answer = await oai.getRecord(identifier, 'jats');
            expect(answer.error, `the jats record of ${identifier}`).toBeNull();
            const record = recordOf(answer, identifier);
            expect(record && record.metadata, `the jats record of ${identifier}`).toMatch(/<article[\s>]/);
            return String(record && record.metadata);
        };
        /** The document of "Marked Tides" with its file's body and back matter (Rules 22, 22a). */
        const expectFileServed = (jats, when) => {
            expect(inside(jats, 'body'), `${when}: the file's body`).toMatch(/<sec\b[\s\S]*<title>Introduction<\/title>/);
            expect(inside(jats, 'body'), `${when}: the file's body`).toContain(`<p>${FILE_PARAGRAPH}</p>`);
            expect(inside(jats, 'back'), `${when}: the file's back matter`).toContain(FILE_REFERENCE);
        };

        // Control: before the tick, no "jats", and a `jats` GetRecord is
        // refused (Rules 10, 21).
        expect(prefixes(await oai.listMetadataFormats())).toEqual(OAI_FORMATS);
        expectRefusal(await oai.getRecord(tidalId, 'jats'), 'cannotDisseminateFormat', M.noFormat, 'jats before the tick');
        expectLiveRecord(await oai.getRecord(tidalId), tidalId, 'Tidal Patterns', 'oai_dc before the tick');

        // The plugin rows: the four formats ticked and not pressable, "JATS
        // Metadata Format" unticked (Actors row 4; the table "The formats").
        const ALWAYS_ON = ['DC Metadata Format', 'MARC Metadata Format', 'MARC21 Metadata Format', 'RFC1807 Metadata Format'];
        const grid = new PluginGrid(manager, tag);
        await grid.goto();
        for (const name of [...ALWAYS_ON, 'JATS Metadata Format']) {
            await expect(grid.row(name), name).toHaveCount(1);
            expect(await grid.categoryOf(name), name).toBe('OAI Metadata Format Plugins');
        }
        for (const name of ALWAYS_ON) {
            await expect(grid.box(name), name).toBeChecked();
            await expect(grid.box(name), name).toBeDisabled();
        }
        await expect(grid.box('JATS Metadata Format')).not.toBeChecked();
        await expect(grid.box('JATS Metadata Format')).toBeEnabled();

        // Enabled: "jats" is offered, and the record of "Tidal Patterns" is
        // a JATS document of the journal's data (Rule 21; the JATS record).
        expect(await grid.setEnabled('JATS Metadata Format', true)).toBeNull();
        expect(prefixes(await oai.listMetadataFormats())).toEqual(sorted(['jats', ...OAI_FORMATS]));
        await view.open(tag, {verb: 'GetRecord', metadataPrefix: 'jats', identifier: tidalId});
        await expect(page.getByRole('heading', {name: O.unknownFormat, exact: true})).toBeVisible();
        await expect(view.record(tidalId).locator('.xmlSource')).toContainText('Tidal Patterns');
        const tidalJats = await jatsOf(tidalId);
        const front = inside(tidalJats, 'article-meta');
        expect(tidalJats).toMatch(/<article\b[^>]*\sxml:lang="en"/);
        expect(tidalJats).toMatch(/<article\b[^>]*\sarticle-type="research article"/);
        expect(inside(front, 'article-title')).toBe('Tidal Patterns');
        expect(inside(front, 'subject')).toBe('Articles');
        expect(inside(front, 'volume')).toBe('1');
        expect(inside(front, 'issue')).toBe('2');
        expect(front).toMatch(/<pub-date date-type="collection">\s*<year>2026<\/year>/);
        expect(front).toContain(`"${journalPath}/view/${tidal.submissionId}"`);
        // The download address ends in the file's number, which no answer names.
        expect(front).toContain(`"${journalPath}/download/${tidal.submissionId}/${tidal.galleys[0].id}/`);
        expect(inside(front, 'copyright-holder')).toBe('Ada Author');
        expect(front).toContain(`"${CC_BY}"`);
        expect(front).toContain('<surname>Author</surname>');
        expect(tidalJats).not.toContain(`${tag}au@mail.test`);
        expect(tidalJats).not.toContain('<email');

        // The "JATS XML" page's file is not used (Rule 22); "Marked Tides"
        // below shows both when a file is.
        expect(tidalJats).not.toContain(FILE_PARAGRAPH);
        expect(tidalJats).not.toContain(FILE_REFERENCE);

        // An XML galley: the file's body, back matter and publisher under the
        // journal's title and abstract (Rules 22, 22a).
        const markedJats = await jatsOf(markedId);
        expectFileServed(markedJats, 'enabled');
        expect(inside(markedJats, 'publisher-name')).toBe('Public Knowledge Project');
        expect(inside(inside(markedJats, 'article-meta'), 'article-title')).toBe('Marked Tides');
        expect(inside(markedJats, 'abstract')).toContain('Marks on the shore.');
        expect(markedJats).not.toContain('A JATS fixture article');
        expect(markedJats).not.toContain('A short abstract of the JATS fixture.');

        // An XML galley with the component "Other": the generated document,
        // its back matter empty (Rules 22, 22b).
        const sideJats = await jatsOf(sideId);
        expect(inside(inside(sideJats, 'article-meta'), 'article-title')).toBe('Side Tides');
        expect(inside(sideJats, 'back')).toBe('');
        expect(inside(sideJats, 'body')).not.toContain('<sec');

        // The window (Fields; Side effects).
        const window = new JatsFormatWindow(manager);
        const openWindow = async () => {
            await grid.goto();
            await grid.openSettings('JATS Metadata Format');
            await window.waitOpen();
        };
        await openWindow();
        await expect(window.title).toHaveText('JATS Metadata Format');
        expect(await window.text()).toContain(O.jatsWindowDescription);
        await expect(window.formHeading('Settings')).toBeVisible();
        await expect(window.labelledBox()).not.toBeChecked();
        await expect(window.okButton).toBeVisible();
        await expect(window.cancelLink).toBeVisible();
        await window.labelledBox().check();
        await window.okAccepted();

        // Uploaded XML ignored: the galley's whole text in one paragraph, no
        // back matter (Rules 22, 22b; Settings bullet 3).
        const ignored = await jatsOf(markedId);
        const body = inside(ignored, 'body');
        expect(body.match(/<p>/g) || []).toHaveLength(1);
        expect(body).not.toContain('<sec');
        for (const text of ['A JATS fixture article', 'Introduction', FILE_PARAGRAPH, FILE_REFERENCE]) {
            expect(body, text).toContain(text);
        }
        expect(inside(ignored, 'back')).toBe('');
        expect(inside(inside(ignored, 'article-meta'), 'article-title')).toBe('Marked Tides');

        // The template switched off: both refused, `jats` still offered
        // (Rule 21b; Settings bullet 4).
        await grid.goto();
        expect(await grid.categoryOf('JATS Template Plugin')).toBe('Generic Plugins');
        expect(await grid.setEnabled('JATS Template Plugin', false)).toContain(O.disableQuestion);
        expectRefusal(await oai.getRecord(tidalId, 'jats'), 'cannotDisseminateFormat', M.jatsUnavailable, 'Tidal Patterns, template off');
        expectRefusal(await oai.getRecord(markedId, 'jats'), 'cannotDisseminateFormat', M.jatsUnavailable, 'Marked Tides, template off');
        expect(prefixes(await oai.listMetadataFormats())).toEqual(sorted(['jats', ...OAI_FORMATS]));
        expectLiveRecord(await oai.getRecord(tidalId), tidalId, 'Tidal Patterns', 'oai_dc, template off');

        // The box unticked again: "Marked Tides" is served with its file,
        // "Tidal Patterns" still refused (Rules 21b, 22).
        await openWindow();
        await expect(window.labelledBox()).toBeChecked();
        await window.labelledBox().uncheck();
        await window.okAccepted();
        expectFileServed(await jatsOf(markedId), 'unticked again');
        expectRefusal(await oai.getRecord(tidalId, 'jats'), 'cannotDisseminateFormat', M.jatsUnavailable, 'Tidal Patterns, unticked again');
    });

    // The app's fault, stated in Rule 22a: the journal's volume is written
    // after the one an uploaded JATS file already has, "1" becoming "11".
    // Enabled when the record carries the issue's volume once.
    test.fixme('S9: an uploaded JATS file that has a volume is handed out with the issue\'s volume once (Rule 22a: "1" becomes "11"; ci-triage "Found by the 3.5 build-out of U19")', async ({asUser, ojsApi, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('9f', testInfo);
        await seedJournal(ojsApi, tag, {
            manager: true,
            plugins: {oaimetadataformatplugin_jats: {enabled: true}},
            issues: [{volume: 1, number: 2, year: 2026, published: true}],
        });
        const marked = await seedArticle(ojsApi, tag, 'Marked Tides', {decisions: ['skipExternalReview', 'sendToProduction'], galleys: XML});
        // The fixture has no volume: the manager puts a file with one in its
        // place ("Change File"), then publishes.
        const fixture = fs.readFileSync(path.join(__dirname, '../fixtures/files/article.xml'), 'utf8');
        const withVolume = fixture.replace('</pub-date>', '</pub-date>\n      <volume>1</volume>');
        expect(withVolume).toContain('<volume>1</volume>');
        const manager = await actorPage(asUser, `${tag}mg`);
        const pub = new PublishScreen(manager, tag);
        const galleys = new GalleyManager(manager, pub);
        await galleys.open(marked.submissionId);
        await galleys.changeFile('XML', {name: 'volume.xml', mimeType: 'text/xml', buffer: Buffer.from(withVolume)});
        await pub.selectPage('Title & Abstract');
        await pub.pressPublishAndPickIssue('Vol. 1 No. 2 (2026)');
        await pub.confirmPublishing('Publish');
        await pub.expectPublicationStatus('Published');

        const oai = new OaiRepository(String(baseURL), tag);
        const markedId = oaiIdentifier(await repositoryIdentifierOf(oai), KIND, marked.submissionId);
        const answer = await oai.getRecord(markedId, 'jats');
        expect(answer.error).toBeNull();
        const jats = String(recordOf(answer, markedId)?.metadata);
        expect(inside(jats, 'body'), 'the file is what is handed out').toContain('The body text of the JATS fixture, one paragraph.');
        const volumes = [...inside(jats, 'article-meta').matchAll(/<volume(?:\s[^>]*)?>([^<]*)<\/volume>/g)].map((m) => m[1]);
        expect(volumes, 'the volume').toEqual(['1']);
    });

    // The app's fault, stated in "The JATS record": the collection year of an
    // article whose issue shows no year has a "%" in front. Enabled when it is
    // the year the issue was published. The issue is of 2026, published in
    // 2025, so the two years are told apart.
    test.fixme('S9: the collection year of an article whose issue shows no year is the year the issue was published (the JATS record: it reads "%2025"; ci-triage "Found by the 3.5 build-out of U19")', async ({asUser, ojsApi, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('9y', testInfo);
        const issue = {volume: 1, number: 2, year: 2026};
        await seedJournal(ojsApi, tag, {
            manager: true,
            plugins: {oaimetadataformatplugin_jats: {enabled: true}},
            issues: [{...issue, published: true, datePublished: '2025-02-20'}],
        });
        const tidal = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true, issue, galleys: PDF});
        const oai = new OaiRepository(String(baseURL), tag);
        const tidalId = oaiIdentifier(await repositoryIdentifierOf(oai), KIND, tidal.submissionId);
        const collectionYear = async () => {
            const answer = await oai.getRecord(tidalId, 'jats');
            expect(answer.error).toBeNull();
            return String(recordOf(answer, tidalId)?.metadata).match(/<pub-date date-type="collection">\s*<year>([^<]*)<\/year>/)?.[1];
        };
        expect(await collectionYear(), 'Control: the issue shows its year').toBe('2026');
        await new IssuesScreen(await actorPage(asUser, `${tag}mg`), tag).hideYear('Vol. 1 No. 2 (2026)');
        expect(await collectionYear(), 'the issue shows no year').toBe('2025');
    });

    test('S10: A journal that sells subscriptions, and one that does not publish online', async ({asUser, ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const paid = makeTag(10, testInfo);
        const print = `${paid}p`;
        const first = {volume: 1, number: 1, year: 2026};
        const second = {volume: 1, number: 2, year: 2026};
        await seedJournal(ojsApi, paid, {
            manager: true,
            context: {name: 'Paid Letters'},
            publishingMode: 'subscription',
            plugins: {oaimetadataformatplugin_jats: {enabled: true}, driverplugin: {enabled: true}},
            issues: [{...first, published: true, accessStatus: 'open'}, {...second, published: true}],
        });
        const open = await seedArticle(ojsApi, paid, 'Open Tides', {published: true, issue: first, galleys: PDF});
        const closed = await seedArticle(ojsApi, paid, 'Closed Tides', {published: true, issue: second, galleys: PDF});
        const opened = await seedArticle(ojsApi, paid, 'Opened Tides', {published: true, issue: second, galleys: PDF, accessStatus: 'open'});
        // "Print Letters": the same Journal Manager and Author (naming an
        // existing account adds its roles), and a Reader of its own.
        await ojsApi.createContext({
            tag: print,
            context: {name: 'Print Letters'},
            publishingMode: 'none',
            plugins: {driverplugin: {enabled: true}},
            users: [
                user(`${paid}mg`, 'Mona', 'Manager', ['manager']),
                user(`${paid}au`, 'Ada', 'Author', ['author']),
                user(`${paid}rd`, 'Rita', 'Reader', ['reader']),
            ],
        });
        const paper = await ojsApi.createSubmission({
            tag: `${print}paper`, context: print, submitter: `${paid}au`, title: 'Paper Tides', published: true, galleys: PDF,
        });
        const oai = new OaiRepository(String(baseURL), paid);
        const printOai = new OaiRepository(String(baseURL), print);
        const view = new OaiView(page);
        const repo = await repositoryIdentifierOf(oai);
        const id = (item) => oaiIdentifier(repo, KIND, item.submissionId);
        const authorEmail = `${paid}au@mail.test`;
        const manager = await actorPage(asUser, `${paid}mg`);
        const author = await actorPage(asUser, `${paid}au`);
        const reader = await actorPage(asUser, `${paid}rd`);
        const as = (actor, path) => new OaiRepository(String(baseURL), path, {as: actor.request});

        // The `driver` set (Rule 23; Settings bullet 5).
        expect((await oai.listSets()).sets).toContainEqual({spec: 'driver', name: 'Open Access DRIVERset'});

        // Its members: "Open Tides" and "Opened Tides", each also in
        // "driver", not "Closed Tides" (Rule 23; Settings bullet 7).
        const driver = await oai.listRecords({set: 'driver'});
        expect(driver.error).toBeNull();
        expect(sorted(driver.headers.map((h) => h.identifier))).toEqual(sorted([id(open), id(opened)]));
        for (const item of [open, opened]) {
            const member = recordOf(driver, id(item));
            expect(member && member.header.setSpecs).toEqual([`${paid}:ART`, 'driver']);
            expect(member && member.header.deleted).toBe(false);
        }

        // Refused in `jats`: the two articles of the subscription issue; the
        // jats ListIdentifiers lists "Closed Tides" like the others (Rule 21a).
        expectRefusal(await oai.getRecord(id(closed), 'jats'), 'cannotDisseminateFormat', M.jatsRefused, 'jats, Closed Tides');
        expectRefusal(await oai.getRecord(id(opened), 'jats'), 'cannotDisseminateFormat', M.jatsRefused, 'jats, Opened Tides');
        const jatsHeaders = (await oai.listAll('ListIdentifiers', {metadataPrefix: 'jats'})).headers.map((h) => h.identifier);
        expect(sorted(jatsHeaders)).toEqual(sorted([id(open), id(closed), id(opened)]));

        // Served in `jats`: "Open Tides", without the Author's email address
        // (Rule 21a; the JATS record).
        const jatsOf = async (from, item) => {
            const answer = await from.getRecord(id(item), 'jats');
            expect(answer.error, 'a jats record').toBeNull();
            const record = recordOf(answer, id(item));
            return String(record && record.metadata);
        };
        await view.open(paid, {verb: 'GetRecord', metadataPrefix: 'jats', identifier: id(open)});
        await expect(page.getByRole('heading', {name: O.unknownFormat, exact: true})).toBeVisible();
        await expect(view.record(id(open)).locator('.xmlSource')).toContainText('Open Tides');
        const served = await jatsOf(oai, open);
        expect(inside(inside(served, 'article-meta'), 'article-title')).toBe('Open Tides');
        expect(served).not.toContain(authorEmail);

        // The Journal Manager, signed in: served, with the Author's email
        // address, and the jats ListRecords holds the three (Actors
        // preamble; Rule 21a).
        const asManager = as(manager, paid);
        for (const [item, title] of [[closed, 'Closed Tides'], [open, 'Open Tides']]) {
            const jats = await jatsOf(asManager, item);
            expect(inside(inside(jats, 'article-meta'), 'article-title')).toBe(title);
            expect(jats, `${title}, the manager's`).toContain(authorEmail);
        }
        const managerList = await asManager.listAll('ListRecords', {metadataPrefix: 'jats'});
        expect(managerList.error).toBeNull();
        expect(sorted(managerList.headers.map((h) => h.identifier))).toEqual(sorted([id(open), id(closed), id(opened)]));

        // The article's Author, signed in: refused as the visitor is (Actors
        // preamble).
        expectRefusal(await as(author, paid).getRecord(id(closed), 'jats'), 'cannotDisseminateFormat', M.jatsRefused, 'jats, Closed Tides, its Author');

        // Not published online: "Paper Tides" has a record without the
        // article page's or the galley's address, and its RFC1807 record no
        // "other_access" (Rule 11a; Settings bullet 7). The same records
        // signed in: the Journal Manager and the Author get them, the Reader
        // does not (Actors preamble).
        const paperPage = `${baseURL}/index.php/${print}/article/view/${paper.submissionId}`;
        const paperGalley = `${paperPage}/${paper.galleys[0].id}`;
        const paperSeenBy = async (from, who) => {
            const answer = await from.getRecord(id(paper));
            expectLiveRecord(answer, id(paper), 'Paper Tides', `Paper Tides, ${who}`);
            const {dc} = /** @type {any} */ (recordOf(answer, id(paper)));
            const rfcAnswer = await from.getRecord(id(paper), 'rfc1807');
            expect(rfcAnswer.error, `rfc1807, ${who}`).toBeNull();
            const rfcRecord = recordOf(rfcAnswer, id(paper));
            const rfc = parseRfc(String(rfcRecord && rfcRecord.metadata));
            expect(rfc.title, `rfc1807, ${who}`).toEqual(['Paper Tides']);
            return {identifier: dc.identifier, relation: dc.relation, otherAccess: rfc.other_access};
        };
        const withheld = {identifier: [], relation: [], otherAccess: []};
        const given = {identifier: [paperPage], relation: [paperGalley], otherAccess: [`url:${paperPage}`]};
        expect(await paperSeenBy(printOai, 'the visitor')).toEqual(withheld);
        expect(await paperSeenBy(as(manager, print), 'the Journal Manager')).toEqual(given);
        expect(await paperSeenBy(as(author, print), 'the Author')).toEqual(given);
        expect(await paperSeenBy(as(reader, print), 'the Reader')).toEqual(withheld);

        // The `driver` set of a journal that does not publish online is
        // listed and holds nothing (Rule 23).
        expect((await printOai.listSets()).sets).toContainEqual({spec: 'driver', name: 'Open Access DRIVERset'});
        expectRefusal(await printOai.listRecords({set: 'driver'}), 'noRecordsMatch', M.noRecords, 'driver of Print Letters');

        // A member unpublished stays in the set as a deleted record, beside
        // "Opened Tides"; "Print Letters" lists none of it (Rule 23b).
        await unpublishOnScreen(new PublishScreen(manager, paid), open.submissionId);
        const after = await oai.listRecords({set: 'driver'});
        expect(after.error).toBeNull();
        expect(sorted(after.headers.map((h) => h.identifier))).toEqual(sorted([id(open), id(opened)]));
        const gone = recordOf(after, id(open));
        expect(gone && gone.header.deleted, 'Open Tides deleted').toBe(true);
        expect(gone && gone.header.setSpecs).toContain('driver');
        expect(liveTitles(after)).toEqual(['Opened Tides']);
        await view.open(paid, {verb: 'ListRecords', metadataPrefix: 'oai_dc', set: 'driver'});
        await expect(view.record(id(open)).getByText(O.deleted, {exact: true})).toBeVisible();
        expect(await view.setSpecs(view.record(id(open)))).toContain('driver');
        expectRefusal(await printOai.listRecords({set: 'driver'}), 'noRecordsMatch', M.noRecords, 'driver of Print Letters, after the unpublish');

        // Control: "Closed Tides" in Dublin Core (Rules 3, 21a).
        expectLiveRecord(await oai.getRecord(id(closed)), id(closed), 'Closed Tides', 'oai_dc, Closed Tides');
    });

    test('S11: One record whatever the versions', async ({asUser, ojsApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const sea = makeTag(11, testInfo);
        const hill = `${sea}h`;
        await seedJournal(ojsApi, sea, {manager: true, context: {name: 'Sea Letters'}, doiPrefix: '10.1234'});
        const tidal = await seedArticle(ojsApi, sea, 'Tidal Patterns', {published: true, galleys: PDF});
        await seedJournal(ojsApi, hill, {context: {name: 'Hill Notes'}});
        await seedArticle(ojsApi, hill, 'Mountain Air', {published: true});
        const oai = new OaiRepository(String(baseURL), sea);
        const hillOai = new OaiRepository(String(baseURL), hill);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const view = new OaiView(page);
        const articlePage = `${baseURL}/index.php/${sea}/article/view/${tidal.submissionId}`;

        /** Every address answers: the three Identify pages and Hill Notes' list (Rules 3, 15, 16). */
        const everyAddressAnswers = async (when) => {
            for (const [path, name] of [[sea, 'Sea Letters'], [hill, 'Hill Notes'], [SITE_PATH, null]]) {
                await view.open(String(path), 'verb=Identify');
                await expect(view.requestType(), `${when}: Identify of ${name || 'the site'}`).toHaveText('Request was of type Identify.');
                if (name) expect(await view.value('Repository Name'), when).toBe(name);
            }
            const hillList = await hillOai.listAll('ListRecords');
            expect(hillList.error, `${when}: Hill Notes ListRecords`).toBeNull();
            expect(liveTitles(hillList), `${when}: Hill Notes ListRecords`).toEqual(['Mountain Air']);
        };
        /** The journal lists one record, live, under the one identifier (Rule 20). */
        const expectOneRecord = async (identifier, title, when) => {
            const list = await oai.listAll('ListRecords');
            expect(list.error, when).toBeNull();
            expect(list.headers.map((h) => [h.identifier, h.deleted]), when).toEqual([[identifier, false]]);
            expect(liveTitles(list), when).toEqual([title]);
        };

        // One version, one record; its "oai_dc" shows the article page's
        // address and a DOI "10.1234/…" (Rule 20; the table "The Dublin Core
        // record"; Settings bullet 6).
        const tidalId = oaiIdentifier(await repositoryIdentifierOf(oai), KIND, tidal.submissionId);
        await expectOneRecord(tidalId, 'Tidal Patterns', 'one version');
        await view.open(sea, {verb: 'ListRecords', metadataPrefix: 'oai_dc'});
        expect(await view.recordIdentifiers()).toEqual([tidalId]);
        await view.record(tidalId).getByRole('link', {name: 'oai_dc', exact: true}).click();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type GetRecord.');
        const shownIds = await view.valueList('Resource Identifier', view.record(tidalId));
        expect(shownIds).toEqual([articlePage, expect.stringMatching(/^10\.1234\/\S+$/)]);

        // Every address answers (Rules 3, 16).
        await everyAddressAnswers('one version');

        // A second version, not yet published, retitled: the list stays as it
        // was (Rules 3, 20).
        const pub = new PublishScreen(await actorPage(asUser, `${sea}mg`), sea);
        await openTitlePage(pub, tidal.submissionId);
        await pub.createNewVersion();
        // The panel may land on "Workflow: Copyediting": back to the version.
        await pub.selectPage('Title & Abstract');
        await pub.expectVersion(2);
        await pub.saveTitle('Tidal Patterns (revised)');
        await expectOneRecord(tidalId, 'Tidal Patterns', 'second version unpublished yet');

        // The second version published: one record under the same identifier,
        // with the new title; "Relation" has the galley's address alone
        // (Rules 20, 20a).
        await publishShown(pub, 'Publish');
        await expectOneRecord(tidalId, 'Tidal Patterns (revised)', 'second version published');
        expect((await oai.listAll('ListIdentifiers')).headers.map((h) => h.identifier)).toEqual([tidalId]);
        const current = /** @type {any} */ (recordOf(await oai.getRecord(tidalId), tidalId)).dc;
        expect(current.relation).toEqual([expect.stringMatching(/^http\S+\/\d+$/)]);
        expect(current.relation[0].startsWith(`${articlePage}/`), 'the galley\'s address').toBe(true);

        // The second version unpublished: the first is back in the record, no
        // deleted one (Rule 20a).
        await pub.unpublish();
        await pub.expectVersion(2);
        await expectOneRecord(tidalId, 'Tidal Patterns', 'second version unpublished');

        // Every address still answers, the site-wide GetRecord too (Rules 15, 16).
        await everyAddressAnswers('second version unpublished');
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord');

        // Control: "Hill Notes" does not hold it (Rule 15).
        expectRefusal(await hillOai.getRecord(tidalId), 'idDoesNotExist', M.noIdentifier, 'Hill Notes, Tidal Patterns');
    });

    // The app's fault, stated in Rules 5b and 20a: unpublishing a new version
    // takes the record back to the earlier version's datestamp, so a harvester
    // that took the new version is not told it was withdrawn. Enabled when the
    // datestamp moves to the moment of the unpublishing.
    test.fixme('S11: a new version unpublished moves the record\'s datestamp on (Rules 5b, 20a: it goes back to the earlier version\'s; ci-triage "Found by the 3.5 build-out of U19")', async ({asUser, ojsApi, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('11f', testInfo);
        await seedJournal(ojsApi, tag, {manager: true});
        const tidal = await seedArticle(ojsApi, tag, 'Tidal Patterns', {published: true, galleys: PDF});
        const oai = new OaiRepository(String(baseURL), tag);
        const tidalId = oaiIdentifier(await repositoryIdentifierOf(oai), KIND, tidal.submissionId);
        const stampOf = async (title) => {
            const answer = await oai.getRecord(tidalId);
            expectLiveRecord(answer, tidalId, title, `the record of ${title}`);
            return Date.parse(/** @type {any} */ (recordOf(answer, tidalId)).header.datestamp);
        };
        const firstStamp = await stampOf('Tidal Patterns');
        const pub = new PublishScreen(await actorPage(asUser, `${tag}mg`), tag);
        await openTitlePage(pub, tidal.submissionId);
        await pub.createNewVersion();
        await pub.selectPage('Title & Abstract');
        await pub.expectVersion(2);
        await pub.saveTitle('Tidal Patterns (revised)');
        await publishShown(pub, 'Publish');
        const secondStamp = await stampOf('Tidal Patterns (revised)');
        expect(secondStamp, 'Control: the new version moved it').toBeGreaterThan(firstStamp);

        // The stamps are kept to the second: unpublish in a later one.
        await expect
            .poll(async () => Date.parse(String((await oai.identify()).responseDate)), {timeout: 10_000})
            .toBeGreaterThan(secondStamp);
        await pub.unpublish();
        expect(await stampOf('Tidal Patterns'), 'the datestamp after the unpublishing').toBeGreaterThan(secondStamp);
    });

    test('S12: A journal in two languages', async ({asUser, ojsApi, browser, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(12, testInfo);
        const locales = ['fr_CA', 'en'];
        await seedJournal(ojsApi, tag, {
            manager: true,
            context: {
                name: {fr_CA: 'Lettres de mer', en: 'Sea Letters'},
                primaryLocale: 'fr_CA',
                supportedLocales: locales,
                supportedFormLocales: locales,
                supportedSubmissionLocales: locales,
            },
        });
        const tidal = await ojsApi.createSubmission({
            tag: `${tag}tidal`,
            context: tag,
            submitter: `${tag}au`,
            locale: 'en',
            title: {en: 'Tidal Patterns'},
            abstract: {en: 'Tides follow the moon.'},
            copyrightHolder: {fr_CA: 'Ada Author', en: 'Ada Author'},
            copyrightYear: 2026,
            published: true,
        });
        // The "License Terms", typed in both languages by the manager (no key).
        await saveLicenseTerms(await actorPage(asUser, `${tag}mg`), `${tag}/en`, {fr_CA: 'Partagez avec mention.', en: 'Share with credit.'});

        const inFrench = new OaiRepository(String(baseURL), `${tag}/fr_CA`);
        const inEnglish = new OaiRepository(String(baseURL), `${tag}/en`);
        /** A visitor's browser with a preferred language, no session and no page opened yet. */
        const visitorPreferring = async (locale) => {
            const context = await browser.newContext({baseURL, locale, storageState: {cookies: [], origins: []}});
            return {context, page: await context.newPage()};
        };
        /** The page answered at `address`, which "Base URL" and "Request URL" read, under `name`. */
        const expectIdentifyAt = async (page, address, name, what) => {
            const view = new OaiView(page);
            await expect(page, what).toHaveURL(`${address}?verb=Identify`);
            expect(await view.value('Base URL'), what).toBe(address);
            expect(await view.value('Request URL'), what).toBe(address);
            expect(await view.value('Repository Name'), what).toBe(name);
        };

        // The journal's primary language, for a browser that prefers German
        // (Rules 19, 19a).
        const german = await visitorPreferring('de-DE');
        await new OaiView(german.page).open(tag, 'verb=Identify');
        await expectIdentifyAt(german.page, inFrench.address(), 'Lettres de mer', 'a browser preferring German');
        await german.context.close();

        // The browser's preferred language, English (Rules 19, 19a).
        const english = await visitorPreferring('en-US');
        const view = new OaiView(english.page);
        await view.open(tag, 'verb=Identify');
        await expectIdentifyAt(english.page, inEnglish.address(), 'Sea Letters', 'a browser preferring English');

        // The language last used: the home page in French, then the plain
        // address again (Rule 19a).
        const openFrenchHome = async () => {
            await english.page.goto(`/index.php/${tag}/fr_CA`);
            await expect(english.page.locator('html')).toHaveAttribute('lang', /^fr/);
        };
        await openFrenchHome();
        await view.open(tag, 'verb=Identify');
        await expectIdentifyAt(english.page, inFrench.address(), 'Lettres de mer', 'after the French home page');

        // The set names (Rule 19).
        for (const [locale, name, other] of [['fr_CA', 'Lettres de mer', 'Sea Letters'], ['en', 'Sea Letters', 'Lettres de mer']]) {
            await view.open(`${tag}/${locale}`, 'verb=ListSets');
            expect(await view.setSpecOf(name), `the journal's set, ${locale}`).toBe(tag);
            await expect(view.setBlock(other), `no set named ${other}, ${locale}`).toHaveCount(0);
        }

        // The copyright line and the license terms (Rule 19; the table "The
        // RFC1807 record").
        const tidalId = identifierOfTitle(await inEnglish.listAll('ListRecords'), 'Tidal Patterns');
        expect(tidalId).toBe(oaiIdentifier(await repositoryIdentifierOf(inEnglish), KIND, tidal.submissionId));
        for (const [from, line, terms] of [
            [inFrench, '© Ada Author 2026', 'Partagez avec mention.'],
            [inEnglish, 'Copyright (c) 2026 Ada Author', 'Share with credit.'],
        ]) {
            const answer = await from.getRecord(tidalId);
            expectLiveRecord(answer, tidalId, 'Tidal Patterns', `oai_dc at ${from.address()}`);
            expect(/** @type {any} */ (recordOf(answer, tidalId)).dc.rights).toEqual([line]);
            const rfcRecord = recordOf(await from.getRecord(tidalId, 'rfc1807'), tidalId);
            expect(parseRfc(String(rfcRecord && rfcRecord.metadata)).copyright).toEqual([terms]);
        }

        // A title in the submission's language alone (the table "The MARC
        // records").
        const marcRecord = recordOf(await inFrench.getRecord(tidalId, 'marcxml'), tidalId);
        expect(marcValues(parseMarc(String(marcRecord && marcRecord.metadata)), '245')).toEqual([['Tidal Patterns']]);

        // Control: the language in the address decides, not the one last used
        // (Rule 19; Fields, "The two addresses").
        await openFrenchHome();
        await view.open(`${tag}/en`, 'verb=Identify');
        await expectIdentifyAt(english.page, inEnglish.address(), 'Sea Letters', 'the English address after the French home page');
        await english.context.close();
    });
});
