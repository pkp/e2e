---
name: submission-activity-log-and-notes
status: verified
---

# Submission activity log & notes

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Editors need to know what has happened to a submission and who did it,
and they need a place for remarks meant for each other only. The button
**"Activity Log"** in the workflow screen's header opens a window titled
"Activity Log & Notes" with two tabs. **"History"** is the submission's
permanent record: one line per event (a decision, an assignment, a file
uploaded, most emails sent; Rules 3, 7), each with its date and the
person who acted, and for an email the full text as it was sent.
**"Notes"** holds short internal notes the editors write on the
submission; the Author, the reviewers and the assistant roles never see
them. <sup>a</sup>

This spec owns the window, how its lines read, the email and file
lines, and the notes. Every other line is written by an action on
another feature's screen, and that feature's spec quotes its wording
(Rule 3). <sup>p</sup>

A neighbouring record is not this window: a file's own "History" and
"Notes" in its "More Information" window
([→ Submission files](U36-submission-files.md#more-information)). A
discussion has no history of its own; the emails of its first message
and its attached files are listed here (Rules 6, 7). <sup>v2</sup> On a
journal or a press {OJS OMP} the Author re-reads the emails editors
sent them on their own "Notifications" list on the review stage, not
here ([→ the author's letters](U26-review-stage-and-rounds.md#author-emails)).
A preprint server's Author has no such list: a decision email such as
"Your submission has been declined" is listed on the editors' "History"
and nowhere in the Author's view. <sup>a</sup>

## Actors & permissions

Who is offered the header's "Activity Log" button is the workflow
screen's rule ([→ Workflow screen & stage access](U24-workflow-screen-and-stage-access.md),
its Actors row "Activity Log"). In the rows below, the **editorial
readers** are the people it is offered to: the manager-level roles (a
Journal Manager, and on a journal or a press {OJS OMP} an Editor and a
Production editor), and an assigned Section Editor or an assigned Guest
Editor {OJS} (a press has no Guest Editor). A Journal Manager or an
Editor who is on the submission in another role alone, as its Author or
as an assistant, counts as that role and is not offered the button. Each
is a reader while the header offers them the button. Nothing inside the
window depends on the stage the submission is in. <sup>b</sup>

A Site Administrator is an editorial reader through a manager or
editor role in the journal, not as Site Administrator alone. With the
Journal Manager role, or on a journal or a press {OJS OMP} the Editor
role, they read every submission's log; with Section Editor alone, the
log of the submissions they are assigned to. <sup>c</sup> <sup>v1</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open "Activity Log & Notes"** (the header's "Activity Log"; Rule 1) | • The editorial readers<br>• Assistant roles (Copyeditor, Layout Editor, Proofreader, Funding Coordinator and the others), Author, Reviewer, Reader: never; their header has no "Activity Log"<br>• A Site Administrator whose journal roles are Section Editor or assistant roles only: on a submission they are assigned to, they are what that role is, so a Section Editor is a reader and an assistant is not; on any other the header has no "Activity Log" and nothing stands under it ([→ Workflow screen & stage access' A8](U24-workflow-screen-and-stage-access.md#a8))<br>• A Site Administrator whose only journal role is Reader: never; the submission does not open for them (an "Error" window reading "The current role does not have access to this operation." over an empty workflow screen with no header buttons) <sup>b</sup> <sup>c</sup> <sup>v1</sup> |
| **Read "History"**, with its "Download" and "View Email" (Rules 2–9) | • Every editorial reader. One who is also an author of the submission reads it with the reviewers of anonymous reviews hidden (Rule 9) <sup>c</sup> |
| **Add a note** ("Notes"; Rule 10a) | • Everyone the window opens for <sup>d</sup> |
| **Delete a note** ("Notes"; Rule 10c) | • Every editorial reader, on any note, whoever wrote it <sup>d</sup> |

## Fields & validation

**"Notes" tab** (Rule 10). <sup>d</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Add Note" | No | A text box headed "Add Note", with a button "Add Note" under it. The window shows no length limit. An empty box is accepted ⚠ [A2](#a2). How the text shows is Rule 10a. <sup>d</sup> |

"History" has no fields: no search, no filter and no pages (Rule 2).
<sup>e</sup>

## Rules & state

<a id="window"></a>
1. **The window.** "Activity Log" opens a window titled "Activity Log &
   Notes" over the workflow screen, with the tabs "History" and "Notes",
   in that order. It opens on "History". Closing it ("Close", a click
   beside the window, or the Escape key; Rule 1c) returns to the workflow
   screen as it was; text typed in "Add Note" is Rule 10d. <sup>a</sup>
   <sup>b</sup>
   - 1a. **Loading.** Each tab shows a loading indicator until its
     contents arrive, then the table or the list. <sup>td1</sup>
   - 1b. **Each switch reloads the tab.** A note just posted shows as a
     "Posted new note." line when "History" is opened again from the
     tab, without closing the window. <sup>td2</sup>
   - 1c. **Escape and Back.** Escape does nothing while a tab was the
     last thing pressed or the cursor is in the "Add Note" box; after a
     press on the window's title or beside the notes it closes the window
     again. The browser's "Back" does not close the window alone: it
     leaves the submission's page. <sup>td13</sup>

<a id="history"></a>
2. **"History".** A table with the columns "Date", "User" and "Event",
   one row per line, newest first. It lists every line the submission
   has, with no search, filter or pages. "Date" shows the day alone, in
   the journal's "Date (Short)" format (Settings bullet 1); lines written
   within the same second have no fixed order among them. A submission
   has lines from its first save: one just begun with "Begin Submission"
   already lists two "Submission metadata updated" lines. <sup>e</sup>
   <sup>td3</sup>

<a id="what-is-logged"></a>
3. **What the log records.** Every line is written by an action taken
   elsewhere, at the moment it is taken, or by the automatic review
   reminders {OJS OMP} (Rule 4c); nothing in the window adds a line
   except a note (Rule 10a). Which spec quotes the wording of each
   family of lines: <sup>g</sup>

   | Lines about | For example | Wording stated in |
   |---|---|---|
   | Submitting | "Article submitted" ("Initial submission completed." on a press, "Preprint submitted" on a preprint server), under the Author who pressed "Submit" in the [Submission wizard](U21-submission-wizard.md) | this spec: the three wordings quoted here <sup>g</sup> |
   | Decisions and recommendations | "{editor} declined this submission.", "An email about the decision was sent to {n} reviewer(s) with the subject {subject}." | [Editorial decision recording](U34-editorial-decision-recording.md#email-page) <sup>g</sup> |
   | Participants | "{name} ({username}) was assigned to this submission as a {role}.", "Notification sent to users." | [Stage participants](U35-stage-participants.md#assignment) <sup>g</sup> |
   | Reviewers and reviews {OJS OMP} | the request, reminders, the reviewer's answer, completion, {OJS} "The recommendation for the round {n} review of submission {number} has been set by the editor, {editor}, on behalf of the reviewer, {reviewer}." | [Reviewer assignment & management](U27-reviewer-assignment-and-management.md#read-review), [Reviewer's review](U28-reviewers-review.md) <sup>g</sup> <sup>v3</sup> |
   | Publishing and versions | "The submission was published." ("The submission was posted." on a preprint server), "A new version was created." (with a "Submission metadata updated" line from the same act) | [Publish, schedule & versions](U49-publish-schedule-and-versions.md) <sup>g</sup> |
   | Metadata | "Submission metadata updated" | [Publication metadata](U40-publication-metadata.md), [Contributors & affiliations](U41-contributors-and-affiliations.md) <sup>g</sup> |
   | Files | uploads, revisions, edits, deletions | this spec, Rule 6 <sup>g</sup> |
   | Emails | "An email has been sent: {subject}" | this spec, Rule 7 <sup>g</sup> |
   | Notes | "Posted new note." | this spec, Rule 10a <sup>g</sup> |
   | Publication formats {OMP} | "The publication format "{name}" is made available." | this spec, Rule 11 <sup>g</sup> |

   Closing, reopening, leaving and deleting a discussion write no line;
   the emails of its first message and its attached files do
   (Rules 6, 7). Adding, editing, reordering and deleting a contributor
   write no line either; "Set Primary Contact" writes "Submission
   metadata updated". <sup>g</sup> <sup>v2</sup>

<a id="user-column"></a>
4. **The "User" column.** <sup>h</sup> <sup>i</sup>
   - 4a. **Event lines** name the person who acted. The participant lines
     are the exception
     ([→ Stage participants' A14](U35-stage-participants.md#a14)).
     <sup>h</sup>
   - 4b. **Under "Login As".** While someone acts as another person
     through "Login As"
     ([→ who may impersonate whom](U01-login-and-sessions.md#who-may-impersonate)),
     an event line names the person signed in, alone, under "User";
     nothing under "User" says that they acted as somebody. A name inside
     the line's text is the one of the person acted as: the {editor} of a
     decision's line, the {username} of a file line. A text with no
     name, such as "Posted new note.", leaves the person acted as unsaid.
     Email lines, and the publication format lines {OMP}, name the person
     acted as under "User". <sup>h</sup> <sup>v4</sup>
   - 4c. **Email lines** name the sender when a person sent the email
     from a window of their own: a decision's email, a reviewer's
     request, reminder or thanks, the reviewer's own answer, the
     "Revised Version Uploaded" email. The column is empty for the
     emails the journal sends by itself: the submission acknowledgement,
     "needs an editor", the editor assigned automatically at submission,
     and the automatic review reminders {OJS OMP}. It is empty as well
     for the emails of a discussion's first message and for the
     Participants panel's "Notify" and "Assign" messages, although a
     person sent them ⚠ [A1](#a1).
     <sup>i</sup> <sup>td4</sup> <sup>v5</sup>
     - An automatic review reminder {OJS OMP} also adds an event line,
       "An automatic reminder email was sent to to {reviewer} regarding
       their review assignment", with nothing under "User". <sup>i</sup>
       <sup>v5</sup>
     - The "Review complete" email {OJS OMP} is also one the journal
       sends by itself, when a Reviewer submits a review, yet its line
       names the editor who received it under "User" ⚠ [A5](#a5).
       <sup>i</sup>
     - After "Log Response" {OJS OMP}, with which a Journal Manager
       records a reviewer's answer for them (Rule 20 of
       [Reviewer assignment & management](U27-reviewer-assignment-and-management.md)),
       the email's line names the Reviewer, as if they had answered
       themselves; the event line of the same act names the manager who
       pressed it. <sup>i</sup> <sup>v5</sup>

<a id="row-actions"></a>
5. **Row actions.** A line with an action starts with an arrow at its
   left (a screen reader reads "Settings"). Pressing the arrow opens a
   strip under the line holding the action: "Download" on a file's
   upload or revision line (Rule 6a), "View Email" on an email line
   (Rule 7). Other lines have no arrow. <sup>f</sup> <sup>v3</sup>

<a id="file-lines"></a>
6. **File lines.** Each change to a submission file adds a line naming
   the file. A change to a file already in the list is logged under the
   name it had before the change: <sup>j</sup> <sup>v6</sup>
   - a new file: "Revision "{file name}" was uploaded for file
     {number}.", worded as a revision
     ([→ Submission files' A22](U36-submission-files.md#a22));
   - a revision of a file: "A file revision "{file name}" was uploaded
     for submission {number} by {username}.", with the name of the file
     that was replaced, not of the new one;
   - a save of the file's details, the upload wizard's "2. Review
     Details" step included: "The metadata for file "{file name}" was
     edited by {username}.", with the name before the save. An upload
     through the wizard so adds two lines, both under the name the file
     was uploaded with; for a revision, the details line names the new
     file. The same line comes from "OK" in "Upload/Select Files"
     {OJS OMP} when it changes the tick of a file already in the list;
     with the ticks unchanged "OK" adds nothing;
   - a deletion: "A file "{file name}" was deleted for submission
     {number} by {username}.", with the name the file had when it was
     deleted.

   A file copied into another list counts as a new file, whether through
   "Upload/Select Files", by a decision's "Select Files" page
   ([→ Editorial decision recording](U34-editorial-decision-recording.md#select-files))
   or by "Create New Version"
   ([→ Publish, schedule & versions' A18](U49-publish-schedule-and-versions.md#a18)).
   So does a file attached to a discussion's message. A copy adds the new
   file's line alone; a file uploaded in the discussion's window adds the
   details line too. <sup>j</sup> <sup>td5</sup> <sup>v12</sup>
   - 6a. **"Download".** A new-file or revision line offers "Download".
     A new-file line's fetches the file first uploaded; a revision line's
     fetches the version that revision replaced, under the name the line
     gives. The file as it stands after a revision is on no line until
     it is revised again; its name in the file list downloads it. A
     line whose file has since been deleted keeps its text and loses its
     arrow; so does a discussion's file line once the discussion is
     deleted. The file's copies on other lists {OJS OMP} are deleted with
     it ([→ Submission files' A13](U36-submission-files.md#a13)): their
     lines lose the arrow as well, and only the file itself gets a
     deletion line. <sup>j</sup> <sup>td6</sup> <sup>v7</sup>
   - 6b. **A revision's two lines.** Uploading a revision of a file adds
     the revision line to this log as well as to the file's own
     "History", where the file has one, each with its own "Download".
     <sup>k</sup> <sup>td7</sup> <sup>v7</sup>
   - 6c. **A cancelled upload keeps its lines** ⚠ [A6](#a6). "Cancel" in
     the upload wizard, at any step, leaves the file list as before
     ([→ Submission files](U36-submission-files.md#cancel-restore)), but
     this log, and for a revision the file's own "History" too, keep the
     lines the upload wrote, under the person who cancelled: <sup>j</sup> <sup>v8</sup>
     - **A revision**: "A file revision "{file name}" was uploaded…" with
       the name of the file that was put back, and, from the putting
       back, a second one with the name of the cancelled file, or the
       name typed for it on step 2. When step 2 had been saved, "The
       metadata for file "{cancelled file's own name}" was edited by
       {username}." stands between them. "Download" on the line of the
       file that was put back fetches that file; on the cancelled file's
       line it leaves the workflow for a page reading "404 Not Found". A
       galley's "Change File" {OJS OPS} cancelled: the same.
     - **A revision with a second file picked** by "Change File" on step 1
       {OJS OMP}: three revision lines, naming the file put back, the
       first pick and the second pick. "Download" on the first pick's
       line fetches that file, though it was never kept; the "404 Not
       Found" page is behind the second pick's.
     - **A new file** {OJS OMP}: its new-file line, without an arrow, and
       the details line when step 2 had been saved. The list never shows
       the file, and no line says that it was cancelled.

<a id="email-lines"></a>
7. **Email lines.** Most emails the workflow sends about the submission
   add the line "An email has been sent: {subject}"; Rule 7b lists those
   that add none. An email sent to each recipient separately (a
   discussion's first message, for one) adds one line per recipient; one
   email sent to several people together (a decision to two Authors) adds
   one line. The emails of a reply in a discussion add no line.
   <sup>v5</sup> "View Email" opens a window titled "View Email" holding
   "From: "{name}" <{address}>", "To: "{name}" <{address}>" (everyone the
   email went to, separated by commas), "CC: {address}" and "BCC:
   {address}" (only when the email had them, addresses only), "Subject:
   …", and under them the body as it was sent, without the footer the
   journal adds to the recipient's copy. Attached files are not listed.
   A subject longer than about 250 characters is cut, ending in "...",
   on the line and in "View Email"; the recipient's copy has it whole.
   <sup>i</sup> <sup>td8</sup>
   - 7a. **With the mail server unreachable** the line is added all the
     same, with its "View Email", although no email left
     ([→ Stage participants' A22](U35-stage-participants.md#a22)).
     <sup>i</sup> <sup>v9</sup>
   - 7b. **Emails that add no line** ⚠ [A13](#a13): <sup>i</sup>
     - the copy of a decision's email that goes to the submission's other
       contributors (the line's "To:" lists the Author alone);
     - "A new version was created for "{title}"";
     - "Resume your submission to {journal}", sent by the wizard's "Save
       for Later";
     - {OJS OMP} "Editor Recommendation", sent when an editor who may only
       recommend does so;
     - {OJS} "Payment Request Notification";
     - {OPS} "Preprint Posted Acknowledgement" and "New Version Posted
       Acknowledgement".

8. **Language.** Each event line is worded in the interface language of
   the person reading it, not of the person who acted; an email's
   subject stays as it was sent. <sup>l</sup> <sup>td9</sup>
   - 8a. **File lines in another language.** A file line shows the
     file's name only to a reader whose interface language is the
     submission's own, whatever language the person acting worked in.
     Read in French (Canada), the lines of a submission in English read
     "La révision « » a été téléversée pour le fichier 12." and "Les
     métadonnées du fichier « » ont été modifiées par {username}.", where
     an English reader of the same lines reads "Revision "article.pdf"
     was uploaded for file 12." and "The metadata for file "article.pdf"
     was edited by {username}."; a French submission's lines have empty
     names for an English reader ⚠ [A7](#a7). On a press {OMP} the created
     and removed lines of a publication format named in one language only
     (Rule 11) have an empty name the same way for a reader in the other.
     <sup>l</sup> <sup>v10</sup>

<a id="author-editor"></a>
9. **An editorial reader who is also an author** {OJS OMP}. When the
   reader is assigned to the submission as its author as well, the
   log hides the reviewers of reviews whose review type is not "Open":
   <sup>m</sup> <sup>td10</sup> <sup>v11</sup>
   - a reviewer's acceptance and decline lines read "Anonymous Reviewer"
     under "User", and reviewer names inside event texts read
     "Anonymous Reviewer";
   - a file a reviewer uploaded has two lines, "Revision "" was uploaded
     for file {n}." and "The metadata for file "" was edited by Anonymous
     Reviewer.", both with "Anonymous Reviewer" under "User", no file name
     and no "Download";
   - the line of an editor's "Revert Decision" ("{editor} has marked the
     round {n} review for submission {number} as unconsidered.") reads
     "Anonymous Reviewer" under "User", whatever the review type.

   An "Open" review's other lines read as for any editorial reader,
   except two, which hide the reviewer whatever the review type ⚠
   [A8](#a8): the assignment line, "Anonymous Reviewer has been assigned to
   review submission {number} for review round {n}.", and, for a reviewer
   unassigned before they answered, "The round {n} review by Anonymous
   Reviewer for submission {number} has been cleared.". A reviewer who had
   accepted and was then cancelled is named in that second line. A
   preprint server has no reviews. <sup>m</sup>

<a id="notes"></a>
10. **"Notes".** The tab lists the submission's notes, each with its
    writer's full name, its date and time in the journal's "Date & Time
    (Short)" format (Settings bullet 2), its text and, for the people
    Actors row 4 names, a "Delete" button. They are listed as they were
    posted, oldest first, most of the time; a new note can show above
    older ones ⚠ [A14](#a14). A submission with no note reads "There are
    no notes to display.". Under the list sits the "Add Note" box and
    button. These are the submission's notes only: a file's notes and a
    discussion's messages are not listed here.
    A note posted while someone acts as another person through "Login
    As" is listed under the name of the person acted as; its "History"
    line reads the person signed in under "User" (Rule 4b). <sup>d</sup>
    <sup>v4</sup>
    - 10a. **Adding.** "Add Note" saves the text as a new note: the
      message "Note posted." appears, the note shows in the list, the
      box empties, and "History" gains "Posted new note." under the
      writer's name. With the box empty, "Add Note" posts a
      note with no text all the same ⚠ [A2](#a2). Line breaks typed in
      the box are not kept, so the text shows in one run. Tags are
      applied rather than shown: "&lt;b&gt;bold&lt;/b&gt;" shows the word
      bold in bold type. Text in angle brackets that is no known tag is
      left out: "Ask &lt;name&gt; about the figures" shows "Ask about the
      figures". A lone "&lt;", as in "p&lt;0.05", shows as typed. <sup>d</sup>
      <sup>td11</sup>
    - 10b. **A tall note.** A note taller than about eight lines on
      screen (about 1,200 characters in a browser window 1280 pixels
      wide, more in a wider one) shows cut short with a "Read More"
      button under it; pressing it shows the whole note and the button
      goes. A note typed on many short lines shows as one run
      (Rule 10a) and gets no button; nor does a short note. <sup>n</sup>
      <sup>td12</sup>
    - 10c. **Deleting.** "Delete" opens a dialog titled "Confirm" asking
      "Are you sure you wish to delete this note?" with "OK" and
      "Cancel". "OK" removes the note with the message "Note deleted.";
      "Cancel" keeps it. The "Posted new note." line stays on "History",
      and the deletion adds no line. When another editor has just
      deleted the same note, "OK" shows no message and the note stays in
      the list until the tab is opened again ⚠ [A15](#a15).
      <sup>d</sup>
    - 10d. **Text not added.** With text typed in the box and not added:
      <sup>td13</sup>
      - Switching to "History" asks "The data on this form has changed.
        Do you wish to continue without saving?". "Cancel" keeps "Notes"
        and the text; "OK" opens "History", and the box is empty on the
        way back. This holds with notes or without.
      - After "OK" on that switch, on a submission with no note, closing
        the window on "History", with "Close", a click beside it or
        Escape (Rule 1c), asks the same question again, although the
        switch already discarded the text ⚠ [A10](#a10). "Cancel" keeps
        the window on "History"; "OK" closes it, and the next page reload
        asks nothing. Opening "Notes" again before closing ends this: the
        window then closes without asking.
      - Closing the window from "Notes" while the submission has no note:
        "Close", or Escape where it works (Rule 1c), asks the same
        question; "Cancel" keeps the window and the text, "OK" closes it
        and the text is gone. A click beside the window asks only once
        the cursor has left the box; with the cursor still in it the
        window closes and the text is gone, without a question ⚠
        [A3](#a3).
      - Closing the window from "Notes" once the submission has a note
        drops the text at once, without asking [A3](#a3).
      - After a close that dropped the text without asking, every page
        change or reload asks the browser's "Leave site?", although
        nothing is typed, until one is answered "Leave"; opening and
        closing the window in between does not end it ⚠ [A9](#a9).
      - Deleting a note drops the typed text as well: "Confirm" asks
        about the note alone, and after "OK" the box is empty [A3](#a3).
      - Once the cursor has left the box, going to another page or
        reloading asks the browser's own "Leave site?": staying keeps the
        window and the text, leaving drops the text, with notes or
        without. With the cursor still in the box, F5, the browser's
        "Back" and closing the tab ask nothing and the text is lost
        [A3](#a3).

11. **Publication formats** {OMP}. Creating, deleting, approving and
    making available a publication format each add a line naming the
    format: "The publication format "{name}" is made available.", "…is
    no longer available.", "…is approved for publication.", "…is no
    longer published.", "…was created." and "…was removed.". Deleting a
    format also adds a deletion line for each of its files (Rule 6).
    <sup>o</sup> <sup>v13</sup>
    - 11a. **A format's files.** Setting a file's terms, approving its
      proof and revoking the approval each add only "The metadata for file
      "{file name}" was edited by {username}." ⚠ [OMP2](#omp2).
      <sup>o</sup>

## Side effects

- **Posting a note** adds "Posted new note." to "History" under the
  writer's name (Rule 10a) and shows "Note posted.". Nobody is emailed,
  no Tasks row is raised, and nothing reaches the Author. <sup>d</sup>
- **Deleting a note** shows "Note deleted." and adds no line (Rule 10c).
  <sup>d</sup>
- **Opening the window, "Download" and "View Email"** add no line and
  send nothing. <sup>f</sup>

## Settings that modify behavior

- **"Date (Short)"** (Settings › Website › Setup › "Date & Time"; install
  default the year-month-day form, "2026-09-23"). The "Date" column of
  "History" prints each day in the chosen form (Rule 2). <sup>e</sup>
- **"Date & Time (Short)"** (the same tab; install default "2026-09-23
  11:55 AM"). Each note prints its date and time in the chosen form
  (Rule 10). Left at its default it follows "Date (Short)": with
  30.12.2026 chosen there, notes read "30.12.2026 06:30 AM". Once it has
  a form of its own, "Date (Short)" no longer touches the notes.
  <sup>d</sup>

## Cross-feature interactions

- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*:
  the header's "Activity Log" button and who is offered it. <sup>b</sup>
- *[Submission files](U36-submission-files.md#more-information)*: a
  file's own "More Information" window, with its "History" ("Show events
  from prior versions" included) and "Notes" ("Earlier Revision Notes"
  included); the actions whose lines Rule 6 states. <sup>j</sup>
- *[Tasks & discussions](U37-tasks-and-discussions.md#discussion-window)*:
  the discussion emails and attached files whose lines Rules 6 and 7
  state. <sup>g</sup>
- *[Reviewer assignment & management](U27-reviewer-assignment-and-management.md#read-review)*
  {OJS OMP}: the review lines. <sup>g</sup>
- *[Login and sessions](U01-login-and-sessions.md#who-may-impersonate)*:
  "Login As", whose lines Rule 4b states. <sup>h</sup>
- *[Review stage & rounds](U26-review-stage-and-rounds.md#author-emails)*
  {OJS OMP}: the Author's "Notifications" list of the emails sent to
  them. <sup>a</sup>
- The specs in Rule 3's table: the wording of each family of lines.
  <sup>g</sup>

## Canonical scenarios

Scenarios 3, 5 and 7 run on the seeded journal with ready accounts, each
on submissions seeded for it; the others run on scratch journals with
throwaway accounts. The accounts, the passwords, the mail catcher and the
tooling recipe are in the footnote. <sup>s0</sup>

1. **A note posted, read on "History" and deleted**

   Given: Journal Manager, on a submission its Author submitted, with a
   Section Editor assigned and no note.

   - **The window**: press "Activity Log" in the header: a window titled
     "Activity Log & Notes" opens on "History", the first of its two tabs,
     "History" and "Notes"; "History" is a table with the columns "Date",
     "User" and "Event", newest first, whose lines include "Article
     submitted" ("Initial submission completed." on a press, "Preprint
     submitted" on a preprint server), and each "Date" reads a day alone
     in year-month-day form, such as "2026-09-24"; press Escape: the
     window closes and the workflow screen is as it was (Rules 1, 2, 3;
     Settings bullet 1).
   - **"Notes" with no note**: press "Activity Log" again and select
     "Notes": the tab reads "There are no notes to display.", with the
     "Add Note" box and the "Add Note" button under it (Rule 10).
   - **Text not added, then "Close"**: type "Draft remark." in the box and
     press "Close": the window asks "The data on this form has changed. Do
     you wish to continue without saving?"; press "Cancel": the window
     stays, with "Draft remark." in the box; press "Close" again, then
     "OK": the window closes; press "Activity Log" and select "Notes": the
     box is empty and the tab still reads "There are no notes to display."
     (Rules 1, 10d).
   - **Posting a note**: type "Checked the figures." in the box and press
     "Add Note": the message "Note posted." appears, the note is listed
     with the Journal Manager's full name, its date and time in the form
     "2026-09-24 10:52 PM", its text and a "Delete" button, and the box is
     empty (Rules 10, 10a; Settings bullet 2).
   - **The note on "History"**: select "History" without closing the
     window: its top line reads "Posted new note." under the Journal
     Manager's name (Rules 1b, 10a; Side effects).
   - **Escape after a tab**: with the "History" tab just pressed, press
     Escape: the window stays; select "Notes" and press Escape: the window
     stays; press the window's title, then Escape: the window closes (Rule
     1c).
   - **The browser's "Back"**: press "Activity Log" again, then the
     browser's "Back": the browser leaves the submission's page, and the
     window goes with it (Rule 1c).
   - **The Section Editor's "Delete"**: Section Editor: open the
     submission and press "Activity Log": "History" lists "Posted new
     note." under the Journal Manager's name; select "Notes": "Checked
     the figures." is listed under the Journal Manager's name with
     "Delete"; press "Delete": a dialog titled "Confirm" asks "Are you sure
     you wish to delete this note?" with "OK" and "Cancel"; press "Cancel":
     the note stays; press "Delete" again, then "OK": the message "Note
     deleted." appears and the tab reads "There are no notes to display."
     (Actors row 4; Rule 10c).
   - **The line kept**: select "History": it holds the same lines as when
     the Section Editor opened it, "Posted new note." among them, and none
     for the deletion (Rule 10c; Side effects).
   - **Under "Login As"**: Site Administrator: use "Login As" on the
     Section Editor ([→ who may impersonate whom](U01-login-and-sessions.md#who-may-impersonate)),
     open the submission, press "Activity Log" and select "Notes"; type
     "Posted while acting." and press "Add Note": the note is listed under
     the Section Editor's full name; select "History": its top line reads
     "Posted new note." under the Site Administrator's full name alone
     (Rules 4b, 10).
   - **The Journal Manager's "Delete"**: Journal Manager: press "Activity
     Log" and select "Notes": "Posted while acting." is listed under the
     Section Editor's name with "Delete"; press "Delete", then "OK": "Note
     deleted." appears; "History" still lists both "Posted new note."
     lines (Actors row 4; Rule 10c).
   - **Angle brackets in a note**: select "Notes", type "Ask &lt;name&gt; about
     the figures" and press "Add Note": the note reads "Ask about the
     figures"; type "The difference holds at p&lt;0.05" and press "Add
     Note": the note reads as typed (Rule 10a).
   - **"Read More"**: in a browser window 1280 pixels wide, type "The
     reviewer remarks on the figures and the tables of this manuscript."
     15 times in a row (1,064 characters with the spaces between) and press
     "Add Note": the note shows whole, with no button under it; type the
     same sentence 18 times (1,277 characters) and press "Add Note": the
     note shows cut short, with "Read More" under it; press "Read More":
     the whole note shows and the button goes (Rule 10b).
   - **Control**: on "History", the "Posted new note." line from "Checked
     the figures." reads the Journal Manager's name under "User" and the
     one from "Posted while acting." the Site Administrator's; no "Posted
     new note." line reads the Section Editor's name, under which "Notes"
     listed the second (Rules 4a, 4b, 10).

2. **An email line and "View Email"**

   Given: Journal Manager, on two submissions of the same Author, both
   awaiting a decision on their first stage (on a preprint server,
   Production), the first with a second Author among its participants.

   - **A contributor added, edited and moved**: on the first submission
     press "Activity Log", note the lines of "History" and close the
     window; select "Contributors" in the side menu's "Publication" group
     ("Preprint" on a preprint server;
     [→ Contributors & affiliations](U41-contributors-and-affiliations.md)),
     add a contributor "Nora Newcomer" with the address
     "nora.newcomer@mail.test" and the country "Canada" (on a press, also
     the role "Author"), change the family name to "Newton" with "Edit",
     and move the row to the top of the list with "Order" and "Save
     Order"; press "Activity Log": "History" holds the lines noted and no
     other (Rule 3).
   - **"Set Primary Contact"**: close the window and press "Set Primary
     Contact" on Nora Newton's row; press "Activity Log": "History" has
     gained one line, "Submission metadata updated", under the Journal
     Manager's name (Rules 3, 4a).
   - **The contributor deleted**: close the window, press "Set Primary
     Contact" on the Author's row, then delete Nora Newton's; press
     "Activity Log": "History" has gained one more "Submission metadata
     updated" line, from the primary contact, and none for the deletion
     (Rule 3).
   - **The decision**: close the window, press "Decline Submission" and
     record the decision with its email to the two Authors as the email
     page offers it, noting the page's "Subject:"
     ([→ the email page](U34-editorial-decision-recording.md#email-page)).
   - **The lines, the sender named**: press "Activity Log": "History"
     lists "{the Journal Manager's name} declined this submission." and,
     once for the two Authors, "An email has been sent: {that subject}",
     both with the Journal Manager's name under "User" (Rules 3, 4a, 4c,
     7).
   - **The arrow**: the email line starts with an arrow at its left; press
     it: a strip opens under the line holding "View Email"; the line
     "{the Journal Manager's name} declined this submission." has no arrow
     (Rule 5).
   - **"View Email"**: press it: a window titled "View Email" holds "From:
     "{the Journal Manager's full name}" <{their address}>", one "To:" line
     with the full names and addresses of both Authors, separated by a
     comma, and "Subject: {that subject}", and under them the letter the
     email page held (Rule 7).
   - **A long subject**: on the second submission press "Decline
     Submission", type "The editors have read your submission." eight
     times in a row (311 characters with the spaces between) into
     "Subject:" in place of the subject offered, and record the decision;
     press "Activity Log": the line "An email has been sent: The editors
     have read your submission. …" is cut short, ending in "..."; press its
     arrow, then "View Email": "Subject:" shows the same cut subject; the
     email in the Author's mailbox has all eight sentences in its subject
     (Rule 7).
   - **Control**: close "View Email", select "Notes", then "History": the
     table holds the same lines as before, with none added for opening the
     window or "View Email" (Side effects).

3. **File lines and "Download"** {OJS OMP}

   Given: Journal Manager, on a submission whose "Submission Files" list
   holds "article.pdf", uploaded by its Author, and which on a press has a
   publication format "EPUB" holding the file "article.docx".

   - **The upload's line**: press "Activity Log": "History" lists
     "Revision "article.pdf" was uploaded for file {the file's number}.",
     starting with an arrow; press it, then "Download": "article.pdf"
     downloads (Rules 5, 6, 6a).
   - **A revision**: close the window; revise "article.pdf" with
     "notes.md" through "Upload" on "Submission Files"
     ([→ revising a file](U36-submission-files.md#revise)): "Continue" on
     "2. Review Details", then "Complete" closes the wizard; press
     "Activity Log": "History" gains one line opening "A file revision"
     and ending "was uploaded for submission {number} by {the Journal
     Manager's username}.", and "The metadata for file "notes.md" was
     edited by {the Journal Manager's username}." (Rule 6).
   - **Each line's "Download"**: the revision line starts with an arrow;
     press it: the strip under the line holds "Download", left unpressed;
     the upload line's "Download" still downloads "article.pdf"; close the
     window and press the name "notes.md" on "Submission Files":
     "notes.md" downloads (Rules 5, 6a, 6b).
   - **The file's own "History"**: open "More Actions" › "More
     Information" on "notes.md"
     ([→ Submission files](U36-submission-files.md#more-information)):
     its "History" lists one line with the same opening and ending, with
     its own arrow and "Download", left unpressed too (Rule 6b).
   - **The deletion**: close that window, delete the file from
     "Submission Files" ("Delete", then "OK";
     [→ deleting](U36-submission-files.md#delete)) and press "Activity
     Log": "History" gains "A file "notes.md" was deleted for submission
     {number} by {the Journal Manager's username}."; the upload line and
     the revision line keep their text and no longer start with an arrow
     (Rules 6, 6a).
   - **A publication format created and deleted** {OMP}: close the
     window and open "Publication" › "Publication Formats"
     ([→ the Publication Formats page](U73-publication-formats-proof-terms.md#formats-page));
     press "Add publication format", type "PDF" in "Name" and press "OK":
     the list shows the format; press the arrow before its name, then
     "Delete", then "OK": the format is gone from the list; press
     "Activity Log": "History" lists "The publication format "PDF" was
     created." and "The publication format "PDF" was removed.", both with
     the Journal Manager's name under "User" (Rules 4a, 11).
   - **A publication format deleted with its file** {OMP}: close the
     window and delete the format "EPUB" the same way; press "Activity
     Log": "History" gains "The publication format "EPUB" was removed."
     and "A file "article.docx" was deleted for submission {number} by
     {the Journal Manager's username}." (Rules 6, 11).
   - **Control**: the line "The metadata for file "notes.md" was edited
     by {the Journal Manager's username}." has no arrow, before the
     file's deletion as after it: only upload and revision lines offer
     "Download" (Rule 5).

   A preprint server has no "Submission Files" list
   ([→ Submission files](U36-submission-files.md#file-lists)).

4. **An editor who is also the author** {OJS OMP}

   Given: a person holding the Author and Section Editor roles, who
   submitted the submission and is assigned to it as its Section Editor,
   on a scratch journal whose review type is "Anonymous
   Reviewer/Anonymous Author", with a review round where one Reviewer
   accepted and another declined.

   - **The Reviewer's file**: the Reviewer who accepted: open the review
     and go on to step 3 ([→ step 3](U28-reviewers-review.md#step-3)),
     press "Upload File" above "Reviewer Files", attach "notes.md" and
     finish the upload: the file is listed; the review is not submitted.
   - **The author-editor's "History"**: press "Activity Log": the lines
     recording the one Reviewer's acceptance and the other's decline
     read "Anonymous Reviewer" under "User"; the assignment lines read
     "Anonymous Reviewer has been assigned to review submission {number}
     for review round 1."; these lines name neither Reviewer (Rule 9).
   - **The file's lines**: the same table lists "Revision "" was uploaded
     for file {the file's number}." and "The metadata for file "" was
     edited by Anonymous Reviewer.", both with "Anonymous Reviewer" under
     "User", no file name and no arrow, so no "Download" (Rules 5, 9).
   - **An "Open" review**: the same state on a second scratch journal,
     whose review type is "Open", read by its author-editor: the acceptance
     and decline lines name the Reviewer under "User", and the assignment
     lines still read "Anonymous Reviewer has been assigned to review
     submission {number} for review round 1." [A8](#a8) (Rule 9).
   - **Control**: Journal Manager, on the first journal's submission: the
     acceptance and decline lines name the Reviewer under "User", and the
     assignment lines read "{the Reviewer's name} has been assigned to
     review submission {number} for review round 1."; the file's lines
     read "Revision "notes.md" was uploaded for file {the file's
     number}.", with an arrow, and "The metadata for file "notes.md" was
     edited by {the Reviewer's username}.", both under the Reviewer's name
     (Rules 4a, 5, 6, 9).

   A preprint server has no reviews (Rule 9).

5. **A review an editor changed: its line offers no action** {OJS OMP}

   Given: Journal Manager, on a submission in review with a Section Editor
   assigned, whose "Submission Files" list holds "article.pdf" and one of
   whose Reviewers has submitted a review ({OJS} recommending "Accept
   Submission").

   - **The changed recommendation** {OJS}: press "Read Review" on the
     Reviewer's row, choose "Revisions Required" under "Recommendation" and
     press "Confirm"
     ([→ what an editor can change](U27-reviewer-assignment-and-management.md#modify-review));
     press "Activity Log": "History" lists "The recommendation for the
     round 1 review of submission {number} has been set by the editor, {the
     Journal Manager's name}, on behalf of the reviewer, {the Reviewer's
     name}.", and the line has no arrow: nothing on it opens the change
     (Rules 3, 5).
   - **The review's other lines**: on "History" ("Activity Log" in the
     header), the line "{the Reviewer's name} has been assigned to review
     submission {number} for review round 1." and the lines recording the
     Reviewer's acceptance and the completed review have no arrow either
     (Rule 5).
   - **Control**: in the same table the line "Revision "article.pdf" was
     uploaded for file {the file's number}." starts with an arrow; press
     it: the strip under the line holds "Download" and nothing else; the
     line "An email has been sent: Review accepted: …" starts with one
     too; press it: its strip holds "View Email" and nothing else (Rule
     5).

   A preprint server has no reviews (Rule 9).

6. **The journal's date forms on "History" and "Notes"**

   Given: Journal Manager, on a journal whose date forms are the install's
   defaults, with a submission its Author submitted and no note on it.

   - **At the defaults**: press "Activity Log", select "Notes", type
     "Posted at the default." and press "Add Note": the note's date and
     time read in the form "2026-12-30 06:30 AM" (Rule 10; Settings bullet
     2).
   - **"Date (Short)" changed**: on Settings › Website › "Setup" › "Date &
     Time" ([→ the tab](U10-appearance-and-theming.md)), under "Date
     (Short)", choose the form with the day first and points, such as
     "30.12.2026", and press "Save"; open the submission and press
     "Activity Log": every "Date" on "History" reads in that form; select
     "Notes": the note reads in the form "30.12.2026 06:30 AM" (Rules 2,
     10; Settings bullets 1, 2).
   - **"Date & Time (Short)" with a form of its own**: on the same tab,
     under "Date & Time (Short)", choose "Custom", type "d.m.Y H:i" in its
     box and press "Save"; open the submission's "Notes" again: the note
     reads in the form "30.12.2026 06:30", with no "AM" or "PM" (Rule 10;
     Settings bullet 2).
   - **Control**: on the same tab, under "Date (Short)", choose the first
     form again, such as "2026-12-30", and press "Save"; press "Activity
     Log" on the submission: every "Date" on "History" reads in that form,
     and on "Notes" the note still reads in the form "30.12.2026 06:30"
     (Settings bullets 1, 2).

7. **A file's copy on another list** {OJS OMP}

   Given: Journal Manager, on a submission in Copyediting whose "Submission
   Files" list holds "article.pdf" and "notes.md", uploaded by its Author,
   and whose "Draft Files" list is empty.

   - **The copy's line**: select "Copyediting", press "Upload/Select
     Files" above "Draft Files", tick "Show files from all accessible
     workflow stages.", tick "article.pdf" under "Submission" and press
     "OK" ([→ the window](U32-copyediting-stage.md#select-window)): "Draft
     Files" lists "article.pdf"; press "Activity Log": "History" has gained
     one line, "Revision "article.pdf" was uploaded for file {the copy's
     number}.", under the Journal Manager's name and starting with an
     arrow (Rules 4a, 6, 6a).
   - **"OK" with the ticks unchanged**: close the window, press
     "Upload/Select Files" above "Draft Files" again and press "OK" with
     nothing touched; press "Activity Log": no line is added (Rule 6).
   - **"OK" with a tick changed**: close the window, press "Upload/Select
     Files" once more, tick "article.pdf", whose box opens clear, and press
     "OK"; press "Activity Log": one line is added, "The metadata for file
     "article.pdf" was edited by {the Journal Manager's username}." (Rule
     6).
   - **Control**: "notes.md", left unticked throughout, has the two lines of
     its upload by the Author and no other, and "article.pdf" is listed on
     "Submission Files" as before (Rule 6).

   A preprint server has neither list
   ([→ Submission files](U36-submission-files.md#file-lists)).

8. **An automatic reminder and a logged response** {OJS OMP}

   Given: Journal Manager, on a submission in review with a Section Editor
   assigned and two Reviewers who have not answered, each of whom the
   journal has sent the automatic reminder
   ([→ the reminders](U29-review-setup-and-review-forms.md#reminders)).

   - **The reminder's lines**: press "Activity Log": "History" lists, for
     each of the two, "An automatic reminder email was sent to to {the
     Reviewer's name} regarding their review assignment" and "An email has
     been sent: Will you be able to review this for us?" ("…: Manuscript
     Review Request" on a press), all four with nothing under "User"
     (Rules 3, 4c).
   - **"Log Response"**: close the window; on the first Reviewer's row
     choose "More Actions" › "Log Response", then "Reviewer has accepted
     the invitation to review", and press "Log Response"
     ([→ Reviewer assignment & management](U27-reviewer-assignment-and-management.md));
     press "Activity Log": "History" has gained "{the first Reviewer's
     name} has accepted the round 1 review for submission {number}." with
     the Journal Manager's name under "User", and "An email has been sent:
     Review accepted: …" with the first Reviewer's name under "User" (Rule
     4c).
   - **Control**: second Reviewer: sign in and accept the request
     ([→ accepting](U28-reviewers-review.md#accept)); Journal Manager:
     press "Activity Log" again: "{the second Reviewer's name} has accepted
     the round 1 review for submission {number}." and its "An email has
     been sent: Review accepted: …" both have the second Reviewer's name
     under "User" (Rules 4a, 4c).

   A preprint server has no reviews (Rule 9).

9. **A manager who is only the preprint's Author** {OPS}

   Given: an account holding the Preprint Server Manager and Author roles,
   with a preprint of their own, to which they are assigned only as its
   Author, and a preprint of another Author's, to which they are not
   assigned.

   - **Their own preprint**: type its dashboard address,
     `…/dashboard/editorial?workflowSubmissionId=<number>` with the
     preprint's number: the preprint opens, and its header has no "Activity
     Log" (Actors paragraph 1, row 1).
   - **Control**: type the same address with the other preprint's number:
     the header offers "Activity Log"; press it: the window opens on
     "History" (Actors row 1; Rule 1).

   On a journal and a press, *[Workflow screen & stage
   access](U24-workflow-screen-and-stage-access.md)*, scenario 12, reads
   the same header.

## Coverage

Left out of the scenarios above, by reason:

- **Nothing new to test**:
  - a preprint server's file lines, from a galley's file (Rule 6)
  - the author-editor's "Revert Decision" line reading "Anonymous Reviewer" under "User" (Rule 9)
  - text typed in "Add Note" and not added, then a switch to "History": the question, "Cancel" and "OK" (Rule 10d)
  - leaving the page with text typed and the cursor out of the box: the browser's "Leave site?" (Rule 10d)
  - Escape with the cursor in the "Add Note" box (Rule 1c): it does nothing, as after a tab in scenario 1
  - a note typed on several lines, and one with tags typed (Rule 10a)
  - a discussion's file line losing its arrow once the discussion is deleted (Rule 6a)
  - event lines in the reader's interface language, email subjects as sent (Rule 8)
  - a publication format approved, its approval withdrawn, made available and made unavailable {OMP}: four more wordings of the line scenario 3 reads for a format created and deleted (Rule 11)
  - a preprint server's Author, with no "Notifications" list, and the decline email listed on the editors' "History" only (Purpose)
  - the Editor and the Production editor {OJS OMP}, and the Guest Editor {OJS} (Actors row 1): the Journal Manager's and the Section Editor's offer, which scenario 1 reads
  - a Site Administrator left with Section Editor alone, on a submission assigned to them, and one left with Editor {OJS OMP} (Actors paragraph 2, row 1): the Section Editor's and the Journal Manager's offer, which scenario 1 reads
  - an Editor {OJS OMP} on a submission only as its Author or as an assistant, and a Preprint Server Manager on one only as an assistant {OPS} (Actors paragraph 1, row 1): the header without "Activity Log" of scenario 9
- **Register carries it**:
  - A1 (nothing under "User" for "Notify", "Assign" and a discussion's emails; Rule 4c)
  - A2 (an empty note; Rule 10a)
  - A3, A9, A10 (a typed note dropped without a question, and the needless questions; Rule 10d)
  - A5 (the "Review complete" line; Rule 4c)
  - A6 (a cancelled upload's lines, a galley's "Change File" included; Rule 6c)
  - A7 (empty names in another language; Rule 8a)
  - A8, its "cleared" line (Rule 9): scenario 4 reads the assignment line
  - A13 (the emails that add no line; Rule 7b)
  - A14 (the order of the notes; Rule 10)
  - A15 (a note deleted twice; Rule 10c)
  - OMP2 (a proof's approval logged as a details edit; Rule 11a)
  - {OJS OMP} a file deleted whose copy is on another list: both files' lines without "Download", one deletion line (Rule 6a); the copy going with its original is A13 of *Submission files*
  - {OJS OMP} the file name a revision's line gives, the replaced file's, and its "Download" fetching the replaced version, on this log and in the file's own "History" (Rules 6, 6a, 6b): a fault of this version, which the rules record themselves, with no entry here; scenario 3 reads the line without either
- **Owned by another feature**:
  - no "Activity Log" in the header of the assistant roles, the Author, the Reviewer and the Reader (Actors row 1; *Workflow screen & stage access*, scenarios 4, 7 and 12)
  - {OJS OMP} no "Activity Log" for a Journal Manager who is on the submission only as its Author, or only as an assistant (Actors paragraph 1, row 1; *Workflow screen & stage access*, scenario 12)
  - a Site Administrator whose only journal role is Reader, refused the submission, and one left with Section Editor or assistant roles, whose unassigned submission opens with nothing under the header (Actors row 1; *Workflow screen & stage access*, whose register carries the second as A8)
  - a file's own "More Information" window, "Earlier Revision Notes" and "Show events from prior versions" (Cross-feature interactions; *Submission files*, scenarios 3 and 6)
  - the Author's "Notifications" list {OJS OMP} (Purpose; *Review stage & rounds*, scenario 12)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-30), unreviewed
unless an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | The Activity Log shows no sender for the emails an editor sends with "Notify", "Assign" or a discussion | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A2](#a2) | "Add Note" with an empty box posts a note with no text, on a file's "Notes" and in "Activity Log & Notes" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | Closing the window, reloading or deleting a note can drop a note typed and not added, without asking | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A5](#a5) | The Activity Log names the editor who received a "Review complete" email as its sender | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A6](#a6) | A cancelled upload leaves lines on the Activity Log, and after a revision one of them has a "Download" that leads to "404 Not Found" | 🐞 | minor | — |
| [A7](#a7) | Activity Log file lines show an empty file name when read in a language other than the submission's | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A9](#a9) | After closing drops a typed note, every page change asks "Leave site?" with nothing typed, until one is answered "Leave" | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A10](#a10) | After a switch to "History" discarded a typed note, closing the window asks again whether to continue without saving | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A14](#a14) | A new note can show at the top or in the middle of "Notes" instead of last | 🐞 | minor | — |
| [A15](#a15) | "Delete" on a note another editor has just deleted shows nothing, and the note stays listed | 🐞 | minor · crash: server | — |
| [A8](#a8) | Two lines of an "Open" review read "Anonymous Reviewer" for an editor who is also the author | ❓ | minor | — |
| [A13](#a13) | Some emails about a submission leave no line on the Activity Log | ❓ | user-visible | — |
| [OMP2](#omp2) | A press's log does not say that a format file's proof was approved or its approval revoked | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — The Activity Log shows no sender for the emails an editor sends with "Notify", "Assign" or a discussion** · 🐞 · low.
Three kinds of email an editor sends from the workflow are listed on the
submission's "Activity Log" › "History" with nothing under "User": a
"Notify" message to a participant, the message sent with "Assign", and
the emails of a discussion's first message. <sup>v5</sup> The decision
emails the same editor sends name the editor there.

The log's other email lines already name their sender (decisions,
review requests, an editor's reminders and thanks, the reviewer's
answers) or are the journal's own emails, sent from its contact and
listed with nothing under "User" by design (the acknowledgement, the
automatic review reminders), so these three are the whole list. The
"Review complete" email, which names the wrong person, is a separate
report.
Basis: probe, 2026-10-04. <sup>[f-a1](#fn-a1)</sup>

<a id="a2"></a>
**A2 — "Add Note" with an empty box posts a note with no text, on a file's "Notes" and in "Activity Log & Notes"** · 🐞 · low.
Pressing "Add Note" with the box empty posts a note with no text. It
happens in a file's "More Information" › "Notes" and in the
submission's "Activity Log & Notes" › "Notes". The message "Note
posted." appears, the list gains a note that shows only its writer, its
date and "Delete", and "History" gains "Posted new note.". An empty note
is expected to be refused.

The empty note stays in the list until an editor deletes it. The
"History" line stays whatever happens.

Only the editorial team sees either: neither window opens for an author
or a reviewer, and adding a note sends no email. On a preprint server a
galley has no "More Information", so the fault is met in "Activity Log
& Notes". <sup>v2</sup>
*Submission files* carries the file's "Notes" tab ([→ its A10](U36-submission-files.md#a10)).
Basis: probe, 2026-10-02. <sup>[f-a2](#fn-a2)</sup>

<a id="a3"></a>
**A3 — Closing the window, reloading or deleting a note can drop a typed note without asking** · 🐞 · low.
With text typed in "Add Note" and not added, closing the window with
"Close" asks whether to continue without saving while the submission has
no note. Once it has one, the window closes at once and the text is gone,
with no question, however it is closed.

The text also goes without a question, with notes or without, when the
cursor is still in the box and the editor clicks beside the window,
presses F5 or the browser's "Back", or closes the browser's tab. And
deleting a listed note empties the box: "Confirm" asks about the note
alone.

The question is expected in every one of these cases, as on the tab
switch. A file's "More Information" window never asks on closing, with
notes or without
([→ Submission files' A18](U36-submission-files.md#a18)).
Basis: probe, 2026-12-30. <sup>[f-a3](#fn-a3)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 found more ways the text goes unasked than the report has: a click beside the window while the cursor is still in the box, with no note on the submission either (`FormHandler` sets `formChangesTracked` when a field raises `change`, which the box does only once the cursor leaves it); F5, "Back" and closing the tab with the cursor in the box, for the same reason; and "Delete" › "OK" on a listed note. It also saw Escape do nothing right after a tab was pressed, where the report's Reach has "Close", Escape and a click beside the window as one path (`SideModal.vue`, `handleClose()`) (2026-12-30)

<a id="a5"></a>
**A5 — The Activity Log names the editor who received a "Review complete" email as its sender** · 🐞 · low.
When a Reviewer submits a review, the journal emails "Review complete"
to each editor of the submission, from the journal's contact. The
submission's "Activity Log" lists one line per editor, "An email has been
sent: Review complete: …", and each line names under "User" the editor
who received it, as if that editor had sent it.

"User" should be empty there, as it is for the journal's other automatic
emails (the submission acknowledgement, the automatic review reminder).
Basis: probe, 2026-12-30. <sup>[f-a5](#fn-a5)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 contradicts the Summary's last sentence, "the only email the log records under someone who did not send it": after a manager's "Log Response" the email's line names the Reviewer, who sent nothing (`ReviewerAction::confirmReview()` passes the reviewer to `logMailable()`); the Reach's "Only this one passes a user who is not the email's sender" needs the same second look (2026-12-30)

<a id="a6"></a>
**A6 — A cancelled upload leaves lines behind, and a broken "Download"** · 🐞 · minor.
An editor or an author uploads a revision in the upload wizard and
presses "Cancel", at any step. The file list shows the file as before,
but "Activity Log" › "History" has gained two revision lines under the
person who cancelled, one naming the file that was put back and one
naming the cancelled file, and a details line when step 2 had been saved.
"Download" on the line naming the cancelled file leaves the workflow for
a page reading "404 Not Found". The file's own "History" keeps the same
lines. <sup>v8</sup>

When a second file was picked with "Change File" on step 1 before
"Cancel" there are three revision lines, and "Download" on the first
pick's still fetches that file, which was never kept. Cancelling a new
file's upload leaves its "Revision "{file name}" was uploaded for file
{number}." line, for a file the list never shows.

A cancelled upload is expected to leave no line. When "Cancel" does
nothing, the uploaded file stays
([→ Submission files' A1](U36-submission-files.md#a1)).
Basis: probe, 2026-12-30. <sup>[f-a6](#fn-a6)</sup>

<a id="a7"></a>
**A7 — Activity Log file lines show an empty file name when read in a language other than the submission's** · 🐞 · low.
An editor who reads a submission's Activity Log in an interface language
other than the submission's own sees every file line with an empty file
name. In French (Canada), the log reads "La révision « » a été téléversée
pour le fichier 12." where an English reader of the same line reads
"Revision "article.pdf" was uploaded for file 12.".

A file's name is stored in the submission's language, the one chosen
when it was submitted, whoever uploads the file and in whatever
interface language they work. Switching to the submission's language
therefore always brings the names back. The fault needs a journal,
press or server that offers a second interface language. On a press the
created and removed lines of a publication format named in one language
only have an empty name the same way.
Basis: probe, 2026-12-30. <sup>[f-a7](#fn-a7)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 saw the same empty name on a press's "The publication format "{name}" was created." and "…was removed." lines, for a format just made and named in English only, read in French; the report's Reach names those lines only for logs upgraded from 3.3 (`EventLogEntry::getTranslatedMessage()` reads the format's name like the file's) (2026-12-30)

<a id="a8"></a>
**A8 — Two lines of an "Open" review hide the reviewer from an editor who is also the author** · ❓ · minor.
For an editorial reader who is also an author of the submission, an
"Open" review's acceptance, decline and file lines name the reviewer,
but its assignment line reads "Anonymous Reviewer has been assigned to
review submission {number} for review round {n}.". So does the line of a
reviewer unassigned before they answered: "The round {n} review by
Anonymous Reviewer for submission {number} has been cleared.". For a
reviewer who had accepted, that line gives the name.
Question: should both lines of an "Open" review name the reviewer for
this reader, as its other lines do? Lean: yes, a minor defect; the log
hides a name the review type discloses.
Basis: probe, 2026-12-30. <sup>[f-a8](#fn-a8)</sup>

<a id="a9"></a>
**A9 — A stray "Leave site?" after a note was dropped** · 🐞 · low.
After closing the window dropped typed text without asking (A3), every
page change or reload asks the browser's "Leave site?" although nothing
is typed on screen, until one is answered "Leave"; answering "Leave"
loses nothing. Opening and closing the window in between does not end
it. After a close that asked and was answered "OK", leaving asks nothing.
A file's window does the same
([→ Submission files' A18](U36-submission-files.md#a18)).
Basis: probe, 2026-12-30. <sup>[f-a9](#fn-a9)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 contradicts the Impact's "each comes once: answered, it does not return": answered with staying on the page, "Leave site?" comes back on every reload or page change until one is answered "Leave" (the form's entry stays in `SiteHandler`'s list, `pageUnloadHandler_()`) (2026-12-30)

<a id="a10"></a>
**A10 — Closing the window asks about a note the tab switch already discarded** · 🐞 · low.
On a submission with no note, with text typed in "Add Note", a switch to
"History" asks whether to continue without saving, and "OK" discards the
text. Closing the window on "History", with "Close", a click beside it or
Escape, then asks the same question again, though nothing typed is left
to lose. The question is expected only while typed text would be lost;
once "Notes" is opened again, closing rightly asks nothing. A user asked
twice cannot tell whether the text was kept.
Basis: probe, 2026-12-30. <sup>[f-a10](#fn-a10)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 saw the repeated question on a click beside the window and on Escape (pressed after the window's title) too; the Summary and step 6 name "Close" alone, though the cause it gives (`formChangesTracked` left set by `TabHandler.tabsBeforeActivate()`) covers all three (2026-12-30)

<a id="a13"></a>
**A13 — Some emails about a submission leave no line on the Activity Log** · ❓ · user-visible.
An editor reads the log to learn what was sent, and most emails are
there. The emails Rule 7b lists went out and left no line: among them the
copy of a decision's email to the other contributors, the notice of a new
version, an editor's recommendation {OJS OMP} and the acknowledgement of
a posted preprint {OPS}. Nothing on "History" says that its emails are
not all of them.
Question: should the log list these emails too? Lean: yes; a reader takes
an email that is not listed for one that was not sent.
Basis: probe, 2026-12-30. <sup>[f-a13](#fn-a13)</sup>

<a id="a14"></a>
**A14 — A new note can show above older ones** · 🐞 · minor.
An editor who posts a note expects it last in the list. It can show first
or among the older notes instead, most often once notes have been
deleted, and it stays there each time the window is opened. Only the
dates then tell the order.
Basis: probe, 2026-12-30. <sup>[f-a14](#fn-a14)</sup>

<a id="a15"></a>
**A15 — Deleting a note another editor has just deleted fails without a word** · 🐞 · minor · crash: server.
With "Notes" open in two editors' browsers, one deletes a note, and the
other then presses "Delete" and "OK" on the same note. The app fails
behind the screen: no message appears, and the note stays in the list
until the tab is opened again. The editor expects the note to go, or a
word that it is already gone.
Basis: probe, 2026-12-30. <sup>[f-a15](#fn-a15)</sup>

### OMP

<a id="omp2"></a>
**OMP2 — The log does not say that a format file's proof was approved** · ❓ · minor.
On a press, setting the terms of a publication format's file, approving
its proof and revoking the approval each add the same line, "The metadata
for file "{file name}" was edited by {username}.". An editor who reads
the log cannot tell when the proof was approved, or that it was.
Question: should the log say that a proof was approved or its approval
revoked? Lean: yes; the approval of the format itself has a line of its
own.
Basis: probe, 2026-12-30. <sup>[f-omp2](#fn-omp2)</sup>

### Retired

<a id="a4"></a>
**A4 — A Site Administrator with only assistant roles gets "Notes" alone** · ✅ · retired. Not on this version.

<a id="a11"></a>
**A11 — A submission's activity log "View changes" opens any edited review on the site by its number, not only the submission's own** {OJS OMP} · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — Withdrawn from this register** · ✅ · retired. Kept outside this repo.

<a id="omp1"></a>
**OMP1 — A press's activity log prints "{$formatName}" instead of the format's name when a publication format is created or deleted** · ✅ · retired. Fixed upstream (pkp/pkp-lib#14083).

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-30: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`. No app subclasses or overrides the information-center
handlers, the event-log grid or their templates
(`controllers/informationCenter/`, `controllers/grid/eventLog/`,
`templates/controllers/informationCenter/` exist in lib/pkp only), so the
window is one shared code path (RUNBOOK rule 8). A read dated 2026-12-30
was driven on this version, on those commits, on PostgreSQL, twice or
more in each app named, on scratch contexts, by the scripts the notes
call K1 to K4: `K1/k1.js`, `K2/k2.js`, `K3/k3.js` and `K4/k4.js` under
`lines/stable-3_5_0/shared/playwright/checks/U38-stable-3_5_0/`. The
older probes were driven on the apps' development line; they stay as the
history of the claim, and where the two differ the body follows the read
of 2026-12-30.

<a id="fn-a"></a>
**a** — The header action `WORKFLOW_VIEW_ACTIVITY_LOG` (label
`editor.activityLog` "Activity Log") in `workflowConfigEditorialOJS.js` /
`OMP.js` / `OPS.js`; `useWorkflowActions.js::workflowViewActivityLog()`
opens `informationCenter.SubmissionInformationCenterHandler` /
`viewInformationCenter` through `useLegacyGridUrl().openLegacyModal()`
(a side modal, `LegacyAjax`) titled `submission.list.infoCenter` "Activity
Log & Notes". `informationCenter.tpl` renders the tabs
`submission.informationCenter.history` "History" (unless
`removeHistoryTab`) then `submission.informationCenter.notes` "Notes";
`InformationCenterHandler::setupTemplate()` selects index 0 unless a
`tab` parameter is passed, and no caller passes one. The Author's
"Notifications" list is `WorkflowListingEmails.vue` on
`emails/authorEmails` (the review-stage spec's Rule 16). The file window
is `FileInformationCenterHandler` (the submission-files spec); a
discussion has no log of its own (the discussions spec's Purpose).
Live-probed 2026-09-24 (Purpose; Rule 1), all three apps on scratch
contexts: the title, the tabs in that order with "History" selected,
"Close" and Escape returning to the same workflow address; the Author,
the Reviewer (OJS, OMP), the Reader and an assigned Copyeditor (OPS: an
Editorial Board Member) got no "Activity Log" (a header of "Library"
alone, or no header buttons on OPS; the editorial address gave the
access-denied page). A file's "More Information" window ("Information
Center: article.pdf") held its own records. The Author's
"Notifications" list, OJS and OMP: empty until an editor's email; after
"Request Revisions" it listed "Your submission has been reviewed and we
encourage you to submit revisions". OPS: after "Decline Submission" the
editors' "History" read "An email has been sent: Your submission has
been declined", and none of the Author's side-menu entries listed it.
Live-probed 2026-12-30 (Purpose; Rule 1; K1 `window`, `roles`,
`neigh`), all three apps: the same, "Close" and Escape from the window
just opened returning to the same address and page. The decision email's
body in "View Email" matched the recipient's copy word for word. The
Author's "Notifications" list (OJS, OMP) was absent before the first
email and named "Request Revisions"' email after it; none of the seven
pages of an OPS Author named the decline email.

<a id="fn-b"></a>
**b** — Page side: `useWorkflowPermissions.js` sets
`canAccessEditorialHistory` when the active stage's
`currentUserAssignedRoles` include `ROLE_ID_MANAGER`,
`ROLE_ID_SITE_ADMIN` or `ROLE_ID_SUB_EDITOR`; the workflow spec's note f
and Actors row "Activity Log" hold the probes. Server side:
`InformationCenterHandler` admits `ROLE_ID_SUB_EDITOR`, `ROLE_ID_MANAGER`,
`ROLE_ID_SITE_ADMIN` behind `SubmissionAccessPolicy`;
`SubmissionInformationCenterHandler::authorize()` additionally requires a
manager, sub-editor or admin role on some accessible stage of the
submission (or, with no stage access at all, a global admin or manager
role). `Repo::user()->getAccessibleWorkflowStages()` gives an unassigned
manager or admin every stage. The window's contents never read the stage. Live-probed 2026-09-24 (Actors paragraph and
row 1), all three apps: "Activity Log" offered to the Journal Manager,
the Site Administrator as manager, an unassigned Editor and Production
editor (OJS, OMP), an assigned Section Editor and an assigned Guest
Editor (OJS); an unassigned Section Editor got a workflow screen with no
header buttons. A preprint server ships no Editor or Production editor
role, so its manager is its one manager-level reader. The window read the
same on a submission at its first stage and on one further on.
Live-probed 2026-12-30 (Actors; K1 `roles`, `own`), all three apps: the
same readers, and an assigned Section Editor who may only recommend; an
unassigned Section Editor or Guest Editor got the "Error" window. A
Journal Manager (three apps) or an Editor (OJS, OMP) who was the
submission's Author, or its assistant, and nothing else on it had no
"Activity Log"; the same person with no assignment had it. On OJS and OMP
such an Author's submission also opened with "Error" / "You are not
allowed to access these files.".

<a id="fn-c"></a>
**c** — The header gate is note b's. `currentUserAssignedRoles` comes from
the submission's stages (`lib/pkp/classes/submission/maps/Schema.php`,
`getPropertyStages()`): a person assigned to the stage carries the roles
of the assignment, and an unassigned one `array_intersect([ROLE_ID_MANAGER,
ROLE_ID_SITE_ADMIN], …)` of their roles. For an unassigned administrator
with no manager role the intersection keeps the key 1, so the value
reaches the page as an object, which `useWorkflowPermissions.js` cannot
read: the page's script stops, the header keeps no "Activity Log" and
nothing stands under it (the workflow spec's A8 and v13, driven on this
version). `SubmissionInformationCenterHandler::viewInformationCenter()`
still assigns `removeHistoryTab` for a user without `ROLE_ID_MANAGER` and
`ROLE_ID_SUB_EDITOR` in the submission's context, and the History grid
(`SubmissionEventLogGridHandler`) admits manager, site admin and
sub-editor behind `SubmissionAccessPolicy` and
`UserAccessibleWorkflowStageRequiredPolicy`; nothing on the screens opens
the window in that state. The test tooling enrols the installer's administrator as a
manager of every context it creates (seed-facts "Users"). The state is
reached by seeding the administrator with a second role in `users[]`,
then ending the manager role on the administrator's Users & Roles "Edit"
page ("Remove Role") and signing in again; a journal keeps a user's last
role, so an administrator with no role at all in such a journal is not a
state the screens make. Live-probed 2026-09-24 (Actors row 1), all three
apps: with Reader as the remaining role the workflow address showed
"Error" / "The current role does not have access to this operation." /
"OK" over an empty screen with no header buttons. Control: the same
administrator as manager read both tabs.
Live-probed 2026-12-30 (K1 `admin`): note v1.

<a id="fn-d"></a>
**d** — Notes: `SubmissionInformationCenterHandler::viewNotes()` /
`saveNote()`, `NewSubmissionNoteForm` → `NewNoteForm` (template
`notes.tpl`, `newNoteForm.tpl`: `fbvFormSection title="informationCenter.addNote"`
"Add Note" over a `textarea`, submit text `informationCenter.addNote`;
checks `FormValidatorPost` and `FormValidatorCSRF` only, none on the
text). `notesList.tpl` lists `Note::withAssoc(ASSOC_TYPE_SUBMISSION,
submissionId)->get()` with no sort, though `Note::scopeWithSort()`
exists (A14), or
`informationCenter.noNotes` "There are no notes to display.". `note.tpl`:
the writer's `getFullName()`, `dateCreated|date_format:$datetimeFormatShort`,
the text through `revealMore.tpl` with `strip_unsafe_html` (no
`nl2br`, and `informationCenter.less` sets no `white-space` on a note, so
typed line breaks collapse), and the
`common.delete` button inside `{if $notesDeletable &&
array_intersect([ROLE_ID_MANAGER, ROLE_ID_SUB_EDITOR], $userRoles)}`
(`$userRoles` = the user's roles in the context, `PKPHandler::setupTemplate()`),
confirmed by `buttonConfirmationLinkAction.tpl` with
`informationCenter.deleteConfirm` "Are you sure you wish to delete this
note?". `saveNote()` logs `SUBMISSION_LOG_NOTE_POSTED`
(`informationCenter.history.notePosted` "Posted new note.") on the
submission, with `userId` as every event line (note h), and
raises the trivial notification `notification.addedNote` "Note posted.";
`deleteNote()` checks CSRF and that the note belongs to the submission,
deletes it, raises `notification.removedNote` "Note deleted." and logs
nothing. No mailable and no `Notification` row besides the trivial ones.
`notes.tpl`'s "Earlier Revision Notes" (`showEarlierEntries`) is set only
by `NewFileNoteForm`. The date format: `PKPTemplateManager` assigns
`datetimeFormatShort` from the context's `getLocalizedDateTimeFormatShort()`
(`config.inc.php` default `Y-m-d h:i A`). The same form, list and dialog
on a file's window were live-probed 2026-09-23 by the submission-files
spec (its notes d14, f-a10): "Confirm" with "OK" and "Cancel", notes
oldest first, "Mira Manager 2026-09-23 11:55 AM". Live-probed 2026-09-24 (Actors rows 4–5;
Fields; Rule 10), all three apps: every editorial reader saw "Delete" on
every note, others' included, and an assigned Section Editor deleted the
manager's note through "Confirm" / "Are you sure you wish to delete this
note?" / "OK" / "Cancel", then "Note deleted."; the text box carries no
`maxlength`; notes listed oldest first across 64 notes posted, deleted
and re-read on reopening, dated like "2026-09-23 10:52 PM" at the
default; "There are no notes to display." on a submission with none,
where a note added in a file's window and a discussion's first message
were not listed; "First line", Enter, "Second line" showed "First line
Second line" (the stored text keeps the line break) and "<b>bold</b>"
the word bold in bold type (`strip_unsafe_html` keeps `<b>`); a note
posted under "Login As" was listed under the account acted as ("Sean
Section"); the empty box posted a note 0 px high; a deletion left the
number of "History" lines unchanged. One read of 32 notes posted within
two minutes listed a later note first, on OJS and on OMP; twelve later
reads on all three apps did not repeat it.
Live-probed 2026-12-30 (Actors rows 2–4; Fields; Rule 10; Side effects;
Settings; K1 `roles`, `dates`, K3 `notes`, `point`), all three apps: the
same but for the order of the notes (f-a14); a text of 69,999 characters
was posted and kept; a posted note emailed nobody, raised no Tasks row and
showed nowhere for the Author; `Ask <name> about the figures` showed "Ask
about the figures", `p<0.05 and n>3` as typed (`strip_unsafe_html`). Date
settings: with "Date (Short)" saved as "d.m.Y" and nothing else changed,
notes read "30.12.2026 06:30 AM"; with a custom "Date & Time (Short)"
saved, a further change of "Date (Short)" changed "History" alone
(`PKPDateTimeForm` builds the default option of `datetimeFormatShort`
from the short date and the time format).

<a id="fn-e"></a>
**e** — `SubmissionEventLogGridHandler::initialize()`: columns `date`
(`common.date` "Date", `DateGridCellProvider` with the context's
`getLocalizedDateFormatShort()`), `user` (`common.user` "User"), `event`
(`common.event` "Event"); no filter template (the "Search" box
`eventLogGridFilter.tpl` belongs to `SubmissionFileEventLogGridHandler`
only) and no paging. `loadData()` merges the submission's event log
entries (`filterByAssoc(ASSOC_TYPE_SUBMISSION)`, ordered
`date_logged desc` with no tie-break) and the email log entries
(`EmailLogEntry::withAssocId()->withAssocType(ASSOC_TYPE_SUBMISSION)`),
then `usort()`s them newest first by `dateLogged`/`dateSent`, returning 0
on equal dates. An empty grid prints `grid.noItems` "No Items". The
"Date (Short)" field is `PKPDateTimeForm`'s `dateFormatShort`
(`manager.setup.dateTime.shortDate`), default `Y-m-d`. Live-probed 2026-09-24 (Rule 2; Fields), all three apps:
the columns in that order, newest first, 40 lines (OJS, OMP) and 38
(OPS) on one page with no search, filter or pager; lines of one second
out of time order (the seeded file lines above "Article submitted");
"Date" at the default "2026-09-23", and "23.09.2026" after "Date
(Short)" was saved as "d.m.Y".
Live-probed 2026-12-30 (Rule 2; Settings; K1 `window`, `draft`,
`dates`), all three apps: the same; 40 lines on one page; four reads of
one submission gave the lines of one second in differing orders.

<a id="fn-f"></a>
**f** — `EventLogGridRow::initialize()`: `DownloadFileLinkAction`
(label `common.download` "Download") for `SUBMISSION_LOG_FILE_UPLOAD` and
`SUBMISSION_LOG_FILE_REVISION_UPLOAD`, and `EmailLinkAction`
(`submission.event.viewEmail` "View Email", an `AjaxModal` on
`viewEmail`) for every email entry; no other entry gets an action.
`gridRow.tpl` puts default-position actions behind `a.show_extras`
(screen-reader text `grid.settings` "Settings") and a `row_controls` row.
`FileApiHandler::recordDownload`/`downloadFile` write no event log entry.
Live-probed 2026-09-24 (Rule 5; Side effects), all three apps: the arrow
sits in the line's "Date" cell (a screen reader reads the cell as
"Settings 2026-09-23"); opening the window, "Download" and "View Email"
added no line and sent no email, and no Tasks count changed.
Live-probed 2026-12-30 (Rule 5; Side effects; K2 `disc`, `review`,
`publish`, `quiet`): note v3.

<a id="fn-g"></a>
**g** — The lines are written by `Repo::eventLog()->add()` in the
triggering code (decision `Repository::add()`, `AddParticipantForm`,
`PKPReviewerGridHandler`, `ReviewerAction`, `publication\Repository`,
`submissionFile\Repository`, …) and by `Repo::emailLogEntry()->logMailable()`
(Rule 7); the wording of each is quoted, with its probe, in the spec named
in Rule 3's table. OJS overrides `submission.event.submissionSubmitted`
("Article submitted") and OPS ("Preprint submitted") in their own
`locale/en/locale.po`; OMP uses lib/pkp's "Initial submission completed."
(seed-facts, Install defaults). `QueriesGridHandler` and
`QueryNotesGridHandler` write no event entry; a discussion's emails and
files are notes i and j. Other specs
state that their actions write no line: reader
comments, reviewer suggestions, funding. Live-probed 2026-09-24 (Rule 3), all three apps:
the Author's "Submit" in the wizard wrote "Article submitted" (OJS),
"Initial submission completed." (OMP), "Preprint submitted" (OPS) under
the Author; "Decline Submission" "{editor} declined this submission.";
"Request Revisions" with the reviewers' email step "An email about the
decision was sent to 1 reviewer(s) with the subject Thank you for your
review." (OJS, OMP); a publish "The submission was published." (OJS,
OMP), "The submission was posted." (OPS, seeded and on-screen "Post");
"Create New Version" "A new version was created." plus "Submission
metadata updated"; a discussion closed wrote no line here, while the
discussion's file and emails did.
Live-probed 2026-12-30 (Rule 3; K2, all its parts), all three apps, the
review lines on OJS and OMP and the format line on OMP: the wordings as
quoted; "Assign" without a message added the assignment line alone; a
contributor added, edited, moved and deleted added none, and "Set Primary
Contact" and a saved "Title & Abstract" one "Submission metadata updated"
each.

<a id="fn-h"></a>
**h** — `EventLogGridCellProvider` (`user` column):
`EventLogEntry::getUserFullName()` (the stored `userFullName` when the
entry carries one, else the full name of `userId`). Logging calls set
`userId` to `Validation::loggedInAs() ?? $request->getUser()->getId()`,
the person signed in, and the entry holds nothing about an account acted
as. The names inside the texts come from `$request->getUser()`, the
account acted as: `editorName` of a decision's entry, `username` of a file
entry (`getSubmissionFileLogData()`). Exceptions {OMP}:
`PublicationFormatGridHandler`, `PublicationFormatForm` and
`PublicationFormatService` set `userId` from `$request->getUser()`. The
participant lines' stored `userFullName` is the participant's (the
stage-participants spec's A14). Driven on this version by two other specs:
the login spec's td4 (2026-12-24, the administrator alone under "User")
and the decision spec's v13 (2026-12-29/30, OJS and OMP: the decision
line's text names the Section Editor, its "User" the administrator).
Live-probed 2026-12-30 (Rules 4a, 4b; K2 `people`, K3 `loginas`):
note v4.

<a id="fn-i"></a>
**i** — Email lines: `EventLogGridCellProvider` prints
`EmailLogEntry::prefixedSubject` (`submission.event.subjectPrefix` "An
email has been sent:" + the stored subject, cut to 252 characters and
"..." on save) and, under "User", `senderFullName` (empty when
`senderId` is null). `logMailable()` callers that pass a sender:
`NotifyAuthors`, `NotifyReviewers` (the editor), `EditorAction` (review
request), `ReviewReminderForm`, `ThankReviewerForm`, `EmailReviewerForm`,
`EditReviewForm`, `PKPReviewerGridHandler` (reinstate, resend, cancel),
`ReviewerAction` (the reviewer's answer, `getSenderUser()`),
`submissionFile\Repository` (revised version uploaded, the author).
`PKPReviewerReviewStep3Form` (review complete) passes the notified
editor, the recipient, as the sender (A5). Callers that pass none:
`SendSubmissionAcknowledgement`, `AssignEditors` (needs an editor),
`SubEditorsDAO` (automatic editor assignment), `ReviewReminder` job,
`QueriesGridHandler` (`DISCUSSION_NOTIFY`, a discussion's first message and
an edit that adds a person), `PKPStageParticipantNotifyForm`
(Notify/Assign messages). `QueryNotesGridHandler` sends a reply's emails
and never calls `logMailable()` (the discussions spec's td39, driven on
this version); nor do the senders of the emails in Rule 7b (f-a13). `Mailer::sendSymfonyMessage()` catches the transport's
exception and only writes it to the server log, so `logMailable()` runs
after a failed send too (Rule 7a). "View Email":
`SubmissionEventLogGridHandler::_formatEmail()`: `email.from` "From",
`email.to` "To", `email.cc` "CC" and `email.bcc` "BCC" only when
non-empty, `email.subject` "Subject", then `PKPString::stripUnsafeHtml()`
of the stored body; `logMailable()` stores `render()` of a clone after
`removeFooter()` and no attachment. One entry per `Mail::send()`: the
discussion email is sent per recipient. The `ReviewReminder` job logs the
email with no sender and an event entry
`submission.event.reviewer.reviewerRemindedAuto` with `userId` null.
Live-probed 2026-09-24 (Rules
4c, 7): a named "User" on the decision email (all three apps; OPS the
Moderator), the reviewer request, reminder, "Your review assignment has
been changed", thanks, the reviewer's "Review accepted" and "Revised
Version Uploaded" (the Author), OJS and OMP; an empty "User" on the
acknowledgement, "A new submission needs an editor to be assigned", "You
have been assigned as an editor on a submission to {journal}" (OJS, OMP;
OPS sends none), the discussion's emails, "Notify" and "Assign". A
discussion message to three participants gave three lines (OPS two to
two). "View Email" read `From: "Eddie Editor"
<address>` and `To: "Ava Author" <address>`; "CC:" and "BCC:" only on a
decline email sent with both, addresses alone; the footer of the
recipient's copy ("Reply to this comment at … or unsubscribe …") absent;
the attached file not named. Re-probed 2026-09-28 (Rule 4c), all three
apps, two runs each, on scratch contexts: a named "User" on the decline
email (a Journal Manager who was not a participant; OPS at Production),
and, OJS and OMP, on the reviewer request, the reviewer's "Review
accepted" and "Review complete" (the editor it went to, A5); an empty
"User" on a discussion's email lines and on the wizard's acknowledgement,
"A new submission needs an editor to be assigned" and "You have been
assigned as an editor on a submission to {journal}" lines (OPS sends
none of the last).
Live-probed 2026-12-30 (Rules 4c, 7; K2 `disc`, `people`, `decide`,
`mail`, `review`, `logged`, `auto`), all three apps, the review emails on
OJS and OMP: notes v5 and v9. After a Journal Manager's "Log Response",
accepted and declined, the "User" of the email's line and its "From:"
were the Reviewer, and the "User" of the event line the manager
(`ReviewerAction::confirmReview()` logs the email under
`getSenderUser()`). A subject of 302 characters was cut on the line and in
"View Email" and whole in the recipient's copy. A decline to two Authors,
and "Revised Version Uploaded" to two editors, gave one line each, the
"To:" listing both.

<a id="fn-j"></a>
**j** — `submissionFile\Repository::add()` logs
`submission.event.fileUploaded` on the file and
`submission.event.fileRevised` ("Revision "{$filename}" was uploaded for
file {$submissionFileId}.", type `SUBMISSION_LOG_FILE_REVISION_UPLOAD`)
on the submission; `copy()` goes through `add()`; `edit()` logs
`submission.event.revisionUploaded` ("A file revision "{$filename}" was
uploaded for submission {$submissionId} by {$username}.") when a new
`fileId` is set, else `submission.event.fileEdited` ("The metadata for
file "{$filename}" was edited by {$username}."), on both; `delete()` logs
`submission.event.fileDeleted` ("A file "{$filename}" was deleted for
submission {$submissionId} by {$username}.") on both. The log data carry
the file's `name`, `fileId` and `submissionFileId` at that moment.
`EventLogGridRow` builds "Download" with that `fileId` and the logged
`filename`, and none when `Repo::submissionFile()->get()` finds no file or
when the file is a discussion's (`SUBMISSION_FILE_QUERY`) whose stage
cannot be resolved (its discussion deleted); it does not check that the
`fileId` is still one of the file's revisions. `edit()` builds the log
data with `getSubmissionFileLogData($submissionFile)`, the file as it was
before the save, so a revision's entry carries the replaced file's name
and `fileId`, and a details save the name before it. A copy made by a
decision's file step or by a new version goes through `add()`. "Cancel":
`PKPManageFileApiHandler::cancelFileUpload()` puts the previous version
back through the same `edit()`, which logs, deletes the cancelled file
and deletes no entry; `FileApiHandler::downloadFile()` throws
`NotFoundHttpException` for a `fileId` that is not one of the file's
revisions. Live-probed 2026-09-23 (the submission-files spec's note d20,
all three apps): an upload logged "Revision "article.pdf" was uploaded for
file 182." plus a "The metadata for file "article.pdf" was edited by …"
line; a delete "A file "notes.md" was deleted for submission 387 by …".
Live-probed 2026-09-24 (Rules 6, 6a), OJS and OMP on "Submission Files",
OPS on a galley's file: an upload's two lines ("Revision
"not-an-image.txt" was uploaded for file 10." and its metadata line); a
copy through "Upload/Select Files", one line naming the copy's number ("…
for file 11."); a deletion. After the deletion the upload line lost its
arrow, as did a discussion's file line once the discussion was deleted
(all three apps).
Live-probed 2026-12-30 (Rules 6, 6a, 6c; K4 `wording`, `download`,
`cancel`, `cancel2`, `copy`, `tick`, `other`), OJS and OMP on "Submission
Files", OJS and OPS on a galley: notes v6, v7, v8 and v12. "OK" in
"Upload/Select Files" saves each changed tick as an edit of the file
(`ManageSubmissionFilesForm::execute()`, `viewable`), hence its details
line; ticking a listed file added one, "OK" with the ticks as they were
none. In a new discussion, "Select Files" opened after the upload and
closed with "OK", with nothing touched, gave the uploaded file a second
"The metadata for file…" line (all three apps). An HTML file's dependent
file had the new-file line and the details line at its upload, and a
deletion line of its own when the HTML file was deleted (OJS, OMP).
Deleting a file with a copy on another list took the arrow from both
files' lines and added one deletion line (OJS, OMP).

<a id="fn-k"></a>
**k** — `submissionFile\Repository::edit()` writes the revision's entry
twice, on the file and on the submission (since `36a9b59083`, 2026-09-07,
for pkp/pkp-lib#12347; before it the submission's was missing), both with
the data of note j. The same entries are what "Cancel" reads to find the
file to put back (`PKPManageFileApiHandler::findMatchedLogEntry()`; the
submission-files spec's A1). A galley, on a journal as on a preprint
server, has no "More Information" (its menu is "Edit", "Change File" and
"Delete"), so its revisions are read on this log alone. Live-probed
2026-12-30 (Rule 6b; K4 `download`, `galley`): note v7.

<a id="fn-l"></a>
**l** — `EventLogEntry::getTranslatedMessage(null, …)` translates the
stored message key at display time in `Locale::getLocale()`, the
reader's current interface locale, unless the entry is stored
`isTranslated`; email subjects are stored text. A file line's file name is
stored as a per-language value under the submission's language, not the
one the person acting worked in, and `getTranslatedMessage()` reads such
parameters with `getData($key, $locale)` in the reader's language, so a
reader in another language gets no name (A7). Live-probed 2026-09-24 (Rule 8), all three apps, a French
(Canada) reader: "Journal d'événements" / "Historique et notes", the
columns "Date", "Utilisateur-trice", "Événement", event lines in French
("Nouvelle note enregistrée."), email subjects as sent ("Un courriel a
été envoyé : Review accepted: …"); an English reader of the same lines
read them in English, the note the manager posted while working in
French included.
Live-probed 2026-12-30 (Rule 8; K1 `lang`): note v10. On an OPS log read
in French, the line of an assigned Moderator named the role
"##default.groups.name.sectionEditor##", the missing French name
[Journal identity & about pages' OPS4](U07-journal-identity-and-about-pages.md#ops4)
records.

<a id="fn-m"></a>
**m** — `SubmissionEventLogGridHandler::authorize()` sets
`_isCurrentUserAssignedAuthor` when any accessible stage carries
`ROLE_ID_AUTHOR` for the reader ("Prevent authors from accessing review
details, even if they are also assigned as an editor"). With it:
`EventLogEntry::getTranslatedMessage(…, true)` replaces `reviewerName`
with `editor.review.anonymousReviewer` "Anonymous Reviewer" unless the
entry's review assignment is Open, and blanks `username` and `filename`
for a `SUBMISSION_FILE_REVIEW_ATTACHMENT` file of a non-open assignment;
`EventLogGridCellProvider` puts "Anonymous Reviewer" under "User" for
`SUBMISSION_LOG_REVIEW_ACCEPT` / `_DECLINE` / `_UNCONSIDERED` unless the
entry's `reviewAssignmentId` resolves to an Open review (the
unconsidered entry, written by `PKPReviewerGridHandler` with `editorName`
and no `reviewAssignmentId`, never does); `EventLogGridRow` gives no
"Download" for such a reviewer file. The scenario API builds this reader from
existing keys: a scratch context user with the `author` and
`sectionEditor` roles as the submitter, the same user in
`participants[]` as `sectionEditor`. Live-probed 2026-09-24 (Rule 9), OJS and OMP, two scratch
journals (review type "Anonymous Reviewer/Anonymous Author" and "Open"),
a user holding Author and Section Editor who submitted and is assigned
as Section Editor: in the anonymous journal the acceptance and decline
lines read "Anonymous Reviewer" under "User" and in the text, the
reviewer's file lines read 'Revision "" was uploaded for file 35.' under
"Anonymous Reviewer" with no arrow, and "{manager} has marked the round 1 review for submission {number} as
unconsidered." read "Anonymous Reviewer" under "User". In the "Open"
journal the acceptance, decline and file lines read as for the manager,
the unconsidered line as in the anonymous one, and
the assignment lines still read "Anonymous Reviewer has been assigned to
review submission {number} for review round 1." (A8). The reviewer's
file needs the reviewer's own upload on screen; no scenario key seeds
it.
Live-probed 2026-12-30 (Rule 9; K1 `anon`): note v11.

<a id="fn-n"></a>
**n** — `revealMore.tpl` (`common.readMore` "Read More") with
`RevealMoreHandler.js`: content taller than 192 px gets `isHidden` and a
192 px `max-height`; the button removes both. Shorter content keeps the
button hidden (`revealMore.less`). Live-probed 2026-09-24 (Rule 10b), all
three apps: a note of 30 short lines showed as one run 48 px high with
no "Read More"; a paragraph of about 4,000 characters was cut at 192 px
with "Read More", and pressing it showed the whole note (672 px) and
removed the button; a one-line note had none.
Live-probed 2026-12-30 (Rule 10b; K3 `notes`), all three apps: at 1280
pixels a note of 1,100 characters showed whole and one of 1,200 was cut;
at 1920 pixels 1,500 whole and 1,800 cut; at 800 pixels 700 already cut.
The cut was at 192 px each time; thirty short lines stood 48 px high with
no button.

<a id="fn-o"></a>
**o** — OMP `locale/en/submission.po`: the six
`submission.event.publicationFormat…` texts use `{$publicationFormatName}`,
filled by `PublicationFormatForm::execute()` (created),
`PublicationFormatService::deleteFormat()` (removed) and
`PublicationFormatGridHandler` (`…MadeAvailable`, `…MadeUnavailable`,
`…Published`, `…Unpublished`); the first two since pkp/pkp-lib#14083 (on
this version `7a0bff9e9`). `submission.event.publicationMetadataUpdated`
has no caller. Live-probed 2026-09-24 (Rule 11), OMP scratch press, the
Press Editor on one format "K2 Format": approved, made available, made
unavailable, approval withdrawn; each line read as Rule 11 quotes it,
under the editor's name.
Live-probed 2026-12-30 (Rules 11, 11a; K4 `formats`, `other`): note v13,
f-omp2. Deleting a format with a file in it added the file's deletion
line beside "The publication format "{name}" was removed."
(`PublicationFormatService::deleteFormat()` deletes each of its files).

<a id="fn-p"></a>
**p** — An editorial statement of which spec quotes which family of
lines; no screen shows it. The lines themselves were read on the screens
Rule 3's table names (note g).

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-24 (Rule 1a), all three apps: after the
press the window showed its title within about 20 ms and its tabs by
about 50–190 ms, then "Loading" with a spinner until the rows arrived
(140–560 ms on first open); a switch to "Notes" showed a spinner for
about 40–80 ms, and back on "History" "Loading" again. The 30-second
blank an earlier probe saw on 2026-09-04 did not recur.
Live-probed 2026-12-30 (K1 `window`), all three apps: "Loading" with a
spinner on each opening of "History", a spinner on "Notes".

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-24 (Rule 1b), all three apps: after the
note "Checked the figures." on "Notes", pressing "History" fetched the
tab again and its top line was "Posted new note." under the writer.
Code: `TabHandler.js` sets `ajaxSettings.cache = false` on every tab load.
Live-probed 2026-12-30 (K1 `window`), all three apps: the same.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-24 (Rule 2), all three apps: no
submission reached a "History" with no line. A seeded submission with no
decision listed 8 lines (OJS, OMP) or 6 (OPS), a seeded draft 2–4, and a
draft begun with "Begin Submission" (title only) two "Submission
metadata updated" lines when the manager opened it; the seeded draft
submitted through the wizard by its Author then listed 10 (OJS, OMP) or
9 (OPS). The empty table's "No Items" (note e) was reached on none.
Live-probed 2026-12-30 (K1 `draft`), all three apps: a submission just
begun listed exactly two "Submission metadata updated" lines.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-24 (Rule 4c): every sender read is in
note i; the "Review complete" line in f-a5.
Live-probed 2026-12-30: note v5.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-24 (Rule 6): the copy's line (OJS, OMP)
and a discussion file's line (all three apps) as note j reports; the
discussion file's line under the message's writer, with "Download".
Live-probed 2026-12-30: note v12.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-24 (Rule 6a): a deleted file's upload
line (OJS, OMP; OPS a galley's file) and a deleted discussion's file line
(all three apps) kept their text and lost their arrow.
Live-probed 2026-12-30: note v7.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-24 (Rule 6b), OJS and OMP: "Download" on a
file's first upload line fetched the original PDF as "article.pdf"; the
revision line was on this log and on the file's own "History", each with
"Download".
Live-probed 2026-12-30: note v7.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-24 (Rule 7), all three apps: the window
titled "View Email", its lines as note i reports.
Live-probed 2026-12-30: note v5.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-24 (Rule 8): note l.
Live-probed 2026-12-30: note v10.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-24 (Rule 9): note m.
Live-probed 2026-12-30: note v11.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-24 (Rule 10a): note d.
Live-probed 2026-12-30: note d.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-24 (Rule 10b): note n.
Live-probed 2026-12-30: note n.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-24 (Rules 1, 10d), all three apps, on
a submission with no note and on one with notes. The tab switch asked
"The data on this form has changed. Do you wish to continue without
saving?" in both: "Cancel" kept "Notes" and the text, "OK" opened
"History" and the box was empty on return. "Close", and Escape with the
focus off the box, asked with no note ("Cancel" kept the window and the
text, "OK" closed it, the box empty on reopening) and closed at once
with notes, the text gone. Escape in the box did nothing. Going to
another address with the box blurred raised the browser's page-leave
question ("Leave site?"): staying kept the page, the window and the
text, leaving left; the same with notes or without. Why closing depends
on the notes: f-a3. Re-probed 2026-09-28 (Rule 10d), all three apps, two
runs each, on a submission with no note: the switch asked once, "OK"
opened "History" and the box was empty back on "Notes", and "Close" from
there asked nothing; "Close" pressed on "History" straight after the
switch asked again: f-a10.
Live-probed 2026-12-30 (Rules 1c, 10d; K1 `window`, K3 `leave`), all
three apps, typing with the keyboard. Escape closed the window just
opened, and after a press on the title, a line of "History", the space
beside the notes or the "Add Note" button; after a press on either tab, or
in the box, it did nothing: the tabs and the box keep the key press to
themselves (`SideModalBody.vue`, `handleOutsideEvent()`). "Back" with the
window open and nothing typed left the submission's page. The answers of
"Close", the click beside the window, the reload and the page change are
in f-a3, f-a9 and f-a10. "Leave site?": with the cursor out of the box it
was asked on a reload, another address and "Back"; with the cursor in the
box a reload, "Back" and closing the tab asked nothing. Those were called
from the script; which of a person's own ways leave the cursor in the box
was read on a bare page with the same `change` listener, in a headed
Chromium only (`K3/browser-bar/run.js`): F5, Ctrl+R, the "Back" button,
Alt+Left, Ctrl+W and the tab's cross asked nothing, the address bar and
the "Reload" button asked.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-30 (Actors paragraph 2 and row 1; K1
`admin`), all three apps: the administrator's manager role ended on Users
& Roles. Left with Copyeditor (OPS: Editorial Board Member): on a
submission assigned to them the ordinary workflow without "Activity Log";
on another, a header without it and nothing under it. Left with Section
Editor: a reader on the assigned submission; on another, the same empty
screen, the page's script stopping with "TypeError: object is not
iterable" (the workflow spec's A8; note c). Left with Editor (OJS, OMP): a
reader of every submission. Left with Reader: the "Error" window over a
screen with no header buttons, before and after "OK". Control: the same
administrator as manager read "History" and "Notes" with "Delete".

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-30 (Purpose; Rule 3; Cross-feature
interactions; K1 `neigh`, K2 `disc`, K3 `file`), all three apps: a
discussion's window offered "Edit", the attached file, "Add Message",
"Leave Discussion" and "Close", with no tab and no "History". Its first
message to two people with a file added two email lines and the file's two
lines; its subject edited, closed, reopened, left and deleted added none.
A recipient is not offered "Leave Discussion", so the manager who started
it left it. A person added with "Edit" brought one more email line. On
OJS and OMP "Information Center: article.pdf" held that file's own lines
and notes only; a galley's row on OPS offered "Edit", "Change File" and
"Delete", no "More Information".

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-30 (Rules 3, 5; K2 `review`, `disc`,
`publish`). OJS: "Confirm" in "Read Review" with the recommendation
changed added the line Rule 3 quotes, with no arrow; with nothing changed,
none. OMP: "Confirm" with the rating changed, none. All three apps: every
arrow of whole tables was pressed; "Download" stood on the "Revision "…"
was uploaded…" and "A file revision…" lines, "View Email" on the email
lines, and no other line had an arrow. The arrow is in the "Date" cell,
read as "Settings"; a second press closes the strip.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-30 (Rules 4a, 4b, 10; K3 `loginas`), all
three apps: the Site Administrator and a Journal Manager each used "Login
As" on the assigned Section Editor. "User" named the person signed in on
"Posted new note.", the upload, revision, details and deletion lines,
"Submission metadata updated", "Notification sent to users." and the
decision's line; the texts named the person acted as. "User" named the
person acted as on the decision's email and, OMP, on all six publication
format lines (as a Series Editor and as a Production Editor). Acting as a
Reviewer (OJS, OMP): the acceptance line named the person signed in, the
"Review accepted" email the Reviewer. "acting as" stood nowhere on
"History" or "Notes". Control: the same acts by the Section Editor signed
in as themselves.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-30 (Rules 4c, 7; A1; K2 `disc`, `people`,
`decide`, `review`, `logged`, `auto`, `wizard`), all three apps, the
review emails on OJS and OMP. A discussion's first message to two people
added two email lines with an empty "User"; a reply none, while both other
people received it. "Notify" and "Assign" messages, by a Journal Manager
and by a Section Editor: an empty "User", their "From:" the sender. Empty
too: the acknowledgement, "A new submission needs an editor to be
assigned", the editor assigned at submission (OJS, OMP; OPS sent no such
email). The scenario task `reviewReminder` added the email line and "An
automatic reminder email was sent to to {reviewer} regarding their review
assignment", both with an empty "User"; a second run added nothing. Named:
the decision's email, the review request, changed dates, reminder, "Email
Reviewer", cancel, reinstate, thanks, the Reviewer's own answers and
"Revised Version Uploaded". "Log Response" is note i's, "Review complete"
f-a5's.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-30 (Rule 6; K4 `wording` on OJS and OMP,
`galley` on OJS and OPS): "article.pdf" uploaded and named "First name" on
step 2 gave two lines, both "article.pdf"; renamed "Second name" with
"Edit", a details line "First name"; saved again unchanged, one more,
"Second name"; revised with "notes.md", "A file revision "Second name" was
uploaded…" and a details line "notes.md"; a deletion, the name the file
had by then.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-30 (Rules 6a, 6b; K4 `download` on OJS and
OMP, `galley` on OJS and OPS), what each "Download" fetched compared byte
for byte with the uploaded files: with a file revised twice, the new-file
line and the first revision line fetched the first file, the second
revision line "notes.md"; the third file was on no line, and its name in
the list fetched it. The revision line stood in the file's own "History"
too, with the same "Download". After the deletion every line kept its text
and lost its arrow, as did a deleted discussion's file line (three
apps).

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-30 (Rule 6c; K4 `cancel`, `cancel2`,
`galley`), OJS and OMP on the file lists, OJS and OPS on a galley's
"Change File": cancelled at step 1, at step 2, and at step 3 with step 2
saved by a manager, and once each by a Section Editor and the Author. The
list showed the
file as before, after a reload too; both logs kept the lines Rule 6c
gives. The cancelled file's "Download" opened a page reading "404 Not
Found" alone. With a name typed on step 2 the last revision line gave the
typed name and the details line the file's own. With "notes.md" and then
"figure.png" picked on step 1 (OJS, OMP; not driven on a galley), three
revision lines, and "notes.md" still downloaded. A new file's upload
cancelled (OJS, OMP) left its new-file line with no arrow, and the details
line at step 3. Control: a completed revision added one revision line,
whose "Download" worked, and the details line.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-30 (Rule 7a; K2 `down`), with the mail
server not answering: a decision, a discussion and "Notify" on all three
apps, a review request and the Reviewer's acceptance on OJS and OMP. Each
added its line; "View Email" opened the letter ("Notify"'s was not
pressed); no email arrived, and the screens said what they say on success.
Control with the server back: the same lines, one email each.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-30 (Rule 8; A7; K1 `lang`), all three apps,
one submission in English and one in French (Canada), files uploaded by
people working in either language. The English submission's upload,
details, revision and deletion lines had an empty name for the French
reader and the name for the English one, whoever had uploaded; the French
submission's the other way round. The participant's name showed. OMP: the
created and removed lines of a format named in English only had an empty
name in French. Email subjects stayed as sent.

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-30 (Rule 9; A8; K1 `anon`), OJS and OMP, a
context for each of the three review types, a Section Editor who submitted
and is assigned (and, once, an Editor), against the Journal Manager's read
of the same lines. The two "Anonymous Reviewer/…" types read alike, as
Rule 9 gives them, a reviewer's file with both its lines. "Open": the
assignment lines and the "cleared" line of a reviewer unassigned before
answering read "Anonymous Reviewer"; the "cleared" line of one who had
accepted, "reinitiated" and "Resent the request" named the reviewer.
"Revert Decision" read "Anonymous Reviewer" under "User" in all three. A
Section Editor who is not the author read what the manager read.

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-30 (Rule 6; K4 `copy`, `tick`): one
new-file line per copied file and no details line, for "Upload/Select
Files" (OJS, OMP), for the "Select Files" page of "Send for Review" (OJS)
and of "Send to Internal Review" and "Send to External Review" (OMP) with
two of three files ticked, for "Create New Version" with a galley's (OJS,
OPS) or a format's file (OMP), and for a file picked alone in a discussion
(OJS, OMP). A file uploaded in the discussion and sent had two lines (all
three apps); the third that "Select Files" can add is in note j.

<a id="fn-v13"></a>
**v13** — Live-probed 2026-12-30 (Rule 11; K4 `formats`), OMP, a Press
Manager and a Series Editor: a format created, approved, made available,
made unavailable, its approval withdrawn, deleted. The six wordings of
Rule 11, the format's name in each, the person who acted under "User".

<a id="fn-s0"></a>
**s0** — Accounts: `docs/process/users.md` (the seeded roster; `admin`/`admin`, every other account its username twice; throwaway accounts likewise, each mailing to `<username>@mail.test`). Mail catcher: Mailpit, the address in `MAILPIT_URL` (scenarios.md "Mailpit"). Scenarios 3, 5 and 7 run on the seeded `publicknowledge` of the journal and the press, on submissions from `POST scenarios/submission` with submitter `author.alex`, as the Journal Manager `manager.maya`; the others each on a context of their own from `POST scenarios/context`. On OPS that context is seeded with `sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]`, because in a section that stores no abstract word limit a declined preprint, which opens on "Title & Abstract", shows an "Error" window over the workflow (pkp-e2e#1341). The Site Administrator `admin` is a manager of every context the tooling creates (seed-facts "Users"). No seed key writes a submission's note, a "Login As" or a review change, so every note and every step in a scenario's body is driven on screen, typed with the keyboard. A note is found by its text, never by its place (A14).
- 1 — all three apps; a throwaway manager, Section Editor (a Moderator on the preprint server, in `participants[]` as `sectionEditor`) and Author, no decisions. A scratch context, because "Note posted." and "Note deleted." go to the next page any session of the account loads. The Site Administrator's "Login As" is in the Section Editor's row under "Participants" (note h), left again through "Logout as {username}". "Back": the address of the submission replaces the dashboard list's in the browser's history when it is opened from there, so open another page first, then the submission. "Read More": 1280 pixels is the suites' default width; the counts stand on either side of the cut note n measured.
- 2 — all three apps; a throwaway manager and two Authors, the first the submitter of both submissions, the second in the first submission's `participants[]` as `author`; no decisions (OJS and OMP on the Submission stage, OPS on Production), both declines recorded on screen, since a seeded decision acts as `admin` (scenarios.md). "Nora Newcomer" is added on screen: `contributors[]` is refused on this version. The app cuts a logged subject to 252 characters and "..." (note i). Every mailbox read is of the throwaway Author's address.
- 3 — `files: [{file: 'article.pdf'}]` (the submitter's file, uploaded through the wizard's "Files" panel before the submit), the revision with the fixture `notes.md`; on the press also `publicationFormats: [{name: 'EPUB', file: 'article.docx'}]`, built by `admin`, while "PDF" is added on screen, so that its two lines name `manager.maya`; OPS refuses `files`.
- 4 — a scratch context at the install's "Default Review Mode" ("Anonymous Reviewer/Anonymous Author", seed-facts) with a throwaway user holding `author` and `sectionEditor` and two throwaway `externalReviewer`s, the submission seeded with that user as `submitter` and in `participants[]` as `sectionEditor`, `decisions: ['sendExternalReview']` and `reviewRounds: [{reviewers: [{username: <the first>, status: 'accepted'}, {username: <the second>, status: 'declined'}]}]`; the "Open" part the same on a second scratch context created with `review: {defaultReviewMode: 'open'}`; the control's Journal Manager is `admin`. The Reviewer's file is their step-3 upload on screen; no seed key writes it, and a seeded `accepted` request opens the review on step 1. Live-probed 2026-09-24 and 2026-12-30, OJS and OMP: the recipe reaches Rule 9's state.
- 5 — `files: [{file: 'article.pdf'}]`, `decisions: ['sendExternalReview']` and `reviewRounds: [{reviewers: [{username: 'reviewer.julia', status: 'completed'}]}]` (on the journal the seed's recommendation is "Accept Submission"); the Section Editor is `sectioneditor.ana`, assigned through the submission's section (`ART`, the press's series `monographs`). On a press "Read Review" has no recommendation, and "Confirm" with another rating adds no line (note v3), so the press reads the last two bullets. No line of this version offers "View changes" (A11).
- 6 — all three apps; a throwaway manager and Author. The forms are chosen on the tab: no seed key sets them. "d.m.Y" is the fourth ready choice of "Date (Short)".
- 7 — `files: [{file: 'article.pdf'}, {file: 'notes.md'}]` and `decisions: ['skipExternalReview']`, which copies neither file to "Draft Files" (K4 `copy`).
- 8 — a scratch context with `review: {numWeeksPerResponse: 1, numWeeksPerReview: 1, numDaysBeforeReviewResponseReminderDue: 14, numDaysBeforeReviewSubmitReminderDue: 14}`, a throwaway manager, Section Editor (in `participants[]`), Author and two `externalReviewer`s, `decisions: ['sendExternalReview']` and both Reviewers `status: 'invited'`; then `POST scenarios/task` with `task: 'reviewReminder'` and the context's path, which sends both reminders before it answers. A seeded request logs no email of its own, so the press's "Manuscript Review Request" lines are the reminders'.
- 9 — OPS; a scratch context with one throwaway user holding `manager` and `author` and another holding `author`, one preprint submitted by each, no `participants`. Driven as note b says (K1 `own`).

<a id="fn-a1"></a>
**f-a1** — Note i: `QueriesGridHandler` and
`PKPStageParticipantNotifyForm` call `logMailable()` without a sender.
Live-probed 2026-09-23 (the tasks spec's note td18, all three apps):
"An email has been sent: {name}" once per email of a discussion's first
message, with an empty "User"; the same observation named the wizard's acknowledgement
line. Live-probed 2026-09-24
again (all three apps): the discussion's, "Notify"'s and "Assign"'s lines had
an empty "User" while their "View Email" read "From:" the editor who sent
them; the decision's email line named the editor.
Live-probed 2026-12-30: note v5; no other email a person sends from a
window had an empty "User".
Issue report: [pkp-e2e#893](https://github.com/pkp/e2e/issues/893) ([docs/issues/U38-A1-sent-email-lines-name-no-sender.md](../../../../docs/issues/U38-A1-sent-email-lines-name-no-sender.md)).

<a id="fn-a2"></a>
**f-a2** — Note d: `NewNoteForm` has no check on the text. Live-probed
2026-09-24: the submission's window (all three apps) and a file's (OJS,
OMP) posted an empty note ("Note posted.", a note 0 px high, "Posted new
note." on "History"); the file window's form did the same on 2026-09-23
(the submission-files spec's f-a10).
Live-probed 2026-12-30 (K3 `notes`, `file`): the same, on the
submission's window (all three apps) and a file's (OJS, OMP).
Issue report: [pkp-e2e#521](https://github.com/pkp/e2e/issues/521) ([docs/issues/U36-A10-add-note-empty-box-posts-empty-note.md](../../../../docs/issues/U36-A10-add-note-empty-box-posts-empty-note.md)).

<a id="fn-a3"></a>
**f-a3** — The window is a side modal holding the legacy form.
`AjaxFormHandler` tracks changes for the tab switch. On closing,
`AjaxModalWrapper.vue`'s `registerCloseCallback` checks only the first
form in the window (`find('form').first()`): the note form while no note
exists, a listed note's delete form (`deleteNoteForm-{id}`) once one
does, and in a file's window the History search form
(`eventLogFilterForm`), so that window never asks. Live-probed
2026-09-24, all three apps: note td13; the file window did not ask on
"Close", with notes or without, and asked on the tab switch.
Live-probed 2026-12-30 (K3 `leave`, `notes`, `file`), all three apps:
"Close" asked with no note and was silent with one, the window's first
note just added included. A click beside the window: with no note, silent
while the cursor was in the box, asked once it had left it; with a note,
silent either way. The form counts as changed only when the box is left
(`FormHandler.js` binds `formChange` to `change`). A reload, "Back" and
the tab's closing with the cursor in the box: td13. "Delete" › "OK" with
text typed: "Confirm" was the only question, the box was empty after it,
and the next reload asked "Leave site?". A file's window (OJS, OMP) never
asked on closing.
Issue report: [pkp-e2e#892](https://github.com/pkp/e2e/issues/892) ([docs/issues/U38-A3-A9-A10-activity-log-close-drops-typed-note.md](../../../../docs/issues/U38-A3-A9-A10-activity-log-close-drops-typed-note.md)), with A9 and A10.

<a id="fn-a5"></a>
**f-a5** — Note i: `PKPReviewerReviewStep3Form` calls `logMailable(…,
$submission, $user)` with `$user` the editor being notified, one entry
per notified editor. Live-probed 2026-09-24, OJS and OMP: after a
Reviewer's "Submit Review" the line named "Eddie Editor" under "User";
its "View Email" read "From:" "Site Admin" (the journal's contact) and
"To:" that editor.
Live-probed 2026-12-30 (K2 `review`), OJS and OMP: two assigned editors,
two lines, each under the editor who received it, "From:" the journal's
contact.
Issue report: [pkp-e2e#894](https://github.com/pkp/e2e/issues/894) ([docs/issues/U38-A5-review-complete-line-names-recipient.md](../../../../docs/issues/U38-A5-review-complete-line-names-recipient.md)).

<a id="fn-a6"></a>
**f-a6** — Note j: the restore's `edit()` logs a second revision entry
carrying the cancelled `fileId`, then
`app()->get('file')->delete($fileIdToCancel)` removes that file and its
revision, and the row's "Download" is offered all the same. Live-probed
2026-09-24 on the apps' development line, OJS and OMP ("Submission Files",
Journal Manager): the list showed the file as before the cancelled
revision, and "History" had gained the two lines. pkp/pkp-lib#13288, which
ends this on that line, is not on `stable-3_5_0`. Live-probed 2026-12-30:
note v8. The renamed file's "Cancel" that does nothing (OJS, OMP): the
second "Cancel" closed the window, the list showed "notes.md" and the log
gained the one revision line.

<a id="fn-a7"></a>
**f-a7** — Note l. Live-probed 2026-09-24, all three apps: the file lines
of the scratch submissions, written in English, read « » in French
(Canada) where the English reader read "article.pdf".
Live-probed 2026-12-30: note v10. A publication format's name is stored
per language too (`PublicationFormatService::deleteFormat()` hands the
format's `name` with all its languages to the log) and read like the
file's.
Issue report: [pkp-e2e#896](https://github.com/pkp/e2e/issues/896) ([docs/issues/U38-A7-file-lines-empty-name-other-language.md](../../../../docs/issues/U38-A7-file-lines-empty-name-other-language.md)).

<a id="fn-a8"></a>
**f-a8** — Note m. Live-probed 2026-09-24, OJS and OMP, the "Open"
scratch journal: the three assignment lines read "Anonymous Reviewer has
been assigned …" for the author-editor and named the reviewer for the
Journal Manager.
Live-probed 2026-12-30: note v11 (`UnassignReviewerForm` writes the
"cleared" line).

<a id="fn-a9"></a>
**f-a9** — Live-probed 2026-09-24, all three apps: after "Close" dropped
the typed text on a submission with notes, the next page change raised
the browser's page-leave question (a `beforeunload`); after a close that
asked and was answered "OK" (no note), leaving raised none. A file's
window, whose close never asks (f-a3), did the same.
Live-probed 2026-12-30 (K3 `leave`), all three apps: on a submission with
a note, after the silent close, a reload asked, was answered by staying,
and the next one asked again, the window opened and closed in between or
not; after "Leave" none did.
Issue report: [pkp-e2e#892](https://github.com/pkp/e2e/issues/892) ([docs/issues/U38-A3-A9-A10-activity-log-close-drops-typed-note.md](../../../../docs/issues/U38-A3-A9-A10-activity-log-close-drops-typed-note.md)), with A3 and A10.

<a id="fn-a10"></a>
**f-a10** — On "OK", `TabHandler::tabsBeforeActivate()` triggers
`unregisterAllForms` (the page-leave tracking) but leaves the note form's
`formChangesTracked` set. The window's tabs keep the content of the tab
left (no `emptyLastTab`), so the close check, which asks the window's
first form (f-a3), finds that note form still marked changed. Opening
"Notes" again reloads the tab with a fresh form (note td2). Live-probed
2026-09-28, all three apps, two runs each, the Journal Manager on a
submission with no note: "Draft remark." typed, "History" pressed, the
question answered "OK"; "Close" asked "The data on this form has changed.
Do you wish to continue without saving?", "Cancel" kept the window on
"History", "Close" again and "OK" closed it; the two reloads after it
raised no page-leave question, and "Notes" read "There are no notes to
display." before and after. Control: the same switch, then "Notes"
opened again before "Close": no question.
Live-probed 2026-12-30 (K3 `leave`), all three apps: after "OK" on the
switch, "Close", a click beside the window and Escape (the title pressed
first) each asked; a reload there asked nothing; with a note on the
submission nothing asked.
Issue report: [pkp-e2e#892](https://github.com/pkp/e2e/issues/892) ([docs/issues/U38-A3-A9-A10-activity-log-close-drops-typed-note.md](../../../../docs/issues/U38-A3-A9-A10-activity-log-close-drops-typed-note.md)), with A3 and A9.

<a id="fn-a13"></a>
**f-a13** — Live-probed 2026-12-30 (K2 `mail`, `publish`, `wizard`), each
email read in the mail catcher beside the log: the copy of a decline to
the submission's other contributor, "A new version was created for …"
(to the Author and the assigned editor) and "Resume your submission to …"
on all three apps; "Editor Recommendation" on OJS and OMP; "Payment
Request Notification" on OJS; "Preprint Posted Acknowledgement" and "New
Version Posted Acknowledgement" on OPS. None added a line. Code: only a
sender that calls `Repo::emailLogEntry()->logMailable()` leaves one (note
i), and those of `DecisionNotifyOtherAuthors`, `PublicationVersionNotify`,
`SubmissionSavedForLater`, `RecommendationNotifyEditors`,
`PaymentRequest` (OJS), `PostedAcknowledgement` and
`PostedNewVersionAcknowledgement` (OPS) do not.

<a id="fn-a14"></a>
**f-a14** — Live-probed 2026-12-30 (K3 `notes`, `order`), all three apps,
on PostgreSQL; MySQL and MariaDB were not driven. With notes only posted,
the list was out of order in at least one run on each app and in order in
the others. After ten of twenty notes were deleted and the database cleaned
(`vacuum notes`, run by the script; PostgreSQL does it by itself in time),
the next notes stood first on every app. The order stayed the same over
four reopenings and was the rows' order in the database. Cause:
`InformationCenterHandler::_listNotes()` and `NewNoteForm::fetch()` read
the notes with no sort (note d).

<a id="fn-a15"></a>
**f-a15** — Live-probed 2026-12-30 (K3 `notes`), all three apps, the
Journal Manager in two browsers: the second "OK" sent a POST to
`…/information-center/submission-information-center/delete-note`, answered
500; `InformationCenterHandler::deleteNote()` finds no note and throws
"Invalid note!".

<a id="fn-omp2"></a>
**f-omp2** — Live-probed 2026-12-30 (K4 `other`), OMP: the terms, the
approval and the revoked approval of a format's file added one details
line each. Code: `ApprovedProofForm::execute()` (the terms) and
`PublicationFormatGridHandler::setProofFileCompletion()` (the approval)
save through `submissionFile\Repository::edit()`, which logs every save as
`submission.event.fileEdited` (note j).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Activity Log" (workflow header) → the "Activity Log & Notes" window | workflow › header | AFFW-235 · GRID-058 (parent GRID-057) |
| "History" and "Notes" tabs | the window | AFFW-687, 688 |
| The "History" table (lines, "Download", "View Email") | "History" | AFFW-694 · GRID-008 |
| "Add Note" box and button | "Notes" | AFFW-690 |
| A note's "Delete" and its "Confirm" dialog | "Notes" | AFFW-691 |
| "There are no notes to display." | "Notes" | AFFW-693 |
| "Read More" on a long note | "Notes" | AFFW-695 |
| A note's attached-file download link: never rendered (no handler sets it) | — | AFFW-692 (dead, UNASSIGNED) |
| "Earlier Revision Notes" and its toggle; a file's "History" with "Show events from prior versions" (the file window, *Submission files*) | a file's "More Information" | AFFW-689, 696, 697 · GRID-009, GRID-056 |
| The Author's emails (`GET emails/authorEmails`, the "Notifications" list, *Review stage & rounds*); `GET emails/{id}` has no caller | `{journal}/api/v1/emails/…` | API-018 |
| The records behind "History": logged emails and logged events | database | SET-011, SET-013 |

## Reference — code anchors

- Window: `lib/pkp/controllers/informationCenter/InformationCenterHandler.php`, `SubmissionInformationCenterHandler.php`, `form/NewNoteForm.php`, `form/NewSubmissionNoteForm.php`; templates `lib/pkp/templates/controllers/informationCenter/informationCenter.tpl`, `submissionHistory.tpl`, `notes.tpl`, `notesList.tpl`, `note.tpl`, `newNoteForm.tpl`, `lib/pkp/templates/controllers/revealMore.tpl`; `lib/pkp/js/controllers/TabHandler.js`, `informationCenter/NotesHandler.js`, `RevealMoreHandler.js`.
- History: `lib/pkp/controllers/grid/eventLog/SubmissionEventLogGridHandler.php`, `EventLogGridCellProvider.php`, `EventLogGridRow.php`, `linkAction/EmailLinkAction.php`; `lib/pkp/templates/controllers/grid/gridRow.tpl`.
- Records: `lib/pkp/classes/log/event/EventLogEntry.php`, `PKPSubmissionEventLogEntry.php`, `SubmissionFileEventLogEntry.php`, `Repository.php`, `Collector.php`; `lib/pkp/classes/log/EmailLogEntry.php`, `Repository.php` (`logMailable`), `SubmissionEmailLogEventType.php`; `lib/pkp/schemas/eventLog.json`, `emailLog.json`; `lib/pkp/classes/note/Note.php`.
- Writers named here: `lib/pkp/classes/submissionFile/Repository.php` (`add`, `edit`, `copy`, `delete`, `getSubmissionFileLogData`); OMP `controllers/grid/catalogEntry/form/PublicationFormatForm.php`, `PublicationFormatGridHandler.php`, `classes/services/PublicationFormatService.php`.
- ui-library: `src/pages/workflow/composables/useWorkflowActions.js` (`workflowViewActivityLog`), `useWorkflowPermissions.js` (`canAccessEditorialHistory`), `useWorkflowConfig/workflowConfigEditorial{OJS,OMP,OPS}.js`, `src/composables/useLegacyGridUrl.js`.
- API: `lib/pkp/api/v1/emails/PKPEmailController.php`.
- Locale: `lib/pkp/locale/en/common.po` (`informationCenter.*`, `notification.addedNote`, `notification.removedNote`, `common.readMore`), `submission.po` (`submission.informationCenter.*`, `submission.list.infoCenter`, `submission.event.*`), `editor.po` (`editor.activityLog`, `editor.review.anonymousReviewer`); OJS/OPS `locale/en/locale.po`, OMP `locale/en/submission.po` (publication format lines).
