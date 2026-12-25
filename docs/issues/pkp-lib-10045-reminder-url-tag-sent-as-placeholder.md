# The "URL" tag an editor inserts in a review reminder reaches the reviewer as "{$passwordResetUrl}"

- **Severity** low
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: OJS, OMP (code)
  - 3.3: none (code; the email has the tag filled with a password reset link)
- **Introduced** `pkp/pkp-lib#8639` for `pkp/pkp-lib#8635` · [ad24e2676d](https://github.com/pkp/pkp-lib/commit/ad24e2676d0878511906af89f433d42d2003a01a) · 2023-02-20 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#10045 (open), this report's origin. That issue also asks for something else: that the window show the review link's variable. Two open PRs answer the issue, pkp/pkp-lib#11728 and pkp/ojs#5031, both for 3.5; neither fixes this fault
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#10045`
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When an editor reminds an overdue reviewer with "Send Reminder", the
message box has an "Insert Tag" button with one entry, "URL". Up to 3.3
the email filled that tag with a link to reset the reviewer's password.
Since 3.4 nothing fills it: the reviewer receives the text
"{$passwordResetUrl}" instead.

The window never says which address "URL" stands for, and after sending
the editor sees only "Notification sent.". The rest of the email is
right, its link to the review included. An editor who wants to help a
reviewer sign in can type the address of the "Reset Password" page
instead of using the tag.

## Impact

- **Lost**: the help with signing in that the tag used to give. Neither
  the editor nor the reviewer is told that an address is missing.
- **Who**: editors of a journal or press who use "Insert Tag" in the
  "Review Reminder" window, each time they do, and the reviewers they
  write to. The reminder's standard text does not hold the tag.
- **Way round**: paste the address of the "Reset Password" page into the
  message. The Login page links to it as "Forgot your password?"; an
  editor who is signed in opens the Login page in a private window. A
  reviewer can follow the same link without the editor.

Low: only a tag the editor adds by hand comes out wrong, and a reviewer
who cannot sign in finds the "Reset Password" page from the Login page.
It would be medium if the standard text held the tag.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS (OMP: the names in
  brackets).
- An install whose outgoing mail is caught, by Mailpit for example, so
  that step 6 can read it.

1. Sign in as `dbarnes` and open submission 12, "Sodium butyrate
   improves growth performance of weaned piglets during the first period
   after weaning" (OMP: 2, "The West and Beyond: New Perspectives on an
   Imagined Region").
2. On the row of Julie Janssen (OMP: Al Zacharia) in "Reviewers", open
   "More Actions" › "Edit", pick yesterday as "Response Due Date" and
   press "OK". Reload the page: the row reads "Overdue" and offers "Send
   Reminder".
3. Press "Send Reminder". The "Review Reminder" window opens with the
   message filled in.
4. Click at the end of the message, press "Insert Tag" (the last button
   of the message's toolbar) and choose "URL", its only entry. A tag
   reading "URL" stands after the signature.
5. Press the window's "Send Reminder". The notice "Notification sent."
   shows.
6. Open the email "A reminder to please complete your review" sent to
   `jjanssen@mailinator.com` (OMP: `alzacharia@mailinator.com`).

**Expected**: an address that helps the reviewer sign in stands where
the tag was. Up to 3.3 it was a password reset link; the fix below gives
the address of the journal's "Reset Password" page.

**Observed**: the variable's name stands there. The email ends:

```
Thank you in advance and kind regards,
Daniel Barnes{$passwordResetUrl}
```

Control: the email's "login to the journal" (OMP: "login to the press")
does link to the review.

## Cause

`ReviewReminderForm::fetch()` (lib/pkp
`controllers/grid/users/reviewer/form/ReviewReminderForm.php`, line 115)
gives the message box its list of tags, written by hand:

```php
$templateMgr->assign('emailVariables', [
    'passwordResetUrl' => __('common.url'),
]);
```

The email is a `PKP\mail\mailables\ReviewRemind`, and that class
supplies no `passwordResetUrl`. `Mail::compileParams()` leaves a
variable it has no value for as it is, so the placeholder is mailed.

`ReviewRemind` filled it until ad24e2676d, through the
`PasswordResetUrl` trait: a link holding a password reset hash. That
commit took the trait out on purpose ("Don't set password reset hash in
reviewer emails") and had the 3.4 upgrade rename `passwordResetUrl` to
`passwordLostUrl` in stored `REVIEW_REMIND` templates. The window's list
kept the old name.

In 3.3 the menu had a second entry that read "URL", for the link to the
review. a04ddd6e40 (`pkp/pkp-lib#7592`, 2022) took it out, so the
"URL" that is left looks as if it could be either.

Reach:

- On `main`, choosing another template under "Choose a predefined
  message to use" loads the list again from a second copy, in
  `PKPReviewerGridHandler::fetchReviewerActionTemplateBody()` (lib/pkp
  `classes/controllers/grid/users/reviewer/PKPReviewerGridHandler.php`,
  line 1031, added by `pkp/pkp-lib#9921`). The tag then fails the same
  way. Walked.
- That method also serves the "Unassign Reviewer", "Cancel Reviewer"
  and "Reinstate Reviewer" windows. Once another template is chosen
  there, they offer the same "URL", and their emails do not fill it
  either. "Unassign Reviewer" was walked; the other two were read in the
  code.
- The other hand-written lists offer only variables their emails fill:
  the request letter's (`ReviewerForm::fetch()`) and the participant
  message's (`PKPStageParticipantNotifyForm::getEmailVariableNames()`).
  Read in the code.

## Proposed fix

Offer `passwordLostUrl`, the address of the "Reset Password" page, in
both lists, under a label that says what it is
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/reminder-url-tag-sent-as-placeholder/fix.diff)):

```diff
 // ReviewReminderForm::fetch() and
 // PKPReviewerGridHandler::fetchReviewerActionTemplateBody()
-            'passwordResetUrl' => __('common.url'),
+            ContextEmailVariable::PASSWORD_LOST_URL => __('user.login.resetPassword'),
```

`passwordLostUrl` is the name ad24e2676d gave this variable in the
stored templates. Its value is the page where anyone can ask for a new
password. It holds no reset hash, so the fix keeps what that commit was
for. `ContextEmailVariable` fills it for every email built with a
journal or press, which covers all four windows. The label is an
existing string, the title of the page.

Tried on `main`, on OJS and OMP: the tag reads "Reset Password" in the
window. In the email it becomes the bare address as text
(`…/publicknowledge/en/login/lostPassword`), not a link that reads
"Reset Password". The address opens the "Reset Password" page. The same
holds after another template is chosen, in the "Review Reminder" and
"Unassign Reviewer" windows. A reminder sent without a tag is the same
with the fix and without it.

This is a proposal, and it touches a question the team has open.
`pkp/pkp-lib#11728`, read and not tried, leaves the `passwordResetUrl`
entry and adds a second one to the same list, `reviewAssignmentUrl`, for
the review link. Comments on `pkp/pkp-lib#10045` say that variable stays
out of the window on purpose, so the issue and its PR disagree. This fix
does not depend on the answer.

**Alternatives**:

- Fill `passwordResetUrl` with the same address in
  `ReviewRemind::setData()`, as `ReviewResponseRemindAuto` does for old
  templates. It leaves the other three windows broken, and keeps a name
  the 3.4 upgrade retired.
- Remove the entry. The menu would then read "No tags are available.",
  and the editor would lose a tag that worked in 3.3.
- Point "URL" at the review. The message already links there, and
  whether the window should offer that variable is the open question
  above.

**What goes with it**:

- Backport: 3.5 and 3.4 have only the first list, so only the diff's
  `ReviewReminderForm.php` part applies there (checked with a dry run of
  `patch`, which places it with fuzz). `pkp/pkp-lib#11728` is against
  3.5 and adds its entry on the line after the one changed here, so
  whichever goes in second needs a merge by hand (the dry run on top of
  the PR fails). With both in, the menu has two entries.
- No data repair. Customized templates that still hold
  `{$passwordResetUrl}` are a separate matter, `pkp/pkp-lib#9158`.
- A test: an e2e scenario that inserts the tag in the "Review Reminder"
  window, sends it, and finds no `{$` in the reviewer's email.

Small: one entry changed in two places in one repo, to a variable the
emails already fill, and a test.

## Evidence

- The script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/reminder-url-tag-sent-as-placeholder/walk.js)
  (helpers in `lib.js` beside it) takes the Steps on OJS and OMP. With
  `template` as its argument (`main` only) it first adds a second
  template to "Review Reminder" and to "Reviewer Unassign" on the Emails
  settings page, then inserts the tag after choosing each in its window;
  with `neighbour` it is the control run: the submission's second
  reviewer is sent the reminder as it opens, without a tag.
  Run on an install freshly loaded from the default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/reminder-url-tag-sent-as-placeholder/walk.js [template|neighbour]`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5.
- Fix trial: `node bin/try-fix.js apply` of
  [fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/reminder-url-tag-sent-as-placeholder/fix.diff)
  on OJS and OMP `main`, the Steps, `template` and `neighbour`; then the
  revert and `neighbour` again.
- The `template` run on OJS without the fix looked for its emails by the
  wrong subject, so they were read in the mailbox instead; both ended
  in the placeholder. The script was corrected before the other runs.
- No request failed on the server and no page script failed in any walk.
- Walked on PostgreSQL and PHP 8.3.38, pkp/datasets 001353c
  (2026-12-24), `main` and `stable-3_5_0`. MySQL not checked; nothing
  here depends on the database.
- Branch tips:
  - `main`: OJS 72ce089930 with pkp-lib 63c92db834; OMP fdaa061ad7 with
    pkp-lib d08e06d6ca.
  - 3.5: OJS f773b2bdae, OMP 2b54ca0344; pkp-lib f8d3de8bd3.
  - 3.4: OJS e6d9c737b2, OMP 3a0c0b1919; pkp-lib 02ad930c96.
  - 3.3: OJS 57a4f64f2a, OMP 09af213a7b; pkp-lib d37257454f.
- Code reads:
  - 3.4: `ReviewReminderForm::fetch()` offers `passwordResetUrl` alone,
    and `ReviewRemind::setData()` does not fill it, as on 3.5.
  - 3.3: `ReviewReminderForm::execute()` fills `passwordResetUrl` with a
    `login/resetPassword` link when the reminder is sent.
- Introduced, the trace: the list's line is older (blamed to e3f570bc37,
  2021-04-20, a reformat) and was right while the email filled the
  variable. `git log -S passwordResetUrl` on the form and the mailable
  shows a04ddd6e40 (2022-02-13, `pkp/pkp-lib#7592`) still filling it at
  the send and ad24e2676d removing it. ad24e2676d is in the 3.4.0-0
  release.
- Upstream search (2026-12-25), pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, by the symptom's words, `passwordResetUrl`,
  `ReviewReminderForm` and `REVIEW_REMIND`: no second issue about this
  tag. `pkp/pkp-lib#9158` (open) and `pkp/pkp-lib#9111` (closed) are
  about old variable names in stored templates.
