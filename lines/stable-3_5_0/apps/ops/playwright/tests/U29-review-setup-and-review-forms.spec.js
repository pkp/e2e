// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U29-review-setup-and-review-forms.spec.js
 *
 * Review setup & review forms — the OPS ABSENCE test, spec scenario 11.
 * Spec: lines/stable-3_5_0/docs/specs/U29-review-setup-and-review-forms.md
 *
 * OPS installs no review stage (spec footnote b), so its Settings › Workflow
 * screen has no "Review" tab and nothing in the spec has a screen on a
 * preprint server. Per RUNBOOK multi-app rule 3 the whole feature costs OPS
 * this ONE absence test, with a positive control per assertion (PRINCIPLES
 * M4): the same Workflow Settings screen, reached the same way (the
 * sidebar's Settings group, then a typed address), renders its three tabs.
 * The scenario's own control, the "Review" tab on the seeded journal and
 * press, is on the other apps' installs: S12 of the OJS and OMP suites.
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of the rest): A27 (the browser's Back over the tabs, which a
 * preprint server shares). Every other register entry names a journal or
 * press screen a preprint server lacks.
 *
 * Seeding: none. The test reads the seeded `publicknowledge` server as its
 * Preprint Server Manager and changes nothing there (PRINCIPLES A1).
 */
const {test, expect} = require('../support/fixtures.js');

/** The seeded preprint server (bilingual, so its addresses carry the language). */
const SERVER = '/index.php/publicknowledge/en';

/** The Workflow Settings tabs a preprint server installs, in order (spec footnote b). */
const OPS_WORKFLOW_TABS = ['Submission', 'Preprint Server Library', 'Emails'];

/**
 * The Workflow Settings page's top tab strip: the first tablist in the main
 * region.
 */
function workflowTabs(page) {
    return page.locator('main').getByRole('tablist').first().getByRole('tab');
}

/**
 * The absence assertion, bounded by its positive control taken the same
 * way: the tab strip that has just rendered exactly the three installed
 * tabs is the one with no "Review" tab, and no review side tab's panel or
 * heading is anywhere on the page.
 */
async function expectNoReviewTab(page) {
    const tabs = workflowTabs(page);
    await expect(tabs).toHaveText(OPS_WORKFLOW_TABS);
    await expect(tabs.filter({hasText: /^Review$/})).toHaveCount(0);
    await expect(page.locator('#reviewSetup, #reviewerGuidance')).toHaveCount(0);
    await expect(
        page.locator('main').getByText(/Review Forms|Reviewer Guidance|Reviewer Recommendations/)
    ).toHaveCount(0);
}

test.describe('review setup & review forms (U29) — OPS absence', () => {
    test('S11 {OPS}: no review settings on a preprint server', async ({asUser}) => {
        const page = await (await asUser('manager.maya')).newPage();

        // ── Via the sidebar (Actors row 1) ──────────────────────────────────
        // Positive control: the manager's typed Editor Dashboard address
        // renders the backend sidebar, whose collapsed "Settings" group,
        // opened, lists "Workflow" and leads to Workflow Settings.
        const editorial = await page.goto(`${SERVER}/dashboard/editorial?currentViewId=active`);
        expect(editorial && editorial.status()).toBe(200);
        const sidebar = page.getByRole('navigation', {name: 'Site Navigation'});
        await expect(sidebar.getByText('Editor Dashboard')).toBeVisible();
        await sidebar.getByRole('button', {name: 'Settings', exact: true}).click();
        await sidebar.getByRole('link', {name: 'Workflow', exact: true}).click();
        await page.waitForURL(/\/management\/settings\/workflow/);
        await expect(page.getByRole('heading', {level: 1, name: 'Workflow Settings'})).toBeVisible();
        await expect(workflowTabs(page).first()).toHaveAttribute('aria-selected', 'true');

        // Absence: the three installed tabs and no "Review" among them.
        await expectNoReviewTab(page);

        // ── The typed review address ────────────────────────────────────────
        // A typed two-part review address (`#review/reviewSetup`; the side
        // tabs themselves write `#reviewSetup`) opens the same screen on a preprint
        // server: the hash is kept, "Submission" stays selected, and no
        // review side tab or its panel appears. Positive control, taken the
        // same way: the typed address answers 200 with the three tabs. (Leave
        // the page first: a hash-only address on the open page is a
        // same-document change with no response.)
        await page.goto(`${SERVER}/index`);
        const typed = await page.goto(`${SERVER}/management/settings/workflow#review/reviewSetup`);
        expect(typed && typed.status()).toBe(200);
        expect(page.url()).toContain('/management/settings/workflow#review/reviewSetup');
        const tabs = workflowTabs(page);
        await expect(tabs.filter({hasText: 'Submission'})).toHaveAttribute('aria-selected', 'true');
        await expectNoReviewTab(page);
    });
});
