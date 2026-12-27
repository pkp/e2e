// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/serial/U15-search.spec.js
 *
 * Search — the OMP suite of stable-3_5_0, read in press words per GLOSSARY
 * Part II: press, book/monograph, Press Manager, catalog page.
 * Spec: lines/stable-3_5_0/docs/specs/U15-search.md. One test per scenario a
 * press runs: S1 to S6, S7 as the absence check its Control describes (a
 * press has no date filters, OMP2), S11, and S12 to S15. S8 and S9 are a
 * journal's, S10 a preprint server's.
 *
 * Not covered, by register ID (the spec's Coverage section is the record
 * of everything else left out): A1, A3, A7, A8, A10, A13, A14, A15, A16,
 * A20, A24, OJS1, OJS3, OJS5, OPS1, OPS2, OPS3.
 *
 * By database (PRINCIPLES D8): S2's two accent steps run on PostgreSQL
 * alone, as the scenario says.
 *
 * Serial project, on purpose (PRINCIPLES A9, patterns.md parallel lesson
 * 7): publishing queues the index refresh (Rule 12) and the fleets run with
 * the job runner off, so every scenario that expects a hit seeds through the
 * scenario API and then drains the SHARED queue with `runJobs()`. S5 and S15
 * read the search before the jobs have run, which another test's drain
 * would spoil, so they carry `@solo` and run alone in the `omp-solo`
 * project.
 *
 * Isolation: every test mints its own scratch press (A1) and its own
 * made-up search words, letters only and all the same length (digits-only
 * words are dropped, Rule 4), so none is part of another and no earlier
 * run's content can match; S13's everyday words are searched on its own
 * press alone. The visitor is
 * the default `page` (no `user` option → no storage state); the Press
 * Manager comes from `asUser` on the scratch press's own manager. S1's
 * mail read is bounded by a positive control the visitor sends after the
 * searches (a "Forgot your password?" request for the scratch press's
 * manager) and scoped by this run's own markers: the press's addresses, its
 * path and the searched words, across every recipient. Other tests mail the
 * same catcher while S1 runs (the serial project has several workers, and
 * every fleet of the slot shares it), so a message that carries none of the
 * markers is theirs (fn-s1, A8).
 */
const {test, expect} = require('../../support/fixtures.js');
const {
    PressSearchPage,
    CatalogBookPage,
    FormatFiles,
    SENTENCES,
    recordStageDecision,
} = require('../../pages/SearchPages.js');
const {ContributorsScreen} = require('../../pages/ContributorPages.js');
const {PublishScreen} = require('../../pages/PublishSchedulePages.js');
const {NativeXmlPage} = require('../../../../../shared/playwright/pages/ImportExportPages.js');
const {onPostgres} = require('../../../../../shared/playwright/support/database.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');

/** Unique per-run tag: a single alphanumeric token carrying app + scenario. */
function makeTag(scenario, testInfo) {
    return `u15s${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).replace(/[^a-z]/g, '').slice(0, 6)}`;
}

/**
 * A made-up word: letters only, always nine letters (a fixed "zq" plus a
 * consonant-vowel run ending in a non-suffix consonant), so two words of a
 * run can never be a prefix or a stem of one another.
 */
function makeWord(used = new Set()) {
    const consonants = 'bdfghklmnprtvz';
    const vowels = 'aeiou';
    const pick = (letters) => letters[Math.floor(Math.random() * letters.length)];
    for (;;) {
        let word = 'zq';
        for (let i = 0; i < 3; i++) word += pick(consonants) + pick(vowels);
        word += pick('bdfgklmnprtv');
        if (!used.has(word)) {
            used.add(word);
            return word;
        }
    }
}

const capitalize = (word) => word[0].toUpperCase() + word.slice(1);

/** A throwaway account's address (scenarios.md `users[]` default). */
const emailOf = (username) => `${username}@mail.test`;

/** The press's long date format in a result ("September 2, 2026"); the div pads it with whitespace. */
const LONG_DATE = /^\s*(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}\s*$/;

/** A book's catalog page address (Rule 6). */
const CATALOG_BOOK = (tag) => new RegExp(`/${tag}/(en/)?catalog/book/\\d+`);

/**
 * A scratch press with its own Press Manager and one or more authors.
 * `context` adds keys to the context spec (a second locale for S2);
 * `extra` adds top-level context-scenario keys (`series[]`, S15's
 * `metadata`).
 * Returns the usernames.
 */
async function seedPress(ompApi, tag, authors = [{key: 'aut'}], context = {}, extra = {}) {
    const manager = `mgr${tag}`;
    const users = [{username: manager, roles: ['manager'], givenName: 'Mona', familyName: 'Managerson'}];
    const names = {};
    for (const author of authors) {
        const username = `${author.key}${tag}`;
        names[author.key] = username;
        users.push({
            username,
            roles: ['author'],
            givenName: author.givenName || 'Ada',
            familyName: author.familyName || 'Plainfield',
        });
    }
    await ompApi.createContext({tag, context: {name: `Scratch press ${tag}`, ...context}, users, ...extra});
    return {manager, ...names};
}

/**
 * A published book (or, with `published: false`, a submitted one). `title`
 * may be a locale map; `extra` adds submission keys (S2's term lists,
 * `series`, S14's `publicationFormats[]`).
 */
async function seedBook(ompApi, {tag, submitter, title, abstract, published = true, extra = {}}) {
    const {submissionId} = await ompApi.createSubmission({
        tag,
        context: tag,
        submitter,
        title,
        abstract: abstract || 'A plain abstract about the subject.',
        submitted: true,
        published,
        ...extra,
    });
    return submissionId;
}

/** The scratch press's own principal contact (S1's mail read covers it). */
const contactOf = (tag) => `${tag}pc@mail.test`;

/**
 * Messages anywhere in the mail catcher carrying `marker`, a token unique
 * to this run (the scratch press's path, a searched word). Mailpit's `to:`
 * matches part of an address, so `'@'` spans every recipient; read only
 * after a control mail has arrived (A8).
 */
function catcherCount(pkpMail, marker) {
    return pkpMail.count({to: '@', contains: marker});
}

/**
 * The visitor's "Forgot your password?" request for `email` on the Login
 * page's reset form: the mail positive control of S1, sent after the
 * searches, the same catcher read finding it.
 */
async function requestPasswordReset(page, email) {
    await page.goto('/index.php/index/en/login/lostPassword');
    await page.locator('input[name="email"]').fill(email);
    await page.getByRole('button', {name: /Reset password/i}).click();
}

/** A press's words on the Native XML tool: the export tab and button, the import's results tab. */
const NATIVE_XML = {exportTab: 'Export', exportButton: 'Export Submissions', importResults: 'Results'};

/**
 * The stage entries of a book published from Copyediting, top to bottom,
 * each with the status box it shows (Copyediting has none, but buttons).
 */
const STAGES = {
    Submission: 'The submission is currently in the Copyediting stage.',
    'Internal Review': 'The Internal Review stage has not yet been initiated.',
    'External Review': 'The External Review stage has not yet been initiated.',
    Copyediting: null,
    Production: 'The Production stage has not yet been initiated.',
};

/**
 * S14's four files, each holding one word inside a paragraph, between
 * spaces. The PDF draws its word as text; the campaign's PDF fixtures hold
 * none.
 */
const textFile = (name, word) => ({
    name,
    mimeType: 'text/plain',
    buffer: Buffer.from(`Plain text with ${word} inside.\n`),
});
const htmlFile = (name, word) => ({
    name,
    mimeType: 'text/html',
    buffer: Buffer.from(
        `<!DOCTYPE html>\n<html>\n<head><title>File</title></head>\n<body>\n<p>A file with ${word} inside.</p>\n</body>\n</html>\n`
    ),
});
const xmlFile = (name, word) => ({
    name,
    mimeType: 'text/xml',
    buffer: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8"?>\n<article>\n<p>XML with ${word} inside.</p>\n</article>\n`
    ),
});
const pdfFile = (name, word) => {
    const drawn = `BT /F1 12 Tf 20 100 Td (Words ${word} here) Tj ET`;
    return {
        name,
        mimeType: 'application/pdf',
        buffer: Buffer.from(
            [
                '%PDF-1.4',
                '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj',
                '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj',
                '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj',
                `4 0 obj<</Length ${drawn.length}>>stream\n${drawn}\nendstream endobj`,
                '5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj',
                'trailer<</Root 1 0 R>>',
                '%%EOF',
                '',
            ].join('\n')
        ),
    };
};

test.describe('Search — the press Search page', () => {
    test('S1: Find a book by a word in its title', async ({page, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('1', testInfo);
        const used = new Set();
        const wordA = makeWord(used);
        const wordB = makeWord(used);
        const titleA = `The ${wordA} expedition`;
        const titleB = `The ${wordB} chronicle`;
        // Its own principal contact, so every address the press could mail,
        // `admin` apart, is a throwaway one this test reads (the catcher is
        // shared).
        const {manager, aut} = await seedPress(
            ompApi,
            tag,
            [{key: 'aut', givenName: 'Zelda', familyName: 'Zorvakilen'}],
            {contactName: 'Paula Contact', contactEmail: contactOf(tag)}
        );
        await seedBook(ompApi, {tag, submitter: aut, title: titleA});
        await seedBook(ompApi, {tag, submitter: aut, title: titleB});
        runJobs();

        // The header's "Search" link: from the press's home page, the page
        // "Search" opens with an empty box and no book: "0 Titles" and no
        // sentence (Rules 1, 5).
        const search = new PressSearchPage(page, tag);
        await search.openFromHome();
        await expect(page).toHaveURL(new RegExp(`/${tag}/search$`));
        await search.expectBare();

        // A title word: exactly that book — title, contributors, published
        // date, no galley links (Rules 2, 3, 6).
        await search.submit(wordA);
        await search.expectOnly(titleA);
        const parts = PressSearchPage.parts(search.result(titleA));
        await expect(parts.titleLink).toHaveText(titleA);
        await expect(parts.author).toContainText('Zelda Zorvakilen (Author)');
        await expect(parts.date).toHaveText(LONG_DATE);
        await expect(parts.galleyLinks).toHaveCount(0);

        // Under the list: the line "1 - 1 of 1 items" and no page links, the
        // list being a single page; a press also shows its "1 Titles" count
        // above the list (Rules 7, 8). The status line is a journal's and a
        // server's; a press has none to read. Control for the absent links:
        // the pagination block itself is there, read by its items line.
        await expect(search.pagination).toContainText('1 - 1 of 1 items');
        await expect(search.pageLinks()).toHaveCount(0);
        await expect(search.countLine).toHaveText('1 Titles');

        // Control: the other book is absent from the list.
        await search.expectAbsent(titleB);

        // The title opens the book's catalog page; Back returns to the page
        // with the word still in the box.
        await parts.titleLink.click();
        await expect(page).toHaveURL(CATALOG_BOOK(tag));
        await expect(page.getByRole('heading', {level: 1, name: titleA})).toBeVisible();
        await page.goBack();
        await expect(search.heading).toBeVisible();
        await expect(search.box).toHaveValue(wordA);

        // The mail catcher holds no email from the searches (Side effects).
        // Positive control, which also bounds the wait: the visitor then
        // asks "Forgot your password?" for the press's manager, whose inbox
        // holds that one message, while the press's author and principal
        // contact have none. Seeding sends no mail (scenarios.md, the mail
        // fake), so only the test's own actions could write to them.
        await requestPasswordReset(page, emailOf(manager));
        await pkpMail.find({to: emailOf(manager), subject: 'Password Reset Confirmation'});
        expect(await pkpMail.count({to: emailOf(manager)}), 'the manager received the control alone').toBe(1);
        for (const address of [emailOf(aut), contactOf(tag)]) {
            expect(await pkpMail.count({to: address}), `no mail to ${address}`).toBe(0);
        }
        // The whole catcher, any recipient (`admin`, enrolled as a manager of
        // every scratch press, included): the one message naming this press's
        // path is the control, and none carries a searched word.
        expect(await catcherCount(pkpMail, tag), 'one message in the catcher names the press').toBe(1);
        expect(await catcherCount(pkpMail, wordA), 'no message carries the searched word').toBe(0);
        expect(await catcherCount(pkpMail, wordB), "no message carries the other book's word").toBe(0);
    });

    test('S2: Abstract and contributor names are searched too', async ({page, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('2', testInfo);
        const used = new Set();
        const wordA = makeWord(used);
        const wordB = makeWord(used);
        const wordC = makeWord(used);
        const wordAbstract = makeWord(used);
        const wordFamily = makeWord(used);
        const wordFrench = makeWord(used);
        const wordSubtitle = makeWord(used);
        const wordKeyword = makeWord(used);
        const wordSubject = makeWord(used);
        const wordDiscipline = makeWord(used);
        const wordSeries = makeWord(used);
        const seriesPath = 'scratchseries';
        const titleB = `The ${wordB} study`;
        const titleC = `The ${wordC}-harbour survey`;
        // A result and the catalog page print the subtitle after the title.
        const titleA = `The publications of children about ${wordA}`;
        const shownA = `${titleA}: ${wordSubtitle}`;
        const abstractA = `An abstract about ${wordAbstract} and its measurement by ox cart in 2024.`;
        // A press read in English and French, with one series whose name is a
        // made-up word (fn-s2).
        const {one, two, three} = await seedPress(
            ompApi,
            tag,
            [
                {key: 'one', givenName: 'Ada', familyName: capitalize(wordFamily)},
                {key: 'two', givenName: 'Sam', familyName: 'Smith'},
                {key: 'three', givenName: 'Lee', familyName: 'Jones'},
            ],
            {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
            {series: [{path: seriesPath, title: wordSeries}]}
        );
        // Only the first book holds "and" (with "ox" and "2024"); only the
        // third holds "harbour" (fn-s2's seeded abstracts).
        await seedBook(ompApi, {
            tag,
            submitter: one,
            title: {en: titleA, fr_CA: `Une étude sur les ${wordFrench}`},
            abstract: abstractA,
            extra: {
                subtitle: wordSubtitle,
                keywords: [wordKeyword],
                subjects: [wordSubject],
                disciplines: [wordDiscipline],
                series: seriesPath,
            },
        });
        await seedBook(ompApi, {tag, submitter: two, title: titleB, abstract: 'A plain abstract about a regional periodical.'});
        await seedBook(ompApi, {tag, submitter: three, title: titleC, abstract: 'A brief abstract on a coastal periodical.'});
        runJobs();

        const search = new PressSearchPage(page, tag, {locale: 'en'});
        /**
         * Exactly one book is listed. Control: the second book is absent
         * from every list but the "OU" one, the third from every list but
         * the hyphenated pair's.
         */
        const expectAlone = async (words, title) => {
            await search.search(words);
            await search.expectOnly(title);
            await search.expectAbsent(titleB);
            if (title !== titleC) await search.expectAbsent(titleC);
        };
        const expectFirstAlone = (words) => expectAlone(words, shownA);
        /** Nothing is listed: the not-found line. */
        const expectNothing = async (words) => {
            await search.search(words);
            await search.expectNone(words);
        };

        // A word in the abstract; a contributor's family name; capitals; the
        // French title's word with the site read in English (Rules 3, 4).
        await expectFirstAlone(wordAbstract);
        await expectFirstAlone(wordFamily);
        await expectFirstAlone(wordA.toUpperCase());
        await expectFirstAlone(wordFrench);

        // The subtitle is not searched on a press (Rule 3).
        await expectNothing(wordSubtitle);

        // Keyword, subject and discipline each find the book; its series'
        // name does not (Rule 3).
        await expectFirstAlone(wordKeyword);
        await expectFirstAlone(wordSubject);
        await expectFirstAlone(wordDiscipline);
        await expectNothing(wordSeries);

        // Positive control of what is not found, above and below: the book's
        // catalog page carries the subtitle, the series and the abstract
        // with "and", "ox" and "2024".
        await search.search(wordA);
        await PressSearchPage.parts(search.result(shownA)).titleLink.click();
        const book = new CatalogBookPage(page);
        await expect(page).toHaveURL(CATALOG_BOOK(tag));
        await expect(book.heading(shownA)).toBeVisible();
        await expect(book.abstract).toHaveText(abstractA);
        await expect(book.seriesLabel).toBeVisible();
        await expect(book.seriesLink(wordSeries)).toHaveAttribute('href', new RegExp(`/catalog/series/${seriesPath}$`));

        // Whole words (Rule 4): parts of "publications" and "children" find
        // nothing, the words themselves the book.
        await expectNothing('publi');
        await expectNothing('publication');
        await expectFirstAlone('publications');
        await expectNothing('child');
        await expectFirstAlone('children');

        // Part of a word (Rule 4).
        await expectFirstAlone('publi*');
        await expectNothing('p*');

        // Dropped words (Rule 4): every title holds "the", the first book's
        // abstract the other three.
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

        // A hyphenated pair, as the third book's title holds it (Rule 4).
        await expectAlone(`${wordC}-harbour`, titleC);

        // The site read in French (Rule 4): "les" is no dropped word, the
        // dropped ones being English; "OU" is the French "OR". The results
        // carry the French title where a book has one.
        const french = new PressSearchPage(page, tag, {locale: 'fr_CA'});
        await french.search('les');
        await expect(french.results).toHaveCount(1);
        await expect(french.results).toContainText(wordFrench);
        await french.search(`${wordA} OU ${wordB}`);
        await expect(french.results).toHaveCount(2);
        await expect(french.results.filter({hasText: wordFrench})).toHaveCount(1);
        await expect(french.result(titleB)).toHaveCount(1);
        await french.expectAbsent(titleC);

        // Accents count on PostgreSQL (Rule 4): "étude" stands in the first
        // book's French title, "etude" nowhere.
        if (onPostgres) {
            await french.search('étude');
            await expect(french.results).toHaveCount(1);
            await expect(french.results).toContainText(wordFrench);
            await french.search('etude');
            await expect(french.countLine).toBeVisible();
            await expect(french.results).toHaveCount(0);
        }
    });

    test('S3: Nothing found', async ({page, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('3', testInfo);
        const used = new Set();
        const wordA = makeWord(used);
        const wordNowhere = makeWord(used);
        const titleA = `The ${wordA} expedition`;
        const {aut} = await seedPress(ompApi, tag);
        await seedBook(ompApi, {tag, submitter: aut, title: titleA});
        runJobs();

        // A word that appears nowhere: the not-found sentence and "Search
        // again", which jumps to the search box (Rule 7, OMP2).
        const search = new PressSearchPage(page, tag);
        await search.search(wordNowhere);
        await search.expectNone(wordNowhere);
        await expect(search.searchAgainLink).toHaveAttribute('href', '#search-form');
        await search.searchAgain();
        await expect(search.box).toHaveValue(wordNowhere);

        // An empty box, then three spaces: each time nothing is listed, "0
        // Titles" with no sentence (Rule 5).
        await search.submit('');
        await search.expectBare();
        await search.submit('   ');
        await search.expectBare();

        // Control: the book's own title word, searched the same way, lists it.
        await search.submit(wordA);
        await search.expectOnly(titleA);
    });

    test('S4: Only published books are found', async ({page, asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('4', testInfo);
        const word = makeWord();
        const publishedTitle = `The ${word} expedition`;
        const unpublishedTitle = `Notes towards ${word}`;
        const {manager, aut} = await seedPress(ompApi, tag);
        await seedBook(ompApi, {tag, submitter: aut, title: publishedTitle});
        await seedBook(ompApi, {tag, submitter: aut, title: unpublishedTitle, published: false});
        runJobs();

        // A visitor: only the published book (Rule 2).
        const visitorSearch = new PressSearchPage(page, tag);
        await visitorSearch.search(word);
        await visitorSearch.expectOnly(publishedTitle);
        await expect(visitorSearch.countLine).toHaveText('1 Titles');

        // The Press Manager, signed in: the same one book (Rule 15).
        const managerPage = await (await asUser(manager)).newPage();
        const managerSearch = new PressSearchPage(managerPage, tag);
        await managerSearch.search(word);
        await managerSearch.expectOnly(publishedTitle);
        await expect(managerSearch.countLine).toHaveText('1 Titles');

        // Control: the submission still in the workflow is listed for
        // neither the visitor nor the Press Manager.
        await visitorSearch.expectAbsent(unpublishedTitle);
        await managerSearch.expectAbsent(unpublishedTitle);
    });

    test('S5: Unpublishing removes, republishing restores @solo', async ({page, asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('5', testInfo);
        const used = new Set();
        const word = makeWord(used);
        const givenName = capitalize(makeWord(used));
        const familyName = capitalize(makeWord(used));
        const preferredName = capitalize(makeWord(used));
        const title = `The ${word} expedition`;
        // One contributor: the seeded submitter's own entry, its two names
        // standing nowhere else on the press (fn-s5).
        const {manager, aut} = await seedPress(ompApi, tag, [{key: 'aut', givenName, familyName}]);
        const submissionId = await seedBook(ompApi, {tag, submitter: aut, title});
        runJobs();

        // Before: the Press Manager sees it listed.
        const managerPage = await (await asUser(manager)).newPage();
        const managerSearch = new PressSearchPage(managerPage, tag);
        await managerSearch.search(word);
        await managerSearch.expectOnly(title);

        // "Unpublish": a visitor's search reads the not-found line without
        // any wait (Rule 12). The jobs then run.
        const workflow = new PublishScreen(managerPage, tag, {appContext});
        await workflow.gotoEditorial(submissionId);
        await workflow.selectPage('Title & Abstract');
        await workflow.unpublish();
        await workflow.expectPublicationStatus('Unscheduled');
        const visitorSearch = new PressSearchPage(page, tag);
        await visitorSearch.search(word);
        await visitorSearch.expectNone(word);
        runJobs();

        // A Preferred Public Name, while unpublished (U41). The submitter's
        // own entry has no Country, which the window requires.
        await workflow.selectPage('Contributors');
        const contributors = new ContributorsScreen(managerPage);
        const edit = await contributors.openRowEdit(`${givenName} ${familyName}`);
        await contributors.fillPersonFields(edit, {preferred: preferredName, country: 'Canada'});
        await contributors.savePanel(edit);

        // Published again. Before the jobs have run once more, the visitor's
        // search still reads the not-found line; once they have, the same
        // search lists the book (Control).
        await workflow.selectPage('Title & Abstract');
        await workflow.publish();
        await visitorSearch.search(word);
        await visitorSearch.expectNone(word);
        runJobs();
        await visitorSearch.search(word);
        await visitorSearch.expectOnly(title);

        // The contributor's three names each list the book (Rule 3).
        for (const name of [preferredName, givenName, familyName]) {
            await visitorSearch.search(name);
            await visitorSearch.expectOnly(title);
        }

        // Unpublished and published again with no run of the jobs in
        // between: the visitor's search lists it at once (Rule 12).
        await workflow.unpublish();
        await workflow.expectPublicationStatus('Unscheduled');
        await workflow.publish();
        await visitorSearch.search(word);
        await visitorSearch.expectOnly(title);
    });

    test('S6: Paging through a long list', async ({page, ompApi}, testInfo) => {
        test.setTimeout(420_000); // 27 seeded books
        const tag = makeTag('6', testInfo);
        const word = makeWord();
        const {aut} = await seedPress(ompApi, tag, [
            {key: 'aut', givenName: 'Ada', familyName: capitalize(makeWord(new Set([word])))},
        ]);
        // The first one seeded holds the word in its abstract too: equal
        // counts come newest first, so the oldest at the top shows that the
        // count decided (fn-s6).
        const titleOf = (i) => `Volume ${i} of the ${word} series`;
        for (let i = 1; i <= 27; i++) {
            const abstract = i === 1 ? `A plain abstract about ${word} and its subject.` : undefined;
            await seedBook(ompApi, {tag, submitter: aut, title: titleOf(i), abstract});
        }
        runJobs();

        // Page 1: 25 books, "1 - 25 of 27 items", links "2", ">" and ">>"
        // (Rule 8). Control: the current "1" is plain text, not a link.
        const search = new PressSearchPage(page, tag);
        await search.search(word);
        await expect(search.countLine).toHaveText('27 Titles');
        await expect(search.statusLine).toContainText(SENTENCES.many(27, word));
        await expect(search.results).toHaveCount(25);
        await expect(search.pagination).toContainText('1 - 25 of 27 items');
        await expect(search.pageLink('2')).toBeVisible();
        await expect(search.pageLink('>')).toBeVisible();
        await expect(search.pageLink('>>')).toBeVisible();
        await expect(search.currentPageNumber()).toHaveText('1');
        await expect(search.pageLink('1')).toHaveCount(0);
        await expect(search.pageLink('<')).toHaveCount(0);
        await expect(search.pageLink('<<')).toHaveCount(0);

        // The first result: the book that holds the word twice (Rule 11).
        await expect(search.results.first().getByRole('heading', {level: 2})).toHaveText(titleOf(1));

        // Page 2: the remaining 2, "26 - 27 of 27 items", "<<", "<" and "1";
        // the box still holds the word. Control: "2" is plain text now.
        // (The date-filter step is a journal's and a server's, {OJS OPS}.)
        await search.gotoPage('2');
        await expect(search.results).toHaveCount(2);
        await expect(search.pagination).toContainText('26 - 27 of 27 items');
        await expect(search.pageLink('<<')).toBeVisible();
        await expect(search.pageLink('<')).toBeVisible();
        await expect(search.pageLink('1')).toBeVisible();
        await expect(search.currentPageNumber()).toHaveText('2');
        await expect(search.pageLink('2')).toHaveCount(0);
        await expect(search.pageLink('>')).toHaveCount(0);
        await expect(search.pageLink('>>')).toHaveCount(0);
        await expect(search.box).toHaveValue(word);
    });

    test('S7: Narrow by publication date — absent on a press', async ({page, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('7', testInfo);
        const word = makeWord();
        const title = `The ${word} expedition`;
        const {aut} = await seedPress(ompApi, tag);
        await seedBook(ompApi, {tag, submitter: aut, title});
        runJobs();

        // Control (the scenario's own, a press having no date filters): the
        // bare page shows no "Advanced filters", no "Published After/Before",
        // no date selects; only the box and "Search" at its foot (OMP2, M4).
        const search = new PressSearchPage(page, tag);
        await search.goto();
        await expect(search.box).toBeVisible();
        await expect(search.searchButton).toBeVisible();
        expect(await search.formIsBelowHeading()).toBe(true);
        await expect(search.advancedFilters).toHaveCount(0);
        await expect(search.dateLegends).toHaveCount(0);
        await expect(search.dateSelects).toHaveCount(0);
        await expect(page.locator('.page_search').getByText(/^(Year|Month|Day)$/)).toHaveCount(0);

        // Positive control: the same box and button run a search that finds
        // the book, and the results page carries no filters either.
        await search.submit(word);
        await search.expectOnly(title);
        await expect(search.advancedFilters).toHaveCount(0);
        await expect(search.dateLegends).toHaveCount(0);
        await expect(search.dateSelects).toHaveCount(0);
    });

    test("S11: The press's Search page", async ({page, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('11', testInfo);
        const word = makeWord();
        const title = `The ${word} expedition`;
        const {aut} = await seedPress(
            ompApi,
            tag,
            [{key: 'aut', givenName: 'Zelda', familyName: 'Zorvakilen'}],
            {},
            {series: [{path: 'scratchseries', title: 'Scratch series'}]}
        );
        await seedBook(ompApi, {
            tag,
            submitter: aut,
            title,
            extra: {series: 'scratchseries', seriesPosition: 'Volume 7'},
        });
        runJobs();

        // The header's "Search" link: the heading, "0 Titles" and right under
        // it a box and a "Search" button. Control: no list before any word is
        // typed, and no Advanced filters.
        const search = new PressSearchPage(page, tag);
        await search.openFromHome();
        await search.expectBare();
        await expect(search.searchButton).toBeVisible();
        expect(await search.formIsBelowCount()).toBe(true);
        await expect(search.advancedFilters).toHaveCount(0);
        await expect(search.dateSelects).toHaveCount(0);

        // The box's name: no label and no hint text on the page, "Search
        // Query" to a screen reader (Fields "Press: search box").
        await expect(search.box).toHaveAccessibleName('Search Query');
        await expect(search.form.locator('label')).toHaveCount(0);
        await expect(search.form.getByText('Search Query')).toHaveCount(0);
        expect((await search.box.getAttribute('placeholder')) || '').toBe('');

        // The word: "1 Titles", the one-title sentence with "Search again",
        // and the book with a default cover, its position in the series, its
        // title, contributors and date (Rules 6, 7).
        await search.submit(word);
        await expect(search.countLine).toHaveText('1 Titles');
        await expect(search.statusLine).toHaveText(`${SENTENCES.one(word)} Search again`);
        await expect(search.searchAgainLink).toBeVisible();
        await search.expectOnly(title);
        const parts = PressSearchPage.parts(search.result(title));
        await expect(parts.cover).toBeVisible();
        await expect(parts.cover).toHaveAttribute('src', /\/book-default_t\.png$/);
        await expect.poll(() => parts.cover.evaluate((img) => img.naturalWidth), 'the picture is drawn').toBeGreaterThan(0);
        await expect(parts.seriesPosition).toHaveText('Volume 7');
        await expect(parts.titleLink).toHaveText(title);
        await expect(parts.author).toContainText('Zelda Zorvakilen (Author)');
        await expect(parts.date).toHaveText(LONG_DATE);
        expect(await search.formIsBelowResults()).toBe(true);
        await expect(search.advancedFilters).toHaveCount(0);
        await expect(search.dateSelects).toHaveCount(0);

        // The title opens the book's catalog page.
        await parts.titleLink.click();
        await expect(page).toHaveURL(CATALOG_BOOK(tag));
        await expect(page.getByRole('heading', {level: 1, name: title})).toBeVisible();

        // Back on the results, "Search again" jumps to the box, which still
        // holds the word; the filters are absent throughout.
        await page.goBack();
        await expect(search.statusLine).toBeVisible();
        await search.searchAgain();
        await expect(search.box).toHaveValue(word);
        await expect(search.advancedFilters).toHaveCount(0);
    });

    test('S12: Unpublished, declined, deleted: out of the results', async ({page, asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('12', testInfo);
        const used = new Set();
        const wordA = makeWord(used);
        const wordB = makeWord(used);
        const titleA = `The ${wordA} expedition`;
        const titleB = `The ${wordB} chronicle`;
        const {manager, aut} = await seedPress(ompApi, tag);
        // A seed with no decisions is published from Copyediting (fn-s).
        const idA = await seedBook(ompApi, {tag, submitter: aut, title: titleA});
        await seedBook(ompApi, {tag, submitter: aut, title: titleB});
        runJobs();

        // Before: the visitor finds the first book.
        const visitorSearch = new PressSearchPage(page, tag);
        await visitorSearch.search(wordA);
        await visitorSearch.expectOnly(titleA);

        // While published: no stage entry offers "Decline Submission" or
        // "Delete" (Rule 2). Each entry is read once its status box shows, and
        // "Copyediting" once its own buttons do; the same buttons are met
        // below, once the book is unpublished (Control).
        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new PublishScreen(managerPage, tag, {appContext});
        const removals = workflow.dialog().getByRole('button', {name: /^(Decline Submission|Delete)$/});
        await workflow.gotoEditorial(idA);
        for (const [stage, status] of Object.entries(STAGES)) {
            await workflow.selectStage(stage);
            if (status) {
                await workflow.expectStatus(status);
            } else {
                await expect(workflow.actionItems().getByRole('button')).toHaveText([
                    'Send To Production',
                    'Cancel Copyediting',
                ]);
            }
            await expect(removals, `"${stage}" offers neither`).toHaveCount(0);
        }

        // Unpublished: the visitor's search reads the not-found line at once.
        await workflow.selectPage('Title & Abstract');
        await workflow.unpublish();
        await workflow.expectPublicationStatus('Unscheduled');
        await visitorSearch.search(wordA);
        await visitorSearch.expectNone(wordA);

        // Declined: "Cancel Copyediting" takes the book back to Submission,
        // where "Decline Submission" is (U24, U25). The search is as before;
        // the second book, by its word, is listed (Control).
        await workflow.selectStage('Copyediting');
        await recordStageDecision(workflow, 'Cancel Copyediting', 'Sent Back from Copyediting');
        await workflow.gotoEditorial(idA);
        await workflow.selectStage('Submission');
        await expect(removals).toHaveText(['Decline Submission']);
        await recordStageDecision(workflow, 'Decline Submission', 'Submission Declined');
        await workflow.gotoEditorial(idA);
        await expect(workflow.header()).toContainText('Declined');
        await visitorSearch.search(wordA);
        await visitorSearch.expectNone(wordA);
        await visitorSearch.search(wordB);
        await visitorSearch.expectOnly(titleB);

        // Deleted, the jobs having run first (A20): the search reads the
        // not-found line for the visitor and the Press Manager; the second
        // book is still listed (Control).
        runJobs();
        await workflow.selectStage('Submission');
        await expect(removals).toHaveText(['Delete']);
        await workflow.deleteSubmission();
        const managerSearch = new PressSearchPage(managerPage, tag);
        for (const search of [visitorSearch, managerSearch]) {
            await search.search(wordA);
            await search.expectNone(wordA);
            await search.search(wordB);
            await search.expectOnly(titleB);
        }
    });

    test('S13: Several words, operators and phrases', async ({page, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('13', testInfo);
        const study = 'A harbour study';
        const survey = 'A harbour survey';
        const valley = 'The valley survey';
        const children = 'The harbour children';
        const ofHarbour = 'The children of the harbour';
        const {aut} = await seedPress(ompApi, tag);
        for (const title of [study, survey, valley, children, ofHarbour]) {
            await seedBook(ompApi, {
                tag,
                submitter: aut,
                title,
                abstract: 'A plain abstract about a regional periodical.',
            });
        }
        runJobs();

        const search = new PressSearchPage(page, tag);
        /** Exactly these books are listed, in any order (Rule 11), or the not-found line for none. */
        const expectFound = async (words, titles) => {
            await search.search(words);
            if (titles.length) await search.expectTitles(titles);
            else await search.expectNone(words);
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
        // own books alone.
        await expectFound('valley children', []);
        await expectFound('valley', [valley]);
        await expectFound('children', [children, ofHarbour]);
    });

    test("S14: Words in a book's files", async ({page, asUser, ompApi, appContext}, testInfo) => {
        test.setTimeout(240_000); // five uploads through the format grid
        const tag = makeTag('14', testInfo);
        const used = new Set();
        const wordTitle = makeWord(used);
        const wordText = makeWord(used);
        const wordHtml = makeWord(used);
        const wordXml = makeWord(used);
        const wordPdf = makeWord(used);
        const wordSecond = makeWord(used);
        const title = `The ${wordTitle} expedition`;
        const {manager, aut} = await seedPress(ompApi, tag);
        // Four formats, approved and available; their files, each with a word
        // of its own, are the test's and are uploaded on the screen (fn-s14).
        const submissionId = await seedBook(ompApi, {
            tag,
            submitter: aut,
            title,
            extra: {publicationFormats: ['Text', 'Web', 'Data', 'Print'].map((name) => ({name}))},
        });
        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new PublishScreen(managerPage, tag, {appContext});
        await workflow.gotoEditorial(submissionId);
        await workflow.selectPage('Publication Formats');
        const files = new FormatFiles(workflow);
        await files.addFile('Text', textFile('first.txt', wordText));
        await files.addFile('Web', htmlFile('page.html', wordHtml));
        await files.addFile('Data', xmlFile('data.xml', wordXml));
        await files.addFile('Print', pdfFile('paper.pdf', wordPdf));
        runJobs();

        // Plain text, HTML and XML: each file's word lists the book (Rule 3).
        const search = new PressSearchPage(page, tag);
        for (const word of [wordText, wordHtml, wordXml]) {
            await search.search(word);
            await search.expectOnly(title);
        }

        // PDF: its word finds nothing, the site having no converter for it.
        // Control: the book's catalog page offers all four formats, the PDF's
        // too.
        await search.search(wordPdf);
        await search.expectNone(wordPdf);
        await search.search(wordTitle);
        await PressSearchPage.parts(search.result(title)).titleLink.click();
        const book = new CatalogBookPage(page);
        await expect(book.heading(title)).toBeVisible();
        await expect(book.formatLinks).toHaveCount(4);
        await expect(book.formatLinks.filter({hasText: 'Print'})).toHaveCount(1);

        // "Change File" on the plain-text format adds a second file: once the
        // jobs have run, the second file's word and the first's both list the
        // book (Rule 12). Control: so does the title's word.
        await search.search(wordSecond);
        await search.expectNone(wordSecond);
        await files.addFile('Text', textFile('second.txt', wordSecond));
        await files.expectFiles('Text', ['first.txt', 'second.txt']);
        runJobs();
        for (const word of [wordSecond, wordText, wordTitle]) {
            await search.search(word);
            await search.expectOnly(title);
        }
    });

    test('S15: Corrections, new versions and imports reach search @solo', async ({page, asUser, ompApi, appContext}, testInfo) => {
        test.setTimeout(240_000); // two publishings, an export and an import
        const tag = makeTag('15', testInfo);
        const used = new Set();
        const word1 = makeWord(used);
        const word2 = makeWord(used);
        const word3 = makeWord(used);
        const wordFamily = makeWord(used);
        const wordKeyword = makeWord(used);
        const wordType = makeWord(used);
        const wordCoverage = makeWord(used);
        const wordAgency = makeWord(used);
        const wordExported = makeWord(used);
        const wordImported = makeWord(used);
        const titleOf = (word) => `The ${word} expedition`;
        const exportedTitle = `The ${wordExported} chronicle`;
        const importedTitle = `The ${wordImported} chronicle`;
        const {manager, aut, exp} = await seedPress(
            ompApi,
            tag,
            [
                {key: 'aut', givenName: 'Ada', familyName: capitalize(wordFamily)},
                {key: 'exp', givenName: 'Sam', familyName: 'Smith'},
            ],
            {},
            {metadata: {type: 'enable', coverage: 'enable', agencies: 'enable'}}
        );
        const submissionId = await seedBook(ompApi, {tag, submitter: aut, title: titleOf(word1)});
        await seedBook(ompApi, {tag, submitter: exp, title: exportedTitle});
        runJobs();

        const managerPage = await (await asUser(manager)).newPage();
        const search = new PressSearchPage(page, tag);
        const expectListed = async (word, title) => {
            await search.search(word);
            await search.expectOnly(title);
        };
        const expectNotFound = async (word) => {
            await search.search(word);
            await search.expectNone(word);
        };

        // The Native XML file: the second book's export with another word in
        // place of its title's (fn-s15).
        const native = new NativeXmlPage(managerPage, tag, NATIVE_XML);
        const exported = await native.exportXml(exportedTitle);
        expect(exported).toContain(wordExported);
        const importFile = exported.split(wordExported).join(wordImported);

        // Before.
        await expectListed(word1, titleOf(word1));
        await expectNotFound(wordImported);

        // A corrected title, saved without republishing: the result shows it
        // at once, the words follow once the jobs have run (Rule 12).
        const workflow = new PublishScreen(managerPage, tag, {appContext});
        await workflow.gotoEditorial(submissionId);
        await workflow.selectPage('Title & Abstract');
        await workflow.saveTitle(titleOf(word2));
        await expectListed(wordFamily, titleOf(word2));
        runJobs();
        await expectListed(word2, titleOf(word2));
        await expectNotFound(word1);

        // New metadata: the keyword, the type and the coverage are searched,
        // the supporting agency is not (Rules 3, 12). Control for the agency:
        // its entry is there on the page once it is opened again.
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
        await workflow.reopenPage('Metadata');
        await expect(
            workflow.primaryColumn().getByRole('button', {name: `Remove ${wordAgency}`, exact: true})
        ).toBeVisible({timeout: 30_000});

        // A new version with a third word, published (Rule 12).
        // The new version lands the panel on the stage the book is in.
        await workflow.createNewVersion();
        await workflow.expectStageHeading('Copyediting');
        await workflow.selectPage('Title & Abstract');
        await workflow.expectVersion(2);
        await workflow.expectVersionLoaded();
        await workflow.saveTitle(titleOf(word3));
        await workflow.publish();
        runJobs();
        await expectListed(word3, titleOf(word3));
        await expectNotFound(word2);

        // The new version unpublished: the book is still listed, at once
        // under the older version's title, by its words once the jobs have run
        // (Rule 12).
        await workflow.unpublish();
        await workflow.expectPublicationStatus('Unpublished');
        await expectListed(wordFamily, titleOf(word2));
        runJobs();
        await expectListed(word2, titleOf(word2));
        await expectNotFound(word3);

        // An import (Rule 12). Control: the family name still lists the first
        // book, and the imported book's word that one alone.
        await native.importXml(importFile, [importedTitle]);
        runJobs();
        await expectListed(wordImported, importedTitle);
        await expectListed(wordFamily, titleOf(word2));
    });
});
