# "Submit" fails, though the submission goes in, when an editor or the author of the draft has a disabled account

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS (on OPS only when the author's account is disabled)
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; a disabled account is still loaded)
- **Introduced** `pkp/pkp-lib#8495` for `pkp/pkp-lib#7191` · [e79fc21e20](https://github.com/pkp/pkp-lib/commit/e79fc21e20f7c47c194d87e25b23897bbc036e77) · 2022-10-18 · Nate Wright (NateWr), in a PR opened by Alec Smecher (asmecher); the comments' email: `pkp/pkp-lib#11587` for `pkp/pkp-lib#10406` · [e0839a4088](https://github.com/pkp/pkp-lib/commit/e0839a4088d96a886c075a5c2696f1c0962f3fa8) · 2025-08-04 · Vitalii Bezsheiko (Vitaliy-1)
- **Upstream** pkp/pkp-lib#11677 (closed), the same failure, fixed only for editors assigned through a section's "Editorial Assignments"; none found for an editor already on the draft or for its author (2026-12-25)
- **Tracked in** spec U21 [A34](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a34), [A35](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a35)
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

Update 2026-12-25: "Submit" also fails when the draft's own author has the
disabled account, and the fix has a third check for it.

## Summary

The server fails when an author, or a manager finishing someone's draft,
presses "Submit" on a journal's or press's submission that has an editor
whose account is disabled. It also fails, on a preprint server too, when a
manager finishes the draft of an author whose account is disabled, if the
draft has comments for the editors. They expect "Submission complete" but
stay on "Review", under "There are one or more problems that need to be fixed
before you can submit", with nothing marked and "Submit" disabled. The
submission has gone in all the same.

In both cases the comments open no discussion, and a ticked agreement to the
copyright notice is not recorded. With a disabled editor, the author also
gets no acknowledgement, and the managers and most or all of the editors get
no email; with a disabled author, the submission's usual emails still go out.
A manager can prevent the failure by enabling the account before "Submit".

A draft has an editor when a Journal Manager assigned one or when an editor
started it. On `main` the comments are also emailed to other disabled
accounts on the draft, which should get no email: a second author's, or an
editor's on a preprint server. On 3.5 that email fails instead, so there
these accounts stop "Submit" too when the draft has comments.

## Impact

- **Lost**: the missed messages are not sent later. The typed comments are
  still stored, but no page shows them to a manager (only the REST API
  returns them), so they have to be written again.
- **Who**: the author, or the manager who finishes a draft that an editor or
  an author started before leaving. It happens on nearly every submission
  with a disabled editor on a journal's or press's draft (one who had turned
  off the "submission submitted" email does not trigger it), but few drafts
  have an editor before they are submitted, and few are finished by a
  manager. A disabled editor whom a section or category would bring in
  through its "Editorial Assignments" does not trigger it on `main` or since
  3.5.0-2; on 3.4 it fails every submission to such a section (code).
- **Way round**: only a manager has one, and nothing tells them it is
  needed: "Participants" leaves a disabled account out, so the draft does not
  show that it has one, and the editor cannot be taken off there. The author
  alone can do nothing. For a disabled author, leaving the comments box empty
  also works. After "Submit" there is nothing to repeat: the submission is
  under the author's My Submissions and the managers' "Active submissions".

Medium: a core task fails with a misleading message and silently drops
its emails, but only in a rarely met state, and the submission is not
lost. It would be high if editors were often on drafts before the author
submits.

## Steps to reproduce

Preconditions:

- OJS `main` with PKP's default test dataset. Each user's password is the
  username twice.
- A mail catcher such as Mailpit on `localhost:1025`, where the dataset's
  config sends its mail. A user's address is `<username>@mailinator.com`.
- The brackets give the words for OMP and OPS, and what differs on them and
  on `stable-3_5_0` with that branch's dataset.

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
   "Activity Log". Read the emails in the mail catcher. Do the same after
   steps 9, 12 and 14.

An editor's own draft:

8. Sign in as `dbarnes`, start a second submission as in step 1 and press
   "Save for Later".
9. As `rvaca`, disable Daniel Barnes's account as in step 4. In "Active
   submissions" press "Complete submission" in the draft's row, then
   finish and submit it as in steps 5 and 6.

A second author's account:

10. As `ccorino` [`aclark`], start a third submission as in step 1 and
    press "Save for Later".
11. As `rvaca`, open its workflow as in step 2. Assign "Author", "Craig
    Montgomerie" [OMP: "Alvin Finkel"], then disable that account.
12. As `ccorino` [`aclark`], finish and submit it as in steps 5 and 6.

The draft's own author:

13. As `ccorino` [`aclark`], start a fourth submission as in step 1 and
    press "Save for Later".
14. As `rvaca`, disable Carlo Corino's [Arthur Clark's] account, then finish
    and submit the draft as in step 9.

**Expected**, every submit: "Submission complete". The comments open a
discussion and are emailed to its enabled participants, and the "Activity
Log" has "Article submitted" [OMP: "Initial submission completed."; OPS:
"Preprint submitted"]. The disabled account gets no email about the
discussion or an assignment.

The section's editors `dbarnes`, `dbuskins` and `sberardo`, those whose
account is enabled, get "You have been assigned as an editor on a submission
to Journal of Public Knowledge" [OMP: the managers get "A new submission
needs an editor to be assigned: …" and a task; OPS: no such email].

In steps 6 and 12 the author gets "Thank you for your submission to Journal
of Public Knowledge". Nobody does in steps 9 and 14, which is normal: it goes
to the submission's authors with an enabled account.

**Observed**, steps 6 and 9: the window closes and "Review" stays, with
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

[OPS `main`: "Submission complete", and everything Expected is there, but the
comments' email also reaches Minoti Inoue in step 6 and Daniel Barnes in
step 9.]

[OPS 3.5: "Review" stays as on OJS, and the answer is
`{"error":"Call to a member function getEmail() on null"}`. The author's
acknowledgement and the discussion are there. What is missing is the
comments' email to the moderators, and their task.]

**Observed**, step 12: "Submission complete", and everything Expected is
there, but the comments' email also reaches Craig Montgomerie, at
`cmontgomerie@mailinator.com` [Alvin Finkel, at `afinkel@mailinator.com`].

[3.5: "Review" stays as in step 6. When the database returns the submitting
author first, as on OMP and OPS, the answer is
`{"error":"Call to a member function getEmail() on null"}`.
When it returns the disabled account first, as on OJS, it is the answer of
step 14.]

**Observed**, step 14: "Submit" fails as in step 6, on OPS too. The emails
to the editors or managers and the log entry are there; the discussion and
its email are not. [3.5: the class in the answer is `PKP\query\Repository`.]

```
500
{"error":"PKP\\editorialTask\\Repository::addQuery(): Argument #5 ($fromUser) must be of type PKP\\user\\User, null given, called in …"}
```

Two variations of steps 1 to 6 show more of what is lost:

- With David Buskins, Minoti Inoue and Stephanie Berardo assigned in that
  order, and only Minoti Inoue disabled, David Buskins alone gets the
  assignment email.
- With a "Copyright Notice" set under Settings › Workflow › "Submission" ›
  "Author Guidance", the author ticks "Yes, I agree to the copyright
  statement." on "Review". The log then has no "Carlo Corino (ccorino) agreed
  to the copyright terms for submission."

With every account enabled, "Submission complete" shows and every email, the
discussion and both log entries are there.

## Cause

`PKP\submission\Repository::submit()` (lib/pkp
`classes/submission/Repository.php`, line 697) first stores the submission
as submitted. It then fires `SubmissionSubmitted`, opens the comments'
discussion, and on `main` ends by creating the Submission stage's tasks from
their templates (`autoCreateFromTemplates()`). An exception in the event or
the discussion therefore leaves the submission submitted, and stops whatever
comes after it, the template tasks included.

Both the event and the discussion look up accounts with
`Repo::user()->get()`, which returns null for a disabled account unless its
second argument is true (`PKP\user\DAO::get()`, line 106), and neither
allows for the null.

**A disabled editor.** The `AssignEditors` listener calls
`SubEditorsDAO::assignEditors()` (lib/pkp
`classes/context/SubEditorsDAO.php`), which emails "Editor Assigned" to
every manager or sub-editor assignment on the submission, including those
made before the submit (lines 286 to 289):

```php
$recipient = Repo::user()->get($editorAssignment->userId);
$mailable->recipients([$recipient]);

Mail::send($mailable);
```

`recipients()` drops the null, so the message has no recipient and
`Mail::send()` throws.

**A disabled author.** `addCommentsForEditorsQuery()` (lib/pkp
`classes/editorialTask/Repository.php`, lines 188 to 190) sends the comments
in the name of the draft's first author, and `addQuery()` accepts only a
`User`:

```php
$fromUser = $authorAssignments->isEmpty()
    ? Application::get()->getRequest()->getUser()
    : Repo::user()->get($authorAssignments->first()->userId);
```

With an empty comments box `submit()` skips this.

Disabling a user keeps their assignments. The team confirmed that on
`pkp/pkp-lib#11677`: "Disabled users should not receive emails, but we can
expect that they'll be assigned to submissions."

After a disabled editor's exception come the emails to the editors later in
the loop, the managers' "needs an editor" alert, the acknowledgement and the
comments' discussion. Two more depend on the order in which the event's
listeners run, which the code does not guarantee: the "submitted" log entry,
missing on our installs, and on `main` the DOIs of a context that assigns
them at submission (`AssignDOIs::handleSubmitted()`).

The copyright agreement is logged after `submit()` returns
(`PKPSubmissionController::submit()`, line 931), so either exception loses
it.

The wizard takes any JSON error answer for a list of field errors
(ui-library `SubmissionWizardPage.vue`, line 699). It finds no field called
"error", so it shows the banner and marks nothing.

The fix for `pkp/pkp-lib#11677`
([f5c52c1670](https://github.com/pkp/pkp-lib/commit/f5c52c167036d3a66bd7b2a8cf0a9462f7dcf833)
on 3.5, released in 3.5.0-2, and
[0b28d1c9c2](https://github.com/pkp/pkp-lib/commit/0b28d1c9c260a36bd2b64bd9e2063c73f503d24c)
on `main`) made `getBySubmissionGroupIds()` leave out disabled accounts, so
a section or category no longer assigns them.

**The comments' email** has the opposite fault on `main`. `addQuery()`
(line 147) takes its recipient from `Participant::user()`, which loads
disabled accounts too, and does not check for them:

```php
$recipient = $participant->user;
```

A disabled editor on a journal or press never gets that far: "Submit" fails
before `addQuery()` runs.

Reach:

- A disabled Section, Series or Guest Editor, or Journal or Press Editor, on
  a journal's or press's draft: "Submit" fails, on screen.
- A disabled editor ticked under a section's or category's "Editorial
  Assignments": not affected on `main` and since 3.5.0-2. 3.4 lacks that
  fix, so there every submission to such a section fails (code).
- A disabled editor on a preprint server's draft, `main`: "Submit" works, on
  screen. A preprint server's manager and moderator roles have no access to
  the Submission stage, so the loop finds no assignment. On 3.4 they have it,
  and "Submit" fails as on OJS (code).
- The comments' email on `main` reaches a disabled second author on the
  three apps, a disabled Funding Coordinator on a journal or press, and a
  disabled Moderator or Preprint Server Manager on a preprint server: on
  screen.
- On 3.5 the comments' email uses the unchecked `Repo::user()->get()`
  instead (`PKP\query\Repository::addQuery()`, lines 144 to 146), so it
  fails rather than being sent: on screen with a disabled Moderator or
  Preprint Server Manager on OPS and with a second author. A disabled
  Funding Coordinator would cause it on a journal or press (code). 3.4 has
  the same in `QueryDAO::addQuery()` (code).
- The query for the draft's authors sets no order, so a disabled second
  author can come first and fail "Submit" as the draft's own author does. It
  happened on OJS 3.5 and not on `main`, where the code allows it too.
- `addQuery()` has one other caller, `IsRecommendation::addRecommendationQuery()`.
  It passes `$sendEmail = false`, so neither the fault nor the fix reaches it.
- Two other emails to a submission's editors do not allow for a disabled
  account either. They are separate faults, which this fix does not cover:
  a reviewer's "Submit Review"
  ([U28 A25](https://github.com/pkp/e2e/blob/main/docs/specs/U28-reviewers-review.md#a25),
  `PKPReviewerReviewStep3Form::execute()`, line 234) and the notice of an
  author's uploaded revision
  ([U26 A16](https://github.com/pkp/e2e/blob/main/docs/specs/U26-review-stage-and-rounds.md#a16),
  `PKP\submissionFile\Repository::notifyEditorsRevisionsUploaded()`, line
  894).

## Proposed fix

Send neither email to a disabled account, and do not send the comments in the
name of one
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

In `addCommentsForEditorsQuery()`, the first author with an enabled account
is the sender. Without one it is the person who submits, as it already is on
a draft without an author:

```diff
-        $fromUser = $authorAssignments->isEmpty()
-            ? Application::get()->getRequest()->getUser()
-            : Repo::user()->get($authorAssignments->first()->userId);
+        // The first author whose account is enabled, else the person who submits
+        $fromUser = $authorAssignments
+            ->map(fn (StageAssignment $assignment) => Repo::user()->get($assignment->userId))
+            ->filter()
+            ->first()
+            ?? Application::get()->getRequest()->getUser();
```

They belong together: with the first check alone, "Submit" works again on a
journal or press and the disabled editor starts to get the author's
comments. The person stays a participant of the discussion, and finds it and
its task if the account is enabled again.

The first check is the one `NotifyAuthorOnPublication` makes when it tells a
submission's authors of its publication ("Skip disabled users").
`pkp/pkp-lib#12217` added it to the decision emails (`Steps.php`), and
`pkp/pkp-lib#14115` to the request for an author's response.

Tried on `main`: steps 1 to 14 end as Expected on OJS, OMP and OPS. With an
enabled editor on the draft, the same emails go out with the fix as without
it, the comments in the author's name. With the draft's own author disabled
and an enabled second author, the comments come from the second author. The
third check as shown was tried on OMP and OPS; OJS shares the code, and was
tried with an earlier form of it.

**Alternatives**

- Load the user with `allowDisabled`: the submit works, but the disabled
  account is emailed, against the rule on `pkp/pkp-lib#11677`. For the
  comments' sender it would keep the author's name, but replies would go to
  an account that is out of use.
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
- Backport to 3.5: the first and third checks as they are, and in
  `PKP\query\Repository::addQuery()` the same null check instead of
  `getDisabled()`
  ([fix-stable-3_5_0.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/fix-stable-3_5_0.diff)).
  Tried on OJS, OMP and OPS 3.5: steps 1 to 14 end as Expected, the third
  check as shown on OJS and in its earlier form on OMP and OPS. 3.4 needs
  the three checks too, the last two in `QueryDAO`, and the fix of
  `pkp/pkp-lib#11677`.
- Submissions already hit: no repair is proposed.
- A test: two e2e scenarios. In one the author submits a draft whose
  assigned editor has a disabled account, and gets "Submission complete" and
  the acknowledgement, while the disabled account gets no email. In the
  other a manager submits the draft of a disabled author, and the comments
  open a discussion.

Small: a few lines in each of three methods, and the tests.

## Evidence

- Kept scripts, each run on an install freshly loaded from the default
  dataset, so the four groups of steps were walked apart:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/walk.js)
  takes steps 1 to 7
  (`MODE=steps PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/walk.js`),
  and with `MODE=nb` the control, David Buskins with the account enabled.
  [own.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/own.js)
  takes steps 8 and 9.
  [others.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/others.js)
  takes steps 10 to 12 (`MODE=second`), 13 and 14 (`MODE=first`), the same
  with the comments box left empty (`MODE=first-quiet`), the same
  with an enabled second author on the draft (`MODE=first-second`), and three
  editors with a copyright notice (`MODE=several`, and `MODE=several-on` with nobody
  disabled).
  [review-submit.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/review-submit.js)
  takes the reviewer's "Submit Review" (OJS), and
  [wayround.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/wayround.js)
  the ways round (OJS, OMP). `PKP_E2E_LINE=stable-3_5_0` in front runs them
  on 3.5. Helpers in `lib.js`.
- Walked 2026-12-25: steps 1 to 14 and `MODE=several` on OJS, OMP and OPS,
  `main` and 3.5; `MODE=several-on` and `MODE=first-quiet` on `main`. On OPS
  `main` "Submit" worked with three moderators, one disabled, and the
  copyright entry was logged. `review-submit.js` and `wayround.js` were run on
  2026-12-23 only.
- Step 14: Carlo Corino's address still got `SubmissionAcknowledgementOtherAuthors`
  ("Submission confirmation"; OPS: "Submission Acknowledgement"), which goes
  to the addresses listed under "Contributors", not to accounts. The fix does
  not change that.
- Step 12 on 3.5: OMP and OPS answered `getEmail() on null`, OJS the
  `$fromUser` error of step 14.
- Other roles, on `main`, driven with
  [i1224a.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/U21/I1224a/i1224a.js)
  (`PART=disabled`, twice per app): a disabled Guest Editor (OJS), Journal or
  Press Editor and Section or Series Editor fail "Submit", with and without a
  comment. The comments' email reached a disabled Funding Coordinator (OJS,
  OMP), second author (OJS, OMP, OPS), Moderator and Preprint Server Manager
  (OPS), and nobody when no comment was typed.
- After step 12 on `main`, the second author's account enabled again: its
  "Tasks" held "Carlo Corino started a discussion: Comments for the Editor:
  …".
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
  then, each on a freshly loaded dataset, `walk.js` with `MODE=steps`,
  `own.js`, `others.js` with `MODE=second`, `first` and `several`, and
  `walk.js` with `MODE=nb`; then `revert` and `MODE=nb` again. Every submit
  answered 200 with the fix, and `MODE=nb` left the same emails, discussion
  and log with it and without it. On 3.5 the same with
  `PKP_E2E_LINE=stable-3_5_0` and `fix-stable-3_5_0.diff`. OJS, OMP and OPS
  on both.
- In that trial the third check looked at the first author only and fell back to
  the person who submits. As it now stands it was tried with `others.js`,
  `MODE=first-second` and `first`, and `walk.js` with `MODE=nb`, on OMP and
  OPS `main` and OJS 3.5. On OJS `main` that form is read in the code.
- Tips: `main` OJS 72ce089930, OMP fdaa061ad, OPS 02762db6f4 (`lib/pkp`
  63c92db834 on OJS, d08e06d6ca on OMP and OPS; ui-library 2d8999b9 on OJS,
  f8f56a67 on OMP and OPS). `stable-3_5_0` OJS f773b2bdae, OMP 2b54ca034, OPS
  a01504111a (`lib/pkp` f8d3de8bd3). `stable-3_4_0` `lib/pkp` 02ad930c96, OPS
  7fd94024c1. `stable-3_3_0` `lib/pkp` d37257454f, OJS 57a4f64f2a, OMP
  09af213a7, OPS 85536745d3. pkp/datasets 001353c (2026-12-24). PostgreSQL,
  PHP 8.3.38; MySQL not checked. Only which of two authors comes first (the
  Reach's second author) could depend on the database.
- 3.4 (code): `SubEditorsDAO::assignEditors()` has the same lookup (lines 284
  and 285), `PKP\user\DAO::get()` returns null for a disabled account,
  `getBySubmissionGroupIds()` does not look at the account, and in `QueryDAO`
  `addQuery()` reads the recipient at lines 439 to 441 and
  `addCommentsForEditorsQuery()` the sender at line 484. OPS's
  `registry/userGroups.xml` gives managers and moderators stages 1 and 5.
- 3.3 (code): `PKPSubmissionSubmitStep4Form::execute()` tells the editors
  through `createNotification()`, whose email skips a disabled account
  (`PKPNotificationOperationManager::sendNotificationEmail()`), and
  `UserDAO::getById()` returns disabled accounts by default. The apps' own
  step 4 forms email the submitter and the other authors.
- Introduced: `git blame` puts the lookup on e5a7262830 (2024-04-22,
  `pkp/pkp-lib#9674`), which only changed how the assignment's user ID is
  read; e79fc21e20 wrote the loop, and `get()` already left out disabled
  accounts then. e79fc21e20 also wrote the lookup of the comments' sender
  (`git log -S`, then in `QueryDAO`). In the comments' email, e0839a4088
  replaced `Repo::user()->get()` with `$participant->user`; until then `main`
  failed there as 3.5 does.
- The exception changed with `pkp/pkp-lib#12217` (June 2026): before it,
  `recipients()` itself refused the null with the
  `InvalidArgumentException` quoted in `pkp/pkp-lib#11677`.
- Upstream search: pkp/pkp-lib, pkp/ojs, pkp/omp and pkp/ui-library, by the
  symptom, the errors' texts and the class names; repeated for the author's
  account on 2026-12-25 in pkp/pkp-lib and pkp/ojs.
- Not driven: a disabled Funding Coordinator and a disabled Guest Editor on
  3.5; the template tasks and the DOIs that a failed submit loses, which are
  read in the code.
