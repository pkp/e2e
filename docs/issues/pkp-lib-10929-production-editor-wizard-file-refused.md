# A Production editor who starts a submission can't set the type of its file, so can't submit it

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP (released in 3.5.0-2 to 3.5.0-7)
  - 3.4: OJS, OMP (code)
  - 3.3: OJS, OMP (code)
- **Introduced** `pkp/pkp-lib#12064` for `pkp/pkp-lib#12002`, undoing the earlier fix `pkp/pkp-lib#11435` on purpose, because with it managers submitted as "Author" and lost the editor's view · [af8f0d8d2f](https://github.com/pkp/pkp-lib/commit/af8f0d8d2f63453f156058bd94901da341ea21aa) (3.5: [a7d5850761](https://github.com/pkp/pkp-lib/commit/a7d58507613d9edb20bd946645a33fa4908660f8)) · 2025-12-09 · Jarda Kotěšovec (jardakotesovec)
- **Upstream** pkp/pkp-lib#10929 (open), this report's origin; its fix pkp/pkp-lib#11435 (3.5: pkp/pkp-lib#11075) was merged and later undone for pkp/pkp-lib#12002; the fix proposed here was tried against what both ask for
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10929`; spec U21 [A43](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a43), and [OMP4](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#omp4) (the same cause, met by a press's "Chapter Author")
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A Production editor can start a submission and add a file, but the
wizard then accepts no answer to "What kind of file is this?". Pressing
"Article Text" ("Book Manuscript" on a press) does nothing and shows no
message. "Review" goes on asking for an "Article Text" file and keeps
"Submit" disabled, so the submission can't be sent.

A Journal editor or Press editor can submit, until they are given the
"Production editor" role as well: then they are stopped the same way. A
Production editor who is also a Copyeditor can't even add the file.

It happens as long as the role has only the stages it is installed with,
Copyediting and Production. On a press, a user whose only author role is
"Chapter Author", which has the same stages, can't add the file either.

## Impact

- **Lost**: the submission started, with what was typed and uploaded.
  The wizard never says that the user's role is the reason.
- **Who**: Production editors who submit their own work and don't also
  hold the "Author" role, including those who are Journal editors or
  Press editors too; on a press, also users with "Chapter Author" alone.
- **Way round**: tick "Author" on Profile › "Roles", save, and start a
  new submission; nothing on screen says so, and the first one stays
  stuck. It works for each of them: a Production editor (also one who is
  a Copyeditor), an editor who also holds the role, whether they then
  submit as editor or as "Author", and a press's "Chapter Author" (there
  as long as the database returns "Author" before "Chapter Author").
- **Freeing the first submission** takes a manager: Settings › Users &
  Roles › "Roles" › "Production editor" › "Edit", then "OK" with nothing
  changed. That works only through a fault of its own, that saving the
  form gives the role every stage
  ([U54 A3 report](https://github.com/pkp/e2e/blob/main/docs/issues/U54-A3-manager-level-role-save-ticks-every-stage.md)),
  and it opens the Submission and Review stages to every Production
  editor on the submissions they are assigned to.

Medium: submitting fails, with a way round on screen for everyone it
meets. It would be high if one of them had none. How many Production
editors submit is not known: it is a staff role, and neither a new
install nor the default dataset has a user with it.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `main` (OMP the same, with the words in
  brackets).
- The dataset has no Production editor, so steps 1 to 3 give that role
  to `mfritz` (Maria Fritz, "Copyeditor") in place of the one they have.

1. Sign in as `admin`. Administration › "Hosted Journals" ["Hosted
   Presses"]. On the "publicknowledge" row: the arrow, "Settings
   wizard".
2. On the "Users" tab press "Search" and search `mfritz`. On Maria
   Fritz's row: "Edit User".
3. Tick "Production editor", untick "Copyeditor" (with it kept, step 6
   is refused already), "OK". Sign out.
4. Sign in as `mfritz` and open "Make a Submission"
   (`/index.php/publicknowledge/en/submission`).
5. Type a title, choose the section "Articles" [OMP: no section] and
   "English", tick "Yes, my submission meets all of these requirements."
   and the privacy consent, and press "Begin Submission".
6. On "Upload Files" [on 3.5 the wizard opens on "Details": type an
   abstract and press "Continue" first] press "Add File" and choose a PDF.
7. Beside "What kind of file is this?" press "Article Text" ["Book
   Manuscript"].
8. Press "Other", choose the first type in the window and press "Save".
   Close the window.
9. Press "Remove" on the file, then "Yes". Reload the page.
10. Press "Continue" until "Review", typing an abstract on "Details".

**Expected.** Step 7 marks the file "Article Text" ["Book Manuscript"],
the file can be edited and removed, and "Review" offers "Submit".

**Observed.** Step 6 adds the file. Step 7 changes nothing: the row still
asks "What kind of file is this?" and no message appears. Step 8 shows
"An unexpected error has occurred. Please reload the page and try
again." and the window stays open. In step 9 the "Remove" window stays
open and the file stays listed. Each of the three is refused the same
way:

```
PUT /index.php/publicknowledge/api/v1/submissions/21/files/47?stageId=1  401
{"error":"user.authorization.roleBasedAccessDenied","errorMessage":"The current role does not have access to this operation."}
```

(`DELETE` in step 9.) "Review" reads "There are one or more problems that
need to be fixed before you can submit." and, under "Files", "You must
upload at least one Article Text file." ["… Book Manuscript file."].
"Submit" is disabled.

The same refusal in step 7 meets `dbarnes` ("Journal editor" ["Press
editor"]) once `admin` ticks "Production editor" for them as well. That
was seen on PostgreSQL and depends on the order in which the database
returns the two roles, which nothing fixes. Without the second role,
`dbarnes` sets the file's type, and so do `rvaca` ("Journal manager"
["Press manager"]) and `admin`.

With "Copyeditor" kept in step 3, "Add File" in step 6 answers "You are
not allowed to add and edit these files.", and "Submit" ends up disabled
too.

## Cause

"Begin Submission" assigns the user to the new submission in a role that
can't work in the Submission stage, and the wizard's file actions need
that stage.

`PKPSubmissionController::add()` (lib/pkp
`api/v1/submissions/PKPSubmissionController.php`) picks the role. It
takes every Manager or Author group the user holds; the filter that would
leave out groups without the Submission stage is commented out:

```php
if (Application::get()->getName() !== 'ops') {
    // To be resolved in https://github.com/pkp/pkp-lib/issues/10929
    //$submitterUserGroupsQuery->withStageIds([WORKFLOW_STAGE_ID_SUBMISSION]);
}
```

"Production editor" is a Manager group that `registry/userGroups.xml`
gives stages 4, 5 and 6 only. So the user is assigned to their
submission as Production editor.

From then on that assignment decides what they may do.
`PKP\user\Repository::getAccessibleWorkflowStages()` gives an assigned
user the stages of the groups they are assigned in. Only when those give
none does a user with a manager or site administrator role get every
stage, which is why "Journal manager", a group with no stages at all,
isn't affected.

Setting the type, editing and removing go through
`SubmissionFileAccessPolicy`. For a manager that includes
`WorkflowStageAccessPolicy` on the Submission stage, whose
`UserAccessibleWorkflowStagePolicy` refuses, as the stage isn't among the
user's. The message in the answer isn't that policy's: it is the last one
recorded, by the check for a role the user doesn't hold.

Adding the file goes through because `SubmissionAccessPolicy` lets a user
with only manager roles in without recording their stages, and
`SubmissionFileStageAccessPolicy` permits a manager when none are
recorded.

The start page already assumes the filter:
`PKPSubmissionHandler::getSubmitUserGroups()` drops groups without the
Submission stage and offers such a user the form as a future Author. The
two disagree since the filter was undone. On 3.4 and 3.3 there was never
a filter.

The filter was undone because it also caught "Journal manager", which has
no stage rows: managers, and administrators who are managers, were made
authors of their own submission (`pkp/pkp-lib#12002`, comments of
2025-11-27).

Reach:

- A user with "Production editor" and "Journal editor" ["Press editor"]
  is assigned as Production editor (on screen). The form shows no "Submit
  As", because only one of the two groups has the Submission stage, and
  `add()`'s sort then only reverses the order in which the database
  returned them (the query has no `ORDER BY`). "Journal manager" with
  "Production editor" takes the same path (code).
- A Production editor who is also a Copyeditor is refused at "Add File"
  (on screen): `SubmissionAccessPolicy` tries the assistant and
  sub-editor roles before the manager one, and those record the stages.
  "Layout Editor" and "Section editor" take the same path (code).
- On a press, "Chapter Author" is an Author group with stages 4, 5 and 6.
  A user with no other submitting role is assigned in it, and "Add File"
  answers "You are not allowed to add and edit these files." (on screen).
  "Details" is refused too, and the wizard then hangs as in the
  [U21 A19 report](https://github.com/pkp/e2e/blob/main/docs/issues/U21-A19-wizard-refused-save-hangs-saving.md).
- A preprint server has no such group.
- Once the "Production editor" role had been saved unchanged, which stores
  every stage for it, `mfritz` could set the type of the file in the
  stuck submission (on screen).
- That a refused type or removal shows no message is a fault of its own:
  the [U36 A28 report](https://github.com/pkp/e2e/blob/main/docs/issues/U36-A28-wizard-refused-file-remove-hangs.md).

## Proposed fix

Turn the filter back on, but keep the manager groups that have no stages,
since their users reach every stage. In `PKPSubmissionController::add()`
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/production-editor-wizard-file-type-refused/fix.diff);
for 3.5, where the commented lines differ,
[fix-3_5.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/production-editor-wizard-file-type-refused/fix-3_5.diff)):

```diff
         if (Application::get()->getName() !== 'ops') {
-            // To be resolved in https://github.com/pkp/pkp-lib/issues/10929
-            //$submitterUserGroupsQuery->withStageIds([WORKFLOW_STAGE_ID_SUBMISSION]);
+            $submitterUserGroupsQuery->where(
+                fn ($query) => $query
+                    ->withStageIds([WORKFLOW_STAGE_ID_SUBMISSION])
+                    ->orWhere(
+                        fn ($query) => $query
+                            ->withRoleIds([Role::ROLE_ID_MANAGER])
+                            ->whereDoesntHave('userGroupStages')
+                    )
+            );
         }
```

A user left with no submitting group then takes the branch `add()`
already has for them: they get the "Author" role and submit as Author.
That is what `pkp/pkp-lib#11435` did for a Production editor, and what
the start page expects. The second condition keeps managers and
administrators submitting in their own role, as `pkp/pkp-lib#12002`
asks. It is limited to manager groups because an author group with no
stages gives its user none.

Tried on OJS and OMP `main`. `mfritz`, with and without "Copyeditor",
submitted as Author through to "Submission complete", and on OMP so did a
"Chapter Author". `dbarnes` with both roles was assigned as "Journal
editor" ["Press editor"] and set the file's type. `rvaca`, `dbarnes` and
`admin` submitted in their own role and gained no other, as without the
fix. On 3.5 `fix-3_5.diff` gave `mfritz` and these three the same roles,
and each could set the file's type.

`pkp/pkp-lib#10929` still waits for the team to choose how manager-level
roles submit. This diff is the first option discussed there (submit as
Author), without the side effect that had it undone.

**Alternatives**

- Give a manager every stage while assigned, as the open
  `pkp/pkp-lib#12040` does for `pkp/pkp-lib#10387`. The Production editor
  would submit in their own role, but the limit to Copyediting and
  Production would go for every submission they are assigned to, a change
  the team deferred. It leaves "Chapter Author" as it is.
- Store all stages for the "Production editor" role. The same loss of the
  role's limit, plus an upgrade migration.
- Let the submitter of an unfinished submission past the file policy.
  Each policy the wizard meets would need the exception.

**What goes with it**

- The Production editor sees their own submission as its author, like any
  editor who submits as "Author".
- Submissions already stuck keep their Production editor assignment. The
  user starts a new one.
- `add()`'s fallback takes the first author group the database returns,
  in no fixed order. On a press that can be "Chapter Author" once the
  "Author" role has been edited (spec U21
  [A23](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a23)).
  A follow-up there needs two conditions: the Submission stage (not on
  OPS), and `permitSelfRegistration(true)` as on the start page, because
  "Translator" has the stage too.
- No stored data, request or hook changes. 3.4 has no filter at this
  place and would need the condition written for its user group
  collector.
- Guard: two scenarios in `U21-submission-wizard.spec.js` of
  `apps/ojs/playwright/tests/` and `apps/omp/playwright/tests/`: a
  Production editor with no other role submits, and a Journal manager
  ["Press manager"] submits and stays a manager.

Small: one condition in one method, with its test; the choice the team
still has open isn't counted.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/production-editor-wizard-file-type-refused/walk.js),
  helpers in `lib.js` beside it. `MODE=walk` (default) takes the Steps;
  `kept` the same user with "Copyeditor" kept; `two` the user with both
  editor roles; `chapter` a press's Chapter Author. The way round for
  each, run after it with no reset: `round` (after `walk` or `kept`),
  `roundtwo`, `roundchapter`. `nb` the neighbours; `saved` (after `walk`,
  no reset) the role saved unchanged. On an install freshly loaded from
  the default dataset:
  `MODE=walk PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/production-editor-wizard-file-type-refused/walk.js`
- Walked on OJS and OMP: `main` in every mode (`chapter` and
  `roundchapter` on OMP, `saved` on OJS), `stable-3_5_0` in `walk` and
  `two`. The fix was tried on `main` with `walk`, `kept`, `two`, `nb` and,
  on OMP, `chapter`; on 3.5 with `walk` and `nb`. The 3.5 walk leaves the
  abstract empty, so with the fix OMP reached "Submission complete" and
  OJS stopped at the missing abstract.
- PostgreSQL, datasets pkp/datasets b4d5108f (2026-12-27). MySQL not
  checked. The order the database returns the groups in matters for a
  user with two manager groups, and for the way round of a "Chapter
  Author": the start page shows no "Submit As" for "Author" beside it, and
  `add()` takes the first of the two. A Production editor with no other
  submitting role doesn't depend on it.
- Tips: `main` OJS 72ce089930 (lib/pkp 63c92db834), OMP fdaa061ad7
  (lib/pkp d08e06d6ca); `stable-3_5_0` OJS f773b2bdae, OMP 2b54ca0344
  (lib/pkp f8d3de8bd3); `stable-3_4_0` OJS e6d9c737b2, OMP 3a0c0b1919
  (lib/pkp 02ad930c96); `stable-3_3_0` OJS 57a4f64f2a, OMP 09af213a7b
  (lib/pkp d37257454f).
- Code reads:
  - `main` and 3.5: the methods and policies the Cause names,
    `StartSubmission::addUserGroups()`, `registry/userGroups.xml`.
  - 3.4: `PKPSubmissionHandler::add()` (API) takes any Manager or Author
    group with no stage filter; `getAccessibleWorkflowStages()` and
    `SubmissionFileAccessPolicy` hold the same rules; "Production editor"
    has stages 4 and 5.
  - 3.3: `PKPSubmissionSubmitStep1Form` offers the user's manager groups
    and the author groups under "Submit As" and assigns the one chosen;
    `PKPUserService::getAccessibleWorkflowStages()` and
    `SubmissionFileAccessPolicy` hold the same rules. A user who chooses
    "Author" there isn't affected.
- History: `pkp/pkp-lib#9131` (bedba46053, 2023-07-06; on 3.3
  b1c5b825ef) made an assigned manager keep to the assigned group's
  stages, so 3.3 and 3.4 have the fault from there on.
  `pkp/pkp-lib#11435` (24e9ca169e; 3.5 `pkp/pkp-lib#11075`, 02b85e4d38)
  made the start page add the "Author" role, and 3.5.0-0 and 3.5.0-1
  carry that. `pkp/pkp-lib#12064` moved it to `add()` with the stage
  filter (626a562282) and commented the filter out (af8f0d8d2f) in one
  merge; on 3.5 these are `pkp/pkp-lib#12038` (312f38fe6f) and
  a7d5850761 (2025-11-27, no pull request found), both in 3_5_0-2 to
  3_5_0-7.
- Upstream searches (2026-12-28): pkp/pkp-lib by Production editor with
  submission and upload, file type with 401, chapter author, and the
  class and method names of the Cause; pkp/ojs, pkp/omp and
  pkp/ui-library by Production editor. Read: `pkp/pkp-lib#12002`,
  `pkp/pkp-lib#12017`, `pkp/pkp-lib#13806`, `pkp/pkp-lib#10387` (closed,
  deferred) and its open pull requests `pkp/pkp-lib#11731` and
  `pkp/pkp-lib#12040` (read, not tried). `pkp/pkp-lib#10929` has no open
  pull request.
- Not driven: "Journal manager" with "Production editor"; "Layout Editor"
  or "Section editor" with it; on 3.5 a "Chapter Author", a Production
  editor who is also a Copyeditor, and the ways round; OPS, 3.4 and 3.3.
