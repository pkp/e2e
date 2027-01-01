# A reviewer's file the editor shares with the author is missing from the author's submission page

- **Severity** low
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: none
  - 3.3: none (code)
- **Introduced** `pkp/ui-library#412` for `pkp/pkp-lib#7495` · [f77229c3](https://github.com/pkp/ui-library/commit/f77229c3bf383292c840fe98c77dba66cac6402b) · 2024-09-19 · Jarda Kotěšovec (jardakotesovec), the new author page without the list; `pkp/pkp-lib#11111` for `pkp/pkp-lib#10766` · [fca196cf22](https://github.com/pkp/pkp-lib/commit/fca196cf224781f55860da592312137a0bd25a80) · 2025-03-18 · Alec Smecher (asmecher), which removed the old page, the last one to show the list
- **Upstream** pkp/pkp-lib#12989 (open), this report's origin; no pull request names it. pkp/pkp-lib#10688 (closed) left the list out of the new page on purpose, mainly because it seemed unable to show any file; on 3.4 it does (Cause). pkp/pkp-lib#7144 (open) asks for another kind of file, those an editor uploads to the letter
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#12989`
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor can attach a reviewer's file to the decision letter, which
shares it with the author. When the review was anonymous, the author
then finds the file nowhere on the submission's Review page. They have
it only as an attachment of the decision email.

Anonymous review is the default. Up to 3.4 the Review page listed these
files under "Reviewer's Attachments". With an open review the author
still finds the file, in the "Read Review" window.

The list was left out of the new page on purpose, because it seemed
unable to show any file. That reason does not hold: 3.4 still lists
them. Bringing the list back takes a change on the server as well as on
the page.

## Impact

- **Lost**: no data. The author has nowhere in the journal to download
  the file, and nothing tells the author or the editor that it is
  missing there.
- **Who**: authors whose anonymous reviewers uploaded a file that the
  editor attached to a letter asking for revisions, or accepting or
  declining the submission.
- **Way round**: use the email's attachment. If the email is gone, the
  editor can send the file again in a discussion.

Low: the file reaches the author by email, so the revision can go
ahead. Journals whose authors often do not receive the email or its
attachment would raise it to medium.

## Steps to reproduce

Preconditions:

- The default dataset, OJS or OMP `main`.
- A small text file on your computer, `notes-on-tables.txt`.
- An install whose outgoing mail is caught, by Mailpit for example, to
  see the email's attachment in step 10.

| | OJS | OMP |
|---|---|---|
| Submission | 12, "Sodium butyrate improves growth performance of weaned piglets during the first period after weaning" | 2, "The West and Beyond: New Perspectives on an Imagined Region" |
| Reviewer, invited to an anonymous review | `phudson` | `gfavio` |
| Author | `lchristopher` | `afinkel` |

1. Sign in as the reviewer and open
   `/index.php/publicknowledge/en/reviewer/submission/12` (OMP: `/2`).
2. Tick the privacy box if shown, press "Accept Review, Continue to
   Step #2", then "Continue to Step #3".
3. Under "Reviewer Files", press "Upload File", choose
   `notes-on-tables.txt`, and press "Continue", "Continue" and
   "Complete".
4. Type a comment under "For author and editor", choose the
   recommendation "Revisions Required" (OJS only), press "Submit
   Review", then "OK".
5. Sign in as `dbarnes`, open the submission, and on its Review stage
   press "Request Revisions". Leave the window's first choice selected,
   "Revisions will not be subject to a new round of peer reviews.", and
   press "Next".
6. On "Notify Authors", press "Attach Files", then "Attach Review
   Files". Tick `notes-on-tables.txt` and press "Attach Selected".
7. Press "Continue" if there is a further page, then "Record Decision".
8. Sign in as the author and open the submission from "My Submissions".
   It opens on "Review Round 1".
9. Under "Notifications", open "Your submission has been reviewed and we
   encourage you to submit revisions".
10. In the mail catcher, open the email of the same subject sent to the
    author, and look at its attachments.

**Expected**: in step 8 the Review page lists `notes-on-tables.txt` with
a link to download it, as 3.4 does under "Reviewer's Attachments".

**Observed**: the page shows "Round 1 Status", "Notifications",
"Revisions Uploaded" with "No Items", "Author Response" (`main` on OJS)
and the discussions. The file's name is nowhere on it. The letter in
step 9 holds the text alone. The email in step 10 has
`notes-on-tables.txt` attached.

With an open review the author does find the file. To see it, before
step 1 sign in as `dbarnes`, open the submission's Review stage, and in
the reviewer's row choose "Edit" under "More Actions". Set "Review Type"
to "Open" and press "OK". In step 8 the author's page then has a "Read
Review" button, and its window lists the file under "Reviewer Files".

## Cause

The server still shares the file. When the decision is recorded,
`NotifyAuthors::shareReviewAttachmentFiles()`
(`lib/pkp/classes/decision/types/traits/NotifyAuthors.php`) sets
`viewable` on each reviewer's file attached to the letter. Its comment
says why: "This flag makes the file visible to the author from the
author submission dashboard." The author is also allowed to download
such a file (`SubmissionFileAccessPolicy`, rule 3d).

No screen reads that flag for the author any more. The author's Review
page is built by `getPrimaryItems` for the review stages in
ui-library's `workflowConfigAuthorOJS.js` and
`workflowConfigAuthorOMP.js`. It adds one file list, the author's own
revisions (`WORKFLOW_REVIEW_REVISIONS`). The list of shared reviewers'
files was never added.

The old author page had it: `reviewRoundInfo.tpl` loaded
`AuthorReviewAttachmentsGridHandler`, titled "Reviewer's Attachments".
The cleanup in `pkp/pkp-lib#10766` removed the code that showed that
template.

Leaving the list out was a decision, recorded in `pkp/pkp-lib#10688`,
for two reasons:

- "it seems that there is no way to display files in Reviewer's
  Attachment grid in 3.4/3.5". This does not hold: on 3.4 these same
  Steps list the file there.
- It "might be better to show nothing than just some of them". It is
  true that the list holds only reviewers' files. A letter's other
  attachments (files the editor uploads, "Attach Submission Files",
  "Attach Library Files") are never marked `viewable` and were not in
  the list on 3.4 either. Whether a partial list is worse than none is
  for the team to weigh.

Reach:

- "Request Revisions" (walked), and "Resubmit for Review", "Accept
  Submission" and "Decline Submission", which share files the same way
  (code).
- OMP's Internal Review as well as its External Review (walked). The
  author's Internal Review page has no "Notifications" either, so the
  letter cannot be reopened there.

## Proposed fix

Give the author's Review page its "Reviewer's Attachments" list back,
built like the page's other file lists
([`fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/shared-reviewer-file-not-on-author-page/fix.diff)).

In ui-library, a new `FileManager` configuration, added above "Revisions
Uploaded" in `workflowConfigAuthorOJS.js` (which also serves OMP's
External Review) and `workflowConfigAuthorOMP.js` (Internal Review):

```diff
+	AUTHOR_REVIEW_ATTACHMENTS: () => ({
+		permissions: [
+			{
+				roles: [pkp.const.ROLE_ID_AUTHOR],
+				actions: [Actions.FILE_LIST],
+			},
+		],
+		actions: [Actions.FILE_LIST],
+		fileStage: pkp.const.SUBMISSION_FILE_REVIEW_ATTACHMENT,
+		titleKey: tk('grid.reviewAttachments.title'),
+	}),
```

In pkp-lib, `PKPSubmissionFileController::getMany()` refuses that file
stage today. The fix changes three things there:

- It accepts `SUBMISSION_FILE_REVIEW_ATTACHMENT` when the request names
  it and the user has access to a review stage. A request that names no
  stage answers as before.
- It lists only the files marked `viewable`, so a reviewer's file the
  editor did not share stays hidden. This holds for every caller: an
  editor or a plugin that asks for this stage gets the shared files
  only. No such caller exists today, since the stage was refused.
- It leaves out of these entries what the author's list does not show.

Tried on `main` in OJS and OMP. With the fix in, step 8 lists the file
and its link downloads it. A second reviewer's file that the editor did
not attach stayed hidden, and the list read "No Items" before the
decision. OMP's Internal Review behaved the same.

**Alternatives**:

- Load the old `AuthorReviewAttachmentsGridHandler` list in the new
  page: no API change, and it already lists the right files. It would
  put a legacy grid back on a page that was moved off them.
- Show the attachments inside the letter under "Notifications", as the
  issue also asks: this would cover the editor's own uploads too
  (`pkp/pkp-lib#7144`), but the email log stores no attachments, so it
  needs a schema change and a place to keep the files.

**What goes with it**:

- No data to repair: files shared since 3.5 are already marked
  `viewable`, so the list shows them too.
- With an open review a shared file is listed twice, in "Reviewer's
  Attachments" and in "Read Review", as on 3.4 (code).
- Three other letters to the author offer "Attach Review Files" but do
  not call `shareReviewAttachmentFiles()`: "New Review Round", "Revert
  Decline" and, on `main` only, "Request Author Response" (code). A file
  attached there stays unlisted. The fix leaves them out because it
  restores what 3.4 showed, and 3.4 did not share from the first two
  either. One more call in each would cover them, if the team wants it.
- `AuthorReviewAttachmentsGridHandler` and `reviewRoundInfo.tpl` are
  used by no screen and can go.
- On `stable-3_5_0` the diff applies except for the new block in
  `useFileManagerConfig.js`, which has to be placed by hand.
- A test that records "Request Revisions" with one of two reviewers'
  files attached and checks that the author's page lists that one only.

As a proposal, medium: changes in two repositories (pkp-lib and
ui-library), a files API that answers for one more file stage, and a
test.

## Evidence

- Kept script:
  [`shared/playwright/checks/issues/shared-reviewer-file-not-on-author-page/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/shared-reviewer-file-not-on-author-page/walk.js)
  (helpers in `lib.js` beside it). From the repo root, after resetting
  the dataset fleet (`npm run fleet-prep -- --feature <f> --dataset <n> --reset`):
  `PROBE_FEATURE=<f> PROBE_AGENT=<run> node bin/probe.js ojs,omp shared/playwright/checks/issues/shared-reviewer-file-not-on-author-page/walk.js`.
  `MODE=nb` in front adds a second reviewer's file that the editor does
  not attach, which must stay hidden; `MODE=open` walks the open review
  (done on OJS `main` only); `PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35`
  (or `stable-3_4_0`, `r34`) walks an older version.
- Walked 2027-01-01 on PostgreSQL, the datasets of pkp/datasets
  `36523b59` (2026-12-31): `main` OJS `8de502dab7`, OMP `7671666964`,
  each with pkp-lib `df3295ba5e`; `stable-3_5_0` OJS `1838d13871`, OMP
  `079b6c4f89`, each with pkp-lib `8b5600c3fc`; `stable-3_4_0` OJS
  `792fe5d38b`, OMP `a8de4e90f7`, each with pkp-lib `c0bff44f51`. On all
  six the email carried the file and the database marked it `viewable`;
  only 3.4's author page listed it.
- 3.4 was walked, not only read, because two comments upstream
  (`pkp/pkp-lib#10688`, and `pkp/pkp-lib#7144` of 2025-05-06) say its
  list stays empty.
- Fix trial, per app, each walk on a freshly reset fleet. With
  `node bin/try-fix.js apply shared/playwright/checks/issues/shared-reviewer-file-not-on-author-page/fix.diff <app>`:
  the Steps (file listed) and `MODE=nb` (second file hidden). After the
  revert: `MODE=nb` again (no list). Not tried on 3.5
  (`patch --dry-run` only).
- Code read on `main`: `NotifyAuthors`, its callers and every decision
  type with `getFileAttachers()`; `RequestReviewResponsePage`,
  `RequestAuthorResponse` and `AuthorResponseManager`;
  `SubmissionFileAccessPolicy` and `SubmissionFileStageRequiredPolicy`;
  `PKPSubmissionFileController::getMany()` and
  `Repository::getAssignedFileStages()`; ui-library's author
  configurations, `useFileManagerConfig.js` and `fileManagerStore.js`;
  `LogMigration` (the email log's columns).
- 3.3 (`stable-3_3_0`, pkp-lib `5dcf8d6e51`), code:
  `EditorDecisionWithEmailForm` marks each selected file `viewable`, and
  `AuthorDashboardReviewRoundTabHandler` shows the same "Reviewer's
  Attachments" list once a decision email was sent. OPS has no review
  stage on any version.
- Introduced: f77229c3 carried an unused `REVIEW_ATTACHMENTS`
  configuration marked "TODO after triage", which deb4165c (2024-12-18,
  `pkp/pkp-lib#10688`) removed. The old page stayed available behind `enable_new_submission_listing` until
  fca196cf22 (0daad598b6 on `stable-3_5_0`).
- The origin issue says the email lacks the file too. It did not on any
  of these walks. The issue also expects a link inside the letter under
  "Notifications"; 3.4's letter has none either.
- Upstream searches (pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ui-library,
  2027-01-01): "review attachment author dashboard", "reviewer
  attachments author workflow 3.5", "Reviewer's Attachments", "attached
  review files request revisions author", "reviewer uploaded file not
  visible to author", `AuthorReviewAttachmentsGridHandler`,
  `shareReviewAttachmentFiles`, `workflowConfigAuthorOJS`.
