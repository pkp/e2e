# A person whose account another journal's manager disabled gets a database error accepting a role invitation

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; no role invitations)
  - 3.3: none (code; no role invitations)
- **Introduced** `pkp/pkp-lib#10472` for `pkp/pkp-lib#10459` · [7e3a26ea83](https://github.com/pkp/pkp-lib/commit/7e3a26ea83db5428a8747b7dba574259e749cf98) · 2024-09-26 · Dimitris Efstathiou (defstat)
- **Upstream** pkp/pkp-lib#12765 (open), this report's origin; fix in PRs pkp/pkp-lib#14148 (open, against `main`) and pkp/pkp-lib#14147 (open, against `stable-3_5_0`), which replace pkp/pkp-lib#13033 (closed), not yet in main or 3.5; their tests in PRs pkp/ojs#6347 and pkp/ojs#6346 (open)
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12765`
- **Checked** 2026-12-11, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

## Summary

On a site with two or more journals, a manager of one journal disables
a person's account under "Users & Roles". That locks the account out of
the whole site, not only that journal. When a manager of another
journal then invites the same address to a role, the invitee is asked
to create a new account, and pressing "Accept And Continue to …" at the
end opens an "Error" window with a database error about a duplicate
email address, instead of telling them they cannot accept.

Nobody is told why. The inviting manager's search reports that the
person has no role in the journal, so the invitation goes out as one
for a newcomer, and it stays pending.

## Impact

- **Lost:** a clear answer. The invitee fills in three steps and gets
  a database error; the inviting manager is never told the invitation
  cannot be accepted, and it stays pending.
- **Who:** on a site with several journals, presses or servers, an
  invitee whose account a manager of another of them has disabled, and
  the manager who invites them.
- **Way round:** none for the invitee or the inviting manager, since
  the account is not in the inviting journal's user list. A manager of
  the journal where the account holds its roles, or the site
  administrator, can enable it again, and the link then finds the
  account (read in the code, not walked). Doing so overrides that
  journal's deliberate decision to lock the person out of the whole
  site.

Medium: in a rarely met setup a role invitation ends in a server error
that tells neither the invitee nor the inviting manager why; the role
itself is no loss, since the account is already locked out of the site
by another journal's decision and every outcome discussed on the pkp
issue refuses it too.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` (OMP and OPS the same, with
  the press's or server's words).
- A second journal, which the dataset lacks: as `admin`,
  Administration › "Hosted Journals" › "Create Journal" [OMP: "Hosted
  Presses" › "Create Press", "pllr1211h Press"; OPS: "Hosted Servers" ›
  "Create Server", "pllr1211h Server"]: name "pllr1211h Journal", acronym "PLLR", contact "pllr1211h Journal" and
  `pllr1211h@mailinator.com`, country "Canada", path `pllr1211h`,
  English, "Enable this journal to appear publicly on the site"
  ticked, "Save". `admin` becomes its Journal manager.
- The install's outgoing mail readable, as on a development install's
  mail catcher (Mailpit on the test installs), for step 6.

Steps:

1. Sign in as `rvaca` (Journal manager of "Journal of Public
   Knowledge").
2. Settings › "Users & Roles" › "Users": on "Alan Mwandenga"
   (`amwandenga`) [OMP: "Arthur Clark", `aclark`; OPS: "Carlo Corino",
   `ccorino`], open the row's menu, "Disable User", "OK". The row shows
   the disabled icon.
3. Sign out, sign in as `admin`, go to "pllr1211h Journal" › Settings ›
   "Users & Roles" and press "Invite to a role".
4. Type `amwandenga@mailinator.com` [OMP: `aclark@mailinator.com`;
   OPS: `ccorino@mailinator.com`] into "Search for a user by email
   address, username, or ORCID iD", press "Search User". The page says
   "The user does not have a role in this journal" [press, server].
5. Type Given Name "Alan", Family Name "Mwandenga" [OMP: "Arthur",
   "Clark"; OPS: "Carlo", "Corino"]; in the role row
   choose "Copyeditor" [OPS: "Moderator"], today's date and "Appear on
   the masthead"; press "Save And Continue", then "Invite user to the
   role". "Invitation Sent" opens.
6. Sign out. In the mail catcher, open the email "You are invited to
   new roles" sent to the address of step 4 and follow its accept link.
   The page shows "STEP 1 - Create OJS account" [OMP, OPS: "Create OMP
   account", "Create OPS account"].
7. Type Username `invpllr1211h` and a password, tick the privacy
   consent, press "Save and continue".
8. On "STEP 2 - Enter details" choose Country "Canada", press "Save
   and continue".
9. On "STEP 3 - Review & create account" press "Accept And Continue to
   OJS" [OMP, OPS: "… to OMP", "… to OPS"].

**Expected:** when the link opens (step 6), a page tells the invitee
that the invitation cannot be accepted and to contact the journal
manager, in place of the account steps; no database error, and no
second account for the address.

**Observed:** the accept request answers 500 and an "Error" window
opens with the database's refusal of a second account for the address,
starting:

```
SQLSTATE[23505]: Unique violation: 7 ERROR: duplicate key value violates unique constraint "users_email"
DETAIL: Key (lower(email::text))=(amwandenga@mailinator.com) already exists.
```

Behind it the review step stays open. No account is created and the
invitation stays open. The server log holds the same
`production.ERROR` line.

## Cause

Disabling is a flag on the account (`users.disabled`), not on a journal
role: the "Disable User" action (`UserGridHandler::disableUser()`,
`UserDisableForm::execute()`) calls `setDisabled(true)` on the user, and
sign-in (`Validation::login()`) refuses a disabled account on every
journal of the site.

The invitation code asks "does an account already use this address?"
in two places, and both count only enabled accounts, while the
database's `users_email` index counts every account.

- `Invitation::getExistingUserByEmail()` calls
  `Repo::user()->getByEmail($this->invitationModel->email)`, whose
  `$allowDisabled` defaults to `false`. When the link opens,
  `UserRoleAssignmentInvite::changeInvitationUserIdUsingUserEmail()`
  therefore finds no account to link, and the accept page
  (`UserRoleAssignmentInviteRedirectController::acceptHandle()`) builds
  the new-account steps.
- `EmailMustNotExistRule::passes()`
  (`classes/invitation/invitations/userRoleAssignment/rules/EmailMustNotExistRule.php`,
  line 33) does the same, so the finalize validation that exists to
  stop a second account for the address lets this one through.
  `UserRoleAssignmentReceiveController::finalize()` then calls
  `Repo::user()->add()` with the invitee's address, and the insert
  fails on the unique index.

The forms that refuse an address already in use count disabled
accounts: `RegistrationForm`, `UserDetailsForm`, `CreateReviewerForm`
and `ContactForm` pass `true` as `getByEmail()`'s `$allowDisabled`
(each refusing with "The selected email address is already in use by
another user."). `ReviewerSuggestion::existingUser()` uses the default,
but only to find an account to link a reviewer suggestion to; a
reviewer created from the suggestion then meets `CreateReviewerForm`'s
check (code). The
inviting manager cannot see the account either: the search in
"Invite to a role" calls the journal's `users` API, which lists only
users with a role in that journal.

Reach:

- The three apps share the code; walked on main and 3.5 on all three.
- An account disabled for another reason meets the same path: on a
  site that requires new users to confirm their email address, an
  account registered and never confirmed is disabled until then, so
  inviting its address from a journal where it holds no role ends the
  same way (code).
- An invitation sent to an account the inviting journal itself can
  see, which is disabled afterwards, is refused at finalize by
  `UserMustExistRule` with a message, not a database error (code).
- Only the role invitation creates accounts; the reviewer-access,
  registration-access and email-change invitations do not (code).

## Proposed fix

A proposal; the team decides. The change of PR pkp/pkp-lib#13033
(closed 2026-12-30 for pkp/pkp-lib#14148 and pkp/pkp-lib#14147, which
also refuse the invitation when it is made) is the recommended fix: when the accept link opens,
`UserRoleAssignmentInviteRedirectController::acceptHandle()` looks the
invitee up with disabled accounts included (by the invitation's user,
else by its address) and, when that account is disabled, shows the
existing "Invitation Unavailable" page instead of the accept steps.
The diff, as tried: [fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/disabled-elsewhere-invitee-accept-server-error/fix.diff).

```diff
-        $user = $invitationModel['userId'] ? Repo::user()->get($invitationModel['userId']) : null;
+
+        // Return also disabled users
+        $user = $invitationModel['userId'] ? Repo::user()->get($invitationModel['userId'], true) : null;
+
+        if (!$user && !empty($invitationModel['email'])) {
+            $user = Repo::user()->getByEmail($invitationModel['email'], true);
+        }
+
+        // Check if user is disabled, and if so, return invitation unavailable page
+        if ($user && $user->getDisabled()) {
+            $contextPath = $context?->getData('urlPath');
+            $templateMgr->assign([
+                'loginUrl' => $request->getDispatcher()->url($request, PKPApplication::ROUTE_PAGE, $contextPath, 'login'),
+                'registerUrl' => $request->getDispatcher()->url($request, PKPApplication::ROUTE_PAGE, $contextPath, 'user', 'register'),
+                'pageComponent' => 'Page',
+            ]);
+            $templateMgr->display('invitation/invitationUnavailable.tpl');
+            return;
+        }
```

The page block repeats the body of
`InvitationHandler::displayInvitationNotAvailablePage()` rather than
calling it: that method is private to the page handler, which calls
`acceptHandle()` and has already run `setupTemplate()`, and it ends
with `exit`. Making it shared (a public or static helper both can
call) would keep one copy of the page's links; the fix works either
way.

Tried on `main`, OJS, OMP and OPS: with it, the link at step 6 opens
"Invitation Unavailable" ("This invitation is no longer available. It
may have already been accepted, declined, or expired. Please contact
the journal manager for further assistance.") with "Login" and
"Register", no request fails and no account is created; the neighbour
check (an active user from the dataset with no role in the journal,
and a newcomer, each invited from "pllr1211h Journal") accepted and got
the role with the fix in and out alike.

**Alternatives:**

- Let the invitation enable or link the disabled account: it would undo
  another journal's decision to disable it, and the comments on
  `pkp/pkp-lib#12765` leave that to a product decision.
- Warn the inviting manager at "Search User": the search lists only the
  journal's own users, and telling one journal that an address is
  disabled elsewhere is a product (and privacy) decision first.

**What goes with it:**

- The page's wording: it says the invitation "may have already been
  accepted, declined, or expired", which is not the reason here. A
  sentence of its own for a disabled account (a new locale key passed
  to the template) would tell the invitee why they cannot accept.
- `EmailMustNotExistRule::passes()` should pass `true` as
  `getByEmail()`'s `$allowDisabled`, as `RegistrationForm`,
  `UserDetailsForm` and `CreateReviewerForm` do, so a finalize that does
  not come through the accept page's check (a page opened before an
  account held the address, or a request sent directly) answers 422
  with the rule's message rather than a database error.
- No stored data to repair: the failed insert leaves no account, and
  the pending invitation is withdrawn or left to expire as usual.
- Backport: the diff applies unchanged to `stable-3_5_0`'s tip, which
  has the same method and the same template.
- Guard: an e2e scenario in the user-invitations spec (U06): an
  invitee whose address belongs to an account disabled in another
  journal opens the link and sees "Invitation Unavailable".

Small: one method in pkp-lib using an existing template, and an e2e
test.

## Evidence

- Kept walk: [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/disabled-elsewhere-invitee-accept-server-error/walk.js)
  with [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/disabled-elsewhere-invitee-accept-server-error/lib.js)
  takes the Steps through the screens on an install loaded from PKP's
  default test dataset (pkp/datasets 3369007d, 2026-12-10), one app at a
  time: `node bin/probe.js <ojs|omp|ops> shared/playwright/checks/issues/disabled-elsewhere-invitee-accept-server-error/walk.js`
  (`neighbour` as argument walks the fix's neighbour check alone). It
  reads the database once afterwards, read-only: the accounts holding
  the address (one), the username typed at step 7 (none) and the
  invitation's status (`PENDING`).
- Walked on `main` and `stable-3_5_0`, OJS, OMP and OPS, PHP 8.3 and
  PostgreSQL; each showed the Observed (the accept request 500 with
  the `users_email` violation). MySQL not checked: its unique index on
  the address would refuse the insert the same way, with its own
  message (unverified).
- How the walk differed from the text: the invitee (step 6) opened the
  link in a fresh browser rather than signing out; OMP disabled and
  invited `aclark`, OPS `ccorino` and offered "Moderator".
- Tips: `main` OJS 8e9a4c06ac, OMP 6a5931fa9, OPS 6971e67294, pkp-lib
  6d030f98dd, ui-library 964319d1; `stable-3_5_0` OJS de74352074, OMP
  f9910f58e, OPS d32fe2c0b1, pkp-lib ce61febf00, ui-library da8eeb50;
  3.4 and 3.3 read at pkp-lib `origin/stable-3_4_0` c0bff44f51 and
  `origin/stable-3_3_0` 1b0700cb7f (OJS `upstream/stable-3_4_0`
  792fe5d38b, `upstream/stable-3_3_0` 8c435cf489).
- Code reads: on `main` and 3.5, `Invitation::getExistingUserByEmail()`,
  `UserRoleAssignmentInvite::changeInvitationUserIdUsingUserEmail()`,
  `UserRoleAssignmentInviteRedirectController::acceptHandle()`,
  `UserRoleAssignmentReceiveController::authorize()` and `finalize()`,
  `EmailMustNotExistRule`, `UserMustExistRule`, `user\DAO::getByEmail()`,
  ui-library `UserInvitationSearchFormStep.vue` (the search calls the
  context's `users` API, `PKPUserController::getMany()` filters by the
  context) and every `getByEmail(` caller in pkp-lib. 3.4 and 3.3 have
  no `classes/invitation/invitations/userRoleAssignment` and
  7e3a26ea83 is not on either branch; their "Add User" form
  (`UserDetailsForm`) counts disabled accounts as taken.
- Introduced: `git blame` of `EmailMustNotExistRule.php` line 33 on
  `main` gives 7e3a26ea83 (PR `pkp/pkp-lib#10472`, the file's first
  commit); `getExistingUserByEmail()` came later with 000a4d571c
  ("pkp/pkp-lib#10630 Rebase Conflicts", which names the issue), merged
  in PR `pkp/pkp-lib#10631` ("#10630 Add support for add existing user
  to a context", per the GitHub API's `commits/000a4d571c/pulls`), with
  the same default.
- Reach read in the code, not walked: the unconfirmed-registration case
  (`RegistrationForm::execute()` disables the account while
  `require_validation` is On), the disabled-after-invitation case, and
  the way round (an enabled account is linked when the link opens, the
  path the neighbour check's active user takes).
- Upstream search 2026-12-11, pkp/pkp-lib, pkp/ojs and pkp/ui-library,
  by the symptom's words and by `EmailMustNotExistRule` and
  `getExistingUserByEmail`: only `pkp/pkp-lib#12765` and its PRs.
- Fix trial, `main`, one app at a time under the checkouts' lock:
  `node bin/try-fix.js apply shared/playwright/checks/issues/disabled-elsewhere-invitee-accept-server-error/fix.diff <app>`,
  a reset, the walk, a reset, `walk.js neighbour`, `revert`, a reset,
  `walk.js neighbour` again. The fix walk showed "Invitation
  Unavailable" at step 6 on all three; the neighbour's two accepts
  answered 200 with "You've been assigned a new role in …" both times,
  the active user (`ccorino`, OMP `afinkel`, OPS `ckwantes`) holding the
  role in the second context and one account for the newcomer's
  address. The diff's added lines are those of PR `pkp/pkp-lib#13033`
  (head ebc05d697b, against `stable-3_5_0`), unchanged; only its context
  lines differ, because the PR's base read
  `$context = $request->getContext();` where `main` and the 3.5 tip
  now read the invitation's context. It applies unchanged to the 3.5 tip
  (`patch --dry-run`), not tried there.
