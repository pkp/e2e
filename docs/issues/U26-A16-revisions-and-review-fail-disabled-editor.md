# "Submit Review" and an author's revision upload fail, though both are saved, when an assigned editor's account is disabled

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: OJS, OMP (code)
  - 3.3: none (code; a disabled account causes no failure)
- **Introduced** `pkp/pkp-lib#8116` for `pkp/pkp-lib#7286` · [640018cfbe](https://github.com/pkp/pkp-lib/commit/640018cfbed748456338f03dfc7c3ded72728cb5) · 2022-08-03 · Vitalii Bezsheiko (Vitaliy-1)
- **Upstream** none found (2026-12-30)
- **Tracked in** spec U26 [A16](https://github.com/pkp/e2e/blob/main/docs/specs/U26-review-stage-and-rounds.md#a16), spec U28 [A25](https://github.com/pkp/e2e/blob/main/docs/specs/U28-reviewers-review.md#a25)
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

The server fails when a reviewer submits a review, or an author uploads a
revised file, on a submission with an assigned editor whose account is
disabled. The reviewer expects "4. Completion" but stays on step 3 with a
spinner and no message. The author expects "Continue" to lead on but gets
"HTTP Error." in the upload window and cannot finish it.

The review and the file are saved all the same, and the editors see them when
they open the submission. But neither person is told, and an author who tries
again adds a second copy of the file. After a review, the editors assigned
after the disabled one get no email; after an upload, no editor does.

A review fails unless the disabled editor had turned off the email about
completed reviews. An upload fails when no assigned editor has an enabled
account. When one does, the author's first revised file on the submission goes
through and every later one fails, in later review rounds too. A manager can
prevent both by enabling the account, or by removing the editor from the
submission, which also needs the account enabled for a moment.

## Impact

- **Lost**: the emails "Review complete: …" and "Revised Version Uploaded",
  which are not sent later. An editor who relies on them does not learn that the
  review or the revision is in until they open the submission. There the
  reviewer's row reads "Review Submitted", the file is listed, and the editor
  can go on. The "Activity Log" never gets its line for the completed review.
- **Who**: reviewers and authors of a submission whose editor left, and had
  the account disabled, while it was in review.
- **Way round**: none on the spot for the reviewer or the author, and nothing
  needs doing again. The review or the file is in place when they open the
  submission again. "Review pending." stays in the reviewer's "Tasks" until
  they delete it there or an editor marks the review complete, and the author
  can delete an extra copy of the file. To stop the next failure, a manager
  enables the account, removes the editor in the submission's "Participants"
  and disables the account again. Nothing tells the manager to: "Participants"
  leaves a disabled account out.

Medium: both tasks end in an error, but the work is saved and the editors can
carry on with it, and it takes an assigned editor with a disabled account. How
often submissions are in that state is not known.

## Steps to reproduce

Preconditions:

- OJS `main` with PKP's default test dataset. Each user's password is the
  username twice.
- A mail catcher such as Mailpit on `localhost:1025`, where the dataset's
  config sends its mail. A user's address is `<username>@mailinator.com`.
- The brackets give the words and submissions for OMP. OMP's submissions need
  two things first, done as `dbarnes`:
  - Submission 17, "Open Development: Networked Innovations in International
    Development", has no editor. Open it, press "Assign" in "Participants",
    choose "Series editor", press "Search", choose "David Buskins" and press
    "OK".
  - Submission 9, "Enabling Openness: The future of the information society in
    Latin America and the Caribbean", has David Buskins as its only editor.
    Open it, press "Request Revisions" and then "Record Decision".

Disabling the editor:

1. Sign in as `rvaca`. Open Settings › "Users & Roles", find Stephanie Berardo
   [David Buskins], choose "Disable User" in the row's menu and press "OK".

Submitting a review:

2. Sign in as `jjanssen` and open the review of submission 12, "Sodium
   butyrate improves growth performance of weaned piglets during the first
   period after weaning" [17]
   (`/index.php/publicknowledge/en/reviewer/submission/12`). Tick "Yes, I agree
   to have my data collected and stored according to the privacy statement.",
   and press "Accept Review, Continue to Step #2", then "Continue to Step #3".
3. Type a comment and choose the recommendation "Accept Submission" [OMP: no
   recommendation]. Press "Submit Review", then "OK".
4. Open the review's address again, then press "Tasks" in the header.
5. Sign in as `dbarnes`, open submission 12 [17] and press "Activity Log".

Uploading revisions:

6. [OMP: skip to step 8.] Sign in as `lkumiega` and open submission 13,
   "Hydrologic Connectivity in the Edwards Aquifer between San Marcos Springs
   and Barton Springs during 2009 Drought Conditions". Press "Upload
   revisions", choose "Article Text", upload a file, and press "Continue",
   "Continue" and "Complete".
7. Sign in as `dbarnes` and open submission 13.
8. As `lkumiega`, press "Upload revisions" on submission 13 again. Leave "This is
   not a revision of an existing file", choose "Article Text" and upload a
   second file. [OMP: this is the first upload. As `fperini`, open submission 9,
   press "Upload revisions", choose "Book Manuscript" and upload a file.]
9. Open the submission again, and read the emails in the mail catcher.

**Expected**, step 3: "4. Completion" opens with "Review Submitted". The
editors with an enabled account, `dbuskins` and `dbarnes`, get "Review
complete: Julie Janssen recommends Accept Submission for #12 …" [OMP: no other
editor is assigned, so nobody does]. The "Activity Log" has "The round 1 review
assigned to Julie Janssen for submission 12 has been completed." [3.5: "Julie
Janssen has completed the review for the round 1 review for submission 12."],
and "Review pending." for the submission is gone from the reviewer's "Tasks".

Step 8: the file is named in the upload box and "Continue" leads on. `dbarnes`,
who has signed in since the first upload's email, gets "Revised Version
Uploaded" [nobody does].

**Observed**, step 3: "3. Download & Review" stays, with a spinner beside "Go
Back" and with "Save for Later" and "Submit Review" greyed out. No message
appears. The server log reads (PHP 8.3.38):

```
POST /index.php/publicknowledge/en/reviewer/saveStep/12?step=3 → 500
PHP Fatal error:  Uncaught Symfony\Component\Mime\Exception\LogicException: An email must have a "To", "Cc", or "Bcc" header. in lib/pkp/lib/vendor/symfony/mime/Message.php:128
```

David Buskins, assigned before Stephanie Berardo, gets the email. Daniel
Barnes, assigned after her, does not. [OMP: nobody gets it.] In step 4 the page
opens on "4. Completion" with "Review Submitted", while "Tasks" still lists
"Review pending." for the submission. In step 5 the reviewer's row reads
"Review Submitted", and the log has no line for the completed review.

**Observed**, step 8: the upload box reads "HTTP Error." in red, the lists above
it are greyed out, and "Continue" stays disabled.

```
POST /index.php/publicknowledge/$$$call$$$/wizard/file-upload/file-upload-wizard/upload-file?submissionId=13&stageId=3&fileStage=15&reviewRoundId=10&… → 500
PHP Fatal error:  Uncaught Error: Call to a member function getDateLastLogin() on null in lib/pkp/classes/submissionFile/Repository.php:899
```

[OMP: the log line is the one of step 3.]

In step 9 "Revisions Uploaded" lists the new file, and the box above reads
"Revisions have been submitted and a decision is needed." Nobody has been
emailed. Repeating step 8 with the same file ends the same way and lists the
file twice.

The first upload, in step 6, works: `dbuskins` and `dbarnes` get "Revised
Version Uploaded" and the disabled account gets nothing. With every account
enabled, steps 3 and 8 end as Expected.

## Cause

Both actions store their work first and then email the submission's assigned
editors. Each reads the editors one by one with `Repo::user()->get()`, which
returns null for a disabled account unless its second argument is true
(`PKP\user\DAO::get()`, line 106).

**The review.** `PKPReviewerReviewStep3Form::execute()` (lib/pkp
`classes/submission/reviewer/form/PKPReviewerReviewStep3Form.php`, lines 234 to
242) sends one email per editor:

```php
$user = Repo::user()->get($userId);
$mailable
    ->from($context->getData('contactEmail'), $context->getData('contactName'))
    ->recipients([$user])
…
Mail::send($mailable);
```

`recipients()` drops the null, so the message has no recipient and
`Mail::send()` throws. The emails to the editors later in the loop, the removal
of the reviewer's task, the log entry and the closing of the reviewer's
one-click link all come after it.

**The revision.** `PKP\submissionFile\Repository::notifyEditorsRevisionsUploaded()`
(lib/pkp `classes/submissionFile/Repository.php`, lines 893 to 902) collects the
recipients for one email:

```php
$editor = Repo::user()->get($editorsStageAssignment->userId);
…
if (is_null($lastNotification) || strtotime($editor->getDateLastLogin()) > $lastNotification || strtotime('-1 day') > $lastNotification) {
    $recipients[] = $editor;
}
```

Once the submission has had a "Revised Version Uploaded" email, in any round,
`$lastNotification` is set and `getDateLastLogin()` is called on the null.
Before that the null joins the recipients and `recipients()` drops it. The send
throws only if that leaves nobody.

Disabling a user keeps their assignments. The team confirmed that on
`pkp/pkp-lib#11677`: "Disabled users should not receive emails, but we can
expect that they'll be assigned to submissions."

Both reads came with `pkp/pkp-lib#8116`, which moved these emails to the new
mailables. In 3.3 the review's email goes through
`PKPNotificationOperationManager::sendNotificationEmail()`, which skips a
disabled account (`if ($user && !$user->getDisabled())`), and the revision's
reads the editor with `UserDAO::getById()`, which returns a disabled account.

Reach:

- A disabled editor of any kind who is assigned to the stage: a Journal or Press
  Editor, a Section, Series or Guest Editor (code; walked with a Section Editor
  and a Series Editor).
- A new version of a file already listed under "Revisions Uploaded" sends the
  same email, and so does a revised file the author adds through the REST API
  (code).
- "Submit" in the submission wizard fails on a disabled editor or author in the
  same way, in other methods. That is
  [pkp-e2e#1294](https://github.com/pkp/e2e/issues/1294), whose fix does not
  reach these two.
- A reviewer's accept or decline (`ReviewerAction::getResponseEmail()`, line
  158) reads the editors the same way but does not fail, because it sends only
  when there is a recipient. When the only assigned editor is disabled, nobody
  is told. The code falls back to the journal's contact only when the list of
  recipients is empty, and a list holding one null is not. That is a separate
  fault, which this fix leaves out.
- The emails of a decision (`PKP\decision\Steps`) and the editorial reminder
  (`EditorialReminder`) already skip the null (code).

## Proposed fix

Skip a disabled editor in both loops
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/revisions-review-fail-disabled-editor/fix.diff)).

In `PKPReviewerReviewStep3Form::execute()`:

```diff
             $user = Repo::user()->get($userId);
+            // A disabled account keeps its assignment but gets no email
+            if (!$user) {
+                continue;
+            }
             $mailable
```

In `PKP\submissionFile\Repository::notifyEditorsRevisionsUploaded()`:

```diff
             $editor = Repo::user()->get($editorsStageAssignment->userId);
+            // A disabled account keeps its assignment but gets no email
+            if (!$editor) {
+                continue;
+            }
```

This is the check `Steps::getStageParticipants()` makes for the decision
emails, and `NotifyAuthorOnPublication` for the publication email ("Skip
disabled users").

When the disabled editor is the only one assigned, the review and the upload go
through and nobody is emailed. That matches what both methods do when no editor
is assigned: neither falls back to the journal's contact (code). Whether these
two emails should have such a fallback, as a reviewer's accept or decline has,
is a separate question.

Tried on `main`: on OJS and OMP steps 3 and 8 end as Expected, and the disabled
account gets no email. With every account enabled the same emails go to the same
editors with the fix as without it.

**Alternatives**

- Load the editor with `allowDisabled`: both actions work, but the disabled
  account is emailed, against the rule on `pkp/pkp-lib#11677`.
- Leave disabled accounts out where the assignments are read, in a scope on
  `StageAssignment`: it would cover the callers at once, but the access checks
  read the same assignments, and each use would have to be checked.
- Let the mailer ignore a message without recipients: it would not help the
  second upload, which fails before any message is built.

**What goes with it**

- Backport: the diff applies as it is to 3.5, and the steps end as Expected
  there on OJS and OMP. On 3.4 the first part applies and the second needs the
  same check after
  `Repo::user()->get($editorsStageAssignment->getUserId())`.
- `pkp-e2e#1294` proposes the same check for "Submit", so one pull request could
  carry both.
- No repair is proposed for reviews already hit.
- A test: an e2e scenario in which an assigned editor's account is disabled, a
  reviewer submits a review and reaches "4. Completion", and the author uploads
  two revisions. The enabled editor gets the emails, and the disabled account
  gets none.

Small: one check, repeated in two pkp-lib methods, and the test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/revisions-review-fail-disabled-editor/walk.js)
  (helpers in `lib.js` beside it), run on an install freshly loaded from the
  default dataset:
  `MODE=steps PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/revisions-review-fail-disabled-editor/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. `MODE=nb` takes the steps
  with every account enabled. `MODE=way` (OJS) enables the account, removes the
  editor and disables it again; the next upload worked (walked on 3.5).
- Walked 2026-12-30 on PostgreSQL and PHP 8.3.38, pkp/datasets c2e54fb
  (2026-12-29): `MODE=steps` on OJS and OMP, `main` and 3.5. The observed text,
  statuses and emails are the same on both, except the line number of the
  revision's error (828 on 3.5).
- The accept in step 2: on OMP, where the only assigned editor is disabled,
  neither that editor nor the press's contact (`rvaca`) got "Review accepted:
  …".
- Fix trial: `node bin/try-fix.js apply shared/playwright/checks/issues/revisions-review-fail-disabled-editor/fix.diff <app>`,
  then `MODE=steps` and `MODE=nb`, each on a freshly loaded dataset, `revert`,
  and `MODE=nb` again. OJS and OMP `main`. On 3.5 `MODE=steps` with the same
  diff, OJS and OMP.
- Tips: `main` OJS 8d2302c8f6, OMP b02d83db0 (`lib/pkp` df3295ba5e);
  `stable-3_5_0` OJS 1838d13871, OMP 079b6c4f8 (`lib/pkp` 8b5600c3fc);
  `stable-3_4_0` `lib/pkp` 9291a7c93e; `stable-3_3_0` `lib/pkp` 5dcf8d6e51.
- Code reads. 3.4: `PKPReviewerReviewStep3Form::execute()` (lines 233 to 241)
  and `notifyEditorsRevisionsUploaded()` (lines 806 to 815) have the same
  unchecked reads, `DAO::get()` returns null for a disabled account, and
  `recipients()` drops the null. 3.3: `PKPReviewerReviewStep3Form.inc.php`
  creates a notification whose email
  `PKPNotificationOperationManager::sendNotificationEmail()` skips for a
  disabled account, and `PKPSubmissionFileService::add()` reads the editor with
  `UserDAO::getById()`, whose `$allowDisabled` is true by default, so the
  disabled account is emailed.
- After the failure (code, `main`): marking the review complete deletes the
  reviewer's task (`PKPReviewerGridHandler`, line 856;
  `ReviewAssignmentController`, line 331). That the reviewer and the author can
  delete the task and the file is not from this walk: "Tasks" offers "Delete",
  and an author's own delete on "Revisions Uploaded" was walked on 2026-09-23.
- Introduced: `git blame` puts line 894 on e5a7262830 and line 234 on
  1137361c67, which rewrote the lines around the same call; 640018cfbe
  brought both calls. It is on `stable-3_4_0` and not on `stable-3_3_0`.
- Upstream search in pkp/pkp-lib, pkp/ojs, pkp/omp and pkp/ui-library, by
  disabled editor or user with review, upload, revision and email, "HTTP Error",
  "An email must have a", `getDateLastLogin`, `notifyEditorsRevisionsUploaded`,
  `RevisedVersionNotify`, `ReviewCompleteNotifyEditors` and
  `PKPReviewerReviewStep3Form`. `pkp/pkp-lib#11677`, `#12217` and `#14115` (all
  closed) fixed other emails to disabled accounts: the submission wizard's
  automatic editors, the decisions, and the request for an author's response.
- Not driven: a disabled Journal, Press or Guest Editor, a new version of a
  listed file, an upload through the REST API, and the turned-off email (code
  only). OPS has no review stage. MySQL not checked; without an order in the
  query, which editors come before the disabled one can differ by database.
