// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U46-galleys.spec.js
 *
 * Galleys — OMP suite. A press installs no galleys (the spec's title badge
 * is {OJS OPS}), so the press runs the one scenario written for it, S5 "No
 * galleys on a press" {OMP}: the absence test with a positive control per
 * assertion (RUNBOOK multi-app rule 3), in the press's own words: the Press
 * Manager, a monograph, "Publication Formats". S1–S4 and S6–S9 are the
 * journal's and the preprint server's, in those trees.
 * Spec: lines/stable-3_5_0/docs/specs/U46-galleys.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract; the spec's Coverage section is the
 * record of everything else left out):
 * - A1, A5, A6, A7, A8, A10, A11, A12, A13, OJS4, OJS5, OPS2, OPS3: all on
 *   the "Galleys" page, its window or its readers' side, which a press does
 *   not have.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. The monograph is a scratch submission of the seeded press
 * (which has none), submitted by the seeded Author with a unique tag (M5),
 * as footnote s says; `galleys` is never sent, the press refusing it.
 *
 * The absence is read on a settled side menu: the menu draws its entries in
 * one pass, and the pages under "Publication" are read once "Publication
 * Formats", the control, is on screen in the same list. The missing
 * "Galleys" entry and the control are read the same two ways, and the
 * control's page then opens (M4, M6). Waits are web-first (A5). Runs in the
 * parallel `omp` project: nothing here changes the press.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');

const PRESS = 'publicknowledge';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u46${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

test.describe('galleys', () => {
    test('S5: no galleys on a press', async ({asUser, ompApi, appContext}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: PRESS,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
        });

        const page = await (await asUser('manager.maya')).newPage();
        const workflow = new WorkflowPage(page, PRESS, {appContext});
        await workflow.gotoEditorial(submissionId);

        // Control: the pages under "Publication" in the side menu offer
        // "Publication Formats" (Purpose). On screen, it also says the list
        // is drawn and unfolded for the read below.
        await workflow.revealPublicationEntry('Publication Formats');
        const pages = await workflow.publicationPages();
        expect(pages).toContain('Publication Formats');

        // The same list includes no "Galleys" (Purpose), read the same two
        // ways.
        expect(pages).not.toContain('Galleys');
        await expect(workflow.pageLink('Galleys')).toHaveCount(0);

        // The control's page opens, and the menu still has no "Galleys".
        await workflow.selectPage('Publication Formats');
        await expect(workflow.pageLink('Publication Formats')).toBeVisible();
        await expect(workflow.pageLink('Galleys')).toHaveCount(0);
    });
});
