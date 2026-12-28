# An editor who is also a submission's author lands in its editorial view from a discussion email, and its controls fail

- **Severity** low
- **Effort** small
- **Kind** intention gap
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; no editorial dashboard, the workflow page refuses them)
  - 3.3: none (code; as 3.4)
- **Introduced** `pkp/ui-library#364` for `pkp/pkp-lib#7495` · [0034beaf80](https://github.com/pkp/ui-library/commit/0034beaf8079b3c8ab2df0aba6ee5dac5cb8b28f) · 2024-06-18 (the dashboard opens a submission from its address, for anyone), `pkp/ui-library#412` for `pkp/pkp-lib#7495` · [f77229c3bf](https://github.com/pkp/ui-library/commit/f77229c3bf383292c840fe98c77dba66cac6402b) · 2024-09-19 (what it opens becomes the editorial workflow) and `pkp/ui-library#547` for `pkp/pkp-lib#10768` · [2805cd9d46](https://github.com/pkp/ui-library/commit/2805cd9d46194ed6e180412ed706201ca8850666) · 2025-03-06 (the "cannot access" rule, applied to the list only) · Jarda Kotěšovec (jardakotesovec)
- **Upstream** none found (2026-12-28)
- **Tracked in** spec U24 [A12](https://github.com/pkp/e2e/blob/main/docs/specs/U24-workflow-screen-and-stage-access.md#a12), [A13](https://github.com/pkp/e2e/blob/main/docs/specs/U24-workflow-screen-and-stage-access.md#a13), [OPS6](https://github.com/pkp/e2e/blob/main/docs/specs/U24-workflow-screen-and-stage-access.md#ops6)
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-28: walked again at every stage, which widened the reach;
the mailed discussion can be answered in that view, so the severity goes
from medium to low.

## Summary

When someone with an editorial role is also the author of a submission,
and is assigned to it only as its author, the link at the end of every
discussion email about it ("Reply to this comment at #…") opens the
submission's editorial view instead of their author's view.

There they can read and answer the discussion, but an "Error" dialog,
"You are not allowed to access these files.", covers every review round,
"Copyediting" and "Production" of a journal or press until they press
"OK", and "Schedule For Publication" or "Post the preprint" does nothing.
Managers and editors, on a preprint server too, are also offered the
decision buttons, and each one ends on a refusal; section editors, series
editors, moderators and assistants are not offered them.

One missing check lies behind all of it: the dashboard's list keeps these
users out of the editorial view, and the address the email links does not.

## Impact

- **Lost**: nothing is lost, and a refused decision records nothing. The
  view shows the author controls they may not use, and lacks what they
  have as the author: their publication pages, the editor's
  notifications and the response to the reviewers.
- **Who**: anyone with an editorial or assistant role in the journal,
  press or server who is assigned to a submission there only as its
  author: an editor's own editorial, a manager's article.
- **Way round**: open the submission from "My Submissions". The notice
  that says so is on the editorial dashboard's list, which the email's
  link skips; the view it opens does not name the way.

Low: the task the email asks for gets done in the view it opens, and the
controls refused there are ones the author is not meant to have. It would
be medium if the author could not answer the discussion there, or if
the view recorded something wrong.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, or the one for `stable-3_5_0`
  (the same users and submission numbers), journal `publicknowledge`. The
  steps are for OJS; OMP and OPS differ where the brackets say.
- `ccorino` (Carlo Corino), the author of submission 2 "The influence of
  lactation on the quantity and quality of cashmere production" (Review,
  round 1), holds the "Journal editor" role. To give it: sign in as
  `admin`, Settings › Users & Roles › "Invite to a role", search
  `ccorino@mailinator.com`, "Search User", choose "Journal editor" in the
  new role row with today's date as its start, "Save And Continue",
  "Invite user to the role". Sign out, open the link in the invitation
  email to `ccorino@mailinator.com` (nobody signed in) and press "Accept
  And Continue to …".
- [OMP: `afinkel` (Alvin Finkel), author of submission 2 "The West and
  Beyond: New Perspectives on an Imagined Region" (External Review,
  round 1), given "Press editor". OPS: `ccorino`, author of preprint 1
  "The influence of lactation on the quantity and quality of cashmere
  production" (Production), given "Preprint Server manager".]
- Steps 1 to 7 show the whole fault with that one user. Steps 8 to 12
  only show its reach, and need the authors of submissions at other
  stages, each given a role the same way:

  | App | Author | Submission | Role given |
  |---|---|---|---|
  | OJS | `dsokoloff` | 7, Review, with reviewers | "Journal editor" |
  | OJS | `ckwantes` | 3, Copyediting | "Journal editor" |
  | OJS | `ddiouf` | 5, Production | "Production editor" |
  | OJS | `vkarbasizaed` | 17, published | "Journal manager" |
  | OJS | `vwilliamson` | 18, declined | "Journal editor" |
  | OMP | `lelder` | 12, Internal Review, with reviewers | "Press editor" |
  | OMP | `aclark` | 1, Copyediting | "Press editor" |
  | OMP | `bbeaty` | 4, Production | "Production editor" |
  | OMP | `callan` | 5, published | "Press manager" |
  | OPS | `ddiouf` | 4, declined | "Preprint Server manager" |
  | OPS | `ckwantes` | 2, posted | "Preprint Server manager" |

From the discussion email:

1. Sign in as `dbarnes`. Open submission 2 [OPS 1] at "Review Round 1"
   [OMP "External Review" round 1; OPS "Production"].
2. Under "Review Tasks & Discussions" [OPS "Production Tasks &
   Discussions"] press "Add", name it "Proof query", tick Carlo Corino
   [OMP Alvin Finkel], type a message, "Save". [3.5: "Add discussion"
   under "Review Discussions", OPS "Discussions", and "OK".] Sign out.
3. Sign in as `ccorino` [OMP `afinkel`]. In the email "Proof query",
   press the link "#2 Corino" [OMP "#2 Finkel et al.", OPS "#1 Corino"]
   in its last line.

From the dashboard and the address:

4. Open "Active submissions". Submission 2 [OPS 1] has no "View" button.
5. Open `/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=2`
   [OPS `…=1`].
6. [OJS, OMP] Press "OK" on the dialog over the panel. Press "Request
   Revisions", then "Next" in its window. Open the address again and press
   "Accept Submission"; do the same with the other decision buttons.
7. [OPS] Press "Post the preprint", then "Decline Submission".

At the other stages, each author signed in and their own submission opened
at the address of step 5 with its number:

8. [OJS, OMP] As the author of the submission in Production, press each
   entry under "Workflow" in turn, the review rounds included ("OK" on
   each dialog). Do the same on the one in Copyediting and the published
   one.
9. Press each decision button, opening the address again after each:
   - [OJS 3, OMP 1, in Copyediting] "Send To Production" and "Move to
     Review" [3.5 "Cancel Copyediting"];
   - [OJS 5, OMP 4, in Production] "Move To Copyediting" [3.5 "Back To
     Copyediting"];
   - [OJS 18, OPS 4, declined] "Revert Decline";
   - [OMP 12, Internal Review] "Request Revisions", "Send to External
     Review", "Accept Submission", "Create New Review Round" and "Decline
     Submission".
10. [OJS, OMP] On the submission in Production press "Schedule For
    Publication"; on OJS `main` also on "Submission" of the declined one.
    [OPS] On the declined preprint press "Post the preprint".
11. [`main`; 3.5 has no such button] On the published submission press
    "Return to Workflow", then "Confirm".
12. [OJS, OMP] On the submission with reviewers press "Add Reviewer",
    "Upload" beside "Revisions Uploaded", and "Edit", "Unassign Reviewer",
    "Email Reviewer", "History" and "Editorial Notes" in the first
    reviewer's "More Actions". No revisions have been requested on it.

The author who is also the submission's editor, the case that must stay
as it is:

13. Sign in as `dbarnes`, open OJS submission 10 [OMP 16, OPS 4] and
    under "Participants" press "Assign"; assign its author `jnovak` [OMP
    `mpower`, OPS `ddiouf`] as "Journal editor" [OMP "Press editor", OPS
    "Preprint Server manager"], a role given to them first as above.
    Signed in as that author, open the submission at its editorial
    address.

**Expected**: steps 3, 5 and 8 open the author's view of the submission,
the one `/index.php/publicknowledge/en/dashboard/mySubmissions?workflowSubmissionId=2`
shows, where the notice in step 4 sends them ("To view it, go to "My
Submissions""). The buttons of steps 6, 7 and 9 to 12 are not on this
user's screen at all. Step 13 opens the editorial view, and it works.

**Observed**: the email's last line reads

```
Reply to this comment at #2 Corino ( …/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=2 ) or unsubscribe ( … ) from emails sent by Journal of Public Knowledge
```

Step 4 shows, in the submission's row:

```
You cannot access this submission as a Journal Manager since you are the author. To view it, go to "My Submissions"
```

Steps 3 and 5 open the editorial view: "Workflow: Review (Round 1)"
[OMP "External Review (Round 1)", OPS "Production"], the decision
buttons "Request Revisions", "Accept Submission", "Create New Review
Round", "Cancel Review Round", "Decline Submission" [OPS "Post the
preprint", "Decline Submission"], "Add Reviewer", and a "Participants"
list without "Assign". On OJS and OMP an "Error" dialog sits over it:

```
Error
You are not allowed to access these files.
OK
```

The panel behind it asked for the round's review files and was refused:

```
GET /index.php/publicknowledge/api/v1/submissions/2/files?fileStages=4&reviewRoundIds=2
403 {"error":"You are not allowed to access these files."}
```

After "OK", "Files for Review" reads "No Items". The discussion of step
2 opens from "Review Tasks & Discussions", and `ccorino` can read it and
answer it there; `dbarnes` then sees the answer. "Next" in step 6 leaves
the panel for the page "You do not have permission to record this
decision on this submission."
(`/index.php/publicknowledge/en/user/authorizationDenied?message=editor.submission.workflowDecision.disallowedDecision`).
The other decision buttons go straight to that page, with no window
first, and so does "Decline Submission" in step 7. "Post the preprint"
does nothing: no window, no notice, the panel stays on "Production".

At the other stages:

- **Step 8**: the same "Error" dialog comes up on every review entry and
  round (both of the press's, internal and external), on "Copyediting" and
  on "Production", once the submission has reached them, and not on
  "Submission". Each time the entry's request for files answers 403 with
  the same text: `fileStages=4` on a journal's or external round, `19` on
  an internal one, `6` on "Copyediting", `11` on "Production".
- **Step 9**: every button goes straight to the page of step 6. Nothing
  is recorded.
- **Step 10**: nothing happens, as with "Post the preprint" in step 7.
- **Step 11**: an "Error" window reads "You do not have permission to
  record this decision on this submission."
  (`POST …/submissions/17/decisions` answers 401). The submission stays
  published and the button is still there after a reload.
- **Step 12**: each opens a window that holds only a refusal: "You are
  not allowed to add and edit these files." for "Upload" (once the
  editor has requested revisions, the author's upload opens there and
  works), "You don't currently have access to that stage of the
  workflow." for the others. The reviewers' rows show no name.

Control: `dbarnes` on the same address sees the round's file in "Files
for Review" (OJS file 14, OMP "chapter1.pdf" and the other chapters),
and on OPS "Post the preprint" opens "Preprint: Title & Abstract" for
them. On the journal's and the press's submission in Production they get
no dialog, and "Schedule For Publication" opens "Publication: Title &
Abstract". The author of step 13 gets a working editorial view, with no
dialog.

Given "Section editor" [OMP "Series editor", OPS "Moderator"] or
"Copyeditor" [OPS "Editorial Board Member"] instead, the author gets the
same view at step 5, with the "Error" dialog and no decision buttons. On
OPS there is no dialog, and the only button is "Post the preprint".

## Cause

The rule that keeps such a user out of the editorial view is applied
only to the dashboard's list. `pkp/pkp-lib#10768` set it: a manager
assigned to a submission as its author or reviewer, and not in an
editorial role, does not open it from the editorial dashboard; one
assigned both as author and as editor keeps the editorial view.
`DashboardCellSubmissionActions.vue` hides the row's "View" for them
([DashboardCellSubmissionActions.vue#L32-L56](https://github.com/pkp/ui-library/blob/99abe2529078b1cf9b8f0d7c0c67c2fce2d2e020/src/pages/dashboard/components/DashboardTable/DashboardCellSubmissionActions.vue#L32-L56)),
and the editorial activity column shows `dashboard.noAccessBeingAuthor`
in its place
([useDashboardConfigEditorialActivity.js#L53](https://github.com/pkp/ui-library/blob/99abe2529078b1cf9b8f0d7c0c67c2fce2d2e020/src/pages/dashboard/composables/useDashboardConfigEditorialActivity.js#L53)).

The address goes round that rule. The dashboard page opens the workflow
for whatever `workflowSubmissionId` the address carries
([dashboardPageStore.js#L508-L510](https://github.com/pkp/ui-library/blob/99abe2529078b1cf9b8f0d7c0c67c2fce2d2e020/src/pages/dashboard/dashboardPageStore.js#L508-L510)),
in the editorial configuration of the workflow
(`workflowConfigEditorialOJS.js` and its OMP and OPS extensions).
`PKPDashboardHandler` serves `dashboard/editorial` to anyone holding a
site administrator, manager, sub-editor or assistant role in the context
([PKPDashboardHandler.php#L96-L99](https://github.com/pkp/pkp-lib/blob/f37a174626897ca12ab2066c27d159765c8c970a/pages/dashboard/PKPDashboardHandler.php#L96-L99)),
and `editorial()` itself checks nothing
([#L371-L374](https://github.com/pkp/pkp-lib/blob/f37a174626897ca12ab2066c27d159765c8c970a/pages/dashboard/PKPDashboardHandler.php#L371-L374)).
The discussion email links that address for every recipient: its footer,
`emails.footer.unsubscribe.discussion`, uses `{$submissionUrl}`, which
`SubmissionEmailVariable::getSubmissionUrl()` always builds as
`dashboard/editorial`.

Everywhere else this user is the submission's author.
`Repo::user()->getAccessibleWorkflowStages()` gives the manager roles
only to a user with no assignment on the submission
([user/Repository.php#L260-L266](https://github.com/pkp/pkp-lib/blob/f37a174626897ca12ab2066c27d159765c8c970a/classes/user/Repository.php#L260-L266)),
so for this user it returns the Author role for every stage, and the
older workflow addresses refuse them through
`UserAccessibleWorkflowStageRequiredPolicy`. The submission's stages
carry `currentUserAssignedRoles` = Author, so the view shows no
"Activity Log" and no publication pages. The failures follow:

- **The files.** Each stage's file panel asks for its own file stage:
  "Files for Review" for 4 (a journal's or external round) or 19 (an
  internal round), "Draft Files" in Copyediting for 6, "Production Ready
  Files" for 11. `PKPSubmissionFileController::getMany()` takes the
  allowed file stages from
  `Repo::submissionFile()->getAssignedFileStages()` for the roles of
  `getAccessibleWorkflowStages()`, which adds those four only for an
  editorial assignment
  ([submissionFile/Repository.php#L657-L709](https://github.com/pkp/pkp-lib/blob/63c92db834f289bd52ff6bb4b2e995345e630beb/classes/submissionFile/Repository.php#L657-L709)),
  and answers 403
  ([PKPSubmissionFileController.php#L230-L248](https://github.com/pkp/pkp-lib/blob/f37a174626897ca12ab2066c27d159765c8c970a/api/v1/submissions/PKPSubmissionFileController.php#L230-L248)).
  The panel shows that answer as the "Error" dialog.
- **The decisions.** The buttons come from the submission's
  `availableEditorialDecisions`. `Schema::checkDecisionPermissions()`
  looks for an editorial stage assignment and, finding none, falls back
  to the user's manager-level group
  ([maps/Schema.php#L1218-L1231](https://github.com/pkp/pkp-lib/blob/f37a174626897ca12ab2066c27d159765c8c970a/classes/submission/maps/Schema.php#L1218-L1231)),
  without asking whether the user is assigned in another role.
  `DecisionAllowedPolicy` finds the Author assignment on the stage,
  skips it as not editorial and refuses. "Return to Workflow" is one of
  these decisions: the Author group is given the Done stage too (stage 6
  in each app's `registry/userGroups.xml`), so the same policy refuses
  it. A section editor or assistant has no manager-level group, so no
  buttons.
- **"Schedule For Publication" and "Post the preprint".** They are not
  decisions: the editorial configurations offer them to everyone, on OJS
  in Submission (`main` only) and Production
  ([workflowConfigEditorialOJS.js#L711-L722](https://github.com/pkp/ui-library/blob/2d8999b9320ce2b47c99dafbabd6945ee8e2a5b6/src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js#L711-L722),
  which a press shares for Production), on OPS in Production
  ([workflowConfigEditorialOPS.js#L117-L133](https://github.com/pkp/ui-library/blob/99abe2529078b1cf9b8f0d7c0c67c2fce2d2e020/src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOPS.js#L117-L133)),
  and pressing one moves the panel to the publication's "Title &
  Abstract". For this user the publication pages are not built
  (`useWorkflowPermissions`: `canAccessPublication` needs an editorial
  role on the active stage), so the move lands nowhere.
- **The round's own tools.** "Add Reviewer" and the reviewer's menu open
  windows of `PKPReviewerGridHandler`, whose `WorkflowStageAccessPolicy`
  asks for an editorial role on the stage
  ([PKPReviewerGridHandler.php#L138](https://github.com/pkp/pkp-lib/blob/63c92db834f289bd52ff6bb4b2e995345e630beb/classes/controllers/grid/users/reviewer/PKPReviewerGridHandler.php#L138));
  "Upload" is refused by `SubmissionFileStageAccessPolicy`, from the
  same `getAssignedFileStages()`.

The reach:

- Every email whose text holds `{$submissionUrl}` links the same address.
  By the code, three more of them can reach a submission's author who
  holds an editorial role: "A new version was created for …", sent to
  everyone assigned; the preprint server's "Preprint Posted
  Acknowledgement"; and the email to all managers that a new submission
  has no editor. Only the discussion email was walked.
- Tasks and notifications link through
  `Repo::submission()->getWorkflowUrlByUserRoles()` and send this user
  to My Submissions.
- A manager who reviews a submission and has no other assignment on it:
  the list hides "View" for them too, and the address opens the
  editorial view. The server is of two minds there:
  `getAccessibleWorkflowStages()` and `DecisionAllowedPolicy` admit them
  as a manager, but `Schema::getPropertyStages()` withholds the manager
  roles from a user with an active review assignment, so the view offers
  no stage's content and no publication pages (spec U24
  [A4](https://github.com/pkp/e2e/blob/main/docs/specs/U24-workflow-screen-and-stage-access.md#a4)).
  Left out of the fix below.

## Proposed fix

When the editorial dashboard is loaded with a submission on which the
user holds the Author role and no editorial role, send them on to where
`getWorkflowUrlByUserRoles()` sends an author, in
`PKPDashboardHandler::editorial()`, keeping the address's query values
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/author-editor-editorial-view-refused/fix.diff)):

```diff
     public function editorial($args, $request)
     {
+        $this->redirectAuthorToTheirView($request);
         return $this->index($args, $request);
     }
+
+    protected function redirectAuthorToTheirView(PKPRequest $request): void
+    {
+        $submissionId = (int) $request->getUserVar('workflowSubmissionId');
+        $context = $request->getContext();
+        $user = $request->getUser();
+        if (!$submissionId || !$context || !$user) {
+            return;
+        }
+
+        $submission = Repo::submission()->get($submissionId, $context->getId());
+        if (!$submission) {
+            return;
+        }
+
+        // The roles the user holds on this submission by assignment (a role
+        // the user no longer holds in the context does not count); the
+        // manager roles alone when the user is not assigned to it at all.
+        $assignedRoleIds = collect(Repo::user()->getAccessibleWorkflowStages($user->getId(), $context->getId(), $submission))
+            ->flatten()
+            ->unique()
+            ->all();
+
+        if (
+            !in_array(Role::ROLE_ID_AUTHOR, $assignedRoleIds) ||
+            array_intersect([Role::ROLE_ID_SITE_ADMIN, Role::ROLE_ID_MANAGER, Role::ROLE_ID_SUB_EDITOR, Role::ROLE_ID_ASSISTANT], $assignedRoleIds)
+        ) {
+            return;
+        }
+
+        $request->redirectUrl(
+            Repo::submission()->getWorkflowUrlByUserRoles($submission, $user->getId(), $request->getQueryArray())
+        );
+    }
```

The gate is the role rule the older workflow addresses apply
(`getAccessibleWorkflowStages()`); the destination is the one
`getWorkflowUrlByUserRoles()` gives an author (My Submissions, or the
submission wizard while it is incomplete), with `workflowMenuKey` and
the other query values carried over. That method's own comment expects
the editorial address to turn away whoever cannot use it ("If they
can't access it, they'll be blocked there").

The gate differs from `getWorkflowUrlByUserRoles()` on purpose. That
method sends anyone with an Author assignment to My Submissions, even
one also assigned as editor; `pkp/pkp-lib#10768` keeps that user in
the editorial view, the list shows them "View", and the server gives
them their editorial roles there. Redirecting them would take away a
view they may use, so the redirect follows `pkp/pkp-lib#10768`. Tasks and
notifications go on sending such a user to My Submissions, as today.

`PKPDashboardHandler`'s constructor opens the editorial dashboard to
sub-editors and assistants as well. The redirect sends them on too when
they hold only the Author assignment: their editorial list does not
include such a submission (`pkp/pkp-lib#10768`), and the walk showed
them the same failing view. An Author assignment counts only while the
user still holds an Author role in the context, so the redirect never
lands anyone on a My Submissions they would be refused. `Repo`, `Role`
and `PKPRequest` are already imported in the handler on `main` and 3.5.

Tried on `main` on the three apps: the editorial address now opens My
Submissions on the author's view, with no "Error" dialog and no decision,
publishing or "Return to Workflow" button. That holds in review,
Copyediting and Production, on a declined article and on a published or
posted submission, and for the author given a manager-level role or
"Section editor" ("Series editor", "Moderator"). `dbarnes` on the same
submission, the author-editor on a submission that is not theirs, and an
author also assigned as editor keep the editorial view, the same with the
fix in and out.

- **Alternatives**:
  - Apply the list's rule in the ui-library workflow page (show the
    notice in place of the panel): one composable for both places, but
    it waits for the submission to load, needs a JavaScript rebuild, and
    leaves the user on a page that is not theirs.
  - Fix each control (gate the file panels, the publishing buttons and
    the round's tools on an editorial role, make
    `checkDecisionPermissions()` fall back to the manager group only for a
    user with no assignment): a change per control, in two repositories,
    that leaves the user in an empty editorial view.
  - Give the discussion email a per-recipient link (spec U05
    [A16](https://github.com/pkp/e2e/blob/main/docs/specs/U05-notifications-center-and-email-preferences.md#a16),
    a separate fix for plain authors): it closes the email path for this
    user too, but not the typed or bookmarked address nor the other
    `{$submissionUrl}` emails.
- **What goes with it**:
  - `checkDecisionPermissions()` still lists decisions in the REST API's
    `availableEditorialDecisions` that `DecisionAllowedPolicy` refuses
    for this user. No screen shows them once the redirect is in;
    falling back to the manager group only for a user with no
    assignment on the submission would align the two. Not tried.
  - The manager-reviewer case above, if the team wants the list's rule
    there too: a product decision, since the server admits them to the
    decisions but not to the stages.
  - Backport: the hunk applies to `stable-3_5_0`, but there
    `getWorkflowUrlByUserRoles()` takes no query values, and PHP drops
    the extra argument without an error: the user lands on My
    Submissions at its default entry and `workflowMenuKey` is lost. The
    backport also needs that method's change from `pkp/pkp-lib#13261`
    ([384693429b](https://github.com/pkp/pkp-lib/commit/384693429b54d8ae0c7b6479df0dace2fa187b52),
    `main` only). Both together are
    [fix-stable-3_5_0.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/author-editor-editorial-view-refused/fix-stable-3_5_0.diff),
    tried on OJS: the menu entry is kept.
  - A test: an e2e check that an author given an editorial role is sent
    from the editorial address to My Submissions, and that `dbarnes`
    keeps the editorial view.

Small: one method in one shared handler, reusing two existing rules.

## Alternative proposed fix

A second design for the same fault, made without seeing the proposal above, so that the maintainer can compare the two.
Full diff, tests included: [alternative-fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/author-editor-editorial-view-refused/alternative-fix.diff).

**What differs:** both redirect the editorial address to "My Submissions". This one does it before the page's role check, and that changes who is helped. An Author with no editorial role, who follows the link in a discussion email, is refused today with "The current role does not have access to this operation." (spec U05 [A16](https://github.com/pkp/e2e/blob/main/docs/specs/U05-notifications-center-and-email-preferences.md#a16)). With this version they reach their submission; with the first they are still refused.

It also corrects the list of decisions the server offers, which the first names as a later step. For an unfinished submission the first leads to the submission wizard; this one opens it under "My Submissions", as that address does today.

**Tried** on `main` (OJS, OMP, OPS): an Author who is also a manager reached their own submission in the author's view, by the address and by the link in the discussion email. The same person kept the editorial view on someone else's submission, and an editor kept it on this one. Tried on OJS alone: an Author who is also a section editor, and an Author with no editorial role; both reached the author's view. The unit tests pass; the redirect has none.

A user whose only part in a submission is as its author should get the author's view, whichever address they come by. The server already knows this from `getAccessibleWorkflowStages()`, so the editorial address now asks it and sends such a user to "My Submissions" with the submission open. That covers the discussion email, every other email built on `{$submissionUrl}`, emails already sent, and bookmarks.

The decision buttons broke the same rule: `checkDecisionPermissions()` gave a manager's decisions to someone assigned in another role. It now falls back to the manager role only when there is no assignment on the stage, as `DecisionAllowedPolicy` does.

```diff
--- a/lib/pkp/classes/submission/maps/Schema.php
+++ b/lib/pkp/classes/submission/maps/Schema.php
@@ -1212,12 +1212,14 @@
     */
     protected function checkDecisionPermissions(int $stageId, Submission $submission, User $user, int $contextId): array
     {
-        /** @var StageAssignment[] $editorsStageAssignments*/
-        $editorsStageAssignments = StageAssignment::withSubmissionIds([$submission->getId()])
+        $stageAssignments = StageAssignment::with(['userGroup'])
+            ->withSubmissionIds([$submission->getId()])
             ->withStageIds([$stageId])
-            ->withRoleIds([Role::ROLE_ID_MANAGER, Role::ROLE_ID_SUB_EDITOR])
             ->withUserId($user->getId())
             ->get();
+        $editorsStageAssignments = $stageAssignments->filter(
+            fn (StageAssignment $stageAssignment) => in_array($stageAssignment->userGroup->roleId, [Role::ROLE_ID_MANAGER, Role::ROLE_ID_SUB_EDITOR])
+        );
 
         $makeRecommendation = $makeDecision = false;
         // if the user is assigned several times in an editorial role, check his/her assignments permissions i.e.
@@ -1230,10 +1232,10 @@
             }
         }
 
-        // If user is not assigned to the submission,
+        // If user is not assigned to this stage in any role,
         // see if the user is manager, and
-        // if the group is recommendOnly
-        if (!$makeRecommendation && !$makeDecision) {
+        // if the group is recommendOnly. DecisionAllowedPolicy applies the same rule.
+        if ($stageAssignments->isEmpty()) {
             $userGroups = Repo::userGroup()->userUserGroups($user->getId(), $contextId);
             foreach ($userGroups as $userGroup) {
                 if (in_array($userGroup->roleId, [Role::ROLE_ID_MANAGER, Role::ROLE_ID_SITE_ADMIN])) {
--- a/lib/pkp/classes/user/Repository.php
+++ b/lib/pkp/classes/user/Repository.php
@@ -216,6 +216,21 @@
     }
 
     /**
+     * Whether the user opens a submission as its author and nothing else
+     *
+     * Someone also assigned in an editorial role works on it as an editor.
+     */
+    public function canOnlyAccessAsAuthor(int $userId, Submission $submission): bool
+    {
+        $roleIds = array_merge(
+            ...array_values($this->getAccessibleWorkflowStages($userId, $submission->getData('contextId'), $submission))
+        );
+        $editorialRoleIds = Application::get()->getWorkflowTypeRoles()[PKPApplication::WORKFLOW_TYPE_EDITORIAL];
+
+        return in_array(Role::ROLE_ID_AUTHOR, $roleIds) && !array_intersect($editorialRoleIds, $roleIds);
+    }
+
+    /**
      * Retrieve user roles which give access to (certain) submission workflow stages
      * returns [
      *   stage ID => [role IDs]
--- a/lib/pkp/pages/dashboard/PKPDashboardHandler.php
+++ b/lib/pkp/pages/dashboard/PKPDashboardHandler.php
@@ -119,8 +119,36 @@
             $pkpPageRouter->redirectHome($request);
         }
 
+        // Before the role check, which refuses authors without an editorial role
+        if ($this->dashboardPage === DashboardPage::EditorialDashboard) {
+            $this->redirectAuthorToMySubmissions($request);
+        }
+
         $this->addPolicy(new PKPSiteAccessPolicy($request, null, $roleAssignments));
         return parent::authorize($request, $args, $roleAssignments);
+    }
+
+    /**
+     * Send a submission's author from its editorial address to their own view
+     *
+     * Emails give every recipient the editorial address.
+     */
+    protected function redirectAuthorToMySubmissions(PKPRequest $request): void
+    {
+        $user = $request->getUser();
+        $context = $request->getContext();
+        $submissionId = (int) $request->getUserVar('workflowSubmissionId');
+        if (!$user || !$context || !$submissionId) {
+            return;
+        }
+
+        $submission = Repo::submission()->get($submissionId, $context->getId());
+        if ($submission && Repo::user()->canOnlyAccessAsAuthor($user->getId(), $submission)) {
+            $request->redirectUrl($request->url(null, 'dashboard', 'mySubmissions', null, array_filter([
+                'workflowSubmissionId' => $submissionId,
+                'workflowMenuKey' => $request->getUserVar('workflowMenuKey'),
+            ])));
+        }
     }
 
     /**
```

The full diff adds `AuthorWithEditorialRoleTest.php`: a manager assigned as author, as author and editor, and not assigned. The redirect itself has no unit test.

Changing `{$submissionUrl}` was turned down: one email can go to several people, and bookmarks would stay wrong. `getWorkflowUrlByUserRoles()` does not decide the redirect because it also sends an author who is assigned as editor to the author's view, against `pkp/pkp-lib#10768`.

**3.5** can take the same change.

**To look at:**

- The redirect runs before the role check, so an author with no editorial role, whom the editorial address refuses, now reaches their submission from the email too.
- A manager assigned only as an assistant loses the decision buttons, which the server refused.
- A manager who only reviews the submission still gets the editorial view, because the server admits them there.

Effort: small, because the access rule exists and two places now ask it.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/author-editor-editorial-view-refused/walk.js)
  (helpers in its `lib.js`), on an install loaded from PKP's default
  test dataset and reset before each run, run as
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/author-editor-editorial-view-refused/walk.js`.
  It gives the roles on screen as the preconditions say. The default
  mode takes steps 4 to 7 and the `dbarnes` control; `MODE=mail` steps 1
  to 3; `MODE=answer`, after it, the discussion read and answered in
  that view; `MODE=revise` (OJS) the upload once revisions are
  requested, on submission 13 (`lkumiega`); `MODE=reach` the other
  decision buttons of steps 6 and 7, steps 8 to 12 and the `dbarnes`
  control in Production; `MODE=both` step 13; `MODE=nb` the check that
  the fix reaches no further (the author-editor on a submission not
  theirs, OJS 4, OMP 3, OPS 2; the author of `both`; and `dbarnes` on
  the authored one); `MODE=land` only where each address lands;
  `MODE=role ROLE=sub|asst` the section editor and assistant grants;
  `MODE=keys` the address with `currentViewId` and the stage's
  `workflowMenuKey`, or the one in `KEY`. Modes combine:
  `MODE=walk,mail,reach,both,nb` is the whole walk.
- The script accepts the invitation in a browser of its own, signed out.
  "Edit User" in Users & Roles starts the same invitation
  (`ManagementHandler::editUser()`, `userRoleAssignment`); read in the
  code, not walked. A role counts from its start date
  (`UserUserGroup::scopeWithActive()`).
- Walked 2026-12-28 on `main` and `stable-3_5_0`, OJS, OMP and OPS, every
  step, PostgreSQL, the dataset of pkp/datasets b4d5108f (2026-12-27); the
  fault does not depend on the database. The discussion was answered in the
  editorial view on OJS, `main` and `stable-3_5_0`; OMP and OPS use the
  same shared discussion panel and were not walked for it. `MODE=revise`
  was walked on OJS `main`, where the author's own view also showed the
  publication pages, "Notifications" and "Respond to Reviews" that the
  editorial view lacks. `MODE=role` and `MODE=keys` were
  walked on 2026-10-21, on `main` only.
- Fix trial on `main`, OJS, OMP and OPS, the fix applied with
  `node bin/try-fix.js apply <fix.diff> <app>`. 2026-12-28:
  `MODE=land,nb` with the fix in, against the `MODE=nb` of the walk
  without it, which read the same views and header buttons (OJS 4 and OMP
  3 "Workflow: Submission", OPS 2 "Preprint: Title & Abstract"; the author
  also assigned as editor and `dbarnes` the review round, on OPS "Preprint:
  Title & Abstract" and Production). OPS's declined preprint was not
  landed on with the fix, its author being the one assigned as editor by
  then. 2026-10-21: the default mode, `MODE=keys` and `MODE=role ROLE=sub`
  with the fix in. `MODE=keys` landed on My Submissions at the stage's menu
  key on OJS and OMP and at "Title & Abstract" on OPS, whose author view
  has no `workflow_5`. 2026-12-28, OJS `main`: `MODE=keys KEY=workflow_1`,
  which is not the author view's default entry, landed on "Workflow:
  Submission", so the key is carried. The assistant grant and the
  email were not walked with the fix: both reach the same address and the
  same check. The alternative fix's diff still applies to today's `main`;
  it was not tried on the cases of 2026-12-28.
- Fix trial on `stable-3_5_0`, OJS, 2026-12-28. `fix.diff` alone:
  `MODE=keys KEY=workflow_1` landed on My Submissions at `workflow_3_2`,
  the key lost. `fix-stable-3_5_0.diff`: modes `land,nb,keys` with the
  same `KEY` sent each of the six authors to My Submissions, left the
  neighbours in the editorial view and kept `workflow_1`. OMP and OPS
  were not tried there.
- Code reads. `main` and 3.5: `PKPDashboardHandler`,
  `DashboardCellSubmissionActions.vue`, `dashboardPageStore.js`,
  `useWorkflowPermissions.js`, the editorial workflow configurations,
  `Repo::user()->getAccessibleWorkflowStages()`,
  `Repo::submission()->getWorkflowUrlByUserRoles()`,
  `Schema::getPropertyStages()` and `checkDecisionPermissions()`, the
  apps' `getAvailableEditorialDecisions()`, `DecisionAllowedPolicy`,
  `PKPSubmissionFileController::getMany()`,
  `Repo::submissionFile()->getAssignedFileStages()`,
  `PKPReviewerGridHandler::authorize()`, `FileUploadWizardHandler`,
  `SubmissionEmailVariable`, `AnonymizeData` (the reviewer names stay
  blank for this user: their Author assignment marks them as an author).
  3.4 and 3.3 (pkp-lib `stable-3_4_0`
  `pages/dashboard/DashboardHandler.php`,
  `pages/workflow/PKPWorkflowHandler.php`,
  `UserAccessibleWorkflowStageRequiredPolicy`; 3.3 the `.inc.php`
  twins): no workflow address on the dashboard, and the submissions list
  links this user to the author dashboard.
- Introduced: `pkp/pkp-lib#10768` ("Redesigned Dashboard & Workflow rc2
  - users with multiple roles") asked that a Journal Manager assigned as
    author or reviewer get a warning and no "View" on the editorial
    dashboard; `pkp/ui-library#547` (2805cd9d46) added both, and its
    pkp-lib half, `pkp/pkp-lib#11028` (2a42a379ec), the notice's text.
    The way in by the address is older than that rule:
    `pkp/ui-library#364` (0034beaf80) opened a panel for the submission
    named in the address, `pkp/ui-library#412` (f77229c3bf) made that
    panel the editorial workflow, and `pkp/ui-library#418` (619f90a9a3,
    2024-10-03) only renamed the parameter to `workflowSubmissionId`.
    `editorial()` came with `DashboardHandlerNext` (c867c8cc00,
    2024-04), and the manager fallback of `checkDecisionPermissions()`
    with `pkp/pkp-lib#10537` (af501d2e3d, 2024-10-22).
- Upstream search (2026-10-21; 2026-12-28 again for the dialog's text,
  `checkDecisionPermissions` and `noAccessBeingAuthor`, and for "Schedule
  For Publication", "Return to Workflow", `DecisionAllowedPolicy` and
  `getAssignedFileStages`; pkp/pkp-lib, pkp/ui-library; issues and
  PRs): "not allowed to access these files", "manager author own
  submission workflow", "editor author same submission decision",
  `noAccessBeingAuthor`, "workflowSubmissionId author",
  `disallowedDecision`, "Post the preprint" nothing, "author editorial
  dashboard", `checkDecisionPermissions`, "PKPDashboardHandler
  redirect". Read and set aside: `pkp/pkp-lib#10670` (the old workflow
  addresses' redirects), `pkp/pkp-lib#12739` and `#12732`
  (`{$submissionUrl}` for plain authors); its open 3.5 pull request
  `pkp/pkp-lib#12740` keeps the editorial address for a recipient who
  holds an editorial role, so this user's email stays as it is.
- Tips. `main`: ojs 72ce089930 (lib/pkp 63c92db834, lib/ui-library
  2d8999b9), omp fdaa061ad and ops 02762db6f4 (lib/pkp d08e06d6ca,
  lib/ui-library f8f56a67). `stable-3_5_0`: ojs f773b2bdae and omp
  2b54ca034 (lib/pkp f8d3de8bd3, lib/ui-library 0f33b2fc), ops a01504111a
  (the same lib/pkp, lib/ui-library 71c96fb7). 3.4 and 3.3 were read on
  2026-10-21 at `stable-3_4_0` ojs 0012bd1022, omp e30fa7e38, ops
  0f1e21a117 (lib/pkp 85f47442cf) and `stable-3_3_0` ojs d7d9dd14ec, omp
  8e72fc883, ops c5532e2161 (lib/pkp 867ce82d8e); up to today's tips
  (lib/pkp 02ad930c96 and d37257454f) the dashboard and workflow pages have
  not changed.
- Not driven: "Production editor" and "Journal manager" ("Press
  manager") on a review round (the same manager role as "Journal editor"
  in the code); the other `{$submissionUrl}` emails; "Request Response";
  the manager-reviewer case (read in the code and in spec U24 A4); the
  section editor and assistant grants at the other stages and on 3.5.
