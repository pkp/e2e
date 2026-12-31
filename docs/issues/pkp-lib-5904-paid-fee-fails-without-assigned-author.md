# An editor's "Paid" on a publication fee is not saved when the submission has no assigned Author

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** `pkp/ojs#441` for bug 8615 of PKP's older tracker · [befdf2a8d5](https://github.com/pkp/ojs/commit/befdf2a8d510f74c118cdc47dcfadb856bcfdfca) · 2015-03-04 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#5904 (open), this report's origin
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), `pkp/pkp-lib#5904`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a journal that charges a publication fee, an editor opens a
submission's "Payments" menu, chooses "Paid" and presses "Save". When none
of the submission's participants has the Author role, the server fails,
the payment is not recorded, and a general error message does not say why.
A fee that read "Waived" before the failed save reads "Unpaid" after it.

The article cannot be published while its fee reads "Unpaid". The editor
gets round it by assigning the author's account in the Author role and
saving "Paid" again, but nothing on screen points to that.

A submission has no such participant when an editor removed the Author
from "Participants", or when an editor made the submission under their own
editorial role. The article's list of contributors plays no part: it can
be complete and the save still fails.

## Impact

- **Lost**: the record that the fee was paid, and an earlier waiver if
  there was one.
- **Who**: editors, section editors and assistants of journals that charge
  a publication fee, on each submission with no assigned Author.
- **Way round**: "Participants" › "Assign", role "Author", choose the
  author who paid, then save "Paid" again. The payment is recorded in the
  name of the user assigned, so an author without an account needs one
  first. The Author can be removed again afterwards; the record stays.
  "Waived" also saves, but records an amount of 0.

Medium: the fee cannot be recorded as paid and the message does not say
why, but assigning an Author on the same screen makes it work.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` (journal `publicknowledge`).
- The journal charges a fee. As `dbarnes`: Settings › Distribution ›
  "Payments": tick "Enable", "Currency" "US Dollar", "Payment Plugins"
  "Manual Fee Payment", "Manual Payment Instructions" "Pay by bank
  transfer.", "Save". Then the side menu's "Payments" › "Payment Types":
  "Article Processing Charge" 50, "Save".

All steps are taken as `dbarnes`.

An Author removed:

1. Open submission 5, "Genetic transformation of forest trees". Under
   "Participants", on Diaga Diouf's row (Author), "More Actions" ›
   "Remove" › "OK".
2. In the header press "Payments", choose "Paid", press "Save".
3. Reload the page and press "Payments" again.
4. "Publication" › "Title & Abstract" › "Schedule For Publication". In
   "Review Publishing Details" choose "Version of Record" and the issue
   "Vol. 1 No. 2 (2014)", "Confirm". [3.5: the button first asks for an
   issue: choose "Vol. 2 No. 1 (2015)", "Save".]

An editor's own submission:

5. Side menu "Start A New Submission": any title, section "Articles",
   "English", tick the boxes, "Begin Submission". Upload a file, type an
   abstract, "Continue" to "Review", "Submit", and "Submit" again in the
   confirmation.
6. Open the new submission. "Participants" lists `dbarnes` and two section
   editors, and no Author. "Payments" › "Paid" › "Save".

A waiver recorded before:

7. Open submission 6, "Investigating the Shared Background Required for
   Argument: A Critique of Fogelin's Thesis on Deep Disagreement".
   "Payments" › "Waived" › "Save" ("Saved").
8. Remove Dana Phillips (Author) as in step 1.
9. "Payments" › "Paid" › "Save". Reload, and press "Payments" again.
10. Side menu "Payments" › tab "Payments".

**Expected**: "Saved" shows after steps 2, 6 and 9, and the menu reads
"Paid" after a reload. The publish window of step 4 no longer asks for the
fee. The list of step 10 has a "Publication Fee" row of "50 USD" for each
of the three submissions.

**Observed**: each of the three saves fails. No "Saved" shows, and a
notice reads:

```
An unexpected error has occurred. Please reload the page and try again.
```

- The menu still shows "Paid" as chosen until the page is reloaded; then
  it reads "Unpaid" (steps 3 and 9).
- Step 4's window reads "Publication Fee not paid. To schedule item for
  publication notify author to pay fee or waive fee."
- Step 10's list is empty: the waiver of step 7 is gone as well.

The request and the server log (PHP 8.3):

```
PUT /index.php/publicknowledge/api/v1/_submissions/5/payment
500 {"error":"PKP\\payment\\Payment::getUserId(): Return value must be of type int, null returned"}

PHP Warning:  Attempt to read property "userId" on null in …/api/v1/_submissions/BackendSubmissionsController.php on line 149
```

Control: with Diaga Diouf assigned to submission 5 again ("Assign",
"Author"), "Paid" is saved and the list names Diaga Diouf, "50 USD".

## Cause

`BackendSubmissionsController::payment()`
(`api/v1/_submissions/BackendSubmissionsController.php`) records "Paid"
in the name of the submission's Author. It takes the first Author stage
assignment (lines 142–144) and reads `$submitterAssignment->userId` on
line 149 without checking that there is one. A submission is allowed to
have none.

With no assignment the payer is null. `queuePayment()` stores the pending
payment, then `OJSPaymentManager::fulfillQueuedPayment()` calls
`Payment::getUserId(): int`, which throws on the null.

The `case 'paid'` branch deletes an existing waiver before it looks for
the payer, and nothing is rolled back, so the waiver is lost. Each failed save also
leaves a row with no user in `queued_payments`. No screen shows it.

Until 2015 the payer was the submission's own user
(`$submission->getUserId()`), which every submission had. When
`submissions.user_id` was dropped in favour of stage assignments, the
payer became the first Author assignment, with
`assert($submitterAssignment); // At least one author should be assigned`.
The "Payments" menu (`pkp/pkp-lib#6419`, 2021) took the lookup over
without the assert.

Reach:

- "Waived" is not affected: it records the user who saves (seen on
  screen). "Unpaid" only deletes the record (code).
- Articles brought in with the Native XML import get no participants, so
  "Paid" fails on them too (code).
- No other code in OJS or pkp-lib reads the first Author assignment
  unchecked (code).

## Proposed fix

Record the payment under the user who saves it when no Author is
assigned. "Waived" already does this in the same method, and
`PKP\editorialTask\Repository` falls back to the current user in the same
way when a submission has no Author assignment. The diff,
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/paid-fee-fails-without-assigned-author/fix.diff):

```diff
-                // Record a fulfilled payment.
-                // Replaces StageAssignmentDAO::getBySubmissionAndRoleIds
+                // Record a fulfilled payment. The payer is the assigned author,
+                // or the user recording the payment when no author is assigned.
                 $submitterAssignment = StageAssignment::withSubmissionIds([$submission->getId()])
@@
-                    $submitterAssignment->userId,
+                    $submitterAssignment?->userId ?? $request->getUser()->getId(),
```

Tried on `main`: all three saves were recorded, step 4's window read "All
publication requirements have been met.", and the list showed three rows
of "50 USD" under Daniel Barnes. On submission 15, whose Author is
assigned, "Paid" still named the Author, Rana Baiyewu, with the fix in and
out.

**Alternatives**:

- Refuse "Paid" with a message asking for an Author to be assigned. The
  record would always name an Author, but the editor would have to assign
  someone only to record a payment.
- Forbid removing the last Author, as `pkp/pkp-lib#5904` suggests. "Paid"
  would still fail on submissions an editor makes and on imported ones,
  which never had an assigned Author.
- Store the payment with no user. The database column allows it, but
  `Payment` and the list of payments do not today, and the list would read
  "[Nonexistent user]". `OJSCompletedPaymentDAO::insertObject()` would need
  a change too: it casts the user with `(int)`, so null becomes 0, which
  the foreign key on `completed_payments.user_id` refuses.

**What goes with it**:

- The list of payments then names the editor as "User" for such a fee,
  as it does for a waiver. If the team wants the list to show that the
  payer is unknown, that is a separate change.
- `pkp/pkp-lib#12885` does not conflict with this. It is about a fee still
  to be paid, held under the editor although assigned authors are asked to
  pay it. Here the payment is finished and there is no assigned Author to
  name. The fix proposed for that issue
  ([report](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-12885-apc-payment-recorded-as-editors.md))
  also keeps the editor when no Author is assigned. If the team chooses
  another rule for that case, it should apply to both.
- Stored data: no repair. A lost waiver cannot be told from a fee never
  recorded, and the leftover `queued_payments` rows do no harm.
- Left out: with several Authors assigned, the lookup has no order, so
  "Paid" can name any of them
  ([U52 A15](https://github.com/pkp/e2e/blob/main/docs/specs/U52-payments-and-apcs.md#a15)).
- Backport: the diff applies to 3.5 as written (not tried there). 3.4 and
  3.3 get the assignment from `StageAssignmentDAO`. 3.4 can use
  `$submitterAssignment?->getUserId() ?? $request->getUser()->getId()`.
  3.3 supports PHP 7.3, where `?->` is a parse error, so it needs a ternary:
  `$submitterAssignment ? $submitterAssignment->getUserId() : $request->getUser()->getId()`.
- A regression test: save "Paid" on a submission with no Author
  assignment, and check the record and its user.

Small: one expression in one OJS method, following what the same method
does for a waiver, plus a test.

## Evidence

- Kept script: [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/paid-fee-fails-without-assigned-author/walk.js)
  with [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/paid-fee-fails-without-assigned-author/lib.js),
  on an install loaded from the default dataset:
  `PROBE_FEATURE=<f> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/paid-fee-fails-without-assigned-author/walk.js`
  (3.5: `PKP_E2E_LINE=stable-3_5_0` in front). The argument `nb` walks only
  submission 15, whose Author is assigned ("Paid", "Unpaid", "Waived").
- Walked on PostgreSQL, PHP 8.3, PKP's default dataset (pkp/datasets
  bb3985ed, 2026-12-30), with the same result on both versions. main: OJS
  8de502dab7, pkp-lib df3295ba5e. 3.5: OJS 1838d13871, pkp-lib 8b5600c3fc.
  MySQL not checked; the failure is in PHP, before the record is written.
- Fix trial on `main`: `node bin/try-fix.js apply …/fix.diff ojs`, a reset,
  the script, then `revert`.
- 3.4 (code; OJS `stable-3_4_0` de05379a4d, pkp-lib 9291a7c93e) and 3.3
  (code; OJS `stable-3_3_0` 6cf2a862e6, pkp-lib 5dcf8d6e51):
  `BackendSubmissionsHandler::payment()` calls
  `$submitterAssignment->getUserId()` on what `next()` returns, with no
  check, after the waiver is deleted. It fails there while the arguments of
  `createQueuedPayment()` are built, before `queuePayment()`, so no
  `queued_payments` row is left. The menu is offered there
  (`WorkflowHandler`, `submissionPaymentsEnabled`).
- Introduced: befdf2a8d5 replaced `$submission->getUserId()` in
  `IssueEntryPublicationMetadataForm`. f891410d45 and a31ea7b970
  (`pkp/pkp-lib#6419`, Alec Smecher, 2021-01) brought the lookup to the
  "Payments" menu; 54a619680c (`pkp/pkp-lib#9674`, 2024) ported it to the
  `StageAssignment` model.
- Code reads for the reach: every `StageAssignment` query ending in
  `first()` or `value()` in OJS and pkp-lib, and the native import filters,
  which create no stage assignment.
- Removing the Author after the way round: `deleteParticipant()` in
  `StageParticipantGridHandler` does not touch `completed_payments` (code).
  On screen, a recorded waiver stayed listed after its submission's Author
  was removed (step 8).
- Tracker search (2026-12-31), pkp/pkp-lib, pkp/ojs and pkp/ui-library, by
  the symptom's words, `submitterAssignment`,
  `BackendSubmissionsController payment` and the error text: only
  `pkp/pkp-lib#5904`. `pkp/pkp-lib#10777` (closed) was "Waived" failing for
  another reason, and `pkp/pkp-lib#12885` is the user a requested fee is
  held under.
- Not driven: a Native XML import, and a section editor or assistant saving
  the fee (`payment()` admits both roles, code). OMP and OPS have no
  publication fee.
