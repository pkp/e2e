// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/serial/U15-search.spec.js
 *
 * Search — the OPS suite of stable-3_5_0, one test per scenario a preprint
 * server runs, in server words (server, preprint, Preprint Server Manager,
 * "Post" and "Unpost", "Date Posted" on "Preprint entry", the Production
 * stage as the one a preprint is posted from): S1 to S7, S10, and S12 to
 * S15. S8 and S9 are a journal's, S11 a press's.
 * Spec: lines/stable-3_5_0/docs/specs/U15-search.md
 *
 * Serial project, on purpose (PRINCIPLES A9, patterns.md parallel lesson
 * 7): posting queues the index refresh (Rule 12) and the fleets run with the
 * job runner off, so every scenario that expects a hit seeds through the
 * scenario API and then drains the SHARED queue with `runJobs()`. S5 and S15
 * read the search before the jobs have run, which another test's drain
 * would spoil, so they carry `@solo` and run alone in the `ops-solo`
 * project.
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out): A1, A3, A7, A8, A10, A13, A14, A15, A16, A20,
 * A24, OPS1, OPS2, OPS3.
 *
 * By database (PRINCIPLES D8): S2's two accent steps run on PostgreSQL
 * alone, as the scenario says.
 *
 * Seeding: scenario endpoints only (a scratch server per test, with its own
 * throwaway Manager and authors; passwords are the username twice), its
 * section with `wordCount: 0`, without which "Title & Abstract" does not
 * open. Search words are random, letters-only, of one length, and start with
 * distinct letters, so none is part of another and none survives from an
 * earlier run on the long-lived database; S13's everyday words are searched
 * on its own server alone. A visitor is the file's anonymous `page`; the
 * Manager comes from `asUser`. Mailpit is one shared instance, so S1's mail
 * read is bounded by a control mail sent after the searches and scoped by
 * this scratch server's throwaway addresses, its path and the searched
 * words, all unique to the run. S14's four files are made by the test and
 * uploaded with "Change File"; its PDF really holds the searched word as
 * text. S15 exports a preprint, changes its title's word in the file and
 * imports that. The suite runs with TZ=UTC, the PHP servers' clock (S6's
 * "current year").
 */
const {test, expect} = require('../../support/fixtures.js');
const {SearchPage, ArchiveHeaderSearch} = require('../../pages/SearchPages.js');
const {
    PublicationScreen,
    postPreprint,
    saveDatePosted,
    expectPrecedes,
} = require('../../pages/PublicationPages.js');
const {DecisionPage} = require('../../pages/DecisionPage.js');
const {ContributorsScreen} = require('../../pages/ContributorPages.js');
const {WorkflowPage} = require('../../../../../shared/playwright/pages/WorkflowPage.js');
const {GalleyManager} = require('../../../../../shared/playwright/pages/GalleysPages.js');
const {NativeXmlPage} = require('../../../../../shared/playwright/pages/ImportExportPages.js');
const {onPostgres} = require('../../../../../shared/playwright/support/database.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');

// Every `page` in this file is a visitor: no cookies, whatever the worker's
// auth cache holds (patterns.md parallel lesson 8).
test.use({storageState: {cookies: [], origins: []}});

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker + random. */
function makeTag(scenario, testInfo) {
    return `u15${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).replace(/[^a-z]/g, '').slice(0, 6)}`;
}

/**
 * Made-up search words: letters only, random per run, each starting with a
 * different letter, so no word is a prefix of another (a long-lived database
 * keeps earlier runs' content).
 */
function makeWords(count) {
    const initials = 'bdfgkmnprstvz';
    const letters = 'abcdefghijklmnopqrstuvwxyz';
    const words = [];
    for (let i = 0; i < count; i++) {
        let word = initials[i];
        for (let j = 0; j < 7; j++) {
            word += letters[Math.floor(Math.random() * letters.length)];
        }
        words.push(word);
    }
    return words;
}

const capitalize = (word) => word[0].toUpperCase() + word.slice(1);

/** The scratch server's Manager and submitting Author. */
function contextUsers(tag, {authorGivenName = 'Ada', authorFamilyName = 'Author'} = {}) {
    return [
        {
            username: `${tag}mg`,
            givenName: 'Mona',
            familyName: 'Manager',
            email: `${tag}mg@mail.test`,
            roles: ['manager'],
        },
        {
            username: `${tag}au`,
            givenName: authorGivenName,
            familyName: authorFamilyName,
            email: `${tag}au@mail.test`,
            roles: ['author'],
        },
    ];
}

/** A second author, for the preprints that are not the scenario's first. */
const otherAuthor = (tag) => ({
    username: `${tag}bu`,
    givenName: 'Bea',
    familyName: 'Other',
    email: `${tag}bu@mail.test`,
    roles: ['author'],
});

/** The scratch server's one section, with no abstract word limit (fn-s). */
const sectionsNamed = (title) => [{title, abbrev: 'PRE', wordCount: 0}];

/** Seed a scratch server at the path `tag`; `extra` adds or replaces context scenario keys. */
async function seedServer(opsApi, tag, extra = {}) {
    await opsApi.createContext({tag, sections: sectionsNamed('Preprints'), users: contextUsers(tag), ...extra});
}

/** An abstract that holds none of S13's words, nor "and". */
const PLAIN_ABSTRACT = 'A plain abstract about a regional periodical.';

/**
 * The date line of a result on a server (fn-f): downloads, then the two
 * dates. The template puts line breaks around the "-" divider, and a regex
 * expectation sees the raw text, so the divider's whitespace is tolerated.
 */
const DATE_LINE = /^\s*Downloads: 0\s*-\s*Submitted \d{4}-\d{2}-\d{2} - Posted \d{4}-\d{2}-\d{2}\s*$/;

/** The same line of a preprint with two posted versions. */
const DATE_LINE_TWO_VERSIONS =
    /^\s*Downloads: 0\s*-\s*Submitted \d{4}-\d{2}-\d{2} - Posted \d{4}-\d{2}-\d{2}\s*-\s*Versions: 2\s*$/;

/** The Native XML page's words on a server. */
const NATIVE_XML = {exportTab: 'Export Preprints', exportButton: 'Export Preprints', importResults: 'Import Results'};

/** The Manager's workflow panel, in a server's words. */
function workflowOn(page, tag, appContext) {
    return new WorkflowPage(page, tag, {appContext, labels: {publicationGroup: 'Preprint'}});
}

/** S14's files, each holding one word inside a paragraph, between spaces. */
const FILES = {
    Text: (word) => ({
        name: 'text.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(`Plain text with ${word} inside.\n`),
    }),
    HTML: (word) => ({
        name: 'page.html',
        mimeType: 'text/html',
        buffer: Buffer.from(
            `<!DOCTYPE html>\n<html>\n<head><title>File</title></head>\n<body>\n<p>A file with ${word} inside.</p>\n</body>\n</html>\n`
        ),
    }),
    XML: (word) => ({
        name: 'data.xml',
        mimeType: 'text/xml',
        buffer: Buffer.from(
            `<?xml version="1.0" encoding="UTF-8"?>\n<article>\n<p>XML with ${word} inside.</p>\n</article>\n`
        ),
    }),
    // One page that draws the word as uncompressed text; the campaign's PDF
    // fixtures hold none.
    PDF: (word) => {
        const drawn = `BT /F1 12 Tf 20 100 Td (Words ${word} here) Tj ET`;
        const objects = [
            '<</Type/Catalog/Pages 2 0 R>>',
            '<</Type/Pages/Kids[3 0 R]/Count 1>>',
            '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
            `<</Length ${drawn.length}>>stream\n${drawn}\nendstream`,
            '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
        ];
        const body = objects.map((object, i) => `${i + 1} 0 obj${object}endobj\n`).join('');
        return {
            name: 'paper.pdf',
            mimeType: 'application/pdf',
            buffer: Buffer.from(`%PDF-1.4\n${body}trailer<</Root 1 0 R>>\n%%EOF\n`),
        };
    },
};

/**
 * A visitor asks for a password reset on the server's "Forgot your
 * password?" page: the positive control of S1's mail read (A8).
 */
async function requestPasswordReset(page, contextPath, email) {
    await page.goto(`/index.php/${contextPath}/login/lostPassword`);
    const form = page.locator('form#lostPasswordForm');
    await form.locator('input#email').fill(email);
    await Promise.all([
        page.waitForResponse((r) => r.request().isNavigationRequest() && r.url().includes('/login/'), {timeout: 30_000}),
        form.getByRole('button', {name: 'Reset Password'}).click(),
    ]);
}

/**
 * Messages anywhere in the mail catcher carrying `marker`, a token unique
 * to this run (the scratch server's path, a searched word). Mailpit's `to:`
 * matches part of an address and every address holds "@", so this read
 * spans every recipient; the run-unique marker is its scope.
 */
function catcherCount(pkpMail, marker) {
    return pkpMail.count({to: '@', contains: marker});
}

test.describe('Search (U15)', () => {
    test('S1: Find a preprint by a word in its title', async ({page, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const [wordA, wordB] = makeWords(2);
        const titleA = `Notes on ${wordA}`;
        const titleB = `Notes on ${wordB}`;
        const users = contextUsers(tag);
        // The server's contact is a throwaway address too, so every address
        // the server could mail is this test's own (the mail read below).
        const contactEmail = `${tag}ct@mail.test`;
        await seedServer(opsApi, tag, {context: {contactEmail}, users});
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title: titleA,
            coverImage: {file: 'profile-image-400.png'},
            published: true,
        });
        await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: `${tag}au`,
            title: titleB,
            published: true,
        });
        runJobs();

        // From the server's home page, the header's "Search" link opens the
        // page "Search" with an empty box and no preprint listed: "No
        // Results" (Rules 1, 5).
        const search = new SearchPage(page, tag);
        await page.goto(`/index.php/${tag}`);
        await search.openFromHeader();
        await expect(search.queryBox()).toHaveValue('');
        await search.expectNoResults();

        // The box's hint and label (Fields "Search box"): the hint text
        // "Search" inside the empty box and no label beside it; a screen
        // reader reads out "Search preprints for" as its name.
        await expect(search.queryBox()).toBeVisible();
        await expect(search.queryBox()).toHaveAttribute('placeholder', 'Search');
        await expect(search.queryBox()).toHaveAccessibleName('Search preprints for');
        await expect(search.queryLabel()).toHaveText('Search preprints for');
        await search.expectLabelNotShown();

        // The word from one title lists exactly that preprint: title,
        // contributors with their role in brackets, date line, no galley
        // links, and its cover image (Rules 3, 6).
        await search.search(wordA);
        await search.expectOnlyResult(titleA);
        await expect(search.resultAuthors(titleA)).toHaveText('Ada Author (Author)');
        await expect(search.resultDetails(titleA)).toHaveText(DATE_LINE);
        await expect(search.resultGalleyLinks(titleA)).toHaveCount(0);
        await search.expectCoverDrawn(titleA);

        // Under the list: "1 - 1 of 1 items" and no page links, the list
        // being a single page (Rules 7, 8; S6 reads the links a two-page
        // list offers, the shape of this control).
        await expect(search.pagination()).toContainText('1 - 1 of 1 items');
        await expect(search.pageLinks()).toHaveCount(0);

        // The status line, above the results and for a screen reader alone
        // (Rule 7): "Found one item." on the single hit (the text OPS1 gets
        // wrong on a longer list is never read).
        await expect(search.statusLine()).toHaveText('Found one item.');
        await search.expectStatusLineNotShown();
        await expectPrecedes(search.statusLine(), search.result(titleA));

        // Control: the other preprint is absent from the list.
        await expect(search.result(titleB)).toHaveCount(0);

        // The title opens the preprint's landing page; Back returns to the
        // Search page with the word still in the box.
        await search.resultTitleLink(titleA).click();
        await expect(page.getByRole('heading', {name: titleA})).toBeVisible({timeout: 30_000});
        expect(page.url()).toContain(`/${tag}/preprint/view/${submissionId}`);
        await page.goBack();
        await search.expectOpen();
        await expect(search.queryBox()).toHaveValue(wordA);

        // The mail catcher holds no email from the searches (Side effects),
        // read whole and bounded by a positive control sent after them: a
        // password reset for the server's Manager, asked on its "Forgot
        // your password?" page (A8). Seeding sends no mail (Mail::fake).
        // Every address the server knows holds the control alone, and across
        // the whole catcher (every recipient) the control is the one message
        // naming this server, and none carries a searched word.
        await requestPasswordReset(page, tag, users[0].email);
        await pkpMail.find({to: users[0].email, subject: 'Password Reset Confirmation'});
        expect(await pkpMail.count({to: users[0].email}), 'the Manager holds the control alone').toBe(1);
        expect(await pkpMail.count({to: users[1].email}), 'no mail to the Author').toBe(0);
        expect(await pkpMail.count({to: contactEmail}), 'no mail to the contact').toBe(0);
        expect(await catcherCount(pkpMail, tag), 'one message in the catcher names the server').toBe(1);
        expect(await catcherCount(pkpMail, wordA), 'no message carries the searched word').toBe(0);
        expect(await catcherCount(pkpMail, wordB), "no message carries the other preprint's word").toBe(0);
    });

    test('S2: Abstract and contributor names are searched too', async ({page, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const [
            wordA, wordAbstract, wordFamily, wordFrench, wordB, wordC,
            wordKeyword, wordSubject, wordDiscipline, wordSection, wordSubtitle,
        ] = makeWords(11);
        const familyName = capitalize(wordFamily);
        const titleA = `The publications of children about ${wordA}`;
        // A result prints the subtitle after the title.
        const shownA = `${titleA} ${wordSubtitle}`;
        const abstractA = `An abstract about ${wordAbstract} and its measurement by ox cart in 2024.`;
        const titleB = `The ${wordB} study`;
        const titleC = `The ${wordC}-harbour survey`;
        // A server read in English and French; the default section renamed
        // to a made-up word, so every preprint sits in it (fn-s2).
        await seedServer(opsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
            sections: sectionsNamed(wordSection),
            users: [...contextUsers(tag, {authorFamilyName: familyName}), otherAuthor(tag)],
        });
        // Only the first preprint holds "and" (with "ox" and "2024"), only
        // the third "harbour" (fn-s2's seeded abstracts).
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title: {en: titleA, fr_CA: `Une étude sur les ${wordFrench}`},
            subtitle: wordSubtitle,
            abstract: abstractA,
            keywords: [wordKeyword],
            subjects: [wordSubject],
            disciplines: [wordDiscipline],
            published: true,
        });
        await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: `${tag}bu`,
            title: titleB,
            abstract: PLAIN_ABSTRACT,
            published: true,
        });
        await opsApi.createSubmission({
            tag: `${tag}c`,
            context: tag,
            submitter: `${tag}bu`,
            title: titleC,
            abstract: 'A short abstract on a coastal periodical.',
            published: true,
        });
        runJobs();

        // The visitor reads in English.
        const search = new SearchPage(page, tag, {locale: 'en'});
        await search.goto();

        /**
         * Exactly the first preprint is listed. Control: the second is absent
         * from every list but the "OU" one, the third from every list but
         * the hyphenated pair's.
         */
        const expectFirstOnly = async () => {
            await search.expectOnlyResult(shownA);
            await expect(search.result(titleB)).toHaveCount(0);
            await expect(search.result(titleC)).toHaveCount(0);
        };
        const expectFirstAlone = async (words) => {
            await search.search(words);
            await expectFirstOnly();
        };
        const expectNothing = async (words) => {
            await search.search(words);
            await search.expectNoResults();
        };

        // A word in the abstract (Rule 3), and the keyword in that result,
        // under the contributors and above the date line (Rule 6).
        await expectFirstAlone(wordAbstract);
        await expect(search.resultKeywords(shownA)).toHaveText([wordKeyword]);
        const layout = await search.resultLayout(shownA);
        if (!layout.authors || !layout.keywords || !layout.details) throw new Error('result part missing');
        expect(layout.keywords.top).toBeGreaterThanOrEqual(layout.authors.bottom);
        expect(layout.keywords.bottom).toBeLessThanOrEqual(layout.details.top);

        // A contributor's family name (Rule 3).
        await expectFirstAlone(wordFamily);
        await expect(search.resultAuthors(shownA)).toHaveText(`Ada ${familyName} (Author)`);

        // "By Author" (Fields, Rule 5): the name there with the search box
        // empty lists the first preprint and stays in its box; the second
        // preprint's title word beside it finds nothing, both boxes having
        // to be satisfied; without the name the same word lists the second.
        await search.queryBox().fill('');
        await search.authorBox().fill(wordFamily);
        await search.submit();
        await expectFirstOnly();
        await expect(search.queryBox()).toHaveValue('');
        await expect(search.authorBox()).toHaveValue(wordFamily);
        await expectNothing(wordB);
        await expect(search.authorBox()).toHaveValue(wordFamily);
        await search.authorBox().fill('');
        await search.submit();
        await search.expectOnlyResult(titleB);
        await expect(search.authorBox()).toHaveValue('');

        // Capitals (Rule 4); the French title's word with the site read in
        // English; the subtitle (Rule 3).
        await expectFirstAlone(wordA.toUpperCase());
        await expectFirstAlone(wordFrench);
        await expectFirstAlone(wordSubtitle);

        // Keyword, subject and discipline each find the preprint; its
        // section's name does not (Rule 3).
        await expectFirstAlone(wordKeyword);
        await expectFirstAlone(wordSubject);
        await expectFirstAlone(wordDiscipline);
        await expectNothing(wordSection);

        // Whole words (Rule 4): parts of "publications" and "children" find
        // nothing, the words themselves the preprint.
        await expectNothing('publi');
        await expectNothing('publication');
        await expectFirstAlone('publications');
        await expectNothing('child');
        await expectFirstAlone('children');

        // Part of a word (Rule 4).
        await expectFirstAlone('publi*');
        await expectNothing('p*');

        // Dropped words (Rule 4): every title holds "the", the first
        // preprint's abstract the other three.
        await expectNothing('the');
        await expectFirstAlone(`the ${wordA}`);
        await expectNothing('and');
        await expectNothing('ox');
        await expectNothing('2024');

        // Punctuation and syntax (Rule 4): a hyphen or a full stop between
        // two words asks for them in that order; the title has "children"
        // first, and the dropped "about" between the two is not counted.
        await expectFirstAlone(`"${wordA}"`);
        await expectFirstAlone(`${wordA} AND children`);
        await expectNothing(`${wordA}-children`);
        await expectNothing(`${wordA}.children`);
        await expectFirstAlone(`children-${wordA}`);

        // A hyphenated pair, as the third preprint's title holds it (Rule 4).
        await search.search(`${wordC}-harbour`);
        await search.expectOnlyResult(titleC);
        await expect(search.result(shownA)).toHaveCount(0);
        await expect(search.result(titleB)).toHaveCount(0);

        // Positive control of what was not found: the first preprint's page
        // carries its section's name (its breadcrumb ends in it) and the
        // abstract with "and", "ox" and "2024".
        await search.search(wordA);
        await search.resultTitleLink(shownA).click();
        await page.waitForURL(new RegExp(`/${tag}/(en/)?preprint/view/${submissionId}$`), {waitUntil: 'commit'});
        await expect(page.locator('.item.abstract')).toContainText(abstractA);
        await expect(page.locator('.cmp_breadcrumbs .current')).toHaveText(wordSection);

        // The site read in French (Rule 4): "les" is no dropped word, the
        // dropped ones being English; "OU" is the French "OR". The first
        // preprint's result carries its French title.
        const french = new SearchPage(page, tag, {locale: 'fr_CA'});
        await french.goto();
        await french.search('les');
        await expect(french.results()).toHaveCount(1);
        await expect(french.results()).toContainText(wordFrench);
        await french.search(`${wordA} OU ${wordB}`);
        await expect(french.results()).toHaveCount(2);
        await expect(french.results().filter({hasText: wordFrench})).toHaveCount(1);
        await expect(french.result(titleB)).toHaveCount(1);

        // Accents count on PostgreSQL (Rule 4): "étude" stands in the first
        // preprint's French title, "etude" nowhere.
        if (onPostgres) {
            await french.search('étude');
            await expect(french.results()).toHaveCount(1);
            await expect(french.results()).toContainText(wordFrench);
            await french.search('etude');
            await french.expectNoResults();
        }
    });

    test('S3: Nothing found', async ({page, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const [wordHit, wordNowhere] = makeWords(2);
        const title = `Notes on ${wordHit}`;
        await seedServer(opsApi, tag);
        await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title,
            published: true,
        });
        runJobs();

        const search = new SearchPage(page, tag);
        await search.goto();

        // Control: the preprint's own title word, searched the same way,
        // lists it.
        await search.search(wordHit);
        await search.expectOnlyResult(title);

        // A word that appears nowhere: an empty list and "No Results" (Rule 7).
        await search.search(wordNowhere);
        await search.expectNoResults();

        // An empty box, then three spaces: nothing is listed, "No Results"
        // each time (Rule 5).
        await search.search('');
        await search.expectNoResults();
        await search.search('   ');
        await search.expectNoResults();

        // Control again, after the empty searches.
        await search.search(wordHit);
        await search.expectOnlyResult(title);
    });

    test('S4: Only published preprints are found', async ({page, opsApi, asUser}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const [word] = makeWords(1);
        const publishedTitle = `Notes on ${word}`;
        const draftTitle = `Draft on ${word}`;
        await seedServer(opsApi, tag);
        await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title: publishedTitle,
            published: true,
        });
        await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: `${tag}au`,
            title: draftTitle,
            submitted: true,
            published: false,
        });
        runJobs();

        // A visitor: only the published preprint (Rule 2). Control: the
        // never-published submission with the same word is absent, bounded
        // by the published hit listed the same way.
        const visitorSearch = new SearchPage(page, tag);
        await visitorSearch.goto();
        await visitorSearch.search(word);
        await visitorSearch.expectOnlyResult(publishedTitle);
        await expect(visitorSearch.result(draftTitle)).toHaveCount(0);

        // The server's Preprint Server Manager, signed in: the same one
        // preprint (Rule 15). Control: still not the unpublished submission.
        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        const managerSearch = new SearchPage(managerPage, tag);
        await managerSearch.goto();
        await managerSearch.search(word);
        await managerSearch.expectOnlyResult(publishedTitle);
        await expect(managerSearch.result(draftTitle)).toHaveCount(0);
    });

    test('S5: Unposting removes, reposting restores @solo', async ({page, opsApi, asUser, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        // The title's word, the contributor's given and family names, and the
        // word that becomes the Preferred Public Name (nowhere else).
        const [word, givenWord, familyWord, preferredWord] = makeWords(4);
        const title = `Notes on ${word}`;
        const users = contextUsers(tag, {authorGivenName: capitalize(givenWord), authorFamilyName: capitalize(familyWord)});
        await seedServer(opsApi, tag, {users});
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title,
            published: true,
        });
        runJobs();

        // Before: the Manager, signed in, finds the preprint (the control for
        // every absence below).
        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        const managerSearch = new SearchPage(managerPage, tag);
        await managerSearch.goto();
        await managerSearch.search(word);
        await managerSearch.expectOnlyResult(title);

        // "Unpost" on the workflow's "Title & Abstract": a visitor searching
        // the word gets "No Results" with no queue run in between (Rule 12).
        // The jobs then run.
        const workflow = workflowOn(managerPage, tag, appContext);
        await workflow.gotoEditorial(submissionId);
        await workflow.selectPage('Title & Abstract');
        await workflow.unpublish('Unpost');
        await workflow.expectPublicationStatus('Unposted');
        const search = new SearchPage(page, tag);
        await search.goto();
        await search.search(word);
        await search.expectNoResults();
        runJobs();

        // A Preferred Public Name, while unposted: the preprint's one
        // contributor (the seeded submitter's entry) gets it in the
        // Contributors list's "Edit" window (U41's flow). The seeded entry
        // has no Country, which the window requires, so one is picked
        // (fn-s5).
        const contributors = new ContributorsScreen(managerPage);
        await contributors.openFromWorkflow();
        await expect(contributors.rows()).toHaveCount(1);
        const editPanel = await contributors.openEditPanel(capitalize(familyWord));
        await contributors.input('preferredPublicName', 'en').fill(capitalize(preferredWord));
        await contributors.input('country').selectOption({label: 'Canada'});
        await contributors.saveForm(editPanel);
        await expect(contributors.row(capitalize(preferredWord))).toHaveCount(1);

        // Posted again: before the jobs have run once more, the visitor's
        // search still reads "No Results"; once they have, it lists the
        // preprint (Rule 12).
        await workflow.selectPage('Title & Abstract');
        await postPreprint(managerPage);
        await search.search(word);
        await search.expectNoResults();
        runJobs();
        await search.search(word);
        await search.expectOnlyResult(title);

        // The contributor's three names each list the preprint (Rule 3).
        for (const name of [preferredWord, givenWord, familyWord]) {
            await search.search(name);
            await search.expectOnlyResult(title);
        }

        // Unposted and posted again with no run of the jobs in between:
        // listed at once (Rule 12). The read between the two shows that the
        // unpost took it out.
        await workflow.unpublish('Unpost');
        await workflow.expectPublicationStatus('Unposted');
        await search.search(word);
        await search.expectNoResults();
        await postPreprint(managerPage);
        await search.search(word);
        await search.expectOnlyResult(title);
    });

    test('S6: Paging through a long list', async ({page, opsApi}, testInfo) => {
        test.setTimeout(420_000); // 27 seeded preprints
        const tag = makeTag('s6', testInfo);
        const [word, familyWord] = makeWords(2);
        await seedServer(opsApi, tag, {users: contextUsers(tag, {authorFamilyName: capitalize(familyWord)})});
        // The first one seeded holds the word in its abstract too: equal
        // counts come newest first, so the oldest at the top shows that the
        // count decided (fn-s6).
        const titleOf = (i) => `Notes on ${word} part ${i}`;
        for (let i = 1; i <= 27; i++) {
            await opsApi.createSubmission({
                tag: `${tag}p${i}`,
                context: tag,
                submitter: `${tag}au`,
                title: titleOf(i),
                abstract: i === 1 ? `A plain abstract about ${word} once more.` : PLAIN_ABSTRACT,
                published: true,
            });
        }
        runJobs();

        // Page 1: 25 preprints, "1 - 25 of 27 items", links "2", ">" and
        // ">>"; Control: the current "1" is plain text, not a link (Rule 8).
        const search = new SearchPage(page, tag);
        await search.goto();
        await search.search(word);
        await expect(search.results()).toHaveCount(25);
        await expect(search.pagination()).toContainText('1 - 25 of 27 items');
        await expect(search.pageLink('2')).toBeVisible();
        await expect(search.pageLink('>')).toBeVisible();
        await expect(search.pageLink('>>')).toBeVisible();
        await expect(search.currentPageNumber(1)).toBeVisible();
        await expect(search.pageLink('1')).toHaveCount(0);
        await expect(search.pageLink('<')).toHaveCount(0);
        await expect(search.pageLink('<<')).toHaveCount(0);

        // The first result: the preprint that holds the word twice (Rule 11).
        await expect(search.results().first().getByRole('heading', {level: 3})).toHaveText(titleOf(1));

        // Page 2: the remaining 2, "26 - 27 of 27 items", links "<<", "<"
        // and "1"; the box still holds the word; Control: "2" as plain text.
        await search.gotoPage('2');
        await expect(search.results()).toHaveCount(2);
        await expect(search.pagination()).toContainText('26 - 27 of 27 items');
        await expect(search.pageLink('<<')).toBeVisible();
        await expect(search.pageLink('<')).toBeVisible();
        await expect(search.pageLink('1')).toBeVisible();
        await expect(search.currentPageNumber(2)).toBeVisible();
        await expect(search.pageLink('2')).toHaveCount(0);
        await expect(search.pageLink('>')).toHaveCount(0);
        await expect(search.pageLink('>>')).toHaveCount(0);
        await expect(search.queryBox()).toHaveValue(word);

        // Paging keeps the date filters and the author (Rule 8): "Published
        // After" the 1st of January of the current year (the preprints were
        // posted today, TZ=UTC) and the contributor's family name in "By
        // Author" keep all 27; page 2 still shows both, and the current
        // page's number stays plain text.
        const januaryFirst = {year: new Date().getFullYear(), month: 'Jan', day: 1};
        await search.setDate('dateFrom', januaryFirst);
        await search.authorBox().fill(familyWord);
        await search.submit();
        await expect(search.pagination()).toContainText('1 - 25 of 27 items');
        await expect(search.currentPageNumber(1)).toBeVisible();
        await search.gotoPage('2');
        await expect(search.pagination()).toContainText('26 - 27 of 27 items');
        await expect(search.currentPageNumber(2)).toBeVisible();
        await search.expectDate('dateFrom', januaryFirst);
        await expect(search.authorBox()).toHaveValue(familyWord);
        await expect(search.queryBox()).toHaveValue(word);
    });

    test('S7: Narrow by publication date', async ({page, opsApi, asUser, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const emptyTag = makeTag('s7e', testInfo);
        const [word] = makeWords(1);
        const titleFirst = `Notes on ${word} first day`;
        const titleFifteenth = `Notes on ${word} fifteenth day`;
        // The scratch server's Manager (contextUsers) moves a date later on.
        await seedServer(opsApi, tag);
        // A second scratch server on which no publication date has ever been
        // entered: nothing posted, no submission at all.
        await seedServer(opsApi, emptyTag);
        const {submissionId: firstId} = await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title: titleFirst,
            published: true,
            datePublished: '2024-06-01',
        });
        await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: `${tag}au`,
            title: titleFifteenth,
            published: true,
            datePublished: '2024-06-15',
        });
        runJobs();

        // Both listed, with their posted dates; the Year list offers 2024
        // (the control for the empty server's blank list below).
        const search = new SearchPage(page, tag);
        await search.goto();
        await search.search(word);
        await expect(search.result(titleFirst)).toHaveCount(1);
        await expect(search.result(titleFifteenth)).toHaveCount(1);
        await expect(search.results()).toHaveCount(2);
        await expect(search.resultDetails(titleFirst)).toContainText('Posted 2024-06-01');
        await expect(search.resultDetails(titleFifteenth)).toContainText('Posted 2024-06-15');
        await expect(search.yearOptions('dateFrom').filter({hasText: /^2024$/})).toHaveCount(1);

        // "Published After" the 10th (Year, Month and Day all chosen): only
        // the 15th's preprint, and the selects still show the 10th (Rule 9).
        const tenth = {year: 2024, month: 'Jun', day: 10};
        await search.setDate('dateFrom', tenth);
        await search.submit();
        await search.expectOnlyResult(titleFifteenth);
        await expect(search.result(titleFirst)).toHaveCount(0);
        await search.expectDate('dateFrom', tenth);
        await search.expectDateBlank('dateTo');
        await expect(search.queryBox()).toHaveValue(word);

        // "Published Before": Published After back to blank, "Published
        // Before" the 10th (all three parts): only the 1st's preprint.
        await search.clearDate('dateFrom');
        await search.setDate('dateTo', tenth);
        await search.submit();
        await search.expectOnlyResult(titleFirst);
        await expect(search.result(titleFifteenth)).toHaveCount(0);
        await search.expectDate('dateTo', tenth);
        await search.expectDateBlank('dateFrom');

        // The chosen day itself (Rule 9): both filters at the 15th list the
        // preprint of the 15th alone, each keeping the day chosen.
        const theFifteenth = {year: 2024, month: 'Jun', day: 15};
        await search.setDate('dateFrom', theFifteenth);
        await search.setDate('dateTo', theFifteenth);
        await search.submit();
        await search.expectOnlyResult(titleFifteenth);
        await expect(search.result(titleFirst)).toHaveCount(0);
        await search.expectDate('dateFrom', theFifteenth);
        await search.expectDate('dateTo', theFifteenth);

        // Empty box with a filter (Rule 5): the box cleared, both filters
        // left at the 15th: a date alone finds nothing.
        await search.search('');
        await search.expectNoResults();
        await expect(search.queryBox()).toHaveValue('');
        await search.expectDate('dateFrom', theFifteenth);
        await search.expectDate('dateTo', theFifteenth);

        // Month and Day without a Year (Rule 9): the word typed again,
        // "Published Before" blank, "Published After" at Jun / 10 with Year
        // left blank: both listed and the three selects go blank.
        await search.queryBox().fill(word);
        await search.clearDate('dateTo');
        await search.clearDate('dateFrom');
        await search.setDate('dateFrom', {month: 'Jun', day: 10});
        await search.submit();
        await expect(search.result(titleFirst)).toHaveCount(1);
        await expect(search.result(titleFifteenth)).toHaveCount(1);
        await expect(search.results()).toHaveCount(2);
        await search.expectDateBlank('dateFrom');
        await search.expectDateBlank('dateTo');

        // Control for the moved date below: "Published After" the 2nd, the
        // day after the first preprint's date, lists only the 15th's
        // preprint while that date stands.
        const second = {year: 2024, month: 'Jun', day: 2};
        await search.setDate('dateFrom', second);
        await search.submit();
        await search.expectOnlyResult(titleFifteenth);
        await expect(search.result(titleFirst)).toHaveCount(0);

        // The Manager moves a date: on the posted first preprint's "Preprint
        // entry" page, "Date Posted" set a week later, to the 8th, and saved,
        // without posting again: the page still offers "Unpost" and no
        // "Post", and opened afresh it shows the 8th.
        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        const workflow = workflowOn(managerPage, tag, appContext);
        const screen = new PublicationScreen(managerPage);
        const datePosted = screen.input('issueEntry', 'datePublished');
        await workflow.gotoEditorial(firstId);
        await workflow.selectPage('Preprint entry');
        await expect(datePosted).toHaveValue('2024-06-01', {timeout: 30_000});
        await saveDatePosted(screen, '2024-06-08');
        await managerPage.reload();
        await workflow.expectOpen(firstId);
        await workflow.selectPage('Preprint entry');
        await expect(datePosted).toHaveValue('2024-06-08', {timeout: 30_000});
        await workflow.expectPublicationStatus('Posted');
        await workflow.expectPublishingControls(['Unpost', 'Create New Version']);

        // The visitor, at once (Rules 9, 12): no runJobs() between the save
        // and these reads (the result line and the filters read the
        // publication's own date, fn-s7, so another serial worker's drain
        // cannot change them). The word alone: both listed, the first
        // preprint's line showing the 8th.
        await search.clearDate('dateFrom');
        await search.search(word);
        await expect(search.result(titleFirst)).toHaveCount(1);
        await expect(search.result(titleFifteenth)).toHaveCount(1);
        await expect(search.results()).toHaveCount(2);
        await expect(search.resultDetails(titleFirst)).toContainText('Posted 2024-06-08');
        await expect(search.resultDetails(titleFirst)).not.toContainText('Posted 2024-06-01');

        // "Published After" the 2nd (all three parts): both listed now.
        await search.setDate('dateFrom', second);
        await search.submit();
        await expect(search.result(titleFirst)).toHaveCount(1);
        await expect(search.result(titleFifteenth)).toHaveCount(1);
        await expect(search.results()).toHaveCount(2);
        await search.expectDate('dateFrom', second);

        // A server with nothing posted (Rule 9): the Year lists under both
        // filters offer only blank entries and the page reads "No Results".
        const emptySearch = new SearchPage(page, emptyTag);
        await emptySearch.goto();
        await emptySearch.expectYearListBlank('dateFrom');
        await emptySearch.expectYearListBlank('dateTo');
        await emptySearch.expectNoResults();
    });

    test('S10: Search from the archive header', async ({page, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const [word] = makeWords(1);
        const title = `Notes on ${word}`;
        const categoryPath = `${tag}cat`;
        const categoryName = 'Field Studies';
        // One top-level category (fn-s10: a scratch server created without
        // the key has none, so no category line).
        await seedServer(opsApi, tag, {
            categories: [{path: categoryPath, title: categoryName}],
        });
        await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title,
            published: true,
        });
        runJobs();

        const archive = new ArchiveHeaderSearch(page, tag);
        const search = new SearchPage(page, tag);

        // The home page's archive header (Fields "Preprint server: search
        // box", Rule 17): a grey panel holding an empty box, a "Search"
        // button, and the category's name as a link to its page. The box
        // shows no label and no hint text; a screen reader reads it out as
        // "Search Query", the name it is found by here.
        await archive.gotoHome();
        await expect(archive.panel()).toBeVisible();
        await expect(archive.queryBox()).toHaveAccessibleName('Search Query');
        await expect(archive.queryLabel()).toHaveCount(0);
        await expect(archive.queryNameText()).toHaveCount(0);
        await expect(archive.queryBox()).toBeVisible();
        await expect(archive.queryBox()).toHaveValue('');
        await expect(archive.queryBox()).not.toHaveAttribute('placeholder');
        await expect(archive.searchButton()).toBeVisible();
        await expect(archive.categoryLink(categoryName)).toBeVisible();
        await expect(archive.categoryLink(categoryName)).toHaveAttribute(
            'href',
            new RegExp(`/${tag}/preprints/category/${categoryPath}$`)
        );
        await expect(archive.categoryLinks()).toHaveCount(1);

        // Its layout: a grey background (the three channels equal, darker
        // than white); stacked: the button beside the box on the same line,
        // the category below both; each line centred in the panel (a few
        // pixels' tolerance for the category chip's trailing margin).
        const layout = await archive.panelLayout();
        const rgb = (layout.background.match(/\d+/g) || []).map(Number);
        expect(rgb.length).toBeGreaterThanOrEqual(3);
        expect(rgb[0]).toBe(rgb[1]);
        expect(rgb[1]).toBe(rgb[2]);
        expect(rgb[0]).toBeLessThan(255);
        expect(rgb[0]).toBeGreaterThan(128);
        const {panel, input, button, category} = layout;
        if (!input || !button || !category) throw new Error('archive header part missing');
        expect(button.left).toBeGreaterThanOrEqual(input.right - 1);
        expect(button.top).toBeLessThan(input.bottom);
        expect(button.bottom).toBeGreaterThan(input.top);
        expect(category.top).toBeGreaterThanOrEqual(Math.max(input.bottom, button.bottom));
        const tolerance = 10;
        expect(Math.abs((input.left + button.right) / 2 - panel.centre)).toBeLessThanOrEqual(tolerance);
        expect(Math.abs(category.centre - panel.centre)).toBeLessThanOrEqual(tolerance);

        // Its place: above the latest preprints (the section "Latest
        // preprints" listing the one preprint starts below the panel).
        await expect(archive.latestPreprints().getByRole('heading', {name: 'Latest preprints', exact: true})).toBeVisible();
        await expect(archive.latestPreprints().getByRole('link', {name: title, exact: true})).toBeVisible();
        const home = await archive.placement();
        if (!home.panel || !home.latest) throw new Error('home page part missing');
        expect(home.panel.bottom).toBeLessThanOrEqual(home.latest.top);

        // A search from the header: submitting opens the Search page with
        // the word in its box and the one preprint, its date line reading
        // "Downloads: 0 - Submitted {date} - Posted {date}" (Rule 17).
        await archive.search(word);
        await search.expectOpen();
        await expect(search.queryBox()).toHaveValue(word);
        await search.expectOnlyResult(title);
        await expect(search.resultDetails(title)).toHaveText(DATE_LINE);

        // Back to the home page with the browser's Back button: its archive
        // box holds the typed word (Rule 17).
        await archive.goBack();
        expect(new URL(page.url()).pathname).toBe(`/index.php/${tag}`);
        await expect(archive.latestPreprints()).toBeVisible();
        await expect(archive.queryBox()).toHaveValue(word);

        // The Archives page (`preprints`): the same box and button, right
        // under its heading and above its list, behave the same way.
        await archive.gotoPreprints();
        await expect(archive.preprintsHeading()).toBeVisible();
        await expect(archive.preprintsList().getByRole('link', {name: title, exact: true})).toBeVisible();
        const preprints = await archive.placement();
        if (!preprints.panel || !preprints.heading || !preprints.list) throw new Error('Preprints page part missing');
        expect(preprints.before).toMatch(/^h1\b/);
        expect(preprints.panel.top).toBeGreaterThanOrEqual(preprints.heading.bottom);
        expect(preprints.panel.bottom).toBeLessThanOrEqual(preprints.list.top);
        await expect(archive.queryBox()).toHaveValue('');
        await expect(archive.searchButton()).toBeVisible();
        await archive.search(word);
        await search.expectOpen();
        await expect(search.queryBox()).toHaveValue(word);
        await search.expectOnlyResult(title);
        await expect(search.resultDetails(title)).toHaveText(DATE_LINE);
        await archive.goBack();
        expect(new URL(page.url()).pathname).toBe(`/index.php/${tag}/preprints`);
        await expect(archive.preprintsHeading()).toBeVisible();
        await expect(archive.queryBox()).toHaveValue(word);

        // Control: the home page opened again by its address (not with the
        // browser's Back button): its archive box is empty (Rule 17), the
        // Back reads above holding the word being the reads it is set
        // against.
        await archive.gotoHome();
        await expect(archive.searchButton()).toBeVisible();
        await expect(archive.queryBox()).toHaveValue('');
    });

    test('S12: Unposted, declined, deleted: out of the results', async ({page, opsApi, asUser, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const [wordA, wordB] = makeWords(2);
        const titleA = `Notes on ${wordA}`;
        const titleB = `Notes on ${wordB}`;
        await seedServer(opsApi, tag);
        const {submissionId: idA} = await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title: titleA,
            published: true,
        });
        await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: `${tag}au`,
            title: titleB,
            published: true,
        });
        runJobs();

        // Before: the visitor finds the first preprint.
        const search = new SearchPage(page, tag);
        await search.goto();
        await search.search(wordA);
        await search.expectOnlyResult(titleA);

        // While posted: "Production", the workflow's one stage entry, offers
        // neither "Decline Submission" nor "Delete" (Rule 2), read once the
        // stage's own button is there. The same buttons are met below, once
        // the preprint is unposted (Control).
        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        const workflow = workflowOn(managerPage, tag, appContext);
        const removals = workflow.dialog().getByRole('button', {name: /^(Decline Submission|Delete)$/});
        await workflow.gotoEditorial(idA);
        expect(await workflow.stageLabels()).toEqual(['Production']);
        await workflow.selectStage('Production');
        await workflow.expectStatus('Submission published.');
        await expect(workflow.actionButton('Post the preprint')).toBeVisible({timeout: 30_000});
        await expect(removals).toHaveCount(0);

        // Unposted: the visitor's search reads "No Results" at once.
        await workflow.selectPage('Title & Abstract');
        await workflow.unpublish('Unpost');
        await workflow.expectPublicationStatus('Unposted');
        await search.search(wordA);
        await search.expectNoResults();

        // Declined with "Decline Submission" on "Production", nothing coming
        // before it on a server: still "No Results".
        await workflow.selectStage('Production');
        await expect(removals).toHaveText(['Decline Submission']);
        await workflow.actionButton('Decline Submission').click();
        const decision = new DecisionPage(managerPage);
        await decision.expectOpen('Decline Submission');
        await decision.completeAll();
        await workflow.expectOpen(idA);
        await workflow.expectStage('Declined');
        await search.search(wordA);
        await search.expectNoResults();

        // Control: the second preprint is listed after the decline.
        await search.search(wordB);
        await search.expectOnlyResult(titleB);

        // Deleted, the jobs having run first (A20): "No Results" for the
        // visitor and for the Manager. Control: the second preprint is
        // still listed, for both.
        runJobs();
        await workflow.selectStage('Production');
        await expect(removals).toHaveText(['Delete']);
        await workflow.deleteSubmission();
        const managerSearch = new SearchPage(managerPage, tag);
        await managerSearch.goto();
        for (const reader of [search, managerSearch]) {
            await reader.search(wordA);
            await reader.expectNoResults();
            await reader.search(wordB);
            await reader.expectOnlyResult(titleB);
        }
    });

    test('S13: Several words, operators and phrases', async ({page, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const study = 'A harbour study';
        const survey = 'A harbour survey';
        const valley = 'The valley survey';
        const children = 'The harbour children';
        const ofHarbour = 'The children of the harbour';
        await seedServer(opsApi, tag);
        for (const [i, title] of [study, survey, valley, children, ofHarbour].entries()) {
            await opsApi.createSubmission({
                tag: `${tag}p${i}`,
                context: tag,
                submitter: `${tag}au`,
                title,
                abstract: PLAIN_ABSTRACT,
                published: true,
            });
        }
        runJobs();

        const search = new SearchPage(page, tag);
        await search.goto();
        /** Exactly these preprints are listed, in any order (Rule 11), or "No Results" for none. */
        const expectFound = async (words, titles) => {
            await search.search(words);
            if (titles.length) await search.expectTitles(titles);
            else await search.expectNoResults();
        };

        // Two words: both have to be there (Rule 4).
        await expectFound('harbour study', [study]);
        await expectFound('harbour AND study', [study]);
        await expectFound('harbour +study', [study]);

        // "OR", in capitals and in small letters.
        await expectFound('study OR survey', [study, survey, valley]);
        await expectFound('study or survey', [study, survey, valley]);

        // "NOT" and "-"; "NOT" with nothing else finds nothing.
        await expectFound('harbour NOT survey', [study, children, ofHarbour]);
        await expectFound('harbour -survey', [study, children, ofHarbour]);
        await expectFound('NOT survey', []);

        // A word beside an "OR" pair: with no brackets it is required and the
        // pair is not.
        await expectFound('harbour study OR survey', [study, survey, children, ofHarbour]);
        await expectFound('harbour (study OR survey)', [study, survey]);

        // "NOT" beside an "OR" counts for nothing.
        await expectFound('harbour OR NOT survey', [study, survey, valley, children, ofHarbour]);
        await expectFound('harbour OR survey', [study, survey, valley, children, ofHarbour]);

        // A phrase, between straight quotation marks; between curly ones the
        // words are searched separately.
        await expectFound('"harbour children"', [children]);
        await expectFound('"children harbour"', [ofHarbour]);
        await expectFound('\u201Charbour children\u201D', [children, ofHarbour]);

        // Control: two words no title holds together, each of which finds its
        // own preprints alone.
        await expectFound('valley children', []);
        await expectFound('valley', [valley]);
        await expectFound('children', [children, ofHarbour]);
    });

    test("S14: Words in a preprint's files", async ({page, opsApi, asUser, appContext}, testInfo) => {
        test.setTimeout(240_000); // four uploads through the wizard
        const tag = makeTag('s14', testInfo);
        const [wordTitle, wordText, wordHtml, wordXml, wordPdf] = makeWords(5);
        const words = {Text: wordText, HTML: wordHtml, XML: wordXml, PDF: wordPdf};
        const title = `Notes on ${wordTitle}`;
        await seedServer(opsApi, tag);
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title,
            published: true,
            galleys: [
                {label: 'Text', file: 'not-an-image.txt'},
                {label: 'HTML', file: 'preprint.html'},
                {label: 'XML', file: 'not-an-image.txt'},
                {label: 'PDF', file: 'preprint.pdf'},
            ],
        });

        // The Manager gives each galley a file whose text holds a word of its
        // own, with "Change File" (fn-s14).
        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        const galleys = new GalleyManager(managerPage, workflowOn(managerPage, tag, appContext));
        await galleys.open(submissionId);
        await galleys.expectLabels(Object.keys(words));
        for (const [label, word] of Object.entries(words)) {
            await galleys.changeFile(label, FILES[label](word));
        }
        runJobs();

        // Plain text, HTML and XML: each file's word lists the preprint; the
        // PDF's finds nothing, no converter being set up (Rule 3).
        const search = new SearchPage(page, tag);
        await search.goto();
        for (const word of [wordText, wordHtml, wordXml]) {
            await search.search(word);
            await search.expectOnlyResult(title);
        }
        await search.search(wordPdf);
        await search.expectNoResults();

        // The HTML galley deleted: once the jobs have run its word finds
        // nothing (Rule 12).
        await galleys.deleteGalley('HTML');
        await galleys.expectLabels(['Text', 'XML', 'PDF']);
        runJobs();
        await search.search(wordHtml);
        await search.expectNoResults();

        // Control: the plain-text file's word and the title's word each
        // still list the preprint.
        for (const word of [wordText, wordTitle]) {
            await search.search(word);
            await search.expectOnlyResult(title);
        }
    });

    test('S15: Corrections, new versions and imports reach search @solo', async ({page, opsApi, asUser, appContext}, testInfo) => {
        test.setTimeout(240_000); // a posting, an export and an import, five queue drains
        const tag = makeTag('s15', testInfo);
        const [
            word1, word2, word3, wordFamily, wordKeyword, wordType, wordCoverage, wordAgency, wordExported, wordImported,
        ] = makeWords(10);
        const titleOf = (word) => `Notes on ${word}`;
        const exportedTitle = `Report on ${wordExported}`;
        const importedTitle = `Report on ${wordImported}`;
        await seedServer(opsApi, tag, {
            users: [...contextUsers(tag, {authorFamilyName: capitalize(wordFamily)}), otherAuthor(tag)],
            metadata: {type: 'enable', coverage: 'enable', agencies: 'enable'},
        });
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title: titleOf(word1),
            published: true,
        });
        await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: `${tag}bu`,
            title: exportedTitle,
            published: true,
        });
        runJobs();

        // The Native XML file: the second preprint's export with another word
        // in place of its title's (fn-s15).
        const managerPage = await (await asUser(`${tag}mg`)).newPage();
        const native = new NativeXmlPage(managerPage, tag, NATIVE_XML);
        const exported = await native.exportXml(exportedTitle);
        expect(exported).toContain(wordExported);
        const importFile = exported.split(wordExported).join(wordImported);

        const search = new SearchPage(page, tag);
        await search.goto();
        const expectListed = async (word, title) => {
            await search.search(word);
            await search.expectOnlyResult(title);
        };
        const expectNotFound = async (word) => {
            await search.search(word);
            await search.expectNoResults();
        };

        // Before.
        await expectListed(word1, titleOf(word1));
        await expectNotFound(wordImported);

        // A corrected title, saved without posting again: the result shows it
        // at once, the words follow once the jobs have run (Rule 12).
        const workflow = workflowOn(managerPage, tag, appContext);
        await workflow.gotoEditorial(submissionId);
        await workflow.selectPage('Title & Abstract');
        await workflow.saveTitle(titleOf(word2));
        await workflow.expectPublicationStatus('Posted');
        await expectListed(wordFamily, titleOf(word2));
        runJobs();
        await expectListed(word2, titleOf(word2));
        await expect(search.resultDetails(titleOf(word2))).toHaveText(DATE_LINE);
        await expectNotFound(word1);

        // New metadata: the keyword, the type and the coverage are searched,
        // the supporting agency is not (Rules 3, 12). Control for the agency:
        // its entry is there on the page opened again.
        await workflow.selectPage('Metadata');
        await workflow.saveMetadata({
            terms: {Keywords: wordKeyword, 'Supporting Agencies': wordAgency},
            boxes: {Type: wordType, Coverage: wordCoverage},
        });
        runJobs();
        for (const word of [wordKeyword, wordType, wordCoverage]) {
            await expectListed(word, titleOf(word2));
        }
        await expectNotFound(wordAgency);
        await managerPage.reload();
        await workflow.expectOpen(submissionId);
        await workflow.selectPage('Metadata');
        await expect(
            workflow.primaryColumn().getByRole('button', {name: `Remove ${wordAgency}`, exact: true})
        ).toBeVisible({timeout: 30_000});

        // A new version with a third word, posted (Rule 12); the result's
        // date line then ends in "Versions: 2" (Rule 6).
        await workflow.selectPage('Title & Abstract');
        await workflow.createNewVersion();
        await workflow.expectVersion(2);
        await workflow.expectVersionLoaded();
        await workflow.selectPage('Title & Abstract');
        await workflow.saveTitle(titleOf(word3));
        await postPreprint(managerPage);
        runJobs();
        await expectListed(word3, titleOf(word3));
        await expect(search.resultDetails(titleOf(word3))).toHaveText(DATE_LINE_TWO_VERSIONS);
        await expectNotFound(word2);

        // The new version unposted: the preprint is still listed, at once
        // under the older version's title, by its words once the jobs have
        // run (Rule 12).
        await workflow.unpublish('Unpost');
        await workflow.expectPublicationStatus('Unpublished');
        await expectListed(wordFamily, titleOf(word2));
        runJobs();
        await expectListed(word2, titleOf(word2));
        await expectNotFound(word3);

        // An import (Rule 12). Control: the family name still lists the first
        // preprint, and the imported preprint's word that one alone.
        await native.importXml(importFile, [importedTitle]);
        runJobs();
        await expectListed(wordImported, importedTitle);
        await expectListed(wordFamily, titleOf(word2));
    });
});
