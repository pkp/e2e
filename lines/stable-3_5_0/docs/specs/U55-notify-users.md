---
name: notify-users
status: verified
---

# Notify users (bulk email)

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Now and then a journal's managers need to write to everyone who holds a
role: every reviewer before a holiday closure, every author about a new
policy. The "Notify" tab of Settings › Users & Roles does that: the
manager ticks one or more roles, types a subject and a message, confirms
the number of people it will reach, and the journal emails each of them
separately from its principal contact. Because a mass email to hundreds
of people can be misused, the Site Administrator decides which journals
may send one at all (Administration › Site Settings › "Bulk Emails") and,
for each journal, which roles are off limits to it (the journal's
Settings Wizard, "Restrict Bulk Emails"). This spec covers the "Notify"
tab, the email it sends and the per-role restriction; the site's "Bulk
Emails" list itself belongs to *Site settings*.

## Actors & permissions

The "Notify" tab sits on the Users & Roles page, and who opens that page
is the Settings gate that
[Users management](U53-users-management.md) describes in its Actors
section (the journal's manager-level roles while their role has "Permit
changes to Settings" ticked, and the Site Administrator). Below, "a
manager" is anyone who opens that page. The tab is there only while the
Site Administrator allows the journal bulk email (Settings bullet 1).
<sup>a</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open the "Notify" tab** | • every manager, while the journal is ticked under "Bulk Emails" (Rule 1) <sup>a</sup><br>• a Site Administrator with no manager-level role in the journal: the same, on the page they reach only by typing its address (see *Users management*, Actors row 1, for each app's address). When their only role in the journal is Reader, the "Error" dialog that covers the page when it opens, "The current role does not have access to this operation.", comes back after "Send another email" (Rule 8); "OK" closes it, and the tab works <sup>td1</sup><br>• every other role: no Users & Roles page at all (see *Users management*) |
| **Send an email to chosen roles** | • every manager, the Site Administrator included, to the roles the tab offers (Rules 3–8) <sup>b</sup> |
| **Choose the roles a journal may not email ("Restrict Bulk Emails")** | • the Site Administrator alone, in the journal's Settings Wizard (Rules 11–13); the journal's own Settings pages do not offer it to a manager <sup>h</sup> |
| **Allow a journal bulk email ("Bulk Emails")** | • the Site Administrator alone, on Administration › Site Settings (see *Site settings*) <sup>m</sup> |

## Fields & validation

**The "Notify" tab** (Settings › Users & Roles › "Notify"), top to bottom:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Roles", described "Select the users who should receive your email notification." | yes, refused when none is ticked | A box per role the journal may email (Rule 3), under the name the "Roles" tab gives it; none ticked when the tab opens. Missing: "You must indicate the user roles that should receive this email." under the boxes (Rule 7) <sup>b</sup> |
| "Subject" | yes | A one-line box, empty when the tab opens. Missing: "You must provide a subject for the email." (Rule 7) <sup>b</sup> |
| "Email" | yes | A large text box with the icon buttons Bold, Italic, Superscript, Subscript and Insert/edit link, empty when the tab opens. Missing: "You must include an email to be sent." (Rule 7) <sup>b</sup> |
| "Copy": one box, "Send a copy of this email to me at {email}." | no | Unticked when the tab opens; {email} is the signed-in manager's own address (Side effects). Ticked and then unticked before "Save", it still sends the copy ⚠ [A5](#a5). For a Site Administrator with no role in the journal it sends none ⚠ [A6](#a6) <sup>b</sup> |

No label on the tab carries the required-field mark, although the first
three fields are refused when empty ⚠ [A2](#a2). The button under the
form reads "Save" ⚠ [A1](#a1).

**"Restrict Bulk Emails"** (Administration › Hosted Journals › the
journal's "Settings wizard" › "Journal Settings" ("Setup" on a press,
"Server Settings" on a preprint server) › "Restrict Bulk Emails"), while
the journal is ticked under "Bulk Emails":

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Disable Roles", described "A journal manager will be unable to send bulk emails to any of the roles selected below. Use this setting to limit abuse of the email notification feature. For example, it may be safer to disable bulk emails to readers, authors, or other large user groups that have not consented to receive such emails." and "The bulk email feature can be disabled completely for this journal in Admin > Site Settings." On a press the description opens "A press manager will be unable…" and says "…for this press in Admin > Site Settings."; on a preprint server, "A server manager will be unable…" and "…for this server in Admin > Site Settings." | no | A box per role of the journal, the roles it created included, in no fixed order (it need not match the "Roles" tab's); none ticked on a new journal. A ticked role is off limits to the "Notify" tab (Rule 12). Saved with the "Save" under it, which shows "Saved" beside it <sup>h</sup> |

## Rules & state

**The "Notify" tab**

1. **Where it lives.** While the journal is ticked under "Bulk Emails"
   (Settings bullet 1), Settings › Users & Roles has the tab "Notify"
   between "Roles" and "Site Access Options"; otherwise there is no such
   tab. A bookmarked link to the tab opens the page on "Notify", or on
   "Users" where the tab is missing. The tab holds the form of the Fields
   table and nothing else until an email is sent. <sup>a</sup>
2. **One email, many roles.** The manager may tick any number of the
   offered roles; the email goes to the people who hold at least one of
   them (Side effects). <sup>b</sup>
3. **Which roles are offered.** Every role of the journal, the installed
   ones and any the journal created on the "Roles" tab, except the roles
   the Site Administrator ticked under "Disable Roles" (Rule 12). A role
   nobody holds is offered like any other. Nothing on the tab says that
   some roles are withheld. With every role withheld the tab is still
   there: "Roles" has its description and no box, and a send is refused
   because no role is ticked (Rule 7). <sup>b</sup>
4. **The confirmation.** "Save" always opens a window titled "Send
   Email" that reads "You are about to send an email to {total} users.
   Are you sure you want to send this email?", with the buttons "Send
   Email" and "Cancel". The word stays "users" for a total of one ("1
   users"). Nothing on the form is checked before the window opens: with
   no role ticked and nothing typed it reads "0 users" ⚠ [A2](#a2).
   <sup>c</sup>
5. **How the total is counted.** For each ticked role the window counts
   that role's current members in this journal: accounts that are not
   disabled, whose role has started and has not ended. The counts of the
   ticked roles are added up, so a person who holds two ticked roles
   counts twice although they get one email, and the manager's own copy
   ("Copy", Side effects) is not counted ⚠ [A3](#a3). <sup>c</sup>
6. **What the form keeps.** "Cancel" closes the window, and so do the
   Escape key and a click beside it; nothing is sent, and the form keeps
   what was ticked and typed. Moving to another tab of the page and back keeps
   them too. Leaving the page asks nothing, and the form is empty when
   the tab is opened again through the side menu. After the browser's
   Back it can look filled in although it is empty ⚠ [A9](#a9).
   <sup>c</sup>
7. **Refused sends.** "Send Email" with a field left empty closes the
   window and sends nothing. A notice "The form was not saved because
   {n} error(s) were encountered. Please correct these errors and try
   again." shows at the top right and closes itself after about five
   seconds. What stays: each empty field's message from the Fields
   table, and beside "Save" the line "Please correct {n} errors."
   ("Please correct one error." for one) with the link "Jump to next
   error". While "Email" is among the errors, a click on the link goes
   to the top of the page instead of to a field ⚠ [A7](#a7); the Enter
   key does not reach the field either
   ([→ the button and the Enter key](U07-journal-identity-and-about-pages.md#a16)).
   "Save" is greyed out until every field with a message has been
   changed. With only spaces in both "Subject" and "Email", "Subject"
   alone is refused. <sup>d</sup>
8. **Sent.** Once the send is accepted, the form gives way to a line with
   a tick: "Emails are successfully queued to be sent at the earliest
   convenience." followed by "Send another email", drawn as a link. The
   line stays while the page is open, other tabs visited included. "Send
   another email" reloads the page, which opens on the "Notify" tab with
   an empty form. <sup>e</sup>
9. **A send that reaches nobody.** When the ticked roles have no current
   member and "Copy" is unticked, the window reads "0 users" and "Send
   Email" is accepted, but no "queued" line appears: the form stays as
   typed with "Saved" beside its button for a few seconds, and no email
   is sent ⚠ [A4](#a4). <sup>f</sup>
10. **A page opened before a change.** The tab does not refresh itself
    when the Site Administrator changes the settings. In both cases below
    nothing is sent.
    - **A role restricted after the manager opened the page** is still
      offered. A send to it is refused the way a send with an empty field
      is (Rule 7), the one error being "You are not allowed to send an
      email to users in one or more of the selected roles." under
      "Roles"; "Save" is greyed out until "Roles" changes.
    - **A journal unticked under "Bulk Emails" after the page was opened**
      still shows the tab until the page is reloaded. Its send is refused
      only by a notice at the top right that closes itself after about five
      seconds: "The email notification feature has not been enabled for
      this journal." ("…for this press.", "…for this server." on OMP and
      OPS). The form then looks as it did before the send, with the text
      still typed and "Save" pressable. <sup>g</sup>

10a. **Roles and members changed after the page was opened.** The tab
keeps the roles and the member counts the page was loaded with, until the
page is loaded again. <sup>n</sup>

- A role created on the "Roles" tab meanwhile is not offered.
- A role removed on the "Roles" tab meanwhile is still offered; a send to
  it is refused with the message of a restricted role (Rule 10).
- A member disabled meanwhile is still counted in the window's total, but
  gets no email.

**The per-role restriction**

11. **Where it lives.** The Site Administrator opens Administration ›
    Hosted Journals, presses the arrow on the journal's row and chooses
    "Settings wizard"; its first tab, "Journal Settings", has the side
    tab "Restrict Bulk Emails" whether or not the journal may send bulk
    email. While the journal is ticked under "Bulk Emails" the side tab
    holds "Disable Roles" (Fields) and "Save". While it is not, it holds
    only the sentence "The bulk email feature has been disabled for this
    journal. Enable this feature in Admin > Site Settings." ("…for this
    press." on OMP, "…for this server." on OPS), and both
    "Admin > Site Settings" links, this one and the one in the
    "Disable Roles" description, open Administration › Site Settings on
    its "Bulk Emails" tab. <sup>h</sup>
12. **What a ticked role changes.** A role ticked under "Disable Roles"
    and saved is missing from the "Notify" tab's "Roles" the next time
    the tab is opened; unticked and saved, it is offered again. Only
    "Save" keeps a change: an unsaved tick stays while another of the
    wizard's side tabs is open, and is dropped without a question when
    the page is reloaded or left; the browser's Back can still show it
    ⚠ [A9](#a9). The restriction changes nothing else: the role, its
    members and every other email the journal sends are untouched.
    <sup>i</sup>
13. **Kept while bulk email is off.** Unticking the journal under "Bulk
    Emails" leaves its "Disable Roles" choice stored: ticked again, the
    journal's "Notify" tab withholds the same roles as before. <sup>j</sup>

## Side effects

- **One email per recipient.** When the queued emails go out, each
  current member of a ticked role (the people Rule 5 counts, in this
  journal) gets one email addressed to them alone, however many of the
  ticked roles they hold; no recipient sees the others' addresses. With
  "Copy" ticked the sending manager gets one more, or none extra when
  they are already a recipient; a manager outside the ticked roles gets
  one too when the box was ticked and then unticked before "Save"
  ⚠ [A5](#a5). A manager who holds a ticked role gets one email whatever
  was done with the box. <sup>k</sup> <sup>td2</sup> A Site Administrator
  with no role in the journal gets no copy ⚠ [A6](#a6). <sup>f-a6</sup>
- **Changes between "Send Email" and the sending.** The recipients are
  chosen when "Send Email" is pressed: someone given a ticked role, or
  enabled again, after that gets nothing. A member disabled in between,
  or left with no role in the journal, gets nothing either. A member
  whose ticked role ended but who still holds another role in the journal
  gets the email all the same ⚠ [A8](#a8). The address used is the one
  the account has when the email goes out. <sup>k</sup>
- **The email.** From: the journal's principal contact (the name and
  address of Settings › Journal › "Contact") as it was when "Send Email"
  was pressed; a contact changed after that is not used. Subject and text
  are exactly what the manager typed, the same for every recipient: no
  greeting or name is added, a placeholder such as {$recipientName}
  typed into the text arrives as typed, and no signature, footer or
  unsubscribe line is appended. <sup>l</sup>
- **Queued, not immediate.** The emails are sent by the site's background
  jobs, in groups of up to 50 recipients, whenever those jobs next run;
  the "queued" line of Rule 8 is the only confirmation the manager gets.
  On a test install the jobs run only when the test tooling runs them.
  <sup>k</sup>
- **Recipients' email preferences do not apply.** The email is not a
  notification, so a recipient's choices on their Profile's
  "Notifications" tab do not stop it (see
  [Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)).
  <sup>l</sup>
- **The restriction** (Rules 11–12) sends nothing and changes no role.
  <sup>h</sup>

## Settings that modify behavior

1. **"Bulk Emails"** (Administration › Site Settings › "Site Setup" ›
   "Bulk Emails", a box per hosted journal; the form is *Site settings*';
   by default no journal is ticked). Unticked: the journal's Users &
   Roles page has no "Notify" tab (Rule 1), its "Restrict Bulk Emails"
   side tab holds only the sentence of Rule 11, and a send from a page
   opened while it was ticked is refused (Rule 10). Ticked: the "Notify"
   tab and the "Disable Roles" form are there. <sup>m</sup>
2. **"Disable Roles"** (the journal's Settings Wizard › "Journal
   Settings" › "Restrict Bulk Emails"; by default no role is ticked).
   A ticked role is not offered on the "Notify" tab (Rules 3, 12), and a
   send to it from a page opened earlier is refused (Rule 10); unticked,
   the role is offered. <sup>h</sup>

## Cross-feature interactions

- **[Users management](U53-users-management.md)**: the Users & Roles
  page, its other tabs, who opens it, and its own pointer to the
  "Notify" tab (its Settings bullet 1).
- **[Roles configuration](U54-roles-configuration.md)**: the roles the
  "Notify" tab and "Disable Roles" list, their names, and the roles a
  journal creates, which both lists offer once their page is loaded
  again (Rules 3, 10a).
- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md)**:
  the Settings gate, and the principal contact the email is sent from
  (Side effects).
- **[Appearance & theming](U10-appearance-and-theming.md)** and *Hosted
  journals (site admin)* (spec not yet written): the Settings Wizard,
  how it is reached and its other side tabs; the "Restrict Bulk Emails"
  side tab is this spec's (Rules 11–13).
- **Site settings** (spec not yet written): Administration › Site
  Settings and its "Bulk Emails" list (Settings bullet 1).
- **[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)**:
  the email preferences that do not apply here (Side effects).

## Canonical scenarios

Every scenario runs on its own scratch journal with throwaway accounts,
signed in as a throwaway Journal Manager unless it names another role,
with other accounts in a second browser; the site allows the journal
bulk email unless the scenario says otherwise. The accounts, passwords,
tooling recipe, mail catcher's address and background-jobs command are in
the footnote. <sup>s</sup>

1. **Send an email to one role, then to two with a copy**

   Given: Journal Manager, on a scratch journal with the Authors Quinn
   Ashdown, Nova Reyes, whose account is disabled, and Lena Ortiz, who is
   also a Reader, the Reader Rui Tanaka, and Kai Moreno, whose Author role
   has ended.

   - **The tab**: open Settings › Users & Roles: the tab "Notify" sits
     between "Roles" and "Site Access Options". Open it: "Roles",
     described "Select the users who should receive your email
     notification.", with a box per role and none ticked; "Subject",
     empty; "Email", a large text box with the icon buttons Bold, Italic,
     Superscript, Subscript and Insert/edit link, empty; "Copy", one unticked box
     reading "Send a copy of this email to me at {email}." with the
     Journal Manager's own address (Rule 1; Fields, the "Notify" tab).
   - **One role**: tick "Author", type Office closed in "Subject" and
     Dear {$recipientName}, the office is closed. in "Email", and press
     "Save" ⚠ [A1](#a1): a window titled "Send Email" reads "You are about
     to send an email to 2 users. Are you sure you want to send this
     email?", with the buttons "Send Email" and "Cancel"; Quinn and Lena
     are counted, Nova's disabled account and Kai's ended role are not
     (Rules 4, 5).
   - **Queued**: press "Send Email": the form gives way to a line with a
     tick, "Emails are successfully queued to be sent at the earliest
     convenience.", followed by "Send another email", drawn as a link
     (Rule 8).
   - **The emails**: once the site's background jobs have run, Quinn and
     Lena each have one email "Office closed", addressed to them alone.
     It comes from the name and address Settings › Journal › "Contact"
     shows for the principal contact, and its text reads "Dear
     {$recipientName}, the office is closed." as typed, with nothing
     after it. Nova and Kai have none (Side effects).
   - **"Send another email"**: press it: the page reloads and opens on
     the "Notify" tab with no box ticked and "Subject" and "Email" empty
     (Rule 8).
   - **Two roles and a copy**: tick "Author", "Reader" and "Copy", type
     Library hours in "Subject" and The library opens at nine. in
     "Email", press "Save", then "Send Email" in the window ⚠ [A3](#a3):
     the "queued" line shows (Rules 2, 8).
   - **Nova enabled before the emails go out**: with the background jobs
     not yet run, open the "Users" tab, press the "…" of Nova's row, then
     "Enable User", and "OK" in the window that opens.
   - **The principal contact changed before the emails go out**: open
     Settings › Journal › "Contact", type Vera Lindqvist in the principal
     contact's "Name" and vera.lindqvist@mail.test in its "Email address",
     and press "Save".
   - **The emails again**: once the background jobs have run, Quinn, Lena
     and Rui each have exactly one email "Library hours", Lena one
     although she holds both roles, and the Journal Manager has one
     copy. Each comes from the principal contact's earlier name and
     address, not from Vera Lindqvist. Nova and Kai have none: Nova's
     account was still disabled when "Send Email" was pressed (Side
     effects).
   - **Control**: Rui and the Journal Manager have no email "Office
     closed": Rui holds no role the first send ticked, and "Copy" was
     unticked (Side effects). <sup>s</sup>

2. **The roles offered, and a form refused, cancelled and left**

   Given: Journal Manager, on a scratch journal with two roles made with
   "Create New Role": "Data curator", held by Quinn Ashdown alone, and
   "Spare desk", held by nobody.

   - **The roles offered**: open Settings › Users & Roles › "Notify":
     "Roles" has a box for every role the "Roles" tab lists, under the
     same name, "Data curator" and "Spare desk" included, and none ticked
     (Rule 3; Fields, the "Notify" tab).
   - **Nothing filled in**: press "Save", then "Send Email" in the window
     that opens ⚠ [A2](#a2): the window closes. A notice at the top right
     reads "The form was not saved because 3 error(s) were encountered.
     Please correct these errors and try again." and closes itself after
     about five seconds. Under the boxes stays "You must indicate the
     user roles that should receive this email.", under "Subject" "You
     must provide a subject for the email.", under "Email" "You must
     include an email to be sent.", and beside "Save" "Please correct 3
     errors." with the link "Jump to next error". "Save" is greyed out
     (Rule 7; Fields).
   - **Filled in one by one**: type Board meeting in "Subject": "Save" is
     still greyed out. Type The board meets on Monday. in "Email": still
     greyed out. Tick "Data curator": "Save" can be pressed (Rule 7).
   - **One member**: press "Save": the window reads "You are about to
     send an email to 1 users. Are you sure you want to send this
     email?" (Rule 4).
   - **Cancelled**: press "Cancel": the window closes, and the form still
     has "Data curator" ticked, "Board meeting" in "Subject" and the text
     in "Email" (Rule 6).
   - **Escape, and a click beside the window**: press "Save" again, then
     the Escape key; press "Save" once more, then click on the page beside
     the window: each time the window closes and the form is as typed
     (Rule 6).
   - **Another tab and back**: open the "Roles" tab, then "Notify" again:
     the form is as typed (Rule 6).
   - **A role created meanwhile**: open the "Roles" tab, press "Create New
     Role", choose "Assistant" in "Permission level", type Night desk in
     "Role Name" and ND in "Abbreviation", and press "OK". Open "Notify"
     again: "Roles" has no "Night desk" box (Rule 10a).
   - **The page left**: open Settings › Journal: nothing asks before the
     page changes. Open Settings › Users & Roles › "Notify" again: no box
     is ticked and "Subject" and "Email" are empty (Rule 6). "Roles" now
     has a "Night desk" box (Rule 10a).
   - **Only spaces**: tick "Data curator", type three spaces in "Subject"
     and three in "Email", press "Save", then "Send Email" in the window:
     the window closes. Under "Subject" stays "You must provide a subject
     for the email.", "Roles" and "Email" have no message, and beside
     "Save" stands "Please correct one error." (Rule 7).
   - **Control**: once the site's background jobs have run, Quinn has no
     email, neither "Board meeting" nor any other: nothing was sent (Rules
     6, 7). <sup>s</sup>

3. **The Site Administrator takes a role off the "Notify" tab**

   Given: Site Administrator, on a scratch journal with the Author Quinn
   Ashdown, and its Journal Manager in a second browser.

   - **The side tab**: open Administration › Hosted Journals, press the
     arrow on the journal's row and choose "Settings wizard". Its first
     tab, "Journal Settings" ("Setup" on a press, "Server Settings" on a
     preprint server), has the side tab "Restrict Bulk Emails". Open it:
     "Disable Roles", described "A journal manager will be unable to send
     bulk emails to any of the roles selected below. …" ("A press manager
     will be unable…", "A server manager will be unable…"), has a box for
     every role the "Roles" tab lists, under the same name, none ticked,
     and "Save" under them (Rule 11; Fields, "Restrict Bulk Emails").
   - **"Author" ticked**: tick "Author" and press "Save": "Saved" shows
     beside it. Reload the page and open "Restrict Bulk Emails" again:
     "Author" is ticked (Rule 12).
   - **The Journal Manager**: opens Settings › Users & Roles › "Notify":
     "Roles" has no "Author" box and still offers "Reader" and every other
     role, and nothing on the tab says a role is withheld. The "Roles"
     tab still lists "Author" (Rules 3, 12).
   - **The manager's Settings pages**: none of the pages under the
     Journal Manager's Settings menu carries "Restrict Bulk Emails" or
     "Disable Roles" (Actors row 3).
   - **The description's link**: the Site Administrator presses "Admin >
     Site Settings" in the "Disable Roles" description: Administration ›
     Site Settings opens on its "Bulk Emails" tab (Rule 11).
   - **Every role ticked**: the Site Administrator opens "Restrict Bulk
     Emails" again, ticks every box under "Disable Roles" and presses
     "Save": "Saved". The Journal Manager opens Settings › Users & Roles ›
     "Notify" again: the tab is still there, and "Roles" has its
     description and no box (Rule 3).
   - **A send with no role to tick**: the Journal Manager types Office
     closed in "Subject" and The office is closed on Friday. in "Email",
     presses "Save", then "Send Email" in the window ⚠ [A2](#a2): the
     window closes, and "You must indicate the user roles that should
     receive this email." stays under "Roles" (Rules 3, 7).
   - **Control**: the Site Administrator opens "Restrict Bulk Emails"
     again, unticks "Author" and presses "Save": "Saved". The Journal
     Manager reloads the page and opens "Notify": "Author" is offered
     again (Rule 12). <sup>s</sup>

4. **A role restricted while the manager's page is open**

   Given: Journal Manager, on a scratch journal with the Author Quinn
   Ashdown, the Readers Rui Tanaka and Lena Ortiz, and "Spare desk", a
   role made with "Create New Role" that nobody has held, the "Notify" tab
   open, and the Site Administrator in a second browser.

   - **The form filled**: tick "Author", type Office closed in "Subject"
     and The office is closed on Friday. in "Email".
   - **The Site Administrator**: opens the journal's "Settings wizard"
     from Administration › Hosted Journals, its "Restrict Bulk Emails"
     side tab, ticks "Author" under "Disable Roles" and presses "Save":
     "Saved" shows beside it (Rules 11, 12).
   - **The send refused**: on the manager's page "Author" is still
     offered and ticked. Press "Save", then "Send Email" in the window:
     the window closes. A notice at the top right reads "The form was not
     saved because 1 error(s) were encountered. Please correct these
     errors and try again." and closes itself after about five seconds.
     Under "Roles" stays "You are not allowed to send an email to users
     in one or more of the selected roles.", beside "Save" "Please
     correct one error." with "Jump to next error", and "Save" is greyed
     out (Rules 7, 10).
   - **"Roles" changed**: untick "Author": "Save" can be pressed (Rule
     10).
   - **The Site Administrator again**: opens the journal's Settings ›
     Users & Roles. On the "Roles" tab, presses the "Settings" arrow at
     the start of the "Spare desk" row, then "Remove", and "OK" in the
     window that asks. On the "Users" tab, presses the "…" of Rui's row,
     then "Disable User", and "OK" in the window that opens.
   - **The removed role**: the manager's page still offers "Spare desk".
     Tick it, press "Save", then "Send Email" in the window: the window
     closes, and under "Roles" stays "You are not allowed to send an email
     to users in one or more of the selected roles." (Rule 10a).
   - **The disabled member**: untick "Spare desk", tick "Reader" and press
     "Save": the window reads "You are about to send an email to 2 users.
     Are you sure you want to send this email?", Rui still counted. Press
     "Send Email": the "queued" line shows (Rules 8, 10a).
   - **Control**: reload the page and open "Notify": "Roles" has no
     "Author" box (Rule 12) and no "Spare desk" box (Rule 10a). Once the
     site's background jobs have run, Lena has one email "Office closed";
     Quinn and Rui have none (Rules 10, 10a). <sup>s</sup>

5. **Bulk email withdrawn while the manager's page is open**

   Given: Journal Manager, on a scratch journal with the Author Quinn
   Ashdown, and the Site Administrator in a second browser.

   - **The bookmark**: open Settings › Users & Roles › "Notify" and
     bookmark the page. Open the bookmark: the page opens on "Notify"
     (Rule 1).
   - **The form filled**: tick "Author", type Office closed in "Subject"
     and The office is closed on Friday. in "Email".
   - **The Site Administrator**: opens Administration › Site Settings ›
     "Site Setup" › "Bulk Emails", unticks the journal's box and presses
     "Save" (Settings bullet 1).
   - **The send refused**: the manager's page still has the "Notify" tab.
     Press "Save", then "Send Email" in the window: a notice at the top
     right reads "The email notification feature has not been enabled
     for this journal." ("…for this press.", "…for this server.") and
     closes itself after about five seconds. The form still has "Author"
     ticked and the text typed, and "Save" can be pressed (Rule 10).
   - **Reloaded**: reload the page: its tabs have no "Notify". Open the
     bookmark: the page opens on "Users" (Rules 1, 10).
   - **"Restrict Bulk Emails" on a journal not allowed**: the Site
     Administrator opens the journal's "Settings wizard" from
     Administration › Hosted Journals and its "Restrict Bulk Emails" side
     tab: it holds only "The bulk email feature has been disabled for
     this journal. Enable this feature in Admin > Site Settings."
     ("…for this press.", "…for this server."), with no "Disable Roles"
     and no "Save". Its "Admin > Site Settings" link opens Administration
     › Site Settings on the "Bulk Emails" tab (Rule 11).
   - **Control**: once the site's background jobs have run, Quinn has no
     email "Office closed": nothing was sent (Rule 10). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Nothing new to test**:
  - a member disabled, or left with no role in the journal, after "Send
    Email" and before the background jobs run, getting nothing, and an
    address changed in between being the one used (Side effects bullet 2)
  - someone given the ticked role after "Send Email" and before the
    background jobs run, who gets nothing, as Nova, enabled in the same
    interval, does in scenario 1 (Side effects bullet 2)
  - the "Disable Roles" choice kept while the journal is unticked under
    "Bulk Emails" and ticked again (Rule 13)
  - no email arriving until the site's background jobs run (Side effects
    bullet 4)
  - an unsaved tick under "Disable Roles" kept across the wizard's side
    tabs and dropped without a question on a reload (Rule 12)
  - the Editor and the Production Editor whose roles have "Permit changes
    to Settings" ticked, offered the same tab and send as the Journal
    Manager of scenario 1 (Actors row 2)
  - the Site Administrator sending from the tab, as the Journal Manager
    of scenario 1 does (Actors row 2)
- **Register carries it**:
  - A1 (the button that sends reads "Save"; Fields; scenario 1 passes it)
  - A2 (no required mark, and the window opening on "0 users" before any
    check; Rule 4; Fields; scenarios 2 and 3 pass it)
  - A3 (a person in two ticked roles counted twice, the copy not counted;
    Rule 5; scenario 1 passes it)
  - A4 (a send to roles with no current member: no "queued" line and no
    email; Rule 9)
  - A5 (a "Copy" box ticked and then unticked before "Save" still sending
    the manager a copy; Fields; Side effects bullet 1)
  - A6 ("Copy" sending nothing to a Site Administrator with no role in
    the journal; Fields; Side effects bullet 1)
  - A7 ("Jump to next error" going to the top of the page; Rule 7)
  - A8 (a member who lost the ticked role but keeps another still getting
    the queued email; Side effects bullet 2)
  - A9 (ticks shown again by the browser's Back; Rules 6, 12)
- **No seed**:
  - a member whose role starts after today, left out of the total and
    sent nothing, and one whose role ends after today, counted and sent
    the email (Rule 5; an invitation or a users import sets such dates,
    no scenario seed does)
  - a Site Administrator with no role in the journal, and one whose only
    role there is Reader, opening the tab at the page's typed address and
    sending (Actors row 1; the seed makes the Site Administrator a manager
    of every scratch journal)
- **Owned by another feature**:
  - every role without the Users & Roles page, and so without the tab
    (Actors row 1; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 2)
  - a journal the site does not allow bulk email: no "Notify" tab (Rule
    1; Settings bullet 1; *[Users management](U53-users-management.md)*,
    scenario 1)
  - the Settings Wizard refused to the Journal Manager at its address
    (Actors row 3; *Hosted journals (site admin)*, spec not yet written)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-26), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | Users & Roles › "Notify": the button that emails whole roles reads "Save" | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A2](#a2) | Users & Roles › "Notify": no field is marked required, and an empty form asks to email "0 users" | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A3](#a3) | Notify users: the "Send Email" window counts a person once per ticked role and leaves out the copy | 🐞 | low | issues (claude), 2026-10-14 — re-verified |
| [A4](#a4) | Users & Roles › "Notify": an email to roles nobody holds is accepted with "Saved" and sent to no one | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A5](#a5) | Users & Roles › "Notify": "Copy" ticked and then unticked before "Save" still sends the manager a copy | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A6](#a6) | Users & Roles › "Notify": "Copy" sends nothing to a Site Administrator with no role in the journal | 🐞 | minor | — |
| [A7](#a7) | Users & Roles › "Notify": "Jump to next error" goes to the top of the page when "Email" is among the errors | 🐞 | minor | — |
| [A8](#a8) | An email queued for a role still reaches a member who has since lost that role but holds another | ❓ | minor | — |
| [A9](#a9) | After the browser's Back, "Notify" and "Disable Roles" show ticks that "Save" does not use | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Users & Roles › "Notify": the button that emails whole roles reads "Save"** · 🐞 · low.
On Settings › Users & Roles › "Notify", the button under the form reads
"Save", the label every settings form uses, although it sends an email
to everyone who holds the ticked roles. Only the window that follows
names the action: it is titled "Send Email" and asks to confirm the
number of recipients.
Nothing is lost: the window stops a manager who pressed "Save" expecting
to keep a draft, and "Cancel" sends nothing.
Since: 2020-11-25 (the tab's first version) · Basis: probe, 2026-10-04. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — Users & Roles › "Notify": no field is marked required, and an empty form asks to email "0 users"** · 🐞 · low.
On Settings › Users & Roles › "Notify", "Roles", "Subject" and "Email"
must all be filled in, but none of them carries the required mark.
Pressing "Save" on an empty form opens the "Send Email" window, which
asks to confirm "an email to 0 users". A form with roles ticked but
"Subject" or "Email" left empty is confirmed the same way, with the real
number of recipients. In both cases the manager learns what is missing
only after pressing "Send Email": the window closes and each missing
field shows its message under it.
The cost is a confirmation that leads nowhere: the incomplete send is
refused, and the manager fills in the named fields and tries again.
Since: 2020-11-25 (the tab's first version) · Basis: probe, 2026-10-04. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — Notify users: the "Send Email" window counts a person once per ticked role and leaves out the copy** · 🐞 · low.
On Settings › Users & Roles › "Notify", a manager who ticks several
roles is asked to confirm "You are about to send an email to {total}
users", where the total counts a person once for each ticked role they
hold. With "Copy" ticked, the manager's own copy, one more person, is
left out, so with "Copy" ticked and no shared members the total is one
short.
The emails themselves reach the right people, once each; only the
number the manager confirms is wrong. In PKP's default test data every
Author is also a Reader, so "Author" and "Reader" together read 40 for
20 people on a journal, 34 for 17 on a press and 38 for 19 on a preprint
server.
Since: 2020-11-25 (the tab's first version) · Basis: probe, 2026-10-14. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — Users & Roles › "Notify": an email to roles nobody holds is accepted with "Saved" and sent to no one** · 🐞 · low.
On Settings › Users & Roles › "Notify", a manager ticks only roles that
nobody currently holds, leaves "Copy" unticked and presses "Send Email".
The send is accepted and no email goes out, but nothing says so: the
form stays filled in, with "Saved" beside the button. An ordinary send
replaces the form with the "queued" line, so "Saved" appears only here.
The manager expects to be told that nobody would receive the email, or
expects the send to be refused. With "Copy" ticked (the box that sends
the manager a copy of the email), the same send shows "Emails are
successfully queued to be sent at the earliest convenience." and only
that copy goes out, which reads like proof that the roles were reached.
When the sender is a Site Administrator with no role in the journal, not
even the copy goes out ([A6](#a6)).
Since: 2020-11-25 (the tab's first version; the silent "Saved" since 2023-03-22) · Basis: probe, 2026-10-04. <sup>f-a4</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 (OJS, OMP, OPS) corrects the Summary's "only that copy goes out": when the sender is a Site Administrator with no role in the journal, the "queued" line shows and no email goes out at all, since `PKPEmailController::create()` adds the sender to the recipients and `BulkEmailSender::handle()` drops an account with no role in the journal (A6); Observed step 5 and Impact ("their own copy confirms it") hold for a sender with a role there (2026-12-31)

<a id="a5"></a>
**A5 — Users & Roles › "Notify": "Copy" ticked and then unticked before "Save" still sends the manager a copy** · 🐞 · low.
On Settings › Users & Roles › "Notify", a manager who ticks "Copy"
("Send a copy of this email to me at {email}.") and unticks it again
before pressing "Save" and then "Send Email" still gets the email, once,
besides the members of the ticked roles. The box shows unticked at
"Save", and the recipient count in the "Send Email" confirmation window
leaves the copy out, so nothing warns the manager. A box never ticked
sends no copy. The tab is there only for a journal, press or server the
Site Administrator allows bulk email (Administration › Site Settings ›
"Site Setup" › "Bulk Emails").
Since: 2020-11-25 (the tab's first version) · Basis: probe, 2026-10-21. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — Users & Roles › "Notify": "Copy" sends nothing to a Site Administrator with no role in the journal** · 🐞 · minor.
A Site Administrator who holds no role in the journal ticks "Copy" ("Send
a copy of this email to me at {email}.", with their own address) and
presses "Send Email". The form gives way to "Emails are successfully
queued to be sent at the earliest convenience.", but the copy never
arrives. The members of the ticked roles get their emails; when nobody
holds the ticked roles, the same line shows although no email goes out
at all. A Site Administrator with any role in the journal, Reader alone
included, gets the copy as every manager does.
Since: 2020-11-25 (the tab's first version) · Basis: probe, 2026-12-31. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — Users & Roles › "Notify": "Jump to next error" goes to the top of the page when "Email" is among the errors** · 🐞 · minor.
After a refused send, a click on "Jump to next error" beside "Save"
should bring a field with a message into view. While "Email" is one of
those fields, every click goes to the top of the page instead, even when
"Email" is the only one, and the manager has to scroll back down to it.
When "Email" is filled in and "Subject" is not, the link brings
"Subject" into view as it should.
Basis: probe, 2026-12-31. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — An email queued for a role still reaches a member who has since lost that role but holds another** · ❓ · minor.
A manager sends an email to "Author" on the "Notify" tab. Before the
site's background jobs send it, a member who is both an Author and a
Section Editor loses the Author role. They still get the email, although
they are no longer an Author. A member who is left with no role in the
journal in the same interval gets nothing.
Question: should a member who no longer holds any of the ticked roles
when the email goes out still get it? Lean: no, a small bug, since the
site already leaves out members who were disabled or left the journal in
between.
Since: 2020-11-25 (the tab's first version) · Basis: probe, 2026-12-31. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — After the browser's Back, "Notify" and "Disable Roles" show ticks that "Save" does not use** · ❓ · minor.
In Chromium, a manager who fills in the "Notify" tab, leaves the page and
returns with the browser's Back sees the ticked roles, "Copy" and
"Subject" as they were, with "Email" empty. The form itself is empty:
"Save" asks to confirm "0 users", and "Send Email" is refused with the
messages for all three fields. In the same way, a role ticked under
"Disable Roles" and not saved is shown ticked after Back; "Save" then
shows "Saved", the box empties, and the role is not restricted.
No email goes out by mistake; an administrator who reads only "Saved"
may believe the role is restricted. Firefox shows the "Notify" tab empty
after Back; "Disable Roles" was not tried there.
Question: should the two forms show after Back only what "Save" will
use? Lean: yes, a small bug, although it is the browser that fills the
boxes in again.
Basis: probe, 2026-12-31. <sup>f-a9</sup>

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-31: OJS
`1838d13871`, OMP `079b6c4f8` and OPS `807f78b9f5`, each with lib/pkp
`8b5600c3fc`; lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS),
which differ in nothing these notes cite. A probe or test run dated before
2026-12-31 was made on the apps' development line, unless its note names
`stable-3_5_0`; it is kept where the code it passed through reads the same
here. The drive of 2026-12-31 was made on `stable-3_5_0`, two runs on each
app, with the scripts `K1/k1.js` (Actors, the "Notify" tab, Rules 1–10a,
A1–A4, A6, A7, A9) and `K2/k2.js` (the restriction, the emails, the
settings, A5, A6, A8, A9) in
`lines/stable-3_5_0/shared/playwright/checks/U55-stable-3_5_0/`. The walks
for the issue reports cited under the findings were made on `stable-3_5_0`
too, at the commits each report names. Everything this
spec describes is lib/pkp's and the ui-library's alone: `access.tpl`,
`ManagementHandler::access()`, `PKPNotifyUsersForm`,
`PKPRestrictBulkEmailsForm`, `PKPSiteBulkEmailsForm`,
`AdminHandler::wizard()`, `admin/contextSettings.tpl`,
`api/v1/_email/PKPEmailController`, `jobs/bulk/BulkEmailSender`,
`NotifyUsersForm.vue` and `AccessPage.vue` are byte-identical in the
three checkouts, no app subclasses or overrides any of them (each app's
`pages/management/SettingsHandler` extends `ManagementHandler` without an
`access()` of its own; each app's `api/v1/_email/index.php` wraps the
lib/pkp controller unchanged), so every shared claim rests on one code
path (RUNBOOK rule 8). The apps differ only in their installed roles and
in the locale strings that name the context (the "Disable Roles"
description, the disabled-feature sentence and the refusal notice say
journal, press or server).

<a id="fn-a"></a>
**a** — Live-probed 2026-09-26 (Actors rows 1–2; Rule 1), all three
apps, scratch contexts: on a ticked journal the tabs read "Users",
"Roles", "Notify", "Site Access Options", "ORCID" for the Journal Manager,
the Editor (OJS, OMP; a preprint server has none) and the Site
Administrator, and the address ending `#notify` opened on "Notify". A
manager-level role with "Permit changes to Settings" unticked, a Section
Editor, an Assistant, a Reviewer (OJS, OMP), an Author and a Reader each
got "The current role does not have access to this operation." at
`…/management/settings/access` and at its `#notify` address. On an
unticked journal the tabs lacked "Notify" and `#notify` opened on
"Users". Code:
`templates/management/access.tpl` wraps `<tab id="notify">`
(`manager.setup.notifyUsers` "Notify") in `{if $enableBulkEmails}`;
`ManagementHandler::access()` sets it from
`in_array($context->getId(), $site->getData('enableBulkEmails'))` and
builds `PKPNotifyUsersForm` only then. The page's gate
(`CanAccessSettingsPolicy`) is *Users management*'s note a; the unticked
end was driven there (its note t, 2026-09-25).
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same, with the Production Editor (OJS, OMP) let in and the Subscription
Manager (OJS) refused as well.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-31 on `stable-3_5_0` (Actors row 1), all
three apps, two runs, as `admin` with no role in a ticked journal, then
with Reader alone: "Notify" stood between "Roles" and "Site Access
Options", and the address ending `#notify` opened on it. OJS opened the
page at `{journal}/management/settings/access` and at
`{journal}/management/access`; OMP and OPS only at the shorter, the longer
answering the access-denied page. A send to "Author" (one member): the
window read "1 users", the "queued" line showed with no dialog of its own,
and the Author's email arrived once the jobs had run. "Send another email"
came back on "Notify" with an empty form. With Reader alone "Error" / "The
current role does not have access to this operation." covered the page when
it opened and again after "Send another email"; "OK" closed it. Code:
`PKPEmailController` admits `ROLE_ID_SITE_ADMIN`, which `HasRoles` and
`UserRolesRequiredPolicy` read from the site-level group, no role in the
context needed. Who reaches the page at which address is *Users
management*'s note td1.

<a id="fn-b"></a>
**b** — Live-probed 2026-09-26 (Fields, the "Notify" tab; Rules 2, 3;
Actors row 2), all three apps: on a scratch journal with two created
roles ("Nobody role", held by nobody, and "Custom manager") the tab read
"Roles", "Subject", "Email", "Copy" and "Save", with no required mark (no
mark on any label, and neither `required` nor `aria-required` on
"Subject"); "Roles" offered one box per role (on that run in the "Roles" tab's
order; the list has no fixed order, note h), the created ones included (OJS 20, OMP 21, OPS 7), none ticked; the
text box's buttons are named "Bold", "Italic", "Superscript",
"Subscript" and "Insert/edit link" (it opens an "Insert/Edit Link"
window), and the OJS test run of 2026-09-26 read the same five names; "Copy" showed the signed-in account's own address. On a journal
with "Reader" and "Nobody role" under "Disable Roles" the boxes were the
rest (OJS 17, OMP 18, OPS 4), with no word about the missing ones. Sends
from the Journal Manager, the Editor (OJS, OMP) and the Site
Administrator were each accepted and their emails arrived. With
"Author" and "Reader" ticked, the one queued job carried three
accounts, and the member holding both got one email. Code: `PKPNotifyUsersForm::__construct()` lists
`UserGroup::withContextIds($contextId)`, unsorted, minus the context's
`disableBulkEmailUserGroups`; fields `userGroupIds` (`FieldOptions`,
`user.roles` "Roles", `manager.setup.notifyUsers.description`), `subject`
(`FieldText`, `email.subject` "Subject"), `body` (`FieldRichTextarea`,
`email.email` "Email", size large, the default toolbar `bold italic
superscript subscript | link`), `copy` (`FieldOptions`, `common.copy`
"Copy", value `0`, one option `manager.setup.notifyUsers.copyDetails`
"Send a copy of this email to me at {$email}." with the signed-in
user's `getEmail()` and the option value `1`). The three fields pass
`'required' => true`, a key `Field::__construct()` ignores (it sets only
declared properties, and the property is `isRequired`), so the fields
reach the page unmarked and the form's own required check skips them (A2). The page's submit button is
`FormComponent`'s default page, `common.save` "Save" (A1). The API is
`PKPEmailController`, authorized for `ROLE_ID_SITE_ADMIN` and
`ROLE_ID_MANAGER`. No locale key of the tab is overridden by an app.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same. With every role ticked under "Disable Roles" (Rule 3) the tab stayed,
"Roles" showed its description and no box, the window read "0 users", and
"Send Email" was refused with "You must indicate the user roles that should
receive this email."

<a id="fn-c"></a>
**c** — Live-probed 2026-09-26 (Rules 4–6; A3), all three apps, on a
scratch journal with Authors A (active), B (disabled), C (Author role
ended) and D (Author and Reader), and one Reader: "Save" on the untouched
form opened "Send Email" reading "…to 0 users…" with "Send Email" and
"Cancel"; the totals read "Author" 2 (A and D), "Author" + "Reader" 4 (D
counted twice; three emails went out), the same 4 with "Copy" ticked,
the manager role 2 (the Site Administrator and the manager), "Custom
manager" "1 users", "Nobody role" 0. "Cancel" kept "Author", "Reader",
"Copy", the subject and the text, and after the queued jobs ran nobody
had an email with that subject. A round of the page's other tabs kept
the ticks and text; leaving the page raised no question, and the tab
opened empty on the way back.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same. "Author" read 3 (one active, one also a Reader, one whose role ends
later) and left out the disabled member, the one whose role had ended and
the one whose role starts later; with "Reader" (2) the total was 5, and 5
with "Copy" too. The send to both roles with "Copy" reached five accounts,
the manager's included, and none of the three left out. The role dates were
set in the database of a private copy of the install; on screen an
invitation's start date or, on a journal or a press, a Users XML import
sets them (*Users management*, Rules 3a, 15a). Escape and a click beside
the window closed it, and nothing was queued (Rule 6). The browser's Back:
note f-a9.
Code: `NotifyUsersForm.vue::nextPage()` (overriding the
form's submit path) sums `userGroupCounts[id]` over the ticked ids and
opens the dialog `confirmNotify` (title `manager.setup.notifyUsers.send`
"Send Email", message `manager.setup.notifyUsers.confirm` with
`{$total}`, actions "Send Email" → `submit()` and `common.cancel`).
`userGroupCounts` comes from `UserGroup::withActiveUserCount()`:
`users.disabled = 0`, `date_start` null or past, `date_end` null or
future, grouped per role (pkp/pkp-lib#13184, lib/pkp `ec01545b97`,
2026-09-03).

<a id="fn-d"></a>
**d** — Live-probed 2026-09-26 (Rule 7; Fields), all three apps: "Send
Email" on an empty form was refused (400). The notice "The form was not
saved because 3 error(s) were encountered. …" showed at the top right
and was gone after about five seconds; each field showed its message;
beside "Save" stayed "Please correct 3 errors." and "Jump to next error"
("Please correct one error." with one field missing). "Save" stayed
greyed after "Subject" alone was filled and after "Subject" and "Email",
and came back once a role was ticked. Code:
`PKPEmailController::create()` answers 400 with `body`
(`api.emails.400.missingBody`), `subject` (`…missingSubject`) and
`userGroupIds` (`…missingUserGroups`); `Form.vue::error()` shows
`form.errors` for a 400 and sets the field errors; `FormPage.vue`
disables the submit button while the last page has errors, and a
changed field drops its own error.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same. A send to "Author" with spaces alone in "Subject" and in "Email" came
back with the one error of "Subject"; spaces in "Email" alone were not
tried. "Jump to next error": note f-a7.

<a id="fn-e"></a>
**e** — Live-probed 2026-09-26 (Rule 8), all three apps: an accepted
send swapped the form for the tick (drawn in the text's colour) and the
"queued" line with "Send another email", a button styled as a link; the
line survived a round of the other tabs; "Send another email" reloaded
the page onto "Notify" with an empty form, as did a browser reload.
Code: `create()` answers `{totalBulkJobs: count($batches)}`;
`AccessPage.vue` listens for `form-success` of `FORM_NOTIFY_USERS` and
sets `totalBulkJobs`, which swaps the form for the `v-if="totalBulkJobs"`
block (`manager.setup.notifyUsers.queued`, `Complete` icon, button
`manager.setup.notifyUsers.sendAnother` → `window.location.reload()`);
the tabs keep their place in the address (`track-history`).
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same.

<a id="fn-f"></a>
**f** — Live-probed 2026-09-26 (Rule 9; A4), all three apps: with only
"Nobody role" ticked the window read "0 users"; "Send Email" was
accepted (200, `totalBulkJobs: 0`), "Saved" showed beside "Save" at once
and was gone at 6.5 s, the form stayed as typed, no "queued" line
appeared, no job was queued and no email was sent. With "Copy" ticked
too, the window still read "0 users", the "queued" line appeared and the
manager alone got the email. Code: with no recipient `array_chunk()` yields no batch,
`Bus::batch([])` is dispatched empty and the answer is `totalBulkJobs:
0`; `AccessPage.vue` keeps the form (falsy `totalBulkJobs`), and
`Form.vue::success()` stamps `lastSaveTimestamp`, which shows
`form.saved` "Saved" for five seconds.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same, for a role nobody holds and for one whose only member is disabled.

<a id="fn-g"></a>
**g** — Live-probed 2026-09-26 (Rule 10; Settings bullets 1, 2), all
three apps, with the manager's page open while the Site Administrator
changed the setting in a second browser. Restricted: "Author" stayed
offered; its send was refused (400) with the top-right notice "The form
was not saved because 1 error(s) were encountered. …", the message
under "Roles", "Please correct one error." beside "Save" and "Save"
greyed. Unticked: the send was refused (403) with only the top-right
notice, worded "journal", "press", "server" per app; once it closed the
form showed the text as typed and "Save" pressable; a reload removed the
tab. Nothing was queued in either case. Code: `create()` answers 400 `userGroupIds`
(`api.emails.403.notAllowedUserGroup`) for a role outside the context or
in `disableBulkEmailUserGroups`, and 403 `error`
(`api.emails.403.disabled`, the app's own wording: "journal", "press",
"server") when the context is not in `enableBulkEmails`;
`Form.vue::error()` shows a 403's `error` text as a notice.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same in both cases.

<a id="fn-h"></a>
**h** — Live-probed 2026-09-26 (Rule 11; Fields, "Restrict Bulk
Emails"; Actors rows 3, 4), all three apps: the Hosted list's row arrow
offered "Edit", "Remove" and "Settings wizard", which opened
`index/admin/wizard/{id}`; the first top tab read "Journal Settings",
"Setup" (OMP) or "Server Settings" (OPS), its side tabs "Journal"
("Press", "Server"), "Appearance", "Languages", "Search Indexing",
"Restrict Bulk Emails" on a ticked and an unticked journal alike. Ticked:
"Disable Roles" with the description quoted per app, one box per role,
on that run in the "Roles" tab's order with a created role last (OJS
19, OMP 20, OPS 6), none ticked, no required mark; "Save" (a `PUT` sent as `POST` with
an override header) showed "Saved". Unticked: only the sentence, per
app, with no box and no button. Both "Admin > Site Settings" links
point to `index/admin/settings#setup/bulkEmails` and landed on Site
Settings › "Site Setup" › "Bulk Emails". The Journal Manager, and every
other level, got "The current role does not have access to this
operation." at the wizard's address (under `index/` and under the
journal's path) and at `index/admin/settings`; none of the manager's
Settings pages (Journal, Website, Workflow, Distribution, Users & Roles)
carries "Disable Roles", "Restrict Bulk Emails" or the field. Every
wizard landing also answered a server error on the hidden Plugin Gallery
list (`plugin-gallery-grid/fetch-grid`, 500, the test installs have no
outbound connection): the plugin gallery's failure, nothing on this
side tab. Code: `AdminHandler::wizard()` builds
`PKPRestrictBulkEmailsForm` from `UserGroup::withContextIds()->get()`
with no order (`FORM_RESTRICT_BULK_EMAILS`, `PUT
{journal}/api/v1/contexts/{id}`, field `disableBulkEmailUserGroups`,
`admin.settings.disableBulkEmailRoles.label` "Disable Roles", each app's
`admin.settings.disableBulkEmailRoles.description` with `siteSettingsUrl`
= `admin/settings#setup/bulkEmails`) only while the context is in
`enableBulkEmails`; `admin/contextSettings.tpl` tab `restrictBulkEmails`
(`admin.settings.restrictBulkEmails` "Restrict Bulk Emails") otherwise
prints each app's `admin.settings.disableBulkEmailRoles.contextDisabled`
with the same link. The wizard is `AdminHandler`'s, Site Administrator
only; its side tabs were read by *Appearance & theming* (its Rule 34).
`PKPContextService::validate()` refuses a non-empty
`disableBulkEmailUserGroups` from anyone but a Site Administrator
(`admin.settings.disableBulkEmailRoles.adminOnly`), and no Settings form
of the journal carries the field. Nothing in the save sends mail or
touches a role. Code read 2026-09-26 (Fields, "Restrict Bulk Emails"):
neither this list nor the "Roles" tab's (`UserGroupGridHandler::loadData()`,
`UserGroup::withContextIds()` paged with no order) is sorted, so the
database returns the roles in whatever order it holds them, which can
differ between the two lists and between visits; the two were never seen
to differ.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same, on a seeded context and on one made on "Create Journal" ("Create
Press", "Create Server"); the lists read in one order again.

<a id="fn-i"></a>
**i** — Live-probed 2026-09-26 (Rule 12), all three apps: the Site
Administrator ticked "Author" and saved; it stayed ticked after a
reload; the manager's reopened "Notify" tab lacked "Author" and offered
every other role, the created one included; unticked and saved, "Author"
was offered again. While it was restricted the "Roles" tab still listed
"Author", a member's row in the users list still showed it, and an
"Email" from that row's menu reached the member. A box ticked and not
saved stayed ticked through a visit to the "Journal" ("Press", "Server")
side tab and was unticked after the "Users" tab and a reload, with no
question asked. Code: the form's option loop skips every id in
`disableBulkEmailUserGroups` (note b); the setting is read nowhere else
(`grep disableBulkEmailUserGroups` in lib/pkp and the three apps finds
the two forms, `PKPEmailController`, the context validator and OJS's
upgrade migration `OJSv3_3_0UpgradeMigration` only).
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same. An unsaved tick also stayed through the top tab "Plugins", a "Save"
on "Search Indexing" did not store it, and it was gone after leaving
through the "Hosted Journals" link above the page and opening the wizard
again. The browser's Back: note f-a9.

<a id="fn-j"></a>
**j** — Live-probed 2026-09-26 (Rule 13; Settings bullet 1), all three
apps: on a journal seeded with "Author" under "Disable Roles", the Site
Administrator unticked it under "Bulk Emails" and saved (no "Notify"
tab; the side tab held only the sentence), then ticked it again and
saved: "Author" was still ticked and the "Notify" tab still withheld it.
Each save kept every other journal's tick. Code: the site
form stores only `enableBulkEmails`; the context's
`disableBulkEmailUserGroups` is not touched by it.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs, with
"Author" and a created role restricted: the same.

<a id="fn-k"></a>
**k** — Live-probed 2026-09-26 (Side effects bullets 1, 2, 4), all
three apps, on a scratch journal with Authors a1, a2 (also a Reader), a3
(disabled), a4 (Author role ended) and a5–a7, and Reader r1. "Author" and
"Reader" with "Copy" ticked: a1, a2, r1 and the manager each got exactly
one email, a3 and a4 none; each email's To was the recipient alone, with
no Cc, Bcc or Reply-To. A send to the manager role with "Copy" ticked
gave the manager one email. Right after "Send Email" the job was queued
and nobody had mail; it was still queued about 15 seconds later. In
that gap a5 was disabled ("Disable User"), a7 removed ("Remove User")
and a6's address changed by the Site Administrator: after the jobs ran
a5, a7 and a6's old address had nothing and the new address had one
email. 50 recipients: "50 users", one job, 50 emails; 51: "51 users",
two jobs, 51 emails. Afterwards the manager had only their own copies
and "Tasks" read "No Items". Code:
`PKPEmailController::create()` collects
`Repo::user()->getCollector()->filterByContextIds([$contextId])->filterByUserGroupIds($ids)->getIds()`
(the collector's defaults: account status active, role assignment
active, one row per user), appends the sender's id with `copy` when not
already present (`copy` is cast with `(bool)`, so a posted "false"
counts as ticked: A5), splits the ids into `Mailer::BULK_EMAIL_SIZE_LIMIT`
(50) and dispatches one `BulkEmailSender` per chunk as a batch.
`BulkEmailSender::handle()` reloads the users with the same collector at
run time (so a user disabled or removed from the context in between is
skipped, and the current address is used) and sends one `Mailable` per
user, `to($user->getEmail(), $user->getFullName())`. The test install
runs no job runner (seed-facts "The task and job runners are off").
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same. In a second gap between a send to "Author" and its jobs, a disabled
Author was enabled ("Enable User") and a Reader ticked "Author" on their
Profile's "Roles" tab: neither got that email, and both got the next one.
An Author with no other role, removed with "Remove User", got neither. The
Author who kept another role: note f-a8.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-31 on `stable-3_5_0` (Side effects bullet 1),
all three apps, two runs: a manager who is also an Author, on a context
with one more Author, sent three emails to "Author": "Copy" never touched,
"Copy" ticked, and "Copy" ticked and then unticked before "Save". They got
one email each time, and so did the other Author. Code: `create()` appends
the sender's id only when `!in_array($currentUserId, $userIds)`.

<a id="fn-l"></a>
**l** — Live-probed 2026-09-26 (Side effects bullets 3, 5), all three
apps, on the send of note k with the subject "Office closed" and the
text "Dear {$recipientName}, the office is closed.": From was the
journal's principal contact ("K2 Office A" and the address Settings ›
Journal › "Contact" shows), the subject as typed, the text as typed with
the placeholder unreplaced and nothing after it, the same for every
recipient. a1, who had unticked every box on Profile › "Notifications",
received it. Code: `BulkEmailSender` builds a bare
`PKP\mail\Mailable` with `from($context contactEmail, contactName)`,
`subject()` and `body()`; the base class has no variables and no footer
(`addFooter()` adds nothing), so `Mailer::compileParams()` replaces
nothing and nothing is appended. The mail is sent with `Mail::send()`
directly, not through the notification manager, so no notification
setting of the recipient is read. `force_dmarc_compliant_from` is off in
the config template, so the From is not rewritten.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same; a second Author, with every "Do not send me an email for these types
of notifications." ticked, received it too. The principal contact's name
and address changed and saved between "Send Email" and the jobs: the email
came from the earlier ones, the next send from the new. `create()` hands
`contactEmail` and `contactName` to the job when it is queued.

<a id="fn-m"></a>
**m** — `PKPSiteBulkEmailsForm` (`FORM_SITE_BULK_EMAILS`,
`enableBulkEmails`, `admin.settings.enableBulkEmails.label` "Bulk
Emails", one box per hosted context, each app's
`admin.settings.enableBulkEmails.description`) on
`templates/admin/settings.tpl` tab `bulkEmails`, always available
(`AdminHandler::siteSettingsAvailability()`). The empty default is
seed-facts' ("Bulk Emails" has no journal ticked, 2026-09-25); both ends
were driven by *Users management* (its note t). Live-probed 2026-09-26
(Settings bullet 1), all three apps: one box per hosted context (as
many as the Hosted list's rows), the seeded journal and a scratch one
seeded without the setting unticked; the list's description ends by
pointing to each journal's settings wizard in the Hosted list. The form
is the *Site settings* feature's; this spec cites it only.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same, a journal made on screen included.

<a id="fn-n"></a>
**n** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 10a), all three apps,
two runs. A role made with "Create New Role" was missing from "Notify" on
the same page and offered after a reload; it was in "Disable Roles" once
the wizard was loaded. A role nobody held, removed on "Roles" in a second
page, stayed offered on the open "Notify" tab: the window read "0 users"
and the send was refused (400) with "You are not allowed to send an email
to users in one or more of the selected roles." One of two Authors disabled
(in the database) while the tab was open: the window read "2 users", the
queued job named the other Author alone, and only that one got the email;
on the reopened tab the window read "1 users". Code: the roles and
`userGroupCounts` are built into the page by `ManagementHandler::access()`
(notes a to c); the send checks and collects anew (notes g, k).

<a id="fn-s"></a>
**s** — Scenario seeding. Every scenario runs on OJS, OMP and OPS, each on
its own scratch journal (press, preprint server) from
`POST scenarios/context` with `bulkEmails: true` (the journal ticked under
"Bulk Emails") and throwaway `users[]` (names from `givenName` and
`familyName`; usernames carry the scenario's tag; password the username
twice; email `<username>@mail.test`). The first entry, `roles: ['manager']`,
is the Journal Manager (Press Manager, Preprint Server Manager) every
scenario signs in as or opens in the second browser. The Site Administrator
of scenarios 3 to 5 is `admin` (password `admin`), whom the context factory
also enrols as a manager of every scratch context; no scenario sends to the
manager role. Scenario 1: Quinn Ashdown `author`, Nova Reyes `author` with
`disabled: true`, Lena Ortiz `author` and `reader`, Rui Tanaka `reader`, Kai
Moreno `roles: []` with `pastRoles: [{role: 'author'}]` (the role ended
today); the principal contact from `context.contactName` and
`context.contactEmail`, and a technical support contact from `supportName`
and `supportEmail`, without which the "Contact" tab's "Save" is refused
(*Journal identity & about pages*, its A3). Its two changes before the
second drain, Nova enabled and the contact saved, are made on the screens.
Scenario 2:
`customRoles: [{key: 'dataCurator', level: 'assistant', name: 'Data curator', abbrev: 'DC'}, {key: 'spareDesk', level: 'assistant', name: 'Spare desk', abbrev: 'SD'}]`,
Quinn Ashdown `dataCurator`; "Night desk" is made on the screen. Scenarios 3
to 5: Quinn Ashdown `author`. Scenario 4 adds Rui Tanaka and Lena Ortiz,
`reader` each, and the `spareDesk` role of scenario 2, which no entry of
`users[]` names, so that "Remove" takes effect. Scenario 5 unticks the
journal on Site Settings › "Bulk Emails" by screen, as the Site
Administrator. The key `disableBulkEmailRoles` seeds roles ticked under
"Disable Roles"; no scenario here starts from it, scenarios 3 and 4 tick the
boxes on the screen. Mail is read in the mail catcher, Mailpit at
`http://127.0.0.1:8025` (`MAILPIT_URL`), scoped by recipient address, after
the test's own `runJobs()` drain ("once the site's background jobs have
run"; by hand: `php lib/pkp/tools/jobs.php run` from the application's root,
the command `runJobs()` wraps). Scenario 3 waits for no drain. Live-probed
2026-09-26, all three apps: each key and account shape above but the two
support-contact keys showed on the screens as described. The drive of
2026-12-31 on `stable-3_5_0` seeded `bulkEmails`, `customRoles`, `disabled`
and `pastRoles` the same way.

<a id="fn-f-a1"></a>
**f-a1** — `FormComponent::getConfig()` adds a default page with
`submitButton` `common.save` "Save" when a form declares none, and
`PKPNotifyUsersForm` declares none; `getConfig()` passes
`manager.setup.notifyUsers.send` "Send Email" only as the dialog's title
and button (`sendLabel`). Unchanged since the form arrived with
pkp/pkp-lib#4017 (lib/pkp `891eba202`, ui-library `eda42e56`,
2020-11-25). Live-probed 2026-09-26, all three apps: the only button
under the form reads "Save"; only the window says "Send Email".
Walked on `stable-3_5_0` 2026-10-04 for the issue report, all three apps:
the same.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the same.
Issue report: [pkp-e2e#912](https://github.com/pkp/e2e/issues/912) ([docs/issues/U55-A1-notify-send-button-reads-save.md](../../../../docs/issues/U55-A1-notify-send-button-reads-save.md)).

<a id="fn-f-a2"></a>
**f-a2** — The ignored `'required' => true` of note b, present since
pkp/pkp-lib#4017 (2020-11-25), and `NotifyUsersForm.vue::nextPage()`,
which opens the dialog before `Form.vue::submit()` runs its
`validateRequired()`. The server's refusals are note d's. Live-probed
2026-09-26, all three apps: no required mark (note b), the window on
"0 users" for an empty form (note c), the fields named only after "Send
Email" (note d).
Walked on `stable-3_5_0` 2026-10-04 for the issue report, all three apps:
the same.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the same.
Issue report: [pkp-e2e#913](https://github.com/pkp/e2e/issues/913) ([docs/issues/U55-A2-notify-required-fields-unchecked.md](../../../../docs/issues/U55-A2-notify-required-fields-unchecked.md)).

<a id="fn-f-a3"></a>
**f-a3** — `NotifyUsersForm.vue::nextPage()` adds the per-role counts of
note c, while the send collects distinct user ids (note k) and appends
the sender's own id only for `copy`. Since pkp/pkp-lib#4017
(2020-11-25); pkp/pkp-lib#13184 (lib/pkp `ec01545b97`, 2026-09-03)
changed which members each role's count includes, not the sum. Live-probed
2026-09-26, all three apps: "Author" + "Reader" read "4 users" for three
emails (note c); "Nobody role" with "Copy" read "0 users" for the
manager's one email (note f).
Walked on `stable-3_5_0` 2026-10-14 for the issue report, all three apps,
on PKP's default test data: "Author" read 20 (OMP 17, OPS 19), "Author" +
"Reader" 40 (34, 38), with "Copy" ticked too the same, and 21 (18, 20)
emails arrived, one to each address.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the same,
on throwaway accounts (note c) and on PKP's default test data, where
"Author" with "Reader" read 40 (OMP 34, OPS 38).
Issue report: [pkp-e2e#914](https://github.com/pkp/e2e/issues/914) ([docs/issues/U55-A3-notify-total-counts-person-per-role.md](../../../../docs/issues/U55-A3-notify-total-counts-person-per-role.md)); the double count is `pkp/pkp-lib#12548` (open).

<a id="fn-f-a4"></a>
**f-a4** — Note f. Since pkp/pkp-lib#8734 (lib/pkp `59f33cb8d`,
2023-03-22), which moved sending to batched jobs and made
`totalBulkJobs` the page's only signal of success. Live-probed
2026-09-26, all three apps (note f).
Walked on `stable-3_5_0` 2026-10-04 for the issue report, all three apps:
the same.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the same;
sent by a Site Administrator with no role in the journal, not even the
copy arrived (note f-a6).
Issue report: [pkp-e2e#915](https://github.com/pkp/e2e/issues/915) ([docs/issues/U55-A4-notify-send-to-nobody-accepted-silently.md](../../../../docs/issues/U55-A4-notify-send-to-nobody-accepted-silently.md)).

<a id="fn-f-a5"></a>
**f-a5** — The "Copy" field of note b is a `FieldOptions` with the
non-array value `0`, so Vue's checkbox `v-model` holds `true` or
`false`, and `Form.vue` posts `submitValues` form-encoded through
`$.ajax`: the send carries `copy=0` for a box never touched,
`copy=true` ticked, and `copy=false` ticked and then unticked.
`PKPEmailController::create()` reads `case 'copy': $params[$param] =
(bool) $val;`, and `(bool) "false"` is true, so `!empty($params['copy'])`
appends the sender's id (note k). The option's value, `1`, plays no part:
a checkbox bound to a non-array holds only `true` or `false`. The field and
the cast both date from pkp/pkp-lib#4017 (lib/pkp `891eba202`,
2020-11-25). A fix reads the value as a boolean string
(`filter_var($val, FILTER_VALIDATE_BOOLEAN)`) or gives the field an
array value (`'value' => []`), so an unticked box posts an empty value.
Live-probed 2026-10-13 (Fields, the "Copy" row; Side effects bullet 1),
OJS and OMP four runs each, OPS two, a send to "Author" (one member) in
three ways: ticked and then unticked before "Save" posted `copy=false`,
the queued job carried the Author and the manager, and after the jobs
ran each had one email addressed to them alone, while the box read
unticked at "Save" and the window read "1 users"; never ticked (two
runs per app) posted
`copy=0`, the job carried the Author alone, and the manager had no
email; ticked posted `copy=true` and sent both, the window again "1
users". Every send answered 200 `{"totalBulkJobs":1}` with the "queued"
line.
Walked on `stable-3_5_0` 2026-10-21 for the issue report (lib/pkp
`68512b5fda`), all three apps: ticked and then unticked, the manager still
got the email.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs, a manager
who is no Author and a send to "Author" (two members): the same three
outcomes, the window reading "2 users" each time.
Issue report: [pkp-e2e#1058](https://github.com/pkp/e2e/issues/1058) ([docs/issues/U55-A5-notify-copy-unticked-still-sent.md](../../../../docs/issues/U55-A5-notify-copy-unticked-still-sent.md)).

<a id="fn-f-a6"></a>
**f-a6** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
of each script. `K2/k2.js`, part `sitecopy`: a second Site Administrator
(made in the database) with no role in the journal ticked "Copy" and sent
to "Author" (one member); the "queued" line showed, the queued job held two
people, and after it ran the Author had one email and the sender none.
`admin` in the same journal, as a manager and then with Reader alone, got
the copy each time. `K1/k1.js`, parts `td1` and `extra`: `admin` with no
role the same, and with only a role nobody holds ticked the window read "0
users", the answer was `totalBulkJobs: 1`, the "queued" line showed, and no
email went out. Code: `PKPEmailController::create()` appends the sender's
id to the recipients, and `BulkEmailSender::handle()` reloads them with
`filterByContextIds()`, which drops an account with no current role in the
context. The same two steps stood in the first version (pkp/pkp-lib#4017,
lib/pkp `891eba202`, 2020-11-25).

<a id="fn-f-a7"></a>
**f-a7** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs,
`K1/k1.js`, part `extra`: with three errors, and with "Email" the only one,
each click scrolled the page to its top and left the focus on the button;
with "Email" filled and "Subject" missing the click scrolled to "Subject".
Pressed with Enter among three errors, the page moved 29 pixels on OJS and
not at all on OMP and OPS. Code: `FormErrors.vue::showNextError()` always
takes the first error of the answer, and `create()` lists `body` first;
`Form.vue::showField()` scrolls to the first element whose id holds the
field's name, for "Email" `notifyUsers-body-control`, the text box the
editor hides.

<a id="fn-f-a8"></a>
**f-a8** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs,
`K2/k2.js`, part `late`: between a send to "Author" and its jobs, a member
who was Author and Section Editor (Series Editor, Moderator) had the Author
role ended with "Remove Role" on their roles page. The queued email
reached them; the next send to "Author" did not. Code:
`BulkEmailSender::handle()` reloads the recipients by context and user id
and never by role: the job is not given the ticked roles. So since the
first version (pkp/pkp-lib#4017, lib/pkp `891eba202`, 2020-11-25).

<a id="fn-f-a9"></a>
**f-a9** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs.
"Notify" (`K1/k1.js`, parts `leave` and `extra`): "Author", "Copy", a
subject and a text filled in, another Settings page opened through the side
menu, then Back. Chromium, with its store of left pages off and on, showed
the ticks and the subject, "Email" empty; the window read "0 users" and the
send was refused (400) with all three messages, after which "Roles" and
"Subject" were drawn empty and "Copy" still ticked. Firefox showed an empty
form. "Disable Roles" (`K2/k2.js`, part `wiz`): a role ticked and not
saved, "Hosted Journals" above the page pressed, then Back; the box was
ticked, "Save" posted an empty `disableBulkEmailUserGroups` and showed
"Saved", the box emptied, and the reopened wizard had no tick; read in
headless Chromium alone. The page is loaded anew on Back and the browser
fills in the boxes it remembers, which the form's script does not notice.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| The "Notify" tab: the form and its "Send Email" window | Settings › Users & Roles › "Notify" (`{journal}/management/settings/access#notify`; the page is *Users management*'s) | AFFM-114 |
| The "queued" line and "Send another email" | the same tab after a send | AFFM-115 |
| "Restrict Bulk Emails" › "Disable Roles" | Administration › Hosted Journals › "Settings wizard" › "Journal Settings" › "Restrict Bulk Emails" (`index/admin/wizard/{id}`; saved by `PUT {journal}/api/v1/contexts/{id}`) | AFFM-201 |
| The send | `POST {journal}/api/v1/_email` | API-002 |
| The queued sending | `PKP\jobs\bulk\BulkEmailSender` | JOB-002 |
| Site Settings › "Bulk Emails" (rider; the form is *Site settings*') | Administration › Site Settings › "Site Setup" › "Bulk Emails" (`index/admin/settings#setup/bulkEmails`) | AFFM-220 |

## Reference — code anchors

- **Page and tab**: `lib/pkp/pages/management/ManagementHandler.php`
  (`access()`); `lib/pkp/templates/management/access.tpl`;
  `lib/ui-library/src/components/Container/AccessPage.vue`.
- **Form**: `lib/pkp/classes/components/forms/context/PKPNotifyUsersForm.php`;
  `lib/ui-library/src/components/Form/context/NotifyUsersForm.vue`;
  `lib/ui-library/src/components/Form/Form.vue`, `FormPage.vue`;
  `lib/pkp/classes/components/forms/FormComponent.php`, `Field.php`.
- **Send**: `lib/pkp/api/v1/_email/PKPEmailController.php`; each app's
  `api/v1/_email/index.php`; `lib/pkp/jobs/bulk/BulkEmailSender.php`;
  `lib/pkp/classes/mail/Mailer.php` (`BULK_EMAIL_SIZE_LIMIT`),
  `Mailable.php`; `lib/pkp/classes/user/Collector.php`;
  `lib/pkp/classes/userGroup/UserGroup.php` (`scopeWithActiveUserCount()`).
- **Restriction**: `lib/pkp/classes/components/forms/context/PKPRestrictBulkEmailsForm.php`;
  `lib/pkp/pages/admin/AdminHandler.php` (`wizard()`,
  `siteSettingsAvailability()`); `lib/pkp/templates/admin/contextSettings.tpl`;
  `lib/pkp/classes/services/PKPContextService.php` (`validate()`);
  `lib/pkp/schemas/context.json` (`disableBulkEmailUserGroups`).
- **Site list (rider)**: `lib/pkp/classes/components/forms/site/PKPSiteBulkEmailsForm.php`;
  `lib/pkp/templates/admin/settings.tpl`; `lib/pkp/schemas/site.json`
  (`enableBulkEmails`).
- **Strings**: `lib/pkp/locale/en/manager.po` (`manager.setup.notifyUsers*`),
  `api.po` (`api.emails.400.*`, `api.emails.403.notAllowedUserGroup`),
  `admin.po` (`admin.settings.restrictBulkEmails`,
  `admin.settings.disableBulkEmailRoles.label`); each app's
  `locale/en/admin.po` (`admin.settings.enableBulkEmails.description`,
  `admin.settings.disableBulkEmailRoles.description`,
  `…contextDisabled`) and `locale/en/api.po` (`api.emails.403.disabled`).
