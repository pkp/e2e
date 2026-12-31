// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U48-jats-and-body-text.spec.js
 *
 * JATS & Body Text — the OPS suite of stable-3_5_0. A preprint server does
 * not install this feature (the spec's title badge is {OJS}), so it runs the
 * one scenario written for it, S9 "No 'JATS XML' and no 'Body Text'"
 * {OMP OPS}: the absence test with a positive control per assertion, in the
 * preprint server's own words: the Preprint Server Manager, a posted
 * preprint, the "Preprint" group, the preprint's page. Every other scenario
 * is the journal's, in its tree.
 * Spec: lines/stable-3_5_0/docs/specs/U48-jats-and-body-text.md
 *
 * Deliberately NOT covered, by register ID (a 🐞 is never asserted as the
 * contract, a ❓ is parked; the spec's Coverage section is the record of
 * everything else left out): A6, A7, A10, A11, A13, A20, A29, A31, A32, A33, all
 * on the journal's "JATS XML" page, which a preprint server does not have.
 *
 * Seeding: scenario endpoints only. The test runs on a scratch server with
 * throwaway accounts, as the spec's Given says, because the seeded server's
 * section stores no abstract word limit, so its "Title & Abstract", the
 * control's page, opens under an "Error" window on this version (the U40 and
 * U42 suites do the same). The preprint is posted with `published: true` and
 * no `decisions`: it is in Production from its submission (footnote v).
 *
 * Each absence is read settled, beside a control read the same way (M4,
 * M6): the publication pages once their group lists "Title & Abstract"; the
 * preprint's page once its own title heading shows (a server-rendered page,
 * complete at that point); the installed plugins once the list has loaded,
 * beside the PDF viewer's row. Waits are web-first (A5). Runs in the
 * parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');

/** The scratch server's section, with an abstract word limit stored (0: none). */
const SECTIONS = [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}];

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u48${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The preprint's page on the public site. */
function preprintUrl(contextPath, submissionId) {
    return `/index.php/${contextPath}/preprint/view/${submissionId}`;
}

test.describe('JATS & Body Text', () => {
    test('S9: no "JATS XML" and no "Body Text" on a preprint server', async ({asUser, opsApi, appContext}, testInfo) => {
        const tag = makeTag('s9', testInfo);
        const title = `Submission ${tag}`;
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                {username: manager, givenName: 'Mona', familyName: 'Manager', email: `${manager}@mail.test`, roles: ['manager']},
                {username: author, givenName: 'Ada', familyName: 'Author', email: `${author}@mail.test`, roles: ['author']},
            ],
        });
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title,
            published: true,
        });

        const page = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(page, tag, {appContext, labels: {publicationGroup: 'Preprint'}});
        await workflow.gotoEditorial(submissionId);

        // The publication pages: side menu "Preprint" lists no "JATS XML"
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

        // The public page: the preprint's page carries no "JATS XML" link
        // (Purpose). Control: the page shows the preprint's title, read by
        // role the same way.
        await page.goto(preprintUrl(tag, submissionId));
        await expect(page.getByRole('heading', {level: 1, name: title, exact: true})).toBeVisible({
            timeout: 30_000,
        });
        await expect(page.getByRole('link', {name: /JATS/})).toHaveCount(0);
        await expect(page.getByText(/JATS XML/)).toHaveCount(0);

        // The plugins: Settings › Website › "Plugins" lists no "JATS Template
        // Plugin" (Purpose). Control: the whole list, read the same two ways,
        // has "PDF.JS PDF Viewer".
        const plugins = new WebsitePluginsPage(page, tag);
        await plugins.goto();
        await expect(plugins.list.pluginRows.filter({hasText: 'PDF.JS PDF Viewer'})).toHaveCount(1);
        await expect(plugins.list.pluginRows.filter({hasText: 'JATS Template Plugin'})).toHaveCount(0);
        const installed = (await plugins.list.outline()).flatMap((category) => category.names);
        expect(installed).toContain('PDF.JS PDF Viewer');
        expect(installed).not.toContain('JATS Template Plugin');
    });
});
