# The cleanup of unconfirmed registrations deletes invited users and stops at a reviewer an editor added

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS (no reviewers: deletions, and the stop only after a "Login As")
  - 3.5: OJS, OMP, OPS (no reviewers, so only the deletions)
  - 3.4: OJS, OMP, OPS (code; deletions and stop on OJS and OMP, only deletions on OPS)
  - 3.3: none (code; no such cleanup)
- **Introduced** `pkp/pkp-lib#7890` for `pkp/pkp-lib#4240` · [3c114142f5](https://github.com/pkp/pkp-lib/commit/3c114142f5a945c4c5946f065b3d135e43fa1653) · 2022-05-07 · Touhidur Rahman (touhidurabir)
- **Upstream** pkp/pkp-lib#10143 (open), this report's origin, covering the stop at a reviewer and not the deleted accounts
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10143`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

Where new accounts must confirm their email address, a monthly task
removes registrations that nobody confirmed within 28 days. It also
deletes people who never registered themselves: anyone who accepted an
invitation to a role, or was imported, and has not signed in by then
loses the account and its roles, and nobody is told.

A reviewer whom an editor added with "Create New Reviewer" is picked too.
That account cannot be deleted because of its review assignment, so the
task stops there with a server error. The unused registrations it had not
reached stay, and it stops again every month until the reviewer signs in.

It happens only where an administrator has turned on email validation
(`require_validation`, off by default). Until it is fixed, the
administrator can turn the cleanup off in the configuration file.

## Impact

- **Lost**: accounts with their roles, and the cleanup, which no longer
  gets past the reviewer. The error shows only in the server's log or the
  scheduler's output.
- **Who**: people who accept a role, or are imported, and have not signed
  in within 28 days of their registration date; administrators who rely
  on the cleanup against bot registrations.
- **Way round**:
  - Against the deletions: `user_validation_period = 0` in
    `config.inc.php` turns the cleanup off, and unused registrations then
    pile up. A deleted person has to be invited again.
  - When the task stops: have the reviewer sign in once with the password
    they were emailed. If they have another account, a manager can merge
    the new one into it (Users & Roles, "Merge user"). The next run then
    gets past them. Disabling the account does not help.

Medium: the accounts go silently, but only with a setting that is off by
default and only for people who stay away for four weeks. It would be
high if most installs required validation.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (or `stable-3_5_0`): OJS, OMP or
  OPS, context `publicknowledge`.
- The dataset was built less than 28 days ago. Many of its own users have
  never signed in either (`dbuskins`, `sberardo` and others), so on an
  older dataset step 6 deletes them too, or stops at one of its
  reviewers. If yours is older, first run
  `UPDATE users SET date_validated = date_registered;`.
- `config.inc.php` reads `require_validation = On` under `[email]`, with
  `user_validation_period = 28` under `[general]` as shipped, and its mail
  reaches a mailbox you can read.

Steps:

1. Sign in as `rvaca`. Under Settings › Users & Roles press "Invite to a
   role", search for `novalt29e@mailinator.com`, type "Nova" and "Quill",
   choose the role "Copyeditor" (OPS: "Moderator"), today's date and
   "Appear on the masthead", press "Save And Continue", then "Invite user
   to the role".
2. In a private window, open the link in Nova's email. Create the account
   with the username `novalt29e` and a password, choose the country
   "Canada" and press "Accept And Continue to OJS" (OMP, OPS). Close the
   window without signing in.
3. OJS and OMP only: as `rvaca`, open submission 12, "Sodium butyrate
   improves growth performance…" (OMP: submission 2, "The West and
   Beyond…"), in its review stage. Press "Add Reviewer", then "Create New
   Reviewer". Fill in "Rhea", "Viewer", the username `rhealt29e` and the
   email `rhealt29e@mailinator.com`, and press "Add Reviewer".
4. In a private window, open the "Register" page and register "Ben Otter"
   with the username `benlt29e`. Do not follow the link in the "Validate
   Your Account" email.
5. Wait 30 days, or set the three registration dates back in the database
   (MySQL: `INTERVAL 30 DAY`):

   ```sql
   UPDATE users SET date_registered = date_registered - INTERVAL '30 days'
   WHERE username IN ('novalt29e', 'rhealt29e', 'benlt29e');
   ```

6. In the application's root, run the task that the scheduler runs on the
   1st of each month:
   `php lib/pkp/tools/scheduler.php test --name='PKP\task\RemoveUnvalidatedExpiredUsers'`
7. As `rvaca`, open Settings › Users & Roles › "Users" and search for
   "lt29e".

**Expected:** the task reports `DONE`. Ben Otter, who registered and never
confirmed, is gone. Nova Quill and Rhea Viewer are still listed with their
roles.

**Observed:** Nova Quill is gone on all three apps.

On OJS and OMP the task fails at Rhea Viewer (PHP 8.3, PostgreSQL):

```
Running [PKP\task\RemoveUnvalidatedExpiredUsers] .............. 41.19ms FAIL
PHP Fatal error:  Uncaught PDOException: SQLSTATE[23503]: Foreign key violation: 7 ERROR:  update or delete on table "users" violates foreign key constraint "review_assignments_reviewer_id_foreign" on table "review_assignments"
DETAIL:  Key (user_id)=(41) is still referenced from table "review_assignments".
```

On OJS, Ben Otter is still listed. On OMP he is gone, because the task
takes the accounts in whatever order the database returns them and there
Rhea came last. On OPS the task reports `DONE`.

Control: in a separate run whose only new accounts are two unconfirmed
registrations, the task removes the one that is 30 days old and keeps the
one made today.

## Cause

`PKP\user\DAO::deleteUnvalidatedExpiredUsers()`
([classes/user/DAO.php](https://github.com/pkp/pkp-lib/blob/df3295ba5ee60ee56f1495e15fd5c00f7071aae1/classes/user/DAO.php#L327-L341),
pkp-lib) picks the accounts to delete by three conditions:
`date_validated` is null, `date_last_login` is null, and
`date_registered` is older than the period.

It reads "never validated" as "a registration nobody confirmed". But on
screen only the link in the registration email sets `date_validated`
(`RegistrationAccessInvite`). Accounts made any other way keep it null, so
they match once they are more than 28 days old and nobody has signed in
to them. The task was meant for registrations alone: the configuration file
says it removes an account when the days "have passed since the user
registered their account", and to use it "to automatically remove bot
registrations".

The query ignores the column that tells an unconfirmed registration from
the other accounts, `disabled`. With `require_validation` on,
`RegistrationForm::execute()` creates the account disabled, and following
the link enables it. Invitations and "Create New Reviewer" create enabled
accounts.

The error comes from the same selection. `review_assignments.reviewer_id`
is a foreign key to `users` with no delete rule, so the database refuses
to delete a user who has a review assignment. Nothing catches the
exception inside the loop, and the accounts after it are not reached.

Reach:

- Invited people: `UserRoleAssignmentReceiveController` sets no validation
  date (on screen). The account's roles and its stage and section
  assignments go with it, by `ON DELETE CASCADE` (roles seen on screen,
  the rest in the code).
- Reviewers from "Create New Reviewer": `CreateReviewerForm::execute()`
  sets no validation date (on screen).
- Users imported with the Users XML Plugin: the filter copies
  `date_registered`, `date_validated` and `date_last_login` from the file.
  A user whose file has an old registration date and neither of the
  other two is deleted at the next run (code).
- An account someone used through "Login As" (`main`):
  `edit_tasks.created_by` and `edit_tasks.started_by` have no delete rule
  either. "Login As" does not count as the person's sign-in, so a
  discussion started that way in the name of an invited person stops the
  task on all three apps, OPS included (on screen for `created_by`).
  Without "Login As", an account that never signed in creates no
  discussion or task. The same key makes
  [merging an account that opened a discussion](https://github.com/pkp/e2e/blob/main/docs/issues/U53-A15-merge-fails-for-discussion-opener.md)
  fail.
- 3.4: users a manager makes with "Add User"
  (`UserDetailsForm::execute()`) match in the same way (code).
- The other scheduled tasks still run on `main` and 3.5, whose runner
  catches the exception. On 3.4 neither runner does, so the tasks after it
  wait for the next run. This holds for `runScheduledTasks.php`
  (`ScheduledTaskTool`) and for the Acron plugin
  (`AcronPlugin::_shutdownFunction()`) (code).

## Proposed fix

Select only disabled accounts, as a registration waiting for validation
is, and never one with a review assignment:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/unused-registrations-cleanup-stops-at-reviewer/fix.diff),
one place in pkp-lib that covers the three apps. This is a proposal.

```diff
--- a/lib/pkp/classes/user/DAO.php
+++ b/lib/pkp/classes/user/DAO.php
@@
             ->where('date_registered', '<', $dateTillValid)
+            // A registration that waits for validation is disabled (RegistrationForm). An enabled
+            // account was made or enabled by someone else, or registered without validation.
+            ->where('disabled', '=', true)
+            // review_assignments.reviewer_id blocks the deletion of its user
+            ->whereNotExists(
+                fn (Builder $query) => $query->from('review_assignments', 'ra')
+                    ->whereColumn('ra.reviewer_id', '=', 'users.user_id')
+            )
```

The first condition keeps the task close to what `pkp/pkp-lib#4240` asked
for. It spares every enabled account, however it was made, those already
stored included. The second is for a reviewer whom a manager disabled
before they ever signed in: that account is disabled too, and would still
stop the task.
Both follow the queries in the same DAO and in `PKP\user\Collector`.

Tried on `main` on OJS, OMP and OPS: the task reports `DONE`, Ben Otter is
removed, and Nova Quill and Rhea Viewer stay with their roles. A disabled
reviewer with a review assignment stays and no longer stops the task (OJS,
OMP). An account used through "Login As" no longer stops it (OPS). The
Control's two registrations still end the same way.

**Alternatives**

- Only skip accounts with a review assignment: it ends the error, but
  invited people are still deleted.
- Set `date_validated` wherever someone else creates an account: several
  places to change, accounts already stored stay exposed, and nobody has
  confirmed the address of a reviewer an editor typed in.
- Catch the exception for each account: the task would go on, but it would
  fail on the same reviewer every month and still delete invited people.

**What goes with it**

- What stays exposed, for the team to decide: an invited or imported person
  whose account a manager disables before the first sign-in, or whose
  import file marks it disabled, is still deleted after 28 days, or stops
  the task if someone started a discussion through "Login As" for them. No
  column tells such an account from an unconfirmed registration
  (`disabled_reason` holds a translated text), so sparing it needs a mark
  of its own.
- Stored data: accounts already deleted cannot be restored. Nothing else
  needs repair.
- A person who registered and whom a manager then enabled by hand is no
  longer removed if they never sign in.
- In the same query, the unused `$excludableUsersId` filter names a column
  `id` that `users` does not have (it is `user_id`). No caller passes it
  today. It is not in the diff.
- Backport: the diff applies to `stable-3_5_0` and `stable-3_4_0`. On 3.4
  the file also needs `use Illuminate\Database\Query\Builder;`.
- Guard: a pkp-lib test that stores four old accounts nobody signed in to
  and runs `deleteUnvalidatedExpiredUsers()`: an unconfirmed registration,
  an invited user, and two reviewers with a review assignment, one enabled
  and one disabled. Only the registration may go. The disabled reviewer is
  the one that tests the second condition.

Small: two conditions in one shared query, tried on all three apps, and a
test.

## Evidence

- The Steps as a Playwright script on installs loaded from PKP's default
  test dataset:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/unused-registrations-cleanup-stops-at-reviewer/walk.js)
  with
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/unused-registrations-cleanup-stops-at-reviewer/lib.js),
  run with
  `PROBE_FEATURE=issues-lt29e PROBE_AGENT=lt29e node bin/probe.js all shared/playwright/checks/issues/unused-registrations-cleanup-stops-at-reviewer/walk.js`.
  It sets `require_validation = On` in the install's configuration file,
  and takes step 5 with the SQL shown. Waiting 30 days was not driven.
  Its argument picks another walk: `neighbour` the two registrations of
  the Control, `disabled` the reviewer whom a manager disabled,
  `wayround` (OJS, OMP) the sign-in and the merge of the Way round, and
  `loginas` (`main` only) the "Login As" case.
- The fix, tried 2026-12-29 on each app:
  `node bin/try-fix.js apply shared/playwright/checks/issues/unused-registrations-cleanup-stops-at-reviewer/fix.diff <app>`,
  the three walks, then `revert` and the `neighbour` and `disabled` walks
  again. With the fix out, `disabled` fails with the Steps' error on OJS
  and OMP. `loginas` ran with the fix out on the three apps, and with it in
  on OPS. The fix was not tried on 3.5 or 3.4, where only a dry run of
  the patch was made.
- Walked 2026-12-29 on PostgreSQL, PHP 8.3, each install freshly loaded
  from pkp/datasets c8c71fe3 (2026-12-28):
  - main: OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433, all with lib/pkp
    df3295ba5e.
  - stable-3_5_0: OJS 1838d13871, OMP 079b6c4f8, OPS 807f78b9f5, all with
    lib/pkp 8b5600c3fc. The outcome was the same as on `main`, app by app,
    Ben Otter's included.
- MySQL not checked. The error in `pkp/pkp-lib#10143` is from a MySQL or
  MariaDB install (error 1451, the same foreign key).
- 3.4, by code: OJS de05379a4d, OMP 6647ac79c, OPS 41b29a3db3, pkp-lib
  9291a7c93e. The query, `CreateReviewerForm`, `RegistrationForm` and the
  foreign key do the same, `registry/scheduledTasks.xml` lists the task
  for the 1st of the month in the three apps, and
  `ScheduledTaskTool::executeTask()` and the Acron plugin (f4b604b) run it
  with no `catch`. `review_assignments.reviewer_id` is the only key to
  `users` there without a delete rule. 3.4 has no
  invitations to a role, so there the deleted accounts are those made with
  "Add User".
- 3.3, by code: OJS 6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691, pkp-lib
  5dcf8d6e51. 3c114142f5 is not on the branch and
  `registry/scheduledTasks.xml` has no such task.
- Introduced: `git log -L` on the query ends at 3c114142f5; the only later
  commit on it, 9ed41c4143, renamed the file and reformatted it.
- Keys to `users` without a delete rule: on `main`
  `review_assignments.reviewer_id`, `edit_tasks.created_by` and
  `edit_tasks.started_by`; on 3.5 only the first.
- In the code only: that the web task runner logs the error and goes on;
  the import case; the disabled invited or imported person who stays
  exposed; `edit_tasks.started_by`; and that a reviewer's one-click link,
  where the journal uses it, counts as a sign-in too
  (`ReviewerAccessInvite` calls `Validation::registerUserSession()`).
- Upstream search 2026-12-29: pkp/pkp-lib by
  "RemoveUnvalidatedExpiredUsers", "deleteUnvalidatedExpiredUsers",
  "user_validation_period", "review_assignments_reviewer_id_foreign",
  "unvalidated users delete scheduled task", "remove unvalidated users
  reviewer", "reviewer accounts deleted never logged in" and "delete user
  foreign key constraint review_assignments"; pkp/ojs and pkp/omp by
  "unvalidated expired users"; pkp/ui-library by "unvalidated user".
  `pkp/pkp-lib#10191` (closed by its reporter) said the task never selects
  anyone, which was a misreading of the schema.
