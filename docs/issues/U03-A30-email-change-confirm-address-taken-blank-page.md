# The "confirm" link of an email change opens a blank page once another account has the address

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; a new address is saved at once, with no link)
  - 3.3: none (code; a new address is saved at once, with no link)
- **Introduced** `pkp/pkp-lib#10013` for `pkp/pkp-lib#9887` · [011ebb8c2e](https://github.com/pkp/pkp-lib/commit/011ebb8c2ea29a01729e1420723cb39fd70180b2) · 2024-06-04 · Alec Smecher (asmecher)
- **Upstream** none found (2026-12-28)
- **Tracked in** spec U03 [A30](https://github.com/pkp/e2e/blob/main/docs/specs/U03-user-profile.md#a30)
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A user asks for a new email address on their Profile page. The "confirm"
link is mailed to their old address, and before they open it another
account takes the new one. The link then fails on the server and shows a
blank page, where the user should be told that the address is in use.

Their account keeps its old address, which is right, but nothing says
why. The next Profile page they open even says "Your changes have been
saved." The link keeps failing until the other account gives the address
up.

## Impact

- **Lost**: no data. The user loses time over a failure that nothing
  explains.
- **Who**: any user changing their email address, when an account with
  the new address appears between the request and the confirmation. For
  example, a user misses the message because it went to their old
  mailbox, and registers a second account with the new address. It is
  rare.
- **Way round**: none that gives the user the address while the other
  account has it. The user can clear the request with "Cancel" on
  Profile › "Contact", or with "reject" in the same message. Asking for
  the address again then shows that it is in use. To free it, the other
  account's user changes that account's address on their own "Contact"
  tab, or the Site Administrator changes it with "Edit User". The first
  "confirm" link then works, if it has not expired.

Medium, not low: the change fails on a server error, and the only message
that follows says it worked.

## Steps to reproduce

Preconditions:

- The default dataset, OJS or OPS `main`. On OMP, use `aclark` in place
  of `ccorino`.
- An install whose outgoing mail you can read.

Asking for the change:

1. Sign in as `ccorino` and open Profile › "Contact"
   (`/index.php/publicknowledge/en/user/profile/contact`).
2. Replace "Email address" with `u03ir1228c@mailinator.com` and press
   "Save". The tab shows "You have requested a change of your email to
   "u03ir1228c@mailinator.com". We have already sent you an email with
   directions on how to validate the changed email." "Email address" is
   read-only while the request is pending. Sign out.

Another account takes the address:

3. Open "Register" (`/index.php/publicknowledge/en/user/register`) and
   register a new account, username `u03ir1228c`, with the email address
   `u03ir1228c@mailinator.com`. The page says "Registration complete".
   Sign out.

Confirming:

4. Sign in as `ccorino` again.
5. In the mailbox of `ccorino@mailinator.com`, open "Confirm account
   contact email change request" and press "confirm".
6. Press "confirm" once more.
7. Open Profile › "Contact".

**Expected**: "confirm" leads to a page that says the address is already
in use by another user, and the account keeps its old address.

**Observed**: steps 5 and 6 each end on a blank page:

```
GET /index.php/index/en/invitation/accept?id=…&key=…  500
```

The server log has, each time (PHP 8.3, PostgreSQL):

```
PHP Fatal error:  Uncaught PDOException: SQLSTATE[23505]: Unique violation: 7 ERROR:  duplicate key value violates unique constraint "users_email"
```

At step 7 the page says "Your changes have been saved." once for each
press. "Email address" still reads `ccorino@mailinator.com`, and the
notice of the pending change is still there. "Cancel" beside it clears
the request, and asking for the same address again is then refused with
"The selected email address is already in use by another user."

"confirm" opened while still signed in as `u03ir1228c`, the new account,
ends on the same blank page. Nothing on that account's "Contact" tab
mentions it, and the false message waits for `ccorino`.

When nobody has taken the address, "confirm" switches the account to it
and opens the "Contact" tab.

## Cause

An address is checked when the change is requested and never again.
`ContactForm` refuses an address that another account holds
(`user.register.form.emailExists`), but the request can stay open for
three days by default, and nothing reserves the address meanwhile.

The link runs `ChangeProfileEmailInviteRedirectController::acceptHandle()`,
which calls `ChangeProfileEmailInvite::finalize()` without validating the
invitation first. `finalize()` writes the stored address:

```php
$user->setEmail($this->getPayload()->newEmail);

Repo::user()->edit($user);

$this->invitationModel->markAs(InvitationStatus::ACCEPTED);
```

The unique index `users_email` refuses the update, and Laravel throws an
`Illuminate\Database\UniqueConstraintViolationException`. Nothing catches
it, so the request ends in a 500 and `markAs()` is never reached. The
invitation stays pending, and the link fails the same way next time.

Validating the invitation would not refuse the address today, since
`getValidationRules()` holds only `required|email`, for every context.

`acceptHandle()` creates the "Your changes have been saved." notification
before it calls `finalize()`, so it is stored although the change failed,
and the user's next page shows it. This part dates from 17d275e182
(`pkp/pkp-lib#11151`, 2025-03-21): until then `finalize()` ran in
`preRedirectActions()`, before `acceptHandle()`, and a failure left no
message.

Reach:

- The first version of the class (011ebb8c2e) already wrote the address
  without a check.
- The other invitation that depends on a free address checks it again.
  `UserRoleAssignmentReceiveController::finalize()` validates in
  `VALIDATION_CONTEXT_FINALIZE`, where `UserRoleAssignmentInvite` adds
  `EmailMustNotExistRule` (read in the code).
- `RegistrationAccessInvite` and `ReviewerAccessInvite` write no email
  address (read in the code).

## Proposed fix

Validate the invitation again before it is finalized, as the role
invitation does, and send a refused user to the "Contact" tab with the
message the form itself uses. The whole change is
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/email-change-confirm-address-taken/fix.diff)
(pkp-lib only, two files).

In `ChangeProfileEmailInvite::getValidationRules()`:

```php
$rules = ['required', 'email'];

// The address was free when the change was requested; another account may have taken it since.
if ($validationContext === ValidationContext::VALIDATION_CONTEXT_FINALIZE) {
    $rules[] = function (string $attribute, mixed $value, Closure $fail) {
        $owner = Repo::user()->getByEmail($value, true);
        if ($owner && (int) $owner->getId() !== $this->getUserId()) {
            $fail(__('user.register.form.emailExists'));
        }
    };
}

return ['newEmail' => $rules];
```

In `ChangeProfileEmailInviteRedirectController::acceptHandle()`, in place
of the notification and the bare `finalize()`:

```php
$notificationManager = new NotificationManager();

if (!$this->getInvitation()->validate([], ValidationContext::VALIDATION_CONTEXT_FINALIZE)) {
    // Tell whoever is signed in; a signed-out user is told after signing in.
    $notificationManager->createTrivialNotification(
        ($request->getUser() ?? $user)->getId(),
        Notification::NOTIFICATION_TYPE_ERROR,
        ['contents' => $this->getInvitation()->getErrors()->first()]
    );
    $request->redirectUrl($url);
    return;
}

$this->getInvitation()->finalize();

$notificationManager->createTrivialNotification($user->getId());
```

The rule is the one `ContactForm` applies: disabled accounts count, and
the user's own account does not, so a change of letter case only still
goes through. A refused request stays pending, as a refused role
invitation does, and the user can clear it with the tab's "Cancel".

The page shows a notification only to the user it was created for. The
refusal is therefore created for whoever is signed in. That matters for
the user who registered a second account and is still signed in to it:
created for the account that asked, the message would not be seen there.

It was tried on the three apps on `main`. "confirm" now opens the
"Contact" tab with "The selected email address is already in use by
another user." at the top right, on each press, and the old address
stays. The outcome depends on who is signed in:

- The account that asked: its own tab, with the message.
- The newly registered account: that account's tab, with the same
  message. The tab shows the address as this account's own.
- Nobody: the Login page. The message shows after the account that asked
  signs in.

Confirming a free address, confirming the user's own address in another
letter case and rejecting a request work the same with the fix in and
out. Once the other account had given the address up, the first link
worked.

**Alternatives**:

- Reuse `EmailMustNotExistRule`. It has no exception for the user's own
  account, it skips disabled accounts, which the unique index does not,
  and its message is written for role invitations.
- Catch `UniqueConstraintViolationException` in `acceptHandle()` instead
  of validating. The email address is the only unique column this update
  changes, so the exception can be read as a refusal. It is worth adding
  beside the validation if two confirmations in the same instant are a
  concern; alone, it leaves the invitation class without the rule.
- Decline the request when it is refused. The "Email address" box, which
  is read-only while a request is pending, could then be edited at once,
  without "Cancel". But the link would no longer work once the other
  account gives the address up, as it does with the fix above.
- Show the refusal on a page of its own, like "Invitation Unavailable",
  which needs no sign-in. It would tell a signed-out user at once, but
  needs a new template and new texts to translate.

**What goes with it**:

- No stored data changes. Requests left pending are refused properly on
  the next press, or expire.
- Backport: the diff applies to `stable-3_5_0` as it stands (both files
  are the same there).
- A regression test: a pkp-lib unit test of `validate()` in the finalize
  context. It must refuse an address that another user holds. It must
  accept a free address, and the user's own in another letter case.

Small: an hour or two for someone who knows the invitation classes, the
test included.

## Evidence

- A Playwright script that runs the Steps on installs loaded from PKP's
  default test dataset, all three apps in one run:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/email-change-confirm-address-taken/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/email-change-confirm-address-taken/lib.js)),
  run with
  `PROBE_FEATURE=issues PROBE_AGENT=walk node bin/probe.js all shared/playwright/checks/issues/email-change-confirm-address-taken/walk.js`.
  Its last argument picks the walk, each from a freshly loaded dataset:
  - none: the Steps, then "Cancel" and the same address asked for again,
    which shows "The selected email address is already in use by another
    user."
  - `two`: two users (`ccorino` and `ckwantes`; OMP `aclark` and
    `afinkel`) ask for the same address. The first confirms, and the
    second's link, opened signed out, ends on the same 500.
  - `new-account` (walked on OJS and OPS `main`, and on all three apps
    with the fix): the link opened while signed in as the newly
    registered account. That account then changes its own address, and
    the first link works.
  - `neighbour`: a free address, the user's own address in another letter
    case, and "reject" for an address taken meanwhile.
- Walked 2026-12-28 on PostgreSQL, each install loaded from pkp/datasets
  [b4d5108f](https://github.com/pkp/datasets/commit/b4d5108f5b45d0263f7f2706b800e9be28b51bf7)
  (2026-12-27):
  - main: OJS 72ce089930 (lib/pkp 63c92db834), OMP fdaa061ad7 and OPS
    02762db6f4 (lib/pkp d08e06d6ca).
  - stable-3_5_0: OJS f773b2bdae, OMP 2b54ca0344 and OPS a01504111a
    (lib/pkp f8d3de8bd3). `classes/invitation/invitations/changeProfileEmail/`
    is the same there as on `main`.
- MySQL not checked. `CommonMigration` creates a unique index named
  `users_email` there too, on the plain column rather than on
  `LOWER(email)` as on PostgreSQL, so the update is refused with MySQL's
  own message.
- 3.4, by code: pkp-lib `stable-3_4_0` at 02ad930c96 has no
  `classes/invitation/`; `ContactForm` checks the address and
  `execute()` saves it in the same request. No app has a `ContactForm` of its own
  (OJS e6d9c737b2, OMP 3a0c0b1919, OPS 7fd94024c1).
- 3.3, by code: pkp-lib `stable-3_3_0` at d37257454f, the same in
  `ContactForm.inc.php`. No app has a `ContactForm` of its own
  (OJS 57a4f64f2a, OMP 09af213a7b, OPS 85536745d3).
- Introduced: `git blame` on the body of `finalize()` gives 7e3a26ea83
  (`pkp/pkp-lib#10459`), which moved the class; its first version, in
  011ebb8c2e, has the same unchecked write in `finalise()`.
- Upstream: pkp/pkp-lib searched 2026-12-28 for an email change with
  "confirm", "blank page", "already in use" and "duplicate", for
  `users_email`, "Unique violation" and "Duplicate entry", and for
  `ChangeProfileEmailInvite` and `acceptHandle`; pkp/ojs, pkp/omp,
  pkp/ops and pkp/ui-library for an email change or its class.
  `pkp/pkp-lib#12807` is about blank pages from a reviewer's one-click
  link; its fix in review, `pkp/pkp-lib#13272`, catches one exception of
  that link and does not reach this one.
- The Site Administrator's "Edit User" as a way to free the address is
  read in the code (`UserDetailsForm`), not walked.
- Not driven: the address taken by a manager's edit of another account
  or by an accepted role invitation, and the site-wide Profile page. The
  unit test is proposed, not written.
