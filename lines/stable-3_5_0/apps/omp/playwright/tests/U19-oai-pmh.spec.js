// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U19-oai-pmh.spec.js
 *
 * OAI-PMH — the OMP suite of stable-3_5_0, one test per canonical scenario a
 * press runs: S1 to S6, S11 and S12, all common to the three apps, in the
 * press's own words (Press Manager, "Hosted Presses", a book's page at
 * `catalog/book/{id}`, one record per publication format,
 * "oai:{repository identifier}:publicationFormat/{n}", Dublin Core the only
 * format, the press and its series its sets). The {OMP} bullets ride inline:
 * S1's two records of a book with two formats and none for a book with no
 * format (OMP1), S5's series' set, other press's path and series' deleted
 * record, S11's new identifier for the second version. S7 is {OJS OPS}, S8 to
 * S10 are {OJS}.
 * Spec: lines/stable-3_5_0/docs/specs/U19-oai-pmh.md
 *
 * Deliberately NOT covered (register IDs; PRINCIPLES M3; the spec's Coverage
 * section is the record of everything else left out): A3, A4, A5, A6, A8,
 * A17, A18, A19, A29, A33, OMP2, OMP6, OMP10, OMP11, OMP12, OMP13. Where a
 * scenario meets one, the test goes round it: S5 does not read a series'
 * "setName" (OMP6), and no ListSets is read once a book is unpublished
 * (OMP12).
 *
 * Seeding: scenario endpoints only, as footnote s says; publicknowledge is
 * read once (S5's "Another press's set"). Every scenario runs on its own
 * scratch presses, each path the test's unique tag (plus a letter), one
 * language but in S12, with throwaway accounts (the username twice as
 * password): an Author "Ada Author" who submits every book and, where a
 * screen is driven, a Press Manager; S6's Site Administrator is `admin`.
 * Books are published by the submission scenario (`published`, no
 * `datePublished`), so every datestamp and "Date" is today, UTC. On the
 * screens: S1's "The" in "Still Water"'s "Prefix" and its emptied abstract
 * (no key fills either), the unpublishes and later publishes (S3, S5, S6,
 * S11), S11's second version, S6's "Hosted Presses" window, for which the
 * press is seeded with a `country` and an `acronym`.
 *
 * Reading: the visitor is the fixture `page` (no user: signed out), in S12
 * two browsers with a preferred language each. The OAI answers are read raw
 * through OaiPages' OaiRepository, a fresh request context per read (no
 * session, no language cookie, redirects followed), and the browser view
 * ("OAI 2.0 Request Results") is opened where a scenario reads the page
 * itself. The repository identifier differs per install and is read from
 * Identify. The site-wide address lists every context on the install: its
 * reads are GetRecord and `set`-filtered lists of the scenario's own presses.
 * Every absence is read on a settled answer (a whole server response) beside
 * a positive control taken the same way (M4, M6). Everything here runs in the
 * parallel `omp` project: every setting changed is a scratch press's own.
 */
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
    HostedContextEditWindow,
    saveTitleAbstract,
    siteContactEmail,
} = require('../../../../shared/playwright/pages/OaiPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');

const M = O.messages;
const KIND = 'publicationFormat';
const PDF = [{name: 'PDF', file: 'article.pdf'}];
const HOSTED = {hostedLabel: 'Hosted Presses'};
const ON_PRESS_FORMAT = 'Digital (on physical carrier) (DA)';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u19s${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * A scratch press with the throwaway Author (`${tag}au`, Ada Author) and,
 * with `manager`, a Press Manager (`${tag}mg`), plus context keys.
 */
async function seedPress(ompApi, tag, {manager = false, ...keys} = {}) {
    return ompApi.createContext({
        tag,
        users: [
            ...(manager ? [user(`${tag}mg`, 'Mona', 'Manager', ['manager'])] : []),
            user(`${tag}au`, 'Ada', 'Author', ['author']),
        ],
        ...keys,
    });
}

/** A book submitted by the press's Author; returns the createSubmission answer. */
async function seedBook(ompApi, tag, title, extra = {}) {
    return ompApi.createSubmission({
        tag: `${tag}${title.replace(/[^A-Za-z]/g, '').slice(0, 6).toLowerCase()}`,
        context: tag,
        submitter: `${tag}au`,
        title,
        ...extra,
    });
}

/** A published book with one available "PDF" format. */
function seedPublishedBook(ompApi, tag, title, extra = {}) {
    return seedBook(ompApi, tag, title, {published: true, publicationFormats: PDF, ...extra});
}

/** The page of a signed-in actor (its own `asUser` context). */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Sorted copy. */
const sorted = (list) => [...list].sort();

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

/** The repository identifier the press's Identify names. */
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

/** Open a book's "Title & Abstract" in its workflow, the version shown reading `status`. */
async function openTitlePage(screen, submissionId, status = 'Published') {
    await screen.gotoEditorial(submissionId);
    await screen.selectPage('Title & Abstract');
    await screen.expectVersionLoaded();
    await screen.expectPublicationStatus(status);
}

// ---------------------------------------------------------------------------
// The browser view, local reads
// ---------------------------------------------------------------------------

/** "This record has been deleted." inside a record's block. */
function deletedNote(block) {
    return block.getByText(O.deleted, {exact: true});
}

/** "Dublin Core Metadata (oai_dc)" inside a record's block. */
function dcHeadingIn(block) {
    return block.getByRole('heading', {name: O.dcHeading, exact: true});
}

/** Expect the record block of `identifier` to be a deleted record: its identifier, the note, no Dublin Core. */
async function expectDeletedBlock(view, identifier) {
    const block = view.record(identifier);
    expect(await view.identifierIn(block)).toBe(identifier);
    await expect(deletedNote(block)).toBeVisible();
    await expect(dcHeadingIn(block)).toHaveCount(0);
}

/** Every "OAI Identifier" on the page, without the "oai_dc" and "formats" links' words. */
async function shownIdentifiers(view) {
    return (await view.valueList('OAI Identifier')).map((v) => v.replace(/\s*oai_dc\s+formats\s*$/, ''));
}

/** `YYYY-MM-DDThh:mm:ssZ` of a moment, floored to the second. */
function utcSecond(date) {
    return `${date.toISOString().slice(0, 19)}Z`;
}

test.describe('OAI-PMH', () => {
    test('S1: A harvester reads a journal\'s address', async ({asUser, ompApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(1, testInfo);
        const other = `${tag}b`;
        await seedPress(ompApi, tag, {
            manager: true,
            context: {name: 'Sea Letters', contactName: 'Pat Contact', contactEmail: 'pat.contact@example.org'},
        });
        const tidal = await seedBook(ompApi, tag, 'Tidal Patterns', {
            abstract: 'Tides follow the moon.',
            published: true,
            publicationFormats: [{name: 'PDF', file: 'article.pdf'}, {name: 'EPUB'}],
        });
        await seedBook(ompApi, tag, 'Bare Book', {published: true});
        const still = await seedPublishedBook(ompApi, tag, 'Still Water');
        await seedBook(ompApi, tag, 'Draft Study');
        await seedPress(ompApi, other);
        const elsewhere = await seedPublishedBook(ompApi, other, 'Elsewhere');
        const screen = new PublishScreen(await actorPage(asUser, `${tag}mg`), tag);
        await openTitlePage(screen, still.submissionId);
        await saveTitleAbstract(screen, {prefix: 'The', emptyAbstract: true});
        const oai = new OaiRepository(String(baseURL), tag);
        const address = oai.address();
        const view = new OaiView(page);
        const today = utcDate();
        const bookPage = `${baseURL}/index.php/${tag}/catalog/book/${tidal.submissionId}`;
        const formatIds = tidal.publicationFormats.map((f) => f.id);
        expect(formatIds, 'the two formats seeded').toHaveLength(2);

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
        for (const words of ['Open Monograph Press', 'Public Knowledge Project', 'pkp.contact@gmail.com']) {
            await expect(view.softwareBlock(), 'the software').toContainText(words);
        }
        await expectViewFrame(view, address);
        const tidalIds = formatIds.map((id) => oaiIdentifier(repo, KIND, id));
        const elsewhereIds = elsewhere.publicationFormats.map((f) => oaiIdentifier(repo, KIND, f.id));
        const stillId = oaiIdentifier(repo, KIND, still.publicationFormats[0].id);

        // ListSets: the press alone (Rule 7).
        await view.pressQuickLink('ListSets');
        await expect(view.requestType()).toHaveText('Request was of type ListSets.');
        await expect(view.setBlocks()).toHaveCount(1);
        expect(await view.setSpecs(view.setBlock('Sea Letters'))).toEqual([tag]);
        expect((await oai.listSets()).sets).toEqual([{spec: tag, name: 'Sea Letters'}]);
        await expectViewFrame(view, address);

        // ListMetadataFormats: "oai_dc" alone (Rule 10; the table "The formats").
        await view.pressQuickLink('ListMetadataFormats');
        await expect(view.requestType()).toHaveText('Request was of type ListMetadataFormats.');
        await expect(page.getByText(O.formatsIntro, {exact: true})).toBeVisible();
        await expect(view.formatBlocks()).toHaveCount(1);
        expect(await view.valueList('metadataPrefix')).toEqual(['oai_dc']);
        await expectViewFrame(view, address);

        // ListRecords: the record of "Tidal Patterns" under its format's
        // identifier, the press's path as its setSpec (Rules 3, 7d; the
        // table "A record's header").
        await view.pressQuickLink('ListRecords');
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        await expectViewFrame(view, address);
        const block = await view.findRecord(tidalIds[0]);
        expect(await view.identifierIn(block)).toBe(tidalIds[0]);
        expect(await view.setSpecs(block)).toEqual([tag]);
        const list = await oai.listAll('ListRecords');

        // A press's records: two for "Tidal Patterns", one per format, each
        // "…:publicationFormat/{n}"; none for "Bare Book" (Rule 3a, OMP1).
        const tidalRecords = list.records.filter((r) => r.header && !r.header.deleted && r.dc && r.dc.title[0] === 'Tidal Patterns');
        expect(sorted(tidalRecords.map((r) => r.header.identifier))).toEqual(sorted(tidalIds));
        for (const record of tidalRecords) {
            expect(record.header.identifier).toMatch(new RegExp(`^oai:${repo.replace(/\./g, '\\.')}:publicationFormat/\\d+$`));
            expect(record.header.setSpecs).toEqual([tag]);
        }

        // Not listed: "Bare Book", "Draft Study" and "Elsewhere", beside
        // "Tidal Patterns" (Rule 3).
        const titles = list.records.filter((r) => r.dc).flatMap((r) => r.dc.title);
        expect(titles).toContain('Tidal Patterns');
        for (const absent of ['Bare Book', 'Draft Study', 'Elsewhere']) {
            expect(titles, `${absent} listed`).not.toContain(absent);
        }
        const identifiers = list.headers.map((h) => h.identifier);
        for (const id of tidalIds) expect(identifiers).toContain(id);
        for (const id of elsewhereIds) expect(identifiers, 'Elsewhere\'s identifier listed').not.toContain(id);
        expect(sorted(list.records.filter((r) => r.header && r.header.setSpecs.includes(tag)).map((r) => r.header.identifier)))
            .toEqual(sorted([...tidalIds, stillId]));

        // GetRecord: the header's "oai_dc" opens the Dublin Core record
        // (Rule 11; the table "The Dublin Core record").
        await block.getByRole('link', {name: 'oai_dc', exact: true}).click();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type GetRecord.');
        await expect(view.recordHeading(tidalIds[0])).toHaveCount(1);
        await expect(page.getByRole('heading', {name: O.dcHeading, exact: true})).toBeVisible();
        const shown = view.record(tidalIds[0]);
        expect(await view.valueList('Title', shown)).toEqual(['Tidal Patterns']);
        expect(await view.valueList('Author or Creator', shown)).toEqual(['Author, Ada']);
        expect(await view.valueList('Description', shown)).toEqual(['Tides follow the moon.']);
        expect(await view.valueList('Date', shown)).toEqual([today]);
        expect(await view.valueList('Resource Type', shown)).toEqual(['Book']);
        expect(await view.valueList('Format', shown)).toEqual([ON_PRESS_FORMAT]);
        expect(await view.valueList('Resource Identifier', shown)).toEqual([bookPage]);
        expect(await view.valueList('Language', shown)).toEqual(['eng']);
        await expectViewFrame(view, address);
        for (const id of tidalIds) {
            const record = await oai.getRecord(id);
            expectLiveRecord(record, id, 'Tidal Patterns', `GetRecord ${id}`);
            const dc = /** @type {any} */ (recordOf(record, id)).dc;
            expect(dc.type).toEqual(['Book']);
            expect(dc.format).toEqual([ON_PRESS_FORMAT]);
            expect(dc.identifier).toEqual([bookPage]);
            expect(dc.language).toEqual(['eng']);
        }

        // A "Prefix", and no abstract: back on ListRecords, the record of
        // "Still Water"; its "oai_dc" opens a Dublin Core record with "Title"
        // "The Still Water" and no "Description" row, beside "Tidal
        // Patterns"' one above (the table "The Dublin Core record").
        await view.pressQuickLink('ListRecords');
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        const stillBlock = await view.findRecord(stillId);
        expect(await view.identifierIn(stillBlock)).toBe(stillId);
        await stillBlock.getByRole('link', {name: 'oai_dc', exact: true}).click();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type GetRecord.');
        await expect(view.recordHeading(stillId)).toHaveCount(1);
        const stillShown = view.record(stillId);
        await expect(dcHeadingIn(stillShown)).toBeVisible();
        expect(await view.valueList('Title', stillShown)).toEqual(['The Still Water']);
        expect(await view.valueList('Author or Creator', stillShown)).toEqual(['Author, Ada']);
        await expect(view.values('Description', stillShown)).toHaveCount(0);
        await expectViewFrame(view, address);
        const stillRecord = await oai.getRecord(stillId);
        expectLiveRecord(stillRecord, stillId, 'The Still Water', `GetRecord ${stillId}`);
        expect(/** @type {any} */ (recordOf(stillRecord, stillId)).dc.description, 'Still Water: no description').toEqual([]);
        expect(/** @type {any} */ (recordOf(list, tidalIds[0])).dc.description, 'control: Tidal Patterns\' description')
            .toEqual(['Tides follow the moon.']);
        expect(/** @type {any} */ (recordOf(list, stillId)).dc.description, 'Still Water listed with no description').toEqual([]);

        // The browser view: back on ListSets, "Records" of the press lists
        // "Tidal Patterns" (Fields, "The browser view").
        await view.pressQuickLink('ListSets');
        await view.setBlock('Sea Letters').getByRole('link', {name: 'Records', exact: true}).click();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        for (const id of tidalIds) await expect(view.recordHeading(id)).toHaveCount(1);
        expect(sorted(await view.recordIdentifiers())).toEqual(sorted([...tidalIds, stillId]));
        expect(sorted(await view.valueList('Title'))).toEqual(['The Still Water', 'Tidal Patterns', 'Tidal Patterns']);
        await expectViewFrame(view, address);

        // Control: the second press's ListRecords lists "Elsewhere" (Rule 3).
        const second = await new OaiRepository(String(baseURL), other).listAll('ListRecords');
        expect(liveTitles(second)).toEqual(['Elsewhere']);
    });

    test('S2: The site-wide address answers for every journal', async ({asUser, ompApi, page, baseURL}, testInfo) => {
        test.slow();
        const sea = makeTag(2, testInfo);
        const hill = `${sea}h`;
        await seedPress(ompApi, sea, {context: {name: 'Sea Letters'}});
        await seedPublishedBook(ompApi, sea, 'Tidal Patterns');
        await seedPress(ompApi, hill, {context: {name: 'Hill Notes'}});
        await seedPublishedBook(ompApi, hill, 'Mountain Air');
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

        // A press with one language: its address with the language in it lands
        // on the plain one (Fields, "The two addresses").
        await view.open(`${sea}/en`, 'verb=Identify');
        await expect(page).toHaveURL(`${seaOai.address()}?verb=Identify`);
        expect(await view.value('Base URL')).toBe(seaOai.address());
        expect(await view.value('Repository Name')).toBe('Sea Letters');

        // Each press's record: its identifier from its own ListRecords,
        // then its Dublin Core record at the site-wide address (Rules 15, 16).
        const tidalId = identifierOfTitle(await seaOai.listAll('ListRecords'), 'Tidal Patterns');
        const mountainId = identifierOfTitle(await hillOai.listAll('ListRecords'), 'Mountain Air');
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord of Tidal Patterns');
        expectLiveRecord(await site.getRecord(mountainId), mountainId, 'Mountain Air', 'site-wide GetRecord of Mountain Air');

        // One press's set: each press's path lists its own book and not the
        // other's (Rules 8, 16).
        const seaSet = await site.listRecords({set: sea});
        expect(seaSet.error).toBeNull();
        expect(liveTitles(seaSet)).toContain('Tidal Patterns');
        expect(liveTitles(seaSet)).not.toContain('Mountain Air');
        const hillSet = await site.listRecords({set: hill});
        expect(hillSet.error).toBeNull();
        expect(liveTitles(hillSet)).toContain('Mountain Air');
        expect(liveTitles(hillSet)).not.toContain('Tidal Patterns');

        // Not across presses: "Sea Letters" does not hold "Mountain Air" (Rule 15).
        expectRefusal(await seaOai.getRecord(mountainId), 'idDoesNotExist', M.noIdentifier, 'Sea Letters, Mountain Air');

        // Control: "Hill Notes" does (Rule 15).
        expectLiveRecord(await hillOai.getRecord(mountainId), mountainId, 'Mountain Air', 'Hill Notes, Mountain Air');
    });

    test('S3: Records follow publishing', async ({asUser, ompApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(3, testInfo);
        const empty = `${tag}e`;
        await seedPress(ompApi, tag, {manager: true});
        const tidal = await seedPublishedBook(ompApi, tag, 'Tidal Patterns');
        await seedPublishedBook(ompApi, tag, 'Coral Reefs');
        await seedPress(ompApi, empty, {context: {name: 'Empty Shelf'}});
        const oai = new OaiRepository(String(baseURL), tag);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const emptyOai = new OaiRepository(String(baseURL), empty);
        const view = new OaiView(page);
        const screen = new PublishScreen(await actorPage(asUser, `${tag}mg`), tag);
        const today = utcDate();

        // Before: "Tidal Patterns", then "Coral Reefs" (Rules 4b, 6).
        await view.open(tag, 'verb=ListRecords&metadataPrefix=oai_dc');
        expect(await view.valueList('Title')).toEqual(['Tidal Patterns', 'Coral Reefs']);
        const before = await oai.listAll('ListRecords');
        expect(liveTitles(before)).toEqual(['Tidal Patterns', 'Coral Reefs']);
        const tidalId = identifierOfTitle(before, 'Tidal Patterns');
        const coralId = identifierOfTitle(before, 'Coral Reefs');
        const tidalSets = /** @type {any} */ (recordOf(before, tidalId)).header.setSpecs;
        expect(tidalSets).toEqual([tag]);
        expectLiveRecord(await site.getRecord(coralId), coralId, 'Coral Reefs', 'Control, before');

        // Unpublished: the site-wide GetRecord shows the same identifier,
        // today's datestamp, the same set, deleted, no metadata (Rules 4, 4a).
        await openTitlePage(screen, tidal.submissionId);
        await screen.takeBack('Unpublish');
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

        // The press's own address: the visitor reloads ListRecords: "Coral
        // Reefs" listed, "Tidal Patterns" only as a deleted record under the
        // same identifier, nothing else (Rule 4b).
        await page.reload();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        expect(sorted(await view.recordIdentifiers())).toEqual(sorted([tidalId, coralId]));
        const deletedBlock = view.record(tidalId);
        await expectDeletedBlock(view, tidalId);
        const coralBlock = view.record(coralId);
        await expect(dcHeadingIn(coralBlock)).toBeVisible();
        await expect(deletedNote(coralBlock)).toHaveCount(0);
        expect(await view.valueList('Title')).toEqual(['Coral Reefs']);
        const shownDatestamps = [await view.value('Datestamp', deletedBlock), await view.value('Datestamp', coralBlock)];
        const after = await oai.listAll('ListRecords');
        expect(liveTitles(after)).toEqual(['Coral Reefs']);
        expect(sorted(after.headers.map((h) => h.identifier))).toEqual(sorted([tidalId, coralId]));
        const ownGone = recordOf(after, tidalId);
        expect(ownGone && ownGone.header.deleted, 'the press lists the deleted record').toBe(true);
        expect(ownGone && ownGone.metadata).toBeNull();

        // ListIdentifiers at the top of the page: both identifiers (Rule 4b).
        await view.pressQuickLink('ListIdentifiers');
        await expect(view.requestType()).toHaveText('Request was of type ListIdentifiers.');
        expect(sorted(await shownIdentifiers(view))).toEqual(sorted([tidalId, coralId]));
        await expect(page.getByText(O.deleted, {exact: true})).toHaveCount(1);
        const ids = await oai.listAll('ListIdentifiers');
        expect(sorted(ids.headers.map((h) => h.identifier))).toEqual(sorted([tidalId, coralId]));
        expect(ids.headers.filter((h) => h.deleted).map((h) => h.identifier)).toEqual([tidalId]);

        // GetRecord at the press's own address: the deleted header, no
        // Dublin Core (Rules 4b, 15).
        await view.open(tag, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${encodeURIComponent(tidalId)}`);
        await expect(view.requestType()).toHaveText('Request was of type GetRecord.');
        await expect(view.recordHeading(tidalId)).toHaveCount(1);
        await expectDeletedBlock(view, tidalId);
        await expect(page.getByRole('heading', {name: O.dcHeading, exact: true})).toHaveCount(0);
        const ownGet = await oai.getRecord(tidalId);
        expect(ownGet.error).toBeNull();
        const ownGetRecord = recordOf(ownGet, tidalId);
        expect(ownGetRecord && ownGetRecord.header.deleted).toBe(true);
        expect(ownGetRecord && ownGetRecord.metadata).toBeNull();

        // Its "Earliest Datestamp": the older of the two the list showed
        // (Fields, "Identify").
        await view.pressQuickLink('Identify');
        await expect(view.requestType()).toHaveText('Request was of type Identify.');
        const older = sorted(shownDatestamps)[0];
        expect(older).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
        expect(await view.value('Earliest Datestamp')).toBe(older);
        const ownIdentify = await oai.identify();
        expect(ownIdentify.identify && ownIdentify.identify.earliestDatestamp).toBe(older);

        // The press's set, site-wide: "Coral Reefs" and the deleted record of
        // "Tidal Patterns" (Rule 4b).
        const siteSet = await site.listAll('ListRecords', {set: tag});
        expect(siteSet.error).toBeNull();
        expect(liveTitles(siteSet)).toEqual(['Coral Reefs']);
        expect(sorted(siteSet.headers.map((h) => h.identifier))).toEqual(sorted([tidalId, coralId]));
        const siteGone = recordOf(siteSet, tidalId);
        expect(siteGone && siteGone.header.deleted, 'the site-wide set lists the deleted record').toBe(true);

        // An empty press: "Empty Shelf" lists nothing, its "Earliest
        // Datestamp" is the moment of the request, and it does not hold
        // "Tidal Patterns" (Rules 3, 4b, 15; Fields, "Identify").
        await view.open(empty, 'verb=ListRecords&metadataPrefix=oai_dc');
        await expect(view.errorHeading()).toBeVisible();
        await expect(view.errorIntro()).toBeVisible();
        expect(await view.value('Error Code')).toBe('noRecordsMatch');
        await expect(view.errorMessage()).toHaveText(M.noRecords);
        await expect(view.requestType()).toHaveCount(0);
        expectRefusal(await emptyOai.listRecords(), 'noRecordsMatch', M.noRecords, 'Empty Shelf ListRecords');
        const asked = utcSecond(new Date());
        const emptyIdentify = await emptyOai.identify();
        const answered = utcSecond(new Date());
        const earliest = emptyIdentify.identify && emptyIdentify.identify.earliestDatestamp;
        expect(earliest, 'Empty Shelf: the moment of the request').toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
        expect(String(earliest) >= asked && String(earliest) <= answered, `${earliest} within ${asked}..${answered}`).toBe(true);
        expect(emptyIdentify.identify && emptyIdentify.identify.repositoryName).toBe('Empty Shelf');
        expectRefusal(await emptyOai.getRecord(tidalId), 'idDoesNotExist', M.noIdentifier, 'Empty Shelf, Tidal Patterns');

        // Published again: the record is back under the same identifier,
        // not deleted; the press lists both (Rule 4).
        await screen.publish();
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord, published again');
        const again = await oai.listAll('ListRecords');
        expect(liveTitles(again)).toEqual(['Tidal Patterns', 'Coral Reefs']);
        expect(identifierOfTitle(again, 'Tidal Patterns')).toBe(tidalId);

        // Control: "Coral Reefs" throughout (Rule 3).
        expectLiveRecord(await site.getRecord(coralId), coralId, 'Coral Reefs', 'Control, published again');
    });

    test('S4: Refused requests', async ({ompApi, page, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(4, testInfo);
        await seedPress(ompApi, tag, {context: {name: 'Sea Letters'}});
        const tidal = await seedPublishedBook(ompApi, tag, 'Tidal Patterns');
        const oai = new OaiRepository(String(baseURL), tag);
        const view = new OaiView(page);
        const repo = await repositoryIdentifierOf(oai);
        const tidalId = oaiIdentifier(repo, KIND, tidal.publicationFormats[0].id);
        expectLiveRecord(await oai.getRecord(tidalId), tidalId, 'Tidal Patterns', 'the identifier as listed');
        const noSuchId = tidalId.replace(/\d+$/, '0');

        // Each refusal: "OAI Error(s)", the sentence, the code and the
        // message, in the XML and on the page (Rules 2, 10, 13, 15; the
        // table "Errors").
        const refusals = [
            [tag, '', 'badVerb', M.badVerb],
            [tag, 'verb=identify', 'badVerb', M.badVerb],
            [tag, 'verb=ListRecords', 'badArgument', M.missing('metadataPrefix')],
            [tag, 'verb=ListSets&metadataPrefix=oai_dc', 'badArgument', M.illegal('metadataPrefix')],
            [tag, 'verb=ListRecords&metadataPrefix=marcxml', 'cannotDisseminateFormat', M.noFormat],
            [tag, 'verb=GetRecord&metadataPrefix=oai_dc&identifier=foo', 'badArgument', M.badIdentifier],
            [tag, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${encodeURIComponent(noSuchId)}`, 'idDoesNotExist', M.noIdentifier],
            [tag, 'verb=ListRecords&metadataPrefix=oai_dc&metadataPrefix=oai_dc', 'badArgument', M.multiple('metadataPrefix')],
            [tag, `verb=ListRecords&metadataPrefix=oai_dc&set=${tag}&set=${tag}`, 'badArgument', M.multiple('set')],
            [tag, 'verb=Identify&verb=Identify', 'badVerb', M.badVerb],
            [tag, 'verb=ListRecords&resumptionToken=abc', 'badResumptionToken', M.badToken],
            [tag, 'verb=ListRecords&resumptionToken=abc&metadataPrefix=oai_dc', 'badArgument', M.illegal('metadataPrefix')],
        ];
        for (const [path, query, code, message] of refusals) {
            const what = `?${query}`;
            expectRefusal(await new OaiRepository(String(baseURL), path).read(query), code, message, what);
            await view.open(path, query);
            await expect(view.errorHeading(), what).toBeVisible();
            await expect(view.errorIntro(), what).toBeVisible();
            expect(await view.value('Error Code'), what).toBe(code);
            await expect(view.errorMessage(), what).toHaveText(message);
            await expect(view.requestType(), `${what}: no answer`).toHaveCount(0);
        }

        // Control: Identify still answers (Rule 14).
        await view.open(tag, 'verb=Identify');
        await expect(view.requestType()).toHaveText('Request was of type Identify.');
        expect(await view.value('Repository Name')).toBe('Sea Letters');
        await expect(view.errorHeading()).toHaveCount(0);
    });

    test('S5: Asking by set and by date', async ({asUser, ompApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag(5, testInfo);
        const coast = `${tag}:coast`;
        await seedPress(ompApi, tag, {manager: true, series: [{path: 'coast', title: 'Coastal Studies'}]});
        const tidal = await seedPublishedBook(ompApi, tag, 'Tidal Patterns', {series: 'coast'});
        const hill = await seedPublishedBook(ompApi, tag, 'Hill Review');
        const oai = new OaiRepository(String(baseURL), tag);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const first = new OaiRepository(String(baseURL), 'publicknowledge');
        const view = new OaiView(page);
        const today = utcDate();
        const tomorrow = utcDate(1);
        const yesterday = utcDate(-1);
        const both = ['Tidal Patterns', 'Hill Review'];
        const list = (args) => oai.listAll('ListRecords', args);
        const none = async (args, what) => expectRefusal(await oai.listRecords(args), 'noRecordsMatch', M.noRecords, what);

        // The press's set: both, in order, each datestamp today (Rules 4b, 5, 6, 8).
        const pressSet = await list({set: tag});
        expect(pressSet.error).toBeNull();
        expect(liveTitles(pressSet)).toEqual(both);
        expect(pressSet.headers.map((h) => h.datestamp.slice(0, 10))).toEqual([today, today]);
        const tidalId = identifierOfTitle(pressSet, 'Tidal Patterns');
        const hillId = identifierOfTitle(pressSet, 'Hill Review');
        await view.open(tag, `verb=ListRecords&metadataPrefix=oai_dc&set=${tag}`);
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        expect(await view.valueList('Title')).toEqual(both);
        expect((await view.valueList('Datestamp')).map((v) => v.slice(0, 10))).toEqual([today, today]);

        // A series' set: ListSets at the top of the page names the press's
        // set and "{press path}:coast", nothing else (Rule 7b; the setName is
        // not read, OMP6).
        await view.pressQuickLink('ListSets');
        await expect(view.requestType()).toHaveText('Request was of type ListSets.');
        await expect(view.setBlocks()).toHaveCount(2);
        expect(sorted(await view.setSpecs())).toEqual(sorted([tag, coast]));
        expect(sorted((await oai.listSets()).sets.map((x) => x.spec))).toEqual(sorted([tag, coast]));

        // Back on the press's set: one "setSpec" row each, "Tidal Patterns"
        // the series', "Hill Review" the press's (Rule 7d).
        await page.goBack();
        await view.expectLoaded();
        await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        expect(await view.setSpecs(view.record(tidalId))).toEqual([coast]);
        expect(await view.setSpecs(view.record(hillId))).toEqual([tag]);
        expect(/** @type {any} */ (recordOf(pressSet, tidalId)).header.setSpecs).toEqual([coast]);
        expect(/** @type {any} */ (recordOf(pressSet, hillId)).header.setSpecs).toEqual([tag]);

        // The series' set: "Tidal Patterns" alone, beside the press's set's
        // two above (Rule 8).
        const coastSet = await list({set: coast});
        expect(coastSet.error).toBeNull();
        expect(liveTitles(coastSet)).toEqual(['Tidal Patterns']);
        expect(coastSet.headers.map((h) => h.identifier)).toEqual([tidalId]);

        // A set the press does not have, and a series it does not have
        // after its path; the press's and the series' sets above are the
        // controls (Rules 4b, 8).
        await none({set: 'nosuchset'}, 'set=nosuchset');
        await none({set: `${tag}:nosuch`}, `set=${tag}:nosuch`);

        // Another press's path: the scratch press asked for the install's
        // first press's set, and the first press for the scratch press's set;
        // the site-wide address asked for `set=nosuchset`. The site-wide
        // press's set is the control (Rules 8, 16).
        await none({set: 'publicknowledge'}, 'set=publicknowledge at the scratch press');
        expectRefusal(await first.listRecords({set: tag}), 'noRecordsMatch', M.noRecords, `set=${tag} at publicknowledge`);
        expectRefusal(await site.listRecords({set: 'nosuchset'}), 'noRecordsMatch', M.noRecords, 'set=nosuchset site-wide');
        const siteSet = await site.listAll('ListRecords', {set: tag});
        expect(siteSet.error).toBeNull();
        expect(liveTitles(siteSet)).toEqual(both);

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
        const stamps = pressSet.headers.map((h) => h.datestamp);
        for (const stamp of stamps) expect(stamp, 'a datestamp to the second').toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
        const [earliest, latest] = [sorted(stamps)[0], sorted(stamps)[stamps.length - 1]];
        const bearing = (stamp) => pressSet.headers.filter((h) => h.datestamp === stamp).map((h) => h.identifier);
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

        // A series' deleted record in the press's set: the Press Manager
        // unpublishes "Tidal Patterns" (in "Coastal Studies"), then "Hill
        // Review" (in no series); the press's set, at its address and the
        // site-wide one, lists both as deleted records under their
        // identifiers and sets, and with `from` tomorrow nothing (Rules 4,
        // 4b, 7d, 8, 9d).
        const screen = new PublishScreen(await actorPage(asUser, `${tag}mg`), tag);
        for (const book of [tidal, hill]) {
            await openTitlePage(screen, book.submissionId);
            await screen.takeBack('Unpublish');
        }
        for (const [where, repo] of [['press', oai], ['site-wide', site]]) {
            const gone = await repo.listAll('ListRecords', {set: tag});
            expect(gone.error, `${where}: the press's set`).toBeNull();
            expect(sorted(gone.headers.map((h) => h.identifier)), `${where}: the press's set`).toEqual(sorted([tidalId, hillId]));
            for (const [id, sets] of [[tidalId, [coast]], [hillId, [tag]]]) {
                const record = /** @type {any} */ (recordOf(gone, id));
                expect(record && record.header.deleted, `${where}: ${id} deleted`).toBe(true);
                expect(record && record.header.setSpecs, `${where}: ${id}'s set`).toEqual(sets);
            }
            expectRefusal(await repo.listRecords({set: tag, from: utcDate(1)}), 'noRecordsMatch', M.noRecords, `${where}: from tomorrow`);
        }
    });

    test('S6: A journal closed to visitors, or taken off the site', async ({asUser, ompApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const sea = makeTag(6, testInfo);
        const hill = `${sea}h`;
        await seedPress(ompApi, sea, {manager: true, context: {name: 'Sea Letters', acronym: 'SL', country: 'CA'}});
        await seedPublishedBook(ompApi, sea, 'Tidal Patterns');
        const coral = await seedBook(ompApi, sea, 'Coral Reefs', {
            files: [{file: 'article.pdf'}],
            decisions: ['skipExternalReview', 'sendToProduction'],
            publicationFormats: PDF,
        });
        await seedPress(ompApi, hill, {context: {name: 'Hill Notes'}, restrictSiteAccess: true});
        await seedPublishedBook(ompApi, hill, 'Mountain Air');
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

        // Before: the identifier from the press's list, and its record at
        // the site-wide address.
        const tidalId = identifierOfTitle(await seaOai.listAll('ListRecords'), 'Tidal Patterns');
        expectLiveRecord(await site.getRecord(tidalId), tidalId, 'Tidal Patterns', 'site-wide GetRecord, before');

        // Taken off the site: the Site Administrator unticks "Enable this
        // press to appear publicly on the site" and saves; the press's
        // address sends the visitor to Login, and the site-wide record is
        // deleted (Rules 16b, 18; Settings bullet 10).
        const admin = await actorPage(asUser, 'admin');
        const edit = new HostedContextEditWindow(admin, HOSTED);
        await edit.open(sea);
        expect(await edit.publicBoxLabel()).toBe('Enable this press to appear publicly on the site');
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

        // Published meanwhile: the Press Manager publishes "Coral Reefs" and,
        // signed in, is answered at the press's address: one record, the
        // deleted one of "Tidal Patterns" (Rules 16b, 18).
        const manager = await actorPage(asUser, `${sea}mg`);
        const screen = new PublishScreen(manager, sea);
        await openTitlePage(screen, coral.submissionId, 'Unscheduled');
        await screen.publish();
        const managerView = new OaiView(manager);
        await managerView.open(sea, 'verb=ListRecords&metadataPrefix=oai_dc');
        await expect(managerView.requestType()).toHaveText('Request was of type ListRecords.');
        expect(await managerView.recordIdentifiers()).toEqual([tidalId]);
        await expectDeletedBlock(managerView, tidalId);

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

        // The visitor reloads the press's ListRecords: both books, no deleted
        // record (Rule 16b).
        const coralId = tidalId.replace(/\d+$/, String(coral.publicationFormats[0].id));
        await view.open(sea, 'verb=ListRecords&metadataPrefix=oai_dc');
        expect(sorted(await view.recordIdentifiers())).toEqual(sorted([tidalId, coralId]));
        expect(sorted(await view.valueList('Title'))).toEqual(['Coral Reefs', 'Tidal Patterns']);
        await expect(page.getByText(O.deleted, {exact: true})).toHaveCount(0);
    });

    test('S11: One record whatever the versions', async ({asUser, ompApi, page, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const sea = makeTag(11, testInfo);
        const hill = `${sea}h`;
        await seedPress(ompApi, sea, {manager: true, context: {name: 'Sea Letters'}});
        const tidal = await seedPublishedBook(ompApi, sea, 'Tidal Patterns');
        await seedPress(ompApi, hill, {context: {name: 'Hill Notes'}});
        await seedPublishedBook(ompApi, hill, 'Mountain Air');
        const seaOai = new OaiRepository(String(baseURL), sea);
        const hillOai = new OaiRepository(String(baseURL), hill);
        const site = new OaiRepository(String(baseURL), SITE_PATH);
        const view = new OaiView(page);
        const screen = new PublishScreen(await actorPage(asUser, `${sea}mg`), sea);
        const openList = async () => {
            await view.open(sea, 'verb=ListRecords&metadataPrefix=oai_dc');
            await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        };
        const reloadList = async () => {
            await page.reload();
            await view.expectLoaded();
            await expect(view.requestType()).toHaveText('Request was of type ListRecords.');
        };
        const expectEveryAddress = async () => {
            for (const [path, name] of [[sea, 'Sea Letters'], [hill, 'Hill Notes'], [SITE_PATH, null]]) {
                await view.open(String(path), 'verb=Identify');
                await expect(view.requestType(), `${path}: Identify`).toHaveText('Request was of type Identify.');
                if (name) expect(await view.value('Repository Name')).toBe(name);
            }
            expect(liveTitles(await hillOai.listAll('ListRecords')), 'Hill Notes lists').toEqual(['Mountain Air']);
        };

        // One version, one record, under its format's identifier; "oai_dc"
        // in its header opens it (Rule 20).
        const firstId = oaiIdentifier(await repositoryIdentifierOf(seaOai), KIND, tidal.publicationFormats[0].id);
        await openList();
        expect(await view.recordIdentifiers()).toEqual([firstId]);
        expect(await view.valueList('Title')).toEqual(['Tidal Patterns']);
        await view.record(firstId).getByRole('link', {name: 'oai_dc', exact: true}).click();
        await expect(view.requestType()).toHaveText('Request was of type GetRecord.');
        await expect(dcHeadingIn(view.record(firstId))).toBeVisible();
        expect(await view.valueList('Title', view.record(firstId))).toEqual(['Tidal Patterns']);

        // Every address answers (Rules 3, 16).
        await expectEveryAddress();

        // A second version, not yet published, retitled: still one record,
        // the first version's (Rules 3, 20).
        await openList();
        await openTitlePage(screen, tidal.submissionId);
        await screen.createNewVersion();
        // The panel lands on the stage the book was published from.
        await screen.selectPage('Title & Abstract');
        await screen.chooseVersion(2);
        await screen.expectPublicationStatus('Unpublished');
        await screen.saveTitle('Tidal Patterns (revised)');
        await reloadList();
        expect(await view.recordIdentifiers()).toEqual([firstId]);
        expect(await view.valueList('Title')).toEqual(['Tidal Patterns']);

        // The second version published: its own identifier, the one noted a
        // deleted record (Rules 4a, 20a).
        await screen.publish();
        await reloadList();
        const identifiers = await view.recordIdentifiers();
        expect(identifiers).toHaveLength(2);
        expect(identifiers).toContain(firstId);
        const secondId = String(identifiers.find((id) => id !== firstId));
        expect(secondId.replace(/\d+$/, ''), 'a publicationFormat of the same repository').toBe(firstId.replace(/\d+$/, ''));
        expect(await view.valueList('Title', view.record(secondId))).toEqual(['Tidal Patterns (revised)']);
        await expect(deletedNote(view.record(secondId))).toHaveCount(0);
        await expectDeletedBlock(view, firstId);

        // The second version unpublished: the identifier noted is live again,
        // the second version's deleted (Rules 4a, 20a).
        await screen.takeBack('Unpublish');
        await reloadList();
        expect(sorted(await view.recordIdentifiers())).toEqual(sorted([firstId, secondId]));
        expect(await view.valueList('Title', view.record(firstId))).toEqual(['Tidal Patterns']);
        await expect(deletedNote(view.record(firstId))).toHaveCount(0);
        await expectDeletedBlock(view, secondId);

        // Every address still answers, the site-wide GetRecord included
        // (Rules 15, 16).
        await expectEveryAddress();
        expectLiveRecord(await site.getRecord(firstId), firstId, 'Tidal Patterns', 'site-wide GetRecord');

        // Control: "Hill Notes" does not hold it (Rule 15).
        expectRefusal(await hillOai.getRecord(firstId), 'idDoesNotExist', M.noIdentifier, 'Hill Notes, Tidal Patterns');
    });

    test('S12: A journal in two languages', async ({browser, ompApi, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag(12, testInfo);
        const languages = ['fr_CA', 'en'];
        await seedPress(ompApi, tag, {
            context: {
                name: {fr_CA: 'Lettres de mer', en: 'Sea Letters'},
                primaryLocale: 'fr_CA',
                supportedLocales: languages,
                supportedFormLocales: languages,
                supportedSubmissionLocales: languages,
            },
        });
        await seedPublishedBook(ompApi, tag, 'Tidal Patterns', {
            locale: 'en',
            title: {en: 'Tidal Patterns'},
            abstract: {en: 'Tides follow the moon.'},
        });
        const french = `${baseURL}/index.php/${tag}/fr_CA/oai`;
        const english = `${baseURL}/index.php/${tag}/en/oai`;
        /** A signed-out visitor's page in a browser that prefers `locale`. */
        const visitorIn = async (locale) => {
            const context = await browser.newContext({
                baseURL, locale, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce',
            });
            return context.newPage();
        };
        /** Identify, shown at `address` under the press's name in that language. */
        const expectIdentifyAt = async (view, address, name) => {
            await expect(view.page).toHaveURL(`${address}?verb=Identify`);
            expect(await view.value('Base URL')).toBe(address);
            expect(await view.value('Request URL')).toBe(address);
            expect(await view.value('Repository Name')).toBe(name);
        };

        // The press's primary language: a browser that prefers German lands
        // on the French address (Rules 19, 19a).
        const german = new OaiView(await visitorIn('de-DE'));
        await german.open(tag, 'verb=Identify');
        await expectIdentifyAt(german, french, 'Lettres de mer');

        // The browser's preferred language: English (Rules 19, 19a).
        const second = new OaiView(await visitorIn('en-US'));
        await second.open(tag, 'verb=Identify');
        await expectIdentifyAt(second, english, 'Sea Letters');

        // The language last used: the home page in French, then the plain
        // address again (Rule 19a).
        const openFrenchHome = async () => {
            const home = await second.page.goto(`/index.php/${tag}/fr_CA`);
            expect(home && home.status(), 'the French home page').toBe(200);
            await expect(second.page.locator('html')).toHaveAttribute('lang', /^fr/);
        };
        await openFrenchHome();
        await second.open(tag, 'verb=Identify');
        await expectIdentifyAt(second, french, 'Lettres de mer');

        // The set names, in the language of the address (Rule 19).
        for (const [locale, name] of [['fr_CA', 'Lettres de mer'], ['en', 'Sea Letters']]) {
            await german.open(`${tag}/${locale}`, 'verb=ListSets');
            await expect(german.setBlocks(), `${locale}: the press's set alone`).toHaveCount(1);
            expect(await german.setSpecOf(name), `${locale}: the set named ${name}`).toBe(tag);
        }

        // Control: after the French home page once more, the language in the
        // address decides (Rule 19; Fields, "The two addresses").
        await openFrenchHome();
        await second.open(`${tag}/en`, 'verb=Identify');
        await expectIdentifyAt(second, english, 'Sea Letters');
    });
});
