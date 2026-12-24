# After an upgrade from 3.3 or a role setting change, authors cannot finish submissions they had started

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; the old wizard lets the author of an unfinished submission edit it)
- **Introduced** `pkp/pkp-lib#8495` for `pkp/pkp-lib#7191` · [e79fc21e20](https://github.com/pkp/pkp-lib/commit/e79fc21e20f7c47c194d87e25b23897bbc036e77) · 2022-10-18 · Nate Wright (NateWr), in a PR opened by Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#12030 (open), this report's origin, covering the upgrade; the role setting is not mentioned there. No pull request names it (2026-12-23)
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#12030`
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An author who goes back to a submission they had started but not yet
sent in can no longer change its title, abstract, other metadata or
contributors. The wizard opens as usual, but each of these saves ends in
"An unexpected error has occurred. Please reload the page and try again."
While a required field among them is empty, the author cannot send the
submission in.

This happens to submissions left unfinished when a journal or press is
upgraded from 3.3. It also happens, with no upgrade, to every submission
that is unfinished when a manager switches off "Permit submission
metadata edit." for the Author role. That setting is meant for
submissions already sent in.

A submission started later works normally, even while the setting is off,
because every new submission starts out open to its author, whatever the
setting says at that moment.

## Impact

- **Lost**: the title, abstract, metadata and contributor changes the
  author makes from then on, and the unfinished submission itself when a
  required field is empty. When none is empty, it can still be sent in,
  without those changes. The message does not say that editing is refused.
- **Who**: authors whose submission was unfinished at one of two moments:
  - the upgrade of a journal or press from 3.3. The setting is off by
    default there, in 3.3 and in new installs today, and the upgrade
    leaves it as it was. Preprint servers have it on by default, so their
    submissions come through unharmed;
  - a manager switching the setting off, in any of the three apps.
- **Way round**: the author starts a new submission, or a manager ticks
  "Permit submission metadata edit." for the Author role. Ticking it has
  two catches. While it is ticked, authors can also edit submissions they
  have sent in that are not published yet. Unticking it closes every
  submission that is unfinished at that moment, so the next authors are
  caught.

Medium: submitting is a core task, but only submissions unfinished at
the upgrade or at the switch are caught, and there is a way round on
screen. A journal with many unfinished submissions at its upgrade would
feel it as high.

## Steps to reproduce

**A. The role setting** (`main` or `stable-3_5_0`)

Preconditions:

- PKP's default test dataset for OJS `main`, freshly loaded.
- [OMP: the author is `aclark`, there is no section to choose, and the
  file type is "Book Manuscript".]
- [OPS: the author is `ckwantes`; skip the file.]

1. Sign in as `ccorino` (password `ccorinoccorino`). Open "Start A New
   Submission", type the title "Unfinished", choose the section
   "Articles" and "English", tick the two boxes and press "Begin
   Submission".
2. On "Upload Files" add a PDF as "Article Text". On "Details" change the
   title to "Unfinished 2", leave the abstract empty and press
   "Continue". The footer reads "Last saved …". [3.5: "Details" comes
   before "Upload Files".]
3. Press "Save for Later" and sign out.
4. Sign in as `dbarnes`. In Settings › Users & Roles › "Roles", press the
   arrow of the "Author" row, then "Edit". Tick "Permit submission
   metadata edit." and press "OK".
5. Open the same window again, untick the box and press "OK". [OPS: the
   box is ticked from the start, so skip step 4.]
6. Sign in as `ccorino`. In "My Submissions as Author" press "Complete
   submission" on "Unfinished 2".
7. On "Details" type a title and an abstract and press "Continue".
8. Press "OK", reload the page and go on to "Review".

**B. The upgrade** (OJS and OMP, from 3.3 to `stable-3_5_0`)

Preconditions:

- An OJS or OMP 3.3 install with PKP's default test dataset for
  `stable-3_3_0`.
- `main` cannot take this path today: its upgrade stops with a database
  error when the install holds an unfinished submission. That is a
  separate fault,
  [U49-A21](https://github.com/pkp/e2e/blob/main/docs/issues/U49-A21-upgrade-stops-over-unsubmitted-submission.md).

1. On 3.3, sign in as `ccorino` [OMP: `aclark`] and press "New
   Submission". Fill in the first step and press "Save and continue".
2. Upload a PDF as "Article Text" [OMP: "Book Manuscript"], press "Save
   and continue", and sign out on step 3.
3. Put the 3.5 code in place and run `php tools/upgrade.php upgrade`.
4. Sign in as the same author and press "Complete submission" on the
   unfinished submission. It opens on "Review". Go back to "Details" and
   take steps 7 and 8 of part A.

**Expected**: the title and abstract are saved, and the author can send
the submission in, as before the setting or the version changed.

**Observed**: step 7 opens a window:

```
Error
An unexpected error has occurred. Please reload the page and try again.
```

and the save is refused:

```
PUT /index.php/publicknowledge/api/v1/submissions/21/publications/22
401 {"error":"api.submissions.403.userCantEdit","errorMessage":"You are not allowed to edit this publication."}
```

After the reload the title is the old one and the abstract is empty.
"Review" shows "There are one or more problems that need to be fixed
before you can submit.", with "This field is required." at the abstract,
and "Submit" stays greyed out. In part B the title is missing too.

[OMP, part A: a press does not require an abstract, so "Submit" works
and sends the book in without the abstract the author typed.]

Control: the save in step 2, before the setting was touched, succeeds.
When `dbarnes` ticks the box again, the author's edits are saved and, on
OJS, the submission can be sent in.

## Cause

The rule is that an author can always edit a submission they have not
sent in yet. For the metadata it is applied only once, when the
submission is created, and the later permission check leaves it out.

`PKPSubmissionController::add()` (pkp-lib
`api/v1/submissions/PKPSubmissionController.php`) stores the author's
assignment with `can_change_metadata = 1` whatever the role's setting is,
under the comment "Authors can always edit metadata before submitting".
That is why a new submission works while the setting is off. From then
on, every save to the publication asks
`Repo::submission()->canEditPublication()` (pkp-lib
`classes/submission/Repository.php`). It reads the stored flag and never
asks whether the submission has been sent in.

Two things leave the flag at 0:

- **The upgrade.** 3.3 gave the flag the Author role's own setting, off
  by default on journals and presses. That did no harm, because the 3.3
  wizard did not ask for the flag. The code of its contributors list has
  the rule in a comment, "Incomplete submissions can be edited.
  (Presumably author.)" (`AuthorGridHandler::canAdminister()`). The
  commit that brought the new wizard removed that class. Its migrations
  convert the unfinished submissions' step
  (`I7191_SubmissionProgressType`) but not their flag.
- **The role window.** `UserGroupForm::execute()` (pkp-lib
  `controllers/grid/settings/roles/form/UserGroupForm.php`) copies a
  changed "Permit submission metadata edit." to every assignment in the
  role, unfinished submissions included. On 3.4 it does so on every "OK",
  even when the box was not changed.

What the check refuses in the wizard, besides "Details":

- contributors: seen refused on OPS (part A); the same code serves OJS
  and OMP;
- references, funders, data citations, the metadata fields of "For the
  Editors", and the section in the "Change Submission Settings" window
  (code).

Saves that go to the submission rather than the publication do not ask
it and still work (code): "Comments for the Editor", "Save for Later",
reviewer suggestions, files, and the language in the "Change Submission
Settings" window.

## Proposed fix

State the rule where the permission is decided, so that it holds whatever
the stored flag says:

```diff
--- a/lib/pkp/classes/submission/Repository.php
+++ b/lib/pkp/classes/submission/Repository.php
@@ canEditPublication()
         if ($assignments->contains(fn ($sa) => $sa->canChangeMetadata)) {
             return true;
         }
+
+        // Authors can always edit metadata before submitting
+        if ($assignments->contains(fn (StageAssignment $sa) => $sa->userGroup?->roleId == Role::ROLE_ID_AUTHOR)
+            && $this->get($submissionId)?->getData('submissionProgress')) {
+            return true;
+        }
+
         // Else deny access
         return false;
```

([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/unfinished-submission-refuses-its-author/fix.diff))

The closest precedent is `canEditRepresentations()`, the next method in
the class. It lets authors change galleys and their files before they
submit, by an empty `dateSubmitted`. The fix tests `submissionProgress`
instead, because that is what `add()` tests where it applies this same
rule, and what `canCurrentUserDelete()` and
`SubmissionFileStageAccessPolicy` test for an author's unfinished
submission. For a submission made in the wizard the two agree, since
`submit()` empties the one and fills the other in the same save.

The fix covers both ways the flag gets to 0 and frees the submissions
already stuck, with no change to stored data.

Tried on `main` in the three apps: both parts end as Expected, and OJS
and OMP authors send their submission in. With the setting off, an
author still cannot save changes to a submission already sent in,
including the one just finished.

**Alternatives**

- A migration that sets the flag on unfinished submissions, as
  `pkp/pkp-lib#12030` suggests. It would not reach 3.5, which takes no new
  migrations according to that issue, and the role window would set the
  flag back to 0. If one is written, it should find authors by the role's
  ID, not by the English name "Author" as the issue's SQL does.
- Leaving unfinished submissions out in `UserGroupForm`. It does nothing
  for upgraded installs.

**What goes with it**

- The new rule ends when the author submits, because
  `Repository::submit()` empties `submissionProgress`. The listeners on
  that event, `RestrictAuthorAssignment` among them, then take back the
  stored flag of 1 and give it the role's setting, as today.
- The REST API's `canCurrentUserChangeMetadata` comes from the same
  method and becomes true for these authors.
- Cost: on `main` the method does not load the submission today. The fix
  loads it when an author's flag is 0. The publication map asks the
  method for each publication, so an author's list of submissions costs
  one more load per publication sent in, on journals and presses with
  the default setting. The map already holds the submission
  (`$this->submission`), so an optional third argument to
  `canEditPublication()` would avoid that load. That variant was not
  tried.
- Backport: 3.5's `canEditPublication()` already loads the submission, so
  the condition can use it. 3.4's does not, and the assignments it reads
  carry no role. There it needs `$this->get($submissionId)`, and the
  author's assignments from
  `StageAssignmentDAO::getBySubmissionAndRoleIds($submissionId, [Role::ROLE_ID_AUTHOR], null, $userId)`.
- Test: a scenario in which a manager switches the setting off while an
  author has an unfinished submission, and the author finishes it.

Small: one condition in one shared method, and a test.

## Evidence

- Kept scripts, in
  [shared/playwright/checks/issues/unfinished-submission-refuses-its-author/](https://github.com/pkp/e2e/tree/main/shared/playwright/checks/issues/unfinished-submission-refuses-its-author):
  - Part A:
    `MODE=role PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/unfinished-submission-refuses-its-author/walk.js`.
    `MODE=nb` after it is the neighbour check, `MODE=round` ticks the
    setting again.
  - Part B: `draft33.js` starts the submission on a `stable-3_3_0`
    dataset fleet, `carry.js` copies that install under the newer code
    and runs the upgrade, then `walk.js` with `MODE=upgrade`. The header
    of each script gives its command.
- Fix trial: `node bin/try-fix.js apply` with `fix.diff`, then the
  `upgrade`, `role` and `nb` modes, and `nb` again after the revert.
- Walked on `main`: ojs feb8569a37, omp c21790095, ops 4fca3df436,
  pkp-lib 9329705245. On 3.5: ojs b1c1313f99, omp b75351846, ops
  16a531add7, pkp-lib eb51e78f65. The submissions of part B were started
  on 3.3: ojs 470a578c08, omp 50f5608ac, ops 0d8ac417dd. PostgreSQL,
  pkp/datasets afb4690c (2026-12-22). MySQL not checked; nothing here
  depends on the database.
- Part B on `main` was walked past the failing upgrade:
  `I4860_MigratePublicationAddCreatedAt` copies the empty submission date
  of an unfinished submission into `publications.created_at` and then
  makes that column NOT NULL. `carry.js` with `PAST_CREATED_AT=1` gives
  the submission a date before the upgrade and empties it again after
  it. The saves were then refused as on 3.5.
- Part B on OPS (3.5 and `main`): the flag is 1 and the title and
  abstract are saved.
- OPS was not taken to "Submission complete": the walk uploads no
  preprint file, which "Review" asks for.
- 3.4, read in the code (pkp-lib 9730295753; ojs 8d2cf9351c, omp
  e9f020aaa, ops b6f25f6517): `canEditPublication()` reads the flag
  alone, `PKPSubmissionHandler::add()` and the migrations are the same,
  and `UserGroupForm::execute()` rewrites the assignments with no check
  for a change.
- 3.3, read in the code (pkp-lib d37257454f; ojs 57a4f64f2a, omp
  09af213a7, ops 85536745d3): the wizard's pages take
  `SubmissionAccessPolicy` only, and `AuthorGridHandler::canAdminister()`
  allows an unfinished submission. The walk on 3.3 stops at step 3.
- Not driven: an upgrade to 3.4, and a manager changing one author's
  "Permissions" box on an unfinished submission, which writes the same
  flag (`AddParticipantForm`, code).
- After the refused save the footer stays on "Saving" until a reload,
  which is a separate fault
  ([U21-A19](https://github.com/pkp/e2e/blob/main/docs/issues/U21-A19-wizard-refused-save-hangs-saving.md)).
