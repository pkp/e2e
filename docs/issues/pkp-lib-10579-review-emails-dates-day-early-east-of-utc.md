# With the site's time zone set east of UTC, emails to reviewers give deadlines one day early

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: OJS, OMP (code)
  - 3.3: none (code)
- **Introduced** `pkp/pkp-lib#9303` · [22c03902e1](https://github.com/pkp/pkp-lib/commit/22c03902e1404e8c0bf8766d25d069fa6d9151d5) · 2024-09-06 · Alec Smecher (asmecher); on 3.4 as [d6b045eb39](https://github.com/pkp/pkp-lib/commit/d6b045eb39e2a782bfc0150d8f1e8f4addabc879) (`pkp/pkp-lib#10352`)
- **Upstream** pkp/pkp-lib#10579 (open), this report's origin; fix in PR pkp/pkp-lib#10580 (open), not yet in main
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#10579`
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a journal or press whose `time_zone` setting names a zone east of
UTC, such as "Europe/Paris" or "Asia/Tokyo", the emails about a review
give its due dates one day early. An editor who asks for a review by 20
January sends a request that says 19 January. The message about changed
dates and the reminder are wrong in the same way.

Nobody is told, and the reviewer's own page shows the right dates, so
the email and the site disagree. A reviewer who goes by the email
believes they have a day less than the editor gave them. The editor can
type the right date in the request, whose window shows a placeholder
there and not the wrong date, and in a reminder sent by hand.

The setting is what counts, not where the server or the journal is. The
install page asks for it with UTC already chosen, and a site left at UTC
is not affected.

## Impact

- **Lost**: a correct deadline in the emails.
- **Who**: the reviewers of every journal and press with `time_zone` set
  east of UTC, in every email that states a due date.
- **Way round**: only by hand, message by message, and an editor who has
  not noticed the fault has no reason to do it. The message about
  changed dates and the automatic reminders are sent without being shown
  to anyone.

Medium: the emailed deadline is wrong, silently, on every site set east
of UTC, but it errs by one day on the early side and the site shows the
right one.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` (journal `publicknowledge`).
- The site's time zone is "Europe/Paris": `time_zone = "Europe/Paris"`
  under `[general]` in `config.inc.php`. The dataset has "UTC".

The request:

1. Sign in as `dbarnes` and open submission 12, "Sodium butyrate
   improves growth performance of weaned piglets during the first period
   after weaning" (Review, round 1).
2. Under "Reviewers", press "Add Reviewer", search for "McCrae" and
   press "Select Reviewer" on Aisla McCrae. Note the "Response Due Date"
   and the "Review Due Date" the form proposes.
3. Press "Add Reviewer" and read the email Aisla McCrae receives.
4. Sign in as `amccrae` and open the request. Read "Response Due Date"
   and "Review Due Date" on the page.

The change and the reminder:

5. As `dbarnes`, on Julie Janssen's row of the same submission, open
   "More Actions" › "Edit". Note the "Review Due Date", choose a past
   day as "Response Due Date" ("Send Reminder" appears only on an
   overdue row), and press "OK". Read the email Julie Janssen receives.
6. Press "Send Reminder" on her row. Read "Review Due Date" and the
   message in the window, press "Send Reminder", and read the email.

[On a press: submission 17, "Open Development: Networked Innovations in
International Development" (Internal Review, round 1), with the same
people.]

**Expected**: the emails and the reminder window give the days shown in
the "Add Reviewer" and "Edit" windows.

**Observed**: each gives the day before. In the walk of 23 December
2026:

| Where | Day set | Day given |
|---|---|---|
| "Invitation to review" (a press: "Manuscript Review Request"), both dates | 2027-01-20 | 2027-01-19 |
| "Your review assignment has been changed for …", "Accept or Decline By" | 2026-12-20 | 2026-12-19 |
| the same email, "Submit Review By" | 2027-01-19 | 2027-01-18 |
| "Send Reminder" window, "Review Due Date" and the message | 2027-01-19 | 2027-01-18 |
| "A reminder to please complete your review" | 2027-01-19 | 2027-01-18 |

The reviewer's page in step 4 shows 2027-01-20 for both dates. No error
is shown and no request fails.

## Cause

`ReviewAssignmentEmailVariable::formatDate()` (pkp-lib,
`classes/mail/variables/`) fills the review dates of every email. It
turns the stored date into a Unix timestamp with `strtotime()`, which
reads it in PHP's default zone, the site's
(`PKPApplication::initializeTimeZone()` sets it from `time_zone`).

It then builds `new \Carbon\Carbon($time)` (line 94). Given a number,
Carbon makes a date in UTC, not in PHP's default zone, and
`translatedFormat()` prints that UTC day. A due date is stored as
midnight, so in every zone ahead of UTC it is still the day before in
UTC.

The line was `date($format, $time)`, which prints in the site's zone,
until `pkp/pkp-lib#9303` replaced it so that month names follow the
email's language.

Reach (read in the code unless marked):

- `{$reviewDueDate}` and `{$responseDueDate}`: the default texts of the
  first and later review requests, the resent request, the changed
  assignment, the manual and automatic reminders, and the email that
  tells editors a reviewer accepted. The request, the changed assignment
  and the manual reminder were walked.
- `{$reviewAssignedDate}`, which no default text uses, holds a clock
  time. East of UTC it is a day early only for a request made in the
  first hours after midnight. West of UTC it is a day late for one made
  in the evening.
- The "Send Reminder" window takes its "Review Due Date" from the same
  method (walked).
- The same commit made the same mistake in two other places, which show
  other symptoms and are not covered by the fix below.
  - `FileDateGridColumn`, the date in the file lists of the older
    windows. It is a day off for a file changed within the zone's offset
    of midnight, a day late west of UTC and a day early east of it (seen
    on `main` with "America/Vancouver", "America/Sao_Paulo" and
    "Pacific/Auckland").
  - `PKPTemplateManager::smartyDateFormat()`, the templates'
    `date_format`, when it is handed a timestamp and not a date string:
    - The "Add Reviewer" and "Resend Review Request" windows
      (`HasReviewDueDate::getDueDates()`, the last second of the day).
      West of UTC they propose due dates one day late, at any hour. Seen
      in both windows on `main` with "America/Vancouver" and
      "America/Sao_Paulo".
    - The release date in the Plugin Gallery's plugin window
      (`viewPlugin.tpl`), a day early east of UTC.
    - On a press, the book and chapter pages (`monograph_full.tpl` line
      333, `chapter.tpl` line 191), which compare the publication date
      with `$smarty.now`. East of UTC a book published today is headed
      "Forthcoming" in the first hours after midnight.
    - Field 008 of a journal's MARC records, which has
      [its own report](https://github.com/pkp/e2e/blob/main/docs/issues/U19-A15-oai-marc-008-date-percent-signs.md).
- Other changes made the same mistake in the search date filter
  ([its report](https://github.com/pkp/e2e/blob/main/docs/issues/U15-A18-search-date-filter-day-early-east-of-utc.md))
  and in the JATS template plugin's "Received" day in `<pub-history>`
  (OJS, `ArticleFront.php` line 483; read in the code, not driven).

## Proposed fix

Proposed: keep the method as it is and tell Carbon the zone the
timestamp was read in.

```php
return \Carbon\Carbon::createFromTimestamp($time, date_default_timezone_get())->locale($locale)->translatedFormat($format);
```

(diff:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/review-emails-dates-day-early-east-of-utc/fix.diff)).
Every email takes its review dates from this method, so one line covers
them all, and the translated month names of `pkp/pkp-lib#9303` stay. The
same mistake in the statistics chart labels was also fixed by keeping
the site's zone (`pkp/pkp-lib#10813`).

Tried on `main`, OJS and OMP: with "Europe/Paris" every email and the
reminder window give the days set. With "UTC" and "America/Vancouver"
the request email gives the days set both with and without the fix. A
request that holds no review due date keeps the `{$reviewDueDate}`
placeholder in the reminder, as it does now.

**Alternatives**:

- `pkp/pkp-lib#10580` hands Carbon the stored text instead of a
  timestamp. Tried the same way, it also gives the days set. But for a
  request that holds no due date it puts today's date in the reminder,
  because `new Carbon('')` is the current time. The placeholder there
  was a deliberate choice (`pkp/pkp-lib#7592`). With a check that
  returns `null` for an empty `$date`, that change is as good as the one
  above.
- Go back to `date()`. That loses the translated month names.

**What goes with it**:

- No stored data is wrong, and the variables' names and format stay the
  same for templates and plugins.
- The diff applies as it stands to 3.5 and 3.4. Carbon 2, which 3.4
  uses, takes the same call.
- `FileDateGridColumn` can go in the same pull request: it takes the
  same call and nothing else reads its result. Not tried.
- `smartyDateFormat()` is better changed apart, using the same call only
  when the value is an integer. The two COUNTER report templates
  (`plugins/reports/counter/templates/`) print `$smarty.now` through it
  with a literal "Z", so they rely on its UTC time and would need a UTC
  time of their own. Not tried.
- The MARC report's fix hands `date_format` the date string itself, so it
  works with or without that change, in either order. The change alone
  would correct the day in field 008 but not its "%" signs.
- Guard: pkp-lib has no test of the email variables. `values()` needs a
  context variable, the database and a request, so a unit test is
  simpler on `formatDate()`: a small subclass that makes the protected
  method callable, and a mocked `Context` whose
  `getLocalizedDateFormatShort()` returns "Y-m-d". With PHP's zone set
  to Europe/Paris, `2027-01-20 00:00:00` must give `2027-01-20` (today
  it gives `2027-01-19`). An empty string, which is what `values()`
  passes for a missing date, must give `null`; `values()` turns that
  into the placeholder.

Small: one line in one pkp-lib class, tried, plus a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/review-emails-dates-day-early-east-of-utc/walk.js)
  (helpers in `lib.js` beside it). It sets `time_zone` in the install's
  config, takes the Steps on OJS and OMP, and puts the setting back.
  `WALK_MODE=neighbour` runs the fix trial's nearby cases: a request
  sent under "UTC", one sent under "America/Vancouver", and the reminder
  window of a request that holds no review due date. On an install
  loaded from the default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/review-emails-dates-day-early-east-of-utc/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5).
- Walked on `main` and `stable-3_5_0`, OJS and OMP, PHP 8.3 and
  PostgreSQL, each install freshly loaded from pkp/datasets afb4690c
  (2026-12-22), with the same result on all four. The script chooses the
  day three days back in step 5. MySQL not checked; the fault does not
  depend on the database. OPS has no review.
- Fix trial on `main`, OJS and OMP: the Steps and the nearby cases with
  `fix.diff`, the same with the change of `pkp/pkp-lib#10580`
  ([pr-10580.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/review-emails-dates-day-early-east-of-utc/pr-10580.diff)),
  then the nearby cases with neither. Commands:
  `node bin/try-fix.js apply <diff> ojs omp`, the walk,
  `node bin/try-fix.js revert <diff> ojs omp`.
- The request without a review due date was made by SQL (`date_due` set
  to null; the column allows it). The "Add Reviewer" and "Edit" windows
  require the date, so no such request was made on screen, and how many
  installs hold one from older versions is unverified.
- Checked in PHP with each version's own Carbon (3.16.0 on `main` and
  3.5, 2.72.5 on 3.4): for midnight of 31 December 2026,
  `new \Carbon\Carbon(strtotime(…))` gives 30 December under
  Europe/Paris and Asia/Tokyo and 31 December under UTC and
  America/Vancouver; `createFromTimestamp(…, date_default_timezone_get())`
  gives 31 December under all four.
- Tips: `main` OJS feb8569a37, OMP c217900959, lib/pkp 9329705245;
  `stable-3_5_0` OJS b1c1313f99, OMP b753518463, lib/pkp eb51e78f65;
  `stable-3_4_0` OJS 8d2cf9351c, OMP e9f020aaa2, lib/pkp 9730295753;
  `stable-3_3_0` OJS 57a4f64f2a, OMP 09af213a7b, lib/pkp d37257454f.
- Code reads: 3.4, the same `formatDate()` (line 93), used by the same
  emails and by `ReviewReminderForm`. 3.3 has no such class:
  `ReviewReminder.inc.php` and `ReviewReminderForm.inc.php` format the
  due date with `strftime()`, in the site's zone.
- The time zone setting: `InstallForm` asks for it and starts at `UTC`
  (`initData()`), and `config.TEMPLATE.inc.php` holds
  `time_zone = "UTC"`, on `main`, 3.5 and 3.4.
- Same mistake elsewhere on `main`: every `new Carbon(` and
  `Carbon::createFromTimestamp(` call in pkp-lib, OJS, OMP and their
  bundled plugins was read, and every template value that reaches
  `date_format`. A timestamp is read as UTC in
  `ReviewAssignmentEmailVariable`, `FileDateGridColumn`,
  `smartyDateFormat()`, `DatabaseEngine`, `OpenSearchEngine` and
  `ArticleFront`, all named in the Cause, and in the job model's
  `getTimeoutAtAttribute()`, which nothing in the apps reads. The other
  calls (`DateGridCellProvider`, `IssueGridCellProvider`, the
  publication `Repository`, the access key migration) are handed date
  strings and are right. Of the places named in the Cause, only the
  emails, the "Send Reminder" window and the "Add Reviewer" window were
  seen on screen for this report.
- The guard's two cases were run in PHP on copies of the class: today's
  code gives `2027-01-19` and `null`, the fixed code `2027-01-20` and
  `null`.
- Introduced: the blamed line comes from 22c03902e1 on `main` (and so
  3.5) and d6b045eb39 on 3.4, whose first release tag is 3.4.0-8.
- Upstream search (2026-12-23), pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, by the symptom and by the class and method names: only
  the origin issue and its pull request concern this fault.
- Not driven: the automatic reminders, the later and resent requests and
  the editors' email about an accepted review, which use the same
  method; the Plugin Gallery and the press's book and chapter pages.
