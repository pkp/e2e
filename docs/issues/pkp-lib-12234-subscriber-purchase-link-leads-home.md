# A reader with an unpaid or expired subscription presses "Purchase New Subscription" and lands on the home page

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** no PR, for `pkp/pkp-lib#2962` · [d53574120e](https://github.com/pkp/ojs/commit/d53574120e8a6883afb868a69fca627b66021fd9) · 2017-11-16 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#12234 (open), this report's origin; no pull request names it
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), the row of `pkp/pkp-lib#12234`
- **Checked** 2026-12-11, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A signed-in reader who already has an individual subscription to the
journal, in any status, opens "Subscriptions" and presses "Purchase New
Subscription". They land on the journal's home page with no message.
The readers who press it are those whose subscription is unpaid (they
left the online payment unfinished, or chose to pay by the journal's
manual method) or has expired: they come back to buy, and the link sends
them away. A reader with no individual subscription buys as usual.

Paying or renewing works only from "My Subscriptions", which nothing on
"Subscriptions" or the home page names and a new journal's menus do not
list. A reader who does not know that page has to ask the journal to
delete their subscription so that they can buy again.

## Impact

- **Lost:** the reader's payment or renewal, and their time; nobody is
  told.
- **Who:** signed-in readers of a journal that requires subscriptions and
  sells them online, who hold an individual subscription that is unpaid,
  expired, running, or set by a manager to a status such as "Needs
  Information". A reader whose access has ended and who opens a locked
  article is sent to "Subscriptions" and meets the link there. The
  payment method makes no difference.
- **Way round:** "My Subscriptions", reached by a menu item the journal
  adds or by its address, offers "Purchase" for an online payment left
  unfinished and "Renew" for an expired subscription.

Medium: buying or renewing fails silently from the page that offers it,
and the reader can still pay or renew on "My Subscriptions" once they
find it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` (journal `publicknowledge`).
- As `rvaca` (Journal manager):
  1. Settings › Distribution › "Access": "The journal will require
     subscriptions to access some or all of its contents.", "Save".
  2. Settings › Distribution › "Payments": tick "Enable", "Currency" "US
     Dollar", "Payment Plugins" "Paypal Fee Payment"; under "Paypal Fee
     Payment" tick "Test Mode" and fill "Account Name", "Client ID" and
     "Secret" with a PayPal sandbox app's (any text serves up to step 4),
     "Save".
  3. "Payments" in the side menu › "Subscription Types" › "Create New
     Subscription Type": Name "Online Year lt11c", Cost `10`, "US
     Dollar", "Online", Duration `12`, "Individual (users are validated
     via login)", "Save".
  4. "Payments" › "Individual Subscriptions" › "Create New Subscription":
     find `dphillips` under "Locate a User" and choose him, "Online Year
     lt11c", "Status" "Active", "Start date" `2025-01-01`, "End date"
     `2025-12-31`, "Save".
  5. The same for `ddiouf`, "Active", `2026-01-01` to `2027-12-31`, and
     for `dsokoloff`, "Needs Information", `2026-01-01` to `2026-12-31`.

An unfinished payment:

1. Sign in as `ccorino` (a Reader with no subscription).
2. Open "Subscriptions":
   `/index.php/publicknowledge/en/about/subscriptions` (a new journal's
   menus have no item for it).
3. Under "Individual Subscriptions" press "Purchase New Subscription".
   "Purchase Individual Subscription" opens.
4. "Subscription Type" "Online Year lt11c (10.00 USD)", "Save". OJS
   stores the subscription as "Awaiting Online Payment" and hands over to
   PayPal; with made-up PayPal values it shows "A transaction error
   occurred. Please contact the journal manager for details." instead.
5. At PayPal, press "Cancel and return to Journal of Public Knowledge",
   which opens the journal's home page. (Without a PayPal sandbox app,
   skip this step.)
6. Open "Subscriptions" again and press "Purchase New Subscription"
   under "Individual Subscriptions".
7. Open "My Subscriptions": `/index.php/publicknowledge/en/user/subscriptions`.
8. Press "Purchase" in the subscription's row.

Other subscriptions:

9. Sign in as `dphillips` (expired); open "Subscriptions" and press
   "Purchase New Subscription" under "Individual Subscriptions".
10. Open "My Subscriptions".
11. The same as step 9 as `ddiouf` (running), then as `dsokoloff`
    ("Needs Information").

**Expected.** Steps 6, 9 and 11 open "My Subscriptions", which says why
no second subscription can be bought and shows the reader's own, with
"Purchase" or "Renew" where there is something to pay.

**Observed.** Steps 6, 9 and 11 answer with a redirect to the journal's
home page, which shows the current issue and no message:

```
302 /index.php/publicknowledge/en/user/purchaseSubscription/individual
200 /index.php/publicknowledge/en/index
```

Step 7 lists the subscription as

```
Online Year lt11c | Awaiting Online Payment | Purchase
```

and its "Purchase" (step 8) goes to the PayPal hand-over again. Step 10
lists `dphillips`'s as "Online Year lt11c | Expired: 2025-12-31" with
"Renew" and "Purchase".

## Cause

`UserHandler::purchaseSubscription()` refuses a second individual
subscription to the same journal, and does it by sending the reader to
the journal's home page
([L184–L187](https://github.com/pkp/ojs/blob/b1ec034783415a1128538034d13af760cded07e7/pages/user/UserHandler.php#L184-L187)):

```php
// Ensure user does not already have an individual subscription
if ($subscriptionDao->subscriptionExistsByUserForJournal($user->getId(), $journal->getId())) {
    $request->redirect(null, 'index');
}
```

`payPurchaseSubscription()` has the same check
([L268–L271](https://github.com/pkp/ojs/blob/b1ec034783415a1128538034d13af760cded07e7/pages/user/UserHandler.php#L268-L271)).
`subscriptionExistsByUserForJournal()` counts the reader's individual
subscriptions whatever their status or dates, and the payment method
plays no part. The rule is right: one reader holds one individual
subscription per journal, and the existing one is paid or renewed from
its row. The destination is wrong. The check sent the reader to the user
home in OJS 2, to the dashboard after 2013, and to the journal's home
page since
[0a8f26026e](https://github.com/pkp/ojs/commit/0a8f26026ebe0f03cd7fbe3b50592258fe9f1ddc)
(2017, `pkp/pkp-lib#1816`); none of these shows the subscription or says
why.

For years no screen led there: "My Subscriptions" shows its "Purchase
New Subscription" only to a reader without an individual subscription
([`userSubscriptions.tpl`](https://github.com/pkp/ojs/blob/b1ec034783415a1128538034d13af760cded07e7/templates/frontend/pages/userSubscriptions.tpl#L123-L128),
the `{elseif $paymentsEnabled}` branch). d53574120e added the same link
to "Subscriptions" for every signed-in reader
([`subscriptions.tpl`](https://github.com/pkp/ojs/blob/b1ec034783415a1128538034d13af760cded07e7/templates/frontend/pages/subscriptions.tpl#L49-L55),
`{if $isUserLoggedIn}`), so a reader who has a subscription now meets
the check from a link.

The same link fails in another state, for another reason:
[pkp-e2e#389](https://github.com/pkp/e2e/issues/389) reports it leading
home on a journal that does not require subscriptions. Its fix (a
publishing-mode check on "Subscriptions") does not reach this case, and
this one does not reach that.

Reach:

- Unpaid ("Awaiting Online Payment"), expired, running ("Active") and
  "Needs Information": checked on screen. "Awaiting Manual Payment",
  "Needs Approval" and "Other, See Notes" take the same path (code).
- A locked article or issue sends a signed-in reader without access to
  "Subscriptions" (`ArticleHandler`
  [L698](https://github.com/pkp/ojs/blob/b1ec034783415a1128538034d13af760cded07e7/pages/article/ArticleHandler.php#L698),
  `IssueHandler`
  [L319](https://github.com/pkp/ojs/blob/b1ec034783415a1128538034d13af760cded07e7/pages/issue/IssueHandler.php#L319))
  (code).
- `payPurchaseSubscription()`: met when a purchase form is sent after the
  subscription exists (a second tab, the browser's Back) (code).
- Institutional subscriptions have no such check; a reader may hold
  several. Not affected.
- PayPal's "Cancel and return" leads to the journal's home page
  (`PaypalPaymentForm::display()`, `cancelUrl`) for every kind of fee.
  It is where the reader is after step 5, and not this fault.

## Proposed fix

Proposal: keep the check, send the reader to "My Subscriptions" instead
of the home page, and have that page say why, in the words OJS already
has for this refusal
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/subscriber-purchase-link-leads-home/fix.diff)).
In `UserHandler`, both checks:

```diff
                 if ($subscriptionDao->subscriptionExistsByUserForJournal($user->getId(), $journal->getId())) {
-                    $request->redirect(null, 'index');
+                    $request->redirect(null, 'user', 'subscriptions', null, ['subscriptionExists' => 1]);
                 }
```

`subscriptions()` passes the flag on
(`'subscriptionExists' => (bool) $request->getUserVar('subscriptionExists')`),
and `userSubscriptions.tpl` shows it above the reader's subscription
with the front end's notice component, as `search.tpl` shows "No
results":

```smarty
{if $subscriptionExists && $userIndividualSubscription}
	{include file="frontend/components/notification.tpl" type="notice" messageKey="user.subscriptions.form.subscriptionExists"}
{/if}
```

The message is the purchase form's own, "This user account already has
an individual subscription.", so no new text is needed. The handler owns
the rule, so the change covers every way in: the link on
"Subscriptions", a bookmarked purchase address, and a stale purchase
form. "My Subscriptions" is where the code base already keeps a reader's
subscription: the institutional purchase page's "Cancel" returns there,
and `OJSPaymentManager` makes it the request page of a renewal payment.
Tried on `main`: with the fix, steps 6, 9 and 11 open "My
Subscriptions" with the message above the subscription's row, and a
reader with no subscription still gets "Purchase Individual
Subscription" from the same link.

On "My Subscriptions" the rows for "Awaiting Manual Payment", "Needs
Information", "Needs Approval" and "Other, See Notes" offer no button.
That is right: each waits for the journal (a manual payment to be
recorded, a manager's decision), and the page shows the status, the
table that explains it and the journal's subscription contact. The
message tells the reader why the purchase brought them there.

The link on "Subscriptions" stays as it is, and hiding it from readers
who have a subscription is not part of this change: with the fix it
leads them to their own subscription and says why, which is what they
need, and hiding it would need `AboutHandler` to load each reader's
subscription for no further gain.

**Alternatives:**

- A passing notification (`createTrivialNotification()`, as the
  back-end handlers use). The reader's pages do not show those; it
  would wait unseen until the reader next opens the back end.
- Hide the link on "Subscriptions" alone. It leaves the typed address
  and a stale form going home.
- Resume the payment straight from the purchase link. It fits only the
  unpaid case; an expired or held subscription needs another answer,
  which "My Subscriptions" already gives.

**What goes with it:**

- No data repair: nothing is stored wrong.
- Applies as written to 3.5 and 3.4 (the diff applies to both); on 3.3
  the same lines are in `UserHandler.inc.php`.
- A test: a scenario that leaves a purchase unpaid, presses "Purchase
  New Subscription" on "Subscriptions", and expects "My Subscriptions"
  with the message and the subscription's "Purchase".

Small: one redirect in two places, one template variable and one
include, with existing text and components.

## Evidence

- Kept walk:
  [`shared/playwright/checks/issues/subscriber-purchase-link-leads-home/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/subscriber-purchase-link-leads-home/walk.js)
  (helpers in `lib.js` beside it), on an install reset to the default
  dataset; run with
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/subscriber-purchase-link-leads-home/walk.js`
  (3.5: `PKP_E2E_LINE=stable-3_5_0` in front). `MODE=nb` walks only the
  control case, `ckwantes` (no subscription) pressing the same link. The
  fix: `node bin/try-fix.js apply shared/playwright/checks/issues/subscriber-purchase-link-leads-home/fix.diff ojs`,
  the walk and `MODE=nb` again, then `revert` and `MODE=nb` once more.
- Walked on `main` and on `stable-3_5_0`: both answered steps 6, 9 and 11
  with `302` to `/index.php/publicknowledge/en/index`. With fix.diff on
  `main`, they answered `302` to
  `/index.php/publicknowledge/en/user/subscriptions?subscriptionExists=1`,
  which showed "This user account already has an individual
  subscription." above the row; `ckwantes` opened "Purchase Individual
  Subscription" with the fix in and out.
- The PayPal boxes held made-up values, so step 4 ended on OJS's error
  page ("PayPal transaction exception: Authentication failed due to
  invalid authentication credentials…" in the server log) and step 5 was
  not taken. `UserIndividualSubscriptionForm::execute()` stores the
  subscription before it calls the payment method.
- Tips: OJS `main`
  [b1ec034783](https://github.com/pkp/ojs/commit/b1ec034783415a1128538034d13af760cded07e7)
  (lib/pkp 8b5643375d); `stable-3_5_0`
  [de74352074](https://github.com/pkp/ojs/commit/de7435207456b8d4ef51ca1268f8d0cbc7e2d001)
  (lib/pkp ce61febf00); `stable-3_4_0`
  [792fe5d38b](https://github.com/pkp/ojs/commit/792fe5d38b112ddef71db1a96198601834eb5082);
  `stable-3_3_0`
  [8c435cf489](https://github.com/pkp/ojs/commit/8c435cf48938fccb9bd6b69cee24c5efb2f7962a).
  Dataset pkp/datasets 3369007d (2026-12-10), PostgreSQL, PHP 8.3;
  nothing here depends on the database.
- Code reads: on 3.5 (walked too), 3.4 and 3.3 the two checks redirect
  to `index` (3.4 `UserHandler.php` L184–L187 and L268–L271, 3.3
  `UserHandler.inc.php` L160–L163 and L236–L239), `subscriptions.tpl`
  offers the link under `{if $isUserLoggedIn}` and `userSubscriptions.tpl`
  has the same "Purchase" and "Renew" buttons.
- Introduced: `git blame` on the redirect reaches 665ed1f925 (2021,
  `pkp/pkp-lib#5678`, the PSR12 reformat); `git log -L` gives
  `Request::redirect(null, 'user')` in 15d9c81d77 (2009), `'dashboard'`
  in e946cefa61 (2013) and `'index'` in 0a8f26026e (2017-10-05,
  `pkp/pkp-lib#1816`). The link on "Subscriptions" came in d53574120e
  (2017-11-16, "Provide purchase links from About page"), committed
  without a pull request.
- Upstream searched 2026-12-11 in pkp/pkp-lib, pkp/ojs and
  pkp/ui-library (the symptom's words, "Awaiting online payment",
  `purchaseSubscription`, `subscriptionExistsByUserForJournal`, the
  form's "already has an individual subscription"): only the origin
  matches.
- Not walked: the PayPal round trip, a second online payment method
  (OJS ships only PayPal), and the statuses marked "(code)" in the Cause.
