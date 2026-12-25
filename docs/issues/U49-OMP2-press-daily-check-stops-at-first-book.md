# A press's daily check publishes one scheduled book, then fails: others due wait, no Author is told

- **Severity** high
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OMP
  - 3.5: none
  - 3.4: none (code)
  - 3.3: none (code)
- **Introduced** `pkp/pkp-lib#12881` for `pkp/pkp-lib#12799` · [d52aa4c84b](https://github.com/pkp/pkp-lib/commit/d52aa4c84b740ec537b13141f88401e8d2e4cdc4) · 2026-06-09, merged 2026-06-29 · Erik Hanson (ewhanson)
- **Upstream** none found (2026-12-25)
- **Tracked in** spec U49 [OMP2](https://github.com/pkp/e2e/blob/main/docs/specs/U49-publish-schedule-and-versions.md#omp2)
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A press schedules its books by date, and once a day a check should
publish every book whose date has come. When cron runs that check, it
ends in a PHP error right after the first book. That book is live. Every
other book due still reads "Status: Scheduled", and its catalog page
answers "404 Not Found". The next day's check publishes one more and
fails again.

Every book the failing check publishes, even when it was the only one
due, goes live without the "Publication Published" email and the task
notice its Author should get. No screen says that the check failed. A
Press Manager who notices can publish a waiting book by hand.

In a new installation there is no cron, and a page someone opens sets
the check off. If that page belongs to the press, any of them, the check
works. If it is the site's address with no press in it, the check fails
the same way.

## Impact

- **Lost**: the publication date of every book due but the first, by a
  day for each book ahead of it. The Author's email and task notice,
  which no control sends afterwards; on some servers the Author is still
  told (Cause, the order of the listeners).
- **Who**: Press Managers who schedule books by date, their Authors and
  readers, on sites that run scheduled tasks from cron. No released
  version has the fault, only `main`, which will be 3.6. PKP plans to
  remove the built-in runner before then (`pkp/pkp-lib#13320`), which
  leaves cron for every press.
- **Way round**: "Unschedule", then "Publish", on each waiting book.
  This also sends the Author the email and the notice.

High: on a site that uses cron, every due book but the first misses its
date, the Authors go untold, and nothing on screen says so. The way
round alone would make it medium, but it only helps someone who checks
the catalog on the day.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OMP `main`, "Public Knowledge Press". The
  steps use book 4, "How Canadians Communicate: Contexts of Canadian
  Popular Culture" (Production, Author `bbeaty`), and book 7,
  "Accessible Elements: Teaching Science Online and at a Distance"
  (Copyediting, Author `dkennepohl`).
- Access to `config.inc.php` and a command line in the OMP folder. The
  steps change the site's time zone so that a future date arrives at
  once. Without that, type tomorrow's date and run step 7 the next day.
- A mail catcher, such as Mailpit, at the SMTP server and port that the
  `[email]` section of `config.inc.php` names. Step 9 reads the Authors'
  mail there.

Scheduling two books:

1. In `config.inc.php`, set `time_zone = "Etc/GMT+12"` (12 hours behind
   UTC).
2. Sign in as `dbarnes` and open book 7
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=7`).
   Press "Send To Production", then "Continue" through the steps to
   "Record Decision".
3. Open book 4 (the same address with `4`), then "Publication" ›
   "Catalog Entry". In "Date Published" type the day after today's date
   in that time zone (YYYY-MM-DD), and press "Save".
4. Open "Title & Abstract", press "Publish", and press "Publish" again
   in the "Schedule For Publication" window. The head reads "Status:
   Scheduled".
5. Repeat steps 3 and 4 for book 7, with the same date.

The date arrives:

6. In `config.inc.php`, set `time_zone = "Pacific/Kiritimati"` (14 hours
   ahead of UTC, so the date typed has come).
7. In the OMP folder, run the daily check:

   ```
   php lib/pkp/tools/scheduler.php test --name='PKP\task\PublishSubmissions'
   ```

8. Open both books again and read "Status". Signed out, open
   `/index.php/publicknowledge/en/catalog/book/4` and `…/book/7`.
9. Read the mail of `bbeaty` and `dkennepohl`. Sign in as each and press
   "Tasks" in the page header.
10. Repeat steps 7 to 9.

**Expected**: after step 7 both books read "Status: Published" and both
catalog pages open. Each Author has the "Publication Published" email
and one entry under "Tasks", which says that a new version of their
submission was published.

**Observed**: step 7 ends with exit code 255:

```
Running [PKP\task\PublishSubmissions] … FAIL
PHP Fatal error:  Uncaught Error: Call to a member function getId() on null in
lib/pkp/classes/notification/managerDelegate/PendingRevisionsNotificationManager.php:153
```

Book 7 reads "Status: Published" and its catalog page opens. Book 4
still reads "Status: Scheduled", and its page answers 404 Not Found.
The second run publishes book 4 and ends in the same error. After both
runs, neither Author has the "Publication Published" email, and "Tasks"
reads "No Items" for each.

Cron's own command, `scheduler.php run`, leaves the same result at
midnight UTC. It prints "DONE" beside the task and writes the error to
the error output, so a crontab that keeps only the normal output shows
nothing wrong.

As a control, a book published on screen by `dbarnes` gives its Author
both the email and the task notice.

## Cause

Clearing the Author's "revisions requested" task reads the press from
the web request, and a scheduled task has no web request.

`PendingRevisionsNotificationManager::updateNotification()`
([lines 148–160](https://github.com/pkp/pkp-lib/blob/d08e06d6ca17c3b35470fb7dcd8e9491767ccbfa/classes/notification/managerDelegate/PendingRevisionsNotificationManager.php#L148-L160))
calls `$request->getContext()->getId()`. From the command line, or from
a site address outside any press, `getContext()` returns null. The
submission, whose id the method receives, knows its own press.

The line is old and was harmless while only editors recorded decisions.
d52aa4c84b added the listener `ApplyDoneWorkflowStage`, which moves a
submission to the Done stage when its first Version of Record is
published, by recording a `MOVE_TO_DONE` decision.
`Repo::decision()->add()` then calls `updateNotifications()`, which
reaches the method above for each review stage. Since then the daily
check records a decision too:

`PublishSubmissions::executeActions()` → `Repo::publication()->publish()`
→ event `PublicationPublished` → `ApplyDoneWorkflowStage::handle()` →
`Repo::decision()->add()` → `updateNotifications()` →
`PendingRevisionsNotificationManager::updateNotification()`.

By then the book is stored as published and in Done. What the error
skips, and whether it matters:

- **The other books due**, on this press and on every later press of the
  site: `PublishSubmissions` walks all presses in one loop (code).
- **`NotifyAuthorOnPublication`**, the listener that sends the Author's
  email and task notice. It runs on the same event, after
  `ApplyDoneWorkflowStage` on the install tested. This is the loss that
  matters for the book that did go live.
- `UpdateSubmissionInSearchIndex`, also later on the same event. With
  the default search engine nothing is lost: the book was indexed when
  it was scheduled, and the search checks the status itself, so it found
  both books. OpenSearch keeps the status in its index, so there the
  book would stay out of the search until it is indexed again (code).
- The rest of OMP's own `Repository::publish()`: the publication
  formats' tombstones for OAI-PMH and the "approve submission" notice.
  Both were already brought up to date when the book was scheduled, so
  nothing is left wrong (code).
- `SendSubmissionToOrcid`, which does nothing on OMP
  (`canDepositSubmission()` returns false), and the event
  `MetadataChanged`, which nothing on `main` listens to (code).
- The task's report email to the site's contact, which
  `ScheduledTask::execute()` sends only after the task returns (code).

`AssignDOIs` listens to the same event too, but it also ran when the
book was scheduled, so no DOI is missed (code).

Laravel lists the listener files unsorted, so their order can differ
between servers. Where `NotifyAuthorOnPublication` comes before
`ApplyDoneWorkflowStage`, the Author is told and only the other books
wait (code).

Reach:

- A book with no Author among its participants does not fail:
  `updateNotification()` returns early without user ids (code). Nor does
  a version that is not a Version of Record, or a book already in Done:
  no decision is recorded (code).
- `EditorDecisionNotificationManager::updateNotification()` reads the
  request's press in the same way. `MOVE_TO_DONE` does not reach it, so
  it fails nowhere today (code).
- OJS and OPS do not schedule this task. The class ships with all three
  apps, in pkp-lib, but only OMP's `Scheduler.php` registers it (code).
  OPS decisions update no review notices, so scheduling the task there
  would not meet this fault (code).

## Proposed fix

Take the press from the submission in both notification managers:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/press-daily-check-stops-at-first-book/fix.diff).

```diff
         $expectedStageId = $stageData['id'];
+        // The submission's own context: a scheduled task runs without a request context.
+        $contextId = Repo::submission()->get($submissionId)->getData('contextId');
 ...
         if ($removeNotifications) {
-            $context = $request->getContext();
             Notification::withAssoc(Application::ASSOC_TYPE_SUBMISSION, $submissionId)
                 ->withUserId($userId)
                 ->withType($this->getNotificationType())
-                ->withContextId($context->getId())
+                ->withContextId($contextId)
                 ->delete();
```

The other uses in the method, and the two in
`EditorDecisionNotificationManager`, change the same way. The sibling
managers `PKPEditingProductionStatusNotificationManager` and
`PKPApproveSubmissionNotificationManager` already read
`$submission->getData('contextId')`. The fix belongs here rather than in
the task or the listener, because it covers every decision recorded
outside a press's own pages.

Tried on `main`. With the fix, one run of step 7 publishes both books,
and both Authors get the email, with a working link, and the task
notice. A book dated 30 days ahead stays "Scheduled" after the check. On
OJS and OMP, "Request Revisions" still gives the Author the revisions
task and "Accept Submission" still removes it. These read the same
without the fix.

**Alternatives**:

- Catch the error around each book in `PublishSubmissions`. The other
  books would go live, but the Authors would still not be told, and the
  error would be hidden. It could be added as a second safeguard, so
  that one bad book never holds back the rest.
- Skip `updateNotifications()` for `MOVE_TO_DONE`. An open revisions
  task would then stay with the Author after publication.

**What goes with it**:

- No data repair. Books still waiting are published by the first check
  after the fix. Authors of books already published by the failing check
  are not told afterwards; only "Unpublish" and "Publish" again would
  send the email and the notice (code). A site on OpenSearch rebuilds its
  index once, with `tools/rebuildSearchIndex.php` (code).
- A new version scheduled beside a published one is still passed over by
  the check. That is a separate fault with its own cause, the task
  looking only at submissions whose own status is "Scheduled" (spec U49
  [OMP3](https://github.com/pkp/e2e/blob/main/docs/specs/U49-publish-schedule-and-versions.md#omp3)).
- A test: a unit test that calls `updateNotification()` of both managers
  with a request that has no context. The e2e scenario is planned in
  spec U49: two books due, one run of the check, both "Published" and
  both Authors told.

Small: the same replacement in two files of one folder, following their
siblings, and a test.

## Evidence

- Kept script, which takes the Steps:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/press-daily-check-stops-at-first-book/walk.js),
  with helpers in [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/press-daily-check-stops-at-first-book/lib.js).
  Run on a freshly reset dataset fleet:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js omp shared/playwright/checks/issues/press-daily-check-stops-at-first-book/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5).
- The other walks (cron's own command, the built-in runner, the way
  round, the fix's neighbours) are `MODE=` values, listed in the header
  of walk.js.
- Fix trial
  (`node bin/try-fix.js apply shared/playwright/checks/issues/press-daily-check-stops-at-first-book/fix.diff ojs omp`,
  then `revert`): with the fix in, the walk on OMP shows the Steps'
  Expected; `MODE=nb` on OJS and OMP reads the same with it in and out.
- Walked on 2026-12-25 on PHP 8.3 and PostgreSQL, datasets pkp/datasets
  001353c (2026-12-24). On 3.5, one run of step 7 publishes both books
  with no error; 3.5 has no author notice to send.
- Branch tips: OMP main
  [fdaa061ad7](https://github.com/pkp/omp/commit/fdaa061ad79683b141a7e16f735e8cd980185aca)
  with pkp-lib [d08e06d6ca](https://github.com/pkp/pkp-lib/commit/d08e06d6ca17c3b35470fb7dcd8e9491767ccbfa);
  OJS main
  [72ce089930](https://github.com/pkp/ojs/commit/72ce089930e3ee3ac0f46334db391f4a8baca458)
  with pkp-lib [63c92db834](https://github.com/pkp/pkp-lib/commit/63c92db834f289bd52ff6bb4b2e995345e630beb)
  (the neighbour check); OMP stable-3_5_0
  [2b54ca0344](https://github.com/pkp/omp/commit/2b54ca03444851c0bf811772ad1d238d88660a21)
  with pkp-lib [f8d3de8bd3](https://github.com/pkp/pkp-lib/commit/f8d3de8bd37a7c08c86d54927791d0aeed4f1dcd);
  OMP stable-3_4_0
  [3a0c0b1919](https://github.com/pkp/omp/commit/3a0c0b1919404ea37dbfc5790e2164855346ffb6)
  with pkp-lib [02ad930c96](https://github.com/pkp/pkp-lib/commit/02ad930c96507c11b65dcf0e5e412fa31f735bc6);
  OMP stable-3_3_0
  [09af213a7b](https://github.com/pkp/omp/commit/09af213a7bd6877ff5b721821553e4a5de049a05)
  with pkp-lib [d37257454f](https://github.com/pkp/pkp-lib/commit/d37257454f1656ee2fdf17bf56ac6092fa8aabdd).
- Code reads. 3.5, 3.4 and 3.3 have the same daily task
  (`PublishSubmissions`, in OMP's `Scheduler.php` or
  `registry/scheduledTasks.xml`), but no `ApplyDoneWorkflowStage` and no
  commit naming `pkp/pkp-lib#12799`: publishing records no decision, so
  the task never reaches the notification manager. The manager has read
  the request's context since at least 886f4103e8 (2013); d52aa4c84b did
  not touch it.
- The author notice at publication came after the fault, on 2026-07-03
  (`pkp/pkp-lib#12987`), so no check run from cron on `main` has ever
  sent it.
- Not driven: a site with several presses, a book without an Author, DOIs
  assigned at publication, the OAI-PMH feed, OpenSearch, a server with
  another listener order, a crontab itself (its command was run by hand
  in the due minute), MySQL (the fault does not depend on the database).
