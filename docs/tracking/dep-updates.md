# UI dependency updates: what is open

The state of the UI dependency update (`docs/process/DEP-UPDATE.md`):
the set of pull requests waiting for review, and the packages held back. Only open items; a merged set and a package that got through are deleted.

## Open set

**2026-12-18, npm updates of `stable-3_3_0` and `stable-3_4_0`** (asked in
the thread, for pkp/pkp-lib#14066): **all merged**. 3.3:
pkp/ui-library#1105, pkp/ojs#6296, pkp/omp#2678 (2026-12-21), pkp/ops#1607
(2026-12-22). 3.4: pkp/ui-library#1106, pkp/ojs#6297, pkp/omp#2679,
pkp/ops#1608 (2026-12-21). One thing is left: OPS's `lib/ui-library`
still names the commit from before the merge on both lines (`0835635f`,
`52f73020`; the merged ones are `7f29ba6b` and `a82664be`, as OJS and OMP
have). The TinyMCE set below moves both. After that, delete this row, the
branches `dep-update-2026-12-18-3_3_0` and `dep-update-2026-12-18-3_4_0`
on the four forks, and
`docs/reports/pr-review/2026-12-18-pkp-lib-14066.md`. Known on 3.3: Snyk
is red on the apps (serialize-javascript 6.0.2, came with vue-cli 5, the
fix needs Node 20).

**2026-12-21, TinyMCE 8.12.0 on `stable-3_3_0` and `stable-3_4_0`** (asked
in the thread, for pkp/pkp-lib#14066; its comment
[7950884342](https://github.com/pkp/pkp-lib/issues/14066#issuecomment-7950884342)
is the overview). 3.3: pkp/pkp-lib#14091, pkp/ui-library#1108,
pkp/tinymce#101, pkp/ojs#6306, pkp/omp#2688, pkp/ops#1617 (rebased
2026-12-22 on the merged pkp/ops#1607). 3.4: pkp/pkp-lib#14090, pkp/ui-library#1107, pkp/tinymce#100,
pkp/ojs#6305, pkp/omp#2687, pkp/ops#1616. Branches `i14066-3_3_0` and
`i14066-3_4_0` on the bot's forks. CI, 2026-12-22: 3.4 green (ojs
51112307624, omp 51112307061, ops 51112309552). 3.3 runs its tests on
**Cypress 9.6.1** since 2026-12-22 19:13 UTC, not 9.7: 9.7's Electron 18
now and then leaves a request unsent for up to 20 seconds, on any page
(the review's item 4); the longer `cy.waitJQuery()` limit against it is
out of pkp/pkp-lib#14091 again, the shorter galley wait (OPS) stays, 9.6.1
needs it too. Heads: pkp-lib `9c44fb7cf6`, ojs `13d55f7c52`, omp
`a1e9113b81` (both still on pkp-lib `e8c2c640f6`, one OPS-only test wait
behind), ops `f458ad9386`; runs: ojs 51145986445 green but for the known
`Discussions.spec.js` #8097 flake (ci-triage) in one of 11 jobs; omp
51145989028 and ops 51149211356, **the results still to read**. The apps' pull requests
conflict each time their base's `lib/pkp` pointer moves (the automatic
"Submodule update"): rebase them, and pkp-lib's first. The Word filter
stays our own copy of TinyMCE 5.10.9's (the maintainer, 2026-12-22;
`@openregion/tinymce-word-paste-plugin` is a port of the same code). The security check ran on
2026-12-22; the merge waits for the maintainer's word. **PR review round 1**
(asked in the thread, 2026-12-22, these heads) has three items open (the fourth, the tests' held-back requests, is fixed):
browsers keep the old editor files after the update (3.3 and 3.4), the
space after an italic word lost from the title (3.4), "No tags are
available." not grayed out;
steps, causes and tried fixes in
[the review](../reports/pr-review/2026-12-22-pkp-lib-14066-tinymce.md),
whose last section names what the 3.5 update has to repeat. `stable-3_5_0`
(TinyMCE 7.9.3) is to be updated to the latest as well, after 3.3 and 3.4
(the maintainer, in the thread, 2026-12-22). Notes:
`shared/playwright/checks/sync/tinymce8-real/port-3_3/` and `port-3_4/`. On the merge: the apps' pointers move to the merged commits;
delete this row and the forks' branches.

## Held packages

| Package | Stays at | Could not reach | What failed | What would unblock it |
|---|---|---|---|---|
| cypress | 15.21.2 | 16.6.0 | 16 removes `Cypress.env()` (about 300 calls in the apps' suites, the installer step included) and `cy.exec()` (`lib/pkp/cypress/support/commands.js`, the Statistics tests), and supports Node 22+ only while CI runs Node 20 | pkp-github-actions installing each branch's own Cypress (it pins 12.17.4) on Node 22, and the suites moved to `Cypress.expose()` and `cy.task` |
| eslint | 8.57.1 | 10.17.0 | Not failed: a change of its own. Flat config, eslint-plugin-vue 10, @vue/eslint-config-prettier 10, @eslint/js and globals new, @rushstack/eslint-patch gone; the apps' own `npm run lint` breaks on their `.eslintrc.cjs` (a trial config reproduces today's result exactly) | A run (or the maintainer) taking it with an `eslint.config.js` in each app; the trial's findings in ui-library#1104's "Held" |
