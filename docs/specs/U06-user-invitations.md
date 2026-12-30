---
name: user-invitations
status: verified
---

# User invitations

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Journal teams grow by invitation. A manager picks a person, either someone
already registered or a complete outsider, names the roles they should hold
(with a start date, an optional end date, and whether they appear on the
journal's public masthead), and sends them an email invitation. The recipient
follows the emailed link to accept or decline. A new person creates an
account on the spot; an existing user has the roles linked to their account.
Until the recipient answers, the manager can watch, edit, or cancel the
pending invitation from the same screen where users are managed. Invitations
expire on their own after a few days, so a stale link never grants a role.

## Actors & permissions

"The recipient" below means whoever holds the emailed invitation link. Every
sending capability lives on the **Users & Roles** screen (Users tab), and
"whoever opens Users & Roles" means the people [User
management](U53-users-management.md) lets in: the Site Administrator, and
the manager-level roles while "Permit changes to Settings" is ticked for
them (on a journal or press the Journal Manager, the Editor and the
Production Editor; on a preprint server the Preprint Server Manager).

| Action | Who may, and when |
|--------|--------------------|
| **See pending invitations** | • Whoever opens Users & Roles: the "Invitations" table there <sup>a</sup> |
| **Invite to a role** (open the send wizard) | • Whoever opens Users & Roles: the "Invite to a role" button. No other role is offered the button <sup>a</sup><br>• The same people, by typing the wizard's own address: the one "Invite to a role" opens, `{journal}/invitation/create/userRoleAssignment`, or the one "Edit Invitation" opens for a pending invitation. Anyone else signed in gets the access-denied page, "The current role does not have access to this operation.", and a signed-out visitor gets the sign-in screen. ⚠ [A12](#a12) The "Invite to a role" address with a made-up word, such as "nosuchtype", in place of "userRoleAssignment" fails on the server and shows an empty page <sup>b</sup> |
| **Edit a pending invitation** | • Whoever opens Users & Roles: "Edit" in the "More Actions" menu of the invitation's row, then "Edit Invitation" (Rule 12) <sup>a</sup><br>• Nobody, for another journal's invitation. The address "Edit Invitation" opens ends in the invitation's number. Typed under this journal's address with the number of another journal's invitation, it shows "404 Not Found", the same page as a number no invitation has. Under the other journal's own address the same number opens that journal's edit wizard for whoever opens its Users & Roles <sup>b</sup> |
| **Cancel a pending invitation** | • Whoever opens Users & Roles: "Cancel Invite" in the same menu <sup>a</sup> |
| **Propose roles for an existing member** | • Whoever opens Users & Roles: the user row's Edit action opens the same wizard (Rule 13), and so does "Invite to a role" once "Search User" finds them (Rule 13a) <sup>a</sup> <sup>c</sup> |
| **Accept or decline** | • The recipient: via the emailed links, while the invitation is pending. This works signed out, and no credentials are asked (Rules 6–7) <sup>f</sup> |
| **Customize the invitation email for one send** | • Whoever is sending: the wizard's compose step, which edits the subject and body (Fields) <sup>g</sup> |
| **Edit the stored invitation email template** | • Site Administrator and Journal Manager, on a journal or press also the Production Editor and the Editor: on the Emails settings screen, which belongs to the emails-management feature. Every other role gets "The current role does not have access to this operation.", and a signed-out visitor the sign-in screen<br>• ⚠ [OPS1](#ops1) On a preprint server the Site Administrator and the Preprint Server Manager open that screen, but the template has no row there <sup>j</sup> |

## Fields & validation

On a press the "Journal Masthead" column reads "Press Masthead", and on a
preprint server "Server Masthead". Button labels containing "OJS" carry the
app's own acronym: a press shows "Create OMP account" and "Accept And
Continue to OMP", a preprint server "Accept And Continue to OPS". The search
step's miss, "The user does not have a role in this journal", reads "The
user does not have a role in this press" on a press and "The user does not
have a role in this server" on a preprint server. <sup>h</sup>

Send wizard. The fields below are for a **new** invitee. For an existing
user the personal fields show read-only. On a member's Edit page (Rule 13)
"View more details" adds seven more read-only lines: Homepage URL, Phone,
Working Languages, Reviewing interests, Bio Statement, Mailing Address and
Signature, an empty one reading "--". Nothing folds them back, and the
search path (Rule 13a) has no such button. <sup>c</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Search for a user by email address, username, or ORCID iD" | yes (to pass step 1) | Finds an account that has a role in this journal, by its whole email address, else its username, else its ORCID iD (with or without the web address in front of it), typed in the same letter case; spaces around it do not count. Everything else is a miss, also another journal's account, a member's address or username in capitals, and a person's name: the wizard goes on to "Enter details" with "The user does not have a role in this journal". There an email address arrives typed into the Email field. Any other text is discarded and the Email field arrives empty; so is an address with no dot after the "@", though the Email field itself accepts one. Left empty, or holding spaces alone, the search stays on its step with "Provide at least one search criteria." Only the "Search User" button searches; pressing Enter does nothing <sup>h</sup> |
| Email address / Given Name / Family Name | email only | An empty Email address is refused with "This field is required when user id is not present.", a malformed one with "This is not a valid email address." <sup>h</sup> "Enter details" has no Affiliation box, so the "Affiliation:" line of the "Cancel Invite" confirmation (Rule 16) stays empty for an invitation sent from this wizard. Names are optional; helper text notes the invitee can change them. On a journal with a second form language (Settings), a button named for that language sits above the fields, and each name field counts its filled languages ("0/2 languages completed"). The second language's boxes start hidden and its button opens them ("French" opens "Given Name in French" and "Family Name in French"), unless it is the site's primary language: then its boxes arrive open beside the journal's own, its button shown selected, and pressing the button hides them. On a French journal of a site whose primary language is English, "Given Name in English" and "Family Name in English" are open from the start, with the manager's screens in either language. The email greets by the name in the journal's primary language, else in the site's, else in whichever language one was entered, on the "To" line too (Side effects). <sup>i</sup> If the address gains an account before the invitation is accepted, what the recipient then sees was not verified live <sup>o</sup> |
| Role (per row, "Select a new role") | at least one row | Roles the person already holds are not offered. A role already chosen in another row is listed but cannot be picked. From the second row on, a row's fields lose their screen-reader names ⚠ [A8](#a8) <sup>i</sup> |
| Start Date (per role row) | yes | A date in the past takes effect as "today" at acceptance (Rule 8) ⚠ [A8](#a8) |
| End Date (per role row) | no | Cannot be entered when inviting. An added role row's END DATE cell shows "---" and holds no input. The column only displays dates on an existing member's current roles (Rule 13) <sup>i</sup> |
| Journal Masthead (per role row) | yes | The select starts blank ("Appear on the masthead" / "Does not appear on the masthead"). Leaving it empty blocks the step with "This field is required." On a journal or press (a preprint server's role select offers no reviewer role), choosing Reviewer replaces the select with fixed text, so there is no choice to make: "Appear on the masthead" while "Enable listing of reviewers on the masthead" is ticked, "Does not appear on the masthead" otherwise (the default on a new journal or press). With "Present a masthead based on user enrollments" unticked the column is gone (Settings) ⚠ [A8](#a8) <sup>i</sup> |
| Email subject & body (compose step) | prefilled | Freely editable for this send. ⚠ [A34](#a34) An emptied Subject is not refused, and the stored one goes out. On a default install the "Email Templates" › "Find Template" list offers "User Invited to Role Notification" alone, also after typing another email's template name such as "Password", and picking it leaves the subject as it was <sup>g</sup> |

Accept wizard (new invitee):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Username | yes | Must not be taken. A username already in use is refused on "Create OJS account": "There is already an existing user with the username {username}. Try another one." shows under the field, and the step stays. One taken after that step, by another newcomer who accepts first, is refused only when "Accept And Continue to OJS" is pressed, and nothing on screen says so ⚠ [A13](#a13). More than 32 characters are refused with "This may not be greater than 32 characters." ⚠ [A35](#a35) An empty Username is refused in a developer's words <sup>o</sup> |
| Password | yes | At least the site's minimum length, six characters on a default install (Settings). The field states it: "It should be at least 6 characters long and could be a combination of uppercase letters, lowercase letters, numbers and symbols". A shorter one is refused on "Save and continue": "The password must be at least {N} characters." shows under the field, {N} being that minimum, and the step stays. An empty one is refused as an empty Username is ⚠ [A35](#a35) <sup>o</sup> |
| Privacy consent ("Yes, I agree to have my data collected…") | yes | Unchecked blocks the step with "Please confirm that you have read and agree to the privacy statement". The label's "Privacy Statement" link opens the journal's Privacy Statement in the same tab, which empties boxes already filled in ⚠ [A36](#a36) <sup>o</sup> |
| Given Name / Family Name / Country of affiliation / Affiliation | given name, country of affiliation | Collected on the "Enter details" step, which arrives holding the given and family name the manager entered. A name the manager entered only in another of the journal's form languages sits in that language's boxes, behind the button named for it ("French"), and Given Name arrives empty. On a journal whose forms are in French only, the step also offers boxes in the site's primary language, English; with only the French names filled in, "Save and continue" stores the same names in both. Editable again from the review step via its Edit button <sup>k</sup> |
| "ORCID iD" (shown, not editable) | — | Shown on a newcomer's "Enter details", below the invitation's "Email address", and under "User Details" on an existing user's "Review & create account". A recipient with an ORCID iD sees the iD itself, verified or not, with nothing to tell the two apart. One with no iD reads "Not verified. You can verify your ORCID iD from your profile section in OJS." (a press "in OMP.", a preprint server "in OPS."). ⚠ [A19](#a19) That advice shows also while ORCID is off for the journal, when the profile offers no ORCID iD to verify <sup>k</sup> |

## Rules & state

<a id="invitation-states"></a>
1. An invitation is either **being composed** (started in the wizard, not yet
   sent), **pending** (sent, awaiting the recipient's answer), or settled as
   **accepted**, **declined**, or **cancelled**. There is no separate "expired"
   state. A pending invitation past its deadline simply stops working (Rule 4)
   and is later purged (see *Side effects*). <sup>d</sup>
2. Sending sets the acceptance deadline. The recipient has a fixed number of
   days to answer: 3, unless the site is configured otherwise (see
   *Settings*). <sup>e</sup>
3. One live invitation per person per journal. Sending a new role invitation
   to the same person (or email address) silently replaces any earlier pending
   one. The second send's wizard gives no hint that a pending invitation
   exists. Afterwards the Invitations table holds only the newer row, and the
   older email's links stop working ⚠ [A3](#a3). An address typed in another
   letter case counts as another person ⚠ [A37](#a37). <sup>d</sup>
4. <a id="invitation-landing"></a> **The invitation-link landing.** Every role
   invitation, and every request to confirm a changed email address, carries
   personal accept and decline links; the account-validation email carries
   one link. A link whose invitation is still pending opens its flow (for
   role invitations, Rules 5–7; other invitation kinds land in their own
   features' flows, see *Cross-feature interactions*). A role
   invitation's accept link does not open its flow while the invitee's
   account is disabled (Rule 14a). A correct link whose
   invitation was already answered (accepted or declined), cancelled, or
   expired shows the "Invitation Unavailable" page. It reads "This invitation
   is no longer available. It may have already been accepted, declined, or
   expired…" and offers "Login" and "Register" buttons (Rule 4a). ⚠ [A3](#a3)
   The links of a replaced invitation, whether edited or superseded by a new
   send to the same person, show a bare "404 Not Found" instead. <sup>f</sup>

   Each link ends in the invitation's number and a key
   (`?id={number}&key={key}`). A link with a character changed, cut inside
   its key, or with a dot or bracket stuck to its end shows "404 Not Found",
   and so does one with another invitation's number or a number no
   invitation has. ⚠ [A24](#a24) A link that has lost its whole key or its
   number fails on the server and opens a blank page. <sup>f</sup>
4a. **"Invitation Unavailable" and the daily cleanup.** The page offers
    "Login" and "Register" to someone already signed in too: "Login" takes
    them to their usual landing page, "Register" to a page titled
    "Registration complete". On a journal closed to registration, "Register"
    opens the page that says so. The daily cleanup (Side effects) removes
    every invitation whose deadline has passed, declined ones included. From
    then on its links show "404 Not Found", so an expired link shows
    "Invitation Unavailable" for a day at most. <sup>f</sup> <sup>t</sup>
4b. **The invitation ends while the newcomer is in the wizard.** When the
    manager cancels the invitation, or its deadline passes, while the
    newcomer is on "Enter details" or "Review & create account", no account
    is made, and the emailed link, opened again, shows "Invitation
    Unavailable". ⚠ [A25](#a25) The open wizard shows only an "Error" window
    that does not say the invitation has ended. <sup>f</sup>
5. The accept wizard shapes itself to the recipient. A **new** invitee walks
   up to four steps: "Verify ORCID iD" → "Create OJS account" → "Enter
   details" → "Review & create account". An **existing** user gets at most
   "Verify ORCID iD" plus the review step. The ORCID step appears when ORCID
   is enabled for the journal or, by the Site Administrator, for the whole
   site. It is left out only for an existing user whose account has a
   verified ORCID iD. A newcomer gets it at every opening of the link, also
   after verifying there, and "Skip ORCID verification" then passes it with
   the iD kept. The review step is always there. Opening the link alone
   never accepts the roles; the recipient always presses the accept button.
   The first step shows before the wizard has loaded the invitation. On a
   slow answer from the server, a Username typed on "Create OJS account"
   before then is emptied ⚠ [A21](#a21). <sup>k</sup>
6. The recipient needs no sign-in: the emailed link is the only credential
   the accept wizard asks for. An existing user gets no password prompt and
   no account fields. The same link opened by the invitee while already
   signed in as themselves opens the same review step. The link never signs
   anyone in (Rule 9). If somebody else is already signed in on that
   browser (for a newcomer's link, anybody), the page refuses with
   "Invitation not accepted. You're logged in as a different user." Its one
   button, "Logout", genuinely ends that session. Escape closes the refusal
   and leads out of the wizard to the submissions of whoever is signed in
   (for a Reader, the access-denied page). <sup>l</sup>
7. On the ORCID step the recipient either verifies their iD through the ORCID
   sign-in window ("Verify ORCID iD") or passes with "Skip ORCID
   verification". This step has no other Continue button; its "Cancel" works
   as Rule 17 says. "Skip ORCID verification" pressed before the invitation
   has loaded (Rule 5) opens the next step, and the wizard then goes back
   to "Verify ORCID iD" ⚠ [A21](#a21). When ORCID cannot be reached on the
   way back from its sign-in, the window stays open and blank and the wizard
   says nothing ([ORCID integration A18](U04-orcid-integration.md#a18));
   "Skip ORCID verification" still works. <sup>k</sup>
8. Accepting grants every listed role from its start date, with the chosen
   masthead visibility, and marks the invitation accepted. A past start date
   takes effect as the acceptance day, however long before the invitation
   was sent: the member's row under Current Users and the page that row's
   Edit opens then show that day, while the email and the accept page keep
   the date typed. A future date stays as typed, and the role starts on that
   day: until then a Reader who accepted Section Editor still gets the
   access-denied page at the Dashboard, and the masthead does not list them.
   The final button reads "Accept And Continue to OJS". A closing dialog
   announces the new role, and its "View All Submissions" button leads out
   of the wizard (Rule 9). <sup>m</sup>
9. A new invitee's account exists only from the moment they accept. They
   choose a username and password mid-wizard. ⚠ [A4](#a4) Accepting signs
   nobody in. A recipient who opened the link signed out, new invitee or
   existing user alike, leaves the closing dialog for the sign-in screen and
   must sign in themselves. An existing user who opened the link while already
   signed in as themselves leaves it still signed in, for the submissions page
   of their roles: the Dashboard for an editorial role, the review assignments
   for a Reviewer, My Submissions for an Author. With no role in force but
   Reader they are refused there (Rule 8). ⚠ [A26](#a26) A newcomer invited as
   a Reader alone gets the access-denied page as the first page after signing
   in. <sup>m</sup>
10. Declining is deliberate. The emailed decline link opens a "Decline
    Invitation" confirmation page, and only pressing "Confirm Decline
    Invitation" declines. No roles are granted. Signed out, the browser moves
    to the sign-in page; signed in as the invitee, to their usual landing
    page (an Author's My Submissions, a Reader's journal home page). No
    message says that the invitation was declined. Afterwards both emailed
    links show the "Invitation Unavailable" page (Rule 4). The decline link
    opens the confirmation page whoever is signed in. <sup>n</sup>
11. The "Invitations" table lists only invitations still awaiting an answer.
    Each row reads "Invited {date}". Answered, cancelled, replaced, and
    expired invitations leave the list. The table shows five rows to a page,
    in no fixed order ⚠ [A27](#a27). A row shows the name and address the
    invitation was sent to. ⚠ [A28](#a28) Both disappear when an invitee
    whose account "Search User" did not find opens the emailed link.
    ⚠ [A38](#a38) The Name is empty for an invitee named only in French
    while the manager's screens are in English. <sup>p</sup>
12. **Editing means replacing.** "Edit" on the invitation's row opens the
    window "Edit Invitation", which warns "If you edit the existing invitation
    or add a new role, the current invitation will be canceled and a new one
    will be sent." Its button "Edit Invitation" reopens the wizard prefilled.
    Sending composes a fresh invitation whose email supersedes the old one,
    and the old links stop working ⚠ [A3](#a3). <sup>q</sup>
13. The user row's Edit action opens the same wizard for an existing member,
    with no search step. Inside its roles table, **removing** a current role
    or changing its masthead visibility takes effect at once, each behind its
    own confirmation, and the member is emailed either way (see *Side
    effects*) ⚠ [OMP1](#omp1). A reviewer role's row {OJS OMP} shows fixed
    text in place of the masthead select, "Does not appear on the masthead"
    on a new journal or press; its "Remove Role" works as on any role.

    A removed role's row stays in the roles table, also after a reload, with
    End Date set to today and "User Removed From Role" where its Remove Role
    button was. That row keeps an active masthead select (a reviewer role's,
    its fixed text): changing it works as on a current role (the same
    confirmation, the change at once, the email ⚠ [OMP1](#omp1)). For a role
    the masthead lists (Section Editor, Series Editor or Moderator, say) it
    decides whether the member is listed under that role on the journal's
    "Editorial History" page ([Journal identity & about
    pages](U07-journal-identity-and-about-pages.md) Rule 16). On an Author's
    row it lists nobody.

    **Adding** a role is only a proposal. It takes effect when the member
    accepts the resulting invitation. In this wizard "Save And Continue" on
    the details step stays inactive while no new role row exists. An empty
    row is enough to activate it; pressing it rejects the missing role fields
    with inline errors.

    A member's last active role cannot be removed. Pressing its Remove Role
    opens no confirmation: a "Remove Role" dialog answers "You cannot remove
    the role. At least one role must be assigned to the user." with a single
    "Close" button, and the role keeps its Remove Role button and masthead
    select. ⚠ [A39](#a39) A page opened before another manager removed the
    member's other role does not refuse. <sup>c</sup> <sup>i</sup>
13a. **The search path to an existing member.** "Invite to a role", with the
    member found on "Search User", lists their current roles on "Enter
    details" above the new-role row, each with "Remove Role" and a masthead
    select (a reviewer role's fixed text, Rule 13). Changing a held role's
    select opens "Confirm masthead visibility change", as through the users
    list's Edit action. "Confirm" applies the change at once, with the email
    of Rule 13 ⚠ [OMP1](#omp1), and the change stays even if the invitation
    is never sent: Edit on the member's row in the users list then shows the
    new choice. A sent invitation's email lists that role under "Already
    assigned roles" with the new choice. "Cancel" on the confirmation puts
    the select back and changes nothing. "Remove Role" on a held role acts
    at once as well, also when the invitation is never sent, with the
    confirmation, the email and the refusal of the last role of Rule 13; a
    new-role row already filled in below stays. <sup>c</sup>
13b. **Removing one's own role.** A manager can press "Remove Role" on their
    own row. The confirmation does not say that the role is their own. With a
    second manager-level role left {OJS OMP} the wizard goes on as for any
    member. ⚠ [A29](#a29) A manager who also holds a role that is not
    manager-level, and removes their only manager-level one, is shown an
    "Error", though the role is gone. <sup>c</sup>
13c. **A removed role taken again.** A removed role is offered again under
    "Select a new role". Once accepted, the member has two rows for it, the
    ended one and a current one, each with its own masthead choice: the
    current row's decides the "Editorial Masthead" page, the ended one's
    "Editorial History". <sup>c</sup>
14. A disabled user cannot be invited. Reaching one through the search step
    shows "The user is currently disabled." with instructions to enable them
    first, and no role row can be added. Reaching the same person through the
    users list's Edit action shows the same warning above their details and
    current roles. On both paths "Add Another Role" and "Save And Continue"
    are shown but inactive. Both paths list the person's current roles, and
    each keeps an active masthead select and an active "Remove Role", by
    design: a manager can still end a disabled user's roles. Pressed on either
    path, both act at once as in Rule 13, with its emails to the disabled user
    ⚠ [OMP1](#omp1), the removal email in words that do not allow for a
    disabled account ⚠ [A9](#a9). <sup>i</sup>
14a. **A disabled account the search does not find.** Another journal's user,
    disabled there, is not found by "Search User". When the manager goes on to
    invite the address, in any letter case, "Save And Continue" on "Enter
    details" stays on the step, with "1 error detected! Please correct the
    error below before proceeding." above the form and, under "Email address",
    "This person cannot be invited because their account on this site is not
    active. Please contact the site administrator." No invitation is made.
    Someone who registered on a site that asks new users to confirm their
    address, and has not done so yet, is refused in the same words.

    When the account is disabled after the invitation was sent, the emailed
    accept link shows a page headed "Invitation Unavailable" that reads "Your
    account has been disabled. Please contact the administrator for more
    information.", without the "Login" and "Register" buttons of Rule 4a. The
    invitation keeps waiting under Invitations, with its name and address. The
    decline link still declines it (Rule 10). Once the account is enabled
    again, the same accept link opens the wizard and the role can be accepted.
    <sup>i</sup>
15. Wizard navigation (send side). "Back" returns one step. Returning to
    the search step empties the search box, but the names and the role
    row entered on "Enter details" stay (seen with one row): that step
    shows them again after the next search, and the invitation then goes
    out without the names ⚠ [A15](#a15). "Back" from the compose step loses
    an edited subject ⚠ [A40](#a40).

    "Cancel" on "Search User" asks nothing, also with text typed in the box,
    and returns to Users & Roles. From "Enter details" on, a "Cancel
    Invitation" dialog asks "Are you sure you want to cancel this invitation?"
    ("Cancel Invite", "Go Back"), also with nothing typed there; in "Edit
    Invitation" it asks only after a change. "Cancel Invite" returns to Users
    & Roles. On a member's Edit page "Cancel" asks the browser's own question
    instead, "The data on this form has changed. Do you wish to continue
    without saving?", with nothing changed too; accepted, it returns to Users
    & Roles; refused, the page stays as it was. Leaving the wizard any other
    way (following a link, typing another address) asks nothing, and the
    Invitations table gains no row.

    The final button reads "Invite user to the role", and a success dialog
    ("Invitation Sent") confirms: "{email} has been invited to a new role in
    OJS. The invitation is listed under Invitations on the Users & Roles page
    while it awaits their answer." (a press and a preprint server name OMP
    and OPS). Its only button, "View All Users", returns the browser to Users
    & Roles.

    Each opening of the wizard, whether by "Invite to a role", "Edit
    Invitation" or a member's Edit in the users list, leaves warnings in
    the server's error log (the PHP error log the web server writes; no
    screen shows it) ⚠ [A14](#a14); "Edit Invitation" on an invitation
    sent with no Given Name adds
    `PHP Warning: Trying to access array offset on null` ⚠ [A17](#a17).
    <sup>g</sup>
15a. **Going back without "Back" (send side).** The steps already opened are
    buttons in the list of steps at the top. ⚠ [A22](#a22) "Search User" there
    goes back too, but a search for an address with no account then leaves on
    "Enter details" what the first search put there. A found member's names
    and roles stay, and the invitation goes to that member; "Back" clears
    them. A newcomer's names stay and are sent with the next invitation;
    "Back" keeps them on screen but does not send them (Rule 15). The
    browser's own Back does not move between the steps: the first press
    changes only the address in the address bar, the second leaves for Users &
    Roles. A reload on "Enter details" opens an empty "Search User", with no
    question; after the next search the list of steps shows "Search User" with
    its number, "1", where a finished step otherwise has a tick, and the
    invitation is sent as usual. <sup>g</sup>
16. Cancelling a pending invitation (from its row, behind a confirmation
    listing the invitee's details) deactivates the emailed links immediately.
    The recipient then sees the "Invitation Unavailable" page (Rule 4). The
    confirmation lists "Email address:", "Role:", "Status:" and "Affiliation:"
    over the buttons "Cancel Invitation" and "Cancel", and does not say what
    cancelling does ⚠ [A30](#a30). On a table loaded before the recipient
    answered, "Cancel Invite" and "Edit", then "Edit Invitation", fail without
    a reason ⚠ [A31](#a31). <sup>q</sup>
17. Wizard navigation (accept side). The "Verify ORCID iD", "Create OJS
    account", "Enter details" and every recipient's "Review & create
    account" steps also offer "Cancel". It asks "Cancel Role Invitation Process?" ("Are you
    sure you want to cancel? Canceling now will stop the role acceptance process, and you’ll
    need to restart from the invitation email to accept the role again. …")
    with "Cancel Invitation Process" and "Go Back". "Go Back" returns to the
    step. "Cancel Invitation Process" declines nothing:
    - a signed-out newcomer lands on the sign-in screen;
    - an existing user signed in as themselves stays signed in and lands on
      their usual landing page (for an Author, My Submissions), as the
      dialog promises ("If you’re already a user, you’ll be taken back to
      the dashboard."). ⚠ [A26](#a26) A Reader gets the access-denied page
      instead;
    - an existing user who opened the link signed out lands on the sign-in
      screen instead, and signing in there opens the same landing page (for
      a Reader, the same refusal);
    - the manager's Invitations row still reads "Invited {date}", and an
      existing user's roles are unchanged;
    - the emailed link reopens the wizard at its first step as Rule 5 shapes
      it. With ORCID off, a newcomer's link reopens "Create OJS account" and
      an existing user's "Review & create account", and accepting from there
      works. With ORCID on, a newcomer, and an existing user without a
      verified ORCID iD, find "Verify ORCID iD" again. A newcomer who
      cancelled from "Enter details" finds the username chosen on "Create
      OJS account" still in its box, the Password box empty and the privacy
      consent unticked.

    Leaving "Create OJS account" by typing another address asks nothing and
    keeps nothing: the Username typed there is empty when the link reopens.
    <sup>u</sup>
17a. **"Back" and a reload in the accept wizard.** Every step but the first
    carries the wizard's own "Back" button beside its forward button: "Enter
    details", a newcomer's "Review & create account", and, with ORCID on, the
    step after "Verify ORCID iD". The button returns one step; the browser's
    own Back leaves the step open and changes only the end of the address in
    the address bar. From "Enter details" the button opens "Create OJS
    account" with the username, the password and the privacy consent as they
    were left. ⚠ [A18](#a18) A Given Name or Family Name typed on "Enter
    details" and not yet saved is replaced by the invitation's name once "Save
    and continue" on "Create OJS account" leads back there; an Affiliation and
    a Country of affiliation typed the same way are kept. With ORCID off,
    reloading "Review & create account" reopens "Create OJS account" as a
    reopened link does (Rule 17): the chosen username in its box, the Password
    box empty and the privacy consent unticked. Its "Save and continue" then
    leads to "Enter details" holding what that step last saved. <sup>u</sup>
17b. **The list of steps in the accept wizard.** The steps already opened are
    buttons in the list at the top, and pressing one moves there without
    saving. ⚠ [A23](#a23) A newcomer who changes a name, the username or the
    password on an earlier step and returns to "Review & create account" that
    way sees and accepts values the account does not get. <sup>u</sup>

## Side effects

- **On send**: one invitation email to the recipient, from the inviter. It
  lists the roles the person holds that day under "Already assigned roles",
  in no fixed order, then the roles offered under "Newly assigned roles",
  then the accept and decline links. A role accepted with a start date still
  ahead is not in the first list, though Current Users and the member's Edit
  page show it. Each role listed, held or offered, carries its start date
  ("Starting from {date}") and a sentence that follows its masthead choice:
  "Your name will appear in the {journal}'s masthead as a {role}." or "Your
  name will not appear in {journal}'s masthead as a {role}." ⚠ [A11](#a11)
  The email makes that promise also for roles the masthead does not list. A
  reviewer role {OJS OMP} has the sentence only while "Enable listing of
  reviewers on the masthead" is ticked, and no role has it while the masthead
  is not based on enrollments (Settings). Subject and body are whatever the
  compose step showed at send time, an emptied Subject excepted
  ⚠ [A34](#a34). ⚠ [A7](#a7) The email's fixed copy carries small wording
  slips. <sup>j</sup>
- **The email's names**: it greets a new invitee by the
  name entered on "Enter details" in the journal's primary language ("Dear
  Nova Quill,", or the one name entered: "Dear Nova,"), whichever language
  the manager's screens are in, else in the site's primary language, else
  in the one language a name was entered in, and by their email address
  ("Dear {email},") when no name was entered; an existing user is greeted
  by the name on their account. "You have been invited by {name}" names
  the manager the same way, and the email's "To" line carries the
  name the greeting uses. The "From" line does not follow ⚠ [A38](#a38).
  <sup>j</sup>
- **The email's languages** ⚠ [A20](#a20): on a journal whose primary language
  is not the one the manager's screens are in, the email is in two languages.
  Each role's name, held or offered, and the journal's name in the role's
  masthead sentence are in the journal's primary language, and the words
  around them in the role lines are in the screens' language. The rest is the
  text on the compose step. Sent from English screens on a French journal, the
  email names the journal in English in "you have been invited by {name} to
  take on new roles at {journal}", then lists the Section Editor role under
  "Newly assigned roles" as "Rédacteur-trice de rubrique", with "Starting from
  {date}" and "Your name will appear in the {journal}'s masthead as a
  Rédacteur-trice de rubrique.", the journal named there in French. A press
  names its Series Editor "Rédacteur/Rédactrice en chef de la série" in both
  places; a preprint server names its Moderator by a raw text key ([Journal
  identity & about pages OPS4](U07-journal-identity-and-about-pages.md#ops4)).
  From French screens the compose step arrives empty ⚠ [A34](#a34). Sent as it
  arrives on an English journal, the email is in English, but its role lines
  are in French, with the role's and the journal's names in English.
  <sup>j</sup>
- **On acceptance**: the account is created (new invitee) or the roles are
  added to the existing account. Masthead listings update per the chosen
  visibility.
- **On role removal or masthead change** (the user-row wizard, Rule 13, and
  the search path, Rule 13a): the
  member is emailed at once ("You have been removed from a role" / "Your
  journal masthead visibility has been updated"). Only the masthead
  confirmation says so up front ("The user will be notified of this
  change."); the removal confirmation warns of the lost access and
  permissions and says nothing of an email. A masthead change on a removed
  role's row is emailed the same way, the role named with its start and end
  dates. ⚠ [OMP1](#omp1) On a press or preprint server the masthead change
  fails with a raw error shown to the manager and no email, though the
  visibility change itself sticks. A disabled member is emailed the same
  way, the removal email in words written for an active account
  ⚠ [A9](#a9). <sup>r</sup>
- **The languages of those two emails**: the masthead email {OJS} names the
  role, the journal and the member in the journal's primary language. On a
  French journal a raw text code stands where it names the role, that text
  having no French translation ([Languages &
  locales](U57-languages-and-locales.md) Rule 21a). ⚠ [A32](#a32) The removal
  email's text has no French translation either and is sent in English; it
  names the member, the role and the journal in the language of the
  manager's screens. <sup>r</sup>
- **No notice to the inviter**: nobody is emailed or notified when the
  recipient accepts or declines, and nothing on screen promises it. The pending row simply
  disappears. From the manager's screens, an acceptance and a decline can be
  told apart only under Current Users: an acceptance adds a new name for a
  newcomer, and the new role in the row of an existing member. <sup>m</sup>
- **Daily cleanup**: once a day a scheduled task permanently removes every
  invitation past its deadline (Rule 4a). ⚠ [A2](#a2) It also removes
  invitations still being composed, which never got a deadline. <sup>e</sup>
  <sup>t</sup>

## Settings that modify behavior

- **Invitation lifetime**: how many days the recipient has to answer (default
  3) is set in the installation's configuration file. Administration ›
  "System Information" shows it ("expiration_days"), but no screen changes
  it, so that is the system administrator's job. The value in force at
  the moment of sending applies. <sup>e</sup>
- **ORCID**: the "Verify ORCID iD" step exists only when ORCID is enabled for
  the journal or, by the Site Administrator, for the whole site, whatever the
  journal's own setting then says (Rule 5). <sup>k</sup>
- **"Minimum password length (characters)"** (Administration › Site Settings
  › Site Setup › "Security"; six on a default install): the accept wizard's
  password field enforces it and states it (Fields). <sup>o</sup>
- **Privacy Statement** (Settings › Website › "Setup" › "Privacy Statement"):
  the consent checkbox links to the journal's Privacy Statement page. A new
  journal comes with a statement. ⚠ [A33](#a33) Once a manager has emptied it,
  the consent is still required and its link opens "404 Not Found".
  <sup>o</sup>
- **Invitation email template**: the stored template used to prefill the
  compose step is editable on the Emails settings screen. ⚠ [OPS1](#ops1) On
  a preprint server it has no row there, though sending still works. <sup>j</sup>
- **Masthead** (Settings › Website › "Appearance" › "Editorial Masthead"):
  "Present a masthead based on user enrollments" is ticked on a new journal.
  Unticked, the wizard's masthead column and the email's masthead sentences
  are gone. "Enable listing of reviewers on the masthead" {OJS OMP}, unticked
  on a new journal, decides a reviewer role's text in both (Fields, Side
  effects). <sup>i</sup>
- **"Forms"** languages (Settings › Website › "Setup" › "Languages"; default
  the journal's primary language alone): each further language ticked adds
  a button named for it above the name fields on "Enter details" in both
  wizards, for the name boxes in that language (Fields). A journal with
  French alone under "Forms" still has the "English" button and open English
  boxes, in both wizards, on a site whose primary language is English. Which
  of the names the email greets by: Side effects. <sup>i</sup>

## Cross-feature interactions

- **Users & Roles screen**: the Invitations table and the "Invite to a role"
  button live on the Users tab, above the users list. Who reaches that
  screen, and everything else about managing existing users, belongs to
  [User management](U53-users-management.md).
- **Invitation-link landing**: Rule 4 is the shared front door for every
  emailed invitation link. The reviewer one-click review link (see the future
  *Review assignments* spec) and the registration email-validation and
  profile-email-change confirmations all land through it. The one-click
  review link {OJS OMP} keeps working after its first use, until its
  deadline. Each flow's own behavior belongs to its feature. <sup>f</sup>
- **ORCID sign-in window**: what the window "Verify ORCID iD" opens does,
  and what it shows when ORCID fails, belongs to
  [ORCID integration](U04-orcid-integration.md).
- **Emails management**: the stored invitation email template is edited on
  the Emails settings screen (future *Emails management* spec). This spec
  owns only the invitation-specific defect ⚠ [OPS1](#ops1).
- **Roles settings**: which roles exist to be offered, their levels, and the
  masthead concept belong to the roles-configuration feature. This wizard
  only uses them.
- **Masthead pages**: the public "Editorial Masthead" and "Editorial
  History" pages, which list members by the masthead choices made here,
  belong to [Journal identity & about pages](U07-journal-identity-and-about-pages.md).
- **Languages**: which languages a journal's forms offer, and the language
  a manager's screens are in, are set as
  [Languages & locales](U57-languages-and-locales.md#form-languages)
  describes. This spec owns only the name boxes of its two wizards and the
  languages of the invitation email, its greeting included.

## Canonical scenarios

Every scenario but 9 runs on a scratch journal of its own (scenarios 6
and 12 on two), with a throwaway Journal Manager, throwaway invitee
addresses and the emails read in the mail catcher, scenarios 1, 3, 4, 6,
7, 8, 10 and 11 with extra throwaway users; scenario 9 browses the seeded
preprint server as its ready Preprint Server Manager. The accounts, the
addresses and the tooling recipe are in the footnote. <sup>s</sup>

1. **Invite a newcomer to a role**

   Given: a Journal Manager, signed in, on a scratch journal with a
   throwaway Section Editor and, on a journal or press, a throwaway Editor
   whose role has "Permit changes to Settings" unticked. <sup>s</sup>

   - **Users & Roles**: press "Invite to a role": the wizard opens on
     "Search User".
   - **"Search User" pressed with the box empty**: press the "Search User"
     button: "Provide at least one search criteria." shows, and the step
     stays (Fields).
   - **Enter in the search box**: type an email address no account uses (the
     footnote names it) and press Enter: the step stays (Fields).
   - **"Cancel" on "Search User"**: with the address still in the box, press
     "Cancel": no question is asked, and Users & Roles opens (Rule 15).
   - **A person's name on "Search User"**: press "Invite to a role" again,
     type Nova Quill and press the "Search User" button: "Enter details"
     opens with "The user does not have a role in this journal" and an empty
     Email address (Fields). Press "Back": "Search User" opens with its box
     empty (Rule 15).
   - **"Search User"**: enter the email address no account uses and press
     the "Search User" button: the wizard answers "The user does not have a
     role in this journal" and moves to "Enter details", the address
     already in its Email field.
   - **"Cancel" on "Enter details"**: type nothing on the step and press
     "Cancel": a "Cancel Invitation" dialog asks "Are you sure you want to
     cancel this invitation?". Press "Cancel Invite": Users & Roles opens
     (Rule 15). Press "Invite to a role" and search the same address again.
   - **"Enter details"**: fill in Given Name Nova and add a role row: pick
     the offered role (the footnote names it per app), set Start Date to
     today, and choose "Appear on the masthead" in the masthead select,
     which starts blank. (On a journal or press, choosing Reviewer instead
     shows fixed text with nothing to select, "Does not appear on the
     masthead" while reviewers are not listed, as on a new journal; a
     preprint server offers no reviewer role.)
   - **The Email address emptied, then malformed**: empty the Email address
     and press "Save And Continue": "This field is required when user id is
     not present." shows, and the step stays. Type notanemail in it and
     press "Save And Continue": "This is not a valid email address." shows,
     and the step stays (Fields). Type the searched address again and press
     "Save And Continue": the compose step opens.
   - **The compose step**: replace the subject with a marker of this run
     (the footnote names it) and press "Invite user to the role": an
     "Invitation Sent" dialog appears.
   - **The "Invitation Sent" dialog**: it reads "{email} has been invited
     to a new role in OJS. The invitation is listed under Invitations on
     the Users & Roles page while it awaits their answer.", {email} being
     the address searched (a press and a preprint server name OMP and OPS)
     (Rule 15).
   - **"View All Users"**: press it: the browser returns to Users & Roles,
     where the Invitations table shows the row as "Invited {date}".
   - **The recipient's mailbox**: holds the invitation email, sent from the
     Journal Manager, listing the offered role with its start date and
     masthead visibility and the accept and decline links (Side effects).
   - **The email's subject and body**: the subject is the marker typed on
     the compose step and the body the text that step showed at send time
     (Side effects).
   - **The email's greeting**: it opens "Dear Nova,", the Given Name entered
     on "Enter details" (Side effects).
   - **A second send to the same address**: press "Invite to a role" again,
     search the same address and walk the wizard the same way to "Invite
     user to the role": the wizard gives no hint that a pending invitation
     exists, and afterwards the Invitations table holds only the newer row
     (Rule 3).
   - **The wizard's address, typed by the Section Editor**: signed in as
     the Section Editor in a browser of their own, type the address
     "Invite to a role" opened for the Journal Manager,
     `{journal}/invitation/create/userRoleAssignment`: the access-denied
     page reads "The current role does not have access to this
     operation." (Actors row 2).
   - **The same address, typed by the Editor**: on a journal or press,
     signed in as the Editor in a browser of their own, type it: the same
     access-denied page.
   - **The same address, signed out**: type it in a browser where nobody
     is signed in: the sign-in screen opens (Actors row 2).
   - **Control**: under Current Users the address has no row: a new
     invitee's account exists only from the moment they accept (Rule 9).

2. **Newcomer accepts and gets an account**

   Given: a signed-out visitor holding the accept link of a pending
   invitation to a throwaway address, sent as in scenario 1 on a scratch
   journal with ORCID off. <sup>s</sup>

   - **The accept link**: open it: the wizard opens on "Create OJS account"
     with no "Verify ORCID iD" step (Rule 5).
   - **"Create OJS account"**: choose a username and password (the footnote
     names them) and tick the privacy consent.
   - **The password's minimum**: the Password field states its minimum,
     six characters on a default install. Replace the password with Pass5
     and press "Save and continue": "The password must be at least 6
     characters." shows under the field, and the step stays (Settings).
     Retype the chosen password.
   - **The consent checkbox's label**: links to the journal's Privacy
     Statement page (Settings).
   - **A username already in use**: replace the chosen username with the
     Journal Manager's (the footnote names it) and press "Save and
     continue": "There is already an existing user with the username
     {username}. Try another one." shows under the field, and the step
     stays (Fields). Retype the chosen username.
   - **"Cancel" on "Enter details"**: press "Save and continue": "Enter
     details" opens. Press "Cancel", then "Cancel Invitation Process" in
     the "Cancel Role Invitation Process?" dialog: the sign-in screen
     opens, and on the manager's Users & Roles the invitation's row still
     reads "Invited {date}" (Rule 17).
   - **The accept link, reopened**: open it again: "Create OJS account"
     opens with the chosen username still in its box, the Password box
     empty and the privacy consent unticked (Rule 17). Retype the
     password, tick the privacy consent, and press "Save and continue".
   - **"Enter details"**: Given Name already reads Nova, the name the
     Journal Manager entered.
   - **The wizard's "Back" on "Enter details"**: type nothing on the step
     and press the wizard's own "Back" button, not the browser's: "Create
     OJS account" opens with the username, the password and the privacy
     consent as they were left (Rule 17a). Press "Save and continue": "Enter
     details" opens again. Choose Country of affiliation Canada and press
     "Save and continue".
   - **"Review & create account"**: the summary shows the chosen username.
     Its Edit button reopens "Enter details", whose "Save and continue"
     returns here.
   - **A reload of "Review & create account"**: reload the page: "Create OJS
     account" opens with the chosen username in its box, the Password box
     empty and the privacy consent unticked (Rule 17a). Retype the password,
     tick the privacy consent and press "Save and continue": "Enter details"
     opens holding what that step last saved, Given Name Nova and Country of
     affiliation Canada (Rule 17a). Press "Save and continue": "Review &
     create account" opens again.
   - **"Accept And Continue to OJS"**: press it: a dialog announces the new
     role.
   - **"View All Submissions"**: press it: ⚠ [A4](#a4) the sign-in
     screen opens.
   - **The sign-in screen**: signing in with the new credentials succeeds,
     and the account holds the offered role.
   - **Control**: the invitation's row is gone from the manager's
     Invitations table, beside the account now holding the role (Rule 11).

3. **Existing user accepts an additional role**

   Given: a Journal Manager, signed in, on a scratch journal with a
   throwaway user who holds the roles Author, set to appear on the
   masthead, and Reader, the user signed out, and a second throwaway user
   holding the roles Author and Reader whose account is disabled.
   <sup>s</sup>

   - **The disabled user on "Search User"**: press "Invite to a role" on
     Users & Roles and search the disabled user's exact email address:
     the wizard shows "The user is currently disabled." with instructions
     to enable them first, and no role row can be added:
     "Add Another Role" and "Save And Continue" are shown but inactive.
     The Author and Reader roles they hold are listed, each with an active
     masthead select and an active "Remove Role", by design ("Remove Role"
     and the masthead select "are to stay active for a disabled user", as
     A9's review rules); leave them unpressed (Rule 14).
   - **Edit on the disabled user's row**: return to Users & Roles by
     typing its address and press Edit on the disabled user's row in the
     users list: the same warning shows above their details and current
     roles, "Add Another Role" and "Save And Continue" again shown but
     inactive, the Author and Reader rows again each with an active masthead
     select and "Remove Role" (Rule 14).
   - **"Remove Role" on the disabled user's Reader row**: on the same page,
     press it and confirm with "Remove Role": the row ends at once, its End
     Date set to today and "User Removed From Role" in place of its button
     (Rules 13, 14). The removal email this sends the disabled user is
     worded for an active account ⚠ [A9](#a9); leave it unread.
   - **The user's address in capitals on "Search User"**: return to Users &
     Roles by typing its address, press "Invite to a role", type the first
     user's email address all in capitals and press "Search User": "Enter
     details" opens with "The user does not have a role in this journal"
     (Fields). Leave by typing the address of Users & Roles.
   - **"Search User"**: back on Users & Roles, press "Invite to a role" and search
     the user's exact email address: the wizard confirms the user exists and
     shows their details read-only.
   - **The held rows on "Enter details"**: above the new-role row, the
     Author and Reader roles the user holds are listed, each with a masthead
     select and "Remove Role" (Rule 13a).
   - **"Cancel" on the masthead confirmation**: in the Author row's select,
     pick "Does not appear on the masthead": "Confirm masthead visibility
     change" opens. Press "Cancel": the select is back on "Appear on the
     masthead" and nothing changed (Rule 13a).
   - **"Confirm" on the masthead confirmation**: pick "Does not appear on
     the masthead" again and press "Confirm": the change applies at once,
     and on a journal the user's mailbox holds "Your journal masthead
     visibility has been updated" (Rule 13a, Side effects). ⚠ [OMP1](#omp1)
     On a press or preprint server the confirmation shows an error and no
     email arrives; "OK" dismisses it and the change sticks.
   - **"Remove Role" on the held Reader row**: press it: the confirmation
     asks "Are you sure you want to remove this role? The user will lose
     access and permissions associated with it."; confirm with "Remove
     Role": the row ends at once, its End Date set to today and "User
     Removed From Role" in place of its button, and the user's mailbox holds
     "You have been removed from a role" (Rules 13, 13a, Side effects).
   - **Leaving without sending**: leave the wizard by typing the address of
     Users & Roles: no question is asked, and the Invitations table gains
     no row
     (Rule 15). Edit on the user's row in the users list shows "Does not
     appear on the masthead" on the Author row and "User Removed From Role"
     on the Reader row: both changes stay though no invitation was sent
     (Rule 13a).
   - **"Enter details" and the compose step**: back on Users & Roles, press
     "Invite to a role" again and search the same address; add one new
     role row (the offered role the footnote names per app, Start Date
     today, "Appear on the masthead") and send.
   - **The recipient's mailbox**: holds the invitation email listing the
     offered role and, as a role already held, Author (Side effects). The
     Author line carries the sentence of the choice confirmed above, "Your
     name will not appear in {journal}'s masthead as a {role}." (Rule 13a,
     Side effects).
   - **The accept link**: signed out, open it: the review step opens
     directly (at most an ORCID step precedes it), with no password prompt
     and no account fields.
   - **The link opened, the accept button not pressed**: on the manager's
     Users & Roles the row still reads "Invited {date}": opening the link
     alone never accepts the roles (Rule 5).
   - **"Accept And Continue to OJS"**: press it. ⚠ [A4](#a4) The browser
     lands on the sign-in screen still signed out.
   - **The sign-in screen**: signing in the usual way succeeds, and the
     user's row under Current Users now lists Author and the offered role.
   - **Control**: the invitation's row is gone from the Invitations table
     (Rule 11), where it still stood before the accept button was pressed.

4. **Recipient declines**

   Given: the recipient of a pending invitation to a throwaway address,
   sent as in scenario 1, signed out, holding the emailed links; and on the
   same journal a throwaway user who holds the Author role, signed in in a
   browser of their own. <sup>s</sup>

   - **The decline link**: open it: a "Decline Invitation" page asks for
     confirmation.
   - **The page open, not yet confirmed**: on the manager's Users & Roles
     the row still reads "Invited {date}": opening the decline link alone
     declines nothing (Rule 10).
   - **"Confirm Decline Invitation"**: press it: the browser lands on the
     sign-in page, no role was granted, and the invitation's row is gone
     from the Invitations table.
   - **The Author's invitation, found by username**: as the Journal Manager,
     press "Invite to a role" on Users & Roles, type the Author's username
     (the footnote names it) and press "Search User": the wizard confirms
     the user exists and shows their details read-only (Fields). Add one new
     role row (the offered role the footnote names, Start Date today,
     "Appear on the masthead") and send: the Author's mailbox holds the
     emailed links.
   - **The Author declines, signed in**: in the Author's browser open the
     decline link and press "Confirm Decline Invitation": My Submissions
     opens, not the sign-in page (Rule 10). On the manager's Users & Roles
     the invitation's row is gone, and Edit on the Author's row in the users
     list shows Author alone in the roles table.
   - **Control**: both links of the first recipient's email now show
     "Invitation Unavailable" (Rule 4).

5. **Manager cancels a pending invitation**

   Given: a Journal Manager, signed in, on a scratch journal with a pending
   invitation to a throwaway address, sent as in scenario 1, its email in
   the recipient's mailbox. <sup>s</sup>

   - **The invitation's row menu**: choose "Cancel Invite": the confirmation
     dialog recaps the invitee (email, role, status, affiliation).
   - **Confirm**: the row disappears.
   - **The recipient's accept link**: now shows "Invitation Unavailable"
     with Login and Register buttons.
   - **Control**: the same accept link with its end cut off shows a
     not-found error instead, never the "Invitation Unavailable" page
     (Rule 4).

6. **Manager edits a pending invitation**

   Given: a Journal Manager, signed in, on a scratch journal with a pending
   invitation to a throwaway address, sent as in scenario 1, its email in
   the recipient's mailbox, the same Journal Manager also managing a
   second scratch journal, where a throwaway user holds their only role,
   Author. <sup>s</sup>

   - **The second journal's user on "Search User"**: on the first journal's
     Users & Roles press "Invite to a role", type that user's email address
     and press "Search User": "Enter details" opens with "The user does not
     have a role in this journal" (Fields). Return to Users & Roles by
     typing its address.
   - **The invitation's row menu**: choose "Edit": the window "Edit Invitation"
     warns the current invitation will be canceled and a new one sent. Press
     its button "Edit Invitation" (Rule 12).
   - **The wizard**: opens prefilled without the search step, the
     browser's address ending in the invitation's number.
   - **The number under the second journal's address**: type the same
     address with the second journal's path (the part of the address
     that names the journal) in place of the first's: a
     page reading "404 Not Found" opens. The first journal's address with
     99999999, a number no invitation has, in place of the invitation's
     number shows the same page (Actors row 3).
   - **The number under its own journal's address**: type the first
     journal's address with the invitation's number again: the edit
     wizard opens prefilled. Change the role set (the footnote names the
     roles), replace the subject with a second marker of this run and
     send.
   - **The recipient's mailbox**: holds a second invitation email.
   - **Control**: the second email's links work, its accept link opening
     the accept wizard, while the first email's links no longer do: its
     accept link opens no accept wizard and its decline link no "Decline
     Invitation" page ⚠ [A3](#a3).

7. **Wrong person signed in**

   Given: a Journal Manager, signed in, on a scratch journal with two
   throwaway users holding the Author role: a member, and a bystander,
   signed in in a browser of their own. <sup>s</sup>

   - **A newcomer's invitation**: invite an email address no account uses
     (the footnote names it) as in scenario 1: its mailbox holds the accept
     link.
   - **The newcomer's accept link in the bystander's browser**: open it: the
     page refuses with "Invitation not accepted. You're logged in as a
     different user." and its one button is "Logout" (Rule 6).
   - **Escape on the refusal**: press Escape: the refusal closes and the
     bystander's My Submissions opens, the bystander still signed in
     (Rule 6).
   - **The member's invitation**: invite the member to a further role as in
     scenario 3 ("Search User", then one new role row, sent): their mailbox
     holds the accept link.
   - **The accept link in the bystander's browser**: open it: the page
     refuses with "Invitation not accepted. You're logged in as a different
     user." and offers to log out.
   - **Control**: press "Logout", which ends that session, and reopen the
     link: the real flow starts (Rule 6).

8. **Propose a role via the user row**

   Given: a Journal Manager, signed in, on a scratch journal with a
   throwaway member holding the roles Author and Reader and, on a journal
   or press, a reviewer role (the footnote names it). <sup>s</sup>

   - **Edit on the member's row in the users list**: press it: the wizard
     opens on their details with no search step. The roles table shows the
     current roles with Remove Role and masthead controls. These act
     immediately and email the member.
   - **"Cancel" with nothing changed**: press "Cancel": the browser asks "The
     data on this form has changed. Do you wish to continue without
     saving?". Refuse: the page stays as it was (Rule 15).
   - **The masthead control on the Author row**: pick the other of "Appear
     on the masthead" and "Does not appear on the masthead": the
     confirmation dialog says "The user will be notified of this change.";
     confirm: the change takes effect at once, and on a journal the member's
     mailbox holds "Your journal masthead visibility has been updated"
     (Rule 13, Side effects). ⚠ [OMP1](#omp1) On a press or preprint server the
     masthead confirmation shows an error, though the change sticks.
   - **Remove Role on the Reader row**: press it: the confirmation asks "Are
     you sure you want to remove this role? The user will lose access and
     permissions associated with it." and says nothing of an email; confirm
     with "Remove Role": the row stays in the roles table with its End Date
     set to today and "User Removed From Role" in place of its button, and
     the member's mailbox holds "You have been removed from a role" (Rule 13,
     Side effects).
   - **The reviewer role's row** {OJS OMP}: it shows the fixed text "Does not
     appear on the masthead" where the other rows have a masthead select.
     Press its Remove Role and confirm with "Remove Role": the row stays with
     its End Date set to today and "User Removed From Role" in place of its
     button (Rule 13).
   - **Remove Role on the Author row, now the last active role**: press it:
     no confirmation opens; a "Remove Role" dialog answers "You cannot remove
     the role. At least one role must be assigned to the user." with a
     single "Close" button. Press "Close": the row keeps its Remove Role
     button and masthead select (Rule 13).
   - **"Save And Continue" on the details step**: stays inactive until a new
     role row is added.
   - **An empty role row**: add a role row and leave it empty: "Save And
     Continue" activates; press it: the missing role fields are rejected
     with inline errors (Rule 13).
   - **The filled row**: fill it in (the offered role, Start Date today,
     "Appear on the masthead") and send: the member receives an invitation
     email.
   - **Control**: the role appears on the member's account only after they
     accept it (scenario 3's flow), while the removal and the masthead
     change above took effect at once (Rule 13).

App-specific:

9. **The invitation template is missing from the Emails screen** {OPS}

   Given: a Preprint Server Manager, signed in, on the seeded preprint
   server. <sup>s</sup>

   - **The Emails settings screen**: open it and search for "User Invited to
     Role Notification": the list answers "No items found."
     ⚠ [OPS1](#ops1)
   - **Control**: scenario 1, run on the same install, still delivers the
     invitation email: the template has no row, yet sending works
     (Settings).

10. **The ORCID step, shown only to a recipient without a verified iD** {OJS OMP OPS}

    Given: a Journal Manager, signed in, on a scratch journal with ORCID
    enabled, with two throwaway users who hold the Author role, one with a
    verified ORCID iD and one with an ORCID iD that is not verified (both
    seeded), the users signed out. <sup>s</sup>

    - **A newcomer's invitation**: invite an email address no account uses
      (the footnote names it) as in scenario 1: its mailbox holds the accept
      link.
    - **The newcomer's accept link**: signed out, open it: the wizard opens
      on "Verify ORCID iD", which offers the "Verify ORCID iD" button and
      "Skip ORCID verification" and no other Continue button (Rules 5, 7).
      Leave "Verify ORCID iD" unpressed.
    - **"Cancel" on "Verify ORCID iD"**: press "Cancel": a dialog "Cancel
      Role Invitation Process?" opens with "Cancel Invitation Process" and
      "Go Back". Press "Go Back": the "Verify ORCID iD" step is back
      (Rule 17).
    - **"Cancel Invitation Process" on "Verify ORCID iD"**: press "Cancel"
      again, then "Cancel Invitation Process": the sign-in screen opens
      (Rule 17).
    - **The manager's Users & Roles**: the newcomer's invitation row still
      reads "Invited {date}": the cancel declined nothing (Rule 17).
    - **The newcomer's accept link, reopened**: open it again, signed out:
      the wizard opens on "Verify ORCID iD" again, its first step as Rule 5
      shapes it for a newcomer with ORCID on (Rule 17).
    - **"Skip ORCID verification"**: press it: "Create OJS account" opens
      (Rule 5).
    - **The unverified user's invitation, found by ORCID iD**: on Users &
      Roles press "Invite to a role", type that user's ORCID iD without the
      web address in front of it (the footnote names it) and press "Search
      User": the wizard confirms the user exists (Fields). Add one new role
      row as in scenario 3 and send: their mailbox holds the accept link.
    - **The unverified user's accept link**: signed out, open it: the wizard
      opens on "Verify ORCID iD" (Rule 5). Press "Skip ORCID verification":
      the review step opens and shows the user's ORCID iD itself under "User
      Details", not the "Not verified" advice (Fields, accept wizard).
    - **The verified user's invitation**: invite the user with the verified
      ORCID iD to a further role as in scenario 3 ("Search User", then one new role row,
      sent): their mailbox holds the accept link.
    - **Control**: that accept link, opened signed out, opens the review
      step directly with no "Verify ORCID iD" step, the step being left out
      for an existing user whose account has a verified ORCID iD (Rule 5),
      and the review step shows the user's ORCID iD itself under "User
      Details" (the footnote names it), not the "Not verified" advice
      (Fields, accept wizard).

11. **An existing user cancels the accept wizard, and the invitation waits** {OJS OMP OPS}

    Given: a Journal Manager, signed in, on a scratch journal with ORCID
    off and a throwaway user who holds the Author role and a pending
    invitation to a further role the footnote names, sent as in scenario 3
    ("Search User", one new role row), the user signed out in a browser of
    their own and holding the accept link. <sup>s</sup>

    - **The accept link, signed out**: open it: the wizard opens on "Review
      & create account", with no "Verify ORCID iD" step, ORCID being off
      (Rule 5).
    - **"Cancel" and "Go Back"**: press "Cancel": a dialog "Cancel Role
      Invitation Process?" asks "Are you sure you want to cancel? Canceling
      now will stop the role acceptance process, and you’ll need to restart
      from the invitation email to accept the role again. …" and offers
      "Cancel Invitation Process" and "Go Back". Press "Go Back": the
      review step is back (Rule 17).
    - **"Cancel Invitation Process", signed out**: press "Cancel" again,
      then "Cancel Invitation Process": the browser lands on the sign-in
      screen. Sign in there as the user: My Submissions opens (Rule 17).
    - **The manager's Users & Roles**: the invitation's row still reads
      "Invited {date}", and Edit on the user's row in the users list shows
      Author alone in the roles table: the cancel declined nothing and
      changed no role (Rule 17).
    - **The accept link, signed in as the user**: open it again in the
      user's browser: the same review step opens (Rules 6, 17).
    - **"Cancel Invitation Process", signed in**: press "Cancel", then
      "Cancel Invitation Process": My Submissions opens, the user still
      signed in (Rule 17).
    - **Control**: open the link once more, still signed in, press "Accept
      And Continue to OJS", then the closing dialog's "View All
      Submissions": the Dashboard's "Assigned to me" opens, the user still
      signed in (Rule 9), and on the manager's Users & Roles the row is
      gone from the Invitations table while Edit on the user's row shows
      Author and the offered role (Rules 8, 11).

12. **The invitation greets the newcomer by the name in the journal's language** {OJS OMP OPS}

    Given: a Journal Manager whose account carries a name in French only
    (the footnote names it), signed in with their screens in English, the
    site's primary language, on two scratch journals: the first French
    with English as its second form language, the second English with
    French as its second form language. <sup>s</sup>

    - **A newcomer named in both languages, on the French journal**: on
      Users & Roles press "Invite to a role", search an address no account
      uses (the footnote names it) and continue to "Enter details": "Given
      Name in English" and "Family Name in English" are already open below
      the "English" button, English being the site's primary language
      (Fields). Fill in the name in French, Given Name Eva and
      Family Name Anglais, and, in those open boxes without pressing
      "English", Given Name Eve and Family Name English. Add a role row as
      in scenario 1 and send.
    - **The first newcomer's mailbox**: the invitation email opens "Dear
      Eva Anglais,", the name in the journal's primary language although
      the manager's screens are in English, and its "To" line carries Eva
      Anglais (Side effects).
    - **"You have been invited by {name}"**: the same email names the
      Journal Manager by their French name (Side effects).
    - **A newcomer named only in French, on the English journal**: on that
      journal's Users & Roles press "Invite to a role", search a second
      address no account uses (the footnote names it) and continue to
      "Enter details". Press "French": "Given Name in French" and "Family
      Name in French" appear (Fields). Type Anne in "Given Name in French"
      and Dupont in "Family Name in French", leave Given Name and Family
      Name empty, add a role row as in scenario 1 and send.
    - **The second newcomer's mailbox**: the invitation email opens "Dear
      Anne Dupont,", the one language a name was entered in, and its "To"
      line carries Anne Dupont (Side effects).
    - **Control**: Eve English, the name entered in the language of the
      manager's screens, appears neither in the first email's greeting nor
      on its "To" line (Side effects).

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - an invitee whose account another journal's manager disabled (Rule 14a): a
    new invitation refused on "Enter details" with its message, and an earlier
    invitation's accept link showing "Invitation Unavailable" with the
    disabled-account sentence while the row under Invitations keeps its name
    and address; the given needs a second journal that holds the account's
    role [upstream 2026-12-30]
  - two newcomers choosing the same free username, the first accepting, and
    the second's "Accept And Continue" showing the taken-username message
    under Username ([A13](#a13)): the guard the issue report
    (`docs/issues/U06-A13-accept-taken-username-nothing-happens.md`)
    proposes, once fixed [report 2026-10-15]
  - the guard for OMP1 (issue report
    `docs/issues/U53-A14-masthead-change-error-no-email.md`): a manager
    changes a member's "Appear on the masthead" select on the user's roles
    page and in "Invite to a role" on a press and a preprint server: the
    save succeeds with no error dialog and the member receives "Your journal
    masthead visibility has been updated" (the journal is the control) [report 2026-10-02]
  - the guard for A3 (issue report
    `docs/issues/U06-A3-replaced-invitation-links-not-found.md`): after
    "Edit" replaces a pending invitation, the earlier email's accept and
    decline links open "Invitation Unavailable", not only a page without
    the wizard [report 2026-10-02]
  - the guard for A4 (issue report
    `docs/issues/U06-A4-newcomer-not-signed-in-after-accepting.md`): a
    newcomer's "View All Submissions" after "Accept And Continue" opens the
    Dashboard signed in as the new account [report 2026-10-02]
  - the guard for A12 (issue report
    `docs/issues/U06-A12-invitation-address-made-up-kind-empty-page.md`):
    the send wizard's address typed with a made-up last word and with
    "reviewerAccess" shows "404 Not Found" (Actors row 2) [report 2026-10-02]
  - the guard for A11 (issue report
    `docs/issues/U06-A11-invitation-promises-masthead-for-unlisted-roles.md`):
    an invitation offering Author with "Appear on the masthead" reads "Your
    name will not appear in the {journal}'s masthead as a Author." while an
    editor role's line keeps "will appear" [report 2026-10-02]
  - the guards for A7 (issue reports
    `docs/issues/U06-A7-invitation-steps-raw-labels.md` and
    `docs/issues/U06-A7-accept-page-hidden-steps-button.md`): the list of
    steps on the send and accept wizards is named "Complete the steps for
    this invitation", no list or button there carries "##" in its name, and on
    an existing user's one-step accept page Tab reaches no element inside
    the clipped steps row or an `aria-hidden` block [report 2026-10-02]
  - the guard for A15: after "Back" to "Search User" and a search for
    another address, the names "Enter details" shows are the names the
    invitation carries, in the Invitations row, the greeting and the "To"
    line (Rule 15), once fixed [sweep 2026-10-22]
  - the guard for A18: after the "Back" button on the accept wizard's
    "Enter details" and "Save and continue", the names typed there are still in
    their boxes and reach the review step and the account (Rule 17a),
    once fixed [incidental 2026-11-03]
- **Rarely met**:
  - a past start date taking effect as the acceptance day, read on the
    member's Current Users row and Edit page (Rule 8): a manager rarely
    backdates a start date
  - the accept wizard's "Enter details" for a newcomer the manager named
    only in a second form language: the name in that language's boxes,
    behind the button named for it, and Given Name empty (Fields, accept
    wizard): the names are optional, and scenario 12 reads the greeting
    such a name gets
  - a journal whose forms are in French only: the "English" button and open
    boxes in both wizards, and French names alone stored in both languages
    (Fields; Settings, "Forms")
  - "Present a masthead based on user enrollments" unticked, the wizard's
    masthead column and the email's sentences gone, and {OJS OMP} "Enable
    listing of reviewers on the masthead" ticked (Settings, "Masthead"):
    set once in a journal's life
  - a removed role taken again, with its two rows (Rule 13c)
  - a manager removing one of their own two manager-level roles (Rule 13b)
  - a start date still ahead: no access and no masthead listing until that
    day, and the role missing from the next email's "Already assigned roles"
    (Rule 8, Side effects)
- **Nothing new to test**:
  - the compose step's template list (Fields, send wizard): it offers the
    invitation email's own template alone, and picking it changes nothing
    on the step
  - "Cancel" in "Edit Invitation", asking only after a change (Rule 15): the
    same question as scenario 1's on "Enter details"
  - a username in capitals, or an address with no dot after the "@", on
    "Search User" (Fields): the same miss as scenario 3's address in
    capitals and scenario 1's name
  - spaces around the text typed on "Search User", and an ORCID iD typed with
    its web address (Fields): the same find as scenario 3's by address and
    scenario 10's by ORCID iD
  - leaving the send wizard by following a link, with no question and no
    row added (Rule 15): scenario 3 leaves it by a typed address, to the
    same effect
  - a newcomer's "Cancel" on "Create OJS account", its "Cancel Invitation
    Process" landing on the sign-in screen and the link reopening "Create
    OJS account" (Rule 17): the same question, the same signed-out landing
    and the same surviving invitation as scenario 2's "Cancel" on "Enter
    details"
  - leaving the accept wizard by a typed address, with no question and the
    typed username not kept (Rule 17): a way out of the wizard that answers
    nothing
  - the masthead select of a removed role's row, its confirmation and its
    email (Rule 13, Side effects): scenario 8 changes the same select on a
    current row
  - pressing the button of the site's primary language, which hides that
    language's name boxes on "Enter details" (Fields): a show-or-hide
    control; scenario 12 reads those boxes open on arrival,
    and its "French" press opens another language's boxes
  - "View more details" on a member's Edit page (Fields): seven read-only
    lines of the user's Profile
  - a Username of more than 32 characters (Fields): refused under the field
    as scenario 2's taken one is
  - the refusal of the last role on the search path (Rule 13a): the same
    dialog as scenario 8's on the Edit page
  - "Login" and "Register" pressed on "Invitation Unavailable", signed in or
    out (Rule 4a): the sign-in and registration pages of other features
  - the browser's own Back in either wizard, and a reload of "Enter details"
    (Rules 15a, 17a): ways out that send and answer nothing
  - a decline by a Reader signed in as themselves (Rule 10): the usual
    landing page of another role, as scenario 4's Author reaches theirs
  - a Site Administrator sending, editing, cancelling or proposing (Actors
    rows 1–5; scenarios 1, 5, 6 and 8's Journal Manager sees the same
    screens)
- **Register carries it**:
  - A3 (the links of a replaced invitation dying with a not-found error;
    Rules 3, 4, 12; scenario 6 marks it)
  - A2 (an invitation being composed, purged by the daily cleanup; Rule 1,
    Side effects)
  - A4 (the link never signing anyone in, every recipient who opened it
    signed out landing on the sign-in screen; Rules 6, 9; scenarios 2 and 3
    mark it)
  - OMP1 (the masthead email failing with a raw error on presses and
    preprint servers, on the Edit path and the search path alike; Rules 13,
    13a, Side effects; scenarios 3 and 8 mark it)
  - A9 (the role-removal email telling a disabled user their account is
    still active; Rule 14, Side effects; scenario 3 marks it)
  - A7 (the email's wording slips; Side effects)
  - A8 (added role rows carrying no accessible field names)
  - A11 (the invitation email promising a masthead listing for roles the
    masthead does not list; Side effects)
  - A12 (the send wizard's address with a made-up word in place of
    "userRoleAssignment" failing on the server; Actors row 2)
  - A13 (a username taken by another newcomer before "Accept And
    Continue to OJS", refused with nothing on screen; Fields, accept
    wizard)
  - A14 (the warnings each opening of the send wizard leaves in the
    server's error log; Rule 15)
  - A15 (names left on "Enter details" after "Back" to "Search User",
    shown but not sent; Rule 15)
  - A17 (the extra error-log warning of "Edit Invitation" on an
    invitation sent with no Given Name; Rule 15)
  - A18 (names typed on the accept wizard's "Enter details" replaced by
    the invitation's after "Back"; Rule 17a)
  - A19 (the ORCID iD advice shown while ORCID is off; Fields, accept
    wizard)
  - A20 (the invitation email written in two languages on a journal whose
    primary language is not the one of the manager's screens; Side effects)
  - A21 (on a slow answer, "Skip ORCID verification" undone and a typed
    Username emptied when the invitation loads; Rules 5, 7)
  - A22 (the wrong person invited after "Search User" in the invite wizard's
    list of steps; Rule 15a)
  - A23 (changes the account does not get after "Review & create account" in
    the accept wizard's list of steps; Rule 17b)
  - A24 (an emailed link without its key or number; Rule 4)
  - A25 (the invitation ended while the newcomer is in the wizard; Rule 4b)
  - A26 (a Reader led to the access-denied page; Rules 9, 17)
  - A27, A28, A38 (the Invitations table's order, and its empty Name and
    Email; Rule 11; for A38 also the email's "From", Side effects)
  - A29, A39 (a manager's own only manager-level role removed; a member's
    last role removed from an outdated page; Rules 13, 13b)
  - A30, A31 (the "Cancel Invitation" window's missing sentence; the row
    actions on an outdated table; Rule 16)
  - A32 (the language of the names in the removal email; Side effects)
  - A33, A36 (the consent's "Privacy Statement" link; Fields, Settings)
  - A34, A40 (the compose step's Subject, emptied or lost after "Back";
    Fields, Rule 15)
  - A35 (the refusal of an empty Username or Password; Fields)
  - A37 (an address in another letter case; Rule 3)
- **No seed**:
  - a pending invitation past its deadline, the link stopped and no role
    granted (Rules 1, 2, 4): the test tooling cannot backdate a deadline
  - a past start date on an invitation accepted on a later day than it was
    sent (Rule 8): the test tooling cannot backdate a sending
  - "Verify ORCID iD" through ORCID's sign-in window, and the link reopened
    by a newcomer who verified there (Rules 5, 7): ORCID's service is
    unreachable from the test installs
  - the daily cleanup removing expired invitations, and their links then
    showing "404 Not Found" (Rule 4a, Side effects): the test tooling does
    not run the scheduled task
  - "Verify ORCID iD" on a journal with ORCID off while it is on for the
    whole site, and a minimum password length other than six (Rule 5,
    Fields, Settings): each is one setting shared by every test running at
    once
  - the invitation lifetime from the configuration file (Settings): the
    test tooling does not change the configuration file
- **Owned by another feature**:
  - the masthead listing updating per the chosen visibility after
    acceptance (Rule 8, Side effects; the masthead page: *Roles settings*)
  - the "Editorial History" listing that a removed role's masthead choice
    decides (Rule 13; *Journal identity & about pages*, whose scenario 8
    reads the listing after "Remove Role")
  - the stored invitation email template's row with its Edit button on a
    journal's or press's Emails screen, who may open that screen, and
    editing the template there
    (Actors row 8; Settings; *[Emails
    management](U56-emails-management.md)*, scenario 3 edits an email's
    templates)
  - "expiration_days" on Administration › "System Information" (Settings;
    *System administration & jobs*)
  - other invitation kinds landing through the invitation-link landing, the
    one-click review link's repeated use included (Rule 4, Cross-feature;
    *Review assignments*, *Registration & account validation*, *User
    profile*)
  - who reaches the Users & Roles screen (Cross-feature; *User management*)
  - which roles exist to be offered, their levels and the masthead concept
    (Cross-feature; *Roles settings*)

## Findings register

Verdicts are the author's judgment (claude, 2026-07-31; additions
2026-12-29), unreviewed unless an entry notes otherwise; the team settles
them on spec review. The summary is sorted 🐞 → ❓ → ✅ and the entries below
are the source; badges, Impact and
Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A3](#a3) | After a manager edits or re-sends a role invitation, the earlier email's links open a bare "404 Not Found" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A4](#a4) | A newcomer who accepts a role invitation is not signed in and lands on the sign-in screen | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A7](#a7) | Small wording and untranslated-text defects across the invitation screens and emails | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A8](#a8) | Role invitation wizard: a screen reader hears no field names in role rows after the first | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A11](#a11) | The invitation email promises a masthead listing for roles the masthead never lists, such as Author or Reader | 🐞 | low | issues (claude), 2026-10-26 — re-verified |
| [A12](#a12) | The "Invite to a role" address with a wrong last word shows an empty page instead of "404 Not Found" | 🐞 | low · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A13](#a13) | A newcomer whose chosen username was taken meanwhile presses "Accept And Continue" and nothing happens | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A14](#a14) | Each opening of the "Invite to a role" wizard writes PHP warnings to the server's error log | 🐞 | low | issues (claude), 2026-10-23 — re-verified |
| [A15](#a15) | After "Back" in the invite wizard, "Enter details" shows names that the invitation is then sent without | 🐞 | low | issues (claude), 2026-10-23 — re-verified |
| [A17](#a17) | "Edit Invitation" logs a PHP warning when the invitee has no Given Name in the interface language | 🐞 | low | issues (claude), 2026-10-23 — re-verified |
| [A18](#a18) | A newcomer's names typed on "Enter details" go back to the invitation's after "Back", and the account is created with them | 🐞 | low | issues (claude), 2026-11-03 — re-verified |
| [A21](#a21) | On a slow answer from the server, the accept wizard goes back to "Verify ORCID iD" after "Skip ORCID verification", and empties a Username already typed | 🐞 | user-visible | — |
| [A22](#a22) | Going back with "Search User" in the invite wizard's list of steps can send the next invitation to the wrong person | 🐞 | user-visible | — |
| [A23](#a23) | A newcomer who changes names, username or password and returns to the review by the list of steps accepts values the account does not get | 🐞 | user-visible | — |
| [A24](#a24) | An emailed invitation link that lost its key or its number opens a blank page instead of "404 Not Found" | 🐞 | minor · crash: server | — |
| [A25](#a25) | When the invitation ends while the newcomer is in the wizard, the wizard shows "Error" and moves on as if saved | 🐞 | minor | — |
| [A26](#a26) | A Reader lands on the access-denied page after "Cancel Invitation Process", and a newcomer invited as a Reader alone right after signing in | 🐞 | minor | — |
| [A27](#a27) | The rows of the Invitations table stand in no fixed order, so a row changes place or page between two visits | 🐞 | minor | — |
| [A28](#a28) | An invitation's row loses its Name and Email once an invitee whose account the search did not find opens the link | 🐞 | minor · crash: script | — |
| [A29](#a29) | A manager who removes their own only manager-level role is told "The current role does not have access to this operation." though the role is gone | 🐞 | minor | — |
| [A30](#a30) | The "Cancel Invitation" window does not say that the emailed link will stop working | 🐞 | minor | — |
| [A31](#a31) | On a table loaded before the recipient answered, "Cancel Invite" and "Edit" fail without saying why | 🐞 | minor | — |
| [A32](#a32) | The role-removal email names the member, the role and the journal in the language of the manager's screens, so a member named only in French is greeted "Dear ," | 🐞 | minor | — |
| [A33](#a33) | With the privacy statement emptied, the accept wizard still requires the consent, and its link opens "404 Not Found" | 🐞 | minor | — |
| [OMP1](#omp1) | On a press or preprint server, a member's masthead change ends in an "Error" and emails nobody | 🐞 | medium · crash: server | issues (claude), 2026-10-02 — re-verified |
| [OPS1](#ops1) | The invitation email template has no row on the preprint server's Emails screen | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A2](#a2) | Daily cleanup deletes invitations still being composed, and the manager's next step then ends in an "Error" window | ❓ | minor | — |
| [A9](#a9) | The role-removal email tells a disabled user their account "is still active"; the active "Remove Role" and masthead select on their screen are intended | ❓ | minor | @beaug 2026-09-18 · controls intended, email wording open |
| [A19](#a19) | With ORCID off, the accept wizard tells the recipient to verify their ORCID iD from a profile that has no ORCID iD | ❓ | minor | — |
| [A20](#a20) | On a journal whose primary language is not the manager's, the invitation email is written in two languages | ❓ | minor | — |
| [A34](#a34) | An emptied Subject goes out as the stored subject, and with French screens the compose step arrives empty | ❓ | minor | — |
| [A35](#a35) | An empty Username or Password is refused with "The username field cannot be null." or "The password field cannot be null." | ❓ | minor | — |
| [A36](#a36) | The consent's "Privacy Statement" link leaves the accept wizard in the same tab; coming back empties the password and the consent | ❓ | minor | — |
| [A37](#a37) | An address typed in another letter case gets a second live invitation | ❓ | minor | — |
| [A38](#a38) | A person named only in another language is missing from the Invitations table's Name and from the email's "From" | ❓ | minor | — |
| [A39](#a39) | From an Edit page opened before another manager removed a role, a member's last role can be removed | ❓ | minor | — |
| [A40](#a40) | "Back" from the compose step of "Invite to a role" loses an edited subject | ❓ | minor | — |

### All apps

<a id="a2"></a>
**A2 — Cleanup eats unsent drafts** · ❓ · minor.
The daily cleanup that purges expired invitations also deletes every
invitation still being composed, because drafts never carry a deadline. A
manager who happens to be on the compose step, or back on "Enter details",
when the daily run fires meets an "Error" window, "You are not authorized to
access the requested resource.", on the next step, and nothing is sent. The
window does not say the draft is gone. Such drafts are routine: a wizard left
before its send leaves one behind, and so does a pass that goes Back to
Search for another person, invisible anywhere in the UI.
Question: is same-day draft deletion intended housekeeping?
Lean: the cleanup is intended, and the mid-wizard window is an accepted-loss
edge case.
Basis: probe, 2026-12-29. <sup>[f-a2](#fn-a2)</sup>

<a id="a3"></a>
**A3 — After a manager edits or re-sends a role invitation, the earlier email's links open a bare "404 Not Found"** · 🐞 · low.
A manager can change a pending role invitation from Users & Roles in two ways:
"Edit" on its row in the "Invitations" table, then "Edit Invitation", or
sending a new invitation to the same person. Either way the app withdraws the
pending invitation and emails a new one. The second send gives no hint that an
invitation is already pending. Only the newest email's links work. Every
earlier email's accept and decline links open a bare page reading only "404
Not Found", with no journal header, no styling and nothing to press. An
invitation that was cancelled, declined or ran out gets the journal's own
"Invitation Unavailable" page instead. That page says the invitation is no
longer available and offers "Login" and "Register". Nothing is lost, since the
newest email works. Reviewer one-click access {OJS OMP} is withdrawn the same
way ([Reviewer's review A9](U28-reviewers-review.md#a9)). No screen replaces a
pending change of email address.
Basis: probe, issue report walk, 2026-10-02. <sup>[f-a3](#fn-a3)</sup>
Report: refresh owed — the Summary's last paragraph is wrong for two of its three emails: the Profile takes a second address only after its own "Cancel", and the first email's links then show "Invitation Unavailable"; account validation is mailed once, at registration (code); the Cause, `Invitation::invite()`, is not touched (2026-12-29)

<a id="a4"></a>
**A4 — A newcomer who accepts a role invitation is not signed in and lands on the sign-in screen** · 🐞 · low.
A person invited to a role who has no account yet chooses a username and
password in the invitation's wizard and presses "Accept And Continue to
OJS". The dialog that follows announces the new role, but its button "View
All Submissions" opens the sign-in screen, and the newcomer has to type the
username and password they chose a minute earlier. Nothing is lost: the
account exists and holds the role, and signing in on that screen leads on to
the dashboard, or for a Reader alone to the access-denied page
([A26](#a26)).
Basis: probe, issue report walk, 2026-10-02. <sup>[f-a4](#fn-a4)</sup>
Report: refresh owed — the Summary has the sign-in lead on to the dashboard for everyone, but a newcomer invited as a Reader alone reads "The current role does not have access to this operation."; the Proposed fix sends the newcomer to that same submissions page (2026-12-29)

<a id="a7"></a>
**A7 — Small copy defects across these screens and emails** · 🐞 · low.
The invitation email offers roles "as a Author", and a submission's Activity
Log reads "was assigned to this submission as a Author.": a fixed "a" stands
before every role name, also one starting with a vowel. On OMP
and OPS, the masthead confirmation reads "This will update whether this user
appears on the journal masthead for the selected role." under a column named
"Press Masthead" or "Server Masthead", and the "Invitation Unavailable" page
closes with "Please contact the journal manager for further assistance.",
where the role is "Press manager" or "Preprint Server manager".
On an existing user's one-step accept page ("Review & create account"), and
on one-step editorial decision pages such as "Decline Submission", Tab stops
on two buttons nobody can see, with no focus outline: the step's own button,
clipped to nothing, and a "show all steps" toggle whose only text is the
untranslated "{$current}/{$total} steps"; Enter on either changes nothing.
Basis: probe, issue report walks, 2026-10-02. <sup>[f-a7](#fn-a7)</sup>

<a id="a8"></a>
**A8 — Role invitation wizard: a screen reader hears no field names in role rows after the first** · 🐞 · low.
The role invitation wizard (Settings › Users & Roles › "Invite to a role")
has a roles table with one row per role. Each field of the first row is
named by its label once for every row in the table (with two rows, "Start
Date * Required Start Date * Required"), so a screen reader repeats the
label. Each field of the
second and later rows has no name at all, so a screen reader announces only
the kind of field (a combo box, a text box). A manager who presses "Add
Another Role" cannot hear which field of the new row they are in. A sighted
user meets it too: a click on a label in the second row lands in the first
row's field. A member's Edit page ("Edit" on a user's row in Users & Roles)
opens the same wizard. There a member's current roles show their role and
dates as text, and only the masthead choice is a field. That select is
unnamed on every current role after the first, and on any role row added
there. The invitation still goes out with the right roles, and a screen
reader user can get round the missing names.
Basis: probe, issue report walk, 2026-10-02. <sup>[f-a8](#fn-a8)</sup>
Report: refresh owed — the Summary's "named by its label twice over" holds for two rows only: once with one row, twice with two, three times with three; the Cause, the repeated ids of `FieldBase.compileId()`, is not touched (2026-12-29)

<a id="a9"></a>
**A9 — The role-removal email tells a disabled user their account is still active** · ❓ · minor.
On a disabled user's details step the warning says no role can be assigned,
and "Add Another Role" and "Save And Continue" are inactive (Rule 14). Each
current role keeps an active masthead select and an active "Remove Role", on
the search path as well as through the users list's Edit action; that is
intended (see the review below). Pressed on either path, both act at once as
for any member (Rule 13): the role ends, and the disabled user is emailed
"You have been removed from a role", whose text tells them "Your account
with {journal} is still active and any other roles you previously held are
still active." For a disabled account that sentence is untrue. On a journal
the masthead change emails them too; on a press or preprint server it
answers the raw error of [OMP1](#omp1).
Question: should the removal email, or any email, go to a disabled user in
these words? Lean: the text was written before a disabled user could reach
this screen and wants a variant, or no email, for a disabled account.
Basis: probe, all three apps. <sup>[f-a9](#fn-a9)</sup>

> **Reviewed — @beaug, 2026-09-18**: ❓ stands, narrowed. Ruling: "Remove
> Role" and the masthead select are to stay active for a disabled user; that
> half is intended and is no longer part of the question. The removal
> email's language did not take into account that the user is disabled; this
> may be intended and may be patched in the future.

<a id="a11"></a>
**A11 — The invitation email promises a masthead listing for roles the masthead never lists, such as Author or Reader** · 🐞 · low.
A manager offers someone a role with "Invite to a role" on Users & Roles.
For each role, the wizard asks whether the person will "Appear on the
masthead"; nothing is preselected. When the manager picks "Appear on the
masthead", the invitation email says "Your name will appear in the
{journal}'s masthead as a {role}." It says this even for roles the journal's
"Editorial Masthead" page does not list (which roles it lists: [Journal
identity & about pages](U07-journal-identity-and-about-pages.md) Rule 14a),
such as Author, Reader or Copyeditor.
The manager cannot delete the sentence while editing the email before
sending it: the role lines, this sentence included, are added only when
the email is sent. Once the person accepts, the "Appear" choice is stored
with the role. Every later invitation to them repeats the promise under
"Already assigned roles".
This happens while the masthead is based on user enrollments, as on a new
install, where it lists only the Editor, the Section Editor and "Editorial
Board Member" (on a press, the Press Editor, the Series Editor and "Editorial
Board Member"; on a preprint server, "Moderator" and "Editorial Board
Member"). With that
setting off, the email has no masthead line at all. If the journal later
ticks "Consider role in masthead list" for such a role, the people stored as
"Appear" are listed, and the sentence becomes true. Reviewer rows are a
separate case and outside this report.
Basis: probe, issue report walk, 2026-10-02; walk re-run 2026-10-23 at the merged tips of `main` and stable-3_5_0, and 2026-10-26 (the report's refresh), still shown. <sup>[f-a11](#fn-a11)</sup>
Report: refresh owed — the Summary's "only the editor roles and "Editorial Board Member"" is too wide: on a new install the masthead lists neither the Production Editor nor, on a journal, the Guest Editor, so the promise is untrue for them too; the Cause, `getUserUserGroupSection()`, is not touched (2026-12-29)

<a id="a12"></a>
**A12 — The "Invite to a role" address with a wrong last word shows an empty page instead of "404 Not Found"** · 🐞 · low · crash: server.
"Invite to a role" on Users & Roles opens
`/index.php/publicknowledge/en/invitation/create/userRoleAssignment`. The
last word is the invitation type. When a manager types the address with
another word there, the app fails on the server and shows an empty page:
`…/invitation/create/nosuchtype` does this, and so does a real type that has
no wizard, such as `…/invitation/create/reviewerAccess`. The same address
with no last word shows the "404 Not Found" page, and a wrong word should
get that page too. The button always opens the wizard, and no email or link
the app sends points at this address with another type, so only an address
typed or pasted by hand reaches the empty page.
Basis: probe, issue report walk, 2026-10-02. <sup>[f-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — A newcomer whose chosen username was taken meanwhile presses "Accept And Continue" and nothing happens** · 🐞 · low.
A person invited to a role who has no account yet chooses a free
username on "Create OJS account" and walks on to "Review & create
account". If someone else takes the same username before they accept,
pressing "Accept And Continue to OJS" changes nothing on the page: no
message, no error under any field, no dialog, and the button stays.

When the name is already taken as they press "Save and continue" on
"Create OJS account", that step tells them so under the Username box;
the last step does not. The review step offers no Edit for the
username, and "Back" twice reaches "Create OJS account" with the taken
name in the box and no error under it. Another username typed there
goes through, and the role is granted.

The name is checked only when "Save and continue" is pressed on "Create
OJS account" and again at the accept, so a clash needs another person
to register or accept with the same username while the newcomer is on
"Enter details" and the review, usually minutes, longer when the page
is left open.
Basis: probe, 2026-10-15. <sup>[f-a13](#fn-a13)</sup>

<a id="a14"></a>
**A14 — Each opening of the "Invite to a role" wizard writes PHP warnings to the server's error log** · 🐞 · low.
Each time a manager opens the invitation wizard, the server's error log
gains PHP warnings `Undefined array key "invitation_id"`: two for each
form language of the journal, so four on a journal with English and
French. It happens on all three ways in: "Invite to a role" on Users &
Roles, a pending invitation's "Edit" › "Edit Invitation", and "Edit" on
a member in the users list.
The fault behind the warnings changes nothing else: no screen shows
them, and the wizard works. The invitation is sent and edited as usual,
and its email links carry the invitation's id.
Opening "Edit Invitation" on an invitation with no Given Name adds a
fifth warning, of another cause ([A17](#a17)), which the fix
proposed here does not reach.
Basis: probe, 2026-10-23. <sup>[f-a14](#fn-a14)</sup>

<a id="a15"></a>
**A15 — After "Back" in the invite wizard, "Enter details" shows names that the invitation is then sent without** · 🐞 · low.
A manager inviting a newcomer to a role types a Given Name, a Family Name and
a role on "Enter details", presses "Back" and searches an address again on
"Search User", another one or the same. "Enter details" opens with the names
typed before still in their boxes. Sent as shown, the invitation carries the
role but no name: its row under Invitations has an empty Name, and the email
opens "Dear {email},". "Edit Invitation" does the same for a name the
invitation was sent without: typed, taken to the email step and "Back" to
"Enter details", it stays on screen and is not sent. A name the invitation
already had is changed as typed: when the first invitation was sent with a
Given Name alone, a new Given Name typed in "Edit Invitation" goes out and a
Family Name added there is lost. Nothing on screen says the names were
dropped. The cause is in the wizard's browser code, which keeps typed names on
screen but no longer sends them after such a "Back".
Basis: probe, 2026-10-23. <sup>[f-a15](#fn-a15)</sup>
Report: refresh owed — the "Edit Invitation" paragraph of the Summary is too wide: after "Back" from the email step only the names the invitation did not already have are lost (sent with none, both; with a Given Name alone, the Family Name; with both, neither); it rests on `previousStep()` and `updatePayload()` in `UserInvitationPageStore.js` (2026-12-29)

<a id="a17"></a>
**A17 — "Edit Invitation" logs a PHP warning when the invitee has no Given Name in the interface language** · 🐞 · low.
Each time a manager opens a pending invitation to edit it ("Edit" on its row,
then "Edit Invitation") that was sent without a Given Name (the address alone,
or a Family Name only), the server's error log gains
`PHP Warning: Trying to access array offset on null`. The wizard opens and
works, headed by the invitee's email address. Inviting someone by their
address alone is an ordinary path: the wizard does not require a name. The
same code also fails when the invitation has names, but not in the interface
language: names typed in English, then the page opened in French. There the
page heading is empty where the name should stand, and the log gains three
warnings. The cause is a missing null check where the page reads the name for
its heading. The four warnings every opening of the wizard writes, whatever
the name, have another cause and their own report ([A14](#a14)).
Since: 2024-10-24 (pkp/pkp-lib#9658, about a year) · Basis: probe, 2026-10-23. <sup>[f-a17](#fn-a17)</sup>

<a id="a18"></a>
**A18 — A newcomer's names typed on "Enter details" go back to the invitation's after "Back", and the account is created with them** · 🐞 · low.
A newcomer accepting a role invitation changes the Given Name or Family
Name on "Enter details" and, without saving, presses "Back". On "Create
OJS account" (OMP: "Create OMP account", OPS: "Create OPS account") they
press "Save and continue". "Enter details" then opens with the names the
invitation holds again, while an Affiliation and a Country of affiliation
typed the same way are kept. It is "Save and continue" on "Create OJS
account" that replaces them: going there and back by the list of steps
keeps them. Unless the newcomer types the names again, "Review &
create account" shows the invitation's names and the account is created
with them: its Profile and its row in the Users & Roles list carry them.
Nothing on screen says the typed names were replaced. Only an unsaved
change is lost. Names already saved on "Enter details" stay, and a
change made after coming back to it from the review step is replaced by
those saved names. A name is kept as typed only where the invitation holds
none in any language, so an invitation sent without names loses nothing.
With names in French alone, the English names typed are empty afterwards,
and the step asks for Given Name again; no account is ever created without
one. The send wizard's own trouble with names after "Back" is [A15](#a15).
Since: 2026-06-30 (pkp/pkp-lib#12513, about four months) · Basis: probe, 2026-11-03. <sup>[f-a18](#fn-a18)</sup>
Report: refresh owed — the Summary's "A name the invitation does not hold is kept as typed" fails when the invitation holds the name in French alone: the English one typed is empty after "Back" and "Save and continue", since `updateInvitationPayload()` copies every language of `givenName` and `familyName`; and going to "Create OJS account" and back by the list of steps keeps the typed names (2026-12-29)

<a id="a19"></a>
**A19 — With ORCID off, the accept wizard says to verify an ORCID iD from a profile that has none** · ❓ · minor.
On a journal with ORCID off, a newcomer's "Enter details" and an
existing user's "Review & create account" show "ORCID iD" with "Not
verified. You can verify your ORCID iD from your profile section in
OJS." The Profile page's "Identity" tab on that journal has no ORCID iD
field while ORCID is off, so the recipient cannot follow the advice.
Question: should the wizard leave the ORCID iD line out while ORCID is
off for the journal? Lean: yes; the advice is right only where the
Profile offers the iD.
Basis: probe, 2026-11-03. <sup>[f-a19](#fn-a19)</sup>

<a id="a20"></a>
**A20 — The invitation email mixes the journal's language with the manager's** · ❓ · minor.
A manager whose screens are in English invites someone on a journal whose
primary language is French. The email's own text is in English and names the
journal in English in "you have been invited by {name} to take on new roles at
{journal}", but each role's name, held or offered, is in French
("Rédacteur-trice de rubrique"), and the role's masthead sentence names the
journal in French: "Your name will appear in the {journal}'s masthead as a
Rédacteur-trice de rubrique." The recipient reads one email in two languages,
with the journal under two names. A press's email does the same; a preprint
server's shows a raw text key for the Moderator role instead ([Journal
identity & about pages OPS4](U07-journal-identity-and-about-pages.md#ops4)).
From French screens on an English journal, with the compose step sent as it
arrives ([A34](#a34)), the email's text is in English and its role lines are
in French, with the role's and the journal's names in English.
Question: should the role lines be in the language of the rest of the email?
Lean: yes, a defect: one email should read in one language.
Basis: probe, 2026-12-29. <sup>[f-a20](#fn-a20)</sup>

<a id="a21"></a>
**A21 — On a slow answer from the server, the accept wizard goes back to "Verify ORCID iD" after "Skip ORCID verification", and empties a Username already typed** · 🐞 · user-visible.
The accept wizard shows its first step, ready to use, before it has loaded
the invitation. When the invitation arrives, the wizard opens the first
step again and undoes what the recipient did meanwhile:
- With ORCID on, a recipient who has pressed "Skip ORCID verification" is
  on the next step ("Create OJS account" for a newcomer, "Review & create
  account" for an existing user) and is put back on "Verify ORCID iD". A
  second press works, and the next step stays.
- A Username the newcomer has typed on "Create OJS account" is emptied,
  whether that is the wizard's first step (ORCID off) or was reached with
  "Skip ORCID verification". The password and the privacy consent stay.

No message explains either. A recipient meets this only when the server
takes longer to answer than they take to press or type. On a fast
connection the invitation loads within about half a second of the step
showing, and a press after that works. Someone who presses after one to
one and a half seconds meets it once the answer takes longer than that.
Basis: probe, 2026-12-23. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — Going back with "Search User" in the list of steps can send the next invitation to the wrong person** · 🐞 · user-visible.
A manager on "Enter details" of "Invite to a role" goes back by pressing
"Search User" in the list of steps at the top, not "Back", and searches
another address. "Enter details" should start afresh for that address; it
keeps what the first search left there:
- When the first search found a member and the next address has no account,
  the step shows the new address over the member's names and current roles,
  each with its "Remove Role". Once sent, "Invitation Sent" names the new
  address, but the new row under Invitations and the one email are the
  member's, and the new address gets nothing.
- After a newcomer, the first person's names stand in the next address's
  boxes and are sent with it.

After "Back" the search for an address with no account opens empty boxes
when the first search found a member. What "Back" leaves after a newcomer is
[A15](#a15).
Basis: probe, 2026-12-29. <sup>[f-a22](#fn-a22)</sup>

<a id="a23"></a>
**A23 — A newcomer who returns to the review by the list of steps accepts values the account does not get** · 🐞 · user-visible.
A newcomer on "Review & create account" goes back to an earlier step,
changes a name, the username or the password, and presses "Review & create
account" in the list of steps at the top instead of "Save and continue".
The review shows the new names and username, and "Accept And Continue to
OJS" succeeds, but the account has what "Save and continue" stored last.
Signing in with the new username and password answers "Invalid
username/email or password. Please try again."; the earlier pair works.
Nothing on screen says so.
Basis: probe, 2026-12-29. <sup>[f-a23](#fn-a23)</sup>

<a id="a24"></a>
**A24 — An emailed invitation link that lost its key or its number opens a blank page instead of "404 Not Found"** · 🐞 · minor · crash: server.
A link damaged on its way, by a mail program or in copying, should show
"404 Not Found", as one with a changed character does (Rule 4). When the
whole key or the number is missing, or the "&" between them arrived as
`&amp;`, the app fails on the server and the page is blank. A word in place
of the number does the same. The decline link fails the same way without its
key.
Basis: probe, 2026-12-29. <sup>[f-a24](#fn-a24)</sup>

<a id="a25"></a>
**A25 — When the invitation ends while the newcomer is in the wizard, the wizard shows "Error" and moves on as if saved** · 🐞 · minor.
The manager cancels the invitation, or its deadline passes, while the
newcomer is on "Enter details". "Save and continue" then opens an "Error"
window, "You are not authorized to access the requested resource.", and
"Review & create account" stands behind it, as if the step were saved.
"Accept And Continue to OJS" opens the same window at every press. Nothing
in the wizard says that the invitation was cancelled or has expired, where
the emailed link, opened again, does.
Basis: probe, 2026-12-29. <sup>[f-a25](#fn-a25)</sup>

<a id="a26"></a>
**A26 — A Reader is led from the accept wizard to the access-denied page** · 🐞 · minor.
"Cancel Invitation Process" and "View All Submissions" both lead to the
submissions, which a Reader may not open. So a Reader who cancels reads "The
current role does not have access to this operation.", though the window
promised "you’ll be taken back to the dashboard" and their usual page is the
journal's home page. Signed out, they read it after signing in on the screen
the cancel leads to. A newcomer invited as a Reader alone reads it as the
first page after signing in; the account and the role are there. On a
journal a Subscription Manager meets the same page, as at every sign-in.
Every other role tried reaches its usual page.
Basis: probe, 2026-12-29. <sup>[f-a26](#fn-a26)</sup>

<a id="a27"></a>
**A27 — The rows of the Invitations table stand in no fixed order** · 🐞 · minor.
The table on Users & Roles sorts its rows neither by date nor by name, and
shows five to a page. A row can change places, or move to the other page,
between two visits, so a manager looking for one invitation cannot rely on
where it stood.
Basis: probe, 2026-12-29. <sup>[f-a27](#fn-a27)</sup>

<a id="a28"></a>
**A28 — An invitation's row loses its Name and Email once an invitee whose account the search did not find opens the link** · 🐞 · minor · crash: script.
A manager invites a person who has an account that "Search User" missed:
another journal's account, or a member whose address was typed by hand on
"Enter details". Once that person opens the emailed link, without answering
yet, the row under Invitations shows the role and "Invited {date}" with no
name and no address, and the page's own script fails on Users & Roles. "Cancel
Invite" then shows nothing after "Email address:". "Edit", then "Edit
Invitation", still opens the wizard with the address and the account's name.
Basis: probe, 2026-12-29. <sup>[f-a28](#fn-a28)</sup>

<a id="a29"></a>
**A29 — A manager who removes their own only manager-level role is told "The current role does not have access to this operation." though the role is gone** · 🐞 · minor.
A manager who also holds a role that is not manager-level (Author, say)
presses "Edit" on their own row in the users list, then "Remove Role" on their
only manager-level role, and confirms. An "Error" window says "The current
role does not have access to this operation.", and the row behind it still
shows the role as held. The removal went through: its email arrives, and the
next page the manager opens is the access-denied page.
Basis: probe, 2026-12-29. <sup>[f-a29](#fn-a29)</sup>

<a id="a30"></a>
**A30 — The "Cancel Invitation" window does not say that the emailed link will stop working** · 🐞 · minor.
"Cancel Invite" on an invitation's row opens a window that lists the
invitee's details and asks for "Cancel Invitation" or "Cancel". The sentence
written for it, "Canceling the invitation sent to {Given Name} {Family Name}
will deactivate acceptance link sent via email.", is missing, so nothing
tells the manager what cancelling does.
Since: 2025-04-23 (pkp/pkp-lib#11290, about a year and a half) · Basis: probe, 2026-12-29. <sup>[f-a30](#fn-a30)</sup>

<a id="a31"></a>
**A31 — On a table loaded before the recipient answered, "Cancel Invite" and "Edit" fail without saying why** · 🐞 · minor.
A manager has Users & Roles open while the recipient accepts or declines. The
row still stands there. "Cancel Invite" on it opens an "Error" window, "You
are not authorized to access the requested resource.", and "Edit", then "Edit
Invitation", opens "404 Not Found". Neither says that the invitation has been
answered. After a reload the row is gone.
Basis: probe, 2026-12-29. <sup>[f-a31](#fn-a31)</sup>

<a id="a32"></a>
**A32 — The role-removal email names the member, the role and the journal in the language of the manager's screens** · 🐞 · minor.
The email a member gets when a role is removed takes the names in it from
the language the manager's screens are in, not from the journal's primary
language as the masthead email does. On a French journal, a member named
only in French is greeted "Dear ," when a manager with English screens
removes the role. On an English journal with French screens, the email's
English text names the Reader role "Lecteur-trice".
Basis: probe, 2026-12-29. <sup>[f-a32](#fn-a32)</sup>

<a id="a33"></a>
**A33 — With the privacy statement emptied, the accept wizard still requires the consent, and its link opens "404 Not Found"** · 🐞 · minor.
A new journal comes with a privacy statement. When a manager has emptied it
(Settings › Website › "Setup" › "Privacy Statement"), "Create OJS account"
still shows and requires "Yes, I agree to have my data collected…", and the
"Privacy Statement" link in that label opens "404 Not Found": the newcomer
must agree to a text they cannot read.
Basis: probe, 2026-12-29. <sup>[f-a33](#fn-a33)</sup>

<a id="a34"></a>
**A34 — An emptied Subject goes out as the stored subject, and with French screens the compose step arrives empty** · ❓ · minor.
A manager who empties Subject on the compose step and sends gets no message,
and the email arrives with the stored subject, "You are invited to new roles".
With the manager's screens in French both boxes arrive empty, the stored email
having no French text; sent so, the person gets the stored English subject and
text with French role lines. The step's language button "anglais" (English)
asks for a confirmation; "Passer à anglais" ("Switch to English") in it fills
both boxes with the stored English subject and text.
Question: should an empty Subject be refused, or the stored one be shown?
Lean: refuse it, as other required boxes are; what is sent should be what
the step showed.
Basis: probe, 2026-12-29. <sup>[f-a34](#fn-a34)</sup>

<a id="a35"></a>
**A35 — An empty Username or Password is refused in a developer's words** · ❓ · minor.
On "Create OJS account" with the consent ticked, "Save and continue" answers
an empty Username with "The username field cannot be null." and an empty
Password with "The password field cannot be null." under the field, and the
step stays. With the consent unticked only the consent's own sentence shows.
Question: should these read as an empty box in the invite wizard does, "This
field is required."? Lean: yes; this step is the first thing a newcomer
sees of the journal's own screens.
Basis: probe, 2026-12-29. <sup>[f-a35](#fn-a35)</sup>

<a id="a36"></a>
**A36 — The consent's "Privacy Statement" link leaves the accept wizard in the same tab** · ❓ · minor.
The link opens the statement in place of "Create OJS account", with no
question. The browser's Back reopens the step with the Password box empty
and the consent unticked. A Username comes back only if the step had been
saved before.
Question: should the link open a new tab? Lean: yes; a newcomer who reads
the statement before agreeing, as the label asks, has to fill in the step
again.
Basis: probe, 2026-12-29. <sup>[f-a36](#fn-a36)</sup>

<a id="a37"></a>
**A37 — An address typed in another letter case gets a second live invitation** · ❓ · minor.
A second invitation to the same address replaces the first (Rule 3). When
the second is typed with other capitals, both rows stay in the Invitations
table, and neither email's links are withdrawn.
Question: should the two count as one person? Lean: yes; mail to both
arrives in one mailbox. Seen on installs whose database is PostgreSQL;
MySQL and MariaDB were not tried.
Basis: probe, 2026-12-29. <sup>[f-a37](#fn-a37)</sup>

<a id="a38"></a>
**A38 — A person named only in another language is missing from the Invitations table's Name and from the email's "From"** · ❓ · minor.
With the manager's screens in English, an invitee named only in French has
an empty Name in the Invitations table, while the email greets them by that
name. When it is the manager's own account that is named only in French, the
invitation email's "From" carries their address alone, while its text names
them ("you have been invited by {name}").
Question: should both fall back to the one name there is, as the greeting
does? Lean: yes.
Basis: probe, 2026-12-29. <sup>[f-a38](#fn-a38)</sup>

<a id="a39"></a>
**A39 — From an Edit page opened before another manager removed a role, a member's last role can be removed** · ❓ · minor.
The refusal of the last role (Rule 13) counts the roles the open page shows.
If another manager has removed the member's other role since, "Remove Role"
on the last one opens the ordinary confirmation and removes it. The users
list then shows the member with no role, and a new one can still be proposed
to them. "Remove Role" on the role the other manager has already removed
shows an "Error" window, "The requested resource was not found.", and sends
no second email.
Question: should the removal itself refuse the last role, whatever the page
shows? Lean: yes; the rule is the same for both managers.
Basis: probe, 2026-12-29. <sup>[f-a39](#fn-a39)</sup>

<a id="a40"></a>
**A40 — "Back" from the compose step of "Invite to a role" loses an edited subject** · ❓ · minor.
A manager edits the subject, presses "Back" to "Enter details" and comes
forward again: the compose step shows the stored subject once more. The
names and the role row are kept and sent, and nothing says that the edit
was dropped.
Question: should the compose step keep the edit? Lean: yes, as "Enter
details" keeps the role row.
Basis: probe, 2026-12-29. <sup>[f-a40](#fn-a40)</sup>

### OMP and OPS

<a id="omp1"></a>
**OMP1 — On a press or preprint server, a member's masthead change ends in an "Error" and emails nobody** · 🐞 · medium · crash: server.
On a press or preprint server, the app fails on the server when a
manager changes a member's "Appear on the masthead" select. After
"Confirm" an "Error" dialog shows a developer's message ("Email template
USER_ROLE_MASTHEAD_UPDATE not found. The migration script
I11800_AddUserRoleMastheadUpdateEmail needs to be run."), and the member
gets no email, although the confirmation promised "The user will be
notified of this change." The change itself is saved. It happens on the
user's roles page (Users & Roles, a user's "Edit") and on "Invite to a
role" for an existing member, for every role that offers the select. On
a press the email's text cannot be read or changed either: its "Edit" in
Manage Emails leaves the page behind a spinner. On a preprint server the
email has no row in Manage Emails at all, for the cause of
[OPS1](#ops1). The manager can tell the
member through the users list's "Email"; running the migration the
message names does not help. Presses and preprint servers installed from
`main` have no template for this email, and so do those upgraded to it
from 3.4 or from a 3.5 release before 3.5.0-4. Basis: probe, 2026-10-02.
<sup>[f-omp1](#fn-omp1)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — Invitation email template hidden on OPS** · 🐞 · medium.
On a preprint server the Emails settings screen lists no row for "User
Invited to Role Notification". A search for it answers "No items found." and
the full list leaves it out, so a manager cannot review or customize the
stored template. Invitations still send and deliver using it. On journals
and presses the row is present with an Edit button. It is one of nine emails
a preprint server sends that its Manage Emails list leaves out, all from one
cause: the preprint server keeps its own list of emails, and the shared
emails added since 3.4 never joined it.
Basis: probe, issue report walk, 2026-10-02. <sup>[f-ops1](#fn-ops1)</sup>

### Retired

<a id="a5"></a>
**A5 — "Invitation Sent" promised news of the person's decision** · ✅ · retired. Fixed upstream (pkp/ojs#5923, for pkp/pkp-lib#12874).

<a id="a1"></a>
**A1 — Wizard address wider than its screen** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13299).

<a id="a6"></a>
**A6 — Edit on a disabled member opens a broken wizard** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13313).

<a id="a10"></a>
**A10 — Some named newcomers greeted by their email address** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13429).

<a id="a16"></a>
**A16 — Which day a past start date becomes is not settled** · ✅ · retired. Overturned: not a bug.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

"Claim check 2026-12-29" below is one check on `main`: OJS `8d2302c8f6`,
OMP `b02d83db0` and OPS `e3793c3433`, each with lib/pkp `df3295ba5e`;
lib/ui-library `2d8999b9` (OJS) and `f8f56a67` (OMP, OPS); two runs per app,
the same on the three apps and in both runs unless a note says otherwise.
Kept scripts: `shared/playwright/checks/U06/I1229/i1229.js`, whose header
names every script and part, and, run without `PKP_E2E_LINE`,
`lines/stable-3_5_0/shared/playwright/checks/U06-stable-3_5_0/`.

<a id="fn-a"></a>
**a** — Mount: `templates/management/access.tpl` places
`<user-invitation-manager>` (UI library `UserInvitationManager.vue`, atom
VUE-052) above the users grid inside `ManagementHandler::access()` (ROUTE-017's
`access` op, owned by the journal-identity/settings dispatcher row); screen
access is gated by `CanAccessSettingsPolicy` (site admin, or manager-level
groups with `permitSettings`). Row actions and dialogs:
`UserInvitationManagerStore.js` (`editInvite`, cancel →
`PUT invitations/{id}/cancel`). Button: locale key `invitation.inviteToRole.btn`
→ page `invitation/create/userRoleAssignment`. Gate live-probed 2026-07-31 on
all three apps: only managers and the
Site Administrator reach the screen; button label "Invite to a role" verbatim
everywhere.
The button, the Invitations table and each row's "More Actions" menu
(items "Edit", which leads to "Edit Invitation", and "Cancel Invite") sit
in `UserInvitationManager.vue` with no role condition (the same file in
all three apps' ui-library), so all of them show to whoever passes the
screen gate (Actors rows 1–5; the user row's Edit action is [User
management](U53-users-management.md)'s). Live-probed 2026-10-02 on OJS
(lib/pkp `ddd8ab243a`, two runs; Actors rows 1–5): Users & Roles with
"Invite to a role" opened for `admin`, a scratch Journal manager, a
scratch Production editor (the installer's flags) and `editor.diana`; the
Production editor's screen also showed the Invitations table with its
pending row and that row's menu button. The menu's items were not opened
as the Production editor or an Editor: that they work for them is code.
The screen answered "The current role does not have access to this
operation." for a scratch Journal editor on a journal seeded with `roles: {editor: {permitSettings: false}}`, a
Section editor, a Funding coordinator, `copyeditor.carla`, an Author, a
Reviewer and a Reader. The same role thus reaches the screen with
`permitSettings` on and is refused with it off.

<a id="fn-b"></a>
**b** — `PKP\pages\invitation\InitializeInvitationUIHandler` (ROUTE-013)
assigns ops `create`/`edit` to `ROLE_ID_SITE_ADMIN` and `ROLE_ID_MANAGER`
only, with a code comment pointing at pkp/pkp-lib#13339 before the list is
extended, and adds `CanAccessSettingsPolicy` (note a) beside
`ContextAccessPolicy`; `edit()` throws not-found for an invitation whose
`belongsToContext()` is false; `UserRoleAssignmentCreateController::authorize()`
adds `CanAccessSettingsPolicy`; and the API
(`PKP\API\v1\invitations\InvitationController`, API-024) treats an
invitation of another context as "Invitation not found". All from
pkp/pkp-lib#13299 (`42b90e66db`, `fa353f410e`, `ddd8ab243a`, 2026-09-19), in
OJS's lib/pkp at `ddd8ab243a`. Before them the page handler listed
`ROLE_ID_SITE_ADMIN`, `ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR` and
`ROLE_ID_ASSISTANT` (+ `ContextAccessPolicy`). The API shared that four-role
list until pkp/pkp-lib#13340 (`0dce988b35`, `c767c313b9`, 2026-09-16; issue
pkp/pkp-lib#13299). Since then its route group for listing, reading, adding,
populating, sending, previewing the email of and cancelling an invitation
lists `ROLE_ID_SITE_ADMIN` and `ROLE_ID_MANAGER` only, and the
`UserRoleAssignmentInvitePayload` validation (`UserGroupBelongsToContextRule`)
refuses a user group of another journal: "The provided user group does not
belong to the invitation's context". The API sentences are code-read: the
refused roles never reach a page that calls the API, and another journal's
edit address stops at "404 Not Found" before any call. The OMP and OPS lib/pkp
pointers sit at `3dc90c81a6`, before pkp/pkp-lib#13299's commits, and take
them with their next lib/pkp bump; on them the page handler keeps the
four-role list, so the mismatch of finding A1 still sits there between the
page on one side and both the offering screen (note a) and the API on the
other. Live-probed 2026-10-02 on OJS, two runs (Actors rows 2–3; for the
roles, see f-a1): signed out, the create address went to
`login?source=…/invitation/create/userRoleAssignment`; a Journal manager of
two scratch journals A and B, under A's address with B's invitation id
(`invitation/edit/<id>`), got 404 and a page headed "404 Not Found", and
under B's address the same id opened the edit wizard prefilled with B's
recipient's email; B's address with A's id gave 404, A's own id under A
opened. The Site Administrator got the same outcomes. A manager of A alone
got 404 under A with B's id, and under B, where they hold no role, "The
current role does not have access to this operation.". An id no invitation
has (99999999) and a non-numeric id (`abc`) under A gave the same "404 Not
Found". The 404 pages made no API request and recorded no crash. The
wizard's own flows are unchanged for the Site Administrator and a Journal
Manager: driven 2026-09-17 on OJS (lib/pkp `efbba94ae7`, two scratch
journals: a create-flow invitation to a user whose only role is in the other
journal and an edit-flow "Add Another Role" for a member of both, each sent
and accepted with every call answering 200), and again 2026-10-02 on OJS at
`ddd8ab243a`, twice: as the Journal manager of each scratch journal,
"Invite to a role" opened "STEP 1 - Search User", a new address led to
"Enter details", the invitation went out as Copyeditor ("Invitation Sent"),
and the row read "Nova Quill … Copyeditor Invited 2026-10-02" before and
after a reload; its "Edit" › "Edit Invitation" opened "STEP 1 - Enter
details and invite for roles" prefilled (Email, "Nova", "Quill", the
Copyeditor row with today's date and "Appear on the masthead"). The Site
Administrator opened the same wizard and the same prefilled edit wizard. No
response of 400 or more and no page error came in any of these flows.

<a id="fn-c"></a>
**c** — Users-grid Edit → `ManagementHandler::editUser()` (ROUTE-017 rider) →
wizard in `editUser` mode: `UserRoleAssignmentInviteUIController::createHandle()`
with a user id — search step omitted (`SendInvitationStep::getSteps()` skips it
when a user or invitation is given), submit disabled until changes
(`isSubmitting` init in `UserInvitationPageStore.js`). Immediate actions from
`UserInvitationUserGroupsTable.vue`: `PUT users/{id}/endRole/{roleId}`
(“Remove Role”, blocked for the last active role —
`user.removeRole.roleRemainMessage`), `PUT users/{id}/masthead/{userUserGroupId}`.
Live-confirmed 2026-07-31 (edit-user probe): Edit on a member's row opened
the wizard with no search step — a two-step rail against the create flow's
three — showing read-only identity fields and the roles table with its
immediate Remove Role and masthead controls. Test run 2026-09-13 (Rule 13,
scenario 8; the OJS, OMP and OPS suites, OJS and OMP also by hand before
the run): Remove Role on a member's last active role opened the "Remove
Role" dialog "You cannot remove the role. At least one role must be assigned
to the user." with one "Close" button and sent no request — the table's own
`removeUserGroup` check on `numberOfActiveRoles` (roles without an end
date) fires before any `endRole` call — and after Close the row still held
its Remove Role button and masthead select; on a removable row the
confirmation read "Are you sure you want to remove this role? The user will
lose access and permissions associated with it." (`user.removeRole.message`,
buttons "Remove Role" / "Cancel"), and after confirming (`endRole` 200) the
row stayed listed with End Date set to that day and "User Removed From Role"
in its last cell, the same on the wizard reopened from the user row (OJS,
OPS). Basis: test run. Claim check 2026-09-28, all three apps, six runs
each (Rule 13): two scratch members holding Author and the section-level
role (Section editor, Series editor on OMP, Moderator on OPS), one set to
"Appear on the masthead" and one to "Does not appear on the masthead", had
that role removed (`endRole` 200). The ended row read "{role} 2026-09-28
2026-09-28 … User Removed From Role" with no "Remove Role", and its
masthead select stayed enabled with both values, on the same page and after
a reload. Choosing the other value opened "Confirm masthead visibility
change"; "Confirm" saved it (shown on the page and after a reload; the
request answering 200 on OJS, 500 on OMP and OPS, f-omp1). "Editorial
History" listed the member set to appear right after the removal and not
the other; after the change the two had swapped. "Editorial Masthead"
listed neither, before or after. Claim check 2026-09-29, all three apps, two
runs each (Rule 13a): "Invite to a role" with a scratch Author's email on
"Search User" reached "Enter details" listing the held "Author" row (START
DATE that day, END DATE "---", the select on "Appear on the masthead",
"Remove Role") above the empty new-role row. Changing the held select opened
"Confirm masthead visibility change" ("… The user will be notified of this
change.", "Confirm" / "Cancel"); "Confirm" sent
`PUT users/{id}/masthead/{userUserGroupId}` at once (200 and the masthead
email on OJS; 500 on OMP and OPS, f-omp1). With a new role row filled and
the wizard then left by typing the Users & Roles address, no browser
question came, the Invitations table gained no row, and the member's Edit
page read "Does not appear on the masthead". Sent instead, the invitation
email's "Already assigned roles" read "Your name will not appear in
{journal}'s masthead as a Author." "Cancel" on the confirmation put the
select back to "Appear on the masthead" with no request and no email, and
the Edit page still read "Appear on the masthead" after a reload.
Claim check 2026-12-29 (Rules 13 to 13c; Fields intro): "View more details"
stood on the Edit page and not on the search path. A Reviewer's row (OMP
External Reviewer) read "Does not appear on the masthead" as text before and
after its removal. A removed Author set to "Appear on the masthead" was not
on "Editorial History". On the search path "Remove Role" on a held role
(`endRole` 200, email) and the refusal of the last role did as on the Edit
page, the wizard then left unsent. A role taken again: two rows for it, and
a change on the ended row took the member off "Editorial History" alone.
With a second manager-level role left (OJS, OMP) the removal of one's own
opened no "Error" (f-a29).

<a id="fn-d"></a>
**d** — Statuses: `PKP\invitation\core\enums\InvitationStatus`
(`INITIALIZED`, `PENDING`, `ACCEPTED`, `DECLINED`, `CANCELLED` — no EXPIRED
value; expiry is a timestamp check at read time). Single-live-invitation:
`Invitation::initialize()` deletes competing `INITIALIZED` rows of the same
type/target/journal; `Invitation::invite()` deletes competing `PENDING` rows
(`byNotId`). Replacement live-checked 2026-07-31 (claim check — Invitations table
before/after a second send to
the same address, both emailed links checked; OJS deep, OMP spot-check).

<a id="fn-e"></a>
**e** — Deadline: `Invitation::invite()` →
`setExpiryDate(now + getExpiryDays())`;
`getExpiryDays()` = config `[invitations] expiration_days`
(SET-064; `config.TEMPLATE.inc.php` default 3, same in all three apps) with
code fallback `Invitation::DEFAULT_EXPIRY_DAYS = 3`. Cleanup:
`PKP\task\RemoveExpiredInvitations` (JOB-051, registered daily in
`PKPScheduler`, inherited by all three app schedulers) dispatches
`PKP\jobs\invitations\RemoveExpiredInvitationsJob` (JOB-013) →
`InvitationModel::expired()->delete()` — hard delete; `scopeExpired()` is
`expiry_date < now() OR expiry_date IS NULL`, and `INITIALIZED` drafts always
have a NULL expiry date (finding A2). Lifetime live-checked 2026-07-31 with
`expiration_days = 0`: a just-sent link already rendered the unavailable page
and its row never listed, while a pending control row still did.
Claim check 2026-12-29: the stored deadline was the moment of sending plus
three days, and plus seven with `expiration_days` at 7; Administration ›
"System Information" listed "expiration_days", with nothing to change it.

<a id="fn-f"></a>
**f** — Generic landing: `PKP\pages\invitation\InvitationHandler`
(ROUTE-014, AFFU-206), ops `accept`/`decline`/`confirmDecline`; link shape
`{journal}/invitation/accept?id={id}&key={key}` (built by
`InvitationHandler::getActionUrl()`; key is single-use plaintext in the email,
stored bcrypt-hashed). Lookup `Repo::invitation()->getByIdAndKey()` scopes
status PENDING + not expired, then verifies the key; a correct key on a
non-actionable row renders `invitation/invitationUnavailable.tpl`
(`invitation.unavailable.title`, buttons `user.login`,
`user.login.registerNewAccount`); anything else is a 404. Type dispatch:
`Invitation::getInvitationActionRedirectController()` — the reviewer one-click,
registration-validation and change-email invitation types route to their own
controllers through this same landing. Landing live-probed 2026-07-31: the
unavailable page renders after cancel, decline and expiry; a replaced
invitation's links 404 instead (finding A3).
Claim check 2026-12-29 (Rules 4 to 4b; Cross-feature "Invitation-link
landing"): one character changed, the key cut short, another invitation's
number, an unknown number, a dot or a bracket at the end → 404; the links
that fail: f-a24. Signed in, "Login" on the unavailable page led to the usual
landing page and "Register" to "Registration complete"; with registration
closed "Register" opened the page that says so. The account-validation email
carried one link, the email-change email two. The one-click review link
(OJS, OMP) opened the review again after its first use, and "Invitation
Unavailable" past its deadline. The invitation ending mid-wizard: f-a25.

<a id="fn-g"></a>
**g** — Send wizard: `pages/userInvitation/UserInvitationPage.vue` +
`UserInvitationPageStore.js` (VUE-011), steps from
`PKP\invitation\stepTypes\SendInvitationStep` — `searchUser` (skips API
update), `userDetails`, `sendMail` (Composer: editable subject/body, template
picker via `emailTemplatesApiUrl`, CC/BCC; prefill from the mailable in note
j). API sequence: first advance past details →
`POST invitations/add/userRoleAssignment` + `PUT …/populate`; final submit →
populate + `PUT …/invite`. Back to step 1 resets the payload; Cancel dialog
only when `detectChanges`. Success dialog keys `userInvitation.modal.*`
(message text — finding A5); its "View All Users" button navigates to
`management/settings/access` (Users & Roles) — live-confirmed 2026-07-31 on
all three apps by claim check (an earlier live probe the same day had read
the pre-click wizard anchor, not the post-click page). Claim check
2026-09-27 (Rule 15), all three apps: "Cancel" on "Enter details" opened
the "Cancel Invitation" dialog, "Are you sure want to cancel this
invitation?" with the buttons "Cancel Invite" and "Go Back" (the wording
then; "Are you sure you want to cancel this invitation?" since
pkp/pkp-lib#13497, merged 2026-10-27 as `fff0dbf60d`, read at the merged `stable-3_5_0` tips and, on `main`, at the PR head `ce0cce167a` before its merge, on the three apps), and "Cancel Invite" returned to Users & Roles; leaving the wizard by
opening another address raised no browser question, and the Invitations
table held the same rows afterwards. Drift sweep 2026-10-22, OJS, OMP
and OPS, two runs each: the compose step ("STEP 3 - Modify email shared
with the user", "STEP 3 - Modify email to the user" since pkp/pkp-lib#13497)
showed "Email Templates" › "Find Template" listing one
result, "User Invited to Role Notification" ("Invitation to New Role
Dear {$recipientName}, In..."), and the same one after "Password" was
typed into the finder, on OPS too, whose Manage Emails has no row for
it (f-ops1); picking it opened no dialog and left the Subject "You are invited to new
roles". A template a journal adds to this email was not tried. "Back"
from "Enter details" to "Search User": f-a15.
Claim check 2026-10-23, OJS, OMP and OPS on `main` and OJS on
`stable-3_5_0`, two runs each: leaving "Edit Invitation" by typing
another address, with a Given Name typed and not saved, raised no
question and landed on Users & Roles, the Invitations row unchanged.
Claim check 2026-12-29 (Rules 15, 15a; Fields): "Cancel" on "Search User",
typed in or not, asked nothing; on "Enter details" untouched, the dialog; in
"Edit Invitation" the dialog after a change only; on a member's Edit page
the browser's confirm, changed or not. The browser's Back: first press, the
address lost its `#userDetails` and "Enter details" stayed; second press,
Users & Roles. After a reload of "Enter details" and a new search the list
of steps read "1 Search User" with no tick, and on the compose step the tick
was back. "Find Template" offered the invitation's own template alone, also
after "Password", "Decline" or nonsense. The list of steps: f-a22; an edited
subject: f-a40.

<a id="fn-h"></a>
**h** — `UserInvitationSearchFormStep.vue`: `GET users?searchPhrase=…&status=all`,
match order exact email → exact username → ORCID (orcid.org URI prefix
stripped); found → `userInvitation.search.userFound`, miss →
`userInvitation.search.userNotFound`; empty input → "Provide at least one
search criteria." (`invitation.searchForm.emptyError`). Live-checked
2026-07-31 (claim check): a malformed miss (`notanemail`)
advances to "Enter details" with the typed text discarded — the Email field
arrives empty and errors "This field is required when user id is not
present." on continue. Claim check 2026-09-27, all three apps: on every
new-invitee send the searched address arrived typed into the Email field
of "Enter details", while a miss that is no email address (`nobody<tag>`)
still arrived empty; the miss read "The user does not have a role in this
journal" on OJS, "…in this press" on OMP and "…in this server" on OPS.
Claim check 2026-12-29 (Fields, search row): found were a member's address,
username, bare ORCID iD, ORCID address, and the address with spaces around
it; missed were the address and the username in capitals, a name, and the
address of an account whose role is in another journal. An address with no
dot after the "@" was discarded, and accepted when typed into the Email box.
Enter in the search box left the step as it was. An empty Email box:
"This field is required when user id is not present."; a malformed one:
"This is not a valid email address."

<a id="fn-i"></a>
**i** — `UserInvitationUserGroupsTable.vue` +
`UserInvitationDetailsFormStep.vue`: role select disables held/selected
groups; masthead select (`invitation.masthead.show`/`.hidden`) starts with no
value — inline "This field is required." until picked (claim check
2026-07-31: OJS and OMP) — and is fixed text for reviewer groups, with
no select rendered (claim check 2026-07-31; on-screen text only — the
public masthead page was not probed). Since pkp/pkp-lib#13370's second
part (ui-library#1027, merged 2026-10-23) that text follows
`enableEnrollmentMastheadReviewers`: "Appear on the masthead" when ticked,
"Does not appear on the masthead" when not (the new-context default), and
the whole column goes while `enableEnrollmentMasthead` is off (walked on
OJS, OMP and OPS, `main` and stable-3_5_0, by that PR review);
an added
row's END DATE cell renders "---" with no input (claim check 2026-07-31);
disabled-user warning `userInvitation.user.disable*` (on the search path and,
since pkp/pkp-lib#13313, on the users-grid Edit path, f-a6) and
`isSubmitting` also stuck while `userGroupsToAdd` is empty. Payload contract:
`userGroupsToAdd[]` = `{userGroupId, masthead (required bool), dateStart
(required date), dateEnd (optional)}` (`UserRoleAssignmentInvitePayload` +
rules `AllowedKeysRule`, `UserGroupExistsRule`, `AddUserGroupRule`,
`NoUserGroupChangesRule`). Live probe 2026-07-31: "Add
Another Role" alone enables "Save And Continue" — missing role fields error
inline on continue; disabled-user banner full text "The user is currently
disabled. The user was disabled. You cannot assign them a role while they are
disabled. Please enable the user first to invite them to a role.", with both
buttons disabled (enabled-user control passed). Re-driven 2026-09-18 on OJS,
OMP and OPS (Rule 14; scratch users disabled through the users grid's row
menu "Disable User" › "OK"): searched by email and by username, the step
opens under the heading "The user is currently disabled." with the same
paragraph, no new-role row, "Add Another Role" and "Save And Continue"
disabled; the Edit path shows the same (f-a6); the enabled control gets an
empty new-role row and both buttons active. The current roles' masthead
selects and "Remove Role" stay enabled on both paths (f-a9). Claim check
2026-09-27, all three apps, on a scratch journal with English (primary) and
French (Canada) under "Forms": the send wizard's "Enter details" showed a
"French" button above the name fields; pressed, it added "Given Name in
French" and "Family Name in French", and each name field read "0/2
languages completed", then "1/2 languages completed" once one language was
filled. Sends with the French boxes only, with both languages and with
English only were all delivered (their greetings: note j). Test run
2026-09-30, OPS: the new-role select on "Enter details" offered a newcomer
"Preprint Server manager", "Moderator", "Author", "Reader" and "Editorial
Board Member", and an existing Author the same without "Author"; no
reviewer role, so the fixed-text reviewer case is OJS and OMP only.
Drift sweep 2026-10-22, OJS, OMP and OPS, two runs each on `main` (the
missing Affiliation box also on `stable-3_5_0`): a newcomer's "Enter details" carried the
labels "Email address * Required", "Given Name" and "Family Name" above
the roles table, and no Affiliation label or box; the "Cancel Invite"
confirmation of such an invitation read "Email address: {address} /
Role: {role}, / Status: Invited 2026-10-22 / Affiliation:" with nothing
after "Affiliation:". With Copyeditor (OJS), Author (OMP) or Moderator
(OPS) chosen in row 1, row 2's role select listed that role marked
disabled among the others; a member's held Author role was not listed.
Test runs 2026-10-30, OJS, OMP and OPS (Fields; Settings, "Forms";
scenario 12), on a scratch context with `primaryLocale` `fr_CA` and
English as its second form language, opened under `/en/` with the
screens in English: "Enter details" arrived with "Given Name in English"
and "Family Name in English" shown and the "English" button carrying
`pkpFormLocales__locale--isActive`, before any press; one press hid them
and dropped that class, a second showed them again. On the English
context with French, the French boxes started hidden and "French" showed
them. Claim check 2026-12-29 (Fields; Settings, "Forms"): the French boxes
of an English journal arrived hidden and the English boxes of a French
journal open, with the screens in English and in French alike, so the open
boxes follow the site's primary language (English), not the screens'. A
French journal with French alone under "Forms" had the "English" button and
open English boxes, in both wizards. Only English was tried as the site's
language. Settings › Website › "Appearance" › "Editorial Masthead" on a new
journal had "Present a masthead based on user enrollments" ticked and
"Enable listing of reviewers on the masthead" unticked (OPS has no such
box); with the first unticked the roles table had no masthead column.
Rule 14a: `InvitationController::add()` refuses a disabled account's address
(`userInvitation.user.notActive`),
`UserRoleAssignmentInviteRedirectController::acceptHandle()` shows the page,
and `EmailMustNotExistRule` counts disabled accounts, so an accept request
sent straight to the API answers 422. Driven 2026-12-30 on OJS, OMP and OPS
at the PR head `9e0d3988e9` (pkp/pkp-lib#14148, for pkp/pkp-lib#12765), before its
merge: `shared/playwright/checks/sync/pkp-lib-14148/walk.js` and `table.js`;
the unconfirmed registration on OJS, `notactivated.js`.

<a id="fn-j"></a>
**j** — Mailable `PKP\mail\mailables\UserRoleAssignmentInvitationNotify`
(MAIL-055), template key `USER_ROLE_ASSIGNMENT_INVITATION`, variables
`recipientName`, `inviterName`, `inviterRole`, `rolesAdded` (with dates +
masthead visibility text), `existingRoles`, `acceptUrl`, `declineUrl`; sender
is the inviter. Sent only from `Invitation::invite()`. OPS divergence:
`ops-main/classes/mail/Repository::map()` overrides the base map without
merging and omits this mailable (comment: "OPS uses distinct mailables"),
while OJS/OMP `Repository::map()` merge the base list; the template key is
seeded in the OPS registry all the same, so sending works — finding OPS1.
Chain check: no app subclasses any invitation class; the API shim
`api/v1/invitations/index.php` is byte-identical in all three apps; no
app-name branches exist in shared invitation code. Greeting:
`UserRoleAssignmentInvite::getMailableReceiver($locale)` copies the
payload's `givenName` / `familyName` in `$locale` (the journal's primary
language) onto the recipient since pkp/pkp-lib#13397 (`aa077419e3`,
2026-09-26; issue pkp/pkp-lib#13376; OJS lib/pkp `26ae6431b5`, OMP and OPS
`17a1f01fed`); before it the method tested two properties the class never
had, so every newcomer was greeted by address. Since pkp/pkp-lib#13429
(issue #13376 again; merged 2026-10-02 as `66bafd91d2`; driven at the PR head `ff981864da`, 2026-10-01, before
the merge; amended, driven again at `546f6d67ed` and `0717df15fe`,
2026-10-02) the method copies the names in every language entered, and,
when the recipient has no name in `$locale` nor the site's primary
language, the first language with a given name into `$locale`; the mailable's
`setData()` fills `{$recipientName}` and `{$inviterName}`, HTML-escaped,
through `getLocalizedFullName()`: the full name in `$locale`, falling back
to the site's primary language, then to the first language with a given
name; `{$recipientName}` takes the address when that is empty. The To line
is set by `recipients([$receiver], $locale)` from the same recipient
(finding A10, retired). Claim check 2026-09-27, all three apps,
emails read in the mail catcher: Given "Nova" and Family "Quill" → "Dear
Nova Quill," and "Nova Quill" on the To line; given name only → "Dear
Nova,"; family name only → "Dear Quill,"; no name → "Dear {address}," and
no name on the To line; on an English journal with French under "Forms",
both languages or English only → "Dear Nova Quill,", French only → the
address; an existing member → "Dear Mira Member,". Every fixed line of the
compose step's body reached the sent text. Claim check 2026-09-28, all three
apps, six runs each: a Reader with "Appear on the masthead" invited to
Author read "Already assigned roles" › "Reader" › "Starting from
2026-09-28" › "Your name will appear in the {journal}'s masthead as a
Reader.", then "Newly assigned roles" › "Author" › the same sentence "as a
Author."; a Reader set to "Does not appear on the masthead" read "Your name
will not appear in {journal}'s masthead as a Reader." (finding A11). The
email's languages on a journal whose primary language is not the
sender's: f-a20.
Claim check 2026-12-29 (Actors row 8; Side effects; Settings). Manage
Emails opened for the Site Administrator and the manager on the three apps,
the Production editor and the Editor on OJS and OMP, and was refused to
every other role; on OPS its search found no row. "Already assigned
roles" stood before "Newly assigned roles", the held roles in another order
in the two OMP runs; a role accepted with a start date still ahead was
missing from the first list. A reviewer role had the masthead sentence with
the reviewers' listing ticked and not otherwise; with the masthead not based
on enrollments no role had it. The "From" line: f-a38; an emptied Subject:
f-a34.

<a id="fn-k"></a>
**k** — Accept wizard: `pages/acceptInvitation/AcceptInvitationPage.vue` +
store (VUE-001), mounted by `acceptInvitation.tpl` (AFFU-122) from
`UserRoleAssignmentInviteRedirectController::acceptHandle()`; steps from
`PKP\invitation\stepTypes\AcceptInvitationStep::getSteps()` — ORCID step only
`if (!$user->hasVerifiedOrcid() && OrcidManager::isEnabled($context))`
(shared core `OrcidManager`, identical in all three apps); new-user chain
`verifyOrcid → userCreate → userDetails → userCreateReview`, existing-user
chain `verifyOrcid → userCreateReview`; the review step is present for every
recipient, so the store's empty-step auto-finalize branch is unreachable in
practice — live checks 2026-07-31 found no auto-accept with
ORCID off (its shipped state in the test contexts) or on. Step advance →
`PUT invitations/{id}/key/{key}/refine`;
final → `…/finalize`. Review-step Edit button renders only for new users
(`AcceptInvitationReview.vue`). ORCID buttons: `AcceptInvitationVerifyOrcid.vue`;
the wizard's primary button is hidden on that step. Claim check 2026-09-27,
all three apps: the accept wizard's "Enter details" arrived with Given Name
"Nova" and Family Name "Quill" as the manager had entered them (the
Editorial Board Member invitees' "Hana" and "Ivo" alike); the invitee whose
name was entered in the French boxes only met an empty "Given Name *
Required" under a "French" button, each name field reading "1/2 languages
completed"; with Given Name emptied and no country, "Save and continue"
was refused and the step stayed; the review step's "Edit" reopened the
details and "Save and continue" returned to the review. The "ORCID iD"
line on "Enter details" and the review step: f-a19.
Claim check 2026-12-29 (Rules 5, 7; Fields; Settings, "ORCID"): the
country's box and the review's line read "Country of affiliation". On a
journal with French alone under "Forms", French names typed alone stood in
both languages on the review. With the site's ORCID setting on and the
journal's off a newcomer and a member met "Verify ORCID iD", and with the
site's off they did not (the site's setting written to the database of a
server of its own). A member whose stored iD was not verified met the step,
and after "Skip ORCID verification" the review read the bare iD. A newcomer
who had verified met the step again at the reopened link (the successful
return from ORCID stood in, ORCID being out of the test installs' reach).
"Verify ORCID iD" with ORCID out of reach: `orcid/authorizeOrcid` 500, the
window blank, the wizard unchanged.

<a id="fn-l"></a>
**l** — `UserRoleAssignmentReceiveController::authorize()` calls
`Validation::registerUserSession($user)` for a signed-out existing invitee,
which reads as auto-login — but live probing (2026-07-31, two independent
runs) found the recipient signed out throughout the wizard and
after finalize (finding A4); the wizard simply never asks for credentials.
Signed-in non-invitee → refusal (store dialog keys
`acceptInvitation.authorization.shouldBeAnonymous` / `.message`, action
`user.logOut` — live-confirmed, the Logout button ends the session); new-user
invitations require an anonymous session. Key-based API ops
(`GET/PUT invitations/{id}/key/{key}/…`) are public routes with per-type
authorization. Claim check 2026-09-28, all three apps, six runs each: an
existing Author signed in as themselves opened their own accept link and
met the same single "Review & create account" step as a signed-out one,
with no password prompt; `finalize` answered 200.
Claim check 2026-12-29: a newcomer's link opened while somebody was signed
in was refused with the same window; Escape led to `submissions`, for a
Reader the access-denied page.

<a id="fn-m"></a>
**m** — `UserRoleAssignmentReceiveController::finalize()`: creates the user
(username, names, email, country, affiliation, verified-ORCID data, password)
or backfills ORCID for an existing one; assigns each `userGroupsToAdd` row via
`Repo::userGroup()->assignUserToGroup(...)` with past `dateStart` clamped to
today; marks ACCEPTED. No recipient holds a session after finalize (finding
A4 — live-confirmed on all three apps) and no mail or notification goes to
the inviter (finding A5 — live-confirmed 2026-07-31 with a positive
control); the store's closing dialog
(`acceptInvitation.modal.*`, button "View All Submissions") redirects to the
`submissions` page, which greets the signed-out recipient with the sign-in
form. Claim check 2026-09-28, all three apps, six runs each: after "View
All Submissions" the recipient who had opened the link signed out reached
`login?source=…/submissions`; the one signed in as themselves reached
`dashboard/editorial?currentViewId=assigned-to-me` ("Assigned to me"), the
header holding their username and "Tasks". The closing dialog "You've been
assigned a new role in OJS" (OMP, OPS: the app's acronym) opened within
0.2–1.1 s of every press of "Accept And Continue to OJS" (72 presses,
signed out, signed in as the invitee, and newcomers at 1280 and 380 px wide).
Start dates (Rule 8): the drift sweep of 2026-10-22 and the claim check of
2026-12-29, two runs each on the three apps, read the emails' "Starting from
{date typed}", and after accepting the Current Users row and the Edit page.
A start on 2026-10-01, sent and accepted the same day, became the day of
accepting; so did, on 2026-12-29, one on 2026-10-01 and one on the day of
sending, both on invitations whose stored dates had been moved two days
back. Future dates (2026-12-01, 2027-02-27) stayed as typed. A Reader given
Section editor from 2027-02-27 got the access-denied page at the Dashboard
and was not on the masthead, and on that day (the stored date moved)
reached "Assigned to me" and was listed.
Claim check 2026-12-29: an acceptance by an existing member showed as the
new role in their row under Current Users, and neither it nor a decline
brought the manager an email or a notification. A Reader's landing: f-a26.

<a id="fn-n"></a>
**n** — Decline: `declineInvitation.tpl` (AFFU-123) — POST + CSRF to
`invitation/confirmDecline`; base
`InvitationActionRedirectController::declineHandle()` throws
`GoneHttpException` unless PENDING;
`UserRoleAssignmentInviteRedirectController::confirmDecline()` marks DECLINED
and redirects to `login`. Live probe 2026-07-31: flow verbatim as
specified; after the decline both links render the unavailable page (note f),
not a bare gone response.
Claim check 2026-12-29: signed out, the decline ended on `login`; an Author
signed in as themselves on My Submissions, a Reader on the journal's home
page, with no message in any case; somebody else signed in met "Decline
Invitation" as usual.

<a id="fn-o"></a>
**o** — Validation (`UserRoleAssignmentInvite` rules): `UsernameExistsRule`;
password `Password::min($site->getMinPasswordLength())` — the field's helper
text states the six-character default minimum (live-checked 2026-07-31; one
observation from this check is recorded in the maintainer's private security
file, not here); `EmailMustNotExistRule` at finalize —
`changeInvitationUserIdUsingUserEmail()` first converts an email invitation
into an existing-user invitation when the address has since registered;
privacy consent enforced client-side
(`acceptInvitation.privacyStatement.validation`, which read "…read and agree
privacy statement" until pkp/pkp-lib#13497 for issue pkp/pkp-lib#12874,
merged 2026-10-27 as `fff0dbf60d`; the new text read at the merged `stable-3_5_0` tips and, on `main`, at the PR head `ce0cce167a` before its merge, on the three apps), auto-satisfied for existing
users; `givenName` (primary locale) + `userCountry` required at
finalize/refine; existing-user invitations prohibit personal-detail overrides
(`ProhibitedIncludingNull`). Claim check 2026-10-13, OJS, OMP and OPS
on `main` and `stable-3_5_0`, two runs each: on "Create OJS account" a
username held by a dataset user (`rvaca`), and one a newcomer had taken
a minute before, were refused (`refine` 422) with "There is already an
existing user with the username rvaca. Try another one." under Username
and the step staying; a free one advanced to "Enter details". The same
refusal at the last step is finding A13 (f-a13).
Claim check 2026-12-29 (Fields; Settings): "Pass5" was refused with "The
password must be at least 6 characters." and a six-character one went on.
With the site's minimum saved as 8 the field read "It should be at least 8
characters long …", passwords of five and seven characters were refused with
"The password must be at least 8 characters.", and one of eight went on. A
Username of 33 characters: "This may not be greater than 32 characters."
Empty boxes: f-a35; the consent's link: f-a33, f-a36.

<a id="fn-p"></a>
**p** — Listing: `GET invitations/userRoleAssignment`
(`InvitationController::getMany()`) scoped
`byType → byContextId → stillActive()` (= not expired AND status PENDING —
Eloquent groups the scope's OR internally); 5 rows per page; status cell is
always `userInvitation.status.invited` ("Invited {date}"). Columns: Name
(+ORCID icon), Email, Invitations (the offered roles), Status, Affiliation —
live-confirmed 2026-07-31.

<a id="fn-q"></a>
**q** — Cancel: `PUT invitations/{id}/cancel` → status CANCELLED (allowed only
while PENDING); the row is kept, so old links reach the unavailable page (note
f). Edit: dialog `userInvitation.edit.title`/`.message` → page
`invitation/edit/{id}` (`editHandle`, mode `edit`) — but the wizard store
starts with no invitation id even in edit mode, so the first advance
`POST`s a NEW invitation and `invite()` then deletes the old PENDING row
(note d) — hence the replaced row's hard-404 links (finding A3). Live
2026-07-31 (live probe): cancel and replacement flows verbatim; the
cancel confirmation's confirm button reads "Cancel Invitation" beside the
dismiss button "Cancel". Each pass through the edit wizard mints a fresh
draft (see f-a2). The Edit dialog's sentence read "canceled and, a new one"
until pkp/pkp-lib#13497 (issue pkp/pkp-lib#12874, merged 2026-10-27 as
`fff0dbf60d`; read at the merged `stable-3_5_0` tips and, on `main`, at the PR head `ce0cce167a` before its merge, on the three apps).
Claim check 2026-12-29: the confirmation held no sentence (f-a30); on an
outdated table: f-a31.

<a id="fn-r"></a>
**r** — Removal email "You have been removed from a role"; masthead email
"Your journal masthead visibility has been updated"; the masthead dialog's
copy `user.masthead.update.message` ends "The user will be notified of this
change." (live probe 2026-07-31; both delivered on OJS). The removal
dialog's copy `user.removeRole.message` carries no such sentence: test run
2026-09-13, all three apps, the removal email delivered on each (the
2026-07-31 sentence had been read on the masthead dialog alone).
Masthead template key `USER_ROLE_MASTHEAD_UPDATE` — OMP/OPS seeding gap in
f-omp1. Claim check 2026-09-28 (OJS): a masthead change on a removed
Section editor row sent "Your journal masthead visibility has been updated"
reading "… for the role Section editor (September 28, 2026 – September 28,
2026) … New setting: Does not appear on the masthead" (note c).
Claim check 2026-12-29: a removal on the search path was emailed as on the
Edit page. On a French journal the masthead email (OJS) greeted "Dear Lena
Langue," and read "for the role
`##emailTemplate.variable.userRoleMastheadUpdateNotify.roleNameAndDates.startDate##`"
on a current role's change and "`….value##`" on a removed role's; the
"Retirer le rôle" window reads `##user.removeRole.message##` with French
screens. The removal email's language: f-a32.

<a id="fn-s"></a>
**s** — Scenario seeding: every scenario but 9 gets a scratch context per
test and app from `POST scenarios/context` (`scenarios.md`), its tag
carrying app, scenario and run, every account a `users[]` entry
(`<username>@mail.test`, password the username twice), the Journal Manager
a `manager` role entry. Extra entries: scenario 4's Author (`ex<tag>`, the
username typed on "Search User"), scenario 7's member and bystander and
scenario 11's user an `author` entry each; scenario 3's user
`roles: ['author', 'reader']` (`masthead` omitted, which seeds "Appear on
the masthead"), and its disabled user a second such entry with
`disabled: true`, disabled as the users list's "Disable User" does it;
scenario 8's member `roles: ['author', 'reader', 'externalReviewer']` on
OJS (Reviewer) and OMP (External Reviewer), `['author', 'reader']` on OPS,
which has no reviewer role; scenario 10's context
passes `orcid: {}` (ORCID enabled on the dummy Public Sandbox pair; every
other context omits the key, which leaves ORCID off) and its user an
`author` entry with `orcid` (the sandbox example
`https://sandbox.orcid.org/0000-0002-1825-0097`) and
`orcidIsVerified: true`, the seed that stamps the live permission ORCID's own sign-in would
store, its second user an `author` entry with `orcid`
`https://sandbox.orcid.org/0000-0001-5109-3700` and
`orcidIsVerified: false`, the iD alone, found by typing
`0000-0001-5109-3700`. Invitee addresses are `rcpt<tag>@mail.test`, typed on "Search
User"; the subject marker typed on the compose step is `Invitation<tag>`
(scenario 6's first send `<tag>first`, its second `<tag>second`), and every
mailbox read is Mailpit scoped by the recipient plus that marker
(`pkpMail.find({to, contains})`), the accept and decline links pulled from
the message body; the masthead emails of scenarios 3 and 8 are read on OJS
only (f-omp1). Scenario 3 leaves the wizard by typing the Users & Roles
address, `{journal}/management/settings/access` (note g). Scenario 11's
pending invitation is sent through the wizard by its Journal Manager, as in
scenario 3 without the masthead change, before the user's browser opens the
link; its context omits `orcid`, like every context but scenario 10's.
Scenario 2's account is `acc<tag>` / `Password<tag>`, the refused control
`Pass5` (the OJS and OPS suites read "The password must be at least 6
characters." under Password, the OMP suite the field's error; all three
read `acc<tag>` on the review step). The offered role is one the invitee does not hold: Copyeditor on
OJS, Author or External Reviewer on OMP, Moderator on OPS; scenario 6's
replacement changes the row to a second such role (Author on OJS,
Copyeditor on OMP). Scenario 11 offers Copyeditor on OJS and OMP and
Moderator on OPS, the roles the 2026-09-28 and 2026-09-29 claim checks
offered an existing Author before reading the landings (notes m, u);
scenario 4 offers its Author the same. Scenario 7's newcomer is a
`rcpt<tag>@mail.test` address; its bystander is an Author, whom Escape
leads to My Submissions, since a Reader would meet the access-denied page
(note l). Scenario 1's malformed Email is `notanemail` (note h).
Scenario 9 signs in as the seeded preprint server's
ready Preprint Server Manager (`manager.maya`) and only browses.
Scenario 1's Section Editor is a `sectionEditor` entry (a Moderator on
OPS) and, on OJS and OMP, its Editor an `editor` entry on a context
seeded `roles: {editor: {permitSettings: false}}` (scenarios.md
`roles`); each signs in in a browser context of their own and types
`{journal}/invitation/create/userRoleAssignment` under the scratch
journal's path, and the signed-out read types it in a fresh browser
context (f-a1, note b). The "Invitation Sent" sentence is read with the
app's acronym, {email} the searched `rcpt<tag>@mail.test` (note g).
Scenario 2's taken username is its Journal Manager's `users[]` username;
the "Cancel" from "Enter details" follows the first "Save and continue"
with `acc<tag>`, and the reopened link is the same accept link from the
mail catcher (note u); its "Back" is the wizard's button on "Enter
details", pressed before anything is typed there (f-a18), and its reload
a page reload on the review step's address (note u). Scenario 10's
newcomer reopens the same accept link from the mail catcher after the
cancel, the manager's row read in the manager's own browser context, and
its verified user's review step reads the seeded sandbox iD under "User
Details" (f-a19). Scenario 6's second journal is a second
`POST scenarios/context` whose `users[]` entry names the first context's
Journal Manager with `roles: ['manager']` (scenarios.md `users[]`, an
entry naming an account that already exists) and a new
`author` entry, the user the first journal's search misses (note h); the
address "Edit" opens
is `{journal}/invitation/edit/{id}` (note q), retyped with the second
context's path, then with `99999999` under the first's (note b).
Scenario 12's first context is seeded under `context` with
`primaryLocale: 'fr_CA'`, `supportedLocales: ['en', 'fr_CA']` and
`supportedFormLocales: ['en', 'fr_CA']`, its Journal Manager named in French only by `givenName: {fr_CA: 'Mia'}`
and `familyName: {fr_CA: 'Mgr'}` (the user seeder reads a locale map),
and the second `supportedLocales` and `supportedFormLocales`
`['en', 'fr_CA']` with English primary, its `users[]` entry naming the
same Journal Manager; the manager's screens stay English by opening the
first journal's addresses under `/en/` (a visit to a `/fr_CA/` address
switches the session to French); the site's primary language is English
on the test installs. Its invitees are `rcpt<tag>a@mail.test` (Eva
Anglais, Eve English) and `rcpt<tag>b@mail.test` (Anne Dupont), the names
of f-a10's drives; the "To" line is the name on the message's recipient
header in the mail catcher.

<a id="fn-t"></a>
**t** — The daily cleanup has no screen: no page or API shows when it
runs or what it removed. Claim check 2026-12-29, on servers of their own, the
task `RemoveExpiredInvitations` started from the command line: it removed
every draft, the expired invitation and a declined one past its deadline,
and kept the pending one, whose link still worked; the links of the removed
ones showed "Invitation Unavailable" before it and "404 Not Found" after.

<a id="fn-u"></a>
**u** — Claim check 2026-09-28, all three apps, six runs each, ORCID off
(Rule 17): "Cancel" stood beside the forward button on each of a
newcomer's three steps and on an existing user's review step. On a
newcomer's "Create OJS account" it opened "Cancel Role Invitation
Process?", whose text goes on "If you’re already a user, you’ll be taken
back to the dashboard. If not, you’ll need to access the invitation email
to start the process again."; "Go Back" returned to the step, and "Cancel
Invitation Process" led to `login?source=…/submissions` with no
invitations request made. The Invitations table still held the row, and
the link reopened "Create OJS account". Before that, a username typed there
and left for the journal's About page by address raised no browser
question, and the reopened step's Username was empty. The ORCID step was
not read. Claim check 2026-09-29, all three apps, two runs each, ORCID off:
a scratch Author invited to a further role opened the link once signed out
and once signed in as themselves. On the one "Review & create account"
step, "Cancel" opened the same dialog, "Go Back" left no dialog, and
"Cancel Invitation Process" made no invitations request and raised no
browser question. Signed out, it led to `login?source=…/submissions`, the
sign-in form, still signed out; signing in there reached
`dashboard/mySubmissions?currentViewId=active` ("Active submissions (0)";
tried on five of the six runs, OJS in the second only). Signed in, it led
straight to that address, the header still holding the user's name. Either
way the Invitations row still read "… Invited 2026-09-29", the user's row
listed Author only, and the link reopened the review step with its accept
button. Accepting from it, signed out, showed "You've been assigned a new
role in OJS" (the app's acronym on OMP and OPS); the row left the
Invitations table and the user's row listed Author and the offered role.
Claim check 2026-10-13, OJS, OMP and OPS on `main` and `stable-3_5_0`,
two runs each, default dataset (`rvaca` inviting): the same "Cancel"
on every step, the same dialog and buttons, and the same landings for a
signed-out newcomer, a member signed out and a member signed in. A
newcomer who pressed "Save and continue" on "Create OJS account" and
then "Cancel Invitation Process" on "Enter details" found the chosen
username in the Username box when the link reopened "Create OJS
account"; one typed there and left by address was empty again.
Drift sweep 2026-10-22, OJS, OMP and OPS, two runs each, on a scratch
journal with ORCID enabled: a newcomer's "STEP 1 - Verify ORCID iD"
offered "Verify ORCID iD", "Skip ORCID verification" and "Cancel";
"Cancel" opened "Cancel Role Invitation Process?" with the same text and
the buttons "Cancel Invitation Process" and "Go Back", and "Go Back"
returned to "STEP 1 - Verify ORCID iD". Claim check 2026-11-03, OJS,
OMP and OPS, two runs each, PKP's default test dataset, ORCID on (Public
Sandbox, dummy credentials): "Cancel Invitation Process" pressed on
"STEP 1 - Verify ORCID iD" led a signed-out newcomer and a signed-out
member to `login?source=…/submissions`; the row still read "Invited",
the member's roles were unchanged, and the member's link (no verified
iD) reopened "STEP 1 - Verify ORCID iD"; the newcomer's link was not
reopened after that cancel. The wizard's "Back" button stood on "STEP 2 -
Enter details", a newcomer's "STEP 3 - Review & create account", and,
with ORCID on, "STEP 2 - Create OJS account" and the member's "STEP 2 -
Review & create account"; no "STEP 1" step carried it. The same check, ORCID off (Rules 17, 17a): the reopened "Create
OJS account" after a cancel from "Enter details" read the chosen
username with the Password box empty and the consent unticked (password
length 0, consent false, every run); "Back" from "Enter details" opened
"STEP 1 - Create OJS account" with the username, the 27-character
password and the consent kept (names after "Back": f-a18); a reload of
"Review & create account" opened "STEP 1 - Create OJS account" with the
username, Password empty and consent unticked, and after "Save and
continue" "Enter details" read the values the last save had stored
("Ina", "Nonce", "Typed University", "Canada"). The dialog's apostrophes
are typographic on screen ("you’ll", "you’re"). No browser dialog in any
run; no response of 500 or more.
Claim check 2026-12-29 (Rules 17 to 17b): a Reader's "Cancel Invitation
Process": f-a26. The browser's Back on the accept wizard left the step open
and changed the address's end alone. The list of steps: f-a23.

<a id="fn-a1"></a>
**f-a1** — Role assignment vs screen gate: note b vs note a. The atlas route
row records the same mismatch. Live check 2026-07-31, all three apps:
Author and Reviewer
denied at the wizard address; the section-editor and assistant-level outcomes
are recorded in the maintainer's private security file. OPS has no seeded
reviewer account, so that one cell was untestable. Re-checked 2026-09-17 on
OJS after pkp/pkp-lib#13340; the outcome for the section-editor and assistant
levels is again recorded in the maintainer's private security file.
Fixed upstream by pkp/pkp-lib#13299 (note b). Live-probed 2026-10-02 on
OJS (lib/pkp `ddd8ab243a`), two runs, on two scratch journals and read-only
on the seeded journal's roster: the create and edit addresses opened the
wizard for `admin`, a scratch Journal manager and a scratch Production
editor (the installer's flags), and the create address for `editor.diana`.
Both addresses redirected to
`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`
("The current role does not have access to this operation.") for a scratch
Journal editor with `permitSettings` off, a Section editor, a Funding
coordinator, an Author, a Reviewer and a Reader, and the create address for
`copyeditor.carla`. Retired 2026-10-02. OMP and OPS, whose lib/pkp
pointers took the change later, live-probed 2026-10-06 (lib/pkp
`5a5ab2d6c7`, the same check, one run each; on OPS the levels it has):
the create and edit addresses opened the wizard for `admin`, a scratch
manager and, on OMP, a scratch Production editor, and the create address
for OMP's `editor.diana`; they redirected to the same access-denied page
for OMP's Press editor with `permitSettings` off, every Section editor or
Moderator, Funding coordinator, Author, Reviewer and Reader, and both
rosters' `sectioneditor.ana`, `assistant.rita`, `author.alex` and
`reader.rosa` (OMP's `copyeditor.carla`, `reviewer.julia` too); another
context's invitation id answered "404 Not Found" under the first context's
path.

<a id="fn-a2"></a>
**f-a2** — `scopeExpired()` includes `orWhereNull('expiry_date')` (note e);
`setExpiryDate()` only runs inside `invite()`, so drafts (`INITIALIZED`) always
have NULL expiry and match the delete. Drafts are invisible in the UI (listing
scope, note p), so the loss surfaces only as a failed wizard step. Live:
before pkp/pkp-lib#13127 every edit on the wizard's later steps started a
fresh draft (one edit-mode session left three, live probe 2026-07-31); at
the PR head `47eb5915` (ui-library#989), before its merge, one pass made one
invitation, and a pass that went Back to Search for a newcomer left the
first person's draft behind (all three apps, 2026-10-01,
`checks/sync/ui-library-989/invite-race.js`). Claim check 2026-12-29: after
the cleanup (note t) "Invite user to the role" on the compose step, and "Save
And Continue" on "Enter details" reached by "Back", each opened the "Error"
window, with no email sent.

<a id="fn-a3"></a>
**f-a3** — Replacement path in note q: the old PENDING row is deleted by
`Invitation::invite()`'s `byNotId` cleanup, and `getByIdAndKey()`/the
unavailable-page fallback both need the row to exist (note f) → hard 404.
Cancellation keeps the row → friendly page. Live-confirmed 2026-07-31
(OJS and OPS): raw "404 Not Found", no journal styling.
Claim check 2026-07-31 (OJS deep,
OMP spot-check): a plain re-send to the same address kills the old accept
link the same way — same `byNotId` cleanup, not edit-specific.
Claim check 2026-12-29: with an email change pending, the Profile offered no
box for a second address until its own "Cancel" was pressed, and the first
email's links then showed "Invitation Unavailable". Account validation is
raised once, at registration (code-read).
Issue report: [pkp-e2e#513](https://github.com/pkp/e2e/issues/513) ([docs/issues/U06-A3-replaced-invitation-links-not-found.md](../issues/U06-A3-replaced-invitation-links-not-found.md)).

<a id="fn-a4"></a>
**f-a4** — `finalize()` registers no session (note m) while the store then
redirects to `submissions`; the code's apparent existing-user auto-login
never materializes either (note l). Live-confirmed 2026-07-31 on OJS, OMP and
OPS, on both the accept and decline flows. Claim check 2026-09-28, all
three apps: an existing user who opened the link while signed in as
themselves stays signed in and reaches the Dashboard (note m).
Claim check 2026-12-29: a newcomer invited as a Reader alone, signed in on
that screen, got the access-denied page (f-a26).
Issue report: [pkp-e2e#514](https://github.com/pkp/e2e/issues/514) ([docs/issues/U06-A4-newcomer-not-signed-in-after-accepting.md](../issues/U06-A4-newcomer-not-signed-in-after-accepting.md)).

<a id="fn-a6"></a>
**f-a6** — Users-grid Edit on a disabled member (live probe 2026-07-31): error
toast "The requested resource was not found.", empty roles table, no
disabled-user banner; the banner rendered only on the search path
(`userInvitation.user.disable*`, note i). Enabled-user control passed.
Cause: `PKPUserController::get()` read the user with `Repo::user()->get($userId)`,
which leaves disabled users out, so `GET users/{userId}` answered 404 and the
wizard opened empty. Fixed upstream by pkp/pkp-lib#13313 (lib/pkp
`2ecbd331ee`, 2026-09-15, Touhidur Rahman, "Disable user edit page load
fix"): the controller reads with `get($userId, true)` and
`UserRoleAssignmentInviteResource` passes a `disabled` flag in the invitation
payload, which the details step answers with the banner. The issue, still
open on 2026-09-18, states the intention: "Should not throw an error. I would
also assume that this user is disabled so all fields are disabled meaning
they can't be edited." Verified 2026-09-18 on OJS (ojs `7c8d69af3e` /
lib/pkp `14473fe784`), OMP (`c6a132892`) and OPS (`4bb66b1469`, both lib/pkp
`1bcd4dd55f`), each driven twice as a scratch manager and read once as
`admin`, with the kept check `shared/playwright/checks/sync/pkp-lib-13313/s18a.js`:
Edit on the row of a scratch user disabled through the row menu's "Disable
User" answers `GET users/{userId}` 200 and opens "STEP 1 - Enter details and
invite for roles" filled (email, names, the roles table with the user's
roles) under the banner, no error dialog, "Add Another Role" and "Save And
Continue" disabled, no new-role row; the enabled control opens the same step
with no banner and an active "Add Another Role". The first half of the
intention is met; on the second see [A9](#a9) and its review of 2026-09-18
(the current roles' controls stay active by design). Retired 2026-09-18.

<a id="fn-a7"></a>
**f-a7** — Copy items, all observed on live probes 2026-07-31: "as a
Author" (invitation email; re-read 2026-09-27 on all three apps); "journal masthead"
wording on OMP/OPS masthead dialogs (`user.masthead.update.message`, which
neither app's `locale/en/user.po` overrides; re-read verbatim by the
2026-09-13 OMP and OPS test runs beside the "Press Masthead" / "Server
Masthead" column); search-step grammar "Enter at least
one details…" / "…invite to take a additional roles"; raw locale keys
`##common.help##` and `##userAccess.management.options##` on the management
screens of all three apps (the help icon's raw key fixed 2026-11-10 by
`pkp/ui-library#1046`: it reads "Help"); and (claim check 2026-07-31) the
unavailable-page tail "Please contact the journal manager for further
assistance." unsubstituted on OMP and OPS. Added by the claim check of
2026-09-27, all three apps: the send wizard's "Cancel Invitation" dialog
"Are you sure want to cancel this invitation?" (note g); the list of steps
in the send and accept wizards named "##invitation.wizard.completeSteps##"
in the accessibility tree. Dropped 2026-09-27: the greeting of a new
invitee by address, which pkp/pkp-lib#13397 (`aa077419e3`, 2026-09-26;
issue pkp/pkp-lib#13376) replaced with the name entered (note j); the cases
that fix leaves out are finding A10. Added by the claim check of
2026-09-28, all three apps, runs 3 to 6: on an existing user's one-step
accept page ("Review & create account", ORCID off) the stepper is collapsed
and clipped to 1 px from the moment the page lands; inside it an
`aria-hidden` block holds "1/1 steps" and a toggle button whose text is
the untranslated `{$current}/{$total} steps`. Tab from the top reaches it
fifth (after the two skip links, the journal name and the step button "1
Review & create account"); it has no accessible name, a pointer press at
its place lands on the step content, and Enter on it changed nothing.
Present before and after "Accept And Continue". A newcomer's three-step
wizard (1280 and 380 px) and the send wizard have no such text.
The wording slips were fixed for pkp/pkp-lib#12874 (merged 2026-10-27): the
search step's grammar, "GDPR polices" and the ORCID step's "If you chose to
skip it now" in the apps' own files (pkp/ojs#5923, pkp/omp#2505,
pkp/ops#1446), read corrected at the merged tips on OJS, OMP and OPS; the
cancel question and the given-name help's "tha part" in pkp-lib#13497
(`fff0dbf60d`), read at the merged `stable-3_5_0` tips and, on `main`, at the PR head `ce0cce167a` before its merge, on the three apps. The Users & Roles row button reads "Options" since pkp/ui-library#1065 (for pkp/pkp-lib#13527; U53 A5, retired), driven on OJS `main` at the PR head `1303f65ed3`, before its merge, 2026-11-25. The same pkp-lib change names the list of
steps on both wizards "Complete the steps for this invitation" (the key
`invitation.wizard.completeSteps` had no text in any file before); the
collapsed toggle's hidden text "{$current}/{$total} steps" is left
(pkp-e2e#543). Issue reports, one
per cause: the wording slips (pkp-e2e#540, closed 2026-10-27); "as a Author" ([pkp-e2e#541](https://github.com/pkp/e2e/issues/541), [docs/issues/U06-A7-invitation-email-role-article.md](../issues/U06-A7-invitation-email-role-article.md)); the journal wording on OMP and OPS ([pkp-e2e#542](https://github.com/pkp/e2e/issues/542), [docs/issues/U06-A7-omp-ops-invitation-journal-wording.md](../issues/U06-A7-omp-ops-invitation-journal-wording.md)); the toggle's wrong text, once also the steps list's raw name ([pkp-e2e#543](https://github.com/pkp/e2e/issues/543), [docs/issues/U06-A7-invitation-steps-raw-labels.md](../issues/U06-A7-invitation-steps-raw-labels.md)); the invisible Tab stops ([pkp-e2e#544](https://github.com/pkp/e2e/issues/544), [docs/issues/U06-A7-accept-page-hidden-steps-button.md](../issues/U06-A7-accept-page-hidden-steps-button.md)). The Users & Roles row button's raw name joined pkp-e2e#459 (U53 A5); "##common.help##" was U08 A1's, fixed 2026-11-10 by `pkp/ui-library#1046`.

<a id="fn-a8"></a>
**f-a8** — Every added row in `UserInvitationUserGroupsTable.vue` renders
`#-userGroupId-control`, `#-dateStart-control`, `#-masthead-control` — the
same ids as row 1 (empty `formId` segment in `FieldBase.compileId()`) — so
every `label[for]` resolves to the first row's control; no
`aria-label`/`aria-labelledby` anywhere in the table, and the aria snapshot
shows row 2's combobox/textbox without an accessible name. Observed
2026-07-31 (claim check —
duplicate-id scan + aria snapshot on OJS; shared component, all three apps).
Claim check 2026-12-29: with one, two and three rows the first row's fields
carried their label once, twice and three times.
Issue report: [pkp-e2e#516](https://github.com/pkp/e2e/issues/516) ([docs/issues/U06-A8-invitation-role-rows-unnamed.md](../issues/U06-A8-invitation-role-rows-unnamed.md)).

<a id="fn-a9"></a>
**f-a9** — The payload's `disabled` flag (f-a6) gates the banner
(`UserInvitationDetailsFormStep.vue`), the new-role rows and "Add Another
Role" (`UserInvitationUserGroupsTable.vue`) and the continue button
(`isSubmitting` in `UserInvitationPageStore.js`); the same table's
current-role rows render their masthead `FieldSelect` and "Remove Role"
without reading it. Live 2026-09-18 on OJS, OMP and OPS
(tips and kept check as in f-a6; a scratch user holding Author and Reader,
disabled through the users grid's row menu, opened through Edit): "Remove
Role" on the Reader row opened the usual confirmation and, confirmed,
`PUT users/{userId}/endRole/{userGroupId}` answered 200, the row showing End
Date today and "User Removed From Role"; the disabled user's mailbox then
held "You have been removed from a role" (`USER_ROLE_END`, whose body carries
the "still active" sentence). The masthead select on the Author row opened
"Confirm masthead visibility change"; "Cancel" put the value back; "Confirm"
saved with `PUT users/{userId}/masthead/{userGroupId}` 200 and a second email
on OJS, and answered 500 with OMP1's error dialog on OMP and OPS, no email.
Both enabled controls and the disabling itself brought no email. Claim check
2026-12-29, on the search path: the masthead change and "Remove Role" acted
at once as on the Edit path, each with its email (OMP and OPS: OMP1's error
dialog on the masthead change, the new value kept, no email), and the last
role was refused. Whether the search path showed these controls
enabled before 2026-09-15 was not traced; the Edit path could not reach them
until then (f-a6). Intention: the issue's sentence quoted in f-a6 reads as if every
field were to be inactive; @beaug ruled on 2026-09-18 (Mattermost, the daily
sync's thread) that "Remove Role" and the masthead select are to stay active
for a disabled user, which leaves the email's wording as the open half.

<a id="fn-a10"></a>
**f-a10** — Retired by pkp/pkp-lib#13429 (merged 2026-10-02 as `66bafd91d2`; note j). The issue
(pkp/pkp-lib#13376) asks that a new user be greeted by the name typed, and
by the address only when none is given; its first fix, pkp/pkp-lib#13397
(`aa077419e3`, 2026-09-26), copied the name in the journal's primary
language only and read it in the request's language, which missed a
journal of another primary language than the site's with the manager
working in the site's, and a name only in a second
form language. pkp/pkp-lib#13429, driven before its merge at its first head
`ff981864da` (2026-10-01) and its amended head `546f6d67ed` (2026-10-02),
on OJS, OMP and OPS, with its 3.5 twin #13428 (`6bce4f745b`) on the same
three: at the amended head, the French-primary press with the manager's
screens in English greets "Dear Eva Anglais," (To "Eva Anglais") and reads
"invited by Mia Mgr" (the manager's account named in French only; at the
first head and before it, "invited by  to take on new roles"), and a name
entered only in French on an English journal on an English site greets
"Dear Anne Dupont," with no name on the To line (at the first head, the
address); at the head `0717df15fe` (2026-10-02; 3.5 `a49059461f`), the To
line reads "Anne Dupont" too, every other case as at `546f6d67ed`. Not a regression: before
#13397 every newcomer got the address. Driven 2026-09-27: on
an English journal with French under "Forms", a name in the French boxes
only → "Dear {address}," and no name on the To line (OJS, OMP and OPS). On
an English site, a press whose primary language is French (Canada), with
English and French under "Forms" and names entered in both ("Eve English"
/ "Eva Anglais") → the address while the manager's screens were in English;
the same press, another newcomer named in both, with the session switched
to French before "Invite user to the role" → "Dear Fanny Francais,"; an
English-primary press, English names → "Dear Anna Smith,". Driven on OMP and held on a freshly reset install, with an OJS
control the same; OPS carries the same shared code (no subclass, note j)
and was not driven. The kept check
`shared/playwright/checks/sync/pkp-lib-13376/greeting.js` and the report
`docs/reports/2026-09-27-pkp-lib-13376.md` were deleted at the merge (git
history keeps them).

<a id="fn-a11"></a>
**f-a11** — `UserRoleAssignmentInvitationNotify::getUserUserGroupSection()`
(note j) picks `emails.userRoleAssignmentInvitationNotify.userGroupSectionWillAppear`
or `…WillNotAppear` from the member's own masthead flag on the offered or
held role alone; it never reads the role's own masthead setting ("Consider
role in masthead list"; code-read 2026-09-28, OJS lib/pkp). The install's `registry/userGroups.xml` sets `masthead="true"` only
on the editor, section editor, external reviewer (OJS, OMP) and editorial
board member groups. Claim check 2026-09-28, all three apps, six runs each
(email text in note j): the scratch contexts' "Editorial Masthead" listed
only the section-level role's heading (Section editor, Series editor,
Moderator), never Reader, Author or Copyeditor, before and after the drive,
including after two Authors had accepted Copyeditor with "Appear on the
masthead" on OJS and OMP. An existing Author's email carried the same
sentence for the held Author role.
Claim check 2026-12-29: the roles with "Consider role in masthead list" on a
new context were Editor, Section editor and Editorial Board Member beside
Reviewer (OMP Press editor, Series editor, Editorial Board Member; OPS
Moderator, Editorial Board Member), not the Production editor (OJS, OMP) nor
OJS's Guest editor.
Issue report: [pkp-e2e#517](https://github.com/pkp/e2e/issues/517) ([docs/issues/U06-A11-invitation-promises-masthead-for-unlisted-roles.md](../issues/U06-A11-invitation-promises-masthead-for-unlisted-roles.md)).

<a id="fn-a12"></a>
**f-a12** — `InitializeInvitationUIHandler::create()` answers not-found when
the address has no type or a numeric one; otherwise it passes the word to
`InvitationFactory::createNew()`, which throws a plain `Exception`
("Invitation type '…' not found.") rather than the not-found the handler
uses for the other bad addresses. The same code sits in all three apps'
lib/pkp (OJS `ddd8ab243a`, OMP and OPS `3dc90c81a6`). Live-probed
2026-10-02 on OJS, two runs, as `manager.maya`: `invitation/create/nosuchtype`
on `publicknowledge` answered 500 with an empty page, the server log reading
"Uncaught Exception: Invitation type 'nosuchtype' not found. in
…/lib/pkp/classes/invitation/core/InvitationFactory.php:42";
`invitation/create` with no type answered 404 with "404 Not Found".
Issue report: [pkp-e2e#518](https://github.com/pkp/e2e/issues/518) ([docs/issues/U06-A12-invitation-address-made-up-kind-empty-page.md](../issues/U06-A12-invitation-address-made-up-kind-empty-page.md)).

<a id="fn-a13"></a>
**f-a13** — `UsernameExistsRule` (note o) runs at `PUT
invitations/{id}/key/{key}/refine` and again at `…/finalize`.
`AcceptInvitationPageStore.submit()` reads only `data` from its
`finalize` fetch (`expectValidationError: true`), so the 422's
validation errors never reach `store.errors`; the page's error notice
(`invitation.wizard.errors`, a key with no text yet, pkp/pkp-lib#13497
open) draws only when `store.errors` is non-empty, and the username's
field error belongs to the earlier step. Same code on 3.5. Claim check
2026-10-13, OJS, OMP and OPS on `main` (lib/pkp `f4c2578c94`) and
`stable-3_5_0` (`f4f8fcdbc0`), two runs each, default dataset, invited
by `rvaca`: two signed-out newcomers chose the same free username and
both reached "Review & create account"; the first's accept opened "You've
been assigned a new role in OJS" (the app's acronym on OMP and OPS); the
second's press got `finalize` 422 `{"errors":{"username":["There is
already an existing user with the username …. Try another one."]}}`, and
the page read the same 1.5 s and 5 s later, with no notice, no field
error, no `##…##` text, no dialog and the button visible; a second press
repeated the 422. "Back" twice showed the taken name in the Username box
with no error; a new name there led to `finalize` 200 and the new-role
dialog. Control: a username held by a dataset user (`rvaca`) or taken a
minute earlier by a newcomer was refused at `refine` (422) on "Create
OJS account" with the message under the field. First seen 2026-10-10 on
OJS during the review of pkp/pkp-lib#13497.
Issue report: [pkp-e2e#975](https://github.com/pkp/e2e/issues/975) ([docs/issues/U06-A13-accept-taken-username-nothing-happens.md](../issues/U06-A13-accept-taken-username-nothing-happens.md)).

<a id="fn-a14"></a>
**f-a14** — `PHP Warning: Undefined array key "invitation_id" in
lib/pkp/classes/invitation/models/InvitationModel.php`: the getter of
`InvitationModel::id()` reads `$attributes['invitation_id']` on the
wizard's page load, before the invitation is first saved. Claim check
2026-10-13, OJS, OMP and OPS on `main` (lib/pkp `f4c2578c94`) and
`stable-3_5_0` (`f4f8fcdbc0`), two runs each, the server log marked
around every step: four warnings per page load of `…/invitation/create/userRoleAssignment`,
`…/invitation/edit/{id}` and `…/management/settings/user/{id}`, 20 per
run of five wizard opens; none on the search step, "Save And Continue",
"Invite user to the role", any load or step of the accept page (its
422s included), the decline page or "Confirm Decline Invitation". No
request failed. The `Undefined property …$emailSubject/$emailBody`
warnings first seen beside them on 2026-10-02 did not appear
(pkp/pkp-lib#13216, closed 2026-10-09). Claim check 2026-10-23, OJS,
OMP and OPS on `main` (lib/pkp `1f415a07ca`) and OJS on `stable-3_5_0`
(`5b54f59ed7`), two runs each: the same four per opening of "Invite to
a role" and of "Edit Invitation", none on the search, "Save And
Continue" or "Invite user to the role"; on an invitation sent with no
given name each "Edit Invitation" also wrote f-a17's warning.
Where the warnings are read: the test install's PHP server output,
`apps/<app>/playwright/.server-logs/server-<port>.log` (harness.md
"Server output"; a probe server's is `server-<port>-probe.log`).
Issue report: [pkp-e2e#976](https://github.com/pkp/e2e/issues/976) ([docs/issues/U06-A14-invitation-wizard-logs-php-warnings.md](../issues/U06-A14-invitation-wizard-logs-php-warnings.md)).

<a id="fn-a15"></a>
**f-a15** — Note g: going back to the search step resets the wizard's
payload, while the details form keeps its fields on screen. Drift sweep
2026-10-22, OJS, OMP and OPS, two runs each on `main` and two on
`stable-3_5_0`, as a scratch Journal manager: on "Enter details" for
`first<tag>@mail.test`, Given Name "Fey", Family Name "Firstperson" and
a role row (Copyeditor on OJS, Author on OMP, Moderator on OPS; Start
Date 2026-10-22; "Does not appear on the masthead"); "Back" to "Search
User" showed an empty search box and no dialog; `second<tag>@mail.test`
searched led to "STEP 2 - Enter details and invite for roles" with "The
user does not have a role in this journal" (press, server), "Email
address" holding the second address, Given Name "Fey", Family Name
"Firstperson" and the role row as left. Sent from there ("Invitation
Sent", "{address} has been invited to new role in OJS…", the app's
acronym on OMP and OPS), the Invitations row read
"second<tag>@mail.test Copyeditor Invited 2026-10-22" (Author on OMP,
Moderator on OPS) with an empty Name cell, the email's "To" carried the
address with an empty name, its greeting read "Dear
second<tag>@mail.test,", and its roles read "Newly assigned roles …
Copyeditor … Starting from 2026-10-22 Your name will not appear in
{journal}'s masthead as a Copyeditor." (the row's role on OMP and OPS);
the first address got no email.
On `main`, the same "Back" with the same address searched again brought back
"Fey" and the role row; with a member's address (found: "The user
already exists in the journal", no name boxes) the role row came back on
OJS and OPS, and on OMP, where the member held the row's Author, the
row's role was empty. No response of 500 or more and no page error.
Claim check 2026-12-29, "Edit Invitation", names typed, on to the compose
step, "Back" and sent: an invitation sent with no name went out with none,
one sent with a Given Name alone with the new Given Name and no Family Name,
one sent with both with both as typed.
Issue report: [pkp-e2e#1064](https://github.com/pkp/e2e/issues/1064) ([docs/issues/U06-A15-invitation-back-names-shown-not-sent.md](../issues/U06-A15-invitation-back-names-shown-not-sent.md)).

<a id="fn-a17"></a>
**f-a17** — `PHP Warning: Trying to access array offset on null in
lib/pkp/classes/invitation/invitations/userRoleAssignment/handlers/UserRoleAssignmentInviteUIController.php`:
`UserRoleAssignmentInviteUIController::editHandle()` builds the page's
`pageTitleDescription` from `$invitationPayload->givenName[Locale::getLocale()]`
with no guard, so a null `givenName` warns before the expression falls
back to `inviteeEmail`; the `pageTitle` just above checks `givenName &&
familyName` first. A14's cause (`InvitationModel::id()`, note f-a14) and
its fix (pkp/pkp-lib#13230) do not reach it. Since lib/pkp `8b428c8dee`
("refactor invitation page handler", 2025-04-11), on `stable-3_5_0` as
`92c8eb3bdd` (pkp/pkp-lib#11266), in every 3.5 release (3.5.0-0 to
3.5.0-5). Claim check 2026-10-23, OJS, OMP and OPS on `main` (lib/pkp
`1f415a07ca`) and OJS on `stable-3_5_0` (lib/pkp `5b54f59ed7`), two runs
each, PKP's default test dataset, invitations sent by `rvaca` with one
role row (Copyeditor; Moderator on OPS) and no names, with a Family Name
only ("Onlyfamily"), and with both names ("Ines Both"); "Edit
Invitation" opened twice on each, the server log marked around every
opening: on the first two, one such warning per opening beside A14's
four, the page reading "{address}" and "You are viewing {address}'s user
details"; on the third, A14's four alone, the page reading "Ines Both"
and "You are viewing Ines's user details". No response of 500 or more
and no page error.
Issue report: [pkp-e2e#1072](https://github.com/pkp/e2e/issues/1072) ([docs/issues/U06-A17-invitation-edit-nameless-php-warning.md](../issues/U06-A17-invitation-edit-nameless-php-warning.md)).

<a id="fn-a18"></a>
**f-a18** — ui-library `AcceptInvitationPageStore`: after each `refine`
answered without validation errors, `updateInvitationPayload()` copies
`givenName` and `familyName` from the answer back into the form
(`['givenName', 'familyName'].forEach(… updateAcceptInvitationPayload(field,
data.value[field]))`, commented "Reflect any server-side locale
fallback"), so the "Create OJS account" save after "Back" writes the
invitation's stored names over the unsaved typed ones; `affiliation` and
`userCountry` are not copied. Added by pkp/pkp-lib#12513 (ui-library
`7a8c7866` on `main`, `ac2dabbc` on `stable-3_5_0`, 2026-06-30); the same
code is on `stable-3_5_0`, not driven there. Claim check 2026-11-03, OJS,
OMP and OPS on `main` (ui-library `eb988214`), two runs each, PKP's
default test dataset, scratch journals made by `admin` with ORCID off,
newcomers invited with Given Name "Ina" and Family Name "Nonce":
Family Name "Quilltyped", Affiliation "Typed University" and Country
"Canada" typed, "Back" ("STEP 1 - Create OJS account" with the username,
the password and the consent kept), "Save and continue": "Enter details"
read Given Name "Ina", Family Name "Nonce", "Typed University",
"Canada"; the review step read "Given Name Ina Family Name Nonce
Affiliation Typed University Country of affiliation Canada", and after
the accept Profile › Identity read "Ina" / "Nonce", Contact "Typed
University" / "Canada", the users list "Ina Nonce … Typed University".
Given Name "Givtyped" typed the same way came back as "Ina". The
control, the same names typed with no "Back", reached the review step
and the account as "Givtyped Quilltyped". No notice, no dialog, every
`refine` and `finalize` answered 200, no response of 500 or more and no
page error.
Claim check 2026-12-29: names typed on "Enter details", then "Create OJS
account" and "Enter details" pressed in the list of steps, with no save,
were still there. An invitation holding names in French alone, English ones
typed, "Back" and "Save and continue": the English boxes were empty.
Issue report: [pkp-e2e#1080](https://github.com/pkp/e2e/issues/1080) ([docs/issues/U06-A18-accept-invitation-back-typed-names-replaced.md](../issues/U06-A18-accept-invitation-back-typed-names-replaced.md)).

<a id="fn-a19"></a>
**f-a19** — ui-library `AcceptInvitationUserDetailsForms.vue` and
`AcceptInvitationReview.vue` show `invitation.orcid.acceptInvitation.message`
whenever the payload, or the existing user, holds no ORCID iD, whatever
the journal's ORCID setting; lib/pkp `IdentityForm` sets `orcidEnabled`
only when `OrcidManager::isEnabled()`, and `templates/user/identityForm.tpl`
draws the ORCID field only `{if $orcidEnabled}`. Claim check 2026-11-03,
OJS, OMP and OPS, two runs each, PKP's default test dataset, scratch
journals with ORCID off: a newcomer's "STEP 2 - Enter details" and an
existing user's "STEP 1 - Review & create account" read "ORCID iD" and
"Not verified. You can verify your ORCID iD from your profile section in
OJS." (OMP "in OMP.", OPS "in OPS."); the accepted newcomers' Profile ›
Identity had no "ORCID" on any of 18 reads. With ORCID on, an existing
user who passed "Skip ORCID verification" read the same line on
"Review & create account", and one with a verified iD read
`https://sandbox.orcid.org/0000-0002-1825-0097` there instead.
Claim check 2026-12-29: with ORCID off the line stood on the review and the
Profile had no ORCID, the same.

<a id="fn-a20"></a>
**f-a20** — `UserRoleAssignmentInvitationNotify::setData($locale)` builds each
role's block in `getUserUserGroupSection()` with the role's name
(`getLocalizedData('name', $locale)`) and, in the masthead sentence,
`$context->getName($locale)`, while the section titles
(`emails.userRoleAssignmentInvitationNotify.newlyAssignedRoles`,
`….alreadyAssignedRoles`) and the role block's own text are read with `__()`
and no locale, that is in the sender's interface language, as is the template
body the compose step showed. Live-probed 2026-11-03, OJS, OMP and OPS on
`main`, two runs each, PKP's default test dataset: a scratch context made by
`admin` under Hosted Journals (Presses, Servers) with French (Canada) primary,
a name in each language and English under "Forms", Users & Roles under `/en/`
› "Invite to a role", a new address named Ivo Invitee, one role row (Section
editor; Series editor; Moderator) with "Appear on the masthead". The email
read "Dear Ivo Invitee," "you have been invited by admin admin to take on new
roles at {name} EN", "Newly assigned roles", "1.", "Rédacteur-trice de
rubrique" (OMP "Rédacteur/Rédactrice en chef de la série", OPS
"##default.groups.name.sectionEditor##"), "Starting from 2026-11-03", "Your
name will appear in the {name} FR's masthead as a Rédacteur-trice de
rubrique.", "On accepting the invite, you will be redirected to {name} EN."
and "Kind regards, {name} EN". No response of 500 or more and no page error on
the send. Claim check 2026-12-29: the same, the held roles too in the
journal's language; from French screens on an English journal the role lines
were in French around the English names of the role and the journal, and the
text above and below them in English, whether the empty boxes were sent or
filled with the English text first.

<a id="fn-a21"></a>
**f-a21** — ui-library `AcceptInvitationPageStore.js`: the steps are drawn
at once from the page's own data; `onMounted()` awaits
`receiveInvitation()` (`GET invitations/{id}/key/{key}`) and then calls
`openStep(steps.value[0].id)`, whatever step is open;
`receiveInvitation()` writes the invitation's stored `username` (none yet,
for a newcomer) over the typed one. Claim check 2026-12-23, OJS, OMP and
OPS on `main` (ui-library `2d8999b9`), two runs each, scratch contexts
with ORCID on and off, that request's answer held back by a set time or
the browser's network slowed. "Skip ORCID verification" was pressed in 96
visits (16 per app and run), by newcomers and by an existing user without
an ORCID iD: all 54 presses made before the answer ended on "STEP 1 -
Verify ORCID iD", all 42 made after it stayed on "STEP 2 - Create OJS
account" (OMP "Create OMP account", OPS "Create OPS account") or "STEP 2 -
Review & create account". Counted from the moment the step showed: with
nothing slowed the answer came after 0.1 to 0.6 s and every press fell
after it; held 1.5 s, the answer came after 1.6 to 1.9 s and a press at
1.3 to 1.6 s was undone; with Chrome's "Slow 4G" setting the answer came
after 0.6 to 0.8 s, a press within half a second was undone and one at 1.4
to 1.6 s stayed. Typing, with the answer held 6 s so that it ended before
the answer: Username empty, password and consent kept, on "STEP 1 - Create
OJS account" with ORCID off, and with ORCID on after the second "Skip
ORCID verification". No notice, no dialog, no response of 500 or more and
no page error. Kept script:
`shared/playwright/checks/U60/I3-1223/check.js`, part `orcid`.

<a id="fn-a22"></a>
**f-a22** — `openStep()`, which the list of steps calls, clears nothing,
where `previousStep()` ("Back") resets the wizard's payload (note g). Claim
check 2026-12-29: a member ("Mira Member", Author) found, "Search User" in
the list of steps, an address with no account searched: "The user does not
have a role in this journal" above "Mira", "Member" and the held Author row
with "Remove Role". Sent: "{new address} has been invited to a new role in
OJS…", the new row "Mira Member {member's address}", one email to the
member and none to the new address. After a newcomer, "Lina", typed for the
first address, went out with the second. Control: after "Back" the same
search opened empty boxes.

<a id="fn-a23"></a>
**f-a23** — Claim check 2026-12-29: from the review a newcomer went back to
"Enter details", typed other names and pressed "3 Review & create account"
in the list of steps; the review read the new names, no `refine` was sent,
`finalize` answered 200, and the account, its Profile and the users list had
the earlier names. The same with another Username and Password on "Create
OJS account": the shown pair was refused at sign-in, the saved one worked.


<a id="fn-a24"></a>
**f-a24** — Claim check 2026-12-29, 14 variants with a control: no key, an
empty key, no number, a word as the number, the address cut at or after the
"?", or the "&" as its HTML code → 500 with an empty page, on
`invitation/accept` and, tried without the key, on `invitation/decline`.
Server log: "PHP Fatal error: Uncaught TypeError:
PKP\invitation\repositories\Repository::getByIdAndKey(): Argument #2 ($key)
must be of type string, null given, called in
lib/pkp/pages/invitation/InvitationHandler.php"; without the number,
"Argument #1 ($id)". `InvitationHandler::getInvitationByKey()` turns a
missing value into null before the call, and its own not-found stands after
it.

<a id="fn-a25"></a>
**f-a25** — Claim check 2026-12-29, the invitation cancelled by the manager,
or its stored deadline moved into the past, with the newcomer on "Enter
details": `refine` 401, the "Error" window over "STEP 3 - Review & create
account"; `finalize` 401 at each press, no account. On the review:
`finalize` 401 alone.

<a id="fn-a26"></a>
**f-a26** — Both buttons go to `submissions` (`AcceptInvitationPageStore.js`).
Claim check 2026-12-29: a Reader, whose usual page is the journal's home
page, reached `user/authorizationDenied` after "Cancel Invitation Process",
signed in at once and signed out after the sign-in; so did a Reader-only
newcomer signing in after "View All Submissions", and a Subscription Manager
(OJS). A manager, an Editor, a Section editor, a Layout Editor, a Reviewer
and an Author reached their usual page.

<a id="fn-a27"></a>
**f-a27** — `InvitationController::getMany()` names no order (note p). Claim
check 2026-12-29: six invitations sent one after the other stood "Na, Nc,
Nd, Nb, Ne" on page 1 and "Nf" on page 2 in one OJS run and in another order
in the other. The installs run PostgreSQL.

<a id="fn-a28"></a>
**f-a28** — Claim check 2026-12-29: the row read "Copyeditor Invited {date}"
alone once the link had been opened, also after a reload; the "Cancel
Invitation" window read "Email address:" with nothing after it; "Edit
Invitation" opened headed by the account's name. Script error on
`management/settings/access`: "TypeError: Cannot read properties of null
(reading 'fullName')", also `'email'` and `'affiliation'`
(`UserInvitationManager.vue`).

<a id="fn-a29"></a>
**f-a29** — Claim check 2026-12-29: `endRole` answered 200, then the "Error"
window; the inbox held "You have been removed from a role"; the reloaded
page and the Dashboard went to `user/authorizationDenied`.

<a id="fn-a30"></a>
**f-a30** — ui-library `Dialog.vue` binds
`{...bodyProps, actions, message, onClose}`, so the window's own empty
`message` replaces the one in `bodyProps`
(`invitation.cancelInvite.message`, set in `UserInvitationManagerStore.js`);
since ui-library `d4adfb7a` (pkp/pkp-lib#11290), on `main` only. Claim check
2026-12-29: no such sentence for a newcomer with names, a member or a
nameless row. `stable-3_5_0` shows it, with "null" for each name not
entered, which is what `main` will show once the sentence is back.

<a id="fn-a31"></a>
**f-a31** — Claim check 2026-12-29, the table loaded before the recipient
answered: "Error You are not authorized to access the requested resource.
OK", and `invitation/edit/{id}` "404 Not Found"; the row was gone after a
reload.

<a id="fn-a32"></a>
**f-a32** — `PKPUserController::endRole()` sets no language on its email,
the masthead change sets the journal's primary one; `emails.userRoleEndNotify.*`
is in no `fr_CA` file. Claim check 2026-12-29: a member named "Lena Langue" in French alone on a French journal, English
screens: "Dear ," in the removal email. English journal, French screens:
"your participation in the role of Lecteur-trice", the journal by its French
name.

<a id="fn-a33"></a>
**f-a33** — Claim check 2026-12-29, the statement emptied and saved: the
consent and its link stood on "Create OJS account", and `about/privacy`
answered 404.

<a id="fn-a34"></a>
**f-a34** — Claim check 2026-12-29: Subject emptied, "Invite user to the
role" → "Invitation Sent" and an email with the stored subject. With the
screens in French (Canada), on a French and on an English journal, both
boxes arrived empty, and the unchanged step sent "You are invited to new
roles" with the English text.

<a id="fn-a35"></a>
**f-a35** — Claim check 2026-12-29: the sentences come from the server; with
the consent unticked the page shows the consent's own refusal alone.

<a id="fn-a36"></a>
**f-a36** — Claim check 2026-12-29: the statement opened in the same tab with
no question; the browser's Back showed an empty Password, the consent
unticked, and the Username only where "Save and continue" had stored it.

<a id="fn-a37"></a>
**f-a37** — Claim check 2026-12-29, PostgreSQL: a member's address typed
again with its first letters in capitals left two rows and two `PENDING`
invitations; the later one's link opened the review step.

<a id="fn-a38"></a>
**f-a38** — Claim check 2026-12-29: an invitee named in French alone, on a
French and on an English journal with English screens, had a row with an
empty Name, the email opening with the French name. A manager named in
French alone, sending from English screens: the "From" line had the address
and no name, the text "invited by Mona Manager"; from French screens the
"From" line had the name.

<a id="fn-a39"></a>
**f-a39** — Claim check 2026-12-29, a member with Author and Reader on two
open Edit pages, Reader removed on the first: on the second "Remove Role" on
Reader answered 404, and on Author opened the ordinary confirmation and
answered 200, both rows then reading "User Removed From Role".

<a id="fn-a40"></a>
**f-a40** — Claim check 2026-12-29: after "Back" and forward the Subject read
"You are invited to new roles" again; the Given Name and the role row were
sent. In "Edit Invitation" the names typed came back as f-a15 says.

<a id="fn-omp1"></a>
**f-omp1** — Error observed on OMP and OPS (live probes 2026-07-31, two
independent sessions; re-read word for word by the 2026-09-13 OMP and OPS
test runs: the "Error" dialog with its one "OK" button, the PUT answering
500 on the press, the select holding the new value after OK and after a reload, no
masthead email); OJS control clean, member's email delivered (note r).
Install-seed check 2026-07-31: only OJS's `registry/emailTemplates.xml` seeds
`USER_ROLE_MASTHEAD_UPDATE`; the OMP and OPS registries carry no masthead
template, and the `I11800_AddUserRoleMastheadUpdateEmail` migration adds it
on upgraded installs only — omp_test/ops_test hold 0 such default rows vs 2
in ojs_test, so fresh installs reproduce the error. Crash: the masthead
request answers 500 (`users/{id}/masthead/{userUserGroupId}`). Claim check
2026-09-28, OMP and OPS, six runs each: twice per run, on a removed role's
row changed each way, the same 500 and "Error" dialog, the new value shown
after a reload and no masthead email (note c).
Claim check 2026-09-29, OMP and OPS, two runs each (Rule 13a; OJS the
control): on "Enter details" of "Invite to a role" for an existing Author,
the held Author row's select changed to "Does not appear on the masthead"
and confirmed sent the masthead request, which answered 500 with the same
"Error" dialog; "OK" left "Enter details" with the select on the new value.
With the offered role filled, "Save And Continue", the compose step and
"Invite user to the role" went through to "Invitation Sent", every
invitation request answering 200; the Invitations row read "Invited
2026-09-29", and the invitation email arrived, its "Already assigned roles"
reading "Your name will not appear in {press or server}'s masthead as a
Author.", with no masthead email; the Edit page read "Does not appear on the
masthead". The same send with the held select untouched made no masthead
request and showed no error, its email reading "Your name will appear in the
{press or server}'s masthead as a Author." On OJS the change answered 200
with no dialog, and the masthead email arrived beside the invitation.
Drift sweep 2026-10-22, two runs each: Manage Emails searched for
"masthead" listed "User Role Masthead Visibility Update Notification"
with "Edit" on OMP, whose "Edit" opened no editor and left a spinner on
the page, and on OJS, whose "Edit" opened "Edit Template"; on OPS the
search answered "No items found.".
Issue report: [pkp-e2e#447](https://github.com/pkp/e2e/issues/447) ([docs/issues/U53-A14-masthead-change-error-no-email.md](../issues/U53-A14-masthead-change-error-no-email.md)).

<a id="fn-ops1"></a>
**f-ops1** — Evidence in note j (OPS map override vs seeded template).
Live-confirmed 2026-07-31 (live probes, all three apps): "User Invited
to Role Notification" listed with an Edit button on OJS and OMP; OPS search
and full list answer "No items found."; the OPS invitation email sent and
delivered in the same session.
Issue report: [pkp-e2e#519](https://github.com/pkp/e2e/issues/519) ([docs/issues/U06-OPS1-preprint-emails-list-misses-sent-emails.md](../issues/U06-OPS1-preprint-emails-list-misses-sent-emails.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Users & Roles · Invitations table + "Invite to a role" | Settings → Users & Roles → Users tab | AFFM-099..101 · VUE-052 |
| Send wizard (create) | `{journal}/invitation/create/userRoleAssignment` | ROUTE-013 · VUE-011 · AFFM-118..120 |
| Send wizard (edit pending) | `{journal}/invitation/edit/{invitationId}` | ROUTE-013 · AFFM-100 |
| Send wizard (existing member) | users grid Edit → `{journal}/management/settings/user/{userId}` | ROUTE-017 rider (`editUser` — owned elsewhere) |
| Emailed accept link | `{journal}/invitation/accept?id=…&key=…` | ROUTE-014 · AFFU-206 · AFFU-122, 126..137 · VUE-001 |
| Emailed decline link | `{journal}/invitation/decline?id=…&key=…` → POST `confirmDecline` | ROUTE-014 · AFFU-123 |
| Unavailable-invitation landing | rendered in place of accept/decline | AFFU-124..125 |
| Invitations API | `api/v1/invitations/…` | API-024 |
| Invitation email | mailable key `USER_ROLE_ASSIGNMENT_INVITATION` | MAIL-055 |
| Site config | `[invitations] expiration_days` | SET-064 |
| Cleanup | daily scheduled task + queued job | JOB-051 · JOB-013 |

## Reference — code anchors

- `lib/pkp/classes/invitation/core/Invitation.php` — lifecycle, key, expiry
- `lib/pkp/classes/invitation/invitations/userRoleAssignment/UserRoleAssignmentInvite.php` (+ `payload/`, `rules/`, `handlers/`)
- `lib/pkp/pages/invitation/InvitationHandler.php` · `InitializeInvitationUIHandler.php`
- `lib/pkp/api/v1/invitations/InvitationController.php`
- `lib/pkp/classes/invitation/models/InvitationModel.php` · `repositories/Repository.php`
- `lib/pkp/classes/invitation/stepTypes/SendInvitationStep.php` · `AcceptInvitationStep.php`
- `lib/pkp/classes/mail/mailables/UserRoleAssignmentInvitationNotify.php`
- `lib/pkp/jobs/invitations/RemoveExpiredInvitationsJob.php` · `lib/pkp/classes/task/RemoveExpiredInvitations.php`
- UI library: `src/managers/UserInvitationManager/` · `src/pages/userInvitation/` · `src/pages/acceptInvitation/`
- App divergence: `ops-main/classes/mail/Repository.php` (map override)
