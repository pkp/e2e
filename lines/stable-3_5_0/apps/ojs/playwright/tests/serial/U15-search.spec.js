// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/serial/U15-search.spec.js
 *
 * Search — the OJS suite of stable-3_5_0, one test per scenario the app
 * runs: the common scenarios 1–7 and 12–15 and the journal-specific 8 and 9
 * (10 is OPS-only, 11 OMP-only).
 * Spec: lines/stable-3_5_0/docs/specs/U15-search.md
 *
 * Why serial: the search index is refreshed by a queued job and the fleets
 * run with the job runner off, so every scenario that expects a hit
 * publishes through the scenario API and then drains the queue with
 * runJobs(), which pops the SHARED queue and is only safe in the serial
 * project (patterns.md parallel lesson 7). S5 and S15 read a search before
 * the jobs have run, or replace what a waiting job would read, so another
 * test's drain would change what they see: they carry `@solo`.
 *
 * Deliberately NOT covered (the spec's Findings register; a 🐞 is never
 * asserted as the contract, a ❓ is parked, not a gap): A1 🐞, A3 🐞, A7 ❓,
 * A8 ❓, A10 ❓, A13 🐞, A14 ❓, A15 ❓, A16 ❓, A20 ❓, A24 🐞, OJS1 🐞,
 * OJS5 ❓. The spec's Coverage section records the rest.
 *
 * Seeding: scenario endpoints only, on scratch journals with throwaway
 * users; publicknowledge is never touched. The made-up search words are
 * letters-only, random per run and equal in length (so none is a stem or
 * prefix of another and nothing from an earlier run on this long-lived
 * database can match); S13's everyday words are searched inside its own
 * scratch journal alone. An article published without `decisions` rests in
 * Copyediting and sits in the journal's current issue. Every absence claim
 * is paired with a positive control taken the same way (PRINCIPLES M4). The
 * default `page` carries no storage state, so it is the visitor of every
 * scenario; signed-in actors come from `asUser`. Mailpit is one shared
 * instance, so S1's mail read covers this scratch journal's throwaway
 * addresses and the whole catcher by the journal's path and the searched
 * words, bounded by a password reset asked for the manager after the
 * searches. S14's four files are made by the test and uploaded with "Change
 * File"; its PDF really holds the searched word as text. S15 exports an
 * article, changes its title's word in the file and imports that. The suite
 * runs with TZ=UTC, the PHP servers' clock ("this year" in S6 and S8). S2's
 * accents are read on PostgreSQL only (`onPostgres`, PRINCIPLES D8): the
 * spec states no other database's answer.
 */
const {test, expect} = require('../../support/fixtures.js');
const {
    SearchPage,
    setPublishingMode,
    DOES_NOT_PUBLISH_TEXT,
} = require('../../pages/SearchPages.js');
const {PublishScreen, IssuesScreen} = require('../../pages/PublishSchedulePages.js');
const {ContributorsPanel} = require('../../pages/ContributorPages.js');
const {LostPasswordPage} = require('../../pages/LoginSessionsPages.js');
const {DecisionPage} = require('../../pages/ReviewStagePages.js');
const {WorkflowPage} = require('../../../../../shared/playwright/pages/WorkflowPage.js');
const {GalleyManager} = require('../../../../../shared/playwright/pages/GalleysPages.js');
const {NativeXmlPage} = require('../../../../../shared/playwright/pages/ImportExportPages.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');
const {onPostgres} = require('../../../../../shared/playwright/support/database.js');

/** Unique per-run tag: single alphanumeric token carrying feature, scenario, app and worker. */
function makeTag(scenario, testInfo) {
    return `u15${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * A made-up, letters-only, pronounceable word: four consonant-vowel pairs
 * and a closing consonant (nine letters; the closing letters avoid the
 * English stemmer's suffix endings). Equal length keeps two words from
 * being prefixes of each other.
 */
function makeWord() {
    const pick = (s) => s[Math.floor(Math.random() * s.length)];
    let word = '';
    for (let i = 0; i < 4; i++) {
        word += pick('bcfklmnprtvz') + pick('aeiou');
    }
    return word + pick('kmnptv');
}

/** `n` distinct made-up words. */
function makeWords(n) {
    const words = new Set();
    while (words.size < n) {
        words.add(makeWord());
    }
    return [...words];
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** A seeded user's email (scenarios.md: `<username>@mail.test`). */
const emailOf = (username) => `${username}@mail.test`;

/**
 * Messages anywhere in the mail catcher carrying `marker`, a token unique
 * to this run (the scratch journal's path, a searched word). Mailpit's
 * `to:` matches part of an address, so `'@'` spans every recipient; read
 * only after a control mail has arrived (A8).
 */
function catcherCount(pkpMail, marker) {
    return pkpMail.count({to: '@', contains: marker});
}

/** The subject of the password-reset mail S1 takes as its positive control. */
const RESET_SUBJECT = 'Password Reset Confirmation';

/** The Native XML page's words on a journal. */
const NATIVE_XML_LABELS = {
    exportTab: 'Export Articles',
    exportButton: 'Export Articles',
    importResults: 'Import Results',
};

/** An abstract that holds none of S13's words. */
const PLAIN_ABSTRACT = 'A plain abstract about a regional periodical.';

/** Open a submission's workflow on its "Title & Abstract". */
async function openTitlePage(screen, submissionId) {
    await screen.gotoEditorial(submissionId);
    await screen.selectPage('Title & Abstract');
}

/** Publish the version shown, which has its issue already, into that published issue. */
async function publishAgain(screen, label = 'Schedule For Publication') {
    await screen.pressPublishDirect(label);
    await screen.confirmPublishing('Publish');
    await screen.expectPublicationStatus('Published');
}

/** A small PDF whose one page holds `text` as uncompressed text. */
function pdfHolding(text) {
    const stream = `BT /F1 12 Tf 20 100 Td (${text}) Tj ET`;
    const objects = [
        '<</Type/Catalog/Pages 2 0 R>>',
        '<</Type/Pages/Kids[3 0 R]/Count 1>>',
        '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
        `<</Length ${stream.length}>>stream\n${stream}\nendstream`,
        '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
    ];
    const body = objects.map((o, i) => `${i + 1} 0 obj${o}endobj\n`).join('');
    return Buffer.from(`%PDF-1.4\n${body}trailer<</Root 1 0 R>>\n%%EOF\n`);
}

/** A scratch journal's own principal contact (S1's mail read covers it). */
const contactOf = (tag) => `${tag}pc@mail.test`;

/**
 * Seed a scratch journal with a manager and the given author users, each
 * `{username, givenName, familyName}`; `context` adds keys to the context
 * spec (a name, the locales); `keys` adds top-level context scenario keys
 * (`sections`, `issues`, `publishingMode`).
 */
async function seedJournal(ojsApi, tag, {name, context = {}, authors, extraUsers = [], keys = {}}) {
    const contextSpec = {...(name ? {name} : {}), ...context};
    return ojsApi.createContext({
        tag,
        ...keys,
        context: Object.keys(contextSpec).length ? contextSpec : undefined,
        users: [
            {username: `mgr${tag}`, roles: ['manager'], givenName: 'Mona', familyName: 'Managerson'},
            ...authors.map((a) => ({
                username: a.username,
                roles: ['author'],
                givenName: a.givenName,
                familyName: a.familyName,
            })),
            ...extraUsers,
        ],
    });
}

test.describe('Search (queue-drained index)', () => {
    test('S1: Find an article by a word in its title', async ({page, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const [wordA, wordB] = makeWords(2);
        const author = `aut${tag}`;
        const manager = `mgr${tag}`;
        await seedJournal(ojsApi, tag, {
            // Its own principal contact, so every address the journal could
            // mail is a throwaway one this test reads (Mailpit is shared).
            context: {contactName: 'Paula Contact', contactEmail: contactOf(tag)},
            authors: [{username: author, givenName: 'Ada', familyName: 'Authorson'}],
        });
        const titleA = `The ${wordA} study`;
        const titleB = `Notes on ${wordB}`;
        const {submissionId: idA} = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: titleA, published: true,
            coverImage: {file: 'profile-image-400.png'},
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: titleB, published: true,
        });
        runJobs();

        // From the journal's home page, the header's "Search" opens the page
        // with an empty box and no article listed (Rules 1, 5).
        const search = new SearchPage(page, tag);
        await search.gotoJournalHome();
        await expect(search.headerSearchLink()).toHaveCount(1);
        await search.openFromHeader();
        await expect(search.queryBox()).toHaveValue('');
        await expect(search.headerSearchLink()).toHaveCount(0); // absent on the Search page itself

        await search.expectNoResults();

        // The empty box shows the hint text "Search" and no label beside it;
        // its label is there for a screen reader alone and is its accessible
        // name.
        await expect(search.queryBox()).toHaveAttribute('placeholder', 'Search');
        await search.expectLabelNotShown();
        await expect(search.queryLabel()).toHaveText('Search articles for');
        await expect(search.queryBox()).toHaveAccessibleName('Search articles for');

        // The title word finds exactly that article: title, contributors,
        // published date, no galley links.
        await search.search(wordA);
        const result = await search.expectOnlyResult(titleA);
        await expect(result.locator('.meta .authors')).toHaveText('Ada Authorson (Author)');
        await expect(result.locator('.meta .published')).toHaveText(/^\s*\d{4}-\d{2}-\d{2}\s*$/);
        await expect(result.locator('.galleys_links')).toHaveCount(0);

        // The result shows the article's cover image (Rule 6).
        await search.expectCoverDrawn(result);

        // Under the list: "1 - 1 of 1 items" and no page links (a single
        // page; S6 reads the links a two-page list offers, the control's
        // shape).
        await expect(search.pagination()).toContainText('1 - 1 of 1 items');
        await expect(search.pageLinks()).toHaveCount(0);

        // The status line only a screen reader shows (Rule 7), read from
        // the element's text.
        await expect(search.statusLine()).toHaveText('Found one item.');

        // Control: the other article is absent from the list.
        await expect(search.resultByTitle(titleB)).toHaveCount(0);

        // The title opens the landing page; Back returns to the page with
        // the word still in the box.
        await search.openResult(result, titleA);
        await expect(page).toHaveURL(new RegExp(`/${tag}/article/view/${idA}\\b`));
        await page.goBack();
        await search.expectOpen();
        await expect(search.queryBox()).toHaveValue(wordA);

        // The mail catcher holds no email from the searches (Side effects),
        // read whole: every address of this scratch journal (its Journal
        // Manager, its author, its principal contact), bounded by a positive
        // control sent after the searches, a password reset the visitor asks
        // for the Journal Manager, whose inbox then holds that one message.
        // Seeding sends no mail (Mail::fake), so only the test's own actions
        // could have written to these addresses.
        const reset = new LostPasswordPage(page);
        await reset.gotoContext(tag);
        await reset.request(emailOf(manager));
        await pkpMail.find({to: emailOf(manager), subject: RESET_SUBJECT});
        expect(await pkpMail.count({to: emailOf(manager)}), 'the manager received the control alone').toBe(1);
        for (const address of [emailOf(author), contactOf(tag)]) {
            expect(await pkpMail.count({to: address}), `no mail to ${address}`).toBe(0);
        }
        // The whole catcher, any recipient (`admin`, enrolled as a manager of
        // every scratch journal, included): the one message naming this
        // journal's path is the control, and none carries a searched word.
        expect(await catcherCount(pkpMail, tag), 'one message in the catcher names the journal').toBe(1);
        expect(await catcherCount(pkpMail, wordA), 'no message carries the searched word').toBe(0);
        expect(await catcherCount(pkpMail, wordB), "no message carries the other article's word").toBe(0);
    });

    test('S2: Abstract and contributor names are searched too', async ({page, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const [
            titleWord, frenchWord, subtitleWord, abstractWord, keyword, subject, discipline, nameWord, sectionName,
            controlWord, hyphenWord,
        ] = makeWords(11);
        const familyName = capitalize(nameWord);
        const authorA = `auta${tag}`;
        const authorB = `autb${tag}`;
        // French beside English for reading and for submissions, so the
        // first article's title can carry a French version; the journal's
        // default section, which every article sits in, renamed to a made-up
        // word (fn-s2: the first `sections[]` entry renames it).
        await seedJournal(ojsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
            keys: {sections: [{title: {en: sectionName}, abbrev: 'ART'}]},
            authors: [
                {username: authorA, givenName: 'Zelda', familyName},
                {username: authorB, givenName: 'Sam', familyName: 'Smith'},
            ],
        });
        // Only the first article holds "and", "ox", "2024" and "children",
        // only the third "harbour" (fn-s2).
        const titleA = `The publications of children about ${titleWord}`;
        const titleAFrench = `Une étude sur les ${frenchWord}`;
        const titleB = `The ${controlWord} study`;
        const titleC = `The ${hyphenWord}-harbour survey`;
        const {submissionId: idA} = await ojsApi.createSubmission({
            tag, context: tag, submitter: authorA,
            title: {en: titleA, fr_CA: titleAFrench},
            published: true,
            subtitle: `Notes from ${subtitleWord}`,
            abstract: `An abstract about ${abstractWord} and its measurement by ox cart in 2024.`,
            keywords: [keyword],
            subjects: [subject],
            disciplines: [discipline],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: authorB, title: titleB, published: true,
            abstract: PLAIN_ABSTRACT,
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: authorB, title: titleC, published: true,
            abstract: PLAIN_ABSTRACT,
        });
        runJobs();

        const search = new SearchPage(page, tag);
        await search.goto();

        // Exactly the one article: the list holds one result, so the others
        // are absent from it (Control: the second from every list but the
        // "OU" one, the third from every list but the hyphenated pair's).
        const lists = async (words, title) => {
            await search.search(words);
            return search.expectOnlyResult(title);
        };
        const listsFirst = (words) => lists(words, titleA);
        const listsNothing = async (words) => {
            await search.search(words);
            await search.expectNoResults();
        };

        // A word that appears only in the abstract.
        await listsFirst(abstractWord);

        // A contributor's made-up family name.
        const byName = await listsFirst(familyName);
        await expect(byName.locator('.meta .authors')).toHaveText(`Zelda ${familyName} (Author)`);

        // "By Author" alone finds the first article and keeps the name; with
        // the second article's title word in the search box as well, nothing
        // satisfies both boxes; "By Author" emptied, that word lists the
        // second article (the control; Fields, Rule 5).
        await search.queryBox().fill('');
        await search.authorBox().fill(familyName);
        await search.submit();
        await search.expectOnlyResult(titleA);
        await expect(search.authorBox()).toHaveValue(familyName);
        await expect(search.queryBox()).toHaveValue('');
        await listsNothing(controlWord);
        await expect(search.authorBox()).toHaveValue(familyName);
        await search.authorBox().fill('');
        await lists(controlWord, titleB);
        await expect(search.authorBox()).toHaveValue('');

        // The title word typed all in capitals.
        await listsFirst(titleWord.toUpperCase());

        // The French title's word, the site read in English, and the
        // subtitle's word (Rule 3).
        await listsFirst(frenchWord);
        await listsFirst(subtitleWord);

        // Keyword, subject and discipline each list the article; the
        // section's name finds nothing (Rule 3), although the article's own
        // page shows it (the control: the seed holds it).
        for (const word of [keyword, subject, discipline]) {
            await listsFirst(word);
        }
        await listsNothing(sectionName);
        await page.goto(`/index.php/${tag}/en/article/view/${idA}`);
        await expect(page.locator('.obj_article_details')).toContainText(sectionName);
        await search.goto();

        // Whole words (Rule 4): a fragment and a singular find nothing, the
        // word itself does.
        await listsNothing('publi');
        await listsNothing('publication');
        await listsFirst('publications');
        await listsNothing('child');
        await listsFirst('children');

        // Part of a word: an asterisk needs two letters beside it (Rule 4).
        await listsFirst('publi*');
        await listsNothing('p*');

        // Dropped words (Rule 4): alone they find nothing, beside the title
        // word they change nothing.
        await listsNothing('the');
        await listsFirst(`the ${titleWord}`);
        for (const word of ['and', 'ox', '2024']) {
            await listsNothing(word);
        }

        // Punctuation and syntax (Rule 4): quotation marks and "AND" change
        // nothing; words joined by a hyphen or a full stop must stand in
        // that order, dropped words between them ("about") not counted.
        await listsFirst(`"${titleWord}"`);
        await listsFirst(`${titleWord} AND children`);
        await listsNothing(`${titleWord}-children`);
        await listsNothing(`${titleWord}.children`);
        await listsFirst(`children-${titleWord}`);

        // A hyphenated pair as the third article's title holds it.
        await lists(`${hyphenWord}-harbour`, titleC);

        // The site read in French (Rule 4): "les" is searched like any other
        // word, and "OU" is the French "OR": both articles, not the third.
        const french = new SearchPage(page, tag, {locale: 'fr_CA'});
        await french.goto();
        await french.search('les');
        await french.expectOnlyResult(titleAFrench);
        await french.search(`${titleWord} OU ${controlWord}`);
        await expect(french.results()).toHaveCount(2);
        await expect(french.resultByTitle(titleAFrench)).toHaveCount(1);
        await expect(french.resultByTitle(titleB)).toHaveCount(1);

        // Accents (Rule 4), stated for a site on PostgreSQL alone.
        if (onPostgres) {
            await french.search('étude');
            await french.expectOnlyResult(titleAFrench);
            await french.search('etude');
            await french.expectNoResults();
        }
    });

    test('S3: Nothing found', async ({page, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const [word, nowhereWord] = makeWords(2);
        const author = `aut${tag}`;
        await seedJournal(ojsApi, tag, {
            authors: [{username: author, givenName: 'Ada', familyName: 'Authorson'}],
        });
        const title = `The ${word} study`;
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title, published: true,
        });
        runJobs();

        const search = new SearchPage(page, tag);
        await search.goto();

        // Control: the article's own title word, searched the same way,
        // lists it.
        await search.search(word);
        await search.expectOnlyResult(title);

        // A word that appears nowhere: empty list, "No Results".
        await search.search(nowhereWord);
        await search.expectNoResults();
        await expect(search.pagination()).toHaveCount(0);
        await expect(search.queryBox()).toHaveValue(nowhereWord);

        // An empty box, then three spaces: nothing is listed (Rule 5).
        for (const blank of ['', '   ']) {
            await search.search(blank);
            await search.expectNoResults();
            await expect(search.pagination()).toHaveCount(0);
        }

        // Control, taken again after the blank searches.
        await search.search(word);
        await search.expectOnlyResult(title);
    });

    test('S4: Only published articles are found', async ({page, asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const [word] = makeWords(1);
        const author = `aut${tag}`;
        const manager = `mgr${tag}`;
        await seedJournal(ojsApi, tag, {
            authors: [{username: author, givenName: 'Ada', familyName: 'Authorson'}],
        });
        const publishedTitle = `The ${word} study`;
        const unpublishedTitle = `Another ${word} manuscript`;
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: publishedTitle, published: true,
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: unpublishedTitle,
            submitted: true, published: false,
        });
        runJobs();

        // A visitor: only the published article (Control: the unpublished
        // submission absent).
        const visitorSearch = new SearchPage(page, tag);
        await visitorSearch.goto();
        await visitorSearch.search(word);
        await visitorSearch.expectOnlyResult(publishedTitle);
        await expect(visitorSearch.resultByTitle(unpublishedTitle)).toHaveCount(0);

        // The Journal Manager, signed in: the same one article, still not
        // the unpublished submission (Rule 15; Control).
        const managerPage = await (await asUser(manager)).newPage();
        const managerSearch = new SearchPage(managerPage, tag);
        await managerSearch.goto();
        await managerSearch.search(word);
        await managerSearch.expectOnlyResult(publishedTitle);
        await expect(managerSearch.resultByTitle(unpublishedTitle)).toHaveCount(0);
    });

    test('S5: Unpublishing removes, republishing restores @solo', async ({page, asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000); // three publish cycles and an issue's, each with its queue drain
        const tag = makeTag('s5', testInfo);
        // The title's word, the contributor's given and family names, and the
        // word that becomes the Preferred Public Name (nowhere else).
        const [word, givenWord, familyWord, preferredWord] = makeWords(4);
        const author = `aut${tag}`;
        const manager = `mgr${tag}`;
        // One published issue holding the article, whose one contributor is
        // the seeded submitter's own entry (fn-s5).
        const issue = {volume: 1, number: 1, year: 2026};
        const issueName = 'Vol. 1 No. 1 (2026)';
        await seedJournal(ojsApi, tag, {
            authors: [{username: author, givenName: capitalize(givenWord), familyName: capitalize(familyWord)}],
            keys: {issues: [{...issue, published: true}]},
        });
        const title = `Notes on ${word}`;
        const {submissionId} = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title, published: true, issue,
        });
        runJobs();

        // Before: the Journal Manager, signed in, finds the article (the
        // control for every absence below).
        const managerPage = await (await asUser(manager)).newPage();
        const managerSearch = new SearchPage(managerPage, tag);
        await managerSearch.goto();
        await managerSearch.search(word);
        await managerSearch.expectOnlyResult(title);

        // "Unpublish" from the workflow's Publication area: a visitor's
        // search reads "No Results" at once, no queue run. Then the jobs run.
        const screen = new PublishScreen(managerPage, tag, {appContext});
        await openTitlePage(screen, submissionId);
        await screen.unpublish();
        const search = new SearchPage(page, tag);
        await search.goto();
        await search.search(word);
        await search.expectNoResults();
        runJobs();

        // A Preferred Public Name, while unpublished: the Contributors list ›
        // "Edit" on the one contributor. The seeded entry has no Country,
        // which the window requires, so one is picked (fn-s5).
        await screen.selectPage('Contributors');
        const contributors = new ContributorsPanel(managerPage);
        await expect(contributors.rows()).toHaveCount(1);
        const edit = await contributors.openEdit(capitalize(familyWord));
        await contributors.fillPerson(edit, {preferred: capitalize(preferredWord), country: 'Canada'});
        await contributors.savePanel(edit);

        // Published again: before the jobs run the visitor's search still
        // reads "No Results"; once they have, it lists the article (Rule 12).
        await publishAgain(screen);
        await search.search(word);
        await search.expectNoResults();
        runJobs();
        await search.search(word);
        const listed = await search.expectOnlyResult(title);
        const landingUrl = (await search.titleLink(listed).getAttribute('href')) || '';
        expect(landingUrl).toMatch(new RegExp(`/${tag}/article/view/${submissionId}$`));

        // The contributor's three names each list the article (Rule 3).
        for (const name of [preferredWord, givenWord, familyWord]) {
            await search.search(name);
            await search.expectOnlyResult(title);
        }

        // Unpublished and published again with no run of the jobs between
        // them: listed at once (Rule 12).
        await openTitlePage(screen, submissionId);
        await screen.unpublish();
        await search.search(word);
        await search.expectNoResults();
        await publishAgain(screen);
        await search.search(word);
        await search.expectOnlyResult(title);

        // The issue unpublished ("Unpublish Issue" on Issues › "Back
        // Issues"): "No Results" at once, and the landing page answers a
        // page-not-found error (Rule 12, Side effects). Then the jobs run.
        const issues = new IssuesScreen(managerPage, tag);
        await issues.unpublish(issueName);
        await search.search(word);
        await search.expectNoResults();
        const gone = await page.goto(landingUrl);
        expect(gone?.status()).toBe(404);
        await expect(page.getByRole('heading', {name: '404 Not Found'})).toBeVisible();
        runJobs();

        // The issue published again ("Publish Issue" on "Future Issues"):
        // still "No Results" until the jobs have run; then the article is
        // listed and its landing page opens again.
        await issues.publish(issueName);
        await search.goto();
        await search.search(word);
        await search.expectNoResults();
        runJobs();
        await search.search(word);
        const back = await search.expectOnlyResult(title);
        await search.openResult(back, title);
        await expect(page).toHaveURL(new RegExp(`/${tag}/article/view/${submissionId}\\b`));
    });

    test('S6: Paging through a long list', async ({page, ojsApi}, testInfo) => {
        test.setTimeout(420_000); // 27 seeded publications plus one queue drain
        const tag = makeTag('s6', testInfo);
        const [word, nameWord] = makeWords(2);
        const familyName = capitalize(nameWord);
        const author = `aut${tag}`;
        await seedJournal(ojsApi, tag, {
            authors: [{username: author, givenName: 'Ada', familyName}],
        });
        // The first one seeded holds the word in its abstract too: articles
        // with as many occurrences came newest first when driven, so the
        // oldest at the top shows that the count decided (fn-s6).
        const total = 27;
        for (let i = 1; i <= total; i++) {
            await ojsApi.createSubmission({
                tag, context: tag, submitter: author,
                title: `Paper ${i} on ${word}`, published: true,
                abstract: i === 1 ? `An abstract about ${word}.` : PLAIN_ABSTRACT,
            });
        }
        runJobs();

        const search = new SearchPage(page, tag);
        await search.goto();
        await search.search(word);

        // Page 1: 25 articles, "1 - 25 of 27 items", links "2", ">", ">>";
        // Control: the current "1" as plain text, not a link.
        await expect(search.results()).toHaveCount(25);
        await expect(search.pagination()).toContainText('1 - 25 of 27 items');
        await expect(search.currentPageNumber()).toHaveText('1');
        await expect(search.pageLink('1')).toHaveCount(0);
        for (const label of ['2', '>', '>>']) {
            await expect(search.pageLink(label)).toBeVisible();
        }

        // The first result: the article holding the word twice (Rule 11).
        await expect(search.titleLink(search.results().first())).toHaveText(new RegExp(`^\\s*Paper 1 on ${word}\\s*$`));

        // Page 2: the remaining 2, "26 - 27 of 27 items", links "<<", "<",
        // "1", the box still holds the word; Control: "2" as plain text.
        await search.goToPage('2');
        await expect(search.results()).toHaveCount(2);
        await expect(search.pagination()).toContainText('26 - 27 of 27 items');
        await expect(search.currentPageNumber()).toHaveText('2');
        await expect(search.pageLink('2')).toHaveCount(0);
        for (const label of ['<<', '<', '1']) {
            await expect(search.pageLink(label)).toBeVisible();
        }
        await expect(search.queryBox()).toHaveValue(word);

        // Paging keeps the date filters and the author (Rule 8): "Published
        // After" the 1st of January of the current year (the articles were
        // published today, TZ=UTC) and the contributor's family name in "By
        // Author" keep all 27; page 2 still shows both.
        const januaryFirst = {year: String(new Date().getFullYear()), month: 'Jan', day: '1'};
        await search.setDate('dateFrom', januaryFirst);
        await search.authorBox().fill(familyName);
        await search.submit();
        await expect(search.pagination()).toContainText('1 - 25 of 27 items');
        await expect(search.currentPageNumber()).toHaveText('1');
        await search.goToPage('2');
        await expect(search.pagination()).toContainText('26 - 27 of 27 items');
        await expect(search.currentPageNumber()).toHaveText('2');
        await search.expectDate('dateFrom', januaryFirst);
        await expect(search.authorBox()).toHaveValue(familyName);
        await expect(search.queryBox()).toHaveValue(word);
    });

    test('S7: Narrow by publication date', async ({page, asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const emptyTag = makeTag('s7e', testInfo);
        const [word] = makeWords(1);
        const author = `aut${tag}`;
        const manager = `mgr${tag}`;
        await seedJournal(ojsApi, tag, {
            authors: [{username: author, givenName: 'Ada', familyName: 'Authorson'}],
        });
        // A second scratch journal on which no publication date has ever
        // been entered: no submission at all.
        await seedJournal(ojsApi, emptyTag, {authors: []});
        const firstTitle = `${capitalize(word)} first-day article`;
        const fifteenthTitle = `${capitalize(word)} fifteenth-day article`;
        const {submissionId: firstId} = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: firstTitle, published: true, datePublished: '2024-06-01',
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: fifteenthTitle, published: true, datePublished: '2024-06-15',
        });
        runJobs();

        // Both listed, with their dates; the Year lists offer 2024 (the
        // control for the empty journal's blank lists below).
        const search = new SearchPage(page, tag);
        await search.goto();
        await search.search(word);
        await search.expectResults([firstTitle, fifteenthTitle]);
        await expect(search.resultByTitle(firstTitle).locator('.meta .published')).toHaveText('2024-06-01');
        await expect(search.resultByTitle(fifteenthTitle).locator('.meta .published')).toHaveText('2024-06-15');
        await search.expectYearOffered(2024, true);

        // "Published After" the 10th: only the 15th's article; the selects
        // still show the 10th.
        const tenth = {year: '2024', month: 'Jun', day: '10'};
        await search.setDate('dateFrom', tenth);
        await search.submit();
        await search.expectOnlyResult(fifteenthTitle);
        await search.expectDate('dateFrom', tenth);
        await expect(search.queryBox()).toHaveValue(word);

        // "Published After" blank again, "Published Before" the 10th: only
        // the 1st's article.
        await search.clearDate('dateFrom');
        await search.setDate('dateTo', tenth);
        await search.submit();
        await search.expectOnlyResult(firstTitle);
        await search.expectDate('dateTo', tenth);

        // The chosen day itself (Rule 9): both filters at the 15th keep the
        // article of that day.
        const fifteenth = {year: '2024', month: 'Jun', day: '15'};
        await search.setDate('dateFrom', fifteenth);
        await search.setDate('dateTo', fifteenth);
        await search.submit();
        await search.expectOnlyResult(fifteenthTitle);
        await search.expectDate('dateFrom', fifteenth);
        await search.expectDate('dateTo', fifteenth);

        // Empty box with a filter (Rule 5): a date alone finds nothing.
        await search.search('');
        await search.expectNoResults();
        await search.expectDate('dateFrom', fifteenth);
        await search.expectDate('dateTo', fifteenth);

        // Month and Day without a Year (Rule 9): the word typed again,
        // "Published Before" blank, "Published After" at Jun / 10 with Year
        // blank: both listed and the three selects go blank.
        await search.queryBox().fill(word);
        await search.clearDate('dateTo');
        await search.clearDate('dateFrom');
        await search.setDate('dateFrom', {month: 'Jun', day: '10'});
        await search.submit();
        await search.expectResults([firstTitle, fifteenthTitle]);
        await search.expectDateBlank('dateFrom');

        // The Journal Manager moves a date: on the published 1st's article's
        // "Issue" page "Date Published" is saved as the 8th, a week later; no
        // republish, the article still reads "Status: Published".
        const managerPage = await (await asUser(manager)).newPage();
        const screen = new PublishScreen(managerPage, tag, {appContext});
        await screen.gotoEditorial(firstId);
        await screen.openIssuePage();
        await expect(screen.entryBox('datePublished')).toHaveValue('2024-06-01', {timeout: 30_000});
        await screen.saveEntry('datePublished', '2024-06-08');
        await screen.expectPublicationStatus('Published');

        // The visitor, at once (no runJobs() since the save, Rule 12): the
        // word lists both, the moved article's result showing the 8th;
        // "Published After" the 2nd, the day after its old date, still lists
        // both (Rule 9).
        await search.search(word);
        await search.expectResults([firstTitle, fifteenthTitle]);
        await expect(search.resultByTitle(firstTitle).locator('.meta .published')).toHaveText('2024-06-08');
        await expect(search.resultByTitle(fifteenthTitle).locator('.meta .published')).toHaveText('2024-06-15');
        const second = {year: '2024', month: 'Jun', day: '2'};
        await search.setDate('dateFrom', second);
        await search.submit();
        await search.expectResults([firstTitle, fifteenthTitle]);
        await search.expectDate('dateFrom', second);

        // A journal with nothing published (Rule 9): the Year lists under
        // both filters offer only blank entries and the page reads "No
        // Results".
        const emptySearch = new SearchPage(page, emptyTag);
        await emptySearch.goto();
        await emptySearch.expectYearListBlank('dateFrom');
        await emptySearch.expectYearListBlank('dateTo');
        await emptySearch.expectNoResults();
    });

    test('S8: Search the whole site', async ({page, ojsApi}, testInfo) => {
        test.setTimeout(420_000); // 27 seeded publications plus one queue drain
        const tagA = makeTag('s8a', testInfo);
        const tagB = makeTag('s8b', testInfo);
        const [wordA, wordB] = makeWords(2);
        const nameA = `Alpha journal ${tagA}`;
        const nameB = `Beta journal ${tagB}`;
        const authorA = `aut${tagA}`;
        const authorB = `aut${tagB}`;
        const thisYear = new Date().getFullYear();
        await seedJournal(ojsApi, tagA, {
            name: nameA,
            authors: [{username: authorA, givenName: 'Ada', familyName: 'Authorson'}],
            keys: {itemsPerPage: 2},
        });
        await seedJournal(ojsApi, tagB, {
            name: nameB, authors: [{username: authorB, givenName: 'Bea', familyName: 'Bookman'}],
        });
        /** The first journal's articles: title to submission id. */
        const idsA = new Map();
        for (let i = 1; i <= 26; i++) {
            const title = `Study ${i} of ${wordA}`;
            const {submissionId} = await ojsApi.createSubmission({
                tag: tagA, context: tagA, submitter: authorA, title, published: true,
            });
            idsA.set(title, submissionId);
        }
        const titleB = `Essay on ${wordB}`;
        const {submissionId: idB} = await ojsApi.createSubmission({
            tag: tagB, context: tagB, submitter: authorB, title: titleB, published: true, datePublished: '2019-03-05',
        });
        runJobs();

        // The home page's address ends in a language code: /index/search
        // after it gives a page-not-found error, /search after it opens the
        // site-wide page (Rule 10).
        await page.goto('/');
        await expect(page).toHaveURL(/\/index\.php\/index\/en$/);
        const home = page.url();
        const notFound = await page.goto(`${home}/index/search`);
        expect(notFound?.status()).toBe(404);
        await expect(page.getByRole('heading', {name: '404 Not Found'})).toBeVisible();
        const search = new SearchPage(page, null);
        await page.goto(`${home}/search`);
        await search.expectOpen();
        await expect(search.byJournalSelect()).toBeVisible();

        // The site-wide page by its address typed in full; no header link
        // leads there. The Year lists offer both journals' years (Rule 9).
        await search.goto();
        await expect(search.headerSearchLink()).toHaveCount(0);
        await expect(search.byJournalSelect()).toBeVisible();
        await search.expectYearOffered(2019, true);
        await search.expectYearOffered(thisYear, true);

        // The first word: 25 to a page whatever the journal's "Items per
        // page" says, each with its journal's name under the title, and a
        // title opens the article inside that journal.
        await search.search(wordA);
        await expect(search.results()).toHaveCount(25);
        await expect(search.pagination()).toContainText('1 - 25 of 26 items');
        await expect(search.results().locator('.title a .subtitle')).toHaveText(Array(25).fill(nameA));
        const first = search.results().first();
        const [firstTitle] = [...idsA.keys()].filter(
            ((shown) => (title) => shown.startsWith(title))((await search.titleLink(first).innerText()).trim())
        );
        expect(firstTitle, 'the first result is one of the first journal\'s articles').toBeTruthy();
        await search.openResult(first, firstTitle);
        await expect(page).toHaveURL(new RegExp(`/${tagA}/article/view/${idsA.get(firstTitle)}\\b`));

        // "By Journal" at the first journal: the same 26, the select still
        // showing it, the Year lists without 2019; page 2 keeps the choice
        // (Rules 8, 9, 10).
        await search.goto();
        await search.byJournalSelect().selectOption({label: nameA});
        await search.search(wordA);
        await expect(search.pagination()).toContainText('1 - 25 of 26 items');
        await search.expectJournalChosen(nameA);
        await search.expectYearOffered(thisYear, true);
        await search.expectYearOffered(2019, false);
        await search.goToPage('2');
        await expect(search.pagination()).toContainText('26 - 26 of 26 items');
        await expect(search.results()).toHaveCount(1);
        await search.expectJournalChosen(nameA);

        // The second word, "By Journal" blank again: the second journal's
        // article, its journal's name, its page inside that journal.
        await search.byJournalSelect().selectOption('');
        await search.search(wordB);
        const resultB = await search.expectOnlyResult(titleB);
        await expect(resultB.locator('.title a .subtitle')).toHaveText(nameB);
        await search.openResult(resultB, titleB);
        await expect(page).toHaveURL(new RegExp(`/${tagB}/article/view/${idB}\\b`));

        // The first journal's own Search page follows its "Items per page";
        // ten page numbers show, though there are 13 pages (Rule 8).
        const inside = new SearchPage(page, tagA);
        await inside.goto();
        await inside.search(wordA);
        await expect(inside.results()).toHaveCount(2);
        await expect(inside.pagination()).toContainText('1 - 2 of 26 items');
        await expect(inside.currentPageNumber()).toHaveText('1');
        await inside.expectPageNumbers([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

        // Control: limited to the first journal, the second journal's word
        // finds nothing, and the select still shows the first journal.
        await search.goto();
        await search.byJournalSelect().selectOption({label: nameA});
        await search.search(wordB);
        await search.expectNoResults();
        await search.expectJournalChosen(nameA);
    });

    test('S9: A journal that does not publish online', async ({page, asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const [word] = makeWords(1);
        const author = `aut${tag}`;
        const manager = `mgr${tag}`;
        const reader = `rdr${tag}`;
        // A journal that restricts content to subscribers, with one
        // restricted and one open issue, one article in each sharing the
        // made-up word, each with a PDF galley (fn-s9).
        const restrictedIssue = {volume: 1, number: 1, year: 2026};
        const openIssue = {volume: 1, number: 2, year: 2026};
        await seedJournal(ojsApi, tag, {
            authors: [{username: author, givenName: 'Ada', familyName: 'Authorson'}],
            extraUsers: [{username: reader, roles: ['reader'], givenName: 'Rosa', familyName: 'Reader'}],
            keys: {
                publishingMode: 'subscription',
                issues: [
                    {...restrictedIssue, published: true, accessStatus: 'subscription'},
                    {...openIssue, published: true, accessStatus: 'open'},
                ],
            },
        });
        const restrictedTitle = `Restricted ${word} essay`;
        const openTitle = `Open ${word} essay`;
        const galleys = [{label: 'PDF', file: 'article.pdf'}];
        const {submissionId: restrictedId} = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: restrictedTitle, published: true,
            issue: restrictedIssue, galleys,
        });
        const {submissionId: openId} = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: openTitle, published: true,
            issue: openIssue, galleys,
        });
        runJobs();

        // A restricted issue's article (Rule 16): the visitor, from the
        // header's "Search" link, types the word: both articles listed,
        // each with its title, contributors and published date, and the
        // restricted one's result reads like the open one's: the same
        // markup but for the title and its address, no lock or note.
        const visitor = new SearchPage(page, tag);
        await visitor.gotoJournalHome();
        await visitor.openFromHeader();
        await visitor.search(word);
        await expect(visitor.results()).toHaveCount(2);
        for (const title of [restrictedTitle, openTitle]) {
            const result = visitor.resultByTitle(title);
            await expect(result).toHaveCount(1);
            await expect(result.locator('.meta .authors')).toHaveText('Ada Authorson (Author)');
            await expect(result.locator('.meta .published')).toHaveText(/^\s*\d{4}-\d{2}-\d{2}\s*$/);
            await expect(result.locator('.galleys_links')).toHaveCount(0);
        }
        const restrictedMarkup = await visitor.resultMarkup(visitor.resultByTitle(restrictedTitle), restrictedTitle);
        const openMarkup = await visitor.resultMarkup(visitor.resultByTitle(openTitle), openTitle);
        expect(restrictedMarkup).toEqual(openMarkup);
        expect(restrictedMarkup).not.toMatch(/subscription|restricted|lock/i);
        // Control: the restriction is real: the restricted article's own
        // page marks its galley "Requires Subscription", the open one's
        // does not (the article page decides, Rule 16).
        await page.goto(`/index.php/${tag}/article/view/${restrictedId}`);
        await expect(page.locator('a.obj_galley_link.restricted')).toHaveCount(1);
        await page.goto(`/index.php/${tag}/article/view/${openId}`);
        await expect(page.locator('a.obj_galley_link')).toHaveCount(1);
        await expect(page.locator('a.obj_galley_link.restricted')).toHaveCount(0);

        // Settings › Distribution › Access: the Journal Manager switches the
        // Publishing Mode off.
        const managerPage = await (await asUser(manager)).newPage();
        await setPublishingMode(managerPage, tag, 'none');

        // A visitor: the header still shows "Search"; pressing it lands on
        // the Login page.
        await visitor.gotoJournalHome();
        await expect(visitor.headerSearchLink()).toHaveCount(1);
        await visitor.headerSearchLink().click();
        await expect(page).toHaveURL(/\/login\b/);
        await expect(page.locator('form#login')).toBeVisible({timeout: 30_000});
        await expect(visitor.queryBox()).toHaveCount(0);

        // A signed-in Reader: the sentence instead of the page.
        const readerPage = await (await asUser(reader)).newPage();
        await readerPage.goto(visitor.url());
        await expect(readerPage.getByText(DOES_NOT_PUBLISH_TEXT)).toBeVisible({timeout: 30_000});
        await expect(readerPage.locator('input#query')).toHaveCount(0);

        // The Journal Manager gets the Search page at the same address, and
        // the word finds nothing there, nor for the visitor on the site-wide
        // page (Rule 13).
        const managerSearch = new SearchPage(managerPage, tag);
        await managerSearch.goto();
        await managerSearch.search(word);
        await managerSearch.expectNoResults();
        const siteWide = new SearchPage(page, null);
        await siteWide.goto();
        await siteWide.search(word);
        await siteWide.expectNoResults();

        // Control: with "Publishing Mode" set to open access, the visitor
        // gets the page again and the word lists both articles, there and on
        // the site-wide page.
        await setPublishingMode(managerPage, tag, 'open');
        await visitor.gotoJournalHome();
        await visitor.openFromHeader();
        await visitor.search(word);
        await visitor.expectResults([restrictedTitle, openTitle]);
        await siteWide.goto();
        await siteWide.search(word);
        await expect(siteWide.results()).toHaveCount(2);
    });

    test('S12: Unpublished, declined, deleted: out of the results', async ({page, asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const [wordA, wordB] = makeWords(2);
        const author = `aut${tag}`;
        const manager = `mgr${tag}`;
        await seedJournal(ojsApi, tag, {
            authors: [{username: author, givenName: 'Ada', familyName: 'Authorson'}],
        });
        const titleA = `The ${wordA} study`;
        const titleB = `Notes on ${wordB}`;
        const {submissionId: idA} = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: titleA, published: true,
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: titleB, published: true,
        });
        runJobs();

        // Before: the visitor finds the first article.
        const search = new SearchPage(page, tag);
        await search.goto();
        await search.search(wordA);
        await search.expectOnlyResult(titleA);

        // While published: no stage entry offers "Decline Submission" or
        // "Delete" (Rule 2). Controls: "Cancel Copyediting" stands on the
        // "Copyediting" entry in the same region, and "Submission" offers
        // both buttons once the article is back there, below.
        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag, {appContext});
        await workflow.gotoEditorial(idA);
        const stages = await workflow.stageLabels();
        expect(stages).toEqual(['Submission', 'Review', 'Copyediting', 'Production']);
        for (const stage of stages) {
            await workflow.selectStage(stage);
            if (stage === 'Copyediting') {
                await expect(workflow.actionButton('Cancel Copyediting')).toBeVisible();
            }
            await expect(workflow.actionButton('Decline Submission')).toHaveCount(0);
            await expect(workflow.actionButton('Delete')).toHaveCount(0);
        }

        // Unpublished: "No Results" at once, no queue run.
        await workflow.selectPage('Title & Abstract');
        await workflow.unpublish();
        await search.search(wordA);
        await search.expectNoResults();

        // Declined: "Cancel Copyediting" takes the article back to
        // Submission, where "Decline Submission" is recorded.
        const decision = new DecisionPage(managerPage);
        const decide = async (stage, label) => {
            await workflow.selectStage(stage);
            await workflow.actionButton(label).click();
            await decision.expectOpen(label);
            await decision.completeAll();
        };
        await decide('Copyediting', 'Cancel Copyediting');
        await workflow.expectStage('Submission');
        await decide('Submission', 'Decline Submission');
        await workflow.expectStage('Declined');
        await search.search(wordA);
        await search.expectNoResults();

        // Control: the second article is listed after the decline.
        await search.search(wordB);
        await search.expectOnlyResult(titleB);

        // Deleted, once the jobs have run (a job still waiting is A20's):
        // the search reads "No Results" for the visitor and for the Journal
        // Manager.
        runJobs();
        await workflow.gotoEditorial(idA);
        await workflow.selectStage('Submission');
        await workflow.deleteSubmission();
        await search.search(wordA);
        await search.expectNoResults();
        const managerSearch = new SearchPage(managerPage, tag);
        await managerSearch.goto();
        await managerSearch.search(wordA);
        await managerSearch.expectNoResults();

        // Control: the second article is still listed after the delete, for
        // both.
        for (const reader of [search, managerSearch]) {
            await reader.search(wordB);
            await reader.expectOnlyResult(titleB);
        }
    });

    test('S13: Several words, operators and phrases', async ({page, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const author = `aut${tag}`;
        await seedJournal(ojsApi, tag, {
            authors: [{username: author, givenName: 'Ada', familyName: 'Authorson'}],
        });
        const harbourStudy = 'A harbour study';
        const harbourSurvey = 'A harbour survey';
        const valleySurvey = 'The valley survey';
        const harbourChildren = 'The harbour children';
        const childrenOfHarbour = 'The children of the harbour';
        const all = [harbourStudy, harbourSurvey, valleySurvey, harbourChildren, childrenOfHarbour];
        for (const title of all) {
            await ojsApi.createSubmission({
                tag, context: tag, submitter: author, title, abstract: PLAIN_ABSTRACT, published: true,
            });
        }
        runJobs();

        const search = new SearchPage(page, tag);
        await search.goto();
        // Each search lists exactly the given articles, whatever their order
        // (Rule 11); none reads "No Results".
        const expectLists = async (words, titles) => {
            await test.step(`${words} lists ${titles.length}`, async () => {
                await search.search(words);
                await expect(search.queryBox()).toHaveValue(words);
                await (titles.length ? search.expectResults(titles) : search.expectNoResults());
            });
        };

        // Two words: the one article holding both (Rule 4).
        for (const words of ['harbour study', 'harbour AND study', 'harbour +study']) {
            await expectLists(words, [harbourStudy]);
        }

        // "OR", in capitals or small letters.
        for (const words of ['study OR survey', 'study or survey']) {
            await expectLists(words, [harbourStudy, harbourSurvey, valleySurvey]);
        }

        // "NOT" and "-"; "NOT" with nothing else finds nothing.
        for (const words of ['harbour NOT survey', 'harbour -survey']) {
            await expectLists(words, [harbourStudy, harbourChildren, childrenOfHarbour]);
        }
        await expectLists('NOT survey', []);

        // A word beside an "OR" pair decides alone; brackets make the pair
        // count.
        await expectLists('harbour study OR survey', [harbourStudy, harbourSurvey, harbourChildren, childrenOfHarbour]);
        await expectLists('harbour (study OR survey)', [harbourStudy, harbourSurvey]);

        // "NOT" beside an "OR" leaves nothing out.
        await expectLists('harbour OR NOT survey', all);
        await expectLists('harbour OR survey', all);

        // A phrase between straight quotation marks, dropped words between
        // its words not counted; curly ones make no phrase.
        await expectLists('"harbour children"', [harbourChildren]);
        await expectLists('"children harbour"', [childrenOfHarbour]);
        await expectLists('\u201charbour children\u201d', [harbourChildren, childrenOfHarbour]);

        // Control: no article holds both words, though each alone is found.
        await expectLists('valley children', []);
        await expectLists('valley', [valleySurvey]);
        await expectLists('children', [harbourChildren, childrenOfHarbour]);
    });

    test("S14: Words in an article's files", async ({page, asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        const [titleWord, textWord, htmlWord, xmlWord, pdfWord] = makeWords(5);
        const author = `aut${tag}`;
        const manager = `mgr${tag}`;
        await seedJournal(ojsApi, tag, {
            authors: [{username: author, givenName: 'Ada', familyName: 'Authorson'}],
        });
        const title = `The ${titleWord} study`;
        const {submissionId} = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title, published: true,
            galleys: [
                {label: 'Text', file: 'not-an-image.txt'},
                {label: 'HTML', file: 'article.html'},
                {label: 'XML', file: 'article.xml'},
                {label: 'PDF', file: 'article.pdf'},
            ],
        });

        // The Journal Manager gives each galley a file whose text holds a
        // word of its own (fn-s14), with "Change File".
        const managerPage = await (await asUser(manager)).newPage();
        const galleys = new GalleyManager(managerPage, new WorkflowPage(managerPage, tag, {appContext}));
        await galleys.open(submissionId);
        await galleys.expectLabels(['Text', 'HTML', 'XML', 'PDF']);
        const files = {
            Text: {name: 'text.txt', mimeType: 'text/plain', text: `Plain text with ${textWord} inside.\n`},
            HTML: {
                name: 'page.html', mimeType: 'text/html',
                text: `<!DOCTYPE html>\n<html>\n<head><title>File</title></head>\n<body>\n<p>A file with ${htmlWord} inside.</p>\n</body>\n</html>\n`,
            },
            XML: {
                name: 'data.xml', mimeType: 'text/xml',
                text: `<?xml version="1.0" encoding="UTF-8"?>\n<article>\n<p>XML with ${xmlWord} inside.</p>\n</article>\n`,
            },
        };
        for (const [label, {name, mimeType, text}] of Object.entries(files)) {
            await galleys.changeFile(label, {name, mimeType, buffer: Buffer.from(text)});
        }
        await galleys.changeFile('PDF', {
            name: 'paper.pdf', mimeType: 'application/pdf', buffer: pdfHolding(`Words ${pdfWord} here`),
        });
        runJobs();

        // Plain text, HTML and XML: each file's word lists the article; the
        // PDF's finds nothing, no converter being set up (Rule 3).
        const search = new SearchPage(page, tag);
        await search.goto();
        for (const word of [textWord, htmlWord, xmlWord]) {
            await search.search(word);
            await search.expectOnlyResult(title);
        }
        await search.search(pdfWord);
        await search.expectNoResults();

        // The HTML galley deleted: once the jobs have run its word finds
        // nothing (Rule 12).
        await galleys.deleteGalley('HTML');
        await galleys.expectLabels(['Text', 'XML', 'PDF']);
        runJobs();
        await search.search(htmlWord);
        await search.expectNoResults();

        // Control: the plain-text file's word and the title's word each
        // still list the article.
        for (const word of [textWord, titleWord]) {
            await search.search(word);
            await search.expectOnlyResult(title);
        }
    });

    test('S15: Corrections, new versions and imports reach search @solo', async ({page, asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000); // five queue drains between the manager's steps
        const tag = makeTag('s15', testInfo);
        const [word1, word2, word3, nameWord, keyword, typeWord, coverageWord, agencyWord, exportedWord, importedWord] =
            makeWords(10);
        const author = `auta${tag}`;
        const exportedAuthor = `autb${tag}`;
        const manager = `mgr${tag}`;
        await seedJournal(ojsApi, tag, {
            authors: [
                {username: author, givenName: 'Ada', familyName: capitalize(nameWord)},
                {username: exportedAuthor, givenName: 'Bea', familyName: 'Bookman'},
            ],
            keys: {metadata: {type: 'enable', coverage: 'enable', agencies: 'enable'}},
        });
        const titleOf = (word) => `The ${word} study`;
        const {submissionId} = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: titleOf(word1), published: true,
        });
        // The file to import: another published article's own export, its
        // title's word replaced (fn-s15).
        const exportedTitle = `Report on ${exportedWord}`;
        const importedTitle = `Report on ${importedWord}`;
        await ojsApi.createSubmission({
            tag, context: tag, submitter: exportedAuthor, title: exportedTitle, published: true,
        });
        const managerPage = await (await asUser(manager)).newPage();
        const nativeXml = new NativeXmlPage(managerPage, tag, NATIVE_XML_LABELS);
        const exported = await nativeXml.exportXml(exportedTitle);
        expect(exported).toContain(exportedWord);
        const importFile = exported.split(exportedWord).join(importedWord);
        runJobs();

        const search = new SearchPage(page, tag);
        const expectLists = async (words, title) => {
            await search.search(words);
            await search.expectOnlyResult(title);
        };
        const expectNothing = async (words) => {
            await search.search(words);
            await search.expectNoResults();
        };

        // Before: the title's word lists the article, the file's word finds
        // nothing.
        await search.goto();
        await expectLists(word1, titleOf(word1));
        await expectNothing(importedWord);

        // A corrected title, saved without republishing: the contributor's
        // family name lists the article under it at once; once the jobs have
        // run the second word lists it and the first finds nothing (Rule 12).
        const screen = new PublishScreen(managerPage, tag, {appContext});
        await openTitlePage(screen, submissionId);
        await screen.saveTitle(titleOf(word2));
        await screen.expectPublicationStatus('Published');
        await expectLists(nameWord, titleOf(word2));
        runJobs();
        await expectLists(word2, titleOf(word2));
        await expectNothing(word1);

        // New metadata: keyword, type and coverage list the article, the
        // supporting agency does not (Rules 3, 12).
        await screen.selectPage('Metadata');
        await screen.saveMetadata({
            terms: {Keywords: keyword, 'Supporting Agencies': agencyWord},
            boxes: {Type: typeWord, Coverage: coverageWord},
        });
        runJobs();
        for (const word of [keyword, typeWord, coverageWord]) {
            await expectLists(word, titleOf(word2));
        }
        await expectNothing(agencyWord);

        // A new version with a third word, published: once the jobs have run
        // the third word lists the article and the second finds nothing.
        await openTitlePage(screen, submissionId);
        await screen.createNewVersion();
        // The article was published from Copyediting, so the panel lands there.
        await screen.expectStageHeading('Copyediting');
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion(2);
        await screen.saveTitle(titleOf(word3));
        await publishAgain(screen, 'Publish');
        runJobs();
        await expectLists(word3, titleOf(word3));
        await expectNothing(word2);

        // The new version unpublished: listed at once under the older
        // version's title; once the jobs have run the second word lists it
        // and the third finds nothing.
        await screen.unpublish();
        await expectLists(nameWord, titleOf(word2));
        runJobs();
        await expectLists(word2, titleOf(word2));
        await expectNothing(word3);

        // An import: once the jobs have run the imported article's word
        // lists it, alone (the control of "Before"), and the family name
        // still lists the first article.
        await nativeXml.importXml(importFile, [importedTitle]);
        runJobs();
        await expectLists(importedWord, importedTitle);
        await expectLists(nameWord, titleOf(word2));
    });
});
