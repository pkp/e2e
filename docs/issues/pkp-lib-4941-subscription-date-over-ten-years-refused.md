# A subscription that started more than ten years ago cannot be edited without changing its start date

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** not traced to a pull request; present since the first subscription code, [d76dc5eb75](https://github.com/pkp/ojs/commit/d76dc5eb754385bc3e5cc2fece7773a3ab4704f7) (2005-02-19)
- **Upstream** pkp/pkp-lib#4941 (open), this report's origin
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#4941`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A journal manager opens a subscription that a library or reader has held
for more than ten years, changes anything in it, such as the reference
number or the status, and presses "Save". The window refuses with
"Please select a valid subscription start date.", although the date is
real and nobody touched it.

The change can be saved only by replacing the true start date with one
inside the limit, which counts calendar years: in 2026, 1 January 2016 or
later. A manager entering such an old subscription for the first time is
refused too. So is any edit of a subscription whose end date lies more
than ten years ahead, a date "Renew" itself can set.

The refusal changes nobody's access, but a change meant to give or end
access, such as a new status, stays unsaved.

## Impact

- **Lost.** The change the manager wanted to save, or the true start
  date if they replace it to get the change saved. The message does not
  mention a limit.
- **Who.** A Journal Manager or Subscription Manager of a journal with
  subscriptions running for more than ten years. "Renew" keeps the start
  date, so a subscription renewed every year passes the limit in time,
  and every 1 January the subscriptions of one more start year pass it.
  An end date that far ahead takes a long term, or several renewals in
  advance.
- **Way round.** For an old start date, only the false date. For a far
  end date, type one earlier by the type's duration, save, and press
  "Renew", which puts the true date back (twice the duration and two
  renewals if once is not enough). No paid term is lost, but every later
  edit needs the same detour.

Medium: a task fails with a misleading message, but only on long-running
subscriptions, and there is a way round on screen, at the cost of the
true start date. It would be high if there were no way to save the change at
all.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main`, journal `publicknowledge`. It
  has no institution and no subscription type, so these are made on
  screen as `rvaca` (Journal manager):
  - Settings › Institutions › "Add Institution", twice: "lt31c
    University Library" with the IP range 192.0.2.10, and "lt31c City
    Library" with 192.0.2.20.
  - The "Subscriptions" page (`/index.php/publicknowledge/en/payments`)
    › "Subscription Types" › "Create New Subscription Type": "lt31c
    Institutional Year", "US Dollar", "Cost" 100, "Format" "Online",
    "Duration" 12, "Institutional", "Save".
  - "Institutional Subscriptions" › "Create New Subscription": user
    `ccorino`, that type, "Active", "Start date" 2024-06-01, "End date"
    2027-06-01, institution "lt31c University Library", "Save".
- The start date of that subscription set back to 2014 in the database,
  because the window refuses to store one that old. It stands for a
  subscription entered in 2014:

  ```sql
  UPDATE subscriptions SET date_start = '2014-06-01' WHERE subscription_id = 1;
  ```

The dates are for 2026. In a later year, move every year in the
preconditions, steps and results on by the difference.

Editing an old subscription:

1. As `rvaca`, on "Institutional Subscriptions", press "Edit" on "lt31c
   University Library", type "PO-1" in "Reference Number" and press
   "Save".

Editing after a renewal (every step on screen):

2. Press "Create New Subscription": user `dsokoloff`, the same type,
   "Active", "Start date" 2026-06-01, "End date" 1 June of the year ten
   years from now (2036-06-01 in 2026), institution "lt31c City Library",
   "Save".
3. Press "Renew" on "lt31c City Library", then "OK".
4. Press "Edit" on the same row, type "PO-2" in "Reference Number" and
   press "Save".

Entering an old subscription:

5. Press "Create New Subscription": user `ckwantes`, the same type,
   "Active", "Start date" 1 June twelve years back (2014-06-01 in 2026),
   "End date" 2027-06-01, institution "lt31c University Library", "Save".

**Expected.** Steps 1, 4 and 5 save, with the dates as they are.

**Observed.** Step 1 leaves the window open, with "Please select a valid
subscription start date." as a passing notice and beside "Start date",
which still shows 2014-06-01. The reference number is not saved. Step 2
saves, and step 3 moves the end date to 1 June eleven years from now
(2037-06-01 in 2026). Step 4 is refused with "Please select a valid
subscription end date.". Step 5 is refused with the start date's message.

Control: before the SQL line, the same edit of the first subscription
saves. After step 1's refusal, typing 2017-06-01 as the start date in the
open window saves it, with the reference number. In 2026 a new
subscription starting on 2016-01-01 is saved and one starting on
2015-12-31 is refused.

## Cause

`SubscriptionForm::readInputData()` (OJS
`classes/subscription/form/SubscriptionForm.php`, lines 148–153 and
165–170) accepts a date only when its year lies between
`date('Y') + SUBSCRIPTION_YEAR_OFFSET_PAST` and
`date('Y') + SUBSCRIPTION_YEAR_OFFSET_FUTURE`, the constants "-10" and
"+10" of `classes/subscription/Subscription.php` (lines 37–38). The check
runs on every save, so a stored date that was accepted once is refused
when the years have moved on.

The limit belonged to a control that is gone. The form used to have year
drop-downs built from the same two constants, and the check repeated
their range. In 2017, for `pkp/pkp-lib#1816`, date pickers that take any
year replaced them, in the individual window with
[eff0e771df](https://github.com/pkp/ojs/commit/eff0e771df965eb327ab1e878f4bbb2405c80557)
and in the institutional one with
[dda880cd1c](https://github.com/pkp/ojs/commit/dda880cd1cb69df7b0325b2fd215952c68654a79).
The check stayed. `fetch()` still assigns `yearOffsetPast` and
`yearOffsetFuture` (lines 98–99), which no template reads.

The year check cannot simply be deleted: a real date check has to replace
all three. It is the only one that stops a value that is no date, for
which `strtotime()` returns false and `date()` then gives 1970. The month
and day checks after it pass for any value.

Reach:

- The institutional window: creating and editing walked on screen.
- The individual window: the same `readInputData()`, read in the code.
- Renewals never meet the check. `SubscriptionDAO::_renewSubscription()`
  keeps the start date and adds the type's duration to the end date, or
  to today when the subscription has expired. It serves the manager's
  "Renew" (on screen, before expiry) and a reader's paid renewal
  (`OJSPaymentManager`, read in the code).
- Access is decided by comparing the stored dates with today
  (`isValidIndividualSubscription()`,
  `isValidInstitutionalSubscription()`), with no such limit: read in the
  code.

## Proposed fix

Drop the ten-year limit and check that the value is a date, with the
rule the issue form already uses for "Date Published"
(`IssueForm::validate()`, `date_format:Y-m-d`). One check per date
replaces the three; the end date's is the same
([`fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/subscription-date-over-ten-years-refused/fix.diff),
against the OJS root):

```diff
-            (the year, month and day checks on dateStart)
+            $this->addCheck(new \PKP\form\validation\FormValidatorCustom($this, 'dateStart', 'required', 'manager.subscriptions.form.dateStartValid', fn ($dateStart) => ValidatorFactory::make(['value' => $dateStart], ['value' => ['date_format:Y-m-d']])->passes()));
```

The line needs `use PKP\validation\ValidatorFactory;` at the top of
`SubscriptionForm.php`, which the diff adds. The diff also removes the
two constants and the two template variables, which nothing in OJS or its bundled plugins reads any more. The date
picker always submits `Y-m-d`, whatever format the box shows (lib/pkp
`js/controllers/form/FormHandler.js`, `altFormat`).

Tried on OJS `main`: steps 1, 4 and 5 save and the old dates stay as they
were. Empty dates, and dates given for a non-expiring type, are still
refused with their own messages, and ordinary dates save as before.

**Alternatives**

- Raise the two constants: the same refusal comes back later, and the
  message still calls a real date invalid.
- Check the limit only on a date the manager changed: it frees old
  records, but still refuses entering an old subscription.

**What goes with it**

- The limit also caught some mistyped years (2062 for 2026), which would
  now save. The check that the end date is not before the start date,
  proposed in
  [U51-A21](https://github.com/pkp/e2e/blob/main/docs/issues/U51-A21-subscription-end-before-start-saved.md),
  catches a start year typed too late or an end year typed too early.
  Both fixes change the same lines, so the second one to go in has to be
  placed by hand.
- No data repair: a start date already changed to satisfy the form cannot
  be recovered.
- Backport to `stable-3_5_0` and `stable-3_4_0`: the diff's
  `SubscriptionForm.php` part fits both. Leave out its `Subscription.php`
  part: the list at the end of that file still turns the two constants
  into global ones and would stop with an error without them. The 3.4
  issue form has no `date_format` rule to point to, but
  `ValidatorFactory` is there under the same name.
- `stable-3_3_0`: the diff does not fit, since `SubscriptionForm.inc.php`
  has no namespaces and the constants are plain `define()`s. If 3.3 is to
  be fixed, the same check is written there by hand, as
  `new FormValidatorCustom(…)` calling `ValidatorFactory::make(…)` after
  `import('lib.pkp.classes.validation.ValidatorFactory');`, as lib/pkp's
  `APIHandler.inc.php` does.
- Test: an e2e scenario that enters a subscription with a start date
  twelve years back, then edits it, and expects both to save.

Small: one form class, following a check the issue form already has, and
one test.

## Evidence

- Script: [`walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/subscription-date-over-ten-years-refused/walk.js)
  (helpers in [`lib.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/subscription-date-over-ten-years-refused/lib.js)),
  the preconditions, the steps and the controls, on an install freshly
  loaded from the default dataset; it counts its years from the day it
  runs:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/subscription-date-over-ten-years-refused/walk.js`.
  With `neighbour` as its last argument it takes the cases the fix must
  leave alone: empty dates, a non-expiring type given dates, ordinary
  dates. Those gave the same results with the fix in and out.
- Fix tried with `node bin/try-fix.js apply shared/playwright/checks/issues/subscription-date-over-ten-years-refused/fix.diff ojs`.
- The SQL line writes what `SubscriptionForm::execute()` stored when the
  subscription was entered in 2014: the date as typed, in `date_start`.
- Commits checked: OJS `main`
  [8de502dab7](https://github.com/pkp/ojs/commit/8de502dab72210a78e074e2b21479a29a40d015e)
  (lib/pkp df3295ba5e); `stable-3_5_0`
  [1838d13871](https://github.com/pkp/ojs/commit/1838d138711154e391d60d988a85c57aefb286f5)
  (lib/pkp 8b5600c3fc); `stable-3_4_0`
  [de05379a4d](https://github.com/pkp/ojs/commit/de05379a4dd36111f13612a75a7cb7c79e0f94cd);
  `stable-3_3_0`
  [6cf2a862e6](https://github.com/pkp/ojs/commit/6cf2a862e66d04fe5301a9025f9a973f0f6dc61e).
  Dataset pkp/datasets bb3985ed (2026-12-30), PostgreSQL; the check runs
  in PHP before anything is stored.
- On 3.5 the same steps gave the same results. 3.4 and 3.3 were read in
  the code: the same year check in `readInputData()`, behind the same
  date pickers. On 3.3 the institutional window also holds the IP
  ranges, so those cannot be updated either.
- Two statements in `pkp/pkp-lib#4941` differ from what was seen. A
  comment there puts the limit on the span between the two dates; each
  date is measured against today's year instead. The issue also says that
  correcting the date after the refusal brings a complaint about the
  domain; on `main` and 3.5 the corrected date saved.
- Upstream: pkp/pkp-lib, pkp/ojs and pkp/ui-library were searched for the
  symptom, the constants and `SubscriptionForm`; no other issue or pull
  request is about this limit.
- Not driven: the individual window; the way round for a far end date as
  one sequence (saving 2036-06-01 as the end date and "Renew" adding a
  year to it were); "Renew" on an expired subscription; "Renew" and
  "Delete" on a subscription with an old start date, and a reader's
  access under one (all read in the code); the diff on 3.5 and 3.4,
  checked only to fit; a mistyped year with the fix in; a value that is
  no date, which the date picker does not submit.
