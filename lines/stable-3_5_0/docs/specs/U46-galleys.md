---
name: galleys
status: draft
---

# Galleys {OJS OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A galley is the file a reader opens from a published article: the PDF,
the HTML full text, a data set. On a journal the Layout Editor, or a
Journal Manager or Editor, builds an article's galleys once it is ready
for publication: each galley gets a label (usually the file format, such
as "PDF"), a language, and either a file uploaded to it or the address of
a copy hosted elsewhere, and the galleys are put in the order readers will
see them. On a preprint server the Author usually adds the galleys while
submitting, and the Author, a Moderator or the Preprint Server Manager
adjusts them on the preprint's "Galleys" page afterwards. This spec
describes that page and the window its galleys are edited in. <sup>a</sup>

A press installs no galleys: the side menu of a monograph's publication
lists "Publication Formats" and no "Galleys". A press's publication
formats belong to *Publication formats & proof terms* {OMP}. <sup>a</sup>

## Actors & permissions

Everything happens on the publication's **"Galleys" page**: workflow ›
side menu › "Publication" (on a preprint server "Preprint") › "Galleys".
The version whose galleys it shows is chosen on the page itself, with "All
Versions" (Rule 1). <sup>td1</sup> Who is offered the page at all is the
workflow screen's rule
([→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)):
editorial roles whose role reaches Production, and the Author on their
own submission. The rows below say what each of them is offered once
there. **Manage the galleys** means the whole set: "Add galley", "Order",
and the row menu's "Edit", "Change File" and "Delete". The assignment's
**"Permissions" box** is the one in the participant's assignment that
allows changes to the publication ([Stage participants](U35-stage-participants.md)); **may edit the
preprint** is the publication's edit gate
([→ edit gate](U40-publication-metadata.md#edit-gate)).
<sup>a</sup> <sup>b</sup> <sup>c</sup>

A Site Administrator who holds a manager-level role in the journal or
preprint server, as the one who creates it does, manages the galleys as
that role does. One whose manager role there was ended manages them only
on a submission assigned to them in a role that reaches Production, such
as Section Editor (Moderator) or, on a journal, Layout Editor, whatever
the "Permissions" box says. Assigned as Copyeditor, they open the workflow and find no "Galleys". A submission
not assigned to them opens as a header with nothing below it
⚠ [→ Workflow screen, A8](U24-workflow-screen-and-stage-access.md#a8).
<sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See the "Galleys" page and its list** | • everyone the side menu offers the page ([→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)). They all see the same list (Fields), with one exception: on a journal, an editor who also has a review of the submission of the type "Anonymous Reviewer/Anonymous Author" reads "No Items", whatever galleys the version has, one they add there themselves included ⚠ [OJS5](#ojs5). The Contributors list hides its people from them the same way ([→ Contributors, A48](U41-contributors-and-affiliations.md#a48)) <sup>a</sup> <sup>td2</sup> |
| **Manage the galleys** ("Add galley", "Order", "Edit", "Change File", "Delete") | • Someone with an editorial role in the journal or preprint server, the manager included, who is assigned to the submission only as its Author counts as the Author in this table: the workflow opened from the editorial dashboard lists no "Galleys" for them, and opened from My Submissions it offers what an Author has. Assigned in an editorial role as well (Section Editor or Moderator; on a journal also Layout Editor), they manage the galleys from both, a posted preprint's included, whatever that assignment's "Permissions" box says <sup>td3</sup><br>• Journal: the Journal Manager, Editor, Production editor and Site Administrator, and every Section Editor, Guest Editor, Layout Editor, Designer, Indexer or Proofreader who reaches the page. The assignment's "Permissions" box plays no part [OPS1](#ops1) <sup>b</sup> <sup>q2</sup> <sup>td3</sup><br>• Journal: the Author never; their list has no "Order", no "Add galley" and no row menu <sup>b</sup> <sup>q1</sup><br>• Preprint server: the Preprint Server Manager and the Site Administrator, before posting and after <sup>c</sup><br>• Preprint server: a Moderator is offered the whole set. On a posted version every assigned Moderator may use it. On a version that is not posted, a Moderator whose "Permissions" box is unticked gets "Edit" read-only, a new galley's "Save" refused, "Save Order" ignored and "Delete" refused with "An unexpected error has occurred. Please reload the page and try again." (the galley stays); only "Change File", and "Upload File" under an HTML galley's "Dependent Files", work ⚠ [OPS2](#ops2) <sup>c</sup> <sup>q3</sup><br>• Preprint server: the Author, while they may edit the preprint: before any version of it is posted or scheduled, and only while the Author role's "Permit submission metadata edit." is on, as installed (Settings bullet 4) [OPS1](#ops1). "Change File" works on a galley whose current file they uploaded themselves and on one without a file; it is refused on any other, their own galley included once somebody else has changed its file ⚠ [OPS3](#ops3) <sup>c</sup> <sup>td4</sup> |
| **View a galley read-only** (row menu "View") | • Preprint server: the Author, whenever they may not edit the preprint: with the "Permissions" box of their assignment unticked, or, whatever the box says, once any version is posted or scheduled, and then on every version, a later one not yet posted included. Posting and scheduling untick the box and "Unpost" does not tick it again, so the Author of a preprint taken back with "Unpost" has "View" only until somebody ticks the box on their assignment ([→ Publish, schedule & versions](U49-publish-schedule-and-versions.md), its Rule 8a). "View" is then the row menu's only item, and "Order" and "Add galley" are gone (Rule 7) <sup>c</sup> <sup>q4</sup> <sup>td4</sup><br>• Journal: never offered; the Author has no row menu |
| **"More Information"** (row menu) | • nobody: no galley's menu has it, for any role, so this page has no window with the file's history and notes. A file in an HTML galley's "Dependent Files" list does have it (*[Submission files](U36-submission-files.md#more-information)*) <sup>a</sup> <sup>td5</sup> |
| **Set a galley's identifiers** (the window's "Identifiers" tab) | • Owned by *[Identifiers](U44-identifiers.md)*, which names who may save the tab. On a preprint server that never saved its "Publisher ID" settings, the tab's form fails on the server when its address is opened ([→ Identifiers, OPS1](U44-identifiers.md#ops1)) |

## Fields & validation

<a id="galleys-page"></a>
**The "Galleys" page.** It opens under the heading "Publication: Galleys"
("Preprint: Galleys" on a preprint server) with one table headed
"Galleys". An "Order" button sits above the table, shown to those who
manage the galleys and only while the list has at least one galley (Rule
8). An "Add galley" button sits below it, for the same people. A list
with no galley shows the single line "No Items". <sup>d</sup> <sup>q5</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Name** | — | An icon for the type of the galley's newest file, then the galley's label. While the galley has a file and is not remote, the label is a link that downloads the file. A remote galley (Rule 4), even one that keeps a file from before (Rule 4b), and a galley whose upload was never finished (Rule 2b) show the label as plain text, with no icon. Nothing else stands beside the label. <sup>d</sup> <sup>q1</sup> <sup>td6</sup> |
| **Language** | — | The name of the galley's language, such as "English". The cell is empty once that language is unticked under both "Submissions" and "Metadata" in the journal's "Languages" settings (Settings bullet 3) ⚠ [A10](#a10). <sup>d</sup> |
| **More Actions** | — | The "…" button at the end of the row, which opens the row menu: "Edit" or "View", "Change File" and "Delete", as Actors offers them; a remote galley's row has no "Change File" (Rule 4). A row with nothing to offer has no button. <sup>d</sup> <sup>td3</sup> |

<a id="galley-window"></a>
**The "Create New Galley" window and the "Edit Metadata" tab.** "Add
galley" opens a window titled "Create New Galley"; a row's "Edit" opens
the same fields in the "Edit Metadata" tab of the galley's window (Rule
6). <sup>e</sup> <sup>f</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Galley Label** | Yes | Help: "Typically used to identify the file format (e.g. PDF, HTML, etc.)." Any text but spaces alone. Empty, "Save" is refused under the box with "This field is required." and nothing is sent. Spaces alone are refused there too, in the wrong words ⚠ [A11](#a11). With more than 255 characters "Save" fails and shows no message ⚠ [A12](#a12). <sup>f</sup> <sup>q6</sup> |
| **Language** | Yes | A list of the journal's submission languages (Settings bullet 3), plus the submission's own languages and the galley's current one if they are not among them. A new galley arrives on the journal's primary language, whatever the submission's language. <sup>f</sup> <sup>q11</sup> |
| **This galley will be available at a separate website.** | No | A box. Ticking it shows "URL of remotely-hosted content" and hides "URL Path", emptying it; unticking it hides the address box and empties it (Rule 4). <sup>f</sup> |
| **URL of remotely-hosted content** | No | Shown only while the box above is ticked. Any text is kept, whether or not it is a web address ⚠ [A6](#a6), up to 2,047 characters; with more, "Save" fails [A12](#a12). Left empty, the galley is not a remote one (Rule 4c). <sup>f</sup> <sup>q9</sup> |
| **URL Path** | No | Help: "An optional path to use in the URL instead of the ID." Shown only while the box above is unticked. Up to 64 characters; with more, "Save" fails [A12](#a12). Refusals in Rule 5; what it changes for readers in Side effects. <sup>g</sup> |
| **Dependent Files** | — | Only in the "Edit" (or "View") window of an HTML or XML galley, never in "Create New Galley": the list of images and style sheets the page needs, described in *[Submission files](U36-submission-files.md#dependent-files)*. On a preprint server the Author's window raises two alerts, and the list goes on reading "Loading", on a galley whose file somebody else uploaded and, once the preprint is posted, on every HTML galley, their own included ⚠ [→ Submission files, OPS2](U36-submission-files.md#ops2). <sup>f</sup> <sup>td7</sup> |
| **Save** / **Cancel** | — | "Save" stores the fields and closes the window (Rules 2, 4, 6); "Cancel" closes it and stores nothing. A read-only window greys "Save" and has no "Cancel" (Rule 7). <sup>f</sup> |

**The delete dialog.** Titled "Delete", with the text "Are you sure you
wish to delete this item? This action cannot be undone." and the buttons
"OK" and "Cancel" (Rule 9). <sup>k</sup>

## Rules & state

1. **What a galley is.** A galley has a label, a language, and either a
   file uploaded to it or the address of a copy hosted elsewhere. It
   belongs to one version of the publication: the "Galleys" page lists
   the galleys of the version chosen with "All Versions" at the head of
   the page, the newest one when the submission is opened, in their saved
   order (Rule 8). <sup>a</sup> <sup>d</sup> <sup>td1</sup>
<a id="add-galley"></a>
2. **Adding a galley.** "Add galley" opens "Create New Galley" (Fields).
   "Save" creates the galley, closes the window, and at once opens the
   upload wizard titled "Upload a File Ready for Publication" for the new
   galley's file; a remote galley gets no wizard (Rule 4). The wizard's
   first step asks for the file's component, as any first upload does
   ([→ the upload wizard](U36-submission-files.md#upload-wizard)). After
   "Complete" the list shows the new row, its label a link to the file.
   <sup>e</sup> <sup>q6</sup>
   - 2a. **"Cancel"** in "Create New Galley" closes it and adds nothing,
     without asking. The window's header "Close" asks first when a field
     was changed (Rule 6a). <sup>e</sup> <sup>h</sup> <sup>td8</sup>
   - 2b. **The wizard left unfinished.** The galley exists from the
     moment "Save" was pressed. Closing or cancelling the wizard before a
     file is uploaded leaves a row whose label is plain text and whose menu
     offers "Edit", "Change File" and "Delete". "Change File" then starts
     the same first upload, and so does "Edit" › "Save" (Rule 6c).
     <sup>e</sup> <sup>q7</sup>
   - 2c. **The wizard cancelled after a file was uploaded.** The galley
     stays listed. On a journal the wizard's "Cancel" fails: the window
     stays open with no message, and the galley's label links to a file
     that is gone
     ⚠ [→ Submission files, OJS1](U36-submission-files.md#ojs1). On a
     preprint server "Cancel" closes the window and removes the file, and
     the row is a galley without a file (Rule 2b)
     ([→ Submission files, Rule 7a](U36-submission-files.md#wizard-cancel)).
     <sup>td9</sup>
3. **Replacing the file.** A row's "Change File" opens the upload wizard
   on the galley's current file; what the wizard shows and what "Cancel"
   and "Close" do there is
   *[Submission files](U36-submission-files.md#cancel-restore)*' (its Rule
   9a). After "Complete" the galley's link downloads the new file, and
   the label is unchanged. Once the version is published, every reader,
   signed in or not, gets the new file at once. <sup>e</sup>
   <sup>td10</sup>
4. **Remote galleys.** A **remote galley** is one saved with "This galley
   will be available at a separate website." ticked and an address typed
   in "URL of remotely-hosted content": it points readers to that
   address, and the list shows no file for it. Its "Save" in "Create New
   Galley" closes the window and the list shows its row; no upload wizard
   follows. The row's label is plain text, and its menu offers "Edit" and
   "Delete" only, so no file can be added to it. Its "Edit" shows the box
   ticked and the address. <sup>f</sup> <sup>p</sup> <sup>q8</sup> <sup>td11</sup>
   - 4a. **A remote galley made local.** On a remote galley without a
     file, unticking the box in its "Edit" and pressing "Save" empties
     the address and opens the upload wizard at once, as for any galley
     without a file (Rule 6c). After the wizard's "Cancel" the row offers
     "Edit", "Change File" and "Delete", like any galley whose upload was
     never finished (Rule 2b). <sup>e</sup> <sup>q8</sup> <sup>td11</sup>
   - 4b. **A galley with a file made remote.** In its "Edit", ticking
     the box, typing an address and pressing "Save" closes the window
     with no upload wizard. The row then reads as any remote galley's:
     its label plain text with no icon, its menu "Edit" and "Delete" only.
     The galley keeps its file all the same: unticking the box in "Edit"
     again and pressing "Save" closes the window with no upload wizard, and the label is again a link that
     downloads the same file, behind that file's icon, with the menu
     "Edit", "Change File" and "Delete". While the box is ticked, readers
     are sent to the address, not to the file (Side effects).
     <sup>d</sup> <sup>p</sup> <sup>q8</sup> <sup>td11</sup>
   - 4c. **The box ticked, the address left empty.** "Save" stores a local
     galley, and its next "Edit" shows the box unticked. A galley with a
     file keeps its row as it was; one without gets the upload wizard
     (Rule 6c), as does a remote galley without a file whose address is
     emptied in "Edit". <sup>td11</sup>
5. **URL Path is checked on "Save".** An empty box is fine. The window
   stays open, nothing is saved, and the reason replaces the help line
   under the box when the path: <sup>g</sup> <sup>q10</sup>
   - is only digits: "The URL path can not be a number.";
   - holds anything but letters and digits joined by single dots, dashes
     or underscores (a space, a "/", a leading or doubled dash): "This may
     only contain letters, numbers, dashes, underscores and periods.";
   - is already the path of another galley of the same version: "The URL
     path has already been used and can not be used again." A galley of
     another version, or of another article, may use the same path.

   Nothing shows at the top right while the window is open. Each refused
   "Save" shows its reason there later, as a red notice: after the next
   "Save" that succeeds, or, if the window is closed without one, on the
   next page that loads ⚠ [A8](#a8). <sup>g</sup>
6. **Editing a galley.** The row menu's "Edit" opens the galley's window,
   headed "Upload a File Ready for Publication" although nothing is
   uploaded there ⚠ [A1](#a1). Its tabs are "Edit Metadata" (Fields) and,
   while the journal gives galleys an identifier (Settings bullets 1 and
   2), "Identifiers", whose contents are
   *[Identifiers](U44-identifiers.md)*'. "Save" stores the tab's fields,
   closes the window, and the row shows the new label and language at
   once. The save shows no notice of its own; a "URL Path" refused
   before it shows its reason as a red notice now (Rule 5, [A8](#a8)).
   <sup>h</sup>
   - 6a. **Leaving with unsaved changes.** After a field on "Edit
     Metadata" is changed, moving to the other tab or pressing the
     window's header "Close" first asks "The data on this form has changed. Do you wish to
     continue without saving?". "OK" drops the change and switches the
     tab or closes the window; "Cancel" stays where it was. "Create New Galley"'s header "Close"
     asks the same. The form's own "Cancel" closes without asking and
     stores nothing. Straight after a refused "Save" (Rule 5), no field
     changed since, the header "Close" of either window closes it without
     asking, although the boxes still hold the refused values.
     <sup>h</sup> <sup>td12</sup>
   - 6b. **Leaving the "Identifiers" tab with a typed value.** A move to
     "Edit Metadata" asks the question of Rule 6a. The window's header
     "Close" asks nothing: it closes the window at once, and the typed
     box is empty when the tab is opened again
     ⚠ [→ Identifiers A17](U44-identifiers.md#a17). <sup>h</sup>
   - 6c. **A galley without a file.** On a galley that has no file and
     no remote address (Rules 2b, 4c), "Save" closes the window and opens the
     upload wizard "Upload a File Ready for Publication" at its first
     step, as "Add galley" does (Rule 2). The wizard's "Cancel" closes it,
     and the row shows the saved label at once. A galley with a file, or
     a remote galley left remote, gets no wizard. <sup>e</sup> <sup>h</sup>
     <sup>td11</sup>
   - 6d. **Escape, and a press beside the window.** After a change, a press
     on the shaded page beside either window asks the question of Rule 6a
     once the caret has left the changed box. With the caret still in it,
     the window closes without asking and what was typed is lost
     ⚠ [→ Custom pages & blocks, A21](U09-custom-pages-and-blocks.md#a21).
     In "Create New Galley" the Escape key does the same as the press. In
     a galley's "Edit" window Escape does nothing while one of its boxes
     has the focus; with the focus on the window's heading it closes the
     window, asking first when a field was changed. <sup>td12</sup>
7. **The read-only window.** On a preprint server, "View" opens the same
   window headed "View Galley", with every field greyed out, "Save"
   greyed out and no "Cancel"; its "Identifiers" tab is read-only as
   well. A Moderator refused editing (Actors) gets the same read-only
   fields under the heading "Upload a File Ready for Publication".
   <sup>i</sup> <sup>q3</sup> <sup>q4</sup>
<a id="order"></a>
8. **Ordering.** The list's order is the order readers see (Side
   effects). <sup>j</sup>
   - 8a. **Ordering mode.** "Order" relabels itself "Save Order", and each
     row's "…" button gives way to an up arrow and a down arrow. The up
     arrow of the first row and the down arrow of the last do nothing.
     The arrows carry no name a screen reader can announce ⚠ [A5](#a5).
     There is no "Cancel". "Add galley" stays below the list, but a
     galley added there does not show until "Save Order" or a reload
     ⚠ [A13](#a13). <sup>j</sup>
   - 8b. **"Save Order"** stores the order shown, leaves ordering mode,
     and the list keeps that order after a reload. <sup>j</sup>
   - 8c. **Leaving without saving.** Opening another page before "Save
     Order" asks nothing, drops the new order and keeps the earlier one.
     <sup>j</sup> <sup>q12</sup> <sup>td13</sup>
   - 8d. **A new galley** has no place of its own. Until an order is
     saved, all galleys share the first place, and a new one may land at
     the end of the list, at the top or between two others. After an
     order has been saved it shares the first galley's place and lands
     just below or just above it; adding one more can swap those that
     share that place. "Order" › "Save Order" fixes its place.
     <sup>j</sup> <sup>q12</sup> <sup>td13</sup>
   - 8e. **An edit before any order is saved.** While no order has ever
     been saved, "Edit" › "Save" on a galley may move it to the end of
     the list ⚠ [A7](#a7). <sup>j</sup> <sup>q12</sup>
9. **Deleting a galley.** The row menu's "Delete" opens the delete
   dialog (Fields). "OK" closes it and removes the row, with no notice;
   the galley's file and its dependent files are deleted with it.
   "Cancel" closes the dialog and changes nothing. <sup>k</sup>
   <sup>q13</sup>
10. **Publishing leaves the page's actions in place.** Once the version is
    published (posted), the list, "Order", "Add galley" and every row
    action stay as they were, and the galley's window still saves. Two
    things change: the "Dependent Files" list in an HTML galley's window
    takes no more files
    ([→ Submission files, Rule 11](U36-submission-files.md#dependent-files)),
    and a preprint server changes who may use the page's actions (Actors).
    Every change reaches readers at once (Side effects).
    <sup>l</sup> <sup>q14</sup> <sup>td10</sup>
<a id="versions"></a>
11. **A new version starts with copies of the galleys.** "Create New
    Version"
    ([→ Publish, schedule & versions](U49-publish-schedule-and-versions.md),
    its Rule 11), confirmed with "Yes", gives the new version a copy of
    each galley with the same label, language, URL path, remote address
    and order. Each copy
    is then changed or deleted on the new version's "Galleys" page
    without touching the earlier version's list. The copy has a file of
    its own, the same as the original's when it is made, and a copy of
    each of that file's dependent files. "Change File" on either one
    leaves the other's file as it was, so readers of the published
    version keep the published file while the next version is prepared.
    Deleting the earlier version's galley leaves the copy, its link and
    its file in place, and deleting the copy leaves the earlier one's.
    <sup>m</sup> <sup>q15</sup> <sup>td14</sup>
    - 11a. **"Change File" cancelled on a copy.** Where somebody else had
      uploaded the original's file, the person who made the version cannot
      cancel a "Change File" on the copy: "Cancel" leaves the wizard open
      with no message, a second one closes it, and the cancelled upload
      stays as the copy's file
      ⚠ [→ Submission files, A1](U36-submission-files.md#a1). The earlier
      version's file is untouched. <sup>td14</sup>
12. **The stage does not matter.** The page, its list and every action
    are the same whichever stage the submission is on; a galley can be
    built while the article is still in Review, by whoever the side menu
    offers the page to. <sup>n</sup> <sup>q16</sup>

## Side effects

- **The journal's Production notice.** On a journal, adding a galley, or
  deleting the newest version's last one, changes the assigned editors' notice
  on the Production entry
  ([→ Production stage, notices](U33-production-stage.md#notices)). A
  preprint server has no such notice. <sup>o</sup>
- **What readers see.** Once the version is published, the article's
  page lists its galleys as links by label, in the order of Rule 8, with
  the galley's language added in brackets when it is not the language
  the reader is browsing in. A galley's reader address ends in its URL
  Path instead of its number when one is set. A remote galley's link
  opens the remote address. While the site has no "Site Name", every
  visit to a journal's HTML galley, signed in or not, also writes a PHP
  deprecation notice to the server's error log ⚠ [OJS4](#ojs4).
  <sup>p</sup> <sup>q17</sup> <sup>td16</sup>

  Which galleys the page lists, and under which heading, is
  *[Article landing page & reading](U13-article-landing-page-and-reading.md)*'s.
- **Files deleted.** Deleting a galley deletes its file and the file's
  dependent files (Rule 9). The copies another version holds stay (Rule
  11). <sup>k</sup> <sup>td14</sup>
- **No email, no notice of its own.** Adding, editing, ordering or
  deleting a galley sends no email and shows no notice of its own. An
  add or an edit saved after a refused "URL Path" shows that refusal's
  message as a red notice (Rule 5, [A8](#a8)). <sup>o</sup>
  <sup>q18</sup>
- **Activity Log.** A galley's upload writes the same lines as any file
  upload into the submission's Activity Log.
  Deleting a galley writes 'A file "{file name}" was deleted for
  submission {number} by {username}.' into the Activity Log for its file
  and for each dependent file. Changing a label or the order writes
  nothing. "Create New Version" writes an upload line for each file it
  copies, though nobody uploaded one
  ⚠ [→ Publish, schedule & versions, A18](U49-publish-schedule-and-versions.md#a18).
  <sup>o</sup> <sup>q18</sup> <sup>td15</sup>
- **DOIs.** A journal or preprint server that gives galleys DOIs assigns
  one to each galley of a version without one when the version is
  published (posted), unless "Automatic DOI Assignment" is set to "Never"
  (*[DOIs](U45-dois.md)*). A galley added to a version already published
  (posted) gets none by itself until the next version is published. <sup>o</sup> <sup>td17</sup>
- **Search.** The text of a galley is searched when its file is plain
  text, HTML or XML; a PDF's, PostScript or Word file's only on a site
  set up to convert them. The article is found by it once the site's
  background jobs have run
  ([→ Search](U15-search.md), its Rules 3 and 12). <sup>td18</sup>

## Settings that modify behavior

1. **"Enable for Galleys"** under "Publisher ID" (Settings › Workflow ›
   Submission › "Metadata"). Unticked on a new journal or preprint
   server: the galley's window has the "Edit Metadata" tab alone. Ticked:
   the window gains the "Identifiers" tab (Rule 6), described in
   *[Identifiers](U44-identifiers.md)*. <sup>q</sup>
2. **{OJS} The "URN" plugin with "Galleys" ticked** (Settings › Website ›
   "Plugins", the "URN" row's "Settings"). Off on a new journal. On with
   "Galleys" ticked: the galley's window gains the "Identifiers" tab, as
   in bullet 1. A preprint server installs no URN plugin. <sup>q</sup>
3. **The journal's submission languages** (Settings › Website › Setup ›
   "Languages", the "Submission Languages" list's "Submissions" column).
   A new journal has its primary language alone there, and the
   "Language" list offers that one language. Another language joins the
   "Language" list (Fields) once it is added with "Add/Remove Languages"
   (it arrives with "Submissions" unticked) and then ticked under
   "Submissions". <sup>q</sup> <sup>q11</sup>
4. **{OPS} "Permit submission metadata edit." for the Author role**
   (Settings › Users & Roles › Roles, the Author role's "Edit"). Ticked on
   a new preprint server: the Author manages the galleys of their own
   unposted preprint (Actors). Unticked: the Author still adds galleys in
   the submission wizard's "Upload Files" step ("Add File"), and once the
   preprint is submitted their rows on the "Galleys" page offer "View"
   only (Rule 7). The change also reaches preprints submitted before it:
   it rewrites the permission of every existing assignment in the role
   ([→ Stage participants](U35-stage-participants.md), its Settings). On a
   journal the box changes nothing on this page. <sup>q</sup>
   <sup>q19</sup> <sup>td19</sup>

## Cross-feature interactions

- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#publication-tabs)**:
  who is offered the "Galleys" page, and the page heading and frame.
- **[Publication metadata](U40-publication-metadata.md#edit-gate)**: the
  edit gate a preprint server applies to galleys (Actors).
- **[Submission files](U36-submission-files.md)**: the upload wizard that
  "Add galley" and "Change File" open (its Rules 5, 7a and 9a) and the
  "Dependent Files" list (its Rule 11).
- **[Identifiers](U44-identifiers.md)**: the "Identifiers" tab of the
  galley's window, and what a new version's galley copy keeps of it.
- **[Production stage](U33-production-stage.md#notices)**: the journal's
  Production notice that galleys clear and bring back.
- **[Publish, schedule & versions](U49-publish-schedule-and-versions.md)**:
  publishing, and "Create New Version", whose copies Rule 11 describes.
- **[Submission wizard](U21-submission-wizard.md)**: a preprint server's
  "Upload Files" step, where the Author adds the first galleys through
  its own "Add File", on the older galley list that [A1](#a1) compares
  against.
- **[Stage participants](U35-stage-participants.md)**: the assignment's
  "Permissions" box (Actors).
- **[Article landing page & reading](U13-article-landing-page-and-reading.md)**:
  the reader's article page and the galley links on it (Side effects).
- **[DOIs](U45-dois.md)**: galley DOIs.
- **[Issues](U50-issues.md)**: an issue's own galleys, a different form on
  the Issues page.
- **[Search](U15-search.md)**: which galleys' text a search finds, those
  of superseded versions included ([its A7](U15-search.md#a7)).

## Canonical scenarios

Scenario 1 on a journal and scenario 5 run on the seeded journal and
press with ready accounts; every other scenario, and scenario 1 on a
preprint server, runs on a scratch journal or preprint server with
throwaway accounts. The accounts, the passwords, the mail catcher's
address and the tooling recipe are in the footnote. <sup>s</sup>

1. **Build a galley and its file**

   Given: Journal Manager, on a scratch article with no galley that is
   still in Review (a scratch preprint, on a preprint server).

   - **An empty page, the article still in Review**: open the article's
     workflow, then side menu "Publication" ("Preprint" on a preprint
     server) › "Galleys": the page is headed "Publication: Galleys"
     ("Preprint: Galleys" on a preprint server), its table "Galleys" reads
     "No Items", "Add galley" sits below it, and there is no "Order"
     (Fields, the "Galleys" page; Rule 12).
   - **"Create New Galley"**: press "Add galley": a window titled
     "Create New Galley" shows "Galley Label" with the help "Typically
     used to identify the file format (e.g. PDF, HTML, etc.).",
     "Language" set to "English", the box "This galley will be available
     at a separate website." unticked, and "URL Path" with the help "An
     optional path to use in the URL instead of the ID." Tick the box:
     "URL of remotely-hosted content" appears and "URL Path" goes.
     Untick it: the address box goes and "URL Path" is back (Fields).
   - **"Close" and "Cancel"**: type "Draft" in "Galley Label" and press the
     window's header "Close": it asks "The data on this form has changed. Do
     you wish to continue without saving?". Press "Cancel": the window
     stays, "Draft" still typed. Press the form's "Cancel": the window
     closes without asking, and the list still reads "No Items". Press "Add
     galley" again and, with nothing typed, the window's header "Close": the
     window closes without asking (Rules 2a, 6a).
   - **"Close" after a refused "Save"**: press "Add galley", type
     "Draft" in "Galley Label" and "123" in "URL Path", and press "Save":
     "The URL path can not be a number." shows under "URL Path" in place
     of its help line, the window stays open, and the boxes still read
     "Draft" and "123". Press the window's header "Close" with nothing
     changed since: the window closes without asking, and the list still
     reads "No Items" (Rules 5, 6a). The red notice repeating that
     refusal, which shows at the top right later in the scenario, is
     [A8](#a8), neither a pass nor a fail here.
   - **"Galley Label" left empty**: press "Add galley", then "Save" with
     the label empty: "This field is required." shows under the box and
     the window stays open (Fields).
   - **"Add galley" with a file**: type "PDF" in "Galley Label" and press
     "Save": the window closes and the upload wizard "Upload a File Ready
     for Publication" opens, its first step asking for the file's
     component. Choose "Article Text" ("Preprint Text"), attach
     "article.pdf" ("preprint.pdf") and go on to "Complete" (see
     *[Submission files](U36-submission-files.md#upload-wizard)*): the
     list shows the row "PDF" with "English", and pressing the label
     "PDF" downloads "article.pdf" ("preprint.pdf") (Rule 2; Fields,
     Name).
   - **The row menu**: press the "PDF" row's "…" button: it offers "Edit",
     "Change File" and "Delete", and no "More Information" (Fields, More
     Actions; Actors rows 2 and 4).
   - **A galley left without a file**: press "Add galley", type "HTML" in
     "Galley Label", press "Save", then the wizard's "Cancel": the list
     shows a row "HTML" whose label is plain text and whose menu offers
     "Edit", "Change File" and "Delete". Its "Change File" opens the upload
     wizard at the same first step, asking for the component; close it with
     its "Cancel". Open its "Edit", replace the label with "HTML2" and press
     "Save": the window closes and the upload wizard opens at the same first
     step; close it with its "Cancel": the row reads "HTML2", its label
     still plain text (Rules 2b, 6c).
   - **A remote galley, then made local**: press "Add galley", type
     "Remote" in "Galley Label", tick "This galley will be available at
     a separate website.", type "https://example.org/paper" in "URL of
     remotely-hosted content" and press "Save": the window closes, no
     upload wizard opens, and the list shows a row "Remote" whose label
     is plain text and whose menu offers "Edit" and "Delete" (Rule 4).
     Open its "Edit", untick the box and press "Save": the window closes
     and the upload wizard opens at the same first step, asking for the
     component; close it with its "Cancel": the "Remote" row's menu
     offers "Edit", "Change File" and "Delete" (Rule 4a).
   - **The box ticked, the address left empty**: press "Add galley", type
     "Data" in "Galley Label", tick "This galley will be available at a
     separate website.", leave "URL of remotely-hosted content" empty and
     press "Save": the window closes and the upload wizard opens at the same
     first step; close it with its "Cancel": the list shows a row "Data"
     whose label is plain text and whose menu offers "Edit", "Change File"
     and "Delete". Open its "Edit": the box is unticked. Press the form's
     "Cancel" (Rules 2b, 4c, 6c).
   - **A galley with a file made remote, then local again**: on the "PDF"
     row press "Edit", tick "This galley will be available at a separate
     website.", type "https://example.org/paper" in "URL of remotely-hosted
     content" and press "Save": the window closes, no upload wizard opens,
     the label "PDF" is plain text, and the row's menu offers "Edit" and
     "Delete" only (Rule 4b). Open its "Edit" again: the box is ticked and
     the address reads "https://example.org/paper" (Rule 4). Untick the box
     and press "Save": the window closes, no upload wizard opens, pressing
     the label "PDF" downloads "article.pdf" ("preprint.pdf") again, and the
     menu offers "Edit", "Change File" and "Delete" (Rule 4b; Fields, Name
     and More Actions). Where the "PDF" row sits in the list after each
     "Save" is [A7](#a7), neither a pass nor a fail here.
   - **"Change File"**: on the "PDF" row press "Change File", attach
     "replacement.pdf" and go on to "Complete": the row still reads
     "PDF", and its link now downloads "replacement.pdf" (Rule 3).
   - **Control**: the page now shows "Order" above the list, which the
     empty list did not (Fields, the "Galleys" page). <sup>s</sup>

2. **Edit, order and delete galleys**

   Given: Journal Manager, on a scratch journal whose submission
   languages are English and French (Canada), with a scratch submission
   in English that carries two galleys with files, "PDF" and "HTML", both
   in English.

   - **The "Language" list with a second submission language**: open the
     submission's workflow, then side menu "Publication" › "Galleys", and
     the "PDF" row's "Edit": "Galley Label" holds "PDF", and "Language"
     holds "English" and offers "English" and "French (Canada)" (Fields,
     Language; Settings bullet 3).
   - **Leaving with unsaved changes**: replace the label with "PDF draft"
     and press the window's header "Close": it asks "The data on this
     form has changed. Do you wish to continue without saving?". Press
     "OK": the window closes and the row still reads "PDF". Open "Edit"
     again, replace the label with "PDF draft" and press the form's
     "Cancel": the window closes without asking, and the row still reads
     "PDF" (Rule 6a).
   - **Escape, and a press beside the window**: open "Edit" again, replace
     the label with "PDF draft" and press the Escape key with the caret
     still in the box: the window stays. Press the window's heading, which
     takes the caret out of the box, then Escape: the same question comes;
     press "Cancel": the window stays. Press the shaded page beside the
     window: the question comes again; press "OK": the window closes and the
     row still reads "PDF" (Rules 6a, 6d). With the caret still in the box,
     a press beside the window drops the text without asking [→ Custom pages
     & blocks, A21](U09-custom-pages-and-blocks.md#a21); that press is not
     made here.
   - **Edit and save**: open "Edit" again, replace the label with "PDF2",
     choose "French (Canada)" in "Language" and press "Save": the window
     closes, no upload wizard opens, and the row reads "PDF2" and "French
     (Canada)" at once, with no notice (Rules 6, 6c).
   - **"URL Path" refusals**: open the "PDF2" row's "Edit", type "pdf" in
     "URL Path" and press "Save": the window closes. Open the "HTML" row's
     "Edit" and press "Save" with each of these in "URL Path": "123"
     shows "The URL path can not be a number." under the box in place of
     its help line; "my galley" shows "This may only contain letters,
     numbers, dashes, underscores and periods."; "pdf" shows "The URL
     path has already been used and can not be used again."; each time
     the window stays open. Type "pdf_v1.x" and press "Save": the window
     closes (Rule 5). The red notices that show at the top right as the
     window closes, one for each refusal, are [A8](#a8), neither a pass
     nor a fail here.
   - **Ordering mode**: press "Order": it now reads "Save Order", each
     row's "…" button gives way to an up arrow and a down arrow, there is
     no "Cancel", and "Add galley" stays below the list. The first row's
     up arrow and the last row's down arrow move nothing (Rule 8a).
   - **Leaving without saving**: press the first row's down arrow: the
     two rows swap. Open "Title & Abstract" from the side menu and come
     back to "Galleys": the rows are in their earlier order (Rule 8c).
   - **"Save Order"**: press "Order", the first row's down arrow and
     "Save Order": the button reads "Order" again and the rows show their
     "…" buttons. Reload the page: the swapped order stays (Rule 8b).
   - **"Delete", then "Cancel"**: on the "HTML" row press "Delete": a
     window titled "Delete" asks "Are you sure you wish to delete this
     item? This action cannot be undone." with "OK" and "Cancel". Press
     "Cancel": the window closes and the row stays (Rule 9).
   - **"Delete", then "OK"**: press "Delete" again, then "OK": the row
     goes, with no notice (Rule 9).
   - **The Activity Log**: open the workflow header's "Activity Log": it
     reads 'A file "article.html" was deleted for submission {number} by
     {username}.' ("preprint.html" on a preprint server), {username}
     being the Journal Manager's (Side effects).
   - **No email**: the mail catcher holds no email to the scratch
     journal's accounts from any of these actions (Side effects).
   - **Control**: the "PDF2" row's link still downloads "article.pdf"
     ("preprint.pdf") (Rule 9). <sup>s</sup>

3. **A published version's galleys, its readers and a new version**

   Given: Journal Manager, on a scratch journal whose submission
   languages are English and French (Canada), with a published scratch
   article in English that carries three galleys: "PDF" (a file,
   English), "HTML" (a file, French (Canada)) and "Remote" (English,
   hosted at "https://example.org/paper").

   - **The published version's page**: open the article's workflow, then
     side menu "Publication" › "Galleys": "Order" sits above the list and
     "Add galley" below it, and the "PDF" row's menu offers "Edit", "Change
     File" and "Delete" (Rule 10).
   - **No new dependent files on a published version**: press "Edit" on the
     "HTML" row: the window shows a "Dependent Files" list with no "Upload
     File". Press the form's "Cancel" (Rule 10; Fields, Dependent Files).
   - **The remote galley**: the "Remote" row's label is plain text and its
     menu offers "Edit" and "Delete", with no "Change File". Its "Edit"
     shows "This galley will be available at a separate website." ticked,
     "URL of remotely-hosted content" holding "https://example.org/paper",
     and no "URL Path". Untick the box: the address box goes and "URL Path"
     appears. Tick it again: the address box is back, empty. Press the
     form's "Cancel" and open "Edit" again: the box is ticked and the
     address reads "https://example.org/paper" (Rules 4, 6a; Fields).
   - **A URL Path and an order on the published version**: open the
     "PDF" row's "Edit", type "pdf" in "URL Path" and press "Save": the
     window closes. Press "Order", arrange the rows as "Remote", "PDF",
     "HTML" with the arrows and press "Save Order" (Rules 8b, 10).
   - **The reader's page**: signed out, open the published article's page on
     the journal's public site: its galley links read "Remote", "PDF" and
     "HTML (French (Canada))", in that order. The "PDF" link's address ends
     in "pdf" and the "HTML" link's in a number; the "Remote" link opens
     "https://example.org/paper" (Side effects, "What readers see").
   - **A change reaches readers at once**: on "Galleys" open the "PDF"
     row's "Edit", replace the label with "PDF (corrected)" and press
     "Save". Reload the article's page: the link reads "PDF (corrected)"
     (Rule 10).
   - **The HTML galley's file replaced, its readers** {OJS}: signed out,
     press "HTML (French (Canada))" on the article's page: the galley's text
     opens, headed "Article" (see
     *[Article landing page & reading](U13-article-landing-page-and-reading.md)*,
     scenario 2).
     Journal Manager: on the "HTML" row press "Change File", attach
     "replacement.html", whose text is headed "Replaced article", and go on
     to "Complete". Signed out, press the link on the article's page again:
     the text is headed "Replaced article" (Rules 3, 10).
   - **The new version's copies**: press "Create New Version", beside
     "Unpublish" ("Unpost" on a preprint server), and answer "Yes" (see
     *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*,
     scenario 4). Open "Galleys" from the side menu and choose version 2 in
     "All Versions": the page lists "Remote", "PDF (corrected)" and "HTML"
     in that order, with the same languages. The "Remote" row's "Edit" holds
     "https://example.org/paper", the "PDF (corrected)" row's "Edit" holds
     "pdf" in "URL Path", and the "HTML" row's "Edit" offers "Upload File"
     under "Dependent Files", version 2 not being published (Rules 10, 11).
   - **Changing the copies**: on version 2 open the "PDF (corrected)" row's
     "Edit", replace the label with "PDF v2" and press "Save": the window
     closes, the path "pdf" accepted though the published version's galley
     has it. On the "PDF v2" row press "Change File", attach
     "replacement.pdf" and go on to "Complete": the label "PDF v2" downloads
     "replacement.pdf". Delete "Remote" with "Delete" › "OK": the row goes
     (Rules 3, 5, 11).
   - **The earlier version untouched**: choose version 1 in "All Versions":
     the page still lists "Remote", "PDF (corrected)" and "HTML", in that
     order, and the label "PDF (corrected)" still downloads "article.pdf"
     ("preprint.pdf") (Rules 1, 11).
   - **The reader's page beside version 2**: reload the article's page: it
     still reads "Remote", "PDF (corrected)" and "HTML (French (Canada))"
     (Rule 11; Side effects).
   - **The published version's galley deleted**: on version 1 press "Delete"
     on the "HTML" row, then "OK": the row goes. Reload the article's page:
     it reads "Remote" and "PDF (corrected)" (Rules 9, 10).
   - **Control**: choose version 2 in "All Versions": it still lists "PDF
     v2" and "HTML", and the label "HTML" downloads "replacement.html"
     ("preprint.html" on a preprint server) (Rule 11). <sup>s</sup>

4. **The Layout Editor builds, the Author reads** {OJS}

   Given: a Layout Editor and a Section Editor assigned to a scratch
   article in Production, the Section Editor's "Permissions" box
   unticked, and the article's Author.

   - **The Layout Editor**: open the article's workflow, then side menu
     "Publication" › "Galleys": it reads "No Items", with "Add galley"
     below. Press "Add galley", type "PDF" in "Galley Label", press "Save",
     choose "Article Text" as the component, attach "article.pdf" and go on
     to "Complete": the row "PDF" appears with "English", "Order" shows
     above the list, and the row's menu offers "Edit", "Change File" and
     "Delete" (Actors row 2; Rule 2).
   - **The Section Editor without "Permissions"**: the Section Editor
     opens the same page and the "PDF" row's "Edit", replaces the label
     with "PDF (final)" and presses "Save": the window closes and the row
     reads "PDF (final)" (Actors row 2; [OPS1](#ops1)).
   - **The Author**: the Author opens the article with "View" on My
     Submissions, then side menu "Publication" › "Galleys": the row "PDF
     (final)" with "English", its label downloading "article.pdf"; there is
     no "Order", no "Add galley" and no "…" button on the row (Actors rows
     2–4).
   - **Control**: the Layout Editor's page, opened the same way, showed
     "Order", "Add galley" and the row's "…" button (Actors row 2).
     <sup>s</sup>

5. **No galleys on a press** {OMP}

   Given: Press Manager, with a scratch monograph on the seeded press.

   - **The publication's side menu**: open the monograph's workflow: the
     pages under "Publication" in its side menu include no "Galleys"
     (Purpose).
   - **Control**: the same list of pages offers "Publication Formats"
     (Purpose). <sup>s</sup>

6. **The preprint's Author before and after posting** {OPS}

   Given: an Author with two preprints on a scratch preprint server, the
   first not yet posted, with no galley, and the second posted, with a
   galley "PDF"; and the Preprint Server Manager.

   - **The Author, before posting**: the Author opens the unposted preprint
     with "View" on My Submissions, then side menu "Preprint" › "Galleys":
     it reads "No Items", with "Add galley" below. Press "Add galley", type
     "PDF" in "Galley Label", press "Save", choose "Preprint Text" as the
     component, attach "preprint.pdf" and go on to "Complete": the row "PDF"
     appears, its label downloading "preprint.pdf", and "Order" shows above
     the list (Actors row 2; Rule 2).
   - **The Author's row menu**: the row's "…" button offers "Edit",
     "Change File" and "Delete", and no "More Information" (Actors rows 2
     and 4).
   - **"Change File" on the Author's own galley**: press "Change File",
     attach "replacement.pdf" and go on to "Complete": the "PDF" link now
     downloads "replacement.pdf" (Actors row 2; Rule 3).
   - **"Edit"**: open "Edit", replace the label with "PDF (author)" and
     press "Save": the row reads "PDF (author)" (Actors row 2; Rule 6).
   - **"Change File" on a galley the Preprint Server Manager left without a
     file**: Preprint Server Manager: on the same preprint's "Galleys" page
     press "Add galley", type "Print" in "Galley Label", press "Save", then
     the upload wizard's "Cancel". Author: reload the page and open
     "Galleys" again; on the "Print" row press "Change File", choose
     "Preprint Text" as the component, attach "preprint.pdf" and go on to
     "Complete": the label "Print" downloads "preprint.pdf" (Actors row 2;
     Rule 2b).
   - **The Author, after posting**: on the second preprint's "Galleys" page
     there is no "Order" and no "Add galley", and the "PDF" row's menu
     offers only "View". "View" opens a window headed "View Galley" with
     every field greyed out, "Save" greyed out and no "Cancel" (Actors row
     3; Rule 7).
   - **Posted, then taken back with "Unpost"**: Preprint Server Manager: on
     the first preprint press "Post" and confirm, then "Unpost" and confirm
     (see
     *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*,
     scenarios 15 and 3).
     Author: open that preprint's "Galleys" page again: there is no "Order"
     and no "Add galley", and the "PDF (author)" row's menu offers only
     "View" (Actors row 3; Rule 7).
   - **"Permissions" ticked again**: Preprint Server Manager: on the first
     preprint's "Production" entry choose "Edit" in the "More Actions" menu
     of the Author's row under "Participants", tick "Permissions" and press
     "OK" (see *[Stage participants](U35-stage-participants.md)*, scenario
     3). Author: reload the page and open "Galleys" again: "Order" and "Add
     galley" are back, and the "PDF (author)" row's menu offers "Edit",
     "Change File" and "Delete" (Actors rows 2 and 3).
   - **Control**: the Preprint Server Manager opens the second, posted
     preprint's "Galleys" page: it shows "Order" and "Add galley", and the
     "PDF" row's menu offers "Edit", "Change File" and "Delete" (Actors row
     2; Rule 10). <sup>s</sup>

7. **A Moderator's galleys and the "Permissions" box** {OPS}

   Given: a Moderator assigned to three preprints on a scratch preprint
   server, each carrying a galley "PDF": two not yet posted, the
   assignment's "Permissions" box ticked on one and unticked on the
   other, and one posted, with the box unticked.

   - **"Permissions" ticked, before posting**: open the first preprint's
     workflow, then side menu "Preprint" › "Galleys", and the "PDF" row's
     "Edit"; replace the label with "PDF2" and press "Save": the window
     closes and the row reads "PDF2" (Actors row 2).
   - **"Permissions" unticked, before posting**: on the second preprint
     the "PDF" row's "Edit" opens the window with every field greyed out,
     "Save" greyed out and no "Cancel" (Actors row 2; Rule 7;
     [OPS2](#ops2)).
   - **"Permissions" unticked, after posting**: on the posted preprint
     open the "PDF" row's "Edit", replace the label with "PDF posted" and
     press "Save": the window closes and the row reads "PDF posted"
     (Actors row 2; Rule 10).
   - **Control**: the first preprint's "Edit" window, opened the same
     way, let its fields be changed and had "Save" and "Cancel" (Actors
     row 2). <sup>s</sup>

8. **The Author role without "Permit submission metadata edit."** {OPS}

   Given: an Author and the Preprint Server Manager, on a scratch
   preprint server whose Author role has "Permit submission metadata
   edit." unticked.

   - **A galley added in the submission wizard**: the Author starts a
     new submission; on the wizard's "Upload Files" step they press "Add
     File", give the galley the label "PDF", upload "preprint.pdf" (see
     *[Submission wizard](U21-submission-wizard.md)*, scenario 15) and
     submit (Settings bullet 4).
   - **The "Galleys" page after submitting**: the Author opens the preprint
     with "View" on My Submissions, then side menu "Preprint" › "Galleys":
     the row "PDF" is listed, there is no "Order" and no "Add galley", and
     the row's menu offers only "View" (Actors row 3; Rule 7; Settings
     bullet 4).
   - **Control**: the Preprint Server Manager opens the same page: it shows
     "Order" and "Add galley", and the "PDF" row's menu offers "Edit",
     "Change File" and "Delete" (Actors row 2). <sup>s</sup>

9. **An editor's own submission**

   Given: a Section Editor who is also an Author, on a scratch journal,
   with two freshly submitted articles of their own, each carrying a
   galley "PDF" with a file: to the first they are assigned only as its
   Author, to the second as Section Editor too, that assignment's
   "Permissions" box unticked.

   - **Only its Author, from the editorial dashboard**: type the first
     article's dashboard address, the journal's own address followed by
     "/dashboard/editorial?workflowSubmissionId=" and the article's number:
     the workflow opens, and its side menu lists no "Galleys" (Actors row
     2).
   - **Only its Author, from My Submissions**: open the first article with
     "View" on My Submissions, then side menu "Publication" › "Galleys": the
     row "PDF" is listed. On a journal there is no "Order", no "Add galley"
     and no "…" button on the row; on a preprint server "Order" and "Add
     galley" show, and the row's menu offers "Edit", "Change File" and
     "Delete" [OPS1](#ops1) (Actors row 2).
   - **Section Editor too, from the editorial dashboard**: type the second
     article's dashboard address, then open side menu "Publication" ›
     "Galleys": "Order" and "Add galley" show, and the "PDF" row's menu
     offers "Edit", "Change File" and "Delete". Open "Edit", replace the
     label with "PDF (editor)" and press "Save": the window closes and the
     row reads "PDF (editor)" (Actors row 2).
   - **Section Editor too, from My Submissions**: open the second article
     with "View" on My Submissions, then side menu "Publication" ›
     "Galleys": "Order" and "Add galley" show, and the "PDF (editor)" row's
     menu offers "Edit", "Change File" and "Delete" (Actors row 2).
   - **Control**: the second article's side menu, opened by the same kind of
     dashboard address, listed the "Galleys" that the first one's did not
     (Actors row 2). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a galley added to a published version, with no DOI until the next
    version is published (Side effects, "DOIs"): it takes a journal that
    gives its galleys DOIs and a galley that comes late
  - a Site Administrator whose manager role there was ended, managing the
    galleys of a submission assigned to them as Section Editor (Moderator)
    (Actors, opening)
- **Nothing new to test**:
  - a new galley's place in the list, before and after a saved order
    (Rule 8d)
  - the header "Close" straight after a refused "Save" in a galley's
    "Edit" window, which closes it without asking as "Create New
    Galley"'s does in scenario 1 (Rule 6a)
  - the unsaved-changes question on a switch to the "Identifiers" tab,
    which needs galley identifiers switched on (Rule 6a; Settings
    bullets 1 and 2)
  - the Production Editor, Designer, Indexer and Proofreader, offered
    what the Layout Editor of scenario 4 is, and a Guest Editor with
    "Permissions" unticked, offered what the Section Editor of scenario
    4 is (Actors row 2)
  - a Site Administrator with a manager-level role in the journal or
    preprint server, offered what the Journal Manager of scenario 1 is
    (Actors, opening; Actors row 2)
  - a Journal Manager or a Layout Editor on a submission of their own,
    offered what the Section Editor of scenario 9 is (Actors row 2)
  - {OPS} the Author while a version is scheduled, or on a later version
    not yet posted, offered the "View" of scenario 6 (Actors row 3)
  - the "Dependent Files" list in an XML galley's "Edit" window, the one
    an HTML galley has in scenario 3 (Fields, the galley window)
  - the box ticked with no address in "Edit", on a galley with a file or
    on a remote galley: the local galley that scenario 1 gets from "Create
    New Galley" (Rule 4c)
  - Escape, and a press beside the window, in "Create New Galley" once the
    caret has left the changed box: the question scenario 2 meets in
    "Edit" (Rule 6d)
- **Register carries it**:
  - OPS2 (a Moderator without "Permissions" offered "Edit", "Add
    galley", "Save Order" and "Delete" that do not hold on any version not
    posted; Actors row 2; scenario 7 passes it)
  - OPS3 (the preprint's Author offered "Change File" on a galley whose
    current file someone else uploaded; Actors row 2)
  - A6 (any text kept as the remote address; Fields, the galley window)
  - A1 (the "Edit" window headed as an upload; Rule 6)
  - A7 (an edit sometimes moving a galley to the end of the list before
    any order is saved; Rule 8e)
  - A8 (a refused "URL Path" coming back as a red notice at the next
    save, or on the next page when the window is closed instead; Rule 5;
    scenario 2 passes it)
  - A5 (the ordering arrows unnamed for screen readers; Rule 8a)
  - A10 (the "Language" cell empty once the language is unticked in the
    journal's settings; Fields, the "Galleys" page)
  - A11 (a "Galley Label" of spaces refused in the wrong words; Fields, the
    galley window)
  - A12 (a label, a path or an address over its length making "Save" fail
    with no message; Fields, the galley window)
  - A13 (a galley added in ordering mode not showing in the list; Rule 8a)
  - OJS5 (an anonymous reviewer's new galley stored without a file while
    their list reads "No Items"; Actors row 1)
  - OJS4 (a PHP deprecation notice in the server's error log when an
    HTML galley is opened while the site has no "Site Name"; Side
    effects, "What readers see")
  - {OPS} the Author's two alerts and "Loading" in an HTML galley's window
    (Fields, the galley window): OPS2 of *Submission files*
  - a press beside the window, or Escape in "Create New Galley", with the
    caret still in the changed box, dropping the text without asking (Rule
    6d; scenario 2 goes round it): A21 of *Custom pages & blocks*
  - "Cancel" doing nothing after "Change File" on a new version's copy (Rule
    11a): A1 of *Submission files*
- **Owned by another feature**:
  - the roles the side menu does not offer the page (Actors row 1;
    *Workflow screen & stage access*, scenario 4)
  - the "Identifiers" tab of the galley's window (Actors row 5; Rule 6;
    *Identifiers*, scenarios 1 and 7)
  - a value typed on the "Identifiers" tab, then a switch to "Edit
    Metadata" or the header "Close" (Rule 6b; *Identifiers*, its
    register A17)
  - "Enable for Galleys" ticked (Settings bullet 1; *Identifiers*,
    scenario 1)
  - the "URN" plugin with "Galleys" ticked {OJS} (Settings bullet 2;
    *Identifiers*, scenarios 4 and 5)
  - the journal's Production notice (Side effects; *Production stage*,
    scenario 6)
  - a file added to the "Dependent Files" list, its row and its deletion
    (Fields, the galley window; *Submission files*, scenario 5)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-30), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | A galley's "Edit" window is headed "Upload a File Ready for Publication", though it uploads nothing | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A5](#a5) | The ordering arrows have no names for screen readers | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A6](#a6) | A galley's separate-website box keeps an address typed without "https://", and readers' link lands on "404 Not Found" | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A7](#a7) | Until an order is saved, an edit can move a galley to the end of the list | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A8](#a8) | A good "Save" in the galley window shows an earlier refused "URL Path" as a red notice | 🐞 | low | issues (claude), 2026-10-12 — re-verified |
| [A10](#a10) | A galley's "Language" cell is empty once its language is unticked in the journal's settings | 🐞 | minor | — |
| [A11](#a11) | A "Galley Label" of spaces is refused with the words of an issue galley, or with a raw code on a preprint server | 🐞 | minor | — |
| [A12](#a12) | A "Galley Label", "URL Path" or remote address that is too long makes "Save" fail with no message | 🐞 | minor · crash: server | — |
| [A13](#a13) | A galley added while the list is in ordering mode does not show in it | 🐞 | minor | — |
| [OJS4](#ojs4) | Opening an HTML galley writes a PHP deprecation notice to the server's error log while the site has no Site Name | 🐞 | low | — |
| [OJS5](#ojs5) | An editor who reviews the article anonymously adds a galley, and it is stored without a file while their list reads "No Items" | 🐞 | user-visible | — |
| [OPS2](#ops2) | On a version not posted, a Moderator without "Permissions" cannot edit, add, reorder or delete the galleys the page offers | 🐞 | medium | issues (claude), 2026-10-29 — re-verified |
| [OPS3](#ops3) | A preprint's Author is offered "Change File" on every galley and refused on files others uploaded | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OPS1](#ops1) | A preprint's Author manages the galleys while they may edit the preprint; a journal's Author never does | ✅ | — | issue report (claude), 2026-10-02 — rescoped to the Author |

### All apps

<a id="a1"></a>
**A1 — A galley's "Edit" window is headed "Upload a File Ready for Publication", though it uploads nothing** · 🐞 · low.
On a journal's or preprint server's "Galleys" page, a galley's "Edit"
opens a window headed "Upload a File Ready for Publication", the same
heading as the upload window that "Change File" opens. The window edits
the galley's label, language, address and URL Path and uploads nothing,
so the heading tells the editor they are in the wrong place. The older
galley list, which a preprint server's submission wizard still shows,
heads the same window "Edit a Layout Galley". Since: 2024-09-19 (the
rebuilt workflow's galley list) · Basis: probe, 2026-12-30.
<sup>f-a1</sup>

<a id="a5"></a>
**A5 — The ordering arrows are unnamed** · 🐞 · low.
In ordering mode each galley row shows an up and a down arrow that carry
no text and no label, so a screen reader announces two unnamed buttons
per row, with nothing to say which galley they move or in which
direction. The Contributors list's arrows read "Increase position of
{name}" and "Decrease position of {name}".
Basis: probe, 2026-12-30. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — A galley's separate-website box keeps an address typed without "https://", and readers' link lands on "404 Not Found"** · 🐞 · medium.
An editor adds a galley with "This galley will be available at a
separate website." ticked and types the address without "https://", such
as "www.example.org". "Save" keeps whatever is typed, with no message,
although the galley's field is meant to hold a web address. Once the
article or preprint is published, readers who press the galley's link
land on the journal's or server's own "404 Not Found" page instead of
the remote copy, and nobody on the editorial side is told. An editor who
learns of it can correct the address in the published galley's "Edit"
window.
A press's publication format window, which has the same address box,
refuses such an address before saving. Basis: probe, 2026-12-30.
<sup>f-a6</sup> <sup>td20</sup>

<a id="a7"></a>
**A7 — An edit can move a galley to the end of the list** · 🐞 · medium.
An editor who has never pressed "Save Order" expects the "Galleys" list
to keep its order when a galley is edited. Instead "Edit" › "Save"
sometimes moves the edited galley to the end, even with nothing changed:
Alpha, Beta, Gamma can become Beta, Gamma, Alpha1 once Alpha's label is
changed, and in another submission stay as they were. The same looseness
decides where a new galley lands (Rule 8d). Once an order is saved, an
edit keeps the galley's place, except among the galleys that share the
first place because they were added after it.
Basis: probe, 2026-12-30. <sup>f-a7</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 (OJS, OPS) saw "Edit" › "Save" move the galley only in some submissions, so the report's step 7 can find the list as it was; a new galley before any saved order also landed between two others, and one added after a saved order also just above the first galley, where the Summary has "right after"; an observation, no class or method the report names is changed (2026-12-30)

<a id="a8"></a>
**A8 — A good "Save" in the galley window shows an earlier refused "URL Path" as a red notice** · 🐞 · low.
A "Save" in a galley's "Edit" window that is refused for its "URL Path"
shows the reason under the box, as it should, and nothing at the top
right. Once the editor corrects the path and saves, the window closes
and the galley is saved, but a red notice at the top right now repeats
the earlier refusal ("The URL path can not be a number."), as if this
save had failed. Each refused "Save" leaves a notice of its own, and all
of them show together after the good save. If the editor leaves the
window after a refusal instead, with "Cancel" or the header "Close", the
notice shows once on the next page that loads, such as the dashboard.
"Create New Galley" does the same, its notice showing over the upload
wizard that opens. Nothing is stored wrong. Expected: the reason shows
when the "Save" is refused, and a save that succeeds shows no error. The
fault and its fix are the static page window's
([→ Custom pages & blocks, A11](U09-custom-pages-and-blocks.md#a11)).
Basis: probe, 2026-12-30. <sup>f-a8</sup> <sup>td21</sup>

<a id="a10"></a>
**A10 — A galley's "Language" cell is empty once its language is unticked in the journal's settings** · 🐞 · minor.
A manager unticks French (Canada) under both "Submissions" and
"Metadata" in Settings › Website › Setup › "Languages", with English left
ticked. A French (Canada) galley on an English submission then shows
nothing under "Language" on the "Galleys" page, where the name of its
language is expected. Its label, link and row menu are unchanged.
Basis: probe, 2026-12-30. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — A "Galley Label" of spaces is refused in the wrong words** · 🐞 · minor.
An editor types only spaces in "Galley Label" and presses "Save". The
window stays open, as it should, but the reason under the box is not
about this box: a journal reads "An issue galley label is required.",
which speaks of an issue's galley, and a preprint server shows the raw
code "##editor.submissions.galleyLabelRequired##", in English too.
Expected: words that say a galley label is required. After the refusal in
"Edit" and the window's "Close", the same words show again as a red
notice on the next page that loads, as in [A8](#a8).
Basis: probe, 2026-12-30. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — A "Galley Label", "URL Path" or remote address that is too long makes "Save" fail with no message** · 🐞 · minor · crash: server.
An editor types or pastes a "Galley Label" of more than 255 characters, a
"URL Path" of more than 64 or a remote address of more than 2,047, and
presses "Save". The server fails, and nothing on the screen says so: the
window stays open with a turning spinner and "Save" greyed out.
Shortening the text does not bring "Save" back, and leaving the window
loses what was typed. Expected: a message under the box that names the
limit.
Basis: probe, 2026-12-30. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — A galley added while the list is in ordering mode does not show in it** · 🐞 · minor.
An editor presses "Order", then "Add galley", fills in the window and
presses "Save". The window closes and the list shows the old rows alone,
so the galley seems not to have been added, and an editor may add it a
second time. "Save Order" or a reload brings it into the list, just below
the first row.
Basis: probe, 2026-12-30. <sup>f-a13</sup>

### OJS

<a id="ojs4"></a>
**OJS4 — Opening an HTML galley writes a PHP deprecation notice to the server's error log while the site has no Site Name** · 🐞 · low.
On a server whose PHP logs deprecation notices, a reader who opens a
journal's published HTML galley adds one to the error log:
"str_replace(): Passing null to parameter #2 ($replace) of type
array|string is deprecated". It comes while the site has no "Site Name"
(Administration › "Site Settings"), as on every fresh installation
([Site settings A1](U60-site-settings.md#a1)); once a name is set,
nothing is logged. Every visit writes it, signed in or not. The galley's
text shows normally, and no screen shows the notice. The cause: the
galley's page fills in the site's name wherever the file asks for it, and
uses the empty name unchecked. Expected a clean log; observed one notice
per visit.
Basis: probe, 2026-12-30. <sup>f-ojs4</sup> <sup>td16</sup>

<a id="ojs5"></a>
**OJS5 — An editor who reviews the article anonymously adds a galley, and it is stored without a file while their list reads "No Items"** · 🐞 · user-visible.
An assigned Section Editor or Editor who also has a review of the
submission of the type "Anonymous Reviewer/Anonymous Author" presses "Add
galley", fills in the window and presses "Save", and expects the upload
wizard and a new row. The window closes, no wizard opens, no message
appears, and the list still reads "No Items", after a reload too. The
galley is there all the same: the Journal Manager and the other editors
see its label as plain text, without a file. With a review of either
other type the wizard opens and the galley gets its file.
Basis: probe, 2026-12-30. <sup>f-ojs5</sup> <sup>td2</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint's Author manages the galleys while they may edit the preprint** · ✅ · intended divergence.
On a preprint server the galleys are the Author's to manage while they
may edit the preprint (with "Permissions" ticked on their assignment, and
before any version is posted or scheduled); otherwise they get "View"
only, after "Unpost" too until the box is ticked again (Actors row 3). On a
journal the galleys are production work: the Author never changes them,
and every role that reaches the "Galleys" page may, whatever its
"Permissions" box. Intended: the preprint server has no layout staff,
and its Author was given the galleys deliberately. The Moderator is not
part of this difference. The development team's stated rule for the
page is that the Preprint Server Manager and the Moderators may change
the galleys at any time, as a journal's editorial roles do. A Moderator
held back by an unticked "Permissions" box on a version not posted is
therefore the defect in [OPS2](#ops2), not an intended rule.
Since: 2026-07-27 (the Author's offer) · Basis: commit, 2026-09-24; probe, 2026-12-30.
Re-checked: issue report (claude), 2026-10-02 — rescoped (the
Moderator's half, once read as intended, moved to OPS2). <sup>f-ops1</sup>
<sup>td4</sup>

<a id="ops2"></a>
**OPS2 — On a version not posted, a Moderator without "Permissions" cannot edit, add, reorder or delete the galleys the page offers** · 🐞 · medium.
On a preprint server, a Moderator whose assignment on the preprint has
"Permissions" unticked (the box that allows changes to the
publication) is offered the whole "Galleys" page on a version that is not
posted: "Add galley", "Order", and "Edit", "Change File" and "Delete" on
each galley. Four of them fail. "Edit"
opens the galley's window with every field and "Save" greyed out. A new
galley's "Save" greys the "Create New Galley" window out, shows no
message and adds nothing; at the next page load a notice reads "This
galley can not be edited because it has already been published." "Save
Order" shows the new order for a moment, then the old one is back, with
no message. "Delete" shows "An unexpected error has occurred. Please
reload the page and try again." and the galley stays.
"Change File" works for the same Moderator, and so does "Upload File"
under an HTML galley's "Dependent Files".

This is so before the first posting, on a new version beside a posted
one, while the preprint is scheduled, and after "Unpost". On a posted
version everything on the page works: version 1 can be edited while
version 2 is refused.
Basis: probe, 2026-12-30. <sup>f-ops2</sup> <sup>td3</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 widens the reach: the refusals last on every version not posted (a new version beside a posted one, a scheduled preprint, one taken back with "Unpost"), where the report's title, Summary and Who have "before posting"; "Save Order" shows the new order for a moment before the old one is back, where the Summary has "at once"; and "Upload File" under an HTML galley's "Dependent Files" works beside "Change File"; an observation, no class or method the report names is changed (2026-12-30)

<a id="ops3"></a>
**OPS3 — A preprint's Author is offered "Change File" on every galley and refused on files others uploaded** · 🐞 · low.
On a preprint server, the Author who may edit their preprint (their
assignment has "Permissions" ticked, as installed, and the preprint is
not yet posted) is offered "Change File" on every galley. On a galley
whose file someone else uploaded (the Preprint Server Manager, a
Moderator), it opens "Upload a File Ready for Publication" showing only
"The current role does not have access to this operation.", and the
galley keeps its old file. The Author's own galley is refused the same
way once somebody else has changed its file. On a galley whose current
file the Author uploaded, and on one without a file, whoever added it,
"Change File" works. Nothing is lost: the Author can press "Delete", then
"Add galley", and upload the file to the new galley.
Basis: probe, 2026-12-30. <sup>f-ops3</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 adds two cases the Summary does not have: "Change File" works for the Author on a galley without a file, whoever added it, and is refused on the Author's own galley once somebody else has changed its file; an observation, no class or method the report names is changed (2026-12-30)

### Retired

<a id="a2"></a>
**A2 — "Close" drops unsaved changes without asking** · ✅ · retired. Overturned: not a bug.

<a id="a3"></a>
**A3 — An editor saving a galley at a separate website is asked for a file and offered "Change File"** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12226).

<a id="a4"></a>
**A4 — Changing the file of a new version's galley replaces the file readers download from the published version** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13637).

<a id="a9"></a>
**A9 — Closing the "Create New Galley" window with its header "Close" logs a script error** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12226).

<a id="ojs1"></a>
**OJS1 — Deleting a published galley that a new version copied fails** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13637).

<a id="ojs2"></a>
**OJS2 — One crafted visit decides what an HTML galley shows later signed-out readers** · ✅ · retired. Not on this version.

<a id="ojs3"></a>
**OJS3 — A replaced HTML galley file reaches readers who are not signed in up to a day late** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-12-30 at the tips of `stable-3_5_0`: ojs `1838d13871`,
ops `807f78b9f5`, omp `079b6c4f89`, each on lib/pkp `8b5600c3fc`;
ui-library `0f33b2fca9` (ojs, omp) and `71c96fb7a6` (ops, an ancestor of
the former with the same `managers/GalleyManager/`). The server side is
two app-side copies (OJS `controllers/grid/articleGalleys/`, OPS
`controllers/grid/preprintGalleys/`), which differ only where notes b, c,
e and f say. A drive or probe dated before 2026-12-30 ran on `main`
unless its note names `stable-3_5_0`; it is kept where the code it passed
through is the same here. The probes of 2026-12-30 drove the body and the
register on this version, two runs each on OJS and OPS (OMP for the lines
about a press), with the kept scripts `K1/k1.js` to `K4/k4.js` under
`lines/stable-3_5_0/shared/playwright/checks/U46-stable-3_5_0/`; notes td1
to td21 and the register's notes hold what they saw. A10 to A13 and OJS5
were driven on this version only.

<a id="fn-a"></a>
**a** — The page: `workflowConfigEditorialOJS.js` and
`workflowConfigAuthorOJS.js` `PublicationConfig.galleys` mount
`GalleyManager` with
`canCurrentUserEditPublication: permissions.canEditPublication` (`useWorkflowPermissions()`: the
submission's `canCurrentUserChangeMetadata`, false for an Author as soon
as any version is published or scheduled); OPS inherits both through
`useWorkflowConfigOPS()`'s `deepMerge` and overrides neither. The menu
item `galleys` (`submission.layout.galleys` "Galleys") is pushed by
`useWorkflowNavigationConfig{OJS,OPS}.js` under `canAccessProduction` in
the editorial view and unconditionally in the author view; OMP's
navigation has no `galleys` item (its `WorkflowPageOMP.vue` imports the
component but no OMP config mounts it; U36's probe of 2026-09-23 saw
"Publication Formats" and no "Galleys" on a press). "More Information":
`GalleyManager` has no such action (`useGalleyManagerActions.js`
`Actions`). Read on `stable-3_5_0` 2026-11-05 on PKP's default test
dataset as the manager `dbarnes`, two runs, OJS submission 17 and OPS
preprint 1: a galley with a file offered "Edit", "Change File" and
"Delete" (kept check `shared/playwright/checks/U45/I05A/i05a.js`,
`PART=u46`). The empty list of an editor who reviews anonymously {OJS}:
`classes/publication/maps/Schema.php` returns `galleys: []` when the
submission is anonymized for the user.

<a id="fn-b"></a>
**b** — Journal gate. Client: `getGalleyManagerConfiguration()` gives
`ROLE_ID_SUB_EDITOR`, `ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN` and
`ROLE_ID_ASSISTANT` every action but `galleyView`, and `ROLE_ID_AUTHOR`
`galleyList` alone outside OPS; `getManagerConfig()` keeps an action when
`hasCurrentUserAtLeastOneAssignedRoleInStage(submission, PRODUCTION, roles)`
(the stage's `currentUserAssignedRoles`, which carries a manager's
role unassigned). Server: `ArticleGalleyGridHandler` grants the edit
operations to the same four roles and never to `ROLE_ID_AUTHOR`;
`canEdit()` is `canUserAccessStage(PRODUCTION)`, with no publication
status and no metadata permission in it, so every role that passes
`WorkflowStageAccessPolicy(PRODUCTION)` gets an editable form. OJS roles
whose default stage set includes Production (`registry/userGroups.xml`):
Editor, Production editor, Section Editor, Guest Editor (manager or
sub-editor level), Designer, Indexer, Layout Editor, Proofreader
(assistant level). U44's drive of 2026-09-24 saw an assigned Section
Editor save a galley's "Identifiers" tab with "Permissions" unticked.
Site Administrator (Actors, opening): live-probed 2026-12-30 on OJS and
OPS, `admin` with the manager role ended on screen. Left with Section
Editor or Layout Editor (OJS) or Moderator (OPS) and assigned to the
submission in that role, "Permissions" unticked, they carried the whole
set through. Left with Copyeditor (OJS) and assigned, the workflow opened
with no "Publication" group. Every submission not assigned to them, a
published one included, opened as a header with an empty panel, the page's
script failing with "TypeError: object is not iterable (cannot read
property Symbol(Symbol.iterator))" (*Workflow screen & stage access*, A8);
so did, for an Editorial Board Member (OPS), one assigned to them.

<a id="fn-c"></a>
**c** — Preprint server gate. Client: `getAuthorActions()` returns, on
OPS, every action but "View" when `canCurrentUserEditPublication`, else
`galleyList` + `galleyView` (ui-library `4cd7582d`, 2026-07-27,
pkp/pkp-lib#13039); the editorial
roles get the journal's set whatever their assignment. Server:
`PreprintGalleyGridHandler` grants every operation to
`ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR`, `ROLE_ID_ASSISTANT` and
`ROLE_ID_AUTHOR`; its `canEdit()` is true for a site administrator,
then, on a published version, only for a manager or sub-editor, then
for a submission not yet submitted, then when
`Repo::submission()->canEditPublication()` holds, which judges the whole
submission: true for a manager-level role not bound by an assignment,
false for a person assigned as Author alone once any version is published
or scheduled, else true when one of their assignments has
`canChangeMetadata`. OPS's Author group has
`permitMetadataEdit="true"` and its Moderator (sub-editor) group too
(`registry/userGroups.xml`); OPS has no assistant group with a stage.
`canEdit()` feeds `editGalleyTab`/`updateGalley` (the form's
`$isEditable`), `initFeatures()` (ordering) and, since
pkp/pkp-lib#13637 (OPS `ef55e33bcd`, 2026-10-27),
`deleteGalley` and `clearPubId`; not `addGalley`'s form. The refused
delete was live-probed 2026-10-29 (note f-ops2). U44's drive of
2026-09-24 saw a Moderator with "Permissions" unticked get the
"Identifiers" tab read-only before posting, and the Author's row menu read "View" after posting.

<a id="fn-d"></a>
**d** — `GalleyManager.vue` (`PkpTable`, label
`submission.layout.galleys` "Galleys"; top controls
`GalleyManagerSortButton`, bottom controls `GalleyManagerActionButton`
`grid.action.addGalley` "Add galley"); columns from
`useGalleyManagerConfig.getColumns()`: `common.name` "Name"
(`GalleyManagerCellName.vue`: an `Icon` from `pkp.documentTypeIcons` by
`galley.file.documentType`; for a galley with a `urlRemote` or without a
file it asks for `DocumentDefault`, while the icons folder holds
`DefaultDocument.vue`, so nothing is drawn; the label in an `<a target="_blank">` to
`galley.file.url` when present and the galley has no `urlRemote`, plain
text otherwise), `common.language`
"Language" (`GalleyManagerCellLanguage.vue`:
`submission.metadataLocales[galley.locale]`), and a screen-reader-only
`common.moreActions` "More Actions" column whose `DropdownActions`
renders only when `itemActions.length`. Empty body: `TableBody.vue`
`grid.noItems` "No Items". scenarios.md's parity note of 2026-09-23: a
galley row reads "<label> <language>". The remote galley's plain label is
ui-library `4c772110` (2026-12-04, pkp/pkp-lib#12226).

<a id="fn-e"></a>
**e** — Adding: `galleyManagerStore.galleyAdd()` →
`useGalleyManagerActions.galleyAdd()` opens the legacy `addGalley`
operation titled `submission.layout.newGalley` "Create New Galley"; on
close, `openUploadWizardIfNeeded()` reads `closeData?.dataChanged?.[0]`
(the id that `updateGalley` returns through
`DAO::getDataChangedEvent($galley->getId())`), fetches the
publication's galleys and, for a galley with neither `urlRemote` nor
`submissionFileId`, calls `galleyChangeFile()`, which opens
`FileUploadWizardHandler::startWizard` titled `submission.upload.proof`
"Upload a File Ready for Publication" with `fileStage` proof, the galley
as association, and `revisedFileId` + `revisionOnly` only when the galley
already has a `submissionFileId`; otherwise the wizard's
`SubmissionFilesUploadForm` requires a component
(`submission.upload.noGenre` "Missing or invalid component!"). The
wizard's close runs `triggerDataChange()`, reloading the list. The
galley row is inserted by the form's `execute()` before the wizard
opens. The check on `urlRemote` and the file is the legacy grid's
`fetchRow()` check, restored by ui-library `85e23586` (2026-12-03,
pkp/ui-library#1071, pkp/pkp-lib#12226). The same commit has
`useGalleyManagerConfig.getItemActions()` leave "Change File" off a
galley with a `urlRemote`. A header "Close" hands the callback no close
data (`modalStore.js` `closeSideModalById()`), which the `?.` reads as no
galley: the list reloads and no wizard opens. OPS's legacy
grid titles the same operation `common.addFile` "Add File" (the
submission wizard's list); the workflow page uses the ui-library's
"Add galley" / "Create New Galley" on both apps.

<a id="fn-f"></a>
**f** — The form: `ArticleGalleyForm` / `PreprintGalleyForm` and
`articleGalleyForm.tpl` / `preprintGalleyForm.tpl` (identical but for
ids): `submission.layout.galleyLabel` "Galley Label" (required, help
`submission.layout.galleyLabelInstructions`), `common.language`
"Language" (select from the context's
`getSupportedSubmissionLocaleNames()` + the submission's
`getPublicationLanguageNames()` + the galley's own, sorted by locale
code, preselected `$locale|default:$formLocale`; live-probed 2026-09-24,
note q11: a new galley preselects the context's primary language,
whatever the submission's language, in the English and the French
interface alike), the checkbox
`submission.layout.galley.remotelyHostedContent` "This galley will be
available at a separate website." with `submission.layout.galley.remoteURL`
"URL of remotely-hosted content", `publication.urlPath` "URL Path" (help
`publication.urlPath.description`), the dependent-files grid when
`Repo::submissionFile()->supportsDependentFiles()` holds for the galley's
file (`text/html`, `application/xml`, `text/xml`), and `fbvFormButtons` "Save"/"Cancel" with `submitDisabled` and
`hideCancel` both bound to `$formDisabled`. The toggling is
`RepresentationFormHandler.js` (`toggleRemote_()` empties `urlPath` on
tick and `urlRemote` on untick; `#remote` shown only for a remote galley
on load). Server checks: label required (OJS message
`editor.issues.galleyLabelRequired` "An issue galley label is
required."; OPS `editor.submissions.galleyLabelRequired`, a key with no
English text), a locale among the submission's publication languages,
CSRF; the template marks the label `required`, so the client check
("This field is required.") fires first on an empty box; spaces alone pass
it and meet the server's (note f-a11). `urlRemote` gets no check in
the form; the schema's `url` rule (`schemas/galley.json`) is applied only
by the API. The tab handler's changed-data check (`form.dataHasChanged`)
runs on a tab switch; the header "Close" asks the same question
(note h).

<a id="fn-g"></a>
**g** — `ArticleGalleyForm::validate()` (OPS copy identical): digits only
→ `publication.urlPath.numberInvalid` "The URL path can not be a
number."; `Repo::galley()->getByUrlPath($path, $publication)` finding
another galley of the same publication →
`publication.urlPath.duplicate` "The URL path has already been used and
can not be used again."; the regex `^[a-zA-Z0-9]+([.\-_][a-zA-Z0-9]+)*$`
→ `validator.alpha_dash_period` "This may only contain letters, numbers,
dashes, underscores and periods.". A refused save re-renders the form
with the field error in place of the box's help line; no notice shows
while the window is open (live-probed 2026-09-24, note q10). The
refusal is also stored for the user as a form-error notification
(`Form::validate()`), which the page fetches and shows as a red notice
at the next successful save or page load, because
`AjaxFormHandler.handleResponse()` fires `notifyUser` from the form it
has just replaced and `articleGalleyForm.tpl` / `preprintGalleyForm.tpl`
has no in-place message box (note f-a8). Live-probed 2026-10-09 (Rule
5), OJS and OPS, two runs each: "123", "a/b" and a path another galley
of the version had were each refused with the message under the box and
no notice and no notification request while the window stayed open;
after a refusal, "Cancel" and a reload, the reopened "URL Path" was
empty.

<a id="fn-h"></a>
**h** — Editing: `galleyEdit()` opens the legacy `editGalley` operation
titled `submission.upload.proof`; `editGalley()` renders
`editFormat.tpl`, a tab set with `grid.action.editMetadata` "Edit
Metadata" (`editGalleyTab`) and, when `enableIdentifiers` (publisher IDs
on for `galley`, or a pub-id plugin with
`isObjectTypeEnabled('Representation')`), `submission.identifiers`
"Identifiers". `updateGalley()` answers with a data-changed event; the
list reloads through `triggerDataChange()`; no notification is sent.
Since ui-library `85e23586` (pkp/pkp-lib#12226) the "Edit" window's close
runs the same `openUploadWizardIfNeeded()` as "Add galley" (note e);
"View" does not. Driven 2026-12-03 (Rules 2b, 6c), OJS and OPS
`main` with `lib/ui-library` at the PR head `6f38a30f0d`, before its
merge, on PKP's default dataset as `dbarnes`, kept check
`shared/playwright/checks/sync/ui-library-1072/edit.js`: a galley added
without a file and left so, renamed "Bare renamed" in "Edit" › "Save",
got the wizard at "1. Upload File" (tabs "1. Upload File", "2. Review
Details", "3. Confirm"), and after its "Cancel" the list read "Bare
renamed"; a remote galley saved unchanged, and a galley with a file
saved and renamed "PDF renamed", got no wizard and the list showed the
new label.
Live-probed 2026-09-24 (Rules 2a, 6a), OJS and OPS: after a typed
label, or the remote box ticked, the header "Close" asked the same
question as a tab switch, in "Edit" and in "Create New Galley"; "OK"
closed the window with nothing sent and the old label kept. The form's
"Cancel" closed without asking and sent nothing. Rule 6's "Save"
showed the new label ("PDF2") and language ("French (Canada)") at once,
with no notice 3 seconds later; no "Save" had been refused before it
(after one, note f-a8). Live-probed 2026-10-09 (Rule 6's "Save"; Rule
6a's last sentence), OJS and OPS: an "Edit" saved with the path "ctl1" and no refusal before it
showed no notice, at the save and after a reload (two runs each). After
"123" was refused in "Edit", the header "Close" closed the window with
no question, the box still reading "123" (OJS three runs, OPS two);
control, two runs each: a path typed and not saved, the header "Close"
asked the question and "OK" closed the window. A field changed again after the refusal: note td12. Live-probed
2026-10-29 (Rules 2a, 6a), OJS and OPS, `main` and `stable-3_5_0`, two
runs each, on the dataset's submission 5 (OJS: `dbarnes` Editor,
`dbuskins` Section Editor, `gcox` Layout Editor) and 1 (OPS: `dbarnes`
Preprint Server Manager, `dbuskins` Moderator with "Permissions"
ticked): in "Create New Galley", "Close" with nothing changed closed
the window without asking; after "Galley Label" was changed it asked
the question and "OK" closed it; "Cancel" with a typed label closed it
without asking; nothing was added each time. "Galley Label" "cc29e
refused" with "URL Path" "123" › "Save" was refused under the box with
"The URL path can not be a number."; the header "Close" then closed the
window at once with no question, both boxes still filled, and the
reload showed that refusal as a red notice ([A8](#a8)). Live-probed
2026-10-09 (Rule 6b; Identifiers A17), OJS and OPS, `main` and
`stable-3_5_0`, two runs or more each, as the manager of a scratch
journal and preprint server on the galley "PDF" of an unpublished
submission: with a Publisher ID (OJS, OPS) or a URN suffix (OJS) typed
on "Identifiers" and not saved, the header "Close" raised no question
and the reopened tab's box was empty; a switch to "Edit Metadata"
raised the question, and so did "Close" after a changed galley label.

<a id="fn-i"></a>
**i** — `galleyView()` opens the same `editGalley` operation titled
`submission.layout.viewGalley` "View Galley" (the app's locale); the
form arrives with `$formDisabled` true because `canEdit()` is false,
which greys every field and "Save" and hides "Cancel", and a forced save
is refused with `galley.cantEditPublished` "This galley can not be
edited because it has already been published.".

<a id="fn-j"></a>
**j** — `GalleyManagerSortButton.vue`: `grid.action.order` "Order" /
`grid.action.saveOrdering` "Save Order", shown by `getTopItems()` when
the action is permitted and `galleys.value.length`;
`GalleyManagerCellActions.vue` swaps the row's `DropdownActions` for
`TableCellOrder` (two icon-only `<button>`s, `ChevronUp` /
`ChevronDown`, no text or aria-label) while `sortingEnabled`;
`useOrdering()` works on a copy, `moveUp()`/`moveDown()` stop at the
ends, `saveSorting()` posts the id list to the legacy `saveSequence`
and leaves ordering mode; its `cancelSorting()` is not wired to any
control. The server stores the order through `OrderGridItemsFeature`,
which `initFeatures()` adds only when `canEdit()`; without it
`saveSequence` answers success and stores nothing. The list is read
with `Collector::getMany()` ordered by `seq` alone. Every galley
added on screen is stored at position 0, and a saved order numbers the
galleys from 0, so galleys sharing a position come in whatever order the
database returns (Rules 8d, 8e). Ordering mode shows a copy of the list
taken when "Order" is pressed (`useOrdering()` `orderedItems`), so a
galley added meanwhile is missing from it until the mode is left (A13).
Live-probed 2026-12-30 (Rule 8c), OJS and OPS: "Galleys" pressed again in
the side menu, and "Activity Log" opened and closed, left the list in
ordering mode with the unsaved order shown; neither opens another page.

<a id="fn-k"></a>
**k** — `galleyDelete()`: `openDialog` titled `common.delete` "Delete",
message `common.confirmDelete`, actions `common.ok` "OK" (warnable) and
`common.cancel` "Cancel"; "OK" posts `deleteGalley`, which checks the
CSRF token (on a preprint server also `canEdit()`, note c), calls `Repo::galley()->delete()` (deleting every
submission file associated with the galley, whose own deletion takes its
dependent files), deletes the galley's notifications and, on a journal
in Copyediting or Production, updates the production notices.
Live-probed 2026-12-30 (Rule 9; Fields, the delete dialog), OJS and OPS:
the dialog opened with "OK" focused; the Escape key and a press beside it
closed it and deleted nothing. A galley already deleted in another window:
"Delete" › "OK" showed "An unexpected error has occurred. Please reload
the page and try again." and the row went; its "Edit" opened a window
reading only "Invalid representation."

<a id="fn-l"></a>
**l** — `useGalleyManagerConfig.getManagerConfig()` asks for the role
alone, never for the version's status; OJS `canEdit()` ignores the status;
OPS `canEdit()` narrows a published version to managers, sub-editors and
the site administrator. Seen in passing on 2026-09-23 on OJS and OPS: a
published (posted) version's galley menu still offered "Edit", "Change
File" and "Delete", and the "Edit" window kept its
fields and "Save" enabled.

<a id="fn-m"></a>
**m** — OJS and OPS `classes/publication/Repository::version()` clone
each galley with a new id and publication id, clear its `doiId` when DOI
versioning is on, and since pkp/pkp-lib#13637 (OJS `dce1f05be5`, OPS
`ef55e33bcd`, lib/pkp `a6ed3df00a`, 2026-10-27) clone the galley's
submission file, associated with the new galley, and every dependent file
of it, through `Repo::submissionFile()->add()`. The clones carry the same
`fileId`, so both read one stored file until one is revised:
`SubmissionFilesUploadForm::execute()` then edits only its own row, and
`Repo::submissionFile()->delete()` removes a stored file only when no
other submission file uses it. A copy made by the code before 2026-10-27
still points at the original's submission file (code reading; no screen
of this version makes one).

<a id="fn-n"></a>
**n** — The grid's `WorkflowStageAccessPolicy` asks for access to the
Production stage, not for the submission to be there; the page itself
follows the side menu's rules (note a). The notice update in `deleteGalley()`
and `updateGalley()` runs only when the submission sits in Copyediting
or Production.

<a id="fn-o"></a>
**o** — No `Mail::send`, `SubmissionLog` or `EventLog` call in either
grid handler or form; `Repo::submissionFile()->add()` writes
`submission.event.fileUploaded` on the file and
`submission.event.fileRevised` on the submission, for a version's copies
too (note m); `DAO::getDataChangedEvent()` carries no
notification. Notices: `NOTIFICATION_TYPE_ASSIGN_PRODUCTIONUSER` and
`NOTIFICATION_TYPE_AWAITING_REPRESENTATIONS` (OJS), the latter alone
(OPS, which shows no notice box). DOIs:
`Repo::submission()->createDois()` mints a galley DOI through
`Repo::doi()->mintGalleyDoi()` for each galley of the submission's
current publication without one, when galley DOIs are enabled; it runs at
publishing and at the earlier point "Automatic DOI Assignment" names.
The Production notice, live-probed 2026-12-30 (OJS): the assigned Section
Editor and Editor read it, the Journal Manager, the Layout Editor and the
Author did not. Any galley of the newest version cleared it, one without a
file and a remote one included; deleting version 2's only galley brought
it back though the published version 1 still had one, and deleting version
1's last while version 2 had one did not. OPS showed no box.
Search: `SubmissionSearchIndex` parses a galley's file by its type
(*Search*, note c).

<a id="fn-p"></a>
**p** — Reader side (not this spec's screen): `ArticleHandler` /
`PreprintHandler` split a published version's galleys into primary and
supplementary by the file's component, skip a galley with neither a
file nor `urlRemote`, and redirect a remote galley's view and download
to `urlRemote` before any file is read; `frontend/objects/galley_link.tpl`
builds the address from `Galley::getBestGalleyId()` (the URL Path when
set, else the id) and the text from `getGalleyLabel()`, which appends
" ({language name})" when the galley's locale differs from the page's.

<a id="fn-q"></a>
**q** — Settings. Bullet 1: each app's `MetadataSettingsForm`
`enablePublisherId` value `galley` (U44's Settings). Bullet 2: the URN
plugin's `isObjectTypeEnabled('Representation')`, `enableRepresentationURN`
(OJS and OMP only; OPS has no `plugins/pubIds`). Bullet 3:
`PKPContextService::add()` sets `supportedSubmissionLocales` to the
default submission locale when none is given; the form's language list
reads it (note f). Bullet 4: the role's `permitMetadataEdit`, copied
into each new stage assignment as `canChangeMetadata` (U40's edit gate);
saving a changed role rewrites `canChangeMetadata` on every assignment in
it (U35's Settings).
Live-probed 2026-12-30: "Enable for Galleys" unticked on a new journal and
a new server, "Identifiers" in the galley's window once ticked (OJS, OPS);
the "URN" plugin off on a new journal, the tab there with "Galleys" ticked
(OJS); no URN plugin listed on OPS. Bullet 3: note q11. Bullet 4: note
td19.

<a id="fn-s"></a>
**s** — Scenario seeding. Scenario 1 on a journal and scenario 5 run on
the seeded journal and press (`publicknowledge`, primary language English)
with the ready account `manager.maya` and scratch submissions of
`author.alex`, passwords as users.md gives them. Scenario 1 on a preprint
server and scenarios 2, 3, 4, 6, 7, 8 and 9 run on their own scratch
context from `POST scenarios/context`, with throwaway `users[]` (password:
the username twice): `manager` and `author` everywhere, plus `layoutEditor`
and `sectionEditor` (scenario 4, OJS), `sectionEditor`, the Moderator
(scenario 7, OPS), and one account with
`roles: ['author', 'sectionEditor']` (scenario 9). Every scratch preprint server is seeded
with a `sections[]` entry: one whose section stores no abstract word limit,
the seeded server's own included, answers the workflow's first page,
"Title & Abstract", with a server error, and its "Error" window covers the
panel. The Author role of a scratch preprint server keeps "Permit
submission metadata edit." ticked, as installed; scenario 8 seeds
`roles: {author: {permitMetadataEdit: false}}` (Settings bullet 4).
Scenarios 2 and 3 seed
`context.supportedSubmissionLocales: ['en', 'fr_CA']` (Settings bullet 3).

Scratch submissions come from `POST scenarios/submission`: galleys from
`galleys[]`, each `{label, locale, file}` or `{label, locale, urlRemote}`,
`file` the app's fixture (`article.pdf`, `article.html` on OJS;
`preprint.pdf`, `preprint.html` on OPS), scenario 3's "HTML" with
`locale: 'fr_CA'` and "Remote" with
`urlRemote: 'https://example.org/paper'`; a published or posted version
from `published: true`; the stage from `decisions` (scenario 1 on OJS
`['sendExternalReview']`, scenario 4
`['sendExternalReview', 'accept', 'sendToProduction']`; scenarios 2 and 9
seed none, so that scenario 9's first article stays clear of the "Error"
window of *Workflow screen & stage access*, A12); assignments from
`participants[]` with `canChangeMetadata` (`false` for scenario 4's
Section Editor, for scenario 7's second and third preprints, and for the
`sectionEditor` entry that names scenario 9's second submission's own
submitter). Each seeded galley's file is uploaded as `admin`, so the
Author's "Change File" in scenario 6 runs on the galley the Author adds on
screen and on the one the manager leaves without a file (OPS3), and
scenario 9 reads the menu without pressing "Change File". Seeded galleys
hold the places 0, 1, 2 in the order given, so an edit does not move them
(A7); a list with no saved order is made by adding the galleys on screen,
and no scenario reads the order of one. The URL Paths are typed on screen,
and no key makes a second version: scenario 3 uses "Create New Version",
after which an article published from Copyediting shows the "Copyediting"
page until "Galleys" is opened. Scenario 6 posts its first preprint on
screen, since a seeded posting leaves the Author's "Permissions" box
ticked.

Scenario 5's monograph is a scratch submission of the seeded press, which
has none; `galleys` on OMP is refused ("OMP has publication formats, not
galleys"). The replacement file is the fixture `replacement.pdf`; scenario
3's `replacement.html` is no fixture, the test writes it. Mail is read in
the mail catcher (Mailpit, `http://127.0.0.1:8025`), scoped by the scratch
context's addresses; a seeded submission's own emails never reach it. In
the scenarios {number} is the submission's number and {username} the
signed-in account's username.

<a id="fn-q1"></a>
**q1** — Live-probed 2026-09-24 (Actors rows 2–3; Fields, Name), OJS:
the Author's "Galleys" page, empty or filled, had no "Order", no "Add
galley" and no row button, also on a journal whose Author role had
"Permit submission metadata edit." ticked. Pressing the "PDF" label
downloaded the file and left an empty new tab, for the Author as for the
Journal Manager (OJS and OPS); nothing refused it.

<a id="fn-q2"></a>
**q2** — Live-probed 2026-09-24 (Actors row 2), OJS: the Journal
Manager, the unassigned Editor, the assigned Production editor, Section
Editor and Guest Editor (both with "Permissions" unticked), Layout
Editor, Designer, Indexer, Proofreader and `admin` each got "Order",
"Add galley" and the row menu with "Edit", "Change File" and "Delete"
(a remote galley's menu: note q8), and each
one's "Edit" › "Save" held after a reload. The Section Editor, the
Layout Editor and the Production editor also added a galley with a file,
saved an order, changed a file and deleted a galley; each held after a
reload. An assigned Copyeditor, whose role has no Production stage, got
no "Galleys" in the side menu.

<a id="fn-q3"></a>
**q3** — Live-probed 2026-09-24 (Actors row 2; Rule 7; OPS2), OPS, in
four runs across two sessions: a Moderator with "Permissions" unticked
on an unposted preprint was offered "Order", "Add galley" and "Edit",
"Change File", "Delete". "Edit" opened "Upload a
File Ready for Publication" with every field and "Save" greyed and no
"Cancel". "Add galley" › "HTML2" › "Save" sent one save, then showed the
window with every control greyed and no message; no galley was added.
"Order" › down arrow › "Save Order" put the old order back at once and
after a reload. "Change File" with `replacement.pdf` › "Complete" served
the new file. "Delete": note f-ops2. Once the preprint was
posted, the same Moderator's "Edit" › "Save" stored "PDF posted" and the
whole set held. Control: a Moderator with "Permissions" ticked had the
whole set before posting.

<a id="fn-q4"></a>
**q4** — Live-probed 2026-09-24 (Actors row 3; Rule 7), OPS: after
posting, and before posting with the Author role's permission unticked,
the Author's page had no "Order" and no "Add galley", and the row menu
read "View" alone. "View" opened "View Galley" with every field greyed,
"Save" greyed and no "Cancel", and only the "Edit Metadata" tab at the
install defaults; with "Enable for Galleys" ticked, its "Identifiers"
tab was read-only too, with its "Save" greyed.

<a id="fn-q5"></a>
**q5** — Live-probed 2026-09-24 (Fields, the "Galleys" page), OJS and
OPS: the heading read "Publication: Galleys" / "Preprint: Galleys"
(shown in capitals), above one table captioned "Galleys". With no galley
the table read "No Items", "Order" was absent and "Add galley" present,
for every editorial role and for the preprint's Author before posting;
the journal's Author got neither button.
Live-probed 2026-12-30, OJS and OPS: the same headings, table and buttons
for every editorial role, "Order" there with a single galley.

<a id="fn-q6"></a>
**q6** — Live-probed 2026-09-24 (Rule 2; Fields), OJS and OPS: "Create
New Galley" showed the Galley Label (with its help and asterisk),
Language, the remote box and URL Path. "Save" with the label empty
showed "This field is required." under the box and sent nothing. "PDF" ›
"Save" opened "Upload a File Ready for Publication" (steps "1. Upload
File", "2. Review Details", "3. Confirm"), step 1 asking "Select article
component" (OJS) or "Select preprint component" (OPS). After "Complete"
the row read "PDF | English", its label a link serving the file, with
the menu "Edit", "Change File" and "Delete" among its items.
Live-probed 2026-12-30, OJS and OPS: the same window, refusal, wizard and
row.

<a id="fn-q7"></a>
**q7** — Live-probed 2026-09-24 (Rule 2b), OJS and OPS: closing the
upload wizard with its header "Close", or with its "Cancel", before
uploading left an "Unfinished" row with a plain-text label and the menu
"Edit", "Change File", "Delete". "Change File" on it opened step 1 with
the component list.
Live-probed 2026-12-30, OJS and OPS: the same after "Close" and after
"Cancel", at once and after a reload.

<a id="fn-q8"></a>
**q8** — Live-probed 2026-09-24 (Rule 4), OJS and OPS: ticking
the box hid "URL Path" and emptied it, "Edit" showed the box ticked and
the address, and once published the reader's "Remote" link redirected
to https://example.org/paper. Driven on `stable-3_5_0`, OJS and OPS, on
PKP's default dataset as `dbarnes`: 2026-12-03 with `lib/ui-library` at
`0965897cf0` (pkp/ui-library#1071, merged as `85e23586`; Rules 4, 4a),
kept check `shared/playwright/checks/sync/ui-library-1072/edit.js`, and
2026-12-04 at `16032a97ba` (pkp/ui-library#1075, merged as `4c772110`;
Rule 4b), kept check
`shared/playwright/checks/sync/ui-library-1076/switch.js`: a new remote
galley's "Save" opened no upload wizard, and a galley with a file made
remote showed no link; unticking the box gave the link and the file's icon
back.

<a id="fn-q9"></a>
**q9** — Live-probed 2026-09-24 (Fields; A6), OJS and OPS:
"www.example.org" and "example" were saved in "Create New Galley" and in
"Edit", and "Edit" reopened with "example". Once published, the reader's
link redirected to the bare text under the article's own address
(`…/article/view/508/example`, OPS `…/preprint/view/297/example`),
which showed the journal's or server's "404 Not Found".

<a id="fn-q10"></a>
**q10** — Live-probed 2026-09-24 (Rule 5), OJS and OPS: "123" gave the
number message; "my galley", "pdf-", "-pdf", "pdf--x" and "a/b" gave the
letters message; "pdf_v1.x" and an empty box were accepted; "pdf" on a
second galley of the same version gave the duplicate message. Each
refusal kept the window open and showed the message under the box in
place of the help line, with nothing at the top of the window. Another
article's galley accepted "pdf", and so did a new version's copy, which
arrived already carrying it.
Live-probed 2026-12-30, OJS and OPS: the three messages again, "0" for the
first, "pdf..x", "_x" and "épreuve" among the second; "12.5" and
"pdf_v1.x-2" were accepted, and so was a path used on another submission
or another version.

<a id="fn-q11"></a>
**q11** — Live-probed 2026-09-24 (Fields, Language; Settings bullet 3),
OJS and OPS: a new context offered "English" alone. French (Canada),
added with "Add/Remove Languages", arrived unticked and joined the list
once ticked under "Submissions"; unticked again, an English submission's
"Create New Galley" offered English alone, while a French galley's
"Edit" and a French submission still offered French. A French (Canada)
submission in an English-primary context preselected "English", in the
English and the French interface; with French primary, English and
French submissions both preselected "French (Canada)". A galley saved in
French read "French (Canada)" in its row.
Live-probed 2026-12-30, OJS and OPS: the lists and the preselected language
as above, with English and with French as the primary language; a journal
and a server made on screen offered English alone.

<a id="fn-q12"></a>
**q12** — Live-probed 2026-09-24 (Rules 8a–8e; A7), OJS and OPS: with
"PDF" moved down, opening "Metadata" and coming back, or reloading,
showed PDF, HTML again, out of ordering mode, with no question. Before
any saved order a new "XML" landed last on OJS and first on OPS; on a
published version a new "HTML" did the same, and on OPS new galleys
landed last in four other runs. After a saved order, a new "EPUB"
landed second on both apps. With no order saved, Alpha, Beta, Gamma
became Beta, Gamma, Alpha1 after Alpha's "Edit" › "Save", and each
further edit moved its galley to the end the same way. This
version's reading, the reader's page with it: note td13.

<a id="fn-q13"></a>
**q13** — Live-probed 2026-09-24 (Rule 9; Side effects), OJS and OPS:
"Cancel" changed nothing, also after a reload. "OK" removed the row with
no notice. The preview's "PDF" reader address and its download, served
before, answered "not found" (404) afterwards. An HTML galley's
dependent image, served before, stopped downloading once the galley was
deleted, and the Activity Log recorded its deletion.
Live-probed 2026-12-30, OJS and OPS: the same for the manager, the Editor
and the Layout Editor (OJS), the Section Editor or Moderator, and the
preprint's Author.

<a id="fn-q14"></a>
**q14** — Live-probed 2026-09-24 (Rule 10), OJS and OPS: on a published
(posted) version, the Journal Manager, Section Editor and Layout Editor
(OJS) and the Preprint Server Manager and assigned Moderator (OPS) kept
"Order", "Add galley" and the full row menu, and the "Edit" window kept
its fields and "Save" enabled. "Edit" › "PDF (corrected)" › "Save"
showed "PDF (corrected)" on the article page opened at once; a saved
order and an added galley also showed there at once.

<a id="fn-q15"></a>
**q15** — Live-probed 2026-09-24 (Rules 1, 11), OJS and OPS: version 1
was set to Remote, HTML (French (Canada)), PDF (with a URL Path), in that
order. "Create New Version" gave the new version the same three rows,
order, languages, URL Path and address; relabelling and deleting there,
or adding an "EPUB", left version 1's list as it was. That each copy has
a file of its own is read in the code (note m) and driven by note td14.

<a id="fn-q16"></a>
**q16** — Live-probed 2026-09-24 (Rule 12), OJS: on an article in Review
and one in Submission, the unassigned Editor and the assigned Section
Editor got "Galleys" with "No Items" and "Add galley", and completed
"Add galley" › "PDF" › "Save" › the wizard's "Complete". Control: an
unassigned Layout Editor typing the page's address got an "Error" window
reading "The current role does not have access to this operation." A
preprint server's only stage is Production.
Live-probed 2026-12-30: adding, "Change File", "Edit", ordering and
"Delete" worked in Submission and Review (Editor, assigned Section
Editor), Copyediting, Production and on a declined submission (manager) on
OJS, and in Production and on a declined preprint on OPS. An assigned
Layout Editor had no "Publication" group before Production.

<a id="fn-q17"></a>
**q17** — Live-probed 2026-09-24 (Side effects, What readers see), OJS
and OPS: the links read by label in list order. On the English page the
French galley read "HTML (French (Canada))"; on the French page the
others read "PDF (anglais)" and "Remote (anglais)" and the French one
"HTML". The HTML galley's address ended in "/html-fr", the others in
their number; the remote galley's view and download redirected to its
address. Live-probed 2026-12-07 again (Side effects, What readers see;
OJS4), OJS and OPS on `main`, three runs, a scratch journal and
server with galleys "PDF", "HTML" (French), "Remote", "HTMLA" and
"HTMLB" (OPS without "HTMLB"): the article page listed them in that
order with the same brackets in English and French, the French galley's
address ended in "/html-fr", and pressing "Remote" landed on its
address. The log line is note f-ojs4.

<a id="fn-q18"></a>
**q18** — Live-probed 2026-09-24 (Side effects), OJS and OPS: adding,
editing, ordering and deleting galleys sent no email to any user of the
context (control: the on-screen publish delivered "Publication
Published" to the Author) and showed no notice. The Activity Log gained
the upload's 'Revision "article.pdf" was uploaded for file {number}.'
and 'The metadata for file "article.pdf" was edited by {username}.'
lines and the delete's 'A file "article.pdf" was deleted for submission
{number} by {username}.', naming the account's username; a label or
order change added none.
Live-probed 2026-12-30, OJS and OPS, on an unpublished and a published
version: no email once the background jobs had run (control: "Password
Reset Confirmation" arrived), no notice, nothing under "Tasks"; a refused
"123" showed as a red notice after the next good save. The log: note
td15.

<a id="fn-q19"></a>
**q19** — Live-probed 2026-09-24 (Settings bullet 4), OPS: with the
Author role's permission unticked before submitting, the Author added a
PDF galley in the submission wizard's "Upload Files" step with "Add
File"; once submitted, their rows read "View" only, with no "Add galley"
and no "Order". On a journal with it ticked, the Author still had no
controls.

<a id="fn-f-a1"></a>
**f-a1** — `useGalleyManagerActions.galleyEdit()` titles the modal
`submission.upload.proof`; the legacy `ArticleGalleyGridRow` /
`PreprintGalleyGridRow` titled it `submission.layout.editGalley` "Edit a
Layout Galley" (or "View Galley"). `GalleyManager.vue` first appears in
ui-library `f77229c3` (2024-09-19, "Initial Workflow side modal
implementation"). Live-probed 2026-09-24 on OJS and OPS: every "Edit"
was headed "Upload a File Ready for Publication", for the Journal
Manager, Section Editor, Layout Editor, the Moderator and the preprint's
Author; an HTML galley's window carried the "Dependent Files" list with
its own "Upload File". A preprint server's submission wizard, which
still shows the legacy grid, headed its "Edit" "Edit a Layout Galley"
and its add window "Add File".
Live-probed 2026-12-30, OJS and OPS: the same headings, for the manager,
Editor, Production editor, Section Editor, Layout Editor and `admin` (OJS)
and the manager, Moderator, `admin` and the preprint's Author (OPS); the
older list read "Add File" and "Edit a Layout Galley".
Issue report: [pkp-e2e#622](https://github.com/pkp/e2e/issues/622) ([docs/issues/U46-A1-galley-edit-window-upload-heading.md](../../../../docs/issues/U46-A1-galley-edit-window-upload-heading.md)).

<a id="fn-f-a5"></a>
**f-a5** — `TableCellOrder.vue` (note j). The Contributors list's
arrows carry screen-reader text (*Contributors & affiliations*, Rule
6). Live-probed 2026-09-24 on OJS and OPS: the galley arrows read as
`button: img` in the accessibility tree; the Contributors arrows as
"Increase position of Ava Author" / "Decrease position of Ava
Author".
Live-probed 2026-12-30, OJS and OPS: both buttons without text, label or
title and with an empty name in the accessibility tree, the Contributors
arrows named as above.
Issue report: [pkp-e2e#619](https://github.com/pkp/e2e/issues/619) ([docs/issues/U46-A5-ordering-arrows-unnamed.md](../../../../docs/issues/U46-A5-ordering-arrows-unnamed.md)).

<a id="fn-f-a6"></a>
**f-a6** — `ArticleGalleyForm` / `PreprintGalleyForm` add no check for
`urlRemote`; `schemas/galley.json` gives it `validation: ["url"]`, used
by `Repo::galley()->validate()`, which the grid never calls. OMP's
`formatForm.tpl` draws its address box as a `url` field, which the
browser-side check refuses; `PublicationFormatForm` has no server check.
Live-probed 2026-09-24 (note q9) and 2026-12-30 (note td20).
Issue report: [pkp-e2e#624](https://github.com/pkp/e2e/issues/624) ([docs/issues/U46-A6-remote-galley-address-not-checked.md](../../../../docs/issues/U46-A6-remote-galley-address-not-checked.md)).

<a id="fn-f-a7"></a>
**f-a7** — Note j: every galley added on screen shares position 0 until an
order is saved, so the galleys come in the order the database holds them,
and a changed row is sometimes stored in a new place and sometimes not.
Live-probed 2026-12-30, OJS and OPS, three galleys added on screen. OJS:
the first one renamed moved to the end in three submissions (Alpha, Beta,
Gamma became Beta, Gamma, Alpha1) and kept its place in six. OPS: ten
submissions kept their order; "Save" with nothing changed moved a galley
to the end once, and other edits did in both runs of another check. The
order was the same after a reload. "Edit" › "Cancel", "Delete" and "Change
File" on a galley with a file moved nothing; on OPS a "Change File" that
gave a file to a galley without one moved it to the end in both runs.
After a saved order an edit kept the place, except that on OJS the first
galley, renamed, once fell behind the one added after it.
Issue report: [pkp-e2e#617](https://github.com/pkp/e2e/issues/617) ([docs/issues/U46-A7-galley-format-moves-in-list-when-saved.md](../../../../docs/issues/U46-A7-galley-format-moves-in-list-when-saved.md)).

<a id="fn-f-a8"></a>
**f-a8** — Note g: `ArticleGalleyGridHandler::updateGalley()` /
`PreprintGalleyGridHandler::updateGalley()` answer a refusal with the
form drawn again, and the stored form-error notification waits until
the page's next notification request (the mechanism is *Custom pages &
blocks*' note f-a11). Live-probed 2026-10-09 (Rules 5, 6; Side
effects), OJS and OPS, two runs each (OJS a third), on scratch contexts
with scratch users, kept script
`shared/playwright/checks/U46/I09/i09.js`. In "Edit": "123" refused,
then "pdf2" saved, showed one red notice "The URL path can not be a
number." at the top right as the window closed, none after a reload,
and the reopened window held "pdf2"; "a/b" and a used path refused,
then "html2" saved, showed the letters message and the duplicate message
as two notices at once. "123" refused, then "Cancel": no notice until
the page was reloaded, which showed it once, and the dashboard opened
after it showed none. "123" refused, then the header "Close": no
notice until the dashboard was opened, which showed it once, and none
after its reload. "Create New Galley": "123" refused, then "new1" saved,
showed the notice with the upload wizard open, and none after the
wizard's "Cancel" and a reload. The same refusal and good save showed
the notice for the Journal Manager, an assigned Section Editor and an
assigned Layout Editor (OJS) and for the Preprint Server Manager, an
assigned Moderator and the Author of an unposted preprint (OPS). No
notification request was sent at a refusal; the request after the good
save, or the page load, returned one `notifyFormError` notification per
refusal, titled "Errors occurred processing this form" (the notice
shows its text alone). No request failed. OMP control: a monograph's
Publication menu listed "Publication Formats" and no "Galleys".
After a refusal and "Cancel", neither "Save Order" nor a confirmed
"Delete" shows the waiting notice; the reload after them does. Live-probed
2026-12-30, OJS and OPS: this, and note td21.
Issue report: [pkp-e2e#367](https://github.com/pkp/e2e/issues/367) ([docs/issues/U09-A11-static-page-refusal-repeated-after-save.md](../../../../docs/issues/U09-A11-static-page-refusal-repeated-after-save.md)).

<a id="fn-f-a10"></a>
**f-a10** — `GalleyManagerCellLanguage.vue` reads the name from
`submission.metadataLocales[galley.locale]` (note d), a list that no
longer holds a language unticked in both columns. Live-probed 2026-12-30
on this version, OJS and OPS, as the manager, a French (Canada) galley on
an English submission: "French (Canada)" before, an empty cell after. With
only one of the two columns unticked it was not driven; by the code the
"Metadata" column alone decides
(`getSupportedSubmissionMetadataLocaleNames()`, beside the languages of
the submission itself).

<a id="fn-f-a11"></a>
**f-a11** — `ArticleGalleyForm` checks the label under
`editor.issues.galleyLabelRequired` ("An issue galley label is
required."), the issue galley's text; `PreprintGalleyForm` under
`editor.submissions.galleyLabelRequired`, a key no OPS language file
holds. Live-probed 2026-12-30 on this version, OJS and OPS: "Save" was
sent, the window stayed open with the words above under the box, and after
"Close" and a reload they showed as a red notice.

<a id="fn-f-a12"></a>
**f-a12** — The form checks no length; `publication_galleys` holds `label`
255, `url_path` 64 and `remote_url` 2047 characters. Live-probed
2026-12-30 on this version, OJS and OPS: 255, 64 and 2,047 characters were
saved; 256, 65 and 2,048 answered 500 to
`POST …/grid/article-galleys/article-galley-grid/update-galley` (OJS) and
`…/grid/preprint-galleys/preprint-galley-grid/update-galley` (OPS). Label
and path were driven in "Edit" and in "Create New Galley", the spinner,
the greyed "Save" and the shortened text read in the latter, where the
header "Close" asks the question of Rule 6a before it closes; the address
in "Create New Galley" alone, its window seen to stay open, the spinner
and "Save" not read.

<a id="fn-f-a13"></a>
**f-a13** — Note j. Live-probed 2026-12-30 on this version, OJS and OPS, as
the manager with a remote galley: after "Save Order" the new galley stood
just below the one put first. "Cancel" in "Create New Galley" kept
ordering mode and the unsaved order.

<a id="fn-f-ojs4"></a>
**f-ojs4** — `HtmlArticleGalleyPlugin::_getHTMLContents()` fills the
placeholders `{$issueTitle}`, `{$journalTitle}`, `{$siteTitle}` and
`{$currentUrl}` with `str_replace()`; `siteTitle` is
`$site->getLocalizedTitle()`, null while `site_settings` holds no
`title`, as on a fresh install and on PKP's test dataset, and PHP 8.1
and later raise `E_DEPRECATED`, logged as "PHP Deprecated:
str_replace(): Passing null to parameter #2 ($replace) of type
array|string is deprecated in
…/plugins/generic/htmlArticleGalley/HtmlArticleGalleyPlugin.php". The
plugin builds the page at every read. First seen 2026-12-04 in the plugin
sandbox's PHP log (OJS `stable-3_5_0` `92e85f5b1c`, whose PHP reports
`E_ALL`). The test installs' PHP drops deprecations (the CLI `php.ini`'s
`E_ALL & ~E_DEPRECATED`), so their server logs never show it.
Live-probed 2026-12-07 on `stable-3_5_0` (OJS, one run, a scratch
journal; kit script `shared/playwright/checks/U46/I07E/i07e.js`,
`PART=reader`, with `shared/playwright/checks/U01/I07A/cli-request.php`):
the reader page's frame address, replayed signed out through the app's
`index.php` in the PHP CLI with `E_ALL`, logged that one line on each of
two requests in a row. On `main` the same day, with the Site Name set the
same requests logged nothing, and emptied again the line came back; a
preprint's HTML galley, a download with nothing filled in, logged
nothing. Live-probed again on this version 2026-12-30: note td16.

<a id="fn-f-ojs5"></a>
**f-ojs5** — `classes/publication/maps/Schema.php` returns `galleys: []`
when the submission is anonymized for the user (note a), so
`openUploadWizardIfNeeded()` finds no galley under the new id and opens no
wizard (note e). Live-probed 2026-12-30 on this version, OJS: as an
assigned Section Editor and an assigned Editor, with an accepted review of
the type "Anonymous Reviewer/Anonymous Author"; the Journal Manager and
another Section Editor then saw the label as plain text. Controls: with
"Anonymous Reviewer/Disclosed Author" and "Open" the wizard opened and the
file was stored.

<a id="fn-f-ops1"></a>
**f-ops1** — Notes b, c and l: OPS `PreprintGalleyGridHandler::canEdit()`
(OPS `807f78b9f5`) and ui-library `4cd7582d` (2026-07-27,
pkp/pkp-lib#13039: "galleys should be editable by author in OPS if he got
the permission"), against OJS's stage-access `canEdit()`. The
Moderator's half, re-read on 2026-10-02 in the code and the pkp issues
(`stable-3_5_0` included; driven there 2026-12-30, notes td3 and td4): ui-library `f9aca59b` (2025-01-06,
pkp/ui-library#478 for pkp/pkp-lib#10760, whose notes read "Edit actions
are available for editorial roles when the publication is not
published") gave the page's editorial roles every action whatever the
publication's edit permission, and a comment of 2026-07-27 on
pkp/pkp-lib#13039 states "Editorial roles can edit galleys anytime
(including publication is published)". The server's
`canEditPublication()` branch before posting dates from
pkp/pkp-lib#5750 (2020), when the legacy grid offered such a Moderator
"View" alone. The issue report recommends that the server follow the
page. Live-probed 2026-12-30: notes td3 and td4.
Issue report: [pkp-e2e#613](https://github.com/pkp/e2e/issues/613) ([docs/issues/U46-OPS2-moderator-galleys-offered-then-refused.md](../../../../docs/issues/U46-OPS2-moderator-galleys-offered-then-refused.md)).

<a id="fn-f-ops2"></a>
**f-ops2** — Note c: the client offers a sub-editor every action
whatever `canCurrentUserEditPublication`; the server's `canEdit()` then
disables the form, refuses `updateGalley` for a new galley with
`galley.cantEditPublished`, and leaves the ordering feature out, so
`saveSequence` answers success and stores nothing (note j);
`deleteGalley` refuses with `galley.cantEditPublished`, which the page
shows as its generic "Error" dialog, while the upload wizard asks
`canEditRepresentations()`. Live-probed 2026-09-24 (note q3): the
refused new galley's window showed no message, neither the
`galley.cantEditPublished` text nor any other. Re-walked 2026-10-29
(Actors row 2), OPS `main` and `stable-3_5_0`, two runs each, as
`dbuskins` (Moderator, "Permissions" unticked) on the dataset's
unposted submission 1: "Delete" › "OK" opened a dialog headed "Error"
reading "An unexpected error has occurred. Please reload the page and
try again."; after a reload the row was still listed and the galley
still stored. The `delete-galley` request answered 200 with
`status: false` and "This galley can not be edited because it has
already been published.". "Change File" stored and downloaded the
replacement file; "Edit", a new galley's "Save" and "Save Order" did
as note q3 says. This version's readings: note td3.
Issue report: [pkp-e2e#613](https://github.com/pkp/e2e/issues/613) ([docs/issues/U46-OPS2-moderator-galleys-offered-then-refused.md](../../../../docs/issues/U46-OPS2-moderator-galleys-offered-then-refused.md)).

<a id="fn-f-ops3"></a>
**f-ops3** — Note c: the Author's row menu offers "Change File" from
the edit permission alone; the refusal comes from the upload wizard.
Seen on `stable-3_5_0` 2026-12-30 in *Submission files*' drive (its
OPS2; `lines/stable-3_5_0/shared/playwright/checks/U36-stable-3_5_0/K2/k2.js`)
and live-probed 2026-12-30 in this feature's (note td4).
Live-probed 2026-09-24, OPS, three runs: "Change File" on a seeded
galley (its file uploaded as `admin`) and on a galley the Preprint
Server Manager added on screen opened the wizard showing only "The
current role does not have access to this operation.", and the galley
still served `preprint.pdf`. Control: on a galley the Author added,
"Change File" with `replacement.pdf` › "Complete" served the new
file.
Issue report: [pkp-e2e#614](https://github.com/pkp/e2e/issues/614) ([docs/issues/U46-OPS3-author-galley-change-file-refused.md](../../../../docs/issues/U46-OPS3-author-galley-change-file-refused.md)).

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-30 (Actors, opening; Rule 1), OJS and OPS, as
the manager, the Section Editor (Moderator) and the Author of a submission
with two versions: the side menu listed the pages once under "Publication"
("Preprint") and named no version. "Galleys" opened under "Publication:
Galleys" ("Preprint: Galleys") with the newest version's list. "All
Versions" offered "Version 1: {date}" and "Version 2: Unpublished"
("Unposted"); choosing version 1 kept "Galleys" open under the same
heading, with that version's list. The choice held through a visit to
another publication page; a reload returned to the newest version.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-30 (Actors row 1; OJS5), OJS: an assigned
Section Editor and an assigned Editor with a review of the type "Anonymous
Reviewer/Anonymous Author" read "No Items", with "Add galley" and without
"Order", whether the review was invited, accepted, completed or declined,
and in Production too; the Contributors list did the same. With "Anonymous
Reviewer/Disclosed Author" or "Open" both got the normal list. A galley
they added: note f-ojs5.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-30 (Actors rows 2 and 3; Fields, "More
Actions"; Rule 7; OPS2). OJS: "Order", "Add galley" and "Edit", "Change
File", "Delete" ("Edit", "Delete" on a remote galley) for the Journal
Manager, the unassigned Editor, the Production editor, the Section Editor
and Guest Editor with "Permissions" unticked, the Layout Editor, Designer,
Indexer, Proofreader and `admin`, each one's "Edit" › "Save" holding; the
Author had the list alone. OPS: the Preprint Server Manager and a
Moderator with "Permissions" ticked used the whole set before posting and
after. A Moderator with it unticked was offered the same and refused as
OPS2 says, before the first posting, on version 2 beside a posted version
1, while scheduled and after "Unpost"; after "Save Order" the old order was
back within about two seconds; "Change File" and "Upload File" under
"Dependent Files" worked, and on a posted version the whole set did.
A manager and a Section Editor (Moderator) who were the submission's
Author, on OJS and OPS: with no other assignment, no "Galleys" in the
workflow opened from the editorial dashboard, and from My Submissions the
list alone (OJS), or the whole set before posting and "View" after it
(OPS); assigned as Section Editor (Moderator) too, "Permissions" unticked,
or as Layout Editor (OJS), the whole set from both, on a published (posted)
submission too (not driven for the Layout Editor).

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-30 (Actors rows 2 and 3; OPS1, OPS3), OPS as
the Author: the whole set on the unposted preprint; "View" as the only
item, with no "Order" and no "Add galley", once posted, while scheduled,
and on version 1 and the unposted version 2 of a posted preprint. "View"
opened with every field and "Save" greyed. After "Unpost" the page stayed
at "View", the box "Permissions" of the assignment being unticked; ticked
there again, the whole set was back; ticked while a version was posted or
scheduled, nothing changed. "Change File": completed on the Author's own
galley and on a galley without a file that the manager had added; refused
on files uploaded by the seed's `admin`, the manager and a Moderator, and
on the Author's own galley after the manager had changed its file.
"Delete", then "Add galley", gave the galley a new file.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-30 (Actors row 4), OJS and OPS as the manager:
the menus of a PDF and an HTML galley read "Edit", "Change File" and
"Delete", and nothing else on the page led to the file's history or notes.
A file under the HTML galley's "Dependent Files" offered "More
Information", "Edit" and "Delete"; the first opened "Information Center:
{file name}" with "History" and "Notes".

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-30 (Fields, "Name"), OJS and OPS as the
manager: PDF, HTML, Word and picture files each had an icon of their own;
a plain text and an XML file shared a general one. A remote galley, one
that kept a file from before and one without a file had no icon and a
plain label. After "Change File" from a PDF to an HTML file the icon was
the HTML one, and nothing beside the label told of the second file.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-30 (Fields, "Dependent Files"), OPS as the
Author: "Edit" on an HTML galley whose file the manager had uploaded
raised the alerts "The current role does not have access to this
operation." and "undefined", and the list went on reading "Loading"; on
their own HTML galley the list loaded and an upload into it worked. Once
posted, "View" raised both on either galley. OJS and OPS as the manager:
the list stood in the "Edit" window of an HTML and an XML galley, not on a
PDF, a plain text file, a picture, a remote galley or one without a file,
nor in "Create New Galley".

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-30 (Rule 2a), OJS and OPS as the manager, on
"Create New Galley": the header "Close" with nothing changed closed at
once; with a label typed it asked, and "OK" closed the window; after
"Save" was refused for "123" it closed without asking; "Cancel" never
asked. No galley was added, no upload window opened and no script error
was logged, any of the four ways.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-30 (Rule 2c), OJS and OPS as the manager: the
wizard's "Cancel" after an upload, the same at each of its three steps.
OJS: `cancel-file-upload` answered 500, the window stayed open with no
message, and after a reload the label linked to "404 Not Found". OPS: the
window closed and the row had no file. On what was left, "Change File"
uploaded a file that was then served, and "Delete" removed the row.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-30 (Rules 3, 10), OJS and OPS: after "Change
File" › "Complete" on a published PDF and HTML galley, a visitor in the
same browser and in a fresh one, a Reader and the Author all got the new
file at once, after a second and a third file too (on OPS an HTML galley
downloads). Rule 10, for the Journal Manager, Editor, Production editor,
Section Editor, Guest Editor, Layout Editor and `admin` (OJS), and the
manager, two assigned Moderators and `admin` (OPS): each action was used
after publishing and showed on the reader's page at once. In an HTML
galley's "Edit" window the "Dependent Files" list no longer had "Upload
File".

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-30 (Rules 4, 4a, 4b, 4c, 6c), OJS and OPS as
the manager: a new remote galley opened no upload wizard, had a plain
label and offered "Edit" and "Delete"; an unchanged "Save" opened none
either. Unticked and saved, the wizard opened, and after its "Cancel" the
menu had "Change File" again. A galley with a file made remote, and made
local again, did as Rule 4b says, unpublished and published, the reader's
link going to the address and then to the file. The box ticked with no
address: in "Create New Galley", and with a remote galley's address
emptied in "Edit", "Save" opened the wizard; on a galley with a file the
window closed and the row was unchanged; "Edit" then showed the box
unticked. A new label saved on a galley without a file opened the wizard
and stood in the row after its "Cancel".

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-30 (Rules 6, 6a, 6b, 6d), OJS and OPS as the
manager, in "Edit" and in "Create New Galley": the header "Close" asked
with the caret in the changed box and out of it, and so did the move to
the other tab in "Edit". A press beside the window closed it without
asking with the caret in the box, the text gone after a reload, and asked
with the caret out; Escape did the same in "Create New Galley". In "Edit",
Escape did nothing with a box focused, and with the heading pressed first
it closed the window, asking after a change. After a refused "Save", a
field changed again made the header "Close" ask; it also asked after an
emptied label was refused with "This field is required.", since nothing had
been sent. A reload with a changed "Edit" open brought the browser's own
question once the caret had left the box, and nothing with the caret in it.
Enter in "Galley Label" of "Edit" saved and closed the window. A typed
identifier was lost without a question on Escape and on a press beside the
window, as on "Close".

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-30 (Rules 8 to 8e), OJS and OPS as the manager,
galleys added on screen. An order moved and not saved was dropped without a
question by another publication page or stage and back, a reload, the panel
closed and opened, the browser's Back and Forward, and another version
chosen. Before any saved order a new galley landed last in most
submissions, between two others on both apps, and first on OPS; after one,
below the first galley in most and above it in some; adding another turned
"One1, Late1" into "Late1, One1, Later" on both. The reader's page had the
list's order at every one of 11 readings in each of two submissions. Edits:
note f-a7.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-30 (Rules 9, 11, 11a; Side effects, "Files
deleted"), OJS and OPS as the manager. The dialog "Create New Version"
offered "Yes" and "No"; the copies had the label, language, URL Path,
address and order of the originals, a saved order and a never-saved one
alike, and a copy of each dependent file. "Change File" on either galley
left the other's download as it was. Deleting the published version's PDF
and HTML galleys raised no error and left the copies' links, files and
picture; deleting a copy left the earlier one's. Rule 11a: "Change File" ›
"Cancel" on the copy of a file uploaded by the Layout Editor (Moderator)
or by the seed's `admin` answered `status: false`, and after the second
"Cancel" the copy served the cancelled file; before "Create New Version"
the same person's "Cancel" had put the file back. It also did on the new
version for a file the version's maker had uploaded, whoever cancelled, and
for the file's own uploader. Cause: *Submission files*, note s.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-30 (Side effects, "Activity Log"), OJS and OPS as
the manager: "Create New Version" on a version with a PDF galley and an
HTML galley with a picture added an upload line for each of the three
files. A galley added with a file wrote the two lines a file uploaded to
"Production Ready Files" writes (OJS). A delete wrote the line quoted for
the file and for each dependent file, a remote galley's none; a label
change and a saved order wrote nothing.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-30 (Side effects, "What readers see"; OJS4), on
a server of the harness's own whose PHP logs deprecation notices. OJS: one
notice at each of two visits signed out and two signed in to a published
HTML galley, none from the article page or the PDF, and none once the
"Site Name" was set. OPS: the file downloaded and nothing was logged, with
a name and without. The article page's links, their order, brackets and
addresses: as note q17, on this version too.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-30 (Side effects, "DOIs"), OJS and OPS as the
manager, galleys ticked under "Items with DOIs". "Upon publication": every
galley without a DOI, a remote one too, had one after publishing. "Never":
none, at version 2 either. An earlier point chosen: the item had its DOI
before, the galleys theirs at publishing. A galley added to the published
version was listed on the "DOIs" page without one and had one once version
2 was published, with the setting on "Upon publication" and on the earlier
point; assigning it there by hand, or "Unpublish" and publishing again, was
not driven. With "DOI Versioning" on "No" the copies kept the originals'
DOIs; on "Yes" they got their own at publishing.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-30 (Side effects, "Search"), OJS and OPS, signed
out, once the background jobs had run: a made-up word in an HTML, a plain
text and an XML galley found the item; one in a PDF, a PostScript or a Word
file did not. With converters set, on a server of the harness's own, the
PDF, the PostScript file and the .doc were found. A replaced file's old
word and a deleted galley's word were gone after the next jobs.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-30 (Settings bullet 4), OPS: unticked, an existing
preprint's Author had "View" only; a preprint begun then had "Add File" in
"Upload Files", was submitted, and its page offered "View" only; ticked
again, both were the Author's to edit. OJS: the Author's page was the same
ticked, unticked and ticked again.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-30 (A6), OJS and OPS as the manager:
"www.example.org" was saved, and once published the reader's link landed on
"404 Not Found"; with the address corrected in the published galley's
"Edit" the link worked. OMP as the Press Manager: the format window's "OK"
refused "www.example.org" with "Please enter a valid URL.", nothing sent,
and saved it with "https://".

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-30 (Rules 5, 6; A8), OJS and OPS: "123" refused
in "Edit", then a good "Save", showed one red notice; two refusals for two
reasons showed two at once; a refusal followed by "Cancel" or "Close"
showed its notice once, on the next page loaded; in "Create New Galley" the
notice stood beside the upload wizard. The same for every account of note
td3 that may edit. A good "Save" with no refusal before it showed none.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Galleys" page, its list and columns | workflow › "Publication" / "Preprint" › "Galleys" | AFFW-419 · VUE-040 |
| "Order" / "Save Order" | above the list | AFFW-524 |
| "Add galley" → "Create New Galley" | below the list | AFFW-525 · GRID-068 · GRID-101 |
| Up and down arrows | the list in ordering mode | AFFW-526 |
| The label's file link | a row's "Name" | AFFW-527 |
| Row "Edit" / "View" | a row's "…" menu | AFFW-528 |
| Row "Change File" | a row's "…" menu | AFFW-529 |
| Row "Delete" and its dialog | a row's "…" menu | AFFW-531 |
| Galley window tabs "Edit Metadata", "Identifiers" {OJS} | row "Edit" | AFFW-735 · AFFW-736 |
| "Edit Metadata" form, "Save" / "Cancel" {OJS} | the window's first tab | AFFW-737 |
| Remote-content box and address {OJS} | the same tab | AFFW-738 |
| "Dependent Files" list {OJS} | the same tab, an HTML galley | AFFW-739 |
| Galley window tabs {OPS} | row "Edit" / "View" | AFFW-752 |
| "Edit Metadata" form, "Save" / "Cancel", remote box, "Dependent Files" {OPS} | the window's first tab | AFFW-753 |
| The galley's stored fields | — | SET-030 · SET-042 |

The legacy galley grids' own rendering (their list, row menu and "Add
galley" link) is reached by no current screen on a journal; on a
preprint server it survives only as the submission wizard's "Upload
Files" list (*Submission wizard*). Recorded in UNASSIGNED.md.

## Reference — code anchors

- Vue page: `lib/ui-library/src/managers/GalleyManager/` — `GalleyManager.vue`, `GalleyManagerCellName.vue`, `GalleyManagerCellLanguage.vue`, `GalleyManagerCellActions.vue`, `GalleyManagerSortButton.vue`, `GalleyManagerActionButton.vue`, `galleyManagerStore.js`, `useGalleyManagerActions.js`, `useGalleyManagerConfig.js`; `lib/ui-library/src/composables/useOrdering.js`; `lib/ui-library/src/components/Table/TableCellOrder.vue`, `TableBody.vue`
- Workflow mounts: `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js`, `workflowConfigAuthorOJS.js`, `useWorkflowConfigOPS.js`; `useWorkflowNavigationConfig/useWorkflowNavigationConfig{OJS,OPS}.js`; `useWorkflowPermissions.js`
- Legacy grids and forms: `ojs/controllers/grid/articleGalleys/{ArticleGalleyGridHandler,ArticleGalleyGridRow,ArticleGalleyGridCellProvider}.php`, `form/ArticleGalleyForm.php`; `ops/controllers/grid/preprintGalleys/{PreprintGalleyGridHandler,PreprintGalleyGridRow,PreprintGalleyGridCellProvider}.php`, `form/PreprintGalleyForm.php`; `templates/controllers/grid/{articleGalleys,preprintGalleys}/editFormat.tpl`, `form/{articleGalleyForm,preprintGalleyForm}.tpl`; `lib/pkp/js/controllers/grid/representations/form/RepresentationFormHandler.js`; `lib/pkp/classes/controllers/grid/feature/OrderGridItemsFeature.php`
- Model: `lib/pkp/classes/galley/{Galley,Repository,Collector,DAO}.php`; `ojs/schemas/galley.json`, `ops/schemas/galley.json`; `ojs|ops/classes/publication/Repository.php` (`version()`, `delete()`), `ojs|ops/classes/submission/Repository.php` (`createDois()`), `lib/pkp/classes/submission/Repository.php` (`canEditPublication()`, `canEditRepresentations()`), `lib/pkp/classes/submissionFile/Repository.php`
- Upload: `lib/pkp/controllers/wizard/fileUpload/form/SubmissionFilesUploadForm.php` (revision path)
- Reader: `ojs/pages/article/ArticleHandler.php`, `ops/pages/preprint/PreprintHandler.php`, `templates/frontend/objects/galley_link.tpl`; the HTML reader (OJS4): `ojs/plugins/generic/htmlArticleGalley/HtmlArticleGalleyPlugin.php`
- Unreached: `lib/pkp/pages/authorDashboard/PKPAuthorDashboardHandler.php` (`representationsGridUrl`), `ojs|ops/pages/authorDashboard/AuthorDashboardHandler.php` and `ops/pages/workflow/WorkflowHandler.php` (`_getRepresentationsGridUrl()`)
