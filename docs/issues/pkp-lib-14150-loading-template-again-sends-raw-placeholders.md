# Loading a decision letter's template again sends co-authors and deciding editors unfilled placeholders

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP; OPS (only a wrong name in the copy's greeting)
  - 3.5: OJS, OMP; OPS (only a wrong name in the copy's greeting)
  - 3.4: OJS, OMP; OPS (only a wrong name in the copy's greeting) (code)
  - 3.3: none (code; no such letter page, and one email goes to all authors)
- **Introduced** `pkp/ui-library#192` for `pkp/pkp-lib#7743` · [27b5cf6c1f](https://github.com/pkp/ui-library/commit/27b5cf6c1fef83ba5869eea18668724044fa4599) · 2022-03-24 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#14150 (open), this report's origin, covering the co-authors' copy of a decline
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#14150`
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor declines a submission and, on the "Notify Authors" page,
presses the letter's own template under "Email Templates", although that
letter is already loaded. The letter on screen still shows every
placeholder filled in, and the submitting author receives it that way.
The copy sent to the co-authors has the text `{$allReviewerComments}`
where the reviews belong. That copy quotes the submitting author's
letter, yet the quoted greeting names the co-author.

An editor who is only allowed to recommend loses more by the same press
on the recommendation letter. Their screen stays filled in too, but the
deciding editors receive, by email and as a discussion, a letter with
none of its placeholders filled: "My recommendation is:
{$recommendation}." Both failures have one cause.

Nothing warns the editor. The letter goes out correctly if the template
is not pressed again, or if the editor types something in the letter
after pressing it.

## Impact

- **Lost**: the reviews, in the co-authors' copy; the names, the title and
  the recommendation, in the deciding editors' email and discussion. A
  sent email cannot be corrected.
- **Who**:
  - Co-authors on a journal or press, when the decision letter quotes the
    reviews ("Decline Submission", "Request Revisions", "Resubmit for
    Review"). The copy is sent while "Notify All Authors" (Settings ›
    Workflow › "Emails") is on, as it is by default.
  - Deciding editors on a journal or press, when an editor who is only
    allowed to recommend writes to them.
  - Co-authors of any other decision, and on a preprint server of every
    decision, get a wrong name in the quoted greeting and no more. The one
    exception is the letter that sends a submission to external review
    (see Reach).
- **Way round**: the two named in the Summary, for an editor who knows of
  the fault.

Medium: it takes one particular press on a letter that is then left
unedited, and the submitting author's own letter is right. It would be
high if a letter whose template was not pressed again were sent this way
too.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` or `stable-3_5_0`, and a way to
  read the emails the install sends. "Notify All Authors" is on in the
  dataset.
- Journal and preprint server only: the submission has one author, so add
  another. Sign in as `dbarnes`, open submission 10 "Condensing Water
  Availability Models to Focus on Specific Water Management Systems"
  (preprint server: 1 "The influence of lactation on the quantity and
  quality of cashmere production"), then "Contributors" › "Add
  Contributor": Lena Second, with an email address of their own, "Canada",
  "Author", "Save".
  [A 3.5 preprint server's window offers no role to choose.]

The co-authors' copy:

1. Sign in as `dbarnes` and open the submission above (press: 12
   "Connecting ICTs to Development").
2. Press "Decline Submission" and wait for the letter on "Notify
   Authors".
3. Under "Email Templates", press "Submission Declined", the template
   already loaded, and wait for the letter to come back. Change nothing in
   it.
4. Press "Continue" (a preprint server has no second page), then "Record
   Decision".
5. Read the email to the submitting author (John Novak; press: Laurent
   Elder; preprint server: Carlo Corino) and the one to the co-author
   (Lena Second; press: Frank Tulus).

The recommendation (journal and press):

6. Sign in as `minoue` and open submission 2 "The influence of lactation
   on the quantity and quality of cashmere production" (press: 6 "The
   Information Literacy User’s Guide").
7. Press "Change decision", then "Recommend Decline", and wait for the
   letter.
8. Under "Email Templates", press "Recommendation Made", wait for the
   letter to come back, and press "Record Decision".
9. Read the email to David Buskins. Sign in as `dbuskins`, open the
   submission and, in the review stage's discussions, press the new
   "Editor Recommendation", the last in the list. The dataset already
   holds an older discussion of that name.

**Expected**: step 5, the copy quotes the letter the submitting author
received. Step 9, the email and the discussion hold the letter as `minoue`
saw it, ending "Kind regards, Minoti Inoue".

**Observed**: in steps 3 and 8 the letter on screen is the same before and
after the press, with no placeholder in it. Step 5, the submitting
author's email is complete. The co-author's, on the journal, reads:

```
The following email was sent to John Novak from Journal of Public Knowledge […]
Dear Lena Second,
While we appreciate receiving your submission, we are unable to accept […]
Kind regards,
Daniel Barnes
The following comments were received from reviewers.
{$allReviewerComments}
```

The quoted greeting should read "Dear John Novak,". The press's copy reads
the same with its own names. The preprint server's letter quotes no
reviews, so its copy is wrong only in the greeting: "Dear Lena Second,"
for "Dear Carlo Corino,".

Step 9, the email and the discussion both read:

```
Dear {$recipientName},
After considering the reviewers' feedback, I would like to make the following recommendation regarding the submission "{$submissionTitle}".
My recommendation is: {$recommendation}.
Please visit the submission's editorial workflow to act on this recommendation.
Please feel free to contact me with any questions.
Kind regards,
{$senderName}
```

Controls: with step 3 or 8 left out, every email and the discussion are
complete. With step 3 taken and a few words then typed in the letter, the
copy is complete too.

## Cause

`Composer::setBody()` in ui-library
(`src/components/Composer/Composer.vue`, line 986) hands the page the
template's text with its placeholders unfilled. `setSubject()` beside it
fills them first with `renderPreparedContent()`.

The body is filled only afterwards, and not always.
`FieldPreparedContent` shows the filled text, and the `value` watcher of
`FieldRichTextarea` (line 284) sends that text back to the page when it
changes. Loading the same template over an unedited letter gives the same
filled text, so the watcher does not fire. The page keeps the unfilled
text and "Record Decision" posts it.

Until `pkp/pkp-lib#7743` the watcher watched the unfilled text and filled
it itself, so every load sent the page a filled letter. That change moved
the filling into the new `FieldPreparedContent`, and `setBody()` was left
as it was.

In the PHP code, what becomes of the unfilled text depends on who gets it
(`lib/pkp/classes/decision/types/traits/`):

- The submitting author's letter goes out through the decision's own
  mailable, which knows every placeholder and fills them.
- `NotifyAuthors::sendAuthorEmail()` puts the posted text into the
  co-authors' copy, `DecisionNotifyOtherAuthors`. That mailable fills the
  names, title and signature, `{$recipientName}` with the co-author's
  name. It has no `allReviewerComments`, so that one stays.
- `IsRecommendation::addRecommendationQuery()` stores the posted text as
  the discussion and sends it with a plain `Mailable`, which fills
  nothing.

Reach:

- "Request Revisions" and "Resubmit for Review" quote the reviews as
  "Decline Submission" does, so their copies lose them too (code). On
  `main` the copy of a revisions letter also keeps
  `{$reviewRoundAuthorResponseUrl}` as the address of its "Submit Author
  Response" button, which then leads nowhere (code).
- `main`'s "Request Response" page, which asks the author to respond to
  the reviews, uses the same composer and the same `sendAuthorEmail()`.
  Its copy loses both `{$allReviewerComments}` and
  `{$reviewRoundAuthorResponseUrl}` (code).
- "Send for Review" (a press's "Send to External Review"): the copy keeps
  `{$reviewTypeDescription}`, the sentence that says how the review is
  done (code).
- The other decisions' default letters use only placeholders the copy can
  fill: a wrong name in the greeting (walked on OPS, code elsewhere).
- The invitation to take a role
  (`src/pages/userInvitation/UserInvitationEmailComposerStep.vue`) uses
  the same composer and can post unfilled text too. It does no harm
  there: `UserRoleAssignmentInvitationNotify` sends the letter itself and
  fills every placeholder the composer offers (code).
- "Skip this email" followed by "Don't skip this email" also loads the
  template again, and is not affected (walked on OJS and OMP).

## Proposed fix

Fill the body in `setBody()`, as `setSubject()` already does
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/loading-template-again-sends-raw-placeholders/fix.diff)):

```diff
 		setBody(value) {
-			this.emitChange({body: value});
+			this.emitChange({
+				body: this.renderPreparedContent(value, this.compiledVariables),
+			});
 		},
```

The page then always holds the letter the editor sees. That covers every
page with this composer: the decisions, the "Request Response" page and
the role invitation, which would post the same filled text it already
posts after a first load. No PHP code changes.

Tried on `main` on the three apps. With the fix in, the steps give the
Expected: the co-author's copy quotes the letter as the submitting author
got it, and the recommendation's email and discussion are complete. As a
neighbour check, a letter left alone (OJS, OMP) and one typed in after the
load (OJS) were sent the same with the fix in and out, and each reviewer's
letter from "Notify Reviewers" still greeted that reviewer by name.

**Alternatives**:

- Fill the placeholders in PHP, in `sendAuthorEmail()`, before the
  text goes into the copy
  (`Mail::compileParams($email->body, $mailable->viewData)` with the
  author's mailable). Not tried. It leaves the recommendation as it is. It
  is worth adding if a program that posts a decision through the REST API
  with placeholders in the letter should get a correct copy as well: such
  a letter meets the same PHP code (code).
- Make the watcher in `FieldRichTextarea` fire every time. Every form with
  a rich text field uses it, so the change would reach far beyond this
  letter.

**What goes with it**:

- Backport: the diff applies as it stands to `stable-3_5_0` and to
  `stable-3_4_0` (a `patch` dry run on both; the fix was tried on `main`
  only).
- Discussions already stored with placeholders keep them.
- Test: an e2e scenario that presses the loaded template again, records
  the decision and compares the co-author's copy with the author's letter.

Small: one statement in one component, following the method beside it.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/loading-template-again-sends-raw-placeholders/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/loading-template-again-sends-raw-placeholders/lib.js),
  run with `node bin/probe.js <app> <walk.js>`; `STEPS=template` is steps
  1–5, `STEPS=recommend` steps 6–9, `plain`, `recplain` and `edited` the
  controls. It also reads the letter as the page posts it: after the
  second load it holds every placeholder unfilled, in the controls none.
- Walked on PostgreSQL with PHP 8.3, on PKP's default test dataset
  (pkp/datasets 36523b59). Nothing here depends on the database.
- Fix trial: `node bin/try-fix.js apply <fix.diff> <app>`, the same
  script, `node bin/try-fix.js revert <fix.diff> <app>`.
- Tips walked: OJS `main` 8de502dab7 (ui-library 2d8999b932), OMP
  7671666964 and OPS 824447c283 (ui-library f8f56a674f), all with pkp-lib
  df3295ba5e. OJS `stable-3_5_0` 1838d13871, OMP 079b6c4f89
  (ui-library 0f33b2fca9) and OPS 807f78b9f5 (ui-library 71c96fb7a6, which
  differs in the README only), all with pkp-lib 8b5600c3fc.
- 3.4 (code): pkp-lib 9291a7c93e, ui-library a82664be3a. `setBody()`,
  `setSubject()`, the `value` watcher, `sendAuthorEmail()` and
  `compileParams()` do the same, and the recommendation stores the posted
  text.
- 3.3 (code): pkp-lib 5dcf8d6e51.
  `EditorDecisionWithEmailForm::_sendReviewMailToAuthor()` sends one email
  addressed to every author.
- Introduced: the composer came a month earlier, in ui-library
  [d02248ddb4](https://github.com/pkp/ui-library/commit/d02248ddb40c4fb815c24b820a331d6f056f5284)
  and pkp-lib
  [f75706ba57](https://github.com/pkp/pkp-lib/commit/f75706ba57d498fe981584edb2f999a0ac4aaefa)
  (`pkp/pkp-lib#7631`), both for `pkp/pkp-lib#7265`. Its `setBody()`
  already read this way, and the watcher of `FieldRichTextarea` called
  `renderPreparedContent()` on what it sent back. 27b5cf6c1f removed that
  call. Both changes were first released in 3.4.0, so no release had a
  composer without the fault.
- Unverified: what the reporter of pkp/pkp-lib#14150 pressed. The issue
  does not say; the template pressed again is the one way found on screen
  that gives their result. They met it in a second review round, and the
  walk took the first: the code does not look at the round.
- Not driven: "Request Revisions", "Resubmit for Review", "Send for
  Review", the "Request Response" page, the role invitation, a decision
  posted through the REST API.
