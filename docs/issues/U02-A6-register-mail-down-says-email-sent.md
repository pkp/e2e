# When the confirmation email cannot be sent, a new registrant is told it was sent and their account stays locked

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** not traced; present since at least [9322fad295](https://github.com/pkp/pkp-lib/commit/9322fad295cb502a013942cdf61f9ca3bd1e174d) (2016-08-13)
- **Upstream** pkp/pkp-lib#4646 (open; asks for a way for managers to resend the validation email, which would give these accounts a way out, but would not change what the registrant is told)
- **Tracked in** spec U02 [A6](https://github.com/pkp/e2e/blob/main/docs/specs/U02-registration-and-account-validation.md#a6)
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-29: the same happens when the mail server answers and
refuses the login, the sender or the recipient, and on the site's own
Register page. The Cause and the Proposed fix are new, and the fix was
tried.

## Summary

When email validation is required and the confirmation email cannot be
sent, a visitor who registers is still shown "Registration awaiting
verification" and "We've sent a confirmation email to you at …". The
account is left disabled: signing in and "Forgot your password?" are
refused with "We've sent a confirmation email to you at …" as the reason,
and registering again is refused because the username and email are taken.

Nobody is told, and no screen sends the email again. A manager can enable
the account under Users & Roles. An account registered on the site's own
Register page without choosing a role is not listed there, and only the
Site Administrator can enable it.

It happens whenever the mail server cannot be reached, refuses the login
or refuses the message, for one address or for all. Email validation is
an install-wide setting that is off by default.

## Impact

- **Lost**: the registration. The person waits for an email that never
  comes. The failure is written only to the server log.
- **Who**: every visitor who registers while mail cannot be sent, and
  anyone whose address the mail server refuses while the app is sending,
  on installs with validation on (`require_validation` in
  `config.inc.php`). An address that is accepted first and bounces later is
  another matter: the app has sent its email then.
- **Way round**: none for the registrant, who has to write to the journal
  or the site. Then:
  - an account with a role in the journal: a manager's "Enable User" under
    Users & Roles;
  - an account with no role: the Site Administrator only, under
    Administration › "Hosted Journals" ("Hosted Presses", "Hosted
    Servers") › the journal's "Settings wizard" › "Users", with "Include
    users with no roles in this journal." ticked in the search, then
    "Enable". A manager does not find the account, and inviting its
    address to a role does not help: the last step of accepting ends in a
    [server error](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-12765-disabled-elsewhere-invitee-accept-server-error.md)
    and the account stays locked.

  If nobody asks, the account is deleted four weeks to about two months
  after the registration, and the username and email are free again. That
  is a scheduled task, on by default, which runs on the 1st of each month
  and takes unconfirmed accounts older than `user_validation_period` (28
  days by default). It tells nobody (read in the code).

Medium: the page says an email was sent that was not, and leaves the
visitor with an account they can neither use nor register again. But it
needs a setting that is off by default, and a manager or the Site
Administrator can enable the account on screen once somebody asks.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS, OMP or OPS).
- `config.inc.php`, section `[email]`: `require_validation = On`, and the
  mail server unreachable: `default = smtp` (the dataset's own setting),
  `smtp_server = 127.0.0.1`, `smtp_port = 1` (a port where nothing
  listens). `[general] sandbox = Off`, its default, since the sandbox
  sends nothing.

On the Register page of `publicknowledge`:

1. Open `/index.php/publicknowledge/user/register`. Fill in Given Name
   "u02a", Family Name "Smtp", Affiliation "Smtp", Country "Canada", Email
   `u02asmtp@mailinator.com`, Username `u02asmtp`, Password and Repeat
   password `u02asmtpu02asmtp`. Tick the privacy consent box and press
   "Register".
2. Open the Login page of `publicknowledge` and sign in as `u02asmtp`.
3. Press "Forgot your password?" there and send the email address. Then
   fill in the Register page once more with the same details.

On the site's Register page:

4. Open `/index.php/index/user/register`. Register "u02a Site", username
   `u02asite`, the other fields after the same pattern, with no role
   ticked.
5. Open the site's Login page, `/index.php/index/login`, and sign in as
   `u02asite`.

**Expected** at steps 1 and 4: a page that says the confirmation email
could not be sent and what to do next, with no locked account left
behind, or a way to get the email once mail works again.

**Observed** on OJS, OMP and OPS:

- Steps 1 and 4 show "Registration awaiting verification": "We've sent a
  confirmation email to you at u02asmtp@mailinator.com. Please follow the
  instructions in that email to activate your new account. If you do not
  see an email, please check to see if it was put in your spam folder."
  (step 4 with its own address). The POST answers 200. The server log
  reads:

  ```
  Connection could not be established with host "127.0.0.1:1": stream_socket_client(): Unable to connect to 127.0.0.1:1 (Connection refused)
  ```

- Steps 2 and 5 are refused: "Your account has been disabled for the
  following reason: We've sent a confirmation email to you at …", with the
  rest of the same text.
- Step 3: "Unable to complete password reset request because Your account
  has been disabled for the following reason: We've sent a confirmation
  email to you at …". The Register page answers "The selected username is
  already in use by another user." and "The selected email address is
  already in use by another user."

With the mail server working, both registrations receive the email and
its link activates the account. With the mail server unreachable and
`require_validation = Off`, the visitor is registered and signed in.

## Cause

`PKP\pages\user\RegistrationHandler::register()` never learns that the
email failed, and by then it has already created the account.

It calls `RegistrationForm::execute()`, which saves the user with
`disabled = true` and the `user.login.accountNotValidated` reason ("We've
sent a confirmation email…"). Then it fires `UserRegisteredContext` or
`UserRegisteredSite`. The listener `ValidateRegisteredEmail::manageEmail()`
stores the pending invitation and calls `Mail::send()`, without looking at
the result.

The failure is lost in `PKP\mail\Mailer`. `sendSymfonyMessage()` catches
`TransportException`, writes it with `error_log()` and returns null, and
`send()` does not return what its parent returns. The handler's own
`catch (TransportException $e)`, which is meant to notify the user,
therefore never runs: no notification is stored for the account. Even if
that `catch` ran, the visitor would see the same "Registration awaiting
verification" page, and the notification would show only after a sign-in
that the locked account cannot make.

The page has been shown without a check of the send since it was added
(`pkp/pkp-lib#1528`, 2016). `pkp/pkp-lib#2422` (2018) added the
notification. The `catch` in `Mailer` came in 2022 with commit
[afcdf1dbd0](https://github.com/pkp/pkp-lib/commit/afcdf1dbd0a8b37fd9bdb0e9f4a33fc9950eda13),
"Handle email sending failure, e.g. if sendmail isn't configured", so that
such an install does not fail on every action that sends an email.

Reach:

- A mail server that cannot be reached, that refuses the login, the
  sender's address or the recipient's address, and a `sendmail` program
  that is not there (on screen). `default = phpmailer` also logs the
  failure and returns null (read in the code).
- Nine other places wrap `Mail::send()` in a `catch (TransportException)`
  that cannot run for the same reason, so the person who pressed the
  button is not told there either (read in the code): `EditorAction`,
  `ReviewerAction`, `PKPReviewerGridHandler::createMail()`,
  `CreateReviewerForm`, `EmailReviewerForm`, `ReviewReminderForm`,
  `ThankReviewerForm`, `UserDetailsForm` and
  `PKPStageParticipantNotifyForm`. Five more catch every `Exception` around
  a send, which misses a failed delivery in the same way: `UserEmailForm`,
  `Invitation::invite()`, and in OJS `SubscriptionAction`,
  `IndividualSubscriptionForm` and `InstitutionalSubscriptionForm`. The fix
  below leaves them all as they are.
- A journal without a technical support contact fails in another way, on
  an empty page. That fault and its fix are in a separate report,
  [U02-A6-register-no-support-contact-empty-page](https://github.com/pkp/e2e/blob/main/docs/issues/U02-A6-register-no-support-contact-empty-page.md).

## Proposed fix

Undo the registration when its email cannot be sent, and say so on the
form. The change is in pkp-lib only
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/register-mail-down-says-email-sent/fix.diff)):

- `Mailer::send()` returns its parent's result: the sent message, or null
  when nothing was sent. `ScheduledTaskHelper::_sendEmail()` already tests
  `!is_null(Mail::send($mailable))`, which is never true today. It would
  start to return true, which changes nothing: its caller,
  `ScheduledTask::execute()`, does not look at the result.
- `ValidateRegisteredEmail::manageEmail()` throws a `TransportException`
  when that result is null, so the handler's `catch` runs.
- With validation on, that `catch` deletes the new account and shows the
  form again, with the entered values and an error. With validation off it
  stays as it is, so an exception from a plugin's own listener does not
  cost the visitor a working account:

  ```php
  } catch (TransportException $e) {
      // Nobody can activate the account without the email, so undo the registration
      if (Config::getVar('email', 'require_validation')) {
          Repo::user()->delete($user);
          $regForm->addError('email', __('user.register.form.validationEmailNotSent'));
          return $regForm->display($request);
      }
      // … the notification, as now
  }
  ```

- `locale/en/user.po` gets the text: "Your account could not be created,
  because the confirmation email could not be sent to this address. Please
  check the address, or try again later."

The diff was tried on `main` on OJS, OMP and OPS. Steps 1 and 4 then show
the form again with that error and leave no account, and step 3's second
registration gets the same answer instead of "already in use". A refused
login, sender or recipient and a missing `sendmail` were tried with the fix
on OPS only, and end the same way. These work as before with the fix in:
registering with mail working, its email and link, on both Register pages;
registering with validation off while mail is down; and another user's
"Forgot your password?" while mail is down.

The user is told that the email failed, as `pkp/pkp-lib#2422` wanted, and
no other action starts to fail when mail is down, which is what commit
afcdf1dbd0 was for.

**Alternatives**

- Let `Mailer` throw again. All these `catch` blocks would work, but every
  other caller would end in a server error while mail is down, which
  commit afcdf1dbd0 set out to avoid, and `phpmailer` would stay silent.
- Keep the account and give it a way to get the link again: a "send the
  link again" action on the refused sign-in, or the manager action asked
  for in `pkp/pkp-lib#4646`. It must not re-enable an unvalidated account
  that a manager has also disabled: activation enables any account whose
  `date_validated` is null (`RegistrationAccessInvite::setUserValid()`).
- Only change the page's wording to "Your account was created, but the
  confirmation email could not be sent. Please contact the journal." It
  needs the first two edits as well, and the account stays locked until a
  manager acts.

**What goes with it**

- The pending invitation goes with the account through
  `invitations.user_id`'s cascade.
- `Repo::user()->delete()` calls the `User::delete::before` and
  `User::delete` hooks, which match the `User::add` hook that `add()` has
  just called, so plugins see both.
- `UserRegisteredContext` and `UserRegisteredSite` have no counterpart: a
  plugin's listener that ran before the email failed has acted on an
  account that is then deleted.
- A plugin that stops the validation email from a `MessageSending`
  listener also makes the result null, so that registration is undone too.
- No data repair: accounts that are already locked are enabled by a manager
  or the Site Administrator, or deleted by the monthly task (Impact, "Way
  round").
- Backport: `git apply` takes the same diff on `stable-3_5_0`, on the
  three apps; it was not walked there. 3.4 has the same three places (its
  `access_keys` row cascades the same way). 3.3 saves the user and sends
  the email inside `RegistrationForm::execute()`, so it needs a fix of its
  own.
- Guard: an e2e scenario in spec U02 (Rule 12) that registers with mail
  failing and expects the error on the form and no account.

Medium: four small edits in pkp-lib and a test, but the Register page
behaves in a new way when mail fails, which the team may prefer to settle
with a resend instead.

## Evidence

- The script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/register-mail-down-says-email-sent/walk.js)
  (helpers in `lib.js` beside it) takes steps 1–5 on OJS, OMP and OPS, on
  `main` and 3.5, on an install freshly loaded from the default dataset. A
  second PHP server serves that install under a copy of its
  `config.inc.php` with the settings of the Preconditions, `base_url` on
  the server's own port and a session cookie of its own. It reads the page,
  the POST's status, the server log, the mailbox, and the account's
  `disabled`, `disabled_reason`, notifications and invitations:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/register-mail-down-says-email-sent/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5).
- Its other modes, each an argument after the script's path, ran on the
  same apps and versions. `refused`: a small mail server that answers 535
  to the login, or 550 to the sender or the recipient (login and sender on
  both Register pages, recipient on the journal's), and a `sendmail_path`
  that does not exist (the journal's). `wayround`: `rvaca` and `admin`
  search Users & Roles for both accounts, `rvaca` uses "Enable User" on
  `u02asmtp`, and `u02asmtp` signs in. `norole`: two more accounts
  registered on the site's Register page with mail down and no role; `admin`
  enables the first through the "Settings wizard", which lists it only with
  the box ticked, and it signs in; `rvaca` invites the second to the role
  "Reader", and the invitation's last step ends in a server error, with no
  new account and the old one still locked. `neighbour`: the two controls
  after Observed, and "Forgot your password?" for `dbarnes` with mail down.
- That the handler's `catch` never runs shows in the walk: no notification
  is stored for the account, and the log line has no `PHP Warning` in
  front, which the `catch`'s `trigger_error()` would write.
- The fix was tried with
  `node bin/try-fix.js apply shared/playwright/checks/issues/register-mail-down-says-email-sent/fix.diff ojs omp ops`,
  then the steps (and `refused` on OPS) and `neighbour`, then `revert` and
  `neighbour` again, which gave the same results with the fix in and out.
  On 3.5 the diff was only checked to apply (`git apply --check`).
- Datasets: pkp/datasets c8c71fe3 (2026-12-28), `main` and
  `stable-3_5_0`, on PostgreSQL. The fault does not depend on the
  database.
- Branch tips. `main`: OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433
  (pkp-lib df3295ba5e). 3.5: OJS 1838d13871, OMP 079b6c4f8, OPS
  807f78b9f5 (pkp-lib 8b5600c3fc). 3.4: OJS de05379a4d, OMP 6647ac79c, OPS
  41b29a3db3 (pkp-lib 9291a7c93e). 3.3: OJS 6cf2a862e6, OMP a7c77286c, OPS
  7d64ebd691 (pkp-lib 5dcf8d6e51).
- Code reads. `main` and 3.5: `pages/user/RegistrationHandler.php::register()`,
  `classes/user/form/RegistrationForm.php::execute()`,
  `classes/observers/listeners/ValidateRegisteredEmail.php`,
  `classes/mail/Mailer.php`, Laravel's `Mailer::send()`. `main` only:
  `classes/mail/transport/PHPMailerTransport.php`,
  `classes/task/RemoveUnvalidatedExpiredUsers.php`,
  `classes/user/DAO.php::deleteUnvalidatedExpiredUsers()`,
  `classes/scheduledTask/PKPScheduler.php` (monthly, on the 1st;
  `task_runner` in `[schedule]` is on in the config template),
  `ScheduledTask::execute()`, and a search of the three apps and pkp-lib
  for `TransportException`, `email.compose.error` and every `catch` around
  a `Mail::send()`. 3.4: the same
  handler, listener and `Mailer` methods. 3.3: `classes/user/form/RegistrationForm.inc.php::execute()`
  (the user is inserted first; a failed `send()` only adds the
  notification), `pages/user/RegistrationHandler.inc.php` (the same page
  whatever the send did) and `classes/mail/Mail.inc.php::send()`.
- Introduced: before 9322fad295 the handler sent the new user to the home
  page without a word about the email. The account was locked the same way
  then, and that history was not traced further.
- Not driven: 3.4 and 3.3 (read in the code); `default = phpmailer`; a
  mail server that accepts the connection and never answers; a site-wide
  registration with a role ticked; the monthly cleanup, which can also stop
  before it reaches the account
  ([its own report](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-10143-unused-registrations-cleanup-stops-at-reviewer.md));
  the other `catch` blocks under Reach.
