# A section or series editor limited to recommendations cannot open a new review round

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: none (code; fixed there by `pkp/pkp-lib#12037`)
  - 3.3: none (code; every editor of the stage had the link)
- **Introduced** `pkp/pkp-lib#7631` for `pkp/pkp-lib#7265` · [f75706ba57](https://github.com/pkp/pkp-lib/commit/f75706ba57d498fe981584edb2f999a0ac4aaefa) · 2022-01-18 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#12035 (open), this report's origin; its fix pkp/pkp-lib#12037 is merged on 3.4 only and is not enough for `main` and 3.5 (Proposed fix, "Alternatives"); pkp/omp#2312 and pkp/ojs#5218 (open, for 3.4) only point the apps at that pkp-lib fix, which their 3.4 branches already have; pkp/pkp-lib#10427 (open) is the same fault reported earlier, with pkp/ojs#4444 and pkp/pkp-lib#10452 (open, for `main`, from 2024), which start like the fix proposed here but leave out OMP and today's workflow page
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), rows `#12035` and `#10427`
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A section editor (on a press, a series editor) assigned to a submission
as "Only allowed to recommend an editorial decision" has no "Create New
Review Round" button in the review stage. They could open a new round
themselves in 3.3, and can again in 3.4 since 3.4.0-11. On a press both
Internal and External Review are affected.

No data is lost, but the review waits until a manager, or an editor
assigned without the limit, opens the round. The screen does not say so.

The 3.4 fix does not bring the button back on 3.5 and `main`, where the
workflow page is a new one: they need changes in OJS, OMP and the shared
interface code.

## Impact

- **Lost**: time, no data. The editor who runs the reviews has to ask a
  colleague before the next reviewers can be invited.
- **Who**: every editor whose assignment, or whose role, is limited to
  recommendations, each time a submission needs another round.
- **Way round**: an editor assigned without the limit presses "Create New
  Review Round". So can a manager, without being assigned to the
  submission first.

Medium: a step of the review process is closed to the editor in charge
of it, but every journal and press has a manager who can take it on
screen. It would be high if nobody could.

## Steps to reproduce

Preconditions: PKP's default test dataset for `main` or `stable-3_5_0`,
OJS or OMP. In it `minoue` is limited to recommendations on the
submission used here, and `dbarnes` is not.

1. Sign in as `minoue` (password `minoueminoue`) and open submission 2,
   "The influence of lactation on the quantity and quality of cashmere
   production", in Review, Round 1. [OMP: book 6, "The Information
   Literacy User's Guide", in Internal Review, Round 1.]
2. Read the buttons at the top right of the round.
3. Sign in as `dbarnes`, open the same submission and press "Create New
   Review Round". Copy the address of the page that opens and leave it
   without recording.
4. Sign in as `minoue` and open that address.

On a press, for External Review:

5. Sign in as `dbarnes`, open book 6, press "Send to External Review",
   then "Continue" and "Record Decision".
6. Take steps 1 to 4 again on External Review, Round 1.

**Expected**: at step 2 `minoue` has "Create New Review Round" beside the
recommendation controls. Pressing it and recording the decision opens
Round 2.

**Observed**: at step 2 there is only the "Recommendation" box, reading
"Accept Submission" (the recommendation already made) with "Change
decision". At step 6, where `minoue` has made no recommendation yet,
there are only "Recommend Revisions", "Recommend Accept" and "Recommend
Decline". At step 4 the page is refused:

```
You do not have permission to record this decision on this submission.
```

`dbarnes` has "Create New Review Round" on the same round.

## Cause

Which decisions an editor limited to recommendations may take is a list
each app keeps:
`APP\decision\Repository::getDecisionTypesMadeByRecommendingUsers()`
(OJS `classes/decision/Repository.php` line 93, OMP line 138). It names
"Send for Review" (OMP: "Send to Internal Review") for the Submission
stage and nothing for the review stages. Two places read that list, and
a third, the button, does not:

- **The refusal.** `DecisionAllowedPolicy::effect()` in pkp-lib permits a
  limited editor the recommendations and the decisions on that list, so
  a new round is refused, on the decision page and in the API.
- **The submission's data.** `getAvailableEditorialDecisions()` in each
  app's `classes/submission/maps/Schema.php` (OJS line 136, OMP line 196)
  reads the list on the Submission stage only.
- **The missing button.** The workflow page in ui-library branches on
  `currentUserCanRecommendOnly` alone. A limited editor gets the
  recommendation controls, and "Create New Review Round" sits in the
  branch for everybody else. The page asks neither the list nor
  `isDecisionAvailable()` for a limited editor, so naming the round on
  the list changes nothing on screen by itself.
  `workflowConfigEditorialOJS.js` (line 462) holds this branch for a
  journal's review stage and for a press's External Review, which
  `useWorkflowConfigOMP.js` takes from it; `workflowConfigEditorialOMP.js`
  (line 300) holds it for Internal Review.

On 3.3 the review tab built its "New Review Round" link for every editor
of the stage, and `EditorDecisionAccessPolicy` did not look at the limit.
The rewrite of the editorial decisions (`pkp/pkp-lib#7265`) replaced that
policy with `DecisionAllowedPolicy`, which allowed a limited editor
recommendations alone. "Send for Review" was lost the same way and given
back by `pkp/pkp-lib#8719`, which added the list; the new round was not
put on it. 3.4 kept the link and refused it; since 3.5 the new workflow
page does not show it either.

## Proposed fix

Name the new round on the list, pass the list on in the submission's
data for the review stages too, and have the workflow page show the
button when that data offers the round
([fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommending-editor-cannot-open-round/fix-ojs.diff),
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommending-editor-cannot-open-round/fix-omp.diff)).
pkp-lib needs no change, because its policy already asks the list. It is
a proposal; the team decides.

**The list**: each app's `getDecisionTypesMadeByRecommendingUsers()` (OJS
shown; OMP also names `NewInternalReviewRound` for Internal Review):

```diff
                     new SendExternalReview()
                 ];
+                break;
+            case WORKFLOW_STAGE_ID_EXTERNAL_REVIEW:
+                $recommendatorsAvailableDecisions = [
+                    new NewExternalReviewRound()
+                ];
+                break;
```

**The submission's data**: each app's `getAvailableEditorialDecisions()`:

```diff
-        if ($isOnlyRecommending && $stageId == WORKFLOW_STAGE_ID_SUBMISSION) {
-            $decisionTypes = Repo::decision()->getDecisionTypesMadeByRecommendingUsers($stageId);
+        if ($isOnlyRecommending) {
+            // a recommending editor is offered nothing on a declined submission
+            if ($submission->getData('status') !== Submission::STATUS_DECLINED) {
+                $decisionTypes = Repo::decision()->getDecisionTypesMadeByRecommendingUsers($stageId);
+            }
         } else {
```

This has to go with the change to the list. `checkDecisionPermissions()`
counts a limited editor as able to decide on any stage the list names,
and the `else` branch would then put every decision of the review stage
in the submission's data. For the same reason the "Return to Done" block
further down gets `!$isOnlyRecommending`.

**The button**: both ui-library files add "Create New Review Round" beside
the recommendation controls, shown when `isDecisionAvailable()` says so,
as the other buttons are. The OJS file covers a journal's review stage
and a press's External Review, the OMP file Internal Review.

Tried on `main`, OJS and OMP. With the fix, `minoue` has the button on
every round of the Steps, records the decision ("Review Round Created")
and lands on Round 2. The other limits hold: `minoue` gets no other
decision button, and the pages of the other decisions (accept, decline,
request revisions, cancel the round; on a press, send to External Review)
are still refused. The buttons of `dbarnes` and `dbuskins`, who may
decide, are the same with the fix in and out.

On a declined submission `minoue` has no "Create New Review Round", but
only the button is withheld. `DecisionAllowedPolicy` does not look at the
submission's status, so the server would accept the decision from its
address, as it already does from editors who may decide (read in the
code).

**A question for the team**: should a limited editor open a round when
no editor who may decide is assigned? With the fix they can: the button
shows under "You can not make a recommendation until an editor is
assigned with permission to record a decision.", and the server accepts
the decision (read in the code). The fix leaves it so because 3.3 and the
3.4 fix allow it, and because "Send for Review" already works that way on
the Submission stage.

**Alternatives**

- Carry `pkp/pkp-lib#12037` over as it is. Tried on `main`, OJS and OMP:
  the decision's page opens for `minoue`, but the workflow still has no
  button leading to it, because the page that replaced 3.4's decides on
  its own what to show (3.5 has the same page and the same branch, read
  in the code). It also writes the rule into the policy, beside the list
  made for it.
- Finish `pkp/ojs#4444` and `pkp/pkp-lib#10452`. The first names the round
  on OJS's list, as proposed here. The second changes
  `PKPWorkflowHandler::editorDecisionActions()` and
  `editorialLinkActions.tpl`, which `main` no longer has. Neither
  touches OMP, the submission's data or the new workflow page.
- Add the button in ui-library for every limited editor without asking
  the submission's data: it would show on a declined submission too.

**What goes with it**

- No stored data to repair.
- `pkp/e2e#1093`: on a published OJS submission a limited editor is
  offered a "Return to Workflow" that the server refuses. The change to
  the submission's data removes that button too (seen in the trial on OJS
  submission 1), since the list names nothing for the Done stage.
- A limited editor on a declined submission in the Submission stage is
  no longer offered "Send for Review" (OMP: "Send to Internal Review");
  read in the code. An editor who may decide has "Revert Decline" there,
  and "Delete" as well when they are a manager or administrator.
- Plugins: when a plugin adds a decision for a stage other than
  Submission through the `Workflow::RecommendatorDecisions` hook, the
  current code puts all of that stage's decisions in a limited editor's
  submission data. With the fix it puts only the added one there.
- Backport: the same changes fit `stable-3_5_0`, which has no "Return to
  Done" block. Not tried there.
- Test: an end-to-end test in which a limited editor opens Round 2 on a
  journal and on a press's Internal Review, and still has no other
  decision button.

Medium: a few lines each, but in three repos (OJS, OMP and ui-library),
with a test; the merged 3.4 fix saves none of it.

## Evidence

- The kept script walks the Steps:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommending-editor-cannot-open-round/walk.js),
  helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommending-editor-cannot-open-round/lib.js).
  On an install freshly loaded from the default dataset, from a pkp-e2e
  checkout (`PROBE_FEATURE` is the name the install was prepared under
  with `npm run fleet-prep -- --feature <name> --dataset --reset`):
  `PROBE_FEATURE=<name> PROBE_AGENT=<id> node bin/probe.js <ojs|omp> shared/playwright/checks/issues/recommending-editor-cannot-open-round/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5 and `MODE=nb` for the
  neighbour check or `MODE=wr` for the way round (`rvaca`, a manager not
  assigned to the submission, opens Round 2; walked on `main`, OJS and
  OMP), each on a fresh load of its own.
- The fix:
  `node bin/try-fix.js apply shared/playwright/checks/issues/recommending-editor-cannot-open-round/fix-ojs.diff ojs`
  (`fix-omp.diff omp` for the press). The 3.4 change carried to `main`'s
  policy is
  [pr-12037.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommending-editor-cannot-open-round/pr-12037.diff).
- No server error and no script error in any walk.
- Walked on PostgreSQL, pkp/datasets afb4690c (2026-12-22). `main`: ojs
  feb8569a37, omp c217900959 (lib/pkp 9329705245; lib/ui-library
  2d8999b932 in OJS, f8f56a674f in OMP). 3.5: ojs b1c1313f99, omp
  b753518463 (lib/pkp eb51e78f65, lib/ui-library 0f33b2fca9). The fault
  does not depend on the database.
- 3.4, read in the code (ojs 8d2cf9351c, omp e9f020aaa, lib/pkp
  9730295753): `PKPWorkflowTabHandler` builds `newRoundUrl` for every
  editor of the stage, and `DecisionAllowedPolicy::effect()` permits
  `NEW_EXTERNAL_ROUND` and `NEW_INTERNAL_ROUND`
  ([12b95cc170](https://github.com/pkp/pkp-lib/commit/12b95cc170d8e59d9a5bcaa77bb027d99c31a61d),
  [297e2a9456](https://github.com/pkp/pkp-lib/commit/297e2a9456bb89bdd54160af0ddc28a042ea8de2)),
  first in the tag `3_4_0-11`. Releases 3.4.0 to 3.4.0-10 show the link
  and refuse it.
- 3.3, read in the code (ojs 57a4f64f2a, omp 09af213a7, lib/pkp
  d37257454f): `PKPWorkflowTabHandler.inc.php` builds the `newRound` link
  without a look at the limit, and `EditorDecisionAccessPolicy` asks only
  for access to the stage and an editor assigned to it. OMP's
  `saveNewReviewRound()` serves both review stages.
- Introduced: `git log -S` on the policy's recommend-only test leads
  through the rename to f75706ba57, whose PR is `pkp/pkp-lib#7631`. The
  list came with
  [98353bf13f](https://github.com/pkp/pkp-lib/commit/98353bf13f)
  (`pkp/pkp-lib#8719`), the workflow page's branch with ui-library
  [f77229c3b](https://github.com/pkp/ui-library/commit/f77229c3b).
- That the round should be open to these editors is the team's own
  decision: `pkp/pkp-lib#12037` was merged on 3.4 with a comment on the
  issue that 3.5 and `main` need it too.
- Upstream search, 2026-12-23: pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, issues and PRs, by "recommend only" and "recommendOnly"
  with new (review) round, and by `DecisionAllowedPolicy`,
  `getDecisionTypesMadeByRecommendingUsers` and
  `Workflow::RecommendatorDecisions`.
- Not driven: 3.4 and 3.3; the fix on 3.5; "Return to Done" for a limited
  editor on a submission sent back from Done to a review stage; the
  Submission stage of a declined submission; a submission with no editor
  who may decide. OPS has no review stage.
