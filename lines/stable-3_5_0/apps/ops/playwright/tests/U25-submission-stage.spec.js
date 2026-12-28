// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U25-submission-stage.spec.js
 *
 * Submission stage — the OPS suite of stable-3_5_0: the preprint server's
 * ABSENCE test only. OPS runs a single-stage workflow (Production only,
 * register OPS1), so no preprint ever occupies a Submission stage. S9 is
 * the spec's absence scenario, the one it runs here, with a positive control
 * per assertion (PRINCIPLES M4); the other ten are the journal's and the
 * press's.
 * Spec: lines/stable-3_5_0/docs/specs/U25-submission-stage.md
 *
 * Not covered (register IDs; PRINCIPLES M3): A2, A3, A4. (OMP1 is the
 * press's.)
 *
 * Seeding: the test builds its own scratch preprint server + one submitted
 * preprint via the scenario endpoints (throwaway users, unique tag, M5).
 * `publicknowledge` and the seeded roster are not touched.
 */
const {test, expect} = require('../support/fixtures.js');

/** Single hyphenless alphanumeric token — tag conventions in patterns.md. */
function makeTag(prefix) {
    return prefix + Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 7);
}

/** The preprint server's single stage entry (OPS1). */
const OPS_STAGES = ['Production'];

test.describe('submission stage (U25) — OPS absence', () => {
    test('S9 {OPS}: no Submission stage on a preprint server', async ({
        asUser,
        pkpApi,
    }) => {
        const tag = makeTag('u25s9');
        const manager = `m${tag}`;
        const author = `a${tag}`;

        // Scratch preprint server with a throwaway Preprint Server Manager
        // and author; one seeded (submitted, unposted) preprint — on OPS it
        // lands directly on the Production stage.
        await pkpApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
        });
        const seeded = await pkpApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
        });

        // Preprint Server Manager opens the preprint's workflow.
        const page = await (await asUser(manager)).newPage();
        await page.goto(
            `/index.php/${tag}/dashboard/editorial?workflowSubmissionId=${seeded.submissionId}`
        );

        const workflow = page.locator('[data-cy="active-modal"]');
        // Arrival: the workflow dialog opened directly on the Production
        // stage — there is no Submission stage to land on (the side-modal
        // wrapper reports visibility:hidden — anchor on inner content,
        // patterns.md pitfall 5).
        await expect(
            workflow.getByRole('heading', {name: /Workflow: Production/})
        ).toBeVisible();

        // Control: the Production stage shows its own controls, "Post the
        // preprint" and "Decline Submission", so the workflow itself is
        // working. "Decline Submission" here is the Production stage's
        // decision (register OPS1) — the shared label, not a
        // Submission-stage button.
        const actionArea = workflow.locator('[data-cy="workflow-action-items"]');
        await expect(
            actionArea.getByRole('button', {name: 'Post the preprint'})
        ).toBeVisible();
        await expect(
            actionArea.getByRole('button', {name: 'Decline Submission'})
        ).toBeVisible();

        // The workflow menu: it offers Production (control, taken the same
        // way)…
        const stageMenu = workflow.getByRole('navigation');
        await expect(
            stageMenu.getByRole('link', {name: 'Production', exact: true})
        ).toBeVisible();
        // …and no "Submission" entry (the stage-1 menu label on OJS/OMP is
        // exactly "Submission").
        await expect(
            stageMenu.getByRole('link', {name: 'Submission', exact: true})
        ).toHaveCount(0);
        // …and nothing else: the stage entries under the "Workflow" group
        // are exactly ["Production"]. The side menu is a PrimeVue PanelMenu
        // whose links carry their nesting in the indentation classes
        // (`!px-7`/`!px-9` = level 2, a stage; the group itself has none),
        // the DOM facts the shared WorkflowPage documents.
        await expect
            .poll(async () =>
                stageMenu.getByRole('link').evaluateAll((anchors) => {
                    const entries = anchors.map((a) => ({
                        label: (a.textContent || '').trim(),
                        level: /!px-(10|12|14|16)\b/.test(a.className)
                            ? 3
                            : /!px-(7|9)\b/.test(a.className)
                              ? 2
                              : 1,
                    }));
                    const start = entries.findIndex(
                        (e) => e.level === 1 && e.label === 'Workflow'
                    );
                    if (start < 0) return null;
                    const out = [];
                    for (const e of entries.slice(start + 1)) {
                        if (e.level === 1) break;
                        if (e.level === 2) out.push(e.label);
                    }
                    return out;
                })
            )
            .toEqual(OPS_STAGES);

        // The Submission stage's panels render nowhere. Positive control:
        // the Production stage's discussions panel is there under its own
        // heading, "Discussions", with its list loaded, so panels as such do
        // render. Any discussions or files panel of a Submission stage would
        // carry one of the two headings read as absent.
        await expect(
            workflow.getByRole('heading', {name: 'Discussions', exact: true})
        ).toBeVisible();
        await expect(
            workflow.locator('[data-cy="workflow-primary-items"]').getByText('No Items')
        ).toBeVisible();
        await expect(workflow.getByText('Pre-Review Discussions')).toHaveCount(0);
        await expect(workflow.getByText('Submission Files')).toHaveCount(0);

        // The decision buttons: none of the send-to-review buttons (a
        // journal's or a press's) and no "Accept and Skip Review" anywhere on
        // the screen — the whole page, not just the dialog. Control, taken
        // the same way: "Post the preprint" is found on the page.
        await expect(page.getByText('Post the preprint')).toBeVisible();
        await expect(page.getByText('Send for Review')).toHaveCount(0);
        await expect(page.getByText('Send to External Review')).toHaveCount(0);
        await expect(page.getByText('Send to Internal Review')).toHaveCount(0);
        await expect(page.getByText('Accept and Skip Review')).toHaveCount(0);
    });
});
