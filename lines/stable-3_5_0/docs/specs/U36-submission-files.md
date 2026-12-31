---
name: submission-files
status: verified
---

# Submission files

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every piece of work a journal handles travels as files: the manuscript the
author uploads, the versions reviewers read, the revisions the author sends
back, the copyedited text and the files the Layout Editor turns into
galleys. This feature is how anyone with access to a stage of a submission
puts files there, replaces them with revised versions, names and labels
them, reads their history and notes, removes them and downloads them. It
owns the machinery every file list uses: the lists on the workflow stages
with their "More Actions" menu, the three-step **upload wizard** (the window
that opens on "Upload", with the steps "1. Upload File", "2. Review
Details" and "3. Confirm"), the "Edit" window (titled "Edit a file") and
the "More Information" window (titled "Information Center: {file name}"),
the delete dialog and the downloads, plus the "Files" panel of the
submission wizard's "Upload Files" step. <sup>a</sup> <sup>v1</sup>

Which lists a stage shows, and its rules about them, are the stage's: <sup>ab</sup>
*[Submission stage](U25-submission-stage.md#panels)* ("Submission Files"),
*[Review stage & rounds](U26-review-stage-and-rounds.md#review-files)*
("Files for Review", "Revisions Uploaded"),
*[Copyediting stage](U32-copyediting-stage.md#draft-files)* ("Draft
Files", "Copyedited Files") and
*[Production stage](U33-production-stage.md#production-ready-files)*
("Production Ready Files"). This spec describes how the lists and windows
work once they are on screen.

Each file carries a **component**, the kind of file it is: the upload
wizard asks for the "Article Component" ("Submission Component" on a
press, "Preprint Component" on a preprint server), the lists show it under
"Type", and the submission wizard asks "What kind of file is this?". The
journal's list of components is configured under Settings › Workflow › Submission › "Components" (*Submission intake
configuration*). <sup>a</sup> <sup>q</sup>

A preprint server lists no files on its workflow: its single Production
stage shows discussions and participants only, and its submission wizard's
"Upload Files" step manages galleys. On a preprint server this feature's
machinery appears only through the galleys and the files attached to a
discussion. The upload wizard opens for a new galley's file, from a
galley's "Change File", and from "Upload File" under an HTML or XML galley's
"Dependent Files" or a discussion's "Attached Files". A file in either of
those two lists opens the window of Rule 13 [OPS1](#ops1). <sup>a</sup>
<sup>l</sup> <sup>v5</sup> <sup>v4</sup>

## Actors & permissions

Who may open a stage at all is the shared workflow gate,
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access).
<sup>ab</sup>

In the rows below, **the stage's team** means: <sup>ab</sup>

- on every submission: a Site Administrator holding a journal role, a
  Journal Manager, an Editor, and a Production editor who is not assigned
  to the submission; <sup>b</sup>
- on the submissions they are assigned to: a Production editor, on
  Copyediting and Production only (the other stages read "You don't
  currently have access to that stage of the workflow.";
  [→ Stage participants' A8](U35-stage-participants.md#a8)); and a
  Section Editor, a Guest Editor {OJS} (a press has no such role) and
  every assistant role (Copyeditor, Designer, Funding coordinator,
  Indexer, Layout Editor, Marketing and sales coordinator, Proofreader),
  on the stages their role's stage set includes. <sup>b</sup>

An Author sees a list only where the stage's author view shows it:
"Submission Files", "Revisions Uploaded" and "Copyedited Files". The rows
record what each role is offered once the list is on screen. <sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See a workflow file list** (Rule 1) | • The stage's team, on every list of the stage<br>• Author: "Submission Files", "Revisions Uploaded" and "Copyedited Files" of their own submission, in the author view of each stage (the stage specs above)<br>• On a preprint server: nobody; there are no workflow lists [OPS1](#ops1) <sup>b</sup> |
| **Add a file to a list** ("Upload" or "Upload/Select Files" above it; Rules 2, 5, 15) | • The stage's team: "Upload" on "Submission Files", "Revisions Uploaded" and "Production Ready Files"; "Upload/Select Files" on "Files for Review", "Draft Files" and "Copyedited Files"<br>• Author: "Upload" on "Revisions Uploaded" and the "Upload revisions" button beside the round, while the round asks for revisions ([→ Revisions Uploaded](U26-review-stage-and-rounds.md#revisions)). "Upload revisions" shows only then; "Upload" shows on every round, and its window refuses the upload unless the round is the latest one and has a "Request Revisions", "Resubmit for Review" or "Accept Submission" decision ⚠ [A7](#a7). A press's "Internal Review" round is no longer the latest once the submission is sent on to External Review<br>• Author, after "Accept Submission": "Upload" opens the upload window and the file is listed under "Revisions Uploaded", while the status beside the round reads "The submission is currently in the Copyediting stage.", or "The submission is currently in the Production stage." once it is there, and no "Upload revisions" shows<br>• Author: never on "Submission Files" once the submission is submitted: before that, the submission wizard's "Files" panel is their upload (Actors row 8) <sup>c</sup> |
| **"Edit"** (a row's "More Actions" menu; Rule 10) | • The stage's team, on every list<br>• Author: on "Submission Files" and "Revisions Uploaded", for files they uploaded themselves. The entry is offered on every row of those lists, and on a file somebody else uploaded the window refuses them ⚠ [A2](#a2)<br>• Author: never on "Copyedited Files" <sup>d</sup> <sup>d1</sup> <sup>v1</sup> |
| **"More Information"** (row menu; Rules 13–14) | • The stage's team, on every list. For the assistant roles the window opens with two browser alerts, "The current role does not have access to this operation." and then one reading only "undefined" ⚠ [A27](#a27), and its "History" tab never loads: it keeps showing "Loading" ⚠ [A3](#a3)<br>• Adding a note: everybody the window opens for<br>• Deleting a note: a Journal Manager, Editor, Production editor, Section Editor or Guest Editor {OJS}, any note, whoever wrote it; never an assistant role, not even on their own note<br>• Author: never in a workflow list's menu. The arrow of a discussion's attached file ([→ Attaching files](U37-tasks-and-discussions.md#attach-files)), and on a preprint server of a galley's dependent file, offers it to them too, on their own uploads as well, and the window holds only "The current role does not have access to this operation." <sup>e</sup> <sup>d2</sup> |
| **"Delete"** (row menu; Rule 4) | • The stage's team, on every list<br>• Author: on "Revisions Uploaded" only, for files they uploaded themselves. The entry is offered on every row there; on a file somebody else uploaded, "OK" opens a window titled "Error" with "An unexpected error has occurred. Please reload the page and try again.", and the file stays [A2](#a2) <sup>g</sup> |
| **"Download All Files"** (under a list; Rule 3) | • The stage's team: under "Submission Files" and "Production Ready Files"<br>• Author: under "Submission Files"<br>• Every role, only while the list holds at least one file; the other lists never offer it <sup>h</sup> <sup>d1</sup> |
| **Download a file** (its name in a list; Rule 3) | • Everyone the list shows the file to<br>• A reviewer: the files their review gives them (*[Reviewer's review](U28-reviewers-review.md#step-1)*), under a neutral name in an "Anonymous Reviewer/Anonymous Author" review, under the file's own name in an "Anonymous Reviewer/Disclosed Author" or "Open" one (Rule 3) <sup>i</sup> |
| **The submission wizard's "Files" panel** {OJS OMP} (add, choose the component, change it, remove; Rules 17–18) | • Whoever may open the draft's wizard (*[Submission wizard](U21-submission-wizard.md)*, its Actors), until the submission is submitted <sup>k</sup> |
| **A galley's file** {OJS OPS} (a new galley's, and "Change File", on the publication's "Galleys" page) | • Who is offered them is *Galleys*'. A new galley's file goes through this spec's upload wizard (Rule 5), and "Change File" opens it for that one file (Rule 9a)<br>• Author on a preprint server, on an HTML galley whose file somebody else uploaded and, once the preprint is posted, on every HTML galley, their own included: "Edit" and "View" raise two alerts, and "Dependent Files" never loads ⚠ [OPS2](#ops2)<br>• A galley's menu offers no "More Information": the file's history and notes have no window there <sup>v4</sup><br>• A press's publication formats belong to *Publication formats & proof terms* {OMP} <sup>l</sup> |

## Fields & validation

**Upload wizard, "1. Upload File"** (Rules 5–6). <sup>o</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "If you are uploading a revision of an existing file, please indicate which file." | No | A drop-down of the files already in the list, opening on "This is not a revision of an existing file". Shown only when the list already holds a file, and listing that list's files only, each by its name alone, with no number or component ⚠ [A8](#a8). Choosing a file makes the upload a revision of it (Rule 8). <sup>o</sup> |
| "Article Component" ("Submission Component" on a press, "Preprint Component" on a preprint server) | Yes, for a new file | A drop-down opening on "Select article component" ("Select component", "Select preprint component"), listing the journal's components (with the install's list, in the "Components" tab's order), except the ones marked as dependent files (Settings bullet 1). Choosing a file to revise sets it to that file's component and greys it out. <sup>o</sup> |
| The upload box | Yes | Hidden until a component or a file to revise is chosen; a screen reader reads it all the same ⚠ [A9](#a9). A button "Upload File" and the text "Drag and drop a file here to begin upload"; once a file is uploaded, its name and "Change File" (Rule 5a). Tab never stops on "Upload File" or the box, so without a mouse no file can be chosen ⚠ [A26](#a26). <sup>o</sup> |
| "How to ensure all files are anonymized" | — | A link, shown only with the journal's anonymizing setting on, and only on the Submission and review stages (Settings bullet 2). <sup>o</sup> |

**"2. Review Details" and the "Edit a file" window** (Rules 10–12). <sup>t</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Name the file (e.g., Manuscript; Table 1)" | Yes | Up to 255 characters. Arrives holding the uploaded file's own name, extension included. One box per language the journal accepts for submissions. With several, only the box of the submission's own language is in view, holding the name; the other languages' boxes show under it while a box of the field has the focus, each marked with its language. A journal with one such language shows one box (Settings bullet 5). Emptied, the save is refused: "This field is required." at the box, and the window stays open. A name of spaces alone is refused with nothing said: the box shows the old name again and the window stays open. "You must enter a file name for this file (English)" appears only later, after the wizard's "Cancel" or on the next page that loads ([→ Custom pages & blocks' A11](U09-custom-pages-and-blocks.md#a11)). <sup>d11</sup> <sup>v2</sup> |
| "Description", "Creator (or owner) of file", "Publisher", "Source", "Subject", "Contributor or sponsoring agency", "Date", "Language" | No | Shown only when the file's component has "Supplementary Content" metadata (Settings bullet 1). Each takes one text per language, like the name, except "Date", which opens a calendar, and "Language". For a file saved with no date, "Edit a file" shows today's in "Date" ⚠ [A33](#a33). With two submission languages, the other language's "Description" box lies over the fields under it while "Description" has the focus, so a click on "Creator (or owner) of file" to "Language" lands in that box until "Description" is left. With one submission language a screen reader finds no name on "Description" to "Contributor or sponsoring agency" ⚠ [A36](#a36). <sup>t</sup> <sup>v2</sup> |
| "Caption", "Credit", "Copyright Owner", "Permission Terms" | No | Shown only when the file's component has "Artwork" metadata (Settings bullet 1). One text each, not per language. A screen reader finds no name on any of the four [A36](#a36). <sup>t</sup> <sup>v2</sup> |
| "Dependent Files" | — | A list shown under the fields for an HTML or XML file (Rule 11). <sup>u</sup> |

**"More Information" › "Notes"** (Rule 14). <sup>v</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Add Note" | No | A text box with an "Add Note" button under it. An empty box, or one holding only spaces, is accepted (Rule 14, [A10](#a10)). <sup>d14</sup> |

**The submission wizard's "Edit {file name}" panel** {OJS OMP} (Rule 18). <sup>k</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "What kind of file is this?" | No | One radio button per component, dependent ones excluded, under the hint "Choose the option that best describes this file.". They stand in the order the components were created, not in the "Components" tab's ⚠ [A34](#a34). "Save" stores the choice. "Save" with no button chosen fails (Rule 18, [A11](#a11)). <sup>k</sup> |

## Rules & state

<a id="file-lists"></a>
1. **A workflow file list** {OJS OMP}. Each list is a table under its
   heading and a one-line description (the stage specs name them). Its
   columns read "No" (the file's number, with an icon for its kind of
   document), "File Name", "Date uploaded" and "Type" (the component), then
   a "More Actions" button on each row that has anything to offer. The
   highest number stands first, so a newly added file is on top. An empty
   list reads "No Items". The same file number follows a file through its
   revisions (Rule 8), and the row keeps its place; a copy of a file on
   another list has a number of its own (Rule 15). <sup>m</sup>
<a id="row-menu"></a>
2. **What a list offers.** Above the list sits "Upload" (Rules 5–7) or
   "Upload/Select Files" (Rule 15), depending on the list (Actors row 2).
   A row's "More Actions" menu offers, in this order, the entries the
   reader may use: "Edit", "More Information" and "Delete", the same for
   every kind of file, a Word file included. The menu button reads "More
   Actions" on every row, with no file name in it ⚠ [A6](#a6).
   <sup>m</sup> <sup>j</sup> <sup>v1</sup>
<a id="download"></a>
3. **Downloading.** A file's name in a list is a link that downloads the
   file (in a new browser tab), under the name the list shows, except
   that every space in the name becomes a plus sign: "Figure renamed.pdf"
   is saved as "Figure+renamed.pdf" ⚠ [A31](#a31). <sup>d19</sup> When the
   name lacks the file's extension, the download adds it ("Manuscript"
   downloads as "Manuscript.pdf"). While "Submission Files" or
   "Production Ready Files" holds at least one file, "Download All Files"
   under it downloads the whole list as one zip file named after the
   submission's number and the list, with two hyphens between them:
   "12--submission-files.zip", "12--production-ready-files.zip"
   ⚠ [A12](#a12). The files inside the zip keep the spaces in their
   names. <sup>[f-a31](#fn-a31)</sup> An empty list shows no such button. <sup>h</sup> A
   reviewer on an "Anonymous Reviewer/Anonymous Author" review downloads
   each file under a neutral name built from the journal's acronym, the
   words "review-assignment", the submission's number, the component and
   the file's number, never the name the author gave it; the editors
   download the same file under its own name. On an "Anonymous
   Reviewer/Disclosed Author" or "Open" review the reviewer gets the
   file's own name too, with the same plus signs for spaces
   ([A31](#a31)). <sup>i</sup> <sup>d9</sup>
<a id="delete"></a>
4. **Deleting.** "Delete" asks, in a window titled "Delete", "Are you sure
   you wish to delete this item? This action cannot be undone." with "OK"
   and "Cancel". "OK" removes the file from the list and the message
   "Removed file." appears; its dependent files go with it (Rule 11).
   "Cancel" closes the window and changes nothing. "OK" also removes
   every copy made from the file through "Upload/Select Files" (Rule 15):
   deleting a "Submission Files" file empties its copy from "Draft
   Files", although the dialog speaks of one item ⚠ [A13](#a13).
   <sup>g</sup>
<a id="upload-wizard"></a>
5. **The upload wizard.** "Upload", or a window's upload link, opens the
   wizard in a window titled after where it was opened: <sup>n</sup>
   - "Submission Files": "Upload Submission File";
   - "Revisions Uploaded", the author's "Upload revisions" and the review
     round's "Upload/Select Files" window: "Upload Review File";
   - "Production Ready Files": "Upload a Production Ready File";
   - the "Draft Files" window: "Upload File"; the "Copyedited Files"
     window: "Upload Copyedited File";
   - a galley's "Change File", and a new galley's file, whose wizard
     opens once the galley's own window is saved: "Upload a File Ready
     for Publication";
   - a "Dependent Files" list: "Upload a Dependent File" (Rule 11);
   - a discussion's "Attached Files" list: "Upload a Discussion File"
     (*[Discussions](U37-tasks-and-discussions.md)*, its Rule 14);
   - a reviewer's own file (*[Reviewer's
     review](U28-reviewers-review.md#step-3)*): "Upload File". Here step
     1 shows the upload box at once, with no component or file list, so
     the file has no component. <sup>n</sup>

   The steps read "1. Upload File", "2. Review Details" and "3. Confirm";
   under them sit a "Continue" button and a "Cancel" link. Once the
   wizard moves on, "1. Upload File" can no longer be pressed; from "3.
   Confirm", pressing "2. Review Details" opens step 2 again (Rule 5b).
   The open step's name is grey on a white tab; the other two are blue
   like links, whether or not they can be pressed. The window offers the
   same components and the same files to revise whoever opens it.
   <sup>n</sup> <sup>d21</sup>
   - 5a. **Step 1.** The upload box stays hidden until a component is
     chosen, or a file to revise (Fields). "Continue" is greyed out until
     a file has finished uploading. "Change File" uploads another file
     in place of the first on screen, but the first one stays on the
     list as a file of its own ⚠ [A14](#a14). <sup>o</sup> <sup>p</sup>
   - 5b. **Step 2, "Review Details".** The fields of the Fields table.
     "Continue" saves them and moves to step 3. Opened again from step
     3, the step's button reads "Complete" ⚠ [A15](#a15). <sup>t</sup>
   - 5c. **Step 3, "Confirm".** The heading "File Added", an "Add Another
     File" button that starts again at step 1 in the same window, and
     "Complete", which closes the window; the list then shows the new
     file. A galley's upload has no "Add Another File". <sup>n</sup>
<a id="stored-at-step-1"></a>
6. **The file is stored as soon as it is uploaded.** A file exists on the
   list from the moment step 1's upload finishes, before "Continue" is
   pressed. Closing the window with its header "Close", at any step,
   keeps the file with the component chosen in step 1. Closed before
   step 2's "Continue", the file keeps its uploaded name, even if another
   name was typed on step 2; closed after it, the name saved there.
   <sup>p</sup>
   - 6a. **What asks on the way out.** On step 1, once a component is
     chosen, the header "Close" and a click on the shaded page beside the
     window first ask "The data on this form has changed. Do you wish to
     continue without saving?": "OK" closes the window, keeping a file
     already uploaded, and "Cancel" keeps the window open. Steps 2 and 3
     ask nothing; but after a "Close" on step 2 with another name typed,
     the browser's own leave-page question comes up the next time the page
     is left or reloaded, although the window is gone. <sup>v7</sup>
   - 6b. **A galley's and a reviewer's upload.** A new galley's wizard
     {OJS OPS} asks on step 1 as the lists' does. A galley's "Change File"
     (Rule 9a) and a reviewer's own "Upload File" (Rule 5) ask nothing
     there; after a "Close" on step 2 with another name typed, both raise
     the leave-page question in the same way. The reviewer's file is kept,
     but their "Reviewer Files" list shows it only once the page is
     reloaded. <sup>p</sup> <sup>v7</sup>
<a id="wizard-cancel"></a>
7. **"Cancel" undoes the upload.** Pressing the wizard's "Cancel" link
   after a file has been uploaded, before "Complete", removes that file:
   a new file is gone from the list, and a revision gives back the file it
   replaced, except in the cases Rule 9 names ⚠ [A1](#a1). "Cancel"
   asks nothing at any step. After a "Change File" swap on a new file
   (Rule 5a) {OJS OMP}, "Cancel" removes only the second file: the first
   stays listed, with no message [A14](#a14).
   <sup>p</sup> <sup>s</sup>

   What that means for an author's revision request is [→ Revisions Uploaded](U26-review-stage-and-rounds.md#revisions)'s. <sup>aa</sup>
   - 7a. **A new galley's file** {OJS OPS}. On a journal "Cancel" fails:
     the window stays open with no message, and the galley stays listed
     with a file that is gone ⚠ [OJS1](#ojs1). On a preprint server
     "Cancel" closes the window and removes the file, and the galley stays
     listed without one. <sup>v18</sup>
<a id="revise"></a>
8. **Revising a file.** Choosing a file in step 1's "If you are uploading a
   revision…" list makes the upload replace it: after "Complete" the list
   shows one row with the same file number, the new file's name, and the
   component of the file it replaced; there is no second row. Of a file
   named in two languages, only the name in the submission's language
   changes; the other stays the replaced file's. The earlier version is
   not lost: the file's "More Information" › "History" gains a
   row for the revision, and that row's "Download", behind its arrow,
   fetches the version that was replaced (Rule 13b). <sup>r</sup>
   <sup>v8</sup>
<a id="cancel-restore"></a>
9. **Cancelling a revision restores the file it replaced.** When the
   upload in step 1 was a revision, "Cancel", at any step, closes the
   window and puts back the previous file under its name. It always does
   so for the person who uploaded that file. For anybody else it does
   nothing in four cases: the window stays open with no message, a second
   "Cancel" closes it, and the cancelled upload stays as the file
   [A1](#a1). The cases are: <sup>s</sup> <sup>d5</sup> <sup>v9</sup>
   - the file was renamed after its upload, through "Edit" or on step 2 of
     its own upload;
   - the file is a revision that its uploader left with "Close" before
     saving step 2;
   - the journal takes submissions in two languages, and the file's own
     step 2 was saved in the upload wizard, even with nothing changed;
   - {OJS OPS} the file is a galley's that "Create New Version" copied
     into a new version, and the person cancelling made that version
     ([→ Galleys, Rule 11a](U46-galleys.md#versions)). <sup>v10</sup>

   Closing the window with its header "Close" instead of "Cancel" keeps
   the new file (Rule 6), and the earlier version stays in "History" as a
   "Download" (Rule 8). <sup>d5</sup> <sup>v9</sup>

   The file's "History" (Rule 13a) keeps the lines of a cancelled
   revision: one for the upload, and one for putting the previous file
   back, "A file revision "{cancelled file's name}" was uploaded…". When
   step 2 had been saved, "The metadata for file "{cancelled file's name}"
   was edited by {username}." stands between them, and the line for the
   putting back carries the name saved there. That line's "Download"
   leaves the workflow for a page reading "404 Not Found". The
   submission's Activity Log keeps the same lines, with the same broken
   "Download" ([→ file lines](U38-submission-activity-log-and-notes.md#file-lines),
   [→ its A6](U38-submission-activity-log-and-notes.md#a6)).
   <sup>v9</sup>
   - 9a. **A galley's "Change File"** {OJS OPS} is always a revision of
     the galley's current file; only a new galley's wizard asks for a
     component. Step 1 shows the heading "Current file" and the upload
     box, and no component or file list. Nothing stands under "Current
     file" until a file is uploaded; then it names the new file
     ⚠ [A5](#a5). "Cancel" puts the galley's previous file back on the
     terms of this rule. Closing the window with its header "Close"
     instead asks nothing, and the galley serves the new file from then
     on ⚠ [A16](#a16). <sup>d4</sup> <sup>v10</sup>
   - 9b. **A second pick, then "Cancel".** A revision uploaded on step
     1 can be swapped there for another file with the upload box's
     "Change File" (Rule 5a). "Cancel" after such a swap, here or in a
     galley's "Change File" {OJS OPS}, puts back the file as it was
     before the wizard opened, not the file picked first, on the terms of
     this rule. The file picked first stays in the file's "History", with
     a "Download" that fetches it. <sup>s</sup> <sup>v11</sup>
   - 9c. **One file revised in two windows.** When the same person has
     the upload wizard open on the same file in two browser windows, each
     with a revision uploaded, and cancels first the window that uploaded
     last, each "Cancel" closes its window and the file ends as it was
     before either opened. Cancelled in the other order, the first
     "Cancel" closes its window and puts the file back; the second does
     nothing, its window staying open with no message until "Cancel" is
     pressed again, and the file stays as it was before either opened
     ⚠ [A24](#a24). <sup>s</sup> <sup>v11</sup>
   - 9d. **One file revised by two people at once.** The person who
     uploaded first cancels, and the file is back as it was. The second
     person's "Cancel" does nothing, whether pressed first or last: the
     file it would put back is the first person's unfinished revision, the
     second case of this rule. Once both have cancelled, the file is as it
     was before either opened; when only the second person cancels, their
     upload stays as the file [A24](#a24). <sup>s</sup> <sup>v11</sup>
<a id="file-details"></a>
10. **"Edit".** The row menu's "Edit" opens a window titled "Edit a file"
    with the fields of step 2 (Fields) and "Save" and "Cancel". "Save"
    stores the changes and closes the window; the list shows the new name
    at once. It changes the file's details only: the file itself is
    replaced by revising it (Rule 8), and the component is chosen once, at
    upload. <sup>t</sup> <sup>v2</sup>
    - 10a. **Leaving without "Save".** "Cancel" closes the window at once
      without asking, even with the name changed, and keeps nothing: the
      list shows the old name, after a reload too, and "Edit" reopens the
      window on it. With a name changed and its box left, the window's
      header "Close" and a click on the shaded page beside the window ask
      "The data on this form has changed. Do you wish to continue without
      saving?": "Cancel" keeps the window open with the typed name, "OK"
      closes it and keeps nothing. Reloading the page then raises the
      browser's own leave-page question. With the cursor still in the
      changed box, "Close" asks too, but a click beside the window, Escape
      or a reload drops the name without asking ⚠ [A30](#a30). With nothing
      changed, nothing asks. <sup>d11</sup> <sup>v12</sup>
    - 10b. **Editing through the REST API.** A program can also edit a
      file's details, signed in as an Editor with a back-office page's
      CSRF token:
      `PUT {journal}/api/v1/submissions/{id}/files/{fileId}?stageId=…`.
      It changes the file's details, its component among them; a file sent
      with the request becomes the file's new version, and the row keeps
      its number and takes the new file's name. A `fileStage` in it (move
      the file to another list) or an `assocType` and `assocId` (attach it to another
      item, a galley for one) is ignored without a message: the edit
      succeeds, the file stays where it was and the rest is saved. The
      file's "History" and the submission's Activity Log gain the line an
      "Edit" save adds, or for a file sent with it a revision's; each names
      the file as it was called before (Rule 13a). An edit asking for
      nothing else, or nothing at all, also succeeds and adds that line. No
      screen sends such a request. <sup>d23</sup> <sup>v13</sup>
    - 10c. **No download through the REST API.** The API gives a program
      a file's details, not the file: the address
      `{journal}/api/v1/submissions/{id}/files/{fileId}/download` does not
      exist. For every role the server answers it with an error of its own,
      "The route … could not be found.", as it does every API address that
      matches no route ([→ Sections' A10](U17-sections.md#a10)), and no
      file comes. A file is downloaded on screen, by its name in a list
      (Rule 3), signed in as somebody the list shows it to. The address the
      file's details give is that download's: it refuses a request that
      carries an API token alone. <sup>d24</sup> <sup>v14</sup>
<a id="dependent-files"></a>
11. **Dependent files.** An HTML or XML file carries its own "Dependent
    Files" list (images, style sheets, media the page needs), shown under
    the fields of step 2, of "Edit a file" and, on a journal or preprint
    server, of an HTML or XML galley's "Edit" window. Its "Upload File" opens the
    wizard titled "Upload a Dependent File", whose component list offers
    only the components marked as dependent files (by default "Image" and
    "HTML Stylesheet", and "Multimedia" on a journal or preprint server),
    which the main lists never offer. A dependent file appears only in that list, never as a row of
    the stage's list; deleting the main file deletes its dependent files
    (Rule 4). On a galley whose version is published, the list keeps only
    each file's "More Information". <sup>u</sup> <sup>d13</sup>
<a id="amendment-notice"></a>
12. **No summary of changes.** A file uploaded to "Revisions Uploaded"
    has the same details as any other: neither step 2 nor "Edit a file"
    asks what changed in the new version, and the list shows its component
    alone under "Type". <sup>t</sup> <sup>v3</sup>
<a id="more-information"></a>
13. **"More Information".** The row menu's "More Information" opens a
    window titled "Information Center: {file name}" with two tabs,
    "History" and "Notes", and opens on "History". On a preprint server
    only a file under an HTML or XML galley's "Dependent Files" (Rule 11) or under
    a discussion's "Attached Files" opens it. <sup>v</sup> <sup>d16</sup> <sup>v4</sup>
    - 13a. **"History".** A table with the columns "Date", "User" and
      "Event", newest first. Its rows: <sup>v</sup> <sup>d3</sup>
      <sup>v8</sup>
      - the file's upload: "A file "{file name}" was uploaded for
        submission {number} by {username}.";
      - each revision: "A file revision "{file name}" was uploaded for
        submission {number} by {username}.", where the name is the one of
        the file that was replaced, not of the new one;
      - after each of these, a row from the upload's "Review Details"
        step: "The metadata for file "{file name}" was edited by
        {username}.", under the name the file was uploaded with;
      - each "Edit" save: the same "The metadata for file…" row, under
        the name the file had before the save;
      - each note ("Posted new note."), kept after the note is deleted.

      A copy made through "Upload/Select Files" starts with one upload
      row, naming whoever made the copy. <sup>v</sup> <sup>d3</sup>

      Read in an interface language other than the submission's, the rows
      show an empty file name: "A file "" was uploaded for submission
      {number} by {username}.". The submission's Activity Log does the same
      ([→ its A7](U38-submission-activity-log-and-notes.md#a7)); the list
      and the download show the name. <sup>v8</sup>
    - 13b. **Downloads and the prior-versions box.** An upload or
      revision row starts with an arrow (a screen reader calls it
      "Settings"); pressing it shows "Download". The upload row's fetches
      the file first uploaded; a revision row's fetches the version that
      revision replaced, under the name the row gives. The file as it
      stands now is on no row once it has been revised: its name in the
      list downloads it (Rule 3). <sup>v8</sup> A second "Download"
      pressed within about two seconds of the first makes the page's
      script fail; both files are saved and nothing shows on screen
      ⚠ [A17](#a17). For the stage's team the tab has a "Search" button
      that opens the box "Show events from prior versions"; ticking it
      reloads the tab with the same rows, and the box is hidden behind
      "Search" again, still ticked ⚠ [A4](#a4). <sup>v</sup> <sup>d3</sup>
<a id="notes"></a>
14. **"Notes".** The tab lists the file's notes, each with its writer's
    name and date, or "There are no notes to display." when there are
    none. "Add Note" saves the text as a new note: the list shows it and
    the message "Note posted." appears. With the box empty, or holding
    only spaces, "Add Note" posts a note with no text all the same
    ⚠ [A10](#a10). A note taller than about eight lines on screen shows cut
    short with "Read More" under it, as on the submission's own notes
    ([→ Notes](U38-submission-activity-log-and-notes.md#notes)). A note's
    "Delete" (Actors row 4) asks "Are you sure you wish to delete this
    note?"; confirming removes it with the message "Note deleted.".
    <sup>d14</sup>
    Under the list, "Earlier Revision
    Notes" opens the notes of the file this one was copied from (Rule 15),
    with no "Delete", or "There are no notes to display." for a file that
    was not copied. <sup>v</sup> <sup>d18</sup>
    - 14a. **Text not added.** Switching to "History" with text typed in
      the box and not added asks "The data on this form has changed. Do
      you wish to continue without saving?"; "OK" opens "History", and
      the box is empty on the way back.
      Closing the window instead, with "Close" or a click beside it, drops
      the text without asking ⚠ [A18](#a18). <sup>v</sup>
<a id="select-window"></a>
15. **"Upload/Select Files".** On "Files for Review", "Draft Files" and
    "Copyedited Files", "Upload/Select Files" opens a window listing the
    stage's files under the stage's name, each with a tick box; ticking
    "Show files from all accessible workflow stages." above them adds the
    other stages the reader may open, each under its name, "Production"
    the last. <sup>v6</sup> An "Upload File" link ("Upload Review File" in
    the "Files for Review" window) opens the upload wizard, and "OK" and
    "Cancel" close the window. Ticking a file
    that sits on another list and pressing "OK" copies it onto this list
    as a new row with a number of its own; the original stays where it
    was. Within the window a row offers "More Information", and on the
    Copyediting lists also "Edit" (the "Edit a file" window) and "Delete".
    They work on the list's own stage; on a file listed under another
    stage they fail, for the Journal Manager too, all but the "Notes" tab of
    "More Information" ⚠ [A19](#a19). <sup>w</sup>
    - 15a. What the tick boxes mean on each stage, and what the window's
      title reads, are the stage's:
      [→ the review window](U26-review-stage-and-rounds.md#review-files),
      [→ the Copyediting window](U32-copyediting-stage.md#select-window).
      <sup>ab</sup>
16. **Older file lists.** These are the file lists inside other windows
    and on the reviewer's pages: the "Dependent Files" list, the
    reviewer's "Review Files" and "Reviewer Files" lists, "Reviewer Files"
    in the editor's window of a submitted review, "Files To Be Reviewed" in
    the editor's "Add Reviewer" window and in the window a reviewer row's
    "Edit" opens, and "Attached Files" in a discussion's window. A row
    shows the file's number, its name (a download link), a date and the
    file's component; a file under "Reviewer Files" has no component. No
    column heading stands over these on screen. <sup>x</sup>
    <sup>d13</sup> <sup>v15</sup>
    - 16a. **The date** is the day the file was last changed. The
      workflow's lists show the day it was uploaded ("Date uploaded",
      Rule 1), so one file can carry two different dates. It is red for a
      file changed in the last seven days, black up to 28 days and grey
      after that; nothing on screen explains the colors. <sup>x</sup>
    - 16b. **Away from UTC.** On a site whose time zone is not UTC
      (Settings), the date is one day off for part of the day: a day late
      west of UTC, a day early east of it ⚠ [A32](#a32).
      <sup>[f-a32](#fn-a32)</sup>
    - 16c. **A row's own entries** open with the arrow at its start:
      <sup>x</sup> <sup>v15</sup>
      - "Files To Be Reviewed": "More Information";
      - "Dependent Files", "Attached Files", and "Reviewer Files" in the
        editor's window of a submitted review: "More Information", "Edit"
        and "Delete" (on a published galley's "Dependent Files", "More
        Information" alone, Rule 11);
      - "Reviewer Files" on the reviewer's page: "Edit" and "Delete";
      - the reviewer's "Review Files": no arrow.
    - 16d. **"Search"** stands on each list. It narrows the list to files
      whose name contains the typed text, in capitals or not, and the list
      reads "No Files" when none does. On the reviewer's "Review Files" it
      keeps every file ⚠ [A20](#a20). <sup>x</sup> <sup>d13</sup>
      <sup>v15</sup>
<a id="wizard-panel"></a>
17. **The submission wizard's "Files" panel** {OJS OMP}. On the "Upload
    Files" step the panel is headed "Files", with "Add File" at the top
    right; the journal's upload guidance stands beside it, to its left,
    under the heading "Upload Files" (Settings bullet 4). An empty panel
    reads "Upload any files the editorial team will need to evaluate your
    submission." with an "Upload File" link. "Add File" or the link opens
    the computer's file picker; a file can also be dropped anywhere on the
    panel. A finished file is stored at once, as its own row: its name (a
    link that downloads it), "Edit" and "Remove". It joins as the last row;
    once the page is reloaded, the newest file stands first. <sup>k</sup>
    - 17a. **While a file uploads** its row shows its name, a progress bar
      and "Cancel upload". "Cancel upload" removes the row at once without
      asking. Pressed before the whole file has reached the server, it
      keeps nothing. The button stays until the server answers; pressed
      after the whole file has reached the server and before that answer,
      it keeps the file, back on the panel after a reload
      ⚠ [A25](#a25). The bar does not tell the two apart: on a fast
      connection a 1.9 MiB file is kept by a press made while its bar is
      still empty. Going to another address or pressing "Save for Later"
      mid-upload asks nothing; the reopened draft's panel lacks the file. <sup>k</sup> <sup>d22</sup>
    - 17b. **The upload limit.** A file larger than the install allows is
      refused in its row with "File is too big ({size}MiB). Max filesize:
      {limit}MiB.", for example "File is too big (101MiB). Max filesize:
      100MiB."; "Cancel upload" clears the row. A file of up to the limit
      is stored, unless the server's limit for a whole request is no larger
      than its limit for one file (Settings). There a file at the limit
      uploads, its row ends with "The POST data is too large.", and nothing
      is stored ⚠ [A21](#a21). <sup>k</sup>
    - 17c. **The screen-reader status.** The panel gives screen readers
      an upload's progress as a status, "Uploading {percent}% complete",
      shown nowhere on screen: its text is read in the browser's
      accessibility inspector. There is none until the first upload or
      the first "Cancel upload". From then on it reads "Uploading 100%
      complete" until the page is reloaded ⚠ [A29](#a29):
      - after "Cancel upload" has removed an uploading row;
      - after "Cancel upload" has cleared a file refused for its size
        (Rule 17b), of which nothing was uploaded;
      - after every stored file has been removed and the panel is empty
        again.

      The refusal for size is not in the status: while its row shows,
      the status says nothing. <sup>d22</sup>
18. **Choosing the component in the panel** {OJS OMP}. A new row reads
    "What kind of file is this?" followed by one link per main-work
    component ("Article Text" on a journal; "Book Manuscript" and "Chapter
    Manuscript" on a press) and "Other". Where the journal has only one
    component enabled, the row arrives with that component as a badge and
    asks nothing. Choosing a component saves it
    at once (a spinner shows briefly), and the row shows it as a badge.
    "Other" and the row's "Edit" open a side panel titled "Edit {file
    name}" with every component except the dependent ones as a radio
    button (Fields); "Save" stores the choice. "Save" with no button
    chosen shows "An unexpected error has occurred. Please reload the
    page and try again." ⚠ [A11](#a11). "Remove" asks, in a window titled
    "Remove", "Are you sure you want to remove this file?" with "Yes" and
    "No"; "Yes" removes the file. <sup>k</sup>
    - 18a. **A file without a component** stays on the panel with its
      question and does not stop the submission: it goes through, and
      shows in "Submission Files" with an empty "Type". Only a component
      the journal requires with no file stops "Submit" (Settings bullet
      1; [→ what must be complete to submit](U21-submission-wizard.md#submit-gates)).
      After the submit the files are the "Submission Files" list.
      <sup>k</sup> <sup>d8</sup>
    - 18b. **A "Remove" or a component choice the server refuses.** The
      server refuses a file's "Remove" when the file was already removed
      in another browser tab, or when the Author has signed out in
      another tab. After "Yes" the "Remove" window then stays open, a
      spinner turns beside "No" and never stops, and nothing says that
      the file was not removed or why ⚠ [A28](#a28). "Yes" and "No" stay
      greyed out; the Escape key closes the window and leaves the row on
      the panel. A component link pressed on a file already removed in
      another tab shows its spinner briefly, then the row asks "What kind
      of file is this?" again, with no message [A28](#a28). Where the
      file was removed in another tab, a reload shows the panel without
      it. <sup>d22</sup> <sup>v16</sup>

      Two other steps do say that they were refused. "Save" in the row's
      "Edit" panel shows "An unexpected error has occurred. Please reload
      the page and try again." for a file removed in another tab, and "The form could
      not be submitted. You may have been logged out. Please reload the
      page and try again." once signed out. A file added after the sign-out
      stays a row with that second sentence and "Cancel upload".
      <sup>v16</sup>
    - 18c. **The "Edit {file name}" panel left without "Save"**, by
      "Close", Escape, a click beside it or a reload, closes without a
      question, and the row keeps the component it had. <sup>k</sup>

## Side effects

- **An upload, a revision, an edit, a note.** Each adds its rows to the
  file's "History" (Rule 13a). The submission's Activity Log also gains a
  line naming the file for each upload, revision, edit and delete, and
  none for a note; a revision's line and an edit's give the name the file
  had before, as in "History" (Rule 13a). A revision cancelled with
  "Cancel" leaves the same lines in both (Rule 9). A new file's upload reads
  there "Revision "{file name}" was uploaded for file {number}."
  ⚠ [A22](#a22). That log is *Submission activity log & notes*'.
  <sup>y</sup> <sup>d20</sup> <sup>v8</sup> <sup>v9</sup>
- **A deleted file.** "Removed file." appears; the file's dependent files
  and every copy made from it are deleted with it (Rule 4, [A13](#a13)).
  <sup>g</sup> <sup>y</sup>
  - What a deleted copyedited file does to the Copyediting notice box is
    [→ the Copyediting notices](U32-copyediting-stage.md#notices)'.
    <sup>ab</sup>
- **A file in "Revisions Uploaded"** after "Request Revisions". An
  Author's upload of a new file sends the assigned editors the "Revised
  Version Uploaded" email, moves the round's status to "Revisions have
  been submitted and a decision is needed." and clears the author's
  "Revision required." task ("Revisions to consider in External Review."
  on a press). <sup>y</sup> <sup>v17</sup>
  - The email, the status and the task are told in full in
    [→ Revisions Uploaded](U26-review-stage-and-rounds.md#revisions).
    <sup>ab</sup>
  - An Author's new version of a file already listed there (Rule 8) sends
    no email. The round's status moves as soon as the file is uploaded,
    and the author's task goes once "2. Review Details" is saved.
    "Cancel" puts the old file back but not the status ⚠ [A35](#a35).
    <sup>y</sup> <sup>v17</sup>
  - A Section Editor's or Journal Manager's upload or new version there
    does the same without the email. So does an "Edit" that only renames
    a listed file, the Author's own included [A35](#a35). <sup>y</sup>
    <sup>v17</sup>
- **A note.** "Note posted." and "Note deleted." appear on screen (Rule
  14); nobody is emailed and no task is raised. <sup>v</sup>
- **Nothing else is emailed**: no upload but the Author's new file, no
  edit, delete, note or download sends an email. <sup>y</sup>

## Settings that modify behavior

- **"Components"** <sup>z</sup> (Settings › Workflow › Submission › the "Components"
  tab, the list titled "Article Components", "Monograph Components" on a
  press, "Preprint Components" on a preprint server; *Submission intake
  configuration*). Install default on a journal: "Article Text", "Research
  Instrument", "Research Materials", "Research Results", "Transcripts",
  "Data Analysis", "Data Set", "Source Texts", "Multimedia", "Image",
  "HTML Stylesheet", "Other"; on a press "Appendix", "Bibliography", "Book
  Manuscript", "Chapter Manuscript", "Glossary", "Index", "Preface",
  "Prospectus", "Table", "Figure", "Photo", "Illustration", "Image",
  "HTML Stylesheet", "Other"; a preprint server as a journal, with
  "Preprint Text" first. Each component's form decides, in this feature:
  - its "File Type" boxes: a component marked as dependent files ("Image"
    and "HTML Stylesheet", and "Multimedia" on a journal or preprint
    server, by default) is offered only
    in the "Upload a Dependent File" wizard (Rule 11); one marked neither
    dependent nor supplementary is a main-work component, offered as a
    link in the submission wizard's panel (Rule 18) and shown with a
    highlighted badge in the lists;
  - its "File Metadata": "Document" adds no field to step 2,
    "Supplementary Content" adds the supplementary fields, "Artwork" the
    artwork fields (Fields). By default "Research Instrument" to "Source
    Texts" and "Other" carry "Supplementary Content" on a journal or
    preprint server, "Prospectus" and "Other" on a press; "Image" carries
    "Artwork", and on a press so do "Table", "Figure", "Photo" and
    "Illustration"; the rest carry "Document";
  - "Require with Submissions": the submit gate of
    [→ what must be complete to submit](U21-submission-wizard.md#submit-gates)
    ("Article Text" by default). While a required component has no file,
    "Submit" is greyed and the "Review" step reads "You must upload at
    least one Article Text file." ("…Book Manuscript file." on a press,
    "…Preprint Text file." on a preprint server). With more than one
    missing it reads "You must upload at least one of each of the following
    file types: Article Text, Research Results.";
  - a removed component is no longer offered anywhere.
- **"Present a link to how to ensure all files are anonymized during
  upload"** (Settings › Workflow › Review › "Reviewer Guidance"; *[Review setup & review
  forms](U29-review-setup-and-review-forms.md)*, its Rule 11). Off by
  default. On, step 1 of the upload wizard shows the link "How to ensure
  all files are anonymized" when it is opened on the Submission stage or a
  review stage, never on Copyediting or Production; the link opens the
  instructions of the same name. A preprint server has no such setting.
  <sup>z</sup>
- **"Stage Assignment"** (Settings › Users & Roles › Roles, a role's
  stage boxes; *Roles configuration*). Which stages a role's members reach
  decides which lists they see (Actors preamble;
  [→ stage gate](U24-workflow-screen-and-stage-access.md#stage-gate)).
  <sup>b</sup>
- **"Upload Files" guidance** (Settings › Workflow › Submission › "Author
  Guidance", the "Upload Files" box; *Submission intake configuration*).
  The text shown beside the submission wizard's "Files" panel (on a
  preprint server, beside its galley list). Install
  default: "Provide any files our editorial team may need to evaluate
  your submission. In addition to the main work, you may wish to submit
  data sets, conflict of interest statements, or other supplementary
  files if these will be helpful for our editors." (a preprint server:
  "Upload the preprint you would like to share…"). <sup>z</sup>
- **The journal's submission languages** (Settings › Website › Setup ›
  "Languages"). With one language, "Name
  the file" is one box; with several, one box per language, only the
  submission's own language in view until a box has the focus (Fields).
  <sup>t</sup> <sup>d11</sup> <sup>v2</sup>
- **The largest file an upload accepts** is the server's upload limit, or
  its limit for a whole request where that is smaller; both are server
  settings with no screen (Rule 17b). <sup>z</sup>
- **The site's time zone** ("Site time zone", the "time_zone" line in the
  general section of the installation's configuration file, UTC unless
  changed). On UTC the older file lists show the right date; on any other
  zone it is a day off for part of the day (Rule 16b, [A32](#a32)).
  <sup>[f-a32](#fn-a32)</sup>

## Cross-feature interactions

- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-access)**:
  who opens which stage, and so which lists (Actors). <sup>q</sup>
- **[Submission stage](U25-submission-stage.md#panels)**, **[Review stage
  & rounds](U26-review-stage-and-rounds.md#review-files)**,
  **[Copyediting stage](U32-copyediting-stage.md#draft-files)**,
  **[Production stage](U33-production-stage.md#production-ready-files)**:
  which lists each stage shows, their headings and descriptions, the
  author view, the stage's rules about its lists (the review round's file
  selection and the author's revision gate, the Copyediting window's
  tick boxes, the notices that files change). <sup>q</sup>
  - What a list, its menu and its windows do is told here. <sup>ab</sup>
- **[Submission wizard](U21-submission-wizard.md#steps)**: the "Upload
  Files" step that hosts the "Files" panel {OJS OMP} (a preprint
  server's step holds its galley list instead), and the submit gate on
  required components (Rules 17–18). <sup>q</sup>
- **[Editorial decision recording](U34-editorial-decision-recording.md#select-files)**
  {OJS OMP}: a decision's "Select Files" page copies files onto the next
  stage's list (Rule 15), and the email composer's "Attach Files" lists
  the submission's files ([→ Attach Files](U34-editorial-decision-recording.md#attach-files)).
  A preprint server's decisions have no "Select Files" page, and its
  "Decline Submission" email's "Attach Files" offers "Upload File" and
  "Library Files" only. <sup>q</sup>
- **[Reviewer assignment & management](U27-reviewer-assignment-and-management.md#read-review)**:
  the files a reviewer is given, and the reviewer's own files the editor
  sees in the review's window, with no component (Rules 5, 16). **[Reviewer's
  review](U28-reviewers-review.md#step-3)**: the reviewer's own uploads,
  through this spec's wizard. <sup>q</sup>
- **[Galleys](U46-galleys.md)** {OJS OPS}: the "Galleys" page, whose
  new galleys and "Change File" open this spec's wizard and whose "Edit"
  window holds an HTML or XML galley's "Dependent Files" list (Actors row 9;
  Rules 5, 9a, 11).
  <sup>q</sup> <sup>v4</sup>
- **Submission intake configuration**: the "Components" list and the
  "Upload Files" guidance (Settings). <sup>q</sup>
- **[Review setup & review forms](U29-review-setup-and-review-forms.md)**:
  the anonymizing link's setting (Settings bullet 2). <sup>q</sup>
- **Submission activity log & notes**: the Activity Log lines of Side
  effects. **[Discussions](U37-tasks-and-discussions.md#attach-files)**: files
  attached to discussion messages, which are that feature's; "Attached
  Files" opens this spec's wizard and "More Information" (Rules 5, 13). **Submission &
  Publisher Libraries**: the library files, which are not submission files. <sup>q</sup>

## Canonical scenarios

Scenario 10, and the second submission of scenario 8, run on scratch
journals with throwaway accounts, since each needs a setting away from its
install default, and so do scenarios 5 and 6, with a Journal Manager, an
Author and, in 6, a Copyeditor of their own, and scenario 13, whose
Editor holds an API token; every other scenario runs on the seeded
journal with ready accounts and scratch submissions. The accounts, the
files and the tooling recipe are in the footnote. <sup>s0</sup>

1. **Upload a new file** {OJS OMP}

   Given: Journal Manager, on the Submission stage of a submission whose
   "Submission Files" list holds "article.pdf" and the Word file
   "article.docx", both as "Article Text", with a Section Editor assigned
   to it.

   - **The window**: press "Upload" above "Submission Files": a window
     titled "Upload Submission File" opens on the steps "1. Upload File",
     "2. Review Details" and "3. Confirm", with a "Continue" button and a
     "Cancel" link under them (Rule 5).
   - **Step 1 before a choice**: "If you are uploading a revision of an
     existing file, please indicate which file." opens on "This is not a
     revision of an existing file" and lists "article.pdf" and
     "article.docx"; "Article Component" ("Submission Component" on a press) opens on "Select
     article component" ("Select component") and offers neither "Image"
     nor "HTML Stylesheet"; no upload box shows, and "Continue" is greyed
     out (Fields; Rule 5a; Settings bullet 1).
   - **The upload box**: choose "Research Instrument" ("Prospectus" on a
     press): the box appears with "Upload File" and "Drag and drop a file
     here to begin upload"; attach "notes.md": once it has uploaded, the
     box shows "notes.md" with "Change File", and "Continue" can be
     pressed (Fields; Rule 5a).
   - **"2. Review Details" for a supplementary component**: press
     "Continue": "Name the file (e.g., Manuscript; Table 1)" holds
     "notes.md", and under it stand "Description", "Creator (or owner) of
     file", "Publisher", "Source", "Subject", "Contributor or sponsoring
     agency", "Date" and "Language", the fields of a "Supplementary
     Content" component (Fields; Settings bullet 1).
   - **"3. Confirm"**: press "Continue": the heading "File Added", an "Add
     Another File" button and "Complete" (Rule 5c).
   - **"Add Another File"**: press it: the same window shows "1. Upload
     File" again; choose "Article Text" ("Book Manuscript"), attach
     "article.pdf" and press "Continue": step 2 holds the name box alone;
     replace its text with "Final manuscript", press "Continue", then
     "Complete": the window closes (Rule 5c; Fields; Settings bullet 1).
   - **The list**: "Submission Files" lists "notes.md" with "Research
     Instrument" and "Final manuscript" with "Article Text" in the "Type"
     column, each with a number of its own under "No" and its "Date
     uploaded"; the highest number stands first, so the rows read, from the
     top, "Final manuscript", "notes.md", "article.docx", "article.pdf"
     (Rule 1).
   - **The Journal Manager's row menus**: "More Actions" on
     "article.docx" offers "Edit", "More Information" and "Delete", in
     this order; on "notes.md" it offers the same three (Rule 2; Actors
     rows 3–5).
   - **The assigned Section Editor**: Section Editor: open the same
     submission at the Submission stage: "Upload" stands above
     "Submission Files" and opens "Upload Submission File" with the same
     components and the same files to revise as the Journal Manager's;
     each row's "More Actions" offers "Edit", "More Information" and
     "Delete" (Actors rows 2–5; Rule 5).
   - **Control**: "Submission Files" holds four rows, "article.docx" and
     "article.pdf" among them under the numbers they had: neither upload
     took the place of a file already listed (Rules 1, 8).

2. **Leave the wizard before "Complete"** {OJS OMP}

   Given: Journal Manager, on the Submission stage of a submission whose
   "Submission Files" list holds "article.pdf".

   - **"Close" with only a component chosen**: press "Upload", choose
     "Research Instrument" ("Prospectus" on a press) and press the window's
     header "Close": the browser asks "The data on this form has changed.
     Do you wish to continue without saving?"; press "Cancel": the window
     stays open on step 1 (Rule 6a).
   - **"Close" on step 1 after the upload**: attach "notes.md" and press
     "Close": the same question; press "Cancel": the window stays open on
     step 1; press "Close" again, then "OK": the window closes, and
     "Submission Files" lists "notes.md" with "Research Instrument"
     (Rules 6, 6a).
   - **"Close" on step 2**: press "Upload", choose "Research Instrument",
     attach "profile-image-400.png" and press "Continue"; replace the name
     with "Instrument photo" and press the header "Close": nothing asks,
     the window closes, and the list shows "profile-image-400.png", not
     "Instrument photo", with "Research Instrument" (Rules 6, 6a).
   - **"Close" on step 3**: press "Upload", choose "Research Instrument",
     attach "notes.md" and press "Continue"; replace the name with "Closed
     at step three", press "Continue", then the header "Close" on "3.
     Confirm": nothing asks, and the list shows "Closed at step three"
     (Rules 6, 6a).
   - **"Cancel" after a new upload**: press "Upload", choose "Other",
     attach "article.html" and press the "Cancel" link: nothing asks, and
     "Submission Files" does not list "article.html" (Rule 7).
   - **Control**: the list holds "article.pdf", "notes.md",
     "profile-image-400.png" and "Closed at step three", and no
     "article.html" (Rules 6, 7).

3. **Revise a file** {OJS OMP}

   Given: Journal Manager, on the Submission stage of a submission whose
   "Submission Files" list holds "article.pdf" as "Article Text", uploaded
   by its Author and never renamed, and above it "article.docx".

   - **The file to revise**: press "Upload" and choose "article.pdf" in
     "If you are uploading a revision of an existing file, please indicate
     which file.": "Article Component" shows "Article Text" ("Submission
     Component" and "Book Manuscript" on a press), greyed out, and the
     upload box appears (Fields; Rule 5a).
   - **"Cancel" after a revision**: attach "profile-image-400.png", then
     press the "Cancel" link: nothing asks, the window closes, and the list
     shows "article.pdf" again under its number (Rules 7, 9).
   - **A second pick, then "Cancel"**: press "Upload", choose "article.pdf"
     to revise, attach "profile-image-400.png", press "Change File" in the
     upload box and attach "article.html"; then press "Cancel": the window
     closes, and the list shows "article.pdf" under its number; press the
     name: the PDF first uploaded downloads (Rules 3, 9b).
   - **"History" before the revision**: open "More Actions" › "More
     Information" on "article.pdf" and count the rows that open "A file
     revision", then close the window. The two cancelled revisions left
     rows there
     ([→ Submission activity log & notes' A6](U38-submission-activity-log-and-notes.md#a6)):
     how many, and what they read, is neither a pass nor a fail here
     (Rules 9, 13a).
   - **The revision**: press "Upload" again, choose "article.pdf" to
     revise, attach "notes.md" and press "Continue": the name box holds
     "notes.md"; press "Continue", then "Complete": "Submission Files"
     shows the row with the same number under "No" as before, still below
     "article.docx", "notes.md" under "File Name" and "Article Text" under
     "Type" (Rules 1, 8).
   - **"History"**: open the row's "More Actions" › "More Information":
     the window "Information Center: notes.md" opens on "History". It
     holds one row more than before that opens "A file revision", ending
     "was uploaded for submission {number} by {username}.", and a row "The
     metadata for file "notes.md" was edited by {username}."; below them,
     since the newest stand first, is the first upload ("A file
     "article.pdf" was uploaded for submission {number} by {username}.")
     (Rules 13, 13a).
   - **The earlier version**: press the arrow at the start of the first
     upload's row, then "Download": the PDF first uploaded downloads
     (Rules 8, 13b).
   - **Control**: "Submission Files" holds two rows, "article.docx" and
     one for the revised file, not two for it (Rule 8).

4. **Rename a file and download the list** {OJS OMP}

   Given: Journal Manager, on the Submission stage of a submission whose
   "Submission Files" list holds "article.pdf" and the Word file
   "article.docx", both as "Article Text", and "notes.md" as "Research
   Instrument" ("Prospectus" on a press), and a second submission with
   no file.

   - **The row menu**: open "More Actions" on "article.docx": it offers,
     in this order, "Edit", "More Information" and "Delete"; on "notes.md"
     and on "article.pdf" it offers the same (Rule 2).
   - **"Edit"**: choose it on "article.pdf": a window titled "Edit a file"
     opens with "Name the file (e.g., Manuscript;
     Table 1)" holding "article.pdf", and "Save" and "Cancel" (Rule 10;
     Fields).
   - **"Cancel" with a changed name**: replace "article.pdf" in the box
     with "Renamed draft" and press "Cancel": nothing asks, the window
     closes, and the list shows "article.pdf"; reload the page: the list
     still shows "article.pdf"; choose "Edit" on it again:
     "Edit a file" opens with "article.pdf" in the name box (Rule 10a).
   - **The emptied name**: clear the name box and press "Save": "This
     field is required." shows under the box, and the window stays open
     (Fields).
   - **The rename**: type "Manuscript" in the box and press "Save": the
     window closes, and the list shows "Manuscript" at once (Rule 10).
   - **Supplementary fields in "Edit a file"**: choose "Edit" on
     "notes.md": under the name box stand "Description",
     "Creator (or owner) of file", "Publisher", "Source", "Subject",
     "Contributor or sponsoring agency", "Date" and "Language"; press
     "Save" (Fields; Settings bullet 1).
   - **Download by name**: press "Manuscript" in the list: the file
     downloads, in a new browser tab, as "Manuscript.pdf"; press
     "notes.md": it downloads as "notes.md" (Rule 3).
   - **"Download All Files"**: press it under "Submission Files": one zip
     file downloads, named after the submission's number and the list
     [A12](#a12), holding the list's three files (Rule 3; Actors row 6).
   - **Control**: the second submission's "Submission Files" reads "No
     Items" and shows no "Download All Files" (Rules 1, 3).

5. **Dependent files, and deleting a file** {OJS OMP}

   Given: Journal Manager, on the Submission stage of a submission whose
   "Submission Files" list holds "article.html" and "article.pdf".

   - **The "Dependent Files" list**: choose "Edit" on
     "article.html": "Edit a file" shows a "Dependent Files" list under
     the fields (Rule 11).
   - **"Upload a Dependent File"**: press the list's "Upload File": the
     wizard opens titled "Upload a Dependent File", its component list
     offering only "Multimedia", "Image" and "HTML Stylesheet" ("Image"
     and "HTML Stylesheet" on a press); choose "Image", attach
     "profile-image-400.png", press "Continue", "Continue" and
     "Complete": the "Dependent Files" list shows "profile-image-400.png"
     (Rules 5, 11).
   - **The dependent file's row**: beside the name the row shows today's
     date, written like "December 23, 2026" (on a site whose time zone is
     not UTC it is a day off for part of the day ⚠ [A32](#a32)), and the
     component "Image"; press the arrow at the row's start: it offers "More
     Information", "Edit" and "Delete"; press "Save" in "Edit a file"
     (Rules 16, 16a, 16c).
   - **Not a row of the stage's list**: "Submission Files" still lists
     "article.html" and "article.pdf" alone (Rule 11).
   - **"Delete", then "Cancel"**: open "More Actions" › "Delete" on
     "article.pdf": a window titled "Delete" asks "Are you sure you wish
     to delete this item? This action cannot be undone." with "OK" and
     "Cancel"; press "Cancel": the window closes and the list is as
     before (Rule 4).
   - **"Delete", then "OK"**: do the same on "article.html" and press
     "OK": the message "Removed file." appears, and the list no longer
     shows "article.html" (Rule 4; Actors row 5).
   - **The dependent file with it**: open the submission's Activity Log:
     it reads "A file "profile-image-400.png" was deleted for submission
     {number} by {username}.", and one for "article.html"
     (Rule 11; Side effects).
   - **Control**: "article.pdf" is still listed (Rule 4).

6. **"More Information": history and notes** {OJS OMP}

   Given: Journal Manager, on a submission at Copyediting whose
   "Submission Files" list holds "article.pdf" carrying the note "Check
   figure 2." and whose "Draft Files" list is empty, with a Copyeditor
   assigned to it.

   - **The window**: select "Submission" in the workflow menu and open
     "More Actions" › "More Information" on "article.pdf": a window titled
     "Information Center: article.pdf" opens on "History", the first of
     its two tabs, "History" and "Notes" (Rule 13).
   - **"History"**: a table with the columns "Date", "User" and "Event",
     listing "Posted new note." and the upload row "A file "article.pdf"
     was uploaded for submission {number} by {username}." (Rule 13a).
   - **"Notes"**: select it: "Check figure 2." is listed with its writer's
     name and date; type "Figures checked." in "Add Note" and press "Add
     Note": the message "Note posted." appears, and the list shows the new
     note (Rule 14).
   - **Deleting a note**: press "Delete" on "Figures checked.": "Are you
     sure you wish to delete this note?"; confirm: the message "Note
     deleted." appears and the note is gone; "History" still holds two
     "Posted new note." rows, and the newer one, from adding "Figures
     checked.", heads the table, newest first (Rules 13a, 14; Actors row 4).
   - **A copy on "Draft Files"**: close the window, select "Copyediting",
     press "Upload/Select Files" above "Draft Files", tick "Show files from
     all accessible workflow stages.", tick "article.pdf" under
     "Submission" and press "OK": "Draft Files" lists "article.pdf" as a
     new row with a number of its own (Rules 1, 15).
   - **"Earlier Revision Notes"**: open "More Information" on the copy:
     "History" starts with one upload row naming the Journal Manager;
     "Notes" reads "There are no notes to display.", and "Earlier Revision
     Notes" under it opens "Check figure 2." with no "Delete" (Rules 13a,
     14).
   - **The Copyeditor's note**: Copyeditor: open the submission at
     "Copyediting" and "More Information" on the "Draft Files" copy: the
     window opens on "History" [A3](#a3) [A27](#a27); select "Notes", type "Copyedit
     started." in "Add Note" and press "Add Note": "Note posted." appears,
     and the note is listed with no "Delete" (Actors row 4; Rule 14).
   - **The Journal Manager on that note**: Journal Manager: the copy's
     "Notes" lists "Copyedit started." with "Delete" (Actors row 4).
   - **Control**: on the original "article.pdf" in "Submission Files",
     "Earlier Revision Notes" opens "There are no notes to display.", since
     that file was not copied from another (Rule 14).

7. **The author's lists** {OJS OMP}

   Given: Author, on My Submissions, with their own submission in review,
   its round asking for no revisions, whose "Submission Files" list holds
   "article.pdf", which they uploaded, and "notes.md", which a Section
   Editor uploaded, and a second submission of theirs accepted with
   "Accept Submission" on its review round.

   - **"Submission Files"**: open the submission and select "Submission":
     the list shows both files, with no "Upload" above it (Actors row 2).
   - **The row menu**: "More Actions" on "article.pdf" offers "Edit", and
     neither "More Information" nor "Delete" (Actors rows 3–5); "notes.md"
     offers the same menu [A2](#a2).
   - **Renaming their own file**: choose "Edit" on "article.pdf": the
     "Edit a file" window opens; type "Manuscript" in place of
     "article.pdf" and press "Save": the list shows "Manuscript" (Actors
     row 3; Rule 10).
   - **"Download All Files"**: press it under "Submission Files": one zip
     file downloads, holding both of the list's files (Actors row 6; Rule
     3).
   - **"More Information" on a discussion's file, refused**: on the same
     stage press "Add discussion" under "Pre-Review Discussions" and
     "Upload File" in its "Attached Files": the window "Upload a Discussion
     File" opens; choose "Article Text" ("Book Manuscript" on a press),
     attach "notes.md" and press "Continue", "Continue", then "Complete":
     "Attached Files" lists "notes.md"; press the arrow at the row's start,
     then "More Information": the window holds only "The current role does
     not have access to this operation.", with no "History" and no "Notes",
     although the file is the Author's own; close it, then press "Cancel"
     in the discussion's window (Actors row 4; Rules 5, 16c).
   - **"Revisions Uploaded" before revisions are requested**: select the
     review round in the workflow menu: no "Upload revisions" button
     shows beside the round, and "Upload" stands above "Revisions
     Uploaded" [A7](#a7); press it: the window "Upload Review File" reads
     only "You are not allowed to add and edit these files." with
     "Close", and the list stays "No Items" (Actors row 2; Rule 5).
   - **"Revisions Uploaded" after "Accept Submission"**: open the second
     submission from My Submissions and select its review round in the
     workflow menu: the status beside the round reads "The submission is
     currently in the Copyediting stage.", and no "Upload revisions"
     button shows; press "Upload" above "Revisions Uploaded": the window
     "Upload Review File" opens on the steps "1. Upload File", "2. Review
     Details" and "3. Confirm"; choose "Article Text" in "Article
     Component" ("Book Manuscript" in "Submission Component" on a press),
     attach "notes.md", press "Continue", "Continue", then "Complete": the
     window closes; open the submission again from My Submissions and
     select the review round: "Revisions Uploaded" lists "notes.md"
     (Actors row 2; Rules 5, 5c).
   - **The Journal Manager on the accepted round**: Journal Manager: on
     the second submission's review round, "Revisions Uploaded" lists
     "notes.md" (Actors row 1). <sup>s0</sup>
   - **Control**: Journal Manager: on the first submission "Upload" stands
     above "Submission Files", and each row's "More Actions" offers "More
     Information" and "Delete" (Actors rows 2, 4–5).

8. **Files on a review round** {OJS OMP}

   Given: Section Editor, assigned to a submission in review whose round's
   "Files for Review" list holds "article.pdf", given to a Reviewer who
   has accepted the request on an "Anonymous Reviewer/Anonymous Author"
   review, and, on a scratch journal, a second submission in review, with
   a Section Editor assigned and an Author of its own, whose round holds
   "article.pdf" as well, given to a second Reviewer who has accepted the
   request on an "Open" review.

   - **"Files for Review"**: select the review round in the workflow
     menu: the list shows "article.pdf", with no "Download All Files"
     under it (Actors row 6; Rule 3).
   - **"Files To Be Reviewed" in "Add Reviewer"**: press "Add Reviewer" in
     the "Reviewers" panel, press "Select Reviewer" on a reviewer who is
     not on the round yet, and open "Files To Be Reviewed" in the form that
     appears: the row of "article.pdf" shows, beside the name, a date
     written like "December 23, 2026" and the component "Article Text"
     ("Book Manuscript" on a press); the date is the day "Files for
     Review" gives under "Date uploaded", since nobody has changed the file
     after its upload (on a site whose time zone is not UTC it is a day off
     for part of the day ⚠ [A32](#a32)) (Rules 1, 16, 16a;
     [→ Add Reviewer](U27-reviewer-assignment-and-management.md#search)).
   - **That row's arrow, and "Search"**: press the arrow at the row's
     start: it offers "More Information" alone; press "Search" above the
     list, type "notes" in the box that opens and search: the list reads
     "No Files"; search again for "ARTICLE", in capitals: the list shows
     "article.pdf"; press "Cancel": the window closes and no reviewer is
     added (Rules 16c, 16d).
   - **The Reviewer's "Review Files"**: Reviewer: open the review from the
     reviewer dashboard: on step 1, the "Review Files" row of "article.pdf"
     shows the same date and component beside the name as "Files To Be
     Reviewed" did, and no arrow at its start (Rules 16, 16a, 16c).
   - **The Reviewer's download**: press "article.pdf" in that list: the
     file downloads under a name built from the journal's acronym, the
     words "review-assignment", the submission's number, the component and
     the file's number, not as "article.pdf" (Actors row 7; Rule 3).
   - **The "Open" review**: the second Reviewer: the same press downloads
     the file as "article.pdf" (Actors row 7; Rule 3).
   - **The Reviewer's own file closed on step 1**: the first Reviewer:
     on step 3 of the same review
     ([→ Reviewer's review](U28-reviewers-review.md#step-3)) press
     "Upload File", attach "notes.md" in the window that opens and press
     the window's header "Close": nothing asks and the window closes;
     "Reviewer Files" does not show "notes.md" yet; reload the page: it
     lists "notes.md" (Rules 5, 6, 6b).
   - **An editor's file in "Revisions Uploaded", with no summary of
     changes**: the second submission's Section Editor: on its review
     round press "Upload" above "Revisions Uploaded": the window "Upload
     Review File" opens; choose "Article Text" ("Book Manuscript" on a
     press), attach "notes.md" and press "Continue": step 2 holds the name
     box alone, and nothing asks what changed in the new version; press
     "Continue", then "Complete": "Revisions Uploaded" lists "notes.md"
     with "Article Text" alone in its "Type" cell (Rules 1, 5, 12; Fields).
   - **Revisions requested, and that file revised by the editor**: the same
     Section Editor: record "Request Revisions" with "Revisions will not be
     subject to a new round of peer reviews."
     ([→ Review stage & rounds](U26-review-stage-and-rounds.md#revisions)):
     the status beside the round reads "Revisions have been requested.", and
     the Author's Tasks panel holds "Revision required." ("Revisions to
     consider in External Review." on a press); press "Upload" above
     "Revisions Uploaded", choose "notes.md" to revise, attach
     "article.docx" and press "Continue", "Continue", then "Complete";
     reload the page: "Revisions Uploaded" lists "article.docx" in that
     row, and the status reads "Revisions have been submitted and a decision
     is needed."; Author: reload the page: the task is gone from the Tasks
     panel (Rule 8; Side effects).
   - **The Author's new file, and the one email**: the second submission's
     Section Editor: after their own upload and new version, their mailbox
     holds no "Revised Version Uploaded" email; Author: on the review round
     press "Upload" above "Revisions Uploaded", choose "Article Text" ("Book
     Manuscript"), attach "notes.md" and press "Continue", "Continue", then
     "Complete": that mailbox now holds one (Side effects).
   - **Control**: the Section Editor's press on "article.pdf" in "Files
     for Review" downloads it as "article.pdf" (Rule 3).

9. **The submission wizard's "Files" panel** {OJS OMP}

   Given: Author, on the "Upload Files" step of their own draft
   submission, whose other steps are filled in and whose "Files" panel is
   empty.

   - **The empty panel**: the panel is headed "Files", with "Add File" at
     its top right; beside it, to its left, the journal's guidance stands
     under the heading "Upload Files", opening "Provide any files our
     editorial team may need to evaluate your submission."; the panel
     reads "Upload any files the editorial team will need to evaluate your
     submission." with an "Upload File" link; the browser's accessibility
     inspector shows no upload status on the panel (Rules 17, 17c;
     Settings bullet 4).
   - **"Cancel upload"**: with the browser's upload slowed so the file
     cannot reach the server before the reload (otherwise the press may
     keep it [A25](#a25)), press "Add File" and pick "article.pdf" in the
     computer's file picker: its row shows "article.pdf", a progress bar
     and "Cancel upload"; press it: the row is gone at once, nothing
     asks; reload the page and go back to "Upload Files": the panel is
     still empty (Rule 17a).
   - **A finished file**: press "Upload File" and pick "article.pdf"
     again: once it has uploaded, its row shows the name as a link, "Edit"
     and "Remove", and "What kind of file is this?" followed by "Article
     Text" and "Other" ("Book Manuscript", "Chapter Manuscript" and "Other"
     on a press) (Rules 17, 18).
   - **The screen-reader status**: in the browser's accessibility
     inspector, the panel's status, shown nowhere on screen, reads
     "Uploading 100% complete" (Rule 17c).
   - **"Review" before a component is chosen**: open the wizard's "Review"
     step: it reads "You must upload at least one Article Text file."
     ("…Book Manuscript file." on a press), and "Submit" is greyed out;
     return to "Upload Files" (Settings bullet 1).
   - **A component link**: press "Article Text" ("Book Manuscript"): a
     spinner shows briefly, and the row shows "Article Text" as a badge
     (Rule 18).
   - **"Other"**: add "notes.md" with "Add File" and press "Other" on its
     row: a side panel titled "Edit notes.md" opens with the hint "Choose
     the option that best describes this file." and one radio button per
     component, "Image", "HTML Stylesheet" and, on a journal,
     "Multimedia" not among them; choose "Research Instrument"
     ("Prospectus" on a press) before pressing "Save" ⚠ [A11](#a11)
     (Rule 18; Fields).
   - **The row's "Edit", left without "Save"**: press "Edit" on the row of
     "notes.md": the side panel "Edit notes.md" opens; choose "Research
     Materials" ("Appendix" on a press) and press "Close": nothing asks,
     and the row still shows "Research Instrument" ("Prospectus") (Rule
     18c).
   - **The rows' order**: "notes.md" stands below "article.pdf"; reload the
     page and go back to "Upload Files": "notes.md", the newest, stands
     first (Rule 17).
   - **"Remove"**: add "profile-image-400.png" and press "Remove" on its
     row: a window titled "Remove" asks "Are you sure you want to remove
     this file?" with "Yes" and "No"; press "Yes": the row is gone (Rule
     18).
   - **A file left without a component**: add "article.html" and leave its
     row's question unanswered; submit the submission from the "Review"
     step: it goes through; open it from My Submissions: its "Submission
     Files" list shows "article.pdf" with "Article Text", "notes.md" with
     "Research Instrument" and "article.html" with an empty "Type" (Rules
     18, 18a).
   - **Control**: "profile-image-400.png", removed before the submit, is
     not in "Submission Files" (Rule 18).

10. **A journal's own components and the anonymizing link** {OJS OMP}

    Given: Journal Manager, on a scratch journal whose "Components" list
    has gained "Survey Data" with "Supplementary Content" metadata and lost
    "Transcripts" ("Glossary" on a press), and whose "Present a link to how
    to ensure all files are anonymized during upload" is on, with one
    submission at the Submission stage and a second at Production; and
    Author, on the "Upload Files" step of a draft on a second scratch
    journal, whose "Components" list holds "Article Text" ("Book
    Manuscript" on a press) alone.

    - **Step 1 on the Submission stage**: on the first submission press
      "Upload" above "Submission Files": step 1 shows the link "How to
      ensure all files are anonymized"; "Article Component" ("Submission
      Component" on a press) offers "Survey Data" and no "Transcripts"
      ("Glossary") (Fields; Settings bullets 1–2).
    - **The added component**: choose "Survey Data", attach "notes.md" and
      press "Continue": step 2 shows, under the name box, "Description",
      "Creator (or owner) of file", "Publisher", "Source", "Subject",
      "Contributor or sponsoring agency", "Date" and "Language"; press
      "Continue", then "Complete": "Submission Files" lists "notes.md" with
      "Survey Data" (Rule 1; Fields; Settings bullet 1).
    - **One component, nothing to ask**: Author, on the second journal:
      press "Add File" and pick "article.pdf": once it has uploaded, its row
      shows "Article Text" ("Book Manuscript") as a badge, and no "What kind
      of file is this?" (Rule 18).
    - **Control**: on the second submission, "Upload" above "Production
      Ready Files" opens "Upload a Production Ready File", whose step 1
      shows no "How to ensure all files are anonymized" link and whose
      component list offers no "Transcripts" ("Glossary") (Rule 5;
      Settings bullets 1–2).

App-specific:

11. **No file lists on a preprint server** {OPS}

    Given: Preprint Server Manager, with a submitted preprint whose galley
    "PDF" holds "preprint.pdf", and the preprint's Author.

    - **The workflow**: open the preprint's workflow at "Production": the
      stage shows its "Discussions" and "Participants" panels and no file
      list, no "Upload" and no "Upload/Select Files" [OPS1](#ops1)
      (Purpose).
    - **A new galley's file, cancelled**: open the publication's "Galleys"
      page in the workflow's side menu, press "Add galley", type "Second
      copy" in "Galley Label" and press "Save": the wizard "Upload a File
      Ready for Publication" opens on the steps "1. Upload File", "2. Review
      Details" and "3. Confirm", with "Preprint Component" on "Select
      preprint component"; choose "Preprint Text", attach "preprint.pdf" and
      press "Cancel": nothing asks, the window closes, and the page lists
      "Second copy" without a file: its name fetches none, where the name
      "PDF" downloads "preprint.pdf" (Fields; Rules 5, 7, 7a, 9a).
    - **"Change File", a second pick, then "Cancel"**: choose "Change File"
      in the menu of the galley "PDF": the same wizard opens with an upload
      box and no component or file list (that its heading "Current file"
      names no file is neither a pass nor a fail here [A5](#a5)); attach "replacement.pdf", press
      "Change File" in the upload box and attach "preprint.docx"; then press
      "Cancel": the window closes; press the name "PDF": "preprint.pdf"
      downloads (Rules 9a, 9b).
    - **A discussion's "Attached Files"**: select "Production", press "Add
      discussion" in the "Discussions" panel and "Upload File" in "Attached
      Files": the wizard "Upload a Discussion File" opens on the same three
      steps; choose "Preprint Text" in "Preprint Component", attach
      "preprint.pdf" and press "Continue", "Continue", then "Complete":
      "Attached Files" lists "preprint.pdf" (Purpose; Rule 5).
    - **"More Information"**: press the arrow at that row's start, then
      "More Information": a window titled "Information Center: preprint.pdf"
      opens on "History", the first of its two tabs, "History" and "Notes",
      whose rows include "A file "preprint.pdf" was uploaded for submission
      {number} by {username}." (Rules 13, 13a, 16c).
    - **The Author, refused the same window**: Author: open the preprint
      from My Submissions, select "Discussions" in the side menu, press "Add
      discussion" and attach "preprint.pdf" under "Attached Files" the same
      way; press the arrow at its row's start, then "More Information": the
      window holds only "The current role does not have access to this
      operation.", although the file is the Author's own (Actors row 4).
    - **Control**: the Production stage's "Discussions" and "Participants"
      panels are on screen, so the missing file list is not a page that
      failed to load [OPS1](#ops1) (Purpose).

12. **A file's details edited through the REST API** {OJS OMP}

    Given: Editor, on the Submission stage of a submission whose
    "Submission Files" list holds "article.pdf" as "Article Text".

    - **"History" before the edit**: open "More Actions" › "More
      Information" on "article.pdf": the window opens on "History"; count
      its rows that read "The metadata for file "{file name}" was edited
      by {username}.", then close the window (Rules 13, 13a).
    - **An edit with a `fileStage`**: from that page, send
      `PUT {journal}/api/v1/submissions/{id}/files/{fileId}?stageId=1`
      ({id} the address's `workflowSubmissionId`, {fileId} the file's
      "No", 1 the Submission stage) with the header `X-Csrf-Token` set to
      the page's `pkp.currentUser.csrfToken` and the JSON body
      `{"name": {"en": "API rename"}, "fileStage": 10}` (10 is
      "Production Ready Files"): it answers 200; reload the page:
      "Submission Files" lists the file under "API rename" (Rule 10b).
    - **An edit with an `assocType` and `assocId`**: send it again with
      `{"name": {"en": "API rename 2"}, "assocType": 520, "assocId": 1}`:
      it answers 200; reload: "Submission Files" lists the file under
      "API rename 2" (Rule 10b).
    - **"History" after the edits**: open "More Information" on "API
      rename 2": "History" holds two more "The metadata for file…" rows
      than before, at its top, newest first, one for each edit (Rules
      10b, 13a).
    - **Control**: "Submission Files" holds that one file alone: neither
      edit moved it to another list (Rule 10b).

13. **No file download through the REST API** {OJS OMP}

    Given: Editor, holding an API token, on a scratch journal with a
    submission whose "Submission Files" list holds "article.pdf" as
    "Article Text".

    - **The file's numbers**: open the submission at the Submission stage:
      the address carries its `workflowSubmissionId` ({id} below), and
      "Submission Files" lists "article.pdf" under its "No" ({fileId}
      below) (Rule 1).
    - **The file's details with the token**: from a program, not the
      signed-in browser, send
      `GET {journal}/api/v1/submissions/{id}/files/{fileId}?stageId=1`
      (1 the Submission stage) with the header
      `Authorization: Bearer {token}`, {token} the Editor's API token: it
      answers with the file's details, the name "article.pdf" and a download
      address (`url`) among them (Rule 10c).
    - **The download address with the token**: with the same header send
      `GET {journal}/api/v1/submissions/{id}/files/{fileId}/download?stageId=1`:
      no file comes. In which words and with which status the server answers
      is neither a pass nor a fail here
      ([→ Sections' A10](U17-sections.md#a10)) (Rule 10c).
    - **The same address signed in**: type it in the browser in which the
      Editor is signed in: no file downloads (Rule 10c).
    - **The details' own address with the token alone**: with the same
      header, from the program, send a `GET` to the `url` the details gave:
      the answer is a refusal, and no file comes (Rule 10c).
    - **Control**: in the signed-in browser, press "article.pdf" in
      "Submission Files": the file downloads as "article.pdf" (Rules 3,
      10c).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - {OJS OMP} the Author's new version of a file listed before "Request Revisions" was recorded a second time: no email, the status moved at the upload, the task gone once step 2 is saved (Side effects): a second request within one round is not an ordinary week's action, and the usual answer to it is a new file; scenario 8 reads the same change after a Section Editor's new version
  - {OJS OMP} a revision of a file named in two submission languages, which changes the name in the submission's own language alone (Rule 8): few files are named in both, and fewer of those are revised
  - {OJS OMP} "Description" filled in with two submission languages, its other language's box over the fields under it (Fields): the supplementary fields are optional and mostly left empty
  - {OJS OMP} the refusals that give a message: "Save" in the "Edit" panel for a file removed in another tab and after a sign-out, and a file added after a sign-out (Rule 18b): an author seldom has the draft open in two tabs, or signs out in one of them
  - an edit through the REST API that carries a file, and one that changes the component (Rule 10b): no screen sends either; scenario 12 reads an edit of the name
  - {OJS OMP} a file of exactly the upload limit, stored where the server takes larger requests than files (Rule 17b): a file is hardly ever exactly that large
- **Nothing new to test**:
  - "Cancel" after revising a file its own uploader renamed: the previous file back, its rename kept (Rule 9)
  - the header "Close" after a revision: the new file kept, the earlier version a "Download" in "History" (Rule 9)
  - a file over the upload limit refused in its row with "File is too big ({size}MiB). Max filesize: {limit}MiB." (Rule 17b)
  - a journal with two submission languages: one "Name the file" box per language, the submission's own in view and the other under it while a box has the focus (Fields; Settings bullet 5)
  - {OJS OMP} leaving the page, or pressing "Save for Later", while a file uploads in the "Files" panel, which asks nothing and keeps nothing (Rule 17a): the panel without the file, as after the "Cancel upload" of scenario 9
  - switching to "History" with note text typed and not added: the question first, then an empty box (Rule 14a)
  - the artwork fields of an "Artwork" component, such as "Image" or, on a press, "Figure" (Fields; Settings bullet 1)
  - the step names: "1. Upload File" locked once passed, "2. Review Details" reopened from "3. Confirm" (Rule 5)
  - the "Dependent Files" list in an HTML or XML galley's "Edit" window (Rule 11)
  - the "Dependent Files" list keeping only "More Information" on a galley whose version is published (Rule 11)
  - "Search" on "Dependent Files", "Reviewer Files" and "Attached Files" (Rule 16d): the search scenario 8 runs on "Files To Be Reviewed"
  - the Author deleting their own file on "Revisions Uploaded" (Actors row 5): the "Delete" dialog and "Removed file." scenario 5 reads as the Journal Manager
  - {OJS OMP} the Author's "Upload" above "Revisions Uploaded" on an accepted round once the submission is in Production (Actors row 2): the upload scenario 7 completes while it is in Copyediting, beside another status line
  - {OPS} the Author's "More Information" on a galley's dependent file (Actors row 4): the refusal scenario 11 reads on a discussion's file
  - {OJS} a second pick, then "Cancel", in a galley's "Change File" (Rule 9b): what scenario 3 reads on a list and scenario 11 on a preprint's galley
  - a click on the shaded page beside the upload wizard on step 1 (Rule 6a): the question "Close" raises in scenario 2
  - the browser's leave-page question after a "Close" on step 2 with a name typed, on a list, on a galley's "Change File" {OJS OPS} and on a reviewer's upload {OJS OMP} (Rules 6a, 6b): scenario 2 reads what such a "Close" keeps
  - {OJS OMP} "Edit a file" left with nothing changed, or by "Close" or a click beside it with the name changed and its box left (Rule 10a): the ways out beside the "Cancel" of scenario 4, which keep nothing either
  - {OJS OMP} the "Edit {file name}" panel left by Escape, a click beside it or a reload (Rule 18c): the "Close" of scenario 9
  - a note taller than eight lines, cut short with "Read More" (Rule 14): the notes of *Submission activity log & notes*, scenario 1
  - the colors of the open step's name and of the other two (Rule 5): scenario 1 walks the steps by their names
- **Register carries it**:
  - A1 ("Cancel" on a revision doing nothing for anybody but the uploader, after a rename, on a revision left with "Close", with two submission languages, or on a new version's galley for the version's maker; Rules 7, 9, 9a)
  - A2 (the Author offered "Edit" and "Delete" on a file an editor uploaded, and refused; Actors rows 3, 5; scenario 7 marks it)
  - A3 ("History" keeps showing "Loading" for the assistant roles; Actors row 4; scenario 6 marks it)
  - A4 ("Show events from prior versions" changing nothing, and hidden behind "Search" again after the reload; Rule 13b)
  - A5 (a galley's "Change File" naming no current file; Rule 9a; scenario 11 marks it)
  - A6 (every row's menu button named "More Actions" alone; Rule 2)
  - A7 (the Author's "Upload" above "Revisions Uploaded" offered, then refused, on a round with no "Request Revisions", "Resubmit for Review" or "Accept Submission" decision, and on one followed by a new round, whatever was recorded on it; Actors row 2; scenario 7 marks it)
  - A8 (the revise list naming files by name alone; Fields)
  - A9 (step 1's hidden upload box read by a screen reader, its drop-downs unnamed; Fields)
  - A10 (an empty note, or one of spaces, posted; Rule 14)
  - A11 ("Save" in "Edit {file name}" with no component chosen failing; Rule 18; scenario 9 marks it)
  - A12 (the "Download All Files" zip named with two hyphens; Rule 3; scenario 4 marks it)
  - A13 (deleting a file also deleting its copies on other lists; Rule 4)
  - A14 ("Change File" in step 1 keeping the first upload as a file of its own, and "Cancel" after it removing only the second; Rules 5a, 7)
  - A15 (step 2 reopened from step 3 offering "Complete" and showing "File Added" again; Rule 5b)
  - A16 (a galley's "Change File" closed with "Close" keeping the new file; Rule 9a)
  - A17 (the page's script failing when a second "Download" follows the first within two seconds; Rule 13b)
  - A18 (note text not added dropped when the window closes; Rule 14a)
  - A19 (another stage's files in "Upload/Select Files" refusing their row actions, all but "Notes", and a Site Administrator's "Delete" there taking the original and its copies; Rule 15)
  - A20 (the reviewer's "Review Files" search keeping every file; Rule 16d)
  - A21 (a file of exactly the upload limit failing on a server whose request limit is no larger; Rule 17b)
  - A22 (the Activity Log recording a new file's upload as a "Revision"; Side effects)
  - A24 (one file revised in two windows, by one person or by two: one "Cancel" doing nothing; Rules 9c, 9d)
  - A25 ("Cancel upload" pressed after the whole file has been sent keeping the file; Rule 17a; scenario 9 marks it)
  - A26 ("Upload File" in the upload wizard out of reach of the Tab key; Fields)
  - A27 (a refused "History" tab adding a second alert that reads only "undefined"; Actors row 4; scenario 6 marks it)
  - A28 (a "Remove" or a component choice the server refuses saying nothing, the "Remove" window left open with its spinner; Rule 18b)
  - A29 (the "Files" panel's screen-reader status reading "Uploading 100% complete" after "Cancel upload" and on an emptied panel; Rule 17c)
  - A30 ("Edit a file" left by a click beside it, Escape or a reload with the cursor still in the changed name, which is dropped without asking; Rule 10a)
  - A31 (a space in a file's name saved as a plus sign; Rule 3)
  - A32 (the older file lists' dates a day off on a site whose time zone is not UTC; Rule 16b)
  - A33 (today's date shown for a file saved with no date; Fields)
  - A34 (the "Edit {file name}" panel's own order of components; Fields)
  - A35 (the round's status and the Author's task after a cancelled revision or a rename; Side effects)
  - A36 (the supplementary and artwork fields unnamed for a screen reader; Fields)
  - OJS1 ("Cancel" on a journal's new galley failing on the server; Rule 7a)
  - OPS2 (the Author's alerts and "Loading" on an HTML galley somebody else uploaded, and on every one once posted; Actors row 9)
  - the rows a cancelled revision leaves in "History" and in the Activity Log, a second pick's among them, and the "Download" that opens "404 Not Found" (Rules 9, 9b; Side effects): A6 of *Submission activity log & notes*; scenario 3 marks it
  - {OJS OMP} the file name a revision's and an edit's row gives, the one before, and a revision row's "Download" fetching the replaced version (Rules 10b, 13a, 13b; Side effects): a fault of this version, which the rules record themselves, with no entry here; scenarios 3 and 12 read the rows without either
- **No seed**:
  - a file last changed on a later day than it was uploaded, its two dates read in "Files for Review" and in "Files To Be Reviewed" (Rule 16a)
- **Owned by another feature**:
  - a Production editor's lists: every stage's while not assigned, Copyediting and Production only once assigned (Actors preamble; *Workflow screen & stage access*, and *Stage participants*, whose A8 records the assigned case)
  - the Author's revision upload through "Upload revisions" (Actors row 2; *Review stage & rounds*, scenario 4)
  - the moved status, the cleared "Revision required." task and the "Revised Version Uploaded" email's daily limit after the Author's new file (Side effects; *Review stage & rounds*, scenario 4)
  - the reviewer's own "Upload File", with the upload box at once and no component (Rule 5; *Reviewer's review*, scenario 7)
  - the empty file name in "History" for a reader in another language than the submission's (Rule 13a; *Submission activity log & notes*, its A7)
  - a file name of spaces alone, refused with no message in the window (Fields; *Custom pages & blocks*, its A11)
  - "Upload/Select Files": what the tick boxes mean on each stage and the window's title (Rule 15a; *Copyediting stage*, scenario 5, and *Review stage & rounds*)
  - the Activity Log lines for uploads, revisions, edits and deletes (Side effects; *Submission activity log & notes*)
  - {OJS} a new galley's file taken to "Complete", and "Change File" completed (Actors row 9; Rules 5, 9a; *Galleys*)
  - the arrow's entries on "Reviewer Files" (Rule 16c; *Reviewer's review*, scenario 7, on the reviewer's page, and *Reviewer assignment & management*, scenario 10, in the editor's window) and on "Attached Files" (Rule 16c; *Discussions*, scenario 6)
  - two required components missing, named in one sentence on "Review" (Settings bullet 1; *Submission wizard*, scenario 6)
  - "Stage Assignment" changed on the Roles screen (Settings bullet 3; *Roles configuration*)
  - the "Upload Files" guidance edited (Settings bullet 4; *Submission intake configuration*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-30), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | Upload wizard: "Cancel" on a revision of a renamed file does nothing, and the upload replaces the file | 🐞 | medium | — |
| [A2](#a2) | An author is offered "Edit" on a file somebody else uploaded, and the window only refuses them | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | A Copyeditor, Layout Editor or Proofreader opening a file's "More Information" gets two alerts and a "History" tab stuck on "Loading" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A4](#a4) | A file's "History" tab: ticking "Show events from prior versions" reloads the same rows | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A5](#a5) | A galley's "Change File" shows the heading "Current file" with no file name under it | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A7](#a7) | An Author's "Upload" above "Revisions Uploaded" is refused until revisions are requested or the submission is accepted | 🐞 | low | issues (claude), 2026-11-16 — re-verified |
| [A9](#a9) | In the upload window, a screen reader reads the hidden "Upload File" box before a component is chosen | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A10](#a10) | "Add Note" with an empty box posts a note with no text, on a file's "Notes" and in "Activity Log & Notes" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A11](#a11) | Submission wizard: "Save" in a file's "Edit" panel with no component chosen shows "An unexpected error has occurred" | 🐞 | low · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A12](#a12) | "Download All Files" names its zip with two hyphens after the submission's number | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A14](#a14) | Upload wizard: "Change File" on step 1 uploads the second file but keeps the first, and the list shows both | 🐞 | medium | issues (claude), 2026-11-30 — re-verified |
| [A15](#a15) | Upload wizard: a reopened "2. Review Details" keeps the "Complete" button, which shows "File Added" again instead of closing | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A19](#a19) | In "Upload/Select Files", another stage's files refuse "More Information", "Edit", "Delete" and their download | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A20](#a20) | Reviewer's "Review Files" list: "Search" keeps every file listed, whatever text is typed | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A21](#a21) | A file at the upload limit passes the size check, uploads, then fails on the server instead of being refused | 🐞 | medium · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A24](#a24) | One file revised in two windows: one of the two "Cancel"s does nothing, and its window stays open with no message | 🐞 | low | — |
| [A25](#a25) | "Cancel upload" in the submission wizard, pressed once the file has been sent, keeps the file | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A26](#a26) | "Upload File" in the upload wizard cannot be reached with the keyboard, so no file can be chosen without a mouse | 🐞 | high | — |
| [A27](#a27) | A refused "History" tab in a file's "More Information" shows a second alert that reads only "undefined" | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A28](#a28) | Submission wizard: a file "Remove" the server refuses leaves the window spinning with no message | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A29](#a29) | Submission wizard: screen readers are told "Uploading 100% complete" after an upload is cancelled | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A31](#a31) | A file whose name has a space is saved with a plus sign in its place: "Figure renamed.pdf" as "Figure+renamed.pdf" | 🐞 | user-visible | — |
| [A32](#a32) | On a site whose time zone is not UTC, the older file lists show a file's date one day off for part of the day | 🐞 | user-visible | — |
| [A33](#a33) | "Edit a file" shows today's date for a file saved with no date | 🐞 | minor | — |
| [A36](#a36) | The supplementary and artwork fields of a file have no name for a screen reader | 🐞 | minor | — |
| [OJS1](#ojs1) | A journal editor's "Cancel" on a new galley's upload fails, and the galley goes out with a missing file | 🐞 | high · crash: server | — |
| [OPS2](#ops2) | A preprint's Author gets two alerts and a "Dependent Files" stuck on "Loading" on an HTML galley somebody else uploaded | 🐞 | minor | — |
| [A6](#a6) | Every file row's menu button is named "More Actions" alone, so a screen reader cannot tell the rows apart | ❓ | minor | — |
| [A8](#a8) | The revise list names files only, so two files with the same name read the same | ❓ | minor | — |
| [A13](#a13) | Deleting a file also deletes every copy made from it on other lists | ❓ | user-visible | — |
| [A16](#a16) | Closing a galley's "Change File" with "Close" replaces the galley's file without asking | ❓ | user-visible | — |
| [A17](#a17) | A second "Download" pressed within two seconds of the first makes the page's script fail | ❓ | minor · crash: script | — |
| [A18](#a18) | Note text not added is lost without a question when the window closes | ❓ | minor | — |
| [A22](#a22) | The Activity Log records a new file's upload as a "Revision" | ❓ | minor | — |
| [A30](#a30) | "Edit a file" left with the cursor still in the changed name, other than by "Close", drops the name without asking | ❓ | minor | — |
| [A34](#a34) | The "Edit {file name}" panel lists the components in the order they were created, not in the "Components" tab's | ❓ | minor | — |
| [A35](#a35) | A round reads "Revisions have been submitted…" after a cancelled revision, or after an editor only renames a file | ❓ | minor | — |
| [OPS1](#ops1) | A preprint server has no workflow file lists; its files are its galleys' and its discussions' files | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — Upload wizard: "Cancel" on a revision of a renamed file does nothing, and the upload replaces the file** · 🐞 · medium.
An editor renames an author's file, uploads a revision of it in the
upload wizard, then presses "Cancel", expecting the file as it was. The
window stays open with no message. A second "Cancel" closes it, and the
file is now the cancelled upload: the list shows the upload's file name,
and everyone who opens the file from then on gets the cancelled upload.
Nothing says that the original was not put back.

It happens when the person cancelling is not the file's uploader and one
of these holds:
- the file's name was changed after its upload, by anyone;
- the file is a revision that its uploader left with the window's "Close"
  before saving "2. Review Details";
- submissions are taken in two languages, and the file's own "2. Review
  Details" was saved in the upload wizard, with nothing renamed;
- {OJS OPS} the file is a galley's that "Create New Version" copied into a
  new version, and the person cancelling made that version, with nothing
  renamed. The earlier version keeps its file.

It holds for every list whose files the wizard revises and for a galley's
"Change File". The person who uploaded the file is not affected: their
"Cancel" puts it back, renamed or not. A file its author added in the
submission wizard has to be renamed first, in two languages too.
Basis: probe, 2026-12-30. <sup>[f-a1](#fn-a1)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 widens the reach: `PKPManageFileApiHandler::cancelFileUpload()` refuses, with nothing renamed, a revision its uploader left with "Close" at step 1 or 2 (OJS and OMP lists, OJS and OPS galleys), and, where submissions are taken in two languages, every file whose step 2 was saved, on the OJS and OMP lists and on an OJS galley, where the report's Summary has an OPS galley alone; and, with nothing renamed and in one language, on a galley copied by "Create New Version" (OJS, OPS) it refuses the person who made the version, on a file somebody else had uploaded; `findMatchedLogEntry()` is the cause of all three, as the report has it (2026-12-30)

<a id="a2"></a>
**A2 — An author is offered "Edit" on a file somebody else uploaded, and the window only refuses them** · 🐞 · low.
On "Submission Files" (Submission stage) and "Revisions Uploaded"
(Review stage) an author's "More Actions" menu offers "Edit" on every
file. On a file they uploaded themselves the "Edit a file" window opens
and saves. On a file somebody else uploaded, an editor for example, the
window shows only "The current role does not have access to this
operation." and "Close".

"Delete" on "Revisions Uploaded" is the same fault and the proposed fix
covers it: it is offered on every file, and on somebody else's file the
answer is "An unexpected error has occurred. Please reload the page and
try again."

Nothing is lost: the author was never meant to change that file. A
preprint server has no such lists.

While a round asks for revisions the refusal on somebody else's
"Revisions Uploaded" file has a cause of its own, with its own issue
report: the code has a rule that would let the author change every
revision file of such a round, and a typo keeps it from applying;
whether authors should have that right is the team's open
question.
Basis: probe, 2026-12-30. <sup>[f-a2](#fn-a2)</sup>

<a id="a3"></a>
**A3 — A Copyeditor, Layout Editor or Proofreader opening a file's "More Information" gets two alerts and a "History" tab stuck on "Loading"** · 🐞 · low.
A Copyeditor, Layout Editor, Proofreader or other assistant role
assigned to a stage is offered "More Information" on that stage's files,
and the window opens on its "History" tab. For them the tab never loads.
The browser shows the alert "The current role does not have access to
this operation.", then a second alert that says only "undefined", and
the tab keeps showing "Loading".

"More Information" is where a file's notes are read and written, so an
assistant who uses notes meets the two alerts on every opening, and again
on each return to the "History" tab. The "Notes" tab works once both are
dismissed. The file's history, and the
download of an earlier upload it offers, stay out of their reach.

Until a change in 2014 the code let assistants load this tab; the
change closed the submission's activity log to them and took the file's
history with it. The report recommends loading the tab for them again.
A preprint server is not listed because its default roles include no
assistant that can be assigned to a preprint.
Basis: probe, 2026-12-30. <sup>[f-a3](#fn-a3)</sup>

<a id="a4"></a>
**A4 — A file's "History" tab: ticking "Show events from prior versions" reloads the same rows** · 🐞 · low.
The "History" tab of a file's "More Information" offers editors, behind
its "Search" button, the box "Show events from prior versions". Ticking
it reloads the tab with the same rows as before: the file's own events
only.

The box used to add the events of the files this one was copied from
in earlier stages, which is what "prior versions" means here. It has
done nothing since the submission files refactor of 2020.

The fault shows on every file that is a copy of an earlier one, and
that is how a file reaches review, copyediting and production. A
preprint server copies no files, so there is nothing for the box to
bring.

After the reload the box is hidden behind "Search" again, still ticked,
so nothing on the tab shows that it is ticked. The filter lists of the
Roles list fold away the same way ([→ Roles configuration's
A9](U54-roles-configuration.md#a9)); fixing that one leaves this tab as
it is.
Basis: probe, 2026-12-30. <sup>[f-a4](#fn-a4)</sup>

<a id="a5"></a>
**A5 — A galley's "Change File" shows the heading "Current file" with no file name under it** · 🐞 · low.
On a journal or preprint server, "Change File" on a galley opens the
upload wizard with the heading "Current file", which promises the name
of the file about to be replaced. Nothing stands under it, so the editor
cannot see there which file they are about to replace.

When the editor then picks the replacement, its name appears in the
upload box directly below the heading. "Current file" now seems to name
the new file, and the file being replaced is named nowhere in the
window.

A press has no galleys, and
"Change File" on a publication format's file does not show the heading.
The fix is a few lines in pkp-lib.
Basis: probe, 2026-12-30. <sup>[f-a5](#fn-a5)</sup>

<a id="a6"></a>
**A6 — File rows' menu buttons carry no file name** · ❓ · minor.
Every row of a workflow file list ends in a "More Actions" button whose
name, read by a screen reader or used by keyboard users to jump between
controls, is "More Actions" alone. On a list of several files the buttons
cannot be told apart except by their position.
Question: should the button's name include the file name ("More Actions
for article.pdf")? Lean: yes; the file name cell is already the row's
heading, so the fix is cheap.
Basis: probe, 2026-12-30. <sup>[f-a6](#fn-a6)</sup>

<a id="a7"></a>
**A7 — An Author's "Upload" above "Revisions Uploaded" is refused until revisions are requested or the submission is accepted** · 🐞 · low.
Above "Revisions Uploaded" on a review round, the Author sees "Upload"
whether or not an editor has requested revisions. Until an editor
records "Request Revisions", "Resubmit for Review" or "Accept
Submission" on the latest round, pressing it opens "Upload Review File" reading only "You are
not allowed to add and edit these files." with "Close". The "Upload
revisions" button beside the round shows only once revisions are
requested. The refusal does not say that uploading opens then.
The refused "Upload" shows on a round still waiting for a decision,
which is the usual state of a round, on a declined round, and on a
round an editor has followed with a new one. On an accepted round
"Upload" works: the server lets the Author add a revised file after an
acceptance, as after a revisions request. This report proposes hiding
the button where it would be refused; the team has to choose between
that and allowing the upload.
Basis: probe, 2026-12-30. <sup>[f-a7](#fn-a7)</sup>

<a id="a8"></a>
**A8 — The revise list shows file names only** · ❓ · minor.
Step 1's list "If you are uploading a revision of an existing file,
please indicate which file." shows each file by its name alone, with no
number or component. Two files both named "article.pdf" read the same,
so the uploader cannot tell which one the revision will replace.
Question: should each entry carry the file's number or component beside
its name? Lean: yes; the list's "No" column already numbers every file.
Basis: probe, 2026-12-30. <sup>[f-a8](#fn-a8)</sup>

<a id="a9"></a>
**A9 — In the upload window, a screen reader reads the hidden "Upload File" box before a component is chosen** · 🐞 · low.
Step 1 of the upload window shows no upload box until the file's
component ("Article Text" and the like) or a file to revise is chosen
in the drop-downs above it. The box is only moved off screen, so a
screen reader reads it all the same: "Drag and drop a file here to
begin upload", a button "Upload File" and a button "Choose File".

A screen reader user who presses that "Upload File" gets the file
picker, and the chosen file is uploaded and refused. The window shows
"Errors occurred processing this form" and "Missing or invalid
component!" for six seconds and is otherwise as before. The refused
file is discarded.

The step's two drop-downs (the revise list and the component list) have
no name for a screen reader either, because their labels are not tied to
them: moving with Tab, a screen reader user hears only each one's
current choice. That is a cause of its own, with its own issue report.
Basis: probe, 2026-12-30. <sup>[f-a9](#fn-a9)</sup>

<a id="a10"></a>
**A10 — "Add Note" with an empty box posts a note with no text, on a file's "Notes" and in "Activity Log & Notes"** · 🐞 · low.
Pressing "Add Note" with the box empty posts a note with no text. It
happens in a file's "More Information" › "Notes" and in the
submission's "Activity Log & Notes" › "Notes". The message "Note
posted." appears, the list gains a note that shows only its writer, its
date and "Delete", and "History" gains "Posted new note.". An empty note
is expected to be refused.

A box holding only spaces posts such a note too.

The empty note stays in the list until an editor deletes it. The
"History" line stays whatever happens.

Only the editorial team sees either: neither window shows its notes to an
author or a reviewer, and adding a note sends no email. On a preprint
server a galley has no "More Information", but a file under its
"Dependent Files" has, and the empty note posts there too.
Basis: probe, 2026-12-30. <sup>[f-a10](#fn-a10)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 corrects the Summary's last sentence: on a preprint server the fault shows in a file's "Notes" too, through "More Information" on a file under an HTML galley's "Dependent Files"; and a box of spaces alone posts an empty note on the three apps (`NewNoteForm` has no check on the text, as the report has it) (2026-12-30)

<a id="a11"></a>
**A11 — Submission wizard: "Save" in a file's "Edit" panel with no component chosen shows "An unexpected error has occurred"** · 🐞 · low · crash: server.
The app fails on the server when an author, in the submission wizard's
"Upload Files" step, presses "Other" on a file's row and then "Save" in
the "Edit {file name}" panel without choosing a component. The notice
"An unexpected error has occurred. Please reload the page and try
again." appears, the panel stays open and nothing is saved. The author
expects a message asking for a component, or no save until one is
chosen.

The file stays in the list without a component, and reloading the page,
as the notice advises, changes nothing.

Every file an author adds on "Upload Files" starts without a component,
unless the journal or press has only one component enabled, which is
then filled in. A preprint server has no such panel.
Basis: probe, 2026-12-30. <sup>[f-a11](#fn-a11)</sup>

<a id="a12"></a>
**A12 — "Download All Files" names its zip with two hyphens after the submission's number** · 🐞 · low.
"Download All Files" under a file list names its zip after the
submission's number and the list, with two hyphens between them:
"12--submission-files.zip", "12--production-ready-files.zip".

The zip itself is right: it downloads and holds the list's files.

It happens under both lists that have the button, "Submission Files"
and "Production Ready Files", in every interface language whose list
title opens with a capital Latin letter. In a language written in
other letters the name has one hyphen, but the title's words run
together and keep their own letters ("12-файлыматериала.zip" in
Russian). A preprint server has neither list, so it has no such
button.
Basis: probe, 2026-12-30. <sup>[f-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — Deleting a file also deletes its copies on other lists** · ❓ · user-visible.
A file copied onto another list through "Upload/Select Files" is a row
of its own there, with its own number. Deleting the original also
removes every such copy: deleting a "Submission Files" file empties its
copy from "Draft Files", although the dialog ("Are you sure you wish to
delete this item? This action cannot be undone.") speaks of one item.
The Activity Log records only the original's deletion. *Copyediting
stage* saw the same from "Copyedited Files" ([→ its
A8](U32-copyediting-stage.md#a8)).
Question: is a copy meant to share its source's fate? Lean: no, a
defect; the dialog promises one deletion and the copy's row shows
nothing of the link.
Basis: probe, 2026-12-30. <sup>[f-a13](#fn-a13)</sup>

<a id="a14"></a>
**A14 — Upload wizard: "Change File" on step 1 uploads the second file but keeps the first, and the list shows both** · 🐞 · medium.
In step 1 of the upload wizard, a person uploads a new file, then
presses "Change File" and picks another, expecting the second to replace
the first. The second is uploaded, but the first stays: after "Complete"
the list holds both. The first is listed under the file name it was
uploaded with and the component chosen in step 1 (none on a reviewer's
file). "Cancel" after the swap closes the window and removes only the
second file; the first stays listed, with no message. The wizard does
ask the server to remove the first file, but the server refuses it for
every role, and no message shows.

The first file sits on the list as a file of the submission until
someone deletes it there. On "Submission Files" that is in front of the
editors; an author's leftover on "Revisions Uploaded" is among the
revised files the editors read. A reviewer's leftover on step 3's
"Reviewer Files" is listed among the reviewer's files in the editor's
window of that review.

Only a new file is affected. When the upload revises an existing file,
no second row appears. On a journal or preprint server the wizard also
uploads a new galley's file, and there the first file stays stored but no
screen shows it.

Basis: probe, 2026-12-30. <sup>[f-a14](#fn-a14)</sup>

<a id="a15"></a>
**A15 — Upload wizard: a reopened "2. Review Details" keeps the "Complete" button, which shows "File Added" again instead of closing** · 🐞 · low.
In the upload wizard, pressing "2. Review Details" on "3. Confirm" opens
step 2 again, and the button under it still reads "Complete" where it
should read "Continue". Pressing it does what "Continue" does: it saves
the details and shows "3. Confirm" with "File Added" again. The window
stays open until "Complete" is pressed there a second time.

The wrong label is the whole fault. The upload itself is not affected.
Basis: probe, 2026-12-30. <sup>[f-a15](#fn-a15)</sup>

<a id="a16"></a>
**A16 — Closing a galley's "Change File" replaces the file without asking** · ❓ · user-visible.
On a journal or preprint server, a galley's "Change File" stores the new
file as soon as it is uploaded. Closing the window then with its header
"Close", before "Continue" or "Complete", leaves the galley serving the
new file: nothing asks and nothing says so. "Cancel" at the same point
puts the previous file back (Rule 9a), and the file lists' wizard at least asks on
step 1 (Rule 6).
Question: should a galley's "Change File" closed before "Complete" keep
the old file, or ask? Lean: ask; a galley is what readers download.
Basis: probe, 2026-12-30. <sup>[f-a16](#fn-a16)</sup>

<a id="a17"></a>
**A17 — A second "Download" pressed within two seconds of the first makes the page's script fail** · ❓ · minor · crash: script.
About two seconds after a "Download" in a file's "History", the tab draws
its rows again. A second "Download" pressed before that makes the page's
own script fail. Both files are saved, and nothing shows on screen. In the
reviewer's "Review Files" {OJS OMP} a second file pressed right after the
first does the same. Two downloads five seconds apart never did it, and
closing the window plays no part.
Question: is this a defect to fix? Lean: yes, minor.
Basis: probe, 2026-12-30. <sup>[f-a17](#fn-a17)</sup>

<a id="a18"></a>
**A18 — Note text not added is lost without a question** · ❓ · minor.
Text typed in "More Information" › "Notes" and not added disappears when
the window is closed, with "Close" or a click beside it, and nothing
asks. The browser's leave-page question then comes up at the next move off
the page, although the window that held the text is gone. Switching to "History" instead does
ask first (Rule 14a).
Question: should closing the window with unsaved note text ask, as the
tab switch does? Lean: yes, and the stray leave-page question should go.
Basis: probe, 2026-12-30. <sup>[f-a18](#fn-a18)</sup>

<a id="a19"></a>
**A19 — In "Upload/Select Files", another stage's files refuse "More Information", "Edit", "Delete" and their download** · 🐞 · medium.
In the "Upload/Select Files" window, with "Show files from all
accessible workflow stages." ticked, an editor is refused on a file listed
under another stage:
- "More Information" raises two alerts, and its "History" tab stays on
  "Loading". Its "Notes" tab works, and a note added there stands on the
  file in its own stage's list;
- "Edit" opens a window holding only the refusal;
- "Delete" asks its question, an alert refuses it and nothing is deleted.
  The question stays, "OK" and "Cancel" greyed out, until Escape is
  pressed;
- the file's name replaces the whole page with a line of raw text instead
  of downloading the file.

The refusal reads "The current role does not have access to this
operation."; a Section Editor reads "The current user is not authorized to
access the specified submission file." instead. The same actions work on
the files of the window's own stage, and they worked on every row until a
2020 change.

"More Information" and the file's name should plainly work on such a
row. Whether "Edit" and "Delete" should work there or should not be
offered is the team's choice: with the proposed fix, "Delete" in this
window removes the earlier stage's original and every copy made from it.

Ticking the files and copying them with "OK" works. A site administrator
is not refused, and their "Delete" in the Copyediting stage's window
already does this: with only the usual question, a file of the Submission
stage goes from "Submission Files" together with every copy made from it.
Basis: probe, 2026-12-30. <sup>[f-a19](#fn-a19)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 (OJS, OMP) corrects "refused every action": the "Notes" tab of "More Information" works on another stage's file; a Section Editor is refused with "The current user is not authorized to access the specified submission file.", where the report quotes one sentence for everybody; a Site Administrator's "Delete" there already removes the original and its copies; and the "Copyedited Files" and "Files for Review" windows, read in the code there, were driven with the same result (2026-12-30)

<a id="a20"></a>
**A20 — Reviewer's "Review Files" list: "Search" keeps every file listed, whatever text is typed** · 🐞 · low.
The reviewer's "Review Files" list has the same "Search" control as
the other older file lists. On the reviewer's list alone the search
does not filter: every file stays listed, even when the typed text is
in no file's name.

The same search works on the other lists of this kind: "Files To Be
Reviewed" in the editor's "Add Reviewer" window and in the "Edit"
window of a reviewer's row, a file's "Dependent Files", a discussion's
"Attached Files", and "Reviewer Files", on the reviewer's page and in the
editor's window of a submitted review. Only the reviewer's "Review Files"
never passes the typed text on to the shared
search, which is why the fix is one line.

The search has never worked on this list. A preprint server has no
review.
Basis: probe, 2026-12-30. <sup>[f-a20](#fn-a20)</sup>

<a id="a21"></a>
**A21 — A file at the upload limit passes the check, then fails on the server** · 🐞 · medium · crash: server.
In the submission wizard's "Files" panel a file larger than the stated
limit is refused at once in its row. On a server whose request limit is
no larger than its per-file limit, a file within a few hundred bytes of
the limit, up to exactly the limit (every file between the two when the
request limit is lower), passes that check, uploads to 100% and is then
refused: the limit the check uses ignores the request limit and the
bytes the request adds, and the refusal is a server error, "The POST data
is too large.", in its row. Nothing is stored. It should be refused at
once like a larger file, or stored.

In the website settings' "Logo" box a picture at the limit fails too, but
says less: a red mark with no words, the picture's preview still in the
box, and "Please correct one error." at the foot of the form.
Basis: probe, 2026-12-30. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — The Activity Log records a new file as a "Revision"** · ❓ · minor.
A new file's upload shows in the submission's Activity Log as "Revision
"{file name}" was uploaded for file {number}.", while the file's own
"History" reads "A file "{file name}" was uploaded…". A reader of the
log cannot tell a first upload from a revision.
Question: should the log word a first upload as an upload? Lean: yes;
the file's "History" already does.
Basis: probe, 2026-12-30. <sup>[f-a22](#fn-a22)</sup>

<a id="a24"></a>
**A24 — One file revised in two windows: one of the two "Cancel"s does nothing, and its window stays open with no message** · 🐞 · low.
The same person opens the upload wizard on the same file in two browser
windows. Window A uploads a revision; window B then uploads another
revision of the same file. They expect each "Cancel" to close its window
and, once both are cancelled, the file to be as it was before either
opened.

With window B cancelled first, that is what happens. With window A
cancelled first, window A closes and the file is back; window B's
"Cancel" then does nothing and shows no message, and window B stays open.
Pressed again, "Cancel" closes it. The file stays as it was before either
window opened, so nothing is lost.

When two people have the file open, one in each window, window B's
"Cancel" does nothing in either order: the file it would put back is the
other person's unfinished revision. Once both have cancelled, the file is
as it was before; if only the second person cancels, their upload stays as
the file.

On a file renamed since somebody else uploaded it ([A1](#a1)), one
person's two "Cancel"s never put the original back, in either order:
window B's closes and removes its upload, window A's does nothing, and the
file stays as window A's upload.
Basis: probe, 2026-12-30. <sup>[f-a24](#fn-a24)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 (OJS, OMP) adds two cases to the report's 3.5 part: with two people, the second uploader's "Cancel" is refused in both orders, and their upload stays as the file when they alone cancel; and on a file renamed since somebody else uploaded it window B's "Cancel" does close and removes its own upload, the file ending as window A's; both rest on `PKPManageFileApiHandler::cancelFileUpload()` and its `findMatchedLogEntry()` (2026-12-30)

<a id="a25"></a>
**A25 — "Cancel upload" in the submission wizard, pressed once the file has been sent, keeps the file** · 🐞 · low.
In the submission wizard's "Files" panel, "Cancel upload" removes a
file's row at once, without a question, and the Author expects the
file to be dropped. Pressed after the whole file has been sent but
before the server's answer, only the row goes: the file is stored.

Nothing says so. The "Review" step does not list the file, and when
the author submits, the editor finds it among the submission's files.
The author sees it on the panel, with "Edit" and "Remove", only after
a reload.
Basis: probe, 2026-12-30. <sup>[f-a25](#fn-a25)</sup>

<a id="a26"></a>
**A26 — "Upload File" in the upload wizard cannot be reached with the keyboard** · 🐞 · high.
On step 1 of the upload wizard, once a component is chosen, Tab goes
from the component list straight to "Cancel", and no number of Tab or
Shift+Tab presses ever stops on "Upload File" or on the box "Drag and
drop a file here to begin upload". Tab is expected to stop on "Upload
File", and Enter there to open the computer's file picker.

Without a mouse no file can be chosen: an author cannot upload a
revision, and an editor cannot upload a production-ready file or a
galley's file; on a preprint server a moderator cannot add a galley's
file. The submission wizard's "Add File" is not affected: Tab reaches
it and Enter opens the picker (Rule 17). The full entry, with the
import page that has the same box and the same fault, is [→ Import &
export's A6](U63-import-export.md#a6).
Basis: probe, 2026-12-30. <sup>[f-a26](#fn-a26)</sup>

<a id="a27"></a>
**A27 — A refused "History" tab in a file's "More Information" shows a second alert that reads only "undefined"** · 🐞 · low.
When the app refuses the "History" tab of a file's "More Information"
to the person who opened the window, the browser shows the alert "The
current role does not have access to this operation.", and then a
second alert that says only "undefined". The first alert reports the
refusal; the second tells nothing and has to be dismissed as well.

It follows every such refusal, whatever the refusal's own cause: an
assistant role's (a Copyeditor's) "History" tab, on each return to it
too; "More Information" on another stage's file in "Upload/Select Files",
where a Section Editor's first alert reads "The current user is not
authorized to access the specified submission file."; and, on a preprint
server, the "Dependent Files" an Author is refused ([OPS2](#ops2)).
Basis: probe, 2026-12-30. <sup>[f-a27](#fn-a27)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 widens the reach: the first alert's words differ for a Section Editor on another stage's file ("The current user is not authorized to access the specified submission file."), and the second alert also follows the refused "Dependent Files" of a preprint's Author on a galley somebody else uploaded, so OPS is affected, which the report's Affects leaves out; the Cause, `UrlInDivHandler.handleLoadedContent_`, is not touched (2026-12-30)

<a id="a28"></a>
**A28 — Submission wizard: a file "Remove" the server refuses leaves the window spinning with no message** · 🐞 · low.
In the submission wizard's "Files" panel, an author presses "Remove"
and then "Yes" on a file the server refuses to remove: one already
removed in another tab of the same browser, or any file once the author
has been signed out. The "Remove" window stays open with a spinner
beside "No" that never stops, and the file stays listed. Nothing says
that the file was not removed, or why. "Yes" and "No" stay greyed out,
so only the keyboard's Escape closes the window.

Choosing the file's type under "What kind of file is this?" on such a
row ("Article Text", or "Book Manuscript" on a press) fails the same
way: the choice is not saved, the row asks "What kind of file is
this?" again, and no message appears.
Basis: probe, 2026-12-30. <sup>[f-a28](#fn-a28)</sup>

<a id="a29"></a>
**A29 — Submission wizard: screen readers are told "Uploading 100% complete" after an upload is cancelled** · 🐞 · low.
The submission wizard's "Files" panel gives screen readers an upload's
progress as a status message, "Uploading {percent}% complete". When an
author presses "Cancel upload", the status changes to "Uploading 100%
complete", though nothing was stored. An empty status, or one saying
that the upload was cancelled, is expected. This happens both for a
file still on its way and for a file refused for its size.

The text then stays until the page is reloaded. It is still there
after the author removes the files, and the panel is empty again. A
screen reader user who cancels an upload is told that it completed.
Basis: probe, 2026-12-30. <sup>[f-a29](#fn-a29)</sup>

<a id="a30"></a>
**A30 — "Edit a file" left with the cursor still in the changed name, other than by "Close", drops the name without asking** · ❓ · minor.
On a workflow file list {OJS OMP} a person chooses "Edit", changes the
file's name and, with the cursor still in the box, clicks beside the
window, presses Escape or reloads the page. Nothing asks: the window goes,
the typed name with it, and the list keeps the old name. After a click
beside the window or Escape, the browser's leave-page question then comes
up at the next reload, although the window is gone.

"Close" asks "The data on this form has changed. Do you wish to continue
without saving?" in the same state, and so does a click beside the window
once the box is left (Rule 10a). The submission's own notes lose their
text for the same reason
([→ Submission activity log & notes' A3](U38-submission-activity-log-and-notes.md#a3)).
Question: should these three ask as "Close" does? Lean: yes, a minor
defect; the name on screen is changed either way.
Basis: probe, 2026-12-30. <sup>[f-a30](#fn-a30)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 (OJS, OMP) contradicts the report's "3.5: none" in part: with the cursor still in the changed box, a click beside the window, Escape and a reload drop the name unasked on 3.5 too, since `FormHandler` marks the form changed only when the box raises `change`; "Close", and every way out once the box is left, ask as the report says (2026-12-30)

<a id="a31"></a>
**A31 — A file whose name has a space is saved with a plus sign in its place** · 🐞 · user-visible.
A person downloads a file whose name has a space, such as "Figure
renamed.pdf", and expects it saved under that name. It is saved as
"Figure+renamed.pdf". Every space is changed and nothing else is, so a
plus sign that belongs to the name can no longer be told from a space:
"Été 1+2 (a) & b.pdf" is saved as "Été+1+2+(a)+&+b.pdf".

It was seen in each of these places:
- {OJS OMP} the "Submission Files" list, for a Journal Manager, a Section
  Editor and an Author; "Download" on the "History" tab of "More
  Information"; the submission wizard's "Files" panel (Rule 17); and the
  "Review Files" list of a Reviewer on an "Anonymous Reviewer/Disclosed
  Author" or "Open" review;
- {OJS OPS} the file's link on the publication's
  *[Galleys](U46-galleys.md)* page;
- in all three apps, a reader's "Download" of a published PDF. That page
  belongs to *[Article landing page &
  reading](U13-article-landing-page-and-reading.md)* {OJS OPS} and
  *[Monograph landing page](U69-monograph-landing-page.md)* {OMP}.

The list itself, the files inside the "Download All Files" zip and a file
attached to a decision email keep the space.
Basis: probe, 2026-12-30. <sup>[f-a31](#fn-a31)</sup>

<a id="a32"></a>
**A32 — On a site whose time zone is not UTC, the older file lists show a file's date one day off for part of the day** · 🐞 · user-visible.
The date beside a file in the lists of Rule 16 should be the day, in the
site's time zone, on which the file was last changed. On a site west of
UTC, a file changed late in the day shows the next day's date; on a site
east of UTC, a file changed early in the day shows the date of the day
before. The hours that go wrong are as many as the zone is away from UTC:
from 17:00 on in Vancouver, 7 hours behind, and until 13:00 in Auckland,
13 hours ahead. A file uploaded in Vancouver on the evening of
22 December shows "December 23, 2026" at once.

It was seen in each of these lists:
- {OJS OMP} "Files To Be Reviewed" in "Add Reviewer" and in the window a
  reviewer row's "Edit" opens; the reviewer's "Review Files" on steps 1
  and 3 and "Reviewer Files" on step 3; "Reviewer Files" in the editor's
  window of a submitted review; "Dependent Files" in "Edit a file";
- {OJS OPS} "Dependent Files" in a galley's "Edit" window;
- in all three apps, "Attached Files" in a discussion's window.

On a site set to UTC every date is right. The due dates that "Add
Reviewer" proposes are a day late west of UTC through the same mistake
(*[Reviewer assignment &
management](U27-reviewer-assignment-and-management.md#a62)* A62).
Since: 2024-09-06 (about two years) · Basis: probe, 2026-12-30. <sup>[f-a32](#fn-a32)</sup>

<a id="a33"></a>
**A33 — "Edit a file" shows today's date for a file saved with no date** · 🐞 · minor.
On a workflow file list {OJS OMP} an editor opens "Edit" on a file with
supplementary fields whose "Date" was left empty when "2. Review Details"
was saved, or was cleared and saved since. "Date" should be empty. It
shows today's date, so the file seems to have one. It has none, and "Save"
there stores none either.

A file whose "2. Review Details" was never saved shows an empty "Date".
Basis: probe, 2026-12-30. <sup>[f-a33](#fn-a33)</sup>

<a id="a34"></a>
**A34 — The "Edit {file name}" panel lists the components in the order they were created, not in the "Components" tab's** · ❓ · minor.
In the submission wizard's "Files" panel {OJS OMP}, "Other" or "Edit" on a
file's row opens the panel "Edit {file name}". On a journal that has added
a component, it stands last there, after "Other", wherever the
"Components" tab has it. The row's own links and the upload wizard follow
the tab. With the components a journal is installed with, the two orders
are the same.
Question: should the panel follow the tab's order? Lean: yes; the journal
sets the order there, and the other two places keep it.
Basis: probe, 2026-12-30. <sup>[f-a34](#fn-a34)</sup>

<a id="a35"></a>
**A35 — A round reads "Revisions have been submitted…" after a cancelled revision, or after an editor only renames a file** · ❓ · minor.
After "Request Revisions" {OJS OMP}, two things move the round to
"Revisions have been submitted and a decision is needed." although the
Author has sent nothing new:
- the Author uploads a new version of a file already in "Revisions
  Uploaded" and presses "Cancel". The old file is back, but the status
  stays, and when "2. Review Details" had been saved the Author's
  "Revision required." task ("Revisions to consider in External Review."
  on a press) is gone as well;
- anybody saves "Edit" on a file listed there, if only to rename it. The
  Author's task goes too.

The editor is told to decide on revisions that never came, and the Author
loses the reminder to send them. For a new file cancelled the same way the
status does go back
([→ Review stage & rounds' A11](U26-review-stage-and-rounds.md#a11)).
Question: should the status and the task change only for a file that
arrives and stays? Lean: yes.
Basis: probe, 2026-12-30. <sup>[f-a35](#fn-a35)</sup>

<a id="a36"></a>
**A36 — The supplementary and artwork fields of a file have no name for a screen reader** · 🐞 · minor.
In the upload wizard's "2. Review Details", and in "Edit a file" {OJS OMP},
a screen reader should name each box by the words shown with it. For these
boxes it finds no name, because the words are not tied to the box:
- "Description", "Creator (or owner) of file", "Publisher", "Source",
  "Subject" and "Contributor or sponsoring agency", where submissions are
  taken in one language. With two languages {OJS OMP} these six have their
  names;
- "Caption", "Credit", "Copyright Owner" and "Permission Terms".

A screen reader user who moves through the boxes with Tab cannot tell one
from another. "Date" and "Language" have their names, and so has "Name the
file (e.g., Manuscript; Table 1)" with one submission language; with two
{OJS OMP} its box is named by its language alone, "English" for example.
The two drop-downs of step 1 have no name either ([A9](#a9)).
Basis: test run and probe, 2026-12-30. <sup>[f-a36](#fn-a36)</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — A journal editor's "Cancel" on a new galley's upload fails, and the galley goes out with a missing file** · 🐞 · high · crash: server.
On a journal, an editor adds a galley, uploads its file in the window
"Upload a File Ready for Publication" and presses "Cancel". The app fails
on the server: the window stays open with no message, and a second
"Cancel" closes it.

The galley stays, listed as if it had the cancelled file, its name a link,
but the file is gone and the link opens "404 Not Found". Nothing stops the
article being published that way. The editor can repair the galley only if
they notice: "Delete" on it removes it.

This happens with the first file of every journal galley, at any step of
the window. Two similar cases work: cancelling a replacement for a file
that already exists (Rule 9a), and cancelling a new galley's file on a
preprint server (Rule 7a).
Basis: probe, 2026-12-08 and 2026-12-30; code, that nothing stops the publishing. <sup>[f-ojs1](#fn-ojs1)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server has no workflow file lists** · ✅ · —.
A journal or press shows its submission files on each stage in the lists
this spec describes. A preprint server's workflow is the single Production
stage, which shows discussions and participants only, and its submission
wizard's "Upload Files" step manages the galleys readers download. Its files are
the galleys' files, reached through the "Galleys" page, and the files
attached to its discussions. Intended: the
single-stage workflow has no copyediting or review files to list.
Basis: probe, 2026-12-30. <sup>[f-ops1](#fn-ops1)</sup>

<a id="ops2"></a>
**OPS2 — A preprint's Author gets two alerts and a "Dependent Files" stuck on "Loading" on an HTML galley somebody else uploaded** · 🐞 · minor.
On a preprint server an Author presses "Edit" on an HTML galley whose file
a Preprint Server Manager or a Moderator uploaded; an Author who may not
edit the preprint has "View" there. Either way the browser shows the alert
"The current role does not have access to this operation.", then one
reading only "undefined" ([A27](#a27)), and in the window the place of
"Dependent Files" goes on reading "Loading". The Author expects the list,
or a window without it.

"Change File" on such a galley, a PDF's too, opens a window holding only
the same sentence ([→ Galleys' OPS3](U46-galleys.md#ops3)). On a galley the
Author added, all of this works until the preprint is posted. From then on
"View" on any HTML galley, their own included, gives the two alerts and
"Loading".
Basis: probe, 2026-12-30. <sup>[f-ops2](#fn-ops2)</sup>

### Retired

<a id="a23"></a>
**A23 — Upload wizard: picking a second revision, then "Cancel", leaves the first pick as the file** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-30: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`; the file lists, the galley list and the uploader are identical
in the two ui-library commits. Paths without an app are the same file in the
three. The probes of 2026-12-30 drove every line of the body and the register
on this version at these commits, two runs each on OJS, OMP and OPS, with the
kept scripts `K1/k1.js` to `K5/k5.js` under
`lines/stable-3_5_0/shared/playwright/checks/U36-stable-3_5_0/`; the notes v1
to v18 hold their readings. Unless a note names this version, the older
probes it dates were driven on the apps' development line; they stay as the
history of the claim, and where one read a screen this version words
differently ("Update File Details" for "Edit"), the body follows the reading
of 2026-12-30.

<a id="fn-a"></a>
**a** — Mechanism home. The workflow lists are the Vue file manager
(`lib/ui-library/src/managers/FileManager/FileManager.vue`, one component per
list, configured by namespace in `useFileManagerConfig.js`
`FileManagerConfigurations`: `SUBMISSION_FILES`, `EDITOR_REVIEW_FILES`,
`WORKFLOW_REVIEW_REVISIONS`, `FINAL_DRAFT_FILES`, `COPYEDITED_FILES`,
`PRODUCTION_READY_FILES`); the stages mount them in
`pages/workflow/composables/useWorkflowConfig/workflowConfig{Editorial,Author}{OJS,OMP}.js`
(OMP deep-merges the OJS configs, `useWorkflowConfigOMP.js`, and adds the
Internal Review lists). The upload wizard is legacy:
`PKP\controllers\wizard\fileUpload\FileUploadWizardHandler` (ops
`startWizard`, `displayFileUploadForm`, `uploadFile`, `editMetadata`,
`finishFileSubmission`), templates under
`templates/controllers/wizard/fileUpload/`, JS
`js/controllers/wizard/fileUpload/`. The row windows are legacy modals opened
from Vue (`useFileManagerActions.js`). OPS: `workflowConfigEditorialOPS.js`
and `workflowConfigAuthorOPS.js` mount no `FileManager` (Production stage:
`WorkflowNotificationDisplay` and `DiscussionManager` only), and
`APP\pages\submission\SubmissionHandler::getFilesStep()` (ops) swaps the
wizard's files step for the galleys template.
Live-probed 2026-09-23 (Purpose; all three apps): every stage's lists as the
stage specs name them; the wizard's steps "1. Upload File", "2. Review
Details", "3. Confirm"; a draft's "Upload Files" step with its "Files" panel;
the row windows titled "Edit a file" and "Information Center: article.pdf";
the component label "Article Component" (OJS), "Submission Component" (OMP),
"Preprint Component" (OPS's galley wizard). OPS: a manager's and a Moderator's
workflow showed Production alone, with its discussions panel and
"Participants", and typed addresses of the other stages landed on Production
(on this version the panels are "Discussions" and "Participants":
*[Production stage](U33-production-stage.md#ops1)*, driven 2026-12-29); the
wizard's "Upload Files" step held a galley list ("Name", "Language", "Add
File").
Live-probed 2026-12-30 (Purpose; three apps): the lists, the three steps, the
window titles and the component's labels as written; OPS's Production stage
with "Discussions" and "Participants" and no file list, for the administrator,
the manager and a Moderator, also at the typed address of another stage. The
galleys and a discussion's "Attached Files" are OPS's ways to the wizard and
the "Information Center" window: note v4.

<a id="fn-b"></a>
**b** — Each list's actions are filtered by
`useFileManagerConfig.getManagerConfig()`: an action is permitted when one
of its `permissions[].roles` is in the current user's
`stage.currentUserAssignedRoles` for the list's stage
(`useCurrentUser.hasCurrentUserAtLeastOneAssignedRoleInStage()`). The server
fills that per stage from the user's stage assignments, and for an unassigned
Journal Manager or Site Administrator with every stage's global roles
(`PKP\submission\maps\Schema::getPropertyStages()`; not when the same user
holds a live review assignment on the submission). Editorial permission sets
name `ROLE_ID_SUB_EDITOR`, `ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN`,
`ROLE_ID_ASSISTANT`; the Author's sets are per namespace (`SUBMISSION_FILES`:
list, edit, download all; `WORKFLOW_REVIEW_REVISIONS`: list, upload, edit,
delete; `COPYEDITED_FILES`: list). The author's config mounts
`SUBMISSION_FILES` (Submission), `WORKFLOW_REVIEW_REVISIONS` (review) and
`COPYEDITED_FILES` (Copyediting) only (`workflowConfigAuthorOJS.js`). Stage
sets: *Roles configuration*; access: the workflow-screen spec.
Live-probed 2026-09-23 (Actors preamble, rows 1 and 8; OJS and OMP): the Site
Administrator holding a journal role, the Journal Manager, the unassigned
Editor and the unassigned Production editor had every list on every submission
(the Production editor with "Upload" and "Download All Files"); assigned, the Production editor had Copyediting and Production only,
the other stages reading "You don't currently have access to that stage of the
workflow." (the Roles grid puts the Production editor at manager level with
the stages Copyediting and Production). OMP's Roles list has no Guest editor.
The Funding coordinator had "Submission Files" and the review lists, the
Copyeditor the Copyediting lists, the Layout Editor and the Proofreader
"Production Ready Files"; an unassigned Section Editor, Guest Editor or
Funding coordinator typing the address got the "Error" dialog "The current
role does not have access to this operation.". The Author's view showed
"Submission Files", "Revisions Uploaded" and "Copyedited Files", never the
other three. "Stage Assignment" at both ends: a Copyeditor refused the
Submission stage saw "Submission Files" with its file and "Upload" once the
manager ticked the Copyeditor row's "Submission" box (toast "Copyeditor role
assigned to Submission stage."), and was refused again once it was unticked.
OPS: the Roles grid has the one stage column "Production".
Live-probed 2026-12-30 (Actors preamble, row 1; Settings bullet 3; OJS, OMP):
every role named, on every stage, assigned and not, with the lists as written;
the administrator without a role in the journal and the unassigned roles got
the "Error" box; a Copyeditor saw "Submission Files" while their "Submission"
box was ticked. OPS as in note a.

<a id="fn-c"></a>
**c** — `getTopItems()`: `FILE_UPLOAD` renders "Upload" (`common.upload`),
`FILE_SELECT_UPLOAD` "Upload/Select Files" (`editor.submission.uploadSelectFiles`).
`FILE_UPLOAD` is granted on `SUBMISSION_FILES`, `WORKFLOW_REVIEW_REVISIONS`,
`PRODUCTION_READY_FILES`; `FILE_SELECT_UPLOAD` on `EDITOR_REVIEW_FILES`,
`FINAL_DRAFT_FILES`, `COPYEDITED_FILES`. The Author's write to the submission
file stage is allowed only while `submissionProgress` is set
(`SubmissionFileStageAccessPolicy::effect()`), to the revision stage only
after an accept / request-revisions / new-round / resubmit decision on the
last round. The author's "Upload revisions" button:
`workflowConfigAuthorOJS.js` `[WORKFLOW_STAGE_ID_EXTERNAL_REVIEW].getActionItems()`.
Live-probed 2026-09-23 (Actors row 2; OJS and OMP): the team's "Upload" on
"Submission Files", "Revisions Uploaded" and "Production Ready Files" and
"Upload/Select Files" on the other three lists; no "Upload" for the Author on
a submitted "Submission Files"; the Author's "Upload revisions" only on a
round with revisions requested, their "Upload" above "Revisions Uploaded" on
every round (A7).
Live-probed 2026-12-30 (Actors row 2; OJS, OMP): the controls by list for every
role. The Author's "Upload" was refused on a round with no decision, a declined
one, and one followed by a new round, "Request Revisions" recorded on the first
included; on a press's internal round once the submission was sent on to
External Review. On an accepted submission's round it went on working in
Production, the line beside the round reading "The submission is currently in
the Production stage.".

<a id="fn-d"></a>
**d** — `FILE_EDIT` → `useFileManagerActions.fileEdit()` opens
`api.file.ManageFileApiHandler` `editMetadata` in a legacy modal titled
`grid.action.editFile` ("Edit a file"). `PKPManageFileApiHandler::authorize()`
adds `SubmissionFileAccessPolicy` in MODIFY mode; for the Author
(`SubmissionFileAccessPolicy::buildFileAccessPolicy()`, author branch)
modify passes only when the file was uploaded by them
(`SubmissionFileUploaderAccessPolicy`) or sits in a review round with a
requested revision (`SubmissionFileRequestedRevisionRequiredPolicy`); the
read-only options (3c–3i) apply only to read. The Vue menu does not check
the uploader. Earlier record: the submission-stage spec's footnote (live
2026-08-02, OJS and OMP) saw the author's "Submission Files" offer no
"Upload"; the row menu was not recorded.
Live-probed 2026-09-23: notes d1 and f-a2.
Live-probed 2026-12-30 (Actors row 3; OJS, OMP): note v1.

<a id="fn-d1"></a>
**d1** — Live-probed 2026-09-23 (Actors rows 3 and 6; OJS and OMP): on the
Author's submitted submission whose "Submission Files" held their own
"article.pdf" and the Section Editor's "notes.md", the Author's menus offered
"Update File Details" ("Edit" on this version, note j) on both rows and nothing else, and "Download All Files"
stood under the list, its zip holding both files. On their own row "Edit a
file" showed "Name the file (e.g., Manuscript; Table 1)" holding
"article.pdf"; saved as "Manuscript", the list read "Manuscript" (after a
fresh landing too). On the Section Editor's row the same window showed only
"The current role does not have access to this operation." and "Close" (A2).
On "Revisions Uploaded" the Author's own rows offered "Update File Details"
and "Delete"; on "Copyedited Files" their row had no menu button.
Live-probed 2026-12-30 (Actors rows 3, 6; OJS, OMP): the same with "Edit"; the
button under the list went with its last file.

<a id="fn-e"></a>
**e** — `FILE_SEE_NOTES` → `fileSeeNotes()` opens
`informationCenter.FileInformationCenterHandler` `viewInformationCenter` in a
modal titled `informationCenter.informationCenter` + ": " + the file name.
Role assignment: `InformationCenterHandler` (manager, site admin,
sub-editor) plus `ROLE_ID_ASSISTANT` in `FileInformationCenterHandler`. The
History tab loads `grid.eventLog.SubmissionFileEventLogGridHandler`, whose
role assignment is inherited from `SubmissionEventLogGridHandler` (manager,
site admin, sub-editor only), hence A3. Note deletion: `note.tpl` shows
"Delete" when `$notesDeletable` and the user's context roles include
`ROLE_ID_MANAGER` or `ROLE_ID_SUB_EDITOR`; past notes are rendered with
`notesDeletable` false.
Live-probed 2026-09-23 (Actors row 4; OJS and OMP): the window opened titled
"Information Center: article.pdf" with "History" selected, for the team and
the assistant roles; for the Copyeditor, the Layout Editor and the Proofreader
"History" still read "Loading" after 10 s (A3). The Copyeditor's note
"Checked" posted with "Note posted." and showed no "Delete"; the Journal
Manager and the Section Editor saw "Delete" on it. The Author's menus had no
"More Information".
Live-probed 2026-12-30 (Actors row 4; OJS, OMP): every role on every list of its
stages; "History" loaded for the administrator, the Journal Manager, the
Editor, both Production editors, the Section Editor and the Guest Editor {OJS},
each with "Delete" on every note; the seven assistant roles as in A3. The Author
was offered "More Information" on a discussion's attached file (three apps) and
on a dependent file (OPS; not read on OJS or OMP), a file they had just uploaded
themselves included, and the window held the refusal alone.

<a id="fn-d2"></a>
**d2** — Live-probed 2026-09-23 (Actors row 4; OJS and OMP): as a Copyeditor
on "Draft Files", "More Information" opened "Information Center: article.pdf"
on "History", which kept showing "Loading" (A3); the issue reports' walks of
2026-10-02 (OJS and OMP, this version among them) recorded two browser alerts
before it, "The current role does not have access to this operation." and then
"undefined" (A27); in "Notes",
"Checked" and "Add Note" gave "Note posted." and a note with no "Delete". The
Journal Manager on the same file: the "Date User Event" table, and a "Delete"
on the Copyeditor's note. Seen on this version 2026-12-29 by *Copyediting
stage*'s note td8: the Copyeditor's two alerts, "History" on "Loading", "Notes"
working, and "History" filled for the Editor.
Live-probed 2026-12-30 (OJS, OMP): note e; the two alerts came again at each
return from "Notes" to "History".

<a id="fn-g"></a>
**g** — `FILE_DELETE` → `fileDelete()`: a Vue dialog `common.delete` /
`common.confirmDelete` with `common.ok` (warnable) and `common.cancel`; OK
posts `ManageFileApiHandler` `deleteFile` and, on success, triggers
`notifyUser` (the trivial notification `notification.removedFile`); failure
opens the network-error dialog. `PKP\submissionFile\Repository::delete()`
deletes the file's dependent files and notes (the notes' fate shows on no
page, since the copy whose "Earlier Revision Notes" could show them is deleted
too), updates the revision and copyedit notifications, deletes the stored
files no other submission file references, and logs
`submission.event.fileDeleted` on the file and the submission.
`source_submission_file_id` is declared `ON DELETE CASCADE`
(`SubmissionFilesMigration`), so every copy `Repository::copy()` made goes
with its source, with no log line of its own (A13); U32's A8 is the same seen
from "Copyedited Files".
Live-probed 2026-09-23 (Actors row 5; Rule 4; Side effects; OJS and OMP): the
dialog "Delete" / "Are you sure you wish to delete this item? This action
cannot be undone." with "OK" and "Cancel"; "Cancel" left the rows as they
were; "OK" removed the row with "Removed file."; the Author's own delete on
"Revisions Uploaded" the same. Deleting an HTML file also logged "A file
"profile-image-400.png" was deleted…" for its dependent image. Deleting
"Submission Files" originals emptied their "Draft Files" copies (A13).
Live-probed 2026-12-30 (Actors row 5; Rule 4; Side effects; OJS, OMP): as
written, on the page and after a reload; Escape and a press beside the dialog
deleted nothing. The Author's "Delete" on the manager's file in "Revisions
Uploaded", with revisions requested and after an acceptance: "OK" opened "Error"
/ "An unexpected error has occurred. Please reload the page and try again.", the
file still listed. The Activity Log gained a line for the deleted file and one
for its dependent file, none for its copies.

<a id="fn-h"></a>
**h** — `FILE_DOWNLOAD_ALL` is granted on `SUBMISSION_FILES` (Author and
editorial) and `PRODUCTION_READY_FILES` (editorial) only;
`getBottomItems()` renders it only when `filesCount` is non-zero. It points
the window at `api.file.FileApiHandler` `downloadAllFiles` with
`nameLocaleKey` = the list's title key; the archive is named
`{submissionId}-{kebab-cased title}` + `.zip` (`.tar.gz` where zip is
unavailable). Authorisation checks read access on every file of that file
stage (`PolicySet::COMBINING_DENY_OVERRIDES`), so one unreadable file refuses
the whole archive.
`downloadAllFiles()` names the archive "{submissionId}-{list title}" passed
through `Str::kebab()`, which also puts a hyphen before the title's capital,
hence "349--submission-files" (A12). Live-probed 2026-09-23 (Actors row 6;
Rule 3; OJS and OMP): "349--submission-files.zip" (OMP
"289--submission-files.zip") and "353--production-ready-files.zip" (OMP
"293--production-ready-files.zip"), downloaded in place, holding
"Manuscript.pdf" and "notes.md"; the Author's zip held the Section Editor's
file too; no button under an empty list or under "Files for Review",
"Revisions Uploaded", "Draft Files" or "Copyedited Files".
Live-probed 2026-12-30 (Actors row 6; Rule 3; OJS, OMP): as written, for both
lists.

<a id="fn-i"></a>
**i** — `FileManagerCellFileName.vue`: an `<a :href="file.url" target="_blank">`
when the file has a URL. `FileApiHandler::downloadFile()`: the file name is
the submission file's localized name passed through
`PKPFileService::formatFilename()`, which appends the stored file's
extension when the name lacks it; for the assigned reviewer of a
`SUBMISSION_REVIEW_METHOD_DOUBLEANONYMOUS` assignment the name is
`sprintf('%s-%s-%d-%s-%d', lower(acronym), kebab(__('submission.list.reviewAssignment')), submissionId, kebab(genre name), submissionFileId)`,
e.g. `jpk-review-assignment-12-article-text-45.pdf` on the seeded journal
(acronym "JPK"; "PKP" on the press). Who may download: read access under
`SubmissionFileAccessPolicy`.
Live-probed 2026-09-23: notes d9 and d19.
Live-probed 2026-12-30 (Actors row 7; Rule 3; OJS, OMP): every role's press on a
name, and the reviewer's on the three review types: notes d9, f-a31.

<a id="fn-d9"></a>
**d9** — Live-probed 2026-09-23 (Actors row 7; Rule 3; OJS and OMP): on an
"Anonymous Reviewer/Anonymous Author" round the reviewer's step-1 link
downloaded "kone-review-assignment-350-article-text-70.pdf" (OMP
"kone-review-assignment-290-book-manuscript-55.pdf"; the scratch journal's
acronym "KONE"), and the Section Editor's link in "Files for Review"
"article.pdf". On "Anonymous Reviewer/Disclosed Author" and on "Open" the
reviewer's download was "article.pdf".
Live-probed 2026-12-30 (OJS, OMP): the same three outcomes, the neutral names
"kone-review-assignment-70-article-text-125.pdf" and, on the press,
"kone-review-assignment-70-book-manuscript-139.md".

<a id="fn-d19"></a>
**d19** — Live-probed 2026-09-23 (Rule 3; OJS and OMP): the name link opens a
new tab and the file downloads as an attachment, not displayed; "Manuscript"
downloaded as "Manuscript.pdf", "notes.md" as "notes.md". "Download All Files"
downloaded one zip in place, "349--submission-files.zip", holding
"Manuscript.pdf" and "notes.md" (A12).
Live-probed 2026-12-30 (OJS, OMP): the same for the manager, the Section Editor and
the Author.

<a id="fn-j"></a>
**j** — `useFileManagerConfig.js` `getItemActions()`: `FILE_EDIT`
(`grid.action.edit`, "Edit"), `FILE_SEE_NOTES` (`grid.action.moreInformation`,
"More Information"), `FILE_DELETE` (`grid.action.delete`, "Delete", warnable),
in that order, each when the role may use it on the list (note b); the file's
kind is not read. The menu button's label is `common.moreActions`
(`FileManagerCellMoreActions.vue`), with no file name. Seen on this version
2026-12-29: "Edit", "More Information", "Delete", the same for a Word file
and a PDF, on "Draft Files" and "Copyedited Files" (*Copyediting stage*, note
td8) and on "Production Ready Files" (*Production stage*, its Rule 4), for the
manager-level roles, the Section and Guest Editors and the assistants.
Live-probed 2026-09-23 (Rule 2; OJS and OMP): every row's button named "More
Actions", for every role.
Live-probed 2026-12-30 (Rule 2; OJS, OMP): note v1.

<a id="fn-k"></a>
**k** — `PKPSubmissionHandler::getSubmissionFilesListPanel()`: title
`submission.files` ("Files"), `addFileLabel` `common.addFile`, empty text
`submission.upload.instructions` with `common.upload.addFile`, prompt
`submission.submit.genre.label`, `otherLabel` `about.other`, remove text
`submission.submit.removeConfirm`, progress
`submission.upload.percentComplete`, cancel `form.dropzone.dictCancelUpload`,
`dropzoneDictFileTooBig`; genres exclude dependent ones, and `isPrimary` =
neither supplementary nor dependent. The edit form is `PKPSubmissionFileForm`
(a `genreId` radio, `submission.submit.genre.description`). Vue:
`SubmissionFilesListPanel.vue` (Remove dialog `common.remove` / `common.yes` /
`common.no`, DELETE through the submission files API),
`SubmissionFilesListItem.vue` (`setGenre()` PUTs `genreId`, "Saving" then
"Saved"), `SubmissionFilesEditModal.vue`, `FileUploader.vue` (Dropzone, POSTs
to `submissions/{id}/files` with `fileStage` 2, so the file exists on upload).
OPS: the files step is the galleys template (no panel). The submit gate reads
only required genres (`PKP\submission\Repository::validateSubmit()`, "You must
upload at least one {$genre} file."); nothing checks for a file without a
genre. An earlier harness note (2026-09-05) read "every uploaded file needs
its type chosen before "Submit""; d8 settles it the other way.
The component choices and the empty panel's "Upload File" are buttons styled
as links (`-linkButton`), so a test finds them by the button role. The
progress text is a screen-reader status; the row shows a progress bar. The
panel passes its size message as `dropzoneDictFileTooBig`, but the uploader
shows its own English text ("File is too big (…MiB). Max filesize: …MiB."), so
the app's translated message does not appear. Live-probed 2026-09-23 (Actors
row 9; Fields; Rules 17–18; OJS and OMP; OPS's absence): the heading "Files"
and "Add File"; the guidance in its own column to the panel's left, headed
"Upload Files", at a 1280 px wide window (a narrow window was not driven); the
empty text with "Upload File"; the file picker from both; a drop on the list
and on the header uploads; while uploading (throttled), the name, a bar and
"Cancel upload", which removed the row with nothing stored after a reload;
leaving the page mid-upload asked nothing and the panel was empty on return; a
finished file stored before any component was chosen, its name link
downloading in place; the component links "Article Text", "Other" (OMP "Book
Manuscript", "Chapter Manuscript", "Other"), a choice saved with a spinner and
shown as a badge; "Edit notes.md" with the dependent components left out of
the radios; "Save" with no radio chosen showed "An unexpected error has
occurred. Please reload the page and try again." (A11); a radio changed and
the panel closed stored nothing; the "Remove" window, "No" keeping the row,
"Yes" removing it for good. 101 MiB was refused with "File is too big
(101MiB). Max filesize: 100MiB.", 99 MiB stored, 100 MiB ended with "Invalid
JSON response from server." (A21). OPS: the "Upload Files" step holds a galley
table with "Add File" and "No Items", no panel.
Live-probed 2026-12-30 (Actors row 8; Fields; Rules 17 to 18c; OJS, OMP; the
absence on OPS): as written, at 1280 px. Two files picked at once stood in the
order picked, below the older ones; after a reload the newest stood first. "Save
for Later" pressed mid-upload asked nothing and the draft lacked the file; in
one of the runs (OMP) the file had reached the server first and was kept. With
one component enabled a new row carried its badge and no question. The panel
left with another radio picked, by "Close", Escape, a press beside it or a
reload, asked nothing and stored nothing. Rule 17b: with 2 MiB per file and
8 MiB per request, a 2 MiB file was stored; on servers of the script's own with
8/8 MiB, and with 8 MiB per file and 4 MiB per request, see note f-a21.

<a id="fn-d22"></a>
**d22** — Live-probed 2026-10-09 (Rules 17a, 17c, 18b; OJS and OMP,
scratch journals and presses, each one's own throwaway Author on a draft; two
runs per app, the refused "Remove" and component link four; the fleets' upload
limit 2 MiB). Kept check `shared/playwright/checks/U36/I09/i09.js`.
Rule 17a: with no throttle, "Cancel upload" pressed as soon as the row of a
1.9 MiB "partway.pdf" offered it, the bar at 0 and never read at 100: the row
went 50–60 ms after it appeared, the upload's request ended aborted in the
browser, and after a reload the panel listed "partway.pdf" with "Edit",
"Remove" and "What kind of file is this?" (OJS 2 of 2, OMP 2 of 2); with the
upload held to 64 bytes/s the cancelled file was not on the panel after the
reload.
Rule 17c: the status is the uploader's own `role="status"` element
(`FileUploader.vue`, class `-screenReader`; its text the panel's
`submission.upload.percentComplete`, note k), read as text; a screen reader
was not run. No such element before any upload and after every reload. It read
"Uploading 100% complete" at once, 1 s and 5 s after "Cancel upload" removed
the row, pressed with the bar at 100 and the answer held back (what the server
sends held to 125 bytes/s) and pressed with the upload itself held to 64
bytes/s on a panel that had uploaded nothing; the same after "Cancel upload"
cleared "File is too big (300MiB). Max filesize: 2MiB." on a panel that had
uploaded nothing (no status while the row showed, no request sent); the same
5 s after an upload left alone became a stored row; and the same after
"Remove" › "Yes" on every stored row, beside "Upload any files the editorial
team will need to evaluate your submission.". Read every 5 ms, the status
went from absent straight to "Uploading 100% complete" (files up to 1.9 MiB;
a slower upload was not driven), so no other percentage was seen.
Rule 18b: tab A held the "Upload Files" step with "article.pdf" and
"notes.md"; tab B opened the same draft and removed both ("Remove" › "Yes",
each `DELETE …/submissions/{id}/files/{fileId}` answering 200). In tab A,
"Remove" › "Yes" on "article.pdf" answered 401 ("The current user is not
authorized to access the specified submission file."): the "Remove" window
still open with "Yes", "No" and one spinner at once and 2 s on, both rows
still listed, no notice, no browser dialog, no page error; a second "Yes" the
same; "No" closed the window with no request. The component link on
"notes.md" ("Article Text"; OMP "Book Manuscript"): the `PUT` answered 401,
the row showed a spinner and a second status "Saving" at 300 ms, both gone 2 s
on, the row asking "What kind of file is this?" as before, no notice. "Edit" ›
a radio › "Save" on that row: the `PUT` answered 401, the notice "An
unexpected error has occurred. Please reload the page and try again." showed
and "Edit notes.md" stayed open. A reload showed the empty panel. The ended
session: a second draft with one stored row, the session ended in tab B (the
sign-out address, tab B on "Login"), then "Remove" › "Yes" in tab A answered
403 ("The form could not be submitted. You may have been logged out. Please
reload the page and try again."), none of it on screen: the window, "Yes",
"No" and the spinner 3 s and 5 s on, the row still listed. A component link
after an ended session was not driven. OPS (read only, two runs): the "Upload
Files" step holds the galley table with "Add File" and "No Items", no "Cancel
upload", and no upload status.
Live-probed 2026-12-30 (Rules 17a, 17c, 18b; OJS, OMP; kept script `K5/i09.js`,
two runs): the same on this version; notes v16, f-a25, f-a28, f-a29.

<a id="fn-d8"></a>
**d8** — Live-probed 2026-09-23 (Rule 18a; Settings bullet 1; OJS and OMP):
with "article.pdf" as "Article Text" ("Book Manuscript") and "notes.md" left
without a component, "Review" showed no error and listed "notes.md" with no
component; "Submit" and its confirmation went through ("Submission complete"),
and the Editor's "Submission Files" showed "notes.md" with an empty "Type".
With "notes.md" alone (no component, or "Research Instrument" / "Prospectus"),
"Review" read "There are one or more problems that need to be fixed before you
can submit. Please review the information below and make the requested
changes." and "You must upload at least one Article Text file." ("…Book
Manuscript file."), with "Submit" greyed. Back on "Upload Files" the unset
file still carried its question. OPS: "…Preprint Text file." on a draft with
no galley.
Live-probed 2026-12-30 (Rule 18a; Settings bullet 1; OJS, OMP): the same, in the
Author's list too. With two required components missing, on the three apps,
"Review" read "You must upload at least one of each of the following file types:
Article Text, Research Results." (each app's own components, in either order).

<a id="fn-l"></a>
**l** — `managers/GalleyManager/useGalleyManagerConfig.js` `getItemActions()`:
"Edit" (`common.edit`) or, for an Author who may not edit the publication on a
preprint server, "View" (`common.view`); "Change File"
(`submission.changeFile`) unless the galley is a remote address; "Delete". The
editorial roles have all three; on OPS an Author allowed to edit the
publication has them too; on OJS an Author has the list alone. There is no
"More Information" action. `useGalleyManagerActions.galleyChangeFile()` opens
the wizard with `fileStage` proof, the galley as association, and, when the
galley has a file, `revisedFileId` plus `revisionOnly`. The "Galleys" page
itself is *Galleys*'. Live-probed 2026-09-23 (Actors, the galley's row; OJS
and OPS): "Change File" opened "Upload a File Ready for Publication" with the
three steps, on a PDF and an HTML galley, for the manager and the Section
Editor or Moderator. OMP: the publication menu lists "Publication Formats" and
no "Galleys".
Live-probed 2026-12-30 (Actors row 9; OJS, OPS): note v4. "Add galley" › "Save"
opened "Upload a File Ready for Publication" with a component list; "Change
File" opened it without one.

<a id="fn-m"></a>
**m** — `useFileManagerConfig.getColumns()`: `common.numero` ("No",
`FileManagerCellNumero.vue`: `FileTypeIcon` + `file.id`),
`common.fileName` ("File Name"), `common.dateUploaded` ("Date uploaded",
`formatShortDate(file.createdAt)`, so a revision keeps the first upload's
date), `common.type` ("Type", `FileManagerCellType.vue`: the genre badge,
primary unless dependent or supplementary, and nothing else), and the menu
column. Empty body text `grid.noItems` (`TableBody.vue`). The list heading and
description come from each namespace's `titleKey` / `descriptionKey`.
Live-probed 2026-09-23 (Rule 1; OJS and OMP): the column headers "No", "File
Name", "Date uploaded", "Type"; "No" a number with an icon; no button on a row
with nothing to offer (the Author's "Copyedited Files"); "No Items" on an
empty list; a revision kept the file's number (68 on OJS, 53 on OMP), copies
got numbers of their own.
Live-probed 2026-12-30 (Rule 1; OJS, OMP): the headers, the icon by kind of file
and "No Items" as written; the rows by number, the highest first; a revision's
row in its place under its number, a copy under a new one.

<a id="fn-n"></a>
**n** — Titles: `wizardTitleKey` per namespace (`submission.submit.uploadSubmissionFile`,
`editor.submissionReview.uploadFile`, `submission.upload.productionReady`)
and, inside the legacy windows, `AddFileLinkAction::_getTextLabels()`
(review file `editor.submissionReview.uploadFile`, final
`submission.upload.finalDraft` "Upload File", copyedit
`submission.upload.copyeditedVersion`, proof `submission.upload.proof`,
dependent `submission.upload.dependent`). Steps: `fileUploadWizard.tpl`
(`submission.submit.uploadStep`, `metadataStep`, `finishingUpStep`),
buttons `common.continue` / `common.complete` and the `common.cancel` link
(`WizardHandler.addWizardButtons_()`); `FileUploadWizardHandler.js`
disables step 1 after advancing. Step 3: `fileSubmissionComplete.tpl`
(`submission.submit.fileAdded`, "Add Another File" `submission.submit.newFile`
unless the file stage is proof), whose button restarts the wizard
(`startWizard`). The `uploaderRoles` value the Vue lists pass (4096,
"not used anymore" per `useFileManagerActions.js`) is read into
`FileUploadWizardHandler::_uploaderRoles` and never consulted when building
the form (`uploadFile()` passes null); the only role-dependent filter is
`getRevisionSubmissionFilesSelection()`, which drops review files from the
revise list for a user holding an Author assignment at the stage.
Incidental from the review-setup probes (2026-09-05): the manager's upload
address carries `uploaderRoles=4096`.
The reviewer's step-3 upload opens the wizard without a component select, so
its file has no genre. Live-probed 2026-09-23 (Rule 5; OJS and OMP; OPS's
galley wizard): every title of Rule 5 read from the window's heading, the
reviewer's "Upload File" included (the upload box at once, "3. Confirm" with
"Add Another File", and the file in the editor's "Reviewer Files" with an
empty "Type"); "Continue" greyed until the upload finished; the three step
names in the same link colour at every step (not so on this version, below); pressing "1. Upload File" after
moving on did nothing; "2. Review Details" pressed on "3. Confirm" reopened
step 2 with its name box and a button reading "Complete" (A15). "Add Another
File" restarted at step 1 with steps 2 and 3 disabled, the component reset and
the revise list holding the file just added; a galley's step 3 had no "Add
Another File", a dependent file's did.
Live-probed 2026-12-30 (Rule 5; three apps): the titles, the steps and their
buttons as written, for every role that has "Upload". Read by colour on OJS and
OMP, the open step's name was grey on a white tab and the other two blue, before
and after they could be pressed; OPS's galley wizard looked the same in the
picture. A dependent file's step 3 had "Add Another File", a galley's not.

<a id="fn-d21"></a>
**d21** — Live-probed 2026-09-23 (Rule 5; OJS and OMP): "Upload" on
"Submission Files" gave the Journal Manager, a second manager-level editor,
the assigned Section Editor (Series Editor on OMP) and the assigned Funding
coordinator the same title, the same component list (10 entries on OJS, 14 on
OMP) and the same revise list; on "Revisions Uploaded" the Author's "Upload
revisions" and the editor's "Upload" offered the same entries.
Live-probed 2026-12-30 (Rule 5; OJS, OMP): the same for the administrator, the
Journal Manager, the Editor, a Production Editor, the Section Editor and the
Funding coordinator on "Submission Files", the manager and the Layout Editor on
"Production Ready Files", and the Author, the manager and the Section Editor on
"Revisions Uploaded".

<a id="fn-o"></a>
**o** — `fileUploadForm.tpl` use cases: not `revisionOnly` → the genre
select (`submission.upload.fileContents`, default label
`submission.upload.selectComponent`, overridden per app: OJS "Article
Component" / "Select article component", OMP "Submission Component" /
"Select component", OPS "Preprint Component" / "Select preprint
component") and, when the stage's list has files, the optional revise
select (`submission.upload.selectOptionalFileToRevise`, first option
`submission.upload.uploadNewFile`); `revisionOnly` with a preset file →
"Current file" (`submission.submit.currentFile`) and `$revisedFileName`,
which no PHP assigns (A5); `revisionOnly` without a file and without
options → `submission.upload.noAvailableReviewFiles`. The genre list is
`GenreDAO::getByDependenceAndContextId($dependentFilesOnly, …)` (enabled,
ordered by sequence). `FileUploadFormHandler.js`: `setUploaderVisibility_()`
hides the uploader until a genre or revised file is chosen,
`revisedFileChange()` sets and disables the genre select,
`prepareFileUploadRequest()` disables both selects once the upload starts.
Uploader widget: `fileUploadContainer.tpl` (`common.upload.addFile`,
`common.upload.changeFile`, `common.upload.dragFile`). The anonymizing link:
`PKPSubmissionFilesUploadBaseForm::fetch()` when `showEnsuringLink` and the
stage is Submission, Internal or External Review (`review.anonymousPeerReview.title`).
Server refusal of a missing genre (`submission.upload.noGenre`) cannot be
reached from the screen, since the uploader stays hidden.
The uploader is hidden with the `pkp_screen_reader` class, which keeps it in
the accessibility tree, and the two selects' labels are not tied to them (A9).
Live-probed 2026-09-23 (Fields "1. Upload File"; Rule 5a; OJS, OMP, OPS's
galley wizard): the labels and first options per app as above; the revise list
absent on an empty list and present once it held a file, listing that list's
files only, by name alone (A8); the component list the install's list in its
default order, the dependent components left out (a reordered list was not
driven); a file chosen to revise selected and greyed its component. The
anonymizing link with the setting on: shown on "Submission Files", "Revisions
Uploaded" and the round's "Upload Review File" (OMP's internal round too),
never on the Copyediting windows or "Production Ready Files"; with the setting
off, absent; pressed, a window titled "How to ensure all files are anonymized"
with the instructions.
Live-probed 2026-12-30 (Fields "1. Upload File"; Rule 5a; three apps): as written;
the component list followed the "Components" tab before and after a reorder; the
anonymizing link in the review windows and "Upload Submission File" only.

<a id="fn-p"></a>
**p** — `FileUploadWizardHandler::uploadFile()` runs
`SubmissionFilesUploadForm::execute()`, which stores the file and creates
(or revises) the submission file before step 2 loads. JS
(`FileUploadWizardHandler.js`): the Continue button starts disabled and is
enabled by the form's `formValid` once `uploadedFile_` is set;
`wizardCancelRequested()` posts `ManageFileApiHandler` `cancelFileUpload`
with the uploaded file and, for a revision, `originalFile`; the plupload
`FilesRemoved` event ("Change File") posts `deleteFile` with
`suppressNotification`. Closing the modal fires neither. Incidental from the
production-stage claim check (2026-09-19, OJS and OMP): "Upload a Production
Ready File" left at "2. Review Details" with no prompt listed the file
anyway, under the component chosen in step 1 (the first in the list, as the
check chose it). The review-stage spec's A11 (test run 2026-09-12) saw the
header "Close" keep an author's revision and "Cancel" remove it.
"Change File" posts `deleteFile` for the first upload, which the app refuses
(A14). The question on "Close" at step 1 is the legacy form's changed-data
prompt on the workflow lists' windows; steps 2 and 3 have none, and the
reviewer's "Upload File" raises none at step 1 either. Live-probed 2026-09-23 (Rules 5a, 6, 7; OJS
and OMP): after "Close" at steps 1, 2 and 3 the file was listed with the
step-1 component ("Research Instrument" / "Prospectus"); at step 1 the
browser's question came first, "OK" closing with the file kept, "Cancel"
keeping the window open; at step 2 no question, the list reading the uploaded
name "close-step2.pdf" although another name had been typed; closed at step 3,
the name saved at step 2. "Cancel" at steps 1, 2 and 3 removed a new file and
asked nothing. After "Change File" and "Complete" the list held
"change-first.pdf" beside the second file (A14). Test run 2026-10-15 (Rules
6, 7, 9a; this version, OJS and OMP "Submission Files" and OPS's galley
"Change File", two runs each; ojs `ca763c91cd`, omp `a70bbb9c4d`, ops
`44aec6e131`, lib/pkp `4045d9241e`): on step 2 with the name changed, the
header "Close" and "Cancel" asked nothing; "Close" kept the file under its
uploaded name and the galley served it, "Cancel" removed the new file and gave
the galley back its previous one. After the "Close" the next reload raised the
browser's leave-page question although the window was gone, as in A18: step 2
is the legacy form, whose changed-data tracking outlives the window. Seen on
this version 2026-12-29: on "Draft Files", "Copyedited Files" and "Upload a
Production Ready File" the header "Close" and a reload keep the file, "Cancel"
removes it, and "Close" asks at step 1 only (*Copyediting stage*, kept script
`shared/playwright/checks/U32-stable-3_5_0/K3/k3.js`, and *Production stage*,
`shared/playwright/checks/U33-stable-3_5_0/K2/k2.js`, both under
`lines/stable-3_5_0/`). Live-probed 2026-11-27 (Rules 6, 7; OJS and OMP,
two runs): the reviewer's "Upload File" on step 3, one file uploaded, closed
with the header "Close" at step 1 with no browser question; "Reviewer Files"
showed no new row until a reload, which listed the file; the same after a
"Change File" swap, both files then listed. On "Submission Files" the same
"Close" raised "The data on this form has changed. Do you wish to continue
without saving?" and the list showed the file at once. "Cancel" after a
"Change File" swap on a new file, as the reviewer and as the Journal Manager,
posted `cancel-file-upload` (`status:true`) for the second file and closed
the window; the first file stayed listed, on the same page and after a
reload (A14).
Live-probed 2026-12-30 (Rules 5a to 7a; OJS, OMP; the galley's wizard OJS, OPS):
notes v7 and v18. On an HTML file's upload cancelled after a dependent file was
added in the same wizard, the HTML file went and the dependent file stayed
stored in the database, seen on none of the lists (OJS, OMP; not driven on OPS).

<a id="fn-q"></a>
**q** — Cross-feature pointers only; each linked spec states its own
behavior with its own evidence.
Live-probed 2026-09-23 (Purpose; Cross-feature interactions; all three apps):
each pointer's screen as its bullet says, every linked anchor resolving; a
decision's "Select Files" copying the author's file onto "Files for Review"
under a new number (OJS 222 to 236), the original staying; a preprint server's
"Upload Files" step holding its galley list, its decisions ("Post the
preprint", "Decline Submission") without a "Select Files" page, and the
"Decline Submission" email's "Attach Files" offering "Upload File" and
"Library Files" only; a reviewer's file in the editor's "Reviewer Files" with
an empty "Type".
Live-probed 2026-12-30 (Cross-feature interactions; three apps): the same.
"Attach Files" of a decision's email on a journal or press offers "Upload File",
"Submission Files" and "Library Files".

<a id="fn-r"></a>
**r** — Revision: `SubmissionFilesUploadForm::execute()` with
`revisedFileId` calls `Repo::submissionFile()->edit()` with the new
`fileId`, `name` = the uploaded file's name in the submission locale, and
`uploaderUserId`; the submission file keeps its id and genre. Revisions:
`Repository::getRevisions()` (table `submission_file_revisions`).
`Repository::edit()` logs `submission.event.revisionUploaded` with
`getSubmissionFileLogData()` of the submission file as it was before the
edit, so the line holds the replaced version's name and `fileId`; the History
tab's upload and revision rows carry `DownloadFileLinkAction` with that
`fileId` (`EventLogGridRow::initialize()`). `add()` logs the upload with the
file added. Live-probed 2026-09-23 (Rule 8; OJS and OMP): after "Complete" one
row, "89 article-rev.pdf … Article Text" (OMP "83 … Book Manuscript"). Seen on
this version 2026-12-09 (note f-a1): "A file revision "lr13x renamed.pdf" was
uploaded for submission 4 by dbarnes", the name of the file replaced.
Live-probed 2026-12-30 (Rule 8; OJS, OMP): note v8.

<a id="fn-s"></a>
**s** — `FileUploadWizardHandler.js` keeps the submission file as it was
before the first upload of the window and posts it as `originalFile` with
"Cancel" (note p); a second pick does not overwrite it.
`PKPManageFileApiHandler::cancelFileUpload()` checks that the cancelled
`fileId` and the original one are both among the file's revisions, then calls
`findMatchedLogEntry()`: an event-log entry of this file whose `username` is
the original uploader's, whose `filename` equals the original name language by
language (empty ones count) and whose `fileId` is the original's. Found, it
restores that `fileId`, name and uploader through `Repository::edit()`, which
logs a second revision line under the cancelled file's name and `fileId`
(note r), then deletes the cancelled stored file. Not found, or with one of
the two files no longer a revision, it answers `status:false` with no text and
changes nothing; the page shows nothing, keeps the window open and forgets the
upload, so the next "Cancel" closes the window without a request.
Because `edit()` logs under the acting user with the name before the save, the
person who revises their own upload always leaves a matching line, and nobody
else's does once the name differs from the logged one (A1). In two windows
(Rule 9c): window A holds the file as it was, window B holds A's upload as
its original; B cancelled first puts A's upload back and A then the first
file; A cancelled first deletes A's upload, which B's request names (A24).
The uploader of a revision left with "Close" before step 2's save has no line
that names the file as it now stands, so the match fails for anybody else; and
where submissions are taken in two languages the saved step 2 stores an empty
name for the second language, which no log line holds. The upload line that
"Create New Version" writes for a copied galley file names the version's maker,
while the copy keeps its uploader, so no line matches there either. Live-probed 2026-12-30
(Rules 9 to 9d; three apps): notes v9 to v11.

<a id="fn-aa"></a>
**aa** — A pointer only: this spec makes no screen claim of its own about an
author's revision request; the review-stage spec states it with its own
evidence.

<a id="fn-ab"></a>
**ab** — A pointer, or the opening words of a definition: the line makes no
screen claim of its own; what it points at is stated there with its own
evidence.

<a id="fn-d5"></a>
**d5** — Walked on this version 2026-12-09 for the issue report of note f-a1
(Rule 9; OJS `de74352074`, OMP `f9910f58e`, OPS `d32fe2c0b1`, lib/pkp
`ce61febf00`): a revision of another person's file cancelled with no rename
put the previous file back (OJS and OMP file lists, an OJS galley); after a
rename the window stayed open, a second "Cancel" closed it and the list read
the cancelled upload. Live-probed 2026-09-27 (Rule 9; OJS and OMP): choosing
the file to revise showed its component, greyed; the header "Close" after a
revision (the browser's question at step 1, then "OK") left "rev-c9.pdf" under
the original number, and "History" offered the earlier "article.pdf" as a
"Download".
Live-probed 2026-12-30 (Rule 9; OJS, OMP): note v9.

<a id="fn-d4"></a>
**d4** — Live-probed 2026-09-23 (Rule 9a; OJS and OPS): a galley's "Change
File" step 1 held the heading "Current file" and nothing else in its section,
then the upload box at once, with no component or revise list; the same for
the manager and the Section Editor or Moderator, on a PDF and an HTML galley,
and after an earlier completed "Change File". Once a file was chosen the line
read "replacement.pdf" with "Change File" (A5). Closed with the header "Close"
after the upload, with no question, the Preview's galley download served
"replacement.pdf"; "Cancel" at the same point served "article.pdf"
("preprint.pdf") again (A16). Test run 2026-10-15 on this version (note p):
the galley kept the new file after "Close" on step 2 and had its previous one
back after "Cancel". Walked on this version 2026-12-09 (note f-a1): on a
preprint server in English and French an editor's "Cancel" on the author's
galley answered `status:false`.
Live-probed 2026-12-30 (Rule 9a; OJS, OPS): note v10.

<a id="fn-t"></a>
**t** — `SubmissionFilesMetadataForm` and its template
`templates/controllers/wizard/fileUpload/form/submissionFileMetadataForm.tpl`,
a legacy form under `$.pkp.controllers.form.AjaxFormHandler`: `name`
(`submission.form.name`, multilingual, required, `maxlength` 255); with a
genre of `GENRE_CATEGORY_SUPPLEMENTARY` `description`, `creator`,
`publisher`, `source`, `subject`, `sponsor` (multilingual), `dateCreated` (a
datepicker) and `language`; with `GENRE_CATEGORY_ARTWORK` four plain text
areas (caption, credit, copyright owner, permission terms), not multilingual;
the dependent files grid (note u); "Save" and "Cancel" (`fbvFormButtons`,
`common.save`) only with `showButtons`, which `editMetadataTab()` sets and the
wizard does not. No field for a summary of changes. The form's languages are
the context's submission metadata locales, the submission's publication
languages and the file's own, and its default locale the submission's; the
server requires the name in that locale (`submission.submit.fileNameRequired`),
the page's own check answers first with `validator.required` "This field is
required.". Save posts `ManageFileApiHandler` `saveMetadata`, which also
deletes the authors' pending-revisions notifications when the file belongs to
a review round. The genre is not a field of this form.
Live-probed 2026-09-23 (Fields "2. Review Details"; Rules 5b, 10; OJS, OMP,
OPS's galley wizard): the name arriving as "article.pdf"; emptied, "This field
is required." and the window open; the supplementary fields for "Research
Instrument" / "Prospectus", the artwork fields for "Image" and OMP's "Figure";
"Edit a file" with the same fields and "Cancel" / "Save", the new name in the
list at once.
Live-probed 2026-12-30 (Fields; Rules 10 to 12; OJS, OMP; an "Image" and the name
box on OPS's galley too): notes v2, v3 and v12.

<a id="fn-d11"></a>
**d11** — Live-probed 2026-09-23 (Fields; Rule 10; OJS, OMP, OPS's galley
wizard): step 2 for "Article Text" showed the name box alone, for "Research
Instrument" also the eight supplementary fields; the row's edit entry opened
"Edit a file" with the same fields; the emptied name was refused with "This
field is required." and the window stayed open; a one-language journal showed
one box. Test run 2026-10-15 on this version (Rule 10a; PKP's default test
dataset, two runs each, as `dbarnes` on OJS submission 4's and OMP submission
3's "Submission Files" and, on OMP, on the file of an "EPUB" format; ojs
`ca763c91cd`, omp `a70bbb9c4d`, lib/pkp `4045d9241e`): with the name changed
and the box left, the header "Close" and a press on the backdrop raised "The
data on this form has changed. Do you wish to continue without saving?"
("Cancel" kept the window with the typed name, "OK" closed it, nothing
stored), a reload the browser's `beforeunload` question, and "Cancel" nothing.
Kept check `shared/playwright/checks/U36/H15/h15.js` (`PHASE=edit`,
`PHASE=formats`). The question on "Close" seen again on "Production Ready
Files" 2026-12-29 (*Production stage*, its Rule 4). A preprint server's
workflow shows no file list and no "Edit".
Live-probed 2026-12-30 (Rules 10, 10a; OJS, OMP): notes v2 and v12.

<a id="fn-d23"></a>
**d23** — `PKPSubmissionFileController::edit()` unsets `submissionId`,
`fileId`, `uploaderUserId`, `id`, `fileStage`, `assocType` and `assocId` from
the request's params before `Repository::edit()`. `schemas/submissionFile.json` marks none of `fileStage`,
`assocType`, `assocId` `readOnly` or `writeDisabledInApi` (`id` is
`readOnly`), so `tools/buildSwagger.php` lists them under
`SubmissionFileEditable`, the PUT body in the API reference ("All params are
optional…"); whether the schema should mark them is the team's call. The
params come from `$illuminateRequest->input()`, which merges the query
string, so the required `stageId` keeps them non-empty and the
`api.submissionsFiles.400.noParams` refusal never answers. Live-probed
2026-10-23 (Rule 10b; OJS, OMP and OPS on the development line, two runs each, the dataset's
editor with the page's CSRF token, a different file each run; OJS and OMP a
"Submission Files" file, OPS a galley's file): `PUT
…/api/v1/submissions/{id}/files/{fileId}?stageId=…` with `{"fileStage":
<another stage>}` alone, with `{"assocType": 520, "assocId": 1}`, with both
and `name.en`, and with `{}`, and a POST with `X-Http-Method-Override: PUT`
(what the screens send) with `fileStage` alone: 200 each. The response, a GET
after and the database kept the stored `fileStage`, `assocType` and `assocId`
(OJS and OMP: stage 2, no association; OPS: stage 10, galley association
521); `updated_at` moved and `name.en` was saved. Each accepted edit wrote two
`submission.event.fileEdited` ("The metadata for file "{file name}" was edited
by {username}.") rows, one on the file and one on the submission, under the
editor's name.
Live-probed 2026-12-30 (Rule 10b; three apps): note v13.

<a id="fn-d24"></a>
**d24** — `PKPSubmissionFileController::getGroupRoutes()` registers the list,
one file, add, edit, delete and copy, and nothing that streams a file; the
file's `url` in the answers is the workflow's own `FileApiHandler`
`downloadFile` address, which needs a signed-in session. The controller's role
lists name no `ROLE_ID_SUBSCRIPTION_MANAGER`. Live-probed 2026-12-30: v14.

<a id="fn-u"></a>
**u** — `Repository::supportsDependentFiles()`: mimetype `text/html`,
`application/xml` or `text/xml`, not itself a dependent or discussion file.
`submissionFileMetadataForm.tpl` loads
`grid.files.dependent.DependentFilesGridHandler` (title
`submission.submit.dependentFiles`; add action `AddFileLinkAction` with
`dependentFilesOnly`, wizard title `submission.upload.dependent`, button
`submission.addFile`); capabilities add, delete, view notes, edit, reduced
to view notes when the grid is given a published publication. Dependent
files are excluded from the Vue lists by the collector's default
(`includeDependentFiles` false).
Live-probed 2026-09-23 (Rule 11; OJS, OMP; OPS's HTML galley): the list under
step 2 and in "Edit a file" for an HTML and an XML file, not for a PDF, and in
an HTML galley's "Edit" window; "Dependent Files", "Search", "Upload File",
the columns "Name", "Date", "Component", and "No Files" when empty; "Upload a
Dependent File" offering "Multimedia", "Image", "HTML Stylesheet" (OMP
"Image", "HTML Stylesheet"); the image not a row of "Production Ready Files";
on a published galley the list's row offered "More Information" alone and its
"Upload File" was gone.
Live-probed 2026-12-30 (Rule 11; OJS, OMP; an HTML galley on OJS and OPS): as
written, the list under an HTML and an XML file and not under a PDF. Before
publishing, a galley's dependent row had "More Information", "Edit" and
"Delete"; after it, "More Information" alone, with "Search" left above the list.
Live-probed 2026-12-30 (Rule 11, a galley's window; OJS, OPS, two runs each; kept
scripts `K1/k1.js` and `K2/k2.js` under
`lines/stable-3_5_0/shared/playwright/checks/U46-stable-3_5_0/`), as the manager:
"Edit" on an XML galley showed "Dependent Files" with "Search", "Upload File" and
"No Files", as on an HTML galley; a PDF, a plain text file, a picture, a remote
galley and one without a file showed no such list. A file was uploaded into the
HTML galley's list, not into the XML one's.
A dependent file left behind by a cancelled HTML upload: note p.

<a id="fn-d13"></a>
**d13** — Live-probed 2026-09-23 (Rules 11, 16; OJS and OMP): the HTML file's
step 2 showed the "Dependent Files" list with "Search" and "Upload File"; the
wizard it opened was titled "Upload a Dependent File" with the dependent
components only; the image uploaded as "Image" was not a row of "Production
Ready Files". "Search" with "profile" left one row, "zzzz" gave "No Files", an
empty search restored the row. Deleting the HTML file logged the image's
deletion as well; the same HTML file uploaded again started with "No Files".
Live-probed 2026-12-30 (Rules 11, 16; OJS, OMP): the same; the search, note v15.

<a id="fn-v"></a>
**v** — `informationCenter.tpl`: tabs `submission.informationCenter.history`
("History", unless `removeHistoryTab`) then
`submission.informationCenter.notes` ("Notes"); `setupTemplate()` selects
tab index 0 unless `tab=notify|history` is passed, so the first tab,
History, opens. History grid columns `common.date`, `common.user`,
`common.event`; messages `submission.event.fileUploaded`,
`submission.event.revisionUploaded`, `submission.event.fileEdited`,
`informationCenter.history.notePosted`; `common.download` links (note r).
The filter form `eventLogGridFilter.tpl` (`allEvents`,
`submission.informationCenter.history.allEvents`) renders for manager,
site admin, sub-editor and assistant, but
`SubmissionFileEventLogGridHandler::loadData()` ignores the filter (A4).
Notes: `notes.tpl` / `notesList.tpl` / `note.tpl` (`informationCenter.noNotes`,
`informationCenter.deleteConfirm`, `common.delete`), `newNoteForm.tpl`
(`informationCenter.addNote` as label and button), messages
`notification.addedNote` / `notification.removedNote`;
`NewFileNoteForm` always shows "Earlier Revision Notes"
(`informationCenter.pastNotes`), listing the notes of
`sourceSubmissionFileId` (set by `Repository::copy()`). `NewNoteForm` has no
check on the note text (d14).
The wizard's step-2 save runs `edit()`, which logs
`submission.event.fileEdited`, hence the second row per upload; the name in
every row `edit()` writes is the one before that save (note r). The rows'
download links sit behind `EventLogGridRow`'s extras arrow (accessible name
"Settings"), and the filter form is collapsed behind "Search". Live-probed
2026-09-23 (Rules 13–14; all three apps): notes d3, d14, d16, d18; the empty
note (A10), the note text lost (A18) and the script failure (A17) in their
entries.
Live-probed 2026-12-30 (Rules 13 to 14a; three apps): as written. "Read More" on
a note that goes by its height, folded again at the next opening; a box of
spaces posted a note with no text; with text typed, "Close" and a press beside
the window dropped it unasked, and "Cancel" on the tab switch's question kept
the tab and the text. The rows' names and downloads: note v8.

<a id="fn-d3"></a>
**d3** — Live-probed 2026-09-23 (Rule 13; all three apps): "Date", "User"
("Mira Manager") and "Event", newest first; each message's words, a fresh
upload giving an upload row and a "The metadata for file…" row; a deleted note
kept its "Posted new note." row; a copy made through "Upload/Select Files"
started with one upload row by the copier. Each upload and revision row showed
"Download" only once its arrow was pressed. Which name and which version a
revision's row carries is this version's code (note r) and v8. The box sat
behind "Search" for the Journal Manager and the Section Editor; ticked and
searched, the same rows came back and the box folded away behind "Search" (A4;
still ticked, as the walks of 2026-10-02 read it, note f-a4).
Live-probed 2026-12-30 (Rule 13; three apps): the same rows; two written in the
same second can stand in either order. A copy's one row names whoever copied it
and gives the source's present version.

<a id="fn-d14"></a>
**d14** — Live-probed 2026-09-23 (Rule 14; all three apps): a file with no
notes read "There are no notes to display."; "Add Note" with the box empty
posted a note with no text (A10); "First check" posted a row with its writer
and date ("Mira Manager 2026-09-23 11:55 AM") and "Note posted."; the row's
"Delete" opened a window titled "Confirm" asking "Are you sure you wish to
delete this note?" with "OK" and "Cancel", and "OK" removed it with "Note
deleted.". Notes list oldest first.
Live-probed 2026-12-30 (Rule 14; three apps): the same, a file under "Dependent
Files" on OPS.

<a id="fn-d16"></a>
**d16** — Live-probed 2026-09-23 (Rule 13; all three apps): the title
"Information Center: article.pdf", following a rename or a revision; the tabs
"History" then "Notes", with "History" selected on landing.
Live-probed 2026-12-30 (Rule 13; three apps): the same.

<a id="fn-d18"></a>
**d18** — Live-probed 2026-09-23 (Rule 14; OJS and OMP): on a "Draft Files" copy the closed "Earlier Revision Notes" opened
the source's note ("admin admin 2026-09-23 11:49 AM · From submission") with
no "Delete", the copy's own list reading "There are no notes to display."; on
a file not copied (the original, a fresh upload, a production file) it opened "There are no notes to display."; no "Delete" on past notes
for the Journal Manager, the Section Editor or the Copyeditor.
Live-probed 2026-12-30 (Rule 14; OJS, OMP; OPS on a file not copied): the same; a
copy of a copy showed its own source's note alone.

<a id="fn-w"></a>
**w** — `FileManagerActions.fileSelectUpload()` opens the list's
`gridComponent` `selectFiles` (`EditorReviewFilesGridHandler`,
`FinalDraftFilesGridHandler`, `CopyeditFilesGridHandler`) in a modal titled
`uploadSelectTitleKey`; the window's grid is a
`SelectableSubmissionFileListCategoryGridHandler` subclass
(`ManageReviewFilesGridHandler`: add, view notes;
`ManageFinalDraftFilesGridHandler`, `ManageCopyeditFilesGridHandler`: add,
delete, view notes, edit), categories = accessible stages, filter
`editor.submission.fileList.includeAllStages`, rows `SubmissionFilesGridRow`
(`FileInfoCenterLinkAction` "More Information", `EditFileLinkAction`
"Edit", `DeleteFileLinkAction` "Delete"), name column
`FileNameGridColumn` with `DownloadFileLinkAction`. OK copies through
`ManageSubmissionFilesForm` (`Repository::copy()` sets
`sourceSubmissionFileId`). The per-stage behavior is the review-stage and
copyediting specs' (their Rules 8 and 5).
The rows of another stage act through the window's own grid, which the app
refuses for them (A19). Live-probed 2026-09-23 (Rule 15; OJS and OMP): the
three windows listing the stage's files under its name with tick boxes (a
round's files arriving ticked); the all-stages box adding OJS "Submission,
Review, Copyediting, Production" (OMP "Submission, Internal Review, External
Review, Copyediting, Production") for the Journal Manager, nothing for the
Copyeditor (which stages the Section Editor gets: v6); the link "Upload File" in the Copyediting windows and "Upload Review File" in
"Files for Review"; "OK" copying "Submission Files" 172 to "Draft Files" 184
with 172 kept (OMP 126 to 137); "Cancel" copying nothing; on the own stage
"More Information" and "Edit" working.
Live-probed 2026-12-30 (Rule 15; OJS, OMP): the three windows, their links and a
file copied as written; the row entries on the window's own stage worked; "Close"
and Escape close the window and copy nothing. The stages by role: note v6;
another stage's file: note f-a19.

<a id="fn-x"></a>
**x** — `SubmissionFilesGridHandler::getFilterForm()` →
`filesGridFilter.tpl` (a search box, a column select with "Name",
`common.search`), collapsible (`GridHandler::isFilterFormCollapsible()`
true); `SubmissionFilesGridDataProvider` keeps rows whose name contains the
text. Live grids of this kind: the dependent files grid (this spec), the
reviewer's files (`ReviewerReviewFilesGridHandler`,
`ReviewerReviewAttachmentsGridHandler`, the reviewer's-review spec),
`EditorReviewAttachmentsGridHandler` in the editor's window of a review
(`readReview.tpl`) and `LimitReviewFilesGridHandler` in the reviewer's "Edit"
window (the reviewer-management spec), and `QueryNoteFilesGridHandler` in a
discussion's forms (`queryForm.tpl`, `queryNoteForm.tpl`; *Discussions*, its
Rule 14, driven on this version 2026-12-29).
Live-probed 2026-09-23 (Rule 16; OJS and OMP): the "Dependent Files" list
(note d13) and the "Files To Be Reviewed" list of the editor's reviewer "Edit"
and "Add Reviewer" windows narrowed on "notes" and gave "No Files" on "zzzz";
the reviewer's grid sent `search=notes` and `search=zzzz` and answered both
rows each time (A20).
The date and component: `FileDateGridColumn` prints the file's `updatedAt`,
`FileGenreGridColumn` its component; the headings "Name", "Date" and
"Component" are in the page for a screen reader only. Live-probed 2026-12-23
(Rules 16, 16a; OJS and OMP, two runs each; "Dependent Files" of a galley's
"Edit" on OPS too): the date and component on every row of the lists named,
"Reviewer Files" with a date and an empty component. Six files whose dates
were set apart in the database (uploaded 5 December 2026, changed 10 December)
read 2026-12-05 in "Files for Review" and "December 10, 2026" in "Files To Be
Reviewed"; no change made on a screen was driven to part the two dates. The
search of "Reviewer Files" was not driven.
Live-probed 2026-12-30 (Rules 16 to 16d; OJS, OMP; OPS on "Dependent Files" and
"Attached Files"): every list named, its row and its arrow as written; note v15.
A rename or a revision made on screen moved the date in "Files To Be Reviewed"
and not in "Files for Review"; a note moved neither. The date's colour was read
at 0, 7, 8, 28, 29 and 60 days, the ages set in the database ("Files To Be
Reviewed" on OJS and OMP, a galley's "Dependent Files" on OPS). "More
Information" from "Files To Be Reviewed" loaded its "History" for the Journal
Manager and the Section Editor.

<a id="fn-y"></a>
**y** — `PKP\submissionFile\Repository`: `add()` logs
`submission.event.fileUploaded` on the file and, on the submission,
`submission.event.fileRevised` ("Revision "{$filename}" was uploaded for
file {$submissionFileId}.", event type revision upload) even for a new
file (d20); `edit()` logs `submission.event.revisionUploaded` or
`submission.event.fileEdited` on both, with the file's data as it was before
the edit (note r); `delete()` logs `submission.event.fileDeleted` on both.
`add()` on a review revision updates the round status and the authors'
pending-revisions notifications and, when the uploader is an assigned author,
calls `notifyEditorsRevisionsUploaded()` (the review-stage spec's email).
`edit()` sends no email, but a new version of a listed file (Rule 8) moves the
round's text all the same, seen at step 1 (v17); the wizard's step 2 then runs
`saveMetadata()`, which updates the notifications and, for a file in a review
round, deletes the authors' `NOTIFICATION_TYPE_EDITOR_DECISION_PENDING_REVISIONS`
rows, whoever saves (v17). No other mailable is sent from these paths.
`cancelFileUpload()` recomputes nothing on the round (A35).
Live-probed 2026-09-23 (Side effects; all three apps): note d20 for the log
lines. The Author's upload to "Revisions Uploaded" sent the assigned Section
Editor one "Revised Version Uploaded" email, none to the unassigned Journal
Manager, moved the round from "Revisions have been requested." to "Revisions
have been submitted and a decision is needed." and cleared the Author's task
"Revision required." (OMP "Revisions to consider in External Review."). No
email reached anyone for an editor's uploads, a copy, a revision through
"Upload/Select Files", a rename, deletes, notes, downloads or an OPS "Change
File"; notes changed nobody's Tasks count.
Live-probed 2026-12-30 (Side effects; three apps where the surface is): the lines
as written; no email but the Author's new file's, and no task from a note. The
round: note v17.

<a id="fn-d20"></a>
**d20** — Live-probed 2026-09-23 (Side effects; all three apps): in the
"Activity Log & Notes" window, an upload logged "Revision "article.pdf" was
uploaded for file 182." (A22) plus a "The metadata for file "article.pdf" was
edited by …" line; a revision "A file revision "…" was uploaded for
submission 387 by …"; a rename "The metadata for file "…" was edited by …"; a
delete "A file "notes.md" was deleted for submission 387 by …"; a note
nothing. The names a revision's and a rename's lines carry on this version:
note r and v8.
Live-probed 2026-12-30 (Side effects; OJS, OMP, OPS): the same, with a line of its
own for a deleted file's dependent file and none for its copy.

<a id="fn-z"></a>
**z** — Defaults: `registry/genres.xml` per app (installed by
`GenreDAO::installDefaults()`, sequence in file order; OMP lists `OTHER`
twice, so its one "Other" sits last). Categories: OJS/OPS `SUBMISSION`
document, `RESEARCHINSTRUMENT`…`SOURCETEXTS` and `OTHER` supplementary
content, `MULTIMEDIA` document + dependent, `IMAGE` artwork + dependent,
`STYLE` document + dependent; OMP `APPENDIX`, `BIBLIOGRAPHY`, `GLOSSARY`,
`INDEX`, `PREFACE` document + supplementary flag, `MANUSCRIPT`, `CHAPTER`
document, `PROSPECTUS`, `OTHER` supplementary content, `TABLE`, `FIGURE`,
`PHOTO`, `ILLUSTRATION` artwork, `IMAGE` artwork + dependent, `STYLE`
document + dependent. Required: `SUBMISSION` / `MANUSCRIPT`. Genre form:
`genreForm.tpl` (`manager.setup.genres.label` "File Type",
`manager.setup.genres.metatadata` "File Metadata" with `submission.document`,
`submission.art`, `submission.supplementary`,
`manager.setup.genres.submitRequired.label` "Require with Submissions").
Tab: `management/workflow.tpl` `grid.genres.title.short` "Components",
grid title `grid.genres.title` per app. `showEnsuringLink`:
`PKPReviewSetupForm`; the review-setup spec owns the box. Guidance:
`SubmissionGuidanceSettings` `uploadFilesHelp`, default
`default.submission.step.uploadFiles`. Upload limit:
`Application::getIntMaxFileMBs()` (the wizard panel) and plupload's
`UPLOAD_MAX_FILESIZE` (the legacy wizard), from PHP's configuration.
Live-probed 2026-09-23 (Settings; all three apps): the "Components" tab and
its list titles; the defaults in the order given, OMP with one "Other", last;
the component forms' "File Type" and "File Metadata" defaults as listed; each
other end on a scratch journal (a component made dependent leaving the panel,
the radios and the upload lists for "Upload a Dependent File"; one unticked on
both boxes offered as a panel link with the filled badge; the "File Metadata"
deciding step 2's fields whatever the boxes; a component made required
stopping "Submit"; a removed one gone everywhere). The anonymizing box on
Review › "Reviewer Guidance" (none on "Setup"), unticked by default; OPS's
Workflow tabs have no "Review". The guidance defaults verbatim and a custom
text shown in the author's step. The probe servers' PHP limit is 100M.
Live-probed 2026-12-30 (Settings; three apps where the surface is): the
components, their forms' defaults and each other end, the anonymizing link, the
guidance and the languages as written, on a seeded journal and on one made on
"Create Journal" ("Create Press", "Create Server"). The upload limit: note
f-a21.

<a id="fn-s0"></a>
**s0** — Accounts: `users.md` (the seeded roster; `admin`/`admin`, everyone
else their username twice; throwaway accounts the username twice). Files:
`apps/<app>/playwright/fixtures/files/` (`article.pdf`, `article.docx`,
`notes.md`, `article.html` and `profile-image-400.png` on OJS and OMP; `preprint.pdf`,
`preprint.docx` and `replacement.pdf` on OPS). A scenario's starting files are seeded through the scenario API:
`files[]` (OJS and OMP; OPS refuses it) puts files on "Submission Files" with
their component (`genre`, default the first main-work component), uploader
and note, `reviewRounds[].files[]` on a round's "Files for Review", given to
the round's seeded reviewers, and `galleys[]` a galley's file; every other
file in a scenario is uploaded on screen. Where each scenario runs: 1–4, 7, 9 and 12
and all of 8 but its second submission on the seeded journal or press `publicknowledge`,
submissions from `POST scenarios/submission` with submitter `author.alex`
(on the press `series: 'monographs'`, so the series' editors are assigned
automatically as on the journal's section ART); 5, 6, 10, 13 and the second submission of 8
on scratch contexts from `POST scenarios/context`; 11 on the seeded preprint
server. On the seeded contexts the Journal Manager is `manager.maya`, the Editor
`editor.diana`, the Section Editor `sectioneditor.ana` (assigned
automatically), the Reviewer `reviewer.julia`, the Author `author.alex`.
Recipes: 1 — `files: [{file: 'article.pdf'}, {file: 'article.docx'}]`, read as `manager.maya` then
`sectioneditor.ana`; the seeded files are numbered in the order given, so the
Word file stands first. 2 — `files: [{file: 'article.pdf'}]`, as `manager.maya`. 3 —
`files: [{file: 'article.pdf'}, {file: 'article.docx'}]`, as `manager.maya`; the files are the
submitter's, so nobody renamed them; the rows "Cancel" leaves are counted, never
read, since their number is a fault's. 4 — `files: [{file: 'article.pdf'},
{file: 'notes.md', genre: 'Research Instrument'}, {file: 'article.docx'}]`
(`'Prospectus'` on the press) beside a seed with no `files`. 5 — a scratch journal or press with throwaway
`manager` and `author` users, the author as submitter,
`files: [{file: 'article.html'}, {file: 'article.pdf'}]`; the Activity Log is the workflow header's "Activity
Log" window. 6 — a scratch journal or press with throwaway `manager`, `author`
and `copyeditor` users, the author as submitter,
`decisions: ['skipExternalReview']`,
`files: [{file: 'article.pdf', note: 'Check figure 2.'}]` (the note's writer reads
"admin admin"), `participants: [{username, role: 'copyeditor'}]` with the throwaway
copyeditor; "Draft Files" starts empty since seeded submissions carry no
Copyediting files. 7 — `decisions: ['sendExternalReview']`, `participants:
[{username: 'sectioneditor.ravi', role: 'sectionEditor'}]`, `files: [{file:
'article.pdf'}, {file: 'notes.md', uploader: 'sectioneditor.ravi'}]`, and a
second seed with `decisions: ['sendExternalReview', 'accept']` and no `files`,
read as `author.alex`, the last two bullets as `manager.maya`; the discussion is
opened on screen and left by "Cancel", never saved. 8 — `decisions:
['sendExternalReview']`, `reviewRounds: [{files: [{file: 'article.pdf'}],
reviewers: [{username: 'reviewer.julia', status: 'accepted'}]}]` on
`publicknowledge`, whose "Default Review Mode" is "Anonymous
Reviewer/Anonymous Author" (seed-facts); the second submission on a scratch
journal created with `review: {defaultReviewMode: 'open'}` and throwaway
`author`, `sectionEditor` and `externalReviewer` users, the same seed shape with the
throwaway author as submitter, the throwaway reviewer on the round and
`participants: [{username, role: 'sectionEditor'}]`, since a scratch journal assigns
no editor by itself; "Request Revisions" is recorded on screen after the
Section Editor's upload, so that the file is older than the request, and the
mail catcher is read by the throwaway Section Editor's address before the Author's
upload (none) and after it (one); the reviewer's
download name on the seeded journal starts with the acronym "JPK" ("PKP" on
the press); the reviewer picked in 8's "Add Reviewer" is `reviewer.paul`, and
"Cancel" leaves the round as seeded; the fleets run at UTC, where the dates
of 5 and 8 are right (A32); the step-1 "Close" of 8's "The Reviewer's own file closed on
step 1" is pressed as `reviewer.julia` on `publicknowledge`, and that
nothing asks is read from the run's browser dialogs, none of which fires. 9 — a `submitted: false` draft of `author.alex` with no files; the
wizard opens on "Details", after a reload too, and "Continue" leads to "Upload
Files"; the test continues through the other steps
to "Review" and ticks what that step asks before "Submit", as the
submission wizard spec's scenarios do; "Cancel upload" is pressed on a
throttled upload. 10 — a scratch journal or press created with `review:
{showEnsuringLink: true}` and `components: {'Survey Data': {metadata:
'supplementary'}, 'Transcripts': false}` (`'Glossary': false` on the press),
a throwaway `manager` and `author`; one submitted seed and one with
`decisions: ['skipExternalReview', 'sendToProduction']`; the second journal with
`components` naming every other component of the install's list as `false`, a
throwaway `author` and their `submitted: false` draft. 11 — a submitted
preprint of `author.alex` with `galleys: [{label: 'PDF', file: 'preprint.pdf'}]`, read as
`manager.maya` and, for the refusal, as `author.alex`; the seeded galley's file is
`admin`'s and never renamed, so the manager's "Cancel" puts it back (Rule 9); no
discussion is saved. 12 — `files: [{file: 'article.pdf'}]`, as `editor.diana`;
each edit is replayed in that session with the workflow page's CSRF token
(patterns.md "A request replayed in a role's session") at
`submissions/{id}/files/{fileId}?stageId=1`, the first with
`{name: {en: 'API rename'}, fileStage: 10}` (Production Ready Files), the
second with `{name: {en: 'API rename 2'}, assocType: 520, assocId: 1}`, in
the shape of the requests the claim check sent (note d23). 13 — a scratch
journal or press with throwaway `editor` and `author` users (a roster account is
never given a key); the editor signs in once and presses "Create API Key" on the
Profile › "API Key" tab, as *User profile* scenario 9 does, the key read from the
box (the fleets' config sets `api_key_secret`); one submitted seed with the
throwaway author as submitter and `files: [{file: 'article.pdf'}]`; {id} and
{fileId} may be read from the seed's response (`submissionId`,
`files[].submissionFileId`, the numbers the screen shows); each request with the
token is sent from a new request context that carries no cookie, "no file" is a
body that is not the fixture's bytes, and what each address answered is note v14's.
The recipe is the tooling's: no screen shows it.
Live-probed 2026-09-23: the claim check seeded its submissions through these
keys on all three apps, OPS refusing `files[]`. On this version the claim check of
2026-12-30 seeded through them too, the one-component journal of 10 and a round with
revisions requested among them.

<a id="fn-a1"></a>
**f-a1** — Note s: `findMatchedLogEntry()` asks one log entry for the
original uploader's username, the stored name and the file id, while an entry
names whoever acted and the name before the save. A galley of PKP's 3.5 test
data stores its name with an empty French one, which no entry of its author's
holds. Walked on this version 2026-12-09 (OJS `de74352074`, OMP `f9910f58e`,
OPS `d32fe2c0b1`, lib/pkp `ce61febf00`): `dbarnes` renaming, revising and
cancelling on OJS submission 4 and OMP submission 3, and "Change File" ›
"Cancel" on OPS preprint 1's "PDF"; `cancel-file-upload` answered
`{"status":false,"content":"","elementId":"0","events":[]}`. Upstream issue
pkp/pkp-lib#13286, open for this version.
Live-probed 2026-12-30 (OJS, OMP lists; OJS, OPS galleys): refused after every
rename, for the administrator, the manager, an Editor, a Production Editor, the
Section Editor and the Funding coordinator, on every list; on somebody else's
revision left at step 1 or 2; and with two submission languages on every file
whose step 2 was saved. Restored: a file as its Author submitted it, a new file
left at "Close", a file named back to its old name, and every file for its
uploader. Cause and readings: notes s, v9, v10.
Issue report: [pkp-e2e#1222](https://github.com/pkp/e2e/issues/1222) ([docs/issues/pkp-lib-13286-revision-upload-cancel-keeps-new-file.md](../../../../docs/issues/pkp-lib-13286-revision-upload-cancel-keeps-new-file.md)).

<a id="fn-a2"></a>
**f-a2** — Note d. Live-probed 2026-09-23 (d1; OJS and OMP): on "Submission
Files" and on "Revisions Uploaded" the Author's "Update File Details" (this
version's "Edit") on a file an editor uploaded opened "Edit a file" with the one line "The current
role does not have access to this operation." and the header "Close". On a
round with revisions requested the manager's file in "Revisions Uploaded" was
refused the same way, so `SubmissionFileRequestedRevisionRequiredPolicy` does
not open another's file to the Author. Walked on this version 2026-10-02
(OJS `091fb65453`, OMP
`9c5e24246`, lib/pkp `cf3f984335`), with the entry named "Edit".
Live-probed 2026-12-30 (OJS, OMP): the same on both lists, with revisions
requested and without; "Delete" in note g.
Issue report: [pkp-e2e#528](https://github.com/pkp/e2e/issues/528) ([docs/issues/U36-A2-author-update-file-details-offered-then-refused.md](../../../../docs/issues/U36-A2-author-update-file-details-offered-then-refused.md)). The refusal while revisions are requested: [pkp-e2e#527](https://github.com/pkp/e2e/issues/527) ([docs/issues/U36-A2-author-refused-on-editors-revision-file.md](../../../../docs/issues/U36-A2-author-refused-on-editors-revision-file.md)).

<a id="fn-a3"></a>
**f-a3** — Note e; `FileManagerConfigurations` grants `FILE_SEE_NOTES` to
`ROLE_ID_ASSISTANT` on every workflow namespace. Live-probed 2026-09-23 (d2;
OJS and OMP; Copyeditor, Layout Editor, Proofreader): "Loading" after 10 s;
the History grid's `fetch-grid` answered `status:false` "The current role does
not have access to this operation.", which the tab never shows. Their notes
posted with "Note posted.". Live-probed 2026-10-02 (OJS and OMP, this version
included, OJS `091fb65453`, OMP `9c5e24246`, lib/pkp `cf3f984335`;
the Copyeditor on "Copyedited Files"): at each opening two browser alerts,
the refusal's text and then "undefined" (A27), before "Loading". Seen on this
version again 2026-12-29 (note d2).
Live-probed 2026-12-30 (OJS, OMP): the seven assistant roles, on every list of
theirs (note e). OPS's one role of that level, "Editorial Board Member", belongs
to no stage. Test run 2026-12-30 (scenario 6; OJS, OMP): the refused `fetch-grid`,
answered 200, also left "PHP Warning: foreach() argument must be of type
array|object, null given" in the server's log, from
`SubmissionEventLogGridHandler::authorize()`, which walks the reader's stages
after the refusal has left them unset; the screen shows nothing of it.
Issue report: [pkp-e2e#531](https://github.com/pkp/e2e/issues/531) ([docs/issues/U36-A3-assistant-file-history-keeps-loading.md](../../../../docs/issues/U36-A3-assistant-file-history-keeps-loading.md)).

<a id="fn-a4"></a>
**f-a4** — Note v. Live-probed 2026-09-23 (d3; all three apps; Journal
Manager, Section Editor, Moderator): the filter form hidden until "Search";
the POST to `submission-file-event-log-grid/fetch-grid` carried `allEvents=on`
and returned the same rows (eight on an OJS file; on a copy the same three,
none of its source's), and the form came back collapsed. Live-probed 2026-10-02
(OJS and OMP, this version included, commits in note f-a2; `dbarnes` on a "Files for Review" copy): the
tick alone sent the reload, `allEvents=on`, answered `status: true` with the
same single row, and after it the box was hidden behind "Search", still
ticked. `eventLogGridFilter.tpl`'s form lacks the `filter` class the grid's
script looks for, so the reload never reopens it (the gap the Roles
configuration A9 report, pkp-e2e#442, names and its fix leaves out).
Live-probed 2026-12-30 (three apps): one row before and after on a copy whose
source had two; on OPS the file's own rows again.
Issue report: [pkp-e2e#532](https://github.com/pkp/e2e/issues/532) ([docs/issues/U36-A4-history-prior-versions-box-changes-nothing.md](../../../../docs/issues/U36-A4-history-prior-versions-box-changes-nothing.md)).

<a id="fn-a5"></a>
**f-a5** — Note o: `fileUploadForm.tpl` prints `{$revisedFileName}` under
`submission.submit.currentFile`; no PHP in lib/pkp or the three apps assigns
it (grep, 2026-09-23). Live-probed 2026-09-23: note d4.
Live-probed 2026-12-30 (OJS, OPS): note v10; a press's "Change File" on a format
showed a component list and no "Current file".
Issue report: [pkp-e2e#533](https://github.com/pkp/e2e/issues/533) ([docs/issues/U36-A5-galley-change-file-names-no-current-file.md](../../../../docs/issues/U36-A5-galley-change-file-names-no-current-file.md)).

<a id="fn-a6"></a>
**f-a6** — Production-stage claim check, 2026-09-19 (K2, OJS and OMP): the
"Production Ready Files" rows' menu buttons carry no file name in their
accessible name, so rows were told apart by position. Code: note j.
Live-probed 2026-09-23 (Rule 2; OJS and OMP): every row's button named "More
Actions" on every list and for every role; the file name cell is a row header
holding the link.
Live-probed 2026-12-30 (OJS, OMP): the same.

<a id="fn-a7"></a>
**f-a7** — Note c: the Author's Vue permissions on `WORKFLOW_REVIEW_REVISIONS`
include upload with no round check (note b), while
`SubmissionFileStageAccessPolicy` allows the revision stage only after a
revisions decision. Live-probed 2026-09-23 (Actors row 2; OJS and OMP): on a
round awaiting reviewers ("Awaiting responses from reviewers.") the Author had
"Upload" above "Revisions Uploaded" and no "Upload revisions"; "Upload" opened
"Upload Review File" with "You are not allowed to add and edit these files."
and "Close" alone, and the list stayed "No Items". Seen again from the review
stage's side the same day. Probed again 2026-11-13 on OJS and OMP
(scratch journal and press, two runs each, claim check K13a of *Review stage
& rounds*): the refusal on a round with no reviewer and on one whose reviewer
had completed with no decision (`start-wizard?fileStage=15…` answered 200 with
the refusal, the list still "No Items"); after "Accept Submission" the same
"Upload" opened the three-step wizard and the file completed into "Revisions
Uploaded" (a stored row in file stage 15 uploaded by the Author), listed in
the editor's view of the round too, while "Upload revisions" stayed absent.
Live-probed 2026-12-30 (OJS, OMP): note c.
Issue report: [pkp-e2e#534](https://github.com/pkp/e2e/issues/534) ([docs/issues/U36-A7-author-revisions-upload-offered-then-refused.md](../../../../docs/issues/U36-A7-author-revisions-upload-offered-then-refused.md)).

<a id="fn-a8"></a>
**f-a8** — Note o. Live-probed 2026-09-23 (OJS and OMP): one list's revise
options read "article.pdf", "article.pdf", "close-step1.pdf",
"close-step1.pdf".
Live-probed 2026-12-30 (OJS, OMP): two "article.pdf" entries read the same.

<a id="fn-a9"></a>
**f-a9** — Note o. Live-probed 2026-09-23 (OJS, OMP, OPS): the accessibility
snapshot of step 1 before a component was chosen held two unnamed comboboxes,
"Drag and drop a file here to begin upload", the button "Upload File" and the
button "Choose File", while the screenshot showed no box.
Live-probed 2026-12-30 (OJS, OMP; OPS on a new galley): the same, the message
staying about 6.5 seconds and nothing stored; OPS's galley wizard has the one
drop-down.
Issue report: [pkp-e2e#536](https://github.com/pkp/e2e/issues/536) ([docs/issues/U36-A9-upload-window-hidden-box-read-by-screen-reader.md](../../../../docs/issues/U36-A9-upload-window-hidden-box-read-by-screen-reader.md)). The unnamed drop-downs: [pkp-e2e#535](https://github.com/pkp/e2e/issues/535) ([docs/issues/U36-A9-upload-window-drop-downs-unnamed.md](../../../../docs/issues/U36-A9-upload-window-drop-downs-unnamed.md)).

<a id="fn-a10"></a>
**f-a10** — Note v (`NewNoteForm` has no check on the text). Live-probed
2026-09-23 (d14; all three apps): an empty note row "Mira Manager 2026-09-23
11:57 AM · Delete", "Note posted.", and a "Posted new note." row in "History".
Live-probed 2026-12-30 (three apps): the same in both windows; on OPS in "Notes" of
a file under an HTML galley's "Dependent Files"; a box of spaces alone the
same.
Issue report: [pkp-e2e#521](https://github.com/pkp/e2e/issues/521) ([docs/issues/U36-A10-add-note-empty-box-posts-empty-note.md](../../../../docs/issues/U36-A10-add-note-empty-box-posts-empty-note.md)).

<a id="fn-a11"></a>
**f-a11** — Note k. Live-probed 2026-09-23 (OJS and OMP): "Other" › "Save"
with no radio chosen showed the message with the panel still open; the save, a
POST to `…/api/v1/submissions/{id}/files/{fileId}?stageId=1` with a PUT
override, answered 500.
Live-probed 2026-12-30 (OJS, OMP): the same, the server answering 500; with one
component enabled the row arrives with it.
Issue report: [pkp-e2e#522](https://github.com/pkp/e2e/issues/522) ([docs/issues/U36-A11-wizard-file-edit-save-no-component-server-error.md](../../../../docs/issues/U36-A11-wizard-file-edit-save-no-component-server-error.md)).

<a id="fn-a12"></a>
**f-a12** — Note h (`Str::kebab()`). Live-probed 2026-09-23: note d19.
Live-probed 2026-12-30 (OJS, OMP): the same in English, French
("64--fichiers-de-la-soumission.zip") and Russian ("64-файлыматериала.zip").
Issue report: [pkp-e2e#523](https://github.com/pkp/e2e/issues/523) ([docs/issues/U36-A12-download-all-files-zip-name-two-hyphens.md](../../../../docs/issues/U36-A12-download-all-files-zip-name-two-hyphens.md)).

<a id="fn-a13"></a>
**f-a13** — Note g (`source_submission_file_id` `ON DELETE CASCADE`).
Live-probed 2026-09-23 (OJS and OMP): deleting the "Submission Files"
originals 128 and 129 emptied their "Draft Files" copies 131 and 132 ("Draft
Files" reading "No Items"); on OMP deleting 58 removed its copy 68; the
Activity Log had deletion lines for the originals only. *Copyediting stage*'s
A8 saw it from "Copyedited Files" to "Draft Files", on this version too,
2026-12-29, for every copy of a deleted file
(`lines/stable-3_5_0/shared/playwright/checks/U32-stable-3_5_0/K3/k3.js`,
part `delete`).
Live-probed 2026-12-30 (OJS, OMP): "OK" also emptied the copies on "Copyedited
Files" and "Files for Review"; the deletion of a copy left the original.

<a id="fn-a14"></a>
**f-a14** — Note p. Live-probed 2026-09-23 (OJS three runs, OMP one): after
"Change File" the screen posted `delete-file` for the first upload, answered
`status:false` "The current user is not authorized to access the specified
submission file." (HTTP 200); after "Complete" the list held "change-first.pdf
… Research Instrument" beside the renamed second file.
Live-probed 2026-11-27 (OJS and OMP, two runs): the same refused
`delete-file` (`status:false`, no `submissionFileId` sent, no notice, no
dialog) for the Journal Manager, the assigned Section Editor (Series Editor
on OMP) and the assigned Funding coordinator on "Submission Files", the
Author on "Revisions Uploaded" with revisions requested, and an external
Reviewer on step 3's "Upload File"; each refusal logged
`PHP Warning: Undefined array key "submissionFileId"` in
`PKPManageFileApiHandler::authorize()`. After "Complete" or the header
"Close", both files were listed, on the same page and after a reload (the
reviewer's "Close": after a reload, Rule 6); after "Cancel"
(`cancel-file-upload` answering `status:true`) the first was listed alone.
The reviewer's leftovers showed in "Reviewer Files" with an empty
"Component", the row offering "Edit" and "Delete" before the review was
submitted, and, once it was, among the files of the editor's window of the
review under "Reviewer Files". Seen on this version 2026-12-29 in the
reviewer's upload window: "Change File" leaves the first file in the list
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K4/k4.js`).
Live-probed 2026-12-30 (OJS, OMP, for the manager, the Author and the Reviewer;
"Cancel" as an Editor, a Section Editor and a Funding coordinator too): the same.
A new galley's wizard on OJS and OPS: after "Change File" and "Complete" the
galley had the second file, the first was still stored and the list had one
row.
Issue report: [pkp-e2e#524](https://github.com/pkp/e2e/issues/524) ([docs/issues/U36-A14-change-file-keeps-first-upload.md](../../../../docs/issues/U36-A14-change-file-keeps-first-upload.md)).

<a id="fn-a15"></a>
**f-a15** — Note n. Live-probed 2026-09-23 (OJS twice, OMP once): "2. Review
Details" pressed on "3. Confirm" reopened step 2 with the name box, its button
reading "Complete"; pressing it posted `save-metadata` with the new name and
showed "File Added" in the window, still open; the list then read "Back at
step two.pdf".
Live-probed 2026-12-30 (OJS, OMP): the same.
Issue report: [pkp-e2e#525](https://github.com/pkp/e2e/issues/525) ([docs/issues/U36-A15-upload-wizard-reopened-step-complete-does-not-close.md](../../../../docs/issues/U36-A15-upload-wizard-reopened-step-complete-does-not-close.md)).

<a id="fn-a16"></a>
**f-a16** — Notes l and p. Live-probed 2026-09-23 (d4; OJS and OPS, two runs):
"Close" after the upload sent only the upload and raised no question, and the
Preview's galley download served "replacement.pdf"; "Cancel" sent
`cancel-file-upload` (`status:true`) and the download served the original.
Live-probed 2026-12-30 (OJS, OPS): the same at steps 1, 2 and 3 with nothing typed,
no question at the next reload either.

<a id="fn-a17"></a>
**f-a17** — A "Download" is a `PostAndRedirectRequest`, whose `finishCallback_()` runs after
2,000 ms, redraws the list and looks for the handler of the link pressed; a second
press inside that time finds the link already replaced. Live-probed 2026-12-30
("History" on three apps, "Review Files" on OJS and OMP): the page error "There is
no handler bound to this element!" after two downloads at once, in either order,
the window closed or not, both files saved; none after one download, one and
"Close", one and a change of tab, or two five seconds apart. The older reading,
2026-09-23 on OJS and OPS, laid it to closing the window. The library lists have
the same timer:
[docs/issues/U39-A9-A12-library-download-redraws-list.md](../../../../docs/issues/U39-A9-A12-library-download-redraws-list.md),
which names these lists from the code.

<a id="fn-a18"></a>
**f-a18** — Note v. Live-probed 2026-09-23 (Rule 14a; the tab switch on all
three apps, the close on OJS and OMP): the tab switch raised the browser's
question and, accepted, left the box empty; closing the window with text typed
raised nothing, and the next navigation raised a leave-page question (the
navigation stopped when it was dismissed, went on when accepted); "Notes" then
read "There are no notes to display.". "Edit a file" with a changed name and
"Cancel" raised no question and kept the old name.
Live-probed 2026-12-30 (three apps): the same; a press beside the window dropped
the text as "Close" did.

<a id="fn-a19"></a>
**f-a19** — Note w. Live-probed 2026-09-23 (OJS and OMP; the "Draft Files",
"Copyedited Files" and "Files for Review" windows, OMP's internal round too):
"More Information" raised two browser alerts and still read "Loading" after 10
s; "Edit" showed the refusal; `delete-file?…&stageId=4` answered
`status:false` "The current role does not have access to this operation.", the
dialog still spinning after 13 s and "notes.md" still in "Submission Files"
(twice per app). Walked on this version 2026-10-02 (commits in note f-a2): the
same, "OK" and "Cancel" of the "Delete" question staying greyed out, the
Escape key closing it; seen again 2026-12-29 (*Copyediting stage*, its Rule 5).
Live-probed 2026-12-30 (OJS, OMP; the three windows, a press's internal round's
too; a Submission and a Production file): the refusals as written for the Journal
Manager, the Editor and an assigned Production editor; the Section Editor's
sentence; the Funding coordinator, whose window has "More Information" alone,
read the manager's. A note added behind the two alerts stood on the file in its
own list. The administrator's "Delete" on a "Submission Files" file in the
"Draft Files" window took the file and its copies.
Issue report: [pkp-e2e#526](https://github.com/pkp/e2e/issues/526) ([docs/issues/U36-A19-select-files-other-stage-row-actions-refused.md](../../../../docs/issues/U36-A19-select-files-other-stage-row-actions-refused.md)).

<a id="fn-a20"></a>
**f-a20** — Note x. Live-probed 2026-09-23 (OJS and OMP): the reviewer's grid
sent `search=notes` and `search=zzzz` and answered both rows each time; the
same searches in the editor's reviewer "Edit" window answered one row and
none. Seen on this version 2026-10-02 (commits in note f-a2) and 2026-12-29
(`lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K2/k2.js`).
Live-probed 2026-12-30 (OJS, OMP): steps 1 and 3, "notes", "NOTES" and "zzzz" kept
both files; the working lists in note v15.
Issue report: [pkp-e2e#529](https://github.com/pkp/e2e/issues/529) ([docs/issues/U36-A20-reviewer-review-files-search-keeps-every-file.md](../../../../docs/issues/U36-A20-reviewer-review-files-search-keeps-every-file.md)).

<a id="fn-a21"></a>
**f-a21** — Note k. Live-probed 2026-09-23 (OJS and OMP; probe servers with
PHP `upload_max_filesize` and `post_max_size` at 100M): the 100 MiB file's
POST to `…/api/v1/submissions/{id}/files` answered 500, the server log reading
"POST Content-Length of 104857994 bytes exceeds the limit of 104857600 bytes":
the form fields push the request past the limit the panel's size check
compares against.
Live-probed 2026-12-30 (OJS, OMP; the "Logo" box on OPS too), on servers of the
script's own with 8 MiB per file and per request, and with 8 and 4 MiB: `POST
…/api/v1/submissions/{id}/files` answered 500 and the row read "The POST data is
too large."; `POST …/api/v1/temporaryFiles` answered 500 and the "Logo" box
showed a red mark with no text. "Invalid JSON response from server." came in both
places only on a server set to print PHP's own errors, which is what the older
probe read. With a larger request limit the file was stored (note k).
Issue report: [pkp-e2e#373](https://github.com/pkp/e2e/issues/373) ([docs/issues/U09-A18-picture-over-request-limit-server-error.md](../../../../docs/issues/U09-A18-picture-over-request-limit-server-error.md)), the server error.
Issue report: [pkp-e2e#495](https://github.com/pkp/e2e/issues/495) ([docs/issues/U36-A21-exact-limit-file-passes-size-check-then-refused.md](../../../../docs/issues/U36-A21-exact-limit-file-passes-size-check-then-refused.md)), the file passing the size check.

<a id="fn-a22"></a>
**f-a22** — Note y: `add()` logs `submission.event.fileRevised` on the
submission even for a new file. Live-probed 2026-09-23 (d20; all three apps):
a fresh upload 182 logged "Revision "article.pdf" was uploaded for file 182.";
every production upload the same; OPS's seeded galley file "Revision
"preprint.pdf" was uploaded for file 6.".
Live-probed 2026-12-30 (three apps): the same.

<a id="fn-a24"></a>
**f-a24** — Note s: window B's request names window A's upload as its
original, and once A's "Cancel" has deleted that file the `in_array()` check
on the file's revisions refuses B's. Walked on this version 2026-12-08 (OJS
`2a8ff45160`, OMP `a8787f4f6`, OPS `92278a87ad`, lib/pkp `c9944f479a`), OJS
and OMP "Submission Files": B cancelled first, both windows closed and the
list read the original; A cancelled first, A closed with the original back and
B's answered `status:false`. On OPS both were refused on a galley its author
uploaded, for A1's reason. Which file a second pick then "Cancel" leaves was
walked the same day (Rule 9b): the original, on the OJS and OMP lists and an
OJS galley.
Live-probed 2026-12-30 (OJS, OMP): note v11.
Issue report: [pkp-e2e#1162](https://github.com/pkp/e2e/issues/1162) ([docs/issues/2026-09-27-pkp-lib-13288-two-windows-cancel-fails.md](../../../../docs/issues/2026-09-27-pkp-lib-13288-two-windows-cancel-fails.md)), whose "Affects" gives this version its own cause.

<a id="fn-a25"></a>
**f-a25** — Note k. The row's "Cancel upload" (`FileUploader.vue`
`cancelUpload()`, Dropzone `removeFile()`) only aborts the browser's
request and drops the row; nothing is sent to the server, and the row's id
is Dropzone's, not a submission file id. `PKPSubmissionFileController::add()`
runs once the server holds the whole request body and stores the file
before it writes any output, so a request abandoned after its last byte is
stored anyway. Live-probed 2026-09-28 (Rule 17a; OJS and OMP; a throwaway
Author's draft on a scratch journal or press; "article.pdf", a 636-byte
request): with the answer slowed to 64 bytes/s and the request leaving at
once, "Cancel upload" pressed as the upload reached 636 of 636, the row
reading "article.pdf" with its bar and "Cancel upload": the row went, and
after a reload the panel listed "article.pdf" with "Edit", "Remove" and
"What kind of file is this?" (OJS 3 of 3, OMP 2 of 2); with no throttle,
pressed 40–50 ms after the upload started, the file was already stored
(OJS 4 of 4). No request answered an error and no page error. Pressed while
the request was still held back (the upload throttled to 64 bytes/s and
kept so until after the reload), nothing was stored (OJS 10 of 10, OMP 6
of 6). Under an emulated upload throttle the bar fills before the request
has left the browser, so there a full bar does not mean the file was sent.
Scenario 9 presses mid-upload; no test drives the window after the last
byte. Live-probed 2026-10-09 (note d22; OJS and OMP, two runs each): the
unthrottled press held on OMP too and for a 1.9 MiB file, pressed with its
bar at 0 (OJS 2 of 2, OMP 2 of 2), so a file can be kept before its bar
moves.
Live-probed 2026-12-30 (OJS, OMP): the same to its end: "Review" did not list the
file, and the editor's "Submission Files" had it with an empty "Type".
Issue report: [pkp-e2e#530](https://github.com/pkp/e2e/issues/530) ([docs/issues/U36-A25-cancel-upload-after-sent-keeps-file.md](../../../../docs/issues/U36-A25-cancel-upload-after-sent-keeps-file.md)).

<a id="fn-a26"></a>
**f-a26** — Note o. `fileUploadContainer.tpl` gives the browse button
`tabindex="-1"` (since 2016), and plupload from 2.3.4 on (pkp-lib took
2.3.6 in 2018, first in 3.2) gives its hidden file input `tabindex="-1"`
too, so nothing of the box is in the tab order. Live-probed 2026-10-01 on
the development line (OJS and OMP: "Upload" above "Production Ready Files", component
chosen; OPS: a new galley's "Upload a File Ready for Publication"; OJS:
the Author's "Upload revisions"): Tab from the component list went to
"Cancel", then the window's help link; Shift+Tab from "Cancel" back to
the component list, "1. Upload File" and "Close"; both elements read
`tabindex="-1"`. Control: on a new submission's "Upload Files" step the
12th Tab reached "Add File" and Enter opened one picker. This version's
template and uploader are the same; its import page, which has the same box,
was walked 2026-10-01 with the same result on all three apps, its workflow
windows were read in the code only.
Live-probed 2026-12-30 (OJS, OMP: "Submission Files", "Production Ready Files" and
the Author's "Upload revisions"; OPS: a new galley): both ways round the window,
Tab stopped on neither.
Issue report: [pkp-e2e#265](https://github.com/pkp/e2e/issues/265) ([docs/issues/U63-A6-upload-file-out-of-keyboard-reach.md](../../../../docs/issues/U63-A6-upload-file-out-of-keyboard-reach.md)).

<a id="fn-a27"></a>
**f-a27** — Notes e and w. `UrlInDivHandler.handleLoadedContent_`:
`handleJson()` alerts a refused answer's text and returns `false`, and the
caller then alerts `false.content`, which is `undefined`, leaving the
"Loading" placeholder. Live-probed 2026-10-02 (OJS and OMP, this version included):
the Copyeditor's "More Information" on "Copyedited Files" (A3's walk), and
the editor's "More Information" on another stage's file in "Upload/Select
Files" (A19's walk), each time the refusal's alert and then "undefined".
The same two alerts follow every refused load of this kind in the code;
only these two were driven.
Live-probed 2026-12-30 (OJS, OMP): the same, at each return to "History" too; the
Section Editor's first alert read "The current user is not authorized to access
the specified submission file.". On OPS the pair followed the Author's refused
"Dependent Files" (note f-ops2).
Issue report: [pkp-e2e#1001](https://github.com/pkp/e2e/issues/1001) ([docs/issues/U36-A27-refused-history-second-alert-undefined.md](../../../../docs/issues/U36-A27-refused-history-second-alert-undefined.md)).

<a id="fn-a28"></a>
**f-a28** — Notes k and d22. `SubmissionFilesListPanel.vue` `remove()` and
`SubmissionFilesListItem.vue` `setGenre()` both pass `error:
this.ajaxErrorCallback` to their request, and neither component includes the
`ajaxError` mixin that defines it (the panel's mixins are `dialog` alone, the
row has none), so a refused request has no handler: `remove()` closes its
window only in `success`, and `setGenre()` clears its spinner in `complete`.
The edit panel (`SubmissionFilesEditModal.vue`) is a form and shows its own
notice. Live-probed 2026-10-09 (OJS and OMP, four runs each): note
d22; the refusals answered 401 (the file removed in another tab) and 403 (the
session ended), with no response of 500 or more and no page error. Walked on
this version 2026-10-15 (OJS `ca763c91cd`, OMP `a70bbb9c4d`, lib/pkp
`4045d9241e`): after the first "Yes" both buttons stay greyed out and only
Escape closes the window; the type choice after an ended session gave the same
silent result, and the one on a file removed in another tab was not walked
(v16).
Live-probed 2026-12-30 (OJS, OMP): note v16.
Issue report: [pkp-e2e#1004](https://github.com/pkp/e2e/issues/1004) ([docs/issues/U36-A28-wizard-refused-file-remove-hangs.md](../../../../docs/issues/U36-A28-wizard-refused-file-remove-hangs.md)).

<a id="fn-a29"></a>
**f-a29** — Notes k and d22. `FileUploader.vue` shows `status` in a
`role="status"` element whenever it is not empty, and
`dropzoneTotalUploadProgress()` is the only place that sets it; nothing
clears it when an upload ends, is cancelled or is refused. Dropzone's
`updateTotalUploadProgress()` reports 100 when no file is uploading, and it
runs when a row is removed too, which is what the status then reads.
Live-probed 2026-10-09 (OJS and OMP, two runs each): note d22.
A screen reader was not run: the texts are the status element's, which is
what a reader is given. Walked on this version 2026-10-15 (commits in note
f-a28), OJS and OMP, with the same result.
Live-probed 2026-12-30 (OJS, OMP): the same, read as text in the page.
Issue report: [pkp-e2e#1005](https://github.com/pkp/e2e/issues/1005) ([docs/issues/U36-A29-wizard-upload-status-reads-complete.md](../../../../docs/issues/U36-A29-wizard-upload-status-reads-complete.md)).

<a id="fn-a30"></a>
**f-a30** — Notes t and v12. `FormHandler` marks a form as changed when a field raises
`change`, which a text box does only once the cursor leaves it; "Close" takes the
cursor out of the box first. Live-probed 2026-12-30 (OJS, OMP; the manager and the
Author): a press beside the window, Escape and a reload with the cursor in the
changed box asked nothing; after the press beside or Escape the next reload raised
the browser's leave-page question. With the box left, the reading of 2026-10-15
stands (note d11).
Issue report: [pkp-e2e#1003](https://github.com/pkp/e2e/issues/1003) ([docs/issues/U36-A30-edit-a-file-close-drops-name-unasked.md](../../../../docs/issues/U36-A30-edit-a-file-close-drops-name-unasked.md)), written for the development line, where every way out drops the name.

<a id="fn-a31"></a>
**f-a31** — `PKPFileService::download()` puts `urlencode($filename)`, which
writes a space as "+", in both `filename=` and `filename*=UTF-8''` of the
`Content-Disposition` header; every other character is written in a form the
browser reads back (a real plus as `%2B`). Live-probed 2026-12-23 (Rules 3,
17; the development line, two runs per app; ojs `feb8569a37`, omp `c21790095`, ops
`4fca3df436`, lib/pkp `9329705245`; scratch contexts): the names the browser
saved in the places the entry lists, "Plainfigure.pdf" under its own name as
the control. The zip of "Download All Files" held "Été 1+2 (a) & b.pdf",
"Figure renamed.pdf" and "Plainfigure.pdf"; the "Decline Submission" email's
attachment was "Figure renamed.pdf"; on an "Anonymous Reviewer/Anonymous
Author" review the neutral name, which has no space, came unchanged. The
reader's download is the "Download" of the PDF view page (the published file's
name was set in the database). An "Anonymous Reviewer/Disclosed Author" review
was not driven with such a name. Kept check
`shared/playwright/checks/U36/I2-1223/check.js` (`PART=space`). This
version's `download()` is the same.
Live-probed 2026-12-30 (three apps, each place where it is): the same, and on an
"Anonymous Reviewer/Disclosed Author" review "Figure renamed.pdf" was saved as
"Figure+renamed.pdf" from "Review Files" (OJS, OMP).

<a id="fn-a32"></a>
**f-a32** — `FileDateGridColumn::getTemplateVarsFromRow()` turns the file's
`updatedAt` into a timestamp in the site's zone and hands it to
`new \Carbon\Carbon()`, which reads it in UTC; pkp/pkp-lib#9303 (lib/pkp
`22c03902e1`, 2024-09-06) put that in place of `date()`. The due dates of
"Add Reviewer" pass through UTC in the same way
(`PKPTemplateManager::smartyDateFormat()`, same commit). Live-probed
2026-12-23 (Rule 16b; Settings; at the commits of note f-a31, two runs
per app and zone, each on a server of its own with `[general] time_zone` set):
files whose change was set in the database to 10 December 2026 at 00:30,
09:00, 12:30, 16:30, 17:30 and 23:30 of the site's day (OJS and OMP). On UTC
all read "December 10, 2026"; on America/Vancouver (UTC−7) 17:30 and 23:30
read "December 11, 2026"; on America/Sao_Paulo (UTC−3) 23:30 alone did; on
Pacific/Auckland (UTC+13) 00:30, 09:00 and 12:30 read "December 9, 2026". On
OPS, 00:30 and 23:30 in a galley's "Dependent Files" on UTC, Vancouver and
Auckland, with the same result. A file uploaded during the run, on the evening
of 22 December in Vancouver, read "December 23, 2026". "Files for Review" read
the right day in every zone (OJS and OMP). Kept check
`shared/playwright/checks/U36/I2-1223/check.js` (`PART=zone`; `ZONES=near` for
São Paulo). This version's column is the same.
Live-probed 2026-12-30 (servers of the script's own on UTC, America/Vancouver and
Pacific/Auckland): Vancouver right at 16:30 and a day late at 17:30 and 23:30,
Auckland a day early at 00:30, 09:00 and 12:30 and right at 13:30; "Attached
Files" (three apps) and "Reviewer Files" in the editor's window of a submitted
review (OJS, OMP) at the same hours.

<a id="fn-a33"></a>
**f-a33** — `textInput.tpl` prints a date box through `date_format` whenever the stored value
is not null, and an empty text formats as today; the hidden field the form posts
stays empty. Step 2's save stores the empty text; before it the value is null.
Live-probed 2026-12-30 (OJS, OMP): a "Research Instrument" ("Prospectus") file
completed with "Date" untouched, and one whose chosen date was emptied and saved,
read today's date in "Edit a file", and "Save" there stored none; a file closed
before step 2's save read an empty box. Not driven on OPS.

<a id="fn-a34"></a>
**f-a34** — `PKPSubmissionFileForm` builds its options from the components keyed by their
number, which the browser reads in the order of the numbers;
`getSubmissionFilesListPanel()` passes the row's links as a plain list, in the
tab's order. Live-probed 2026-12-30 (OJS, OMP): a component added on the
"Components" tab stood last in "Edit {file name}", after "Other", while the row's
links and the upload wizard followed the tab.

<a id="fn-a35"></a>
**f-a35** — Notes y and v17: `cancelFileUpload()` recomputes nothing on the round, and
`saveMetadata()` deletes the authors' pending-revisions notifications whoever
saves. Live-probed 2026-12-30 (OJS, OMP): note v17.

<a id="fn-a36"></a>
**f-a36** — Note t. `subLabel.tpl` points a multilingual field's label at the id
"{field}-{language}-{number}", while `textInput.tpl` and `textarea.tpl` give the
box that id only where the form has several languages, and "{field}-{number}"
where it has one; "Date" and "Language" are not multilingual. The artwork fields'
labels come from `formSection.tpl` with no `for`, since
`submissionFileMetadataForm.tpl` names no field for them, so by the code the
number of languages changes nothing there (read with one). With two languages the
name's label points at the element around the box, the first id
`FormBuilderVocabulary::smartyFBVFormSection()` finds, and the box is left with
its placeholder, the language. The templates serve other older forms as well; only
these windows were read. Test run 2026-12-30 (OJS, scenarios 1, 4 and 10): a
search by name found no box "Description" in step 2 or in "Edit a file", and the
accessibility snapshots held six unnamed text boxes, each followed by its words,
beside the named "Name the file (e.g., Manuscript; Table 1)", "Date" and
"Language". Live-probed 2026-12-30, accessibility snapshots, two runs or more
each: the same six in step 2 (OJS, OMP; OPS on a new galley's file) and in "Edit a
file" (OJS, OMP); the four artwork boxes unnamed in step 2 (an "Image" as a
dependent file on OJS, OMP and OPS; "Table", "Figure", "Photo" and "Illustration"
on OMP) and in "Edit a file" (OJS, OMP); with English and French as submission
languages the six named and the name box "English", or "French (Canada)" on a
French submission (OJS, OMP). A screen reader was not run.

<a id="fn-ojs1"></a>
**f-ojs1** — `PKPManageFileApiHandler::cancelFileUpload()` deletes the stored file and then its
record, which a journal's galley still points at
(`publication_galleys.submission_file_id`, a foreign key with no rule for
deletion in `OJSMigration`; `OPSMigration` sets it to null). Live-probed
2026-12-30 (OJS, steps 1, 2 and 3): `POST
…/api/file/manage-file-api/cancel-file-upload` answered 500, a violation of
`publication_galleys_submission_file_id_foreign`; the window stayed with no
message, a second "Cancel" closed it, the galley was listed with the file's name,
and the file was missing from the server's files folder while its record stayed.
The 404 behind the link and the "Delete" were walked on this version 2026-12-08
(OJS `2a8ff45160`, lib/pkp `c9944f479a`); the published galley with its empty
viewer, where the page's script fails too, was walked on the development line
only, and this version's publish checks read the same. Upstream issue
pkp/pkp-lib#13825, open.
Issue report: [pkp-e2e#1191](https://github.com/pkp/e2e/issues/1191) ([docs/issues/pkp-lib-13825-galley-upload-cancel-server-error.md](../../../../docs/issues/pkp-lib-13825-galley-upload-cancel-server-error.md)).

<a id="fn-ops1"></a>
**f-ops1** — Note a (the OPS workflow and wizard configs). Live-probed
2026-09-23 (OPS): the manager's and the Moderator's workflow shows Production
only, with discussions and participants; the typed stage addresses land there;
no "Upload/Select Files" anywhere; the wizard's "Upload Files" step holds the
galley list; the Roles grid has the one stage column "Production". The
production-stage spec's OPS1 records the missing "Production Ready Files" list
live, on this version.
Live-probed 2026-12-30 (OPS): the same, and a discussion's "Attached Files" (note
v4).

<a id="fn-ops2"></a>
**f-ops2** — The dependent files grid and the wizard refuse a file the Author did not upload
(`SubmissionFileAccessPolicy`, note d); the two alerts are note f-a27's.
Live-probed 2026-12-30 (OPS): "Edit" as an Author who may edit and "View" as one
who may not, on an HTML galley the manager uploaded, each gave the pair of alerts
and "Loading"; "Change File" on a PDF and an HTML galley, the refusal alone. On an
HTML galley the Author added, "Edit" opened with no alert, a dependent file
uploaded and "Change File" completed; once the preprint was posted, "View" on it
gave the two alerts and "Loading" as well (live-probed 2026-12-30, two runs; kept
script `lines/stable-3_5_0/shared/playwright/checks/U46-stable-3_5_0/K1/k1.js`).
The refused "Change File" is reported in
[pkp-e2e#614](https://github.com/pkp/e2e/issues/614); the alerts and the
"Loading" are in no report.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-30 (Actors row 3; Rule 2; OJS, OMP): a PDF, a Word and a
Markdown file on every list. The team's menu read "Edit", "More Information",
"Delete" in this order; the Author's "Edit" alone on "Submission Files", "Edit"
and "Delete" on "Revisions Uploaded", no menu on "Copyedited Files". "Edit"
opened "Edit a file", and a saved name showed at once and after a reload, for
every role. Code: note j.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-30 (Fields "2. Review Details"; OJS, OMP; the name box and
the artwork fields on OPS's galley too): of 300 letters typed 255 stayed. With
English and French only the submission's own language was in view, English or
French, the other box under it while the field had the focus, reading "French
(Canada)" or "English"; the other language could stay empty, and with it alone
filled the save was refused. Emptied: "This field is required." at the box, at
"Continue" and at "Save". A name of spaces alone: the old name back, the window
watched 20 s with no message, then the notice "You must enter a file name for
this file (English)" in the first second after the next load. Six of the eight
supplementary fields had a box per language, "Date" and "Language" one; "Date"
opened a calendar. The open French "Description" box lay over "Creator (or owner)
of file" to "Language", and a click there landed in it. An "Image" file had the
four artwork fields, one box each. The date shown for none: note f-a33. Code:
note t.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-30 (Rule 12; OJS, OMP): as the Author and as the manager, step
2 and "Edit a file" showed the name alone for "Article Text" ("Book Manuscript")
and the eight fields for a supplementary file; the "Type" cell held the component
alone. Code: notes m and t.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-30 (Purpose; Actors row 9; Rule 13; OJS, OPS): a galley's menu
read "Edit", "Change File", "Delete" ("Edit", "Delete" for a remote address), for
an Author who may not edit the preprint "View" alone, and never "More
Information". A file under "Dependent Files" offered it to the manager, the
Section Editor, a Moderator and the Layout Editor, the window titled
"Information Center: {file name}" with "History" and "Notes" (the Layout Editor's
as in A3). OPS, a discussion's "Attached Files": "Upload File" opened "Upload a
Discussion File" with "Preprint Component" and the three steps, and a file's
"More Information" the same "Information Center" window, both tabs loading for
the manager and a Moderator. Code: note l.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-30 (Purpose; three apps): the wizard's steps read "Details",
"Upload Files", "Contributors", "For the Editors" ("For Readers" on OPS) and
"Review". On OPS "Upload Files" held the galley list, a table also headed
"Files", with "Name", "Language" and "Add File", and no "Files" panel. Code: note
a.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-30 (Rule 15; OJS, OMP; the three windows): with the box ticked
the Journal Manager, the Editor, an unassigned Production editor, the
administrator, the Section Editor and the Guest Editor {OJS} had "Submission",
"Review", "Copyediting", "Production" (OMP "Internal Review" and "External
Review" for "Review"), nothing after "Production"; an assigned Production editor
"Copyediting" and "Production"; the Funding coordinator "Submission" and the
review stages; for the Copyeditor and the Marketing and sales coordinator it
added nothing. Code: note w.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-30 (Rules 6 to 6b; OJS, OMP; the galley's wizard OJS, OPS):
"Close" on steps 1, 2 and 3 kept the file with its component, under the names as
written. Step 1 asked once a component was chosen, a file uploaded or not, on
"Close" and on a press beside the window; "Add galley"'s wizard asked too, a
galley's "Change File" and a reviewer's upload did not. After "Close" on step 2
with a name typed the browser's leave-page question came at the next reload and
at the next address opened, for a galley's "Change File" and a reviewer's upload
at the next reload; after an untouched step 2 or on step 3 it did not. Escape
acted like "Close" on steps 1 and 3 and on an untouched step 2, and did nothing
on step 2 once a name was typed (OJS, OMP; not driven on OPS). Code: note p.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-30 (Rules 8, 13a, 13b; Side effects; OJS, OMP; the Activity Log
on OPS's galley too), each download's content read: "first.pdf" uploaded, renamed
"Second name", revised with "third.pdf", revised again. The rename's row named
"first.pdf"; the revision's row named "Second name" and fetched first.pdf's
content; its step 2's row named "third.pdf"; the next revision's row fetched
third.pdf's; the current version was on no row. A file named in English and
French, revised with step 2 untouched: read from the stored file, the English
name was the new file's and the French one the old (OJS, OMP). A French
submission read in English: "A file "" was uploaded for submission…", "Revision
"" was uploaded for file…", "The metadata for file "" was edited by…" ("History"
on OJS and OMP, the Activity Log on OJS and OPS), the French name in the lists
and the download. Code: note r.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-30 (Rule 9; OJS, OMP), "Cancel" at steps 1, 2 and 3. Put back:
for the uploader, renamed or not, by whoever; for everybody else, on a file as
its Author submitted it. Refused, the window open with no message and the upload
kept: for everybody else after a rename by the editor, the Author or a second
manager, and after a name typed on step 2 of the file's own upload; on a revision
its uploader had left with "Close" at step 1 or 2; and, with two submission
languages, on a file whose step 2 was saved, nothing renamed ("Submission Files",
"Revisions Uploaded"). Not refused there: a file the Author added in the
submission wizard, a file left at step 1, and a second language used for the
screens alone. "History" and the Activity Log held two lines after a cancel with
step 2 not saved and three after one with it saved, the last line under the name
typed on step 2. "Download" on that line put "404 Not Found" in place of the
workflow, in the same tab (the Activity Log's on OPS too). Code: note s.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-30 (Rule 9a; OJS, OPS), as the manager and as the Section Editor
(Moderator). In one language: "Cancel" put back somebody else's galley file as
uploaded, was refused after a name typed on its step 2, and always worked for the
uploader. In English and French it was refused to both on a galley whose wizard
had been completed, renamed or not, on the journal as on the preprint server.
"Close" at steps 1, 2 and 3 asked nothing, then or at the next reload, and the
galley's name and the "Preview" page served the new file. Code: note s.
A new version's galleys, live-probed 2026-12-30 (Rule 9; OJS, OPS; kept script
`lines/stable-3_5_0/shared/playwright/checks/U46-stable-3_5_0/K4/k4.js`), one
language, nothing renamed: on files uploaded by the Layout Editor (Moderator) or
the seed's `admin`, the manager's "Cancel" put the file back on version 1; after
that manager's "Create New Version" it was refused on version 2 (`status:false`),
the second "Cancel" closed the window, and the copy served the cancelled upload,
version 1 its own file. Put back on version 2: for the file's uploader, and on a
file the manager had uploaded, for either. A third person was not driven, nor a
press's format files.

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-30 (Rules 9b to 9d; lists on OJS and OMP, 9b and 9c on a galley
on OJS and OPS). A second pick, then "Cancel" at steps 1 and 3: the file opened
with was back, and the first pick's line fetched it. Two windows, one person: as
Rule 9c, in both orders. Two windows on a file somebody else uploaded and that
was renamed since: B's "Cancel" closed and removed B's upload, A's did nothing,
in both orders, and the file ended as A's upload (OJS, OMP). The manager in
window A and an Editor in window B: A's put the original back, B's was refused,
in both orders; with B's alone pressed, B's upload stayed (OJS, OMP). Code: note
s.

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-30 (Rule 10a; OJS, OMP; the manager, and the Author on their own
file). The name changed and its box left: "Close" and a press beside the window
asked in the words quoted, a reload raised the browser's question, "Cancel" asked
nothing. The cursor still in the box: "Close" asked; the press beside, Escape and
a reload did not, and the list kept the old name. Nothing changed: nothing asked.
Code: notes t and f-a30.

<a id="fn-v13"></a>
**v13** — Live-probed 2026-12-30 (Rule 10b; three apps): a `PUT` with `fileStage`, with
`assocType` and `assocId`, with both, with an empty body and with none answered
200 each; stage, association and place in the list stayed, a name or another
component (`genreId`) sent along was saved, and "History" and the Activity Log
gained one line per edit, under the name the file had before it. With an uploaded
file in the request the row kept its number and took the new file's name, the
Activity Log reading "A file revision "{old name}" was uploaded for submission
{number} by {username}.". An empty name was refused (400); without the CSRF token
the answer was 403. Code: note d23.

<a id="fn-v14"></a>
**v14** — Live-probed 2026-12-30 (Rule 10c; three apps): `GET
…/api/v1/submissions/{id}/files/{fileId}/download?stageId=…` answered 500, "The
route … could not be found.", for every role asked and with an Editor's API token
(OPS: a manager's). `GET …/files/{fileId}` gave a `url`, the workflow's own
`download-file` address: signed in on the browser it gave the file, with the
token alone it answered "The current role does not have access to this
operation.". Code: note d24.

<a id="fn-v15"></a>
**v15** — Live-probed 2026-12-30 (Rules 16, 16c, 16d; OJS, OMP; OPS on "Attached Files" and
"Dependent Files"): part of a name, in small letters or capitals, narrowed "Files
To Be Reviewed", "Dependent Files", "Reviewer Files" (the reviewer's step 3 and
the editor's window of a submitted review) and "Attached Files" (in "Add
discussion", in the window "Edit" opens and in "Add Message"); "zzzz" gave "No
Files"; the box folded away behind "Search" after each search. "Review Files"
kept every file. Each row showed number, name, date and component, "Reviewer
Files" an empty component; the arrows' entries as in Rule 16c. Code: note x.

<a id="fn-v16"></a>
**v16** — Live-probed 2026-12-30 (Rule 18b; OJS, OMP), a file removed in another tab and a
session ended there: after "Yes" both buttons were greyed and the spinner still
turned 8 s on; Escape closed the window and the row stayed. A component link: the
spinner stopped and the question was back, with no notice, in both cases. "Save"
in the "Edit" panel: "An unexpected error has occurred. Please reload the page and
try again." for the removed file, "The form could not be submitted. You may have
been logged out. Please reload the page and try again." after the session ended; a
file added then stayed a row with that sentence and "Cancel upload". Code: note
f-a28.

<a id="fn-v17"></a>
**v17** — Live-probed 2026-12-30 (Side effects; OJS, OMP), after "Request Revisions". The
Author's new file: at step 1, before "Continue", one "Revised Version Uploaded"
to the assigned Section Editor, the round reading "Revisions have been submitted
and a decision is needed." and the task gone. "Request Revisions" recorded again
and a new version of the listed file: no email, the text changed at step 1, the
task there while step 2 was open and gone at "Continue". Cancelled, the old file
was back and the text stayed; cancelled at step 3 the task was gone too. A new
file cancelled at step 1 took the text back to "Revisions have been requested.",
the task staying gone. The Section Editor's and the manager's uploads and new
versions there, and an "Edit" that only renamed a listed file, by the Section
Editor or the Author, moved the text and cleared the task with no email; a
manager's version left with "Close" at step 1 moved the text and left the task.
Code: note y.

<a id="fn-v18"></a>
**v18** — Live-probed 2026-12-30 (Rule 7a; OJS, OPS), "Add galley" › "Save", a component and
a file, then "Cancel" at steps 1, 2 and 3. OJS: refused each time, note f-ojs1.
OPS: the window closed, the file was gone, and the galley's row stayed without a
file. A press has no such wizard. Code: note f-ojs1.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Workflow file lists ("Submission Files", "Files for Review", "Revisions Uploaded", "Draft Files", "Copyedited Files", "Production Ready Files") | `{journal}/dashboard/editorial?workflowSubmissionId={id}` › a stage | VUE-038 · AFFW-474 · AFFW-476 · AFFW-478 |
| "Upload/Select Files" button and window | above "Files for Review", "Draft Files", "Copyedited Files" | AFFW-475 · AFFW-609 · AFFW-610 · AFFW-611 · AFFW-614 · GRID-031 |
| Per-row select box (a decision's file pickers, the composer's "Attach Files") | owned by *Editorial decision recording* | AFFW-477 · AFFW-145 |
| Row menu: "Edit", "More Information", "Delete" and its dialog | a list row's "More Actions" | AFFW-480 · AFFW-481 · AFFW-482 · AFFW-483 |
| "Edit a file" window (legacy form in a legacy modal) | row › "Edit" | AFFW-484 · GRID-002 |
| Upload wizard: tabs, buttons, step 1 form, revise and component selects, anonymizing link, upload widget, "Review Details", dependent files, "Add Another File" | "Upload" on a list; "Upload File" in a window; a galley's "Change File" | AFFW-586 · AFFW-587 · AFFW-588 · AFFW-589 · AFFW-590 · AFFW-591 · AFFW-592 · AFFW-593 · AFFW-595 · AFFW-596 · AFFW-485 · AFFW-597 · AFFW-598 · GRID-066 |
| Revision-only wizard with no file to revise ("There are no files for you to revise at this time.") | only the pending-revisions notice's own upload link, which no current screen was found to render (UNASSIGNED) | AFFW-594 |
| Dependent files list | step 2 / "Edit a file" of an HTML or XML file | GRID-016 · GRID-017 |
| Older file lists' search | dependent files list; the reviewer's lists | AFFW-613 · GRID-035 · GRID-018 |
| "More Information" window (History, Notes) | row › "More Information"; a row of an older file list | AFFW-481 (window: legacy information center) |
| Downloads (one file, all files) | a file's name; "Download All Files" | GRID-001 |
| Submission wizard "Files" panel | `{journal}/submission?id={id}` › "Upload Files" | AFFW-133 · AFFW-134 · AFFW-135 · AFFW-136 · AFFW-137 · AFFW-138 · AFFW-139 · AFFW-140 · AFFW-141 · AFFW-142 · AFFW-143 · AFFW-144 · VUE-100 |
| Submission files API (the lists, the panel) | `{journal}/api/v1/submissions/{id}/files` | API-043 |
| Temporary-file upload (other features' upload boxes: the composer, discussions, settings images) | `{journal}/api/v1/temporaryFiles` | API-045 (waived: no submission-file surface of this feature uses it) |
| "Edit Metadata" tab of a proof file | no screen on a journal or preprint server; OMP publication formats only (UNASSIGNED) | AFFW-599 |
| "Select proof files" window | OMP publication formats only (UNASSIGNED, the production-stage entry) | AFFW-612 |
| Submission file record (name, component, supplementary and artwork metadata) | the forms above | SET-026 |

## Reference — code anchors

- Vue file manager: `lib/ui-library/src/managers/FileManager/` (`FileManager.vue`, `fileManagerStore.js`, `useFileManagerConfig.js`, `useFileManagerActions.js`, `FileManagerCell*.vue`, `FileManagerActionButton.vue`); mounts in `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfig{Editorial,Author}{OJS,OMP,OPS}.js`.
- Submission wizard panel: `lib/ui-library/src/components/ListPanel/submissionFiles/` (`SubmissionFilesListPanel.vue`, `SubmissionFilesListItem.vue`, `SubmissionFilesEditModal.vue`, `SelectSubmissionFileListItem.vue`), `components/FileUploader/FileUploader.vue`; `lib/pkp/pages/submission/PKPSubmissionHandler.php` (`getFilesStep()`, `getSubmissionFilesListPanel()`), `lib/pkp/classes/components/forms/submission/PKPSubmissionFileForm.php`, `lib/pkp/templates/submission/review-files.tpl`; OPS `pages/submission/SubmissionHandler.php::getFilesStep()`.
- Upload wizard: `lib/pkp/controllers/wizard/fileUpload/FileUploadWizardHandler.php` (`uploadFile`), `form/PKPSubmissionFilesUploadBaseForm.php`, `form/SubmissionFilesUploadForm.php`, `form/SubmissionFilesMetadataForm.php`; templates `lib/pkp/templates/controllers/wizard/fileUpload/{fileUploadWizard,form/fileUploadForm,form/submissionFileMetadataForm,form/fileSubmissionComplete}.tpl`, `controllers/fileUploadContainer.tpl`; JS `lib/pkp/js/controllers/wizard/{WizardHandler,fileUpload/FileUploadWizardHandler,fileUpload/form/FileUploadFormHandler}.js`, `js/controllers/UploaderHandler.js`.
- File operations: `lib/pkp/controllers/api/file/PKPManageFileApiHandler.php` (`deleteFile`, `cancelFileUpload`, `findMatchedLogEntry`, `editMetadata`, `editMetadataTab`, `saveMetadata`) and each app's `controllers/api/file/ManageFileApiHandler.php` (OJS, OPS: identifiers ops only; OMP: also `editMetadata` for proof files and `getUpdateNotifications()` adding internal revisions); `lib/pkp/controllers/api/file/FileApiHandler.php`; link actions under `lib/pkp/controllers/api/file/linkAction/`.
- More Information: `lib/pkp/controllers/informationCenter/{InformationCenterHandler,FileInformationCenterHandler}.php`, `form/{NewNoteForm,NewFileNoteForm}.php`; `lib/pkp/controllers/grid/eventLog/{SubmissionEventLogGridHandler,SubmissionFileEventLogGridHandler,EventLogGridRow,EventLogGridCellProvider}.php`; templates `lib/pkp/templates/controllers/informationCenter/*.tpl`, `controllers/grid/eventLog/eventLogGridFilter.tpl`.
- Legacy grids: `lib/pkp/controllers/grid/files/` (`SubmissionFilesGridHandler`, `SelectableSubmissionFileListCategoryGridHandler`, `SubmissionFilesGridRow`, `FileNameGridColumn`, `dependent/`, `attachment/`, `query/`, `fileList/`, `review/ManageReviewFilesGridHandler`, `final/ManageFinalDraftFilesGridHandler`, `copyedit/ManageCopyeditFilesGridHandler`, `form/ManageSubmissionFilesForm`), `lib/pkp/templates/controllers/grid/files/*.tpl`.
- Model, access and API: `lib/pkp/classes/submissionFile/Repository.php` (`add`, `edit`, `copy`, `delete`, `getSubmissionFileLogData`, `getAssignedFileStages`, `supportsDependentFiles`, `getRevisions`), `lib/pkp/classes/security/authorization/SubmissionFileAccessPolicy.php`, `internal/SubmissionFileStageAccessPolicy.php`, `lib/pkp/api/v1/submissions/PKPSubmissionFileController.php`, `lib/pkp/api/v1/temporaryFiles/PKPTemporaryFilesController.php`, `lib/pkp/schemas/submissionFile.json` (OMP overlay `schemas/submissionFile.json`, `chapterId`).
- Components: `registry/genres.xml` per app, `lib/pkp/classes/submission/GenreDAO.php`, `lib/pkp/controllers/grid/settings/genre/`.
- Galleys' entries: `lib/ui-library/src/managers/GalleyManager/useGalleyManager{Config,Actions}.js`.
