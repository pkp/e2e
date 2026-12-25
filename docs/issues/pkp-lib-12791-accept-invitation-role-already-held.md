# Accepting a role invitation does nothing, without a message, once the invitee holds one of its roles

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; no role invitations)
  - 3.3: none (code; no role invitations)
- **Introduced** `pkp/pkp-lib#10472` for `pkp/pkp-lib#10459` · [7e3a26ea83](https://github.com/pkp/pkp-lib/commit/7e3a26ea83db5428a8747b7dba574259e749cf98) · 2024-09-26 · Dimitris Efstathiou (defstat)
- **Upstream** pkp/pkp-lib#12791 (open), this report's origin; PRs pkp/pkp-lib#12981 (`main`, with pkp/ojs#5648) and pkp/pkp-lib#12982 (`stable-3_5_0`, with pkp/ojs#5649, pkp/omp#2396 and pkp/ops#1334), all open, let the invitee accept but store the role already held twice
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12791`
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A person with an account is invited to one or more roles. Before they
accept, they get one of those roles another way: an administrator ticks
it in their account, or they tick the reviewer role in their own
profile. From then on, pressing "Accept And Continue to OJS" in the
invitation changes nothing on the page, and no message says why.

The person does not get the invitation's remaining roles, and the
manager sees only an invitation still pending. A manager who learns of
the problem can send a new invitation without the role the person
already holds, and that one can be accepted.

## Impact

- **Lost**: the remaining roles, until a manager invites again. When the
  invitation offers only the role the person now holds, they have the
  role, but not the masthead choice made in the invitation: someone
  invited as "Does not appear on the masthead" can stay listed on the
  public "Editorial Masthead".
- **Who**: an invitee who gets an offered role while the invitation is
  open, 3 days by default.
- **Way round**: the new invitation replaces the old one. No screen tells
  the manager that one is needed.

Medium: accepting fails without a word, but a manager can repair it, and
the state is rare. The role has to be given within those few days by
someone who does not wait for the invitation. An invitee can do that
alone only for a role open to self-registration, such as Reviewer, and
then loses a role only if the invitation offers another one too.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, context `publicknowledge`. The
  steps name OJS; OMP and OPS differ as the brackets say. Carlo Corino
  (`ccorino`) [OMP: Arthur Clark, `aclark`] holds only "Author" and
  "Reader".
- The install's outgoing mail can be read, for example in Mailpit.

Inviting:

1. Sign in as `rvaca`, open Settings › "Users & Roles" and press "Invite
   to a role".
2. Type `ccorino@mailinator.com` [OMP: `aclark@mailinator.com`] and press
   "Search User".
3. In the role row choose "Copyeditor" [OPS: "Moderator"], today as Start
   Date and "Appear on the masthead". Press "Add Another Role" and fill
   the new row the same way with "Layout Editor" [OPS: "Editorial Board
   Member"].
4. Press "Save And Continue", then "Invite user to the role".

Giving one of the roles by hand:

5. In a second browser sign in as `admin`. Open Administration › "Hosted
   Journals" [OMP: "Hosted Presses", OPS: "Hosted Servers"], press the
   arrow beside the journal, then "Settings wizard", and open the "Users"
   tab.
6. Find the invitee, press the arrow beside the name, then "Edit User".
   Under the user's roles tick "Copyeditor" [OPS: "Moderator"] and press
   "OK".

Accepting:

7. In a third browser, signed out, open the accept link in the email "You
   are invited to new roles".
8. Press "Accept And Continue to OJS" [OMP: "… to OMP", OPS: "… to
   OPS"]. Press it again.
9. As `rvaca`, reload Settings › "Users & Roles" and look for the
   invitee.

**Expected**: step 8 opens "You've been assigned a new role in OJS". At
step 9 the person holds "Copyeditor" once and "Layout Editor", and the
invitation is no longer listed.

**Observed**: after each press at step 8 the page is unchanged, also 5
seconds later: "STEP 1 - Review & create account", both roles in the
table, no message, and the button still there. Each press sends the
accept request, which the server refuses:

```
PUT /index.php/publicknowledge/api/v1/invitations/{id}/key/{key}/finalize
422 {"errors":{"userGroupsToAdd.0.userGroupId":["The user group is assigned to the invited user"]}}
```

At step 9 the "Invitations" list still shows the person with
"Copyeditor" and "Layout Editor", "Invited 2026-12-25". Under "Current
Users" they hold "Reader", "Author" and "Copyeditor", without "Layout
Editor".

A new invitation from `rvaca` to "Layout Editor" alone is accepted, and
the role is given.

## Cause

The server checks an invitation's roles with the same rules when the
manager fills it in, when it is sent and when it is accepted.
`UserRoleAssignmentInvitePayload::getValidationRules()` (pkp-lib,
`classes/invitation/invitations/userRoleAssignment/payload/`) puts
`AddUserGroupRule` on every offered role, whatever the validation
context:

```php
'userGroupsToAdd.*.userGroupId' => [
    'distinct',
    'required',
    'integer',
    new UserGroupExistsRule(),
    new UserGroupBelongsToContextRule($invitation),
    new AddUserGroupRule($invitation),
],
```

The rule fails when the person already holds the role. For the manager
that is right: it stops a pointless invitation, and the wizard shows the
message on the role. At acceptance it is wrong. The invitee cannot change
the offered roles, and a role they already hold is no reason to withhold
the others. `UserRoleAssignmentReceiveController::finalize()` returns the
422 before it gives any role or marks the invitation accepted, so every
attempt ends the same way for as long as the person holds the role.

That the page says nothing is a second fault, reported in
[pkp/e2e#975](https://github.com/pkp/e2e/issues/975): `submit()` in
ui-library's `AcceptInvitationPageStore.js` ignores a refused accept.
Mending that alone would tell the invitee that something is wrong, but
they still could not accept.

Reach:

- The person ticks "Reviewer" [OMP: "External Reviewer"] under Profile ›
  "Roles" while invited to that role and "Copyeditor": the same refusal,
  and "Copyeditor" is not given (walked on OJS and OMP `main`; OPS has no
  reviewer role).
- A person invited as Author, who holds no author or manager role in the
  journal yet, starts a submission before accepting:
  `PKPSubmissionController::add()` gives them the author role (code).
- An editor enrolls the person as a reviewer from a submission's "Add
  Reviewer" window (`EnrollExistingReviewerForm::execute()`), or a
  manager imports the role with the Users XML Plugin
  (`UserXmlPKPUserFilter`): both can store an active role, which the
  rule then finds (code).
- `AddUserGroupRule` is used nowhere else (code).

## Proposed fix

Check for a role already held only while the invitation is being
prepared. When the invitation is accepted, do not add such a role again,
only apply the invitation's masthead choice to it
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/accept-invitation-role-already-held/fix.diff)).

In `UserRoleAssignmentInvitePayload::getValidationRules()`:

```diff
-                new AddUserGroupRule($invitation),
+                // A role given by other means while the invitation was open does not stop its acceptance
+                Rule::when($validationContext !== ValidationContext::VALIDATION_CONTEXT_FINALIZE, [new AddUserGroupRule($invitation)]),
```

In the loop over the offered roles in
`UserRoleAssignmentReceiveController::finalize()`:

```diff
+            // Keep a role the user was given by other means while the invitation was open,
+            // with the masthead choice the user accepts here
+            if (Repo::userGroup()->userInGroup($user->getId(), $userGroupHelper->userGroupId)) {
+                Repo::userGroup()->updateActiveUserUserGroupMasthead(
+                    $user->getId(),
+                    $userGroupHelper->userGroupId,
+                    (bool) $userGroupHelper->masthead
+                );
+                continue;
+            }
```

Both parts are needed. `Repo::userGroup()->assignUserToGroup()` does not
check whether the person already holds the role, and the table has no
unique key to stop a second row. The code follows existing patterns: the
other fields in `getValidationRules()` vary their rules by context with
`Rule::when()`, and `UserFormHelper::saveRoleContent()` asks
`userInGroup()` before it gives a role.

The masthead choice comes from the invitation because the manager made it
on purpose, and the invitee sees it on the page and accepts it. The
administrator's "Edit User" window ticks the masthead box by default for
a role not held yet, so its value is often nobody's choice.

`pkp/pkp-lib#12791` offers two outcomes: giving the role by hand cancels
the invitation, or the invitee can still accept it, sees the usual
closing dialog, and the invitation is cleared. This fix gives the
outcome where the invitee can still accept, which a team member prefers
there.

Tried on `main` in OJS, OMP and OPS:

- The Steps end as Expected, with "Copyeditor" ["Moderator"] listed once.
- An invitation to one role only, already held, is accepted with the
  usual dialog, "You've been assigned a new role in OJS". The role is
  listed once. Offered as "Does not appear on the masthead", it takes the
  person off the public "Editorial Masthead".
- Unchanged: an invitation to two roles not held gives both, and a role
  that has ended can be offered and accepted again. When the invitee gets
  the role while the manager is still filling in the invitation, the
  wizard still refuses to send it, with "The user group is assigned to
  the invited user" on the role.

**The open pull requests**: `pkp/pkp-lib#12981` and `pkp/pkp-lib#12982`
both remove `AddUserGroupRule` and add no check to `finalize()`. With the
change of `pkp/pkp-lib#12981` on `main`, the invitee gets the remaining
role, but the Users list shows the role already held twice. The wizard
also sends an invitation to a role the person already holds.
`pkp/pkp-lib#12982` is the same change for 3.5 (code), and a tester
reported the duplicated roles on `pkp/pkp-lib#12791` on 2026-08-17. The
two changes above should replace theirs, and `AddUserGroupRule` and its
message, which they delete, should stay.

**Alternatives**:

- Cancel the open invitation when one of its roles is given by hand. The
  person would lose the invitation's remaining roles, and every place
  that gives a role would have to do it.
- Make `assignUserToGroup()` skip a role already held. That covers every
  caller, but changes what the method does for all of them, and
  acceptance would still have to stop running `AddUserGroupRule`.

**What goes with it**:

- The role already held keeps its own start date.
- `userInGroup()` and the rule both ignore a role that starts in the
  future. Accepting an invitation to such a role adds a second row,
  today and with the fix (code).
- No stored data to repair. An open invitation stuck today can be
  accepted once the fix is in, until it expires.
- The diff applies to 3.5 as written; it was not tried there.
- The guard: pkp-lib has no unit tests for role invitations. An
  end-to-end test fits, with an invitation to two roles, one of them
  given before accepting, that checks each role is held once.

Small: one condition and one check in two pkp-lib classes, and a test.

## Evidence

- Kept script: [`shared/playwright/checks/issues/accept-invitation-role-already-held/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/accept-invitation-role-already-held/walk.js)
  (helpers in its `lib.js`), on PKP's default test dataset (pkp/datasets
  001353c, 2026-12-24, PostgreSQL):
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> [MODE=nb|one|self] node bin/probe.js <ojs|omp|ops|all> shared/playwright/checks/issues/accept-invitation-role-already-held/walk.js`.
  Without `MODE` it takes the Steps and then the new invitation to the
  second role alone. `nb` takes the three cases the fix must leave
  alone; `one` an invitation to one editorial role, given by the
  administrator before accepting, with the public masthead read before
  and after; `self` the reviewer role ticked in the invitee's own
  profile.
- Walked 2026-12-25, the Steps on OJS, OMP and OPS, `main` and
  `stable-3_5_0`: the same on all six. `one` on the three apps and
  `self` on OJS and OMP, `main` only: the same refusal.
  Tips: `main` OJS 72ce089930 (lib/pkp 63c92db834, lib/ui-library
  2d8999b9), OMP fdaa061ad7 and OPS 02762db6f4 (both lib/pkp d08e06d6ca,
  lib/ui-library f8f56a67); `stable-3_5_0` OJS f773b2bdae and OMP
  2b54ca0344 (both lib/pkp f8d3de8bd3, lib/ui-library 0f33b2fc), OPS
  a01504111a (lib/pkp f8d3de8bd3, lib/ui-library 71c96fb7).
- The server log held nothing for this fault. The invitation's stored
  expiry was 3 days after sending (`Invitation::DEFAULT_EXPIRY_DAYS`,
  `[invitations] expiration_days`).
- Introduced: `git blame` of the rule's line in
  `UserRoleAssignmentInvitePayload` and of the 422 in `finalize()` gives
  7e3a26ea83, which added role invitations.
- 3.5 (code): `AddUserGroupRule` is identical to `main`'s, and the
  payload class puts it on the offered roles in every context too.
- 3.4 and 3.3 (code): lib/pkp `origin/stable-3_4_0` (02ad930c96) and
  `origin/stable-3_3_0` (d37257454f), and lib/ui-library
  `origin/stable-3_4_0` (a82664be) and `origin/stable-3_3_0` (7f29ba6b),
  hold no file with "invitation" in its path.
- Upstream search 2026-12-25 (pkp/pkp-lib, pkp/ui-library, pkp/ojs,
  pkp/omp, pkp/ops; by the symptom's words, the 422's message,
  `AddUserGroupRule`, `UserRoleAssignmentReceiveController` and
  `AcceptInvitationPageStore`): no second issue about this fault.
- Fix trial on `main`, OJS, OMP and OPS: the Steps, `nb`, `one` and (OJS,
  OMP) `self` with `fix.diff`; the Steps and `nb` with the change of
  `pkp/pkp-lib#12981` cut to `UserRoleAssignmentInvitePayload.php`; `nb`
  and `one` with nothing applied. Command:
  `node bin/try-fix.js apply shared/playwright/checks/issues/accept-invitation-role-already-held/fix.diff <app>`,
  then `revert`. On 3.5, `patch --dry-run` of `fix.diff` succeeds in the
  three apps.
- Unverified: the submission started by a person invited as Author, the
  enrollment by an editor and the XML import (code only).
  MySQL not checked; nothing here depends on the database.
