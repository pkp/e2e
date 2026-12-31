# Emails sent from Users & Roles ("Notify" and "Email") ignore the journal's "Bounce Address"

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code; "Notify" only, another cause)
- **Introduced** "Notify": `pkp/pkp-lib#6374` for `pkp/pkp-lib#4017` · [891eba2020](https://github.com/pkp/pkp-lib/commit/891eba202036ec9d41ff8896949330918c0a4565) · 2020-11-25 · Nate Wright (NateWr); "Email" and the recommendation: `pkp/pkp-lib#8116` for `pkp/pkp-lib#7286` · [640018cfbe](https://github.com/pkp/pkp-lib/commit/640018cfbed748456338f03dfc7c3ded72728cb5) · 2022-08-03 · Vitaliy Bezsheiko (Vitaliy-1)
- **Upstream** pkp/pkp-lib#13753 (open), this report's origin; no pull request names it
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13753`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A journal can set a "Bounce Address", which its settings say receives an
error message for any undeliverable email. Emails that a manager sends
from Settings › Users & Roles do not use it, neither those sent to whole
roles with "Notify" nor those sent to one person with "Email". On 3.4 and
later, journals and presses have a third case: the email that takes an
editor's recommendation to the deciding editors.

When one of these emails cannot be delivered, the error message goes to
the site's default address, if the administrator has set one. Otherwise
it goes to the "From" address: the journal's principal contact for
"Notify", the person who wrote the email for the other two. Nothing on
screen says so, and the journal cannot change it.

It concerns only sites whose administrator has turned on
`allow_envelope_sender` in the configuration file. It is off by default,
and the "Bounce Address" box is not offered without it.

## Impact

- **Lost**: the journal is not told, in the mailbox it chose, which of
  these emails failed and which addresses are out of date.
- **Who**: journals with a "Bounce Address". It matters most for
  "Notify", which can write to every user of a role at once and so meets
  the most outdated addresses.
- **Way round**: none on screen. The error messages can be read only by
  whoever has the mailbox they go to: a colleague's own, or one of the
  site's that the journal may not be able to open.

Low: the fault stops no email, only the error messages go to another
mailbox, and the setting it needs is off by default.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` (OMP and OPS the same, their
  names in brackets). The journal's principal contact is Ramiro Vaca,
  `rvaca@mailinator.com`.
- In `config.inc.php`, under `[email]`: `allow_envelope_sender = On`.
- A mail catcher that shows an email's `Return-Path` header (Mailpit,
  MailHog or similar). That header holds the address delivery errors go
  to.

Setting up:

1. Sign in as `admin`. Open Administration › "Site Settings" › "Site
   Setup" › "Bulk Emails", tick "Journal of Public Knowledge" ["Public
   Knowledge Press", "Public Knowledge Preprint Server"] and press
   "Save". Sign out.
2. Sign in as `dbarnes`. Open Settings › Workflow › "Emails". Under
   "Advanced", type `bounces@mailinator.com` in "Bounce Address" and
   press "Save".

"Notify":

3. Open Settings › Users & Roles › "Notify". Tick "Section editor"
   ["Series editor", "Moderator"], type "Editorial meeting" in "Subject"
   and "The editors meet on Friday." in "Email", press "Save", then "Send
   Email" in the window that opens.

"Email":

4. On the "Users" tab, open the menu at the end of David Buskins's row
   and choose "Email". Type "Your account" in "Subject" and a sentence in
   "Body", and press "Send Email".

A workflow email, to compare:

5. Open submission 4 [9, 1]. [OMP: book 9 opens at "Internal Review", so
   press "Submission" in the menu on the left first.] Under
   "Participants", open David Buskins's menu and choose "Notify". Choose
   the predefined message "Discussion (Submission)" ["Discussion
   (Submission)", "Discussion (Production)"], type a sentence and press
   "Notify".

The recommendation (OJS and OMP):

6. Sign out and sign in as `minoue`, who may only recommend on submission
   2 [6]. Open it, press "Change decision" (the dataset holds an earlier
   recommendation), then "Recommend Accept", and on the page that opens
   press "Record Decision".

Reading the emails:

7. Load any page once or twice, so that the queued emails of step 3 go
   out, and read the `Return-Path` of each email in the mail catcher.

**Expected** Every email has `Return-Path: <bounces@mailinator.com>`.

**Observed** Only the workflow email has it:

```
Step 3, "Editorial meeting" (3 emails)  Return-Path: <rvaca@mailinator.com>
Step 4, "Your account"                  Return-Path: <dbarnes@mailinator.com>
Step 5, the workflow email              Return-Path: <bounces@mailinator.com>
Step 6, the recommendation              Return-Path: <minoue@mailinator.com>
```

With a default address of the site also set (`default_envelope_sender`),
the emails of steps 3 and 4 have that address.

## Cause

`Mailer::setEnvelopeSenderDefault()` (pkp-lib, `classes/mail/Mailer.php`)
reads the bounce address from the journal the email carries:

```php
$context = $data[Mailable::DATA_KEY_CONTEXT] ?? null;
if ($context && $sender = $context->getData('envelopeSender')) {
    $message->sender($sender);
    return;
}
```

An email carries its journal when the sending code passes the journal
(the `Context`) to the constructor of the `Mailable`, as the code behind
the workflow email of step 5 does. The four senders below call
`new Mailable()` without it, though each of them has the journal or its
ID at hand, so their emails do not get the journal's "Bounce Address".

- "Notify": `BulkEmailSender::handle()`, which holds `$this->contextId`
  (on screen).
- "Email": `UserEmailForm::execute()` (on screen).
- The recommendation: `IsRecommendation::addRecommendationQuery()`, which
  is given `$context` (on screen).
- The author's "Comments for the Editor", emailed to the editors at
  submission: `addQuery()` in `classes/editorialTask/Repository.php`
  (3.5: `classes/query/Repository.php`), which is given `$contextId`
  (code).

"Notify" never used the address: up to 3.3 it built a plain `Mail`
instead of the `MailTemplate` that applies it. "Email" and the
recommendation used it in 3.3 and lost it in 3.4, when they moved to
`Mailable`.

## Proposed fix

Pass the journal to the constructor at the four places
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/users-roles-mail-ignores-bounce-address/fix.diff),
with a unit test):

```diff
 // jobs/bulk/BulkEmailSender.php, handle()
+        $context = app()->get('context')->get($this->contextId);
+
         foreach ($users as $user) {
-            $mailable = new Mailable();
+            $mailable = new Mailable([$context]);

 // controllers/grid/settings/user/form/UserEmailForm.php, execute()
-        $mailable = new Mailable();
+        $mailable = new Mailable([$request->getContext()]);

 // classes/decision/types/traits/IsRecommendation.php, addRecommendationQuery()
-        $mailable = new Mailable();
+        $mailable = new Mailable([$context]);

 // classes/editorialTask/Repository.php, addQuery()
+        $context = app()->get('context')->get($contextId);
+
         foreach ($task->participants()->get() as $participant) {
 ...
-            $mailable = new Mailable();
+            $mailable = new Mailable([$context]);
```

Loading the journal by its ID inside the job is what the `ReviewReminder`
and `EditorialReminder` jobs do.

Tried on `main` on all three apps: every email of the Steps now has
`Return-Path: <bounces@mailinator.com>`, "Notify" also when its job is run
from the command line. The address stays as it was where it should:
with no "Bounce Address" saved, with `allow_envelope_sender` off, and with
the site's own address forced (`force_default_envelope_sender`). The
change to "Comments for the Editor" was in place but not driven.

**Alternatives**

- Let the `Mailer` fall back to the journal of the current request: a
  queued job can run in a request to another journal, or from the
  command line with no journal at all, so "Notify" would still go wrong.

**What goes with it**

- One change in the text: a placeholder for the journal typed into one of
  these emails, such as `{$contextName}`, is now replaced by its value,
  as in other emails. Today it is sent as typed. "Notify" and "Email" do
  not offer placeholders.
- The remaining bare `new Mailable()`, in `ScheduledTaskHelper`, writes
  to the site administrator and is not changed.
- Backport: on 3.5 `addQuery()` is in `classes/query/Repository.php`; the
  rest applies as it is. On 3.4 it is in `classes/query/QueryDAO.php`,
  and that version loads the journal with `Services::get('context')`,
  so the test has to replace the journal service there instead of in the
  `app()` container. 3.3 is left out: its "Notify" is other code, which
  would have to set the journal's address on its plain `Mail` with
  `setEnvelopeSender()`. The effort below counts `main` only.
- Test: the diff extends `BulkEmailSenderTest` to check that the email
  carries its journal. Run on OJS, it passes with the fix and fails on
  today's code.
- No stored data is affected.

Small: the same argument added at four places in pkp-lib, and a unit test
that is in the diff.

## Evidence

- Kept script: [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/users-roles-mail-ignores-bounce-address/walk.js)
  with [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/users-roles-mail-ignores-bounce-address/lib.js),
  on an install loaded from the default dataset:
  `PROBE_FEATURE=<f> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/users-roles-mail-ignores-bounce-address/walk.js`
  (3.5: `PKP_E2E_LINE=stable-3_5_0` in front). The argument `rec` walks
  the recommendation; `nb` the cases the fix must leave alone, and
  "Notify" with its job run from the command line. The script sets
  `allow_envelope_sender` itself.
- Walked on PostgreSQL, PHP 8.3, PKP's default dataset (pkp/datasets
  bb3985ed, 2026-12-30). The Steps: OJS, OMP and OPS on `main` and 3.5,
  the same result on all six. The recommendation: OJS and OMP on `main`
  and 3.5; OPS has no recommendations. The site's default address: OJS
  on `main`, with `nb`. MySQL not checked; no query is involved.
- Tips. main: OJS 8de502dab7, OMP 767166696, OPS 824447c283, pkp-lib
  df3295ba5e. 3.5: OJS 1838d13871, OMP 079b6c4f8, OPS 807f78b9f5, pkp-lib
  8b5600c3fc. 3.4: OJS de05379a4d, OMP 6647ac79c, OPS 41b29a3db3, pkp-lib
  9291a7c93e. 3.3: OJS 6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691, pkp-lib
  5dcf8d6e51.
- Fix trial on `main`:
  `node bin/try-fix.js apply shared/playwright/checks/issues/users-roles-mail-ignores-bounce-address/fix.diff <app>`,
  the script in its three modes, then `revert` with the same arguments.
- The unit test needs an install with a `config.inc.php`:
  `php lib/pkp/lib/vendor/bin/phpunit -c lib/pkp/tests/phpunit.xml lib/pkp/tests/jobs/bulk/BulkEmailSenderTest.php`.
- 3.4 (code): the same bare `new Mailable()` in `BulkEmailSender`,
  `UserEmailForm`, `IsRecommendation` and `QueryDAO::addQuery()`, and the
  same `Mailer::setEnvelopeSenderDefault()`.
- 3.3 (code): `PKPEmailHandler::create()` queues a plain `new Mail()`,
  whose envelope sender is only the site's default; `MailTemplate`
  applies the journal's address. `UserEmailForm` and `RecommendationForm`
  use `MailTemplate` and `SubmissionMailTemplate`, which take the journal
  from the request.
- Introduced: `git log -S` on the bare constructor. 640018cfbe also turned
  the plain `Mail` of "Notify" into a bare `Mailable`; b955992f65
  (`pkp/pkp-lib#8827`, 2023) moved it into the job as it was; ebfbe7fb4b
  (`pkp/pkp-lib#9241`, 2023) gave the recommendation a `Mailable` of its
  own, bare too. The `Mailer` has read the address from the email's
  journal since `pkp/pkp-lib#8201` (2022-09-19).
- Reach: a search of the three apps, their plugins and pkp-lib for emails
  built without their journal (`new Mailable()`).
- Tracker search (2026-12-31), pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and
  pkp/ui-library, by "bounce address", "envelope sender",
  `allow_envelope_sender`, `BulkEmailSender`, `UserEmailForm` and
  `MessageSendingFromContext`.
  `pkp/pkp-lib#10945` (open) asks for a clearer "Bounce Address" setting
  when the site's address is forced.
- Not driven: the "Comments for the Editor" email.
