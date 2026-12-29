---
name: production-stage
status: draft
---

# Production stage {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

The **Production stage** is the last stop of the workflow. On a journal or
press a submission arrives here from Copyediting with its copyedited files,
now listed as production ready files; the editor asks a Layout Editor to
turn them into galleys through the Participants panel's "Assign" form, the
team follows the work in the stage's discussions, and the "Schedule For
Publication" button hands the submission over to publishing. If the
copyedits turn out to need more work, one decision moves the submission
back to Copyediting. On a preprint server the Production stage is the whole
workflow: a preprint sits here from the moment it is submitted, and the
stage carries the server's only editorial decisions, "Decline Submission",
"Revert Decline" and, for a declined preprint, "Delete". <sup>a</sup>
<sup>h</sup>

This spec covers the Production-stage screen itself: which panels, notices
and buttons each role is offered, what the "Production Ready Files" list
holds, and what each decision does to the submission. The galleys a Layout
Editor builds belong to *Galleys* (a press's publication formats to
*Publication formats & proof terms* {OMP}); publishing, scheduling and versions to
*[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*;
the guided wizard behind every decision button to *Editorial decision
recording*; the file list's upload wizard and row windows to *Submission
files*; the Participants panel to *Stage participants*; the discussions
panel to *[Discussions](U37-tasks-and-discussions.md)*. Who may open a
submission's workflow at all is
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access).
<sup>q</sup>

## Actors & permissions

Who may **open** the Production stage at all is the shared workflow gate,
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access): a
Journal Manager, Editor or Production editor (the manager-level roles)
reaches it on every submission, assigned or not, and one who is assigned
to the submission in some other role counts as that role; every other role
reaches it only on submissions they are assigned to, and only when their
role's stage set includes Production. By default that set includes
Production for
Editor, Production editor, Section Editor, Guest Editor, Designer, Indexer,
Layout Editor, Proofreader, Author and Translator, and on a press for
Volume editor and Chapter Author too; an assigned Copyeditor, Marketing and
sales coordinator or Funding coordinator opens the workflow and finds the
"Production" entry showing "You don't currently have access to that stage
of the workflow." and none of the stage's panels. On a preprint server the
set includes
Production for Preprint Server Manager, Moderator and Author; an Editorial
Board Member assigned to a preprint is refused the workflow altogether: the
dialog "Error / The current role does not have access to this operation. /
OK" over the dashboard, which still lists the preprint under "Assigned to
me".
Translator, Volume editor and Chapter Author are author-level roles: the
editorial dashboard refuses them and they open the stage from My
Submissions, in the author view (Rule 12). "Assigned editors" below means
Journal Managers, Editors, Production editors and
Section and Guest Editors listed on this stage's Participants panel;
"deciding editors" and "recommending editors" are the
[glossary's](GLOSSARY.md#roles-and-access). The rows record what each role
is offered **on** the screen once it is open. <sup>a</sup> <sup>b</sup>
<sup>v1</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See the stage's panels** ("Production Ready Files", "Production Discussions", "Participants"; Rule 1) | • Site Administrator (holding a journal role); Journal Manager; Editor; Production editor: every submission<br>• Assigned Section Editor, Guest Editor, Designer, Indexer, Layout Editor, Proofreader: their assigned submissions<br>• Author, and Translator, Volume editor and Chapter Author alike: their own submission, in the author view, which shows "Production Discussions" without the other two panels, on a press with the notice box above it (Rule 12)<br>• On a preprint server: Preprint Server Manager on every preprint and the assigned Moderator, the discussions panel headed "Discussions" and no file list [OPS1](#ops1); the Author has no stage screen at all and finds the discussions under the "Preprint" group (Rule 12) <sup>a</sup> <sup>m</sup> <sup>v1</sup> |
| **See the notice box** ("Assign a user to create galleys using the Assign link in the Participants list." / "Awaiting Galleys." on a journal; "Awaiting approval." on a press; Rule 3) | • On a journal: assigned editors, while the notice's condition holds. A Section Editor whose participation is limited to recommendations reads it like a deciding editor ⚠ [A1](#a1)<br>• On a journal, a Journal Manager, Editor or Production editor who is not assigned to the submission: no notice, although the panels show<br>• On a press: every role that opens the entry, the Author included [OMP1](#omp1)<br>• Designer, Indexer, Layout Editor, Proofreader: never on a journal<br>• On a preprint server: nobody [OPS1](#ops1) <sup>d</sup> <sup>f</sup> <sup>t1</sup> |
| **Add to and manage "Production Ready Files"** ("Upload" above the list; "Edit", "More Information" and "Delete" in a row's menu; "Download All Files" under the list; Rule 4) | • Site Administrator; Journal Manager; Editor; Production editor: every submission<br>• Assigned Section Editor, Guest Editor, Designer, Indexer, Layout Editor, Proofreader: their assigned submissions<br>• Author: never; the list is not shown in the author view (Rule 12) <sup>e</sup> <sup>v5</sup> |
| **Press "Schedule For Publication"** ("Post the preprint" on a preprint server; Rule 6) | • Every role the editorial view admits, while Production is the submission's active stage, whether or not they may publish: it is a shortcut to the publication pages, not a decision; on a preprint server a Moderator, deciding or limited to recommendations, lands on a "Title & Abstract" page that offers no "Post" ([→ publishing is managers-only on screen](U49-publish-schedule-and-versions.md#a2))<br>• A manager who is only the submission's Author sees the button and it does nothing ([→ a manager who is the Author](U24-workflow-screen-and-stage-access.md#author-manager))<br>• Author: never (Rule 12) <sup>k</sup> <sup>v6</sup> |
| **Record "Back To Copyediting"** {OJS OMP} (Rule 7) | • [Deciding editors](GLOSSARY.md#roles-and-access), while Production is the active stage and, on a journal, the submission is not published. A press still offers the button on a published monograph, where recording is refused (Rule 8)<br>• Recommending editors: no decision button and no recommendation control on this stage; "Upload", "Schedule For Publication" and "Assign" are offered like a deciding editor's [A1](#a1)<br>• Designer, Indexer, Layout Editor, Proofreader; Author: never <sup>c</sup> <sup>v4</sup> <sup>v2</sup> <sup>v9</sup> |
| **Record "Decline Submission"** {OPS} (Rule 9) | • Preprint Server Manager, and an assigned Moderator whose participation is not limited to recommendations, while the preprint is queued at Production<br>• A Moderator whose participation is limited to recommendations: the preprint opens with "Post the preprint" alone, no decision button and no recommendation control [A1](#a1) <sup>h</sup> <sup>t9</sup> |
| **Record "Revert Decline"** {OPS} (Rule 10) | • The same deciding roles, while the preprint stands declined <sup>h</sup> |
| **"Delete"** {OPS} (Rule 11) | • Preprint Server Manager (assigned or not) and Site Administrator: only while the preprint stands declined; a Moderator never sees the button <sup>i</sup> <sup>t8</sup> |
| **Assign a participant** ("Assign" on the Participants panel) | • Owned by *Stage participants*. On this stage the "Assign Participant" form offers the roles whose stage set includes Production, never Journal Manager on a journal or press, although that role reaches every stage; a preprint server's form lists its managers too. Its drop-down "Choose a predefined message to use, or fill out the form below." opens blank and lists, on a journal, "Discussion (Production)", "Assign Editor", "Galleys Complete" and "Ready for Production"; on a press "Discussion (Production)", "Assign Editor", "Index Completed", "Index Requested", "Galleys Complete" and "Ready for Production"; on a preprint server "Discussion (Production)" and "Editor Assigned". "Ready for Production" and "Index Requested" are what raise the assignee's task (Side effects) <sup>j</sup> <sup>v10</sup> |
| **Open or answer a discussion** ("Production Discussions"; "Discussions" on a preprint server) | • Owned by *[Discussions](U37-tasks-and-discussions.md)*. The panel is shown to every role that opens the stage, the Author included (Rules 1, 12) <sup>a</sup> |

## Fields & validation

N/A. The Production stage's own surfaces are panels, notices and buttons;
the forms they open belong to the features Purpose names. <sup>q</sup>

## Rules & state

<a id="panels"></a>
1. **What the screen shows.** When a submission at Production is opened at
   that stage, the editorial view begins with the line "Current Submission
   Language: {language}"
   (*[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*,
   Rule 14). Under it stand, top to bottom: the notice box when
   one applies (Rule 3); the **"Production Ready Files"** list, described
   under its heading as "These are the files that will be sent for
   publication"; and the **"Production Discussions"** panel. The
   **"Participants"** panel stands in the right-hand column. The buttons sit
   at the top of that column, above "Participants": "Schedule For
   Publication", highlighted, then
   "Back To Copyediting" (Rules 6–7). A preprint server shows no notice
   and no file list, only the panel headed "Discussions" and "Participants"
   [OPS1](#ops1); its buttons are "Post the preprint", highlighted,
   then "Decline Submission" while the preprint is queued, or "Revert
   Decline" and, for a manager, "Delete" while it stands declined (Rules
   9–11). The header's "Preview" button while the submission sits here is
   [→ the header buttons](U24-workflow-screen-and-stage-access.md#stage-label).
   <sup>a</sup> <sup>m</sup> <sup>v2</sup>
<a id="arrival"></a>
2. **How a submission arrives.** A submission reaches Production through
   "Send To Production" on the Copyediting stage
   ([→ Send To Production](U32-copyediting-stage.md#send-to-production)):
   the files ticked on that decision's "Select Files" page appear in
   "Production Ready Files" (Rule 4), each as a new row of its own. The
   stage bubble under the title reads "Production", and no status box is
   shown while the submission is active here and unpublished
   ([→ the status box](U24-workflow-screen-and-stage-access.md#status-box));
   on a journal the notice box of Rule 3 takes that slot. A preprint is at
   Production from the moment its author submits it, with the bubble
   "Production" and the workflow menu listing "Production" alone. <sup>g</sup>
   <sup>h</sup> <sup>t2</sup>
<a id="notices"></a>
3. **The notice box.** Above the file list, the box is a framed notice
   with a heading, "Notification" on a journal, and one paragraph. What
   it says differs by application:
   <sup>d</sup> <sup>f</sup>
   - 3a. **{OJS} "Assign a user to create galleys using the Assign link in
     the Participants list."** for an assigned editor (Actors), while no
     discussion exists on this stage and the newest version has no galley.
     The notice is the editor's own: a Journal Manager who is not assigned
     to the submission sees the panels with no notice.
   - 3b. **{OJS} "Awaiting Galleys."** once a discussion exists on this
     stage (the "Assign" form's message opens one, whichever predefined
     message was chosen) and the newest version still has no galley. The
     notice follows the discussion, not the assignment: a Layout Editor
     assigned with the message left empty leaves 3a standing, and a
     discussion opened with no Layout Editor assigned flips it to 3b
     ⚠ [OJS1](#ojs1). Deleting the stage's last discussion brings 3a back.
     <sup>v3</sup>
   - 3c. **{OJS} No notice** once the newest version has at least one
     galley (galleys are added on the publication's "Galleys" page, *Galleys*),
     or once the submission has left the stage (Rule 7). Deleting the last
     galley brings the notice back. Publishing clears nothing: a published
     article whose version has no galley keeps telling its assigned editor
     to assign a user to create galleys, after "Unpublish" too
     ⚠ [OJS2](#ojs2). After a discussion is added or deleted in the panel,
     or a galley is added or removed, the box changes when the workflow is
     next opened; the "Assign" form's message changes it on the same page.
     <sup>t1</sup> <sup>v3</sup>
   - 3d. **{OMP} "Awaiting approval."** with the paragraph "The monograph
     will not be listed in the catalog until it has been published. To add
     this book to the catalog, click on the Publication tab.", shown to
     every role (Actors) from the monograph's arrival at Production until
     it is first scheduled or published, never before (Rules 7b, 12); from
     then on the box reads "Catalog Management" with "The monograph has been
     approved. Please visit Marketing and Publication to manage its catalog
     details, using the links just above.", and it stays so after "Unschedule"
     or "Unpublish", although the monograph is neither scheduled nor published
     any more ⚠ [OMP2](#omp2). A press has no galley notices [OMP1](#omp1).
     <sup>t3</sup>
   - 3e. **{OPS} No notice box ever** [OPS1](#ops1). <sup>m</sup>
<a id="production-ready-files"></a>
4. **"Production Ready Files".** The list holds the files the Layout Editor
   works from. Each row shows the file's number ("No"), "File Name", "Date
   uploaded" and "Type", and, for the roles Actors names, a row menu ("More
   Actions") offering "Edit", "More Information" and
   "Delete"; "Delete" asks "Are you sure you wish to delete this item? This
   action cannot be undone." in a "Delete" dialog with "OK" and "Cancel".
   The file name is a link that downloads the file. "Upload" above the list
   opens the upload wizard directly, titled "Upload a Production Ready
   File", with the steps "1. Upload File", "2. Review Details" and "3.
   Confirm", finished with "Complete"; the finished upload joins the list
   at once. Unlike the Copyediting lists there is no "Upload/Select Files"
   window here: a file from an earlier stage reaches this list only through
   "Send To Production" (Rule 2). While the list holds at least one file, a
   "Download All Files" button under it downloads them together as one zip
   file. Adding or deleting a file here changes no notice (Rule 3).
   <sup>e</sup> <sup>t4</sup> <sup>v5</sup>
5. **Discussions and participants on this stage.** "Production
   Discussions" ("Discussions" on a preprint server) and "Participants" are
   the stage's instances of the shared
   discussions and participants panels and work as their own features
   describe (*[Discussions](U37-tasks-and-discussions.md)*, *Stage
   participants*). What is this
   stage's: the discussions panel is shown in both views (Rule 12); the
   "Assign" form offers the roles and the predefined messages Actors names;
   and a discussion opened here drives the journal's notice box (Rule 3b).
   <sup>a</sup> <sup>j</sup> <sup>q</sup>
<a id="schedule"></a>
6. **The "Schedule For Publication" button.** It records no decision. It
   opens the "Title & Abstract" page under the workflow's
   "Publication" group ("Preprint" on a preprint server), where the real
   publish control is offered to the roles that may publish and nothing is
   offered to the others. The page shows the newest version, or the version
   last chosen under "All Versions" since the workflow was opened. The
   button reads "Post the preprint" on a preprint server. It is shown to
   every role in the editorial view while Production is the submission's
   active stage, and only then: the "Production" entry of a submission that
   has not reached the stage, or was sent back from it, has no such button
   (Rule 7b). While Production is the active stage the button takes no
   account of the submission's status. It stays while the newest version is
   scheduled and once it is published or posted, and then opens a page with
   nothing left to schedule ⚠ [A5](#a5); and it is still offered while a
   preprint stands declined ⚠ [OPS3](#ops3). <sup>k</sup> <sup>v6</sup>

   Who is offered the publish control on that page is
   *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*'s.
   <sup>q</sup>
<a id="move-to-copyediting"></a>
7. **"Back To Copyediting"** {OJS OMP}. Pressing it opens the decision
   wizard with the "Notify Authors" page alone, an email to the
   submission's authors that can be skipped. Recording the decision closes
   the wizard on "Sent Back to Copyediting" with "The submission, {title},
   was sent back to the copyediting stage. The author has been notified,
   unless you chose to skip that email." <sup>g</sup> <sup>v7</sup>
   - 7a. **Where it lands.** The submission goes back to the Copyediting
     stage: the bubble reads "Copyediting", and the Copyediting entry shows
     "Draft Files" and "Copyedited Files" with the files they held before,
     with "Send To Production" and "Cancel Copyediting" offered again. No
     "Assign a copyeditor…" notice is raised by the return ⚠ [A3](#a3). A
     submission that was scheduled goes back too and stays "Scheduled"
     ([→ a scheduled submission](U24-workflow-screen-and-stage-access.md#done)).
     <sup>v7</sup>

     The Copyediting entry's panels are
     [→ the Copyediting panels](U32-copyediting-stage.md#panels). <sup>q</sup>
   - 7b. **The files.** The production ready files are kept but hidden:
     until the submission is sent to production again, its "Production"
     entry shows, under the language line, "The Production stage has not
     yet been initiated." and, in the right-hand column, the "Participants"
     panel, with its "Assign" for the editors who may assign. The file list,
     the discussions panel and both buttons are gone. The next "Send To
     Production" brings the list back with the earlier files, and the files
     ticked on its "Select Files" page join them as new rows. <sup>v8</sup>
<a id="published"></a>
8. **After publishing.** A submission published from Production stays at
   Production
   ([→ a published submission keeps its stage](U24-workflow-screen-and-stage-access.md#done)).
   Its "Production" entry shows the status box "Submission published." above
   the stage's panels, and the buttons are:
   - 8a. **{OJS}** "Schedule For Publication" alone [A5](#a5); no "Back To
     Copyediting". Between the status box and the file list stands the
     galley notice while the version has no galley [OJS2](#ojs2).
   - 8b. **{OMP}** "Schedule For Publication" [A5](#a5) and, for a deciding
     editor, "Back To Copyediting". Recording that decision is refused at
     its last step with an "Error" dialog: "You can not record a decision or
     recommend a decision for this submission because it has already been
     published." Between the status box and the file list stands the
     "Catalog Management" box (Rule 3d).
   - 8c. **{OPS}** "Post the preprint" alone [A5](#a5): neither "Decline
     Submission" nor "Revert Decline".

   "Unpublish" ("Unpost") takes the status box away and brings back the
   buttons of Rule 1. A submission published while still in Copyediting
   never reached this stage: its "Production" entry shows "The Production
   stage has not yet been initiated." and no button, as in Rule 7b.
   <sup>c</sup> <sup>v9</sup>
<a id="decline"></a>
9. **"Decline Submission"** {OPS}. Pressing it opens the decision wizard
   with the "Notify Authors" page alone. Recording the decision closes it
   on "Submission Declined" with "The submission, {title}, has been declined
   and sent to the archives. All notifications have been sent, except any
   you chose to skip." The preprint stays on Production: the bubble reads
   "Declined", the preprint lists under the dashboard's "Declined" view
   (*[Submissions dashboard](U23-submissions-dashboard.md)*), and the
   buttons flip to "Revert Decline" and, for a manager, "Delete" (Rules
   10–11), with "Post the preprint" still beside them [OPS3](#ops3). A
   declined preprint's workflow opens on its "Title & Abstract" page, not
   on the stage that holds the buttons
   ([→ where the screen lands](U24-workflow-screen-and-stage-access.md#initial-selection)),
   so the reader selects "Production" to reach them. <sup>h</sup> <sup>t7</sup>
<a id="revert-decline"></a>
10. **"Revert Decline"** {OPS}. Pressing it opens the wizard with the
    "Notify Authors" page alone. Recording the decision closes it on
    "Submission Reactivated" with "The submission, {title}, is now active in
    the submission stage. The author has been notified, unless you chose to
    skip that email.", although a preprint server has no Submission stage
    ⚠ [OPS2](#ops2). The bubble reads "Production" again, the preprint
    leaves the "Declined" view, and the buttons of Rule 1 return. <sup>h</sup>
<a id="delete"></a>
11. **"Delete"** {OPS}. While the preprint stands declined, a Preprint
    Server Manager or Site Administrator also sees a "Delete" button
    (Actors). The dialog and what confirming does are
    [→ the Delete dialog](U24-workflow-screen-and-stage-access.md#delete-dialog).
    <sup>i</sup> <sup>t8</sup>
<a id="author-view"></a>
12. **The author's view.** An Author opening their own submission at
    Production on a journal sees the line "Current Submission Language:
    {language}" and the "Production Discussions" panel, and nothing else:
    no file list, no "Participants" panel, no notice box
    and no button. On a press the notice box of Rule 3d stands above the
    panel [OMP1](#omp1). Before the submission reaches Production the same
    entry shows the language line and the box "The Production stage has not
    yet been initiated." alone. On a preprint server the author's side menu
    has no
    "Workflow" group at all: the view opens on the newest version's "Title &
    Abstract" page, and the stage's discussions are the last page of the
    "Preprint" group, "Discussions", which shows the same
    panel with its "Add discussion" link. Once the preprint is declined
    (Rule 9) it
    leaves the author's "Active submissions" list; opened by its address,
    the same pages show under the bubble "Declined", with "Status:
    Unposted" on "Title & Abstract" and no word of the decision, which
    reaches the author by email alone (Side effects). <sup>l</sup> <sup>v11</sup>

    That box is [→ the status box](U24-workflow-screen-and-stage-access.md#status-box);
    the author's entry route (View on My Submissions) and the view that
    lists a declined preprint are *[My Submissions](U22-my-submissions.md)*'s.
    <sup>q</sup>

## Side effects

- **On "Send To Production"** (the arrival, Rule 2): on a journal the
  assigned editors read the galley notice (Rule 3a) and their Copyediting
  notice is gone. <sup>d</sup>

  The decision's own email and log line are
  *[Copyediting stage](U32-copyediting-stage.md#send-to-production)*'s.
  <sup>q</sup>
- **On "Back To Copyediting"** {OJS OMP}. The authors receive the email
  "Your submission has been sent back to copyediting" unless the editor
  skipped it on the "Notify Authors" page; the Activity Log gains "{editor}
  sent this submission back to the copyediting stage.", under the name of
  whoever pressed the button, and "An email has been sent: Your submission
  has been sent back to copyediting" unless the email was skipped (Rule 7).
  <sup>g</sup> <sup>o</sup> <sup>v12</sup>

  The wizard's own mechanics are *Editorial decision recording*'s.
  <sup>q</sup>
- **On "Decline Submission"** {OPS}. The authors receive the email "Your
  submission has been declined" unless skipped; the Activity Log gains
  "{editor} declined this submission." (Rule 9). <sup>h</sup> <sup>o</sup>
- **On "Revert Decline"** {OPS}. The authors receive the email "We have
  reversed the decision to decline your submission" unless skipped; the
  Activity Log gains "{editor} reversed the decision to decline this
  submission." (Rule 10). <sup>h</sup> <sup>o</sup>
- **On "Delete"** {OPS}. Nothing is emailed; the submission and its records
  are gone ([→ the Delete dialog](U24-workflow-screen-and-stage-access.md#delete-dialog)).
  <sup>i</sup>
- **On assigning a participant with the "Ready for Production" message.**
  The assignee receives an email from the assigning editor with the subject
  "Submission {id} is ready for production at {the journal's initials}",
  ending with "Reply to this comment at #{id} {authors' family names}",
  whose link opens the submission's workflow, and a link to unsubscribe from
  the journal's emails; and two rows in the header's Tasks panel: "{editor}
  started a discussion: {the email's subject}: …" and the task "You have
  been asked to review layouts for "{title}"." The task is not cleared by
  any later action: a "Galleys Complete" message sent from the Participants
  panel is emailed and logged and clears nothing, a galley added or the
  article published clears nothing, and the assignee removes the task with
  the panel's "Delete" ⚠ [A2](#a2). The message also opens the discussion
  that flips the journal's notice box (Rule 3b); it carries the email's
  subject as its name and is listed in the stage's panel once the page is
  loaded again
  ([→ discussions that other screens open](U37-tasks-and-discussions.md#other-sources)).
  <sup>j</sup> <sup>v13</sup>
  - On a press "Index Requested" works the same way: the email "Request
    Index" and the task "You have been asked to create an index for
    "{title}".", with "Index Completed" (the email "Index Galleys
    Complete") as its silent counterpart. <sup>j</sup> <sup>v14</sup>
  - A participant assigned with the message left empty receives no email
    and no Tasks row. <sup>j</sup> <sup>v13</sup>

  The Tasks panel is
  *[Notifications center](U05-notifications-center-and-email-preferences.md)*'s.
  <sup>q</sup>
- **On a discussion opened or deleted in the panel, or a galley added or
  removed** {OJS}: the assigned editors' notice box changes to match when
  the workflow is next opened; the "Assign" form's message changes it on the
  same page (Rule 3c). <sup>d</sup> <sup>v3</sup>
- **On scheduling or publishing a monograph** {OMP}: the notice box flips
  from "Awaiting approval." to "Catalog Management" (Rule 3d).
  Unscheduling or unpublishing does not flip it back [OMP2](#omp2).
  <sup>f</sup>

  The publishing itself is
  *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*'s.
  <sup>q</sup>

## Settings that modify behavior

- **"Stage Assignment"** (Settings › Users & Roles › Roles: the stage tick
  boxes of a role's "Edit" form, or one click on the same box in the list's
  "Production" column, which saves at once with the message "{role} role
  assigned to Production stage." or "{role} role unassigned from Production
  stage."). The boxes of the manager-level roles are greyed in the list and
  cannot be changed, since those roles reach every stage. The install
  default gives Production to Editor,
  Production editor, Section Editor, Guest Editor, Designer, Indexer,
  Layout Editor, Proofreader, Author and Translator, and on a press to
  Volume editor and Chapter Author too; Copyeditor, Marketing and sales
  coordinator, Funding coordinator, Reviewer (a press's Internal Reviewer
  and External Reviewer), Reader, Editorial Board Member and a journal's
  Subscription Manager have it unticked. On a preprint server Preprint
  Server Manager, Moderator and Author hold it and Reader and Editorial
  Board Member do not. With Production ticked, an assigned member of the
  role reaches the stage's panels (Actors) and the role is offered in this
  stage's "Assign" form; unticked, an assigned member reads "You don't
  currently have access to that stage of the workflow." here
  ([→ stage gate](U24-workflow-screen-and-stage-access.md#stage-gate)) and
  the role is not offered. <sup>b</sup> <sup>v15</sup>

  The form and the list are *Roles configuration*'s. <sup>q</sup>
- **The email templates** "Submission Sent Back to Copyediting" (a journal or
  press), "Submission Declined" and "Reinstate Submission Declined Without
  Review" (a preprint server) (Settings › Workflow › "Emails" › "Add and
  edit templates"; *Emails management*). The install defaults carry the
  subjects Side effects quotes; an edited subject or body is what the
  "Notify Authors" page prefills. <sup>p</sup> <sup>v16</sup>
- **The predefined messages** of the "Assign" form are email templates too,
  kept under the "Discussion (Production)" email on the same page
  (*[Discussions](U37-tasks-and-discussions.md)*, its settings). The install
  defaults are the lists Actors gives. A template's body is what the form's
  "Message" prefills; its subject is the subject of the assignee's email and
  the name of the discussion (Side effects). <sup>p</sup> <sup>v17</sup>
- **The app's workflow stages** are fixed per application, not a setting: a
  preprint server ships a single-stage workflow, so its workflow menu lists
  "Production" alone, a preprint sits there from its submission and the
  server's decisions live here (Rules 9–11). <sup>h</sup>

## Cross-feature interactions

- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-access)**:
  who may open a submission's workflow and reach this stage; the stage
  bubble, the language line, the "Preview" header button, the status box,
  the no-access box, where a declined preprint's workflow lands, the stage a
  published submission keeps and the "Delete" dialog.
  This spec owns only what the Production stage offers once opened.
  <sup>q</sup>
- **[Copyediting stage](U32-copyediting-stage.md#send-to-production)**:
  "Send To Production", the way in (Rule 2), and the destination of "Back
  To Copyediting" (Rule 7a). <sup>q</sup>
- **Editorial decision recording**: the wizard behind "Back To
  Copyediting", "Decline Submission" and "Revert Decline" (Rules 7, 9, 10).
  This spec owns the buttons' presence and the stage or status change each
  decision makes. <sup>q</sup>
- **[Publish, schedule & versions](U49-publish-schedule-and-versions.md)**:
  the "Title & Abstract" page the "Schedule For Publication" button lands
  on and the publish, post, unpublish and version controls there (Rules 6,
  8). <sup>q</sup>
- **Galleys**: the "Galleys" page where a Layout Editor builds the galleys
  that clear a journal's notice (Rule 3c). A press's publication formats
  belong to *Publication formats & proof terms*. <sup>q</sup>
- **Submission files**: the list's upload wizard, "Edit",
  "More Information", "Delete" and "Download All Files" (Rule 4).
  <sup>q</sup>
- **Stage participants**: the "Participants" panel and its "Assign" form,
  whose "Ready for Production" message raises the Layout Editor's task
  (Rule 5; Side effects). <sup>q</sup>
- **[Discussions](U37-tasks-and-discussions.md)**: the "Production
  Discussions" panel (Rule 5) and the predefined messages (Settings).
  <sup>q</sup>
- **[Notifications center](U05-notifications-center-and-email-preferences.md)**:
  the Tasks panel where the assignee's two rows are listed (Side effects).
  <sup>q</sup>
- **[My Submissions](U22-my-submissions.md)**: the author's entry route
  (Rule 12). <sup>q</sup>
- **[Submissions dashboard](U23-submissions-dashboard.md)**: the "Declined"
  view a declined preprint lists under (Rule 9). <sup>q</sup>
- **Submission activity log & notes**: the log lines Side effects names.
  <sup>q</sup>
- **Emails management**: the email templates (Settings). <sup>q</sup>
- **Roles configuration**: the Roles "Edit" form and its "Stage Assignment"
  boxes (Settings). <sup>q</sup>
- **Catalog management**: the "Marketing and Publication" pages a press's
  "Catalog Management" notice points at (Rule 3d). <sup>q</sup>

## Canonical scenarios

Scenarios 3, 4 and 9 run on a scratch journal with throwaway accounts,
since each reads a mailbox; every other scenario runs on the seeded journal
with ready accounts and scratch submissions. A preprint server runs
scenarios 8 and 9 alone, the first of them doubling as its absence scenario
for the journal's file list and notices; the accounts, their passwords, the
mail catcher's address and the tooling recipe are in the footnote.
<sup>s</sup>

1. **Open a submission at Production** {OJS OMP}

   Given: Editor, on the dashboard, assigned to a submission sent to
   production after its acceptance from review, with no discussion on the
   stage and no galley on its newest version, and on the same submission
   an unassigned Journal Manager and a Section Editor whose participation
   is limited to recommendations; and a second submission of the same
   journal, published, the Editor assigned to it and no galley on its
   published version.

   - **The Production stage**: open the submission's workflow at its
     "Production" entry: the stage bubble under the title reads
     "Production"; the main column shows, top to bottom, the notice box,
     the "Production Ready Files" list described under its heading as
     "These are the files that will be sent for publication", and the
     "Production Tasks & Discussions" panel; the "Participants" panel
     stands in the right-hand column (Rules 1, 2).
   - **The notice box**: on a journal it reads "Assign a user to create
     galleys using the Assign link in the Participants list." under the
     heading "Notification" (Rule 3a); on a press it reads "Awaiting
     approval." with "The monograph will not be listed in the catalog
     until it has been published. To add this book to the catalog, click
     on the Publication tab." [OMP1](#omp1) (Rule 3d).
   - **The decision buttons**: at the top of the screen, "Schedule For
     Publication", highlighted, then "Move To Copyediting" (Rule 1).
   - **"Schedule For Publication"**: press it: the newest version's "Title
     & Abstract" page opens under the workflow's "Publication" group;
     select "Production" in the workflow menu again: the entry is as
     before, the bubble "Production" and both buttons, since the button
     records no decision (Rule 6).
   - **The Journal Manager not assigned**: opens the same submission at
     "Production": the same three panels and both buttons; on a journal no
     notice box, on a press the same "Awaiting approval." box
     [OMP1](#omp1) (Rules 3a, 3d; Actors rows 1–2).
   - **The recommending Section Editor**: opens the same submission at
     "Production": the three panels, "Upload" above "Production Ready
     Files", "Schedule For Publication" at the top and "Assign" on the
     "Participants" panel; no "Move To Copyediting" and no recommendation
     control [A1](#a1) (Actors row 6).
   - **The published submission**: Editor: open its "Production" entry: the
     status box "Submission published." stands above the file list and the
     discussions panel; "Schedule For Publication" is the only button
     [A5](#a5), no "Move To Copyediting"; between the status box and the list
     a journal shows the notice "Assign a user to create galleys using the
     Assign link in the Participants list." [OJS2](#ojs2), a press its
     "Catalog Management" box (Rule 8).
   - **Control**: on the active submission no status box sits above
     "Production Ready Files": the notice box takes that slot while the
     submission is active here and unpublished (Rule 2).

2. **Arrive through "Send To Production"** {OJS OMP}

   Given: Editor, on a submission at Copyediting accepted from review,
   whose "Copyedited Files" list holds one file and whose "Draft Files"
   list is empty.

   - **The "Production" entry before the decision**: select "Production"
     in the workflow menu: the box "The Production stage has not yet been
     initiated.", with "Schedule For Publication" highlighted above it
     [A4](#a4) (Rule 6).
   - **"Send To Production"**: select "Copyediting" and press "Send To
     Production"; on the wizard's "Select Files" page tick the copyedited
     file and record the decision: the stage bubble reads "Production",
     and the "Production" entry lists the file in "Production Ready Files"
     as a new row of its own, with its "No", "File Name", "Date uploaded"
     and "Type" (Rules 2, 4).
   - **The notice**: on a journal the notice box above the list reads
     "Assign a user to create galleys using the Assign link in the
     Participants list." under the heading "Notification" (Rules 2, 3a;
     Side effects); on a press the box reads "Awaiting approval.", as it
     did before the decision [OMP1](#omp1) (Rule 3d).
   - **The "Copyediting" entry after the decision**: select it in the
     workflow menu: on a journal no notice box stands above "Draft Files"
     any more (Side effects).
   - **Control**: after the decision no status box stands above
     "Production Ready Files", where before it the entry showed "The
     Production stage has not yet been initiated." (Rules 2, 6).

3. **Assign a Layout Editor with "Ready for Production"** {OJS OMP}

   Given: Editor, on a scratch journal, assigned to a submission at
   Production with no discussion on the stage and no file in "Production
   Ready Files", with two Layout Editors of the journal not yet assigned
   to it.

   - **"Assign" with the message box empty**: on the "Participants" panel
     press "Assign", choose the first Layout Editor, choose nothing in
     "Choose a predefined message", leave the message box empty and
     complete the form: on a journal the notice box still reads "Assign a
     user to create galleys using the Assign link in the Participants
     list." [OJS1](#ojs1) (Rule 3b); on a press it reads "Awaiting
     approval." throughout this scenario [OMP1](#omp1) (Rule 3d).
   - **"Assign" with "Ready for Production"**: press "Assign" again, choose
     the second Layout Editor, choose "Ready for Production" in "Choose a
     predefined message" and complete the form: on the same page the
     notice box on a journal reads "Awaiting Galleys.", and the "Production
     Tasks & Discussions" panel lists a discussion (Rules 3b, 3c; Side
     effects).
   - **The second Layout Editor's mailbox**: holds the email "Ready for
     Production" from the assigning editor, ending with "Reply to this
     comment at #{id} {authors' family names}", whose link opens the
     submission's workflow, and an unsubscribe link (Side effects).
   - **The second Layout Editor's Tasks panel**: sign in as that
     Layout Editor and open
     the header's Tasks panel: two rows, "{editor} started a discussion:
     Ready for Production: …" and "You have been asked to review layouts
     for "{title}"."; press the panel's "Delete" on the task: the task row
     is gone and the discussion row stays [A2](#a2) (Side effects).
   - **The second Layout Editor's stage**: open the submission at "Production":
     "Production Ready Files", "Production Tasks & Discussions" and
     "Participants", with "Upload" above the list and "Schedule For
     Publication" at the top; no "Move To Copyediting", and on a journal
     no notice box (Actors rows 1–3, 5–6; Rule 3).
   - **"Upload"**: press "Upload" above "Production Ready Files": the
     wizard "Upload a Production Ready File" opens with the steps "1.
     Upload File", "2. Review Details" and "3. Confirm"; attach a file, go
     through the steps and press "Complete": the file is listed at once
     with its "No", "File Name", "Date uploaded" and "Type"; press the
     file's name: it downloads; press "Download All Files" under the list:
     one zip file downloads (Rule 4).
   - **The Editor's screen after the upload**: Editor: open the submission
     at "Production" again: on a journal the notice box still reads
     "Awaiting Galleys." (Rule 4).
   - **Control**: the first Layout Editor, assigned with the message box
     left empty, receives no email and has no row in the Tasks panel
     (Side effects).

4. **"Move To Copyediting"** {OJS OMP}

   Given: Editor, on a scratch journal, assigned to a submission at
   Production that arrived through "Send To Production" with one
   copyedited file ticked, so that "Production Ready Files" holds that
   file, its Author holding an account on the journal.

   - **The wizard**: press "Move To Copyediting": the wizard opens with the
     "Notify Authors" page alone; record the decision: it closes on "Moved
     to Copyediting" with "The submission, {title}, was moved to the
     copyediting stage. The author has been notified, unless you chose to
     skip that email." (Rule 7).
   - **Where it lands**: the stage bubble reads "Copyediting", and the
     "Copyediting" entry shows "Draft Files" and "Copyedited Files" with
     the files they held before the move, "Send To Production" and "Move
     to Review" offered again, and no notice box above "Draft Files"
     [A3](#a3) (Rule 7a).
   - **The "Production" entry**: select it in the workflow menu: the box
     "The Production stage has not yet been initiated." with "Schedule For
     Publication" highlighted above it [A4](#a4) and the "Participants"
     panel with its "Assign" beside it, and nothing else: no "Production
     Ready Files" list and no "Production Tasks & Discussions" panel (Rule
     7b).
   - **The Author's mailbox**: holds the email "Your submission has been
     moved to copyediting" (Side effects).
   - **Control**: before the decision the "Production" entry listed the
     file in "Production Ready Files", showed the "Production Tasks &
     Discussions" panel under it and offered both buttons (Rules 1, 4).

5. **The author's view** {OJS OMP}

   Given: Author, on My Submissions, with their own submission at
   Production.

   - **The Production stage**: open the submission's workflow at its
     "Production" entry: the "Production Tasks & Discussions" panel and
     nothing else: no "Production Ready Files" list, no "Participants"
     panel and no button; on a journal no notice box, on a press the
     "Awaiting approval." box above the panel [OMP1](#omp1) (Rule 12).
   - **Control**: an Editor opening the same submission at "Production"
     sees "Production Ready Files", the "Participants" panel, "Schedule
     For Publication" and "Move To Copyediting" (Rule 1).

   On a preprint server the author's view is scenario 9's.

App-specific:

6. **{OJS} No notice once a galley exists**

   Given: Editor, assigned to a submission at Production whose newest
   version has one galley, and to a second submission at Production whose
   newest version has none, neither with a discussion on the stage.

   - **The submission with a galley**: open its "Production" entry: no
     notice box above "Production Ready Files"; the list, the "Production
     Tasks & Discussions" panel and both buttons show as usual (Rules 1,
     3c).
   - **Control**: the second submission's "Production" entry shows "Assign
     a user to create galleys using the Assign link in the Participants
     list." under the heading "Notification" above the list (Rule 3a).

   A press has no galley notices [OMP1](#omp1) and a preprint server no
   notice box [OPS1](#ops1): scenarios 7 and 8.

7. **{OMP} The press's notice box**

   Given: Press Editor, assigned to a monograph at Production with a
   Layout Editor assigned to it, on the same press a Press Manager who is
   not assigned and the monograph's Author, and a second monograph of the
   same Author that is published.

   - **The Press Editor's entry**: open the monograph at "Production":
     above "Production Ready Files" the box "Awaiting approval." with "The
     monograph will not be listed in the catalog until it has been
     published. To add this book to the catalog, click on the Publication
     tab." (Rule 3d).
   - **The Press Manager not assigned**: opens the same monograph at
     "Production": the same box (Rule 3d; Actors row 2).
   - **The Layout Editor**: opens the same monograph at "Production": the
     same box (Rule 3d; Actors row 2).
   - **The Author**: Author: open the monograph from My Submissions at its
     "Production" entry: the same box above the "Production Tasks &
     Discussions" panel [OMP1](#omp1) (Rule 12).
   - **The published monograph**: Press Editor: open its "Production"
     entry: under the status box "Submission published." the box reads
     "Catalog Management" with "The monograph has been approved. Please
     visit Marketing and Publication to manage its catalog details, using
     the links just above.", above the file list (Rules 3d, 8).
   - **Control**: none of these views shows "Assign a user to create
     galleys using the Assign link in the Participants list." or "Awaiting
     Galleys.", the journal's notices, which a press never shows
     [OMP1](#omp1) (Rule 3d).

8. **{OPS} Open a preprint on a preprint server**

   Given: Preprint Server Manager, on the dashboard, with a submitted
   preprint to which a Moderator whose participation is limited to
   recommendations is assigned, and a second preprint that has been
   posted.

   - **The workflow menu**: open the preprint's workflow: the menu lists
     "Production" alone, and the stage bubble under the title reads
     "Production" (Rule 2).
   - **The Production stage**: the main column shows the "Production Tasks
     & Discussions" panel, with the "Participants" panel in the right-hand
     column; no "Production Ready Files" list and no notice box
     [OPS1](#ops1); at the top "Post the preprint", highlighted, then
     "Decline Submission" (Rules 1, 3e).
   - **"Post the preprint"**: press it: the newest version's "Title &
     Abstract" page opens under the "Preprint" group; select "Production"
     again: the entry is as before, with both buttons (Rule 6).
   - **The recommending Moderator**: Moderator: open the preprint at
     "Production": the two panels and "Post the preprint" alone; no
     "Decline Submission" and no recommendation control [A1](#a1) (Actors
     row 7).
   - **The posted preprint**: Preprint Server Manager: open its
     "Production" entry: the status box "Submission published." above the
     discussions and "Participants" panels, and no button at all (Rule 8).
   - **Control**: "Production" in the menu, the two panels, "Post the
     preprint" and "Decline Submission" are present on the queued
     preprint, so each screen that shows an absence is working
     [OPS1](#ops1).

9. **{OPS} Decline, revert and delete a preprint**

   Given: Preprint Server Manager, on a scratch preprint server, with a
   submitted preprint whose Author holds an account on the server and to
   which a Moderator is assigned, and a second preprint of the same Author
   that stands declined.

   - **The Author's view**: Author: open the preprint from My Submissions:
     the side menu has no "Workflow" group; the view opens on the newest
     version's "Title & Abstract" page, and the last page of the
     "Preprint" group, "Production Tasks & Discussions", shows the panel
     with its "Add" button (Rule 12).
   - **"Decline Submission"**: Preprint Server Manager: open the preprint's
     "Production" entry and press "Decline Submission": the wizard opens
     with the "Notify Authors" page alone; record the decision: it closes
     on "Submission Declined" with "The submission, {title}, has been
     declined and sent to the archives. All notifications have been sent,
     except any you chose to skip.", and the stage bubble reads
     "Declined" (Rule 9).
   - **The declined preprint's buttons**: reopen the preprint's workflow:
     it opens on the "Title & Abstract" page; select "Production" in the
     menu: the buttons are "Revert Decline" and "Delete", with "Post the
     preprint" still beside them [OPS3](#ops3) (Rule 9).
   - **The dashboard's "Declined" view**: lists the preprint (Rule 9).
   - **The Author's mailbox**: holds the email "Your submission has been
     declined" (Side effects).
   - **The Author's view after the decision**: Author: My Submissions no
     longer lists the preprint under "Active submissions"; opened by the
     address it had before, the same pages show under the bubble
     "Declined", with "Status: Unposted" on "Title & Abstract" and no word
     of the decision (Rule 12).
   - **The Moderator on the declined preprint**: Moderator: open the
     preprint at "Production": "Post the preprint" and "Revert Decline";
     no "Delete" (Rule 11; Actors rows 8–9).
   - **"Revert Decline"**: Preprint Server Manager: press "Revert Decline":
     the wizard opens with the "Notify Authors" page alone; record the
     decision: it closes on "Submission Reactivated" with "The submission,
     {title}, is now active in the submission stage. The author has been
     notified, unless you chose to skip that email." [OPS2](#ops2); the
     bubble reads "Production", the preprint has left the "Declined" view,
     and the buttons are "Post the preprint" and "Decline Submission"
     again (Rule 10); the Author's mailbox holds the email "We have
     reversed the decision to decline your submission" (Side effects).
   - **"Delete" on the second, declined preprint**: open it at
     "Production": "Delete" stands beside "Revert Decline"; press it and
     confirm the dialog that opens: the preprint no longer lists under the
     "Declined" view, and the Author's mailbox holds no new email (Rule
     11; Side effects).
   - **Control**: before the decision the entry offered "Post the
     preprint" and "Decline Submission" and neither "Revert Decline" nor
     "Delete" (Rule 1).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a second "Send To Production" bringing the earlier production ready files back beside the newly ticked ones (Rule 7b): sending a submission to production twice is not an ordinary week's action; scenario 4 stops at the hidden "Production" entry
  - "Stage Assignment" changed on the Roles screen, Production ticked for Copyeditor and unticked again (Settings bullet 1): a manager changes a role's stages rarely, not in an ordinary week
- **Nothing new to test**:
  - an assigned Designer, Indexer or Proofreader (Actors rows 1, 3): the panels, "Upload" and the buttons scenario 3 reads as the Layout Editor
  - Site Administrator, Production editor or Guest Editor opening the stage (Actors preamble, row 1): the panels, notice and buttons scenario 1 reads as the Editor
  - the notice on a submission accepted without review then sent to production (Rule 2): the same "Assign a user to create galleys…" box scenario 2 reads
  - "Index Requested" on a press (Side effects): the email and the two Tasks rows scenario 3 reads for "Ready for Production"
  - the Site Administrator's "Delete" on a declined preprint (Rule 11; Actors row 9): the button scenario 9 presses as the Preprint Server Manager
  - a preprint server's single-stage workflow (Settings bullet 4): the workflow menu scenario 8 reads
- **Register carries it**:
  - OMP2 (the press's notice still "Catalog Management" after "Unpublish"; Rule 3d)
  - OJS2 (a published article with no galley still showing the galley notice; Rule 3c; scenario 1 marks it)
  - OJS1 (a discussion opened from the panel with no Layout Editor assigned flipping the notice to "Awaiting Galleys."; Rule 3b; scenario 3 marks the assignment half)
  - OPS3 ("Post the preprint" still offered while the preprint stands declined; Rule 6; scenario 9 marks it)
  - A4 ("Schedule For Publication" on the "Production" entry before the stage begins; Rule 6; scenarios 2 and 4 mark it)
  - A5 (the same button on a submission already scheduled or published; Rule 6; scenario 1 marks the published half)
  - A3 (no "Assign a copyeditor…" notice after the return; Rule 7a; scenario 4 marks it)
  - A2 (the layout task outliving "Galleys Complete"; Side effects; scenario 3 marks it)
- **Owned by another feature**:
  - a Copyeditor, Marketing and sales coordinator or Funding coordinator assigned here: "You don't currently have access to that stage of the workflow." (Actors preamble; *Workflow screen & stage access*, scenario 3)
  - an Editorial Board Member assigned to a preprint: the "Error" dialog (Actors preamble; *Workflow screen & stage access*)
  - "Send to Text Editor" for a journal's manager-level role (Actors row 4; *Submission files*)
  - a production ready file's "Update File Details", "More Information" and "Delete" windows (Rule 4; *Submission files*)
  - the publish control on "Title & Abstract", its absence for a Moderator, and publishing on screen, whose flip to "Catalog Management" scenario 7 reads on a published monograph (Actors row 5; Rule 3d; Side effects; *Publish, schedule & versions*)
  - deleting a galley on the "Galleys" page, the step that brings the notice back (Rule 3c; *Galleys*)
  - a declined preprint's workflow landing on "Title & Abstract" (Rule 9; *Workflow screen & stage access*)
  - the "Delete" dialog's text and buttons, and what confirming removes (Rule 11; *Workflow screen & stage access*)
  - the author's "The Production stage has not yet been initiated." before the stage is reached (Rule 12; *Workflow screen & stage access*, scenario 3)
  - "Notify Authors" skipped: no email (Rules 7, 9, 10; Side effects; *Editorial decision recording*)
  - the Activity Log lines of the three decisions (Side effects; *Submission activity log & notes*)
  - the "Assign" form's roles and predefined messages, the Journal Manager absent (Actors row 10; *Stage participants*)
  - an edited email template prefilling "Notify Authors" and an edited task template prefilling the "Assign" message (Settings bullets 2–3; *Emails management*, *Tasks & discussions*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-29), unreviewed unless an
entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [OPS2](#ops2) | "Revert Decline" on a preprint says it is active "in the submission stage", and its email speaks of a review the preprint never had | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [OMP2](#omp2) | On a press, an unpublished book's Production stage still says the monograph has been approved | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A1](#a1) | A recommend-only editor is offered "Upload", "Schedule For Publication" and "Assign" on Production, and no decision or recommendation | ❓ | minor | — |
| [A2](#a2) | The "You have been asked to review layouts" task is never cleared, not by "Galleys Complete" | ❓ | minor | — |
| [A3](#a3) | "Back To Copyediting" raises no "Assign a copyeditor…" notice on the Copyediting stage it returns to | ❓ | minor | — |
| [A5](#a5) | "Schedule For Publication" ("Post the preprint") stays offered on a submission already scheduled, published or posted | ❓ | minor | — |
| [OJS1](#ojs1) | The "Assign a user to create galleys" notice flips on a discussion, not on the assignment | ❓ | minor | — |
| [OJS2](#ojs2) | A published article with no galley still tells its editor to assign a user to create galleys | ❓ | minor | — |
| [OPS3](#ops3) | "Post the preprint" stays offered on a declined preprint | ❓ | minor | — |
| [OMP1](#omp1) | A press heads every Production view with "Awaiting approval." until the monograph is published, the author's included | ✅ | — | — |
| [OPS1](#ops1) | A preprint server's Production stage has no "Production Ready Files" list and no notice box | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — A recommend-only editor has nothing to decide on Production** · ❓ · minor.
An editor whose participation is limited to recommendations gets dedicated
"Recommend…" controls on the review stage while a deciding editor is
assigned beside them. On Production they get the panels, "Upload" above the
file list, "Schedule For Publication" and "Assign", exactly like a deciding
editor, and no "Back To Copyediting" and no recommendation control, with or
without a deciding editor beside them. On a preprint server a Moderator
limited to recommendations likewise opens the preprint to the panels and
"Post the preprint" alone, with no "Decline Submission" and no
recommendation control. The Copyediting stage treats them the same way
(*[Copyediting stage](U32-copyediting-stage.md)*, its A5).
Question: is that intended, or should a recommendation be possible here as
on review? Lean: intended; there is no decision to recommend at this stage
short of the move back, and a deciding editor is always assigned above
them.
Basis: probe. <sup>[f-a1](#fn-a1)</sup>

<a id="a2"></a>
**A2 — The layout task outlives the galleys** · ❓ · minor.
The "Ready for Production" message puts "You have been asked to review
layouts for "{title}"." into the assignee's Tasks panel, and a press's
"Index Requested" puts "You have been asked to create an index for
"{title}"." there. Building the galleys, sending "Galleys Complete" or
"Index Completed" back through the Participants panel, and publishing all
leave the task where it is; only the assignee's own "Delete" in the panel
removes it, and the discussion row the message created stays beside it.
The Copyeditor's "Request Copyedit" task behaves the same way
(*[Copyediting stage](U32-copyediting-stage.md)*, its A4).
Question: should "Galleys Complete" and "Index Completed", or the first
galley, clear the task? Lean: clear it on the "…Complete" message, which
is what the message is for.
Basis: probe. <sup>[f-a2](#fn-a2)</sup>

<a id="a3"></a>
**A3 — No copyediting notice after "Back To Copyediting"** · ❓ · minor.
An editor who moves a submission back to Copyediting expects the notice
they read there before ("Assign a copyeditor using the Assign link in the
Participants list." or "Awaiting Copyedits.") to be back, since the
submission is at Copyediting again with the same files. The return raises
none: the notices are recomputed on "Accept Submission" and "Send To
Production" and not on this decision, so the Copyediting entry shows its
lists with no notice until something else on that stage recomputes them.
Question: should the return recompute the Copyediting notices? Lean: a
defect, minor; the same silence on the skip-review path is that spec's A6.
Basis: probe. <sup>[f-a3](#fn-a3)</sup>

<a id="a5"></a>
**A5 — "Schedule For Publication" stays when the submission is already scheduled or published** · ❓ · minor.
An editor who opens the "Production" entry of a scheduled submission still
finds "Schedule For Publication" ("Post the preprint" on a preprint
server). Pressing it opens "Title & Abstract", which reads "Status:
Scheduled" and offers a manager "Unschedule", and a Section Editor or
Moderator no control at all. A submission published from Production is the
same: the button leads to "Status: Published" with "Unpublish" and "Create
New Version" for a manager, on a preprint server to "Status: Posted" with
"Unpost" and "Create New Version". The shortcut records nothing, so the
cost is a button that names a step already taken.
Question: should the shortcut be hidden while the newest version is
scheduled, published or posted? Lean: hide it; there is nothing left to
schedule.
Basis: probe. <sup>[f-a5](#fn-a5)</sup>

<a id="ojs1"></a>
**OJS1 — The galley notice reads the discussions, not the participants** · ❓ · minor.
The notice box tells an assigned editor to assign a user to create galleys
until a discussion exists on this stage, and reads "Awaiting Galleys." from
then on. The "Assign" form's message opens such a discussion, whichever
predefined message is chosen, so the ordinary assignment flips the notice
as expected. But an editor who assigns a Layout Editor with the message
left empty keeps reading "Assign a user…", and any discussion opened on
this stage, with no Layout Editor assigned, reads "Awaiting Galleys.". The
Copyediting notice has the same rule (*[Copyediting
stage](U32-copyediting-stage.md)*, its A3).
Question: should the notice read the Participants panel rather than the
discussions? Lean: yes; the notice names the Participants list as its
condition.
Basis: probe. <sup>[f-ojs1](#fn-ojs1)</sup>

<a id="ojs2"></a>
**OJS2 — The galley notice outlives publishing** · ❓ · minor.
An assigned editor who opens the "Production" entry of a published article
whose version has no galley still reads "Assign a user to create galleys
using the Assign link in the Participants list." between the status box
"Submission published." and the file list, and reads it again after
"Unpublish". By the notice's own rule (Rule 3a) that is right, since no
galley exists; to a reader of a published article it is a stale
instruction.
Question: should the galley notices stop once the article is published?
Lean: yes; the stage is over.
Basis: probe. <sup>[f-ojs2](#fn-ojs2)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — A press shows "Awaiting approval." to everyone until the monograph is published** · ✅ · —.
A journal's Production entry carries per-editor galley notices ("Assign a user
to create galleys…", "Awaiting Galleys."). A press carries none of them:
instead every role that opens the entry, the Author included, reads "Awaiting
approval." with "The monograph will not be listed in the catalog until it has
been published…" from the monograph's arrival at Production until scheduled or
published, and "Catalog Management" with "The monograph has been approved…"
after. Intended: the press's notice family is about the catalog, not the
galleys, and its publication formats belong to *Publication formats & proof
terms* {OMP}.
Basis: probe. <sup>[f-omp1](#fn-omp1)</sup>

<a id="omp2"></a>
**OMP2 — On a press, an unpublished book's Production stage still says the monograph has been approved** · 🐞 · low.
When an editor of any press unpublishes a book, its Production stage
keeps the "Catalog Management" notice: "The monograph has been approved.
Please visit Marketing and Publication to manage its catalog details,
using the links just above." Expected is the notice an unpublished book
has: "Awaiting approval." with "The monograph will not be listed in the
catalog until it has been published. To add this book to the catalog,
click on the Publication tab."

The wrong notice stays until the book is published again. "Unschedule" on a
book that was only scheduled leaves the same notice, also once its date is
emptied. The fix is one condition in one shared class; the fault has been
there since 3.2.
The same fault is [Catalog management, its A6](U70-catalog-management.md#a6).
Basis: probe, 2026-10-03. <sup>[f-omp2](#fn-omp2)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server's Production stage has no file list and no notice** · ✅ · —.
A preprint server's Production entry shows the "Discussions" and
"Participants" panels and its decision buttons, and never
a "Production Ready Files" list or a notice box: the preprint's files are
its galleys, managed on the "Galleys" page of the "Preprint" group, and the
journal's galley notices are not shown to its editors. Intended: the
application ships that way.
Basis: probe. <sup>[f-ops1](#fn-ops1)</sup>

<a id="ops2"></a>
**OPS2 — "Revert Decline" on a preprint says it is active "in the submission stage", and its email speaks of a review the preprint never had** · 🐞 · low.
A Preprint Server Manager or Moderator who reverts the decline of a
preprint reads, on the closing window, "The submission, {title}, is now
active in the submission stage. The author has been notified, unless you
chose to skip that email." A preprint server has no Submission stage.
The preprint is back in Production, as its stage bubble and buttons
show.

The email this decision sends is named and described as if the preprint
had been declined without review. The "Notify Authors" page offers the
template "Reinstate Submission Declined Without Review" and asks the
moderator to tell the author "whether the submission is expected to
undergo further review". Settings › Workflow › Emails describes the
email as "This email notifies the author that a previous decision to
decline their submission without review is being reverted." The author
receives the right email, "We have reversed the decision to decline your
submission", which says "A moderator will look further at your
submission before deciding whether to decline or post the submission."

Nothing is lost, since the decline is reverted as intended. Only the
staff's screens mislead. The template's name is stored when a server is
installed, so existing servers keep the old name unless it is repaired.
Basis: probe, 2026-10-04. <sup>[f-ops2](#fn-ops2)</sup>

<a id="ops3"></a>
**OPS3 — "Post the preprint" is offered on a declined preprint** · ❓ · minor.
A Preprint Server Manager who declines a preprint expects the top of the
Production entry to offer "Revert Decline" and "Delete" alone. "Post the
preprint" stays beside them, since the button follows the stage and not the
preprint's status, and pressing it lands on the "Title & Abstract" page where
"Post" is still offered to the manager. A Moderator who presses it,
deciding or limited to recommendations, lands on that page with no "Post"
at all (*[Publish, schedule & versions](U49-publish-schedule-and-versions.md#a2)*,
its A2).
Question: should the shortcut be hidden while the preprint stands
declined? Lean: yes; a declined preprint is not meant to be posted.
Basis: probe. <sup>[f-ops3](#fn-ops3)</sup>

### Retired

<a id="a4"></a>
**A4 — "Schedule For Publication" is offered before the stage begins** · ✅ · retired. Not on this version.

<a id="omp3"></a>
**OMP3 — In French the press's Production notice is a heading over a raw code** · ✅ · retired. Overturned: a missing translation is no finding.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-29: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`; `src` is identical in the two ui-library commits. Paths
without an app are the same file in the three. The notes v1 to v17 and f-a5
open with a question still to drive on this version. Unless a note names
this version, the older probes it dates were driven on the apps'
development line; they stay as the history of the claim.

<a id="fn-a"></a>
**a** — The stage's panels: `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js`, `WorkflowConfig[WORKFLOW_STAGE_ID_PRODUCTION]`: `getPrimaryItems` pushes `WorkflowNotificationDisplay`, `FileManager` namespace `PRODUCTION_READY_FILES` and `DiscussionManager`, in that order; `getSecondaryItems` pushes `ParticipantManager`; `getActionItems` adds two buttons with `addItemIf()`: `editor.submission.schedulePublication` (`isPrimary`, `navigateToMenu` to `publication_titleAbstract`) while `getActiveStage(submission).id === WORKFLOW_STAGE_ID_PRODUCTION`, and `editor.submission.decision.backToCopyediting` (`isWarnable`) while `isDecisionAvailable(submission, DECISION_BACK_FROM_PRODUCTION)`. The common items come first on every stage: `WorkflowChangeSubmissionLanguage` as a read-out, then `WorkflowSubmissionStatus` (*Workflow screen & stage access*, Rules 14 and 15). `WorkflowPage.vue` renders the action items at the top of the right-hand column, above the secondary items. `workflowConfigEditorialOMP.js` defines no `WORKFLOW_STAGE_ID_PRODUCTION` key, so the press shows the journal's roster; `workflowConfigEditorialOPS.js` redefines `getPrimaryItems` (`WorkflowNotificationDisplay`, `DiscussionManager`; no `FileManager`) and `getActionItems` (note h) and leaves `getSecondaryItems` to the journal's definition, so the preprint server keeps the "Participants" panel. Titles from `managers/FileManager/useFileManagerConfig.js` `PRODUCTION_READY_FILES`: `editor.submission.production.productionReadyFiles` "Production Ready Files", `fileManager.productionReadyFilesDescription` "These are the files that will be sent for publication". `DiscussionManager.vue` loads the legacy grid `lib/pkp/controllers/grid/queries/QueriesGridHandler.php`; its heading is `submission.queries.production`, "Production Discussions" on a journal or press and "Discussions" in OPS's own locale, and its add link is `grid.action.addQuery` "Add discussion" (*Discussions*). `WorkflowActionChangeDecision.vue` ("Change decision") is imported and registered in `WorkflowPageOPS.vue` and mounted by no config in any app: a dead candidate, recorded in `docs/tracking/UNASSIGNED.md`. Live-probed 2026-09-19 (the Actors preamble): an assigned Copyeditor, Marketing and sales coordinator or Funding coordinator got the in-stage box "You don't currently have access to that stage of the workflow."; an assigned Editorial Board Member on a preprint server got the "Error" dialog over the dashboard list, whose "Assigned to me (1)" still listed the preprint; the discussions panel showed for every admitted role, the author included.

<a id="fn-b"></a>
**b** — Stage sets: `registry/userGroups.xml`. OJS: manager (no `stages`), editor `1,3,4,5`, productionEditor `4,5`, sectionEditor and guestEditor `1,3,4,5`, designer / indexer / layoutEditor / proofreader `5`, author and translator `1,3,4,5`, copyeditor and marketing `4`, funding `1,3`, externalReviewer `3`, reader / subscriptionManager / editorialBoardMember none. OMP: the same with `2` added to editor, sectionEditor, funding, author and translator, no guestEditor, plus volumeEditor `1,2,3,4,5`, chapterAuthor `4,5`, internalReviewer `2`. OPS: manager, sectionEditor and author `5`, reader and editorialBoardMember none. Stage 5 is `WORKFLOW_STAGE_ID_PRODUCTION`. `productionEditor` is `ROLE_ID_MANAGER`; `translator`, `volumeEditor` and `chapterAuthor` are `ROLE_ID_AUTHOR`. A manager-level person assigned to the submission in no role gets every stage from `lib/pkp/classes/submission/maps/Schema.php` (`currentUserAssignedRoles`), which is why an unassigned Production editor reaches every submission (*Workflow screen & stage access*, note v8, driven on this version). The Roles form (`lib/pkp/controllers/grid/settings/roles/form/UserGroupForm.php`) heads the boxes "Stage Assignment"; the list greys a box through `UserGroupGridCellProvider` and `RoleDAO::getForbiddenStages()`, which names every stage for `ROLE_ID_MANAGER`. No passthrough key sets a role's stages (scenarios.md), so the other end is reached on the screen only. Live-probed 2026-09-19 (Settings bullet 1, all three apps, as the manager): the defaults above; a click on a box in the list saves at once with "Copyeditor role assigned to Production stage." / "Copyeditor role unassigned from Production stage."; with the Copyeditor's Production box ticked, the assigned Copyeditor reached the panels and "Copyeditor" was offered by "Assign"; unticked again, both reverted.

<a id="fn-c"></a>
**c** — Decision roster: `classes/submission/maps/Schema.php::getAvailableEditorialDecisions()`, `case WORKFLOW_STAGE_ID_PRODUCTION`: OJS adds `BackFromProduction` only while the status is not `STATUS_PUBLISHED`; OMP adds it always, the published monograph included. The roster is empty off the active stage (`$isActiveStage`), for assistants and for a recommend-only editor (`checkDecisionPermissions()` in lib/pkp's `Schema.php` grants `canMakeDecision` to them only when `getDecisionTypesMadeByRecommendingUsers($stageId)` is non-empty, and OJS and OMP list a type for `WORKFLOW_STAGE_ID_SUBMISSION` alone), which is A1. `isDecisionAvailable()` in `composables/useSubmission.js` matches `submission.availableEditorialDecisions`. The refusal on a published monograph is *Workflow screen & stage access*'s Rule 18e, driven on this version. No decision moves a published submission to another stage. Live-probed 2026-09-19: the decision button offered to the manager, the Editor and the assigned Section Editor, Guest Editor and Production editor at Production, to no assistant and no recommend-only editor, and never on the preprint server.

<a id="fn-d"></a>
**d** — The journal's notice box is `WorkflowNotificationDisplay.vue`, which asks `notification/fetchNotification` for `NOTIFICATION_TYPE_ASSIGN_PRODUCTIONUSER` and `NOTIFICATION_TYPE_AWAITING_REPRESENTATIONS` on OJS, for `NOTIFICATION_TYPE_VISIT_CATALOG` and `NOTIFICATION_TYPE_FORMAT_NEEDS_APPROVED_SUBMISSION` on OMP, and has no request on OPS (Rule 3e); it asks again when a panel of the page reports a change (`useDataChanged`). Texts: OJS's `locale/en/locale.po` `notification.type.assignProductionUser` and `notification.type.awaitingRepresentations`; the heading is the default title "Notification". Rows are created and deleted by `lib/pkp/classes/notification/managerDelegate/PKPEditingProductionStatusNotificationManager::updateNotification()`, for each `StageAssignment` of the submission's current stage with role `ROLE_ID_MANAGER` or `ROLE_ID_SUB_EDITOR` (an unassigned manager has no row): at Production, with any representation of the latest publication both types are deleted; otherwise, with a `PKP\query\Query` at that stage AWAITING is created and ASSIGN deleted, and with none ASSIGN is created and AWAITING deleted; the same call at Production deletes the copyediting pair. It runs on the decisions `ACCEPT` and `SEND_TO_PRODUCTION` (`lib/pkp/classes/decision/Repository.php::getSubmissionNotificationTypes()`; `BACK_FROM_PRODUCTION` is not listed, A3); on a participant removed (`StageParticipantGridHandler::deleteParticipant()`); on the "Assign" and "Notify" messages (`PKPStageParticipantNotifyForm::sendMessage()`); on a discussion saved or deleted (`QueriesGridHandler::updateQuery()`, `deleteQuery()`); and on a galley added or deleted (`ojs/controllers/grid/articleGalleys/ArticleGalleyGridHandler.php`, which `GalleyManager` loads). It never reads the publication's status, so a published article with no galley and no discussion keeps the ASSIGN row (OJS2). Live-probed 2026-09-19 (Rule 3, Actors row 2; OJS, with OMP and OPS as controls): a framed box with the level-3 heading "Notification" and one paragraph above "Production Ready Files" for the assigned Section Editor, Guest Editor and Production editor; none for the unassigned manager or editor, the assistants or the author; the states of notes t1 and t2.

<a id="fn-e"></a>
**e** — "Production Ready Files": `useFileManagerConfig.js` `PRODUCTION_READY_FILES`, `fileStage` `SUBMISSION_FILE_PRODUCTION_READY`, actions for `ROLE_ID_SUB_EDITOR` / `MANAGER` / `SITE_ADMIN` / `ASSISTANT`: `FILE_LIST`, `FILE_UPLOAD`, `FILE_EDIT`, `FILE_DELETE`, `FILE_SEE_NOTES`, `FILE_DOWNLOAD_ALL`; no `ROLE_ID_AUTHOR` entry, and the author configs never mount the namespace (note l). Columns: `common.numero` "No", `common.fileName` "File Name", `common.dateUploaded` "Date uploaded", `common.type` "Type", a screen-reader-only `common.moreActions` "More Actions"; row menu: `grid.action.edit` "Edit", `grid.action.moreInformation` "More Information", `grid.action.delete` "Delete". Top button `common.upload` "Upload" opens the legacy `FileUploadWizardHandler` with the title `submission.upload.productionReady` "Upload a Production Ready File"; the namespace has no `FILE_SELECT_UPLOAD`, so no "Upload/Select Files" window. Bottom button `submission.files.downloadAll` "Download All Files", shown while the list has files. The legacy `lib/pkp/controllers/grid/files/productionReady/ProductionReadyFilesGridHandler.php` is referenced by no template, config or page: a dead candidate (`docs/tracking/UNASSIGNED.md`). `lib/pkp/controllers/grid/files/proof/ManageProofFilesGridHandler.php` is mounted only from `manageProofFiles.tpl`, which only OMP's `PublicationFormatGridHandler.php` opens: unreachable on a journal or preprint server, recorded there too. Live-probed 2026-09-19 (Rule 4, Actors row 3; OJS and OMP): the header cells; the "Delete" dialog's text and buttons, "Cancel" keeping the row and "OK" removing it; the file name's link downloading the file; the wizard's three steps and "Complete", the file listed at once; "Download All Files" absent on the empty list ("No Items") and otherwise downloading one zip, offered with "Upload" to the Layout Editor and Proofreader and not to the author.

<a id="fn-f"></a>
**f** — The press's notice: rows are created and deleted by `lib/pkp/classes/notification/managerDelegate/PKPApproveSubmissionNotificationManager::updateNotification()` with no user id, so every reader gets them: with the current publication's `datePublished` empty the `FORMAT_NEEDS_APPROVED_SUBMISSION` row exists and `VISIT_CATALOG` is deleted, with a date the other way round. It runs on the submission's submit (`lib/pkp/api/v1/submissions/PKPSubmissionController.php::submit()`) and on publish and unpublish (`omp/classes/publication/Repository.php`). Unpublishing sets the status and keeps the date, so the run on unpublish finds a date and leaves "Catalog Management" (OMP2). Texts from `omp/locale/en/locale.po` through `omp/classes/notification/managerDelegate/ApproveSubmissionNotificationManager.php`: `notification.type.approveSubmissionTitle` "Awaiting approval." with `notification.type.formatNeedsApprovedSubmission`; `notification.type.visitCatalogTitle` "Catalog Management" with `notification.type.visitCatalog`. `workflowConfigAuthorOMP.js` mounts the box on the author's Production entry (note l). Driven on this version 2026-12-24 (*Publish, schedule & versions*, note w): "Awaiting approval." until the monograph is published or scheduled, then "Catalog Management", which stays after "Unschedule", after "Unpublish" and after the date is emptied; a date saved on "Catalog Entry" changes nothing by itself; a monograph in Copyediting shows neither. Live-probed 2026-09-19 (Rule 3d, OMP1; OMP): the "Awaiting approval." box for the assigned Series editor, the unassigned Press Manager, the assigned Layout Editor and Indexer and the author.

<a id="fn-g"></a>
**g** — `lib/pkp/classes/decision/types/BackFromProduction.php`: `getStageId()` `WORKFLOW_STAGE_ID_PRODUCTION`, `getNewStageId()` `WORKFLOW_STAGE_ID_EDITING`, `getNewStatus()` null; label `editor.submission.decision.backToCopyediting` "Back To Copyediting" (lib/pkp's `locale/en/submission.po`, no app override); `getSteps()` adds the `Email` step "Notify Authors" (mailable `DecisionBackFromProductionNotifyAuthor`) only when the submission has author participants, and no file step; completed label "Sent Back to Copyediting" with "The submission, {$title}, was sent back to the copyediting stage. The author has been notified, unless you chose to skip that email."; log "{$editorName} sent this submission back to the copyediting stage.". No decision deletes files; the "Production" entry stops at the box "The Production stage has not yet been initiated." while the stage is ahead of the active one, and `SendToProduction`'s `PromoteFiles` step copies the newly ticked files into `SUBMISSION_FILE_PRODUCTION_READY` beside the earlier ones. Copyediting's own decisions are `SendToProduction` and `BackFromCopyediting`, whose label is "Cancel Copyediting". Scenario keys: `decisions: [..., 'sendToProduction']` and `'backFromProduction'`. Live-probed 2026-09-19 (Rule 2 and the shape of Rules 7 to 7b; OJS and OMP): a wizard of one step with "Skip this email", "Cancel" and "Record Decision"; the Copyediting entry's two lists as before and no notice box; a second "Send To Production" with a newly uploaded copyedited file listing that file and the earlier one as two rows.

<a id="fn-h"></a>
**h** — OPS: `ops/classes/core/Application.php::getApplicationStages()` returns `[WORKFLOW_STAGE_ID_PRODUCTION]`; `ops/classes/submission/maps/Schema.php::getAvailableEditorialDecisions()` returns nothing outside Production, and at Production `RevertDecline` for `STATUS_DECLINED`, `Decline` for `STATUS_QUEUED`, nothing for a posted preprint. `ops/classes/decision/types/Decline.php` extends lib/pkp's `InitialDecline` with the stage changed (status `STATUS_DECLINED`, no stage change; label "Decline Submission", completed "Submission Declined" with "The submission, {$title}, has been declined and sent to the archives. All notifications have been sent, except any you chose to skip.", log "{$editorName} declined this submission.", email subject "Your submission has been declined"); `RevertDecline.php` extends `RevertInitialDecline` the same way (status `STATUS_QUEUED`; label "Revert Decline", completed "Submission Reactivated" with `editor.submission.decision.revertInitialDecline.completed.description` "The submission, {$title}, is now active in the submission stage. …" (OPS2), log "{$editorName} reversed the decision to decline this submission.", email subject "We have reversed the decision to decline your submission"). Both add the "Notify Authors" step only. Buttons: `workflowConfigEditorialOPS.js` `[WORKFLOW_STAGE_ID_PRODUCTION].getActionItems` adds `editor.submission.schedulePublication` (OPS's text "Post the preprint", `isPrimary`, while Production is the active stage, OPS3), `editor.submission.decision.decline` (`isWarnable`), `editor.submission.decision.revertDecline` (`isSecondary`) and `common.delete` (note i). For a recommend-only Moderator `checkDecisionPermissions()` grants no decision, so the roster is empty (A1). Scenario keys: `decisions: ['decline']` and `['decline', 'revertDecline']`. Live-probed 2026-09-19 (Rules 9–11, Actors rows 6–8, the preprint-server side effects; OPS, with OJS and OMP as controls that never show the three buttons): the texts quoted, verbatim; the bubble "Declined", the "Declined (1)" view listing the preprint; the buttons "Post the preprint", "Revert Decline", "Delete" for the unassigned manager and the administrator and the first two for the assigned Moderator; the workflow opening on "Title & Abstract"; after the revert the bubble "Production", "Declined (0)" and the queued buttons; the emails and log lines, a skipped email adding neither an email nor its log line; the recommend-only Moderator's entry with the two panels and "Post the preprint" alone.

<a id="fn-i"></a>
**i** — The "Delete" button: `workflowConfigEditorialOPS.js` adds `common.delete` "Delete" (`isWarnable`, `WORKFLOW_DELETE_SUBMISSION`) while `isDecisionAvailable(…DECISION_REVERT_INITIAL_DECLINE)` and `hasCurrentUserAtLeastOneAssignedRoleInAnyStage(submission, [ROLE_ID_MANAGER, ROLE_ID_SITE_ADMIN])`, which counts a manager assigned in no role (note b). `useWorkflowActions.js::workflowDeleteSubmission()` opens the dialog and sends `DELETE _submissions/{id}`; `lib/pkp/api/v1/_submissions/PKPBackendSubmissionsController.php::delete()` asks `Repo::submission()->canCurrentUserDelete()`. The dialog and the aftermath are *Workflow screen & stage access*'s Rule 19. Live-probed 2026-09-19 (Rule 11, Actors row 8; OPS): "Delete" offered on a declined preprint to the unassigned Preprint Server Manager and the Site Administrator, never to the assigned Moderator and never while the preprint is queued; "Cancel" leaving the entry unchanged; "Confirm" landing on the dashboard with the panel closed, "Declined (0)", the author's inbox unchanged.

<a id="fn-j"></a>
**j** — The "Assign" form and its messages: the "Participants" panel opens the legacy `lib/pkp/controllers/grid/users/stageParticipant/StageParticipantGridHandler.php` ops `addParticipant` and `viewNotify` (form title "Assign Participant", `templates/controllers/grid/users/stageParticipant/addParticipantForm.tpl`; the drop-down's label "Choose a predefined message to use, or fill out the form below."). `form/PKPStageParticipantNotifyForm.php::sendMessage()` creates a `PKP\query\Query` with the sender and the recipient as participants, a `NOTIFICATION_TYPE_NEW_QUERY` task row for the recipient, and mails the message with `subject($template->getLocalizedData('subject'))`. For `LAYOUT_REQUEST` it also adds the task `NOTIFICATION_TYPE_LAYOUT_ASSIGNMENT` ("You have been asked to review layouts for "{$title}"."), for `INDEX_REQUEST` `NOTIFICATION_TYPE_INDEX_ASSIGNMENT` ("You have been asked to create an index for "{$title}"."); `LAYOUT_COMPLETE` and `INDEX_COMPLETE` only log (A2). The task branch for `EDITOR_ASSIGN` is never reached from this stage, whose template is `EDITOR_ASSIGN_PRODUCTION`. The drop-down lists the email templates `DISCUSSION_NOTIFICATION_PRODUCTION` and those with `alternateTo` it in `registry/emailTemplates.xml`, ordered by their key: OJS `EDITOR_ASSIGN_PRODUCTION` "Assign Editor", `LAYOUT_COMPLETE` "Galleys Complete", `LAYOUT_REQUEST` "Ready for Production"; OMP the same with `INDEX_COMPLETE` "Index Completed" and `INDEX_REQUEST` "Index Requested" before the two layout ones; OPS `EDITOR_ASSIGN_PRODUCTION` alone, named "Editor Assigned". The order was driven on this version by *Discussions* (its note td15). Subjects: `emails.layoutRequest.subject` "Submission {$submissionId} is ready for production at {$contextAcronym}", `emails.layoutComplete.subject` "Galleys Complete", `emails.indexRequest.subject` "Request Index", `emails.indexComplete.subject` "Index Galleys Complete", `emails.discussion.subject` "A message regarding {$contextName}". The role list is the stage's groups without the reviewers. Live-probed 2026-09-19 (Actors row 9, the assignment side effects, A2): the managers' group absent on the journal and press and offered on the preprint server; the layout task still there after "Galleys Complete", after a galley was added and, on the press, after publishing; the panel's "Delete" removing it with no confirmation and leaving the discussion row; a Layout Editor assigned with the message left empty receiving no mail and no Tasks row.

<a id="fn-k"></a>
**k** — The shortcut: `workflowConfigEditorialOJS.js` and `workflowConfigEditorialOPS.js` add `editor.submission.schedulePublication` ("Schedule For Publication"; OPS "Post the preprint") while `getActiveStage(submission).id === WORKFLOW_STAGE_ID_PRODUCTION`, with no test of the submission's or the version's status (A5, OPS3). Its `navigateToMenu` target `publication_titleAbstract` names no version: it changes the page and leaves the selected version, which `useWorkflowDataSubmissionPublication.js` sets to the newest when the panel opens and "All Versions" changes. The publish controls on the landing page, and their absence for the roles that may not publish, are *Publish, schedule & versions*'s and *Workflow screen & stage access*'s (Rule 17). That the button stands only while Production is active, for every reader of the editorial view, was driven on this version by *Workflow screen & stage access* (Rules 16, 18a); that it does nothing for a manager who is only the Author, by its Rule 20c. Live-probed 2026-09-19 (Rule 6, Actors row 4; all three apps): pressed by the manager, the assigned Layout Editor, the Designer, the recommend-only Section Editor and the Editor it landed on "Title & Abstract" under "Publication" ("Preprint" on OPS); the manager's landing offered "Schedule For Publication" (OJS), "Publish" (OMP) or "Post" (OPS), the others' no publish control; nothing is logged by the press.

<a id="fn-l"></a>
**l** — The author view: `workflowConfigAuthorOJS.js` defines `[WORKFLOW_STAGE_ID_PRODUCTION].getPrimaryItems` as `DiscussionManager` alone, with no secondary or action items; `workflowConfigAuthorOMP.js` redefines it as `WorkflowNotificationDisplay` then `DiscussionManager`; `workflowConfigAuthorOPS.js` defines an empty `WorkflowConfig` and a `PublicationConfig.discussions` entry mounting `DiscussionManager` for Production, listed for the author as the last page of the "Preprint" group (`useWorkflowNavigationConfigOPS.js::getPublicationItemsAuthor()`, label `submission.queries.production` "Discussions"), after "Galleys". The common items (note a) put the language line first and stop at the status box while the stage is not reached. Live-probed 2026-09-19 (Rule 12, Actors row 1; all three apps, from My Submissions): the discussions panel and nothing else of the stage's on the journal; on the press the "Awaiting approval." box above it; before the submission reaches Production the box "The Production stage has not yet been initiated."; Translator, Volume editor and Chapter Author refused by the editorial dashboard ("The current role does not have access to this operation.") and opening the same author view from My Submissions; on the preprint server the "Preprint" group alone, landing on "Title & Abstract"; after "Decline Submission" the preprint gone from "Active submissions" and opened by its address to the same pages under the bubble "Declined" with "Status: Unposted" and no decline text.

<a id="fn-m"></a>
**m** — OPS's Production entry: note a's OPS `getPrimaryItems` (no `FileManager`), and `WorkflowNotificationDisplay.vue` having no request on OPS (note d), so the component renders nothing; the preprint's files are the "Galleys" page's (*Galleys*). Live-probed 2026-09-19 (Rule 1, Rule 3e, OPS1; OPS): the manager's and the assigned Moderator's entry with one table, the discussions, the "Participants" panel and no notice heading; the "Preprint" group's "Galleys" page offering "Add galley".

<a id="fn-o"></a>
**o** — Log lines: the decision types' `getLog()` texts quoted in notes g and h, written by `lib/pkp/classes/decision/Repository.php::add()`, plus "An email has been sent: {subject}" when the email is not skipped (the log is *Submission activity log & notes*'). Live-probed 2026-09-19 (the decision side effects; OJS, OMP, OPS): the author's mail from the deciding editor and the two log rows; with "Skip this email" the decision's row under the manager's name and no email row, the author's inbox unchanged; on the preprint server "Your submission has been declined" and "{editor} declined this submission.", "We have reversed the decision to decline your submission" and "{editor} reversed the decision to decline this submission.", each with its "An email has been sent" row unless skipped.

<a id="fn-p"></a>
**p** — Template names on "Manage Emails": `mailable.decision.backToCopyediting.notifyAuthor.name` "Submission Sent Back to Copyediting" (`EDITOR_DECISION_BACK_FROM_PRODUCTION`, subject `emails.editorDecisionBackFromProduction.subject` "Your submission has been sent back to copyediting"); on OPS `mailable.decision.initialDecline.notifyAuthor.name` "Submission Declined" and `mailable.decision.revertInitialDecline.notifyAuthor.name` "Reinstate Submission Declined Without Review". The predefined messages are note j's email templates; a discussion's name is the subject the form sends (*Discussions*, Rule 21 and its settings, driven on this version). No passthrough key edits a template (scenarios.md). Live-probed 2026-09-19 (Settings bullet 2; all three apps, as the manager): the preprint server's list with "Submission Declined" ("This email notifies the author that their preprint has been declined and will not be posted.") and "Reinstate Submission Declined Without Review" ("This email notifies the author that a previous decision to decline their submission without review is being reverted."), with the subjects the body quotes; a subject edited there was what "Notify Authors" prefilled.

<a id="fn-q"></a>
**q** — Pointers and scope prose. The passages carrying this mark name features that describe their own screens and claim no screen of their own.

<a id="fn-s"></a>
**s** — Seeding for the scenarios: the seeded journal `publicknowledge` and roster accounts (passwords = username doubled), scratch submissions through `POST scenarios/submission` with submitter `author.alex`. A submission at Production: `decisions: ['sendExternalReview', 'accept', 'sendToProduction']` with one `reviewRounds` entry (a completed `reviewer.julia`; on the press add `series: 'monographs'`); on a scratch journal the same decisions with no `reviewRounds` entry, since its reviewers are throwaway. The `sendToProduction` decision computes the journal's notice rows for the editors assigned at that moment (note d), so an assigned editor in `participants` reads "Assign a user to create galleys…" on landing (confirmed 2026-09-19 on the `accept` and the `skipExternalReview` path alike, unlike the Copyediting notice). `editor.diana` is auto-assigned on both apps (sections ART and REV; series `monographs`) and `manager.maya` is the unassigned manager. Seeded submissions carry no files: a production ready file is uploaded through "Upload", and a submission that must arrive with a file gets one copyedited file uploaded on its Copyediting entry through "Copyedited Files" › "Upload/Select Files" › "Upload File" before "Send To Production" is recorded on screen. The notice box is read by its level-3 heading: "Notification" on the journal, "Awaiting approval." or "Catalog Management" on the press. A published submission: `published: true` (an OJS issue from the seed, `{volume: 1, number: 2, year: 2014}`); such an article carries no galley, so its assigned editor reads the galley notice on it (OJS2), on the press the seed writes the "Catalog Management" notice the screen's "Publish" writes, and on the preprint server it is the posted state. The roster holds no recommend-only assignment: the flag is set on screen through the Participants row's "Edit" › "Edit Assignment" before the read; a user seeded in `participants[]` is not offered by that submission's "Assign" form, so a scenario that assigns through the form leaves the user out of `participants[]`. Mail reads are scoped by recipient in Mailpit at `http://127.0.0.1:8025`, so an email scenario runs on a scratch context from `POST scenarios/context` with throwaway `users[]`. Never decide on a shared roster submission. Per scenario: 1 a Production seed with `sectioneditor.omar` in `participants` (`sectioneditor.ravi` on the press, whose series is not the monograph's, so the seed's row is his only assignment), flagged recommend-only on screen, and a second seed `published: true`, read as `editor.diana`, `manager.maya` and the flagged Section Editor; 2 a `['sendExternalReview', 'accept']` seed, `editor.diana` uploading one copyedited file first; 3 a scratch journal with throwaway `roles: ['editor']`, `['layoutEditor']` (two accounts) and `['author']`, the submission seeded with the throwaway author as `submitter` and the throwaway editor in `participants` (nobody is auto-assigned on a scratch journal, and the journal's notice shows only to an assigned editor), both Layout Editors assigned on screen, the no-mail control bounded by the second Layout Editor's email arriving; 4 a scratch journal with `['editor']` and `['author']`, the submission seeded at Copyediting the same way, one copyedited file uploaded and "Send To Production" recorded on screen before the test presses "Move To Copyediting"; 5 a Production seed read as `author.alex`, the control as `editor.diana`; 6 a Production seed whose newest version carries one galley, `galleys: [{label: 'PDF', file: <a fixture under apps/ojs/playwright/fixtures/files/>}]`, a key the scenario API does not offer yet (scenarios.md "Field shapes not built yet"; the harness step builds it before the suite runs), beside a second Production seed with none, both read as `editor.diana`; 7 a Production seed with `series: 'monographs'` and `layouteditor.leo` in `participants`, read as `editor.diana`, `manager.maya`, `layouteditor.leo` and `author.alex`, and a second seed `published: true`; 8 a submitted preprint on the preprint server's `publicknowledge` with `sectioneditor.ana` in `participants` (`role: 'sectionEditor'` seeds a Moderator; there is no `recommendOnly` key), flagged on screen, read as `manager.maya` and `sectioneditor.ana`, and a second seed `published: true`; 9 a scratch preprint server with throwaway `roles: ['manager']`, `['sectionEditor']` and `['author']`, one submitted preprint with the throwaway author as `submitter` and the throwaway Moderator in `participants`, and a second with `decisions: ['decline']` for the "Delete" bullet. The recipe is the tooling's: no screen shows it.

<a id="fn-t1"></a>
**t1** — Live-probed 2026-09-19 (Rules 3a–3c, OJS1; OJS): the assigned Section Editor reads "Notification" / "Assign a user to create galleys using the Assign link in the Participants list." on a submission just sent to production; after "Assign" with "Ready for Production" the box already reads "Awaiting Galleys." on the same page once the "Assign Participant" window closes, and on the next landing; a Layout Editor assigned with the message box empty leaves "Assign a user…" standing, on the same page and relanded; a discussion added from the panel's "Add" (the author as its other participant, no Layout Editor assigned) leaves the old text on the same page and reads "Awaiting Galleys." on the next landing; a galley added on the "Galleys" page ("Add galley" › "Create New Galley" › "Upload a File Ready for Publication") removes the box on the next landing, for the manager too; the galley deleted brings "Awaiting Galleys." back on the next landing. The unassigned manager reads nothing in any state. The press read "Awaiting approval." and the preprint server nothing throughout.

<a id="fn-t2"></a>
**t2** — Live-probed 2026-09-19 (Rule 2; OJS): "Send To Production" recorded on screen on a submission accepted from review and on one accepted without review, and seeded on the same two paths: the assigned Section Editor read "Assign a user to create galleys…" on all four.

<a id="fn-t3"></a>
**t3** — Live-probed 2026-09-19 (Rule 3d; OMP): the states of note f, read as the assigned Series editor, the unassigned Press Manager, the assigned Layout Editor and Indexer and the Author; published on screen through "Schedule For Publication" › "Title & Abstract" › "Publish". The states after publishing, scheduling, "Unschedule" and "Unpublish" were driven on this version (note f).

<a id="fn-t4"></a>
**t4** — Live-probed 2026-09-19 (Rule 4; OJS and OMP): the findings of note e; the notice unchanged before and after two uploads and two deletions, on the same page and relanded.

<a id="fn-t7"></a>
**t7** — Live-probed 2026-09-19 (Rule 9; OPS): the decline of note h; the assigned Moderator's entry offering "Post the preprint" and "Decline Submission" while queued and "Post the preprint" and "Revert Decline" while declined.

<a id="fn-t8"></a>
**t8** — Live-probed 2026-09-19 (Rule 11, Actors row 8; OPS): the offers, the dialog and the aftermath of note i, on two servers.

<a id="fn-t9"></a>
**t9** — Live-probed 2026-09-19 (Actors row 6, A1; OPS, two servers): the recommend-only Moderator of note h opened the preprint to the panels and "Post the preprint" alone, with no error dialog.

<a id="fn-v1"></a>
**v1** — to drive: as each of these, open the "Production" entry of a submission at Production from the editorial dashboard, on a journal and a press: a Production editor not assigned to it; a Production editor assigned to it; a Journal Manager assigned to it only as its Copyeditor; an assigned Copyeditor. Record the headings, the buttons and any no-access box: does the unassigned Production editor get the Journal Manager's screen, and do the manager assigned as Copyeditor and the Copyeditor get "You don't currently have access to that stage of the workflow." and none of the panels? On a preprint server, as the assigned Editorial Board Member: the "Error" dialog and the list behind it. As Translator (a press: Volume editor and Chapter Author too): refused by the editorial dashboard, and which panels from My Submissions? Code: notes a and b.

<a id="fn-v2"></a>
**v2** — to drive: as the assigned Section Editor and as the unassigned manager, open the "Production" entry on a journal, a press and a preprint server. Record the order from the top of the main column (is "Current Submission Language: {language}" the first line, then the notice box, "Production Ready Files" with its description, "Production Discussions"?), the heading of the discussions panel on a preprint server ("Discussions"?), and where the buttons stand (at the top of the right-hand column, above "Participants"?), their labels ("Schedule For Publication", "Back To Copyediting"; "Post the preprint", "Decline Submission") and which one is highlighted. Is "Preview" in the header? Code: note a.

<a id="fn-v3"></a>
**v3** — to drive: on a journal, as an editor assigned to a submission at Production with no galley, record the notice box on the same page and again after opening the workflow anew, after each of: a Layout Editor assigned with the message left empty; one assigned with "Ready for Production"; on another submission, a discussion added with "Add discussion" and no Layout Editor assigned, then that discussion deleted; a galley added on the "Galleys" page, then deleted. Which of them change the box at once and which only when the workflow is next opened? Also: does an editor assigned at Production with the message left empty read a notice at all? Code: note d; *Discussions*, note td38, saw the panel's half on this version.

<a id="fn-v4"></a>
**v4** — to drive: on a journal and a press, tick "This participant is only allowed to recommend an editorial decision…" for the assigned Section Editor, then open "Production" as that person, with and without a deciding editor beside them. Are "Upload", "Schedule For Publication" and "Assign" there, with no "Back To Copyediting" and no "Recommend…" control, and does a journal show them the notice box? On a preprint server the same for the Moderator: "Post the preprint" alone? Code: note c.

<a id="fn-v5"></a>
**v5** — to drive: as the Section Editor and as the Layout Editor, on a journal and a press, open the menu of a row in "Production Ready Files", for a Word file, a Markdown file and a PDF. Is it "Edit", "More Information" and "Delete", in this order and nothing else, for each file and for the Journal Manager too? Code: note e.

<a id="fn-v6"></a>
**v6** — to drive: in each app, as the manager, the assigned Section Editor (Moderator) and the assigned Layout Editor, press "Schedule For Publication" ("Post the preprint") on "Production": which page opens, under which version, with which status line and publishing buttons? Then select "Production" again: is everything as before? With two versions, choose Version 1 under "All Versions" on "Title & Abstract", select "Production" and press the button: does the page show Version 1, and Version 2 after the workflow is opened anew? On a submission in Copyediting, and on one sent back from Production: is the button absent from "Production"? Code: note k.

<a id="fn-v7"></a>
**v7** — to drive: on a journal and a press, as the assigned Section Editor, press "Back To Copyediting" and record it. The wizard's heading and its pages (is "Notify Authors" the only one?), the closing window's title and text, then the bubble, the two file lists, the buttons ("Send To Production" and "Cancel Copyediting"?) and any notice box on "Copyediting". Repeat on a scheduled submission: does it stay "Scheduled"? Code: note g.

<a id="fn-v8"></a>
**v8** — to drive: after v7, and on a submission in Copyediting never sent to production, open "Production" as the Section Editor, the manager and the Layout Editor. Is it the language line, the box "The Production stage has not yet been initiated." and "Participants" alone, with no button, no file list and no discussions panel, and who gets "Assign"? Then "Send To Production" with one newly uploaded copyedited file: are the earlier files back beside the new row? Code: notes a and g.

<a id="fn-v9"></a>
**v9** — to drive: publish a submission from Production in each app and open "Production" as the manager, the assigned Section Editor (Moderator) and the Layout Editor. Record the box above the panels, what stands between it and the file list, and the buttons: a journal "Schedule For Publication" alone; a press that and "Back To Copyediting", and what recording it ends on; a preprint server "Post the preprint" alone? Then "Unpublish" ("Unpost") and read the buttons again. Then a journal article and a monograph published while in Copyediting: does "Production" read "The Production stage has not yet been initiated." with no button? Code: notes c and k.

<a id="fn-v10"></a>
**v10** — to drive: in each app, press "Assign" on "Production" as the manager. The window's title, the roles its role filter lists, the label over the drop-down of messages and its entries in order, the first one blank. Is the preprint server's second entry "Editor Assigned", and are its managers among the roles? Code: note j.

<a id="fn-v11"></a>
**v11** — to drive: as the Author, from My Submissions, open "Production" on a journal and a press, at Production and before it is reached: is it the language line and "Production Discussions" (on a press the notice box between them), and before that the line and "The Production stage has not yet been initiated." alone? On a preprint server: the entries of the side menu in order, the last one's name ("Discussions"?), its panel's add control ("Add discussion"?), and the same pages after "Decline Submission". Code: note l.

<a id="fn-v12"></a>
**v12** — to drive: after "Back To Copyediting", once with the email sent and once with "Skip this email": the author's mail (subject "Your submission has been sent back to copyediting"?) and the new Activity Log lines, with the name they carry. Code: notes g, o and p.

<a id="fn-v13"></a>
**v13** — to drive: on a journal, as the assigned editor, assign one Layout Editor with "Ready for Production" and a second with the message left empty. For the first: the email's sender, subject ("Submission {id} is ready for production at {initials}"?) and last lines, with where their links lead; the rows of their Tasks panel, word for word; the name of the new row in "Production Discussions", and whether it is listed before the page is loaded again. For the second: no email and no Tasks row? Then send "Galleys Complete" back with "Notify", add a galley and publish: is the layout task still in the Tasks panel, and does its "Delete" remove it? Code: note j.

<a id="fn-v14"></a>
**v14** — to drive: on a press, assign an Indexer with "Index Requested": the email's subject ("Request Index"?) and the Tasks rows; then have the Indexer send "Index Completed" with "Notify": the subject ("Index Galleys Complete"?), and is the index task still there? Code: note j.

<a id="fn-v15"></a>
**v15** — to drive: in each app, as the manager, on Settings › Users & Roles › Roles, read the "Production" column. Are the boxes of the Journal Manager, the Editor and the Production editor greyed, which of them are ticked, and what does "Edit" on the Journal Manager's row show under "Stage Assignment"? Which roles have the box ticked by default? Tick the Copyeditor's box in the list: the message, the assigned Copyeditor's "Production" entry, and "Copyeditor" in the "Assign" form; untick it again. Code: note b.

<a id="fn-v16"></a>
**v16** — to drive: on a journal and a press, as the manager, open Settings › Workflow › "Emails" › "Add and edit templates": is "Submission Sent Back to Copyediting" listed, and with which subject? Change the subject, then press "Back To Copyediting": is the changed one prefilled on "Notify Authors"? Code: note p.

<a id="fn-v17"></a>
**v17** — to drive: on the same page open "Discussion (Production)": are the predefined messages of Actors row 9 listed there? Change the subject and the body of "Ready for Production" and choose it in the "Assign" form: is the body prefilled in "Message", and is the subject that of the assignee's email and the name of the discussion? Code: notes j and p.

<a id="fn-a1"></a>
**f-a1** — Note c: `checkDecisionPermissions()` grants no decision to a recommend-only user on this stage; the review stages' recommendation controls are absent from `[WORKFLOW_STAGE_ID_PRODUCTION]`; the "Upload", "Schedule For Publication" and "Assign" offers are notes e, k and j. Live-probed 2026-09-19: the panels, the three offers and no decision button on OJS and OMP, beside a deciding editor and alone, the OJS entry also carrying the "Assign a user to create galleys…" notice; on OPS the panels and "Post the preprint" alone. This version's drive is note v4.

<a id="fn-a2"></a>
**f-a2** — `PKPStageParticipantNotifyForm.php` creates `NOTIFICATION_TYPE_LAYOUT_ASSIGNMENT` on `LAYOUT_REQUEST` and `NOTIFICATION_TYPE_INDEX_ASSIGNMENT` on `INDEX_REQUEST`; its `LAYOUT_COMPLETE` and `INDEX_COMPLETE` branches only log, although the comment above the switch reads "remove the INDEX_ and LAYOUT_ tasks if a user has sent the appropriate _COMPLETE email"; no code path deletes the rows. Live-probed 2026-09-19: the task survived "Galleys Complete", a galley and publishing on both apps, the index task the same on the press; only the panel's "Delete" removed it. This version's drive is notes v13 and v14.

<a id="fn-a3"></a>
**f-a3** — `lib/pkp/classes/decision/Repository.php::getSubmissionNotificationTypes()` returns the notice pairs for `Decision::ACCEPT` and `Decision::SEND_TO_PRODUCTION` only; `Decision::BACK_FROM_PRODUCTION` falls through to an empty list, so nothing recomputes the notices until something else on that stage does (note d). Live-probed 2026-09-19: after the return the Copyediting entry showed no "Notification" box to the assigned Section Editor or the manager, on the skip-review path and on a submission that had read "Assign a copyeditor…" before "Send To Production". This version's drive is note v7.

<a id="fn-a5"></a>
**f-a5** — to drive: open "Production" on a scheduled submission, a published one and a posted preprint, as the manager and as the assigned Section Editor (Moderator), and press "Schedule For Publication" ("Post the preprint"): the "Status:" line of the page that opens and the buttons on its right ("Unschedule"; "Unpublish" and "Create New Version"; "Unpost" and "Create New Version"; none for the Section Editor)? Code: note k; the button tests the active stage only, and publishing, posting and scheduling do not change the stage. Live-probed 2026-12-24 (scheduled, all three apps; published, OJS and OMP): the button offered, the landing "Status: Scheduled" with "Unschedule" or "Status: Published" with "Unpublish" for the manager, neither for the editor.

<a id="fn-ojs1"></a>
**f-ojs1** — `PKPEditingProductionStatusNotificationManager::updateNotification()`, the `WORKFLOW_STAGE_ID_PRODUCTION` branch (note d): the "production user assigned" test is whether a `PKP\query\Query` exists for the submission at that stage; no stage-assignment or user-group check enters it. Live-probed 2026-09-19 (note t1): the empty-message assignment kept "Assign a user…", the discussion alone read "Awaiting Galleys.". On this version *Discussions* saw the first discussion saved move the box, whoever its participants (its note td38).

<a id="fn-ojs2"></a>
**f-ojs2** — Note d: `updateNotification()` tests the latest publication's representations and the stage's discussions and never the publication's status, and the "Production" entry of a published submission mounts the same box. Live-probed 2026-09-19 on OJS, two seeded published articles (`published: true` seeds no galley): the assigned Section Editor read "Notification" / "Assign a user to create galleys using the Assign link in the Participants list." between "Submission published." and the file list, and again after "Unpublish" on screen; the unassigned manager read none. Publishing a galley-less article on screen, rather than by seed, was not driven. This version's drive is note v9.

<a id="fn-omp1"></a>
**f-omp1** — Note f: the press's box asks for the approve-submission pair, the journal's for the editing-production pair, and `PKPApproveSubmissionNotificationManager` writes its rows with no user id. Live-probed 2026-09-19 (note t3): every role's view on the unpublished monograph, the author's included; "Catalog Management" after publishing on screen and on a seed-published monograph.

<a id="fn-omp2"></a>
**f-omp2** — Note f: `PKPApproveSubmissionNotificationManager::updateNotification()` decides by the current publication's `datePublished`, and `lib/pkp/classes/publication/Repository.php::unpublish()` sets the status and leaves the date, so the call on unpublish keeps `NOTIFICATION_TYPE_VISIT_CATALOG`. Driven on this version 2026-12-24 (*Publish, schedule & versions*, note w): "Catalog Management" after "Unpublish", after "Unschedule" and after the date was emptied; seen on it 2026-12-23 too, in passing, during the drive of *Workflow screen & stage access*. Live-probed 2026-09-19 on OMP, two monographs: after "Unpublish" the assigned Series editor, the unassigned Press Manager and the author read "Catalog Management" with the bubble back at "Production".
Issue report: [pkp-e2e#744](https://github.com/pkp/e2e/issues/744) ([docs/issues/U70-A6-unpublished-book-notice-still-approved.md](../../../../docs/issues/U70-A6-unpublished-book-notice-still-approved.md)), shared with [Catalog management A6](U70-catalog-management.md#a6).

<a id="fn-ops1"></a>
**f-ops1** — Notes a, d and m: `workflowConfigEditorialOPS.js` mounts no `FileManager` at Production and `WorkflowNotificationDisplay.vue` has no request on OPS; `PublicationConfig.galleys` mounts `GalleyManager`. Live-probed 2026-09-19 (note m): the entry with one table, the discussions, "Participants" and no notice heading, for the manager and the assigned Moderator; the "Galleys" page under "Preprint" offering "Add galley"; the journal and press entries with "Production Ready Files" beside the discussions as the control. This version's drive is note v2.

<a id="fn-ops2"></a>
**f-ops2** — `ops/classes/decision/types/RevertDecline.php` inherits `RevertInitialDecline::getCompletedMessage()`, which reads `editor.submission.decision.revertInitialDecline.completed.description` ("…is now active in the submission stage…", lib/pkp's `submission.po`, no OPS override), and the mailable's name key `mailable.decision.revertInitialDecline.notifyAuthor.name` ("Reinstate Submission Declined Without Review", lib/pkp's `manager.po`, no OPS override; OPS overrides the decline mailable's name to "Submission Declined" and its description, but not this one). Live-probed 2026-09-19: the closing text verbatim; Settings › Workflow › Emails listing "Reinstate Submission Declined Without Review" with the description "This email notifies the author that a previous decision to decline their submission without review is being reverted." and "Submission Declined" with "This email notifies the author that their preprint has been declined and will not be posted.". The texts are the same on this version.
Issue report: [pkp-e2e#916](https://github.com/pkp/e2e/issues/916) ([docs/issues/U33-OPS2-preprint-revert-decline-names-submission-stage.md](../../../../docs/issues/U33-OPS2-preprint-revert-decline-names-submission-stage.md)).

<a id="fn-ops3"></a>
**f-ops3** — Note h: the OPS `getActionItems` guards the shortcut with `getActiveStage(submission).id === WORKFLOW_STAGE_ID_PRODUCTION` only, and `Decline` sets `STATUS_DECLINED` without a stage change. Live-probed 2026-09-19: on a declined preprint the manager's entry offered "Post the preprint" beside "Revert Decline" and "Delete", and pressing it landed on "Preprint: Title & Abstract" with "Status: Unposted" and "Post"; nothing posted. The Moderator's landing on the same page, deciding or recommend-only, offered no "Post" (*Publish, schedule & versions*, its A2).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Production stage (editorial view): notice box, Production Ready Files, discussions | workflow → "Production" menu entry | AFFW-364, 365, 366 |
| Production stage: Participants panel | workflow → "Production" → right column | AFFW-367 |
| "Schedule For Publication" shortcut and "Back To Copyediting" | workflow "Production" → right column, above "Participants" | AFFW-368, 369 |
| Production stage (editorial view, preprint server): notice slot and discussions | workflow → "Production" | AFFW-370 |
| "Post the preprint", "Decline Submission", "Revert Decline", "Delete" (preprint server) | workflow "Production" → right column, above "Participants" | AFFW-371, 372, 373, 374 |
| Production stage (author view): discussions (journal); notice and discussions (press) | My Submissions → View → "Production" | AFFW-375 · AFFW-376 |
| "Discussions" page (preprint server, author view) | My Submissions → View → "Preprint" › last page | AFFW-429 |
| "Change decision" link | registered in the preprint server's workflow page, mounted by no config: dead candidate (`docs/tracking/UNASSIGNED.md`) | AFFW-243 |
| Notice box texts and the assignee's tasks | workflow "Production" notice box; header Tasks panel | NOTIF-045 · NOTIF-044 · NOTIF-033 · NOTIF-034 |
| Legacy production-ready files grid | mounted by no screen; the Vue list above is the live surface (`docs/tracking/UNASSIGNED.md`) | GRID-022 |
| Legacy proof files selection grid | OMP's publication-format window only (*Publication formats & proof terms*); unreachable on a journal or preprint server (`docs/tracking/UNASSIGNED.md`) | GRID-023 |

## Reference — code anchors

- `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js` · `workflowConfigEditorialOMP.js` (no production-stage override) · `workflowConfigEditorialOPS.js` (production override: no file list; decline, revert, delete) — panels, notice component and buttons
- `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigAuthorOJS.js` · `workflowConfigAuthorOMP.js` · `workflowConfigAuthorOPS.js` (`PublicationConfig.discussions`) — the author view
- `lib/ui-library/src/pages/workflow/composables/useWorkflowNavigationConfig/useWorkflowNavigationConfigOJS.js` · `useWorkflowNavigationConfigOPS.js` — the "Production" entry, the "Title & Abstract" target, the author's "Discussions" page
- `lib/ui-library/src/pages/workflow/components/primary/WorkflowNotificationDisplay.vue` — the notice box · `components/action/WorkflowActionChangeDecision.vue` · `WorkflowPageOPS.vue` (AFFW-243, never mounted) · `WorkflowPage.vue` (where the buttons stand)
- `lib/ui-library/src/pages/workflow/composables/useWorkflowActions.js` (`workflowDeleteSubmission`) · `useWorkflowDecisions.js` · `useWorkflowMenu.js` (`navigateToMenu`) · `useWorkflowPermissions.js` · `useWorkflowDataSubmissionPublication.js` (the selected version)
- `lib/ui-library/src/managers/FileManager/useFileManagerConfig.js` (`PRODUCTION_READY_FILES`) · `useFileManagerActions.js`
- `lib/ui-library/src/managers/DiscussionManager/DiscussionManager.vue` · `lib/pkp/controllers/grid/queries/QueriesGridHandler.php` — the "Production Discussions" panel and its notice recompute
- `lib/ui-library/src/composables/useCurrentUser.js` (`hasCurrentUserAtLeastOneAssignedRoleInStage`, `…InAnyStage`) · `useSubmission.js` (`getActiveStage`, `isDecisionAvailable`, `hasNotSubmissionStartedStage`) · `lib/pkp/classes/submission/maps/Schema.php` (`currentUserAssignedRoles`, `checkDecisionPermissions()`, `availableEditorialDecisions`)
- `classes/submission/maps/Schema.php::getAvailableEditorialDecisions()` (OJS, OMP, OPS) · `classes/decision/Repository.php` (OJS, OMP, OPS; `getDecisionTypesMadeByRecommendingUsers()`, A1)
- `lib/pkp/classes/decision/types/BackFromProduction.php` · `InitialDecline.php` · `RevertInitialDecline.php` · `ops/classes/decision/types/Decline.php` · `RevertDecline.php` · `lib/pkp/classes/decision/Repository.php::getSubmissionNotificationTypes()` (A3)
- `lib/pkp/classes/mail/mailables/DecisionBackFromProductionNotifyAuthor.php` · `DecisionInitialDeclineNotifyAuthor.php` · `DecisionRevertInitialDeclineNotifyAuthor.php`
- `lib/pkp/classes/notification/managerDelegate/PKPEditingProductionStatusNotificationManager.php` · `PKPApproveSubmissionNotificationManager.php` · `omp/classes/notification/managerDelegate/ApproveSubmissionNotificationManager.php` · `lib/pkp/classes/notification/PKPNotificationManager.php` · `classes/notification/NotificationManager.php` (OJS, OMP, OPS)
- `lib/pkp/controllers/grid/users/stageParticipant/StageParticipantGridHandler.php` · `form/AddParticipantForm.php` · `form/PKPStageParticipantNotifyForm.php` (`LAYOUT_REQUEST`, `INDEX_REQUEST`, `LAYOUT_COMPLETE`, `INDEX_COMPLETE`, A2) · `registry/emailTemplates.xml` (OJS, OMP, OPS)
- `lib/pkp/controllers/grid/files/productionReady/ProductionReadyFilesGridHandler.php` (GRID-022, unmounted) · `lib/pkp/controllers/grid/files/proof/ManageProofFilesGridHandler.php` · `templates/controllers/grid/files/proof/manageProofFiles.tpl` · `omp/controllers/grid/catalogEntry/PublicationFormatGridHandler.php` (GRID-023) · `ojs/controllers/grid/articleGalleys/ArticleGalleyGridHandler.php` · `ops/controllers/grid/preprintGalleys/PreprintGalleyGridHandler.php` — the galley-side notice recompute
- `lib/pkp/api/v1/_submissions/PKPBackendSubmissionsController.php::delete()` · `lib/pkp/classes/submission/Repository.php::canCurrentUserDelete()` · `lib/pkp/api/v1/submissions/PKPSubmissionController.php::submit()` · `omp/classes/publication/Repository.php` (the press notice's triggers)
- `registry/userGroups.xml` (OJS, OMP, OPS) — stage sets and permission levels · `ops/classes/core/Application.php::getApplicationStages()`
- Locale: `lib/pkp/locale/en/{editor,submission,notification,emails,manager,common}.po`; `ojs/locale/en/locale.po` (`notification.type.assignProductionUser`, `awaitingRepresentations`); `omp/locale/en/locale.po` (the approval and catalog notices); `ops/locale/en/editor.po` (`editor.submission.schedulePublication` "Post the preprint"); the apps' own `emails.po` and `manager.po` (the predefined messages' subjects and names)
- App divergence points checked: OMP's editorial config adds no production entry (the journal's roster), its author config adds the notice, and it offers "Back To Copyediting" on a published monograph; OPS's editorial config replaces the primary items and the buttons and inherits the Participants panel; OPS's author config has no stage entry and mounts the discussions under the "Preprint" group; OPS's two decision types subclass lib/pkp's initial-decline pair with the stage changed and inherit their wording (OPS2)
