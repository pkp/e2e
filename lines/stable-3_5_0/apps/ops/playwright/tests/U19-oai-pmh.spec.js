// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U19-oai-pmh.spec.js
 *
 * OAI-PMH: the OPS suite of stable-3_5_0, one test per canonical scenario a
 * preprint server runs: S1–S6, S11 and S12, common to the three apps, and S7
 * {OJS OPS} ("Enable OAI"); S8–S10 are {OJS}. The server's vocabulary
 * throughout: a posted preprint is the record, identified "oai:{repository
 * identifier}:preprint/{ID}", its page `preprint/view/{id}`; the first
 * section is "Preprints" ("PRE"); Dublin Core is the only format; "Unpost"
 * and "Post" are the workflow's unpublish and publish; the Preprint Server
 * Manager is the "Journal Manager"; "Hosted Servers" and "…this preprint
 * server to appear publicly on the site" the Site Administrator's list and
 * box; "Posting Mode" stands before "Enable OAI".
 * Spec: lines/stable-3_5_0/docs/specs/U19-oai-pmh.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A3, A4, A5, A6, A14, A17, A18, A19,
 * A21, A28, A29, A31, OPS3, OPS4.
 *
 * Seeding: scenario endpoints only, as footnote s says; publicknowledge and
 * the seeded roster are only read. Every scenario runs on its own scratch
 * preprint servers, each path the test's unique tag (plus a letter), one
 * language (S12's has two), with throwaway accounts (the username twice as
 * password): an Author "Ada Author" who submits every preprint, a Preprint
 * Server Manager in S1, S3, S6, S7, S11 and on S5's "Odd Notes"; S6's Site
 * Administrator is `admin`. Sections have `wordCount: 0`: without a stored
 * word limit "Title & Abstract" does not open. Preprints are posted by the
 * submission scenario (`published`, no `datePublished`), so every datestamp
 * and "Date" is today, UTC, each with the default abstract unless the
 * scenario names one; S1's "Still Water" gets its "Prefix" and loses its
 * abstract in one save on its "Title & Abstract" page by the manager, its
 * section seeded `abstractsNotRequired` (the default section refuses an
 * emptied abstract). The first section's `abbrev` is a bare string (a locale
 * map stores "Array", scenarios.md). S5's "Odd Notes" seeds sections "+",
 * "0" and "ЖУ" as typed (each also a submission's `section` key) and "Bare
 * Notes" as "BAR", whose `abbrev` rows are then deleted through the app's
 * query builder from the PHP CLI (deleteSectionAbbrev, the state no screen
 * makes); its "Lost Tides" is unposted on the workflow by the manager before
 * the reads. S6 passes `restrictSiteAccess` and `context.country` (the Hosted
 * Servers "Edit" refuses to save a server with no Country, seed-facts), S11
 * `doiPrefix` and `doiVersioning`. "Enable OAI" (S7), the "Unpost" (S3, S5,
 * S7, S11), the "Post" (S3, S6, S11), the second version (S11) and the
 * Hosted Servers window (S6) are the screens'.
 *
 * Reading: the visitor is the fixture `page` (no user: signed out). The OAI
 * answers are read raw through OaiPages' OaiRepository, a fresh request
 * context per read (no session, no language cookie, redirects followed),
 * and the browser view ("OAI 2.0 Request Results") is opened in the
 * visitor's page where a scenario reads the page itself. S6's signed-in
 * manager reads in the manager's own browser; S12's browsers are contexts
 * with a preferred language each. A server's unfiltered list is walked
 * through every part ("Resume"). The site-wide address lists every context
 * on the install: its reads are GetRecord and `set`-filtered lists of the
 * scenario's own servers. The repository identifier differs per install and
 * is read from Identify. Every absence is read on a settled answer (a whole
 * server response) beside a positive control taken the same way (M4, M6).
 * Everything here runs in the parallel `ops` project: every setting changed
 * is a scratch server's own.
 */
const {execFileSync} = require('child_process');
const {test, expect} = require('../support/fixtures.js');
const {
    SITE_PATH,
    OAI_TEXT: O,
    oaiIdentifier,
    utcDate,
    recordOf,
    liveTitles,
    OaiRepository,
    OaiView,
    EnableOaiField,
    HostedContextEditWindow,
    saveTitleAbstract,
    siteContactEmail,
} = require('../../../../shared/playwright/pages/OaiPages.js');
const {AccessSettings} = require('../../../../shared/playwright/pages/SubscriptionsPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {
    openPublicationPage,
    createNewVersion,
    postPreprint,
    unpostPreprint,
    statusReadout,
} = require('../pages/PublicationPages.js');

const M = O.messages;
const KIND = 'preprint';
const PDF = [{label: 'PDF', file: 'preprint.pdf'}];
const HOSTED = {hostedLabel: 'Hosted Servers'};
const OAI_FORMATS = ['oai_dc'];
/** The server's own section, with the word limit "Title & Abstract" needs to open (footnote s). */
const OWN_SECTION = [{abbrev: 'PRE', title: 'Preprints', wordCount: 0}];
const PREPRINT_TYPES = ['info:eu-repo/semantics/preprint', 'info:eu-repo/semantics/draft'];

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u19s${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * A scratch preprint server with the throwaway Author (`${tag}au`, Ada
 * Author) and, with `manager`, a Preprint Server Manager (`${tag}mg`), plus
 * context keys.
 */
async function seedServer(opsApi, tag, {manager = false, ...keys} = {}) {
    return opsApi.createContext({
        tag,
        users: [
            ...(manager ? [user(`${tag}mg`, 'Mona', 'Manager', ['manager'])] : []),
            user(`${tag}au`, 'Ada', 'Author', ['author']),
        ],
        sections: OWN_SECTION,
        ...keys,
    });
}

/** A preprint submitted by the server's Author; returns the createSubmission answer. */
async function seedPreprint(opsApi, tag, title, extra = {}) {
    return opsApi.createSubmission({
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

/**
 * Expect an answer to hold `identifier` as a deleted record: its header
 * marked deleted, no metadata; returns the header.
 */
function expectDeletedRecord(answer, identifier, what) {
    expect(answer.error, `${what}: no error`).toBeNull();
    const matches = answer.records.filter((r) => r.header && r.header.identifier === identifier);
    expect(matches, `${what}: one record of ${identifier}`).toHaveLength(1);
    expect(matches[0].header.deleted, `${what}: deleted`).toBe(true);
    expect(matches[0].metadata, `${what}: no metadata`).toBeNull();
    return matches[0].header;
}

/** The identifier of the live record titled `title` in a walked list (fails when there is none or several). */
function identifierOfTitle(list, title) {
    const matches = list.records.filter((r) => r.header && !r.header.deleted && r.dc && r.dc.title[0] === title);
    expect(matches.map((r) => r.header.identifier), `one live record titled ${title}`).toHaveLength(1);
    return matches[0].header.identifier;
}

/** The repository identifier the server's Identify names. */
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

/** The workflow page object of a signed-in actor's page, in the server's words. */
function workflowOf(page, tag, appContext) {
    return new WorkflowPage(page, tag, {appContext, labels: {publicationGroup: 'Preprint'}});
}

/**
 * Delete a section's `abbrev` rows (every locale) on a scratch server,
 * found by its abbreviation, through the app's own query builder in the
 * PHP CLI (PRINCIPLES D8; copied from the U63 suite): the state no screen
 * makes (the section window refuses "Save" with the box empty). Returns the
 * section's ID and the rows deleted.
 *
 * @param {number} serverId
 * @param {string} abbrev letters only
 */
function deleteSectionAbbrev(serverId, abbrev) {
    if (!Number.isInteger(serverId) || !/^[A-Z]+$/.test(abbrev)) throw new Error(`deleteSectionAbbrev: unexpected ${serverId} ${abbrev}`);
    const out = execFileSync(
        'php',
        [
            '-r',
            `require 'tools/bootstrap.php'; $db = \\Illuminate\\Support\\Facades\\DB::class; ` +
                `$ids = $db::table('sections')->join('section_settings', 'section_settings.section_id', '=', 'sections.section_id')` +
                `->where('sections.server_id', ${serverId})->where('section_settings.setting_name', 'abbrev')->where('section_settings.setting_value', '${abbrev}')` +
                `->pluck('sections.section_id')->unique()->values()->all(); ` +
                `$n = count($ids) === 1 ? $db::table('section_settings')->where('section_id', $ids[0])->where('setting_name', 'abbrev')->delete() : 0; ` +
                `echo "\\n" . json_encode(['sections' => $ids, 'deleted' => $n]);`,
        ],
        {cwd: process.env.PKP_APP_ROOT, env: process.env, encoding: 'utf8', timeout: 60_000}
    );
    const result = JSON.parse(out.trim().split('\n').pop() || 'null');
    if (!result || result.sections.length !== 1) throw new Error(`deleteSectionAbbrev(${serverId}, ${abbrev}): ${out}`);
    return {sectionId: Number(result.sections[0]), deleted: result.deleted};
}

/** "Unpost" a posted preprint on its workflow (U49 scenario 3's way, the server's words). */
async function unpostOnScreen(page, tag, item) {
    await openPublicationPage(page, tag, item.submissionId, item.publicationId);
    await expect(statusReadout(page)).toContainText('Posted', {timeout: 30_000});
    await unpostPreprint(page);
    await expect(statusReadout(page)).toContainText('Unposted', {timeout: 30_000});
}

test.describe('OAI-PMH', () => {
    test('S1: A harvester reads a journal\'s address', async ({asUser, opsApi, appContext, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(1, testInfo);
        const other = `${tag}b`;
        // "Preprints" seeded abstractsNotRequired: the default section refuses
        // an emptied abstract ("This field is required.", U40), and "Still
        // Water" is saved without one.
        await seedServer(opsApi, tag, {
            manager: true,
            context: {name: 'Sea Letters', contactName: 'Pat Contact', contactEmail: 'pat.contact@example.org'},
            sections: [{...OWN_SECTION[0], abstractsNotRequired: true}],
        });
        const tidal = await seedPreprint(opsApi, tag, 'Tidal Patterns', {
            abstract: 'Tides follow the moon.',
            keywords: ['tides', 'moon'],
            published: true,
            galleys: PDF,
        });
        const still = await seedPreprint(opsApi, tag, 'Still Water', {published: true});
        const draft = await seedPreprint(opsApi, tag, 'Draft Study');
        await seedServer(opsApi, other);
        const elsewhere = await seedPreprint(opsApi, other, 'Elsewhere', {published: true});
        const oai = new OaiRepository(String(baseURL), tag);
        const address = oai.address();
        const view = new OaiView(page);
        const today = utcDate();
        const preprintPage = `${baseURL}/index.php/${tag}/preprint/view/${tidal.submissionId}`;
        const galleyAddress = `${preprintPage}/${tidal.galleys[0].id}`;

        // "Still Water" gets its "Prefix" and loses its abstract on its
        // "Title & Abstract" page, as the Preprint Server Manager (footnote s).
        const workflow = workflowOf(await actorPage(asUser, `${tag}mg`), tag, appContext);
        await workflow.gotoEditorial(still.submissionId);
        await workflow.selectPage('Title & Abstract');
        await saveTitleAbstract(workflow, {prefix: 'The', emptyAbstract: true});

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
        for (const words of ['Open Preprint Systems', 'Public Knowledge Project', 'pkp.contact@gmail.com']) {
            await expect(view.softwareBlock(), 'the software').toContainText(words);
        }
        await expectViewFrame(view, address);
        const tidalId = oaiIdentifier(repo, KIND, tidal.submissionId);
        const stillId = oaiIdentifier(repo, KIND, still.submissionId);

        // ListSets: the server, then its section "Preprints" (Rule 7).
        await view.pressQuickLink('ListSets');
        await expect(view.requestType()).toHaveText('Request was of type ListSets.');
        await expect(view.setBlocks()).toHaveCount(2);
        expect(await view.setSpecs(view.setBlock('Sea Letters'))).toEqual([tag]);
        expect(await view.setSpecs(view.setBlock('Preprints'))).toEqual([`${tag}:PRE`]);
        await expectViewFrame(view, address);

        // ListMetadataFormats: one format, "oai_dc" (Rule 10; the table "The formats").
        await view.pressQuickLink('ListMetadataFormats');
        await expect(view.requestType()).toHaveText('Request was of type ListMetadataFormats.');
        await expect(page.getByText(O.formatsIntro, {exact: true})).toBeVisible();
        await expect(view.formatBlocks()).toHaveCount(1);
        expect(await view.valueList('metadataPrefix')).toEqual(OAI_FORMATS);
        expect(prefixes(await oai.listMetadataFormats())).toEqual(OAI_FORMATS);
        await expectViewFrame(view, address);

        // ListRecords: the record of "Tidal Patterns", its identifier and its
        // section's setSpec (Rules 3, 3b, 7d; the table "A record's header").
        await view.pressQuickLink('ListRecords');
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        await expectViewFrame(view, address);
        const block = await view.findRecord(tidalId);
        expect(await view.identifierIn(block)).toBe(tidalId);
        expect(await view.setSpecs(block)).toEqual([`${tag}:PRE`]);
        const list = await oai.listAll('ListRecords');
        const listed = recordOf(list, tidalId);
        expect(listed && listed.header.setSpecs).toEqual([`${tag}:PRE`]);
        expect(listed && listed.dc && listed.dc.title).toEqual(['Tidal Patterns']);

        // Not listed: "Draft Study" and "Elsewhere", beside "Tidal Patterns"
        // and "The Still Water" (Rule 3).
        const titles = list.records.filter((r) => r.dc).flatMap((r) => r.dc.title);
        expect(titles).toEqual(['Tidal Patterns', 'The Still Water']);
        for (const absent of ['Draft Study', 'Elsewhere']) {
            expect(titles, `${absent} listed`).not.toContain(absent);
        }
        const identifiers = list.headers.map((h) => h.identifier);
        expect(identifiers).toEqual([tidalId, stillId]);
        for (const [name, item] of [['Draft Study', draft], ['Elsewhere', elsewhere]]) {
            expect(identifiers, `${name}'s identifier listed`).not.toContain(oaiIdentifier(repo, KIND, item.submissionId));
        }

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
        expect(sorted(await view.valueList('Resource Type', shown))).toEqual(sorted(PREPRINT_TYPES));
        expect(await view.valueList('Format', shown)).toEqual(['application/pdf']);
        expect(await view.valueList('Resource Identifier', shown)).toEqual([preprintPage]);
        expect(await view.valueList('Language', shown)).toEqual(['en']);
        expect(galleyAddress.length, 'an address the page shortens').toBeGreaterThan(50);
        expect(await view.valueList('Relation', shown)).toEqual(['URL URL not shown as it is very long.']);
        await expect(view.values('Relation', shown).getByRole('link', {name: 'URL', exact: true})).toHaveAttribute('href', galleyAddress);
        await expectViewFrame(view, address);
        const record = await oai.getRecord(tidalId);
        expectLiveRecord(record, tidalId, 'Tidal Patterns', 'GetRecord');
        const dc = /** @type {any} */ (recordOf(record, tidalId)).dc;
        expect(dc.relation).toEqual([galleyAddress]);
        expect(dc.identifier).toEqual([preprintPage]);

        // A "Prefix", and no abstract: back on ListRecords, "Still Water" is
        // listed; its "oai_dc" shows its Dublin Core record, "Title" "The
        // Still Water" and no "Description" (the table "The Dublin Core
        // record").
        await view.pressQuickLink('ListRecords');
        const stillBlock = await view.findRecord(stillId);
        expect(await view.identifierIn(stillBlock)).toBe(stillId);
        await stillBlock.getByRole('link', {name: 'oai_dc', exact: true}).click();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type GetRecord.');
        await expect(view.recordHeading(stillId)).toHaveCount(1);
        await expect(page.getByRole('heading', {name: O.dcHeading, exact: true})).toBeVisible();
        const stillShown = view.record(stillId);
        await expect(view.values('Title', stillShown)).toHaveCount(1);
        expect(await view.valueList('Title', stillShown)).toEqual(['The Still Water']);
        await expect(view.values('Author or Creator', stillShown)).toHaveCount(1);
        await expect(view.values('Description', stillShown)).toHaveCount(0);
        await expectViewFrame(view, address);
        const stillRecord = await oai.getRecord(stillId);
        expectLiveRecord(stillRecord, stillId, 'The Still Water', 'GetRecord of Still Water');
        const stillDc = /** @type {any} */ (recordOf(stillRecord, stillId)).dc;
        expect(stillDc.creator).toEqual(['Author, Ada']);
        expect(stillDc.description).toEqual([]);
        const stillListed = recordOf(list, stillId);
        expect(stillListed && stillListed.dc && stillListed.dc.description).toEqual([]);
        expect(listed && listed.dc && listed.dc.description).toEqual(['Tides follow the moon.']);

        // The browser view: back on ListSets, "Records" of "Preprints" lists
        // "Tidal Patterns" (Fields, "The browser view").
        await view.pressQuickLink('ListSets');
        await view.setBlock('Preprints').getByRole('link', {name: 'Records', exact: true}).click();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        await expect(view.recordHeading(tidalId)).toHaveCount(1);
        expect(await view.recordIdentifiers()).toEqual([tidalId, stillId]);
        await expectViewFrame(view, address);

        // Control: the second server's ListRecords lists "Elsewhere" (Rule 3).
        const second = await new OaiRepository(String(baseURL), other).listAll('ListRecords');
        expect(liveTitles(second)).toEqual(['Elsewhere']);
    });

    test('S2: The site-wide address answers for every journal', async ({asUser, opsApi, page, baseURL}, testInfo) => {
        test.slow();
        const sea = makeTag(2, testInfo);
        const hill = `${sea}h`;
        await seedServer(opsApi, sea, {context: {name: 'Sea Letters'}});
        await seedPreprint(opsApi, sea, 'Tidal Patterns', {published: true});
        await seedServer(opsApi, hill, {context: {name: 'Hill Notes'}});
        await seedPreprint(opsApi, hill, 'Mountain Air', {published: true});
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

        // A server with one language: its address with a language in it lands
        // on the plain one, which "Base URL" reads (Fields, "The two addresses").
        const seaAddress = seaOai.address();
        await view.open(`${sea}/en`, 'verb=Identify');
        await expect(page).toHaveURL(`${seaAddress}?verb=Identify`);
        expect(await view.value('Base URL')).toBe(seaAddress);
        expect(await view.value('Repository Name')).toBe('Sea Letters');

        // Each server's record: its identifier from its own ListRecords,
        // then its Dublin Core record at the site-wide address (Rules 15, 16).
        const tidalId = identifierOfTitle(await seaOai.listAll('ListRecords'), 'Tidal Patterns');
        const mountainId = identifierOfTitle(await hillOai.listAll('ListRecords'), 'Mountain Air');
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord of Tidal Patterns');
        expectLiveRecord(await site.getRecord(mountainId), mountainId, 'Mountain Air', 'site-wide GetRecord of Mountain Air');

        // One server's set: each server's path lists its own preprint and
        // not the other's (Rules 8, 16).
        const seaSet = await site.listRecords({set: sea});
        expect(seaSet.error).toBeNull();
        expect(liveTitles(seaSet)).toEqual(['Tidal Patterns']);
        expect(liveTitles(seaSet)).not.toContain('Mountain Air');
        const hillSet = await site.listRecords({set: hill});
        expect(hillSet.error).toBeNull();
        expect(liveTitles(hillSet)).toEqual(['Mountain Air']);
        expect(liveTitles(hillSet)).not.toContain('Tidal Patterns');

        // Not across servers: "Sea Letters" does not hold "Mountain Air" (Rule 15).
        expectRefusal(await seaOai.getRecord(mountainId), 'idDoesNotExist', M.noIdentifier, 'Sea Letters, Mountain Air');

        // Control: "Hill Notes" does (Rule 15).
        expectLiveRecord(await hillOai.getRecord(mountainId), mountainId, 'Mountain Air', 'Hill Notes, Mountain Air');
    });

    test('S3: Records follow publishing', async ({asUser, opsApi, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(3, testInfo);
        await seedServer(opsApi, tag, {manager: true});
        const tidal = await seedPreprint(opsApi, tag, 'Tidal Patterns', {published: true});
        await seedPreprint(opsApi, tag, 'Coral Reefs', {published: true});
        const oai = new OaiRepository(String(baseURL), tag);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const manager = await actorPage(asUser, `${tag}mg`);
        const today = utcDate();

        // Before: "Tidal Patterns", then "Coral Reefs" (Rules 4b, 6).
        const before = await oai.listAll('ListRecords');
        expect(liveTitles(before)).toEqual(['Tidal Patterns', 'Coral Reefs']);
        const tidalId = identifierOfTitle(before, 'Tidal Patterns');
        const coralId = identifierOfTitle(before, 'Coral Reefs');
        const tidalSets = /** @type {any} */ (recordOf(before, tidalId)).header.setSpecs;
        expectLiveRecord(await site.getRecord(coralId), coralId, 'Coral Reefs', 'Control, before');

        // Unpublished ("Unpost"): the site-wide GetRecord shows the same
        // identifier, today's datestamp, the same set, deleted, no metadata
        // (Rule 4).
        await unpostOnScreen(manager, tag, tidal);
        const gone = expectDeletedRecord(await site.getRecord(tidalId), tidalId, 'site-wide GetRecord, unposted');
        expect(gone.datestamp).toMatch(new RegExp(`^${today}T`));
        expect(gone.setSpecs).toEqual(tidalSets);
        expectLiveRecord(await site.getRecord(coralId), coralId, 'Coral Reefs', 'Control, unposted');

        // The server's own address: "Coral Reefs" listed, "Tidal Patterns"
        // not live, its deleted record listed under the same identifier
        // (Rule 4b: a preprint server keeps its own deleted records).
        const after = await oai.listAll('ListRecords');
        expect(liveTitles(after)).toEqual(['Coral Reefs']);
        const listedGone = expectDeletedRecord(after, tidalId, 'the server\'s ListRecords, unposted');
        expect(listedGone.setSpecs).toEqual(tidalSets);
        expect(after.records.filter((r) => r.header && r.header.identifier === tidalId && !r.header.deleted)).toEqual([]);
        // ListIdentifiers lists both identifiers, "Tidal Patterns" deleted
        // (a set: the order of a live and a deleted record is not claimed).
        const identifiers = await oai.listAll('ListIdentifiers');
        expect(identifiers.error).toBeNull();
        expect(sorted(identifiers.headers.map((h) => h.identifier))).toEqual(sorted([tidalId, coralId]));
        expect(identifiers.headers.find((h) => h.identifier === tidalId)?.deleted, 'Tidal Patterns\'s header').toBe(true);
        expect(identifiers.headers.find((h) => h.identifier === coralId)?.deleted, 'Coral Reefs\'s header').toBe(false);
        // The server's own GetRecord: the deleted header, no Dublin Core
        // (Rules 4b, 15); "Coral Reefs" beside it is live.
        const ownGone = expectDeletedRecord(await oai.getRecord(tidalId), tidalId, 'the server\'s GetRecord, unposted');
        expect(ownGone.setSpecs).toEqual(tidalSets);
        expect(recordOf(await oai.getRecord(tidalId), tidalId)?.dc ?? null).toBeNull();
        expectLiveRecord(await oai.getRecord(coralId), coralId, 'Coral Reefs', 'the server\'s GetRecord of Coral Reefs, unposted');

        // Its "Earliest Datestamp": the older of the two datestamps the
        // ListRecords answer showed (Fields, "Identify").
        const stamps = after.headers.map((h) => String(h.datestamp));
        expect(stamps).toHaveLength(2);
        const oldest = sorted(stamps)[0];
        const identify = await oai.identify();
        expect(identify.error).toBeNull();
        expect(identify.identify && identify.identify.earliestDatestamp).toBe(oldest);

        // The server's set, site-wide: "Coral Reefs" live and the deleted
        // record of "Tidal Patterns" (Rule 4b).
        const siteSet = await site.listAll('ListRecords', {set: tag});
        expect(siteSet.error).toBeNull();
        expect(liveTitles(siteSet)).toEqual(['Coral Reefs']);
        const siteGone = expectDeletedRecord(siteSet, tidalId, 'the site-wide set, unposted');
        expect(siteGone.setSpecs).toEqual(tidalSets);
        expect(sorted(siteSet.headers.map((h) => h.identifier))).toEqual(sorted([tidalId, coralId]));

        // Published again ("Post"): the record is back under the same
        // identifier, not deleted; the server lists both (Rule 4).
        await postPreprint(manager);
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord, posted again');
        const again = await oai.listAll('ListRecords');
        expect(liveTitles(again)).toEqual(['Tidal Patterns', 'Coral Reefs']);
        expect(identifierOfTitle(again, 'Tidal Patterns')).toBe(tidalId);
        expect(again.records.filter((r) => r.header && r.header.deleted)).toEqual([]);

        // Control: "Coral Reefs" throughout (Rule 3).
        expectLiveRecord(await site.getRecord(coralId), coralId, 'Coral Reefs', 'Control, posted again');
    });

    test('S4: Refused requests', async ({opsApi, page, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(4, testInfo);
        const empty = `${tag}e`;
        await seedServer(opsApi, tag, {context: {name: 'Sea Letters'}});
        const tidal = await seedPreprint(opsApi, tag, 'Tidal Patterns', {published: true});
        await seedServer(opsApi, empty, {context: {name: 'Empty Shelf'}});
        const oai = new OaiRepository(String(baseURL), tag);
        const emptyOai = new OaiRepository(String(baseURL), empty);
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
            ['verb=ListRecords&metadataPrefix=marcxml', 'cannotDisseminateFormat', M.noFormat],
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

        // Nothing to list: "Empty Shelf" answers "noRecordsMatch", and its
        // "Earliest Datestamp" is the moment of the request (Rule 3; Fields,
        // "Identify"); its Identify answers, so only the list was empty.
        expectRefusal(await emptyOai.listRecords(), 'noRecordsMatch', M.noRecords, 'Empty Shelf ListRecords');
        const asked = Date.now();
        const emptyIdentify = await emptyOai.identify();
        const answered = Date.now();
        expect(emptyIdentify.error).toBeNull();
        expect(emptyIdentify.identify && emptyIdentify.identify.repositoryName).toBe('Empty Shelf');
        const earliest = Date.parse(String(emptyIdentify.identify && emptyIdentify.identify.earliestDatestamp));
        expect(earliest, 'Earliest Datestamp, not before the request').toBeGreaterThanOrEqual(Math.floor(asked / 1000) * 1000 - 1000);
        expect(earliest, 'Earliest Datestamp, not after the answer').toBeLessThanOrEqual(answered + 1000);
        expect(Math.abs(earliest - Date.parse(String(emptyIdentify.responseDate))), 'Earliest Datestamp, the response\'s moment')
            .toBeLessThanOrEqual(1000);

        // Control: Identify still answers (Rule 14).
        await view.open(tag, 'verb=Identify');
        await expect(view.requestType()).toHaveText('Request was of type Identify.');
        expect(await view.value('Repository Name')).toBe('Sea Letters');
        await expect(view.errorHeading()).toHaveCount(0);
    });

    test('S5: Asking by set and by date', async ({asUser, opsApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(5, testInfo);
        await seedServer(opsApi, tag, {
            sections: [{abbrev: 'ART', title: 'Articles', wordCount: 0}, {abbrev: 'REV', title: 'Reviews', wordCount: 0}],
        });
        await seedPreprint(opsApi, tag, 'Tidal Patterns', {section: 'ART', published: true});
        await seedPreprint(opsApi, tag, 'Hill Review', {section: 'REV', published: true});
        const oai = new OaiRepository(String(baseURL), tag);
        const today = utcDate();
        const tomorrow = utcDate(1);
        const yesterday = utcDate(-1);
        const both = ['Tidal Patterns', 'Hill Review'];
        const list = (args) => oai.listAll('ListRecords', args);
        const none = async (args, what) => expectRefusal(await oai.listRecords(args), 'noRecordsMatch', M.noRecords, what);

        // The server's set: both, in order, each datestamp today (Rules 4b, 5, 6, 8).
        const serverSet = await list({set: tag});
        expect(serverSet.error).toBeNull();
        expect(liveTitles(serverSet)).toEqual(both);
        expect(serverSet.headers.map((h) => h.datestamp.slice(0, 10))).toEqual([today, today]);

        // A section's set (Rule 8).
        expect(liveTitles(await list({set: `${tag}:ART`}))).toEqual(['Tidal Patterns']);
        expect(liveTitles(await list({set: `${tag}:REV`}))).toEqual(['Hill Review']);

        // A set the server does not have (Rules 4b, 8).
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
        const stamps = serverSet.headers.map((h) => h.datestamp);
        for (const stamp of stamps) expect(stamp, 'a datestamp to the second').toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
        const [earliest, latest] = [sorted(stamps)[0], sorted(stamps)[stamps.length - 1]];
        const bearing = (stamp) => serverSet.headers.filter((h) => h.datestamp === stamp).map((h) => h.identifier);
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

        // "Odd Notes" (footnote s): "+" and "0" stored as typed; "Bare
        // Notes" seeded "BAR", then its abbreviation rows deleted (the state
        // no screen makes); "Lost Tides" unposted by the manager on the
        // workflow screen, all before the visitor's reads.
        const odd = `${tag}o`;
        const oddServer = await seedServer(opsApi, odd, {
            manager: true,
            context: {name: 'Odd Notes'},
            sections: [
                {abbrev: 'ART', title: 'Articles'},
                {abbrev: '+', title: 'Plus Notes'},
                {abbrev: '0', title: 'Zero Notes'},
                {abbrev: 'BAR', title: 'Bare Notes'},
                {abbrev: 'ЖУ', title: 'Beetle Notes', path: 'beetle'},
            ].map((section) => ({...section, wordCount: 0})),
        });
        const plusTides = await seedPreprint(opsApi, odd, 'Plus Tides', {section: '+', published: true});
        const lostTides = await seedPreprint(opsApi, odd, 'Lost Tides', {section: '+', published: true});
        const zeroTides = await seedPreprint(opsApi, odd, 'Zero Tides', {section: '0', published: true});
        const bareTides = await seedPreprint(opsApi, odd, 'Bare Tides', {section: 'BAR', published: true});
        const bare = deleteSectionAbbrev(Number(oddServer.contextId), 'BAR');
        expect(bare.deleted, 'the abbreviation rows of "Bare Notes" deleted').toBeGreaterThan(0);
        await unpostOnScreen(await actorPage(asUser, `${odd}mg`), odd, lostTides);
        const oddOai = new OaiRepository(String(baseURL), odd);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const view = new OaiView(page);
        const repo = await repositoryIdentifierOf(oddOai);
        const idOf = (item) => oaiIdentifier(repo, KIND, item.submissionId);
        const [plusId, lostId, zeroId, bareId] = [plusTides, lostTides, zeroTides, bareTides].map(idOf);

        // Sections named by their number: on the ListSets page, "Plus
        // Notes", "Zero Notes" and "Bare Notes" each have one setSpec
        // "{path}:section-{section ID}", each a different number; "Bare
        // Notes"'s is the number the application gave it (Rule 7e).
        // Control: "Articles" keeps "{path}:ART" (Rule 7).
        await view.open(odd, 'verb=ListSets');
        await expect(view.requestType()).toHaveText('Request was of type ListSets.');
        const numbered = new RegExp(`^${odd}:section-(\\d+)$`);
        /** @type {Record<string, string>} */
        const setOf = {};
        for (const name of ['Plus Notes', 'Zero Notes', 'Bare Notes']) {
            await expect(view.setBlock(name), name).toHaveCount(1);
            const specs = await view.setSpecs(view.setBlock(name));
            expect(specs, `${name}: one setSpec`).toHaveLength(1);
            expect(specs[0], `${name}'s setSpec`).toMatch(numbered);
            setOf[name] = specs[0];
        }
        expect(new Set(Object.values(setOf)).size, 'three different numbers').toBe(3);
        expect(setOf['Bare Notes']).toBe(`${odd}:section-${bare.sectionId}`);
        expect(await view.setSpecs(view.setBlock('Articles'))).toEqual([`${odd}:ART`]);
        const listedSets = (await oddOai.listSets()).sets;
        for (const [name, spec] of Object.entries(setOf)) {
            expect(listedSets, `${name} in the ListSets XML`).toContainEqual({spec, name});
        }
        const plusSet = setOf['Plus Notes'];
        const zeroSet = setOf['Zero Notes'];
        const bareSet = setOf['Bare Notes'];

        // "ListRecords" at the top: each header's setSpec is its section's
        // set; "Lost Tides" is a deleted record, "This record has been
        // deleted." under its header, in the set of "Plus Notes" (Rules 4,
        // 4b, 7d, 7e).
        await view.pressQuickLink('ListRecords');
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        for (const [id, set, title] of [[plusId, plusSet, 'Plus Tides'], [zeroId, zeroSet, 'Zero Tides'], [bareId, bareSet, 'Bare Tides']]) {
            const block = await view.findRecord(id);
            expect(await view.identifierIn(block), title).toBe(id);
            expect(await view.setSpecs(block), `${title}'s setSpec`).toEqual([set]);
            await expect(block.getByRole('heading', {name: O.dcHeading, exact: true}), `${title} is live`).toBeVisible();
            await expect(block.getByText(O.deleted, {exact: true}), `${title} is live`).toHaveCount(0);
        }
        const lostBlock = await view.findRecord(lostId);
        expect(await view.identifierIn(lostBlock)).toBe(lostId);
        await expect(lostBlock.getByText(O.deleted, {exact: true})).toBeVisible();
        await expect(lostBlock.getByRole('heading', {name: O.dcHeading, exact: true})).toHaveCount(0);
        expect(await view.setSpecs(lostBlock), 'Lost Tides\'s setSpec').toEqual([plusSet]);

        // An abbreviation in another alphabet: "ListSets" again, "Beetle
        // Notes" is the set "{path}:ZU" (Rule 7a).
        await view.pressQuickLink('ListSets');
        await expect(view.requestType()).toHaveText('Request was of type ListSets.');
        expect(await view.setSpecOf('Beetle Notes')).toBe(`${odd}:ZU`);

        // Their sets at Odd Notes' address: "Plus Notes" lists "Plus Tides"
        // and the deleted record of "Lost Tides", and no other; "Zero
        // Notes" "Zero Tides" alone, "Bare Notes" "Bare Tides" alone (Rules
        // 4b, 7e, 8). Control: the whole list holds every one of them.
        const everything = await oddOai.listAll('ListRecords');
        expect(everything.error).toBeNull();
        expect(sorted(liveTitles(everything))).toEqual(sorted(['Plus Tides', 'Zero Tides', 'Bare Tides']));
        expectDeletedRecord(everything, lostId, 'Odd Notes\' ListRecords');
        const plusList = await oddOai.listAll('ListRecords', {set: plusSet});
        expect(plusList.error).toBeNull();
        expect(liveTitles(plusList)).toEqual(['Plus Tides']);
        expect(sorted(plusList.headers.map((h) => h.identifier))).toEqual(sorted([plusId, lostId]));
        expect(expectDeletedRecord(plusList, lostId, 'the set of Plus Notes').setSpecs).toEqual([plusSet]);
        for (const [set, title, id] of [[zeroSet, 'Zero Tides', zeroId], [bareSet, 'Bare Tides', bareId]]) {
            const one = await oddOai.listAll('ListRecords', {set});
            expect(one.error, set).toBeNull();
            expect(liveTitles(one), set).toEqual([title]);
            expect(one.headers.map((h) => h.identifier), set).toEqual([id]);
        }
        // The same set at the site-wide address (Rules 4b, 7e, 8, 16).
        const sitePlus = await site.listAll('ListRecords', {set: plusSet});
        expect(sitePlus.error).toBeNull();
        expect(liveTitles(sitePlus)).toEqual(['Plus Tides']);
        expect(sorted(sitePlus.headers.map((h) => h.identifier))).toEqual(sorted([plusId, lostId]));
        expectDeletedRecord(sitePlus, lostId, 'the site-wide set of Plus Notes');

        // The abbreviation as typed: `set={path}:0` answers "noRecordsMatch"
        // (Rule 7e); the control is the set of "Zero Notes" above, read the
        // same way.
        expectRefusal(await oddOai.listRecords({set: `${odd}:0`}), 'noRecordsMatch', M.noRecords, `set=${odd}:0`);

        // A section's deleted records by date: the set of "Plus Notes"
        // with `from` tomorrow and with `until` yesterday lists nothing, the
        // deleted record of "Lost Tides" included; with `from` today it
        // lists "Plus Tides" and that deleted record (Rules 4b, 9, 9d).
        expectRefusal(await oddOai.listRecords({set: plusSet, from: tomorrow}), 'noRecordsMatch', M.noRecords, 'set of Plus Notes, from tomorrow');
        expectRefusal(await oddOai.listRecords({set: plusSet, until: yesterday}), 'noRecordsMatch', M.noRecords, 'set of Plus Notes, until yesterday');
        const plusToday = await oddOai.listAll('ListRecords', {set: plusSet, from: today});
        expect(plusToday.error).toBeNull();
        expect(liveTitles(plusToday)).toEqual(['Plus Tides']);
        expect(sorted(plusToday.headers.map((h) => h.identifier))).toEqual(sorted([plusId, lostId]));
        expectDeletedRecord(plusToday, lostId, 'the set of Plus Notes, from today');
    });

    test('S6: A journal closed to visitors, or taken off the site', async ({asUser, opsApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const sea = makeTag(6, testInfo);
        const hill = `${sea}h`;
        await seedServer(opsApi, sea, {manager: true, context: {name: 'Sea Letters', acronym: 'SL', country: 'CA'}});
        await seedPreprint(opsApi, sea, 'Tidal Patterns', {published: true});
        const coral = await seedPreprint(opsApi, sea, 'Coral Reefs', {submitted: true, galleys: PDF});
        await seedServer(opsApi, hill, {context: {name: 'Hill Notes'}, restrictSiteAccess: true});
        await seedPreprint(opsApi, hill, 'Mountain Air', {published: true});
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

        // Before: the identifier from the server's list, and its record at
        // the site-wide address.
        const before = await seaOai.listAll('ListRecords');
        const tidalId = identifierOfTitle(before, 'Tidal Patterns');
        const coralId = oaiIdentifier(await repositoryIdentifierOf(seaOai), KIND, coral.submissionId);
        expect(before.headers.map((h) => h.identifier), 'Coral Reefs is not posted yet').toEqual([tidalId]);
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord, before');

        // Taken off the site: the Site Administrator unticks "Enable this
        // preprint server to appear publicly on the site" and saves; the
        // server's address sends the visitor to Login, and the site-wide
        // record is deleted (Rules 16b, 18; Settings bullet 10).
        const admin = await actorPage(asUser, 'admin');
        const edit = new HostedContextEditWindow(admin, HOSTED);
        await edit.open(sea);
        expect(await edit.publicBoxLabel()).toBe('Enable this preprint server to appear publicly on the site');
        await expect(edit.publicBox).toBeChecked();
        await expect(edit.countrySelect).toHaveValue('CA');
        await edit.publicBox.uncheck();
        expect((await edit.save()).status(), 'the Edit window saves').toBe(200);
        await expect(edit.publicBox).toHaveCount(0);
        await page.goto(`/index.php/${sea}/oai?verb=Identify`);
        await expect(page).toHaveURL(loginOf(sea));
        await expect(loginForm).toBeVisible();
        expectDeletedRecord(await site.getRecord(tidalId), tidalId, 'site-wide GetRecord, off the site');

        // Published meanwhile: the manager posts "Coral Reefs", then opens
        // the server's ListRecords signed in, in the same browser: answered,
        // with one record, the deleted one of "Tidal Patterns" (Rules 16b, 18).
        const manager = await actorPage(asUser, `${sea}mg`);
        await openPublicationPage(manager, sea, coral.submissionId, coral.publicationId);
        await postPreprint(manager);
        await expect(statusReadout(manager)).toContainText('Posted', {timeout: 30_000});
        const signedIn = new OaiView(manager);
        await signedIn.open(sea, 'verb=ListRecords&metadataPrefix=oai_dc');
        await expect(signedIn.requestType()).toHaveText('Request was of type ListRecords.');
        await expect(signedIn.record(tidalId).getByText(O.deleted, {exact: true})).toBeVisible();
        expect(await signedIn.recordIdentifiers(), 'one record, none of Coral Reefs').toEqual([tidalId]);
        await expect(signedIn.resumeLink()).toHaveCount(0);

        // Back on the site: ticked and saved, the record is live again under
        // the same identifier and Identify names "Sea Letters" (Rule 16b).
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
        expect(back.headers.map((h) => [h.identifier, h.deleted])).toEqual([[tidalId, false], [coralId, false]]);
    });

    test('S7: "Enable OAI" withholds a journal\'s records', async ({asUser, opsApi, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(7, testInfo);
        await seedServer(opsApi, tag, {manager: true, context: {name: 'Sea Letters'}});
        await seedPreprint(opsApi, tag, 'Tidal Patterns', {published: true});
        const coral = await seedPreprint(opsApi, tag, 'Coral Reefs', {published: true});
        const oai = new OaiRepository(String(baseURL), tag);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const manager = await actorPage(asUser, `${tag}mg`);
        const field = new EnableOaiField(manager, tag, new AccessSettings(manager, tag));

        // The field: after "Posting Mode", with its help line, "Enable"
        // chosen (Fields, "Enable OAI").
        await field.goto();
        await expect(field.groupLegends()).toHaveText(['Posting Mode', O.enableOai]);
        expect(await field.groupLines()).toEqual([O.enableOai, O.enableOaiHelp, 'Enable', 'Disable']);
        await expect(field.radio('Enable')).toBeChecked();
        await expect(field.radio('Disable')).not.toBeChecked();

        // A deleted record first: the identifiers, then "Coral Reefs" unposted.
        const list = await oai.listAll('ListRecords');
        const tidalId = identifierOfTitle(list, 'Tidal Patterns');
        const coralId = identifierOfTitle(list, 'Coral Reefs');
        await unpostOnScreen(manager, tag, coral);

        // Control, before "Disable": the server's GetRecord of "Tidal Patterns" (Rule 17).
        expectLiveRecord(await oai.getRecord(tidalId), tidalId, 'Tidal Patterns', 'server GetRecord, before');

        // "Disable": the record leaves both addresses; Identify and ListSets
        // answer as before (Rule 17; Settings bullet 1).
        await field.goto();
        expect((await field.choose('Disable')).status()).toBe(200);
        expectRefusal(await oai.getRecord(tidalId), 'idDoesNotExist', M.noIdentifier, 'server GetRecord, disabled');
        expectRefusal(await site.getRecord(tidalId), 'idDoesNotExist', M.noIdentifier, 'site-wide GetRecord, disabled');
        expectRefusal(await oai.listMetadataFormats(tidalId), 'idDoesNotExist', M.noIdentifier, 'ListMetadataFormats, disabled');
        const identify = await oai.identify();
        expect(identify.identify && identify.identify.repositoryName).toBe('Sea Letters');
        expect((await oai.listSets()).sets).toContainEqual({spec: tag, name: 'Sea Letters'});

        // Deleted records stay: the site-wide GetRecord of "Coral Reefs"; the
        // server's own ListRecords lists that deleted record and no live
        // one, and its "Earliest Datestamp" is that record's (Rule 17a).
        expectDeletedRecord(await site.getRecord(coralId), coralId, 'site-wide GetRecord of Coral Reefs, disabled');
        const disabledList = await oai.listAll('ListRecords');
        const coralHeader = expectDeletedRecord(disabledList, coralId, 'the server\'s ListRecords, disabled');
        expect(liveTitles(disabledList)).toEqual([]);
        expect(disabledList.headers.map((h) => h.identifier)).toEqual([coralId]);
        expect(identify.identify && identify.identify.earliestDatestamp).toBe(coralHeader.datestamp);

        // "Enable" again: the record is back under the same identifier (Rule 17).
        await field.goto();
        await expect(field.radio('Disable')).toBeChecked();
        expect((await field.choose('Enable')).status()).toBe(200);
        expectLiveRecord(await oai.getRecord(tidalId), tidalId, 'Tidal Patterns', 'server GetRecord, enabled again');
    });

    test('S11: One record whatever the versions', async ({asUser, opsApi, appContext, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const sea = makeTag(11, testInfo);
        const hill = `${sea}h`;
        await seedServer(opsApi, sea, {manager: true, context: {name: 'Sea Letters'}, doiPrefix: '10.1234', doiVersioning: true});
        const tidal = await seedPreprint(opsApi, sea, 'Tidal Patterns', {published: true, galleys: PDF});
        await seedServer(opsApi, hill, {context: {name: 'Hill Notes'}});
        await seedPreprint(opsApi, hill, 'Mountain Air', {published: true});
        const seaOai = new OaiRepository(String(baseURL), sea);
        const hillOai = new OaiRepository(String(baseURL), hill);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const view = new OaiView(page);
        const preprintPage = `${baseURL}/index.php/${sea}/preprint/view/${tidal.submissionId}`;
        const tidalId = oaiIdentifier(await repositoryIdentifierOf(seaOai), KIND, tidal.submissionId);
        /** The server lists one record, live, under the identifier noted, titled `title`; returns its Dublin Core. */
        const expectOneRecord = async (title, what) => {
            const list = await seaOai.listAll('ListRecords');
            expect(list.error, `${what}: no error`).toBeNull();
            expect(list.headers.map((h) => [h.identifier, h.deleted]), `${what}: one record, not deleted`).toEqual([[tidalId, false]]);
            expect(liveTitles(list), what).toEqual([title]);
            return /** @type {any} */ (recordOf(list, tidalId)).dc;
        };
        /** The three addresses' Identify, and the list of "Hill Notes" (Rules 3, 16). */
        const expectEveryAddress = async () => {
            for (const [path, name] of [[sea, 'Sea Letters'], [hill, 'Hill Notes'], [SITE_PATH, null]]) {
                await view.open(String(path), 'verb=Identify');
                await expect(view.requestType()).toHaveText('Request was of type Identify.');
                if (name) expect(await view.value('Repository Name')).toBe(name);
            }
            expect(liveTitles(await hillOai.listAll('ListRecords'))).toEqual(['Mountain Air']);
        };

        // One version, one record: the list, then "oai_dc" in its header:
        // "Resource Identifier" is the preprint page's address and a DOI
        // (Rule 20; the table "The Dublin Core record"; Settings bullet 6).
        await expectOneRecord('Tidal Patterns', 'one version');
        await view.open(sea, 'verb=ListRecords&metadataPrefix=oai_dc');
        expect(await view.recordIdentifiers()).toEqual([tidalId]);
        await view.record(tidalId).getByRole('link', {name: 'oai_dc', exact: true}).click();
        await expect(view.requestType()).toHaveText('Request was of type GetRecord.');
        const shown = await view.valueList('Resource Identifier', view.record(tidalId));
        expect(shown).toEqual([preprintPage, expect.stringMatching(/^10\.1234\/\S+$/)]);
        const firstDoi = shown[1];

        // Every address answers (Rules 3, 16).
        await expectEveryAddress();

        // A second version, not yet posted, retitled: still the one record,
        // titled as before (Rules 3, 20).
        const manager = await actorPage(asUser, `${sea}mg`);
        const workflow = workflowOf(manager, sea, appContext);
        await workflow.gotoEditorial(tidal.submissionId);
        await workflow.selectPage('Title & Abstract');
        await createNewVersion(manager);
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectVersion(2);
        await workflow.saveTitle('Tidal Patterns (revised)');
        const draft = await expectOneRecord('Tidal Patterns', 'version 2 not posted');
        expect(draft.identifier).toEqual([preprintPage, firstDoi]);

        // The second version posted: one record under the same identifier,
        // retitled; ListIdentifiers lists that one; "Relation" has the
        // galley's address alone, "Resource Identifier" another DOI, and
        // nothing names the version before (Rules 20, 20a, 20b).
        await postPreprint(manager);
        await workflow.expectPublicationStatus('Posted');
        const revised = await expectOneRecord('Tidal Patterns (revised)', 'version 2 posted');
        const identifiers = await seaOai.listAll('ListIdentifiers');
        expect(identifiers.error).toBeNull();
        expect(identifiers.headers.map((h) => [h.identifier, h.deleted])).toEqual([[tidalId, false]]);
        expect(revised.relation).toEqual([expect.stringMatching(new RegExp(`^${preprintPage}/\\d+$`))]);
        expect(revised.identifier).toEqual([preprintPage, expect.stringMatching(/^10\.1234\/\S+$/)]);
        expect(revised.identifier[1], 'version 2 has a DOI of its own').not.toBe(firstDoi);
        const whole = await seaOai.getRecord(tidalId);
        expectLiveRecord(whole, tidalId, 'Tidal Patterns (revised)', 'GetRecord, version 2 posted');
        expect(whole.body, 'the DOI of version 2').toContain(revised.identifier[1]);
        expect(whole.body, 'the DOI of version 1').not.toContain(firstDoi);
        expect(whole.body, 'a version\'s address').not.toContain('/version/');

        // The second version unposted: the record is titled "Tidal Patterns"
        // again, the only one, with no deleted one (Rules 4a, 20a).
        await unpostPreprint(manager);
        await workflow.expectPublicationStatus('Unpublished');
        const restored = await expectOneRecord('Tidal Patterns', 'version 2 unposted');
        expect(restored.identifier).toEqual([preprintPage, firstDoi]);

        // Every address still answers, and the site-wide GetRecord (Rules 15, 16).
        await expectEveryAddress();
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord, version 2 unposted');

        // Control: "Hill Notes" does not hold it (Rule 15).
        expectRefusal(await hillOai.getRecord(tidalId), 'idDoesNotExist', M.noIdentifier, 'Hill Notes, Tidal Patterns');
    });

    test('S12: A journal in two languages', async ({opsApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(12, testInfo);
        const locales = ['fr_CA', 'en'];
        await seedServer(opsApi, tag, {
            context: {
                name: {fr_CA: 'Lettres de mer', en: 'Sea Letters'},
                primaryLocale: 'fr_CA',
                supportedLocales: locales,
                supportedFormLocales: locales,
                supportedSubmissionLocales: locales,
            },
        });
        const tidal = await seedPreprint(opsApi, tag, 'Tidal Patterns', {
            locale: 'en',
            title: {en: 'Tidal Patterns'},
            abstract: {en: 'Tides follow the moon.'},
            copyrightHolder: {fr_CA: 'Ada Author', en: 'Ada Author'},
            copyrightYear: 2026,
            published: true,
        });
        const french = new OaiRepository(String(baseURL), `${tag}/fr_CA`);
        const english = new OaiRepository(String(baseURL), `${tag}/en`);
        /** A signed-out visitor's page in a browser of its own, with a preferred language. */
        const visitorPreferring = async (locale) => {
            const context = await browser.newContext({baseURL, locale, storageState: {cookies: [], origins: []}});
            return context.newPage();
        };
        /** Open Identify at `path`: it lands on `landed`'s address, which both rows read, named `name`. */
        const expectIdentify = async (view, path, landed, name) => {
            await view.open(path, 'verb=Identify');
            await expect(view.page).toHaveURL(`${landed.address()}?verb=Identify`);
            expect(await view.value('Base URL')).toBe(landed.address());
            expect(await view.value('Request URL')).toBe(landed.address());
            expect(await view.value('Repository Name')).toBe(name);
        };

        // The server's primary language: a browser that prefers German, a
        // language the server does not have (Rules 19, 19a).
        const first = new OaiView(await visitorPreferring('de-DE'));
        await expectIdentify(first, tag, french, 'Lettres de mer');

        // The browser's preferred language, English (Rules 19, 19a).
        const second = new OaiView(await visitorPreferring('en-US'));
        await expectIdentify(second, tag, english, 'Sea Letters');

        // The language last used: the home page in French, then the plain
        // address again (Rule 19a).
        const homeInFrench = async () => {
            await second.page.goto(`/index.php/${tag}/fr_CA`);
            await expect(second.page).toHaveURL(new RegExp(`/index\\.php/${tag}/fr_CA(/index)?$`));
            await expect(second.page.locator('html')).toHaveAttribute('lang', 'fr-CA');
        };
        await homeInFrench();
        await expectIdentify(second, tag, french, 'Lettres de mer');

        // The set names (Rule 19): the block of the server's own set.
        for (const [language, name, other] of [['fr_CA', 'Lettres de mer', 'Sea Letters'], ['en', 'Sea Letters', 'Lettres de mer']]) {
            await first.open(`${tag}/${language}`, 'verb=ListSets');
            expect(await first.setSpecOf(name), `the server's set, ${language}`).toBe(tag);
            await expect(first.setBlock(other), `the other name, ${language}`).toHaveCount(0);
        }

        // The copyright line (Rule 19).
        const tidalId = identifierOfTitle(await french.listAll('ListRecords'), 'Tidal Patterns');
        expect(tidalId).toBe(oaiIdentifier(await repositoryIdentifierOf(french), KIND, tidal.submissionId));
        for (const [oai, line] of /** @type {[OaiRepository, string][]} */ ([[french, '© Ada Author 2026'], [english, 'Copyright (c) 2026 Ada Author']])) {
            const answer = await oai.getRecord(tidalId);
            expectLiveRecord(answer, tidalId, 'Tidal Patterns', line);
            expect(/** @type {any} */ (recordOf(answer, tidalId)).dc.rights).toEqual([line]);
        }

        // Control: the home page in French once more, then the English
        // address: it answers there, in English (Rule 19; Fields, "The two
        // addresses").
        await homeInFrench();
        await expectIdentify(second, `${tag}/en`, english, 'Sea Letters');
    });
});
