---
name: notifications-center-and-email-preferences
status: verified
---

# Notifications center & email preferences

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

This spec is about how the application tells a person that something
happened, and how that person controls it. It covers four surfaces that
every signed-in user meets, whatever their role:

- the **Tasks panel**: the bell in the editorial header, with a red count of
  unread tasks, opening a window headed "Tasks" that lists the tasks the
  application has raised for this account across every journal;
- the **message at the top right** of an editorial page after an action
  ("Your changes have been saved." and its warning and error cousins), a
  *toast*;
- the **choices on the Profile page's "Notifications" tab**: for every
  event type, whether the event reaches this account at all in this
  journal, and whether it also arrives by email;
- the **Unsubscribe page** that the footer link of a notification email
  opens, where the addressee switches off notification emails without
  signing in.

*Editorial pages* here are the pages under the Dashboard, whose header
carries the bell and, at the top right, the signed-in person's initials;
pressing the initials opens a menu with "Edit Profile" (the Profile
page). *Reader-facing pages* are the journal's public site, with
"Dashboard" and "View Profile" under the signed-in name. <sup>td1</sup>

The tab as a screen, "Save" included, is described in
[User profile](U03-user-profile.md) (its Rule 11 and scenario 10), and each
event type belongs to the feature that raises it (Rule 6 names each). This
spec owns the delivery: the task, the toast, the email footer, the person's
choices and the Unsubscribe page.

## Actors & permissions

"The account holder" is the signed-in user; the Tasks panel and the
Notifications tab always act on that account, and no address opens another
person's. "The addressee" of an email is the account the email was sent to;
the Unsubscribe page acts on the addressee, whoever opens it. A "task" is
one row in the Tasks panel. A *manager-level role* is one of the roles
whose permission level on Settings › Users & Roles › "Roles" is the
Journal Manager's
([→ manager-level roles](U07-journal-identity-and-about-pages.md#settings-access)):
on a default journal the Journal Manager, the Editor and the Production
Editor; on a press the Press Manager, the Press Editor and the Production
Editor; on a preprint server the Preprint Server Manager alone. <sup>e</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open the Tasks panel** | • Any signed-in user on an editorial page, whatever their roles, including a user with no role in that journal, a user with no role in any journal, and the Site Administrator (Rule 2). The panel lists the account holder's own tasks only; what one Journal Manager deletes leaves another's rows untouched <sup>a</sup> |
| **Mark tasks read or new, delete tasks** | • The account holder, on their own list only (Rule 3) <sup>a</sup> |
| **See the unread count on the reader-side header** | • A signed-in user holding, in the journal, a role whose permission level (Settings › Users & Roles › "Roles", column "Permission level") is Journal Manager, Assistant, Reviewer or Author (on a default journal the Journal Manager, the Editor, the Production Editor, every assistant-level role, the Translator, the Reviewer and the Author), or the Site Administrator, on a journal whose only "Forms" language is English, on a page read in English (Rule 4a); the count shows even when it is "0"<br>• The same roles on a journal with French under "Forms", or on a page read in French: beside the name nobody; only a window narrower than 992 px shows the number, after "Dashboard" [A15](#a15) (Rule 4c)<br>• On the site's own home page, in a window 992 px or wider, nobody: every name is bare, and the "Dashboard" entry under the Site Administrator's name carries the number without displaying it [A13](#a13); in a narrower window the Site Administrator sees it after "Dashboard" (Rule 4d)<br>• A user whose roles in the journal are all at the Section Editor permission level (a Section Editor, {OJS} a Guest Editor) sees their name without a count, with or without unread tasks ⚠ [A3](#a3); a Reader sees the bare name too, and so does {OJS} a Subscription Manager (seen with no unread task) <sup>c</sup> |
| **Choose which events reach them, and which by email** | • The account holder, on the Profile page's "Notifications" tab, for the journal it is opened in (Rule 5); some emails turned off there stop from the site's other journals too (Rule 5d) <sup>d</sup> |
| **Open the Unsubscribe page and unsubscribe** | • Whoever holds the emailed link, signed in or not, except that a journal which requires a login asks for one first (Rule 8a); the page names and acts on the addressee, not on whoever is signed in (Rule 8, scenario 6) <sup>f</sup> |
| **Receive a task or a notification email** | • Decided per event type by the feature that raises it; the roster in Rule 6 says who is told, where it shows and whether an email goes out <sup>e</sup> |

## Fields & validation

**Profile › "Notifications" tab.** The tab opens with one paragraph, its
only explanation of the two boxes: "Select the system events that you wish
to be notified about. Unchecking an item will prevent notifications of the
event from showing up in the system and also from being emailed to you.
Checked events will appear in the system and you have an extra option to
receive or not the same notification by email." Its last sentence does not
hold for the rows that raise no task in Rule 6: those events only ever
arrive by email ⚠ [A17](#a17). Under the paragraph the event types
are listed in four groups, headed "Public Announcements", "Submission
Events", "Reviewing Events" and "Editors", in this order. Each row is the
event's sentence, followed by the two boxes named below. Where the row's
sentence would name a submission, the tab shows the word "Title" in its
place. Where a row's wording differs by application, the versions share one line,
separated by "·". Every role is offered the same groups and rows: an Author
or a Reader sees the "Editors" group too. <sup>d</sup>

| Group | Rows, in order |
|-------|----------------|
| "Public Announcements" | "A new announcement has been created." {OJS OPS} · "New announcement." {OMP}<br>"An issue has been published." {OJS}<br>"An issue has been made open access." {OJS} |
| "Submission Events" | "A new article, "Title," has been submitted." {OJS} · "A new monograph, "Title," has been submitted." {OMP} · "A new preprint , "Title", has been submitted." {OPS} ⚠ [OPS2](#ops2)<br>"A new article has been submitted to which an editor needs to be assigned." {OJS} · "A new monograph has been submitted to which an editor needs to be assigned." {OMP} · "A new preprint has been submitted to which a moderator needs to be assigned." {OPS}<br>"Discussion added."<br>"Discussion activity." <sup>td2</sup> |
| "Reviewing Events" | "A reviewer has commented on "Title"." (listed on a preprint server too ⚠ [OPS1](#ops1)) |
| "Editors" | "Weekly email of outstanding tasks" (the email is monthly; *[Submissions dashboard](U23-submissions-dashboard.md#a8)* records the mislabel)<br>"Statistics report summary." — only while the journal's editorial statistics email is on (Settings), and never on the site-level profile |

| Box (UI label, under every row) | Required? | Rules |
|------------------|-----------|-------|
| "Enable these types of notifications." | — | Ticked by default. Unticked, the event is not raised for this account in this journal (Rule 5a; three emails ignore the box ⚠ [A10](#a10), ⚠ [A19](#a19), ⚠ [A20](#a20)), and on the announcement row, and {OJS} the row "An issue has been made open access.", not in the site's other journals either (Rule 5d). Unticking it greys out the email box below it, whose tick is dropped on save (Rule 5c) |
| "Do not send me an email for these types of notifications." | — | Unticked by default. Ticked, the event still produces its task where it has one but sends this account no email (Rule 5b, which names the exceptions). On some rows it stops the email of the site's other journals too (Rule 5d). On a row that raises no task in Rule 6 (among them the announcement row, {OJS} "An issue has been published.", {OJS OMP} "A new article, "Title," has been submitted." and the review row), ticking it means nothing tells the account of the event. Unticking "Enable…" does the same, except on that submission row ([A17](#a17), [A20](#a20)). Greyed out while "Enable…" is unticked |

**The Unsubscribe page** (Rule 8): under the heading "Unsubscribe" and the
sentence "Select the emails that you no longer wish to receive at {email}
from {journal name}.", one box for every row the tab ever shows, each
labelled with the row's sentence (the word "Title" itself where the tab has
it), without group headings and in the page's own order, given below; then
the sentence "You can resubscribe to email notifications at any time from
your user profile." with "user profile" as a link, and a button
"Unsubscribe". Every box is ticked when the page opens, whatever the
person's tab holds ⚠ [A2](#a2). The boxes, in order:

- {OJS} ten boxes: "An issue has been published." · "An issue has been
  made open access." · "A new article, "Title," has been submitted." · "A
  new article has been submitted to which an editor needs to be
  assigned." · "A reviewer has commented on "Title"." · "Discussion
  added." · "Discussion activity." · "A new announcement has been
  created." · "Weekly email of outstanding tasks" · "Statistics report
  summary." <sup>td3</sup>
- {OMP OPS} eight boxes: the same list without the two issue boxes, so the
  submission box comes first (worded per application as on the tab) and
  the announcement box sixth ("New announcement." on a press).
  <sup>td3</sup>

The list is the same on every journal: the "Statistics report summary." box
is listed even where the journal's statistics email is off ⚠ [A9](#a9).
<sup>f</sup>

**The Tasks panel** (Rule 2): a full-height panel over the page with a
back-arrow button "Close" (the Escape key closes the panel too) and the
heading "Tasks"; inside it a list, itself headed "Tasks", with a box at the
start of every row and none above them, so no box ticks every row at once.
The list's two columns have names that only a screen reader reads out,
"Select" for the boxes and "Tasks" for the rows' text. Under the list stand
the three actions "Mark New", "Mark Read" and "Delete" (offered even while
the list is empty) and a line counting the rows ("0 - 0 of 0 items" on an
empty list). No text can be typed anywhere in the panel. <sup>a</sup>

## Rules & state

1. **Four ways a notification reaches a person.** An event may produce any
   of these, and the roster in Rule 6 says which:
   - a *toast*: a short message at the top right of the editorial page
     the person is on, gone after a few seconds (Rule 9);
   - a *task*: a row in the Tasks panel, shown as unread until read
     (Rule 2). It stays until the person deletes it, with these
     exceptions: <sup>td4</sup>
       - the "needs an editor" task (Rule 6) leaves every manager's list
         once "Assign" on the submission's Participants panel adds a Section
         Editor, {OJS} a Guest Editor or {OJS OMP} an Editor, or adds anybody
         at all while the submission already has an editor. It stays when
         somebody else is assigned while there is no editor, and after
         "Decline Submission". Deleting the submission removes it. When the
         only editor is removed from the submission again, the task does not
         come back, and nothing tells the managers that the submission has
         no editor;
       - a discussion's rows leave everyone's list when the discussion is
         deleted, and a person's list when an edit of the discussion takes
         them off it (*[Discussions](U37-tasks-and-discussions.md#delete)*);
       - a reply's row leaves a person's list when a later reply in the
         same discussion is saved, the person's own reply included
         (Rule 6);
       - {OJS OMP} an Author's task "Revision required." ({OMP} "Revisions
         to consider in External Review.") leaves once they upload a revised
         file. "Resubmit for review.", the task of a request that opens a new
         review round, stays
         ([Review stage & rounds A13](U26-review-stage-and-rounds.md#a13));
       - deleting a submission that has a discussion can also remove tasks of
         another submission. The application numbers discussions and
         submissions separately, and the deletion takes the tasks of
         whichever submission has the same number as the deleted discussion.
         No screen shows a discussion's number, so the two meet by chance. A
         manager's "needs an editor" task and an Author's new-version task
         were seen lost this way; <sup>j</sup>
   - a *notice on a screen*: a sentence or box that another feature's screen
     shows while a situation lasts (the review round's status box, the
     "awaiting approval" notice); those belong to the screen's own spec;
   - an *email*, most of them with an Unsubscribe link in the footer
     (Rule 7).
   The choices on the Notifications tab govern tasks and emails (Rule 5).
   Toasts and the screens' own notices are never subject to a choice.
   <sup>e</sup>
2. **The Tasks panel.** <sup>a</sup>
   - 2a. **The bell.** Every editorial page's header carries a bell icon
     (its hidden name for screen readers is "Tasks", and "Tasks 1", "Tasks
     2" and so on while there are unread tasks). While the account has
     unread tasks, a red badge on the bell shows their number as it stood
     when the page loaded; a task raised while the page is open shows on
     the next page the person opens. While the
     Tasks window is open the bell stays in the header greyed out, cannot
     be pressed and shows no badge; the moment the window is closed the
     badge shows the current number again.
   - 2b. **The window.** Pressing the bell opens the Tasks panel described
     in Fields over the page. It lists the account's tasks newest first
     under the heading "Tasks", by the moment each task was raised;
     two tasks raised within the same second come in either order
     ⚠ [A12](#a12). Each row shows the task's sentence and, under it, the
     title of the submission it is about: the "needs an editor" task, a
     discussion's or a reply's task and the new-version task ("A new
     version of a submission was created", Rule 6) each carry it. The
     statistics task ("This is a kind reminder for you to check your
     publication's health through the editorial report.", Rule 6) is about
     no submission and shows nothing under it. <sup>td5</sup> A row shows
     at most two lines of the sentence: what does not fit is missing, with
     no "..." and nothing to unfold ⚠ [A22](#a22). An unread row's sentence
     is bold; a read row's is in regular type, with no other marker. When the account holds roles in more than
     one journal, each row also shows the journal's initials (the "Journal
     initials" typed on the Create Journal form; "Press Initials" on a
     press, "Server initials" on a preprint server) between the sentence
     and the title (Rule 2d). With no task at all the list reads "No Items".
     Beyond 25 rows the list is paged: the line under it then reads
     "1 - 25 of 26 items" with page numbers and ">" and ">>" after it, and
     offers "Items per page:" with the choices "10", "25", "50", "75" and
     "100".
   - 2c. **Opening a task.** A row's text (the sentence and, where there
     is one, the title under it) is one link that reaches to the row's right
     edge, the blank space beside the text included. Only the row's first
     and last few pixels, above and below the link, and the space around its
     box do nothing. Pressing the link anywhere marks the task read
     and leaves the window for a page that depends on the task:
     - "A new article has been submitted to which an editor needs to be
       assigned." (worded per application as in Fields): {OJS OMP} the
       submissions dashboard opens with that submission's workflow in a
       panel over the list, headed with the submission's number and the
       author's family name, the submission's title under them; {OPS} the
       browser lands instead on a reader-facing page whose whole text is
       "A workflow stage was not specified.", and the submission is not
       reached ⚠ [OPS3](#ops3).
     - A discussion's or a reply's task ("{who opened it} started a
       discussion: …", "{who replied} replied to …", Rule 6): the
       submission's workflow opens in the same way, for the submission's
       Author over My Submissions, on the page the workflow lands on by
       itself
       ([→ where it lands](U24-workflow-screen-and-stage-access.md#initial-selection)).
       {OJS OMP} That is the page of the current stage, so a discussion of
       that stage is on screen. {OPS} For a Moderator or a Preprint Server
       Manager it is "Workflow: Production" while the preprint is
       neither posted nor scheduled, again with the discussion on screen. A
       discussion of an earlier stage, one of a submission published or
       scheduled from Production or of a posted or scheduled preprint, and
       {OPS} any discussion for the preprint's Author is not on the page
       that opens
       ⚠ [A18](#a18). <sup>td6</sup>
     - "A new version of a submission was created": the submission's
       workflow opens in the same way, for the Author over My Submissions,
       on the new version's "Title & Abstract", or on "Copyediting" when
       the submission was published from there. <sup>td7</sup>
     - The statistics task: the journal's Statistics › "Editorial
       Activity" page
       ([Editorial statistics](U65-editorial-statistics.md#monthly-email)
       Rule 27).
   - 2d. **The list is per account, not per journal.** It pools every
     journal's tasks, and the same window with the same rows opens from
     any journal's editorial pages and from the site-level Profile page
     (Rule 5d), which carries the same bell.
3. **Mark Read, Mark New, Delete.** Each acts on the rows whose box is
   ticked and on nothing else; with no box ticked, pressing any of the three
   changes nothing. "Mark Read" turns the ticked rows into read rows and
   "Mark New" turns them back into unread rows; "Delete" removes the ticked
   rows at once, with no confirmation and no way back. After each action
   every box is unticked again, and once the window is closed the badge on
   the bell shows the new number of unread rows. <sup>a</sup>
4. **The reader-side count.** It is a count only: the reader-side header
   offers no list. Actors says who sees it; a Section Editor, {OJS} a
   Guest Editor and a Reader see the bare name, with or without unread
   tasks [A3](#a3), and so does {OJS} a Subscription Manager. <sup>c</sup>
   - 4a. **Beside the name.** On the reader-facing pages of a journal whose
     only "Forms" language is English, read in English in a window 992 px
     or wider, a signed-in user's name in the header is followed by the
     number of unread tasks the bell shows, as "{name} 1" with one and
     "{name} 0" with none, every journal's tasks counted.
   - 4b. **In a narrower window.** Below 992 px the header shows an "Open
     Menu" button in place of its menus. Pressing it lists the signed-in
     user's name, bare, with "Dashboard", "View Profile" and "Logout" under
     it, and the number follows "Dashboard" ("Dashboard 2", "Dashboard
     0").
   - 4c. **With French under "Forms", or read in French.** On a journal
     whose "Forms" languages ([→ "Forms"](U57-languages-and-locales.md#form-languages))
     include French, no name carries the number, whatever the role. In a
     window 992 px or wider the journal's public pages then show it
     nowhere, while the bell on the editorial pages still counts the
     tasks; a narrower window shows it after "Dashboard" as in 4b
     ⚠ [A15](#a15). Unticking French under "Forms" brings the number back
     beside the name on the next page opened. A journal whose only "Forms"
     language is English shows the same when its pages are read in French:
     a bare name, and the number after "Dashboard" in a narrow window
     ([A15](#a15)).
   - 4d. **The site's own home page.** Every name is bare, the Site
     Administrator's included. In a window 992 px or wider the "Dashboard"
     entry in the list under the Site Administrator's name reads
     "Dashboard" alone: the number is written after it in the page's
     source but not displayed ⚠ [A13](#a13). In a narrower window that
     entry displays it ("Dashboard 2"). A Journal Manager, even one with
     roles in two journals, has a bare "Dashboard" entry there at either
     width.
5. **What the Notifications tab's boxes do.** <sup>d</sup>
   - 5a. **"Enable these types of notifications." unticked** means the
     event is not raised for this account in this journal: no task, and
     no announcement, issue, review or statistics email. A discussion
     opened with "Add discussion", and a message sent with "Notify" or
     "Assign" on the Participants panel, answer to the "Discussion added."
     row; a reply answers to the "Discussion activity." row. With the box
     of its row unticked each brings neither task nor email.
     <sup>td8</sup> Three emails ignore the box, and only the "Do not send
     me an email…" box of their row stops them: the "needs an editor"
     email ⚠ [A10](#a10); the email of the comments an Author typed in the
     submission wizard, on the "Discussion added." row ⚠ [A19](#a19); and
     {OJS OMP} the email that tells an editor they were assigned to a new
     submission, on the "A new article, "Title," has been submitted." row
     ⚠ [A20](#a20). The letter "Editor Recommendation" {OJS OMP} answers to
     neither box (Rule 6, below the table). Nothing is stored for later;
     re-ticking the box brings back future events only.
   - 5b. **"Do not send me an email for these types of notifications."
     ticked** means the event still produces its task, where it has one,
     but the email that would accompany it is not sent to this account.
     One email ignores the box: that of a message sent with "Notify" or
     "Assign" on the Participants panel, which still arrives with the box
     ticked under "Discussion added."
     ([Stage participants A16](U35-stage-participants.md#a16)). So does
     the letter "Editor Recommendation" (Rule 6, below the table).
     <sup>td9</sup> For events
     whose email is optional for the sender (an announcement posted without
     its email box), the choice only matters when the sender chose to email.
   - 5c. **Unticking "Enable…" clears the email choice.** The email box
     greys out at once, keeping whatever tick it had; "Save" records it as
     unticked, and it shows unticked on the tab's next load. Re-ticking
     "Enable…" later leaves the email box unticked, so the event's emails
     come again until it is ticked once more.
   - 5d. **The choices are kept per journal, but some reach every journal.**
     The tab saves for the journal it was opened in, and each journal's tab
     shows its own set. Yet these emails, once turned off in one journal,
     stop from every other journal of the site too, while the other
     journals' tabs still show them on ⚠ [A23](#a23):
       - the announcement email, with either box of its row;
       - {OJS} the email of a published issue, with "Do not send me an
         email…" ticked;
       - {OJS} the email of an issue made open access, with either box of
         its row;
       - the monthly statistics email, with "Do not send me an email…"
         ticked; its task still comes.

     The "needs an editor" row holds in its own journal alone. <sup>d</sup>

     The site-level profile keeps yet another set. Its address is the journal's
     profile address with "index" in place of the journal's path, for
     example "…/index/user/profile" (*[User profile](U03-user-profile.md)*
     Rule 3); the site's home page has the same "index", and its "View
     Profile" under the signed-in name leads to the site-level profile. A
     user with a role in exactly one journal who opens that address is
     sent to that journal's profile, on the tab the address names
     (*[User profile](U03-user-profile.md)* Rules 2f and 3):
     "…/index/user/profile/notificationSettings" opens "Notifications",
     while the address with no tab, or with a word that names none
     ("…/index/user/profile/password", for one), opens "Identity". The
     site-level tab is seen by a user with roles in
     several journals or in none, and by the Site Administrator of a site
     with several journals (a site with one journal was not tried). No
     event listed on the tab is raised at site level, but two things saved
     there reach into the journals. Turning off the announcement row
     there, with either box, stops the announcement emails of every
     journal. Pressing "Save" there, even with nothing changed, stops the
     monthly statistics task and email of every journal. The journals' own
     tabs still show both rows ticked ⚠ [A4](#a4). The "needs an editor" row
     unticked there changes nothing in a journal.
   - 5e. **Registration presets the email choice.** A person who registers
     on a journal's own Register page with the box "Yes, I would like to be
     notified of new publications and announcements." unticked (*[Registration & account validation](U02-registration-and-account-validation.md)*)
     starts with "Do not send me an email…" ticked on every row of the
     "Public Announcements" group of that journal, and "Enable…" ticked as
     for everyone. Registering with the box ticked leaves every box at its
     default. The preset also stops the announcement emails of journals the
     person joins later (above, 5d). The site-level Register page offers the
     same box, but leaving it unticked there presets nothing: the journal's
     tab shows every box at its default, and its announcement emails arrive
     ([Registration & account validation A3](U02-registration-and-account-validation.md#a3)).
     <sup>h</sup>
6. **The roster: what each row governs.** Every row on the tab is one event
   type. The feature named in the second column raises it and says exactly
   when; this table says who is told, how, and whether an email carries
   the Unsubscribe link (Rule 7). "No task" means the event shows nothing
   in the application (no row in the Tasks panel, no screen announcing
   it), so the "Enable…" box only matters for the email. Three rows ("An
   issue has been made open access.", "Weekly email of outstanding tasks"
   and "Statistics report summary.") are raised by a *scheduled task*: a
   job the site runs on its own timer, which no screen and no action of a
   person starts (unlike scenario 9's issue email, which "Publish Issue"
   queues; "When emails arrive", Canonical scenarios). On the test
   installs that timer does not run, so no scenario produces the
   open-access email or the reminder email. The test tooling can start
   the monthly statistics run for a single journal
   ([Editorial statistics](U65-editorial-statistics.md#monthly-email)
   scenario 3 does), and its email and task are the last row below.
   <sup>e</sup>

   | Row (as on the tab) | Raised by (owner) | Who is told | In the application | Email (footer link?) |
   |---|---|---|---|---|
   | "A new announcement has been created." / "New announcement." | A Journal Manager posts an announcement (*[Announcements](U12-announcements.md)*) | every user with a role in the journal | no task | only when the announcement was posted with "Send an email about this to all registered users." ticked; link: yes |
   | "An issue has been published." {OJS} | A Journal Manager publishes an issue with "Send an email about this to all registered users." ticked in the "Publish Issue" dialog (*[Issues](U50-issues.md#publish-issue)*) | every user with a role in the journal | no task | yes; link: yes |
   | "An issue has been made open access." {OJS} | the day an issue of a subscription journal becomes open access, if the journal's open-access notification is on (those screens are *[Subscriptions & open access control](U51-subscriptions.md)*'s). A scheduled task raises it (above); no screen starts it | every user with a role in the journal | no task | yes; link: yes |
   | "A new article, "Title," has been submitted." | a new submission into a section (on a press, a series) whose form has an editor ticked under "Editorial Assignments" (Settings › Journal › "Sections", a section's "Edit"), or {OJS OMP} into a category that has one; the assignment itself is *[Submission wizard](U21-submission-wizard.md)*'s. {OJS OMP} Also a new submission whose draft already has a Section Editor or an Editor on it, with nobody ticked anywhere; the row below is raised for it too, so an Editor gets both emails ([Submission wizard A17](U21-submission-wizard.md#a17)) <sup>td10</sup> | {OJS OMP} the editors so assigned, and every Section Editor and Editor already on the draft when it is submitted. {OPS} nobody: the ticked Moderators are assigned without a word ([Submission wizard OPS10](U21-submission-wizard.md#ops10)), so the row's boxes change nothing ⚠ [OPS1](#ops1). In every application the managers get nothing from the row below once such an editor was assigned <sup>td10</sup> | no task | {OJS OMP} the "assigned editor" email, subject "You have been assigned as an editor on a submission to {journal name}"; link: no ⚠ [A8](#a8); sent even with "Enable…" unticked ⚠ [A20](#a20). {OPS} none <sup>td11</sup> |
   | "A new article has been submitted to which an editor needs to be assigned." | a new submission to which no "Editorial Assignments" setup assigned anybody, an editor already on the draft making no difference (*[Submission wizard](U21-submission-wizard.md#a17)*) <sup>td10</sup> | every user holding a manager-level role in the journal (*Actors & permissions*), the Site Administrator included wherever enrolled in one; a Section Editor, a Copyeditor (on a preprint server an Editorial Board Member), an Author and a Reader get neither task nor email <sup>e</sup> | a task, until "Assign" brings an editor to the submission or the submission is deleted (Rule 1); the assigned Section Editor gets none | the "needs an editor" email, subject "A new submission needs an editor to be assigned: "{title}""; link: no ⚠ [A8](#a8); sent even with "Enable…" unticked ⚠ [A10](#a10) |
   | "Discussion added." | a discussion is opened with the person as a participant, or an edit adds them to one (*[Discussions](U37-tasks-and-discussions.md)*); a message is sent to them with "Notify" or "Assign" on the Participants panel; the comments an Author types in the submission wizard open a discussion too, when the submission is sent in (*[Submission wizard](U21-submission-wizard.md)*) | the discussion's participants, except the person who opens it; of an edit, the participants it adds, but a person who adds themselves only when their own box is the first ticked one in the list ([Discussions](U37-tasks-and-discussions.md#edit) Rule 15a); of a "Notify" or "Assign" message, the person written to; of the wizard's comments every participant, the submitting Author included <sup>td12</sup> | a task reading "{who opened it} started a discussion: {subject}: {opening message}", with the longer texts cut: a subject of more than 200 characters to its first 200 and "...", a message of 199 characters or more to its first 199 and "..." (so a message of exactly 199 is complete and still ends in "..."). The window may show less (Rule 2b) <sup>td12</sup> | the whole message, however long, subject the discussion's subject, its From line naming the person who wrote it; link: yes, in Rule 7a's "Reply to this comment…" sentence. The email of the wizard's comments, subject {OJS} "Comments for the Editor", {OMP} "Cover Note to Editor", {OPS} "Comments for the Moderator", is the exception: link: no ⚠ [A8](#a8); sent even with "Enable…" unticked ⚠ [A19](#a19) <sup>td12</sup> |
   | "Discussion activity." | a reply is saved in a discussion the person is a participant of (*[Discussions](U37-tasks-and-discussions.md#reply)*) | the discussion's participants, except the person who wrote the reply <sup>td13</sup> | a task reading "{who replied} replied to {subject}: {message}", cut in the same way as the row above's. A person has one such row per discussion: a new reply's row takes the place of the last one's, and whoever replies loses theirs <sup>td13</sup> | the whole reply, subject "Re: {subject}", its From line naming the person who wrote it; link: yes, in Rule 7a's "Reply to this comment…" sentence <sup>td13</sup> |
   | "A reviewer has commented on "Title"." | a reviewer submits a review (*[Reviewer assignment & management](U27-reviewer-assignment-and-management.md)*) | only the editors assigned to the submission on its Participants panel: an Editor, a Section Editor, one limited to recommendations included, or {OJS} a Guest Editor; that panel's "Assign" offers no Journal Manager role, so a Journal Manager not assigned in an editor role gets nothing <sup>e</sup> | no task | the review-complete email, subject "Review complete: {reviewer} recommends {recommendation} for #{submission number} {authors} — "{title}"" ({submission number} and {authors} as in Rule 7a; {OMP} "Review complete: {reviewer} reviewed #{n} {authors} — "{title}"", the press's review form offering no recommendation); link: yes, in Rule 7a's "This is an automated message…" sentence |
   | "Weekly email of outstanding tasks" | the monthly reminder of outstanding tasks that *[Submissions dashboard (editorial)](U23-submissions-dashboard.md)* describes (the "Weekly" mislabel is noted in Fields); listed on a preprint server too, where the email is never sent ⚠ [OPS1](#ops1). A scheduled task raises it (above); no screen starts it | Journal Managers and Section Editors with submissions waiting on them (which submissions count is *[Submissions dashboard (editorial)](U23-submissions-dashboard.md)*'s to say) | no task | yes; link: yes, in Rule 7a's "This is an automated message…" sentence |
   | "Statistics report summary." | the monthly statistics email that *[Editorial statistics](U65-editorial-statistics.md#monthly-email)* describes, sent while the journal's "Editorial statistics" choice is "Send a monthly email to editors." (Settings that modify behavior). A scheduled task raises it (above); no screen starts it | every user holding a manager-level role in the journal (*Actors & permissions*), the Site Administrator included wherever enrolled in one, every Section Editor and {OJS} every Guest Editor; an Author and a Reader get neither task nor email, and neither do {OJS OMP} a Reviewer, a Copyeditor or a Funding Coordinator, {OMP} a Volume Editor and {OPS} an Editorial Board Member <sup>e</sup> | a task reading "This is a kind reminder for you to check your publication's health through the editorial report.", with no title line under it (Rule 2b); pressing it opens Statistics › "Editorial Activity" (Rule 2c) | the statistics email, subject "Editorial activity for {month}, {year}" ("Preprint Server activity for {month}, {year}" on a preprint server), with the spreadsheet "editorial-report.csv" attached; link: yes |

   Emails that no box on this tab governs:
   - {OJS OMP} "Your review assignment has been changed for {journal name}",
     to a reviewer whose review request was changed, with the task "Review
     assignment updated."; *[Reviewer assignment & management](U27-reviewer-assignment-and-management.md#a12)*
     records that gap;
   - "A new version was created for "{title}"", which creating a version
     sends to every user assigned to the submission, the Author included,
     each with the task "A new version of a submission was created"
     (*[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*).
     The email ends with an Unsubscribe link, but no row of the tab and no
     box of the Unsubscribe page stands for it, and "Unsubscribe" with
     every box ticked does not stop it (the same gap);
     <sup>td14</sup>
   - {OPS} "Preprint Posted Acknowledgement" and "New Version Posted
     Acknowledgement", which reach the preprint's contributors when "Post"
     is confirmed, the first one even when that only scheduled the preprint
     for a later date
     ([Publish, schedule & versions OPS2](U49-publish-schedule-and-versions.md#ops2));
     the "Preprint Posted" choice under Settings › Workflow ›
     "Emails" governs them
     (*[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*);
     <sup>td15</sup>
   - {OJS OMP} the letter "Editor Recommendation", which an editor limited
     to recommendations sends to the deciding editors
     (*[Editorial decision recording](U34-editorial-decision-recording.md#recommendation)*).
     The discussion it opens puts a task in their Tasks panels, and that
     task follows the "Enable…" box of the "Discussion added." row; the
     letter arrives whatever the two boxes hold. It has no Unsubscribe link
     and no hidden headers (Rule 7c), though the other emails of that
     discussion carry both. <sup>td16</sup>

   Publishing or scheduling a version raises no task, and {OJS OMP} sends
   the submission's Author no email
   (*[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*).
   <sup>td17</sup>
7. **Notification emails and their footer.** <sup>f</sup>
   - 7a. An email marked "link: yes" in Rule 6, the new-version email and
     {OJS OMP} the email that tells a reviewer their review request was
     changed end with a footer: a dash ("—") on a line of its own, then one
     of the three sentences below. In each, "Unsubscribe" or "unsubscribe"
     is the link, and the journal name links to the journal. The emails are sent as HTML only; a mail
     program that shows an email as text (the mail catcher's "Text" tab,
     for one) prints each link's address in parentheses after the link's
     words. The sentences:
     - "Unsubscribe from emails sent by {journal name}." on the
       announcement, issue, statistics and new-version emails;
       <sup>e</sup> <sup>td14</sup>
     - "This is an automated message from {journal name}. You can unsubscribe from this email at any time." {OJS OMP}, on three emails: the review-complete email; "Your review assignment has been changed for {journal name}", which unsubscribing does not stop (Rule 6, below the table); and the reminder of outstanding tasks (a scheduled task sends the reminder; no screen does);
     - "Reply to this comment at #{submission number} {authors} or
       unsubscribe from emails sent by {journal name}." on the discussion
       emails: a first message, a reply, and a message sent with "Notify"
       or "Assign" <sup>td18</sup>. The email of the wizard's comments
       (Rule 6) has no footer. {submission number} is the number the submission's
       workflow page shows at its top; {authors} is the first author's
       family name, followed by "et al." when the submission has more
       than one author. The "#{submission number} {authors}" part links
       to the submission's workflow: a Journal Manager who presses it
       lands there, while the submission's Author and {OJS OMP} a
       reviewer, signed in, land on the page "The current role does not
       have access to this operation." instead ⚠ [A16](#a16). {OJS OMP} To
       a person asked to review the submission under "Anonymous
       Reviewer/Anonymous Author" (in any round, even a request since
       cancelled), the authors are left out, and the link reads "#{submission number}" alone; every other addressee of
       the same discussion, and a reviewer under "Anonymous
       Reviewer/Disclosed Author" or "Open", still reads the authors.
   - 7b. The link is personal and permanent: it names the addressee and the
     notification it came with, needs no sign-in (except on a journal that
     requires a login, Rule 8a), and keeps working every time it is opened.
     It stops working only if the notification it came with is deleted, as a task can be from the Tasks panel ⚠ [A7](#a7).
     The application deletes some itself (Rule 1): a reply's link stops
     working once a later reply in the discussion is saved or the person
     replies, and a first message's once the discussion is deleted or an
     edit takes the person off it. <sup>td19</sup> The link of a task lost to
     the deletion of another submission (Rule 1) stops working too.
     <sup>j</sup>
   - 7c. The same emails also carry the hidden headers that let a mail
     program show its own "Unsubscribe" button. Whether that button works is
     an open question ⚠ [A5](#a5); the link in the footer is the supported
     way.
   - 7d. Both the link and the headers depend on a secret the system administrator sets in the configuration file, which no screen shows (Settings). Without it, the footer link opens the "404 Not Found" page ⚠ [A6](#a6).
8. **The Unsubscribe page.** <sup>f</sup>
   - 8a. **Reaching it.** The footer link opens the page in the journal's
     reader-facing layout, signed in or not. A journal that requires a login
     is the exception ("Users must be registered and log in to view the
     journal site." ticked under Settings › Users & Roles › "Site Access
     Options"; "…the press site." on a press, "…the server site." on a
     preprint server): there a signed-out person gets the Login page, and
     reaches the Unsubscribe page only after signing in ⚠ [A21](#a21).
     The link's address ends
     "…/notification/unsubscribe?validate={code}&id={notification number}":
     a long code, and the number the application gave the notification the
     email came with (not the submission's number); no screen shows either,
     and nothing below needs them matched. Three broken links open the bare
     "404 Not Found" page instead (that text alone, without the journal's
     header): "…?id={notification number}" (the code and its name cut
     out); "…?validate={code}" (everything from the "&" on deleted); and
     the intact address with a number no notification has in place of
     {notification number} (999999999, for one). An address whose code was
     cut short, the part after its last dot missing, opens a blank page
     instead ⚠ [A24](#a24). The bare "404 Not Found" page is
     what an intact link opens once the addressee has deleted, from their
     own Tasks panel, the task that came with that email (Rule 7b; another
     participant deleting their own row changes nothing), or once the
     application has removed that task (Rule 7b). The discussion
     emails (Rule 6) are the ones to try that on: their link comes with
     the task itself.
   - 8b. **What it shows.** The heading, sentence, boxes, "user profile"
     link and "Unsubscribe" button described in Fields. The sentence names
     the addressee's email address and the journal, whoever is signed in.
   - 8c. **What "Unsubscribe" saves.** The page replaces the addressee's
     email choices for that journal with its boxes: every ticked box becomes
     "Do not send me an email…" ticked on the tab, and every unticked box
     becomes unticked there, even if the person had ticked it on the tab
     before ⚠ [A2](#a2). The "Enable…" boxes are never touched: tasks and
     notices continue.
   - 8d. **The result page.** After "Unsubscribe" the page reads "You have
     been unsubscribed" with "The email address {email} has been
     successfully unsubscribed. We'll no longer send you those emails. You
     can resubscribe to email notifications at any time from your user
     profile." It says so even when "Unsubscribe" was pressed with every box
     unticked, which switches every email of that journal on ⚠ [A2](#a2).
     The page can go stale: if it is left open while the person
     signs out in another tab of the same browser (or clears the browser's
     cookies) and "Unsubscribe" is then pressed on the old page, it
     reads "We could not unsubscribe you" with "There was an unexpected
     error and we could not unsubscribe the email address {email}. You can
     unsubscribe from all email notifications in your user profile or
     contact us directly for help." Opening the emailed link afresh works
     again. A sign-in alone in another tab leaves the open page working.
   - 8e. **The "user profile" link** on both pages opens the journal's
     Profile page on its first tab, "Identity", not on "Notifications"; a
     signed-out visitor is asked to sign in first and then lands there.
9. **Toasts.** A toast is the application's generic short message: a white
   box with a coloured left edge at the top right of the editorial page.
   When several arrive they stack, each new one under the last. <sup>g</sup>
   - 9a. **Three looks.** A success message has a green edge (after a
     save: "Your changes have been saved." unless the screen has a more
     specific sentence). A plain notice has a blue edge (for one, "The
     plugin "Custom Block Manager" has been enabled." after ticking that
     plugin under Settings › Website › "Plugins"). A warning, for a
     refused action or a server error, has a pink edge: for one, "Please
     ensure that you have filled out the message field and included
     someone other than yourself in the discussion." after "Notify" is
     pressed with "Message" empty in the "Notify" side panel (on a
     submission's Participants panel, a person's "More Actions" ›
     "Notify"; *[Stage participants](U35-stage-participants.md#notify)*).
   - 9b. **Closing.** Every toast has a "×" close control (named "Close"
     for screen readers). With no window open over the page, a press on
     the "×" removes the toast, and a toast left alone disappears by
     itself after a few seconds, staying while the pointer rests on it.
     The same holds over an open window (the "Notify" side panel showing
     9a's warning, or the "Add a Component" window of
     *[Submission intake configuration](U58-submission-intake-configuration.md)*
     after "Save" with -survey typed in "Key", whose warning reads "The
     key can contain only alphanumeric characters, underscores, and
     hyphens, and must begin and end with an alphanumeric character."):
     the "×" removes the toast and the pointer resting on it keeps it, and
     the window stays open.
   - 9c. **Messages that are not toasts.** A form the server rejected
     shows no toast: its errors appear inside the form under the heading
     "Errors occurred processing this form" (the Profile page's
     "Password" tab with a wrong current password, for one), and that
     notice also removes itself, after about seven seconds. Some screens
     show the success message inside the form instead of as a toast
     (*[User profile](U03-user-profile.md)*'s Identity tab, for one); that
     is the screen's choice, described by its spec.

## Side effects

- **Marking, deleting** (Rule 3) changes the bell's badge, read after
  "Close": it counts unread rows only (up for "Mark New", down for "Mark
  Read" and for deleting an unread row; deleting a read row leaves it). The
  reader-side count follows on the next reader-facing page opened (Rule 4).
  There is nothing to save or confirm.
- **Deleting a task** also ends the Unsubscribe link of the email that
  announced it (Rule 7b) ⚠ [A7](#a7).
- **Saving the Notifications tab** (Rule 5) changes only future events, for
  some emails in the site's other journals as well (Rule 5d); existing tasks
  stay, and no email is sent or recalled.
- **Unsubscribing** (Rule 8) rewrites the addressee's email choices for that
  journal; the tab shows the result the next time it is opened. No email
  confirms it.
- **Emails**: every email in Rule 6 is that feature's; this spec adds only
  the footer and the choice that suppresses it. <sup>e</sup>

## Settings that modify behavior

- **Editorial statistics email (per journal).** Settings › Workflow ›
  "Emails", group "For Editors", field "Editorial statistics": "Send a
  monthly email to editors." (the default on the test installs and on
  every new journal) lists the "Statistics report summary." row on the tab
  and sends the monthly email; "Do not send the email to editors." removes
  the row from the tab (the Unsubscribe page keeps its box ⚠ [A9](#a9))
  and stops the email; choosing the first again brings the row back on
  the tab's next load, as the person had left it. The exception is a person
  who pressed "Save" on the tab while the row was away, whatever they
  changed there: their row comes back with "Enable…" unticked and its email
  box greyed out, and they get neither the task nor the email
  ([Editorial statistics A14](U65-editorial-statistics.md#a14)).
  <sup>i</sup>
- **The API secret (configuration file, no screen).** A key the system administrator writes into the configuration file; no screen shows or sets it. Set on the test installs; without it the Unsubscribe links and headers are dead (Rule 7d) ⚠ [A6](#a6). <sup>i</sup>
- **Rows per page (configuration file, no screen).** The Tasks panel's page
  size, 25 on a default install; the panel's own "Items per page:" choice
  changes it for the moment only (Rule 2b). <sup>i</sup>
- **The journal's "Forms" languages.** Settings › Website › "Setup" ›
  "Languages", the "Forms" column
  (*[Languages and locales](U57-languages-and-locales.md#form-languages)*);
  a new journal has its primary language alone there. With English alone
  the signed-in name carries the unread count on a page read in English
  (Rule 4a); with French ticked as well, or on a page read in French, it
  carries none (Rule 4c) [A15](#a15). <sup>c</sup>
- **The announcement's and the issue's email box** ("Send an email about
  this to all registered users.", Rule 6) **and the open-access
  notification** decide whether those events send email; they belong to
  *[Announcements](U12-announcements.md)*, *[Issues](U50-issues.md)* and
  *[Subscriptions & open access control](U51-subscriptions.md)*. The
  journal's "Enable announcements" switch does not. While it is off the
  side menu no longer offers the Announcements page, but the page still
  opens at its address ("…/management/settings/announcements"), and an
  announcement added there still emails every user with a role in the journal, and its "Visit
  our website to read the full announcement" link opens "404 Not Found"
  ([Announcements A8](U12-announcements.md#a8)). <sup>e</sup>

## Cross-feature interactions

- **User profile** owns the Notifications tab as a screen: the tabs, the
  "Save" button and message, the pairing of the two boxes as a form
  behaviour, and the site-level profile. This spec owns what the boxes mean
  (Rule 5) and the row list (Fields).
- **Registration & account validation** owns the "Yes, I would like to be
  notified…" box; its effect on the tab is Rule 5e.
- **Navigation menus & site chrome** owns the editorial header and the
  reader-side header the bell and the count sit in; the bell's window and
  the count's value are this spec's (Rules 2 and 4).
- **Submission wizard**, **Publish, schedule & versions**, **Reviewer
  assignment & management**, **Submissions dashboard**,
  **[Announcements](U12-announcements.md)**, **[Issues](U50-issues.md)**,
  **[Subscriptions & open access control](U51-subscriptions.md)**,
  **[Stage participants](U35-stage-participants.md)** and
  **[Discussions](U37-tasks-and-discussions.md)** each raise the events in Rule 6 and own their
  triggers, recipients and email texts; the discussion form ("Add
  discussion" on a stage's list of discussions) and its reply are
  *Discussions*'.
  **Review stage & rounds** owns the
  decision tasks that an editorial decision raises and that also land in
  the Tasks panel (for one, "Revision required." on a journal and
  "Revisions to consider in External Review." on a press); they have no
  row on the tab and cannot be switched off.
- **Emails management** owns the templates the notification emails are built
  from; the footer is added after the template and is not editable there.

## Canonical scenarios

Scenarios 1–6 and 8–11 run on a scratch journal with throwaway accounts,
because they change notification choices and raise tasks that would
linger; scenario 7, which only looks, uses a ready account on the seeded
journal, and its site-level step needs a second journal on the site. The
ready accounts and their passwords, the mail catcher's address and the
tooling recipe are in the footnote. <sup>s0</sup>

**The scratch journal.** Its accounts' Notifications tabs start at their
defaults, and the Site Administrator is a Journal Manager of it, so every
new submission's "needs an editor" task reaches them too (Rule 6). Its
only "Forms" language is English, as on the seeded journal, and every
page is read in a window 992 px or wider, so the unread count sits
beside the name (Rules 4a, 4c), except where a step narrows the window.

**When emails arrive.** Every email in scenarios 1–6, 10 and 11 leaves at
the moment of the action and is in its mailbox within seconds. Where a
scenario says a mailbox holds no email for a submission, a discussion or
a review, wait until the other person's email for the same one has
arrived, then look for an email about that title or that discussion's
name alone: the mailbox's earlier emails stay and do not count. Scenario
9's issue email is different: "Publish Issue" only queues it for the
site's background jobs, and on the test installs the jobs do not run by
themselves. After "Publish Issue", run the site's background jobs (the
footnote says how) and judge both mailboxes only once they have run.

1. **A submission raises a task, and the bell counts it**

   Given: an Author and a Journal Manager, throwaway accounts on a scratch
   journal; the Manager has no task yet and is not the Site Administrator
   (Rule 2d). <sup>s1</sup>

   - **The Author submits**: the Author submits a new submission (the
     wizard to its "Submit" dialog; on a preprint server its "For Readers"
     step's "Relation status" answered "This preprint has not been
     published elsewhere.").
   - **The bell**: the Journal Manager opens any editorial page after the
     submission (or reloads the one that is open): a red "1" on the bell;
     a page that was already open before the submission still shows no
     number (Rule 2a).
   - **The reader-side count**: on the journal's home page the Manager's
     name in the header reads "{name} 1"; under the name are "Dashboard"
     and "View Profile" and no list of tasks: it is a count only (Rule 4).
   - **The narrow window**: narrow the browser window below 992 px and,
     on the journal's home page, press "Open Menu": the Manager's name is
     listed bare, with "Dashboard", "View Profile" and "Logout" under it,
     and the number follows "Dashboard": "Dashboard 1" (Rule 4b). Widen
     the window back to 992 px or more.
   - **The Tasks window**: back on an editorial page, press the bell: the
     "Tasks" window opens with one row, its sentence in bold, "A new
     article has been submitted to which an editor needs to be assigned."
     (worded per application as in Fields), with the submission's title
     under it; while the window is open the bell in the header is greyed
     out with no number.
   - **The margin of the row**: press 4 px inside the row's bottom
     right-hand corner: nothing happens; the window stays as it is
     (Rule 2c).
   - **Opening the task**: press the row's sentence: {OJS OMP} the
     submission's workflow opens over the submissions dashboard (Rule 2c);
     {OPS} the window is left for another page, which is not judged here
     ⚠ [OPS3](#ops3).
   - **The blank space beside the sentence**: back on an editorial page,
     press the bell, then press the blank space to the right of the row's
     sentence, on the sentence's line: the same page opens as after the
     press on the sentence (Rule 2c).
   - **Control**: back on any editorial page the bell shows no number,
     opening the window again shows the row's sentence in regular type,
     and the journal's home page now reads "{name} 0" (Rule 4, *Side
     effects*).

2. **Mark New, Mark Read, Delete**

   Given: a Journal Manager, a fresh throwaway account on the scratch
   journal with no task yet (not scenario 1's Manager), and the Author;
   the Author has submitted twice, the second submission at least a
   second after the first ([A12](#a12)), and the Manager has not opened
   the Tasks window in between, so the window holds exactly two rows,
   both unread, and the bell shows "2"; a second Journal Manager of the
   journal who has not opened their window either. <sup>s2</sup>

   - **Newest first**: open the window: the first row carries the later
     submission's title under its sentence, the second row the earlier
     submission's (Rule 2b).
   - **A box on every row, none above them**: each row starts with a box,
     and none stands above the rows, so no box ticks every row at once
     (*Fields & validation*, "The Tasks panel").
   - **"Mark Read" with no box ticked**: press "Mark Read": both rows stay
     bold and no message appears (Rule 3).
   - **"Mark Read"**: tick the first row and press "Mark Read": the row's
     sentence turns to regular type and its box is unticked again. Press
     "Close": the bell shows "1".
   - **"Mark New"**: open the window again, tick the same row and press
     "Mark New": the row is bold again.
   - **The Escape key**: press Escape: the window closes, and the bell
     shows "2" (*Fields & validation*, "The Tasks panel").
   - **"Delete"**: open it again, tick both rows and press "Delete": both
     rows vanish at once with no question asked and the list reads "No
     Items"; press "Close": the bell shows no number. Reload the page:
     still no number, and the window is still empty.
   - **Control**: the second Journal Manager opens their own Tasks window:
     their two rows for the same submissions are still listed; what one
     Manager deletes leaves another's rows untouched (*Actors &
     permissions*).

3. **Unticking "Enable…" stops the task**

   Given: two Journal Managers, A and B, and an Author, throwaway accounts
   on a scratch journal whose "Journal initials" are "SJA"; a second section
   there (on a press, a series) whose form has a Section Editor ticked under
   "Editorial Assignments", the first section having nobody; a second scratch
   journal, its initials "SJB", with an Author of its own, where Manager A is
   a Journal Manager too and Manager B has no role; Manager A on the first
   journal's Profile › "Notifications". <sup>s3</sup>

   - **Manager A unticks "Enable…"**: untick "Enable these types of
     notifications." under "A new article has been submitted to which an
     editor needs to be assigned." (its email box greys out) and press
     "Save": the toast "Your changes have been saved." appears at the top
     right (Rule 9). Manager B changes nothing.
   - **The toast**: press "Save" again at once: a second toast stacks
     under the first; press the first toast's "×": it goes; the other
     stays while the pointer rests on it and disappears by itself a few
     seconds after the pointer leaves (Rule 9).
   - **The Author submits**: the Author submits a new submission into the
     first section (on a press, with no series).
   - **Manager A's window**: gains no row for this submission, and the
     number on the bell does not grow (the rows from earlier submissions
     stay) (Rule 5a).
   - **Manager B's window**: gains the row.
   - **Manager B's mailbox**: holds an email whose subject is "A new
     submission needs an editor to be assigned: "{title}"" (Rule 6).
     Manager A's mailbox is not judged here ⚠ [A10](#a10).
   - **Manager A's other journal**: Manager A opens Profile ›
     "Notifications" in the second journal: "Enable…" is ticked under the
     same row. That journal's Author submits a new submission there: Manager
     A's window gains the row for it (Rule 5d).
   - **The journal's initials**: in Manager A's window the new row shows
     "SJB" between its sentence and the submission's title; the rows in
     Manager B's window, who has a role in one journal alone, show no
     initials (Rule 2b).
   - **Manager A re-ticks the box**: back on the first journal's Profile ›
     "Notifications", tick "Enable…" again: the email box is offered again,
     unticked; press "Save": the window still holds no row for the Author's
     submission; nothing was stored while the box was unticked (Rule 5a).
   - **A submission that gets its editor by itself**: the Author submits a
     new submission into the second section, the one with the Section Editor
     (on a press, into the series): neither Manager's window gains a row for
     it (Rule 6).
   - **The Section Editor so assigned** {OJS OMP}: their mailbox holds an
     email whose subject is "You have been assigned as an editor on a
     submission to {journal name}", and their Tasks window holds no row for
     the submission (Rule 6). What a preprint server's Moderator is told is
     not judged here [OPS1](#ops1).
   - **Control**: the Author submits into the first section again: Manager
     A's window gains the row for this submission; re-ticking brings back
     future events only (Rule 5a).

4. **Ticking "Do not send me an email…" keeps the task, stops the email**

   Given: two Journal Managers, A and B, a Section Editor and an Author,
   and {OJS OMP} a Funding Coordinator too, throwaway accounts on the scratch
   journal; a draft of the Author's, not yet submitted, with the Section
   Editor already assigned to it; a submission of the Author's that was
   declined with nobody assigned to it, whose "needs an editor" row both
   Managers' Tasks windows hold; Manager A on Profile › "Notifications".
   <sup>s4</sup>

   - **Manager A ticks the email box**: tick "Do not send me an email for
     these types of notifications." under "A new article has been
     submitted to which an editor needs to be assigned." and press "Save".
     Manager B changes nothing.
   - **The Author submits**: the Author submits a new submission.
   - **Both Tasks windows**: both managers get the task in their Tasks
     window (Rule 5b).
   - **Manager A's mailbox**: once Manager B's email for this submission
     has arrived (Control), holds no email with its subject ("When emails
     arrive").
   - **Manager B assigns the Funding Coordinator** {OJS OMP}: Manager B
     opens the submission's workflow from the Dashboard and assigns the
     Funding Coordinator to it with "Assign" on its Participants panel,
     writing no message (the window is
     *[Stage participants](U35-stage-participants.md)*'): both Managers'
     Tasks windows still hold the row for this submission's title, which has
     no editor yet (Rule 1).
   - **Manager B assigns the Section Editor**: from the same submission's
     workflow, Manager B assigns the Section Editor with "Assign" on its
     Participants panel, again writing no message: neither Manager's Tasks
     window holds the row for this submission's title any more, and the
     Section Editor's Tasks window holds no row for it either (Rules 1, 6).
   - **Manager B deletes the declined submission**: Manager B opens the
     declined submission's workflow, presses "Delete" ({OPS} on its
     "Production" page) and then "Confirm" (the question is
     *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*'):
     neither Manager's Tasks window holds the row
     for that submission's title any more (Rule 1).
   - **Manager A unticks "Enable…"**: back on Profile › "Notifications",
     untick "Enable these types of notifications." under the same row:
     its "Do not send me an email…" box greys out and keeps its tick;
     press "Save" (Rule 5c).
   - **The tab's next load**: open Profile › "Notifications" again: under
     that row "Enable…" is unticked and the email box is greyed out and
     unticked (Rule 5c).
   - **Manager A ticks "Enable…" back**: tick it: the email box is offered
     again, unticked; press "Save" (Rule 5c).
   - **The Author submits again**: the Author submits a second new
     submission: Manager A's mailbox holds the email whose subject is "A
     new submission needs an editor to be assigned: "{title}"" with the
     second submission's title; the event's emails come again (Rule 5c).
   - **The Section Editor ticks the discussions' email box**: the Section
     Editor opens Profile › "Notifications", ticks "Do not send me an
     email for these types of notifications." under "Discussion added."
     and presses "Save".
   - **The Author submits the draft with comments**: the Author presses
     "Complete submission" in the draft's row on My Submissions, types
     "Please note the data set is under embargo." into the wizard's
     comments box ({OJS} "Comments for the Editor" and {OMP} "Cover Note
     to Editor" on the "For the Editors" step, {OPS} "Comments for the
     Moderator" on the "For Readers" step;
     *[Submission wizard](U21-submission-wizard.md)*) and submits the
     draft.
   - **The Section Editor's Tasks window**: holds a row reading "{the
     Author's name} started a discussion: Comments for the Editor: Please
     note the data set is under embargo.", with the comments box's own
     title, as above, on a press and a preprint server (Rules 5b, 6).
   - **The Section Editor's mailbox**: wait until the Author's mailbox
     holds the Author's own copy of the comments, an email whose subject
     is the comments box's title; the Section Editor's mailbox holds no
     email with that subject (Rules 5a, 6).
   - **The email of the assignment** {OJS OMP}: the Section Editor's mailbox
     does hold an email whose subject is "You have been assigned as an editor
     on a submission to {journal name}": it answers to the row "A new article,
     "Title," has been submitted.", whose boxes were left alone (Rules 5b, 6).
   - **Control**: Manager B's mailbox holds the email whose subject is "A
     new submission needs an editor to be assigned: "{title}"" with the
     first submission's title: the box stopped Manager A's email alone.

5. **Unsubscribing from an email's footer link**

   Given: a Journal Manager and an Author, throwaway accounts on the
   scratch journal, a submission of the Author's there, not published, with
   a Section Editor assigned to it, and a signed-out visitor's browser; the
   Manager on that submission's workflow page, on its Submission stage
   ({OPS} on "Production"). <sup>s5</sup>

   - **The Manager opens a discussion**: in the list headed "Pre-Review
     Discussions" (on a preprint server "Discussions"), press "Add
     discussion", tick the Author's box under "Participants" (the Manager's
     own box arrives ticked), type "Footer check" into "Subject" and "Please
     read the footer." into "Message" and press "OK" (the window is
     *[Discussions](U37-tasks-and-discussions.md)*').
   - **The Author's mailbox**: holds an email whose subject is "Footer
     check", the Manager's name in its From line, ending "Reply
     to this comment at #{submission number} {authors} or unsubscribe from
     emails sent by {journal name}." (Rule 7a; {authors} is the Author's
     family name, the one author), with "unsubscribe" as the link and
     {journal name} a link to the journal; shown as text (the mail
     catcher's "Text" tab), each link's address follows the link's words
     in parentheses.
   - **The Manager, who opened it**: once the Author's email has arrived,
     the Manager's mailbox holds no email with that subject, and the
     Manager's Tasks window holds no row for the discussion (Rule 6).
   - **The Unsubscribe page, signed out**: open the "unsubscribe" link in
     the signed-out browser: the "Unsubscribe" page shows "Select the
     emails that you no longer wish to receive at {the Author's address}
     from {journal name}.", every box ticked, and the button
     "Unsubscribe". Press it: "You have been unsubscribed" with the
     sentence naming the Author's address (Rule 8d). Open the link again:
     the page shows again, boxes ticked (Rule 7b).
   - **No email confirms it**: the Author's mailbox still holds the
     discussion's email alone (*Side effects*).
   - **Three broken links**: open the link with everything from its "&"
     on deleted; with the code and its name cut out, so the address ends
     "…?id={notification number}"; and intact but with 999999999 in place
     of the notification number: each opens the bare "404 Not Found"
     page, that text alone, without the journal's header (Rule 8a).
   - **"user profile", signed out**: open the intact link once more and
     press "user profile": the Login page; sign in as the Author: the
     journal's Profile page opens on "Identity" (Rule 8e).
   - **The Author's tab**: press "Notifications": under every row of the
     tab, "Do not send me an email for these types of notifications." is
     ticked, and "Enable these types of notifications." is still ticked
     (Rule 8c); the tab has no row that the Unsubscribe page did not list
     a box for.
   - **The Author opens the discussion's task** {OJS OMP}: on My
     Submissions press the bell, then the row reading "{the Manager's
     name} started a discussion: Footer check: Please read the footer.":
     the submission's workflow opens in a panel over My Submissions, on
     the Submission stage, with the discussion "Footer check" on screen
     (Rule 2c). Not run on a preprint server, where the page that opens
     for the Author does not list the discussion ⚠ [A18](#a18).
   - **The Author replies**: on that page ({OPS} on the preprint opened from
     My Submissions, under "Discussions", the last entry of the "Preprint"
     group) press "Footer check", then "Add Message", type "The footer is
     fine." and press "OK".
   - **The Manager's email of the reply**: the Manager's mailbox holds an
     email whose subject is "Re: Footer check", the Author's name in its
     From line, ending with the same "Reply to this comment at…" sentence
     (Rules 6, 7a).
   - **The Manager opens the reply's task**: on the Dashboard press the
     bell, then the row reading "{the Author's name} replied to Footer
     check: The footer is fine.": the submission's workflow opens in a panel
     over the submissions dashboard, on the Submission stage ({OPS} on
     "Workflow: Production"), with the discussion "Footer check" on screen
     (Rule 2c).
   - **The Manager opens a second discussion**: as before ("Add
     discussion", the Author's and the Section Editor's boxes ticked,
     "Second check" into "Subject", "Still reading?" into "Message", "OK"):
     the Section Editor's mailbox holds an email whose subject is "Second
     check".
   - **A toast over the "Notify" panel**: on the same workflow page's
     Participants panel, press the Author's "More Actions" › "Notify",
     leave "Message" empty and press "Notify": a pink-edged toast at the
     top right reads "Please ensure that you have filled out the message
     field and included someone other than yourself in the discussion."
     (Rule 9a); it stays while the pointer rests on it and disappears by
     itself a few seconds after the pointer leaves, while the "Notify"
     side panel stays open (Rule 9b).
   - **Control**: once the Section Editor's email of the second discussion
     has arrived, the Author's mailbox holds no email with the subject
     "Second check" (the first discussion's email is still there),
     while the Author's Tasks window holds a new row reading "{the
     Manager's name} started a discussion: Second check: Still reading?":
     the email stopped, the task kept (Rule 8c).

6. **The link acts on the addressee, not on whoever is signed in**

   Given: a Journal Manager and an Author, throwaway accounts on the
   scratch journal (not scenario 5's), a submission of the Author's there
   that lists a second author after the Author, and in the Author's
   mailbox the email of a discussion the Manager opened on it as in
   scenario 5's first step; the Manager signed in. <sup>s6</sup>

   - **The footer with two authors**: the Author's email ends "Reply to
     this comment at #{submission number} {authors} or unsubscribe from
     emails sent by {journal name}.", where {authors} reads the Author's
     family name followed by "et al." (Rule 7a).
   - **The page, signed in as the Manager**: open the email's
     "unsubscribe" link: the page names the Author's address, not the
     Manager's (Rule 8b).
   - **The stale page**: leave it open; in another tab of the same browser
     sign out; back on the old page press "Unsubscribe": "We could not
     unsubscribe you" with "There was an unexpected error and we could not
     unsubscribe the email address {the Author's address}. You can
     unsubscribe from all email notifications in your user profile or
     contact us directly for help." (Rule 8d).
   - **The link afresh**: still signed out, open the emailed link afresh:
     the page shows again with the Author's address (Rule 8d).
   - **A sign-in in another tab**: leave the page open; in another tab of
     the same browser sign in as the Manager again; back on the page,
     untick every box but "Discussion added." and press "Unsubscribe": the
     success page shows; a sign-in alone leaves the open page working
     (Rule 8d).
   - **"user profile", signed in**: press "user profile": the journal's
     Profile page opens on "Identity" (Rule 8e).
   - **The Author's tab**: now has "Do not send me an email…" ticked on
     "Discussion added." only.
   - **Control**: the Manager's own tab is unchanged.

7. **The rows, per application, and the site-level tab**

   Given: a Journal Manager, a ready account on the seeded journal, on
   Profile › "Notifications"; the Site Administrator, with unread tasks,
   on a site that holds more than one journal (Rule 5d). <sup>s7</sup>

   - **The rows**: the tab lists the four groups with exactly the rows in
     Fields for this application, "Editors" holding "Weekly email of
     outstanding tasks" and "Statistics report summary.", every "Enable…"
     box ticked and every email box unticked; {OPS} the space before the
     comma in the "Submission Events" group's first row is not judged
     ⚠ [OPS2](#ops2).
   - **The site's home page as a Manager**: open the site's own home page:
     the Manager's name in the header is bare, with no number (Rule 4).
   - **The site-level tab**: as the Site Administrator, open the site-level
     profile at "…/index/user/profile" (Rule 5d) and its "Notifications"
     tab: the same groups, without "Statistics report summary.".
   - **The site-level bell**: press the bell on that page: the same "Tasks"
     window, with the same rows as from a journal's editorial page
     (Rule 2d).
   - **Control**: on the site's own home page the Site Administrator's
     name is bare too, and at a desktop-width window the "Dashboard"
     entry in the list under it reads "Dashboard" alone; the number the
     bell shows is written after "Dashboard" in the page's source, where
     the browser's page inspector finds it, but not displayed
     [A13](#a13) (Rule 4); with the window narrowed below 992 px and
     "Open Menu" pressed, the same entry displays it, "Dashboard {n}" with
     {n} the number the bell shows (Rules 4b, 4d).

8. **Registration presets the email choice**

   Given: two visitors, signed out, on a scratch journal's "Register"
   page. <sup>s8</sup>

   - **Registering with the box unticked**: the first visitor registers
     with "Yes, I would like to be notified of new publications and
     announcements." unticked, then signs in and opens Profile ›
     "Notifications": under every row of "Public Announcements", "Enable…"
     is ticked and "Do not send me an email…" is ticked (Rule 5e).
   - **The reader-side header**: on the journal's home page the new
     account's name shows without a number: a Reader sees the bare name
     (Rule 4).
   - **Control**: the second visitor registers with the box ticked: both
     boxes are at their defaults on every row.

**Application-specific**

9. **An issue's email and its Unsubscribe link** {OJS}

   Given: a Journal Manager, a Reader and an Author, throwaway accounts
   on a scratch journal set up fresh for this scenario, not the one
   scenarios 1–6 used, so the Author's Notifications tab is untouched by
   scenario 5; the journal holds one unpublished issue, listed under
   Issues › Future Issues as "Vol. 1 No. 1 (2026): {title}". <sup>s9</sup>

   - **The Reader unticks "Enable…"**: the Reader opens Profile ›
     "Notifications", unticks "Enable…" under "An issue has been
     published." and saves; the Author never opens Profile ›
     "Notifications", so every box on the Author's tab is still at its
     default.
   - **The Manager publishes the issue**: the Manager opens Issues › Future
     Issues, presses the small arrow at the start of the issue's row to
     show its actions, presses "Publish Issue" and, in the dialog, leaves
     "Send an email about this to all registered users." ticked (it
     arrives ticked) and confirms "OK"
     (*[Issues](U50-issues.md#publish-issue)* owns that dialog; an issue with no articles publishes without a
     warning). Run the site's background jobs ("When emails arrive"
     above).
   - **The Author's mailbox**: holds the issue email: its subject is "Just
     published: Vol. 1 No. 1 (2026): {title} of {journal name}", and its
     footer (Rule 7a) reads "Unsubscribe from emails sent by {journal
     name}." with "Unsubscribe" as the link.
   - **Control**: the Reader's mailbox holds no email with that subject
     (Rule 5a).

   A press and a preprint server have no issues and no issue row on the
   tab (Fields); nothing runs there.

10. **Publishing raises no task for the Author; a new version does** {OJS OMP OPS}

    Given: an Author and a Journal Manager, throwaway accounts on the
    scratch journal ({OJS} it holds a published issue); a submission of
    the Author's there, in Production and not published, the Manager not
    assigned to it; the Author has no task yet; {OPS} the Author has ticked
    "Do not send me an email for these types of notifications." under every
    row of Profile › "Notifications" and saved. <sup>s10</sup>

    - **The Manager publishes the submission**: on its "Title & Abstract"
      page press "Schedule For Publication" ({OMP} "Publish", {OPS} "Post"),
      {OJS} choose the published issue, and confirm (the steps are
      *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*').
    - **The Author's Tasks window**: the Author opens any editorial page
      after the publish: no number on the bell; press the bell: the list
      reads "No Items" (Rules 2b, 6).
    - **The acknowledgement** {OPS}: the Author's mailbox holds an email
      whose subject is "Preprint Posted Acknowledgement": no box of the tab
      governs it (Rule 6).
    - **The Manager creates a new version**: on the same page press "Create
      New Version" and answer "Yes".
    - **The bell**: the Author opens any editorial page: a red "1" on the
      bell (Rule 2a).
    - **The new version's row**: press the bell: one row, its sentence in
      bold, "A new version of a submission was created", with the
      submission's title under it (Rules 2b, 6).
    - **Opening the task**: press the row's sentence: the submission's
      workflow opens in a panel over My Submissions, on the new version's
      "Title & Abstract" (Rule 2c).
    - **The Author's mailbox** {OJS OMP}: holds the email "A new version was
      created for "{title}"", ending "Unsubscribe from emails sent by
      {journal name}." with "Unsubscribe" as the link, and no email about
      the publishing (Rules 6, 7a).
    - **Control**: the Journal Manager's Tasks window holds no row "A new
      version of a submission was created" for this title, while it does
      hold the "needs an editor" row the same submission raised, with the
      title under it (Rule 2b): the new version's task goes to the users
      assigned to the submission (Rule 6).

11. **The review-complete email goes to the assigned editors alone** {OJS OMP}

    Given: a Journal Manager, a Section Editor, an Author and a Reviewer,
    throwaway accounts on the scratch journal; a submission of the
    Author's in review, with the Section Editor assigned to it, the
    Reviewer's request accepted, and the Journal Manager not assigned.
    <sup>s11</sup>

    - **The Reviewer submits the review**: the Reviewer opens the review
      from the reviewer dashboard and walks its steps to "Submit
      Review" (on a journal choosing "Accept Submission" under
      "Recommendation"; a press's form offers none), answering "OK" to
      "Are you sure you want to submit this review?" (the steps are
      *[Reviewer's review](U28-reviewers-review.md)*'s).
    - **The Section Editor's mailbox**: holds an email whose subject is
      "Review complete: {reviewer} recommends {recommendation} for
      #{submission number} {authors} — "{title}"" ({OMP}, whose review
      form asks for no recommendation: "Review complete: {reviewer}
      reviewed #{submission number} {authors} — "{title}"", the fix of
      *[Reviewer's review](U28-reviewers-review.md#omp2)*'s "recommends
      None"), ending "This is an automated message from {journal name}.
      You can unsubscribe from this email at any time." with "unsubscribe"
      as the link (Rules 6, 7a).
    - **No task**: the Section Editor's Tasks window holds no row for
      this submission: the review raised none for them, and neither did
      the submission itself, whose "needs an editor" task went to the
      manager-level roles alone (Rule 6).
    - **Control**: once the Section Editor's email has arrived, the Journal
      Manager's mailbox holds no email with that subject: a Journal
      Manager who is not assigned gets nothing (Rule 6).

    A preprint server has no reviewer role and no review stage, so
    nothing raises this email there; its tab lists the row all the same
    [OPS1](#ops1).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - the Tasks window paged beyond 25 rows, "1 - 25 of 26 items" and "Items per page:" (Rule 2b): 26 tasks to raise for one account
  - the "needs an editor" task not coming back when the submission's only editor is removed (Rule 1): an editor who leaves is replaced, seldom only removed
  - {OJS OMP} the "Editor Recommendation" letter against the two boxes of the "Discussion added." row (Rules 5a, 5b, 6): few deciding editors change these boxes
  - {OJS OMP} an Editor already on a draft when it is sent in, told by both emails, the "assigned editor" one and the "needs an editor" one (Rule 6): editors are seldom added before the Author has submitted; scenario 4 reads the Section Editor's email
  - the "needs an editor" task of a submission sent in with an editor already on it, leaving once anybody at all is assigned (Rule 1): the same rare order
  - a person who adds themselves to a discussion by editing it, told or not told by the place of their own box in the list (Rule 6): whoever edits a discussion is usually in it already
  - the blue-edged notice toast (Rule 9a): the one screen that produces it is a plugin switch under Settings › Website › "Plugins", a Journal Manager's occasional act, not an editor's, author's or reviewer's week
- **Nothing new to test**:
  - a discussion task whose opening message is longer than 198 characters, shown as its first 199 characters and "..." (Rule 6): scenario 5's messages are short
  - a user with no role, or the Site Administrator, opening the Tasks panel (*Actors & permissions*): the same window scenario 1's Manager opens
  - the Editor and the Production Editor getting the "needs an editor" task and email (Rule 6): the same task and email as the Journal Manager's in scenarios 1, 3 and 4
  - {OJS OMP} an Editor or {OJS} a Guest Editor assigned with "Assign", the "needs an editor" task leaving every manager's list (Rule 1): the same as scenario 4's Section Editor
  - {OPS} a second Author assigned while there is no Moderator, the task staying (Rule 1): the same as scenario 4's Funding Coordinator on a journal
  - {OJS OMP} the footer of the email about a changed review request (Rule 7a): the sentence scenario 11 reads
  - {OJS} a Subscription Manager's bare name on the reader-side header (Actors row 3): the bare name scenario 8's Reader shows
  - toasts never subject to a choice (Rule 1): no box governs them, so there is nothing to switch
  - the bell's hidden name "Tasks N" (Rule 2a): the badge scenario 1 reads
  - the email choice on an event whose email is optional for the sender (Rule 5b): the same box as scenario 4's
  - an Editor, a Production Editor, a Funding Coordinator, a Translator or a Reviewer seeing the unread count beside the name (Actors row 3, Rule 4a): the same count scenario 1's Journal Manager reads
  - an assigned Editor, {OJS} a Guest Editor or a Section Editor limited to recommendations getting the review-complete email (Rule 6): the same email as scenario 11's Section Editor
  - a Section Editor, {OPS} a Moderator, opening a discussion's task (Rule 2c): the same page as scenario 5's Manager
  - the task of a discussion on a later stage, opened while the submission is on that stage (Rule 2c): the page of the current stage, as in scenario 5
- **Register carries it**:
  - A10 (the "needs an editor" email arriving with "Enable…" unticked; Rule 5a; scenario 3 marks it)
  - OPS3 (the page a preprint server's "needs an editor" task opens; Rule 2c; scenario 1 marks it)
  - OPS2 (the stray space in a preprint server's new-preprint row; *Fields & validation*; scenario 7 marks it)
  - A3 (a Section Editor's or a Guest Editor's bare name on the reader-side header; Rule 4)
  - A2 ("Unsubscribe" with every box unticked still reading "You have been unsubscribed"; Rule 8d; scenario 6 leaves one box ticked)
  - A8 (the "needs an editor" and "assigned editor" emails and the email of the wizard's comments without a footer; Rule 6)
  - OPS1 (two rows a preprint server never raises, and a Moderator ticked under "Editorial Assignments" told nothing; Rule 6; scenarios 3 and 11 name it)
  - A7 (deleting the task killing the link; Rule 7b)
  - A5 (a mail program's own "Unsubscribe" button; Rule 7c)
  - A4 (the site-level tab stopping emails of every journal; Rule 5d)
  - A9 (the Unsubscribe page keeping the statistics box with the email off; *Settings*)
  - A12 (two tasks raised within one second listed in either order; Rule 2b; scenario 2's second submission comes a second after the first)
  - A13 (the Site Administrator's unread count hidden on the site's home page at a desktop width; Rule 4d; scenario 7 marks it)
  - A15 (no unread count beside the name on a journal with French under "Forms"; Rule 4c, *Settings*)
  - A16 (the discussion email's "#{submission number} {authors}" link refusing the submission's Author and {OJS OMP} a reviewer; Rule 7a)
  - A17 (the tab's opening paragraph promising that checked events appear in the system, on rows that raise no task; *Fields & validation*, Rule 6)
  - A18 (a discussion's task opening a page that does not list the discussion; Rule 2c; scenario 5 marks it)
  - A19 (the email of the wizard's comments arriving with "Enable…" unticked on "Discussion added."; Rules 5a, 6)
  - A20 (the "assigned editor" email arriving with "Enable…" unticked; Rules 5a, 6)
  - A21 (the "unsubscribe" link asking for a login on a journal that requires one; Rule 8a)
  - A22 (a long task sentence shown to its second line only; Rule 2b)
  - A23 (emails turned off in one journal stopping from the others; Rules 5d, 5e)
  - A24 (the "unsubscribe" link with a shortened code opening a blank page; Rule 8a)
- **No seed**:
  - a task lost to the deletion of another submission, whose discussion has the same number as the task's submission (Rules 1, 7b): no seed key sets a discussion's number
  - the open-access email and the reminder email of outstanding tasks (Rule 6): each raised by a scheduled task no screen starts
  - the API secret unset: every footer link opening "404 Not Found" (Rule 7d, *Settings*; A6): the configuration file is shared by every test
  - the Tasks panel's rows per page from the configuration file (*Settings*)
- **Owned by another feature**:
  - {OJS OMP} the Author's "Revision required." task ({OMP} "Revisions to consider in External Review.") leaving once a revised file is uploaded (Rule 1; *[Review stage & rounds](U26-review-stage-and-rounds.md)*, scenario 4)
  - an editor ticked under "Editorial Assignments", or {OJS OMP} for a category: who is assigned and emailed, and no "needs an editor" email to the managers (Rule 6; *[Submission wizard](U21-submission-wizard.md)*, scenario 11); scenario 3 reads the Tasks windows
  - {OJS OMP} the "Editor Recommendation" letter and the discussion it opens (Rule 6; *[Editorial decision recording](U34-editorial-decision-recording.md#recommendation)*, scenario 5)
  - the site-level address forwarding a user with a role in one journal to that journal's profile (Rule 5d; *User profile*, scenario 2)
  - the warning toast for a refused action (Rule 9a; *[Stage participants](U35-stage-participants.md)*, scenario 6, after "Notify" with "Message" empty)
  - a toast's "×" over an open window removing the toast, the window left open (Rule 9b; *[Submission intake configuration](U58-submission-intake-configuration.md)*, scenario 6, the refused "Key")
  - a form the server rejected: errors inside the form, no toast, gone after about seven seconds (Rule 9c; *User profile*, scenario 8)
  - the success message shown inside the form instead of as a toast (Rule 9c; *User profile*, scenario 2)
  - the reviewer's "Review assignment updated." task and that no box stops its email (Rule 6; *Reviewer assignment & management*)
  - the monthly statistics email and its task: who gets them, "Enable…" unticked stopping both, and the task opening "Editorial Activity" (Rules 2b, 2c, 5a, 6; *[Editorial statistics](U65-editorial-statistics.md)*, scenario 3)
  - the editorial statistics email off, its row leaving the tab and coming back when the email is on again (*Settings*; *[Editorial statistics](U65-editorial-statistics.md)*, scenario 4)
  - the statistics row coming back switched off for a person who saved the tab while it was away (*Settings*; *[Editorial statistics](U65-editorial-statistics.md#a14)*, its A14)
  - the site-level Register page's email box presetting nothing (Rule 5e; *[Registration & account validation](U02-registration-and-account-validation.md#a3)*, its A3)
  - {OPS} "Preprint Posted Acknowledgement" sent by a "Post" that only scheduled the preprint (Rule 6; *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*, scenario 15)
  - every email in Rule 6 as an email, its trigger, recipients and text (*Side effects*; the raising feature each row names)
  - the announcement's and the issue's email box and the open-access notification (*Settings*; *[Announcements](U12-announcements.md)*, *[Issues](U50-issues.md)*, *[Subscriptions & open access control](U51-subscriptions.md)*)
  - the announcements switch, which leaves an announcement's email going out (*Settings*; *[Announcements](U12-announcements.md#a8)*, its A8)
  - decision tasks landing in the panel with no box to switch them off (*Cross-feature interactions*; *Review stage & rounds*)
  - "Enable…" unticked under "A new announcement has been created." ("New announcement." on a press) stopping the announcement email (Rules 5a, 6; *[Announcements](U12-announcements.md)*, scenario 4)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-04), unreviewed unless an
entry notes otherwise; the team settles them on spec review. The summary is
sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact and
Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A10](#a10) | A manager who turns off the "needs an editor" notification still gets its email for every new submission | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [OPS3](#ops3) | On a preprint server, the manager's "a moderator needs to be assigned" task opens "A workflow stage was not specified." instead of the preprint | 🐞 | medium | issues (claude), 2026-10-20 — re-verified |
| [A2](#a2) | Unticking boxes on an email's Unsubscribe page switches back on emails the person had turned off | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [A3](#a3) | A Section Editor or a Guest Editor never sees their unread count on the public pages, beside their name or in the narrow-window menu, while the other roles do | 🐞 | low | issues (claude), 2026-10-20 — re-verified |
| [OPS2](#ops2) | On a preprint server, the Notifications tab's new-preprint row has a stray space before the comma | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A15](#a15) | On a journal, press or server with a "Forms" language other than the page's language, the signed-in name on the public pages loses its task count | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A16](#a16) | A discussion email's "#{submission number} {authors}" link tells the submission's own Author, and {OJS OMP} a reviewer, "The current role does not have access to this operation." | 🐞 | user-visible | — |
| [A17](#a17) | The Notifications tab says checked events appear in the system, but the announcement, issue, submission and review rows only ever send an email | 🐞 | minor | — |
| [A18](#a18) | A task about a discussion opens the submission on a page that does not list the discussion, when the discussion is of an earlier stage, the submission was published or scheduled from Production or posted, or the person is a preprint's Author | 🐞 | user-visible | — |
| [A19](#a19) | An editor who turned off "Discussion added." still gets the email of the comments an Author typed in the submission wizard | 🐞 | user-visible | — |
| [A20](#a20) | {OJS OMP} An editor who turned off the "A new article, "Title," has been submitted." notification still gets the email that assigns them to a new submission | 🐞 | user-visible | — |
| [A4](#a4) | Saving the site-level profile's Notifications tab stops emails of every journal, while the journals' own tabs still show them on | 🐞 | medium | — |
| [A23](#a23) | A user who turns off announcement emails in one journal gets none from the site's other journals | 🐞 | medium | — |
| [A24](#a24) | An email's "unsubscribe" link whose code has been altered shows a blank server error instead of "404 Not Found" | 🐞 | low · crash: server | — |
| [A5](#a5) | A mail program's own "Unsubscribe" button, offered because of the emails' headers, is probably refused | ❓ | latent | — |
| [A6](#a6) | Without an API secret in the configuration file, which a fresh install leaves empty, every footer "Unsubscribe" link opens "404 Not Found" | ❓ | user-visible | — |
| [A7](#a7) | Deleting a task from the Tasks panel kills the Unsubscribe link in the email that announced it | ❓ | latent | — |
| [A8](#a8) | The "needs an editor" email, {OJS OMP} the "assigned editor" email and the email of the wizard's comments have no Unsubscribe footer and no hidden headers, unlike the announcement, issue and discussion emails | ❓ | minor | — |
| [A9](#a9) | The Unsubscribe page lists "Statistics report summary." on a journal whose statistics email is off | ❓ | minor | — |
| [A12](#a12) | Two tasks raised within the same second are listed in either order in the Tasks window | ❓ | minor | — |
| [A13](#a13) | On the site's own home page the Site Administrator's unread count is never displayed at a desktop width: the "Dashboard" entry carries it hidden and the name carries none; a narrow window displays it | ❓ | minor | — |
| [A21](#a21) | On a journal that requires a login, an email's "unsubscribe" link opens the Login page for a signed-out person | ❓ | user-visible | — |
| [A22](#a22) | The Tasks window shows only the first two lines of a task's sentence; the rest is missing without a sign | ❓ | minor | — |
| [OPS1](#ops1) | A preprint server lists "A reviewer has commented on "Title"." and "Weekly email of outstanding tasks", two events it never raises, and a "has been submitted" row whose event reaches nobody | ❓ | minor | — |

### All apps

<a id="a2"></a>
**A2 — Unticking boxes on an email's Unsubscribe page switches back on emails the person had turned off** · 🐞 · medium.
A person who had turned some emails off on Profile › "Notifications"
opens the "unsubscribe" link in another email. On the "Unsubscribe"
page a ticked box means "stop this email", and every box is ticked,
including the emails already off. To stop only this one email, they
untick the other boxes and press "Unsubscribe". That email does stop,
and the page reads "You have been unsubscribed". But every unticked box
is saved as "send me this email", so the emails they had turned off
are switched back on, without a word. Pressed with every box unticked,
"Unsubscribe" gives the same page, "We'll no longer send you those
emails." included, when it has just switched every email of the journal
on.
They find out when one of those emails arrives again, and can turn it
off again on the profile tab.
Many readers and authors have such emails off without ever opening the
tab: a new account that leaves "Yes, I would like to be notified of new
publications and announcements." unticked on a journal's Register page
starts with the issue and announcement emails off.
Only sites that set an API secret in their configuration file (no screen shows or sets it) can reach the page. The installer leaves it empty, and then every unsubscribe link opens "404 Not Found".
Basis: probe, 2026-10-04; the page with every box unticked, 2026-12-24. <sup>[f-a2](#fn-a2)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 (OJS, OMP, OPS) added a case: "Unsubscribe" pressed with every box unticked also reads "You have been unsubscribed … We'll no longer send you those emails" and switches every email of the journal on, those the person had turned off included; the report has only a person who leaves one box ticked; its Cause (`PKPNotificationsUnsubscribeForm::execute()`) is not touched (2026-12-24)

<a id="a3"></a>
**A3 — No reader-side count for a Section Editor or a Guest Editor** · 🐞 · low.
On the public pages of a journal whose only "Forms" language is English,
read in English, a user holding a role at the Journal Manager, Assistant,
Reviewer or Author permission level (the Journal Manager, the Editor, the Production
Editor, a Copyeditor, a Funding Coordinator, a Translator, a Reviewer, an
Author) sees their number of unread tasks beside their name in the
header, and in a narrow window after "Dashboard" in the "Open Menu" list
(Rules 4a, 4b); with French under "Forms", or on a page read in French,
the number beside the name is gone for every role ([A15](#a15)). A Section Editor (Series Editor on a press,
Moderator on a preprint server), or on a journal a Guest Editor, who
holds no role at those levels in the journal never sees the number in
either place, even while the bell shows "1", and learns of new tasks only
from the bell on the editorial pages. The same cause sends a Section
Editor's "Dashboard" to the Profile page
([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md#a2)).
{OJS} A Subscription Manager's name is bare as well, and their "Dashboard"
opens the Profile page too; they were seen with no unread task only.
Read from the code's history, it worked in 3.0 and broke in 3.1.
Basis: probe, 2026-10-14; the Guest Editor, 2026-10-20; the Subscription Manager, 2026-12-24. <sup>[f-a3](#fn-a3)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-24 saw a Subscription Manager's name bare too, and their "Dashboard" opening the Profile page (OJS, two runs, with no unread task); the report's Affects and Who name the Section Editor and the Guest Editor alone; its cause, the role list in `PKPNavigationMenuService::getDisplayStatus()`, is not touched (2026-12-24)

<a id="a4"></a>
**A4 — Saving the site-level "Notifications" tab stops emails of every journal, while the journals' own tabs still show them on** · 🐞 · medium.
The Profile page reached without a journal in the address has the same
Notifications tab, minus the statistics row, and saves a set of choices of
its own (Rule 5d). No event is raised at site level: a site announcement
posted with "Send an email about this to all registered users." ticked
sends no email to anyone and lists no task. A person expects the tab to
leave their journals alone, but two things saved there reach all of them:
- the announcement row turned off, with either box, stops the announcement
  emails of every journal;
- "Save", even with nothing changed, stops the monthly statistics task and
  email of every journal, for the people who get them: the row this tab
  does not show is saved as switched off
  ([Editorial statistics A14](U65-editorial-statistics.md#a14)).

The journals' own tabs go on showing both rows ticked, so nothing tells the
person why the emails stopped. The "needs an editor" row unticked at site
level changes nothing in a journal. The same fault carries a choice made in
one journal into the others ([A23](#a23)).
Basis: probe, 2026-12-24. <sup>[f-a4](#fn-a4)</sup>

<a id="a5"></a>
**A5 — A mail program's own "Unsubscribe" button probably fails** · ❓ · latent.
The notification emails carry the headers that make mail programs offer a
one-click "Unsubscribe" of their own (Rule 7c). That button sends a request
without the form token the Unsubscribe page insists on, so the answer would
be the "We could not unsubscribe you" page, unseen by the person who pressed
a button in their mail program.
Question: is the mail-program button meant to work? Lean: yes, the headers
are there for it, so the page should accept that request; a defect. Only a
mail program can settle it, so it stays a question.
Basis: judgment. <sup>[f-a5](#fn-a5)</sup>

<a id="a6"></a>
**A6 — Dead footer links without an API secret** · ❓ · user-visible.
The "API secret" is a key the site administrator types into the
application's configuration file; no screen shows or sets it, and the
configuration file a fresh install ships with leaves it empty. On an
install where it was never filled in, every notification email still ends
with the footer, but its "Unsubscribe" link opens the "404 Not Found"
page, and the hidden headers behind a mail program's own "Unsubscribe"
button point at the same dead link (Rule 7d): nobody on that install can
unsubscribe from any notification email. Because the shipped file leaves
the key empty, this is the state of every install whose administrator has
not edited that line, not a rare configuration; the test installs set the
key, which is why no scenario in this spec sees it.
Question: should the footer be left out when the link cannot work? Lean:
yes; a link that always fails is worse than none.
Basis: judgment (read from the code and the shipped configuration file;
not seen on a running install). <sup>[f-a6](#fn-a6)</sup>

<a id="a7"></a>
**A7 — Deleting a task kills its email's Unsubscribe link** · ❓ · latent.
Each Unsubscribe link is bound to the notification the email came with;
when that notification is a task, it is a row in the Tasks panel. A person
who deletes that row from the panel and later opens the email's link gets
"404 Not Found" instead of the Unsubscribe page, with no hint why. In
scope: the discussion emails (subject: the discussion's name), whose
link comes with the task itself. Exempt, because their events raise no
task and so nothing can be deleted: the announcement, issue and
open-access emails, the "A reviewer has commented" email and the
reminder of outstanding tasks. The new-version email's link comes with
its task too. The statistics report raises a task too
(Rule 6), but its link comes with a record of its own, which nothing on
screen lists: after the Journal Manager deleted that task, the statistics
email's "Unsubscribe" still opened the page naming the Manager's
address. The "needs an editor" email and the other two of
[A8](#a8) carry no Unsubscribe link at all.
The application removes some discussion tasks itself (Rule 1), and the
link of the email that came with them ends in the same way (Rule 7b):
after two replies in one discussion, the first reply's email has a dead
link although nobody deleted anything. <sup>td19</sup>
Question: is the link meant to outlive the task? Lean: yes; the email is
still in the inbox, so its link should still work.
Basis: probe (a discussion email, its task deleted, the link opened
signed in and signed out; the statistics email, its task deleted,
2026-10-20). <sup>[f-a7](#fn-a7)</sup>

<a id="a8"></a>
**A8 — Three emails without the footer** · ❓ · minor.
Three notification emails carry no Unsubscribe footer and none of the hidden
headers that let a mail program offer its own "Unsubscribe" button, while
the announcement, issue and discussion emails carry both; the
recipient cannot unsubscribe from any of the three emails itself. The first is the "needs an
editor" email to the manager-level roles, ending "This is an automated email from
{journal name}."; a Manager can still stop it from the Profile page's
"Notifications" tab by ticking "Do not send me an email…" under its row,
the only box that works for it ([A10](#a10)). The second, {OJS OMP}, is "You have
been assigned as an editor on a submission to {journal name}", to the
editors assigned to a new submission, ending "This is an automated message
from {journal name}."; "Do not send me an email…" under
"A new article, "Title," has been submitted." stops it. The third is the
email of the comments an Author typed in the submission wizard (Rule 6),
which holds the comments and nothing after them; "Do not send me an
email…" under "Discussion added." stops it, while the email of a
discussion opened with "Add discussion" ends with the footer.
Question: intended, or an omission? Lean: an omission; all three are
recurring notification emails like the others.
Basis: probe, 2026-12-24. <sup>[f-a8](#fn-a8)</sup> <sup>td11</sup> <sup>td12</sup>

<a id="a9"></a>
**A9 — The Unsubscribe page lists an email the journal never sends** · ❓ · minor.
On a journal whose editorial statistics email is switched off, the tab drops
the "Statistics report summary." row but the Unsubscribe page still offers
its box (Fields), so the page and the tab disagree about which emails exist.
Question: should the page follow the journal's setting like the tab does?
Lean: yes.
Basis: probe. <sup>[f-a9](#fn-a9)</sup>

<a id="a10"></a>
**A10 — A manager who turns off the "needs an editor" notification still gets its email for every new submission** · 🐞 · low.
A journal manager unticks "Enable these types of notifications." under
"A new article has been submitted to which an editor needs to be
assigned." on the profile's "Notifications" tab and saves. The tab
promises that the event will then neither show up in the system nor be
emailed. The next submission that nobody is assigned to adds no task to
their "Tasks", as promised. But the "A new submission needs an editor to
be assigned" email still arrives.
The only box that stops this email is "Do not send me an email for these
types of notifications.", and it is greyed out while "Enable…" is
unticked. A manager who wants neither the task nor the email cannot have
that. The announcement
and issue emails do stop when "Enable…" is unticked.
The email goes to everyone with a manager-level role in the journal,
press or server. It is sent only for a submission that nobody is assigned
to automatically: one in a section or series with no editors under
"Editorial Assignments", or a book submitted with no series.
Basis: probe, 2026-10-04. <sup>[f-a10](#fn-a10)</sup>
Report: refresh owed — the report's "What goes with it" says the email of the wizard's comments, sent by `PKP\editorialTask\Repository::addQuery()` from `addCommentsForEditorsQuery()`, was never walked; walked on 2026-12-23 on `main` (OJS, OMP, OPS), it arrives with "Enable…" unticked on "Discussion added." and is now A19; an observation, no class or method changed (2026-12-23)

<a id="a12"></a>
**A12 — Two tasks raised in the same second come in either order** · ❓ · minor.
The Tasks window lists tasks newest first (Rule 2b), so a Journal Manager
whose window holds two "needs an editor" rows expects the later
submission's row first. When the two tasks were raised within the same
second, the rows come in either order: when two Authors pressed the
wizard's final "Submit" at the same moment and both tasks fell in one
second, the Manager's window listed the later submission first on some
occasions and the earlier on others. The order of such rows holds while
nothing new arrives, over reloads too, but two of them can change places
once another task comes in. A person reading the window cannot tell which
of two same-second tasks is the newer.
Question: is newest-first meant to hold for tasks raised in the same
second? Lean: yes; breaking the tie by the task's number would keep the
newer row first.
Basis: test run; probe, 2026-12-24. <sup>[f-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — The Site Administrator's unread count is hidden on the site's home page** · ❓ · minor.
On a journal's home page a Journal Manager's name carries the number of
unread tasks (Rule 4a). On the site's own home page the Site
Administrator's name is bare, and in a window 992 px or wider the
"Dashboard" entry in the list under it, where the number is written,
reads "Dashboard" alone: the number is in the page's source and never
displayed. So at that width the Site Administrator has no visible unread
count anywhere on the site's home page, while a journal's home page shows
one beside the name. In a window narrower than 992 px, after "Open Menu",
the entry reads "Dashboard 2", the number displayed: only a narrow window
shows the Site Administrator the number there (Rule 4d).
The bare name may be the fault in [A15](#a15) rather than a choice: the
site's own languages on the test installs are French and English, and
read from the application, the Site Administrator's name is given the
number as a Journal Manager's is. One look settles it: the Site
Administrator's name on the site's home page of an install whose only
site language is English. If the number shows there, this entry folds
into A15.
Question: is the number under "Dashboard" meant to show at a desktop
width where the name carries none? Lean: yes, on the site's home page; a
number kept in the page but never displayed tells nobody anything, and the
name there could carry the count as it does on a journal's home page. On
the cause, the lean is A15's fault.
Basis: test run (the desktop-width read), probe, 2026-10-13 (the narrow
window). <sup>[f-a13](#fn-a13)</sup>

<a id="a15"></a>
**A15 — On a journal, press or server with a "Forms" language other than the page's language, the signed-in name on the public pages loses its task count** · 🐞 · low.
On the public pages of a journal, press or preprint server, a signed-in
user's name in the header normally carries their number of unread tasks
("dbarnes 2"). The number goes missing whenever one of the "Forms"
languages differs from the language the page is read in. The "Forms"
languages are ticked in Settings › Website › "Setup" › "Languages", the
same place in all three apps. That covers every journal with two "Forms"
languages, whichever language the page is read in. It also covers a
journal whose only "Forms" language is English when a user reads its
pages in French. The users who lose the number are the ones who normally
have it: managers and editors, the assistant-level roles, Reviewers and
Authors. In a desktop-width window the public pages then show the number
nowhere. The "Tasks" button on the editorial pages still counts the
tasks.
Basis: probe, 2026-10-21. <sup>[f-a15](#fn-a15)</sup>

<a id="a16"></a>
**A16 — A discussion email's "#{submission number} {authors}" link tells the submission's own Author, and {OJS OMP} a reviewer, "The current role does not have access to this operation."** · 🐞 · user-visible.
Every discussion email, a reply's included, except that of the wizard's
comments ([A8](#a8)), ends "Reply to this comment at #{submission
number} {authors} or unsubscribe from emails sent by {journal name}."
(Rule 7a), its "#{submission number} {authors}" a link to the
submission's editorial workflow. A Journal Manager who presses it lands
on the workflow. The submission's own Author, signed in, lands instead on
the page "The current role does not have access to this operation.", so
in every discussion email to an author the link meant for replying leads
nowhere they can use; they have to find the submission on My Submissions
themselves. {OJS OMP} A reviewer in the discussion, whether their review is
"Anonymous Reviewer/Anonymous Author" or "Open", lands on the same page.
The email that announces a new version has the same kind of
link in every app
([Publish, schedule & versions](U49-publish-schedule-and-versions.md), its
Side effects), and so has the email a preprint's contributors get at its
first posting
([its OPS6](U49-publish-schedule-and-versions.md#ops6)).
Basis: probe, 2026-10-20; the reviewer, 2026-12-24. <sup>[f-a16](#fn-a16)</sup>
Report: paused — before it goes out a refresh is owed: the fold of 2026-12-24 (OJS, OMP, OPS `main`, two runs) saw the new-version email's one link refuse the submission's Author the same way (Publish, schedule & versions A27), a third email with this fault, sent today in every app; and the 3.5 drive of 2026-12-24 (OJS, OMP, two runs) saw the discussion email's link refuse a reviewer too ("Anonymous Reviewer/Anonymous Author" and "Open"), where the report names the Author; written and read 2026-10-21, held until a related item is settled before it is published (2026-10-21)

<a id="a17"></a>
**A17 — The Notifications tab says checked events appear in the system, but the announcement, issue, submission and review rows only ever send an email** · 🐞 · minor.
Profile › "Notifications" opens with "Checked events will appear in the
system and you have an extra option to receive or not the same
notification by email.". For the rows that raise no task that is not
so: with every box at its default, a new announcement, {OJS} a published issue,
{OJS OMP} the assignment to a new submission that the "A new article,
"Title," has been submitted." row stands for, and {OJS OMP} a submitted
review add no task to the person's Tasks window and no number to the
bell; they arrive by email only (Rule 6). <sup>td10</sup>
On the announcement, issue and review rows the two boxes do the same
thing: unticking "Enable these types of notifications." or ticking "Do
not send me an email for these types of notifications." stops the email,
and nothing then tells the person of the event. On the submission row only
"Do not send me an email…" stops it ([A20](#a20)). Someone who ticks "Do
not send me an email…" to follow announcements in the application instead
of their mailbox receives nothing. "Statistics report summary." is not one of these rows:
it adds a task as well as its email. An open upstream issue,
pkp/pkp-lib#8431, proposes redesigning these rows' choices.
Basis: probe, 2026-12-15. <sup>[f-a17](#fn-a17)</sup>

<a id="a18"></a>
**A18 — A task about a discussion opens the submission on a page that does not list the discussion** · 🐞 · user-visible.
A person who presses a discussion's or a reply's task in the Tasks window
("{who opened it} started a discussion: …", "{who replied} replied to …")
expects to land where the discussion is. The link opens the submission on
the page the workflow lands on by itself, whichever stage the discussion
belongs to, so the discussion is missing from the page in three cases:
- {OJS OMP} the discussion is of an earlier stage: with the submission in
  Copyediting, the task of a discussion on the Submission stage opens
  "Workflow: Copyediting", whose list holds that stage's discussions only;
- the submission is published or scheduled from Production: the task opens
  "Publication: Title & Abstract", {OPS} for a posted or scheduled preprint
  "Preprint: Title & Abstract", which has no list of discussions. {OJS OMP} One
  published from Copyediting opens "Workflow: Copyediting", so only that
  stage's discussions are at hand;
- {OPS} the person is the preprint's Author: the task opens "Preprint:
  Title & Abstract" before the posting too, where a Moderator and a
  Preprint Server Manager get "Workflow: Production" with the discussion
  on it.

The first two cases are the same for the Author, a Section Editor and a
Journal Manager. The task is marked read, and neither the task nor the
page says where the discussion is: the person has to look for it in the
workflow's side menu, stage by stage under "Workflow", or {OPS} as the
Author under "Discussions", the last entry of the "Preprint" group.
<sup>td6</sup>
Basis: probe, 2026-12-24. <sup>[f-a18](#fn-a18)</sup>

<a id="a19"></a>
**A19 — An editor who turned off "Discussion added." still gets the email of the comments an Author typed in the submission wizard** · 🐞 · user-visible.
A Section Editor unticks "Enable these types of notifications." under
"Discussion added." on the profile's "Notifications" tab and saves. A
discussion opened with "Add discussion" then reaches them
neither as a task nor by email, as the tab promises. When an Author sends
in a submission the editor is already assigned to, with text in the
wizard's comments box, the editor gets no task, but the comments still
arrive by email: "Comments for the Editor", {OMP} "Cover Note to Editor",
{OPS} "Comments for the Moderator". The box that stops this email, "Do not
send me an email for these types of notifications.", is greyed out while
"Enable…" is unticked, so an editor who wants neither the task nor the
email cannot have that. The "needs an editor" email has the same fault
([A10](#a10)).
Basis: probe, 2026-12-23. <sup>[f-a19](#fn-a19)</sup> <sup>td12</sup>

<a id="a20"></a>
**A20 — {OJS OMP} An editor who turned off the "has been submitted" notification still gets the email that assigns them to a new submission** · 🐞 · user-visible.
A Section Editor ticked under a section's "Editorial Assignments" unticks
"Enable these types of notifications." under "A new article, "Title," has
been submitted." on the profile's "Notifications" tab and saves. The tab
promises that the event will then not be emailed. The next submission to
that section still sends them "You have been assigned as an editor on a
submission to {journal name}". The box that stops this email, "Do not send
me an email for these types of notifications.", is greyed out while
"Enable…" is unticked. The email raises no task (Rule 6), so on this row
"Enable…" changes nothing at all. The "needs an editor" email and the email
of the wizard's comments have the same fault ([A10](#a10), [A19](#a19)).
Basis: probe, 2026-12-24. <sup>[f-a20](#fn-a20)</sup> <sup>td11</sup>

<a id="a21"></a>
**A21 — On a journal that requires a login, the "unsubscribe" link asks for one first** · ❓ · user-visible.
The "unsubscribe" link of a notification email opens the Unsubscribe page
without a sign-in (Rule 7b). On a journal with "Users must be registered
and log in to view the journal site." ticked ("…the press site.", "…the
server site.") a signed-out person who opens it gets the Login page. They
reach the Unsubscribe page only once they have signed in.
Question: should the link open without a login there too? Lean: yes, as it
does on every other journal; the page shows nothing of the journal's
content.
Basis: probe, 2026-12-24. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — The Tasks window shows only the first two lines of a task's sentence** · ❓ · minor.
A discussion's or a reply's task holds up to 200 characters of the subject
and up to 199 of the message (Rule 6), but the window shows two lines of
it. In a window 1280 px wide, a subject of about 200 characters leaves the
first 55 to 80 characters of the message on screen; the rest is missing,
with no "..." to say so and nothing to unfold. Other widths were not tried.
Question: should the row show the whole sentence, or a way to unfold it?
Lean: yes, or at least a sign that text is missing; pressing the row for the
rest leaves the window and may open a page without the discussion
([A18](#a18)).
Basis: probe, 2026-12-24. <sup>[f-a22](#fn-a22)</sup>

<a id="a23"></a>
**A23 — A user who turns off announcement emails in one journal gets none from the site's other journals** · 🐞 · medium.
On a site with two or more journals, a user who ticks "Do not send me an
email for these types of notifications.", or unticks "Enable these types of
notifications.", for new announcements on one journal's Notifications tab
stops getting announcement emails from every journal they belong to. The
other journals' Notifications tabs still show the row on, and nobody is
told the email was withheld.
The same goes for other emails sent to a whole journal at once: {OJS} an
issue published and an issue made open access, and the monthly statistics
report to editors, whose task still comes when only its email was turned
off (Rule 5d).
Readers meet it without changing any setting. A journal's Register page
asks "Yes, I would like to be notified of new publications and
announcements." with the box unticked, and a reader who leaves it so is
stored as opted out of that journal's announcement emails. Every journal
the reader joins later then sends them none either (Rule 5e).
Basis: probe, 2026-12-24. <sup>[f-a23](#fn-a23)</sup>

<a id="a24"></a>
**A24 — An email's "unsubscribe" link whose code has been altered shows a blank server error instead of "404 Not Found"** · 🐞 · low · crash: server.
When a person opens the "unsubscribe" link of a notification email after
its code was cut short, the server fails and the browser shows a blank
page. Other broken unsubscribe links, such as one with an unknown
notification number, open the "404 Not Found" page (Rule 8a). A code can be
altered when the person copies only part of the link, or when a program
between the email and the person rewrites it. Nothing is lost, since a
broken link unsubscribes nobody, but the blank page does not say that the
emails can be turned off on Profile › "Notifications".
Basis: probe, 2026-12-24. <sup>[f-a24](#fn-a24)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — Rows for events a preprint server never raises** · ❓ · minor.
A preprint server's Notifications tab and Unsubscribe page list two rows,
seen live: "A reviewer has commented on "Title"." under "Reviewing Events"
and "Weekly email of outstanding tasks" under "Editors". A preprint server
has no reviewer role and no review stage, so nothing there can produce a
reviewer's comment. The second row is the reminder email listing an
editor's outstanding tasks: its label says "Weekly", but on a journal or a
press the email goes out monthly, a mislabel
*[Submissions dashboard (editorial)](U23-submissions-dashboard.md#a8)*
records; and on a preprint server the application never sends it at all,
because the job that sends it is not set to run there in the product
itself, not merely on the test server. So a Preprint Server Manager or
Moderator who ticks or unticks either row's boxes changes nothing, and the
reminder email never arrives. That the rows are listed was seen; that the
two events are never raised rests on reading the application, not on
watching it. The first row under "Submission Events", "A new preprint ,
"Title", has been submitted.", has boxes that change nothing either: a
Moderator ticked under "Editorial Assignments" is assigned to a new
preprint with neither task nor email
([Submission wizard OPS10](U21-submission-wizard.md#ops10)).
<sup>td10</sup>
Question: hide the two rows on a preprint server? Lean: yes.
Basis: probe (the rows are listed), judgment (nothing raises them).
<sup>[f-ops1](#fn-ops1)</sup>

<a id="ops2"></a>
**OPS2 — On a preprint server, the Notifications tab's new-preprint row has a stray space before the comma** · 🐞 · low.
On a preprint server, the first row under "Submission Events" on a
person's Profile › "Notifications" tab, and the same row on an email's
"Unsubscribe" page, reads "A new preprint , "Title", has been
submitted.", with a space before the first comma. The journal's and the
press's rows have none.
Only the English wording carries the space (and the Macedonian
translation, copied from it). The fix was made on 3.3 in 2022 and never
reached the later versions, so it is ready to port.
Basis: probe, 2026-10-04. <sup>[f-ops2](#fn-ops2)</sup>

<a id="ops3"></a>
**OPS3 — On a preprint server, the manager's "a moderator needs to be assigned" task opens "A workflow stage was not specified." instead of the preprint** · 🐞 · medium.
A Preprint Server Manager presses the task "A new preprint has been
submitted to which a moderator needs to be assigned." in the header's
Tasks window, expecting the preprint's workflow to open, as it does for
the same task on a journal or a press. The browser lands instead on a
reader-facing page whose whole text is "A workflow stage was not
specified.", and the task is marked read on the way.
The task no longer counts as unread, though it stays listed until a
moderator is assigned. Each manager who gets the task is also sent the
"needs an editor" email for the same preprint, and its link opens the
workflow. A manager who turned that email off gets none, so for them the
task is the only link, and they have to find the preprint in the
submissions list.
Every manager gets the task for each new preprint that no moderator is
assigned to automatically. A new server's section names no moderator, so
on such a server that is every preprint.
Basis: probe, 2026-10-20. <sup>[f-ops3](#fn-ops3)</sup>


### Retired

<a id="a1"></a>
**A1 — A reply in a discussion ignores the "Discussion activity." choices and is announced as the discussion's start** · ✅ · retired. Not on this version.

<a id="a11"></a>
**A11 — The ticked editor is told nothing; the Managers are told instead** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — Over an open window, a notice's "×" does nothing, or closes the submission's workflow along with the notice** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13188).

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-24: OJS
`f773b2bdae`, OMP `2b54ca034`, OPS `a01504111a`, each with lib/pkp
`f8d3de8bd3`; lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS).
Paths without an app are under `lib/pkp/`. The older probes, test runs and
kept scripts were driven on the apps' development line unless a note names
`stable-3_5_0`; they stay as the history of a claim whose code reads the
same here.
The body and the register were driven line by line on this version on
2026-12-24, on OJS, OMP and OPS (each claim in the apps that have its
surface), twice, the two runs agreeing, but for what a note calls a code
reading and for what no screen shows (the emails a scheduled task sends,
the configuration file, a mail program's own button). Every "Live-probed
2026-12-24 on this version" records that drive; the notes td1 to td19 hold
what it settled. Its scripts are kept as `K1/k1.js` to `K4/k4.js` in
`lines/stable-3_5_0/shared/playwright/checks/U05-stable-3_5_0/`, and a note
names its script by the folder and the part (K1 `window`). The drive also ran
the development line's kept `shared/playwright/checks/U05/I1215/i1215.js`
(parts `tab` and `effects`).

<a id="fn-a"></a>
**a** — The bell is `TopNavActions.vue` (`lib/ui-library`): a button whose
screen-reader text is `common.tasks` "Tasks", with a badge showing
`pkp.currentUser.unreadTasksCount` while non-zero and the modal is closed;
`openTasks()` opens a legacy modal titled "Tasks" loading
`grid.notifications.TaskNotificationsGridHandler` `fetchGrid`.
`TaskNotificationsGridHandler::loadData()` lists `Notification::withUserId()`
at `NOTIFICATION_LEVEL_TASK` ordered by creation date descending, with no
context filter (Rule 2d); `NotificationsGridHandler::initialize()` adds the
column `common.tasks`, the empty-row text `grid.noItems` "No Items", the
below-grid actions `grid.action.markNew` "Mark New", `grid.action.markRead`
"Mark Read" and `grid.action.delete` "Delete", and the features
`SelectableItemsFeature` (row boxes) and `PagingFeature` (page size from
`[interface] items_per_page`, 25 by default). The row template
`controllers/grid/tasks/task.tpl` prints the message, the context acronym
(the Create Journal form's "Journal initials" / "Press Initials" /
"Server initials" field, `acronym`; not the OJS form's "Journal
Abbreviation") when `$isMultiContext` (the user has more than one
available context) and
the submission title when the notification has one
(`NotificationsGridCellProvider::_getTitle()`: a submission notification,
the needs-editor and new-version tasks among them, and a discussion's give
the submission's title). The whole `task.tpl` block is the
title of a `LinkAction` (one `<a>` around message and details) posting to
`markRead` with `redirect=1`, which stamps `dateRead` and answers a
redirect to `NotificationManager::getNotificationUrl()` (Rule 2c). `markNew`,
`markRead` and `deleteNotifications` act on `selectedElements` that belong
to the session's user and answer `update:unread-tasks-count`, which the bell
listens to (Rule 3). No confirmation dialog: the JS handlers post directly
(`NotificationsGridHandler.js`). Live-probed 2026-09-04 on OJS, OMP and OPS
(Rules 2a–2d, 3; Actors rows 1–2; Fields "The Tasks panel"): the bell
(`button` with accessible name "Tasks" / "Tasks 1") is present for
`reader.rosa`, `author.alex`, `sectioneditor.ana`, `admin`, a scratch
Reader with no role in `publicknowledge`, and an account registered on the
site-level Register page with no journal ticked (the only path to a
no-role account: the scenario API refuses an empty roles list and a
journal-level registration always adds Reader); that last account lands on
the site index after sign-in and opens the site-level profile unforwarded,
with the same bell and "No Items". The open panel is a `[role=dialog]`
with a back-arrow "Close", heading "Tasks", table columns "Select" and
"Tasks", the three action links offered on an empty list, and the pager
"0 - 0 of 0 items"; while it is open the bell has the `disabled`
attribute and no badge. The badge is white on `rgb(208, 10, 108)`. Unread:
`div.task.unread > span.message` bold, read `div.task` regular; the
acronym `span.acronym` shows for a manager enrolled in two scratch
contexts and for `admin` ("T1MCE" between sentence and title). 26 seeded
submissions on OJS: 25 rows and the pager "Items per page: 10 25 50 75
100", "1 - 25 of 26 items 1 2 > >>". "Delete" on two ticked rows: no
browser dialog, no modal, "No Items" at once, no badge after a full
reload; a second Manager's two rows survived. Every action re-renders the
grid with the boxes cleared. The link target is the grid's own
`mark-read?redirect=1&selectedElements[]=<id>` (Rule 2c); pressing the
title or the sentence was tried; the blank space beside the text is
part of the link (note s1, 2026-10-20). `pkp.currentUser.unreadTasksCount` is set at page load and
updated only by the grid's own actions, so a task raised while a page is
open gives no badge until the next load (Rule 2a; six samples on each app
on 2026-09-04, none with a badge before a reload). `markRead`, `markNew`
and `deleteNotifications` write no event-log row (traced in the handlers;
not observed on a screen, so the body does not claim it).
Live-probed 2026-10-20 on OJS, OMP and OPS, two runs each (Fields "The
Tasks panel"; Rule 1): Escape with the window open closed it, and the
"Select" column's header holds no box (no tick-all). On a scratch
context with two Journal Managers, each window held the needs-editor row
(one read, one unread); after "Assign" of a Section editor (OMP Series
editor, OPS Moderator) on the submission's Participants panel ("OK",
`save-participant` 200) neither window held a row for the title and both
bells read "Tasks"; the assigned editor's window got no row either.
`AssignEditors`' task is deleted for every manager once an editor is
assigned.
Where the new-version task leads: `PKPNotificationManager::getNotificationUrl()`
→ `Repo::submission()->getWorkflowUrlByUserRoles()`, the Author to
`dashboard/mySubmissions`, everybody else to `dashboard/editorial`
(td7); the discussion tasks: note f-a18. OPS's needs-editor task was seen on
"A workflow stage was not specified." on `stable-3_5_0` on 2026-12-23 (note
f-ops3).
Live-probed 2026-12-24 on this version (K1 `window`, `land`, `leave`; Fields
"The Tasks panel"; Rules 2a to 2d, 3): one visible heading "Tasks" above the
rows; the column heads "Select" and "Tasks" are in the page, clipped out of
sight. The Create Journal form's label reads "Journal initials", "Press
Initials", "Server initials". A press 8 px above a row's link and one 7.5 px
under it did nothing, like one beside the box. The "needs an editor" task
opened the workflow headed "{number}" and "Author", the author's family name,
the title under them (OJS, OMP). Badge 9, 7, 8, 8 and 7 through "Mark Read",
"Mark New", a read row deleted and an unread one deleted. A box ticked is
forgotten on "Close", Escape and a reload. The bell greyed out while the
window is open is the one in the window's own top bar.

<a id="fn-c"></a>
**c** — `PKPNavigationMenuService::getDisplayStatus()` (`NMI_TYPE_USER_DASHBOARD`,
the signed-in user's name item seeded in `registry/navigationMenus.xml`)
swaps the title for `frontend/components/navigationMenus/dashboardMenuItem.tpl`
(title plus `<span class="task_count">{$unreadNotificationCount}</span>`)
only when the user `hasRole([ROLE_ID_MANAGER, ROLE_ID_ASSISTANT,
ROLE_ID_REVIEWER, ROLE_ID_AUTHOR], $contextId)` or is a site admin;
`ROLE_ID_SUB_EDITOR` and `ROLE_ID_READER` are not in the list (A3). The count
is `Notification::getUnreadNotificationsCount()` assigned by
`PKPTemplateManager::initialize()`. Live-probed 2026-09-04 on OJS, OMP and
OPS (Rule 4; Actors row 3) on `publicknowledge`'s home page,
`#navigationUserWrapper`: `manager.maya 0` and `author.alex 0` (a visible
`span.task_count`, plus a hidden one under "Dashboard"); `sectioneditor.ana`
and `reader.rosa` the bare name. A scratch Manager with one unread task:
"1" next to the name and the bell at "1". A scratch Section Editor made a
participant of a discussion: bell "Tasks 1", the discussion row in the
window, and the bare name on the home page (OJS, OMP, OPS). On the
site's own home page (`index/en`) `admin` shows the count on the
"Dashboard" entry ("Dashboard 46" on 2026-09-04), the name itself bare;
a Manager enrolled in two scratch contexts shows the bare name there and
no count anywhere (Rule 4). A Reviewer and a Copyeditor (OJS, OMP) and an
Editorial Board Member (OPS) show "{name} 0" on the journal's home page.
The test run of 2026-09-13 (scenario 7, OJS at 1280×900) read the entry's
text as "Dashboard 15" with the menu open, but its `span.task_count`
computed `display: none`: the default theme's `head.less` hides
`> li > ul a .task_count` inside its `@screen-desktop` (992 px,
`variables.less`) block and shows it only in the narrow block, where
`> li > a .task_count` (the count beside the name) is hidden instead. The
2026-09-04 "Dashboard 46" was the entry's text content, not what the
screen displayed (A13). OMP's copy of `head.less` is identical and OPS's
differs only in link colours (files compared 2026-09-13).
Live-probed 2026-10-13 on OJS, OMP and OPS `main`, two runs each, at
1280 and 800 px (Rules 4a–4d; Actors row 3; Settings "Forms"): the
2026-09-04 `publicknowledge` reads again ("editor.diana 0",
"manager.maya 0", "reviewer.julia 0", "author.alex 0", "copyeditor.carla
0" / OPS "assistant.rita 0", `span.task_count` `inline-block`; the bare
`sectioneditor.ana` and `reader.rosa`). At 800 px, after "Open Menu", the
name's span computes `display: none` and the entry's span `inline-block`
("Dashboard 0"), every role that has one. A scratch context seeded with
`supportedFormLocales: ['en','fr_CA']` (French also a UI language), a
discussion opened by its Journal Manager with the Editor (not OPS), the
Section Editor and the Author: bells "Tasks 2", "Tasks 2", "Tasks 1",
"Tasks 1"; at 1280 px every name bare with no `span.task_count` in its
`innerHTML`, the entry "Dashboard" with "Dashboard 2" in its text content
(span `display: none`); at 800 px "Dashboard 2" displayed. French unticked
under "Forms" on Setup › "Languages" ("Locale settings saved.", the grid
the same after a reload): "{mgr} 2", "{editor} 2", "{author} 1",
"{reviewer} 0", "{assistant} 0" on the next page; ticked again: bare
again. The Manager on a second scratch journal (English forms) holding
none of the tasks: "{mgr} 2". On the site's home page (`index/en`;
`site.supported_locales` `["fr_CA","en"]` on every fleet) `admin`'s
entry "Dashboard" at 1280 px with "Dashboard 1" / "Dashboard 2" in its
text (the bell's number), "Dashboard 1" / "Dashboard 2" displayed at
800 px; the two-journal Manager's entry bare at both widths, linking to
`index/en/user/profile`.
Live-probed 2026-10-20 on OJS, OMP and OPS, two runs each (Actors row
3; Rule 4; A3), on a scratch journal with English alone under "Forms",
one account per role, read at 1280 and 800 px: "{name} 0" beside the
name for the "Journal editor", "Production editor", "Funding
coordinator", "Translator" and "Reviewer" (OJS), the "Press editor",
"Production editor", "Volume editor", "Internal Reviewer" and "Chapter
Author" (OMP) and the "Editorial Board Member" (OPS); the "Guest editor"
(OJS) the bare name at 1280 px and a bare "Dashboard" at 800 px, as the
"Section editor". Users & Roles › "Roles", column "Permission level":
"Journal manager", "Journal editor" and "Production editor" at "Journal
Manager"; OMP "Press manager", "Press editor", "Production editor" at
"Press Manager"; OPS "Preprint Server manager" alone at "Manager". The
code's role list (`ROLE_ID_MANAGER`, `ROLE_ID_ASSISTANT`,
`ROLE_ID_REVIEWER`, `ROLE_ID_AUTHOR`) is by permission level, so every
group at `ROLE_ID_SUB_EDITOR` is left out.
Live-probed 2026-12-24 on this version (K1 `menu`, `count`, `leave`; Actors
row 3, Rules 4a to 4d): one account per role, as above; the "Subscription
manager" (OJS), whose permission level reads "Subscription Manager", showed
the bare name at 1280 px and a bare "Dashboard" at 800 px, the bell at
"Tasks" with nothing unread, and "Dashboard" opened the Profile page. The
number stood beside the name at 993 and 992 px and after "Dashboard" at
991 px. With English alone under "Forms", the pages read in French
(`/fr_CA`) showed the bare name and, at 800 px, the number after
"Dashboard".

<a id="fn-d"></a>
**d** — `PKPNotificationSettingsForm::getNotificationSettingCategories()`
builds the four groups (`notification.type.public`, `.submissions`,
`.reviewing`, `user.role.editors`) with the types in Fields' order;
`NOTIFICATION_TYPE_EDITORIAL_REPORT` only when
`$context->getData('editorialStatsEmail')`. OJS's subclass appends
`NOTIFICATION_TYPE_PUBLISHED_ISSUE` and `NOTIFICATION_TYPE_OPEN_ACCESS` to the
public group; OMP's and OPS's subclasses are empty (chain check). Row
sentences come from `getNotificationSettingsMap()` `settingKey` translated
with `title="common.title"` ("Title"); app locale files override the shared
ones (`notification.type.newAnnouncement`: OJS and OPS "A new announcement
has been created.", the shared "New announcement." where the app has no
override — OMP; `notification.type.submissionSubmitted`
and `.editorAssignmentTask` per app as quoted in Fields). Storage:
`NotificationSubscriptionSettingsDAO` rows `blocked_notification` (the
"Enable…" box unticked) and `blocked_emailed_notification` (the email box
ticked), keyed by user and `context_id` (null at site level). Effect:
`PKPNotificationOperationManager::createNotification()` returns null for a
blocked type (Rule 5a), and every emitter in note e but the Participants
panel's message checks the emailed list before mailing (Rule 5b). The
"Submission Events" category holds four types on this version
(`SUBMISSION_SUBMITTED`, `EDITOR_ASSIGNMENT_REQUIRED`, `NEW_QUERY`,
`QUERY_ACTIVITY`; td2), and `getNotificationSettingsMap()` eight, OJS's
subclass putting its two issue types first (td3). The pairing is the template's `enableDisablePairs`
(a disabled box is not submitted, so `execute()` reads it as unticked:
Rule 5c). Live-probed 2026-09-04 on OJS, OMP and OPS (Fields' row table,
Rules 5a–5e, scenarios 3, 4, 7, 8): every row verbatim as in Fields, in
that order, for `manager.maya`, `admin`, a scratch Author and a scratch
Reader (same rows for every role); the opening sentence quoted in Fields is
the form's own text (`notification.settingsDescription`); OMP's
announcement row is "New announcement." (no locale override); `admin`'s
site-level tab (`index/user/profile`, tab `#notificationSettings`) lacks
"Statistics report summary.". Box round trip on the "…needs to be
assigned." row (`notificationEditorAssignmentRequired` /
`emailNotificationEditorAssignmentRequired`): email box ticked and saved →
ticked after reload; "Enable…" unticked → the email box greyed at once and
still ticked before "Save", unticked after reload; "Enable…" re-ticked →
email box unticked after reload (Rule 5c). Effects: "Enable…" unticked
stopped the needs-editor task and not its email (A10), and stopped the
announcement and issue emails; the email box ticked stopped the
needs-editor email and kept the task (scenario 4). On 2026-09-04 typing
`index/user/profile/notificationSettings` as `manager.maya` landed on
`publicknowledge/…/user/profile?0=notificationSettings` with "Identity"
open; live-probed 2026-10-20 on OJS, OMP and OPS, two runs each (Rule
5d), a Reader and a Journal Manager of one scratch journal at
`…/index/user/profile` landed on `{journal}/user/profile` with "Identity"
open, at `…/index/user/profile/notificationSettings` on
`{journal}/user/profile#notificationSettings` with "Notifications" open
and its form shown, and at `…/index/user/profile/password` on
`#password` with "Identity" open: the redirect now passes the tab word on
as the address's anchor (`ProfileHandler::profile()` passes `$args` on,
pkp-lib `aeac6f75cf`, 2026-09-16, pkp/pkp-lib#13181); the site home's "View Profile" points at
`index/user/profile` for `manager.maya` and `admin` alike. That entry is
a hidden dropdown item under the name (`href` `…/index/en/user/profile`);
whether hovering or pressing the name shows it was not tried, so scenario
7 goes by address.
Live-probed again 2026-12-15 on OJS, OMP and OPS `main`, two runs each
(Fields' paragraph, both tables, the box table): the paragraph, groups and
rows verbatim as quoted, the same for a Journal Manager, a Section Editor,
an assistant, {OJS OMP} a Reviewer, an Author, a Reader, {OJS} a
Subscription Manager and `admin` on a scratch journal and for
`manager.maya`; with the statistics email off, the "Editors" group held
the reminder row alone, as on `admin`'s site-level tab; the round trip of
Rule 5c held on "Discussion added."; "Do not send me an email…" ticked
kept the statistics task and left a row with no task telling the account
nothing (note f-a17).
Live-probed 2026-12-24 on this version (K2 `site`, `cross`, `reg`; I1215
`tab`): three sets of boxes (two journals and the site-level tab) each showed
their own state after changes in all three. What reaches the other journals:
note f-a23. The "needs an editor" row unticked in one journal left the task
of the other coming.

<a id="fn-e"></a>
**e** — Emitters, per row: announcements
`PKPAnnouncementController::notifyUsers()` →
`jobs/notifications/NewAnnouncementNotifyUsers` (level `NORMAL`, mail
`AnnouncementNotify` with `allowUnsubscribe()` only when `$sendEmail`; site-level
announcements notify nobody, per the method's own comment: A4); OJS issues
`IssueGridHandler::publishIssue()` → `IssuePublishedNotifyUsers` (`NORMAL`,
`IssuePublishedNotify`, footer); OJS open access `tasks/OpenAccessNotification`
→ `OpenAccessMailUsers` (`OpenAccessNotify`, footer); submitted
`SubEditorsDAO::assignEditors()` (`NORMAL` for each auto-assigned editor;
mail `EditorAssigned`, no `Unsubscribe` trait, to every manager-level and
sub-editor assignment of the Submission stage, so to nobody on OPS, gated on
the emailed list alone: A20); needs editor
`observers/listeners/AssignEditors` (`TASK`, `SubmissionNeedsEditor`, no
`Unsubscribe` trait: A8; returns early when `assignEditors()` assigned
anybody); a discussion's first message
`controllers/grid/queries/QueriesGridHandler::updateQuery()` (`TASK`,
`NOTIFICATION_TYPE_NEW_QUERY`, to the participants the save added, the
signed-in person left out) and a reply
`controllers/grid/queries/QueryNotesGridHandler::insertedNoteNotify()`
(`TASK`, `NOTIFICATION_TYPE_QUERY_ACTIVITY`, the person's earlier row of
that type for the discussion deleted first, the writer's too), both with the
stage's mailable `Discussion{Submission,Review,Copyediting,Production}`, the
`Discussion` trait's footer `emails.footer.unsubscribe.discussion`, and no
email when `createNotification()` made nothing; the Participants "Notify"
and "Assign" message `PKPStageParticipantNotifyForm::sendMessage()` (the
same type and footer, to the person written to alone, the emailed list never
read); the wizard's comments `query/Repository::addQuery()` (note f-a19); a
new version `PKPSubmissionController::versionPublication()` (`TASK`,
`NOTIFICATION_TYPE_SUBMISSION_NEW_VERSION`, mailable
`PublicationVersionNotify` with the plain footer, to everybody assigned to
the submission; the type is in no settings map, so no box stands for it);
reviewer comment
`PKPReviewerReviewStep3Form::execute()` (`NORMAL`, to assigned
`ROLE_ID_MANAGER`/`ROLE_ID_SUB_EDITOR`, `ReviewCompleteNotifyEditors` with
`emails.footer.unsubscribe.automated`); reminder `jobs/email/EditorialReminder`
(`NORMAL`, `EditorialReminder` mailable, automated footer; OPS does not
schedule the task, per *Submissions dashboard* note n); statistics
`task/StatisticsReport` (`$_roleIds` manager and sub-editor, each list
filtered by the blocked settings) → the job
`jobs/notifications/StatisticsReportNotify` (`TASK`,
`EditorialReportNotificationManager::notify()`, message
`notification.type.editorialReport`, URL from `getNotificationUrl()`:
the context's `stats/editorial`) and the job `StatisticsReportMail`
(`NORMAL`, the mailable `StatisticsReportNotify`, footer, CSV
attachment). Decision tasks (`EditorDecisionNotificationManager`) are not in
the settings map. `TASK` = `NOTIFICATION_LEVEL_TASK` (listed in the Tasks
grid); `NORMAL` notifications are fetched only by screens that pass
`requestOptions` (Rule 1's notices). Toasts are `createTrivialNotification()`
(`NOTIFICATION_LEVEL_TRIVIAL`), never checked against the blocked lists.
Live-probed 2026-09-04 on OJS, OMP and OPS (Rule 6's task and email
columns; Rule 1 "recorded, not listed"): a context announcement posted
with its email box ticked reached every user with a role, the auto-enrolled
`admin` included, after `jobs.php run`, with the footer, and raised no task
(the window "No Items"); with "Enable…" unticked on the announcement row,
no email; the OJS "Publish Issue" dialog's box arrives ticked and the
issue email behaves the same (OMP and OPS have no issue rows). The
needs-editor task and email went to every manager of the scratch context
on a wizard submission (`SubmissionNeedsEditor`, from `admin@mail.test`,
subject as in Rule 6; body ending "This is an automated email from
{journal name}.", no footer, no `List-Unsubscribe` headers: A8); the
`EditorAssigned` path was not driven then (td10, td11). The review-complete email was driven on OJS
and OMP: a reviewer who had accepted walked the review steps to "Submit
Review" and the "Confirm" window's "OK"; the assigned Section Editor's
mailbox 0.3 s later held `ReviewCompleteNotifyEditors`, subject "Review
complete: {reviewer} recommends {recommendation} for #{number} {authors}
— "{title}"" (OMP, whose review form offers no recommendation: note s11), From "Site Admin <admin@mail.test>", Mailpit's
text rendering ending "—" then "This is an automated message from {journal name} (
{home} ). You can unsubscribe ( {link} ) from this email at any time.",
with the `List-Unsubscribe` headers; the journal's Manager, not assigned,
got no email; neither got a task. The open-access and
reminder emails were not driven: each comes from a scheduled task
(`OpenAccessNotification`, `EditorialReminder`) and the fleets run no
scheduler; nothing on a screen sends them, so the reminder's footer
sentence in Rule 7a comes from its mailable's locale key (`.automated`).
Live-probed 2026-09-29 on OJS, OMP and OPS, two runs each (Rule 6's
statistics row; Rules 2b, 2c, 5a, 7a): the `StatisticsReport` task
started for one scratch context through the scenario API
(`scenarios/task` `statisticsReport`, the context's `editorialStatsEmail`
on), the context holding one submission received on the 15th of the
previous month and one account per role. The "Journal manager",
"Journal editor", "Production editor", "Section editor" and "Guest
editor" accounts (OMP "Press manager", "Press editor", "Production
editor", "Series editor"; OPS the "Preprint Server manager" and
"Moderator") each got one email,
subject "Editorial activity for August, 2026" (OPS "Preprint Server
activity for August, 2026") with `editorial-report.csv` attached,
Mailpit's text rendering ending "—" then "Unsubscribe ( {link} ) from emails sent by
{journal name} ( {link} ).", and the `List-Unsubscribe` headers; and one
Tasks row, its sentence as in Rule 6 and an empty title cell; on OJS
and OPS the task's own recipient list (`notified`, `mailed`) held those
accounts and `admin` (enrolled as manager; its shared mailbox not read),
OMP's run answering no list (below). Pressing
it followed `mark-read?redirect=1` to `{context}/stats/editorial`,
heading "Editorial Activity", the bell "1" before and none on the next
page. The Author, Reader, Copyeditor, External Reviewer and Funding
coordinator (OJS, OMP), the Volume editor (OMP) and the Editorial Board
Member (OPS) got neither. A Section editor and a Production editor (OPS a
second Preprint Server manager) who had unticked "Enable…" on
"Statistics report summary." and saved got neither the email nor the
task, and were left out of the recipient list. On OMP the scenario
request got no answer in both runs: the `php -S` process died with
"Segmentation fault" (exit 139, the PHP 8.3 OPcache crash of the test
server's runtime, not an application path) after the Tasks job had run;
the reserved mail job, released and run with `php lib/pkp/tools/jobs.php
work --stop-when-empty`, sent the emails as above. Live-probed 2026-09-28 on OJS, OMP and OPS (Rule 6: the
"needs an editor" row's "Who is told"): `AssignEditors` picks its recipients with
`filterByRoleIds([ROLE_ID_MANAGER])`. On scratch contexts a seeded
submission (`submitted: true`, task only) and a wizard submission (task
and email) raised the task for the "Journal manager", "Journal editor"
and "Production editor" accounts (OMP "Press manager", "Press editor",
"Production editor"; OPS the "Preprint Server manager") and for `admin`,
enrolled as a manager, and the wizard's email "A new submission needs an
editor to be assigned: "{title}"" reached the same accounts; the "Section
editor" (OMP "Series editor", OPS "Moderator"), the "Copyeditor" (OPS
"Editorial Board Member"), the Author and the Reader got neither. The
OPS task reads "…a moderator needs to be assigned." while the email's
subject says "an editor". The discussion tasks'
sentences are `submission.query.new` and `submission.query.activity` in
`QueryNotificationManager::getNotificationMessage()`, which cuts the subject
and the message each with `Str::limit(…, 200)`; on screen the subject was cut
at 200 characters and the message at 199 (note td12; why the message loses
one more was not traced).
Live-probed 2026-10-20 on OJS and OMP, two runs each (Rule 6, the
reviewer-comment row's "Who is told"): the review stage's Participants ›
"Assign" offered the roles "Journal editor, Section editor, Guest editor,
Funding coordinator, Translator, Author" (OMP "Press editor, Series
editor, Funding coordinator, Author, Volume editor, Translator"), no
Journal (Press) manager; with a Journal (Press) editor and a Section
(Series) editor assigned, both got the review-complete email and two
unassigned Journal (Press) Managers got none. The recipient list reads
the review stage's assignments (`withStageIds`), and the "Journal
manager" group has no stages: a participant seeded as `manager` is
listed on no stage's panel and got no email (one OJS run). Live-probed 2026-10-20 on OJS, OMP and OPS, two runs
each (Settings, the announcements switch): with the journal's "Enable
announcements" unticked the side menu offered no "Announcements" link,
the page at `{journal}/management/settings/announcements` still offered
"Add Announcement", and an announcement saved there with "Send an email
about this to all registered users." ticked (POST 200) emailed the
Reader, the Author and the Section Editor with the footer "Unsubscribe
from emails sent by {journal name}."; the email's "Visit our website to
read the full announcement" link, opened signed out, answered "404 Not
Found", as did `{journal}/announcement`. Every notification email read
on 2026-10-20 is HTML only (note f).

<a id="fn-f"></a>
**f** — Link: `PKPNotificationOperationManager::getUnsubscribeNotificationUrl()`
→ `{context}/notification/unsubscribe?validate=<JWT>&id=<notificationId>`;
the token is `JWT::encode(["unsubscribe-{contextId}-{userId}-{notificationId}"],
api_key_secret)`, so it is per notification and never expires (Rule 7b);
`createUnsubscribeToken()` returns '' when `[security] api_key_secret` is
empty (A6), and `Unsubscribe::headers()` adds `List-Unsubscribe` and
`List-Unsubscribe-Post: List-Unsubscribe=One-Click` only when the URL is set
(Rule 7c). Footer texts: `emails.footer.unsubscribe`, `.automated`,
`.discussion` in `lib/pkp/locale/en/emails.po`. Page:
`pages/notification/NotificationHandler::unsubscribe()` — GET displays
`PKPNotificationsUnsubscribeForm` (`notification/unsubscribeNotificationsForm.tpl`,
strings `notification.unsubscribeNotifications` "Unsubscribe",
`.pageMessage`, `.resubscribe`; one checked box per entry of
`getNotificationSettingsMap()`, unfiltered by context: A9, OPS1); POST
`validate()` (`FormValidatorPost`, `FormValidatorCSRF`: A5) then `execute()`
replaces `blocked_emailed_notification` for the notification's user and
context with the ticked boxes (Rule 8c, A2); the result template branches on
`$unsubscribeResult` between `.success`/`.successMessage` and
`.error`/`.errorMessage`. `_validateUnsubscribeRequest()` throws
`NotFoundHttpException` for a missing token or id, an unknown notification
(A7: `Notification::delete()` from the grid) or a token that does not
verify. No role policy on the handler: `PKPHandler::authorize()` adds none
for anonymous visitors (Actors row 5). `{url page="user" op="profile"}` is
the Identity tab (Rule 8e). Live-probed 2026-09-04 on OJS, OMP and OPS
(Rules 7a–7c, 8a–8e; Fields "The Unsubscribe page"; Actors row 5;
scenarios 5, 6; A2, A7, A9) from a scratch discussion's email: Mailpit's
text rendering ends "—" then "Reply to this comment at #32 Author ( {workflow
address} ) or unsubscribe ( {link} ) from emails sent by Scratch context
{tag} ( {home} )." (OMP, OPS: "#6 Author"; the number is the submission id,
"Author" the seeded contributor's family name); the HTML has the three
links; Mailpit's headers show `List-Unsubscribe` and
`List-Unsubscribe-Post: List-Unsubscribe=One-Click`. Signed out, the link
answers the reader-facing page (title "Unsubscribe | {journal}") with the
boxes in the order Fields lists (one more box in each app then), every box
checked; the button posts to the same address and the success page
follows, "user profile" linking to `{context}/user/profile`; the link
reopened shows the page again with every box ticked. A row switched off
on the tab came back ticked on the page, and "Unsubscribe" with that box
unticked switched it back on while switching every other row off (A2). A
Journal Manager signed in opened the Author's link: the Author's address
on the page, the Author's tab rewritten, the Manager's own untouched. With
the task deleted from the Tasks panel the link answered the bare "404 Not
Found" page, signed in or out (A7); so did the link with `validate` or `id`
cut off, or with an unknown `id`. With the context set to "Do not send the
email to editors." the page still listed "Statistics report summary." (A9).
Signed out, "user profile" led to Login and then to the Profile page on
"Identity". The error branch (Rule 8d) was reached two ways on every app:
the page left open after the browser's cookies were cleared, and the page
left open in one tab while the person signed in and out again in another,
then "Unsubscribe" pressed on the old page (the `FormValidatorCSRF` check
fails; the POST answers 200 with the `.error` template: heading "We could
not unsubscribe you", text as quoted); the link opened afresh showed the
form again. Mailpit's "Text" tab shows its own text rendering of the
HTML, each link's address in parentheses after the link's words.
Live-probed 2026-10-20 on OJS, OMP and OPS, two runs each (Rules 7a,
8d): every notification email read (discussion, announcement, issue,
review-complete, statistics, "needs an editor")
is a single `text/html` part, the statistics email `multipart/mixed` with
`text/html` and the CSV (Mailpit's `/api/v1/message/{id}/raw`); Mailpit's
"Text" tab and its API's `Text` field are Mailpit's rendering. The
discussion footer read "Reply to this comment at #147 Author" on a
one-author submission and "#148 Author et al." with a second
contributor; its "#{number} {authors}" link opened the workflow for the
Journal Manager and refused the Author (A16). An Unsubscribe page opened
signed out, then a sign-in alone in a second tab, then "Unsubscribe" on
the old page: "You have been unsubscribed", the header then showing the
signed-in Reader; signed in then signed out in the second tab, and
cookies cleared: "We could not unsubscribe you". The authors left out for an anonymous reviewer: `Unsubscribe::setupUnsubscribeFooter()` blanks `{$authors}` and
`{$authorsShort}` when any recipient holds a
`SUBMISSION_REVIEW_METHOD_DOUBLEANONYMOUS` review assignment on the
submission, whatever its round, stage or state (lib/pkp `96d14deb8e`,
pkp/pkp-lib#12884, merged 2026-06-12); seen on `stable-3_5_0` on 2026-12-22
on OJS and OMP (*Discussions* note td35). Live-probed 2026-10-28 on OJS, OMP
and OPS (`checks/sync/pkp-lib-13636/walk.js`). A discussion the Section
Editor opened with an accepted reviewer: under "Anonymous
Reviewer/Anonymous Author" the reviewer's mail read "Reply to this
comment at #8 or unsubscribe …", its link text "#8 " (OMP "#11 "),
and nothing else in the mail named the author; the Section Editor's own
copy and their mail of the reviewer's reply read "#8 Author"; the
reviewer's copy of their own reply was blanked too; a cancelled request
of that type blanked it; "Anonymous Reviewer/Disclosed Author" and
"Open" kept "Author"; a discussion with the Author on OPS kept it.
Live-probed 2026-12-24 on this version (K4 `foot`, `anon`, `events`, `page`,
`dead`, `closed`; Rules 7, 8; Actors row 5): the page opened signed out and
as eight kinds of account, naming the addressee each time. {OJS OMP} Six
reviewers on one submission with two authors: "#{number}" alone under
"Anonymous Reviewer/Anonymous Author" in round 1, in round 2, with the
request cancelled, and with "Open" in the later round; "#{number} Author et
al." under "Anonymous Reviewer/Disclosed Author" and "Open", and for the
second editor in every discussion. A request changed in its "Edit" window
sent the reviewer "Your review assignment has been changed for {journal
name}" (`EditReviewNotify`, the `Unsubscribe` trait), ending "This is an
automated message from {journal name}. You can unsubscribe from this email
at any time.", with the headers; it reached a reviewer with every "Enable…"
unticked and one with every email box ticked, with the task "Review
assignment updated." (K3 `review`). Read from the code, not driven: "Unsubscribe" on the page
stores the same `blocked_emailed_notification` rows as the tab, so its choice
for the announcement, issue and statistics emails should reach the site's
other journals too (note f-a23); only that another journal's tab does not
change was seen.

<a id="fn-g"></a>
**g** — `layouts/backend.tpl` `.app__notifications` renders `Page.vue`'s
`notifications` array; `pkp.eventBus.$on('notify', (message, type))` pushes an
entry with `expire: Date.now() + 5000`, cleared every 250 ms unless the
container matches `:hover`; `Notification.vue` renders `pkpNotification--{type}`
with a dismiss button labelled `common.close`. Server-side trivial
notifications (`NOTIFICATION_TYPE_SUCCESS`, `WARNING`, `ERROR`, `FORBIDDEN`,
`INFORMATION`, `HELP`, `FORM_ERROR`, NOTIF-001..007 in the atlas) are fetched
by `SiteHandler.js` on load when `hasSystemNotifications` and on `notifyUser`
events through `notification/fetchNotification`, which deletes them once
fetched, and mapped in `showNotification_()`: `notifySuccess` → `success`;
`notifyWarning`, `notifyError`, `notifyFormError`, `notifyForbidden` →
`warning`; everything else → `notice`. `PKPNotificationManager::getNotificationMessage()`
falls back to `common.changesSaved` for a success without contents;
`FORM_ERROR`'s title is `form.errorsOccurred`. In-place notices
(`controllers/notification/inPlaceNotification.tpl`) are the legacy forms'
own rendering. Live-probed 2026-09-04 on OJS, OMP and OPS (Rule 9): the
save on Profile › "Notifications" gave
`.pkpNotification--success` at top 56 px, 8 px from the right edge, white
with a `rgb(0, 178, 78)` left border, "Your changes have been saved.";
its close button shows "×" with the screen-reader text "Close"; two saves
in a row stacked the second below the first; with the pointer resting on
it for 10 s it stayed and went within 0.3 s of the pointer leaving.
Unhovered, the toast went 5.3 s after appearing, on all three apps
(the code's 5 s plus the 250 ms sweep). Ticking
"Custom Block Manager" on Settings › Website › "Plugins" gave
`.pkpNotification--notice` with a `rgb(0, 103, 152)` left border, "The
plugin "Custom Block Manager" has been enabled.", no page reload. A wrong
current password on the "Password" tab gave no toast: the in-form
`div.notifyFormError` with the bold "Errors occurred processing this form"
and "The current password you entered was incorrect." removed itself 6.7 s
after the press. No probed screen produced a message across a full-page
load (checked again 2026-09-04 on every screen this spec drives).
Live-probed 2026-09-28 on OJS, OMP and OPS (Rule 9a, the warning look;
Rule 9b): on a scratch submission's Participants panel, a row's "More
Actions" › "Notify" with "Message" empty and "Notify" pressed kept the
side panel open and gave `.pkpNotification--warning` with a
`rgb(208, 10, 108)` left border and the text
`stageParticipants.notify.warning` "Please ensure that you have filled
out the message field and included someone other than yourself in the
discussion.", a toast on OPS too; the Profile › "Notifications" save
toast's left border read `rgb(0, 178, 78)` again. The "×" removed a
toast shown with no window open within 0.11–0.14 s (the save toast on
all three apps; "Notification sent to users." after a sent "Notify" on
OJS and OMP); over the open side panel it did not (A14).
Live-probed 2026-10-20 on OJS, OMP and OPS, two runs each (Rule 9b):
the "Add a Component" window after "Save" with -survey in "Key" showed
the warning toast (left edge `rgb(208, 10, 108)`) "The key can contain
only alphanumeric characters, underscores, and hyphens, and must begin
and end with an alphanumeric character.", which stayed 8 s under the
pointer and went at a press on its "×", the window open.

<a id="fn-h"></a>
**h** — `RegistrationForm::execute()`: when a context is open and
`emailConsent` is unticked, every type of the `notification.type.public`
category is written to `blocked_emailed_notification` for the new user and
that context; nothing is written when the box is ticked. *Registration &
account validation* note e traced the same code. Live-probed 2026-09-04 on
OJS, OMP and OPS (Rule 5e, scenario 8): a scratch context's Register page
with `emailConsent` unticked signed the visitor in at once ("Registration
complete", no email; the fleets do not require validation) and the tab
showed "Do not send me an email…" ticked on every "Public Announcements"
row ("New announcement." alone on OMP, "A new announcement has been
created." alone on OPS) with
"Enable…" ticked; a second registration with the box ticked left every
box at its default.
Live-probed 2026-12-24 on this version (K2 `reg`): the same on a journal's
own page, the box arriving unticked. On the site-level Register page the box
left unticked stored nothing (no journal in the request): the journal's tab
at its defaults and its announcement email received. The person who had left
it unticked on one journal's page got no announcement email from a journal
joined later, whose tab showed the row at its defaults (note f-a23).

<a id="fn-i"></a>
**i** — `editorialStatsEmail` (context setting; Settings › Workflow ›
"Emails" › "For Editors" › "Editorial statistics", radios "Send a monthly
email to editors." / "Do not send the email to editors."; live-probed
2026-09-04 on OJS, OMP and OPS: the second radio saved through `POST
…/api/v1/contexts/{id}` dropped the row from the tab, the first restored
it; the description mentions "the journal" on OMP and OPS too).
`[security] api_key_secret` is
`"Api_Key_Secret_For_Testing_Purposes_Only"` on the fleets
(`shared/playwright/make-test-config.js`). `[interface] items_per_page = 25`
(`config.TEMPLATE.inc.php`). `scenarios/context` `editorialStatsEmail:
false` stores "Do not send the email to editors."; live-probed 2026-10-20
on OJS, OMP and OPS, two runs each: such a journal's tab has no
"Statistics report summary." row and `scenarios/task` `statisticsReport`
notifies and mails nobody (`jobs` 0), while the same run mails the
editors of a journal with the email on.
Live-probed 2026-12-24 on this version (K2 `stats`; Settings, "Editorial
statistics email"): two people saved their tab while the email was off, one
with another box changed and one with none; with the email on again their row
read "Enable…" unticked, its email box greyed, and the monthly run gave them
neither task nor email. A manager and a Section Editor who had not saved had
the row back as before, with both. The hidden row's box is not in the form,
so `PKPNotificationSettingsForm::execute()` reads it as unticked. Issue
report: [pkp-e2e#646](https://github.com/pkp/e2e/issues/646)
([docs/issues/U65-A14-stats-email-optout-after-saving-notifications.md](../../../../docs/issues/U65-A14-stats-email-optout-after-saving-notifications.md)).

<a id="fn-j"></a>
**j** — `query/Repository::deleteBySubmissionId()` deletes the submission's
queries and then every `Notification` and every `Note` whose `assoc_id` is one
of the queries' numbers, without looking at `assoc_type`, so rows bound to a
submission of the same number go too. Live-probed 2026-12-24 on this version
(K4 `collide`), OJS, OMP and OPS, two runs each: the check set the
discussion's number in the database to that of another submission; "Delete" of
the discussion's submission then took the manager's "needs an editor" task
and the Author's new-version task of the other, untouched submission, and the
"unsubscribe" link of the new-version email opened "404 Not Found". Control:
a deleted submission whose discussion had a number of its own took its own
task alone. How often the two numbers meet on a real site was not measured;
the notes are read from the code, not driven.

<a id="fn-s0"></a>
**s0** — Ready accounts: `manager.maya` (Journal Manager),
`sectioneditor.ana`, `author.alex`, `reader.rosa`; the password is the
username twice; `admin`/`admin` is the Site Administrator. Scratch journals,
throwaway users and submissions come from the scenario API (`POST
scenarios/context`, `scenarios/submission`; users.md, scenarios.md). The
mail catcher is Mailpit at `http://127.0.0.1:8025`, scoped by recipient
address (PRINCIPLES A8). The job runner is off on the fleets: an email or
notification produced by a queued job (announcements, issues, the statistics
report) needs `runJobs()` in the serial project before it can be asserted
(by hand: `php lib/pkp/tools/jobs.php run` from the application's root,
the command `runJobs()` wraps), and its links carry the config `base_url`
host; the "needs an editor"
email, the discussion email, the review-complete email and the tasks in scenarios 1–6, 10 and 11 are sent inside the request (0.2–0.4 s on 2026-09-04) with links on the request host.
The job runner prints one "Processing:" / "Processed:" pair per job with
the job's name (`NewAnnouncementNotifyUsers`, `IssuePublishedNotifyUsers`)
and ends "[OK] Completed running N jobs in the queue named queue."; before
it runs the mailbox holds nothing for the event (2026-09-04, all apps).
Mailpit's "Text" tab shows its own text rendering of the HTML-only
message, each link's address in parentheses after the link's words
(note f, 2026-10-20). Scenario 10's new-version email arrived before
the queue was run (K3 `publish`, td14), and {OPS} the posted acknowledgement
is sent inside the publish request
(`SendPostedAcknowledgement::handle()`, `Mail::send()`). The wizard on a
scratch context (2026-09-04, all apps): "Begin Submission" wants the
title, the checklist box and the privacy box; the files step a file with
its genre; the details step the abstract on OJS and OPS (the default
section requires it; not on OMP) and on OPS the "For Readers" step's
"Relation status" radio (the suites pick "This preprint has not been
published elsewhere."); the footer's "Submit"
opens a dialog whose button is "Submit".

<a id="fn-s1"></a>
**s1** — A scratch context whose sections have no assigned editors (the
default of `POST scenarios/context`; the section form's "Editorial
Assignments" box confirmed empty 2026-09-04); the throwaway manager must
hold the `manager` role there, and `admin` is auto-enrolled as a manager
and gets the task too. `POST scenarios/submission` with `submitted: true`
raises the task but sends no email (the request runs under
`Mail::fake()`), so a scenario that reads a mailbox drives the wizard; the
wizard's final "Submit" raises both. Expected task text per app: Fields,
"Submission Events", third row. Landing on 2026-09-04: OJS and OMP
`{context}/dashboard/editorial?workflowSubmissionId=<id>` (heading = the
author's name; the trailing query part after the id came and went between
runs, so only the path and `workflowSubmissionId` are asserted); OPS
`{context}/user/authorizationDenied?message=user.authorization.workflowStageRequired`
(OPS3). The reader-side count is read on the scratch context's home page (`{context}/index`), `#navigationUserWrapper` `span.task_count` beside the name, and the entries under the name are the seeded user menu ("Dashboard", "View Profile", note c); after the task is opened the same page shows "0". The margin of the row is the strip of the `td` below the row's one `<a>`, which spans the cell's full width (`task.tpl`, note a): live-probed 2026-10-20 on OJS, OMP and OPS, two runs each, at 1280 px the link runs from x 171 to 1264, 44 px high in a 59.5 px cell; a press at x ≈ 1234 on the sentence's line, right of the sentence's end (x ≈ 690–727), left the window for the workflow (OJS, OMP) or the denied page (OPS), and a press 4 px inside the cell's bottom-right corner (the suites' `pressBlankPart`) left the window open, the row unread and the address unchanged. The suites press the sentence first and then, on the row now read, the blank space at x ≈ 1234 on the sentence's line. The narrow window is the test's own viewport, set below 992 px (no seed key): the header's "Open Menu" lists the bare name and the user menu with `span.task_count` after "Dashboard" (note c); the viewport is set back to 1280 px before the Tasks window is opened.

<a id="fn-s2"></a>
**s2** — Two tasks from two submissions on the same scratch context; the
unread look is `div.task.unread` in `task.tpl`. Driven 2026-09-04 on all
three apps as written. Newest first is the grid's creation-date order (note a): the later submission's title is the first row. The order is stamped to the second: on OMP on 2026-09-13 two seeded submissions landed inside one second and the earlier's row came first on two runs of three, and on 2026-10-20 same-second ties showed on all three apps (note f-a12), so the suites seed the second submission after the clock's next second and the green runs on all three apps list the later one first (A12). The control is a second throwaway `manager` of the same context (`admin` also qualifies), whose two rows survived the first Manager's "Delete" on 2026-09-04 (note a). The "Select" header without a box and the Escape key closing the panel are note a's reads of the grid; each row's box is the positive control for the header's empty cell.

<a id="fn-s3"></a>
**s3** — Box names: `notificationEditorAssignmentRequired` and
`emailNotificationEditorAssignmentRequired`. The email is
`SubmissionNeedsEditor` (template `SUBMISSION_NEEDS_EDITOR`, from
`admin@mail.test`). Toast: `common.changesSaved`. Driven 2026-09-04 on all
three apps: Manager A's mailbox held exactly that email (A10). Every
Manager of the scratch context already holds a needs-editor row from each
earlier submission (a seeded `submitted: true` submission raises the row
too), so the assertion is "no row for this title and the badge unchanged",
never "No Items". The toast bullet is note g's probe: two saves in a row stacked the second below the first, the dismiss button shows "×" with the screen-reader text "Close", and the toast stayed under the pointer and went 0.3 s after it left. The control's second submission may be `POST scenarios/submission` with `submitted: true`, which raises the row without an email (seed-facts); only the row is read. The two journals are two `POST scenarios/context` seeds with `context.acronym` "SJA" and "SJB", Manager A in the `users[]` of both. The second section (OMP: a series) is a `sections[]` (`series[]`) entry the Section Editor's `users[]` row names in its own `sections` (`series`) key, as K3 `auto` seeds it; the submission into it goes through the wizard, since the assignment and its email happen at the wizard's submit, and the Managers' windows are read after "Submission complete". The second journal's submission may be a `submitted: true` seed: only its row is read. The initials are `span.acronym` (note a; td5); what the tab of the other journal shows is note d's (K2 `site`, `cross`).

<a id="fn-s4"></a>
**s4** — Same accounts and box names as s3. Driven 2026-09-04 on all three
apps: Manager A's mailbox count stayed at its earlier total while Manager
B's email for the new title arrived. The Section Editor is a `sectionEditor` in the context's `users[]` (on OPS the same key seeds a Moderator, scenarios.md). The assignment goes through the Participants panel's "Assign" on screen (*Stage participants*' window), never through the submission's `participants[]`: a seeded editor leaves the "needs an editor" rows in place, where the screen's "Assign" deletes them (scenarios.md). Every Manager of the context already holds rows from earlier submissions, so the windows are read by the submission's title, never by count. The Rule 5c bullets read no mailbox while "Enable…" is unticked, since the "needs an editor" email arrives regardless (A10); the second submission goes through the wizard, as a seeded one sends no email (note s1). The draft is `POST scenarios/submission` with `submitted: false`, the Author as `submitter` and the Section Editor in `participants[]` as `sectionEditor`; it is opened at `submission?id={id}` and walked to "Submit" like the others, the comments typed into `commentsForTheEditors-commentsForTheEditors-control`. The Section Editor's box is `emailNotificationNewQuery`. Everyone assigned to the draft is a participant of the comments' discussion, the Author included, so the Author's copy is the control for the missing email. Live-probed on the three apps on 2026-12-23 (note f-a19). The Funding Coordinator is `funding` in `users[]`, assigned on screen with the message left empty, so no discussion row or email follows (td4). The declined submission is a seed with `submitted: true` and `decisions: ['initialDecline']` (OPS `['decline']`), without `participants[]`; its row stays through the decline and leaves with the deletion (td4, K3 `needs`; K4 `collide` seeds the decline). The assignment email of the draft is td10's; it arrives whatever the "Discussion added." boxes hold (note f-a20).

<a id="fn-s5"></a>
**s5** — The discussion is added on the stage's list ("Pre-Review
Discussions", OPS "Discussions") with "Add discussion": the legacy
`queryForm.tpl` (`users[]` boxes, "Subject", "Message" in TinyMCE, "OK"),
posted to `QueriesGridHandler::updateQuery()`, which emails and gives a row
to every participant but the person who saves (note e), so the Manager who
opens it has neither copy nor row; the page object is
`TasksDiscussionsPages.js` (*Discussions*). The link is
`{context}/notification/unsubscribe?validate=…&id=…`. Driven 2026-09-04 on all three apps up to and including the
second discussion on the apps' development line. The email's From name is the Manager's (`From.Name` asserted by the three suites; the address was not recorded). The three broken links are Rule 8a's, built from the emailed address (`validate` cut, `id` cut, `id=999999999`), each answering the bare "404 Not Found" page signed in or out (note f). The Section Editor is seeded in `participants[]` and is the control for the second discussion, since the Manager who opens it has no copy. The Author's reply is what gives the Manager a row and an email (td13), and it leaves the Author's own first-message row and its link in place (td19); on OPS the Author's list of discussions is the preprint's "Discussions" page (td6). The text read is Mailpit's "Text" tab, its rendering of the HTML-only email (note s0). "No email confirms it": `count()` on the Author's address stays at 1 after the press. The "user profile" link on the form page is `{context}/user/profile`; signed out it led to Login and then to "Identity" (note f). The toast over the "Notify" side panel is Rule 9a's warning, the panel and its wording *Stage participants*' (its scenario 6); only the hover, the toast's going and the open panel are this scenario's, read as scenario 3's toast is (note g). The discussion's task: every participant but the opener holds the row; the landings are note f-a18's (td6). The windows are read by the discussion's name, never by count.

<a id="fn-s6"></a>
**s6** — Accounts of its own, so the Author's tab is at its defaults (scenario 5's Author has every email box ticked and gets no discussion email). The second author is added on screen before the discussion, on the workflow's Contributors page or the wizard's Contributors step, since the seed's `contributors[]` answers 400 on this version; added after the submitter, so the Author stays the first author; the discussion is added as in note s5. The "#{submission number} {authors}" link is read, not pressed (A16). The sign-in in another tab is a second Playwright page in the same browser context, the form left open in the first. The addressee is `Notification::userId` of the link's notification;
the page's sentence prints `$userEmail` from that user, whatever the session.
Driven 2026-09-04 on all three apps as written. The stale page: the form left open in one Playwright page while the same browser context signs out in another, then "Unsubscribe" pressed on the old page; the `FormValidatorCSRF` check fails and the POST answers 200 with the `.error` template (note f, 2026-09-04, all apps); the link opened afresh after a new sign-in shows the form again. The "user profile" link on the result page is the same `{context}/user/profile`, the signed-in Manager's own Identity tab.

<a id="fn-s7"></a>
**s7** — `manager.maya` on `publicknowledge`; `editorialStatsEmail` is on by
default (seed-facts). Site-level address: `index/user/profile`, opened as
`admin`: `manager.maya` holds a role in one journal only and is forwarded
(*User profile* A1), and a scratch context must exist so the site has
several journals. Driven 2026-09-04 on all three apps: rows as in Fields;
`admin`'s site-level tab without the statistics row. The site's own home page is `index/en`: `manager.maya` shows the bare name there; `admin` the bare name and the count in the text of the "Dashboard" entry of the drop-down under it ("Dashboard 46" on 2026-09-04, "Dashboard 15" on 2026-09-13; its `span.task_count` is `display: none` at desktop width, note c, A13), asserted from the entry's text content as the number the bell shows on `admin`'s editorial pages, never as a fixed value and never as visible. The bell on `index/user/profile` opens the same grid (`TaskNotificationsGridHandler` with no context filter, note a); the first row's text is compared with the one the seeded journal's editorial page gives. The narrow read is the test's own viewport below 992 px on `index/en`: after "Open Menu" the entry's `span.task_count` is displayed, its number read between two reads of the bell, since parallel workers move `admin`'s count (note c).

<a id="fn-s8"></a>
**s8** — The Register page of a scratch context (registration open by
default, seed-facts); box `input[name=emailConsent]`. Box names on the tab:
`emailNotificationNewAnnouncement`, and on OJS `emailNotificationPublishedIssue`,
`emailNotificationOpenAccess`. Driven 2026-09-04 on all three apps (note h). The reader-side read: the scratch context's home page as the newly registered account (a Reader): the bare name, as for `reader.rosa` (note c).

<a id="fn-s9"></a>
**s9** — OJS only: `IssueGridHandler::publishIssue()` with
`sendIssueNotification` (`notification.sendNotificationConfirmation`, checked by
default in `assignPublicIdentifiersForm.tpl`); the job `IssuePublishedNotifyUsers` needs
`runJobs()`. The Reader's box: `notificationPublishedIssue`. The dialog's other
labels belong to *Issues*. Driven 2026-09-04 on OJS: on Issues › Future
Issues the "Publish Issue" link is folded under the row's expander arrow
(not visible until the arrow is pressed); the dialog's box arrives
ticked and its confirm button is "OK"; an issue with no articles
published without a warning ("0" items); the Author's email (subject "Just
published: Vol. 1 No. 1 (2026): {title} of {journal name}", the issue's
identification "Vol. 1 No. 1 (2026): {title}" as the list shows it) carries
the footer, the Reader with "Enable…" unticked
got none; OMP and OPS have no issue rows (note d).

<a id="fn-s10"></a>
**s10** — On this version publishing raises no task and {OJS OMP} no email for
the Author: `lib/pkp/classes/observers/listeners/` has no listener on
`PublicationPublished` that notifies anybody, and `Notification` has no type
for it (td17). The submission is a `submitted: true` seed with the throwaway
author as `submitter`, on OJS and OMP with `decisions:
['skipExternalReview', 'sendToProduction']`, on OJS in a context with a
published issue in `issues[]`; it raises the "needs an editor" task for every
Manager of the context (seed-facts), the control. It is published on screen,
never by the seed, so that the publish itself is what raises nothing; the new
version is the positive control of both silences, the Author's window and
{OJS OMP} mailbox. What raises the Author's task is "Create New Version" on a
published submission (note e, td7, td14): its row is `div.task.unread`, "A new
version of a submission was created", with the submission's title under it. The
new version's landing is td7's, published from Production. {OPS} the
acknowledgement with every email box ticked is td15's.

<a id="fn-s11"></a>
**s11** — OJS and OMP only (OPS has no reviewer role and rejects
`reviewRounds`, scenarios.md). Context `users[]`: a `manager`, a
`sectionEditor`, an `author` and an `externalReviewer`; `POST
scenarios/submission` with `decisions: ['sendExternalReview']`,
`reviewRounds: [{reviewers: [{username: <reviewer>, status: 'accepted'}]}]`
and `participants: [{username: <section editor>, role: 'sectionEditor'}]`
(the stage assignment the recipient list reads: assigned
`ROLE_ID_MANAGER`/`ROLE_ID_SUB_EDITOR`, note e; the throwaway Manager and
`admin` are managers of the context but not assigned, and got nothing on
2026-09-04). The Reviewer's steps are *Reviewer's review*'s: the assignment
opened from the reviewer's list, the wizard to step 3 (a seeded `accepted`
assignment opens on step 1, scenarios.md), on OJS "Recommendation" set to
"Accept Submission", "Submit Review", then "OK" in the "Confirm" window.
The email is `ReviewCompleteNotifyEditors`, From "Site Admin
<admin@mail.test>", in the Section Editor's mailbox 0.3 s after "OK" on
2026-09-04 (OJS and OMP), Mailpit's text rendering ending "—" then "This is an automated
message from {journal name} ( {home} ). You can unsubscribe ( {link} ) from
this email at any time.", with the `List-Unsubscribe` headers; the Section
Editor's Tasks window unchanged and the Manager's mailbox without it (note
e). {OMP} "recommends None" in the subject until pkp/omp#2563 (`main`,
merge `f81f129c82`) and #2529 (3.5, `ae1d900d35`) for pkp/pkp-lib#13646,
merged 2026-11-09: at the PR head `8eff1e8c2c` "Review complete: Rita
Reviewer reviewed #8 Authorson — "Title …"" (pkp-e2e CI run 42285989715,
2026-11-06), and the same at `25e8f00cf3` (run 42396868742, 2026-11-07).
The Section Editor's window
holds no row with the submission's title at all: the "needs an editor"
task the seed raised went to the manager-level accounts alone
(live-probed 2026-09-28, note e).

<a id="fn-a2"></a>
**f-a2** — `PKPNotificationsUnsubscribeForm::execute()` calls
`updateNotificationSubscriptionSettings('blocked_emailed_notification',
$emailSettings, …)`, which deletes the user's existing rows for that context
before inserting the ticked boxes; the template checks every box
(`checked="checked"`). Live-probed 2026-09-04 on OJS, OMP and OPS (note f):
a row switched off on the tab came back ticked on the page, and
"Unsubscribe" with it unticked switched it on again on the tab.
Live-probed 2026-12-24 on this version (K4 `page`), OJS, OMP and OPS: an account that
had turned its announcement email off missed one announcement, had the page
used with "Discussion added." alone left ticked, and got the next one. With
no box ticked the POST answered 200 with `.success` and `.successMessage`,
and the tab then had every email box unticked; an "Enable…" the person had
unticked stayed unticked.
Issue report: [pkp-e2e#850](https://github.com/pkp/e2e/issues/850) ([docs/issues/U05-A2-unsubscribe-page-reenables-emails.md](../../../../docs/issues/U05-A2-unsubscribe-page-reenables-emails.md)).

<a id="fn-a3"></a>
**f-a3** — Note c: the role list in `getDisplayStatus()` omits
`ROLE_ID_SUB_EDITOR`. Live-probed 2026-09-04 on OJS, OMP and OPS: a scratch
Section Editor (Series Editor, Moderator) with the bell at "Tasks 1" from a
discussion shows the bare name on the journal's home page; `manager.maya`
and `author.alex` show "0" there without a task.
Issue report: [docs/issues/U08-A2-section-editor-dashboard-opens-profile.md](../../../../docs/issues/U08-A2-section-editor-dashboard-opens-profile.md), filed as [pkp-e2e#634](https://github.com/pkp/e2e/issues/634).
Live-probed 2026-10-20 on OJS, OMP and OPS, two runs each (note c): the
OJS "Guest editor" reads as the Section editor, the bare name at 1280 px
and a bare "Dashboard" at 800 px; every other role at the Journal
Manager, Assistant, Reviewer or Author level read "{name} 0". The 3.0 /
3.1 history comes from the code's change history, not a drive.
Live-probed 2026-12-24 on this version (K1 `menu`, `count`): the same; the OJS
"Subscription manager" bare too (note c).

<a id="fn-a4"></a>
**f-a4** — `PKPNotificationSettingsForm::fetch()` with `$context === null`
reads and writes `context_id` null; `PKPAnnouncementController::notifyUsers()`
is called only for context announcements ("There is no way to determine
users who have subscribed to site-level announcements"); no other emitter
in note e runs without a context. The rows saved with no context still
count for every journal in the lists `getSubscribedUserIds()` draws (note
f-a23), and the statistics row, absent from this tab's form, is stored as
blocked by every "Save" (note i). Live-probed 2026-09-04 on OJS, OMP and
OPS: Administration › Site Settings › "Announcements" › "Announcements" ›
"Add Announcement" with "Send an email about this to all registered users."
ticked (`POST …/index/api/v1/announcements` 200) queued no job ("No jobs
available to run"), sent nothing to a Reader, a Manager or
`admin@mail.test`, and left the Reader's window at "No Items".
Live-probed 2026-12-24 on this version, OJS, OMP and OPS, two runs each. K2 `siteann`: a
site announcement with its email box ticked reached nobody, while the same
box on the journal's own announcement emailed the same Reader and Manager.
K2 `cross`, on the site-level tab: the email box ticked on the announcement
row (one person) and "Enable…" unticked there (another) each stopped the
next announcement email of a journal, whose tab read ticked and unticked as
before; "Save" with nothing changed left a manager out of the next statistics
run, task and email. K2 `site`: "Enable…" unticked there on the "needs an
editor" row, the journal's task still came. Issue reports:
[pkp-e2e#646](https://github.com/pkp/e2e/issues/646)
([docs/issues/U65-A14-stats-email-optout-after-saving-notifications.md](../../../../docs/issues/U65-A14-stats-email-optout-after-saving-notifications.md))
for "Save" with nothing changed,
[pkp-e2e#1239](https://github.com/pkp/e2e/issues/1239) for the cause (note
f-a23).

<a id="fn-a5"></a>
**f-a5** — `Unsubscribe::headers()` sets `List-Unsubscribe-Post:
List-Unsubscribe=One-Click` (RFC 8058), whose POST carries only
`List-Unsubscribe=One-Click` as the body; `NotificationHandler::unsubscribe()`
runs `validate()` with `FormValidatorCSRF`, which fails without the session
token, and renders the error branch. Cannot be driven through the
application's screens. Seen 2026-09-04: Mailpit shows the header as an
"Unsubscribe" line on the message but offers no one-click button, so
nothing could be pressed on the test installs either. Settling
observation: a mail program with a working one-click "Unsubscribe"
pressed on one of these emails, then the addressee's tab.

<a id="fn-a6"></a>
**f-a6** — Note f: `createUnsubscribeToken()` returns '' for an empty secret,
`getUnsubscribeNotificationUrl()` still builds the URL with `validate=`,
and `_validateUnsubscribeRequest()` throws `NotFoundHttpException` for an
empty token. `Unsubscribe::headers()` skips the headers only when
`unsubscribeUrl` is empty, and the URL is never empty (only its token is),
so the headers carry the dead link too. `config.TEMPLATE.inc.php` ships
`api_key_secret = ""` and nothing under `classes/install` sets it, so a
fresh install's file has it empty until the administrator edits the line.
Fixed on the fleets by `make-test-config.js`; not probeable there:
read from the code and the shipped file, and no screen shows the secret.

<a id="fn-a7"></a>
**f-a7** — `NotificationsGridHandler::deleteNotifications()` calls
`Notification::delete()`; `_validateUnsubscribeRequest()` answers 404 for a
missing id. Live-probed 2026-09-04 on OJS, OMP and OPS with a discussion
email: the task deleted from the panel, the footer link answered the bare
"404 Not Found" page, signed in and signed out. The statistics report
(read 2026-09-29, not driven): `StatisticsReportMail::handle()` creates a
`NORMAL`-level `NOTIFICATION_TYPE_EDITORIAL_REPORT` row per recipient and
passes it to `allowUnsubscribe()`, while the Tasks row is a separate
`TASK`-level row from the job `jobs/notifications/StatisticsReportNotify`
(note e); deleting the task would leave the link's row in place.
Live-probed 2026-10-20 on OJS, OMP and OPS (two runs each on OMP and
OPS, one on OJS): after the Journal Manager deleted "This is a kind
reminder for you to check your publication's health through the
editorial report." from the Tasks window, the statistics email's
"Unsubscribe" link still opened the page (200) naming the Manager's
address.

<a id="fn-a8"></a>
**f-a8** — `SubmissionNeedsEditor` and `EditorAssigned` extend `Mailable`
without the `Unsubscribe` trait and their emitters never call
`allowUnsubscribe()` (note e). Live-probed 2026-09-04 on OJS, OMP and OPS
for the needs-editor email: no "—" line, no "unsubscribe" wording, no
`List-Unsubscribe` headers in Mailpit. The email of the wizard's comments:
note f-a19; `query/Repository::addQuery()` sends a bare `Mailable` without
the `Unsubscribe` trait, which is what adds the headers. All three were read
on this version on 2026-12-24 (K3 `auto`, `roles`; K2 `subm`): no
unsubscribe link and no `List-Unsubscribe` headers in any; endings and boxes:
notes td11 and td12.

<a id="fn-a9"></a>
**f-a9** — `PKPNotificationsUnsubscribeForm::fetch()` assigns the whole
`getNotificationSettingsMap()` as `emailSettings`; the tab filters through
`getNotificationSettingCategories($context)`. Live-probed 2026-09-04 on
OJS, OMP and OPS on a scratch context set to "Do not send the email to
editors.": the tab's "Editors" group held one row, the page still all its
boxes, ending "Statistics report summary.".

<a id="fn-a10"></a>
**f-a10** — `observers/listeners/AssignEditors` creates the `TASK`
notification through `PKPNotificationOperationManager::createNotification()`,
which returns null for a type in `blocked_notification` (Rule 5a), then
mails `SubmissionNeedsEditor` to every manager after its own check of
`BLOCKED_EMAIL_NOTIFICATION_KEY` only, so the "Enable…" box never reaches
the mail branch; the announcement and issue emails did stop with
"Enable…" unticked on the same day's probe (note e). Live-probed
2026-09-04 on OJS, OMP and OPS: a Manager with "Enable…" unticked and saved
(email box greyed, unticked after reload) had "No Items" and "0 - 0 of 0
items" after the Author's wizard submission, and exactly one email in the
mailbox, subject "A new submission needs an editor to be assigned:
"{title}"", from "Site Admin <admin@mail.test>"; the same Manager with
"Enable…" and the email box both ticked got the task and no email (Rule
5b).
Issue report: [pkp-e2e#846](https://github.com/pkp/e2e/issues/846) ([docs/issues/U05-A10-needs-editor-email-ignores-notification-off.md](../../../../docs/issues/U05-A10-needs-editor-email-ignores-notification-off.md)).

<a id="fn-a12"></a>
**f-a12** — `TaskNotificationsGridHandler::loadData()` orders by
`Notification::CREATED_AT` descending (note a); the column is a datetime
stamped to the second and the query has no secondary key. Test run
2026-09-13 on OMP (scenario 2): two `POST scenarios/submission` calls back
to back produced `notifications` rows 246 and 255 with equal
`date_created`; the window listed the earlier submission's title first on
runs 2 and 3 and the later's on run 1. The suites now seed the second
submission after the clock's next second (the condition the order depends
on) and the green runs on OJS, OMP and OPS list the later one first.
Live-probed 2026-10-20 on OJS, OMP and OPS, two runs each: two Authors'
wizard "Submit" pressed at once raised tasks in the same second on OMP
in both runs and on OPS in one (OJS one second apart in both); the
window listed the earlier first on OMP r1 and OPS r1, the later first on
OMP r2. 26 seeded submissions on each app: rows of one second came in an
order that held across reloads but was neither oldest- nor newest-first
(OJS r1 second :55 listed 927, 943, 935).
Live-probed 2026-12-24 on this version (K1 `order`), two runs on each app: the two
Authors' tasks fell in one second on three of six runs (OPS both, OJS one;
OMP a second apart both times). The later submission was listed first on two
of them, the earlier on one. Three pairs of seeded submissions, several rows
to a second, kept their order over three reloads and changed places in five
of the six runs once another task had come.

<a id="fn-a13"></a>
**f-a13** — `dashboardMenuItem.tpl` prints `<span class="task_count">`
after "Dashboard" (note c); the default theme's `head.less` sets
`> li > ul a .task_count { display: none; }` inside
`@media (min-width: @screen-desktop)` (992 px) and, outside it,
`> li > a .task_count { display: none; }` with
`> li > ul a .task_count { display: inline-block; }`. Test run 2026-09-13
on OJS (scenario 7, viewport 1280×900): with the menu open the
"Dashboard" link measured 130×30 px and its `span.task_count` ("15";
"1" for a scratch Manager on a journal's home page) computed
`display: none` with a zero-size box; the name link on the site's home
page has no `span.task_count` at all (`admin`, `manager.maya`). OMP's
`head.less` is identical and OPS's differs only in link colours (files
compared 2026-09-13). The narrow layout, live-probed 2026-10-13 on OJS,
OMP and OPS `main` at 800 px after "Open Menu", two runs each: `admin`'s
entry displayed "Dashboard 1" / "Dashboard 2", equal to the bell, span
`inline-block` (note c). Open (the cause): the site's languages are
`fr_CA` and `en` on every test fleet, and `getDisplayStatus()` lets a
site admin through as it lets a manager; unticking French as a site
language is site-wide and was not done on the shared fleet. Settling
observation: `admin`'s name on `index/en` of an install whose site
languages are English alone.
A site with English as its only language cannot be made on a shared
test install: unticking French under Administration › Languages also
strips French from every journal's languages
(`AdminLanguageGridHandler::_updateContextLocaleSettings()`), which
ticking it back does not undo (traced in the code, 2026-10-20). Traced
in the code, not driven: with no journal in the request, the form
languages the navigation menu's title code loops over
(`setAllNMILocalizedTitles()`) are the site's languages, `fr_CA` and
`en` on the fleets, the same condition as A15's. The settling
observation needs a fleet of its own.

<a id="fn-a15"></a>
**f-a15** — Live-probed 2026-10-13 on OJS, OMP and OPS `main`, two runs
each with the same result (note c): on a scratch context with
`supportedFormLocales` `['en','fr_CA']` the user-menu name's `innerHTML`
is the bare username for the Journal Manager, the Editor (not OPS), the
Reviewer (not OPS), the Author and the assistant (Copyeditor; Editorial
Board Member on OPS), with no `span.task_count`; the "Dashboard" entry
carries `<span class="task_count">` (`display: none` at 1280 px,
`inline-block` at 800 px). Unticking French under "Forms" on Setup ›
"Languages" put "username <span class="task_count">2</span>" back in the
name on the next page; ticking it again took it out. First seen
2026-10-03 on the default dataset's journal as `dbarnes` (French under
"Forms" there), where taking French out of the form languages in the
database brought the count back. Ticking French under "Forms" also logs
five script errors,
[Languages and locales](U57-languages-and-locales.md#a5) A5, unrelated
to the count. Seen on `stable-3_5_0` on 2026-12-23 on the
three apps: with French under "Forms" beside English no username carried a
number (the kept script
`lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K1/k1.js`).
Issue report: [pkp-e2e#1034](https://github.com/pkp/e2e/issues/1034) ([docs/issues/U05-A15-unread-count-gone-with-french-forms.md](../../../../docs/issues/U05-A15-unread-count-gone-with-french-forms.md)).

<a id="fn-a16"></a>
**f-a16** — The discussion footer's "#{number} {authors}" link
(`emails.footer.unsubscribe.discussion`, the `Discussion` trait, note e)
is the editorial workflow address
`{context}/dashboard/editorial?workflowSubmissionId={id}`. Live-probed
2026-10-20 on OJS, OMP and OPS, two runs each: signed in as the
submission's Author (the Author role alone), the link answered
`user/authorizationDenied?message=user.authorization.roleBasedAccessDenied`,
the page reading "The current role does not have access to this
operation."; signed in as the Journal Manager, the same link opened the
submission's workflow. The new-version email's link, the same address
(`SubmissionEmailVariable::getSubmissionUrl()`), was driven on
`stable-3_5_0` on 2026-12-23 and refused the Author
([its note y](U49-publish-schedule-and-versions.md#fn-y)).
Live-probed 2026-12-24 on this version (K4 `foot`, `anon`, `events`): the Author refused
again on the three apps; on OJS and OMP two reviewers with the Reviewer role
alone, one "Anonymous Reviewer/Anonymous Author" and one "Open", landed on
the same `roleBasedAccessDenied` page. Signed out, the link leads to Login.

<a id="fn-a17"></a>
**f-a17** — The paragraph is lib/pkp's `notification.settingsDescription`
(note d). Live-probed 2026-12-15 on OJS, OMP and OPS `main`, two runs
each, on a scratch journal with announcements on and every box at its
default: an announcement posted with its email box ticked sent the
Reader "Ann one …" and left their Tasks window empty with no number on
the bell; {OJS} "Publish Issue" with its box ticked sent "Just published:
Vol. 1 No. 1 (2026): …" and likewise no task; {OJS OMP} a submitted
review sent the assigned Section Editor "Review complete: …" while their
Tasks window held only the statistics task. The monthly statistics run
added the task "This is a kind reminder for you to check your
publication's health through the editorial report." beside "Editorial
activity for November, 2026" ("Preprint Server activity for …" on OPS).
Second round, the boxes changed on the tab and saved (each read on the
same page and after a reload): "Enable…" unticked stopped the
announcement, issue and review-complete emails and the statistics task
and email; a second Reader with "Do not send me an email…" ticked on the
announcement row got neither the email nor a task, while {OJS} the issue
email still reached them, that row untouched; a second Journal Manager
with that box ticked on "Statistics report summary." got the task and no
email. No crash in any run. pkp/pkp-lib#8431 ("Revise unsubscribe
options in user profile notifications form") is open, labelled an
enhancement.

<a id="fn-a18"></a>
**f-a18** — `QueryNotificationManager::getNotificationUrl()` answers
`Repo::submission()->getWorkflowUrlByUserRoles()` with no stage or page, so
the address is `{context}/dashboard/editorial?workflowSubmissionId={id}`
(the Author's `dashboard/mySubmissions?…`), and the workflow picks its
first page itself: `getInitialSelectionItemKey()` in
`useWorkflowNavigationConfigOJS.js`, `…OMP.js` and `…OPS.js`: the current
round in review, "Title & Abstract" in Production once the submission is no
longer queued, otherwise the active stage's entry; on OPS My Submissions
always gets the publication's "Title & Abstract". Where the workflow lands
was seen on `stable-3_5_0` on 2026-12-23 (*Workflow screen & stage access*
Rule 11, notes v3 and v5). The tasks
themselves were live-probed 2026-12-24 on this version, each kind of person,
stage and state in note td6 (K1 `land`).

<a id="fn-a19"></a>
**f-a19** — `query/Repository::addQuery()`, which
`addCommentsForEditorsQuery()` calls on submit, ignores that
`createNotification()` made nothing for a type in `blocked_notification`,
and checks `BLOCKED_EMAIL_NOTIFICATION_KEY` alone before it mails.
Live-probed 2026-12-23 on OJS, OMP and OPS, two runs each (the kept script
`shared/playwright/checks/U21/I1-1223/i1.js`, `PART=box`), with three
Section Editors (OMP Series Editors, OPS Moderators) on the Author's
draft: at the defaults, the task and the email; "Enable…" unticked, no
task and the email; "Do not send me an email…" ticked, the task and no
email. Subject "Comments for the Editor", OMP "Cover Note to Editor", OPS
"Comments for the Moderator", From the Author, the body the comments
alone, no unsubscribe wording. Control, a discussion a manager opened in
the panel: the task and the email with its footer; neither; the task
alone. The "Editor Recommendation" letter, OJS and OMP, same runs: all
three deciding editors got it, without unsubscribe wording, and all but
the one with "Enable…" unticked got the task (Rule 6's closing list).
The same on `stable-3_5_0` on 2026-12-22: with "Enable…" unticked the
comments and the recommendation arrived without a row; with the email box
ticked the comments gave the row alone (*Discussions* note td31).
Live-probed 2026-12-24 on this version (K2 `subm`, `comment`; K3 `auto`): the same on the
three apps.

<a id="fn-a20"></a>
**f-a20** — `SubEditorsDAO::assignEditors()` creates the
`NOTIFICATION_TYPE_SUBMISSION_SUBMITTED` record without looking at what
`createNotification()` returns, then mails `EditorAssigned` to the
Submission stage's manager-level and sub-editor assignments, skipping only
those with the type in `BLOCKED_EMAIL_NOTIFICATION_KEY`. That "Do not send
me an email…" stops it for an editor on the draft: *Submission wizard*,
Side effects. Live-probed 2026-12-24 on this version, OJS and OMP, two runs each (K2
`subm`): of three Section (Series) Editors ticked under "Editorial
Assignments", the one at the defaults and the one with "Enable…" unticked and
saved both got the email, the one with "Do not send me an email…" ticked did
not; none got a task. An editor already on the draft gets it too, whatever
their "Discussion added." boxes.

<a id="fn-a21"></a>
**f-a21** — Live-probed 2026-12-24 on this version, OJS, OMP and OPS, two runs each (K4
`closed`): with the box ticked and saved on Site Access Options, a
discussion email's link opened signed out landed on
`{context}/login?source=…%2Fnotification%2Funsubscribe…` with "Login" as its
heading; signing in there as the addressee led on to the Unsubscribe page. A
manager already signed in got the page at once, naming the addressee.

<a id="fn-a22"></a>
**f-a22** — Live-probed 2026-12-24 on this version, OJS, OMP and OPS, two runs each (K3
`disc`), at 1280 px: with subjects of 199, 200, 201 and 250 characters the
row's text in the page held the message to its cut (note td12), the
screenshot only its first 55 to 80 characters. With a subject of 20
characters the whole sentence fitted two lines. The height is limited by the
style of `.task .message` in lib/pkp's
`styles/controllers/grid/notifications.less`.

<a id="fn-a23"></a>
**f-a23** — `NotificationSubscriptionSettingsDAO::getSubscribedUserIds()`
leaves out every user with a matching blocked row and does not look at the
row's `context_id`. `PKPAnnouncementController::notifyUsers()`,
`IssueGridHandler::publishIssue()`, OJS's `OpenAccessNotification` and
`StatisticsReport` draw their recipients from it.
Live-probed 2026-12-24 on this version, two runs on each app (K2 `cross`, `reg`): accounts
with the same role in journals A and B; an announcement and a statistics run
of B reached them all first. Boxes were then changed in A alone. Announcement
row, the email box ticked (one person) or "Enable…" unticked (another): no
announcement email from B. {OJS} Issue row, the email box ticked: no issue
email from B, while people who had changed only the announcement row got it.
Statistics row, the email box ticked: from B the task and no email. B's tab
read ticked and unticked on each of these rows. Registering with A's
"Yes, I would like to be notified…" unticked: note h. The "needs an editor"
row, "Enable…" unticked in A: B's task still came.
{OJS} Open-access row, live-probed 2026-12-31 on this version, two runs
(`lines/stable-3_5_0/shared/playwright/checks/U51-stable-3_5_0/K4/k4.js`,
part `openaccess`): "Enable…" unticked in A (one person) or the email box
ticked there (another): no "Free to read" email from B, whose tab still
showed the row on, while B's other users got theirs.
Read from the code, not driven: "Enable…" on the issue row reaches the other
journals too; the discussion, submission
and review rows are checked for the journal of the event.
pkp/pkp-lib#12769 (open). Issue report: [pkp-e2e#1239](https://github.com/pkp/e2e/issues/1239) ([docs/issues/pkp-lib-12769-notification-opt-out-silences-other-journals.md](../../../../docs/issues/pkp-lib-12769-notification-opt-out-silences-other-journals.md)).

<a id="fn-a24"></a>
**f-a24** — Live-probed 2026-12-24 on this version, OJS, OMP and OPS, two runs each (K4
`page`): the link with the last of the code's three dot-separated parts cut
off, `id` intact, answered 500 with an empty body; server log: "PHP Fatal
error: Uncaught UnexpectedValueException: Wrong number of segments in
lib/pkp/classes/core/PKPJwt.php:61". pkp/pkp-lib#12955 (open). Issue report:
[pkp-e2e#1204](https://github.com/pkp/e2e/issues/1204)
([docs/issues/pkp-lib-12955-unsubscribe-link-mangled-code-server-error.md](../../../../docs/issues/pkp-lib-12955-unsubscribe-link-mangled-code-server-error.md)).

<a id="fn-ops1"></a>
**f-ops1** — OPS's `NotificationSettingsForm` and `NotificationManager` do not
override the categories or the map (chain check); OPS has no reviewer group
(seed-facts) and no review stage, and `EditorialReminder` is not scheduled on
OPS (*Submissions dashboard* note n; `ops/classes/scheduler/Scheduler.php`). The
"has been submitted" row: `SubEditorsDAO::assignEditors()` mails only the
assignments of the Submission stage, which OPS does not have (*Submission
wizard* note fn-ops10). Live-probed 2026-09-04: both rows on
the OPS tab for `manager.maya`, `admin` and a scratch Author, and both
boxes on the OPS Unsubscribe page.

<a id="fn-ops2"></a>
**f-ops2** — `ops/locale/en/locale.po` `notification.type.submissionSubmitted`:
`"A new preprint , \"{$title}\", has been submitted."`. Live-probed
2026-09-03 and 2026-09-04 on the OPS tab (every role driven) and on the OPS
Unsubscribe page; the second comma sits outside the quotes, unlike the OJS
and OMP rows.
Issue report: [pkp-e2e#851](https://github.com/pkp/e2e/issues/851) ([docs/issues/U05-OPS2-preprint-submitted-row-space-before-comma.md](../../../../docs/issues/U05-OPS2-preprint-submitted-row-space-before-comma.md)).

<a id="fn-ops3"></a>
**f-ops3** — `TaskNotificationsGridHandler` `markRead` with `redirect=1`
answers a redirect to `PKPNotificationManager::getNotificationUrl()`, which
for a submission notification builds
`{context}/dashboard/editorial?workflowSubmissionId=<id>` on every app; on
OPS that address answers
`user/authorizationDenied?message=user.authorization.workflowStageRequired`
(the message of `WorkflowStageRequiredPolicy`: no stage in the address), a
front-end page whose body is `user.authorization.workflowStageRequired`
"A workflow stage was not specified.". Which OPS handler applies that
policy to the dashboard address was not traced. Live-probed 2026-09-04 on
OPS with the needs-editor task,
pressing the sentence and the title alike; `dateRead` was set (no badge
afterwards, the row read). OJS and OMP land on
`dashboard/editorial?workflowSubmissionId=<id>…` with the workflow panel
open. The discussion and new-version tasks do not lead there (notes a,
f-a18). Seen on `stable-3_5_0` on 2026-12-23: the manager's task opened "A
workflow stage was not specified." (the kept script
`lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K1/k1.js`,
`PART=links`).
Issue report: [pkp-e2e#847](https://github.com/pkp/e2e/issues/847) ([docs/issues/U05-OPS3-ops-task-link-workflow-stage-not-specified.md](../../../../docs/issues/U05-OPS3-ops-task-link-workflow-stage-not-specified.md)).
Live-probed 2026-10-20 on OPS, two runs: the needs-editor email's
subject reads "A new submission needs an editor to be assigned:
"{title}"", and its link `…/dashboard/editorial?workflowSubmissionId=<id>`
opened as the Preprint Server Manager lands on the workflow over the
submissions list (`workflowMenuKey=workflow_5`).

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-24 on this version (K1 `menu`; Purpose): at the header's
right stand "Help", the bell and the initials; the initials' menu holds the
username, "Edit Profile" (`user/profile`, heading "Profile", the bell there
too) and "Logout". The public pages list "Dashboard", "View Profile" and
"Logout" under the name, "Administration" too for the Site Administrator. A
Reader who types the Dashboard's address lands on the journal's home page, so
a Reader's editorial page is the Profile page.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-24 on this version (I1215 `tab`; K2 `site`; Fields):
the four groups and their rows word for word and in order, ten on OJS, eight
on OMP and OPS, the same for a Journal Manager, a Section Editor, an Author, a
Reader, an assistant, {OJS OMP} a Reviewer, {OJS} a Subscription Manager, a
user with no role in the journal and the Site Administrator. "Submission
Events" has four rows and none names a published version. The statistics row
was missing on the site-level tab and in a journal whose statistics email is
off.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-24 on this version (K4 `page`; Fields, "The Unsubscribe
page"): ten boxes on OJS, eight on OMP and OPS, in the order given, every one
ticked, also after boxes had been changed on the tab; "New announcement." on
OMP; the submission box on OPS with the stray space of OPS2.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-24 on this version (K3 `needs`, `disc`, `revise`; Rule 1).
The "needs an editor" rows, read in two managers' windows after each press,
an untouched submission's row as the control: "Assign" of a Section Editor
(OMP Series Editor, OPS Moderator), of a Journal or Press Editor and of a
Guest Editor (OJS) took them away; "Assign" of a Funding Coordinator (OPS: a
second Author) left them, unless a Section Editor was already there; the
Section Editor removed again did not bring them back; "Decline Submission"
left them; the declined submission's deletion took them away. A discussion's
rows: an edit that unticked the editor took the row off that editor's list
alone, the deletion took every row, and another discussion's rows stayed.
Three replies: each of the others held one reply row, the latest, the writer
none. {OJS OMP} After an upload "Revision required." (OMP "Revisions to
consider in External Review.") was gone and "Resubmit for review." was not.
Code: note a.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-24 on this version (K1 `window`; Rule 2b): in one window
the "needs an editor", discussion, reply and new-version rows had the
submission's title under the sentence and the statistics row none; unread 700,
read 400. The initials stood between sentence and title for an account with
roles in two journals (a manager in both; a manager in one and a Reader in the
other), under the sentence of the statistics row too, and not for an account
in one journal. 26 rows: the pager as quoted, page 2 "26 - 26 of 26 items".

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-24 on this version (K1 `land`; Rule 2c, A18). {OJS OMP}
As the Author, a Section (Series) Editor and an Editor, with discussions of
Submission, Review, Copyediting and Production: the current stage's page, a
discussion of that stage listed and one of an earlier stage not; published or
scheduled from Production, "Publication: Title & Abstract", no list;
published or scheduled from Copyediting, "Workflow: Copyediting". {OPS} The
Author: "Preprint: Title & Abstract", unposted, scheduled and posted alike.
The Moderator: "Workflow: Production" with the discussion while unposted,
"Preprint: Title & Abstract" once scheduled or posted. The Preprint Server
Manager, with a reply's task: the same, scheduled not driven. A reply's task
lands like the first message's. The Author found the discussion under
"Submission" (OJS, OMP) and under "Discussions", the "Preprint" group's last
entry (OPS).

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-24 on this version (K1 `land`; Rule 2c, the new-version
task): published from Production, "Publication: Title & Abstract" (OPS
"Preprint: Title & Abstract") reading "Status: Unpublished" and "Version: 2";
{OJS OMP} published from Copyediting, "Workflow: Copyediting". The Author's
over My Submissions, the Section Editor's and the Editor's over the editorial
list.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-24 on this version (K2 `disc`, `ann`, `review`; I1215
`effects`; Rule 5a): five participants of one discussion, each with other
boxes, and three people assigned with a message. "Enable…" unticked under
"Discussion added.": nothing of a discussion, a "Notify" or an "Assign", a
reply's task and email as before. Unticked under "Discussion activity.":
nothing of a reply, the rest as before. The announcement, {OJS} issue,
{OJS OMP} review and statistics emails stopped with "Enable…" unticked, a
control person getting each. After the re-tick nothing missed appeared, and
the next event brought task and email.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-24 on this version (K2 `disc`, `subm`, `ann`; Rule 5b): with
"Do not send me an email…" ticked a discussion and a reply gave the task
alone, a "Notify" and an "Assign" message the task and the email; the
announcement and {OJS} issue emails stopped. An announcement posted with its
email box unticked emailed nobody.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-24 on this version (K3 `auto`, `roles`; K2 `subm`; Rule 6,
A17, OPS1). An editor ticked under a section (OMP a series), and {OJS OMP}
another under a category: listed under Participants, {OJS OMP} emailed
without a task or a number on the bell, {OPS} told nothing; the managers got
neither task nor email. {OJS OMP} The Section Editor and the Editor already
on that draft got the same email, a Funding Coordinator on it did not. Nobody
ticked, the same people on the draft: {OJS OMP} the Section Editor and the
Editor got "You have been assigned as an editor…", and the managers and that
Editor the "needs an editor" task and email; {OPS} the managers alone were
told. Nobody ticked and nobody on the draft: the manager-level accounts and
`admin`, no other role.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-24 on this version (K3 `auto`; K2 `subm`; Rule 6, A8, A20).
{OJS OMP} Subject "You have been assigned as an editor on a submission to
{journal name}", From the site's contact, last line "This is an automated
message from {journal name}", no link, no `List-Unsubscribe` headers. It
reached the editor at the defaults and the one with "Enable…" unticked, not
the one with "Do not send me an email…" ticked. The email of the wizard's
comments ends with the comments and has no such headers.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-24 on this version (K3 `disc`, `own`, `auto`, `needs`;
Rule 6, "Discussion added."): only the people ticked got the row and the
email, never the opener, wherever their own box stood; an edit told the person
it added and nobody else; "Notify" and "Assign" told the person written to.
Messages of 197 and 198 characters stood whole in the row, those of 199, 200
and 300 as their first 199 and "..."; subjects of 20, 199 and 200 whole, of
201 and 250 as their first 200 and "..."; the emails held every message whole.
In an edit that ticked the editor's own box, the first of the ticked ones,
the editor got the row and the email; a manager whose own box came last got
neither. The wizard's comments: everybody assigned got the row and the email,
the submitting Author and a Funding Coordinator included, the managers not.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-24 on this version (K3 `disc`; Rule 6, "Discussion
activity."): three replies among three people: after each the others held one
row, naming that reply, and the writer none; the email "Re: {subject}", From
the writer, the whole reply, the "Reply to this comment…" sentence. A reply of
199 characters was cut as a message is (td12).

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-24 on this version (K3 `publish`; K4 `events`; Rules 6,
7a): a version made by a manager who was not assigned gave the task and the
email to everybody assigned (the Author, the Section Editor, {OJS OMP} the
Editor and the Layout Editor) and to nobody else; footer "Unsubscribe from
emails sent by {journal name}.". After the Author's "Unsubscribe" with every
box ticked, and with every "Enable…" of the Section Editor unticked, the next
version gave both the task and the email again.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-24 on this version, OPS (K3 `posted`, `publish`; Rule 6):
with every email box of the Author ticked, "Preprint Posted Acknowledgement"
(version 1) and "New Version Posted Acknowledgement" (version 2) reached the
Author and a second contributor without an account; at "Do not send an email."
neither did, while the new-version email still came. A "Post" that left the
preprint at "Status: Scheduled" sent "Preprint Posted Acknowledgement" too.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-24 on this version, OJS and OMP (K3 `recommend`; Rule 6):
four deciding editors each got the letter "Editor Recommendation"; the one
with "Enable…" unticked under "Discussion added." got no task, the one with
the email box ticked got both. The letter ended with the sender's name, with
no Unsubscribe link and no `List-Unsubscribe` headers.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-24 on this version (K3 `publish`; Rule 6): version 1
published (OPS posted), another submission scheduled, version 2 published: no
new task for the Author, the Section Editor, {OJS OMP} the Editor or the
managers, and {OJS OMP} no email to anybody. Control: the new version's row
(td14).

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-24 on this version (K4 `foot`; Rule 7a): a first message, a
reply, a "Notify" and an "Assign" message, each on a submission with one
author and with two, ended with the sentence as quoted, "Author" and "Author
et al."; the wizard's comments had no dash, no footer and no headers. The
"#{number} {authors}" link opened the workflow for the Journal Manager and
the Section Editor, the refusal for the Author, and Login signed out.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-24 on this version (K4 `dead`; Rules 7b, 8a, A7): the first
message's link opened the Unsubscribe page after three replies, the person's
own included, and "404 Not Found" after an edit that unticked the person or
the discussion's deletion. A reply's link opened the page until the next
reply, and "404 Not Found" after a later reply, the person's own reply or the
deletion. An untick left the other participants' links working; so did "Mark
Read", and another participant's "Delete" of their own row.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| The bell and its badge (editorial header) | `TopNavActions.vue` → legacy modal "Tasks" | AFFW-698 · AFFU-111 (rider on *Navigation menus & site chrome*'s header) |
| Tasks panel content | `page.PageHandler` `tasks` → `grid.notifications.TaskNotificationsGridHandler` `fetchGrid` | AFFW-698..700 · AFFU-111..116 · GRID-039..040 |
| Task row actions | `markNew`, `markRead` (+ `redirect`), `deleteNotifications` on the grid handler | AFFU-113..115 |
| Reader-side unread count | `frontend/components/navigationMenus/dashboardMenuItem.tpl` `.task_count` | AFFR-009 |
| Toast fetch | `{context}/notification/fetchNotification` (JS-only; `notificationOptions.tpl` config) | ROUTE-020 · AFFU-117 · NOTIF-001..007 |
| Notifications tab boxes | Profile → "Notifications" → `saveNotificationSettings` | AFFU-093..095 (tab shell AFFU-058: *User profile*) |
| Unsubscribe page | `{context}/notification/unsubscribe?validate=…&id=…` (GET form, POST result) | ROUTE-020 · AFFU-118..121 |
| Config, no screen | `config.inc.php` `[security] api_key_secret` · `[interface] items_per_page` | — |

## Reference — code anchors

- `lib/pkp/classes/notification/Notification.php` (levels, types, `getUnreadNotificationsCount()`) · `PKPNotificationOperationManager.php` (`createNotification`, `createTrivialNotification`, unsubscribe token and URL) · `PKPNotificationManager.php` (`getNotificationSettingsMap`, messages, URLs, delegates) · `NotificationSubscriptionSettingsDAO.php` · app `classes/notification/NotificationManager.php` (OJS adds the issue and open-access types)
- `lib/pkp/classes/notification/form/PKPNotificationSettingsForm.php` (+ app subclasses) · `PKPNotificationsUnsubscribeForm.php`
- `lib/pkp/pages/notification/NotificationHandler.php` (`fetchNotification`, `unsubscribe`)
- `lib/pkp/controllers/grid/notifications/NotificationsGridHandler.php` · `TaskNotificationsGridHandler.php` · `NotificationsGridCellProvider.php` · `lib/pkp/controllers/page/PageHandler.php` (`tasks`)
- `lib/pkp/classes/mail/traits/Unsubscribe.php` · `traits/Discussion.php` · `lib/pkp/locale/en/emails.po` (`emails.footer.unsubscribe*`)
- Emitters: `lib/pkp/api/v1/announcements/PKPAnnouncementController.php` · `lib/pkp/jobs/notifications/NewAnnouncementNotifyUsers.php` · `lib/pkp/classes/observers/listeners/AssignEditors.php` · `lib/pkp/classes/context/SubEditorsDAO.php` · `lib/pkp/classes/query/Repository.php` · `lib/pkp/controllers/grid/queries/QueriesGridHandler.php` · `QueryNotesGridHandler.php` · `lib/pkp/controllers/grid/users/stageParticipant/form/PKPStageParticipantNotifyForm.php` · `lib/pkp/classes/decision/types/traits/IsRecommendation.php` · `lib/pkp/api/v1/submissions/PKPSubmissionController.php` (`versionPublication()`) · `lib/pkp/classes/submission/reviewer/form/PKPReviewerReviewStep3Form.php` · `lib/pkp/jobs/email/EditorialReminder.php` · `lib/pkp/classes/task/StatisticsReport.php` · `lib/pkp/jobs/notifications/StatisticsReportMail.php` · OJS `classes/controllers/grid/issues/IssueGridHandler.php`, `jobs/notifications/IssuePublishedNotifyUsers.php`, `classes/tasks/OpenAccessNotification.php`, `jobs/notifications/OpenAccessMailUsers.php`
- `lib/pkp/classes/user/form/RegistrationForm.php` (`emailConsent`)
- `lib/pkp/classes/services/PKPNavigationMenuService.php` (`getDisplayStatus`) · `lib/pkp/classes/template/PKPTemplateManager.php` (`unreadTasksCount`, `unreadNotificationCount`, `hasSystemNotifications`)
- UI: `lib/ui-library/src/components/TopNavActions/TopNavActions.vue` · `components/Container/Page.vue` · `components/Notification/Notification.vue` · `lib/pkp/js/controllers/SiteHandler.js` · `NotificationHandler.js` · `lib/pkp/js/controllers/grid/notifications/NotificationsGridHandler.js`
- Templates: `lib/pkp/templates/user/notificationSettingsForm.tpl` · `notification/unsubscribeNotificationsForm.tpl` · `unsubscribeNotificationsResult.tpl` · `controllers/page/tasks.tpl` · `controllers/grid/tasks/task.tpl` · `controllers/notification/notificationOptions.tpl` · `frontend/components/navigationMenus/dashboardMenuItem.tpl` · `layouts/backend.tpl`
