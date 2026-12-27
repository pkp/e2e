// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/serial/U13-article-landing-page-and-reading.spec.js
 *
 * Article landing page & reading — the OJS suite of stable-3_5_0, the serial
 * part: scenario 13 {OJS}, the two lists of recommendations under an
 * article. The other scenarios are in
 * ../U13-article-landing-page-and-reading.spec.js, whose header lists what
 * the suite deliberately does not cover.
 * Spec: lines/stable-3_5_0/docs/specs/U13-article-landing-page-and-reading.md
 *
 * Why serial: "Similar Articles" lists what the search index holds, which a
 * queued job fills and the fleets never run on their own, so the test drains
 * the queue with runJobs(), which pops the SHARED queue and is only safe in
 * the serial project (patterns.md parallel lesson 7).
 *
 * Seeding: a scratch journal with throwaway accounts (the username twice as
 * password), as footnote s says: the two plugins on, sixteen articles by
 * three authors in one published issue, one of them read (`usage[]`). The
 * visitor is the fixture `page` (no default user). Articles that match
 * equally stand in no fixed order, so those are read as sets.
 */
const {test, expect} = require('../../support/fixtures.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');
const {ArticleLandingPage, addressPattern, flat} = require('../../../../../shared/playwright/pages/ArticleLandingPages.js');

const ISSUE_2026 = {volume: 1, number: 1, year: 2026};
const JOURNAL_NAME = 'Tidal Letters';
const NOTES = Array.from({length: 11}, (_, n) => `Tidal Notes ${n + 1}`);

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u13${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** The titles of a list's entries, in order (each entry's first link). */
async function titlesOf(entries) {
    return (await entries.locator('a:first-of-type').allInnerTexts()).map(flat);
}

test.describe('article landing page and reading (serial)', () => {
    test('S13: recommendations under an article', async ({page, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s13', testInfo);
        const [ada, bo, cleo] = [`${tag}aa`, `${tag}bw`, `${tag}cs`];
        const {issues} = await ojsApi.createContext({
            tag,
            context: {name: JOURNAL_NAME},
            users: [
                user(`${tag}mg`, 'Mona', 'Manager', ['manager']),
                user(ada, 'Ada', 'Author', ['author']),
                user(bo, 'Bo', 'Writer', ['author']),
                user(cleo, 'Cleo', 'Single', ['author']),
            ],
            plugins: {recommendbyauthorplugin: {enabled: true}, recommendbysimilarityplugin: {enabled: true}},
            issues: [{...ISSUE_2026, published: true}],
        });
        const articles = [
            {title: 'Tidal Patterns', submitter: ada, keywords: ['tide', 'kelp']},
            ...NOTES.map((title) => ({
                title,
                submitter: ada,
                keywords: ['tide'],
                ...(title === 'Tidal Notes 3' ? {usage: [{daysAgo: 5, abstractViews: 3}]} : {}),
            })),
            {title: 'Kelp Forests', submitter: bo, keywords: ['kelp', 'tide']},
            {title: 'Ridge Survey', submitter: bo, keywords: ['ridge']},
            {title: 'Deep Water', submitter: bo, abstract: '<p>A walk along the ridge.</p>'},
            {title: 'Harbour Notes', submitter: cleo},
        ];
        /** @type {Record<string, number>} */
        const ids = {};
        for (const [n, article] of articles.entries()) {
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${tag}n${n}`,
                context: tag,
                published: true,
                issue: ISSUE_2026,
                ...article,
            });
            ids[article.title] = submissionId;
        }
        // The search index is filled by queued jobs ("Why serial" above).
        runJobs();
        const landing = new ArticleLandingPage(page, tag);
        const open = async (title) => {
            await landing.goto(ids[title]);
            await expect(landing.title()).toHaveText(title);
        };

        // "Most read articles by the same author(s)": ten of the "Tidal
        // Notes", the one that was read first; its title and the issue are
        // links (Rule 20a).
        await open('Tidal Patterns');
        const byAuthor = landing.sameAuthorEntries();
        await expect(landing.sameAuthorList().getByRole('heading')).toHaveText('Most read articles by the same author(s)');
        await expect(byAuthor).toHaveCount(10);
        const firstPage = await titlesOf(byAuthor);
        expect(NOTES).toEqual(expect.arrayContaining(firstPage));
        expect(new Set(firstPage).size).toBe(10);
        await expect(byAuthor.first()).toHaveText(
            /^\s*Ada Author,\s+Tidal Notes 3\s*,\s+Tidal Letters: Vol\. 1 No\. 1 \(2026\)\s*$/
        );
        const [titleLink, issueLink] = await byAuthor.first().getByRole('link').all();
        await expect(titleLink).toHaveText('Tidal Notes 3');
        await expect(titleLink).toHaveAttribute('href', addressPattern(landing.url(ids['Tidal Notes 3'])));
        await expect(issueLink).toHaveText(`${JOURNAL_NAME}: Vol. 1 No. 1 (2026)`);
        await expect(issueLink).toHaveAttribute('href', new RegExp(`/index\\.php/${tag}/issue/view/${issues[0].id}$`));

        // The list's second page: the one "Tidal Notes" the first page did
        // not show (Rule 20a).
        await landing.sameAuthorPage(2).click();
        await expect(byAuthor).toHaveCount(1);
        await expect(landing.title()).toHaveText('Tidal Patterns');
        expect(await titlesOf(byAuthor)).toEqual(NOTES.filter((title) => !firstPage.includes(title)));

        // "Similar Articles": under the first list, "Kelp Forests" first,
        // then nine of the "Tidal Notes"; "Next" holds the other two
        // (Rule 20b).
        await open('Tidal Patterns');
        const similar = landing.similarEntries();
        await expect(landing.similarList().getByRole('heading')).toHaveText('Similar Articles');
        const authorBox = await landing.sameAuthorList().boundingBox();
        const similarBox = await landing.similarList().boundingBox();
        expect(similarBox.y).toBeGreaterThanOrEqual(authorBox.y + authorBox.height);
        await expect(similar).toHaveCount(10);
        const [closest, ...others] = await titlesOf(similar);
        expect(closest).toBe('Kelp Forests');
        expect(NOTES).toEqual(expect.arrayContaining(others));
        await expect(landing.similarPageLine()).toHaveText('1-10 of 12');
        await expect(landing.similarPageLink('Previous')).toHaveCount(0);
        await landing.similarPageLink('Next').click();
        await expect(similar).toHaveCount(2);
        await expect(landing.similarPageLink('Previous')).toBeVisible();
        expect((await titlesOf(similar)).sort()).toEqual(NOTES.filter((title) => !others.includes(title)).sort());

        // The search link: the Search page with both keywords in its box
        // (Rule 20b).
        await expect(landing.similarSearchLine()).toHaveText(
            'You may also start an advanced similarity search for this article.'
        );
        await landing.similarSearchLine().getByRole('link').click();
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${tag}/search`));
        const searchBox = page.locator('main, .pkp_structure_main').first().locator('input[name="query"]');
        await expect(searchBox).toHaveValue(/tide/);
        await expect(searchBox).toHaveValue(/kelp/);

        // A keyword found in an abstract (Rule 20b).
        await open('Ridge Survey');
        await expect(similar).toHaveCount(1);
        expect(await titlesOf(similar)).toEqual(['Deep Water']);

        // An article with no keywords: the author's list alone (Rules 20a,
        // 20b).
        await open('Deep Water');
        await expect(byAuthor).toHaveCount(2);
        expect((await titlesOf(byAuthor)).sort()).toEqual(['Kelp Forests', 'Ridge Survey']);
        await expect(landing.similarList()).toHaveCount(0);

        // Control: neither list for an author with no other article and an
        // article with no keywords (Rules 20a, 20b).
        await open('Harbour Notes');
        await expect(landing.sameAuthorList()).toHaveCount(0);
        await expect(landing.similarList()).toHaveCount(0);
    });
});
