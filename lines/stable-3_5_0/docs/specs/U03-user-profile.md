---
name: user-profile
status: verified
---

# User profile

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

This spec is about a person looking after their own account. Every signed-in
user, from a Reader to the Site Administrator, has one Profile page with
seven tabs: **Identity** (names, display name, avatar initials), **Contact**
(email address, affiliation, phone, address, country, working languages),
**Roles** (the journal roles a user may give themselves or give up),
**Public** (profile image, bio statement, homepage), **Password**,
**Notifications** (which events reach them, and which by email) and **API
Key** (a token for external applications). The page is the same on a journal,
a press and a preprint server; what differs is which self-service roles a
context offers. The Notifications tab is described here only as a screen; what
each toggle does belongs to
[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md). The
ORCID controls on the Identity tab belong to
[ORCID integration](U04-orcid-integration.md).

## Actors & permissions

"The account holder" is the signed-in user whose profile the page shows: the
Profile page always shows the current session's own account, and no address
opens someone else's. Staff who need to change another person's account do so
from Users & Roles, which belongs to *Users management*. While impersonating
(see [Login & sessions](U01-login-and-sessions.md#who-may-impersonate)) the
Profile page is the impersonated user's, and every change made there is that
user's.

| Action | Who may, and when |
|--------|--------------------|
| **Open the Profile page** | • Any signed-in user, whatever their roles, including a user with no role anywhere and the Site Administrator (Rule 1)<br>• Signed out, the profile address shows the Login page and continues to the profile after sign-in (the *Login & sessions* interrupted-visit rule) <sup>a</sup> |
| **Edit Identity, Contact, Public, Password, Notifications** | • The account holder, for their own account only (Rules 4–11) <sup>a</sup> |
| **Request an email-address change** | • The account holder, while no other change of theirs is pending (Rule 6) <sup>d</sup> |
| **Confirm or reject an email-address change** | • Whoever opens the emailed link, signed in or not; the link alone decides, and a signed-out visitor is asked to sign in only afterwards (Rules 6c–6d). In a browser signed in as another account, "confirm" still switches the requesting account's address and "reject" still discards its request; that other account lands on its own Contact tab with no message ⚠ [A21](#a21) <sup>d</sup> |
| **Take or give up a role on the Roles tab** | • Any signed-in user, from a Reader to the Site Administrator, sees the same boxes: the roles a journal marks as open to self-registration, in journals that accept registrations (Rule 8). A role without a box on this tab can be neither taken nor dropped here, and a box that is there ends the role whoever granted it ⚠ [A6](#a6) <sup>e</sup> |
| **Create or delete an API key** | • The account holder, when the installation has an API secret configured (Rule 12d) <sup>h</sup> |

## Fields & validation

Every tab carries the sentence "Your data is stored in accordance with our
privacy statement." (the link opens the journal's Privacy Statement page in a
new tab, and an error page where there is no statement to show, Rule 14
[A14](#a14)). It sits below the tab's fields: on Identity, Contact, Roles,
Public and Notifications above the legend and "Save", on Password above
"Cancel" and "Save", and last on API Key, under its button. Every tab except
Password and API Key also carries the legend "Required fields are marked with
an asterisk: *". Every tab has a "Save" button (the API Key tab has its own
button instead); only the Password tab also has a "Cancel" link (Rule 10c).
<sup>j</sup>

Fields marked *multilingual* show one box per language the journal accepts on
its forms (on the site-level profile of Rule 3, one per language the site
itself has), the primary language first. Identity also has a box for the
site's primary language when the journal does not accept that language on its
forms; Contact does not. A second language's box sits in a small pop-up panel,
named for that language, that opens when the first box is focused (clicked
into, or reached with the Tab key). The panel lies over the boxes below it
(the one of "Signature" covers "Phone" and "Affiliation") and closes when the
user clicks elsewhere. On a journal with one form language there is one box.
Fields marked *rich text* are tall boxes with a formatting toolbar (bold,
italic, link and the like) above them. <sup>c</sup> <sup>j</sup>

A field the browser can check itself (a required box left empty, an email
address with no "@", a web address with no "http://") is refused before
anything is sent, with the sentence directly under the box. What the
browser lets through the server may still refuse, with a sentence of its
own (the tables below give each; Rule 2b says where it shows). <sup>j</sup>

**Identity tab:**

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Username" | — | Shown as plain text, never editable <sup>c</sup> |
| "Given Name" (multilingual) | yes, in the journal's primary language and in the site's (one box when they are the same) | Empty in the journal's primary language: "This field is required." under the box, and nothing is sent. Empty in the site's, where that is another language, or filled with spaces only: refused by the server with "A given name is required. (English)", the site's primary language in brackets. Until both are filled nothing on this tab can be saved, initials included. Up to 255 characters; longer input is cut there <sup>c</sup> |
| "Family Name" (multilingual) | no | A family name in a language whose given name is empty is refused: "You have added a family name for a language that is missing the given name. Please add a given name for this language." <sup>c</sup> |
| "Preferred Public Name" (multilingual) | no | Free text under the hint "Please provide the full name as the author should be identified on the published work. Example: Dr. Alan P. Mwandenga". When set, it replaces the given-plus-family name where the user's name is listed, in the language it was typed in (Rule 4); a new submission's first contributor does not inherit it ⚠ [A13](#a13) <sup>c</sup> |
| "Preferred Avatar Initials" | no | At most two characters (a third is not accepted), turned into capitals as they are typed, under the hint "Enter the two letters you’d like to use as your avatar. These initials will be displayed to represent you." (Rule 5) <sup>c</sup> |
| ORCID block | — | Present only on a journal-level profile with ORCID enabled; owned by [ORCID integration](U04-orcid-integration.md) |

**Contact tab:**

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Email address" | yes | • No "@", or a space in it: "Please enter a valid email address." under the box, and nothing is sent<br>• Two dots together, or a dot right before the "@" ("name..name@example.org", "name.@example.org"): sent, and refused by the server with "A valid email address is required."<br>• Another account's address, in capitals or not: refused by the server with "The selected email address is already in use by another user."<br>• No dot after the "@" ("name@example"): accepted<br>The server's sentence appears as a message and as the box's label, in place of the label's own words (the asterisk stays; Rule 2b), and none of the tab's other changes is saved.<br>Changing the address does not take effect on Save; it starts a confirmation (Rule 6). While a change is pending the box is read-only and a notice with a "Cancel" button sits above it <sup>d</sup> |
| "Signature" (multilingual, rich text) | no | Free text; it ends the prefilled message of the editorial decision emails this user composes, and {OJS OMP} several of the predefined messages a discussion or a "Notify" message can start from (see *Cross-feature interactions*). Text typed here with no other box changed is lost without a question when another tab is pressed (Rule 2c) [A19](#a19) <sup>d</sup> |
| "Phone" | no | Up to 24 characters; longer input is cut there <sup>d</sup> |
| "Affiliation" (multilingual) | no | Plain text. The value a new submission copies into its first contributor (Rule 7) and the affiliation the "Editorial Masthead" page shows beside a team member's name <sup>d</sup> |
| "Mailing Address" (rich text) | no | Free text, one box whatever the languages. Unsaved text is lost unasked as with "Signature" [A19](#a19) <sup>d</sup> |
| "Country" | yes | A dropdown of country names with a blank first entry; left blank: "This field is required." under the box, and nothing is sent. A newly created account may have no country yet, so the tab cannot be saved until one is chosen <sup>d</sup> |
| "Working Languages" | no | One checkbox per site language, shown only when the site has more than one language (Rule 7); ticking a box changes nothing on screen <sup>d</sup> |

**Roles tab:**

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Role boxes under the heading "Roles" | no | One box per role open to self-registration in the journal the page was opened in, directly under the heading; the journal is not named (Rule 8a). Ticked when the user holds the role <sup>e</sup> |
| "Register with other journals" (OJS) · "Register with other presses" (OMP) · "Register with other servers" (OPS) | — | A link that opens and closes a list under it (a *fold*; the list is closed on arrival), naming every other journal that is public on the site, each with its own boxes (a journal closed to registrations by name only [A4](#a4)). The link is there only when at least two journals on the site accept registrations (Rule 8c). Open, the link reads "Hide other journals" / "Hide other presses" / "Hide other servers" <sup>e</sup> |
| "Reviewing interests" | no | A tag box: type an interest and press Enter or comma to add it; a word still being typed at "Save" is added too, unless the box is suggesting that word at the time, and where its tag fills the line "Save" has to be pressed twice (Rule 8d). An interest already saved on the site is suggested only once it is typed in full, in the same capitals or small letters (Rule 8d). A preprint server has the box too, though it has no reviewer role [OPS1](#ops1) <sup>e</sup> |

**Public tab:**

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Profile Image" | no | An upload area ("Drag and drop a file here to begin upload", button "Upload File"); the file picker offers .jpg, .jpeg, .png and .gif, and nothing on screen names the accepted types. A .jpg or .png is cut by the browser to at most 150 pixels on each side before sending (Rule 9a). A file whose name ends in anything else is refused by the upload area itself, with "File extension error." and nothing sent; a file the server refuses is announced in the upload area and in a browser alert (Rule 9a). Once an image exists, a "Delete" button sits under it (Rule 9b) <sup>f</sup> |
| "Bio Statement (e.g., department and rank)" (multilingual, rich text) | no | Free text; shown to readers on a published item's page (Rule 9d). Text typed here with no other box changed is lost without a question when another tab is pressed (Rule 2c) [A19](#a19) <sup>f</sup> |
| "Homepage URL" | no | Must be a full web address including "http://" or "https://", else "Please enter a valid URL." under the box and nothing is sent; the sentence goes once the address is corrected (Rule 9c). The box takes at most 255 characters <sup>f</sup> |

**Password tab** (instructions: "Enter your current and new passwords below to
change the password for your account."):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Current password" | yes | Must be the account's password: "The current password you entered was incorrect." The box stops accepting input at 32 characters ⚠ [A7](#a7) <sup>g</sup> |
| "New password" | yes | Under the hint "The password must be at least {N} characters." (6 on a default install). Shorter: that same sentence as an error, which also replaces the hint. Equal to what was typed into "Current password": "Your new password is the same as your old password." Nothing else about it is checked, and spaces before and after it do not count (Rule 10a). Same 32-character cap [A7](#a7) <sup>g</sup> |
| "Repeat new password" | yes | Must match: "The passwords do not match." (shown in the notice and repeated under "New password"). Same cap [A7](#a7). At most one sentence about the new password is reported per attempt (Rule 10a) <sup>g</sup> |

Saved with "Current password" or "New password" empty, the tab sends
nothing and shows "This field is required." under each of the two that is
empty, with no "Errors occurred processing this form" notice; what was typed
in the other boxes stays. "Repeat new password" never gets that sentence:
when it alone is empty, the save is refused with "The passwords do not
match." and the three boxes are emptied (Rule 10a). Nothing on the tab marks
the boxes as required. <sup>g</sup>

The labels do not name the boxes for a screen reader: "Current
password" has no name, "New password" is announced by its hint, and "Repeat
new password" is the line under the third box rather than a label above it.
Several boxes on Identity, Contact and Roles have no name either
⚠ [A22](#a22). <sup>g</sup>

**Notifications tab:** a description sentence, then one group per category
with, for every event type, the two checkboxes "Enable these types of
notifications." and "Do not send me an email for these types of
notifications." Unticking the first greys out the second; a tick already in
the second stays on screen, greyed, and a Save made so drops it (Rule 11). The
types and what the boxes do belong to
[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md).
<sup>i</sup>

**API Key tab:**

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "API Key" | — | Read-only. Shows the key, or "None" when there is none or when the installation has no API secret (Rules 12, 12d) <sup>h</sup> |
| "Create API Key" / "Delete" button | — | One button whose label depends on the state (Rule 12). Absent when the installation has no API secret (Rule 12d) <sup>h</sup> |

## Rules & state

1. **One page, seven tabs.** The Profile page is headed "Profile" and uses the
   editorial layout: the working screens' left-hand navigation and top bar,
   not the journal's public pages. Its tabs are, in order, "Identity",
   "Contact", "Roles", "Public", "Password", "Notifications" and "API Key".
   Each tab is its own form with its own "Save". The page is reached in two
   ways: on every editorial screen, the top-right user menu (the button
   showing the avatar initials and the username) has the entry "Edit
   Profile"; on the journal's public pages, the header shows the signed-in
   username, and the menu under it has the entry "View Profile". Other
   screens lead here too: the registration completion page's "Edit My
   Profile" (opening Identity) and the emailed email-change links (opening
   Contact, Rule 6). <sup>a</sup>
2. **Saving is per tab.** <sup>b</sup>
   - 2a. **Saving.** "Save" on a tab saves that tab only. On success the
     tab stays open and "Your changes have been saved." appears for five
     to six seconds. Where it appears depends on the tab:
     - on Roles, Public and Notifications, and after a saved password,
       always at the top right of the page, outside the tab, as a message
       that can be closed;
     - on API Key always inside the tab, after "Create API Key" and after
       "Delete" (Rule 12);
     - on Identity and Contact inside the tab, at its top, when that place
       is on screen at that moment, and at the top right of the page when
       it is scrolled out of view.

     The Contact tab's "Cancel" of a pending email change sits at the top
     of the tab and answers there (Rule 6e). <sup>b</sup>
   - 2b. **Refusals.** Whichever check fails, nothing on the tab is saved.
     A check the browser makes stops the save before anything is sent and
     puts its sentence directly under the box (Fields above). A check the
     server makes comes back in a message: on Password always inside the
     tab, headed "Errors occurred processing this form" (Rule 10a); on
     Identity and Contact in the place Rule 2a gives, with that heading
     when it is inside the tab. On Identity and Contact the sentence also
     stands in place of the label of the box it is about: the
     missing-given-name sentence where "Family Name" was, "A given name is
     required. (English)" where "Given Name" was, either refusal of an
     address where "Email address" was.
   - 2c. **Another tab, with changes unsent.** Pressing another tab while
     the open tab holds a change that was never sent (typed and not yet
     saved, or stopped by a browser check) first asks, in the browser's own
     dialog, "The data on this form has changed. Do you wish to continue
     without saving?". OK opens the other tab, and every unsent change on
     the tab is lost, rich text included. Cancel keeps the tab as it is,
     every typed value still there.

     Two kinds of change raise no question when nothing else on the tab was
     changed: text typed into a rich-text box ("Signature" and "Mailing
     Address" on Contact, "Bio Statement" on Public) ⚠ [A19](#a19), and a
     change to "Reviewing interests" on Roles (an interest added, removed
     or half typed). The other tab opens at once, and reopening the tab
     shows what was last saved. <sup>b</sup>
   - 2d. **Another tab, after a refused save.** After a save the server
     refused, the re-rendered tab asks nothing: pressing another tab opens
     it at once, and the values typed before that save are gone
     ⚠ [A17](#a17). Only a change typed into the tab after the refusal is
     asked about again.
   - 2e. **Reloading or leaving the page.** Reloading the page, or leaving
     it by a link, while the open tab holds an unsent change outside the
     rich-text boxes ("Phone", say) asks the browser's own leave-page
     question, in the browser's wording; leaving discards the change, and
     the tab shows the saved value again. With only rich text typed,
     neither asks anything and the text is gone [A19](#a19). With only an
     interest added or removed on Roles, a reload asks nothing either, and
     the change is gone. On Public, uploading or deleting a picture
     reloads the page too (Rules 9a, 9b).
   - 2f. **Opening a tab.** Each tab reloads its content when opened.
     The address "…/user/profile/" plus a tab's name (in tab
     order "identity", "contact", "roles", "publicProfile",
     "changePassword", "notificationSettings", "apiSettings") opens the
     page on that tab; any other name opens Identity without comment.
3. **Journal-level and site-level profile.** The page normally belongs to the
   journal it was opened in: the Roles tab leads with that journal (Rule 8),
   the ORCID block appears there, and the Notifications tab applies to it
   (Rule 11). The page also has a site-level address, outside any journal:
   the journal's profile address with the word "index" in place of the
   journal's own path, for example "…/index/user/profile" (the address the
   site-level registration page and its completion page hand out). Opened
   there, the page first counts the journals the user holds a role in (the
   Site Administrator counts as holding every journal). A user with exactly
   one is sent to that journal's profile, and a tab named in the site-level
   address opens there ("…/index/user/profile/roles" ends on the journal's
   profile with "Roles" open). Any other user (a role in two or more
   journals, or in none, or the Site Administrator of a site with several
   journals) gets a site-level profile: the Roles tab lists every public
   journal inline (Rule 8c), the Identity tab shows no ORCID block,
   the Notifications tab's choices are kept apart from every journal's,
   and each tab's privacy link leads to the site's own statement (Rule 14).
   The Site Administrator of a site with a single journal is sent to that
   journal's profile as a one-journal user is, a tab named in the address
   included. <sup>b</sup>
4. **Names and the display name.** Where the user's name is listed (Users &
   Roles, emails) it is "Given Name Family Name" in the current language,
   unless "Preferred Public Name" is set in that language, in which case
   that text is shown instead. A preferred name typed in one language does
   not carry to a screen shown in another, which lists "Given Name Family
   Name" again. A language with no given name falls back to the site's
   primary language's names. One email does not follow this: the
   email-change message of Rule 6b shows the preferred name in its From
   line but greets the user by given and family name ⚠ [A23](#a23). The editorial top bar and the reader-facing header never show
   the name: both show the username, beside the avatar's initials (Rule 5).
   Saving the Identity tab refreshes the tab with the saved values. A new
   submission's first contributor is given the given-plus-family name, not
   the preferred one ⚠ [A13](#a13). <sup>c</sup>
5. **Avatar initials.** The top-right avatar shows "Preferred Avatar
   Initials" in capitals, after the next page load. Left blank, it shows the
   first letter of the given name followed by the first letter of the family
   name; with a given name only, that one letter. <sup>c</sup>
6. **Changing the email address.** The Contact tab's "Email address" is the
   only profile field that does not change on Save. <sup>d</sup>
   - 6a. **Request.** Saving the Contact tab with a different, valid, unused
     address (the current one in other capitals counts as different) saves the
     other Contact fields at once, but keeps the old address in force and
     records the new one as *pending*. From then on the tab shows "You have
     requested a change of your email to "{new address}". We have already sent
     you an email with directions on how to validate the changed email." with
     a "Cancel" button, and the "Email address" box is read-only. The save
     ends the account's other sessions. Another browser signed in with "Keep
     me logged in" ticked, the Login page's default, is signed straight back
     in: its next tab press or page load opens as the account. One signed in
     with the box unticked is signed out: a tab press on a Profile page still
     open there raises the alert "Login required.", then marks the tab open on
     what it last showed; its next page load shows the Login page.
   - 6b. **The email.** One message, subject "Confirm account contact email
     change request", is sent to the account's **current** address, not the
     new one ⚠ [A8](#a8); a later request goes to whichever address is
     current by then. It names the new address and carries two links,
     "confirm" and "reject". Its sender and sign-off are described under
     *Side effects*.
   - 6c. **Confirm.** Opening "confirm" while the request is pending switches
     the account to the new address at once (unless another account has taken
     it meanwhile, Rule 6g) and lands on the profile's Contact tab, showing
     the new address, editable, with "Your changes have been saved." at the
     top right. An account with roles in more than one journal, having asked
     for the change inside one of them, lands on the site-level profile's
     Contact tab (Rule 3), not that journal's ⚠ [A18](#a18). A signed-out
     browser meets the Login page first, and the address has already switched
     by the time the tab appears. From then on the user signs in with the new
     address; the old one no longer identifies the account.
   - 6d. **Reject.** Opening "reject", signed in or not, shows a "Decline
     Invitation" page asking "Are you sure you want to decline this
     invitation? Confirm the decline by clicking the button below." with a
     "Confirm Decline Invitation" button. Pressing it discards the request
     and lands on the Contact tab with the old address still in force and
     "Your changes have been saved." at the top right (a signed-out visitor
     is sent to the Login page, the request already discarded). For
     an account with roles in more than one journal that Contact tab is
     the site-level profile's, as after "confirm" [A18](#a18). A
     site-level request (Rule 3) is rejected the same way: its "reject"
     link shows the "Decline Invitation" page, and "Confirm Decline
     Invitation" discards the request and lands on the site-level
     profile's Contact tab. A "reject" link mailed before the site's
     upgrade, for a one-language journal on a two-language site, ends on
     a blank page instead, the request still pending ⚠ [A28](#a28).
   - 6e. **Cancel.** The tab's "Cancel" discards the pending request without
     email: the notice disappears, "Email address" becomes editable again,
     showing the old address, and the emailed links stop working. The only
     feedback is "Your changes have been saved.", shown inside the tab rather
     than at the top right. A change typed on the tab and not saved ("Phone",
     say) is lost with it: no question is asked, and the tab comes back with
     the saved values.
   - 6f. **One at a time, three days.** While a request is pending no second
     address can be entered. A request not answered within the invitation
     lifetime (3 days by default; see *Settings*) lapses by itself: the
     Contact tab shows no notice and "Email address" is editable again,
     and both emailed links show "Invitation Unavailable". A link that was already used,
     cancelled or lapsed shows the "Invitation Unavailable" page described
     in [User invitations](U06-user-invitations.md#invitation-landing).
   - 6g. **An address taken meanwhile.** The new address is checked only
     when it is asked for. When another account has it by the time
     "confirm" is opened (two users asked for the same free address, and
     the other one confirmed first), "confirm" fails and ends on a blank
     page, each time it is opened. The address stays as it was and the
     request stays pending, its "Cancel" still offered on the Contact tab.
     The user's next Profile page nevertheless says "Your changes have been
     saved.". <sup>d</sup>
7. **The other contact details** save immediately. "Working Languages" lists
   the site's languages when it has more than one; a site with a single
   language does not show the block. The boxes record which of those languages
   the user works in and do not change the language the site is shown in. The
   names, email, country, affiliation, bio statement and homepage are copied
   into the first contributor of every new submission the user starts, empty
   values included. The journal's public "Editorial Masthead" page shows the
   "Affiliation" beside a team member's name; a team without affiliations is
   listed by role, start year and name only. <sup>d</sup>

   The profile's ORCID iD is copied into that contributor too. On a journal
   with ORCID enabled the contributor's "Edit" dialog then shows:
   - a verified iD with a "Delete" button, and no "Request verification";
   - an iD that is not verified with "(unauthenticated)", the sentence
     "This ORCID has not been verified. Please remove this unverified ORCID
     and request verification from the user/author directly." and "Delete";
   - "Request verification" alone when the profile has no iD. <sup>d</sup>
8. **Self-service roles.** <sup>e</sup>
   - 8a. **Which boxes appear.** The tab is headed "Roles". Under it sit
     the boxes of the journal the page was opened in, which is not named:
     one box per role the journal marks as open to self-registration, and
     only if the journal accepts user registrations at all. Every user sees
     the same boxes; only the ticks differ. On a default install they are
     "Reader", "Author" and "Reviewer" on a journal; a press adds "Chapter
     Author" and labels the reviewer role "External Reviewer" [OMP1](#omp1);
     a preprint server offers "Reader" and "Author" only [OPS1](#ops1).

     Any other role whose "Permission level" is Author, Reviewer or Reader
     gets a box once "Allow user self-registration" is ticked on it
     (*Settings*), whether the journal added the role or has it by default,
     such as "Translator" on a journal or a press. On every other role
     (Journal Manager, Section Editor, Copyeditor and so on) that option is
     greyed out, so those roles never appear here and cannot be taken or
     dropped on this tab. <sup>e</sup>

     A journal closed to registrations has no boxes on its own tab, and
     nothing on screen marks where they would be. It stays listed by name,
     with no boxes, in other journals' "Register with other journals" lists
     (where the link is there, Rule 8c), on the site-level profile's Roles tab
     and on the site-wide Register page
     ([Registration & account validation A4](U02-registration-and-account-validation.md#a4))
     ⚠ [A4](#a4). <sup>e</sup>
   - 8b. **Ticking and unticking.** A box is ticked when the user currently
     holds that role. Ticking a box and pressing "Save" grants the role at
     once, exactly as registering for it would, with no confirmation;
     unticking and saving ends the role at once, whoever had granted it and
     whatever work the user has in progress, without a warning ⚠ [A6](#a6).
     Roles the tab does not show are untouched by Save, and a Save with
     nothing changed leaves every role as it was, with one exception: on the
     tab of a closed journal, while exactly one other journal accepts
     registrations, Save ends the user's self-service roles in that other
     journal [A4](#a4). What the same Save does to the account's reviewing
     interests is Rule 8d.
   - 8c. **Other journals.** On a journal-level profile the journal opened
     comes first, and every other journal that is public on the site sits by
     name in a list that a link opens and closes, closed on arrival: with its
     own boxes when it accepts registrations, with nothing under it when it
     does not [A4](#a4). The link reads "Register with other journals" on a
     journal, "Register with other presses" on a press, "Register with other
     servers" on a preprint server, and once the list is open "Hide other
     journals" / "Hide other presses" / "Hide other servers".

     The link is there only when at least two journals on the site accept
     registrations. With a single one, no journal's own tab has it, that
     journal's included, and only the site-level profile and the site-wide
     Register page still name the closed journals. <sup>e</sup>

     On the site-level profile (Rule 3) every journal that is public on the
     site is listed inline, each under its own name, with no such link.
     <sup>e</sup>
   - 8d. **Reviewing interests.** The tag box under the roles is offered to
     every user, whether or not they hold a reviewer role, and saves with the
     tab: the tags in the box at "Save" are what the account keeps, so a Save
     with nothing changed keeps every interest. A preprint server has no
     reviewer role, yet its tab has the box and saves it the same way
     [OPS1](#ops1).

     A word still being typed when "Save" is pressed becomes a tag and is
     saved with the others, except in two cases: <sup>e</sup>
     - *The box is suggesting the word.* "Save" leaves the word out, although
       "Your changes have been saved." appears: the word stays in the box as
       plain text, pressing "Save" again does not save it either, and it is
       gone when the tab is reopened. The same word ended with Enter is saved.
     - *Its tag fills the line*, leaving no room beside it for another word.
       The box grows by a line under the press, "Save" moves down from under
       the pointer, and the press does nothing: the word stands in the box as
       a tag, but no message appears and nothing on the tab is saved until
       "Save" is pressed again.

     An interest is suggested only once someone has saved it, and then to
     every user on the site. The suggestion comes only when the interest is
     typed in full, exactly as it was saved, capitals included: for a saved
     "glaciology", neither "glac" nor "Glaciology" suggests anything.
     <sup>e</sup>

     When the site holds two copies of the same interest, a Save gives the
     account both: the tab still shows the interest once, but the account's
     "View more details" under Users & Roles › "Edit" lists it twice
     ⚠ [A20](#a20). The Add Reviewer search matches on these interests (see
     *Cross-feature interactions*); the registration page's own interests
     box belongs to *Registration & account validation*. <sup>e</sup>
9. **The Public tab.** <sup>f</sup>
   - 9a. **Uploading an image.** Choosing a file starts the upload straight
     away, with no Save. A .jpg or .png is first cut by the browser to at
     most 150 pixels on each side: one of 400 × 400 becomes 150 × 150, one
     of 400 × 100 becomes 150 × 100, and one with no side over 150 stays as
     it is. The whole page then reloads on the Public tab, where "Profile
     Image" now carries a "Delete" button. With "Homepage URL" and the bio
     typed and not saved, that reload first asks the browser's leave-page
     question; leaving loses both texts, and the picture is uploaded all the
     same. <sup>f</sup>

     The browser does not shrink a .gif, so a .gif larger than 150 × 150 is
     refused with "The file could not be uploaded or revised.", shown inside
     the upload area (where it stays until the next upload or reload) and as a
     browser alert box that has to be dismissed, with no page reload; the
     image the account already had is gone on the next reload ⚠ [A2](#a2). A
     file whose name does not end in .jpg, .jpeg, .png or .gif (a .txt, say)
     never leaves the browser: the upload area itself shows "File extension
     error.", with no alert and no reload. A file with an image's name that is
     not an image is sent and refused the same way as the oversized .gif, and
     the existing image survives.
   - 9b. **Deleting the image.** "Delete" removes the image at once, with no
     confirmation, and reloads the page on the Public tab without the
     button; the saved bio statement and homepage stay. Texts
     typed and not saved are asked about and lost as in Rule 9a.
   - 9c. **Bio statement and homepage** save with the tab's "Save" (the image
     needs no Save); the feedback is the top-right saved message. A homepage
     refused with "Please enter a valid URL." loses that sentence as soon as
     a valid address is typed into the box; "Save" then shows the top-right
     saved message alone.
   - 9d. **Where "public" shows.** A published item's page shows the
     contributor's bio statement under "Author Biography". No reader-facing
     page of a default install shows the profile image or the homepage: the
     homepage reaches only the contributor record of a new submission (Rule
     7), and the editorial masthead shows neither ⚠ [A9](#a9).
10. **Changing the password.** <sup>g</sup>
    - 10a. All three boxes are checked together: the current password must
      be right, and the new one at least the site minimum, typed twice the
      same, and different from what was typed into "Current password".
      Nothing else about the new password is checked, so a widely leaked
      one goes through. Spaces before and after it do not count, here and
      at sign-in: "abcde" and a space is refused as too short under a
      minimum of 6, and a password saved with spaces around it signs in with
      or without them.

      A refusal is one in-tab notice headed "Errors occurred processing this
      form". It holds the current-password sentence when that check fails, and
      at most one sentence about the new password (Fields above): the
      too-short sentence is reported before "The passwords do not match.", and
      that before "Your new password is the same as your old password.". One
      wrong password typed into all three boxes draws the current-password
      sentence and "Your new password is the same as your old password."
      together. The new-password sentence is also shown under "New password",
      in place of the hint. The three boxes are emptied and nothing changes.
      The notice stays about six seconds, then fades away by itself, whether
      or not the form is saved again in the meantime. <sup>g</sup>
    - 10b. Saving a valid form changes the password at once and shows "Your
      changes have been saved." at the top right. The save does not remove
      an earlier attempt's "Errors occurred processing this form" notice:
      when the save comes within six seconds of a refusal, the notice
      stays next to the message until it fades (Rule 10a). The three boxes
      still hold the passwords just typed ⚠ [A11](#a11). When an earlier
      attempt was refused with a sentence under "New password" ("This field
      is required." included), the line there stays empty instead of showing
      the hint again, until the tab is reopened or the page reloaded; after
      a wrong current password alone, the hint is there. <sup>g</sup>

      The session that made the change stays signed in; every other session
      of the account is ended. In such another browser the next full page
      load reaches the Login page; presses on a Profile page still open
      there do not ⚠ [A25](#a25):
      - *A tab is pressed first*: the tab's content area stays as it last
        was there (empty for a tab not opened there before), with no
        message, and the page's own script fails. Every later press, on a
        tab or on "Save", is refused with a browser alert reading "Login
        required."; after OK the pressed tab is marked open, showing what it
        last showed there.
      - *"Save" is pressed first*: the button stays greyed with its spinner
        turning, and nothing is said. A tab pressed after that raises the
        alert "Login required.". <sup>g</sup>

      Nothing is saved in either case. <sup>g</sup>

      No email is sent. The old password stops working immediately, and any
      outstanding password-reset link dies with it: opened, it says "Sorry,
      the link you clicked on has expired or is not valid. Please try
      resetting your password again." (the *Login & sessions* reset rule).
      <sup>g</sup>
    - 10c. "Cancel" on this tab is a link that does nothing: no request, no
      change of tab, the typed values kept ⚠ [A12](#a12).
11. **The Notifications tab (screen only).** The tab opens with "Select the
    system events that you wish to be notified about. Unchecking an item will
    prevent notifications of the event from showing up in the system and also
    from being emailed to you. Checked events will appear in the system and
    you have an extra option to receive or not the same notification by
    email." It then lists groups ("Public Announcements", "Submission Events",
    "Reviewing Events", "Editors") with one event type per row and the two
    checkboxes named in Fields, then "Save". Unticking "Enable these types of
    notifications." greys out its email box; a tick already in it stays,
    greyed, but is not saved: reopened, the email box is unticked (what that
    does to the emails is Rule 5c of
    [Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)).
    Ticked again before the save, the first box gives the second back with its
    tick, and both are kept. The pairing is applied again when the tab is
    reopened. The choices are kept per journal: the tab saves for the journal
    it was opened in, and the site-level profile keeps a separate set (Rule
    3). Which types are listed, what each box does, and the one-click
    unsubscribe page belong to
    [Notifications center & email preferences](U05-notifications-center-and-email-preferences.md).
    <sup>i</sup>
12. **The API key** is the account's, not the journal's: every journal's
    profile and the site-level one show the same key, and a request made
    with it gets on each journal what the account's roles there allow. An
    account with no role can create one too; a request with it is refused
    with "The current role does not have access to this operation."
    <sup>h</sup>
    - 12a. **States.** With no key, the tab shows "None" and a "Create API
      Key" button with the note "Generating a new API key will invalidate any
      existing key for this user." With a key, the tab shows the key itself
      and a "Delete" button with the note "Deleting a key will revoke access
      to any application that uses it."
    - 12b. **Creating.** "Create API Key" generates a long key at once, with
      no confirmation, and shows it in the box (wider than the box, so its
      end is cut off on screen), with "Your changes have been saved." inside
      the tab. The same key is shown on every later visit;
      there is no "regenerate": to get a new key, delete the old one and
      create again, and the new key differs.

      Creating a key ends the one before it. The button is offered only
      without a key, so this takes a page opened in a second window before
      the first key was made. The first key then stops working while the
      first window still shows it, and "Delete" in the first window deletes
      the second key. <sup>h</sup>
    - 12c. **Deleting.** "Delete" first asks "Are you sure you want to delete
      this API key?" (the browser's own OK / Cancel). Cancel leaves the key
      as it was; OK removes it, and the tab returns to "None" with "Your
      changes have been saved." inside it (what becomes of an application
      using the key: *Side effects*).
    - 12d. **No secret configured.** The tab works only when the
      installation's configuration sets an API secret (see *Settings*).
      Without one it has no button and says "Before generating an API key,
      your site administrator must set a secret in the config file
      ("api_key_secret").". The box reads "None" even for a user who has a
      key. An API request made with any key is answered with the error "The API
      token can not be used to access this site because the site
      administrator has not configured a secret key." The key itself is
      kept: with the same secret set again, the tab shows it and it works.
      <sup>h</sup>
13. **A role not yet started.** When the page is opened in a journal where
    the user holds no active role, but a dated role assignment is waiting to
    start (a role invitation with a start date in the future that the
    invited person has accepted; the *User invitations* feature describes
    it), a banner above the heading reads "Your role is scheduled to begin on {date}" and "Until
    then, you can review and update your profile. If you believe this is an
    error, please contact the administrator." The waiting role may sit in
    any journal, not only the one being viewed, and the date is the
    earliest start of any waiting role on the site ⚠ [A5](#a5). <sup>j</sup>

    A waiting role that has a box on the Roles tab ("Author", say) shows it
    unticked, and "Save" leaves the waiting role alone. Ticked and saved, the
    role starts at once beside the waiting one (Users & Roles lists it
    twice, with both dates) and the banner goes. Unticked and saved again,
    the running one ends and the banner is back. <sup>e</sup>
14. **The privacy link** on each tab opens the Privacy Statement of the
    journal the profile was opened in, in a new browser tab. On the
    site-level profile (Rule 3) it leads to the site's own statement, which
    is empty on a new install: the link then opens a "404 Not Found" page
    ⚠ [A14](#a14). A journal whose "Privacy Statement" has been emptied
    gives the same page. The page itself belongs to *Journal identity &
    about pages*. <sup>j</sup>

## Side effects

- **On an email-change request** (Rule 6a): one email, "Confirm account
  contact email change request", to the account's current address, sent from
  the user's own name and current address (so From and To are the same
  person). Its body opens "Dear {name}," and continues "You are receiving this
  email because someone has requested a change of your email to {new address}.
  If you have made this request please confirm the email change. You can
  always reject this email change." with the two links, then an unrelated
  sentence, "Please feel free to contact me with any questions about the
  submission or the review process.", and closes "Kind regards," with the name
  of the journal's principal contact (Settings › Journal › Contact), not the
  sender's; a request made from the site-level profile closes with the word
  "Array" instead ⚠ [A10](#a10). The template is editable as "Change Email
  Address Invitation" under *Emails management* on a journal and a press. A
  journal's rewording is used for requests made on that journal's profile; one
  made on the site-level profile, or in another journal, carries the default
  text. A preprint server sends the same email but does not list the template
  ⚠ [OPS2](#ops2). For the account's other sessions, see Rule 6a. <sup>d</sup>
- **On confirming an email change** (Rule 6c): the account's sign-in address
  changes; no further email is sent.
- **On a password change** (Rule 10b): the account's other sessions end; no
  email is sent. <sup>g</sup>
- **On saving the Roles tab** (Rule 8b): a role is granted or ended at once.
  The roles this tab offers do not put a person on the public "Editorial
  Masthead" (its reviewer list is built from completed reviews), so taking
  or ending one changes nothing there. <sup>e</sup>
- **On deleting an API key** (Rule 12c): an API request made with it
  <sup>h</sup> is refused at once, with "You are not authorized to access the
  requested resource."; until then, and after a cancelled "Delete", the key
  works. A key replaced by a newer one is refused the same way (Rule 12b). A
  request whose key is not in the form of a key (only its first two
  dot-separated parts, or a made-up string) is refused too, with "The apiToken
  could not be decoded because of the following error: {$error}", the
  "{$error}" shown as it is where a reason should be ⚠ [A27](#a27).
- **No submission or activity-log entry** is written by anything on this
  page (the log itself is the workflow's). <sup>g</sup>

## Settings that modify behavior

- **"User Registration" (per journal).** The choice sits under Settings ›
  Users & Roles › Site Access Options. A journal whose manager has chosen "The
  Journal Manager will register all user accounts. Editors or Section Editors
  may register user accounts for reviewers." (on a press "The Press Manager
  will register all user accounts. Editors or Section Editors may register
  user accounts for reviewers."; on a preprint server "The Server Manager will
  register all user accounts.") instead of letting visitors register offers no
  boxes anywhere on the Roles tab: none on its own tab, and only its name,
  with nothing to tick, in other journals' "Register with other journals" (a
  link that needs two journals open to registrations, Rule 8c), on the
  site-level profile and on the site-wide Register page [A4](#a4) (Rule 8a).
  The setting belongs to *Roles configuration*. <sup>e</sup>
- **"Allow user self-registration" (per role).** Only roles carrying this flag
  get a box on the Roles tab, and only a role whose "Permission level" is
  Author, Reviewer or Reader can carry it (Rule 8a). Managers set it on the
  Roles screen, which belongs to *Roles configuration*. <sup>e</sup>
- **Site password policy.** It is one box, "Minimum password length
  (characters)", on Administration › Site Settings › Site Setup › "Settings",
  6 on a fresh install: the shortest new password the Password tab accepts,
  and the number the hint under "New password" quotes (Rule 10a). The
  "Settings" tab is missing while the site hosts exactly one journal, so the
  number cannot be changed there. The setting belongs to *Site settings*; the
  [Login & sessions](U01-login-and-sessions.md) spec says what else it
  governs. <sup>g</sup>
- **Languages.** The languages a journal accepts on its forms decide how many
  boxes a multilingual field shows on that journal's profile, and its primary
  language is one of the two "Given Name" is required in, the site's being the
  other (Fields, Identity tab); the site's languages decide the site-level
  profile's boxes and whether "Working Languages" is shown (Rule 7).
  Installing and enabling languages belongs to *Languages & locales*.
  <sup>j</sup>
- **ORCID enabled on the journal** decides whether the Identity tab carries
  the ORCID block ([ORCID integration](U04-orcid-integration.md)).
- **Configuration file, for the system administrator, no screen:** the API
  secret (`api_key_secret`, security section) that makes the API Key tab
  usable (Rule 12d), and the invitation lifetime (`expiration_days`,
  invitations section, default 3) that bounds an email-change request (Rule
  6f). <sup>k</sup>
- **Editorial-report emails (per journal).** The journal's editorial
  statistics email is on by default, and while it is on the Notifications
  tab's "Editors" group carries a "Statistics report summary." row; switched
  off ("Do not send the email to editors." under Settings › Workflow ›
  Emails), the row disappears. The site-level profile never shows it. The
  setting and the row belong to
  [Notifications center & email preferences](U05-notifications-center-and-email-preferences.md).
  <sup>i</sup>

## Cross-feature interactions

- **Login & sessions.** A signed-out visitor at the profile address gets the
  Login page and continues here after sign-in. Password changes that block
  sign-in (the emailed reset and the forced change) are that spec's; this
  spec covers the Password tab. The 32-character cap on password boxes is
  that spec's finding, mirrored here as [A7](#a7). The access-denied page
  every screen falls back on is rendered by this feature's page handler but
  specified in [Login & sessions](U01-login-and-sessions.md) (its Rule 17).
- **Registration & account validation.** Registration creates the account
  this page maintains (the roles it grants show ticked on the Roles tab,
  Rule 8b), and its completion page's "Edit My Profile" leads here. The
  registration page's "Login" link aims at this page's Roles tab and does
  not reach it; that is
  [that spec's finding](U02-registration-and-account-validation.md#a5).
- **ORCID integration** owns everything ORCID on the Identity tab.
- **[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)** owns the meaning of
  the Notifications tab's boxes, the list of event types, and the one-click
  unsubscribe page.
- **User invitations.** The email-change confirmation reuses the invitation
  mechanism: the emailed links, the "Decline Invitation" page and the
  "Invitation Unavailable" page are
  [that spec's](U06-user-invitations.md#invitation-landing). Dated role
  invitations are what put the Rule 13 banner on this page.
- **Users management** (spec not yet written) owns staff changing other people's
  accounts, disabling and merging; none of that is offered on this page.
- **Roles configuration** (spec not yet written) owns the two settings that decide which
  boxes the Roles tab shows (*Settings*).
- **Reviewer assignment & management** {OJS OMP}. "Reviewing interests" typed here are
  what the Add Reviewer window's
  [reviewer search](U27-reviewer-assignment-and-management.md#search) shows
  and filters on.
- **Submission wizard / Contributors & affiliations.** A new submission's
  first contributor starts from this profile's names, email, country,
  affiliation, bio statement, homepage and ORCID iD (Rule 7), the
  given-plus-family name rather than the preferred public name ⚠ [A13](#a13);
  afterwards the two are independent, and the affiliation copied is the
  plain-text one, not [that feature's](U41-contributors-and-affiliations.md)
  institution records.
- **Journal identity & about pages** (spec not yet written) owns the "Editorial Masthead"
  page (which shows the Contact tab's affiliation and a verified ORCID
  beside each name) and the Privacy Statement page the privacy link opens.
- **Article landing page & reading** (spec not yet written; on a press,
  *Monograph landing page*) owns the "Author Biography" block that shows a
  contributor's bio statement to readers (Rule 9d).
- **Emails management** (spec not yet written) owns the "Change Email Address
  Invitation" template, listed on a journal and a press and missing from a
  preprint server's list ⚠ [OPS2](#ops2). The Contact tab's "Signature" is
  what the editorial decision emails this user composes end with. On a journal
  and a press it also ends several predefined messages, "Request Copyedit" and
  "Ready for Production" among them, when one is chosen in a discussion
  ([→ predefined messages](U37-tasks-and-discussions.md#templates-in-window))
  or in the Participants panel's "Notify"; a "Notify" message typed without
  one does not carry it. With no signature saved, such a message ends with the
  user's name instead. On a press "Galleys Complete" and "Index Completed" end
  with the user's name whether or not a signature is saved. "Discussion
  (Copyediting)" and "Discussion (Production)" carry neither, on a journal and
  on a press. <sup>d</sup>
- **Subscriptions & open access control** {OJS}. The same "user" page family
  hosts a journal's subscription screens for the reader; they are that
  spec's, not this page's.

## Canonical scenarios

Scenario 1, which leaves the accounts as it found them, uses ready
accounts on the seeded journal; every other scenario runs as throwaway
accounts on a scratch journal (scenario 6 on three, scenario 9 on two).
Read an email in the mailbox of the address it was sent to. The ready
accounts and their passwords, the mail catcher's address and the tooling
recipe are in the footnote. <sup>s</sup>

1. **Reach the profile and its tabs**

   Given: an Author, signed in on the seeded journal, on an installation
   with an API secret configured (Rule 12d); a Reader, signed in on the
   same journal in a second browser. <sup>s</sup>

   - **"Edit Profile" in the user menu**: open the top-right user menu and
     press "Edit Profile": a page headed "Profile" opens on the "Identity"
     tab, showing the username as plain text and the "Given Name" and
     "Family Name" boxes filled with the account's names.
   - **The seven tabs**: press each tab in turn: "Contact", "Roles",
     "Public", "Password", "Notifications" and "API Key" each open with a
     "Save" button (the API Key tab with its own button instead), and every
     tab carries the sentence "Your data is stored in accordance with our
     privacy statement.".
   - **The privacy link**: press "privacy statement" on any tab: the
     journal's "Privacy Statement" page opens in a new browser tab
     (Rule 14).
   - **A tab named in the address**: copy the page's address from the
     browser's address bar. Open it with "/contact" added after "profile":
     the page opens on "Contact". Open it with "/nowhere" added instead: the
     page opens on "Identity" without comment (Rule 2f).
   - **Signed out at the profile address**: sign out and open the copied
     address: the Login page appears, and signing in continues to the
     Profile page.
   - **Control**: the Reader, in the second browser, opens the same copied
     address: the "Identity" tab shows the Reader's own username, never the
     Author's; no address opens someone else's profile (*Actors &
     permissions*).

2. **Rename yourself and change your initials**

   Given: an Author, signed in on a scratch journal with French as a
   second language on its screens and among its form languages, on the
   profile's "Identity" tab; the journal's Journal Manager signed in in a
   second browser. <sup>s</sup>

   - **"Given Name" emptied**: clear "Given Name" and press "Save": "This
     field is required." appears under the box and nothing is saved.
   - **A preferred name and initials**: fill the name back in, set
     "Preferred Public Name" to "Dr. Pat Profile", type "zq" into
     "Preferred Avatar Initials" (the letters turn into capitals as you
     type; a third letter is not accepted) and save with the top of the tab
     on screen: "Your changes have been saved." appears inside the tab, at
     its top, and nothing at the top right of the page (Rule 2a).
   - **The avatar after a reload**: reload the page: the top-right avatar
     shows "ZQ", and the top bar still shows the username.
   - **The French boxes**: click into "Given Name": a small pop-up panel
     named for French opens with a second "Given Name" box. On "Contact",
     click into "Affiliation", and on "Public", into "Bio Statement": each
     opens its own panel named for French with a second box, which closes
     when you click elsewhere on the tab (Fields & validation, the
     multilingual fields).
   - **A French family name without a French given name**: back on
     "Identity", click into "Family Name", type "Profil" into the French box
     of its panel and save, the top of the tab on screen: a message headed
     "Errors occurred processing this form" appears inside the tab, and "You
     have added a family name for a language that is missing the given name.
     Please add a given name for this language." stands where the label
     "Family Name" was (Rule 2b). Reload the page: the French "Family Name"
     box is empty; nothing was saved.
   - **"Given Name" filled with spaces**: replace the name in "Given Name"
     with three spaces and save: the save is refused with "A given name is
     required. (English)", which also stands where the label "Given Name"
     was (Rule 2b). Reload the page: "Given Name" holds the account's name
     again.
   - **Users & Roles**: the Journal Manager opens the Users & Roles screen,
     "Users" tab: the account is listed under "Dr. Pat Profile".
   - **The same list in French**: the Journal Manager opens the same list
     with "/fr_CA" in place of "/en" in its address: the account is listed
     by its given and family name; a preferred name typed in English does
     not carry to a screen shown in French (Rule 4).
   - **The site-level address**: the Author types the site-level profile
     address (the journal's profile address with "index" in place of the
     journal's path) into the address bar: the browser lands on the
     journal's own profile page, the account holding a role in exactly one
     journal (Rule 3).
   - **Back to the name's initials**: on "Identity", clear "Preferred Public
     Name" and "Preferred Avatar Initials" and save again: after a reload
     the avatar returns to the name's initials. Clear "Family Name" as well
     and save: after a reload the avatar shows the given name's first
     letter alone (Rule 5).
   - **Control**: after each reload the top bar showed the username beside
     the avatar, never "Dr. Pat Profile", and the journal's public homepage
     shows the username in its header as well (Rule 4).

3. **Update contact details**

   Given: an Author, signed in on a scratch journal of a site with two
   languages, English and French, the journal taking English alone on its
   forms, on the profile's "Contact" tab, with the email address of
   another existing account at hand. <sup>s</sup>

   - **"Country" left blank**: set "Country" to the blank entry, set "Phone"
     to "555 0100", and save: "This field is required." appears under
     "Country" and nothing is saved.
   - **Another tab, the change unsent**: press "Identity": the browser's
     own dialog asks "The data on this form has changed. Do you wish to
     continue without saving?". Press Cancel: the "Contact" tab stays as it
     is, "555 0100" still typed. Press "Identity" again and OK: "Identity"
     opens, and reopening "Contact" shows "Phone" as it was before
     (Rule 2c).
   - **A link, the change unsent**: type "555 0100" into "Phone" again and
     press the journal's name at the top left of the page: the browser asks
     its own leave-page question, in its own wording. Choose to leave, then
     open the profile's "Contact" tab again: "Phone" is as it was before
     (Rule 2e).
   - **A valid save**: choose "Canada" in "Country", set "Phone" to
     "555 0100" and "Affiliation" to "Contact Institute", and save with the
     top of the tab scrolled out of view: "Your changes have been saved."
     appears at the top right of the page (Rule 2a), and reopening the tab
     shows the new values.
   - **One box per field**: click into "Affiliation": no pop-up panel
     opens; on a journal with one form language each multilingual field
     has one box (Fields & validation, the multilingual fields).
   - **"Working Languages"**: the block lists two boxes, one per site
     language; tick the second and save with the whole tab on screen (a tall
     window, or the page zoomed out): "Your changes have been saved." now
     appears inside the tab, at its top (Rule 2a); reopening the tab shows
     the box ticked, and the site is still shown in the same language as
     before (Rule 7).
   - **An address with two dots together**: with the window as it was
     before, type "name..name@example.org" into "Email address" and save, the
     top of the tab scrolled out of view: "A valid email address is
     required." appears at the top right, and stands where the box's label
     "Email address" was (Rule 2b); no "You have requested a change of your
     email…" notice appears.
   - **Another account's address**: type the other account's email address
     into "Email address", set "Phone" to "555 0199", and save, the top of
     the tab scrolled out of view: "The selected email address is already in
     use by another user." appears at the top right and as the box's label.
   - **Another tab after the refused save**: press "Identity": it opens at
     once, with no question about unsaved changes [A17](#a17).
   - **Control**: press "Contact" again: the address is unchanged and
     "Phone" reads "555 0100"; the refused save saved none of the tab's
     other changes (*Fields & validation*, "Email address").

4. **Change the email address by confirming the emailed link**

   Given: an Author, signed in on a scratch journal in three browsers, on
   the profile's "Contact" tab in all three, with a fresh throwaway
   address at hand. <sup>s</sup>

   - **The request**: type the throwaway address into "Email address" and
     save: the tab now reads "You have requested a change of your email to
     "{new address}". We have already sent you an email with directions on
     how to validate the changed email." with a "Cancel" button, and the
     "Email address" box is read-only, still showing the old address.
   - **The second browser**: in the second browser, signed in as the same
     account with "Keep me logged in" left ticked as the Login page shows
     it, press "Identity": the tab opens with the account's names; the
     save ended this browser's session and it was signed straight back in
     (Rule 6a).
   - **The third browser, a tab press**: in the third browser, signed in
     with "Keep me logged in" unticked, press "Identity": the alert
     "Login required." appears; after OK "Identity" is marked open,
     showing what it last showed there (Rule 6a).
   - **The third browser, a reload**: in the same browser, load the page
     afresh (a full reload, not a tab press): it lands on the Login page;
     the save signed this browser out (Rule 6a).
   - **The mailbox**: the mailbox of the account's old address now holds a
     message "Confirm account contact email change request", from the
     account holder's own name, naming the new address; the new address
     receives nothing [A8](#a8).
   - **The "confirm" link, signed in**: in the first browser, open the
     message's "confirm" link: the browser lands on the profile's "Contact"
     tab with "Email address" editable and showing the new address, and
     "Your changes have been saved." at the top right (Rule 6c).
   - **No further email**: neither mailbox receives a further message
     (*Side effects*).
   - **Signing in with the new address**: sign out; on the Login page enter
     the new address in "Username or Email" with the unchanged password: it
     works.
   - **Control**: sign out and try the old address the same way: it is
     refused; the old address no longer identifies the account (Rule 6c).

5. **Cancel, and reject, an email change**

   Given: an Author, signed in on a scratch journal with French as a
   second language on its screens and among its form languages, on the
   profile's "Contact" tab, opened with its unseen French "Signature" box
   taking 3 seconds to start whenever the tab is built, with three fresh
   throwaway addresses at hand; a second browser, signed out. <sup>s</sup>

   - **"Cancel" on the tab**: request a change to the first throwaway
     address (scenario 4), then press "Cancel", pausing about 4 seconds
     before each: "Your changes have been saved." appears inside the tab,
     "You have requested…" disappears and "Email address" shows the old
     address, editable.
   - **No script error while "Signature" is slow**: about 4 seconds later,
     the console shows no script error since "Contact" opened (the retired
     [A24](#a24)'s fault).
   - **The cancelled message's "confirm" link**: still signed in, open the
     "confirm" link of the message that arrived: the "Invitation
     Unavailable" page.
   - **The "reject" link, signed in**: request a change to the second
     throwaway address (a second message arrives) and open the new
     message's "reject" link, still signed in: the "Decline Invitation"
     page asking "Are you sure you want to decline this invitation? Confirm
     the decline by clicking the button below.". Press "Confirm Decline
     Invitation": the browser lands on the "Contact" tab with the old
     address in force and "Your changes have been saved." at the top right.
   - **The rejected message's "confirm" link**: the "confirm" link of that
     second message now also shows "Invitation Unavailable".
   - **The "confirm" link, signed out**: request a change to the third
     throwaway address (a third message arrives) and open its "confirm"
     link in the signed-out second browser: the Login page appears first;
     sign in with the username and the unchanged password: the "Contact"
     tab shows the third address, editable, the account having switched to
     it before the tab appeared (Rule 6c).
   - **Control**: the mailbox of the old address holds the three request
     messages and nothing else: "Cancel" sent no email (Rule 6e).

6. **Take a role and give it up**

   Given: a Reader, holding no other role, signed in on a scratch journal,
   on the profile's "Roles" tab, the same account a Reader of a second
   scratch journal as well; a third scratch journal that the site does not
   show to the public; the journals' Journal Manager signed in in a second
   browser. <sup>s</sup>

   - **The boxes under "Roles"**: under the heading "Roles" the boxes
     offered on a journal are "Reader" (ticked), "Author" and "Reviewer";
     on a press "Reader", "Author", "Chapter Author" and "External
     Reviewer" [OMP1](#omp1); on a preprint server "Reader" and "Author"
     only [OPS1](#ops1) (a journal with its default role settings; see
     *Settings*). No box for any editorial role exists, and the journal is
     not named.
   - **The closed fold**: below the boxes a closed fold reads "Register
     with other journals" on a journal, "Register with other presses" on a
     press and "Register with other servers" on a preprint server.
   - **Taking "Author"**: tick "Author" and save: "Your changes have been
     saved.". Reload: "Author" stays ticked, on the Journal Manager's Users
     & Roles screen ("Users" tab) the account is now listed with the Reader
     and Author roles, and the journal's public "Editorial Masthead" page
     does not list the account (*Side effects*).
   - **Giving "Author" up**: untick "Author" and save: the Author role is
     gone from that list, and the "Editorial Masthead" page still does not
     list the account.
   - **A role in the other journal**: press "Register with other journals"
     (on a press "Register with other presses", on a preprint server
     "Register with other servers"): the link now reads "Hide other
     journals" / "Hide other presses" / "Hide other servers", and the list
     names the second journal with its own boxes, "Reader" ticked, and does
     not name the third, which is not public on the site. Tick "Author"
     under the second and save: on the second journal's Users & Roles screen
     ("Users" tab) the account is listed with the Reader and Author roles
     (Rule 8c).
   - **"Reviewing interests"**: in "Reviewing interests" (a preprint server
     has the box too, [OPS1](#ops1)) type "glaciology" and press Enter, type
     "ethnobotany" and a comma, type "palynology", an interest nobody on the
     site has saved before, with nothing after it, and save: all three are
     listed on reopening (Rule 8d).
   - **"Save" with nothing changed**: press "Save" without touching the tab
     and reopen it: the three interests are still listed (Rule 8d).
   - **An interest suggested to another user**: the Journal Manager, on
     their own profile's "Roles" tab, types "glac" into "Reviewing
     interests": nothing is suggested. Typed on to "glaciology", the whole
     word, it is suggested (Rule 8d).
   - **The site-level Roles tab**: the Reader types the site-level profile
     address (as in scenario 2) into the address bar: the account holding a
     role in two journals, the page stays at the site level, and its "Roles"
     tab lists both journals inline, each under its own name, with no
     "Register with other journals" link (Rule 3), and does not name the
     third journal (Rule 8c).
   - **The site-level Notifications tab**: on the site-level page's
     "Notifications", untick the first row's "Enable these types of
     notifications." box and save: "Your changes have been saved.". The
     first scratch journal's own profile, reopened on "Notifications",
     shows that box still ticked: the site-level choices are kept apart
     from the journal's (Rule 11).
   - **Control**: the Journal Manager's own "Roles" tab shows the same
     boxes, with no "Journal Manager" box among them: every user sees the
     same boxes, only the ticks differ (Rule 8a).

7. **Set a profile image, then remove it**

   Given: an Author, signed in on a scratch journal, on the profile's
   "Public" tab, with a .png of 400 × 100 pixels, a plain-text file, and a
   copy of that text file whose name ends in ".png" at hand.
   <sup>s</sup>

   - **A .png upload**: choose the .png in the upload area: the page
     reloads at once on the "Public" tab with a "Delete" button under
     "Profile Image", and the picture now measures 150 × 100 pixels: only
     the side over 150 was cut (Rule 9a).
   - **A plain-text file under its own name**: drop the .txt file into the
     upload area: "File extension error." appears inside the upload area,
     with no browser alert and no page reload, and the "Delete" button is
     still there.
   - **A text file named as an image**: drop the copy named ".png": "The
     file could not be uploaded or revised." appears inside the upload area
     and as a browser alert box to dismiss, with no page reload. Reload the
     page: the "Delete" button is still there; the existing image survives
     (Rule 9a).
   - **An upload with texts not saved**: type "Draft bio." into "Bio
     Statement" and "https://example.org/draft" into "Homepage URL", do not
     save, and choose the .png again: the browser asks its own leave-page
     question. Choose to leave: the page reloads on the "Public" tab with
     "Delete" under the image and both boxes empty; the picture was uploaded
     and the two texts are lost (Rule 9a).
   - **A homepage refused**: type "Profile bio." into "Bio Statement" and
     "example.org/home" (without "http://") into "Homepage URL" and save:
     "Please enter a valid URL." appears under "Homepage URL" and the bio
     stays in its box.
   - **The homepage corrected**: correct it to "https://example.org/home":
     "Please enter a valid URL." goes from under the box as soon as the
     address is typed, before any save. Save: "Your changes have been
     saved." at the top right alone, and "Please enter a valid URL." is
     still not under the box (Rule 9c).
   - **"Delete"**: press "Delete": the page reloads on the "Public" tab
     with no "Delete" button.
   - **Control**: after that reload "Profile bio." and
     "https://example.org/home" are still in their boxes: "Delete" removed
     the image alone (Rule 9b).

8. **Change the password**

   Given: an Author, signed in on a scratch journal in two browsers, on the
   profile's "Password" tab in the first. <sup>s</sup>

   - **All three boxes empty**: press "Save" with the three boxes empty:
     "This field is required." appears under "Current password" and under
     "New password", not under "Repeat new password", and no "Errors
     occurred processing this form" notice appears; the browser stops the
     save before anything is sent (Fields & validation, Password tab).
   - **One box empty**: type the right current password, leave "New
     password" empty, type "newpass99" into "Repeat new password" and save:
     "This field is required." appears under "New password" alone, no notice
     appears, and the two typed passwords stay in their boxes. Now type
     "newpass99" into "New password", empty "Repeat new password" and save:
     the notice "Errors occurred processing this form" with "The passwords
     do not match.", and the three boxes emptied (Fields & validation,
     Password tab).
   - **A wrong current password**: type "wrongpass" into "Current
     password" and "newpass99" (at least as long as the hint under "New
     password" says, 6 on a default install, and not the current password)
     into both new-password boxes, and save: the
     notice "Errors occurred processing this form" with "The current
     password you entered was incorrect.", and the three boxes emptied.
   - **Two different new passwords**: type the right current password,
     "newpass99" into "New password" and "newpass98" into "Repeat new
     password", and save: "The passwords do not match." in the notice and
     again under "New password".
   - **The current password as the new one**: type the current password
     into all three boxes and save: "Your new password is the same as your
     old password.".
   - **Five letters and a space**: on a site whose minimum is 6, type the
     right current password and "abcde" with a space after it into both
     new-password boxes, and save: "The password must be at least 6
     characters."; the space does not count (Rule 10a).
   - **A new password under the minimum**: type the right current password
     and "np1" into both new-password boxes, and save: "The password must
     be at least {N} characters." in the notice and under "New password",
     in place of the hint (Rule 10a).
   - **A valid change**: within six seconds of the "np1" refusal (have the
     passwords ready to paste), type the right current password and
     "newpass99", with a space before and after it, into both new-password
     boxes, and save: "Your changes have been saved." at the top right, with
     the refusal's "Errors occurred processing this form" notice beside it
     until it fades, about six seconds after the refusal (Rule 10b). The
     three boxes still hold the typed passwords and the line under "New
     password" is empty [A11](#a11).
   - **The other browser**: in the other browser, load the page afresh (a
     full reload, not a tab press): it lands on the Login page.
   - **The mailbox**: the account's mailbox has received nothing: no email
     is sent on a password change (*Side effects*).
   - **Signing in with the new password**: sign out and sign in with
     "newpass99", without the spaces: it works (Rule 10a).
   - **Control**: sign out and sign in with the old password: it is refused
     (Rule 10b).

9. **Create and delete an API key**

   Given: an Author of two scratch journals, signed in on the first, on the
   profile's "API Key" tab, on an installation with an API secret configured
   (without one the tab has no button, Rule 12d, and the scenario cannot
   run); an account that holds no role any more, signed in in a second
   browser; an application at hand that sends a journal's API a request
   carrying a key it is given. <sup>s</sup>

   - **No key**: the box reads "None" beside a "Create API Key" button with
     the note "Generating a new API key will invalidate any existing key
     for this user."
   - **"Create API Key"**: press it: a long key replaces "None", the button
     now reads "Delete", the note now reads "Deleting a key will revoke
     access to any application that uses it.", and "Your changes have been
     saved." shows inside the tab.
   - **The tab reloaded**: reload the tab: the same key is shown.
   - **An application using the key**: give the application the key shown
     and have it send its request: the key works, and the request is
     answered rather than refused.
   - **The same key in the other journal and at the site level**: open "API
     Key" on the profile in the second journal, then on the site-level
     profile (the journal's profile address with "index" in place of the
     journal's path): each shows the same key, and the application's
     request, sent to the second journal, is answered too (Rule 12). Go back
     to the first journal's "API Key" tab.
   - **"Delete", then Cancel**: press "Delete", then Cancel in the browser's
     dialog "Are you sure you want to delete this API key?": the key stays,
     and the application's request, sent again, is still answered.
   - **"Delete", then OK**: press "Delete" again and OK: the box reads
     "None", "Create API Key" is back, and the saved message shows inside
     the tab again. The application's request, sent again with the
     deleted key, is refused at once with "You are not authorized to
     access the requested resource." (*Side effects*, "On deleting an API
     key").
   - **A second key**: press "Create API Key" again: the new key differs
     from the deleted one (Rule 12b).
   - **An account with no role**: in the second browser, open the first
     journal's profile address with "/apiSettings" added after "profile" and
     press "Create API Key": a key is shown. The application's request, sent
     with that key, is refused with "The current role does not have access
     to this operation." (Rule 12).
   - **Control**: throughout, no message appeared at the top right of the
     page: the API Key tab answers inside the tab (Rule 2a).

10. **The Notifications tab is a form of paired boxes**

    Given: a throwaway Journal Manager of a scratch journal, signed in
    there, on the profile's "Notifications" tab. <sup>s</sup>

    - **The description and the groups**: the tab opens with "Select the
      system events that you wish to be notified about. Unchecking an item
      will prevent notifications of the event from showing up in the system
      and also from being emailed to you. Checked events will appear in the
      system and you have an extra option to receive or not the same
      notification by email.", followed by the groups "Public
      Announcements", "Submission Events", "Reviewing Events" and "Editors"
      (the same four groups on a journal, a press and a preprint server;
      only the rows inside them differ), each row with "Enable these types
      of notifications." and "Do not send me an email for these types of
      notifications.", and a "Save" button.
    - **An "Enable…" box unticked**: untick the first row's "Enable these
      types of notifications." box: its email box greys out. Press "Save":
      "Your changes have been saved.". Reopen the tab: the box is still
      unticked. Tick it again and save to restore. (What each box changes
      is tested in
      [Notifications center & email preferences](U05-notifications-center-and-email-preferences.md).)
    - **An "Enable…" box ticked again before the save**: in the second row,
      tick "Do not send me an email for these types of notifications." and
      untick "Enable these types of notifications.": the email box greys
      out, still ticked. Tick "Enable…" again: the email box is no longer
      greyed and has kept its tick. Press "Save" and reopen the tab: both
      boxes of that row are ticked (Rule 11).
    - **"Save" on the Roles tab with nothing changed**: on "Roles", press
      "Save" without touching a box: "Your changes have been saved.";
      reopening the tab shows the ticks as they were, and on the Users &
      Roles screen ("Users" tab) the account's row still reads "Journal
      manager" (on a press "Press manager", on a preprint server "Preprint
      Server manager"): a role the tab never shows is untouched by Save
      (Rule 8b).
    - **Control**: reopen "Notifications" after the restore: the box is
      ticked and its email box is no longer greyed out; the pairing is
      applied again when the tab is reopened (Rule 11).

11. **A profile edited while impersonating is the impersonated user's**

    Given: a Journal Manager, signed in on a scratch journal and
    impersonating a throwaway Author of that journal through Login As
    (the action belongs to
    [Login & sessions](U01-login-and-sessions.md#who-may-impersonate)); the
    Author signed in in a second browser. <sup>s</sup>

    - **"Edit Profile" while impersonating**: open the top-right user menu
      and press "Edit Profile": the page headed "Profile" opens on
      "Identity", showing the Author's username as plain text (*Actors &
      permissions*).
    - **The Author's Contact tab**: on "Contact", choose "Canada" in
      "Country", set "Affiliation" to "Impersonated Institute" and save, the
      top of the tab scrolled out of view: "Your changes have been saved."
      at the top right (Rule 2a).
    - **The Author, in the second browser**: opens "Edit Profile" ›
      "Contact": "Affiliation" reads "Impersonated Institute"; the change
      made while impersonating is the Author's.
    - **Control**: the Journal Manager, back in their own account through
      "Logout as {username}" (*Login & sessions*), opens "Edit Profile" ›
      "Contact": their own "Affiliation" is unchanged.

12. **The profile is copied into a new submission's first contributor**

    Given: an Author, signed in on a scratch journal with ORCID enabled,
    whose account holds a verified ORCID iD, on the profile's "Identity"
    tab; a second Author of the journal, whose profile has no ORCID iD,
    signed in in a second browser. <sup>s</sup>

    - **"Preferred Public Name"**: set "Preferred Public Name" to "Dr. Pat
      Profile" and save, the top of the tab on screen: "Your changes have
      been saved." inside the tab (Rule 2a).
    - **The Contact tab**: on "Contact", choose "Canada" in "Country", set
      "Affiliation" to "Profile Institute" and save, the top of the tab
      scrolled out of view: "Your changes have been saved." at the top right
      (Rule 2a).
    - **The Public tab**: on "Public", type "Profile bio." into "Bio
      Statement" and "https://example.org/profile" into "Homepage URL" and
      save: "Your changes have been saved." at the top right.
    - **A new submission's first contributor**: start a new submission
      (the *Submission wizard*) and, on its Contributors step, open the
      first contributor's "Edit" dialog: it carries the account's email,
      the country "Canada", the affiliation "Profile Institute", the bio
      statement "Profile bio." and the homepage
      "https://example.org/profile" (Rule 7).
    - **The name and the ORCID**: the contributor is named by the given and
      family name, its own preferred-name box empty although the profile's
      "Preferred Public Name" reads "Dr. Pat Profile" [A13](#a13). The
      dialog shows the profile's ORCID iD with a "Delete" button, and offers
      no "Request verification" (Rule 7).
    - **A profile without an ORCID iD**: the second Author starts a new
      submission and, on its Contributors step, opens the first
      contributor's "Edit" dialog: it shows no ORCID iD and no "Delete"
      beside one, and offers "Request verification" (Rule 7).
    - **Control**: back on the profile's "Contact", set "Affiliation" to
      "Later Institute" and save; the submission's first contributor,
      reopened, still reads "Profile Institute": after the copy the two are
      independent (*Cross-feature interactions*).

13. **A leaked password accepted on the Password tab**

    Given: an Author, signed in on a scratch journal, on the profile's
    "Password" tab; the Site Administrator signed in in a second browser, on
    a site with more than one journal; "qwerty123456", a password known from
    data leaks. <sup>s</sup>

    - **The site's password setting**: the Site Administrator opens
      Administration › Site Settings › Site Setup › "Settings": "Minimum
      password length (characters)" is there, 6 on a fresh install, and it is
      the only box about passwords; none concerns leaked ones (*Settings*,
      "Site password policy").
    - **The leaked password with a different repeat**: the Author types the
      right current password, "qwerty123456" into "New password" and
      "qwerty654321" into "Repeat new password", and saves: "The passwords
      do not match." in the notice "Errors occurred processing this form" and
      under "New password" (Rule 10a).
    - **The leaked password typed twice**: type the right current password
      and "qwerty123456" into both new-password boxes, and save: "Your
      changes have been saved." at the top right; a leaked password goes
      through (Rule 10a).
    - **Control**: sign out and sign in with "qwerty123456": it works; the
      password was changed.

14. **Names on a journal whose language is not the site's**

    Given: an Author with a given name in English only and no family name,
    signed in on a scratch journal whose primary language is French, the only
    language it takes on its forms, on a site whose primary language is
    English; the profile's "Identity" tab, opened in English. <sup>s</sup>

    - **The two "Given Name" boxes**: "Given Name" shows the French box,
      empty. Click into it: a small pop-up panel named for English opens with
      a second box, holding the Author's English name (Fields & validation,
      the multilingual fields).
    - **The French name empty**: type "zq" into "Preferred Avatar Initials"
      and save: "This field is required." appears under "Given Name" and
      nothing is saved, the initials included (Fields & validation, "Given
      Name").
    - **The English name emptied**: type "Édouard" into the French box, empty
      the English box in the panel and save: the save is refused with "A
      given name is required. (English)", which also stands where the label
      "Given Name" was (Rule 2b).
    - **Both names filled**: type "Edward" into the English box, "Édouard"
      still in the French one, and save: "Your changes have been saved.".
      Reload the page: both names are kept, and the top-right avatar shows
      "ZQ" (Rule 5).
    - **Control**: on "Contact", click into "Affiliation": no pop-up panel
      opens; "Contact" has a box for the journal's language alone (Fields &
      validation, the multilingual fields).

15. **The Journal Manager decides which roles a user may take**

    Given: a Reader, holding no other role, signed in on a scratch journal,
    on the profile's "Roles" tab; the journal has a role of its own, "Field
    Correspondent", with the "Permission level" Author and "Allow user
    self-registration" not ticked; its Journal Manager signed in in a second
    browser. <sup>s</sup>

    - **No box for the role**: the Reader's "Roles" tab has the boxes
      "Reader" and "Author" among others, and none for "Field Correspondent"
      (Rule 8a).
    - **An editorial role's window**: the Journal Manager opens Settings ›
      Users & Roles › "Roles" and the "Edit" window of "Section editor" (on a
      press "Series editor", on a preprint server "Moderator"): "Allow user
      self-registration" is greyed out (Rule 8a). Close the window with
      "Cancel".
    - **The role opened to users**: in the "Edit" window of "Field
      Correspondent" the Journal Manager ticks "Allow user self-registration"
      and presses "OK". The Reader reloads "Roles": a box "Field
      Correspondent" is there, unticked. Tick it and save: "Your changes have
      been saved.", and on the Journal Manager's Users & Roles screen
      ("Users" tab) the account is listed with the Reader and Field
      Correspondent roles (Rule 8b).
    - **The role closed again**: the Journal Manager unticks the option in
      the same window and presses "OK". The Reader reloads "Roles": the box
      is gone. Press "Save": the account is still listed with both roles; a
      role the tab does not show is untouched by Save (Rule 8b).
    - **The journal closed to registrations**: the Journal Manager chooses,
      under Settings › Users & Roles › Site Access Options, "The Journal
      Manager will register all user accounts. Editors or Section Editors may
      register user accounts for reviewers." (on a press "The Press Manager
      will register all user accounts…", on a preprint server "The Server
      Manager will register all user accounts.") and saves. The Reader
      reloads "Roles": none of the journal's roles has a box any more (Rule
      8a). Do not press "Save" there [A4](#a4).
    - **Control**: on that same tab the heading "Roles" and the "Reviewing
      interests" box are still there; only the role boxes are gone (Rule 8d).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - an interest added, removed or half typed on Roles and not saved, gone without a question on the next tab or a reload (Rules 2c, 2e): a fault, not a rule to hold in place; scenario 6 saves what it types
  - a word the box is suggesting, still being typed at "Save", left out although "Your changes have been saved." appears (Rule 8d): a fault too; the word scenario 6 leaves unfinished is new to the site
  - the first press on "Save" doing nothing when the tag of the word still being typed fills the line (Rule 8d): a fault too; scenario 6's three interests leave room on the line
  - the pending notice's "Cancel" dropping an unsaved "Phone" with no question (Rule 6e): a fault too; scenario 5 presses "Cancel" with nothing else typed
  - a profile whose ORCID iD is not verified, marked "(unauthenticated)" in the first contributor's "Edit" (Rule 7): scenario 12 reads a verified iD and none
  - a second API key made from a window opened before the first one, which ends the first (Rule 12b): it takes two windows open on the tab
  - an address another account has taken before "confirm" is opened, ending on a blank page with the request still pending (Rule 6g): a fault too, and it takes two users asking for the same address
- **Nothing new to test**:
  - a tab named in the site-level address kept on the forward to a one-journal user's profile (Rule 3; scenario 2 opens the site-level address with no tab named, and scenario 1 reads a tab named in a journal's address)
  - no submission or activity-log entry written by this page (*Side effects*): the log is a submission's, and reading its silence needs a submission and a positive control for nothing this page does
  - the browser's own leave-page question on reloading the page with an unsent "Phone" (Rule 2e; scenario 3 meets the same question on a link)
  - the leave-page question on "Delete" with an unsaved homepage and bio (Rule 9b; the question scenario 7 meets on an upload)
  - an address with a dot right before the "@" (Fields, "Email address"; the refusal scenario 3 reads for two dots together)
  - "Current password" alone left empty (Fields, Password tab; the sentence scenario 8 reads under an empty "New password")
  - an interest typed in other capitals, not suggested (Rule 8d; the exact match scenario 6 reads with "glac")
  - the Password tab's "Errors occurred processing this form" notice fading by itself with no further save (Rule 10a; scenario 8 watches the same notice fade after the valid save, which does not remove it)
  - "reject" on a request made on the site-level profile itself (Rule 6d; the same "Decline Invitation" page and button as scenario 5's request made inside a journal)
  - "View Profile" in the menu under the username on the journal's public pages (Rule 1; scenario 1's "Edit Profile" opens the same page)
  - a "Minimum password length (characters)" other than the default: the hint's and the refusal's number (*Settings* "Site password policy"; scenario 8 reads both at the default, and another number only re-words them)
- **Register carries it**:
  - A2 (an oversize .gif refused and the user's picture gone all the same; Rule 9a)
  - A4 (a closed journal still listed by name with no boxes, and "Save" on its Roles tab ending the user's roles in the one journal left open; Rules 8a and 8b; scenario 15 marks it)
  - A7 (the three password boxes taking 32 characters at most; Fields, Password tab)
  - A10 (a site-level request's message signing off "Array"; *Side effects*)
  - A11 (the typed passwords kept, a second "Save" refused, and the hint not shown again after a refusal under "New password", once a password change is saved; Rule 10b; scenario 8 marks it)
  - A12 ("Cancel" on the Password tab doing nothing; Rule 10c)
  - A14 (the "privacy statement" link opening "404 Not Found" at the site level, or where a journal's statement is empty; Rule 14)
  - A17 (the typed values dropped unasked by the next tab after a refused "Save"; Rule 2d; scenario 3 marks it)
  - A18 ("confirm" and "reject" landing an account with roles in more than one journal on the site-level profile; Rules 6c and 6d)
  - A19 (text typed only into "Signature", "Mailing Address" or "Bio Statement" lost unasked on the next tab, a reload or a link; Rules 2c and 2e)
  - A20 (an interest stored twice on the site listed twice for the account after a Roles "Save", and for a newcomer at registration; Rule 8d)
  - OPS2 (the "Change Email Address Invitation" template missing from a preprint server's list; *Side effects*)
  - A5 (the "role scheduled to begin" banner shown wherever the user has no role; Rule 13)
  - A6 (unticking a box ending a role a manager granted, without warning, an Author with a submission and a reviewer with an open request included; Rule 8b)
  - A8 (the confirmation message going to the current address, not the new one; Rule 6b; scenario 4 marks it)
  - A9 (the profile image and homepage shown on no reader-facing page; Rule 9d)
  - A13 (a new submission's first contributor getting the given-plus-family name, not the preferred one; Rule 4; scenario 12 marks it)
  - A21 ("confirm" and "reject" opened in another account's browser acting on the requesting account's address without a word; Actors row "Confirm or reject an email-address change")
  - A22 (boxes on Password, Identity, Contact and Roles not named by their labels for a screen reader; Fields, Password tab)
  - A23 (the email-change message greeting by given and family name; Rule 4)
  - A25 (another browser's first tab press or save failing after a password change; Rule 10b)
  - A27 (an API request with a key that is not in the form of one refused with an unfilled "{$error}"; *Side effects*, "On deleting an API key")
  - A28 (a "reject" link mailed before the site's upgrade ending on a blank page; Rule 6d)
- **No seed**:
  - no API secret configured: the API Key tab without its button, a stored key shown as "None" (Rule 12d; `api_key_secret`)
  - a Site Administrator on a site with a single journal at the site-level address (Rule 3)
  - a request lapsing after 3 days (Rule 6f; `expiration_days`)
  - a site with a single language: "Working Languages" hidden, and one box per multilingual field on the site-level profile (Rule 7; *Settings* "Languages"): changing the site's languages re-saves every journal on the install
  - the "Your role is scheduled to begin on {date}" banner, and the waiting role: left alone by "Save", started at once by its box on Roles (Rule 13): a dated, accepted role invitation
  - a single journal on the site accepting registrations: no "Register with other journals" link on any journal's tab (Rule 8c), which takes closing every other journal on the install
- **Owned by another feature**:
  - "Affiliation" beside a team member's name on the "Editorial Masthead" (Rule 7; *Journal identity & about pages*)
  - the bio statement under "Author Biography" on a published item's page (Rule 9d; *Article landing page & reading*)
  - an outstanding password-reset link dying with a password change (Rule 10b; *Login & sessions*)
  - the ORCID block on the Identity tab (*Settings*; *ORCID integration*)
  - the "Statistics report summary." row disappearing when the editorial-report email is off (*Settings*; *Notifications center & email preferences*)
  - a tick in "Do not send me an email for these types of notifications." dropped by the save that unticks its "Enable these types of notifications." box (Rule 11; *Notifications center & email preferences*, its Rule 5c)
  - a reworded "Change Email Address Invitation" sent for that journal's requests alone (*Side effects*, "On an email-change request"; *Emails management*)
  - the predefined messages that end with the signature, with the name although a signature is saved, or with neither (*Cross-feature interactions*, "Emails management"; *Tasks & discussions*, and *Stage participants* for "Notify")

## Findings register

Verdicts are the author's judgment (claude, 2026-09-03 and 2026-12-24),
unreviewed unless an entry notes otherwise; the team settles them on spec
review. The summary is sorted 🐞 → ❓ → ✅ and the entries below are the
source; badges, Impact and Basis:
[Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A2](#a2) | A .gif too large for the profile image is refused, yet the user's current picture is removed | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A4](#a4) | Saving Roles in a journal closed to registrations ends the user's roles in another journal, and journals that offer no role are still listed | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A7](#a7) | The Password tab's three boxes stop accepting input at 32 characters (the *Login & sessions* cap) | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A10](#a10) | An email change asked for on the site-wide Profile page sends a message signed "Kind regards, Array" | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A11](#a11) | After a successful password change, the profile's Password tab still holds the typed passwords | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A12](#a12) | "Cancel" on the profile's Password tab does nothing, and turns off the unsaved-change question | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A14](#a14) | On the site-wide Profile page, every tab's "privacy statement" link opens "404 Not Found" | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A17](#a17) | After a refused "Save" on the Profile page's Contact tab, another tab drops the typed values unasked | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A18](#a18) | "confirm" and "reject" land an account with roles in more than one journal on the site-level profile, outside the journal where it asked for the email change | 🐞 | minor | @jarda.kotesovec 2026-09-25 · risk accepted |
| [A19](#a19) | Text typed only into "Signature", "Mailing Address" or "Bio Statement" is lost with no question when another tab is pressed, or the page is reloaded or left | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A20](#a20) | After a newcomer registers with an existing reviewing interest, accounts that save their Roles tab list it twice | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A25](#a25) | After a password change, a page left open in another browser drops its next save or tab press instead of going to the Login page | 🐞 | medium · crash: script | issues (claude), 2026-10-15 — re-verified |
| [A27](#a27) | An API request with a malformed key is refused with "{$error}" where the reason should be | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A28](#a28) | An email-change "reject" link mailed before the upgrade ends on a blank error page, the request still pending | 🐞 | low · crash: server | issues (claude), 2026-12-08 — re-verified |
| [OPS2](#ops2) | A preprint server sends the email-change message but its emails list has no "Change Email Address Invitation" row to edit | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A5](#a5) | The "role scheduled to begin" banner shows in any journal where the user has no role, even when the waiting role is elsewhere, and gives the earliest waiting date on the site | ❓ | minor | claim check (claude), 2026-10-14 — widened |
| [A6](#a6) | A user can drop a Reader, Author or Reviewer role a manager gave them by unticking it; an Author is then locked out of My Submissions, and a reviewer out of an open review request, without warning | ❓ | user-visible | claim check (claude), 2026-12-24 — widened |
| [A8](#a8) | The email-change confirmation goes to the old address; the new address is never checked to exist | ❓ | user-visible | — |
| [A9](#a9) | The "Public" tab's image is shown nowhere; only the bio statement reaches readers, on a published item's page | ❓ | latent | — |
| [A13](#a13) | A new submission's first contributor gets the given-plus-family name, not the "Preferred Public Name" the hint promises for published work | ❓ | minor | — |
| [A21](#a21) | "confirm" or "reject" opened in a browser signed in as another account acts on the requesting account's email change, and neither person is told what happened | ❓ | minor | claim check (claude), 2026-12-24 — widened |
| [A22](#a22) | Several boxes of the Profile page are not named by their labels for a screen reader | ❓ | minor | claim check (claude), 2026-12-24 — widened |
| [A23](#a23) | The email-change message greets a user who has a "Preferred Public Name" by given and family name, unlike the other emails | ❓ | minor | — |
| [OMP1](#omp1) | A press offers "Chapter Author" and "External Reviewer" as self-service roles by default, not "Internal Reviewer" | ✅ | invisible | — |
| [OPS1](#ops1) | A preprint server has no reviewer role: its Roles tab offers "Reader" and "Author" only, above a "Reviewing interests" box | ✅ | invisible | — |

### All apps

<a id="a2"></a>
**A2 — A .gif too large for the profile image is refused, yet the user's current picture is removed** · 🐞 · low.
A user who chooses a .gif larger than 150 × 150 pixels as their
profile image, on the profile's "Public" tab, is refused with "The file
could not be uploaded or revised.", which is right. But the picture
they already had goes too: on the next reload "Profile Image" is empty
and its "Delete" button is gone, and nothing said so.

When the earlier picture was a .jpg or .png, both files stay on the
server and are still served: the refused .gif, and the earlier picture,
which the user now believes is gone. An earlier .gif is overwritten by
the refused one.

A .jpg or .png never meets this, because the browser cuts it to at most
150 pixels on each side before it is sent. The fix is a few lines in one
method.
Basis: probe, 2026-10-03; 2026-12-24. <sup>[f-a2](#fn-a2)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 corrects one sentence of the Summary: "Both files stay on the server and are still served" holds for an earlier .jpg or .png only; `PublicProfileForm::uploadProfileImage()` keeps one file name per type, so a refused .gif overwrites an earlier .gif, now seen on OJS, OMP and OPS, and that picture is lost for good (its Way round needs the user's own copy); the browser's cut is to 150 pixels on each side, not to 150 × 150 (2026-12-24)

<a id="a4"></a>
**A4 — Saving Roles in a journal closed to registrations ends the user's roles in another journal, and journals that offer no role are still listed** · 🐞 · medium.
When a journal's manager closes it to registrations ("The Journal
Manager will register all user accounts…" under Site Access Options) and
exactly one other journal on the site accepts registrations, a user who
presses "Save" on the Roles tab of their profile opened in the closed
journal is told "Your changes have been saved.", and their Reader,
Author and Reviewer roles in the open journal end silently, those a
manager gave them included. A reviewer then can no longer open a review
they were asked for there.

That tab has no "Register with other journals", so the open journal is
not offered there; with two or more other journals open it is, and
nothing ends. The user can tick the roles again on the open journal's
own profile, once they notice.

On any site where the closed journal sits beside other journals, it is
also still listed by name with nothing to tick under it: on other
journals' profiles under "Register with other journals", where that link
is there (it needs two journals open to registrations, Rule 8c), on the
site-level profile's Roles tab, and on the site-wide Register page under
"Which journals on this site would you like to register with?". A
visitor or a user reads it as a journal they could join, and finds no
way to.

A journal that keeps registrations open but has "Allow user
self-registration" off on its roles is listed the same way. The Register
page, which offers only Reader and Reviewer, lists it empty once those
two have self-registration off; the profiles, which also offer Author,
once Author has it off too. Saving the Roles tab in such a journal ends
nothing.
Basis: probe, 2026-10-13; 2026-12-24. <sup>[f-a4](#fn-a4)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 narrowed the listing: while exactly one journal on the site accepts registrations, no journal's own profile has "Register with other journals", the open journal's included (`UserFormHelper::assignRoleContent()`, `showOtherContexts`), so only the site-level profile and the site-wide Register page still name the closed ones, where the report's Summary has them on other journals' profiles "on any site"; a journal that is not public on the site is listed nowhere (2026-12-24)

<a id="a5"></a>
**A5 — The scheduled-role banner ignores which journal is open** · ❓ · minor.
The banner "Your role is scheduled to begin on {date}" (Rule 13) is shown on
the profile of any journal where the user holds no active role, as long as a
dated role is waiting to start somewhere on the site. A user invited to start
in journal B next month, who opens their profile in journal A where they were
never given anything, reads that "your role" in A is scheduled. The date
is the earliest start of any waiting role on the site: a user waiting to
start in journal F on 2026-10-23 and in journal G on 2026-11-13 reads
"Your role is scheduled to begin on 2026-10-23" on G's profile too.
Question: should the banner be limited to the journal the waiting role
belongs to? Lean: yes; the wording reads as being about the journal on
screen, the date can belong to another journal's role, and a one-journal
site never shows the difference.
Basis: probe, 2026-09-03; re-checked 2026-09-04 and 2026-10-14. <sup>[f-a5](#fn-a5)</sup>

<a id="a6"></a>
**A6 — A self-service box also revokes a manager's assignment** · ❓ · user-visible.
The Roles tab's boxes are ticked for roles the user holds, however they got
them. Unticking "Author", "Reviewer" or "Reader" and saving ends the role at
once, with no warning, even when a Journal Manager assigned it deliberately
(an editor who added a trusted reviewer, say). An Author with a submission in
progress who unticks "Author" is saved without a word; My Submissions then
answers "The current role does not have access to this operation." and the
submission cannot be opened until the box is ticked again, which restores
everything. A reviewer {OJS OMP} who unticks the reviewer role with a review
request open is not warned either: the request and "My Assignments as
Reviewer" answer the same sentence until the box is ticked again. In Users &
Roles that person is listed with an empty roles column.
Question: is self-removal of a self-registrable role intended, and should an
Author with live submissions, or a reviewer with an open review request, be
warned or refused? Lean: intended for the role itself (the box that grants can
revoke), but the silent lock-out of an author from their own submissions, or
of a reviewer from a review they were asked for, needs at least a warning.
Basis: probe, 2026-09-03; re-checked 2026-09-04 and 2026-12-24. <sup>[f-a6](#fn-a6)</sup>

<a id="a7"></a>
**A7 — Password boxes cut off at 32 characters** · 🐞 · medium.
The same defect as [Login & sessions A1](U01-login-and-sessions.md#a1),
reported with it. The profile's "Current password", "New password" and
"Repeat new password" boxes stop taking characters after the 32nd,
without a word, like every password box but the role-invitation
wizard's. A longer password is shortened here and again at sign-in, so
the two match, but nobody is told that the one they chose is not the one
they have.

A longer password set in the role-invitation wizard, the one place that
takes it whole, cannot be typed as "Current password" here, nor at
sign-in: the save is refused with "The current password you entered was
incorrect.", so that account cannot change its password on this tab.
Basis: probe, 2026-10-03; 2026-12-24. <sup>[f-a7](#fn-a7)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 added a case the report does not have: an account whose password is longer than 32 characters is refused on Profile › "Password" too, since "Current password" (`changePassword.tpl`, `maxLength="32"`) takes 32 of them; and its Summary's "nobody can have a password longer than 32 characters" contradicts its own exception, the role-invitation wizard (2026-12-24)

<a id="a8"></a>
**A8 — The confirmation goes to the old address** · ❓ · user-visible.
Saving a new email address sends "Confirm account contact email change
request" to the account's **current** address, and the on-screen notice says
an email "with directions on how to validate the changed email" has been
sent. Confirming from the old mailbox switches the account to the new address
without anyone having shown that the new address exists; a typo becomes the
account's sign-in address and its password-reset destination. A user who has
lost access to the old mailbox (the usual reason to change) cannot confirm at
all.
Question: which mailbox should confirm, the old one (proves the account
holder asked), the new one (proves the address works), or both? Lean: the new
one, or both; today's choice leaves the new address unverified and the
common case unserved.
Basis: probe, 2026-09-03; re-checked 2026-09-04. <sup>[f-a8](#fn-a8)</sup>

<a id="a9"></a>
**A9 — Most of "Public" is not shown anywhere public** · ❓ · latent.
Of the Public tab's three fields, only the bio statement reaches readers: a
published item's page prints it under "Author Biography". The image is shown
by no reader-facing page of a default install, the editorial masthead
included (which lists role, start year and name), and the homepage reaches
only the contributor record of a new submission (Rule 7).
Question: is the tab's name a promise the default theme should keep (masthead
portraits, a homepage link beside the biography), or a store for plugins and
themes? Lean: leave as is and accept; the biography and the
copy-into-contributor paths are the useful ones.
Basis: probe, 2026-09-03; re-checked 2026-09-04. <sup>[f-a9](#fn-a9)</sup>

<a id="a10"></a>
**A10 — An email change asked for on the site-wide Profile page sends a message signed "Kind regards, Array"** · 🐞 · low.
A user who asks for a new email address on the site-wide Profile page
gets the "Confirm account contact email change request" message at their
current address, and it closes "Kind regards," and then the word "Array".
The site's principal contact's name should be there. The same request
made on a journal's Profile page closes with the journal's contact name.

The confirm and reject links work and the change goes through; the
message only looks broken.

The site-wide Profile page opens from the site's own pages (its home
page, Administration) for a user with roles in two or more journals and
for the Site Administrator; on a site with one journal, only users with
no role in any journal are left on it.
Basis: probe, 2026-10-03. <sup>[f-a10](#fn-a10)</sup>

<a id="a11"></a>
**A11 — After a successful password change, the profile's Password tab still holds the typed passwords** · 🐞 · low.
A user who changes their password on the "Password" tab of their
profile sees "Your changes have been saved." at the top right, but the
tab is not cleared: the three boxes still hold the passwords just typed.
Pressing "Save" again is then refused with "The current password you
entered was incorrect.", since the boxes hold the old password; the new
one stays in force.

Two more things show when the change follows a refused attempt. The
refusal's "Errors occurred processing this form" notice stays above the
boxes until it fades on its own, about six seconds after the refusal.
And after a refusal with a sentence under "New password" ("This field is
required." included), the line there stays empty, with or without the
notice still on screen: the hint "The password must be at least 6
characters." comes back only when the page is reloaded or the tab
reopened. After a wrong current password alone the hint stays.
Basis: probe, 2026-10-15; 2026-12-24. <sup>[f-a11](#fn-a11)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 corrects when the hint goes missing: only after a refusal that stood under "New password" (one of the three sentences about the new password, or the browser's "This field is required."), where the report's Impact names "a wrong current password" as well; `ProfileTabHandler::savePassword()`, its Cause, is not touched (2026-12-24)

<a id="a12"></a>
**A12 — "Cancel" on the profile's Password tab does nothing, and turns off the unsaved-change question** · 🐞 · low.
On the "Password" tab of their profile, a user who has typed in the
three password boxes and presses "Cancel" under the form expects the
boxes to be emptied. Nothing visible happens: the typed passwords stay
in the boxes.

"Cancel" does turn off one thing: the question "The data on this form
has changed. Do you wish to continue without saving?", which the profile
asks when another tab is pressed while the boxes hold typed passwords.
After "Cancel", the next tab opens without it. The fix hides "Cancel",
as on the other profile tabs.
Basis: probe, 2026-10-03. <sup>[f-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — The preferred public name does not reach a new submission** · ❓ · minor.
"Preferred Public Name" is offered under the hint "Please provide the full
name as the author should be identified on the published work." Users &
Roles lists the user by it, in the language it was typed in. A new
submission's first contributor, though, is created as "Given Name Family
Name" with its own preferred-name box empty, so the name promised for
published work has to be typed again on every submission.
Question: should the first contributor inherit the profile's preferred
public name? Lean: yes; the hint promises exactly that, and nothing else on
the site uses the field for published work.
Basis: probe, 2026-09-03; re-checked 2026-09-04. <sup>[f-a13](#fn-a13)</sup>

<a id="a14"></a>
**A14 — On the site-wide Profile page, every tab's "privacy statement" link opens "404 Not Found"** · 🐞 · low.
Every tab of the Profile page ends with "Your data is stored in
accordance with our privacy statement.". On the site-wide Profile page,
which a user with roles in several journals opens from the site's own
pages, the link opens a "404 Not Found" page, from every tab.

The link leads to the site's own Privacy Statement, which stays empty
until the Site Administrator writes one under Site Settings, so the
page promises a statement it cannot show. Once one is written, the link
opens it. A journal's own Profile page does the same when the journal's
"Privacy Statement" is empty: the sentence is there and the link opens
"404 Not Found".
Basis: probe, 2026-10-03; 2026-12-24. <sup>[f-a14](#fn-a14)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 saw on screen, on OJS, OMP and OPS, what the report has as "read in the code": a journal's own Profile page whose "Privacy Statement" has been emptied still carries the sentence, and its link opens "404 Not Found"; the cause is `AboutSiteHandler::privacy()`, which answers an empty statement with not-found (2026-12-24)

<a id="a17"></a>
**A17 — After a refused "Save" on the Profile page's Contact tab, another tab drops the typed values unasked** · 🐞 · low.
On the Profile page's "Contact" tab, pressing another tab with unsaved
changes asks "The data on this form has changed. Do you wish to
continue without saving?". After a "Save" the server refuses, for
example with "The selected email address is already in use by another
user.", the question no longer comes. The tab still shows everything
the user typed, but pressing another tab opens it at once and discards
those values.

Nothing saved is lost, but every box changed on the tab (phone,
affiliation, signature, mailing address) has to be typed again.

On "Contact" two refusals lead here: an address already in use, and an address
with two dots together or a dot right before the "@" ("A valid email address
is required."). An address with no "@" or with a space, or an empty required
box, is stopped in the browser before anything is sent, and that path keeps
the question. The same code serves every refused save on the Profile page's
other tabs, and every older-style form that the server sends back after a
refusal, in a tab or in a window.
Basis: probe, 2026-10-03; 2026-12-24. <sup>[f-a17](#fn-a17)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 widened the reach: some malformed addresses do reach the server ("name..name@", "name.@", refused with "A valid email address is required."), and the next tab then opens unasked, where the report's Summary says a malformed address is stopped in the browser; the same loss was seen after a refused save on "Identity" and "Password"; its Cause (`ProfileTabHandler::saveContact()`, `AjaxFormHandler.handleResponse()`) is not touched (2026-12-24)

<a id="a18"></a>
**A18 — Confirming or rejecting an email change takes a multi-journal account out of its journal** · 🐞 · minor.
An account with roles in two journals, signed in at one of them, requests an
email change on that journal's Contact tab. "confirm", and "reject" followed
by "Confirm Decline Invitation", should each land on that journal's Contact
tab (Rules 6c and 6d). Both land on the site-level profile's Contact tab
instead (Rule 3): the page is titled with the site's name ("Profile | Open
Journal Systems", "Profile | Open Monograph Press" or "Profile | Open
Preprint Systems" on a test install) under the site's header, not the
journal's, with "Your changes have been saved." at the top right and the
right address in force. An account with a role in one journal lands on its
journal's Contact tab, because the site-level profile forwards it there
(Rule 3). The change completes; the user is taken out of the journal they
were working in. The landing moved with the upstream change of 2026-09-16,
the one that fixed [A3](#a3).
Since: 2026-09-16 · Basis: probe, 2026-09-17 (OJS); 2026-09-18 (OMP, OPS); 2026-12-24. <sup>[f-a18](#fn-a18)</sup>

> **Reviewed — @jarda.kotesovec, 2026-09-25**: confirmed 🐞, risk accepted.
> Ruling: the landing stays as it is; @asmecher closed the upstream issue
> (pkp/pkp-lib#13181, 2026-09-18) as "OK with the current behaviour", with
> a separate issue if it is ever reconsidered. The "reject" link in the
> shape mailed before the change, which ends in an error page, is not part
> of this entry and stays tracked as an open regression.

<a id="a19"></a>
**A19 — Text typed only into a rich-text box is lost unasked** · 🐞 · medium.
On the Profile page, text typed into "Signature" or "Mailing Address" on
Contact, or into "Bio Statement" on Public, with no other box changed, does
not count as a change. Pressing another tab opens it at once, with no "The
data on this form has changed. Do you wish to continue without saving?";
reopening the tab shows the saved text, and the typed text is gone. A reload
of the page, or a link to another page, asks nothing either. A change to any
plain box gets the question (Rule 2c), so a user who writes a signature or a
biography and moves to another tab before "Save" loses it without warning,
while a changed "Phone" beside it would have stopped them.

It is one fault of the shared form code, which never counts text typed into
a rich-text box as a change; the same loss on a reviewer's review and in the static page, custom
block, reviewer email and issue windows is reported with it
([Custom pages & blocks A19](U09-custom-pages-and-blocks.md#a19)), and so is
the loss in "Add discussion" and a discussion's "Add Message"
([Discussions](U37-tasks-and-discussions.md), its Rules 11e and 13g).
Basis: probe, 2026-10-02; 2026-12-24. <sup>[f-a19](#fn-a19)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 corrects one sentence of `docs/issues/U09-A19-static-page-content-change-lost-on-close.md`: "In every case the question is skipped only when a text box with formatting buttons is the one thing changed" is too narrow, since a change to "Reviewing interests" on Profile › "Roles" is lost unasked too, from another cause (`interestsInput.tpl` raises no change event); leaving the Profile page by a link was seen to lose a rich text as a reload does; its Cause (`FormHandler.tinyMCEInitHandler_`) is not touched (2026-12-24)

<a id="a20"></a>
**A20 — After a newcomer registers with an existing reviewing interest, accounts that save their Roles tab list it twice** · 🐞 · low.
On a Register page, the reviewing interests box takes a typed list. When
an interest after the first is typed with a space after the comma
("glacier, ethics") and the site already holds that interest, the site
stores it a second time. Typed without the space ("glacier,ethics"), or
first in the list, it is not stored again.

After that, any account that holds "ethics" and presses "Save" on its
Profile's "Roles" tab, even with nothing changed, is given both stored copies.
Its tab still shows "ethics" once, but a manager's "View more details" under
Users & Roles › "Edit" reads "ethics, ethics". An account that already exists
is not affected until it saves its own Roles tab; a newcomer {OJS OMP} who
types the interest first in the list is given every stored copy at
registration. Every further copy adds one more repeat at the next save.
Removing the interest and saving clears the account's repeats, but the copies
stay stored, and adding it again brings them all back.

A journal and a press ask for interests on their own Register page and on the
site-wide one; a preprint server only on the site-wide one
([Registration & account validation OPS1](U02-registration-and-account-validation.md#ops1)),
and it shows the fault too.
Basis: probe, 2026-10-15; 2026-12-24. <sup>[f-a20](#fn-a20)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 widened the reach: `setInterestsForUser()` gives a newcomer who types the interest first in the list every stored copy at registration, with no "Save" of the Roles tab, where the report's Summary says an account is not affected until that save; and removing the interest and saving does clear the account's own repeats until it is added again, now seen on OJS, OMP and OPS (2026-12-24)

<a id="a21"></a>
**A21 — "confirm" and "reject" opened in another account's browser act without a word** · ❓ · minor.
A person signed in as one account who opens the "confirm" link of another
account's pending email change (on a shared computer, say, or from a
forwarded message) switches that other account to its new address at
once, since the link alone decides (Rule 6c). They land on their own
profile's Contact tab, showing their own address, with no message at all:
nothing says that an address has changed, or whose. The same goes for
"reject": after "Confirm Decline Invitation" the request is discarded, and
the other account lands on its own Contact tab with no message.

In both cases the message goes to the account that made the request: its
next page, in its own browser, shows "Your changes have been saved.", with
nothing said about what changed.
Question: should a link opened by a different signed-in account say whose
address it changed, or ask to sign in as that account? Lean: yes, a
message naming the account; the switch itself is as designed.
Basis: probe, 2026-10-14; 2026-12-24. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — Several boxes of the Profile page are not named by their labels** · ❓ · minor.
On the Password tab a screen reader does not hear the boxes by the words
on screen: "Current password" has no name at all, and "New password" is
announced as its hint, "The password must be at least {N} characters.";
the third box is named by the line under it, "Repeat new password". A user
who relies on a screen reader cannot tell which box wants the current
password.

On the other tabs these boxes have no name at all: "Given Name", "Family
Name" and "Preferred Public Name" on Identity, "Affiliation" on Contact and
"Reviewing interests" on Roles. "Preferred Avatar Initials", "Email
address", "Phone", "Country" and "Homepage URL" are named by their labels.
Question: should every box of the profile be named by its label? Lean: yes.
Basis: probe, 2026-10-14; 2026-12-24. <sup>[f-a22](#fn-a22)</sup>

<a id="a23"></a>
**A23 — The email-change message greets a preferred name by given and family name** · ❓ · minor.
For an account with a "Preferred Public Name", the "Confirm account
contact email change request" message shows the preferred name in its
From line, but its To line and its greeting use the given and family
name ("Dear {given name} {family name},"). The editorial decision
emails greet the same account by the preferred name (Rule 4).
Question: should the email-change message greet by the preferred name,
as the other emails do? Lean: yes; the field exists so the user is
addressed that way.
Basis: probe, 2026-10-14. <sup>[f-a23](#fn-a23)</sup>

<a id="a25"></a>
**A25 — After a password change, a page left open in another browser drops its next save or tab press instead of going to the Login page** · 🐞 · medium · crash: script.
A password change signs the account out of its other browsers. In such a
browser, a back-office page left open fails on the first thing it loads
or saves without a reload, and nothing says that the session has ended:

- "Save" on a settings form, such as Settings › Journal › "Masthead",
  shows "Saved", but nothing is stored.
- A decision's "Record Decision" ("Decline Submission", say) shows
  "Submission Declined" with "All notifications have been sent, except any
  you chose to skip.". The submission is still active, no email went out,
  and after signing in again "Decline Submission" is still offered.
- The submission wizard's footer reads "Last saved … ago" for the first
  change, which is not stored: reloaded then, the page has lost it without
  a word. If the author types on, the next saves fail as after a sign-out
  in another tab, and "Unsaved Changes" offers the text back after signing
  in ([Submission wizard](U21-submission-wizard.md), its Rule 9d).
- On the Profile page, a tab press throws a JavaScript error: the tab is
  marked open and its area keeps what it last showed there (empty for a
  tab not opened there before). A "Save" there stays greyed with its
  spinner turning and stores nothing. "Save for Later" and "Submit Review"
  on a reviewer's review {OJS OMP} do the same; after signing in again the
  step is empty.
- A list's "Search", such as on Settings › Website › Plugins, keeps its
  spinner turning and the list does not change.

What was typed in that first save is not stored; a reload shows the Login
page. A second press is refused in words that differ by page: the alert "Login
required." on the Profile page; "The form could not be submitted. You may have
been logged out. Please reload the page and try again." on "Masthead"; the
alert "The current role does not have access to this operation." on "Plugins"
([→ Login & sessions A16](U01-login-and-sessions.md#a16)).

Every way an account's own password changes does this: on the Profile
page, on one's own row in Administration › Hosted Journals › "Settings
wizard" › "Users", through "Reset Password" from the email, and at sign-in
when asked to. A password someone else sets there raises "Login required."
at the open page's first press, with no script error.
Basis: probe, 2026-10-15; 2026-12-24. <sup>[f-a25](#fn-a25)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 saw on screen, on OJS, OMP and OPS, what the report has as a code reading: "Record Decision" reports a decline as recorded and its emails as sent while nothing was recorded or sent, the walk the report's Impact names as what would raise its medium (lean: high, the severity to be set again); the submission wizard reads "Last saved … ago" for a change that is not stored; "Save for Later" and "Submit Review" (OJS, OMP) hang and store nothing; and "under Users & Roles" is on 3.5 one's own row in Administration › Hosted Journals › "Settings wizard" › "Users" (2026-12-24)

<a id="a27"></a>
**A27 — An API request with a malformed key is refused with "{$error}" where the reason should be** · 🐞 · low.
An application that sends the REST API a key that cannot be decoded (a
made-up string, or a real key cut off after its second dot-separated
part) gets a 400 answer reading "The apiToken could not be decoded
because of the following error: {$error}". "{$error}" stays as it is,
where the reason should be, so the developer is not told what is wrong
with the key.
Since: 2023-10-13 (3 years) · Basis: probe, 2026-10-21. <sup>[f-a27](#fn-a27)</sup>

<a id="a28"></a>
**A28 — An email-change "reject" link mailed before the upgrade ends on a blank error page, the request still pending** · 🐞 · low · crash: server.
When a user asks for a new email address on their Profile, the account's
current address receives a message with two links: "confirm" makes the
change, and "reject" turns it down. "Reject" opens a page headed
"Decline Invitation". If the message was mailed before the site
upgraded to a release with this change (3.5.0-6 or later), its
"Confirm Decline Invitation" button fails on the server: a blank page,
and the request stays pending.

Nothing changes on the account: the address changes only through that
same message's "confirm" link, which still works after the failed
reject. The request lapses after three days by default, and the account
holder can discard it sooner with "Cancel" on Profile › Contact.

It needs a journal, press or server with fewer interface languages than
its site, such as an English-only journal on a site with English and
French. Messages mailed after the upgrade are not affected, so a site
is exposed only for the three days after its upgrade.
Since: 2026-09-16 (pkp/pkp-lib#13181) · Basis: probe, 2026-09-18 (OJS, OMP, OPS); 2026-09-25 (OJS); 2026-12-08 (OJS, OMP, OPS). <sup>[f-a28](#fn-a28)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — A press's self-service roles** · ✅ · invisible.
By default a press's Roles tab offers "Reader", "Author", "Chapter Author"
and "External Reviewer", not "Internal Reviewer", which the press's default
roles mark closed to self-registration (Rule 8a). The same machinery
as a journal's, with the press's own role roster.
Basis: probe, 2026-09-03; re-checked 2026-09-04. <sup>[f-omp1](#fn-omp1)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server has no reviewer role** · ✅ · invisible.
A preprint server's default roles include no reviewer role, so the Roles tab
offers "Reader" and "Author" only. The "Reviewing interests" box under them
is there all the same, and "Save" keeps what it holds, though a preprint
server has no review to have interests for. The site-wide Register page asks
the same stray question, which is
[that spec's finding](U02-registration-and-account-validation.md#ops1).
Basis: probe, 2026-10-13 (the walk of that finding's report); 2026-12-24. <sup>[f-ops1](#fn-ops1)</sup>

<a id="ops2"></a>
**OPS2 — The email-change template is hidden on a preprint server** · 🐞 · medium.
A preprint server sends "Confirm account contact email change request"
exactly as a journal does, but its Manage Emails list (Settings › Workflow ›
Emails › "Add and edit templates") has no "Change Email Address Invitation"
row, so a Preprint Server Manager cannot review or reword the message; a
journal and a press list it with an "Edit" button. The same cause hides the
role-invitation template there ([User invitations
OPS1](U06-user-invitations.md#ops1)). It is one of nine emails a preprint
server sends that its Manage Emails list leaves out, all from one cause: the
preprint server keeps its own list of emails, and the shared emails added
since 3.4 never joined it.
Basis: probe, issue report walk, 2026-10-02. <sup>[f-ops2](#fn-ops2)</sup>

### Retired

<a id="a16"></a>
**A16 — A verified ORCID does not reach a new submission's first contributor** · ✅ · retired. Not on this version.

<a id="ops3"></a>
**OPS3 — On a preprint server, saving the Profile's Roles tab erases the account's reviewing interests** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — A Profile page whose session has ended answers each press with the alert "##user.authorization.userRequired##"** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13862).

<a id="a24"></a>
**A24 — The Profile page's Contact tab sometimes logged a script error** · ✅ · retired. Fixed upstream (`pkp/pkp-lib#13381`, for `pkp/pkp-lib#13180`).

<a id="a1"></a>
**A1 — Site-level address loses its tab for a one-journal user** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13181).

<a id="a3"></a>
**A3 — The "reject" link of a site-level email change crashes** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13181).

<a id="a15"></a>
**A15 — A refused homepage's sentence outlives the corrected save** · ✅ · retired. Not reproduced.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-24: OJS
`f773b2bdae`, OMP `2b54ca034`, OPS `a01504111a`, all three with lib/pkp
`f8d3de8bd3`; lib/ui-library `0f33b2fc` on OJS and OMP, `71c96fb7` on OPS.
Labels are resolved app locale first, then lib/pkp. The probes dated
2026-09-03 to 2026-12-08 were driven on the apps' development line unless
a note names `stable-3_5_0`; they stay as the history of a claim. The issue
reports' walks, named in the register's notes, ran on this version too.
The probes dated 2026-12-24 all ran on this version, with the kept scripts
`K1/k1.js` to `K4/k4.js` under
`lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/`; where one
of them differs from an earlier probe, the 2026-12-24 one holds.

<a id="fn-a"></a>
**a** — Page: `PKP\pages\user\ProfileHandler::profile()` (op `user/profile`,
`_isBackendPage`, template `lib/pkp/templates/user/profile.tpl`, heading
`user.profile` "Profile"), guarded by `PKPSiteAccessPolicy` with
`SITE_ACCESS_ALL_ROLES` plus `UserRequiredPolicy`; signed out, the denial
lands in `PKPUserHandler::authorizationDenied()` → `Validation::redirectLogin()`
(the interrupted-visit path of *Login & sessions*). `user/index` redirects to
`profile`. Tabs: `PKP\controllers\tab\user\ProfileTabHandler` (ops `identity`,
`contact`, `roles`, `publicProfile`, `changePassword`, `notificationSettings`,
`apiProfile` and their `save…` twins), itself guarded only by
`UserRequiredPolicy` and always acting on `$request->getUser()`, so no
address reaches another account. **Chain check**: each app subclasses
`PKPUserHandler` as `APP\pages\user\UserHandler` — OJS adds subscription and
payment ops only (*Subscriptions & open access control*), OMP adds nothing,
OPS overrides only an incomplete-setup check; `ProfileHandler`,
`ProfileTabHandler`, every form class in `lib/pkp/classes/user/form/` and
every template under `lib/pkp/templates/user/` is shared with no app
override (OPS's `templates/user/notificationSettingsForm.tpl` is a one-line
pass-through include). Entry points: `TopNavActions.vue` menu entry
`user.profile.editProfile` "Edit Profile" → `user/profile`; the front-end
user navigation menu's item `common.viewProfile` "View Profile"
(`NavigationMenuItem::NMI_TYPE_USER_PROFILE`, seeded under the signed-in
user's name in each app's `registry/navigationMenus.xml`; *Navigation menus
& site chrome*);
`userRegisterComplete.tpl` "Edit My Profile"; `unsubscribeNotificationsForm.tpl`
and `…Result.tpl` link to `user/profile`. The `User::Identity::BeforeFields`,
`User::Contact::BeforeFields`, `User::ChangePassword::BeforeFields`,
`User::APIProfile::BeforeFields` hooks and the `apiKeyActions` template block
(upstream 2026-08-27, "Support openid hooks") are plugin hook points that
render nothing by themselves. Live-probed 2026-09-03, OJS, OMP and OPS
(Rule 1; Actors rows 1–2, 5): "Edit Profile" and "View Profile" both land on
"Profile" in the editorial layout with the seven tabs and Identity open; the
anchors `identity` … `apiSettings` open their tabs and a nonsense name opens
Identity silently; signed out, the address shows the Login page with a
`source` parameter and continues to the named tab; every level from
`reader.rosa` to `admin` sees the same seven tabs and no banner. The
unsubscribe page's link to `user/profile` is a template fact only: no
notification mail with an unsubscribe link was opened in the 2026-09-04
check, so the body no longer names that page (settle it by opening the
unsubscribe link of any notification email and reading where it leads).
Live-probed 2026-09-04 (claim check), all three apps (Rule 1; Actors rows 1–2, 5; Rule
13): holds; `user/profile/2`, `user/profile/identity/2` and
`user/profile?userId=2` all opened the session's own account; the
registration completion page's "Edit My Profile" landed on Identity; while
impersonating ("Login As" from Users & Roles), "Edit Profile" opened the
impersonated user's profile and a name saved there was that user's.

<a id="fn-b"></a>
**b** — Tabs are jQuery UI tabs (`$.pkp.controllers.TabHandler`) loaded per
tab from the component ops above; each form is an `AjaxFormHandler`, so a
save re-renders only the tab: a `JSONMessage(true)` with no content leaves
the form as is and triggers `notifyUser`, which fetches the trivial
notification created by every `save…` op (`common.changesSaved` "Your changes
have been saved."), shown by the tab's `inPlaceNotification`; a validation
failure returns the re-rendered form with errors. `saveIdentity` additionally
sends a `refreshForm` event with the re-fetched form. Tab from the address:
`ProfileHandler::profile()` takes the first path element as an anchor and
redirects to `user/profile#{tab}`; `TabHandler` selects the tab whose
`a[name]` matches the hash. Site level: with no context, `profile()` counts
`ContextDAO::getAvailable($userId)` (journals where the user holds an active
role, or every journal, a disabled one included, for a Site Administrator);
exactly one →
`$request->redirect($firstContext->getPath(), 'user', 'profile', $args)`, the
tab name passed as the path since lib/pkp `78d439c8b8` (2026-09-16; `aeac6f75cf`
on the development line; before it
the name went into the `params` slot, the retired finding A1), so the
journal-level request runs the anchor redirect above; otherwise the site-level page renders with
`$currentContext` unset (roles inline, `IdentityForm::fetch()` skips ORCID
without a context, notification settings keyed on `contextId = null`).
Live-probed 2026-09-03, all three apps (Rules 2–3): the saved message is
the top-right `.app__notifications` toast "Your changes have been saved."
(with "×" / "Close") on Contact, Roles, Public, Notifications and API Key;
Identity renders it in its `#identityFormNotification` block, gone once the
tab is reopened, and shows no toast at all (live-probed 2026-09-04: none
within 6 s, three timed runs per app); the API Key tab renders it in
`#apiProfileNotification` after Create and Delete (note h); the Contact
tab's "Cancel" of a pending change renders it in-tab only, and on OMP one
2026-09-04 run also rendered the in-tab block beside the toast after an
email-change request (OJS and OPS the toast only; one run, so the body
does not claim it); the Password tab's refusals render in an in-tab
`.pkp_notification` headed "Errors occurred processing this form"; a
browser-side refusal ("This field is required.", "Please enter a valid email
address.", "Please enter a valid URL.") sends no request and puts a
`label.error` directly under the box; the server's "The selected email
address is already in use by another user." comes back as a toast and as the
Email box's label (asterisk kept) with the phone change of the same save
lost. A one-journal user at `index/user/profile/roles` was forwarded that
day to `{journal}/user/profile?0=roles` with Identity open (the retired
finding A1; the 2026-09-18 probe below replaces this read); a two-journal user
stays site-level with the journals inline and no ORCID block. Live-probed 2026-09-04 (claim check), all three apps (Rules 2–3): holds; `admin` on fleets holding
16 / 11 / 20 journals stays site-level (the one-journal administrator:
the 2026-12-24 probe below); the
site-level Identity tab showed one box per site language (two on the
fleets) and no ORCID block; the one-journal forward also dropped
`notificationSettings` that day. Live-probed 2026-09-18, all three apps, two
runs each on fresh scratch contexts (Rule 3; OJS at lib/pkp `14473fe784`, OMP
and OPS at `1bcd4dd55f`, all carrying `aeac6f75cf`; the kept script
`shared/playwright/checks/sync/pkp-lib-13181/a1-a3-redrive.js`): a one-journal
author signed in at the site level and opening `index/user/profile/roles`,
`/contact`, `/notificationSettings` or `/publicProfile` went 302 →
`index/en/user/profile/{tab}` 302 → `{context}/user/profile/{tab}` 302 →
`{context}/user/profile` 200 and ended on `{context}/user/profile#{tab}` with
that tab open (Roles, Contact, Notifications, Public), the page titled
"Profile | {the context's name}"; `index/en/user/profile/roles` the same;
`index/user/profile` ended on `{context}/user/profile` with Identity open; no
address read `?0=`. The two-journal control stayed at
`index/en/user/profile#{tab}` with the named tab open, titled "Profile | Open
Journal Systems" / "Profile | Open Monograph Press" / "Profile | Open Preprint
Systems". Live-probed 2026-09-04, all three apps (Rule 2,
scenario 3): pressing another tab while the open tab held an unsaved change
(on OJS the phone change of a refused Contact save; on OMP and OPS an
unsaved Phone change, then the Identity tab) raised the browser's own
`confirm()` "The data on this form has changed. Do you wish to continue
without saving?" (`form.dataHasChanged`, raised by
`TabHandler.tabsBeforeActivate` when the tab's form has
`formChangesTracked` set); Cancel kept the tab, OK moved on and the change
was gone. Mechanism (not driven as such): a submit clears the flag before
the request goes out (`FormHandler.submitFormWithValidation`), which is why
a tab whose last save succeeded asks nothing. Live-probed 2026-09-04 (claim
check, twice on each of the three apps; Rule 2, scenario 3): whether the
question is asked after a refused save depends on whether the save ever
left the browser. Country set to the blank entry, phone changed, Save: no
`save-contact` request, "This field is required." under the dropdown, and
"Roles" or "Public" then raised the same `confirm()` "The data on this form
has changed. Do you wish to continue without saving?" (Cancel kept the tab
with the blank country and the typed phone; OK opened the other tab, and
Contact reopened showed the saved country and phone). Another account's
address typed into "Email address", phone changed, Save: one POST to
`profile-tab/save-contact` (HTTP 200, the refusal inside the form JSON),
the tab re-rendered with "The selected email address is already in use by
another user." as the toast and the box's label and the typed values still
in the boxes, and "Roles" or "Public" then raised no dialog of any kind:
the other tab opened at once, and Contact reopened showed the account's own
address and the saved phone. A phone typed into that re-rendered tab after
the refusal raised the `confirm()` again (Cancel kept it, OK lost it), so
the tab that comes back from a server refusal tracks changes from scratch,
and a successful save's positive control still asked nothing. Live-probed
2026-09-28, all three apps, two runs each on fresh scratch contexts, as a
scratch author and a scratch section editor (Rules 2c and 2e; A19): an
unsent "Phone" alone, an unsent "Homepage URL" alone, and "Signature" with
"Phone" in either order each raised the same `confirm()` on pressing
"Identity" (Cancel kept Contact with every typed value, "Signature"
included; OK opened Identity and Contact reopened with both boxes as saved);
text in "Signature", "Mailing Address" or "Bio Statement" alone raised
nothing (note f-a19). Reloading the page with "Phone" typed and left raised
the browser's `beforeunload` dialog (Playwright reports no message; the
wording is the browser's), answered to leave, and Contact then showed the
saved, empty phone; with only "Signature" typed the reload raised no dialog
and the text was gone. Mechanism: `SiteHandler.pageUnloadHandler_` asks
for any form that has raised `formChanged`. Live-probed 2026-10-14 (drift sweep), all three
apps, two runs each (Rules 2b, 2f; the kept script
`shared/playwright/checks/U03/SW1/sw1.js`): a French "Family Name"
("Famille") saved with the French "Given Name" empty came back with the
in-tab `.pkp_notification` "Errors occurred processing this form" holding
"You have added a family name for a language that is missing the given
name. Please add a given name for this language.", the same sentence
again in the form (read that day as under "Given Name"; on this version
it stands in place of the label "Family Name"), and nothing saved (empty
after a reload); each tab press sent its own `GET
…/profile-tab/<op>`, and a "Roles" box ticked and saved left the
"Notifications" tab's groups and rows as they were (no tab shows a value
another tab saves, so the 2026-09-03 clause about a change showing on
another tab once reopened is withdrawn). Live-probed 2026-12-24 (claim check), all three apps, two runs each (Rules 2a–2e, 3; `K1/k1.js`, parts `feedback`, `leave`, `one`):
the message's place, with windows 500, 900 and 2400 pixels high. Identity:
top right at 500, in the tab at 900 and 2400; Contact: top right at 500 and
900, in the tab at 2400, a saved change and a refusal alike; Roles, Public,
Notifications and a saved password: top right at every height; a refused
password and API Key's create and delete: in the tab at every height. The
top-right message was gone about 5 s after it appeared or on its "Close"
("×"), the one in the tab after about 6 s. Cause:
`NotificationHandler.visibleWithoutScrolling_()` (lib/pkp
`js/controllers/NotificationHandler.js`) shows the message in place only
when the middle of the tab's own message element is inside the window, and
hands it to the page otherwise; so a test keeps the window height fixed or
reads either place. A refusal on Identity stood in the label's place:
"You have added a family name for a language that is missing the given name.
Please add a given name for this language." for "Family Name", "A given name
is required. (English)" for "Given Name". Leaving: "Reviewing interests" on
Roles, a tag added or half typed, raised no question on a press on
"Identity" and was gone, a tag removed likewise, and a reload with a tag
added or removed asked nothing (`K3/k3.js`, part `interests`), while a
Roles box did raise it;
`form/interestsInput.tpl` raises no change event for the form to count
(code). By a link (the journal's name at the top left): with "Phone" typed
the browser's leave-page question, with "Signature" alone none and the text
gone, with nothing typed none. The single-journal site: a copy of each
app's database with its own server, the other journals removed there:
`admin` at `index/user/profile/roles` and `/contact` ended on the journal's
profile with that tab open; with several journals `admin` stayed at the site
level. In the code `ContextDAO::getAvailable()` limits a signed-in user's
list by role alone, never by whether a journal is enabled.

<a id="fn-c"></a>
**c** — `PKP\user\form\IdentityForm` (`user/identityForm.tpl`): username as
plain text (`$username|escape`); `givenName` `FormValidatorLocale` required
in the **site** primary locale (`user.profile.form.givenNameRequired`),
which `IdentityForm` also adds to the form's languages
(`addSupportedFormLocale()`), while the template marks the box of the form's
primary language as required, the check the browser makes;
`familyName` custom check that every locale with a family name has a given
name (`user.profile.form.givenNameRequired.locale`); `preferredPublicName`
multilingual; `preferredAvatarInitials` `maxlength="2"`, upper-cased on
`keyup` in the template and again server-side (`Str::upper`, trimmed).
Display name: `PKP\identity\Identity::getFullName()` returns the
`preferredPublicName` in the current locale when non-empty, else given +
family (falling back to the site primary locale). Initials:
`Identity::getDisplayInitials()` — the preferred initials, else the first
character of the localized given and family names, else the first character
of the email, upper-cased; delivered to the top bar as `pkp.currentUser.initials`
(`PKPTemplateManager`) and rendered by `InitialsAvatar`. ORCID block:
`IdentityForm::fetch()` assigns `orcidEnabled` only with a context and
`OrcidManager::isEnabled()` (*ORCID integration*). Live-probed 2026-09-03,
all three apps (Rules 4–5; Fields Identity): the username is plain text; a
cleared given name is refused in the browser with "This field is required."; a family name saved
with its given name cleared in that language is refused with "You have added
a family name for a language that is missing the given name. Please add a
given name for this language."; the initials box takes `z`, `q` as "ZQ" and
refuses a third letter; blank initials give "UB" for "Ulla Bergmann-Kept"
and "U" once the family name is cleared; the email-initial case cannot be
reached through the screen (a given name is required). After a reload the
top bar's user button reads the avatar initials and the username twice
(`TopNavActions.vue` renders `currentUser.username`, never `fullName`), and
the reader-facing header's user menu is the username with a count; Users &
Roles lists "Dr. Ulla P. Bergmann-Pub" (the preferred public name) while the
new submission's Contributors step lists "Ulla Bergmann-Kept" (A13). The
hint's apostrophe is typographic ("you’d"). Live-probed 2026-09-04 (claim check), all
three apps (Rules 4–5; Fields Identity): holds, with one precision — with
"Dr. Ulla P. Bergmann-Pub" in the English box only, Users & Roles in the
English UI listed that name and in the French UI (`fr_CA`) "Ulla Bergmann"
(given + family taken from English, the French names being empty), because
`getFullName()` reads `preferredPublicName` per locale; the "Decline
Submission" email opened "Dear Dr. Ulla P. Bergmann-Pub,". Live-probed 2026-12-24 (claim check), all three apps, two runs each (Fields Identity; `K1/k1.js`, parts `forms`, `checks`): on a scratch
journal with French as its primary and only form language, on a site whose
primary language is English, the French box came first and required
("This field is required.", nothing sent); a second box "(English)" opened
in the panel, and emptied it was refused with "A given name is required.
(English)"; an account with an English name only could not save its
initials until a French given name was typed; Contact there showed French
boxes alone. "Given Name" filled with spaces on an English journal was sent
and refused with the same sentence. 255 characters were kept, the 256th
cut.

<a id="fn-d"></a>
**d** — `PKP\user\form\ContactForm` (`user/contactForm.tpl`): checks
`FormValidatorEmail` required (`user.profile.form.emailRequired`), `country`
required (`user.profile.form.countryRequired`), and a custom uniqueness check
against `Repo::user()->getByEmail($email, true)`
(`user.register.form.emailExists`); `phone` `maxlength="24"`; `signature`
and `mailingAddress` rich textareas; `locales[]` from
`Site::getSupportedLocaleNames()`, block guarded by `count > 1`; `locales`
are stored on the user (`User::setLocales`) and never consulted for the UI
locale, which comes from the session. Email change: `execute()` compares the
posted email with the stored one and passes `emailUpdated` to
`BaseProfileForm::execute()`, which saves the user, refreshes the current session
and calls `PKPSessionGuard::invalidateOtherSessions()`, then creates a
`ChangeProfileEmailInvite` (payload `newEmail`) and `invite()`s it: expiry =
now + `[invitations] expiration_days` (default 3,
`Invitation::DEFAULT_EXPIRY_DAYS`), mail `ChangeProfileEmailInvitationNotify`
(template key `CHANGE_EMAIL`, subject `emails.changeProfileEmailInvitationNotify.subject`,
body with `{$acceptInvitationUrl}` / `{$declineInvitationUrl}` /
`{$newEmail}`), recipient `Invitation::getMailableReceiver()` = the user's
**current** email (finding A8), sender `->sender($request->getUser())`, i.e.
the user's own name and address in From. `fetch()` looks up a `stillActive()`
(not expired, not handled) invitation of type `changeProfileEmail` for the
user and assigns `changeEmailPending` = its `newEmail`, which renders the
`user.pendingEmailChange` notice, the hidden `pendingEmail`, the
`name=action value=cancelPendingEmail` "Cancel" submit button and
`readonly` on `email`. Cancel: `ProfileTabHandler::saveContact()` sees
`action == cancelPendingEmail` → `ContactForm::cancelPendingEmail()` marks
the invitation DECLINED (no mail). Links: `invitation/accept?id&key` →
`ChangeProfileEmailInviteRedirectController::acceptHandle()` (pending only,
else 404 → the unavailable page when the key matches) → `finalize()` sets
the user's email and marks ACCEPTED, then redirects to `user/profile/contact`
(no login policy on `InvitationHandler`, so the key alone confirms; the
profile redirect then demands sign-in). `invitation/decline` →
`InvitationActionRedirectController::declineHandle()` renders
`invitation/declineInvitation.tpl` (`invitation.decline.confirm.title`,
`.description`, button `invitation.decline.confirm`) whose POST
`confirmDecline` marks DECLINED and redirects to `user/profile/contact`;
until lib/pkp `4d9ec3cbd0` (2026-09-16) `declineHandle()` dereferenced
`$request->getContext()` unguarded (the retired finding A3; it now reads
`$this->invitation->getContextPath()`). `CHANGE_EMAIL` is seeded in all three apps' `registry/emailTemplates.xml`
and listed in the shared `mail/Repository::map()`. Affiliation on the
masthead: `frontend/pages/editorialMasthead.tpl` prints
`$mastheadUser['user']->getLocalizedData('affiliation')` and a verified ORCID.
Copy into a submission: `Repo::author()->newAuthorFromUser()` copies given
and family names, biography, affiliation (through
`Repo::affiliation()->migrateUserAffiliation()`), country, email and URL,
then the ORCID iD through `setVerifiedOrcidOAuthData($user->getAllData())`,
which copies `orcid`, `orcidIsVerified` and the token fields (`HasOrcid`;
lib/pkp `5113eebef4`, 2026-04-01, pkp/pkp-lib#12476); `FieldOrcid.vue` draws
"Delete" when the contributor has an iD and "Request verification" when it
has none; it never reads `preferredPublicName` (finding A13).
Label: the box's label is `user.email`, which lib/pkp defines twice,
"Email address" in `locale/en/common.po` and "Email" in
`locale/en/user.po`; the screen shows the first. Live-probed 2026-09-28,
all three apps, two runs, as `author.alex` (Fields Contact): the box is
labelled "Email address" with the asterisk (accessible name `Email
address*`); the refusal's label text was not driven that day.
Signature in emails: `SenderEmailVariable` exposes the sender's
`getSignature($locale)` as the sender-signature variable. Live-probed
2026-09-03, all three apps (Rules 6–7; Fields Contact; Side effects): a
scenario-seeded user has no Country, so the Contact tab refuses every save
with "This field is required." under the dropdown until one is chosen; Phone
keeps 24 of 30 typed characters; Mailing Address has one box; "Working
Languages" lists "English" and "French" (the site's two languages) and
ticking changes nothing on screen. Email change: one mail, subject "Confirm
account contact email change request", From `Probe Dee <old address>`, To
the same, none to the new address; a second request from the new address
goes to that address; the second browser's tab press and full page load
both still worked after the request (read then as
`invalidateOtherSessions()` not ending it; diagnosed below as the
remembered sign-in); "confirm" lands on
`user/profile#contact` with the new address editable and a "Your changes
have been saved." toast, signed out via `login?source=…/user/profile/contact`
with the address already switched; "reject" shows "Decline Invitation" /
"Are you sure you want to decline this invitation? Confirm the decline by
clicking the button below." / "Confirm Decline Invitation" signed in or out,
and the button sends a signed-out visitor to the Login page after
discarding; a used, cancelled or declined link shows "Invitation
Unavailable" ("This invitation is no longer available. It may have already
been accepted, declined, or expired. Please contact the journal manager for
further assistance.", "journal manager" on all three apps); the tab's
"Cancel" posts the same `save-contact` op and answers the generic saved
toast; the pending notice reads exactly `You have requested a change of your
email to "<new>". We have already sent you an email with directions on how
to validate the changed email.`; the text body ends "Kind regards, Site Admin"
(`{$SITECONTACTNAME}`) at journal level and "Kind regards, Array" at site
level (A10). Signature: a section editor's saved signature ended the
prefilled "Notify Authors" body of "Decline Submission" (OJS, OPS) and "Send
to External Review" (OMP); the Participants "Notify" dialog composed no
signature. Contributor copy seen in the wizard's "Edit" dialog: names,
email, bio and homepage filled, "Country *" and the affiliation box empty as
they were on the profile, no ORCID box (ORCID off on the scratch context).
Masthead: the roster users carry no affiliation, so the masthead showed
role, year and name only. Live-probed 2026-09-04 (claim check), all three apps (Rules 6–7;
Fields Contact; Side effects): holds; the contributor dialog showed
"Country *" filled and "Probe University K2" in its Affiliations table, and
for an account with a verified ORCID (the masthead printing its icon) only
the "ORCID iD" paragraph with "Request verification" (the development line's
copy, which leaves the iD out; the 2026-12-24 probe below for this version); the masthead
showed "Masthead University K2" under the section editor's name; the text
body opens "Dear Dee Probe," before "You are receiving this email…"; the
signed-in "confirm" and "reject" landings both carry the saved toast, while
"Cancel" answers the in-tab block only. Live-probed 2026-10-14 (drift sweep), all
three apps, three runs each (Rule 6f; the kept script
`shared/playwright/checks/U03/SW1/sw1.js`): the lapse, with a pending
request's `invitations.expiry_date` moved one hour into the past on
scratch data: Contact showed no notice and an editable box with the
current address, a new address could be typed, and both emailed links
showed "Invitation Unavailable" ("This invitation is no longer available.
It may have already been accepted, declined, or expired. Please contact
the journal manager for further assistance."); the invitation row still
read PENDING. Live-probed 2026-10-14 (drift sweep), all three apps, two
runs each (Side effects; the kept script
`shared/playwright/checks/U03/SW3/sw3.js`): a scratch journal seeded with
the principal contact "Ursula Contactacdi" (`context.contactName`) mailed
a text body ending "Kind regards," then "Ursula Contactacdi", while the
site's own contact read "Open Journal Systems" / "Open Monograph Press" /
"Open Preprint Systems" (the closing name is the context's, which the
earlier "Site Admin" readings did not tell apart). Seen 2026-10-14, all three
apps, while pkp/pkp-lib `3407fc5bc0` (2026-10-06, the regression
*Login & sessions* A14, fixed since by pkp/pkp-lib#12780, `442148e14e`,
2026-10-31) stood: after the email-change save the second
browser's reload showed the Login page, "Keep me logged in" ticked or not
alike. Live-probed 2026-10-15 (claim check), OJS, OMP and OPS on `main`
and OJS and OMP on `stable-3_5_0`, two runs each (the kept script
`shared/playwright/checks/U03/J15/j15.js`, mode `email`): the second
browser's tab presses, the first included, each raised a browser alert
reading "##user.authorization.userRequired##" (A26, since retired:
f-a26); after OK the tab
was marked open, showing the form it held there before (empty for a tab
never opened there); a "Save" got the same alert and stored nothing. The
save ends the other sessions by design (`invalidateOtherSessions()`
above); the 2026-09-03 reading that both still worked is diagnosed
(2026-10-07) as the remembered sign-in bringing that browser back, which
the regression stopped, so Rule 6a and scenario 4 waited on its
fix. Live-probed 2026-11-01 (A14 fixed), OJS, OMP and OPS on `main` and
`stable-3_5_0` (a one-off walk at pkp/pkp-lib#12780, not kept): a
second browser signed in with "Keep me logged in" ticked, the Login
page's default, and one with it unticked; the
email-change save took the account's session rows from 2 to 1 in both.
The ticked browser's "Identity" press loaded the Identity form and its
full load opened `user/profile`; the unticked one's press left the
Identity panel empty and its full load landed on
`login?source=…/user/profile`. Live-probed again 2026-11-01, OJS, OMP
and OPS on `main`, `rvaca` on PKP's default dataset (the kept script
`shared/playwright/checks/U03/J15/j15.js`, mode `email`, with
`J15_UNTICK=1` signing the second browser in with the box unticked):
after the first browser saved the email change, every press in the
second browser (the tabs Roles, Contact, Public, Password,
Notifications, API Key and Identity, then "Save") raised the alert
"##user.authorization.userRequired##" (A26, since retired), and its reload landed on
the Login page; the control run, the box left as the page shows it
(ticked), raised no alert on any press and its reload opened the
profile. U03 scenario 4 passed on OJS, OMP and OPS
`main` the same day with its skip lifted. Since pkp/pkp-lib#13181 (lib/pkp `ac6b031624` and `78d439c8b8` on
`stable-3_5_0`, both 2026-09-16; on the development line `4d9ec3cbd0`
"Respect Invitation's context rather than request's" and `aeac6f75cf` "Fix
redirect to profile/contact after needed login", both 2026-09-16; on OJS
since lib/pkp `efbba94ae7`, 2026-09-17, and on OMP and OPS since lib/pkp
`1bcd4dd55f`, 2026-09-18) the links are built differently:
`InvitationHandler::getActionUrl()` takes the path from the invitation's own
journal (`Invitation::getContextPath()`, `index` when it has none) instead of
the request's, and writes no language segment (`urlLocaleForPage: ''`). The
email-change invitation is created without a journal wherever the change is
requested (`BaseProfileForm::execute()`: `$invite->initialize($user->getId())`),
so every message's "confirm" and "reject" links read
`index/invitation/accept?id=…&key=…` and `index/invitation/decline?id=…&key=…`,
and the site answers each with one redirect that inserts the language
(`index/en/invitation/…`); before the change a request made inside a journal
mailed `{journal}/invitation/…`. The redirect
controllers (`ChangeProfileEmailInviteRedirectController::acceptHandle()` and
`confirmDecline()`, `InvitationActionRedirectController::declineHandle()`)
take the same path, so both landings go to `index/user/profile/contact`, and
`ProfileHandler::profile()` forwards a one-journal account from there to
`{journal}/user/profile/contact`, the tab now kept as a path (`aeac6f75cf`
passes `$args` as the path). Live-probed 2026-09-17, OJS, three runs, two of
them on a freshly reset database (Rules 6c–6d; the kept script
`shared/playwright/checks/sync/pkp-lib-13181/emailchange-links.js`, key `s2`;
outputs `.reports/sync/s17-13181/` and `.reports/sync/s17-13181b/`): a
one-journal author's request saved at `{journal}/user/profile#contact` mailed
the two `index/invitation/…` links; "confirm", signed in, went
`index/invitation/accept` → `index/en/invitation/accept` →
`index/en/user/profile/contact` → `{journal}/user/profile/contact` →
`{journal}/user/profile#contact`, the journal's Contact tab with the new
address editable and the saved toast; "reject" showed "Decline Invitation" at
`index/en/invitation/decline`, and "Confirm Decline Invitation" (POST
`index/en/invitation/confirmDecline`) followed the same forward to the
journal's Contact tab, the old address kept, the toast shown; "confirm",
signed out, showed the Login page under the site's header
(`index/en/login?source=…/index/en/user/profile/contact`) and after sign-in
the same forward reached the journal's Contact tab with the address already
switched; a used link showed "Invitation Unavailable" with "Login" and
"Register" leading to the site's `index/en/login` and
`index/en/user/register`. Rules 6c and 6d read as written for that account;
the two-journal account is finding A18. Live-probed 2026-09-18, OJS (lib/pkp
`14473fe784`), OMP and OPS (both `1bcd4dd55f`), the same script, one run per
app: the same links, chains and landings on all three, the one-context
account ending on `{context}/user/profile#contact` titled "Profile | {the
context's name}"; the site-level request's "reject" is in note f-a3.
Live-probed 2026-12-24 (claim check), all three apps, two runs each (Fields Contact; Rules 6a, 6c, 6e, 6g, 7; Side effects;
Cross-feature): *Addresses* (`K1/k1.js`, part `checks`): "name..name@mail.test"
and "name.@mail.test" were sent and refused with "A valid email address is
required." (`user.profile.form.emailRequired`) as the message and the label;
no "@", a space or an empty box sent nothing; "name@mail" started the
change. *The request* (`K2/k2.js`, parts `clash`, `tab`): the account's own
address in capitals started a request, another account's address in capitals
was refused as in use. Two accounts asked for the same free address; the
first "confirm" switched its account, the second went
`index/invitation/accept` 302 → `index/en/invitation/accept` 500 with a
blank page, again on a second opening (server log: unique violation on
"users_email"; `finalize()` does not check the address again), its request
still PENDING with "Cancel" offered, and that user's next Profile page
showed "Your changes have been saved.". "Phone" typed and not saved, then
the notice's "Cancel": no dialog, the saved phone back, the in-tab saved
message. *The wording* (part `template`; OJS and OMP): "Change Email Address
Invitation" reworded in one journal reached a request made on that journal's
profile; one from the site-level profile and one from another journal
carried the default text. *One-language site* (`K1/k1.js`, part `one`,
French switched off under Administration › Site Settings › Languages on a
copy of the database): no "Working Languages" on Contact, one box for each
multilingual field, on a journal and at the site level. *First contributor*
(part `contrib`, ORCID enabled): a verified iD with "Delete" and no "Request
verification"; an iD that is not verified (seeded so; how a profile comes by
one was not driven) with "(unauthenticated)", the sentence of Rule 7 and
"Delete"; no iD, "Request verification"; the Contributors list showed no
ORCID icon in any of the three. *Signature* (part `sig`, a section editor
with a signature saved and one without; "Add discussion" and "Notify"
alike): "Request Copyedit" (Copyediting), "Assign Editor" and "Ready for
Production" (Production) on both apps, "Galleys Complete" on OJS and "Index
Requested" on OMP ended with the signature, or with the name when none was
saved; "Galleys Complete" and "Index Completed" on OMP with the name either
way (OJS and OPS have no "Index Completed"); "Discussion (Copyediting)" and
"Discussion (Production)" with neither; a "Notify" typed without a
predefined message arrived without it. On a preprint server the one in
Production is "Editor Assigned" and ends "This is an automated message from
{the server}", with neither. Code: `StageParticipantGridHandler::fetchTemplateBody()`,
`QueriesGridHandler::fetchTemplateBody()`, and
`SenderEmailVariable::getSignature()`, which falls back to the sender's full
name.

<a id="fn-e"></a>
**e** — `PKP\user\form\RolesForm` (`user/rolesForm.tpl` → `user/userGroups.tpl`
→ `user/userGroupSelfRegistration.tpl`, the partial the registration page
also uses). `UserFormHelper::assignRoleContent()`: `contexts` =
`ContextDAO::getAll(true)` (enabled), `showOtherContexts` = no current
context or more than one context with `disableUserReg` unset; per
registration-enabled context the Reader, Author and Reviewer user groups;
`userGroupIds` = the user's active (`withActive()`) group memberships. The
partial renders a checkbox per group only `{if $userGroup->permitSelfRegistration}`,
in the order reader, author, reviewer; the current context's section heading
`user.register.registerAs` "Register in {$contextName} as..." renders
regardless, and for a registration-disabled current context the group arrays
carry no entry for it, so the section is empty (finding A4). Expander:
`controllers/extrasOnDemand.tpl` with `user.profile.form.showOtherContexts`
"Register with other journals" / `hideOtherContexts` "Hide other journals"
(app-localized), only `{if $currentContext}`; without one the other-context
sections print inline. Save: `UserFormHelper::saveRoleContent()` iterates
enabled, registration-enabled contexts and, for each self-registrable group,
`assignUserToGroup()` when ticked and not held, `endAssignments()` when held
and unticked (date_end = now; clears the masthead cache when the person was
listed) — no check on who granted the role (finding A6). Interests:
`RolesForm::initData()` from `Repo::userInterest()`, saved by
`RolesForm::execute()` through
`Repo::userInterest()->setInterestsForUser($user, $this->getData('interests'))`
in every app, OPS included, which links the account to
every stored entry carrying a posted name (finding A20); widget `form/interestsInput.tpl` (tag-it,
autocomplete from the page op `user/getInterests`, an exact match:
`PKPUserHandler::getInterests()` asks
`Repo::userInterest()->getAllInterests($term)`, whose `withSetting('name',
$filter)` compares with `ControlledVocabEntryMatch::EXACT`), printed in
every app with no condition. Default rosters: `registry/userGroups.xml` in each app —
OJS `permitSelfRegistration="true"` on author, externalReviewer ("Reviewer"),
reader; OMP on author, chapterAuthor ("Chapter Author"), externalReviewer
("External Reviewer"), reader (internalReviewer unflagged); OPS on author and
reader (no reviewer group). Labels from each app's `locale/en/default.po`.
Live-probed 2026-09-03, all three apps (Rule 8; Fields Roles; Actors row
5; Settings): the tab's only heading is the fieldset legend "Roles"; the
string "Register in" occurs nowhere in the tab's DOM at journal or site
level, open or closed journal (the `user.register.registerAs` section renders
without its label); every level from `reader.rosa` to `admin` sees the same
boxes (OJS "Reader", "Author", "Reviewer"; OMP "Reader", "Author", "Chapter
Author", "External Reviewer"; OPS "Reader", "Author"), the held
self-registrable role ticked and nothing ticked for `sectioneditor.ana`,
`manager.maya` and `admin`; the fold reads "Register with other journals" →
"Hide other journals" (OJS), "Register with other presses" → "Hide other
presses" (OMP), "Register with other servers" → "Hide other servers" (OPS)
and, open, lists every other registration-open context by name with its
boxes (a collapsed fold still reports its contents visible to Playwright's
`isVisible`, so judge by the link text). Closing a journal (Users & Roles › Site Access
Options › "The Journal Manager will register all user accounts…"): its own
tab holds an empty `.section` that is zero pixels tall, so nothing shows
(its `user.register.registerAs` label never prints, because
`form/formSection.tpl` with `translate` off assigns `$FBV_Label` instead
of `$FBV_label`), and other journals' folds, the site-level list and the
site-wide Register page keep its name with no boxes (A4; live-probed
2026-10-03 for the issue report on `main` and `stable-3_5_0`, all three
apps, on PKP's default test dataset). The same walk settled the closed
journal's own tab beside exactly one journal open to registrations, on
`main`, all three apps: no "Register with other journals" link
(`showOtherContexts` counts the open journals, the current one included,
and asks for more than one); on this version the Roles tab then held only
"Reviewing interests" under the heading, on all three apps. Tick "Author" / Save: Users & Roles
lists "Reader" and "Author" with today's start date; untick: "Reader" only;
a Section editor / Series editor / Moderator plus Author saving nothing
changed keeps both, unticking Author keeps the editorial role. Author with a
submission, unticked: My Submissions redirects to
`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`
("The current role does not have access to this operation."); re-ticked, the
list and the workflow open again (A6). Interests: Enter and comma both add a
chip; the development line's `GET /api/v1/vocabs/interests`, which this version's
box does not use, suggests a phrase only after it was saved; the Add Reviewer search found the user by the phrase only once they
held a reviewer role; the development line's OPS showed no interests box
(the 2026-12-24 probe below for this version). Live-probed 2026-09-04 (claim check),
all three apps (Rule 8; Fields Roles; Actors row 5; Settings; Side
effects): holds, with two precisions. The fold lists every enabled context
by name, so a closed one sits name-only there and on the site-level list;
closing is Settings › Users & Roles › Site Access Options › "User
Registration", option "The Journal Manager will register all user accounts.
Editors or Section Editors may register user accounts for reviewers." (OMP
"The Press Manager will register all user accounts. Editors or Section
Editors may register user accounts for reviewers."; OPS "The Server Manager
will register all user accounts.") in place of "Visitors can register a
user account with the journal." (OMP "…with the press.", OPS "…with the
server.", recorded 2026-10-14), after which the journal's public Register
page reads "This journal is currently not accepting user registrations."
(OMP "This press is currently not accepting user registrations.", OPS
"This server is currently not accepting user registrations.", live-probed
2026-10-14, two runs per app, the kept script
`shared/playwright/checks/U03/SW2/sw2.js`). A
scratch user holding the self-service reviewer role was not on
`about/editorialMasthead` before or after unticking it (the masthead's
"Peer Reviewers" block is built from completed reviews of the previous
year, `editorialMasthead.tpl`), so the `endAssignments()` cache clearing
has no visible effect for any self-service role. The "Allow user
self-registration" flag switched off on "Reader" removed its box on all
three apps and a Save left the held role in place; an interest saved by one
user was suggested to another who had typed none. Not driven: whether an
interest typed on the Register page arrives on the Roles tab (settle by
registering with the reviewer box ticked and one interest, then reading the
new account's Roles tab); the OPS site-level Register page (the linked
*Registration & account validation* finding's screen). Live-probed 2026-12-24 (claim check), all three apps, two runs each (Rules 8a–8d, 13; Fields Roles; Settings; `K3/k3.js`, parts
`interests`, `roles`, `own`). *Interests*: "glaciology" and "ethnobotany"
saved, kept by a reload and by a second "Save" with nothing changed, on a
preprint server too, where the box stands last, under the link; the
manager's "View more details" read the same at each state; a word half typed
at "Save" was added and saved. Another user got no suggestion for "glac", for
all but the last letter, for "Glaciology" or for "GLACIOLOGY", nor for
"zoology" when "Zoology" was saved, and one for the interest typed in full
(PostgreSQL; other databases, which may compare letter case differently,
were not driven); an interest typed and never saved was not suggested.
*Boxes*: in the window of a role under Users & Roles › "Roles", "Allow user
self-registration" was greyed out on Journal manager, Section editor and
Copyeditor and could be ticked on "Translator" and "Reader"; a new role
"Field Correspondent" of level Author with it ticked got a box on every
user's tab and was taken and dropped like the others ("Translator" itself was
not driven through to the tab; a preprint server has none). *Lists*: a
scratch journal the Site Administrator had not made public was named neither
under "Register with other journals" nor on the site-level tab, a public one
beside it was. On a copy of the database with one journal alone open to
registrations, neither its own tab nor the closed journal's had the link;
the site-level tab and the site-wide Register page named the closed ones;
"Save" on the closed journal's tab ended Reader, Author and the reviewer role
in the open one and left Copyeditor there (A4). *A waiting role*: "Author"
due on 2027-02-02 (set in the database; the banner itself was also reached by
a real accepted invitation, `K2/k2.js`, part `dated`) kept its row through
"Save"; ticked and saved, Users & Roles listed "Author" twice, with today's
date and 2027-02-02, and the banner was gone; unticked and saved, the running
one ended and the banner was back.
Test run 2026-12-24, all three apps, lib/pkp `f8d3de8bd3`, a window of 1280
by 720 unless said otherwise (Rule 8d, the word still being typed; Fields
Roles). *The word suggested* (`T1/suggested.js`, two runs per app): an
interest another account had saved, typed in full, its suggestion showing,
then "Save": "Your changes have been saved." at the top right, no interest in
the `save-roles` request, the word still plain text in the box and gone when
the tab was opened again; the same after "Save" pressed twice. The controls,
a word new to the site left the same way and the known word ended with Enter,
became tags and were there on reopening. Read in the code: `jquery.tag-it.js`
turns the typed word into a tag when the box loses focus, unless its
suggestion list is open (`autocomplete-open`). *The line filled*: with
"marine sedimentology", "dendrochronology" and "comparative literature" as
tags and "science communication" still being typed, and with "public health
policy", "health economics", "epidemiology" and "infectious diseases" as tags
and "vaccination" still being typed, the press on "Save" took the box from 35
to 66 pixels and "Save" 31 pixels down; the word was a tag, no `save-roles`
request was sent and no message showed; a second press sent it. The control,
"cartography" typed with the box already on its second line, was sent by the
first press. The suites' first runs met it in scenario 6 on OJS and OPS,
their three interests then ending in a long tag. `T1/save-press.js` repeats
it with three sets of words at widths of 1280 and 1000 pixels: two sets lose
the first press at 1280, the third at 1000.

<a id="fn-f"></a>
**f** — `PKP\user\form\PublicProfileForm` (`user/publicProfileForm.tpl`):
`userUrl` `FormValidatorUrl` optional (`user.profile.form.urlInvalid`),
`maxlength="255"`; `biography` multilingual rich textarea. Upload:
`FileUploadFormHandler` with plupload filter `jpg,jpeg,png,gif` and
`resize {width:150, height:150, crop:true}` (client-side, JPEG/PNG only), POST
`uploadProfileImage` (CSRF-checked) → `uploadProfileImage()`: type via
`getImageExtension()`, saved to the public site files directory as
`profileImage-{userId}.{ext}`, then `getimagesize()`; larger than
`PROFILE_IMAGE_MAX_WIDTH/HEIGHT` (150) → the user's `profileImage` setting is
set to null and saved, `removeSiteFile($filePath)` is called with the
directory path rather than the file name, and `false` returns
`common.uploadFailed` (finding A2). Success → JSON redirect to
`user/profile?uniq=…#publicProfile` (full page reload). Delete: the "Delete"
button submits the separate `#deleteProfileImageForm` (POST
`deleteProfileImage`, CSRF, no confirmation) → `deleteProfileImage()` removes
the file and nulls the setting → redirect to the same anchor. Public display:
no template under `lib/pkp/templates/frontend`, the apps' `templates/frontend`
or the default theme reads the user's `profileImage` or `url`; the
`getLocalizedBiography()` calls there are on contributor objects, which is
how the bio reaches a published item's page (`author_bios` block), and the
masthead reads `affiliation` only (finding A9). Live-probed 2026-09-03, all
three apps (Rule 9; Fields Public): the tab reads "Profile Image" / "Drag
and drop a file here to begin upload" / "Upload File" / "Bio Statement
(e.g., department and rank)" / "Homepage URL"; the hidden file input carries
`accept=".jpg,.jpeg,.png,.gif"`; a 400 × 400 .png reloads the page at
`?uniq=…#publicProfile` with the image and "Delete", the stored file being
150 × 150; a 100 × 100 .jpg is stored at 100 × 100; a 300 × 300 static .gif
answers "The file could not be uploaded or revised." in `#plupload
.pkpUploaderError` with no reload, and after a reload the previous picture
and "Delete" are gone (A2); a text file named `.png` gets the same sentence
and the picture survives. On the test installs the uploaded picture did not
display in the tab that day (the stored file was measured on disk
instead). Live-probed 2026-10-14 (drift sweep), all three apps, two runs
each (the kept script `shared/playwright/checks/U03/SW2/sw2.js`): the
picture loads on the "Public" tab at `/public/site/profileImage-<id>.<ext>`
and renders at its stored size (150 × 150 for a 400 × 400 .png and a
300 × 200 .jpg, 100 × 100 and 120 × 120 for a .jpg and a .jpeg of those
sizes), since the test installs' public files directory became relative
(2026-09-24). `example.org` as homepage: no request,
"Please enter a valid URL." under the box; `https://example.org` saves with
the toast only. "Delete": no dialog, reload, bio and homepage kept. Reader
side: the masthead lives at `about/editorialMasthead` ("Editorial
Masthead"; `about/editorialTeam` is a 404) and shows role, start year and
name; a scenario-published scratch item showed "Author Biography / Probe
Public / Probe bio statement for cluster F." and neither the homepage nor an
image (OJS `article/view/{id}`, OMP `catalog/book/{id}`, OPS
`preprint/view/{id}`). Live-probed 2026-09-04 (claim check), all three apps (Rule 9;
Fields Public; A2, A9): holds, with three additions — each refusal also
raised a browser `alert()` carrying "The file could not be uploaded or
revised." (a Playwright test needs a dialog handler), and the sentence
stayed in the upload area until the next upload or reload; the picture
element (`#publicProfileForm img`) and "Delete" were present after each
upload, but the picture again did not render on the test installs, so
whether it displays is settled only on an install where the image address
answers; after `example.org` was refused and `https://example.org` saved,
`label.error` "Please enter a valid URL." was read under the box beside
the toast (the reading that it stayed until a reload is withdrawn: A15,
retired, f-a15). Seen in the
2026-09-13 suite runs, all three apps (Rule 9a, scenario 7): the plupload
filter (`extensions: "jpg,jpeg,png,gif"`, the same list as the input's
`accept`) refused a text fixture under its `.txt` name inside the browser,
"File extension error." in `#plupload .pkpUploaderError` with no
`uploadProfileImage` request, no dialog and no page load, while the same
bytes under a `.png` name were sent once and answered "The file could not
be uploaded or revised." in the area and as an alert; "Delete" was still
present after a reload in both cases, so the earlier probes' "a file that is
not an image" was the `.png`-named case only. Live-probed 2026-12-24 (claim check), all three apps, two runs each (Rules 9a, 9b; `K3/k3.js`, part
`public`): a 400 × 100 .png was stored at 150 × 100, a 100 × 400 one at 100 ×
150; with "Homepage URL" and the bio typed and not saved, an upload and
"Delete" each raised the browser's `beforeunload` question; accepted, the
picture was uploaded or deleted and both boxes showed the saved values.
Staying on the page was not tried.

<a id="fn-g"></a>
**g** — `PKP\user\form\ChangePasswordForm` (`user/changePassword.tpl`,
instructions `user.profile.changePasswordInstructions`, labels
`user.profile.oldPassword` / `user.profile.newPassword` /
`user.profile.repeatNewPassword`, sublabel
`user.register.form.passwordLengthRestriction` with
`Site::getMinPasswordLength()`; all three inputs `maxLength="32"`, finding
A7; `{fbvFormButtons submitText="common.save"}` without `hideCancel`, so a
"Cancel" button renders and the base `FormHandler::cancelForm` only fires a
`formCanceled` event with no `cancelRedirectUrl`, finding A12, Rule 10c).
Checks in order: `oldPassword` custom via
`Validation::checkCredentials()` (`user.profile.form.oldPasswordInvalid`);
then on `password`: `FormValidatorLength` against
`Site::getMinPasswordLength()` (`user.register.form.passwordLengthRestriction`),
`FormValidator` required (`user.profile.form.newPasswordRequired`),
`FormValidatorCustom` equal to `password2`
(`user.register.form.passwordsDoNotMatch`) and `FormValidatorCustom`
different from the posted `oldPassword`
(`user.profile.form.passwordSameAsOld`). `Form::validate()` keeps the first
error of each field, so the new password gives one sentence at most, the
length first. Nothing compares the password with a list of leaked
ones: the class has no such check and the site has no setting for it. The
minimum is `minPasswordLength` in `PKPSiteConfigForm`, whose tab is drawn
only while the number of journals is not 1
(`AdminHandler::siteSettingsAvailability()`).
`execute()`:
`setPassword(encryptCredentials(...))`, `PKPSessionGuard::updateUser()`,
`Auth::logoutOtherDevices($password)`, `Repo::user()->edit()`. No mailable is
dispatched (no password-changed mailable exists under
`lib/pkp/classes/mail/mailables/`). Reset links die because
`Validation::generatePasswordResetHash()` folds the password hash in
(*Login & sessions* Rule 8). Live-probed
2026-09-03, all three apps (Rule 10; Fields Password; Side effects): the
hint reads "The password must be at least 6 characters."; 40 characters
typed leave 32 in each box (A7); the refusals render in `#profileTabs
.pkp_notification` headed "Errors occurred processing this form" — "The
current password you entered was incorrect.", "The passwords do not match.",
"Your new password is the same as your old password.", "The password must be
at least 6 characters." — and a wrong current password with a mismatching
pair gives "The current password you entered was incorrect. The passwords do
not match." in one notice with only the second sentence repeated under "New
password"; every failed save re-renders the panel with the boxes empty;
`password1234` was accepted (the outside service is unreachable on the test
fleets). Success: the toast only and the panel not drawn again, the boxes
still filled (A11; the answer does not clear the earlier notice, which
fades on its own about 6 s after it appeared, note f-a11); "Cancel" is
`a.cancelButton` with `href="#"` and sent nothing (A12). The other browser's tab press fetched the tab and was
answered with a redirect to `login?source=…` (twice nested) that the panel
never rendered, leaving it empty; its full load reached
`login?source=%2F…%2Fuser%2Fprofile`. No mail after the change; a reset link
requested before it answered "Sorry, the link you clicked on has expired or
is not valid. Please try resetting your password again." while a fresh link
opened the "Reset Password" form. Live-probed 2026-09-04 (claim check), all three apps
(Rule 10; Fields Password; Settings; Side effects; the development line,
whose order of checks and compromised-password box are not this version's):
holds bar 10a's "every failing check" — `abc`/`abcd` gave "The passwords do not match."
alone, current/current+x gave "Your new password is the same as your old
password." alone, a wrong current password with the real current password
typed twice as the new one gave the current-password sentence alone, and a
wrong current password with `abc`/`abc` gave both sentences; with the
site's compromised-password box unticked `password1234` saved, and with it
ticked `qwerty123456` was refused with "This password has appeared in data
leaks. Please choose a different, strong password." on all three fleets;
"Minimum password length (characters)" read 6 and the hint 6 (a changed
minimum was not tried; settle by setting another value and reading the
hint). The account's submission's "Activity Log & Notes" modal rendered blank for 30 s
on all three apps, so the no-entry claim rests on the code: the profile
forms write to no event-log repository (grep of
`lib/pkp/classes/user/form/`, `controllers/tab/user/` and `pages/user/`,
repeated on this version 2026-12-24). Live-probed 2026-10-14 (drift sweep), all three apps, two
runs each (Rules 10a–10b; Fields Password; Side effects; the kept script
`shared/playwright/checks/U03/SW3/sw3.js`, the development line's Security settings
set to a minimum of 8 and the compromised check ticked for about 30 s per
run, then put back to 6 and unticked): "Save" with the three boxes empty
sent no request and put "This field is required." under "Current
password" and "New password" only, with no notice; the hint and the
refusal read "…at least 8 characters." under a minimum of 8; with the
check ticked, `password1234` typed twice was refused with "This password
has appeared in data leaks. Please choose a different, strong
password.", while a leaked password with a mismatching repeat gave "The
passwords do not match.", a six-character leaked one under a minimum of
8 the too-short sentence, and the current (leaked) password typed twice
"Your new password is the same as your old password.", each alone; the
notice was gone 6.2–7.0 s after the press that raised it. The accessible
names (A22): the first box a `textbox` with no name (no `label[for]` on
`oldPassword`), the second `textbox "The password must be at least 6
characters."`, the third `textbox "Repeat new password"`. The other
browser (A25): with Contact never opened there, a tab press was answered
302 → the Login page 200 and the panel stayed empty; with Contact opened
there before, the same press left the Contact form showing; its next full
load reached the Login page. Re-read 2026-10-15 over all seven tabs and
"Save" (Rule 10b): only the first press failed that way, every later one
got the alert of A26 (notes f-a25, f-a26). The activity log of the author's submission,
read by the journal's manager, listed the same events before and after
the author saved Password, Identity, Public, Notifications and Roles,
created and deleted an API key and requested an email change (Side
effects, "No submission or activity-log entry"). Live-probed 2026-12-24 (claim check), all three apps, two runs each (Rules 10a–10b; Fields Password; Settings "Site password policy";
`K4/k4.js`, parts `pw`, `own`), minimum 6, the notice's sentence repeated
under "New password" unless said: the right current password with two
different short ones, the too-short sentence; two different long ones, "The
passwords do not match."; the current one twice, "Your new password is the
same as your old password."; the current one and another, "The passwords do
not match."; a wrong current one with a short pair, the current-password and
the too-short sentence; one wrong password three times, the current-password
sentence and "Your new password is the same as your old password."; a wrong
current one with the real current one twice, the current-password sentence
alone, the hint staying; "qwerty123456" twice, saved, and it signs in. One
box empty: "New password" or "Current password" alone, nothing sent and the
sentence under that box; "Repeat new password" alone, sent and refused. Six
spaces, and "abcde" and a space: too short; a password saved with two spaces
on each side signed in with and without them. On Site Setup › "Settings" the
length read 6; at 8 the hint and the refusal said 8, seven characters were
refused and eight saved; on a copy of the site cut down to one journal the
"Settings" tab was gone and the hint kept the number.

<a id="fn-h"></a>
**h** — `PKP\user\form\APIProfileForm` (`user/apiProfileForm.tpl`):
`fetch()` reads `[security] api_key_secret`; empty → `handleOnMissingAPISecret()`
creates a warning notification `user.apiKey.secretRequired` and sets
`apiSecretMissing`, which hides the button (`{if !$apiSecretMissing}`) while
the read-only `apiKey` box shows `common.none` "None". With a secret and a
stored key, the box shows `JWT::encode([$apiKey], $secret, 'HS256')` (the
same string every visit) and the button is `user.apiKey.remove` "Delete"
(`pkp_button_offset`, `onClick` JavaScript `confirm()` of
`user.apiKey.remove.confirmation.message`), note `user.apiKey.removeWarning`;
without a key the button is `user.apiKey.generate` "Create API Key"
(primary) with note `user.apiKey.generateWarning`. `execute()`: action NEW →
`apiKeyEnabled = 1`, `apiKey = bin2hex(random_bytes(32))` (entropy raised
upstream 2026-06-25, pkp/pkp-lib#12951); DELETE → both null; the tab re-renders with the opposite action (the
configuration keys: note k). Live-probed 2026-09-03, all three
apps (Rule 12): "None" / "Create API Key" / "Generating a new API key will
invalidate any existing key for this user."; Create renders a 172-character
key (`eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.…`) with "Delete" and "Deleting a
key will revoke access to any application that uses it.", the same key after
a reload; "Delete" opens the browser `confirm` "Are you sure you want to
delete this API key?", Cancel sends nothing, OK returns to "None"; a second
Create differs. Live-probed 2026-09-04 (claim check), all three apps (Rule 12; Fields API
Key): holds; the in-tab block "Your changes have been saved."
(`#apiProfileNotification`) was present as soon as the tab re-rendered,
after every Create and Delete (9 of 9), so the earlier absence was a
timing miss. Live-probed 2026-10-14 (drift sweep), all three apps, two
runs each (Side effects; the kept script
`shared/playwright/checks/U03/SW3/sw3.js`; `GET {context}/api/v1/submissions`
as the author, with no cookie): with no key, 401 "You are not authorized to
access the requested resource."; with the key, as a bearer token or a
query parameter, 200, and 200 again after a cancelled "Delete"; after
"Delete", 401 with the same message; a second key 200 and the first still
401; a tampered key 400 "The API token could not be validated. This may
indicate an error in the API token or that the API token is no longer
valid.". Live-probed 2026-10-19 (Rules 12a–12c; Side effects), all three
apps on `main` and `stable-3_5_0`, two runs each, as `dbarnes` on PKP's
default dataset (the kept script `shared/playwright/checks/U03/H19/h19.js`):
holds as above, the 172-character key wider than its box (scroll width
1337–1394 px in a 406 px box), "Delete" asking the browser's confirm,
OK back to "None" with the in-tab saved message and again after a
reload; with no key 401, the key 200, after "Delete" 401; a key that
cannot be decoded: note [f-a27](#fn-a27). Live-probed 2026-12-24 (claim check), all three apps, two runs each (Rules 12, 12b, 12d; Side effects; `K4/k4.js`, parts `api`,
`levels`, `own`): the same key on two journals' profiles and on the
site-level one, answered 200 on each; an account with no role created a key,
and its request was refused with "The current role does not have access to
this operation."; two windows open on "None": the key created in the second
worked, the first window's got 401 from then on, and "Delete" in the first
window removed the second key. Enter pressed in the read-only box presses
the tab's button: with no key it created one, with a key it asked the delete
question, so a test never presses it there. With `api_key_secret` emptied on
a copy of the site: the sentence of Rule 12d in the tab, "None" and no button
for a user with a stored key, one without and `admin` alike, the line beside
the box still "Deleting a key will revoke access to any application that
uses it."; `GET {journal}/api/v1/submissions` with the real or a made-up key
answered 500 with the sentence the rule quotes, an answer the code gives on
purpose; the same secret put back, the same key was shown and answered 200.

<a id="fn-i"></a>
**i** — `APP\notification\form\NotificationSettingsForm` extends
`PKP\notification\form\PKPNotificationSettingsForm`
(`user/notificationSettingsForm.tpl`): description
`notification.settingsDescription`; categories from
`getNotificationSettingCategories($context)` — `notification.type.public`
"Public Announcements", `notification.type.submissions` "Submission Events",
`notification.type.reviewing` "Reviewing Events", `user.role.editors`
"Editors" (the editorial-report row only when `$context->getData('editorialStatsEmail')`);
per type the checkboxes `notification.allow` "Enable these types of
notifications." and `notification.email` "Do not send me an email for these
types of notifications.", paired by the form handler's `enableDisablePairs`
so the email box is disabled while its allow box is unticked. **Chain
check**: OJS's subclass appends two public-category types (published issue,
open access); OMP's and OPS's subclasses are empty. Storage:
`NotificationSubscriptionSettingsDAO` keyed by user **and** `contextId`
(null at site level), read and written in `fetch()` / `execute()`. Types,
semantics and the unsubscribe page:
[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md). Live-probed 2026-09-03, all three apps (Rule 11; Settings):
unticking `notificationNewAnnouncement` leaves `emailNotificationNewAnnouncement`
unticked and `disabled`; Save answers the toast, and a full reload shows
both as saved with the pairing reapplied; the "Editors" group holds "Weekly
email of outstanding tasks" and "Statistics report summary." on a fresh
context (`editorialStatsEmail` on by default) and only the first once
Settings › Workflow › Emails › "Editorial statistics" is set to "Do not send
the email to editors."; the site-level tab shows the first only; a journal's
choices and the site's stay apart. Live-probed 2026-09-04 (claim check), all three apps
(Rule 11; Fields Notifications; Settings): holds. Live-probed 2026-10-14
(drift sweep), all three apps, two runs each (Rule 11; Fields
Notifications; the kept script `shared/playwright/checks/U03/SW3/sw3.js`):
a row's "Do not send me an email for these types of notifications." ticked
and saved, then its "Enable these types of notifications." unticked: the
email box stayed ticked and `disabled`; after "Save" the reopened tab (a
tab press and a reload alike) showed it unticked, and re-ticking "Enable…"
left it unticked (a disabled box is not submitted; *Notifications center &
email preferences* Rule 5c). Live-probed 2026-12-24 (claim check), all three apps, two runs each (Rule 11;
`K4/k4.js`, part `notif`): "Enable…" unticked and ticked again before the
save, the email box came back with its tick, and both were ticked when the
tab was reopened after "Save".

<a id="fn-j"></a>
**j** — Banner: `ProfileHandler::profile()` — when a context is open and
`$user->getRoles($contextId)` is empty, `UserUserGroup::withUserId()->withActiveInFuture()`
(no context filter, finding A5) supplies the earliest `date_start`, rendered
in `profile.tpl` as a `<Notification>` with `user.futureRole.notification.message`
"Your role is scheduled to begin on {$roleStartDate}" (Y-m-d) and
`user.futureRole.notification.description`. Privacy link: all seven tab
templates render `user.privacyLink` ("Your data is stored in accordance
with our <a href="{$privacyUrl}" target="_blank">privacy statement</a>.")
with `{url page="about" op="privacy"}`; `changePassword.tpl` and
`apiProfileForm.tpl` render it after their form section (re-read
2026-09-03, all seven templates). The `common.requiredField` legend is on
Identity, Contact, Roles, Public and Notifications only. Multilingual boxes:
`Form::fetch()` assigns `formLocales` from `Locale::getSupportedFormLocales()`,
the context's form locales (`getSupportedFormLocaleNames()`) when the page
is journal-level and the site's supported locales otherwise. Live-probed
2026-09-03, all three apps (Rules 13–14; Fields intro): the privacy sentence
is on all seven tabs and its link opens `about/privacy` ("Privacy
Statement") in a new tab; the legend is on Identity, Contact, Roles, Public
and Notifications; `publicknowledge` and scratch contexts have one form
language (`fr_CA` is a UI language only), so the multilingual boxes show
one input; with French ticked under Settings › Website › Setup › Languages
"Forms", focusing the first box opens a "(French)" popover with the second;
the site-level profile shows both site languages. Banner: a role invited
with start date 2026-10-15 put "Your role is scheduled to begin on
2026-10-15" and "Until then, you can review and update your profile. If you
believe this is an error, please contact the administrator." above the
heading on that journal's profile and on `publicknowledge` (no role there),
and nothing on a journal where the user holds an active role (A5).
Live-probed 2026-09-04 (claim check), all three apps (Rules 13–14; Fields intro; Settings
› Languages): holds at journal level; on the site-level profile every tab's
link is `index/about/privacy` (`target="_blank"`), which answers "404 Not
Found" (A14); the site-level Identity tab showed one box per site language
(two on the fleets, with the "(French)" popover) and no ORCID block; ticking
French under "Forms" doubled the Identity, Contact and Public boxes on that
journal only. Live-probed 2026-09-28, all three apps, two runs each (Rule
14; Fields intro): holds for `author.alex`, `reader.rosa` and site-level
`admin`: every tab carried exactly one "privacy statement" link with
`target="_blank"`; on "API Key" and "Identity" it opened
`publicknowledge/en/about/privacy` headed "Privacy Statement" in a new
page, and on the site-level profile `index/en/about/privacy`, "404 Not
Found" (A14). On the API Key tab the link's `href` attribute is the
address wrapped in three tabs before it and a newline and two tabs after
it (`apiProfileForm.tpl` writes the `{url …}` inside its `{capture}` on
its own indented line; the other six templates keep it on one line); the
browser strips them, and the link opens the same page as on the other
tabs. Live-probed 2026-10-14 (drift sweep), all three apps, two runs each
(Fields intro; scenario 1; the kept script
`shared/playwright/checks/U03/SW1/sw1.js`, `author.alex`): the sentence
does not end the tab: on Identity, Contact, Roles, Public and
Notifications the legend "Required fields are marked with an asterisk: *"
and "Save" follow it, on Password "Cancel" and "Save", and only on API
Key, below "Create API Key", is it last. Live-probed 2026-12-24 (claim check), all three apps, two runs each (Fields intro;
Rule 14): with two form languages the "Signature" panel, headed "French",
lay over "Phone" and "Affiliation" and closed on a click elsewhere, those of
one-line boxes are headed "(French)" (`K1/k1.js`, part `forms`); the
privacy link with an empty statement: note f-a14.

<a id="fn-k"></a>
**k** — No screen; read from the code. `config.TEMPLATE.inc.php`:
`[security] api_key_secret = ""` and `[invitations] expiration_days = 3`
(`Invitation::DEFAULT_EXPIRY_DAYS`), which bounds an email-change request
(Rule 6f). What the tab shows without a secret was driven 2026-12-24 (note
h); the test fleets' `config.test.inc.php` sets one.

<a id="fn-s"></a>
**s** — Scenario seeding: the seeded test journal/press/server
(`publicknowledge`) and roster accounts (passwords = username doubled) are
read-only, so every mutating scenario runs as a **scratch user** in a
**scratch context** (`POST scenarios/context` with `users[]`, scenarios.md;
throwaway users exist only there, and the scratch context arrives open for
registration with every default role, `admin` enrolled as its manager).
Scenario 1: `author.alex` on `publicknowledge` (read-only), the tab-in-the-address
reads at `{context}/user/profile/contact` and `{context}/user/profile/nowhere`,
the privacy link opening `{context}/about/privacy` in a new page; the control
is `reader.rosa` in a second browser context at the copied `user/profile`
address. Scenarios 2, 3, 7, 9, 11 to 14: a scratch author in the scratch
context; the Users & Roles reads run as a scratch `manager` of that context. Where a message shows on Identity and Contact goes by
the window's height (Rule 2a; note b): at the suite's 720 pixels Identity
answers inside the tab and Contact at the top right, and scenario 3's "whole
tab on screen" save sets a height of 2400 for that one save and puts 720 back.
Scenario 2's context is seeded
`context.supportedLocales: ['en', 'fr_CA']` so the French listing's address
(`{context}/fr_CA/management/settings/access`) works there (seed-facts,
2026-09-06), and `context.supportedFormLocales: ['en', 'fr_CA']` so the
Identity, Contact and Public boxes carry the "(French)" pop-up panel (note
j; scenarios.md "Configuring a scratch context"); its site-level read opens `index/user/profile` with no tab named
(the forward lands on `{context}/user/profile` with Identity open; with a
tab named it ends on that tab, note b); its two refused saves were driven in a
context seeded so (note b, `K1/k1.js`, parts `feedback` and `checks`).
Scenario 3's "another account's address" is any roster
address; its link is the journal's name at the top left, the leave-page
question a `beforeunload` dialog, which carries no text to read (note b); its context is seeded with no `supportedFormLocales`, so it keeps
one form language, English (note j); its "Working Languages" block shows two boxes on the fleets (site
languages `en` and `fr_CA`), the second one ticked. Scenarios 4–5: a scratch
author with unique throwaway `@mail.test` addresses, mail observed in the
test mail catcher scoped by that recipient (PRINCIPLES A8): the catcher is
Mailpit, one shared instance at `MAILPIT_URL` (default
`http://127.0.0.1:8025`, scenarios.md), so a message is found by its
recipient address, never by position; "a second browser" = a second
Playwright context, signed in as the same scratch user in scenario 4 and
signed out in scenario 5 (its Login page continues to the Contact tab after
the sign-in; the sign-in uses the username). Scenario 4's second context
signs in on the Login page with "Keep me logged in" ticked as shown, and
its third with the box unticked (`LoginPage.signInRemembered`); the third
presses "Identity" once, a dialog handler recording the alert's type
(`alert`) and message ("Login required.", the retired A26's fix, f-a26)
and accepting it, and is then reloaded. Scenario 5's control is
`count()` of the old address's inbox = 3 after the third message is found.
Scenario 5's context is seeded like scenario 2's
(`context.supportedLocales` and `context.supportedFormLocales` both
`['en', 'fr_CA']`), so "Signature" has a French box; in the first
browser context that box is made slow by the snippet of A24's issue
report, added as an init script, which holds the `load` listeners of
every formatted-text frame whose id holds `-fr_CA-` for 3 seconds (the
report was deleted on retirement:
`git show 296f5da0^:docs/issues/U03-A24-profile-contact-save-script-error.md`);
after the tab's opening, the request's save and its "Cancel" the test
waits until the held French box has started, in place of the scenario's
"about 4 seconds", collects the uncaught page errors through them
and fails on any (`expect(scriptErrors).toEqual([])`); the hold's
control is asserted too (a counter of the held frames rises at each
step). "No script error" holds where the app serves its source scripts,
as a default `main` install does (`config.TEMPLATE.inc.php`:
`enable_minified = Off`; A24's retirement walk of 2026-11-11), and in
the committed `js/pkp.min.js` the test installs and CI serve
(`enable_minified = On`, `shared/playwright/make-test-config.js`): on
`main` each app's bundle was rebuilt on 2026-12-03 (pkp/ojs#6151,
pkp/omp#2605, pkp/ops#1540, for `pkp/pkp-lib#13933`) and carries
`pkp/pkp-lib#13381`'s guard, by which
`MultilingualInputHandler.isIncomplete_()` reads the textarea while the
French editor has not started (read in the three bundles that day);
`stable-3_5_0` rebuilt its bundles with it on 2026-11-10. Before the
rebuild the 2026-08-27 bundle lacked the guard, and test runs of
2026-11-12 logged three page errors "Cannot read properties of
undefined (reading 'serialize')" in all three apps (at the tab's
opening, after the save, after "Cancel") while the tab worked on
screen. Test runs of 2026-12-03 on reset fleets, three repeats per app
with the check restored (`.reports/sync/s1203/u03s5-ojs.log`,
`.reports/sync/s1203/u03s5-omp.log`,
`.reports/sync/s1203/u03s5-ops.log`): no script error.
Scenario 6: a scratch user seeded `roles: ['reader']` in the first scratch
context, then a second `POST scenarios/context` naming the same username with
`roles: ['reader']`, which enrols it there too (seed-facts, 2026-09-04); the
Users & Roles checks as a scratch `manager` enrolled in both the same way;
the masthead is `{context}/about/editorialMasthead`, read for the absence
of the user's name; the other-journal fold on the fleets lists every
registration-open scratch context and is long, so the second journal is found
by name; the third scratch context is seeded `context.enabled: false`, and its
absence from the two lists is read beside the second one's name; the interest
words are stored for the whole site, so a test makes each one its own with the
last five or six characters of its tag, short enough for the three to leave
room on the box's line at 1280 pixels (Rule 8d, note e), and reads "nothing
is suggested" from the answer of `user/get-interests`,
sent about 300 ms after the last key (note e); an interest in other capitals
is left out of the scenario because only PostgreSQL was driven (note e); the site-level page is `index/user/profile` (the user
holds two contexts, so no forward), its Notifications tab
`index/user/profile/notificationSettings` and the journal-level read
`{contextA}/user/profile/notificationSettings`, the first row's "Enable…" box
restored afterwards. Scenario 7's .png is 400 × 100, its size after the
upload read from the picture in the tab (150 × 100, note f), and its upload
with texts not saved answers the `beforeunload` dialog by leaving;
the two non-images are one text fixture set on the same file input twice,
under its own `.txt` name (refused by the uploader's extension filter before
any request) and under a `.png` name (sent, refused by the server); the
server's refusal raises a browser alert, so the test registers a dialog
handler, and the accepted .png's reload and that alert are the controls for
"no reload" and "no alert" on the `.txt`; the suites assert the "Delete"
button and the picture's size. Scenario 8: a scratch author in two browser
contexts; never change a roster password; the minimum is 6 on the fleets; the
32-character cap (A7) is avoided by keeping scratch passwords short; its
empty-boxes reads assert the sentences and that no request was sent, and the
empty "Repeat new password" that one was; the spaces around the new password
are typed, and the sign-in leaves them out (note g);
the no-email read is a count of the scratch address's messages, taken after a
message the test itself triggers to that address (an email-change request,
scenario 4's) has arrived: that message is the only one. Scenario 9: the
fleets' `config.test.inc.php` sets `api_key_secret`
(`shared/playwright/make-test-config.js`), so the button is present; "the
application" is a request the test sends itself, `GET
{context}/api/v1/submissions` with no cookie and the key as a bearer token,
answered 200 with the key and after the cancelled "Delete", and 401 with
"You are not authorized to access the requested resource." after "Delete"
(note h). Its author is seeded in one context and named again in a second
`POST scenarios/context`, as scenario 6's Reader; the account with no role is
seeded `roles: []` beside `pastRoles: [{role: 'reader'}]` (scenarios.md
`users[]`), its request answered 401 with the sentence quoted.
Scenario 10: a scratch `manager` in `users[]` on a scratch context (the
seeded accounts are read-only; the three suites run it so, read
2026-10-14), restoring the box afterwards; the second row is left as saved,
the account being a throwaway; the
Users & Roles read expects the role as that screen prints it, "Journal
manager" / "Press manager" / "Preprint Server manager" per app (each app's
default manager group name, `default.groups.name.manager` in its
`locale/en/default.po`; seen in the 2026-09-13 suite runs). Scenario 11: a scratch `manager` and a scratch
`author` in `users[]`; the manager impersonates from Settings › Users &
Roles › Users, the row menu's "Login As" and its dialog's OK, and returns
through the user menu's "Logout as {username}" (U01's `LoginAsDialog` page
object); the Author's read runs in a second browser context signed in as the
scratch author. Scenario 12: a scratch context seeded
`orcid: {enabled: true}` and a scratch author with `orcid` and
`orcidIsVerified: true`, and a second scratch author without either key
(scenarios.md `users[]`); the submission is started
on screen from My Submissions › "Start A New Submission" so the wizard's own copy
runs, its Contributors step read after the first "Continue"s, the draft
reopened for the control from My Submissions › "Incomplete submissions" on a journal
and a press, and on a preprint server, which has no such view, from
"Active submissions" (the row's "Complete submission" button; the *My
Submissions* spec's OPS finding); the wizard's first steps are "Details",
"Upload Files" and "Contributors", and a reopened draft starts again at
"Details"; the contributor's
"Edit" dialog is *Contributors & affiliations*' screen, read for the
copied values, the iD with its "Delete", and "Request verification" only. Seed facts that bind
these scenarios (2026-09-03): a scenario-seeded user has no Country, so every
Contact save (scenarios 3–5, 8, 11, 12) chooses one first; the fleets' scratch
contexts all accept registrations, so the other-journal fold (scenario 6) is
always present; `publicknowledge` has no published item, so a reader-facing
check of the bio needs a scenario-published scratch submission. Scenario
13: a scratch author in a scratch context, and `admin` in a second browser
context, which only reads Administration › Site Settings › Site Setup ›
"Settings"; nothing site-wide is changed, so it runs in parallel with the
other scenarios in every app's own project. The fleets host several contexts, so the tab is there. `qwerty123456` is refused
by nothing on this version and signs in once saved (note g, 2026-12-24); its
mismatching repeat is `qwerty654321`. Scenario 14: a context seeded
`context: {name: {en, fr_CA}, primaryLocale: 'fr_CA', supportedLocales:
['fr_CA', 'en'], supportedFormLocales: ['fr_CA']}` and an author with
`givenName: {en: 'Edward'}` and no `familyName` (with an English family name
kept, the emptied English given name draws the family-name sentence as well);
the page is opened at `{context}/en/user/profile/identity` (note c, `K1/k1.js`,
part `forms`). Scenario 15: a scratch reader and a scratch `manager`; the role
is `customRoles: [{key, level: 'author', name: 'Field Correspondent',
abbrev}]`, which leaves "Allow user self-registration" unticked (scenarios.md
"customRoles[]"); the role windows and the box on the tab as in note e
(`K3/k3.js`, part `roles`). The Site Access Options choice is made on that
scratch context alone, last, and the Roles tab is not saved after it (A4). A
role whose row comes first in the Roles list has no "Edit" there
(*Roles configuration*); on OJS and OPS the test then runs again on a fresh
context.

<a id="fn-a2"></a>
**f-a2** — `PublicProfileForm::uploadProfileImage()`: after
`uploadSiteFile()` and `getimagesize()`, the oversize branch runs
`$user->setData('profileImage', null); Repo::user()->edit($user, ['profileImage'])`
before returning `false`, and calls `$publicFileManager->removeSiteFile($filePath)`
where `$filePath` is `getSiteFilesPath()` (the directory), not
`$uploadName`; the uploaded file therefore stays and the previous image
record is gone (its file remains on disk, orphaned). Client-side, plupload's
`resize` applies to JPEG and PNG, so a GIF larger than 150 × 150 reaches the
server unshrunk. Live-probed 2026-09-03, all three apps: a 300 × 300 static
.gif over a 100 × 100 .jpg was refused with "The file could not be uploaded
or revised." and the .jpg was gone from the tab after a reload, while
`profileImage-{userId}.gif` (300 × 300) and the .jpg both stayed on disk; a
text file named `.png` was refused with the same sentence and the picture
stayed. Live-probed 2026-09-04 (claim check), all three apps: holds (each refusal also
raised a browser alert with the sentence).
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K3/k3.js`, part
`public`): the refused 300 × 300 .gif over a .png left both files served at
their addresses; over a 100 × 100 .gif it took the same name,
`profileImage-{userId}.gif`, and only the refused file was left.
Issue report: [pkp-e2e#793](https://github.com/pkp/e2e/issues/793) ([docs/issues/U03-A2-refused-gif-wipes-profile-image.md](../../../../docs/issues/U03-A2-refused-gif-wipes-profile-image.md)).

<a id="fn-a3"></a>
**f-a3** — `InvitationActionRedirectController::declineHandle()` builds the
confirm URL with `$context->getData('urlPath')` where `$context =
$request->getContext()`; the decline link of a site-level request is
`index/invitation/decline?…` (built by `InvitationHandler::getActionUrl()`
from the request's context, null at site level), so `$context` is null and
the call fatals. The accept path (`acceptHandle()`) never touches the
context. Reachable only on a multi-journal site (Rule 3), which the seeded
fleets become once a scratch context exists. Live-probed 2026-09-03, all
three apps, as a two-journal user: the site-level request's links read
`index/en/invitation/accept?id=…&key=…` and `…/decline?…`; "reject"
answered HTTP 500 with an empty body, the Contact tab still pending
afterwards; "confirm" landed on `index/en/user/profile#contact` with the new
address. Live-probed 2026-09-04 (claim check), all three apps: holds (500, 407 bytes, empty
title; the tab's "Cancel" then cleared the request). Fixed by
pkp/pkp-lib#13181 (lib/pkp `4d9ec3cbd0`, 2026-09-16; on OJS since lib/pkp
`efbba94ae7`, on OMP and OPS since `1bcd4dd55f`): `declineHandle()` builds the form's address from
`$this->invitation->getContextPath()` (`index` for an invitation without a
journal) and no longer reads `$request->getContext()`; since that commit
every email-change link is the site-level one, wherever the request was made
(note d). Live-probed 2026-09-17, OJS, three runs, two on a freshly reset
database: a two-journal account's request, saved on one journal's Contact
tab, mailed `index/invitation/decline?id=…&key=…`; opened signed in, it went
`index/invitation/decline` 302 → `index/en/invitation/decline` 200, the
"Decline Invitation" page; "Confirm Decline Invitation" POSTed
`index/en/invitation/confirmDecline` 302 → the Contact tab, the request gone
and the old address kept (the landing is finding A18). A request saved on
the site-level profile itself was not driven that day, and the OMP and OPS
lib/pkp pointers sat at `360badeef5`, before the commit. Live-probed
2026-09-18, OJS (lib/pkp `14473fe784`), OMP and OPS (both `1bcd4dd55f`, past
the commit), two runs each on fresh scratch contexts (the kept script
`shared/playwright/checks/sync/pkp-lib-13181/a1-a3-redrive.js`), identical on
the three apps: a two-context author's request saved on
`index/user/profile/contact` mailed `index/invitation/accept?id=…&key=…` and
`index/invitation/decline?id=…&key=…`; "reject", signed in, went
`index/invitation/decline` 302 → `index/en/invitation/decline` 200, "Decline
Invitation" with its sentence and button; "Confirm Decline Invitation" POSTed
`index/en/invitation/confirmDecline` 302 → `index/en/user/profile/contact`
302 → `index/en/user/profile` 200, ending on `index/en/user/profile#contact`
with the old address editable, no pending notice and the saved toast; the
same link opened again showed "Invitation Unavailable"; "confirm" on a second
request ended on the same tab with the new address in force; "reject" on a
third request in a signed-out browser showed the same page, and the button
led to the Login page (`index/en/login?source=…/index/en/user/profile/contact`)
with the request already gone from the signed-in session's Contact tab. No
response of 400 or above in any run. Retired 2026-09-18. A different case
stays open outside this spec (note f-a18): a "reject" link in the shape
mailed before the change.

<a id="fn-a4"></a>
**f-a4** — `user/userGroups.tpl`: `{if $currentContext}` renders the
`user.register.registerAs` section unconditionally and includes
`userGroupSelfRegistration.tpl`, which loops `$readerUserGroups[$contextId]`
etc.; `UserFormHelper::assignRoleContent()` `continue`s past contexts with
`disableUserReg`, leaving those arrays without the key, so the loops render
nothing. Live-probed 2026-09-03, all three apps: the section's
`user.register.registerAs` label does not render at all (the current journal
is never named), so a closed journal's own tab shows an empty `.section`
between the "Roles" legend and the fold; and the other-context list is not
filtered either: after closing a scratch journal it stayed listed by name
with no boxes in another journal's fold and on the site-level list (the
context loop prints every enabled context and only the box loops skip the
closed one). Live-probed 2026-09-04 (claim check), all three apps: holds; the closing
control is Site Access Options › "User Registration" (its strings in note
e), not a box named "Users can register".
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K3/k3.js`, part `own`,
on a copy of the database): with one journal open to registrations its own
tab had no link either (note e), and a "Save" with nothing changed on the
closed journal's tab ended Reader, Author and the reviewer role in the open
one, manager-given ones included, with "Your changes have been saved."; the
review asked for there answered "The current role does not have access to
this operation." until the boxes were ticked again on the open journal's
profile (OJS, OMP).
Issue report: [pkp-e2e#794](https://github.com/pkp/e2e/issues/794) ([docs/issues/U03-A4-closed-journal-listed-on-roles-tab.md](../../../../docs/issues/U03-A4-closed-journal-listed-on-roles-tab.md)).

<a id="fn-a5"></a>
**f-a5** — `ProfileHandler::profile()`: the query is
`UserUserGroup::withUserId($user->getId())->withActiveInFuture()->pluck('date_start')->first()`
with no `withContextId()`, evaluated whenever `$context` is set and
`$user->getRoles($context->getId())` is empty. Future-dated assignments are
created by role invitations with a start date (*User invitations*).
Live-probed 2026-09-03, all three apps: an Author role invited on a scratch
journal with start date 2026-10-15 and accepted showed the banner on that
journal's profile and, identically, on `publicknowledge` where the user
holds nothing; the journal where they are a manager showed none.
Live-probed 2026-09-04 (claim check), all three apps: holds (no banner on the site-level
profile either). Live-probed 2026-10-14 (drift sweep), all three apps, two
runs each (Rule 13; the kept script `shared/playwright/checks/U03/SW2/sw2.js`,
waiting roles inserted as an accepted dated invitation leaves them): a user
waiting to start in journal F on 2026-10-23 and in journal G on 2026-11-13
read "Your role is scheduled to begin on 2026-10-23" on G's profile as on
F's, and the same on the seeded journal, where they hold nothing; no
banner where they hold a role, none on the site-level profile, none for a
control account with no waiting role (`pluck('date_start')->first()`
takes the earliest).

<a id="fn-a6"></a>
**f-a6** — `UserFormHelper::saveRoleContent()`: for every self-registrable
group in every registration-enabled context, `userInGroup()` true and the
box absent from the POST → `Repo::userGroup()->endAssignments($contextId,
$userId, $groupId)`. Nothing distinguishes a self-registered membership from
an assigned one. Live-probed 2026-09-03, all three apps: an Author with one
active submission unticked "Author" and saved with the plain toast; My
Submissions then redirected to
`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`
("The current role does not have access to this operation.") with the
editorial navigation gone; re-ticking restored "Active submissions (1)" and
the workflow opened. A scratch reviewer (OJS "Reviewer", OMP "External
Reviewer") who unticked the box stayed in Users & Roles with an empty ROLES
cell. Live-probed 2026-09-04 (claim check), all three apps: holds, the OPS author lock-out included; a
manager-granted reviewer who unticked the box was left with empty ROLES and
START DATE cells.
Live-probed 2026-12-24 (claim check), OJS and OMP, two runs each
(`K3/k3.js`, part `roles`): a reviewer with an open request unticked the
box and saved with the plain message; the request's address and "My
Assignments as Reviewer" went to
`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`;
ticked again, the request opened as before.

<a id="fn-a7"></a>
**f-a7** — `user/changePassword.tpl`: `maxLength="32"` on `oldPassword`,
`password` and `password2`. *Login & sessions* A1 (reviewed 2026-08-25)
records the cap on the Login, Confirm Access, forced-change and reset forms
and the ruling to raise it; this template carries the same attribute.
Live-probed 2026-09-03, all three apps: 40 characters typed into each of the
three boxes leave 32. Live-probed 2026-09-04 (claim check), all three apps: holds.
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K4/k4.js`, part `pw`): a
scratch account made with a 41-character password typed it as "Current
password", 32 characters of which stayed in the box, and was refused with
"The current password you entered was incorrect.". The account was made by the
test tooling; that the role-invitation wizard takes a longer password whole,
and that the account then cannot sign in, rests on the issue report's walk
of 2026-10-03.
Issue report: [pkp-e2e#795](https://github.com/pkp/e2e/issues/795) ([docs/issues/U03-A7-password-boxes-keep-32-characters.md](../../../../docs/issues/U03-A7-password-boxes-keep-32-characters.md)).

<a id="fn-a8"></a>
**f-a8** — `ChangeProfileEmailInvite::getMailable()` addresses
`$this->getMailableReceiver()`, and `Invitation::getMailableReceiver()`
builds the identity from `Repo::user()->get($userId)` with
`setEmail($user->getEmail())` — the stored (old) address; the payload's
`newEmail` appears only in the body. `finalize()` sets the new address with
no check beyond the form's syntactic and uniqueness validation. The
on-screen notice is `user.pendingEmailChange`. Live-probed 2026-09-03, all
three apps: the mail catcher held one message for the old address (From and
To the user's own name and old address) and none for the new one; a second
request made after confirming went to the then-current address. Live-probed 2026-09-04 (claim check), all three apps: holds (five requests per app, every message to
the then-current address).

<a id="fn-a9"></a>
**f-a9** — Grep of `lib/pkp/templates/frontend`, each app's
`templates/frontend` and `plugins/themes/default/templates` (2026-09-03):
no reference to a user's `profileImage`; `getLocalizedBiography()` and
`getUrl()` occur only on contributor (`$author`) objects
(`omp/templates/frontend/objects/chapter.tpl`, `monograph_full.tpl`);
`editorialMasthead.tpl` and `editorialHistory.tpl` read `affiliation` and
`orcid`; the contributor's `getLocalizedBiography()` is what the item page's
`author_bios` block prints, fed from the profile through `newAuthorFromUser()`
(note d). The user API schema (`lib/pkp/schemas/user.json`) exposes
`biography` and `url`, so themes and plugins can read them. Live-probed
2026-09-03, all three apps: the masthead at `about/editorialMasthead` showed
role, start year and name and no image; a scenario-published scratch item
showed "Author Biography" with the profile's bio, no homepage link and no
picture; the new-submission contributor dialog carried the bio and the
homepage. Live-probed 2026-09-04 (claim check), all three apps: holds; the masthead printed
a verified ORCID icon and the affiliation beside a name, still no picture
and no homepage.

<a id="fn-a10"></a>
**f-a10** — The `CHANGE_EMAIL` template body ends `{$SITECONTACTNAME}`,
resolved by the site-contact variable from the request's context; with no
context (a site-level request, `index/…`) the value printed is the literal
"Array". Live-probed 2026-09-03, all three apps: the journal-level message
ended "Kind regards, Site Admin"; the site-level message of the same user
kind, sent by a two-journal user from `index/user/profile`, ended "Kind
regards, Array". Live-probed 2026-09-04 (claim check), all three apps: holds.
Issue report: [pkp-e2e#789](https://github.com/pkp/e2e/issues/789) ([docs/issues/U03-A10-site-profile-email-change-signs-off-array.md](../../../../docs/issues/U03-A10-site-profile-email-change-signs-off-array.md)).

<a id="fn-a11"></a>
**f-a11** — `ProfileTabHandler::savePassword()` answers a successful save
with a bare `JSONMessage(true)` and does not fetch the form again, where the
Contact and API Key saves return the re-fetched form; so the
`AjaxFormHandler` leaves the rendered form as it is (boxes filled), and the
sublabel's error state is removed without restoring the hint. The bare
answer dates from pkp-lib 90a749ab58 (`pkp/pkp-lib#491`, 2015), which moved
the form into the profile tabs; the same code is on `stable-3_5_0`,
`stable-3_4_0` and `stable-3_3_0`. Live-probed 2026-10-03 (issue-session walk) on `main` and
`stable-3_5_0`, all three apps, PKP's default test dataset, as `dbarnes`
(kept script `shared/playwright/checks/issues/profile-saved-tab-keeps-refusal/walk.js`):
a wrong current password with two different new ones, then a valid save:
the "Errors occurred processing this form" notice was still up about
300 ms after "Save", before the answer, and gone by 3 s, beside the toast
"Your changes have been saved."; the three boxes kept the typed passwords
and the line under "New password" stayed empty; signing in with the new
password worked. The notice is a trivial notification:
`Form::validate()` creates it with `createTrivialNotification()`, and
`NotificationHandler.js` `addTimerToNotifications()` fades every trivial
notice out 6000 ms after it is shown, in lib/pkp for all three apps; the
save's answer does not touch it. Live-probed and test-run 2026-10-06
(OPS main, three timed runs; OJS and OMP main, scenario 8 green): after the "np1"
refusal with no save, the notice stood fully visible to about 5.3 s,
faded at about 6.3 s and was removed by 7.4 s; with a valid save about
1 s after the refusal (a too-short and a wrong-current-password refusal
alike), "Your changes have been saved." and the notice stood side by side
until the fade at about 6.2 s; the OJS and OMP suites saw the notice
removed after the saved toast. The 2026-10-03 "gone by 3 s" reading fits
the same timer when the refusal came about 3 s before the save, and the
2026-09-03 and 2026-09-04 probes, which recorded the notice still above
the form, read it inside its six seconds. Re-walked 2026-10-15 on `main` and `stable-3_5_0`, all three apps, from the
default dataset (kept script
`shared/playwright/checks/issues/password-tab-not-cleared-after-save/walk.js`);
the fix the issue report proposes (return a freshly drawn form on a
successful save) was tried there: boxes empty, hint back, notice gone.
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K4/k4.js`, part `pw`), a
valid save after each kind of refusal: after a too-short new password and
after the browser's "This field is required." the line under "New password"
stayed empty, seven seconds after the refusal too, with the notice gone;
after a wrong current password alone, and after no refusal, the hint was
there; a reload or the tab reopened brought it back. "Save" pressed again on
the kept boxes was refused with "The current password you entered was
incorrect.", and the new password still signed in.
Issue report: [pkp-e2e#966](https://github.com/pkp/e2e/issues/966) ([docs/issues/U03-A11-password-tab-not-cleared-after-save.md](../../../../docs/issues/U03-A11-password-tab-not-cleared-after-save.md)).

<a id="fn-a12"></a>
**f-a12** — `changePassword.tpl` renders `{fbvFormButtons}` without
`hideCancel`, so `a.cancelButton` (`href="#"`) appears; `FormHandler::cancelForm`
fires a `formCanceled` event with no `cancelRedirectUrl` and no listener.
Live-probed 2026-09-03, all three apps: with the three boxes filled, "Cancel"
sent no request, changed no tab and kept the values. Live-probed 2026-09-04 (claim check),
all three apps: holds.
Issue report: [pkp-e2e#790](https://github.com/pkp/e2e/issues/790) ([docs/issues/U03-A12-password-tab-cancel-does-nothing.md](../../../../docs/issues/U03-A12-password-tab-cancel-does-nothing.md)).

<a id="fn-a13"></a>
**f-a13** — `Repo::author()->newAuthorFromUser()` copies `givenName` and
`familyName` and never `preferredPublicName`; the contributor schema has its
own `preferredPublicName`, left empty. Live-probed 2026-09-03, all three
apps: with "Preferred Public Name" saved as "Dr. Ulla P. Bergmann-Pub", Users
& Roles listed that name while the new submission's Contributors step listed
"Ulla Bergmann-Kept" and its "Edit" dialog had "Preferred Public Name"
empty. Live-probed 2026-09-04 (claim check), all three apps: holds; the Users & Roles
listing by the preferred name is per language (note c).

<a id="fn-a14"></a>
**f-a14** — All seven tab templates build the privacy link with
`{url page="about" op="privacy"}`; on the site-level profile
(`index/user/profile`) the request has no context, so the address is
`index/about/privacy`, which `AboutSiteHandler::privacy()` answers from the
site's own statement, throwing not-found when the statement is empty.
Live-probed 2026-09-04, all three apps: every tab's link at the site level
was `index/en/about/privacy` with `target="_blank"` and opened "404 Not
Found"; at journal level the same link opened that journal's "Privacy
Statement". A fix is to fall back to a journal's or the site's statement,
or to leave the sentence out where there is none.
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K3/k3.js`, part `own`,
on a copy of the database): with a statement written under Site Settings the
site-level link opened "Privacy Statement" with that text; with a journal's
own statement emptied, its Profile page kept the sentence and the link
answered 404, "404 Not Found".
Issue report: [pkp-e2e#791](https://github.com/pkp/e2e/issues/791) ([docs/issues/U03-A14-site-profile-privacy-link-not-found.md](../../../../docs/issues/U03-A14-site-profile-privacy-link-not-found.md)).

<a id="fn-a15"></a>
**f-a15** — `PublicProfileForm` adds `FormValidatorUrl` on `userUrl`, which
registers the client-side `url` check that writes `label.error` "Please
enter a valid URL." under the box. The form's own check re-runs on every
key press in the box, on leaving it and on "Save", and hides the label
once the value is valid. Live-probed 2026-09-04, all three apps: after
`example.org` was refused, `https://example.org` saved
(`save-public-profile` 200) with the toast while the label was read
visible, through further typing, until a full reload; that reading is
withdrawn. Live-probed 2026-10-07 (claim check), OJS, OMP and OPS `main`,
three runs each, kept script `shared/playwright/checks/U03/I07/i07.js`
(Rule 9c; Fields Public; scenario 7): "pkp.sfu.ca" › "Save" sent no
request and put the label under the box; the corrected address typed key
by key hid it before "Save", and the save (200, toast at 0.13–0.20 s)
never showed it again; a value filled in without key presses kept the
label until "Save", where it stood beside the toast for 0.05–0.17 s and
was then hidden, or until the box was left; a key pressed after either
save showed nothing; scenario 7's "example.org/home" corrected to
"https://example.org/home" ended with no label, the bio and the address
kept after a reload. No request failed and no script error was logged. On
`main`, lib/pkp's legacy form scripts (`js/controllers/form`, last changed
2025-05-14), `PublicProfileForm` and its template (2026-04-09) and
`ProfileTabHandler` are older than the 2026-09-04 probe, so that probe
read the instant between the toast and the check's clearing; an issues
session walk of 2026-10-03 saw the same on `stable-3_5_0`.

<a id="fn-a17"></a>
**f-a17** — The question is the `confirm()` raised by
`TabHandler.tabsBeforeActivate` when the tab's form has `formChangesTracked`
set (`form.dataHasChanged`); a submit clears the flag before the request
goes out (`FormHandler.submitFormWithValidation`), and the form the server
sends back refused is rendered by `AjaxFormHandler` without it, so only
typing into it sets the flag again (mechanism as in note b, not driven as
such). Live-probed 2026-09-04 (claim check), twice on each of the three
apps, the same runs note b cites. Another account's address typed into
"Email address", phone changed, Save: one POST to `profile-tab/save-contact` (HTTP
200, the refusal inside the form JSON), the tab re-rendered with "The
selected email address is already in use by another user." as the toast and
the box's label and the typed values still in the boxes; "Roles" or
"Public" then raised no dialog of any kind, the other tab opened at once,
and Contact reopened showed the account's own address and the saved phone.
The other end, for contrast: Country set to the blank entry, phone changed,
Save sent no request ("This field is required." under the dropdown), and
"Roles" or "Public" then raised the `confirm()` "The data on this form has
changed. Do you wish to continue without saving?" (Cancel kept the tab, OK
opened the other one); a phone typed into the re-rendered tab after the
server refusal raised it as well, and a tab whose last save succeeded asked
nothing.
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K1/k1.js`, parts `checks`,
`leave`): "name..name@mail.test" and "name.@mail.test" refused by the server
with "A valid email address is required.", and the next tab opened unasked;
the same after a refused save on Identity and on Password.
Issue report: [pkp-e2e#792](https://github.com/pkp/e2e/issues/792) ([docs/issues/U03-A17-contact-refused-save-lost-on-next-tab.md](../../../../docs/issues/U03-A17-contact-refused-save-lost-on-next-tab.md)).

<a id="fn-a18"></a>
**f-a18** — pkp/pkp-lib#13181 ("Invitation accept/decline URLs name the
wrong journal when the invitation is sent from a queued job"), on
`stable-3_5_0` lib/pkp `ac6b031624` and `78d439c8b8`, on the development
line `4d9ec3cbd0` and `aeac6f75cf` (all 2026-09-16), there on OJS since lib/pkp
`efbba94ae7` (2026-09-17) and on OMP and OPS since lib/pkp `1bcd4dd55f`
(2026-09-18); the OMP and OPS pointers sat at `360badeef5`, before both, on
2026-09-17. `InvitationHandler::getActionUrl()` and
`ChangeProfileEmailInviteRedirectController` (the redirects of
`acceptHandle()` and `confirmDecline()`) take the path from
`Invitation::getContextPath()`, and the email-change invitation never
receives the journal it was requested in (`BaseProfileForm::execute()`:
`$invite->initialize($user->getId())`, no context id), so both landings are
`index/user/profile/contact`; `ProfileHandler::profile()` forwards only an
account with exactly one journal (note b). Before the commits
`getActionUrl()` took the request's journal (`$request->getContext()`), so a
request made inside journal A mailed `{A}/invitation/…` and both landings
were `{A}/user/profile#contact` (the pre-change code; the 2026-09-03/04
probes of note d, which drove one-journal accounts; and, live-probed
2026-09-17 with the kept script below on OPS, whose lib/pkp `360badeef5`
still carries the pre-change code: an account with roles in two servers,
signed in at server A, got the links `{A}/invitation/accept?…` and
`{A}/invitation/decline?…` and landed on `{A}/user/profile#contact` after
"confirm" and after "reject"). Live-probed 2026-09-17,
OJS, three runs, two on a freshly reset database (the kept script
`shared/playwright/checks/sync/pkp-lib-13181/emailchange-links.js`, key `s3`,
with `s2` the one-journal control; outputs `.reports/sync/s17-13181/` and
`.reports/sync/s17-13181b/`): an author enrolled in two scratch journals,
signed in at A, saved the request at `{A}/user/profile#contact`; the links
read `index/invitation/accept|decline?id=…&key=…`; "confirm" went
`index/invitation/accept` → `index/en/invitation/accept` →
`index/en/user/profile/contact` → 200 `index/en/user/profile#contact`, page
title "Profile | Open Journal Systems", the header reading "Journals" and
"Open Journal Systems", the Contact tab with the new address and the toast
"Your changes have been saved."; "reject" then "Confirm Decline Invitation"
landed on the same address with the old address kept and the toast. The
one-journal control landed on `{journal}/user/profile#contact` each time.
Live-probed 2026-09-18, OJS (lib/pkp `14473fe784`), OMP and OPS (both
`1bcd4dd55f`), the same script, one run per app, identical on the three: an
author enrolled in two scratch contexts, signed in at A, saved the request at
`{A}/user/profile#contact`; the links and both chains read as on 2026-09-17,
and "confirm" and "reject" then "Confirm Decline Invitation" each ended on
`index/en/user/profile#contact` with the toast and no pending notice, titled
"Profile | Open Journal Systems" under the header's "Journals" and "Open
Journal Systems", "Profile | Open Monograph Press" under "Presses" and "Open
Monograph Press", "Profile | Open Preprint Systems" under "Servers" and "Open
Preprint Systems"; the one-context control ended on
`{context}/user/profile#contact`, titled "Profile | {the context's name}".
The same account type, asking at the site level, landed there again twice per
app that day (note f-a3). Live-probed 2026-10-14 (drift sweep), all three
apps, three runs each (the kept script
`shared/playwright/checks/U03/SW1/sw1.js`): the signed-out "confirm" of a
two-journal account showed the site's Login page
(`index/en/login?source=…/index/en/user/profile/contact`), and after
sign-in landed on `index/en/user/profile#contact`, titled "Profile | Open
Journal Systems" / "Profile | Open Monograph Press" / "Profile | Open
Preprint Systems", the new address editable, with the toast "Your changes
have been saved.". Passing the request's context id to `initialize()`, or falling back to
the request's journal when the invitation has none, would restore the
landing. The same change's other fault (a "reject" link mailed before
the upgrade) is [A28](#a28) (note f-a28). With the kept script's key `s4`
it reproduced on 2026-09-17 on OJS
and on 2026-09-18 on OJS, OMP and OPS alike: the pending request's link
opened in the old shape `{context}/invitation/decline?…` showed "Decline
Invitation", and "Confirm Decline Invitation" POSTed
`index/invitation/confirmDecline` 302 → GET
`index/en/invitation/confirmDecline` 500, a blank page, the request still
pending.
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K2/k2.js`, part `multi`): an
Author and a manager with a role in two scratch journals, asking at the
first: "confirm", and "reject" with "Confirm Decline Invitation", ended on
`index/en/user/profile#contact` under the site's title with the message at
the top right and the right address; the control with a role in one journal
landed on that journal's Contact tab both times, and
`index/user/profile/roles` ended on the journal's "Roles".

<a id="fn-a28"></a>
**f-a28** — pkp/pkp-lib#13181, PR pkp/pkp-lib#13341 (lib/pkp
`4d9ec3cbd0`, 2026-09-16; on 3.5 pkp/pkp-lib#13264, `ac6b031624`):
`InvitationActionRedirectController::declineHandle()` builds the decline
form's address from `Invitation::getContextPath()`, and the email-change
invitation is created without a journal (`BaseProfileForm::execute()`:
`$invite->initialize($user->getId())`, note f-a18), so a link in the old
shape `{journal}/invitation/decline?…` serves a form that posts to
`index/invitation/confirmDecline?…`. The site has two languages, so the
dispatcher answers that POST with a redirect inserting `/en/`; the
browser follows with a GET, and `InvitationHandler::confirmDecline()`
accepts only POST (`MethodNotAllowedHttpException`,
`InvitationHandler.php:70`). Live-probed 2026-09-17 on OJS and 2026-09-18
on OJS, OMP, OPS and 3.5 OJS (the kept script
`shared/playwright/checks/sync/pkp-lib-13181/emailchange-links.js`, key
`s4`; the old-shape link made by replacing `index` with the journal's
path in a link the new code mailed): POST 302
`index/invitation/confirmDecline` → GET 500
`index/en/invitation/confirmDecline`, a blank page, the request still
pending; the link as mailed declined and landed on the journal's Contact
tab. Re-driven on OJS 2026-09-25. Not in the suites: no seed holds a
request mailed before the upgrade, and the walk forges the old link's
shape. Open regression row in ci-triage.
Issue report: [pkp-e2e#1155](https://github.com/pkp/e2e/issues/1155) ([docs/issues/2026-09-17-pkp-lib-13181.md](../../../../docs/issues/2026-09-17-pkp-lib-13181.md)).

<a id="fn-a19"></a>
**f-a19** — `FormHandler.tinyMCEInitHandler_` (lib/pkp
`js/controllers/form/FormHandler.js`): the editor's blur handler copies its
text into the form's textarea with `save()` but never raises the form's
`formChange`, so `formChangesTracked` stays false; `TabHandler.tabsBeforeActivate`
then has nothing to ask about, and `SiteHandler.pageUnloadHandler_`, which
asks only for a form that raised `formChanged`, has nothing either.
Live-probed 2026-09-28, all three apps, two runs each on fresh scratch
contexts, as a scratch author and (the "Signature" case) a scratch section
editor: "Signature" typed and "Identity" pressed at once, "Signature" typed
and then a click into "Phone" (the textarea then held `<p>Unsent signature
c2</p>`), "Mailing Address" typed, and "Bio Statement" typed on Public each
opened Identity with no dialog; the tab reopened showed the editor empty
(read through `tinymce.get(id)`), as it was after a full reload. Controls
in the same runs: "Phone" alone and "Homepage URL" alone raised the
`confirm()`; "Signature" with "Phone" raised it, Cancel kept both typed
values and OK lost both, after a reload too. Reloading with "Signature"
alone raised no `beforeunload` dialog and the text was gone, while an
unsent "Phone" raised one (note b). First sighted 2026-09-28 on the
Contact tab from the editorial-decision claim check, three runs per app.
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K1/k1.js`, parts `leave`,
`disc`): "Signature" alone, then the journal's name at the top left: no
question, and the text gone, where "Phone" raised the browser's question.
"Add discussion" with "Message" alone typed closed by "Close" at once and
reopened empty, and a reply typed in "Add Message" likewise; a "Subject"
typed raised the `confirm()`. The other places the entry names (review,
static page, custom block, reviewer email, issue) were not driven that day:
they rest on the issue report's walk on this version of 2026-12-15.
Issue report: [pkp-e2e#375](https://github.com/pkp/e2e/issues/375) ([docs/issues/U09-A19-static-page-content-change-lost-on-close.md](../../../../docs/issues/U09-A19-static-page-content-change-lost-on-close.md)).

<a id="fn-a20"></a>
**f-a20** — `Repo::userInterest()->setInterestsForUser()`
(`classes/user/interest/Repository.php`) takes the posted interests, or a
typed string split on "," without trimming; it looks each part up by exact
name, creates the parts it does not find (trimmed, so " ethics" is stored
as a second "ethics" entry), deletes the account's links and links every
entry whose name was posted, so an account posting "ethics" is linked to
every "ethics" entry. The site-wide Register page passes its plain text
box through the same method, which is how the second copy arises there. Live-probed 2026-10-07
(claim check), OJS and OMP `main`, two runs each with fresh words, kept
script `shared/playwright/checks/U03/I07/i07.js` (Rule 8d): two visitors
registered on the site-wide Register page with "glacier…, ethics…" each;
the vocabulary then held one "glacier…" entry and two "ethics…" entries,
each visitor linked to one. The first visitor's Roles tab showed the two
chips; "Save" with nothing changed posted `interests[]=glacier…&interests[]=ethics…`
(200, "Your changes have been saved."), after which the account was linked
to all three entries, the tab still showed two chips, and the manager's
Users & Roles › "Edit" › "View more details" read "Reviewing interests
glacier…, ethics…, ethics…" (before the save: "glacier…, ethics…"). Two
earlier runs that reused fixed words across runs showed the growth: three
copies, and "ethics" three times on OJS. OPS registers the
copies the same way, and its Roles tab posts and saves the interests as
the other two do. Live-probed 2026-12-24 (claim check), all three apps, two runs each
(`K3/k3.js`, part `register`): with three copies stored, a newcomer who
typed the interest first in the list on the journal's own Register page (OJS,
OMP) was listed with it three times at once, before any Roles "Save"; on all
three apps, removing the interest and saving left the account without it,
and adding it again listed every stored copy.
Issue report: [pkp-e2e#967](https://github.com/pkp/e2e/issues/967) ([docs/issues/U03-A20-interest-listed-twice-after-roles-save.md](../../../../docs/issues/U03-A20-interest-listed-twice-after-roles-save.md)).

<a id="fn-a21"></a>
**f-a21** — `ChangeProfileEmailInviteRedirectController::acceptHandle()`
finalizes the request on the link's key alone (note d), then redirects to
`user/profile/contact`, which shows the session's own account (note a).
Live-probed 2026-10-14 (drift sweep), all three apps, three runs each (the
kept script `shared/playwright/checks/U03/SW1/sw1.js`): the "confirm" link
of one scratch author's pending request, opened in a browser signed in as
another scratch author, switched the first account's address (read in the
database before and after) and landed on the second account's own
`{context}/user/profile#contact`, its own address in the box, with no
toast and no in-tab message.
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K2/k2.js`, part `links`): the
"reject" link opened by another signed-in account showed "Decline
Invitation", and "Confirm Decline Invitation" discarded the request and
landed on that account's own Contact tab with no message; after "confirm" and
after "reject" alike the requesting account's next Profile page, in its own
browser, showed "Your changes have been saved." (the notification is stored
for the requesting user).

<a id="fn-a22"></a>
**f-a22** — `user/changePassword.tpl` (labels and sublabel as in note g).
Live-probed 2026-10-14 (drift sweep), all three apps, two runs each, every
roster level (the kept script `shared/playwright/checks/U03/SW3/sw3.js`):
the accessibility snapshot of the Password tab read a `textbox` with no
name for "Current password" (no `label[for]` on `oldPassword`), `textbox
"The password must be at least 6 characters."` for "New password" and
`textbox "Repeat new password"` for the third box, whose words sit on the
line under it.
Read 2026-12-24 (claim check), all three apps, two runs each (the
kept script `shared/playwright/checks/U03/SW1/sw1.js`, phase `shell`):
the accessibility snapshots of Identity, Contact and Roles read a `textbox`
with no name for "Given Name", "Family Name", "Preferred Public Name",
"Affiliation" and "Reviewing interests"; "Preferred Avatar Initials", "Email
address", "Phone", "Country" and, on Public, "Homepage URL" carried their
labels.

<a id="fn-a23"></a>
**f-a23** — Live-probed 2026-10-14 (drift sweep), all three apps, three
runs each (the kept script `shared/playwright/checks/U03/SW1/sw1.js`): a
scratch account with "Preferred Public Name" "Dr. Pia Preferred" (given
name "Pia", family name "Plain") requested an email change; the message
read From "Dr. Pia Preferred", To "Pia Plain", and opened "Dear Pia
Plain,". A "Decline Submission" message composed for an author whose
preferred name was "Dr. Wren Preferred" read "To: Dr. Wren Preferred" and
opened "Dear Dr. Wren Preferred," (two runs per app).

<a id="fn-a25"></a>
**f-a25** — The tab press fetches the tab with `GET
{context}/$$$call$$$/tab/user/profile-tab/<op>`, answered 302 →
`{context}/login?source=…` 200, an HTML page the tab's script reads as
data. Run records of 2026-10-14 (drift sweep), all three apps, seven runs
(the kept script `shared/playwright/checks/U03/SW3/sw3.js`, phase
`password`, one press per phase): each such press, the first request
after the change, logged the uncaught page error "Unexpected
token '<', "<!DOCTYPE "... is not valid JSON", and the page's script stayed
busy for 30 s after it; the panel stayed empty for a tab not opened
before and kept the Contact form for a tab opened before (note g).
Live-probed 2026-10-15 (claim check), OJS, OMP and OPS on `main` (lib/pkp
`b17fadae59`) and OJS and OMP on `stable-3_5_0` (`4045d9241e`), two runs
each, `rvaca` on PKP's default dataset in two browsers (the kept script
`shared/playwright/checks/U03/J15/j15.js`, modes `pw` and `pwrev`): only
the first request after the change got the 302 to the Login page, and
only a first tab press logged the page error; the later presses (the
other six tabs, then "Save" on Identity) were answered 200 JSON with the
alert and no page error (f-a26). A first request made instead from a
second page of the same browser, the "Search" of Settings › Website ›
Plugins with "u03j15" typed, `POST
…/grid/settings/plugins/settings-plugin-grid/fetch-grid`, was answered
302 → the Login page 200 with no alert and no page error: the search box
kept "u03j15", a spinner stayed beside "Search" and the list did not
change. That "Search" sent later (after the tab presses) was answered
200 JSON and raised the alert "The current role does not have access to
this operation." (`user.authorization.roleBasedAccessDenied`, the
`RoleBasedHandlerOperationPolicy` message, through
`PKPComponentRouter::handleAuthorizationFailure()`); the list did not
change.
Live-probed 2026-12-24 (claim check), all three apps, two runs each (`K4/k4.js`, parts `stale` and
`ways`), one first press per page left open. "Record Decision" for "Decline
Submission": `POST …/submissions/{id}/decisions` 302 → the Login page 200,
the window "Submission Declined", the submission's status and decisions
unchanged in the database, no message to the author. The wizard's title:
the save 302 → Login 200, "Last saved 8 seconds ago", reloaded at once the
old title and no dialog; typed on, 403 three times, "Reconnecting", the
"Error" window, and "Unsaved Changes" after signing in. "Masthead": "Saved",
nothing stored; the second "Save" 403 with the sentence the entry quotes.
Contact's "Save", and a reviewer's "Save for Later" and "Submit Review" (OJS,
OMP): the Login page fetched into the form, the button disabled, a spinner,
no page error; a tab pressed after Contact's "Save" raised "Login required.".
Plugins' "Search" as on 2026-10-15. The password changed on one's own row in
the "Users" tab of the "Settings wizard", through "Reset Password" and at
sign-in: the 302 and the script error on the first tab press; set there by
somebody else: 200 JSON with the alert from the first press on. Only the
first tab press logged a page error.
Issue report: [pkp-e2e#970](https://github.com/pkp/e2e/issues/970) ([docs/issues/U03-A25-stale-session-tab-press-script-error.md](../../../../docs/issues/U03-A25-stale-session-tab-press-script-error.md)).

<a id="fn-a26"></a>
**f-a26** — The key `user.authorization.userRequired` is
`UserRequiredPolicy`'s default message (lib/pkp `7e53bc157b`, 2012-05-07,
"Added user required policy");
`PKPComponentRouter::handleAuthorizationFailure()` passes it through
`__()` into the JSON message the page shows as an alert, and no locale
file in any language defines it, in lib/pkp or in the app: grep over
every non-PHP file on `main` OJS, OMP and OPS (lib/pkp `b17fadae59`),
`stable-3_5_0` OJS, OMP and OPS (`4045d9241e`), `stable-3_4_0` OJS
(`30303e536a`) and `stable-3_3_0` OJS (`d446601ebe`, tag 3_3_0-23), 0
hits. `[debug] show_stacktrace` is Off, so nothing is appended to it.
Live-probed 2026-10-15 (claim check; Rules 6a and 10b), OJS, OMP and OPS
on `main` and OJS and OMP on `stable-3_5_0`, two runs each, the same on
all, `rvaca` on PKP's default dataset in two browsers (the kept script
`shared/playwright/checks/U03/J15/j15.js`, modes `pw`, `pwrev` and
`email`): after a password change, each press after the first request
(the other six tabs, and "Save" on Identity with "RJ" typed in "Preferred
Avatar Initials") got `GET …/tab/user/profile-tab/<op>` or `POST
…/save-identity` answered 200 JSON and the alert, with no page error;
after OK the pressed tab was marked open, a tab opened there before
(Contact, Identity) showed its old form and the others an empty panel,
"RJ" stayed in the box, "Save" could be pressed again, and the database
kept the account's initials unchanged. After an email change the first
tab press already got the 200 JSON and the alert, then the same for
every press; no 302 and no page error in that mode. That day the
"Keep me logged in" cookie went unread (*Login & sessions* A14, fixed
2026-10-31), which reads like an unticked sign-in today; the 2026-11-01
reads in note d have a ticked browser signed back in after the email
change and an unticked one's every tab press and "Save" raising the
alert (`J15_UNTICK=1`; the ticked control raised none). A reload reached the
Login page with no alert in both modes. The first browser put the
account back after each mode (password set back, pending request
cancelled). The expired and signed-out-elsewhere sessions are read from
the code: their next request arrives with no user and meets the same
policy. pkp/pkp-lib#13862 (for pkp/pkp-lib#13527) points
`UserRequiredPolicy`'s default message at the existing
`user.authorization.loginRequired` ("Login required.", the default of
`PKPSiteAccessPolicy`, translated in 55 of 71 lib/pkp locales; a missing
key is not looked up in English, so a new key would have stayed a code
in the others). Driven 2026-11-26 at the PR head `f5878bb94c` (merge ref
`a32bdde19f`), before its merge, OJS on `main` (the kept script
`shared/playwright/checks/sync/pkp-lib-13527/walk.js`, step `userReq`):
a signed-out `GET …/$$$call$$$/tab/user/profile-tab/identity` was
answered 200 `{"status":false,"content":"Login required."}`, where the
base `8096e67cd2` answered
`"content":"##user.authorization.userRequired##"`. A26 is retired.

<a id="fn-a27"></a>
**f-a27** — `PKP\middleware\DecodeApiTokenWithValidation::handle()`
answers a `DomainException` or `UnexpectedValueException` from
`PKPJwt::decode()` (the wrong number of dot-separated segments, a
segment that is not base64 or not JSON, a payload that is not an
object, an unsupported or mismatched `alg`) with 400 and
`__('api.400.tokenCouldNotBeDecoded')`, passing no `error` parameter, so
the `{$error}` of `locale/en/api.po` stays in the text. A bad signature
is caught first, as `SignatureInvalidException`, and answers 400
`api.400.invalidApiToken`. The parameter was lost in pkp/pkp-lib#7698
(the Laravel router, `71e79e31e3`, 2023-10-13, first tagged 3.5.0-0);
3.4's and 3.3's `ApiTokenDecodingMiddleware` passed
`['error' => $e->getMessage()]`, so they fill it with the decoder's
message (read in the code). Live-probed 2026-10-19 (Side effects "On
deleting an API key"), OJS, OMP and OPS on `main` and `stable-3_5_0`,
two runs each, the same on all, `dbarnes` on PKP's default dataset with
`api_key_secret` set for the run (the kept script
`shared/playwright/checks/U03/H19/h19.js`): `GET {context}/api/v1/submissions`
with no cookie answered 400 `{"error":"The apiToken could not be
decoded because of the following error: {$error}"}` for 12 token
shapes sent as a bearer token: `abc`, a 33-character string with no
dots, two segments, the key plus `.x`, `..`, a payload `!!!!`, a
payload that is base64 of `{not json` or of `123`, a header `!!!!`, a
header that is base64 of `{oops`, a header `{"alg":"none"}` with an
empty signature, a header `{"alg":"HS512"}`; the same for `abc` and two
segments as `?apiToken=`, and for `abc` again after "Delete" (15
requests a run); no server log line and no 5xx. The same runs: the
valid key 200, the key with its signature's first character changed
400 `api.400.invalidApiToken` (also for the deleted key so changed: the
signature is checked before the key is looked up), the deleted key 401.
Issue report: [pkp-e2e#1040](https://github.com/pkp/e2e/issues/1040) ([docs/issues/U03-A27-api-token-undecodable-error-unfilled.md](../../../../docs/issues/U03-A27-api-token-undecodable-error-unfilled.md)).

<a id="fn-omp1"></a>
**f-omp1** — `omp/registry/userGroups.xml`: `permitSelfRegistration="true"`
on `default.groups.name.author` ("Author"), `chapterAuthor` ("Chapter
Author"), `externalReviewer` ("External Reviewer") and `reader` ("Reader");
`internalReviewer` ("Internal Reviewer") carries no flag. Labels from
`omp/locale/en/default.po` and the shared `lib/pkp/locale/en/default.po`.
Reviewer groups render after author groups (note e), so the tab's order is
Reader, Author, Chapter Author, External Reviewer. Live-probed 2026-09-04 (claim check):
holds for every permission level driven (reader, author, section editor,
reviewer, manager, administrator).

<a id="fn-ops1"></a>
**f-ops1** — `ops/registry/userGroups.xml`: self-registration flag on
`author` and `reader` only; no group carries the reviewer role, so
`UserFormHelper` finds no reviewer group. `user/userGroups.tpl` prints the
interests section with no condition, and `RolesForm::execute()` saves what
it posts, on OPS as elsewhere (driven 2026-12-24, note e). The walk of *Registration &
account validation* OPS1's report ran on `stable-3_5_0` on 2026-10-13 (OPS
`399c4ebca3`, lib/pkp `8094f06bf5`). Live-probed 2026-09-03: the OPS Roles
tab offered "Reader" and "Author" for every level; OMP offered "Reader",
"Author", "Chapter Author", "External Reviewer" (the OMP1 order).
Live-probed 2026-09-04 (claim check): holds; the OPS journal-level Register
page showed no reviewer box and no interests box, and the site-level
Register page was not opened.

<a id="fn-ops2"></a>
**f-ops2** — `ChangeProfileEmailInvitationNotify` is seeded in all three
`registry/emailTemplates.xml` files and sent through the shared invitation
code, but the Manage Emails list is built from each app's
`mail/Repository::map()`, and OPS's map omits the mailable (the same
omission as *User invitations* OPS1 for the role invitation). Live-probed
2026-09-03: Settings › Workflow › Emails › "Add and edit templates" lists 66
entries on OJS and 56 on OMP, each with "Change Email Address Invitation"
("Users who request a change to their email address in their user profile
will receive this request to confirm.", "Edit" opening "Edit Template" with
subject "Confirm account contact email change request"); OPS lists 17 and
the string "Change Email" occurs nowhere on the page, while the OPS scratch
user's request delivered the same mail. Live-probed 2026-09-04 (claim check): holds (66 /
56 / 17 templates again). Live-probed 2026-12-24 (claim check), all three apps, two runs each
(`K2/k2.js`, part `template`, scratch contexts): on this version the list
holds 67 rows on a journal, 57 on a press and 18 on a preprint server, where
a search for "Change Email" answers "No items found.". The nine on both other
lists and not on the preprint server's: "Change Email Address Invitation",
"User Invited to Role Notification", "User Role Ended Notification", "User
Role Masthead Visibility Update Notification", "Submission Saved for Later",
"Submission Needs Editor", `orcidCollectAuthorId`,
`orcidRequestAuthorAuthorization` and `orcidRequestUpdateScope`. Only the
email-change message was seen sent by a preprint server; that it sends the
other eight is a reading of the code.
Issue report: [pkp-e2e#519](https://github.com/pkp/e2e/issues/519) ([docs/issues/U06-OPS1-preprint-emails-list-misses-sent-emails.md](../../../../docs/issues/U06-OPS1-preprint-emails-list-misses-sent-emails.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| User page base (index → profile; access-denied page rendered here, specified in *Login & sessions*) | `user/index` · `user/authorizationDenied` | ROUTE-028 |
| Profile page + tab shell | `{journal}/user/profile[/{tab}]` (site level: `index/user/profile`) | ROUTE-029 · AFFU-053..060 |
| App user-page subclasses (no profile overrides) | OMP / OPS `pages/user/UserHandler.php` | ROUTE-071 · ROUTE-087 |
| Tab forms (component ops) | `tab.user.ProfileTabHandler` — `identity`/`saveIdentity`, `contact`/`saveContact`, `roles`/`saveRoles`, `publicProfile`/`savePublicProfile`/`uploadProfileImage`/`deleteProfileImage`, `changePassword`/`savePassword`, `notificationSettings`/`saveNotificationSettings`, `apiProfile`/`saveAPIProfile` | GRID-065 |
| Identity tab | Profile → "Identity" | AFFU-061..064, 067..068 (ORCID block AFFU-065..066: *ORCID integration*) |
| Contact tab | Profile → "Contact" | AFFU-069..077 |
| Roles tab | Profile → "Roles" | AFFU-078..083 |
| Public tab | Profile → "Public" | AFFU-084..088 |
| Password tab | Profile → "Password" | AFFU-089..092 |
| Notifications tab (shell only) | Profile → "Notifications" | AFFU-058 (boxes AFFU-093..095: [Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)) |
| API Key tab | Profile → "API Key" | AFFU-096..098 |
| Email-change confirmation mail + links | `CHANGE_EMAIL` → `index/invitation/accept?id=…&key=…` · `index/invitation/decline?…` for every request (since pkp/pkp-lib#13181; before it `{journal}/invitation/…` for a request made inside a journal) → POST `confirmDecline` | MAIL-003 |
| User record | `lib/pkp/schemas/user.json` (the fields these tabs edit) | SET-027 |
| Config, no screen | `config.inc.php` `[security] api_key_secret` · `[invitations] expiration_days` | — |

## Reference — code anchors

- `lib/pkp/pages/user/ProfileHandler.php` · `PKPUserHandler.php` · `index.php`; app `pages/user/UserHandler.php` (OJS: subscription ops only; OMP: empty; OPS: incomplete-setup check)
- `lib/pkp/controllers/tab/user/ProfileTabHandler.php` — every tab op
- `lib/pkp/classes/user/form/BaseProfileForm.php` · `IdentityForm.php` · `ContactForm.php` · `RolesForm.php` · `UserFormHelper.php` · `PublicProfileForm.php` · `ChangePasswordForm.php` · `APIProfileForm.php`
- `lib/pkp/classes/notification/form/PKPNotificationSettingsForm.php` + app `classes/notification/form/NotificationSettingsForm.php`
- `lib/pkp/classes/invitation/invitations/changeProfileEmail/` (`ChangeProfileEmailInvite.php`, `handlers/ChangeProfileEmailInviteRedirectController.php`) · `lib/pkp/classes/invitation/core/Invitation.php` · `InvitationActionRedirectController.php` · `lib/pkp/pages/invitation/InvitationHandler.php`
- `lib/pkp/classes/mail/mailables/ChangeProfileEmailInvitationNotify.php` · `registry/emailTemplates.xml` (`CHANGE_EMAIL`, all three apps)
- `lib/pkp/classes/identity/Identity.php` (`getFullName`, `getDisplayInitials`)
- `lib/pkp/classes/user/interest/Repository.php` (`getAllInterests`, `setInterestsForUser`) · `lib/pkp/pages/user/PKPUserHandler.php` (`getInterests`) · `lib/pkp/classes/author/Repository.php` (`newAuthorFromUser`)
- `lib/pkp/classes/userGroup/Repository.php` (`assignUserToGroup`, `endAssignments`, `userInGroup`) · `registry/userGroups.xml` per app
- Templates: `lib/pkp/templates/user/{profile,identityForm,contactForm,rolesForm,userGroups,userGroupSelfRegistration,publicProfileForm,changePassword,apiProfileForm,notificationSettingsForm}.tpl` · `form/interestsInput.tpl` · `invitation/declineInvitation.tpl`
- `lib/pkp/pages/about/AboutSiteHandler.php` (`privacy`, the page behind the privacy link)
- JS: `lib/pkp/js/controllers/TabHandler.js` · `NotificationHandler.js` (where a tab's message shows) · `form/FormHandler.js` · `form/AjaxFormHandler.js` · `form/FileUploadFormHandler.js`
- UI library: `src/components/TopNavActions/TopNavActions.vue` (Edit Profile entry, avatar) · `src/components/InitialsAvatar/InitialsAvatar.vue`
