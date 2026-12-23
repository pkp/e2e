# An author's "Submit" fails, though the submission goes in, when an editor on the draft has a disabled account

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS (on OPS "Submit" works; only the comments' email goes wrong)
  - 3.5: OJS, OMP, OPS (another cause, on OPS only)
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; a disabled account is still loaded)
- **Introduced** `pkp/pkp-lib#8495` for `pkp/pkp-lib#7191` · [e79fc21e20](https://github.com/pkp/pkp-lib/commit/e79fc21e20f7c47c194d87e25b23897bbc036e77) · 2022-10-18 · Nate Wright (NateWr), in a PR opened by Alec Smecher (asmecher); the comments' email: `pkp/pkp-lib#11587` for `pkp/pkp-lib#10406` · [e0839a4088](https://github.com/pkp/pkp-lib/commit/e0839a4088d96a886c075a5c2696f1c0962f3fa8) · 2025-08-04 · Vitalii Bezsheiko (Vitaliy-1)
- **Upstream** pkp/pkp-lib#11677 (closed), the same failure, fixed only for editors assigned through a section's "Editorial Assignments"; none found for an editor already on the draft (2026-12-23)
- **Tracked in** spec U21 [A34](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a34), [A35](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a35)
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

The server fails when an author, or a manager finishing someone's draft,
presses "Submit" on a submission that already has an editor whose account
is disabled. They expect "Submission complete" but stay on "Review", under
"There are one or more problems that need to be fixed before you can
submit", with nothing marked and "Submit" disabled. The submission has gone
in all the same, and nobody is told: the author gets no acknowledgement, no
editor or manager gets an email, and what the author typed for the editors
opens no discussion.

An editor is on an unfinished submission when a Journal Manager assigned
them to it or when they started it themselves. On a preprint server
"Submit" works, but the author's comments are emailed to the disabled
account, which should get no email.

## Impact

- **Lost**: the messages, for good: they are not sent later. The typed
  comments are still stored, but no page shows them to a manager (only the
  REST API returns them), so the author has to write them again.
- **Who**: the author, or the manager who finishes the draft of an editor
  who has left. It happens on nearly every such submission (an editor who
  had turned off the "submission submitted" email does not trigger it), but
  few drafts have an editor before they are submitted.
- **Way round**: before "Submit", a manager can enable the account again.
  Taking the editor off the draft works only before the account is
  disabled, because "Participants" does not list a disabled account. After
  "Submit" there is nothing to repeat: the submission is under the author's
  My Submissions and the managers' "Active submissions".

Medium: a core task fails with a misleading message and silently drops
its emails, but only in a rarely met state, and the submission is not
lost. It would be high if editors were often on drafts before the author
submits.

## Steps to reproduce

Preconditions:

- OJS `main` with PKP's default test dataset. Nothing else is created. Each
  user's password is the username twice.
- The brackets give the words for OMP `main`, and for OPS on a
  `stable-3_5_0` install with that branch's dataset. On OPS `main` the same
  steps end in "Submission complete", and the comments' email reaches
  Minoti Inoue.

An editor the manager assigned:

1. Sign in as `ccorino` [OMP: `aclark`] and press "Start A New
   Submission". Type the title "Disabled editor on a draft", choose
   "Articles" [OMP, OPS: no section to choose] and "English", tick the
   boxes and press "Begin Submission". Press "Save for Later".
2. Sign in as `rvaca` and open "Active submissions". Note the new
   submission's number. Its row offers only "Complete submission", so open
   its workflow by the address
   `/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=<number>&workflowMenuKey=workflow_1`
   [OPS: `workflow_5`].
3. In "Participants" press "Assign". Choose "Section editor" [OMP: "Series
   editor"; OPS: "Moderator"], press "Search", choose "Minoti Inoue" and
   press "OK".
4. Open Settings › "Users & Roles", find Minoti Inoue, choose "Disable
   User" in the row's menu and press "OK".
5. Sign in as `ccorino` [`aclark`] again. On My Submissions press "Complete
   submission" in the row. Upload a file as "Article Text" [OMP: "Book
   Manuscript"; OPS: "Preprint Text"], type an abstract, and type a line
   under "Comments for the Editor" [OMP: "Cover Note to Editor"; OPS:
   "Comments for the Moderator"]. [OPS: also choose "This preprint has not
   been published elsewhere."] Press "Continue" up to "Review".
6. Press "Submit", then "Submit" in the confirmation window.
7. As `rvaca`, open the submission from "Active submissions", and its
   "Activity Log".

An editor's own draft:

8. Sign in as `dbarnes`, start a second submission as in step 1 and press
   "Save for Later".
9. As `rvaca`, disable Daniel Barnes's account as in step 4. In "Active
   submissions" press "Complete submission" in the draft's row, then
   finish and submit it as in steps 5 and 6.

**Expected**, step 6: "Submission complete". The author gets "Thank you for
your submission to Journal of Public Knowledge". The section's editors
`dbarnes`, `dbuskins` and `sberardo` get "You have been assigned as an
editor on a submission to Journal of Public Knowledge" [OMP: the managers
get "A new submission needs an editor to be assigned: …" and a task; OPS:
no such email]. The comments open a discussion, and are emailed to its
enabled participants. The "Activity Log" has "Article submitted" [OMP:
"Initial submission completed."; OPS: "Preprint submitted"]. Minoti Inoue
gets no email.

**Expected**, step 9: "Submission complete", with the same emails to
`dbuskins` and `sberardo` [OMP: to the manager] and the discussion. Daniel
Barnes gets no email. Nobody gets an acknowledgement, which is normal: it
goes to the submission's authors, and this draft has none as a participant.

**Observed**: in steps 6 and 9 the window closes and "Review" stays, with
"There are one or more problems that need to be fixed before you can submit.
Please review the information below and make the requested changes." No panel
is marked and "Submit" is disabled. "Back" and "Continue" bring the same
message.

```
POST /index.php/publicknowledge/api/v1/submissions/21/submit
500
{"error":"An email must have a \"To\", \"Cc\", or \"Bcc\" header."}
```

The submission's address (`/index.php/publicknowledge/en/submission?id=21`),
opened again, shows "Submission complete" and tells the author "you've been
emailed a confirmation", though no email was sent. In step 7 the submission
is in the Submission stage, with no discussion and no "Article submitted" entry,
and nobody has received an email. On OJS the section's three editors are
listed under "Participants" all the same. On OMP the panel lists the author
alone, yet "Needs editor" leaves the submission out.

[OPS 3.5: the page shows the same message, and the answer is
`{"error":"Call to a member function getEmail() on null"}`. The author's
acknowledgement and the discussion are there. What is missing is the
comments' email to the moderators, and their task.]

With David Buskins assigned in step 3 and the account left enabled,
"Submission complete" shows and every email, the discussion and the log
entry are there.

## Cause

`PKP\submission\Repository::submit()` (lib/pkp
`classes/submission/Repository.php`, line 697) first stores the submission
as submitted and then fires `SubmissionSubmitted`. An exception while that
event is handled therefore leaves the submission submitted, and stops
whatever comes after it.

The `AssignEditors` listener calls `SubEditorsDAO::assignEditors()` (lib/pkp
`classes/context/SubEditorsDAO.php`), which emails "Editor Assigned" to
every manager or sub-editor assignment on the submission, including those
made before the submit (lines 286 to 289):

```php
$recipient = Repo::user()->get($editorAssignment->userId);
$mailable->recipients([$recipient]);

Mail::send($mailable);
```

`Repo::user()->get()` returns null for a disabled account unless its second
argument is true (`PKP\user\DAO::get()`, line 106). `recipients()` drops the
null, so the message has no recipient and `Mail::send()` throws.

An assignment outlives the account: disabling a user keeps their
assignments. The team confirmed that on `pkp/pkp-lib#11677`, with the rule
that "Disabled users should not receive emails, but we can expect that
they'll be assigned to submissions." This code does not allow for it.

The emails to the editors after the disabled one, the managers' "needs an
editor" alert, the acknowledgement and the comments' discussion all come
later than the exception. The log entry is missing on our installs too, but
that rests on the order in which the event's listeners run, which the code
does not fix.

The wizard takes any JSON error answer for a list of field errors
(ui-library `SubmissionWizardPage.vue`, line 699). It finds no field called
"error", so it shows the banner and marks nothing.

The fix for `pkp/pkp-lib#11677`
([f5c52c1670](https://github.com/pkp/pkp-lib/commit/f5c52c167036d3a66bd7b2a8cf0a9462f7dcf833)
on 3.5, released in 3.5.0-2, and
[0b28d1c9c2](https://github.com/pkp/pkp-lib/commit/0b28d1c9c260a36bd2b64bd9e2063c73f503d24c)
on `main`) made `getBySubmissionGroupIds()` leave out disabled accounts, so
a section or category no longer assigns them. The email loop was not
changed.

The comments' email has the opposite fault on `main`.
`PKP\editorialTask\Repository::addQuery()` (lib/pkp
`classes/editorialTask/Repository.php`, line 147) takes its recipient from
`Participant::user()`, which loads disabled accounts too, and does not check
for them:

```php
$recipient = $participant->user;
```

It runs after the event, so on a journal or press the failure above hides
it when the disabled account is an editor's.

Reach:

- An editor assigned to the draft by a manager, and an editor's own draft
  finished by a manager: on screen.
- A disabled editor ticked under a section's or category's "Editorial
  Assignments": not affected on `main` and since 3.5.0-2. 3.4 lacks that
  fix, so there every submission to such a section fails (code).
- "Submit" on a preprint server on `main`: works, on screen. Its roles have
  no access to the Submission stage, so the loop finds no assignment. On 3.4
  they have it, and it fails as on OJS (code).
- The comments' email on `main` reaches a disabled Moderator on a preprint
  server, and a disabled Funding Coordinator on a journal or press: on
  screen.
- On 3.5 the comments' email uses the unchecked `Repo::user()->get()`
  instead (`PKP\query\Repository::addQuery()`, lines 144 to 146), so it
  fails rather than being sent. That is the failure on OPS, on screen. A
  disabled Funding Coordinator would cause it on a journal or press (code).
  3.4 has the same in `QueryDAO::addQuery()` (code).
- Two other emails to a submission's editors do not allow for a disabled
  account either. They are separate faults, tracked on their own. A
  reviewer's "Submit Review" fails with the same error
  (`PKPReviewerReviewStep3Form::execute()`, line 234): on screen, OJS
  `main`. The notice of an author's uploaded revision
  (`PKP\submissionFile\Repository::notifyEditorsRevisionsUploaded()`, line
  894) fails on `getDateLastLogin()` when an earlier notice is on record,
  and otherwise only when no assigned editor has an enabled account (code).

## Proposed fix

Send neither email to a disabled account
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/fix.diff)).

In `SubEditorsDAO::assignEditors()`:

```diff
+                // A disabled account keeps its assignments but gets no email
                 $recipient = Repo::user()->get($editorAssignment->userId);
+                if (!$recipient) {
+                    continue;
+                }
                 $mailable->recipients([$recipient]);
```

In `PKP\editorialTask\Repository::addQuery()`, where the account is loaded
even when disabled, so a null check would not catch it:

```diff
+            // A disabled account stays a participant but gets no email
             $recipient = $participant->user;
+            if ($recipient->getDisabled()) {
+                continue;
+            }
             $mailable = new Mailable();
```

They belong together: with the first check alone, "Submit" works again on a
journal or press and the disabled editor starts to get the author's
comments. The person stays a participant of the discussion and finds it if
the account is enabled again.

The first check is the one `NotifyAuthorOnPublication` makes when it tells a
submission's authors of its publication ("Skip disabled users").
`pkp/pkp-lib#12217` added it to the decision emails (`Steps.php`).

Tried on `main`, on OJS, OMP and OPS: steps 1 to 9 end as Expected, and the
disabled editor gets no email. With an enabled editor on the draft, the same
emails go out with the fix as without it.

**Alternatives**

- Load the user with `allowDisabled`: the submit works, but the disabled
  account is emailed, against the rule on `pkp/pkp-lib#11677`.
- Remove a user's assignments when the account is disabled: the same issue
  asks that they be there again when the account is enabled.
- Let the mailer ignore a message without recipients: it would cover every
  caller, but the callers go on to log the email as sent, and a message
  that lost its recipient by mistake would go unnoticed.
- Catch an exception in one of the event's listeners, or undo the submit
  when one fails: worth a change of its own, since any other failure there
  leaves the same half-finished submit. It is wider than this fault, and
  neither gets the emails to the enabled editors sent.

**What goes with it**

- "Needs editor" still leaves out a submission whose only editor is
  disabled, because it counts assignments. On a press the managers now get
  the "needs an editor" email and task for it.
- Backport to 3.5: the first check as it is, and in
  `PKP\query\Repository::addQuery()` the same null check instead of
  `getDisabled()`
  ([fix-stable-3_5_0.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/fix-stable-3_5_0.diff)).
  Tried on OJS and OPS 3.5: steps 1 to 9 pass and the disabled editor gets
  no email. Not tried on OMP 3.5. 3.4 needs both checks too, the second in
  `QueryDAO::addQuery()`, and the fix of `pkp/pkp-lib#11677`.
- Submissions already hit: sending the missed emails late is not proposed.
- A test: an e2e scenario in which the author submits a draft whose
  assigned editor has a disabled account, and gets "Submission complete" and
  the acknowledgement, while the disabled account gets no email.

Small: one check in each of two methods, on `main` and on 3.5, and a test.

## Evidence

- Kept scripts, run on installs freshly loaded from the default dataset:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/walk.js)
  takes steps 1 to 7
  (`MODE=steps PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/walk.js`),
  and with `MODE=nb` the control, David Buskins with the account enabled.
  [own.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/own.js)
  takes steps 8 and 9, and
  [review-submit.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/review-submit.js)
  the reviewer's "Submit Review" (OJS).
  [wayround.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/wayround.js)
  takes the ways round (OJS, OMP). `PKP_E2E_LINE=stable-3_5_0` in front
  runs them on 3.5. Helpers in `lib.js`.
- Walked: steps 1 to 9 on OJS, OMP and OPS, `main` and 3.5. On OPS `main`
  the one departure from Expected was the comments' email, "Comments for the
  Moderator", in the mailboxes of Minoti Inoue (step 6) and Daniel Barnes
  (step 9).
- A disabled Funding Coordinator on the draft, `main`, OJS and OMP: driven
  with [i1.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/U21/I1-1223/i1.js)
  (`PART=draft`).
- Ways round, OJS and OMP `main`: with Minoti Inoue disabled, "Participants"
  no longer listed the account; enabled again before "Submit", it was listed
  and the submit answered 200 with its emails and discussion. After a failed
  submit the typed comment was on none of the workflow pages opened
  ("Workflow", "Publication" and, on OMP, "Marketing"), nor at the
  submission's address. The manager's `GET …/api/v1/submissions/<number>`
  returned it as `commentsForTheEditors`. By the code only the wizard shows
  that property, and only before the submit.
- "Submit Review": submission 12 of the OJS dataset, Stephanie Berardo's
  account disabled, reviewer `jjanssen`. `POST …/reviewer/saveStep/12?step=3`
  answered 500 with the same exception. The review was stored as completed
  and the reviewer stayed on step 3 without a message.
- Fix trial: `node bin/try-fix.js apply shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/fix.diff <app>`,
  a freshly loaded dataset, then `walk.js` with `MODE=steps`, `walk.js`
  with `MODE=nb` and `own.js`; then `revert`, a freshly loaded dataset and
  the three again, on OJS, OMP and OPS `main`. With the fix every submit
  answered 200; without it OJS and OMP failed again, and on OPS the disabled
  account got the comments. On 3.5, OJS and OPS, the same with
  `PKP_E2E_LINE=stable-3_5_0` and `fix-stable-3_5_0.diff`, the runs without
  it made beforehand.
- Tips: `main` OJS feb8569a37, OMP c217900959, OPS 4fca3df436 (`lib/pkp`
  9329705245; ui-library 2d8999b9 on OJS, f8f56a67 on OMP and OPS).
  `stable-3_5_0` OJS b1c1313f99, OMP b75351846, OPS 16a531add7 (`lib/pkp`
  eb51e78f65). `stable-3_4_0` `lib/pkp` 9730295753, OPS b6f25f6517.
  `stable-3_3_0` `lib/pkp` d37257454f, OJS 57a4f64f2a, OMP 09af213a7, OPS
  85536745d3. pkp/datasets afb4690 (2026-12-22). PostgreSQL, PHP 8.3.38;
  MySQL not checked, and nothing here depends on the database.
- 3.4 (code): `SubEditorsDAO::assignEditors()` has the same lookup (lines 284
  and 285), `PKP\user\DAO::get()` returns null for a disabled account,
  `getBySubmissionGroupIds()` does not look at the account, and
  `QueryDAO::addQuery()` reads the recipient at lines 439 to 441. OPS's
  `registry/userGroups.xml` gives managers and moderators stages 1 and 5.
- 3.3 (code): `PKPSubmissionSubmitStep4Form::execute()` tells the editors
  through `createNotification()`, whose email skips a disabled account
  (`PKPNotificationOperationManager::sendNotificationEmail()`), and
  `UserDAO::getById()` returns disabled accounts by default. The apps' own
  step 4 forms email the submitter and the other authors.
- Introduced: `git blame` puts the lookup on e5a7262830 (2024-04-22,
  `pkp/pkp-lib#9674`), which only changed how the assignment's user ID is
  read; e79fc21e20 wrote the loop, and `get()` already left out disabled
  accounts then. In the comments' email, e0839a4088 replaced
  `Repo::user()->get()` with `$participant->user`; until then `main` failed
  there as 3.5 does.
- The exception changed with `pkp/pkp-lib#12217` (June 2026): before it,
  `recipients()` itself refused the null with the
  `InvalidArgumentException` quoted in `pkp/pkp-lib#11677`.
- Upstream search: pkp/pkp-lib, pkp/ojs, pkp/omp and pkp/ui-library, by the
  symptom, the error's text and the class names.
- Not driven: a disabled Funding Coordinator on 3.5; the notice of an
  uploaded revision; the tasks made from the Submission stage's templates,
  which by the code are missing too, since they are made after the event.
