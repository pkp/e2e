---
name: payments-and-apcs
status: verified
---

# Payments & APCs {OJS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal can charge money. The fee most journals charge is the
**article processing charge** (APC), which an author pays once their
article is accepted: the settings call it "Article Processing Charge",
every other screen "Publication Fee". A journal can also charge readers
for one article, one issue or a membership. A Journal Manager switches
payments on under Settings › Distribution › "Payments", with a currency
and a **payment method**: "Manual Fee Payment", where the payer reads the
journal's instructions, pays outside the app and presses a button that
tells the journal, or "Paypal Fee Payment", for paying through PayPal
(Rule 9). The fees are set on the "Payments" page's "Payment Types" tab. On
an accept decision the editor requests the APC; each author of the
submission is emailed and given a task that leads to the method's
payment page; an editor then records the fee as paid or waived from the
workflow's "Payments" menu; the article cannot be published until that
record exists; and the "Payments" page's "Payments" tab lists the
payments the journal has recorded. This spec owns the payment settings,
the fees, the method's pages and emails and the fee's record. What a
reader fee opens is [Subscriptions](U51-subscriptions.md)'s; the accept
decision's "Request Payment" page is [Editorial decision
recording](U34-editorial-decision-recording.md)'s. <sup>a</sup>

OMP does not install fees: a press has no "Payments" page, so no "Payment
Types" and no list of payments; its accept decisions have no "Request
Payment" page and its workflow no "Payments" menu. A press does show
Settings › Distribution › "Payments" with the same form and the same two
methods, which serve its direct sale of publication formats
([Monograph landing page](U69-monograph-landing-page.md) {OMP}); the tab itself behaves
as Fields and Rules 1 and 2 say, and arrives with "Manual Fee Payment"
already chosen [OMP1](#omp1).
OPS does not install payments at all: a preprint server's Settings ›
Distribution has no "Payments" tab, and nothing on a server asks for a
fee. <sup>b</sup> <sup>td1</sup>

## Actors & permissions

**Manager-level roles** here are the Journal Manager, the Editor and the
Production Editor; the Site Administrator holds a manager role in every
journal of the test installs and counts with them. The **Subscription
Manager** is the journal role of that name ([Subscriptions](U51-subscriptions.md)).
An **assigned** role is one listed on the submission's Participants panel.
The fee's **payer** is the person a payment page is for: an Author of the
submission for the APC, the reader for a reader fee. <sup>c</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Set up payments** (Settings › Distribution › "Payments"; Rules 1–3) | • Whoever opens the Settings pages ([→ settings access](U07-journal-identity-and-about-pages.md#settings-access)), on a journal and on a press <sup>c</sup> |
| **Set the fees and read the list of payments** (the "Payments" page's "Payment Types" and "Payments" tabs; Rules 4–7, 17) | • Manager-level roles and the Subscription Manager, as for the page's other tabs<br>• A manager-level role the journal created, even one without "Permit changes to Settings", which does not open row 1's tab<br>• A Site Administrator, whatever their role in the journal. One who holds only Reader there meets an "Error" window, "The current role does not have access to this operation.", on each editorial page, and closes it with "OK" ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md#a22), its A22)<br>• Everyone else is refused the page ([Subscriptions](U51-subscriptions.md), its Actors row 1) <sup>c</sup> <sup>td2</sup> |
| **Request the APC** (Rule 8) | • The deciding editor who records "Accept Submission" or "Accept and Skip Review" while the APC is in force (Rule 5), on the decision's "Request Payment" page ([Editorial decision recording](U34-editorial-decision-recording.md), its Rule 16) <sup>i</sup> |
| **Record the APC as paid, waived or unpaid** (the workflow's "Payments" menu; Rules 13–15) | • Every role the workflow opens in its editorial view while the APC is in force: manager-level roles on any submission; the assigned Section Editor and Guest Editor; the assigned assistant roles (Copyeditor, Layout Editor, Proofreader and the rest) too ⚠ [A6](#a6) ([Workflow screen & stage access](U24-workflow-screen-and-stage-access.md), its Rule 6)<br>• Author: never offered the menu in the view "My Submissions" opens. A Journal Manager who is also the submission's Author has it in the editorial view, and can record their own fee<br>• A Site Administrator who holds only Reader in the journal: not offered it <sup>c</sup> <sup>g</sup> <sup>td12</sup> |
| **Open a payment page and send the notification of payment** (Rules 9–12) | • The payer, signed in: for the APC, each assigned Author of the submission (their task and their email carry the link); for a reader fee, the reader who asked to buy ([Subscriptions](U51-subscriptions.md), its Rules 12, 28–31)<br>• A signed-out visitor is sent to the Login page first (Rule 9) <sup>c</sup> <sup>h</sup> <sup>td6</sup> |
| **Buy a membership** ("Association Membership", Rule 7a) | • Nobody through the screens ⚠ [A7](#a7)<br>• A signed-in user at the typed address of Rule 7a while payments are set up; signed out, or while they are not set up, the address fails [A9](#a9) <sup>m</sup> <sup>td13</sup> |
| **Receive the payment emails** (Side effects) | • "Payment Request Notification": each assigned Author of the accepted submission<br>• "Manual Payment Notification": the journal's principal contact <sup>k</sup> |

## Fields & validation

<a id="payments-tab"></a>
**The "Payments" tab** (Settings › Distribution › "Payments"), top to
bottom, then "Save". A group headed "Setup" holds the first three fields;
each method then has a group of its own, headed with the method's name.
Every field under "Enable" shows only while "Enable" is ticked, and both
methods' groups show whichever method is chosen. <sup>d</sup> <sup>td1</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Enable" | No | One box; on a journal "Payments will be enabled for this journal. Note that users will be required to log in to make payments.", on a press "Payments will be enabled for this press. Note that users will be required to log in to make payments."; unticked on a new journal and a new press (Rules 1, 2) |
| "Currency" | No [A5](#a5) | A list of currencies by name with no empty choice; a new journal arrives with none chosen (Rule 2), and once one is saved it can be changed but not removed |
| "Payment Plugins" | No | "Manual Fee Payment" or "Paypal Fee Payment"; a new journal arrives with none chosen, a new press with "Manual Fee Payment" [OMP1](#omp1) (Rule 2) |
| "Manual Fee Payment" group: "Manual Payment Instructions" | No | A plain text box; the manual method counts as set up only while it holds text (Rule 2), and the text is shown on its payment page (Rule 9). On a journal, spaces alone are saved as an empty box |
| "Paypal Fee Payment" group: "Test Mode" (one box, "Enable"), "Account Name", "Client ID", "Secret" | No | Plain text boxes; the PayPal method counts as set up only while "Account Name" holds text (Rule 2) <sup>v1</sup> |

<a id="payment-types-tab"></a>
**The "Payment Types" tab** (the "Payments" page, which the side menu's
"Payments" opens; its tab bar is [Subscriptions](U51-subscriptions.md)'s),
top to bottom, then "Save" and the line "Required fields are marked with an
asterisk: *" ⚠ [A4](#a4). Each box takes an amount in the journal's
currency. <sup>e</sup> <sup>td3</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Author Fees": "Article Processing Charge" | No | Under "Enter fee amounts below in order to enable author processing charges." (Rules 4, 5) |
| "Reader Fees": "Purchase Issue", "Purchase Article" | No | Under "Selected options, along with their descriptions and fees (which can be edited below), will appear in About the Journal under Policies, as well as at points where payment is required." [A1](#a1) (Rule 6) |
| "Only Restrict Access to PDF version of issues and articles" | No | A box (Rule 6) |
| "General Fees": "Association Membership" | No | Under "The Association Membership will appear in About the Journal under Policies." [A1](#a1) (Rule 7a) |

Every fee box takes a number of 0 or more, decimals allowed (Rule 4).

<a id="payments-list"></a>
**The "Payments" tab** of the "Payments" page: a list with the columns
"User", "Payment Type", "Amount" and "Timestamp" (Rule 17). Under it a
line counts the rows shown, such as "1 - 2 of 2 items", and, once more
than 10 rows show, a box "Items per page:" offers 10, 25, 50, 75 and 100
(Rule 17a). An empty list reads "No Items" and "0 - 0 of 0 items". Its
rows open nothing. <sup>f</sup> <sup>td15</sup>

<a id="payments-menu"></a>
**The workflow's "Payments" menu** (a button in the workflow header, left
of the other header buttons, while the APC is in force): pressed, it opens
a small panel holding one choice, "Publication Fee", with the options
"Waived", "Paid" and "Unpaid", and "Save" (Rules 13, 14). <sup>g</sup>

<a id="manual-page"></a>
**The manual method's payment page** on a journal, headed "Manual Fee
Payment", top to bottom (Rule 9). A press's payment page, which puts
the instructions first and "Send notification of payment" as a plain
link, is described in [Monograph landing
page](U69-monograph-landing-page.md) (its Fields, "The payment page").
<sup>h</sup> <sup>td6</sup> <sup>td16</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Title" | — | What is paid for: "Publication Fee" for the APC; "Subscription Fee ({type name})", "Purchase Article Fee" or "Purchase Issue Fee" for a reader fee; "Individual Membership Fee" at the typed membership address (Rule 7a) |
| "Fee" | — | The amount with two decimals and the currency code in brackets, such as "50.00 (USD)". The line is missing when the amount is 0: a subscription type that costs 0, or a membership with no fee set (Rule 7a) |
| The instructions | — | The "Manual Payment Instructions" text, its line breaks kept. An HTML tag typed in it, such as bold, is applied; a web address stays plain text |
| "Send notification of payment" | — | A button (Rule 10) |

## Rules & state

### Setting up payments

1. **Saving the tab.** "Save" on Settings › Distribution › "Payments"
   stores every field of the tab, the hidden ones included, and shows
   "Saved". Unticking "Enable" hides the other fields and keeps what they
   hold; ticking it again shows them filled in. On a journal the side
   menu gains "Institutions" and "Payments" on the same page as soon as
   "Enable" is saved ticked ([Navigation
   menus & site chrome](U08-navigation-menus-and-site-chrome.md), its
   Settings bullet 6). Saved unticked, "Payments" leaves the side menu
   at once, but "Institutions" stays there until the page is reloaded
   ⚠ [A12](#a12); after a reload neither shows. On a press nothing else
   on screen changes. A change left unsaved is dropped as on every
   Settings page
   ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
   its Rule 5). <sup>d</sup> <sup>td1</sup>

<a id="payments-set-up"></a>
2. **Payments set up.** A journal's payments are **set up** while
   "Enable" is saved ticked and the chosen method is itself set up:
   "Manual Fee Payment" while "Manual Payment Instructions" holds text,
   "Paypal Fee Payment" while "Account Name" holds text. No method chosen
   is not set up. "Currency" plays no part: a journal set up with no
   currency asks for its fees with no currency after the amount
   ⚠ [A5](#a5). With "Enable" ticked but the method not set up, every
   rule of this spec and of [Subscriptions](U51-subscriptions.md) behaves
   as with payments off, apart from the payment link of an earlier
   request (Rule 9); only the side menu's "Institutions" and "Payments"
   follow "Enable" alone (Rule 1). <sup>d</sup> <sup>td2</sup> <sup>v5</sup>
3. **The chosen method serves every payment.** Every payment page the
   journal shows is the method chosen when the page is opened, so a
   method changed after a fee was requested changes the page the payer
   gets for it. <sup>h</sup> <sup>l</sup>

### The fees

4. **Saving "Payment Types".** "Save" stores every box of the tab and
   shows "Your changes have been saved.". The tab opens and saves
   whatever the payment settings. <sup>e</sup> <sup>td3</sup>
   - A box holding anything but a number of 0 or more ("abc", "-5",
     "10,50") is refused: "Errors occurred processing this form" and "All
     costs must be positive numeric values (decimal points are allowed)"
     show at the top of the form, and under the refused box the message
     takes the place of the box's name (after "abc" in "Article
     Processing Charge", that name is gone; the other boxes keep theirs).
     Nothing is stored, not even the other boxes' changes, although every
     box keeps showing what was typed until the page is reloaded, which
     also brings the name back.
   - A refused amount corrected and saved without a reload is stored, and
     "Your changes have been saved." shows, but the refusal stays at the
     top and the box stays without its name until the page is reloaded
     ⚠ [A17](#a17).
   - An amount of 0 is stored as no fee: after a reload the box shows
     empty (right after "Save" it still shows "0").
   - An amount is read back as a number: "12.50" as "12.5", "1e3" as
     "1000".
   - An amount of 1000000 or more is stored too, but an "Article
     Processing Charge" that high cannot be recorded as paid (Rule 14a).

4a. **Leaving "Payment Types" unsaved.** With a box changed and not
   saved, pressing another tab of the "Payments" page asks "The data on
   this form has changed. Do you wish to continue without saving?".
   "Cancel" stays on the tab with the typed value; "OK" opens the other
   tab and drops the change. Leaving the page raises the browser's own
   question about leaving, and the change is dropped. Settings ›
   Distribution › "Payments" asks nothing (Rule 1). <sup>td3</sup>

   Right after a refused save (Rule 4) neither question comes: another
   tab opens, or the page is left, and what was typed is gone
   ⚠ [A18](#a18). Once a box is changed again, the questions are back.
   <sup>td3</sup>

5. **The APC in force.** The APC is **in force** while payments are set
   up (Rule 2) and "Article Processing Charge" holds an amount above 0.
   While it is in force: <sup>a</sup> <sup>td2</sup>
   - "Accept Submission" and "Accept and Skip Review" open on the
     "Request Payment" page ([Editorial decision
     recording](U34-editorial-decision-recording.md), its Rule 16);
   - the workflow header offers the "Payments" menu (Rule 13);
   - publishing waits for the fee's record (Rule 15).

   Removing the amount, or payments ceasing to be set up, takes all three
   away at once, whatever was requested or recorded before.
6. **Reader fees.** "Purchase Article", "Purchase Issue", "Only Restrict
   Access to PDF version of issues and articles" and "Association
   Membership" decide what a reader without a subscription is offered at
   a locked galley, as [Subscriptions](U51-subscriptions.md) says (its
   Rules 10–12 and Settings bullets 5–7); the payment page that offer
   leads to is Rule 9 here. <sup>e</sup>
7. **Fees shown in advance.** No page shows the APC or the membership
   before it is asked for, and neither About the Journal nor any other
   page lists a fee, whatever the tab's sentences say ⚠ [A1](#a1). The
   only amounts shown in advance are the reader fees, on the locked
   galley links: <sup>e</sup> <sup>td4</sup>
   - the "Purchase Article" fee on an article's links (the home page's
     current issue, the issue page, the article page), such as "Requires
     Subscription or Fee PDF (USD 5)";
   - the "Purchase Issue" fee on a "Full Issue" link (the home page's
     current issue, the issue page), such as "Requires Subscription or
     Fee PDF (USD 7)", or "Requires Subscription PDF (USD 7)" while no
     "Purchase Article" fee is set.

   With no currency chosen neither link prints an amount. <sup>td4</sup>

7a. **The membership.** Nothing on screen offers the
   "Association Membership" [A7](#a7). Typed by a signed-in user while
   payments are set up, the journal's address followed by
   "user/payMembership" opens the method's payment page with "Title"
   "Individual Membership Fee": <sup>m</sup> <sup>td13</sup>
   - with an "Association Membership" set, "Fee" reads that amount,
     such as "20.00 (USD)";
   - with none set, the page opens all the same, with no "Fee" line.

   With "Manual Fee Payment", its "Send notification of payment" emails
   the principal contact a "Manual Payment Notification" for "Individual
   Membership Fee", a fee set or not. The page that follows has no
   "Continue", and nothing records a membership: the list of payments
   reads "No Items" (Rule 17), "Individual Subscriptions" does not list
   the payer, and Users & Roles › "Edit" on the payer shows none. With
   "Paypal Fee Payment" the address opens Rule 9's PayPal page instead;
   a membership paid there is never recorded ⚠ [A13](#a13).
   Signed out, or with payments not set up, the address fails
   ⚠ [A9](#a9). <sup>m</sup> <sup>td13</sup>

### Requesting the APC

8. **The request.** Recording an accept decision with "Request
   publication fee ({amount} {currency})" chosen on its "Request Payment"
   page (or "Waive", which requests the fee all the same: [Editorial
   decision recording](U34-editorial-decision-recording.md#ojs1)) asks for
   the APC at the fee and currency of that moment: <sup>i</sup> <sup>td5</sup>
   - each assigned Author gets the "Payment Request Notification" email
     (Side effects);
   - each assigned Author's Tasks panel gains "The publication fee is due
     for payment.", with the article's title under it ([Notifications
     center & email preferences](U05-notifications-center-and-email-preferences.md),
     its Rule 2); pressing it opens the payment page (Rule 9).

   Nothing on the editorial side shows the request: the "Payments" menu
   still reads "Unpaid" (Rule 13).

### Paying

9. **The payment page.** The task's link, the email's link and what a
   reader presses to buy all open the chosen method's page for that
   payment. A reader buys with a locked galley's link, with "Save" on the
   "Purchase Subscription" form or with "Renew" on "My Subscriptions"; on
   a press, with a book file's "Purchase" link. The page needs a signed-in
   user: a signed-out visitor gets the Login page and, on a journal, once
   signed in there, the payment page. <sup>h</sup> <sup>td6</sup>
   - On a press, a visitor who presses the "Purchase" link of a book
     file for sale and signs in on the Login page it leads to does not
     reach the payment page: a Reader lands on the press's home page, a
     Press Manager on the Dashboard's "Assigned to me". The buyer finds
     the book and presses the link again, which now opens the payment
     page at once
     ([Monograph landing page](U69-monograph-landing-page.md#a18), its
     A18). <sup>td16</sup>
   - With "Manual Fee Payment" a journal's page is the one Fields
     describes.
   - With "Paypal Fee Payment" the page sends the payer on to PayPal to
     pay there. <sup>n</sup>
   - On the test installs, which reach no PayPal account, a PayPal
     payment page reads only "A transaction error occurred. Please
     contact the journal manager for details." (on a press, "… the press
     manager …"), whether "Test Mode" is ticked or not. Its heading is
     empty, its breadcrumb ends "Home /" with nothing after it, and the
     browser tab reads "| " and the journal's or press's name, with
     nothing before the bar ⚠ [A10](#a10).
     <sup>l</sup> <sup>td9</sup> <sup>v2</sup>
   - On a journal, an address naming no payment request shows the page
     "Payment" with "A payment has been requested, but the request has
     expired. Contact the Journal Manager for details."; on a press it
     ends on the bare "404 Not Found" page. <sup>td7</sup>
   - Once the chosen method is no longer set up (its instructions, or
     PayPal's "Account Name", empty), the link of an earlier request fails
     with a blank error page ⚠ [A3](#a3). If that request's payment page
     was already open, its "Send notification of payment" then ends on a
     bare "404 Not Found" page ⚠ [A14](#a14). With "Enable" unticked but
     the method still set up, the link still opens the manual page, and
     "Send notification of payment" still emails the principal contact.
     <sup>td8</sup>
10. **"Send notification of payment".** Pressing it sends the "Manual
    Payment Notification" email (Side effects) and shows the page
    "Payment Notification" with "Payment notification sent" and
    "Continue". Pressing the button again sends the email again. On a
    journal, reloading the page, or returning to it from "Continue" with
    the browser's Back, sends the email again too, with no question, and
    the page reads the same ⚠ [A19](#a19). <sup>h</sup> <sup>td6</sup>

    "Continue" leads back to where the payment began: <sup>td14</sup>
    - for the APC, My Submissions with the submission's workflow open;
    - for a subscription bought, the journal's current issue, or, with no
      issue published, the page "No Current Issue";
    - for a subscription renewed, "My Subscriptions";
    - for an article or an issue, its page.
11. **The notification records nothing.** The manual method never marks a
    payment as made: after "Send notification of payment" the APC still
    reads "Unpaid" in the "Payments" menu until someone records it (Rule
    14), and a reader fee is handled as [Subscriptions](U51-subscriptions.md)
    says (its Rule 30). <sup>h</sup> <sup>td10</sup>
12. **A completed online payment.** A payment completed through PayPal is
    recorded by itself: it joins the list of payments (Rule 17), and for
    the APC it counts as paid (Rule 15). A membership payment never is
    ([A13](#a13)). <sup>l</sup>
    <sup>n</sup>

### Recording the APC

13. **The "Payments" menu.** While the APC is in force the workflow
    header offers "Payments" on every submission of the journal, at every
    stage, to the roles of Actors row 4. Its "Publication Fee" choice
    arrives on the fee's record: "Paid" when a payment is recorded,
    "Waived" when a waiver is, "Unpaid" otherwise, whether or not the fee
    was ever requested. An option chosen without "Save" still shows as
    chosen when the menu is closed and opened again, though nothing is
    recorded; leaving the workflow drops it with no warning, and the menu
    then arrives on the record again. The menu reads the record once, when
    the workflow opens: a fee another editor records meanwhile shows only
    after a reload, and saving over it replaces it. <sup>g</sup>
    <sup>td10</sup>
14. **Saving the record.** "Save" in the menu shows "Saved" and: <sup>g</sup>
    <sup>td10</sup>
    - "Paid" records a payment of the APC's amount and currency at that
      moment, made by an Author assigned to the submission: the only
      one when there is one; with more, the submitting Author or
      another of them, and not always the same one each time the fee is
      recorded ⚠ [A15](#a15);
    - "Waived" records a waiver: an amount of 0, no currency, made by the
      person who saved;
    - "Unpaid" removes whichever record there is.

    Saving the option already recorded changes nothing; switching
    between "Paid" and "Waived" replaces one record with the other. The
    record shows in the list of payments (Rule 17). Nobody is emailed and
    the Activity Log gains no line. Each record also stores a payment
    method, which no screen shows, and the two options store each
    other's: a "Paid" record is stored as a waiver, a "Waived" one as a
    payment through "Manual Fee Payment" ⚠ [A16](#a16).

14a. **When "Paid" cannot be saved.** In two cases "Save" with "Paid"
   chosen shows "An unexpected error has occurred. Please reload the page
   and try again." and records nothing ⚠ [A20](#a20): <sup>g</sup>
   <sup>td10</sup>
   - The submission has no Author on its Participants panel, the Author
     having been taken off it with "Remove". Reloading the page and saving
     again fails the same way; "Waived" saves.
   - The "Article Processing Charge" is 1000000 or more, which "Payment
     Types" accepts and payment pages show. The highest amount that
     can be recorded is 999999.99.

   A "Waived" recorded before is gone afterwards, so the article is held
   back again (Rule 15). The panel still shows "Paid"; opened again after
   a reload it reads "Unpaid". <sup>td10</sup>

15. **Publishing waits for the record.** While the APC is in force, an
    article whose fee reads "Unpaid" cannot be published or scheduled:
    the publish window lists "Publication Fee not paid. To schedule item
    for publication notify author to pay fee or waive fee." ([Publish,
    schedule & versions](U49-publish-schedule-and-versions.md), its Rule
    7). On a version with no issue the publish button asks for the issue
    first, and the line stands in the window that follows (its Rule 3a).
    This holds for every unpublished version, fee requested or not.
    "Paid" or "Waived" clears it; saving "Unpaid" brings it back, a
    published article's new version included. <sup>j</sup> <sup>td11</sup>
    <sup>v3</sup>

    The fee is checked when the article is published or scheduled, not
    afterwards: with "Unpaid" saved later, a published article stays
    public, and a scheduled one goes public with its issue. Taken back
    with "Unpublish" or "Unschedule", the article is held back again.
    <sup>td11</sup>
16. **The Author's task stays.** Recording the fee as "Paid" or
    "Waived" leaves "The publication fee is due for payment." in each
    Author's Tasks panel, still leading to a payment page for a fee
    already settled ⚠ [A2](#a2). <sup>i</sup> <sup>td10</sup> <sup>v4</sup>

### The list of payments

17. **What the list holds.** The "Payments" tab lists the payments the
    journal has recorded, newest first, one row each, up to the number
    Rule 17a gives: <sup>f</sup> <sup>td15</sup>
    - "User": the payer, that is the Author the record names for an APC
      recorded "Paid" (Rule 14, [A15](#a15)), the person who saved for a
      waiver;
    - "Payment Type": "Publication Fee" for the APC;
    - "Amount": the amount and the currency code ("50 USD"), a waiver "0";
    - "Timestamp": the date and time it was recorded.

    Once the Author named on a "Paid" record has had their account merged
    into another, the list no longer loads ⚠ [A11](#a11). <sup>td15</sup>

    A payment completed online (Rule 12) lists with the account the
    request was made for as "User" (the reader for a reader fee, the
    requesting editor for the APC), and with "Payment Type" "Publication
    Fee", "Subscription Fee ({type name})", "Purchase Article Fee" or
    "Purchase Issue Fee"; a membership paid online never lists
    ([A13](#a13)). <sup>n</sup>

    With the manual method the list holds only what the "Payments" menu
    records (Rule 14): the manual method records nothing (Rule 11).

17a. **How many payments the list shows.** The list opens on the newest 25
   payments, and nothing on the page says that older ones exist: with 26
   recorded, the line under it reads "1 - 25 of 25 items", and there are
   no page links ⚠ [A21](#a21). The box "Items per page:" is the only way
   to the older ones: <sup>f</sup> <sup>td15</sup>
   - "50" shows all 26, until a reload brings the 25 back; no choice
     shows more than 100;
   - "10" leaves 10 rows and "1 - 10 of 10 items", and the box goes until
     a reload.

   The 25 is the journal's own "Items per page" (Settings bullet 11). On
   a journal where that is 2, five payments read "1 - 2 of 2 items" with
   no box, and the older three cannot be reached. <sup>td15</sup>

## Side effects

- **"Payment Request Notification"** (Rule 8). Each assigned Author of
  the accepted submission gets it from the journal's principal contact,
  subject "Payment Request Notification": "Dear {name}, Congratulations on
  the acceptance of your submission, {title}, to {journal}. Now that your
  submission has been accepted, we would like to request payment of the
  publication fee. This fee covers the production costs of bringing your
  submission to publication. To make the payment, please visit {link}."
  then "If you have any questions, please see our Submission Guidelines"
  ("Submission Guidelines" links to the journal's page of that name),
  then "— This is an automated message from {journal}.", where the
  journal's name links to its home page. {link} opens the payment page
  (Rule 9). Its text is the "Payment Request" email of Settings ›
  Workflow › Emails › "Manage Emails" ([Emails
  management](U56-emails-management.md), its Rule 6). <sup>k</sup>
  <sup>td5</sup>
- **The Author's task** "The publication fee is due for payment." (Rules
  8, 16). The Author can delete it from the Tasks panel ([Notifications
  center & email preferences](U05-notifications-center-and-email-preferences.md),
  its Rule 3); it does not come back, and the email's link still opens
  the payment page. <sup>td5</sup>
- **"Manual Payment Notification"** (Rule 10). The journal's principal
  contact gets it from the payer's own name and address, subject "Manual
  Payment Notification": "A manual payment needs to be processed for the
  journal {journal} and the user "{username}". The item being paid for is
  "{item}". The cost is {amount} ({currency}). This email was generated by
  Open Journal Systems' Manual Payment plugin.". For a subscription type
  that costs 0 it reads "The cost is 0 (USD).". <sup>k</sup> <sup>td6</sup>
  The "Manage Emails" list has no row for it, so its text cannot be
  changed ([Emails management](U56-emails-management.md#a7)). It goes to
  the principal contact for a subscription too, not to the subscription
  contact ⚠ [A8](#a8). <sup>td14</sup>
- **The fee's record** (Rule 14) and the list of payments (Rule 17).
  Nothing else sends email or notifies anyone: saving either settings
  tab, recording the fee and opening a payment page are silent.
  <sup>k</sup>

## Settings that modify behavior

1. **"Enable"** — Settings › Distribution › "Payments". Default:
   unticked (payments off). Ticked, with a method set up: payments are set
   up (Rule 2). Ticked alone: the side menu's "Institutions" and
   "Payments" (Rule 1) and nothing else.
2. **"Currency"** — the same tab. Default: none. Chosen: the currency of
   every fee requested and every payment recorded as "Paid" (Rules 8, 9,
   14); a waiver has none and lists as "0". None: fees read with no
   currency [A5](#a5).
3. **"Payment Plugins"** — the same tab. Default: none on a journal,
   "Manual Fee Payment" on a press [OMP1](#omp1). "Manual Fee Payment" or
   "Paypal Fee Payment": the payment page of Rule 9 (Rule 3).
4. **"Manual Payment Instructions"** — the same tab. Default: empty (the
   manual method not set up, Rule 2). Filled: the manual method is set up,
   and the text is shown on its payment page (Rule 9).
5. **"Account Name", "Client ID", "Secret", "Test Mode"** — the same tab.
   Default: empty and unticked (PayPal not set up). "Account Name" filled:
   PayPal is set up (Rule 2). On the test installs the other three change
   nothing: every PayPal page there shows Rule 9's error. <sup>l</sup>
6. **"Article Processing Charge"** — the "Payments" page › "Payment
   Types". Default: empty. Above 0, with payments set up: the APC is in
   force (Rule 5).
7. **"Purchase Issue", "Purchase Article", "Only Restrict Access to PDF
   version of issues and articles"** — the same tab. Default: empty and
   unticked. Their effect is [Subscriptions](U51-subscriptions.md)'s
   (its Settings bullets 5 and 6); the page they lead to is Rule 9.
8. **"Association Membership"** — the same tab. Default: empty. Set: what
   [Subscriptions](U51-subscriptions.md) says (its Settings bullet 7);
   nothing on screen sells it [A7](#a7).
9. **The "Payment Request" email's template** — Settings › Workflow ›
   Emails › "Manage Emails" ([Emails management](U56-emails-management.md)).
   Default: the text Side effects quotes. Edited: the email of Rule 8
   carries the edited text.
10. **The principal contact** — Settings › Journal › "Contact"
    ([Journal identity & about pages](U07-journal-identity-and-about-pages.md)).
    The sender of "Payment Request Notification" and the recipient of
    "Manual Payment Notification" (Side effects).
11. **"Items per page"** — Settings › Website › "Setup" › "Lists".
    Default: 25. How many payments the "Payments" tab opens on (Rule 17a).

## Cross-feature interactions

- *[Subscriptions](U51-subscriptions.md)*: the "Payments" page, its tab
  bar and who opens it; what "Purchase Article", "Purchase Issue", "Only
  Restrict Access to PDF…" and "Association Membership" open; the
  subscription purchase and renewal that lead to the payment page of Rule
  9; its register's A6 (an article bought with the manual method
  never opening).
- *[Editorial decision recording](U34-editorial-decision-recording.md)*:
  the "Request Payment" page of the accept decisions (its Rule 16) and its
  OJS1 ("Waive" requesting the fee).
- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*:
  where the "Payments" button sits in the header and who sees it (its
  Rule 6); this spec owns what the menu holds and does.
- *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*:
  the publish window that lists the unpaid fee (its Rule 7).
- *[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)*:
  the side menu's "Payments" and "Institutions" (its Rule 30 and Settings
  bullet 6).
- *[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)*:
  the Tasks panel the Author's task lands in, and its "Delete" (its Rule
  3).
- *[Users management](U53-users-management.md)*: "Merge user" (its Rules
  16–17), after which a merged payer's fee records break [A11](#a11).
- *[Emails management](U56-emails-management.md)*: the "Payment Request"
  row, and its A7 (the manual method's email missing from the list).
- *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*:
  who opens the Settings pages, and the principal contact.
- *[My Submissions](U22-my-submissions.md)*: where "Continue" leads after
  an APC notification (Rule 10).

## Canonical scenarios

Scenarios 1 to 6 run on scratch journals and a scratch press with
throwaway accounts; scenario 7 runs on the seeded preprint server with a
ready account. <sup>s0</sup>

1. **Payments switched on, set up and switched off**

   Given: Journal Manager, on a scratch journal whose payments are off,
   with an "Article Processing Charge" of 50 on "Payment Types" and the
   submission "Tidal Patterns" at the Submission stage.

   - **Payments off**: open "Tidal Patterns" from the Dashboard: the
     workflow header offers no "Payments" (Rule 5).
   - **The tab**: open Settings › Distribution › "Payments": the tab
     shows only "Enable", with its one box, unticked, reading "Payments
     will be enabled for this journal. Note that users will be required
     to log in to make payments." (Fields, the "Payments" tab).
   - **"Enable" ticked**: tick the box: the group "Setup" now holds
     "Enable", "Currency" with no currency chosen and "Payment Plugins"
     with no method chosen, followed by the group "Manual Fee Payment"
     with "Manual Payment Instructions" and the group "Paypal Fee
     Payment" with "Test Mode", "Account Name", "Client ID" and "Secret"
     (Fields, the "Payments" tab).
   - **"Enable" alone**: press "Save": "Saved" shows, and the side menu
     gains "Institutions" and "Payments" on the same page (Rule 1). Open
     "Tidal Patterns": the header still offers no "Payments", since no
     method is set up (Rules 2, 5).
   - **Instructions of spaces only**: back on the tab, choose "Manual Fee
     Payment" in "Payment Plugins", type three spaces in "Manual Payment
     Instructions" and press "Save": "Saved". Reload the page: "Manual
     Fee Payment" is still chosen and "Manual Payment Instructions" is
     empty (Fields, the "Payments" tab). Open "Tidal Patterns": the
     header still offers no "Payments", since the method is not set up
     (Rules 2, 5).
   - **Set up with "Manual Fee Payment"**: back on the tab, choose the US
     dollar in "Currency", keep "Manual Fee Payment" in "Payment
     Plugins", type Pay by bank transfer. in "Manual Payment
     Instructions" and press "Save": "Saved". Reload the page: "Enable"
     is ticked, and the US dollar, "Manual Fee Payment" and "Pay by bank
     transfer." are still there (Rule 1). Open "Tidal Patterns": the
     header offers "Payments", left of its other buttons (Rule 5;
     Fields, the workflow's "Payments" menu).
   - **"Enable" unticked**: on the tab, untick "Enable": every field but
     "Enable" hides. Press "Save": "Saved", and the side menu loses
     "Payments" while "Institutions" stays ⚠ [A12](#a12). Tick "Enable"
     again without saving: the currency, "Manual Fee Payment" and "Pay
     by bank transfer." show again as they were. Reload the page:
     "Enable" reads unticked, since the tick was not saved, and the side
     menu shows neither "Institutions" nor "Payments" (Rule 1).
   - **Control**: open "Tidal Patterns": with "Enable" saved unticked the
     header offers no "Payments" again (Rules 2, 5). <sup>s0</sup>

2. **Setting the fees on "Payment Types"**

   Given: Journal Manager, on a scratch journal whose payments are set
   up with "Manual Fee Payment" in US dollars and no fee set, with the
   submission "Tidal Patterns" at the Submission stage.

   - **The tab**: press "Payments" in the side menu, then the tab
     "Payment Types": under "Author Fees", "Enter fee amounts below in
     order to enable author processing charges." and the box "Article
     Processing Charge"; under "Reader Fees", the boxes "Purchase Issue"
     and "Purchase Article"; the box "Only Restrict Access to PDF
     version of issues and articles"; under "General Fees", the box
     "Association Membership". Every box is empty and the tick box
     unticked. Under "Save" the line reads "Required fields are marked
     with an asterisk: *", though no box is marked ⚠ [A4](#a4) (Fields,
     the "Payment Types" tab; Settings bullets 6 to 8).
   - **A fee refused**: type abc in "Article Processing Charge" and 5 in
     "Purchase Article", and press "Save": "Errors occurred processing
     this form" and "All costs must be positive numeric values (decimal
     points are allowed)" show at the top of the form, and the message
     shows again under the first box, in place of its name "Article
     Processing Charge"; the boxes still read "abc" and "5". Reload the
     page, and leave it if the browser asks ⚠ [A18](#a18): both boxes are
     empty, since nothing was stored, and the first box is named "Article
     Processing Charge" again (Rule 4).
   - **Other refusals**: type -5 in "Article Processing Charge" and press
     "Save"; then replace -5 with 10,50 and press "Save": each is refused
     with the same messages (Rule 4).
   - **Leaving unsaved, "Cancel"**: reload the page, type 33 in "Article
     Processing Charge" and press the tab "Payments": the question "The
     data on this form has changed. Do you wish to continue without
     saving?" appears. Press "Cancel": "Payment Types" stays, the box
     reading "33" (Rule 4a).
   - **Leaving unsaved, "OK"**: press the tab "Payments" again, then
     "OK": the "Payments" tab opens on the columns "User", "Payment
     Type", "Amount" and "Timestamp", with "No Items" and "0 - 0 of 0
     items" (Fields, the list of payments). Press "Payment Types": the
     box is empty again (Rule 4a).
   - **Leaving the page**: type 33 again, press Tab to move out of the
     box and reload the page: the browser asks whether to leave; leave,
     and the box is empty (Rule 4a).
   - **Saved**: type 1e3 in "Article Processing Charge" and press "Save":
     "Your changes have been saved."; after a reload the box reads
     "1000". Type 12.50 and press "Save": after a reload it reads "12.5"
     (Rule 4).
   - **The fee in force**: open "Tidal Patterns" from the Dashboard: the
     workflow header offers "Payments" (Rule 5; Settings bullet 6).
   - **Control**: on "Payment Types", type 0 in "Article Processing
     Charge" and press "Save": right after "Save" the box still reads
     "0", and after a reload it is empty. "Tidal Patterns"'s header
     offers no "Payments" (Rules 4, 5). <sup>s0</sup>

3. **The APC requested and paid with the manual method**

   Given: a Section Editor assigned to "Tidal Patterns" at the Submission
   stage, its submitting Author and a second Author assigned to it, and
   a Reader with no subscription, on a scratch journal that requires
   subscriptions and has payments set up with "Manual Fee Payment" in US
   dollars, an "Article Processing Charge" of 50, a "Purchase Issue" fee
   of 7 and three lines saved in "Manual Payment Instructions" ("Pay by
   bank transfer.", `<b>Account 123.</b>` and "https://bank.example"),
   with the individual subscription type "Online Year" (12 months, 40
   USD) and the published, current issue "Vol. 1 No. 1 (2026)", whose
   "Full Issue" galley is "PDF".

   - **"Request Payment"**: the Section Editor opens "Tidal Patterns" and
     presses "Accept and Skip Review": the decision opens on its
     "Request Payment" page, offering "Request publication fee (50 USD)"
     and "Waive" (Rules 5, 8). Keep "Request publication fee (50 USD)"
     chosen and record the decision on its last page ([Editorial
     decision recording](U34-editorial-decision-recording.md), its Rule
     16).
   - **The editorial side**: press the header's "Payments": "Publication
     Fee" reads "Unpaid" (Rules 8, 13).
   - **The Authors' emails**: the mail catcher holds for the submitting
     Author and for the second Author each a "Payment Request
     Notification" from the journal's principal contact, opening "Dear"
     and their name, then "Congratulations on the acceptance of your
     submission, Tidal Patterns, to" and the journal's name; "To make the
     payment, please visit" is followed by a link, then "If you have any
     questions, please see our Submission Guidelines" and "— This is an
     automated message from" and the journal's name (Side effects).
   - **Signed out**: the submitting Author, signed out, opens the email's
     link: the Login page opens. Sign in there as the Author: the
     payment page opens (Rule 9).
   - **The manual page**: it is headed "Manual Fee Payment" and reads
     "Title" "Publication Fee", "Fee" "50.00 (USD)", then the
     instructions on three lines, "Pay by bank transfer.", "Account 123."
     in bold with no tag showing, and "https://bank.example" as plain
     text, not a link, then "Send notification of payment" (Fields, the
     manual method's payment page).
   - **"Send notification of payment"**: the Author presses it: the page
     "Payment Notification" shows "Payment notification sent" and
     "Continue" (Rule 10). The mail catcher holds for the principal
     contact a "Manual Payment Notification" from the Author's own name
     and address, reading "A manual payment needs to be processed for the
     journal" and the journal's name, "and the user" and the Author's
     username, then "The item being paid for is "Publication Fee"."
     (Side effects).
   - **The Author's workflow**: press "Continue": My Submissions opens
     with "Tidal Patterns"'s workflow open (Rule 10), and its header
     offers no "Payments" (Actors row 4).
   - **The second Author's task**: the second Author signs in: the Tasks
     panel reads "The publication fee is due for payment.", with "Tidal
     Patterns" under it (Rule 8). Pressing it opens the same "Manual Fee
     Payment" page (Rule 9). Press "Send notification of payment": the
     principal contact receives a second "Manual Payment Notification",
     naming the second Author's username (Rule 10).
   - **A Reader's subscription**: the Reader opens the journal's address
     followed by "user/subscriptions", presses "Purchase New
     Subscription", chooses "Online Year" and presses "Save"
     ([Subscriptions](U51-subscriptions.md), its Rule 28): the "Manual
     Fee Payment" page reads "Title" "Subscription Fee (Online Year)" and
     "Fee" "40.00 (USD)" (Fields, the manual method's payment page).
     Press "Send notification of payment", then "Continue": the journal's
     current issue, "Vol. 1 No. 1 (2026)", opens (Rule 10). The principal
     contact receives a third "Manual Payment Notification", from the
     Reader (Side effects).
   - **The issue's price**: on that issue's page, the "Full Issue" link
     "PDF" shows a padlock, its label followed by "(USD 7)", and a screen
     reader hears "Requires Subscription" before it (Rule 7;
     [Subscriptions](U51-subscriptions.md), its Rule 10). The Reader
     presses it: the "Manual Fee Payment" page reads "Title" "Purchase
     Issue Fee" and "Fee" "7.00 (USD)" (Rule 9; Fields, the manual
     method's payment page).
   - **Control**: the Section Editor reloads "Tidal Patterns" and presses
     "Payments": "Publication Fee" reads "Unpaid"; the notifications
     recorded nothing (Rule 11). <sup>s0</sup>

4. **The APC recorded as paid, waived and unpaid, and publishing**

   Given: Journal Manager, and a Section Editor assigned to "Tidal
   Patterns" in the Production stage, whose "Publication Fee" reads
   "Unpaid", on a scratch journal whose payments are set up with "Manual
   Fee Payment" in US dollars and an "Article Processing Charge" of 50,
   and whose one issue, "Vol. 1 No. 1 (2026)", is not published yet.
   "Tidal Patterns" has no issue. The Section Editor records the fee; the
   Journal Manager opens the publish window, which the Section Editor is
   not offered ([Publish, schedule &
   versions](U49-publish-schedule-and-versions.md), its Rule 2).

   - **The menu**: the Section Editor opens "Tidal Patterns" and presses
     "Payments", the first button of the workflow header: a small panel
     opens holding "Publication Fee" with "Waived", "Paid" and "Unpaid",
     "Unpaid" chosen, and "Save" (Fields, the workflow's "Payments"
     menu; Rule 13).
   - **Publishing refused**: the Journal Manager opens "Tidal Patterns"
     and presses "Schedule For Publication", which opens the page
     "Publication: Title & Abstract"; there press "Schedule For
     Publication" again: "Select an issue to schedule for publication"
     opens. Choose "Vol. 1 No. 1 (2026)" in "Issue" and press "Save": the
     window "Schedule For Publication" follows and lists "Publication Fee
     not paid. To schedule item for publication notify author to pay fee
     or waive fee." (Rule 15; [Publish, schedule &
     versions](U49-publish-schedule-and-versions.md), its Rules 3 and 7).
     Close the window and press "Schedule For Publication" once more: the
     same window opens at once, with the same line (the same spec's Rule
     3a). Close it.
   - **"Paid"**: the Section Editor, in "Payments", chooses "Paid" and
     presses "Save": "Saved" shows (Rule 14). Reload the page and press
     "Payments": "Paid" is chosen (Rule 13). The Journal Manager's
     "Schedule For Publication" window no longer lists "Publication Fee
     not paid…" (Rule 15); close the window.
   - **The list of payments**: the Journal Manager presses "Payments" in
     the side menu, then the tab "Payments": one row, "User" the
     submitting Author's name, "Payment Type" "Publication Fee",
     "Amount" "50 USD", "Timestamp" today's date and time (Rules 14, 17;
     Fields, the list of payments).
   - **"Paid" saved again**: the Section Editor presses "Payments", then
     "Save" with "Paid" still chosen. The Journal Manager reloads the
     list: it still holds the one row, with the same "Timestamp" (Rule
     14).
   - **"Waived"**: the Section Editor chooses "Waived" and presses
     "Save": "Saved". The Journal Manager reloads the list: one row,
     "User" the Section Editor's name, "Payment Type" "Publication Fee",
     "Amount" "0" (Rules 14, 17). The Journal Manager's "Schedule For
     Publication" window lists no "Publication Fee not paid…" (Rule 15);
     close the window.
   - **"Unpaid"**: the Section Editor chooses "Unpaid" and presses
     "Save": "Saved". The Journal Manager reloads the list: "No Items"
     (Rule 14). The Journal Manager's "Schedule For Publication" window
     lists "Publication Fee not paid. To schedule item for publication
     notify author to pay fee or waive fee." again (Rule 15); close the
     window.
   - **A fee another editor records meanwhile**: the Section Editor keeps
     the workflow open. The Journal Manager reloads "Tidal Patterns",
     presses "Payments", chooses "Paid" and presses "Save": "Saved". The
     Section Editor closes the "Payments" menu and opens it again: it
     still reads "Unpaid" (Rule 13).
   - **"Save" over that record**: the Section Editor chooses "Waived" and
     presses "Save": "Saved". The Journal Manager reloads "Tidal
     Patterns" and presses "Payments": "Waived" is chosen. On the side
     menu's "Payments" page, the tab "Payments" holds one row, "User" the
     Section Editor's name, "Amount" "0" (Rules 13, 14, 17).
   - **"Unpaid" once scheduled**: the Journal Manager opens "Tidal
     Patterns" on "Title & Abstract" and presses "Schedule For
     Publication", then the button "Schedule For Publication" in the
     window that opens: the page reads "Status: Scheduled" ([Publish,
     schedule & versions](U49-publish-schedule-and-versions.md), its Rule
     5). The Section Editor chooses "Unpaid" and presses "Save": "Saved".
     The Journal Manager reloads the page: it still reads "Status:
     Scheduled" (Rule 15).
   - **The issue published**: on Issues › "Future Issues", the Journal
     Manager presses the arrow of "Vol. 1 No. 1 (2026)", then "Publish
     Issue", unticks "Send an email about this to all registered users."
     and presses "OK" ([Issues](U50-issues.md), its Rule 16). A visitor,
     signed out, presses "Current" in the journal's header, then "Tidal
     Patterns": the article's page opens. The Journal Manager opens the
     article's workflow and presses "Payments": "Unpaid" is chosen (Rules
     13, 15).
   - **"Unpublish"**: on "Title & Abstract", which reads "Status:
     Published", the Journal Manager presses "Unpublish" and confirms:
     "Status: Unscheduled" ([Publish, schedule &
     versions](U49-publish-schedule-and-versions.md), its Rule 9). Press
     "Schedule For Publication": the window lists "Publication Fee not
     paid. To schedule item for publication notify author to pay fee or
     waive fee." again (Rule 15).
   - **Control**: the mail catcher holds nothing for the submitting
     Author, the Section Editor, the Journal Manager or the principal
     contact: recording the fee sent no email (Rule 14; Side effects).
     <sup>s0</sup>

5. **"Paypal Fee Payment" chosen after the APC was requested**

   Given: Journal Manager, the submitting Author of "Tidal Patterns" and
   a Reader with no subscription, on a scratch journal that requires
   subscriptions, has no issue and has payments set up with "Manual Fee
   Payment" in US dollars and an "Article Processing Charge" of 50, with
   the individual subscription type "Free Year" (12 months, 0 USD), the
   APC of "Tidal Patterns" requested there already, so that the Author's
   Tasks panel holds "The publication fee is due for payment.".

   - **A Reader's free subscription, with "Manual Fee Payment" still
     chosen**: the Reader opens the journal's address followed by
     "user/subscriptions", presses "Purchase New Subscription", chooses
     "Free Year" and presses "Save" ([Subscriptions](U51-subscriptions.md),
     its Rule 28): the "Manual Fee Payment" page reads "Title"
     "Subscription Fee (Free Year)" and has no "Fee" line (Fields, the
     manual method's payment page). Press "Send notification of payment":
     the mail catcher holds for the principal contact a "Manual Payment
     Notification" reading "The cost is 0 (USD)." (Side effects). Press
     "Continue": the page "No Current Issue" opens (Rule 10).
   - **PayPal with no "Account Name"**: the Journal Manager opens
     Settings › Distribution › "Payments", chooses "Paypal Fee Payment"
     in "Payment Plugins" and presses "Save": "Saved". Open "Tidal
     Patterns" from the Dashboard: the workflow header offers no
     "Payments", since PayPal is not set up (Rules 2, 5).
   - **"Account Name"**: back on the tab, type test in "Account Name" and
     press "Save": "Saved". "Tidal Patterns"'s header offers "Payments"
     again (Rules 2, 5; Settings bullet 5).
   - **The Author's page**: the Author presses the task in the Tasks
     panel: the page opened reads only "A transaction error occurred.
     Please contact the journal manager for details." (Rules 3, 9). The
     place of its heading is empty ⚠ [A10](#a10).
   - **"Test Mode"**: the Journal Manager ticks "Enable" under "Test
     Mode" and presses "Save": "Saved". The Author presses the task
     again: the same error (Settings bullet 5).
   - **Control**: the Journal Manager chooses "Manual Fee Payment" in
     "Payment Plugins" and presses "Save". The Author presses the task
     again: the "Manual Fee Payment" page opens with "Title"
     "Publication Fee" and "Fee" "50.00 (USD)" (Rule 3). <sup>s0</sup>

6. **The press's "Payments" tab, and no fees on a press** {OMP}

   Given: Press Manager, on a scratch press, with the monograph "Tidal
   Patterns" on an external review round.

   - **The tab**: open Settings › Distribution › "Payments": the tab
     shows only "Enable", with its one box, unticked, reading "Payments
     will be enabled for this press. Note that users will be required to
     log in to make payments." (Fields, the "Payments" tab).
   - **"Enable" ticked**: tick the box: "Currency" shows with no currency
     chosen and "Payment Plugins" with "Manual Fee Payment" already
     chosen [OMP1](#omp1), then the two method groups, "Manual Fee
     Payment" with "Manual Payment Instructions" and "Paypal Fee Payment"
     with "Test Mode", "Account Name", "Client ID" and "Secret", in either
     order (Fields, the "Payments" tab).
   - **Saved**: choose the US dollar in "Currency", type Pay by bank
     transfer. in "Manual Payment Instructions" and press "Save":
     "Saved", and the side menu gains neither "Payments" nor
     "Institutions" (Rule 1). Reload the page: "Enable" is ticked, and
     the US dollar, "Manual Fee Payment" and "Pay by bank transfer." are
     still there (Rule 1).
   - **A payment address naming no payment request**: open the press's
     address followed by "payment/pay/999999": the page reads "404 Not
     Found" (Rule 9).
   - **No fees**: open "Tidal Patterns": the workflow header offers no
     "Payments", and "Accept Submission" opens with no "Request Payment"
     page among its pages (Purpose, the absence paragraph).
   - **Control**: on a journal the same save adds "Institutions" and
     "Payments" to the side menu and, with a fee, "Payments" to the
     workflow header (scenario 1; Rules 1, 5). <sup>s0</sup>

7. **No payments on a preprint server** {OPS}

   Given: Preprint Server Manager, on the seeded preprint server.

   - **Settings › Distribution**: its tabs include no "Payments" (Purpose,
     the absence paragraph).
   - **Control**: on a journal Settings › Distribution offers "Payments"
     (scenario 1; Fields, the "Payments" tab). <sup>s0</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a Journal Manager who is the submission's only Author, offered
    "Payments" in the editorial view, where they can record their own
    fee, and not in the view My Submissions opens (Actors row 4); only
    the dashboard address typed by hand opens that view for them
    ([Workflow screen & stage
    access](U24-workflow-screen-and-stage-access.md#author-manager), its
    Rule 20b)
- **Nothing new to test**:
  - a journal's payment address naming no payment request, and its page
    "Payment" (Rule 9)
  - the Author deleting the fee task from the Tasks panel, after which the
    email's link still opens the payment page (Side effects, "The Author's
    task")
  - an option chosen in the "Payments" menu without "Save", kept when the
    menu is reopened and dropped on leaving (Rule 13)
  - the "Payment Request" template edited, and the request's email
    carrying the edit (Settings bullet 9)
  - the Editor, the Production Editor and the Site Administrator on
    Settings › Distribution › "Payments", offered what the Journal
    Manager of scenario 1 is (Actors row 1)
  - the Subscription Manager on "Payment Types" and "Payments", offered
    what the Journal Manager of scenarios 2 and 4 is (Actors row 2)
  - a manager-level role created without "Permit changes to Settings",
    and a Site Administrator who holds only Reader, on "Payment Types"
    and "Payments", offered what the Journal Manager of scenarios 2 and 4
    is (Actors row 2)
  - "Unpaid" saved on an article already published, and "Unschedule"
    after "Unpaid" (Rule 15): the article stays as it was, and is held
    back again, as scenario 4 reads once scheduled and after "Unpublish"
  - "Continue" after a subscription renewed, or an article or an issue
    bought (Rule 10): the button scenarios 3 and 5 press, leading to
    another page
  - another principal contact, who sends and receives the emails
    scenario 3 reads (Settings bullet 10)
- **Register carries it**:
  - A1 (the fees promised on About the Journal and shown nowhere; Rule 7)
  - A2 (the Author's task left after the fee is recorded; Rule 16)
  - A3 (a payment link after the instructions or PayPal's "Account Name"
    are emptied, or after "Enable" is unticked; Rule 9)
  - A4 (the required-fields line on "Payment Types"; Fields; scenario 2
    passes it)
  - A5 (payments set up with no currency, on the pages, in the email and
    in the list of payments, and "Currency" offering no way back once
    saved; Rule 2; Fields)
  - A6 (an assigned assistant role recording the APC; Actors row 4)
  - A7 (a signed-in user at the typed membership address, with
    "Association Membership" set or not; Actors row 6; Rule 7a; Settings
    bullet 8)
  - A8 (a subscription payment reported to the principal contact; Side
    effects)
  - A9 (the membership address signed out or with payments not set up;
    Actors row 6; Rule 7a)
  - A10 (the PayPal error page's empty heading and breadcrumb, and its
    browser tab; Rule 9; scenario 5 passes it)
  - A11 (a payer's account merged after the APC is recorded "Paid"; Rule
    17)
  - A12 (the side menu's "Institutions" right after "Enable" is saved
    unticked; Rule 1; scenario 1 passes it)
  - A13 (a membership paid through PayPal, and the reader's return to the
    journal; Rules 7a, 12)
  - A14 (a payment address naming no payment method that is set up, such
    as "Send notification of payment" after the instructions are
    emptied; Rule 9)
  - A15 (a fee recorded "Paid" on a submission with two or more assigned
    Authors, and the Author the list of payments names; Rules 14, 17)
  - A16 (the payment method a "Paid" or "Waived" record stores, which no
    screen shows; Rule 14)
  - A17 (a refused fee corrected and saved without a reload; Rule 4)
  - A18 (leaving "Payment Types" right after a refused save; Rule 4a;
    scenario 2 passes it)
  - A19 (the "Payment Notification" page reloaded, or come back to; Rule
    10)
  - A20 ("Paid" saved with no Author assigned, or with an "Article
    Processing Charge" of 1000000 or more; Rules 4, 14a)
  - A21 (more than 25 recorded payments, "Items per page:", and a low
    "Items per page" of the journal's own; Rule 17a; Settings bullet 11)
- **No seed**:
  - a payment completed through PayPal, its hand-over to PayPal and its
    row in the list of payments (Rules 9, 12, 17; no test install reaches
    a PayPal account)
- **Owned by another feature**:
  - the roles refused the "Payments" page (Actors row 2;
    *[Subscriptions](U51-subscriptions.md)*, scenario 4)
  - "Purchase Article" and "Only Restrict Access to PDF version of issues
    and articles" set, and the "Purchase Article" price on locked galley
    links (Rule 7; Settings bullet 7; *[Subscriptions](U51-subscriptions.md)*,
    scenario 14)
  - a press's payment page, and the Login page a priced file's link
    leads to (Fields, the manual method's payment page; Rule 9;
    *[Monograph landing page](U69-monograph-landing-page.md)*, scenario 4)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-26), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | "Payment Types" tells a journal manager the fees appear in About the Journal, but no page lists them | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A2](#a2) | Authors are still told to pay the publication fee after the editor records it as "Paid" or "Waived" | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A3](#a3) | An author's payment link gives a blank error page, or still collects the fee, after the journal stops payments | 🐞 | medium · crash: server | issues (claude), 2026-12-01 — re-verified |
| [A4](#a4) | "Payment Types" says required fields are marked with an asterisk, but no field is marked or required | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A9](#a9) | The membership address gives a blank error page signed out or with payments not set up | 🐞 | medium · crash: server | issues (claude), 2026-12-01 — re-verified |
| [A10](#a10) | The PayPal error page has no heading, and the browser tab shows only a bar and the journal's name | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A11](#a11) | Merging a payer's account breaks the journal's list of payments and the paid article's publishing | 🐞 | medium · crash: server | issues (claude), 2026-10-01 — re-verified |
| [A12](#a12) | After a journal switches payments off, the side menu keeps "Institutions" until the page is reloaded | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A13](#a13) | A reader who pays the membership fee through PayPal gets a server error and the journal records no payment | 🐞 | medium · crash: server | issues (claude), 2026-11-27 — re-verified |
| [A14](#a14) | A payment address naming no payment method that is set up ends on a bare "404 Not Found" page | 🐞 | low | — |
| [A15](#a15) | A fee recorded "Paid" can name another Author, not the submitting Author, as the payer, and which one can change each time it is recorded | 🐞 | minor | — |
| [A16](#a16) | A fee recorded "Paid" is stored as a waiver, and one recorded "Waived" as a manual payment | 🐞 | invisible | — |
| [A17](#a17) | A refused fee, corrected and saved, still shows the refusal, and the box has no name, until the page is reloaded | 🐞 | minor | — |
| [A18](#a18) | Right after a refused save on "Payment Types", leaving asks nothing and the typed amounts are lost | 🐞 | minor | — |
| [A19](#a19) | Reloading the "Payment Notification" page sends the journal another "Manual Payment Notification" | 🐞 | minor | — |
| [A20](#a20) | "Paid" cannot be saved for a submission with no Author assigned or a fee of 1000000 or more, and a "Waived" record is lost | 🐞 | user-visible · crash: server | — |
| [A21](#a21) | The journal's list of payments shows only the newest 25 and nothing says that older ones exist | 🐞 | user-visible | — |
| [A5](#a5) | Payments save and ask for fees with no currency, and a saved currency cannot be removed | ❓ | minor | — |
| [A6](#a6) | An assigned assistant role can record the APC as paid or waived | ❓ | user-visible | — |
| [A7](#a7) | No page offers the "Association Membership" the tab prices | ❓ | user-visible | — |
| [A8](#a8) | A subscription payment is reported to the principal contact, not the subscription contact | ❓ | minor | — |
| [OMP1](#omp1) | A press arrives with "Manual Fee Payment" chosen, a journal with none {OMP} | ✅ | invisible | — |

### All apps

<a id="a1"></a>
**A1 — "Payment Types" tells a journal manager the fees appear in About the Journal, but no page lists them** · 🐞 · low.
The "Payment Types" tab tells a journal manager that the reader fees
"will appear in About the Journal under Policies, as well as at points
where payment is required", and that "The Association Membership will
appear in About the Journal under Policies." None of the fees set on
that tab appears on any page of the journal in advance: About the
Journal has no "Policies" section and shows no amount. An author learns
of the publication fee only when it is requested after acceptance, and a
reader sees an article's or an issue's price only on the locked galley
link. A manager who trusts the tab to publish the fees, and so writes
them nowhere else, leaves authors and readers without them until the
moment of payment. The tab is reached from the side menu's "Payments"
once a journal has turned payments on.
Basis: probe, 2026-12-31. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — Authors are still told to pay the publication fee after the editor records it as "Paid" or "Waived"** · 🐞 · medium.
After an editor records the APC as "Paid" or "Waived", each Author's
Tasks panel still reads "The publication fee is due for payment.", and
pressing it still opens a payment page for the fee. The Author is told
to pay a fee that is settled, and can send the journal another "Manual
Payment Notification" for it. The editor's record is right: the
"Payments" menu and the journal's list of payments show the fee as paid
or waived. It happens whenever an editor records a requested fee in the
workflow's "Payments" menu, whatever the journal's payment method. A
journal on "Manual Fee Payment" records every fee there. On "Paypal Fee
Payment", a fee the Author pays through the task settles that request,
and its task goes; only a fee the editor waives, or records as paid
outside PayPal, leaves the task.
Basis: probe, 2026-12-31. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — An author's payment link gives a blank error page, or still collects the fee, after the journal stops payments** · 🐞 · medium · crash: server.
A journal requests its publication fee from an author, then stops
taking payments. If it empties "Manual Payment Instructions" (or
PayPal's "Account Name"), the author's "Tasks" link and the link in the
"Payment Request Notification" email fail on the server with a blank
page. If it unticks "Enable" instead, the same links still ask for the
fee: with manual payment, "Send notification of payment" still emails
the journal, and with PayPal the page still turns to PayPal, where the
author can still pay (read from the code).
The author expects to be told that the fee is no longer due. The fee
no longer holds back publication, but a PayPal author can be charged a
fee the journal no longer collects (read from the code), and the journal
has to refund it outside the journal's site. The request stays on the
author's task list until the author deletes it there.
The membership payment page (the journal's address followed by
"user/payMembership", reached only by typing it) gives the same blank
page to a signed-in user in three cases: a journal whose payments were
never set up, which is every journal until a manager sets them up; one
whose chosen method is no longer set up, such as with its instructions
emptied; and one that has unticked "Enable".
Basis: probe, 2026-12-31. <sup>f-a3</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 corrects two sentences of the Summary, and "Way round" with the first: the author can delete the request from the Tasks panel while payments are off, so "nobody can clear it" does not hold; and the membership page also fails, for a signed-in user, with "Enable" ticked and "Manual Payment Instructions" empty, a third case beside its two (`UserHandler::payMembership()`, `PaymentManager::getPaymentForm()`) (2026-12-31)

<a id="a4"></a>
**A4 — "Payment Types" says required fields are marked with an asterisk, but no field is marked or required** · 🐞 · low.
Under "Save", the "Payment Types" tab of the journal's "Payments" page
reads "Required fields are marked with an asterisk: *". No field on the
tab carries an asterisk, and none is required: an empty fee box turns
that fee off, by design, so the form rightly saves with every box empty.
The line only sends the journal manager looking for a required field
that does not exist.
Basis: probe, 2026-12-31. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — Payments without a currency** · ❓ · minor.
Settings › Distribution › "Payments" saves "Enable" and a method with
"Currency" left unchosen, which is how a new journal arrives. The fees
are then asked for and recorded with no currency: the "Request Payment"
page offers "Request publication fee (50 )", the manual page's "Fee"
reads "50.00" alone, the "Manual Payment Notification" email says "The
cost is 50 ()." and the list of payments' "Amount" reads "50". A journal
that arrives with no currency keeps none until one is chosen; after that
the list offers no way back.
Question: should "Currency" be required while "Enable" is ticked?
Lean: yes; a fee without a currency is not a price.
Basis: probe, 2026-12-31. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — Assistants record the APC** · ❓ · user-visible.
The workflow's "Payments" menu is offered to every editorial role the
workflow opens, so an assigned Copyeditor, Layout Editor or Proofreader
can save "Paid" or "Waived" for the APC and so release the article for
publishing (Rule 15), as a Journal Manager can.
Question: should recording the fee be kept to manager-level roles and the
assigned deciding editors?
Lean: yes; recording money received is an editorial or management call,
not a production task.
Basis: probe, 2026-12-31. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — A membership fee no page offers** · ❓ · user-visible.
"Association Membership" on "Payment Types" sets a membership fee, but
no page, button or link offers a reader to buy or renew a membership:
only the typed address of Rule 7a opens a payment page for one. Nothing
records a membership, and a reader who has paid one, by Rule 7a's
notification or on PayPal ([A13](#a13)), still finds locked article and
"Full Issue" galleys locked ([Subscriptions](U51-subscriptions.md#a33)).
Beyond that address, the fee changes only the wording and offers of
[Subscriptions](U51-subscriptions.md)' Rule 12.
Question: should the journal offer a membership purchase again, or
should the field go?
Lean: remove the field; nothing on the screens can make a member.
Basis: probe, 2026-12-31. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — Subscription payments go to the principal contact** · ❓ · minor.
A reader's "Send notification of payment" for a subscription emails the
journal's principal contact, although the journal names a subscription
contact on "Subscription Policies" for exactly these enquiries.
Question: should subscription payments be reported to the subscription
contact when one is set?
Lean: yes; the subscription contact is the person who then activates the
subscription.
Basis: probe, 2026-12-31. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — The membership address fails signed out or with payments off** · 🐞 · medium · crash: server.
A signed-out visitor who types the membership address of Rule 7a gets
a blank page, where the server failed, instead of the Login page. On a
journal that requires subscriptions, the two subscription purchase
addresses fail the same way ([Subscriptions](U51-subscriptions.md#a12)).
A signed-in user gets the same blank page on a journal whose payments
are not set up (Rule 2): "Enable" unticked, the method not set up, or a
fresh journal.
Basis: probe, 2026-12-31. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — The PayPal error page has no heading, and the browser tab shows only a bar and the journal's name** · 🐞 · low.
On a journal or press that takes payments through "Paypal Fee Payment",
a payment starts with the journal's own call to PayPal, made before the
payer leaves the site. When that call fails, the payer gets a page that
reads only "A transaction error occurred. Please contact the journal
manager for details." (on a press, "… the press manager …"). The page's
heading is empty, its breadcrumb ends "Home /" with nothing after it,
and the browser tab reads "| " and the journal's or press's name, with
nothing before the bar. The call fails while the "Client ID" or "Secret"
on Settings › Distribution › "Payments" is wrong, and when PayPal cannot
be reached. The same page is shown when the payer comes back from PayPal
and the payment cannot be confirmed: its request no longer exists or, as
read from the code, PayPal does not report it approved, or its amount or
currency differs from the one requested.
Basis: probe, 2026-12-31. <sup>f-a10</sup> <sup>v2</sup>

<a id="a11"></a>
**A11 — Merging a payer's account breaks the journal's list of payments and the paid article's publishing** · 🐞 · medium · crash: server.
A manager merges the account of an Author whose article's publication
fee is recorded "Paid" into another account. From then on the app fails
on the server wherever that fee record is read. The journal's "Payments"
list never loads: it stays on "Loading". The article's workflow opens an
"Error" window, its "Payments" menu opens empty, and "Schedule For
Publication" ends in "An unexpected error has occurred." The same merge
deletes the merged account's subscriptions instead of moving them. Any
recorded payment that names the merged account breaks the list in the
same way. That includes a waiver, which names the editor who saved it,
and a subscription or article bought online. On a press nothing fails on
screen. A reader who bought a book file and whose account is merged into
another loses the purchase: the remaining account is asked to pay for
the file again.
Basis: probe, 2026-12-31. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — After a journal switches payments off, the side menu keeps "Institutions" until the page is reloaded** · 🐞 · low.
When a journal manager saves Settings › Distribution › "Payments" with
"Enable" unticked, the side menu drops "Payments" at once but keeps
"Institutions", although ticking "Enable" had added the two together.
"Institutions" goes only when the page is next loaded. Nothing is lost:
the setting is saved, and the stray entry still opens the Institutions
page. Reloading the page, or opening any other, shows the right menu. It
happens while the journal's institutional statistics are off, the
default. With them on, "Institutions" belongs in the menu for the
statistics anyway, so it rightly stays. Only a journal's side menu
follows "Enable": a press has the "Payments" tab too, but its side menu
never gains either entry.
Basis: test run; probe, 2026-12-31. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — A reader who pays the membership fee through PayPal gets a server error and the journal records no payment** · 🐞 · medium · crash: server.
On a journal that takes payments through "Paypal Fee Payment" and sets
an "Association Membership" fee, a reader can pay the "Individual
Membership Fee" at the journal's address followed by
`user/payMembership`. No page links to that address. When PayPal sends
the reader back after the payment, the journal's server fails before it
records anything.
PayPal has taken the money by then (read from the code), but the
journal's "Payments" list stays empty and nobody at the journal is told
that the reader paid.
The other fees paid through PayPal come back without the error: article,
issue, subscription and publication fees and, on a press, a file sale
were recorded. On an install with PHP's assertions on, the default of a
development install, the membership page itself already fails, before
PayPal.
Basis: probe, 2026-12-31. <sup>f-a13</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 saw recorded what the Summary gives as "the code records subscription, issue and publication fees the same way": each was opened on screen, completed with `OJSPaymentManager::fulfillQueuedPayment()` run from PHP in place of PayPal's return, and read in the journal's list of payments (2026-12-31)

<a id="a14"></a>
**A14 — A payment address naming no payment method that is set up ends on a bare "404 Not Found" page** · 🐞 · low.
A payer who presses "Send notification of payment" on a payment page
opened before the journal emptied "Manual Payment Instructions" gets a
page reading only "404 Not Found": no header, menu or footer, and
nothing in the browser tab's title. The same bare page answers any
payment address that names no payment method set up on the journal: a
misspelt or missing method name, as in a link that names the method
wrongly, or the PayPal method while no "Account Name" is saved.
It happens on a journal and on a press, signed out and signed in. The
payer expects a page of the journal's site saying the payment cannot be
made, as an address naming no payment request gets on a journal (Rule
9); instead the page says nothing about the payment and offers no way
back.
Basis: probe, 2026-12-31. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — A fee recorded "Paid" can name another Author, not the submitting Author, as the payer, and which one can change each time it is recorded** · 🐞 · minor.
On a submission with two or more Authors assigned, saving "Paid" in the
workflow's "Payments" menu records the payment as made by whichever of
them the app finds first. Sometimes that is the submitting Author,
sometimes another Author, and on the same submission it can change each
time the fee is recorded, whoever saves. The journal's "Payments" list
then names under "User" whichever Author was picked, so a fee set back
to "Unpaid" and saved "Paid" again can list another payer. The record
should name the submitting Author, as
it always did until 2015 (read from the code's history) and as the app's
own code still intends: a slip, not a choice.
Since: 2015-03-04 · Basis: probe, 2026-12-31. <sup>f-a15</sup>

<a id="a16"></a>
**A16 — A fee recorded "Paid" is stored as a waiver, and one recorded "Waived" as a manual payment** · 🐞 · invisible.
Each record the workflow's "Payments" menu saves also stores the payment
method it was made through, and the two options store each other's: a
fee saved "Paid" is stored as a waiver, and one saved "Waived" as a
payment through "Manual Fee Payment". No screen shows the method today:
the list of payments has no column for it and its rows open nothing,
and no message, email or export reads it. Any later report, export or
other reader of the journal's recorded payments would mislabel every
recorded publication fee. The names were right until the menu was
rebuilt in 2021 (read from the code's history).
Since: 2021-01-26 (pkp/pkp-lib#6419) · Basis: probe, 2026-12-31. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — A refused fee, corrected and saved, still shows the refusal, and the box has no name, until the page is reloaded** · 🐞 · minor.
A Journal Manager types an amount "Payment Types" refuses, such as
"abc", corrects it and presses "Save" again. The amount is stored and
"Your changes have been saved." shows, but "Errors occurred processing
this form" and its message stay at the top, and the corrected box is
still without its name. The page says at once that the save worked and
that it failed. A reload clears it.
Basis: probe, 2026-12-31. <sup>f-a17</sup>

<a id="a18"></a>
**A18 — Right after a refused save on "Payment Types", leaving asks nothing and the typed amounts are lost** · 🐞 · minor.
A changed fee that is not saved brings a question before the tab or the
page is left (Rule 4a). Right after a refused save none comes, although
nothing was stored and every box still shows what was typed: pressing
another tab of the "Payments" page opens it, leaving the page leaves it,
and the typed amounts are gone. Once a box is changed again, the
questions are back.
Basis: probe, 2026-12-31. <sup>f-a18</sup>

<a id="a19"></a>
**A19 — Reloading the "Payment Notification" page sends the journal another "Manual Payment Notification"** · 🐞 · minor.
On a journal, a payer who has pressed "Send notification of payment" and
then reloads the page that says "Payment notification sent", or comes
back to it from "Continue" with the browser's Back, sends the journal's
principal contact the email again. No question is asked and the page
reads the same, so the payer does not learn of it, and the journal gets
several notices for one payment.
Basis: probe, 2026-12-31. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — "Paid" cannot be saved for a submission with no Author assigned or a fee of 1000000 or more, and a "Waived" record is lost** · 🐞 · user-visible · crash: server.
In the workflow's "Payments" menu, "Save" with "Paid" chosen fails on the
server for a submission whose Author has been removed from the
Participants panel, and for every submission of a journal whose "Article
Processing Charge" is 1000000 or more, as it can be in a currency with
small units. The editor reads "An unexpected error has occurred. Please
reload the page and try again.", and trying again does not help. The
journal cannot record a fee it has received. If the fee was recorded
"Waived" before, that record is lost too, and the article it had
released for publishing is held back again, while the open panel shows
"Paid". "Waived" can still be saved.
Basis: probe, 2026-12-31. <sup>f-a20</sup>

<a id="a21"></a>
**A21 — The journal's list of payments shows only the newest 25 and nothing says that older ones exist** · 🐞 · user-visible.
On a journal with more than 25 recorded payments, the "Payments" page's
"Payments" tab lists the newest 25 and counts only those: "1 - 25 of 25
items", with no page links. A Journal Manager or Subscription Manager
looking for an older payment reads that it was never recorded. Only a
larger number in "Items per page:" shows more, 100 at most, and the
choice is lost on a reload. On a journal whose own "Items per page" is
as low as 2, that box does not show either, so the older payments cannot
be reached.
Basis: probe, 2026-12-31. <sup>f-a21</sup>

### OMP

<a id="omp1"></a>
**OMP1 — A press arrives with the manual method chosen** · ✅ · invisible.
On a new press "Payment Plugins" already reads "Manual Fee Payment"; on a
new journal it reads nothing until a method is chosen. Payments stay off
on both until "Enable" is saved.
Basis: probe, 2026-12-31. <sup>f-omp1</sup>

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-31: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`. Paths without an app are OJS's unless the note says
otherwise.

The whole page was driven on this version on 2026-12-31, on PostgreSQL,
each part in two runs or more on scratch journals, presses and servers of
its own, by four kept scripts under
`lines/stable-3_5_0/shared/playwright/checks/U52-stable-3_5_0/`:
`K1/k1.js` (Purpose, Actors, the "Payments" tab of Settings, Rules 1 to 3,
Settings 1 to 5 and 10), `K2/k2.js` ("Payment Types", the list of
payments, Rules 4 to 7a, 17 and 17a, Settings 6 to 8), `K3/k3.js` (the
payment pages, Rules 8 to 12, the emails, Settings 9) and `K4/k4.js` (the
workflow's "Payments" menu, Rules 13 to 16). A note that says "on this
version" or names K1 to K4 means those runs.

Every probe or test run dated 2026-12-15 or earlier was driven on the
apps' development line, on scratch journals and presses with throwaway
accounts and read-only on `publicknowledge`; it stays as the history of
the claim, and the code it passed through is the same here except where a
note says otherwise. Notes td1 to td16 each name the rules they settled;
what the test installs cannot show is named in note n.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-31 on this version (Fields, the "Payments" tab; K1, two runs), on a journal and on a press: "Paypal Fee Payment" holds "Test Mode", "Account Name", "Client ID" and "Secret" in that order; "Test Mode" is one box labelled "Enable", the other three are text boxes, as the row says. Code: `PaypalPaymentPlugin::addSettings()`, OJS and OMP: one `FieldOptions` and three `FieldText` fields.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-31 on this version (Rule 9; A10; K3, two runs or more), on a journal for the APC's task and for an article's galley link, and on a press for a book file: an empty `h1`, the breadcrumb "Home /", the browser tab "| {journal}" (on a press "| {press}") and the one sentence, with "Test Mode" unticked and ticked, "Client ID" and "Secret" "x" and, on the journal, empty. The control, the page of an address naming no payment request: heading "Payment", breadcrumb "Home / Payment", tab "Payment | {journal}". Code: note l; `message.tpl` prints `{translate key=$pageTitle}` in its `h1`, its breadcrumb and the tab's title, and the PayPal method assigns no `pageTitle`.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-31 on this version (Rule 15; K4, two runs or more), as the Journal Manager, in the Production and Copyediting stages, for a published and for a future issue: on an article with no issue the first press of "Schedule For Publication" opened "Select an issue to schedule for publication", and "Save" there the window "Schedule For Publication" with the fee's line and no confirm button; a second press opened that window at once. The same for a fee never requested and one requested. "Paid" and "Waived" cleared the line with no reload, and the article was published, or scheduled. With "Unpaid" saved on a published article, its new version's "Publish" listed the line again. Code: note j; *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*, its Rules 3 to 4 and 7.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-31 on this version (Rule 16; A2; K4, two runs): the APC requested on two submissions, one then recorded "Paid" and the other "Waived": the Tasks panels of the submitting Author and of a second assigned Author kept both rows; pressed, each opened the payment page with "50.00 (USD)"; publishing the two articles left the rows.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-31 on this version (Rule 2; A5; K1, two runs), on a seeded journal and on one made on "Create Journal": with "Enable" alone saved, "Currency" and "Payment Plugins" still showed nothing chosen after a reload, and neither offers an empty line. With "Manual Fee Payment", its instructions, an "Article Processing Charge" of 50 and no currency: "Request publication fee (50 )", the payment page's "Fee" "50.00", the email's "The cost is 50 ()." and, after "Paid", the list's "Amount" "50". Code: an untouched list posts an empty text here (`Field::getEmptyValue()`), which `PKPBackendPaymentsSettingsController::edit()` accepts for "Currency" and `OJSPaymentManager::getPaymentPlugin()` reads as no method.

<a id="fn-a"></a>
**a** — OJS `classes/payment/ojs/OJSPaymentManager.php` (extends lib/pkp `classes/payment/PaymentManager.php`): `isConfigured()` is `PaymentManager::isConfigured()` (a chosen plugin exists and its own `isConfigured($context)` holds) and `paymentsEnabled`; `publicationEnabled()` adds `publicationFee > 0`, `purchaseArticleEnabled()`, `purchaseIssueEnabled()` and `membershipEnabled()` their own fee `> 0`, `onlyPdfEnabled()` `restrictOnlyPdf`. The APC's three consumers: OJS `classes/decision/types/Accept.php` and `SkipExternalReview.php` `getSteps()` prepend `RequestPayment::getPaymentForm()` when `publicationEnabled()`; `pages/dashboard/DashboardHandler.php` sets `pageInitConfig.publicationSettings.submissionPaymentsEnabled` from `publicationEnabled()`, which `workflowConfigEditorialOJS.js::getHeaderItems()` reads; `classes/publication/Repository.php::validatePublish()` (note j). Live-probed 2026-09-02 (the workflow-screen spec's probe; Rule 5): the header's "Payments" absent with payments enabled, a fee of 50 and no instructions, present once the instructions were saved, absent again at a fee of 0. Live-probed 2026-09-20 (seed facts; Rule 5): with no instructions "Accept Submission" had no "Request Payment" page. Live-probed 2026-09-27 (Rule 5; note td2): the three consumers came and went together at every end of the rule. Live-probed 2026-12-31 on this version (Purpose; Rule 5; K1, K2, two runs): the whole paragraph, from the settings to the list; "Request Payment", the menu and the publish window's line went together with the amount emptied, an amount of 0, "Enable" unticked, the instructions emptied and PayPal with no "Account Name", and came back together.

<a id="fn-b"></a>
**b** — lib/pkp `templates/management/distribution.tpl` carries the tab `payments` (`manager.paymentMethod` "Payments") mounting `PKPPaymentSettingsForm`; OMP has no override of it, so a press shows the tab; OPS `templates/management/distribution.tpl` overrides it with the tabs license, dois, indexing, access and statistics only; OPS ships no `plugins/paymethod` and no `api/v1/_payments`. OMP has no `pages/payments`, its `classes/decision/types/` use no `RequestPayment`, and `workflowConfigEditorialOMP.js::getHeaderItems()` adds no `WorkflowPaymentDropdown`. OMP `schemas/context.json` gives `paymentPluginName` the default `ManualPayment`; OJS `schemas/context.json` gives none. OMP's `pages/payment`, `OMPPaymentManager` and the publication-format sale (with the `NOTIFICATION_TYPE_CONFIGURE_PAYMENT_METHOD` notice its `PublicationFormatMetadataForm` raises) belong to *Publication formats & proof terms* and *Monograph landing page*. Live-probed 2026-09-25 (the Subscriptions spec's probe; the absence paragraph): the press's Distribution tabs read "License, DOIs, Search Indexing, Payments, Statistics", its "Payments" tab showed "Enable", and saving it added no "Payments" to the side menu; the server's tabs read "License, DOIs, Search Indexing, Access, Statistics"; `{context}/payments` answered "404 Not Found" on both. Live-probed 2026-09-27 (the absence paragraph; note td1): the same on a scratch press and a scratch server; on the press, with payments saved on, `payment/pay/999999` also answered "404 Not Found", its workflow header had no "Payments", and "Accept Submission" opened on "Accept Submission: Notify Authors". Live-probed 2026-12-31 on this version (the absence paragraph; K1, K4, two runs): on a press with payments set up, `{press}/payments` answered "404 Not Found" for the Press Manager, a Reader, the Site Administrator and a visitor, the workflow header had no "Payments", and "Accept and Skip Review" and "Accept Submission" opened on "…: Notify Authors"; on a preprint server the Distribution tabs read "License, DOIs, Search Indexing, Access, Statistics", the payment addresses answered "404 Not Found", and "Manage Emails" has no row on payments.

<a id="fn-c"></a>
**c** — Role gates. lib/pkp `api/v1/_payments/PKPBackendPaymentsSettingsController.php` (mounted by OJS and OMP `api/v1/_payments/index.php`): `has.user`, `has.context`, `roleAuthorizer([ROLE_ID_SITE_ADMIN, ROLE_ID_MANAGER])`; the tab itself is on `ManagementHandler::distribution()`. OJS `pages/payments/PaymentsHandler.php` assigns `paymentTypes`, `savePaymentTypes` and `payments` to `ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN`, `ROLE_ID_SUBSCRIPTION_MANAGER` behind `PKPSiteAccessPolicy`; `controllers/grid/subscriptions/PaymentsGridHandler.php` the same roles behind `ContextAccessPolicy`. The menu: OJS `api/v1/submissions/SubmissionController.php::getSubmissionPaymentForm()` (`GET submissions/{id}/publications/{pid}/_components/submissionPayment`, roles `ROLE_ID_SUB_EDITOR`, `ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN`, `ROLE_ID_ASSISTANT`, in `requiresSubmissionAccess`) and `api/v1/_submissions/BackendSubmissionsController.php::payment()` (`PUT _submissions/{id}/payment`, the same four roles with `SubmissionAccessPolicy`). The payment page: `pages/payment/PaymentHandler.php::pay()` sends a signed-out visitor to `Validation::redirectLogin()`. Live-probed 2026-09-02 (the workflow-screen spec's probe; Actors row 4): an assigned Copyeditor's header read "Payments", "Library"; the Author's header never showed "Payments". Live-probed 2026-09-27 (Actors rows 1–5; notes td2, td6, td12): the tab opened for the Journal Manager, Editor, Production Editor and a Site Administrator not otherwise enrolled, on a journal and on a press; the Subscription Manager, Section Editor, Guest Editor, Copyeditor, Layout Editor, Funding Coordinator, Author, Reviewer and Reader (OMP: Series Editor, Copyeditor, Author, Reader) got the access-denied page at its address, a signed-out visitor the Login page. Live-probed 2026-12-31 on this version (Actors rows 1 to 5; K1, K4, two runs), one account per role. Row 1: the tab opened and saved for the Journal Manager, Editor, Production Editor and Site Administrator, and for a Site Administrator with Reader alone in the journal; it refused every other role with "The current role does not have access to this operation.", a member of a created manager-level role without "Permit changes to Settings" included. Row 2: that member, and the Site Administrator with Reader alone, opened the "Payments" page, read the list and saved "Payment Types" ("Your changes have been saved."); the administrator met the "Error" window on Settings › Distribution, on "Payments" and in the workflow, whose header had no "Payments". Row 4: a Journal Manager who was a submission's only Author read "Library" alone in the view of "My Submissions" and "Payments" in the editorial view, and saved "Waived" and "Paid" there.

<a id="fn-d"></a>
**d** — lib/pkp `classes/components/forms/context/PKPPaymentSettingsForm.php`: group `setup` (`navigation.setup` "Setup"); `paymentsEnabled` `FieldOptions` (label `common.enable` "Enable", option `manager.payment.options.enablePayments`, OMP's own text "…for this press…"); `currency` `FieldSelect` (`manager.paymentMethod.currency` "Currency", `Locale::getCurrencies()` by local name, `showWhen` `paymentsEnabled`); `paymentPluginName` `FieldSelect` (`plugins.categories.paymethod` "Payment Plugins", the display names of `PluginRegistry::loadCategory('paymethod', true)`, `showWhen` `paymentsEnabled`). Each method adds its group on `Form::config::before`: `plugins/paymethod/manual/ManualPaymentPlugin.php::addSettings()` group `manualPayment` ("Manual Fee Payment", `showWhen` `paymentsEnabled`) with `manualInstructions` `FieldTextarea` (`plugins.paymethod.manual.settings` "Manual Payment Instructions"); `plugins/paymethod/paypal/PaypalPaymentPlugin.php::addSettings()` group `paypalpayment` ("Paypal Fee Payment", `showWhen` `paymentsEnabled`) with `testMode` (`plugins.paymethod.paypal.settings.testMode` "Test Mode", option "Enable"), `accountName` "Account Name", `clientId` "Client ID", `secret` "Secret" (each a `FieldText`). Saving: ui-library `components/Form/Form.vue::submitValues()` posts every field, hidden ones included; `PKPBackendPaymentsSettingsController::edit()` reads `paymentsEnabled` as `=== 'true'`, validates `currency` (the `currency` rule, which an empty value skips), calls the hook `API::payments::settings::edit` where each `PaymethodPlugin::saveSettings()` stores its own fields (the manual method `manualInstructions` every time, PayPal the four it receives), then `contextService->edit()`; `FormPage.vue` shows `form.saved` "Saved". The side menu: `SettingsPage.vue` on the `form-success` of `FORM_PAYMENT_SETTINGS`, when `paymentsNavLink` is set (OJS `pages/management/SettingsHandler.php::distribution()` sets it, OMP does not), adds `institutions` and `payments` when `paymentsEnabled` is on and removes only `payments` when it is off (note f-a12); the page's server-built menu drops both on the next load. Set up: `ManualPaymentPlugin::isConfigured()` non-empty `manualInstructions`, `PaypalPaymentPlugin::isConfigured()` non-empty `accountName`; no set-up check reads `currency`. Live-probed 2026-09-20 (seed facts; Rules 1, 2): the tab saved "Enable", "Currency" and "Payment Plugins" with the chosen method's boxes on the same tab, and the side menu gained the "Payments" page after the save. Live-probed 2026-09-27 (Fields, the "Payments" tab; Rules 1, 2; notes td1, td2): the side menu's "Institutions" and "Payments" came on the same page right after a ticked "Save"; after an unticked one "Payments" went at once and "Institutions" only at the next page load (note f-a12). Live-probed 2026-12-31 on this version (Fields, the "Payments" tab; Rules 1, 2; K1, two runs), on a journal and on a press, seeded and made on "Create Journal" and "Create Press": as the body says. "Manual Payment Instructions" holding only spaces answered "Saved" and was empty after a reload, with no "Request Payment" page (OJS; not tried on a press).

<a id="fn-e"></a>
**e** — OJS `classes/subscription/form/PaymentTypesForm.php`: `publicationFee`, `purchaseArticleFee`, `purchaseIssueFee`, `membershipFee` (float), `restrictOnlyPdf` (bool), plus `purchaseArticleFeeEnabled`/`purchaseIssueFeeEnabled` that no field posts; each fee checked by `FormValidatorCustom` 'optional' `is_numeric($fee) && $fee >= 0` with `manager.payment.form.numeric`; `execute()` stores all through `JournalDAO::updateObject()`. `templates/payments/paymentTypesForm.tpl`: sections `manager.payment.authorFees` "Author Fees" (+ `.authorFeesDescription`), `manager.payment.readerFees` "Reader Fees" (+ `.readerFeesDescription`), `manager.payment.generalFees` "General Fees" (+ `.generalFeesDescription`); labels `manager.payment.options.publicationFee` "Article Processing Charge", `.purchaseIssueFee` "Purchase Issue", `.purchaseArticleFee` "Purchase Article", `.onlypdf`, `.membershipFee` "Association Membership"; each fee `{if $fee==0}` shown empty; `fbvFormButtons` `common.save`, then `common.requiredField`. `PaymentsHandler::savePaymentTypes()`: valid → `createTrivialNotification()` (`common.changesSaved` "Your changes have been saved."), else the form again with its error. No frontend template reads `publicationFee` or `membershipFee`; `purchaseArticleFee`/`purchaseIssueFee` are read by the galley links only (the Subscriptions spec's note l); the locale keys `about.authorFees`, `payment.membership.buyMembership` and `payment.publication.payPublication` are used nowhere. Live-probed 2026-09-27 (Rules 4, 4a, 6, 7; notes td3, td4). Rule 6, on a scratch journal requiring subscriptions, a Reader with none: with "Purchase Article" 5 both galley links read "Requires Subscription or Fee PDF (USD 5)" and "… HTML (USD 5)" and opened "Manual Fee Payment" with "Purchase Article Fee" and "5.00 (USD)" (signed out, the Login page); with only "Purchase Issue" 7 and no "Full Issue" galley the links read "Requires Subscription PDF" and led to the "Subscriptions" page; with "Only Restrict Access to PDF…" ticked the HTML galley opened. Live-probed 2026-12-31 on this version (Fields, "Payment Types"; Rules 4 to 7; K2, two runs): the tab and its messages as the body says; "0.5", ".5", "5.", "+7", "10.555" and "1000000.25" were stored, "1,000", "5 USD" and "5-" refused. Corrections to Rules 4, 4a and 7: notes td3, td4.

<a id="fn-f"></a>
**f** — OJS `controllers/grid/subscriptions/PaymentsGridHandler.php`: columns `common.user` "User", `manager.payment.paymentType` "Payment Type", `manager.payment.amount` "Amount", `manager.payment.timestamp` "Timestamp"; `PagingFeature`; the default `GridRow` (no row actions); `loadData()` `OJSCompletedPaymentDAO::getByContextId()` `ORDER BY timestamp DESC`. `PaymentsGridCellProvider.php`: the user's full name or `common.user.nonexistent` "[Nonexistent user]"; `OJSPaymentManager::getPaymentName()` (`payment.type.publication` "Publication Fee", `.subscription` "Subscription Fee" + " ({type})", `.purchaseArticle`, `.purchaseIssue`, `.membership` "Individual Membership Fee"; older data's donation, submission and fast-track names); `getAmount() . ' ' . getCurrencyCode()` (a float, so "50 USD", a waiver "0 "); the stored timestamp. Its `viewPayment()` is an empty stub no row links to (docs/tracking/UNASSIGNED.md). Live-probed 2026-09-27 (Fields, the list; Rule 17; note td15). `loadData()` returns an array of one page (`getByContextId()` with the grid's range), so the grid counts that page as the whole list (note f-a21). Live-probed 2026-12-31 on this version (Fields, the list; Rules 17, 17a; K2; note td15).

<a id="fn-g"></a>
**g** — ui-library `src/pages/workflow/components/header/WorkflowPaymentDropdown.vue` (`Dropdown` labelled `common.payments` "Payments", holding the form fetched from `…/_components/submissionPayment`), pushed first by `workflowConfigEditorialOJS.js::getHeaderItems()` when `publicationSettings.submissionPaymentsEnabled`, on every stage; the author configs never add it. OJS `classes/components/forms/publication/SubmissionPaymentsForm.php`: `publicationFeeStatus` `FieldRadioInput` (`payment.type.publication` "Publication Fee"; `payment.waived` "Waived", `payment.paid` "Paid", `payment.unpaid` "Unpaid"), value "paid" when a completed `PAYMENT_TYPE_PUBLICATION` with an amount exists for the submission, "waived" when its amount is 0, else "unpaid"; PUT to `_submissions/{id}/payment`. `BackendSubmissionsController::payment()`: 404 unless `publicationEnabled()`; "waived" does nothing over a waiver, else deletes a paid record and creates and fulfils a queued payment of 0 and currency '' for the saving user (method name `ManualPayment`); "paid" does nothing over a paid record, else deletes a waiver and creates and fulfils one of `publicationFee` and `currency` for the first of the submission's Author stage assignments an unordered query returns (method name `Waiver`; note f-a15); "unpaid" deletes the record; answers `[]`. The two method names are swapped and read nowhere (code; the stored rows read 2026-12-15; note f-a16). `OJSPaymentManager::fulfillQueuedPayment()` writes `completed_payments` and deletes that queued payment. No `SubmissionLog` call, no mail, no notification. Live-probed 2026-09-27 (Fields, the menu; Rules 13, 14; note td10): "Save" answered 200 and showed "Saved", the panel staying open; the button sits first in the header row, before "Preview", "Activity Log" and "Library". Live-probed 2026-12-15, OJS main, three runs (Fields, the menu; Rules 13, 14, 17; A15, A16): offered as Rule 13 and Actors row 4 say, at the Submission, Review, Copyediting and Production stages and on a published article; the two Authors' header held only "Library", an unassigned Section Editor got the access-denied page inside the workflow window and the Subscription Manager an "Error" page; every save, sent as `POST _submissions/{id}/payment` with `X-Http-Method-Override: PUT` and `publicationFeeStatus`, answered 200 `[]` and showed "Saved" in the panel, with no page notice; the choice read the same on the page, after reopening and after a reload; the Activity Log kept 15 rows across seven saves. OMP (a press with payments saved on) and OPS showed no "Payments" in the header. "Paid" with no Author assignment, and an amount above the `completed_payments.amount` column: note f-a20. Live-probed 2026-12-31 on this version (Fields, the menu; Rules 13, 14, 14a; K4, two runs): offered on a draft, in Submission, Review, Copyediting and Production, on a declined, a scheduled and a published article; "Saved" shows in the panel, which stays open; thirteen saves sent no email and added no Activity Log line. Two editors on one submission: with "Paid" saved by the Journal Manager after the Section Editor had opened the workflow, the Section Editor's menu read "Unpaid", and "Waived" saved there replaced the record with no notice.

<a id="fn-h"></a>
**h** — OJS `pages/payment/PaymentHandler.php`: `pay()` (sign-in first; `QueuedPaymentDAO::getById()`; none → the page `common.payment` "Payment" with `payment.notFound`; else `PaymentManager::getPaymentForm()->display()`, the form built by the method chosen at that moment). `plugin()` redirects to `payment/index` (an operation `PaymentHandler` does not have: "404 Not Found", note f-a14) when the name is empty or names no paymethod plugin, and when the plugin is not `isConfigured()` (Manual: instructions empty; PayPal: "Account Name" empty); otherwise `handle()`, where the manual plugin sends a missing request to the journal's home page and an operation other than `notify` throws. `ManualPaymentPlugin::getPaymentForm()` → `plugins/paymethod/manual/templates/paymentForm.tpl` (`plugins.paymethod.manual` "Manual Fee Payment"; `.purchase.title` "Title"; `.purchase.fee` "Fee" `{if $itemAmount}` with `%.2f` and " (CODE)" `{if $itemCurrencyCode}`; `manualInstructions|strip_unsafe_html|nl2br`; `.sendNotificationOfPayment` to `payment/plugin/ManualPayment/notify/{id}`). `handle('notify')`: sends `ManualPaymentNotify` (note k) and shows the page `plugins.paymethod.manual.paymentNotification` "Payment Notification", `.notificationSent` "Payment notification sent", and `common.continue` "Continue" to `QueuedPayment::getRequestUrl()`, which `OJSPaymentManager::createQueuedPayment()` set: the APC `dashboard/mySubmissions?workflowSubmissionId={id}` (the wizard while the submission is incomplete); a subscription bought `issue/current`; renewed `user/subscriptions`; an article `article/view/{id}`; an issue `issue/view/{id}`. It records nothing (`fulfillQueuedPayment()` is not called). `pay()`'s not-found page, the notify page and the PayPal error (note l) all display lib/pkp `templates/frontend/pages/message.tpl`; the first two assign its `pageTitle`, the third does not (note f-a10). OMP's `PaymentHandler::plugin()` is the same. Live-probed 2026-09-27 (Fields, the manual page; Rules 3, 9–11; notes td6, td7, td9). Live-probed 2026-12-09, OJS main, two runs (Fields, the manual page; Rules 9, 10; notes td8, td9, f-a14): signed out, the email's link led to the Login page and signing in there to "Manual Fee Payment"; the task's link, a co-author's task and the four reader purchases opened the same page, laid out as Fields says; "Send notification of payment" showed "Payment Notification", "Payment notification sent" and "Continue", and each press sent one "Manual Payment Notification" to the principal contact; "Continue" led where Rule 10 says; `payment/pay/999999` showed "Payment" for the Author, the Reader, the Journal Manager and the Section Editor, and sent a visitor to the Login page. On OMP main the press's notification page and email were the same. Live-probed 2026-12-31 on this version (Fields, the manual page; Rules 3, 9 to 11; K3, two runs or more): as the body says; "1234.50 (EUR)" beside "50.00 (USD)". A reader's way in: the locked galley link, "Save" on "Purchase Subscription", "Renew" on "My Subscriptions", and on a press the file's "Purchase" link. Notes td6, td7, td14, f-a19.

<a id="fn-i"></a>
**i** — OJS `classes/decision/types/traits/RequestPayment.php`: `getPaymentForm()` is the step `editor.article.payment.requestPayment` "Request Payment" with `classes/components/forms/decision/RequestPaymentDecisionForm.php` (`common.payment` "Payment": `payment.requestPublicationFee` "Request publication fee ({$feeAmount})", `feeAmount` = `publicationFee . ' ' . currency`; `payment.waive` "Waive"); `requestPayment()` queues a `PAYMENT_TYPE_PUBLICATION` payment of `publicationFee`/`currency` under the editor's own user id, then for each `getAssignedAuthorIds()` a `NOTIFICATION_TYPE_PAYMENT_REQUIRED` task (`NOTIFICATION_LEVEL_TASK`, assoc `ASSOC_TYPE_QUEUED_PAYMENT`) and a `PaymentRequest` email (note k); `Accept::runAdditionalActions()` and `SkipExternalReview::runAdditionalActions()` call it for the `payment` action whatever `requestPayment` holds. The task: lib/pkp `PKPNotificationManager` `payment.type.publication.required` "The publication fee is due for payment.", URL `payment/pay/{queuedPaymentId}`; the line under it `NotificationsGridCellProvider::_getTitle()`, the submission's current title. A queued payment and its task are deleted only by `QueuedPaymentDAO::deleteById()`, which `fulfillQueuedPayment()` of that same payment calls (an online payment); requests carry no expiry date, so `deleteExpired()` never takes them. Live-probed 2026-09-20 (the decision-recording spec's probe; Rule 8): after "Accept and Skip Review" with the fee, the Author's Tasks panel read "The publication fee is due for payment." and the mailbox held "Payment Request Notification" from the principal contact, with "Waive" chosen too. Live-probed 2026-09-27 (Rule 8; note td5). Live-probed 2026-12-31 on this version (Rule 8; Actors row 3; K1, K3, two runs): "Accept and Skip Review" and "Accept Submission", with the fee requested and with "Waive"; both assigned Authors were emailed and given the task, a contributor with no account and every other role nothing.

<a id="fn-j"></a>
**j** — OJS `classes/publication/Repository.php::validatePublish()`: `publicationFeeStatus` `editor.article.payment.publicationFeeNotPaid` while `publicationEnabled()` and no completed `PAYMENT_TYPE_PUBLICATION` exists for the submission, checked on every publish of every version, whether or not a request was made. Live-probed 2026-08-29 (the publish spec's probe): with payments enabled, a fee of 100 and "Manual Fee Payment" but no instructions the requirement did not arm. Live-probed 2026-09-27 (Rule 15; note td11). Live-probed 2026-12-31 on this version (Rule 15; K4, two runs or more; notes v3, td11).

<a id="fn-k"></a>
**k** — OJS `classes/mail/mailables/PaymentRequest.php` (key `PAYMENT_REQUEST_NOTIFICATION`, name `mailable.paymentRequest.name` "Payment Request"; variables `queuedPaymentUrl` → `payment/pay/{id}`, `submissionGuidelinesUrl` → `about/submissions`; footer `emails.paymentRequestNotification.footer`), `locale/en/emails.po` `emails.paymentRequestNotification.subject|body`; sent by `RequestPayment::requestPayment()` `from(contactEmail, contactName)` to each assigned Author. `plugins/paymethod/manual/mailables/ManualPaymentNotify.php` (`MANUAL_PAYMENT_NOTIFICATION`, installed from the plugin's `emailTemplates.xml`; `emails.manualPaymentNotification.subject|body` in the plugin's `locale/en/emails.po`; `senderUsername`, and `paymentName`, `paymentAmount`, `paymentCurrencyCode` from lib/pkp `classes/mail/variables/QueuedPaymentEmailVariable.php`), sent by `ManualPaymentPlugin::handle('notify')` with `sender($user)` and `to(contactEmail, contactName)` in the primary language. OMP's body reads "…for the press {$contextName} and the user {$senderName} (username "{$senderUsername}")… Open Monograph Press Manual Payment plugin.". `PKPBackendPaymentsSettingsController::edit()`, `PaymentsHandler::savePaymentTypes()` (its toast aside), `BackendSubmissionsController::payment()` and `PaymentHandler::pay()` send no mail and create no notification. Live-probed 2026-09-25 (the Subscriptions spec's check; Side effects, A8): a reader's "Send notification of payment" for a subscription delivered "Manual Payment Notification" from the reader's own address to the principal contact. Live-probed 2026-09-27 (Side effects; notes td5, td6, td14): the manual notification prints the amount as "The cost is 50 (USD)." where the page shows "50.00 (USD)"; saving either settings tab, recording the fee and opening a payment page moved no mailbox count, while a control notification sent afterwards arrived. Live-probed 2026-12-31 on this version (Side effects; K3, two runs or more): both emails word for word; the amount prints as entered ("50 (USD)", "1234.5 (EUR)"), and "The cost is 0 (USD)." for a subscription type that costs 0. "Manage Emails" has one row on payments, "Payment Request".

<a id="fn-l"></a>
**l** — `plugins/paymethod/paypal/PaypalPaymentForm.php::display()`: in sandbox mode `common.sandbox`; otherwise an Omnipay `PayPal_Rest` purchase with `clientId`, `secret` and `testMode` (PayPal's sandbox when set), redirecting to PayPal, and any failure shows `plugins.paymethod.paypal.error` "A transaction error occurred. Please contact the journal manager for details." on `message.tpl` with no `pageTitle` (notes h, f-a10); PayPal returns to `payment/plugin/PaypalPayment/return?queuedPaymentId=…`, where `PaypalPaymentPlugin::handle()` confirms the amount (a payment not approved, of another amount or currency, or whose request is gone shows the same error) and calls `fulfillQueuedPayment()` (records the payment, deletes the request and its task, activates or renews a subscription) and sends to the request URL. The test installs run `sandbox = Off` (`config.test.inc.php`) with no PayPal account. Live-probed 2026-09-27 (Rules 3, 9; Settings bullet 5; note td9): with "Account Name" "test" and "Client ID" and "Secret" empty or "x", the page answered 200 with no redirect and showed the error, "Test Mode" ticked or not; the server logged "PayPal transaction exception: Authentication failed due to invalid authentication credentials or a missing Authorization header.". Live-probed 2026-12-31 on this version (Rules 3, 9; Settings bullet 5; K1, K3, two runs or more): the same error with "Account Name" alone and with all four fields filled, and the same line in the server's log; on this version's page, note v2.

<a id="fn-m"></a>
**m** — OJS `pages/user/UserHandler.php::payMembership()` queues `PAYMENT_TYPE_MEMBERSHIP` for `membershipFee` (even at 0) and shows the method's page, with no check of its own; `PaymentManager::queuePayment()` queues nothing unless payments are set up (note f-a9). No template links to it. `OJSPaymentManager::createQueuedPayment()` treats the type as deprecated (`error_log` "Invalid payment type "1"" on every visit, `assert(false)`, no request URL). `fulfillQueuedPayment()` (PayPal's return, note l) stops in `createCompletedPayment()` with a `TypeError` from `Payment::getAssocId(): int` (pkp/pkp-lib#10834) before it records a payment (note f-a13). The `dateEndMembership` it would set is not in `lib/pkp/schemas/user.json`, so it is not stored, and `ArticleHandler`/`IssueHandler`, which ask for it, read null (the Subscriptions spec's note f-a33). Nothing on the screens shows or edits it. Live-probed 2026-09-27 (Actors row 6; Rule 7a; note td13). Live-probed 2026-11-27, OJS main, two runs (Rule 7a; A7, A9, A13; note td13): every visit to the page logged "Invalid payment type "1""; with no "Association Membership" set a row of amount 0 was queued; `user_settings` held no end date and `getData('dateEndMembership')` read null after a fresh load. Live-probed 2026-12-31 on this version (Rule 7a; K2, two runs): as the body says, for eight roles; with a method that is not set up, note f-a9.

<a id="fn-n"></a>
**n** — No payment completes on the test installs: they reach no PayPal account (note l), the return address PayPal calls is not a request any screen sends, and the manual method completes nothing (Rule 11). So the hand-over to PayPal (Rule 9) and a payer's return from it, approved, not approved or with another amount or currency (Rules 12, 17; A3, A10, A13), cannot be seen there. The journal's half was run instead. `PaypalPaymentPlugin::handle()` calls `OJSPaymentManager::fulfillQueuedPayment()`, which writes the completed payment with the queued payment's user, type and amount (note l); the request's user is the reader for a reader fee and the requesting editor for the APC (note i); `getPaymentName()` names the types (note f). Live-probed 2026-12-31 on this version (Rules 12, 17; A2, A13; K2, K4, two runs), each payment opened on screen, that call run from PHP in place of PayPal's return, and the list then read on screen: "Purchase Article Fee" "5 USD", "Purchase Issue Fee" "7 USD" and "Subscription Fee (Yearly)" "10 USD" with the reader as "User", and "Publication Fee" "50 USD" with the requesting Section Editor. For the APC the menu read "Paid", the publish window let the article through and the task went for both Authors. A membership payment fails there before anything is recorded (note f-a13). Live-probed 2026-09-27: every PayPal payment page showed the error of Rule 9, and after the manual method's notifications the list read "No Items". Settled in full by one payment completed with a PayPal sandbox account ("Test Mode" ticked).

<a id="fn-s0"></a>
**s0** — Scenario seeding. Scenarios 1 to 5 each run on a scratch journal from `POST scenarios/context` with throwaway `users[]` (password: the username twice): `manager` (the Journal Manager) in scenarios 1, 2, 4 and 5; `sectionEditor` in scenarios 3 and 4; `author` (the submitting Author) in every one; in scenario 3 also a second `author` account and a `reader`, in scenario 5 a `reader`. The payment settings are the `payments` key: scenario 1 `{enabled: false, publicationFee: 50}`; scenario 2 `{currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay by bank transfer.'}`; scenarios 4 and 5 the same plus `publicationFee: 50`; scenario 3 the same with `manualInstructions: 'Pay by bank transfer.\n<b>Account 123.</b>\nhttps://bank.example'`, `publicationFee: 50` and `purchaseIssueFee: 7`, together with `publishingMode: 'subscription'`, `subscriptionTypes: [{name: 'Online Year', cost: 40, currency: 'USD', duration: 12}]` and `issues: [{volume: 1, number: 1, year: 2026, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]`. Scenario 4's journal also has `issues: [{volume: 1, number: 1, year: 2026}]`, a future issue, chosen on screen in the publish button's first window; scenario 5's has `publishingMode: 'subscription'`, `subscriptionTypes: [{name: 'Free Year', cost: 0, currency: 'USD', duration: 12}]` and no `issues`. "Tidal Patterns" comes from `POST scenarios/submission` with `title: 'Tidal Patterns'` and the throwaway `author` as `submitter`: at the Submission stage in scenarios 1, 2, 3 and 5 (scenario 3 with `participants: [{username: <sectionEditor>, role: 'sectionEditor'}, {username: <second author>, role: 'author'}]`); in scenario 4 with the Section Editor in `participants[]` and `decisions: ['skipExternalReview', 'sendToProduction']` (the menu reads "Unpaid" whether or not that seeded decision requests the fee, Rule 13). Scenario 4's publish windows are the Journal Manager's: in the OJS suite's test run of 2026-09-27 the stage view's "Schedule For Publication" took the assigned Section Editor to "Publication: Title & Abstract", which read "Status: Unscheduled" with no publish button beside it, its header offering "Payments", "Preview", "Activity Log" and "Library". The windows of scenario 4 are note v3's, its last bullets notes td10's and td11's, on two browser sessions, the Section Editor's and the Journal Manager's, and a third, signed out. In scenario 5 the Reader's purchase comes before the Journal Manager changes the method. Scenario 5's request is made on screen before its steps: the Journal Manager's "Accept and Skip Review" on "Tidal Patterns" with "Request publication fee (50 USD)" chosen, as in scenario 3's first bullet. Scenario 6 runs on a scratch OMP press from `POST scenarios/context` with the throwaway `manager` (the Press Manager) and `author`, and "Tidal Patterns" from `POST scenarios/submission` with `decisions: ['sendExternalReview']`; the scenario saves the press's "Payments" tab itself, so the context is seeded without the `payments` key; "payment/pay/999999" is note td7's address, a request number no press has; its control is scenario 1. Scenario 7 runs on OPS `publicknowledge` as `manager.maya` (the Preprint Server Manager), password as `docs/process/users.md` gives it; its control is scenario 1. A scratch journal's principal contact is "Site Admin" <admin@mail.test> (seed-facts). Choosing "the US dollar" in "Currency" is the list's USD entry. The mail catcher is Mailpit at `MAILPIT_URL` (default `http://127.0.0.1:8025`), scoped by recipient address. Live-probed 2026-09-27: `publicknowledge` (OJS) keeps "Enable" unticked.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-27 (the absence paragraph; Fields, the "Payments" tab; Rule 1; OMP1), as the Journal Manager of a scratch journal, the Press Manager of a scratch press and the Preprint Server Manager of `publicknowledge` and of a scratch server. With "Enable" unticked only "Enable" shows. Ticked, the group "Setup" holds "Enable", "Currency" (a list by name, the first "UAE Dirham", none chosen, no empty choice) and "Payment Plugins" (none chosen on the journal, "Manual Fee Payment" on the press), then the groups "Manual Fee Payment" and "Paypal Fee Payment" with "Test Mode", both shown with either method chosen and with none. On the journal the two method groups came "Manual Fee Payment" first before any save and "Paypal Fee Payment" first after one; the OMP suite's test run of 2026-09-27 read "Paypal Fee Payment" first, in the groups and in "Payment Plugins", on four new presses never saved (each read twice), while the OJS suite read "Manual Fee Payment" first on a new journal seeded with its payment settings, so the order does not follow the context's own save and the body gives none. "Save" showed "Saved"; instructions changed while "Enable" was unticked were stored and showed again when it was ticked. On the journal "Institutions" and "Payments" joined the side menu on the same page after a ticked save; after an unticked one both were gone once the page was loaded again (the same page kept "Institutions", note f-a12); the press's side menu gained neither. An unsaved change survived switching to "License" and back, and was dropped with no question on leaving by the side menu or reloading, on both apps. The press's "Enable" box reads "…enabled for this press…". The server's Distribution tabs read "License, DOIs, Search Indexing, Access, Statistics"; its `/payments` and `payment/pay/1` answered "404 Not Found", its side menu had no "Payments" or "Institutions", and its workflow header read "Preview", "Activity Log", "Library". Live-probed 2026-12-31 on this version (the same claims; K1, K4, two runs): "Currency" lists 178 currencies, from "UAE Dirham" to "Zimbabwe Gold"; the order of the two method groups and of "Payment Plugins" differed from one context to the next. After an unticked save the side menu still held "Institutions" ten seconds later, and neither entry after a reload; a press's side menu never changed. An unsaved change was dropped with no question by the side menu, a reload and the browser's Back, and kept on switching tabs.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-27 (Rules 2, 5; Actors row 2), on scratch journals with "Article Processing Charge" 50, a Submission-stage, a review-stage and a Production submission, as the assigned Section Editor and the Journal Manager. The header's "Payments", the "Request Payment" page of "Accept and Skip Review" and "Accept Submission", and the publish window's "Publication Fee not paid…" all showed with "Manual Fee Payment" and instructions, and with "Paypal Fee Payment" and "Account Name" "test". None showed with the instructions empty, with "Account Name" empty, with the fee emptied, or with "Enable" saved unticked (the first page then read "…: Notify Authors"), whether the fee had been requested, never requested or recorded "Waived"; all came back with the fee. With "Currency" never chosen the option read "Request publication fee (50 )", with USD "(50 USD)". The "Subscription Policies" note "Note: To enable these options, the Journal Manager must enable the online payments module…" showed exactly while payments were not set up. The Subscription Manager opened "Payment Types" and "Payments", and "Save" showed "Your changes have been saved."; at the page's address the Section Editor, Guest Editor, Copyeditor, Layout Editor, Funding Coordinator, Author, Reviewer and Reader got the access-denied page and a signed-out visitor the Login page; on `publicknowledge`, `admin`, `manager.maya` and `editor.diana` opened it and `sectioneditor.ana`, `copyeditor.carla`, `author.alex`, `reviewer.julia` and `reader.rosa` were refused; OMP and OPS answered "404 Not Found". Live-probed 2026-12-31 on this version (Rules 2, 5; Actors row 2; K1, K2, two runs), one journal walked through twelve states of the tab. Not set up, and the same as with payments off on the workflow header, the accept page, the publish window, the "Subscription Policies" note and the reader's pages: "Enable" alone, instructions empty, instructions of spaces only, "Account Name" empty, "Enable" unticked with everything filled. Set up: instructions with or without a currency, "Account Name" alone, all four PayPal fields. A workflow already open keeps its "Payments" button until it is reloaded.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-27 (Fields, the "Payment Types" tab; Rules 4, 4a; A4) on scratch journals, as the Journal Manager: the headings, sentences and boxes as Fields gives them, and under "Save" "Required fields are marked with an asterisk: *" with no box marked or required. "abc", "-5" and "10,50" in "Article Processing Charge", "abc" in "Purchase Issue" and in "Association Membership", and "-1" in "Association Membership" were refused with "Errors occurred processing this form" at the top and "All costs must be positive numeric values (decimal points are allowed)" at the top and under the box; every box kept the typed value until a reload, after which each held its earlier value, and a refused save that also changed "Purchase Article" (5 to 6) and unticked "Only Restrict Access…" stored neither. "12.50" reloaded as "12.5", "1e3" as "1000"; "0" still read "0" right after "Save" and empty after a reload. All five boxes saved at once; the empty tab saved; the tab opened and saved on a journal whose payments were never enabled and on one with "Enable" off. With "33" typed and not saved, pressing the "Payments" tab asked "The data on this form has changed. Do you wish to continue without saving?": "Cancel" kept the tab with "33", "OK" opened the other tab and "Payment Types" then held the stored value; leaving the page raised the browser's leave question and dropped the change. The OJS suite's test run of 2026-09-27 (Rule 4; scenario 2): the form a refused save returns labels the refused box with the message itself, in place of "Article Processing Charge", while "Purchase Issue", "Purchase Article" and "Association Membership" keep their labels; the fresh form after a reload names the box "Article Processing Charge" again. Live-probed 2026-12-31 on this version (Rules 4, 4a; A4, A17, A18; K2, two runs or more): the refusals, one box at a time and two at once, the "0", "12.5" and "1000" read-backs and both questions as the body says, on the tabs "Payments", "Subscription Types", "Subscription Policies" and "Individual Subscriptions" and on leaving by the side menu, a reload and the browser's Back (the last two with the caret out of the box; with the caret in it the test browser asks nothing). After a refusal: notes f-a17, f-a18. 1000000 was stored and read back.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-27 (Rule 7; A1), on a scratch journal requiring subscriptions with "Article Processing Charge" 50, "Purchase Article" 5 and "Association Membership" 20, as a visitor, a Reader and an Author: the home page, About the Journal, Submissions, Subscriptions, Contact, Privacy Statement, the current issue, Archives and the article; the Reader's "My Subscriptions", the seven Profile tabs and the Dashboard; every step of the Author's submission wizard through "Submission complete". The only amounts were the locked galley links' "(USD 5)" on the home page's current issue, the issue page and the article page, and the "Subscriptions" page's subscription type cost "10.00 (USD)". About the Journal lists no fee and has no "Policies" section. With "Purchase Article" emptied the links read "Requires Subscription PDF" with no amount. OMP and OPS `publicknowledge`: "About the Press", "About the Server" and "Submissions" show no fee. Live-probed 2026-12-31 on this version (Rule 7; A1; K1, K2, two runs), on journals requiring subscriptions. "Purchase Article" 5 and "Purchase Issue" 7: on the home page's current issue and on the issue page the "Full Issue" link read "Requires Subscription or Fee PDF (USD 7)" and the article's links "Requires Subscription or Fee PDF (USD 5)" and "… HTML (USD 5)"; the article page has the article's links alone. "Purchase Issue" alone: "Requires Subscription PDF (USD 7)", the article's links with no amount. No currency: no amount on either. The "Full Issue" link opened "Purchase Issue Fee" "7.00 (USD)". No other page of the 2026-09-27 list showed a fee, as visitor, Reader or Author.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-27 (Rules 8, 13; Side effects, "Payment Request Notification" and the Author's task) on scratch journals: the assigned Section Editor's "Accept and Skip Review" opened on "Accept and Skip Review: Request Payment" with "Request publication fee (50 USD)" chosen and "Waive", and "Accept Submission" on "Accept Submission: Request Payment". Recorded with either option, the submitting Author and a co-author assigned as a participant each received "Payment Request Notification" from the principal contact and gained the task "The publication fee is due for payment." with the title under it, which opened `payment/pay/{id}`; the Section Editor, Guest Editor, Journal Manager, Copyeditor and principal contact received nothing. After the fee was changed to 75 and the currency to EUR, new requests read "(75 USD)" and "(75 EUR)", while the earlier request's page kept "50.00 (USD)". The email's body is verbatim through "…please visit {link}.", then "If you have any questions, please see our Submission Guidelines" linking `about/submissions`, then "— This is an automated message from {journal}." with the journal's name linking home. The menu still read "Unpaid", the Section Editor's Tasks panel was empty, and the Activity Log listed the decision and its email with no line for the request. The Author ticked the task and pressed "Delete": it went at once and did not come back, and the email's link still opened "Manual Fee Payment". Live-probed 2026-12-31 on this version (the same claims; K3, two runs or more): the same; after the fee and currency were changed the option read "(1234.5 EUR)" and its page "1234.50 (EUR)", the earlier request keeping "50.00 (USD)". "Delete" on the task: gone at once, still gone after a reload, the email's link still opening the page.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-27 (Actors row 5; Fields, the manual page; Rules 9, 10; Side effects, "Manual Payment Notification"): signed out, the email's link led to the Login page, and signing in there landed on the payment page; the submitting Author and a co-author both opened it. The page read "Manual Fee Payment", "Title" "Publication Fee", "Fee" "50.00 (USD)", the instructions with their line break, and "Send notification of payment" (a link styled as a button); a Reader's purchases showed "Subscription Fee ({type name})" "10.00 (USD)", "Purchase Article Fee" "5.00 (USD)" and "Purchase Issue Fee" "7.00 (USD)". Pressing the button showed "Payment Notification", "Payment notification sent" and "Continue", and the principal contact received "Manual Payment Notification" from the Author's own name and address, verbatim; a second press, from the task again, sent a second one. "Continue" led to My Submissions with the submission's workflow open. Live-probed 2026-12-31 on this version (the same claims; K3, two runs or more): the same, and an account with no role in the journal gets the payment pages too. An amount of 0: a page with "Title" and no "Fee", for a subscription type costing 0 and for a membership with no fee set. Instructions typed with a bold tag showed bold, and a web address in them was plain text (OJS).

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-27 (Rule 9): the Author and the Journal Manager at `payment/pay/999999`, and at `payment/pay` with no number, got the page "Payment" with "A payment has been requested, but the request has expired. Contact the Journal Manager for details."; a signed-out visitor got the Login page. OMP and OPS answered "404 Not Found". Live-probed 2026-12-31 on this version (Rule 9; K3, two runs): the same page "Payment" on a journal for ten roles, for an account with none, and with no number at all, the Login page for a visitor; on a press with payments set up `payment/pay/999999` answered the bare "404 Not Found", as every payment address does on a preprint server.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-27 (Rule 9; A3), on scratch journals after a request: with "Enable" saved unticked the header's "Payments" was gone, yet the Author's task and email link still opened "Manual Fee Payment", and "Send notification of payment" still reached the principal contact (0 to 1). With "Enable" ticked and "Manual Payment Instructions" emptied, the link gave a blank page (note f-a3). Live-probed 2026-12-09, OJS main, two runs (Rule 9; A3, A14): the same, the email's link answering 500 with an empty page once the instructions were emptied; that request's "Send notification of payment" address then ended on "404 Not Found", on OMP too (note f-a14). Once a method is chosen, "Payment Plugins" offers only "Paypal Fee Payment" and "Manual Fee Payment", with no empty choice, on a journal and on a press. Live-probed 2026-12-31 on this version (Rule 9; A3, A14; K1, K3, two runs): the same with the instructions emptied and with "Account Name" emptied under "Paypal Fee Payment" (500 with an empty page, the task and the email's link alike; signed out, the link still leads to Login); with "Enable" unticked the link, the task and the notification still worked, and the PayPal page still opened.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-27 (Rules 3, 9; A10): after a request under "Manual Fee Payment", the journal switched to "Paypal Fee Payment" with "Account Name" "test" and "Client ID" and "Secret" empty or "x": the Author's task opened a page reading only "A transaction error occurred. Please contact the journal manager for details.", with "Test Mode" ticked or not; switched back to "Manual Fee Payment" with instructions, the same task opened the manual page again. Live-probed 2026-12-09, OJS main, two runs (Rule 9): on a journal requiring subscriptions with "Paypal Fee Payment" chosen, "Account Name" "test" and "Client ID" and "Secret" "x" typed on screen by the Journal Manager, the Reader's "Purchase Article" galley link opened a page reading only the error sentence, "Test Mode" ticked or not, and so did the method's own address typed with no request. That drive's page came from other code than this version's, so its heading, breadcrumb and tab are not cited: note v2. Live-probed 2026-12-31 on this version (Rules 3, 9; A10; K1, K3, two runs or more): the same switch and the way back, one earlier link through seven states of the tab; the page itself in note v2.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-27 (Rules 11, 13, 14, 16; A2) on scratch journals: after the request and after two notifications the menu read "Unpaid" and the list "No Items". The menu arrived on "Unpaid" on every submission never requested, and on the record after reopening and after a reload; it was offered at the Submission, Review, Copyediting and Production stages and on a published article. "Paid" recorded the submitting Author, not the co-author, on each save of that probe (other saves name the co-author: note f-a15), at the fee and currency of that moment ("75 USD", then "75 EUR"); "Waived" recorded the person who saved, "0"; "Unpaid" removed the row. Saving "Paid" again kept one row with the same timestamp; "Paid" to "Waived" replaced it. No email reached the Author, co-author, Section Editor, Journal Manager or principal contact, and the Activity Log kept its 18 rows. After "Paid" and after "Waived" the Author's task still opened the manual page with "50.00 (USD)", and a further notification reached the principal contact. "Paid" chosen without "Save" still showed after the menu was closed and opened again; leaving the workflow raised no question, and the menu then read "Unpaid". Live-probed 2026-12-31 on this version (Rules 11, 13, 14, 16; K4, two runs): the same. "50 USD", then "75.5 EUR" after both were changed on screen; "Paid" on "Paid" and "Waived" on "Waived" kept the row and its time, also when another person saved; an unsaved choice outlived the button, a click elsewhere and another workflow page, and was dropped by "Close", Escape and a reload. "Paid" that fails: note f-a20.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-27 (Rule 15): on a Production submission never requested and on one requested with "Waive", both "Unpaid", the publish window (reached there by other steps than here, note v3) listed "The following requirements must be met before this can be published. Publication Fee not paid. To schedule item for publication notify author to pay fee or waive fee."; after "Waived" it read "All publication requirements have been met…" and the article scheduled; after "Paid" another published. With "Unpaid" then saved on the published article, its new version was refused with the same line. Live-probed 2026-12-31 on this version (Rule 15; K4, two runs or more): the window's steps in note v3. "Unpaid" saved on a published article left its page public; saved on a scheduled one, the article stayed "Status: Scheduled", and once its issue was published it read "Status: Published", its page opened to a visitor and the menu still read "Unpaid". After "Unpublish" and after "Unschedule" the publish button listed the fee's line again.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-27 (Actors row 4; A6): the header's "Payments", with "Publication Fee", "Waived", "Paid", "Unpaid" and "Save", was offered to the Journal Manager, Editor, Production Editor, Site Administrator, the assigned Section Editor and Guest Editor, and the assigned Copyeditor, Layout Editor, Proofreader and Funding Coordinator; the Author's and co-author's views had none, and the editorial address refused them. The assigned Copyeditor saved "Paid" ("Saved", "Paid" after a reload, the list's row "Publication Fee 50 USD"); the assigned Layout Editor saved "Waived" (the row "Publication Fee 0" in the Layout Editor's name), and a waived article then scheduled. Live-probed 2026-12-31 on this version (Actors row 4; A6; K1, K4, two runs): the same roles, a recommend-only Section Editor, Designer, Indexer and Marketing coordinator included; not the unassigned Section Editor, Subscription Manager, Reviewer, Reader or Translator. The manager who is the only Author and the Site Administrator with Reader alone: note c.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-27 (Actors row 6; Rule 7a; A7, A9), on scratch journals with payments set up and "Association Membership" 20, in two runs: as a signed-in Reader, the home page, About the Journal, the "Subscriptions" page, "My Subscriptions" and every Profile tab offered no membership. The journal's address followed by "user/payMembership" opened "Manual Fee Payment" with "Title" "Individual Membership Fee" and "Fee" "20.00 (USD)"; "Send notification of payment" showed "Payment notification sent" with "Home" as the only link, the principal contact received a "Manual Payment Notification" for "Individual Membership Fee" ("The cost is 20 (USD)."), the list of payments stayed "No Items" and the locked galleys stayed locked. Signed out, and signed in on a journal with payments off, the address gave a blank page (note f-a9). OMP and OPS `publicknowledge` answered "404 Not Found" at the address. Re-probed 2026-11-27, OJS main, two runs, on scratch journals with "Manual Fee Payment" set up: the Site Administrator, Journal Manager, Subscription Manager, Section Editor, Copyeditor, Reviewer, Author and Reader each got "Manual Fee Payment" with "Title" "Individual Membership Fee" and "Fee" "20.00 (USD)" (another journal "7.00 (USD)"). With no "Association Membership" set, the page read "Title" "Individual Membership Fee" and no "Fee" row, and "Send notification of payment" still showed "Payment notification sent" and reached the principal contact. With the fee at 20, the notification's email read "The item being paid for is "Individual Membership Fee". The cost is 20 (USD).", the payer got no copy, the breadcrumb's "Home" was the only link, the "Payments" tab read "No Items" for the Journal Manager and the Subscription Manager, "Individual Subscriptions" did not list the payer, and the Journal Manager's Users & Roles › "Edit" of the payer showed no membership or end date. Signed out, the page was blank on a set-up journal, on one with "Enable" unticked and on a fresh journal; signed in, on the last two and on one with "Enable" ticked and no instructions (note f-a9). OMP and OPS `publicknowledge`, signed out, as `reader.rosa` and as `manager.maya`: a redirect to `…/en/user/payMembership`, then "404 Not Found". Live-probed 2026-12-31 on this version (Actors row 6; Rule 7a; A7, A9; K2, K3, two runs): the same; signed out and signed in, note f-a9.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-09-27 (Rule 10; Side effects; Settings bullet 9; A8): on a journal whose "Subscription Policies" name a subscription contact, a Reader's "Send notification of payment" for a subscription bought, one renewed, an article and an issue each reached the principal contact, and the subscription contact received nothing. "Continue" led to the current issue after a purchase, "My Subscriptions" after a renewal, and the article's and the issue's pages. Manage Emails lists "Payment Request" and no row for the manual payment notification; "Edit Payment Request" took an added sentence, and the next request's email carried it. Live-probed 2026-09-25 (seen while checking Subscriptions): the purchase's email went from the reader's own address to the principal contact. Live-probed 2026-12-31 on this version (Rule 10; Side effects; Settings bullet 9; A8; K3, two runs): the same for a subscription bought, one renewed, an article, an issue and a membership, the subscription contact receiving nothing. On a journal with no published issue "Continue" after a subscription led to `issue/current`, headed "No Current Issue". An added sentence and a changed subject on "Edit Payment Request" were in the next request's email.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-09-27 (Fields, the list; Rule 17; A11): the columns "User", "Payment Type", "Amount", "Timestamp"; a fresh journal's list read "No Items" and "0 - 0 of 0 items", two records "1 - 2 of 2 items"; newest first, a waiver saved at 00:24:27 above a payment saved at 00:24:19, "Timestamp" reading "2026-09-27 00:24:19"; only the journal's own records; the Subscription Manager read the same rows. "Paid" saved by a Section Editor showed the submitting Author's name in that probe (note f-a15), "Waived" the saver's; "50 USD", a waiver "0", with no currency "50". Pressing a row sent nothing and opened nothing; there are no row controls and no search. After the Author on a "Paid" record was merged into another account, the list stayed on "Loading" (note f-a11). Live-probed 2026-12-31 on this version (Fields, the list; Rules 17, 17a; A11, A21; K2, two runs or more), as the Journal Manager and the Subscription Manager: the same columns, rows, "User" and "Amount" ("12.5 USD", "1234.56 USD", "999999.99 USD"); a pressed cell sent no request. Longer lists: note f-a21.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-09-29, two runs on each app (Fields, the manual page; Rule 9): on a scratch press selling in US dollars with "Manual Fee Payment", a book's link read "25 Purchase PDF (25 USD)"; pressed signed out it led to the Login page, whose text carried no reason. Signing in there as the press's Reader landed on the press's home page, as its Press Manager on the Dashboard ("Assigned to me (0)"), neither on the payment page; the Reader, back on the book's page, pressed the link and got "Manual Fee Payment" at once. That page, under "Home / Manual Fee Payment", read the instructions first, then "Title" and "Fee", then "Send notification of payment" as a plain link. Mechanism: OMP `CatalogBookHandler::download()` sends a visitor to Login with `source` the file's `catalog/view/…` address built by `$request->url()`, an absolute URL; lib/pkp `LoginHandler::signIn()`/`_redirectAfterLogin()` follows only a `source` starting with "/" and otherwise redirects home (`index` for a Reader, `dashboard/editorial` for a manager role). The OJS controls held: a subscription journal's "Requires Subscription or Fee PDF (USD 5)" and "Requires Subscription or Fee Full Issue (USD 7)", pressed signed out, led to Login with "Subscription or article purchase required to access item. …" (a relative `source`), and signing in there as a Reader opened "Manual Fee Payment" with "Purchase Article Fee" "5.00 (USD)" and "Purchase Issue Fee" "7.00 (USD)", laid out as Fields says. Live-probed 2026-12-31 on this version (Rule 9; K3, two runs, OMP): the same for a Reader and a Press Manager.

<a id="fn-f-a1"></a>
**f-a1** — `paymentTypesForm.tpl` prints `manager.payment.readerFeesDescription` and `manager.payment.generalFeesDescription`; no page reads the fees (note e). The About listing of fees belonged to OJS 2 (its locale keys remain, unused). Live-probed 2026-09-27 (note td4): no page lists a fee, and the only amounts are the locked galley links'. Live-probed 2026-12-31 on this version (note td4): the same.
Issue report: [pkp-e2e#355](https://github.com/pkp/e2e/issues/355) ([docs/issues/U52-A1-payment-types-promise-fees-on-about.md](../../../../docs/issues/U52-A1-payment-types-promise-fees-on-about.md)).

<a id="fn-f-a2"></a>
**f-a2** — The menu's save fulfils a queued payment it creates itself, so the requested one and its task stay (note i). Live-probed 2026-09-27 (note td10): after "Paid" and after "Waived" the task opened the manual page with the request's "50.00 (USD)", and its notification reached the principal contact. Live-probed 2026-12-31 on this version (K4, two runs; note v4): the same after "Paid" and after "Waived", with the manual method and with PayPal chosen (there the task opens the PayPal error page). A fee completed as PayPal's return would (note n): the task went for both Authors, and another request's stayed.
Issue report: [pkp-e2e#353](https://github.com/pkp/e2e/issues/353) ([docs/issues/U52-A2-fee-task-stays-after-fee-recorded.md](../../../../docs/issues/U52-A2-fee-task-stays-after-fee-recorded.md)).

<a id="fn-f-a3"></a>
**f-a3** — `PaymentManager::getPaymentForm()` returns `false` when the chosen plugin is not configured, and `PaymentHandler::pay()` calls `display()` on the result. `ManualPaymentPlugin::isConfigured()` reads only `manualInstructions` (note d); neither `pay()` nor `plugin()` reads `paymentsEnabled`, so with "Enable" off the page and its notification still work. Live-probed 2026-09-27 (note td8): with the instructions emptied, `GET {journal}/payment/pay/{id}` answered 500 with an empty page, logged "Uncaught Error: Call to a member function display() on false in pages/payment/PaymentHandler.php:77". Live-probed 2026-12-31 on this version (K1, K3, two runs; note td8): `GET {journal}/payment/pay/{id}` answered 500 with an empty page with the instructions emptied and with "Account Name" emptied; with "Enable" unticked the PayPal page still made its call to PayPal and showed its error (the payment itself: note n). The publish window listed the fee's line with payments on and offered "Publish" with "Enable" unticked. With "Enable" unticked the Author deleted the task from the Tasks panel, it stayed gone, and the email's link still opened the page. The membership address, signed in: 500 on a journal never set up (seeded, and made on "Create Journal"), with the instructions emptied and with "Enable" unticked; set up, the page.
Issue report: [pkp-e2e#357](https://github.com/pkp/e2e/issues/357) ([docs/issues/U52-A3-A9-payment-link-blank-page-when-payments-off.md](../../../../docs/issues/U52-A3-A9-payment-link-blank-page-when-payments-off.md)).

<a id="fn-f-a4"></a>
**f-a4** — `paymentTypesForm.tpl` ends with `common.requiredField` though no element carries `required`. Live-probed 2026-09-27 (note td3): the line's asterisk is the only one in the form, and the empty tab saves. Live-probed 2026-12-31 on this version (K2, two runs): the same.
Issue report: [pkp-e2e#356](https://github.com/pkp/e2e/issues/356) ([docs/issues/U52-A4-payment-types-required-note-no-required-field.md](../../../../docs/issues/U52-A4-payment-types-required-note-no-required-field.md)).

<a id="fn-f-a5"></a>
**f-a5** — `PKPBackendPaymentsSettingsController::edit()` validates `currency` only when sent and the rule skips an empty value; no set-up check reads it; `RequestPaymentDecisionForm` builds `publicationFee . ' ' . currency`; `paymentForm.tpl` drops the code `{if $itemCurrencyCode}`. A new journal has no `currency` row, and the `FieldSelect` offers no empty option. Live-probed 2026-09-27 (notes td1, td2): "Request publication fee (50 )", the manual page's "Fee 50.00" and the list's "50" on a journal set up with no currency; the list's first choice "UAE Dirham" and no blank one. Live-probed 2026-12-31 on this version (K1, two runs; note v5): the same, and the principal contact's "Manual Payment Notification" read "The cost is 50 ()." (`ManualPaymentNotify` prints the brackets whatever the currency).

<a id="fn-f-a6"></a>
**f-a6** — The menu is given to every editorial view and its save admits `ROLE_ID_ASSISTANT` with submission access (notes c, g). Live-probed 2026-09-27 (note td12): an assigned Copyeditor saved "Paid" and an assigned Layout Editor "Waived", and the waived article scheduled. Live-probed 2026-12-31 on this version (K4, two runs or more): a Copyeditor's "Paid" released the article and their "Unpaid" held it back again; a Layout Editor's "Waived" released it and the Journal Manager published it.

<a id="fn-f-a7"></a>
**f-a7** — Note m; `payment.membership.buyMembership` "Buy Individual Membership" and `.renewMembership` "Renew Individual Membership" are used nowhere; no template, JS or Vue file names `payMembership`. Live-probed 2026-09-27 (note td13). Live-probed 2026-11-27, OJS main, two runs (note td13): the Reader found no "membership" text or link on the home page, About the Journal, "Subscriptions", "My Subscriptions" or any of the seven Profile tabs. On journals requiring subscriptions, a Reader with a membership end date a year ahead written into `user_settings` by hand, and a Reader after the journal's PayPal-return code ran for their membership payment (note f-a13), were both refused as before: the article PDF led to "Subscriptions" and the "Full Issue" to "Manual Fee Payment" for a "Purchase Issue Fee"; an active subscriber, and a buyer once set "Active", opened both PDFs (the Subscriptions spec's note f-a33). Live-probed 2026-12-31 on this version (K1, K2, two runs): the same, the article and the "Full Issue" locked after the notification and after PayPal's return was run from PHP (note n).

<a id="fn-f-a8"></a>
**f-a8** — `ManualPaymentPlugin::handle('notify')` sends to `contactEmail` for every payment type; `subscriptionEmail` is read only by `SubscriptionAction` and the subscription forms. Live-probed 2026-09-25 (seen while checking Subscriptions): the principal contact received it. Live-probed 2026-09-27 (note td14): the same for a renewal, an article and an issue. Live-probed 2026-12-31 on this version (K3, two runs; note td14): the same.

<a id="fn-f-a9"></a>
**f-a9** — `UserHandler::payMembership()` (note m) reads `$user->getId()` with no sign-in check, and has no payment check of its own: with payments not set up `PaymentManager::queuePayment()` stores nothing, yet the handler shows what `PaymentManager::getPaymentForm()` returns. With "Enable" unticked and the manual method still set up, that is the manual form for a payment that was never queued, and the page fails on its missing id; with the method not set up, or on a fresh journal, it is `false`, and `display()` fails on it. Neither writes a queued payment. Live-probed 2026-09-27 (note td13), two runs: `GET {journal}/user/payMembership` answered 500 with an empty page for a signed-out visitor on a scratch journal and on `publicknowledge` (logged "Uncaught Error: Call to a member function getId() on null in pages/user/UserHandler.php:434"), and for a signed-in Reader on a journal with payments off (logged "Call to a member function display() on false in pages/user/UserHandler.php:438"). Live-probed 2026-11-27, OJS main, two runs, every end answering 500 with an empty page and no queued payment written: signed out on a set-up journal, one with "Enable" unticked and a fresh journal ("getId() on null", the same line); signed in with "Enable" unticked and the manual method set up ("Uncaught Error: Typed property PKP\payment\Payment::$paymentId must not be accessed before initialization in lib/pkp/classes/payment/Payment.php:63"); signed in with "Enable" ticked and no instructions, and on a fresh journal ("display() on false", the same line). Signed out on the set-up journal, `GET {journal}/user/purchaseSubscription/individual` and `…/institutional` also answered 500 with an empty page (logged "Call to a member function getId() on null in pages/user/UserHandler.php:185" and ":182"; the Subscriptions spec's note f-a12). Live-probed 2026-12-31 on this version (K2, K3, two runs): 500 with an empty page signed out on a journal set up, one with "Enable" unticked and a fresh one, and signed in with "Enable" unticked, with no instructions and on a fresh journal; the page when set up. Signed out, `GET {journal}/user/purchaseSubscription/individual` and `…/institutional` answered 500 on a journal that requires subscriptions and 302 to the journal's home page on one that does not.
Issue report: [pkp-e2e#357](https://github.com/pkp/e2e/issues/357) ([docs/issues/U52-A3-A9-payment-link-blank-page-when-payments-off.md](../../../../docs/issues/U52-A3-A9-payment-link-blank-page-when-payments-off.md)).
Issue report: [pkp-e2e#358](https://github.com/pkp/e2e/issues/358) ([docs/issues/U52-A9-membership-address-signed-out-blank-page.md](../../../../docs/issues/U52-A9-membership-address-signed-out-blank-page.md)).

<a id="fn-f-a10"></a>
**f-a10** — `PaypalPaymentForm::display()` and `PaypalPaymentPlugin::handle()`, OJS and OMP, show `plugins.paymethod.paypal.error` through lib/pkp `templates/frontend/pages/message.tpl` with no `pageTitle` (note l). pkp/pkp-lib#13242, which gives the page a title, is not in this version. Live-probed 2026-09-27 (note td9), when the development line had the same code: the page's `h1` empty, the breadcrumb "Home /", the browser title "| {journal}". Live-probed 2026-12-31 on this version (K3, two runs or more): the same on a journal and on a press, note v2; the PayPal method's own address with no request showed the page too. A return that PayPal does not approve, or of another amount or currency: note n.

<a id="fn-f-a11"></a>
**f-a11** — `completed_payments.user_id` references `users` with `onDelete('set null')` (OJS `OJSMigration`), and neither lib/pkp nor OJS `Repository::mergeUsers()` moves completed payments, so the merge leaves the record with no user; `OJSCompletedPaymentDAO::_fromRow()` then passes `null` to `Payment::setUserId(int)`. Every read of the journal's completed payments fails: the list's `PaymentsGridHandler::loadData()`, the menu's `SubmissionPaymentsForm` and `Repository::validatePublish()` (notes f, g, j). The grid's "[Nonexistent user]" is never reached. Live-probed 2026-09-27 (note td15), two journals, five runs: server 500 on `GET {journal}/$$$call$$$/grid/subscriptions/payments-grid/fetch-grid` and on `GET {journal}/$$$call$$$/modals/publish/publish/publish?submissionId={id}&publicationId={id}` (logged "Uncaught TypeError: PKP\payment\Payment::setUserId(): Argument #1 ($userId) must be of type int, null given, called in classes/payment/ojs/OJSCompletedPaymentDAO.php"), and on `GET {journal}/api/v1/submissions/{id}/publications/{id}/_components/submissionPayment`; another submission's waiver still read "Waived". Live-probed 2026-12-31 on this version (K2, two runs or more): the Author merged by the Journal Manager: the list on "Loading" 20 seconds later (`fetch-grid` 500), the "Error" window on the workflow, the menu empty and "Schedule For Publication" ending in "An unexpected error has occurred.", the request that fails there being `GET {journal}/api/v1/submissions/{id}/publications/{id}/_components/submissionPayment` (this version has no publish window of its own to fail); the merged account's subscription gone; another submission's menu still "Waived". The same after merging the saver of a waiver and the buyer of an article (note n); a subscription bought online was not merged on its own. On a press nothing failed, and the remaining account was asked to pay for the file again.
Issue report: [pkp-e2e#359](https://github.com/pkp/e2e/issues/359) ([docs/issues/U52-A11-merged-payer-breaks-payments-list-and-publishing.md](../../../../docs/issues/U52-A11-merged-payer-breaks-payments-list-and-publishing.md)).

<a id="fn-f-a12"></a>
**f-a12** — ui-library `src/components/Container/SettingsPage.vue`: on the `form-success` of `FORM_PAYMENT_SETTINGS` with `paymentsEnabled` off it deletes only `menu.payments`; `menu.institutions`, which the same handler adds with `payments` when `paymentsEnabled` is on, is removed only by the `FORM_CONTEXT_STATISTICS` branch (note d). The server builds the menu afresh on every page load, so a reload drops the entry. OJS suite's test run of 2026-09-27 (Rule 1; scenario 1): after "Save" with "Enable" unticked the side menu held "Institutions" and no "Payments" for the whole 10-second wait on the suite's scratch journal, and the same after each of two unticked saves on another scratch journal driven by hand; after a reload it held neither; a ticked save added both on the same page. Live-probed 2026-12-31 on this version (K1, two runs): the same (note td1); the stray entry opened the Institutions page, whose own side menu had neither. With the journal's institutional statistics on, "Institutions" stayed after a reload.
Issue report: [pkp-e2e#354](https://github.com/pkp/e2e/issues/354) ([docs/issues/U52-A12-institutions-menu-entry-stays-after-payments-off.md](../../../../docs/issues/U52-A12-institutions-menu-entry-stays-after-payments-off.md)).

<a id="fn-f-a13"></a>
**f-a13** — PayPal returns to `payment/plugin/PaypalPayment/return` (note l), where `PaypalPaymentPlugin::handle()` calls `OJSPaymentManager::fulfillQueuedPayment()`; its `createCompletedPayment()` reads `Payment::getAssocId()`, typed `int` since pkp/pkp-lib#10834 (9ad8c699ea, 2025-02-12). A membership payment has no assoc id, so the call throws a `TypeError` before the completed payment is written, the queued payment deleted or the end date set (note m). `handle()` catches `\Exception` only, so the `TypeError` escapes and the request ends in a server error. Live-probed 2026-11-27, OJS main, two runs, on a scratch journal requiring subscriptions, with "Paypal Fee Payment" chosen and "Account Name" typed on screen by the Journal Manager, and "Association Membership" 20: the Reader's typed membership address showed "A transaction error occurred. Please contact the journal manager for details." (Rule 9; A10) and queued a payment, the server logging "PayPal transaction exception: Authentication failed…". `fulfillQueuedPayment()`, the call `handle()` makes once PayPal confirms a payment, run from PHP on that queued payment with the gateway left out, stopped with "TypeError: PKP\payment\Payment::getAssocId(): Return value must be of type int, null returned at lib/pkp/classes/payment/Payment.php:168", thrown in `createCompletedPayment()`; the queued payment stayed, `completed_payments` stayed empty, the Journal Manager's "Payments" tab read "No Items", and `getData('dateEndMembership')` read null after a fresh load. The PayPal round trip itself cannot be made from a test install (note n). Live-probed 2026-12-31 on this version (K2, two runs): the same `TypeError` for the membership, nothing recorded and the request still queued; an article, an issue, a subscription and a publication fee, and on a press a file sale, recorded by the same call (note n). On a server run with `zend.assertions=1` the membership page answered 500; the control, 200.
Issue report: [pkp-e2e#1114](https://github.com/pkp/e2e/issues/1114) ([docs/issues/U52-A13-paypal-membership-payment-never-recorded.md](../../../../docs/issues/U52-A13-paypal-membership-payment-never-recorded.md)).

<a id="fn-f-a14"></a>
**f-a14** — `PaymentHandler::plugin()` redirects to `payment/index` (`$request->redirect(null, null, 'index')`) when the name is empty or names no paymethod plugin, and when the named plugin is not `isConfigured()` (note h); `PaymentHandler` has no `index` operation, so the router answers its bare "404 Not Found". OMP's `PaymentHandler::plugin()` is the same; OPS has no payment pages, and its `payment/…` addresses answer "404 Not Found" directly. Live-probed 2026-12-09, OJS and OMP main, two runs each: `{journal}/payment/plugin/NoSuchPayment`, `…/Array`, `…/manualpayment`, `…/plugin/` with no name, `…/PaypalPayment` with no "Account Name" saved, and an earlier request's `…/ManualPayment/notify/{id}` after "Manual Payment Instructions" was emptied each answered 302 to `{journal}/payment/index`, then 404 with the page "404 Not Found" (an empty title, no site header or footer), for a signed-out visitor, a Reader and the Journal Manager (OMP: a signed-out visitor, a Reader and the Press Manager). The "Send notification of payment" button is a link to that notify address. By contrast, `…/ManualPayment/notify/999999` on a journal still set up answered 302 to the journal's home page. Live-probed 2026-12-31 on this version (K3, two runs), on a journal and on a press: the same for an unknown, a misspelt and a missing method name, for PayPal with no "Account Name" and for the button of a page opened before the instructions were emptied, which sent no email.

<a id="fn-f-a15"></a>
**f-a15** — OJS `api/v1/_submissions/BackendSubmissionsController.php::payment()`, "paid": the payer is `StageAssignment::withSubmissionIds([$id])->withRoleIds([Role::ROLE_ID_AUTHOR])->first()`, kept in a variable named `$submitterAssignment`; the query has no order, so with two Author stage assignments the database's row order decides. Until 2015 the editor's "mark as paid" form used `$submission->getUserId()`, the submitter (ojs `d168d1d1e9`); ojs `befdf2a8d5` (2015-03-04, "Deprecate submissions.user_id in favour of stage assignments") replaced it with the first of lib/pkp `StageAssignmentDAO::getBySubmissionAndRoleId()`, whose `_getByIds()` has no `ORDER BY`; the menu (ojs `f891410d45`, 2021, pkp/pkp-lib#6419) kept that lookup, and 3.4's `getBySubmissionAndRoleIds()` has no order either (read). Live-probed 2026-12-15, OJS main, three runs on scratch journals, a submission with its submitting Author and a second Author assigned, read in the list and in `completed_payments`: in two runs every "Paid", saved by the Section Editor or the Journal Manager, named the submitting Author ("Alex Author"); in the third the first "Paid" named the submitting Author and a later one on the same submission, after "Unpaid", the second Author, the list reading "Bea Coauthor", "Publication Fee", "50 USD"; on the second and third runs' journals ten further "Paid" saves each, five by the Journal Manager and five by the Section Editor, each after "Unpaid", all named the second Author. The `stage_assignments` rows came back out of id order. OMP and OPS have no menu (the absence paragraph). Live-probed 2026-12-31 on this version (K4, two runs): one Author assigned, that Author each time. Two Authors, ten "Paid": in one run the submitting Author four times, the second Author three times and the submitting Author three times, the Section Editor and the Journal Manager saving in turn; in the other the submitting Author every time. Three Authors: the third every time in the first run.

<a id="fn-f-a16"></a>
**f-a16** — `BackendSubmissionsController::payment()` fulfils the "waived" record with the payment method name `ManualPayment` and the "paid" record with `Waiver` (note g), stored in `completed_payments.payment_method_plugin_name`. Nothing reads it back: `CompletedPayment::getPayMethodPluginName()` is called only by `OJSCompletedPaymentDAO`'s insert and update; the list's columns do not include it (note f); the menu's form data carries only the status; and no report or export plugin (articles, counter, reviewReport, subscriptions, native, pubmed, users) reads `completed_payments`. Swapped since the menu's first version (ojs `f891410d45`, 2021-01-26, pkp/pkp-lib#6419); the form it replaced stored `ManualPayment` for "mark as paid" and `Waiver` for a waiver (ojs `d168d1d1e9`). First seen in the code on 2026-12-11, while reading pkp/pkp-lib#6136. Live-probed 2026-12-15, OJS main, three runs: every "Paid" stored `Waiver` and every "Waived" `ManualPayment`, whoever saved; the list's columns read "User", "Payment Type", "Amount", "Timestamp", and pressing a row sent no request and opened nothing; the menu's `GET submissions/{id}/publications/{pid}/_components/submissionPayment` carried only `"value":"paid"` and the three options; each save answered `[]`, with no page notice and no email. Live-probed 2026-12-31 on this version (K4, two runs): every "Paid" stored `Waiver` and every "Waived" `ManualPayment`, whoever saved; the list and the menu's own request show no method.

<a id="fn-f-a17"></a>
**f-a17** — Live-probed 2026-12-31 on this version (Rule 4; K2, two runs), as the Journal Manager: a refused amount corrected and "Save" pressed with no reload: "Your changes have been saved." beside "Errors occurred processing this form" and its message, the corrected box with no name; the amount was stored, and a reload brought the clean form. The cause was not traced; the form is `PaymentTypesForm`, saved by `PaymentsHandler::savePaymentTypes()` (note e).

<a id="fn-f-a18"></a>
**f-a18** — Live-probed 2026-12-31 on this version (Rule 4a; K2, three runs), as the Journal Manager: after "abc" was refused, another tab opened with no question and "Payment Types" then held the stored values; leaving the page asked nothing either. After one more change to a box the question came back (two runs). The cause was not traced.

<a id="fn-f-a19"></a>
**f-a19** — `ManualPaymentPlugin::handle('notify')` sends the email and draws the page on the same `GET {journal}/payment/plugin/ManualPayment/notify/{id}`, with no redirect between them (note h). Live-probed 2026-12-31 on this version (Rule 10; K3): one press, one email; the page reloaded, a second (three runs); the browser's Back from "Continue", one more (two runs). No question, and the same page. OMP's page has the same kind of address; its reload was not tried.

<a id="fn-f-a20"></a>
**f-a20** — `BackendSubmissionsController::payment()`, "paid", deletes a waiver first and then creates and fulfils the payment, so a failure in between leaves no record. With no Author stage assignment the payer's id is `null`; `completed_payments.amount` is `decimal(8,2)` (OJS `OJSMigration`), so 999999.99 is the highest amount stored. Live-probed 2026-12-31 on this version (Rule 14a): `POST {journal}/api/v1/_submissions/{id}/payment` answered 500 in both cases. No Author (K4, two runs): the submitting Author removed with "Remove" on the Participants panel; "Paid" saved by the Journal Manager and, after a reload, by the Section Editor failed ("PKP\payment\Payment::getUserId(): Return value must be of type int, null returned"); "Waived" saved; "Paid" over it failed, the menu then read "Unpaid" and no record was stored. 1000000 (K2, two runs or more): the same on a submission recorded "Waived" and on one never recorded, the waiver's row gone from the list; 999999.99 was recorded. An online payment of that size fails the same way: an article at 1000000, its page reading "1000000.00 (USD)", completed as in note n, stopped on "numeric field overflow" and nothing was recorded.

<a id="fn-f-a21"></a>
**f-a21** — `PaymentsGridHandler::loadData()` hands the grid the array of one page that `OJSCompletedPaymentDAO::getByContextId()` returns, so `PagingFeature` counts that page as the whole list. Live-probed 2026-12-31 on this version (Rule 17a; Settings bullet 11; K2): 25 records and 26 records both read "1 - 25 of 25 items" with the box "Items per page:" (10, 25, 50, 75, 100) and no page links (four runs); "50" and "100" showed 26, "10" ten rows, "1 - 10 of 10 items" and no box; a reload went back to 25 each time (two runs). The oldest payment, off the list, still read "Paid" in its own menu. On a journal seeded with `itemsPerPage` 2, five payments read "1 - 2 of 2 items" with no box and no links, for the Journal Manager and the Subscription Manager (two runs or more).

<a id="fn-f-omp1"></a>
**f-omp1** — OMP `schemas/context.json` `paymentPluginName` default `ManualPayment`, applied when a press is created; OJS gives no default (note b). Live-probed 2026-09-27 (note td1): the press arrived with "Manual Fee Payment" chosen and "Enable" unticked, the journal with none chosen. Live-probed 2026-12-31 on this version (K1, two runs): the same, on a press and a journal made on "Create Press" and "Create Journal" too.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Settings › Distribution › "Payments" tab and its "Save" (journal and press) | `{context}/management/settings/distribution`, tab "Payments"; saves `PUT {context}/api/v1/_payments` | AFFM-094 · API-005 |
| "Manual Fee Payment": its settings box, payment page and "Send notification of payment" | the tab's group; `{journal}/payment/pay/{id}`; `payment/plugin/ManualPayment/notify/{id}` | PLUG-041 · AFFR-104 · ROUTE-045 |
| "Paypal Fee Payment": its settings boxes and the redirect to PayPal | the tab's group; `payment/plugin/PaypalPayment/return` | PLUG-042 · ROUTE-045 |
| "Payments" page tab bar (cited; the Subscriptions spec's) | side menu › "Payments" (`{journal}/payments`) | AFFM-172 · ROUTE-046 |
| "Payment Types" tab | `payments/paymentTypes`, `payments/savePaymentTypes` | AFFM-181 · ROUTE-046 |
| "Payments" tab (the list of payments) | `payments/payments` | GRID-083 · ROUTE-046 |
| A row's "Details" (no screen offers it) | `PaymentsGridHandler::viewPayment` | AFFM-182 |
| Workflow header "Payments" menu and its "Save" | the workflow header; `GET …/publications/{pid}/_components/submissionPayment` (cited; the publish spec's endpoint), `PUT {journal}/api/v1/_submissions/{id}/payment` | AFFW-231 · AFFW-232 · API-057 · API-051 |
| Membership purchase (no screen offers it) | `{journal}/user/payMembership` | ROUTE-052 |
| "Payment Request Notification" email | an accept decision with the fee requested | MAIL-062 |
| "Manual Payment Notification" email | "Send notification of payment" | MAIL-075 |
| Task "The publication fee is due for payment." | the Author's Tasks panel | NOTIF-047 |
| The "configure payment method" notice (raised on a journal by nothing; on a press by the direct sale, *Publication formats & proof terms*) | — | NOTIF-036 |

Handed to other specs: the "Payments" page's tab bar and the subscription
tabs (AFFM-172, ROUTE-046's other operations) and ROUTE-052's purchase
and renewal operations are [Subscriptions](U51-subscriptions.md)'s;
API-057's issue component is [Publish, schedule &
versions](U49-publish-schedule-and-versions.md)'s; the "Request Payment"
page is [Editorial decision recording](U34-editorial-decision-recording.md)'s.

## Reference — code anchors

- lib/pkp: `classes/payment/PaymentManager.php` · `QueuedPayment.php` · `QueuedPaymentDAO.php` · `CompletedPayment.php` · `Payment.php` · `classes/plugins/PaymethodPlugin.php` · `classes/components/forms/context/PKPPaymentSettingsForm.php` · `api/v1/_payments/PKPBackendPaymentsSettingsController.php` · `templates/management/distribution.tpl` · `templates/frontend/pages/message.tpl` · `classes/mail/variables/QueuedPaymentEmailVariable.php` · `classes/notification/PKPNotificationManager.php` (`NOTIFICATION_TYPE_PAYMENT_REQUIRED`, `NOTIFICATION_TYPE_CONFIGURE_PAYMENT_METHOD`) · `controllers/grid/notifications/NotificationsGridCellProvider.php::_getTitle()` · `pages/management/ManagementHandler.php::distribution()`
- OJS classes: `classes/payment/ojs/OJSPaymentManager.php` · `OJSCompletedPaymentDAO.php` · `classes/subscription/form/PaymentTypesForm.php` · `classes/components/forms/publication/SubmissionPaymentsForm.php` · `classes/components/forms/decision/RequestPaymentDecisionForm.php` · `classes/decision/types/traits/RequestPayment.php` · `classes/decision/types/Accept.php` · `SkipExternalReview.php` · `classes/publication/Repository.php::validatePublish()` · `classes/mail/mailables/PaymentRequest.php`
- OJS pages, API, grids: `pages/payment/PaymentHandler.php` · `pages/payments/PaymentsHandler.php` · `pages/user/UserHandler.php::payMembership()` · `pages/management/SettingsHandler.php::distribution()` · `pages/dashboard/DashboardHandler.php` · `api/v1/_submissions/BackendSubmissionsController.php::payment()` · `api/v1/submissions/SubmissionController.php::getSubmissionPaymentForm()` · `controllers/grid/subscriptions/PaymentsGridHandler.php` · `PaymentsGridCellProvider.php`
- OJS templates and plugins: `templates/payments/paymentTypesForm.tpl` · `templates/payments/index.tpl` · `plugins/paymethod/manual/ManualPaymentPlugin.php` · `templates/paymentForm.tpl` · `mailables/ManualPaymentNotify.php` · `emailTemplates.xml` · `plugins/paymethod/paypal/PaypalPaymentPlugin.php` · `PaypalPaymentForm.php`
- ui-library: `src/pages/workflow/components/header/WorkflowPaymentDropdown.vue` · `src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js::getHeaderItems()` · `src/components/Container/SettingsPage.vue` · `src/components/Form/Form.vue`
- OMP: `plugins/paymethod/manual/` · `plugins/paymethod/paypal/` · `schemas/context.json` (`paymentPluginName`) · `api/v1/_payments/index.php`
- OPS: `templates/management/distribution.tpl`
- Locale: OJS `locale/en/manager.po` `manager.payment.*`, `manager.paymentTypes`; `locale/en/locale.po` `payment.*`, `common.payment(s)`; `locale/en/emails.po` `emails.paymentRequestNotification.*`; lib/pkp `manager.paymentMethod*`, `plugins.categories.paymethod`; `plugins/paymethod/manual/locale/en/{locale,emails}.po`; `plugins/paymethod/paypal/locale/en/locale.po`
