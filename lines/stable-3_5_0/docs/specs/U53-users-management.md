---
name: users-management
status: verified
---

# Users management

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal's managers look after the people who work in it. On Settings ›
Users & Roles they find an account in the journal's list of users and act
on it: open its roles, email the person, disable or re-enable the account,
remove the person from the journal, or merge a duplicate account into
another. The Site Administrator has an older list of the same kind for
every hosted journal, where accounts can also be created directly and
roles given without an invitation. Giving roles by invitation, the page
the list's "Edit" opens, and impersonating a user belong to their own
features; this spec covers the list, its search and every other row
action.

## Actors & permissions

Who opens Settings › Users & Roles is the Settings gate of
[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access):
the journal's **manager-level roles** while their role has "Permit
changes to Settings" ticked (on a journal or press the Journal Manager,
the Editor and the Production Editor; on a preprint server the Preprint
Server Manager), and the Site Administrator. Below, "a manager" is any of
them.

<a id="reach"></a>
A user is **within a manager's reach** when every role the user
holds or has ever held anywhere on the site sits in a journal where that
manager also holds a manager-level role; a role ended in another
journal still puts the user out of reach. A Site Administrator's account
is never within a manager's reach. The Site Administrator reaches every
other account, with one exception below. <sup>n</sup>

The exception is a second Site Administrator's account. On Settings ›
Users & Roles › "Users" of a journal where that account holds a role,
the Site Administrator's "…" menu on its row offers the same actions as
on any other user's, but the app refuses these: <sup>v</sup>

- "Merge user" opens the "Merge user" window, but once an account is
  chosen in it, "OK" in the "Confirm" dialog leaves the dialog open with
  a spinner, both its buttons greyed and no message; Escape closes it,
  and the account is not merged ⚠ [A21](#a21). <sup>td21</sup>
- "Login As" ends on an error page (see
  [Login & sessions](U01-login-and-sessions.md#who-may-impersonate),
  Rules 14a, 14b). <sup>td21</sup>
- "Disable User" and "Enable User" open a window that only refuses
  (Rule 13).
- "Remove User" ends in an "Error" dialog, and the account keeps its
  roles (Rule 15).

A manager whose own manager-level role in another journal has ended meets
the same refusals of "Login As" and "Merge user": the ended role still
counts for the menu, so the rows of people active in that journal offer
both. <sup>td21</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open the "Users" list, search it and page through it** | • whoever opens Users & Roles (above), at the address the side menu's "Users & Roles" opens, `{journal}/management/settings/access`. Typed as the shorter `{journal}/management/access`, the page answers the manager-level roles with the access-denied page "The current role does not have access to this operation."; a Site Administrator who holds a manager role in the journal opens it at either address <sup>a</sup><br>• Site Administrator with no role in the journal, or whose roles there have all ended: only by typing the page's address. On a journal either address opens the page; on a press or preprint server `{journal}/management/settings/access` answers the access-denied page and the shorter `{journal}/management/access` opens it. The page opens with no dialog and its tabs open, but it has no side menu, and so none of its links to the other Settings pages and to "Administration" <sup>td1</sup><br>• Site Administrator whose only role in a journal is Reader: only by typing the page's address, `{journal}/management/settings/access`. The page opens with the list (their own row, "Reader", its menu "Edit" and "Email") under an "Error" dialog, "The current role does not have access to this operation."; once "OK" closes it, the list, the tabs and the side menu's "Administration" work, and the other pages under "Settings" open under the same dialog. On a press or preprint server that address answers the access-denied page, but the shorter `{journal}/management/access` opens the page the same way; there every link under the side menu's "Settings" leads to the access-denied page <sup>td1</sup><br>• every other role: no "Settings" in the side menu, and the address answers the access-denied page "The current role does not have access to this operation." (see *Journal identity & about pages*) |
| **"Edit"** (open the user's roles page) | • every manager, on every row, their own included (Rule 8) <sup>e</sup><br>• Site Administrator with no role in a press or preprint server: offered on the list they open by its short address (row above), but it leads to the access-denied page ⚠ [A32](#a32) <sup>td1</sup> |
| **"Email"** | • every manager, on every row, their own included (Rule 9); on a disabled account's row it fails (Rule 11) ⚠ [A26](#a26) <sup>f</sup> |
| **"Disable User" / "Enable User"** | • Site Administrator: every row but their own (Rules 10–12); on another Site Administrator's row it is refused (Rule 13)<br>• other managers: offered on every row but their own. It takes effect for a user whose current roles all sit in the manager's journals, a user whose role elsewhere has ended included; for anyone else, the Site Administrator included, it is refused (Rule 13) ⚠ [A1](#a1) <sup>g</sup> |
| **"Remove User"** (from this journal) | • every manager, on the rows that name a role under "Roles" (Rule 7), never on their own row (Rule 14). It works for users outside the manager's [reach](#reach) too, ending only this journal's roles. It fails for every manager, the Site Administrator included, on the row of a Site Administrator (Rule 15) ⚠ [A2](#a2), and on the row of a user whose only role has not yet begun ⚠ [A19](#a19) <sup>c</sup> |
| **"Merge user"** | • Site Administrator: the rows of every account but their own<br>• other managers: the rows of users within their [reach](#reach), never their own (Rules 16–17) <sup>i</sup> |
| **"Login As"** | • offered on the rows of users the signed-in manager may impersonate; the action itself and who may use it belong to [Login & sessions](U01-login-and-sessions.md#who-may-impersonate) <sup>o</sup> |
| **Manage a journal's users from Administration** (the Settings wizard's "Users" tab: "Add User", "Edit User" and the other row actions) | • Site Administrator only (Rules 19–24) <sup>k</sup> |

## Fields & validation

The "Current Users" list (Settings › Users & Roles › "Users"), one row per
account:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Search box, reading "Enter a user's name, role (e.g Journal editor), or affiliation" until something is typed | — | The list narrows as the text is typed (Rule 6). On a press and a preprint server the example names a role those apps do not have ⚠ [A4](#a4) <sup>p</sup> <sup>td17</sup> |
| "Name" | — | The account's preferred public name when it has one, otherwise its given and family names; an ORCID icon follows when the account carries an ORCID iD, verified or not, and a red crossed-out person icon when the account is disabled. To a screen reader both icons are unnamed images ⚠ [A12](#a12) <sup>b</sup> |
| "Email" | — | The account's email address <sup>b</sup> |
| "Roles" | — | Each role the user has in this journal with no end date, one per line, a role whose start date is still to come included ⚠ [A18](#a18). A role with an end date is not shown, even while that date is still to come (Rule 3a), and roles in other journals never are. A role the user holds today and has once more from a later date (see *[User profile](U03-user-profile.md)*, Rule 13) stands there twice, each line with its own date; one that was removed and taken again stands there once <sup>b</sup> <sup>td23</sup> |
| "Start Date" | — | The date each of those roles began or will begin, on the role's line; empty for a role that carries no start date, such as the manager role a journal gives the Site Administrator when it is created (the user's roles page reads "---" there) <sup>b</sup> |
| "Affiliation" | — | The account's affiliation <sup>b</sup> |
| The "…" button at the row's end | — | Opens the row's actions (Rule 7); a screen reader names it "Options" <sup>q</sup> |

The "Email" window (Rule 9):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Subject" | yes | Empty, "Send Email" sends nothing, and "This field is required." shows under the field <sup>td4</sup> |
| "To" | — | Read-only, "{full name} <{email}>" of the row's account <sup>f</sup> |
| "Body" | yes | A text editor. Empty, "Send Email" opens a browser message box, "This field is required.", and the notice "Please provide the email body text." stands at the top right of the page for a few seconds, with nothing under the field; the window stays open and no email is sent <sup>td4</sup> |

The "Disable {full name}" and "Enable {full name}" windows (Rules 10–12):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Reason for disabling user" | no | Free text. The Login page quotes it to the disabled user (see *Login & sessions*, Rule 2) <sup>g</sup> |
| "Reason for enabling user" | no | Arrives holding the reason typed when the account was disabled ⚠ [A7](#a7) <sup>h</sup> |

The "Merge user" window's list and the Site Administrator's older grid
(Rules 16, 19) share a list with the columns "Given Name", "Family Name",
"Username", "Roles" and "Email", the last one headed "Email address" on
some installs (the install, not a setting, decides; see
[Contributors & affiliations](U41-contributors-and-affiliations.md#a19),
its A19), and one search form. The "Search" link above the list opens
the form; it closes after each search, and the link opens it again with
the last text in it. The "Roles" column names the user's
roles in this journal, empty for a user whose roles here have all
ended; a role with no start date is named like any other, such as the
manager role the Site Administrator holds in a journal they created
(now and then "Production editor" instead:
[Hosted journals](U59-hosted-journals.md#a13), its A13) and every role
carried over from before an upgrade to 3.5. <sup>i</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Search" (a text box) | no | Pressing the form's "Search" button lists the accounts whose details contain the text <sup>i</sup> |
| Role select, "All Roles" by default | no | Narrows the list to the accounts that hold, or have held, one role of the journal; one whose role has ended shows nothing for it under "Roles" <sup>i</sup> |
| "Include users with no roles in this journal." ("…in this press.", "…in this server.") | no | Unticked by default: the list shows the accounts that hold or have held a role in this journal. Ticked, it also shows accounts that never held one, but with a role chosen in the select it adds nobody <sup>i</sup> |

The Site Administrator's "Add User" (step 1) and "Edit User" windows
(Rules 21, 24):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Given Name" | yes | In the site's primary language; missing: "This field is required." under the box, before anything is sent. On "Add User", a journal whose primary language is another one needs the name in both: the box shown is the journal's language, and the site's opens under it once the cursor is in the box. With only the site's missing, "OK" is refused with the notice "A given name is required. ({language})". A "Family Name" typed in another language without a given name in it is refused ("You have added a family name for a language that is missing the given name. Please add a given name for this language.") <sup>l</sup> |
| "Family Name" | no | <sup>l</sup> |
| "Preferred Public Name" | no | <sup>l</sup> |
| "Username" | yes, new accounts only | Lower-case letters, digits, hyphens and underscores, beginning and ending with a letter or digit, with no two hyphens in a row. For a name with a capital letter, a space inside it, a full stop or two hyphens in a row, "OK" keeps the window on step 1 with the notice "The username can contain only lower-case alphanumeric characters, underscores, and hyphens, and must begin and end with an alphanumeric character." at the top right; a space at the end is dropped and the name accepted. The box stops taking characters after the 32nd, without a word. A name already taken is refused ("The selected username is already in use by another user."). "Suggest" beside it fills in the initial of the given name followed by the family name in lower case (the given name alone when there is no family name), with a number added when that is taken; with no given or family name typed it leaves the box empty and says nothing. For a family name of 32 letters or more it writes a username "OK" refuses as too long ⚠ [A27](#a27). On "Edit User" the username shows as plain text and cannot change <sup>l</sup> |
| "Email" ("Email address" on some installs, as in the list above) | yes | A valid address not used by another account ("The selected email address is already in use by another user.") <sup>td15</sup> |
| "Password" and "Repeat password" | new accounts, unless "Generate Password" is ticked | At least the site's minimum length, six characters on a default install ("The password must be at least 6 characters."), and both the same ("The passwords do not match."). On "Add User" both boxes stop taking characters after the 32nd, without a word, as the Login page's does (see *[Login & sessions](U01-login-and-sessions.md#a1)*, its finding A1). On "Edit User" both may stay empty: "Leave the password fields blank to keep the current password." <sup>l</sup> <sup>m</sup> |
| "Generate Password" ("Generate random password for this user.") | no, new accounts only | Rule 23 <sup>l</sup> |
| "Change Password" ("User must change password on next log in.") | no | Ticked when "Add User" opens (Rule 23). On "Edit User" it always opens unticked, whatever the account's flag, and "OK" saves it as shown, so a flag already set is cleared; see *[Login & sessions](U01-login-and-sessions.md#a10)*, its finding A10 <sup>l</sup> <sup>m</sup> |
| "Country" | no | <sup>l</sup> |
| "Notify User" ("Send user a welcome email.") | no, new accounts only | Unticked by default; sends the welcome email (Side effects) <sup>l</sup> |
| "More User Details" (a link that opens more fields) | no | "Homepage URL" (a valid address; anything else brings "Please enter a valid URL." under the box before anything is sent, so the window's other refusals wait for the next "OK"), "Phone", "Working Languages", "Reviewing interests", "Affiliation", "Bio Statement (e.g., department and rank)", "Mailing Address", "Signature" <sup>l</sup> |
| "Editorial Notes" | no, "Edit User" only | Shown to a Site Administrator editing another account that holds a reviewer role <sup>m</sup> |
| "User Roles" (a box per role of the journal) | at least one ("Edit User" and "Add User" step 2) | Missing: "You need to select at least one role to be associated with this user." (Rules 22, 24) <sup>l</sup> <sup>m</sup> |
| "Appear on Masthead" (a box per role of the journal) | no | All ticked when step 2 opens, where every one can be unticked. The choice is kept only for a role ticked under "User Roles" with it: the box of a role the account does not hold reads ticked again on "Edit User". A reviewer role is saved as appearing whatever its box says ⚠ [A28](#a28). On "Edit User" a reviewer role's box is ticked and cannot be changed, whether or not the account holds that role <sup>l</sup> <sup>m</sup> |

## Rules & state

**The "Users" list**

1. **Where it lives.** Settings › Users & Roles opens the page headed
   "Users & Roles" with the tabs "Users", "Roles", "Notify" (only while
   the site allows this journal bulk email, Settings bullet 1), "Site
   Access Options" and "ORCID". The "Users" tab holds, top to bottom, the
   "Invitations" table with its "Invite to a role" button (see
   [User invitations](U06-user-invitations.md)) and the list headed
   "Current Users ({n})" this spec describes. A change typed on a tab
   and not saved stays while the user moves between the tabs and is gone
   without a warning once the page is left, as on every Settings page
   (see *Journal identity & about pages*, Rule 5). <sup>a</sup>
2. **Who is listed.** Every account that holds a role in this journal, or
   held one that has since ended, enabled and disabled accounts alike. An
   account whose roles all sit in other journals is not listed. <sup>b</sup>
3. **A user with no role left stays listed.** After "Remove User"
   (Rule 14) the row stays, its "Roles" and "Start Date" cells empty, and
   its menu no longer offers "Remove User" ⚠ [A3](#a3). <sup>c</sup> Two
   rarer ways lead to the same state. The user's roles page refuses to end
   a user's last role, but not when another manager has removed the user's
   other role since the page was opened (see *User invitations*, Rules 13,
   13b). And a user can untick their last role on the "Roles" tab of their
   own profile (see *User profile*). <sup>td22</sup>
3a. **A role with an end date still to come.** On a journal or a press an
   import through Tools › "Users XML Plugin" (see [Import &
   export](U63-import-export.md)) can give a role an end date that has not
   yet come; a preprint server installs no such import, and its invitation
   takes a start date only. Until that date the user holds the role, and
   "Editorial Masthead" lists them under it. When it is their only role here,
   their row reads as in Rule 3: nothing under "Roles" and "Start Date"
   [A18](#a18), and no "Remove User" in the menu. On the user's roles page
   the role shows its End Date and "User Removed From Role" where "Remove
   Role" would be (see [User invitations](U06-user-invitations.md), Rule 13),
   so neither screen can end this only role early ⚠ [A20](#a20). Only
   the Site Administrator can, with "Remove" on the user's row in the
   Settings wizard's "Users" tab (Rule 20): the role then ends that day,
   and "Editorial Masthead" no longer lists the person. <sup>c</sup>

   When the user also holds today a role with no end date, the row names
   that role alone and offers "Remove User", which ends both roles that
   day (Rule 14); "Editorial Masthead" then no longer lists the person.
   <sup>c</sup>
4. **Order and count.** Rows run from the oldest account to the newest,
   so on a fresh install the Site Administrator comes first. The heading's
   number counts every account the list holds, or every match while a
   search is active. <sup>b</sup>
5. **Paging.** The list shows 25 rows a page, whatever the journal's
   "Items per page". A line under it reads "Showing 1 to 25 of {n}", and
   page buttons appear only when there is more than one page. <sup>d</sup>
6. **Searching.**
   - 6a. The list narrows as the text is typed, a moment after the last
     key; Enter is not needed and changes nothing more. The × button at
     the box's end ("Clear search phrase" to a screen reader), there once
     the list is narrowed, empties the box and shows the whole list again.
     Text dragged into the box with the mouse stands there unsearched
     until a key is pressed in the box ⚠ [A29](#a29). A new search starts
     again at the first page. While a later page is open, any other key
     used in the box brings the first page back too: an arrow key, or the
     Tab key that moves into the box. Clicking into the box, or leaving it
     with Tab, does not. <sup>p</sup> <sup>td17</sup>
   - 6b. Every word typed must match somewhere in the account, as part of
     a word and ignoring letter case: the username, the email address,
     the given, family or preferred public name, the affiliation, the bio
     statement, the ORCID iD, the reviewing interests, or the name, in any
     of the site's languages, of one of the user's roles in any journal, an
     ended role included, although the list's "Roles" cell leaves ended
     roles out. Two words that match two different accounts find neither.
     <sup>p</sup>
   - 6c. When nothing matches, the heading reads "Current Users (0)",
     the list's only line reads "No Items", and the line under it
     "Showing 0 to 0 of 0". <sup>td3</sup>
7. **The row menu.** The "…" button at the end of a row, named
   "Options" for a screen reader, opens its actions. A row offers: <sup>q</sup>

   | Action | Offered on |
   |---|---|
   | "Edit" | every row |
   | "Email" | every row |
   | "Login As" | the rows that offer "Merge user" (see *Login & sessions*) |
   | "Remove User" | rows that name a role under "Roles" (Fields), never the signed-in user's own: a role not yet begun counts [A19](#a19), a role with an end date still to come does not [A20](#a20) |
   | "Disable User", or "Enable User" on a disabled account | every row but the signed-in user's own |
   | "Merge user" | rows of users within the signed-in manager's [reach](#reach) (Actors paragraph), never their own |

   The menu opens under its button, also when the window has no room
   below: on the last rows of the list part of it can stand below the
   window's edge until the page is scrolled. Escape closes the open menu
   and puts the focus back on its button. Tab closes it too, but the focus
   is then on no control until Tab is pressed again, which goes on to the
   next row's button. <sup>q</sup> <sup>td16</sup>

8. **"Edit".** It opens the user's roles page for this journal: the
   breadcrumb "Users & Roles / Invite user to take a role", an empty page
   heading, the steps "1 Enter details" and "2 Review & invite for roles",
   and "STEP 1 - Enter details and invite for roles" over the user's
   details and roles table. There adding a role sends the user an
   invitation. "Remove Role" and a masthead change take effect at once,
   each with an email to the user, on a press and a preprint server as on
   a journal. "View more details" under the user's details adds seven
   read-only lines, and nothing folds them away again. A role removed and
   later taken again has two rows in the table, the ended one and the
   current one. That page belongs to
   [User invitations](U06-user-invitations.md) (its Fields, and its Rules 13
   to 13d). <sup>e</sup> <sup>td18</sup>
8a. **The roles page's address.** The address "Edit" opens is
   `{journal}/management/settings/user/{user id}`, ending in the number
   of the user's account. Typed with a number no account has, it shows a
   page reading only "404 Not Found". Typed with 0, with no number, or
   with an end that does not read as a number (`abc`, `{user id}abc`), it
   shows a blank page ⚠ [A23](#a23). <sup>e</sup> <sup>td26</sup>

**Email**

9. **"Email".** It opens the side window "Email" (Fields). "Send Email"
   sends one email from the signed-in user's name and address to the
   account's address, with the subject and body as typed, and closes the
   window with no message saying the email went. No stored template is
   used, and no screen keeps a copy of what was sent. "Cancel" closes the
   window and sends nothing (Rule 9b). On a disabled account's row "Email"
   fails (Rule 11). <sup>f</sup>
9a. **When the mail server cannot be reached.** "Send Email" closes the
   window just the same, no email leaves, and nothing says so
   ⚠ [A24](#a24). A mail server that accepts the connection and never
   answers keeps the window open for a minute, "Send Email" greyed beside
   a spinner; the window then closes the same way. <sup>td20</sup>
9b. **Leaving a window with something typed.** This holds for "Email",
   "Disable {full name}" and the Site Administrator's "Add User" and "Edit
   User" (Rules 21, 24).
   - "Cancel" closes the window and drops what was typed without asking.
   - The window's "Close" first asks "The data on this form has changed.
     Do you wish to continue without saving?" Pressing "Cancel" in that
     question keeps the window and its text.
   - Escape asks the same once the cursor has left the changed box.
     Pressed in the box, it closes the window and drops the text without
     asking. <sup>td27</sup>

**Disabling and enabling**

10. **"Disable User".** It opens the side window "Disable {full name}".
    Under the title a line reads "Current Roles : {roles}" ⚠ [A6](#a6),
    then the box "Reason for disabling user" under the note "Please note
    that once a user is disabled, you won't be able to add them to any
    roles until the user is enabled again." "OK" disables the account: the
    window closes, the row's name gains the disabled icon, and its menu
    reads "Enable User". "Cancel" closes the window with no change and no
    question; a reason typed there is not kept (the other ways out: Rule
    9b). <sup>g</sup>
11. **A disabled account.**
    - It cannot sign in: the Login page refuses it, quoting the reason
      when one was typed (see *Login & sessions*, Rule 2). <sup>g</sup>
    - Any session it has open ends: the user's next page that needs
      signing in (their profile, "Start A New Submission", the dashboard)
      shows the Login page, and a public page opens signed out. <sup>td5</sup>
    - It cannot be given a role by invitation (see *User invitations*,
      Rule 14). <sup>g</sup>
    - It keeps its roles and its row, and can still be edited (Rule 8) and
      merged (Rule 16). <sup>g</sup>
    - "Email" on its row fails: the "Email" window opens empty under an
      "Error" window, "An unexpected error has occurred. Please reload the
      page and try again." [A26](#a26). <sup>f</sup>
12. **"Enable User".** It opens "Enable {full name}" with the same
    "Current Roles : {roles}" line and the box "Reason for enabling user"
    under the note "Once the user is enabled, they will regain access to
    the site, and you'll be able to invite them to roles as needed." "OK"
    enables the account: the icon goes, the menu reads
    "Disable User" again, and the user can sign in. The box arrives holding
    the reason typed when the account was disabled, and whatever it holds
    on "OK" is kept as the account's reason: the next "Disable User"
    offers it in "Reason for disabling user", and unless someone clears it
    there the Login page quotes it [A7](#a7). <sup>h</sup> <sup>td6</sup>
13. **Refused for members of other journals and for Site
    Administrators.** A manager other than the Site Administrator is
    offered "Disable User" and "Enable User" on the rows of users who hold
    a current role in a journal the manager does not manage, and on the
    Site Administrator's row. There the window shows "You do not have
    sufficient permissions to administer this user. In order to administer
    a user, you must either be site administrator, or administer all
    contexts that this user is enrolled in." with no reason box and no
    "OK", only the window's "Close", and the account stays as it was
    [A1](#a1). A user whose role elsewhere has ended is disabled as usual.
    A Site Administrator meets the same refusal on another Site
    Administrator's row. <sup>td8</sup>

**Removing a user from the journal**

14. **"Remove User".** It asks, in a dialog headed "Remove", "Remove
    this user from this journal? This action will unenroll the user from
    all roles within this journal." with "OK" and "Cancel". "OK" ends at
    once every role the user holds in this journal today, one with an
    end date still to come included (Rule 3a); the dialog closes and the
    row shows no role (Rule 3). A role that starts later stays (Rule
    15a). The user's roles in other journals and the account are
    untouched, so the user still signs in. No email tells the user ⚠
    [A8](#a8). The user's roles page lists each ended role with End Date
    today and "User Removed From Role" (see *User invitations*, Rule
    13). <sup>c</sup>
15. **A Site Administrator's row.** While a Site Administrator holds a
    role in the journal, their row in the list offers "Remove User" to
    every other manager, a second Site Administrator included. "OK" then
    brings an "Error" dialog, "An unexpected error has occurred. Please
    reload the page and try again.", with "OK" alone. The administrator
    keeps every role, and the row still offers "Remove User" after a
    reload [A2](#a2). <sup>td9</sup>
15a. **A role not yet begun.** An invitation's START DATE may be a date
    still to come; once the invitation is accepted, the role shows under
    "Roles" with that date (Fields). "Remove User" does not end it. On a
    user who also holds a role today, "OK" ends that role and leaves the
    later one. When the later one is the user's only role here, the row
    offers "Remove User", and "OK" in its dialog brings the same "Error"
    dialog as Rule 15. The role stays, with its start date, and the menu
    still offers "Remove User" after a reload. The user's roles page and
    the Settings wizard's "Users" tab cannot end the role either
    [A19](#a19). <sup>c</sup>

    A Users XML import (Rule 3a) can give a later role an end date as
    well. "Remove User" on a user who also holds a role today leaves that
    later role too, but the row then names no role and offers no "Remove
    User", as if nothing were left [A19](#a19). <sup>c</sup>

**Merging two accounts**

16. **"Merge user".** It opens the side window "Merge user", holding a
    list headed "Merge into this User" with the search form of the Fields
    section, at first listing this journal's users, including those whose
    roles here have all ended (nothing under "Roles"). On a new journal it
    shows 25 accounts a page, with "Items per page" and page links under
    the list. Which rows offer "Merge into this User" is Rule 16a. "Close"
    or Escape leaves the window with nothing changed and no question, also
    with text in the search box. <sup>i</sup>
16a. **The accounts to merge into.** A row offers "Merge into this User",
    behind the arrow at its start, only when the signed-in user may act
    on that account in full:
    - a manager other than the Site Administrator: their own row and the
      rows of users whose roles all sit in journals where they hold a
      manager-level role; never the Site Administrator's row, nor the row
      of a user holding a role in a journal they do not manage;
    - the Site Administrator: every row, their own included, but a
      second Site Administrator's.

    The row of the account being merged never offers it. A row without
    the action has no arrow. <sup>i</sup>
17. **The merge.** "Merge into this User" asks, in a dialog headed
    "Confirm", "Are you sure you wish to merge the account with the username "{old username}" into the account
    with the username "{new username}"? The account with the username
    "{old username}" will not exist afterwards. This action is not
    reversible." "Cancel" returns to the "Merge user" window; "OK"
    merges. <sup>j</sup> The chosen account takes over:
    - the merged account's roles in every journal, each with its start
      and end dates and masthead choice, except a role the chosen account
      holds or has ever held in that journal: its own row for that role
      stays as it is, ended or not ⚠ [A30](#a30); <sup>j</sup>
    - its places as a participant on submissions and its review
      assignments; <sup>j</sup>
    - its lines in the submissions' activity logs: "User" then names the
      chosen account, while the text of a line written before the merge
      keeps the old name ("{old name} declined this submission."). <sup>j</sup>

    The files it uploaded, the decisions it recorded, its messages in
    discussions and its notifications move to the chosen account as
    well. <sup>w</sup> A discussion it opened names the chosen account
    under "From" (see *[Discussions](U37-tasks-and-discussions.md)*).
    <sup>td19</sup>

    The merged account is then deleted: its username no longer signs in
    and any session it had open ends. The window closes and the list no
    longer shows it. <sup>j</sup>
18. **What a merge leaves behind.** The sections the merged account was
    assigned to as an editor are not carried over to the chosen account
    ⚠ [A9](#a9). <sup>td10</sup> Nor is its place among the participants of
    a discussion: the merged account goes from the list, and the chosen
    account is not added ⚠ [A25](#a25). <sup>td19</sup>

**The Site Administrator's older grid**

19. **Where it lives.** Administration › "Hosted Journals", a journal's
    row, the arrow at its start, "Settings wizard", then the tab "Users".
    The tab holds an older list of that journal's users headed "Current
    Users", with the columns of the Fields section and, above it,
    "Search" (which opens the search form of the Fields section) and
    "Add User". The Users & Roles list is the primary surface for managing
    users; this grid is where the Site Administrator creates accounts
    directly and gives or ends roles without an invitation. <sup>k</sup>
19a. **Its pages.** Below the grid a line reads "1 - {n} of {n} items".
    Once the list holds more users than the smallest choice (10 on a new
    journal), "Items per page: 10 25 50 75 100" stands in front of that
    line. The list opens with as many users a page as the journal's own
    "Items per page" says (Settings bullet 3), and page links follow once
    there are more users than that.
    A choice made here works at once and is forgotten on a reload.
    <sup>k</sup>
20. **Its row actions.** A row's arrow ("Settings" to a screen reader)
    shows "Email", "Edit User", "Disable User" ("Enable" on a disabled
    account), "Remove" while the user holds a role in the journal today,
    "Login As" and "Merge User".
    - "Email", "Remove" and "Merge User" open the same windows and dialogs
      as the Users list's actions and do the same (Rules 9–17),
      [A3](#a3) included. After "Remove" the row can go on naming the
      roles just ended (Rule 24, [A17](#a17)).
    - "Disable User" and "Enable" do the same, [A7](#a7) included, but
      their windows are headed "Disable User" and "Enable", with no
      "Current Roles : …" line. <sup>k</sup>
20a. **The administrators' rows.**
    - The administrator's own row offers "Email", "Edit User", "Disable
      User" and "Remove", no "Login As" and no "Merge User", where the
      Users & Roles list offers no disabling or removing on the signed-in
      user's own row ⚠ [A10](#a10).
    - Another Site Administrator's row offers the same four. "Email" opens
      its form. "Edit User" and "Disable User" (or "Enable") open a window
      that holds only the sentence of Rule 13. "Remove" asks its question,
      and "OK" brings that sentence in a browser message box and leaves
      the question open with both buttons greyed; the roles stay
      [A1](#a1). <sup>td11</sup>
21. **"Add User", step 1.** The window "Add User" opens on "Step #1: Fill
    in User Details" (Fields). "OK" creates the account at once and moves
    to step 2. "Cancel", "Close" and Escape leave this window and "Edit
    User" as in Rule 9b. Leaving the page with something typed raises the
    browser's own question about leaving. <sup>l</sup>
22. **"Add User", step 2.** "Step #2: Add User Roles to {full name}"
    shows the "User Roles" and "Appear on Masthead" boxes. "Save" with no
    role ticked is refused with "You need to select at least one role to
    be associated with this user."; with at least one, the roles are
    granted at once, with no invitation, and the grid lists the new user.
    With a role ticked and not saved, "Close" and Escape ask the question
    of Rule 9b and "Cancel" does not. Leaving step 2 without saving keeps
    the account created in step 1, with no role in the journal: the grid
    then shows it only with "Include users with no roles in this
    journal." ticked. <sup>l</sup> <sup>td12</sup>
23. **Password choices.** Ticking "Generate Password" fills both password
    boxes with stars and locks them, and ticks and locks "Notify User":
    the account gets a random password, sent in the welcome email (Side
    effects). Unticking it again empties and opens the password boxes but
    leaves "Notify User" greyed out and unticked ⚠ [A16](#a16). After a
    refused "OK" the password boxes are open again while "Generate
    Password" stays ticked, and a password typed there is not used
    ⚠ [A31](#a31). "Change Password", ticked when the window opens, makes
    the new user choose a new password at their first sign-in (see *Login
    & sessions*, Rule 11). <sup>l</sup>
24. **"Edit User".** It opens "Edit User" on "User Details": the fields
    of the Fields section, the username as plain text, "Editorial Notes"
    for an account that holds a reviewer role, and the "User Roles" and
    "Appear on Masthead" boxes with the user's current roles ticked.
    "Change Password" opens unticked (*Login & sessions*, its A10). "OK"
    saves, closes the window and shows "User edited." A role ticked here
    is granted at once and a role unticked ends at once, with no
    invitation and no email. After "OK" the grid can still list the role
    just ended on the user's row, until the page is reloaded or the list
    searched again; it does so whenever it refreshes in the same second as
    the save ⚠ [A17](#a17). Unticking every role is refused with step 2's
    message. A new password typed here ends the user's open sessions.
    <sup>m</sup>

**Other languages**

25. **The list in French.** Opened in the French interface, the
    "Users" tab's paging line is French ("Résultats 1 à 25 de {n}", page
    buttons "Page précédente 1 2 Page suivante"). <sup>td13</sup>
    On a preprint server the "Roles" column also prints the manager and
    Moderator roles as "##default.groups.name.manager##" and
    "##default.groups.name.sectionEditor##" ⚠ [OPS1](#ops1). <sup>u</sup> <sup>td14</sup>

## Side effects

- **"Email" (Rule 9)**: one email to the account's address, from the
  signed-in user's name and address, subject and body as typed. <sup>f</sup>
- **"Disable User" (Rule 10)**: the account's open sessions end.
  <sup>g</sup> The journal's "Editorial Masthead" and "Editorial History"
  pages go on listing the member; see
  [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
  (its Rule 14e). <sup>td24</sup>
- **"Remove User" (Rule 14)**: every role the user holds in this journal
  today ends, with today as its end date; no email is sent [A8](#a8). When
  the member leaves "Editorial Masthead" and reaches "Editorial History"
  is *Journal identity & about pages*' (its Rule 14e). <sup>c</sup>
- **A merge (Rule 17)**: the merged account's work and roles move to the
  chosen account and the merged account is deleted. <sup>j</sup> On the
  masthead pages the chosen account is listed in its place (*Journal
  identity & about pages*, Rule 14e). <sup>td24</sup> Each file moved adds
  a line to its submission's activity log under the name of the manager
  who merged: "The metadata for file "{file}" was edited by {manager's
  username}." <sup>w</sup>
- **"Add User" with "Notify User" ticked, or with "Generate Password"**:
  one welcome email, "Journal Registration" ("Press Registration" on a
  press, "Server Registration" on a preprint server), to the new account's
  address, from the Site Administrator, with replies going to the
  journal's principal contact. It says the recipient is now registered
  with the journal and prints the username and the password in plain
  text. The stored text is the "User Created" template of the Emails
  settings screen (see *Emails management*). <sup>r</sup> While the mail
  server cannot be reached the account is created all the same, no email
  leaves, and nothing says so [A24](#a24). <sup>td20</sup>
- **Roles given or ended on the older grid (Rules 22, 24)**: no
  invitation and no email. <sup>m</sup>

## Settings that modify behavior

1. **"Bulk Emails"** (Administration › Site Settings › "Site Setup" ›
   "Bulk Emails"; by default no journal is ticked). A journal ticked there
   gains the "Notify" tab on its Users & Roles page (Rule 1); unticked, the
   page has no such tab. What the tab does belongs to
   [Notify users (bulk email)](U55-notify-users.md). <sup>t</sup>
2. **"Minimum password length (characters)"** (Administration › Site
   Settings › "Site Setup" › "Settings"; default 6). The shortest
   password the older grid's "Add User" and "Edit User" accept, and the
   number their refusal quotes (Fields). The setting takes a whole number
   from 4 up: 3 is refused with "This must be at least 4.", an empty box
   with "This field is required." <sup>t</sup> <sup>td25</sup>
3. **"Items per page"** (Settings › Website › "Setup" › "Lists"; default
   25). How many users a page the Site Administrator's older grid opens
   with (Rule 19a). Set to 5, the grid shows 5, and its own choices begin
   with 5. The "Current Users" list stays at 25 (Rule 5). <sup>k</sup>

## Cross-feature interactions

- **[User invitations](U06-user-invitations.md)**: the "Invitations"
  table and "Invite to a role" on the same tab, and the roles page a
  row's "Edit" opens, with its "Remove Role", its masthead choice and
  their emails (Rule 8).
- **[Login & sessions](U01-login-and-sessions.md)**: "Login As" and who
  may use it; the Login page's refusal of a disabled account; the forced
  password change the older grid's "Change Password" sets (Rule 23;
  that spec's Rule 11a, and its findings A5 and A10).
- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)**:
  who opens the Settings pages, Users & Roles among them; the masthead
  pages after a disable or a removal.
- **[Roles configuration](U54-roles-configuration.md)**: the "Roles" tab, the
  roles a journal has, their names and permission levels, which the
  "Roles" column and the older grid's boxes list. The "Site Access
  Options" tab is shared with
  [Registration & account validation](U02-registration-and-account-validation.md).
- **[ORCID integration](U04-orcid-integration.md)**: the "ORCID" tab.
- **[Notify users (bulk email)](U55-notify-users.md)**: the "Notify" tab
  (Settings bullet 1).
- **[User profile](U03-user-profile.md)**: a user ending or taking their own
  roles on the "Roles" tab, which the list then shows (Rule 3; Fields
  "Roles").
- **[Discussions](U37-tasks-and-discussions.md)**: the discussions
  list and window a merge changes (Rules 17, 18).
- **Languages & locales** (spec not yet written): opening Users & Roles at
  a French address switches the whole session to French, not only this
  page (Rule 25).
- **Hosted journals (site admin)** (spec not yet written): Administration ›
  "Hosted Journals" and the Settings wizard's other tabs; this spec owns
  only the "Users" tab (Rule 19).
- **Reviewer assignment & management, and the users report**: the search
  for reviewers and the downloadable users report draw on the same user
  records; those screens belong to their own features.

## Canonical scenarios

Every scenario runs on a scratch journal of its own with throwaway
accounts and the Site Administrator enrolled as on every scratch journal
(scenarios 1, 4, 5, 6 and 7 with a second scratch journal beside it),
scenarios 1 to 6 and 9 signed in as a throwaway Journal Manager and 7 and
8 as the Site Administrator; emails are read in the mail catcher. The
accounts, the passwords and the tooling recipe are in the footnote.
<sup>s</sup>

1. **Find a user in the "Users" list**

   Given: Journal Manager, on a scratch journal whose 32 accounts are,
   oldest first, the Site Administrator, the Journal Manager, Quinn
   Ashdown (an Author with the affiliation "Harbour University" and an
   ORCID iD), Nova Reyes (a Reader whose Author role here has ended) and
   28 Readers; a second scratch journal has 7 accounts and "Items per page"
   set to 5.

   - **The page**: open Settings › Users & Roles: the page is headed
     "Users & Roles", with the tabs "Users", "Roles", "Site Access
     Options" and "ORCID" and no "Notify", the site having ticked no
     journal under "Bulk Emails". The "Users" tab holds the "Invitations"
     table with its "Invite to a role" button, then the list headed
     "Current Users (32)" (Rules 1, 2, 4; Settings bullet 1).
   - **The first page**: the list shows 25 rows. The first is the Site
     Administrator's, naming "Journal manager" ("Press manager",
     "Preprint Server manager") under "Roles" with nothing under "Start
     Date"; the second is the Journal Manager's own. The third is Quinn
     Ashdown's: her name followed by the ORCID icon, "Author" under
     "Roles" with the role's start date beside it, and "Harbour
     University" under "Affiliation". The fourth is Nova Reyes's, with
     "Reader" alone under "Roles". Under the list a line reads "Showing
     1 to 25 of 32", with page buttons (Rules 4, 5; Fields, the "Current
     Users" list).
   - **The row buttons' name**: to a screen reader, the "…" button at
     the end of each of the 25 rows is named "Options" (Rule 7; Fields,
     the "Current Users" list).
   - **The second page**: press the page button 2: the list shows the
     last 7 rows (Rule 5).
   - **The search box on the second page**: click into the empty search
     box: the last 7 rows stay. Press the left arrow key: the first page is
     back, "Showing 1 to 25 of 32". Press the page button 2 again, then
     move with the Tab key from "Invite to a role" into the search box:
     the first page is back again (Rule 6a).
   - **The last row's menu**: make the browser window short and scroll
     until the "…" of the page's last row, a Reader's, sits just above
     the window's bottom edge, with no room under it for the menu. Press
     that "…": the menu opens under the button, part of it below the
     window's edge. Scroll the page down with the menu open: "Edit",
     "Email", "Login As", "Remove User", "Disable User" and "Merge user"
     are all in view (Rule 7).
   - **The menu by keyboard**: press Escape: the menu closes, and the focus
     is back on its button. Make the window tall again, press the "…" of
     the first row and then Tab: the menu closes, and the focus is on no
     control. Press Tab again: the focus is on the "…" of the second row
     (Rule 7).
   - **A search**: type harbour in the search box and wait a moment, without
     pressing Enter: the heading reads "Current Users (1)", and the list
     holds Quinn Ashdown's row alone. Press Enter: nothing more changes
     (Rules 4, 6a, 6b).
   - **An ended role found**: press the × at the box's end: the box is
     empty, and the list shows all 32 accounts again. Type Nova Author: the
     list holds Nova Reyes's row alone, still with "Reader" alone under
     "Roles", since the search also reads the names of roles that have
     ended (Rules 6a, 6b).
   - **A role's name in French**: replace the text with Quinn Auteur, the
     second word being how the Author role's name begins in French, one of
     the site's languages: the list holds Quinn Ashdown's row alone (Rule
     6b).
   - **No match**: replace the text with Quinn Nova: two words that match
     two different accounts find neither. The heading reads "Current Users
     (0)", the list's only line "No Items", and the line under it "Showing
     0 to 0 of 0" (Rules 6b, 6c).
   - **The Journal Manager's own row**: press the ×, then the "…" button
     at the end of the second row, the Journal Manager's own: the menu
     offers "Edit" and "Email" only (Rule 7).
   - **The "Merge user" window's pages**: press the "…" of Quinn Ashdown's
     row, then "Merge user": the side window's list shows 25 accounts, with
     "Items per page" and page links under it. Press "Close": the window
     closes with no question, and the heading still reads "Current Users
     (32)" (Rule 16).
   - **The Site Administrator's grid**: the Site Administrator, in a
     second browser, opens Administration › "Hosted Journals", the
     journal's row, the arrow at its start, "Settings wizard", then the
     tab "Users": a list headed "Current Users" with the columns "Given
     Name", "Family Name", "Username", "Roles" and "Email" (or "Email
     address"), "Search" and
     "Add User" above it, and under it a line beginning "Items per page:
     10 25 50 75 100" with page links (Rules 19, 19a).
   - **The Site Administrator's own row on the grid**: it names "Journal
     manager" ("Press manager", "Preprint Server manager") under "Roles",
     the manager role the journal gave the Site Administrator with no
     start date being named like any other (Fields, the shared list).
   - **The second journal's grid**: the Site Administrator opens the second
     journal's Settings wizard and its tab "Users" the same way: the list
     shows 5 rows, and the line under it reads "Items per page: 5 10 25 50
     75 100", then "1 - 5 of 7 items", with page links. Press 10 in that
     line: all 7 accounts show. Reload the page and open the tab "Users"
     again: 5 rows show (Rule 19a; Settings bullet 3).
   - **The second journal's "Users" list**: the Site Administrator opens
     that journal's Settings › Users & Roles: all 7 accounts show, and the
     line under the list reads "Showing 1 to 7 of 7", with no page buttons
     (Rule 5; Settings bullet 3).
   - **Control**: on the first journal's Users & Roles list, the "…" of Quinn Ashdown's
     row offers "Edit", "Email", "Login As", "Remove User", "Disable
     User" and "Merge user" (Rule 7). <sup>s</sup>

2. **Email a user**

   Given: Journal Manager, on a scratch journal with Quinn Ashdown, an
   Author.

   - **"Subject" empty**: on Settings › Users & Roles press the "…" at
     the end of Quinn Ashdown's row, then "Email": the side window
     "Email" opens, its "To" reading "Quinn Ashdown <{email}>" with her
     address, and it cannot be changed. Type Hello in "Body" and press
     "Send Email": "This field is required." shows under "Subject", and
     nothing is sent (Fields, the "Email" window).
   - **"Body" empty**: type Welcome aboard in "Subject", empty "Body"
     and press "Send Email": a browser message box reads "This field is
     required.". Close it: the notice "Please provide the email body text."
     stands at the top right of the page for a few seconds, with nothing
     under "Body", and the window stays open (Fields, the "Email" window).
   - **"Cancel"**: press "Cancel": the window closes without asking.
     Quinn's mailbox holds nothing (Rules 9, 9b).
   - **"Close"**: open "Email" on her row again: "Subject" is empty. Type
     Welcome aboard in it and press the window's "Close": it asks "The data
     on this form has changed. Do you wish to continue without saving?"
     Press "Cancel" in that question: the window stays open, "Subject"
     still reading Welcome aboard. Press "Close" again and accept the
     question: the window closes (Rule 9b).
   - **Escape**: open "Email" on her row again, type Welcome aboard in
     "Subject" and, with the cursor still in the box, press Escape: the
     window closes without asking. Open "Email" once more, type Welcome
     aboard in "Subject", click the window's title, so that the cursor
     leaves the box, and press Escape: the question of "Close" comes.
     Accept it: the window closes (Rule 9b).
   - **Sent**: open "Email" on her row again, type Welcome aboard in
     "Subject" and Thank you for your submission. in "Body", and press
     "Send Email": the window closes, with no message saying the email
     went (Rule 9).
   - **Quinn's mailbox**: holds one email, from the Journal Manager's
     name and address, with the subject "Welcome aboard" and the text
     "Thank you for your submission." (Rule 9; Side effects).
   - **Control**: "Email" on the Journal Manager's own row opens the
     same window, its "To" reading the Journal Manager's own name and
     address (Actors row 3; Fields, the "Email" window). <sup>s</sup>

3. **Disable and re-enable a user**

   Given: Journal Manager, on a scratch journal with Quinn Ashdown, an
   Author, who is signed in in a second browser.

   - **"Cancel"**: on Settings › Users & Roles press the "…" of Quinn
     Ashdown's row, then "Disable User": the side window "Disable Quinn
     Ashdown" opens with the line "Current Roles : Author", then the
     box "Reason for disabling user" under the note "Please note that
     once a user is disabled, you won't be able to add them to any roles
     until the user is enabled again." Type Spam in the box and press
     "Cancel": the window closes with no question, and her menu still
     reads "Disable User" (Rule 10).
   - **"Close"**: press "Disable User" again, type Spam in the box and
     press the window's "Close": it asks "The data on this form has
     changed. Do you wish to continue without saving?" Accept it: the
     window closes, and her menu still reads "Disable User" (Rule 9b).
   - **Disabled**: press "Disable User" again: the box is empty, the
     reason typed before not kept. Type Spam and press "OK": the window
     closes, the red crossed-out person icon follows Quinn's name, and
     her menu reads "Enable User" in place of "Disable User" (Rule 10;
     Fields "Name").
   - **Still listed**: her row still reads "Author" under "Roles", and
     her menu still offers "Edit", "Email" and "Merge user" (Rule 11).
   - **Quinn, in the second browser**: she opens her profile: the Login
     page shows. The journal's home page opens with her signed out (Rule
     11).
   - **Quinn signs in**: the Login page refuses her, saying her account
     has been disabled "for the following reason:" followed by Spam
     (Rule 11; see *Login & sessions*, Rule 2).
   - **"Enable User"**: the Journal Manager presses "Enable User" on
     Quinn's row: the window "Enable Quinn Ashdown" opens with "Current
     Roles : Author" and the note "Once the user is enabled, they will
     regain access to the site, and you'll be able to invite them to
     roles as needed.", its box "Reason for enabling user" holding Spam
     ⚠ [A7](#a7). Empty the box and press "OK": the icon goes, and the
     menu reads "Disable User" again (Rule 12).
   - **Quinn signs in again**: the sign-in succeeds (Rule 12).
   - **Control**: the Journal Manager presses Quinn's "Disable User"
     once more: "Reason for disabling user" is empty, since the box was
     emptied on enabling (Rule 12), and the Journal Manager presses
     "Cancel". <sup>s</sup>

4. **Users outside the manager's reach**

   Given: Journal Manager, who holds no role in a second scratch journal,
   on a scratch journal with Quinn Ashdown (an Author here and in the
   second journal), Nova Reyes (an Author here, whose only role in the
   second journal, Reader, has ended) and Lena Ortiz (an Author here
   only).

   - **Quinn's row**: on Settings › Users & Roles, the "…" of Quinn
     Ashdown's row offers "Edit", "Email", "Remove User" and "Disable
     User" ⚠ [A1](#a1), with no "Login As" and no "Merge user" (Actors
     paragraph; Rule 7).
   - **The Site Administrator's row**: its "…" offers "Edit", "Email",
     "Remove User" ⚠ [A2](#a2) and "Disable User" [A1](#a1), with no
     "Login As" and no "Merge user": a Site Administrator is never within
     a manager's reach (Actors paragraph; Rules 7, 15).
   - **Nova's row**: its "…" offers no "Merge user", since a role that
     has ended in another journal still puts a user out of reach (Actors
     paragraph; Rule 7).
   - **Nova disabled**: press her "Disable User": the window "Disable
     Nova Reyes" holds the box "Reason for disabling user" and "OK".
     Press "OK": the red crossed-out person icon follows her name, and
     her menu reads "Enable User" (Actors row 4; Rules 10, 13).
   - **Control**: the "…" of Lena Ortiz's row, a user wholly within
     reach, offers "Merge user" (Actors paragraph; Rule 7). <sup>s</sup>

5. **Remove a user from the journal**

   Given: Journal Manager, on a scratch journal with Quinn Ashdown, who
   holds the Author and Reader roles here and the Author role in a
   second scratch journal that has a Journal Manager of its own.

   - **"Cancel"**: on Settings › Users & Roles press the "…" of Quinn
     Ashdown's row, then "Remove User": a dialog headed "Remove" asks
     "Remove this user from this journal? This action will unenroll the
     user from all roles within this journal." with "OK" and "Cancel".
     Press "Cancel": her row still reads "Author" and "Reader" under
     "Roles" (Rule 14).
   - **Removed**: press "Remove User" again, then "OK": the dialog
     closes, and Quinn's row stays in the list, still counted in the
     "Current Users" heading, with nothing under "Roles" and "Start
     Date" ⚠ [A3](#a3). Her menu no longer offers "Remove User". No
     email tells her ⚠ [A8](#a8) (Rules 3, 14).
   - **Her roles page**: press her "…", then "Edit": the roles page
     shows Author and Reader as ended (Rule 14).
   - **Quinn signs in**: the sign-in succeeds, her account untouched
     (Rule 14).
   - **Control**: the second journal's Journal Manager opens its
     Settings › Users & Roles: Quinn's row there still reads "Author"
     under "Roles" (Rule 14). <sup>s</sup>

6. **Merge a duplicate account**

   Given: Journal Manager, who holds no role in a second scratch journal,
   on a scratch journal with two accounts for one person (Quinn Ash, who
   holds the Author and Reader roles, submitted "Tidal Patterns" and is
   signed in in a second browser, and Quinn Ashdown, who holds the Author
   role), Lena Ortiz, an Author here and in the second journal, Tom
   Weller, an Author whose Reader role here has ended, and a second Journal
   Manager, who manages both journals.

   - **The "Merge user" window**: on Settings › Users & Roles press the
     "…" of Quinn Ash's row, then "Merge user": the side window "Merge
     user" opens, holding a list of this journal's users headed "Merge
     into this User", with the columns "Given Name", "Family Name",
     "Username", "Roles" and "Email" (or "Email address"). Quinn
     Ashdown's row and the Journal Manager's own offer "Merge into this
     User". The Site Administrator's row, Quinn Ash's and Lena Ortiz's
     have no arrow and offer nothing, Lena holding a role in a journal
     this Journal Manager does not manage (Rules 16, 16a; Fields, the
     shared list).
   - **The Site Administrator's row in the window**: it names "Journal
     manager" ("Press manager", "Preprint Server manager") under "Roles",
     the manager role the journal gave the Site Administrator with no
     start date being named like any other (Fields, the shared list).
   - **The search form**: press the "Search" link above the list: the
     form opens with the box "Search", the role select on "All Roles"
     and "Include users with no roles in this journal." unticked. Type
     Ashdown in the box and press the form's "Search" button: the form
     closes, and the list holds Quinn Ashdown's row alone (Fields, the
     shared search form).
   - **The role select**: press the "Search" link again: the form opens
     with Ashdown still in the box. Empty the box, choose "Reader" in the
     role select and press the form's "Search": the list holds two rows,
     Quinn Ash's and Tom Weller's, the second naming "Author" alone under
     "Roles", since the Reader role has ended (Fields, the shared search
     form).
   - **The no-role box with a role chosen**: open the form again and, with
     the box empty and "Reader" chosen in the role select, tick "Include
     users with no roles in this journal." ("…in this press.", "…in this
     server.") and press the form's "Search": the list holds the same two
     rows (Fields, the shared search form).
   - **"Close"**: press the window's "Close": it closes with no question,
     and the "Users" list still holds Quinn Ash (Rule 16).
   - **"Edit"**: choose "Edit" on Quinn Ash's row: her roles page opens;
     note its address and go back to the list (Rule 8a).
   - **"Cancel"**: choose "Merge user" on Quinn Ash's row, then "Merge
     into this User" on Quinn Ashdown's: a dialog headed "Confirm" asks
     "Are you sure you wish to merge the account with the username "{old
     username}" into the account with the username "{new username}"? The
     account with the username "{old username}" will not exist
     afterwards. This action is not reversible.", {old username} being
     Quinn Ash's and {new username} Quinn Ashdown's. Press "Cancel": the
     "Merge user" window shows again (Rule 17).
   - **Merged**: press "Merge into this User" again, then "OK": the
     window closes, and the list no longer shows Quinn Ash. Quinn
     Ashdown's row reads "Author" and "Reader" under "Roles", Author
     once (Rule 17).
   - **The submission**: open "Tidal Patterns" from the Dashboard: its
     Participants panel names Quinn Ashdown, not Quinn Ash (Rule 17).
   - **Quinn Ash, in the second browser**: she opens her profile: the
     Login page shows, her session having ended. Signing in with her
     username and password is refused (Rule 17).
   - **Her roles page**: the Journal Manager types the noted address: a
     page reading only "404 Not Found" shows, no account having its
     number now (Rule 8a).
   - **The second Journal Manager**: in another browser, signed in as
     the manager of both journals, open this journal's Settings › Users
     & Roles and press the "…" of Quinn Ashdown's row, then "Merge
     user": in the "Merge user" window Lena Ortiz's row offers "Merge
     into this User", since every journal she holds a role in is one
     this manager manages (Rule 16a).
   - **The Site Administrator**: in another browser, open this journal's
     Settings › Users & Roles and press the "…" of Quinn Ashdown's row,
     then "Merge user": every row of the "Merge user" window but Quinn
     Ashdown's offers "Merge into this User", the Site Administrator's
     own and Lena Ortiz's included (Rule 16a).
   - **Control**: the Journal Manager presses "Merge user" on Quinn
     Ashdown's row, opens the search form, types Quinn Ash's username, as
     the "Confirm" dialog gave it, in "Search", ticks "Include users with no roles in this journal." and
     presses the form's "Search": no row is Quinn Ash's, the account
     being deleted, not left without a role (Rules 16, 17; Fields, the
     shared search form). <sup>s</sup>

7. **The Site Administrator adds a user**

   Given: Site Administrator, on a scratch journal whose one other
   member is Lena Ortiz, an Author; a second scratch journal has French as
   its primary language, where the site's is English.

   - **The "Users" tab**: open Administration › "Hosted Journals", the
     journal's row, the arrow at its start, "Settings wizard", then the
     tab "Users": the list headed "Current Users" holds the Site
     Administrator and Lena Ortiz, and the line under it reads "1 - 2 of
     2 items", with no "Items per page" in front of it (Rules 19, 19a).
   - **Nothing typed**: press "Add User": the window "Add User" opens on
     "Step #1: Fill in User Details", with "Change Password" ticked and
     "Notify User" unticked. Press "Suggest" beside "Username": the box
     stays empty, and nothing is said. Press "OK": "This field is
     required." shows under "Given Name" (Rule 21; Fields, "Add User").
   - **Values refused**: type Rosa in "Given Name", Delgado in "Family
     Name", Lena Ortiz's username and address, as the list shows them,
     in "Username" and "Email", and abc12 in both "Password" and "Repeat password". Press "More User
     Details": the fields "Homepage URL", "Phone", "Working Languages",
     "Reviewing interests", "Affiliation", "Bio Statement (e.g.,
     department and rank)", "Mailing Address" and "Signature" open under
     it; type example in "Homepage URL". Press "OK": "Please enter a
     valid URL." shows under "Homepage URL" and no other refusal, since
     nothing is sent. Empty
     "Homepage URL" and press "OK" again: the window stays on step 1, and
     a notice reads "The selected username is already in use by another
     user.", "The selected email address is already in use by another
     user." and "The password must be at least 6 characters." (Fields,
     "Add User").
   - **Passwords that differ**: empty "Username" and press "Suggest": it
     reads rdelgado, with a number added when that name is taken. Type
     Rosa's address (the footnote names it) in "Email", abc123 in
     "Password" and abc124 in "Repeat password", and press "OK": "The
     passwords do not match." (Fields, "Add User").
   - **"Generate Password"**: tick it: both password boxes fill with
     stars and lock, and "Notify User" is ticked and locked (Rule 23).
   - **Step 2**: press "OK": the window moves to "Step #2: Add User Roles
     to Rosa Delgado", with a "User Roles" box and an "Appear on
     Masthead" box for each role of the journal, every masthead box
     ticked; {OJS OMP} the reviewer role's masthead box ("Internal
     Reviewer" and "External Reviewer" on a press) can be unticked (Rules
     21, 22; Fields "Appear on Masthead"). Press "Save" with no role
     ticked: "You need to select at least one role to be associated with
     this user." (Rule 22).
   - **Saved**: tick "Author" under "User Roles", untick the "Appear on
     Masthead" boxes of "Author" and of "Reader" and press "Save": the
     list holds Rosa Delgado with "Author" under "Roles" (Rule 22).
   - **The masthead choice**: press the arrow at the start of Rosa's row,
     then "Edit User": under "Appear on Masthead" the box of "Author" is
     unticked, as saved, and the box of "Reader", a role Rosa does not
     hold, is ticked again. Press "Cancel" (Fields "Appear on Masthead").
   - **Rosa's mailbox**: holds one email, "Journal Registration" ("Press
     Registration", "Server Registration"), from the Site Administrator,
     with replies going to the journal's principal contact. It says she
     is now registered with the journal and gives her username and
     password in plain text (Side effects).
   - **Rosa's first sign-in**: Rosa signs in with the username and the
     password from the email: before anything else she has to choose a
     new password, "Change Password" having been left ticked (Rule 23;
     see *Login & sessions*, Rule 11).
   - **"Cancel" and "Close"**: back on the "Users" tab, press "Add User",
     type Tess in "Given Name" and press "Cancel": the window closes
     without asking. Press "Add User" again: "Given Name" is empty. Type
     Tess and press the window's "Close": it asks "The data on this form
     has changed. Do you wish to continue without saving?" Press "Cancel"
     in that question: the window stays open, "Given Name" still reading
     Tess. Press "Close" again and accept the question: the window closes
     (Rules 9b, 21).
   - **A journal in French**: open the second journal's Settings wizard and
     its tab "Users" the same way, and press "Add User": the "Given Name"
     box shown is the French one, and the English one opens under it once
     the cursor is in the box. Type Ines in the French box, leave the
     English one empty, type Ines's username and address (the footnote
     names them) in "Username" and "Email" and abc123 in "Password" and in
     "Repeat password", and press "OK": a notice reads "A given name is
     required. (English)". Type Ines in the English box too and press
     "OK": the window moves to step 2 (Fields "Given Name"; Rule 21).
   - **Step 2 left unsaved**: press "Cancel": the window closes, and the
     list does not show Ines. Press the "Search" link above the list, type
     Ines's username in the box "Search", tick "Include users with no roles
     in this journal." ("…in this press.", "…in this server.") and press
     the form's "Search": the list holds Ines's row, with nothing under
     "Roles" (Rule 22; Fields, the shared search form).
   - **Control**: Settings › Users & Roles of the journal lists Rosa
     Delgado with "Author" under "Roles", and its "Invitations" table
     holds no invitation for her (Rules 1, 22). <sup>s</sup>

8. **The Site Administrator changes a user's roles on "Edit User"**

   Given: Site Administrator, on a scratch journal with Lena Ortiz, an
   Author, and, on a journal or a press, Rui Tanaka, who holds a reviewer
   role.

   - **"Edit User"**: on the journal's Settings wizard, tab "Users" (as
     in scenario 7), press the arrow at the start of Lena Ortiz's row,
     then "Edit User": the window "Edit User" opens on "User Details",
     with her username as plain text, no "Editorial Notes", and "Author"
     ticked under "User Roles". {OJS OMP} The reviewer role's "Appear on
     Masthead" box is ticked and cannot be changed, although Lena holds
     no reviewer role (Rule 24; Fields, "Edit User").
   - **"Close"**: type Vega in "Family Name" in place of Ortiz and press
     the window's "Close": it asks "The data on this form has changed. Do
     you wish to continue without saving?" Accept it: the window closes,
     and Lena's row still reads "Ortiz" under "Family Name". Open "Edit
     User" on her row again (Rules 9b, 21).
   - **Every role unticked**: untick "Author" and press "OK": "You need
     to select at least one role to be associated with this user." (Rule
     24).
   - **Roles changed**: type Elena Ortiz in "Preferred Public Name", tick
     "Reader" and press "OK": the window closes
     and "User edited." shows; Lena's row may still list "Author" beside
     "Reader" [A17](#a17). Reload the page and open the tab "Users"
     again: her row reads "Reader" under "Roles" (Rule 24).
   - **Lena's mailbox**: holds no email about either change (Rule 24;
     Side effects).
   - **Users & Roles**: Settings › Users & Roles of the journal lists her
     under "Name" as Elena Ortiz, her preferred public name, with "Reader"
     under "Roles", and its "Invitations" table holds no invitation for her
     (Rules 1, 24; Fields "Name").
   - **A reviewer's account** {OJS OMP}: press "Edit User" on Rui
     Tanaka's row: the window shows "Editorial Notes" (Rule 24; Fields,
     "Edit User").
   - **Control**: Lena signs in with her old password, the password
     boxes having been left empty on "Edit User" (Fields "Password").
     <sup>s</sup>

9. **What a merge carries over to the chosen account**

   Given: Journal Manager, on a scratch journal with Quinn Ash (an Author
   and Section Editor, and a Reviewer {OJS OMP}), Quinn Ashdown (an
   Author), Rui Tanaka (a Section Editor) and Lena Ortiz (an Author), and
   with these submissions: "Tidal Patterns", submitted by Quinn Ash (with
   the file "article.pdf" {OJS OMP}), whose list of discussions holds
   "Figure permissions", opened by Quinn Ash, and "Data availability",
   opened by Rui Tanaka and answered by Quinn Ash with "Data deposited."
   and the attached file "reply-note.pdf"; "Coastal Drift", submitted by
   Lena Ortiz and declined by Quinn Ash; and "Reef Survey" {OJS OMP},
   submitted by Lena Ortiz, on whose review stage Quinn Ash has completed a
   review.

   - **Merged**: on Settings › Users & Roles press the "…" of Quinn Ash's
     row, then "Merge user"; in the window press "Merge into this User" on
     Quinn Ashdown's row, then "OK" in the "Confirm" dialog: the window
     closes, and the list no longer shows Quinn Ash. Quinn Ashdown's row
     names "Author" and "Section editor" ("Series editor", "Moderator")
     under "Roles" (Rule 17).
   - **A discussion Quinn Ash opened**: open "Tidal Patterns" from the
     Dashboard, at the stage whose list holds the two discussions: "Figure
     permissions" names Quinn Ashdown's username under "From" (Rule 17).
   - **A message in another person's discussion**: press "Data
     availability": its message "Data deposited." names Quinn Ashdown's
     username under "From". Who stands under "Participants" is not judged
     here ⚠ [A25](#a25) (Rule 17).
   - **The files**: press "Activity Log" in the header of "Tidal Patterns":
     the line "The metadata for file "reply-note.pdf" was edited by
     {manager's username}." stands there, with the Journal Manager's name
     under "User" and username in the text; {OJS OMP} a line of the same
     words names "article.pdf" (Side effects, "A merge").
   - **The decision**: open "Coastal Drift" and press "Activity Log": the
     line "Quinn Ash declined this submission." stands there with Quinn
     Ashdown under "User" (Rule 17).
   - **The review** {OJS OMP}: open "Reef Survey" on its review stage: the
     "Reviewers" panel names Quinn Ashdown, and no Quinn Ash (Rule 17).
   - **"Editorial Masthead"**: a visitor who is not signed in opens
     "Editorial Masthead" from the header's "About" menu: it lists Quinn
     Ashdown under "Section editor" ("Series editor", "Moderator"), and no
     Quinn Ash (Side effects, "A merge").
   - **Control**: in "Data availability", the first message still names Rui
     Tanaka's username under "From", since only the merged account's
     messages move (Rule 17). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a role held today and once more from a later date, on two lines of
    the row (Fields "Roles")
  - a username or a password longer than 32 characters on "Add User",
    which the box cuts (Fields "Username", "Password")
  - "Remove User" on a user who holds a role with an end date still to
    come beside an ordinary one, which ends both (Rule 3a)
  - 3, or nothing, typed in "Minimum password length (characters)"
    (Settings bullet 2)
- **Nothing new to test**:
  - a "Username" with a capital letter, a space, a full stop or two
    hyphens in a row on "Add User", refused by a notice on step 1 as the
    taken username of scenario 7 is (Fields "Username")
  - the shorter address `{journal}/management/access` typed by a
    manager-level role, which answers the access-denied page, where the
    side menu's address opens the list (Actors row 1)
  - the Editor, the Production Editor and a Site Administrator holding a
    manager role on the "Users" list, offered what the Journal Manager of
    scenarios 1 to 6 is (Actors row 1)
  - the older grid's "Email", "Disable User", "Enable", "Remove" and
    "Merge User" on any row but a Site Administrator's, which do what the
    Users list's actions in scenarios 2, 3, 5 and 6 do, only the disable
    and enable windows' headings differing (Rule 20)
  - a user left with no role by another manager's "Remove Role" or by
    their own profile, whose row reads as after "Remove User" in scenario
    5 (Rule 3)
  - Escape in "Disable {full name}", "Add User" and "Edit User", which asks
    or not as in the "Email" window of scenario 2, and "Close" and Escape
    at step 2 of "Add User" with a role ticked, which ask as scenario 7's
    "Close" does (Rules 9b, 22)
  - Escape in the "Merge user" window, which leaves it as "Close" does in
    scenarios 1 and 6 (Rule 16)
  - only the site's language filled in under "Given Name" on a journal in
    another one, refused as the empty name of scenario 7 is (Fields "Given
    Name")
  - the row of a user other than the Site Administrator whose role has
    no start date, such as a role carried over from before an upgrade to
    3.5, on the older grid and in the "Merge user" window: named under
    "Roles" as the Site Administrator's manager role is in scenarios 1
    and 6 (Fields, the shared list)
- **Register carries it**:
  - A1 ("Disable User" and "Enable User" refused inside the window on the
    rows of users outside the manager's reach, and another Site
    Administrator's row on the older grid; Rules 13, 20a; scenario 4
    passes it)
  - A2 ("Remove User" on a Site Administrator's row, pressed by a manager
    or by a second Site Administrator; Rule 15; scenario 4 passes it)
  - A3 (a user with no role left, still listed on the Users list, in the
    "Merge user" window and on the older grid; Rules 3, 16; scenario 5
    passes it)
  - A4 (the search box's example on a press and a preprint server; Fields,
    the search box)
  - A6 ("Current Roles : …" naming ended roles; Rule 10)
  - A7 (the reason for enabling kept as the next reason for disabling;
    Rule 12; scenario 3 passes it)
  - A8 ("Remove User" sending no email; Rule 14; scenario 5 passes it)
  - A9 (a merge dropping the merged account's section assignments; Rule
    18)
  - A10 (the older grid's "Disable User" and "Remove" on the
    administrator's own row; Rule 20a)
  - OPS1 (the list in the French interface; Rule 25)
  - A12 (the ORCID and disabled icons unnamed to a screen reader; Fields
    "Name")
  - A16 ("Generate Password" unticked again, "Notify User" left locked;
    Rule 23)
  - A17 (the grid's row still listing a role just ended by "Edit User" or
    "Remove"; Rules 20, 24; scenario 8 passes it)
  - A18 (a role with an end date still to come left out of "Roles", a
    role not yet begun listed with its start date; Fields "Roles", "Start
    Date"; Rule 3a)
  - A19 ("Remove User" on a user with a role not yet begun, with or
    without an end date; Rule 15a)
  - A20 (a user's only role, with an end date still to come, that neither
    the list nor the roles page can end, and that the older grid's
    "Remove" ends; Rule 3a)
  - A21 ("Merge user" on a second Site Administrator's row, or by a
    manager whose role elsewhere has ended, the "Confirm" dialog left
    spinning; Actors paragraphs)
  - A23 (the roles page's address typed with 0, no number or an end that
    is not a number, a blank page; Rule 8a)
  - A24 (the emails lost while the mail server cannot be reached; Rule
    9a)
  - A25 (a merge taking the person out of their discussions; Rule 18;
    scenario 9 passes it)
  - A26 ("Email" on a disabled account's row; Rule 11)
  - A27 ("Suggest" writing a username longer than 32 characters; Fields
    "Username")
  - A28 (a reviewer role's masthead box unticked at step 2 of "Add User";
    Fields "Appear on Masthead")
  - A29 (text dragged into the search box; Rule 6a)
  - A30 (a merge dropping a role the chosen account once held; Rule 17)
  - A31 (a password typed after a refused "OK" with "Generate Password"
    ticked; Rule 23)
  - A32 ("Edit" pressed by a Site Administrator with no role in the press
    or preprint server; Actors row 2)
- **No seed**:
  - a Site Administrator whose only role in the journal is Reader,
    or with no role in it, opening the list by its address (Actors row 1;
    ending the administrator's manager role is a screen action no key
    makes)
  - a mail server that accepts the connection and never answers (Rule 9a)
  - a site "Minimum password length (characters)" other than 6
    (Settings bullet 2; a site setting no key sets)
  - a second Site Administrator's row in the Site Administrator's "Merge
    user" window, which has no arrow (Rule 16a; no key makes a second
    Site Administrator)
- **Owned by another feature**:
  - the Section Editor and every other role refused Users & Roles (Actors
    row 1; *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    scenario 2)
  - "Edit" opening the user's roles page (Actors row 2; Rule 8;
    *[User invitations](U06-user-invitations.md)*, scenario 8)
  - "Login As" on a row (Actors row 7; *[Login &
    sessions](U01-login-and-sessions.md)*, scenario 7)
  - "Login As" on the row of a user whose role in another journal has
    ended (Actors row 7; *Login & sessions*, its Rule 14a)
  - "Edit User" opening "Change Password" unticked and clearing a flag
    already set (Fields "Change Password"; Rule 24; *Login & sessions*,
    its A10)
  - a masthead change on the user's roles page (Rule 8; *User
    invitations*, its Rules 13, 13a)
  - an unsaved "Site Access Options" change lost on leaving the page
    (Rule 1; *Journal identity & about pages*, its Rule 5)
  - "Bulk Emails" ticked for the journal: the "Notify" tab (Settings
    bullet 1; *Notify users (bulk email)*)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-25 and 2026-12-31),
unreviewed unless an entry notes otherwise; the team settles them on spec
review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | "Disable User" and "Enable User" are offered on rows the signed-in manager may not administer, and refused only inside the window; the older grid adds "Edit User" and "Remove" on another Site Administrator's row | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A2](#a2) | "Remove User" on a Site Administrator's row ends in "An unexpected error has occurred…" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A4](#a4) | On a press or preprint server, the users search box suggests searching for "Journal editor", which finds nobody | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A6](#a6) | Users & Roles: the "Disable User" window names roles the user no longer holds | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A7](#a7) | Users & Roles: the reason typed when enabling a user is shown to them when disabled again | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A9](#a9) | Merging a section editor's account silently drops them from their sections instead of moving them | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A12](#a12) | Users & Roles: the ORCID and "disabled" icons after a user's name have no name for screen readers | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A16](#a16) | On "Add User", unticking "Generate Password" leaves "Notify User" greyed out, so no welcome email can be chosen | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A17](#a17) | The Settings wizard's "Users" grid still lists a role the Site Administrator just removed | 🐞 | low | issues (claude), 2026-11-17 — re-verified |
| [A19](#a19) | "Remove User" keeps a role that starts on a later date, and removing the user again fails | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A21](#a21) | Site Administrator's "Merge user" on another Site Administrator hangs on "Confirm" with no message | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A23](#a23) | The roles page's address typed with 0, without the user's number, or with an end that is not a number shows a blank page | 🐞 | minor · crash: server | — |
| [A24](#a24) | With the mail server unreachable, "Email", "Add User" and a user's roles page say nothing of the email that did not leave | 🐞 | minor | — |
| [A25](#a25) | Merging an account takes it out of the discussions it was part of, and the chosen account is not put in its place | 🐞 | minor | — |
| [A26](#a26) | "Email" on a disabled user's row fails with "An unexpected error has occurred…" | 🐞 | user-visible · crash: server | — |
| [A27](#a27) | On "Add User", "Suggest" writes a username longer than the window accepts when the family name is long | 🐞 | minor | — |
| [A29](#a29) | Text dragged into the users search box stands there unsearched | 🐞 | minor | — |
| [A30](#a30) | Merging an account into one that once held the same role drops that role | 🐞 | user-visible | — |
| [A31](#a31) | On "Add User", a password typed after a refused "OK" is ignored while "Generate Password" stays ticked | 🐞 | minor | — |
| [OPS1](#ops1) | On a French preprint server the "Roles" column prints raw codes for two roles | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A3](#a3) | A user removed from the journal stays in the list with no role | ❓ | minor | — |
| [A8](#a8) | "Remove User" tells the user nothing, where "Remove Role" emails them | ❓ | minor | — |
| [A10](#a10) | The Site Administrator's older grid offers "Disable User" and "Remove" on the administrator's own row; disabling locks them out at once | ❓ | user-visible | — |
| [A18](#a18) | "Roles" leaves out a role that ends on a future date, which "Editorial Masthead" lists, and shows a role that starts on a future date as if held | ❓ | minor | — |
| [A20](#a20) | A user whose only role ends on a future date cannot be removed from the list or the roles page before that date | ❓ | user-visible | — |
| [A28](#a28) | At step 2 of "Add User", a reviewer role's "Appear on Masthead" box can be unticked, and the role is saved as appearing all the same | ❓ | minor | — |
| [A32](#a32) | On a press or preprint server, a Site Administrator with no role there is offered "Edit" on the users list and refused the page it opens | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Disabling offered where it is refused** · 🐞 · low.
A manager other than the Site Administrator sees "Disable User" (or
"Enable User") on every row but their own, including the rows of users
with a current role in a journal the manager does not manage and the Site
Administrator's. The menu hides "Login As" and "Merge user" on those
rows, but pressing "Disable User" there opens the window and then
refuses with "You do not have sufficient permissions to administer this
user…". The manager expects either the action to work or not to be
offered.
A Site Administrator meets the same on another Site Administrator's row.
There the older grid (Administration › "Hosted Journals" › the journal's
arrow › "Settings wizard" › "Users") offers "Edit User" and "Remove"
too, and refuses them as well: a Site Administrator is told that they
"must either be site administrator, or administer all contexts that this
user is enrolled in".
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a1</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (OJS, OMP, OPS, two runs) drove two cases the report has from the code only: a Site Administrator's "Disable User" and "Enable User" on another Site Administrator's row of Users & Roles, refused in the window (`UserGridHandler::editDisableUser()`), and the same row of the Settings wizard's grid (`UserGridRow`), where "Remove" answers with a browser alert and leaves the question open, both buttons greyed; "Edit User", refused on that grid too, is not in the report (2026-12-31)

<a id="a2"></a>
**A2 — Removing a Site Administrator fails with an unexplained error** · 🐞 · low.
The "Users" list offers "Remove User" on a Site Administrator's row to
every other manager, a second Site Administrator included. "OK" in the
"Remove" dialog brings an "Error" dialog, "An unexpected error has
occurred. Please reload the page and try again.", and the administrator
keeps every role. The manager expects the action to be absent, or a
message saying why it cannot be done; reloading changes nothing.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a2</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (OJS, OMP, OPS, two runs) drove a case the report's Reach has from the code only: a Site Administrator's "Remove User" on another Site Administrator's row of Users & Roles, which ends in the same "Error" dialog with every role kept (`UserGridHandler::removeUser()`); the Who names the manager-level roles alone. The steps and the cause stand (2026-12-31)

<a id="a3"></a>
**A3 — A removed user stays listed with no role** · ❓ · minor.
After "Remove User" the user's row stays in "Current Users", counted in
the heading, with empty "Roles" and "Start Date" cells, for as long as
the account exists. The "Merge user" window and the Settings wizard's
"Users" grid keep such a user too, with nothing under "Roles". A manager
who removed someone expects them to leave the journal's list, or at least
to see the row marked as a former member.
Question: should the list keep users whose roles here have all ended?
Lean: keep them (a manager may want to invite them back or merge them),
but mark the row, for example "No current role", and let the list hide
them.
Basis: probe. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — On a press or preprint server, the users search box suggests searching for "Journal editor", which finds nobody** · 🐞 · low.
On a press or a preprint server, the search box of Settings › Users &
Roles › "Users" reads "Enter a user's name, role (e.g Journal editor),
or affiliation". Neither has a role of that name: a press's editor is
the "Press editor", and a preprint server's editorial role is the
"Moderator". A manager who types the example gets an empty list,
"Current Users (0)". The wrong example shows in English. Basis: probe,
2026-10-02. <sup>f-a4</sup>

<a id="a6"></a>
**A6 — Users & Roles: the "Disable User" window names roles the user no longer holds** · 🐞 · low.
On Settings › Users & Roles, a manager presses "Disable User" on a
user's row. The line under "Disable {full name}" reads "Current Roles :
{roles}" with a space before the colon, and names every role the user
ever held in the journal, ended ones included, although the list's
"Roles" column leaves ended roles out. The "Enable User" window shows
the same line. For a user whose roles in the journal have all ended, the
line still lists each of them. The account is disabled or enabled as
asked, and nothing else reads the line. The harm is confusion: a manager
can take a role they removed earlier, an editor's role for instance, for
one the user still holds. It shows for every user who has had a role
removed, one role with "Remove Role" on the user's roles page or all of
them with "Remove User". Basis: probe, 2026-10-02. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — Users & Roles: the reason typed when enabling a user is shown to them when disabled again** · 🐞 · low.
On Settings › Users & Roles, "Enable User" opens with the old disabling
reason in "Reason for enabling user", and whatever the box holds on "OK"
is stored as the account's reason. The next "Disable User" offers that
text, and if nobody clears it the Login page tells the user their
account was disabled "for the following reason:" followed by the reason
for enabling it. The manager can clear or retype the box in either
window, but neither window says that the text will be shown to the user.
So a note meant for the journal's own record ("Appeal accepted") can
reach the user as the reason they were shut out. It needs an account
that is disabled, enabled and disabled again. The older users grid
(Administration › "Hosted Journals" › the journal's arrow › "Settings
wizard" › "Users") keeps the reason the same way. Basis: probe,
2026-10-02. <sup>f-a7</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (OJS, OMP, OPS, two runs) saw the older grid open its windows under the plain titles "Disable User" and "Enable", with no name and no "Current Roles" line, where the Summary says it "opens the same windows"; the reason is kept the same way (`UserDisableForm`), and the steps and the cause stand (2026-12-31)

<a id="a8"></a>
**A8 — Removal from the journal sends no word** · ❓ · minor.
"Remove User" ends every role the user holds in the journal with no
email, while ending one role with "Remove Role" on the user's roles page
emails them "You have been removed from a role". The removed user learns
of it only when their screens change.
Question: should "Remove User" send the same notice, once per role or
once in all? Lean: yes, one email listing the roles ended.
Basis: probe. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — Merging a section editor's account silently drops them from their sections instead of moving them** · 🐞 · medium.
A manager merges the account of a section editor (a press's series
editor, a preprint server's moderator) into another account (the chosen
account). The merge moves the account's roles, review assignments and
assignments on submissions to the chosen account, but not its assignment
as an editor of its sections: in the section's "Edit" window the merged
editor's box is gone and the chosen account's box stays unticked. New
submissions to the section are no longer assigned to the person. A
section that had no other editor assigns nobody, and its new submissions
wait under the managers' "Needs editor" view until a manager assigns an
editor by hand; on a preprint server, which has no such view, they stand
in "Active submissions" like any other. Nothing says why; a manager who
looks can tick the chosen account in the section's "Edit" window. The
same happens to an editor assigned to a category. Basis: probe,
2026-12-31. <sup>f-a9</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (OJS, OMP, OPS, two runs) saw that a preprint server has no "Needs editor" view: a new preprint nobody is assigned to stands in "Active submissions" with nothing marking it, where the Summary and the Impact name "Needs editor" for every app. It also drove what the Reach has from the code: the next submission assigned to nobody (`SubEditorsDAO::assignEditors()`) and a category's editor dropped the same way; the cause (`Repository::mergeUsers()`) stands (2026-12-31)

<a id="a10"></a>
**A10 — The administrator can disable their own account** · ❓ · user-visible.
On the Settings wizard's "Users" tab the Site Administrator's own row
offers "Disable User" and "Remove", which the Users & Roles list never
offers on the signed-in user's own row. Disabling there takes effect at
once: a browser message box reads "The current role does not have access
to this operation.", the next page is the Login page, and signing in is
refused with "Your account has been disabled for the following reason:
{reason}". Another Site Administrator cannot undo it: "Enable" on this
grid and "Enable User" on Users & Roles both open a window that refuses
[A1](#a1). "Remove" on the own row ends the administrator's roles in that
journal and leaves them signed in.
Question: should the older grid hide both on the administrator's own row,
as the list does? Lean: yes.
Basis: probe, 2026-12-31. <sup>f-a10</sup>

<a id="a12"></a>
**A12 — Users & Roles: the ORCID and "disabled" icons after a user's name have no name for screen readers** · 🐞 · low.
In Settings › Users & Roles › "Current Users", the "Name" cell shows an
ORCID icon after the name of a user with an ORCID iD, and a red
crossed-out person icon after the name of a disabled account. A screen
reader announces each as an image with no name. So a manager who cannot
see the screen cannot tell a disabled account from an active one, or a
user with an ORCID iD from one without. Nothing is lost, and a disabled
account can still be recognised: its row's "…" menu offers "Enable User"
where other rows offer "Disable User". The ORCID icon shows for any
ORCID iD stored on the account, verified or not. Basis: probe,
2026-10-02. <sup>f-a12</sup>

<a id="a16"></a>
**A16 — On "Add User", unticking "Generate Password" leaves "Notify User" greyed out, so no welcome email can be chosen** · 🐞 · low.
On "Add User", ticking "Generate Password" fills and locks the password
boxes and ticks and locks "Notify User". Unticking it again empties and
opens the password boxes, but "Notify User" stays greyed out and
unticked. The welcome email with the username and password cannot be
chosen for a password typed by hand, and the account is created without
it. It happens only to someone who ticks "Generate Password" and then
changes their mind. The window belongs to the Site
Administrator's Settings wizard. A manager's Settings › Users & Roles
adds people by "Invite to a role" and does not have this window. Basis:
probe, 2026-10-02. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — The Settings wizard's "Users" grid still lists a role the Site Administrator just removed** · 🐞 · low.
On the "Users" tab of a journal's, press's or server's Settings wizard
(Administration), the Site Administrator unticks a role on a user's
"Edit User" and presses "OK", or presses "Remove" and "OK". The change
goes through, but the user's refreshed row can still list the role just
ended (after "Remove" the row no longer offers "Remove" all the same).
Settings › Users & Roles, the users list managers work in every day,
is not affected.
Nothing is stored wrong: the role has ended, "Edit User" shows it
unticked, and the row reads right after a reload or a new search. The
row is wrong only when the grid's refresh comes in the same second as
the save, and then every time (24 of 24 tries); when it came later, never
(48 tries).
Basis: probe, 2026-12-31. <sup>f-a17</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (OJS, OMP, OPS; 72 saves) saw "Remove" on the grid leave the same stale row as "Edit User", where the title, Summary, Who and Steps name "Edit User" alone; a new "Search" put the row right, where the Way round has the reload only; and the row was wrong in all 24 saves whose refresh came in the second stamped as `date_end` and in none of the other 48, where the Summary has "five of seven tries". The cause (`UserUserGroup::scopeWithActiveAndActiveInFuture()`, `Repo::userGroup()->endAssignments()`) stands (2026-12-31)

<a id="a18"></a>
**A18 — "Roles" goes by the end date, not by whether the role is held today** · ❓ · minor.
A manager reads the "Roles" and "Start Date" cells as the roles a user
holds now. A role that ends on a future date is left out, although the
user holds it and "Editorial Masthead" lists them under it; a user whose
only role is such a role shows empty cells, like a removed user (Rule 3a).
A role that starts on a future date is listed with that date, as if held,
although "Editorial Masthead" does not list the user yet. The first case
arises only on a journal or a press (a Users XML import); the second on
every app (an invitation's start date).
Question: should the list show the roles held today, or every role not
yet ended? Lean: a bug for the role that ends later, since the user holds
it; a role still to begin may stay listed if its row says it has not begun.
Basis: probe. <sup>f-a18</sup>

<a id="a19"></a>
**A19 — "Remove User" keeps a role that starts on a later date, and removing the user again fails** · 🐞 · medium.
A manager invites a user to a role that starts on a later date, the user
accepts, and later the manager removes the user with "Remove User" on
Settings › Users & Roles. The user's current roles end, but the role
still to begin stays; the row keeps listing it and still offers "Remove
User". "OK" in the "Remove" dialog then brings an "Error" dialog, "An
unexpected error has occurred. Please reload the page and try again.",
and the role stays, after a reload too. Once the invitation is accepted,
no screen can withdraw the role. On the user's roles page, "Remove Role"
on it answers "You cannot remove the role. At least one role must be
assigned to the user." when it is the only one, and beside a current role
ends in an "Error" window, "The requested resource was not found." In the
Settings wizard's "Users" tab the role's box on "Edit User" stands
unticked and "OK" leaves the role as it was; a user with no other role
has no "Remove" there. On its start date the user holds the role the
manager tried to take away.
On a journal or a press a later role can have an end date too (a Users
XML import). It stays the same way, but the row then names no role and
offers no "Remove User", so the list shows the user as removed. The
user's roles page still lists the role with its dates.
Basis: probe, 2026-12-31. <sup>f-a19</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (OJS, OMP, OPS, two runs) saw the roles page's "Remove Role" on the later role, beside a current one, end in an "Error" window, "The requested resource was not found.", where the Impact's Way round says the request "fails silently (404)"; and it drove the Settings wizard's "Users" grid, which the report does not name: the role's box on "Edit User" is unticked, "OK" leaves the role as it was, and a user with no other role has no "Remove" (`UserGridRow`). On OJS and OMP it also saw a later role that has an end date too (a Users XML import) stay after "Remove User" while the row named no role and offered no "Remove User", where the Impact rests its medium on the row still listing the role. The cause (`Repository::endAssignments()`, `UserGridHandler::removeUser()`) stands (2026-12-31)

<a id="a20"></a>
**A20 — A user whose only role ends on a future date cannot be removed early** · ❓ · user-visible.
On a journal or a press, a user whose only role here ends on a future
date (a Users XML import) holds it and is listed on "Editorial Masthead",
but their row offers no "Remove User", and their roles page shows the
role with its End Date and "User Removed From Role" in place of "Remove
Role". A manager who wants the person off the journal before that date
finds no way to do it on either screen, and the roles page says the
person was already removed. Only the Site Administrator can end the role,
with "Remove" on the user's row in the Settings wizard's "Users" tab: it
then ends that day and the person leaves "Editorial Masthead". A user who
also holds a role with no end date is not affected: "Remove User" is
offered and ends both.
Question: should a role with a future end date count as current for
"Remove User" and the roles page? Lean: yes, as "Editorial Masthead"
already treats it.
Basis: probe, 2026-12-31. <sup>f-a20</sup>

<a id="a21"></a>
**A21 — Site Administrator's "Merge user" on another Site Administrator hangs on "Confirm" with no message** · 🐞 · low.
On an install with two Site Administrators, one of them opens Settings ›
Users & Roles › "Users" of a journal where the other holds a role. The
"…" menu on the other administrator's row offers "Merge user", and the
"Merge user" window opens. After "Merge into this User" on another row
and "OK" in the "Confirm" dialog, that dialog stays open with a spinner
that keeps turning, and "OK" and "Cancel" greyed: neither can be pressed.
No message appears. Escape closes the dialog and leaves the "Merge user"
window open, and after a reload the account is still there, unmerged.
The administrator expects either the merge or a message saying it cannot
be done, or no "Merge user" on that row. No one may merge a Site
Administrator's account, and the app refuses it. The same row also offers
"Login As", which ends on a page saying "Sorry, you do not have
administrative rights over this user." Both offers come from the same
wrong permission flags and go with one fix. Merging ordinary accounts is
not affected and still works.
It needs a second Site Administrator, or a manager whose own
manager-level role in another journal has ended: the rows of people
active in that journal bring that manager the same dialog and the same
"Login As" page. Released 3.5 sites meet it from 3.5.0-2 on (3.5.0-2 to
3.5.0-5); 3.5.0-1 offered neither action on another Site Administrator's
row.
Basis: probe, 2026-12-31. <sup>f-a21</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (OJS, OMP, OPS, two runs) saw "OK" and "Cancel" both greyed in the stuck "Confirm" dialog, where the Impact's Way round is ""Cancel" closes the "Confirm" dialog": Escape is the way out. It also saw a second person meet both offers and both refusals, a manager whose own manager-level role in another journal has ended, on the row of someone active there (`Repository::permissionMapForManager()` counts ended roles, `Validation::getAdministrationLevel()` does not), where the Who names a second Site Administrator alone (2026-12-31)

<a id="a23"></a>
**A23 — The roles page's address typed without the user's number shows a blank page** · 🐞 · minor · crash: server.
A manager who types the address of a user's roles page,
`{journal}/management/settings/user/{user id}` (the page a row's "Edit"
opens), with nothing after `user`, with or without the closing slash,
gets a blank page: the app fails on the server. So do 0 in place of the
number and an end that does not read as a number, such as
`…/settings/user/abc` or letters typed after the right number. A number
no account has shows a page reading only "404 Not Found", which the
manager expects in every case. Only an address typed or pasted by hand
reaches the blank page: "Edit" always opens the address with the number.
Basis: probe, 2026-12-31. <sup>f-a23</sup>

<a id="a24"></a>
**A24 — With the mail server unreachable, "Email", "Add User" and a user's roles page say nothing of the email that did not leave** · 🐞 · minor.
A manager presses "Send Email" in a user's "Email" window while the mail
server cannot be reached. The window closes as after a good send, no email
leaves, and no message says so, although the app has one for it: "There
was a problem sending an email message. Please try again later, or contact
your system administrator." The same happens to the welcome email of the
Site Administrator's "Add User": the account is created, and the new user
never receives the username and password, a generated password included,
which no screen shows. The two emails of a user's roles page, for "Remove
Role" and for a masthead change, are lost the same way. The same fault on
another screen: [Stage participants](U35-stage-participants.md#a22), its
A22.
Basis: probe, 2026-12-31. <sup>f-a24</sup>

<a id="a25"></a>
**A25 — Merging an account takes it out of its discussions, and the chosen account is not put in its place** · 🐞 · minor.
A manager merges an account that takes part in a discussion on a
submission. The discussion's list of participants loses the merged account
and does not gain the chosen one, although the account's messages there now
carry the chosen account's name. New replies are not emailed to the
person, and where only a discussion's participants see it, an Author for
instance, it is gone from their list. The merged account's notice of the
discussion ("{editor} started a discussion: …") does move to the chosen
account's "Tasks"; pressed, it opens the submission, where the discussion
is not listed. A manager can add the chosen account again with the
discussion's "Edit".
Basis: probe, 2026-12-31. <sup>f-a25</sup>

<a id="a26"></a>
**A26 — "Email" on a disabled user's row fails** · 🐞 · user-visible · crash: server.
A manager presses "Email" on the row of a user whose account is disabled,
to tell them why, for instance. The list offers it as on any other row,
but the app fails on the server: the "Email" window opens empty under an
"Error" window, "An unexpected error has occurred. Please reload the page
and try again." Reloading changes nothing, and nobody, the Site
Administrator included, can email the person from the list. The way round
is to enable the account first.
Basis: probe, 2026-12-31. <sup>f-a26</sup>

<a id="a27"></a>
**A27 — "Suggest" writes a username that is too long** · 🐞 · minor.
On "Add User" the Site Administrator types a family name of 32 letters or
more and presses "Suggest". The "Username" box fills with 33 characters or
more, although it takes no more than 32 by typing. "OK" then sends nothing
and shows "Please enter no more than 32 characters." under the box, and
the Site Administrator has to shorten the name by hand. "Suggest" is
expected to write a name the window accepts.
Basis: probe, 2026-12-31. <sup>f-a27</sup>

<a id="a28"></a>
**A28 — An unticked reviewer masthead box at step 2 of "Add User" is ignored** · ❓ · minor.
On a journal or a press, the Site Administrator gives a new user a
reviewer role at step 2 of "Add User" and unticks its "Appear on
Masthead" box. "Save" says nothing, and the role is saved as appearing on
the masthead; "Edit User" then shows the box ticked and locked. For any
other role ticked with its box, the choice is kept.
Question: should step 2 lock the reviewer roles' boxes, as "Edit User"
does? Lean: yes, so that the window offers only what it saves.
Basis: probe, 2026-12-31. <sup>f-a28</sup>

<a id="a29"></a>
**A29 — Text dragged into the users search box is not searched** · 🐞 · minor.
A manager drags a name into the search box of "Current Users". The box
reads the name, but the list keeps every account, the heading counts them
all and no × shows, until any key is pressed in the box. The manager
expects the list to narrow as it does for typed text, and can take the
full list for the answer.
Basis: probe, 2026-12-31. <sup>f-a29</sup>

<a id="a30"></a>
**A30 — A merge drops a role the chosen account once held** · 🐞 · user-visible.
A manager merges a section editor's account (a press's series editor, a
preprint server's moderator) into an account whose own Section Editor role
in the journal ended earlier. The merge keeps the ended role and drops the
current one: the chosen account's roles page shows the role once, with its
old dates and "User Removed From Role", and the list does not name it
under "Roles". Nothing says so. The person is still named under the
submission's "Participants", but the Dashboard and that submission answer
them "The current role does not have access to this operation." The other
way round, a role ended on the merged account and current on the chosen
one, nothing is lost.
Basis: probe, 2026-12-31. <sup>f-a30</sup>

<a id="a31"></a>
**A31 — On "Add User", a password typed after a refusal is ignored while "Generate Password" is ticked** · 🐞 · minor.
The Site Administrator ticks "Generate Password" on "Add User" and "OK"
is refused, for a username already taken for instance. The two password
boxes, locked until then, open again with the stars still in them, while
"Generate Password" stays ticked. A password typed there is not used, and
nothing says so: the account gets a random password, the welcome email
carries that one, and signing in with the typed one is refused.
Basis: probe, 2026-12-31. <sup>f-a31</sup>

<a id="a32"></a>
**A32 — A Site Administrator with no role in a press or preprint server is offered an "Edit" that is refused** · ❓ · minor.
On a press or a preprint server where they hold no role, a Site
Administrator can open Users & Roles only at the address
`{journal}/management/access`. The list there offers "Edit" on another
user's row, but pressing it leads to a page reading "The current role does
not have access to this operation." On a journal the same press opens the
user's roles page.
Question: should the roles page open for this administrator on a press and
a preprint server too? Lean: yes, as on a journal; it goes with the
refusal of the other Settings pages there (see
[Journal identity & about pages](U07-journal-identity-and-about-pages.md#a1),
its A1).
Basis: probe, 2026-12-31. <sup>f-a32</sup>

### OPS

<a id="ops1"></a>
**OPS1 — French role names missing on a preprint server** · 🐞 · medium.
In the French interface of a preprint server the "Roles" column prints
"##default.groups.name.manager##" and
"##default.groups.name.sectionEditor##" for the manager and Moderator
roles, where a journal and a press print French role names.
Basis: probe, 2026-10-01. <sup>f-ops1</sup>

### Retired

<a id="a5"></a>
**A5 — Users & Roles: screen readers announce every user row's "…" button as "##userAccess.management.options##"** · ✅ · retired. Fixed upstream (pkp/ui-library#1064).

<a id="a11"></a>
**A11 — In French (Canada), the Users & Roles "Users" tab and the role invitation pages show codes instead of labels** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a13"></a>
**A13 — The older lists show no role for the Site Administrator** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13554).

<a id="a14"></a>
**A14 — On a press or preprint server, a member's masthead change ends in an "Error" and emails nobody** · ✅ · retired. Not on this version.

<a id="a15"></a>
**A15 — Merging an account that opened a discussion fails without a message and leaves the account behind** · ✅ · retired. Not on this version.

<a id="a22"></a>
**A22 — Pressing Tab in an open "More Actions" menu does nothing: the menu stays open** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-31: OJS
`1838d13871`, OMP `079b6c4f8` and OPS `807f78b9f5`, each with lib/pkp
`8b5600c3fc`; lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS),
which differ in nothing these notes cite. On that day every row, rule and
register entry was driven on this version at those commits, on OJS, OMP
and OPS, each part in two runs; what was not driven says so in its note.
The kept scripts are
`lines/stable-3_5_0/shared/playwright/checks/U53-stable-3_5_0/K1/k1.js`
to `K5/k5.js`. A probe or test run dated before 2026-12-31 was made on the
apps' development line, unless its note names `stable-3_5_0`; it is kept
where the code it passed through reads the same here. The walks of the
issue reports of 2026-10-02, and later ones, cited under the findings were
made on `stable-3_5_0` too, at the commits each report names.

<a id="fn-n"></a>
**n** — Reach. The Vue list's `canLoginAs` / `canMergeUsers` come from
`PKP\user\maps\Schema::getPropertyCanLoginAs()` /
`getPropertyCanMergeUsers()`: true for everyone but oneself when
`Validation::isSiteAdmin()`, otherwise from
`Repo::user()->permissionMapForManager()`, which marks a user unmanaged
when any `user_user_groups` row of theirs sits in a context where the
acting user has no `ROLE_ID_MANAGER` group (ended rows on both sides
count; a site-level group has a null context and never matches, so a Site
Administrator is out of a manager's reach). The server-side check of the
row actions is `Validation::getAdministrationLevel()`: a Site
Administrator target is always `ADMINISTRATION_PROHIBITED`; a site admin
actor is `FULL` otherwise; a manager is `FULL` when every active role of
the target sits in a context where the manager holds an active manager
role, `PARTIAL` when the target also has roles elsewhere and the current
context is managed, `PROHIBITED` otherwise. Manager-level = any group with
`ROLE_ID_MANAGER` (OJS/OMP registry `userGroups.xml`: manager, editor,
productionEditor, all `permitSettings="true"`; OPS: manager only). The
whole feature is shared lib/pkp and ui-library code, one lib/pkp commit in
the three apps (above).
Live-probed 2026-09-25 (Actors paragraph; Rule 7), all three apps, as the
Journal Manager of the seeded and of scratch journals, their Editor and
Production Editor (OJS, OMP) and the Site Administrator: a user whose
roles all sat in the manager's journal was offered "Login As" and "Merge
user"; a user with a current role in another journal was not, nor one
whose only role there had been ended by that journal's "Remove User", and
that user was then disabled by this journal's manager like any other. The
Site Administrator's row offered neither to any manager; the Site
Administrator got both on every row but their own, other journals' users
included.

<a id="fn-v"></a>
**v** — Read from the code (note n): `getPropertyCanLoginAs()` and
`getPropertyCanMergeUsers()` answer true on every row but one's own for a
site admin, while `getAdministrationLevel()` makes a Site Administrator
target `ADMINISTRATION_PROHIBITED`, which `LoginHandler::signInAsUser()`
and `UserGridHandler::mergeUsers()` refuse. The test installs hold no
second Site Administrator, and the Settings wizard's "User Roles" boxes
list journal roles only (2026-09-25), so one is made by adding a
`user_user_groups` row for the site's administrator group (deleted after
the probe). Live-probed 2026-10-13 (Actors paragraph; A21), all three
apps, two runs, as the Site Administrator, on a second Site
Administrator who was also an Author in the journal: the row's "…"
offered "Edit", "Email", "Login As", "Remove User", "Disable User" and
"Merge user". "Merge user" opened the window, where every row but the
second administrator's own offered "Merge into this User". On another
Author's row, "Confirm" then "OK": the request answered 200
`{"status":false}`; "Confirm" stayed open with "OK", "Cancel" and its
spinner still turning 2.5 s later, the pressed link greyed; no page
notice and no browser dialog; the window stayed open, and the account
was still listed after a reload. "Merge user" was walked again on
2026-10-21 for the issue report of A21, `stable-3_5_0` included.
Live-probed 2026-12-31 on `stable-3_5_0`: note td21.

<a id="fn-a"></a>
**a** — Page: `ManagementHandler::settings()` maps `access` to
`ManagementHandler::access()` → `templates/management/access.tpl`
(`AccessPage.vue`, VUE-013): tabs `manager.users` "Users" (holding
`<user-invitation-manager>` then `management/accessUsers.tpl` →
`<user-access-manager>`, VUE-051), `manager.roles` "Roles" (the
`UserGroupGridHandler` grid), `manager.setup.notifyUsers` "Notify" only
`{if $enableBulkEmails}`, `manager.siteAccessOptions.siteAccessOptions`
"Site Access Options", `orcid.displayName` "ORCID"; heading
`navigation.access` "Users & Roles". Gate:
`ManagementHandler::authorize()` adds `CanAccessSettingsPolicy` for the
`settings` op (site admin group, or a manager group with
`permitSettings`); the side menu's "Settings" group (`PKPTemplateManager`,
backend menu) needs a context group with `permitSettings`. Each app's
`SettingsHandler` grants `settings` to `ROLE_ID_MANAGER` and, on OJS only,
to `ROLE_ID_SITE_ADMIN` as well (OMP/OPS give the site admin only the
`access` op), which is why the Settings gate differs by app (the
journal-identity spec's A1). Live-probed 2026-09-25 (Rule 1; Actors row
1), all three apps: Settings › Users & Roles opened for the Site
Administrator, the Journal Manager, and the Editor and Production Editor
(OJS, OMP), with the tabs "Users", "Roles", "Site Access Options",
"ORCID", and "Notify" between "Roles" and "Site Access Options" while the
journal was ticked under "Bulk Emails". An Editor whose role had "Permit
changes to Settings" unticked had no "Settings" and got the access-denied
page, as did the Section Editor, Reviewer, Copyeditor, an assistant role,
Author and Reader. A changed "Site Access Options" choice survived a
switch to "Users" and back, and was gone after the page was left, with no
question asked. Live-probed 2026-09-28 (Actors row 1, the two
addresses), all three apps, two runs each: the seeded journal's
`manager.maya` and `editor.diana` (OJS, OMP; not enrolled on OPS) and a
scratch journal's Journal Manager, Editor and Production Editor (OJS,
OMP; its manager alone on OPS) got "Users & Roles" with "Current Users
({n})" and no dialog at `{journal}/management/settings/access`, the
address the side menu's "Users & Roles" carries, and at
`{journal}/management/access` the access-denied page
(`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`,
"The current role does not have access to this operation.", only a
"Home" breadcrumb). Each app's `SettingsHandler` grants the `access` op
to `ROLE_ID_SITE_ADMIN` alone, so `admin` (holding the journal's manager role) opened the list at
both addresses. `sectioneditor.ana`, `reader.rosa` and a scratch Section
Editor got the access-denied page at both and had no "Users & Roles" in
the side menu. The Site Administrator without a manager role: note td1.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-25 (Actors row 1), all three apps, on a
scratch journal whose `users[]` gave `admin` the Reader role, the
administrator's manager role then ended on their own roles page. OJS:
`{journal}/management/settings/access` loaded "Users & Roles" with
"Current Users (1)" (their own row, "Reader", menu "Edit", "Email") under
the dialog "Error" / "The current role does not have access to this
operation."; after "OK" the tabs worked, the Roles grid included, and the
side menu showed "Settings" (Journal, Website, Workflow, Distribution,
Users & Roles) and "Administration". OMP, OPS: that address answered the
access-denied page, and `{context}/management/access`
(`ManagementHandler::access()`, granted to the site admin directly) opened
the same page under the same dialog. On all three the dashboard address
showed the reader's pages with no editorial side menu. The dialog comes
from the side menu's `GET …/api/v1/_submissions/viewsCount` answering 401;
every Users & Roles request answered 200.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs, the
same administrator with Reader alone. OJS: "Journal", "Website",
"Workflow" and "Distribution" under "Settings" opened, each under the
"Error" dialog. OMP, OPS, from the page at the short address: "Press"
("Server"), "Website", "Workflow", "Distribution" and "Users & Roles" all
led to the access-denied page. "Administration" worked on all three. An
administrator with no role in the journal: OJS opened
`{journal}/management/settings/access` with no dialog; OMP and OPS
answered the access-denied page.
Live-probed 2026-12-31 on `stable-3_5_0` again (Actors rows 1, 2; A32),
all three apps, two runs, as an administrator who never had a role in the
journal and as `admin` once their manager role there was ended with the
older grid's "Remove"; both read the same. OJS opened the page at both
addresses, OMP and OPS at `{context}/management/access` alone: no dialog,
no side menu, the tabs "Users", "Roles", "Site Access Options" and "ORCID"
opening with no dialog, and another user's row offering "Edit", "Email",
"Login As", "Remove User", "Disable User" and "Merge user". "Edit" opened
the user's roles page on OJS; note f-a32 has OMP and OPS. The menu's other
actions were read there, not pressed. With the manager role `admin` had
the side menu and no dialog. "Edit" from the short address with Reader
alone was not driven.

<a id="fn-e"></a>
**e** — Store: `UserAccessManagerStore::editUser()` redirects to
`management/settings/user/{id}` → `ManagementHandler::editUser()` →
`UserRoleAssignmentInviteUIController::createHandle()` (the invitation
feature's wizard, VUE-052). Live-probed 2026-09-25 (Rule 8; Actors row 2),
all three apps, as the Journal Manager on a throwaway user's row: the
breadcrumb "Users & Roles / Invite user to take a role", an empty `main
h1`, the steps "1 Enter details" and "2 Review & invite for roles", and
"STEP 1 - Enter details and invite for roles". "Remove Role" asked "Are
you sure you want to remove this role? The user will lose access and
permissions associated with it." and took effect at once, the user
receiving "You have been removed from a role"; a masthead change asked
"Confirm masthead visibility change" and on OJS sent "Your journal
masthead visibility has been updated" (OMP and OPS: note td18); "Add
Another Role" › "Save And Continue" › "Invite user to the role" showed
"Invitation Sent", and the user received "You are invited to new roles".
Re-walked 2026-12-09 (Rules 8, 8a), all three apps on `main` (lib/pkp
`ec9b4fe8c2`), two runs each, as a scratch journal's manager on an
Author and Reader's row: Rule 8 as above, the masthead change and
"Remove Role" both still shown after a reload. Typed as `manager.maya`
on publicknowledge and as the scratch manager,
`…/management/settings/user/999999` answered 404 with a page reading
"404 Not Found" (`createHandle()` throws `NotFoundHttpException` for an
id no account has); the address with no id or with `abc` is note f-a23.
Live-probed 2026-12-31 on `stable-3_5_0` (Rule 8; Actors row 2), all
three apps, two runs: note td18.

<a id="fn-f"></a>
**f** — Menu `email.email` "Email" →
`useUserAccessManagerActions::sendEmail()` opens the legacy modal (title
`grid.user.email` "Email") on `UserGridHandler::editEmail()` →
`UserEmailForm` (`userEmailForm.tpl`: `email.subject` "Subject",
`email.to` "To" disabled with "{full name} <{email}>", `email.body`
"Body", submit `common.sendEmail` "Send Email").
`UserEmailForm::execute()` builds a bare `Mailable` from the acting user's
email and full name to the target, the typed subject and body; no
template, no email-log entry (it is not a submission email).
`editEmail`/`sendEmail` require only that the acting user be a site admin
or a manager of the context. Live-probed 2026-09-25 (Rule 9; Actors row 3;
Side effects), all three apps: "Email" on every row, the manager's own
included (its "To" the manager's own name and address); "Send Email"
delivered one message from the manager's name and address to the account,
subject and text exactly as typed, and closed the window with no notice on
the page; "Cancel" sent nothing (a control email sent afterwards arrived
alone). Live-probed 2026-12-31 on `stable-3_5_0`: the same for the Site
Administrator, the Journal Manager, the Editor and the Production Editor;
no Cc and no Reply-To. A disabled account's row: note f-a26.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-31 on `stable-3_5_0` (Fields, the "Email"
window), all three apps, two runs: with "Subject" empty and a text in
"Body", "Send Email" sent no request, opened no message box and showed
"This field is required." under "Subject". With a "Subject" and "Body"
empty the request went, a browser alert read "This field is required.",
and the notice "Please provide the email body text." stood at the top
right of the page, gone within ten seconds, with nothing under the field
and the window open; the same at 800×600, 1280×720, 1280×900 and
1280×1400. The mail catcher held nothing from either. Code:
`UserEmailForm` checks `email.subjectRequired` and `email.bodyRequired`;
the empty "Subject" is caught first by the form's own client validation.
`UserGridHandler::sendEmail()` answers the empty "Body" with
`JSONMessage(false, validator.filled)`, which `Handler.js` hands to
`alert()`.

<a id="fn-g"></a>
**g** — Menu `grid.user.disable` "Disable User" / `grid.user.enable`
"Enable User" (guard: not own row) →
`useUserAccessManagerActions::disableUser()`: legacy modal titled
`user.disabledModal.title` "Disable {$fullName}" (or
`user.enabledModal.title` "Enable {$fullName}"), description
`user.disabledModal.description` "Current Roles : {$roles}" on both, over
`UserGridHandler::editDisableUser()` → `UserDisableForm`
(`userDisableForm.tpl`: `grid.user.disableReason` "Reason for disabling
user" + `grid.user.disableReasonDescription`; default buttons "OK" /
"Cancel", `FormBuilderVocabulary` `common.ok`).
`UserDisableForm::execute()` sets `disabled` and `disabledReason`, and
calls `invalidateOtherSessions()` for the disabled user. The name cell
(`UserAccessManagerCellName.vue`) shows the `Orcid`
icon when `user.orcid` is set and the `DisableUser` icon (`text-negative`)
when `user.disabled`. The list requests `status: 'all'`, so disabled
accounts stay listed. The scenario key `users[].disabled` disables the
same way (scenarios.md). Live-probed 2026-09-25 (Rules 10, 11; Fields, the
disable windows), all three apps: "Disable {full name}" with "Current
Roles : Author, Section editor" (OMP "Series editor", OPS "Moderator"),
the note and the box; "OK", with the box empty or holding Test, closed it,
and the row gained the red icon and "Enable User" on the same page and
after a reload; the Login page then refused the user with "Your account
has been disabled. Please contact the administrator for more information."
or "Your account has been disabled for the following reason: Test".
"Cancel" with a typed reason closed the window with no question, and the
box came back empty. The disabled user's roles page read "The user is
currently disabled. … Please enable the user first to invite them to a
role." with "Add Another Role" inactive; the row kept its roles, and
"Edit", "Email" and "Merge user" were still offered; what "Email" does
there is note f-a26.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-25 (Rule 11), all three apps: a throwaway
user signed in in one browser and disabled by the Journal Manager in
another. Back in the user's browser the journal-name link opened the home
page signed out (header "Register", "Login"), and their profile and "Start
A New Submission" showed the Login page. Code:
`UserDisableForm::execute()` →
`getSessionGuard()->invalidateOtherSessions($userId)`.

<a id="fn-h"></a>
**h** — `UserDisableForm::initData()` loads the stored `disabledReason`
into the box whichever way the window opens; `execute()` stores the box as
`disabledReason` on enable too (`setDisabled(false)` then
`setDisabledReason(...)`). Enable window: `grid.user.enableReason` "Reason
for enabling user" + `grid.user.enableReasonDescription`. Live-probed
2026-09-25 (Rule 12; A7): note td6.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-25 (Rule 12; Fields, the enable window; A7),
all three apps: a throwaway user disabled with the reason Spam; "Enable
User" opened "Enable {full name}" with "Current Roles : Author" and "Spam"
in "Reason for enabling user". Replaced by Appeal accepted and "OK": the
icon went, the menu read "Disable User", and the user signed in. "Disable
User" again offered "Appeal accepted"; after "OK" the Login page read
"Your account has been disabled for the following reason: Appeal
accepted". With the box cleared on enabling, the next disabling's box was
empty and the Login page gave the sentence without a reason.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-25 (Rule 13; Actors row 4; A1), all three
apps: a throwaway user enrolled in two scratch journals. As the second
journal's Journal Manager, and as its Editor (OJS, OMP), the user's menu
read "Edit", "Email", "Remove User", "Disable User" (no "Login As", no
"Merge user"); a disabled one's the same with "Enable User"; the Site
Administrator's row the same. "Disable User" opened "Disable {full name}"
with the "Current Roles" line and "You do not have sufficient permissions
to administer this user. …" inside the window, with no reason box and only
"Close"; after a reload the row was unchanged. As the Site Administrator
the same row's window held the box, "Cancel" and "OK". A user whose only
role in the other journal had been ended by its "Remove User" was disabled
by this journal's manager. Code: the Vue menu guards "Disable User" with
not-own-row only (`useUserAccessManagerConfig::getItemActions()`), while
`UserGridHandler::editDisableUser()` and `disableUser()` answer
`JSONMessage(false, __('grid.user.cannotAdminister'))` unless
`getAdministrationLevel()`, which counts current roles only (note n), is
`FULL`. Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs: the same as every manager-level role; and as the Site Administrator
on another Site Administrator's row, "Disable User" and, once disabled,
"Enable User" opened "Disable {full name}" ("Enable {full name}") with
"Current Roles : Journal manager" ("Press manager", "Preprint Server
manager") and the same sentence, no reason box and no "OK".

<a id="fn-c"></a>
**c** — Menu `grid.user.remove` "Remove User", offered when not own row
and `user.groups.find(g => g.dateEnd === null)` →
`useUserAccessManagerActions::removeUser()`: dialog `common.remove`
"Remove", `manager.people.confirmRemove` (app locale: OJS "…from this
journal?…within this journal.", OMP "press", OPS "server"), "OK" /
"Cancel"; "OK" posts to `UserGridHandler::removeUser()` with the form
token. `removeUser()` refuses `ADMINISTRATION_PROHIBITED` (with the
context, so `PARTIAL` passes), answers `grid.user.userNoRoles` "This user
does not have any roles." when nothing is active, else
`Repo::userGroup()->endAssignments()` sets `date_end` now on every active
`user_user_groups` row of this context in one query (no model events, no
mail).
The list keeps the user because the Users API collector's context filter
counts ended assignments when `status` is `all`
(`Collector::buildUserGroupFilter()`), while the "Roles" and "Start Date"
cells (`UserAccessManagerCellUserGroups.vue`,
`UserAccessManagerCellStartDate.vue`) print only groups with no `dateEnd`.
Seen 2026-09-23 (journal-identity claim check K4-3): the removed user
stayed in the list with no role; seen 2026-09-22 (stage-participants claim
check K2): the Edit page's "Remove Role" took effect at once. Live-probed
2026-09-25 (Rules 3, 14; Actors row 5; A3), all three apps: "Remove User"
only on rows with a current role, never the own row; the dialog as quoted
(OMP "…from this press? … within this press.", OPS "…from this server? …
within this server."), "Cancel" changing nothing. "OK" left the row with
empty "Roles" and "Start Date", the heading's count unchanged and "Remove
User" gone from the menu, on the same page and after a reload; the user's
roles page listed the roles with today's end date and "User Removed From
Role"; the user's role in another journal stayed, and they still signed
in; the mail catcher held nothing for them but a control email. On the
roles page the last role's "Remove Role" answered "You cannot remove the
role. At least one role must be assigned to the user." and the role
stayed. Live-probed 2026-09-30 (Rules 3a, 7, 15a; Actors row 5), all
three apps, two runs each, as a scratch journal's manager: "Remove User"
was offered exactly on the rows whose "Roles" cell named a role, a role
from 2027-06-01 with no end included, and not on a user whose only role
ran 2020-01-01 – 2030-12-31 or 2027-06-01 – 2030-12-31 (OJS, OMP; notes
f-a19, f-a20). Live-probed 2026-12-31 on `stable-3_5_0` (Rules 14, 15a):
on a user holding Author today and an editor role from 2027-06-01,
"Remove User" ended Author and left the later role. The same day (Rules
3a, 14, 15a), OJS and OMP, two runs, on users given their roles by a Users
XML import: with Reader from 2020-01-01 and an editor role 2020-01-01 –
2030-12-31, or the two the other way round, the row named the role with no
end date and offered "Remove User"; "OK", pressed by the journal's manager
or by the Site Administrator, ended both, the roles page showing both with
that day's End Date, and "Editorial Masthead" no longer listed the person.
With Reader and an editor role 2027-06-01 – 2030-12-31: note f-a19.
`endAssignments()` ends every assignment active now, whatever its end
date.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-25 (Rule 15; A2), all three apps, as a
scratch journal's Journal Manager: the Site Administrator's row offered
"Edit", "Email", "Remove User", "Disable User"; "Remove User" › "OK"
brought "Error" / "An unexpected error has occurred. Please reload the
page and try again.", and the "Roles" cell still read "Journal manager"
("Press manager", "Preprint Server manager") after a reload. Code:
`removeUser()` answers `JSONMessage(false, grid.user.cannotAdminister)`
(status 200) for a Site Administrator target; the store calls
`openDialogNetworkError()` with no argument, so the dialog shows
`common.unknownError` rather than the server's message. Live-probed
2026-12-31 on `stable-3_5_0`, all three apps, two runs: the same answer,
dialog and unchanged roles, on the page and after a reload, for a Site
Administrator on a second Site Administrator's row (made as in note v),
for the second on the first's, and for the journal's manager on the
second's. "Cancel" sent nothing. Once the second account was no longer a
Site Administrator the same press ended its roles.

<a id="fn-i"></a>
**i** — Menu `grid.action.mergeUser` "Merge user" (guards: not own row,
`user.canMergeUsers`) → `useUserAccessManagerActions::mergeUser()`: legacy
modal titled "Merge user" on `UserGridHandler::mergeUsers()` with
`oldUserId`, which, without `newUserId`, returns a fresh `UserGridHandler`
grid titled `grid.user.mergeUsers.mergeIntoUser` "Merge into this User";
its rows (`UserGridRow` with `oldUserId`) carry only the `mergeUser`
action labelled "Merge into this User", skipped on the old user's own row
and, since pkp/pkp-lib#13494 (`f5119dce61` on `stable-3_5_0`,
2026-10-09), on every row whose account
`Validation::getAdministrationLevel()` does not give the current user
`ADMINISTRATION_FULL` (the Site Administrator, a second Site
Administrator, members of journals the manager does not manage);
`mergeUsers()` checks both accounts the same way.
Filter form `userGridFilter.tpl`: `common.search` "Search" box,
`userGroup` select led by `grid.user.allRoles` "All Roles", checkbox
`user.noRoles.selectUsersWithoutRoles` (app locale: "Include users with no
roles in this journal." / "…press." / "…server."), submit "Search".
Columns (`UserGridHandler::initialize()`): `user.givenName` "Given Name",
`user.familyName` "Family Name", `user.username` "Username", `user.roles`
"Roles" (active and future roles in this context), `user.email`. Filter:
`loadData()` — role, search phrase (the collector's `searchPhrase`), and
the context restriction unless the box is ticked. Live-probed 2026-09-25
(Rule 16; Fields, the shared search form), all three apps, in the
"Merge user" window and on the Settings wizard's "Users" tab: the search
form hidden until the "Search" link above the list was pressed; the text
box found by family name and by email; the role select arrived on "All
Roles", listing every role of the journal (OJS 18, OMP 19, OPS 5), and
narrowed the list; the box "Include users with no roles in this journal."
("…press.", "…server.") unticked by default. An account with no role row
here was listed only with the box ticked; users whose roles here had all
ended were listed without it, their "Roles" cell empty. The window's list
is headed "Merge into this User"; the merged account's row has no arrow.
A role with no start date (`date_start` NULL: the manager role
`PKPContextService::add()` gives a journal's creator, and every role the
3.5 upgrade `I9462_UserUserGroupsStartEndDate` carried over) is named in
the column since pkp/pkp-lib#13554 (`1647346e6f`, 2026-11-13, for
pkp/pkp-lib#13552), whose
`UserUserGroup::scopeWithActiveAndActiveInFuture()` accepts it as begun:
live-probed 2026-11-13 at the PR heads `31dc56d2e5` (`main`, #13555) and
`f5bb086166` (3.5, #13554), before their merge, as GitHub's merge onto
pkp-lib's tips, all three apps on both lines
(`shared/playwright/checks/sync/pkp-lib-13552/walk.js`): the
administrator's row read "Journal manager" ("Press manager", "Preprint
Server manager") on the wizard grid and in "Merge user", and a user given
a role with no start date, one not begun, one ended with no start date
and one dated and ended was listed with the first two only; at the
apps' pointers both cells left out the role with no start date.
Live-probed 2026-10-13 (Rule 16a; Fields, the shared list; scenario 6),
three apps, two runs, as the Site Administrator, a Journal (Press,
Preprint Server) Manager, a manager of two journals, and on OJS and OMP
an Editor and a Production Editor: the rows that lack the action have no
arrow; the signed-in user's own row offers it (the main list's menu
offers no "Merge user" there). The Editor and the Production Editor saw
what the Journal Manager saw. "Merge into this User" on a row the
manager may act on merged as in Rule 17. The last column read "Email
address" on all three apps in every run: its label is lib/pkp's
`user.email`, which `common.po` defines as "Email address" and `user.po`
as "Email", so the install decides (note td15).
Live-probed 2026-12-31 on `stable-3_5_0` (Rules 16, 16a; Fields, the
shared list), all three apps, two runs, in the window and on the wizard's
grid: with 29 users the line under the list read "Items per page: 10 25 50
75 100 1 - 25 of 29 items" with page links; the form closed after each
search and opened again with the last text in the box; "Reader" in the
role select listed the user whose Reader role had ended; with a role
chosen and the no-role box ticked the list read "No Items". "Close" and
Escape closed the window with no question, also with text in the box. The
page size is the journal's setting in the code
(`PKPHandler::getRangeInfo()`), driven at 25 only here and at 5 on the
grid (note k). The label "Email" on the last column was not met that day.
A role carried over by an upgrade was not driven: no install here was
upgraded.

<a id="fn-j"></a>
**j** — Confirmation `grid.user.mergeUsers.confirm`
(RemoteActionConfirmationModal). Second pass of
`UserGridHandler::mergeUsers()` requires the form token and
`getAdministrationLevel(oldUserId)` `FULL`, then
`Repo::user()->mergeUsers($old, $new)`: submission files' uploader, notes
(`Repo::note()->transfer`), decisions (`reassignDecisions`), review
assignments' reviewer, email-log and event-log user, submission comments'
author, notifications; old sessions invalidated, temporary files deleted,
`SubEditorsDAO::deleteByUserId($old)`; `user_user_groups` copied to the
new user unless the new user already has that group (dates and masthead
kept), then deleted for the old; stage assignments moved unless a
duplicate exists; the old user deleted. The answer carries the global
event `userMerged`, on which
`js/controllers/grid/users/UserGridHandler.js` triggers `modalFinished`
(the window closes) and the list refreshes (`triggerDataChange`).
Live-probed 2026-09-25 (Rule 17; Side effects), all three apps: the
dialog, headed "Confirm", read as quoted, with "OK" and "Cancel"; "Cancel"
left the "Merge user" window open. After "OK" the window closed and the
list no longer showed the merged account, on the same page and after a
reload. The chosen account held the merged account's roles once each, an
ended Reader role with its dates 2020-01-01 – 2021-06-30, and a role kept
at "Does not appear on the masthead"; a role in a second journal moved too
(merged by the Site Administrator). The submission's Participants, the
review assignment's row (OJS, OMP) and the Activity Log lines named the
chosen account. The merged account's open session showed the Login page at
its next page, and its username was refused with "Invalid username/email
or password. Please try again.". Nothing in `mergeUsers()` touches
`queries` or `query_participants` (note td19).
Live-probed 2026-12-31 on `stable-3_5_0` (Rule 17), all three apps, two
runs: the same; a role both accounts held that day kept the chosen
account's row and masthead choice; a role the chosen account once held,
note f-a30. In the activity logs "User" named the chosen account while the
lines read "{merged name} declined this submission." and "The metadata for
file "{file}" was edited by {merged username}." (OJS, OMP also "{merged
name} has accepted the round 1 review for submission {n}.").

<a id="fn-w"></a>
**w** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 17; Side effects),
all three apps, two runs: a file uploaded, a decision recorded ("Decline
Submission") and a message posted in another person's discussion, all by
the merged account, were the chosen account's after the merge: uploader,
editor and author changed in the database, and the message and the
activity log's "User" column on screen. The merge itself wrote "The
metadata for file "{file}" was edited by {manager's username}." for each
file it moved: submission files and a discussion's file on OJS and OMP, a
discussion's file on OPS. Code: `mergeUsers()`, note j.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-25 (Rule 18; A9), all three apps: a scratch
journal's section (on a press, a series added on screen) whose "Edit"
window ticked "Assign {merged account} as Section editor" (Series editor,
Moderator), the chosen account unticked. After the merge the merged
account's box was gone and the chosen account's stayed unticked. Code:
`Repo::user()->mergeUsers()` calls `SubEditorsDAO::deleteByUserId($old)`
and never re-creates the rows for the new user. Live-probed 2026-12-31 on
`stable-3_5_0`: the same, note f-a9.

<a id="fn-o"></a>
**o** — Menu `grid.user.logInAs` "Login As" (guards: not own row,
`user.canLoginAs`) → dialog `grid.action.logInAs` "Login As",
`grid.user.confirmLogInAs` → `login/signInAsUser/{id}`. Owned by the
login-and-sessions spec (AFFM-105). Live-probed 2026-09-25 (Actors row 7):
"Login As" offered exactly where "Merge user" is, never on the own row, a
disabled account's row included; its confirmation read "Log in as this
user? All actions you perform will be attributed to this user."

<a id="fn-k"></a>
**k** — Older grid: `ContextGridRow` action `wizard` (`grid.action.wizard`
"Settings wizard") → `AdminHandler::wizard()` →
`templates/admin/contextSettings.tpl` (heading `manager.settings.wizard`
"Settings Wizard"; tabs "Journal Settings" ("Setup" on a press, "Server
Settings" on a preprint server), "Plugins", `manager.users` "Users"); the
"Users" tab loads `UserGridHandler::fetchGrid` for the edited context
(GRID-050): title `grid.user.currentUsers`, grid action `addUser`
(`grid.user.add` "Add User"), `PagingFeature`, the filter of note i. Grid
access: `UserGridHandler` grants its ops to `ROLE_ID_MANAGER` and
`ROLE_ID_SITE_ADMIN` behind `ContextAccessPolicy` and
`CanAccessSettingsPolicy`, but only the administrator reaches the wizard
page. Row actions (`UserGridRow::initialize()`, row expander
`grid.settings` "Settings" in `gridRow.tpl`): `email` ("Email"), `edit`
(`grid.user.edit` "Edit User"), `disable` (`grid.user.disable` "Disable
User") or `enable` (`common.enable` "Enable"), `remove`
(`grid.action.remove` "Remove", when the user has an active group in the
context; confirmation `manager.people.confirmRemove`), `logInAs`
(`!Validation::loggedInAs()`, not own row, `getAdministrationLevel()`
`FULL`), `mergeUser` (`grid.user.mergeUsers.mergeUser` "Merge User", not
own row, `FULL`). No own-row guard on `edit`, `disable` or `remove`; for
the acting user `getAdministrationLevel()` returns `FULL` on themselves.
While the Site Administrator impersonates someone the wizard's address
answers the access-denied page, so the `loggedInAs` guard on `logInAs`
never shows. Live-probed 2026-09-25 (Rules 19, 20; Actors row 8), all
three apps: Administration › "Hosted Journals" ("Hosted Presses", "Hosted
Servers") › the row's arrow › "Settings wizard" › "Users". The wizard's
address gave the access-denied page to the Journal Manager, the Section
Editor, the Author and the Reader, and to an account impersonated through
"Login As". The grid's header held "Search" and "Add User"; with 15 users
the line read "Items per page: 10 25 50 75 100 1 - 15 of 15 items", with
28 "1 - 25 of 28 items" and page links, page 2 "26 - 28 of 28 items". The
items-per-page choice is hidden while the list holds no more than the
smallest choice, 10 (`PagingFeature.js`, `configItemsPerPageElement_()`).
Test run 2026-09-26 (Rule 19; scenarios 1 and 7), all three apps: with 2
users the line read "1 - 2 of 2 items" alone, the choice in the page but
hidden; with 32 it read "Items per page: 10 25 50 75 100 …" with page
links; OJS read 5 users as it read 2. From the grid, "Email", "Disable User", "Enable", "Remove" and "Merge User" had
the outcomes of the Users & Roles list, the disable and enable windows
headed "Disable User" and "Enable" with no "Current Roles" line.
Live-probed 2026-09-28 (Rules 19, 24), all three apps, two runs each:
every load of the Settings wizard also requested the Plugin Gallery's
list (`GET …/$$$call$$$/grid/plugins/plugin-gallery-grid/fetch-grid`),
which answered 500, the install having no connection to PKP
([Plugins management](U62-plugins-management.md#a1), its A1); the
"Users" tab worked normally.
Live-probed 2026-12-31 on `stable-3_5_0` (Rules 19, 19a; Settings bullet
3), all three apps, two runs, on journals left at 25 items per page: with
10 users "1 - 10 of 10 items" alone; with 11 the choice stood in front of
the line, no page links; 10 chosen there showed 10 rows and links at once,
and a reload was back at 25; with 25 no links, with 26 links. On a journal
whose own "Items per page" was 5, 7 users: 5 rows, "Items per page: 5 10
25 50 75 100 1 - 5 of 7 items" and links. The row actions of Rule 20 were
pressed through the same day with the outcomes above; another Site
Administrator's row is note td11.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-25 (Rule 20; A10), all three apps, looking
only: on a scratch journal's Settings wizard › "Users" the Site
Administrator's own row offered "Email", "Edit User", "Disable User",
"Remove" (no "Login As", no "Merge User"); its "Disable User" opened the
ordinary form with "Reason for disabling user", "Cancel" and "OK", and its
"Remove" the removal question; both were cancelled. A throwaway's row
added "Login As" and "Merge User"; a disabled account's read "Enable"; an
account with no role here had no "Remove". On the Users & Roles list the
administrator's own row offered "Edit" and "Email" only.
Pressed through 2026-12-31 on `stable-3_5_0`, all three apps, two runs,
with a throwaway second Site Administrator (note v) who also held the
manager role. Their row, seen by `admin`: "Email", "Edit User", "Disable
User", "Remove". "Email" opened its form; the windows "Edit User",
"Disable User" and, once the account was disabled, "Enable" held only the
sentence of Rule 13; "Remove" › "OK" brought that sentence in a browser
alert, the question staying open with "OK" and "Cancel" greyed and the
role still listed. Their own row, pressed by themselves: note f-a10.

<a id="fn-l"></a>
**l** — "Add User": `UserGridHandler::addUser()` → `editUser()` with no
row id → `UserDetailsForm` (`userDetailsForm.tpl`, heading
`grid.user.step1` "Step #1: Fill in User Details") including
`common/userDetails.tpl`: `user.givenName` (required, site primary locale,
`FormValidatorLocale`), `user.familyName`, `user.preferredPublicName`,
`user.username` (maxlength 32, `common.suggest` "Suggest" button, help
`user.register.usernameRestriction`, checks
`user.profile.form.usernameRequired`, `user.register.form.usernameExists`,
`FormValidatorUsername` → `user.register.form.usernameAlphaNumeric`),
email (`user.register.form.emailExists`), `user.password` /
`user.repeatPassword` (maxlength 32; `passwordLengthRestriction` with the
site `minPasswordLength`, `passwordsDoNotMatch`),
`grid.user.generatePassword` / `…Description`,
`grid.user.mustChangePassword` "Change Password" / `…Description`
(initData sets `mustChangePassword` true for a new user),
`common.country`, `grid.user.notifyUser` / `…Description`, and the "More
User Details" block (`grid.user.moreDetails`: `user.url`, `user.phone`,
`user.workingLanguages` when the site has more than one locale,
`user.interests`, `user.affiliation`, `user.biography`,
`common.mailingAddress`, `user.signature`). "OK" (`updateUser()`) creates
the user (`Repo::user()->add()`) and returns `UserRoleForm`
(`grid.user.step2`; `grid.user.userRoles` boxes for every group of the
context, `grid.user.userRoles.masthead` "Appear on Masthead" boxes all
ticked; submit "Save"; `manager.users.roleRequired` when none ticked);
`updateUserRoles()` → `saveUserGroupAssignments()` assigns and sets
masthead directly (`assignUserToGroup`,
`updateActiveUserUserGroupMasthead`). "Suggest":
`UserFormHandler::generateUsername()` → `api.user.UserApiHandler`
`suggestUsername` (GRID-003) → `Validation::suggestUsername()` (initial +
family name, ASCII, lower case, `[^a-zA-Z0-9_-]` stripped, numeric suffix
while taken). "Generate Password":
`UserDetailsFormHandler::setGenerateRandom()` fills the password boxes
with `********`, disables them, and checks and disables `sendNotify`;
`UserDetailsForm::execute()` then uses `Validation::generatePassword()`
and forces the welcome email. Live-probed 2026-09-25 (Rules 21–23; Fields,
"Add User" and "Edit User"), all three apps: every refusal of the Fields
table as quoted, an empty "Given Name" with no request sent, a malformed
"Email" with "Please enter a valid email address."; a 33-character
username kept 32. "Suggest" gave "nova" for a given name alone,
"nquinn-obrien" for Quinn / Quinn-O'Brien and "admin1" for Al / Dmin, and
with no name left the box empty and said nothing. "More User Details"
opened the eight fields and then read "Less User Details". Step 2 opened
with every masthead box ticked and changeable, the reviewer roles'
included. "Generate Password" filled the boxes with "********" and ticked
and locked "Notify User" (unticked: note f-a16). "Change Password" left
ticked sent the first sign-in to "Change Password" / "You must choose a
new password before you can log in to this site."; unticked, the new user
landed on the journal's home page. "Cancel" closed the window, typed text
and all, with no question; the window's "Close" asked "The data on this
form has changed. Do you wish to continue without saving?"; leaving the
page raised the browser's leave question. Test run 2026-09-26 (Fields
"Homepage URL"; scenario 7), all three apps: with example in "Homepage
URL", "OK" showed "Please enter a valid URL." under it and sent no
request, and none of the taken username, taken email and short password
refusals appeared; with the box emptied, the next "OK" sent one
`…/user-grid/update-user` request and brought the three in one notice.
Live-probed 2026-09-28 (Rule 21), all three apps, two runs each: a family
name typed on "Edit User" and the window's "Close" pressed brought the
same question; accepted, the window closed and the row, before and after
a reload, kept the old family name.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: every
refusal of the table on both windows; both password boxes kept 32
characters of a longer password, and the Login page's box, which stops
there too, signed the user in. On a journal in French on a site in
English, "Add User" opened on the French boxes, the English given name
under them once the cursor was in the box; French alone was sent and
refused with "A given name is required. (English)", English alone was
refused under the box with nothing sent. "Username", all three apps, two runs: 33
characters typed or put in at once kept 32. A capital letter, a space
inside, a full stop and two hyphens in a row were each sent and refused
with `user.register.form.usernameAlphaNumeric` at the top right, step 1
still open and no account made; a space at the end was dropped and the
account made. The line above the box, "The username must contain only
lowercase letters, numbers, and hyphens/underscores.", does not name the
rule on hyphens. Code: `FormValidatorUsername` takes
`/^[a-z0-9]+([\-_][a-z0-9]+)*$/`, which refuses any two of hyphen and
underscore in a row (only the hyphens were driven). A long "Suggest": note
f-a27. A site whose own language is not
English was not driven, nor this journal's "Edit User". Ways out of the
windows: note td27. The masthead boxes: note f-a28.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-25 (Rule 22), all three apps: "Step #2: Add
User Roles to Nova" for a given name only, "…to Quinn Kfullname" for a
full name. "Save" with a role ticked closed the window and the grid listed
the user with the role, on the same page and after a reload, with
"Invitations (0)" on Users & Roles and nothing in the mail catcher but the
welcome email when asked for. Closed at step 2 unsaved, Nova (nova53) was
not listed, even after "Search"; with "Include users with no roles in this
journal." ticked she was, with an empty "Roles" cell. "Add User" with the
same username was refused with "The selected username is already in use by
another user."

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-31 on `stable-3_5_0` (Fields "Email"), all
three apps: the label reads "Email address", with the required mark, under
the heading "Contact", and so does the grid's column. It read "Email" on
the development line on 2026-09-25: lib/pkp's `common.po` defines the key
`user.email` as "Email address" and `user.po` as "Email", and the install
decides. A taken address was refused both days with "The selected email
address is already in use by another user."

<a id="fn-m"></a>
**m** — "Edit User": `UserGridHandler::editUser()` with a row id →
`UserDetailsForm` (heading `grid.user.userDetails` "User Details",
username as text, password optional with `user.profile.leavePasswordBlank`
+ length hint; `send notify` hidden) plus `user.gossip` "Editorial Notes"
when `Repo::user()->canCurrentUserGossip()` (never on one's own account;
on screen only for an account holding a reviewer role), plus the role and
masthead boxes (a reviewer group's masthead box disabled). For a manager
with `ADMINISTRATION_PARTIAL` the form is reduced to the roles
(`applyUserGroupUpdateOnly()`), a case only the administrator's grid could
show and the administrator is always `FULL`. `updateUser()` saves, adds
`notification.editedUser` "User edited.";
`UserForm::saveUserGroupAssignments()` ends unticked active groups
(`Repo::userGroup()->endAssignments()`) and assigns ticked new ones, no
mailable; a new password on another user's account calls
`invalidateOtherSessions()`. Live-probed 2026-09-25 (Rule 24; Fields), all
three apps: "Edit User" headed "User Details", the username as text, the
current roles ticked. "Editorial Notes" was absent for an author and
present for a reviewer (OJS, OMP), under "Record notes about this reviewer
that you would like to make visible to other administrators, managers and
all editors. Notes will be visible for future review assignments."; the
reviewer roles' masthead boxes (OJS "Reviewer", OMP "Internal Reviewer"
and "External Reviewer") ticked and locked on every account. "OK" showed
"User edited."; a role ticked was granted with today's start date, one
unticked ended with today's end date and "User Removed From Role", with no
email; every role unticked was refused. Both password boxes left empty
kept the old password; a new password ended the user's open session and
replaced the old one. Live-probed 2026-09-28 (Rule 24; Fields "Change
Password"), all three apps, two runs each, four saves per run (unchanged,
"Reader" ticked, "Change Password" ticked, unchanged again): every "OK"
closed the window and showed "User edited." as a toast at the top right
0.9–1.7 s after the click, once the grid's `update-user` POST had
answered 200; a reload removed it. The box (`mustChangePassword`, labelled
"Change Password") opened unticked on an account never flagged; ticked
and saved, it read unticked when reopened, before and after a reload,
while the account's next sign-in went to `{journal}/login/changePassword/{username}`,
headed "Change Password". "OK" pressed on it again with nothing changed
cleared the flag: the next sign-in landed on My Submissions. This is the
defect *Login & sessions* records as its A10 (`UserDetailsForm::initData()`
sets the flag only for a new user, `execute()` writes the posted value).

<a id="fn-b"></a>
**b** — List: `UserAccessManager.vue` (heading `grid.user.currentUsers`
"Current Users" with `userAccessPagination.itemCount`), columns from
`useUserAccessManagerConfig::getColumns()`: `userAccess.tableHeader.name`
"Name", `about.contact.email` "Email", `user.roles` "Roles",
`userAccess.tableHeader.startDate` "Start Date", `user.affiliation`
"Affiliation", `common.moreActions` "More Actions" (screen-reader only).
Data: `GET api/v1/users` (`PKPUserController::getMany()`, API-047) with
`status=all`, `includePermissions`, `searchPhrase`, `count`/`offset`, no
`orderBy` so the default `id` ascending; filtered to the context by
`filterByContextIds()` (any assignment, ended ones included under
`status=all`). Roles per row: `Repo::user()->preloadGroups()` (every
assignment in the context, with `dateEnd`). Live-probed 2026-09-25 (Rules
2, 4; Fields, the list), all three apps: one role per line; an ended role
and a role in another journal not shown; the ORCID icon for a verified and
an unverified iD alike and the red icon on a disabled account, neither
with an accessible name (A12); the Site Administrator's manager role with
an empty "Start Date" (its roles page "---"). A disabled account and
accounts whose roles here had all ended were listed, an account holding
roles only in another journal was not; rows by account age, `admin` first;
the heading counted 35, 27 and 21 on the seeded journal, press and server.
Live-probed 2026-09-30 (Fields "Roles", "Start Date"; A18), all three
apps, two runs each, on a scratch journal as its manager and as `admin`,
on the same page and after a reload; the roles below are the Section
editor role (OMP "Series editor", OPS "Moderator"). A role from today
with no end read the role and today's date; one from 2020-01-01 with no
end (OJS, OMP, Users XML import) read 2020-01-01. Roles 2020-01-01 –
2030-12-31 and 2027-06-01 – 2030-12-31 (OJS, OMP, import) left both
cells empty; beside a Reader role from 2020-01-01 the first read "Reader"
alone with 2020-01-01. A role from 2027-06-01 with no end, by import (OJS,
OMP) or by an accepted invitation's START DATE (all three), read the role
and 2027-06-01, and on a user who also held Reader from today the two
lines read "Reader" / the role and today's date / 2027-06-01. A role
2020-01-01 – 2021-06-30 left both cells empty, and those users were
listed and counted. A user given Author in a second context read only
this journal's role. The list's `GET api/v1/users` carried every
assignment with `dateStart` and `dateEnd`; the cells dropped each one
with a `dateEnd` and none for its `dateStart`. `admin`'s manager line had
an empty "Start Date", and its roles page read "---" under START DATE and
END DATE.
Live-probed 2026-12-31 on `stable-3_5_0` (Rules 2, 4; Fields, the list),
all three apps, two runs: the same; the "Name" cell read the preferred
public name of an account that has one, and the given and family names of
the others.

<a id="fn-d"></a>
**d** — `UserAccessManagerStore` `countPerPage` 25; `TablePagination.vue`
prints `common.showingXofX` "Showing <strong>{$start} to
{$finish}</strong> of {$total}" and shows `Pagination` only when
`pageCount > 1`. The appearance-and-theming spec (Rule 29) records the
fixed 25 against "Items per page". Live-probed 2026-09-25 (Rule 5), all
three apps: with 31 accounts and the journal's "Items per page" at 3, 25
rows, "Showing 1 to 25 of 31" and page buttons, page 2 "Showing 26 to 31
of 31"; with 18 accounts "Showing 1 to 18 of 18" and no buttons.

<a id="fn-p"></a>
**p** — Search: `UserAccessManagerActionSearch.vue` → `Search.vue` with
label `userAccess.search`; the phrase is emitted 250 ms after the last key
(`@keyup`, debounced) and cleared by the × button (`common.clearSearch`,
drawn while the applied phrase is not empty); `setSearchPhrase()` resets to
page 1 (pkp/ui-library#930, `e7857451`). Matching: `Collector::buildSearchFilter()` splits on whitespace,
every word `LIKE %word%` (lower-cased) against `username`, `email`, the
settings `givenName`, `familyName`, `preferredPublicName`, `affiliation`,
`biography`, `orcid`, the user's interests, or the `name` of any user
group the user has a row in (any context, ended rows included).
Live-probed 2026-09-25 (Rule 6), all three apps: the × ("Clear search
phrase") brought back the whole list; a search typed on page 2 started at
page 1. When the search runs: note td17. Each field listed matched, part of a word and any case (the reviewing
interests on OJS and OMP); "Author" also found a user whose Author role
here had ended; two words matching two accounts found neither.
Live-probed 2026-12-31 on `stable-3_5_0` (Rule 6b), two runs: every field
again, and role names in the site's other language, typed in the English
interface: "Directeur" found the Journal managers (OJS), "Gestionnaire"
the Press managers (OMP), and "editor" the Moderators (OPS), whose stored
French name is "##default.groups.name.sectionEditor##" (OPS1).

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-25 (Rule 6c), all three apps: zzqq and Enter
gave "Current Users (0)", the one line "No Items", and "Showing 0 to 0 of
0" under it.

<a id="fn-q"></a>
**q** — `UserAccessManagerCellActions.vue`: `DropdownActions` with
`button-variant="ellipsis"` and `:label="t('common.options')"` since
pkp/ui-library#1064 (`ea9304c958`, 2026-11-26, for pkp/pkp-lib#13527;
before it a key no `.po` file defined, A5, retired). Driven on the 3.5
fleet at that change's merge refs, before its merge (the kept script
`shared/playwright/checks/sync/pkp-lib-13527/walk.js`): the row buttons
were each named "Options". Items and guards:
`useUserAccessManagerConfig::getItemActions()` (notes f, g, c, i, o).
Live-probed 2026-09-25 (Rule 7): every level's menus read on every kind of
row, exactly the table's offers, in the order "Edit, Email, Login As,
Remove User, Disable User, Merge user". How the menu opens and closes:
note td16.

<a id="fn-u"></a>
**u** — The list's labels come from lib/pkp's locale files, whose `fr_CA`
has every visible one on this version (`userAccess.po`, `invitation.po`,
`grid.po`, `common.po`); the last column's heading, for screen readers
only, has no French text and reads "##common.moreActions##" (seen
2026-12-31, all three apps): "Entrez le nom d’un utilisateur ou d'une
utilisatrice, son rôle, etc." in the search box, "Utilisateurs-trices
actuels-elles" over the list. OPS `locale/fr_CA/default.po` carries
`default.groups.name.manager` and `default.groups.name.sectionEditor` with
empty `msgstr`, so a preprint server installed with French stores those
raw keys as the French role names (OJS and OMP fill them). Live-probed
2026-09-25 (Rule 25): notes td13 and td14.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-25 (Rule 25), all three apps, the seeded
journal, press and server at the French address (`/fr_CA/` in place of
`/en/`): the paging line "Résultats 1 à 25 de 35" ("… de 27", "Résultats 1
à 21 de 21") with "Page précédente 1 2 Page suivante". The labels that
read as raw keys that day have a French text since (note u). Another
editorial page opened afterwards with no language in its address stayed
French; an `/en/` address switched back.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-09-25 (Rule 25; OPS1): on the French preprint
server the manager's row read "##default.groups.name.manager##" and a
Moderator's "##default.groups.name.sectionEditor##"; the journal printed
"Directeur-trice de la revue" / "Rédacteur-trice de rubrique", the press
"Gestionnaire de la presse" / "Rédacteur/Rédactrice en chef de la série".

<a id="fn-r"></a>
**r** — `UserDetailsForm::execute()` for a new user: when
`generatePassword` or `sendNotify`, `UserCreated` (MAIL-054, template
`USER_REGISTER`, `mailable.userRegister.name` "User Created"; subject
`emails.userRegister.subject` "Journal Registration" / OMP "Press
Registration" / OPS "Server Registration"; body with
`{$recipientUsername}` and `{$password}`), sender the acting user,
reply-to the context's `contactEmail` / `contactName`. A failed send: note
td20. Live-probed 2026-09-25 (Side
effects), all three apps: with "Notify User" ticked, and again with
"Generate Password", exactly one message, From "admin admin"
<admin@mail.test>, Reply-To the journal's principal contact, subject
"Journal Registration" ("Press Registration", "Server Registration"), "You
have now been registered as a user with {journal}…" with "Username:" and
"Password:" in plain text; with neither box ticked nothing was sent (a
control email arrived alone). "User Created" is listed on Settings ›
Emails.

<a id="fn-t"></a>
**t** — "Bulk Emails": `PKPSiteBulkEmailsForm` (`enableBulkEmails`, label
`admin.settings.enableBulkEmails.label`) on Administration › Site Settings
(`templates/admin/settings.tpl`, tab `bulkEmails`);
`ManagementHandler::access()` sets `enableBulkEmails` when the context id
is in the site's list. "Minimum password length (characters)":
`PKPSiteConfigForm` `minPasswordLength`
(`admin.settings.minPasswordLength`), side tab `admin.settings` "Settings"
under "Site Setup" (note td25); the default 6 is the figure the invitation spec's
accept wizard shows on the test installs. Live-probed 2026-09-25 (Settings
bullets 1, 2), all three apps: "Bulk Emails" arrived with no journal
ticked; ticking the scratch journal added "Notify" to its tabs and
unticking removed it. "Minimum password length (characters)" read 6; saved
at 8, "Add User" and "Edit User" refused 7 characters with "The password
must be at least 8 characters." and accepted 8. Both settings were
restored.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 7), all three
apps, two runs, same result. In a window 600 px tall with the "…" 30 px
above the bottom edge, the menu opened below its button with only the top
of "Edit" in view; the page grew by 100 px, and scrolling, the menu still
open, brought all six items into view. Tab closed the menu and left the
focus on no control (the page's `body`); a second Tab went to the next
row's "…". Shift+Tab closed it with the focus on the previous row's "…";
Escape, a click elsewhere and the button again closed it with the focus on
its own "…". Code: `DropdownActions.vue` is headlessui's `Menu`, its
`MenuItems` placed `absolute` under the button with no flip.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 6a), all three
apps, two runs, same result, on a list of more than 25 users. The request
left about 250 ms after the last key and the list had changed 0.3 to 0.6 s
after it; Enter sent nothing. The × was absent before typing and until the
list had narrowed; pressing it emptied the box, showed the whole list and
kept the focus in the box. A name typed on page 2 showed page 1. On page 2
with an empty box a click in the box changed nothing; the left arrow, and
Tab into the box, each showed page 1; Tab out of it did not. Code: note p.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 8), all three
apps, two runs, as the Journal (Press, Preprint Server) Manager on a user
holding an editor role and Author. The masthead change was saved, still
there after a reload, with no "Error" window and one email, "Your journal
masthead visibility has been updated"; "Remove Role" ended the role at
once, with one email, "You have been removed from a role"; the role
proposed again and accepted stood on two rows, one ended. "View more
details" added Homepage URL, Phone, Working Languages, Reviewing
interests, Bio Statement, Mailing Address and Signature, and nothing
folded them back. Seen on 2026-12-25 too (*User invitations*, its notes c
and r). Code: `USER_ROLE_MASTHEAD_UPDATE` is in the three apps'
`registry/emailTemplates.xml`; `UserInvitationDetailsFormStep.vue`.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-31 on `stable-3_5_0` (Rules 17, 18; A25),
all three apps, two runs: the merge of an Author who had opened one
discussion and replied with a file in another. "Confirm" and the window
closed, the account left the list, and its sign-in was refused. In the
discussions list "From" (the first) and "Last Reply" (the second) read the
chosen account's username, as did the messages in both windows;
"Participants" named the editor alone. The chosen account, an Author, saw
"No Items" in the submission's discussions, and the editor's reply sent
them no email. The manager's "Edit" window offered them unticked; once
ticked, the discussion was on their list and the editor's next reply was
emailed to them. Code: `queries` has no user column; `mergeUsers()` calls
`Repo::note()->transfer()` and leaves `query_participants`.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 9a; Side
effects; A24), all three apps, two runs, on a server of the probe's own.
With the mail settings pointing at a closed port, "Send Email" closed the
"Email" window, with nothing said on that page, on the next or after a
reload; "Add User" with "Generate Password", and with "Notify User", moved
to step 2, the account listed and nothing said; on the roles page "Remove
Role" and a masthead change were saved, nothing said. No email came from
any of them. With the mail server back, one email each. With a mail server
that accepted the connection and never answered, "Send Email" stayed
greyed beside a spinner for 60 seconds in all six runs, then the window
closed. Code: `PKP\mail\Mailer::sendSymfonyMessage()` catches the
`TransportException`, writes it to the error log and returns null, so the
`catch` blocks of `UserEmailForm::execute()` and
`UserDetailsForm::execute()` that would show `email.compose.error` never
run.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-31 on `stable-3_5_0` (Actors paragraphs;
A21), all three apps, two runs. (1) On a second Site Administrator's row
(made as in note v) the Site Administrator was offered "Edit", "Email",
"Login As", "Remove User", "Disable User" and "Merge user". "Login As" ›
"OK" opened a page headed "People": "Sorry, you do not have administrative
rights over this user. This may be because:", three reasons, and the link
"All Enrolled Users". (2) A manager whose manager role in a second journal
had ended was offered "Login As" and "Merge user" on an Author active in
both; "Login As" ended on the same page. In both cases "Merge user" ›
"OK" answered 200 `{"status":false}` and left "Confirm" open, its spinner
still turning 5 s later, "OK" and "Cancel" greyed and taking no click, no
page notice and no browser dialog; Escape closed it, the "Merge user"
window staying open, and the account was listed after a reload. A manager
who never held a role in the second journal was offered neither. Code:
`Repo::user()->permissionMapForManager()` does not filter ended roles,
`Validation::getAdministrationLevel()` does.

<a id="fn-td22"></a>
**td22** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 3), all three
apps, two runs. (1) The second manager's "Remove Role", pressed on a page
opened before the first manager removed the other role, was accepted and
ended the last role. (2) A user unticked their only role on their
profile's "Roles" tab and saved. In both the row stayed, counted, with
empty "Roles" and "Start Date", and its menu had no "Remove User". The
roles page opened afresh refuses a last role: "You cannot remove the role.
At least one role must be assigned to the user."

<a id="fn-td23"></a>
**td23** — Live-probed 2026-12-31 on `stable-3_5_0` (Fields "Roles"; A6),
all three apps, two runs. (1) A user with an accepted Author role from
2027-06-01 who then ticked "Author" on their own profile: "Author" on two
lines, one with that date and one with today's, beside "Reader". (2) An
editor role removed and accepted again from today: once, with today's
date. "Disable User" read "Current Roles : Reader, Author, Author" and
"Current Roles : Reader, Section editor, Section editor" (OMP "Series
editor", OPS "Moderator"). Code: `UserAccessManagerCellUserGroups.vue`
prints every assignment with no `dateEnd`, one line each.

<a id="fn-td24"></a>
**td24** — Live-probed 2026-12-31 on `stable-3_5_0` (Side effects), all
three apps, two runs, signed out. After "Disable User" both pages opened,
"Editorial Masthead" still listing the disabled Section Editor (Series
Editor, Moderator) and "Editorial History" a disabled past one. The merged
account was a Section editor (Series editor, Moderator) and a past
Editorial Board Member, the chosen one an Author: after the merge
"Editorial Masthead" listed the chosen account under the editor role and
"Editorial History" listed it as "2020 – 2021" under Editorial Board
Member; the merged name was on neither.

<a id="fn-td25"></a>
**td25** — Live-probed 2026-12-31 on `stable-3_5_0` (Settings bullet 2;
Fields "Password"), all three apps, two runs, on a server of the probe's
own: "Minimum password length (characters)" stands on the side tab
"Settings" of "Site Setup", at 6; no side tab is named "Security". Saved
at 8, "Add User" and "Edit User" refused 7 characters with "The password
must be at least 8 characters." and accepted 8; saved at 4, they refused 3
and accepted 4. The line under "Edit User"'s password boxes gave the same
number. 3 in the setting was refused with "This must be at least 4.", an
empty box with "This field is required.", letters also with "This is not a
valid integer." "password1" was accepted with nothing said. Code:
`PKPSiteConfigForm`; `UserDetailsForm` checks the length alone.

<a id="fn-td26"></a>
**td26** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 8a; A23), all
three apps, two runs, as the manager: `…/management/settings/user/999999`
and a negative number showed a page reading only "404 Not Found"; `…/user`,
`…/user/`, `…/user/0`, `…/user/abc` and `…/user/{user id}abc` answered 500
with an empty page; `…/user/{user id}.5` and `…/user/{user id}/more`
opened the user's page. Code: `ManagementHandler::editUser()` and
`UserRoleAssignmentInviteUIController::createHandle()`, note f-a23.

<a id="fn-td27"></a>
**td27** — Live-probed 2026-12-31 on `stable-3_5_0` (Rules 9b, 10, 21,
22), all three apps, two runs, on "Email", "Disable {full name}", "Add
User" (both steps) and "Edit User". "Cancel" asked nothing and the window
was empty when opened again. "Close" asked "The data on this form has
changed. Do you wish to continue without saving?" with the cursor in the
box or out of it; refused, the window kept its text; accepted, it closed.
Escape with the cursor in the box just changed closed the window with no
question, and with the cursor elsewhere asked as "Close" does. Step 2 of
"Add User" with a role ticked: "Close" and Escape asked, "Cancel" did not,
and the account was there each time, without a role.

<a id="fn-s"></a>
**s** — Scenario seeding. Every scenario runs on OJS, OMP and OPS, each
on its own scratch journal (press, preprint server) from `POST
scenarios/context` with throwaway `users[]` (names from `givenName` and
`familyName`; usernames carry the scenario's tag; password the username
twice; email `<username>@mail.test`). The context factory enrols `admin`
(password `admin`, "admin admin" on screen) as a manager of every
scratch context, with no start date. Scenarios 1 to 6 and 9 sign in as the
first `users[]` entry, `roles: ['manager']` (the Journal Manager, Press
Manager, Preprint Server Manager), whose row therefore follows `admin`'s;
scenarios 7 and 8, scenario 1's bullets on the grid and on the second
journal, and scenario 6's Site Administrator bullet sign in as `admin`; scenario 6's bullet on the Site
Administrator's row in the window is the Journal Manager's read.
Scenario 1: after the manager, Quinn Ashdown `author` with
`affiliation: 'Harbour University'` and an `orcid` iD
(`orcidIsVerified: false`), Nova Reyes `reader` with `pastRoles:
[{role: 'author'}]`, then 28 `reader` entries whose names, usernames and
addresses contain none of "harbour", "nova", "quinn", "author" and
"auteur"; for the last row's menu the window is set 600 px tall and the
last row's "…" scrolled to 30 px above its bottom (note td16). "Auteur"
opens lib/pkp's French name of the Author role on all three apps
(`default.groups.name.author`, `fr_CA`: "Auteur-e"). The second journal
takes `itemsPerPage: 5` and 6 `reader` entries, `admin` being its seventh
account.
Scenarios 2 and 3: Quinn Ashdown `author`; scenario 3 signs her in in a
second browser first. Scenario 4: a first scratch journal with Quinn
Ashdown `author` and Nova Reyes `{roles: [], pastRoles: [{role:
'reader'}]}` (her Reader role there ended today, as "Remove User" leaves
it), then this journal naming both again with `author` (the roles are
added to the existing accounts) and Lena Ortiz `author`. Scenario 5: a first
scratch journal with a `manager` of its own and Quinn Ashdown `author`,
then this journal naming Quinn with `author` and `reader`. Scenario 6: a
first scratch journal with the second Journal Manager `manager` and Lena
Ortiz `author`, then this journal naming, after its Journal Manager, Quinn
Ash `author` and `reader`, Quinn Ashdown `author`, Tom Weller `author`
with `pastRoles: [{role: 'reader'}]`, and both accounts of the first
journal again, the second Journal Manager with `manager` and Lena with
`author`; "Tidal Patterns" from `POST scenarios/submission` with Quinn Ash as
`submitter`, which gives her the Author place on its Participants panel;
Quinn Ash signed in in a second browser, the second Journal Manager
and `admin` in a third and a fourth. Scenario 7: Lena Ortiz
`author`; Rosa's address is `rosa-<tag>@mail.test`, and "Suggest"
answers `rdelgado` with a number on every run after the first; the second
journal takes `context: {primaryLocale: 'fr_CA', supportedLocales:
['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en']}` and a `name` in
both; Ines's username is `ines<tag>`, the address
`ines<tag>@mail.test`. Scenario 8: Lena Ortiz `author`, and on OJS and OMP Rui Tanaka `externalReviewer`;
a preprint server has no reviewer role. Scenario 9: after the manager,
Quinn Ash `author`, `sectionEditor` and (OJS, OMP) `externalReviewer`,
Quinn Ashdown `author`, Rui Tanaka `sectionEditor`, Lena Ortiz `author`;
"Tidal Patterns" with Quinn Ash as `submitter`, Rui in `participants[]`,
the two discussions in `tasks[]` (each with both as `participants`) and
(OJS, OMP) `files: [{file: 'article.pdf'}]`; "Coastal Drift" with Lena as
`submitter` and Quinn Ash in `participants[]` as `sectionEditor`; "Reef
Survey" with Lena as `submitter`, `decisions: ['sendExternalReview']` and
Quinn Ash a `completed` reviewer of its round. No key makes a reply, and a
seeded decision is not Quinn Ash's, so before the scenario Quinn Ash signs
in, answers "Data availability" with the file and records "Decline
Submission" on "Coastal Drift", as the kept script
`lines/stable-3_5_0/shared/playwright/checks/U53-stable-3_5_0/K3/k3.js`
(part `moves`) does. "Bulk Emails" and "Minimum
password length (characters)" stay at the test install's values (no
journal ticked, 6). The mail catcher is Mailpit at `MAILPIT_URL`,
scoped by recipient address. Live-probed 2026-09-25: each scratch
journal's list showed its throwaway accounts and "admin admin" with the
manager role and an empty "Start Date".

<a id="fn-f-a1"></a>
**f-a1** — Code read 2026-09-25: the Vue menu offers
`USER_ACCESS_DISABLE_USER` on every row but the acting user's
(`useUserAccessManagerConfig::getItemActions()`), unlike
`USER_ACCESS_LOGIN_AS` and `USER_ACCESS_MERGE_USER`, which wait on
`canLoginAs` / `canMergeUsers`; `UserGridHandler::editDisableUser()`
refuses unless `getAdministrationLevel()` is `FULL` (note n). Live-probed
2026-09-25 and 2026-12-31: note td8; the older grid: note td11. There
`UserGridRow` puts the check on "Login As" and "Merge User" alone.
Issue report: [pkp-e2e#455](https://github.com/pkp/e2e/issues/455) ([docs/issues/U53-A1-A2-user-menu-offers-refused-actions.md](../../../../docs/issues/U53-A1-A2-user-menu-offers-refused-actions.md)).

<a id="fn-f-a2"></a>
**f-a2** — Code read 2026-09-25: note td9. The remove guard is only
`user.groups.find(g => g.dateEnd === null)` and not-own-row. Live-probed
2026-09-25 and 2026-12-31: note td9.
Issue report: [pkp-e2e#455](https://github.com/pkp/e2e/issues/455) ([docs/issues/U53-A1-A2-user-menu-offers-refused-actions.md](../../../../docs/issues/U53-A1-A2-user-menu-offers-refused-actions.md)).

<a id="fn-f-a3"></a>
**f-a3** — Seen 2026-09-23 (journal-identity claim check K4-3); a reviewer
who unticked their own role on the profile likewise stayed with an empty
roles column (user-profile spec, 2026-09-04). Mechanism: note c.
Live-probed 2026-09-25, all three apps: notes c and i; after "Remove" on
the Settings wizard's grid the row stayed with an empty "Roles" cell,
after a reload too.

<a id="fn-f-a4"></a>
**f-a4** — `userAccess.search` exists only in lib/pkp's `userAccess.po`
("Enter a user's name, role (e.g Journal editor), or affiliation"); no app
overrides it. OMP's editor group is `default.groups.name.editor` "Press
editor"; OPS installs no editor group. Live-probed 2026-09-25: the same
text on all three apps; the press's roles include "Press editor", the
preprint server's no editor.
Issue report: [pkp-e2e#458](https://github.com/pkp/e2e/issues/458) ([docs/issues/U53-A4-user-search-example-journal-role.md](../../../../docs/issues/U53-A4-user-search-example-journal-role.md)).

<a id="fn-f-a6"></a>
**f-a6** — Live-probed 2026-09-25, all three apps: a throwaway Author
whose Reader role here had ended; the list's "Roles" read "Author", the
Disable window "Current Roles : Reader, Author"; a user with no ended role
read "Current Roles : Author, Section editor". Code: `disableUser()` joins
`user.groups.map(g => g.name)`, every assignment in the context
(`preloadGroups()`), without the `dateEnd` filter the "Roles" cell uses;
`user.disabledModal.description` is "Current Roles : {$roles}".
Issue report: [pkp-e2e#453](https://github.com/pkp/e2e/issues/453) ([docs/issues/U53-A6-disable-window-lists-ended-roles.md](../../../../docs/issues/U53-A6-disable-window-lists-ended-roles.md)).

<a id="fn-f-a7"></a>
**f-a7** — Code: note h. Live-probed 2026-09-25: note td6. Live-probed
2026-12-31 on `stable-3_5_0`, all three apps, two runs: the same, and on
the Settings wizard's grid the box, its note, the reason carried over and
the Login page's sentence were the same under the titles "Disable User"
and "Enable".
Issue report: [pkp-e2e#454](https://github.com/pkp/e2e/issues/454) ([docs/issues/U53-A7-enabling-reason-kept-as-disabling-reason.md](../../../../docs/issues/U53-A7-enabling-reason-kept-as-disabling-reason.md)).

<a id="fn-f-a8"></a>
**f-a8** — Code read 2026-09-25: `UserGridHandler::removeUser()` writes
`date_end` directly and sends no mailable, while the roles page's "Remove
Role" (`PUT users/{id}/endRole/{group}`, `PKPUserController::endRole()`)
sends `UserRoleEndNotify` (MAIL-056, the invitation spec's side effects).
Live-probed 2026-09-25, all three apps: after "Remove User" the
mail catcher held nothing for the user but a control email sent
afterwards; "Remove Role" on the roles page sent "You have been removed
from a role" (note e).


<a id="fn-f-a9"></a>
**f-a9** — Live-probed 2026-09-25: note td10. Mechanism: note j.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: before
the merge a new submission to the section was assigned to the merged
account; the next one after it was assigned to nobody. On OJS and OMP it
stood under "Needs editor (1)", its row reading "Assign Editor"; OPS has
no such view, and it stood in "Active submissions". Ticking the chosen
account in the section's "Edit" window assigned them the one after. A
category's editor was dropped the same way.
Issue report: [pkp-e2e#449](https://github.com/pkp/e2e/issues/449) ([docs/issues/U53-A9-merge-drops-section-editor-assignments.md](../../../../docs/issues/U53-A9-merge-drops-section-editor-assignments.md)).

<a id="fn-f-a10"></a>
**f-a10** — Code: note k. Live-probed 2026-09-25: note td11. The Vue list
guards every action but "Edit" and "Email" with not-own-row. Pressed
through 2026-12-31 on `stable-3_5_0`, all three apps, two runs, by a
throwaway second Site Administrator: "Disable User" › "OK" disabled the
account at once; a browser alert read "The current role does not have
access to this operation."; the next page was the Login page, and signing
in answered "Your account has been disabled for the following reason: …"
with the reason typed. The other administrator's "Enable" (this grid) and
"Enable User" (Users & Roles) both opened the refusal of
`getAdministrationLevel()` (note n). "Remove" › "OK" ended their roles in
the journal and left them signed in.

<a id="fn-f-a12"></a>
**f-a12** — Live-probed 2026-09-25, all three apps: in the list's
accessibility tree a disabled account's and an ORCID holder's "Name" cell
read the name, then an image with no name. The icons
(`UserAccessManagerCellName.vue`, note g) carry no `aria-label` and no
`aria-hidden`.
Issue report: [pkp-e2e#452](https://github.com/pkp/e2e/issues/452) ([docs/issues/U53-A12-users-list-status-icons-unnamed.md](../../../../docs/issues/U53-A12-users-list-status-icons-unnamed.md)).

<a id="fn-f-a16"></a>
**f-a16** — Live-probed 2026-09-25, all three apps: after "Generate
Password" was ticked and then unticked, the password boxes were empty and
open, "Notify User" disabled and unticked. Code:
`UserDetailsFormHandler::setGenerateRandom()` unticks with
`.attr('disabled', '')`, which leaves the `disabled` attribute in place.
Issue report: [pkp-e2e#451](https://github.com/pkp/e2e/issues/451) ([docs/issues/U53-A16-add-user-notify-stays-greyed.md](../../../../docs/issues/U53-A16-add-user-notify-stays-greyed.md)).

<a id="fn-f-a17"></a>
**f-a17** — Test run 2026-09-26 (Rule 24; scenario 8), OJS and OPS: after
"Edit User" moved a throwaway Author to Reader, "User edited." showed and
the grid refreshed; the row's "Roles" cell read "Author, Reader" (or
"Reader, Author") on every read over the next 10 seconds, and "Reader"
after a reload of the tab. The save sent only the Reader role and
answered success. On OPS a reload made right after "User edited." still
read both roles for 10 seconds; the suites reload until the row reads
"Reader". OMP's suite reads the row only after a reload, where it read
"Reader"; the grid is lib/pkp's in all three apps. Code: the grid's
"Roles" column (`UserGridHandler`, column `roles`) lists assignments
through `UserUserGroup::scopeWithActiveAndActiveInFuture`, which keeps a
role whose `date_end >= now` at one-second precision, while
`Repo::userGroup()->endAssignments()` stamps `date_end` with the save's
own second, so the refresh after "OK", or a reload within that second,
still lists the ended role; the Users & Roles list's `withActive`
compares with `>` and does not.
Re-walked 2026-11-17 by the issue report's script (OJS, OMP, OPS on
`main` and `stable-3_5_0`, PKP's default test dataset, `admin`): the
refreshed row listed the removed role whenever the grid's `fetch-row`
answered in the second `endAssignments()` stamped as the role's
`date_end` (`UserUserGroup::scopeWithActiveAndActiveInFuture()` keeps a
`date_end >=` now), and read "Reader" when it came a second later; the
report's guard test fails 3 of 3 on `main` and passes with the fix.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: 72
saves, 36 by "Edit User" and 36 by "Remove", half of them with the refresh
held back 1.6 s. The ended role stayed listed in all 24 where the refresh
came in the second stamped as `date_end` and in none of the other 48. A
new "Search" put the row right, as a reload did.
Issue report: [pkp-e2e#450](https://github.com/pkp/e2e/issues/450) ([docs/issues/U53-A13-A17-users-grid-roles-admin-empty-ended-listed.md](../../../../docs/issues/U53-A13-A17-users-grid-roles-admin-empty-ended-listed.md)).

<a id="fn-f-a18"></a>
**f-a18** — Live-probed 2026-09-30, all three apps: the list as note b
records. "Editorial Masthead" listed the user whose role ran 2020 – 2030
under it, as "2020 –", and did not list the users whose role starts
2027-06-01; "Editorial History" listed only the 2020 – 2021 role, as
"2020 – 2021". Mechanism: note c (the cells keep the groups with no
`dateEnd`). OPS has no route to a future end date: it installs no Users
XML plugin, and the invitation takes a start date only. The invitation's
START DATE box (`type="date"`, no min or max) accepted 2027-06-01; its
email read "Starting from 2027-06-01", and the accept wizard's review
listed the role with START DATE 2027-06-01 and END DATE "---".

<a id="fn-f-a19"></a>
**f-a19** — Live-probed 2026-09-30, all three apps, two runs each, as a
scratch journal's manager, on a user whose only role started 2027-06-01
(by an accepted invitation; on OJS and OMP also by a Users XML import):
the "Remove" dialog as in Rule 14 (OMP "Remove this user from this press?
… within this press.", OPS "…server? … within this server."); "OK" posted
to `UserGridHandler::removeUser()`, which answered 200
`{"status":false,"content":"This user does not have any roles."}`, and
the page showed `common.unknownError` as in note td9. No response of 500
or more and no page error. On the same page, after the Error's "OK" and
after a reload, the row read the role and 2027-06-01 and the menu offered
"Remove User"; the roles page listed the role with 2027-06-01, End Date
"---" and "Remove Role"; the role's database row was unchanged. Code: the
menu's guard `user.groups.find(g => g.dateEnd === null)` (note c) counts
a role not yet begun, while `removeUser()` ends only roles active now and
answers `grid.user.userNoRoles` when there are none.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs: the
same, beside a current role too. On the roles page "Remove Role" on the
later role, when it was the only one, opened the refusal and sent no
request; beside a current role its request answered 404 and the "Error"
window read "The requested resource was not found." On the Settings
wizard's grid "Edit User" showed the role's box unticked and "OK" changed
nothing; the user with that role alone had no "Remove". On the start date
the user held the role and signed in to the editorial dashboard.
The same day, OJS and OMP, two runs, on a user given Reader from
2020-01-01 and an editor role 2027-06-01 – 2030-12-31 by a Users XML
import: "Remove User" › "OK" ended Reader; the later role kept both dates
on the roles page, under "User Removed From Role", and the row had empty
"Roles" and no "Remove User". Whether that role takes effect on its start
date was not driven.
Issue report: [pkp-e2e#456](https://github.com/pkp/e2e/issues/456) ([docs/issues/U53-A19-remove-user-upcoming-role-error.md](../../../../docs/issues/U53-A19-remove-user-upcoming-role-error.md)).

<a id="fn-f-a20"></a>
**f-a20** — Live-probed 2026-09-30, OJS and OMP, two runs each, users
given by a Users XML import a role 2020-01-01 – 2030-12-31 or 2027-06-01 –
2030-12-31: the row menu read "Edit", "Email", "Login As", "Disable
User", "Merge user", with no "Remove User" (a role from today and one
from 2027-06-01, neither with an end, offered it). The roles page read
"Section editor | 2020-01-01 | 2030-12-31 | … | User Removed From Role"
(OMP "Series editor"); a user holding Reader from 2020-01-01 beside the
2020 – 2030 role had "Remove Role" on Reader and "User Removed From Role"
on the other. "Disable User" named the role under "Current Roles : " (a
window that lists every role, A6). Live-probed 2026-12-31 on
`stable-3_5_0`, OJS and OMP, two runs: the same, and on the Settings
wizard's "Users" grid the user's row offered "Remove", whose "OK" ended
the role that day; "Editorial Masthead" no longer listed them. Beside a
role with no end date: note c. Code: the menu's guard (note c); the roles
page labels any role with an end date as removed.

<a id="fn-f-a21"></a>
**f-a21** — Live-probed 2026-10-13, all three apps, two runs each: note
v. No response of 500 or more, no page error and no browser dialog: the
refusal is `UserGridHandler::mergeUsers()` answering 200
`{"status":false}` because `getAdministrationLevel()` does not give the
acting Site Administrator `ADMINISTRATION_FULL` over the old account
(note i), and the page shows nothing for that answer. Walked again
2026-10-21 for the issue report, on `stable-3_5_0` too. Live-probed
2026-12-31 on `stable-3_5_0`, the ways out and the second person who meets
it: note td21.
Issue report: [pkp-e2e#1052](https://github.com/pkp/e2e/issues/1052) ([docs/issues/U53-A21-merge-second-site-admin-hangs.md](../../../../docs/issues/U53-A21-merge-second-site-admin-hangs.md)).

<a id="fn-f-a23"></a>
**f-a23** — Live-probed 2026-12-09 (Rule 8a), OJS, OMP and OPS on
`main` (lib/pkp `ec9b4fe8c2`), two runs each, as `manager.maya` on
publicknowledge and as a scratch journal's manager. `…/en/management/settings/user`
and `…/en/management/settings/user/` answered 500 with an empty title
and body, the server log reading `PHP Warning: Undefined array key 0`
in `ManagementHandler.php`, then
`Call to undefined method PKP\core\Dispatcher::handle404()`:
`ManagementHandler::editUser()` reads `$args[0]` unchecked and answers
an empty id with `Dispatcher::handle404()`, a method no class of lib/pkp
has. This version's `ManagementHandler::editUser()` makes the same call
(lib/pkp `8b5600c3fc`) and `createHandle()` the same `get()`; driven here
2026-12-31, with 0 and `{user id}abc` too: note td26.
`…/en/management/settings/user/abc` answered 500, the log reading
`PKP\user\Repository::get(): Argument #1 ($id) must be of type int, string given`
(a `TypeError`): `UserRoleAssignmentInviteUIController::createHandle()`
passes the address's text to `Repo::user()->get()` as it stands. The
same 500s in both runs on every app, for both managers.

<a id="fn-f-a24"></a>
**f-a24** — Live-probed 2026-12-31 on `stable-3_5_0`: note td20, which has
the code.

<a id="fn-f-a25"></a>
**f-a25** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps:
note td19. `Repo::user()->mergeUsers()` moves the messages
(`Repo::note()->transfer()`) and never the rows of `query_participants`,
whose foreign key deletes them with the merged account: its row was gone
and none was added. Its notifications do move: the chosen account's
"Tasks" listed "{editor} started a discussion: …", which opened the
submission, where the discussion was not listed. Seen 2026-10-02 too, on a
preprint server of `stable-3_5_0`.

<a id="fn-f-a26"></a>
**f-a26** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 11; Actors row
3), all three apps, two runs, as the Site Administrator and every
manager-level role: "Email" on a disabled account's row sent `GET
{journal}/$$$call$$$/grid/settings/user/user-grid/edit-email?rowId={user
id}`, which answered 500; the "Error" window (`common.unknownError`) stood
over the "Email" window, which had no form. Code:
`UserEmailForm` reads the account with
`Repo::user()->get($this->userId)`, which leaves disabled accounts out,
and uses the answer unchecked.

<a id="fn-f-a27"></a>
**f-a27** — Live-probed 2026-12-31 on `stable-3_5_0` (Fields "Username"),
all three apps, two runs: with family names of 32 and 39 letters
"Suggest" filled the box with 33 and 40 characters; "OK", pressed twice,
sent no request and showed "Please enter no more than 32 characters."
under the box. A family name of 31 letters gave 32 characters, accepted.
Code: `Validation::suggestUsername()` sets no length limit, and the box's
`maxlength` stops typed text only.

<a id="fn-f-a28"></a>
**f-a28** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 22; Fields
"Appear on Masthead"), two runs, the reviewer half on OJS ("Reviewer") and
OMP ("Internal Reviewer", "External Reviewer"), the rest on all three
apps. At step 2 the reviewer role's masthead box was unticked beside its
ticked "User Roles" box; the role was stored as appearing, and "Edit User"
showed the box ticked and locked. "Author" with its box unticked read
"Does not appear on the masthead" on the roles page. A box unticked for a
role not ticked read ticked again on "Edit User". Code:
`UserForm::saveUserGroupAssignments()` stores every reviewer group's
masthead as shown, whatever was posted.

<a id="fn-f-a29"></a>
**f-a29** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 6a), all three
apps, two runs: a name dragged into the box with the mouse stood there,
the list and the heading's count unchanged and no ×; any key pressed in
the box then ran the search, Shift alone included. Text entered with no
key event did the same. The browser menu's "Paste" was not driven. Code:
`Search.vue` listens to `@keyup` only (note p).

<a id="fn-f-a30"></a>
**f-a30** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 17), all three
apps, two runs, with the Section editor role (OMP "Series editor", OPS
"Moderator"): current on the merged account, 2020-01-01 – 2021-06-30 on
the chosen one. After the merge the chosen account's roles page showed
that role once, "2020-01-01", "2021-06-30", "User Removed From Role", and
the list named "Author" alone. The same the other way round kept the
current role. Code: `Repo::user()->mergeUsers()` skips a role when the
chosen account has any `user_user_groups` row for it, ended or not (note
j).

<a id="fn-f-a31"></a>
**f-a31** — Live-probed 2026-12-31 on `stable-3_5_0` (Rule 23), all three
apps, two runs, the refusal used being a taken username. After it the
password boxes were open, holding the stars, and "Generate Password" still
ticked; a password typed over them and "OK" created the account. The
welcome email carried a random password, and the typed one was refused on
the Login page. Code: `UserDetailsForm::execute()` uses
`Validation::generatePassword()` whenever the box is ticked (note l).

<a id="fn-f-a32"></a>
**f-a32** — Live-probed 2026-12-31 on `stable-3_5_0` (Actors rows 1, 2),
all three apps, two runs, as an administrator who never had a role there
and as one whose role had ended: note td1. On OMP and OPS "Edit" on a
plain user's row ended at
`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`;
on OJS it opened `management/settings/user/{id}` with no dialog. Code:
"Edit" goes to the `settings` op, which the OMP and OPS `SettingsHandler`
grant to `ROLE_ID_MANAGER` alone, the `access` op being the only one they
give `ROLE_ID_SITE_ADMIN` (note a).

<a id="fn-f-ops1"></a>
**f-ops1** — Seen 2026-09-04 (user-profile claim check K2), OPS French
interface; the same raw moderator key shows on the preprint server's
French "Editorial Masthead" (2026-09-24). Mechanism: note u; driven by
td14. Live-probed 2026-09-25: note td14.
Issue report: [pkp-e2e#360](https://github.com/pkp/e2e/issues/360) ([docs/issues/U57-A8-french-default-texts-stored-as-codes.md](../../../../docs/issues/U57-A8-french-default-texts-stored-as-codes.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Users & Roles page container (tabs) | Settings › Users & Roles (`{journal}/management/settings/access`) | VUE-013 |
| "Current Users" list | Settings › Users & Roles › "Users" | VUE-051 |
| Search users | the list's search box | AFFM-102 |
| Row "Edit" (to the invitation wizard) | row menu › "Edit" (`management/settings/user/{id}`) | AFFM-103 |
| Row "Email" | row menu › "Email" (legacy modal, `UserGridHandler` `edit-email`) | AFFM-104 |
| Row "Login As" | row menu › "Login As" (owned by the login-and-sessions spec) | AFFM-105 |
| Row "Remove User" | row menu › "Remove User" (`remove-user`) | AFFM-106 |
| Row "Disable User" / "Enable User" | row menu (`edit-disable-user`) | AFFM-107 |
| Row "Merge user" | row menu (`merge-users`) | AFFM-108 |
| Settings wizard "Users" grid, "Add User" | Administration › Hosted Journals › row › "Settings wizard" › "Users" | AFFM-203 |
| Settings wizard grid search and paging | same | AFFM-204 |
| Settings wizard row "Email" | same, row arrow | AFFM-205 |
| Settings wizard row "Edit User" | same, row arrow | AFFM-206 |
| Settings wizard row "Disable User" / "Enable" | same, row arrow | AFFM-207 |
| Settings wizard row "Remove" | same, row arrow | AFFM-208 |
| Settings wizard row "Merge User" (and the Vue list's merge window) | same, row arrow | AFFM-210 |
| Username suggestion ("Suggest") | "Add User" step 1 (`api.user.UserApiHandler` `suggestUsername`) | GRID-003 |
| Users grid handler (legacy ops) | `$$$call$$$/grid/settings/user/user-grid/*` | GRID-050 |
| Users API (list; reviewers and report sub-ops cited by the reviewer-assignment and statistics features; `endRole` / `masthead` used by the invitation wizard) | `{journal}/api/v1/users` | API-047 |
| Welcome email ("User Created") | "Add User" with "Notify User" or "Generate Password" | MAIL-054 |
| Role-ended email (sent from the invitation wizard's "Remove Role") | cited: the invitation spec's side effects | MAIL-056 |
| Masthead-change email (sent from the invitation wizard) | cited: the invitation spec's side effects | MAIL-057 |

Unlinked candidates recorded in `docs/tracking/UNASSIGNED.md` (item 34):
`ContextGridHandler::users()` (the Vue list as a Hosted Journals grid
fragment, called by nothing) and the direct `management/access` page
operation (same page, no link).

## Reference — code anchors

- **Page and gate**: `lib/pkp/pages/management/ManagementHandler.php`
  (`settings()`, `access()`, `editUser()`, `authorize()`); each app's
  `pages/management/SettingsHandler.php` (role assignments);
  `lib/pkp/classes/security/authorization/CanAccessSettingsPolicy.php`;
  `lib/pkp/templates/management/access.tpl`, `accessUsers.tpl`;
  `lib/pkp/classes/template/PKPTemplateManager.php` (side menu).
- **Vue list**: `lib/ui-library/src/components/Container/AccessPage.vue`;
  `lib/ui-library/src/managers/UserAccessManager/` (`UserAccessManager.vue`,
  `UserAccessManagerStore.js`, `useUserAccessManagerConfig.js`,
  `useUserAccessManagerActions.js`, `UserAccessManagerCell*.vue`,
  `UserAccessManagerActionSearch.vue`); `components/Search/Search.vue`;
  `components/Table/TablePagination.vue`;
  `components/DropdownActions/DropdownActions.vue`; `composables/useLegacyGridUrl.js`;
  `stores/modalStore.js` (`openDialogNetworkError`).
- **API and data**: `lib/pkp/api/v1/users/PKPUserController.php`;
  `lib/pkp/classes/user/Collector.php` (`buildUserGroupFilter`,
  `buildSearchFilter`); `lib/pkp/classes/user/Repository.php`
  (`permissionMapForManager`, `preloadGroups`, `mergeUsers`,
  `canCurrentUserGossip`); `lib/pkp/classes/user/maps/Schema.php`;
  `lib/pkp/classes/security/Validation.php` (`getAdministrationLevel`,
  `suggestUsername`).
- **Legacy grid and forms**:
  `lib/pkp/controllers/grid/settings/user/UserGridHandler.php`,
  `UserGridRow.php`, `form/UserDetailsForm.php`, `form/UserForm.php`,
  `form/UserRoleForm.php`, `form/UserDisableForm.php`,
  `form/UserEmailForm.php`; templates
  `lib/pkp/templates/controllers/grid/settings/user/form/*.tpl`,
  `userGridFilter.tpl`, `lib/pkp/templates/common/userDetails.tpl`;
  `lib/pkp/js/controllers/grid/users/UserGridHandler.js`,
  `js/controllers/grid/settings/user/form/UserDetailsFormHandler.js`,
  `js/controllers/form/UserFormHandler.js`;
  `lib/pkp/controllers/api/user/UserApiHandler.php`.
- **Administration surface**: `lib/pkp/pages/admin/AdminHandler.php`
  (`wizard()`), `lib/pkp/templates/admin/contextSettings.tpl`,
  `lib/pkp/controllers/grid/admin/context/ContextGridRow.php`,
  `ContextGridHandler.php` (`users()`).
- **Mail**: `lib/pkp/classes/mail/Mailer.php`,
  `lib/pkp/classes/mail/mailables/UserCreated.php`,
  `UserRoleEndNotify.php`, `UserRoleMastheadUpdateNotify.php`; each app's
  `registry/emailTemplates.xml` and `locale/en/emails.po`
  (`emails.userRegister.*`).
- **Locale**: lib/pkp `locale/en/userAccess.po`, `grid.po`, `user.po`,
  `common.po`; each app's `locale/en/manager.po`
  (`manager.people.confirmRemove`) and `locale/en/locale.po`
  (`user.noRoles.selectUsersWithoutRoles`); OPS `locale/fr_CA/default.po`.
