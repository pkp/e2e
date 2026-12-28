# A user who turns off announcement emails in one journal gets none from the site's other journals

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; each user checked per journal)
- **Introduced** `pkp/pkp-lib#8116` for `pkp/pkp-lib#7286` · [640018cfbe](https://github.com/pkp/pkp-lib/commit/640018cfbed748456338f03dfc7c3ded72728cb5) · 2022-08-03 · Vitaliy Bezsheiko (Vitaliy-1)
- **Upstream** pkp/pkp-lib#12769 (open), this report's origin; no pull request names it
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12769`; U05 [A20](https://github.com/pkp/e2e/blob/main/docs/specs/U05-notifications-center-and-email-preferences.md#a20), [A4](https://github.com/pkp/e2e/blob/main/docs/specs/U05-notifications-center-and-email-preferences.md#a4)
- **Checked** 2026-12-11, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

## Summary

On a site with two or more journals, a user who ticks "Do not send me
an email for these types of notifications." for new announcements on
one journal's Notifications tab stops getting announcement emails from
every journal they belong to. The other journals' Notifications tabs
still show them subscribed, and nobody is told the email was withheld.

The same goes for the other emails sent to a whole journal at once: an
issue published and an issue made open access (OJS), and the monthly
statistics report to editors. Unticking "Enable these types of
notifications." on one journal also withholds the in-app notice and the
email in every other journal.

Readers meet it without changing any setting. A journal's registration
form asks "Yes, I would like to be notified of new publications and
announcements." with the box unticked, and a reader who leaves it so is
stored as opted out of that journal's announcement emails (and, on
OJS, its new-issue emails). Every journal the reader joins later then
sends them none of these. The
site-wide registration form stores no opt-out.

## Impact

- **Lost**: announcement, new-issue, open-access and statistics-report
  emails from every journal but the one where the user opted out, sent
  by an editor who asked for them to go to all registered users.
- **Who**: users with roles in two or more journals of one site. Since
  the journal registration form's consent box starts unticked (lib/pkp
  `templates/frontend/pages/userRegister.tpl`), that
  includes every reader who registered with one journal without ticking
  it and joined a second later.
- **Way round**: undo the opt-out in the journal where it was made, which
  brings back that journal's emails too; the tab looks like a setting
  per journal, but a user cannot keep different choices in different
  journals.

Medium: what is lost is a notice about content that stays on the site,
only on sites with more than one journal, and there is a way round on
screen. The unticked consent box makes it common on those sites, which
puts it at medium rather than low; it stays below high because no core
task fails and nothing published is wrong.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS. OMP and OPS take the same
  steps with "press" and "server" for "journal" ("Public Knowledge
  Press", "Public Knowledge Preprint Server"; "Create Press",
  "Register with other presses", and so on). On `stable-3_5_0` its own
  dataset gives the same screens.
- A second journal, since the dataset holds one: signed in as `admin`,
  Administration › "Hosted Journals" › "Create Journal": Name
  "pllr1211g Journal", Journal initials "PLLR", a contact name and
  email, Country "Canada", Path "pllr1211g", "English" as language and
  primary locale, "Enable this journal to appear publicly on the site"
  ticked; "Save".
- Announcements on in the new journal: as `admin`, its Settings ›
  Website › "Setup" › "Announcements", tick "Enable announcements",
  "Save".
- `dbuskins` and `minoue` registered as Readers with the new journal,
  each from their own profile: signed in, Journal of Public Knowledge ›
  Profile › "Roles", "Register with other journals", tick "Reader" under
  "pllr1211g Journal", "Save".

Steps:

1. Sign in as `dbuskins` and open Journal of Public Knowledge's
   Profile › "Notifications"
   (`/index.php/publicknowledge/en/user/profile/notificationSettings`).
2. Under "A new announcement has been created." [OMP: "New
   announcement."] tick "Do not send me an email for these types of
   notifications." and press "Save".
3. Open the same tab in the new journal
   (`/index.php/pllr1211g/en/user/profile/notificationSettings`).
4. Sign in as `admin`, open the new journal's Announcements
   (`/index.php/pllr1211g/en/management/settings/announcements`), press
   "Add Announcement", Title "pllr1211g news", tick "Send an email about
   this to all registered users.", "Save".
5. Open a page or two, so that the queued emails go out (the dataset's
   `config.inc.php` runs jobs on page loads), and look in the mail
   catcher the install sends to (Mailpit on the test installs) for
   "pllr1211g news" to `dbuskins@mailinator.com` and
   `minoue@mailinator.com`.

**Expected**: in step 3 the new journal's row reads "Enable these types
of notifications." ticked and "Do not send me an email…" unticked, so
in step 5 `dbuskins` gets the announcement email, as `minoue` does.

**Observed**: step 3 reads as expected, but in step 5 only `minoue` has
the email ("pllr1211g news", from "admin admin"); `dbuskins` gets
nothing. The same on OJS, OMP and OPS.

## Cause

`NotificationSubscriptionSettingsDAO::getSubscribedUserIds()` (lib/pkp
`classes/notification/NotificationSubscriptionSettingsDAO.php`, lines
98–103) leaves out every user with a matching row in
`notification_subscription_settings`, but its subquery filters only on
`setting_name` and `setting_value`, not on `context_id`. The caller
passes the context (`$contextIds`), and the method applies it to the
user's roles only. So a block stored for any journal, or for none,
counts in every journal.

The rows are stored per journal: `PKPNotificationSettingsForm::execute()`
saves the tab with the request's context, and
`getNotificationSubscriptionSettings()`, which every per-user check
reads, matches `COALESCE(context_id, 0)` to the context. Before
640018cfbe, `PKPAnnouncementHandler` checked each user that way. The
change moved the bulk emails to queued jobs, with this one query in
place of the per-user loop, and the query left the context out.

Reach:

- Announcements, all three apps:
  `PKPAnnouncementController::notifyUsers()` asks for both keys, so a
  block of the in-app notice or of its email in one journal withholds
  them in every journal (walked for the email).
- OJS: an issue published (`IssueGridHandler::publishIssue()`) and an
  issue made open access (`classes/tasks/OpenAccessNotification.php`)
  (code).
- The monthly statistics report to editors
  (`classes/task/StatisticsReport.php`), all three apps (code).
- `RegistrationForm::execute()` (lines 333–350) stores the email block
  for the public types (announcements, and on OJS the two issue emails)
  in the journal registered with, when `emailConsent` is not ticked. The
  box starts unticked: `initData()` sets no value for it and
  `templates/frontend/pages/userRegister.tpl` ticks it only for a value
  posted back. On the site-wide form the request has no context, so
  nothing is stored. In the default dataset every author account holds
  the block for `publicknowledge` (code and database).
- Rows with no context, saved from the site-level profile's
  Notifications tab, silence every journal the same way (code).
- Not affected: the weekly "outstanding tasks" email
  (`jobs/email/EditorialReminder.php::isSubscribed()`) and every
  notification sent to one user, which read
  `getNotificationSubscriptionSettings()` with the context (code).

## Proposed fix

Filter the subquery on the context the caller passes, the way the same
method filters the user's roles:

```diff
                     ->whereIn('setting_name', $blockedNotificationKey)
                     ->whereIn('setting_value', $blockedNotificationType)
+                    ->whereIn(DB::raw('COALESCE(nss.context_id, 0)'), array_map(intval(...), $contextIds))
             )->whereExists(
```

([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/notification-opt-out-silences-other-journals/fix.diff),
in lib/pkp only.) It covers every caller at once, keeps the queued
bulk sending that 640018cfbe brought, and reads the rows as
`getNotificationSubscriptionSettings()` does. Every caller passes one
context, so a user is left out exactly when they blocked the type in
that journal.

The filter also ends the effect, inside journals, of opt-outs saved on
the site-level profile's Notifications tab (rows with no context): today
they withhold every journal's bulk emails, after the fix none, as they
already withhold no notification sent to one user. Whether that tab is
meant as a site-wide opt-out is open (`pkp/pkp-lib#12768`, item 5) and
is the team's decision. To keep its effect, read the rows with no
context as well:
`->where(fn (Builder $q) => $q->whereIn('nss.context_id', $contextIds)->orWhereNull('nss.context_id'))`.

Tried on OJS, OMP and OPS `main`: with the fix, `dbuskins` gets the new
journal's announcement email in step 5. As the neighbour check, an
opt-out made in the new journal itself still holds: with the fix in and
out, `dbuskins` gets nothing from that journal while `minoue` gets the
email.

**Alternatives**

- A check per user in each job before it sends: every notify and mail
  job of the four emails changes and repeats the same rule, where the
  query that picks the recipients is the one place.
- Correlating the block with the role's context inside the
  `whereExists()`: needed only if a caller ever passes several contexts,
  and none does.

**What goes with it**

- Backport: the diff applies as written to `stable-3_5_0`. On
  `stable-3_4_0` the class follows neither pattern: the column is still
  `context` (renamed in `pkp/pkp-lib#8333`), the role filter is a plain
  `whereIn('ug.context_id', $contextIds)`, and
  `getNotificationSubscriptionSettings()` matches `context = ?`. The
  backport follows that class: `->whereIn('nss.context', $contextIds)`,
  which, with every caller passing a journal's id, leaves out the same
  rows as the fix on `main`.
- The guard: a PHPUnit test of `getSubscribedUserIds()`, with one user
  blocking a type in context 1 and asked for in context 2, in a new
  folder lib/pkp `tests/classes/notification/` (lib/pkp has none for
  notifications; `tests/classes/userGroup/UserUserGroupTest.php` shows
  a database-backed test of the same kind); and an e2e scenario of the
  announcements spec (U12) with a user in two journals.

Small: one line in the shared DAO and a unit test. The opt-outs already
stored carry their journal (the Notifications tab, the registration
form and the unsubscribe page all write `context_id`), so the fix alone
gives users their other journals' emails back, with no migration.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/notification-opt-out-silences-other-journals/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/notification-opt-out-silences-other-journals/lib.js),
  on an install loaded from PKP's default test dataset (pkp/datasets
  3369007d, 2026-12-10), PostgreSQL, PHP 8.3; run with
  `node bin/probe.js all shared/playwright/checks/issues/notification-opt-out-silences-other-journals/walk.js`
  (`NB=1` in front runs the neighbour check alone). The fix trial:
  `node bin/try-fix.js apply shared/playwright/checks/issues/notification-opt-out-silences-other-journals/fix.diff <app>`,
  the walk, the neighbour, then `revert` and the neighbour again, one
  app at a time. The script adds the
  app and the run to the announcement's title, reads the mailboxes by
  subject, and reads `dbuskins`'s stored rows after step 2: one row,
  `blocked_emailed_notification`, value 8 (`NOTIFICATION_TYPE_NEW_ANNOUNCEMENT`),
  context 1.
- Tips walked: pkp-lib `main` 6d030f98dd with OJS 8e9a4c06ac, OMP
  6a5931fa9, OPS 6971e67294; pkp-lib `stable-3_5_0` ce61febf00 with OJS
  de74352074, OMP f9910f58e, OPS d32fe2c0b1.
- 3.4 (code): pkp-lib `stable-3_4_0` c0bff44f51 has the same subquery
  without a context (`NotificationSubscriptionSettingsDAO.php`, from
  line 186), called from `PKPAnnouncementHandler::notifyUsers()` and
  `StatisticsReport`; OJS 792fe5d38b calls it from `IssueGridHandler`
  and `OpenAccessNotification`; OMP a8de4e90f and OPS 145015da42 share
  the pkp-lib code. 640018cfbe is on the branch.
- 3.3 (code): pkp-lib `stable-3_3_0` 1b0700cb7f has no
  `getSubscribedUserIds()`; `PKPAnnouncementHandler::add()` checks each
  user's `blocked_emailed_notification` for the request's context, and
  OJS 8c435cf489's `IssueGridHandler` creates each notification through
  `NotificationManager`, which reads the blocks per context.
- Introduced: `git blame` on lines 98–103 names 20b9b60e93 (formatting)
  and 1d6663be9c (`pkp/pkp-lib#8333`, the Query Builder rewrite and the
  column rename); the condition list itself is 640018cfbe's, whose
  `PKPAnnouncementHandler` diff removes the per-context check.
  `commits/640018cf…/pulls` names `pkp/pkp-lib#8116`.
- Upstream search (2026-12-11): pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops
  and pkp/ui-library by the symptom's words and by
  `getSubscribedUserIds` / `blocked_emailed_notification`; nothing but
  `pkp/pkp-lib#12769` and the umbrella `pkp/pkp-lib#12768`.
- Not walked: the issue, open-access and statistics emails, the in-app
  notice, the registration consent path and the site-level tab (all
  read in the code); 3.4. MySQL not checked; the query has nothing
  database-specific.
