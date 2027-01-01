---
name: jats-and-body-text
status: verified
---

# JATS & Body Text {OJS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal keeps one production copy of each article version beside its
galleys: its JATS XML, the structured XML that indexes and archives read.
The **"JATS XML"** page, in the workflow's "Publication" group, shows it.
The journal generates the XML from the version's metadata, and anyone who
may edit the publication (see Actors) may put a file of their own in its
place. The page serves the editorial staff alone: the article's page has no
link to the XML (Rule 6). <sup>a</sup> <sup>t1</sup>

The workflow has no "Body Text" page and no other editor for the article's
full text, and no file list offers "Send to Text Editor".
<sup>b</sup> <sup>t2</sup>

OMP and OPS do not install this feature: a press's and a preprint
server's publication pages list no "JATS XML", and neither app ships the
"JATS Template Plugin". <sup>b</sup> <sup>t2</sup>

## Actors & permissions

Who sees the page at all is *Workflow screen & stage access*: "JATS XML"
is listed for every editorial role that sees the submission's publication
pages, on any stage, and never in the author's view
([→ the Publication pages](U24-workflow-screen-and-stage-access.md#publication-tabs)). <sup>n</sup>

**May edit the publication** below is the one edit gate of
[Publication metadata](U40-publication-metadata.md#edit-gate): the Site
Administrator, Journal Manager, Editor and Production Editor; and an
assigned Section Editor, Guest Editor or assistant role only when their
assignment carries the metadata-edit permission ("Permit submission
metadata edit.", on by default for Section Editor, off for Guest Editor
and every assistant role). A manager or administrator assigned to the
submission in one of those other roles counts by that assignment. An
Editor or Section Editor who is also the article's Author may no longer
edit any version once one is scheduled or published. <sup>c</sup>
<sup>t4</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Read the "JATS XML" page and press "Download"** (Rules 1, 7) | • Everyone who opens the page, for the generated XML<br>• For an uploaded file: everyone with Production access. A role without it (a Funding Coordinator on a submission in Review) is offered "Download", and pressing it saves a file "download-file.json" holding a refusal message instead of the XML ⚠ [A11](#a11) <sup>c</sup> <sup>t3</sup> |
| **"Upload" and "Delete"** a JATS file (Rules 3–5) | • Whoever may edit the publication, while the version is not published (Rule 8)<br>• Everyone else, and everyone on a published version: neither button is offered <sup>c</sup> <sup>t4</sup> |
| **Turn the "JATS Template Plugin" on or off** | • Journal Manager, Editor, Production Editor and Site Administrator: on Settings › Website › "Plugins", the plugin row's box (*Plugins management*; Settings bullet 1). Ticking it shows "The plugin "JATS Template Plugin" has been enabled."; unticking asks "Are you sure you want to disable this plugin?" with "OK" and "Cancel", then shows "The plugin "JATS Template Plugin" has been disabled."<br>• A Section Editor or Layout Editor who opens Settings › Website reads "The current role does not have access to this operation." <sup>t5</sup> |

## Fields & validation

**The "JATS XML" page** (Publication › "JATS XML", headed "Publication:
JATS XML"). It shows the version chosen in "All Versions". The page's box
is headed "JATS XML"; its buttons sit on the heading's right. "Upload" and
"Delete" never show together: the first is there while the XML is the
generated one, the second while it is an uploaded file. <sup>a</sup>
<sup>t1</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Upload" | — | Only while no file is uploaded and the version is not published. Opens the browser's file picker, which offers any file, whatever its type, and lets several be chosen (Rule 4b). A text file, or a PDF made of plain text alone, is taken [A10](#a10); an image, a Word file or an ordinary PDF breaks the page [A13](#a13) (Rule 3) <sup>t6</sup> |
| "Delete" | — | Only while an uploaded file is shown and the version is not published (Rule 5) |
| "Download" | — | Always, unless the XML could not be produced (Rule 7) |
| The XML itself | — | Read-only, shown with coloured markup below the buttons |
| The line under the XML | — | "This JATS file is generated automatically by the submission metadata" for the generated XML. For an uploaded file, "Last Modification at {date} by {username}": {date} is the upload time as YYYY-MM-DD HH:MM:SS by the server's clock, not the browser's, and {username} is the uploader's username. A copied file's line is Rule 9 <sup>t6</sup> |

Nothing on the page is required, and the page has no "Save".

## Rules & state

<a id="generated"></a>
1. **Generated until a file is uploaded.** A version with no uploaded file
   shows XML generated from the version as it is at that moment, and the
   line "This JATS file is generated automatically by the submission
   metadata". Every opening generates it anew, so a metadata change made
   on another publication page shows the next time the page opens.
   Choosing another version in "All Versions" shows that version's XML.
   <sup>d</sup> <sup>t1</sup>
2. **What the generated XML carries.** <sup>e</sup> <sup>t7</sup>
   - The journal: its name in each language, its abbreviations, publisher,
     country, ISSNs and web address. The publisher's place is there when
     "Publisher Location" is filled in the settings of the "Citation Style
     Language" plugin
     ([Article landing page](U13-article-landing-page-and-reading.md#how-to-cite))
     and that plugin is on.
   - The article: its submission number, section, title and subtitle with
     their translations (2f), keywords, page numbers (2b), the date it was
     submitted, its publication date (2c), copyright, license (2d), and the
     address of its page.
   - Each contributor: the name, with the preferred public name where one
     is given, email, ORCID iD, affiliations with their ROR identifiers,
     homepage and biography (2e). The primary contact is marked as the
     corresponding contributor.
   - The full text of a galley (2a), and at the end a reference list when
     the version has references (see
     [References](U42-citations-and-references.md)). Each reference's
     text is carried as written; a web address or DOI in it stays plain
     text.
   - A link to each file in "Production Ready Files" (Settings bullet 1).

   Formatting given to a title with the editor's buttons (bold, italic,
   underline, superscript, subscript) is carried as markup; a typed tag
   stays text: `<i>species names</i>` shows as
   `&lt;i&gt;species names&lt;/i&gt;`. The XML does not carry the abstract,
   the DOI, the issue's title, volume and number, the version's number, or
   the contributors' CRediT roles. <sup>e</sup> <sup>t7</sup>
   - 2a. **The full-text part.** The XML's body (`<body>`) is taken from
     the article's HTML galley. It comes from the galleys of the article's
     current version, not the version whose page is open
     ⚠ [A6](#a6), and the galley's paragraphs arrive as one paragraph with
     their markup shown as text ⚠ [A7](#a7). With no HTML galley the text
     is taken from a PDF galley, where the server's configuration names a
     PDF reader (a new install names none), else from another galley the
     server can read, such as a plain-text (`.txt`) or XML file; a Markdown
     file (`.md`) gives nothing. With none of these the body is there and
     empty. <sup>f</sup> <sup>t8</sup>
   - 2b. **Page numbers.** The XML gives the first page, the last page and
     the page count (`<fpage>`, `<lpage>` and `<page-count>`) when "Pages"
     on the version's "Issue" page holds one page or one range typed with
     a hyphen: "99", "99-120", "99 - 120" or "pp. 99-120". A range typed
     with an en dash, "99–120", gives none ⚠ [A29](#a29); several ranges
     ("1-5, 8-10"), a number such as "e12", or an empty box give none
     either. <sup>g</sup> <sup>t9</sup>
   - 2c. **The publication date.** It is the version's "Date Published",
     which a version usually gets when it is published. Without one, it
     depends on the issue the version is assigned to: <sup>h</sup>
     <sup>t10</sup>
     - a published issue: the XML should give the issue's date; instead it
       gives 1 January 1970, and nothing on the page says so. A version
       made with "Create New Version" from a published article reads so
       until it is published itself;
     - an unpublished issue that has a "Date Published" of its own, typed
       in its "Issue Data" or left from before "Unpublish Issue": 1 January
       1970 too;
     - an unpublished issue without one, or no issue: no publication date.
   - 2d. **The license.** The XML gives the license's address and, for a
     Creative Commons license, a sentence naming it. The sentence should
     read as text; instead it is the code of the license's badge, its HTML
     tags and image address shown as text. <sup>h</sup> <sup>t11</sup>
   - 2e. **Contributors' details.** Three things come out wrong, though
     the "Contributors" page has them right: <sup>h</sup> <sup>t12</sup>
     - an accented letter in a biography is garbled: "Müller" reads
       "MÃ¼ller";
     - when two contributors have the same affiliation, only the first is
       linked to it, so the second reads as having none ⚠ [A31](#a31);
     - the homepage of a contributor without an affiliation is tied to the
       affiliation of the contributor before them, or to an empty one when
       they come first. The address itself is right.
   - 2f. **The title and the interface language.** The title and subtitle
     should be those of the article's own language, whatever language the
     page is read in. Instead, read with the interface in a language they
     are translated into, the XML gives that translation as the article's
     own title and subtitle, and the original ones nowhere ⚠ [A32](#a32).
     <sup>h</sup> <sup>t7</sup>
3. **"Upload".** Choosing a file uploads it at once. The file's content
   replaces the XML, the line under it becomes "Last Modification at
   {date} by {username}", and "Delete" takes the place of "Upload". No
   message confirms it. Each upload also leaves a warning in the server's
   log, which nothing on screen shows ⚠ [A20](#a20). The file is not
   checked to be XML ⚠ [A10](#a10). A file that is not UTF-8 text, such as
   an image, a Word file or an ordinary PDF, is the exception: the page
   keeps its loading sign, yet the file is stored, and the page then fails
   on every opening until the file is deleted ⚠ [A13](#a13).
   <sup>i</sup> <sup>t6</sup>
   - 3a. **A file dragged onto the page.** Dragging a file from the
     computer over the open page shows a drop area that reads "Drop files
     here to upload". With the page scrolled to its top, the area covers
     the whole workflow below its header. It should cover the same part of
     the screen when the page is scrolled down; instead it moves up with
     the page, and at the end of a long XML none of it shows
     ⚠ [A33](#a33). Dropping the file in the area uploads it as "Upload"
     does; dropped on the header, or below the area on a scrolled page, it
     uploads nothing. The drop area shows whatever buttons the page offers.
     A drop by someone who may not edit the publication, or while the
     version already has an uploaded file, is refused and stores nothing.
     <sup>i</sup> <sup>t13</sup>
   - 3b. **A refused upload shows no reason.** The page says nothing and
     keeps its loading sign until it is opened again; choosing another
     entry of the side menu and then "JATS XML" is enough. The
     exception is a page showing a file that was uploaded since the page
     was opened: with no loading sign, it goes on showing that file, its
     line and "Delete". A file larger
     than the server's upload limit should be refused with a message that
     says so; instead the request fails on the server, the page keeps its
     loading sign in the same way, and nothing is stored. <sup>i</sup>
     <sup>t13</sup> <sup>t6</sup>
4. **One file, and no replacing.** A version holds at most one JATS file.
   To change it, "Delete" the file and "Upload" the new one. An upload from
   a page opened before someone else uploaded a file is refused (Rule 3b),
   and the earlier file stays. <sup>i</sup> <sup>t14</sup>
   - 4a. **A second upload in one visit.** After "Upload", "Delete" and
     another "Upload", all in one visit, the page should show the new
     file; instead it shows the first one again, with its line, though the
     new file is the one stored. "Download" then saves a file
     "download-file.json" holding a refusal message, neither of the two
     files. Opening the page again shows the new file, and "Download" saves
     it. <sup>i</sup> <sup>t14</sup>
   - 4b. **Several files at once.** Of two files chosen in the file picker
     or dropped together, the one that reaches the server first is stored.
     The other is not, and nothing says so. When the stored file is the
     first of the two in the selection, the page shows it with its line.
     When it is the second, as with a long first file and a short second
     one, the page should show it too; instead it keeps its loading sign
     until it is opened again, and then shows the stored file.
     <sup>i</sup> <sup>t6</sup> <sup>t13</sup> <sup>t20</sup>
5. **"Delete".** It opens "Confirm deleting JATS XML": "You are about to
   remove the existing JATS XML File from this publication. Are you
   sure?", with "Delete JATS File" and "Cancel". "Cancel" closes it and
   keeps the file. "Delete JATS File" removes the file, and the page
   returns to the generated XML of Rule 1. <sup>i</sup> <sup>t15</sup>
6. **Where the XML goes.** What this page shows stays there. The
   article's page lists no "JATS XML" link, before or after publication,
   and "JATS XML" offers no box to publish it. An uploaded file is not
   given to harvesters either: with the "JATS Metadata Format" plugin on, OAI-PMH
   hands out the article's JATS galley, else a JATS file in "Production
   Ready Files", else a generated document, never the file uploaded here
   ([→ OAI-PMH](U19-oai-pmh.md), its Rule 22). To give readers the XML, an
   editor adds it as a galley ([Galleys](U46-galleys.md)). <sup>j</sup>
   <sup>t16</sup>
7. **"Download".** For the generated XML it saves
   "jats-{n}-{date}-{time}.xml" ({n} the version's internal number, after
   "/version/" in its "Preview" address
   ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
   its Rule 11); date YYYYMMDD and time HHMMSS, by the browser's clock). An
   uploaded file is saved under its own name, each space as a plus sign
   ⚠ *[Submission files](U36-submission-files.md#a31)* A31. When the XML
   cannot be produced, "An error occured when trying to create the default
   JATS content. Please make sure that the JatsTemplate plugin is
   installed." stands in its place, with no "Download".
   <sup>k</sup> <sup>t15</sup>
8. **A published version is locked.** Its page offers "Download" alone,
   to every role: no "Upload" and no "Delete". Unpublishing the version
   brings them back. A scheduled version is not locked, except for an
   Editor or Section Editor who is also the article's Author (Actors). The
   lock covers the buttons only: a file dropped on a published version's
   page (Rule 3a) by someone who may edit the publication should be
   refused; instead it is stored as the version's JATS file, and the page then
   offers no "Delete" for it. <sup>c</sup> <sup>t4</sup> <sup>t13</sup>
9. **A new version.** "Create New Version"
   ([Publish, schedule & versions](U49-publish-schedule-and-versions.md))
   copies an uploaded JATS file into the new version. The copy is a file of
   its own: deleting it leaves the earlier version's file as it was. Its
   line names the time the new version was created and the username of the
   person who uploaded the original. A version without an uploaded file
   gives a new version whose XML is generated. <sup>l</sup> <sup>t17</sup>

## Side effects

- Each "Upload" and each "Delete JATS File" adds a line to the
  submission's "Activity Log" › "History", naming the file
  ([Submission activity log & notes](U38-submission-activity-log-and-notes.md),
  its Rule 6). So does the copy "Create New Version" makes: its line
  carries the name of the person who created the version, while the "JATS
  XML" page names the one who uploaded the original (Rule 9).
  <sup>l</sup> <sup>t18</sup>
- No email is sent and no notification is created by anything on the
  page. <sup>l</sup> <sup>t18</sup>

## Settings that modify behavior

1. **"JATS Template Plugin"** — Settings › Website › "Plugins", its row
   in the installed plugins list. Default: on, on every new journal.
   <sup>m</sup> <sup>t5</sup>
   - On: with the "JATS Metadata Format" plugin also on, OAI-PMH hands
     out a generated document for an article with neither a JATS galley
     nor a JATS file in "Production Ready Files"
     ([OAI-PMH](U19-oai-pmh.md), its Rules 21 and 22). The links the
     generated XML gives to the files in "Production Ready Files" (Rule 2)
     download the file for a Journal Manager, Editor, Production Editor or
     Subscription Manager of the journal, signed in or by API key, and
     answer "404 Not Found" for anyone else. <sup>m</sup> <sup>t19</sup>
   - Off: OAI-PMH refuses the JATS format for such an article, and the
     links answer "404 Not Found" for everyone. The "JATS XML" page keeps
     generating the XML (Rule 1): turning the plugin off does not stop it.
     <sup>m</sup> <sup>t19</sup>
2. **"Permit submission metadata edit."** — Settings › Users & Roles ›
   Roles, a role's "Edit" window, and the per-assignment "Permissions" box
   of *Stage participants*. Defaults as in the Actors preamble.
   <sup>c</sup> <sup>t4</sup>
   - On: a participant in the role may "Upload" and "Delete" (Actors).
     <sup>c</sup> <sup>t4</sup> The gate is the one of
     [Publication metadata](U40-publication-metadata.md#edit-gate). <sup>n</sup>
   - Off: the page offers them "Download" alone. <sup>c</sup>
     <sup>t4</sup>
   - Changing the role's box and pressing "OK" also sets it on every
     existing assignment of that role, overriding a box set for one
     person. <sup>c</sup> <sup>t4</sup>
     See [Stage participants](U35-stage-participants.md), its Settings. <sup>n</sup>
3. **"Publisher Location"** — Settings › Website › "Plugins", the
   "Settings" of the "Citation Style Language" row
   ([Article landing page](U13-article-landing-page-and-reading.md#how-to-cite)).
   Default: empty.
   - Filled in, with that plugin on: the generated XML gives it as the
     publisher's place (Rule 2). <sup>e</sup> <sup>t7</sup>
   - Empty, or the plugin off: the XML gives the publisher's country and
     web address alone, where the journal has them. <sup>e</sup>
     <sup>t7</sup>

## Cross-feature interactions

- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#publication-tabs)*:
  which roles and stages see "JATS XML", and that the author's view does
  not list it.
- *[Publication metadata](U40-publication-metadata.md#edit-gate)*: the
  edit gate that decides who may change anything here, and the metadata
  the generated XML is made from (Rules 1, 2).
- *[References](U42-citations-and-references.md)*: the references in the
  generated XML's reference list (Rule 2).
- *[Galleys](U46-galleys.md)*: the galley whose text becomes the generated
  XML's body (Rule 2a), and the way to give readers an XML file (Rule 6).
- *[Production stage](U33-production-stage.md)*: "Production Ready Files",
  which the generated XML links to (Rule 2).
- *[Submission files](U36-submission-files.md#row-menu)*: the file rows'
  actions, none of which sends a file to this page.
- *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*:
  publishing and unpublishing (Rule 8), "Create New Version" (Rule 9) and
  "Pages" on the "Issue" page (Rule 2b).
- *[Submission activity log & notes](U38-submission-activity-log-and-notes.md)*:
  the "History" lines of Side effects.
- *[OAI-PMH](U19-oai-pmh.md)*: the JATS format harvesters read, made with
  the same generator (Rule 6; Settings bullet 1).
- *Plugins management*: the plugin's switch (Settings bullet 1).

## Canonical scenarios

Scenarios 2 to 6, 10 and 13 run on the seeded journal with ready accounts,
scenarios 1, 7, 8, 11, 12 and 14 on a scratch journal with throwaway
accounts, and scenario 9 on the seeded press and on a scratch preprint
server with throwaway accounts. The accounts, passwords, mail catcher's
address and tooling recipe are in the footnote. <sup>v</sup>

1. **The generated JATS XML, an upload and a delete**

   Given: Journal Manager, on a scratch journal that has no issue, with a
   scratch article in Production by the Author Ada Alder, titled "JATS
   scenario article", with the abstract "An abstract about the sea.", the
   keyword "tides", the two references "Alpha, A. (2020). First reference."
   and "Beta, B. (2021). Second reference." and nothing in "Pages", and
   with an HTML galley whose text begins "A small HTML file", and no JATS
   file uploaded.

   - **The generated XML**: open the article's workflow and note the
     Tasks bell's number, then side menu "Publication" › "JATS XML": the
     page is headed "Publication: JATS XML", its box "JATS XML" offers
     "Upload" and "Download" on the heading's right and no "Delete", and
     the XML shows below them, with the line "This JATS file is generated
     automatically by the submission metadata" under it (Fields; Rule 1).
   - **What the XML carries**: it holds the journal's name, the section
     "Articles", "JATS scenario article", the keyword "tides", the
     contributor's names "Ada" and "Alder" with their email, and at the end
     a reference list with both references (Rule 2).
   - **What it leaves out**: "An abstract about the sea." is nowhere in
     it, and with the article in no issue it gives the date the article was
     submitted and no publication date (Rules 2, 2c).
   - **The HTML galley's text**: the XML holds a body part (the
     `<body>` element) with the galley's text, "A small HTML file…"
     ⚠ [A7](#a7) (Rule 2a).
   - **"Pages" empty**: the XML holds no first page (`<fpage>`), last page
     (`<lpage>`) or page count (`<page-count>`) (Rule 2b).
   - **A metadata change, with formatting**: choose "Title & Abstract" in
     the side menu and replace the "Title" with
     `Revised JATS article with lined, raised and lowered words and <i>species names</i>`,
     its tag typed as text. With the box's "Formatting" button give "lined"
     Underline, "raised" Superscript and "lowered" Subscript, and press
     "Save". Choose "JATS XML" again: the XML holds "Revised JATS article",
     with "lined", "raised" and "lowered" each in its own markup, and the
     tag as text, `&lt;i&gt;species names&lt;/i&gt;` (Rules 1, 2).
   - **A preferred public name**: choose "Contributors", press "Edit" in
     Ada Alder's row, type "A. C. Alder" in "Preferred Public Name", choose
     "Iceland" in "Country" and press "Save". Choose "JATS XML" again: the
     XML gives the contributor "A. C. Alder" beside "Ada" and "Alder"
     (Rule 2).
   - **The page numbers**: choose "Issue", type "99-120", with a hyphen,
     in "Pages" and press "Save"; choose "JATS XML" again: the XML holds
     the first page 99 (`<fpage>`), the last page 120 (`<lpage>`) and the
     page count 22 (`<page-count>`) (Rule 2b).
   - **A reference with a DOI**: choose "References", type "Gamma, C.
     (2022). Third reference. https://doi.org/10.1234/x." on a new last
     line of its box and press "Save" (see
     *[References](U42-citations-and-references.md)*, scenario 1); choose
     "JATS XML" again: the XML's reference list holds that reference third,
     as typed, its address plain text like the rest (Rule 2).
   - **"Download" of the generated XML**: press "Download": it saves
     "jats-{n}-{date}-{time}.xml", {date} YYYYMMDD and {time} HHMMSS by the
     browser's clock, {n} the number after "/version/" in the address of the
     "Preview" beside "Schedule For Publication" (Rule 7).
   - **"Upload"**: press "Upload" and choose the JATS file "article.xml",
     whose title reads "A JATS fixture article": the XML shown is the
     file's, with that title, the line reads "Last Modification at {date}
     by {username}", {date} the upload time as YYYY-MM-DD HH:MM:SS by the
     server's clock and {username} the Journal Manager's username, and
     "Delete" stands in the place of "Upload"; no message confirms it
     (Rule 3; Fields, the line under the XML).
   - **The uploaded file's "Download"**: press "Download": the browser
     saves "article.xml" (Rule 7).
   - **"Delete", then "Cancel"**: press "Delete": a window "Confirm
     deleting JATS XML" reads "You are about to remove the existing JATS
     XML File from this publication. Are you sure?", with "Delete JATS
     File" and "Cancel". Press "Cancel": the window closes and the page
     still shows "A JATS fixture article" (Rule 5).
   - **"Delete JATS File"**: press "Delete" again, then "Delete JATS
     File": the page shows the generated XML again, with "Revised JATS
     article" and the line "This JATS file is generated automatically by
     the submission metadata", and "Upload" stands in the place of
     "Delete" (Rules 1, 5).
   - **The History**: press "Activity Log" in the workflow header:
     "History" holds lines naming "article.xml" and the Journal Manager,
     for the upload and for the delete (Side effects).
   - **No email, no notice**: the mail catcher holds no email to the
     scratch journal's accounts from any of these actions, and the Tasks
     bell's number is unchanged (Side effects).
   - **Control**: press "Download" on "JATS XML" again: it saves a
     "jats-{n}-{date}-{time}.xml", not "article.xml" (Rules 5, 7).
     <sup>v</sup>

2. **No "Body Text" page, and no Word file sent to one**

   Given: Journal Manager, on the seeded journal, with a scratch article
   in Production whose "Submission Files" list holds the Word file
   "article.docx".

   - **The "Publication" group**: open the article's workflow: the side
     menu's "Publication" group lists no "Body Text" (Purpose).
   - **The Word file's row**: choose "Submission" in the side menu; on the
     "article.docx" row of "Submission Files" press "More Actions": the
     menu has no "Send to Text Editor" (Purpose).
   - **Control**: the same group lists "JATS XML", and the same menu offers
     "Edit", "More Information" and "Delete" (Purpose;
     [→ a file row's menu](U36-submission-files.md#row-menu)). <sup>v</sup>

3. **Roles that may not edit the publication**

   Given: a Layout Editor, a Funding Coordinator and the Journal Manager,
   on the seeded journal: the Layout Editor assigned at the install
   default, without the metadata-edit permission, to a scratch article
   in Production whose version has the uploaded JATS file "article.xml",
   and with that permission ("Permit submission metadata edit." ticked for
   this assignment) to a second one like it; and the Funding Coordinator
   assigned to a third scratch article, in Review, that has the uploaded
   "article.xml" too.

   - **The Layout Editor without the permission**: open the first article,
     then side menu "Publication" › "JATS XML": the page shows the uploaded
     XML with "Download" alone, no "Upload" and no "Delete". Press
     "Download": the browser saves "article.xml" (Actors rows 1, 2;
     Settings bullet 2).
   - **The Layout Editor with the permission**: open the second article's
     "JATS XML" the same way: "Delete" is offered beside "Download"
     (Actors row 2; Settings bullet 2).
   - **The Funding Coordinator in Review**: open the article in Review,
     then side menu "Publication" › "JATS XML": the page shows the uploaded
     XML with "Download" alone, no "Upload" and no "Delete"; leave
     "Download" unpressed ⚠ [A11](#a11) (Actors rows 1, 2).
   - **Control**: the Journal Manager's "JATS XML" page of the first
     article offers "Delete" beside "Download" (Actors row 2). <sup>v</sup>

4. **No "JATS XML" link on a published article's page**

   Given: Journal Manager and a signed-out visitor, on the seeded journal,
   with two published scratch articles: the first has a PDF galley "PDF"
   and the uploaded JATS file "article.xml", the second has the same file
   as a galley labelled "XML" and none uploaded.

   - **The article's page**: the visitor opens the first article's page on
     the journal's public site: it lists "PDF" and no "JATS XML" (Rule 6).
   - **No box to publish it**: the Journal Manager opens the first
     article's workflow, then side menu "Publication" › "JATS XML": the
     page shows the uploaded XML and offers no "Make available with
     publication" and no other box to tick (Rule 6).
   - **Control**: the visitor opens the second article's page: it lists
     "XML", the galley an editor adds to give readers the file (Rule 6).
     <sup>v</sup>

5. **No "JATS XML" link on the preview of an unpublished article**

   Given: Journal Manager, on the seeded journal, with a scratch article
   in Production, not published, that has a PDF galley "PDF" and the
   uploaded JATS file "article.xml".

   - **"Preview"**: open the article's workflow and press "Preview" in its
     header: the article's page opens under "This is a preview and has not
     been published." ([→ the preview](U13-article-landing-page-and-reading.md),
     its Rule 4) and lists no "JATS XML" (Rule 6).
   - **Control**: the same page lists "PDF", and the article's "JATS XML"
     page in the workflow shows the uploaded file, "A JATS fixture article"
     (Rules 3, 6). <sup>v</sup>

6. **A new version keeps the JATS file**

   Given: Journal Manager, on the seeded journal, with a published
   scratch article whose version has the JATS file "article.xml", whose
   title reads "A JATS fixture article", uploaded by the Site
   Administrator.

   - **The published version's page**: open the article's workflow,
     then side menu "Publication" › "JATS XML": it shows "A JATS fixture
     article" with "Download" alone and the line "Last Modification at
     {date} by {username}", {username} the Site Administrator's; note the
     line (Fields; Rule 8).
   - **"Create New Version"**: press "Create New Version", then "Yes" (see
     *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*,
     scenario 4): version 2 opens. Choose "JATS XML" in the side menu: it
     shows "A JATS fixture article" with "Delete" and "Download", and the
     line "Last Modification at {date} by {username}", {date} the moment
     the version was created and {username} still the Site Administrator's
     (Rule 9).
   - **The copy in the History**: press "Activity Log" in the workflow
     header: "History" holds a new line naming "article.xml", under the
     Journal Manager's name, not the Site Administrator's (Side effects).
     Close the window.
   - **The copy is a file of its own**: on version 2's "JATS XML" press
     "Delete", then "Delete JATS File": the page shows the generated XML
     and the line "This JATS file is generated automatically by the
     submission metadata" (Rules 1, 5, 9).
   - **Control**: choose version 1 in "All Versions": "JATS XML" still
     shows "A JATS fixture article" and the line noted above (Rules 1, 9).
     <sup>v</sup>

7. **"JATS Template Plugin" off and on**

   Given: Journal Manager, a Production Editor, a Layout Editor and a
   signed-out visitor, on a scratch journal whose "JATS Metadata Format"
   and "JATS Template Plugin" plugins are both on, with one published
   scratch article: it has no galley and nothing uploaded on "JATS XML",
   and its "Production Ready Files" hold the JATS file "article.xml", whose
   body reads "The body text of the JATS fixture, one paragraph."
   ({journal address} is the address of the journal's home page.)

   - **The link to a production ready file**: the Journal Manager opens the
     article's workflow, then side menu "Publication" › "JATS XML": the
     generated XML holds a link to that file, an address with
     "jatsTemplate/download" in it. Copy it, with each `&amp;` changed to
     `&`, and open it: the browser saves "article.xml". The visitor opens
     the same address: "404 Not Found" (Rule 2; Settings bullet 1).
   - **The file handed to harvesters**: the visitor opens
     {journal address}/oai?verb=ListRecords&metadataPrefix=jats: the
     article's record holds "The body text of the JATS fixture, one
     paragraph." (Rule 6).
   - **The Layout Editor turned away**: open
     {journal address}/management/settings/website, the address of
     Settings › Website: it reads "The current role does not have access to
     this operation." (Actors row 3).
   - **The Production Editor switches it off**: open Settings › Website ›
     "Plugins" and untick the box of the "JATS Template Plugin" row: "Are
     you sure you want to disable this plugin?" shows with "OK" and
     "Cancel"; press "OK": "The plugin "JATS Template Plugin" has been
     disabled." shows (Actors row 3).
   - **The "JATS XML" page, plugin off**: the Journal Manager opens the
     page again: it still shows the generated XML, the line "This JATS file
     is generated automatically by the submission metadata" and "Download"
     (Settings bullet 1; Rule 1).
   - **The link, plugin off**: the Journal Manager opens the copied
     address: "404 Not Found" (Settings bullet 1).
   - **Harvesters, plugin off**: the visitor reloads the list: the record
     still holds "The body text of the JATS fixture, one paragraph."
     (Rule 6; Settings bullet 1).
   - **Control**: the Production Editor ticks the row's box again: "The
     plugin "JATS Template Plugin" has been enabled." shows, and the
     Journal Manager's copied address saves "article.xml" again (Actors
     row 3; Settings bullet 1). <sup>v</sup>

8. **No "JATS XML" link for a signed-in Reader either**

   Given: a Reader, signed out, on a scratch journal with "Users must be
   registered and log in to view open access content." ticked, with a
   published scratch article that has a PDF galley "PDF" and the uploaded
   JATS file "article.xml".

   - **Signed out**: open the article's page on the journal's public site:
     it lists no "JATS XML" (Rule 6).
   - **Signed in**: sign in as the Reader and open the article's page
     again: it still lists no "JATS XML" (Rule 6).
   - **Control**: the page lists "PDF" both times ([Article landing
     page](U13-article-landing-page-and-reading.md), its Rule 10).
     <sup>v</sup>

9. **No "JATS XML" and no "Body Text"** {OMP OPS}

   Given: Press Manager, on the seeded press, with a published scratch
   monograph; and Preprint Server Manager, on a scratch preprint server,
   with a posted scratch preprint in a section whose "Word Count" has been
   saved ([Publication metadata](U40-publication-metadata.md), its Rule 5).

   - **The publication pages**: open its workflow: the side menu's
     "Publication" group ("Preprint" on a preprint server) lists no "JATS
     XML" and no "Body Text" (Purpose).
   - **The public page**: open the book's page (the preprint's page) on
     the public site: it carries no "JATS XML" link (Purpose).
   - **The plugins**: open Settings › Website › "Plugins": the installed
     plugins list has no "JATS Template Plugin" (Purpose).
   - **Control**: the same group lists "Title & Abstract" (see
     *[Workflow screen & stage
     access](U24-workflow-screen-and-stage-access.md#publication-tabs)*),
     the public page shows the monograph's (preprint's) title, and the
     plugins list has "PDF.JS PDF Viewer" ("PDF.js PDF Viewer" on a press).
     <sup>v</sup>

10. **No "Export": the XML's full text comes from a galley's file**

    Given: Journal Manager, on the seeded journal, on an install whose
    configuration names no PDF reader, with five scratch articles in
    Production, none with a JATS file uploaded: one with no galley, and one
    each with a single galley made from a PDF file, from the Markdown file
    "notes.md", from a text file reading "This is a plain-text file, not an
    image." and from the JATS file "article.xml", whose body reads "The
    body text of the JATS fixture, one paragraph."

    - **No galley**: open the first article's workflow, then side menu
      "Publication" › "JATS XML": the page's only buttons are "Upload" and
      "Download", with no "Export"; the XML's body part (`<body>`) is there
      and empty (Fields; Rule 2a).
    - **A PDF galley, and a Markdown one**: open the "JATS XML" page of
      each of these two articles: the body part is empty again (Rule 2a).
    - **An XML galley**: open that article's "JATS XML": the body part
      holds "The body text of the JATS fixture, one paragraph." (Rule 2a).
    - **Control**: open the "JATS XML" page of the article with the text
      file: the body part holds "This is a plain-text file, not an image."
      (Rule 2a). <sup>v</sup>

11. **No "Citation style": references as written, and the publisher's place**

    Given: Journal Manager, on a scratch journal whose publisher is
    "Kestrel Press" and whose country is Iceland, with the Citation Style
    Language plugin on and its settings as they come, with a scratch
    article in Production that lists the two references "Alpha, A. (2020).
    First reference." and "Beta, B. (2021). Second reference."

    - **No style to choose**: open the article's workflow, then side menu
      "Publication" › "JATS XML": the page has no "Citation style" and
      no other choice of how references are written (Fields), and the XML's
      reference list holds both references as written (Rule 2).
    - **"Publisher Location" empty**: the XML gives the publisher's name,
      "Kestrel Press", and country, and no place (Settings bullet 3).
    - **"Publisher Location" filled in**: open Settings › Website ›
      "Plugins", press the "Citation Style Language" row's "Settings", type
      "Reykjavík" in "Publisher Location" and press "OK"
      ([→ its window](U13-article-landing-page-and-reading.md#how-to-cite)).
      Open the article's "JATS XML" again: the XML gives "Reykjavík" as the
      publisher's place, beside the country (Rule 2; Settings bullet 3).
    - **Control**: the reference list still holds both references as
      written (Rule 2). <sup>v</sup>

12. **One XML for an article in two languages**

    Given: Journal Manager, reading the screens in English, on a scratch
    journal in English and French (Canada), named "Journal of Tides" and,
    in French, "Revue des marées", with a scratch article in English, in
    Production, whose title is "Tides of the north" and subtitle "A field
    study", with the French translations "Marées du nord" and "Une étude de
    terrain".

    - **No language to choose**: open the article's workflow, then side
      menu "Publication" › "JATS XML": the page shows one XML, with
      "Upload" and "Download" and no choice of a language (Fields).
    - **Both languages in the XML**: it gives "Tides of the north" and "A
      field study" as the article's title and subtitle ⚠ [A32](#a32), with
      "Marées du nord" and "Une étude de terrain" as their French
      translation (Rules 2, 2f).
    - **Control**: it names the journal in both languages too, "Journal of
      Tides" and "Revue des marées" (Rule 2). <sup>v</sup>

13. **A file dropped on the page, and a second file refused**

    Given: Journal Manager, and a Layout Editor assigned at the install
    default, without the metadata-edit permission, on the seeded journal,
    with three scratch articles in Production, none with a JATS file
    uploaded, the Layout Editor assigned to the first; and, on the
    computer, two JATS files: "article.xml", whose title reads "A JATS
    fixture article", and "second.xml", whose title reads "A second JATS
    article".

    - **The Layout Editor's drop**: open the first article's workflow, then
      side menu "Publication" › "JATS XML", drag "article.xml" from the
      computer over the page and drop it there: the page says nothing and
      keeps its loading sign. Choose "Title & Abstract" in the side menu,
      then "JATS XML" again: the page shows the generated XML, with "This
      JATS file is generated automatically by the submission metadata"
      under it (Rules 3a, 3b).
    - **The drop area**: the Journal Manager opens the same page and, with
      it scrolled to its top ⚠ [A33](#a33), drags "article.xml" over it,
      without letting go: an area reading "Drop files here to upload"
      covers the whole workflow below its header (Rule 3a).
    - **Dropped on the header**: let go over the workflow's header, the
      strip at the top with the article's title: nothing is uploaded, and
      the page still shows the generated XML (Rule 3a).
    - **Dropped on the page**: drag "article.xml" over the page again and
      drop it in the area: the XML becomes the file's, "A JATS fixture
      article", the line reads "Last Modification at {date} by {username}",
      {username} the Journal Manager's, and "Delete" takes the place of
      "Upload". Note the line (Rules 3, 3a).
    - **A second file over the first**: choose "Title & Abstract", then
      "JATS XML" again, and drop "second.xml" on the page: it says nothing
      and keeps its loading sign. Choose "Title & Abstract", then "JATS
      XML" again: it still shows "A JATS fixture article" and the line
      noted (Rules 3a, 3b, 4).
    - **"Upload" on a page opened earlier**: open the second article's "JATS
      XML" page in two browser windows; both offer "Upload". In the first
      window press "Upload" and choose "article.xml": the file shows. In
      the second press "Upload" and choose "second.xml": the page says
      nothing and keeps its loading sign. There choose "Title & Abstract",
      then "JATS XML" again: it shows "A JATS fixture article" (Rules 3b,
      4).
    - **Two files dropped together**: on the third article's "JATS XML" page
      drop "article.xml" and "second.xml" together, "article.xml" the first
      in the selection and the first to reach the server: the page shows
      "A JATS fixture article" with its line, and says nothing of the other.
      Open the page again: the same. (A loading sign that stays means that
      "second.xml" reached the server first, which is Rule 4b's fault.)
    - **Control**: on the third article press "Delete", then "Delete JATS
      File", and open the page again; now drop "second.xml" alone: it shows
      "A second JATS article": the file refused twice is taken where no
      other is stored (Rules 3a, 4, 5). <sup>v</sup>

14. **A published version is locked**

    Given: Journal Manager, and an Editor who is also the Author of two of
    the articles below and is assigned to them as Editor, on a scratch
    journal with a published issue and an unpublished one; with three
    scratch articles, none with a JATS file uploaded: one published in the
    published issue, whose "Date Published" is 2025-03-15; one of the
    Editor's own scheduled in the unpublished issue; and one of the
    Editor's own in Production, neither scheduled nor published.

    - **The published version**: the Journal Manager opens the published
      article's workflow, then side menu "Publication" › "JATS XML": the
      page offers "Download" alone, no "Upload" and no "Delete" (Rule 8).
    - **Its publication date**: the XML gives 15 March 2025 as the
      publication date (Rule 2c).
    - **"Unpublish"**: press "Unpublish" and confirm (see *[Publish,
      schedule & versions](U49-publish-schedule-and-versions.md)*, scenario
      3), then choose "JATS XML" again: "Upload" is offered beside
      "Download" (Rule 8).
    - **A scheduled version**: the Journal Manager opens the scheduled
      article's "JATS XML": "Upload" and "Download" are offered (Rule 8).
    - **The Editor who is also the Author**: the Editor opens the same
      page: it offers "Download" alone (Actors preamble; Rule 8).
    - **Control**: the Editor opens the "JATS XML" page of their article
      that is neither scheduled nor published: "Upload" and "Download" are
      offered (Actors row 2). <sup>v</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - "Pages" holding several ranges ("1-5, 8-10") or a number such as
    "e12", which leaves the XML without page numbers (Rule 2b)
- **Nothing new to test**:
  - an assigned Section Editor, and the Editor, Production Editor and
    Site Administrator, offered what the Journal Manager of scenarios 1
    and 14 is (Actors row 2)
  - a Guest Editor, the other assistant roles and a Section Editor without
    the metadata-edit permission, and a manager or administrator assigned
    in one of those roles, offered what the Layout Editor of scenario 3 is
    (Actors preamble and rows 1, 2)
  - a Section Editor who is also the article's Author, and a new version
    not yet published of such an Editor's published article: the "Download"
    alone that scenario 14's Editor reads on the scheduled one (Actors
    preamble; Rule 8)
  - the Journal Manager, Editor and Site Administrator turning the "JATS
    Template Plugin" on and off, and a Section Editor turned away: what
    scenario 7's Production Editor and Layout Editor meet (Actors row 3)
  - the production ready file's link opened by an Editor, a Production
    Editor or a Subscription Manager, or by API key, and refused to the
    other roles: the file and the "404 Not Found" that scenario 7's Journal
    Manager and visitor get (Settings bullet 1)
  - the other items Rule 2 lists (the journal's abbreviations, ISSNs and
    web address; the article's copyright, license address and page address;
    a contributor's ORCID iD, affiliation and ROR identifier): taken from
    the metadata as the items of scenarios 1, 11 and 12 are
  - the XML without the DOI, the issue's title, volume and number, the
    version's number and the CRediT roles (Rule 2): left out as scenario
    1's abstract is
  - an article in an unpublished issue without a "Date Published", which
    gives no publication date (Rule 2c): as scenario 1's article in no
    issue
  - "Pages" typed as "99", "99 - 120" or "pp. 99-120", which gives the XML
    its page numbers as the "99-120" of scenario 1 does (Rule 2b)
  - two files chosen together in the file picker (Rule 4b): one stored and
    nothing said of the other, as with the two dropped in scenario 13
  - a second file dropped without opening the page again after the first
    (Rule 3b): refused without a message and the first file kept, as in
    scenario 13
  - "Publisher Location" filled in with the "Citation Style Language"
    plugin off (Settings bullet 3): the name and country scenario 11 reads
    while the box is empty
  - a version without an uploaded file, whose new version is generated
    (Rule 9): the page scenario 6 reads once the copy is deleted
- **Register carries it**:
  - A6 (the body taken from the current version's galleys; Rule 2a)
  - A7 (the galley's markup shown as text in one paragraph; Rule 2a;
    scenario 1 reads the galley's text only)
  - A10 (a text file or a plain-text PDF taken by "Upload"; Rule 3)
  - A11 ("Download" saving "download-file.json" for a role without
    Production access; Actors row 1; scenario 3 leaves it unpressed)
  - A13 (the "Upload" of an image, a Word file or an ordinary PDF breaking
    the page until the file is deleted; Rule 3)
  - A20 (a warning in the server's log on each JATS "Upload"; Rule 3;
    scenarios 1 and 13 upload without reading the log)
  - A29 (a "Pages" range typed with an en dash leaving the generated XML
    without page numbers; Rule 2b)
  - A31 (the second of two contributors with one affiliation left without
    it in the generated XML; Rule 2e)
  - A32 (the translated title given as the article's own when the page is
    read in another interface language; Rule 2f; scenario 12 reads it in
    the article's language)
  - A33 (the drop area moving out of sight on a page scrolled down, and a
    file dropped below it uploading nothing; Rule 3a; scenario 13 drops
    with the page at its top)
  - Rule 2c, which records its fault itself, with no entry here (1 January
    1970 for a version without a date in a published issue, or in an
    unpublished one with a "Date Published" of its own)
  - Rule 2d, the same (the license's sentence shown as the code of its
    badge)
  - Rule 2e, the same (a biography's accented letters garbled, and the
    homepage of a contributor without an affiliation tied to another's)
  - Rule 3b, the same (a file larger than the server's upload limit
    failing without a message)
  - Rule 4a, the same (the first file shown again after a second upload in
    one visit, and "Download" saving a refusal; scenario 13 opens the page
    again before its second upload)
  - Rule 4b, the same (the loading sign kept when the second of two files
    chosen or dropped together reaches the server first; in scenario 13 the
    first does)
  - Rule 8, the same (a file dropped on a published version stored, with no
    "Delete" for it)
  - a space in an uploaded file's name saved as a plus sign
    ([→ Submission files' A31](U36-submission-files.md#a31); Rule 7)
- **No seed**:
  - the XML that cannot be produced: the message in place of the XML, with
    no "Download" (Rule 7)
  - the text of a PDF galley on a server whose configuration names a PDF
    reader (Rule 2a)
- **Owned by another feature**:
  - the author's view listing no "JATS XML" (Actors preamble; *[Workflow
    screen & stage access](U24-workflow-screen-and-stage-access.md)*,
    scenario 7)
  - a Word file's row in "Production Ready Files" offering no "Send to
    Text Editor", on a journal and a press (Purpose; *[Publish, schedule &
    versions](U49-publish-schedule-and-versions.md)*, scenario 18)
  - a file uploaded on "JATS XML" never handed to harvesters, a JATS
    galley handed out in its place, and OAI-PMH refusing the JATS format
    with the "JATS Template Plugin" off (Rule 6; Settings bullet 1;
    *[OAI-PMH](U19-oai-pmh.md)*, scenario 9)
  - "Permit submission metadata edit." changed for a role, and its "OK"
    setting it on every assignment (Settings bullet 2;
    *[Stage participants](U35-stage-participants.md)*, scenario 7)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-25 and 2026-12-31),
unreviewed unless an entry notes otherwise; the team settles them on spec
review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A6](#a6) | A new or older article version's JATS XML carries the current version's galley text, not its own | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A7](#a7) | An article's generated JATS XML gives its HTML galley as one paragraph with the tags as text | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A11](#a11) | A Copyeditor pressing "Download" on an uploaded JATS XML file saves a refusal as "download-file.json" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A13](#a13) | Uploading an image as JATS XML stores it silently, then the "JATS XML" page fails on every opening | 🐞 | medium · crash: both | issues (claude), 2026-10-02 — re-verified |
| [A20](#a20) | Each JATS "Upload" leaves a warning in the server's log | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A29](#a29) | An article whose "Pages" range is typed with an en dash ("99–120") gets a JATS XML with no page numbers | 🐞 | user-visible | — |
| [A31](#a31) | When contributors share an affiliation, an article's generated JATS XML links only the first to it | 🐞 | medium | — |
| [A32](#a32) | Read with the interface in another language, an article's JATS XML gives the translated title as the article's own | 🐞 | user-visible | — |
| [A33](#a33) | On a "JATS XML" page scrolled down, the drop area is partly or wholly out of sight, and a file dropped below it is not uploaded | 🐞 | minor | — |
| [A10](#a10) | "Upload" on "JATS XML" accepts a text file or a plain-text PDF as the article's JATS XML | ❓ | minor | — |

### All apps

<a id="a6"></a>
**A6 — A new or older article version's JATS XML carries the current version's galley text, not its own** · 🐞 · low.
On an article with more than one version, the JATS XML that OJS
generates for a version takes its full text (the `<body>`) from the
galleys of the article's current version: the latest published one. It
does not use the galleys of the version whose "JATS XML" page is open.
The rest of the XML is that version's own. So while a new version is
being prepared, its XML shows the published version's galley text, or an
empty body when that version has only PDF galleys. Once the new version
is published, the older version's XML shows the new version's text,
though it never had it. Editors see this on the version's "JATS XML" page
and in its "Download". Nothing on screen says the text belongs to another
version.
Basis: probe, 2026-12-31. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — An article's generated JATS XML gives its HTML galley as one paragraph with the tags as text** · 🐞 · medium.
When an article has an HTML galley, the JATS XML that OJS generates for
it holds the galley's whole text in one paragraph. The galley's
paragraph tags appear in that paragraph as literal text, headings run
into the text, emphasis is dropped, and an "&" in the galley reads
`&amp;` in the text. Editors see this on the version's "JATS XML" page.
Harvesters and indexes get it when the journal turns on the OAI-PMH JATS
format, which is off by default, and the article has no JATS file of its
own among its galleys or in "Production Ready Files". Nothing on screen
says the body is broken.
Basis: probe, 2026-12-31. <sup>f-a7</sup>

<a id="a10"></a>
**A10 — "Upload" accepts any file as JATS XML** · ❓ · minor.
"Upload" on "JATS XML" takes a text file or a plain-text PDF as readily
as an XML file, and the page then shows its content in place of the XML.
An image, a Word file or an ordinary PDF breaks the page instead
([A13](#a13)).
Question: should "Upload" accept XML files only? Lean: yes, at least by
file type; a check against the JATS format is a separate question.
Basis: probe, 2026-12-31. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — A Copyeditor pressing "Download" on an uploaded JATS XML file saves a refusal as "download-file.json"** · 🐞 · low.
A Copyeditor working on a submission in Copyediting can open the "JATS
XML" page and read the JATS file an editor uploaded there. The page
offers them "Download". Pressing it saves a file named
"download-file.json" that holds the message "The current role does not
have access to this operation." instead of the XML, and the page says
nothing. An editor who presses the same "Download" gets the XML. It
happens to any participant without access to the Production stage, while
the submission is in a stage they work on and its version already has an
uploaded JATS file. Once the submission reaches Production, these
participants no longer see the publication pages.
Basis: probe, 2026-12-31. <sup>f-a11</sup>

<a id="a13"></a>
**A13 — Uploading an image as JATS XML stores it silently, then the "JATS XML" page fails on every opening** · 🐞 · medium · crash: both.
"Upload" of an image on a journal article's "JATS XML" page fails on the
server: the XML gives way to a loading sign that keeps turning, with no
message. The file is stored all the same. From then on every opening of
the page fails: a window reads "Error" / "Malformed UTF-8 characters,
possibly incorrectly encoded" / "OK", the XML area is empty, the line
reads "Last Modification at undefined by undefined", and the page offers
"Delete" and "Download", which saves "undefined.html". "Delete" › "Delete
JATS File" still works and brings back the generated XML; on a version
published with such a file, only after unpublishing it (Rule 8). The same
happens to any file that is not UTF-8 text: a Word file, an ordinary PDF,
or a JATS XML file saved in ISO-8859-1 with an accented letter.
Basis: probe, 2026-12-31. <sup>f-a13</sup>

<a id="a20"></a>
**A20 — Each JATS "Upload" leaves a warning in the server's log** · 🐞 · low.
Every "Upload" on "JATS XML" writes a PHP warning ("foreach() argument
must be of type array|object, string given") to the web server's error
log: the page hands the file's name to a shared step that expects a name
per language. The upload succeeds, and with PHP's error display off, as
PKP ships it, no screen shows the warning. Where an install displays PHP
errors, the warning is printed into the upload's answer and the page
keeps its loading sign until it is opened again, though the file was
stored.
Basis: probe, 2026-12-31. <sup>f-a20</sup>

<a id="a29"></a>
**A29 — An article whose "Pages" range is typed with an en dash ("99–120") gets a JATS XML with no page numbers** · 🐞 · user-visible.
An editor types an article's page range in "Pages" on the "Issue" page
with an en dash, "99–120", the usual way to print a range. The generated
JATS XML then holds no first page, no last page and no page count; with a
hyphen, "99-120", it holds all three. Neither "Save" nor the "JATS XML"
page says so. Harvesters miss the numbers in the article's OAI-PMH JATS
record as well, while the article's page gives search engines the pages
99 and 120 from the same box. Two hyphens, "99--120", lose them as well;
one hyphen is the way round.
Basis: probe, 2026-12-31. <sup>f-a29</sup>

<a id="a31"></a>
**A31 — When contributors share an affiliation, an article's generated JATS XML links only the first to it** · 🐞 · medium.
When two or more contributors of an article have the same affiliation,
the JATS XML that OJS generates links only the first of them to it. A
later contributor reads as having no affiliation. One who also has an
affiliation of their own reads as belonging to that one alone. The
"Contributors" page has every affiliation right, and nothing warns.
Editors see this on the version's "JATS XML" page. Harvesters and indexes
get the generated XML only when the journal turns on the OAI-PMH JATS
format, which is off by default.
Basis: probe, 2026-12-31. <sup>f-a31</sup>

<a id="a32"></a>
**A32 — Read with the interface in another language, an article's JATS XML gives the translated title as the article's own** · 🐞 · user-visible.
An editor whose interface is in French opens "JATS XML" on an article
written in English whose title and subtitle have a French translation. The
XML should give the English title as the article's own and the French one
as its translation. Instead it gives the French title and subtitle in both
places, the first marked as English, and the English ones nowhere. A
French article read with the interface in English loses its French title in
the same way. Read with the interface in the article's language, the XML
is right. Nothing on the page says that the title is the translation.
Basis: probe, 2026-12-31. <sup>f-a32</sup>

<a id="a33"></a>
**A33 — On a "JATS XML" page scrolled down, the drop area is partly or wholly out of sight, and a file dropped below it is not uploaded** · 🐞 · minor.
A Journal Manager scrolls down the "JATS XML" page to read the XML, then
drags a file from the computer over it. The drop area, "Drop files here to
upload", should cover the workflow below its header, as it does with the
page at its top. Instead it moves up with the page: the further down the
page is scrolled, the less of the area is left on screen, and at the end of
a long XML none of it shows. A file dropped where the area is missing is
not uploaded, and the page says nothing. Scrolling back to the top, or
pressing "Upload", is the way round.
Basis: test run, 2026-12-31. <sup>f-a33</sup>

### Retired

<a id="a1"></a>
**A1 — A Layout Editor, other assistant or Guest Editor without "Permissions" is offered "Make available with publication", and "Confirm" is refused** · ✅ · retired. Not on this version.

<a id="a2"></a>
**A2 — A Layout Editor without "Permissions" can write on "Body Text", but "Save" is refused and the text is lost** · ✅ · retired. Not on this version.

<a id="a3"></a>
**A3 — A published version's Body Text stays editable** · ✅ · retired. Not on this version.

<a id="a4"></a>
**A4 — A new version's Body Text starts empty** · ✅ · retired. Not on this version.

<a id="a5"></a>
**A5 — The saved Body Text reaches readers and the JATS XML only through "Export"** · ✅ · retired. Not on this version.

<a id="a8"></a>
**A8 — Readers download an article's old JATS XML for up to a day after the editor corrects or publishes it** · ✅ · retired. Not on this version.

<a id="a9"></a>
**A9 — An article's JATS XML download runs its URL path into "publication", and earlier downloaders keep the old file name** · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — Editors can still replace or delete a published version's JATS XML file** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — A never-saved Body Text shows the wrong save state** · ✅ · retired. Not on this version.

<a id="a15"></a>
**A15 — Text typed in an article's Body Text is lost without a question on leaving the page** · ✅ · retired. Not on this version.

<a id="a16"></a>
**A16 — "Body Text": the "Cite" button beside each reference is never enabled** · ✅ · retired. Not on this version.

<a id="a17"></a>
**A17 — On "Body Text", pressing a closed side section closes the open one and leaves the pressed one closed** · ✅ · retired. Not on this version.

<a id="a18"></a>
**A18 — A file that cannot be converted fails with no message** · ✅ · retired. Not on this version.

<a id="a19"></a>
**A19 — Signed in for the download, the visitor stays on the Login page** · ✅ · retired. Not on this version.

<a id="a21"></a>
**A21 — In French the tick box and the "Body Text" panel show raw codes** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a22"></a>
**A22 — Withdrawn from this register** · ✅ · retired. Kept outside this repo.

<a id="a23"></a>
**A23 — Simultaneous exports of one version's Body Text make duplicate galleys** · ✅ · retired. Not on this version.

<a id="a24"></a>
**A24 — The Body Text's HTML export fails outside a web request** · ✅ · retired. Not on this version.

<a id="a25"></a>
**A25 — "Create PDF" adds a second "PDF" beside one uploaded on "Galleys"** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — A Body Text too large for the server fails on "Save"** · ✅ · retired. Not on this version.

<a id="a27"></a>
**A27 — A Subscription Manager loses the JATS record's file link** · ✅ · retired. Not on this version.

<a id="a28"></a>
**A28 — On "Body Text", words typed right after a citation are lost, and "Cite" there can insert nothing** · ✅ · retired. Not on this version.

<a id="a30"></a>
**A30 — With only "AMA", "ACS" or "Turabian" enabled, "Citation style" is empty and a citation shows a database number** · ✅ · retired. Not on this version.

<a id="omp1"></a>
**OMP1 — A press's editor is offered "Send to Text Editor" on a file, and confirming it imports nothing** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-12-31 at the version's checkouts: ojs `1838d13871`, omp
`079b6c4f89`, ops `807f78b9f5`, each on lib/pkp `8b5600c3fc`; ui-library
`0f33b2fca9` (OJS, OMP) and `71c96fb7a6` (OPS), with the same `src/`; OJS
`plugins/generic/jatsTemplate` `fc51429` and `plugins/oaiMetadataFormats/oaiJats`
`bd9c497fc0`. Notes a to m hold what that code says. Notes t1 to t20 hold
what was driven on this version on 2026-12-31 (note t20: on 2027-01-01, with a
script it names), with two scripts kept under
`lines/stable-3_5_0/shared/playwright/checks/U48-stable-3_5_0/`:
`K1/k1.js` (notes t7 to t12, t16 and t19) and `K2/k2.js` (the others). Each
part named in a note ran twice, on scratch journals with an account per
role, and gave the same both times.

<a id="fn-a"></a>
**a** — `useWorkflowNavigationConfigOJS.js::getPublicationItemsEditorial()` pushes `jats` (`publication.jats` "JATS XML") after the settings-gated pages, before the `permissions.canAccessProduction` block; the author's list has none. `workflowConfigEditorialOJS.js` maps `jats` to `WorkflowPublicationJats` (props `canEdit: permissions.canEditPublication`, `submission`, `publication`). In the component the header's first slot is `v-if="isDefaultContent"` "Upload", else "Delete". Heading "Publication: {page}" is U24 Rule 9.

<a id="fn-b"></a>
**b** — No `api/v1/bodyText`, no `classes/bodyText`, no body-text file stage, no `publication.bodyText*` locale key and no text-editor component in any of the three apps, and no "Send to Text Editor" action in `src/managers/FileManager/`. OMP and OPS: no `plugins/generic/jatsTemplate`, no `jats` entry in `useWorkflowNavigationConfigOMP.js` / `…OPS.js`, and `api/v1/submissions/index.php` mounts `PKPJatsController` in OJS alone.

<a id="fn-c"></a>
**c** — `canEdit` = `permissions.canEditPublication` = `submission.canCurrentUserChangeMetadata`; "Upload" and "Delete" show when `publication.status !== STATUS_PUBLISHED && canEdit`, with `STATUS_PUBLISHED` handed to the page by `PKPTemplateManager.php`; a scheduled version has another status. Server: `PKPJatsController::authorize()` takes `PublicationAccessPolicy` for GET and `PublicationWritePolicy` for POST and DELETE, whose `PublicationCanBeEditedPolicy` asks `Repo::submission()->canEditPublication()`; neither looks at the version's published status for an editorial role. The uploaded file's "Download" is an anchor on the file's own `url`, stage Production: note f-a11.

<a id="fn-d"></a>
**d** — `PKPJatsController::get()` → `Repo::jats()->getJatsFile()`: with no file of stage `SUBMISSION_FILE_JATS` for the version, `JatsFile` calls `createDefaultJatsContent()`, which builds the XML with the plugin's `Article` class on each request. The component fetches on creation and whenever its `publication` prop changes.

<a id="fn-e"></a>
**e** — `jatsTemplate/classes/ArticleFront.php`: `createJournalMeta()` (journal path as id, title group with translations and abbreviations, publisher name, `publisher-loc` from the `citationstylelanguageplugin` setting `publisherLocation`, country and publisher URL, ISSNs, `self-uri`), `createArticleMeta()` (publisher id = submission number, section, titles through `JatsHelper::htmlToJatsElement()`, contributors with `getPreferredPublicName()` as `string-name`, `pub-date`, pages, `pub-history` "received", `permissions`, `self-uri`, keywords, one `production-ready-file-url` per production-ready file), `createArticleContribGroup()`. `ArticleBack::create()` writes each reference's raw text, escaped, as `mixed-citation`. Nothing in the three classes writes an abstract, a DOI, issue data, a version number or contributor roles; the OAI plugin adds some of these to its own record (U19 Rule 22).

<a id="fn-f"></a>
**f** — `jatsTemplate/classes/ArticleBody.php::create()`: always appends `<body>`; reads the galleys of `$submission->getCurrentPublication()`, HTML first, then PDF, then the rest; HTML is purified to `<p>` and then escaped into one `<p>`; other files go through `SearchFileParser::fromFile()`, which needs the `[search]` `index[application/pdf]` command for a PDF. The first galley that yields text is used; `SearchFileParser::fromFile()` has a parser for `text/plain`, HTML and XML files and none for a Markdown one. Same as U19 Rule 22b.

<a id="fn-g"></a>
**g** — `ArticleFront::createArticleMeta()`'s four `preg_match()` patterns on `pages` take "-" alone between the two numbers.

<a id="fn-h"></a>
**h** — `ArticleFront.php`. Date: without `datePublished` the code takes `$issue->getDatePublished()`, a date string, and formats `(int)` of it, "2026-…" giving the 2026th second of 1970; it does not ask whether the issue is published, so an unpublished issue with a date gives the same; the version's own date goes through `strtotime()`. License: `createTextNode($ccBadge)` with `getCCLicenseBadge()`'s HTML; `null` for a license that is not a Creative Commons one. Biography: `loadHTML()` without a character set reads the UTF-8 text as ISO-8859-1. Affiliation: a contributor's affiliation already met under an earlier contributor is found by `array_search()` and its token is not added to the second contributor's list (note f-a31). Homepage: `<uri>` takes its `rid` from `$affiliationToken`, which the loop over the contributors never resets, so a contributor without an affiliation gets the one before; for a first contributor it is undefined, `rid` is empty and the server logs "Undefined variable $affiliationToken". Title: `getLocalizedTitle(null, 'html')` and `getLocalizedSubTitle(null, 'html')` follow the interface's language, while `xml:lang` is the publication's (note f-a32).

<a id="fn-i"></a>
**i** — `PKPJatsController::add()` → `Repo::jats()->addJatsFile()`: no type check; throws "A JATS file already exists" before storing when the version has one; the page's uploader takes several files and sends one request for each, so whichever of two the server takes second is refused the same way. On a file over the server's limit `add()` calls `getUploadErrorResponse()`, which the controller does not have, so the message about the size is never built. `delete()` removes the file. The page's `FileUploader` is mounted whatever buttons show, listens for a drag on the whole document, and is given no accepted types. `WorkflowPublicationJats.vue`'s `newJatsFiles` watcher sets `hasLoadedContent = false` only when the first upload since the component was mounted starts (the list it had was empty), and shows the page again only on a result holding `isDefaultContent`: a failed first upload leaves the spinner, and one that fails after a successful upload leaves the page as it was. It reads `newValue[0]`, while `FileUploader` appends each upload to the list it was given: after a first upload in the same mounting, `[0]` stays the first upload's answer. Of two files handed over together, `dropzoneSuccess()` puts the answer in its own file's place, so when the second file is the one stored, `[0]` is the refused one, without `isDefaultContent`, and the loading sign stays. Dialog texts: `publication.jats.confirmDeleteFile*`.

<a id="fn-j"></a>
**j** — OJS `templates/frontend/objects/article_details.tpl` names no JATS file; `PKPJatsController` has no public route and `schemas/publication.json` no visibility field. OAI: `OAIMetadataFormat_JATS::findJats()` looks for a JATS file among the galleys, then among the submission's production-ready files; U19 Rule 22.

<a id="fn-k"></a>
**k** — `downloadJatsXML()`: the generated XML is a blob named by `downloadDefaultJatsFileName` (`jats-{publication.id}-YYYYMMDD-HHMMSS.xml`, browser clock); an uploaded file is its `url`. The same `publication.id` ends the version's `urlPublished` (`article/view/{submission}/version/{id}`), which the publishing controls' "Preview" opens; the header's "Preview" opens the submission's address, without "/version/". The error text is `publication.jats.defaultContentCreationError`, shown for `loadingContentError`; the plugin's classes load whether the plugin is enabled or not, so turning the plugin off does not bring it up. The file of an HTML galley missing from the files folder does: note t15.

<a id="fn-l"></a>
**l** — `publication/Repository::version()` copies an uploaded JATS file through `submissionFile/Repository::versionSubmissionFile()`: a new stored file, the uploader kept, `createdAt` and `updatedAt` set anew by `add()`. `submissionFile/Repository` `add()` and `delete()` write the History lines quoted in U38 Rule 6. No mailable or notification is sent on this path.

<a id="fn-m"></a>
**m** — `JatsTemplatePlugin::register()` adds its two hooks only while enabled: `OAIMetadataFormat_JATS::findJats` and `LoadHandler` for `{journal}/jatsTemplate/download?submissionFileId=…&fileId=…&submissionId=…&stageId=5` (`JatsTemplateDownloadHandler`). `settings.xml` sets `enabled` true for a new journal. The page's generation does not ask whether the plugin is enabled.

<a id="fn-n"></a>
**n** — A pointer to the spec that owns the rule, with no screen to check it through.

<a id="fn-v"></a>
**v** — Scenario seeding. Every article is a scratch submission from `POST scenarios/submission`, brought to Production with `decisions: ['skipExternalReview', 'sendToProduction']` unless said otherwise; the published ones add `published: true`. No key makes a contributor's name, a page number or a second version: those are typed or pressed on screen, as the scenarios say. Scenarios 2 to 6, 10 and 13 run on `publicknowledge` as `manager.maya` (the Journal Manager), with `author.alex` as submitter; passwords as `docs/process/users.md` gives them; a published article there goes into the current issue. The mail catcher is Mailpit at `MAILPIT_URL` (default `http://127.0.0.1:8025`), scoped by recipient address. Scenarios 1, 7, 8, 11, 12 and 14 run on their own scratch journal from `POST scenarios/context`, with throwaway `users[]` (password: the username twice): `manager` and `author` (the submitter), and the roles named below. A signed-out visitor is a browser with no session.
Scenario 1: no `issues` key; the author with `givenName: 'Ada'`, `familyName: 'Alder'`; `title`, `abstract`, `keywords: ['tides']`, `citationsRaw` the two reference lines, `galleys: [{label: 'HTML', file: 'article.html'}]`, and neither `issue` nor `jats`; "Country" is empty on a seeded contributor and required by the window's "Save". The upload is the fixture `article.xml` (a small JATS article titled "A JATS fixture article"). In the XML the publication date would be a `<pub-date>`, the formatted words are in `<underline>`, `<sup>` and `<sub>`, and the preferred public name is a `<string-name>`; {n} is the response's `publicationId`.
Scenario 2: `files: [{file: 'article.docx'}]`. Scenario 3: the two Production articles with `jats: {file: 'article.xml'}` and `participants: [{username: 'layouteditor.leo', role: 'layoutEditor'}]`, the second entry with `canChangeMetadata: true` (left to the role, unticked at the install default, in the first); the Review article with `decisions: ['sendExternalReview']`, `participants: [{username: 'assistant.rita', role: 'funding'}]` and the same `jats`. Scenario 4: the first `galleys: [{label: 'PDF', file: 'article.pdf'}]` and `jats: {file: 'article.xml'}`, the second `galleys: [{label: 'XML', file: 'article.xml'}]`. Scenario 5: the first one's keys, unpublished. Scenario 6: `jats: {file: 'article.xml'}`; the seed uploads as `admin`, so both lines read "by admin" and the seeded upload's "History" line stands under "admin admin"; published from Production, so that "Create New Version" lands on the new version.
Scenario 7: the context with `issues: [{…, published: true}]`, `plugins: {oaimetadataformatplugin_jats: {enabled: true}}` and the users `productionEditor` and `layoutEditor`; the article with `files: [{file: 'article.xml', list: 'productionReady'}]`; the link is the XML's `production-ready-file-url`. Scenario 8: the context with `restrictArticleAccess: true`, a published issue and a `reader`; the article with scenario 4's first keys. Scenario 9: on OMP `publicknowledge` as `manager.maya` (the Press Manager), the submission `published: true`; on OPS a scratch server from `POST scenarios/context` with `users[]` `manager` (the Preprint Server Manager) and `author`, and one `sections[]` entry with `wordCount: 0`, the submission `published: true` with no `decisions`. The seeded server's section stores no word limit, so its "Title & Abstract", the control's page, opens under an "Error" window (U40 Rule 5).
Scenario 10: `galleys` of one entry each, with `article.pdf`, `notes.md`, `not-an-image.txt` and `article.xml`; the test server's configuration has no `index[application/pdf]` command. Scenario 11: the context with `publisherInstitution: 'Kestrel Press'`, `context: {country: 'IS'}` and `plugins: {citationstylelanguageplugin: {enabled: true}}`; the XML writes the country as "IS", in the `<publisher-loc>` that also takes the place. Scenario 12: the context with `context: {name: {en, fr_CA}, supportedLocales, supportedFormLocales, supportedSubmissionLocales}`, the three lists `['en', 'fr_CA']`; the article with `title` and `subtitle` as `{en, fr_CA}` maps.
Scenario 13: the first article with `participants: [{username: 'layouteditor.leo', role: 'layoutEditor'}]`; "second.xml" is no fixture: the test writes it to its own output folder, as `article.xml` with another title; the drags are the browser's own drag events with files from the disk, as `K2/lib.js` sends them; the test also drops "second.xml" once before the page is opened again, and the first file was kept; of the two dropped together "article.xml" is first in the list, and the test holds the request of "second.xml" until the server has answered that of "article.xml", so that one is stored; the other order is a `test.fixme` beside it. Scenario 14: the context with `issues` Vol. 1 No. 1 (2025), published, and Vol. 3 No. 1 (2028), not; a user with `roles: ['editor', 'author']`, the submitter of the last two articles and in their `participants` as `editor`; the first with `published: true`, `issue` the published one and `datePublished: '2025-03-15'`; the scheduled one with `published: true` and `issue` the unpublished one. The Editor opens their own articles by the workflow's address on the editorial dashboard (note t4's drive did the same).

<a id="fn-t1"></a>
**t1** — Live-probed 2026-12-31 (Purpose; Fields; Rule 1; `K2/k2.js`, `PART=roles` and
`PART=versions`; `K1/k1.js`, `PART=content` and `PART=body`), OJS: the page
is headed "Publication: JATS XML", its box "JATS XML", the buttons to the
right of the box's heading. "Upload" and "Download" show with the generated
XML, "Delete" and "Download" with an uploaded file, and never "Upload" beside
"Delete". A title changed on "Title & Abstract" was in the XML at the next
opening, in the same window and after a fresh load. "Version 1" chosen in
"All Versions" brought up version 1's XML with its own title, and "Download"
saved that XML. No link on the article's page names JATS, signed out, on a
published article with an uploaded file.

<a id="fn-t2"></a>
**t2** — Live-probed 2026-12-31 (Purpose; `K2/k2.js`, `PART=absence`; `K1/k1.js`,
`PART=ctrl`), all three apps. OJS: the "Publication" group lists "Title &
Abstract", "Contributors", "Metadata", "References", "JATS XML", "Galleys",
"Permissions & Disclosure" and "Issue"; the address of a "Body Text" page
opens the Production stage. A Word file's row offered "Edit", "More
Information" and "Delete" in "Submission Files", "Files for Review", "Draft
Files", "Copyedited Files" and "Production Ready Files"; "Revisions
Uploaded" had no row to read. OMP and OPS: no "JATS XML" and no "Body Text"
for any role read, on an unpublished and a published submission, none by
their addresses, no JATS link on the public page and no JATS row among the
plugins. No press file row offered "Send to Text Editor"; a preprint server
has no stage file list.

<a id="fn-t3"></a>
**t3** — Live-probed 2026-12-31 (Actors row 1; A11; `K2/k2.js`, `PART=roles`), OJS:
"Download" of the generated XML saved it for the Journal Manager, the Layout
Editor, the Copyeditor and the Funding Coordinator. An uploaded "article.xml"
was saved byte for byte for every role read that has Production access, on
articles in Submission and Review too. The Funding Coordinator (Submission
and Review) and the Copyeditor (Copyediting) got "download-file.json" with
the refusal.

<a id="fn-t4"></a>
**t4** — Live-probed 2026-12-31 (Actors preamble and rows 1, 2; Rule 8; Settings
bullet 2; `K2/k2.js`, `PART=roles`, `admin`, `states`, `settings`), OJS.
Offered "Upload", or "Delete" with a file, on an unpublished version: Journal
Manager, Production Editor and Site Administrator, an Editor assigned and
not, a Section Editor at the default ("recommend only" included), and a Guest
Editor, Layout Editor, Copyeditor and Funding Coordinator with "Permissions"
ticked. Offered "Download" alone: those four and a Proofreader at the
default, a Section Editor with it unticked, and a manager or administrator
assigned only as Section Editor (unticked) or Layout Editor. The Site
Administrator whose role in the journal was ended read "The current role does
not have access to this operation." An Editor and a Section Editor who are
also the Author had "Upload" on an unpublished article, and "Download" alone
on a scheduled one and on version 2, unpublished, of a published one. On a
published version all sixteen kinds of account read had "Download" alone;
"Unpublish" brought the button back; scheduling never took it. "Permit
submission metadata edit." ticked and unticked on "Layout Editor" and
"Section editor" changed every holder's page, one whose own box had been set
included; one assignment's box changed that person alone.

<a id="fn-t5"></a>
**t5** — Live-probed 2026-12-31 (Actors row 3; Settings bullet 1; `K2/k2.js`,
`PART=plugin`; `K1/k1.js`, `PART=journals`), OJS: the Journal Manager,
Editor, Production Editor and Site Administrator each unticked and ticked the
row's box, with the question, "OK", "Cancel" (the box stays ticked) and both
messages as quoted. A Section Editor and a Layout Editor who opened Settings
› Website read the refusal. The box started ticked on a journal made on
"Create Journal", on the seeded journal and on a scratch one.

<a id="fn-t6"></a>
**t6** — Live-probed 2026-12-31 (Fields; Rules 3, 3b, 4b; A10, A13, A20; `K2/k2.js`,
`PART=files`), OJS, as the Journal Manager: the picker offered any type and
several files. "article.xml", a text file and a PDF of plain text were shown,
with no notice, and read the same when the page was opened again. An image, a
Word file, an ordinary PDF and an ISO-8859-1 XML file each answered 500 after
storing the file; every opening then failed, with the script error "Cannot
read properties of undefined (reading 'replace')", until "Delete". A 2.3 MB
file against the server's 2 MB limit answered 500 ("Method
PKP\API\v1\jats\PKPJatsController::getUploadErrorResponse does not exist."),
left the loading sign and stored nothing; opened again, the page showed the
generated XML and "Upload". Of two files picked together the first answered
200 and was shown, the second 500, with nothing on the page. The line's time
stayed on the server's clock with the browser in Asia/Tokyo, and moved with a
server set to Asia/Tokyo; its name is the uploader's username. The first of
the two picked was the first in the list given to the browser, here and in
note t13; its name also came first by the alphabet. Which file a selection
made by hand puts first was not tried.

<a id="fn-t7"></a>
**t7** — Live-probed 2026-12-31 (Rules 2, 2f; Settings bullet 3; A32; `K1/k1.js`,
`PART=content` and `PART=journals`), OJS, on a journal in English and French
and an article with every item filled: the XML held each item of Rule 2, the
publisher's web address as well, and Bold, Italic, Underline, Superscript and
Subscript in the title as markup; a typed `<i>species names</i>` read
`&lt;i&gt;species names&lt;/i&gt;` on the page. It held no abstract, DOI,
issue title, volume, number, version number or CRediT role, which the
article's page and the contributor's form showed. "Publisher Location" is empty at first;
"Reykjavík" saved there, with the plugin on, was the publisher's place; with
the box empty or the plugin off, only the country and web address were there;
a journal with neither had the publisher's name alone. For the interface in
another language, note f-a32.

<a id="fn-t8"></a>
**t8** — Live-probed 2026-12-31 (Rule 2a; A6, A7; `K1/k1.js`, `PART=body` and
`PART=reader`), OJS: an HTML galley's text, also with a PDF beside it; an
empty body for a PDF alone, a Markdown file, a galley at another address and
no galley; the text of a `.txt` galley, with a PDF beside it too, and of an
XML galley, its metadata run into it. On the kit's own server with a reader
configured for PDF, the PDF's text was taken before the text file's and after
the HTML galley's. For two versions, note f-a6.

<a id="fn-t9"></a>
**t9** — Live-probed 2026-12-31 (Rule 2b; A29; `K1/k1.js`, `PART=pages`), OJS: "99"
and "pp. 99" gave 99, 99 and the count 1; "99-120", "99 - 120" and "pp.
99-120" gave 99, 120 and 22; "99–120", "99 – 120", "99--120", "1-5, 8-10",
"e12" and an empty box gave none. Every "Save" passed without a message. The
"Issue" page offers "Section", "Pages", "URL Path" and "Date Published", and
no article number.

<a id="fn-t10"></a>
**t10** — Live-probed 2026-12-31 (Rule 2c; `K1/k1.js`, `PART=dates` and
`PART=issuedate`), OJS. No date: no issue, an unpublished issue without a
date, and a version scheduled in one. 01/01/1970: a published issue, a new
version of a published article, an unpublished issue with a "Date Published"
typed in "Issue Data", and one taken back with "Unpublish Issue". A typed
"Date Published" was the XML's date; a version published now had that day's,
and so did a scheduled one once its issue was published, which it kept after
"Unpublish Issue".

<a id="fn-t11"></a>
**t11** — Live-probed 2026-12-31 (Rule 2d; `K1/k1.js`, `PART=content`), OJS: with "CC
Attribution 4.0" and "CC Attribution-NonCommercial-NoDerivatives 4.0" the one
`<license-p>` held the badge's HTML as text. Another license address gave
that address and no sentence; no license gave no `<license>`.

<a id="fn-t12"></a>
**t12** — Live-probed 2026-12-31 (Rule 2e; A31; `K1/k1.js`, `PART=content`), OJS: a
biography that the "Contributors" form and the article's page show as "Müller
studied in Zürich." read "MÃ¼ller studied in ZÃ¼rich." in the XML, whose
French title was right. The homepage of a fourth contributor without an
affiliation carried the third one's `rid`; that of an article's only
contributor, without an affiliation, an empty one, and the server logged the
warning of note h. For the shared affiliation, note f-a31.

<a id="fn-t13"></a>
**t13** — Live-probed 2026-12-31 (Rules 3a, 3b, 4b, 8; `K2/k2.js`, `PART=drop`), OJS:
the area showed for the Journal Manager, the Section Editor and the Layout
Editor with and without "Permissions", on unpublished, scheduled and
published versions, with and without a file; the same drag over "Title &
Abstract" showed none. A drop by the Layout Editor without the permission
answered 401, one over an existing file 500; nothing was stored, no message
showed, and the loading sign stayed until "JATS XML" was chosen anew. In a
separate drive on 2026-12-31, a second drop without opening the page again
after the first answered 500 too ("A JATS file already exists"), but brought
no loading sign, read half a second and 4.5 seconds later: the first file's
line, "Delete" and "Download" stayed; the same drop on the page opened again
kept the loading sign. For a scrolled page, note f-a33. Of two
files dropped the first was stored. Dropped on a published version without a
file, by the Journal Manager and by a Section Editor and a Layout Editor with
the permission, the file was stored and the page offered "Download" alone;
after "Unpublish", "Delete" showed and worked.

<a id="fn-t14"></a>
**t14** — Live-probed 2026-12-31 (Rules 4, 4a; `K2/k2.js`, `PART=replace`), OJS:
"first.xml" uploaded, deleted and "second.xml" uploaded in one visit: the
page showed the first file's title and line, the second was stored, and
"Download" saved "download-file.json" with "The current user is not
authorized to access the specified submission file."; opened again, the page
showed and saved the second. A third upload in the visit showed the first
again. With the page left in between, or with another version chosen in "All
Versions" before the second upload, the new file showed at once. In two
windows the second upload was refused and the first file kept.

<a id="fn-t15"></a>
**t15** — Live-probed 2026-12-31 (Rules 5, 7; `K2/k2.js`, `PART=delete`, `files`,
`replace` and `own`), OJS: the window, "Cancel" and "Delete JATS File" as
quoted; no message confirms the delete. The generated XML's file name carried
the browser's clock (Asia/Tokyo, nine hours ahead of the server's) and its
content was the XML shown; its number was the version's id, the one the
"Preview" of `K1/k1.js`, `PART=goes`, had after "/version/" for its own
article. "Müller study 1.xml" was saved as
"Müller+study+1.xml". With the file already deleted in another window,
"Delete JATS File" opened "Error" / "The requested resource was not found." /
"OK" and the page went on showing the file. On a private copy of the server,
with the plugin on: an HTML galley's file removed from the files folder
brought up Rule 7's message, with "Upload" as the only button; an uploaded
JATS file removed the same way, "Error" / "An unexpected error has occurred.
Please reload the page and try again." and the line "Last Modification at
undefined by undefined".

<a id="fn-t16"></a>
**t16** — Live-probed 2026-12-31 (Rule 6; `K1/k1.js`, `PART=goes`), OJS: the article's
page of a published article with an uploaded file, of one without, and the
"Preview" of an unpublished one listed the galleys alone. In OAI-PMH, with
"JATS Metadata Format" on, the article with an uploaded file gave the
generated document; one with an XML galley that galley's; one with no JATS
galley and "article.xml" in "Production Ready Files" that file's.

<a id="fn-t17"></a>
**t17** — Live-probed 2026-12-31 (Rule 9; `K2/k2.js`, `PART=versions`), OJS: with a
file uploaded by the Editor, the version the Journal Manager created showed
the same XML, the time of the new version and the Editor's username. Deleting
the copy left version 1's file, line and "Download" as they were. Without a
file, version 2 was generated and followed its own title.

<a id="fn-t18"></a>
**t18** — Live-probed 2026-12-31 (Side effects; `K2/k2.js`, `PART=log`), OJS: an upload
and a dropped file each added "Revision "{file}" was uploaded for file {n}.",
a delete "A file "{file}" was deleted for submission {n} by {username}.", a
refused upload nothing. The copy's upload line stood under the Journal
Manager, who created the version, while the page named the Editor. No email
reached the Journal Manager, Editor, Section Editor, Author or the journal's
contact, no notification was added, and the Tasks bells kept their numbers.

<a id="fn-t19"></a>
**t19** — Live-probed 2026-12-31 (Settings bullet 1; `K1/k1.js`, `PART=goes`), OJS. On:
the link gave the file to the Journal Manager, Editor, Production Editor and
Subscription Manager, and "404 Not Found" to the Section Editor, Guest
Editor, Copyeditor, Layout Editor, External Reviewer, Author, Reader, another
journal's Journal Manager, a Site Administrator without a role in the journal
and a signed-out visitor; by API key the Journal Manager and the Subscription
Manager got it, the Layout Editor, the Author and a request without a key did
not (the Editor and Production Editor were not tried by key). Off: 404 for
every account tried and by key; "JATS XML" still generated, the links
included; OAI-PMH answered "Cannot disseminate format (JATS XML not
available)" for an article with neither a JATS galley nor a production-ready
JATS file, and still served one with either.

<a id="fn-t20"></a>
**t20** — Test run and live-probed 2027-01-01 (Rule 4b;
`shared/playwright/checks/U48/I0101/two-files.js`), OJS, as the Journal
Manager, three runs, an article per case. Two short files dropped, the
server taking the first first: 200 for it, 500 for the second ("A JATS file
already exists"), the first shown after 10 seconds and when opened again. A
first file of 1.8 MB and a short second one, dropped (three runs) or chosen
in "Upload"'s picker (two): the second stored (200), the first refused (500),
no notice, the loading sign still there after 10 seconds; "Title & Abstract",
then "JATS XML" showed the second file. The same with two short files and the
first one's request held back. With the short file first and the long one
second, the first was stored and shown. Which answer came back first made no
difference. Scenario 13's test had failed on the loading sign with nothing
held, in one run of five.

<a id="fn-f-a6"></a>
**f-a6** — Note f: `$submission->getCurrentPublication()` inside `ArticleBody::create()`, while `ArticleFront` and `ArticleBack` use the publication passed in. Walked on this version 2026-10-02 (the issue report). Live-probed 2026-12-31 (`K1/k1.js`, `PART=body`), OJS: with version 2 unpublished, its XML had its own title and version 1's galley text, or an empty body where version 1 had only a PDF; with version 2 published, version 1's page and "Download" had version 1's title and version 2's text.
Issue report: [pkp-e2e#563](https://github.com/pkp/e2e/issues/563) ([docs/issues/U48-A6-jats-body-from-current-version-galleys.md](../../../../docs/issues/U48-A6-jats-body-from-current-version-galleys.md)).

<a id="fn-f-a7"></a>
**f-a7** — Note f: purify to `<p>` only, then `htmlspecialchars()` into a single `createElement('p', …)`. Walked on this version 2026-10-02 (the issue report). Live-probed 2026-12-31 (`K1/k1.js`, `PART=body` and `PART=goes`), OJS: one paragraph with the `<p>` tags as text, the heading run in, emphasis dropped, "&" reading `&amp;`, and a list's items joined without a space; OAI-PMH gave the same body, and for an article with a JATS file in "Production Ready Files" that file's.
Issue report: [pkp-e2e#564](https://github.com/pkp/e2e/issues/564) ([docs/issues/U48-A7-jats-body-html-markup-as-text.md](../../../../docs/issues/U48-A7-jats-body-html-markup-as-text.md)).

<a id="fn-f-a10"></a>
**f-a10** — Note i: no MIME or extension check in `addJatsFile()`, and `FileUploader` gets no accepted-types option from the page. Live-probed 2026-12-31 on this version (note t6): the text file and the plain-text PDF were taken, shown and downloaded unchanged. An empty file is taken too: the page shows its line over an empty XML area, "Download" and "Delete" work, no message shows, and the page's script fails with "Cannot read properties of undefined (reading 'replace')". The question, the lean and the Basis line have no screen to check them through.

<a id="fn-f-a11"></a>
**f-a11** — Note c: the uploaded file's "Download" is an anchor on the file's own `url` (`FileApiHandler`, stage Production); for a role without Production in its stage set the handler answers its JSON refusal, which the browser saves as "download-file.json". Walked on this version 2026-10-02 (the issue report). Live-probed 2026-12-31 (note t3): the same for a Copyeditor or Funding Coordinator whose assignment carries the metadata-edit permission, though "Delete" is offered; with the article in Production both read "You don't currently have access to that stage of the workflow." and had no "Publication" group. The Basis line has no screen to check it through.
Issue report: [pkp-e2e#561](https://github.com/pkp/e2e/issues/561) ([docs/issues/U48-A11-jats-download-saves-refusal-json.md](../../../../docs/issues/U48-A11-jats-download-saves-refusal-json.md)).

<a id="fn-f-a13"></a>
**f-a13** — Note i. The upload answers 500 on `POST …/api/v1/submissions/{id}/publications/{pid}/jats` after storing the file, and every reopening 500 on `GET …/jats`: `response()->json()` cannot encode text that is not UTF-8. The page's script then fails with "Cannot read properties of undefined (reading 'replace')". Walked on this version 2026-10-02 (the issue report). Live-probed 2026-12-31 (note t6; `K2/k2.js`, `PART=states`): the same, the window at each opening; a version published with an image offered "Download" alone, and after "Unpublish" "Delete", which worked. The Basis line has no screen to check it through.
Issue report: [pkp-e2e#562](https://github.com/pkp/e2e/issues/562) ([docs/issues/U48-A13-jats-image-upload-breaks-page.md](../../../../docs/issues/U48-A13-jats-image-upload-breaks-page.md)).

<a id="fn-f-a20"></a>
**f-a20** — `PKPJatsController::add()` runs `convertStringsToSchema(SCHEMA_SUBMISSION_FILE, …)` on the upload's form fields; `name`, which the submission-file schema declares multilingual, arrives as a plain string, and `PKPBaseController::convertStringsToSchema()` walks it as a locale map (line 425). The upload's answer is 200 and holds no trace of it. Walked on this version 2026-10-02 (the issue report). Live-probed 2026-12-31 (`K2/k2.js`, `PART=files` and `PART=own`): the warning was in the log for each of the nine files uploaded that reached the storing step; on a private copy of the server that displays PHP errors it stood in front of the upload's answer, the loading sign stayed, the file was stored and the page was right when opened again. The Basis line has no screen to check it through.
Issue report: [pkp-e2e#494](https://github.com/pkp/e2e/issues/494) ([docs/issues/U47-A6-media-jats-upload-server-log-warning.md](../../../../docs/issues/U47-A6-media-jats-upload-server-log-warning.md)).

<a id="fn-f-a29"></a>
**f-a29** — Note g, while `PKPPublication::getPageArray()`, which the article page's tags read, first turns "–" and "--" into "-". Live-probed 2026-12-31 (`K1/k1.js`, `PART=pages`), OJS: published with "99–120", the XML and the OAI-PMH JATS record, built by the same class, had no page elements, and the article page's tags said 99 and 120; with "99-120" all had them. No pkp issue found (searched 2026-12-22).

<a id="fn-f-a31"></a>
**f-a31** — Note h. Live-probed 2026-12-31 (`K1/k1.js`, `PART=content`), OJS: of four contributors, the first two at "Kestrel University", the first alone had an `<xref>` to it; the third, at another institution, had one to that. The case of a second affiliation of the contributor's own was walked on this version on 2026-12-30 (the issue report, for pkp/pkp-lib#14143).
Issue report: [pkp-e2e#1345](https://github.com/pkp/e2e/issues/1345) ([docs/issues/pkp-lib-14143-jats-shared-affiliation-link-missing.md](../../../../docs/issues/pkp-lib-14143-jats-shared-affiliation-link-missing.md)).

<a id="fn-f-a32"></a>
**f-a32** — Note h. Live-probed 2026-12-31 (`K1/k1.js`, `PART=content`), OJS: an English article read with the interface in French had the French title and subtitle under `xml:lang="en"` and again as the French translation; a French article read in English had the English title under `xml:lang="fr-CA"`. The copyright sentence followed the interface as well ("© Kestrel Holder 2025" for "Copyright (c) 2025 Kestrel Holder"). Back in English, the first article's XML was right. Not tried: a title without a translation, "Download" in that state, and OAI-PMH asked at an address in the other language.

<a id="fn-f-a33"></a>
**f-a33** — `FileUploader.vue`: while a file is dragged, `.fileUploader` is `position: absolute` with all four edges 0, inside the workflow's scrolling part, so it is as tall as the visible part and scrolls away with the content; the `drop` listener on the document cancels a drop elsewhere without a word. Test run 2026-12-31 (scenario 13), OJS, as the Journal Manager: with the page scrolled 47 pixels, the area's bottom edge stood 47 pixels above the window's. In a separate drive the same day, in a window 720 pixels high: at the top of the page the area ran from the header to the window's bottom edge; at the end of a generated XML, 1,728 pixels down, no part of it was on screen, and "article.xml" dropped near the bottom of the window sent no request and left "Upload" and "Download". The suite's green run of the same day read the area with the page at its top.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "JATS XML" page (box, heading, XML view, footer line) | workflow › Publication › "JATS XML" | AFFW-403 · AFFW-410 |
| "Upload" and its hidden uploader (drag and drop included) | "JATS XML" header, no file uploaded | AFFW-404 · AFFW-409 |
| "Delete" and "Confirm deleting JATS XML" | "JATS XML" header, uploaded file only | AFFW-406 · AFFW-463 |
| "Download" | "JATS XML" header | AFFW-407 |
| Workflow JATS API: read, upload, delete | `api/v1/submissions/{id}/publications/{pid}/jats` (OJS only) | API-025 |
| "JATS Template Plugin" (generation, OAI JATS, its production-ready file links at `{journal}/jatsTemplate/download`) | Settings › Website › Plugins | PLUG-019 |

## Reference — code anchors

- ui-library: `src/pages/workflow/components/publication/WorkflowPublicationJats.vue` · `src/components/FileUploader/FileUploader.vue` · `src/components/CodeHighlighter/CodeHighlighter.vue` · `src/pages/workflow/composables/useWorkflowNavigationConfig/useWorkflowNavigationConfigOJS.js` · `useWorkflowConfig/workflowConfigEditorialOJS.js` · `useWorkflowPermissions.js` · `src/pages/workflow/WorkflowPageOJS.vue`
- lib/pkp API: `api/v1/jats/PKPJatsController.php`; OJS `api/v1/submissions/index.php` (mounts it)
- lib/pkp classes: `classes/jats/Repository.php` · `JatsFile.php` · `exceptions/UnableToCreateJATSContentException.php` · `classes/publication/Repository.php::version()` · `classes/submissionFile/Repository.php` (`add()`, `delete()`, `versionSubmissionFile()`) · `classes/submissionFile/SubmissionFile.php` (`SUBMISSION_FILE_JATS`) · `classes/security/authorization/PublicationWritePolicy.php` · `internal/PublicationCanBeEditedPolicy.php` · `classes/submission/Repository.php::canEditPublication()` · `classes/core/PKPBaseController.php::convertStringsToSchema()`
- lib/pkp legacy, unread by any screen: `pages/workflow/PKPWorkflowHandler.php::getJatsPanel()` · `classes/components/PublicationSectionJats.php` (OJS `WorkflowHandler` still builds its config; `docs/tracking/UNASSIGNED.md` item 31)
- OJS: `plugins/generic/jatsTemplate/` (`JatsTemplatePlugin.php`, `JatsTemplateDownloadHandler.php`, `classes/Article.php`, `ArticleFront.php`, `ArticleBody.php`, `ArticleBack.php`, `JatsHelper.php`, `settings.xml`) · `templates/frontend/objects/article_details.tpl`
- Locale: lib/pkp `locale/en/submission.po` `publication.jats*`
