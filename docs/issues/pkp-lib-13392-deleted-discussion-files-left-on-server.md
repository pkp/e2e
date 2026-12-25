# Deleting a discussion leaves its attached files on the server, and the editor is not told

- **Severity** low
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code)
  - 3.3: OJS, OMP, OPS (code; another cause)
- **Introduced** `pkp/pkp-lib#10268` for `pkp/pkp-lib#10188` · [d24432eb64](https://github.com/pkp/pkp-lib/commit/d24432eb64da466b565677eb724a36e2e7fead0b) · 2024-08-08 · Kaitlin Newson (kaitlinnewson)
- **Upstream** pkp/pkp-lib#13392 (open), this report's origin; fix in PRs pkp/pkp-lib#13576 (`main`), pkp/pkp-lib#13551 (`stable-3_5_0`) and pkp/pkp-lib#13580 (the upgrade's clean-up, registered by pkp/ojs#5959, pkp/omp#2518 and pkp/ops#1457), all open
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13392`
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor deletes a discussion that has a file attached. The "Delete"
confirmation says "This action cannot be undone", and the discussion
goes from the list, but its files stay on the server. The editor is not
told.

No list shows a leftover file. A download link saved before the delete
is refused for the editor, and still works for the site administrator.
Once the discussion is gone, the file can be removed only by deleting
the whole submission, or by hand on the server.

The only trace on screen is in the Native XML export of the submission.
It completes, with a warning that names the leftover file.

## Impact

- **Lost:** no work. The server keeps files someone meant to remove,
  such as one sent by mistake, and they take up disk space.
- **Who:** every role that can delete a discussion, at any stage.
- **Way round:** only before the delete, and only for the files of the
  discussion's first message: open "Edit", take each file off ("Remove";
  on 3.5 the file row's "Delete"), then save. This also deletes a copy
  of the file that was taken into "Draft Files". There is none for a
  file on a later message.

Low: the discussion is gone as asked, and no screen leads to the file.
A saved link opens it only for the site administrator, who may open
every file, and for a person with the Reviewer role who uploaded that
file. It would be higher if the link still worked for anyone else.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (or `stable-3_5_0`), with
  nothing added.
- The submission, the stage and the participant:
  - OJS: submission 3, "The Facets Of Job Satisfaction: A Nine-Nation
    Comparative Study Of Construct Equivalence", Copyediting; Maria
    Fritz (`mfritz`).
  - OMP: submission 7, "Accessible Elements: Teaching Science Online and
    at a Distance", Copyediting; Maria Fritz (`mfritz`).
  - OPS: submission 1, "The influence of lactation on the quantity and
    quality of cashmere production", Production; David Buskins
    (`dbuskins`).
- A small file on your computer, here `replacement.pdf`.
- Access to the install's files folder (`files_dir` in
  `config.inc.php`). The submission's files are in
  `journals/1/articles/3` (OMP `presses/1/monographs/7`, OPS
  `contexts/1/submissions/1`).

Steps:

1. Sign in as `dbarnes` and open the submission at the stage above (OJS
   shown):
   `/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=3&workflowMenuKey=workflow_4`
   (OPS: `workflow_5`).
2. Look in the submission's folder and note how many files it holds.
3. Under "Copyediting Tasks & Discussions" (OPS "Production Tasks &
   Discussions"), press "Add". "Name": `lt25a file to remove`. Tick the
   participant. Message: `Please see the attached file.`
   [3.5: "Add discussion" under "Copyediting Discussions" or "Production
   Discussions"; the name goes in "Subject".]
4. Press "Attach Files" › "Upload File", choose `replacement.pdf`, press
   "Attach Files", then "Save".
   [3.5: "Upload File" under "Attached Files", component "Other",
   "Continue", "Continue", "Complete", then "OK".]
5. Look in the folder again: it holds one file more.
6. On the discussion's row, open "More Actions" › "Delete", then press
   "OK".
   [3.5: the arrow beside the name › "Delete" › "OK".]
7. Look in the folder once more.
8. Go to Tools › "Native XML Plugin" › "Export Articles" (OMP "Export",
   OPS "Export Preprints"), tick the submission and export it.

**Expected:** after step 6 the new file is gone from the folder. The
export has no warning about it.

**Observed:** the discussion is gone from the list, and the file is
still in the folder. Its rows are still in the database too:
`submission_files` (with `file_stage` 18 and an `assoc_id` naming a note
that no longer exists), `submission_file_revisions` and `files`. The
export's result lists it under "Warnings encountered:" (the number is
the file's; 47 on OJS):

```
The submission file 47 was skipped because it is attached to a record that will not be imported, such as a review assignment or discussion.
```

On OJS and OMP the list also names the review round's own files, which
is correct.

## Cause

Deleting a discussion deletes its messages with one bulk query, in
`EditorialTask::booted()` (`classes/editorialTask/EditorialTask.php`,
line 109):

```php
Note::withAssoc(PKPApplication::ASSOC_TYPE_QUERY, $task->id)->delete();
```

A bulk delete on an Eloquent query fires no model event. The clean-up of
a message's files is a model event, `Note::booted()`'s `deleted`
handler, so it never runs.

That handler would not be enough either. It deletes the
`submission_files` rows directly, which leaves the `files` row and the
stored file. `Repo::submissionFile()->delete()` removes all of them.

On 3.4 no file is left: `NoteDAO::deleteById()` deletes each one
through the repository, for `pkp/pkp-lib#8073` and `pkp/pkp-lib#8143`.
`pkp/pkp-lib#10268` turned notes into an Eloquent model, removed that
DAO and put the bulk delete in its place. On `main`,
`pkp/pkp-lib#12176` later added the handler, and the bulk delete skips
it.

Reach:

- 3.5: `Query::booted()` has the same bulk delete, and `Note` has no
  handler at all. So "Delete" on a single message of a discussion leaves
  its file as well (walked on the three apps), and so does "Cancel" on a
  new discussion after an upload, which calls the same
  `QueriesGridHandler::deleteQuery()` (code).
- `main`: `DELETE …/tasks/{taskId}/notes/{noteId}`
  (`EditorialTaskController::deleteNote()`) fires the handler, so it
  leaves only the stored file and its `files` row (code). No screen
  calls it.
- An editor's recommendation opens a discussion with the email's
  attachments on it (`IsRecommendation`). Deleting that discussion
  leaves those files too (code).
- Deleting a submission is not affected: `submission\DAO::deleteById()`
  deletes all of its files through the repository, leftovers included
  (code).
- 3.3 leaves the files too, for another reason: its
  `NoteDAO::deleteById()` never deleted them. The 3.4 clean-up was not
  carried to that branch.

## Proposed fix

Delete a discussion's messages one by one, so that the model event
fires. In the event, delete the message's own files through the
repository, and first release any copy of them: clear the copy's link to
the discussion's file and to the message, so that the copy survives.

`EditorialTask::booted()`:

```diff
-            Note::withAssoc(PKPApplication::ASSOC_TYPE_QUERY, $task->id)->delete();
+            Note::withAssoc(PKPApplication::ASSOC_TYPE_QUERY, $task->id)->get()->each->delete();
```

`Note::booted()`:

```php
static::deleted(function (Note $note) {
    $files = Repo::submissionFile()
        ->getCollector()
        ->filterByAssoc(PKPApplication::ASSOC_TYPE_NOTE, [$note->id])
        ->filterByFileStages([SubmissionFile::SUBMISSION_FILE_QUERY, SubmissionFile::SUBMISSION_FILE_NOTE])
        ->getMany();

    foreach ($files as $file) {
        // A copy taken into another list ("Draft Files") stays. The foreign key on
        // source_submission_file_id would delete it together with this file.
        DB::table('submission_files')
            ->where('source_submission_file_id', '=', $file->getId())
            ->update(['source_submission_file_id' => null]);
        Repo::submissionFile()->delete($file);
    }

    // Such a copy also carries this note's association
    DB::table('submission_files')
        ->where('assoc_type', '=', PKPApplication::ASSOC_TYPE_NOTE)
        ->where('assoc_id', '=', $note->id)
        ->update(['assoc_type' => null, 'assoc_id' => null]);
});
```

The whole diff is
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/deleted-discussion-files-left-on-server/fix.diff).
It makes the same one-by-one change in
`editorialTask\Repository::deleteBySubmissionId()`. That changes nothing
a user sees today, because the submission's files are already gone when
it runs. It is there so that no code deletes a discussion's messages in
bulk, and pkp/pkp-lib#13576 and its test already include it.

The rule belongs in `Note`: once the bulk deletes are replaced, every
way of deleting a discussion's message goes through it.
`Repo::submissionFile()->delete()` is how the rest of the code removes a
file, and it keeps a stored file that another row still uses.

Tried on `main` in OJS, OMP and OPS: the Steps end as Expected. The copy
in "Draft Files" stays and downloads (OJS, OMP), a submission's own file
attached with "Attach Workflow Files" stays where it was (OJS, OMP), and
another discussion's file is untouched.

**Why not pkp/pkp-lib#13576 as it is:** with it the Steps end as
Expected, but it also deletes files the editor is still using. With that
change applied, on OJS or OMP:

1. Take steps 1 to 4 above.
2. At Copyediting, press "Upload/Select Files" above "Draft Files", tick
   `replacement.pdf` under "Copyediting" and press "OK". The file is now
   listed in "Draft Files".
3. Delete the discussion.
4. Look at "Draft Files": the list is empty, and the file is gone from
   the server. Without the change the copy stays and downloads.

Two things tie the copy to the discussion:

- `ManageSubmissionFilesForm::importFile()` clones the file with its
  `assocType` and `assocId`, so the copy also matches
  `filterByAssoc(ASSOC_TYPE_NOTE, …)`.
- The copy's `source_submission_file_id` names the discussion's file,
  and that foreign key is `ON DELETE CASCADE`.

**Alternatives:**

- Releasing the copies in `submissionFile\Repository::delete()`: this
  would cover every list, since deleting any file deletes its copies
  elsewhere today. Whether that is intended is an
  [open question](https://github.com/pkp/e2e/blob/main/docs/specs/U36-submission-files.md#a13)
  for the team, so it is left out here.

**What goes with it:**

- 3.5: pkp/pkp-lib#13551 already adds the handler to `Note` and replaces
  the bulk deletes. Its handler is the one of pkp/pkp-lib#13576, and
  3.5's `importFile()` and foreign key are the same as on `main`, so it
  loses the "Draft Files" copy too and needs the same correction (code,
  not tried).
- 3.5, a separate fault: `query\Repository::deleteBySubmissionId()`
  selects by `assoc_id` alone, so deleting a submission today also
  deletes unrelated notes and notifications whose `assoc_id` matches one
  of its discussions (code). pkp/pkp-lib#13551 corrects that.
- The files already left behind need an upgrade migration. The one in
  pkp/pkp-lib#13580 was run on `main` after the Steps' deletes. It
  removes the leftovers, but also the "Draft Files" copy of a deleted
  discussion's file, stored file included. A
  [corrected version](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/deleted-discussion-files-left-on-server/migration/I13392_RemoveFilesOfDeletedNotes.php)
  selects only discussion files and releases their copies first. Run the
  same way, it removed the leftovers and kept the copy.
- `importFile()` does not belong to this fix: the handler above already
  protects the copy. It has a fault of its own. Because the copy keeps
  the message's association, the discussion on `main` lists the file
  twice, and "Remove" on the copy's line in "Edit" empties "Draft
  Files". Whoever mends that should clear only a note's association:
  `ManageProofFilesForm` sets the publication format before it calls the
  same method.
- OMP: a publication format's file can be taken from a discussion too
  (`ManageProofFilesForm`). The handler covers it, with no extra code
  (code).
- Activity Log: the repository's delete writes a "A file … was deleted"
  entry on the submission and one on the file. Deleting a discussion
  will therefore add a line per attached file to the submission's log
  (code).
- Test: pkp/pkp-lib#13576 brings `tests/classes/note/NoteTest.php`. Its
  mocked `Collector` knows only `filterByAssoc()` and `getMany()`, and
  its mocked `SubmissionFile` has no `getId()`. The handler above calls
  `filterByFileStages()` and `getId()`, so the mocks need both. Add a
  case with a "Draft Files" copy, expecting the discussion's file gone
  and the copy kept.

Medium: three short changes in pkp-lib, an upgrade migration registered
in the three apps, and a unit test.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/deleted-discussion-files-left-on-server/walk.js`
  (helpers in `lib.js` beside it), run on an install freshly loaded from
  PKP's default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/deleted-discussion-files-left-on-server/walk.js [neighbour|draft|others|wayround]`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5.
  With no mode it takes the Steps. `neighbour` (main) checks what the
  fix must leave, `draft` (main) reads "Draft Files" again after a
  migration, `others` (3.5) deletes a single message with a file, and
  `wayround` opens a saved download link and takes files off in "Edit".
- "Cancel" on 3.5 is claimed from the code: the script did not see its
  request before leaving the page.
- Fix trial: `node bin/try-fix.js apply <diff> <app>`, the default mode
  and `neighbour`, then `revert` and `neighbour` again, a fresh dataset
  before each walk. `pr-13576.diff` beside the script is the pull
  request's change without its test. The unit test was not written.
- Migration trial: after a `neighbour` walk on unchanged code,
  `cd <app root> && PKP_CONFIG_FILE=<config> php <script folder>/run-migration.php migration`
  (or `migration-pr-13580`, the pull request's class), then `draft`. It
  calls the class's `up()` alone; a whole upgrade was not run.
- Walked with PHP 8.3 and PostgreSQL:
  - `main`: `lib/pkp` 63c92db834 (OJS), d08e06d6ca (OMP, OPS), with the
    files the fix changes identical.
  - `stable-3_5_0`: `lib/pkp` f8d3de8bd3.
- Read in the code: 3.4 at `lib/pkp` 02ad930c96 and 3.3 at d37257454f
  (`QueriesGridHandler::deleteQuery()`, `QueryDAO::deleteById()`,
  `NoteDAO::deleteByAssoc()` and `deleteById()`).
- Saved link, walked on `main` and 3.5 in the three apps: the address of
  the file's link in the discussion downloaded it before the delete. The
  same address, opened after it by the same editor (`dbarnes`), answered
  "The current role does not have access to this operation." Opened by
  the site administrator (`admin`), it still downloaded the file.
- The other roles are from the code (`SubmissionFileAccessPolicy`).
  Authors, assistants, section editors and managers are refused, because
  `submissionFile\Repository::getWorkflowStageId()` finds no stage for
  such a file. The administrator's rule does not check the stage, and
  neither does the Reviewer role's, which lets a person open a file they
  uploaded. The missing stage is also why the Activity Log offers no
  "Download" for it.
- Way round, walked on the same installs: the file taken off in "Edit"
  left the folder and the database. With a copy in "Draft Files" (`main`,
  OJS and OMP), "Edit" listed the file twice, and "Remove" on the first
  line, the copy's, emptied "Draft Files". That removing the discussion's
  own file deletes the copy as well is from the code (the foreign key).
- MySQL not checked; the fault does not depend on the database.
