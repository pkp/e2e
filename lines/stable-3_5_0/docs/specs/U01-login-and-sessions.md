---
name: login-and-sessions
status: verified
---

# Login & sessions

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

This spec is about being someone on the site. A visitor signs in with a
username (or email address) and a password, and is taken where their roles
point. Signing out hands the browser back to the public site. A forgotten
password is recovered through an emailed link. An account can be flagged so
that its next sign-in forces a password change. One supervised door exists on
top of the ordinary one: the Site Administrator and a journal's
manager-level roles can **log in as** another user, to see the site exactly
as that user does and act on their behalf.
This spec covers those flows, the session behavior behind them (staying
signed in, expiry), and the screens they run on.

## Actors & permissions

The manager-level roles are Journal Manager, Editor and Production editor
(a preprint server has only its manager); holding one of them in a journal
is what "managing" it means here. A user is "wholly within a manager's
journals" when every role they still hold, anywhere on the site, sits in
journals that manager manages (Rule 14a says where a role that has ended
still counts).
Who can reach the Users & Roles screen itself belongs to the users-management
feature (see *Cross-feature interactions*).

| Action | Who may — and when |
|--------|--------------------|
| **Sign in / sign out** | • Anyone with an enabled account, on any journal's Login page or the site-level one. A disabled account is refused with a message (Rule 2) <sup>a</sup> |
| **Request a password reset** | • Anyone, signed out, through the "Forgot your password?" link on the Login page (Rules 7–8) <sup>e</sup> |
| **Set a new password from the emailed link** | • The holder of the emailed link, while the link is valid (Rules 8–10) <sup>f</sup> |
| **Complete a forced password change** | • The account holder, at their next sign-in, when their account is flagged to require it (Rule 11) <sup>g</sup> |
| **Flag an account for a forced password change** | • Site Administrator: any account of a hosted journal, through "Add User" or "Edit User" in that journal's "Settings wizard" › "Users" (Rule 11a)<br>• Whoever creates a reviewer through "Create New Reviewer" {OJS OMP}: that new account only, flagged automatically (Rule 11a)<br>• Journal Manager: cannot flag an existing account. The journal's own Users & Roles offers no such control, and the wizard's address answers them with the access-denied page ⚠ [A5](#a5) <sup>g</sup> |
| **Impersonate a user (Login As)** | • Site Administrator: any account except their own or another Site Administrator's (Rule 14), though Users & Roles offers the action on the latter ⚠ [A23](#a23)<br>• Journal Manager, Editor and Production editor: accounts wholly within the journals they manage (Rule 14)<br>• Nobody else. No role below manager level is offered the action anywhere. Even the action's address, typed by hand (Rule 14b), answers them with the access-denied page: "The current role does not have access to this operation." (Rule 17) <sup>h</sup> |
| **Return to their own account** | • The impersonator, through "Logout as {username}" in the user menu, on the back office's screens and on the public pages (Rules 13, 13a), or "Logout as {full name}" at the top of the workflow Participants panel (Rule 15) <sup>j</sup> |
| **See the access-denied page** | • Any signed-in user who reaches a screen their role does not allow (Rule 17). A signed-out visitor gets the Login page instead (Rule 4) <sup>l</sup> |

## Fields & validation

**Login page** (title "Login"):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Username or Email" | yes | Either the account's username or its email address |
| "Password" | yes | The typing box stops accepting input at 32 characters, even though passwords may be longer ⚠ [A1](#a1). A "Forgot your password?" link sits under it <sup>a</sup> |
| "Keep me logged in" | no | Ticked, a user who comes back after the idle limit is still signed in, up to 30 days (by default) after the sign-in (Rules 5, 5a). The box is ticked every time the form shows ⚠ [A2](#a2) <sup>c</sup> <sup>td9</sup> |
| Spam check | when configured | Appears only when the installation's configuration turns a check on for the login form. reCAPTCHA shows its widget; left unticked, the sign-in is refused with "You must complete the validation check used to prevent spam submissions." The ALTCHA check is invisible: nothing extra appears and signing in works as usual, but a browser without JavaScript is refused with the same sentence (see *Settings*) <sup>a</sup> |
| "Register" link | — | Shown beside the "Login" button. Gone on a journal's own page when that journal's registration is disabled; the site-level page keeps it (see *Settings*) <sup>a</sup> |

**Lost-password page** (title "Reset Password"; reached via "Forgot your
password?"):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Registered user's email" | yes | Must be an email address. The page instructs "Enter your account email address below and an email will be sent with instructions on how to reset your password." <sup>e</sup> |
| Spam check | when configured | The Login page's invisible ALTCHA check, per configuration. A browser without JavaScript is refused, no email is sent, and the page shows "Unable to complete password reset request because You must complete the validation check used to prevent spam submissions.." ⚠ [A20](#a20) <sup>e</sup> |
| "Register" link | — | Same as the Login page's: gone on a journal's own page when that journal's registration is disabled, kept on the site-level page <sup>a</sup> |

**Set-a-new-password form** (opened by the emailed link; title "Reset
Password"). The browser tab reads "Reset Password | {journal name}". An
empty box answers "This field is required.", nothing is sent and the tab
keeps its name. After a "Save" the site refuses (a password too short, two
different entries), the tab reads only the journal's name and the "Reset
Password" heading is gone ⚠ [A11](#a11). Leaving the page with something
typed and not saved raises the browser's own question about leaving
<sup>f</sup>:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "New password" | yes | At least the site minimum length, stated under the field: "The password must be at least {N} characters." (see *Settings*). A shorter one is refused with that same sentence, under "Errors occurred processing this form:" at the top of the page. Nothing else about it is checked <sup>f</sup> <sup>td2</sup> |
| "Repeat new password" | yes | Must match. Two different entries are refused with "The passwords do not match.", under the same line at the top of the page <sup>f</sup> <sup>td2</sup> |

**Change Password form** (forced at sign-in; title "Change Password"). The
browser tab reads "Change Password | {journal name}" (from the site-level
Login, the site's name stands in for the journal's). An empty box, and
leaving with something typed, answer as on "Reset Password" above. After an
"OK" the site refuses (a password too short, two different entries, a wrong
current password), the tab reads only the journal's name; the "Change
Password" heading stays ⚠ [A11](#a11) <sup>g</sup>:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Login" (username) | yes | Prefilled with the username that just signed in <sup>g</sup> |
| "Current password" | yes | A wrong value errors "The current password you entered was incorrect." <sup>g</sup> |
| "New password" / "Repeat new password" | yes | Site minimum length (see *Settings*); both must match. A password too short and two different entries are refused in the words, and at the place, of "Reset Password" above <sup>g</sup> <sup>td2</sup> |

## Rules & state

1. **One Login page.** Every journal has a Login page, and the site has one
   outside any journal. The site-level page is reached from the "Login" link
   at the top right of the site's own homepage. Both carry the same form. A visitor who is already signed in
   and opens the Login, lost-password, or emailed reset-link address is sent
   to their home (Rule 3) instead of the form. <sup>a</sup>
2. **One generic failure.** A wrong password and a wrong or unknown username
   or email get the same sentence on the same page: "Invalid username/email
   or password. Please try again." An empty required box never reaches the
   site: the browser itself refuses the submission and prompts to fill the
   field in. A disabled account with correct credentials gets a different
   answer: "Your account has been disabled. Please contact the administrator
   for more information." When staff recorded a reason, it reads "Your
   account has been disabled for the following reason: {reason}". With a
   wrong password, a disabled account gets the generic sentence. After a
   refusal, the next correct sign-in in the same browser lands at once
   where Rule 3 says: after a wrong password, after an unknown username,
   and after a disabled account's refusal when another account signs in
   next. <sup>a</sup> <sup>td3</sup>
3. **Landing after sign-in.** An interrupted destination wins (Rule 4).
   Otherwise, a user holding a role beyond Reader **in the journal signed
   into** lands on that journal's Dashboard. A user with no such role there
   (Reader-only, role-less, or holding roles only in other journals) lands
   on the journal home page. An account holding two Reader-level roles and
   nothing else, or only the Subscription Manager role {OJS}, lands on the
   access-denied page instead ([My Submissions
   A7](U22-my-submissions.md#a7)). Signing in at the site-level Login of a
   multi-journal site lands on the site home page whatever the user's roles,
   because the Dashboard landing needs a journal to aim at. <sup>b</sup>
4. **An interrupted visit resumes.** A signed-out visitor who opens a
   private screen's address (a bookmark, an emailed link) gets the plain
   Login page: nothing on it names the destination being held (Rule 4a has
   the one exception). Signing in continues to the address they originally
   asked for, without its "#…" part, so a link to a tab inside a settings
   page opens the page on its first tab. When that address is a screen their
   roles do not allow (a Reader who had opened a journal's settings, say),
   the sign-in lands on the access-denied page instead (Rule 17). The
   Dashboard address that ends at the word "dashboard" (the link in the
   monthly "Outstanding editorial tasks" email), with or without a final
   slash or the language in it, behaves the same: signed out, it opens the
   Login page, and signing in there continues to it (retired [A7](#a7)).
   What it opens depends on the user's role: <sup>b</sup>
   - the manager-level roles, section editors and assistants: the
     Dashboard;
   - a reviewer {OJS OMP}: Review Assignments;
   - an Author: My Submissions;
   - a Reader: the journal home page.
4a. **A sentence above the form, for restricted content** {OJS}. A
   signed-out visitor who presses a galley that needs a subscription gets
   the Login page with a sentence above the form, such as "Subscription
   required to access item. To verify subscription, log in to journal."
   The sentences and when each shows belong to
   [Subscriptions](U51-subscriptions.md), its Rule 12. No other screen
   adds a sentence there, and on a press or a preprint server none does.
   <sup>b</sup>
4b. **Another language after a refused sign-in.** On a Login page that
   holds an address, the visitor can choose another language in the
   Language block, and signing in still continues to that address. After a
   refused sign-in the same choice shows the refusal again and forgets the
   address: the correct sign-in then lands where Rule 3 says
   ⚠ [A21](#a21). <sup>b</sup>
5. **Staying signed in.** Closing the browser does not sign a user out:
   ticked or not, the sign-in survives browser restarts. On an
   installation configured to end sessions at browser close, only a
   ticked sign-in survives one (Rule 5a). Unticked, the session ends
   when its idle lifetime runs out (by default 7 days without a visit;
   see *Settings*). Ticked, a return after that idle limit is signed in
   again, until a window ends that by default lasts 30 days from the
   sign-in (Rule 5a). The window does not end a sign-in that is in use: a
   user who keeps visiting within the idle limit stays signed in past it,
   and a return shortly before its end lasts one more idle limit.
   <sup>c</sup> <sup>td9</sup>
5a. **Back after the session ended, still signed in.** A user who signed in
   with "Keep me logged in" ticked and comes back after the idle limit, or
   reopens the browser on an installation that ends sessions at browser
   close, is signed in on every page they open or reload (retired
   [A14](#a14) and [A8](#a8)). The Dashboard, "Edit Profile" and, for a
   Journal Manager, Settings › Users & Roles open; the journal's public
   header shows their username, not "Register" and "Login"; the Login page
   sends them home (Rule 1); and "Login As" works (Rule 14). Unticked, that
   return shows the Login page. The ticked return has one exception: on a
   Settings › Users & Roles or Dashboard tab left open from before the idle
   limit, a search typed there opens a window headed "Error" reading "You
   are not authorized to access the requested resource." with "OK", although
   the user is still signed in. A reload opens the page signed in, and the
   search then works ⚠ [A16](#a16). A return does not restart the window: it
   ends 30 days (by default) after the sign-in, or after the last password
   change made in that browser under "Edit Profile"; an email change does
   not move it. Each change that follows is made while still signed in,
   before the session ends; its effect shows when the user comes back after
   it has ended. "Logout" in this browser or another (Rule 6), a password
   change in another browser, or disabling the account ends the sign-in: the
   return shows the Login page. Saving an email change or changing one's own
   password under "Edit Profile" keeps that browser signed in; the other
   browser of that password change gets the Login page. <sup>c</sup>
6. **Signing out.** "Logout" is in the user menu: under the initials
   button in the editorial header, and under the signed-in username at
   the top right of the public header
   ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md),
   its Rule 18). Both sign out the same way.
   Signing out returns the browser to the Login page and ends only this
   browser's session. The same account signed in elsewhere stays signed in
   until that browser's idle limit. Its "Keep me logged in" no longer
   brings it back: a return after the limit shows the Login page.
   The login form then arrives with the just-departed user's email address
   prefilled in "Username or Email". It is the email even when the sign-in
   had used the username. While impersonating, neither menu offers a plain
   "Logout". The only exit is "Logout as {username}" (Rule 15). Each
   sign-out also writes a PHP deprecation notice to the server's error
   log ⚠ [A18](#a18). <sup>d</sup>
7. **Requesting a reset.** Submitting the lost-password form answers "A
   confirmation has been sent to your email address if a matching account was
   found. Please follow the instructions in the email to reset your
   password." with a "Login" link back. An email actually goes out when the
   address belongs to an account. <sup>e</sup>
8. **The reset email** carries one link. The link expires on a clock (2 hours
   on a default install; see *Settings*). It also dies early if the account's
   password changes or the account signs in, so in effect it is single-use.
   <sup>e</sup> <sup>f</sup>
9. **Setting the new password.** A valid link opens the set-a-new-password
   form (Fields above). Saving answers "Password has been updated
   successfully. Please login with updated password." with a "Login" link.
   The user is **not** signed in by resetting, and every other signed-in
   session of that account ends at that moment. Resetting this way also
   satisfies a required password change (Rule 11): the next sign-in goes
   straight in, with no "Change Password". <sup>f</sup>
10. **A dead link explains itself.** An expired or altered link shows "Sorry,
    the link you clicked on has expired or is not valid. Please try resetting
    your password again." with a "Reset Password" link back to the
    lost-password page. A link whose username no longer exists lands on the
    lost-password page directly. <sup>f</sup>
11. **Forced password change.** An account flagged to require a password
    change signs in only through the "Change Password" form. Correct
    credentials divert there instead of landing anywhere, on a journal's
    Login page and on the site-level one alike.
    The page explains "You must choose a new password before you can log in
    to this site…". Completing the form signs the user in and lands them
    where a sign-in from that Login page, opened directly, would (Rule 3):
    a reviewer, for instance, on the Dashboard's "Action Required by me"
    view; anyone at the site-level Login of a multi-journal site, on the
    site home page. A page the visitor had asked for before signing in
    (Rule 4) is forgotten, and so is a ticked "Keep me logged in": the
    user is then signed in as if the box had been left unticked
    ⚠ [A22](#a22). Their other sessions end at that moment; flagging the
    account alone leaves them signed in. <sup>g</sup>
11a. **Where the flag is set.** Administration › Hosted Journals, a
    journal's row, the arrow at its start, "Settings wizard", then the tab
    "Users" holds an older users list. Its "Add User" and "Edit User"
    windows carry the box "Change Password" ("User must change password on
    next log in."), and saving with it ticked flags the account; the windows
    belong to [Users management](U53-users-management.md). On "Add User" the
    box opens ticked; unticked before saving, the new account's first
    sign-in goes straight in. On "Edit User" the box always opens unticked,
    flagged account or not, and saving it unticked clears the flag ⚠
    [A10](#a10). The review stage's "Create New Reviewer" {OJS OMP} flags
    the account it creates and emails it a generated password. With "Do not
    send email to Reviewer." ticked, the account is flagged all the same and
    no email goes out. That form belongs to the reviewer-assignment feature.
    The page a row's "Edit" opens on a journal's Settings › Users & Roles
    has no password control [A5](#a5). <sup>g</sup>
12. **Impersonation is total while it lasts.** After Login As, the browser
    session **is** the target user: their dashboard, their submissions, their
    name on everything done, a submission's activity log excepted (*Side
    effects*). The action sits behind a confirmation dialog
    reading "Log in as this user? All actions you perform will be attributed
    to this user." (OK / Cancel). Used on the workflow's Participants
    panel, it lands on the same submission as that user sees it: an Author
    in My Submissions, an editor in their own view. Used anywhere else, it
    lands on that user's home (Rule 3). <sup>h</sup> <sup>i</sup>
    <sup>td4</sup> <sup>td5</sup>
13. **While impersonating, the screen says so.** On the back office's
    screens the top bar shows the impersonator's own initials, muted, with
    the target's initials overlaid in a warning color. The user menu adds
    "You are currently logged in as {username}" with a "Logout as
    {username}" link, and shows the same link a second time after "Edit
    Profile", where "Logout" stood. On a submission's workflow screen that
    shows the Participants panel, the panel's first entry is a "Logout as
    {full name}" button. Both labels name the **impersonated** account, the
    user being worn, not the one who will be restored. An impersonated
    Author's view of a submission has no Participants panel, so there the
    user menu is the only exit. <sup>j</sup>
13a. **On the public pages it says less.** An impersonated Reader lands on
    the journal's public pages. Their header shows only the impersonated
    username, and the menu under it reads "Dashboard", "View Profile" and
    "Logout as {username}", with no "You are currently logged in as". It is
    the same for an account with no current role, which lands on the journal
    home page, and for a Subscription Manager {OJS}, who lands on the
    access-denied page (Rule 3). <sup>j</sup>
14. <a id="who-may-impersonate"></a> **Who may impersonate whom.** A Site
    Administrator may impersonate anyone except themselves and other Site
    Administrators. A Journal Manager, Editor or Production editor may
    impersonate a user wholly within the journals they manage (the terms
    are defined above the Actors table). A user who also holds roles in a
    journal the manager does not manage is out of reach. "Login As" is in
    the row menu of these lists, never on the current user's own row:
    <sup>h</sup> <sup>i</sup>
    - Settings › Users & Roles;
    - the workflow's Participants panel;
    - the Reviewers table {OJS OMP};
    - for the Site Administrator, the older users list of Rule 11a, in a
      journal's "Settings wizard" › "Users" (the arrow at the start of a
      row, then "Login As").

    It works on a disabled account too, which could not sign in itself, and
    on one with no current role. An account flagged for a password change
    opens on its home page, without the "Change Password" page.
14a. **Where the offer and the reach disagree.** Two rows offer "Login As"
    on an account that is out of reach; "OK" in the dialog then opens the
    error page of Rule 14b, and the user stays signed in as themselves
    ⚠ [A23](#a23): <sup>h</sup>
    - on Users & Roles, a Site Administrator is offered it on another Site
      Administrator's row (the "Settings wizard" › "Users" list leaves it
      out there);
    - on Users & Roles and in the Participants panel, a manager whose
      manager role in another journal has ended is offered it on people
      active in that journal.

    The reverse: when a person's role in a journal the manager does not
    manage has ended, Users & Roles and the Participants panel still leave
    the action out, while the Reviewers table {OJS OMP} offers it and it
    works ⚠ [A24](#a24). A role that has ended in the manager's own journal
    hides nothing.
14b. **The action's address, for an out-of-reach user.** The address can be
    built by hand: open "Edit" on the person's row in Users & Roles, which
    is there on rows without "Login As" too, take the number its address
    ends in, and open `{journal address}/login/signInAsUser/{number}`.
    Opened for an out-of-reach user, it shows an error page, "Sorry, you do
    not have administrative rights over this user…", listing the possible
    causes, with a link back to the users list. <sup>h</sup>
15. **Returning.** "Logout as", the user menu's "Logout as {username}" or
    the Participants panel's "Logout as {full name}", restores the original
    account without asking for credentials. Pressed on a workflow screen,
    either control lands on that submission. Pressed anywhere else, it lands
    on the original account's own Dashboard: on My Submissions, the profile,
    the submission wizard, the journal's home page, a site-level page, and
    the reviewer's own review page {OJS OMP}, even when "Login As" was used
    from that submission's Reviewers table. A Site Administrator who used
    "Login As" from the "Settings wizard" › "Users" list lands on that
    journal's Dashboard, not back in Administration, which answers with the
    access-denied page while the impersonation lasts. <sup>td5</sup> Opened
    signed out, the address behind "Logout as" shows the Login page (retired
    [A7](#a7)). Typing the plain sign-out address instead ends everything:
    the browser is signed out of both identities and lands on the Login
    page, not back in the original account. That address must be captured
    before impersonating, by copying the link behind the user menu's
    "Logout" entry, because the menu no longer offers it afterwards. No
    deeper nesting is supported, yet the Users & Roles list, the workflow's
    Participants panel and the Reviewers table {OJS OMP} still offer Login
    As while an impersonation is already active. To see this, impersonate a
    user who can themselves open one of those screens, a Journal Manager,
    say. Using it starts a second impersonation that replaces the first ⚠
    [A4](#a4). <sup>i</sup> <sup>j</sup>
15a. **A sign-in that re-saves the account's password ends an impersonation
    of it.** At sign-in the application re-saves a password stored in an
    older form: an account created by an earlier version or imported, or
    one the test tooling created, until its first sign-in. A Journal
    Manager has used "Login As" on such an Author. The Author then signs
    in, in another browser. The manager's next page is the Login page: the
    impersonation is over and the manager's own sign-in with it, where
    "Logout as" should have led back ⚠ [A15](#a15). An Author whose
    password is already in the current form (one who has signed in since)
    can sign in elsewhere without ending the impersonation. <sup>j</sup>
16. **Administration asks for no second password.** A signed-in Site
    Administrator opens Administration and every screen under it at once.
    No setting makes it ask for the password again. Every other role is
    turned away by the access-denied page (Rule 17). Administration opens
    at the site's own address only: typed under a journal's address, it
    answers even the Site Administrator with "Access denied."
    <sup>k</sup> <sup>td1</sup>
17. **Access denied, signed in.** A signed-in user who reaches a screen their
    role does not allow is shown a message page stating the denial. The exact
    sentence varies with the screen; most commonly it is "The current role
    does not have access to this operation." Nothing of the refused screen
    renders. The page around the sentence belongs to
    [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)
    (its Rule 26a): its heading is empty, its breadcrumb ends "Home /", and
    its browser tab names the journal but not the page, and is empty on
    the site's own pages
    ⚠ [→ Navigation menus & site chrome A3](U08-navigation-menus-and-site-chrome.md#a3).
    Signed out, the same address shows the Login page instead (Rule 4).
    <sup>l</sup> <sup>td6</sup>
18. **Sessions end from the outside too.** The Site Administrator can expire
    every session at once with the "Expire User Sessions" tool (see *System
    administration*). The installation can be configured to end a session
    whose network address changes mid-visit (on by default): the next page
    opened or reloaded then lands on the Login page, "Keep me logged in"
    ticked or not. A search on a page already open does not
    ⚠ [A16](#a16): <sup>m</sup>
    - after the idle limit of a sign-in made with "Keep me logged in"
      unticked (Rule 5), "Expire User Sessions" or the browser's cookies
      for the site cleared, it is refused with a message that does not say
      the user is signed out;
    - after a change of network address, or a password change in another
      browser, the first search brings no result and no message (on the
      Dashboard, after a change of address, the message comes at once); the
      second is refused with that message;
    - after the idle limit of a ticked sign-in, a search on a Users & Roles
      or Dashboard tab left open is refused too, though the user is still
      signed in (Rule 5a).

## Side effects

- **On a reset request**: one email, "Password Reset Confirmation", goes to
  the matching account, sent from the site's contact address, containing the
  single reset link (Rule 8). No other flow in this spec sends mail, apart
  from "Create New Reviewer" {OJS OMP} (Rule 11a), whose email is
  "Registration as Reviewer with {journal name}". The reset email's first
  sentence names the site by its "Site Name", whichever journal the request
  came from: "We have received a request to reset your password for the
  {site name} web site." A fresh installation has no Site Name ([Site
  settings A1](U60-site-settings.md#a1)), so there it reads "…for the web
  site." (French "…pour le site Web ."). While the site has no Site Name,
  each request that sends this email also writes two PHP deprecation notices
  about the empty name to the server's error log ⚠ [A19](#a19). <sup>e</sup>
  <sup>td7</sup>
- **On every sign-in**: the account's last-login date is recorded, but the
  Users & Roles screen does not show it: its "Current Users" table has the
  columns "Name", "Email", "Roles", "Start Date", "Affiliation" and "More
  Actions" ("Start Date" is the role's start), and a row's "Edit" page shows
  each role's start and end dates only ⚠ [A9](#a9). Completing a forced
  change or an emailed reset also ends the account's other sessions
  (Rules 9, 11). The application keeps no log of sign-ins and sign-outs.
  <sup>b</sup> <sup>f</sup> <sup>td8</sup>
- **On impersonation**: everything done while impersonating is recorded as
  the impersonated user. Submissions, decisions and emails all carry the
  target's name, as the confirmation dialog warns (Rule 12). A
  submission's "Activity Log" is the exception: an entry made while
  impersonating shows the impersonator's name under "User". What it says of
  the account they were using depends on the entry: <sup>td4</sup>
  - a decision names it: "{editor's name} declined this submission.";
  - a file's details name it: "The metadata for file "article.pdf" was
    edited by {username}.";
  - the decision's email shows the impersonated editor, not the
    impersonator, under "User";
  - submitting, saving metadata, uploading a file and posting a note leave
    it out. The note itself, on the "Notes" tab, stands under the
    impersonated name.

  The log screen itself belongs to the *Submission activity log & notes*
  feature.

## Settings that modify behavior

- **Minimum password length.** "Minimum password length (characters)", on
  Administration › "Site Settings" › "Site Setup" › "Settings", 6 on a
  fresh installation, is the shortest password the "Reset Password" and
  "Change Password" pages accept, and the number both print under "New
  password". The "Settings" tab is missing while the site hosts exactly
  one journal, so the number cannot be changed there. The screen belongs to
  [Site settings](U60-site-settings.md). <sup>n</sup> <sup>td2</sup>
- **Configuration file, security section.** For the system administrator,
  with no screen: the reset-link lifetime (`reset_seconds`, default 2
  hours); the "Keep me logged in" window (`remember_me_lifetime` days,
  default 30, counted as Rule 5a says); end-session-on-browser-close
  (`session_expire_on_close`); end-session-on-address-change
  (`session_check_ip`, default on); forcing https for login or the whole
  site (`force_login_ssl`, `force_ssl`; next bullet); and the salt behind
  reset links, a secret value that makes the links unforgeable. The same
  section's Plugin Gallery address and allowed-HTML keys serve other
  features (see *Cross-feature interactions*). <sup>m</sup>
- **https forced.** With `force_login_ssl` on, the Login and "Register"
  pages open over https and the journal's home page stays on http. Signing
  in returns the user to http, unless it goes on to a held page (Rule 4),
  which stays on https. With `force_ssl` on, every page opened over http
  moves to https, and a link that still begins with http loses its meaning
  on the way: a valid password-reset link opens as expired, and a search
  link searches for the wrong words ⚠ [A25](#a25). <sup>m</sup>
- **Idle session lifetime.** `session_lifetime` (days, default 7) in the
  configuration file's `[general]` section. <sup>m</sup>
- **Spam checks on login and lost-password.** The configuration file's
  captcha section decides whether the login form carries reCAPTCHA or the
  invisible ALTCHA check (`captcha_on_login` / `altcha_on_login`), and
  whether the lost-password form carries the ALTCHA check
  (`altcha_on_lost_password`). The captcha configuration's home is the
  [Registration & account validation](U02-registration-and-account-validation.md#spam-checks) feature. <sup>a</sup>
- **User registration disabled.** The journal setting that closes
  registration also removes the Register links from that journal's Login
  page, lost-password page and page header. The site-level Login and
  lost-password pages keep theirs. A directly-typed register address then
  answers "This journal is currently not accepting user registrations." The
  setting itself belongs to the *Roles configuration* feature. <sup>a</sup>

## Cross-feature interactions

- **Registration.** The Login page's "Register" link enters the registration
  flow, and the captcha configuration lives there (see
  [Registration & account validation](U02-registration-and-account-validation.md)).
- **User profile.** A signed-in user changes their own password on the
  profile's Password tab (see *User profile*). This spec covers only the
  flows that block sign-in: the forced change and the emailed reset.
- **Users management.** Disabling accounts (with the reason Rule 2 shows),
  the Users & Roles screen, where Login As is most prominently offered, and
  the Site Administrator's older users list, whose "Add User" and "Edit
  User" windows carry the forced-change box (Rule 11a), belong to
  [Users management](U53-users-management.md). This spec covers the Login
  As action itself on every screen that offers it, and what the flag does.
- **Stage participants / Reviewer assignment.** The Participants panel and
  the Reviewers table belong to their own features. This spec covers only
  their "Login As" / "Logout as" entries. The "Create New Reviewer" form that
  flags its new account for a password change (Rule 11a) belongs to the
  reviewer-assignment feature.
- **System administration.** The Administration area and its "Expire User
  Sessions" tool belong to *System administration & jobs*.
- **Site settings.** The form that sets the minimum password length belongs
  to *Site settings*. This spec covers its effect on these screens.
- **Invitations & one-click links.** Opened signed out, a role invitation
  shows its own steps, and a reviewer's one-click link {OJS OMP} signs the
  reviewer in and opens the review; neither goes through the Login page.
  They belong to [user invitations](U06-user-invitations.md) and the
  future *Reviewer's review* spec.
- **Plugins management.** The configuration file's security section also
  carries the address of the Plugin Gallery's list, used by *Plugins
  management*.

## Canonical scenarios

Scenarios 1 to 3, 7, 8 and 10 use ready accounts on the seeded journal (1
and 10 on a site that also hosts a scratch journal, 8 on a scratch
submission); scenarios 4 to 6, 9 and 11 to 13 act on throwaway accounts of
a scratch journal, because each changes a password, disables an account or
ends its sign-ins. The accounts, their passwords and the tooling recipe are
in the footnote. <sup>s</sup>

1. **Sign in and land on the Dashboard**

   Given: Editor, signed out, on the Login page of a journal whose site
   also hosts a second journal; a Reader's account ready. <sup>s</sup>

   - **An empty box**: type the Editor's username in "Username or Email",
     leave "Password" empty and press "Login": the browser itself refuses
     the submission and prompts to fill the field in; nothing reaches the
     site (Rule 2).
   - **A wrong password**: type not-the-password in "Password" and press
     "Login": the page answers "Invalid username/email or password. Please
     try again." and keeps the username filled in.
   - **The correct password**: untick "Keep me logged in", type the
     correct password and press "Login": the browser lands on the
     Dashboard.
   - **The Login page while signed in**: open the Login page's address
     again: the Dashboard shows instead of the form (Rule 1).
   - **A browser restart**: close the browser and open it again on the
     Dashboard address: the Dashboard shows, still signed in, the box
     having been unticked (Rule 5).
   - **The Editor's row on Users & Roles**: Journal Manager: on Settings ›
     Users & Roles, search for the Editor by name: the "Current Users"
     table lists the Editor's row, its "Roles" cell naming the Editor's
     role, under the columns "Name", "Email", "Roles", "Start Date",
     "Affiliation" and "More Actions"; none of them is a last-login date
     [A9](#a9) (Side effects).
   - **The site-level Login page**: Editor: sign out, open the site's own
     homepage and press "Login" at its top right: the same form; sign in:
     the browser lands on the site home page, not the Dashboard (Rule 3).
   - **Control**: sign out, open the journal's Login page and sign in as
     the Reader: the browser lands on the journal home page, not the
     Dashboard (Rule 3).

2. **Sign out**

   Given: any signed-in user, on the Dashboard, the same account also
   signed in in a second browser; a Reader signed in in a third browser,
   on the journal home page. <sup>s</sup>

   - **"Logout"**: open the top-right user menu (the initials button) and
     press "Logout": the browser returns to the Login page, signed out,
     and the "Username or Email" box already holds the departed account's
     email address.
   - **The second browser**: in the second browser, open the Dashboard:
     it shows, the account still signed in there; signing out ended only
     the first browser's session (Rule 6).
   - **The public header's "Logout", a Reader**: in the third browser,
     open the user menu under the Reader's username at the top right of
     the public header and press "Logout": the browser returns to the
     Login page, signed out, and "Username or Email" already holds the
     Reader's email address; both menus sign out the same way (Rule 6).
   - **Control**: in the first browser, opening the Dashboard's address
     now shows the Login page, not the Dashboard.

3. **A bookmarked private page waits for sign-in**

   Given: Editor, signed out, with a submission's workflow address and
   the address behind "Logout as" (the user menu's exit while
   impersonating, Rule 15) at hand; an Author's, a Reader's, a Journal
   Manager's and a Reviewer's {OJS OMP} account ready. <sup>s</sup>

   - **The bookmarked address**: paste the submission's workflow address
     into the browser: the Login page appears instead of the submission.
   - **Signing in**: sign in: the browser continues straight to the
     submission that was asked for, not to the Dashboard.
   - **The Dashboard address**: press "Logout" in the user menu, then
     open the journal's Dashboard address that ends at the word
     "dashboard", the link in the monthly "Outstanding editorial tasks"
     email: the Login page appears; sign in there: the browser lands on
     the Dashboard (Rule 4).
   - **The same address, other roles**: press "Logout" in the user menu,
     open that Dashboard address again and sign in as the Author: My
     Submissions opens. Do the same as the Reviewer {OJS OMP}: Review
     Assignments opens. Do the same as the Reader: the journal home page
     opens (Rule 4).
   - **The address of a tab inside a settings page**: press "Logout" in
     the user menu and open
     `{journal address}/management/settings/website#setup/privacy`, the
     address of a tab under "Setup" on Settings › Website: the Login page
     appears; sign in as the Journal Manager: Settings › Website opens on
     its first tab, not on "Setup" (Rule 4).
   - **The address behind "Logout as"**: press "Logout" in the user menu
     and open the address behind "Logout as": the Login page shows
     (Rule 15).
   - **Control**: the Login page the submission's address brought up was
     the plain form: nothing on it named the submission being held
     (Rule 4).

4. **Recover a forgotten password**

   Given: Author, signed out, on a scratch journal, the same account also
   signed in in a second browser; that journal's Login As address for a
   Reader at hand (Rule 14b). <sup>s</sup>

   - **An address no account holds**: press "Forgot your password?" on the
     Login page, type nobody@mail.test in "Registered user's email" and
     submit: the page answers "A confirmation has been sent to your email
     address if a matching account was found. Please follow the
     instructions in the email to reset your password." with a "Login"
     link back.
   - **The account's address**: press "Login", then "Forgot your
     password?" again, type the account's email address and submit: the
     same answer; the email "Password Reset Confirmation" arrives in the
     account's mailbox, sent from the site's contact address, and nothing
     arrives for nobody@mail.test (Rule 7).
   - **"Reset Password"**: open the email and follow its link: the "Reset
     Password" form opens, its browser tab reading "Reset Password |
     {journal name}" (Fields).
   - **Leaving the form half filled**: type Recovered1 in "New password"
     and open the Login page's address: the browser's own question about
     leaving shows; agree to leave: the Login page shows. Follow the
     email's link again: the form opens (Fields).
   - **Passwords the form refuses**: press "Save" with both boxes empty:
     the form answers "This field is required." and nothing is sent. Type
     Ab-12 in both boxes and press "Save": the page shows "The password
     must be at least 6 characters." under "Errors occurred processing
     this form:" at its top. Type Recovered1 in "New password" and
     Recovered2 in "Repeat new password" and press "Save": it shows "The
     passwords do not match." under the same line (Fields). The tab's name
     and the heading, lost after the last two refusals, are
     ⚠ [A11](#a11) and not part of this check.
   - **The new password saved**: type Recovered1 in "New password" and
     "Repeat new password" and press "Save": the page answers "Password
     has been updated successfully. Please login with updated password."
     with a "Login" link, and you are still signed out (Rule 9).
   - **The second browser**: in the second browser, open My Submissions:
     the Login page shows instead; that session ended when the new
     password was saved (Rule 9).
   - **The new password**: press "Login" and sign in with Recovered1: it
     works; the browser lands signed in, where an ordinary sign-in would
     (Rule 3).
   - **Login As by address, as an Author**: open the Reader's Login As
     address: the access-denied page answers "The current role does not
     have access to this operation." and nothing of the refused screen
     renders (Rule 17).
   - **The same address, signed out**: press "Logout" in the user menu
     and open the address again: the Login page shows instead (Rule 17).
   - **Control**: on that Login page the old password now fails with
     "Invalid username/email or password. Please try again.".

5. **A stale or altered reset link is refused**

   Given: the same Author, signed in with the new password after
   scenario 4, with the emailed link still at hand; the emailed link of a
   second Author whose account has since been merged into another, so that
   its username no longer exists. <sup>s</sup>

   - **The link while signed in**: open the emailed link: the browser is
     sent to the Author's home instead of the form (Rule 1).
   - **The link after the change**: press "Logout" in the user menu and
     open the emailed link again, the password having been changed and the
     account signed in since: the page answers "Sorry, the link you clicked
     on has expired or is not valid. Please try resetting your password
     again." with a "Reset Password" link back to the lost-password form;
     press it: the lost-password page opens, asking for "Registered
     user's email" (Rule 10).
   - **A mangled code**: open the link with its code mangled: the same
     answer.
   - **A username that no longer exists**: open the second Author's link:
     the lost-password page opens directly, asking for "Registered user's
     email", not the page that says the link has expired (Rule 10).
   - **Control**: a link from a fresh "Forgot your password?" request for
     the same address opens the "Reset Password" form (Rule 9); the
     refusal is the stale link's own.

6. **Forced password change at first sign-in** {OJS OMP}

   Given: Editor, on a scratch journal with a submission in review, on a
   site that also hosts the seeded journal. <sup>s</sup>

   - **"Create New Reviewer"**: on the submission's review stage, in the
     "Add Reviewer" window choose "Create New Reviewer" and create a
     reviewer with the throwaway address nova.reviewer@mail.test and the
     username nova. Create a second the same way, with
     orin.reviewer@mail.test and the username orin, and a third with
     pell.reviewer@mail.test and the username pell, this time with "Do not
     send email to Reviewer." ticked.
   - **The registration email**: nova's and orin's registration emails,
     "Registration as Reviewer with {journal name}", each deliver a
     username and a generated password. No email arrives for
     pell.reviewer@mail.test (Rule 11a).
   - **Signing in with them**: on the journal's Login page sign in with
     nova's: instead of landing anywhere, the "Change Password" form
     appears.
   - **"Change Password"**: type the emailed password in "Current
     password" and Changed1 in "New password" and "Repeat new password",
     then press "OK": the reviewer is signed in and lands on the
     Dashboard's "Action Required by me" view, the landing their reviewer
     role earns (Rules 3, 11).
   - **The site-level Login page, the second reviewer**: press "Logout"
     in the user menu, open the site's own homepage and press "Login" at
     its top right; sign in with orin's emailed username and password:
     the "Change Password" form appears there too. Type the emailed
     password in "Current password" and Changed2 in "New password" and
     "Repeat new password", then press "OK": the reviewer is signed in
     and lands on the site home page, not the Dashboard (Rule 11).
   - **Control**: press "Logout" in the user menu, and on the journal's
     Login page sign in as nova with Changed1: the sign-in is normal; the
     browser lands on the Dashboard with no "Change Password" form.

   A preprint server has no review stage and so no "Create New Reviewer":
   no OPS analogue. There the Site Administrator's "Add User" and "Edit
   User" flag an account (Rule 11a); the "Edit User" path is scenario 13
   and the "Add User" path, with its first sign-in, is scenario 7 of
   [Users management](U53-users-management.md), both on all three apps.

7. **Administrator impersonates a user and returns**

   Given: Site Administrator, signed in on the seeded journal. <sup>s</sup>

   - **The user menu before impersonating**: open the top-right user menu
     (the initials button): it offers "Logout"; copy the link behind that
     entry, because the menu no longer offers it while impersonating
     (Rule 15).
   - **The administrator's own row**: on Users & Roles, open the
     administrator's own row menu: it offers no "Login As" (Rule 14).
   - **"Login As" on an Author's row**: open an Author's row menu and
     choose "Login As": a dialog warns "Log in as this user? All actions
     you perform will be attributed to this user." with OK and Cancel.
   - **Cancel**: press Cancel: the dialog closes and the browser is still
     the administrator's own session; the user menu holds no "You are
     currently logged in as" line (Rule 13).
   - **OK**: choose "Login As" again and press OK: the browser is now that
     Author's session: their name, their My Submissions. The top bar shows
     the administrator's initials, muted, with the Author's overlaid in a
     warning color. The user menu reads "You are currently logged in as
     {author}" with a "Logout as {author}" link, and shows the same link
     a second time after "Edit Profile", where "Logout" stood (Rule 13);
     it offers no plain "Logout", only "Logout as {author}" (Rule 6).
   - **"Logout as {author}"**: choose "Logout as {author}": the
     administrator is back in their own session, on their own Dashboard,
     with no password asked (Rule 15).
   - **"Logout as" from the profile**: on Users & Roles, choose "Login As"
     on the Author's row again and press OK; open "Edit Profile" in the
     user menu, then choose "Logout as {author}" in that menu: the
     administrator's own Dashboard opens (Rule 15).
   - **A Reader, on the public pages**: on Users & Roles, choose "Login
     As" on a Reader's row and press OK: the journal home page opens
     (Rule 3). Its header shows only the Reader's username; the menu under
     it reads "Dashboard", "View Profile" and "Logout as {reader}", with
     no "You are currently logged in as" (Rule 13a). Choose "Logout as
     {reader}": the administrator's own Dashboard opens (Rule 15).
   - **Control**: impersonate the Author again the same way and type the
     copied sign-out address instead: the Login page shows, the browser
     signed out of both identities and not back in the administrator's
     account; opening Users & Roles now shows the Login page too
     (Rules 4, 15).

8. **Editor impersonates a participant from the Participants panel**

   Given: Editor, on a submission's workflow on the seeded journal with a
   Section Editor assigned as participant and an Author, the submission in
   review with a Reviewer who accepted the request {OJS OMP} (on a
   preprint server, the submission is on a scratch server, in a section
   saved with an abstract word limit); a throwaway account holding a role
   only on a scratch journal, the number that ends the address of its
   row's "Edit" page there at hand (Rule 14b), for the Journal Manager's
   case. <sup>i</sup> <sup>s</sup>

   - **"Login As" on the Section Editor's row**: on the Participants
     panel, the Editor's own row offers no "Login As" (Rule 14); open a
     Section Editor participant's row menu, choose "Login As", and
     confirm: the browser lands on the same submission as that
     participant, and the top of the Participants panel now offers "Logout
     as {the participant's full name}" (Rule 13).
   - **"Logout as {the participant's full name}"**: press it to return to
     the editor's view of the same submission.
   - **The Author's row**: impersonating the submission's Author instead
     lands on the author's own My Submissions view, which shows no
     Participants panel. The way back is then the user menu's "Logout as
     {author}" entry; choose it: the Editor is back in their own session,
     on the same submission, with no password asked (Rule 15).
   - **The Reviewers table** {OJS OMP}: on the submission's review stage,
     the Reviewer's row menu in the Reviewers table offers "Login As"; a
     preprint server has no Reviewers table.
   - **Journal Manager, a hand-built address to an out-of-reach user**:
     Journal Manager: open `{journal address}/login/signInAsUser/{number}`
     with the scratch journal's account's number: the page answers "Sorry,
     you do not have administrative rights over this user…", listing the
     possible causes, with a link back to the users list (Rule 14b).
   - **Control**: on Users & Roles, choose "Edit" on the Author's row, take
     the number its address ends in and open the same address with that
     number: it impersonates the Author, and "Logout as {author}" returns
     the Journal Manager (Rules 14, 15); the refusal is the out-of-reach
     account's alone.

9. **A disabled account is refused at sign-in**

   Given: two Authors of a scratch journal, one of them disabled with no
   reason recorded, signed out on that journal's Login page, on a site
   that also hosts the seeded journal; that journal's Journal Manager,
   signed in in a second browser; an account whose only role in that
   journal has ended. <sup>s</sup>

   - **The disabled Author's correct password**: type the disabled
     Author's username in "Username or Email" and their correct password
     in "Password", and press "Login": the page answers "Your account has
     been disabled. Please contact the administrator for more
     information." (Rule 2).
   - **The other Author, next**: in the same browser, type the other
     Author's username in "Username or Email" and their correct password
     in "Password", and press "Login": the browser lands at once on My
     Submissions, not back on the Login page (Rules 2, 3).
   - **The site-level Login page**: open the top-right user menu (the
     initials button) and press "Logout", then open the site's own
     homepage and press "Login" at its top right. Sign in there as the
     disabled Author with their correct password: the same answer, "Your
     account has been disabled. Please contact the administrator for more
     information." Then sign in as the other Author: the browser lands at
     once on the site home page, not back on the Login page and not on
     My Submissions (Rules 2, 3).
   - **"Login As" on the disabled Author's row**: Journal Manager, in the
     second browser: on Settings › Users & Roles, open the disabled
     Author's row menu, choose "Login As" and press OK: the browser is now
     that Author's session, on their My Submissions, though the account
     cannot sign in itself (Rule 14). Choose "Logout as {author}" in the
     user menu: the Journal Manager's own Dashboard opens (Rule 15).
   - **"Login As" on an account with no current role**: Journal Manager:
     on Settings › Users & Roles, choose "Login As" in the row menu of the
     account whose role has ended and press OK: the journal home page
     opens, its header showing only that account's username (Rules 3, 13a,
     14). Choose "Logout as {username}" in the menu under it: the Journal
     Manager's own Dashboard opens (Rule 15).
   - **Control**: in the first browser, press "Logout" in the user menu,
     open the journal's Login page and sign in as the disabled Author with
     not-the-password in "Password": the page answers "Invalid
     username/email or password. Please try again.", not the disabled
     sentence, which the correct password alone earns (Rule 2).

10. **Administration opens with no second password**

    Given: Site Administrator, signed in on the seeded journal, on a site
    that also hosts a scratch journal; a Journal Manager signed in in a
    second browser; the address Administration opens at, copied from the
    address bar, at hand. <sup>s</sup>

    - **"Hosted Journals"**: open Administration › "Hosted Journals": the
      list opens at once, with no password asked, and holds the seeded
      journal and the scratch journal (Rule 16).
    - **"Site Settings"**: open Administration › "Site Settings" › "Site
      Setup" › "Settings": the form opens with no password asked, with
      "Minimum password length (characters)" on it (Rule 16).
    - **Administration under a journal's address**: open
      `{journal address}/admin`: the page answers "Access denied.", to the
      Site Administrator too (Rule 16).
    - **A Journal Manager**: in the second browser, open the copied
      Administration address: the access-denied page answers "The current
      role does not have access to this operation." (Rules 16, 17).
    - **Control**: in the first browser, open the seeded journal's
      Dashboard, press "Logout" in the user menu and open the copied
      address: the Login page shows, and here the password is asked. Sign
      in as the Site Administrator: Administration opens, with no password
      asked again (Rules 4, 16).

11. **Back after the session ended, kept signed in by "Keep me logged
    in"**

    Given: a Journal Manager and an Author of a scratch journal, the
    Journal Manager signed in on its Login page with "Keep me logged in"
    ticked in one browser and unticked in a second. <sup>s</sup>

    - **The Dashboard and "Edit Profile", the session ended**: in both
      browsers, end the session as the idle limit does (Rule 5): delete
      the session cookie, not the "Keep me logged in" one. <sup>s</sup>
      In the first browser, open the Dashboard: it opens, not the Login
      page; open the top-right user menu (the initials button) and press
      "Edit Profile": the profile opens, and so does Settings › Users &
      Roles (Rule 5a).
    - **The journal's public header**: open the journal's home page: the
      header shows the Journal Manager's username, not "Register" and
      "Login" (Rule 5a).
    - **The Login page**: open the journal's Login page address: the
      Dashboard shows instead of the form (Rule 1).
    - **"Login As" on the Author's row**: on Settings › Users & Roles,
      open the Author's row menu, choose "Login As" and press OK in its
      dialog: the browser is now the Author's session, on their My
      Submissions, and the user menu reads "You are currently logged in
      as {author}" (Rules 12, 13, 14).
    - **Control**: in the second browser, unticked, open the Dashboard:
      the Login page shows (Rule 5a).

12. **What ends a sign-in kept by "Keep me logged in"**

    Given: an Author of a scratch journal, signed in on its Login page
    with "Keep me logged in" ticked in two browsers, on "Edit Profile"
    in both; the Journal Manager signed in in a third. <sup>s</sup>

    - **Saving a new email address**: in the first browser, on the
      profile's "Contact" tab, type kept.author@mail.test in "Email
      address" and save (see [User profile](U03-user-profile.md), its
      Rule 6a); end this browser's session as the idle limit does
      (Rule 5): delete the session cookie, not the "Keep me logged in"
      one. <sup>s</sup> Reload the page: the profile opens, not the Login
      page (Rule 5a).
    - **Changing the password in this browser**: on the profile's
      "Password" tab, type the current password in "Current password"
      and Remembered1 in "New password" and "Repeat new password", and
      save (see *User profile*, its Rule 10b); end its session again and
      reload: the profile opens, still signed in (Rule 5a).
    - **The other browser of that password change**: in the second
      browser, reload the page: the Login page shows (Rule 5a). On that
      Login page, sign in as the Author with Remembered1, "Keep me logged
      in" ticked: the profile opens (Rule 4).
    - **"Logout"**: in the first browser, press "Logout" in the user
      menu; end its session and open the profile's address again: the
      Login page shows (Rules 5a, 6).
    - **The other browser of that "Logout"**: in the second browser, end
      its session and reload the page: the Login page shows, though its
      own sign-in had "Keep me logged in" ticked and nobody pressed
      "Logout" there (Rules 5a, 6).
    - **Disabling the account**: in the second browser, on that Login
      page, sign in as the Author with Remembered1, "Keep me logged in"
      ticked: the profile opens (Rule 4).
      Journal Manager: on Settings › Users & Roles, choose "Disable
      User" in the Author's row menu and press "OK" with no reason typed
      (see [Users management](U53-users-management.md), its Rule 10). In
      the second browser, end its session and reload the page: the Login
      page shows (Rule 5a).
    - **Control**: on that Login page, sign in as the Author with
      Remembered1: the page answers "Your account has been disabled.
      Please contact the administrator for more information." (Rule 2).

13. **The Site Administrator requires a password change with "Edit
    User"**

    Given: Site Administrator, signed in; two Authors of a scratch
    journal, on a site that also hosts the seeded journal, the first
    signed in in a second browser, on My Submissions; on a preprint
    server, a third Author; Administration's address at hand.
    <sup>s</sup>

    - **"Edit User"**: open Administration › "Hosted Journals", press the
      arrow at the start of the scratch journal's row, then "Settings
      wizard", and open the tab "Users". Press the arrow at the start of
      the first Author's row, then "Edit User"; tick "Change Password"
      ("User must change password on next log in.") and press "OK". Do the
      same for each other Author (Rule 11a).
    - **"Login As" from that list, on the flagged Author**: press the
      arrow at the start of the first Author's row, then "Login As", and
      press OK in its dialog: the Author's My Submissions opens, with no
      "Change Password" page (Rule 14). Open Administration's address: the
      access-denied page shows. Open My Submissions again and choose
      "Logout as {author}" in the user menu: the scratch journal's
      Dashboard opens, in the administrator's own session, not
      Administration (Rule 15).
    - **The second browser, the account flagged**: first Author: reload My
      Submissions: it shows, still signed in (Rule 11).
    - **Signing in**: first Author, in a third browser: on the journal's
      Login page, sign in with the current password: the "Change Password"
      form appears instead of My Submissions, its browser tab reading
      "Change Password | {journal name}" and its "Login" box holding the
      Author's username (Rule 11, Fields).
    - **Leaving the form half filled**: type Changed3 in "New password"
      and open the Login page's address: the browser's own question about
      leaving shows; agree to leave: the Login page shows. Sign in again
      as before: the form appears again (Fields).
    - **What the form refuses**: press "OK" with the three password boxes
      empty: the form answers "This field is required." and nothing is
      sent. Type not-the-password in "Current password" and Changed3 in
      "New password" and "Repeat new password" and press "OK": the page
      shows "The current password you entered was incorrect." Type the
      current password in "Current password" and Ab-12 in the other two
      and press "OK": it shows "The password must be at least 6
      characters." under "Errors occurred processing this form:" at its
      top. Type the current password again, Changed3 in "New password" and
      Changed4 in "Repeat new password" and press "OK": it shows "The
      passwords do not match." under the same line (Fields). The tab's
      name, lost after the refusals that follow "OK" with the boxes
      filled, is ⚠ [A11](#a11) and not part of this check.
    - **The password changed**: type the current password in "Current
      password" and Changed3 in "New password" and "Repeat new password",
      then press "OK": the Author is signed in and lands on My Submissions
      (Rules 3, 11).
    - **The second browser, the password changed**: reload My Submissions:
      the Login page shows; that session ended with the change (Rule 11).
    - **The emailed link instead, the second Author**: in the third
      browser, press "Logout" in the user menu, then "Forgot your
      password?" on the Login page; type the second Author's email address
      and submit. Follow the link in the email "Password Reset
      Confirmation", type Recovered3 in "New password" and "Repeat new
      password" and press "Save". Press "Login" and sign in as the second
      Author with Recovered3: My Submissions opens at once, with no
      "Change Password" form (Rules 9, 11).
    - **The site-level Login page, the third Author** {OPS}: press
      "Logout" in the user menu, open the site's own homepage and press
      "Login" at its top right; sign in as the third Author with the
      current password: the "Change Password" form appears there too. Type
      the current password in "Current password" and Changed5 in "New
      password" and "Repeat new password", then press "OK": the site home
      page opens, not My Submissions (Rule 11). On a journal and a press,
      scenario 6 has this case.
    - **Control**: press "Logout" in the user menu, open the journal's
      Login page and sign in as the first Author with Changed3: My Submissions opens at once, with
      no "Change Password" form (Rule 11).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - another language chosen on a Login page that holds an address, before any sign-in: signing in still continues to that address (Rule 4b)
  - an account whose only role is Subscription Manager {OJS}, or one holding two Reader-level roles and nothing else, landing on the access-denied page (Rule 3)
  - a password change under "Edit Profile" starting the 30 days of "Keep me logged in" anew (Rule 5a)
- **Nothing new to test**:
  - a wrong or unknown username getting the same sentence (Rule 2; scenario 1's wrong password)
  - roles held only in other journals landing on the journal home page (Rule 3; scenario 1's Reader)
  - a Production editor offered "Login As" (Actors row "Impersonate a user"; Rule 14): the same offer as scenario 8's Editor
  - "Add User" with "Change Password" unticked, the first sign-in going straight in (Rule 11a): an ordinary sign-in, as scenario 1's
  - the access-denied page's empty browser tab on the site's own pages (Rule 17): the page scenario 4 reads
  - a held address the user's roles do not allow ending on the access-denied page after sign-in (Rule 4): the page scenario 4 reads (Rule 17)
  - "Logout as" pressed in the submission wizard, on a site-level page and on the reviewer's own review page {OJS OMP} (Rule 15): the Dashboard scenario 7 lands on from the profile and the journal's home page
  - an impersonated Subscription Manager {OJS} on the access-denied page (Rule 13a): the header and menu scenario 7 reads as the Reader
  - the account "Create New Reviewer" makes with "Do not send email to Reviewer." ticked flagged all the same {OJS OMP} (Rule 11a): no screen shows the flag and the generated password reaches nobody, so a test could read no more than the missing email of scenario 6
- **Register carries it**:
  - A4 ("Login As" offered while an impersonation is active, on Users & Roles, the Participants panel and the Reviewers table; Rule 15)
  - A5 (no journal-level users screen offering the forced-change flag; Rule 11a)
  - A11 (the tab's name, and on "Reset Password" the heading, lost after a refused "Save" or "OK"; Fields)
  - A15 (the impersonation ended, and a change made as the user not saved, by that user's first sign-in; Rule 15a)
  - A16 (a search on a page left open after its session ended answered with nothing, an alert or an "Error" window instead of the Login page, and on Users & Roles and the Dashboard after the idle limit of a ticked sign-in too, the user still signed in; Rules 5a, 18)
  - A18 (the PHP deprecation notice each sign-out writes to the error log; Rule 6)
  - A19 (the two PHP deprecation notices each reset email writes to the error log while the site has no Site Name; *Side effects*, "On a reset request")
  - A20 (a reset request refused by the spam check in two sentences run together; Fields, "Lost-password page")
  - A21 (another language chosen after a refused sign-in repeating the refusal and forgetting the held address; Rule 4b)
  - A22 (a sign-in that stops at "Change Password" forgetting the page asked for and the tick on "Keep me logged in"; Rule 11)
  - A23 ("Login As" offered on an account out of reach, "OK" opening the error page; Rule 14a)
  - A24 (a role that has ended elsewhere hiding "Login As" on two screens and not on a third; Rule 14a)
  - A25 (a link that begins with http losing its meaning once https is forced for the whole site; Settings, "https forced")
- **No seed**:
  - another Site Administrator out of reach of "Login As" (Rules 14, 14a): what is missing is a second site administrator
  - the reset link expiring on the clock (Rule 8, `reset_seconds`)
  - a session ending on a network-address change (Rule 18, `session_check_ip`)
  - the minimum password length at a value other than 6 (Settings)
  - a session ending at browser close (Settings, `session_expire_on_close`)
  - forced https for login or the site (Settings, "https forced")
  - the idle session lifetime (Settings, `session_lifetime`), and a ticked sign-in in use past the 30 days (Rule 5)
- **Owned by another feature**:
  - the sentence above the Login form for a galley that needs a subscription (Rule 4a; *[Subscriptions](U51-subscriptions.md)*, scenario 1)
  - the Site Administrator's "Add User" flagging a new account, whose first sign-in diverts to "Change Password" (Rule 11a; *[Users management](U53-users-management.md)*, scenario 7)
  - a disabled account's refusal quoting the reason staff typed when disabling it, "Your account has been disabled for the following reason: {reason}" (Rule 2; *[Users management](U53-users-management.md)*, scenario 3)
  - the "Expire User Sessions" tool ending every session (Rule 18; *System administration & jobs*)
  - submissions, decisions and emails made while impersonating carrying the target's name, and what the "Activity Log" says of them (*Side effects*, "On impersonation"): no action of this feature writes an entry; the actions belong to the workflow stages and the log screen to *Submission activity log & notes*
  - the reset email's first sentence naming no site while the site has no Site Name (*Side effects*, "On a reset request"; *[Site settings](U60-site-settings.md)*, its A1)
  - spam checks on login and lost-password, reCAPTCHA's unticked box included (Settings; *Registration & account validation*)
  - registration disabled removing the Register links from the journal's own pages and keeping the site-level ones (Settings; *Roles configuration*)
  - a reviewer's one-click link signing the reviewer in with no Login page (*Cross-feature interactions*; the future *Reviewer's review* spec)

## Findings register

Verdicts are the author's judgment (claude, 2026-08-01;
additions 2026-12-24), unreviewed unless an entry notes otherwise; the team
settles them on spec review. The summary is sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact and
Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | The password boxes stop accepting input at 32 characters, so longer passwords cannot be typed | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A2](#a2) | "Keep me logged in" is ticked every time the Login page shows, even after the user unticked it | 🐞 | medium | issues (claude), 2026-11-02 — re-verified |
| [A4](#a4) | While signed in as another user, "Login As" is still offered, and using it strands the operator in that account | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A10](#a10) | The Site Administrator's "Edit User" never shows "Change Password" ticked, and saving it removes the flag | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [A11](#a11) | After a refused "Change Password" or "Reset Password", the browser tab loses the page's name | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A15](#a15) | "Login As" ends and a save made as the user is silently lost when that user first signs in after an upgrade | 🐞 | medium | issues (claude), 2026-10-19 — re-verified |
| [A16](#a16) | A back-office page left open after its session ended answers a search with nothing, or with an alert or an "Error" window that does not say the user is signed out, instead of the Login page | 🐞 | low · crash: script | issues (claude), 2026-11-02 — re-verified |
| [A18](#a18) | Each sign-out writes a PHP deprecation notice to the server's error log | 🐞 | low | — |
| [A19](#a19) | Each password-reset email writes two PHP deprecation notices to the server's error log while the site has no Site Name | 🐞 | low | — |
| [A20](#a20) | A password-reset request refused by the spam check is answered in two sentences run together | 🐞 | minor | — |
| [A21](#a21) | After a refused sign-in, choosing another language shows the refusal again and forgets the page the visitor had asked for | 🐞 | minor | — |
| [A22](#a22) | A sign-in that stops at "Change Password" forgets the page the user had asked for and the tick on "Keep me logged in" | 🐞 | minor | — |
| [A25](#a25) | With https forced for the whole site, a link that begins with http loses its meaning: a valid password-reset link opens as expired, a search link searches for the wrong words | 🐞 | user-visible | — |
| [A5](#a5) | No journal-level users screen offers the "must change password" box, so a Journal Manager cannot require a forced change on an existing account; only the Site Administrator's Hosted Journals list offers it | ❓ | user-visible | Jarda 2026-08-25 · to triage |
| [A9](#a9) | The last-login date is recorded on every sign-in, but no users screen shows it, so a manager cannot see when an account last signed in | ❓ | minor | — |
| [A23](#a23) | "Login As" is offered on two kinds of rows where using it only opens the "Sorry, you do not have administrative rights over this user" page | ❓ | user-visible | — |
| [A24](#a24) | A role that has ended in another journal hides "Login As" on Users & Roles and in the Participants panel, while the Reviewers table offers it and it works | ❓ | user-visible | — |

### All apps

<a id="a1"></a>
**A1 — Password boxes cut off at 32 characters** · 🐞 · medium.
The password boxes on the Login page, the reset form and the forced
"Change Password" form stop taking characters after the 32nd, without a
word; only the role-invitation wizard takes the whole password. A newcomer
who chooses a longer password while accepting an invitation gets an
account they cannot sign in to: the
Login page sends only the first 32 characters, and the answer is
"Invalid username/email or password. Please try again." "Forgot your
password?" is the way back in, since the reset form shortens the new
password the same way. Everywhere else a longer password is shortened
both when it is set and when it is entered, so sign-in works, but
nobody can have a password longer than 32 characters.
Basis: probe, 2026-10-03. <sup>[f-a1](#fn-a1)</sup>

> **Reviewed — Jarda Kotěšovec, 2026-08-25**: confirmed 🐞. Ruling: raise the
> maximum accepted password length to at least 64 characters (OWASP Password
> Storage guidance; bcrypt reads only a password's first 72 bytes, so 64 is a
> safe, meaningful step up from 32).

<a id="a2"></a>
**A2 — "Keep me logged in" is ticked every time the Login page shows, even after the user unticked it** · 🐞 · medium.
The defect is in how the Login page's "Keep me logged in" box arrives.
It is ticked the first time the page shows, though the label offers it
as a choice, and it is ticked again when the page shows the form after
a wrong password. A user who unticked it, mistyped the password and
signed in on the next try is signed in with the box ticked, without
being told. The same box, ticked the same way, is in the Login templates
of five PKP themes (read from the code), which a fix in pkp-lib does not
reach: each theme needs the same change.

A ticked sign-in lets the browser back into the account without the
password for 30 days, however long the browser stood unused: 30 days from
the sign-in, or from the last password change made in that browser under
"Edit Profile". An unticked one ends after a week without a visit. <sup>td9</sup>

Those it hurts are the users who unticked the box before a refused
sign-in, and those who did not notice it was ticked, most of all on a
shared or public computer.
Since: 2015-08-07 (pkp/pkp-lib#658) · Basis: probe, 2026-11-02. <sup>[f-a2](#fn-a2)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 saw a password change under "Edit Profile" start the 30 days anew in the browser that made it; the report's Summary, Cause and "What goes with it" count them from the sign-in alone; the cookie is sent again by `PKPSessionGuard::logoutOtherDevices()`, which the report does not name, and its Cause (`userLogin.tpl`, `LoginHandler::signIn()`) is not touched (2026-12-24)

> **Reviewed — Jarda Kotěšovec, 2026-08-25**: confirmed 🐞 — unintended
> behaviour (the malformed attribute), and persistent sessions should be
> opt-in per OWASP session-management guidance, not opt-out. Fix: the box
> arrives unticked.

<a id="a4"></a>
**A4 — While signed in as another user, "Login As" is still offered, and using it strands the operator in that account** · 🐞 · low.
An administrator or manager who has used "Login As" to act as an editor
or manager is still offered "Login As" on other people's rows: in
Settings › Users & Roles, the workflow's Participants panel and the
Reviewers table. Choosing it replaces the first "Login As" instead of
adding to it. So "Logout as" returns to the account the operator had
taken over, not to their own, and leaves that account plainly signed
in, with no way back offered.

The operator can see whose account they are in and gains no rights. To
get back, they sign out and sign in again with their own password.

It happens only when the account taken over may use "Login As" itself,
such as a Journal editor's or a Journal manager's.
Since: 2025-02-03 (pkp/pkp-lib#10477) · Basis: probe, 2026-10-04. <sup>[f-a4](#fn-a4)</sup>

> **Reviewed — Jarda Kotěšovec, 2026-08-25**: confirmed 🐞 (upgraded from an
> open question). The legacy grids' guard is the intended behavior; the
> current screens must not offer "Login As" while an impersonation is
> active. Fix recommendation: enforce it server-side in the computed
> "can log in as" property so every screen inherits the rule at once.

<a id="a5"></a>
**A5 — No journal-level screen sets the "must change password" flag** · ❓ · user-visible.
The forced-change flow (Rule 11) is fully functional, but a journal's own
users screen does not offer the flag that triggers it. On Settings › Users
& Roles, a user row's "Edit" opens an invite-style page with no password
control. Only the Site Administrator's older users list in Administration ›
Hosted Journals offers the box, on "Add User" and "Edit User" (Rule 11a)
[A10](#a10); the review stage's "Create New Reviewer" {OJS OMP} flags only
the account it creates. So a Journal Manager cannot require a password
change on an existing account; only the Site Administrator can. In OJS 3.4
the journal's own users list's Edit User form offered exactly this
checkbox on existing accounts. The capability left the journal's screen
when that form was replaced by the invitation wizard.
Question: bring the capability back to a journal's own users screen (and
which one), or leave it to the Site Administrator deliberately? Lean: none
recorded. The loss is verified fact; the restoration is a product call.
Basis: observed on a running site + 3.4 code comparison.
<sup>[f-a5](#fn-a5)</sup>

> **Reviewed — Jarda Kotěšovec, 2026-08-25**: ❓ stands. Verified against
> 3.4: the Edit User form carried the "must change password" checkbox for
> existing accounts, so the capability loss is real — but whether to
> restore it is a product decision. Disposition: **to triage** with the
> team.

<a id="a9"></a>
**A9 — The last-login date has no screen** · ❓ · minor.
Every sign-in records the account's last-login date, but no users screen
shows it: the Users & Roles list's columns are "Name", "Email", "Roles",
"Start Date" (the role's start), "Affiliation" and "More Actions", and a
row's "Edit" page shows each role's start and end dates only. A Journal
Manager who wants to know when an account last signed in has nowhere to
look.
Question: where does the product mean to show the date (a Users & Roles
column, the row's "Edit" page), or is it kept only so that a sign-in kills
an outstanding reset link (Rule 8)? Lean: show it on the Users & Roles
list, where a manager looks for an account; that screen belongs to *Users
management*, so the ruling is that feature's.
Since: 2026-09-13 · Basis: test run. <sup>[f-a9](#fn-a9)</sup>

<a id="a10"></a>
**A10 — The Site Administrator's "Edit User" never shows "Change Password" ticked, and saving it removes the flag** · 🐞 · medium.
The Site Administrator can require a user to choose a new password at
their next sign-in by ticking "Change Password" in the user's "Edit
User" window (Administration › Hosted Journals › a journal's "Settings
wizard" › "Users"). The box always opens unticked, even on an account
that is already flagged.

Pressing "OK" with the box left as it opened removes the flag, and
nothing says so: the user's next sign-in goes straight in, with no
"Change Password". So any later edit of a flagged account (a new email
address, a corrected name) undoes the requirement.
Since: 2013-02-14 (13 years) · Basis: probe, 2026-10-04. <sup>[f-a10](#fn-a10)</sup>

<a id="a11"></a>
**A11 — After a refused "Change Password" or "Reset Password", the browser tab loses the page's name** · 🐞 · low.
An administrator can require a user to choose a new password; that
user's next sign-in then stops at a "Change Password" page. When "OK"
there is refused (a wrong current password, say), the page comes back
with the error, but the browser tab reads only the journal's name
instead of "Change Password | {journal name}". A box left empty is
refused by the browser before anything is sent, and the tab keeps its
name. The profile's own "Password" tab is a different form and keeps its
page's title.

When "Save" is refused on the "Reset Password" page the password-reset
email links to (the two passwords differ), the tab likewise reads only
the journal's name, and the page loses its "Reset Password" heading.

A screen-reader user hears only the journal's name as the page's title,
and on "Reset Password" finds no heading to move to.
Since: 2020-05-13 (pkp/pkp-lib#5866) · Basis: probe, 2026-10-04. <sup>[f-a11](#fn-a11)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 narrowed the reach: an empty box on either page is refused in the browser ("This field is required.") and the tab keeps its name, so only a refusal by the server loses it (a password too short, two different entries, a wrong current password); the report's Summary says "When "OK" there is refused" without that limit; its Cause (`LoginHandler::savePassword()`, `updateResetPassword()`) is not touched (2026-12-24)

<a id="a15"></a>
**A15 — "Login As" ends and a save made as the user is silently lost when that user first signs in after an upgrade** · 🐞 · medium.
A Journal Manager has used "Login As" on an Author. The Author then signs
in, in another browser, for the first time since the install was upgraded
from 3.5.0-1 or earlier. From then on, the manager's next request signs them
out of both accounts. A change they save on the Author's profile, on the
"Contact" tab, is dropped without a word: the form stays on screen with the
typed values, and nothing is stored. In the submission wizard "Save for
Later" stores nothing either, but says so: a window opens, "Disconnected",
reading "An error was encountered and we were unable to save your
submission. You may have been disconnected.", with the typed title still on
screen. Their next page is the Login page. The manager has to sign in again,
use "Login As" again and redo the change; the second impersonation holds. It
can happen only at the Author's first sign-in after the upgrade, because
that sign-in stores the Author's password again with today's hashing
settings, and the app treats the changed stored value as a password change.
(Rules 15, 15a)
Basis: probe, 2026-12-24. <sup>[f-a15](#fn-a15)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 limits the silent loss to the profile's save: "Save for Later" in the submission wizard opens the window "Disconnected", which says the submission was not saved; and the sign-in that ends "Login As" also comes after an upgrade from 3.5.0-0 or 3.5.0-1 (code), which the report's Cause says and its Summary and "Who" ("3.4 or earlier") do not; `PKPUserProvider::rehashPasswordIfRequired()` and `PKPAuthenticateSession` are not touched (2026-12-24)

<a id="a16"></a>
**A16 — A back-office page left open after its session ended answers a search with a refusal or with nothing, not the Login page** · 🐞 · low · crash: script.
Once a session has ended, the user expects the next thing they do to
bring up the Login page, as opening or reloading any page does (Rules 5,
18). On a page already open in a tab, a search is refused instead, in
words that do not say the session has ended, or does nothing. Nothing
leads to the Login page until the user follows a link or reloads, so they
may well conclude that their role has lost access.

After the idle limit of a sign-in made with "Keep me logged in" unticked,
"Expire User Sessions" or the browser's cookies for the site cleared,
every search, the first included, is refused:

- On Settings › Website › "Plugins", "Search" raises the browser alert
  "The current role does not have access to this operation.", the
  access-denied sentence of Rule 17. After "OK" the spinner beside
  "Search" keeps turning and the list stays unfiltered.
- On Settings › Users & Roles, a search typed in the box "Enter a user's
  name, role (e.g Journal editor), or affiliation", and on the Dashboard
  one typed in "Search submissions", opens a window headed "Error"
  reading "You are not authorized to access the requested resource." with
  "OK". Behind it Users & Roles shows "Current Users (0)" and "No Items",
  even for a person who is there.

After the visitor's network address has changed, or the password was
changed in another browser, the first search shows no message:

- On Users & Roles it lists "Current Users (0)" and "No Items" for a
  person who is there.
- On "Plugins" the spinner keeps turning and the list stays as it was.
- On the Dashboard it is silent after the password change; after the
  change of address the "Error" window opens at once.

The second search gets the "Error" window, or on "Plugins" the alert.

On a Profile page left open over that password change, the first tab
pressed fails in the page's own code: nothing opens and nothing is said.
The second raises the alert "Login required."
([→ User profile A25](U03-user-profile.md#a25)).

Since 31 October 2026 (pkp/pkp-lib#12780), a user signed in with "Keep me
logged in" ticked who comes back to such a Users & Roles or Dashboard tab
after the idle limit gets the same window although still signed in: a
reload opens the page signed in, and the search then works (Rule 5a).
Basis: probe, 2026-12-24. <sup>[f-a16](#fn-a16)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 adds to both reports: two more ends of the session, a change of network address and a password change in another browser, after which the first search is answered with a redirect to the Login page and shows no message, so that only the second meets `PKPComponentRouter::handleAuthorizationFailure()` (the "Plugins" report) or `PolicyAuthorizer` (the "Error" window report); the "Error" window report also has the refused search empty the Users & Roles list, "Current Users (0)" for a person who is there, which its walk did not show since its phrase matches nobody; and the "Plugins" report's alert "##user.authorization.userRequired##" on a Profile page reads "Login required." on 3.5 now (2026-12-24)

<a id="a18"></a>
**A18 — Each sign-out writes a PHP deprecation notice to the server's error log** · 🐞 · low.
On a server whose PHP logs deprecation notices, every "Logout" adds
one to the error log: "str_replace(): Passing null to parameter #3
($subject) of type array|string is deprecated". It comes for every
role, from the editorial header's menu and the public header's alike,
on a journal's pages and on the site's. Signing out works, and no screen
shows the notice. The cause: sign-out looks for an address to return
to, which neither menu's "Logout" gives, and uses the missing value
unchecked. Expected a clean log; observed one notice per sign-out.
Basis: probe, 2026-12-07. <sup>[f-a18](#fn-a18)</sup>

<a id="a19"></a>
**A19 — Each password-reset email writes two PHP deprecation notices to the server's error log while the site has no Site Name** · 🐞 · low.
On a server whose PHP logs deprecation notices, every lost-password
request for an account's address adds two to the error log, both
"htmlspecialchars(): Passing null to parameter #1 ($string) of type
string is deprecated", while the site has no "Site Name", as on every
fresh installation ([Site settings A1](U60-site-settings.md#a1)). The
email still arrives, and no screen shows the notices. The cause, read
from the code: the email's text takes the site's name, and the empty name
is used unchecked. Expected a clean log; observed two such notices per
request. Each of these requests logs two more, whatever the Site Name,
reading "Optional parameter $contextId declared before required parameter
$key is implicitly treated as a required parameter".
Basis: probe, 2026-12-07. <sup>[f-a19](#fn-a19)</sup> <sup>td7</sup>

<a id="a20"></a>
**A20 — A reset request refused by the spam check is answered in two sentences run together** · 🐞 · minor.
With the ALTCHA check on for the lost-password page, a browser without
JavaScript is refused and no email is sent. The page shows "Unable to
complete password reset request because You must complete the validation
check used to prevent spam submissions..": a capital "You" in
mid-sentence and two full stops, where one well-formed sentence is
expected. The request is refused as it should be; only the wording is
wrong.
Basis: probe, 2026-12-24. <sup>[f-a20](#fn-a20)</sup>

<a id="a21"></a>
**A21 — After a refused sign-in, choosing another language shows the refusal again and forgets the page the visitor had asked for** · 🐞 · minor.
A signed-out visitor opens a settings address, mistypes the password on
the Login page, then picks "français" in the Language block. The Login
page comes back in French with "Nom d'utilisateur-trice ou mot de passe
invalide. Veuillez essayer de nouveau.", though nothing was sent, and
"Username or Email" is empty. The correct sign-in then lands on the
Dashboard, not on the settings page. Without the refusal, the same choice
of language keeps the page, and that is what is expected here too. The
visitor has to open the settings address again.
Basis: probe, 2026-12-24. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — A sign-in that stops at "Change Password" forgets the page the user had asked for and the tick on "Keep me logged in"** · 🐞 · minor.
A user whose account is flagged for a password change opens a private
page signed out, signs in with "Keep me logged in" ticked and completes
"Change Password". They land where a sign-in from the Login page opened
directly would (Rule 3), not on the page they had asked for, and they are
signed in as if the box had been left unticked: after the idle limit the
Login page shows. The same account, not flagged, lands on the page it
asked for and stays remembered. The user has to open the page again; the
lost tick shows nowhere.
Basis: probe, 2026-12-24. <sup>[f-a22](#fn-a22)</sup>

<a id="a23"></a>
**A23 — "Login As" is offered on accounts that are out of reach, and using it opens an error page** · ❓ · user-visible.
Two kinds of rows offer "Login As" although the action is refused:

- On Users & Roles, a Site Administrator sees it on another Site
  Administrator's row. The "Settings wizard" › "Users" list leaves it out
  on the same row, and a manager is not offered it on either
  administrator.
- A Journal Manager whose manager role in another journal has ended sees
  it, on Users & Roles and in the Participants panel, on people active in
  that journal. The Reviewers table {OJS OMP} leaves it out.

"OK" in the dialog leads to "Sorry, you do not have administrative rights
over this user…" (Rule 14b), and the user stays signed in as themselves.
Question: should the row leave the action out wherever using it is
refused? Lean: yes, a 🐞 of low weight, since the other lists already do
and the user is led to an error page for a press the screen offered.
Basis: probe, 2026-12-24. <sup>[f-a23](#fn-a23)</sup>

<a id="a24"></a>
**A24 — A role that has ended in another journal still hides "Login As" on two screens, and not on a third** · ❓ · user-visible.
A person holds a role in the manager's journal and once held one in a
journal the manager does not manage. That second role has ended. On Users
& Roles and in the Participants panel their row has no "Login As". In the
Reviewers table {OJS OMP} it has, and using it works; so does the
action's address built by hand (Rule 14b). A manager who looks on Users &
Roles concludes that the person is out of reach.
Question: should a role that has ended put a person out of a manager's
reach? Lean: no, a 🐞 of low weight: the action itself and the Reviewers
table count only roles still held, and the two other lists should follow
them.
Basis: probe, 2026-12-24. <sup>[f-a24](#fn-a24)</sup>

<a id="a25"></a>
**A25 — With https forced for the whole site, a link that still begins with http loses its meaning on the way** · 🐞 · user-visible.
With `force_ssl` on, a page opened over http moves to https, and the user
expects the page the link names. A link whose address has a "?" arrives
with what follows it repeated:

- A reset link emailed before the site was put on https opens "Reset
  Password" with "Sorry, the link you clicked on has expired or is not
  valid. Please try resetting your password again.", though the same link
  typed with https shows the form.
- A search link for "Slanted" arrives with "Slanted?query=Slanted" in the
  search box, and searches for that.

With `force_login_ssl` alone, a page the visitor had asked for still
opens after signing in. The user is not told what went wrong; typing
"https" in the address is the way round.
Basis: probe, 2026-12-24. <sup>[f-a25](#fn-a25)</sup>

### Retired

<a id="a3"></a>
**A3 — Raw code in the reset page's browser tab** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13132).

<a id="a6"></a>
**A6 — Lockout tells a correctly-authenticating user their password is wrong** · ✅ · retired. Not on this version.

<a id="a7"></a>
**A7 — Signed out, the Dashboard address the monthly reminder email links to gave an empty error page** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13651, pkp/pkp-lib#13652).

<a id="a8"></a>
**A8 — A user signed back in by "Keep me logged in" looked signed out on the public site, and "Login As" gave a blank page** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12780).

<a id="a12"></a>
**A12 — After a disabled account was refused, the next correct sign-in in that browser failed** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12780).

<a id="a13"></a>
**A13 — With "Confirm Access" on, an Administration page left open still deleted journals and saved site settings without the password** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — "Keep me logged in" kept no one signed in once the session ended** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12780).

<a id="a17"></a>
**A17 — Audit log records a session ended by a password change in another browser as an IP address change** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-24: OJS
`f773b2bdae`, OMP `2b54ca0344` and OPS `a01504111a`, all three with lib/pkp
`f8d3de8bd3`; lib/ui-library `0f33b2fc` on OJS and OMP, `71c96fb7` on OPS
(the two differ in nothing under `src`). The probes and test runs dated
before that were driven on the apps' development line, unless a note names
this version; they stay as the history of a claim. The probes dated
2026-12-24 drove this version at the commits above, OJS, OMP and OPS, two
runs each with the same outcome, on scratch journals and accounts. Their
kept scripts are `K1/k1.js` to `K4/k4.js` under
`lines/stable-3_5_0/shared/playwright/checks/U01-stable-3_5_0/`; a note
names the script and its part.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-24 (Rule 16; `K4/k4.js`, `PART=admin` and
`caches`): the Site Administrator opened every Administration screen, the
15 tabs of a journal's "Settings wizard", a failed job's details and the
PHP information page, saved Site Settings and pressed "Delete Data
Caches", "Delete Template Cache" and "Delete Task Logs": no password asked,
on PKP's own values and with `password_timeout = 1` in the configuration
file after 70 seconds without a press. `admin/confirmAccess` answers "404
Not Found" to every role. Five Administration addresses typed by each role
below the Site Administrator gave "The current role does not have access
to this operation."; signed out, the Login page. `{journal}/admin` typed by
the Site Administrator gave "Access denied."

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-24 (Fields; Settings "Minimum password
length"; `K2/k2.js`, `PART=reset`, `forced`, `site`, `misc`): "Site Setup"
has the side tabs "Settings", "Information", "Languages", "Navigation",
"Highlights", "Bulk Emails", "Statistics", "ORCID"; "Minimum password
length (characters)" under "Settings" read 6. On both password pages five
characters were refused, six ("Ab-123") and "password1" taken; an empty box
answered "This field is required." with nothing sent. With 9 saved, both
pages printed 9, refused eight characters and took nine; 6 was put back.
The site with one journal, without the "Settings" tab, is a page the PHP
command line rendered on a copy of the database, not a running server.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-24 (Rule 2; `K1/k1.js`, `PART=refuse`), at a
journal's Login page and the site-level one: a wrong password, an unknown
username, an unknown email address and a username of spaces each gave the
generic sentence; so did eight wrong passwords in a row, and the ninth,
correct one signed in at once (twelve in `K4/k4.js`, `PART=log`). Both
disabled messages came by username and by email address, the reason shown
as typed; the next active account was in on the first try.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-24 (Side effects "On impersonation"; Rule 12;
`K3/k3.js`, `PART=log`): the Site Administrator, wearing an Author,
submitted a submission, and wearing an editor (OPS: a Moderator), declined
it. The acknowledgment greets the Author; the decision's email comes from
the editor's name and address and is signed with it. In the "Activity Log"
"User" is the administrator on every entry but the decision's email, which
has the editor; the decision's text and "The metadata for file
"article.pdf" was edited by {username}." name the account used. Control:
the Author's own submission has the Author under "User".

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-24 (Rules 12, 15; `K3/k3.js`, `PART=flow`,
`enter`, `wizard`, `plain`): from the Participants panel, "Login As" lands
on the same submission, the Author in My Submissions (OPS on "Title &
Abstract"), an editor in the editorial view, and both "Logout as" controls
return to it in the impersonator's view. Pressed on My Submissions, the
profile, the submission wizard, the journal's home page, a site-level page
and {OJS OMP} the reviewer's review page, "Logout as" landed on the
restored account's Dashboard; after "Login As" from the wizard's "Users"
list, on that journal's Dashboard. On a preprint server whose section
stores no abstract word limit (as the seeded server's), the Author's
landing is covered by an "Error" window,
`GET /api/v1/submissions/{id}/publications/{id}/_components/titleAbstract`
answering 500: its "OK" has to be pressed before the user menu can be
reached. The failure is the "Title & Abstract" page's
([Review stage & rounds](U26-review-stage-and-rounds.md), in its
footnotes); with a word limit saved no window opens.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-24 (Rule 17; `K1/k1.js`, `PART=denied`): each
role below the Site Administrator at Administration addresses, and section
editors and below at Settings addresses: an empty `h1`, the breadcrumb
"Home /", "The current role does not have access to this operation."; the
browser tab is "| {journal name}" on the journal's pages and empty on the
site's, whose Site Name is empty on the test installs (with one saved, not
driven). Another author's workflow address reads "You don't currently have
access to that stage of the workflow." Signed out, the Login page.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-24 (Side effects "On a reset request"; A19;
`K2/k2.js`, `PART=misc` and `site`; the request replayed through the PHP
command line with `E_ALL`): with no Site Name, each request for an
account's address, English, French or from the site-level page, logged the
two "Optional parameter" lines and then the two "Passing null" ones; none
came for an unknown address or for opening the page. With "K2 Site" saved
the email reads "…for the K2 Site web site.", and only the two "Optional
parameter" lines remain.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-24 (Side effects "On every sign-in";
`K4/k4.js`, `PART=log`): a refused sign-in, an unknown name, a sign-in, a
"Logout" and a change of address wrote no line to the server's log, on the
shipped configuration and with `log_audit = On` under `[logs]`; no table and
no file takes one, and Administration has no list of sign-ins.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-24 (Rules 5, 5a; Fields; A2; `K4/k4.js`,
`PART=idle`, `clock`, `close`; `K1/k1.js`, `PART=refuse`): the box is ticked
on a fresh Login page and again after a refusal with it unticked. Unticked,
the one sign-in cookie ends in 7 days and every visit moves it on; ticked, a
remember cookie of 30 days stands beside it, not moved by visits. Every
role: unticked, signed in after 6.9 days without a visit and on the Login
page after 8; ticked, signed in after 8. The week was made by moving the
session's last activity back in the database and dropping the expired
session cookie; real waiting with an idle limit of one minute and a window
of four agreed. A real browser closed and reopened stayed signed in, ticked
and unticked; with `session_expire_on_close = On`, ticked only.

<a id="fn-a"></a>
**a** — Login page: `PKP\pages\login\LoginHandler` (`index`/`signIn` ops)
rendering `lib/pkp/templates/frontend/pages/userLogin.tpl`; ops `index`,
`signIn`, `signOut`, `lostPassword`, `requestResetPassword`, `resetPassword`,
`updateResetPassword`, `changePassword`, `savePassword`, `signInAsUser`,
`signOutAsUser`. **Chain check**: no `pages/login/` directory exists in
ojs, omp or ops — the handler and all its templates are fully shared
(positive evidence). Generic error `user.login.loginError`; disabled
messages `user.login.accountDisabled(WithReason)` — the reason is whatever
staff typed when disabling. Signed-in visitors: `Validation::isLoggedIn()` →
`sendHome()`. Live-probed 2026-07-31 (OJS deep; OMP/OPS spot): failure
message, sign-in and landings as stated; an empty required box is stopped by
the browser's own fill-this-field prompt before anything is sent. Captcha:
reCAPTCHA on login when `[captcha] recaptcha` + `captcha_on_login`
(live-probed 2026-12-24, `K1/k1.js`, `PART=recaptcha`, with Google's public
test keys: the widget shown, the unticked box refused with
`common.captcha.error.missing-input-response`; a ticked box was not
driven); ALTCHA per `altcha` + `altcha_on_login` /
`altcha_on_lost_password` (`FormValidatorReCaptcha` / `FormValidatorAltcha`)
— live-probed 2026-08-01 (OJS): the ALTCHA widget stays invisible and solves
itself at submit, so sign-in simply works; only a JavaScript-less submission
is refused, with the error quoted in Fields. Register link:
`{if !$disableUserReg}` in `userLogin.tpl` / `userLostPassword.tpl` —
live-probed 2026-07-31 on scratch contexts (OJS + OPS) and 2026-08-01
(OMP scratch press): disabling registration removes the link from both
pages, and the typed register address answers "This journal is currently
not accepting user registrations." (app-localized journal/press/server
wording) — all three apps observed. Live-probed 2026-12-24 (`K1/k1.js`,
`PART=regoff`; `K2/k2.js`, `PART=misc`): the page header's "Register" goes
from that journal's pages too, while the site-level Login and lost-password
pages keep the link; other journals of the site were open to registration,
and a site with none open was not driven. Disabled accounts live-probed
2026-09-29 (Rule 2; OJS, OMP, OPS; two runs each; scratch contexts; one
Author disabled with no reason, another through Settings › Users & Roles
› the row's "Disable User" with a typed reason): both messages verbatim
on the journal's and the site-level Login pages, the refused form keeping
the typed username; a disabled account's wrong password answers the
generic `user.login.loginError`. The next correct sign-in in the same
browser after a disabled account's refusal: note f-a12 (finding A12,
retired 2026-10-19).

<a id="fn-b"></a>
**b** — Landing: `LoginHandler::_redirectAfterLogin()` — with a context and
no `source`, any of admin/manager/sub-editor/author/reviewer/assistant roles
**held in that context** → `dashboard`; else `PKPPageRouter::getHomeUrl()`
(no context → site index; reader-only or no groups in the context → journal
index; signed out → the Login page, lib/pkp `778febf80b`). Landing corrections live-probed 2026-08-01 (OJS, two-journal site):
a user whose roles all sit in another journal lands on the signed-into
journal's home page, and site-level sign-in lands on the site index even
for role-holders. The signed-in bounce (Rule 1) also covers the emailed
reset-link address — live-probed 2026-08-01 (all three apps): a signed-in
user opening it is sent home, never shown the reset form or the dead-link
page. Interrupted visit:
`Validation::redirectLogin()` appends `source` = the requested address, and
`signIn` redirects to any `source` that is a relative path; `loginMessage`
renders above the form. Last-login: `Validation::registerUserSession()` sets
`dateLastLogin`. Live-probed 2026-07-31 (all three apps): role-based
landings, the signed-in bounce off Login and lost-password, and the
interrupted visit — a held workflow address shows the plain Login page (no
visible mention of the pending destination) and continues to that
submission after sign-in. No screen shows the last-login date: test run
2026-09-13, finding A9 (note f-a9). Live-probed 2026-09-28 (OJS, OMP,
OPS; two runs each; `reader.rosa` and a scratch Reader): the Reader
signing in at the journal's own Login page, opened directly, lands on the
journal's `index` page ("Journal of Public Knowledge", "Public Knowledge
Press", "Public Knowledge Preprint Server"), also after a reload and right
after a manager's sign-in in the same browser; at the site-level Login, on
the site's `index`. A private address typed signed out
(`publicknowledge/manageCatalog` on OMP, `…/management/settings/context`
on OJS and OPS) gives the plain Login page with `source`, and the Reader's
sign-in then lands on `user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`
(Rule 4's held address meeting Rule 17).
Corrected 2026-10-06 (Rules 4, 4a): the earlier wording ("a few screens
add an explanatory sentence above the form (a download that requires
signing in, for example)") read as shared; the only callers of
`Validation::redirectLogin()` that pass a `loginMessage` are OJS
`ArticleHandler` and `IssueHandler` (`reader.subscriptionRequiredLoginText`,
`payment.loginRequired.forArticle`, `payment.loginRequired.forIssue`);
OMP's `CatalogBookHandler` calls it without one, and OPS has no caller
with one. Live-probed 2026-12-24 (`K1/k1.js`, `PART=restrict`): the plain
Login page, no sentence, for a site closed to visitors (three apps), an
open-access galley behind sign-in (OJS) and a restricted book file (OMP); a
restricted preprint on OPS is a code read. Live-probed 2026-10-06 (OJS;
two runs; a scratch journal requiring subscriptions with a published
issue and article, signed out): the article page's link "Requires
Subscription PDF" led to
`login?source=…/article/view/{id}/{galleyId}&loginMessage=reader.subscriptionRequiredLoginText`,
the Login page carrying "Subscription required to access item. To verify
subscription, log in to journal." above the form. The same day (OJS, OMP,
OPS; two runs each): `dashboard/editorial`, a submission's workflow
address and `management/settings/context` typed signed out each gave the
plain Login page with `source`, and the scratch manager's sign-in landed
on each. Live-probed 2026-12-24 (Rules 3, 4, 4b; `K1/k1.js`, `PART=landing`
and `held`): an account with the Subscription Manager role alone (OJS)
landed on the access-denied page; `…/management/settings/website#…` held at
the Login page opened the page on its first tab; the bare Dashboard address
led each role where Rule 4 says, the Reader to the journal's home page,
signed in or after a held sign-in; the held address also survived a wrong
password, a disabled account's refusal, "Register" and the Language block
pressed before any refusal. The block after a refusal: finding A21, note
f-a21.

<a id="fn-c"></a>
**c** — Remember: `Validation::login(..., $remember)` → Laravel
`Auth::attempt($credentials, $remember)`; recaller-cookie lifetime
`[security] remember_me_lifetime` (days, default 30, counted from the
sign-in and again from a password change made in that browser —
`PKPContainer` session config, `PKPSessionGuard::logoutOtherDevices()`); idle lifetime `[general] session_lifetime`
(days, default 7); `[security] session_expire_on_close` empties the cookie
lifetime. Checkbox markup: `userLogin.tpl` `input#remember` (finding A2).
Live-probed 2026-08-01 (OJS): signed in with the box unticked, the sign-in
cookie carries a dated expiry equal to the install's idle lifetime (30 days
under the test configuration's `session_lifetime`), not a browser-session
expiry — so it survives browser close; ticked, a separate `remember_web_*`
cookie (30 days) appears alongside the same session cookie. With
`session_expire_on_close` unset (the default), nothing ends at browser close
in either case — the earlier gloss "extends the session past closing the
browser" was wrong and is corrected as of this probe. Live-probed
2026-10-04 (Rule 5a; OJS, OMP, OPS on `main`, and on `stable-3_5_0`; PKP's default
test dataset, the manager `rvaca` signed in with "Keep me logged in" left
ticked as the page shows it; kept script
`shared/playwright/checks/issues/login-as-after-idle-limit-server-error/walk.js`):
the idle limit stood in for by moving every session's last activity back
eight days, Settings › Users & Roles still opened signed in, the journal's
home page header ended "Search Register Login" and the Login page showed
its "Username or Email" and "Password" form; after signing out and in
again, both were back to normal. With the box unticked, the same lapse
signs the user out entirely (Users & Roles → the Login page). Cause, up
to lib/pkp `edc3d36c74`: the remember cookie restored the user without
the session's own user id (finding A8, note f-a8).
Live-probed 2026-10-07 (Rules 5, 5a; OJS, OMP, OPS on `main`, fleets
freshly reset; a scratch Author signed in through the Login page with
the box left ticked; the check
`shared/playwright/checks/sync/pkp-lib-12780/remember-me.js`, its `s2`
read, deleted at A14's retirement, git history keeps it): the browser held the session cookie and `remember_web_…` (30
days); with the session cookie removed and the remember cookie kept,
which is what a browser close does under `session_expire_on_close`, the
profile (`…/user/profile`) and the submissions dashboard (`…/submissions`)
both landed on `login?source=…`, the header offering "Register Login",
the remember cookie still in the browser; no server-log line. The idle
limit ends the session the same way, so the same holds after it (code
read, with the 2026-10-04 unticked control above). Before/after on
`stable-3_5_0` OJS the same day: with lib/pkp at `771474347e` (before
the fix, `edc3d36c74`) the profile and `…/dashboard/mySubmissions`
loaded signed in after the same drop; at the pointer with the fix, the
Login page. Finding A14 (retired), note f-a14.
Live-probed 2026-11-01 (Rules 5, 5a; OJS, OMP, OPS on `main` and on
`stable-3_5_0`, there lib/pkp `c4c0aa8c52`, the six
alike, no server error; scratch accounts signed in through the Login
page; the `remember-me.js` and `fix-edges.js` checks of the same
folder, deleted with it): with the box ticked, the session cookie
removed and `remember_web_…` (30 days) kept, `…/user/profile` and the
submissions dashboard (`dashboard/mySubmissions`) opened signed in;
two ended sessions in a row both came back signed in, the remember
cookie's expiry unchanged from the one set at sign-in; unticked, the
Login page. The remembered sign-in ended, the next page the Login page:
after "Logout" (the cookie copied back in after it did not sign the
browser in), after the password was changed in another browser, and
after the account was disabled (the cookie gone). The browser that
saved an email change, or changed its own password on Profile ›
Password, stayed signed in after the session cookie was dropped; the
other browser of that password change got the Login page. In a second
browser signed in with the box ticked, the account's email-change save
elsewhere left the Identity tab loading signed in; unticked, the Login
page (User profile's Rule 6a). Default dataset, `rvaca` with the box
as the page shows it, the session cookie removed past the idle limit
(the kept walk
`shared/playwright/checks/issues/login-as-after-idle-limit-server-error/walk.js`):
Settings › Users & Roles opened signed in and "Login As" on "David
Buskins" impersonated him, the journal's home-page header then ending
"Search dbuskins" and the Login page going on to `dashboard/editorial`;
with the session cookie kept and the session aged instead, the header
read "Search rvaca" (note f-a8).
Live-probed 2026-10-15 (Rule 5a's page still open; OJS, OMP, OPS on
`main`, OJS on `stable-3_5_0`): after the same eight-day lapse with the
remember cookie held, a page load landed on the Login page while a
search on a page already open was refused (finding A16, note f-a16).
Walked 2026-11-02 (Rule 5a's tab left open; OJS, OMP, OPS on `main`
and on `stable-3_5_0`; `dbarnes` signed in with
the box ticked, every session's last activity moved back eight days;
kept script
`shared/playwright/checks/issues/users-search-session-ended-error-window/walk.js`,
`H19J_MODE=walk` and `dash`, `H19_COMBOS=ticked:idle`): a search typed
on Users & Roles or the Dashboard already open opened the "Error"
window; after "OK" a reload opened the page signed in, and the same
search then answered with no window, Users & Roles listing "Current
Users (0)" (finding A16, note f-a16).
Live-probed 2026-12-24 (Rules 5, 5a, 6; `K4/k4.js`, `PART=clock` and
`idle`): with an idle limit of one minute and a window of four, a ticked
sign-in visited every 30 seconds was still signed in at 270 and 300 seconds
with the remember cookie gone, and one returned to at 210 seconds still at
270; left alone, the Login page at 255. A password change on "Edit Profile"
moved that browser's remember cookie to 30 days after the change; an email
change left it. "Logout" in one browser: the account's other browser,
ticked, was signed in before its idle limit and got the Login page after
eight days without a visit, where the same return without the "Logout" was
signed in.

<a id="fn-d"></a>
**d** — `LoginHandler::signOut()` → `Validation::logout()`: invalidates the
session, then stores the departed user's username and email in the fresh
anonymous session; `LoginHandler::index()` prefills the form from those
values — live-probed 2026-07-31 (OJS, OMP) and 2026-08-01 (OPS): the box
shows the account's email address, even when sign-in had used the
username. The ends-only-this-browser clause driven live 2026-08-01 (OJS,
two browser contexts): signing out in one left the other's session of the
same account signed in. Redirect: back to the `login` page. Menu wiring:
`TopNavActions.vue` + `useUserAuth.getLogoutUrl()` — impersonating, the menu
link becomes `login/signOutAsUser` labeled `user.logOutAs` (Rule 15); there
is no second, plain-logout entry while impersonating.
Driven again 2026-10-15 (OJS, OMP, OPS on `main`, OJS on
`stable-3_5_0`, two runs each; kept script
`shared/playwright/checks/U01/J15/j15.js`, mode `logout-p`): after
"Logout" in one browser (the Login page, "Username or Email" prefilled
with the account's email), the other browser's Settings › Website ›
Plugins "Search", Settings › Users & Roles search and side-menu links all
answered as before, signed in, with no alert or window.
Driven again 2026-12-07 (Rule 6; A18; OJS, OMP, OPS on `main`, two runs
each, one account per role: `admin`, Journal Manager, Section Editor
(OMP Series Editor, OPS Moderator), Reviewer {OJS OMP}, Author, Reader;
kept script `shared/playwright/checks/U01/I07A/i07a.js`, `PART=signout`):
the initials menu listed "Change Language" (English, français), "Edit
Profile" and "Logout"; the public pages' list under the username,
opened as the Journal Manager and as the Reader (who lands on the
journal home page), listed "Dashboard", "View Profile" and "Logout".
Every "Logout" requested `login/signOut` with no parameter and landed on
the journal's Login page, "Username or Email" holding the account's
email address, for the Author signed in by email address too; a second
browser of the Journal Manager stayed signed in. After "Login As" the
initials menu read "You are currently logged in as {username}", "Logout
as {username}", "Edit Profile", "Logout as {username}" (both
`login/signOutAsUser`) and the public list "Dashboard", "View Profile",
"Logout as {username}", neither a plain "Logout". The back-office reads
were the same on `stable-3_5_0` (OJS, OMP, OPS, one run).
Live-probed 2026-12-24 (`K1/k1.js`, `PART=signout`): on this version's
public pages the menu under the username lists "Dashboard", "View Profile"
and "Logout", for the Site Administrator on the site's home "Administration"
too; "Logout" there lands on the Login page with the account's email
address in "Username or Email", a second browser staying signed in. While
impersonating, "Logout as {username}" stands in place of "Logout".

<a id="fn-e"></a>
**e** — `LoginHandler::lostPassword()` / `requestResetPassword()`:
confirmation `user.login.lostPassword.confirmationSent` on the generic
message page with back-link "Login"; mail sent via
`PKP\mail\mailables\PasswordResetRequested` (template key
`PASSWORD_RESET_CONFIRM`, from the site's contact, variable
`passwordResetUrl`; observed subject "Password Reset Confirmation").
Live-probed 2026-07-31: the confirmation sentence is identical whether or
not the address matches an account; delivery confirmed in all three apps. **Chain check**: the OPS `classes/mail/Repository::map()`
override (which omits some base mailables) *includes*
`PasswordResetRequested`, and all three apps seed the
`PASSWORD_RESET_CONFIRM` template in `registry/emailTemplates.xml` — no
app-side divergence.
Driven again 2026-12-07 (Rule 7; Fields "Lost-password page"; Side
effects; A19; OJS, OMP, OPS on `main`, two runs each, and `stable-3_5_0`
once; kept script `shared/playwright/checks/U01/I07A/i07a.js`,
`PART=lostpw` and `PART=altcha`): the confirmation read the same for
nobody@mail.test and for the account's address, and on the French page
"Une confirmation a été envoyée à votre adresse de courriel…" with "Se
connecter". Only the account's address got mail: "Password Reset
Confirmation" (from the French page "Confirmation de la
réinitialisation du mot de passe" OJS OPS, "Confirmation de
réinitialisation du mot de passe" OMP), from the principal contact name
("Open Journal Systems", "Open Monograph Press", "Open Preprint
Systems") at `admin@mail.test`, opening "We have received a request to
reset your password for the web site." (French "…pour le site Web .")
on the test installs, whose site `title` is empty. The template's
sentence carries `{$siteTitle}` in all three apps' `emails.po`; with a
Site Name saved it reads "…for the {name} web site." (Site settings,
its note td4). With the French contact name emptied, the French page's
mail still came from the English one. ALTCHA: none on the default
install; with `altcha_on_lost_password = On`, one invisible
`altcha-widget` on the lost-password page, its solved `altcha` field
posted, and the same confirmation and email. Without JavaScript the request
is refused (live-probed 2026-12-24): finding A20, note f-a20. The email
"Create New Reviewer" sends: note g.

<a id="fn-f"></a>
**f** — Link: `login/resetPassword/{username}?confirm={hash:expiry}` built
by the `PasswordResetUrl` mail trait;
`Validation::generatePasswordResetHash()` — HMAC over username + password
hash + last-login + expiry with `[security] salt`, expiry = now +
`reset_seconds` (default 7200). Any of password change or a new sign-in
changes the inputs, killing outstanding links (Rule 8). Form:
`PKP\user\form\ResetPasswordForm` (`user/userPasswordReset.tpl`, fields
"New password"/"Repeat new password"; `FormValidatorLength` against the
site's `minPasswordLength`, `FormValidator` for the empty box and
`FormValidatorCustom` for the match, nothing else). Invalid hash
→ `displayInvalidHashErrorMessage()` (`user.login.lostPassword.invalidHash`);
unknown username → redirect to `lostPassword`. Success message
`user.login.resetPassword.passwordUpdated`; `Auth::logoutOtherDevices()`
ends the account's other sessions; no session is created for the resetter.
Live-probed 2026-07-31: tampered, expired and already-used links all answer
the invalid-link page; an unknown-username link lands on the lost-password
form; saving leaves the user signed out and the new password works
(default-install hint under the field: "The password must be at least 6
characters."). The form's tab title: live-probed 2026-10-04 (OJS, OMP,
OPS; the issues session's walk), the first display's tab reads "Reset
Password | {context name}"; the raw key it once showed is finding A3
(retired, note f-a3); the title and heading lost after a refused "Save"
are finding A11. Live-probed 2026-12-24 (`K2/k2.js`, `PART=reset` and
`forced`): five characters answered "The password must be at least 6
characters." and two different entries "The passwords do not match.", each
under "Errors occurred processing this form:"; leaving the page half filled
raised the browser's own question; a flagged account that reset its
password through the link signed in next with no "Change Password".

<a id="fn-g"></a>
**g** — Flag: `user.mustChangePassword`. Set on screen by the Site
Administrator's Hosted Journals wizard › "Users" (legacy `UserGridHandler`
→ `PKP\controllers\grid\settings\user\form\UserDetailsForm`,
`common/userDetails.tpl`, labels `grid.user.mustChangePassword` /
`grid.user.mustChangePasswordDescription`; the wizard is an
Administration page, so the role gate refuses a Journal Manager) and by
the review stage's Create New Reviewer form (`CreateReviewerForm`), which
sets it on the account it creates and emails a generated password; the
journal's Users & Roles "Edit" page carries no password control (finding
A5). Read in the code, not driven: the Users XML import
(`UserXmlPKPUserFilter`) also flags the accounts it creates (a
`must_change="true"` password, or a password hash it has to replace),
never an existing account. `LoginHandler::signIn()` — a flagged user's
successful credential check immediately logs the fresh session out again and redirects
to `changePassword/{username}`; `PKP\user\form\LoginChangePasswordForm`
(`user/loginChangePassword.tpl`, instructions
`user.login.changePasswordInstructions`; checks: current password via
`Validation::checkCredentials()`, min length, match); `savePassword` clears
the flag, calls `Auth::logoutOtherDevices()`, signs the user in
(`Validation::login`) and `sendHome()`s them. Live-probed 2026-07-31 (OJS;
OMP byte-identical): the divert, the wrong-current-password error verbatim,
sign-in on completion (a reviewer lands on their reviewer dashboard) and a
normal next sign-in; the submit button is labeled "OK". Live-probed
2026-09-28 (OJS, OMP, OPS; two runs each; scratch contexts, `admin`
signed in; Rules 11, 11a): the wizard's "Users" tab offers "Search" and
"Add User", its rows "Email", "Edit User", "Disable User", "Remove",
"Login As", "Merge User". An account added with the box left ticked, and
an existing account ticked on "Edit User" and saved with "OK", both divert
at their next sign-in at the journal's Login page to
`login/changePassword/{username}` ("Change Password", "You must choose a
new password before you can log in to this site. Please enter your
username and your current and new passwords below…"); a wrong current
password answers "Errors occurred processing this form: The current
password you entered was incorrect." at `login/savePassword#formErrors`;
completing lands on the author's My Submissions, as does the next
sign-in with the new password; an account added with the box unticked
lands on My Submissions at once. "Cancel" after ticking closes the window
with no question. Other sessions: the account signed in in a second
browser before the flag stayed signed in after the flag alone (My
Submissions), and its next page after the change was completed in a
third browser was the Login page, where signing in again worked. The
Users & Roles row's "Edit" (`management/settings/user/{id}`, "Invite user
to take a role") shows no password control and no mention of one, opened
by `admin` or by the scratch Journal Manager; the manager typing the
wizard's address (`index/admin/wizard/{id}`) gets the site-level
access-denied page. Every wizard load also answered a server error on the
Plugin Gallery's list (`plugin-gallery-grid/fetch-grid`, 500), which is
[Plugins management's A1](U62-plugins-management.md#a1); the users flow
itself was unaffected.
Live-probed 2026-10-06 (Rule 11; OJS, OMP, OPS; two runs each; scratch
accounts flagged by `admin`): at the site-level Login (`index/login`) a
flagged account's correct credentials diverted to
`index/login/changePassword/{username}`, headed "Change Password" with
the same explanation, the tab reading "Change Password | Open Journal
Systems" ("… | Open Monograph Press", "… | Open Preprint Systems");
completing it landed on the site's `index`, the public header naming the
account. At a journal's Login the divert left the browser signed out
(the journal's `dashboard/editorial` typed next gave the Login page with
`source`); completing it landed a reviewer {OJS OMP} on
`dashboard/reviewAssignments` ("Action Required by me") and a Moderator
(OPS) on `dashboard/editorial` ("Assigned to me").
Live-probed 2026-12-23 on the development line (fields "New password";
Settings "Minimum password length"; OJS, OMP, OPS; two runs each; kept
script `shared/playwright/checks/U60/I3-1223/check.js`): with the site's
minimum at 9 the page refused eight characters and accepted nine.
Live-probed 2026-12-24 (Rules 11, 11a; Fields "Change Password form";
`K2/k2.js`, `PART=forced`): the refusals and the question on leaving as on
"Reset Password" (note f), the heading "Change Password" staying; "Add User"
opens with the box ticked, and an account added with it unticked signed in
straight away. "Create New Reviewer" {OJS OMP} sent "Registration as
Reviewer with {journal name}" with the generated password; with "Do not send
email to Reviewer." ticked the account was flagged and got no email. On the
workflow page around that form the browser logged a script error, "Cannot
read properties of null (reading 'innerWidth')", known as
pkp/pkp-lib#13765, with no effect on the steps. What the divert forgets:
finding A22, note f-a22.

<a id="fn-h"></a>
**h** — Ops `signInAsUser/{userId}` and `signOutAsUser`
(`LoginHandler::authorize()`: `RoleBasedHandlerOperationPolicy` — Manager or
Site Administrator — for `signInAsUser`). Reach test:
`Validation::getAdministrationLevel(target, current)` must be
`ADMINISTRATION_FULL` — target is a site admin → PROHIBITED for everyone;
current is site admin → FULL; else current needs the Manager role and the
target's every group must sit in the manager's managed contexts (a
cross-context holding → PARTIAL/PROHIBITED). Denial page: error template
with `manager.people.noAdministrativeRights` (bullet list of causes),
back-link to `management/settings/access`. Self-impersonation is refused in
both the guards and the handler. Session switch:
`PKPSessionGuard::signInAs()` — stores the original user id as
`signedInAs` and migrates the session to the target; `signOutAs()`
restores. Live-probed 2026-07-31
(row menus identical in all three apps): Login As present on an author's
row for the administrator and the manager, absent on one's own row and —
for the manager — on a Site Administrator's row; the cross-journal case
hides the row action, and the typed address answers the denial page, whose
back link is labeled "All Enrolled Users". The Manager role behind the
policy and the reach test (`ROLE_ID_MANAGER`) is the one the Journal
Manager, Editor (`editor.diana`, scenario 8's actor) and Production editor
groups carry in OJS's and OMP's `registry/userGroups.xml`; OPS's registers
only its manager with it.
Live-probed 2026-09-28 (OJS, OMP; two runs each; scratch context): a
Production editor participant is offered "Login As" on the Author's and
the Section editor's Participants-panel rows (menu "Edit", "Notify",
"Login As", "Remove"), the confirmation reads as in Rule 12, and OK
impersonates; OPS seeds neither group, and its Preprint Server Manager and
`admin` get the same.
Live-probed 2026-12-24 (Rules 14, 14a, 14b; `K3/k3.js`, `PART=rows`, `deny`,
`enter`, `history`): the rows of Users & Roles, the Participants panel and
the Reviewers table read as each manager-level role and as `admin`; no role
below manager level is offered the action. The lists do not share the reach
test. `getAdministrationLevel()`, behind the action itself and behind
`Validation::canUserLoginAs()`, counts roles still held (`withActive()`);
Users & Roles reads `Repo::user()->permissionMapForManager()`, which does
not filter ended roles, and offers a Site Administrator every row but their
own (findings A23, A24). Neither Chromium's nor Firefox's history lists
`login/signInAsUser/{id}`, which redirects at once; the row's "Edit" address
ends in the same id. "Login As" also worked on a disabled account, on one
with no current role and on a flagged one, which was not sent to "Change
Password".

<a id="fn-i"></a>
**i** — Offering surfaces and their guards, all confirming with
`grid.user.confirmLogInAs` / title `grid.action.logInAs` ("Login As"):
(1) Users & Roles rows — `UserAccessManager` (`useUserAccessManagerConfig`:
offered when not the current user and the row's server-computed permission
allows; the server computes it per note h; no impersonation-active check —
finding A4); redirect `login/signInAsUser/{id}` with no return address, so
it lands per Rule 3.
(2) Workflow Participants panel rows — `ParticipantManager`
(`Actions.PARTICIPANT_LOGIN_AS`, guard `participant.canLoginAs`); redirects
into the same submission as the target (authors → the My Submissions
workflow view; editorial roles → the editorial one).
(3) Reviewers table rows {OJS OMP} — `ReviewerManager`
(`Actions.REVIEWER_LOGIN_AS`, guard `reviewAssignment.canLoginAs`); plain
redirect, landing per Rule 3. OPS ships no reviewer surface (no review
stage), so this offering simply does not exist there.
(4) Administration → Hosted Journals → journal settings → Users tab —
legacy `UserGridRow` LinkAction `logInAs`, guarded by the note-h reach test
**and** `!Validation::loggedInAs()`; mid-impersonation the grid itself is
unreachable (the impersonated non-administrator fails Administration's role
gate — live-probed 2026-07-31), so that extra guard is not observable on
screen (finding A4). Live-probed 2026-12-24 (`K3/k3.js`, `PART=wizard` and
`second`): "Login As" from that list, the return to the journal's Dashboard,
the access-denied page at Administration while impersonating; and, wearing a
manager, "Login As" still in the Reviewers table's row menu {OJS OMP}.
Live-probed 2026-07-31 across surfaces: the confirmation dialog is
verbatim-identical everywhere in all three apps; every Participants-panel
row but the viewer's own offers the action; the Reviewers table carries it
on OJS and OMP and does not exist on OPS (the Participants panel present
there as the positive control); the hosted-journals grid offers it on all
three. Impersonating the author lands on the author's own view, which
renders no Participants panel — that exit is the user menu (scenario 8).

<a id="fn-j"></a>
**j** — Indicators: `TopNavActions.vue` — the impersonator's own initials
as the muted base avatar with the target's `InitialsAvatar` overlaid
(`is-warnable`; DOM-verified 2026-08-01 against the component's bindings),
menu text
`manager.people.signedInAs` ("You are currently logged in as {$username}")
+ `user.logOutAs` ("Logout as {$username}"). Participants panel:
`ParticipantManager.vue` renders a warnable "Logout as" list entry when
`isUserLoggedInAs`; `useUserAuth.getLogoutAsUrl()` returns to the same
submission when a workflow page is open, else plain `signOutAsUser` →
home. Live-probed 2026-07-31: the menu shows the impersonated account's
username ("You are currently logged in as author.alex" / "Logout as
author.alex" while the administrator impersonated author.alex); the
Participants-panel entry shows the impersonated user's full name ("Logout
as Ravi Section Editor"); no plain Logout entry exists alongside. Typing
the plain sign-out address mid-impersonation ends the whole session — the
browser lands signed out on the Login page (Rule 15). Re-probed 2026-09-28
(OJS, OMP, OPS; two runs each; a scratch Production editor and `admin`,
on OPS the Preprint Server Manager and `admin`, on a scratch submission in
Production): wearing the Section editor, the panel's first entry is the
button "Logout as Sid Sectioned" (the full name) while the user menu reads
"Logout as {username}"; wearing the Author, the browser lands on
`dashboard/mySubmissions?workflowSubmissionId=…` (OPS on its Title &
Abstract entry) with no Participants panel, the menu reading "You are
currently logged in as {username}", "Logout as {username}", "Edit
Profile", "Logout as {username}". Both exits return to the impersonator's
view of the same submission, with a plain "Logout" in the menu again.
Re-probed 2026-10-06 (Rule 13; OJS, OMP, OPS; two runs each; `admin`
wearing `author.alex` and a scratch Journal Manager): the menu's two
"Logout as {username}" entries, before and after "Edit Profile", both
lead to `login/signOutAsUser`. The impersonation a sign-in that
re-saves the account's password ends (Rule 15a): finding A15, note f-a15.
Live-probed 2026-12-24 (Rules 13, 13a; `K3/k3.js`, `PART=enter` and `flow`):
the back office's menu as above; on the public pages, wearing a Reader, an
account with no current role and (OJS) a Subscription Manager, the header
shows the impersonated username alone, its menu "Dashboard", "View Profile",
"Logout as {username}".

<a id="fn-k"></a>
**k** — `AdminHandler::authorize()` adds `PKPSiteAccessPolicy` (the Site
Administrator role) and refuses a request under a journal's address
("Access denied.", note td1); no other policy stands before an Administration page. The `[security]` section
of `config.TEMPLATE.inc.php` has no key for asking the password again, and
`pages/admin/index.php` routes no page for it. Live-probed 2026-08-01: a
Journal Manager typing Administration addresses gets the role denial.
**Chain check**: no app has a `pages/admin/` directory —
`PKP\pages\admin\AdminHandler` is fully shared.

<a id="fn-l"></a>
**l** — `PKPUserHandler::authorizationDenied()` (redirect target of
`PKPPageRouter`'s denial path): signed out → `Validation::redirectLogin()`;
signed in → generic message page rendering the denial sentence (locale key
passed as `message`, sanitized to key characters). **Chain check**: each
app subclasses `PKP\pages\user\PKPUserHandler` as `APP\pages\user\UserHandler`
— OJS adds subscription/payment ops (owned by *Subscriptions & open access
control*), OMP adds nothing, OPS overrides only an incomplete-setup check;
none touches `authorizationDenied` or the ops in this spec. Live-probed
2026-07-31 (all three apps): the signed-in denial reads "The current role
does not have access to this operation."; signed out, the same address
shows the plain Login page and continues to the requested screen after
sign-in. The page is `frontend/pages/message.tpl` with no `pageTitle`
assigned, the frame of
[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md) Rule 26a and its
[A3](U08-navigation-menus-and-site-chrome.md#a3): live-probed 2026-10-03 on
OJS, OMP and OPS `stable-3_5_0` (kept script
`shared/playwright/checks/issues/access-denied-page-no-heading/walk.js`),
and 2026-10-02 on the OJS development line by an Author, a Reviewer and a
section editor typing the role-invitation address
`invitation/create/userRoleAssignment` (kept script
`shared/playwright/checks/U06/S02/s02.js`): an empty `h1`, the breadcrumb
"Home /", HTTP 200 after a redirect. The empty browser tab on the site's
own addresses: note td6.

<a id="fn-m"></a>
**m** — `config.inc.php` `[security]`: `force_ssl`, `force_login_ssl`
(login pages redirect to https when set; `signIn` bounces back to http
after, when only login is forced), `session_check_ip` (default On —
`PKPAuthenticateSession` middleware compares the session's login IP each
request and logs out on mismatch), `encryption` (legacy hash migration —
old md5/sha1 hashes are transparently re-hashed on successful login),
`session_expire_on_close`, `remember_me_lifetime`, `salt`,
`api_key_secret` (API keys — *User profile*), `reset_seconds`,
`allowed_html`/`allowed_title_html` (near-infrastructure sanitizer lists),
`plugin_gallery_urls` (commented out; consumed by *Plugins
management*). `[general] session_lifetime` = idle days.
Sessions live server-side in the database; the expire-sessions tool is
`AdminHandler::expireSessions()` (*System administration & jobs*).
Live-probed 2026-10-15 (Rule 18; OJS, OMP, OPS on `main`, OJS on
`stable-3_5_0`, two runs each): after "Expire User Sessions", the
manager's side-menu link and a reload landed on the Login page; a search
on a page already open was refused instead (finding A16, note f-a16).
Live-probed 2026-12-24 (Rule 18; Settings; `K4/k4.js`, `PART=address`,
`search`, `ssl`, `keys`, each on a server of its own with the key under
test): with `session_check_ip` on, a changed address led a typed address, a
link and a reload to the Login page, the box ticked or unticked; with it off
the sign-in held. With
`force_login_ssl` the Login and "Register" pages moved to https, the
journal's home page stayed on http and the sign-in returned to http, or
stayed on https when it went on to a held page; with `force_ssl` every page
moved to https (the repeated query: finding A25, note f-a25). A reset link
asked for before `salt` was changed opened as expired, and with the old
value back showed the form.

<a id="fn-n"></a>
**n** — `minPasswordLength`, a field of `PKPSiteConfigForm`
(Administration → Site Settings → "Site Setup" → "Settings", where the
"Site Name" stands too); 6 from the installer
(`PKPInstall::MIN_PASSWORD_LENGTH`). The tab is
offered by `AdminHandler::siteSettingsAvailability()` (`siteConfig`) only
when the number of the site's contexts is not one. Read by
`ResetPasswordForm` and `LoginChangePasswordForm`. The form itself is the
*Site settings* feature's.

<a id="fn-s"></a>
**s** — Scenario seeding: the seeded test journal/press/server
(`publicknowledge`) and roster accounts (passwords = username doubled;
`admin`/`admin`). Scenario 1 `editor.diana` (OPS enrols no Editor: the
Moderator `sectioneditor.ana` stands in), the Reader `reader.rosa`, and
`manager.maya` for the Users & Roles read (Settings › Users & Roles ›
Users of the seeded journal, the "Current Users" table searched by the
Editor's given name; no column carries `dateLastLogin`, finding A9); the
second journal that makes the site multi-journal is a `POST
scenarios/context` with the test's tag and no `users[]`, the site-level
Login page being `index/login`; the browser restart is tooling: a fresh
browser context that carries over only the signed-in context's cookies
holding an expiry date, as a real restart does. Scenarios 2–3 any roster
account / `editor.diana`; scenario 2's second browser is a second browser
context signed in as the same account before "Logout" is pressed, its
third a browser context signed in as `reader.rosa` (a Reader on all
three seeded contexts) on the seeded journal's home page, whose header
is the Default theme's in each app, and
scenario 3's submission is a `POST scenarios/submission` on the seeded
journal (OPS: a scratch server's, a throwaway `manager` of it signing
in); its other roles are `author.alex`, `reviewer.julia` {OJS OMP},
`reader.rosa` and `manager.maya` (OPS: the scratch server's own `author`,
`reader` and `manager`), and the tab's address is the one `K1/k1.js`
typed (note b); its Dashboard address is the journal's `…/dashboard` (Rule 4 holds
it with a final slash or the language in it too), and the address
behind "Logout as" is `…/login/signOutAsUser` (note d), each typed
signed out, after a "Logout".
Scenarios 4–5 a throwaway `author` on a scratch journal (`POST
scenarios/context` with `users: [{username, roles: ['author']},
{username, roles: ['reader']}]`; the `reader` exists to be "another
account": the Login As address scenario 4 types is
`login/signInAsUser/{id}` with that user's id from the context response,
built by hand, as Rule 14b says), with mail observed in the test mail catcher
by the throwaway address; nobody@mail.test holds no account on the test
installs (every account's address is `<username>@mail.test`) and its
silence is read after the account's own email arrived; scenario 4's
second browser is a second browser context signed in as the throwaway
before the reset is saved, and the tab it reads on "Reset Password" is
the page's title, the journal's name being the scratch journal's;
scenario 5's fresh link is a second
lost-password request for the same address. Recovered1 and Recovered2
stand for passwords tagged per run; the minimum of 6 is the install's
default. The question about leaving is the browser's `beforeunload`
dialog, raised once the typed box has been left with Tab (`K2/k2.js`,
`leaveTyped`). Scenario 5's second Author is a throwaway `author` of the
same journal: the link is asked for and read from the mail catcher, then
`admin` merges the account into another throwaway with "Merge User", in
the "Settings wizard" › "Users" list, with no database step (`K2/k2.js`,
`mergedAccount`). Scenario 6 three scratch
reviewers created via Create New Reviewer, one after the other, on a
scratch submission in review (`POST
scenarios/context` with a throwaway `editor` and `author`, `POST
scenarios/submission` with `decisions: ['sendExternalReview']`); each
generated password is read from the test mail catcher, and `pell`'s
silence after the other two emails arrived; the body's `nova`,
`orin`, `pell` and their @mail.test addresses stand for usernames and addresses
the suites tag per run, as Changed1 and Changed2 stand for passwords
tagged per run (never flag a shared roster account: cached sign-ins of
other tests would break); the second reviewer signs in at `index/login`,
the scratch journal beside `publicknowledge` being what makes the site
multi-journal; OPS, which has no Create New Reviewer, runs the
site-level forced change in scenario 13. Scenario 7 `admin` impersonating `author.bea` (Bea Author,
initials "BA"), not `author.alex`: `admin` and Alex Author both print
"AA", and the top bar's two sets of initials must differ to be read
apart. Test run 2026-10-08 (OJS, OMP, OPS): the top bar showed the
administrator's "AA" muted with "BA" overlaid in the warning color. The
sign-out address is the href behind the user menu's "Logout" entry
(`login/signOut`), captured before the first Login As; the
administrator's own row is found by searching Users & Roles for `admin`;
its Reader is `reader.rosa`.
Scenario 8 `editor.diana` on a scratch submission
in the seeded journal's Articles section, which auto-assigns the section's
editors (`sectioneditor.ana` as the Section Editor participant), with
`author.alex` as submitter and the reviewer variant with `reviewer.julia`
(`reviewRounds: [{reviewers: [{username: 'reviewer.julia', status:
'accepted'}]}]`); the Journal Manager is `manager.maya`, the out-of-reach
account a throwaway `reader` of a `POST scenarios/context` scratch
journal: a scratch user holds roles only there, outside `manager.maya`'s
journals, while `admin` is enrolled as a manager in every scratch context
and so never finds a user out of reach; the number in the address is that
user's id from the context response, and the Author's address is
`login/signInAsUser/{id}` with the id the row's "Edit" address ends in,
which the suites read from the request "Login As" makes on the Author's
row (no return address on the Users & Roles surface, note i). On OPS the
seeded server's section stores no abstract word limit, so the Author's
landing there is covered by the "Error" window of note td5. OPS therefore
seeds the submission on a scratch server (`POST scenarios/context` with
`sections: [{abbrev: 'PRE', title: 'Preprints', wordCount: 0}]` and a
throwaway `manager`, `sectionEditor`, `author` and `reader`), names the
manager and the section editor in the submission's `participants[]`, and
has that manager do the Editor's steps, as `K3/k3.js` did; the Journal
Manager's two bullets run as `manager.maya` on the seeded server, the
out-of-reach account being the scratch server's `reader` and the Author
`author.alex`. Scenario 4's
account caveat: resetting a roster password must be undone or done on a
scratch user for the same reason as 6. Scenario 9 two throwaway `author`s
on a scratch journal (`POST scenarios/context` with `users:
[{username, roles: ['author'], disabled: true}, {username, roles:
['author']}]`): the `disabled` key disables the first as Settings ›
Users & Roles › the row's "Disable User" does with the reason box left
empty (the key is refused on a roster account, which every worker
shares); the scratch journal beside `publicknowledge` makes the site
multi-journal, and the site-level Login page is `index/login`; the
Journal Manager is a throwaway `manager` of the same request, and the
account with no current role an entry with `roles: []` and `pastRoles:
[{role: 'author'}]`. The
reason case is Users management's scenario 3, whose Journal Manager
types the reason on screen. Scenario 10 `admin`/`admin` and
`manager.maya` on the seeded journal, on the suites' own servers and
configuration (note td1 has the same with `password_timeout` set); the
scratch journal is a `POST scenarios/context` with the test's tag, whose
presence also gives Site Settings its "Settings" tab (note n);
Administration's address is `index/admin`, and under a journal
`{journal}/admin`. Scenarios 11 and 12: a `POST scenarios/context` scratch journal
with `users: [{username, roles: ['manager']}, {username, roles:
['author']}]`, each browser a browser context signed in through the
scratch journal's Login page with the box as the scenario says (never a
roster account: a remembered sign-in and its ending are the account's
own, and other tests share the roster). "The session ended" is tooling,
as the 2026-11-01 walks did it (the check
`shared/playwright/checks/sync/pkp-lib-12780/remember-me.js`, git
`b998b772^`; note c): the browser context's session cookie removed and
its `remember_web_…` cookie kept, which is what a browser close does on
an installation configured with `session_expire_on_close`, the idle
limit ending the session the same way; no scenario key is involved.
Scenario 11's Dashboard is `…/dashboard/editorial`, "Edit Profile"
`…/user/profile`, the public header's user menu showing the manager's
username, and the "Login As" target is the scratch Author, wholly
within the manager's journals (Rule 14). Scenario 12's new address and
Remembered1 stand for an address and a password the suites tag per run;
"Edit Profile"'s address is `…/user/profile`; the Journal Manager is
the scratch journal's own, signed in in a third browser context, and
"Disable User" leaves "Reason for disabling user" empty, as scenario
9's `disabled` key does. Scenario 13 a scratch journal with two throwaway
`author`s (OPS: three), flagged on screen by `admin` as the bullet says,
since no `users[]` key flags an account; the second browser's sign-in is
the first Author's first, so that the password is stored in its current
form before the flag (Rule 15a). Changed3 to Changed5 and Recovered3
stand for passwords tagged per run, and the emailed link is read from the
test mail catcher.

<a id="fn-a1"></a>
**f-a1** — `maxlength="32"` hardcoded on the password inputs of
`userLogin.tpl`, `loginChangePassword.tpl` (username
and password), `userPasswordReset.tpl`; no matching cap exists at
registration/reset time beyond it (the reset form itself caps typing at
32). An over-long password comes from accepting an invitation, whose
wizard's password box has no limit (live-probed 2026-12-24, `K1/k1.js`,
`PART=long`: 42 characters kept, the sign-in then refused), or from a seeded
or imported account. Live-probed: typing 34
characters leaves 32 in the box and sign-in fails with the generic error
(OJS and OMP, 2026-07-31); the same cap observed on the reset form
(2026-07-31). Walked on `stable-3_5_0` too by the issues session, OJS, OMP
and OPS (OJS `c1cee76b95`, OMP `9c5e24246c`, OPS `38b61882d3`).
Issue report: [pkp-e2e#795](https://github.com/pkp/e2e/issues/795) ([docs/issues/U03-A7-password-boxes-keep-32-characters.md](../../../../docs/issues/U03-A7-password-boxes-keep-32-characters.md)) (with [User profile A7](U03-user-profile.md#a7)).

<a id="fn-a2"></a>
**f-a2** — `userLogin.tpl`: `<input type="checkbox" name="remember" ...
checked="$remember">` — the attribute value is literal text, not a template
substitution, so the `checked` attribute is always present and the browser
renders the box ticked regardless of any prior choice. Live-confirmed
2026-07-31: pre-ticked on a fresh Login page in OJS, OMP and OPS.
Live-probed 2026-09-29 (OJS, OMP, OPS; two runs each): a sign-in refused
with the box unticked shows the form again with it ticked.
What the tick costs since lib/pkp `c4c0aa8c52` (2026-10-31): driven
2026-11-01 on OJS, OMP and OPS `stable-3_5_0` (note c), and walked there
again 2026-11-02, a ticked sign-in comes back signed
in after its session ended, within the remember cookie's 30 days from
the sign-in; an unticked one meets the Login page. Driven again 2026-12-24,
with the password change that starts the 30 days anew: notes c and td9.
The five themes were read in their `stable-3_5_0` templates, not installed.
Issue report: [pkp-e2e#820](https://github.com/pkp/e2e/issues/820) ([docs/issues/U01-A2-keep-me-logged-in-always-ticked.md](../../../../docs/issues/U01-A2-keep-me-logged-in-always-ticked.md)).

<a id="fn-a3"></a>
**f-a3** — Live-probed 2026-07-31 (OJS) and 2026-08-01 (OPS; the form's
template is shared — now observed on both, not just inferred): the
browser tab on the set-a-new-password form shows the raw locale key
`user.login.resetPassword` while the page heading renders "Reset Password"
— the page-title string reaches the tab untranslated
(`user/userPasswordReset.tpl`).
Retired: fixed by pkp/pkp-lib#13132 (lib/pkp `4008527d5d`, committed
2026-08-27). Walked 2026-10-04 on OJS, OMP and OPS, `main` and
3.5, the default dataset: the reset page's first display has the tab
"Reset Password | Journal of Public Knowledge" (the press's and the
server's names on OMP and OPS) and the heading "Reset Password" (the
issues session's kept walk,
`shared/playwright/checks/issues/refused-password-form-tab-loses-name/walk.js`,
its `resetShown` read; finding A11's report).

<a id="fn-a4"></a>
**f-a4** — The Vue Users & Roles config (`useUserAccessManagerConfig`)
offers the action when `getCurrentUserId() !== user.id && user.canLoginAs`;
the server-computed `canLoginAs`
(`user/maps/Schema::getPropertyCanLoginAs`) checks only the note-h reach
test and never consults the impersonation state. The legacy grids all
guard it — `UserGridRow`, `StageParticipantGridRow.php:115` and
`ReviewerGridRow.php:180` require `!Validation::loggedInAs()`. Of the three only `UserGridRow` is still in
use, behind the "Settings wizard" › "Users" list, which cannot be reached
while impersonating (note i (4)). Live-probed 2026-07-31: the
offering appears mid-impersonation in all three apps; the second
impersonation was driven on OJS. Non-nesting driven 2026-08-01 (OMP;
`PKPSessionGuard::signInAs()` is shared): the second call overwrites the
stored `signedInAs` id with the intermediate user's, so `signOutAsUser`
restores the intermediate user and no impersonation state remains.
Re-probed 2026-08-25 (OJS): the Vue Participants panel offers "Login As"
on another participant's row mid-impersonation too (its action config,
`useParticipantManagerConfig`, gates only on `participant.canLoginAs`).
Fix per review: return false from `getPropertyCanLoginAs` when
`Validation::loggedInAs()` is active, so every Vue consumer inherits the
legacy rule.
Walked on `stable-3_5_0` 2026-10-04, OJS, OMP and OPS (OJS `c1cee76b95`,
OMP `9c5e24246c`, OPS `38b61882d3`), with the same outcome.
Issue report: [pkp-e2e#824](https://github.com/pkp/e2e/issues/824) ([docs/issues/U01-A4-second-login-as-strands-operator.md](../../../../docs/issues/U01-A4-second-login-as-strands-operator.md)).

<a id="fn-a5"></a>
**f-a5** — Flag `user.mustChangePassword`. Live-probed 2026-07-31 (OJS,
OMP): the users list row's "Edit" opens the invite-style wizard, which
carries no password-related control; no other users-screen path offers
one (corrected below). The review stage's Create New Reviewer form (`CreateReviewerForm`)
sets the flag on the account it creates and mails a generated password
(driven live — scenario 6's seeding path). 3.4 comparison (2026-08-25,
review; read from the code): in OJS 3.4.0 the users grid's Edit User (`UserGridHandler::editUser` →
`UserDetailsForm` → `common/userDetails.tpl`) rendered the checkbox for
EXISTING accounts — `readUserVars` includes `mustChangePassword`
unconditionally and `execute` writes it for any user; the true-by-default
initData applies to new accounts only — establishing the regression.
Corrected 2026-09-28, after the 2026-08-25 review (live-probed OJS, OMP,
OPS; two runs each; note g): the legacy user-details form
(`UserDetailsForm` + `userDetails.tpl`) is still linked, from the Site
Administrator's Hosted Journals wizard › "Users" grid, on "Add User" and
"Edit User", and flags new and existing accounts. The entry's earlier
wording ("no current users screen offers the flag … staff cannot require a
password change on an existing account") was wrong for the Site
Administrator; it now names the journal's own screen, which still has no
control (opened by `admin` and by a Journal Manager), and the question
narrowed with it. The reviewed loss stands for that screen, the one 3.4
gave Journal Managers.

<a id="fn-a8"></a>
**f-a8** — Live-probed 2026-08-25 (OJS): with an aged storage-state session
(cookies from before a test-database reset; authenticated pages still
render), `GET login/signInAsUser/{id}` answers HTTP 500 —
`LoginHandler::signInAsUser` passes `$sessionGuard->getUserId()` (null in
that state) into the int-typed second parameter of
`Validation::getAdministrationLevel()`. Controls the same day: anonymous
GET → 302 to Login; freshly signed-in session → impersonation proceeds
(200 → dashboard). Fix per ruling: treat an unresolvable session user as
signed out (redirect to Login) before the administration-level check.
That first lead, a session that outlived a database reset, gave the same
error line; that it is the same state stays unverified. Live-probed
2026-10-04 (OJS, OMP, OPS on `main` and `stable-3_5_0`; default dataset; kept script
`shared/playwright/checks/issues/login-as-after-idle-limit-server-error/walk.js`,
the idle limit stood in for as in note c): after a "Keep me logged in"
sign-in lapses, "Login As" on the Users & Roles row "David Buskins"
answers HTTP 500 with an empty body at `login/signInAsUser/{id}`, the log
reading `Validation::getAdministrationLevel(): Argument #2
($administratorUserId) must be of type int, null given`; the hand-built
address for `admin`, out of the manager's reach, answers the same 500.
The cause is `PKPSessionGuard::getUserId()`: Laravel's recaller restores
the user, but `setUserDataToSession()` never runs on that path, so PKP's
own `userId` session key is null and `Validation::isLoggedIn()` reads the
user as signed out (the public header and the Login page, Rule 5a).
Control: signed out and in again, the same "Login As" impersonates.
From lib/pkp `edc3d36c74` (2026-10-06) nothing read the remember cookie,
so the lapsed sign-in was signed out on every page (live-probed
2026-10-07, notes c and f-a14) and the half-signed-in state did not
arise; the "Login As" walk above was not re-run then.
Retired: fixed by pkp/pkp-lib#12780's fix commit, lib/pkp `c4c0aa8c52`
(2026-10-31), whose
`PKPSessionGuard::userFromRecaller()` sets the session's own user id
for a user the cookie signs back in (note f-a14). Walked 2026-11-01 on
OJS, OMP and OPS, `main` and `stable-3_5_0`, each on a dataset fleet
(the kept walk above, its default steps with `gone`, `nb` and `dash`;
no server error): `rvaca` signed in with the box as the page shows it,
the session cookie removed and every session aged past the idle limit;
Settings › Users & Roles opened signed in; "Login As" on "David
Buskins" asked the Rule 12 question and, on OK, landed on his
`dashboard/editorial`, the home page's header ending "dbuskins" and
the Login page going on to the Dashboard. `nb`: signed out, the "Login
As" address for him gave the Login page with it as `source`; the
hand-built address for `admin` gave "People", "Sorry, you do not have
administrative rights over this user…" (Rule 14); unticked, the same
lapse gave the Login page. `dash`: the bare Dashboard address led
`rvaca` to `dashboard/editorial`, the public header ending "rvaca".
Issue report: [pkp-e2e#828](https://github.com/pkp/e2e/issues/828) (closed 2026-11-01, fixed by `pkp/pkp-lib#12780`); the report was deleted then (git history keeps it).

<a id="fn-a9"></a>
**f-a9** — `dateLastLogin`, set by `Validation::registerUserSession()` and
read only by `Validation::generatePasswordResetHash()` (note f). Test run
2026-09-13 (OJS, OMP, OPS, the suites' scenario 1 as `manager.maya`):
Settings › Users & Roles › Users ("Current Users (N)", the shared
ui-library `UserAccessManager` table) carries the column headers "Name",
"Email", "Roles", "Start Date", "Affiliation", "More Actions", the Editor's
row reading "Diana Editor editor.diana@mail.test Journal editor 2026-09-13"
(OMP "Press editor"; OPS the Moderator "Ana Section Editor … Moderator"),
the date being the role's start; the row's "Edit" leaves for
`management/settings/user/{id}`, the invitation wizard, showing Email,
ORCID iD, Given Name, Family Name, Affiliation, "View more details" and the
role rows with "Start Date" / "End Date"; the list's own fetch
(`api/v1/users`) carries no `dateLastLogin`, the ui-library has no consumer
of the field outside its mocks, and Administration's index links no users
list. The suites assert the row and the six headers and the date neither
way.

<a id="fn-a10"></a>
**f-a10** — `PKP\controllers\grid\settings\user\form\UserDetailsForm`:
`initData()` sets `mustChangePassword` (true) only for a new user and never
loads the stored flag for an existing one, so `common/userDetails.tpl`
renders the box unticked; `readInputData()` reads the box and `execute()`
writes `setMustChangePassword()` from the posted value for every user.
Unchanged since the users grid was ported from OMP (pkp-lib `cca31520cc`,
2013-02-14; `git log -S` on the checkout). Live-probed 2026-09-28 (OJS,
OMP, OPS; two runs each; `admin` on a scratch context's wizard › "Users"):
"Edit User" on an unflagged account opens with the box unticked; ticked
and saved with "OK" (the window closes), then reopened on the
same page and again after a reload, it reads unticked, while the
account's next sign-in diverts to "Change Password". A second account,
flagged the same way, then opened with "Edit User" and saved with "OK"
with nothing changed, signs in next straight to My Submissions with no
"Change Password".
Walked on `stable-3_5_0` 2026-10-04, OJS, OMP and OPS (OJS `c1cee76b95`,
OMP `9c5e24246c`, OPS `38b61882d3`), with the same outcome.
Issue report: [pkp-e2e#829](https://github.com/pkp/e2e/issues/829) ([docs/issues/U01-A10-edit-user-hides-clears-change-password.md](../../../../docs/issues/U01-A10-edit-user-hides-clears-change-password.md)).

<a id="fn-a11"></a>
**f-a11** — Live-probed 2026-09-28 (OJS, OMP, OPS; two runs each; scratch
contexts, accounts flagged through the Site Administrator's wizard): at
`login/changePassword/{username}` the title reads "Change Password |
{journal name}"; after "OK" with a wrong current password the page, at
`login/savePassword#formErrors`, still carries the heading "Change
Password" and the error, and the title reads only the journal's name
(`LoginHandler::savePassword()` re-displays
`user/loginChangePassword.tpl` without the page title the
`changePassword` op sets). Live-probed 2026-12-24 (`K2/k2.js`, `PART=reset`
and `forced`): an empty box, stopped in the browser, leaves the tab's name;
five characters, two different entries and a wrong current password lose it,
at the site-level Login too, and "Reset Password" loses its heading.
Walked on `stable-3_5_0` 2026-10-04, OJS, OMP and OPS (OJS `c1cee76b95`,
OMP `9c5e24246c`, OPS `38b61882d3`), with the same outcome.
Issue report: [pkp-e2e#821](https://github.com/pkp/e2e/issues/821) ([docs/issues/U01-A11-refused-password-form-tab-loses-name.md](../../../../docs/issues/U01-A11-refused-password-form-tab-loses-name.md)).

<a id="fn-a12"></a>
**f-a12** — Live-probed 2026-09-29 (Rule 2; OJS, OMP, OPS identical; two
runs each, each on its own scratch context; one Author disabled with no
reason through the seed key, another disabled with a typed reason through
Settings › Users & Roles › the row's "Disable User"; enabled Authors and a
Journal Manager): the enabled account's first sign-in after the refusal
answers `login/signIn` 302 → `dashboard` 302 → `login?source=…dashboard`
200 (site-level Login: → `index` 302 → `index/en/login?source=…index`),
the Login page with no message, "Username or Email" empty, the header
still offering "Register" and "Login"; the second try lands on the role's
Dashboard (Author "Active submissions (0)", Journal Manager "Assigned to
me (0)"), at the site-level Login on the site's home page. The same with
"Keep me logged in" ticked or unticked on the disabled attempt, with or
without a reason, and with the Login page opened afresh in between.
Controls, in on the first try: after a wrong password, after an unknown
username, after a disabled account's wrong password, and in a fresh
browser. The second
refusal: disabled refused → enabled bounced → disabled refused again →
the enabled account's correct password answers `POST login/signIn` 200
with `user.login.loginError`, its next try the Dashboard (six reads); a
seventh, an OJS repeat on the same context, bounced that attempt to
`login?source=…login%2FsignIn` with no message instead, the next try
getting in. No server error and no page error in any run. Cause not
traced.
Retired: fixed by pkp/pkp-lib#12780's second commit, lib/pkp
`edc3d36c74` (2026-10-06), which reverts the July fallback
`6d0d04f41a` (`PKPRequest::getUser()` falling back on `Auth::user()`)
that left the refused account in the session (code read on this version;
the walk is note td3's).
Walked 2026-10-19 on the development line of OJS, OMP and OPS, each on
PKP's default dataset freshly reset: the five-step sequence
(the disabled account, `dbarnes`, the disabled account, `dbarnes`
twice) on the journal's Login page and the site-level one: every
correct `dbarnes` sign-in landed at once (the Dashboard, or the journal
home page from the site-level Login), with no return to the Login page
and no `user.login.loginError`; the setups above (a fresh browser, the
Login address with and without the locale segment) re-driven once on
OJS, the same (the issues session's kept walk,
`shared/playwright/checks/U01/H19/walk.js`).

<a id="fn-a14"></a>
**f-a14** — lib/pkp `edc3d36c74` ("Fix an issue with disabled accounts
attempting to log in", pkp/pkp-lib#12780, 2026-10-06) returned `PKPRequest::getUser()` from `Auth::user()` to
`if (Validation::isLoggedIn()) { … getSessionGuard()->getUserId() … }`.
`Auth::user()` was the only call that reached Laravel's
`SessionGuard::user()` recaller branch (the `remember_web_…` cookie,
through `PKPUserProvider::retrieveByToken()`); the remaining
`Auth::user()` calls sat behind `Validation::isLoggedIn()` or in sign-in
and sign-out, so the cookie was still set at sign-in
(`Auth::login($user, $remember)`) and never read. The `Auth::user()` line
came on 2026-07-21 with `6d0d04f41a` (pkp/pkp-lib#12790); no 3.5.0 release carries it (`3_5_0-3` to `3_5_0-5` read
the session alone). The issue intends the disabled-account
fix only; its own cases (a disabled account's sign-in, a signed-in
account disabled, "Login As" a disabled account and back) hold on
`main` (live-probed 2026-10-07, OJS). Live-probed 2026-10-07 on OJS,
OMP and OPS `main`, with the before/after on `stable-3_5_0` OJS: note c.
A fix that reads the cookie again must also set the session's own user
id (`PKPSessionGuard`), or the half-signed-in state of finding A8
returns, and must refuse a disabled account on the cookie path.
Retired: fixed by pkp/pkp-lib#12780's fix commit, lib/pkp `c4c0aa8c52`
(asmecher, 2026-10-31), carried by the OJS, OMP and OPS pointers.
`PKPAuthenticateSession::handle()` now calls the guard's `user()`
before the session is first saved, and the new
`PKPSessionGuard::userFromRecaller()` puts the recalled user's data in
the session (`setUserDataToSession()`), not on API requests, and
removes a cookie that signs no one in; `PKPUserProvider::retrieveById()`
resolves a disabled account only for "Login As", and
`Validation::login()` refuses one before the session is written
(`Auth::attemptWhen()`); a session `PKPAuthenticateSession` ends is
ended with `Auth::logoutCurrentDevice()`, which keeps the account's
other remembered browsers. Walked 2026-11-01 on OJS, OMP and OPS of both
lines (note c): the ticked return signed in, the unticked one on the
Login page, and the disabled-account cases of the issue holding. The
checks of `shared/playwright/checks/sync/pkp-lib-12780/`
(`remember-me.js`, `disabled.js`, `fix-edges.js`, the tried patches)
and the team's write-up `docs/reports/2026-10-07-pkp-lib-12780.md`
were deleted at this retirement, with the ci-triage rows that tracked
the regression; git history keeps them.

<a id="fn-a15"></a>
**f-a15** — Live-probed 2026-10-14 (Rule 15a; OJS, OMP, OPS on `main`;
OMP and OPS two runs each, OJS one run plus two earlier sightings the
same morning; scratch contexts, a scratch Journal Manager and a scratch
Author created through `users[]` and never signed in; kept script
`shared/playwright/checks/U03/SW1/sw1-more.js`, phase `imperson`,
section `firstSignIn`): the manager's "Login As" from Settings › Users &
Roles impersonated the Author (both sets of initials in the top bar); the
Author's sign-in in a second browser context landed on
`dashboard/mySubmissions`, and the Author's stored hash went from
`$2y$04$` (the test seed's cost 4) to `$2y$12$`; the manager's reload
then answered `login?source=…dashboard/mySubmissions…`, the plain Login
page ("Login | {journal name}"), no message, the header offering
"Register" and "Login". The OJS sightings (server log, 04:35:27 and
04:37:33) were the manager pressing "Logout as" after the Author's first
sign-in: `signOutAsUser` → `login?source=…`. Four variants with an Author
who had signed in before kept the impersonation (three apps, two runs
each): the Author signing in elsewhere, then the manager's reload; a
Contact save as the Author, then the Author's sign-in, then "Logout as",
with and without a reload between; and the Author signing in and opening
their Contact tab elsewhere, then "Logout as". Each "Logout as" returned
the manager to their own account. Cause, code read: `PKPAuthenticateSession`
extends Laravel's `AuthenticateSession`, which compares the password hash
kept in the session (`PKPSessionGuard::signInAs()` stores the target's)
with the account's on every request and logs the whole session out on a
mismatch; at sign-in `PKPUserProvider::rehashPasswordIfRequired()` saves
a fresh hash (`Validation::encryptCredentials()`, cost 12 since
pkp/pkp-lib#11933, 2025-10-19) whenever the stored one `needsRehash()`.
So any account whose stored hash has another cost (PHP's default 10
before 8.4, an import, the test seed's 4) meets it once, at its next
sign-in; not driven outside the test seed. The same check is what ends
the account's other sessions on a reset or a forced change (Rules 9, 11).
Walked on `stable-3_5_0` 2026-10-19, OJS, OMP and OPS (OJS `007c2cd0d6`,
OMP `2d575f250`, OPS `e737a9e465`, lib/pkp `092ec34b0f`), with the same
outcome, the stored hash going from cost 10 to 12.
Live-probed 2026-12-24 (`K3/k3.js`, `PART=rehash`): the Contact tab's save
answered with the Login page behind the form, no notice, nothing stored;
the submission wizard's "Save for Later" opened "Disconnected", nothing
stored; the redo after signing in again was stored. The releases, by the
code of their tags and not walked from such an install: `3_5_0-0` and
`3_5_0-1` store passwords at cost 10
(`password_hash($password, PASSWORD_BCRYPT)`), `3_5_0-2` onward at 12 (pkp/pkp-lib#11933).
Issue report: [pkp-e2e#1014](https://github.com/pkp/e2e/issues/1014) ([docs/issues/U01-A15-author-sign-in-ends-login-as.md](../../../../docs/issues/U01-A15-author-sign-in-ends-login-as.md)).

<a id="fn-a16"></a>
**f-a16** — Live-probed 2026-10-15 (Rules 5a, 6, 18; OJS, OMP, OPS on
`main` and OJS on `stable-3_5_0`, two runs each; PKP's default test
dataset, the manager `rvaca` holding Settings › Website › Plugins and
Settings › Users & Roles open in one browser; kept script
`shared/playwright/checks/U01/J15/j15.js`). The session was ended three
ways: the browser's own cookies deleted; every session's last activity
moved back eight days, past the 7-day `session_lifetime`, the
`remember_web_…` cookie still held; and Administration › "Expire User
Sessions" pressed by `admin` in a third browser, answering OK to "Are you
sure you want to expire all user sessions? All users who are currently
logged into the system will be forced to log in again (yourself
included)." (the administrator landed on the site-level Login page). In
each case every Plugins "Search", the first included, answered
`200 {"status":false,"content":"The current role does not have access to this operation."}`
(`settings-plugin-grid/fetch-grid`), shown as a browser alert, the
spinner left turning and the list at its unfiltered row count; every
Users & Roles search (`GET api/v1/users`, the Vue list on `main` and on
3.5) answered `401 {"error":"You are not authorized to access the requested resource."}`,
shown in the "Error" window, the console logging the 401 as a failed
resource (no page error, no server error). The side menu's "Users &
Roles" link and a reload landed on `login?source=…management%2Fsettings%2Faccess`,
"Username or Email" empty. Controls: with the session left alone, and
after a "Logout" in a second browser signed in as the same account, every
press answered `200` with its results and no window. The probe's search
phrases matched no user; a phrase that matches one is emptied by the refusal
too (2026-12-24, below). Code: an older-style list's request refused by its access check
gets `PKPComponentRouter::handleAuthorizationFailure()` → `JSONMessage(false, …)`,
the same on `stable-3_4_0` and `stable-3_3_0` (code read, not walked);
the API's answer there was not read.
Live-probed 2026-10-19 (Rule 18; OJS, OMP, OPS on `main`, two runs
each; PKP's default test dataset, `dbarnes` on the Dashboard in one
browser while the same account saved a new password on Profile ›
Password in another; kept script `shared/playwright/checks/U01/H19/cc19l.js`):
the open Dashboard's own count request (`GET api/v1/_submissions/viewsCount`)
answered `302` to `login?source=` that API address, a third answer
beside the `200` refusal and the `401` above. What the open Dashboard
showed in response was not read: the walk moved that browser to a new
page next (the Login page). A look at that Dashboard a few seconds after
the save, before any navigation, would settle it.
Walked 2026-11-02 (Rules 5a, 18; OJS, OMP, OPS on `main` and on
`stable-3_5_0`, there lib/pkp `c4c0aa8c52`, each from a
fresh load of PKP's default test dataset; `dbarnes` on Settings › Users
& Roles or on the Dashboard in one browser, `admin` in another; kept
script
`shared/playwright/checks/issues/users-search-session-ended-error-window/walk.js`,
`H19J_MODE=walk` and `dash`): with the box unticked, after "Expire User
Sessions", the idle limit (every session's last activity moved back
eight days) or the browser's cookies cleared, the Users & Roles search
(`GET api/v1/users`) and the Dashboard's "Search submissions"
(`GET api/v1/_submissions`, with the side menu's
`_submissions/viewsCount`; `…/_submissions/assigned` on 3.5) answered
`401 {"error":"You are not authorized to access the requested resource.","errorMessage":""}`,
shown in the "Error" window, and the reload landed on the Login page.
With the box ticked, the cookies cleared gave the same; after the idle
limit the search got the same `401` and window, and the reload opened
the page signed in, the search then listing "Current Users (0)" with
no window. Cause (code read): since `c4c0aa8c52` (pkp/pkp-lib#12780,
2026-10-31) `PKPSessionGuard::userFromRecaller()` signs a remembered
user in again on page and component requests but returns `null` on
REST API requests, so the open page's search arrives with no user.
The Plugins "Search" alert was walked on `stable-3_5_0` the same day in
all three apps.
Live-probed 2026-12-24 (`K4/k4.js`, `PART=search` and `address`; PKP's own
values): a phrase that gives "Current Users (1)" with the session alive gave
"Current Users (0)" and "No Items" behind the window after each end. After a
change of network address (`session_check_ip`), ticked or unticked, and
after a password change in another browser, the first request was answered
`302` to the Login page and the second `401` (on Plugins the role message):
the first search showed no message, but for the Dashboard's after the change
of address, which opened the window. The Profile page left open over the
password change: the first tab pressed logged the script error "Unexpected
token '<', "<!DOCTYPE "... is not valid JSON", the second raised "Login
required.", and a reload gave the Login page.
Issue reports (two causes): [pkp-e2e#1015](https://github.com/pkp/e2e/issues/1015) ([docs/issues/U01-A16-plugins-search-after-session-ended-role-alert.md](../../../../docs/issues/U01-A16-plugins-search-after-session-ended-role-alert.md)) (the older lists, tabs and forms: the role alert); [pkp-e2e#1016](https://github.com/pkp/e2e/issues/1016) ([docs/issues/U01-A16-users-search-after-session-ended-error-window.md](../../../../docs/issues/U01-A16-users-search-after-session-ended-error-window.md)) (the newer lists: the "Error" window).

<a id="fn-a18"></a>
**f-a18** — `LoginHandler::signOut()` runs
`str_replace('@', '', $request->getUserVar('source'))` on every call,
signed in or not, before testing `source`; neither menu's link carries
`source` (note d), so `getUserVar()` returns null and PHP 8.1 and later
raise `E_DEPRECATED`, logged as "str_replace(): Passing null to
parameter #3 ($subject) of type array|string is deprecated in
…/lib/pkp/pages/login/LoginHandler.php". First seen 2026-12-03 in the
plugin sandbox's PHP log (OJS `stable-3_5_0` `e8084ea26d`, whose PHP
reports `E_ALL`). The test installs' PHP drops deprecations
(`error_reporting = E_ALL & ~E_DEPRECATED & ~E_STRICT`, the CLI
`php.ini`), so their server logs never show it: the browser's own
sign-outs on the probe servers logged no PHP line. Live-probed
2026-12-07 (OJS, OMP, OPS on `main`, two runs each, and `stable-3_5_0`
once; kept script `shared/playwright/checks/U01/I07A/i07a.js`,
`PART=signout`, with `cli-request.php` beside it): each role's sign-out
request, replayed through the app's `index.php` in the PHP CLI with
`E_ALL` and the browser's own session cookie, logged that one line and
nothing else, and the browser's next Dashboard visit answered the Login
page; the journal's and the site's `login/signOut` opened signed out
logged the same line; the Login page logged nothing.

<a id="fn-a19"></a>
**f-a19** — `SiteEmailVariable::values()` passes the site's `title` (the
"Site Name") and `contactName` through `htmlspecialchars()` unchecked;
`PasswordResetRequested` (note e) carries the site among its data, so
building the email with no `title` raises `E_DEPRECATED` twice,
"htmlspecialchars(): Passing null to parameter #1 ($string) of type
string is deprecated in …/lib/pkp/classes/mail/variables/SiteEmailVariable.php",
for the `siteTitle` value and the `siteSignature`'s second line. The
installer sets no `title` (`PKPInstall`, code read). An empty
`contactName` adds two more lines only when it is empty in every
language, which no screen reaches: on Site Settings › Site Setup ›
Information an emptied English "contact name" is refused by the browser
("Please fill out this field.", "This field is required.") and nothing
is saved, while an emptied French one saves and falls back to the
English in the mail; the probe set the empty state in the database and
put it back. The sighting that first reported it (plugin sandbox,
2026-12-04, OJS `stable-3_5_0` `92e85f5b1c`) blamed the contact name.
Live-probed 2026-12-07 (OJS, OMP, OPS on `main`, two runs each, and
`stable-3_5_0` once; kept script `shared/playwright/checks/U01/I07A/i07a.js`,
`PART=lostpw`, with `cli-request.php`): the lost-password request for an
account's address, from the English and the French page, replayed
through the app's `index.php` in the PHP CLI with `E_ALL`, logged the
two lines and delivered "Password Reset Confirmation"; the
lost-password page itself logged nothing. The browser's own requests on
the probe servers logged no PHP line (deprecations dropped, note
f-a18). On `stable-3_5_0` each request also logged two lines "Optional
parameter $contextId declared before required parameter $key is
implicitly treated as a required parameter"
(`emailTemplate/Repository.php`, `emailTemplate/DAO.php`). Code read: any email built with the site among its data
runs the same lines; only the reset request was driven.

<a id="fn-a20"></a>
**f-a20** — `LoginHandler::requestResetPassword()` puts the check's own
sentence into `user.login.lostPassword.confirmationSentFailedWithReason` as
its `{$reason}`. Live-probed 2026-12-24 (`K2/k2.js`, `PART=misc`; a server
with `altcha_on_lost_password = On`, a browser with JavaScript off): the
sentence as quoted and no email; with the check off, the same browser's
request was confirmed.

<a id="fn-a21"></a>
**f-a21** — The refused form is the answer at `login/signIn`, whose address
carries no `source`; the Language block sends the browser back to that
address, and `LoginHandler::signIn()` run with no username answers
`user.login.loginError` again. Live-probed 2026-12-24 (`K1/k1.js`,
`PART=held`): `…/management/settings/website` typed signed out, a wrong
password, "français": `fr_CA/login/signIn` with the refusal, "Username or
Email" empty and no `source`; the correct sign-in landed on
`fr_CA/dashboard/editorial`. Without the refusal the French Login page kept
`source`. The test servers' Language links lack the port, so the script
opened the link with it written in.

<a id="fn-a22"></a>
**f-a22** — `LoginHandler::signIn()` sends a flagged account to
`changePassword/{username}` before it reads `source`, and `savePassword()`
signs in with `Validation::login()` without the remember argument, then
`sendHome()`. Live-probed 2026-12-24 (`K2/k2.js`, `PART=forced`): a private
page typed signed out, the divert, the change completed: the user's home;
the same account not flagged landed on the page. With "Keep me logged in"
ticked there was no `remember_web_…` cookie after the change, one after an
ordinary ticked sign-in; with the session cookie gone the next page was the
Login page.

<a id="fn-a23"></a>
**f-a23** — Users & Roles: `user/maps/Schema::getPropertyCanLoginAs()`
returns true on every row but one's own for a Site Administrator, and for a
manager reads `Repo::user()->permissionMapForManager()`, which counts manager
roles that have ended. The action asks `Validation::getAdministrationLevel()`,
which refuses a Site Administrator as target and counts active roles only
(note h). Live-probed 2026-12-24 (`K3/k3.js`, `PART=rows` and `deny`): both
rows' menus, the dialog, the error page. The second Site Administrator was
made in the database while the step ran, and taken back.

<a id="fn-a24"></a>
**f-a24** — `permissionMapForManager()` counts the person's ended roles as
well (note h); the Reviewers table reads `Validation::canUserLoginAs()`.
Live-probed 2026-12-24 (`K3/k3.js`, `PART=rows` and `deny`): an Author
(OJS, OMP, OPS) and a Reviewer (OJS, OMP) of the manager's journal, each with
an ended Author role in a second one: no "Login As" on Users & Roles and in
the Participants panel; from the Reviewers table, and by the typed address,
the impersonation started.

<a id="fn-a25"></a>
**f-a25** — `PKPRequest::redirectSSL()` appends `QUERY_STRING` to
`REQUEST_URI`, which already holds it. pkp/pkp-lib#3375 describes it, closed
under the milestone OJS 2.4.9; the code here still does it. Live-probed
2026-12-24 (`K4/k4.js`, `PART=ssl`, a server of its own with the key under
test): the reset link over http and over https, and `search?query=Slanted`
(on a press "No titles were found which matched your search for
"Slanted?query=Slanted"."). With `force_login_ssl` alone the Login page got
its `source` twice, and signing in still opened the held page.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Login page + form | `{journal}/login` (form posts to `login/signIn`) | ROUTE-016 · AFFU-001..008 |
| Sign out | user menu → `login/signOut` | ROUTE-016 |
| Lost password | `login/lostPassword` → POST `login/requestResetPassword` | AFFU-036..039 |
| Emailed reset link | `login/resetPassword/{username}?confirm={hash}` → form POSTs `login/updateResetPassword` | AFFU-040..043 · MAIL-030 |
| Forced password change | `login/changePassword[/{username}]` → POST `login/savePassword` | AFFU-044..048 |
| Forced-change flag — hosted-journal users grid | Administration → Hosted Journals → journal → Users tab → "Add User" / "Edit User" | AFFM-209 |
| Login As / return | `login/signInAsUser/{id}` · `login/signOutAsUser` | ROUTE-016 |
| Login As — Users & Roles row | Settings → Users & Roles → user row menu | AFFM-105 |
| Login As — Participants panel | workflow → Participants row action (+ "Logout as" entry) | AFFW-470, 473, 467 |
| Login As — Reviewers table {OJS OMP} | workflow Review stage → reviewer row action | AFFW-499 |
| Login As — hosted-journal users grid | Administration → Hosted Journals → journal → Users tab | AFFM-209 |
| Access denied page | `user/authorizationDenied?message=…` (op cited; the user-page handler is owned by *User profile*) | — |
| Config, security section | `config.inc.php` `[security]` | SET-052 |

## Reference — code anchors

- `lib/pkp/pages/login/LoginHandler.php` — every op in this spec
- `lib/pkp/classes/security/Validation.php` — login/logout, reset hashes, administration levels, `canUserLoginAs()`
- `lib/pkp/classes/core/PKPSessionGuard.php` — sessions, sign-in-as
- `lib/pkp/classes/middleware/PKPAuthenticateSession.php`
- `lib/pkp/classes/user/form/ResetPasswordForm.php` · `LoginChangePasswordForm.php`
- `lib/pkp/pages/admin/AdminHandler.php` (who may open Administration) · `lib/pkp/classes/components/forms/site/PKPSiteConfigForm.php` (the minimum password length)
- `lib/pkp/classes/mail/mailables/PasswordResetRequested.php` (+ `mail/traits/PasswordResetUrl.php`; the site's name and contact: `mail/variables/SiteEmailVariable.php`)
- Templates: `lib/pkp/templates/frontend/pages/userLogin.tpl`, `userLostPassword.tpl`; `lib/pkp/templates/user/userPasswordReset.tpl`, `loginChangePassword.tpl`
- UI library: `src/components/TopNavActions/TopNavActions.vue` · `src/composables/useUserAuth.js` · `src/managers/{UserAccessManager,ParticipantManager,ReviewerManager}/`
- Legacy grid: `lib/pkp/controllers/grid/settings/user/UserGridRow.php` · `form/UserDetailsForm.php` (the forced-change box, Rule 11a) · `lib/pkp/templates/common/userDetails.tpl`
- App divergence points checked: none in `pages/login` or `pages/admin` (no app subclasses); `pages/user/UserHandler.php` in each app (no login-related overrides)
