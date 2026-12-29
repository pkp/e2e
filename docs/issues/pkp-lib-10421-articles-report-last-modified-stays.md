# The Articles Report's "Last modified" stays at an old date while a submission is reviewed, revised and accepted

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: OJS, OMP (code)
  - 3.3: OJS, OMP (code)
- **Introduced** `pkp/pkp-lib#5155` for `pkp/pkp-lib#4168` · [577e867403](https://github.com/pkp/pkp-lib/commit/577e86740312f92c7784536b2db55bd5f4609692) · 2019-10-14 · Nate Wright (NateWr); in OMP the column was wrong from the day it was added, on `main` and, by a backport, on 3.3: `pkp/omp#1204` for `pkp/pkp-lib#7635` · [4bcffefa43](https://github.com/pkp/omp/commit/4bcffefa434cf4f47ac7d497508d482505a49f62) · 2022-10-09 · Jonas Raoni Soares da Silva (jonasraoni)
- **Upstream** pkp/pkp-lib#10421 (open), this report's origin, reported on OJS 3.3; no pull request names it
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10421`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor downloads the "Articles Report" (a press the "Monograph
Report") to see when each submission was last worked on. "Last modified"
does not say so: a submitted review, an uploaded file and an editorial
decision leave it at an old date, usually the day the submission came
in. In 3.1.2 each of these moved the date in a journal's report; since
3.2 none does.

Work that is moving looks stalled, and nothing in the file shows that
the date is wrong. The "Activity Log" of each submission has the right
dates.

Any submission is affected as soon as it is worked on, with no setting
involved. A row is right only when the last thing done was one of the
few actions that still set the date, such as unassigning a reviewer.

## Impact

- **Lost:** a correct "Last modified" date, and any figure a journal
  computes from it, such as days without activity. The same old date is
  in the REST API's `lastModified`. The submissions themselves are not
  affected.
- **Who:** managers and editors who use the report to follow their
  submissions, on every journal and press.
- **Way round:** open the submissions' "Activity Log" one by one. An API
  client can read `dateLastActivity` instead; since 3.4 that date can
  miss the latest decision.

Medium: one column of a secondary output is wrong, without a sign of it,
and the right date can be found on screen.

## Steps to reproduce

Preconditions: PKP's default test dataset for `main`, context
`publicknowledge`. The dataset must have been built on an earlier day,
so that the old dates stand out.

| | OJS | OMP |
|---|---|---|
| Report | "Articles Report" | "Monograph Report" |
| Submission | 12, "Sodium butyrate improves growth performance of weaned piglets during the first period after weaning" | 2, "The West and Beyond: New Perspectives on an Imagined Region" |
| Its reviewer | `jjanssen` | `alzacharia` |
| Submission to decline | 4, "Computer Skill Requirements for New and Existing Teachers: Implications for Policy and Practice" | 3, "The Political Economy of Workplace Injury in Canada" |

Review, file and acceptance:

1. Sign in as `dbarnes`, open "Statistics" › "Reports" and press
   "Articles Report". In the file, note "Last modified" in the row of
   submission 12.
2. Sign in as `jjanssen` and open
   `/index.php/publicknowledge/en/reviewer/submission/12`. Accept the
   review, go on to step 3, type a comment, choose a recommendation (OJS
   only), press "Submit Review" and confirm with "OK".
3. Sign in as `dbarnes` and open submission 12. Press "Upload" at
   "Revisions Uploaded", choose "Article Text" (OMP "Book Manuscript"),
   add a PDF, then "Continue", "Continue" and "Complete".
4. Press "Accept Submission", go through its pages with "Continue" and
   press "Record Decision".
5. Download the report again.

Decline:

6. In the same browser open
   `/index.php/publicknowledge/api/v1/submissions/4` and note
   `"dateLastActivity"`, the date the fix below prints.
7. Open submission 4, press "Decline Submission", then "Record
   Decision".
8. Open the address of step 6 again, then download the report again.

**Expected:** in step 5 "Last modified" of submission 12 is the time of
the acceptance. In step 8 `"dateLastActivity"` and "Last modified" of
submission 4 are the time of the decline.

**Observed:** the "Status" column follows, "Last modified" does not. On
OJS, with the review submitted at 02:14:33, the file uploaded at
02:14:45, the acceptance at 02:14:59 and, in a separate run, the decline
at about 02:18:30, all on 2026-12-29 (UTC):

```
              Status        Date submitted        Last modified
12, step 1    Review        2026-12-28 05:44:48   2026-12-28 05:44:48
12, step 5    Copyediting   2026-12-28 05:44:48   2026-12-28 05:44:48
4,  step 8    Declined      2026-12-28 05:38:52   2026-12-28 05:38:52
```

In step 8 the API still gives submission 4's `"dateLastActivity"` as
"2026-12-28 05:38:52", the value of step 6.

OMP shows the same: submission 2 stays at 2026-12-28 05:29:10 and
submission 3 at 2026-12-28 05:30:19, its `"dateLastActivity"` at
"2026-12-28 05:30:20".

Control: "Unassign Reviewer" on Julie Janssen's row of submission 20
(OMP: Al Zacharia's, submission 16) moves that submission's "Last
modified" to the time of the unassignment.

## Cause

A submission has two dates, and the report prints the one that no longer
follows the work: `lastModified`, in OJS's `ArticleReportPlugin` (line
215) and OMP's `monographReport\Report` (line 177).

- `dateLastActivity` is set each time an entry is added to the
  submission's activity log, by `PKP\log\event\Repository::add()`, which
  calls `stampLastActivity()`.
- `lastModified` is set by `PKP\submission\Repository::add()` and
  `edit()` and by the callers of `stampModified()`. In the workflow these
  are the submission wizard, the reviewer grid's `ClearReviewForm`
  (unassign and cancel) and `ReinstateReviewerForm`, and OJS `main`'s
  publishing, unpublishing and deleting of a version. The Crossref
  plugin's citation handler, the native XML import and OMP's CSV import
  set it too. No review, file upload or decision does.

When the column came into the "Articles Report" (`pkp/pkp-lib#2820`,
3.1.2), the activity log set `lastModified`, so the column was right.
Commit 577e867403 introduced `dateLastActivity` for the dashboard's
inactivity filter and made the log set that date instead. The report was
not changed with it. The discussion in `pkp/pkp-lib#4168` describes the
two dates as `lastModified` "when the submission object itself was last
changed" and `dateLastActivity` "when any related object is changed".

Some decisions also lose the activity date.
`PKP\decision\Repository::add()` reads the submission and logs the
decision; the log sets `dateLastActivity` on a copy of its own. Then
`PKP\decision\DecisionType::runAdditionalActions()` saves the copy read
first, which writes the earlier date back.

- It happens to decisions that give the submission a new stage or
  status, such as "Decline Submission" and "Accept Submission".
- "Request Revisions" and "Resubmit" change neither, save nothing there
  and keep the date.
- An acceptance that emails the reviewers gets its date back: that email
  is logged after the save. Step 4 is such a case.

This part came with
[13653090ce](https://github.com/pkp/pkp-lib/commit/13653090ce48072081ca249544e3ec468b53ddee)
(`pkp/pkp-lib#8941` for `pkp/pkp-lib#8933`, 3.4). Until then the logging
call received the decision's own submission object and set the date on
it, so the later save kept it.

Reach:

- The REST API's `lastModified` of a submission and
  `orderBy=lastModified` hold the same old date, on OPS too, which has no
  such report (value seen on the three apps, ordering read in the
  code). `submission.json` still describes the field as "The last time a
  modification was made to this submission or any of its associated
  objects."
- The date a decision loses is also what the dashboard's "Days" column,
  its inactivity filter and the editorial reminder email count from
  (code). The loss was seen on the three apps after "Decline
  Submission".
- Contributor changes add no log entry and set neither date:
  [pkp-lib-13074](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-13074-contributor-edit-keeps-last-modified.md),
  a separate fault.

## Proposed fix

Recommended, tried on `main`: print the last activity in the report, and
keep the activity date when a decision is recorded.

```diff
 // OJS plugins/reports/articles/ArticleReportPlugin.php
-                'lastModified' => $submission->getData('lastModified'),
+                'lastModified' => max($submission->getData('dateLastActivity'), $submission->getData('lastModified')),

 // OMP plugins/reports/monographReport/Report.php
-            __('submission.lastModified') => fn () => $this->submission->getData('lastModified'),
+            __('submission.lastModified') => fn () => max($this->submission->getData('dateLastActivity'), $this->submission->getData('lastModified')),

 // lib/pkp/classes/decision/Repository.php, add()
         Repo::eventLog()->add($eventLog);
+        $submission->stampLastActivity();
```

The diffs, one per app root:
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/articles-report-last-modified-stays/fix-ojs.diff),
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/articles-report-last-modified-stays/fix-omp.diff),
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/articles-report-last-modified-stays/fix-ops.diff)
(the pkp-lib part alone).

This keeps the two dates apart, as `pkp/pkp-lib#4168` made them, and
corrects the report for past work too, because the activity date is
already stored. `max()` covers a submission with no activity date, since
the column can be empty.

With the fix, steps 5 and 8 show the time of the acceptance and of the
decline on OJS and OMP, and on OPS a decline moves `dateLastActivity`.
Nothing else changed: the report's other columns are the same for every
submission, and no date became earlier. After a file was uploaded to a
published article or book, the item's OAI-PMH datestamp and
`lastModified` stayed as they were, with the fix and without it.

**Alternatives**

- Set `lastModified` as well wherever work is done: for every logged
  event, in `log\event\Repository::add()` as 3.1.2 did, or case by case,
  as a maintainer suggests in `pkp/pkp-lib#10421`. The first form needs
  the same stamp in `decision\Repository::add()`, or a decline writes the
  old `lastModified` back too. This would also correct the API's
  `lastModified`. But the OAI-PMH datestamps read that date, so harvesters
  would fetch a published item again after every logged event. The
  comments in OJS's `publish()` set out to avoid such false changes.
  Past submissions would keep their old dates until the next event. Not
  tried.
- A second column, "Last activity", beside the present one: it leaves
  the misleading column in place, and it changes the file's layout for
  anyone who processes it.

**What goes with it**

- The team's word on the meaning of the column: with the fix it counts
  every logged event, automatic review reminders included.
- A point for the team: by the definition in `pkp/pkp-lib#4168` a
  decision, which changes the submission's own stage or status, should
  move `lastModified` too. The fix leaves that as it is.
- The description of `lastModified` in `submission.json`, reworded to
  say that reviews, files and decisions do not move it, and to point to
  `dateLastActivity`.
- No data repair. A submission whose latest event was a decision that
  lost its date shows the date of the event before it, until something
  else is logged.
- Backport: on `stable-3_5_0` the diffs apply as they stand (dry run, not
  walked). 3.4 needs the same three changes. On 3.3 decisions keep the
  activity date, so only the report's line changes.
- Guard: a unit test that `Decision\Repository::add()` leaves
  `dateLastActivity` at the time of a decline, and an e2e check that the
  report's "Last modified" moves after a review is submitted.

Medium: three one-line changes, but in three repositories, with a test
and the team's word on what the column means.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/articles-report-last-modified-stays/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/articles-report-last-modified-stays/lib.js),
  run with
  `node bin/probe.js all shared/playwright/checks/issues/articles-report-last-modified-stays/walk.js`
  for steps 1 to 5 and the control. `MODE=decline` in front runs steps 6
  to 8 and `MODE=nb` the neighbour check, each on a freshly loaded dataset.
  On OPS the script declines preprint 1 and reads the API's two dates.
- Installs loaded from PKP's default test dataset (pkp/datasets
  c8c71fe3, 2026-12-28), PostgreSQL, PHP 8.3. MySQL not checked; the
  dates are plain columns.
- Tips walked: `main` OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433,
  pkp-lib df3295ba5e; `stable-3_5_0` OJS 1838d13871, OMP 079b6c4f8, OPS
  807f78b9f5, pkp-lib 8b5600c3fc. 3.5 showed the same.
- Fix trial on `main`: the untouched dataset's report, downloaded with
  the fix and without it, compared cell by cell: only "Last modified"
  differs, in 13 of OJS's 20 rows and 17 of OMP's 18. The comment the
  OJS and OMP diffs add was reworded after the trial.
- 3.4 (code): OJS de05379a4d `ArticleReportPlugin.php` line 197 and OMP
  6647ac79c `monographReport/Report.php` line 183 print `lastModified`;
  pkp-lib 9291a7c93e `log/event/Repository.php` line 127 calls
  `stampLastActivity()` on its own copy, and `decision/Repository.php`
  logs the decision before `runAdditionalActions()`.
- 3.3 (code): OJS 6cf2a862e6 `ArticleReportPlugin.inc.php` line 168 and
  OMP a7c77286c `MonographReport.inc.php` line 218 (the column came with
  the 3.3 backport of `pkp/pkp-lib#7635`, a28fc13ba); pkp-lib 5dcf8d6e51
  `SubmissionLog.inc.php` line 65 calls `stampLastActivity()` on the
  submission it is given.
- Introduced: in `SubmissionLog.inc.php` the tag 3_1_2-4 calls
  `stampModified()` and 3_2_0-0 `stampLastActivity()`. 3.1.2 was read,
  not walked.
- Neighbouring reports with other causes: pkp-lib-12958 (a DOI edit sets
  no date) and
  [U18-A8](https://github.com/pkp/e2e/blob/main/docs/issues/U18-A8-published-item-not-moved-up-feeds.md)
  (publishing does not set `lastModified` on OMP and OPS).
- Not driven: the dashboard's "Days" column and inactivity filter and
  the editorial reminder after a decision (code), `orderBy=lastModified`,
  and the other decisions.
