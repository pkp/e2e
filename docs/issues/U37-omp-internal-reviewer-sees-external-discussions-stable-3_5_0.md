# 3.5: a press's Internal Review reviewer cannot see or answer the editor's discussions until they submit the review

- **Severity** high
- **Effort** small
- **Kind** intention gap
- **Affects**
  - main: none (the old list was removed 2026-01-27 by [1b200a5549](https://github.com/pkp/pkp-lib/commit/1b200a5549e4d773d40da6f4e2f7b6328a6b7af4) for `pkp/pkp-lib#12242`; OMP walked)
  - 3.5: OMP
  - 3.4: OMP (code)
  - 3.3: OMP (code)
- **Introduced** `pkp/pkp-lib#3548` for `pkp/pkp-lib#2976` · [f651abba96](https://github.com/pkp/pkp-lib/commit/f651abba96d2839574c0b9f438fd6f3ab1f0f3c5) · 2018-04-03, merged 2018-05-11 · ajnyga
- **Upstream** pkp/pkp-lib#6120 (closed 2020-07-24; it asked for the right review stage, and its fix covers only the page shown once the review is submitted)
- **Tracked in** [ci-triage row](https://github.com/pkp/e2e/blob/main/docs/tracking/ci-triage.md#open-regressions--confirmed-upstream-regressions-awaiting-a-fix) on the 3.5 workflow discussions, the fault it rates high
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a press, an editor starts a discussion with a reviewer of the Internal
Review. The reviewer opens "Download & Review", the page where they write
the review, and "Review Discussions" there reads "No Items": the page
lists the discussions of the External Review stage instead of the
Internal Review's.

So the reviewer can neither read nor answer the discussion there, and a
question of their own to the editor is refused with "A selected
participant is not assigned to this stage." The right list appears only
once they have submitted the review. Until then the two can only write to
each other outside the press's site.

## Impact

- **Lost**: the conversation on the site while the review is being
  written. The text of the editor's messages still reaches the reviewer
  by email, but the reviewer has nowhere on the site to answer. A
  question the reviewer does save, by unticking themselves and ticking
  two editors, is filed under External Review. Those editors get it by
  email but find it on the site only once the book reaches that stage.
- **Who**: every reviewer of a press's Internal Review, and the editors
  waiting for their answer. External Review reviewers are not affected.
- **Way round**: none on screen before the review is submitted.

High: talking to the editor, a core task, fails during the review with no
way round, on every book sent through Internal Review. A press can skip
that stage, which keeps it from critical.

## Steps to reproduce

Preconditions: PKP's default test dataset for `stable-3_5_0`, OMP,
freshly loaded. Book 6, "The Information Literacy User's Guide", is in
Internal Review, round 1, with three editors and no reviewer yet.

The editor asks:

1. Sign in as `dbuskins` (Series editor). On the dashboard's "Assigned to
   me", press "View" on book 6. It opens at Internal Review, round 1.
2. Press "Add Reviewer", select Julie Janssen, and press "Add Reviewer".
3. Under "Review Discussions", press "Add discussion". Tick Julie
   Janssen, enter the subject "Chapter order ir1229b" and the message "Is
   the order of the chapters right?", and press "OK". Sign out.

The reviewer looks for it:

4. Sign in as `jjanssen`. In the list of review assignments, press
   "Respond to request" on the book. Tick "Yes, I agree to have my data
   collected and stored according to the privacy statement.", press
   "Accept Review, Continue to Step #2", then "Continue to Step #3". Read
   "Review Discussions" at the bottom of "3. Download & Review".

The reviewer asks:

5. Press "Add discussion". Tick David Buskins and leave Julie Janssen
   ticked, as the window opens. Enter the subject "Missing figure
   ir1229b" and the message "Figure 3 is missing. Can you send it?", and
   press "OK".
6. In the same window, tick David Buskins and Daniel Barnes, untick Julie
   Janssen, and press "OK". Sign out.
7. Sign in as `dbuskins`, open book 6 and read "Review Discussions" at
   Internal Review, then press "External Review" in the menu. Sign out.

After the review:

8. Sign in as `jjanssen`, open the review, enter a text and press "Submit
   Review", then "OK". Read "Review Discussions".

**Expected**: step 4 lists "Chapter order ir1229b", and the reviewer can
answer it. Step 5 saves the question on Internal Review, where the
reviewer and the editor both find it.

**Observed**:

- Step 4: "Review Discussions" reads "No Items".
- Step 5: the window stays open with

  ```
  Errors occurred processing this form
  A selected participant is not assigned to this stage.
  ```

- Step 6: the question is saved, but on the External Review.
- Step 7: the editor's list at Internal Review does not have it.
  "External Review" reads "The External Review stage has not yet been
  initiated." and shows no discussions.
- Step 8: the page now lists "Chapter order ir1229b".

The reviewer does not see the question of step 6 in either list because
they unticked themselves: a discussion is shown only to the people ticked
in it and to managers. That part is not this fault.

Step 6 needs two editors, since a discussion needs two people. On a book
with one editor the reviewer cannot save a question at all.

Control: a reviewer of the External Review finds the editor's discussion
on the same page and can answer it.

## Cause

The "Download & Review" page, pkp-lib
`templates/reviewer/review/step3.tpl` (line 63), asks for the discussions
of a hard-coded stage, whichever stage the review belongs to:

```smarty
component="grid.queries.QueriesGridHandler" op="fetchGrid" submissionId=$submission->getId() stageId=$smarty.const.WORKFLOW_STAGE_ID_EXTERNAL_REVIEW
```

`QueriesGridHandler` takes the stage from that address, for the list and
for what "Add discussion" saves. The refusal in step 5 follows from it:
`QueryForm::validate()` looks for the reviewer's review on the External
Review and finds none.

`pkp/pkp-lib#2976` brought the list to the reviewer's pages with the
External Review hard-coded in both `step3.tpl` and `reviewCompleted.tpl`.
That is right for a journal, which has one review stage, and never worked
for a press's Internal Review. `pkp/pkp-lib#6120` reported in 2020 that
the reviewer "is only (and always) able to create discussions related to
external review, not internal review". Its fix
([f360de770b](https://github.com/pkp/pkp-lib/commit/f360de770bca0d7a567af27a2287750b6c5dbe2e))
put the review's own stage in `reviewCompleted.tpl` and missed
`step3.tpl`.

Reach:

- No other template of OMP 3.5 or its pkp-lib hard-codes a review stage
  (code).
- The wrong list shows the reviewer nothing that is not theirs: it holds
  only External Review discussions they are ticked in (code).
- A question saved as in step 6 reaches the ticked editors by email. On
  the site they find it once the book is sent to External Review, where
  "Review Discussions" lists it. On a book that never goes there, no
  page lists it (code).

## Proposed fix

Ask for the review's own stage in `step3.tpl`
([diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/internal-reviewer-sees-external-discussions/fix-stable-3_5_0.diff)):

```diff
-stageId=$smarty.const.WORKFLOW_STAGE_ID_EXTERNAL_REVIEW
+stageId=$reviewAssignment->getStageId()
```

`reviewCompleted.tpl` and the two file lists of `step3.tpl` itself use
the same expression, and the form already gives the template
`$reviewAssignment`.

Tried on 3.5: on OMP, step 4 lists the editor's discussion and the
reviewer's answer is saved; step 5 saves at the first "OK", and both
sides see the question on Internal Review. An External Review reviewer on
OMP and a reviewer on OJS, which shares the template, find and answer
their discussion the same with and without the fix.

**Alternatives**:

- Have `QueriesGridHandler` work out the stage from the reviewer's
  assignment: it would override the stage every other page passes, and a
  person can review both stages of one book.

**What goes with it**:

- No data repair is proposed. Questions already saved on the External
  Review stay there, and the editors have their text by email. If the
  team wants them moved, they are the External Review discussions started
  by a reviewer whose only review of the book is internal.
- 3.4 and 3.3 need the same change of value; the diff does not apply as
  it stands, because the rest of the line is written differently there.
- Test: an end-to-end scenario in which an Internal Review reviewer finds
  and answers the editor's discussion before submitting the review.

Not cured by it: the link in the discussion's email ("Reply to this
comment at #6") leads a reviewer to "The current role does not have
access to this operation.", a separate fault
([U05 A16](https://github.com/pkp/e2e/blob/main/docs/specs/U05-notifications-center-and-email-preferences.md#a16)).

Small: one value in one template, with nothing to repair.

## Evidence

- Kept script:
  [`shared/playwright/checks/issues/internal-reviewer-sees-external-discussions/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/internal-reviewer-sees-external-discussions/walk.js)
  (helpers in `lib.js` beside it). After
  `PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature <f> --dataset <n> --apps omp --reset`:
  `PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=<f> PROBE_AGENT=<id> node bin/probe.js omp shared/playwright/checks/issues/internal-reviewer-sees-external-discussions/walk.js`.
  `MODE=nb` (OMP, OJS) is the control: OMP book 16 with `gfavio`, OJS
  submission 12 with `phudson`, the editor `dbarnes`. `MODE=after`, run
  on the install the steps leave, opens the email's link, saves a
  discussion without its writer ticked, and sends the book to External
  Review.
- Walked 2026-12-29 on PostgreSQL, pkp/datasets `c8c71fe3`: 3.5 OMP
  `079b6c4f8` and OJS `1838d13871` (pkp-lib `8b5600c3fc`), `main` OMP
  `b02d83db0` (pkp-lib `df3295ba5e`). The browser's request for the list
  carried `stageId=3` on "Download & Review" and `stageId=2` after
  "Submit Review". MySQL not checked; the value is hard-coded in the
  template.
- The single-editor refusal was walked on book 9, "Enabling Openness",
  with `dbuskins`.
- The reviewer who starts a discussion without ticking themselves was
  walked where the list is the right one, after "Submit Review": the
  editor's Internal Review list has the discussion, the reviewer's does
  not. `QueriesGridHandler::loadData()` filters by participant for
  everyone but managers and administrators.
- The email's link was opened on 3.5 and `main` as `jjanssen`, signed in
  and signed out: the same refusal each time.
- On `main` the reviewer has to accept the review before the editor can
  tick them in the "Add" window, so the walk there accepts first. Step 4
  then lists the discussion, the reviewer's answer is saved, and step 5
  saves at once. [6e26ad949d](https://github.com/pkp/pkp-lib/commit/6e26ad949d8baf81d58e9161925ceeb1c10612aa)
  (2025-11-06) had put the new panel beside the old list, behind a
  feature flag.
- Fix trial on 3.5:
  `PKP_E2E_LINE=stable-3_5_0 node bin/try-fix.js apply shared/playwright/checks/issues/internal-reviewer-sees-external-discussions/fix-stable-3_5_0.diff omp`,
  the steps and `MODE=nb`, `revert`, `MODE=nb` again; on `ojs`,
  `MODE=nb` with the fix in and out.
- Code reads: pkp-lib `stable-3_4_0` `9291a7c93e` and `stable-3_3_0`
  `5dcf8d6e51`, `templates/reviewer/review/step3.tpl` line 61 (the same
  hard-coded stage) and `reviewCompleted.tpl` line 19 (the review's stage);
  OMP `stable-3_4_0` `6647ac79c` and `stable-3_3_0` `a7c77286c` have no
  `step3.tpl` of their own.
- Introduced: `git blame` on line 63 gives
  [46a8f7a40f](https://github.com/pkp/pkp-lib/commit/46a8f7a40fc)
  (2024-05-29), which only rewrote the line's syntax; `git log -S` leads
  through a move within the file (`e3ff0c4ffb`) to `f651abba96`.
- Upstream: `pkp/pkp-lib#10634` (open) asks for discussions before the
  "Download & Review" page on OJS, another matter.
- Not walked: a person who reviews both stages of one book; a book
  accepted from Internal Review without going to External Review (code:
  `hasNotSubmissionStartedStage()` in ui-library's `useSubmission.js`
  keeps the page at "has not yet been initiated" until the stage has a
  round).
