---
name: sections
status: verified
---

# Sections

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal is divided into sections (for example "Articles" and "Reviews"),
and every article sits in exactly one of them. A Journal Manager keeps the
list of sections on Settings › Journal › "Sections": creates them, orders
them, closes them to new submissions, restricts them to editors, deletes
the empty ones, and gives each its own rules: a policy authors read before
submitting, an abstract requirement and word limit, a default review form,
how its heading and authors appear in an issue's table of contents, and the
editors to be assigned automatically to what is submitted to it. Authors
meet the sections when they start a submission; readers meet them on the
"Submissions" page of the About menu, in an issue's table of contents and,
on a preprint server, on the "Archives" page and each section's own page.
A press calls its sections **series** and keeps them on Settings › Press ›
"Series": a series is optional, a book may sit in none, and a series is
described for readers (prefix, subtitle, description, cover, ISSN) rather
than configured for intake [OMP1](#omp1). A preprint server keeps its
sections on Settings › Server › "Sections". <sup>a</sup>

## Actors & permissions

"Whoever opens the Settings pages" below is the rule
[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)
sets: a manager-level role with "Permit changes to Settings" (by default
the Journal Manager, the Editor and the Production Editor; on a preprint
server the Preprint Server Manager), and the Site Administrator, on a
journal always, on a press or preprint server only while they hold a
manager-level role there
⚠ [→ Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1).
Every other role (Section Editor, Guest Editor, the assistant roles,
Author, Reviewer, Reader) is refused the Settings pages. "Editorial
roles" below means the Site Administrator, the manager-level roles, and
the Section Editor and Guest Editor. The
assistant roles (a Copyeditor or a Funding Coordinator, for example; an
Editorial Board Member on a preprint server) are not editorial roles here:
the sections treat them as they treat an Author. Readers need no account.
<sup>b</sup> <sup>td23</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Keep the list of sections** (Settings › Journal › "Sections": "Create Section", a row's "Edit" and "Delete", the "Inactive" box, "Order"; Rules 1–7) | • whoever opens the Settings pages; nobody else <sup>b</sup> <sup>td23</sup> |
| **Be assigned automatically to new submissions in a section** ("Editorial Assignments" in the section's window; Rule 8) | • each user ticked there, when a submission arrives in the section, on every journal, press and preprint server, unless their account is disabled or they no longer hold the role; who of them is emailed: Rule 8a. The assignment itself is the *[Submission wizard](U21-submission-wizard.md)*'s (its Side effects) and its email *[Stage participants](U35-stage-participants.md#auto-email)*' <sup>c</sup> <sup>td25</sup> |
| **Submit to a section** (the "Section" choice of "Make a Submission") | • everyone who may submit, while the section is active and not restricted to editors; a section restricted to editors only to the editorial roles; an inactive section to nobody. The rules are the [Submission wizard](U21-submission-wizard.md#section-closed)'s (Rules 3, 17 there); this spec owns the switches (Settings bullets 1–2) <sup>d</sup> <sup>td23</sup> |
| **Read the sections' policies** (About › "Submissions"; Rule 12) {OJS OPS} | • any visitor, signed in or not: the policies of the sections open to authors<br>• the editorial roles: every section's policy, the inactive and editor-only ones included <sup>e</sup> <sup>td11</sup> |
| **Browse posted preprints** {OPS} (the "Archives" page and a section's page; Rules 14–16) | • any visitor, signed in or not <sup>f</sup> <sup>td13</sup> |
| **Read the journal's sections through the install's programming interface** {OJS} (Rule 17) | • a signed-in Site Administrator, or a manager-level role of that journal, whether or not the role has "Permit changes to Settings"<br>• refused: every other role, a manager of another journal, and a visitor who is not signed in <sup>g</sup> <sup>td24</sup> |

## Fields & validation

**The "Sections" tab** (Settings › Journal › "Sections"; Settings › Server
› "Sections" on a preprint server). A table headed "Sections" with the
button "Create Section" at its top right, joined by "Order" once the table
holds two rows, and the columns "Title", "Editors" and "Inactive". "Title"
shows the section's title; "Editors" the full names of the users ticked
under its "Editorial Assignments", separated by commas, or "None"; "Inactive"
a tick box, ticked for an inactive section (Rule 5). Each row opens, from
the arrow at its start, the links "Edit" and "Delete" (Rules 3, 7). Rows
stand in the journal's section order (Rule 4). A journal always has at
least one section (Rule 6), so the table is never empty. <sup>h</sup> <sup>td1</sup>

**The "Series" tab** {OMP} (Settings › Press › "Series"). The same table
headed "Series", with the button "Add Series" and the columns "Title",
"Categories", "Editors" and "Inactive". "Title" shows the series' prefix,
a space and its title; "Categories" the titles of the categories ticked in
the series' window, separated by commas, or "None". A sub-category is named
there by its own title ("Kay Sub"), where the window names it with its
parent ("Kay Cat > Kay Sub"). A new series takes no set place in the
table (Rule 2) ⚠ [OMP6](#omp6). A press with no series shows "No Items" in
the table [OMP1](#omp1). <sup>h</sup> <sup>td1</sup>

**The section window** opens from "Create Section" (headed "Create
Section") and from a row's "Edit" (headed "Edit"), and ends in "Save" and
"Cancel". "Save" on a valid window closes it, shows "Your changes have
been saved." at the top right and refreshes the table. A refused "Save"
leaves the window open. An empty required box shows "This field is
required." under it. Every other refusal shows as a notice at the top
right, where "Your changes have been saved." would show, and nothing is
marked under the box: a title or abbreviation of spaces only, a "Section
URL Path" of spaces only {OPS}, the inactive box ticked on the last active
section (Rule 6) and, on a press, the path and ISSN messages. A window
left open while the section is deleted from the table in another tab never
answers its "Save": the app fails, the window stays open with "Save"
greyed out and a spinner, no message shows, and after a reload the table
still has no row for the section
⚠ [A12](#a12). <sup>i</sup> <sup>td2</sup>

**Leaving the window without "Save".** "Cancel" closes it at once and
drops any change without asking. The back arrow at the window's top
("Close"), the Escape key and a press on the shaded page beside the window
close it at once when nothing has changed. Otherwise what they do depends
on the change: <sup>td2</sup>

- **A plain box or a tick box, changed and left.** All three ask "The data
  on this form has changed. Do you wish to continue without saving?".
  "OK" closes the window with nothing saved; "Cancel" on the question keeps
  the window and the change. Leaving the page asks the browser's own
  question about leaving. <sup>td2</sup>
- **A box changed, with the caret still in it.** The back arrow asks.
  Escape and a press on the shaded page close the window at once and the
  change is lost; the browser's question about leaving then comes at the
  next move to another page, though no window is open
  ⚠ [→ Custom pages & blocks A21](U09-custom-pages-and-blocks.md#a21).
  <sup>td2</sup>
- **Only "Section Policy" (a series' "Description") changed.** Nothing
  asks: the back arrow, a press on the shaded page, leaving the page and,
  once the box has been left, Escape all lose the text
  ⚠ [→ Custom pages & blocks A19](U09-custom-pages-and-blocks.md#a19).
  With the caret still in the box Escape does nothing. <sup>td2</sup>
- **After a "Save" refused with the notice at the top right** (an
  abbreviation of spaces only; on a press, a series' "Title" of spaces
  only). All three close the window at once and the change is lost: after
  a reload the window shows the old value. Leaving the page asks nothing
  either. Anything typed after the refusal makes the window ask again.
  <sup>td2</sup>
- **After a "Save" refused with "This field is required." under a box.**
  All three still ask, and so does leaving the page. <sup>td2</sup>

The window's fields, in screen order: <sup>i</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Section title" | Yes | One box per language the journal's forms use; only the journal's primary language is required. Empty: "This field is required." under the box. A title of spaces only passes that check and is refused with a notice that shows a raw code instead of a sentence ⚠ [A6](#a6). {OPS}: at most 80 characters, longer typing stops at the limit. <sup>i</sup> <sup>td2</sup> |
| "Abbreviation" | Yes | At most 80 characters, longer typing stops at the limit; per language as the title. Empty: "This field is required."; spaces only: "An abbreviated title is required for the section (English)". Nothing checks that two sections' abbreviations differ. A section with no abbreviation in the journal's primary language opens in "Edit" with the box empty, and its "Save" is refused with "This field is required." under the box, the window open, until one is typed; the table's "Inactive" box works on it as on any row. When another language is made the primary one ([Languages & locales](U57-languages-and-locales.md#journal-languages), Rule 11 there), a section whose title and abbreviation are in the old language only opens that way, its title too: the window shows the new language's "Section title" and "Abbreviation" boxes, both empty (the old language's texts show only once a box is pressed), and "Save" is refused under each until both are typed. A section brought over by an upgrade from 3.3 or 3.4 keeps its abbreviation. Effect: Settings bullet 12. <sup>i</sup> <sup>td2</sup> <sup>td18</sup> |
| "Section URL Path. Use hyphens (-) instead of spaces." {OPS} | Yes | Empty: "This field is required."; spaces only: the notice "An URL path is required for the section". Spaces before and after the text are dropped; any other text of any length is saved as typed: nothing checks its length, its characters or that another section already uses it ⚠ [OPS3](#ops3). Effect: Rule 16. <sup>i</sup> <sup>td14</sup> |
| "Section archive Description" {OPS} | No | Formatted text, per language as the title. Effect: Rule 16. <sup>i</sup> <sup>td1</sup> |
| "Section Policy" | No | Formatted text, per language as the title. Effect: Settings bullet 3. <sup>i</sup> <sup>td1</sup> |
| "Word Count", with the help "Limit abstract word counts for this section (0 for no limit)" | No | A number of words. The box takes up to 80 characters and saves any text without a message ⚠ [A2](#a2): text that starts with a number is cut to that number ("5,000" and "5.7" are saved as 5, "12 words" as 12), other text is saved as 0, no limit, and a negative number as typed. The box is empty (no limit) on a new section and on a new journal's first section; a "Save" with it empty stores 0, and it reads 0 from then on. {OPS}: a new server's first section has nothing stored until its window is first saved, and until then "Title & Abstract" of its preprints opens under an "Error" window without its form (Settings bullet 4). Effect: Settings bullet 4. <sup>i</sup> <sup>td3</sup> <sup>td20</sup> |
| "Review Form" {OJS} | No | A list whose first entry is "None / Free Form Review", followed by the journal's active review forms; the field is absent while the journal has no active review form. A form made inactive (the "Active" box of its row on Settings › Workflow › "Review" › "Review Forms") leaves the list. The "Edit" window of a section that had that form chosen then shows "None / Free Form Review" chosen, and the section's next "Save", even with nothing changed, drops its form: the form does not come back when it is made active again ⚠ [A11](#a11). A "Save" made while the journal has no active form, when the window has no list at all, drops it too. A window only looked at and closed changes nothing. Effect: Settings bullet 6. <sup>j</sup> <sup>td26</sup> |
| "Section Options": tick boxes "Mark this section as inactive and do not allow new submissions to be made to it.", "Will not be peer-reviewed" {OJS}, "Do not require abstracts", "Will not be included in the indexing of the journal" ("…of the server" {OPS}), "Items can only be submitted by Editors and Section Editors." ("Items can only be submitted by Managers and Moderators." {OPS}), "Omit the title of this section from issues' table of contents." {OJS}, "Omit author names for section items from issues' table of contents." {OJS} | No | All unticked on a new section and on a new journal's first section. Ticking the inactive box on the journal's last active section is refused (Rule 6). Effects: Settings bullets 1, 2, 5, 7–10. <sup>i</sup> <sup>k</sup> <sup>td27</sup> |
| "Identify items published in this section as a(n)" ("Identify items posted in this section as a(n)" {OPS}), with the help "(For example, "Peer-reviewed Article", "Non-refereed Book Review", "Invited Commentary", etc.)" ("(For example etc.)" ⚠ [OPS2](#ops2)) | No | Per language as the title. Effect: Settings bullet 11. <sup>i</sup> <sup>td16</sup> |
| "Editorial Assignments", with "Select the editorial users who should be assigned automatically to all new submissions to this section." | No | One tick box "Assign {name} as {role}" per user and per role that user holds, for every role of the manager, Section Editor or assistant level that works on the first stage of the workflow, as the role's stages are ticked on Users & Roles › "Roles": on a journal the Submission stage, on a preprint server its one stage. By default a journal offers the Journal editor, Section editor, Guest editor and Funding coordinator roles; the Journal manager's role has no stage ticked and the Production editor's works from Copyediting on, so neither is offered. A preprint server offers the Preprint Server manager and Moderator roles. A user holding two such roles has two boxes. With nobody in an offered role, the heading and its sentence show with no box under them. Effect: Rule 8. <sup>l</sup> <sup>td4</sup> |

**The series window** {OMP} opens from "Add Series" (headed "Add Series")
and a row's "Edit" (headed "Edit"), and ends in the note "Required fields
are marked with an asterisk: *", "Save" and "Cancel"; "Save" behaves as on
a journal. Fields in screen order: <sup>m</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Cover Image" | No | An uploader for a JPG or PNG picture; what it does with other files, and how a cover is removed: "A series' cover" below the table. <sup>m</sup> <sup>td5</sup> |
| "Prefix", with the help "Examples: A, The" | No | Per language. Shown before the title wherever the series is named. <sup>m</sup> <sup>td19</sup> |
| "Title" | Yes | Per language; the press's primary language required. Empty: "This field is required."; spaces only: a notice with a raw code [A6](#a6). <sup>m</sup> <sup>td2</sup> |
| "Subtitle" | No | Per language; typing stops at 255 characters. <sup>m</sup> <sup>td6</sup> <sup>td19</sup> |
| "Description" | No | Formatted text, per language. <sup>m</sup> <sup>td1</sup> |
| Tick boxes "Mark this series as inactive and do not allow new submissions to be made to it." and "Don't allow authors to submit directly to this series." | No | Unticked on a new series. Effects: Settings bullets 1, 2. <sup>m</sup> <sup>td9</sup> |
| "ISSN": "Online ISSN" and "Print ISSN", under a paragraph on ISSNs with a link "ISSN International Centre" | No | The paragraph reads "…is an eight-digit number which identifies periodical publications including electronic serials…". Typing stops at 16 characters per box. A value that is not a valid ISSN with its hyphen ("0378-5955"), "03785955" and a wrong last digit included: "Please enter a valid ISSN."; the same value in both: "Online and print ISSN must not be the same." <sup>m</sup> <sup>td6</sup> |
| "Order of monographs", with "Choose how to order books in this series." | No | The list "Title (A-Z)", "Title (Z-A)", "Publication date (oldest first)", "Publication date (newest first)", "Series position (lowest first)", "Series position (highest first)". A new series arrives on "Title (A-Z)" and keeps it unless it is changed. Effect: Settings bullet 15. <sup>m</sup> <sup>td5</sup> |
| "Editorial Assignments", with "Select the editorial users who should be assigned automatically to all new submissions to this series." | No | As on a journal. By default a press offers the Press editor, Series editor and Funding coordinator roles; the Press manager's role has no stage ticked and is not offered. Effect: Rule 8. <sup>l</sup> <sup>td4</sup> |
| "Categories" | No | One tick box per category of the press, a sub-category named with its parent ("Social Sciences > Anthropology"). The boxes stand in the order of the press's "Categories" tab ([Categories](U16-categories.md)), each sub-category after its parent. Absent while the press has no category. Effect: the table's "Categories" column only ⚠ [OMP4](#omp4). <sup>m</sup> <sup>td1</sup> |
| "Path", with "The series's URL will be: {address}" | Yes | Typing stops at 32 characters. Letters, digits, ".", "/", "_" and "-" are accepted; anything else is refused with "The series path must consist of only letters and numbers." ⚠ [OMP2](#omp2); an empty box gets "This field is required." under it; a path another series of the press has: "The series path already exists. Please enter a unique path." A path holding "/" is saved as typed, but the series then has no page of its own (Rule 10c). The help's address always ends in the word "Path", never in the path typed or saved ⚠ [OMP8](#omp8). <sup>m</sup> <sup>td6</sup> <sup>td17</sup> |

**A series' cover** {OMP}, the window's "Cover Image": <sup>m</sup>
<sup>td5</sup>

- **A saved cover.** The window shows the picture with a "Delete" link,
  which asks, under the heading "Confirm", "Are you sure you wish to delete
  this item? This action cannot be undone." and on "OK" removes the cover
  at once. When the cover the window still shows was deleted in another tab
  meanwhile, "OK" pops a browser message, "The cover image and thumbnail
  files could not be found. They may have already been deleted. Try
  reloading the page.", and the "Confirm" window stays open; when the
  series itself was deleted, the message says that a category does not
  exist ⚠ [OMP11](#omp11). <sup>td5</sup>
- **A picture chosen and not saved.** Choosing a picture hides the current
  one and its "Delete" until the window is saved or opened again. A chosen
  picture alone does not count as a change: the window's back arrow closes
  it without the question, and the picture is not kept. <sup>td5</sup>
- **A file that is no JPG or PNG picture.** The uploader offers JPG, PNG and
  SVG files. With an SVG uploaded, or a text file named ".png", "Save" keeps
  nothing and shows no message ⚠ [OMP3](#omp3). A GIF is refused in the
  uploader with "File extension error."; "Save" then saves the window's
  other changes and leaves the old cover as it was. <sup>td5</sup>
- **A damaged PNG.** A PNG damaged inside its picture data (a sound PNG
  with the last byte of its picture data's checksum changed, and its start,
  which gives the file's type and size, left intact) uploads like any
  picture, and "Save" then never answers: the window stays open with "Save"
  greyed out, the series' other changes are saved, and a cover the series
  already had turns into a broken picture ⚠ [OMP10](#omp10). In "Add
  Series" the series is made all the same, without a cover. The broken
  picture's "Delete" removes the cover, though its message says that the
  files could not be found [OMP11](#omp11). <sup>td5</sup>

## Rules & state

<a id="list"></a>
1. **The list.** The Sections tab lists every section of the journal,
   active and inactive, in the journal's section order (Rule 4). A new
   journal arrives with one section, "Articles" (abbreviation "ART", policy
   "Section default policy"); a new preprint server with "Preprints"
   ("PRE", path "preprints"); a new press with no series [OMP1](#omp1).
   <sup>h</sup> <sup>n</sup>
<a id="create"></a>
2. **Creating a section.** "Create Section" opens an empty window; "Save"
   adds the section as the last row of the table, whether or not an order
   has been saved before, active and with nobody under "Editors" unless
   boxes were ticked. <sup>i</sup> <sup>td7</sup>
   - 2a. A press gives a new series no fixed place: before an order is
     kept it can land anywhere in the table, and after "Order" and "Done"
     it lands beside the first row, never last [OMP6](#omp6).
<a id="edit"></a>
3. **Editing a section.** A row's "Edit" opens the window filled with the
   section's saved values; "Save" replaces them all. The change reaches
   every screen that names the section: the start form's "Section" list,
   the dashboard's "Section" filter {OJS OPS}, the "Section" list of an
   article's "Issue" page ("Preprint entry" on a preprint
   server; on a press the "Series" list of a book's "Catalog Entry" page)
   and the reader pages. <sup>i</sup> <sup>td7</sup>
<a id="order"></a>
4. **The section order.** The journal keeps one order of its sections,
   set on the Sections tab. <sup>o</sup> <sup>td8</sup>
   - 4a. "Order" turns the rows into drag handles and adds "Done" and
     "Cancel ordering" under the table. Drag a row to its new place and
     press "Done" to keep the order, or "Cancel ordering" to put the rows
     back as they were.
   - 4b. While ordering, "Create Section" ("Add Series" on a press) and
     "Order" do nothing, and the rows' arrows are gone, with their "Edit"
     and "Delete". A row's "Inactive" box still asks its question (Rule 5);
     "OK" saves the box and puts the rows back in the order last kept, with
     the table still ordering ⚠ [A13](#a13). Leaving for another tab (for
     example "Masthead") and coming back shows the table still ordering,
     with the dragged order and no question; a reload drops an order not
     kept with "Done".
   - 4c. Every list of sections follows the order, those of the
     statistics apart (Rule 4d): the start form's "Section" list
     ([Submission wizard](U21-submission-wizard.md#section-closed)), the
     dashboard's "Section" filter {OJS OPS}
     ([Submissions dashboard](U23-submissions-dashboard.md#filters)), the
     "Section" list of the "Issue" page
     ([Publish, schedule & versions](U49-publish-schedule-and-versions.md)),
     the policies on the "Submissions" page (Rule 12) and the default order
     of the headings in an issue's table of contents
     ([→ the table of contents](U50-issues.md#issue-toc)). On a press it is
     the order of the wizard's "Series" choice, of a book's "Catalog
     Entry" list, of the series in the "Filters" of the manager's Catalog
     page (inactive ones included and not marked;
     [Catalog management](U70-catalog-management.md)) and, for readers, of
     the links after "Series:" on the catalog page and of those under
     "Series" in the "Browse" block
     ([Catalog browse](U68-catalog-browse.md), its Rules 6 and 12, which
     say when each list shows).
   - 4d. The statistics are the exception {OJS OMP}: the "Filters" of
     Statistics › "Articles" ("Monographs" on a press) and of Statistics ›
     "Editorial Activity" list the sections (series) in the order they were
     made, whatever order the manager keeps ⚠ [A14](#a14). A preprint
     server's follow the kept order.
<a id="inactive"></a>
5. **Active and inactive.** A section is active or inactive. Pressing the
   "Inactive" box of an active row asks "Are you sure you wish to
   deactivate this section?" in a window headed "Confirm", with "OK" and
   "Cancel"; "OK" ticks the box and shows "Your changes have been saved.".
   Pressing the ticked box of an inactive row asks "Are you sure you wish
   to activate this section?" and "OK" unticks it. A press asks the same
   two questions about a "series" ("…deactivate this series?",
   "…activate this series?"). The window's box "Mark
   this section as inactive…" does the same on "Save". An inactive section:
   <sup>k</sup> <sup>td9</sup>
   - 5a. is no longer offered to anyone starting a submission, and a draft
     already in it stops at the "Section Closed" page for its owner,
     whether Author, Section Editor or manager, until the section is active
     again ([→ section closed](U21-submission-wizard.md#section-closed));
   - 5b. stays in the Sections tab, in the dashboard's "Section" filter
     {OJS OPS} and on its preprint server page (Rule 16), and is offered on
     the "Section" list of the "Issue" page (Rule 3) as "{section}
     (Inactive)";
   - 5c. keeps its published articles where they are;
   - 5d. drops off the "Submissions" page for everyone but the editorial
     roles (Rule 12).
   A press's inactive series is likewise left out of the "Series" choice
   of the submission wizard ([Submission wizard](U21-submission-wizard.md),
   Settings bullet "Sections") and shown as "{series} (Inactive)" in the
   "Series" list of a book's "Catalog Entry" page
   ([Catalog management](U70-catalog-management.md)). A draft already in
   it stops as in 5a, on the page headed "Section Closed" that reads
   "{press} is not accepting submissions to the {series} series.". For
   readers it leaves the "Browse" block and stays among the catalog page's
   "Series:" links ⚠ [→ Catalog browse A5](U68-catalog-browse.md#a5).
<a id="last-active"></a>
6. **At least one active section.** A journal and a preprint server keep
   at least one active section. Each way of closing the last active one is
   refused with the notice "At least one section must be active. Visit the
   workflow settings to disable all submissions to this journal." ("…to
   this server.") at the top right: <sup>k</sup> <sup>td9</sup>
   - 6a. its "Inactive" box and "OK": the box stays unticked;
   - 6b. "Mark this section as inactive…" ticked in its window and "Save":
     the window stays open with the box still ticked, and nothing is saved;
   - 6c. its "Delete" and "OK": the row stays (Rule 7).
   A press has no such rule: every series may be inactive, and every
   series deleted [OMP1](#omp1).
<a id="delete"></a>
7. **Deleting a section.** A row's "Delete" asks "Are you sure you want to
   permanently delete this section?" ("Are you sure you wish to delete
   this item? This action cannot be undone." {OMP}) in a window headed
   "Delete", with "OK" and "Cancel". "OK" removes the row, unless: <sup>p</sup> <sup>td10</sup>
   - 7a. any version of any submission is in the section, submitted or
     still a draft, published, declined or not: the row stays and the
     notice, which names no submission or version, reads
     "Before this section can be deleted, you must move articles submitted
     to it into other sections." ("Before this section can be deleted, you
     must move preprints posted within it into other section." {OPS};
     "Before this series can be deleted, you must move associated
     submissions with this series to other series." {OMP});
   - 7b. it is the last active section (Rule 6).
   An inactive section with nothing in it is deleted like any other.
   - 7c. A section is emptied by moving its articles, each on the
     "Section" list of its "Issue" page ("Preprint entry" on a preprint
     server; a book on the "Series" list of its "Catalog Entry" page).
     "Save" there keeps the new section or series at once; an article in no
     issue is saved without one
     ([Publish, schedule & versions](U49-publish-schedule-and-versions.md)).
     A published article is moved without unpublishing it. An article with
     several versions is moved in each: choose the version under "All
     Versions" ("Version 1"), then the same list and "Save".
     <sup>td10</sup>
<a id="editorial-assignments"></a>
8. **Editorial Assignments.** The users ticked under "Editorial
   Assignments" are shown in the row's "Editors" column and are assigned
   to every submission that arrives in the section, each in the role their
   box names, on every journal, press and preprint server. The assignment
   and the email it sends are the
   [Submission wizard](U21-submission-wizard.md)'s (its Side effects) and
   [Stage participants](U35-stage-participants.md#auto-email)'.
   <sup>l</sup> <sup>td4</sup> <sup>td25</sup>
   - 8a. **Who is emailed.** Those ticked in an editor role (Journal
     editor, Section editor, Guest editor; Press editor, Series editor on a
     press) are emailed, once each even with two boxes ticked. One ticked
     only as Funding coordinator is not. On a preprint server nobody ticked
     is emailed.
   - 8b. **Only a Funding coordinator ticked** {OJS OMP}. A new submission
     then has that person and its author as participants, and no Journal
     Manager gets the "needs an editor" email or task that a section with
     nobody ticked brings ⚠ [→ Categories A31](U16-categories.md#a31).
   - 8c. **A role that has ended.** A user who no longer holds the role has
     no box for it in the window. They get no new submissions from the
     moment the role ends: one arriving meanwhile goes to the others
     ticked, although the "Editors" column still names them. The next
     "Save" of the section's window takes the name out too, and the column
     then reads the others, or "None".
   - 8d. **A disabled account.** The user's box leaves the window and their
     name leaves "Editors" at once. Both are back, the box ticked, once the
     account is enabled, unless somebody pressed "Save" in the window
     meanwhile: the box then comes back unticked ⚠ [A15](#a15).
<a id="settings-effects"></a>
9. **What the other fields change.** The section window's other fields
   take effect on other features' screens; the catalogue of what each
   changes, and where, is "Settings that modify behavior" below. <sup>k</sup>
<a id="omp-series"></a>
10. **A series' own fields** {OMP}. A series is named with its prefix
    before its title ("The Monographs" for prefix "The"). In the
    submission wizard's "Series" choice and on its books' pages the
    subtitle follows after a colon, or after a space when the title ends in
    "?"; the series' own page leaves it out.
    <sup>m</sup> <sup>td19</sup>
    - 10a. Its "Path" sets the address of the series' public page, the
      press's address followed by "catalog/series/{path}"
      ([Catalog browse](U68-catalog-browse.md) describes the page). A
      visitor reaches it from the series' name, a link under the heading
      "Series" on the page of any of its books
      ([Monograph landing page](U69-monograph-landing-page.md)), from the
      catalog page's "Series:" links and the "Browse" block (Rule 4c), and
      from a menu item of the type "Series" the press has placed in a menu
      ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)).
      After the path is changed, the page answers at the new address, and
      the old address opens the Catalog with no message.
      None of this holds for a path with "/" in it (Rule 10c). <sup>td19</sup>
    - 10b. The page is headed with the series' name, its prefix first, as
      are the last step of the page's trail and the browser tab. Under the
      heading come the number of the series' published books ("3 Titles"),
      the series' cover image, its description, and "Online ISSN" and
      "Print ISSN" with their numbers, each only when the series has it.
      The books follow in the order "Order of monographs" names, after any
      book featured in the series; the books marked as new releases in the
      series are also listed above them, on the first page of the list
      ([Catalog browse](U68-catalog-browse.md)). The two "Series position"
      orders compare the positions as text: books at 1, 2 and 10 stand 1,
      10, 2 lowest first and 2, 10, 1 highest first
      ⚠ [→ Catalog browse A6](U68-catalog-browse.md#a6).
      <sup>m</sup> <sup>td19</sup>
    - 10c. A series whose path holds "/" has no page of its own. Its
      address, and with it every link to it (on its books' pages, among
      the catalog page's "Series:" links and in the "Browse" block), opens
      the page of the series whose path is the part before the first
      "/": with the path "history/maps", a reader gets the page of the
      series whose path is "history", headed with that series' name and
      listing its books, without its list of new releases, and no message
      says why. When no
      series has that first part, the address opens the Catalog with no
      message. With a number after the "/" ("history/2"), it opens that
      page of the other series' list of books. A category's path with
      "/" fails the same way
      ⚠ [→ Categories A8](U16-categories.md#a8). <sup>td17</sup>
<a id="policy-display"></a>
11. **Where a section's policy shows.** A section's "Section Policy" is
    shown under the "Section" choice of "Make a Submission" once the
    section is picked (the [Submission wizard](U21-submission-wizard.md)'s
    start form) and on the "Submissions" page (Rule 12). With one section
    alone open to the reader the form has no "Section" choice and shows no
    policy ⚠ [A16](#a16). A press has no series policy. <sup>e</sup>
    <sup>td11</sup>
<a id="about-submissions"></a>
12. **The "Submissions" page's section policies** {OJS OPS}. About ›
    "Submissions" (the rest of the page is
    [Submission intake configuration](U58-submission-intake-configuration.md)'s)
    lists, after the journal's submission checklist, one
    block per section that has a policy, in the section order: the
    section's title as a heading, then its policy. A title or policy not
    given in the reader's language shows in the journal's primary language,
    here and on "Make a Submission". <sup>e</sup> <sup>td11</sup>
    - 12a. A visitor, a Reader, an Author, a Reviewer and the assistant
      roles see only the sections open to authors: active and not
      restricted to editors. The editorial roles (Actors) see every section
      with a policy, inactive and editor-only ones included.
    - 12b. A signed-in visitor also reads, under each policy, "Make a new
      submission to the {section} section.", "{section}" being a link. A
      visitor who is not signed in reads no such line. When the start form
      offers more than one section, the link opens "Make a Submission" with
      no section chosen: the "Section" choice starts empty as from any
      other way in ⚠ [A1](#a1). With only one section open to the reader,
      the form shows no "Section" choice and takes that section
      ([Submission wizard](U21-submission-wizard.md)).
    - 12c. A press's "Submissions" page carries no section block
      [OMP1](#omp1).
    - 12d. The editorial roles read the line under an inactive section's
      policy too, although the start form does not offer that section
      ⚠ [A7](#a7). With "Disable Submissions" ticked (Rule 13b) every
      signed-in reader keeps the line under every policy they see
      ⚠ [A8](#a8).
<a id="not-accepting"></a>
13. **No section open** {OJS OPS}. When no section is open to the reader
    of the "Submissions" page (Rule 12a), the page's notice under the
    heading reads "This journal is not accepting submissions at this time."
    ("This server is not accepting submissions at this time." {OPS})
    instead of the invitation to submit. <sup>e</sup> <sup>td12</sup>
    - 13a. A journal gets there when every section is inactive or
      restricted to editors; since one section always stays active (Rule
      6), at least one is restricted. The editorial roles then still read
      "Make a new submission or view your pending submissions." and the
      policy blocks.
    - 13b. With "Disable Submissions" ticked (Settings › Workflow ›
      "Submission";
      [Submission intake configuration](U58-submission-intake-configuration.md)),
      everyone reads the notice, the editorial roles included.
    - 13c. A press's page never shows the notice for its series: with its
      only series marked "Don't allow authors to submit directly to this
      series.", a visitor still reads "Login or Register to make a
      submission." and an Author "Make a new submission or view your
      pending submissions." [OMP1](#omp1). Only "Disable Submissions"
      brings a notice there: "This press is not accepting submissions at
      this time.", to everyone.
<a id="archives"></a>
14. **The "Archives" page** {OPS}. The main menu's "Archives" opens the
    list of every posted preprint of the server, all sections together,
    newest posting first, under the heading "Archives" ("Archives - Page
    {n}" from the second page on). Each preprint is shown as
    [→ the article summary](U13-article-landing-page-and-reading.md#summary)
    describes it. <sup>f</sup> <sup>td13</sup>
    - 14a. Above the list stands the archive header: a search box
      ([Search](U15-search.md), Rule 17 there) and one link per top-level
      category of the server, each opening that category's page, in the
      order of the Settings › Server › "Categories" tab
      ([Categories](U16-categories.md), Rule 2 there); a server with no
      category shows no links. The links stand side by side in one row that
      never wraps; a name of several words breaks inside its own link. With
      many categories the row runs out of the grey panel on both sides, and
      in a window narrower than the row the first links lie past the left
      edge and cannot be reached ⚠ [OPS8](#ops8). <sup>f</sup> <sup>td21</sup>
    - 14b. The trail ("Home / Archives") and the page links are
      [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)'
      (Rules 23, 24 there). A page past the last one, opened by typing its
      address, shows its heading ("Archives - Page 4"), the archive header,
      no preprints and page links such as "Previous 7-6 of 5" ⚠ [OPS5](#ops5).
      An address whose page is "x" or "0" opens the first page.
    - 14c. A server with nothing posted shows nothing under the archive
      header: no sentence says that nothing has been posted ⚠ [OPS1](#ops1).
    - 14d. The list runs over as many pages as "Items per page" needs
      (Settings bullet 17), and each posted preprint is meant to show on
      exactly one of them. The list orders by the day of posting alone,
      so preprints posted on the same day stand in no fixed order among
      themselves. Where they run across a page break, paging with "Next"
      shows some of them on two or more pages and others on none
      ⚠ [OPS7](#ops7). <sup>f</sup> <sup>td22</sup>
<a id="archive-header-home"></a>
15. **The archive header on the home page** {OPS}. A preprint server's
    home page carries the same archive header, search box and category
    links, above its "Latest preprints" list (the home page itself is
    [Appearance & theming](U10-appearance-and-theming.md)'s). With many
    categories the links run out of it as on "Archives" [OPS8](#ops8).
    <sup>f</sup> <sup>td13</sup> <sup>td21</sup>
<a id="section-page"></a>
16. **A section's page** {OPS}. Every section of a preprint server, active
    or inactive, has a page at the server's address followed by
    "preprints/section/{path}", {path} being its "Section URL Path".
    <sup>q</sup> <sup>td14</sup>
    - 16a. The page is headed with the section's title, shows its "Section
      archive Description", then lists the section's posted preprints,
      newest first, as summaries; with none it reads "Nothing has been
      posted in this section yet.". The page has no trail. Long lists are
      paged, every page under the same heading (Navigation menus & site
      chrome, Rules 23, 24), and a page past the last one answers "404 Not
      Found". Preprints posted on the same day can repeat or go missing
      from page to page here as on "Archives" (Rule 14d) [OPS7](#ops7).
      <sup>q</sup> <sup>td22</sup>
    - 16b. No link on the server's pages leads to a section's page: a
      visitor reaches it by typing its address, or through a menu item a
      manager adds by hand ⚠ [OPS4](#ops4).
    - 16c. An address whose path no section has answers "404 Not Found".
      When two sections share a path, the one higher in the section order
      owns the page; a section whose path holds a slash has no page that
      opens [OPS3](#ops3).
<a id="sections-interface"></a>
17. **The programming interface** {OJS}. A journal answers the list of
    its sections, and any one section, as data at an address of the
    install's programming interface (the address is in the footnote), to
    the roles Actors names. The apps' own screens never call it: it serves
    programs outside them. <sup>g</sup> <sup>td24</sup>
    - 17a. The list holds every section of the journal, inactive and
      editor-only ones included and marked as such, in the section order,
      with the journal's total count. It gives 30 sections at a time
      unless the program asks for another number, and at most 100 for any
      larger number; the program reaches the rest by asking to skip the
      ones it has. A negative number returns every section, and 0 or a word
      an empty list with the total.
    - 17b. The list fails with a server error on two filters it
      advertises, a search phrase and a type ⚠ [A4](#a4).
    - 17c. One section is asked for by its number. A number the journal
      has no section under is refused with "The section you requested was
      not found.", and another journal's section with "The section you
      requested does not belong to this context.". A section asked for by
      a word instead of a number, and the list asked for by the Site
      Administrator at the site's address, with no journal in it, fail
      with a server error ⚠ [A10](#a10).
    - 17d. A press and a preprint server have no such address: it answers
      "The requested URL was not recognized." to everyone ⚠ [A5](#a5).

## Side effects

- **On "Save", activating and deactivating.** The notice "Your changes
  have been saved." at the top right. <sup>i</sup> <sup>td7</sup>
- **On "Done" after ordering and on a "Delete" that removes the row.** No
  notice; the table shows the new state. <sup>td8</sup> <sup>td10</sup>
- **On any change to the list.** Nothing is emailed and nothing is
  written to any activity log. <sup>i</sup> <sup>td9</sup>
- **On deleting a section.** Its editorial assignments go with it; no
  submission is touched, since only an empty section can be deleted
  (Rule 7). <sup>p</sup> <sup>td10</sup>
- **On a submission arriving in a section with "Editorial Assignments".**
  The ticked users are assigned, and those Rule 8a names are emailed: the
  [Submission wizard](U21-submission-wizard.md)'s side effect and
  [Stage participants](U35-stage-participants.md#auto-email)' email. With
  only a Funding coordinator ticked, no manager is told (Rule 8b).
  <sup>c</sup> <sup>td25</sup>

## Settings that modify behavior

The section window is itself the settings screen of this feature; each of
its fields is listed with where it takes effect. All are set per section,
on Settings › Journal › "Sections", a row's "Edit" (Settings › Press ›
"Series" on a press).

1. **"Mark this section as inactive and do not allow new submissions to be
   made to it."** ("…this series…" {OMP}). Default unticked. Ticked: Rule 5
   (closed to submissions, "(Inactive)" on the "Section" list of the
   "Issue" page, off the "Submissions" page for non-editors);
   refused on the last active section (Rule 6). The same switch as the
   table's "Inactive" box.
   <sup>k</sup> <sup>td9</sup>
2. **"Items can only be submitted by Editors and Section Editors."**
   ("Items can only be submitted by Managers and Moderators." {OPS};
   "Don't allow authors to submit directly to this series." {OMP}).
   Default unticked. Ticked: the section is offered at "Make a Submission"
   only to the editorial roles (Actors). Nobody else is offered it, the
   assistant roles included, and a draft of theirs already in it stops at
   the "Section Closed" page
   ([→ section closed](U21-submission-wizard.md#section-closed)). On a
   press the series leaves the wizard's "Series" choice for anyone but
   the editorial roles; on a journal and a preprint server the section's
   policy leaves the "Submissions" page for them too (Rule 12a).
   <sup>d</sup> <sup>e</sup> <sup>td23</sup>
3. **"Section Policy"** {OJS OPS}. Empty on a new section; "Section default
   policy" on a new journal's first section. Filled: shown under the start
   form's "Section" choice, when it has one, and on the "Submissions" page
   (Rule 11); empty: neither place shows a block for the section.
   <sup>e</sup> <sup>td11</sup>
4. **"Word Count"** {OJS OPS}. Empty (no limit) by default, and 0 (no
   limit) once the section is saved with it empty; 500 on the seeded
   journal's "Articles". A positive number caps the abstract at that many
   words at submission
   ([→ what must be complete to submit](U21-submission-wizard.md#submit-gates))
   and on the publication's "Title & Abstract" page
   ([Publication metadata](U40-publication-metadata.md), Rule 5 there).
   That page and the wizard's Details step both count "Word Count:
   {n}/{limit}", and neither shows a count without a limit; Details lets a
   longer abstract pass, and the Review step refuses it. For a negative
   number see [A2](#a2). On a preprint server "empty" and "0" differ:
   while nothing is stored, as on a new server's first section, "Title &
   Abstract" of the section's preprints opens under an "Error" window,
   without its form
   ([Workflow screen & stage access](U24-workflow-screen-and-stage-access.md),
   Rule 11 there); one "Save" of the section's window, with nothing
   changed, stores 0, and the page opens. <sup>k</sup> <sup>td3</sup>
   <sup>td20</sup>
5. **"Do not require abstracts"** {OJS OPS}. Default unticked (the
   abstract is required). Ticked: a submission in the section may be
   submitted and published without an abstract (Submission wizard, Rule 13
   there; Publication metadata, Rule 5 there); its harvesting record
   carries no "Description" (*[OAI-PMH](U19-oai-pmh.md)*). <sup>k</sup>
   <sup>td27</sup>
6. **"Review Form"** {OJS}. Default "None / Free Form Review". A form
   chosen is preselected in Add Reviewer for submissions in the section
   ([→ review forms](U29-review-setup-and-review-forms.md#forms)). While
   the chosen form is inactive, Add Reviewer does not preselect it. Once
   the form is active again it is preselected as before, unless the
   section was saved in between [A11](#a11). A press has no such field.
   <sup>j</sup> <sup>td26</sup>
7. **"Will not be peer-reviewed"** {OJS}. Default unticked. It acts only
   while the "Publication Facts Label plugin" is on. Unticked: the
   section's articles can carry the "Publication Facts" box. Ticked: their
   pages never show it
   ([Article landing page & reading](U13-article-landing-page-and-reading.md),
   Rule 19b and Settings bullet 7 there). A preprint server's window has no
   such box. <sup>k</sup> <sup>td27</sup>
8. **"Will not be included in the indexing of the journal"** {OJS OPS}.
   Default unticked. Ticked: no page, list, search result or record of the
   apps changes ⚠ [A3](#a3). <sup>k</sup> <sup>td16</sup>
9. **"Omit the title of this section from issues' table of contents."**
   {OJS}. Default unticked. Ticked: the section's heading leaves the issue
   page and the home page's "Current Issue"
   ([Issues](U50-issues.md), Settings bullet 4 there). <sup>k</sup>
   <sup>td27</sup>
10. **"Omit author names for section items from issues' table of
    contents."** {OJS}. Default unticked. Ticked: the table of contents
    leaves out the author line of the section's articles
    ([Article landing page & reading](U13-article-landing-page-and-reading.md),
    Settings bullet 10 there). <sup>k</sup> <sup>td27</sup>
11. **"Identify items published in this section as a(n)"** {OJS OPS}.
    Empty by default; "Review Article" on the seeded journal's "Reviews".
    Filled, on a journal: the words become the type of the section's
    articles in the records the journal hands to harvesters
    ([OAI-PMH](U19-oai-pmh.md)); no page of the journal shows them. Left
    empty, on a journal: the articles of a section that came with the
    journal, or was imported, are given there as "Peer-reviewed Article"
    until the section's window is first saved
    ⚠ [→ OAI-PMH A7](U19-oai-pmh.md#a7). The words do not travel in the
    journal's export file: imported into another journal, the section's
    articles are given to harvesters as "Peer-reviewed Article"
    ([Import & export](U63-import-export.md)). On a preprint server the box
    changes nothing: no page shows the words, and the harvested records
    call every preprint a preprint whatever the box holds [OPS2](#ops2).
    <sup>k</sup> <sup>td16</sup>
12. **"Abbreviation"** {OJS OPS}. Required. Names the section as a set in
    the records handed to harvesters ([OAI-PMH](U19-oai-pmh.md)); no page
    shows it.
    <sup>k</sup> <sup>td16</sup>
13. **"Editorial Assignments"**. Nobody ticked by default; on the seeded
    journal the "Articles" row lists the Editor and two Section Editors and
    "Reviews" the Editor and one Section Editor. Ticked users: Rule 8.
    <sup>l</sup> <sup>td4</sup>
14. **"Section URL Path" and "Section archive Description"** {OPS}. The
    path "preprints" on a new server's first section. They set the
    section page's address and its text (Rule 16). <sup>q</sup> <sup>td14</sup>
15. **A series' "Prefix", "Subtitle", "Description", "Cover Image",
    "Online ISSN", "Print ISSN", "Order of monographs" and "Path"** {OMP}.
    Empty by default, and "Order of monographs" on "Title (A-Z)". The
    prefix and subtitle join the series' name (Rule 10), and the path sets
    the address of the series' public page (Rule 10a). The cover, the
    description and the ISSNs show on that page, and the book order orders
    its books (Rule 10b). The ISSNs show on the pages of the series' books
    too, under "Series" ("Online ISSN", "Print ISSN"). The "Categories"
    boxes change only the table's column [OMP4](#omp4). <sup>m</sup>
    <sup>td19</sup>
16. **The section order** (the "Order" mode of the table). New sections
    go last {OJS OPS}; a press gives a new series no fixed place (Rule 2a,
    [OMP6](#omp6)). The order of every section list but those of a
    journal's and a press's statistics (Rules 4c, 4d). <sup>o</sup>
    <sup>td8</sup>
17. **"Items per page"** (Settings › Website › the "Setup" tab › the
    "Lists" side tab; 25 on a new server) {OPS}. How many preprints the
    "Archives" page and a section's page show before the page links
    (Navigation menus & site chrome, Rule 24 there). <sup>f</sup>
    <sup>td13</sup>

## Cross-feature interactions

- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)**:
  who opens the Settings pages, and so the Sections tab.
- **[Submission wizard](U21-submission-wizard.md)**: the "Section" choice
  of "Make a Submission", the "Section Closed" page, the abstract and word
  limit at submit, a press's "Series" choice, and the automatic assignment
  of the "Editorial Assignments" users. <sup>td25</sup> This spec owns the
  switches; the wizard owns their effect at intake.
- **[Stage participants](U35-stage-participants.md#auto-email)**: the
  email an automatically assigned editor receives (Rule 8a).
- **[Usage statistics](U64-usage-statistics.md)** and
  **[Editorial statistics](U65-editorial-statistics.md)**: the "Filters"
  that list the sections in an order of their own (Rule 4d).
- **[Submissions dashboard](U23-submissions-dashboard.md#filters)** and
  **[My Submissions](U22-my-submissions.md)**: the "Section" filter, which
  lists the sections in their order; a press offers no series filter
  there (OMP1 in each).
- **[Publish, schedule & versions](U49-publish-schedule-and-versions.md)**:
  the publication pages' "Section" list where an article's section is
  changed; [Catalog management](U70-catalog-management.md) holds a
  book's "Series" list.
- **[Publication metadata](U40-publication-metadata.md)** and
  **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)**:
  the abstract requirement and word limit on "Title & Abstract", and that
  page's "Error" window on a preprint server whose section has no word
  limit stored. <sup>td20</sup>
- **[Review setup & review forms](U29-review-setup-and-review-forms.md#forms)**
  and **[Reviewer assignment & management](U27-reviewer-assignment-and-management.md)**:
  a section's default review form in Add Reviewer.
- **[Issues](U50-issues.md#issue-toc)**: the section headings of an
  issue's table of contents, their per-issue order, and the omitted
  title; **[Article landing page & reading](U13-article-landing-page-and-reading.md)**:
  the omitted author names, the "Section" row of an article's page, the
  "Publication Facts" box and the summary the "Archives" and section
  pages show.
- **[Search](U15-search.md)**: the archive header's search box (Rule 14a).
- **[Categories](U16-categories.md)**: the category pages the archive
  header's links open.
- **[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)**:
  the "Archives" menu item, a menu item of the type "Series", trails and
  page links.
- **[Appearance & theming](U10-appearance-and-theming.md)**: the preprint
  server's home page around the archive header.
- **[Submission intake configuration](U58-submission-intake-configuration.md)**:
  the rest of the "Submissions" page.
- **[Catalog browse](U68-catalog-browse.md)**: a press's series pages, and
  the series on its catalog page and in its "Browse" block.
- **[Monograph landing page](U69-monograph-landing-page.md)**: the
  "Series" heading of a book's page.
- **[Catalog management](U70-catalog-management.md)**: a book's "Series"
  and "Series Position".
- **[OAI-PMH](U19-oai-pmh.md)**: the abbreviation and, on a journal, the
  type in harvested records.

## Canonical scenarios

Every scenario runs on a scratch journal, press or preprint server with
throwaway accounts; the accounts, their passwords and the tooling recipe
are in the footnote. <sup>s</sup>

1. **Create and edit a section** {OJS OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal whose one section is "Articles" as a new journal
   has it, with the Section Editor Sam Section (the Moderator on a
   preprint server) and, on a journal, the Editor Eve Editor, the
   Production Editor Pia Production, the Reviewer Rex Reviewer, the
   active review form "Structured Review" and the article "Tidal
   Patterns", in "Articles", at the Review stage.

   - **The tab with one section**: open Settings › Journal › "Sections"
     (Settings › Server › "Sections" on a preprint server): a table
     headed "Sections", with the button "Create Section" at its top right
     and no "Order", and the columns "Title", "Editors" and "Inactive",
     holds one row, "Articles" ("Preprints"), with "None" under "Editors"
     and its "Inactive" box unticked (Fields, the "Sections" tab; Rule 1).
   - **A save with nothing typed**: press "Create Section": a window
     headed "Create Section" opens, ending in "Save" and "Cancel", its
     "Word Count" box empty and every "Section Options" box unticked.
     Press "Save": "This field is required." shows under "Section title"
     and under "Abbreviation" (on a preprint server also under "Section
     URL Path. Use hyphens (-) instead of spaces."), and the window stays
     open (Fields, the section window).
   - **An abbreviation of spaces**: type "Reviews" in "Section title", one
     space in "Abbreviation" and, on a preprint server, "reviews" in
     "Section URL Path. Use hyphens (-) instead of spaces.", and press
     "Save": the notice "An abbreviated title is required for the section
     (English)" shows at the top right, nothing is marked under the box,
     and the window stays open (Fields, "Abbreviation").
   - **The "Editorial Assignments" boxes**: the window's "Editorial
     Assignments", under "Select the editorial users who should be
     assigned automatically to all new submissions to this section.",
     offers "Assign Eve Editor as Journal editor" and "Assign Sam Section
     as Section editor", and no box for the Journal Manager or for Pia
     Production; on a preprint server it offers "Assign Sam Section as
     Moderator" and one "Assign {name} as Preprint Server manager" box per
     manager (Fields, "Editorial Assignments").
   - **The new section, last and with no editor**: type "REV" in
     "Abbreviation" and "Reviews of recent books." in "Section Policy",
     leave every box unticked and press "Save": the window closes, "Your
     changes have been saved." shows at the top right, and the table lists
     "Reviews" last, below "Articles" ("Preprints"), with "None" under
     "Editors" and its "Inactive" box unticked; "Order" now stands beside
     "Create Section" (Rule 2; Side effects).
   - **The visitor's "Submissions" page**: the visitor opens About ›
     "Submissions": the last block is headed "Reviews" and reads "Reviews
     of recent books."; on a journal it follows the block headed
     "Articles", which reads "Section default policy" (Rules 1, 12;
     Settings bullet 3).
   - **Edit**: on the "Reviews" row press the arrow at its start, then
     "Edit": a window headed "Edit" holds "Reviews" in "Section title",
     "REV" in "Abbreviation" and "Reviews of recent books." in "Section
     Policy". Change "Section title" to "Book Reviews", tick "Assign Sam
     Section as Section editor" ("…as Moderator") and press "Save": the
     row reads "Book Reviews", with "Sam Section" under "Editors" (Rules
     3, 8).
   - **The new name on the reader's page**: the visitor reloads About ›
     "Submissions": the block is headed "Book Reviews" (Rule 3).
   - **The back arrow after a refused "Save"**: Journal Manager: on the
     "Book Reviews" row press the arrow at its start, then "Edit", delete
     "REV" from "Abbreviation", leaving it empty, and press "Save": "This
     field is required." shows under it. Press the back arrow at the
     window's top ("Close"): it asks "The data on this form has changed.
     Do you wish to continue without saving?"; press "OK": the window
     closes. Press "Edit" on "Book Reviews" again: "Abbreviation" reads
     "REV". Type one space in its place and press "Save": the notice "An
     abbreviated title is required for the section (English)" shows at the
     top right. Press the back arrow: the window closes at once, with no
     question. Reload the page and press "Edit" on "Book Reviews":
     "Abbreviation" reads "REV"; press "Cancel" (Fields, the section
     window; Rule 3).
   - **Typing after that refusal**: press "Edit" on "Book Reviews" again,
     type one space in place of "REV" in "Abbreviation" and press "Save":
     the same notice shows. Change "Section title" to "Draft Reviews" and
     press the "Abbreviation" box, then the back arrow: this time it asks
     the question. Press "OK": the window closes, and the row still reads
     "Book Reviews" (Fields, the section window).
   - **Escape and the shaded page**: press "Edit" on "Book Reviews" again,
     change "Section title" to "Draft Reviews" and press the
     "Abbreviation" box. Press the Escape key: the same question shows;
     press "Cancel" on it: the window stays open, with "Draft Reviews" in
     "Section title". Press the shaded page beside the window: the
     question shows again; press "OK": the window closes, and the row
     still reads "Book Reviews" (Fields, the section window).
   - **"Review Form"** {OJS}: on the "Articles" row press the arrow at its
     start, then "Edit": "Review Form" lists "None / Free Form Review"
     (chosen) and "Structured Review". Choose "Structured Review" and
     press "Save". Open "Tidal Patterns" at the Review stage, press "Add
     Reviewer", then "Select Reviewer" on Rex Reviewer: "Review Form"
     reads "Structured Review" (Fields, "Review Form"; Settings bullet 6).
   - **Control**: "Articles" ("Preprints"), whose boxes were never ticked,
     still reads "None" under "Editors" (Rule 8). A press keeps series in
     another window, which scenario 7 opens [OMP1](#omp1). <sup>s</sup>

2. **Order the sections** {OJS OPS}

   Given: Journal Manager, an Author, and a visitor, signed out, in a
   second browser, on a scratch journal with the sections "Articles",
   "Reviews" and "Essays", in that order, whose policies read "Policy for
   articles.", "Policy for reviews." and "Policy for essays.".

   - **"Order"**: open Settings › Journal › "Sections" (Settings › Server
     › "Sections" on a preprint server) and press "Order": the rows turn
     into drag handles, "Done" and "Cancel ordering" show, and the arrows
     at the start of the rows are gone, with their "Edit" and "Delete"
     (Rules 4a, 4b).
   - **"Cancel ordering"**: drag "Essays" above "Articles" and press
     "Cancel ordering": the rows stand as before, "Articles", "Reviews",
     "Essays" (Rule 4a).
   - **"Done"**: press "Order" again, drag "Essays" above "Articles" and
     press "Done": the table reads "Essays", "Articles", "Reviews", and no
     notice shows. Reload the page: the order holds (Rule 4a; Side
     effects).
   - **The start form**: Author: open "Make a Submission": the "Section"
     choice lists "Essays", "Articles" and "Reviews", in that order (Rule
     4c).
   - **The "Submissions" page**: the visitor opens About › "Submissions":
     the blocks headed "Essays", "Articles" and "Reviews" stand in that
     order (Rules 4c, 12).
   - **A new section after an order**: Journal Manager: press "Create
     Section", type "Letters" in "Section title" and "LET" in
     "Abbreviation" ("letters" also in "Section URL Path. Use hyphens (-)
     instead of spaces." on a preprint server) and press "Save": "Letters"
     is the last row, below "Reviews" (Rule 2).
   - **Control**: right after "Cancel ordering", the Author's "Section"
     choice listed "Articles", "Reviews", "Essays" (Rules 4a, 4c).
     <sup>s</sup>

3. **Deactivate and reactivate a section** {OJS OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal with the sections "Articles" and "Reviews", whose
   policies read "Policy for articles." and "Policy for reviews.", and the
   submitted article "Tidal Patterns" in "Reviews", in no issue; on a
   journal also the Reviewer Rex Reviewer, the active review form
   "Structured Review" and the article "Ocean Currents", in "Articles", at
   the Review stage.

   - **Deactivate from the table**: open Settings › Journal › "Sections"
     (Settings › Server › "Sections" on a preprint server) and press the
     "Inactive" box of the "Reviews" row: a window headed "Confirm" asks
     "Are you sure you wish to deactivate this section?", with "OK" and
     "Cancel". Press "OK": the box is ticked and "Your changes have been
     saved." shows at the top right (Rule 5; Side effects).
   - **The visitor's "Submissions" page**: the visitor opens About ›
     "Submissions": the block headed "Articles" shows, and no block headed
     "Reviews" (Rules 5d, 12a).
   - **The "Issue" page**: open "Tidal Patterns" in its workflow and its
     "Issue" page ("Preprint entry" on a preprint server): the "Section"
     list offers "Reviews (Inactive)" (Rule 5b).
   - **The last active section, from the table**: back on the tab, press
     the "Inactive" box of "Articles" and then "OK": the box stays
     unticked, and "At least one section must be active. Visit the
     workflow settings to disable all submissions to this journal."
     ("…to this server.") shows at the top right (Rule 6a).
   - **The last active section, from its window**: on the "Articles" row
     press the arrow at its start, then "Edit"; tick "Mark this section as
     inactive and do not allow new submissions to be made to it." and
     press "Save": the same notice shows at the top right, and the window
     stays open with the box still ticked. Press "Cancel": the "Articles"
     row's "Inactive" box is still unticked (Rule 6b; Fields, the section
     window).
   - **Reactivate**: press the ticked "Inactive" box of "Reviews": the
     window asks "Are you sure you wish to activate this section?". Press
     "OK": the box is unticked and "Your changes have been saved." shows.
     The visitor reloads About › "Submissions": the block headed "Reviews"
     is back (Rules 5, 12a; Side effects).
   - **Deactivate from the window**: on the "Reviews" row press "Edit",
     tick "Mark this section as inactive and do not allow new submissions
     to be made to it." and press "Save": the window closes, "Your changes
     have been saved." shows, and the "Reviews" row's "Inactive" box is
     ticked (Rule 5; Settings bullet 1).
   - **An inactive default review form** {OJS}: on the "Articles" row
     press the arrow at its start, then "Edit", choose "Structured Review"
     in "Review Form" and press "Save". Open Settings › Workflow ›
     "Review" › "Review Forms" and untick the "Active" box of the
     "Structured Review" row
     ([→ review forms](U29-review-setup-and-review-forms.md#forms)). Open
     "Ocean Currents" at the Review stage, press "Add Reviewer", then
     "Select Reviewer" on Rex Reviewer: "Review Form" does not read
     "Structured Review". On the "Sections" tab press "Edit" on the
     "Articles" row: the window has no "Review Form". Press "Cancel", not
     "Save" [A11](#a11). Back on "Review Forms", tick the "Active" box of
     "Structured Review" again. Open "Ocean Currents" at the Review stage
     again, press "Add Reviewer", then "Select Reviewer" on Rex Reviewer:
     "Review Form" reads "Structured Review" (Fields, "Review Form";
     Settings bullet 6).
   - **Control**: "Articles" stayed active throughout, and its block never
     left the visitor's page (Rule 6). A press deactivates its series in
     scenario 7, with no last-active rule [OMP1](#omp1). <sup>s</sup>

4. **Delete a section** {OJS OPS}

   Given: Journal Manager, on a scratch journal with the sections
   "Articles", "Reviews" and "Essays", the Section Editor Sam Section (the
   Moderator on a preprint server) ticked under the "Editorial
   Assignments" of "Essays", and two articles in "Reviews": "Tidal
   Patterns", submitted and in no issue, and "Harbour Notes", whose
   version 1 is published and whose version 2 is not.

   - **The delete window**: open Settings › Journal › "Sections"
     (Settings › Server › "Sections" on a preprint server), press the
     arrow at the start of the "Reviews" row, then "Delete": a window
     headed "Delete" asks "Are you sure you want to permanently delete
     this section?", with "OK" and "Cancel" (Rule 7).
   - **A section holding an article**: press "OK": the row stays, and the
     notice reads "Before this section can be deleted, you must move
     articles submitted to it into other sections." ("Before this section
     can be deleted, you must move preprints posted within it into other
     section." on a preprint server) (Rule 7a).
   - **Moving the article out**: open "Tidal Patterns" in its workflow and
     its "Issue" page ("Preprint entry" on a preprint server), choose
     "Articles" in the "Section" list and press "Save". Reload the page:
     the list reads "Articles", though the article is in no issue (Rule
     7c).
   - **An older version still in the section**: open "Harbour Notes" in
     its workflow, choose version 2 under "All Versions", open its "Issue"
     page ("Preprint entry"), choose "Articles" in the "Section" list and
     press "Save". Back on the tab, press "Delete" on the "Reviews" row,
     then "OK": the row stays, with the same notice (Rules 7a, 7c).
   - **The published version moved**: open "Harbour Notes" again, choose
     version 1 under "All Versions", open its "Issue" page ("Preprint
     entry"), choose "Articles" in the "Section" list and press "Save",
     without unpublishing it first. Reload the page and choose version 1
     again: the list reads "Articles" (Rule 7c).
   - **The emptied section**: back on the tab, press "Delete" on the
     "Reviews" row, then "OK": the row is gone, and no notice shows (Rule
     7; Side effects).
   - **Its editors go with it**: the "Essays" row reads "Sam Section"
     under "Editors"; press its "Delete", then "OK": the row is gone. Press
     "Create Section", type "Essays" in "Section title" and "ESS" in
     "Abbreviation" ("essays" also in "Section URL Path. Use hyphens (-)
     instead of spaces." on a preprint server) and press "Save": the new
     "Essays" row reads "None" under "Editors" (Rule 2; Side effects).
   - **The last active section**: press the "Inactive" box of "Articles"
     and then "OK", which leaves "Essays" the only active section. Press
     "Delete" on the "Essays" row, then "OK": the row stays, and "At least
     one section must be active. Visit the workflow settings to disable
     all submissions to this journal." ("…to this server.") shows at the
     top right (Rules 6c, 7b).
   - **Control**: reload the page: the tab lists "Articles", with its
     "Inactive" box ticked, and "Essays", and no "Reviews" (Rules 1, 7).
     A press deletes its series in scenario 7, the last one included
     [OMP1](#omp1). <sup>s</sup>

5. **The "Submissions" page's section policies** {OJS OPS}

   Given: Journal Manager, an Author, and a visitor, signed out, in a
   second browser, on a scratch journal in English, its primary language,
   and French, with the sections "Articles" and "Reviews", whose policies
   read "Policy for articles." and "Policy for reviews.", and "Notes",
   which has no policy; "Articles" also has the French title "Textes" and
   the French policy "Politique pour les textes.", and "Reviews" has
   nothing in French.

   - **The visitor**: the visitor opens About › "Submissions": after the
     submission checklist come a block headed "Articles" that reads
     "Policy for articles." and one headed "Reviews" that reads "Policy
     for reviews."; "Notes" has no block, and no block carries a line
     about making a submission (Rules 12, 12b; Settings bullet 3).
   - **The page in French**: the visitor opens the same page in French, at
     {journal address}/fr_CA/about/submissions: the first block is headed
     "Textes" and reads "Politique pour les textes."; the second, with
     nothing in French, is headed "Reviews" and reads "Policy for
     reviews." (Rule 12).
   - **The signed-in Author**: the Author opens the English page: the same
     two blocks, followed by "Make a new submission to the Articles
     section." and "Make a new submission to the Reviews section.", each
     section's name a link (Rule 12b).
   - **Restricted and inactive**: Journal Manager: open Settings ›
     Journal › "Sections" (Settings › Server › "Sections" on a preprint
     server); on the "Reviews" row press the arrow, then "Edit", tick
     "Items can only be submitted by Editors and Section Editors." ("Items
     can only be submitted by Managers and Moderators." on a preprint
     server) and press "Save"; then press the "Inactive" box of "Articles"
     and "OK" (Rule 5; Settings bullets 1, 2).
   - **The Author's and the visitor's page**: the Author and the visitor
     reload About › "Submissions": neither shows a block (Rules 5d, 12a;
     Settings bullet 2).
   - **The Journal Manager's page**: the Journal Manager opens About ›
     "Submissions": the blocks headed "Articles" and "Reviews" both show
     (Rule 12a).
   - **No section open**: Journal Manager: on the "Notes" row press
     "Edit", tick the same box and press "Save". The Author and the
     visitor reload the page: under its heading it reads "This journal is
     not accepting submissions at this time." ("This server is not
     accepting submissions at this time."). The Journal Manager reloads
     it: it still reads "Make a new submission or view your pending
     submissions.", and both blocks show (Rules 13, 13a).
   - **Control**: before "Notes" was restricted, neither the Author's page
     nor the visitor's read "This journal is not accepting submissions at
     this time." (Rule 13). A press's page, which lists no series, is read
     in scenario 7 [OMP1](#omp1). <sup>s</sup>

6. **A preprint server's "Archives" and section pages** {OPS}

   Given: Preprint Server Manager, and a visitor, signed out, in a second
   browser, on a scratch preprint server with the sections "Preprints"
   (path "preprints") and "Reviews" (path "reviews"), the categories
   "Social Sciences" and "Applied Science", which holds "Computer
   Science", in this order on its "Categories" tab, and the preprints
   "Alpha Study", "Beta Study" and "Gamma Study", posted in "Preprints" on
   1, 2 and 3 March 2024; and a second
   scratch preprint server whose "Items per page" is 2, with the
   preprints "Delta Study", "Epsilon Study" and "Zeta Study", posted in
   its section "Preprints" (path "preprints") on 1, 2 and 3 March 2024.

   - **"Archives"**: the visitor presses "Archives" in the main menu: the
     page is headed "Archives", with the trail "Home / Archives"; above
     the list stand a search box and the links "Social Sciences" and
     "Applied Science", in that order, with no link "Computer Science";
     the list shows
     "Gamma Study", "Beta Study" and "Alpha Study", in that order (Rules
     14, 14a, 14b).
   - **The home page**: the visitor opens the server's home page: the same
     search box and the links "Social Sciences" and "Applied Science", in
     that order, stand above "Latest preprints" (Rules 14a, 15).
   - **A section's page**: the visitor opens the server's address followed
     by "preprints/section/preprints": the page is headed "Preprints" and
     lists "Gamma Study", "Beta Study" and "Alpha Study", in that order
     (Rules 16, 16a).
   - **An empty section's page, with its description**: Preprint Server
     Manager: open Settings › Server › "Sections", press the arrow at the
     start of the "Reviews" row, then "Edit", type "Reviews of recent
     preprints." in "Section archive Description" and press "Save". The
     visitor opens the server's address followed by
     "preprints/section/reviews": the page is headed "Reviews", shows
     "Reviews of recent preprints." and reads "Nothing has been posted in
     this section yet." (Rule 16a; Settings bullet 14).
   - **An inactive section's page**: Preprint Server Manager: press the
     "Inactive" box of "Reviews", then "OK". The visitor reloads the page:
     it still opens, headed "Reviews" (Rules 5b, 16).
   - **A path of spaces**: Preprint Server Manager: on the "Reviews" row
     press "Edit", type one space in place of "reviews" in "Section URL
     Path. Use hyphens (-) instead of spaces." and press "Save": the
     notice "An URL path is required for the section" shows at the top
     right, and the window stays open (Fields, "Section URL Path").
   - **A changed path**: in the same window, type "critiques" in that box
     with one space before and one after it, and press "Save": the window
     closes. Press "Edit" on "Reviews" again: the box reads "critiques",
     the spaces dropped; press "Cancel". The visitor opens the
     server's address followed by "preprints/section/critiques": the page
     headed "Reviews" opens; the address ending in
     "preprints/section/reviews" now answers "404 Not Found" (Fields,
     "Section URL Path"; Rules 3, 16c; Settings bullet 14).
   - **A section's page over two pages**: the visitor opens the second
     server's address followed by "preprints/section/preprints": the page
     lists "Zeta Study", then "Epsilon Study", and the page links read
     "1-2 of 3" and "Next". Press "Next": the page lists "Delta Study"
     alone under the same heading, "Preprints", and the page links read
     "Previous" and "3-3 of 3" (Rule 16a; Settings bullet 17).
   - **A page past the last one**: in the browser's address bar, change
     the page number at the end of the address from 2 to 3 and open it:
     it answers "404 Not Found" (Rule 16a).
   - **Control**: before the path was changed, the address ending in
     "preprints/section/critiques" answered "404 Not Found" (Rule 16c).
     A journal and a press have neither page. <sup>s</sup>

7. **A press's series** {OMP}

   Given: Press Manager, an Author, and a visitor, signed out, in a second
   browser, on a scratch press with no series and no category.

   - **A press with no series**: open Settings › Press › "Series": a table
     headed "Series", with the button "Add Series" at its top right and no
     "Order", and the columns "Title", "Categories", "Editors" and
     "Inactive", reads "No Items" (Fields, the "Series" tab; Rule 1).
   - **The series window**: press "Add Series": a window headed "Add
     Series" opens, ending in "Required fields are marked with an
     asterisk: *", "Save" and "Cancel"; "Order of monographs" is set to
     "Title (A-Z)", both tick boxes are unticked, and there is no
     "Categories" field (Fields, the series window).
   - **The ISSN paragraph**: under "ISSN", the paragraph above "Online
     ISSN" and "Print ISSN" reads "…is an eight-digit number which
     identifies periodical publications including electronic serials…"
     and holds the link "ISSN International Centre" (Fields, "ISSN").
   - **An empty "Path"**: type "The" in "Prefix" and "Monographs" in
     "Title" and press "Save": "This field is required." shows under
     "Path", and the window stays open (Fields, "Path").
   - **A refused path**: type "new series" in "Path" and press "Save": the
     notice "The series path must consist of only letters and numbers."
     shows at the top right [OMP2](#omp2), and the window stays open
     (Fields, "Path").
   - **Refused ISSNs**: change "Path" to "monographs", type "1234" in
     "Online ISSN" and press "Save": "Please enter a valid ISSN."; the
     same with "03785955", which lacks its hyphen, and with "0378-5954",
     whose last digit is wrong. Type "0378-5955" in both "Online ISSN" and
     "Print ISSN" and press "Save": "Online and print ISSN must not be the
     same."; the window stays open each time. Empty "Print ISSN" (Fields,
     "ISSN").
   - **Saved, closed to authors**: tick "Don't allow authors to submit
     directly to this series." and press "Save": the window closes, "Your
     changes have been saved." shows, and the table lists "The Monographs"
     with "None" under "Categories" and under "Editors" and its "Inactive"
     box unticked (Fields, the "Series" tab; Rule 10).
   - **The press's "Submissions" page**: the visitor opens About ›
     "Submissions": no block names the series, and the page reads "Login
     or Register to make a submission."; the Author opens it: it reads
     "Make a new submission or view your pending submissions." (Rules
     12c, 13c).
   - **The back arrow after a refused "Save"**: Press Manager: on "The
     Monographs" row press the arrow at its start, then "Edit", replace
     "Monographs" in "Title" with one space and press "Save": a notice
     shows at the top right [A6](#a6), and the window stays open. Press
     the back arrow at the window's top ("Close"): it closes at once, with
     no question. Reload the page and press "Edit" on "The Monographs":
     "Title" reads "Monographs"; press "Cancel" (Fields, the section
     window).
   - **A path in use**: press "Add Series", type "Textbooks" in "Title"
     and "monographs" in "Path" and press "Save": "The series path already
     exists. Please enter a unique path."; change "Path" to "textbooks" and
     press "Save": the table lists "Textbooks" too, and "Order" now stands
     beside "Add Series" (Fields, "Path").
   - **"Order"**: press "Order", drag the lower row above the other and
     press "Done": the two rows have changed places; reload the page: the
     order holds (Rule 4a).
   - **Every series inactive**: press the "Inactive" box of "The
     Monographs": a window headed "Confirm" asks "Are you sure you wish to
     deactivate this series?"; press "OK": the box is
     ticked and "Your changes have been saved." shows. Do the same on
     "Textbooks": its box is ticked too (Rules 5, 6).
   - **The manager's Catalog page**: open "Catalog" in the side menu and
     press "Filters": "Series" lists "The Monographs" and "Textbooks" in
     the order of the "Series" tab, neither marked as inactive (Rule 4c).
     Go back to Settings › Press › "Series".
   - **Reactivate a series**: press the ticked "Inactive" box of
     "Textbooks": the window asks "Are you sure you wish to activate this
     series?". Press "OK": the box is unticked and "Your changes have been
     saved." shows. Press the box again: the window asks "Are you sure you
     wish to deactivate this series?"; press "OK": the box is ticked again
     (Rule 5; Side effects).
   - **Every series deleted**: press the arrow at the start of "The
     Monographs" row, then "Delete": a window headed "Delete" asks "Are
     you sure you wish to delete this item? This action cannot be
     undone."; press "OK": the row is gone. Do the same on "Textbooks":
     the table reads "No Items" (Rules 6, 7).
   - **Control**: the second "Inactive" box and the last "Delete" were
     taken with no refusal, where a journal keeps its last active section
     (Rule 6; [OMP1](#omp1)). <sup>s</sup>

8. **A submission arrives in a section with editors and a word limit**

   Given: Journal Manager, and an Author with the draft "Kelp Notes" in
   the section "Reviews", on a scratch journal; ticked under the
   "Editorial Assignments" of "Reviews" are the Section Editors Sam
   Section and Rita Retired (Series Editors on a press, Moderators on a
   preprint server) and, on a journal and a press, the Funding Coordinator
   Flo Funding; Rita Retired's role has ended since, and nobody has
   pressed "Save" in the section's window after that; on a journal and a
   preprint server the section's "Word Count" is 10. On a press "Reviews"
   is a series.

   - **The word limit in the wizard** {OJS OPS}: Author: open "Kelp Notes"
     in the submission wizard and, on its "Details" step, replace the
     abstract with "Kelp grows fast in cold water.": "Word Count: 6/10"
     shows (Settings bullet 4).
   - **Who is assigned**: Author: finish the wizard and submit ([Submission
     wizard](U21-submission-wizard.md), scenario 2). Journal Manager: open
     "Kelp Notes" in its workflow: "Participants" lists Sam Section as
     Section editor ("Series editor", "Moderator") and, on a journal and a
     press, Flo Funding as Funding coordinator, and not Rita Retired (Rules
     8, 8c; Side effects).
   - **Who is emailed** {OJS OMP}: the mail catcher holds one email that
     tells Sam Section of the assignment ([Stage
     participants](U35-stage-participants.md#auto-email)), and none to Flo
     Funding or Rita Retired (Rules 8a, 8c).
   - **The section's next "Save"**: Journal Manager: open Settings ›
     Journal › "Sections" (Settings › Press › "Series", Settings › Server ›
     "Sections"), press the arrow at the start of the "Reviews" row, then
     "Edit": "Editorial Assignments" has the box of Sam Section ticked, and
     on a journal and a press that of Flo Funding, and no box for Rita
     Retired as Section editor. Change nothing and press "Save": "Editors"
     on the "Reviews" row reads "Sam Section" and, on a journal and a
     press, "Flo Funding", and not "Rita Retired" (Rule 8c).
   - **Control**: Sam Section, ticked in the same window as Rita Retired
     and still holding the role, was assigned by the same submission (Rule
     8). <sup>s</sup>

9. **A series described for its readers** {OMP}

   Given: Press Manager, and a visitor, signed out, in a second browser,
   on a scratch press with the series "Monographs" (path "monographs"),
   holding the books "Alpha Coast", "Beta Coast" and "Gamma Coast",
   published on 1, 2 and 3 March 2024, and the series "Why Read?" (path
   "why-read"), holding the published book "Delta Coast"; neither series
   has more than its title and path.

   - **The window filled**: open Settings › Press › "Series", press the
     arrow at the start of the "Monographs" row, then "Edit". Choose a PNG
     picture in "Cover Image", type "The" in "Prefix", "Books on the coast"
     in "Subtitle", "Studies of life by the sea." in "Description",
     "0378-5955" in "Online ISSN" and "2049-3630" in "Print ISSN", choose
     "Publication date (newest first)" in "Order of monographs" and press
     "Save": the window closes, "Your changes have been saved." shows, and
     the row reads "The Monographs" (Fields, the series window; Rule 3).
   - **The series' page**: the visitor opens the press's address followed
     by "catalog/series/monographs": the heading, the last step of the
     page's trail and the browser tab name the series "The Monographs",
     without its subtitle; under the heading stand "3 Titles", the cover image,
     "Studies of life by the sea.", "Online ISSN" with 0378-5955 and
     "Print ISSN" with 2049-3630; the books follow as "Gamma Coast", "Beta
     Coast", "Alpha Coast" (Rules 10, 10a, 10b; Settings bullet 15).
   - **A book's page**: press "Gamma Coast": under "Series" its page has
     the link "The Monographs: Books on the coast"; press it: the series'
     page opens (Rules 10, 10a).
   - **A title that ends in "?"**: Press Manager: on the "Why Read?" row
     press "Edit", type "An Answer" in "Subtitle" and press "Save". The
     visitor opens the page of "Delta Coast": under "Series" it reads "Why
     Read? An Answer", with no colon (Rule 10).
   - **A GIF as the cover**: Press Manager: on "The Monographs" row press
     "Edit": the window shows the cover with a "Delete" link. Choose a GIF
     picture in "Cover Image": "File extension error." shows in the
     uploader. Change "Subtitle" to "Coastal books" and press "Save": the
     window closes. Press "Edit" again: "Subtitle" reads "Coastal books",
     and the cover is still the first picture (Fields, "A series' cover").
   - **The cover deleted**: in the same window press the cover's "Delete":
     a window headed "Confirm" asks "Are you sure you wish to delete this
     item? This action cannot be undone."; press "OK", then "Cancel" at the
     foot of the series window. The visitor reloads the series' page: the
     cover image is gone, and "Studies of life by the sea." still shows
     (Fields, "A series' cover"; Rule 10b).
   - **Control**: before the window was filled, the series' page was headed
     "Monographs", listed "Alpha Coast", "Beta Coast" and "Gamma Coast", in
     that order, and had no cover image, description or ISSN (Rule 10b;
     Settings bullet 15). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - {OJS} "Omit author names for section items from issues' table of
    contents." ticked, the issue's table of contents without the section's
    author lines (Settings bullet 10): a manager sets it once when the
    section is configured, not in an ordinary week
  - a ticked person whose account is disabled, their box and name gone from
    the window and "Editors", and both back once the account is enabled with
    no "Save" meanwhile (Rule 8d): a manager disables an editor's account
    rarely, not in an ordinary week
  - a ticked editor whose role has ended, still named under "Editors" until
    the section's next "Save" (Rule 8c): a manager ends an editor's role
    rarely; scenario 8 reads the row only after that "Save"
  - {OJS OPS} another language made the journal's primary one while a
    section's title and abbreviation are in the old language only: its
    "Edit" window opening on the new language's empty "Section title" and
    "Abbreviation" boxes, "Save" refused with "This field is required."
    under each until both are typed (Fields, "Abbreviation"): a manager
    changes the primary language once, not in an ordinary week
- **Nothing new to test**:
  - "Cancel" in the section window dropping a change without asking
    (Fields, the section window): scenario 3 presses it after a refused
    "Save" and reads the row unchanged
  - a section with a title but no abbreviation in the primary language,
    its "Edit" refused under "Abbreviation" until one is typed and its
    "Inactive" box working (Fields, "Abbreviation"): scenario 1 empties a
    saved section's "Abbreviation" and meets the same refusal, and
    scenario 3 works the "Inactive" box
  - {OMP} a chosen picture alone, dropped by the back arrow with no
    question (Fields, "A series' cover"): a close control that asks nothing,
    as scenario 7's does
  - while ordering, "Create Section" and "Order" doing nothing, and the
    dragged order surviving a tab switch but not a reload (Rule 4b)
  - {OJS} the sections read through the programming interface, by a
    Journal Manager and by the roles it refuses, a page at a time, with a
    negative number, 0 or a word as the number of sections asked for, and
    its refusals of a section the journal does not have (Actors row 6;
    Rules 17a, 17c): the apps' own screens never call it
  - the Editor, the Production Editor and the Site Administrator on the
    same tab (Actors row 1): scenario 1's Journal Manager meets the same
    screen
  - "Cancel" in the delete window (Rule 7): the row stays as it stands,
    as scenario 4's refused deletes leave it
  - "Editorial Assignments" with nobody in an offered role, the heading
    over no box (Fields, "Editorial Assignments"): scenario 1 reads the
    same heading with boxes under it
  - the assistant roles reading only the open sections' policies (Actors
    preamble; Rule 12a): scenario 5's Author reads the same page
  - "This journal is not accepting submissions at this time." with every
    section restricted to editors (Rule 13a): scenario 5 reaches the same
    notice with one section inactive and the others restricted
- **Register carries it**:
  - A6 (a title of spaces only answered with a notice showing a raw code;
    Fields, "Section title")
  - A1 (the "Make a new submission to the {section} section." link opening
    the start form with no section chosen; Rule 12b)
  - A7 (the same link under an inactive section's policy for the editorial
    roles; Rule 12d)
  - A8 ("Disable Submissions" ticked, the notice for everyone and the
    section links kept; Rules 12d, 13b)
  - A2 (a negative "Word Count" saved, and text cut to the number it
    starts with or saved as 0; Fields, "Word Count"; Settings bullet 4)
  - A11 (a section saved while its default review form is inactive, or
    while the journal has no active form, losing the default; Fields,
    "Review Form"; Settings bullet 6; scenario 3 passes it)
  - A12 (a section's or series' "Save" after it was deleted in another
    tab, never answering; Fields, the section window)
  - A3 ("Will not be included in the indexing of the journal" ticked,
    with no effect; Settings bullet 8)
  - A4, A10 and A5 (the programming interface's two failing filters, its
    server errors on a section asked for by a word and on the site's
    address, and its absence on a press and a preprint server; Rules
    17b–17d)
  - OMP6 (a new series' place in the table; Rule 2a)
  - OMP2 (the series path message; Fields, "Path"; scenario 7 passes it)
  - A13 (rows dragged while ordering put back by "OK" on an "Inactive"
    question; Rule 4b)
  - A14 {OJS OMP} (the statistics' "Filters" listing the sections in the
    order they were made; Rule 4d)
  - A15 (a tick lost when the section is saved while the person's account
    is disabled; Rule 8d)
  - A16 {OJS OPS} (the start form with one section open showing no policy;
    Rule 11)
  - OMP3 (an SVG or a text file named ".png" as a cover, dropped without a
    message; Fields, "A series' cover")
  - OMP10 (a damaged PNG as a series' cover, "Save" never answering, on
    "Edit" and on "Add Series"; Fields, "A series' cover")
  - OMP11 (a series cover's "Delete" on a cover or series already gone,
    or on OMP10's broken picture, answering with a browser message that
    misleads; Fields, "A series' cover")
  - OMP8 (the path help ending in "Path"; Fields, "Path")
  - OMP4 (a series' "Categories" boxes feeding only the table's column;
    Fields, "Categories")
  - OPS1 ("Archives" with nothing posted; Rule 14c)
  - OPS5 (an "Archives" page past the last one, and "x" or "0" typed as
    the page; Rule 14b)
  - OPS3 (two sections sharing a path, and a path with a slash, a space or
    an accented letter; Fields, "Section URL Path"; Rule 16c)
  - OPS4 (no link leading to a section's page; Rule 16b)
  - OPS2 (the "(For example etc.)" help, and the box changing nothing on
    a preprint server; Fields, "Identify items posted in this section as
    a(n)"; Settings bullet 11)
  - OPS7 (same-day preprints repeated and skipped across the "Archives"
    pages; Rule 14d)
  - OPS8 (the archive header's row of category links running out of its
    panel, the first ones out of reach in a narrow window; Rules 14a, 15)
  - the losses other specs' entries record: a change dropped by Escape or a
    press on the shaded page with the caret still in the box, and a change
    in "Section Policy" alone (Fields, the section window; *[Custom pages &
    blocks](U09-custom-pages-and-blocks.md)*, its A21 and A19); a Funding
    coordinator as the only person ticked (Rule 8b;
    *[Categories](U16-categories.md)*, its A31); nobody ticked emailed on a
    preprint server (Rule 8a; *[Submission
    wizard](U21-submission-wizard.md)*, its OPS10); a series' "Path"
    holding "/", every link to it opening another series' page, without its
    new releases, or the Catalog (Rule 10c;
    *[Categories](U16-categories.md)*, its A8); the "Series position"
    orders comparing text (Rule 10b; *[Catalog
    browse](U68-catalog-browse.md)*, its A6)
- **No seed**:
  - {OJS} "Will not be peer-reviewed" ticked, the article's page without
    the "Publication Facts" box (Settings bullet 7): the box needs figures
    from PKP's own site, which a test install does not get
- **Owned by another feature**:
  - the roles without the Settings pages refused the "Sections" tab
    (Actors preamble; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 2)
  - a person ticked whose account is disabled, not assigned to a new
    submission (Actors row 2; *[Submission
    wizard](U21-submission-wizard.md)*, scenario 11)
  - a person ticked in two roles, emailed once (Rule 8a; *[Stage
    participants](U35-stage-participants.md)*, scenario 8)
  - an inactive or editor-only section refused at "Make a Submission", and
    a draft in it stopping at "Section Closed" (Actors row 3; Rule 5a;
    Settings bullet 2; *[Submission wizard](U21-submission-wizard.md)*,
    scenario 12)
  - {OMP} an inactive series, or one closed to authors, off the wizard's
    "Series" choice, and a draft in it stopping at "Section Closed" (Rule
    5; Settings bullet 2; *[Submission
    wizard](U21-submission-wizard.md)*, scenario 18)
  - {OMP} "This press is not accepting submissions at this time." with
    "Disable Submissions" ticked (Rule 13c; *[Submission intake
    configuration](U58-submission-intake-configuration.md)*, scenario 4)
  - a section's policy under the start form's "Section" choice (Rule 11;
    Settings bullet 3; *[Submission wizard](U21-submission-wizard.md)*,
    scenario 12)
  - the start form with only one section open, which shows no "Section"
    choice (Rule 12b; *[Submission wizard](U21-submission-wizard.md)*,
    scenario 5)
  - "Word Count" capping the abstract at submission and on "Title &
    Abstract" (Settings bullet 4; *[Submission
    wizard](U21-submission-wizard.md)*, scenario 12; *[Publication
    metadata](U40-publication-metadata.md)*, scenario 2)
  - {OPS} "Title & Abstract" opening under an "Error" window while the
    section has no word limit stored (Fields, "Word Count"; Settings bullet
    4; *[Publication metadata](U40-publication-metadata.md)*)
  - "Do not require abstracts" ticked, a submission without an abstract
    (Settings bullet 5; *[Submission wizard](U21-submission-wizard.md)*,
    scenario 6; *[Publication metadata](U40-publication-metadata.md)*,
    scenario 2)
  - {OJS} "Omit the title of this section from issues' table of
    contents." ticked (Settings bullet 9; *[Issues](U50-issues.md)*,
    scenario 3)
  - {OJS OPS} "Abbreviation" as the section's set in the records handed to
    harvesters (Settings bullet 12; *[OAI-PMH](U19-oai-pmh.md)*,
    scenario 5)
  - {OJS} "Identify items published in this section as a(n)" as the type
    of the section's articles in those records (Settings bullet 11;
    *[OAI-PMH](U19-oai-pmh.md)*, scenario 8; left empty, its A7)
  - {OJS} the same words left out of the journal's export file (Settings
    bullet 11; *[Import & export](U63-import-export.md)*)
  - {OMP} the "Series:" and "Browse" links that lead to a series' page, and
    the page's featured books and new releases (Rules 10a, 10b; *[Catalog
    browse](U68-catalog-browse.md)*, scenarios 3 and 5)
  - {OMP} a menu item of the type "Series" leading to the series' page
    (Rule 10a; *[Navigation menus & site
    chrome](U08-navigation-menus-and-site-chrome.md)*, scenario 13)
  - {OMP} the order kept with "Order" and "Done", read by a visitor in
    the catalog page's "Series:" links and in the "Browse" block's
    "Series" links (Rule 4c; *[Catalog browse](U68-catalog-browse.md)*,
    scenario 5)
  - {OMP} an address no series has, as the old one is once the path is
    changed, opening the Catalog (Rule 10a; *[Catalog
    browse](U68-catalog-browse.md)*, scenario 3)
  - {OMP} an inactive series out of the "Browse" block and still among the
    "Series:" links (Rule 5; *[Catalog browse](U68-catalog-browse.md)*,
    its A5)
  - {OMP} a series' "Online ISSN" and "Print ISSN" under "Series" on the
    page of one of its books (Settings bullet 15; *[Monograph landing
    page](U69-monograph-landing-page.md)*, scenario 1)
  - {OPS} the page links of "Archives", with "Items per page" at another
    value (Rule 14b; Settings bullet 17; *[Navigation menus & site
    chrome](U08-navigation-menus-and-site-chrome.md)*, scenario 10)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-27), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | A section's "Make a new submission to the … section." link opens "Make a Submission" with no section chosen | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A6](#a6) | A title of spaces only is refused with a notice that shows a raw code instead of a sentence | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A7](#a7) | Under an inactive section's policy, the editorial roles get a submission link to a section the start form does not offer | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A8](#a8) | With "Disable Submissions" ticked, the "Submissions" page keeps its per-section submission links | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A10](#a10) | The sections interface fails with a server error on a section asked for by a word, and on the site's address | 🐞 | low · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A11](#a11) | Saving a journal section while its review form is inactive silently clears the section's review form | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A12](#a12) | Saving a section's or series' window after it was deleted in another tab hangs without a message | 🐞 | low · crash: server | issues (claude), 2026-11-03 — re-verified |
| [A13](#a13) | While ordering the sections, "OK" on a row's "Inactive" question puts the dragged rows back, and "Done" keeps the old order without a word | 🐞 | minor | — |
| [A14](#a14) | The "Filters" of a journal's and a press's statistics list the sections in the order they were made, not in the order the manager keeps {OJS OMP} | 🐞 | minor | — |
| [OMP2](#omp2) | The series path message says "only letters and numbers" while ".", "/", "_" and "-" are accepted | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OMP3](#omp3) | A series "Save" with an SVG cover chosen saves nothing, not even the other changes, and shows no message | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [OMP8](#omp8) | The help under a series' "Path" shows an address ending in the word "Path", never the series' own | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OMP10](#omp10) | A damaged PNG as a series' cover leaves "Save" hanging, with half of it saved | 🐞 | medium · crash: server | issues (claude), 2026-11-03 — re-verified |
| [OMP11](#omp11) | A press manager deleting a series cover that is already gone gets a browser message, and for a deleted series it speaks of a category | 🐞 | low | issues (claude), 2026-11-03 — re-verified |
| [OPS1](#ops1) | A preprint server with nothing posted shows a blank "Archives" page, with no message | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OPS2](#ops2) | Preprint server sections: the "Identify items posted in this section as a(n)" box has no examples and no effect | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OPS5](#ops5) | A typed "Archives" page number past the last page opens an empty page instead of "404 Not Found" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OPS7](#ops7) | Paging through "Archives" or a section's page shows some preprints posted on the same day on several pages and others on none | 🐞 | medium | — |
| [OPS8](#ops8) | With many categories the links of the archive header run out of its panel, and in a narrow window the first ones cannot be reached | 🐞 | minor | — |
| [A2](#a2) | A negative "Word Count" is saved and then refuses every abstract in the section, at submission and on "Title & Abstract" | ❓ | user-visible | — |
| [A3](#a3) | "Will not be included in the indexing of the journal" changes nothing anywhere | ❓ | minor | — |
| [A4](#a4) | The sections interface fails with a server error on its search-phrase and type filters | ❓ | latent · crash: server | — |
| [A5](#a5) | A press and a preprint server have no sections interface | ❓ | latent | — |
| [A15](#a15) | Saving a section while a ticked person's account is disabled removes that person's tick | ❓ | minor | — |
| [A16](#a16) | With one section open, "Make a Submission" never shows that section's policy {OJS OPS} | ❓ | minor | — |
| [OMP4](#omp4) | A series' "Categories" boxes feed only the list's column | ❓ | minor | — |
| [OMP6](#omp6) | A new series has no fixed place in the press's list of series | ❓ | minor | — |
| [OPS3](#ops3) | A section's URL path is not checked: a shared path shows only one section's page, a path with a slash no page | ❓ | minor | — |
| [OPS4](#ops4) | No page of a preprint server links to a section's page | ❓ | minor | — |
| [OMP1](#omp1) | Series are optional and described for readers; no intake settings, no active-series minimum | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — A section's "Make a new submission to the … section." link opens "Make a Submission" with no section chosen** · 🐞 · low.
A signed-in author reads "Make a new submission to the Articles
section." under the "Articles" policy on the "Submissions" page and
presses "Articles", the link inside that sentence, expecting "Make a
Submission" with "Articles" chosen. The start form opens with no section
chosen, exactly as from "Make a new submission" at the top of the page,
and the author has to pick "Articles" again. The sentence shows only to
signed-in users. The fault needs two or more sections open to the
author; with one, the form asks for no section. A press's "Submissions"
page has no such sentence.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — A negative "Word Count" refuses every abstract** · ❓ · user-visible.
A manager types -5 in a section's "Word Count" and presses "Save"; the
window accepts it. From then on every abstract in the section is too long.
At submission the Review step reports "The abstract is too long. It should
be -5 words or less. It is currently {n} words long." for any abstract
with a word in it, and "Submit" stays disabled, so the section cannot take
a submission; only a section with "Do not require abstracts" ticked still
takes one, without an abstract. On the publication's "Title & Abstract"
page the section's submissions read "Word Count: {n}/-5" and every "Save"
with an abstract is refused, so their titles cannot be corrected either.
Text is taken as silently: a manager who types "5,000" sets a limit of
five words.
Question: should "Word Count" refuse a negative number (and text) the way
it invites a number? Lean: 🐞, refuse anything but a whole number from 0
up, since the help promises "0 for no limit" and a negative limit has no
meaning.
Basis: probe, 2026-12-27. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — "Will not be included in the indexing" changes nothing** · ❓ · minor.
A manager ticks "Will not be included in the indexing of the journal"
("…of the server") expecting the section's articles to leave the
journal's indexing: its search, its harvested records or its
search-engine data. Nothing changes: the articles stay in the search
results, in the harvested records and on their pages as before. Only a
journal's own export file records the tick; a preprint server's export
file does not carry it either, so there the box has no effect at all.
Question: is the box meant to act on the harvested records or the search
index? Lean: ❓ for the team; either wire the box to the harvested records
or drop it from the window.
Basis: probe, 2026-12-27. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — The sections interface fails on two of its filters** · ❓ · latent · crash: server.
The apps' own screens never call this interface, so no user of them
meets this. A program reading a journal's sections through the install's
programming interface (Rule 17) may ask for a search phrase or a list of
types, as the interface accepts. Either request fails: the app answers a
server error instead of a list, for a Journal Manager, an Editor and the
Site Administrator alike. The plain list and a single section work.
Question: should the two filters be implemented or removed? Lean: 🐞
latent; remove the two filters, since sections have no type.
Basis: probe, 2026-12-27. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — No sections interface on a press or a preprint server** · ❓ · latent.
The apps' own screens never call this interface, so no user of them
meets this. A journal answers its sections at the programming
interface's sections address (Rule 17). A program asking a press or a
preprint server at the same address gets "The requested URL was not
recognized.", signed in with any role or not, although their apps carry
the same interface code.
Question: should a press and a preprint server offer the sections
interface too? Lean: ❓ for the team; offer it on both, since the code is
shared and nothing app-specific stops it.
Basis: probe, 2026-10-15 and 2026-12-27. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — A title of spaces only answers a raw code** · 🐞 · low.
A manager types a single space as the section's "Section title" (a series'
"Title" on a press) and presses "Save". The browser's own required check
counts the space as filled in, and the server's refusal is a notice at the
top right reading "##manager.setup.form.section.nameRequired## (English)"
("##manager.setup.form.series.nameRequired## (English)" on a press), where
a sentence such as "A title is required for the section." should be. The
code is the same in every interface language; only the language's name in
brackets after it changes ("(anglais)" on French screens). Shares its
cause with *[Submission intake
configuration](U58-submission-intake-configuration.md)* A10.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — An inactive section's policy offers a link the start form refuses** · 🐞 · low.
Signed in with an editorial role, a user reads an inactive section's
policy on the "Submissions" page with "Make a new submission to the
{section} section." under it, and presses the section's name expecting
to submit to it. "Make a Submission" opens, and its "Section" choice
lists every other section but not that one; with one other section left,
the form asks for no section at all and files the submission under that
other section. The page offers a section the start form refuses.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — With submissions disabled, the section links still invite one** · 🐞 · low.
With "Disable Submissions" ticked, a signed-in Author reads "This
journal is not accepting submissions at this time." ("This server is not
accepting submissions at this time.") at the top of the "Submissions"
page, and "Make a new submission to the {section} section." under every
policy. Pressing a section's name opens "Make a Submission" showing only
"This journal is not accepting submissions at this time. Visit the
workflow settings to allow submissions." The page invites a submission
it has just said it does not accept.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-a8</sup>

<a id="a10"></a>
**A10 — The sections interface fails where it should refuse** · 🐞 · low · crash: server.
No screen of the application sends these requests; a program reading a
journal's sections through the REST API's sections endpoint meets them.
Two requests make the application fail with a server error where a
refusal is due. A section asked for by a word instead of a number
("abc") fails with "The route … could not be found.", where a number the
journal has no section under is refused as not found (Rule 17c); this
is the same fault as every API address that matches no route. The list
asked for by the Site Administrator at the site's own address, with no
journal in it, fails with "Call to a member function getId() on null",
where the other endpoints that need a journal refuse, most of them with
a sentence that names the missing journal: "No journal was found that
matched your request." or "You cannot call this operation without a
context (press, journal, conference, etc).". Other roles there are
refused by role.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — Saving a journal section while its review form is inactive silently clears the section's review form** · 🐞 · medium.
A journal manager deactivates a review form that a section has chosen
under "Review Form". The section's "Edit" window then shows "None / Free
Form Review" chosen, and nothing says the section has a form that is not
shown. "Save", even with nothing changed, answers "Your changes have
been saved." and clears the section's form. When the form is made active
again, the section still reads "None / Free Form Review", and "Add
Reviewer" no longer preselects the form for the section's submissions.
<sup>f-a11</sup>

From then on, review requests in the section go out without the
journal's form unless an editor picks it by hand each time, until
someone notices and chooses the form again in the section's window.

It needs a form deactivated while a section still uses it, and a save of
that section, for any reason, before the form is active again. A journal
deactivates a form in use when it stops using it for a while, or when it
replaces it with a revised copy: a form that reviews have used offers
only "Copy" and "Preview", so the journal edits a copy and deactivates
the old form while sections still point at it. Only a journal's sections
have a "Review Form" field; a press's series and a preprint server's
sections have none. A reviewer's "Edit" window drops an inactive form
from a review request in the same way (*[Review setup & review
forms](U29-review-setup-and-review-forms.md#a9)* A9).
Basis: probe, 2026-10-13 and 2026-12-27. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — Saving a section's or series' window after it was deleted in another tab hangs without a message** · 🐞 · low · crash: server.
A Journal Manager has a section's "Edit" window open in one tab and
deletes the same section from the table in another ("Delete", "OK": the
row goes). "Save" in the first window then fails on the server, which
answers 500 with an empty body: the window stays open with "Save" greyed
out and a spinner, and no message or notice shows, until the manager
closes it with "Cancel", the back arrow or Escape, none of which asks. The
section is not recreated: after a reload the table has no row for it. The
manager should read that the section no longer exists. A press's series
window fails the same way.
Basis: probe, 2026-11-03 and 2026-12-27. <sup>f-a12</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OJS, OMP, OPS) closed the hanging window with the back arrow and with Escape too, without a question, where the report's Summary says that only "Cancel" closes it and its Way round names "Cancel" alone; its Cause (`SectionForm::execute()`, `SeriesForm::readInputData()`) is not touched (2026-12-27)

<a id="a13"></a>
**A13 — "OK" on an "Inactive" question while ordering throws away the dragged order** · 🐞 · minor.
A manager presses "Order", drags a row to a new place, presses a row's
"Inactive" box and answers "OK". The box is saved, but the rows jump back
to the order last kept, with the table still ordering. A manager who then
presses "Done" expects the new order; the old one is kept, and no message
says so. The rows have to be dragged again. It is the same on a press's
"Series" table.
Basis: probe, 2026-12-27. <sup>f-a13</sup>

<a id="a14"></a>
**A14 — The statistics' "Filters" ignore the section order** · 🐞 · minor.
A manager of a journal or a press puts the sections (series) in a new
order with "Order" and "Done", and every other list follows it. The
"Filters" of Statistics › "Articles" ("Monographs") and of Statistics ›
"Editorial Activity" go on listing them in the order they were made. A
preprint server's "Filters" follow the kept order on both pages.
Basis: probe, 2026-12-27. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — Saving a section while a ticked person's account is disabled removes that person's tick** · ❓ · minor.
A person ticked under a section's "Editorial Assignments" has no box in
the window, and no place under "Editors", while their account is disabled.
A manager who presses "Save" there, for any other change, removes the
tick, and nothing says so. Once the account is enabled again the box is
back, unticked, and new submissions no longer reach that person. If nobody
pressed "Save" meanwhile, the tick is kept. A category's window does the
same (*[Categories](U16-categories.md#a32)* A32).
Question: should the tick outlast the time the account is disabled? Lean: yes, the manager cannot see that they are removing it.
Basis: probe, 2026-12-27. <sup>f-a15</sup>

<a id="a16"></a>
**A16 — With one section open, the start form never shows its policy** · ❓ · minor.
On a journal or a preprint server with several open sections, "Make a
Submission" shows a section's policy once the section is picked. With only
one open to the author, the form has no "Section" choice, and the policy
the manager wrote for authors to read before submitting is not on it. It
stands only on the "Submissions" page, which the author may never open. A
manager who starts a submission there sees no policy either.
Question: should the form show the policy of the one open section? Lean: 🐞, show it; the author has the same rules to read whether or not there is a choice.
Basis: probe, 2026-12-27. <sup>f-a16</sup>

### OMP

<a id="omp1"></a>
**OMP1 — Series are optional and described for readers** · ✅ · —.
A press's series differ from a journal's sections in what they are for.
A book may sit in no series, so a press starts with none, may deactivate
every series and may delete the last one. A series carries no policy,
abbreviation, word limit, abstract switch, review form or table-of-contents
boxes, and a press's "Submissions" page lists no series and keeps its
invitation to submit whatever its series allow; a series carries a
prefix, subtitle, description, cover, ISSNs, a book order, categories and a
path for its public page instead. Different parameters on the same
machinery: a divergence, not a defect.
Basis: probe, 2026-12-27. <sup>f-omp1</sup>

<a id="omp2"></a>
**OMP2 — The path message misstates what a path may hold** · 🐞 · low.
A manager types "new series" as a series' "Path" and reads the notice
"The series path must consist of only letters and numbers."; they then
type "new-series", which the message says is refused, and it is saved.
The message should name the characters the box accepts: letters a–z and
A–Z (not accented ones such as "é", which are refused), digits, ".",
"/", "_" and "-". A category's path gives the same message for the same
pattern (*[Categories](U16-categories.md)* A9).
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-omp2</sup>

<a id="omp3"></a>
**OMP3 — A series "Save" with an SVG cover chosen saves nothing, not even the other changes, and shows no message** · 🐞 · medium.
A manager editing a series picks a cover; the file picker offers JPG,
PNG and SVG files, and an SVG uploads. "Save" then saves nothing and
says nothing: the window stays open and no message shows anywhere. Every
other change made in the same window (the title, the description) is
refused with the cover, and is lost when the manager closes the window.
A cover the series already had stays as it was. A PNG or JPG cover saves
normally, so a manager who converts the picture gets round it, but the
window never says that SVG is not accepted. A text file named ".png"
uploads and is dropped the same way: "Save" keeps nothing and shows no
message.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-omp3</sup>

<a id="omp4"></a>
**OMP4 — A series' categories go nowhere** · ❓ · minor.
A manager ticks categories in a series' window; the table's "Categories"
column lists them, and nothing else changes: the category pages, the
catalog and the books of the series are as before.
Question: what should a series' categories do? Lean: ❓ for the team; if
nothing, drop the boxes and the column.
Basis: probe, 2026-12-27. <sup>f-omp4</sup>

<a id="omp6"></a>
**OMP6 — A new series has no fixed place in the list** · ❓ · minor.
A manager adds a series to a press, expecting it at the end of the
"Series" table as a new section is on a journal. After "Order" and "Done"
a new series lands beside the first row instead, never last, and only the
rows that share the first place move. Before any order is kept, a new
series can land anywhere, and an unchanged "Save", "OK" on the "Inactive"
question or another new series can move a row. The submission wizard's
"Series" choice and a book's "Catalog Entry" list follow the same shifting
order, while the readers' "Series:" links can stand in another order than
the table. After "Done" they agree.
Question: should a new series take the last place, as a new section does?
Lean: 🐞; give a new series the last place, as a journal does.
Basis: probe, 2026-12-27. <sup>f-omp6</sup>

<a id="omp8"></a>
**OMP8 — The help under a series' "Path" shows an address ending in the word "Path", never the series' own** · 🐞 · low.
A press manager who opens a series' "Edit" window finds a help line
under the "Path" box with a sample address: "The series's URL will be:
…/catalog/series/Path". The press's part of the address is right, but
the last part is always the word "Path", where the series' own path
belongs. For the series "History", whose path is "his", the manager
expects "…/catalog/series/his". The help shows the same sample before
and after the path is changed and saved. Nothing is lost: the series'
page is at its own address, and the box holds the path. Every series
shows it. The "Add Series" window shows the same sample, which suits a
new series that has no path yet. The help is written when the window
opens, so it does not follow the box while the manager types either.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-omp8</sup>

<a id="omp10"></a>
**OMP10 — A damaged PNG as a series' cover leaves "Save" hanging, with half of it saved** · 🐞 · medium · crash: server.
A press manager editing a series picks, as its "Cover Image", a PNG that
is damaged inside: one whose download stopped partway, or a sound PNG with
the last byte of its picture data's checksum changed, its start, which
gives the file's type and size, left intact. A JPG cut short saves
normally. The PNG uploads like any picture, but "Save" then fails on the
server and never answers: the window stays open with "Save" greyed out and a
spinner, and no message shows; "Cancel" closes it. The save has stopped
halfway: the window's other changes are stored, and the files of a cover
the series already had are deleted, so the window and the series' public
page show a broken picture. The old cover cannot be restored from the app:
saving a sound picture gives the series a cover again, and a press that no
longer has the original file has lost that cover. The broken picture's
"Delete" does clear it, though its message says that the files could not
be found ([OMP11](#omp11)): after a reload the window offers only "Upload
File" and the series' page shows no picture. In "Add Series" the series is
made, without a cover. After "Cancel" the table does not show it, and
adding it again with the same path is refused with "The series path
already exists. Please enter a unique path."; the new series is in the
table after a reload. The manager should get either the cover or a message
that the picture cannot be read, with nothing half saved. A category's
"Cover Image" fails from the same cause
(*[Categories](U16-categories.md#a24)* A24).
Basis: probe, 2026-10-13, 2026-11-03 (the "Delete", a PNG cut short) and 2026-12-27. <sup>f-omp10</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OMP) adds the "Add Series" window, which the report's Summary, Impact and Steps leave out: the series is made without a cover although "Save" never answers, the table does not show it until a reload, and a second try with the same path is refused as taken; it rests on `SeriesForm::execute()`, which stores the series before it builds the thumbnail (2026-12-27)

<a id="omp11"></a>
**OMP11 — A press manager deleting a series cover that is already gone gets a browser message, and for a deleted series it speaks of a category** · 🐞 · low.
A press manager has a series' "Edit" window open with its cover, and the
cover has meanwhile been deleted in another tab. Pressing the cover's
"Delete" and then "OK" pops a browser message, "The cover image and
thumbnail files could not be found. They may have already been deleted.
Try reloading the page.". The "Confirm" window then stays open with "OK"
and "Cancel" greyed out. The Escape key closes it and leaves the series
window open, still showing the picture and its "Delete"; after a reload
the series window shows no cover and only "Upload File". Two more cases
answer with a message that misleads, and leave the "Confirm" window in the
same state: <sup>f-omp11</sup>

- the series itself deleted from the table in another tab: the message
  reads "The category does not exist or belongs to a different context.
  Please ensure you are working with the correct context and try again.",
  though the manager was working on a series; <sup>f-omp11</sup>
- a series whose stored cover names files that an earlier failed save
  deleted, which the window shows as a broken picture ([OMP10](#omp10)):
  the message says that the files could not be found, as if the delete
  had failed, yet after a reload the cover is gone. <sup>f-omp11</sup>

Basis: probe, 2026-11-03 and 2026-12-27. <sup>f-omp11</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OMP) closed the "Confirm" window with Escape, its "OK" and "Cancel" greyed out, in all three cases, where the report's Way round says that on 3.5 only a reload does; and French (Canada) screens showed the English sentences for a series' cover, where its Summary has the raw codes there; its Cause (`SeriesGridHandler::deleteImage()`) is not touched (2026-12-27)

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server with nothing posted shows a blank "Archives" page, with no message** · 🐞 · low.
A visitor opens "Archives" on a preprint server with nothing posted yet
and sees the heading and the search box, then nothing: no sentence says
that nothing has been posted, as a section's empty page does ("Nothing
has been posted in this section yet."). It costs nothing but a moment's
doubt: the visitor cannot tell an empty server from a page that failed
to load its list.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-ops1</sup>

<a id="ops2"></a>
**OPS2 — Preprint server sections: the "Identify items posted in this section as a(n)" box has no examples and no effect** · 🐞 · low.
A preprint server manager who edits a section sees the box "Identify
items posted in this section as a(n)". The help under it reads "(For
example etc.)" and gives no example. A journal's section window gives
three. What the manager enters in the box is saved, but nothing on a
preprint server uses it. No page shows it, and the records the server
gives to harvesters (OAI-PMH) list every preprint as a preprint,
whatever the box holds. The manager is not told. The report recommends
removing the box from the server's section window, since nothing on a
preprint server uses a section's item type. Values already saved stay in
the database, so nothing saved is lost.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-ops2</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OPS) found no REST API address on a preprint server that gives a section's saved words (the sections address answers "not found"; `SectionController` is mounted by OJS alone, [A5](#a5)), where the report's Summary says that they stay in the REST API; its Cause is not touched (2026-12-27)

<a id="ops3"></a>
**OPS3 — Section paths are not checked** · ❓ · minor.
A manager gives a second section the path "preprints", which the first
section already has, or a path with a slash such as "a/b"; "Save" accepts
both. The two sections sharing "preprints" then share one address, which
shows whichever of them stands first in the section order, so the other's
page cannot be reached. A section whose path holds a slash has no page that
opens: its address answers "404 Not Found". A path with a space or an
accented letter is accepted too, and its page opens. A press refuses all of
these on its series but the slash (Fields).
Question: should the server check its section paths as a press checks
its series paths? Lean: 🐞, apply the press's two checks, and refuse "/" as
well, which the press lets through.
Basis: probe, 2026-12-27. <sup>f-ops3</sup>

<a id="ops4"></a>
**OPS4 — Nothing links to a section's page** · ❓ · minor.
Every section has a public page listing its posted preprints, but no
menu, archive header, preprint page or trail links to it; a visitor finds
it only by typing its address or through a menu item a manager adds by
hand.
Question: should the archive header or the preprint page link to the
section's page? Lean: ❓ for the team; link the section's name on the
preprint's page.
Basis: probe, 2026-12-27. <sup>f-ops4</sup>

<a id="ops5"></a>
**OPS5 — A typed "Archives" page number past the last page opens an empty page instead of "404 Not Found"** · 🐞 · low.
A visitor who opens an "Archives" page past the last one of a preprint
server gets an empty page instead of "404 Not Found". It is headed
"Archives - Page 2" and shows the search box, no preprints and the page
links "Previous 26-25 of 17", a range that starts after the server's last
preprint. The page answers "200 OK", so nothing tells a search engine that
holds its address that the page is gone. A section's page past its last
one, and OJS's issue archive, answer 404; the fix gives the archive the
same answer. The address is one that no link on the server shows: typed,
bookmarked, or left behind when the server's list got shorter or "Items
per page" grew. With "x" or "0" typed as the page, "Archives" opens with
the first page's preprints, and "Next" opens that same page once more
before it moves on; a section's page answers "404 Not Found" to "x".
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-ops5</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OPS) walked page "x" and page "0", whose "Next" opens the first page again, which the report has as read in the code; and the entry no longer says that a search engine keeps the empty page in its index, an inference from the "200 OK" that the report's Summary states as a fact; its Cause (`PreprintsHandler::index()`) is not touched (2026-12-27)

<a id="ops7"></a>
**OPS7 — Paging through "Archives" or a section's page shows some preprints posted on the same day on several pages and others on none** · 🐞 · medium.
A visitor who presses "Next" through a preprint server's "Archives"
expects to meet every posted preprint once. Where preprints posted on
the same day run across a page break, some show on two or more pages
and others on none, and nothing says so: on a server with 272 preprints
posted on one day, the 11 pages showed 268 different preprints, one of
them on pages 1 to 5, and four on no page. A reader browsing the
archive cannot reach those four except by search. A section's page lists
its preprints in the same way and repeats and skips them too. The same
fault pages the export list and the editorial dashboard
(*[Import & export](U63-import-export.md#a24)* A24), and one fix
reaches all of them.
Basis: probe, 2026-10-04 and 2026-12-27. <sup>f-ops7</sup>

<a id="ops8"></a>
**OPS8 — With many categories the archive header's links run out of its panel, and the first ones can be out of reach** · 🐞 · minor.
A visitor opens "Archives" or the home page of a preprint server with many
top-level categories, twelve for example. Their links should wrap onto
further lines inside the grey panel under the search box. They stand in one
row instead, which runs out of the panel on both sides. In a window
narrower than the row, a tablet's or a phone's, the first links lie past
the left edge, where the page cannot be scrolled, so the visitor cannot
see or press them; the last ones are reached by scrolling the whole page
sideways. Three categories fit at every width tried.
Basis: probe, 2026-12-27. <sup>f-ops8</sup>

### Retired

<a id="a9"></a>
**A9 — The REST API's sections endpoint refuses a missing or another journal's section with a raw message code** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13861, for pkp/pkp-lib#13527).

<a id="ops6"></a>
**OPS6 — A preprint without an abstract broke the server's harvesting** · ✅ · retired. Not on this version.

<a id="omp5"></a>
**OMP5 — A press manager deactivating or reactivating a series is asked about a "section"** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13646).

<a id="omp7"></a>
**OMP7 — The ISSN help in a press's series window reads "which identifying"** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13646).

<a id="omp9"></a>
**OMP9 — A press's series pages show no series name, description or ISSN, and ignore the series' book order** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read at ojs `f773b2bdae`, omp `2b54ca0344`, ops `a01504111a`, each
with lib/pkp `f8d3de8bd3` (2026-12-23). A note dated 2026-12-27 was driven
on that code, on PostgreSQL and PHP 8.3, on scratch contexts with
throwaway accounts unless it says otherwise, at least twice with the same
answer; "three apps" in it means OJS, OMP and OPS. Its scripts are kept as
`k1.js` to `k6.js` in
`lines/stable-3_5_0/shared/playwright/checks/U17-stable-3_5_0/K1/` to
`K6/`. "Walked on this version by the report" names the walk the linked
issue report records.

<a id="fn-a"></a>
**a** — Settings tab: `templates/management/context.tpl` in each app, `<tab id="sections">` labelled `section.sections` "Sections" (OJS, OPS) or `series.series` "Series" (OMP), loading `grid.settings.sections.SectionGridHandler` (OJS, OPS) or `grid.settings.series.SeriesGridHandler` (OMP) with `load_url_in_div`. Page heading `manager.setup`: "Journal Settings" (OJS), "Server Settings" (OPS). One section per article: `publications.section_id` (OJS, OPS), `publications.series_id` (OMP, nullable). Class chain (RUNBOOK rule 8): the grid handlers, rows, cell providers and forms are app classes (OJS and OPS near-identical forks, OMP its own `series` set), all on `PKP\controllers\grid\settings\SetupGridHandler` and `PKP\controllers\grid\settings\sections\form\PKPSectionForm`; the section object is `PKP\section\PKPSection` with an app `Section` subclass each, schema `lib/pkp/schemas/section.json` overlaid by each app's `schemas/section.json`. Live-probed 2026-12-27: notes td1, td11, td13 and td19.

<a id="fn-b"></a>
**b** — `SetupGridHandler::authorize()` adds `ContextAccessPolicy` and `CanAccessSettingsPolicy` (a `ROLE_ID_SITE_ADMIN` group, or a `ROLE_ID_MANAGER` group with `permitSettings`); every grid op is role-assigned to `ROLE_ID_MANAGER` and `ROLE_ID_SITE_ADMIN` only. `registry/userGroups.xml`: `permitSettings="true"` on manager, editor, productionEditor (OJS, OMP) and on the OPS manager. `ManagementHandler::authorize()` adds the same settings policy to the Settings pages. "Editorial roles": `PKPSection::getEditorRestrictedRoles()` returns `ROLE_ID_SITE_ADMIN`, `ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR`; the sub-editor role level holds the Section editor and Guest editor groups (OJS), Series editor (OMP), Moderator (OPS). Who opens the tab: note td23.

<a id="fn-c"></a>
**c** — `PKPSectionForm::execute()` deletes and re-inserts the section's `subeditor_submission_group` rows (`SubEditorsDAO::insertEditor()`, `ASSOC_TYPE_SECTION`). The automatic assignment at submit, in whichever context the submission is made, is the Submission wizard's side effect, and its footnotes hold the mechanism; the email is Stage participants' Rule 12. On screen: note td25.

<a id="fn-d"></a>
**d** — Intake: `PKPSubmissionHandler` offers sections through the section collector with `excludeInactive()` and, for users outside `getEditorRestrictedRoles()`, without `editor_restricted` ones; OMP `SubmissionHandler::getSubmitSeries()` does the same for the wizard's "Series" radio (`ForTheEditors::addSeriesField()`, first option `common.none` "None", labels `Section::getLocalizedFullTitle()`). The gates and the "Section Closed" page are the Submission wizard's Rules 3 and 17. On screen: note td23.

<a id="fn-e"></a>
**e** — "Submissions" page: `PKPAboutContextHandler::submissions()` assigns `sections` from the section collector with `excludeEditorOnly(!$canSubmitAll)`, where `$canSubmitAll` holds for `ROLE_ID_SITE_ADMIN`, `ROLE_ID_MANAGER` or `ROLE_ID_SUB_EDITOR`; `Collector::excludeEditorOnly()` filters out both `editor_restricted = 1` and `is_inactive = 1`; the collector orders by `seq`. OJS and OPS `templates/frontend/pages/submissions.tpl` fill `$submissionChecklistAfterContent` with a `div.section_policy` per section whose `getLocalizedPolicy()` is not empty: `<h2>` title, the policy, and `{if $isUserLoggedIn}` `about.onlineSubmissions.submitToSection` "Make a new submission to the <a href="{$url}">{$name}</a> section." with `url page="submission" sectionId=…`. The core template prints `author.submit.notAccepting` "This journal is not accepting submissions at this time." ("This server …" in OPS) when `$sections|@count == 0` or `disableSubmissions` is set. OMP overrides `templates/frontend/pages/submissions.tpl` without the section count and without the policy capture. Start form: OJS and OPS `StartSubmission` add a `FieldHTML` per section with a non-empty policy, `showWhen` that section (Rule 11). On screen: notes td11 and td12.

<a id="fn-f"></a>
**f** — OPS `pages/preprints/index.php` routes op `index` to `APP\pages\preprints\PreprintsHandler` and `section` to `SectionsHandler`; both authorize with `ContextRequiredPolicy` and `OpsServerMustPublishPolicy` (denies a visitor only when `publishingMode` is `PUBLISHING_MODE_NONE`, which a server never stores, per Navigation menus & site chrome OPS2). `PreprintsHandler::index()`: published submissions of the context, `ORDERBY_DATE_PUBLISHED` descending (the collector's default direction), `itemsPerPage` (schema default 25) or `items_per_page` from the config, page n at `preprints/index/{n}`, with no check that the page exists (OPS5); `templates/frontend/pages/preprints.tpl` headed `archive.archives` "Archives" / `archive.archivesPageNumber` "Archives - Page {$pageNumber}", includes `frontend/components/archiveHeader.tpl` (the `searchForm_archive.tpl` search box and a link per category with no parent to `preprints/category/{path}`). Its empty branch tests `empty($publishedSubmissions)`, which is never true for the collector's `LazyCollection`, so an empty server gets the list branch with an empty list and no page links (OPS1); were the test fixed, the key it prints, `archive.noSubmissions`, is defined in no locale file of OPS or its `lib/pkp` and would show raw. `indexServer.tpl` includes the same archive header above `index.latestPreprints`. The archive header's links are a list, `.categories_listing`, that OPS's `archiveHeader.less` lays out with `display: flex; justify-content: center` and no `flex-wrap`, so it stays on one line at every width (Rules 14a, 15). Seen on this version on 2026-12-27 with twelve top-level categories on "Archives", by the probe of *[Search](U15-search.md)*; again: note td21.

<a id="fn-g"></a>
**g** — None of the apps' screens calls this interface: no `lib/ui-library` source names the sections address. `lib/pkp/api/v1/sections/SectionController.php`, mounted by `ojs/api/v1/sections/index.php` only (OMP and OPS have no `api/v1/sections` directory, while the controller is present in both checkouts): base `sections`, `GET /` (`section.getMany`) and `GET /{sectionId}` (`whereNumber`); middleware `has.user` and `roleAuthorizer([ROLE_ID_SITE_ADMIN, ROLE_ID_MANAGER])`, which does not look at `permitSettings`. `getMany()` starts from `DEFAULT_COUNT` 30 and caps `count` at `MAX_COUNT` 100, dispatches `typeIds` to `filterByTypeIds()` and `searchPhrase` to `searchPhrase()`, neither of which `PKP\section\Collector` defines (A4), and filters by `getRequest()->getContext()->getId()` (A10). `get()` answers `__('api.sections.404.sectionNotFound')` "The section you requested was not found." for an unknown id and `__('api.sections.400.contextsNotMatched')` "The section you requested does not belong to this context." for another context's section; the two English texts came with lib/pkp `aa38b5c7bc` (pkp/pkp-lib#13861, 2026-11-26; A9, retired). The address is `{journal}/api/v1/sections`. A record carries no `_href`: OJS `schemas/section.json` has no such property. Live-probed 2026-10-15 (Rules 17, 17a, 17c) on this version, OJS, two runs on a fresh scratch journal: the list named the one section "Articles"; that section's own address answered the Journal Manager and `admin` 200 with 16 fields and no `_href`, the Author and a visitor 401. OMP and OPS answered 404 "The requested URL was not recognized." on a scratch press and server and on `publicknowledge` (A5). The rest: note td24.

<a id="fn-h"></a>
**h** — OJS/OPS `SectionGridHandler::initialize()`: title `section.sections` "Sections"; grid action `addSection` `manager.sections.create` "Create Section" (an `AjaxModal` of the same title); columns `common.title` "Title", `user.role.editors` "Editors" (full names from `SubEditorsDAO::getBySubmissionGroupIds()`, joined by `common.commaListSeparator`, or `common.none` "None"), `common.inactive` "Inactive" (`controllers/grid/common/cell/selectStatusCell.tpl`, a checkbox whose click runs the cell action); rows sorted by `seq`. OMP `SeriesGridHandler::initialize()`: title `catalog.manage.series` "Series", action `grid.action.addSeries` "Add Series", columns "Title" (`getLocalizedTitle()` with the prefix), `grid.category.categories` "Categories" (`Repo::section()->getAssignedCategories()`), "Editors", "Inactive". Rows: `SectionGridRow` / `SeriesGridRow` add `grid.action.edit` "Edit" and `grid.action.delete` "Delete". `OrderGridItemsFeature` adds `grid.action.order` "Order" (finish controls `common.done` "Done" and `grid.action.cancelOrdering` "Cancel ordering"). Empty table `grid.noItems` "No Items".

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-27, three apps (the "Sections" and "Series" tabs; the windows' fields): "Order" absent with one row and there with two; "None" with nobody ticked, two names with a comma between, a user ticked in two roles named once; "Edit" and "Delete" under the arrow; a changed row right at once and after a reload. The French box of a field shows once the English one is pressed. OMP: "The Open One" from a prefix and a title; "Kay Sub, Kay Cat" in "Categories" against "Kay Cat > Kay Sub" in the window; "No Items" with no series; the category boxes and the "Categories" tab in the same order as made, after each of two drags and after one more category was added.

<a id="fn-i"></a>
**i** — OJS and OPS `SectionForm` (template `templates/controllers/grid/settings/sections/form/sectionForm.tpl`) extend `PKPSectionForm`; checks: `FormValidatorPost`, `FormValidatorCSRF`, `FormValidatorLocale` on `title` (`manager.setup.form.section.nameRequired`, a key no locale file defines) and `abbrev` (`manager.sections.form.abbrevRequired` "An abbreviated title is required for the section"), OJS `FormValidatorCustom` on `reviewFormId` (`manager.sections.form.reviewFormId`), OPS `FormValidator` on `path` (`manager.setup.form.section.pathRequired` "An URL path is required for the section"). `FormValidatorLocale::getMessage()` appends " ({language})" and `getFieldValue()` trims the primary-locale value. Labels: `section.title` "Section title", `section.abbreviation` "Abbreviation" (`maxlength="80"`; OPS title `maxlength="80"`), OPS `section.pathDescription` "Section URL Path. Use hyphens (-) instead of spaces." and `section.description` "Section archive Description", `manager.sections.policy` "Section Policy", `manager.sections.wordCount` "Word Count" with `manager.sections.wordCountInstructions` (`maxlength="80"`, saved `(int)`), `submission.sectionOptions` "Section Options", `manager.sections.identifyType` and `manager.sections.identifyTypeExamples` (OPS "(For example etc.)", OPS2), buttons `fbvFormButtons submitText="common.save"`. `SectionGridHandler::updateSection()` on success runs `createTrivialNotification()` (`common.changesSaved` "Your changes have been saved.") and a data-changed event that refreshes the row. New section (`execute()`): `setSequence(REALLY_BIG_NUMBER)`, `add()`, then `resequence()`, so it takes the last place. OPS `path` has no format or uniqueness check (OPS3).

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-27, three apps (the section window; Fields "Section title", "Abbreviation", "Section URL Path"; A6). Refusals: "This field is required." under each empty box, also with only the French one filled, nothing sent; by notice, with nothing marked, for spaces only in the title or the abbreviation (both at once: one notice with both sentences), for a path of spaces (OPS), for the last active section and, on a press, for the path and the ISSNs. Another section's abbreviation was accepted; the abbreviation, and on OPS the title, stopped at 80 characters. OPS paths: "  pad  " saved as "pad"; "a b/c", another section's path, "été?&#" and 300 characters as typed. Ways out: the control at the window's top is a back arrow named "Close"; it, "Cancel", Escape, the shaded page and leaving the page were each tried with nothing changed, with a title changed (caret in the box, and after leaving it), a tick box, "Section Policy" ("Description") alone, and after each kind of refusal. With the caret still in the title, leaving the page asked nothing; after Escape or the shaded page had closed that window, the next page's opening raised the browser's question. A good "Save" after a refusal by the notice showed its confirmation alone.

<a id="fn-td18"></a>
**td18** — A section holds no abbreviation only when its rows are missing from `section_settings`; no migration of this version touches a section's abbreviation, so an upgrade keeps it (read from the code, not driven). Live-probed 2026-12-27 (Fields, "Abbreviation"): with the abbreviation removed by the test tooling (OJS, OPS), "Edit" came with the box empty, "Save" was refused under it, "BAR" was kept, and the table's "Inactive" box worked both ways. With French made primary, both French boxes stood empty, the English texts showed only once a box was pressed, and "Save" was refused under each until both were typed; the table went on showing the English title. On OMP the same for a series' title.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-27, OJS and OPS (Fields "Word Count"; Settings bullet 4; A2). Each value read in the reopened window: empty saved as 0; "5,000", "5.7" and "5" as 5; "12 words" as 12; "1e3" as 1000; "abc" and "0x1A" as 0; "-5" and "-5.5" as -5. Limit 5: with six words the wizard's Details counted "Word Count: 6/5" and "Continue" went on, Review read "The abstract is too long. It should be 5 words or less. It is currently 6 words long." and "Submit" was greyed out; with five words it was enabled. "Title & Abstract" counted "Word Count: 6/5" and refused "Save" with the same sentence. Limit 0: 600 words passed at both ends, with no counter. Limit -5: abstracts of three words and of one were refused at both ends; an emptied one got "This field is required." where an abstract is asked for, and passed, "Submit" and "Save" both, where "Do not require abstracts" was ticked.

<a id="fn-td20"></a>
**td20** — OPS `api/v1/submissions/SubmissionController.php` hands `$section->getData('wordCount')` to `TitleAbstractForm`, whose limit is typed `int`: null, as on a section saved by `ContextService::afterAddContext()` and never since, is a TypeError and the form's request answers 500. OJS casts the value. Live-probed 2026-12-27 (Fields "Word Count"; Settings bullet 4), on a server made without `sections[]`: the request `GET …/api/v1/submissions/{id}/publications/{id}/_components/titleAbstract` answered 500, and the "Error" window read "PKP\components\forms\publication\TitleAbstractForm::__construct(): Argument #4 ($abstractWordLimit) must be of type int, null given, …" with "OK"; after "OK" the page had no form. After one unchanged "Save" of the section's window the form opened. On a journal's first section it opened from the start.

<a id="fn-j"></a>
**j** — OJS `SectionForm::fetch()` assigns `reviewFormOptions` from `ReviewFormDAO::getActiveByAssocId()`; the template renders the `reviewFormId` select only `{if count($reviewFormOptions)>0}`, `defaultLabel` `manager.reviewForms.noneChosen` "None / Free Form Review". Effect: `ReviewerForm::initData()` preselects `$section->getReviewFormId()` for the submission's section. OMP's `schemas/section.json` carries `reviewFormId` but no window field sets it. On screen: note td26.

<a id="fn-td26"></a>
**td26** — Live-probed 2026-12-27, OJS (Fields "Review Form"; Settings bullet 6; A11): no list without an active form; "None / Free Form Review" first; "Add Reviewer" arriving on the section's form for the manager and for an assigned Section Editor, and on "None / Free Form Review" in a section without one or while the form was inactive. With the form active again it was preselected where the section had only been looked at, and not where it had been saved, also where the save was made with no active form in the journal and so no list in the window. A request that carried the form lost it when its "Edit" window was saved while the form was inactive.

<a id="fn-k"></a>
**k** — Box keys: `manager.sections.form.deactivateSection` (`isInactive`), `manager.sections.submissionReview` "Will not be peer-reviewed" (`metaReviewed`, stored inverted: ticked saves `meta_reviewed = 0`), `manager.sections.abstractsNotRequired`, `manager.sections.submissionIndexing` (`metaIndexed`, inverted), `manager.sections.editorRestriction` (`editorRestricted`; OPS field id `editorRestriction`), `manager.sections.hideTocTitle`, `manager.sections.hideTocAuthor`. New-context section: `ContextService::afterAddContext()` sets `metaIndexed` and `metaReviewed` true and `editorRestricted`, `hideTitle` false (all boxes unticked). Inactive: grid cell actions `activateSection`/`deactivateSection` (OMP `…Series`) in `RemoteActionConfirmationModal`s with `manager.sections.confirmActivateSection` / `confirmDeactivateSection` and the default title `common.confirm` "Confirm", buttons `common.ok` / `common.cancel`; OJS/OPS `deactivateSection()` refuses when the context's active count is not above 1 with an error trivial notification `manager.sections.confirmDeactivateSection.error`; `SectionForm::validate()` adds the same error to `isInactive` when no other section is active. OMP `deactivateSeries()` and `SeriesForm` have no such check. "(Inactive)": `Repo::section()->getSectionList()` feeds OJS and OPS `IssueEntryForm` `sectionId` labels `publication.inactiveSection` "{$section} (Inactive)"; OMP `CatalogEntryForm` labels inactive series `publication.inactiveSeries` "{$series} (Inactive)". Dashboard: `DashboardHandler::getSubmissionFiltersForm()` passes every section of the context. The OPS section page (`SectionsHandler`) does not filter on `is_inactive`. Effects of the other boxes: `metaReviewed` is read by the Publication Facts Label plugin (`PflPlugin`, which leaves its box off an article whose section has it at 0) and the native export; `metaIndexed` only by the native export filters (`IssueNativeXmlFilter`, `NativeXmlIssueFilter`), not by the OAI data access objects, the search index or any template (A3); `identifyType` by OJS's `plugins/metadata/dc11/filter/Dc11SchemaArticleAdapter.php` and the MARC, RFC 1807 and JATS writers, and by nothing in OPS, whose `Dc11SchemaPreprintAdapter` writes two fixed types (OPS2, note f-ops2) and casts a missing abstract to an array; the abbreviation by `OAIDAO` as the set spec; `hideTitle` by `IssueHandler` and the CSL citation; `hideAuthor` by `article_summary.tpl`; `abstractsNotRequired` and the word count by `ojs|ops/classes/submission/Repository.php::validateSubmit()` and `ojs|ops/classes/publication/Repository.php` (the abstract only, message `publication.wordCountLong`; an empty abstract is skipped at a publication's save and counted as 0 words at submission) and by `WorkflowHandler` (`sectionWordLimits`). On screen: notes td9, td16 and td27.

<a id="fn-td27"></a>
**td27** — Live-probed 2026-12-27, OJS and OPS where the box exists (Settings bullets 5, 7, 9, 10). "Do not require abstracts": ticked, Review read "Abstract None provided", the submission went through and was published without one, and its harvested record, listed with the others, carried no description; unticked, Review and "Title & Abstract" both answered "This field is required.". "Will not be peer-reviewed": with the "Publication Facts Label plugin" on, "Publication Facts" stood on both articles until the box was ticked for one section, whose article lost it; unticked, it was back. "Omit the title…" and "Omit author names…": the heading and the author line gone from the issue page and from "Current Issue", the article's own page unchanged.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-27, three apps (Rules 5, 6; Side effects; Settings bullet 1): both questions, "Cancel" and "OK", the notice, and the same from the window's box. While inactive: offered to no Author, Section Editor (Series editor, Moderator) or manager; a draft in it, each of these three owning one, on "Section Closed", and open again once the section was active; on a press "{press} is not accepting submissions to the {series} series."; "(Inactive)" on the "Section" ("Series") list, also for the item that sits in it; the published item's issue, heading and page as before; the section's own page (OPS) open; "Submissions" without its policy for a visitor, a Reader and an Author, with it for the Section Editor (Moderator) and the manager. The last active section refused all three ways, a title changed in the refused window not saved either; on OMP both series made inactive and then deleted. No email reached any of five accounts over creating, renaming, making inactive, activating and deleting, and the item's activity log did not change.

<a id="fn-l"></a>
**l** — `PKPSectionForm::fetch()` builds `assignableUserGroups` from `UserGroup::query()->withRoleIds([ROLE_ID_MANAGER, ROLE_ID_SUB_EDITOR, ROLE_ID_ASSISTANT])->withStageIds([first stage of Application::getApplicationStages()])` (the Submission stage on OJS and OMP, Production on OPS; comment "see pkp/pkp-lib#10874"), one checkbox per user per group labelled `manager.sections.form.assignEditorAs` "Assign {$name} as {$role}"; heading `manager.sections.form.assignEditors` "Editorial Assignments", description `manager.sections.form.assignEditors.description` (OMP `manager.series.form.assignEditors.description`). `execute()` saves only users who hold a manager, sub-editor or assistant role in the context. Stage sets from `registry/userGroups.xml`: OJS manager (no `stages`, every stage), editor, sectionEditor, guestEditor `1,3,4,5`, funding `1,3`, productionEditor `4,5`; OMP adds stage 2 and has no Guest editor; OPS manager and sectionEditor `5`, editorialBoardMember none. Group names: OJS "Journal manager", "Journal editor", "Section editor", "Guest editor", "Funding coordinator"; OMP "Press manager", "Press editor", "Series editor"; OPS "Preprint Server manager", "Moderator". A category's window on a preprint server offers nobody (Categories OPS1): categories use the Submission stage, sections the first stage.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-27, three apps (Fields "Editorial Assignments"; Rules 8, 8c), one user per role: the boxes as listed; ticking the first stage for a role not offered (Copyeditor; Editorial Board Member on OPS) brought its user's box, and unticking it took one away. With nobody to offer, heading and sentence alone (OJS, OMP; a server always has a manager). After "Remove Role" the window had no box for the person and "Editors" still named them, also after a reload; a submission arriving then went to the others ticked, and the person was neither assigned nor emailed; an unchanged "Save" took the name out, and with the last one gone the cell read "None".

<a id="fn-td25"></a>
**td25** — `PKPSubmissionHandler`'s submit step assigns through the section's and the categories' sub-editor rows for the submission's own context (*[Submission wizard](U21-submission-wizard.md)*, side effects and OPS10 there). Live-probed 2026-12-27 (Actors row 2; Rules 8, 8a, 8b, 8d; Side effects), on two scratch contexts of each app: each person ticked was a participant in the role of their box, one ticked in two roles twice; one left unticked, and one whose account was disabled, not at all; a submission in a section with nobody ticked, one in no series, and one moved into the section after it had arrived got nobody. Email "You have been assigned as an editor on a submission to {journal}": one to the Section editor (Series editor), one to the person ticked in two roles, none to the Funding coordinator, and on a preprint server none to anybody. The email to the Journal (Press) editor and the Guest editor is by the code: it goes to the manager-level and section-editor roles. A Funding coordinator alone (OJS, OMP): that person and the author the only participants, no email to anyone, nothing in the managers' "Tasks"; the same submission in a section with nobody ticked sent every manager "A new submission needs an editor to be assigned" and the task (`AssignEditors::handle()` stops once anybody was assigned).

<a id="fn-m"></a>
**m** — OMP `controllers/grid/settings/series/form/SeriesForm.php` and `templates/controllers/grid/settings/series/form/seriesForm.tpl`: cover `monograph.coverImage` "Cover Image" (plupload with `mime_types` "jpg,jpeg,png,svg"; `validate()` requires `TemporaryFileManager::getImageExtension()`, which knows gif, jpeg, png, ico and webp but not svg, else `form.invalidImage`, OMP3); current cover `submission.currentCoverImage` "Current Image" with a `deleteCoverImage` link (`common.delete`, confirm `common.confirmDelete`) to `SeriesGridHandler::deleteImage()`; `common.prefix` "Prefix" with `common.prefixAndTitle.tip` "Examples: A, The"; `common.title` "Title" (`FormValidatorLocale`, `manager.setup.form.series.nameRequired`, a key no locale file defines); `common.subtitle` "Subtitle" (`maxlength="255"`); `common.description` "Description"; `manager.series.form.deactivateSeries`, `manager.series.restricted` "Don't allow authors to submit directly to this series."; `catalog.manage.series.issn` "ISSN" with `manager.setup.issnDescription`, `catalog.manage.series.onlineIssn` / `printIssn` (`maxlength="16"`, `FormValidatorISSN` `catalog.manage.series.issn.validation`, equality check `catalog.manage.series.issn.equalValidation`); `catalog.sortBy` "Order of monographs" with `catalog.sortBy.seriesDescription`, options `Repo::submission()->getSortSelectOptions()`, default `getDefaultSortOption()`; categories `grid.category.categories` "Categories" from the press's category collector, in its order, each sub-category labelled "{parent} > {child}" by `SeriesForm::fetch()`, saved with `Repo::section()->addToCategory()` into `series_categories`, which only `SeriesGridHandler` reads back (OMP4); `series.path` "Path" (`maxlength="32"`) with `grid.series.urlWillBe` "The series's URL will be: {$sampleUrl}", `FormValidatorRegExp` `/^[a-zA-Z0-9\/._-]+$/` with `grid.series.pathAlphaNumeric` (OMP2) and a uniqueness check `grid.series.pathExists`; `common.requiredField`. The `featured` value is read but no field posts it, so every save stores it off; nothing reads it. `Section::getLocalizedTitle()` in OMP prefixes `getLocalizedPrefix() . ' '`; `getLocalizedFullTitle()` joins the subtitle with `PKPString::concatTitleFields()` (": ", or a space after "?", "!", "/", "&"). Public series page: OMP `CatalogHandler::series()` (`catalog/series/{path}`), `catalogSeries.tpl`. `CatalogHandler::series()` reads the series with `omp/classes/section/DAO.php::getByPath()`, its books in the order `sortOption` names (publication date, newest first, when none is stored) with `orderByFeatured()` before it, and the template prints `getLocalizedTitle()` (prefix and title) as the `<h1>`, the last step of the trail and the tab title, then the count, the cover, the description, `catalog.manage.series.onlineIssn` and `printIssn`, on the first page a list of new releases, and the books. On screen: note td19.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-27, OMP (Fields "A series' cover", "Order of monographs"; OMP3, OMP11): the picker offers ".jpg,.jpeg,.png,.svg"; PNG and JPG saved; "Cancel" on "Confirm" kept the cover; "OK" removed it before any "Save", on the series' page too, the series window staying open with "Upload File" alone. An SVG and a text file named ".png": nothing saved, no notice, a subtitle typed beside it gone after a reload, the old cover kept; on "Add Series" no series made. A GIF: "File extension error.", nothing uploaded, and "Save" stored the window's other change. A picture chosen alone and left by the back arrow: no question, not kept; with a word typed beside it the question came. The six orders in the list, "Title (A-Z)" on a new series, each other one kept after a reload.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-27, OMP (Rules 10 to 10b; Settings bullet 15): "The K4 Series: K4 Subtitle" in the wizard and on the books' pages, no subtitle on the series' page; "Why Read? An Answer" on a book's page for a title that ends in "?" (by note m the same after "!", "/" and "&"; the wizard was not tried). Heading, last trail step and browser tab "The K4 Series"; "3 Titles" with a fourth book unpublished; cover, description and ISSNs, none on a series without them, the print line alone where only that is set. Each of the six orders saved on screen gave its own order of books; books at positions 1, 2 and 10 stood 1, 10, 2 and 2, 10, 1. A book featured in the series came first, one featured for the whole press did not move; the new release stood above the list on page 1 only. The same page for a visitor, a Reader, an Author, a Series editor and the Press manager. After the path changed, the book's link, the "Series:" link and the "Browse" link followed it, and the old address opened the Catalog. A menu item of the type "Series", made on Settings › Website › "Setup" › "Navigation" and placed in the main menu, opened the page. Control: `catalog/series/x` answers 404 on OJS and OPS.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-27, OMP (Fields "ISSN", "Path", "Subtitle"; OMP2, OMP8): "1234", "03785955" and a wrong last digit refused with "Please enter a valid ISSN.", the same good ISSN twice with the other message, 16 of 17 typed characters kept in each box; 255 of 256 typed characters kept in "Subtitle"; the ISSN link leads to issn.org in a new tab. Paths "new series", "é" and "a?b" refused by notice, an empty one under the box, a taken one as quoted; "k4-series.v2", "a_b/c.D-1" and "history/maps" saved; 32 of 33 characters kept. Two paths that differ in letter case alone were both saved and each opened its own series (PostgreSQL; not tried on MySQL or MariaDB). The help line ended in "Path" while typing, after saving, for a changed path and on "Add Series".

<a id="fn-td17"></a>
**td17** — OMP `CatalogHandler::series()` reads the first part of the address after `catalog/series/` as the path (`$args[0]`) and the second as a page number (`(int) $args[1]`), and redirects to `catalog` when `Repo::section()->getByPath()` finds no series; the book page prints the link through the router, which encodes the "/" (`catalog/series/history%2Fmaps`), and the address is read the same way. Live-probed 2026-10-09 (Rule 10c) on this version (omp `ddc6abf5a9`), four runs on scratch presses, the addresses only: `catalog/series/u17b/deep` opened the page headed "I09 Base", the series whose path is `u17b`; an address whose first part no series has opened the Catalog. Live-probed 2026-12-27 (Rule 10c), OMP: "history/maps", typed, pressed on its book's page, among the "Series:" links and in the "Browse" block, opened "Base Series" (path "history") with its books and no message, without the "New Releases" list its own address shows; "lone/x" the Catalog; "history/2" page 2 of "Base Series". Kept script: `shared/playwright/checks/U17/I09/i09.js` (row L17).

<a id="fn-n"></a>
**n** — New context: OJS `ContextService::afterAddContext()` creates `section.default.title` "Articles", `section.default.abbrev` "ART", `section.default.policy` "Section default policy"; OPS the same with "Preprints", "PRE" and `section.default.path` "preprints"; OMP's `ContextService` creates no series. The seed renames the first section (`scenarios.md`, bootstrap `sections[]`). Live-probed 2026-12-27 (Rule 1), a journal, a press and a preprint server made by `admin` with "Create Journal", "Create Press" and "Create Server": one row "Articles", "No Items", one row "Preprints", with the texts named here.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-27, three apps (Rules 2, 2a, 3; Side effects). OJS, OPS: the new row last before an order was kept and after one, unticked, "None" under "Editors", or the name with a box ticked. OMP: after "Done" a new series landed first, second or a little lower, never last; before an order was kept, last, or in the middle once another series had been edited; an unchanged "Save" of the first row sent it to the end, "OK" on the "Inactive" question moved a row in the same way, and "Kilo, Nova, Omni" read "Nova, Kilo, Pike, Omni" once "Pike" was added. Every field of the window was changed, saved and read back. A renamed section showed its new name on the start form, the dashboard's "Section" filter, the "Section" list of the "Issue" page ("Preprint entry"), "Submissions", the issue's table of contents, the article's page and the section's page; on OMP in the wizard, on "Catalog Entry" and on the series' page.

<a id="fn-o"></a>
**o** — Order: `OrderGridItemsFeature::saveSequence()` calls `setDataElementSequence()`, which saves `seq` per row (`Repo::section()->edit()`); every section list reads `PKP\section\Collector` ordered by `s.seq`. An issue's table of contents orders by `COALESCE(o.seq, s.seq)`, the issue's custom section order first, (`APP\section\DAO::getByIssueId()`).

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-27, three apps (Rules 4 to 4d): "Done" and "Cancel ordering" read on the same page and after a reload, with no notice; the kept order on every list Rule 4c names, inactive series in the Catalog page's "Filters" included. "Archives" does not move with it. With "Second" dragged above "First" and kept, the statistics' "Filters" (OJS, OMP) still read First, Second; on OPS they followed. While ordering: "Order" and "Create Section" ("Add Series") did nothing, the arrows were gone, "OK" on an "Inactive" question put the dragged rows back and "Done" then kept the old order; "Masthead" and back kept the dragged order, and "Done" pressed then stored it; a reload dropped it. The Editor, the Production Editor (OJS, OMP) and the Site Administrator with a manager role made, dragged, ticked, renamed and deleted a row as the manager does.

<a id="fn-p"></a>
**p** — OJS/OPS `SectionGridRow` `deleteSection` in a `RemoteActionConfirmationModal` with `manager.sections.confirmDelete` "Are you sure you want to permanently delete this section?" and title `grid.action.delete` "Delete", buttons "OK"/"Cancel"; OMP `SeriesGridRow` uses `common.confirmDelete`. `SectionGridHandler::deleteSection()`: `Repo::section()->isEmpty()` (any submission of the context whose publications carry the section, drafts included) else error notification `manager.sections.alertDelete`; then the active count excluding the row if active, error `manager.sections.confirmDeactivateSection.error` when below 1. OMP `deleteSeries()` has the emptiness check and no active-count check. `alertDelete`: OJS "Before this section can be deleted, you must move articles submitted to it into other sections.", OPS "…move preprints posted within it into other section.", OMP "Before this series can be deleted, you must move associated submissions with this series to other series." `Repo::section()->delete()` → the section DAO removes its settings and sub-editor rows. On screen: note td10.

<a id="fn-td10"></a>
**td10** — OJS `IssueEntryForm` and the publication's save ask for no issue on this version. Live-probed 2026-12-27, three apps (Rules 7 to 7c; Side effects): "Delete" refused with the app's sentence for a draft, a submitted, a published and a declined submission; an empty section deleted, active or inactive; one made again under the same name with nobody ticked. The "Section" list and "Save" moved an article in no issue, a declined one, a published one without "Unpublish", and another person's draft; the form said "Saved" beside its button, with no notice. With version 1 published in "Iota" and version 2 moved out, "Delete" on "Iota" was refused, and it went once version 1, chosen under "All Versions", was moved as well. The moved item's participants were unchanged after its section was deleted.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-27 (Actors row 4; Rules 11 to 12d; A1, A7, A16), OJS with thirteen accounts, one per role, OPS with five, and a visitor: every section's policy to the editorial roles, a Production Editor without "Permit changes to Settings" and a Site Administrator without a role there included, the open ones alone to the rest. The blocks stood in the order dragged on screen, none for "Bare", which has no policy. The links of "Open" and "Later" as the Author and of "EdOnly" as the manager opened "Make a Submission" with nothing chosen. With one section left open the form had no "Section" choice and no policy, for the Author and the manager, and the draft was filed in that section. In French, signed out and as the Author, the French title and policy, and the English ones where French was missing, here and under the start form's choice. OMP: no block for any of eight roles.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-27 (Rules 13 to 13c; A8), OJS and OPS: the notice for a visitor, Reader, Author, Reviewer, Copyeditor and Editorial Board Member with one editors-only section, alone and beside an inactive one; the invitation and the blocks for the editorial roles. One open section without a policy kept the invitation, though the page then showed no block. "Disable Submissions" ticked on screen: the notice for everyone, the line and its link under every policy a signed-in reader sees, no line for a visitor; unticked, the invitation was back. OMP: both quoted sentences with the only series closed to authors, and "This press is not accepting submissions at this time." for everyone with "Disable Submissions" ticked.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-27 (Actors row 5; Rules 14 to 15; Settings bullet 17; OPS1, OPS5), OPS: five preprints of three sections, one of them inactive, newest posting first although seeded out of order; the one only submitted and the one scheduled absent; headings, trails and page links as quoted; the same for a visitor, Reader, Author, Editorial Board Member, Moderator, manager and `admin`. Page 4 of 3 answered 200 with "Previous 7-6 of 5"; "x" and "0" opened page 1 with "1-2 of 5 Next", whose "Next" leads to `preprints/index/1`. With "Mango", "Apple" and "Zucchini" added on screen the header's links, on "Archives" and at home, stood in the tab's order, and "Zucchini" dragged first on the tab moved first on both. Nothing posted: an empty list of no height under the header. Control: the addresses answer 404 on OJS and OMP, whose home pages have no such header.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-27 (Rules 14a, 15; OPS8), OPS, twelve top-level categories with names of two words, "Archives" and the home page alike: one row at every width. At 1280 px two links left the panel on each side and all could be reached; at 768 px one lay wholly past the left edge and a second was cut; at 390 px three or four lay wholly past it; the last ones were reached by scrolling the page sideways. Three categories fitted at all three widths.

<a id="fn-q"></a>
**q** — OPS `SectionsHandler::section()`: path from the address, page number as the second part (a non-number or "1" answers 404; a page past the end 404), sections of the context matched in `seq` order on `path` with `===` (the first match wins, OPS3), published submissions of that section `ORDERBY_DATE_PUBLISHED` descending, `itemsPerPage` per page; unknown path `NotFoundHttpException`. `templates/frontend/pages/sections.tpl`: `<h1>` the title, `getLocalizedDescription()|strip_unsafe_html`, `preprint_summary.tpl` per preprint, `section.emptySection` "Nothing has been posted in this section yet.", pagination; no breadcrumbs include. No template, navigation item type (`NavigationMenuService` has `NMI_TYPE_ARCHIVES` but no section type) or theme links to `preprints/section` (OPS4).

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-27 (Rules 16 to 16c; Settings bullet 14; OPS3, OPS4), OPS: heading, description with its bold word, preprints newest first, the empty sentence, an inactive section's page; the changed path moved the page, and the old address and another letter case answered 404, as did page "1", "x" and a page past the last; page 2 had the same heading and browser tab as page 1. The path "preprints" on two sections showed the one higher in the order, also when that one was inactive. "a b" opened with the space typed or as `%20`, and so did "été"; "a/b" and "a b/c" answered 404, typed plain and encoded. No link to a section's page on 13 kinds of public page, as visitor, Reader and manager, nor in the sitemap; "Add item" offers no section type, and a "Remote URL" item placed in the main menu opened one.

<a id="fn-td22"></a>
**td22** — Live-probed 2026-12-27 (Rules 14d, 16a; OPS7), OPS, 13 preprints posted on one day at 3 a page: each of three runs showed 12 different ones, one of them twice and one never, on "Archives" and on the section's page. Controls: 13 preprints on 13 days showed once each, and so did the 13 on one page of 25.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-27, OJS and OPS (Settings bullets 8, 11, 12; A3, OPS2). "Will not be included in the indexing…" ticked, beside a control: the item on the issue page, the home page and "Archives", found by the search, in the harvested records and its own set and in the site map, with the same head data; the export file had `meta_indexed="0"` for the section (OJS) and no section element (OPS). "Identify items…" filled: the words were the third type of the section's records (OJS); a new journal's first section and an imported one gave "Peer-reviewed Article" until one unchanged "Save"; a section with "Zymurgy Digest" exported and imported into another journal gave "Peer-reviewed Article" there, the file holding no such words; every record of a server read the same two types. Neither the words nor an abbreviation stood on any public page, the dashboard or the start form. Each section is a set "{context}:{abbreviation}" named by its title.

<a id="fn-td23"></a>
**td23** — Live-probed 2026-12-27, three apps, one account per role (Actors preamble, rows 1 and 3; Settings bullet 2). The tab opened for the manager, the Editor and the Production Editor, and for the Site Administrator with a manager role there; without one the administrator got it on a journal and "The current role does not have access to this operation." on a press and a preprint server. The same page met every other role, and a Production Editor whose role had "Permit changes to Settings" unticked; a visitor got Login. The editors-only section was offered to the administrator, the manager-level roles, the Section Editor (Series editor, Moderator) and the Guest Editor alone, the inactive one to nobody; a held draft in the editors-only section stopped at "Section Closed" for every role not offered it.

<a id="fn-td24"></a>
**td24** — Live-probed 2026-12-27, OJS (Actors row 6; Rules 17 to 17d; A4, A5, A10): records for `admin`, also without a role in the journal, the manager, the Editor and a Production Editor refused the Settings pages; the ten other roles and another journal's manager refused, a visitor told "You are not authorized to access the requested resource.". Five sections in the dragged order with the total, inactive and editors-only ones marked; on 102 sections 30 by default, 1, 99 and 100 as asked, 100 for 101 and 150, all 102 for -1, none with the total for 0 and "abc". `searchPhrase` and `typeIds`: 500 for each of the three roles. Unknown number, another journal's section, "abc" and the site's address: as Rule 17c. OMP and OPS: "The requested URL was not recognized." for every role and a visitor. None of the pages opened in any run asked for the address.

<a id="fn-s"></a>
**s** — Seeding for the scenarios. Every scenario runs on its own scratch
context (two in scenario 6) from `POST scenarios/context` (`docs/process/scenarios.md`), with
throwaway `users[]` (password: the username twice, `docs/process/users.md`):
`manager` (the Journal Manager, Press Manager or Preprint Server Manager)
everywhere, an `author` where a scenario names an Author or an article,
and a signed-out visitor in a second browser context; the seeded
journal's sections, series and sub-editor assignments
(`docs/process/seed-facts.md`, "Generated from the seed") are never
touched. A journal's or server's sections come from `sections[]`
(`abbrev`, `title`, `policy`; OPS also `path`), the first entry renaming
the default section; that first entry keeps the app's "Section default
policy" when it names no `policy`. The scenarios set "Inactive", the
editor-only box, "Section archive Description" and "Review Form" on
screen; the one "Editorial Assignments" tick a given holds is the
user's `sections` (sub-editor assignments by abbreviation; `series`, by
path, on a press). "Inactive" and the editor-only box also have keys,
`isInactive` and `editorRestricted` on an entry of `sections[]` or
`series[]`; the scenarios press the boxes because the press is what they
check. A scratch press seeded without `series[]` has no series, and scenario 7 adds them on
screen through "Add Series". Articles come from `POST
scenarios/submission` by the `author`, with `section` (abbreviation),
`submitted: true` and no `issue`. Scenario 1: no `sections[]` (the
journal keeps "Articles", "ART", "Section default policy"; the server
"Preprints", path "preprints"); a `sectionEditor` "Sam Section"
(Moderator on OPS); on OJS an `editor` "Eve Editor", a `productionEditor`
"Pia Production", an `externalReviewer` "Rex Reviewer", `reviewForms: [{title: 'Structured Review', elements:
[{question: 'Comments', type: 'textarea'}]}]` and "Tidal Patterns" in
`ART` taken to Review by `decisions: ['sendExternalReview']`. Scenario 2:
`ART` "Articles", `REV` "Reviews", `ESS` "Essays" (OPS paths `articles`,
`reviews`, `essays`), each with its policy. Scenario 3: `ART` and `REV`
with their policies, "Tidal Patterns" in `REV`; on OJS an
`externalReviewer` "Rex Reviewer", the same `reviewForms[]` as scenario 1
and "Ocean Currents" in `ART` taken to Review by `decisions:
['sendExternalReview']`. Scenario 4: `ART`, `REV`
and `ESS`, a `sectionEditor` "Sam Section" with `sections: ['ESS']`,
"Tidal Patterns" in `REV`; no issue is needed, since the "Issue"
page saves without one (Rule 7c); "Harbour Notes" in `REV` with
`published: true` (a journal without an issue gets a published one for
it), its version 2 made on screen before the scenario starts, "Create New
Version" and "Yes" in its workflow. Scenario 5: `context` with
`supportedLocales` and `supportedFormLocales` `['en', 'fr_CA']`; `ART` and
`REV` with their policies, `ART`'s `title` and `policy` locale maps with
the French texts, and `NOTE` "Notes" with no policy.
Scenario 6 {OPS}: `PRE` "Preprints" (path `preprints`) and `REV` "Reviews" (path `reviews`); `categories:
[{path: 'social-sciences', title: 'Social Sciences'}, {path:
'applied-science', title: 'Applied Science', children: [{path:
'computer-science', title: 'Computer Science'}]}]`, which stand on the tab
in the list's order; the three preprints in
`PRE` with `published: true` and `datePublished` `2024-03-01`,
`2024-03-02` and `2024-03-03`; the second server with `itemsPerPage: 2`
and `PRE` "Preprints" (path `preprints`), its three preprints ("Delta
Study", "Epsilon Study", "Zeta Study") seeded the same way on the same
three dates; page n of a section's page is `preprints/section/{path}/{n}`
(note q). Scenario 7 {OMP}: no series and no
`categories[]`; the visitor and the `author` read About › "Submissions"
while "The Monographs" is the press's only series. Scenario 8: `ART` and
`REV` "Reviews" with `wordCount: 10` (a press: `series[]` with the path
`reviews`); `sectionEditor`s "Sam Section" and "Rita Retired" with
`sections: ['REV']` (`series: ['reviews']`), Rita Retired also an
`author`, so that the first role can be ended; {OJS OMP} a `funding` "Flo
Funding", whose box the manager ticks on screen, since `sections` ticks
editor roles only; after that Rita Retired's Section Editor role is ended
on their "Edit" page of Users & Roles with "Remove Role"; "Kelp Notes" in
`REV` with `submitted: false`; the file the wizard asks for is uploaded on
the way. The email read in the mail catcher is "You have been assigned as
an editor on a submission to {journal}" (note td25). Scenario 9 {OMP}:
`series: [{path: 'monographs', title: 'Monographs'}, {path: 'why-read',
title: 'Why Read?'}]`, the four books with `series`, `published: true` and
`datePublished` (`2024-03-01` to `2024-03-03` for the first three); the
PNG is the suite's `profile-image-400.png`, the GIF any small one. In
scenarios 1 to 7 and 9 the mail catcher is not read: nothing is emailed
(Side effects).
Every other entry of a preprint server's `sections[]` carries
`wordCount: 0`: with none stored, "Title & Abstract" does not open
(Settings bullet 4, note td20).

<a id="fn-f-a1"></a>
**f-a1** — The link is `url page="submission" sectionId={id}` (fn e). No part of the start page reads a `sectionId` parameter: `PKPSubmissionHandler` builds `StartSubmission` from the sections alone and OJS/OPS `StartSubmission` sets the radio's `value` to `''`. Walked on this version by the report. Driven again 2026-12-27: note td11.
Issue report: [pkp-e2e#478](https://github.com/pkp/e2e/issues/478) ([docs/issues/U17-A1-section-link-chooses-no-section.md](../../../../docs/issues/U17-A1-section-link-chooses-no-section.md)).

<a id="fn-f-a2"></a>
**f-a2** — `SectionForm::execute()` saves `(int) wordCount`; OJS and OPS `Submission\Repository::validateSubmit()` test `if ($section->getAbstractWordCount())` (true for a negative number) and refuse a language whose abstract has more words than the limit; `Publication\Repository` refuses every abstract that is not empty in the same way, with `publication.wordCountLong`. Live-probed 2026-12-27: note td3.

<a id="fn-f-a3"></a>
**f-a3** — fn k: `meta_indexed` has no reader outside the native import/export filters, and OPS's native export writes none. Live-probed 2026-12-27: note td16.

<a id="fn-f-a4"></a>
**f-a4** — fn g. `PKP\section\Collector` defines `filterByContextIds`, `filterByTitles`, `filterByAbbrevs`, `excludeEditorOnly`, `excludeInactive`, `withPublished`, `limit`, `offset`; calling an undefined method throws, and `APIHandler` turns the error into a 500 carrying its message. Carried from `docs/tracking/UNASSIGNED.md` (dead-code note 3). Live-probed 2026-12-27, OJS: `GET …/api/v1/sections?searchPhrase=…` answered 500 `Call to undefined method PKP\section\Collector::searchPhrase()`, also with an empty phrase, and `?typeIds=…` 500 `…::filterByTypeIds()`, with one type and with two; note td24.

<a id="fn-f-a5"></a>
**f-a5** — fn g, with its probe of 2026-10-15; `docs/tracking/UNASSIGNED.md` dead-code note 5 (the mount gap). Live-probed 2026-12-27: note td24.

<a id="fn-f-a6"></a>
**f-a6** — fn i and m: `manager.setup.form.section.nameRequired` and `manager.setup.form.series.nameRequired` are defined in no `.po` file of the three apps or `lib/pkp`; the client-side required check does not trim, the server's `FormValidatorLocale` does, and its message goes to the page's notice, not to the field. Walked on this version by the report. Driven again 2026-12-27: note td2. On French screens the notice ends in "(anglais)".
Issue report: [pkp-e2e#480](https://github.com/pkp/e2e/issues/480) ([docs/issues/U17-A6-section-or-component-name-of-spaces-raw-code.md](../../../../docs/issues/U17-A6-section-or-component-name-of-spaces-raw-code.md)).

<a id="fn-f-a7"></a>
**f-a7** — The start page leaves inactive sections out for everyone (`excludeInactive()`, fn d); the "Submissions" page shows them to the editorial roles (`excludeEditorOnly(!$canSubmitAll)`, fn e) with the same signed-in line under each. Walked on this version by the report. Driven again 2026-12-27: note td11. With one other section left, "Solo", the draft begun from the inactive section's link was filed in "Solo".
Issue report: [pkp-e2e#481](https://github.com/pkp/e2e/issues/481) ([docs/issues/U17-A7-A8-section-links-offer-closed-submissions.md](../../../../docs/issues/U17-A7-A8-section-links-offer-closed-submissions.md)).

<a id="fn-f-a8"></a>
**f-a8** — The per-section line prints for any signed-in reader (`{if $isUserLoggedIn}`, fn e), whatever the journal's `disableSubmissions`; the notice comes from the core template on that setting. The start form's message is the Submission wizard's A3. Walked on this version by the report. Driven again 2026-12-27: note td12. The same for the Author and the manager, the link under an inactive section's policy included.
Issue report: [pkp-e2e#481](https://github.com/pkp/e2e/issues/481) ([docs/issues/U17-A7-A8-section-links-offer-closed-submissions.md](../../../../docs/issues/U17-A7-A8-section-links-offer-closed-submissions.md)).

<a id="fn-f-a10"></a>
**f-a10** — fn g. A word as the id misses the route's `whereNumber('sectionId')`; `APIHandler` maps only a `NotFoundHttpException` to 404 `api.404.endpointNotFound`, and this route miss arrives as another exception, so it answers 500 with the exception's message. At the site's address `getRequest()->getContext()` is null and `getMany()` calls `getId()` on it. Both walked on this version by the reports. Live-probed 2026-12-27, OJS, as `admin` at the site's address: `submissions`, `_submissions`, `users`, `stats/publications` and `stats/users` answered 401 "No journal was found that matched your request."; `issues`, `emailTemplates`, `institutions` and `mailables` 401 "You cannot call this operation without a context (press, journal, conference, etc)."; `dois` 401 "You are not authorized to access the requested resource."; one section by its number 400 "The section you requested does not belong to this context."; `sections` 500, as "abc" on a journal did.
Issue report for the site's address: [pkp-e2e#479](https://github.com/pkp/e2e/issues/479) ([docs/issues/U17-A10-sections-interface-site-address-server-error.md](../../../../docs/issues/U17-A10-sections-interface-site-address-server-error.md)).
Issue report for the word as id, joined to the API-wide unknown-route fault: [pkp-e2e#373](https://github.com/pkp/e2e/issues/373) ([docs/issues/U09-A18-picture-over-request-limit-server-error.md](../../../../docs/issues/U09-A18-picture-over-request-limit-server-error.md)).

<a id="fn-f-a11"></a>
**f-a11** — fn j: OJS `SectionForm::fetch()` offers the journal's active forms only (`ReviewFormDAO::getActiveByAssocId()`), so the window of a section whose stored form is inactive posts `reviewFormId` empty, or not at all when the select is not rendered, and `SectionForm::execute()` stores what was posted (`setReviewFormId(null)`); `ReviewerForm::initData()` preselects the section's stored form, which Add Reviewer's own list of active forms leaves out while the form is inactive. Live-probed 2026-10-09 (Fields "Review Form"; Settings bullet 6) on this version (ojs `c6e2c3a879`), two runs on scratch journals as the journal's manager, one journal with two active forms and one with a single form: after the form was deactivated the section's window read "None / Free Form Review" (in the second journal it had no "Review Form" field), an unchanged "Save" answered "Your changes have been saved.", and with the form active again the window and Add Reviewer stayed on "None / Free Form Review", while a section never saved in between read its form in both places. Driven again 2026-12-27: note td26. Kept script: `shared/playwright/checks/U17/I09/i09.js` (row L37).
Issue report: [pkp-e2e#951](https://github.com/pkp/e2e/issues/951) ([docs/issues/U17-A11-section-save-drops-inactive-review-form.md](../../../../docs/issues/U17-A11-section-save-drops-inactive-review-form.md)).

<a id="fn-f-a12"></a>
**f-a12** — fn i and m: OJS and OPS `SectionForm::execute()` call `setTitle()` on the section `Repo::section()->get()` returns, null once the section is deleted; OMP `SeriesForm::readInputData()` calls `getPath()` on it first. Walked on this version by the report. Driven again 2026-12-27, three apps: `POST …/grid/settings/sections/section-grid/update-section` (OMP `…/grid/settings/series/series-grid/update-series`) answered 500; "Save" greyed out, the spinner, no message; "Cancel", the back arrow and Escape each closed the window without a question; no row after a reload. Kept script: `shared/playwright/checks/U17/I03C/i03c.js` (`PART=gonesection`, `PART=gone`).
Issue report: [pkp-e2e#1081](https://github.com/pkp/e2e/issues/1081) ([docs/issues/U17-A12-section-window-save-after-delete-hangs.md](../../../../docs/issues/U17-A12-section-window-save-after-delete-hangs.md)).

<a id="fn-f-a13"></a>
**f-a13** — Live-probed 2026-12-27, three apps, two runs each (Rule 4b): a row dragged, "OK" on an "Inactive" question, the rows back in the order last kept with "Done" still there, and that order after "Done" and after a reload; the box was saved. The rows come from `OrderGridItemsFeature` (note o); note td8.

<a id="fn-f-a14"></a>
**f-a14** — OJS `StatsHandler::addSectionFilters()` hands the page a list keyed by section id, which the browser sorts by number; OMP's `addSectionFilters()` does the same with the series collection, and OPS's hands over a plain list (`SubmissionsListPanel::getSectionFilters()`, `array_values()`). Live-probed 2026-12-27, three apps (Rule 4d): "Second" dragged above "First" and kept; both statistics pages read First, Second on OJS and OMP, and Second, First on OPS; note td8.

<a id="fn-f-a15"></a>
**f-a15** — `PKPSectionForm::fetch()` lists the users of each role from a collector that leaves out disabled accounts, and `execute()` deletes the section's rows and inserts only the boxes sent (note c). Live-probed 2026-12-27, three apps (Rule 8d): box and name gone while the account was disabled; both back, ticked, once it was enabled with no "Save" meanwhile; unticked after one.

<a id="fn-f-a16"></a>
**f-a16** — OJS and OPS `StartSubmission` add the policy blocks beside the section choice (note e), which a form with one section does not have. Live-probed 2026-12-27, OJS and OPS (Rule 11): no policy on the form for the Author and for the manager; control, with several sections, the block under the choice once "Open" was picked; note td11.

<a id="fn-f-omp1"></a>
**f-omp1** — fn h, k, m, n, p: OMP's form, grid handler and `ContextService`; OMP's `submissions.tpl` override (fn e). Live-probed 2026-12-27: both series of a press made inactive, then deleted; "Submissions" the same with no series, with all inactive and with all deleted; a book in no series with no "Series" on its page; notes td9, td11, td12.

<a id="fn-f-omp2"></a>
**f-omp2** — fn m. Walked on this version by the report. Driven again 2026-12-27: note td6.
Issue report: [pkp-e2e#483](https://github.com/pkp/e2e/issues/483) ([docs/issues/U17-OMP2-path-message-only-letters-and-numbers.md](../../../../docs/issues/U17-OMP2-path-message-only-letters-and-numbers.md)).

<a id="fn-f-omp3"></a>
**f-omp3** — fn m: the picker allows SVG, `validate()` refuses it with `form.invalidImage`, and the save's answer (`{"status":false,"content":""}`) carries no message for the window to show. Walked on this version by the report. Driven again 2026-12-27: note td5. The text file named ".png" fails the same check.
Issue report: [pkp-e2e#484](https://github.com/pkp/e2e/issues/484) ([docs/issues/U17-OMP3-series-svg-cover-dropped-silently.md](../../../../docs/issues/U17-OMP3-series-svg-cover-dropped-silently.md)).

<a id="fn-f-omp4"></a>
**f-omp4** — fn m: `series_categories` is written by `SeriesForm::execute()` and read by `SeriesGridHandler::initialize()` and `SeriesForm::initData()` only. Live-probed 2026-12-27: a category ticked on a series that holds a published book, the background jobs run: the table's "Categories" cell alone changed; the category's page, the Catalog, the series' page, the book's page and its "Catalog Entry" read as before. Control: the category put on the book itself showed on both.

<a id="fn-f-omp6"></a>
**f-omp6** — OMP's `SeriesForm` sets no place in the order for a new series, where the section form puts a new section last (fn i); the list is read by `seq`, so series sharing a value come back in whatever order the database returns (the test installs run PostgreSQL). `SeriesForm::execute()` stores no place, so a new series shares place 0 with the first row. Live-probed 2026-12-27: notes td7 and td8; before an order was kept the "Series:" links read Three, One, Two against One, Two, Three in the table.

<a id="fn-f-omp8"></a>
**f-omp8** — OMP `seriesForm.tpl` builds the help from a sample address, `{url … page="catalog" op="series" path="Path"}`, passed to `grid.series.urlWillBe`; the typed or saved path never reaches it. Walked on this version by the report. Driven again 2026-12-27: note td6.
Issue report: [pkp-e2e#487](https://github.com/pkp/e2e/issues/487) ([docs/issues/U17-OMP8-series-path-help-never-shows-path.md](../../../../docs/issues/U17-OMP8-series-path-help-never-shows-path.md)).

<a id="fn-f-omp10"></a>
**f-omp10** — fn m: OMP `SeriesForm::validate()` accepts the file on `getimagesize()`, which reads only the picture's header; `SeriesForm::execute()` then stores the series' other fields (`Repo::section()->edit()`), deletes the old cover's two files (`ContextFileManager::deleteByPath()`), and fails where it builds the thumbnail, before the new files are written and before `setImage()`, so the stored cover record still names the deleted files. Live-probed 2026-10-09 (Fields "Cover Image") on this version (omp `ddc6abf5a9`), two runs on scratch presses as the press's manager, with a 2×3 PNG of 73 bytes whose IDAT checksum has its last byte flipped: "Save" answered 500 with an empty body, the window stayed open with "Save" greyed out and a spinner, "Cancel" closed it; after a reload the subtitle typed in the same save was stored, and a series that had a sound cover showed a picture of no width in the window and on its public page; a sound PNG saved afterwards brought the cover back. The server logged `imagecopyresampled(): Argument #2 ($src_image) must be of type GdImage, false given`, or, where assertions run, `assert($image)`. Driven again 2026-12-27, with a flipped checksum and with a PNG cut short: `POST …/grid/settings/series/series-grid/update-series` answered 500 with the same log line; "Delete" and "OK" on the broken picture cleared it; a JPG cut short was saved. In "Add Series" the series was stored without a cover, not in the table after "Cancel", refused as a taken path on a second try, and in the table after a reload. Kept scripts: `shared/playwright/checks/U17/I09/i09.js` (row L18), `shared/playwright/checks/U17/I03C/i03c.js` (`PART=broken`).
Issue report: [pkp-e2e#952](https://github.com/pkp/e2e/issues/952) ([docs/issues/U17-OMP10-series-damaged-cover-save-hangs.md](../../../../docs/issues/U17-OMP10-series-damaged-cover-save-hangs.md)).

<a id="fn-f-omp11"></a>
**f-omp11** — fn m: the cover's "Delete" posts to OMP `SeriesGridHandler::deleteImage()`. It answers `manager.categories.form.removeCoverImageOnDifferentContextNowAllowed` when the series no longer exists or belongs to another press, and `manager.categories.form.removeCoverImageFileNotFound` when the series has no cover or when `ContextFileManager::deleteByPath()` returns false for either file; that last check runs after `setImage([])` and `Repo::section()->edit()`, so the record is already cleared when it refuses. The legacy `Handler.handleJson()` shows a refused answer's `content` with `alert()`. The two keys, shared with the category window, have English texts in `lib/pkp/locale/en/manager.po`; French (Canada) has neither, and a French screen shows the English ones. The cover's "Delete" came with pkp/pkp-lib#6002. Walked on this version by the report. Driven again 2026-12-27: note td5. In all three cases "OK" and "Cancel" on "Confirm" were greyed out and Escape closed it, the series window still showing the picture.
Issue report: [pkp-e2e#1082](https://github.com/pkp/e2e/issues/1082) ([docs/issues/U17-OMP11-series-cover-delete-raw-code.md](../../../../docs/issues/U17-OMP11-series-cover-delete-raw-code.md)).

<a id="fn-f-ops1"></a>
**f-ops1** — fn f. Walked on this version by the report. Driven again 2026-12-27: note td13. The seeded server is not empty once other suites have posted to it.
Issue report: [pkp-e2e#488](https://github.com/pkp/e2e/issues/488) ([docs/issues/U17-OPS1-archives-empty-server-says-nothing.md](../../../../docs/issues/U17-OPS1-archives-empty-server-says-nothing.md)). The team's copy is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-ops2"></a>
**f-ops2** — OPS `locale/en/manager.po` `manager.sections.identifyTypeExamples` "(For example etc.)". OPS `Dc11SchemaPreprintAdapter::extractMetadataFromDataObject()` writes the fixed types `info:eu-repo/semantics/preprint` and `info:eu-repo/semantics/draft` and reads nothing from the section; nothing else in OPS or its lib/pkp reads `identifyType`. Walked 2026-10-02 on this version, default test dataset (Settings bullet 11): "Working Paper" typed in the box of "Preprints" saved and showed again on reopening, and all 17 records of `{server}/oai?verb=ListRecords&metadataPrefix=oai_dc` kept only those two `dc:type` values; the same on OJS's "Articles" added `<dc:type>Working Paper</dc:type>` to its records. Driven again 2026-12-27: note td16. The sections address answers 404 on a preprint server (note td24). Kept script: `shared/playwright/checks/issues/section-type-box-no-examples-no-effect/walk.js`.
Issue report: [pkp-e2e#489](https://github.com/pkp/e2e/issues/489) ([docs/issues/U17-OPS2-section-type-box-no-examples-no-effect.md](../../../../docs/issues/U17-OPS2-section-type-box-no-examples-no-effect.md)).

<a id="fn-f-ops3"></a>
**f-ops3** — fn i and q. Live-probed 2026-12-27: note td14.

<a id="fn-f-ops4"></a>
**f-ops4** — fn q. Live-probed 2026-12-27: note td14. The trail of a preprint's page names its section as plain text.

<a id="fn-f-ops5"></a>
**f-ops5** — fn f: `PreprintsHandler::index()` has no past-the-end check, where `SectionsHandler::section()` answers 404 (fn q). Walked on this version by the report. Driven again 2026-12-27: note td13. With "Items per page" raised from 3 to 25, page 2 of 13 preprints read "Previous 26-25 of 13".
Issue report: [pkp-e2e#490](https://github.com/pkp/e2e/issues/490) ([docs/issues/U17-OPS5-archives-page-past-last-not-404.md](../../../../docs/issues/U17-OPS5-archives-page-past-last-not-404.md)).

<a id="fn-f-ops7"></a>
**f-ops7** — fn f and q: `PreprintsHandler::index()` and `SectionsHandler::section()` order by `ORDERBY_DATE_PUBLISHED` (`po.date_published`, a date with no time) with no second key, and each page is its own `LIMIT`/`OFFSET` query, so the database may order tied rows differently on each page. Walked 2026-10-04 on PostgreSQL on this version (ops `38b61882d3`), signed out, on the default test dataset with 272 preprints posted on one day: "Archives" paged with "Next" to the last of 11 pages showed 268 different preprints, submission 11 on five pages. A section's page was seen repeating and missing preprints on this version by the probe of *[Appearance & theming](U10-appearance-and-theming.md)*. Walked again 2026-12-27 at the commits above: 272 preprints over 11 pages, 268 different, submission 5 on five pages; and note td22. Kept scripts: `shared/playwright/checks/issues/export-list-repeats-submissions-across-pages/walk.js` (mode `reader`), `lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K4/k4.js`.
Issue report: [pkp-e2e#919](https://github.com/pkp/e2e/issues/919) ([docs/issues/U63-A24-export-list-repeats-submissions-across-pages.md](../../../../docs/issues/U63-A24-export-list-repeats-submissions-across-pages.md)).

<a id="fn-f-ops8"></a>
**f-ops8** — Note f: `archiveHeader.less` sets no `flex-wrap`. Live-probed 2026-12-27: note td21, at 1280, 768 and 390 px.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Sections tab: the table, "Create Section", row "Edit" and "Delete", the "Inactive" box, "Order" {OJS OPS} | Settings › Journal (Server) › "Sections" | AFFM-003, 004, 005, 006, 007 · GRID-079 (OJS) · GRID-106 (OPS) |
| Series tab: "Add Series", row "Edit" (cover "Delete" inside), "Delete", the "Inactive" box, "Order" {OMP} | Settings › Press › "Series" | AFFM-008, 009, 010, 011, 012 · GRID-096 |
| Setup grid base (cover upload) | the series window's uploader | GRID-049 (owned by [Submission intake configuration](U58-submission-intake-configuration.md), cited) |
| Section / series data (window fields and their stored values) | the section and series windows | SET-023 · SET-033 (OJS) · SET-038 (OMP) · SET-044 (OPS) |
| Per-section policies on the "Submissions" page {OJS OPS} | About › "Submissions" | AFFR-037 |
| "Archives" page {OPS} | main menu "Archives" (`preprints`) | ROUTE-081 · AFFR-079 |
| Archive header: search box (*Search*) and top-level category links {OPS} | "Archives" and the server home page | AFFR-078 · AFFR-027 (archive-header portion) |
| A section's page {OPS} | `preprints/section/{path}` | ROUTE-082 · AFFR-080 |
| Sections programming interface {OJS} | `{journal}/api/v1/sections` | API-034 |
| Legacy start-submission section-policy block (not placed here) | — | AFFW-076 (parked in `docs/tracking/UNASSIGNED.md`) |

## Reference — code anchors

- Grids: `ojs/controllers/grid/settings/sections/{SectionGridHandler,SectionGridRow,SectionGridCellProvider}.php` · the OPS forks of the same three · `omp/controllers/grid/settings/series/{SeriesGridHandler,SeriesGridRow,SeriesGridCellProvider}.php` · `lib/pkp/controllers/grid/settings/SetupGridHandler.php` · `lib/pkp/classes/controllers/grid/feature/{OrderGridItemsFeature,OrderItemsFeature}.php` · `lib/pkp/templates/controllers/grid/common/cell/selectStatusCell.tpl`
- Forms: `lib/pkp/controllers/grid/settings/sections/form/PKPSectionForm.php` · `ojs|ops/controllers/grid/settings/sections/form/SectionForm.php` · `omp/controllers/grid/settings/series/form/SeriesForm.php` · `ojs|ops/templates/controllers/grid/settings/sections/form/sectionForm.tpl` · `omp/templates/controllers/grid/settings/series/form/seriesForm.tpl`
- Model: `lib/pkp/classes/section/{PKPSection,Repository,Collector,DAO}.php` · `ojs|omp|ops/classes/section/{Section,DAO}.php` · `omp/classes/section/Repository.php` · `lib/pkp/schemas/section.json` · `ojs|omp|ops/schemas/section.json` · `ojs|ops/classes/services/ContextService.php::afterAddContext()`
- Settings page: `ojs|omp|ops/templates/management/context.tpl` · `lib/pkp/pages/management/ManagementHandler.php` · `lib/pkp/classes/security/authorization/CanAccessSettingsPolicy.php`
- Reader: `lib/pkp/pages/about/AboutContextHandler.php::submissions()` · `ojs|ops/templates/frontend/pages/submissions.tpl` · `omp/templates/frontend/pages/submissions.tpl` · `lib/pkp/templates/frontend/pages/submissions.tpl` · `ops/pages/preprints/{index,PreprintsHandler,SectionsHandler}.php` · `ops/templates/frontend/pages/{preprints,sections,indexServer}.tpl` · `ops/templates/frontend/components/archiveHeader.tpl` · `ops/plugins/themes/default/styles/components/archiveHeader.less` · `omp/pages/catalog/CatalogHandler.php::series()` · `omp/templates/frontend/pages/catalogSeries.tpl` · `ops/classes/security/authorization/OpsServerMustPublishPolicy.php`
- Interface: `lib/pkp/api/v1/sections/SectionController.php` · `ojs/api/v1/sections/index.php`
- Consumers of section settings: `ojs|ops/classes/submission/Repository.php::validateSubmit()` · `ojs|ops/classes/publication/Repository.php` (the word limit at a save) · `ops/api/v1/submissions/SubmissionController.php` ("Title & Abstract") · `ojs|ops/classes/components/forms/submission/{StartSubmission,ReconfigureSubmission}.php` · `lib/pkp/pages/submission/PKPSubmissionHandler.php` · `omp/pages/submission/SubmissionHandler.php::getSubmitSeries()` · `omp/classes/components/forms/submission/ForTheEditors.php` · `ojs|ops/classes/components/forms/publication/IssueEntryForm.php` · `omp/classes/components/forms/publication/CatalogEntryForm.php` · `lib/pkp/controllers/grid/users/reviewer/form/ReviewerForm.php::initData()` · `ojs/pages/issue/IssueHandler.php` · `ojs/classes/section/DAO.php::getByIssueId()` · `ojs/plugins/generic/pflPlugin/PflPlugin.php` · `ojs|omp|ops/pages/stats/StatsHandler.php::addSectionFilters()` · `lib/pkp/classes/observers/listeners/AssignEditors.php` · `ojs|ops/classes/oai/*/OAIDAO.php` · `lib/pkp/classes/components/forms/dashboard/PKPSubmissionFilters.php::addSectionFields()` · `omp/classes/components/forms/dashboard/SubmissionFilters.php` (no series field)
- Locale: `locale/en/{locale,manager,submission,default,author}.po` in each app (OJS and OPS override the section strings; OMP the series strings), `lib/pkp/locale/en/{manager,common,grid,submission}.po`
