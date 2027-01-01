# "Record Decision" shows a mail error, yet records the decision, when a recipient's account was just disabled

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; the letter goes to the Contributors list, not to accounts)
- **Introduced** `pkp/pkp-lib#7631` for `pkp/pkp-lib#7265` · [f75706ba57](https://github.com/pkp/pkp-lib/commit/f75706ba57d498fe981584edb2f999a0ac4aaefa) · 2022-01-18 · Nate Wright (NateWr)
- **Upstream** none found (2027-01-01)
- **Tracked in** spec U34 [A16](https://github.com/pkp/e2e/blob/main/docs/specs/U34-editorial-decision-recording.md#a16)
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

The server fails when an editor presses "Record Decision" and the account of
someone the decision emails was disabled while the page stood open: the
submission's only assigned author, or any one of the reviewers on "To". An
"Error" window about email headers suggests that nothing was recorded, but
the decision is recorded, and some or all of its emails never go out.

Pressing again records a decline twice. A decision that moves the submission
is refused the second time, and the files chosen for the next stage are
missing until the editor adds them by hand. A cancelled review round stays
open, with its reviewers.

A page opened after the account was disabled leaves that person out and
works, except when a journal requests a publication fee on acceptance, which
is a separate fault (see Cause).

## Impact

- **Lost**: emails. When the author's account is the cause, nobody is
  emailed, co-authors included. When a reviewer's is, the author and the
  reviewers listed before that one get their letters, and the reviewers
  listed after get none. The error names neither the people left out nor the
  recorded decision, so an editor who tries a decline again sends the first
  letters twice.
- **Who**: editors on all three apps, on any decision that emails the authors
  or the reviewers. With two assigned authors and one of them disabled, the
  decision works, unless it requests a publication fee.
- **Way round**: open the submission again. Its stage and "Activity Log" show
  the decision and the emails that went out. Write to the people left out
  separately, and add missing files with "Upload/Select Files". A second
  decline stays in the history and does no other harm.

Medium: letters are lost and a cancelled round stays open without the editor
being told, but only in the rarely met case of an account disabled while the
page stands open, and the submission's own pages show what was recorded.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` (the OMP and OPS equivalents are in
  brackets).
- Two browsers: `dbarnes`, the editor, in the first; `rvaca`, a manager, in
  the second.

The only author disabled, "Decline Submission":

1. As `dbarnes`, open submission 4, "Computer Skill Requirements for New and
   Existing Teachers", and press "Decline Submission". "Notify Authors" opens
   with "To" Craig Montgomerie. Leave it open. [OMP: book 3, "The Political
   Economy of Workplace Injury in Canada", Bob Barnetson. OPS: preprint 1,
   "The influence of lactation on the quantity and quality of cashmere
   production", Carlo Corino.]
2. As `rvaca`, open Settings › Users & Roles › "Users", and on that author's
   row choose "Disable User", then "OK".
3. As `dbarnes`, press "Record Decision".
4. Press "OK", then "Record Decision" again.
5. Open the submission again and press "Activity Log".

The only author disabled, another decision (on OJS and OMP one that moves the
submission):

6. As `dbarnes`, open submission 8, "Traditions and Trends in the Study of the
   Commons", and press "Send for Review". "To" reads Elinor Ostrom. [OMP: book
   10, "Lost Tracks: Buffalo National Park, 1909-1939", "Send to External
   Review", Jennifer Brower. OPS: preprint 4, "Genetic transformation of
   forest trees", Workflow › "Production", "Revert Decline", Diaga Diouf; it
   has no "Select Files" page.]
7. As `rvaca`, disable that author as in step 2.
8. As `dbarnes`, press "Continue", leave the files on "Select Files" ticked,
   and press "Record Decision".
9. Press "OK", then "Record Decision" again.
10. Open the submission again.

A reviewer disabled (OJS and OMP):

11. As `dbarnes`, open submission 10, "Condensing Water Availability Models to
    Focus on Specific Water Management Systems", press "Decline Submission",
    then "Continue". "Notify Reviewers" opens with Adela Gallego on "To".
    [OMP: book 16, "A Designer's Log: Case Studies in Instructional Design".]
12. As `rvaca`, disable Adela Gallego as in step 2.
13. As `dbarnes`, press "Record Decision", "OK", and "Record Decision" again.
14. Open the submission again and press "Activity Log".

A review round cancelled (OJS):

15. As `dbarnes`, open submission 12, "Sodium butyrate improves growth
    performance of weaned piglets during the first period after weaning",
    press "Cancel Review Round", then "Continue". "Notify Reviewers" opens
    with Julie Janssen and Paul Hudson on "To".
16. As `rvaca`, disable Paul Hudson as in step 2.
17. As `dbarnes`, press "Record Decision", then "OK".
18. Open the submission again and press Review › "Round 1".

**Expected**: "Record Decision" either records the decision once and shows its
closing window ("Submission Declined"), or is refused with the reason, with
nothing recorded and nobody emailed.

**Observed**: steps 3, 4, 8, 13 and 17 each open a window titled "Error":

```
An email must have a "To", "Cc", or "Bcc" header.
```

"OK" leaves the decision page as it was. Behind it:

```
POST /index.php/publicknowledge/api/v1/submissions/4/decisions
500 {"error":"An email must have a \"To\", \"Cc\", or \"Bcc\" header."}
production.ERROR: An email must have a "To", "Cc", or "Bcc" header. {"exception":"[object] (Symfony\\Component\\Mime\\Exception\\LogicException(code: 0): …
```

- Step 5: the submission reads "Declined", and the "Activity Log" lists
  "Daniel Barnes declined this submission." twice. Nobody was emailed, not
  even the co-author Mark Irvine, who is due a copy of the letter.
- Step 9: "The submission is not at the appropriate stage of the workflow to
  take this decision."
- Step 10: the submission is in "Review (Round 1)" and "Files for Review" has
  no items. [OPS: "Revert Decline" leaves the preprint in its stage, so step 9
  fails as step 8 did, and the "Activity Log" lists "Daniel Barnes reversed
  the decision to decline this submission." twice.]
- Step 14: declined twice. The author has two emails "Your submission has been
  declined", and so has any reviewer listed before Adela Gallego on "To" with
  "Thank you for your review". A reviewer listed after has none.
- Step 18: the submission is back in "Submission", and the author and Julie
  Janssen were emailed that the round, and the review, had been cancelled.
  "Round 1" still reads "Awaiting responses from reviewers." and both reviewers
  are still assigned. "Send for Review" brings this same round back.

With two assigned authors and one of them disabled at step 2, the decision is
recorded, its closing window opens, and the other author gets the letter.

## Cause

The decision is checked before it is recorded, but the check never asks
whether the people it emails can still receive email.
`NotifyAuthors::validateNotifyAuthorsAction()`
(`lib/pkp/classes/decision/types/traits/NotifyAuthors.php`) checks the letter's
subject, message, Cc, Bcc and attachments, and not its recipients.
`NotifyReviewers::validateNotifyReviewersAction()` checks that each recipient
reviewed in the round, and not that the account is enabled.

`Decision\Repository::add()` then stores the decision and its log entry, and
calls `runAdditionalActions()`, which changes the status or stage first and
sends the emails after.

`sendAuthorEmail()` looks the assigned authors up again with
`Repo::user()->get()`, which returns `null` for a disabled account, and drops
the nulls. With nobody left it still calls `Mail::send()`, and Symfony throws.
`sendReviewersEmail()` sends one email per reviewer. It keeps the `null` of a
disabled one, `Recipient::recipients()` drops it, and the send throws, so one
disabled reviewer is enough. If the letter has a Cc or Bcc, that send succeeds
and the next line, `$recipient->getId()`, fails on `null` with another error
text (code).

The exception also ends everything that should follow:

- the remaining emails;
- on "Cancel Review Round", the deletion of the review assignments and the
  round, which `CancelReviewRound::runAdditionalActions()` does last;
- on a decline from review, `shareReviewAttachmentFiles()`, which opens the
  attached review files to the author (code);
- the `DecisionAdded` event. Where DOIs are assigned at submission, a decline
  then keeps its unregistered DOIs and "Revert Decline" creates none; where
  they are assigned at copyediting, an acceptance creates none. An acceptance
  also sends no ORCID request (code);
- `updateNotifications()`;
- the files ticked on "Select Files", which the browser copies only after a
  successful answer.

`pkp/pkp-lib#12217` (`84fc784da3`, June 2026) made the page leave disabled
people out when it opens, and made the send drop them. It did not cover an
account disabled in between.

Reach:

- Every decision with "Notify Authors" or "Notify Reviewers": they share these
  two traits (code). "Decline Submission", "Send for Review", "Send to External
  Review", "Revert Decline" and "Cancel Review Round" were walked.
- The only author removed from "Participants" while the page is open: the same
  error and the same double decline (walked on OJS).
- A separate fault with the same error: on an OJS journal with a publication
  fee, `RequestPayment::requestPayment()` (`classes/decision/types/traits/`, in
  the app) emails each assigned author without checking for a disabled
  account. "Accept Submission" (code) and "Accept and Skip Review" (walked on
  `main` and 3.5) then fail for one disabled author among several, even one
  disabled before the page opened. This fix does not cover it.
- The author response request uses `sendAuthorEmail()` too, but
  `pkp/pkp-lib#14116` already refuses it when no author is left.
- A recommendation emails the deciding editors after it is recorded
  (`IsRecommendation::sendEditorsEmail()`), so it fails the same way when none
  of them has an enabled account (code).

## Proposed fix

Refuse the decision in the two checks that run before it is recorded
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/decision-error-though-recorded-disabled-author/fix.diff)).
This is a proposal; the team decides.

1. `validateNotifyAuthorsAction()` adds an error on "To" when no assigned
   author has an enabled account:

   ```php
   $activeAuthors = array_filter(
       $this->getAssignedAuthorIds($submission),
       fn (int $userId) => (bool) Repo::user()->get($userId)
   );
   if (!count($activeAuthors)) {
       $validator->errors()->add($actionErrorKey . '.to', __('editor.submission.workflowDecision.noActiveAuthors'));
   }
   ```

   The new message reads "None of the authors assigned to this submission can
   receive this email: their accounts are disabled, or no author is assigned.
   Skip this email to record the decision without it."
2. `validateNotifyReviewersAction()` leaves disabled accounts out of the
   reviewers it accepts. Its existing refusal then covers them: "You can not
   send an email to the following recipients: Adela Gallego."
3. `DecisionType::setRecipientError()` looks the name up with
   `$allowDisabled` set, so that message shows a name and not a user ID.

This follows what the decision page already does with a refused email: the
banner "There was a problem with the Notify Authors step.", its "View Error",
and the message under the field. It is also how `pkp/pkp-lib#14116` treats the
author response: refused before anything is sent.

Tried on OJS, OMP and OPS `main` with the steps above. Each "Record Decision"
was refused with the message under "To", nothing recorded and nobody emailed.
After "Skip this email", or with the disabled reviewer taken off "To", the
decision was recorded once, with its closing window, its files and the
remaining emails. Two ordinary cases work the same with and without the fix:
one of two authors disabled, and every account enabled. On OJS, "Cancel Review
Round" and the only author removed from "Participants" were refused in the same
way.

**Alternatives**:

- Return early in `sendAuthorEmail()` when nobody is left: the decision is
  recorded in one press, but the letter the editor wrote goes nowhere and no
  message says so.
- Send the emails before storing the decision, or wrap both in one
  transaction: it would cover every mail failure, but it reorders
  `Repository::add()` and its hooks for all decisions, and an email already
  sent cannot be taken back.

**What goes with it**:

- A program that records a decision through the REST API with such an email
  gets a 400 with the reason where it got a 500 and a recorded decision.
- A letter with a Cc and no enabled author, which today goes to the Cc alone,
  is refused too (code).
- The recommendation's email is left out. Its page has no "Skip this email", so
  a refusal there would stop the recommendation altogether.
- The refusal can show on the wrong page. `DecisionPage.vue::setStepErrors()`
  matches errors to pages by position, and skipped pages are not sent. With
  "Notify Authors" skipped, a refusal about "Notify Reviewers" is reported as a
  problem with "Notify Authors", and no message shows. An emptied "Subject:"
  does this today, so it is a fault of its own, but this fix makes it easier to
  meet. Matching against the submitted pages mends it
  ([fix-step-errors.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/decision-error-though-recorded-disabled-author/fix-step-errors.diff),
  tried on OJS `main`).
- On a journal with a publication fee, "Skip this email" leads to the payment
  request, which fails the same way after the decision is recorded. The null
  check in `requestPayment()` is needed beside this fix
  ([fix-fee.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/decision-error-though-recorded-disabled-author/fix-fee.diff),
  tried on OJS `main`: recorded once, and the enabled author got the request).
- When the disabled reviewer is the only one on "To", the editor has to use
  "Skip this email". Taking them off leaves "To" empty, which the page refuses
  with the banner and no message, as it does today.
- After the disabled reviewer is taken off "To", the message stays until
  "Record Decision" is pressed again: the error is keyed `to` and the field's
  data `recipients`, so the page does not clear it. It does no harm.
- The new string goes to translation. The existing double entries in a
  submission's history need no repair.
- The same lines apply to 3.5, and 3.4 has the same two methods.
- The guard is an e2e scenario: the only author disabled while "Decline
  Submission" stands open, then "Record Decision".

Small: a few lines in three pkp-lib classes, one new string, and the e2e
scenario.

## Evidence

- Kept walk:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/decision-error-though-recorded-disabled-author/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/decision-error-though-recorded-disabled-author/lib.js),
  on an install reset to PKP's default test dataset (pkp/datasets 36523b5,
  2026-12-31, PostgreSQL):
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/decision-error-though-recorded-disabled-author/walk.js`.
  `PART=decline`, `other` or `reviewer` runs one group of the steps;
  `MODE=removed` is the author removed from "Participants", `MODE=cancel` steps
  15 to 18, `MODE=skipped` the refusal on the wrong page and `MODE=fee` the
  publication fee (all OJS); `MODE=nb` the check that ordinary decisions still
  go through.
- Walked 2027-01-01 on OJS, OMP and OPS, `main` and 3.5, steps 1 to 14; on OJS
  `main` alone, steps 15 to 18, "Upload/Select Files" after step 10 (it offers
  the submission's file, and the file is then under "Files for Review") and
  the emptied "Subject:". The walk also read the stored decisions
  (`edit_decisions`), the round's file count and the mailboxes.
- Publication fee, OJS `main` and 3.5, fee of 50 USD, "Accept and Skip Review",
  error 500 and the decision recorded each time: the only author disabled with
  the page open (submission 8); one of two authors disabled before it opened
  (14), where the other got the letter and the payment request; the only
  author disabled before (16).
- The reviewers stand on "To" in no fixed order: on OJS `main` Aisla McCrae came
  before Adela Gallego and got two emails; on 3.5 she came after and got none.
- Fix trial, one app at a time:
  `node bin/try-fix.js apply <fix.diff> <app>`, the walk and `MODE=nb` with the
  fix in, `revert`, `MODE=nb` again; the dataset reloaded before each run. On
  OJS `main` also fix.diff with fix-fee.diff and fix-step-errors.diff
  (`npm run build` after the last): `MODE=cancel`, `skipped`, `fee` and the
  reviewer steps.
- 3.5 (code): `NotifyAuthors`, `NotifyReviewers` and `Repository::add()` do the
  same as on `main`; `pkp/pkp-lib#12776`, the 3.5 backport of
  `pkp/pkp-lib#12217`, is there. The three diffs apply (`patch --dry-run`);
  they were not tried there.
- 3.4 (code): `NotifyAuthors::validateNotifyAuthorsAction()` and
  `sendAuthorEmail()`, `NotifyReviewers`, `Recipient::recipients()` and
  `Decision\Repository::add()` in lib/pkp, with the same order and the same
  missing check; `pkp/pkp-lib#12777`, the 3.4 backport, is there.
  `RequestPayment::requestPayment()` has the same loop.
- 3.3 (code): `EditorDecisionWithEmailForm::_sendReviewMailToAuthor()` takes its
  recipients from `$submission->getAuthors()`, the contributors, and skips a
  disabled reviewer in the Bcc; f75706ba57 is not on the branch.
- Introduced: `git blame` of `sendAuthorEmail()` and
  `validateNotifyAuthorsAction()` leads to f75706ba57, which added both traits
  and `Repository::add()` in this order. `Repo::user()->get()` already returned
  `null` for a disabled account, and `recipients()` threw on it.
  `84fc784da3` (`pkp/pkp-lib#12773`) added the filter.
- Every `Mail::send()` in `classes/decision` of lib/pkp and of the three apps was
  read: the two above, the copies to the other contributors (one address each,
  from the Contributors list), the recommendation's email to editors, and OJS's
  payment request.
- A second decline and the statistics (code): the editorial statistics count
  each submission once (`COUNT(DISTINCT s.submission_id)`).
- Upstream search: pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and pkp/ui-library by
  the error's text, by "disabled author decision", "record decision error
  disabled user" and "decision recorded twice email error", and by
  `sendAuthorEmail` and `NotifyAuthors`. Read and set aside:
  `pkp/pkp-lib#12217` (closed; accounts disabled before the page opens) and
  `pkp/pkp-lib#14115` (closed; the author response request).
- Tips: `main` OJS 8de502dab7, OMP 767166696, OPS 824447c283, lib/pkp
  df3295ba5e, lib/ui-library 2d8999b9 (OJS) and f8f56a67 (OMP, OPS). 3.5: OJS
  1838d13871, OMP 079b6c4f8, OPS 807f78b9f5, lib/pkp 8b5600c3fc. 3.4: OJS
  de05379a4d, OMP 6647ac79c, OPS 41b29a3db3, lib/pkp 9291a7c93e. 3.3: OJS
  6cf2a862e6, lib/pkp 5dcf8d6e51.
- Not driven: a recommendation; "Accept Submission" with a fee; the DOI, ORCID
  and review attachment effects; the Cc case; an author disabled on a decision
  that also emails reviewers; a decision recorded through the REST API by a
  program. MySQL not checked (nothing here depends on the database).
