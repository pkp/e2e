// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U48-jats-and-body-text.spec.js
 *
 * JATS & Body Text — OMP suite. A press does not install this feature (the
 * spec's title badge is {OJS}), so the press runs the one scenario written
 * for it, S9 "No 'JATS XML' and no 'Body Text'" {OMP OPS}: the absence test
 * with a positive control per assertion, in the press's own words: the Press
 * Manager, a published monograph, the book's page. Every other scenario is
 * the journal's, in its tree.
 * Spec: lines/stable-3_5_0/docs/specs/U48-jats-and-body-text.md
 *
 * Deliberately NOT covered, by register ID (a 🐞 is never asserted as the
 * contract, a ❓ is parked; the spec's Coverage section is the record of
 * everything else left out): A6, A7, A10, A11, A13, A20, A29, A31, A32, A33, all
 * on the journal's "JATS XML" page, which a press does not have.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. The monograph is a scratch submission of the seeded press,
 * submitted by the seeded Author with a unique tag (M5), taken to
 * Production and published, as footnote v says.
 *
 * Each absence is read settled, beside a control read the same way (M4,
 * M6): the publication pages once their group lists "Title & Abstract"; the
 * book's page once its own title heading shows (a server-rendered page,
 * complete at that point); the installed plugins once the list has loaded,
 * beside the PDF viewer's row. Waits are web-first (A5). Runs in the
 * parallel `omp` project: nothing here changes the press.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');

const PRESS = 'publicknowledge';
/** publicknowledge is bilingual, so its public pages carry the /en prefix. */
const PRESS_PREFIX = '/en';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u48${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The book's page on the public site. */
function bookUrl(submissionId) {
    return `/index.php/${PRESS}${PRESS_PREFIX}/catalog/book/${submissionId}`;
}

test.describe('JATS & Body Text', () => {
    test('S9: no "JATS XML" and no "Body Text" on a press', async ({asUser, ompApi, appContext}, testInfo) => {
        const tag = makeTag('s9', testInfo);
        const title = `Submission ${tag}`;
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: PRESS,
            submitter: 'author.alex',
            title,
            decisions: ['skipExternalReview', 'sendToProduction'],
            published: true,
        });

        const page = await (await asUser('manager.maya')).newPage();
        const workflow = new WorkflowPage(page, PRESS, {appContext});
        await workflow.gotoEditorial(submissionId);

        // The publication pages: side menu "Publication" lists no "JATS XML"
        // and no "Body Text" (Purpose), nor does the rest of the menu. The
        // menu draws all its entries in one pass, and is read once the group
        // shows "Title & Abstract".
        const pages = await workflow.publicationPages();
        expect(pages).not.toContain('JATS XML');
        expect(pages).not.toContain('Body Text');
        await expect(workflow.menuLink('JATS XML')).toHaveCount(0);
        await expect(workflow.menuLink('Body Text')).toHaveCount(0);

        // Control: the same group lists "Title & Abstract", read the same two
        // ways, and its page opens.
        expect(pages).toContain('Title & Abstract');
        await expect(workflow.menuLink('Title & Abstract')).toHaveCount(1);
        await workflow.selectPage('Title & Abstract');

        // The public page: the book's page carries no "JATS XML" link
        // (Purpose). Control: the page shows the monograph's title, read
        // by role the same way.
        await page.goto(bookUrl(submissionId));
        await expect(page.getByRole('heading', {level: 1, name: title, exact: true})).toBeVisible({
            timeout: 30_000,
        });
        await expect(page.getByRole('link', {name: /JATS/})).toHaveCount(0);
        await expect(page.getByText(/JATS XML/)).toHaveCount(0);

        // The plugins: Settings › Website › "Plugins" lists no "JATS Template
        // Plugin" (Purpose). Control: the whole list, read the same two ways,
        // has "PDF.js PDF Viewer".
        const plugins = new WebsitePluginsPage(page, PRESS);
        await plugins.goto();
        await expect(plugins.list.pluginRows.filter({hasText: 'PDF.js PDF Viewer'})).toHaveCount(1);
        await expect(plugins.list.pluginRows.filter({hasText: 'JATS Template Plugin'})).toHaveCount(0);
        const installed = (await plugins.list.outline()).flatMap((category) => category.names);
        expect(installed).toContain('PDF.js PDF Viewer');
        expect(installed).not.toContain('JATS Template Plugin');
    });
});
