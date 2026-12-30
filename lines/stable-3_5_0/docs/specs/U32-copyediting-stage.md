---
name: copyediting-stage
status: verified
---

# Copyediting stage {OJS OMP}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

An accepted submission stops at the **Copyediting stage** before production.
Here the editor hands the accepted text to a Copyeditor: the files that came
out of review are listed as draft files, the Copyeditor uploads the polished
versions as copyedited files, and the author follows the work and answers
questions in the stage's discussions. When the copyedited files are ready,
the editor sends the submission on to Production with one decision; if the
acceptance was a mistake, a second decision cancels the copyediting and
sends the submission back. <sup>td5</sup>

This spec covers the Copyediting-stage screen itself: which panels, notices
and decision buttons each role is offered, what the two file lists hold, and
what each decision does to the submission. The guided wizard behind every
decision button (its email page and its file page) belongs to *Editorial
decision recording*; the file lists' upload and edit windows to *Submission
files*; the Participants panel to *Stage participants*; the discussions panel
to *[Discussions](U37-tasks-and-discussions.md)*. Who may open a submission's
workflow at all is
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access).
<sup>q</sup>

A preprint server installs a single-stage workflow: a preprint's workflow
menu lists "Production" alone, its Roles settings screen installs no
Copyeditor role, and none of the panels, notices or decision buttons in this
file appear there [OPS1](#ops1). <sup>k</sup> <sup>td22</sup>

## Actors & permissions

Who may **open** the Copyediting stage at all is the shared workflow gate,
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access): a
Journal Manager, an Editor or a Production editor reaches it on every
submission, unless assigned to that submission in some other role, and then
with that role's stages (for one who is its Author see
[→ a manager who is the submission's Author](U24-workflow-screen-and-stage-access.md#author-manager));
every other role only on submissions they are assigned to, and only when
their role's stage set includes Copyediting. By default that set includes
Copyediting for Production editor, Section Editor, Guest Editor, Copyeditor,
Marketing and sales coordinator, Author and Translator, and on a press for
Volume editor and Chapter Author too; Layout Editor, Proofreader, Designer,
Indexer and Funding Coordinator are turned away with the no-access box.
Translator, Volume editor and Chapter Author are author-level roles: the
editorial dashboard refuses them ("The current role does not have access to
this operation.") and they open the stage from My Submissions, in the author
view (Rule 11). "Assigned editors" below means Journal Managers, Editors,
Production editors (a manager-level role: the Roles screen lists it at the
permission level "Journal Manager", on a press "Press Manager") and Section
and Guest Editors listed on this stage's Participants panel. The rows record
what each role is offered **on** the screen once it is open. <sup>a</sup>
<sup>b</sup> <sup>td2</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See the stage's panels** ("Draft Files", "Copyediting Discussions", "Copyedited Files", "Participants"; Rule 1) | • Site Administrator (holding Journal Manager in the journal; without it see [→ Workflow screen & stage access A8](U24-workflow-screen-and-stage-access.md#a8)); Journal Manager; Editor; Production editor: every submission<br>• Assigned Section Editor, Guest Editor, Copyeditor, Marketing and sales coordinator: their assigned submissions<br>• Author, and Translator, Volume editor and Chapter Author alike: their own submission, in the author view, which shows "Copyediting Discussions" and "Copyedited Files" only (Rule 11) <sup>a</sup> <sup>td2</sup> |
| **See the notice box** ("Assign a copyeditor using the Assign link in the Participants list." / "Awaiting Copyedits."; Rule 3) | • Assigned editors, on this stage, while the notice's condition holds (Rule 3); on a submission accepted without review, on a press from Internal Review, or moved back from Production, no notice shows on arrival (Rule 3a) [A6](#a6). A Section Editor whose participation is limited to recommendations reads the notice like the Editor beside them; an Editor or Section Editor assigned on this stage through "Assign" with no message reads none ⚠ [A11](#a11)<br>• A Journal Manager, Editor or Production editor who is not assigned to the submission: no notice, although the panels show; but an Editor taken off the submission with "Remove" keeps the notice they had ⚠ [A15](#a15)<br>• Copyeditor and the other assistants; Author: never <sup>d</sup> <sup>td6</sup> |
| **Add to and manage "Draft Files"** ("Upload/Select Files" above the list; "Edit", "More Information" and "Delete" in a row's menu; Rules 4–5) | • Site Administrator (holding Journal Manager in the journal); Journal Manager; Editor; Production editor: every submission<br>• Assigned Section Editor, Guest Editor, Copyeditor and the other assistants who reach the stage: their assigned submissions<br>• Author: never; the list is not shown in the author view (Rule 11) <sup>e</sup> <sup>td8</sup> |
| **Add to and manage "Copyedited Files"** (the same controls; Rule 6) | • The same roles as the row above<br>• Author: reads the list and can download a file by its name; no "Upload/Select Files", no row menu (Rule 11) <sup>f</sup> <sup>td8</sup> |
| **Record "Send To Production"** (Rule 8) | • [Deciding editors](GLOSSARY.md#roles-and-access), while Copyediting is the active stage<br>• A Journal Manager assigned to the submission as its Copyeditor is shown the button and then refused ⚠ [A14](#a14); so is one who is its Author ([→ Workflow screen & stage access A13](U24-workflow-screen-and-stage-access.md#a13))<br>• Recommending editors: no decision buttons and no recommendation controls on this stage ⚠ [A5](#a5)<br>• Copyeditor and the other assistants; Author: never <sup>c</sup> <sup>td3</sup> |
| **Record "Cancel Copyediting"** (Rule 9) | • The same deciding editors, at the same time, and the same refusals [A14](#a14); the button and the decision page it opens read "Cancel Copyediting" whatever stage the submission goes back to (Rule 9) [A1](#a1) <sup>c</sup> <sup>td3</sup> |
| **Assign a participant** ("Assign" on the Participants panel) | • Owned by *Stage participants*. On this stage the "Assign Participant" form offers the roles whose stage set includes Copyediting, Copyeditor among them, but never Journal Manager; its drop-down "Choose a predefined message to use, or fill out the form below." opens blank and offers "Discussion (Copyediting)" and "Request Copyedit", and the latter is what raises the Copyeditor's task and email (Side effects). "Cancel" after a user is chosen closes the form without a question and assigns nobody; the window's back arrow ("Close") first asks "The data on this form has changed. Do you wish to continue without saving?" <sup>j</sup> <sup>td4</sup> |
| **Open or answer a discussion** ("Copyediting Discussions") | • Owned by *[Discussions](U37-tasks-and-discussions.md)*. The panel is shown to every role that opens the stage, the Author included (Rules 1, 11) <sup>a</sup> <sup>td2</sup> |

## Fields & validation

N/A. The Copyediting stage's own surfaces are panels, notices and buttons;
the forms they open belong to the features Purpose names (this spec says
what the "Upload/Select Files" window lists, Rule 5). <sup>q</sup>

## Rules & state

<a id="panels"></a>
1. **What the screen shows.** When a submission at Copyediting is opened at
   that stage, the editorial view shows, top to bottom: the notice box when
   one applies (Rule 3); the **"Draft Files"** list, described under its
   heading as "These are files from the review stage which are to be
   copyedited"; the **"Copyediting Discussions"** panel; and the
   **"Copyedited Files"** list, described as "These are edited files that
   will be taken to the production stage". The right-hand column begins with
   the decision buttons, "Send To Production", highlighted, then "Cancel
   Copyediting", in red (Rules 8–9), and the **"Participants"** panel stands
   below them. Neither a journal nor a press shows a "Schedule For
   Publication" shortcut on this stage; both carry one on Production, and
   the publication pages are reached from the workflow's side menu instead.
   The header's "Preview" button while the submission sits here is
   [→ the header buttons](U24-workflow-screen-and-stage-access.md#stage-label).
   <sup>a</sup> <sup>m</sup> <sup>td1</sup>
<a id="arrival"></a>
2. **How a submission arrives.** A submission reaches Copyediting through
   "Accept Submission" on the review stage (on a press, on Internal or
   External Review) or "Accept and Skip Review" on the Submission stage
   (see *Review stage & rounds*, *[Submission
   stage](U25-submission-stage.md#send-to-review)*). The files ticked on
   that decision's "Select Files" page appear in "Draft Files" (Rule 4):
   "Accept Submission" offers the round's "Revisions" alone (a file in
   "Files for Review" is not offered, so with no revision uploaded "Draft
   Files" starts empty), "Accept and Skip Review" offers the "Submission
   Files". On a press's Internal Review the page's "Revisions" reads "No
   items found." whatever the round's "Revisions Uploaded" holds, and
   "Draft Files" starts empty
   ⚠ [→ Internal Review stage OMP2](U71-internal-review-stage.md#omp2).
   A submission sent to Production can also come back here through that
   stage's "Back To Copyediting" decision
   ([→ Production stage](U33-production-stage.md#move-to-copyediting)).
   The stage bubble under the title reads "Copyediting", and no
   status box is shown while the submission is active here
   ([→ the status box](U24-workflow-screen-and-stage-access.md#status-box)).
   On a submission accepted from a journal's review round or a press's
   External Review, the notice box of Rule 3 takes that slot on arrival;
   after "Accept and Skip Review", a press's "Accept Submission" on
   Internal Review, or "Back To Copyediting", nothing does [A6](#a6).
   <sup>g</sup> <sup>td5</sup>
<a id="notices"></a>
3. **The notice box.** Above "Draft Files", an assigned editor (Actors)
   sees one framed notice or none, on a submission accepted from a
   journal's review round or a press's External Review (3a covers the
   other decisions that bring a submission here). A message sent from the
   "Assign" form or with a person's "Notify" on the "Participants" panel
   changes it on the same page, and so does "OK" in the "Upload/Select
   Files" window of "Copyedited Files" (3c); a discussion added to or
   deleted from the panel below is read the next time the workflow is
   opened: <sup>d</sup> <sup>td6</sup>
   - 3a. **"Assign a copyeditor using the Assign link in the Participants
     list."** while no discussion exists on this stage and no file has been
     added to "Copyedited Files". After three of the decisions that bring a
     submission here (Rule 2), the assigned editors see no notice box
     ⚠ [A6](#a6):
     - "Accept and Skip Review": none on landing, nor after a reload,
       nor after a further editor is assigned through "Assign" with no
       message;
     - on a press, "Accept Submission" on Internal Review: none on
       landing, nor after a reload;
     - "Back To Copyediting" on the Production stage, on a submission with
       no copyedited file, whether or not a discussion stands on this
       stage: none on landing, nor after a reload.

     After any of the three, the notice starts, and follows 3a to 3d from
     then on, with the first of these: <sup>td6</sup>
     - on the same page: a message sent from "Assign", a participant
       removed, or "OK" in the "Upload/Select Files" window of "Copyedited
       Files";
     - the next time the workflow is opened: a discussion saved or deleted,
       or "Add discussion" left by "Close" (3d).
   - 3b. **"Awaiting Copyedits."** once a discussion exists on this stage
     and "Copyedited Files" is still empty, except on a submission just
     moved back from Production (3a). The message of the "Assign" form, or
     of a person's "Notify", opens such a discussion, whichever predefined
     message was chosen. The notice follows the discussion, not the
     assignment: a Copyeditor assigned with no predefined message chosen
     and the message box left empty leaves 3a standing, and a discussion
     opened with no Copyeditor assigned flips it to 3b ⚠ [A3](#a3).
     <sup>td6</sup>
   - 3c. **No notice** once a file has been added to "Copyedited Files" and
     its "Upload/Select Files" window closed with "OK", or once the
     submission has left the stage (Rule 10). When the window is left by
     "Cancel" or "Close" instead, the uploaded file is in the list and
     "Assign a copyeditor…" stays ⚠ [A16](#a16). Deleting the last
     copyedited file does not by itself bring the notice back, on the same
     page or when the workflow is opened again ⚠ [A7](#a7). <sup>td6</sup>
   - 3d. **Deleting the stage's last discussion**, while "Copyedited Files"
     is empty, brings "Assign a copyeditor using the Assign link in the
     Participants list." for every assigned editor the next time the
     workflow is opened, on a submission accepted without review too. While
     an unsaved discussion's "—" row
     ([→ the unsaved row](U37-tasks-and-discussions.md#unsaved-row)) stands,
     the editors go on reading what they read before: no notice where none
     had started (3a), and "Awaiting Copyedits." even when the last saved
     discussion is deleted. Once the row is gone, by "Delete", "Close", a
     reload or the tab closed, and no saved discussion is left, "Assign a
     copyeditor…" shows the next time the workflow is opened.
     <sup>d</sup> <sup>td7</sup>

   The notice is the editor's own: a Journal Manager who is not assigned to
   the submission sees the panels with no notice; an Editor removed from it
   is the exception [A15](#a15). <sup>d</sup> <sup>td6</sup>
<a id="draft-files"></a>
4. **"Draft Files".** The list holds the files to be copyedited. Each row
   shows the file's number ("No"), "File Name", "Date uploaded" and "Type",
   and, for the roles Actors names, a row menu ("More Actions") offering
   "Edit", "More Information" and "Delete"; "Delete" asks
   "Are you sure you wish to delete this item? This action cannot be
   undone." in a "Delete" dialog with "OK" and "Cancel", and after "OK" the
   row is gone and the message "Removed file." shows. The file name is a
   link that downloads the file. A Copyeditor who opens "More Information",
   on a file of either list or in the window of Rule 5, gets two browser
   alerts and a "History" tab that stays on "Loading"
   ⚠ [→ Submission files A3](U36-submission-files.md#a3).
   "Upload/Select Files" above the list opens the window of Rule 5.
   Uploading a file here changes no notice (Rule 3).
   <sup>e</sup> <sup>td8</sup>
<a id="select-window"></a>
5. **The "Upload/Select Files" window.** Pressing "Upload/Select Files"
   above "Draft Files" or above "Copyedited Files" opens a window titled
   "Upload/Select Files". Pressing "OK" closes the window with no
   confirmation message, and the list shows the rows copied in by its ticks
   (Rule 5c); the upload wizard's "Complete" shows no message either. The
   review round's file window, by contrast, reports "Review files updated."
   ([→ Files for Review](U26-review-stage-and-rounds.md#review-files)).
   <sup>e</sup> <sup>td9</sup>
   - 5a. **What it lists.** The window opens on one group, "Copyediting",
     holding every file of the stage, those of both lists and those
     attached to its discussions, each with a tick box in a "Select" column.
     Every box opens clear, a row just uploaded (Rule 5b) or copied in
     (Rule 5c) included, with two exceptions, ticked in their own list's
     window: a file ticked there before and saved with "OK", and a copy of
     a file so ticked and saved in its own list's window. Ticking "Show
     files from all accessible workflow stages." regroups the files under
     the stages the reader may open. Another stage's file can be ticked
     there, but every entry under its arrow is refused, and pressing its
     name leaves the workflow for a page of raw text
     ⚠ [→ Submission files A19](U36-submission-files.md#a19). <sup>e</sup>
     <sup>td9</sup>
   - 5b. **Uploading.** "Upload File" at the top opens the upload wizard,
     titled "Upload File" on "Draft Files" and "Upload Copyedited File" on
     "Copyedited Files", with the steps "1. Upload File", "2. Review
     Details", "3. Confirm" and "Complete". The new file is in the list from
     then on, whatever its box in the window shows: leaving the window by
     "OK" with the box clear, by "Cancel" or by its header "Close" keeps it.
     A file uploaded with a listed one chosen under "If you are uploading a
     revision of an existing file, please indicate which file." takes that
     row's place under the same "No". The wizard's own "Cancel" removes the
     upload at any step and asks nothing; its header "Close" keeps the file,
     and asks a question on step 1 alone
     ([→ stored at step 1](U36-submission-files.md#stored-at-step-1)).
     <sup>e</sup> <sup>td9</sup>
   - 5c. **Ticking and clearing.** Ticking a file not yet in the list, from
     another stage or from the stage's other list, and pressing "OK" copies
     it in as a new row whose "No" differs from the source's; the source
     stays where it was, and ticking it again another time adds a second
     copy. The window's "Cancel" drops a tick and asks nothing. Clearing a
     box and saving removes nothing. <sup>e</sup> <sup>td9</sup>
     <sup>td10</sup>
   - 5d. **Leaving the list.** A file leaves the list through "Delete", in
     its row menu (Rule 4) or under its row's arrow in the window, where the
     deletion stands even when the window is then left by "Cancel"; or when
     the file it was copied from is deleted. Deleting a file takes every
     copy made from it along, whichever list the copy stands in, the copies
     a decision's "Select Files" page made for the next stage included, with
     no word of that in the "Delete" dialog ⚠ [A8](#a8). <sup>e</sup>
     <sup>td9</sup> <sup>td10</sup>
<a id="copyedited-files"></a>
6. **"Copyedited Files".** The list holds the copyedited versions. It offers
   the same columns, row menu and "Upload/Select Files" as "Draft Files"
   (Rules 4–5) to the roles Actors names. The Author sees the rows and can
   download a file by its name, with no other control (Rule 11). The first
   file added here clears the notice box once the window is closed with "OK"
   (Rule 3c); it is counted on the author's My Submissions list at once
   ("Copyedited Files Uploaded: {count}", *[My
   Submissions](U22-my-submissions.md)*). The count follows the rows, a
   file copied in from "Draft Files" included. <sup>f</sup> <sup>td8</sup>
7. **Discussions and participants on this stage.** "Copyediting Discussions"
   and "Participants" are the stage's instances of the shared discussions
   and participants panels and work as their own features describe
   (*[Discussions](U37-tasks-and-discussions.md)*, *Stage participants*).
   What is this stage's: the discussions panel is shown in both views
   (Rule 11); the "Assign" form offers the roles whose stage set includes
   Copyediting, Journal Manager excepted, with the two predefined messages
   Actors names; and a discussion opened here drives the notice box
   (Rule 3). The discussion that the form's message opens is listed once
   the stage is opened again (another entry of the workflow menu pressed,
   then "Copyediting") or the page is loaded again, named by the message's
   subject, with the sender under "From"
   ([→ discussions other screens open](U37-tasks-and-discussions.md#other-sources)).
   <sup>a</sup> <sup>j</sup> <sup>td19</sup>
<a id="send-to-production"></a>
8. **"Send To Production".** Pressing it opens the decision wizard with two
   pages: "Notify Authors", an email to the submission's authors that can be
   skipped, and "Select Files", headed "Select files that should be sent to
   the production stage.", which lists the "Copyedited" files, all ticked,
   and the "Draft Files", none ticked. When nobody on the "Participants"
   panel is there as Author, "Notify Authors" is left out and the wizard
   opens on "Select Files". Recording the decision moves the submission to
   the Production stage: the bubble reads "Production", the ticked files
   appear in Production's "Production Ready Files" list (*Production
   stage*), and the assigned editors' notice (Rule 3) is removed. The wizard
   closes on "Sent to Production" with the message "The submission, {title},
   was sent to the production stage. The author has been notified, unless
   you chose to skip that email."; the message is the same when there is no
   Author to notify. <sup>g</sup> <sup>td11</sup>
<a id="move-to-review"></a>
9. **"Cancel Copyediting".** Pressing it opens the wizard with the "Notify
   Authors" page alone; when nobody on the "Participants" panel is there as
   Author, the page holds its heading, "Cancel" and "Record Decision" and no
   email. The page's heading, the last item of the breadcrumb above it and
   the browser tab's title read "Cancel Copyediting" on every submission,
   wherever it goes back to (Rule 9a). Recording the decision closes the
   wizard on "Sent Back from Copyediting" with "The submission, {title}, was
   sent back from the copyediting stage. The author has been notified,
   unless you chose to skip that email."; here too the message is the same
   when there is no Author. <sup>h</sup> <sup>td12</sup>
   - 9a. **Where it lands.** The submission goes back to where it came from:
     to the review stage, on its last round, when it has a review round (on
     a press, to External Review if it has an external round, otherwise to
     Internal Review [OMP1](#omp1)). A round that was cancelled does not
     count. The round's status box reads "Returned back to review." where it
     would otherwise read "All reviews are confirmed and a decision is
     needed." (every review confirmed, or every reviewer declined). In every
     other case it reads its usual sentence, such as "Waiting for reviewers
     to be assigned." when none is on the round, or "Awaiting
     recommendations from editors." while a recommend-only editor has not
     recommended, as
     *[Review stage & rounds](U26-review-stage-and-rounds.md#round-status)*
     describes. A submission with no review round goes back to the
     Submission stage, although the "Notify Authors" page's text and the
     author's email speak of review ⚠ [A1](#a1). <sup>h</sup>
     <sup>td13</sup>
   - 9b. **The files.** They are kept but hidden: until the submission is
     accepted again, its "Copyediting" entry shows "The Copyediting stage
     has not yet been initiated." in their place, with the Participants
     panel to the right of it except in the author's view. The next
     acceptance brings both lists back with the earlier files, and the
     files ticked on its "Select Files" page join "Draft Files" beside them.
     <sup>h</sup> <sup>td14</sup>
10. **No decision off the active stage.** The two buttons appear only while
    Copyediting is the submission's active stage. Once the submission has
    moved on, its "Copyediting" entry shows the two file lists and the
    "Copyediting Discussions" panel under the status box "The submission is
    currently in the Production stage.", with neither decision button and no
    notice (one exception: [A15](#a15)). The lists keep "Upload/Select
    Files" and their row menus, and the panel keeps "Add discussion"; the
    Author has "Add discussion" alone. The panel keeps its heading whether
    the entry is selected in the workflow menu or the page is loaded on it.
    <sup>c</sup> <sup>td15</sup>
    - 10a. **Scheduled or published from here.** A submission scheduled or
      published while it sits at Copyediting stays in this stage and keeps
      both buttons and the notice. On a published one each decision opens
      its page and is refused at "Record Decision" with an "Error" dialog;
      "OK" leaves the editor on the decision page, whose "Cancel" or
      breadcrumb leads back. On a scheduled one the decision is recorded
      ([→ published submissions](U24-workflow-screen-and-stage-access.md#done)),
      and a submission that "Cancel Copyediting" sends back to review stays
      scheduled there ⚠ [A17](#a17). <sup>c</sup> <sup>td16</sup>
<a id="author-view"></a>
11. **The author's view.** An Author opening their own submission at
    Copyediting sees the "Copyediting Discussions" panel and, under
    it, the "Copyedited Files" list (with the line under its heading that
    Rule 1 quotes): its rows, whose names download the files, and no other
    control, neither "Upload/Select Files" nor a row menu. There is no
    "Draft Files" list, no "Participants" panel, no notice box and no
    decision button. Before the submission reaches Copyediting the same
    entry shows only the box "The Copyediting stage has not yet been
    initiated." <sup>i</sup> <sup>td17</sup>

    That box is [→ the status box](U24-workflow-screen-and-stage-access.md#status-box);
    the author's entry route (View on My Submissions) is *[My
    Submissions](U22-my-submissions.md)*'s. <sup>q</sup>
12. **The old author-dashboard address forwards.** An old author-dashboard
    bookmark (`…/authorDashboard/submission/<number>`) forwards the
    submission's own Author to the workflow panel on My Submissions; its
    former "Copyediting" tab is never shown. <sup>l</sup> <sup>td18</sup>

    The forward and its refusals are
    [→ workflow addresses](U24-workflow-screen-and-stage-access.md#workflow-addresses).
    <sup>q</sup>

## Side effects

- **On "Send To Production".** The authors receive the email "Next steps for
  publishing your submission" unless the editor skipped it on the "Notify
  Authors" page; the Activity Log gains "{editor} sent this submission to the
  production stage."; the ticked files are copied into "Production Ready
  Files" (Rule 8). The wizard's own mechanics are *Editorial decision
  recording*'s. <sup>g</sup> <sup>o</sup> <sup>td11</sup>
- **On "Cancel Copyediting".** The authors receive the email "Your submission
  has been sent back to review" unless skipped; the Activity Log gains
  "{editor} has sent this submission back from the copyediting stage.", under
  the name of whoever pressed the button (Rule 9). <sup>h</sup> <sup>o</sup>
  <sup>td12</sup>
- **On assigning a Copyeditor with the "Request Copyedit" message.** The
  Copyeditor receives an email from the assigning editor with the subject
  "Submission {number} is ready to be copyedited for {journal
  abbreviation}": it greets the Copyeditor by name, says "A new submission
  is ready to be copyedited:" above a link reading "{number} — "{title}"",
  lists the steps to follow and ends with the line that lets them reply to
  the discussion. Two rows appear in the header's Tasks panel
  (*Notifications center*): "{editor} started a discussion: Submission
  {number} is ready to be copyedited for {journal abbreviation}: …" and the
  task "You have been asked to review copyedits for "{title}"." The task is
  not cleared by any later action on this stage; the Copyeditor removes it
  with the panel's "Delete", and the discussion row stays ⚠ [A4](#a4).
  Deleting the discussion on "Copyediting Discussions" takes the discussion
  row away and leaves the task. With "Discussion (Copyediting)" chosen
  instead, the subject is "A message regarding {journal name}" and only the
  discussion row appears. A Copyeditor assigned with the message box left
  empty receives no email. The message also opens the discussion that flips
  the notice box (Rules 3b, 7). <sup>j</sup> <sup>td19</sup>
- **On sending "Request Copyedit" to anyone else, or again.** A person
  assigned in another role (a Marketing and sales coordinator, a Section
  Editor or a Translator) gets the same email, discussion and task, and so
  does a person already assigned, through "Notify" on the "Participants"
  panel. A second request to the same person adds a second discussion and
  its row, and no second task. <sup>j</sup> <sup>td19</sup>
- **On adding or removing a copyedited file.** On adding, the notice box of
  every assigned editor changes to match once the "Upload/Select Files"
  window is closed with "OK" (Rule 3c); on removing the last one it does not
  [A7](#a7). The author's My Submissions cell counts the files either way
  (Rule 6). <sup>d</sup> <sup>f</sup> <sup>td6</sup>

## Settings that modify behavior

- **A role's stages** (Settings › Users & Roles › Roles). Each role's row
  carries a box per stage, saved the moment it is pressed, and its "Edit"
  form repeats them under "Stage Assignment", except for the Journal
  Manager, Editor, Production editor and Reader, whose form has no such
  section. The Journal Manager's boxes on the row are empty and greyed, the
  Editor's and the Production editor's ticked as installed and greyed. The
  screen itself is *Roles configuration*'s. <sup>b</sup> <sup>td20</sup>
  - **As installed**, Copyediting is ticked for Editor, Production editor,
    Section Editor, Guest Editor, Copyeditor, Marketing and sales
    coordinator, Author and Translator, and on a press for Volume editor and
    Chapter Author too. Layout Editor, Proofreader, Designer, Indexer,
    Funding Coordinator, Reviewer (Internal and External Reviewer on a
    press), Reader, Editorial Board Member and, on a journal, Subscription
    Manager have it unticked. <sup>b</sup> <sup>td20</sup>
  - **Ticked**, an assigned member of the role reaches the stage's panels
    (Actors) and the role is offered in this stage's "Assign" form.
    <sup>b</sup> <sup>td20</sup>
  - **Unticked**, the role is not offered there, and its members assigned to
    a submission are not listed under "Participants" on this stage; ticking
    the box brings them back, still assigned. Such a member gets the
    no-access box here while the role keeps another stage
    ([→ stage gate](U24-workflow-screen-and-stage-access.md#stage-gate)).
    With no stage left (the installed Copyeditor has only this one) the
    submission is still on their dashboard, but opens as an empty window
    under an "Error" dialog: "The current role does not have access to this
    operation." <sup>b</sup> <sup>td20</sup>
  - **The last stage.** Clearing every ticked box in the "Edit" form, be it
    one or several, answers "Your changes have been saved.", but the boxes
    are ticked again when the form is reopened; unticking one stage while
    ticking another saves, and the box on the role's row clears the last
    stage too ⚠ [A10](#a10). <sup>b</sup> <sup>td20</sup>
- **The decisions' email templates** "Sent to Production" and "Submission
  Sent Back from Copyediting" (Settings › Workflow › Emails; *Emails
  management*). The install defaults carry the subjects Side effects quotes;
  an edited subject or body is what the "Notify Authors" page prefills.
  <sup>p</sup> <sup>td21</sup>
- **The predefined messages' email templates** (the same Emails screen;
  *Emails management*). "Discussion (Copyediting)" is an email on its list,
  and that email's window lists two templates, "Discussion (Copyediting)"
  and "Request Copyedit"; a search of the list for "Request Copyedit"
  answers "No items found.". <sup>p</sup> <sup>td21</sup>
  - An edited body is what the "Assign" form's message prefills, the subject
    names the discussion and the Copyeditor's email (Side effects), and the
    template's name is the line the drop-down offers. <sup>p</sup>
    <sup>td21</sup>
  - A template added there with "Add Template" becomes a further line of the
    drop-down; sent, it opens a discussion and sends the email under its own
    subject, and raises no task. <sup>p</sup> <sup>td21</sup>
  - "Request Copyedit" has "Remove" where "Discussion (Copyediting)" has
    none. Once it is removed the drop-down no longer offers it, and no other
    message raises the Copyeditor's task; "Reset All" on the emails list
    brings it back and undoes every other edit of the journal's templates.
    <sup>p</sup> <sup>td21</sup>
- **The app's workflow stages.** A preprint server ships a single-stage
  workflow, which is why its submissions never occupy a Copyediting stage
  [OPS1](#ops1). This is a fixed property of each application, not a
  configurable setting. <sup>k</sup>

## Cross-feature interactions

- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-access)**:
  who may open a submission's workflow and reach this stage; the stage
  bubble, the "Preview" header button, the status box, the no-access box and
  what a published submission's stage entry offers (Rule 10a). This spec
  owns only what the Copyediting stage offers once opened. <sup>q</sup>
- **Editorial decision recording**: the wizard behind "Send To Production"
  and "Cancel Copyediting" (Rules 8–9). This spec owns the buttons' presence
  and the stage change each decision makes. <sup>q</sup>
- **[Review stage & rounds](U26-review-stage-and-rounds.md#decisions)**:
  "Accept Submission", the usual way in (Rule 2), and the destination of
  "Cancel Copyediting" with its round status (Rule 9a). <sup>q</sup>
- **[Internal Review stage](U71-internal-review-stage.md)**: on a press,
  "Accept Submission" on Internal Review, a further way in (Rule 2), which
  brings no first notice (Rule 3a). <sup>q</sup>
- **[Submission stage](U25-submission-stage.md#send-to-review)**: "Accept and
  Skip Review", the other way in (Rule 2), and the destination of "Cancel
  Copyediting" for a submission never reviewed (Rule 9a). <sup>q</sup>
- **[Production stage](U33-production-stage.md#move-to-copyediting)**: the
  destination of "Send To Production" and its "Production Ready Files" list
  (Rule 8), and "Back To Copyediting", the way back (Rule 2), which brings
  no first notice (Rule 3a). <sup>q</sup>
- **Submission files**: the two lists' upload wizard, "Edit", "More
  Information" and "Delete" (Rules 4–6). <sup>q</sup>
- **Stage participants**: the "Participants" panel and its "Assign" form,
  whose "Request Copyedit" message raises the Copyeditor's task (Rule 7;
  Side effects). <sup>q</sup>
- **[Discussions](U37-tasks-and-discussions.md#panel)**: the "Copyediting
  Discussions" panel (Rules 3d, 7). <sup>q</sup>
- **[Notifications center](U05-notifications-center-and-email-preferences.md)**:
  the Tasks panel where the Copyeditor's two rows are listed (Side effects).
  <sup>q</sup>
- **[My Submissions](U22-my-submissions.md)**: the author's entry route
  (Rule 11) and the "Copyedited Files Uploaded: {count}" cell (Rule 6).
  <sup>q</sup>
- **Submission activity log & notes**: the log lines Side effects names.
  <sup>q</sup>
- **Emails management**: the four email templates (Settings). <sup>q</sup>
- **Roles configuration**: the "Roles" list with its stage boxes and "Edit"
  form (Settings). <sup>q</sup>

## Canonical scenarios

Scenarios 3, 4, 6 and 7, and on a press scenario 5 too, run on a scratch
journal with throwaway accounts, and scenario 10, the absence scenario of a
preprint server, on a scratch preprint server with throwaway accounts; every
other scenario runs on the seeded journal with ready accounts and scratch
submissions. The accounts, their passwords, the mail catcher's address and
the tooling recipe are in the footnote. <sup>s</sup>

1. **Open a submission at Copyediting** {OJS OMP}

   Given: Editor, on the dashboard, assigned to a submission accepted from
   review ("External Review" on a press) that sits at Copyediting with no
   file in either list, and on the same submission a Journal Manager who
   is not assigned and two Section Editors: one whose participation is
   limited to recommendations, assigned before the acceptance, and one
   assigned after it through "Assign" with the message box left empty.

   - **The Copyediting stage**: open the submission's workflow at its
     "Copyediting" entry: the stage bubble under the title reads
     "Copyediting"; the main column shows, top to bottom, the notice box
     "Assign a copyeditor using the Assign link in the Participants list.",
     the "Draft Files" list described under its heading as "These are files
     from the review stage which are to be copyedited", the "Copyediting
     Discussions" panel and the "Copyedited Files" list described as
     "These are edited files that will be taken to the production stage"
     (Rules 1, 2, 3a).
   - **The decision buttons**: the right-hand column begins with "Send To
     Production", highlighted, then "Cancel Copyediting", in red, and the
     "Participants" panel stands below them; no "Schedule For Publication"
     shortcut (Rule 1).
   - **The Journal Manager not assigned**: opens the same submission at
     "Copyediting": the same four panels and both buttons, and no notice
     box (Rule 3; Actors rows 1, 2, 5, 6).
   - **The recommending Section Editor**: opens the same submission at
     "Copyediting": the same four panels, with "Assign" on the
     "Participants" panel; no "Send To Production", no "Cancel
     Copyediting", and no "Recommend Revisions", "Recommend Accept" or
     "Recommend Decline" control [A5](#a5) (Actors rows 5, 6).
   - **The recommending Section Editor's notice box**: on the same screen it
     reads "Assign a copyeditor using the Assign link in the Participants
     list.", as for the Editor (Actors row 2).
   - **The Section Editor assigned after the acceptance**: opens the same
     submission at "Copyediting": the same four panels, and no notice box
     above "Draft Files" [A11](#a11) (Actors row 2).
   - **Control**: no status box sits above "Draft Files": the notice box
     takes that slot while the submission is active here (Rule 2).

2. **Accept a submission with its revision** {OJS OMP}

   Given: Editor, on the review round of a submission in review ("External
   Review" on a press), the round holding one file in "Files for Review" and
   one revision uploaded on the round.

   - **"Accept Submission"**: press it; on the wizard's "Select Files" page
     the revision is offered under "Revisions" and the file in "Files for
     Review" is not; with the revision ticked complete the wizard: the stage
     bubble reads "Copyediting" and "Draft Files" lists the revision with
     its "No", "File Name", "Date uploaded" and "Type" (Rules 2, 4).
   - **The notice**: above "Draft Files" the notice box reads "Assign a
     copyeditor using the Assign link in the Participants list." (Rules 2,
     3a).
   - **The file's name**: press it: the file downloads (Rule 4).
   - **Control**: the file in "Files for Review" is not listed in "Draft
     Files" (Rule 2).

3. **Assign a Copyeditor with "Request Copyedit"** {OJS OMP}

   Given: Editor, on a scratch journal, assigned to a submission accepted
   from review at Copyediting, with two Copyeditors of the journal not yet
   assigned to it; and to a second submission at Copyediting, accepted with
   "Accept and Skip Review", to which the first Copyeditor is assigned and
   which has no discussion on this stage and no copyedited file.

   - **"Assign"**: on the first submission's "Participants" panel press
     "Assign", choose the first Copyeditor, choose "Request Copyedit" in
     "Choose a predefined message to use, or fill out the form below." and
     complete the form: on the same page the notice box above "Draft Files"
     reads "Awaiting Copyedits." (Rules 3, 3b).
   - **"Copyediting Discussions"**: load the page again: the panel lists a
     discussion named "Submission {number} is ready to be copyedited for
     {journal abbreviation}", with the Editor under "From" (Rule 7; Side
     effects).
   - **The Copyeditor's mailbox**: holds an email from the assigning editor
     with that subject; it greets the Copyeditor by name, says "A new
     submission is ready to be copyedited:" above a link reading "{number} —
     "{title}"", lists the steps to follow and ends with the line that lets
     them reply to the discussion (Side effects).
   - **The Copyeditor's Tasks panel**: Copyeditor: sign in and open the
     header's Tasks panel: two rows, "{editor} started a discussion:
     Submission {number} is ready to be copyedited for {journal
     abbreviation}: …" and "You have been asked to review copyedits for
     "{title}"." (Side effects).
   - **The request sent again**: Editor: send the first Copyeditor "Request
     Copyedit" once more, through "Notify" on the "Participants" panel, and
     load the page again: "Copyediting Discussions" lists a second
     discussion under the same name; the Copyeditor's Tasks panel has a
     second discussion row and still one row "You have been asked to review
     copyedits for "{title}"." (Side effects).
   - **One of the two discussions deleted**: Editor: delete one of them on
     "Copyediting Discussions": the Copyeditor's Tasks panel is down to one
     discussion row, and the task is still there [A4](#a4) (Side effects).
   - **"Delete" on the task**: Copyeditor: press the Tasks panel's "Delete"
     on the task: the task row is gone and the discussion row stays
     [A4](#a4) (Side effects).
   - **A submission accepted without review**: Editor: open the second
     submission at "Copyediting"; its notice box is not read yet
     [A6](#a6). Press "Add discussion", type "Copyediting question" in
     "Subject" and "Is Table 2 final?" in "Message", tick the Copyeditor and
     press "OK"; open the submission again: the notice box reads "Awaiting
     Copyedits."; delete that discussion and open the submission again: it
     reads "Assign a copyeditor using the Assign link in the Participants
     list." [A3](#a3) (Rules 3a, 3b, 3d).
   - **Control**: the second Copyeditor, assigned on the first submission
     through "Assign" with no predefined message chosen and the message box
     left empty, receives no email (Side effects).

4. **The Copyeditor uploads the copyedited file** {OJS OMP}

   Given: Copyeditor, on a scratch journal, assigned without a message to a
   submission accepted from review ("External Review" on a press) at
   Copyediting, with an Editor assigned to it and no file in either list.

   - **The Editor's notice before the upload**: Editor: open the submission
     at "Copyediting": the notice box reads "Assign a copyeditor using the
     Assign link in the Participants list.", the Copyeditor's assignment
     having opened no discussion [A3](#a3) (Rule 3b).
   - **"Notify" on the Copyeditor**: Editor: on the "Participants" panel
     send the Copyeditor "Request Copyedit" through "Notify": on the same
     page the notice box reads "Awaiting Copyedits." (Rules 3, 3b).
   - **The Copyeditor's screen**: Copyeditor: open the submission at
     "Copyediting": "Draft Files", "Copyediting Discussions", "Copyedited
     Files" and "Participants", with "Upload/Select Files" above each list;
     no notice box, no "Send To Production" and no "Cancel Copyediting"
     (Actors rows 1 to 6).
   - **"Upload/Select Files" on "Copyedited Files"**: press it: the window
     opens titled "Upload/Select Files"; press "Upload File": the
     wizard is titled "Upload Copyedited File", with the steps "1. Upload
     File", "2. Review Details", "3. Confirm" and "Complete"; attach a file,
     finish the wizard, leave the new row's box in the window clear and
     press the window's "OK": the file is listed in "Copyedited Files" with
     its "No", "File Name", "Date uploaded" and "Type" (Rules 5, 5b, 6).
   - **The Editor's screen after the upload**: Editor: open the submission
     at "Copyediting" again: no notice box above "Draft Files" (Rule 3c;
     Side effects).
   - **"Delete" on the copyedited file**: Copyeditor: in the file's row menu
     press "Delete": a "Delete" dialog asks "Are you sure you wish to delete
     this item? This action cannot be undone."; press "OK": the row is gone
     from "Copyedited Files" and the message "Removed file." shows; the
     Editor's notice box is not read after this [A7](#a7) (Rule 4).
   - **Control**: the Editor's screen offers "Send To Production" and
     "Cancel Copyediting" before and after the upload, which the
     Copyeditor's never does (Actors rows 5, 6).

5. **The "Upload/Select Files" window on "Draft Files"** {OJS OMP}

   Given: Editor, on the seeded journal or on a scratch press, on a
   submission at Copyediting whose "Copyedited Files" list holds one file,
   whose "Copyediting Discussions" panel holds a discussion with a file
   attached to it, between the Editor and a Copyeditor (on a press, the
   Author), and whose Submission stage holds one submission file, "Draft
   Files" being empty.

   - **The window**: press "Upload/Select Files" above "Draft Files": a
     window titled "Upload/Select Files" opens on one group, "Copyediting",
     listing the copyedited file and the discussion's file, each with its
     box in the "Select" column clear (Rules 5, 5a).
   - **"Show files from all accessible workflow stages."**: tick it: the
     files regroup under the stages, and the Submission stage's file is
     listed under its stage (Rule 5a).
   - **A file from another stage**: tick the Submission stage's file and
     press "OK": "Draft Files" lists it as a new row whose "No" differs from
     the file's on the Submission stage; select "Submission" in the workflow
     menu: the Submission stage still lists the file (Rule 5c).
   - **"Upload File"**: back on "Copyediting" press "Upload/Select Files"
     above "Draft Files" again, then "Upload File" at the top of the window:
     the wizard is titled "Upload File", with the steps "1. Upload File",
     "2. Review Details", "3. Confirm" and "Complete"; attach a file, finish
     the wizard, tick the new row in the window and press "OK": "Draft
     Files" lists the new file too (Rule 5b).
   - **The box of a file ticked and saved**: press "Upload/Select Files"
     above "Draft Files" again: the file just uploaded opens ticked, the
     copyedited file still clear (Rule 5a).
   - **The window left by "Cancel" after an upload**: in the same window
     press "Upload File", attach another file, finish the wizard and press
     the window's "Cancel": the window closes without a question, and "Draft
     Files" lists that file as well (Rules 5b, 5c).
   - **Control**: open the window once more, tick the copyedited file and
     press the window's "Cancel": the window closes without a question, and
     "Draft Files" lists the same rows as before (Rule 5c).

6. **"Send To Production"** {OJS OMP}

   Given: Editor, on a scratch journal, with a submission at Copyediting
   holding one file in "Draft Files" and one in "Copyedited Files", its
   Author holding an account on the journal and listed on its "Participants"
   panel; a second submission at Copyediting with nobody on that panel as
   Author; and a Production editor assigned to neither.

   - **The wizard**: press "Send To Production": the wizard opens on "Notify
     Authors", an email to the submission's authors; continue to "Select
     Files", headed "Select files that should be sent to the production
     stage.": the "Copyedited" file is ticked and the "Draft Files" file is
     not; record the decision: the wizard closes on "Sent to Production"
     with "The submission, {title}, was sent to the production stage. The
     author has been notified, unless you chose to skip that email.", and
     the stage bubble reads "Production" (Rule 8).
   - **"Production Ready Files"**: on the Production stage the list holds
     the copyedited file and not the draft file (Rule 8; Side effects).
   - **The "Copyediting" entry after the move**: select "Copyediting" in the
     workflow menu: the two file lists and the panel headed "Copyediting
     Discussions" show under the status box "The submission is currently in
     the Production stage.", with neither decision button and no notice
     (Rule 10).
   - **What the entry still offers**: "Upload/Select Files" above each list,
     the row menu on each file and "Add discussion" on the panel (Rule 10).
   - **The same entry after a reload**: reload the page on that entry: the
     panel between the two lists is still headed "Copyediting Discussions"
     (Rule 10).
   - **The Author's mailbox**: holds the email "Next steps for publishing
     your submission" (Side effects).
   - **"Cancel Copyediting" with no Author**: Production editor: open the
     second submission at "Copyediting": both decision buttons are offered;
     press "Cancel Copyediting": the page shows its heading, "Cancel" and
     "Record Decision", and no "Notify Authors" and no email (Rule 9; Actors
     rows 5, 6).
   - **"Send To Production" with no Author**: Production editor: leave that
     decision unrecorded, open the second submission at "Copyediting" again
     and press "Send To Production": the wizard opens on "Select Files",
     with no "Notify Authors" page; record the decision: it closes on "Sent
     to Production" with the message quoted above, and the stage bubble
     reads "Production" (Rule 8; Actors row 5).
   - **Control**: before the decision the first submission's "Copyediting"
     entry offered "Send To Production" and "Cancel Copyediting" and showed
     no status box (Rules 1, 2).

7. **"Cancel Copyediting" after a review round** {OJS OMP}

   Given: Editor, on a scratch journal, with a submission accepted from its
   Round 1 at Copyediting, the round holding no reviewer, and one file in
   "Draft Files", its Author holding an account on the journal; and a second
   submission accepted from its Round 1, whose one review was confirmed.

   - **The wizard**: on the first submission press "Cancel Copyediting": the
     wizard opens on its one page, "Notify Authors", headed "Cancel
     Copyediting", under a breadcrumb ending the same; record the decision:
     it closes on "Sent Back from Copyediting" with "The submission,
     {title}, was sent back from the copyediting stage. The author has been
     notified, unless you chose to skip that email." (Rule 9).
   - **Where it lands**: the workflow shows the review stage on Round 1
     ("External Review" on a press [OMP1](#omp1)), its status box reading
     "Waiting for reviewers to be assigned." (Rule 9a).
   - **The "Copyediting" entry**: select it in the workflow menu: "The
     Copyediting stage has not yet been initiated.", with the "Participants"
     panel to the right of it, and no file list (Rule 9b).
   - **The Author's "Copyediting" entry**: Author: open the submission from
     My Submissions and select "Copyediting": the same box, with no
     "Participants" panel and no file list (Rules 9b, 11).
   - **The Author's mailbox**: holds the email "Your submission has been
     sent back to review" (Side effects).
   - **A round whose review was confirmed**: Editor: record "Cancel
     Copyediting" on the second submission: it lands on Round 1 too, its
     status box reading "Returned back to review." (Rule 9a).
   - **Control**: before the decision the first submission's "Copyediting"
     entry listed the file in "Draft Files" and offered both buttons (Rules
     1, 4).

8. **The author's view** {OJS OMP}

   Given: Author, on My Submissions, with their own submission at
   Copyediting whose "Copyedited Files" holds one file.

   - **The Copyediting stage**: open the submission's workflow at its
     "Copyediting" entry: the "Copyediting Discussions" panel and, under it,
     the "Copyedited Files" list described as "These are edited files that
     will be taken to the production stage", listing the file with no
     "Upload/Select Files" above it and no row menu (Rule 11; Actors row 4).
   - **The file's name**: press it: the file downloads (Rules 6, 11).
   - **What the view leaves out**: no "Draft Files" list, no "Participants"
     panel, no notice box, no "Send To Production" and no "Cancel
     Copyediting" (Rule 11).
   - **Control**: an Editor opening the same submission at "Copyediting"
     sees "Draft Files", the "Participants" panel, "Upload/Select Files"
     above "Copyedited Files" and both decision buttons (Rule 1; Actors
     rows 3 to 6).

App-specific:

9. **{OMP} "Cancel Copyediting" after an internal round only**

   Given: Press Editor, with a monograph accepted from its Internal Review
   round at Copyediting, the round holding no reviewer, and a second
   monograph accepted after an internal and then an external round, also
   at Copyediting.

   - **"Cancel Copyediting" on the first monograph**: press it: the decision
     page is headed "Cancel Copyediting"; record the decision: the workflow
     shows "Internal Review" on Round 1, its status box reading "Waiting for
     reviewers to be assigned." [OMP1](#omp1) (Rules 9, 9a).
   - **Control**: the second monograph, sent back alike, lands on
     "External Review" [OMP1](#omp1) (Rule 9a).

10. **{OPS} No Copyediting stage on a preprint server**

    Given: Preprint Server Manager, on a scratch preprint server, with a
    submitted preprint that is not posted.

    - **The workflow menu**: open the preprint's workflow: the menu lists
      "Production" alone; no "Copyediting" entry [OPS1](#ops1).
    - **A typed Copyediting address**: in the part of the page address after
      the "?", replace `workflow_5`, the name of the "Production" entry, with
      `workflow_4`, the name "Copyediting" has on a journal, and open the
      address: the panel opens headed "Workflow: Production", and the address
      reads `workflow_5` again [OPS1](#ops1).
    - **The decision buttons**: the Production stage offers "Post the
      preprint" and "Decline Submission"; neither "Send To Production" nor
      "Cancel Copyediting" appears anywhere on the screen [OPS1](#ops1).
    - **The "Assign" form**: on the "Participants" panel press "Assign": the
      predefined messages are "Discussion (Production)" and "Editor
      Assigned", with no "Request Copyedit" or "Discussion (Copyediting)";
      no Copyeditor is among the roles offered [OPS1](#ops1).
    - **The Roles screen**: Settings › Users & Roles › Roles lists Preprint
      Server Manager, Moderator, Author, Reader and Editorial Board Member,
      and no Copyeditor [OPS1](#ops1).
    - **Control**: "Production" in the menu, "Post the preprint" on its
      stage, "Editor Assigned" in the message list and Moderator on the
      Roles screen are present, so each screen that shows an absence is
      working [OPS1](#ops1).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - what else starts the notice after "Accept and Skip Review", a press's Internal Review and "Back To Copyediting" (Rule 3a): a participant removed, "OK" in the "Copyedited Files" window with nothing uploaded, the "—" row gone when "Add discussion" is left by "Close": an editor's first step there is a message, a discussion or a file; scenario 3 saves and deletes a discussion after "Accept and Skip Review"
  - "Delete" under a row's arrow in the "Upload/Select Files" window, standing after the window's "Cancel" (Rule 5d): the window is opened to add files; scenario 4 deletes from the row menu
  - "Returned back to review." after the round's one reviewer declined, and "Awaiting recommendations from editors." while a recommend-only editor has not recommended (Rule 9a): sending a submission back from such a round is not an ordinary week's action; scenario 7 reads the round with a confirmed review and the one with no reviewer
  - both lists back with their earlier files after a second acceptance, the newly ticked files joining "Draft Files" beside them (Rule 9b): accepting again a submission sent back to review is not an ordinary week's action; scenario 7 stops at the hidden "Copyediting" entry
  - the same source ticked again adding a second copy (Rule 5c): an editor seldom copies one file into a list twice
  - "Cancel Copyediting" passing over a cancelled round, to the Submission stage and, on a press, to Internal Review (Rule 9a): a round cancelled, the submission accepted and the acceptance taken back is not one submission's ordinary course
  - a role's Copyediting box pressed on its row, or changed in its "Edit" form, Copyediting unticked for Copyeditor and ticked for Layout Editor (Settings bullet 1): the no-access box, or the empty window under "Error" when no stage is left, the role gone from "Assign" and its members from "Participants", and all back with the box: a manager changes a role's stages rarely, not in an ordinary week
  - a message sent from an added template raising no task, and no message raising the Copyeditor's task once "Request Copyedit" is removed, until "Reset All" (Settings bullet 3): a manager changes the predefined messages rarely
  - a "—" row changing no notice while it stands, "Awaiting Copyedits." included, and bringing "Assign a copyeditor…" once gone (Rule 3d): a discussion is seldom begun, abandoned and left in the list
- **Nothing new to test**:
  - no confirmation message after the "Upload/Select Files" window's "OK" or the upload wizard's "Complete" (Rule 5): an absence the list's new row already answers; scenarios 4 and 5 press "OK" and read the row
  - the window left by its header "Close" after an upload (Rule 5b): the file kept, as scenario 5 reads with "Cancel"
  - a copy opening ticked in its own list's window, its source ticked and saved (Rule 5a): the ticked box scenario 5 reads on the file itself
  - "Awaiting Copyedits." after "Assign" with the "Request Copyedit" message on a submission accepted without review or, on a press, from Internal Review (Rule 3a): the flip scenario 3 reads on a submission accepted from review
  - "Request Copyedit" sent to a person in another role (Side effects): the email, the discussion and the task scenario 3 reads as the Copyeditor
  - the decision page headed "Cancel Copyediting" on a submission never reviewed (Rule 9): the heading scenarios 7 and 9 read; where that submission lands is A1's
  - an assigned Section Editor, Guest Editor, Production editor or Site Administrator (holding Journal Manager) opening the stage (Actors preamble, rows 1, 5, 6): the panels, notice and buttons scenario 1 reads as the Editor
  - Marketing and sales coordinator assigned here (Actors row 1): the panels and lists scenario 4 reads as the Copyeditor
  - Translator, Volume editor or Chapter Author on their own submission (Actors preamble, row 1): the author view scenario 8 reads as the Author
  - the author's "The Copyediting stage has not yet been initiated." before the stage is reached (Rule 11): the box scenario 7's Author reads after the return
  - the notice box and both buttons staying on a submission scheduled or published from Copyediting (Rule 10a): the box and the buttons scenario 1 reads
  - the Author's "Copyediting" entry of a submission in Production, with "Add discussion" alone (Rule 10): the two panels scenario 8 reads, under the status box scenario 6 reads
- **Register carries it**:
  - A6 (no notice on arrival on a submission accepted without review, on a press from Internal Review, or moved back from Production; Rules 2, 3a; scenario 3 marks it)
  - A3 (the notice flips on a discussion, not on the assignment; Rule 3b; scenarios 3 and 4 mark it)
  - A7 (no notice back by itself after the last copyedited file is deleted; Rule 3c; scenario 4 marks it)
  - A8 (a file deleted with every copy made from it; Rule 5d)
  - A1 ("Cancel Copyediting" on a never-reviewed submission landing on the Submission stage while the page's text and the email say review; Rule 9a)
  - A4 (the Copyeditor's task not cleared by the copyedits; Side effects; scenario 3 marks it)
  - A10 (a role's stages all unticked in the "Edit" form: "saved", still ticked; Settings bullet 1)
  - A11 (no notice for an Editor or Section Editor assigned through "Assign" with no message after the acceptance; Actors row 2; scenario 1 marks it)
  - A14 (both decisions offered to a Journal Manager assigned as the submission's Copyeditor, and refused; Actors rows 5, 6)
  - A15 (a removed Editor still reading the notice; Actors row 2, Rules 3, 10)
  - A16 (the notice standing after a copyedited file is uploaded and the window left by "Cancel" or "Close"; Rule 3c)
  - A17 (a scheduled submission sent back to review and still scheduled; Rule 10a)
- **Owned by another feature**:
  - a Copyeditor assigned to a submission still in Review: the no-access box (Actors preamble; *Workflow screen & stage access*, scenario 3)
  - an assigned Layout Editor, Proofreader, Designer, Indexer or Funding Coordinator turned away here with the no-access box (Actors preamble; *Workflow screen & stage access*, scenario 12)
  - "Send To Production" recorded on a submission scheduled from Copyediting (Rule 10a; *Workflow screen & stage access*, scenario 19), and both decisions refused on one published from it (Rule 10a; the same feature's Rule 18e, which records the fault)
  - {OPS} a typed Copyediting address landing on "Title & Abstract" for the Author, and for a manager or a Moderator once the preprint is posted ([OPS1](#ops1); *Workflow screen & stage access*, scenario 5, with an entry that does not exist)
  - clearing a listed file's box removing nothing (Rule 5c; *Submission files*)
  - the upload wizard's "Cancel" removing the file and its header "Close" keeping it (Rule 5b; *Submission files*)
  - a file uploaded as a revision of a listed one taking its row under the same "No" (Rule 5b; *Submission files*)
  - a Copyeditor's "More Information": two alerts and a "History" tab on "Loading" (Rule 4; *Submission files*)
  - another stage's file in the "Upload/Select Files" window refusing its name and its menu (Rule 5a; *Submission files*)
  - {OMP} "Accept Submission" on Internal Review offering no revision, "Draft Files" empty (Rule 2; *Internal Review stage*)
  - the row menu's "Edit", "More Information" and "Delete" windows (Rule 4; *Submission files*)
  - "Notify Authors" skipped: no email (Rule 8; Side effects; *Editorial decision recording*)
  - the Activity Log lines of both decisions (Side effects; *Submission activity log & notes*)
  - the "Assign" form's roles, Journal Manager absent, "Cancel" assigning nobody without a question and the window's back arrow asking first (Actors row 7; *Stage participants*)
  - "Copyedited Files Uploaded: {count}" on My Submissions (Rule 6; *My Submissions*, scenario 3)
  - "Stage Assignment" absent from the "Edit" form of the Journal Manager, Editor, Production editor and Reader (Settings bullet 1; *Roles configuration*)
  - "Request Copyedit" found inside the "Discussion (Copyediting)" email and not on the emails list (Settings bullet 3; *Emails management*)
  - a predefined message added, removed or renamed in Settings changing the drop-down (Settings bullet 3; *Discussions*, scenario 8, on Production's messages)
  - an edited email template prefilling "Notify Authors" and an edited "Discussion (Copyediting)" template prefilling the "Assign" message (Settings bullets 2–3; *Emails management*, *Discussions*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-29), unreviewed unless an
entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A17](#a17) | "Cancel Copyediting" on a scheduled article sends it back to review and leaves it scheduled, so its issue publishes it from there | 🐞 | user-visible | — |
| [A6](#a6) | No "Assign a copyeditor" notice on Copyediting after skipped review, a press's Internal Review or a return from Production | 🐞 | low | — |
| [A7](#a7) | The notice does not return when the last copyedited file is deleted | 🐞 | low | — |
| [A14](#a14) | A Journal Manager assigned as the submission's Copyeditor is offered both decisions, and both are refused | 🐞 | minor | — |
| [A15](#a15) | An Editor removed from a submission keeps reading its copyediting notice, which no longer changes | 🐞 | minor | — |
| [A16](#a16) | "Assign a copyeditor" stays after a copyedited file is uploaded, unless the window is closed with "OK" | 🐞 | minor | — |
| [A1](#a1) | "Cancel Copyediting" sends a submission accepted without review back to the Submission stage, while the decision page's text and the author's email say review | ❓ | user-visible | — |
| [A3](#a3) | The "Assign a copyeditor" notice flips on a discussion, not on the assignment | ❓ | minor | — |
| [A4](#a4) | The Copyeditor's "You have been asked to review copyedits" task is never cleared by the copyedits | ❓ | minor | — |
| [A5](#a5) | A recommend-only editor is offered nothing at all on the Copyediting stage | ❓ | minor | — |
| [A8](#a8) | Deleting a file also removes every copy made from it, in the stage's other list and on the next stage | ❓ | user-visible | — |
| [A10](#a10) | A role's stages cannot all be unticked in the Roles "Edit" form, which still says saved | ❓ | minor | — |
| [A11](#a11) | An editor assigned through "Assign" with no message after the acceptance reads no "Assign a copyeditor" notice | ❓ | minor | — |
| [OMP1](#omp1) | A press's "Cancel Copyediting" returns to External Review or, failing any external round, to Internal Review | ✅ | — | — |
| [OPS1](#ops1) | A preprint server has no Copyediting stage and no Copyeditor role | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — "Cancel Copyediting" on a submission never reviewed promises the author a review** · ❓ · user-visible.
A deciding editor who accepted a submission with "Accept and Skip Review"
presses "Cancel Copyediting". The submission goes back to the Submission
stage, because there is no review round to return to. The button and the
decision page's heading name no destination, but the page's "Notify Authors"
text says "their submission will undergo further editorial review", and the
author's email says "Your submission has been sent back to review" and "It
will undergo further review before it can be accepted for publication".
Nothing is lost: the Submission stage offers its decisions again.
Question: should the page's text and the email follow the destination, or
should the decision open a review round? Lean: follow the destination; the
author is told of a review that is not under way.
Basis: probe, 2026-12-29. <sup>[f-a1](#fn-a1)</sup> <sup>td12</sup> <sup>td13</sup>

<a id="a3"></a>
**A3 — The notice reads the discussions, not the participants** · ❓ · minor.
The notice box tells an editor to assign a copyeditor until a discussion
exists on this stage, and reads "Awaiting Copyedits." from then on. The
"Assign" form's message opens such a discussion, whichever predefined
message is chosen, so the ordinary assignment flips the notice as expected.
But an editor who assigns a Copyeditor with the message box left empty
keeps reading "Assign a copyeditor…", and any discussion opened on this
stage, with no Copyeditor assigned, reads "Awaiting Copyedits.". Deleting
the last discussion brings "Assign a copyeditor…" back with the Copyeditor
still assigned. A Section Editor who is not in the discussion reads
"Awaiting Copyedits." above a "Copyediting Discussions" list that says "No
Items", and nothing on the page says who was asked.
Question: should the notice read the Participants panel (a Copyeditor
assigned) rather than the discussions? Lean: yes; the notice names the
Participants list as its condition.
Basis: probe, 2026-12-29. <sup>[f-a3](#fn-a3)</sup> <sup>td6</sup> <sup>td7</sup>

<a id="a4"></a>
**A4 — The Copyeditor's task outlives the copyedits** · ❓ · minor.
The "Request Copyedit" message puts "You have been asked to review copyedits
for "{title}"." into the Copyeditor's Tasks panel. Uploading the copyedited
files, and even "Send To Production", leave the task there; only the
Copyeditor's own "Delete" in the panel removes it, and the discussion row
the same message created stays beside it. A Copyeditor removed from
"Participants" keeps both rows, and the task's link then opens an empty
workflow window under an "Error" dialog: "The current role does not have
access to this operation." On Production the tasks "You have been asked to
review layouts for "{title}"." and, on a press, "You have been asked to
create an index for "{title}"." stay in the same way after the messages
"Galleys Complete" and "Index Completed" have been sent.
Question: should the first copyedited file, or "Send To Production", clear
the task? Lean: clear it on "Send To Production", when the copyedits are
accepted.
Basis: probe, 2026-12-29. <sup>[f-a4](#fn-a4)</sup> <sup>td19</sup>

<a id="a5"></a>
**A5 — A recommend-only editor has nothing to do on Copyediting** · ❓ · minor.
An editor whose participation is limited to recommendations gets dedicated
"Recommend Revisions", "Recommend Accept" and "Recommend Decline" controls
on the review stage while a deciding editor is assigned beside them. On
Copyediting they get nothing: the panels show, "Assign" is offered, and no
decision button or recommendation control appears, with or without a
deciding editor beside them, so they cannot send the submission on, cancel
the copyediting, or recommend either.
Question: is that intended, or should a recommendation be possible here as on
review? Lean: intended; there is no decision to recommend at this stage
short of the move itself, and a Journal Manager can take the decision
without being assigned.
Basis: probe, 2026-12-29. <sup>[f-a5](#fn-a5)</sup> <sup>td3</sup>

<a id="a6"></a>
**A6 — No "Assign a copyeditor" notice on Copyediting after skipped review, a press's Internal Review or a return from Production** · 🐞 · low.
An assigned editor opens Copyediting and finds no "Assign a copyeditor
using the Assign link in the Participants list." notice when the
submission got there in one of three ways:

- "Accept and Skip Review" on the Submission stage;
- "Accept Submission" on a press's Internal Review;
- "Back To Copyediting" on Production.

On arrival the notice shows only after "Accept Submission" on a journal's
review round or a press's External Review. Up to 3.3 it showed after
skipped review and after a press's Internal Review too.

After "Back To Copyediting", "Awaiting Copyedits." is missing in the same
way on a submission that has a discussion on this stage and no copyedited
file.

Nothing else on the stage is affected, and "Assign" works without the
notice, which starts with the next thing that updates it (Rule 3a).

The press's Internal Review path is also recorded as
[→ Internal Review stage OMP10](U71-internal-review-stage.md#omp10).
Basis: probe, 2026-12-29. <sup>[f-a6](#fn-a6)</sup> <sup>td6</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 saw "Awaiting Copyedits." missing too after "Back To Copyediting" when a Copyediting discussion stands, and the notice start later with the next thing that updates it (Rule 3a); what the report says of both is in the footnote (2026-12-29)

<a id="a7"></a>
**A7 — The notice does not return when the last copyedited file is deleted** · 🐞 · low.
An editor who deletes the only file in "Copyedited Files" expects the notice
they read before that file was added ("Assign a copyeditor…" or "Awaiting
Copyedits.") to come back, since the list is empty again. No notice shows,
on the same page or when the workflow is opened again, and it does not come
back by itself. It returns with the next discussion saved ("Awaiting
Copyedits.", after a reload), or with "OK" in the "Upload/Select Files"
window of "Copyedited Files" ("Assign a copyeditor…", at once and for the
other editors). The notice shows only on that submission's Copyediting page,
where the empty list still tells the editor where the work stands. This is
so while the submission is in Copyediting; once it has moved to Production
its assigned editors are shown no copyediting notice at all. The same fault
keeps the author's revisions task from coming back after the only revised
file is deleted (*Review stage & rounds*
[A9](U26-review-stage-and-rounds.md#a9)); one fix closes both.
Basis: probe, 2026-12-29. <sup>[f-a7](#fn-a7)</sup> <sup>td6</sup>
Report: refresh owed — the 3.5 drive of 2026-12-29 saw the notice return with the next discussion saved or with "OK" in the "Upload/Select Files" window of "Copyedited Files", and the upload alone update no notice (A16); the report's words this corrects are in the footnote (2026-12-29)

<a id="a8"></a>
**A8 — Deleting a file removes the copies made from it** · ❓ · user-visible.
An editor who ticks a file into a list through the "Upload/Select Files"
window (Rule 5c), or takes it along on a decision's "Select Files" page,
gets a copy with a number of its own. Deleting the original with its row
menu's "Delete" removes the copy too:

- a draft copied into "Copyedited Files" goes with its "Draft Files" row, and
  the other way round;
- a copy of a copy goes too: a submission file deleted on the Submission
  stage takes its "Draft Files" copy and that copy's "Copyedited Files" copy;
- a "Draft Files" row that "Accept Submission" or "Accept and Skip Review"
  brought along goes with the revision or the submission file it came from;
- a copyedited file deleted after "Send To Production" disappears from
  "Production Ready Files".

The "Delete" dialog ("Are you sure you wish to delete this item? This action
cannot be undone.") speaks of one item, and nothing on the copy's row shows
the link. Deleting a copy leaves its original in place.
Question: is a copied file meant to share its fate with its source? Lean: a
defect; the dialog promises one deletion, and the next stage can lose the
file it works on without a word.
Basis: probe, 2026-12-29. <sup>[f-a8](#fn-a8)</sup> <sup>td10</sup>

<a id="a10"></a>
**A10 — A role's stages cannot all be unticked in the "Edit" form, which says saved** · ❓ · minor.
On Settings › Users & Roles › Roles, a manager who opens a role's "Edit"
form, clears every ticked box under "Stage Assignment", be it one or
several, and saves reads "Your changes have been saved."; the form,
reopened, shows them all ticked again. Clearing one stage while ticking
another saves. The box on the role's own row in the list does clear the last
stage. The screen is *Roles configuration*'s.
Question: is a role meant to keep at least one stage, and if so should the
form say so instead of "saved", and the row's box refuse too? Lean: the
form's "saved" is wrong either way, and the two routes should agree.
Basis: probe, 2026-12-29. <sup>[f-a10](#fn-a10)</sup> <sup>td20</sup>

<a id="a11"></a>
**A11 — No notice for an editor assigned after the acceptance with no message** · ❓ · minor.
An Editor or Section Editor assigned to a submission that already sits at
Copyediting, through "Assign" with the message box left empty, opens the
stage to the four panels and no notice, while the Editor already assigned
reads "Assign a copyeditor using the Assign link in the Participants list."
on the same submission. Whether a Section Editor's participation is limited to
recommendations makes no difference. Once a message is sent, a discussion is
saved, a participant is removed or a copyedited file is added, their notice
is brought in line with the other editors'.
Question: should an editor assigned through "Assign" once the submission
sits at Copyediting read the notice the other assigned editors read? Lean:
yes, a defect of that route: the form brings the editors' notices up to
date only when it sends a message.
Basis: probe, 2026-12-29. <sup>[f-a11](#fn-a11)</sup> <sup>td6</sup>

<a id="a14"></a>
**A14 — A Journal Manager assigned as the submission's Copyeditor is offered both decisions, and both are refused** · 🐞 · minor.
A Journal Manager who is assigned to the submission as its Copyeditor opens
Copyediting as a Copyeditor does: the panels, without "Assign" and without
"Activity Log". "Send To Production" and "Cancel Copyediting" show all the
same. Pressing either leaves the workflow for the access-denied page "You do
not have permission to record this decision on this submission.", and
nothing is recorded. Expected: no decision buttons, as for any Copyeditor,
or the decision's first page, as for a Journal Manager who is not assigned.
A manager who is the submission's Author meets the same refusal
([→ Workflow screen & stage access A13](U24-workflow-screen-and-stage-access.md#a13)).
Basis: probe, 2026-12-29. <sup>[f-a14](#fn-a14)</sup> <sup>td3</sup>

<a id="a15"></a>
**A15 — An Editor removed from a submission keeps its copyediting notice** · 🐞 · minor.
An Editor taken off the submission with "Remove" on the "Participants" panel
can still open it, as any Editor can, and goes on reading the notice they
had, "Assign a copyeditor using the Assign link in the Participants list.".
It no longer follows anything: it stays beside a new discussion, under "The
submission is currently in the Production stage.", and after "Back To
Copyediting". Expected: no notice, as for a Journal Manager or Editor who is
not assigned. A removed Section Editor cannot open the stage any more, so
only the manager-level roles can meet this.
Basis: probe, 2026-12-29. <sup>[f-a15](#fn-a15)</sup> <sup>td6</sup>

<a id="a16"></a>
**A16 — The notice stays after a copyedited file is uploaded, unless the window is closed with "OK"** · 🐞 · minor.
A Copyeditor or editor uploads a file in the "Upload/Select Files" window of
"Copyedited Files" and leaves the window by "Cancel" or "Close", which ask
nothing. The file is in the list for every editor, and the author's My
Submissions list reads "Copyedited Files Uploaded: 1". Every assigned editor
still reads "Assign a copyeditor using the Assign link in the Participants
list.", after a reload too, until someone opens the window again and presses
"OK". Expected: the notice goes when the file arrives, however the window is
left.
Basis: probe, 2026-12-29. <sup>[f-a16](#fn-a16)</sup> <sup>td6</sup>

<a id="a17"></a>
**A17 — "Cancel Copyediting" on a scheduled article leaves it scheduled, and its issue publishes it while it stands in review** · 🐞 · user-visible.
An Editor schedules an article from Copyediting, then records "Cancel
Copyediting". The article goes back to its review round and the bubble reads
"Review (Round 1)"; only its publication pages still say "Status:
Scheduled", with "Unschedule". Nothing on the way warns of it. When the
journal's issue is published, the article is published with it: readers can
open it, the bubble goes on reading "Review (Round 1)", and "Accept
Submission" ends on an "Error" dialog, "You can not record a decision or
recommend a decision for this submission because it has already been
published.". On a press the monograph goes back to review and stays
scheduled in the same way. Expected: the decision unschedules the
submission, or says that it is still scheduled.
Basis: probe, 2026-12-29. <sup>[f-a17](#fn-a17)</sup> <sup>td16</sup>

### OMP

<a id="omp1"></a>
**OMP1 — "Cancel Copyediting" on a press returns to the review stage the monograph last had** · ✅ · —.
A press has two review stages. "Cancel Copyediting" returns the monograph to
External Review when it has an external round, otherwise to Internal Review
when it has an internal round, and to Submission when it has neither (the
last case is [A1](#a1)); a cancelled round does not count. A journal, with
one review stage, needs no such choice. Intended: the press's two stages are the difference, not the
decision.
Basis: probe, 2026-12-29. <sup>[f-omp1](#fn-omp1)</sup> <sup>td13</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server has no Copyediting stage** · ✅ · —.
A preprint server's workflow is a single stage, Production. Its workflow
menu lists "Production" alone, its Roles screen installs Preprint Server
Manager, Moderator, Author, Reader and Editorial Board Member and no
Copyeditor, its "Assign"
form offers only roles from that list, with the predefined messages
"Discussion (Production)" and "Editor Assigned", and neither "Send To
Production" nor "Cancel Copyediting" exists anywhere on its screens. A typed
Copyediting address lands where the preprint opens anyway: on Production for
a manager or a Moderator while it is not posted, on "Title & Abstract" once
it is, and always on "Title & Abstract" for the Author.
Intended: the application ships that way.
Basis: probe, 2026-12-29. <sup>[f-ops1](#fn-ops1)</sup> <sup>td22</sup>

### Retired

<a id="a2"></a>
**A2 — Copyediting: "Upload/Select Files" on "Copyedited Files" opened a window titled "Upload Review File"** · ✅ · retired. Fixed upstream (pkp/ui-library#1009, for pkp/pkp-lib#13461).

<a id="a9"></a>
**A9 — The "Request Copyedit" discussion was listed under the Copyeditor's name** · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — After "Send To Production" the "Copyediting" entry's discussions panel took the Production heading when reached from the menu** · ✅ · retired. Not on this version.

<a id="a13"></a>
**A13 — The decision page back from Copyediting was headed for the wrong stage after a review round** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-28: OJS
`1838d13871` and OMP `079b6c4f89` (lib/ui-library `0f33b2fc`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7`), all three on lib/pkp
`8b5600c3fc`. "Live-probed 2026-12-29" is the drive of this version (the same
commits): OJS and OMP, each part in at least two runs on scratch journals and
presses of its own, with OPS as the control; the readings are in the notes td1
to td22. Its kept scripts are
`lines/stable-3_5_0/shared/playwright/checks/U32-stable-3_5_0/K1/k1.js` (the
screen, every role, the ways in), `K2/k2.js` (the notice box), `K3/k3.js` (the
two lists, the window, copies, the author's view), `K4/k4.js` (the two
decisions, the stage afterwards, scheduled and published) and `K5/k5.js`
("Assign" and its messages, tasks, the roles' boxes, the templates, OPS).

<a id="fn-a"></a>
**a** — The stage's panels: `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js`, `[WORKFLOW_STAGE_ID_EDITING]`: `getPrimaryItems` pushes `WorkflowNotificationDisplay`, `FileManager` namespace `FINAL_DRAFT_FILES`, `DiscussionManager`, `FileManager` namespace `COPYEDITED_FILES`, in that order; `getSecondaryItems` pushes `ParticipantManager`; `getActionItems` is note c's. `useWorkflowConfigOMP.js` deep-merges `workflowConfigEditorialOMP.js` over the OJS config, and the OMP file has no `[WORKFLOW_STAGE_ID_EDITING]` entry, so the press shows the OJS roster. Titles and descriptions from `useFileManagerConfig.js`: `submission.finalDraft` "Draft Files" with `fileManager.draftFilesDescription`, `fileManager.copyeditedFiles` "Copyedited Files" with `fileManager.copyeditedFilesDescription`. `DiscussionManager.vue` mounts the grid `grid.queries.QueriesGridHandler` in a `GridWrapper` keyed on the submission and the selected stage; the grid heads itself by its `stageId` parameter, here `submission.queries.editorial` "Copyediting Discussions". The common config shows `user.authorization.accessibleWorkflowStage` (the no-access box) when the stage is outside `permissions.accessibleStages`, which is *Workflow screen & stage access*'s rule. Live-probed 2026-12-29: td1, td2.

<a id="fn-b"></a>
**b** — Stage sets: `registry/userGroups.xml`. OJS (`1838d13871`): manager no `stages`; editor, sectionEditor, guestEditor, author and translator `1,3,4,5`; productionEditor `4,5`; copyeditor and marketing `4`; designer, indexer, layoutEditor and proofreader `5`; funding `1,3`; externalReviewer `3`; reader, subscriptionManager and editorialBoardMember none. OMP (`079b6c4f89`): the same with `2` added to editor, sectionEditor, author, translator and funding, no guestEditor, plus volumeEditor `1,2,3,4,5`, chapterAuthor `4,5`, internalReviewer `2`. Stage 4 is `WORKFLOW_STAGE_ID_EDITING`. `editor` and `productionEditor` carry the manager's `roleId`, so an unassigned one is given every stage by `lib/pkp/classes/submission/maps/Schema.php` (`currentUserAssignedRoles` from the global role when the user has no assignment on the submission); `translator`, `volumeEditor` and `chapterAuthor` carry the author's. The Roles list is `lib/pkp/controllers/grid/settings/roles/UserGroupGridHandler.php`: the row's stage boxes call `assignStage` / `unassignStage` → `_toggleAssignment()`, which creates or deletes one `UserGroupStage` row with no check for the last one (`grid.userGroup.assignedStage`, `grid.userGroup.unassignedStage`); the "Edit" form is `form/UserGroupForm.php`, whose boxes are headed "Stage Assignment" (A10: note f-a10). Live-probed 2026-12-29: td2, td20.

<a id="fn-c"></a>
**c** — Decision roster: `classes/submission/maps/Schema.php::getAvailableEditorialDecisions()` in OJS and OMP, `case WORKFLOW_STAGE_ID_EDITING`: `new SendToProduction()`, `new BackFromCopyediting()`, chosen by the submission's active stage, with no branch on its status, so a scheduled or published submission keeps both. Buttons: `workflowConfigEditorialOJS.js` `getActionItems` adds `WorkflowActionButton` with `editor.submission.decision.sendToProduction` "Send To Production" (`isPrimary`) and `editor.submission.decision.backFromCopyediting` "Cancel Copyediting" (`isWarnable`), each under `isDecisionAvailable(submission, DECISION_*)`; the action items open the right-hand column, above the secondary items. Permissions: `lib/pkp/classes/submission/maps/Schema.php::checkDecisionPermissions()`; a recommend-only editor gets `canMakeDecision` only when `Repo::decision()->getDecisionTypesMadeByRecommendingUsers($stageId)` is non-empty, and both apps list a type for `WORKFLOW_STAGE_ID_SUBMISSION` alone (A5). A decision on a published submission is refused by `PKPSubmissionController` with `api.decisions.403.alreadyPublished`; a scheduled one is not. Live-probed 2026-12-29: td3, td15, td16.

<a id="fn-d"></a>
**d** — The box is `WorkflowNotificationDisplay.vue`, which asks for the signed-in user's own rows of `NOTIFICATION_TYPE_ASSIGN_COPYEDITOR` and `NOTIFICATION_TYPE_AWAITING_COPYEDITS` on the submission. Texts: `notification.type.assignCopyeditors`, `notification.type.awaitingCopyedits`. Rows are written by `lib/pkp/classes/notification/managerDelegate/PKPEditingProductionStatusNotificationManager.php::updateNotification()` for each stage assignment of the submission's current stage with `ROLE_ID_MANAGER` or `ROLE_ID_SUB_EDITOR`: with a `SUBMISSION_FILE_COPYEDIT` file both types are removed; otherwise, with a `Query` on this stage AWAITING is created and ASSIGN removed, and with none the reverse; on Production both are removed. It runs on a decision that `lib/pkp/classes/decision/Repository.php::getSubmissionNotificationTypes()` lists (A6); on the "Assign" form's message (`PKPStageParticipantNotifyForm::sendMessage()`), not on its save (`StageParticipantGridHandler::saveParticipant()`, A11); on a participant removed; on a discussion saved or deleted (`QueriesGridHandler::updateQuery()`, `deleteQuery()`), not when "Add discussion" creates the unsaved row (Rule 3d); on "OK" in the "Upload/Select Files" window of "Copyedited Files" (`ManageCopyeditFilesGridHandler::updateCopyeditFiles()`), not on the upload itself (A16); and on a copyedited file deleted, before the row goes (A7). Nothing in it asks how the submission arrived, so after any of Rule 3a's three decisions the pair appears with the first of these events. It writes and removes rows for the current assignments alone (A15). Live-probed 2026-12-29: td6, td7.

<a id="fn-e"></a>
**e** — "Draft Files": `useFileManagerConfig.js` `FINAL_DRAFT_FILES`, `fileStage` `SUBMISSION_FILE_FINAL`; `FILE_LIST`, `FILE_SELECT_UPLOAD`, `FILE_EDIT`, `FILE_DELETE` and `FILE_SEE_NOTES` for the sub-editor, manager, site-admin and assistant levels, no author entry. Row menu: "Edit" (window "Edit a file"), "More Information", "Delete". "Upload/Select Files" opens `grid.files.final.FinalDraftFilesGridHandler` op `selectFiles`, whose `ManageFinalDraftFilesForm` renders `ManageFinalDraftFilesGridHandler`; both lists' `uploadSelectTitleKey` is `editor.submission.uploadSelectFiles`. Save runs `lib/pkp/controllers/grid/files/form/ManageSubmissionFilesForm.php::execute()`: a ticked file not yet in the list is copied in by `importFile()` (a clone carrying `sourceSubmissionFileId`, line 152); a listed file's tick sets its `viewable` flag, which the clone takes along (Rule 5a), and a cleared box removes nothing. What a deletion does to copies is note f-a8. The window is *Submission files*' mechanism; the instantiation facts are here. Live-probed 2026-12-29: td8, td9, td10.

<a id="fn-f"></a>
**f** — "Copyedited Files": `useFileManagerConfig.js` `COPYEDITED_FILES`, `fileStage` `SUBMISSION_FILE_COPYEDIT`; `ROLE_ID_AUTHOR` has `FILE_LIST` alone, the editorial levels the same set as "Draft Files"; `grid.files.copyedit.CopyeditFilesGridHandler` op `selectFiles` → `ManageCopyeditFilesGridHandler`, whose `updateCopyeditFiles()` recomputes the notices (note d). `lib/pkp/classes/submissionFile/Repository.php::getAssignedFileStages()` gives an author at this stage read access to `SUBMISSION_FILE_COPYEDIT` and not to `SUBMISSION_FILE_FINAL`. The My Submissions cell is *My Submissions*'. Live-probed 2026-12-29: td6, td8, td17.

<a id="fn-g"></a>
**g** — `lib/pkp/classes/decision/types/SendToProduction.php`: from `WORKFLOW_STAGE_ID_EDITING` to `WORKFLOW_STAGE_ID_PRODUCTION`; an `Email` step to the submission's authors, only when it has author participants (Rule 8), then a `PromoteFiles` step (`editor.submission.decision.promoteFiles.production`, target `SUBMISSION_FILE_PRODUCTION_READY`) listing `submission.copyedited` selected and `submission.finalDraft` not selected. Arrival: `Accept` and `SkipExternalReview`, both to `WORKFLOW_STAGE_ID_EDITING`, their `PromoteFiles` target `SUBMISSION_FILE_FINAL`; the first lists the round's `SUBMISSION_FILE_REVIEW_REVISION` files, the second the `SUBMISSION_FILE_SUBMISSION` files; on a press also `AcceptFromInternal`. The way back from Production is `BackFromProduction`, "Back To Copyediting". Live-probed 2026-12-29: td5, td11.

<a id="fn-h"></a>
**h** — `lib/pkp/classes/decision/types/BackFromCopyediting.php`: `getLabel()` returns `editor.submission.decision.backFromCopyediting` "Cancel Copyediting" for every submission; `lib/pkp/pages/decision/DecisionHandler.php` uses it for the page title and the breadcrumb, `lib/pkp/templates/decision/record.tpl` for the heading, and the workflow button prints the same key (note c). `getNewStageId()` (line 77): the external review stage when the submission has an external round, else the internal one when it has an internal round, else Submission (A1, OMP1), each asked of `ReviewRoundDAO::submissionHasReviewRound()`; `CancelReviewRound` deletes its round, so a cancelled one is not found. `runAdditionalActions()` sets the last round to `REVIEW_ROUND_STATUS_RETURNED_TO_REVIEW`, which `ReviewRound` shows as "Returned back to review." under the condition *Review stage & rounds* gives. `getSteps()` adds the "Notify Authors" step alone, when there are authors. A decision deletes no file; the entry hides its lists while the submission stands at an earlier stage. Live-probed 2026-12-29: td12, td13, td14.

<a id="fn-i"></a>
**i** — `workflowConfigAuthorOJS.js` and `workflowConfigAuthorOMP.js` each define `[WORKFLOW_STAGE_ID_EDITING].getPrimaryItems` as `DiscussionManager` then `FileManager` namespace `COPYEDITED_FILES`, with no secondary or action items for the stage, and the author config mounts no `WorkflowNotificationDisplay`. The common items stop at the status box while `hasNotSubmissionStartedStage()` holds. Live-probed 2026-12-29: td17.

<a id="fn-j"></a>
**j** — `lib/pkp/controllers/grid/users/stageParticipant/form/PKPStageParticipantNotifyForm.php::execute()` calls `sendMessage()` only when the message box holds text. It creates a `Query` on the stage with the recipient and the sender as participants, a head note by the sender whose title is the template's compiled subject, a `NOTIFICATION_TYPE_NEW_QUERY` task row for the recipient, and mails the message under the same subject. For `COPYEDIT_REQUEST` it also creates `NOTIFICATION_TYPE_COPYEDIT_ASSIGNMENT` (`notification.type.copyeditorRequest`), whatever the recipient's role, unless they hold one for the submission already (`_addAssignmentTaskNotification()`). "Notify" on a participant opens the same form. Templates: `registry/emailTemplates.xml`, `DISCUSSION_NOTIFICATION_COPYEDITING` "Discussion (Copyediting)" and `COPYEDIT_REQUEST` "Request Copyedit" (`alternateTo` the first), in OJS and OMP. Subjects: `emails.copyeditRequest.subject` "Submission {$submissionId} is ready to be copyedited for {$contextAcronym}", `emails.discussion.subject` "A message regarding {$contextName}". The form offers the groups that hold the stage, which the manager group does not (note b). Live-probed 2026-12-29: td4, td19.

<a id="fn-k"></a>
**k** — OPS (`807f78b9f5`): `classes/core/Application.php::getApplicationStages()` returns Production alone; `registry/userGroups.xml` installs manager, sectionEditor, author, reader and editorialBoardMember, with stage `5` for the first three; `classes/submission/maps/Schema.php` has no editing case; `workflowConfigEditorialOPS.js` names `WORKFLOW_STAGE_ID_EDITING` only in the header's "Preview" condition. `registry/emailTemplates.xml`: `DISCUSSION_NOTIFICATION_PRODUCTION` and `EDITOR_ASSIGN_PRODUCTION` (`mailable.editorAssign.name` "Editor Assigned"), no `COPYEDIT_REQUEST`. Live-probed 2026-12-29: td22.

<a id="fn-l"></a>
**l** — `lib/pkp/pages/authorDashboard/PKPAuthorDashboardHandler.php::submission()` redirects to `dashboard/mySubmissions?workflowSubmissionId=<id>`; the template `lib/pkp/templates/controllers/tab/authorDashboard/editorial.tpl` (the old "Copyediting" tab) is never rendered. Live-probed 2026-12-29: td18.

<a id="fn-m"></a>
**m** — `workflowConfigEditorialOJS.js` `[WORKFLOW_STAGE_ID_EDITING].getActionItems` holds the two decision buttons alone; the `editor.submission.schedulePublication` button is Production's, in both apps, and the Submission stage has none (*[Submission stage](U25-submission-stage.md#schedule)*). Live-probed 2026-12-29: td1.

<a id="fn-o"></a>
**o** — Log lines: `editor.submission.decision.sendToProduction.log` "{$editorName} sent this submission to the production stage.", `editor.submission.decision.backFromCopyediting.log` "{$editorName} has sent this submission back from the copyediting stage." (the log is *Submission activity log & notes*'). Live-probed 2026-12-29: td11, td12.

<a id="fn-p"></a>
**p** — Template names: `mailable.decision.sendToProduction.notifyAuthor.name` "Sent to Production", `mailable.decision.backFromCopyediting.notifyAuthor.name` "Submission Sent Back from Copyediting"; subjects `emails.editorDecisionSendToProduction.subject` "Next steps for publishing your submission", `emails.editorDecisionBackFromCopyediting.subject` "Your submission has been sent back to review". "Request Copyedit" and "Discussion (Copyediting)" are note j's templates, on the same screen. Live-probed 2026-12-29: td21.

<a id="fn-q"></a>
**q** — Pointers and scope prose. The passages carrying this mark name features that describe their own screens and claim no screen of their own.

<a id="fn-s"></a>
**s** — Seeding for the scenarios: the seeded journal `publicknowledge` and roster accounts (passwords = username doubled), scratch submissions through `POST scenarios/submission` with submitter `author.alex`. A submission at Copyediting after review: `decisions: ['sendExternalReview', 'accept']` (on the press `['skipInternalReview', 'accept']`) with, on the seeded journal, one `reviewRounds` entry (a completed `reviewer.julia`) and, on the seeded press, `series: 'monographs'` and no such entry; accepted without review: `decisions: ['skipExternalReview']`, which carries no "Assign a copyeditor…" notice for its editors (A6), nor does a press's `['sendInternalReview', 'acceptFromInternal']`, so a scenario that reads the notice on arrival seeds `accept` (on the press after External Review); a press with an internal round only: `decisions: ['sendInternalReview', 'acceptFromInternal']`. A Copyeditor: a `participants` entry of `role: 'copyeditor'`, which writes the assignment row without the "Assign" form's message, so on an `accept` seed the notice stays at "Assign a copyeditor…" (Rule 3a) until a discussion exists; the "Request Copyedit" path, by "Assign" and by "Notify", is driven on screen. Seeded submissions carry no Copyediting files: a test uploads into "Draft Files" or "Copyedited Files" through "Upload/Select Files" › "Upload File" (scenario 5's submission-stage file is `files: [{file: 'article.pdf'}]`; a revision for the acceptance case is uploaded on the round). The notice box is read by its level-3 "Notification" heading. Mail reads are scoped by recipient in Mailpit at `http://127.0.0.1:8025`, so an email scenario runs on a scratch journal from `POST scenarios/context` with throwaway accounts. Editors: `editor.diana` (OJS, OMP), `manager.maya` for the unassigned-manager case; `sectioneditor.ana` is auto-assigned on a journal (section ART), where `editor.diana` is seeded in `participants`; on the press the series `monographs` auto-assigns `editor.diana`, `sectioneditor.ana` and `sectioneditor.omar`. Never decide on a shared roster submission. Per scenario: 1 an `accept` seed with `{username: 'sectioneditor.omar', role: 'sectionEditor', recommendOnly: true}` in `participants`, `manager.maya` as the unassigned Journal Manager, and `sectioneditor.ravi`, whom the test assigns on screen through "Assign" with no message after the seed (A11); 2 a `sendExternalReview` seed (on the press `skipInternalReview`), the round's file uploaded by the test through "Files for Review" on a journal and seeded on the press (`reviewRounds: [{stage: 'external', reviewers: [], files: [{file: 'article.pdf'}]}]`), and one revision uploaded by the test through "Revisions Uploaded" on both before "Accept Submission" is pressed; 4 an `accept` seed on a scratch journal with the throwaway Copyeditor in `participants`, who uploads through "Copyedited Files"; 5 an `accept` seed, on the seeded journal with `copyeditor.sam` in `participants` and on a scratch press with its throwaway editor and author alone, the test first uploading one copyedited file through "Copyedited Files" and saving one discussion with an uploaded file attached through "Add discussion" (`tasks[]` seeds a discussion but no attached file); a discussion needs a second person, `copyeditor.sam` on the journal and the author on the press; 8 an `accept` seed with one file uploaded by `editor.diana` through "Copyedited Files", read as `author.alex`; 9 `['sendInternalReview', 'acceptFromInternal']` for the first monograph and `['sendInternalReview', 'sendExternalReview', 'accept']` for the second; 10 a scratch preprint server from `POST scenarios/context` with throwaway `users[]` of `roles: ['manager']`, `['sectionEditor']` (the Moderator) and `['author']`, and one submitted preprint of that author with the Moderator in `participants`, read as the manager. Scenario 7's first submission and scenario 9 seed no `reviewRounds` entry, so the round the submission returns to has no reviewer and its box reads "Waiting for reviewers to be assigned."; scenario 7's second submission seeds one, its one reviewer `{status: 'completed', confirmed: true}`. Scenarios 3, 4, 6 and 7, and on a press 5, run on one scratch journal each from `POST scenarios/context` with throwaway `users[]` of `roles: ['editor']`, `['copyeditor']` (scenarios 3 and 4; two accounts in 3, for its control), `['author']`, `['productionEditor']` (scenario 6) and `['externalReviewer']` (scenario 7); each of its submissions is seeded with the throwaway author as `submitter` and the throwaway editor in `participants` (nobody is auto-assigned on a scratch journal, and the notice shows only to an assigned editor). Scenarios 3, 6 and 7 do so because each reads a mailbox, scenario 4 because "Removed file." is a notice the server keeps for the account until one of its pages shows it, so a shared account could show it to another test. Scenario 3's journal is seeded with `context.acronym`, the abbreviation its subject ends on. Scenario 3's second submission is a `skipExternalReview` seed with the first Copyeditor in `participants` too; since its discussion mails that Copyeditor, the emails and Tasks rows of the first submission are read by their subject and title. Scenario 6's first submission has one file uploaded through each list first; the submitter is always assigned as Author, so its second one has the Author taken off on screen with "Remove" on "Participants", and may keep both lists empty (td11). Scenario 7's first submission has one file uploaded through "Draft Files". Mailpit is read by recipient address; scenario 3's no-mail control is bounded by an email to the first Copyeditor that is sent after the second one's assignment: on a journal the second Copyeditor is assigned before the first, on a press before the request is sent again through "Notify". The recipe is the tooling's: no screen shows it.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-29 (Rule 1), as the assigned Editor and as an unassigned Journal Manager: top to bottom "Notification" (the Editor only), "Draft Files", "Copyediting Discussions", "Copyedited Files", each list's line as quoted; on the right "Send To Production" (white on blue), "Cancel Copyediting" (red on white), then "Participants". "Schedule For Publication" absent on Copyediting and on Submission, present on Production; the publication pages in the side menu.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-29 (Actors preamble, rows 1, 8), one submission opened as every role. All panels: Journal Manager, Editor and Production editor unassigned; the assigned Production editor, Section Editor, Guest Editor (OJS), Copyeditor, Marketing and sales coordinator. Author view: Author, Translator, and on OMP Volume editor and Chapter Author; the dashboard's address answers them with the page "The current role does not have access to this operation.". "You don't currently have access to that stage of the workflow.": assigned Layout Editor, Proofreader, Designer, Indexer, Funding Coordinator, and a manager assigned as Layout Editor. Unassigned Section Editor, Guest Editor and Copyeditor: an empty panel under "Error" with the same sentence as the page. A manager who is only the Author: the editorial panels under "Error" / "You are not allowed to access these files.". The permission level on "Roles": "Journal Manager" (OJS), "Press Manager" (OMP), on a scratch context and on one made on "Create Journal" / "Create Press". `admin` with the manager role ended in the database and Copyeditor or Section Editor left: that role's screen on a submission they were assigned to; on any other the header with nothing under it and the page error `TypeError: object is not iterable (cannot read property Symbol(Symbol.iterator))` (*Workflow screen & stage access* A8, its note f-a8).

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-29 (Actors rows 5, 6; A5, A14). Both buttons: assigned Editor, Production editor, Section Editor and Guest Editor, unassigned Journal Manager, Editor and Production editor. "Send To Production" was recorded by an unassigned Production editor; "Cancel Copyediting" was seen by them, not pressed. None: Copyeditor, Marketing and sales coordinator, Author, and a recommend-only Section or Guest Editor (the box ticked on "Participants" › "Edit"), with a deciding editor beside them and without; "Assign" stayed and opened its form. A Journal Manager assigned as a recommend-only Section Editor: none. The box was accepted for a submission's one editor, who reads on review "You can not make a recommendation until an editor is assigned with permission to record a decision." and on Copyediting nothing.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-29 (Actors row 7), as Editor, Journal Manager, Production editor, Section Editor and (OJS) Guest Editor. Title "Assign Participant". Roles on a journal: "Journal editor", "Production editor", "Section editor", "Guest editor", "Copyeditor", "Marketing and sales coordinator", "Author", "Translator"; on a press: "Press editor", "Production editor", "Series editor", "Copyeditor", "Marketing and sales coordinator", "Author", "Volume editor", "Chapter Author", "Translator". The drop-down blank, then "Discussion (Copyediting)", "Request Copyedit". "Cancel" with a person chosen, with a message chosen too, and with text typed: no question, nobody listed, no email, no Tasks row. The back arrow ("Close") asked after a chosen person and after typed text; nobody assigned.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-29 (Rule 2), each landing read at once and after a reload. "Accept Submission" on a journal's review and a press's External Review: "Revisions" the one list, the revision ticked, the file in "Files for Review" not offered; with no revision "Draft Files" read "No Items". "Accept and Skip Review": "Submission Files", two offered, the unticked one not brought along. On a press's Internal Review "Revisions" read "No items found." with a revision in the round's "Revisions Uploaded", and "Draft Files" was empty. "Back To Copyediting" on a submission once reviewed and on one never reviewed. The bubble "Copyediting" and no "Status" box each time. The whole job walked in order on one submission (Purpose): the Copyeditor's upload to "Copyedited Files", the Author reading it there and replying in the editor's discussion, "Send To Production"; and "Cancel Copyediting" on another.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-29 (Rules 3 to 3c; Actors row 2; Side effects; A3, A6, A7, A11, A15, A16), read on the same page and after a reload, as an assigned Editor, a Section Editor and a recommending Section Editor, with an unassigned Journal Manager, the Copyeditor and the Author as controls.
- On arrival: "Assign a copyeditor…" after "Accept Submission" (journal review, press External Review); no box after "Accept and Skip Review", a press's Internal Review and "Back To Copyediting", the last with and without a discussion on the stage.
- Messages: a Copyeditor assigned with no message changes nothing; "Request Copyedit", "Discussion (Copyediting)", a typed message and "Notify" each bring "Awaiting Copyedits." on the same page. "Add discussion" with no Copyeditor: after a reload; a Section Editor outside it read "No Items" under the box.
- What starts the box: after "Accept and Skip Review" a message, a discussion saved, deleted or left by "Close", a participant removed, "OK" in the "Copyedited Files" window with nothing changed; after "Back To Copyediting" a message and a discussion saved and deleted; after a press's Internal Review a message. The rest of Rule 3a's list for these two is note d's code.
- Files: one in "Draft Files" changes nothing. One in "Copyedited Files": the box goes on "OK", with the new row's box ticked or clear, for every assigned editor; after "Cancel" or "Close" it stays, after a reload too, and goes when somebody presses "OK" there later. The last file deleted: no box on the same page, after a reload or for the others, from either sentence; then "OK" in the window brought "Assign a copyeditor…" at once and a saved discussion "Awaiting Copyedits." after a reload.
- An Editor, a Section Editor and a recommending one assigned through "Assign" with no message: none, until a message, a saved discussion or a removed participant.
- An Editor removed from "Participants": still "Assign a copyeditor…" after another's discussion, in Production and after "Back To Copyediting"; the removed Section Editor could not open the stage.
- In Production: none for the assigned editors, from no box and from either sentence before.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-29 (Rule 3d), on a submission accepted from review and on one accepted without review: the only discussion deleted, "Assign a copyeditor…" after a reload for the Editor and both Section Editors; with one of two left the box stayed. A "—" row alone: the box as before, or none after "Accept and Skip Review". The last saved discussion deleted beside a "—" row: "Awaiting Copyedits." over up to four reloads; the row gone (by "Delete", "Close", a reload or the tab closed), "Assign a copyeditor…".

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-29 (Rules 4, 6; Actors rows 3, 4). "No", "File Name", "Date uploaded", "Type"; the row menu "Edit", "More Information", "Delete", the same for a Word file and a PDF, for `admin` as manager, Journal Manager, Editor and Production editor assigned and not, and the assigned Section Editor (a recommending one too), Guest Editor (OJS), Copyeditor and Marketing and sales coordinator, each of whom uploaded a file to each list and deleted it. The dialog as quoted; "Cancel" leaves the row, "OK" brings "Removed file.". The name downloads the file, for the Author too, whose list has no other control. "Copyedited Files Uploaded" read 0, 1, 2, then 3 with a file copied in from "Draft Files", 2 after a deletion and 1 after the copy's source was deleted. "More Information" as the Copyeditor: the alerts "The current role does not have access to this operation." and "undefined", "History" on "Loading", "Notes" working; as the Editor "History" fills.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-29 (Rules 5 to 5d), above both lists. One group, "Copyediting"; a file attached to a discussion of the stage in it, its box seen, not saved. With "Show files from all accessible workflow stages.": "Submission", "Review" (a press: "Internal Review", "External Review"), "Copyediting", "Production" for the manager-level roles and Section and Guest Editors; "Copyediting", "Production" for an assigned Production editor; "Copyediting" alone for the assistants. On a Submission file there, as the Editor: "More Information" two alerts and "Loading"; "Edit" a window with only "The current role does not have access to this operation."; "Delete", "OK" the same sentence as an alert and nothing deleted; the name a page of `{"status":false,"content":"The current role does not have access to this operation.",…}`; on the stage's own rows all four work.
Uploading: the wizard's titles and steps as quoted; the file listed in a second tab before "OK", and kept after "OK" with its box clear, "Cancel" and "Close". The wizard left on step 1, 2 or 3: "Cancel" no file, no question; "Close" the file kept, step 1 alone asking "The data on this form has changed. Do you wish to continue without saving?" (steps 2 and 3 on "Draft Files" only). Boxes: a new row clear; a listed file ticked and saved opens ticked in its own list's window; a copy of it ticked, a copy of an unticked file clear. The same source ticked again: a second copy. A revision of a listed file: the same "No". A row's arrow: "More Information", "Edit", "Delete"; deleted there and the window left by "Cancel", the file is gone. No message after "OK" or "Complete"; the review round's window, the control, reported "Review files updated.".

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-29 (Rules 5c, 5d; A8), read after a reload. Original deleted, copy gone: "Copyedited Files" to "Draft Files"; "Draft Files" to "Copyedited Files"; a Submission file, its "Draft Files" copy and that copy's "Copyedited Files" copy; a copyedited file and its "Production Ready Files" copy; a revision deleted on the round after "Accept Submission", and a submission file after "Accept and Skip Review", each with its "Draft Files" copy. Controls: a deleted copy leaves its original, which still downloads, and a deleted "Production Ready Files" copy leaves the Copyediting files. The dialog's words were the same each time.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-29 (Rule 8; Side effects), as Editor, Section Editor and unassigned Journal Manager. Both pages, the ticks and the closing window as quoted; the email to one Author, or to both when two are assigned; the skipped page "This step has been skipped and no email will be sent."; the ticked files alone in "Production Ready Files", the originals staying; recorded with both lists empty too. The assigned Editor's box gone. With no Author assigned: "Select Files" alone, the same closing sentence. The log line under the name of whoever pressed; no email when skipped, a sent one as the control.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-29 (Rule 9; Side effects; A1): heading, last breadcrumb and browser tab "Cancel Copyediting" on each of 11 submissions on a journal and 14 on a press; "Notify Authors" alone, "Record Decision" on it; the closing window, the email's subject and body and the log line as quoted, for a submission reviewed and for one never reviewed. With no Author assigned: a page with its heading, "Cancel" and "Record Decision".

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-29 (Rule 9a; A1, OMP1), each landing read at once and after a reload. On the round: no reviewer "Waiting for reviewers to be assigned."; a review not confirmed "New reviews have been submitted."; both of two confirmed "Returned back to review."; one confirmed and one invited, or an invitation accepted, "Awaiting responses from reviewers."; the one reviewer declined "Returned back to review." (several declined, and one taken off with "Cancel Reviewer", not driven); one confirmed with a recommend-only editor who had not recommended "Awaiting recommendations from editors."; two rounds, Round 2. On Submission: never reviewed; the only round cancelled, then "Accept and Skip Review". A press: internal round only, Internal Review; internal then external, External Review; the external round cancelled and accepted from Internal Review, Internal Review. The never-reviewed one's Submission stage offered "Send for Review" (a press: "Send to External Review", "Send to Internal Review"), "Accept and Skip Review", "Decline Submission".

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-29 (Rule 9b), from the menu and after a reload, as Editor, Journal Manager, Section Editor, Copyeditor and Author: the box alone in the main column, "Participants" to its right, the Author without it. Accepted again: each list with its earlier file, the ticked revision (after "Accept and Skip Review" the submission file) beside the old one in "Draft Files".

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-29 (Rule 10), as `admin`, Journal Manager, Editor, Production editor, Section Editor, Copyeditor and Author: no decision button and no notice on "Copyediting" once Production was active; "Copyediting Discussions" from the menu, after a reload and at the typed address, listing the discussion opened on Copyediting and not the one opened on Production; "Upload/Select Files", the row menus and "Add discussion" offered to the editors and the Copyeditor, "Add discussion" to the Author, seen and not pressed. No decision button on "Copyediting" once Review or Submission was active, nor on the other stages' entries while Copyediting was.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-29 (Rule 10a; A17), published and scheduled on the screens, read as Editor and Section Editor: both buttons and "Assign a copyeditor…" on each. Published: "Record Decision" for either decision answers 403 and "Error" / "You can not record a decision or recommend a decision for this submission because it has already been published."; nothing changed, no log line, no email; "OK" left the decision page with "Record Decision" on it. Scheduled: both recorded. The scheduled one sent back is note f-a17's.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-29 (Rule 11): "View" on My Submissions lands on "Copyediting", with "Copyediting Discussions" ("Add discussion") and "Copyedited Files" with its line, the file name a link that downloads, no other panel, box or button. On a submission at Submission and on one in review: the box, headed "Status", alone.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-29 (Rule 12): the old address opened the panel on My Submissions at the submission's current stage, for one at Copyediting, one in review and one at Submission; no tabs.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-29 (Rule 7; Side effects; A4). After "OK": "Notification sent to users.", "User added as a stage participant."; the discussion listed after a reload, the assigning editor under "From". The email from the assigning editor: subject, greeting ("Dear {name},"), link and steps as described, last line "— Reply to this comment at #{number} Author or unsubscribe from emails sent by {journal}.". The two Tasks rows, in either order. The task still there after its own link was pressed, a copyedited file, "Send To Production", "Back To Copyediting", "Cancel Copyediting" and a reply; gone with "Delete", the discussion row staying. The discussion deleted: its row gone, the task there. The Copyeditor removed from "Participants": both rows, and the task's link on an empty workflow window under "Error". "Discussion (Copyediting)": its subject and the one row. No message: no email, no row. "Request Copyedit" sent to a Marketing and sales coordinator, a Section Editor and a Translator, and with "Notify" to an assigned Copyeditor: email, discussion and task each time; a second request to one person: a second discussion row, one task. Production's tasks: on OJS after "Galleys Complete", on OMP after "Galleys Complete" and "Index Completed", sent by the editor to the assigned person, by the editor to themselves and by the assigned person; a journal has no index messages. Live-probed 2026-12-30 (Rule 7, the discussion listed; OJS, OMP, two runs each; `lines/stable-3_5_0/shared/playwright/checks/U35-stable-3_5_0/K3/k3.js`, part `letters`): not on the page the message was sent from, there after a reload; the way back through the workflow menu, with no reload, driven on the Submission stage, whose panel is the same component.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-29 (Settings, first bullet; A10), on a scratch context, the installed boxes also on one made on "Create Journal" / "Create Press". Every row has "Edit" and "Remove"; a pressed box answers "Copyeditor role unassigned from Copyediting stage." / "Copyeditor role assigned to Copyediting stage." and reads the same after a reload. Forms without "Stage Assignment": Journal Manager, Editor, Production editor, Reader. The Copyeditor's box off on the row: an empty workflow window under "Error"; Copyediting swapped for Production in the form: the no-access box, as for a Layout Editor, Section Editor and Author with the box off; the role absent from "Assign" and its assigned members from "Participants", back with the box. On for Layout Editor: the panels, and the role in "Assign". The form with every box cleared, one (Copyeditor, Marketing and sales coordinator) or all (Section Editor): "Your changes have been saved.", all ticked again.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-29 (Settings, bullets 2, 3), Settings › Workflow › Emails › "Add and edit templates". The decisions' two emails on the list with the subjects quoted; edited, "Notify Authors" opened on the edited subject and body of each. "Discussion (Copyediting)" on the list, "Request Copyedit" a row in its window; renamed, the row and the drop-down changed and the list kept "Discussion (Copyediting)", the task still raised. An added template: a third line, its own subject, no task. "Remove" on "Request Copyedit", confirmed: gone from the drop-down; back after "Reset All".

<a id="fn-td22"></a>
**td22** — Live-probed 2026-12-29 (Purpose; OPS1), on a scratch server and, for "Roles", on one made on "Create Server": the manager's and the Moderator's menu lists "Production" alone under "Workflow", the Author's no stage; "Post the preprint" and "Decline Submission"; no copyediting decision, notice or panel. `workflowMenuKey=workflow_4` typed: "Production" for a manager and a Moderator on an unposted preprint, "Title & Abstract" on a posted one and for the Author on both. "Assign": "Preprint Server manager", "Moderator", "Author"; a blank line, "Discussion (Production)", "Editor Assigned". "Roles" has the one stage column "Production" and no Copyeditor; the four templates are not on Manage Emails ("No items found.").

<a id="fn-a1"></a>
**f-a1** — `BackFromCopyediting::getNewStageId()` (note h) falls through to `WORKFLOW_STAGE_ID_SUBMISSION` when the submission has no round on either review stage. The step's description is `editor.submission.decision.backFromCopyediting.notifyAuthorsDescription`, the email `emails.editorDecisionBackFromCopyediting.subject` and `.body`, the same whatever the destination (lib/pkp `8b5600c3fc`). Live-probed 2026-12-29: td12, td13.

<a id="fn-a3"></a>
**f-a3** — The delegate's editing branch (note d) asks for a `Query` on `WORKFLOW_STAGE_ID_EDITING`; no stage assignment or user group enters the test. `QueriesGridHandler::deleteQuery()` recomputes the pair after the discussion is gone. Live-probed 2026-12-29: td6, td7.

<a id="fn-a4"></a>
**f-a4** — `NOTIFICATION_TYPE_COPYEDIT_ASSIGNMENT` is created in the notify form (note j) and named elsewhere only where its text and link are made; no code of lib/pkp, OJS or OMP deletes it when a file or a decision arrives. `sendMessage()` only logs `LAYOUT_COMPLETE` and `INDEX_COMPLETE`, although its comment says they remove the layout and index tasks. Live-probed 2026-12-29: td19.

<a id="fn-a5"></a>
**f-a5** — Note c. The review stage's "Recommend…" controls are the review stage's own configuration, absent from `[WORKFLOW_STAGE_ID_EDITING]`. Live-probed 2026-12-29: td3.

<a id="fn-a6"></a>
**f-a6** — `lib/pkp/classes/decision/Repository.php::getSubmissionNotificationTypes()` returns the pair for `Decision::ACCEPT` and `Decision::SEND_TO_PRODUCTION` only; `SKIP_EXTERNAL_REVIEW`, OMP's `ACCEPT_INTERNAL` and `BACK_FROM_PRODUCTION` fall through to an empty list, and neither app overrides it (read again at lib/pkp `8b5600c3fc`). "Send To Production" removes the editors' pair, so a submission moved back has none. Live-probed 2026-10-02 on `stable-3_5_0` (OJS `091fb65453`, OMP `9c5e24246c`, both lib/pkp `cf3f984335`), on the PKP test dataset: after each of the three decisions, on submissions with no copyedited file and no Copyediting discussion, the assigned editors found no notice above "Draft Files", on landing or after a reload, while the dataset's submissions accepted from a review round showed "Assign a copyeditor…". Up to 3.3 one "Accept" decision served the skip-review and internal paths and was in the list (code read). Live-probed 2026-12-29 at the commits above, td6: the three ways again, and "Awaiting Copyedits." missing after "Back To Copyediting" with a discussion on the stage.
What the refresh corrects in the report: the missing "Awaiting Copyedits." after `Decision::BACK_FROM_PRODUCTION`, which it has as "(code)" or as not driven, was seen on screen; and its Summary's "The notice shows only after "Accept Submission"" holds on arrival alone, since `PKPEditingProductionStatusNotificationManager::updateNotification()` brings the notice with the next message, discussion saved or deleted, participant removed, or "OK" in the "Copyedited Files" window.
Issue report: [docs/issues/U71-OMP10-copyediting-no-assign-copyeditor-notice.md](../../../../docs/issues/U71-OMP10-copyediting-no-assign-copyeditor-notice.md), filed as [pkp-e2e#560](https://github.com/pkp/e2e/issues/560).

<a id="fn-a7"></a>
**f-a7** — `lib/pkp/classes/submissionFile/Repository.php::delete()`: for a `SUBMISSION_FILE_COPYEDIT` file it calls `updateNotification()` for the pair before `$this->dao->delete($submissionFile)`, so the delegate still counts the file being deleted and removes both types, and nothing recomputes them once the row is gone. The walk on `stable-3_5_0` is the issue report's. On Production the delegate removes both types whatever the count (note d). Live-probed 2026-12-29: td6, the Production half included.
What the refresh corrects in the report's copyediting half: "not later" in its Summary and "until the next copyedited file" under its "What goes with it" are wrong, since `PKPEditingProductionStatusNotificationManager::updateNotification()` also runs on the next discussion saved and on "OK" in the "Upload/Select Files" window of "Copyedited Files", and not on the upload alone (A16).
Issue report: [pkp-e2e#862](https://github.com/pkp/e2e/issues/862) ([docs/issues/U26-A9-deleted-revision-no-task-back.md](../../../../docs/issues/U26-A9-deleted-revision-no-task-back.md)).

<a id="fn-a8"></a>
**f-a8** — `lib/pkp/classes/migration/install/SubmissionFilesMigration.php` line 64 declares `source_submission_file_id` as a foreign key to `submission_files` with `onDelete('cascade')`, so the database deletes a copy with its source. The column is filled by `ManageSubmissionFilesForm::importFile()` (line 152) and by `submissionFile/Repository::copy()` (line 411), which the decision pages' "Select Files" step uses. `Repository::delete()` names no source link, so the copy goes without a log line or a recomputed notice of its own (lib/pkp `8b5600c3fc`). Live-probed 2026-12-29: td10.

<a id="fn-a10"></a>
**f-a10** — `UserGroupForm::execute()` calls `_assignStagesToUserGroup()` only inside `if ($assignedStages)`, so a form saved with every box clear leaves the stored stages untouched; `UserGroupGridHandler::_toggleAssignment()` has no such guard (note b; lib/pkp `8b5600c3fc`). Live-probed 2026-12-29: td20.

<a id="fn-a11"></a>
**f-a11** — `StageParticipantGridHandler::saveParticipant()` (line 329) recomputes only the decision-stage notices, and only for a manager-level group; the pair is recomputed in `sendMessage()`, which runs with a message only (notes d, j). The recommend-only flag enters neither. Live-probed 2026-12-29: td6.

<a id="fn-a14"></a>
**f-a14** — `checkDecisionPermissions()` (note c) looks for the user's manager or sub-editor assignments on the stage and, finding none, falls back to their manager-level group, so both buttons show; `DecisionAllowedPolicy` (`lib/pkp/classes/security/authorization/internal/`) finds the Copyeditor assignment, skips it as not editorial and denies with `editor.submission.workflowDecision.disallowedDecision` (lib/pkp `8b5600c3fc`). Live-probed 2026-12-29 (OJS, OMP): both buttons pressed, the access-denied page, the submission still at Copyediting; an unassigned Journal Manager got the decision's first page.

<a id="fn-a15"></a>
**f-a15** — `StageParticipantGridHandler::deleteParticipant()` deletes the stage assignment and then calls `updateNotification()`, which walks the submission's present assignments (note d): the removed editor's stored row is neither changed nor removed, then or later (lib/pkp `8b5600c3fc`). Live-probed 2026-12-29: td6.

<a id="fn-a16"></a>
**f-a16** — The upload stores the file through `lib/pkp/classes/submissionFile/Repository.php::add()`, which updates notifications for revisions only; the pair is recomputed by the window's "OK", `ManageCopyeditFilesGridHandler::updateCopyeditFiles()` (lib/pkp `8b5600c3fc`). Live-probed 2026-12-29: td6.

<a id="fn-a17"></a>
**f-a17** — `BackFromCopyediting` changes the stage and the round's status and leaves the publication scheduled; OJS's `IssueGridHandler::publishIssue()` publishes every publication scheduled for the issue and asks nothing about the submission's stage (OJS `1838d13871`). Live-probed 2026-12-29: on OJS the article back on "Review (Round 1)", "Status: Scheduled" and "Unschedule" on its publication pages, no warning on the decision page; its public address 404 before "Publish Issue" and 200 with the article after; the bubble unchanged; "Accept Submission" refused at "Record Decision". A scheduled article sent on to Production, the control, read "Published". On OMP back in review and still "Scheduled" with "Unschedule"; what the publication date's arrival does there was not driven.

<a id="fn-omp1"></a>
**f-omp1** — Note h: the order of `BackFromCopyediting::getNewStageId()`; OMP's `Schema.php` uses the shared class unchanged. Live-probed 2026-12-29: td13.

<a id="fn-ops1"></a>
**f-ops1** — Note k. Live-probed 2026-12-29: td22.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Copyediting stage (editorial view): notice box, Draft Files, discussions, Copyedited Files | workflow → "Copyediting" menu entry | AFFW-356, 357, 358, 359 |
| Copyediting stage: Participants panel | workflow → "Copyediting" → right column | AFFW-360 |
| Copyediting decision buttons "Send To Production", "Cancel Copyediting" | workflow "Copyediting" → right column, above "Participants" | AFFW-361, 362 |
| Copyediting stage (author view): discussions and Copyedited Files | My Submissions → View → "Copyediting" | AFFW-363 |
| "Upload/Select Files" window on Draft Files (select op, selection grid) | "Draft Files" → "Upload/Select Files" | GRID-019 · GRID-020 |
| "Upload/Select Files" window on Copyedited Files (select op, selection grid) | "Copyedited Files" → "Upload/Select Files" | GRID-014 · GRID-015 |
| Notice box texts and the Copyeditor's task | workflow "Copyediting" notice box; header Tasks panel | NOTIF-042 · NOTIF-043 · NOTIF-032 |
| Legacy author-dashboard "Copyediting" tab | `{journal}/authorDashboard/submission/{id}` (forwards to the current workflow; the tab never renders) | AFFW-705 |

## Reference — code anchors

- `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js` · `workflowConfigEditorialOMP.js` (no editing-stage entry) · `workflowConfigEditorialOPS.js` (no editing stage) — panels, notice component and buttons
- `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigAuthorOJS.js` · `workflowConfigAuthorOMP.js` — the author view
- `lib/ui-library/src/pages/workflow/components/primary/WorkflowNotificationDisplay.vue` — the notice box
- `lib/ui-library/src/managers/FileManager/useFileManagerConfig.js` (`FINAL_DRAFT_FILES`, `COPYEDITED_FILES`) · `useFileManagerActions.js`
- `lib/ui-library/src/managers/DiscussionManager/DiscussionManager.vue` · `lib/ui-library/src/components/GridWrapper/GridWrapper.vue` · `lib/pkp/controllers/grid/queries/QueriesGridHandler.php` — the "Copyediting Discussions" panel and its notice recompute
- `classes/submission/maps/Schema.php::getAvailableEditorialDecisions()` (OJS, OMP, OPS) · `classes/decision/Repository.php::getDecisionTypesMadeByRecommendingUsers()` (OJS, OMP) · `lib/pkp/classes/submission/maps/Schema.php` (`currentUserAssignedRoles`, `checkDecisionPermissions()`)
- `lib/pkp/classes/decision/types/SendToProduction.php` · `BackFromCopyediting.php` (A1, OMP1) · `Accept.php` · `SkipExternalReview.php` · `lib/pkp/pages/decision/DecisionHandler.php` · `lib/pkp/templates/decision/record.tpl` · `lib/pkp/classes/decision/steps/PromoteFiles.php` · `lib/pkp/classes/decision/Repository.php::getSubmissionNotificationTypes()` (A6)
- `lib/pkp/classes/mail/mailables/DecisionSendToProductionNotifyAuthor.php` · `DecisionBackFromCopyeditingNotifyAuthor.php` · `registry/emailTemplates.xml` (`COPYEDIT_REQUEST`, `DISCUSSION_NOTIFICATION_COPYEDITING`)
- `lib/pkp/classes/notification/managerDelegate/PKPEditingProductionStatusNotificationManager.php` · `lib/pkp/classes/notification/PKPNotificationManager.php`
- `lib/pkp/controllers/grid/files/final/{FinalDraftFilesGridHandler,ManageFinalDraftFilesGridHandler}.php` (GRID-019/020) · `lib/pkp/controllers/grid/files/copyedit/{CopyeditFilesGridHandler,ManageCopyeditFilesGridHandler}.php` (GRID-014/015) · `lib/pkp/controllers/grid/files/form/ManageSubmissionFilesForm.php` (`importFile()`, A8)
- `lib/pkp/classes/migration/install/SubmissionFilesMigration.php` (`source_submission_file_id`, A8) · `lib/pkp/classes/submissionFile/Repository.php` (`add()`, A16; `copy()`, A8; `getAssignedFileStages()`; `delete()`, A7)
- `lib/pkp/controllers/grid/users/stageParticipant/StageParticipantGridHandler.php` (A11) · `deleteParticipant()` (A15) · `form/PKPStageParticipantNotifyForm.php` (`sendMessage()`, A4)
- `registry/userGroups.xml` (OJS, OMP, OPS) — stage sets and permission levels · `lib/pkp/controllers/grid/settings/roles/UserGroupGridHandler.php` · `form/UserGroupForm.php` (A10) · `classes/core/Application.php::getApplicationStages()` (OPS)
- `lib/pkp/classes/security/authorization/internal/DecisionAllowedPolicy.php` (A14) · `classes/controllers/grid/issues/IssueGridHandler.php::publishIssue()` (OJS, A17)
- `lib/pkp/pages/authorDashboard/PKPAuthorDashboardHandler.php::submission()` · `lib/pkp/templates/controllers/tab/authorDashboard/editorial.tpl` (AFFW-705, never rendered)
- Locale: `lib/pkp/locale/en/{submission,editor,notification,emails,manager}.po`
- App divergence points checked: no app subclass of the decision types, grid handlers or notification delegates; OMP's editorial config adds no editing-stage entry; OPS has no editing stage, no Copyeditor group and no editing decisions
