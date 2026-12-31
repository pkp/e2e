---
name: subscriptions
status: verified
---

# Subscriptions & open access control {OJS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal decides whether readers pay for its content. Its **"Publishing
Mode"** says which: open access for everyone, subscriptions required for
some or all of it, or no online publishing at all. A journal that
requires subscriptions sells **subscriptions**, each of a **subscription
type** (a name, a price, a duration and a format): an **individual
subscription** belongs to one reader, who signs in to use it; an
**institutional subscription** belongs to an institution, and anyone
reaching the journal from the institution's network addresses uses it
without signing in. The Journal Manager, the Editor, the Production
Editor or a **Subscription Manager** (a role that exists for this job
alone) keeps the subscription types, the subscribers and the
subscription policies on the **"Payments"** page; readers see the offer
on the journal's **"Subscriptions"** page, buy through the journal's
payment method and follow their own subscriptions on **"My
Subscriptions"**. On such a journal an issue's articles are
**restricted** (its galleys, the files a reader downloads, closed to
readers without a subscription; Rule 11 says who else gets through)
until the issue, or a single article in it, becomes open access, by
hand or automatically on a date. This spec owns
the publishing mode, the subscriptions and the rules that decide who may
open restricted content; the issue screens where an issue's access is
set are [Issues](U50-issues.md)'s. <sup>a</sup>

OMP does not install subscriptions: a press's Settings › Distribution has
no "Access" tab, its side menu no "Payments", and it restricts nothing (a
press's "Payments" tab on Distribution serves the direct sale of
publication formats, another feature). OPS does not install them either:
a preprint server's Settings › Distribution › "Access" tab carries only a
"Posting Mode" choice, "The server will provide open access to its
contents." or "OPS will not be used to post the server's contents
online.", beside "Enable OAI"; either choice says "Saved", stays selected
until the page is reloaded and is not kept, so every visitor goes on
reading the preprints ⚠ [OPS1](#ops1). Neither app has a "Subscriptions"
page, "My Subscriptions" or a Subscription Manager role. <sup>b</sup>
<sup>td1</sup> <sup>v1</sup>

## Actors & permissions

**Manager-level roles** here are the Journal Manager, the Editor and the
Production Editor. The Site Administrator counts with them where the
account also holds one of these roles in the journal, as on the seeded
journal and on a journal made with "Create Journal". With no role there,
the Site Administrator still opens the settings, the issue screens and
the "Payments" page, but is refused restricted galleys like a Reader
(Rule 11a). **Reading roles** are the manager-level roles, the Section
Editor, the Guest Editor, every assistant role (Copyeditor, Designer,
Funding Coordinator, Indexer, Layout Editor, Marketing and Sales
Coordinator, Proofreader, Editorial Board Member) and the Subscription
Manager, held anywhere in the journal; nothing here depends on being
assigned to a submission. The Subscription Manager is not among the
seeded accounts; the role is given like any other on the journal's Users
& Roles (*Users management*). <sup>c</sup> <sup>td9</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open the "Payments" page and work its subscription tabs** (subscriptions, subscription types, subscription policies; Rules 14–25) | • Manager-level roles, the Subscription Manager and the Site Administrator. The side menu offers "Payments", while payments are enabled, to whoever holds one of these roles in the journal ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md), its Rule 30); a Site Administrator with no role there has no side menu and uses the page's address, which opens it whatever the payment settings <sup>td2</sup><br>• Everyone else: the address opens the access-denied page, or the Login page when signed out <sup>c</sup> |
| **Choose "Publishing Mode" and "Delayed Open Access"** (Rules 1–6) | • Whoever opens the Settings pages ([→ settings access](U07-journal-identity-and-about-pages.md#settings-access)), on Settings › Distribution › "Access" <sup>d</sup> |
| **Set an issue's "Access status" and "Open access date", or tick an article's "Open Access"** | • Manager-level roles, on the issue's "Access" and "Table of Contents" tabs ([Issues](U50-issues.md), its Actors row 1 and Rule 13); what the values do is Rules 7–9 here |
| **Read an article's page and an issue's page on a journal that requires subscriptions** (Rule 8) | • Anyone who may read them on an open journal, signed out included: the restriction covers the galleys only <sup>e</sup> |
| **Open a restricted galley** (Rules 7, 11) | • Subscribers, visitors from a subscribing institution's addresses, and buyers of the article or its issue (Rule 11)<br>• Reading roles (above) and the article's Author (Rule 11a)<br>• Anyone else is turned away as Rule 12 says <sup>e</sup> <sup>td9</sup> |
| **Read the "Subscriptions" page** (Rule 26) | • Anyone, signed out included, while payments are set up (Settings bullet 4); otherwise nobody: its address opens the journal's home page <sup>f</sup> |
| **Open "My Subscriptions", buy and renew** (Rules 27–31) | • Any signed-in user, on a journal that requires subscriptions and has at least one subscription type; buying and renewing also need payments set up <sup>f</sup> |
| **Receive the subscription emails** (Side effects) | • The subscriber, the subscription contact and the journal's users, each email as Side effects names them <sup>g</sup> |
| **Sign in as the Subscription Manager** | • The Subscription Manager lands on the access-denied page ("The current role does not have access to this operation.") instead of a dashboard ⚠ [→ My Submissions A7](U22-my-submissions.md#a7), and the Dashboard's own address (the journal's address followed by "dashboard/editorial") opens the same page; that page has no side menu. Its user menu's "Dashboard" opens the Profile page, as it does for every user holding no manager-level, assistant, Reviewer or Author role ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md), its Rule 19a)<br>• The "Payments" page opens by its address. While payments are enabled its side menu holds "Institutions" and "Payments" and nothing else; while they are off the page has no side menu. "Institutions" is refused with the same access-denied page ⚠ [A16](#a16) <sup>td3</sup> <sup>v2</sup> |

## Fields & validation

<a id="access-tab"></a>
**The "Access" tab** (Settings › Distribution › "Access"), top to bottom,
then "Save". <sup>d</sup> <sup>td4</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Publishing Mode" | No | Three choices: "The journal will provide open access to its contents.", "The journal will require subscriptions to access some or all of its contents." and "OJS will not be used to publish the journal's contents online." A new journal arrives with none selected ⚠ [A1](#a1) (Rules 1–4) |
| "Delayed Open Access" | No | Shown only while the second "Publishing Mode" choice is selected. A list: "Disabled", then "1 Months" ⚠ [A15](#a15) to "60 Months" (Rule 6). Until someone saves a choice in it, the box shows empty instead of "Disabled", and "Save" with it untouched keeps it empty ⚠ [A17](#a17); the journal behaves as "Disabled". |
| "Enable OAI" | No | "Enable" or "Disable"; described in *OAI-PMH* |

**The "Payments" page** (side menu › "Payments", or the journal's
address followed by "payments"; headed "Subscriptions").
Six tabs, left to right: "Individual Subscriptions", "Institutional
Subscriptions", "Subscription Types", "Subscription Policies", "Payment
Types" and "Payments"; the page opens on "Individual Subscriptions". The
last two are *Payments & APCs*'s. <sup>a</sup>

With a change unsaved, a window's "Close" and a press on another tab ask
"The data on this form has changed. Do you wish to continue without
saving?"; "OK" closes the window, or opens the other tab, and the change
is not saved. Escape, or a press on the page beside the window, asks the
same, except while the caret is still in the changed box: the window
then closes at once and the change is lost ⚠ [A37](#a37). Leaving the
page itself asks the browser's "Leave site?". <sup>td2</sup>

<a id="subscription-lists"></a>
**The "Individual Subscriptions" and "Institutional Subscriptions" tabs.**
Each holds a list under a heading of the same name, with "Create New
Subscription" above it and a search form over it; an empty list reads
"No Items", and a long list is split into pages. <sup>h</sup> <sup>td10</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Name" column | — | The subscriber's full name; on "Institutional Subscriptions" the institution's name |
| "Email" column | — | "Individual Subscriptions" only: the subscriber's email. On some installs this label, and the "Email" of the search form and of "Subscription Policies", reads "Email address" ⚠ [→ Contributors & affiliations A19](U41-contributors-and-affiliations.md#a19) <sup>v3</sup> |
| "Subscription Type", "Status" columns | — | The type's name; the status (Rule 17's list) |
| "Start", "End" columns | — | The subscription's dates; empty for a non-expiring type |
| "Reference Number" column | — | As typed in the subscription window |
| Search form | — | Under "Search": a list of what to search ("Given Name", "Family Name", "Username", "Email", "Membership", "Reference Number", "Notes", plus "Institution name", "Domain" and "IP ranges" on the institutional tab), a list "contains" / "is", a text box and "Search" (Rule 22) |
| Row actions | — | Behind the row's arrow: "Edit" (Rule 19), "Renew" except on a non-expiring subscription (Rule 20), "Delete" (Rule 21) |

<a id="subscription-window"></a>
**The subscription window** ("Create New Subscription" / "Edit
Subscription"), top to bottom, then "Save". Only "Subscription type",
"Status" and "Institution" carry the required mark; "Locate a User", the
dates and "Membership" carry none, though "Save" is refused without them
where the table says they are needed. <sup>h</sup> <sup>td11</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Locate a User" | Yes | A list of the journal's users with a round button per user, a search box and a role list reading "All Roles"; on "Edit" it opens on the subscriber, chosen. Nothing chosen refuses "Save" with "A user is required." (Rule 19) |
| "Subscription type" | Yes | The journal's types of this tab's kind (individual or institutional), each as "{name} - {duration} - {cost} {currency}", hidden ones included (Rule 16a) |
| "Status" | Yes | "Active", "Needs Information", "Needs Approval", "Awaiting Manual Payment", "Awaiting Online Payment", "Other, See Notes" (Rule 17) |
| "Date": "Start date", "End date" | Unless the type is non-expiring | Date boxes with a date picker (Rule 19) |
| "Institution" | Yes, institutional only | A list of the journal's institutions, kept on the [Institutions](U66-institutions.md) page (Rule 19) |
| "Mailing address" | No | Institutional only |
| "Domain" | No | Institutional only, under "If a domain is entered here, IP ranges are optional. Valid values are domain names (e.g. lib.sfu.ca)." (Rules 18, 19) |
| "Membership" | When the type asks for it | Individual only (Rule 19) |
| "Reference Number" | No | Free text |
| "Notes" | No | Formatted text |
| "Send the user an email with their username and subscription details." | No | A box, unticked each time the window opens (Side effects; Rule 19) |

**The "Subscription Types" tab.** A list headed "Subscription Types" with
"Create New Subscription Type" above it; columns "Name",
"Subscriptions" ("Individual" or
"Institutional"), "Duration" (such as "1 year", "1 year 6 months" or
"Non-expiring") and "Cost" (such as "40.00 (USD)"); row actions "Edit"
and "Delete" (Rules 14–16). <sup>i</sup>

<a id="type-window"></a>
**The subscription type window** ("Create New Subscription Type" / "Edit
Subscription Type"), top to bottom, then "Save". <sup>i</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Name of Type" | Yes | One per form language |
| "Description" | No | Formatted text, one per form language; shown on the "Subscriptions" page (Rule 26) |
| "Cost": "Currency", "Cost" | Yes | A list of currencies, on an empty entry when "Create New Subscription Type" opens, and a box labelled "Cost"; saved with two decimals (Rule 15) <sup>v4</sup> |
| "Format" | Yes | "Online", "Print", "Print and Online" (Rule 17) |
| "Duration" | No | "The number of months the subscription lasts (e.g. 12)."; left empty, or 0, the type is non-expiring (Rule 14) |
| "Subscriptions" | — | "Individual (users are validated via login)" or "Institutional (users are validated via domain or IP address)"; neither is ticked when "Create New Subscription Type" opens, and a type saved so is individual; greyed on "Edit" (Rule 15) |
| "Options" | No | "Subscriptions require membership information (e.g. of an association, organization, consortium, etc.)", greyed while "Institutional" is chosen in "Create New Subscription Type"; on "Edit" of an institutional type the box can still be ticked. "Do not make this subscription type publicly available or visible on the website." (Rules 15, 16a) |

**The "Subscription Policies" tab**, top to bottom, then "Save". A fresh
journal's tab arrives with every text box empty, every list on
"Disabled", every box unticked and "Full expiry" selected. <sup>j</sup>
<sup>td14</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Subscription Manager": "Name", "Email", "Phone", "Mailing Address" | "Name", "Email" and "Mailing Address" | Under "These contact details will be listed on the subscription page for customers with enquiries related to subscriptions.". "Save" with one of the three empty shows "This field is required." under it and saves nothing; an "Email" the browser rejects, such as "sub@", shows "Please enter a valid email address." under the box (Rules 24, 26) |
| "Subscription Information" | No | Formatted text, one per form language, shown on the "Subscriptions" and "My Subscriptions" pages (Rule 26) |
| "Subscription Expiry" | — | "Full expiry" ("Readers are denied access to all subscription content upon subscription expiry.") or "Partial expiry" ("Readers are denied access to recently published subscription content, but retain access to subscription content published prior to the subscription expiry date.") (Rule 23) |
| "Subscription Expiry Reminders" | — | Four lists, in screen order: "Notify subscribers by email before subscription expiry." ("Disabled", "1 Months" to "12 Months"), the same label again ("Disabled", "1 Weeks" to "3 Weeks"), "Notify subscribers by email after subscription expiry" (months) and "Notify subscribers by email after subscription expiry." (weeks) [A15](#a15). (Side effects) |
| "Online Payment Notifications" | — | Four boxes, "Notify Subscription Manager by email upon online purchase of an Individual subscription.", "… online purchase of an Institutional subscription (recommended).", "… online renewal of an Individual subscription.", "… online renewal of an Institutional subscription."; greyed, with a note beginning "Note: To enable these options…", while payments are not set up (Side effects) |
| "Open Access Options For Subscription Journals" | — | The box "Registered readers will have the option of receiving the table of contents by email when an issue becomes open access." (Side effects) |

<a id="subscriptions-page"></a>
**The "Subscriptions" page** (a "Subscriptions" menu item, once the
journal has added one to its header, or the journal's address followed
by "about/subscriptions"), top to bottom (Rule 26). <sup>f</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Breadcrumb and heading | — | "Home / Subscriptions"; "Subscriptions" |
| "Subscription Information" text | — | When one is saved on "Subscription Policies" |
| "Subscriptions Contact" | — | While a contact name, phone or email is saved: the name, the mailing address, "Phone" with the number, and the email as a link that opens a new message |
| "Individual Subscriptions" | — | While a public individual type exists: "Individual subscriptions require login to access subscription content.", then a table "Name" (with the type's description under it), "Format", "Duration", "Cost"; under it "Purchase New Subscription" for a signed-in visitor |
| "Institutional Subscriptions" | — | The same for institutional types, under "Institutional subscriptions do not require login. The user's domain and/or IP address is used to provide access to subscription content." |

<a id="my-subscriptions"></a>
**"My Subscriptions"** (a "My Subscriptions" menu item, once the journal
has added one to its header, or the journal's address followed by
"user/subscriptions"), top to bottom (Rule 27). <sup>f</sup>
<sup>td25</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Heading, information, contact | — | "My Subscriptions", then the "Subscription Information" and "Subscriptions Contact" parts of the "Subscriptions" page |
| "Subscription Status" | — | While payments are set up: a table "Status" / "Description" explaining "Needs Information", "Needs Approval", "Awaiting Manual Payment" and "Awaiting Online Payment" |
| "Individual Subscription" | — | While an individual type exists: the reader's subscription as "Subscription Type", "Status" and, while payments are set up, its buttons (Rule 31); with none, "Purchase New Subscription" while payments are set up, "View Available Subscription Types" otherwise, which leads to the journal's home page with no message, since the "Subscriptions" page is closed then ⚠ [A24](#a24) |
| "Institutional Subscriptions" | — | While an institutional type exists: one row per institutional subscription the reader bought ("Subscription Type", "Institution name", "Status", buttons), then "Purchase New Subscription" while payments are set up, "View Available Subscription Types" otherwise (leading home as in the row above) |

**The purchase pages** (Rules 28, 29). <sup>f</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Purchase Individual Subscription" (the browser tab's title; the page shows no heading): box "Purchase Subscription" with "Subscription Type" and "Membership", then "Save" | The type; "Membership" when the type asks for it | The type list holds the public individual types as "{name} ({cost} {currency})" |
| "Purchase Institutional Subscription" (the page's heading): box "Purchase Subscription" with "Subscription Type", "Membership" ("Membership information if required for the selected subscription type."), "Institution name", "Mailing address"; then "Domain" and "IP ranges", each with its help; then "Continue" and "Cancel" | "Subscription Type", "Institution name", and "Domain" or "IP ranges" (only "Subscription Type" carries the required mark) | The type list holds the public institutional types as on the subscription window; "IP ranges" takes one entry per line, as its help describes ("142.58.103.1", "142.58.103.1 - 142.58.103.4", "142.58.*.*", "142.58.100.0/24") |

<a id="subscription-block"></a>
**The "Subscription" block** (the "Subscription Block" placed in the
sidebar, Settings bullet 13), headed "Subscription"; its lines are Rule
33. <sup>k</sup>

## Rules & state

### The publishing mode

1. **Three modes.** "Publishing Mode" on the "Access" tab decides how the
   journal publishes: open access (the first choice), subscriptions
   required (the second) or not online (the third). A journal on which
   nobody has saved a choice publishes as open access, though the tab
   shows no choice selected [A1](#a1). <sup>d</sup> <sup>td4</sup>
2. **Open access.** Nothing is restricted: every published article's
   galleys and every issue's "Full Issue" open for anyone who may read
   the journal. The issue screens offer no "Access" tab and no "Open
   Access" column ([Issues](U50-issues.md), its Settings bullet 1).
   <sup>e</sup>
3. **Subscriptions required.** Choosing the second choice and saving:
   <sup>d</sup> <sup>e</sup>
   - a new issue is born with the "Access status" "Subscription", and
     the issue window gains its "Access" tab
     ([Issues](U50-issues.md), its Rules 3 and 5);
   - an issue created while the journal published openly gains its
     "Access" tab too, which reads "Open access": it is not restricted
     until that status is changed, and until then its "Table of
     Contents" tab shows no "Open Access" column;
   - the content of issues with the "Access status" "Subscription" is
     restricted (Rule 7);
   - the "Access" tab shows "Delayed Open Access" (Rule 6);
   - "My Subscriptions" opens (Rule 27) and, with payments set up, the
     purchase pages (Rules 28, 29); the header can show "My Subscriptions"
     ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md),
     its Settings bullet 6), and the "Subscription" block shows (Rule
     33).
4. **Not online.** With the third choice saved, the journal's issue
   pages, "Current", "Archives", its articles' pages and galleys and its
   search page are refused to everyone but the reading roles and the
   Site Administrator: a signed-in Reader, Author, Reviewer or
   Translator gets the access-denied page "This journal does not publish
   its content online.", and a signed-out visitor the Login page. The
   header loses "Current" and "Archives", for everyone. What each page
   does is its own spec's: [Issues](U50-issues.md) (its Settings bullet
   1), [Article landing page &
   reading](U13-article-landing-page-and-reading.md) and
   [Search](U15-search.md) (its Rule 13). <sup>e</sup> <sup>v5</sup>
5. **Saving the tab.** "Save" stores the tab and shows "Saved". A choice
   made and not saved is gone without a question once the page is
   reloaded, or left through a link such as the side menu's, as on every
   Settings page ([Journal identity & about
   pages](U07-journal-identity-and-about-pages.md), its Rule 5). The
   browser's Back button can show the choice again, but "Save" then
   keeps the old one. <sup>d</sup> <sup>td4</sup>
6. **"Delayed Open Access".** Set to a number of months, every issue
   published afterwards ("Publish Issue", [Issues](U50-issues.md), its
   Rule 16) gets the "Access status" "Subscription" and the "Open access
   date" of the publishing day that many months later, whatever its
   "Access" tab said before; the issue then opens by itself on that day
   (Rule 9). When the month reached has no such day, the date runs on
   into the next month ⚠ [A38](#a38). Issues published earlier keep
   their access. "Disabled" leaves each issue's access as its "Access"
   tab sets it. <sup>m</sup> <sup>td5</sup>

### What is restricted

7. **A restricted issue.** On a journal that requires subscriptions, an
   issue is restricted while its "Access status" is "Subscription" and
   its "Open access date" is empty or still to come. Every article in it
   is restricted, except one whose "Open Access" box is ticked on the
   issue's "Table of Contents" tab, which opens for everyone like an
   open-access article. An issue whose "Access status" is "Open access"
   is not restricted. Every published article is in an issue: a journal
   has no way to publish one without ([Publish, schedule &
   versions](U49-publish-schedule-and-versions.md), its Rule 5).
   <sup>e</sup> <sup>m</sup> <sup>v6</sup>
8. **What stays open.** Restriction covers the galleys only: an
   article's galleys (its additional files included) and the issue's
   "Full Issue" galleys. The article's page, with its title, authors,
   abstract and references, the issue's page and its table of contents,
   "Current", "Archives" and search results stay open to every visitor.
   <sup>e</sup> <sup>td9</sup>
9. **The open access date.** Once the day of a restricted issue's "Open
   access date" begins, the issue opens for everyone, with nothing to
   press; its "Access" tab still reads "Subscription" with that date.
   <sup>e</sup> <sup>m</sup>
10. **The locked link.** Wherever a restricted galley is listed (the
    article's page, the issue's table of contents, the "Full Issue"
    list) for a visitor who may not open it, its link shows a padlock in
    place of the file icon. A file under "Additional Files" keeps its
    file icon yet is refused ⚠ [A18](#a18). <sup>l</sup> <sup>td6</sup>

    A screen reader hears "Requires Subscription" before the label, or,
    while payments are set up and a "Purchase Article" fee is saved,
    "Requires Subscription or Fee", on every link, "Full Issue" included
    ⚠ [A39](#a39). <sup>td6</sup>

    While a "Purchase Article" fee is saved, a main article galley's
    label is followed by "({currency} {fee})", and a "Full Issue"
    galley's by the "Purchase Issue" fee, even while payments are off
    and nothing can be bought ⚠ [A19](#a19). A file under "Additional
    Files" shows no price ([A18](#a18)). <sup>td6</sup>

    While payments are set up and "Only Restrict Access to PDF version
    of issues and articles" is ticked (Settings bullet 6), only PDF
    galleys show the lock; the others show none, yet open only while a
    "Purchase Article" (for an issue galley, "Purchase Issue") or
    "Association Membership" fee is set, and are otherwise refused as
    Rule 12 says ⚠ [A14](#a14). A data file under "Additional Files"
    opens, or is refused, with the article's HTML. While payments are
    not set up the box changes nothing: every restricted galley, HTML
    included, is locked and refused. <sup>td23</sup>

### Who may open restricted content

11. **Who gets through.** A visitor opens a restricted article galley
    when any of these holds: <sup>e</sup> <sup>td9</sup>
    - signed in, with a valid individual subscription (Rule 17);
    - coming from an address a valid institutional subscription covers
      (Rule 18), signed in or not;
    - signed in, having paid "Purchase Article" for this article while
      that fee is set, or "Purchase Issue" for its issue while that one
      is ⚠ [A40](#a40); <sup>p</sup>
    - for an article "Partial expiry" keeps open (Rule 23): signed in,
      with an ended individual subscription, or from an address an ended
      institutional one covers.

    For a "Full Issue" galley the same list holds, the article purchase
    aside. The issue's table of contents, and the current issue on the
    journal's home page, show the lock (Rule 10) by the subscription,
    the institution and the issue purchase alone, so they lock galleys
    that the reading roles, the article's Author and buyer, and a reader
    under "Partial expiry" can open ⚠ [A7](#a7).

    For an ended institutional subscription under "Partial expiry", the
    table of contents locks by the issue's date while each galley opens
    by the article's own, so a link shown open can be refused
    ⚠ [A45](#a45). <sup>td21</sup>
11a. **Reading roles and the article's Author.** A user with a reading
    role (Actors intro: not the Reader) opens every restricted galley,
    article and "Full Issue"; so does the article's Author, for its
    galleys. A Site Administrator with no role in the journal is not
    among them: the links show the padlock, and Rule 12 applies.
    <sup>e</sup> <sup>td9</sup>
12. **Everyone else.** A visitor for whom Rule 11 does not hold, pressing
    a restricted galley: <sup>e</sup> <sup>td7</sup> <sup>td8</sup>
    - signed out, is sent to the Login page with the message
      "Subscription required to access item. To verify subscription, log
      in to journal."; signed in there, the galley opens if Rule 11 now
      holds. With payments set up and a "Purchase Article" or
      "Association Membership" fee saved, the message is "Subscription
      or article purchase required to access item. To verify
      subscription, access previous purchase, or purchase article, log
      in to journal."; for a "Full Issue", with a "Purchase Issue" or
      membership fee, the same with "issue purchase" and "purchase
      issue". With the membership fee alone it names a purchase too,
      though the journal sells neither ⚠ [A20](#a20);
    - signed in, with payments set up and "Purchase Article" set (a
      "Full Issue": "Purchase Issue"), gets the payment method's page
      for a "Purchase Article Fee" ("Purchase Issue Fee") of the set
      amount (Rule 30); a "Full Issue" pressed while only "Association
      Membership" is set gets that page too, for a "Purchase Issue Fee"
      with no amount ([A20](#a20));
    - signed in otherwise, is sent to the "Subscriptions" page; on a
      journal whose payments are not set up that page is not offered
      (Rule 26), and the reader lands on the journal's home page with no
      word about why ⚠ [A5](#a5).
13. **Registered readers only.** With "Users must be registered and log
    in to view open access content." ticked (Settings bullet 3), a
    signed-out visitor pressing any article's galley, restricted or not,
    is sent to the Login page first, with no message: that of Rule 12
    does not show either. A visitor who comes from an address a valid
    institutional subscription covers is let through; the pages
    themselves stay open. The same for a "Full Issue" is
    [Issues](U50-issues.md)'s Settings bullet 3. <sup>e</sup>
    <sup>td24</sup>

### Subscription types

14. **The list.** "Subscription Types" lists every type in the order the
    types were created; nothing reorders them. A type whose "Duration"
    is empty or 0 is non-expiring and reads "Non-expiring"; otherwise the
    duration reads in years and months ("1 year", "2 years 6 months",
    "6 months"). <sup>i</sup>
15. **Saving a type.** "Save" needs "Name of Type" in the journal's
    primary language, a "Currency", a "Cost" and a "Format"; an empty
    one is marked "This field is required." under its box before
    anything is sent. A "Cost" or a "Duration" that is not a number of 0
    or more is refused: the window stays open, nothing is marked under
    the box, and a notice reads "The cost must be a positive, numeric
    value." or "The duration must be a positive, numeric value.". A
    "Duration" with a fraction is cut to whole months without a word:
    1.5 is saved as "1 month". A saved type closes the window, shows
    "Your changes have been saved." and joins the end of the list.
    <sup>i</sup> <sup>td12</sup>

    "Individual" or "Institutional" is chosen once: on "Edit" the choice
    is greyed. "Subscriptions require membership information…" is greyed
    while "Institutional" is chosen in "Create New Subscription Type",
    but not on "Edit" of an institutional type, where ticking it leaves
    the type with subscriptions no manager can save (Rule 19).
    <sup>td12</sup>
16. **Deleting a type.** "Delete" asks "Warning! All subscriptions with
    this subscription type will also be deleted. Are you sure you want
    to continue and delete this subscription type?"; "OK" removes the
    type and every subscription of that type, whose subscribers lose
    access at once. <sup>i</sup> <sup>td13</sup>
16a. **A hidden type.** A type with "Do not make this subscription type
    publicly available or visible on the website." ticked is left off
    the "Subscriptions" page and the purchase pages; the subscription
    window still offers it. <sup>i</sup> <sup>f</sup>

### Subscriptions

17. **A valid individual subscription** has the "Status" "Active", a type
    whose "Format" is "Online" or "Print and Online", and either a
    non-expiring type or today between its "Start date" and its "End
    date", the end date's whole day included. Every other status
    ("Needs Information", "Needs Approval", "Awaiting Manual Payment",
    "Awaiting Online Payment", "Other, See Notes"), a "Print" type, a
    start date still to come and a passed end date each open nothing.
    <sup>e</sup> <sup>h</sup> <sup>td10</sup>
18. **A valid institutional subscription** follows the same status,
    format and date rules, and covers a visitor whose network address
    falls in one of the institution's IP ranges (kept on the
    [Institutions](U66-institutions.md) page). Nobody signs in for it. <sup>e</sup> <sup>td22</sup>

    It also covers a visitor whose host name ends in the subscription's
    "Domain". <sup>q</sup>
19. **Creating and editing a subscription.** "Create New Subscription"
    opens the subscription window empty; "Edit" opens it filled in.
    "Save" is refused, the window staying open, in the cases below.
    Unless a case says otherwise, the message stands at the window's top
    or, where the browser window is too low to show that top, in a
    notice on the page. Either goes after some seconds; the box
    concerned, where there is one, stays marked. <sup>h</sup>
    <sup>td11</sup>
    - no user is chosen: "A user is required.";
    - the chosen user already has an individual subscription to this
      journal (individual tab only): "This user already has a
      subscription for this journal.";
    - the journal has no type of this tab's kind: "A subscription type
      must be created before new subscriptions can be made.", shown as
      soon as the window opens;
    - institutional only, the journal has no institution: "An
      institution must be created before new subscriptions can be
      made.", shown as soon as the window opens;
    - the type is not non-expiring and a date is missing or more than ten
      years away from today's year: "A subscription start date is
      required." / "Please select a valid subscription start date." and
      the same for the end date;
    - the type is non-expiring and a date is given: "This is a
      non-expiring subscription type; please do not specify a start
      date." (end date: "… an end date.");
    - the type asks for membership and "Membership" is empty: "The
      selected subscription type requires membership information.". The
      window on "Institutional Subscriptions" has no "Membership" box,
      so a subscription of an institutional type that asks for it (Rule
      15) is always refused ⚠ [A41](#a41);
    - institutional only, a malformed "Domain": "Please enter a valid
      domain.". One whose ending is longer than four letters, such as
      "library.museum", counts as malformed ⚠ [A42](#a42);
    - institutional only, an "Online" or "Print and Online" type with
      neither a "Domain" nor an IP range on the chosen institution: "The
      selected subscription type requires a domain and/or an IP range
      for subscription authentication.". This message stands under
      "Domain" only, and stays there;
    - the email box is ticked while the subscription contact's name or
      email is empty on "Subscription Policies": "In order to send the
      user a notification email, the subscription contact name and email
      address must be specified in the journal Setup." ⚠ [A4](#a4).

    A saved subscription closes the window, shows "Your changes have been
    saved." and appears in the list. A subscription created here takes
    effect at once (Rule 17).
    A "Start date" after the "End date" is not refused: the subscription
    is saved and listed with those dates ⚠ [A21](#a21).
    A date typed wrongly in "Start date" or "End date" can be saved as
    another date, or not at all, without a word ⚠ [→ Article landing
    page & reading OJS8](U13-article-landing-page-and-reading.md#ojs8):
    <sup>v7</sup>
    - 30 February ("2027-02-30") is saved as 3 February;
    - any other impossible date, or one in another format than the box
      shows, is refused as missing in "Create New Subscription"; in
      "Edit Subscription" the old date stays, under "Your changes have
      been saved.";
    - where the journal's short date starts with the day, "06.03.2027"
      typed for 3 June is saved as 6 March.

    A day picked in the calendar, or typed as the box shows it, is saved
    right. <sup>v7</sup>

    After a refused "Save", an empty "Start date" or "End date" box
    shows today's date, but the window does not send it: the next "Save"
    is refused with "A subscription start date is required." (or the end
    date's message) again. On the 1st to the 9th of a month, typing
    today's date changes nothing either; a different date is taken
    ⚠ [A28](#a28). <sup>td11</sup>
20. **"Renew".** Not offered on a non-expiring subscription. It asks "Are
    you sure you want to renew this subscription?"; "OK" moves the "End"
    on by the type's duration, counted from the old end date, or from
    today when that date has passed. When the month reached has no such
    day, the end runs on into the next month ⚠ [A43](#a43). The status
    is not changed. <sup>h</sup> <sup>td15</sup>
21. **"Delete".** Asks "Are you sure you wish to delete this
    subscription?"; "OK" removes it, and the subscriber loses access at
    once. <sup>h</sup>
22. **Searching the list.** "Search" by "Given Name", "Family Name",
    "Username" or "Email" lists the subscriptions whose field contains,
    or is exactly, the typed text; an empty text box lists them all. On
    "Institutional Subscriptions" these four go by the subscription's
    user, whom the list does not show. The other fields narrow nothing
    ⚠ [A22](#a22). <sup>h</sup> <sup>td10</sup>
23. **Partial expiry.** With "Partial expiry" chosen on "Subscription
    Policies", a subscriber whose individual subscription has ended
    keeps opening: <sup>e</sup> <sup>td21</sup>
    - the articles whose own publication date is on or before its end
      date (an article can carry a later date than its issue);
    - the "Full Issue" of the issues published on or before that date.

    What came out before the subscription's start is included. Later
    articles and issues are refused as Rule 12 says, and a subscription
    in any other status than "Active", or one whose start date is still
    to come, opens nothing. With "Full expiry" the end date closes
    everything. <sup>td21</sup>

    The same holds for an institutional subscription, but for an article
    with more than one published version. For an institution the date of
    the article's current version decides; for an individual subscriber
    one version dated in time is enough ⚠ [A44](#a44). <sup>td21</sup>

### Subscription policies

24. **Saving the policies.** "Save" on "Subscription Policies" stores the
    whole tab and shows "Your changes have been saved.". It is refused
    while the contact's "Name", "Email" or "Mailing Address" is empty or
    the email is malformed (Fields), so changing any other setting on the
    tab needs the contact filled. <sup>j</sup> <sup>td14</sup>
25. **Online payment notifications** can be ticked only while payments
    are set up (Settings bullet 4); they concern online payment methods
    only (Side effects). The note under the greyed boxes sends the
    manager to "Reader Fees" instead ⚠ [A46](#a46). <sup>j</sup>
    <sup>td14</sup>

### The reader's pages

26. **The "Subscriptions" page** opens while payments are enabled and a
    payment method is set up (Settings bullet 4); otherwise its address
    leads to the journal's home page. It lists the public types (Rule
    16a) as Fields describes, whatever the publishing mode. On a journal
    that does not require subscriptions (open access, or not online), a
    signed-in reader is still offered "Purchase New Subscription" there,
    and pressing it leads to the journal's home page with no message
    ⚠ [A23](#a23). <sup>f</sup> <sup>td27</sup>

    A new journal's header has neither "Subscriptions" nor "My
    Subscriptions". Each is a menu item the journal adds ([Navigation
    menus & site chrome](U08-navigation-menus-and-site-chrome.md), its
    Settings bullet 6), and both show only while payments are set up;
    "My Subscriptions" opens by its address without (Rule 27).
    <sup>td27</sup>
27. **"My Subscriptions"** opens for a signed-in user on a journal that
    requires subscriptions and has at least one subscription type;
    otherwise its address leads to the journal's home page (signed out
    included). Each subscription's "Status" reads: <sup>f</sup>
    <sup>td25</sup>
    - while payments are set up, "Awaiting Online Payment" or "Awaiting
      Manual Payment", or "Needs Approval" for an institutional one;
    - "Inactive" for any other status but "Active", those three too
      while payments are not set up;
    - "Non-expiring", "Expires: {date}" or "Expired: {date}" for an
      active one. An active one, individual or institutional, reads
      "Expired" on its last day too, though its galleys open (Rule 17)
      ⚠ [A51](#a51).
28. **Buying an individual subscription.** "Purchase New Subscription"
    opens "Purchase Individual Subscription" for a signed-in reader who
    has no individual subscription to the journal (with one, its address
    leads to the home page). "Save" with a type that asks for membership
    and an empty "Membership" shows the page again with nothing said
    ⚠ [A9](#a9). A saved purchase creates the subscription with the
    status "Awaiting Manual Payment" and today as both "Start" and "End"
    (no dates on a non-expiring type; with an online method: "Awaiting
    Online Payment"), then shows the payment method's page for a
    "Subscription Fee ({type name})" of the type's cost (Rule 30).
    <sup>f</sup> <sup>td16</sup>
29. **Buying an institutional subscription.** "Purchase New
    Subscription" under "Institutional Subscriptions" opens "Purchase
    Institutional Subscription", its type list arriving with a type
    chosen. "Continue" is refused, with the message at the top of the
    page, without an institution name ("An institution name is
    required."), with neither a domain nor an IP range ("The selected
    subscription type requires a domain and/or an IP range for
    subscription authentication."), with a malformed domain ("Please
    enter a valid domain.", also for an ending longer than four letters
    [A42](#a42)) or IP range ("Please enter a valid IP range.").
    Accepted, it creates the subscription as Rule 28 does and a new
    institution under the typed name with the typed IP ranges, even when
    one of that name exists ⚠ [A11](#a11); then the payment page as in
    Rule 28. "Cancel" returns to "My Subscriptions". <sup>f</sup>
    <sup>td17</sup>

    "Continue" is also refused without a membership the type asks for:
    "The selected subscription type requires membership information.".
    <sup>r</sup>
30. **Paying with the manual method.** On the test installs the one
    payment method that works without an outside service is "Manual Fee
    Payment": its page shows the item, the fee, the journal's payment
    instructions and "Send notification of payment"; what that page and
    its email do is *Payments & APCs*'s. Nothing records the payment
    here: a bought subscription stays "Awaiting Manual Payment" until a
    Journal Manager or Subscription Manager edits it to "Active" with its
    dates (Rule 19); one of an institutional type that asks for
    membership cannot be made "Active" ([A41](#a41)). A bought article
    or issue has no such step, so it never opens for the buyer
    ⚠ [A6](#a6). <sup>o</sup> <sup>td26</sup>
31. **The buttons on "My Subscriptions"** (while payments are set up):
    <sup>f</sup> <sup>td18</sup>
    - "Awaiting Online Payment": "Purchase", which shows the payment page
      for the type's cost again;
    - "Active": "Renew" (not on a non-expiring subscription), which
      shows the payment page for the type's cost; and "Purchase", which
      opens the purchase page for the same subscription. Saving that
      page sets the active subscription back to "Awaiting Manual
      Payment" with today's dates, so the reader, or everyone at the
      institution, loses access at once ⚠ [A10](#a10);
    - any other status: no button.

    Once an online payment for "Renew" completes, the end date moves on
    as Rule 20 says. This cannot be seen on the test installs.
    <sup>u</sup>

    What the purchase page shows when "Purchase" beside an active
    subscription opens it: <sup>td18</sup>
    - individual subscription: its own type and membership;
    - institutional subscription: the journal's first institutional
      type, whatever the subscription's own, and an empty "Membership";
      "Continue" then changes the subscription to that type without a
      word ⚠ [A47](#a47). "IP ranges" reads "Array", which "Continue"
      refuses until the ranges are typed again ⚠ [A25](#a25);
    - subscription of a hidden type (Rule 16a), individual or
      institutional: the first public type; saving changes the
      subscription to that one ⚠ [A48](#a48).
32. **The purchase pages need a signed-in reader.** They are offered
    only through links a signed-in reader sees. A signed-out visitor who
    opens a purchase page's address gets an empty page, the server
    failing, instead of the Login page; so does a reader whose session
    has ended and who presses "Save" on "Purchase Individual
    Subscription", or "Renew" on "My Subscriptions" ⚠ [A12](#a12).
    <sup>f</sup> <sup>td19</sup>

    On a journal that does not require subscriptions, or whose payments
    are not set up, their addresses lead to the home page. With payments
    set up and no subscription type, the addresses open with an empty
    "Subscription Type" list, and no link leads there. With only hidden
    types (Rule 16a) the list is empty too, and "Purchase New
    Subscription" on "My Subscriptions" does lead there ⚠ [A49](#a49).
    <sup>td19</sup>

### The "Subscription" block

33. **Its lines.** Placed in the sidebar, the block shows only on a
    journal that requires subscriptions: <sup>k</sup> <sup>td20</sup>
    - for anyone an institutional subscription covers, except a
      signed-in reader whose own individual subscription is active and
      within its dates: "Access provided by: {institution}" and
      "Accessed from: {address}";
    - otherwise, for a signed-in reader with an individual subscription:
      the type's name, the membership, if any, in brackets, then
      "Non-expiring", "Expires: {date}" or "Expired: {date}" as in Rule
      27, "Expired" on the last day included ([A51](#a51)). One
      awaiting payment reads its status ("Awaiting Manual Payment") only
      on "My Subscriptions" while payments are set up; elsewhere it
      reads its dates, so a fresh purchase reads "Expired: {today}"
      ⚠ [A13](#a13). One set to "Needs Information", "Needs
      Approval" or "Other, See Notes" reads "Expires: {date}", or
      "Non-expiring", on every page, as does an active one not
      begun or of a "Print" type, although its galleys are refused
      ⚠ [A26](#a26);
    - for a signed-out visitor with no institutional access: "Login to
      access subscriber-only resources.";
    - for a signed-in reader: "My Subscriptions" as a link when a
      subscription is shown, otherwise "A subscription is required to
      access some resources." with "Learn More", which opens the
      "Subscriptions" page (Rule 26), or the journal's home page while
      payments are not set up [A24](#a24).

## Side effects

- **"Subscription Notification"** (the subscription window's email box,
  Rule 19). The subscriber gets an email from the subscription contact
  (the name and email on "Subscription Policies"): subject "Subscription
  Notification", naming the journal, the subscription type and the
  subscriber's username. It is sent on "Save", new subscription or edit
  alike, and only when the box is ticked. Its text says "You have now
  been registered as a subscriber" each time, whatever the
  subscription's "Status". <sup>g</sup> <sup>td28</sup>

  While the mail server cannot be reached, the subscription is saved and
  the window closes with "Your changes have been saved." as after any
  "Save"; no email leaves, and nothing says so ⚠ [A36](#a36).
  <sup>s</sup>
- **Expiry reminders** ("Subscription Expiry Reminders", Settings bullet
  9). A scheduled task of the site sends them, on a journal that
  requires subscriptions, to active subscribers, from the subscription
  contact: <sup>n</sup> <sup>t</sup>
  - "Notice of Subscription Expiry" the chosen number of months, and of
    weeks, before the end date. It prints "{$subscriptionType}" where
    the subscription type should stand ⚠ [A50](#a50);
  - "Subscription Expired" the chosen number of weeks after it;
  - "Subscription Expired - Final Reminder" the chosen number of months
    after it.

  The task stops with an error on reaching a journal that requires
  subscriptions and has a reminder list set ⚠ [A27](#a27). What has gone
  out by then depends on what started it: the server's own schedule or,
  with OJS's shipped configuration, a page someone opens (the footnote
  says how to do either, and make it due again): <sup>td29</sup>
  - run by the server's schedule, or set off by a page outside any
    journal, it has sent nothing;
  - set off by a page of a journal, it has sent one reminder, that of
    the first list set on the tab, to the individual subscribers of the
    first such journal. Institutional subscribers, the journal's other
    lists and the other journals get nothing.

  It runs once a month, on the 1st, or, set off by a page, on the first
  later day someone opens one. For each set list it looks for one end
  date, counted from that day, so a subscription ending on any other day
  gets no reminder ⚠ [A8](#a8).
  <sup>n</sup> <sup>td29</sup>
- **Online payment notifications** (Settings bullet 10). When an online
  payment for a subscription completes, the subscription contact (the
  journal's principal contact when none is set) gets "Subscription
  Purchase: Individual", "Subscription Purchase: Institutional",
  "Subscription Renewal: Individual" or "Subscription Renewal:
  Institutional", each only while its box is ticked. A paid online
  purchase makes an individual subscription "Active" and an institutional
  one "Needs Approval", and moves the end date on as Rule 20 does. The
  manual method completes no payment, so none of this can be seen on
  the test installs. <sup>o</sup> <sup>u</sup>
- **The open-access email** ("Open Access Options For Subscription
  Journals", Settings bullet 11). A daily scheduled task, on a journal
  that requires subscriptions, emails every user of the journal on the
  day a published issue's "Open access date" comes: subject "Free to
  read: {issue name} of {journal name} is now open access", from the
  journal's principal contact, with the issue's name as a link to its
  page and the unsubscribe footer. Whoever has turned off "An issue has
  been made open access." (Settings bullet 14) in this or any other
  journal of the site gets none ⚠ [→ Notifications center & email
  preferences
  A23](U05-notifications-center-and-email-preferences.md#a23).
  <sup>n</sup> <sup>td30</sup>

  The task also records the notification "An issue has been made open
  access.", which nothing on screen lists. An issue opened by switching
  its "Access status" to "Open access", or an article's "Open Access"
  box, sends nothing. <sup>n</sup> <sup>td30</sup>

  Each of those users gets one copy, or two for an issue opening on
  these days ⚠ [A29](#a29): <sup>td30</sup>
  - both that day: 1 May, 1 July, 1 October, 1 December, and 1 March
    except in the year after a leap year;
  - one that day, one on 1 March: 29 February, 2 March, and 3 March
    outside leap years.
- **The manual method's email** ("Send notification of payment", Rule 30)
  is *Payments & APCs*'s.
- **A new institution** is added to the journal's [Institutions](U66-institutions.md) list by
  every institutional purchase (Rule 29).
- **In the server's log.** Each time "Purchase Individual Subscription"
  is shown for a new subscription (Rule 28), a reload and a refused
  "Save" included, a PHP deprecation notice is written to the server's
  log (its file: the footnote) ⚠ [A34](#a34). The first opening of "My
  Subscriptions" (Rule 27), on any journal, after "Delete Template
  Cache" (Administration) writes eleven, and the first page of each
  journal showing the "Subscription" block two ⚠ [A35](#a35).
  <sup>f-a34</sup> <sup>f-a35</sup>
- Nothing else sends email: creating, editing, renewing and deleting
  subscriptions and types, saving the policies and changing the
  publishing mode are silent. <sup>g</sup>

## Settings that modify behavior

1. **"Publishing Mode"** — Settings › Distribution › "Access". Default: no
   choice selected; the journal behaves as open access (Rule 1).
   - "The journal will provide open access to its contents.": nothing
     restricted (Rule 2).
   - "The journal will require subscriptions to access some or all of its
     contents.": Rules 3 and 7.
   - "OJS will not be used to publish the journal's contents online.":
     Rule 4.
2. **"Delayed Open Access"** — the same tab, shown with the second mode.
   Default: an empty box, which behaves as "Disabled" (issues keep the
   access their "Access" tab gives) [A17](#a17). Set to months: Rule 6.
3. **"Users must be registered and log in to view open access
   content."** — Settings › Users & Roles › "Site Access Options", under
   "View Article Content" (*Roles configuration*). Default: unticked
   (galleys open to signed-out visitors as the rules above allow). Ticked:
   Rule 13.
4. **Payments set up** — Settings › Distribution › "Payments": "Enable",
   a currency, a payment method and, for "Manual Fee Payment", its
   "Manual Payment Instructions" (*Payments & APCs*). Default: off. Off:
   no "Subscriptions" page (Rule 26), no buying (Rules 28, 29, 32), no
   status table or buttons on "My Subscriptions" (Rule 27), the online
   payment boxes greyed (Rule 25). On: all of them.
5. **"Purchase Article" and "Purchase Issue"** — the "Payments" page ›
   "Payment Types", under "Reader Fees" (*Payments & APCs*). Default:
   empty. Set: the fee on the locked link (Rule 10), even with payments
   off [A19](#a19); with payments set up, also "or Fee" (Rule 10), the
   purchase message and payment page (Rule 12), and access once paid,
   while the fee stays set (Rule 11).
6. **"Only Restrict Access to PDF version of issues and articles"** — the
   same tab. Default: unticked (every restricted galley is locked).
   Ticked: Rule 10's last paragraph, which needs payments set up.
7. **"Association Membership"** — the same tab, under "General Fees".
   Default: empty. Set, with payments set up: a signed-out visitor's
   message reads "Subscription or article purchase required…", though no
   article is for sale (Rule 12), and a "Full Issue" asks a signed-in
   reader for an issue fee of no amount [A20](#a20). <sup>td7</sup>
   <sup>td8</sup>

   A reader who has paid the membership opens nothing more than any
   other reader ⚠ [A33](#a33). Paying for membership is
   [Payments & APCs](U52-payments-and-apcs.md)'s, its Rule 7a.
   <sup>f-a33</sup>
8. **"Subscription Expiry"** — the "Payments" page › "Subscription
   Policies". Default: "Full expiry". "Partial expiry": Rule 23.
9. **"Subscription Expiry Reminders"** — the same tab. Default: all four
   "Disabled". Set: the reminders of Side effects, of which few or none
   go out [A27](#a27).
10. **"Online Payment Notifications"** — the same tab. Default: all four
    unticked. Ticked: the notifications of Side effects.
11. **"Registered readers will have the option of receiving the table of
    contents by email when an issue becomes open access."** — the same
    tab. Default: unticked (no open-access email). Ticked: the
    open-access email of Side effects.
12. **The subscription contact and "Subscription Information"** — the same
    tab. Default: empty. Filled: shown on the "Subscriptions" page and
    "My Subscriptions" (Rule 26; Fields); the contact's name, email and
    mailing address are needed to save the tab (Rule 24); the
    name and email are needed for the "Subscription Notification" (Rule
    19) and are its sender. <sup>td28</sup>

    They are the reminders' sender too (Side effects). <sup>t</sup>
13. **"Subscription Block" in the "Sidebar"** — Settings › Website ›
    Appearance › "Setup" ([Appearance & theming](U10-appearance-and-theming.md),
    its Rules 23 and 24). Default: offered, not placed. Placed: Rule 33.
14. **Each person's "An issue has been made open access."** — Profile ›
    "Notifications" ([Notifications center & email
    preferences](U05-notifications-center-and-email-preferences.md)).
    Default: on. Off, or with "Do not send me an email for these types
    of notifications." ticked: no open-access email for that person,
    from the site's other journals either (Side effects).
    <sup>td30</sup>

## Cross-feature interactions

- *[Issues](U50-issues.md)*: the issue's "Access" tab, the "Open Access"
  column of its "Table of Contents" tab, the "Access status" a new issue
  is born with, "Publish Issue" (which applies "Delayed Open Access"),
  and the "Full Issue" galleys; this spec says what their values let a
  reader open.
- *[Article landing page & reading](U13-article-landing-page-and-reading.md)*:
  the article's page and its galley links, on which Rules 8, 10 and 12
  act.
- *[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)*:
  the side menu's "Payments" and "Institutions", and the header's
  "Subscriptions" and "My Subscriptions" items, with its OPS2 (a
  server's "Archives" never hiding, the consequence of [OPS1](#ops1)).
- *[Search](U15-search.md)*: its Rule 13 (the not-online gate) and Rule 16
  (restricted articles listed like any other).
- *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*:
  who opens the Settings pages, and unsaved changes on them (its Rule 5).
- *[Appearance & theming](U10-appearance-and-theming.md)*: placing the
  "Subscription Block".
- *[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)*:
  the "An issue has been made open access." preferences and the email's
  footer.
- [Payments & APCs](U52-payments-and-apcs.md): Settings › Distribution ›
  "Payments", the "Payment Types" and "Payments" tabs, the manual method's
  page and email, and membership.
- *[Institutions](U66-institutions.md)*: the institutions and IP ranges an
  institutional subscription relies on.
- [Roles configuration](U54-roles-configuration.md),
  [Users management](U53-users-management.md): the "Site Access Options" box,
  and giving someone the Subscription Manager role.
- [OAI-PMH](U19-oai-pmh.md): "Enable OAI" on the "Access" tab.
- *[Languages & locales](U57-languages-and-locales.md)*: installing a
  language, offering it on a journal and choosing it for the interface.
- *Login & sessions*: the Login page the refusals of Rule 12 lead to, and
  where the Subscription Manager lands after signing in (Actors).

## Canonical scenarios

Scenario 16 runs on the seeded press and preprint server with ready
accounts, its control on the seeded journal; the others run on scratch
journals with throwaway accounts. The footnote holds the accounts, the
passwords, the mail catcher's address, the commands that run the site's
scheduled tasks and background jobs, and the tooling recipe. <sup>s0</sup>

1. **A journal that requires subscriptions, and back to open access**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal whose "Publishing Mode" is "The journal will
   require subscriptions to access some or all of its contents.", with
   the published, current issue "Vol. 1 No. 1 (2026)" (its "Access
   status" "Subscription", no "Open access date") holding the published
   article "Tidal Patterns" with the galley "PDF".

   - **The locked link**: the visitor presses "Current" in the header,
     then "Tidal Patterns": the article's page opens with its title
     (Rule 8), and its "PDF" link shows a padlock in place of the file
     icon; a screen reader hears "Requires Subscription" before the
     label (Rules 7, 10).
   - **Refused, signed out**: the visitor presses "PDF": the Login page
     opens with the message "Subscription required to access item. To
     verify subscription, log in to journal." (Rule 12).
   - **The "Access" tab**: the Journal Manager opens Settings ›
     Distribution › "Access": the second "Publishing Mode" choice is
     selected, and "Delayed Open Access" shows under it (Rule 3; Fields,
     the "Access" tab).
   - **Open access chosen**: select "The journal will provide open access
     to its contents." and press "Save": "Saved" shows, and "Delayed
     Open Access" is gone from the tab. Reload the page: the first choice
     is still selected (Rule 5; Fields, the "Access" tab).
   - **The reader side, open**: the visitor reloads "Tidal Patterns":
     "PDF" shows its file icon and no padlock; pressing it opens the
     PDF (Rule 2).
   - **Subscriptions again**: the Journal Manager selects the second
     choice again and presses "Save": "Saved". The visitor reloads
     "Tidal Patterns": "PDF" shows the padlock again, since the issue
     kept its "Access status" "Subscription" (Rules 3, 7).
   - **Control**: the article's page, the issue's page that "Current"
     opens and "Archives" opened for the visitor at every step, locked
     or not (Rule 8). <sup>s0</sup>

2. **Subscribers, non-subscribers and the "Subscription" block**

   Given: four Readers, Sam (an active "Online Year" subscription whose
   dates hold today), Lena (an active "Lifetime" subscription, a
   non-expiring type), Eve (an active "Online Year" subscription whose
   "End date" was 30 days before today) and Nova (no subscription), and
   a visitor signed out in a second browser, on a scratch journal that
   requires subscriptions, has payments set up with "Manual Fee
   Payment", keeps "Subscription Expiry" at "Full expiry" and has the
   "Subscription Block" placed in the sidebar, with the published,
   current issue "Vol. 1 No. 1 (2026)" (its "Access status"
   "Subscription") holding "Tidal Patterns" with the galley "PDF".

   - **Signed out**: the visitor opens "Tidal Patterns" from "Current":
     "PDF" shows the padlock, and the sidebar's block, headed
     "Subscription", reads "Login to access subscriber-only resources."
     (Rules 10, 33). Pressing "PDF" opens the Login page with "Subscription
     required to access item. To verify subscription, log in to
     journal."; sign in there as Sam: the PDF opens (Rules 12, 17).
   - **Sam, active**: on "Tidal Patterns", "PDF" shows no padlock; the
     block reads "Online Year", then "Expires:" with Sam's end date, then
     "My Subscriptions" as a link (Rule 33). The journal's address
     followed by "user/subscriptions" opens "My Subscriptions", whose
     "Individual Subscription" part shows "Online Year" with the status
     "Expires:" and the same date (Rule 27; Fields, "My Subscriptions").
   - **Lena, non-expiring**: Lena signs in and presses "Tidal
     Patterns"'s "PDF": the PDF opens (Rule 17). The block reads "Lifetime", then "Non-expiring",
     and "My Subscriptions" gives "Non-expiring" as the status (Rules 27,
     33).
   - **Eve, expired**: Eve signs in and opens "Tidal Patterns": "PDF"
     shows the padlock, and pressing it opens the "Subscriptions" page (Rules 12, 17, 23). The
     block reads "Online Year", then "Expired:" with her end date, and
     "My Subscriptions" gives "Expired:" with the same date (Rules 27,
     33).
   - **Nova, none**: Nova signs in and opens "Tidal Patterns": "PDF"
     shows the padlock, and pressing it opens the "Subscriptions" page (Rule 12). The block reads "A
     subscription is required to access some resources." with "Learn
     More", which opens the "Subscriptions" page too (Rule 33).
   - **Control**: on the issue's page that "Current" opens, "Tidal
     Patterns"'s "PDF" shows the padlock for the visitor, Eve and Nova,
     and no padlock for Sam and Lena (Rule 10). <sup>s0</sup>

3. **Reading roles, the article's Author and the open pages**

   Given: a Section Editor (assigned to no submission), a Copyeditor, a
   Subscription Manager, the Author of "Tidal Patterns" and a Reader,
   none with a subscription, and a visitor signed out, on a scratch
   journal that requires subscriptions (payments not set up, the
   install default), with the published, current issue "Vol. 1 No. 1
   (2026)" (its "Access status" "Subscription", its "Full Issue" galley
   "PDF") holding "Tidal Patterns" with the galley "PDF".

   - **The open pages**: each of them, the visitor included, opens the
     issue's page with "Current", then "Archives", then "Tidal Patterns"
     with its title: every page opens (Actors row 4; Rule 8).
   - **The Section Editor, the Copyeditor and the Subscription
     Manager**: each presses "Tidal Patterns"'s "PDF": the PDF opens;
     each presses the issue's "Full Issue" "PDF": it opens too (Rule
     11a). On the issue's page the links still show them the padlock
     ⚠ [A7](#a7).
   - **The article's Author**: presses "Tidal Patterns"'s "PDF": the PDF
     opens (Rule 11a).
   - **Control**: the Reader presses "Tidal Patterns"'s "PDF": the PDF
     does not open (where the Reader lands instead is ⚠ [A5](#a5)), and
     the visitor's "PDF" opens the Login page (Rule 12). <sup>s0</sup>

4. **Who opens the "Payments" page; the Subscription Manager signing in**

   Given: Journal Manager, a Subscription Manager, a Section Editor and a
   Reader, and a visitor signed out, on a scratch journal that requires
   subscriptions and has payments set up, with the institutional
   subscription type "Campus Year" and no institution.

   - **The Journal Manager**: the side menu's "Payments" opens a page
     headed "Subscriptions" with six tabs, left to right "Individual
     Subscriptions", "Institutional Subscriptions", "Subscription Types",
     "Subscription Policies", "Payment Types" and "Payments", open on
     "Individual Subscriptions", whose list reads "No Items" (Actors row
     1; Fields, the "Payments" page and the subscription lists).
   - **The Subscription Manager signs in**: the page the browser lands
     on is ⚠ [→ My Submissions A7](U22-my-submissions.md#a7), so go on
     from its user menu, which offers "Dashboard": press it, and the
     Profile page opens. The journal's address followed by
     "dashboard/editorial" opens the access-denied page "The current role
     does not have access to this operation.", which has no side menu
     (Actors row 9).
   - **The Subscription Manager at the address**: the "Payments" page's
     address, the journal's address followed by "payments", opens the
     page with the same six tabs. Its side menu holds "Payments" and one
     other entry, "Institutions", which refuses the role ⚠ [A16](#a16)
     (Actors rows 1, 9).
   - **No institution yet**: the Subscription Manager opens
     "Institutional Subscriptions" and presses "Create New
     Subscription": the window shows "An institution must be created
     before new subscriptions can be made." as soon as it opens (Rule
     19). Close the window.
   - **The Section Editor and the Reader**: the "Payments" page's address
     opens the access-denied page for each (Actors row 1).
   - **Signed out**: the "Payments" page's address opens the Login page
     (Actors row 1).
   - **Control**: the Subscription Manager's "Subscription Types" tab
     lists "Campus Year" with "Institutional" under "Subscriptions"
     (Actors row 1; Fields, the "Subscription Types" tab). <sup>s0</sup>

5. **Subscription types: created, edited and deleted**

   Given: Journal Manager and two Readers, Sam (an active "Old Rate"
   subscription) and Tess (an active "Other Rate" subscription), on a
   scratch journal that requires subscriptions, with the individual
   types "Old Rate" and "Other Rate" (12 months each), and the published,
   current issue "Vol. 1 No. 1 (2026)" (its "Access status"
   "Subscription") holding "Tidal Patterns" with the galley "PDF".

   - **An empty window**: at the journal's address followed by "payments",
     on "Subscription Types" press
     "Create New Subscription Type": neither "Individual (users are
     validated via login)" nor "Institutional (users are validated via
     domain or IP address)" is ticked (Fields, the subscription type
     window). Press "Save": "This field is required." shows under "Name
     of Type" (Rule 15).
   - **A cost that is not a number**: type Online Year in "Name of
     Type", choose the US dollar in "Currency", type forty in "Cost",
     choose "Online" in "Format", type 12 in "Duration" and press "Save":
     the window stays open, nothing is marked under "Cost", and a notice
     reads "The cost must be a positive, numeric value." (Rule 15).
   - **A duration that is not a number**: replace forty with 40 and 12
     with a, and press "Save": the notice reads "The duration must be a
     positive, numeric value." (Rule 15).
   - **Saved**: replace a with 12 and press "Save", neither kind ticked:
     the window closes, "Your changes have been saved." shows, and the
     list ends with "Online Year", "Individual", "1 year", "40.00 (USD)"
     (Rules 14, 15; Fields, the "Subscription Types" tab).
   - **Non-expiring**: create Lifetime the same way, with 300 in "Cost"
     and "Duration" left empty: its row reads "Non-expiring" (Rule 14).
   - **"Edit"**: "Online Year"'s arrow › "Edit": the window opens with
     the "Individual" and "Institutional" choices greyed (Rule 15). Close
     it.
   - **Institutional and membership**: press "Create New Subscription
     Type" and tick "Institutional (users are validated via domain or IP
     address)": "Subscriptions require membership information (e.g. of an
     association, organization, consortium, etc.)" greys (Rule 15;
     Fields, the subscription type window).
   - **An unsaved change**: type Draft in "Name of Type" and press the
     window's "Close": it asks "The data on this form has changed. Do you
     wish to continue without saving?"; press "OK": the window closes, and
     the list holds no "Draft" (Fields, the "Payments" page).
   - **Deleting a type**: Sam signs in and presses "Tidal Patterns"'s
     "PDF": the PDF opens.
     The Journal Manager presses "Old Rate"'s arrow › "Delete": it asks
     "Warning! All subscriptions with this subscription type will also be
     deleted. Are you sure you want to continue and delete this
     subscription type?"; press "OK": "Old Rate" leaves the list, and
     "Individual Subscriptions" no longer lists Sam. Sam reloads "Tidal
     Patterns": "PDF" shows the padlock (Rule 16).
   - **Control**: Tess, whose "Other Rate" was not deleted, still opens
     "Tidal Patterns"'s "PDF" (Rules 16, 17). <sup>s0</sup>

6. **An individual subscription by hand: refused, saved, renewed and
   deleted**

   Given: Journal Manager and two Readers, Nova (no subscription) and
   Sam (an active "Lifetime" subscription), on a scratch journal that
   requires subscriptions, whose subscription contact on "Subscription
   Policies" is "Subscriptions Desk" at desk@mail.test, with the
   individual types "Online Year" (12 months) and "Lifetime"
   (non-expiring), and the published, current issue "Vol. 1 No. 1
   (2026)" (its "Access status" "Subscription") holding "Tidal Patterns"
   with the galley "PDF".

   - **The window's required marks**: at the journal's address followed by
     "payments", on "Individual Subscriptions" press "Create New
     Subscription": "Subscription type" and "Status" carry the required
     mark; "Locate a User", "Start date", "End date" and "Membership"
     carry none (Fields, the subscription window).
   - **No user**: choose "Online Year" in "Subscription type" and press
     "Save": the window stays open with "A user is required." (Rule 19).
   - **No dates**: choose Nova in "Locate a User", "Active" in "Status",
     and press "Save": "A subscription start date is required.", and the
     same for the end date (Rule 19).
   - **A user who has one**: choose Sam instead. "Start date" and "End
     date" now show today's date, which the window does not send
     ⚠ [A28](#a28), so type yesterday's date in "Start date" and then
     today's date, type the same day next year in "End date", and press
     "Save": "This user already has a subscription for this journal."
     (Rule 19).
   - **Saved, with the email**: choose Nova, type yesterday's date in
     "Start date" and then today's date again, type INV-1 in "Reference
     Number", tick "Send the user an email with their username and
     subscription details." and press "Save": the window closes, "Your
     changes have been saved." shows, and the list gains Nova's row: her
     full name, her email, "Online Year", "Active", the two dates and
     "INV-1" (Rule 19; Fields, the subscription lists).
   - **The email**: the mail catcher holds for Nova an email from
     Subscriptions Desk at desk@mail.test, subject "Subscription
     Notification", naming the journal, "Online Year" and Nova's username
     (Side effects).
   - **At once**: Nova signs in and presses "Tidal Patterns"'s "PDF": the
     PDF opens (Rules 17, 19).
   - **An unsaved change**: Nova's row's arrow › "Edit": the window opens
     on Nova, filled in, with the email box unticked (Fields, the
     subscription window). Replace INV-1 with INV-2 and press the window's
     "Close": it asks "The data on this form has changed. Do you wish to
     continue without saving?"; press "OK": the row still reads "INV-1"
     (Fields, the "Payments" page).
   - **"Renew"**: Nova's row's arrow › "Renew" asks "Are you sure you want
     to renew this subscription?"; press "OK": "End" now reads the same
     day two years from today, and "Status" still reads "Active" (Rule
     20).
   - **Non-expiring**: Sam's row shows empty "Start" and "End", and its
     arrow offers "Edit" and "Delete" but no "Renew" (Rule 20; Fields,
     the subscription lists).
   - **"Delete"**: Nova's row's arrow › "Delete" asks "Are you sure you
     wish to delete this subscription?"; press "OK": the row is gone.
     Nova reloads "Tidal Patterns": "PDF" shows the padlock (Rule 21).
   - **Control**: the mail catcher holds for Nova that one "Subscription
     Notification" and nothing else: the refusals, "Renew" and "Delete"
     sent nothing (Side effects). <sup>s0</sup>

7. **An institutional subscription covers a visitor's address**

   Given: Journal Manager, the Reader Nova, and a visitor signed out in
   a second browser, on a scratch journal that requires subscriptions and
   has the "Subscription Block" placed in the sidebar, with the
   institutional type "Campus Year" (12 months, "Online") and no
   individual type, the institutions "Harbour Library", whose IP ranges
   cover the visitor's address, and "Dock Library", with no IP range,
   and the published, current issue "Vol. 1 No. 1 (2026)" (its "Access
   status" "Subscription") holding "Tidal Patterns" with the galley
   "PDF".

   - **Before**: the visitor opens "Tidal Patterns" from "Current":
     "PDF" shows the padlock, and the block reads "Login to access
     subscriber-only resources." (Rules 10, 33).
   - **No individual type**: the Journal Manager opens the journal's
     address followed by "payments", then "Individual Subscriptions", and
     presses "Create New Subscription":
     the window shows "A subscription type must be created before new
     subscriptions can be made." as soon as it opens (Rule 19). Close
     it.
   - **The institutional window**: on "Institutional Subscriptions" press
     "Create New Subscription": the window holds "Locate a User",
     "Subscription type" offering "Campus Year", "Status", "Start date"
     and "End date", "Institution" offering "Harbour Library" and "Dock
     Library", "Mailing address", "Domain" under "If a domain is entered
     here, IP ranges are optional. Valid values are domain names (e.g.
     lib.sfu.ca).", "Reference Number", "Notes" and the email box, and no
     "Membership". Only "Subscription type", "Status" and "Institution"
     carry the required mark (Fields, the subscription window).
   - **No domain and no IP range**: choose Nova in "Locate a User",
     "Campus Year" in "Subscription type", "Active" in "Status" and "Dock
     Library" in "Institution", type today's date in "Start date" and the
     same day next year in "End date", and press "Save": the window stays
     open, and under "Domain" stands "The selected subscription type
     requires a domain and/or an IP range for subscription
     authentication." (Rule 19).
   - **A malformed domain**: type not a domain in "Domain" and press
     "Save": the window stays open, and a notice on the page (on a tall
     browser window, a message at the window's top) reads "Please enter a
     valid domain." (Rule 19).
   - **Saved**: empty "Domain", choose "Harbour Library" and press
     "Save": the window closes, "Your changes have been saved." shows,
     and the list reads "Harbour Library", "Campus Year", "Active" and
     the two dates (Rule 19; Fields, the subscription lists).
   - **Searching by the subscription's user**: on "Institutional
     Subscriptions", under "Search", choose "Given Name" and "contains",
     type Nova and press "Search": "Harbour Library" is listed, though no
     column of the list shows Nova. Replace Nova with Selma, a name no
     user of the journal has, and press "Search": the list reads "No
     Items". Empty the text box and press "Search": "Harbour Library" is
     listed again (Rule 22; Fields, the subscription lists).
   - **The visitor, still signed out**: reloads "Tidal Patterns": "PDF"
     shows no padlock and opens the PDF; the block reads "Access
     provided by: Harbour Library" and "Accessed from:" with the
     visitor's address (Rules 11, 18, 33).
   - **Control**: the Journal Manager edits the row, chooses "Needs
     Information" in "Status" and presses "Save". The visitor reloads
     "Tidal Patterns": "PDF" shows the padlock again, and the block reads
     "Login to access subscriber-only resources." (Rules 18, 33).
     <sup>s0</sup>

8. **The "Subscriptions" page and the subscription policies**

   Given: Journal Manager, a Reader, and a visitor signed out in a
   second browser, on a scratch journal that requires subscriptions, has
   payments set up with "Manual Fee Payment" and has never saved
   "Subscription Policies", with the individual type "Online Year"
   (described as "A year of online reading."), the hidden individual
   type "Staff Rate" and the institutional type "Campus Year".

   - **The policies refused**: the Journal Manager opens "Payments" ›
     "Subscription Policies" and presses "Save": "This field is
     required." shows under "Name", "Email" (on some installs "Email
     address" ⚠ [→ Contributors & affiliations
     A19](U41-contributors-and-affiliations.md#a19)) and "Mailing
     Address", and nothing is saved (Rule 24; Fields, the "Subscription
     Policies" tab).
   - **A malformed email**: type Subscriptions Desk in "Name", desk@ in
     "Email" and 1 Harbour Road in "Mailing Address", and press "Save":
     "Please enter a valid email address." shows under "Email" (Fields,
     the "Subscription Policies" tab).
   - **Saved**: replace desk@ with desk@mail.test, type +1 555 0100 in
     "Phone" and Subscriptions renew each January. in "Subscription
     Information", and press "Save": "Your changes have been saved."
     (Rule 24). The four "Online Payment Notifications" boxes can be
     ticked (Rule 25).
   - **The visitor's "Subscriptions" page**: the visitor opens the
     journal's address followed by "about/subscriptions": the breadcrumb
     "Home / Subscriptions", the heading "Subscriptions", "Subscriptions
     renew each January.", then "Subscriptions Contact" with
     "Subscriptions Desk", "1 Harbour Road", "Phone" with +1 555 0100 and
     desk@mail.test as a link (Rule 26; Fields, the "Subscriptions"
     page).
   - **The types listed**: under "Individual Subscriptions", the line
     "Individual subscriptions require login to access subscription
     content." and a table "Name", "Format", "Duration", "Cost" listing
     "Online Year" with "A year of online reading." under it, and no
     "Staff Rate"; under "Institutional Subscriptions", "Institutional
     subscriptions do not require login. The user's domain and/or IP
     address is used to provide access to subscription content." and
     "Campus Year". The visitor is offered no "Purchase New
     Subscription" (Rules 16a, 26; Fields, the "Subscriptions" page).
   - **The Reader**: signed in, the same page offers "Purchase New
     Subscription" under each table (Fields, the "Subscriptions" page).
   - **The hidden type in the window**: the Journal Manager opens
     "Individual Subscriptions" › "Create New Subscription": "Subscription
     type" offers "Staff Rate" beside "Online Year" (Rule 16a). Close
     the window.
   - **Control**: on scenario 1's journal, whose payments are not set
     up, the journal's address followed by "about/subscriptions" leads
     to the journal's home page (Rule 26). <sup>s0</sup>

9. **A reader buys an individual subscription**

   Given: Journal Manager and the Reader Nova (no subscription), on a
   scratch journal that requires subscriptions, has payments set up with
   "Manual Fee Payment" and the payment instructions "Pay by bank
   transfer." and has the "Subscription Block" placed in the sidebar,
   with the individual type "Online Year" (12 months, 40 USD) and the
   published, current issue "Vol. 1 No. 1 (2026)" (its "Access status"
   "Subscription") holding "Tidal Patterns" with the galley "PDF".

   - **"My Subscriptions"**: Nova opens the journal's address followed
     by "user/subscriptions": the heading "My Subscriptions", then
     "Subscription Status", a table "Status" / "Description" explaining
     "Needs Information", "Needs Approval", "Awaiting Manual Payment" and
     "Awaiting Online Payment", then "Individual Subscription" with
     "Purchase New Subscription" (Rule 27; Fields, "My Subscriptions").
   - **The purchase page**: press "Purchase New Subscription": the
     browser tab reads "Purchase Individual Subscription", and the page
     shows no heading; its box "Purchase Subscription" holds "Subscription
     Type", offering "Online Year", and "Membership". Choose "Online
     Year" and press "Save" (Rule 28; Fields, the purchase pages).
   - **The payment page**: the "Manual Fee Payment" page shows the item
     "Subscription Fee (Online Year)", the fee of 40, "Pay by bank
     transfer." and "Send notification of payment" (Rules 28, 30).
   - **Awaiting payment**: Nova's "My Subscriptions" now shows "Online
     Year" with the status "Awaiting Manual Payment" and no button
     (Rules 27, 31); the "Subscription" block on the other pages reads
     otherwise ⚠ [A13](#a13). "Tidal Patterns"'s "PDF" still shows the
     padlock (Rule 17).
   - **The manager's list**: the Journal Manager opens "Payments" ›
     "Individual Subscriptions": Nova's row reads "Online Year",
     "Awaiting Manual Payment", and today's date under both "Start" and
     "End" (Rule 28). Its arrow › "Edit": choose "Active" in "Status",
     type the same day next year in "End date" and press "Save" (Rule
     30).
   - **Active**: Nova reloads "My Subscriptions": the status reads
     "Expires:" with that date, and the row offers "Renew" and
     "Purchase" (the latter takes access away when saved ⚠ [A10](#a10))
     (Rules 27, 31). "Tidal Patterns"'s "PDF" opens, and the block reads
     "Online Year", then "Expires:" with the same date (Rules 17, 33).
   - **Control**: the mail catcher holds no email to Nova: neither the
     purchase nor the Journal Manager's edit sent one (Side effects).
     <sup>s0</sup>

10. **A reader buys an institutional subscription**

    Given: Journal Manager and the Reader Nova, on a scratch journal
    that requires subscriptions and has payments set up with "Manual Fee
    Payment", with the institutional type "Campus Year" ("Online", 12
    months, 400 USD) and no institution.

    - **"My Subscriptions"**: Nova opens the journal's address followed
      by "user/subscriptions": under "Institutional Subscriptions",
      "Purchase New Subscription" (Fields, "My Subscriptions").
    - **The purchase page**: press it: the page is headed "Purchase
      Institutional Subscription"; its box "Purchase Subscription" holds
      "Subscription Type", arriving with "Campus Year" chosen,
      "Membership", "Institution name" and "Mailing address", then
      "Domain" and "IP ranges", then "Continue" and "Cancel" (Rule 29;
      Fields, the purchase pages).
    - **"Cancel"**: type Harbour Library in "Institution name" and press
      "Cancel": "My Subscriptions" is back (Rule 29).
    - **Refused, empty**: press "Purchase New Subscription" again, then
      "Continue" as the page arrives: the top of the page reads "An
      institution name is required." and "The selected subscription type
      requires a domain and/or an IP range for subscription
      authentication." (Rule 29).
    - **A malformed range**: type Harbour Library in "Institution name"
      and 999.1.1.1 in "IP ranges", and press "Continue": "Please enter
      a valid IP range." (Rule 29).
    - **A malformed domain**: replace 999.1.1.1 with 142.58.103.1, type
      not a domain in "Domain" and press "Continue": "Please enter a
      valid domain." (Rule 29).
    - **Accepted**: empty "Domain" and press "Continue": the "Manual Fee
      Payment" page shows "Subscription Fee (Campus Year)" and the fee of
      400 (Rules 28, 29, 30).
    - **Nova's page**: "My Subscriptions" lists under "Institutional
      Subscriptions" the row "Campus Year", "Harbour Library", "Awaiting
      Manual Payment" (Rule 27; Fields, "My Subscriptions").
    - **The manager's side**: the Journal Manager's "Payments" ›
      "Institutional Subscriptions" lists "Harbour Library", "Campus
      Year", "Awaiting Manual Payment" (Rule 29). The side menu's
      "Institutions" lists "Harbour Library" (Side effects).
    - **Control**: "Institutions" lists "Harbour Library" once: the
      cancelled page added no institution (Side effects; Rule 29).
      <sup>s0</sup>

11. **"Partial expiry"**

    Given: Journal Manager and two Readers, Eve (an "Online Year"
    subscription from 2025-01-01 to 30 days before today, "Active") and
    Sam (an active "Online Year" subscription whose dates hold today),
    on a scratch journal that requires subscriptions, whose
    "Subscription Policies" hold the contact "Subscriptions Desk"
    (desk@mail.test, 1 Harbour Road) and "Partial expiry", with the
    published, current issue "Vol. 1 No. 1 (2025)", dated 2025-03-01,
    whose "Full Issue" galley is "PDF", holding "Tidal Patterns",
    published today, and "Coastal Winds", whose own publication date is
    2024-11-15, each with the galley "PDF".

    - **Partial expiry**: Eve signs in and opens the issue with
      "Current": its "Full Issue" "PDF" opens, since the issue was
      published before her end date (the link shows the padlock all the
      same ⚠ [A7](#a7)); on "Tidal Patterns"'s page, "PDF" does not open,
      since the article's own publication date is today (Rule 23).
    - **Older than the subscription**: on "Coastal Winds"'s page, "PDF"
      opens, though the article came out before Eve's subscription began
      (Rule 23).
    - **Full expiry**: the Journal Manager opens the journal's address
      followed by "payments", then "Subscription Policies", selects
      "Full expiry" and presses "Save":
      "Your changes have been saved." (Rule 24). Eve presses the "Full
      Issue" "PDF" and "Coastal Winds"'s "PDF" again: neither opens (Rule
      23).
    - **Control**: Sam opens both the "Full Issue" "PDF" and "Tidal
      Patterns"'s "PDF" after the change (Rule 17). <sup>s0</sup>

12. **Open access by date, by switch and by article; the open-access
    email**

    Given: Journal Manager, three Readers and a visitor signed out in a
    second browser: Rhea, who has never changed the row "An issue has been
    made open access." of Profile › "Notifications"; Kit, who has "Enable
    these types of notifications." unticked under it; and Olga, who has
    "Do not send me an email for these types of notifications." ticked
    under it; on a scratch journal that requires subscriptions,
    whose "Subscription Policies" hold the contact "Subscriptions Desk"
    (desk@mail.test, 1 Harbour Road), with three published issues: "Vol.
    1 No. 1 (2026)", "Access status" "Subscription" and "Open access date"
    today, holding "Tidal Patterns"; "Vol. 1 No. 2 (2026)", "Access
    status" "Open access", holding "Coastal Winds"; and "Vol. 1 No. 3
    (2026)", "Access status" "Subscription" with no date, holding "Storm
    Surges", its "Open Access" box ticked, and "Harbour Walls"; each
    article with the galley "PDF".

    - **By date**: the visitor opens "Tidal Patterns" from "Archives":
      "PDF" shows no padlock and opens the PDF (Rule 9). The Journal
      Manager opens the issue's "Access" tab
      ([Issues](U50-issues.md)): it still reads "Subscription", with
      today's date under "Open access date" (Rule 9).
    - **By switch**: the visitor's "Coastal Winds" "PDF" opens (Rule 7).
    - **By article**: the visitor's "Storm Surges" "PDF" opens, while
      "Harbour Walls"'s shows the padlock (Rule 7).
    - **The box**: the Journal Manager opens the journal's address
      followed by "payments", then "Subscription Policies", ticks
      "Registered readers will have the option of
      receiving the table of contents by email when an issue becomes open
      access." and presses "Save": "Your changes have been saved."
      (Settings bullet 11).
    - **The open-access email**: run the site's scheduled tasks, then its
      background jobs: the mail catcher holds for Rhea, and for the
      Journal Manager, one email from the journal's principal contact with
      the subject "Free to read: Vol. 1 No. 1 (2026) of {journal name} is
      now open access", whose body holds the issue's name as a link to its
      page and which ends with the unsubscribe footer of [Notifications
      center & email
      preferences](U05-notifications-center-and-email-preferences.md)
      (Side effects). On a day listed there under "both that day"
      ⚠ [A29](#a29), it holds two for each: read the first.
    - **Turned off**: the mail catcher holds no "Free to read" email for
      Kit, and none for Olga (Settings bullet 14; Side effects).
    - **Control**: no email names "Vol. 1 No. 2 (2026)" or "Vol. 1 No. 3
      (2026)": an issue switched to "Open access" and an article's "Open
      Access" box send nothing (Side effects). <sup>s0</sup>

13. **"Delayed Open Access"**

    Given: Journal Manager and a Reader, on a scratch journal whose
    "Publishing Mode" is "The journal will provide open access to its
    contents." and which has never saved "Delayed Open Access", with the
    published issue "Vol. 1 No. 1 (2026)", holding "Tidal Patterns", and
    the unpublished issue "Vol. 1 No. 2 (2026)", into which "Coastal
    Winds" is scheduled, each article with the galley "PDF".

    - **The list**: the Journal Manager opens Settings › Distribution ›
      "Access" and selects "The journal will require subscriptions to
      access some or all of its contents.": "Delayed Open Access" shows,
      an empty box ⚠ [A17](#a17). Choose "6 Months" and press "Save":
      "Saved" (Rules 3, 5, 6).
    - **Published under it**: the Journal Manager publishes "Vol. 1 No.
      2 (2026)" with "Publish Issue" ([Issues](U50-issues.md)): its
      "Access" tab reads "Subscription", with "Open access date" six
      months from today, or a day or more later when that month has no
      such day ⚠ [A38](#a38) (Rule 6).
    - **The reader side**: the Reader opens "Coastal Winds" from
      "Archives": its "PDF" shows the padlock (Rules 6, 7).
    - **The issue from before the change**: "Vol. 1 No. 1 (2026)",
      created while the journal published openly, has an "Access" tab
      now, which reads "Open access"; its "Table of Contents" tab shows no
      "Open Access" column, while "Vol. 1 No. 2 (2026)"'s shows one (Rules
      3, 7).
    - **Control**: the Reader's "Tidal Patterns" "PDF" opens: the issue
      published before keeps its access (Rules 3, 6). <sup>s0</sup>

14. **A "Purchase Article" fee, and "Only Restrict Access to PDF…"**

    Given: Journal Manager, a Reader, and a visitor signed out in a
    second browser, on a scratch journal that requires subscriptions and
    has payments set up with "Manual Fee Payment" and a "Purchase
    Article" fee of 5 USD, with the published, current issue "Vol. 1 No.
    1 (2026)" (its "Access status" "Subscription") holding "Tidal
    Patterns" with the galleys "PDF" and "HTML".

    - **The price on the link**: the visitor opens "Tidal Patterns" from
      "Current": "PDF" and "HTML" each show the padlock, their labels
      followed by "(USD 5)", and a screen reader hears "Requires
      Subscription or Fee" before each label (Rule 10; Settings bullet
      5).
    - **Signed out**: the visitor presses "PDF": the Login page opens
      with "Subscription or article purchase required to access item. To
      verify subscription, access previous purchase, or purchase article,
      log in to journal." (Rule 12).
    - **Signed in**: the Reader presses "PDF": the "Manual Fee Payment"
      page opens for a "Purchase Article Fee" of 5 (Rules 12, 30); paying
      it this way never opens the article ⚠ [A6](#a6).
    - **Only PDF restricted**: the Journal Manager opens "Payments" ›
      "Payment Types", ticks "Only Restrict Access to PDF version of issues
      and articles" and presses "Save". The visitor reloads "Tidal
      Patterns": "PDF" still shows the padlock, "HTML" shows none, and
      pressing "HTML" opens it (Rule 10; Settings bullet 6).
    - **Control**: the visitor's "PDF" still opens the Login page with
      the same message (Rule 12). <sup>s0</sup>

15. **Registered readers only, on a journal that requires subscriptions**

    Given: a Reader, signed out, on a scratch journal that requires
    subscriptions and has "Users must be registered and log in to view
    open access content." ticked, with the published, current issue
    "Vol. 1 No. 1 (2026)" (its "Access status" "Subscription") holding
    "Tidal Patterns" and "Open Waters", its "Open Access" box ticked,
    each with the galley "PDF".

    - **Signed out**: press "Current", then "Open Waters": the article's
      page opens; press its "PDF": the Login page opens, with no message.
      "Tidal Patterns"'s "PDF" opens the Login page too, also without the
      message "Subscription required to access item. To verify
      subscription, log in to journal." that scenario 1's visitor gets
      (Rules 12, 13).
    - **Signed in**: sign in as the Reader, open "Open Waters" and press
      "PDF": the PDF opens (Rules 7, 13).
    - **Control**: the Reader's "Tidal Patterns" "PDF" shows the padlock
      (Rules 7, 10). <sup>s0</sup>

16. **No subscriptions on a press or a preprint server** {OMP OPS}

    Given: Press Manager (Preprint Server Manager), and a visitor signed
    out, on the seeded press (the seeded preprint server).

    - **The press's Distribution**: on OMP, Settings › Distribution has
      no "Access" tab (Purpose, the absence paragraph).
    - **The server's "Access" tab**: on OPS, Settings › Distribution ›
      "Access" holds "Posting Mode", with the choices "The server will
      provide open access to its contents." and "OPS will not be used to
      post the server's contents online.", and "Enable OAI", and nothing
      more; a choice saved there is not kept ⚠ [OPS1](#ops1) (Purpose,
      the absence paragraph).
    - **No Subscription Manager**: Settings › Users & Roles › "Roles"
      lists no "Subscription Manager" (Purpose, the absence paragraph).
    - **No "Subscriptions" page**: the visitor opens the press's (the
      server's) address followed by "about/subscriptions", then by
      "user/subscriptions": neither opens a "Subscriptions" or "My
      Subscriptions" page (Purpose, the absence paragraph).
    - **Control**: on the seeded journal, the Journal Manager's Settings
      › Distribution › "Access" holds "Publishing Mode" with its three
      choices, and "Roles" lists "Subscription Manager"; the same two
      addresses opened the "Subscriptions" page for scenario 8's visitor
      and "My Subscriptions" for scenario 9's Reader (Actors intro;
      Fields, the "Access" tab, the "Subscriptions" page and "My
      Subscriptions"). <sup>s0</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - fees, or "Only Restrict Access to PDF version of issues and
    articles", saved while payments are not set up (Rules 10, 12;
    Settings bullets 5, 6)
  - an unsaved "Publishing Mode" choice brought back by the browser's
    Back button (Rule 5)
- **Nothing new to test**:
  - a "Duration" of 0, which reads "Non-expiring" as an empty one does,
    or with a fraction (Rules 14, 15)
  - subscriptions set to "Needs Information", "Needs Approval" or
    "Other, See Notes", which open nothing and read "Inactive" on "My
    Subscriptions" (Rules 17, 27)
  - "Renew" on "My Subscriptions" (Rule 31)
  - searching the subscription lists by "Family Name", "Username" or
    "Email", with "is", or on "Individual Subscriptions": the search
    scenario 7 makes by "Given Name" (Rule 22)
  - a "Start date" still to come (Rule 17)
  - "Awaiting Online Payment" and its "Purchase" button (Rules 27, 31)
  - a "Print" type, which opens nothing (Rule 17)
  - the "Purchase Issue" fee on a "Full Issue" galley (Settings bullet
    5; Rules 10, 12)
  - the purchase pages' addresses on a journal with no subscription
    type (Rule 32)
  - the Editor, the Production Editor and a Site Administrator with a
    role in the journal on the "Payments" page, offered what the Journal
    Manager of scenarios 4 to 10 is (Actors row 1)
- **Register carries it**:
  - A1 ("Publishing Mode" showing no choice on a journal that never
    saved one; Rule 1)
  - A4 (the email-box refusal pointing to "the journal Setup"; Rule 19)
  - A5 (a signed-in reader sent to the home page from a locked galley
    while payments are not set up; Rule 12; scenario 3 passes it)
  - A6 (an article or issue bought with the manual method never
    opening; Rule 30; scenario 14 passes it)
  - A7 (the issue's page locking galleys the reader can open; Rule 11;
    scenarios 3 and 11 pass it)
  - A8, A27 and A50 (the expiry reminders, whose task stops with an
    error after few emails or none; Side effects; Settings bullet 9)
  - A9 (the individual purchase page refusing a missing membership
    without a word; Rule 28)
  - A10 and A25 ("Purchase" on an active subscription, individual or
    institutional; Rule 31; scenario 9 passes it)
  - A11 (every institutional purchase adding an institution; Rule 29)
  - A12 (the purchase pages and "Renew" with nobody signed in; Rule 32)
  - A13 (the block reading "Expired: {today}" for a subscription
    awaiting payment; Rule 33; scenario 9 passes it)
  - A14 (non-PDF galleys shown unlocked under "Only Restrict Access to
    PDF…" and refused while no fee is set; Rule 10)
  - A15 ("1 Months" and "1 Weeks"; Fields)
  - A16 (the Subscription Manager offered "Institutions" and refused it;
    Actors row 9; scenario 4 passes it)
  - A17 ("Delayed Open Access" arriving as an empty box; Settings bullet
    2; scenario 13 passes it)
  - A18 (a restricted article's additional file with no padlock, and
    with no price while a "Purchase Article" fee is set; Rule 10)
  - A19 (a fee on the locked link while payments are off; Rule 10)
  - A20 (a purchase named, and a "Full Issue" asking for an issue fee of
    no amount, while only an "Association Membership" fee is set; Rule
    12; Settings bullet 7)
  - A21 (a "Start date" after the "End date" saved; Rule 19)
  - A22 (the six search fields that narrow nothing; Rule 22)
  - A23 ("Purchase New Subscription" on a journal that does not require
    subscriptions; Rule 26)
  - A24 ("View Available Subscription Types" and "Learn More" while
    payments are not set up; Rules 27, 33)
  - A26 (the block for a subscription set to "Needs Approval", "Needs
    Information" or "Other, See Notes", not begun, or of a "Print" type;
    Rule 33)
  - A28 (a date box showing today's date after a refused "Save", which
    the window does not send; Rule 19; scenario 6 passes it)
  - A29 (the open-access email sent twice for an issue opening on
    certain days; Side effects; scenario 12 passes it)
  - A33 (a paid membership opening nothing; Settings bullet 7)
  - A34 (the deprecation notice written each time "Purchase Individual
    Subscription" is shown for a new subscription; Side effects;
    scenario 9 passes it)
  - A35 (the deprecation notices of "My Subscriptions" and of the
    "Subscription" block; Side effects)
  - A36 (an email that did not leave, with nothing said; Side effects)
  - A37 (a window closed by Escape, or by a press beside it, with the
    caret still in the changed box; Fields, the "Payments" page)
  - A38 and A43 (a date that runs on into the next month, under "Delayed
    Open Access" and "Renew"; Rules 6, 20; scenario 13 passes A38)
  - A39 (what a screen reader hears on a "Full Issue"; Rule 10)
  - A40 (a purchase that stops opening once its fee is removed; Rule 11)
  - A41 (subscriptions of an institutional type that asks for
    membership; Rules 19, 30)
  - A42 (a "Domain" with an ending longer than four letters; Rules 19,
    29)
  - A44 and A45 (an institution under "Partial expiry": a new version of
    an article, and the locks of the table of contents; Rules 11, 23)
  - A46 (the note under the greyed "Online Payment Notifications"; Rule
    25)
  - A47 and A48 ("Purchase" on an active subscription arriving on
    another type; Rule 31)
  - A49 ("Purchase New Subscription" with only hidden types; Rule 32)
  - A51 (an active subscription reading "Expired" on its last day; Rules
    27, 33)
  - the Subscription Manager landing on the access-denied page after
    signing in (Actors row 9; [My Submissions](U22-my-submissions.md#a7),
    its A7; scenario 4 passes it)
  - an "Email" label that reads "Email address" on some installs (Fields;
    [Contributors &
    affiliations](U41-contributors-and-affiliations.md#a19), its A19;
    scenario 8 passes it)
  - a date typed wrongly in the subscription window (Rule 19; [Article
    landing page &
    reading](U13-article-landing-page-and-reading.md#ojs8), its OJS8)
  - the open-access email withheld by a choice made in another journal
    (Side effects; [Notifications center & email
    preferences](U05-notifications-center-and-email-preferences.md#a23),
    its A23)
  - OPS1 (a preprint server's "Posting Mode" not kept; Purpose;
    scenario 16 passes it)
- **No seed**:
  - a Site Administrator with no role in the journal: refused its
    restricted galleys, with the padlock shown (Actors, the opening
    paragraph; Rule 11a), let in on a journal that is not online (Rule 4),
    and opening the "Payments" page by its address, with no side menu
    (Actors row 1); the test installs give the administrator a manager
    role in every journal
  - an institutional subscription matched by its "Domain" (Rule 18; no
    test install is reached by a domain name)
  - a completed online payment and what follows it: the "Online Payment
    Notifications" emails, the subscription made "Active" or "Needs
    Approval", and the renewal (Settings bullet 10; Side effects)
  - a press whose payments are enabled, whose side menu still offers no
    "Payments" (Purpose, the absence paragraph)
- **Owned by another feature**:
  - an article that cannot be published without an issue (Rule 7;
    *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*,
    scenario 12)
  - setting an issue's "Access status" and "Open access date", and
    ticking an article's "Open Access", on the issue screens (Actors
    row 3; *[Issues](U50-issues.md)*, scenario 8)
  - "Publishing Mode" not online (Settings bullet 1; Rule 4;
    *[Issues](U50-issues.md)*, scenario 9)
  - the manual method's page and its "Send notification of payment"
    email (Rule 30; *Payments & APCs*)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-25 and 2026-12-31),
unreviewed unless an entry notes otherwise; the team settles them on spec
review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A4](#a4) | A manager saving a subscription with its email is told to look in a "journal Setup" that has no such fields | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A7](#a7) | An issue's table of contents shows a padlock on galleys that editors, the article's author or buyer, or a former subscriber under "Partial expiry" can open | 🐞 | low | issues (claude), 2026-12-01 — re-verified |
| [A8](#a8) | Most subscribers get no expiry reminder: the reminder task runs once a month and matches one end date | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A9](#a9) | A reader buying a subscription type that requires membership gets the same page back, unexplained, when "Membership" is empty | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A10](#a10) | A subscriber who presses "Purchase" beside an active subscription loses access before paying | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A11](#a11) | Each institutional subscription a reader buys adds another copy of their institution to the journal's list | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A12](#a12) | A visitor at a purchase page's address, or a reader whose session has ended there, gets an empty page, the server failing | 🐞 | low · crash: server | issues (claude), 2026-10-01 — re-verified |
| [A13](#a13) | The "Subscription" block reads "Expired: {today}" for a subscription awaiting payment | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A14](#a14) | A journal restricting only PDFs shows its HTML galleys unlocked, then refuses them to readers without a subscription | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A15](#a15) | The delayed open access and expiry reminder lists offer "1 Months" and "1 Weeks" | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A16](#a16) | A Subscription Manager's side menu offers "Institutions", and the page refuses them | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A17](#a17) | "Delayed Open Access" shows an empty box instead of "Disabled" until a manager saves a choice | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A18](#a18) | A restricted article's additional file shows a plain file icon instead of a padlock, then refuses the reader | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A19](#a19) | A journal with payments turned off still shows readers a price on its locked galley links | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A20](#a20) | A reader pressing a locked "Full Issue" is asked to pay an issue fee of no amount when only a membership fee is set | 🐞 | low | issues (claude), 2026-12-01 — re-verified |
| [A21](#a21) | A subscription whose end date is before its start date is saved as active and grants no access | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A22](#a22) | Searching the subscription lists by reference number, membership, notes or institution lists every subscription | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A23](#a23) | "Subscriptions" offers "Purchase New Subscription" on an open-access journal, and it leads to the home page | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A24](#a24) | While payments are off, a reader's "Learn More" and "View Available Subscription Types" lead to the home page | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A25](#a25) | A reader reopening their institutional subscription's purchase page finds "IP ranges" reading "Array" | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A26](#a26) | The "Subscription" block reads "Expires: {date}" for an inactive subscription | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A27](#a27) | Subscribers get few expiry reminders or none: the reminder task stops with an error | 🐞 | high · crash: server | issues (claude), 2026-10-01 — re-verified |
| [A28](#a28) | After a refused "Save", a subscription's empty date boxes show today's date, but the form does not submit it | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A29](#a29) | Readers get the "Free to read" email twice for an issue opening on 29 February, on 1, 2 or 3 March, or on 1 May, July, October or December | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A33](#a33) | A reader who has paid the "Association Membership" is refused restricted galleys like any other reader | 🐞 | medium | issues (claude), 2026-11-23 — re-verified |
| [A34](#a34) | Each time "Purchase Individual Subscription" is shown for a new subscription, a PHP deprecation notice is written to the server's log | 🐞 | invisible | — |
| [A35](#a35) | The first opening of "My Subscriptions" after the template cache is emptied writes eleven PHP deprecation notices to the server's log, and each journal's "Subscription" block two | 🐞 | invisible | — |
| [A36](#a36) | With the mail server unreachable, saving a subscription with its email box ticked says it is saved and not that the subscriber got no email | 🐞 | minor | — |
| [A37](#a37) | Escape, or a press beside the window, right after typing closes the subscription and subscription type windows without asking | 🐞 | minor | — |
| [A38](#a38) | An issue published on a month's last days opens up to three days later than "Delayed Open Access" says | 🐞 | minor | — |
| [A39](#a39) | A screen reader hears the article's offer on a "Full Issue" link, not the issue's | 🐞 | minor | — |
| [A41](#a41) | A manager can never save a subscription of an institutional type that asks for membership information, nor make a bought one "Active" | 🐞 | user-visible | — |
| [A42](#a42) | "Domain" refuses a domain name whose ending is longer than four letters, such as "library.museum" | 🐞 | user-visible | — |
| [A43](#a43) | "Renew" on a subscription that ends on a month's last days can set the end up to three days late | 🐞 | minor | — |
| [A45](#a45) | Under "Partial expiry", an issue's table of contents shows an institution's readers open links that are refused, and locked ones that open | 🐞 | minor | — |
| [A46](#a46) | The note under the greyed "Online Payment Notifications" boxes names "Reader Fees", which does not enable them | 🐞 | minor | — |
| [A47](#a47) | "Purchase" beside an active institutional subscription moves it to the journal's first institutional type without a word | 🐞 | user-visible | — |
| [A48](#a48) | "Purchase" beside an active subscription of a hidden type moves it to a public type | 🐞 | minor | — |
| [A50](#a50) | The "Notice of Subscription Expiry" email prints "{$subscriptionType}" instead of the subscription type | 🐞 | user-visible | — |
| [A51](#a51) | An active subscription reads "Expired" on its last day, while its galleys still open | 🐞 | minor | — |
| [OPS1](#ops1) | A preprint server's "Posting Mode" says "Saved" but keeps nothing, so the server goes on posting {OPS} | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A1](#a1) | "Publishing Mode" shows no choice on a new journal, which publishes as open access | ❓ | minor | — |
| [A5](#a5) | Without payments set up, a signed-in reader pressing a locked galley lands on the home page with no word | ❓ | user-visible | — |
| [A6](#a6) | With the manual method, a bought article or issue never opens | ❓ | user-visible | — |
| [A40](#a40) | A reader who bought an article or an issue is refused it once the journal removes the fee | ❓ | user-visible | — |
| [A44](#a44) | Under "Partial expiry", a new version of an article takes it from an institution whose subscription has ended, but not from a former individual subscriber | ❓ | minor | — |
| [A49](#a49) | With only hidden types, "My Subscriptions" still offers a purchase that cannot be made | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — "Publishing Mode" arrives with no choice selected** · ❓ · minor.
On a new journal Settings › Distribution › "Access" shows none of the
three "Publishing Mode" choices selected, while the journal publishes as
open access and hides "Delayed Open Access" as the first choice does. A
Journal Manager cannot tell from the tab how the journal publishes.
Question: should a new journal arrive with "The journal will provide open
access to its contents." selected? Lean: yes; the tab should show what
the journal does. Basis: probe, 2026-09-25. <sup>f-a1</sup>

<a id="a4"></a>
**A4 — A manager saving a subscription with its email is told to look in a "journal Setup" that has no such fields** · 🐞 · low.
A journal manager creates or edits a subscription, individual or
institutional, ticks "Send the user an email with their username and
subscription details." and presses "Save" while the journal has no
subscription contact. The window refuses with "In order to send the user
a notification email, the subscription contact name and email address
must be specified in the journal Setup." No "Setup" screen holds those
fields: they are "Name" and "Email address" under "Subscription Manager"
on the "Subscription Policies" tab of the same "Subscriptions" page. The
refusal itself is right: the subscription is not saved, and nothing else
changes. The manager has to find the fields without help. Any journal
whose subscription contact is still empty gives this refusal when the
box is ticked, and a new journal starts with it empty. Basis: probe,
2026-10-01. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — A locked galley leads home without a word** · ❓ · user-visible.
On a journal that requires subscriptions but has not set up payments (the
install default), a signed-in reader without a subscription who presses a
locked galley is sent towards the "Subscriptions" page, which such a
journal does not offer, and lands on the journal's home page with no
message. The reader is told neither that a subscription is needed nor
whom to ask. Question: should the reader get a page that says a
subscription is required and shows the subscription contact, whatever
the payment settings? Lean: yes; subscriptions sold by hand are the
common case without payments. Basis: probe, 2026-09-25. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — A bought article never opens with the manual method** · ❓ · user-visible.
With "Manual Fee Payment" as the journal's method and a "Purchase
Article" (or "Purchase Issue") fee set, a signed-in reader who presses a
locked galley gets the manual method's page with the fee and "Send
notification of payment". Nothing on any screen lets a manager record
that payment, so the galley stays locked for that reader for good, and
pressing it again only shows the payment page again. Question: should the
manual method offer article and issue purchases at all, or should a
manager be able to mark such a payment as received? Lean: give the
manager a way to record it, as the workflow does for a manual publication
fee. Basis: probe, 2026-09-25. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — An issue's table of contents shows a padlock on galleys that editors, the article's author or buyer, or a former subscriber under "Partial expiry" can open** · 🐞 · low.
On a journal that requires subscriptions, an issue's table of contents,
and the current issue on the journal's home page, show a padlock, and a
screen reader announces "Requires Subscription", on galley links that
some users open when they press them:

- Editorial staff without a subscription (journal managers, editors,
  section editors, assistants such as copyeditors, and subscription
  managers) see every article's and the "Full Issue"'s links locked.
- The author of an article sees that article's links locked.
- A reader who has bought an article sees its links locked, announced
  "Requires Subscription or Fee" and with the price beside them.
- On a journal set to "Partial expiry", a former subscriber keeps access
  to the issues published up to the subscription's end. The table of
  contents still shows those issues' "Full Issue" locked, and an article
  dated up to that day too.

Basis: probe, 2026-12-31. <sup>f-a7</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) adds the article's buyer to the groups (the purchase planted in the database), and saw a former subscriber under "Partial expiry" open what came out before the subscription's start too, where the Summary has "while the subscription ran"; the steps and the cause stand, no class or method the report names is changed (2026-12-31)

<a id="a8"></a>
**A8 — Most subscribers get no expiry reminder: the reminder task runs once a month and matches one end date** · 🐞 · medium.
"Subscription Expiry Reminders" promise each subscriber an email a set
number of months or weeks before and after their subscription ends. The
task that sends them runs once a month, on the 1st, or, where the site's
pages set it off, on the first later day someone opens one. For each
reminder a run looks only for subscriptions ending on one day: the day
it runs, moved by the chosen interval (for a run on 1 October: 1
November for "1 Months" before, 8 October for "1 Weeks" before). A
subscriber whose end date is not one of those days gets no reminder:
with every run on the 1st, 17 end dates out of 365 get the "1 Months"
notice in 2027. Even run daily, the task's date arithmetic never reaches
end dates in December for the reminders before expiry, nor the 31st of a
month for the weeks-before reminder. The task also stops with an error
on the way ([A27](#a27)); the two are best fixed together. Since:
2020-01-30 · Basis: probe, 2026-12-31. <sup>f-a8</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) received the reminders of the one matching day, so the Summary's sentence that the fault does not show today no longer holds, and read that the page-driven timer (`ScheduleTaskRunner::run()`) catches up on a missed 1st and matches end dates to the day it runs; the arithmetic of `sendJournalReminders()` and `executeActions()` stands (2026-12-31)

<a id="a9"></a>
**A9 — A reader buying a subscription type that requires membership gets the same page back, unexplained, when "Membership" is empty** · 🐞 · low.
On "Purchase Individual Subscription", a signed-in reader chooses a
subscription type that requires membership information and presses
"Save" with "Membership" empty. The same page comes back with the type
still chosen, no message and nothing marked, and no subscription is
created. The form's own message, "The selected subscription type
requires membership information.", is never shown. Nothing on the page
says the box is needed: "Membership" carries no required mark and no
hint, and the type's name need not mention membership. The reader gets
through only by guessing that the one empty box is the reason. It needs
a journal that requires subscriptions and has payments set up (Settings
› Distribution › "Payments": "Enable" and a payment method), with an
individual type that requires membership. Basis: probe, 2026-10-01.
<sup>f-a9</sup>

<a id="a10"></a>
**A10 — A subscriber who presses "Purchase" beside an active subscription loses access before paying** · 🐞 · medium.
On "My Subscriptions", a running subscription, individual or
institutional, offers "Purchase" beside "Renew". The page it opens lists
the journal's subscription types, so a reader may press it to change
type or to buy again. Once they submit that page ("Save" on the
individual page, "Continue" on the institutional one), the subscription
becomes "Awaiting Manual Payment", its start and end dates become today,
and the reader's restricted articles lock again. On an institutional
subscription every visitor from the institution's addresses is locked
out, signed in or not. Nothing has been paid, and nothing warns them.
The reader cannot undo it.
Paying online then starts a new period from that day, which cannot be seen on
the test installs, and whatever time was left on the old one is lost.
Basis: probe, 2026-12-31. <sup>f-a10</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) saw a signed-out visitor at the institution's address lose the PDF at the press of "Continue", where the Summary speaks of the reader's own articles; the cause (`execute()` of the two purchase forms) stands (2026-12-31)

<a id="a11"></a>
**A11 — Each institutional subscription a reader buys adds another copy of their institution to the journal's list** · 🐞 · low.
Every "Continue" on "Purchase Institutional Subscription" adds a new
institution to the journal's Institutions list under the name the reader
typed. A second purchase for the same institution, with the same name
and IP ranges, adds a second identical entry. When a reader reopens
their bought subscription with the "Purchase" button on "My
Subscriptions", the subscription moves to yet another new entry, and the
one it used stays on the list, used by nothing. The Journal Manager sees
look-alike entries with nothing to say which subscription uses which,
and tidies them by hand. Basis: probe, 2026-10-01. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — With nobody signed in, the purchase pages and "Renew" fail with an empty page** · 🐞 · low · crash: server.
A signed-out visitor who opens "Purchase Individual Subscription" or
"Purchase Institutional Subscription" by its address (a bookmark, or a
link shared by a colleague) gets an empty page, the server failing,
instead of the Login page. So does a reader whose session has ended
while the page stood open, on pressing "Save" on "Purchase Individual
Subscription" or "Renew" on "My Subscriptions"; nothing is stored. The
membership payment address fails the same way ([Payments &
APCs](U52-payments-and-apcs.md#a9)). Basis: probe, 2026-12-31.
<sup>f-a12</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) saw `UserHandler::payPurchaseSubscription()` and `payRenewSubscription()` fail for a reader whose session had ended, which the report (pkp-e2e#358, shared with Payments & APCs A9) has as read in the code and not driven; no typed address is needed, so its Reach widens (2026-12-31)

<a id="a13"></a>
**A13 — The block reads "Expired" for a subscription awaiting payment** · 🐞 · low.
A reader who has just bought a subscription with the manual method sees,
in the "Subscription" block on the home page and the article pages, the
type's name and "Expired: {today}" (for a non-expiring type,
"Non-expiring"), where "My Subscriptions", and the block on that page,
read "Awaiting Manual Payment". While payments are not set up, the block
on "My Subscriptions" reads "Expired: {today}" too. Basis: probe,
2026-12-31. <sup>f-a13</sup>

<a id="a14"></a>
**A14 — A journal restricting only PDFs shows its HTML galleys unlocked, then refuses them to readers without a subscription** · 🐞 · medium.
A subscription journal with payments enabled ticks "Only Restrict Access
to PDF version of issues and articles" and saves no "Purchase Article",
"Purchase Issue" or "Association Membership" fee. Its restricted issues
then show the non-PDF galleys (HTML, for one) without the padlock, on
the issue's page and the article's page. A reader without a subscription
who presses one is turned away exactly like a PDF: a signed-out visitor
to the Login page, a signed-in reader to the "Subscriptions" page. The
box and the link both say that only PDFs are restricted, so the journal
believes its HTML is open while every reader without a subscription is
refused it. The reader is not told why, and nothing tells the journal's
managers that the HTML is refused. A saved fee opens part of it:
"Purchase Article" the articles' HTML and data files, "Purchase Issue"
the "Full Issue" HTML, each leaving the other shown unlocked and
refused; only "Association Membership" opens both. Basis: probe,
2026-12-31. <sup>f-a14</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) saw each fee open its own half only, where the Summary ends "Saving a fee makes the HTML open" (its Way round has it right); the cause stands (2026-12-31)

<a id="a15"></a>
**A15 — The delayed open access and expiry reminder lists offer "1 Months" and "1 Weeks"** · 🐞 · low.
A journal manager sets how long issues stay subscription-only, or when
subscribers get expiry reminders. In those lists, the first choice after
"Disabled" reads "1 Months" or "1 Weeks". This happens in "Delayed Open
Access" on Settings › Distribution › "Access", and in the four
"Subscription Expiry Reminders" lists on the "Payments" page's
"Subscription Policies" tab. The choice works as intended; only its
wording is wrong. Most translations have the same fault, such as German
"1 Wochen" and Spanish "1 semanas". Basis: probe, 2026-10-01.
<sup>f-a15</sup>

<a id="a16"></a>
**A16 — A Subscription Manager's side menu offers "Institutions", and the page refuses them** · 🐞 · medium.
On a journal with payments enabled, a Subscription Manager who holds no
manager-level role sees "Institutions" in the side menu above
"Payments". Pressing it, or typing its address, shows "The current role
does not have access to this operation.". So the Subscription Manager
can no longer create the first institutional subscription alone. The
"Create New Subscription" window on "Institutional Subscriptions" reads
"An institution must be created before new subscriptions can be made.",
and only a Journal Manager, an Editor or a Production Editor can create
one. Up to 3.3 the Subscription Manager typed the institution's name and
IP ranges into that window. This reaches every subscription journal that
gives someone the Subscription Manager role without one of those three.
Basis: probe, 2026-12-31. <sup>f-a16</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) saw an Editor and a Production Editor open "Institutions" and be offered "Add Institution" too, where the Summary, the Who and the Way round name the Journal Manager alone; the cause stands (2026-12-31)

<a id="a17"></a>
**A17 — "Delayed Open Access" shows an empty box instead of "Disabled" until a manager saves a choice** · 🐞 · low.
On Settings › Distribution › "Access", the "Delayed Open Access" list
shows an empty box instead of "Disabled" on a journal that has never
saved a choice in it. The list appears once "Publishing Mode" is set to
subscriptions. Pressing "Save" with the list untouched shows "Saved",
stores nothing for it, and the box stays empty on every later visit. The
journal behaves as "Disabled", so nothing is published differently. Only
the screen does not say which setting is in force. It concerns
subscription journals whose managers have never saved this list. Every
journal created on OJS 3.2 or later starts that way. Basis: probe,
2026-10-01. <sup>f-a17</sup>

<a id="a18"></a>
**A18 — A restricted article's additional file shows a plain file icon instead of a padlock, then refuses the reader** · 🐞 · low.
On a journal that requires subscriptions, a restricted article's page
shows its main galleys ("PDF") with a padlock in place of the file icon,
so a reader can see what they may not open. A file listed under
"Additional Files" (a data set, a research instrument) keeps its plain
file icon. It is restricted all the same: a visitor who presses it is
sent to the Login page. A signed-in reader without access ends up on the
journal's home page with no message while payments are not set up, on
"Subscriptions" once they are, and on the payment page while "Purchase
Article" is set. The link does not show that price either: "PDF (USD 5)"
stands above a plain "Data". The page's hidden text for screen readers
is right ("Requires Subscription", or "Requires Subscription or Fee",
before the file's name), so only sighted readers are misled. The
journal's theme is the bundled Default Theme, the only theme OJS ships.
Additional files showed the padlock until 2017, when the change that
gave them a list of their own dropped it. Basis: probe, 2026-12-31.
<sup>f-a18</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) saw the supplementary link carry no price while a "Purchase Article" fee is set, and the reader land on "Subscriptions" or the payment page once payments are set up, where the Summary names the home page only (2026-12-31)

<a id="a19"></a>
**A19 — A journal with payments turned off still shows readers a price on its locked galley links** · 🐞 · low.
A journal that requires subscriptions sets "Purchase Article" and
"Purchase Issue" fees while payments are on, then turns payments off.
Its locked galley links keep showing the price: "PDF (USD 5)" on each
article and "PDF (USD 20)" on the "Full Issue", on the issue's page and
on each article's page. Nothing can be bought. A signed-in reader who
presses the link lands on the journal's home page with no message. A
visitor who presses it is sent to the Login page, whose message asks for
a subscription and says nothing of a purchase. The manager can remove
the price by opening the "Payments" page by its address, which still
works with payments off, and emptying the fees. Basis: probe,
2026-10-01. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — A reader pressing a locked "Full Issue" is asked to pay an issue fee of no amount when only a membership fee is set** · 🐞 · low.
On a subscription journal with an "Association Membership" fee and no
"Purchase Issue" fee, a signed-in reader without a subscription who
presses a locked "Full Issue" galley expects the "Subscriptions" page,
where an article galley in the same case leads. Instead they get the
payment method's page for a "Purchase Issue Fee" with no amount (with
the manual method: its payment instructions and "Send notification of
payment").
Pressing "Send notification of payment" tells the journal's contact that
a "Purchase Issue Fee" costing 0 is to be processed. Nothing is charged
or granted, and an article's galley still leads to "Subscriptions".
A signed-out visitor meets the same fault on the Login page, whose
message tells them to "purchase article", or for a "Full Issue" to
"purchase issue", though the journal sells neither. Signed in there,
they land on "Subscriptions" from the article and on the fee of no
amount from the "Full Issue". Basis: probe, 2026-12-31. <sup>f-a20</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) saw the Login page offer a purchase to the signed-out visitor with only a membership fee set, article and "Full Issue" alike, which the report does not have; the same condition, `purchaseArticleEnabled() || membershipEnabled()` (`purchaseIssueEnabled() || membershipEnabled()`), leads to both (2026-12-31)

<a id="a21"></a>
**A21 — A subscription whose end date is before its start date is saved as active and grants no access** · 🐞 · medium.
A journal manager creating or editing a subscription types a "Start
date" that is after the "End date" (the two dates swapped, or a year
mistyped) and presses "Save". The window accepts it with "Your changes
have been saved.", and the list shows the subscription as "Active" with
those dates. A subscription gives access only on days between its start
and end dates, and with the dates swapped there is no such day. Under
"Full expiry" (also what a journal that never chose gets), the
subscriber is therefore refused every restricted article and issue,
exactly like a reader without a subscription, and nobody is told. Under
"Partial expiry" the same subscription opens, from its start date on,
the content published on or before its end date. Basis: probe,
2026-10-01. <sup>f-a21</sup>

<a id="a22"></a>
**A22 — Searching the subscription lists by reference number, membership, notes or institution lists every subscription** · 🐞 · medium.
On the subscription lists under "Payments", a search by some fields
lists every subscription whatever is typed, even text no subscription
holds: - "Individual Subscriptions": 3 of its 7 fields ("Membership",
"Reference Number", "Notes"). - "Institutional Subscriptions": 6 of its
10 fields (the same three, plus "Institution name", "Domain" and "IP
ranges"). Only "Given Name", "Family Name", "Username" and "Email
address" narrow either list. A manager looking a subscriber up by
reference number, or an institution by name, domain or IP address, gets
the whole list back with no message. The open pkp issue covers one of
these symptoms, "Institution name" on 3.4. Basis: probe, 2026-10-01.
<sup>f-a22</sup>

<a id="a23"></a>
**A23 — "Subscriptions" offers "Purchase New Subscription" on an open-access journal, and it leads to the home page** · 🐞 · low.
On a journal that does not require subscriptions (open access, or not
published online) but has payments set up and subscription types, the
"Subscriptions" page lists the types and offers a signed-in reader
"Purchase New Subscription" under each list. Pressing it leads to the
journal's home page with no message. The purchase pages refuse every
journal that does not require subscriptions, so the page offers a
purchase that cannot happen. Readers reach "Subscriptions" there only
through a menu item the journal added itself, or by its address. Basis:
probe, 2026-10-01. <sup>f-a23</sup>

<a id="a24"></a>
**A24 — While payments are off, a reader's "Learn More" and "View Available Subscription Types" lead to the home page** · 🐞 · low.
On a journal that requires subscriptions and has not set up payments
(payments are off on a new journal), a signed-in reader with no
subscription is offered "Learn More" in the sidebar's "Subscription"
block, and "View Available Subscription Types" on "My Subscriptions".
Both lead to the journal's home page with no message. Both links point
to the "Subscriptions" page, which has been closed while payments are
off since 2018; until then they opened it. The proposed fix hides the
two links while the page is closed. Basis: probe, 2026-10-01.
<sup>f-a24</sup>

<a id="a25"></a>
**A25 — A reader reopening their institutional subscription's purchase page finds "IP ranges" reading "Array"** · 🐞 · low.
On "My Subscriptions", "Purchase" beside an active institutional
subscription opens "Purchase Institutional Subscription" with the
institution's name filled in, but with "IP ranges" reading "Array"
instead of the subscription's ranges. Pressing "Continue" without
editing anything is refused with "Please enter a valid IP range.". To
get past it the reader must type the ranges again, or clear the box if
the subscription has only a domain. The journal shows a reader their
ranges nowhere; the manager can read them on the Institutions page.
Basis: probe, 2026-10-01. <sup>f-a25</sup>

<a id="a26"></a>
**A26 — The block shows an inactive subscription as running** · 🐞 · low.
A subscription set to "Needs Approval", "Needs Information" or "Other,
See Notes" shows in the "Subscription" block as the type's name and
"Expires: {date}", or "Non-expiring", on every page, "My Subscriptions"
included, whose own table reads "Inactive" for it; the reader's galleys
are refused. An active subscription that has not begun, or whose type is
"Print", reads "Expires: {date}" in the block too, and its galleys are
refused as well. Basis: probe, 2026-12-31. <sup>f-a26</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) with A13, in the same report (pkp-e2e#387): the block reads "Expires: {date}" also for an active subscription not yet begun and for one of a "Print" type, "Non-expiring" for a non-expiring one in the three statuses, and an awaiting one's dates on "My Subscriptions" too while payments are not set up; none is in the Summary, the cause (`block.tpl`) stands (2026-12-31)

<a id="a27"></a>
**A27 — Subscribers get few expiry reminders or none: the reminder task stops with an error** · 🐞 · high · crash: server.
The scheduled task that sends "Subscription Expiry Reminders" stops with
a server error whenever it reaches a journal that requires subscriptions
and has any reminder set on its "Subscription Policies" tab, with or
without institutional subscriptions. Run by the server's own schedule,
or set off by a page outside any journal, it sends nothing for any
journal of the site. Set off by a page of a journal, it first sends one
reminder, that of the first list set on the tab, to the individual
subscribers of the first such journal; institutional subscribers, the
other lists and the other journals get nothing. So most subscribers, or
all, get no "Notice of Subscription Expiry" before their access ends and
no "Subscription Expired" after it. The error shows only in the
scheduler's output and the server's log; the journal sees its reminders
set and believes they are sent. Basis: probe, 2026-12-31.
<sup>f-a27</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) saw the task set off by a journal's page (`ScheduleTaskRunner`, on in the shipped configuration) send the first set reminder to the first journal's individual subscribers before it stops, so "No reminder goes out from any journal", the title and the Lost bullet hold for the server's schedule only; the stop there is the second fault of `InstitutionalSubscriptionDAO::getByDateEnd()`, the swapped parameters, seen on PostgreSQL only; `getInstitutionNameFetchParameters()` stands (2026-12-31)

<a id="a28"></a>
**A28 — After a refused "Save", a subscription's empty date boxes show today's date, but the form does not submit it** · 🐞 · medium.
A journal manager presses "Save" in "Create New Subscription" before
filling in "Start date" and "End date". The window refuses, as it
should, but from then on both empty date boxes show today's date, which
the form does not submit. The next "Save" is refused again with "A
subscription start date is required." and "A subscription end date is
required." beside boxes that show a date. On the 1st to the 9th of a
month, typing today's date over the one shown does not help either, so a
subscription starting today cannot be saved until the manager types
another day first and then today's date again, or closes the window and
starts over. Any "Save" pressed before both dates are typed leads into
this, since an expiring subscription type requires both. Basis: probe,
2026-10-01. <sup>f-a28</sup>

<a id="a29"></a>
**A29 — Readers get the "Free to read" email twice for an issue opening on 29 February, on 1, 2 or 3 March, or on 1 May, July, October or December** · 🐞 · medium.
On a journal that requires subscriptions and has the open-access email
turned on, every user who keeps "An issue has been made open access." on
should get one "Free to read: {issue} of {journal} is now open access"
email on the day an issue's "Open access date" comes. When that day is 1
May, 1 July, 1 October or 1 December, each of them gets the same email
twice; on 1 March this happens in every year but the one after a leap
year. On 1 March the daily open-access email also goes out for issues
opening on 2 or 3 March (in a leap year, 2 March only), a day or two
early, and again on their day. A reader who follows it finds the issue
still restricted. In a leap year an issue opening on 29 February gets
its email again on 1 March. Since: 2006-04-18 · Basis: probe,
2026-12-31. <sup>f-a29</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS `1838d13871`, two runs) ran the task's own date arithmetic over 2027 to 2030: an issue opening on 3 March of a leap year gets one email, where the Summary has "2 or 3 March" for every year, and the title leaves out 29 February, 2 March and 3 March; the simulated days of `executeActions()` stand (2026-12-31)

<a id="a33"></a>
**A33 — A reader who has paid the "Association Membership" is refused restricted galleys like any other reader** · 🐞 · medium.
On a journal that requires subscriptions and sets an "Association
Membership" fee, a reader who has paid the membership expects to open
its restricted galleys, as members did up to OJS 3.3. Instead they are
refused as before paying: a locked article galley sends them to the
"Subscriptions" page, and a locked "Full Issue" to a payment page for a
"Purchase Issue Fee".
The membership is not kept on the reader's account, and a membership
recorded before the journal upgraded from 3.3 is not read. With "Manual
Fee Payment" nothing records the membership at all.
With PayPal the reader pays and gets nothing (this cannot be seen on the
test installs).
Only a journal using PayPal can take the payment, through an address no
page links to, so few readers reach this; a Journal Manager can give a
member an individual subscription instead.
Basis: probe + walk, 2026-11-23. <sup>f-a33</sup>

<a id="a34"></a>
**A34 — Each time "Purchase Individual Subscription" is shown for a new subscription, a PHP deprecation notice is written to the server's log** · 🐞 · invisible.
Every showing of "Purchase Individual Subscription" through "Purchase
New Subscription", or by its address, a reload and a refused "Save"
included, adds one line to the server's log: "rawurlencode(): Passing
null to parameter #1 ($string) of type string is deprecated". It comes
for Readers and the Journal Manager alike, and on a journal with no
subscription type too. The page shows as usual, and "Save" works.
Opening the page for an existing subscription ("Purchase" on "My
Subscriptions"), and opening "Purchase Institutional Subscription", add
none. The cause: the page builds the address its "Save" sends to from
the subscription it is opened for, and uses the missing one unchecked.
Expected a clean log; observed one notice each time. Basis: probe,
2026-12-31. <sup>f-a34</sup>

<a id="a35"></a>
**A35 — The first opening of "My Subscriptions" after the template cache is emptied writes eleven PHP deprecation notices to the server's log, and each journal's "Subscription" block two** · 🐞 · invisible.
A signed-in reader opens "My Subscriptions" for the first time after a
Site Administrator pressed "Delete Template Cache" on Administration.
The page shows as usual, but the server's log gains eleven lines "Using
unregistered static method "…" in a template is deprecated and will be
removed in a future release.", one for each place the page tests a
subscription's status. Later openings write none, on that journal or any
other, a new one included. The first page of each journal that shows the
"Subscription" block writes two lines of the same kind, and does so
again after "Delete Template Cache". Expected a clean log; observed
eleven notices, and two for each journal. The notices announce that a
later release of the template library drops what the page relies on.
Site Settings writes the same kind of notice ([Site settings
A13](U60-site-settings.md#a13)). Basis: probe, 2026-12-31.
<sup>f-a35</sup>

<a id="a36"></a>
**A36 — With the mail server unreachable, saving a subscription with its email box ticked says nothing of the email that did not leave** · 🐞 · minor.
A Journal Manager ticks "Send the user an email with their username and
subscription details." in the subscription window, new or "Edit", and
presses "Save" while the mail server cannot be reached. The subscription
is saved, as it should be, and the window closes with "Your changes have
been saved.". No email leaves. The manager is expected to be told so: a
message for it exists, "There was a problem sending an email message.
Please try again later, or contact your system administrator.", and is
never shown. The manager believes the subscriber has been written to,
and the subscriber hears nothing. When the mail server takes the
connection but never answers, "Save" stays grey for 60 seconds before
the window closes the same way; the subscription is stored while it
waits. The same fault on another screen: [Stage
participants](U35-stage-participants.md#a22), its A22. Basis: probe,
2026-12-31. <sup>f-a36</sup>

<a id="a37"></a>
**A37 — Escape, or a press beside the window, right after typing closes the subscription and subscription type windows without asking, and the text is lost** · 🐞 · minor.
A Journal Manager types in a box of the subscription window or the
subscription type window and, with the caret still in the box, presses
Escape or the page beside the window. The window closes at once, with no
question, and what was typed is lost. "Close" pressed in the same state
asks "The data on this form has changed. Do you wish to continue without
saving?", and so do Escape and the press beside the window once the
caret has left the box. The same fault on other windows: [Custom pages &
blocks](U09-custom-pages-and-blocks.md#a21), its A21. Basis: probe,
2026-12-31. <sup>f-a37</sup>

<a id="a38"></a>
**A38 — An issue published on a month's last days opens up to three days later than "Delayed Open Access" says** · 🐞 · minor.
With "Delayed Open Access" set to "2 Months", an issue published on 31
December gets the "Open access date" 3 March. Expected is the last day
of February, the month the setting names. It happens whenever the month
reached has no such day: the date runs on into the next month, and
readers wait one to three days more. Basis: probe, 2026-12-31.
<sup>f-a38</sup>

<a id="a39"></a>
**A39 — A screen reader announces the article's offer on a "Full Issue" link, not the issue's** · 🐞 · minor.
The hidden words on a locked "Full Issue" link follow the "Purchase
Article" fee. With that fee alone set, a screen reader hears "Requires
Subscription or Fee", though the link shows no price and leads a Reader
to "Subscriptions". With "Purchase Issue" alone set, it hears only
"Requires Subscription", though the link shows "(USD 20)" and leads to
the payment page. Basis: probe, 2026-12-31. <sup>f-a39</sup>

<a id="a40"></a>
**A40 — A reader who bought an article or an issue is refused it once the journal removes the fee** · ❓ · user-visible.
A reader has paid "Purchase Article" for an article and opens its
galleys. The journal then empties that fee: the article's page still
shows the galleys unlocked, but pressing one leads to "Subscriptions".
The buyer of an issue meets the same once "Purchase Issue" is emptied,
on the "Full Issue" and on every article in it; while the article fee is
still set, an article asks them for that fee. Question: should a paid
purchase keep opening after its fee is removed? Lean: yes; the reader
has paid, and the page shows the link as open. Basis: probe, 2026-12-31.
<sup>f-a40</sup>

<a id="a41"></a>
**A41 — A subscription of an institutional type that asks for membership information can never be saved by a manager, nor a bought one made "Active"** · 🐞 · user-visible.
On "Edit" of an institutional type a Journal Manager can tick
"Subscriptions require membership information…". From then on "Save" in
the subscription window refuses every subscription of that type, new or
edited, with "The selected subscription type requires membership
information.", and the window on "Institutional Subscriptions" has no
"Membership" box. A reader can still buy the type, since "Purchase
Institutional Subscription" has the box, and can pay; but no manager can
set that subscription to "Active". The way round is to untick the option
on the type's "Edit". Basis: probe, 2026-12-31. <sup>f-a41</sup>

<a id="a42"></a>
**A42 — "Domain" refuses a domain name whose ending is longer than four letters** · 🐞 · user-visible.
A Journal Manager types "library.museum" or "college.academy", both
valid domain names, into "Domain" for an institutional subscription, and
"Save" answers "Please enter a valid domain.". "Purchase Institutional
Subscription" refuses a reader the same way. A name such as
"lib.example.org" is taken. The way round is to identify the institution
by its IP ranges. Basis: probe, 2026-12-31. <sup>f-a42</sup>

<a id="a43"></a>
**A43 — "Renew" on a subscription that ends on a month's last days can set the end up to three days late** · 🐞 · minor.
A subscription of one month that ends on 31 January, renewed, ends on 3
March instead of the last day of February. The end runs on into the next
month whenever the month reached has no such day, so the subscriber
gains one to three days. An end of 15 July renewed for six months is 15
January, as expected. Basis: probe, 2026-12-31. <sup>f-a43</sup>

<a id="a44"></a>
**A44 — Under "Partial expiry", a new version of an article takes it from an institution whose subscription has ended, but not from a former individual subscriber** · ❓ · minor.
An article was published while an institution's subscription ran, so its
readers keep opening it after the subscription has ended. The journal
then publishes a new version, and the article closes to the institution:
the new version's galleys and the first version's alike. A former
individual subscriber keeps opening both. A new version not yet
published changes nothing. Question: should a new version take an
article away from an institution that had it? Lean: no; both kinds of
subscriber are promised what was published before the end date. Basis:
probe, 2026-12-31. <sup>f-a44</sup>

<a id="a45"></a>
**A45 — Under "Partial expiry", the table of contents shows an institution's readers open links that are refused, and locked ones that open** · 🐞 · minor.
A visitor from an institution whose subscription has ended opens the
table of contents of an issue published before the end date. Every
galley shows unlocked, yet an article dated after the end date leads to
the Login page. In a later issue an article dated before the end shows
the padlock and opens. The table of contents goes by the issue's date,
the galley by the article's own. The article's own page shows the lock
rightly. Basis: probe, 2026-12-31. <sup>f-a45</sup>

<a id="a46"></a>
**A46 — The note under the greyed "Online Payment Notifications" boxes names "Reader Fees", which does not enable them** · 🐞 · minor.
While payments are not set up, the four boxes on "Subscription Policies"
are greyed under "Note: To enable these options, the Journal Manager
must enable the online payments module, including online payments for
subscriptions, under Reader Fees.". "Reader Fees" is a heading on the
"Payment Types" tab, and nothing under it enables the boxes. They come
alive once payments are set up on Settings › Distribution › "Payments",
with no reader fee set. Basis: probe, 2026-12-31. <sup>f-a46</sup>

<a id="a47"></a>
**A47 — "Purchase" beside an active institutional subscription moves it to the journal's first institutional type** · 🐞 · user-visible.
A reader presses "Purchase" beside an active institutional subscription.
"Purchase Institutional Subscription" arrives on the first institutional
type in the list, not on the subscription's own, and with "Membership"
empty. If the reader does not notice, "Continue" changes the
subscription to that type without a word: the payment page asks that
type's cost, and a non-expiring subscription becomes a dated one.
"Purchase Individual Subscription" arrives with the subscription's own
type and membership. Basis: probe, 2026-12-31. <sup>f-a47</sup>

<a id="a48"></a>
**A48 — "Purchase" beside an active subscription of a hidden type moves it to a public type** · 🐞 · minor.
A reader holds an active subscription, individual or institutional, of a
type kept off the "Subscriptions" page. "Purchase" opens the purchase
page on the first public type, and saving changes the subscription to
it. The list holds public types only, so the reader cannot choose their
own type back. Basis: probe, 2026-12-31. <sup>f-a48</sup>

<a id="a49"></a>
**A49 — With only hidden types, "My Subscriptions" still offers a purchase that cannot be made** · ❓ · minor.
On a journal whose subscription types are all hidden, "My Subscriptions"
offers "Purchase New Subscription". It opens a purchase page with an
empty "Subscription Type" list; "Save" on "Purchase Individual
Subscription" brings the same page back with nothing said. Question:
should the link hide while no type can be bought? Lean: yes; it leads
nowhere. Basis: probe, 2026-12-31. <sup>f-a49</sup>

<a id="a50"></a>
**A50 — The "Notice of Subscription Expiry" email prints "{$subscriptionType}" instead of the subscription type** · 🐞 · user-visible.
A subscriber whose subscription is about to end gets "Notice of
Subscription Expiry" with the raw text "{$subscriptionType}" where the
type's name, duration and cost should stand. "Subscription Expired" and
"Subscription Expired - Final Reminder" name the type. Basis: probe,
2026-12-31. <sup>f-a50</sup>

<a id="a51"></a>
**A51 — An active subscription reads "Expired" on its last day, while its galleys still open** · 🐞 · minor.
On the day an active subscription ends, "My Subscriptions" reads
"Expired: {today}" for it, individual or institutional, and so does the
"Subscription" block for an individual one. The subscriber's galleys, or
the institution's, still open that day, as they should (Rule 17).
Expected is "Expires: {today}" until the day is over. The reader is told
the access is gone while it is not. Basis: probe, 2026-12-31. <sup>f-a51</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server's "Posting Mode" says "Saved" but keeps nothing, so the server goes on posting** · 🐞 · medium.
On a preprint server's Settings › Distribution › "Access", choosing
either "Posting Mode" choice and pressing "Save" shows "Saved". The next
load of the tab shows neither choice selected. When "OPS will not be
used to post the server's contents online." is chosen and "Save" shows
"Saved", the server goes on posting: "Archives" stays in the header, and
visitors and Readers still open the list of preprints, each preprint and
its PDF. Losing the other choice, "The server will provide open access
to its contents.", changes nothing, since the server posts openly by
default. If the choice were kept, the server's existing code would hide
"Archives" and refuse visitors and Readers the list, each preprint and
its PDF; the sentence a refused Reader should see exists in no language.
The same fault: [Navigation menus & site
chrome](U08-navigation-menus-and-site-chrome.md), its OPS2;
[Search](U15-search.md), its OPS2. Basis: probe, 2026-10-01. <sup>f-ops1</sup>

### Retired

<a id="a2"></a>
**A2 — A non-numeric cost or duration fails silently** · ✅ · retired. Overturned: not a bug.

<a id="a3"></a>
**A3 — Required-marked policy fields save empty** · ✅ · retired. Overturned: not a bug.

<a id="a30"></a>
**A30 — An article published with no issue opens its galleys to everyone, past the subscription and "registered readers" restrictions** · ✅ · retired. Not on this version.

<a id="a31"></a>
**A31 — In Uzbek (Latin), subscription screens print "{$ x}", "{$ price}" and "{$ date}" instead of the values** · ✅ · retired. Fixed upstream (pkp/pkp-lib#14083).

<a id="a32"></a>
**A32 — An article published with no issue cannot be made open access on a journal that requires subscriptions** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-12-31 at the tips of `stable-3_5_0`: ojs `1838d13871`,
omp `079b6c4f89`, ops `807f78b9f5`, each on lib/pkp `8b5600c3fc`. On
that day every rule, row and register entry was driven on this version,
on PostgreSQL, each fact in at least two runs, with OMP and OPS driven
for the absence and OPS1; what no drive can reach says so in its note
(p, q, u). The kept scripts are
`lines/stable-3_5_0/shared/playwright/checks/U51-stable-3_5_0/K1/k1.js`
to `K5/k5.js`, and a part named below (K2 `buy`) is a part of its chunk's
script. A drive or probe dated before 2026-12-31 ran on `main` unless its note
names `stable-3_5_0`; it is kept where the code it passed through is the
same here. Those of 2026-09-25 are notes td1–td29, each naming the rules
it settled, and the f-a notes.

<a id="fn-a"></a>
**a** — The "Payments" page: OJS `pages/payments/PaymentsHandler.php` (`index` renders `templates/payments/index.tpl`, heading `manager.subscriptions` "Subscriptions", `#subscriptionsTabs` with `subscriptionManager.individualSubscriptions`, `subscriptionManager.institutionalSubscriptions`, `subscriptionManager.subscriptionTypes`, `manager.subscriptionPolicies`, `manager.paymentTypes`, lib/pkp `manager.paymentMethod` "Payments"); the tab bodies are `subscriptions/individual|institutional` (grids), `subscriptionTypes` (grid), `subscriptionPolicies`/`saveSubscriptionPolicies` (form), `paymentTypes`/`savePaymentTypes` and `payments` (*Payments & APCs*). Side menu: OJS `TemplateManager` adds `common.payments` "Payments" when `paymentsEnabled` and the user holds `ROLE_ID_SITE_ADMIN`, `ROLE_ID_MANAGER` or `ROLE_ID_SUBSCRIPTION_MANAGER`. The issue side: `IssueAction::subscriptionRequired()`; the issue screens are U50's (`issue.tpl` "Access" tab, `TocGridHandler::setAccessStatus()`). The unsaved-change question: note f-a37.

<a id="fn-b"></a>
**b** — OMP and OPS have no `pages/payments`, no `pages/about/AboutHandler.php` subscriptions op, no `classes/subscription`, no subscription grids and no subscription-manager user group (`registry/userGroups.xml`). OPS `classes/components/forms/context/AccessForm.php` offers `publishingMode` with `Server::PUBLISHING_MODE_OPEN` and `PUBLISHING_MODE_NONE` (OPS `locale/en/manager.po`: `manager.distribution.publishingMode` "Posting Mode", `.openAccess` "The server will provide open access to its contents.", `.none` "OPS will not be used to post the server's contents online.") and `enableOai`; OPS `schemas/context.json` has no `publishingMode` property, so the save drops it (note f-ops1). OMP's Distribution tabs carry no `access` tab (U07 Rule, its Settings tab table: "Access" {OJS OPS}).

<a id="fn-c"></a>
**c** — Role gates: `PaymentsHandler` assigns all its ops to `ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN`, `ROLE_ID_SUBSCRIPTION_MANAGER` behind `PKPSiteAccessPolicy`; the grids `SubscriptionsGridHandler` (and its `Individual`/`Institutional` subclasses), `SubscriptionTypesGridHandler` and `grid.users.subscriberSelect.SubscriberSelectGridHandler` use the same three roles behind `ContextAccessPolicy`. OJS `registry/userGroups.xml`: "Journal manager", "Journal editor", "Production editor" carry `0x10`; Section and Guest editor `0x11`; assistant groups `0x1001`; Subscription Manager `0x200000` (`default.groups.name.subscriptionManager` "Subscription Manager"). The scenario role key `subscriptionManager` exists (`docs/process/users.md`); no roster account holds it.

<a id="fn-d"></a>
**d** — OJS `classes/components/forms/context/AccessForm.php` (`FORM_ACCESS`, PUT to the context API), mounted by `templates/management/additionalDistributionTabs.tpl` as tab `access` (`manager.distribution.access` "Access"): `publishingMode` `FieldOptions` radio (`Journal::PUBLISHING_MODE_OPEN` 0, `_SUBSCRIPTION` 1, `_NONE` 2; labels `manager.distribution.publishingMode.*`), `delayedOpenAccessDuration` `FieldSelect` (`about.delayedOpenAccess`, options `common.disabled` then `manager.subscriptionPolicies.xMonths` "{$x} Months" for 1..60, `showWhen` the subscription mode), `enableOai`. OJS `schemas/context.json` `publishingMode` nullable `in:0,1,2`, no default; a fresh journal has no row (seed-facts, U08 claim check 2026-09-23), and every reader of the mode compares with `PUBLISHING_MODE_SUBSCRIPTION` or `_NONE`, so no row behaves as open.

<a id="fn-e"></a>
**e** — Reader access, OJS `1838d13871`, lib/pkp `8b5600c3fc`. `IssueAction::subscriptionRequired()`: `publishingMode == PUBLISHING_MODE_SUBSCRIPTION`, `accessStatus != ISSUE_ACCESS_OPEN` and (`openAccessDate` null or `strtotime(openAccessDate) > time()`). `ArticleHandler::userCanViewGalley()`: `Repo::submission()->canPreview()` first (it answers only for a submission at the Copyediting or Production stage, where a published article is; its `_roleCanPreview()` admits `ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR`, `ROLE_ID_ASSISTANT`, `ROLE_ID_SUBSCRIPTION_MANAGER` held in the context, then any user with an Author stage assignment on the submission); then, for a published submission in a published issue (anything else is redirected to the search page): `restrictArticleAccess` redirect to Login unless `subscribedDomain()`; when a subscription is required and no domain match, `subscribedUser()`, a paid issue (`hasPaidPurchaseIssue`, only while `purchaseIssueEnabled()`), the publication's `accessStatus == ARTICLE_ACCESS_OPEN`; failing those, with `purchaseArticleEnabled() || membershipEnabled()`: `onlyPdfEnabled()` lets a non-PDF galley through, a signed-out visitor goes to Login (`payment.loginRequired.forArticle`), a paid article or `dateEndMembership > time()` passes (never loaded: note f-a33), else with `purchaseArticleEnabled()` a `PAYMENT_TYPE_PURCHASE_ARTICLE` queued payment and the method's form; otherwise signed out → Login (`reader.subscriptionRequiredLoginText`), signed in → `about/subscriptions`. `ArticleHandler::view()` (no galley) renders the landing page for everyone; its `hasAccess` only styles the links. `IssueHandler::userCanViewGalley()`: `IssueAction::allowedIssuePrePublicationAccess()` (manager, sub-editor, assistant, subscription manager roles) first, then the same chain with `purchaseIssueEnabled()`, `PAYMENT_TYPE_PURCHASE_ISSUE` and `payment.loginRequired.forIssue`. `IssueAction::subscribedUser()` / `subscribedDomain()` and the partial-expiry branches: note td21. Not-online mode: `OjsJournalMustPublishPolicy` (permits `ROLE_ID_MANAGER`, `_SITE_ADMIN`, `_ASSISTANT`, `_SUB_EDITOR`, `_SUBSCRIPTION_MANAGER`; denies everyone else under `PUBLISHING_MODE_NONE` with `user.authorization.journalDoesNotPublish` "This journal does not publish its content online."), added by `ArticleHandler`, `IssueHandler`, `SearchHandler` and the issues API. Additional files: `article_details.tpl` lists supplementary galleys through the same `galley_link.tpl` and `ArticleHandler::download()` runs `userCanViewGalley()` for every galley.

<a id="fn-f"></a>
**f** — Reader pages, OJS. `pages/about/AboutHandler.php::subscriptions()` redirects to the journal index unless `paymentsEnabled && PaymentManager::isConfigured()` (the method plugin configured: for the manual method, non-empty `manualInstructions`); it lists `SubscriptionTypeDAO::getByInstitutional($journalId, false|true, false)` (public types only) into `templates/frontend/pages/subscriptions.tpl` (`about.subscriptions`, `about.subscriptions.individual`, `subscriptions.individualDescription`, `about.subscriptionTypes.name|format|duration|cost`, `user.subscriptions.purchaseNewSubscription` under `{if $isUserLoggedIn}`) and `templates/frontend/components/subscriptionContact.tpl` (`about.subscriptionsContact` "Subscriptions Contact", `about.contact.phone`). `pages/user/UserHandler.php`: `subscriptions()` redirects to the index without a user, outside `PUBLISHING_MODE_SUBSCRIPTION`, or with no type of either kind; `templates/frontend/pages/userSubscriptions.tpl` (status strings `subscriptions.status.*`, `subscriptions.inactive` "Inactive", `user.subscriptions.expires` "Expires: {$date}", `user.subscriptions.expired` "Expired: {$date}", buttons `user.subscriptions.purchase` "Purchase" → `completePurchaseSubscription` for `AWAITING_ONLINE_PAYMENT`, `user.subscriptions.renew` "Renew" → `payRenewSubscription` and "Purchase" → `purchaseSubscription/{kind}/{id}` for `ACTIVE`). `purchaseSubscription()` / `payPurchaseSubscription()` check the mode and `isConfigured()` and redirect to the index otherwise, refuse an existing individual subscription by redirect, and accept an existing subscription only in `ACTIVE`, `AWAITING_ONLINE_PAYMENT` or `AWAITING_MANUAL_PAYMENT`. Forms: `classes/subscription/form/UserIndividualSubscriptionForm.php` (types `getByInstitutional(…, false, false)`, labels "{name} ({cost} {currency})"; `execute()` sets `AWAITING_MANUAL_PAYMENT` when the method plugin's name is `ManualPayment`, else `AWAITING_ONLINE_PAYMENT`, and `dateStart`/`dateEnd` to today unless non-expiring, then queues `PAYMENT_TYPE_PURCHASE_SUBSCRIPTION` and displays the method's form) with `templates/frontend/pages/purchaseIndividualSubscription.tpl` (no `formErrors.tpl` include); `UserInstitutionalSubscriptionForm.php` (required `institutionName`; domain regexp; domain or `ipRanges`; IP pattern `manager.subscriptions.form.ipRangeValid`; `execute()` adds a new `Institution` every time) with `purchaseInstitutionalSubscription.tpl` (`common/formErrors.tpl`, `common.continue`, `common.cancel` → `user/subscriptions`).

<a id="fn-g"></a>
**g** — Emails, OJS `classes/mail/mailables/`: `SubscriptionNotify` (`SUBSCRIPTION_NOTIFY`, `emails.subscriptionNotify.subject` "Subscription Notification"; built in `SubscriptionForm::_prepareNotificationEmail()`, from `subscriptionEmail`/`subscriptionName`, to the subscriber; sent from `IndividualSubscriptionForm::execute()` / `InstitutionalSubscriptionForm::execute()` when `notifyEmail`; a failed delivery: note s). `SubscriptionExpiresSoon` (`SUBSCRIPTION_BEFORE_EXPIRY`, "Notice of Subscription Expiry"), `SubscriptionExpired` (`SUBSCRIPTION_AFTER_EXPIRY`, "Subscription Expired"), `SubscriptionExpiredLast` (`SUBSCRIPTION_AFTER_EXPIRY_LAST`, "Subscription Expired - Final Reminder"); `SubscriptionPurchaseIndividual|Institutional`, `SubscriptionRenewIndividual|Institutional` (`SUBSCRIPTION_PURCHASE_INDL|INSTL`, `SUBSCRIPTION_RENEW_INDL|INSTL`), sent by `SubscriptionAction::sendOnlinePaymentNotificationEmail()` to `subscriptionEmail`, else `contactEmail`; `OpenAccessNotify` (`OPEN_ACCESS_NOTIFY`, "Free to read: {$issueIdentification} of {$contextName} is now open access"). The grids' create, edit, renew and delete, `SubscriptionTypeForm`, `SubscriptionPolicyForm` and `AccessForm` send nothing.

<a id="fn-h"></a>
**h** — Subscription grids and window, OJS `controllers/grid/subscriptions/`: `SubscriptionsGridHandler` (`addSubscription` "Create New Subscription", `PagingFeature`, filter template `subscriptionsGridFilter.tpl`, `renewSubscription()` → `SubscriptionDAO::_renewSubscription()`: non-expiring skipped, end = max(old end, now) + the type's `duration` months, at 23:59:59, status untouched), `IndividualSubscriptionsGridHandler` / `InstitutionalSubscriptionsGridHandler` (columns `common.name`, `user.email` individual only, `manager.subscriptions.subscriptionType`, `manager.subscriptions.form.status`, `manager.subscriptions.dateStart` "Start", `manager.subscriptions.dateEnd` "End", `manager.subscriptions.referenceNumber`; filter field options as Fields lists; `deleteSubscription()` scoped to the journal), `SubscriptionsGridRow` (`common.edit`; `manager.subscriptions.renew` "Renew" with `manager.subscriptions.confirmRenew` unless `isNonExpiring()`; `grid.action.delete` with `subscriptionManager.subscription.confirmRemove`), `SubscriptionsGridCellProvider`. Forms: `classes/subscription/form/SubscriptionForm.php` (checks and messages as Rule 19 quotes: `manager.subscriptions.form.userIdRequired`, `.statusRequired`, `.typeIdRequired`, `.membershipRequired`, `.dateStartRequired|Valid`, `.dateEndRequired|Valid` with `Subscription::SUBSCRIPTION_YEAR_OFFSET_PAST|FUTURE` ±10 years, `.dateStartEmpty|dateEndEmpty` for a non-expiring type, `.subscriptionContactRequired`; `execute()` stores the end date at 23:59:59), `controllers/grid/subscriptions/IndividualSubscriptionForm.php` (`.typeRequired` added at construction when the journal has no individual type; `.subscriptionExists`), `InstitutionalSubscriptionForm.php` (`.institutionRequired` at construction; `.institutionIdValid`; `.domainValid`; `validate()` adds `.domainIPRangeRequired` for a non-`FORMAT_PRINT` type with no domain and no IP range on the institution). Templates `templates/payments/individualSubscriptionForm.tpl`, `institutionalSubscriptionForm.tpl` (`editor.submission.findAndSelectUser` "Locate a User" grid, `grid.user.allRoles`; `manager.subscriptions.form.notifyEmail`). Status options: `SubscriptionDAO::getStatusOptions()` (`subscriptions.status.active` "Active", `.needsInformation`, `.needsApproval`, `.awaitingManualPayment`, `.awaitingOnlinePayment`, `.other` "Other, See Notes"). Validity: `IndividualSubscriptionDAO::isValidIndividualSubscription()` (status `ACTIVE`, `institutional = 0`, `duration IS NULL` or today within `date_start`..`date_end`, format `FORMAT_ONLINE` or `FORMAT_PRINT_ONLINE`). Search: `SubscriptionDAO::applySearchFilters()`.

<a id="fn-i"></a>
**i** — Types, OJS `controllers/grid/subscriptions/SubscriptionTypesGridHandler.php` (`manager.subscriptionTypes.create`; columns `common.name`, `manager.subscriptionTypes.subscriptions`, `.duration`, `.cost`; `SubscriptionTypeDAO::getByJournalId()` ordered by `seq`, new types appended by `resequenceSubscriptionTypes()`; `updateSubscriptionType()` answers `new JSONMessage(false)` on a failed validation, and the validator's message shows as a notice (note f-a2); `deleteSubscriptionType()` → `SubscriptionTypeDAO::deleteById()`, cascading to `subscriptions` and `institutional_subscriptions`), `SubscriptionTypesGridRow` (`manager.subscriptionTypes.confirmDelete`), `SubscriptionTypesGridCellProvider` (duration `getDurationYearsMonths()`, cost `%.2f (CODE)`), `SubscriptionTypeForm.php` (`manager.subscriptionTypes.form.typeNameRequired` for the primary locale, `.costRequired`, `.costNumeric`, `.currencyRequired|Valid`, `.formatRequired|Valid`, `.durationNumeric`; `duration` empty → null → `getNonExpiring()`), `templates/payments/subscriptionTypeForm.tpl` (radios `institutional` `disabled=$typeId`; script disabling `#membership` on change to institutional; `manager.subscriptionTypes.form.public`). Hidden types: `disable_public_display` filtered by `getByInstitutional(…, false)` on the public and purchase pages, not by the manager forms.

<a id="fn-j"></a>
**j** — Policies, OJS `classes/subscription/form/SubscriptionPolicyForm.php` (one check besides CSRF: `FormValidatorEmail` on `subscriptionEmail`, optional; the select values in their ranges) and `templates/payments/subscriptionPolicyForm.tpl` (`required=true` on `subscriptionName`, `subscriptionEmail`, `subscriptionMailingAddress`, which the browser enforces before sending, note f-a3; `subscriptionExpiryPartial` radios with `|compare:0` / `|compare:1`; the four `enableSubscriptionOnlinePaymentNotification*` boxes `disabled=$paymentsEnabled|compare:0` with `manager.subscriptionPolicies.onlinePaymentDisabled`; `enableOpenAccessNotification`). `PaymentsHandler::saveSubscriptionPolicies()` answers a trivial success notification (`common.changesSaved` "Your changes have been saved.").

<a id="fn-k"></a>
**k** — `plugins/blocks/subscription/SubscriptionBlockPlugin.php::getContents()` returns nothing outside `PUBLISHING_MODE_SUBSCRIPTION`; it assigns `individualSubscription`, and when that is missing or not `isValid()`, `InstitutionalSubscriptionDAO::isValidInstitutionalSubscription()` for the request's address and host, with `acceptSubscriptionPayments`; `templates/block.tpl` (`plugins.block.subscription.blockTitle` "Subscription", `.providedBy`, `.comingFromIP`, `.loginToVerifySubscription`, `.subscriptionRequired`, `.subscriptionRequired.learnMore`) tests `$paymentsEnabled`, which the block does not assign itself (note f-a13). Placement: U10's "Sidebar" (`sidebar` scenario key, `subscriptionblockplugin`).

<a id="fn-l"></a>
**l** — `templates/frontend/objects/galley_link.tpl`: `restricted` when `!$hasAccess` (all galleys, or only `type == pdf` with `$restrictOnlyPdf`); the link gets the class `restricted` (default theme `styles/objects/galley_link.less`: `@fa-var-lock` in place of the file icon), a screen-reader span `reader.subscriptionOrFeeAccess` "Requires Subscription or Fee" when `$purchaseArticleEnabled`, else `reader.subscriptionAccess` "Requires Subscription", and `reader.purchasePrice` "({$currency} {$price})" when `$purchaseFee && $purchaseCurrency`. The article page passes `purchaseArticleFee`, `issue_toc.tpl` the `purchaseIssueFee` for "Full Issue" galleys, `article_summary.tpl` `purchaseArticleFee` and forces access for an open journal or an `ARTICLE_ACCESS_OPEN` publication. `hasAccess`: `ArticleHandler::view()` and `IssueHandler::_setupIssueTemplate()` (ojs `1838d13871`).

<a id="fn-m"></a>
**m** — Delayed open access: `IssueGridHandler::publishIssue()` (OJS `classes/controllers/grid/issues/`), under `PUBLISHING_MODE_SUBSCRIPTION` with a non-empty `delayedOpenAccessDuration`, sets `accessStatus = ISSUE_ACCESS_SUBSCRIPTION` and `openAccessDate` = today + the months at 00:00, after the issue's own values. The issue's "Access" tab: `controllers/grid/issues/form/IssueAccessForm.php` (`editor.issues.accessStatus` "Access status", options `editor.issues.openAccess` "Open access" / `editor.issues.subscription` "Subscription"; `editor.issues.accessDate` "Open access date"). A new issue's status: `IssueForm::execute()` by the mode (U50 Rule 3). The per-article box: `TocGridHandler::setAccessStatus()` edits the current publication's `accessStatus`.

<a id="fn-n"></a>
**n** — Scheduled tasks, OJS `classes/scheduler/Scheduler.php`: `SubscriptionExpiryReminder` `monthlyOn(1)`, `OpenAccessNotification` `daily()`. `classes/tasks/SubscriptionExpiryReminder.php::sendJournalReminders()` (only `PUBLISHING_MODE_SUBSCRIPTION`): before-months and before-weeks → `SubscriptionExpiresSoon`, after-weeks → `SubscriptionExpired`, after-months → `SubscriptionExpiredLast`, each for `getByDateEnd()` matches of one computed day (active subscriptions, `EXTRACT(YEAR|MONTH|DAY FROM date_end)`), from `subscriptionEmail`/`subscriptionName`; `executeActions()` also simulates the 31st and late-February days on a month's first day. `classes/tasks/OpenAccessNotification.php` (`PUBLISHING_MODE_SUBSCRIPTION` and `enableOpenAccessNotification`): for each published issue with `accessStatus == ISSUE_ACCESS_SUBSCRIPTION` and `openAccessDate` equal to the day, `jobs/notifications/OpenAccessMailUsers.php` per chunk of `NotificationSubscriptionSettingsDAO::getSubscribedUserIds()` for `NOTIFICATION_TYPE_OPEN_ACCESS` (the journal's users minus those who blocked the notification or its email): a notification, and `OpenAccessNotify` from `contactEmail`/`contactName` with `allowUnsubscribe()`. U05 notes the test installs do not run the scheduler. A site runs its tasks from the command line (cron) or, with `[schedule] task_runner = On` as `config.TEMPLATE.inc.php` ships it, at the end of a page request (`ScheduleTaskRunner::run()`, which also catches up on a missed day); the test installs have it off. Each time it stores when a task last ran, the server's log gains a PHP warning about "redirectContextId", which is [Site settings](U60-site-settings.md#a3)'s, its A3.

<a id="fn-o"></a>
**o** — Payments, OJS `classes/payment/ojs/OJSPaymentManager.php`: `isConfigured()` = `paymentsEnabled` and the method plugin's `isConfigured()`; `purchaseArticleEnabled()`, `purchaseIssueEnabled()`, `membershipEnabled()` = configured and the fee > 0; `onlyPdfEnabled()` = configured and `restrictOnlyPdf`; `getPaymentName()` (`payment.type.subscription` "Subscription Fee" + " ({type})", `payment.type.purchaseArticle` "Purchase Article Fee", `payment.type.purchaseIssue` "Purchase Issue Fee"); `fulfillQueuedPayment()` activates an individual subscription, sets an institutional one to `NEEDS_APPROVAL`, renews, and sends the online payment notifications. Its callers: `plugins/paymethod/paypal/PaypalPaymentPlugin.php` and, for submission (publication) fees only, `api/v1/_submissions/BackendSubmissionsController.php`. `plugins/paymethod/manual/ManualPaymentPlugin.php`: `isConfigured()` = non-empty `manualInstructions`; `getPaymentForm()` renders `templates/paymentForm.tpl` (`plugins.paymethod.manual` "Manual Fee Payment", `.purchase.title` "Title", `.purchase.fee` "Fee", `.sendNotificationOfPayment` "Send notification of payment"); `handle('notify')` emails `ManualPaymentNotify` to the journal's contact and fulfils nothing. Payment Types: `classes/subscription/form/PaymentTypesForm.php` (`purchaseArticleFee`, `purchaseIssueFee`, `membershipFee`, `restrictOnlyPdf`; labels `manager.payment.options.purchaseArticleFee` "Purchase Article", `.purchaseIssueFee` "Purchase Issue", `.onlypdf`, `.membershipFee` "Association Membership").

<a id="fn-p"></a>
**p** — The payment itself cannot be seen on the test installs: the one method that works there without an outside service, "Manual Fee Payment", completes none (Rule 30; note o), and PayPal needs the outside service. What a completed purchase opens was driven with `completed_payments` rows planted in the database. Live-probed 2026-12-31 on this version (Rule 11; A7, A40; K2 `buy`): with both fees set the article's buyer opened its PDF, HTML and "Data" and nothing else, the issue's buyer the "Full Issue" and every article; with a fee emptied, note f-a40. By the code (note e) an "Association Membership" fee keeps an article purchase alive too, which was not driven. Live-probed 2026-09-25: a signed-in reader pressing a locked galley with a "Purchase Article" fee of 5 got the "Manual Fee Payment" page, and nothing on any screen marked the purchase paid. The membership's path opens nothing: note f-a33.

<a id="fn-q"></a>
**q** — Read from the code (`InstitutionalSubscriptionDAO::isValidInstitutionalSubscription()` with the request's host name, note k). It cannot be seen on the test installs: they are reached as "localhost", and the subscription window and the test tooling both refuse a "Domain" without a dot ("Please enter a valid domain.", live-probed 2026-09-25). Settled by a visitor whose host name ends in a dotted domain saved on the subscription.

<a id="fn-r"></a>
**r** — Live-probed 2026-12-31 on this version (Rule 29; K5 `buyinst`): with an institutional type edited to ask for membership, "Continue" with "Membership" empty was refused with "The selected subscription type requires membership information." (`UserInstitutionalSubscriptionForm`, `user.subscriptions.form.membershipRequired`) and nothing was stored. An institutional type can ask for membership only through "Edit" (Fields). What follows a purchase with the membership given: note f-a41.

<a id="fn-s"></a>
**s** — Live-probed 2026-12-31 on this version (Side effects; A36; K4 `down`), on a copy of the server whose SMTP port was closed, with a subscription contact saved and the email box ticked: a new subscription and an "Edit", individual and institutional, as Journal Manager, and a new one as Subscription Manager, each closed the window within a second with "Your changes have been saved." and no other notice; the list held the subscription and no email arrived. The screen was the same with the box unticked; only the server's log told them apart. With a server that takes the connection and does not answer, "Save" stayed grey with a spinner for 60 seconds, the subscription already stored, then the window closed with the same notice. Control: with the mail server up the email arrived (note td28). Code (ojs `1838d13871`, lib/pkp `8b5600c3fc`): `IndividualSubscriptionForm::execute()` and `InstitutionalSubscriptionForm::execute()` show `email.compose.error` when `Mail::send()` throws, but lib/pkp `Mailer::sendSymfonyMessage()` catches the `TransportException`, writes it to the log and returns null, so a failed delivery never reaches them; the grid then answers its plain success notice.

<a id="fn-t"></a>
**t** — Live-probed 2026-12-31 on this version (Side effects; Settings bullet 12; K4 `reminders`), the task set off by a page of the journal, one reminder list set at a time: active subscribers got "Notice of Subscription Expiry" for an end one month and one week ahead, "Subscription Expired" for one a week past and "Subscription Expired - Final Reminder" for one two months past, each from the subscription contact's name and email. Subscribers ending a day earlier or later, or with "Needs Information", got none, and neither did those of an open-access journal.

<a id="fn-u"></a>
**u** — No online payment completes on the test installs (Rule 30), so the four emails, the status change and the renewal here cannot be seen there; read from the code (note o: `fulfillQueuedPayment()`, `SubscriptionAction::sendOnlinePaymentNotificationEmail()`). Live-probed 2026-09-25: after a manual purchase and "Send notification of payment", the subscription contact received no "Subscription Purchase" or "Subscription Renewal" email and the subscription stayed "Awaiting Manual Payment".

<a id="fn-s0"></a>
**s0** — Scenario seeding. Scenario 16 runs on OMP and OPS `publicknowledge` as `manager.maya` (the Press Manager, the Preprint Server Manager) with a browser with no session as the visitor, its control on OJS `publicknowledge` as `manager.maya`, passwords as `docs/process/users.md` gives them; its positive controls for the two addresses are scenarios 8 and 9. Every other scenario runs on its own scratch journal from `POST scenarios/context` with `publishingMode: 'subscription'` (scenario 13: `'open'`) and throwaway `users[]` (password: the username twice): `manager` (the Journal Manager) in scenarios 1 and 4 to 14; `reader` accounts named as the scenario names them (Sam, Lena, Eve, Nova, Tess, Rhea, Kit, Olga), or one plain `reader`; `subscriptionManager` and `sectionEditor` in scenarios 3 and 4; `copyeditor` and `author` (the submitter of "Tidal Patterns") in scenario 3. "Payments set up" is `payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay by bank transfer.'}` (scenarios 2, 4, 8, 9, 10, 14); scenario 14 adds `purchaseArticleFee: 5`. The subscription contact is `subscriptionName: 'Subscriptions Desk'`, `subscriptionEmail: 'desk@mail.test'`, `subscriptionMailingAddress: '1 Harbour Road'` (scenarios 6, 11, 12); scenario 11 adds `subscriptionExpiryPartial: true`. Types are `subscriptionTypes[]` `{name, cost, currency: 'USD', duration: 12}` ("Lifetime" without `duration`, "Campus Year" with `institutional: true` and cost 400, "Staff Rate" with `hidden: true`, scenario 8's "Online Year" with `description: '<p>A year of online reading.</p>'`, "Online Year" cost 40 where named). Subscriptions are `subscriptions[]` `{user, type}`, `status` left at `active` unless named: Sam in scenario 2 from 30 days before today to eleven months after; Eve `dateStart: '2025-01-01'`, `dateEnd` 30 days before today; the others at the default dates (today to today plus the type's duration). Institutions are `institutions: [{name: 'Harbour Library', ipRanges: ['127.0.0.1']}, {name: 'Dock Library'}]` in scenario 7, 127.0.0.1 being the address the test browser reaches the install from (note td22). The block is `sidebar: ['subscriptionblockplugin']` (scenarios 2, 7, 9). Issues come from `issues[]` (`{volume, number, year}`, `published: true` for a published one; the last published entry is the current issue); under the mode each is born "Subscription", and "Open access" in scenario 13, whose issues take no `accessStatus` (the key is refused on a journal that publishes openly); scenario 3's and 11's carry `galleys: [{label: 'PDF', file: 'article.pdf'}]`, scenario 11's `datePublished: '2025-03-01'`, scenario 12's "Vol. 1 No. 1 (2026)" `openAccessDate` today, "Vol. 1 No. 2 (2026)" `accessStatus: 'open'` and "Vol. 1 No. 3 (2026)" neither. Scenario 12's Kit and Olga carry `notifications: {notificationOpenAccess: {enabled: false}}` and `{notificationOpenAccess: {email: false}}`. Articles are scratch submissions from `POST scenarios/submission` with `title`, `published: true`, `issue` and `galleys: [{label: 'PDF', file: 'article.pdf'}]` (plus `{label: 'HTML', file: 'article.html'}` in scenario 14); into an unpublished issue that gives a scheduled article (scenario 13); `accessStatus: 'open'` is the ticked "Open Access" box ("Storm Surges", "Open Waters"); scenario 11's "Coastal Winds" adds `datePublished: '2024-11-15'`. Every published article names its `issue`: a seed without one puts the article into the journal's current issue. A seed with `published: true` skips the review stage first, which no scenario here reads. Scenario 15: `restrictArticleAccess: true`. "Run the site's scheduled tasks, then its background jobs" is `php lib/pkp/tools/scheduler.php test --name=APP\tasks\OpenAccessNotification` in the app's root, then `runJobs()` (`shared/playwright/support/jobs.js`), so scenario 12 belongs in the serial project; the mail catcher is Mailpit at `MAILPIT_URL` (default `http://127.0.0.1:8025`), scoped by recipient address. The visitor is a browser with no session. Choosing "the US dollar" in "Currency" (scenario 5) is the list's USD entry.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-25 (the absence paragraph), OMP and OPS on the seeded press and server and on scratch ones. As Press Manager, Settings › Distribution reads "License, DOIs, Search Indexing, Payments, Statistics", with no "Access"; its "Payments" tab holds only "Enable", and with "Enable" saved ("Saved") the side menu gains no "Payments". As Preprint Server Manager the tabs read "License, DOIs, Search Indexing, Access, Statistics"; "Access" holds "Posting Mode" with its two choices, then "Enable OAI"; either choice saved showed "Saved" and the next load neither. Signed out, as Reader and as manager, `{context}/about/subscriptions`, `/user/subscriptions`, `/payments` and `/user/purchaseSubscription/individual` answer the "404 Not Found" page on both apps; their Roles tabs list no Subscription Manager (OPS: "Preprint Server manager, Moderator, Author, Reader, Editorial Board Member"), where the OJS tab lists "Subscription Manager". OMP and OPS offer no "Subscription Block" in the Appearance "Sidebar" list.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-25 (Actors row 1; Purpose; Fields, the "Payments" page), OJS, one scratch account per role. With payments off the side menu has no "Payments", yet the address opens the page headed "Subscriptions" with its six tabs for the Journal Manager, Editor, Production Editor, Site Administrator and Subscription Manager; with payments enabled (set up or not) the managers' side menu offers "Institutions" and "Payments". The Section Editor (not assigned), Copyeditor, Author and Reader get the access-denied page, a signed-out visitor the Login page. A subscription window closed after changing "Reference Number" asked "The data on this form has changed. Do you wish to continue without saving?", and after "OK" the list still showed the old value; leaving "Subscription Policies" for another tab with a change asked the same; leaving the page raised the browser's "Leave site?". Live-probed 2026-12-31 on this version (Actors row 1; Fields, the "Payments" page; K3 `roles`, `lists`): the same roles opened the page with payments off, enabled and set up, and 14 other role keys got the access-denied page; a Site Administrator with no role in the journal opened it by its address in all three states with no side menu. "Close" and a tab switch asked the question with the caret in the changed box or out of it.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-25 (Actors row 9; A16), a throwaway Subscription Manager on three scratch journals (payments off, enabled but not set up, set up): each sign-in landed on the access-denied page "The current role does not have access to this operation." with no side menu. Test run 2026-09-25 (Actors row 9; scenario 4): the user menu's "Dashboard" on that page led to `{journal}/user/profile`, and `{journal}/dashboard/editorial` gave the access-denied page; the public menu's `NMI_TYPE_USER_DASHBOARD` item (lib/pkp `PKPNavigationMenuService`) points at the `user` page's profile op for a user holding no `ROLE_ID_MANAGER`, `ROLE_ID_ASSISTANT`, `ROLE_ID_REVIEWER` or `ROLE_ID_AUTHOR` in the journal. `{journal}/payments` opened the six tabs on all three; its side menu offered "Institutions" and "Payments" only while payments were enabled. What else that menu holds: note v2.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-25 (Rules 1, 5; Fields, the "Access" tab; A1, A15, A17): a fresh journal showed no "Publishing Mode" choice selected and no "Delayed Open Access"; the list appeared only with the second choice, as 61 entries "Disabled", "1 Months" … "60 Months", arriving as an empty box. "Save" showed "Saved", the next load kept the choice, and the box stayed empty; after "Disabled" itself was saved it read "Disabled". The third choice picked and left through the side menu's "Journal" raised no question, and "Distribution" › "Access" showed the saved second choice again; switching to another Distribution tab and back kept the unsaved pick. Live-probed 2026-12-31 on this version (Rules 3, 5; K1 `tab`, `back`): after open access was changed to subscriptions, an issue created before read "Open access" on its new "Access" tab, with no "Open Access" column until that was changed. An unsaved choice was gone after the side menu and back, and after a reload; the browser's Back button showed it again, and "Save" then said "Saved", sent the old value, and a reload showed the old choice (Chromium only).

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-25 (Rule 6): with "3 Months" saved, an unpublished issue set to "Open access" and then published read "Subscription" and "2026-12-25" on its "Access" tab; an issue published earlier as "Open access" still read "Open access". The Reader was refused the new issue's article PDF and "Full Issue" (home page) and opened the earlier issue's PDF. With "Disabled" saved, an issue set to "Open access" and published stayed "Open access" and its PDF opened for the Reader. Live-probed 2026-12-31 on this version (Rule 6; K1 `doa`): published on 31 December, "3 Months" gave "2027-03-31", "1 Months" "2027-01-31", "60 Months" "2031-12-31"; "2 Months" is note f-a38's.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-25 (Rules 8, 10; A18, A19): on the article's page, the issue's table of contents and the "Full Issue" list a restricted link shows the padlock in place of the file icon, with the accessible name "Requires Subscription PDF". With payments set up and fees of 5 and 20 USD: "Requires Subscription or Fee PDF (USD 5)" on the article page and the table of contents, "(USD 20)" on "Full Issue"; with only a membership fee, "Requires Subscription" and no price. The same fees saved with payments not enabled: "(USD 5)" and "(USD 20)" beside "Requires Subscription", and pressing led to the home page. The article's "Data" file under "Additional Files" kept its file icon and was refused (the visitor to Login, the Reader to the home page). Live-probed 2026-12-31 on this version (Rule 10; A18, A39; K1 `fees`): both fees saved and payments not enabled, every link on the article's page and the issue's page read "Requires Subscription", as "Requires Subscription PDF (USD 5)", for the Reader and the visitor (`galley_link.tpl` asks `purchaseArticleEnabled()`, notes l and o); with "Purchase Article" set the "Data" link read "Requires Subscription or Fee Data" with no price, and pressing it led the Reader to the "Purchase Article Fee" page; with payments set up and no fee, to "Subscriptions". The home page's current issue shows the same locks as the issue's page.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-25 (Rule 12, signed out): with payments off, the article PDF and the "Full Issue" led to the Login page with "Subscription required to access item. To verify subscription, log in to journal."; with a "Purchase Article" or a membership fee and payments set up, the article message read "Subscription or article purchase required to access item. To verify subscription, access previous purchase, or purchase article, log in to journal." and the "Full Issue" one "Subscription or issue purchase required to access item. To verify subscription, access previous purchase, or purchase issue, log in to journal.". Signed in there, a subscriber landed on the galley in the viewer (article and "Full Issue"), a Reader on the home page. Live-probed 2026-12-31 on this version (Rule 12; A20; K2 `pay`, `settings`): with fees saved and payments not set up, the plain message; with only a membership fee, the messages that name a purchase, article and "Full Issue".

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-25 (Rule 12, signed in; A5, A20): with payments off the Reader pressing the locked PDF landed on the home page with no message; with payments set up, on the "Subscriptions" page; with fees of 5 and 20 USD, on "Manual Fee Payment" with "Purchase Article Fee" and "5.00 (USD)", and for "Full Issue" "Purchase Issue Fee" and "20.00 (USD)". With only "Association Membership" set, the article PDF led to the "Subscriptions" page and the "Full Issue" to "Manual Fee Payment" for a "Purchase Issue Fee" with no fee line. Live-probed 2026-12-31 on this version (Rule 12; K2 `pay`, `settings`): with fees saved and payments not set up, or enabled without "Manual Payment Instructions", the Reader landed on the home page.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-25 (Actors rows 4–5; Rules 8, 11a; A7), one scratch account per role, a restricted article with PDF, HTML and a "Data" file, no subscription for anyone: every role and the signed-out visitor read the article's page with title, authors, abstract and references, the issue's page, "Current" and "Archives". The Journal Manager, Editor, Production Editor, Site Administrator, Section Editor (not assigned), Guest Editor, every assistant role, the Subscription Manager and the article's Author opened the galleys; the Author was refused the issue's "Full Issue" (home page); the Translator, Reviewer, a Reader and another article's Author were sent to the home page, the visitor to Login. On the issue's page every one of them but a subscriber saw the padlock. Live-probed 2026-12-31 on this version (Actors, the opening paragraph; Rules 4, 11a; K1 `noadmin`, K2 `noadmin`): a Site Administrator holding no role in the journal opened Settings › Distribution, "Issues" and "Payments"; on a journal requiring subscriptions the PDF, "Data" and "Full Issue" showed as locked and led to the home page; on a journal that is not online every page and galley opened. The seeded journal and one made with "Create Journal" give the administrator the Journal Manager role.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-25 (Rules 17, 22; Fields, the subscription lists; A22): the "Start" and "End" columns print "2026-01-01" and "2026-12-31", empty for a non-expiring type; a list longer than a page shows "Items per page" and page links ("1 - 3 of 4 items"), and "Subscription Types" pages the same way. An "Active" subscription of an "Online" type opened the PDF, as did one ending today, a non-expiring one and a membership one; "Needs Information", "Needs Approval", "Awaiting Manual Payment", "Awaiting Online Payment", "Other, See Notes", a "Print" type, a start tomorrow and an end yesterday were refused. "Search" by "Given Name", "Family Name", "Username" and "Email" narrowed the list ("contains" and "is"); "Membership", "Reference Number", "Notes", "Institution name", "Domain" and "IP ranges" returned the whole list even for "nothing-like-this", on two journals. Live-probed 2026-12-31 on this version (Rule 22; K3 `manage`): on "Institutional Subscriptions" the four person fields matched the subscription's user, who is not in the list's columns.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-25 (Rule 19; A21): every refusal the rule quotes showed verbatim, on "Individual Subscriptions" at the window's top under "Errors occurred processing this form" and beside its field, the window staying open (A4's among them); where the message stands is settled by the runs of 2026-12-31 below. With no type, or no institution, the message stood in place of the list as soon as the window opened, and "Save" marked the empty list "This field is required."; start 2015 and end 2037 were refused, 2016 and 2036 accepted; a "Print" institutional type saved with neither domain nor IP range. A start of 2026-12-01 with an end of 2026-01-01 saved with "Your changes have been saved.". A saved subscription opened the subscriber's PDF at once. Live-probed 2026-12-31 on this version (Rule 19; Fields, the subscription window; A28; K3 `window`, `dates`): after the contact refusal (A4) on "Institutional Subscriptions" nothing was marked. The required mark stood on "Subscription type", "Status" and "Institution" alone. Today's date after a refusal: on the real day, the 31st, and with the browser's clock and the window's answer set to the 10th, it was taken; set to the 5th, it was not sent, and "Save" was refused again until another day had been typed first. Test run 2026-12-31 on this version (scenario 7), and a probe the same day of a refused "Save" on both tabs in four sizes of browser window: at 1280×600 and 1280×720 both tabs gave a page notice, gone within six seconds; at 1280×900 "Individual Subscriptions" gave "Errors occurred processing this form" at the window's top, gone within seven seconds, and "Institutional Subscriptions" a page notice; at 1600×1400 both gave the window's top. The messages under the boxes stayed. `NotificationHandler.js` (`visibleWithoutScrolling_()`) hands the message to the page when its place in the window is out of sight. With neither "Domain" nor IP range, no size gave a notice or a message at the top: the message stood under "Domain" and stayed; `InstitutionalSubscriptionForm::validate()` adds that error after `Form::validate()`, which is what creates the notice.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-25 (Rule 15; Fields, the type window; A2): an empty window's "Save" marked "Name of Type", "Currency" and "Cost" with "This field is required."; "forty" or "-5" in "Cost" gave the notice "The cost must be a positive, numeric value.", "a" or "-1" in "Duration" "The duration must be a positive, numeric value.", the window open and nothing marked; a cost of 0 saved. The window offered 181 currencies (the list on this version: note v4), "Online" preselected, and no instruction under "Cost". A saved type showed "Your changes have been saved." and joined the list's end. Neither "Individual" nor "Institutional" arrives ticked, and a type saved so is individual; "Institutional" greys the membership box on "Create", but "Edit" of an institutional type leaves it live, on two journals. Live-probed 2026-12-31 on this version (Rules 14, 15; K3 `types`): a "Duration" of 0 was listed as "Non-expiring" and one of 1.5 as "1 month"; the other notices as above.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-25 (Rule 16): the question read as quoted, with "OK" and "Cancel"; "OK" removed the type and its subscriber's row, and that subscriber's PDF, open before, was refused after.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-09-25 (Rules 24, 25; Fields, "Subscription Policies"; A3): a fresh journal's tab arrived with every box empty, "Full expiry" selected, the four reminder lists on "Disabled", every box unticked and the four payment boxes greyed under "Note: To enable these options, the Journal Manager must enable the online payments module, including online payments for subscriptions, under Reader Fees."; the payment boxes were live, and a ticked one kept, with payments set up. "Save" with the contact empty put "This field is required." under "Name", "Email" and "Mailing Address" and sent nothing; "sub@" showed "Please enter a valid email address." under the box; "sub@x" saved with "Your changes have been saved.". Live-probed 2026-12-31 on this version (Rule 25; K3 `policies`): the note and what enables the boxes, note f-a46.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-09-25 (Rule 20): "Are you sure you want to renew this subscription?" with "OK" and "Cancel"; an end of 2026-10-25 became 2027-10-25; one that ended 2026-09-15, status "Needs Information", became 2027-09-25 with its status unchanged; "Cancel" changed nothing; no notice follows "OK", the row just updates. Live-probed 2026-12-31 on this version (Rule 20; K3 `manage`): the same, and an end of 2027-01-30 became 2028-01-30; ends on a month's last days, note f-a43.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-09-25 (Rule 28; Fields, the purchase pages; A9): the page's only name is the browser tab's title, with no heading and no breadcrumb; its list read "K3 Individual (10.00 USD)" with the hidden type absent. "Save" with a membership type and "Membership" empty brought the same page back with nothing said and nothing stored; with "ACME" it showed "Manual Fee Payment", "Subscription Fee (K3 Member)", "7.00 (USD)", and "My Subscriptions" and the managers' list read "Awaiting Manual Payment", 2026-09-25 to 2026-09-25; a non-expiring type was stored with "Start" and "End" empty. With an individual subscription, the address led home.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-09-25 (Rule 29; Fields, the purchase pages; A11): the page is headed "Purchase Institutional Subscription"; only "Subscription Type" carries the required mark, and its list arrives with a type chosen, so the form's "Please select a valid subscription type." (`UserInstitutionalSubscriptionForm`) cannot be reached. "Continue" empty showed "An institution name is required." and "The selected subscription type requires a domain and/or an IP range for subscription authentication." at the top; "not a domain" gave "Please enter a valid domain.", "999.1.1.1" "Please enter a valid IP range.". Accepted with the four ranges of the help, it showed "Subscription Fee (K3 Institutional)", "100.00 (USD)"; a second purchase under the same name left two "Tide University" rows on the Institutions page. "Cancel" with a typed name returned to "My Subscriptions" with no question.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-09-25 (Rule 31; A10, A25): "Awaiting Online Payment" offered "Purchase", showing the payment page for 10.00 with the status unchanged; "Active" offered "Renew" (payment page, dates unchanged) and "Purchase", a non-expiring one "Purchase" only; the other statuses no button, and with payments off no button column. "Purchase" › "Save" on an active subscription showed the payment page and left it "Awaiting Manual Payment" with today's dates, no "Renew", and its PDF led to the "Subscriptions" page. On an active institutional one, "IP ranges" arrived reading "Array", "Continue" was refused "Please enter a valid IP range.", and after retyping it added a second institution of the same name. Live-probed 2026-12-31 on this version (Rule 31; K5 `status`, `reopen`): the buttons the same for every status; an individual page arrived with its own type and membership; institutional and hidden types, notes f-a47 and f-a48.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-09-25 (Rule 32; A12): signed out, on a journal with payments set up, `{journal}/user/purchaseSubscription/individual` and `…/institutional` each answered HTTP 500 with an empty page. On an open-access journal and on journals whose payments were off, enabled without a method set up, or set up without "Manual Payment Instructions", both addresses led to the home page, signed in or out. With payments set up and no subscription type, both opened with an empty "Subscription Type" list, while the "Subscriptions" page listed nothing and "My Subscriptions" led home. Live-probed 2026-12-31 on this version (Rule 32; K5 `pages`, `buyind`): the same addresses, signed out; a session ended on the open page, note f-a12; only hidden types, note f-a49.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-09-25 (Rule 33; A13, A24, A26): the block showed on journals requiring subscriptions, not on an open-access or a not-online one. Signed out: "Login to access subscriber-only resources."; a Reader with none: "A subscription is required to access some resources." and "Learn More", which opened the "Subscriptions" page with payments set up and led home with them off. Active: "K3 Individual", "Expires: 2027-09-25"; membership "(M-42)"; non-expiring "Non-expiring"; ended "Expired: 2026-06-01". A fresh manual purchase read "Expired: 2026-09-25" on the home page and "Awaiting Manual Payment" on "My Subscriptions"; "Needs Approval", "Needs Information" and "Other, See Notes" read "Expires: 2027-09-25" everywhere while the table read "Inactive". At 127.0.0.1 an active individual subscriber saw their own lines; an awaiting one saw the institution's. Live-probed 2026-12-31 on this version (Rule 33; K5 `block`): an awaiting subscription read its dates on "My Subscriptions" too while payments were off; a non-expiring one set to "Needs Approval" read "Non-expiring"; an active one with a start to come and one of a "Print" type read "Expires: {date}" while their PDF was refused. The last day: note td25.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-09-25 (Rules 11, 23): under "Partial expiry", a reader whose subscription ended 2026-06-01 opened an article published into a later issue with its own date set to 2025-09-01, and was refused an article of the same issue dated today; another reader, subscribed 2025-01-01 to 2025-12-31, opened the "Full Issue" of an issue published 2025-06-01 but was refused its article, dated 2026-09-25 (an article published with a later "Publish Issue" keeps its own date). With "Full expiry" saved, both were refused. An institutional subscription ended 2025-12-31 was refused both of its journal's articles, dated today. Live-probed 2026-12-31 on this version (Rules 11, 23; A7; K2 `policy`): with a subscription of 1 January to 30 June 2026, an article and a "Full Issue" of 1 March 2025 opened, the end day included, and later ones were refused; one with the status "Other, See Notes" opened nothing, nor did one whose start was to come (K3 `partial`). An ended institutional subscription opened the same articles and "Full Issue" galleys by date; versions and the table of contents, notes f-a44 and f-a45.

<a id="fn-td22"></a>
**td22** — Live-probed 2026-09-25 (Rules 11, 18; Rule 33): with an institution at 127.0.0.1 and an active "Online" institutional subscription, a signed-out visitor opened the PDF and "Full Issue", even with "Users must be registered…" ticked, and saw no padlock on the article or the issue; the block read "Access provided by: K1 Local Library" and "Accessed from: 127.0.0.1" (signed in, plus "My Subscriptions"). An institution at 10.0.0.0/8 gave the visitor nothing.

<a id="fn-td23"></a>
**td23** — Live-probed 2026-09-25 (Rule 10; Settings bullet 6; A14): with payments set up, the box ticked and no fee, PDF links were locked and HTML ones not, on the article page and "Full Issue"; HTML pressed led the visitor to Login and the Reader to the "Subscriptions" page. With fees of 5 and 20, or a membership fee of 7, the HTML article galley opened even for the visitor and the HTML "Full Issue" downloaded. With the box ticked and payments not enabled, every galley, HTML included, was locked and refused. Live-probed 2026-12-31 on this version (Rule 10; A14; K1 `pdfonly`, K2 `settings`): the same; the "Data" file went with the article's HTML in each case.

<a id="fn-td24"></a>
**td24** — Live-probed 2026-09-25 (Rule 13): with "Users must be registered…" ticked, the signed-out visitor pressing a restricted article's PDF, an open-access article's, an open issue's article's and both "Full Issue" galleys got the Login page with no message, while the pages stayed open; signed in as a Reader, the open ones opened and the restricted ones led home. Live-probed 2026-12-31 on this version (Rule 13; K2 `reg`): the same, the Login page with no message for a restricted galley too, with and without fees.

<a id="fn-td25"></a>
**td25** — Live-probed 2026-09-25 (Rule 27; Fields, "My Subscriptions"; A24): the page led a signed-in Reader home on an open-access journal, a not-online one and one with no type, and led a signed-out visitor home everywhere. With a type and payments off it opened with "Individual Subscription" (singular heading) and "View Available Subscription Types", which led home, and no "Subscription Status"; with payments set up, the table's four rows and "Purchase New Subscription". Statuses read "Awaiting Online Payment", "Awaiting Manual Payment", "Inactive" for "Needs Approval", "Needs Information" and "Other, See Notes", "Non-expiring", "Expires: 2027-09-25", "Expired: 2026-06-01", and "Needs Approval" for an institutional one; with payments off the awaiting and the institutional "Needs Approval" both read "Inactive". Live-probed 2026-12-31 on this version (Rules 17, 27, 33): a subscription's last day, individual and institutional, note f-a51.

<a id="fn-td26"></a>
**td26** — Live-probed 2026-09-25 (Rule 30; A6): the manual page showed the item, the fee, the instructions and "Send notification of payment"; pressed, "Payment Notification", "Payment notification sent" and "Continue". A bought subscription stayed "Awaiting Manual Payment" until the Subscription Manager edited it to "Active" with a year's dates, after which "My Subscriptions" read "Expires: 2027-09-25" and the PDF opened. An article bought for 5 USD and an issue for 20 USD, notified, left nothing on the "Payments" page's six tabs to record, and the galley showed the payment page again.

<a id="fn-td27"></a>
**td27** — Live-probed 2026-09-25 (Rule 26; Fields, the "Subscriptions" page; A23): with payments off, enabled without a method, or set up without instructions, the address led home for the visitor and the Reader. Set up: "Home / Subscriptions", "Subscriptions", the information text, the contact ("K3 Subscriptions Desk", the address, "Phone +1 555 0100", the email as a link), both tables with "Name / Format / Duration / Cost" and the description under the name, hidden types absent, and "Purchase New Subscription" under each table for the Reader only. An open-access and a not-online journal with payments set up showed their types the same way; there "Purchase New Subscription" led home. Live-probed 2026-12-31 on this version (Rule 26; K5 `settings`): on a journal made with "Create Journal" the header held neither "Subscriptions" nor "My Subscriptions", and neither stood among the unassigned menu items; once added, both showed only while payments were set up.

<a id="fn-td28"></a>
**td28** — Live-probed 2026-09-25 (Side effects, "Subscription Notification"; Settings bullet 12; A4): with a contact saved, a new subscription with the box ticked sent the subscriber "Subscription Notification" from the contact's name and email, naming the journal, "K1 Six - 6 months - 6.00 USD" and the username; an "Edit" with the box ticked sent a second, one without none. Without a contact, "Save" was refused with A4's message. Nothing else sent mail: a plain "Edit", "Renew", "Delete", a new type, a policies "Save", the publishing mode switched and back, and the readers' purchases, "Renew", "Purchase" and "Cancel" left the mail catcher empty but for the manual method's "Manual Payment Notification" to the principal contact. Live-probed 2026-12-31 on this version (Side effects; K4 `notify`): the same on both tabs; the email of a subscription saved as "Needs Information", and of an edit with nothing changed, began "You have now been registered as a subscriber" too (`emails.subscriptionNotify.body`).

<a id="fn-td29"></a>
**td29** — Live-probed 2026-09-25 (Side effects, expiry reminders; A8, A27): the site's schedule list shows the task at `0 0 1 * *` (monthly, on the first). Run twice by hand as the scheduler runs it (`php lib/pkp/tools/scheduler.php test --name='APP\tasks\SubscriptionExpiryReminder'`, from the application's root), on a journal with "1 Months" and "1 Weeks" before and subscriptions ending on the matching days, it stopped with a fatal error and sent nothing. Live-probed 2026-12-31 on this version (Side effects; A8, A27; K4 `reminders`): the same stop from the command line, for each of the four lists alone and with no institutional subscription; set off by a page, note f-a27. Run on 31 December with the last run put back, the page-driven task matched end dates to 31 December. By hand, on a test install: as the server's schedule starts it, the command above (it runs on any day). As a page starts it, with `[schedule] task_runner = On` and `task_runner_interval = 1` in the app's `config.inc.php` (the test installs have it off): open any page once, which stores each task's last run and starts no daily or monthly one; to make the task due, again after each run, set `lastRun` of `APP\tasks\SubscriptionExpiryReminder`, in the `site_settings` row `taskRunnerLastRunSummary`, to a time before the 1st of this month (K4 `reminders` takes 40 days off the present); wait two seconds and open a page of the journal, signed out. K4 `reminders` does all of it on a copy of the install.

<a id="fn-td30"></a>
**td30** — Live-probed 2026-12-31 on this version (Side effects, the open-access email; Settings bullet 14; A29; K4 `openaccess`, `days`): one email each to twelve roles from Journal Manager to Reader; none to a user with "Enable these types of notifications." unticked or "Do not send me an email for these types of notifications." ticked, in this journal or in another of the site, whose tab here still read on; none for an issue dated yesterday or tomorrow, an unpublished one, one opened by its "Access status" or an article's "Open Access" box. The notification was on no page of a Journal Manager, Author or Reader. The emails leave when the site's job queue next runs. The double days: note f-a29.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-31 on this version (the absence paragraph; OPS1; K1 `ops1`), as Preprint Server Manager: each choice showed "Saved", was still selected six seconds later and after another tab, and neither was selected after a reload; the visitor, the Reader, the Author and the manager then still saw "Archives" and opened the list, a preprint, its PDF and the Search page. OPS `807f78b9f5`: `AccessForm.php` offers `publishingMode`, `schemas/context.json` has no such property.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-31 on this version (Actors row 9; A16; K3 `roles`), a user whose only role is Subscription Manager on three journals, payments off, enabled and set up: each sign-in landed on the access-denied page with no side menu; the journal's address followed by "payments" opened the page, its side menu "Institutions" and "Payments" and nothing else while payments were enabled, and absent while off; "Institutions", pressed and typed, was refused. Control: the Journal Manager's "Institutions" opened. Code (ojs `1838d13871`, lib/pkp `8b5600c3fc`): `PKPTemplateManager::setupBackendPage()` puts "Start A New Submission" inside the "Editor Dashboard" and "My Submissions as Author" groups and "New Submission" on a lone Reader, none of which this role gets; OJS `TemplateManager` adds "Institutions" and "Payments" while `paymentsEnabled`.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-31 on this version (Fields, "Email"; K3 `lists`, `policies`): the column, the entry of the search form's list and the box on "Subscription Policies" all read "Email address" on this install. Code (lib/pkp `8b5600c3fc`): `user.email` is defined twice, in `locale/en/user.po` "Email" and `locale/en/common.po` "Email address", and the install decides which is read.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-31 on this version (Fields, "Cost"; K3 `types`): "Currency" arrived on an empty entry, followed by "ADB Unit of Account (XUA)", "Afghani (AFN)", "Algerian Dinar (DZD)", 178 currencies in all; "Save" with it untouched marked "This field is required." and sent nothing; "Edit" showed the saved currency. Code (ojs `1838d13871`): `SubscriptionTypeForm::fetch()` puts an empty entry before the currencies.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-31 on this version (Rule 4; K1 `none`, `noadmin`, `search`): with the third choice saved, an issue's page, "Current", "Archives", an article's page, its PDF and "Data", the "Full Issue" and the Search page gave the Reader, the Author (of that article too), the Reviewer and the Translator the access-denied page with the quoted sentence, and the visitor the Login page with no reason; every reading role, and a Site Administrator with no role in the journal, opened them all. The header lost "Current" and "Archives" for everyone and kept "Search". Control: with open access saved, before and after, all opened.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-31 on this version (Rule 7; K1 `noissue`): an unpublished article's "Issue" page read "This has not been scheduled for publication in an issue." with "Assign to Issue"; "Schedule For Publication" offered a blank line and the issues, and "Save" with the blank was refused with "The issue for this publication could not be found.", also on a journal with no issue. An article removed from an issue's "Table of Contents" became "Unscheduled", and its page and PDF answered "404 Not Found" to the visitor and the Reader. Code (ojs `1838d13871`): `ArticleHandler::userCanViewGalley()` serves only a published submission in a published issue; `TocGridHandler` unpublishes an article it removes.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-31 on this version (Rule 19; K3 `dates`, `format`), both date boxes: "2027-02-30" was stored as 2027-02-03 by "Create" and "Edit". "2027-99-99", "31-12-2027" and "31/12/2027" (the box drops the slashes, and letters cannot be typed) were refused on "Create" with the required message, and on "Edit" closed the window with "Your changes have been saved." and the old date kept. With the short date "d.m.Y", "06.03.2027" was stored as 6 March. Control: a day picked in the calendar and one typed in the box's own format were stored right.

<a id="fn-f-a1"></a>
**f-a1** — Seen by the Navigation menus and Issues claim checks, 2026-09-23 and 2026-09-25 (seed-facts: "Settings › Distribution › "Access" shows no "Publishing Mode" choice ticked on `publicknowledge` or on a scratch journal, so both publish openly"), and live-probed 2026-09-25 (td4): no choice selected, the journal's galleys open to a visitor with no lock, the issue window without "Access", "Delayed Open Access" hidden. Mechanism: note d.

<a id="fn-f-a2"></a>
**f-a2** — Live-probed 2026-09-25 (td12). The entry stood on `SubscriptionTypesGridHandler::updateSubscriptionType()` answering `new JSONMessage(false)` on a failed `SubscriptionTypeForm::validate()`; the screen shows the validator's message (`manager.subscriptionTypes.form.costNumeric`, `.durationNumeric`) as a notice all the same.

<a id="fn-f-a3"></a>
**f-a3** — Live-probed 2026-09-25 (td14). `subscriptionPolicyForm.tpl`'s `required=true` puts the browser-side required check on the three fields, so the page sends nothing while one is empty; `SubscriptionPolicyForm` itself still validates only the email's format.

<a id="fn-f-a4"></a>
**f-a4** — `manager.subscriptions.form.subscriptionContactRequired` (OJS `locale/en/manager.po`); the fields are `subscriptionName` and `subscriptionEmail` of `SubscriptionPolicyForm`. Live-probed 2026-09-25 (td28): the refusal verbatim at the window's top.
Issue report: [pkp-e2e#401](https://github.com/pkp/e2e/issues/401) ([docs/issues/U51-A4-subscription-email-refusal-names-setup.md](../../../../docs/issues/U51-A4-subscription-email-refusal-names-setup.md)).

<a id="fn-f-a5"></a>
**f-a5** — `ArticleHandler::userCanViewGalley()` redirects a signed-in reader to `about/subscriptions` (note e), and `AboutHandler::subscriptions()` redirects to the journal index while payments are not configured (note f). Live-probed 2026-09-25 (td8): the home page, no notice.

<a id="fn-f-a6"></a>
**f-a6** — Only `fulfillQueuedPayment()` writes the completed payment that `OJSCompletedPaymentDAO::hasPaidPurchaseArticle()` / `hasPaidPurchaseIssue()` read; its callers are the PayPal plugin and the submission-fee endpoints (note o). The manual plugin's `notify` fulfils nothing. Live-probed 2026-09-25 (td26), article and issue.

<a id="fn-f-a7"></a>
**f-a7** — `IssueHandler::_setupIssueTemplate()` (ojs `1838d13871`) computes `hasAccess` from `subscribedUser($user, $journal)` (no submission, so no `canPreview()`), `subscribedDomain()` and a paid issue; the partial-expiry flags it assigns (`issueExpiryPartial`, `articleExpiryPartial`) are read by no template. Live-probed 2026-09-25 (td9, td21): the managers, Section Editor, Copyeditor, Subscription Manager, the article's Author and a reader under "Partial expiry" saw the padlock and opened the galley. Live-probed 2026-12-31 on this version (note td21; K2 `who`, `buy`): the same groups, the article's buyer (note p), and the home page's current issue for a Journal Manager, Section Editor, Subscription Manager and the article's Author.
Issue report: [pkp-e2e#394](https://github.com/pkp/e2e/issues/394) ([docs/issues/U51-A7-issue-contents-lock-galleys-reader-can-open.md](../../../../docs/issues/U51-A7-issue-contents-lock-galleys-reader-can-open.md)).

<a id="fn-f-a8"></a>
**f-a8** — pkp/pkp-lib#11683, OJS commit `b795decf26` (2025-08-13, "fix schedule task frequency") changed `SubscriptionExpiryReminder` from `daily()` to `monthlyOn(1)`; `sendJournalReminders()` still matches one end date per run (note n) and `executeActions()` still simulates the missing days of short months, which only a daily run needs. The pre-Laravel `registry/scheduledTasks.xml` read `<frequency day="1"/>` for this task. Live-probed 2026-09-25 (td29): the schedule list shows `0 0 1 * *`; the exact-day matching could not be seen, as the task fails first (f-a27). Live-probed 2026-12-31 on this version (K4 `days`, the version's own task with the day moved over every day of 2027): 17 end dates reached for "1 Months" before; run daily, no end date in December for the reminders before expiry, nor the 31sts for the weeks-before one. The matching day itself was received: note t.
Issue report: [pkp-e2e#405](https://github.com/pkp/e2e/issues/405) ([docs/issues/U51-A8-expiry-reminders-reach-few-subscribers.md](../../../../docs/issues/U51-A8-expiry-reminders-reach-few-subscribers.md)).

<a id="fn-f-a9"></a>
**f-a9** — `purchaseIndividualSubscription.tpl` has no `common/formErrors.tpl` include (the institutional page has one); `UserHandler::payPurchaseSubscription()` re-displays the form on a failed `validate()`. Live-probed 2026-09-25 (td16).
Issue report: [pkp-e2e#388](https://github.com/pkp/e2e/issues/388) ([docs/issues/U51-A9-individual-purchase-refusal-says-nothing.md](../../../../docs/issues/U51-A9-individual-purchase-refusal-says-nothing.md)).

<a id="fn-f-a10"></a>
**f-a10** — `userSubscriptions.tpl` offers `{journal}/user/purchaseSubscription/{individual|institutional}/{id}` (the purchase address, `{id}` the subscription's) on an `ACTIVE` subscription; `UserIndividualSubscriptionForm::execute()` (and the institutional one) set the existing subscription's status to `AWAITING_MANUAL_PAYMENT` (or `_ONLINE_`) and both dates to today before any payment. Live-probed 2026-09-25 (td18), individual and institutional. Live-probed 2026-12-31 on this version (K5 `status`): a signed-out visitor at the institution's address opened the PDF before "Continue" and got the Login page after.
Issue report: [pkp-e2e#398](https://github.com/pkp/e2e/issues/398) ([docs/issues/U51-A10-purchase-on-active-subscription-removes-access.md](../../../../docs/issues/U51-A10-purchase-on-active-subscription-removes-access.md)).

<a id="fn-f-a11"></a>
**f-a11** — `UserInstitutionalSubscriptionForm::execute()` calls `Repo::institution()->add()` for a new `Institution` on every save, then points the subscription at it. Live-probed 2026-09-25 (td17, td18): two "Tide University" rows after two purchases, a second "K3 Uni B" after "Purchase" on an existing one.
Issue report: [pkp-e2e#400](https://github.com/pkp/e2e/issues/400) ([docs/issues/U51-A11-institutional-purchase-adds-institution-each-time.md](../../../../docs/issues/U51-A11-institutional-purchase-adds-institution-each-time.md)).

<a id="fn-f-a12"></a>
**f-a12** — `UserHandler::purchaseSubscription()` has no sign-in check: with no user, `$user->getId()` is called on nothing as the handler builds its arguments: on the individual path the argument to `subscriptionExistsByUserForJournal()`, on the institutional path the argument to the `UserInstitutionalSubscriptionForm` constructor; `UserHandler::payMembership()` fails the same way on the argument to `createQueuedPayment()`. The page router authorises page requests by default. Live-probed 2026-09-25 (td19): signed out, `GET {journal}/user/purchaseSubscription/individual` and `GET …/institutional` answered HTTP 500 with an empty body. The membership address is typed, no page linking to it: `{journal}/user/payMembership` (note f-a33). Live-probed again 2026-12-08 (OJS `main` `baf7bfcec1`, two runs; kept script `shared/playwright/checks/U51/I08B/i08b.js`): signed out, both purchase addresses (on a journal with types and on one with payments set up and no type) and `{journal}/user/payMembership` answered HTTP 500 with an empty page, the log reading "Uncaught Error: Call to a member function getId() on null in …/pages/user/UserHandler.php" each time; the membership request added no queued payment. Live-probed 2026-12-31 on this version (K5 `buyind`, two runs), the session ended while the page stood open: "Save" on "Purchase Individual Subscription" (`POST {journal}/user/payPurchaseSubscription/individual/`) and "Renew" on "My Subscriptions" (`GET {journal}/user/payRenewSubscription/individual/{id}`) each answered HTTP 500 with an empty page, and nothing was stored.
Issue report: [pkp-e2e#358](https://github.com/pkp/e2e/issues/358) ([docs/issues/U52-A9-membership-address-signed-out-blank-page.md](../../../../docs/issues/U52-A9-membership-address-signed-out-blank-page.md)).

<a id="fn-f-a13"></a>
**f-a13** — `block.tpl` gates the awaiting lines on `$paymentsEnabled && $acceptSubscriptionPayments`; `SubscriptionBlockPlugin` assigns only `acceptSubscriptionPayments`, so the awaiting lines show only where the page itself assigns `paymentsEnabled` ("My Subscriptions"). A manual purchase stores `dateEnd` as today at midnight (note f), which `Subscription::isExpired()` reads as passed. Live-probed 2026-09-25 (td20). Live-probed 2026-12-31 on this version (K5 `block`): the same, and with payments off the dates on "My Subscriptions" too.
Issue report: [pkp-e2e#387](https://github.com/pkp/e2e/issues/387) ([docs/issues/U51-A13-A26-subscription-block-status-wrong.md](../../../../docs/issues/U51-A13-A26-subscription-block-status-wrong.md)).

<a id="fn-f-a14"></a>
**f-a14** — `galley_link.tpl` leaves a non-PDF galley unlocked under `$restrictOnlyPdf`; `ArticleHandler::userCanViewGalley()` lets a non-PDF galley through only inside the `purchaseArticleEnabled() || membershipEnabled()` branch, and `IssueHandler::userCanViewGalley()` inside `purchaseIssueEnabled() || membershipEnabled()` (note e). Live-probed 2026-09-25 (td23). Live-probed 2026-12-31 on this version (K1 `pdfonly`, K2 `settings`): with "Purchase Article" alone the articles' HTML and "Data" opened and the "Full Issue" HTML was refused, unlocked; with "Purchase Issue" alone the reverse; with "Association Membership" alone both opened.
Issue report: [pkp-e2e#385](https://github.com/pkp/e2e/issues/385) ([docs/issues/U51-A14-non-pdf-galley-shown-open-refused.md](../../../../docs/issues/U51-A14-non-pdf-galley-shown-open-refused.md)).

<a id="fn-f-a15"></a>
**f-a15** — `manager.subscriptionPolicies.xMonths` "{$x} Months" and `.xWeeks` "{$x} Weeks" (OJS `locale/en/manager.po`) serve every count from 1, in `AccessForm` and `SubscriptionPolicyForm`. Live-probed 2026-09-25 (td4, td14).
Issue report: [pkp-e2e#391](https://github.com/pkp/e2e/issues/391) ([docs/issues/U51-A15-month-week-lists-read-1-months.md](../../../../docs/issues/U51-A15-month-week-lists-read-1-months.md)).

<a id="fn-f-a16"></a>
**f-a16** — OJS `TemplateManager` adds the side menu's "Institutions" (`management/settings/institutions`) in the same step as "Payments", for every role that gets "Payments", the Subscription Manager included; the Institutions page itself is a management page the role cannot open. Live-probed 2026-09-25 (td3), on three scratch journals, by the menu and by the address. Live-probed 2026-12-31 on this version (K3 `roles`, `institutions`): the same refusal; the Journal Manager, the Editor and the Production Editor each opened "Institutions" with "Add Institution".
Issue report: [pkp-e2e#393](https://github.com/pkp/e2e/issues/393) ([docs/issues/U51-A16-subscription-manager-offered-institutions-refused.md](../../../../docs/issues/U51-A16-subscription-manager-offered-institutions-refused.md)).

<a id="fn-f-a17"></a>
**f-a17** — `AccessForm`'s select gives "Disabled" the value 0; a fresh journal stores no `delayedOpenAccessDuration`, which matches no option, so the box shows empty; `IssueGridHandler::publishIssue()` treats an empty value as disabled (note m). Live-probed 2026-09-25 (td4): the save posted `delayedOpenAccessDuration=` with the box untouched.
Issue report: [pkp-e2e#392](https://github.com/pkp/e2e/issues/392) ([docs/issues/U51-A17-delayed-open-access-box-empty.md](../../../../docs/issues/U51-A17-delayed-open-access-box-empty.md)).

<a id="fn-f-a18"></a>
**f-a18** — The article page lists the file under "Additional Files" through the supplementary link (`a.obj_galley_link_supplementary`), which keeps the file glyph where a restricted galley link gets the padlock; `ArticleHandler::download()` refuses it like any galley (note e). Live-probed 2026-09-25 (td6). Live-probed 2026-12-31 on this version: note td6.
Issue report: [pkp-e2e#395](https://github.com/pkp/e2e/issues/395) ([docs/issues/U51-A18-additional-file-no-padlock-refused.md](../../../../docs/issues/U51-A18-additional-file-no-padlock-refused.md)).

<a id="fn-f-a19"></a>
**f-a19** — `galley_link.tpl` prints `reader.purchasePrice` whenever a fee and a currency are passed; `article_details.tpl`, `article_summary.tpl` and `issue_toc.tpl` pass the journal's saved `purchaseArticleFee` / `purchaseIssueFee` without asking whether payments are configured, while the purchase itself needs `purchaseArticleEnabled()` / `purchaseIssueEnabled()` (note o). Live-probed 2026-09-25 (td6, td8).
Issue report: [pkp-e2e#396](https://github.com/pkp/e2e/issues/396) ([docs/issues/U51-A19-locked-link-fee-while-payments-off.md](../../../../docs/issues/U51-A19-locked-link-fee-while-payments-off.md)).

<a id="fn-f-a20"></a>
**f-a20** — `IssueHandler::userCanViewGalley()` enters its purchase branch on `purchaseIssueEnabled() || membershipEnabled()` and then queues a `PAYMENT_TYPE_PURCHASE_ISSUE` payment of the (empty) issue fee (note e); the article side leads to the "Subscriptions" page in the same case. Live-probed 2026-09-25 (td8), on two journals. Live-probed 2026-12-31 on this version (K2 `pay`): with a membership fee alone the Login message named a purchase for the article and the "Full Issue"; signed in there, the Reader landed on "Subscriptions" and on the "Purchase Issue Fee" page with no "Fee" line.
Issue report: [pkp-e2e#386](https://github.com/pkp/e2e/issues/386) ([docs/issues/U51-A20-full-issue-asks-fee-of-no-amount.md](../../../../docs/issues/U51-A20-full-issue-asks-fee-of-no-amount.md)).

<a id="fn-f-a21"></a>
**f-a21** — `SubscriptionForm` checks each date's presence and range (note h) but not their order. Live-probed 2026-09-25 (td11): start 2026-12-01, end 2026-01-01, saved and listed so.
Issue report: [pkp-e2e#402](https://github.com/pkp/e2e/issues/402) ([docs/issues/U51-A21-subscription-end-before-start-saved.md](../../../../docs/issues/U51-A21-subscription-end-before-start-saved.md)).

<a id="fn-f-a22"></a>
**f-a22** — `SubscriptionDAO::applySearchFilters()` maps given name, family name, username and email to columns; the institutional fields have no mapping (`default => null`), so the filter is dropped. Membership, reference number and notes are mapped there, yet the screen returned the whole list for them too. Live-probed 2026-09-25 (td10), on two journals, "contains" and "is".
Issue report: [pkp-e2e#397](https://github.com/pkp/e2e/issues/397) ([docs/issues/U51-A22-subscription-search-fields-narrow-nothing.md](../../../../docs/issues/U51-A22-subscription-search-fields-narrow-nothing.md)).

<a id="fn-f-a23"></a>
**f-a23** — `AboutHandler::subscriptions()` checks only the payment setup (note f) and the template offers "Purchase New Subscription" to any signed-in visitor, while `UserHandler::purchaseSubscription()` redirects to the index outside `PUBLISHING_MODE_SUBSCRIPTION`. Live-probed 2026-09-25 (td27), on an open-access and a not-online journal.
Issue report: [pkp-e2e#389](https://github.com/pkp/e2e/issues/389) ([docs/issues/U51-A23-purchase-link-on-open-journal-leads-home.md](../../../../docs/issues/U51-A23-purchase-link-on-open-journal-leads-home.md)).

<a id="fn-f-a24"></a>
**f-a24** — `userSubscriptions.tpl` and the block link to `about/subscriptions`, which redirects to the journal index while payments are not configured (note f). Live-probed 2026-09-25 (td20, td25).
Issue report: [pkp-e2e#390](https://github.com/pkp/e2e/issues/390) ([docs/issues/U51-A24-subscription-offer-links-lead-home-payments-off.md](../../../../docs/issues/U51-A24-subscription-offer-links-lead-home-payments-off.md)).

<a id="fn-f-a25"></a>
**f-a25** — `UserInstitutionalSubscriptionForm::initData()` fills `ipRanges` with `$institution->getIPRanges()`, an array, which the text box prints as "Array"; the IP check then refuses it. Live-probed 2026-09-25 (td18).
Issue report: [pkp-e2e#399](https://github.com/pkp/e2e/issues/399) ([docs/issues/U51-A25-institutional-purchase-ip-ranges-read-array.md](../../../../docs/issues/U51-A25-institutional-purchase-ip-ranges-read-array.md)).

<a id="fn-f-a26"></a>
**f-a26** — `block.tpl` has lines only for the two awaiting statuses (note f-a13); any other status falls through to the date lines (`isNonExpiring()`, `isExpired()`, else "Expires: {date}"). Live-probed 2026-09-25 (td20): "Needs Approval", "Needs Information" and "Other, See Notes" read "Expires: 2027-09-25" in the block while "My Subscriptions" read "Inactive" and the PDF led to the "Subscriptions" page. Live-probed 2026-12-31 on this version: note td20; the block looks at the end date alone.
Issue report: [pkp-e2e#387](https://github.com/pkp/e2e/issues/387) ([docs/issues/U51-A13-A26-subscription-block-status-wrong.md](../../../../docs/issues/U51-A13-A26-subscription-block-status-wrong.md)).

<a id="fn-f-a27"></a>
**f-a27** — Live-probed 2026-09-25 (td29): the scheduled task `SubscriptionExpiryReminder`, run with no request, died with "Call to a member function getPrimaryLocale() on null" in `InstitutionalSubscriptionDAO::getInstitutionNameFetchParameters()` (the request's context is missing when the site's timer runs it); its task log holds "Task process started." and nothing after, twice. Live-probed 2026-12-31 on this version (K4 `reminders`, two runs). From the command line, and on a page opened outside any journal: the same fatal error, before any database query, so whatever the database, and no email. On a page of a journal (which answered 200): the individual subscribers matching the first set list of the first journal requiring subscriptions got their email, then the task stopped with "SQLSTATE[22P02] invalid input syntax for type numeric: "name"": `InstitutionalSubscriptionDAO::getByDateEnd()` puts the parameters of its WHERE before those of its joins, and the query runs only when the institutional list is read. That half was seen on PostgreSQL only; by the code MySQL and MariaDB may raise no error there.
Issue report: [pkp-e2e#404](https://github.com/pkp/e2e/issues/404) ([docs/issues/U51-A27-expiry-reminder-task-stops-with-error.md](../../../../docs/issues/U51-A27-expiry-reminder-task-stops-with-error.md)).

<a id="fn-f-a28"></a>
**f-a28** — Test run 2026-09-25 (Rule 19; scenario 6). The four answers to "Save" were: "A user is required. A subscription start date is required. A subscription end date is required." (no user, no dates); then, Nova chosen, "A subscription start date is required." and "A subscription end date is required." again, the boxes now reading today's date; then, Sam chosen, today's date typed into "Start date" and next year's into "End date", "This user already has a subscription for this journal. A subscription start date is required."; then, Nova chosen, "A subscription start date is required.", the window staying open. A probe the same day read the fields after each step: from the first refusal on, the visible boxes held today's date while the values the window sends were empty; typing today's date left the sent start date empty, next year's end date was sent. The boxes are jQuery UI date pickers: lib/pkp `js/controllers/form/FormHandler.js` renames the visible box to `{name}-removed` and sends a hidden copy under the field's name (`templates/payments/individualSubscriptionForm.tpl`, `dateStart`/`dateEnd` with class `datepicker`). Live-probed 2026-12-31 on this version: note td11.
Issue report: [pkp-e2e#403](https://github.com/pkp/e2e/issues/403) ([docs/issues/U51-A28-refused-form-date-box-shows-today.md](../../../../docs/issues/U51-A28-refused-form-date-box-shows-today.md)).

<a id="fn-f-a29"></a>
**f-a29** — Test run 2026-10-01 (Side effects; scenario 12), OJS main (ojs `bade233f73`, lib/pkp `2e377d27fc`): after the scheduled task `APP\tasks\OpenAccessNotification` ran once and the jobs ran, the mail catcher held two emails "Free to read: Vol. 1 No. 1 (2026) of {journal} is now open access" for the Reader and two for the Journal Manager (one expected). Seen on the VM on a reset database and on every OJS CI run of 2026-10-01; the same check passed on every run of 2026-09-30. Mechanism (code read): `executeActions()` calls `sendNotifications()` for today, then, on the 1st of a month whose previous month is in `$shortMonths = [2,4,6,9,11]`, again for a simulated 31st of that month, and on 1 March for a simulated 30 February and, unless `date('L', mktime(0, 0, 0, 0, 0, $year))` (which reads the previous year) says leap, 29 February. `sendNotifications()` matches `strtotime($openAccessDate) == mktime(0, 0, 0, $month, $day, $year)`; PHP's `mktime()` rolls 31 April, June, September and November over to the 1st of the next month, 29 February of a common year and 30 February of a leap year to 1 March, so an issue opening today matches twice and gets two `OpenAccessMailUsers` batches. In the year after a leap year the 29th is skipped and 30 February falls on 2 March, so 1 March sends once. Only 1 October was driven; the other days are read in the code and checked against PHP's date arithmetic. The simulation dates from the task's first version (OJS `b33af3e5a5`, 2006-04-18, then with the list `2,4,6,8,10,12`); the task runs daily (`classes/scheduler/Scheduler.php`, `daily()`). Live-probed 2026-12-31 on this version (K4 `days`, the version's own task with the day moved): emails received for 1, 2 and 3 March, 1 April and 1 May 2027, and 29 February and 1 March 2028; the task's date arithmetic run over every day of 2027 to 2030 gives two emails for the days Side effects lists and one for every other, 3 March 2028 among them. A Reader was refused the PDFs of the issues announced early.
Issue report: [pkp-e2e#406](https://github.com/pkp/e2e/issues/406) ([docs/issues/U51-A29-open-access-email-sent-twice.md](../../../../docs/issues/U51-A29-open-access-email-sent-twice.md)).

<a id="fn-f-a33"></a>
**f-a33** — `dateEndMembership` is not a property of `lib/pkp/schemas/user.json`. `EntityDAO::_update()` passes the user through `PKPSchemaService::sanitize()`, which drops it, so `OJSPaymentManager::fulfillQueuedPayment()` (the PayPal path; note o) stores nothing; `EntityDAO::fromRow()` loads only the settings the schema names, so `ArticleHandler::userCanViewGalley()` and `IssueHandler::userCanViewGalley()` read null for it (note e). The manual method's `notify` fulfils nothing (note o). OJS 3.3 read and wrote it with `getSetting()`/`updateSetting()` on `user_settings`; the 3.4 entity DAOs (`getData()`) broke it, and stable-3_5_0 and main read `getData()`. Live-probed 2026-11-23 (Settings bullet 7; Rule 11; A33), OJS main, two runs on scratch journals requiring subscriptions with "Manual Fee Payment" set up, an "Association Membership" fee of 7 and one published issue with a "Full Issue" PDF and an article PDF. A Reader who typed the journal's address followed by `user/payMembership` got "Manual Fee Payment" for an "Individual Membership Fee" of "7.00 (USD)" and pressed "Send notification of payment" ("Payment notification sent"; the principal contact got the "Manual Payment Notification"). The "Payments" tab read "No Items" for the Journal Manager and the Subscription Manager, "Individual Subscriptions" did not list the Reader, and no `completed_payments` row or membership setting was written. Before and after, the article PDF sent the Reader to the "Subscriptions" page and the "Full Issue" to "Manual Fee Payment" for a "Purchase Issue Fee" with no "Fee" line. A second Reader with a `dateEndMembership` a year ahead written into `user_settings` by hand was refused the same way, and no Profile tab nor "My Subscriptions" showed the date. Controls: a Reader with an active individual subscription opened both PDFs in the viewer; a Reader who bought an individual type was refused while it read "Awaiting Manual Payment" and opened both once the Journal Manager edited it to "Active". The PayPal store end needs the outside service and rests on the code above.
Issue report: [pkp-e2e#1111](https://github.com/pkp/e2e/issues/1111) ([docs/issues/U51-A33-paid-member-refused-restricted-galleys.md](../../../../docs/issues/U51-A33-paid-member-refused-restricted-galleys.md)).

<a id="fn-f-a34"></a>
**f-a34** — `templates/frontend/pages/purchaseIndividualSubscription.tpl` builds the form's action as `{url op="payPurchaseSubscription" path="individual"|to_array:$subscriptionId}`. Opened with no subscription in the address (`UserHandler::purchaseSubscription()` for a user without an individual subscription), `$subscriptionId` is null, so the path array holds a null and `PKPPageRouter::url()`'s `array_map(rawurlencode(...), $path)` raises `E_DEPRECATED`; the form's address ends in a slash (`…/payPurchaseSubscription/individual/`), which `payPurchaseSubscription()` accepts as no id. `purchaseInstitutionalSubscription.tpl` adds the id only under `{if $subscriptionId}`. The line reaches the test installs' server log because the render runs under the template manager's own error level (note f-a35), not the PHP setting that drops deprecations. First seen 2026-12-04 in a plugin-review sandbox's PHP log (OJS `stable-3_5_0` `e8084ea26d`, not driven since; the template and the router read the same on `main`). Live-probed 2026-12-08 (Side effects, "In the server's log"; Rules 28, 31; OJS `main` `baf7bfcec1`, scratch journals, two runs; kept script `shared/playwright/checks/U51/I08B/i08b.js`): `PHP Deprecated:  rawurlencode(): Passing null to parameter #1 ($string) of type string is deprecated in …/lib/pkp/classes/core/PKPPageRouter.php` came on each opening, by a Reader's "Purchase New Subscription", the address typed, a second Reader, the Journal Manager, and on a journal with payments set up and no type; the request replayed through the PHP CLI with `E_ALL` in the Reader's session printed the same and rendered the page. A Reader with an active subscription pressing "Purchase" opened `…/purchaseSubscription/individual/{id}`, whose form posts to `…/payPurchaseSubscription/individual/{id}`, and wrote nothing; "Purchase Institutional Subscription" wrote nothing, log and CLI alike. "Save" on the page posted to the slash address and showed "Manual Fee Payment", "Subscription Fee (I08B Individual)" and "10.00 (USD)"; the subscription was stored "Awaiting Manual Payment" with today as start and end. Live-probed 2026-12-31 on this version (K5 `log`): the same line on a reload and on a refused "Save". The log on a test install is `lines/stable-3_5_0/apps/ojs/playwright/.server-logs/server-<port>.log`, the port that of the address the browser opens (the probe servers': `server-<port>-probe.log`).

<a id="fn-f-a35"></a>
**f-a35** — `templates/frontend/pages/userSubscriptions.tpl` compares each subscription's status with `\APP\subscription\Subscription::SUBSCRIPTION_STATUS_AWAITING_ONLINE_PAYMENT`, `…_AWAITING_MANUAL_PAYMENT`, `…_ACTIVE` and `…_NEEDS_APPROVAL`, eleven times, and the class is not registered with Smarty. Smarty's template parser (`smarty_internal_templateparser.php`) raises each as `E_USER_DEPRECATED` while it compiles the template, so the lines come only on the render that compiles it; `PKPTemplateManager` sets Smarty's level to `E_ALL & ~E_NOTICE & ~E_WARNING`. Compiled templates are kept site-wide (`cache/t_compile`) until the template cache is emptied, so which opening counts as the first follows that cache, as for Site Settings (U60 note f-a13); the runs saw it on each run's newly created journal and did not separate the two. The first line reads `PHP Deprecated:  Using unregistered static method "\APP\subscription\Subscription::SUBSCRIPTION_STATUS_AWAITING_ONLINE_PAYMENT" in a template is deprecated and will be removed in a future release. Use Smarty::registerClass to explicitly register a class for access.` Live-probed 2026-12-08 (Side effects, "In the server's log"; Rule 27; OJS `main` `baf7bfcec1`, two runs, each on a new scratch journal; kept script `shared/playwright/checks/U51/I08B/i08b.js`): a Reader's first opening wrote 11 lines; four later openings on the same journal, by that Reader, a second Reader and a Reader with an active subscription, wrote none; the page's text was the same each time. Live-probed 2026-12-31 on this version (K5 `cache`, `log`): after "Delete Template Cache" the first opening on any journal wrote eleven lines, a second none, and the first on a journal created afterwards none, so the trigger is the emptied cache. The first page of each journal with the "Subscription" block placed wrote two (`plugins/blocks/subscription/templates/block.tpl`), the Login page included, and again after the cache was emptied.

<a id="fn-f-a36"></a>
**f-a36** — Mechanism and drive: note s. The same mailer fault was driven on this version on 2026-12-30 for "Notify" and "Assign" ([Stage participants](U35-stage-participants.md#a22), its A22).

<a id="fn-f-a37"></a>
**f-a37** — Live-probed 2026-12-31, on this version only (K3 `lists`), both subscription windows and the subscription type window: Escape and a press on the page beside the window, the caret in the changed box, closed it with no question and nothing was saved; with the caret out of the box, and with "Close" either way, the question came.

<a id="fn-f-a38"></a>
**f-a38** — Live-probed 2026-12-31, on this version only (K1 `doa`), the button pressed on 2026-12-31 with "2 Months" saved: the issue's "Access" tab read "2027-03-03"; "60 Months" gave "2031-12-31". `IssueGridHandler::publishIssue()` hands `mktime()` the publishing day with the later month (ojs `1838d13871`). It shows only on a day the month reached lacks.

<a id="fn-f-a39"></a>
**f-a39** — Live-probed 2026-12-31, on this version only (K1 `fees`): a fee of 5 on "Purchase Article" alone gave "Requires Subscription or Fee PDF" on "Full Issue", which led the Reader to "Subscriptions"; a fee of 20 on "Purchase Issue" alone gave "Requires Subscription PDF (USD 20)", which led to "Manual Fee Payment". `galley_link.tpl` asks `$purchaseArticleEnabled` for every galley (note l).

<a id="fn-f-a40"></a>
**f-a40** — Live-probed 2026-12-31, on this version only (K2 `buy`), the purchases planted as `completed_payments` rows (note p): with "Purchase Article" emptied and "Purchase Issue" kept, the article's buyer saw unlocked links on the article's page and was sent to "Subscriptions"; with "Purchase Issue" emptied and "Purchase Article" kept, the issue's buyer got the "Purchase Article Fee" page; with both empty, both were sent to "Subscriptions", the issue's buyer from "Full Issue" too, its link unlocked. `hasPaidPurchaseIssue()` is asked only while `purchaseIssueEnabled()`, the paid article only inside `purchaseArticleEnabled() || membershipEnabled()` (note e).

<a id="fn-f-a41"></a>
**f-a41** — Live-probed 2026-12-31, on this version only (K3 `window`, K5 `reopen`): new and edited institutional subscriptions of a type edited to ask for membership were refused with the quoted notice, and saved once the option was unticked on the type; one bought and paid by a Reader with a membership typed could not be made "Active". `SubscriptionForm` asks for `membership` (`manager.subscriptions.form.membershipRequired`), and `institutionalSubscriptionForm.tpl` has no such field.

<a id="fn-f-a42"></a>
**f-a42** — Live-probed 2026-12-31, on this version only (K3 `window`, K5 `buyinst`): "library.museum", "college.academy" and "uni-lib.example.online" were refused in the managers' window, "library.museum" on "Purchase Institutional Subscription"; "lib.example.org", "lib.sfu.ca" and "lib.dome.org" were taken. The `domain` check of `InstitutionalSubscriptionForm` and of `UserInstitutionalSubscriptionForm` allows an ending of two to four letters (`[A-Z]{2,4}`).

<a id="fn-f-a43"></a>
**f-a43** — Live-probed 2026-12-31, on this version only (K3 `format`, `manage`): 31 January renewed for one month ended on 3 March, 31 August for six months on 2 March, and an ended one renewed on 31 December for six months on 1 July; 15 July for six months on 15 January. `SubscriptionDAO::_renewSubscription()` hands `mktime()` the old day with the later month.

<a id="fn-f-a44"></a>
**f-a44** — Live-probed 2026-12-31, on this version only (K2 `policy`, three runs): a second version published today closed the article's PDF, and the first version's page and PDF, to the visitor at the institution's address and left all open to the former individual subscriber; an unpublished second version changed nothing. `IssueAction::subscribedDomain()` reads the date of `getCurrentPublication()`, `subscribedUser()` accepts any one of the submission's publications.

<a id="fn-f-a45"></a>
**f-a45** — Live-probed 2026-12-31, on this version only (K2 `policy`, three runs): in an issue dated in time every link of the table of contents was unlocked, and the article dated after the end led the visitor to Login; in a later issue the article dated in time showed the padlock and opened. The article pages showed the lock as the galley answered. `IssueHandler::_setupIssueTemplate()` asks `subscribedDomain()` with the issue alone, `ArticleHandler::userCanViewGalley()` with the article.

<a id="fn-f-a46"></a>
**f-a46** — Live-probed 2026-12-31, on this version only (K3 `policies`): greyed with payments off and with "Enable" ticked and no method set up, live once the manual method had its instructions, with every fee empty. The note is `manager.subscriptionPolicies.onlinePaymentDisabled` (note j).

<a id="fn-f-a47"></a>
**f-a47** — Live-probed 2026-12-31, on this version only (K5 `status`): subscriptions of the second and the non-expiring institutional type arrived on the first, "K5 Institutional", and after the "IP ranges" were retyped "Continue" showed "Subscription Fee (K5 Institutional)" and stored that type with dates. `UserInstitutionalSubscriptionForm::initData()` fills neither the type nor the membership.

<a id="fn-f-a48"></a>
**f-a48** — Live-probed 2026-12-31, on this version only (K5 `reopen`), individual and institutional: the page arrived on the first public type, the reader's own not in the list, and saving stored the public type. Both purchase forms list `getByInstitutional(…, false)`, the public types (note f).

<a id="fn-f-a49"></a>
**f-a49** — Live-probed 2026-12-31, on this version only (K5 `pages`), individual and institutional: the "Subscription Type" list was empty; "Save" brought the individual page back with nothing said, and "Continue" sent nothing. The "Subscriptions" page showed its heading alone. `UserHandler::subscriptions()` offers the link while any type exists, hidden ones included (`subscriptionTypesExistByInstitutional()`).

<a id="fn-f-a50"></a>
**f-a50** — Live-probed 2026-12-31, on this version only (K4 `reminders`), the email for a month and for a week before the end, as received. `SubscriptionExpiresSoon` is the one subscription email whose constructor does not call `setupSubscriptionTypeVariables()`.

<a id="fn-f-a51"></a>
**f-a51** — Live-probed 2026-12-31, on this version only (K5 `lastday`, two runs), with payments set up: active subscriptions ending that day read "Expired: 2026-12-31" with "Renew" and "Purchase" on "My Subscriptions", individual (one typed by the Journal Manager in the window among them) and institutional. The block read the same for the individual one on the home page, the article's page, the issue's page and "My Subscriptions"; at the institution's address it read "Access provided by: {institution}". The PDF opened for the individual subscriber and, at the institution's address, for a visitor, a Reader with no subscription and the subscriber. Ending the day before, each read "Expired: 2026-12-30" and the PDF was refused; ending the day after, "Expires: 2027-01-01" and it opened. The end is stored as 23:59:59 of its day, which the access check uses; `SubscriptionDAO` reads it back through `dateFromDB()`, without the time, so `Subscription::isExpired()` compares the day's midnight with the present moment. A13's fresh purchase, which ends on the day it is made, reads "Expired" by the same comparison.

<a id="fn-f-ops1"></a>
**f-ops1** — Live-probed 2026-09-23 by the Navigation menus claim check (its OPS2): "Saved" shown, the next load with neither choice marked, "Archives" still in the header; the Search claim check saw every role still reach the Search page. Live-probed 2026-09-25 (td1) on a scratch server: "OPS will not be used…" and "The server will provide open access…" each saved with "Saved" and came back unselected; with the second saved, the visitor and the Reader still saw "Archives", the preprint page and its PDF. OPS `schemas/context.json` has no `publishingMode`, so the context API drops the value (note b); OPS `OpsServerMustPublishPolicy` and the archive header still read it. Live-probed 2026-12-31 on this version: note v1.
Issue report: [pkp-e2e#380](https://github.com/pkp/e2e/issues/380) ([docs/issues/U51-OPS1-posting-mode-says-saved-keeps-nothing.md](../../../../docs/issues/U51-OPS1-posting-mode-says-saved-keeps-nothing.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Access" tab: "Publishing Mode", "Delayed Open Access", "Save" (OJS; the OPS tab's "Posting Mode") | Settings › Distribution › "Access" | AFFM-096 |
| "Payments" page and its tab bar | side menu › "Payments" (`{journal}/payments`) | ROUTE-046 · AFFM-172 |
| "Individual Subscriptions" list | "Payments" › "Individual Subscriptions" | GRID-080 · GRID-082 |
| "Institutional Subscriptions" list | "Payments" › "Institutional Subscriptions" | GRID-081 · GRID-082 |
| "Create New Subscription" | either subscription list | AFFM-173 |
| Subscription list search form | either subscription list | AFFM-174 |
| Row "Edit", "Renew", "Delete" | a subscription row's arrow | AFFM-175 · AFFM-176 · AFFM-177 |
| Individual subscription window | "Create New Subscription" / "Edit" on "Individual Subscriptions" | AFFM-239 |
| Institutional subscription window | "Create New Subscription" / "Edit" on "Institutional Subscriptions" | AFFM-240 |
| "Locate a User" in the subscription window | the window's top | AFFM-241 · GRID-087 |
| "Subscription Types" list, "Create New Subscription Type" | "Payments" › "Subscription Types" | GRID-084 · AFFM-178 |
| Type row "Edit", "Delete" | a type row's arrow | AFFM-179 |
| Subscription type window | "Create New Subscription Type" / "Edit" | AFFM-242 |
| "Subscription Policies" form | "Payments" › "Subscription Policies" | AFFM-180 |
| Issue "Access" tab and its "Save" (screen owned by *Issues*) | "Issue Management" › "Access" | AFFW-742 · AFFW-748 |
| "Subscriptions" page | header "Subscriptions" (`{journal}/about/subscriptions`) | ROUTE-032 · AFFR-099 · AFFR-100 |
| "My Subscriptions" | header "My Subscriptions" (`{journal}/user/subscriptions`) | ROUTE-052 · AFFR-101 |
| "Purchase Individual Subscription" | "Purchase New Subscription" (`user/purchaseSubscription/individual[/{id}]`, posting to `user/payPurchaseSubscription/…`) | ROUTE-052 · AFFR-102 |
| "Purchase Institutional Subscription" | "Purchase New Subscription" under institutional (`user/purchaseSubscription/institutional[/{id}]`) | ROUTE-052 · AFFR-103 |
| "Purchase" and "Renew" on "My Subscriptions" | `user/completePurchaseSubscription/{kind}/{id}`, `user/payRenewSubscription/{kind}/{id}` | ROUTE-052 |
| "Subscription" block | the sidebar, once placed | PLUG-006 · AFFR-090 |
| "Subscription Notification" email | subscription window's email box | MAIL-066 |
| Expiry reminder emails and their scheduled task | the site's timer, monthly | MAIL-063 · MAIL-064 · MAIL-065 · JOB-059 |
| Online payment notification emails | an online subscription payment completing | MAIL-067 · MAIL-068 · MAIL-069 · MAIL-070 |
| Open-access email, its notification, scheduled task and queued job | the site's timer, daily | MAIL-061 · NOTIF-066 · JOB-058 · JOB-032 |

Handed to other specs: the "Payment Types" and "Payments" tabs and
`payMembership` (ROUTE-046's and ROUTE-052's payment operations) are
*Payments & APCs*'s; the issue's "Access" tab as a screen and the
per-article "Open Access" box (AFFM-256, AFFM-250) are
[Issues](U50-issues.md)'s; "Enable OAI" is *OAI-PMH*'s.

## Reference — code anchors

- OJS pages: `pages/payments/PaymentsHandler.php` · `pages/about/AboutHandler.php` · `pages/user/UserHandler.php` · `pages/article/ArticleHandler.php` (`view()`, `download()`, `userCanViewGalley()`) · `pages/issue/IssueHandler.php` (`userCanViewGalley()`, `_setupIssueTemplate()`)
- OJS grids and forms: `controllers/grid/subscriptions/SubscriptionsGridHandler.php` · `IndividualSubscriptionsGridHandler.php` · `InstitutionalSubscriptionsGridHandler.php` · `SubscriptionsGridRow.php` · `SubscriptionsGridCellProvider.php` · `IndividualSubscriptionForm.php` · `InstitutionalSubscriptionForm.php` · `SubscriptionTypesGridHandler.php` · `SubscriptionTypesGridRow.php` · `SubscriptionTypesGridCellProvider.php` · `SubscriptionTypeForm.php` · `controllers/grid/users/subscriberSelect/SubscriberSelectGridHandler.php` · `classes/subscription/form/SubscriptionForm.php` · `SubscriptionPolicyForm.php` · `UserIndividualSubscriptionForm.php` · `UserInstitutionalSubscriptionForm.php` · `PaymentTypesForm.php` · `classes/components/forms/context/AccessForm.php` · `controllers/grid/issues/form/IssueAccessForm.php` · `classes/controllers/grid/issues/IssueGridHandler.php::publishIssue()` · `controllers/grid/toc/TocGridHandler.php::setAccessStatus()`
- OJS classes: `classes/subscription/Subscription.php` · `IndividualSubscription.php` · `InstitutionalSubscription.php` · `SubscriptionDAO.php` · `IndividualSubscriptionDAO.php` · `InstitutionalSubscriptionDAO.php` · `SubscriptionType.php` · `SubscriptionTypeDAO.php` · `SubscriptionAction.php` · `classes/issue/IssueAction.php` · `classes/payment/ojs/OJSPaymentManager.php` · `classes/security/authorization/OjsJournalMustPublishPolicy.php` · `classes/template/TemplateManager.php` (the "Payments" side-menu entry)
- OJS templates: `templates/payments/index.tpl` · `individualSubscriptionForm.tpl` · `institutionalSubscriptionForm.tpl` · `subscriptionTypeForm.tpl` · `subscriptionPolicyForm.tpl` · `templates/controllers/grid/subscriptions/subscriptionsGridFilter.tpl` · `templates/management/additionalDistributionTabs.tpl` · `templates/frontend/pages/subscriptions.tpl` · `userSubscriptions.tpl` · `purchaseIndividualSubscription.tpl` · `purchaseInstitutionalSubscription.tpl` · `templates/frontend/components/subscriptionContact.tpl` · `templates/frontend/objects/galley_link.tpl` · `article_summary.tpl` · `issue_toc.tpl` · `article_details.tpl` · `plugins/themes/default/styles/objects/galley_link.less`
- OJS email, tasks, jobs: `classes/mail/mailables/SubscriptionNotify.php` · `SubscriptionExpiresSoon.php` · `SubscriptionExpired.php` · `SubscriptionExpiredLast.php` · `SubscriptionPurchaseIndividual.php` · `SubscriptionPurchaseInstitutional.php` · `SubscriptionRenewIndividual.php` · `SubscriptionRenewInstitutional.php` · `OpenAccessNotify.php` · `classes/tasks/SubscriptionExpiryReminder.php` · `classes/tasks/OpenAccessNotification.php` · `jobs/notifications/OpenAccessMailUsers.php` · `classes/scheduler/Scheduler.php`
- OJS plugins: `plugins/blocks/subscription/SubscriptionBlockPlugin.php` · `templates/block.tpl` · `plugins/paymethod/manual/ManualPaymentPlugin.php` · `templates/paymentForm.tpl`
- OPS: `classes/components/forms/context/AccessForm.php` · `schemas/context.json` · `classes/security/authorization/OpsServerMustPublishPolicy.php`
- lib/pkp: `classes/submission/Repository.php` (`canPreview()`, `_roleCanPreview()`) · `classes/payment/PaymentManager.php` · `classes/notification/NotificationSubscriptionSettingsDAO.php::getSubscribedUserIds()` · `js/controllers/form/AjaxFormHandler.js::handleResponse()`
- Locale: OJS `locale/en/manager.po` `manager.subscriptions.*`, `manager.subscriptionTypes.*`, `manager.subscriptionPolicies.*`, `manager.distribution.*`, `manager.payment.*`; `locale/en/locale.po` `subscriptions.*`, `subscriptionTypes.*`, `about.subscriptions*`, `user.subscriptions.*`, `reader.*`, `payment.*`; `locale/en/emails.po` `emails.subscription*`, `emails.openAccessNotify.*`; `plugins/blocks/subscription/locale/en/locale.po`; `plugins/paymethod/manual/locale/en/locale.po`
