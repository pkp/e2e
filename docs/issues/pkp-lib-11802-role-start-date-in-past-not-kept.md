# A past start date chosen in "Invite to a role" is replaced by the day the invitation is accepted

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; no "Invite to a role", no role start dates)
  - 3.3: none (code; no "Invite to a role", no role start dates)
- **Introduced** `pkp/pkp-lib#10551` for `pkp/pkp-lib#10550` · [012f6404ca](https://github.com/pkp/pkp-lib/commit/012f6404ca5b360d8823a59c8135c5dbffe0e94e) · 2024-10-29 · Dimitris Efstathiou (defstat)
- **Upstream** pkp/pkp-lib#11802 (open), this report's origin; no pull request names it
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#11802`
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When a manager invites someone to a role, the wizard accepts a start
date in the past. The invitation email and the page where the person
accepts both show that date. When the person accepts, the role is stored
with the day of acceptance as its start date, and nobody is told.

The Users list and the public "Editorial Masthead" then show the wrong
start: an editor invited with a start date in 2020 is listed as serving
from 2026. No screen lets a manager correct the date of a role already
accepted. For a role not yet given, a journal or press can import a
hand-written XML file instead; a preprint server cannot.

## Impact

- **Lost**: the true first year of service in a public record.
- **Who**: managers who give a role to someone who has been doing the job
  since before they had the role in the system, such as a journal
  entering its existing board so that the "Editorial Masthead" page lists
  it. A date that is still today or later when the person accepts is
  kept.
- **Way round**: none in the invitation wizard or the Users list. On a
  journal or press, a manager can write a users XML file with the date
  and import it with the "Users XML Plugin". That works only if the
  person has never held the role, or last held it before that date, so it
  cannot correct a role already accepted.

Medium: the role is granted and works, but one public detail is wrong,
silently.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS; the names for OMP and OPS
  are in brackets), context `publicknowledge`. Carlo Corino (`ccorino`)
  [OMP: Arthur Clark, `aclark`] holds only "Author" and "Reader".

Steps:

1. Sign in as `rvaca`. Open Settings › Users & Roles and press "Invite
   to a role".
2. In "Search for a user by email address" type
   `ccorino@mailinator.com` [OMP: `aclark@mailinator.com`] and press
   "Search User".
3. In the new role row choose "Section editor" [OMP "Series editor", OPS
   "Moderator"], 15 March 2020 as the start date, and "Appear on the
   masthead". Press "Save And Continue", then "Invite user to the role".
4. Open the email "You are invited to new roles" sent to that address.
5. Sign out. Open the email's "Accept Invitation" link, read the roles
   table, and press "Accept And Continue to OJS" ["… to OMP", "… to
   OPS"].
6. Sign in as `rvaca` again, open Settings › Users & Roles and find the
   person in the Users list.
7. Open the public page About › "Editorial Masthead"
   (`/index.php/publicknowledge/about/editorialMasthead`).

**Expected**: the role starts on the date the manager chose and the
person accepted: "2020-03-15" in the Users list, and "2020 –" beside the
name on the masthead.

**Observed**: the wizard takes the date without a remark, and the email
(step 4) and the accept page (step 5) show it:

```
Section editor
Starting from 2020-03-15
```

```
Section editor   2020-03-15   ---   Appear on the masthead
```

After accepting on 2026-12-23, the Users list shows "2026-12-23" as the
start date of "Section editor", and the masthead lists the person from
the current year:

```
Section editor
2026 – Carlo Corino
```

With a start date of the same day, or 30 days ahead, the Users list
shows the date as typed.

## Cause

`UserRoleAssignmentReceiveController::finalize()` (pkp-lib,
`classes/invitation/invitations/userRoleAssignment/handlers/api/UserRoleAssignmentReceiveController.php`),
which runs when the person accepts, replaces a past date on purpose:

```php
$dateStart = Carbon::parse($userGroupHelper->dateStart)->startOfDay();
$today = Carbon::today();

// Use today's date if dateStart is in the past, otherwise keep dateStart
$effectiveDateStart = $dateStart->lessThan($today) ? $today->toDateString() : $dateStart->toDateString();
```

The email and the accept page read the date from the invitation, so they
name one that the role does not get. That is wrong whether or not
managers should be able to back-date a role.

The design of the feature allows back-dating. `pkp/pkp-lib#9658` says of
the wizard's roles table: "The start date auto defaults to 'today's
date' with an option for the Journal Manager to set a date in the future
as well as past".

The replacement was written for another case. The first version refused a
start date before today (`after_or_equal:today`), so a pending invitation
whose date had meanwhile passed could no longer be edited
([craft-oa/gdpr-invitation#34](https://github.com/craft-oa/gdpr-invitation/issues/34)).
012f6404ca removed the rule and added the replacement. The code cannot
tell a date that became past while the invitation waited from one the
manager chose in the past, so it overwrites both.

Reach:

- Every role in an invitation, for a person with an account and for a
  newcomer: both go through the same loop (code; the steps walk an
  existing account).
- An invitation sent with that day's date and accepted a day or more
  later also gets the acceptance day, not the date in its email (code).
- The "Editorial History" page takes a past member's first year from the
  same stored date (code).
- The Users XML import (`UserXmlPKPUserFilter`) stores a past start date
  as given, so past dates are already valid data (code). No other
  code in pkp-lib moves a role's start date.

## Proposed fix

Store the date the invitation carries
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/role-start-date-in-past-not-kept/fix.diff)):

```diff
-            $dateStart = Carbon::parse($userGroupHelper->dateStart)->startOfDay();
-            $today = Carbon::today();
-
-            // Use today's date if dateStart is in the past, otherwise keep dateStart
-            $effectiveDateStart = $dateStart->lessThan($today) ? $today->toDateString() : $dateStart->toDateString();
-
             Repo::userGroup()->assignUserToGroup(
                 $user->getId(),
                 $userGroupHelper->userGroupId,
-                $effectiveDateStart,
+                $userGroupHelper->dateStart,
```

This puts back what `finalize()` passed before 012f6404ca and leaves the
date rule removed, so an invitation that has waited a few days can still
be edited and accepted. The date is required when the invitation is sent,
and `UserGroupHelper` already gives it as `Y-m-d`. An invitation sent
with that day's date then starts the role on that day, as its email says,
even if the person accepts later. Access does not change: the role is
only created on acceptance.

Tried on `main` in the three apps: the Users list then shows
"2020-03-15" and the masthead "2020 –". Dates of today and 30 days ahead
are stored as typed, with and without the fix. The person whose role
starts in 30 days is not on the masthead yet in either case.

**For the team to decide**: whether managers may back-date a role. The
design in `pkp/pkp-lib#9658` and the first requirement of
`pkp/pkp-lib#11802` say yes, which is why this fix is recommended. The
same issue's second requirement, marked "if needed", is to disable past
dates, and a team member writes there that "we need to reconsider and
decide it all".

**Alternatives**:

- Refuse past dates, the second requirement of `pkp/pkp-lib#11802`: limit
  the wizard's date box to today onwards, and check the date on the
  server when the invitation is sent. The fix above is still needed, or
  an invitation accepted a day late would again get another date than its
  email names. Journals still could not record when an editor began.
- Keep the replacement, but only for a date that was today or later when
  the invitation was sent and has passed by the time it is accepted. A
  date chosen in the past is then kept, but an invitation accepted late
  still gets another date than its email names.

**What goes with it**:

- Overlapping terms. The wizard offers a role again once the person's
  earlier term has ended. With the fix, a past start date can fall inside
  or before that term, and `assignUserToGroup()` does not check; the
  Users XML import refuses such a role (`roleOverlap`). Proposed: leave
  it. The masthead shows the start of the current term and "Editorial
  History" the years of each ended one, so an overlap breaks neither
  page, and refusing it would block the correction in the next point.
  Read in the code, not walked.
- Roles already accepted with the wrong date. Once the fix is in, a
  manager can press "Remove Role" and invite the person again with the
  right date, if the person holds another active role. The ended term
  stays, with its wrong year on "Editorial History" unless its masthead
  choice is set to "Does not appear on the masthead". Read in the code,
  not walked.
- No automatic repair is proposed. The typed date can be read from the
  accepted invitation only until the daily cleanup after its deadline (3
  days after sending by default) deletes it (`RemoveExpiredInvitationsJob`).
  For older roles it is gone.
- On `stable-3_5_0` the code is the same, but the file's `use` lines
  differ, so the diff's first hunk (removing `use Carbon\Carbon;`) has to
  be made by hand.
- Guard: an end-to-end test that invites with a past date, accepts, and
  reads the start date in the Users list, as the kept script does. No
  PHPUnit test covers accepting a role invitation. The Cypress helper
  `createUserByInvitation` in pkp-lib's `cypress/support/commands.js`
  accepts one, always with today's date, and does not read the stored
  date.

Small for back-dating: a few lines removed in one pkp-lib method, with no
data repair. Refusing past dates would be medium: the same change, a
check at sending in pkp-lib, and an earliest date for the wizard's date
box in ui-library, whose `FieldText` has no such setting today.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/role-start-date-in-past-not-kept/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/role-start-date-in-past-not-kept/lib.js)).
  It takes the Steps on an install freshly loaded from the default
  dataset; with `neighbour` as its argument it checks instead that dates
  of today and 30 days ahead are kept;
  `PKP_E2E_LINE=stable-3_5_0` in front runs it on 3.5:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/role-start-date-in-past-not-kept/walk.js [neighbour]`
- Fix trial on `main`, each app:
  `node bin/try-fix.js apply shared/playwright/checks/issues/role-start-date-in-past-not-kept/fix.diff <app>`,
  then the script both ways; after
  `node bin/try-fix.js revert <the same diff> <app>`, the `neighbour` run
  again.
- Walked on PostgreSQL and PHP 8.3, pkp/datasets afb4690c (2026-12-22).
  `main`: OJS feb8569a37, OMP c217900959, OPS 4fca3df436; pkp-lib
  9329705245; ui-library 2d8999b9 (OJS), f8f56a67 (OMP, OPS). 3.5: OJS
  b1c1313f99, OMP b753518463, OPS 16a531add7; pkp-lib eb51e78f65;
  ui-library 0f33b2fc (OJS, OMP), 71c96fb7 (OPS).
- No request failed and no page script failed in the walks. The
  "Undefined array key "invitation_id"" warnings in the server log come
  from opening the wizard and are another fault
  ([U06 A14](https://github.com/pkp/e2e/blob/main/docs/specs/U06-user-invitations.md#a14)).
- Code reads, `main` and 3.5: `finalize()`, the same on both but for the
  file's `use` lines; `UserRoleAssignmentInvitePayload` (the date is
  `required|date`); `UserGroupHelper`; `Repository::assignUserToGroup()`
  and its callers; `AboutContextHandler::editorialMasthead()` and
  `editorialHistory()` (they print the year of the stored date);
  `UserXmlPKPUserFilter`; `RemoveExpiredInvitationsJob`;
  `UserInvitationUserGroupsTable.vue` (a plain date box with no limits;
  the roles it offers).
- Code reads, `main`: `AddUserGroupRule` (refuses only a role held now);
  `endAssignments()`, `PKPUserController::endRole()` and `masthead()` (a
  removed role keeps its row, whose masthead choice can still be
  changed); ui-library's `FieldText.vue`; the Cypress helpers.
- Code reads, 3.4 and 3.3: pkp-lib 9730295753 and d37257454f have no
  invitation classes, and `user_user_groups` has no start date. App tips:
  OJS 8d2cf9351c / 57a4f64f2a, OMP e9f020aaa / 09af213a7, OPS b6f25f6517
  / 85536745d3.
- Introduced: `git blame` on the replacement gives 012f6404ca. Before it,
  from 7e3a26ea83 (2024-09-26), a past date was refused, so the wizard
  has never kept one.
- Tracker search (2026-12-23): pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and
  pkp/ui-library, by the role start date, back-dating, the masthead's
  start date and `UserRoleAssignmentReceiveController`. No second issue
  about this fault. `pkp/pkp-lib#11801` (closed) is about roles with no
  start date after an upgrade; `pkp/pkp-lib#13906` (open) is about the
  date's format in the email.
- Not walked: an invitation accepted on a later day than it was sent, a
  newcomer's acceptance, the Users XML import as a way round, removing a
  role and inviting again with the fix in, overlapping terms, and the
  "Editorial History" page. MySQL not checked; the fault involves no
  query.
