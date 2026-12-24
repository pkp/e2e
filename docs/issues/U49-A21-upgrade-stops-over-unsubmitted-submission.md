# One submission begun on 3.3 and never submitted stops the upgrade to `main` and breaks the site

- **Severity** high
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: none
  - 3.4: none (code; the failing step is new on `main`)
  - 3.3: none (code; the failing step is new on `main`)
- **Introduced** `pkp/pkp-lib#10810` for `pkp/pkp-lib#10669` · [958592a159](https://github.com/pkp/pkp-lib/commit/958592a15966ca41ce8b02cfe655b74d7f554241) · 2025-05-29 · Dimitris Efstathiou (defstat)
- **Upstream** none found (2026-12-24)
- **Tracked in** spec U49 [A21](https://github.com/pkp/e2e/blob/main/docs/specs/U49-publish-schedule-and-versions.md#a21)
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An administrator upgrades a site to `main`, and the upgrade stops partway
with a database error. One submission that an author began on 3.3 and
never submitted is enough to cause it, also when the site has moved to
3.4 or 3.5 since.

The site is then broken: "My Submissions" answers with a server error,
and so do a journal's and a preprint server's home pages. Running the
upgrade again fails too, so the administrator has to restore a backup.
The error does not say that a submission is the cause. Deleting the
unfinished submissions first avoids it, but on 3.3 the screens offer
"Delete" only to their authors.

Two other leftovers stop the upgrade the same way: a QuickSubmit page
that someone opened on 3.5 and left without pressing "Save" or "Cancel",
and a book imported on 3.3 with the press's command-line CSV tool. A
submission begun on 3.4 or 3.5 through "New Submission" does no harm.

## Impact

- **Lost**: the use of the site until the database is restored. Without
  a backup there is no known way back.
- **Who**: administrators of any site that took submissions on 3.3, and
  of a journal where someone left a QuickSubmit page open, on 3.5 or
  older.
  Unfinished submissions pile up: in `pkp/pkp-lib#4540` one journal on
  3.3 wants to clear "25+" of them, and journals that came from OJS 2
  have "hundreds".
- **Way round**: only before the upgrade, and only for someone who knows
  the cause.
  - Delete the unfinished submissions, QuickSubmit's included. On 3.5 a
    manager has "Delete Incomplete Submissions". OJS and OPS also have
    `php tools/deleteSubmissions.php <submission id> …` on 3.3, 3.4 and
    3.5, and OJS 3.3 has `php tools/deleteIncompleteSubmissions.php 0`
    for all of them at once (since 3.3.0-17). OMP 3.3 and 3.4 have
    neither: there each author deletes their own.
  - Or fill in the missing submission dates in the database. This covers
    all three leftovers, and is the only way that keeps a CSV book:
    `UPDATE submissions SET date_submitted = last_modified WHERE date_submitted IS NULL;`
    An unfinished submission stays under "Incomplete submissions" for its
    author, but managers may then also find it under "Needs editor".

High, not critical: with a backup no data is lost, and no numbered
release has the fault yet.

## Steps to reproduce

**A. An unfinished submission from 3.3**

Preconditions:

- PKP's default test dataset for `stable-3_3_0`, on OJS, OMP or OPS 3.3.
- A copy of the database, because the upgrade leaves it unusable.
- Just before the upgrade, `usageStats/usageEventLogs` emptied in the
  files directory. The dataset brings a log there, and every upgrade from
  3.3 refuses one that is old or names another address.

1. On 3.3, sign in as `ccorino` [OMP: `aclark`; OPS: `ckwantes`]. Press
   "New Submission", fill in the first page and press "Save and
   continue". Stop at "2. Upload Submission" and sign out.
2. Put the `main` code in place of the 3.3 code. Keep `config.inc.php`
   and the files directory.
3. Run `php tools/upgrade.php upgrade`.
4. Open the home page, `/index.php/publicknowledge`. Then sign in as the
   same author and open "My Submissions",
   `/index.php/publicknowledge/en/dashboard/mySubmissions`.
5. Run the upgrade again.

To go through 3.5, upgrade the site from step 1 with the 3.5 code first.
That succeeds. Then take steps 2 to 5.

**B. A QuickSubmit page left open** (OJS, from 3.5)

Preconditions: the default dataset for OJS `stable-3_5_0`, with PKP's
QuickSubmit plugin installed.

1. Sign in as `dbarnes`. Open Tools › "QuickSubmit Plugin", then go to
   another page without pressing "Save" or "Cancel".
2. Take steps 2 to 5 of part A, replacing the 3.5 code. Open "My
   Submissions" as `ccorino`.

**C. A book from the CSV tool** (OMP, from 3.3)

Preconditions: those of part A for OMP, a category "Books" added in
Settings › Press › "Categories", and a folder holding any PDF as
`book.pdf` and this `books.csv`:

```
pressPath,authorString,title,abstract,seriesPath,year,isEditedVolume,locale,filename,doi,keywords,subjects,bookCoverImage,bookCoverImageAltText,categories,genreName
publicknowledge,"Given1,Family1,given1.family1@example.com",Imported book,Abstract text,,2024,1,en_US,book.pdf,,,,,,Books,MANUSCRIPT
```

1. Run
   `php tools/importExport.php CSVImportExportPlugin <folder>/books.csv admin`.
   It prints that the book was imported.
2. Take steps 2 to 5 of part A. Open "My Submissions" as `aclark`.

**Expected**: step 3 ends with "Successfully upgraded to version
3.6.0.0". The site opens, and in part A the author finds the submission
in "My Submissions".

**Observed**: step 3 stops with:

```
[migration: PKP\migration\upgrade\v3_6_0\I4860_MigratePublicationAddCreatedAt]
[revert migration: PKP\migration\upgrade\v3_6_0\I4860_MigratePublicationVersion]
[revert migration: APP\migration\upgrade\v3_6_0\I10404_UpdateCategoryImageNameFields]
[downgrade for "APP\migration\upgrade\v3_6_0\I10404_UpdateCategoryImageNameFields" unsupported: Downgrade not supported]
ERROR: Upgrade failed: DB: SQLSTATE[23502]: Not null violation: 7 ERROR:  column "created_at" of relation "publications" contains null values (…)
```

In step 4 the home page answers 500 with an empty page. [OMP: it
opens.] "My Submissions" answers 500 in all three apps.

Step 5 stops on another error. From 3.3 it is
`column best.assoc_id does not exist` [OPS:
`relation "journals" does not exist`]. From 3.5 it is
`relation "reviewer_recommendations" already exists`.

The upgrade page (`installed = Off`, then
`/index.php/index/en/install/upgrade`) stops the same way. It shows
"Errors occurred during installation:" and "A database error has
occurred:" with the same message.

Controls: the upgrade succeeds after each way round under Impact, and
with a submission begun on 3.4 through "New Submission" and left at
"Details".

## Cause

`main` gives every version of a submission a creation date,
`publications.created_at`. `I4860_MigratePublicationAddCreatedAt::up()`
(pkp-lib `classes/migration/upgrade/v3_6_0/`) fills it in this order:

- (a) It adds the column with the current time as its default.
- (b) It copies `publications.last_modified` into every row.
- (c) It overwrites each submission's first version with
  `submissions.date_submitted`.
- (d) It makes the column NOT NULL.

(b) and (c) copy the source value even when it is empty, and then (d)
fails.

Where the empty values come from:

- **3.3's submission wizard** stores `date_submitted` only when the
  author finishes the last page
  (`PKPSubmissionSubmitStep4Form::execute()`). No later upgrade step
  fills it. On 3.4 and 3.5 "Begin Submission" stores a date at once.
- **The QuickSubmit plugin** creates its submission when the page opens.
  It sets `submissionProgress` before it calls
  `Repo::submission()->add()`, which then leaves the date out; "Begin
  Submission" does not set it. The plugin's 3.3 and 3.4 versions do the
  same (code).
- **3.3's CSV tool for presses** stores neither `date_submitted` nor the
  version's `last_modified`, although the book is published
  (`CSVImportExportPlugin::_processSubmission()` and
  `_processPublication()`). The 3.4 and 3.5 tools store both (code).

The site stays broken because the installer undoes its finished steps only
as far as the first that has no undo: here one step, then "Downgrade not
supported". It never undoes the failed step itself. Putting the 3.5 code
back does not help: "My Submissions" still answers 500, and so does a
preprint server's home page.

## Proposed fix

In `I4860_MigratePublicationAddCreatedAt::up()`, copy a date only where
there is one, and for a submission without a submission date take the date
it was last changed:

```diff
-        DB::table('publications')->update([
+        DB::table('publications')->whereNotNull('last_modified')->update([
             'created_at' => DB::raw('last_modified')
         ]);
…
-            ->select('submission_id', 'date_submitted')
+            ->select('submission_id', DB::raw('COALESCE(date_submitted, last_modified) AS created_at'))
+            ->whereNotNull(DB::raw('COALESCE(date_submitted, last_modified)'))
             ->orderBy('submission_id')
…
-                            ->update(['created_at' => $submission->date_submitted]);
+                            ->update(['created_at' => $submission->created_at]);
```

A CSV book gets the date of its import. A submission with no date at all
keeps the default, the time of the upgrade. Nothing else changes.

Tried on `main` on the three apps with
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-stops-over-unsubmitted-submission/fix.diff):
parts A, B and C end with "Successfully upgraded to version 3.6.0.0",
the site opens, and the author has the unfinished submission in the list.
An upgrade from 3.4 gives every version the same creation date with the
fix and without it.

**Alternatives**

- Only skip the empty dates, without `submissions.last_modified`: the
  upgrade succeeds, but a CSV book's first version gets the time of the
  upgrade. `I11913_AssociatePublicationsWithReviewRounds`, a few steps
  later, takes the version with the oldest `created_at` as the first. On
  a CSV book with a review round and a second version it attached the
  round to the second version. With the fix above it takes the first.
- A pre-flight check that refuses the upgrade: the site stays whole, but
  administrators have to clear submissions that do no harm.

**What goes with it**

- Data repair: none. A site the step stopped on goes back to its backup.
- Backport: none.
- Test: the apps' CI already upgrades PKP's `stable-3_3_0` dataset to
  `main`, but it holds no unfinished submission. Each app's
  `stable-3_3_0` CI builds it from its Cypress tests and pushes it to
  `pkp/datasets`, so adding one is a data change in three repositories.
  It has to land after the fix, or the upgrade jobs of `main` fail.

Small: a few lines in one upgrade step. The test data comes on top.

## Evidence

- Kept scripts, in
  [shared/playwright/checks/issues/upgrade-stops-over-unsubmitted-submission/](https://github.com/pkp/e2e/tree/main/shared/playwright/checks/issues/upgrade-stops-over-unsubmitted-submission):
  - `walk.js`: `MODE=begin` on a `stable-3_3_0` dataset fleet, then on
    `main` `FROM=stable-3_3_0 MODE=upgrade PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js <app> <walk.js>`.
    Its header lists the other modes.
  - `migration.php`: the failing step alone, on MySQL or MariaDB.
- Walked on `main`, OJS, OMP and OPS: part A from 3.3, by the command
  line and by the upgrade page (its words are from the run through 3.5
  on OJS), and through 3.5. Part B on OJS and part C on OMP, the only
  apps that have them.
- Ways round, each followed by an upgrade to `main` that succeeded: the
  screens on 3.3 and 3.5 and the `UPDATE` line, three apps (QuickSubmit's
  leftover on 3.5 too); both tools on 3.3, on the apps that have them.
  Read in the code only: the tool on 3.4 and 3.5, and who is offered
  "Delete" on 3.4. "Needs editor" was seen on OMP.
- "Putting the 3.5 code back" was driven on the three apps. Going back to
  3.3's or 3.4's was not.
- Fix trial: `node bin/try-fix.js apply <fix.diff> <app>`, then `upgrade`
  from 3.3 (OMP with a CSV book that also had a review round and a second
  version), from 3.5 with QuickSubmit's leftover, and from 3.4 (21, 18
  and 21 versions compared).
- Database: PostgreSQL. On MySQL 8.0.46 and MariaDB 10.11.19 only the
  step itself was run, over two hand-made tables: it stops there too
  ("1138 Invalid use of NULL value", "1265 Data truncated for column
  'created_at'") and completes with the fix.
- Tips on `main`: ojs 72ce089930 (pkp-lib 63c92db834), omp fdaa061ad and
  ops 02762db6f4 (pkp-lib d08e06d6ca); the step's file is the same in
  both. 3.5: ojs f773b2bdae, omp 2b54ca034, ops a01504111a, pkp-lib
  f8d3de8bd3. Installs upgraded from: 3.4 ojs e39c06da51, omp a94dd5103,
  ops b7d6efdfce, pkp-lib c0bff44f51; 3.3 ojs a75ac8122d, omp b987e7ef1,
  ops 0d8ac417dd, pkp-lib 1b0700cb7f. Code read on 3.4 and 3.3: pkp-lib
  02ad930c96 and d37257454f. pkp/datasets 3f59659a (2026-12-23).
- pkp/quickSubmit: `stable-3_5_0` a73461d, walked; `stable-3_4_0` and
  `stable-3_3_0`, `QuickSubmitForm::initData()` read.
- Trackers searched 2026-12-24: pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and
  pkp/ui-library, by the symptom, "created_at" and the class name.
  `pkp/pkp-lib#7224` (open): QuickSubmit's leftovers, not the upgrade.
- Unverified: submissions begun before 3.3, such as those from OJS 2.
