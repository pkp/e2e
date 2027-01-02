---
name: import-export
status: draft
---

# Import & export

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal's managers sometimes need to move content and people in bulk:
bring in articles and issues from another installation, take a copy of
the journal's submissions out as a file, add a list of users with their
roles, or send article metadata to an indexing service. They do it on
the "Tools" page, whose "Import/Export" tab lists the installation's
import and export tools (the plugins the Plugins list files under
"Import/Export Plugins"; each is called a **tool** below). Every journal
has the "Native XML Plugin", which imports and exports submissions (and,
on a journal, issues) in the application's own XML format. A journal and
a press also have the "Users XML Plugin" for accounts and their roles; a
preprint server does not install it. A journal also has the "PubMed XML
Export Plugin", which writes article metadata in the format PubMed
indexes, and the "DOAJ Export Plugin", which exports article metadata
for the Directory of Open Access Journals and can send it there. The DOI
registration agencies' tools and the press's other tools are listed on
the same page and described elsewhere (Rule 6). <sup>a</sup>

## Actors & permissions

"Manager-level roles" are the roles
[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)
defines: the Journal Manager, and on a journal or press the Editor and
the Production Editor. Unlike the Settings pages, the Tools page does not
depend on the role's "Permit changes to Settings" (Settings bullet 1).
The Site Administrator holds a Journal Manager role in every journal of
the test installs.

| Action | Who may, and when |
|--------|--------------------|
| **Open the Tools page and its "Import/Export" list** (Rules 1–3) | • manager-level roles, "Permit changes to Settings" ticked or not <sup>td22</sup><br>• Site Administrator; one who holds no role in the journal has no "Tools" in the side menu and opens the page by its address ⚠ [A30](#a30)<br>• every other role (Section Editor, assistant roles, Author, Reviewer, Reader): the access-denied page, reading "The current role does not have access to this operation.", and no "Tools" in the side menu<br>• signed out: the Login page <sup>a</sup> <sup>td23</sup> |
| **Open a tool's page and use it**: import, export, a tool's settings, the DOAJ actions (Rules 4–45) | • the same roles as the row above, but for two cases: the "Settings" tab of the PubMed and DOAJ tools {OJS} never loads for an Editor or a Production Editor whose "Permit changes to Settings" is unticked ⚠ [OJS17](#ojs17), and a Site Administrator with no role in the journal finds some tools' lists empty ([A30](#a30))<br>• every other role gets the access-denied page at the tool's address <sup>a</sup> <sup>td23</sup> |
| **Reset every submission's permissions** (the "Permissions" tab) | • described in [Publication metadata](U40-publication-metadata.md), Rule 14 |
| **Receive the "Journal Registration" email ("Press Registration" on a press) of an import** (Rule 25) | • each new account a users import creates whose password the file gives stored another way (Rule 25, last row)<br>• nobody else: not an account whose plain password was refused, not an existing account, not the importing manager <sup>l</sup> |

## Fields & validation

**Tools › "Import/Export"** (Rule 2): one line per tool, its name a
link to its page, followed by a colon and its description, in no fixed
order. <sup>c</sup> <sup>td1</sup>

| App | Tools listed (name: description) |
|-----|----------------------------------|
| journal | "DOAJ Export Plugin": "Export article metadata to the Directory of Open Access Journals (DOAJ)." · "DataCite Export/Registration Plugin": "Export or register issue, article, galley and supplementary file metadata in DataCite format." · "Crossref XML Export Plugin": "Export article metadata in Crossref XML format." · "Native XML Plugin": "Import and export articles and issues in OJS's native XML format." · "Users XML Plugin": "Import and export users" · "PubMed XML Export Plugin": "Export article metadata in PubMed XML format for indexing in MEDLINE." |
| press | "Native XML Plugin": "Import and export books in OMP's native XML format." · "Tab Delimited Content Import Plugin": "Import submissions into presses from tab delimited data." · "Users XML Plugin": "Import and export users" · "ONIX 3.0 Monograph Export Plugin": "Export monograph metadata in the ONIX 3.0 format" |
| preprint server | "Crossref XML Export Plugin": "Export preprint metadata in Crossref XML format." · "Native XML Plugin": "Import and export submissions in OPS's native XML format." |

**"Native XML Plugin"** (Rules 7–20), its tabs:

| Tab (UI label) | What it holds |
|----------------|---------------|
| "Import" | the upload box headed "Upload XML file to import" ("Upload File", or a file dropped on "Drag and drop a file here to begin upload"; once a file is up, its name and "Change File"), and the "Import" button (Rules 8–13) <sup>e</sup> |
| "Export Articles" ("Export" on a press, "Export Preprints" on a preprint server) | the list titled "Articles" ("Monographs", "Preprints") with a search box and "Filters" at its top right; each line a tick box, the title and "View"; under the list "Select All" and the export button, "Export Articles" ("Export Submissions" on a press, "Export Preprints" on a preprint server) (Rules 14–17) <sup>g</sup> |
| "Export Issues" {OJS} | the issue list with the columns "Select", "Issue" and "Items", and "Export Issues" (Rule 18); each issue's name is a link that opens its "Issue Management: {issue}" window, with the tabs "Table of Contents", "Issue Data" and "Issue Galleys" ([Issues](U50-issues.md)) <sup>i</sup> |
| a results tab | added by each "Import" or export press: "Import Results" ("Results" on a press), "Export Submissions Results", "Export Issues Results" {OJS} (Rules 9, 16). Each carries "Close". On the tab that is showing, it removes that tab and opens the page's last one: another results tab where one is left, which then runs again (Rules 9, 17), else "Export Issues" on a journal, "Export" on a press, "Export Preprints" on a preprint server. On any other results tab, it only removes that tab. With two or more results tabs only the last can be closed ⚠ [A31](#a31) <sup>f</sup> |

The "Filters" panel of the export list holds, top to bottom: under
"Stages", "Submission", "Review", "Copyediting" and "Production" (a
press: "Submission", "Internal Review", "External Review",
"Copyediting", "Production"; a preprint server: "Production"); under
"Activity", "Days since last activity", a slider from 1 to 180 days
standing at 30, greyed out until its "+" button ("Add filter") or its
name is pressed; the button then clears it again (while it is on, the
list shows only submissions with no activity for at least that many
days); and on a journal and a preprint server, under "Sections", one
line per section, which on a preprint server filters nothing ⚠
[OPS1](#ops1). <sup>g</sup>

**"Users XML Plugin"** {OJS OMP} (Rules 21–28):

| Tab (UI label) | What it holds |
|----------------|---------------|
| "Import Users" | the paragraph "Select an XML data file containing user information to import into this journal. See the journal help for details on the format of this file." (on a press: "…import into this press. See the press help for details on the format of this file.") and "Note that if the imported file contains any usernames or email addresses that already exist in the system, the user data for those users will not be imported and any new roles to be created will be assigned to the existing users."; the upload box headed "File"; the "Import Users" button <sup>k</sup> |
| "Export Users" | the list titled "Current Users", with "Export All Users" and "Search" at its top right and the columns "Select", "Given Name", "Family Name", "Username" and a last column headed "Email" on some installs and "Email address" on others, with no setting behind the difference (the same split as the contributor form's email field, [Contributors & affiliations](U41-contributors-and-affiliations.md#a19)); under it "Export Users" <sup>m</sup> |
| "Results" | added by each "Import Users" press (Rule 22), each with its own "Close". "Close" on the last "Results" tab removes it; an earlier one's cannot be pressed ⚠ [A31](#a31). Closing the one showing opens the "Results" tab before it, which imports its file again (Rule 22b), or "Export Users" when none is left. Reloading the page removes every "Results" tab <sup>k</sup> |

The "Current Users" filter: "Search" at the list's top right shows it,
and pressed again hides it. It holds a text box, a list of the
journal's roles opening on "All Roles", and a "Search" button. That
"Search" narrows the list (Rule 26) and closes the filter, so each
further search starts with "Search" at the list's top right. <sup>m</sup>

**"PubMed XML Export Plugin"** {OJS} (Rules 29–32): tabs "Settings",
"Export Articles" and "Export Issues"; the export tabs hold the same
list and issue list as the Native XML Plugin's, with "Select All" and
"Export Articles", or "Export Issues". <sup>n</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "NLM Title Abbreviation" (Settings tab) | No | A text box, at most 100 characters, under the help "The NLM Title Abbreviation for the journal. If you do not know the abbreviation, search the NLM Catalog.", whose last words link to the NLM Catalog; saved with "Save" (Rule 30) <sup>n</sup> |

**"DOAJ Export Plugin"** {OJS} (Rules 33–45): tabs "Settings" and
"Articles". <sup>q</sup> <sup>q2</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Contact DOAJ for inclusion" (Settings tab) | — | A link opening DOAJ's application page in a new tab <sup>p</sup> |
| "DOAJ API Key" (Settings tab) | No | Under the help "To register articles with DOAJ directly from OJS, enter your DOAJ API key. Without an API key, you can still export articles in DOAJ XML format, but you will need to submit them to DOAJ yourself."; a text box showing the key as typed, at most 50 characters, with "You will find your API key on your DOAJ user page." under it (Rule 38) <sup>p</sup> <sup>q2</sup> |
| "OJS will deposit articles automatically to DOAJ. Please note that this may take a short amount of time after publication to process (e.g. depending on your cronjob configuration). You can check for all unregistered articles." (Settings tab) | No | A tick box, unticked on a new journal (Rule 43) <sup>p</sup> <sup>q2</sup> |
| "Validate XML before the export and registration." (Articles tab) | No | A tick box under the list, ticked each time the tool opens; unticked, it stays so while the manager changes tabs or searches, and is ticked again after "Mark registered" (Rule 40) <sup>r</sup> |

The Articles tab's list is titled "Articles", with "Search" at its top
right and the columns "Select", "ID", "Author; Title", "Issue" and
"Status". The filter, shown once "Search" is pressed: a list reading
"Article Title" or "Authors" beside a text box, a list of the journal's
published issues opening on "Any Issue", a list of statuses opening on
"Any Status" ("Not Deposited", "Marked registered", "Registered"), and
a "Search" button. That "Search" narrows the list (Rule 36a) and closes
the filter, so each further search starts with "Search" at the list's
top right. <sup>q</sup> <sup>q3</sup>

## Rules & state

**The Tools page**

1. <a id="tools-page"></a> **Where it is.** The side menu's "Tools"
   opens a page headed "Tools" with two tabs, "Import/Export" (open
   first) and "Permissions". "Permissions" holds the permissions reset
   of [Publication metadata](U40-publication-metadata.md), Rule 14.
   <sup>b</sup>
2. **The list.** "Import/Export" lists every tool installed for the
   application, one line each (Fields). The order of the lines is not
   fixed: it can differ between installations and change as the
   installation is used. <sup>c</sup> <sup>td1</sup>
3. **Always on.** A tool cannot be switched off: on Settings › Website ›
   "Plugins" its box is ticked and cannot be pressed
   ([Plugins management](U62-plugins-management.md), Rule 10), and the
   list shows it whatever that list says. The "DOAJ Export Plugin" is
   no exception (Rule 33). <sup>o</sup> <sup>q1</sup>
4. **A tool's page.** Pressing a tool's name opens its page, headed with
   the tool's name, with the trail "Tools" › the tool's name above the
   heading; "Tools" returns to the Tools page. The Crossref and DataCite
   pages are the exception: their heading is empty and they have no
   trail (Rule 6). The same page opens from "Import/Export Data" on the
   tool's row of the Plugins list
   ([→ plugin links](U62-plugins-management.md#plugin-links)). <sup>d</sup>
5. **An address naming a tool the installation lacks** (such as the
   Crossref tool's address typed on a press) shows the "Import/Export"
   list as raw code text on an otherwise empty page, instead of a page
   saying there is no such tool ⚠ [A1](#a1). A tool's address cut back
   to end at the word "plugin" makes the server fail, and the browser
   shows a blank page or its own error page (in Chromium "This page
   isn’t working", "HTTP ERROR 500"). The Tools page's address with
   "/anything", or "/permissions", added to its end opens an empty white
   page, with no heading, menu or link ⚠ [A19](#a19). <sup>w</sup>
   <sup>td3</sup>
6. **Tools this spec does not describe.** The pages of "Crossref XML
   Export Plugin" and "DataCite Export/Registration Plugin" only say
   that DOI management has moved ([DOIs](U45-dois.md), Rule 44; their
   empty heading is [DOIs A20](U45-dois.md#a20)). A press's "ONIX 3.0
   Monograph Export Plugin" page belongs to [ONIX metadata & export](U74-onix-metadata-export.md)
   {OMP}. A press's "Tab Delimited Content Import Plugin" is meant for
   the server's command line alone: its row on the Plugins list has no
   "Import/Export Data", yet the Tools list links its name, and pressing
   it makes the server fail, as in Rule 5 ⚠ [OMP1](#omp1).
   <sup>v</sup> <sup>td4</sup>
6a. **The press's import from a CSV file** {OMP}. Run from the command
    line, the "Tab Delimited Content Import Plugin" adds one monograph to
    the press for each row of the file, with the row's title, abstract
    and authors and its file as a publication format named "PDF", and
    prints a line for each title. A row naming a press or a language the
    installation lacks is skipped with a message, and the run goes on.
    <sup>v</sup> <sup>q9</sup>
    - The Dashboard lists the book under "Published", while its workflow
      screen reads "Status: Unscheduled". The press's public Catalog
      lists it too, and a visitor who presses its title gets "404 Not
      Found" ⚠ [OMP8](#omp8).
    - An author whose name has an accent, a hyphen or an apostrophe is
      left out of the book ⚠ [OMP9](#omp9).
    - A row whose PDF is missing stops the run with a PHP error
      ⚠ [OMP10](#omp10).
    - The usage text offers a "--dry-run" that does not work ⚠
      [OMP11](#omp11).

**Native XML Plugin: importing**

7. **Its tabs.** The page opens on "Import"; the other tabs are listed
   under Fields. <sup>e</sup>
8. **Choosing the file.** "Upload File" opens the computer's file
   picker, or a file is dropped on the box. The file goes up at once:
   its name shows in the box and the button reads "Change File". The box
   takes a file of any kind that is not empty, up to the size of Rule 8a
   (an empty file gets that rule's "File size error."); it is read only
   when "Import" is pressed. The Tab key skips "Upload File" and the box
   and goes straight to "Import", so a keyboard user cannot choose a
   file ⚠ [A6](#a6). A file that is up but not imported stays while
   another tab is open; leaving the page asks nothing, and on return the
   box is empty and nothing was imported. <sup>e</sup>
8a. **A file over the upload limit.** The server sets the largest file
    it takes in an upload: 2 MB on PHP's default settings, which the
    test installs keep. A larger file does not go up: under "Upload XML
    file to import" the box reads "File size error.", which names
    neither the limit nor the file's size, and the button still reads
    "Upload File". "Import" pressed then does what Rule 13 says for no
    file: no results tab, no message, nothing imported ⚠ [A25](#a25).
    Where another file was up before, though, "Import" imports that one,
    though the box no longer names it ⚠ [A32](#a32). <sup>e</sup>
9. **Results in a tab.** "Import" adds a tab named "Import Results"
   ("Results" on a press) and opens it; it shows the outcome of Rules 10
   and 11. The file stays in the box, so each press of "Import" adds one
   more tab of the same name and imports the file again. Choosing an
   earlier results tab again also imports the file once more, adding
   another copy of every item, and so does closing the one showing when
   another is left, as the page then opens that one (Fields)
   ⚠ [A7](#a7). <sup>f</sup> <sup>td8</sup>
10. **A successful import.** The tab reads "The import completed
    successfully. The following items were imported:", then, under a
    heading for each kind of item, one line per item imported, such as
    ""12" - "The Title"" for a submission (its new number in this
    journal, then its title). Each imported submission then belongs to
    the journal: it appears on the Dashboard
    ([Submissions dashboard](U23-submissions-dashboard.md)) in the stage
    the file gives it, with the file's contributors and files. The copy
    of a published submission is published too: its public page opens,
    and the Dashboard lists it under "Published".
    <sup>f</sup> <sup>td7</sup> <sup>q10</sup>
10a. **Error lines on a clean file.** On a journal, even the app's own
    exported file lists, under "Errors occured:", "The issue
    identification element is missing for the article "{title}"." for an
    article in no issue. The article is still imported. An article
    assigned to an issue that is not published yet, and with no
    publication date of its own, gets under "Warnings encountered:" and
    "Publication" the line "The article "{title}" is contained within an
    issue, but has no published date."; it is imported all the same, in
    its issue ⚠ [A8](#a8). <sup>q11</sup> On a press, the press's own
    exported file also lists, under "Warnings encountered:" and
    "Publication", one line "Unknown element sequence" for each book
    that belongs to a series; the books are imported, each still in its
    series ⚠ [OMP5](#omp5). <sup>f</sup> <sup>z</sup>
11. **A failed import keeps nothing.** When the file does not match the
    format, or the import stops on an error part-way, the tab reads "The
    process failed. Check below for errors/warnings.", then the "Errors
    occured:" list and, when the file does not match the format, the
    "Validation errors:" list with the file's offending lines, which
    "Errors occured:" holds as well. Nothing from the file is imported,
    the items before the failing one included. On a journal the tab
    still lists the line of Rule 10a for the articles in no issue that
    the import had read by then, though none of them was imported.
    <sup>f</sup> Two kinds of file from another installation can be refused:
    - one exported from another major version: the format changes with
      each major version, as PKP's Administrator's Guide says. One from a
      3.4 installation is refused when a submission in it has a keyword,
      a subject, a discipline, a supporting agency or a contributor with
      an affiliation. <sup>f</sup> <sup>q12</sup>
    - one holding a submission whose files a decision copied to a later
      stage {OJS OMP}: the import stops with a database error ⚠
      [A33](#a33). <sup>f-a33</sup>
12. **Problems that do not stop an import.** With some problems the
    whole file is still imported: the success text of Rule 10 is then
    followed by "Errors occured:" or "Warnings encountered:", one line
    per problem. An article placed in an issue the journal lacks gets a
    new unpublished issue of that volume, number and year {OJS}, with
    the line "None or more than one issue matches the given issue
    identification "…"." (the file's issue details quoted); an issue the
    file names by its title alone is listed as "Vol. No. ()" ⚠
    [OJS18](#ojs18). An issue file whose issue the journal already has
    leaves that issue as it is and adds the file's articles to it, with
    the line under "Warnings encountered:" and "Issue" "Existing issue
    with id {number} matches the given issue identification "…". This
    issue will not be modified, but articles will be added." {OJS}. A
    contributor with no Country in the file is imported without one, and
    the tab has no line about it (how a Country goes missing:
    [Contributors and
    affiliations](U41-contributors-and-affiliations.md#a16)). A file
    whose `<publication>` element has no internal ID imports behind an
    empty results tab, and public pages that list the item then fail ⚠
    [A34](#a34). <sup>f</sup> <sup>td18</sup> <sup>z</sup>
    <sup>q13</sup>
12a. **An unknown section.** On a journal or a preprint server, a file
    in which an article names a section the journal lacks (the file
    names it by its abbreviation, Rule 20) is refused whole, as Rule 11
    says. Under "Errors occured:" and "Generic Items" the tab reads:
    - "Nothing was imported because the section "{abbreviation}" of
      the article "{title}" does not exist." for a section the journal
      lacks;
    - "Nothing was imported because the article "{title}" does not
      have a section." for an article the file gives no section (Rule
      16b).

    On a preprint server both lines say "the preprint" for "the
    article". Nothing from the file is imported, the articles before
    that one included, and the Dashboard and the export list read as
    before. The command line prints the same lines (Rule 20b). A
    monograph naming a series the press lacks is imported instead, with
    "Warnings encountered:" and the line "Unknown series {path}", and
    the press gains that series with the file's title [OMP3](#omp3).
    <sup>f</sup> <sup>td18</sup>
12b. **A contributor with no email.** A contributor whose email the
    file leaves empty is imported without one, and the tab has no line
    about it. On the copy's contributors list, that contributor's
    "Edit" window refuses "Save" until an email is typed
    ([Contributors and affiliations](U41-contributors-and-affiliations.md)).
    A file that leaves the email out altogether does not match the
    format and is refused whole (Rule 11). <sup>z</sup> <sup>q13</sup>
12c. **A contributor role the journal lacks.** The file names each
    contributor's role by its name, such as "Author" or "Translator".
    When the journal has no role of that name, the whole file is
    refused, as Rule 11 says. Under "Errors occured:" the tab reads
    "Process failed to parse authors", then "The import file includes an
    author '{name}', with the user group '{role}'. There is no user
    group defined in the destination installation with a user group with
    this name.". The same file imports once the journal has a role so
    named (Settings › Users & Roles › "Roles"). <sup>z</sup>
    <sup>q11</sup>
13. **No file, or not an XML file.** "Import" pressed before any file
    is up adds no results tab and changes nothing. <sup>td5</sup> A file
    that is not XML at all ends as a failed import (Rule 11): its
    "Errors occured:" line names the "Native XML issue import" on a
    journal and the "Native XML submission import" on a press and a
    preprint server, and its "Validation errors:" read "Start tag
    expected, '<' not found" and "The document has no document
    element.". <sup>td6</sup>

**Native XML Plugin: exporting**

14. <a id="export-list"></a> **The export list.** "Export Articles"
    ("Export", "Export Preprints") lists every submission of the
    journal, in any stage and any state, 100 to a page with page links
    under the list when there are more. The list runs newest first by
    submission date and time, and submissions sharing that date and time
    have no set order among them: past one page, a page can repeat a
    submission another page showed and leave another out ⚠ [A24](#a24).
    The search box narrows the list as soon as the typing stops, with no
    Enter. It finds the letters typed inside a title's or an author's
    words and a submission's number; several words list the submissions
    that hold any of them. Enter, pressed there, starts an export or
    empties the box ⚠ [A35](#a35), and a word typed there makes the page
    ask about unsaved changes when it is left ⚠ [A36](#a36). "View" on a
    line opens that submission's workflow screen or, for an unfinished
    submission, "Make a Submission" on its first step. <sup>g</sup>
14a. **Filters.** "Filters" opens the panel of Fields beside the list.
    Filters of different groups narrow each other (the sections do so on
    a journal only ⚠ [OPS1](#ops1)), and two stages list the submissions
    of either. A published submission is listed under the stage it was
    published from, normally "Production". <sup>g</sup> <sup>q14</sup>
15. **Select All.** "Select All" ticks every line on the page and then
    reads "Select None", which unticks them all. With an empty list the
    button cannot be pressed. <sup>g</sup>
15a. **More than one page.** With more submissions than one page shows,
    "Select All" ticks the page's lines and keeps reading "Select All",
    and a second press unticks nothing. Only the page on screen is
    exported: a submission ticked on page 1 is left out when the export
    is pressed on page 2, and "Select All" on page 2 replaces page 1's
    ticks. A tick that a search hides is left out as well, and "Select
    None", which then stands over lines with no tick, clears it unseen
    ⚠ [A11](#a11). <sup>g</sup>
16. **Exporting.** "Export Articles" ("Export Submissions", "Export
    Preprints") adds a tab named "Export Submissions Results" and opens
    it: "The export completed successfully. Download the exported file
    from the button below." and a "Download Exported File" button, which
    downloads the file, an .xml file holding the ticked submissions.
    Pressed with nothing ticked, the results tab opens empty, with no
    text and no button ⚠ [A12](#a12). <sup>h</sup> <sup>td10</sup>
16a. **Files the export leaves out.** When a ticked submission has files
    in a review round (its ["Files for
    Review"](U26-review-stage-and-rounds.md#review-files), on a press of
    an internal round too, a reviewer's uploads and the revisions) or a
    discussion, the results tab also lists, under "Warnings
    encountered:" and "Submission", one line for each: "The submission
    file {number} was skipped because it is attached to a record that
    will not be imported, such as a review assignment or discussion.",
    naming the file by its number alone. An article's uploaded JATS XML
    file {OJS} is left out with a line of its own ⚠ [OJS19](#ojs19). The
    exported file still downloads, without those files. <sup>h</sup>
16b. **A section with no abbreviation** {OJS OPS}. When a ticked
    article's section has no "Abbreviation", the results tab also
    lists, under "Warnings encountered:" and "Publication", "The
    article "{title}" was exported without a section because its
    section "{section}" does not have an abbreviation. Add an
    abbreviation to the section and export the article again." On a
    preprint server the heading is "Preprint" and the line reads "The
    preprint "{title}" was exported without a section because its
    section "{section}" does not have an abbreviation. Add an
    abbreviation to the section and export the preprint again." The
    file still downloads, but names no section for that article, so
    its import is refused (Rule 12a). Once an abbreviation is typed in
    the section's "Edit" window (Settings › Journal › "Sections") and
    saved, the export lists no such line and the file names the section
    by it. That window refuses "Save" with the box empty
    ([Sections](U17-sections.md)); such a section can come from an
    earlier version of the application, created or imported there. A
    section abbreviated "0" gets the same line and the same file
    ⚠ [A29](#a29). <sup>h</sup>
17. **One download.** Each export's file downloads once: a second press
    of the same "Download Exported File" downloads nothing and opens a
    blank white page (the browser's Back returns to the tool). Choosing
    the results tab again, from another tab, runs the export again, and
    its button then downloads a new file. <sup>h</sup> <sup>td9</sup>
18. **Exporting issues** {OJS}. "Export Issues" lists every issue of the
    journal once, published or not, in the order they were created or in
    none, published and unpublished mixed ⚠ [OJS10](#ojs10). "Items"
    counts the published and scheduled articles in each. Ticking issues
    and pressing "Export Issues" adds a tab "Export Issues Results" that
    works as Rule 16, its file holding the issues with their articles; a
    tick made on another page of the list is left out ([A11](#a11)).
    Pressed with nothing ticked, the tab opens empty, as in Rule 16
    ([A12](#a12)). An issue holding an article whose section has no
    abbreviation exports with Rule 16b's line for that article, and its
    file lists that section by its title alone, so a journal with no
    section of that title refuses the file (Rule 18a). <sup>i</sup>
    <sup>td11</sup>
18a. **Importing an issue with a new section** {OJS}. An issue file
    lists the sections of its articles, each with its title and its
    abbreviation. A section is the journal's own when the abbreviation
    is one of its sections', whatever title the file gives, and nothing
    says the titles differ. A section whose abbreviation the journal
    lacks is created, and the journal gains it, even when the journal
    has one of the same title: "Articles" abbreviated "OTH" makes a
    second "Articles". One with no abbreviation, or no title, refuses
    the whole file, as Rule 11 says, with "Nothing was imported because
    the section "{title}" in the issue "{issue}" does not have both a
    title and an abbreviation." ({title} is the abbreviation for a
    section with no title, and {issue} reads like "Vol. 7 No. 1
    (2026)"); neither the issue nor the section is created. A section
    with no abbreviation whose title is one of the journal's sections is
    taken as that section, and the issue imports. A new section
    abbreviated "0" is refused as one with none ⚠ [OJS15](#ojs15). A
    file whose section gives no abstract word count is refused with a
    PHP error, though the format lets it be left out ⚠ [OJS20](#ojs20).
    <sup>i</sup>
19. **A press's ONIX reminder** {OMP}. While any of the press's
    "Press Publisher Name", "Geographical Location", "Publisher Code
    Type" and "Publisher Code" is blank, the "Export" tab opens with
    "This press is missing some required information for ONIX metadata
    used in this export. Please go to Press Settings and fill in the
    missing details.", "Press Settings" a link to Settings › Press
    [OMP2](#omp2). <sup>j</sup> <sup>td12</sup>
20. **What the file carries.** Each submission's versions with their
    metadata, contributors (Rule 20c), galleys (publication formats on
    a press) and files, apart from the files of Rule 16a. Three parts of
    the metadata do not reach the imported copy, and nothing says so:
    the data availability statement (Rule 20a), the "Supporting
    Agencies" ⚠ [A37](#a37) and the categories ⚠ [A38](#a38). The
    files that a decision copied to a later stage keep a submission from
    being imported into another installation (Rule 11,
    [A33](#a33)). On a journal or a preprint server, each
    version names its section by the section's abbreviation: the
    journal it is imported into must have a section with that
    abbreviation, or the import is refused (Rule 12a). A version whose
    section has no abbreviation travels with no section, and its import
    is refused too (Rule 16b). A title's prefix comes back doubled: the
    imported copy of a submission whose "Prefix" (Publication ›
    "Title & Abstract") is "The" is titled "The The …" ⚠ [A20](#a20). A
    section that travels in an issue's file {OJS} leaves behind the words
    of its "Identify items published in this section as a(n)" box
    ⚠ [OJS16](#ojs16). Which identifiers travel is described in
    [Identifiers](U44-identifiers.md), and the references in
    [Citations & references](U42-citations-and-references.md).
    <sup>h</sup>
20a. **The data availability statement stays behind.** A version's
    "Data Availability Statement"
    ([Publication metadata](U40-publication-metadata.md), Rule 16) is
    not in the file. The imported copy has the field empty, and neither
    the export's results tab nor the import's says so.
    <sup>h</sup> <sup>q15</sup>
20b. **From the server's command line.** The Native XML Plugin also
    runs on the server, without the screens:
    - **Importing**: `php tools/importExport.php NativeImportExportPlugin import {file} {journal path} --user_name {username}`
      imports an XML file into the journal whose address carries that
      path, in the name of that account (the imported submission's
      activity log names it). Without `--user_name`, or with a name no
      account has, the import runs as the Site Administrator, and the
      tool does not say so. `-u` does what `--user_name` does; a name
      written without either is ignored. <sup>y</sup>
    - **Exporting**: `… export {file} {journal path} article {number}`
      (`monograph` on a press, `preprint` on a server) writes that
      submission to a file. The plural word takes several numbers
      (`articles {number} {number}`) and writes them to one file.
      <sup>y</sup>
    - **What it prints**: the export prints "The export completed
      successfully." with the lines of Rules 16a and 16b; the import
      prints the texts of Rules 10 and 11, except for a file that does
      not match the format. That file's offending lines ("- Line {n}
      Column {m}: …") come among the "Errors occured:" lines, with no
      "Validation errors:" list, and a PHP exception with its stack
      trace goes to the error output. Whatever the outcome, a failed
      import included, the tool ends with a success status. The export
      prints its success text even for a number that is none of the
      journal's submissions ⚠ [A39](#a39), and on a press and a preprint
      server the import prints a raw text key for a file that is not
      there ⚠ [A40](#a40). <sup>y</sup>

    A journal's published article and a server's published preprint
    export and import this way. On a press, a file with any book that
    has a publication format fails to import ("The process failed.
    Check below for errors/warnings."), and nothing is imported; once
    the press's four ONIX details (Rule 19) are filled, the export of
    such a book fails the same way and writes no file ⚠ [OMP6](#omp6).
    <sup>y</sup>
20c. **Contributors in the file.** Each contributor travels with its
    role, names, affiliations, country, email, ORCID iD, website and
    biography, and the imported copy has each with the role of the same
    name (Rule 12c). Four things are lost, with no results line: the
    "Preferred Public Name", the "Competing Interests" statement ⚠
    [A41](#a41), the ORCID iD's verification (the copy's public page
    shows the iD with "(unauthenticated)"), and the choice made under
    "Publication Lists", which is ticked for every contributor of the
    copy ([Contributors & affiliations
    A49](U41-contributors-and-affiliations.md#a49)). <sup>z</sup>
    <sup>q11</sup>

**Users XML Plugin** {OJS OMP}

21. **Its tabs.** "Import Users" (open first) and "Export Users"
    (Fields). <sup>k</sup>
22. **Importing.** After a file is up in "File" (as Rule 8), "Import
    Users" adds a tab "Results" and opens it. When no user raised a
    problem, it reads "The import completed successfully. Users with
    usernames and email addresses that are not already in use have been
    imported, along with accompanying user groups.". When any user
    raised a problem, it reads "Import/Export errors:" with one line per
    problem (Rules 22c–25) and no success sentence. Users without a line
    were imported all the same, and so were those whose line says one of
    their roles "has not been imported" (Rules 22c, 24), who are
    imported without that role. The password lines of Rule 25 do not
    always say which users were imported. A user skipped for the
    mismatch of Rule 23 whose password is stored another way gets two
    lines, the one ending "The user has been imported." first and the
    mismatch line after it; no account is made and no email goes out. An
    account that already exists whose password in the file is plain and
    too short gets "…has a plain password that is not valid. The user
    has not been imported.", though the file's roles are added to it and
    its own password still signs in ⚠ [A15](#a15). <sup>k</sup>
    <sup>l</sup>
22a. **A file the import cannot read.** A file that does not match the
    format (a user with no password, an unknown element, another kind of
    document, a file that is not XML) adds a "Results" tab that stays
    empty: nothing is imported and nothing says why ⚠ [A13](#a13). So
    does a file that leaves out the masthead choice of Rule 24a for a
    role it gives a user, as a file from a 3.4 installation does, or,
    for a role it defines, the masthead choice or the "Show role title
    in contributor list" one. <sup>k</sup> <sup>q16</sup>
22b. **Importing the file again.** After an import the box keeps the
    file's name and "Change File", and pressing "Import Users" again
    imports the same file into a new "Results" tab (the accounts it
    created are then existing accounts, Rule 23). Going back to an
    earlier "Results" tab from another tab, or closing the one showing
    when another is left, also imports that tab's file again, and gives
    back a role the manager has ended meanwhile ⚠ [A42](#a42). With no
    file up, "Import Users" still adds a "Results" tab, reading "Please
    upload a file under "Import" in order to continue."; each press adds
    another. A file that is up but not imported is dropped on leaving
    the page, as in Rule 8. <sup>k</sup>
22c. **A role's dates.** A role's start and end dates may be written
    in any of the usual ways, and each is read as that day, at the time
    it gives or else at the day's start:
    - digits alone: "2024-01-05", "2024-1-5", "5.1.2024" (read day
      first, as 5 January) or the week date "2024-W01-5" (week 1,
      day 5);
    - with a time: "2024-01-05 09:30", "2024-01-05 09:30:00" or
      "2024-01-05T09:30:00";
    - in words: "Fri, 05 Jan 2024 09:30:00 +0000" or "Friday, January
      5, 2024". <sup>l</sup>

    A date with slashes is read month first, unlike one with dots:
    "05/01/2024" is 1 May, and "13/13/2024" is refused. A month alone
    ("2024-01") is its first day, a year alone ("2024") is refused, and
    an offset such as "+02:00" is ignored: the time is kept as written.
    Two spellings of the same day and time are the same date: a role
    imported from "2027-06-01" and then from "2027-06-01 00:00:00" is
    the one held (Rule 24). An empty start or end date counts as none
    (Rule 24b). <sup>l</sup> A role is not given when its dates cannot
    stand, and the "Results" tab reads "Import/Export errors:" with a
    line for it:
    - a start or end date that is not a calendar date, such as "soon",
      "tomorrow", "2027-02-30", "0000-00-00 00:00:00", the bare number
      "1704447000", or "Mon, 05 Jan 2024 09:30:00 +0000", a weekday
      the date does not fall on (5 January 2024 was a Friday): "The
      role "{role}" of the user "{username}" has not been imported
      because "{date}" is not a valid date.";
    - a start date not before its end date, that is the same moment
      (even written two ways, such as "2027-01-01" and "2027-01-01
      00:00:00") or a later one: "The role "{role}" of the user
      "{username}" has not been imported because its start date is not
      before its end date.".

    Either way the user's account is created with the file's other
    roles, and the users listed after it are imported. An account whose
    only role was refused is created and signs in, but holds no role in
    the journal, so Settings › Users & Roles › "Users" does not list it.
    <sup>l</sup>
22d. **A user with no registration date, or an empty name.** The format
    lets a file leave out a user's registration date. When a user the
    import would create has none, or an empty one, the import stops at
    that user: the "Results" tab stays empty, the users listed before it
    are imported with their roles, and it and the users after it are
    not. For an account that already exists it does not matter. The
    import stops the same way at a user whose given name is there but
    empty ⚠ [A21](#a21). <sup>l</sup>
23. <a id="users-matching"></a> **Which accounts.** Each user in the
    file is matched on username and email together:
    - neither is in use on the installation: a new account is created
      with the file's name, email, username and other details. An
      affiliation the file gives in several languages is kept only in
      the one written first, even when another is the journal's own
      language ⚠ [A43](#a43), and the file has no place for the person's
      "Preferred Public Name"; no line says so <sup>q17</sup>;
    - both belong to the same existing account: that account is kept as
      it is, and only the file's roles are added to it (Rule 24);
    - they belong to two different accounts, or one is in use and the
      other not: the user is skipped, with the line "The username
      "{username}" and the e-mail "{email}" do not match to the one and
      the same existing user.". <sup>l</sup>
24. **Roles.** Each role the file names for a user is given in this
    journal when the journal has a role of exactly that name, in any of
    the journal's languages. A users file also holds a list of role
    definitions; an export writes every role of its journal there. A
    role the file defines and the journal has under no name is added to
    the journal, with the file's level, stages and choices, and given to
    the users the file names for it; it is added even when no user of
    the file holds it. Settings › Users & Roles › "Roles" then lists it,
    and nothing in "Results" says so. A name the file gives a user
    without defining it, and the journal lacks, is passed over silently.
    <sup>l</sup>

    A role the user already holds in this journal for a period that
    overlaps the file's is not given again:
    - when the file's period is the one held, whether that role has
      begun or starts on a later date (or the file gives the role no
      start date and no end date, and the held role has begun and not
      ended), nothing is said, so the same file
      imported again, by a second press of "Import Users" or uploaded
      again, gives no role twice;
    - when the file's period has its own start date and differs from
      the held one, the "Results" tab reads "Import/Export errors:" with
      the line "The role "{role}" of the user "{username}" has not been
      imported because the user already holds this role in an
      overlapping period."; the line names the role, not the period.
      <sup>l</sup>

    Two more cases, for a file that gives the role no start date (an end
    date already past: Rule 24b):
    - no dates at all, while the user holds the role from a later date:
      the overlap line;
    - an end date still to come: nothing is said and nothing given when
      the held role has begun and has no end, the same end or a later
      one; the overlap line when the held role ends sooner. When the
      held role starts on a later date, the overlap line shows if the
      file's end comes after that start; otherwise the role is given
      beside it, from the day of the import to the file's end.
      <sup>l</sup>

    A period that overlaps none the user holds, such as an earlier,
    ended one, is given beside the held role. An ended role that a
    users import on a 3.5.0 release stored with the day of that import
    as its start, after its end, is not counted as held: importing that
    file again after the update gives the role a second time
    ⚠ [A23](#a23). Such a role is bad data the import leaves as it
    is: "Export Users" writes it with its stored dates, and importing
    that file passes it over, the "Results" tab reading "The role
    "{role}" of the user "{username}" has not been imported because its
    start date is not before its end date."; it is corrected in the
    database. <sup>l</sup>
24a. **The masthead choice.** The file's masthead choice for each role
    is kept. A role the file marks as not appearing reads "Does not
    appear on the masthead" on the user's roles page ("Edit" on the
    user's row of Settings › Users & Roles › "Users"), and "Editorial
    Masthead" does not list the person for it. A reviewer role is kept
    as appearing, whatever the file says. The roles page offers no
    choice for it, and its words follow the journal's "Enable listing
    of reviewers on the masthead" (Settings › Website › "Appearance" ›
    "Editorial Masthead";
    [Journal identity & about pages](U07-journal-identity-and-about-pages.md),
    Settings bullet 3): "Appear on the masthead" while it is ticked,
    "Does not appear on the masthead" while it is not, as on a new
    journal. An export writes each role's own choice, and a reviewer
    role's as appearing. <sup>l</sup> <sup>td14</sup>
24b. **The start date.** The file's start date for each role is kept:
    "Start Date" on the user's roles page reads it, and so does the
    "Users" list for a role with no end date (that list shows no role
    that has one: [Users management](U53-users-management.md), Rule 3a).
    A role the file gives no start date starts on the day of the
    import, unless its end date in the file has already passed: then it
    has no start date, the user's roles page reads "---" under "Start
    Date" with the end date beside it, and "Editorial History" lists it
    with the end year alone (such as "– 2020"). "Export Users" downloads
    such a role with its end date alone, and that file imported back
    into the same journal finds the role already held (Rule 24):
    nothing is added, and the "Results" tab says nothing about it. A
    role the file gives a start date and an end date already past is
    listed on "Editorial History" with the file's years (such as "2019
    – 2020"). <sup>l</sup> <sup>td14</sup>
25. **Passwords.** What happens to the password the file gives: <sup>l</sup>

    | In the file | Outcome |
    |-------------|---------|
    | plain text, at least the site's minimum length (Settings bullet 8) | the account signs in with it |
    | plain text, shorter, or empty | the line "The imported user "{username}" has a plain password that is not valid. The user has not been imported."; the account is created all the same, and no password signs in to it ⚠ [A4](#a4) <sup>td13</sup> |
    | a bcrypt hash at cost 12, the way this installation stores passwords | on a server whose PHP is older than 8.4, it counts as stored another way (the next row and the paragraph below) ⚠ [A16](#a16) |
    | stored another way, for a new account | a new password is made, the account must change it at its first sign-in, the "Journal Registration" email ("Press Registration" on a press) sends it to the account's address, and the line reads "The imported user "{username}" password could not be imported as is. A new password is been send to the user email. The user has been imported."; on a server whose PHP is older than 8.4, a bcrypt hash at cost 10, that PHP's default, is kept instead, with no line and no email, and the account signs in with it ([A16](#a16)) |

    - A user with no password in the file at all makes the whole file
      fail (Rule 22a).
    - For an account that already exists (Rule 23, second case), a
      password stored another way changes nothing: no email goes out and
      the account's own password still signs in, although the results
      read the last row's line, saying a new password was sent
      ⚠ [A15](#a15).
    - On a server with PHP 8.4 or later it is the other way round for a
      bcrypt hash: at cost 12 the account signs in with the original
      password, and at cost 10 it counts as stored another way.
      <sup>php84</sup>

26. **The users list.** "Export Users" lists every account that is not
    disabled and holds a role in the journal that has begun and not
    ended, with paging under the list. Left out are:
    - an account whose only role here has ended;
    - an account whose only role starts on a later date (given by an
      invitation or a users import): "Search" does not find it, though
      Settings › Users & Roles › "Users" lists it ⚠ [A22](#a22);
    - a disabled account: it is not found by "Search" and not in the
      file, though Settings › Users & Roles › "Users" lists it. <sup>m</sup>

    After an import on the same page, the list is still the one the page
    opened with: the accounts that import has just made are missing from
    it until the list is searched for them or the page is opened again ⚠
    [A28](#a28). "Search" at the list's top right shows the filter of
    Fields; "Search" there narrows the list to the accounts in which
    every word typed appears in the name, username, email, affiliation,
    biography, ORCID iD or reviewing interests, or in the name of a role
    the account holds or has held here, and, when a role is chosen, to
    those that hold it. <sup>m</sup>
27. **Exporting users.** "Export All Users" opens a window titled
    "Confirm" that asks "Are you sure you wish to export all users?":
    "OK" downloads an .xml file of every account of Rule 26's list, a
    search left aside, with their roles in this journal, and the window
    stays open over the list, still asking, its "OK" and "Cancel" both
    greyed out, until Escape or a press beside it closes it ⚠
    [A27](#a27). <sup>q18</sup> "Cancel" pressed before "OK" closes the
    window and nothing downloads. Ticking rows and pressing "Export
    Users" downloads the file for the ticked accounts only; a tick made
    on another page of the list, or before a search, is left out ⚠
    [A11](#a11). With no row ticked, "Export Users" leaves the tool for
    a blank page, and nothing downloads ⚠ [A14](#a14). <sup>m</sup>
    <sup>td15</sup>
28. **Moving roles between journals.** A file exported from one
    journal and imported into another journal of the same installation
    gives the same accounts, unchanged, the roles of the same names in
    the second journal (Rule 23, second case), with the first journal's
    masthead choices and start dates (Rules 24a, 24b); the roles that
    only the first journal has come along (Rule 24). It sends no
    email. An account that already holds one of the file's roles in the
    second journal keeps it as it is; when that role started there at
    another time than the file's, as with a manager of both journals,
    the results read the overlap line of Rule 24 for it. Some accounts
    get the line of Rule 25's last row as well, though every password is
    unchanged ([A15](#a15)): <sup>l</sup>
    - with PHP older than 8.4 on the server, every account of the file
      ([A16](#a16)) <sup>l</sup>;
    - with PHP 8.4 or later, an account whose stored password is not a
      bcrypt hash at cost 12, as with a throwaway account before its
      first sign-in. <sup>php84</sup>

**PubMed XML Export Plugin** {OJS}

29. **Its tabs.** "Settings" (open first), "Export Articles" and
    "Export Issues" (Fields). An Editor or a Production Editor whose
    "Permit changes to Settings" is unticked finds "Settings" on
    "Loading" for good ⚠ [OJS17](#ojs17). <sup>n</sup>
30. **The NLM title.** "Save" on the Settings tab stores "NLM Title
    Abbreviation" and shows the notice "Your changes have been saved.".
    The exported file names the journal by that abbreviation, or by the
    journal's name while the box holds none, never saved or saved empty.
    An unsaved change behaves as Rule 35a says. <sup>n</sup>
    <sup>td16</sup> <sup>f-ojs3</sup>
31. **Exporting articles.** The list is the one of Rules 14 to 15a, and
    a tick on another page, or hidden by a search, is left out there too
    ([A11](#a11)). "Export Articles" checks the file against PubMed's
    format, a copy of which comes with the tool, so the check needs no
    other website; the file still names NLM's address for the format. A
    file that passes downloads at once, with no results tab. One that
    fails leaves the tool for a page listing "Validation errors:" and,
    under "Invalid XML:", the file's text, and the server fails behind
    that page ⚠ [OJS14](#ojs14); no file downloads, and nothing skips
    the check. <sup>n</sup> <sup>td17</sup> <sup>x</sup> The check
    refuses:
    - every file of a journal with neither "Print ISSN" nor "Online
      ISSN" saved (Settings › Journal › "Masthead"), as PubMed's format
      requires an ISSN; <sup>q19</sup>
    - a submission that is in no issue. The list offers submissions at
      every stage, but such a one has no volume, issue or publication
      date, and every article ticked beside it is refused with it:
      "Select All" on a journal with one such submission downloads
      nothing ⚠ [OJS21](#ojs21); <sup>f-ojs21</sup>
    - an export with nothing ticked, which holds no article ("Element
      ArticleSet content does not follow the DTD, expecting (Article)+,
      got"). Enter pressed in the search box can send one ⚠ [A35](#a35).
      <sup>n</sup>
31a. **Copyright and competing interests.** For each article,
    the PubMed file made on either export tab or from the command line
    (Rule 32a) also gives:
    - its copyright line, worded in the article's language ("Copyright
      (c) {year} {holder}" in English, "© {holder} {year}" in French;
      "CopyrightInformation" in the file), when it has a Copyright Year
      and, in that language, a Copyright Holder ([Publication
      metadata](U40-publication-metadata.md)); with either missing, the
      file has no such line. An article in a language other than the
      journal's primary one has no such line when its Copyright Holder
      was filled in at publishing from "Author" (Settings › Distribution
      › License) ⚠ [→ Publication metadata
      A42](U40-publication-metadata.md#a42);
    - its contributors' "Competing Interests" statements
      ([Contributors & affiliations](U41-contributors-and-affiliations.md)),
      in one entry ("CoiStatement"): "{name}: {statement}" for each
      contributor who has one in the article's language, as plain text,
      each contributor starting a new line. A contributor without one is
      left out; when nobody has one, so is the entry.
      <sup>n</sup> <sup>q20</sup>
32. **Exporting issues.** The issue list is the one of Rule 18; "Export
    Issues" makes the PubMed file of the ticked issues' published and
    scheduled articles and checks it as Rule 31 says. An article only
    assigned to the issue is left out; an issue with no other, ticked
    alone, is refused as an export with nothing ticked is. An article
    whose "Date Published" is empty takes the issue's "Date Published".
    Where the issue has none either, as is usual before it is published
    ([Publish schedule &
    versions](U49-publish-schedule-and-versions.md)), the article has no
    publication date in the file, and the whole file fails the check:
    the "Validation errors:" page reads "Element Journal content does
    not follow the DTD, expecting (PublisherName , JournalTitle , Issn ,
    Volume? , Issue? , PubDate), got (PublisherName JournalTitle Issn
    Volume Issue)", and nothing downloads. "Export Articles" with that
    article ticked is refused the same way. <sup>n</sup> <sup>q22</sup>
32a. **From the server's command line.** The PubMed tool runs on the
    server too:
    - `php tools/importExport.php PubMedExportPlugin {file} {journal path} articles {number} …`
      writes the PubMed file of the articles with those submission
      numbers, checked as Rule 31 says. When the file passes, the tool
      prints nothing. When it fails, the tool prints "Validation
      errors:", the errors, "Invalid XML:", the file's text and "Could
      not convert selected objects.", and writes no file. A number the
      journal lacks is left out without a word beside a good one; alone,
      like another journal's article, it gives the refusal of an export
      with no article.
    - `… issue {number}` (the ID of any issue, published or not:
      [Issues](U50-issues.md), Rule 21) stops with a PHP error, writing
      no file, and so does `issue` with no number ⚠ [OJS13](#ojs13). An
      ID the journal lacks prints "ERROR:" and "No issue matched the
      specified issue ID "{number}"."
    - With neither `articles` nor `issue`, it prints its usage. A journal
      path that does not exist prints "ERROR:", the raw text key
      "##plugins.importexport.pubmed.error.unknownJournal##" and the
      usage ([OJS13](#ojs13)).

    Like the screens, it needs no other website. <sup>n</sup>
    <sup>f-ojs13</sup>

**DOAJ Export Plugin** {OJS}

33. <a id="doaj-plugin"></a> **Always there.** The Tools list of every
    journal shows "DOAJ Export Plugin", and nothing takes it off: on
    Settings › Website › "Plugins" it sits under "Import/Export
    Plugins", ticked, its box not pressable (Rule 3), and "Generic
    Plugins" has no DOAJ row. <sup>o</sup> <sup>q1</sup>
34. **Its tabs.** "Settings" (open first) and "Articles". An Editor or a
    Production Editor whose "Permit changes to Settings" is unticked
    finds "Settings" on "Loading" for good ⚠ [OJS17](#ojs17).
    <sup>q</sup> <sup>q2</sup>
35. **Settings.** "Save" stores "DOAJ API Key" and the automatic-deposit
    box and shows "Your changes have been saved.". Nothing on the tab is
    required. <sup>p</sup> <sup>q2</sup>
35a. **Unsaved settings** (the PubMed and the DOAJ Settings tabs). With
    a box changed and not saved, pressing another tab asks "The data on
    this form has changed. Do you wish to continue without saving?": its
    "Cancel" stays on Settings, "OK" opens the other tab, and the typed
    text is still in the box on return, unsaved. Leaving the page (a
    side-menu link, the browser's Back, a reload) makes the browser ask
    whether to leave; staying keeps the typed text, leaving loses it. A
    reload or a typed address while the caret is still in the changed
    box asks nothing. The form's own "Cancel", under the form, does
    nothing but switch those questions off: the typed text stays and
    nothing is saved. Both forms end with "Required fields are marked
    with an asterisk: *", though no field is required ⚠ [OJS5](#ojs5).
    <sup>p</sup>
36. <a id="doaj-list"></a> **The Articles list.** It lists the
    journal's published articles only, 25 rows to a page by default
    ("Items per page" offers 10, 25, 50, 75 and 100), with page links
    under the list when they fill more than a page and a line counting
    the rows ("1 - 3 of 3 items"). A tick is dropped when another page
    of the list opens, so "Export" and "Mark registered" take the ticks
    of the page shown alone ⚠ [A11](#a11). "Author; Title" reads the
    first author's family name, with "et al." when there are more, then
    the title, and opens the article's workflow screen. "Issue" names
    the article's issue and opens that issue's window, with the "Table
    of Contents", "Issue Data" and "Issue Galleys" tabs of Issues ›
    "Edit", headed "DOI Plugin Settings" ⚠ [OJS1](#ojs1). A change saved
    there on "Issue Data" changes the issue, and the list shows its new
    name at once; closing the window with a change unsaved asks "The
    data on this form has changed. Do you wish to continue without
    saving?". <sup>q</sup> <sup>td20</sup>

    Every article published on screen is in an issue. A Native XML
    import can bring in a published one with none (Rule 10a), and from
    then on the list never loads for any article: it reads "Loading",
    and nothing says why. Unpublishing that article brings the list
    back. <sup>q21</sup>
36a. **The filter.** The filter of Fields narrows the list by title or
    authors, issue and status. On a PostgreSQL installation (MySQL is
    not checked) its text search matches letter case as typed: "Okapi"
    finds "Okapi forest census", "okapi" finds nothing ⚠ [OJS6](#ojs6).
    "Article Title" finds any part of a title but its prefix: "Heron"
    finds "The Heron wading depth", "The Heron wading depth" finds
    nothing. "Authors" finds an author's given and family name typed
    whole, as in "Ada Lovelace"; "Lovelace" alone finds nothing.
    <sup>q</sup> <sup>q3</sup>
37. **Statuses.** "Status" reads "Not Deposited" until one of Rules
    41–43 changes it to "Marked registered" or "Registered". Nothing in
    the list shows a deposit that failed: such an article goes on
    reading what it read before. <sup>q</sup> <sup>q3</sup> <sup>q5</sup>
38. **The buttons.** Under the list sit "Validate XML before the export
    and registration." and the buttons "Export" and "Mark registered";
    while an API key is saved, "Register" comes first. After the key is
    saved or cleared, the change shows once the tool is opened again.
    <sup>r</sup>
39. **Nothing ticked.** Any of the buttons pressed with no row ticked
    leaves the tool: the server fails, and the browser shows a blank
    page or its own error page (in Chromium "This page isn’t working",
    "HTTP ERROR 500"). Nothing says to tick a row, and only the
    browser's Back leads to the tool. <sup>r</sup> <sup>q4</sup>
40. **"Export".** It downloads the DOAJ file of the ticked articles; the
    statuses do not change. With "Validate XML before the export and
    registration." ticked, the file is first checked against DOAJ's
    format, whose list of language codes comes with the tool, so the
    check needs no other website; the file still names DOAJ's address
    for the format. A file that passes downloads. One that does not
    meet the format is not downloaded: a page lists "Validation
    errors:" and, under "Invalid XML:", the file's text, with no menu
    and no link back to the tool. An article in a language missing from
    DOAJ's list, such as Upper Sorbian, is refused this way, and so is
    the whole file when other articles are ticked with it. With the box
    unticked, the file downloads unchecked. <sup>r</sup> <sup>td19</sup>
41. **"Mark registered".** It returns to the tab with the ticked rows
    reading "Marked registered", for a journal that registered them with
    DOAJ some other way. No notice shows. <sup>r</sup> <sup>q4</sup>
42. **"Register".** It sends the ticked articles to DOAJ there and then,
    one after another, and returns to the tab once DOAJ has answered for
    each. It checks nothing first, "Validate XML before the export and
    registration." ticked or not ⚠ [OJS8](#ojs8).
    - When DOAJ takes them all, the rows read "Registered" and the
      notice reads "Registration successful!". <sup>q6</sup>
    - For each article DOAJ refuses, an error notice reads "Deposit was
      not successful! The DOAJ API returned an error: '…'.", with the
      answer inside the quotes, and the row reads what it read before.
      The notice gives neither the article's title nor its ID and is
      gone within about six seconds, and the list shows no failure
      (Rule 37). Articles DOAJ took in the same press read "Registered",
      and no notice says so. <sup>q6</sup>
    - When the installation cannot reach DOAJ at all, the same notice
      shows for each ticked article, the connection's own error inside
      the quotes, and the rows do not change. <sup>u</sup> <sup>q5</sup>

    A row that reads "Registered" or "Marked registered" can be ticked
    and sent again. <sup>u</sup>
43. **Automatic deposit.** Once a day (no screen starts it; run by
    hand <sup>s</sup>), for a journal with an API key saved and the
    automatic-deposit box ticked, the installation sends DOAJ every
    published article of the journal that reads "Not Deposited". One
    DOAJ takes then reads "Registered". One it refuses, or that cannot
    be sent because DOAJ is out of reach, goes on reading "Not
    Deposited" and is sent again the next day; the reason is only in
    the task's log ([System administration & jobs](U61-system-administration.md),
    Rule 23), which has the words of Rule 42's notice and names neither
    the article nor the journal. A published article in no issue (Rule
    36) stops the task: the journal's other waiting articles, and those
    of journals created after it, are not sent, and the log only says
    that the task started. Nothing else is sent:
    - an article that reads "Marked registered" or "Registered",
      whatever changed in it since (Rule 44);
    - another journal's articles, unless that journal has its own key
      and its own box ticked;
    - an unpublished article. <sup>s</sup> <sup>q7</sup>
44. **A new version, or unpublishing.** Neither changes the status.
    An article that reads "Registered" or "Marked registered" reads the
    same once a new version of it is published, and the daily deposit
    does not send it again; "Register" does (Rule 42). While an article
    is unpublished it has no row on "Articles"; published again, its row
    is back with the status it had. <sup>t</sup> <sup>q8</sup>
45. **One row for each article.** An article has one row, whatever the
    number of its published versions, and what is exported or sent is
    its current version. The tool has no list of versions.
    <sup>q</sup> <sup>q8</sup>

## Side effects

- **An import adds to the journal.** A Native XML import creates the
  file's submissions (on a journal, also its issues), with their files,
  sections and contributors (Rule 10), once more at each further press
  of "Import", each choice of an earlier results tab and each "Close"
  that makes one show again (Rule 9); on a press it can also add a
  series (Rule 12a). It sends no email. <sup>f</sup>
- **A users import creates accounts, gives roles and adds to the journal
  the roles its file defines and the journal lacks** (Rules 23–24b); it
  sends the "Journal Registration" email ("Press Registration" on a
  press) only for Rule 25's last case, from the importing manager, with
  the journal's principal contact as the address to reply to. The
  template is "User Created" in Settings › Workflow › Emails ([Users
  management](U53-users-management.md), Side effects). <sup>l</sup>
- **Exports change nothing** in the journal; each makes a file
  (Rules 16, 18, 27, 31, 32, 40). <sup>h</sup>
- **DOAJ statuses** change on "Mark registered", on "Register" and with
  the daily deposit, and on nothing else (Rules 41–44). <sup>s</sup>
- **DOAJ receives the articles' metadata** that "Register" and the daily
  deposit send (Rules 42, 43). Unpublishing an article sends DOAJ
  nothing, and the tool offers nothing that removes an article there
  ⚠ [OJS12](#ojs12). <sup>x</sup>

## Settings that modify behavior

1. **"Permit changes to Settings"** {OJS OMP} (the Editor's and the
   Production Editor's "Edit" on Settings › Users & Roles › "Roles";
   ticked on both by default). The manager's own role has the same box,
   ticked and greyed out while it is the role that alone lets the
   signed-in manager in ([Roles configuration](U54-roles-configuration.md)),
   and a preprint server has no other manager-level role. Ticked or
   not, the role opens the Tools page and every tool (Actors);
   unticked, the "Settings" tab of the PubMed and DOAJ tools {OJS} never
   loads ⚠ [OJS17](#ojs17). <sup>a</sup>
2. **The "DOAJ Export Plugin" box** {OJS} (Settings › Website ›
   "Plugins", "Import/Export Plugins"): ticked and not pressable, so the
   Tools list always offers the tool (Rules 3, 33). <sup>o</sup>
3. **"DOAJ API Key"** {OJS} (the DOAJ Settings tab; empty). Empty: the
   Articles tab offers "Export" and "Mark registered"; saved: also
   "Register" (Rule 38), from the next time the tool is opened.
   <sup>r</sup>
4. **The automatic-deposit box** {OJS} (the DOAJ Settings tab;
   unticked). Ticked, with an API key saved: the daily deposit of
   Rule 43. <sup>s</sup>
5. **"DOI Versioning"**: a journal has no such setting, and the DOAJ
   tool lists articles, never versions (Rule 45). <sup>q</sup>
6. **"NLM Title Abbreviation"** {OJS} (the PubMed Settings tab; empty).
   Never saved or saved empty: the PubMed file names the journal by its
   name; saved: by the abbreviation (Rule 30). <sup>n</sup>
7. **The press's ONIX details** {OMP} ("Press Publisher Name",
   "Geographical Location", "Publisher Code Type", "Publisher Code" on
   Settings › Press › "Masthead",
   [Journal identity & about pages](U07-journal-identity-and-about-pages.md);
   blank on a new press). Any blank: the Native XML "Export" tab shows
   the reminder of Rule 19; all filled: no reminder, and a book with a
   publication format no longer exports from the command line (Rule
   20b, [OMP6](#omp6)). <sup>j</sup>
8. **"Minimum password length (characters)"** (Administration › "Site
   Settings" › "Site Setup" › "Settings",
   [Site settings](U60-site-settings.md); 6). A plain password in a
   users file shorter than it takes Rule 25's second row. <sup>l</sup>

## Cross-feature interactions

- **[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)**:
  the side menu's "Tools" entry and who sees it.
- **[Publication metadata](U40-publication-metadata.md)**: the
  "Permissions" tab of the Tools page (Rule 1), and the Copyright Holder
  and Copyright Year the PubMed file gives (Rule 31a).
- **[Contributors & affiliations](U41-contributors-and-affiliations.md)**:
  the "Competing Interests" statements the PubMed file gives (Rule 31a),
  and what of a contributor a Native XML file leaves behind (Rule 20c).
- **[Roles configuration](U54-roles-configuration.md)**: the journal's
  role names, which a Native XML file's contributors need (Rule 12c),
  the roles a users import adds (Rule 24), and the "Permit changes to
  Settings" box (Settings bullet 1).
- **[Plugins management](U62-plugins-management.md)**: the Plugins list,
  the "Import/Export Plugins" rows that cannot be switched off and the
  "Import/Export Data" links (Rules 3, 4, 33).
- **[DOIs](U45-dois.md)**: the Crossref and DataCite tools (Rule 6).
- **[Submissions dashboard](U23-submissions-dashboard.md)** and the
  workflow screen: where imported submissions show, and what "View" and
  the DOAJ list's titles open (Rules 10, 14, 36).
- **[Users management](U53-users-management.md)**: where imported
  accounts and roles show, and the "User Created" email (Rules 23–25).
- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md)**:
  the masthead listing imported roles (Rule 24a) and the press's ONIX
  details (Rule 19).
- **[Identifiers](U44-identifiers.md)** and
  **[Citations & references](U42-citations-and-references.md)**: what
  the Native XML file carries of identifiers and references (Rule 20).
- **[Issues](U50-issues.md)**: the issue window that the "Export
  Issues" list (Fields) and the DOAJ list (Rule 36) open.
- **[Publish schedule & versions](U49-publish-schedule-and-versions.md)**:
  publishing a new version and unpublishing, which leave the DOAJ
  status as it is (Rule 44).
- **[System administration & jobs](U61-system-administration.md)**: the
  daily task behind Rule 43 and its log.
- **[Site settings](U60-site-settings.md)**: the minimum password length
  (Settings bullet 8).

## Canonical scenarios

Scenario 2 runs on the seeded journal with ready accounts; every other
scenario runs on scratch journals (two where a file moves from one
journal to another) with throwaway accounts. <sup>sc</sup>

1. **The Tools page, its list and a tool's page**

   Given: Journal Manager of a scratch journal in a new journal's state,
   with an Editor whose role has "Permit changes to Settings" unticked
   {OJS OMP}.

   - **The Tools page**: press "Tools" in the side menu: a page headed
     "Tools" opens with two tabs, "Import/Export" (open) and
     "Permissions" (Rule 1).
   - **The list**: "Import/Export" shows one line per tool, its name a
     link, then a colon and its description (Rule 2; Fields). On a
     journal, these lines, in any order: "DOAJ Export Plugin": "Export
     article metadata to the Directory of Open Access Journals (DOAJ).",
     "DataCite Export/Registration Plugin": "Export or register
     issue, article, galley and supplementary file metadata in DataCite
     format.", "Crossref XML Export Plugin": "Export article metadata in
     Crossref XML format.", "Native XML Plugin": "Import and export
     articles and issues in OJS's native XML format.", "Users XML
     Plugin": "Import and export users", "PubMed XML Export Plugin":
     "Export article metadata in PubMed XML format for indexing in
     MEDLINE.". On a press: "Native XML Plugin": "Import and export books
     in OMP's native XML format.", "Tab Delimited Content Import Plugin":
     "Import submissions into presses from tab delimited data.", "Users
     XML Plugin": "Import and export users", "ONIX 3.0 Monograph Export
     Plugin": "Export monograph metadata in the ONIX 3.0 format". On a
     preprint server: "Crossref XML Export Plugin": "Export preprint
     metadata in Crossref XML format.", "Native XML Plugin": "Import and
     export submissions in OPS's native XML format.". The press's "Tab
     Delimited Content Import Plugin" link is not pressed here ⚠
     [OMP1](#omp1).
   - **A tool's page**: press "Native XML Plugin": its page opens headed
     "Native XML Plugin", with the trail "Tools" › "Native XML Plugin"
     above the heading and the tabs "Import" (open), "Export Articles"
     and "Export Issues" ("Import" and "Export" on a press, "Import" and
     "Export Preprints" on a preprint server). "Import" holds the box
     headed "Upload XML file to import", with "Upload File" and "Drag
     and drop a file here to begin upload", and the "Import" button.
     Press "Tools" in the trail: the Tools page shows again (Rules 4, 7;
     Fields).
   - **The Editor** {OJS OMP}: the Editor signs in: the side menu offers
     "Tools", which opens the same list, and "Native XML Plugin" opens
     its page (Actors rows 1–2; Settings bullet 1).
   - **"DOAJ Export Plugin" on the Plugins list** {OJS}: the Journal
     Manager opens Settings › Website › "Plugins": under "Import/Export
     Plugins" the box of "DOAJ Export Plugin" is ticked and cannot be
     pressed, and "Generic Plugins" has no DOAJ row. Press "Tools" in the
     side menu: the list still has its "DOAJ Export Plugin" line (Rules
     3, 33; Settings bullet 2).
   - **Control**: the journal's list has a "Users XML Plugin" line
     on a journal and a press, and none on a preprint server, whose list
     holds its two lines alone (Purpose; Fields). <sup>sc</sup>

2. **Roles kept off the Tools page**

   Given: the seeded journal's Section Editor, Copyeditor (Editorial
   Board Member on a preprint server), Reviewer (on a journal and a
   press), Author and Reader, each signed in in turn, and the addresses
   of the Tools page and of the "Native XML Plugin" page as the Journal
   Manager's browser shows them.

   - **Section Editor**: the side menu has no "Tools". Open the Tools
     page's address: the access-denied page reads "The current role does
     not have access to this operation.". Open the "Native XML Plugin"
     page's address: the same page (Actors rows 1–2).
   - **Copyeditor, Reviewer, Author and Reader**: each gets the same
     access-denied page at both addresses (Actors rows 1–2).
   - **Signed out**: open the Tools page's address in a browser where
     nobody is signed in: the Login page shows (Actors row 1).
   - **Control**: the Journal Manager opens both addresses: the Tools
     page with its "Import/Export" list, and the "Native XML Plugin"
     page (Actors rows 1–2). <sup>sc</sup>

3. **Exporting submissions**

   Given: Journal Manager of a scratch journal holding three
   submissions, "Okapi field notes", submitted, "Quokka survey", sent
   for review (on a press, for External Review) with one file under its
   round's "Files for Review" and one uploaded revision on that round (on
   a preprint server, submitted), and "Axolotl limb memory", published
   from "Production" (on a journal, in its published issue, beside an
   unpublished issue with nothing in it), and, on a press, a fourth,
   "Bison herd ledger", sent for Internal Review with one file in that
   round.

   - **The export tab**: on the "Native XML Plugin" page press "Export
     Articles" ("Export" on a press, "Export Preprints" on a preprint
     server): the list titled "Articles" ("Monographs", "Preprints"),
     with a search box and "Filters" at its top right, lists every
     submission of the given, each line a tick box, the title and "View";
     under the list sit "Select All" and "Export Articles" ("Export Submissions",
     "Export Preprints") (Rule 14; Fields).
   - **The ONIX reminder** {OMP}: the "Export" tab opens with "This press
     is missing some required information for ONIX metadata used in this
     export. Please go to Press Settings and fill in the missing
     details.", "Press Settings" a link to Settings › Press; a journal's
     and a preprint server's export tabs have no such line
     [OMP2](#omp2) (Rule 19; Settings bullet 7).
   - **"Select All"**: press "Select All": every line is ticked and the
     button reads "Select None". Press "Select None": every line is
     unticked (Rule 15).
   - **Exporting**: tick "Okapi field notes" and "Axolotl limb memory"
     and press "Export Articles" ("Export Submissions", "Export
     Preprints"): a tab "Export Submissions Results" opens, reading "The
     export completed successfully. Download the exported file from the
     button below." above "Download Exported File". Press "Download
     Exported File": an .xml file downloads, holding "Okapi field notes"
     and "Axolotl limb memory" (Rule 16).
   - **"Close"**: press the "Export Articles" tab ("Export", "Export
     Preprints") again, press "Select All", then "Select None", tick
     "Okapi field notes" and press "Export Articles" ("Export
     Submissions", "Export Preprints"): a second "Export Submissions
     Results" tab opens. Press its "Close": it goes, and the page shows
     the first "Export Submissions Results" tab, whose "Download Exported
     File" downloads an .xml file again. Press "Close" on that one: it
     goes, and the page shows "Export Issues" ("Export" on a press,
     "Export Preprints" on a preprint server) (Rules 15, 17; Fields).
   - **"Export Issues"** {OJS}: the tab lists both issues under the
     columns "Select", "Issue" and "Items", the published one with 1
     item and the unpublished one with 0. Tick the published issue and
     press "Export Issues": a tab "Export Issues Results" opens with the
     same sentence and "Download Exported File", which downloads an .xml
     file holding the issue with "Axolotl limb memory" (Rule 18; Fields).
   - **Files of a review round** {OJS OMP}: press the "Export
     Articles" tab ("Export" on a press), press "Select All", then
     "Select None", tick "Quokka survey" and press "Export Articles"
     ("Export Submissions"): a new "Export Submissions Results" tab
     reads "The export completed successfully. Download the exported
     file from the button below.", then "Warnings encountered:",
     "Submission" and two lines reading "The submission file {number} was
     skipped because it is attached to a record that will not be
     imported, such as a review assignment or discussion.", one with the
     number of the file under "Files for Review", one with the number of
     the revision. "Download Exported File" still downloads an .xml file.
     On a press, export "Bison herd ledger" alone the same way: its
     results tab has one such line, for the internal round's file (Rules
     15, 16a).
   - **"Filters"**: on the export tab press "Filters": a panel shows
     beside the list, holding under "Stages" "Submission", "Review",
     "Copyediting" and "Production" ("Submission", "Internal Review",
     "External Review", "Copyediting" and "Production" on a press,
     "Production" alone on a preprint server), under "Activity" "Days
     since last activity", and on a journal and a preprint server, under
     "Sections", one line per section (on a preprint server these are not
     pressed here ⚠ [OPS1](#ops1)). The days slider stands at 30, greyed
     out. Press the "+" button ("Add filter") beside it: the slider can be
     moved. Press the button again: the slider is greyed out again
     (Fields).
   - **The stages**: on a journal and a press, press "Review" ("External
     Review" on a press): only "Quokka survey" is listed. Press
     "Submission" too: "Okapi field notes" and "Quokka survey" are
     listed. Press "Production" too: "Axolotl limb memory", published
     from that stage, is listed with them. On a preprint server press
     "Production": all three are listed, the published one among them
     (Rule 14a).
   - **"View"**: press "View" on "Okapi field notes": its workflow screen
     opens (Rule 14).
   - **The search**: open the tool's export tab again and type kapi in
     the search box: only "Okapi field notes" is listed as soon as the
     typing stops. Empty the box and type Okapi Axolotl: "Okapi field
     notes" and "Axolotl limb memory" are listed. Empty the box and type
     the submission number of "Quokka survey": it is listed (Rule 14).
     Enter is not pressed here ⚠ [A35](#a35). When the page is then left
     and the browser asks about unsaved changes, answer that it may be
     left ⚠ [A36](#a36).
   - **Control**: the file downloaded under "Exporting" holds no "Quokka
     survey", which was not ticked (Rule 16). <sup>sc</sup>

4. **Importing submissions from another journal**

   Given: Journal Manager of two scratch journals A and B, both with the
   "Data Availability Statement" enabled
   ([Publication metadata](U40-publication-metadata.md)) and, on a
   journal, both with a published issue of volume 7, number 1, year 2026,
   B holding no submission and A three: "Okapi field notes", submitted,
   with one file, the data availability statement "Data on request from
   the station" and one contributor, whose Country is empty; "Puffin
   colony notes", submitted, with the contributors Ada Lovelace and Ben
   Okafor, Ben's role "Translator" ("Author" on a preprint server), his
   Country "Canada", his "Homepage URL" https://example.org/ben and his
   "Bio Statement" "Counts puffins."; and "Egret count", published (on a
   journal, in that issue), by Ada Lovelace, whose ORCID iD
   https://orcid.org/0000-0002-1825-0097 is verified; and, as files on
   the computer, an empty file named `empty.xml` and these Native XML
   files: an article placed in an issue of volume 99, number 9, year
   2099, which B lacks {OJS}; a monograph naming a series with the path
   "zzz" and the title "Zed Series", which B lacks {OMP}; a submission
   "Wombat notes" followed by an element the format does not know; a
   submission "Kea notes" whose contributor, Kea Moana, has the Country
   "Canada" and an email left empty; and a submission "Lemur notes" whose
   contributor, Lena Moss, has the role "Quokka Wrangler", which B lacks.

   - **A's file**: on A's "Native XML Plugin" page tick "Okapi field
     notes" on the export tab, press "Export Articles" ("Export
     Submissions", "Export Preprints"), then "Download Exported File": an
     .xml file downloads (Rule 16).
   - **An empty file**: on B's "Native XML Plugin" page, on "Import",
     press "Upload File" and choose `empty.xml`: the box reads "File size
     error." (Rule 8).
   - **Choosing the file**: reload the page, press "Upload File" and
     choose A's file: its name shows in the box and the button reads
     "Change File" (Rule 8).
   - **"Import"**: press "Import": a tab "Import Results" ("Results" on
     a press) opens, reading "The import completed successfully. The
     following items were imported:" and, under a heading, the line
     ""{number}" - "Okapi field notes"", {number} being its new number
     in B. No line names its contributor or the missing Country; any
     other lines under "Errors occured:" are left unread ⚠ [A8](#a8)
     (Rules 9, 10, 12).
   - **B's Dashboard**: B's Dashboard lists "Okapi field notes" in
     "Submission" ("Production" on a preprint server), the stage it had
     in A, and its workflow screen shows its contributor and its file.
     The mail catcher holds no email from the import (Rule 10; Side
     effects bullet 1).
   - **The data availability statement**: on the copy's "Metadata" page
     in B, under Publication
     ([Publication metadata](U40-publication-metadata.md)), "Data
     Availability Statement" is empty. Neither the export's results tab
     in A nor the import's in B said so (Rule 20a).
   - **Contributors and their roles**: on A's "Export Articles" tab
     ("Export" on a press, "Export Preprints" on a preprint server) tick
     "Puffin colony notes" alone, press "Export Articles" ("Export
     Submissions", "Export Preprints"), then "Download Exported File".
     On B's "Import" press "Upload File", choose that file and press
     "Import": an "Import Results" tab ("Results" on a press) opens with
     the success text of "Import" and the line ""{number}" - "Puffin
     colony notes"". On the copy's workflow screen in B, open
     "Contributors" under Publication ([Contributors and
     affiliations](U41-contributors-and-affiliations.md)): it lists Ada
     Lovelace and Ben Okafor. Press "Edit" on Ben Okafor: his role (on a
     preprint server, whose window offers no role, the "Author" badge on
     his row of the list), given name, family name, email, Country,
     "Homepage URL" and "Bio Statement" are those he had in A (Rules 12c,
     20c).
   - **A published submission's copy**: export "Egret count" from A
     alone the same way and import its file into B: an "Import Results"
     tab ("Results" on a press) opens with the success text and the line
     ""{number}" - "Egret count"". B's Dashboard lists it under
     "Published". Open B's public site and press "Egret count" (in the
     current issue on a journal, in "Catalog" on a press, in "Archives"
     on a preprint server): its public page opens, showing Ada Lovelace's
     ORCID iD with "(unauthenticated)"; A's public page of it shows the
     iD without that word (Rules 10, 20c).
   - **An issue B already has** {OJS}: on A's "Export Issues" tab tick
     the issue, press "Export Issues", then "Download Exported File". On
     B's "Import" choose that file and press "Import": an "Import
     Results" tab opens with the success text, then "Warnings
     encountered:", "Issue" and "Existing issue with id {number} matches
     the given issue identification "…". This issue will not be modified,
     but articles will be added.", the file's issue details inside the
     inner quotes. Open B's "Native XML Plugin" page again and press
     "Export Issues": it lists that issue once, with 2 items (Rules 12,
     18).
   - **An unknown issue** {OJS}: on B's "Import" choose the volume 99
     file and press "Import": an "Import Results" tab opens with the
     success text of "Import", followed by the line "None or more than
     one issue matches the given issue identification "…"." with the
     file's issue details inside the quotes. B's issues now include an
     unpublished issue of volume 99, number 9, year 2099
     ([Issues](U50-issues.md)) (Rule 12).
   - **An unknown series** {OMP}: on B's "Import" choose the "zzz" file
     and press "Import": a "Results" tab opens with the success text,
     then "Warnings encountered:" and a line with "Unknown series zzz".
     B's Settings › Press › "Series" now lists "Zed Series"
     [OMP3](#omp3) (Rule 12a).
   - **A file that does not match the format**: on B's "Import" choose
     the "Wombat notes" file and press "Import": a results tab opens,
     reading "The process failed. Check below for errors/warnings.",
     then "Errors occured:" and "Validation errors:", each followed by
     lines. B's Dashboard has no "Wombat notes" (Rule 11).
   - **A contributor role B lacks**: on B's "Import" choose the "Lemur
     notes" file and press "Import": a results tab opens, reading "The
     process failed. Check below for errors/warnings.", then, under
     "Errors occured:", "Process failed to parse authors" and "The import
     file includes an author '{name}', with the user group 'Quokka
     Wrangler'. There is no user group defined in the destination
     installation with a user group with this name.", {name} being the
     contributor's. B's Dashboard has no "Lemur notes" (Rules 11, 12c).
   - **A contributor with no email**: on B's "Import" choose the "Kea
     notes" file and press "Import": an "Import Results" tab ("Results"
     on a press) opens with the success text and the line ""{number}" -
     "Kea notes"", and no line names Kea Moana. On that copy's
     "Contributors" press "Edit" on Kea Moana: the email box is empty.
     Press "Save": it is refused with "This field is required." under
     the email box. Type kea@mail.test in it and press "Save": it is
     saved (Rule 12b).
   - **Control**: A's Dashboard still lists "Okapi field notes",
     unchanged by the export (Side effects bullet 3). <sup>sc</sup>

5. **Importing users** {OJS OMP}

   Given: Journal Manager of a scratch journal holding the throwaway
   Authors "kiwi" (email kiwi@mail.test) and "pipit" (pipit@mail.test),
   and, as files on the computer, two users files. The first gives a new
   user "nova" (nova@mail.test) the plain password "novapass1" and the
   roles "Copyeditor", "Reader", "Field Keeper" and "Quokka Wrangler";
   the journal has neither of the last two, and the file defines "Field
   Keeper" among its roles (an assistant role of the Copyediting stage)
   but not "Quokka Wrangler". The second gives, each with the role
   "Reader", a new user "wren" (wren@mail.test) a password stored another
   way than this installation stores passwords, the user "kiwi" with the
   email kiwi.other@mail.test, the user "pipit" with its own email, the
   plain password "pipitpass1" and no registration date, and a new user
   "tui" (tui@mail.test) the plain password "tuipass12".

   - **The page**: open Tools › "Users XML Plugin": its tabs are "Import
     Users" (open) and "Export Users". "Import Users" holds the
     paragraph "Select an XML data file containing user information to
     import into this journal. See the journal help for details on the
     format of this file." ("…into this press. See the press help…" on a
     press), the paragraph "Note that if the imported file contains any
     usernames or email addresses that already exist in the system, the
     user data for those users will not be imported and any new roles to
     be created will be assigned to the existing users.", the upload box
     headed "File" and the "Import Users" button (Rule 21; Fields).
   - **The first file**: press "Upload File" and choose the first file:
     its name shows and the button reads "Change File". Press "Import
     Users": a tab "Results" opens, reading "The import completed
     successfully. Users with usernames and email addresses that are not
     already in use have been imported, along with accompanying user
     groups.", and no line about a role (Rules 22, 24).
   - **nova's account**: Settings › Users & Roles › "Users" lists
     "nova" with the roles "Copyeditor", "Reader" and "Field Keeper" and
     no other (Rules 23, 24).
   - **The role the file defines**: Settings › Users & Roles › "Roles"
     now lists "Field Keeper", and no "Quokka Wrangler" (Rule 24).
   - **nova signs in**: nova signs in with "novapass1": the sign-in
     succeeds (Rule 25).
   - **The second file**: open "Users XML Plugin" again, press "Upload
     File", choose the second file and press "Import Users": a "Results"
     tab opens, reading "Import/Export errors:", then the lines "The
     imported user "wren" password could not be imported as is. A new
     password is been send to the user email. The user has been
     imported." and "The username "kiwi" and the e-mail
     "kiwi.other@mail.test" do not match to the one and the same
     existing user.", and no success sentence (Rules 22, 23, 25).
   - **The accounts**: the "Users" list now holds "wren" and "tui", each
     with "Reader", and "pipit" with "Author" and "Reader"; "kiwi" still
     has the email kiwi@mail.test and the role "Author" alone, and no
     account has kiwi.other@mail.test (Rules 22, 22d, 23).
   - **The email**: the mail catcher holds a "Journal Registration"
     email ("Press Registration" on a press) to wren@mail.test, sent
     from the Journal Manager with the journal's principal contact as
     the address to reply to, carrying wren's new password (Actors row
     4; Rule 25; Side effects bullet 2).
   - **wren signs in**: wren signs in with the emailed password: the
     account must change its password before going on (Rule 25).
   - **Control**: the mail catcher holds no email to nova, tui, kiwi or
     pipit, and none to the Journal Manager (Actors row 4). <sup>sc</sup>

   A preprint server has no "Users XML Plugin" (scenario 1).

6. **Moving users from one journal to another** {OJS OMP}

   Given: Journal Manager of two scratch journals A and B, whose
   Journal Manager role began at a different moment in each, A holding
   the throwaway accounts "moss", a Copyeditor since 1 January 2020
   whose biography reads "Studies bryophytes.", "fern", an Author whose
   role is set to "Does not appear on the masthead", and "lichen", an
   Author whose account is disabled, which hold no role in B; every
   account of A's list has signed in since it was created.

   - **The "Export Users" tab**: on A's "Users XML Plugin" page press
     "Export Users": the list titled "Current Users", with "Export All
     Users" and "Search" at its top right and the columns "Select",
     "Given Name", "Family Name", "Username" and "Email" ("Email
     address" on some installs; Fields), lists "moss" and "fern", with
     "Export Users" under it. It has no "lichen", which A's Settings ›
     Users & Roles › "Users" does list (Rule 26; Fields).
   - **The filter**: back on A's "Export Users", press "Search" at the
     list's top right: a text box, a list of the journal's roles reading
     "All Roles" and a "Search" button show. Type moss in the box and
     press the "Search" button: only "moss" is listed and the filter
     closes. Press "Search" at the list's top right, clear the box,
     choose "Author" in the roles list and press the "Search" button:
     "fern" is listed and "moss" is not. Press "Search" at the list's
     top right, choose "All Roles" and press the "Search" button: both
     are listed again. Press "Search" at the list's top right: the
     filter shows; press it again: the filter hides (Rule 26; Fields).
   - **Ticked rows**: tick "moss" and press "Export Users": an .xml file
     downloads, holding "moss" alone (Rule 27).
   - **A word of the biography**: press "Search" at the list's top right,
     type bryophytes in the box and press the "Search" button: only
     "moss" is listed (Rule 26).
   - **"Export All Users"**: with the list still narrowed to "moss",
     press "Export All Users": a window titled "Confirm" asks "Are you
     sure you wish to export all users?". Press "Cancel": the window
     closes and nothing downloads. Press "Export All Users" again and
     "OK": an .xml file downloads, holding every account of A's whole
     list, "moss" and "fern" among them with their roles in A, and no
     "lichen". Close the "Confirm" window with Escape if it is still open
     ⚠ [A27](#a27) (Rules 26, 27).
   - **Journal B's import**: on B's "Users XML Plugin" page press
     "Upload File", choose that file and press "Import Users": the
     "Results" tab reads "Import/Export errors:" with the overlap line
     of Rule 24 once, for the Journal Manager's "Journal manager" role
     ("Press manager" on a press), and no success sentence; the Site
     Administrator's role, with no start date in either journal, gets
     no such line. On a server whose PHP is older than 8.4 the tab also
     holds the line of Rule 25's last row for each account of the file
     ⚠ [A16](#a16). Either way every account of the file is imported
     (Rules 22, 24, 28).
   - **B's users**: B's Settings › Users & Roles › "Users" lists "moss"
     as Copyeditor and "fern" as Author (Rules 23, 28).
   - **The start date and the masthead choice**: press "Edit" on moss's
     row of B's "Users" list: the roles page lists "Copyeditor" with
     "Start Date" reading 1 January 2020. Press "Edit" on fern's row:
     "Author" reads "Does not appear on the masthead" (Rules 24a, 24b,
     28).
   - **moss signs in**: moss signs in to B with its password from A
     (footnote sc): the sign-in succeeds (Rule 23).
   - **Control**: the mail catcher holds no email to moss or fern from
     the import (Rule 28). <sup>sc</sup>

   A preprint server has no "Users XML Plugin" (scenario 1).

7. **PubMed: the NLM title and the lists** {OJS}

   Given: Journal Manager of a scratch journal whose "NLM Title
   Abbreviation" was never saved (a new journal's state) and whose
   "Online ISSN" is 1234-5679 (PubMed's format requires an ISSN),
   holding "Axolotl limb memory", in English, and "Chant du huard", in
   French, both published in its published issue, beside an unpublished
   issue with nothing in it, and "Okapi field notes", submitted.
   "Axolotl limb memory" has the Copyright Holder "Example Society", the
   Copyright Year 2025 and three contributors: Ada Lovelace, whose
   "Competing Interests" statement reads "Fees from Acme Foods." with
   "Acme Foods" in bold, Ben Okafor, whose statement reads "Adviser to
   Bay Seafoods.", and Chen Wu, who has none. "Chant du huard" has, in
   French, the Copyright Holder "Société Exemple", and the Copyright Year
   2025.

   - **The page**: open Tools › "PubMed XML Export Plugin": its tabs are
     "Settings" (open), "Export Articles" and "Export Issues" (Rule 29).
   - **"NLM Title Abbreviation"**: the Settings tab holds the empty box
     under "The NLM Title Abbreviation for the journal. If you do not
     know the abbreviation, search the NLM Catalog.", its last words a
     link to the NLM Catalog. Type J Pub Knowl in the box (Rule 30;
     Fields).
   - **An unsaved change**: press "Export Articles": the page asks "The
     data on this form has changed. Do you wish to continue without
     saving?". Press "Cancel": "Settings" stays open with J Pub Knowl in
     the box. Press "Tools" in the side menu: the browser asks whether to
     leave the page. Stay: J Pub Knowl is still in the box. Press "Save":
     the notice "Your changes have been saved." shows (Rules 30, 35a).
   - **"Export Articles"**: the tab lists "Axolotl limb memory", "Chant
     du huard" and "Okapi field notes". Press "Select All": all three are
     ticked and the button reads "Select None". Press "Select None": all
     three are unticked.
     Tick "Axolotl limb memory" and press "Export Articles":
     `pubmed-{date}-articles-{journal id}.xml` downloads, holding one
     article, "Axolotl limb memory", under the journal title "J Pub
     Knowl" and the ISSN 1234-5679 (Rules 15, 30, 31).
   - **The copyright line**: open the file just downloaded in a text
     editor: its "CopyrightInformation" reads "Copyright (c) 2025
     Example Society" (Rule 31a).
   - **The competing interests**: the same file has one "CoiStatement",
     each statement on a line of its own, as plain text: "Ada Lovelace:
     Fees from Acme Foods." and "Ben Okafor: Adviser to Bay Seafoods.".
     Chen Wu is not named in it (Rule 31a).
   - **The French article**: untick "Axolotl limb memory", tick "Chant du
     huard" and press "Export Articles": in the file that downloads,
     "CopyrightInformation" reads "© Société Exemple 2025" (Rule 31a).
   - **"Export Issues"**: the tab lists both issues under the columns
     "Select", "Issue" and "Items", the published one with 2 items and
     the unpublished one with 0, with "Export Issues" under the list.
     Tick the published issue and press "Export Issues":
     `pubmed-{date}-issues-{journal id}.xml` downloads, holding
     "Axolotl limb memory" and "Chant du huard" (Rules 18, 32).
   - **Reloaded**: reload the page: it opens on "Settings" again, and
     "NLM Title Abbreviation" reads "J Pub Knowl" (Rule 30).
   - **Control**: empty the box and press "Save", then export "Axolotl
     limb memory" again from "Export Articles": the file's journal title
     is the journal's name (Settings bullet 6). <sup>sc</sup>

   A press and a preprint server have no PubMed tool (scenario 1).

8. **DOAJ: exporting and marking articles** {OJS}

   Given: Journal Manager of a scratch journal in a new journal's state
   (no API key saved), whose published issue, volume 1, number 1, year
   2025, holds four published articles: "Okapi forest census" and
   "Axolotl limb memory" by Ada Lovelace; "Heron wading depth", its
   "Prefix" "The", by Ada Lovelace and Ben Okafor; and "Ptači spěw", in
   Upper Sorbian, by Ada Lovelace; beside a submitted "Quokka survey".

   - **The page**: open Tools › "DOAJ Export Plugin": the page is headed
     "DOAJ Export Plugin", with the trail "Tools" › "DOAJ Export
     Plugin", and its tabs are "Settings" (open) and "Articles" (Rules
     4, 34).
   - **The Settings tab**: it holds the link "Contact DOAJ for
     inclusion"; "DOAJ API Key" under "To register articles with DOAJ
     directly from OJS, enter your DOAJ API key. Without an API key, you
     can still export articles in DOAJ XML format, but you will need to
     submit them to DOAJ yourself.", its box empty, with "You will find
     your API key on your DOAJ user page." under it; and the box "OJS
     will deposit articles automatically to DOAJ. Please note that this
     may take a short amount of time after publication to process (e.g.
     depending on your cronjob configuration). You can check for all
     unregistered articles.", unticked (Rules 35, 43; Fields).
   - **The Articles tab**: press "Articles": the list titled "Articles",
     with "Search" at its top right and the columns "Select", "ID",
     "Author; Title", "Issue" and "Status", holds four rows, among them
     "Lovelace; Okapi forest census", "Lovelace; Axolotl limb memory" and
     "Lovelace et al.; The Heron wading depth", each naming the issue,
     "Vol. 1 No. 1 (2025)", under "Issue" and reading "Not Deposited"
     under "Status", and no "Quokka survey"; under it the line "1 - 4 of
     4 items". Under the list "Validate XML before the export and
     registration." is ticked, beside "Export" and "Mark registered",
     and there is no "Register" (Rules 36–38, 40).
   - **"Export", checked**: tick "Okapi forest census" and press
     "Export", "Validate XML before the export and registration." ticked
     as the tab opened: the DOAJ file of "Okapi forest census" downloads
     (Rule 40).
   - **"Export", refused**: untick every row, tick "Ptači spěw" and
     "Okapi forest census" and press "Export": the tool leaves for a page
     listing "Validation errors:" and, under "Invalid XML:", the file's
     text, and nothing downloads, Upper Sorbian missing from DOAJ's list
     of languages (Rule 40).
   - **"Export", unchecked**: open Tools › "DOAJ Export Plugin" again and
     press "Articles". Untick "Validate XML before the export and
     registration.", tick "Ptači spěw" and "Okapi forest census" and press
     "Export": a DOAJ file of both downloads; every row still reads "Not
     Deposited" (Rule 40).
   - **The box stays as left**: press "Settings", then "Articles":
     "Validate XML before the export and registration." is still
     unticked. Press "Search" at the list's top right and the filter's
     "Search" button: it is still unticked (Fields).
   - **"Mark registered"**: with only "Axolotl limb memory" ticked, press
     "Mark registered": the tab shows again with no notice, "Axolotl limb
     memory" reading "Marked registered" and the other three "Not
     Deposited", and "Validate XML before the export and registration."
     is ticked again (Rule 41; Fields).
   - **The filter**: press "Search": a list reading "Article Title"
     beside a text box, a list reading "Any Issue", a list reading "Any
     Status", which offers "Not Deposited", "Marked registered" and
     "Registered", and a "Search" button show. Choose "Marked registered"
     in the status list and press the filter's "Search": only "Axolotl
     limb memory" is listed, and the filter closes. Press "Search" again,
     choose "Any Status", type Heron and press the filter's "Search":
     only "The Heron wading depth" is listed. Press "Search" again, type
     The Heron wading depth in place of Heron and press the filter's
     "Search": no row is listed (Rule 36a; Fields).
   - **The issue's window**: open the tool's "Articles" tab again and
     press "Vol. 1 No. 1 (2025)" on the row of "Okapi forest census": a
     window opens with the tabs "Table of Contents", "Issue Data" and
     "Issue Galleys"; its heading is not judged here ⚠ [OJS1](#ojs1). On
     "Issue Data" type 7 in "Number" in place of 1 and press "Save": every
     row of the list now reads "Vol. 1 No. 7 (2025)" under "Issue" (Rule
     36).
   - **Unpublished and published again**: press "Lovelace; Axolotl limb
     memory": its workflow screen opens. Unpublish it there
     ([Publish schedule & versions](U49-publish-schedule-and-versions.md))
     and open the DOAJ "Articles" tab again: it has no row. Publish it
     again on its workflow screen and open the tab once more: its row is
     back, reading "Marked registered" (Rules 36, 44).
   - **A new version**: publish a new version of "Axolotl limb memory" on
     its workflow screen
     ([Publish schedule & versions](U49-publish-schedule-and-versions.md)),
     then open the DOAJ "Articles" tab again: it still has one row,
     reading "Marked registered" (Rules 44, 45).
   - **Control**: "Okapi forest census", never marked, still reads "Not
     Deposited" (Rule 37). <sup>sc</sup>

   A press and a preprint server have no DOAJ tool (scenario 1).

9. **DOAJ: registering articles** {OJS}

   Given: Journal Manager of a scratch journal with no API key saved,
   on an installation that cannot reach DOAJ, whose published issue holds
   two published articles, "Okapi forest census" and "Axolotl limb
   memory".

   - **No key**: open Tools › "DOAJ Export Plugin" and press "Articles":
     under the list sit "Export" and "Mark registered", and no
     "Register" (Rule 38).
   - **"Mark registered"**: tick "Axolotl limb memory" and press "Mark
     registered": it reads "Marked registered" (Rule 41).
   - **Saving a key**: press "Settings", type u63-dummy-key in "DOAJ API
     Key" and press "Save": the notice "Your changes have been saved."
     shows, and the box shows the key as typed. Press "Articles": there
     is still no "Register" (Rules 35, 38; Fields).
   - **"Register" offered**: open Tools › "DOAJ Export Plugin" again: the
     Settings tab's "DOAJ API Key" still reads u63-dummy-key. Press
     "Articles": the buttons under the list read "Register", "Export" and
     "Mark registered", in that order (Rules 35, 38; Settings bullet 3).
   - **"Register", one article**: untick "Validate XML before the export
     and registration." ⚠ [OJS8](#ojs8), tick "Okapi forest census" and
     press "Register": the tab shows again with an error notice "Deposit
     was not successful! The DOAJ API returned an error: '…'.", the
     connection's own error inside the quotes, and "Okapi forest census"
     still reads "Not Deposited" (Rules 37, 42).
   - **"Register", two articles**: untick "Validate XML before the
     export and registration." where it is ticked, tick both rows and
     press "Register": the same notice shows twice, once for each
     article. "Okapi forest census" still reads "Not Deposited", and
     "Axolotl limb memory" "Marked registered" (Rules 37, 42).
   - **Control**: press "Search", choose "Registered" in the status list
     and press the filter's "Search": no row is listed (Rules 36a, 37).
     <sup>sc</sup>

   A press and a preprint server have no DOAJ tool (scenario 1).

10. **DOAJ lists articles, never versions** {OJS}

    Given: Journal Manager of a scratch journal with DOIs on, whose
    published issue holds "Okapi forest census", published once.

    - **No "DOI Versioning"**: open Settings › Distribution › "DOIs":
      the tab shows its box "Allow Digital Object Identifiers (DOIs) to
      be assigned to work published in this journal."
      ([DOIs](U45-dois.md)), and nothing on it is called "DOI
      Versioning" (Settings bullet 5).
    - **The tabs**: open Tools › "DOAJ Export Plugin": its tabs are
      "Settings" and "Articles", and no other (Rule 34).
    - **A second version**: on the workflow screen of "Okapi forest
      census" create a new version, change its title to "Okapi forest
      census revised" and publish it
      ([Publish schedule & versions](U49-publish-schedule-and-versions.md)).
      Open the DOAJ "Articles" tab: it holds one row for the article,
      with the title "Okapi forest census revised" and no word of a
      version, and under the list reads "1 - 1 of 1 items" (Rules 36,
      45).
    - **"Export"**: tick the row and press "Export": the DOAJ file that
      downloads holds one article, "Okapi forest census revised" (Rules
      40, 45).
    - **Control**: with the row ticked, press "Mark registered": the one
      row reads "Marked registered", so the tool works on the article as
      on any other (Rule 41). <sup>sc</sup>

    A press and a preprint server have no DOAJ tool (scenario 1).

11. **Role dates in a users file** {OJS OMP}

    Given: Journal Manager of a scratch journal and, as files on the
    computer, two users files of new users, each user with the plain
    password "rolepass1" and the role "Reader" unless said otherwise:
    the first gives "ash" the start date "5.1.2024", "birch"
    "2024-W01-5", "cedar" "2024-01-05 09:30", "dove" "Friday, January
    5, 2024", "finch" "05/01/2024", "gull" "2024-01", and "elder" an
    empty start date and an empty end date;
    the second gives "ivy" the role "Copyeditor" from "soon" beside
    "Reader" with no dates, "juniper" the start date "0000-00-00
    00:00:00", "kauri" "1704447000", "larch" "Mon, 05 Jan 2024 09:30:00
    +0000", "maple" the start date "2027-01-01" and the end date
    "2027-01-01 00:00:00", "nutmeg" the start date "2027-01-01" and the
    end date "2026-01-01", "petrel" the start date "2024", and, last,
    "oak" no dates.

    - **The first file**: on the "Users XML Plugin" page's "Import
      Users" tab press "Upload File", choose the first file and press
      "Import Users": the "Results" tab reads "The import completed
      successfully. Users with usernames and email addresses that are
      not already in use have been imported, along with accompanying
      user groups." (Rules 22, 22c).
    - **The start dates**: Settings › Users & Roles › "Users" lists
      "ash", "birch", "cedar" and "dove" with "Reader", "Start Date"
      reading 5 January 2024 for each; "finch" with "Reader" from 1 May
      2024 and "gull" from 1 January 2024; and "elder" with "Reader",
      "Start Date" reading the day of the import (Rules 22c, 24b).
    - **The second file**: open "Users XML Plugin" again, press "Upload
      File", choose the second file and press "Import Users": the
      "Results" tab reads "Import/Export errors:" and no success
      sentence, with the lines "The role "Copyeditor" of the user "ivy"
      has not been imported because "soon" is not a valid date.", the
      same line for the "Reader" role of "juniper" with "0000-00-00
      00:00:00", of "kauri" with "1704447000", of "larch" with "Mon, 05
      Jan 2024 09:30:00 +0000" and of "petrel" with "2024", and "The
      role "Reader" of the user "maple" has not been imported because
      its start date is not before its end date.", and the same line for
      "nutmeg" (Rules 22, 22c).
    - **The accounts**: the "Users" list now holds "ivy" with "Reader"
      alone and "oak" with "Reader", and none of "juniper", "kauri",
      "larch", "maple", "nutmeg" and "petrel" (Rule 22c).
    - **Control**: nutmeg signs in with "rolepass1": the sign-in
      succeeds, though the "Users" list does not list "nutmeg" (Rule
      22c). <sup>sc</sup>

    A preprint server has no "Users XML Plugin" (scenario 1).

12. **A users file imported again** {OJS OMP}

    Given: Journal Manager of a scratch journal with "Enable listing of
    reviewers on the masthead" unticked (a new journal's state), holding
    a throwaway Section Editor "rook" (rook@mail.test), whose role began
    when the journal was created, and, as files on the computer, four users
    files, each user with the plain password "rolepass1" and each role
    set to "Appear on the masthead" unless said otherwise: the
    first gives "quill" the role "Section editor" ("Series editor" on a
    press) from "2099-06-01" and "Reader" from "2020-01-01" to
    "2099-12-31", "sage" "Section editor" with the end date "2020-12-31"
    and no start date and "Reader" with no dates, "tern" the reviewer
    role ("Reviewer"; "External Reviewer" on a press) and "Section
    editor", both with no dates and set to "Does not appear on the
    masthead", and "wake" "Section editor" from "2019-01-01" to
    "2020-12-31" alone, and "vireo" "Section editor" from "2099-06-01"
    alone; the second gives rook "Section editor" from
    "2020-01-01" with no end date and again from "2015-01-01" to
    "2016-01-01"; the third gives rook
    "Section editor" with no dates and quill "Section editor" from
    "2099-06-01 00:00:00"; the fourth gives no role a start date: quill
    "Section editor" with no dates and "Reader" with the end date
    "2100-12-31", rook "Section editor" with the end date "2098-12-31",
    and vireo "Section editor" with the end date "2050-12-31".

    - **The first file**: on the "Users XML Plugin" page's "Import
      Users" tab press "Upload File", choose the first file and press
      "Import Users": the "Results" tab reads "The import completed
      successfully. Users with usernames and email addresses that are
      not already in use have been imported, along with accompanying
      user groups." (Rule 22).
    - **The roles pages**: on Settings › Users & Roles › "Users" press
      "Edit" on quill's row: the roles page lists "Section editor" from
      1 June 2099 and "Reader" from 1 January 2020. On sage's: "Section
      editor" reads "---" under "Start Date", with 31 December 2020
      beside it, and "Reader" starts on the day of the import. On tern's:
      the reviewer role reads "Does not appear on the masthead", with no
      choice offered, as reviewers are not listed on this journal's
      masthead, and "Section editor" reads "Does not appear on the
      masthead", with a choice offered (Rules 24a, 24b).
    - **"Editorial History" and "Editorial Masthead"**: the journal's
      "Editorial History" page
      ([Journal identity & about pages](U07-journal-identity-and-about-pages.md))
      lists, under "Section editor", "wake" with "2019 – 2020" and
      "sage" with "– 2020". "Editorial Masthead" does not list "tern"
      (Rules 24a, 24b).
    - **Imported again**: open Tools › "Users XML Plugin" again, press
      "Upload File", choose the first file and press "Import Users": the
      "Results" tab reads the success sentence of "The first file", and
      quill's roles page still lists "Section editor" and "Reader" once
      each (Rules 8, 24).
    - **The "Export Users" list**: open the tool again and press "Export
      Users": "Current Users" lists "quill", "sage" and "tern", and not
      "wake", whose only role has ended (Rule 26).
    - **"Export All Users"**: press "Export All Users", then "OK": an
      .xml file downloads, holding "quill" and no "wake" (Rule 27).
      Close the "Confirm" window with Escape if it is still open
      ⚠ [A27](#a27), then go on.
    - **sage's file imported back**: tick "sage" and press "Export
      Users": an .xml file downloads, holding sage alone, its "Section
      editor" role with its end date alone (Rules 24b, 27). On "Import
      Users" press "Upload File", choose that file and press "Import
      Users": the "Results" tab has no line naming a role of sage's
      (on a server whose PHP is older than 8.4 it holds "The imported
      user "sage" password could not be imported as is. A new password
      is been send to the user email. The user has been imported."
      [A16](#a16)), and sage's roles page still lists "Section editor"
      once, "---" under "Start Date" (Rules 24, 24b).
    - **An overlapping period**: import the second file as in "Imported
      again": the "Results" tab reads "Import/Export errors:", then "The
      role "Section editor" of the user "rook" has not been imported
      because the user already holds this role in an overlapping
      period." once, and no success sentence. "Editorial History" now
      lists "rook" under "Section editor" with "2015 – 2016", and rook's
      roles page still lists the current "Section editor" role once,
      starting on the day the journal was created (Rule 24).
    - **No dates, and a start written with a time**: import the third
      file as in "Imported again": the "Results" tab reads the success
      sentence; rook's roles page still lists the current "Section
      editor" role once, and quill's lists "Section editor" once, from 1
      June 2099 (Rules 22c, 24).
    - **No start date, the role held for other dates**: import the
      fourth file as in "Imported again": the "Results" tab reads
      "Import/Export errors:" and no success sentence, with the overlap
      line of "An overlapping period" for the "Section editor" role of
      "quill" and for its "Reader" role, and no line for "rook" or
      "vireo". quill's and rook's roles pages list what they listed
      before; vireo's lists "Section editor" twice, from 1 June 2099,
      and from the day of the import to 31 December 2050 (Rule 24).
    - **Control**: the mail catcher holds no email to quill, sage, tern,
      wake, vireo or rook from the imports (Side effects bullet 2).
      <sup>sc</sup>

    A preprint server has no "Users XML Plugin" (scenario 1).

13. **PubMed: an article with no publication date** {OJS}

    Given: Journal Manager of a scratch journal whose "Online ISSN" is
    1234-5679, holding "Axolotl limb memory", published in its published
    issue, with no "Competing Interests" statement; "Caracal den survey",
    scheduled in an unpublished issue that has no "Date Published", its
    own "Date Published" left empty too; and, in a second unpublished
    issue, whose "Date Published" is 9 November 2030, "Dunlin wader
    counts", scheduled, its own "Date Published" left empty, and "Finch
    song notes", only assigned to the issue and not scheduled.

    - **"Export Issues"**: open Tools › "PubMed XML Export Plugin" and
      press "Export Issues": the tab lists the three issues (Rule 18).
      Tick the issue of "Caracal den survey" and press "Export Issues":
      the tool leaves
      for a page listing "Validation errors:" with the line "Element
      Journal content does not follow the DTD, expecting (PublisherName
      , JournalTitle , Issn , Volume? , Issue? , PubDate), got
      (PublisherName JournalTitle Issn Volume Issue)" and, under
      "Invalid XML:", the file's text; no file downloads (Rules 31, 32).
      Whether the server answers that page normally is not judged here
      ⚠ [OJS14](#ojs14).
    - **"Export Articles"**: open Tools › "PubMed XML Export Plugin"
      again and press "Export Articles": the list holds "Caracal den
      survey" (Rule 14). Tick it alone and press "Export Articles": the
      same "Validation errors:" page with the same line, and no file
      downloads (Rule 32).
    - **The issue's own date**: open Tools › "PubMed XML Export Plugin"
      again and press "Export Issues": the second unpublished issue reads
      1 under "Items". Tick it alone and press "Export Issues": a file
      downloads, holding "Dunlin wader counts" with the publication date
      9 November 2030, and no "Finch song notes" (Rules 18, 32).
    - **Control**: open Tools › "PubMed XML Export Plugin" again, press
      "Export Articles", tick "Axolotl limb memory" alone and press
      "Export Articles": a file downloads at once, holding one article,
      "Axolotl limb memory", and the page stays on the tool's "Export
      Articles" tab, its tabs still "Settings", "Export Articles" and
      "Export Issues", with no "Validation errors:" page (Rules 29, 31).
      The file has no "CoiStatement" (Rule 31a). <sup>sc</sup>

    A press and a preprint server have no PubMed tool (scenario 1).

14. **Sections in a Native XML file** {OJS OPS}

    Given: Journal Manager of two scratch journals A and B, A holding,
    beside its "Articles" section ("Preprints" on a preprint server), a
    section "Nabbed Notes" with no abbreviation (one made in an earlier
    version of the application, Rule 16b), and in it "Numbat notes",
    published (on a journal, in A's one issue, a published issue of
    volume 7, number 1, year 2026), B in a new journal's state, with its
    one section "Articles" ("Preprints"), on a journal abbreviated
    "ART", and no submission, and, as files on the computer, one holding
    a submission "Gecko notes" in the section "Articles" ("Preprints"),
    followed by a submission "Mink notes" naming a section abbreviated
    "ZZZ", which neither journal has, and, on a journal, six issue files
    of number 1, year 2026, each holding one section and no article:
    volume 93 a section "New Notes" abbreviated "NEW", volume 91 a
    section "Field Notes" with no abbreviation, volume 94 a section with
    the abbreviation "NOT" and no title, volume 95 a section "Articles"
    with no abbreviation, volume 97 a section "Letters" abbreviated
    "ART", and volume 96 a section "Articles" abbreviated "OTH".

    - **The export's warning**: on A's "Native XML Plugin" page press
      "Export Articles" ("Export Preprints" on a preprint server), tick
      "Numbat notes" alone and press "Export Articles" ("Export
      Preprints"): the "Export Submissions Results" tab reads "The
      export completed successfully. Download the exported file from
      the button below.", then "Warnings encountered:", "Publication"
      and "The article "Numbat notes" was exported without a section
      because its section "Nabbed Notes" does not have an abbreviation.
      Add an abbreviation to the section and export the article
      again." (on a preprint server "Preprint" and "The preprint
      "Numbat notes" was exported without a section because its
      section "Nabbed Notes" does not have an abbreviation. Add an
      abbreviation to the section and export the preprint again.").
      Press "Download Exported File": an .xml file downloads (Rules 16,
      16b).
    - **Imported with no section**: on B's "Native XML Plugin" page, on
      "Import", press "Upload File", choose that file and press
      "Import": the "Import Results" tab reads "The process failed.
      Check below for errors/warnings.", then, under "Errors occured:"
      and "Generic Items", "Nothing was imported because the article
      "Numbat notes" does not have a section." ("the preprint" on a
      preprint server) (Rules 11, 12a, 20).
    - **A section B lacks, after a good submission**: press "Change
      File", choose the "Gecko notes" file and press "Import": another
      "Import Results" tab reads "The process failed. Check below for
      errors/warnings.", then, under "Errors occured:" and "Generic
      Items", "Nothing was imported because the section "ZZZ" of the
      article "Mink notes" does not exist." ("the preprint" on a
      preprint server); the tab's other lines are left unread ⚠
      [A8](#a8). B's Dashboard and its "Export Articles" tab ("Export
      Preprints") still list no submission (Rules 11, 12a).
    - **The issue's export** {OJS}: on A's "Export Issues" tab tick the
      issue and press "Export Issues": the "Export Issues Results" tab
      reads the success sentence of "The export's warning" and lists the
      same "Numbat notes" line under it. Press "Download Exported File",
      then open B's tool again, press "Upload File", choose that file
      and press "Import": the "Import Results" tab reads "The process
      failed. Check below for errors/warnings.", then, under "Errors
      occured:", "Nothing was imported because the section "Nabbed
      Notes" in the issue "Vol. 7 No. 1 (2026)" does not have both a
      title and an abbreviation." B's issues ([Issues](U50-issues.md))
      hold none, and its Settings › Journal › "Sections" lists
      "Articles" alone (Rules 18, 18a).
    - **The abbreviation added**: on A's Settings › Journal › "Sections"
      (Settings › Server › "Sections" on a preprint server) press "Edit"
      on "Nabbed Notes", type NAB as its abbreviation and press "Save"
      ([Sections](U17-sections.md)). Export "Numbat notes" again as
      under "The export's warning": the "Export Submissions Results" tab
      has no line saying it "was exported without a section". Download
      the file, open B's tool again, press "Upload File", choose it and
      press "Import": the "Import Results" tab reads "The process
      failed. Check below for errors/warnings.", then, under "Errors
      occured:" and "Generic Items", "Nothing was imported because the
      section "NAB" of the article "Numbat notes" does not exist." ("the
      preprint" on a preprint server) (Rules 12a, 16b, 20).
    - **A new section with a title and an abbreviation** {OJS}: on B's
      "Import" press "Change File", choose the volume 93 file and press
      "Import": another "Import Results" tab reads "The import
      completed successfully. The following items were imported:". B's
      Settings › Journal › "Sections" now lists "New Notes", and B's
      issues include volume 93 (Rule 18a; Side effects bullet 1).
    - **A new section with no abbreviation** {OJS}: open B's tool again,
      press "Upload File", choose the volume 91 file and press "Import":
      the "Import Results" tab reads "The process failed. Check below
      for errors/warnings.", then, under "Errors occured:", "Nothing was
      imported because the section "Field Notes" in the issue "…" does
      not have both a title and an abbreviation.", the file's issue
      inside the second quotes (Rule 18a).
    - **A new section with no title** {OJS}: press "Change File",
      choose the volume 94 file and press "Import": another "Import
      Results" tab reads the same, its line naming the section by its
      abbreviation, "NOT" (Rule 18a).
    - **No abbreviation, the title of B's section** {OJS}: press
      "Change File", choose the volume 95 file and press "Import":
      another "Import Results" tab reads "The
      import completed successfully. The following items were
      imported:". B's "Sections" still lists "Articles" and "New Notes"
      alone, and B's issues are those of volumes 93 and 95 alone (Rule
      18a).
    - **B's abbreviation under another title** {OJS}: open B's tool
      again, press "Upload File", choose the volume 97 file and press
      "Import": the "Import Results" tab reads the same success text,
      and no line names the section. B's issues now include volume 97,
      and its "Sections" still lists "Articles" and "New Notes" alone,
      with no "Letters" (Rule 18a).
    - **B's title under another abbreviation** {OJS}: open B's tool
      again, press "Upload File", choose the volume 96 file and press
      "Import": the "Import Results" tab reads the same success text.
      B's issues now include volume 96, and its "Sections" lists
      "Articles" twice; in the new one's "Edit" window the abbreviation
      reads "OTH" (Rule 18a).
    - **Control**: A's "Export Articles" tab ("Export Preprints") still
      lists "Numbat notes" (Rule 14; Side effects bullet 3).
      <sup>sc</sup>

    A press's file names a series by its path, and one the press lacks
    is imported, as scenario 4's "An unknown series" shows (Rule 12a).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - the PubMed file of a published article whose Copyright Holder or
    Copyright Year was emptied after publishing, which has no copyright
    line {OJS} (Rule 31a)
  - the PubMed file of an article whose contributor's "Competing
    Interests" statement is held only in another language than the
    article's: the statement left out {OJS} (Rule 31a)
  - a published article in no issue, which only an import brings in: the
    DOAJ list that never loads, and the daily deposit it stops {OJS}
    (Rules 36, 43)
- **Nothing new to test**:
  - the copyright line and competing interests in the file of
    the PubMed tool's "Export Issues": the parts scenario 7 reads in the
    file of "Export Articles" (Rule 31a)
  - the PubMed file of a journal whose "NLM Title Abbreviation" was
    never saved: the journal's name, the same fallback as the box saved
    empty in scenario 7 (Settings bullet 6)
  - "Import" pressed with no file up, and with a file that is not XML
    (Rule 13)
  - "Import Users" pressed with no file up, and pressed again with the
    imported file still in the box (Rule 22b)
  - a second press of the same "Download Exported File", and an export's
    results tab chosen again, which runs the export once more as in
    scenario 3's "Close" (Rule 17)
  - a file left up without importing, then the page left (Rule 8)
  - "View" on an unfinished submission, opening "Make a Submission"
    (Rule 14)
  - a reload removing every users "Results" tab (Fields)
  - a Native XML file exported from a 3.4 installation, refused for a
    keyword, a subject, a discipline, a supporting agency or an
    affiliation, as scenario 4's file that does not match the format is
    (Rule 11)
  - a DOAJ button pressed with no row ticked, which makes the server fail
    {OJS} (Rule 39)
  - the questions on leaving the DOAJ "Settings" tab with a change
    unsaved, those of the PubMed one in scenario 7 {OJS} (Rule 35a)
  - the DOAJ list past one page, and its "Items per page" (Rule 36)
  - the press's ONIX details all filled, with no reminder {OMP} (Rule
    19; Settings bullet 7)
  - a site minimum password length other than 6 (Rule 25; Settings
    bullet 8)
  - a tool's page opened from "Import/Export Data" on the Plugins list
    (Rule 4)
  - the "Export Issues" list's issue name, opening "Issue Management:
    {issue}" {OJS} (Fields)
  - the Production Editor {OJS OMP}, offered the Editor's Tools page of
    scenario 1 (Actors row 1; Settings bullet 1)
  - the Editor with "Permit changes to Settings" ticked, the install
    default: the same Tools page (Settings bullet 1)
  - the Site Administrator, who holds a Journal Manager role in every
    journal of the test installs: the Journal Manager's Tools page of
    scenario 1 (Actors row 1)
- **Register carries it**:
  - A1 (an address naming a tool the installation lacks; Rule 5)
  - A4 (a short or empty plain password; Rule 25)
  - A6 ("Upload File" from the keyboard; Rule 8)
  - A7 (a second "Import" press, an earlier results tab chosen again or
    another one closed; Rule 9)
  - A8 (the "Errors occured:" lines of a round trip; Rule 10a; scenarios
    4 and 14 mark it)
  - A11 (ticks on another page or hidden by a search, on every export
    list; Rules 15a, 27, 31, 36)
  - A12 (an export with nothing ticked; Rules 16, 18)
  - A13 (a users file that does not match the format; Rule 22a)
  - A14 ("Export Users" with no row ticked; Rule 27)
  - A15 (an existing account given a password stored another way, or one
    too short; Rules 22, 25, 28)
  - A16 (a new account imported on a server whose PHP is older than 8.4,
    and a password stored that PHP's default way kept; Rule 25; scenario
    6 marks the line for existing accounts)
  - A19 (a tool's address cut back to end at "plugin", and the Tools
    page's address with "/anything" added; Rule 5)
  - A20 (a title with a prefix exported and imported; Rule 20)
  - A21 (a users file with a new user who has no registration date, or
    an empty given name; Rule 22d)
  - A22 (an account whose only role starts on a later date, left off
    "Export Users"; Rule 26)
  - A23 (a users file first imported on a 3.5.0 release, imported again
    after the update; Rule 24), a state only an old release's import
    leaves
  - A25 (a file over the server's upload limit chosen on "Import";
    Rule 8a)
  - A27 (the "Confirm" window of "Export All Users" left open after
    "OK"; Rule 27; scenarios 6 and 12 mark it)
  - A28 (the "Export Users" list read on the page of the import that
    made its accounts; Rule 26)
  - A29 (an article in a section abbreviated "0", exported and
    imported {OJS OPS}; Rule 16b)
  - A30 (the Site Administrator with no role in the journal; Actors row
    1)
  - A31 (an earlier results tab's "Close", under the next tab's name;
    Fields)
  - A32 (a too-large file chosen after a good one, then "Import"; Rule
    8a)
  - A33 (a submission whose files a decision copied to a later stage,
    imported elsewhere {OJS OMP}; Rule 11)
  - A34 (a file whose publication has no internal ID; Rule 12)
  - A35 (Enter in the export list's search box; Rules 14, 31; scenario 3
    marks it)
  - A36 (the question on leaving a searched export list; Rule 14;
    scenario 3 marks it)
  - A37 (a submission's "Supporting Agencies", lost on the copy; Rule 20)
  - A38 (a submission's categories, not in the file; Rule 20)
  - A39 (a number that is none of the journal's, exported from the
    command line; Rule 20b)
  - A40 (an import file that is not there, on the command line {OMP OPS};
    Rule 20b)
  - A41 (a contributor's "Competing Interests", not in the file; Rule
    20c)
  - A42 (an earlier users "Results" tab chosen again; Rule 22b)
  - A43 (an affiliation in two languages in a users file; Rule 23)
  - OJS1 (the DOAJ list's issue window heading; Rule 36; scenario 8 marks
    it)
  - OJS5 (the "Cancel" of the PubMed and DOAJ "Settings" forms, and their
    note on required fields; Rule 35a)
  - OJS6 (the DOAJ list's search in another letter case; Rule 36a)
  - OJS8 ("Register" not held back by the validation box; Rule 42;
    scenario 9 marks it)
  - OJS10 (the order of the "Export Issues" list, and with it the place
    of an issue once edited; Rule 18)
  - OJS12 (an unpublished article that DOAJ still lists; Side effects
    bullet 5)
  - OJS13 (the PubMed tool's `issue` form, and a wrong journal path, on
    the server's command line; Rule 32a)
  - OJS14 (the server failure behind every PubMed "Validation errors:"
    page; Rule 31; scenario 13 marks it)
  - OJS15 (an issue file whose new section is abbreviated "0"; Rule
    18a)
  - OJS16 (a section's type words, left out of the issue's file; Rule
    20)
  - OJS17 (the PubMed and DOAJ "Settings" tabs of an Editor who may not
    change settings; Rules 29, 34)
  - OJS18 (an article of an issue shown by its title alone, imported
    elsewhere; Rule 12)
  - OJS19 (an article's JATS XML file, left out of the export; Rule 16a)
  - OJS20 (an issue file whose section has no abstract word count; Rule
    18a)
  - OJS21 (an article in no issue ticked on the PubMed tool; Rule 31)
  - OMP1 (the press's "Tab Delimited Content Import Plugin" link; Rule
    6; scenario 1 marks it)
  - OMP5 (a press's own file with books in a series, imported; Rule
    10a)
  - OMP6 (a press's Native XML import from the command line, and its
    export there with the ONIX details filled; Rule 20b)
  - OMP8 (the public Catalog's link to a book from the CSV import; Rule
    6a)
  - OMP9 (an author with an accent, a hyphen or an apostrophe in the CSV
    file; Rule 6a)
  - OMP10 (a CSV row whose PDF is missing; Rule 6a)
  - OMP11 (the CSV tool's "--dry-run"; Rule 6a)
  - OPS1 (the "Sections" filters of the export list; Rule 14a; scenario 3
    marks it)
- **No seed**:
  - a deposit DOAJ answers: "Registered", or an error notice with DOAJ's
    message (Rule 42), since the test installs cannot reach DOAJ
  - the daily automatic deposit (Rule 43; Settings bullet 4), for the
    same reason
  - the daily DOAJ deposit keeping to its journal: two journals, one
    with automatic deposit on, the other with the box unticked and a "Not
    Deposited" article that is not sent, and a refused article of the
    first sent again the next day {OJS} (Rule 43), since no test tool
    runs the daily deposit, which starts from the schedule alone
  - the press's CSV import, which runs from the server's command line: a
    book for each row, listed under "Published" {OMP} (Rule 6a), since no
    test tool runs the command line
  - the Native XML Plugin run from the server's command line: a
    published article (preprint) exported and the file imported back,
    "The export completed successfully." and the success text of Rule
    10 printed, the copy added {OJS OPS}; the import made with
    `--user_name`, the copy's activity log naming that account, and
    without it, naming the Site Administrator; a file that does not
    match the format, its offending lines under "Errors occured:" with
    no "Validation errors:" (Rule 20b), since no test tool runs the
    command line
  - the PubMed tool run from the server's command line: `articles`
    with a published article writing its file and printing nothing,
    `articles` with nothing to export printing "Validation errors:" and
    writing no file, and an unknown issue ID printing "No issue
    matched the specified issue ID …" {OJS} (Rule 32a), for the same
    reason
- **Owned by another feature**:
  - the Crossref and DataCite tools' pages (Rules 4, 6;
    *[DOIs](U45-dois.md)*, Rule 44, left out of its scenarios)
  - the "Permissions" tab and its reset (Rule 1;
    *[Publication metadata](U40-publication-metadata.md)*, scenario 7)
  - the PubMed file of an article in a language other than the journal's
    primary one, published with no copyright line {OJS} (Rule 31a;
    *[Publication metadata](U40-publication-metadata.md#a42)*, its A42)
  - the "Permit changes to Settings" box of the manager's own role,
    ticked and greyed out (Settings bullet 1;
    *[Roles configuration](U54-roles-configuration.md)*, scenario 5)
  - an imported reviewer role's words on the roles page while "Enable
    listing of reviewers on the masthead" is ticked, "Appear on the
    masthead" (Rule 24a;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    Settings bullet 3)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-27; A30 to A43,
OJS17 to OJS21, OMP8 to OMP11 and OPS1 2027-01-02), unreviewed
unless an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A1](#a1) | An address naming a tool the installation lacks prints the Import/Export list as raw code text | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A4](#a4) | A users import says a user with a short or empty password "has not been imported", yet creates the account | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A6](#a6) | "Upload File" cannot be reached with the keyboard: no revision, galley or import upload without a mouse | 🐞 | high | issues (claude), 2026-12-30 — re-verified |
| [A7](#a7) | Going back to a Native XML "Import Results" tab, or closing one so that another shows, imports a file again, duplicating every item | 🐞 | high | issues (claude), 2026-10-01 — re-verified |
| [A8](#a8) | Importing a file the app itself exported lists errors or warnings under the success text | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A11](#a11) | The import/export tools' lists leave out of an export what was ticked on another page, or what a search hides | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A12](#a12) | A Native XML export with nothing ticked opens an empty results tab: the server fails | 🐞 | low · crash: server | issues (claude), 2026-10-01 — re-verified |
| [A13](#a13) | Importing a users file with a format error leaves an empty "Results" tab instead of the reasons | 🐞 | medium · crash: server | issues (claude), 2026-10-01 — re-verified |
| [A15](#a15) | For an existing account, the results say a new password was sent, or that the user was not imported, and neither is so | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A16](#a16) | On PHP older than 8.4, a users import replaces each new user's working password and emails a new one | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A19](#a19) | A tool's address with the tool's name left off opens no page: the server fails | 🐞 | low · crash: server | issues (claude), 2026-10-01 — re-verified |
| [A20](#a20) | A submission with a title prefix comes back from a Native XML export and import titled "The The …" | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A21](#a21) | A users import stops at the first new user without a registration date, or with an empty given name, silently leaving the rest out | 🐞 | medium · crash: server | issues (claude), 2026-10-01 — re-verified |
| [A23](#a23) | A users file first imported on a 3.5.0 release and imported again after the update gives each ended role a second time | 🐞 | minor | Jarda 2026-12-07 · risk accepted |
| [A24](#a24) | Paging the export list, the dashboard or a preprint server's archive repeats some submissions and skips others | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [A25](#a25) | Native XML import: a file over the upload limit is refused with "File size error." and no limit named | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A27](#a27) | "OK" in "Export All Users" downloads the users file but leaves the "Confirm" window open over the list | 🐞 | low | issues (claude), 2026-11-13 — re-verified |
| [A28](#a28) | Users XML Plugin: after "Import Users", the "Export Users" list leaves out the accounts just imported | 🐞 | low | issues (claude), 2026-11-16 — re-verified |
| [A29](#a29) | Native XML Plugin refuses the articles of a section abbreviated "0": the export drops the section and the import refuses the file | 🐞 | medium | — |
| [A31](#a31) | With two or more results tabs, an earlier one's "Close" cannot be pressed: the next tab's name lies over it, and that tab opens | 🐞 | low | — |
| [A32](#a32) | Native XML import: after a too-large file is refused, "Import" still imports the file chosen before it, which the box no longer names | 🐞 | medium | — |
| [A33](#a33) | Native XML import into another install fails for submissions whose files a decision copied to a later stage | 🐞 | high | — |
| [A34](#a34) | A Native XML import without the publication's internal ID takes down the journal's home page and listings | 🐞 | high · crash: both | — |
| [A35](#a35) | Enter in the export list's search box starts an export, or empties the box | 🐞 | low · crash: server | — |
| [A36](#a36) | A word typed in the export list's search box makes the page ask about unsaved changes | 🐞 | low | — |
| [A37](#a37) | A submission's "Supporting Agencies" are lost in a Native XML export and import, and nothing says so | 🐞 | medium | — |
| [A39](#a39) | From the command line, a Native XML export says "The export completed successfully." for a number the journal does not have | 🐞 | low | — |
| [A40](#a40) | From the command line, a Native XML import prints a raw text key for a file that is not there | 🐞 | low | — |
| [A42](#a42) | Going back to an earlier "Results" tab of the Users XML Plugin imports its file again, and gives back a role the manager has ended meanwhile | 🐞 | medium | — |
| [OJS1](#ojs1) | DOAJ export list's issue link opens the issue's window headed "DOI Plugin Settings" | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OJS5](#ojs5) | "Cancel" on the PubMed and DOAJ tools' Settings tabs does nothing, and both forms announce required fields | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OJS6](#ojs6) | DOAJ export list's title and author search finds nothing unless the letter case matches | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OJS10](#ojs10) | A journal manager's "Export Issues" list shows the issues in no set order | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OJS13](#ojs13) | From the command line, the PubMed tool's export of an issue stops with a PHP error and writes no file | 🐞 | medium · crash: server | issues (claude), 2026-12-24 — re-verified |
| [OJS15](#ojs15) | Native XML Plugin refuses the issue files that bring in a section abbreviated "0" | 🐞 | medium | — |
| [OJS17](#ojs17) | An Editor whose role may not change settings finds "Loading" for good on the PubMed and DOAJ tools' "Settings" tab | 🐞 | low | — |
| [OJS18](#ojs18) | An article whose issue is shown by its title alone is imported into an issue named "Vol. No. ()", which readers see on its page | 🐞 | low | — |
| [OJS20](#ojs20) | Native XML Plugin refuses an issue file whose section has no abstract word count, with a PHP type error | 🐞 | medium | — |
| [OJS21](#ojs21) | PubMed export lists unpublished articles, and ticking one makes the whole export fail | 🐞 | medium · crash: server | — |
| [OMP1](#omp1) | Pressing "Tab Delimited Content Import Plugin" on a press's Tools page opens no page: the server fails | 🐞 | low · crash: server | issues (claude), 2026-10-01 — re-verified |
| [OMP5](#omp5) | A press importing an OMP Native XML export is warned "Unknown element sequence" for every book in a series | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [OMP6](#omp6) | From the command line, a press's Native XML import fails on any book with a publication format, and so does the export once the ONIX details are filled | 🐞 | medium · crash: server | issues (claude), 2026-10-21 — re-verified |
| [OMP8](#omp8) | Books a press imports from a CSV file are listed in its catalog but open as "404 Not Found" | 🐞 | medium · crash: server | — |
| [OMP9](#omp9) | A press's CSV import leaves out an author whose name has an accent, a hyphen or an apostrophe | 🐞 | medium | — |
| [OMP10](#omp10) | A row whose PDF is missing stops a press's CSV import with a PHP error and leaves a book without its file | 🐞 | low · crash: server | — |
| [OMP11](#omp11) | The press's CSV import offers "--dry-run" in its usage text and does not understand it | 🐞 | low | — |
| [OPS1](#ops1) | On a preprint server, the "Sections" filters of the Native XML export list filter nothing | 🐞 | low | — |
| [A14](#a14) | "Export Users" with no row ticked ends on a blank page: the server fails | ❓ | minor · crash: server | — |
| [A22](#a22) | "Export Users" leaves out an account whose only role starts on a later date | ❓ | minor | — |
| [A30](#a30) | A Site Administrator with no role in the journal finds no "Tools" in the side menu, and two tools with an error and an empty list | ❓ | minor | — |
| [A38](#a38) | A submission's categories are not in a Native XML file, so the imported copy is in none | ❓ | minor | — |
| [A41](#a41) | A contributor's "Competing Interests" statement is not in a Native XML file | ❓ | minor | — |
| [A43](#a43) | Of an affiliation in several languages, the users import keeps the one written first, even when another is the journal's language | ❓ | minor | — |
| [OJS8](#ojs8) | DOAJ "Register" checks nothing, "Validate XML before the export and registration." ticked or not | ❓ | minor | — |
| [OJS12](#ojs12) | Unpublishing an article sends DOAJ nothing, and the DOAJ tool has nothing that removes an article there | ❓ | minor | — |
| [OJS14](#ojs14) | Every PubMed export the check refuses ends in a server failure behind the "Validation errors:" page | ❓ | minor · crash: server | — |
| [OJS16](#ojs16) | A Native XML issue file leaves out a section's type words, so the imported articles are harvested as "Peer-reviewed Article" | ❓ | minor | — |
| [OJS19](#ojs19) | A Native XML export leaves out an article's JATS XML file, with a line that explains nothing | ❓ | minor | — |
| [OMP2](#omp2) | A press's Native XML export reminds the manager to fill in the press's ONIX details | ✅ | minor | — |
| [OMP3](#omp3) | A press's import creates a series the file names but the press lacks | ✅ | minor | — |

### All apps

<a id="a1"></a>
**A1 — An absent tool's address prints raw code text** · 🐞 · low.
An address that names a tool the installation does not have, such as a
bookmarked Crossref page opened on a press, should say there is no such
page; instead the page shows the "Import/Export" list as a line of raw
code text, with no heading, no menu and no way back.
Basis: probe, 2026-10-01. <sup>f-a1</sup>

<a id="a4"></a>
**A4 — A refused password still creates the account** · 🐞 · medium.
For a user whose plain-text password in the file is shorter than the
site's minimum, or empty, the results say "The user has not been
imported."; the account is nevertheless created, with its roles, and no
password signs in to it until someone resets it. The manager is told the
opposite of what happened. {OJS OMP}
Basis: probe, 2026-10-01. <sup>f-a4</sup>

<a id="a6"></a>
**A6 — "Upload File" cannot be reached with the keyboard: no revision, galley or import upload without a mouse** · 🐞 · high.
Someone who works with the keyboard alone cannot choose a file in the
upload window that the editorial workflow opens. In the window, Tab
skips "Upload File" and the "Drag and drop a file here to begin upload"
box. It goes from the component list straight to "Cancel", and no number
of Tab or Shift+Tab presses ever stops on "Upload File". The Native XML
Plugin's "Import" tab has the same box and the same fault: Tab goes
straight to "Import". Without a mouse the file picker cannot be opened,
and dropping a file needs a mouse too. So an author cannot upload a
revision, a reviewer cannot attach a file to a review, and an editor
cannot upload a production-ready file or a galley's file. On a preprint
server, neither an author making a new submission nor a moderator can add
the preprint's file. Imports cannot be started either, and the "Add a
file" window of the Submission and Publisher Libraries
(*[Submission & publisher libraries](U39-submission-and-publisher-libraries.md)*)
has the same fault. In a press's
series window, Tab passes over the cover image's "Upload File" in the
same way (*[Sections](U17-sections.md)*, Fields). New submissions to a
journal or a press are not affected: the submission form's "Add File" can
be reached and opens the file picker from the keyboard.
Basis: probe, 2026-10-01; probe, 2026-12-30. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — Going back to a Native XML "Import Results" tab, or closing one so that another shows, imports a file again, duplicating every item** · 🐞 · high.
On the Native XML Plugin page, a manager imports a file, opens another
tab, and then chooses the "Import Results" tab ("Results" on a press)
again to look at the outcome. Instead of showing it, the plugin runs the
import once more. The tab reads "The import completed successfully" and
lists the new copies under new submission numbers, and the journal,
press or server now holds another copy of every article, monograph or
preprint in the file. Nothing tells the manager this happened, but for a
file of an issue the journal already has: its warning says that
"articles will be added" (Rule 12). When the file is a published issue,
the copies are published at once: the issue's public table of contents
lists every article one more time, each copy with its own article page
and PDF. Each further visit to the tab adds another set. Closing the
results tab that is showing does the same when another is left, which
opens and imports its file again. Removing the copies is manual work,
one copy at a time.
Basis: probe, 2026-10-01 and 2027-01-02. <sup>f-a7</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS, OMP, OPS) corrects the Way round: closing the results tab showing with its "Close" link, when another results tab is left, opens that one and imports its file again. It adds that an issue file whose issue the journal has does say so ("Existing issue with id …"), against "Nothing tells the manager"; and that the Users XML Plugin runs its import again the same way, now walked (A42). The cause, `ImportExportPlugin::getBounceTab()` with `TabHandler::addTab()`, stands (2027-01-02)

<a id="a8"></a>
**A8 — A clean round trip reports errors** · 🐞 · medium.
Importing a file the app itself exported should read as a plain success.
On a journal, the success text is followed by "Errors occured:" and "The
issue identification element is missing for the article …" for each
article in no issue, and by "Warnings encountered:" and "The article …
is contained within an issue, but has no published date." for each
article assigned to an issue that is not published yet, though all of
them are imported correctly. The manager cannot tell these lines from
real failures. {OJS}
Basis: probe, 2026-10-01 and 2027-01-02. <sup>f-a8</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS) shows on screen what the report has as code, the warning "… is contained within an issue, but has no published date." for an article assigned to an unpublished issue (`NativeXmlPublicationFilter::populateObject()`) (2027-01-02)

<a id="a11"></a>
**A11 — The import/export tools' lists leave out of an export what was ticked on another page, or what a search hides** · 🐞 · medium.
The export tools (Native XML, and ONIX 3.0 on a press and PubMed on a
journal) list the submissions 100 to a page. A manager who ticks
submissions on more than one page and then exports gets a file holding
only the ticks on the page shown at that moment. The other ticks are
left out. The page says the export completed, and nothing on it counts
the ticked submissions. On a list of one page, "Select All" ticks every
line and then turns into "Select None", which unticks them. Past one
page, "Select All" ticks only the 100 lines shown and its label never
changes, so a second press does not untick them. Pressed on page 2, it
also clears the ticks made on page 1. The way round is one export per
page, or narrowing the list with the search box or "Filters" until it
fits on one page.

A search does the same on the Native XML and PubMed lists: with "Heron"
ticked and the list narrowed to "Kestrel", the export holds only a tick
on "Kestrel"; Heron's tick is back once the box is emptied. Meanwhile
the button reads "Select None" over lines with no tick, and pressed, it
clears the hidden one. With the list narrowed to nothing, the export
fails as with nothing ticked (A12).

The other lists show 25 rows a page and lose the tick itself: back on
the first page it is gone. So "Export Issues" {OJS}, "Export Users" of
the Users XML Plugin {OJS OMP}, and "Export" and "Mark registered" of
the DOAJ Export Plugin {OJS} take the ticks of the page shown alone. On
"Current Users" a tick made before a search is lost the same way.
Nothing says so.
Basis: probe, 2026-10-01 and 2027-01-02. <sup>f-a11</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS, OMP, OPS) corrects the reach, which has "Export Issues" as not affected: it drops ticks made on another page, and so do the Users XML Plugin's "Current Users" and the DOAJ Export Plugin's "Articles", 25 rows a page, where the tick is also gone on return. It adds the search: a tick it hides is left out, and "Select None" clears it unseen (`toggleSelectAll()`) (2027-01-02)

<a id="a12"></a>
**A12 — An export with nothing ticked fails** · 🐞 · low · crash: server.
"Export Articles" ("Export Submissions", "Export Preprints") or "Export
Issues" {OJS} pressed with nothing ticked should say to tick something;
instead the server fails and the results tab opens empty, with no text
and no button.
Basis: probe, 2026-10-01. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — Importing a users file with a format error leaves an empty "Results" tab instead of the reasons** · 🐞 · medium · crash: server.
A manager imports a users file that does not match the users format,
such as a user with no password, an element the format does not know, or
a file that is not XML at all. The import request fails on the server. A
"Results" tab opens with only its "Close" button and a blank panel: no
message, no notice, no sign that anything is still loading. The manager
expected the tab to list why the file was refused. No user is imported.
The manager cannot tell a refused file from one still being processed,
and has no hint of what to correct. {OJS OMP}
Basis: probe, 2026-10-01. <sup>f-a13</sup>

<a id="a14"></a>
**A14 — "Export Users" with nothing ticked fails** · ❓ · minor · crash: server.
"Export Users" pressed with no row ticked leaves the tool for a blank
page: the server fails, no file downloads, and nothing says to tick a
row. {OJS OMP}
Question: should "Export Users" with nothing ticked say to tick a row?
Lean: 🐞, as the Native tool's empty export (A12).
Basis: probe. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — For an existing account, the results say a new password was sent, or that the user was not imported, and neither is so** · 🐞 · medium.
For an account that already exists, a file password stored another way
makes the results read "…password could not be imported as is. A new
password is been send to the user email. The user has been imported.";
no email goes out and the account's own password still signs in. The
manager is told of a password change that never happened. When the
file's password is plain and too short, the line for such an account
reads "…has a plain password that is not valid. The user has not been
imported.", though the file's roles were added to it. {OJS OMP}
Basis: probe, 2026-10-01 and 2027-01-02. <sup>f-a15</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS, OMP) walked what the report has as code, not driven: an existing account with a short plain password in the file gets "The user has not been imported.", while the file's roles are added to it and its own password still signs in (`UserXmlPKPUserFilter::parseUser()`, `importUserPasswordValidation()`) (2027-01-02)

<a id="a16"></a>
**A16 — On PHP older than 8.4, a users import replaces each new user's working password and emails a new one** · 🐞 · medium.
A users file exported from OJS or OMP 3.5 or later carries each user's
password as a hash, in the form these versions store it. On a server
running PHP 8.2 or 8.3, both of which the application supports, a users
import does not recognise that form as its own. Each new account gets a
new password it must change at its first sign-in, sent in the "Journal
Registration" email ("Press Registration" on a press), and its own
password no longer signs in. The "Results" tab lists "…password could
not be imported as is. A new password is been send to the user email.
The user has been imported." for every user in the file. Accounts that
already exist get the line too, but they keep their passwords and
receive no email. Released 3.5 versions from 3.5.0-2 on carry it.
{OJS OMP} <sup>f-a16</sup>
- On PHP 8.4 the same import keeps these passwords, but replaces those
  in files from 3.4 and 3.3. <sup>php84</sup>

Basis: probe, 2026-09-27 (PHP 8.4); probe, 2026-10-01. <sup>f-a16</sup>

<a id="a19"></a>
**A19 — A tool's address with the tool's name left off fails** · 🐞 · low · crash: server.
A manager who opens a tool's address with the tool's name left off its
end should get a "not found" page, or the Tools list. Instead the server
fails, and the browser shows a blank page or its own error page (in
Chromium "This page isn’t working", "HTTP ERROR 500"), with no heading,
no menu and no link back. The Tools page's address with "/anything"
added to its end opens an empty page too, without a failure on a server
set up as PHP advises for production. Only an address typed or edited by
hand leads there. At a tool's address with the name left off, a Section
Editor gets the access-denied page, as at any tool's address.
Basis: probe, 2026-10-01 and 2027-01-02. <sup>f-a19</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS, OMP, OPS) corrects two sentences of report [pkp-e2e#255](https://github.com/pkp/e2e/issues/255): the Tools page's address with "/anything" added fails on the server only where PHP's assertions are switched on, and otherwise opens an empty page (`PKPToolsHandler::tools()`); and where the server fails, Chromium shows its own error page, not a blank one (2027-01-02)

<a id="a20"></a>
**A20 — A submission with a title prefix comes back from a Native XML export and import titled "The The …"** · 🐞 · medium.
A manager uses the "Native XML Plugin" to export a submission whose
"Prefix" (Publication › "Title & Abstract") reads "The", and imports the
file into another journal, press or server, or the same one. The copy
should come back titled as the original. Instead the prefix is doubled.
The "Import Results" tab ("Results" on a press) lists the copy as "The
The …", and the copy's workflow is headed the same. On its "Title &
Abstract", "Prefix" reads "The" and "Title" also starts with "The".
Nothing on screen calls it a problem, and the manager has to correct
each copy's title by hand.
Basis: probe, 2026-10-01. <sup>f-a20</sup>

<a id="a21"></a>
**A21 — A users import stops at the first new user without a registration date, or with an empty given name, silently leaving the rest out** · 🐞 · medium · crash: server.
The users file format lets a user's registration date be left out. When
a manager imports a file in which a user it would create has none, the
import stops at that user. The request fails on the server and the
"Results" tab opens blank. The users listed before it are imported with
their roles; that user and every one after it are not. Nothing tells the
manager which users are missing. Importing the file again with a
registration date on every user brings in the rest. The same happens at
a user whose given name is there but empty. {OJS OMP}
Basis: probe, 2026-10-01 and 2027-01-02. <sup>f-a21</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS, OMP) narrows the condition to a user the import would create (for an existing account the missing date does not matter, and the import goes on), and adds two more that stop it the same way: a registration date that is there but empty, and an empty given name (`UserXmlPKPUserFilter::parseUser()`) (2027-01-02)

<a id="a22"></a>
**A22 — "Export Users" leaves out an account whose only role starts on a later date** · ❓ · minor.
A manager can give a person a role that starts on a later date, by an
invitation's later "Start Date" or by a users import. Settings › Users
& Roles › "Users" lists that account with the role and its start date,
but "Export Users" does not list it, "Search" there does not find it,
and "Export All Users" leaves it out of the file. The manager cannot
move next year's Section Editor to another journal with this tool
until the role has begun. An account whose only role has ended is left
out the same way, which matches the list's title, "Current Users", and
so is a disabled account (Rule 26).
Question: should "Export Users" offer accounts whose role has not yet
begun? Lean: yes, since a users import keeps a later start date (Rule
24b), so the tool could move such a role, and Settings › Users &
Roles lists the account.
{OJS OMP}
Basis: probe, 2026-10-01. <sup>f-a22</sup>

<a id="a23"></a>
**A23 — Importing a users file again after an update gives each ended role a second time** · 🐞 · minor.
A journal that imported a users file on a 3.5.0 release (3.5.0-5 or
earlier) holds each ended role of that file with the day of that import
as its start, so "Editorial History" reads "2026 – 2020" for it.
Importing the same file again after the update should add nothing, as a
second import of any other file does (Rule 24) and as this one did
before the import began comparing periods. Instead the "Results" tab
reads "The import completed successfully. …", the user holds the role
twice, and "Editorial History" lists "Section editor 2026 – 2020, 2018
– 2020" ("Series editor" on a press). Nobody is told, and a manager has
to remove the second role user by user. Roles the file gives no end
date are not affected. {OJS OMP}
Since: 2026-09-30 · Basis: probe, 2026-10-01. <sup>f-a23</sup>
Report: none — risk accepted (the ruling below); pkp-e2e#1141 closed with it (2026-12-07)

> **Reviewed — Jarda, 2026-12-07**: confirmed 🐞, risk accepted. Ruling:
> a role row whose start is after its end exists only through the
> `$startDate` typo of the users import up to 3.5.0-5, which stored the
> import day for the file's start; it is known bad legacy data, and the
> import is not to handle it specially. The second role a re-import of
> the original file gives is accepted, since few journals are on 3.5 and
> fewer imported ended roles there and import the same file again. An
> export writes such a row's dates as stored and the import refuses the
> role with `invalidRolePeriod`, so it is reported, not imported
> silently. Such rows are fixed in the database until start and end
> dates can be edited in the UI, where managers will correct them. Not
> reported upstream.

<a id="a24"></a>
**A24 — Paging the export list, the dashboard or a preprint server's archive repeats some submissions and skips others** · 🐞 · medium.
A manager who pages through the Native XML Plugin's export list expects
to meet each submission once. Where submissions share a submission
date, some show on two pages and others on none, and nothing says so.
The editorial dashboard's lists, a preprint server's public "Archives"
list, a category's page and a press's catalog can do the same.

"Share a date" means the same stored value. A Native XML import stores
the day of each submission date with no time (midnight), so imported
submissions whose dates fall on the same day tie. Submissions made on
screen carry their own time and rarely tie. "Archives", a category's
page and a press's catalog sort by publication date, which is a day, so
items published on the same day tie.

A manager who exports one page at a time gets files that leave some
submissions out.
Basis: probe, 2026-10-04 and 2026-12-25; probe, 2027-01-02. <sup>f-a24</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS, OMP, OPS) paged 401 imported submissions: the export list showed 400 of them, one twice, the Dashboard 396, a press's catalog and a server's "Archives" 394. The Summary's lists lack the press's catalog, which repeated and skipped items too (2027-01-02)

<a id="a25"></a>
**A25 — Native XML import: a file over the upload limit is refused with "File size error." and no limit named** · 🐞 · low.
A manager chooses a file on the Native XML Plugin's "Import" tab that is
larger than the server's upload limit, and expects to be told what the
limit is. Instead, the box says only "File size error.", giving neither
the limit nor the file's size. Its button still reads "Upload File", as
before any file was chosen. Pressing "Import" then does nothing: no
results tab and no message. The tool's own exports pass the limit early.
With PHP's default of 2 MB, a press's export of its 18 books is 1.7 MB,
and the same press with 36 books exports 3.4 MB, which the box refuses.
So the tool can refuse a file it has just made, and nothing on the page
says why or what to do. The same bare message appears in every upload
box with "Drag and drop a file here to begin upload" and an "Upload
File" button: the Users XML Plugin's import, the "Upload File" window of
the workflow's file lists, the publisher library, plugin upload and the
profile picture, and a preprint server's submission wizard. The settings
forms' image boxes, and the submission wizard's file list of a journal
and a press, do name the file's size and the limit ("File is too big
(3MiB). Max filesize: 2MiB."). An empty file is refused with "File size
error." too.
Basis: probe, 2026-10-21 and 2027-01-02. <sup>f-a25</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS, OMP, OPS) corrects "the submission wizard's file list": a preprint server's wizard names neither the size nor the limit, and only a journal's and a press's does. It adds that an empty file gets the same "File size error." (2027-01-02)

<a id="a27"></a>
**A27 — "OK" in "Export All Users" downloads the users file but leaves the "Confirm" window open over the list** · 🐞 · low.
A manager presses "Export All Users" on the Users XML Plugin's "Export
Users" tab and answers "OK" in the "Confirm" window that asks "Are you
sure you wish to export all users?". The file downloads, and the window
should close. Instead it stays open over the list, still asking the
question. The manager's next press on the list only closes the window,
and the press after it does what was meant. Escape closes the window
too. Its own "OK" and "Cancel" are greyed out from the first "OK" on, so
neither closes it. {OJS OMP}
Basis: test run + probe, 2026-11-13. <sup>f-a27</sup>

<a id="a28"></a>
**A28 — Users XML Plugin: after "Import Users", the "Export Users" list leaves out the accounts just imported** · 🐞 · low · {OJS OMP}.
A press or journal manager imports a users file on the Users XML
Plugin's "Import Users" tab, reads the success sentence, and presses the
"Export Users" tab of the same page. "Current Users" should list the new
accounts. Instead it is the list the page opened with: the same count,
and none of the new accounts is there to tick.
Nothing is lost, but the manager may take the import for a failure.
Importing the file again changes nothing, and the list still leaves the
accounts out. Searching the list for the new names, or opening the tool
again, shows them.
Basis: test run, 2026-11-16. <sup>f-a28</sup>

<a id="a29"></a>
**A29 — Native XML Plugin refuses the articles of a section abbreviated "0"** · 🐞 · medium.
The section's "Edit" window accepts "0" as its "Abbreviation", but the
Native XML Plugin treats such a section as having none. Exporting an
article (a preprint) of that section lists the line of Rule 16b, "The
article "{title}" was exported without a section because its section
"{section}" does not have an abbreviation. …", and writes the file with
no section for it. Importing that file, into this journal or another, is
refused whole with "Nothing was imported because the article "{title}"
does not have a section." (Rule 12a). The manager expected the file to
name the section "0" and to import. The messages blame an abbreviation
that is there, and no article of such a section makes the round trip;
before 2026-12-16 the export itself ended in a server error. The way
round is to give the section another abbreviation before exporting. {OJS
OPS}
Basis: probe, 2026-12-16. <sup>f-a29</sup>

<a id="a30"></a>
**A30 — A Site Administrator with no role in the journal finds the tools half open** · ❓ · minor.
A Site Administrator who holds no role in a journal has no "Tools" in
its side menu, yet opens the Tools page by its address and finds every
tool. The Native XML Plugin, and a journal's PubMed XML Export Plugin,
open under a window headed "Error" that reads "The current role does not
have access to this operation."; after "OK" the list reads "No
submissions found." though there are some. "Export Issues", the users
tool and the DOAJ tool work.
Question: should the Site Administrator be let in fully, or kept out?
Lean: none; either way the page and its lists should agree.
Basis: probe, 2027-01-02. <sup>f-a30</sup>

<a id="a31"></a>
**A31 — With two or more results tabs, an earlier one's "Close" cannot be pressed** · 🐞 · low.
A manager with two or more results tabs, in the Native XML Plugin or the
Users XML Plugin, presses "Close" on an earlier one. The next tab's name
lies over that word, so the next tab opens instead, and runs again (A7,
A42). Only the last tab can be closed. On the Users XML Plugin, Enter or
Space on a focused "Close" closes nothing either.
Basis: probe, 2027-01-02. <sup>f-a31</sup>

<a id="a32"></a>
**A32 — After a too-large file is refused, "Import" still imports the file chosen before it** · 🐞 · medium.
With a file up on the Native XML Plugin's "Import" tab, a manager
presses "Change File" and chooses one over the upload limit. The file
name goes, and the box reads "File size error." beside "Upload File", as
if nothing were up. "Import" then imports the first file, under the
success text, though the page no longer named it. The journal gains
submissions the manager did not mean to import, and removing them is
manual work.
Basis: probe, 2027-01-02. <sup>f-a32</sup>

<a id="a33"></a>
**A33 — Native XML import into another install fails for submissions whose files a decision copied to a later stage** · 🐞 · high.
A journal or press manager who moves submissions to another install
with Tools › "Native XML Plugin" gets "The process failed" with a
database error, and nothing in the XML file is imported. This happens
whenever one of the submissions has a file that an editor's decision
copied to a later stage, as "Accept and Skip Review", "Accept
Submission" and "Send to Production" do with the files they offer
ticked. Published articles and books that went through those decisions
are caught too. When the same XML file is imported back into the install
it came from, where the original file still is, the import succeeds. The
import from the command line fails the same way. The only way round is
to edit the XML by hand. {OJS OMP}
Basis: probe, 2027-01-02. <sup>f-a33</sup>

<a id="a34"></a>
**A34 — A Native XML import without the publication's internal ID takes down the journal's home page and listings** · 🐞 · high · crash: both.
A manager imports a Native XML file whose `<publication>` has no
`<id type="internal">` element, which the format allows. The results tab
opens empty, because its request fails on the server, yet the item has
been added. From then on, every public page that lists the imported item
fails on the server: on a journal the page of the issue it is in, and
the journal's home page when that is the current issue; on a press the
"Catalog"; on a preprint server the home page and "Archives". Nothing on
screen says why. On the Dashboard the submission's row shows only its
number and opens nothing, and the Native XML Plugin's export list stays
empty, so the manager cannot remove the item on screen. Files exported
from the application carry the element; files made by other tools may
not.
Basis: probe, 2027-01-02. <sup>f-a34</sup>

<a id="a35"></a>
**A35 — Enter in the export list's search box starts an export, or empties the box** · 🐞 · low · crash: server.
A manager types a word in the export list's search box and presses
Enter, expecting the list to narrow. Pressed at once, or in an empty
box, Enter runs the export as the button does. With nothing ticked, the
server fails: the Native XML Plugin opens an empty "Export Submissions
Results" tab, and a journal's PubMed tool the "Validation errors:" page.
With a line ticked, its file is exported. Pressed after the list has
narrowed, Enter empties the box and the whole list is back.
Basis: probe, 2027-01-02. <sup>f-a35</sup>

<a id="a36"></a>
**A36 — A word typed in the export list's search box makes the page ask about unsaved changes** · 🐞 · low.
A manager who has searched the Native XML Plugin's export list and then
chooses another tab is asked "The data on this form has changed. Do you
wish to continue without saving?"; leaving the page, by a line's "View"
too, makes the browser ask. There is nothing to save, and on the way
back from another tab the word and the ticks are still there. A tick,
"Select All", a filter or an export asks nothing, though leaving the
page loses the ticks.
Basis: probe, 2027-01-02. <sup>f-a36</sup>

<a id="a37"></a>
**A37 — A submission's "Supporting Agencies" are lost in a Native XML export and import** · 🐞 · medium.
A Native XML export and import should bring back a submission's metadata.
Its "Supporting Agencies" are in the file, but the imported copy has
none, and the results tab says nothing. Keywords, subjects and
disciplines arrive. The manager types the agencies again.
Basis: probe, 2027-01-02. <sup>f-a37</sup>

<a id="a38"></a>
**A38 — A submission's categories are not in a Native XML file** · ❓ · minor.
A submission's categories are not in the exported file, so the imported
copy is in none, and nothing says so.
Question: should the file carry them? Lean: 🐞, low.
Basis: probe, 2027-01-02. <sup>f-a38</sup>

<a id="a39"></a>
**A39 — From the command line, a Native XML export reports success for a submission that is not the journal's** · 🐞 · low.
Asked for a number that no submission has, or that belongs to another
journal, the command-line export prints "The export completed
successfully." and writes a file with nothing in it.
Basis: probe, 2027-01-02. <sup>f-a39</sup>

<a id="a40"></a>
**A40 — From the command line, a Native XML import prints a raw text key for a file that is not there** · 🐞 · low.
On a press and a preprint server, an import file that is not there
prints the raw text
"##plugins.importexport.common.export.error.inputFileNotReadable##",
where a journal reads "The input file {file} is not readable.".
{OMP OPS}
Basis: probe, 2027-01-02. <sup>f-a40</sup>

<a id="a41"></a>
**A41 — A contributor's "Competing Interests" statement is not in a Native XML file** · ❓ · minor.
A contributor's "Competing Interests" statement does not come back from
a Native XML export and import, and nothing says so.
Question: should the file carry the statement? Lean: 🐞, low: where the
journal requires it, the copy's contributor window shows the box marked
"Required" and empty.
Basis: probe, 2027-01-02. <sup>f-a41</sup>

<a id="a42"></a>
**A42 — Going back to an earlier "Results" tab of the Users XML Plugin imports its file again** · 🐞 · medium.
A manager imports a users file, goes to another tab, and opens its
"Results" tab again to read it. The plugin runs the import once more.
Accounts and roles that are still as the file says stay as they are, so
usually nothing shows. But when the manager has ended one of the file's
roles in between ("Remove Role" on the user's roles page), the role is
given again from that moment, and the tab reads the success sentence.
Closing the "Results" tab that is showing runs the one before it again.
{OJS OMP}
Basis: probe, 2027-01-02. <sup>f-a42</sup>

<a id="a43"></a>
**A43 — Of an affiliation in several languages, the users import keeps the one written first** · ❓ · minor.
An exported users file holds an affiliation in every language the
profile has. Imported, only the first one written is kept. When that is
French (Canada), the new account's profile has an empty English
"Affiliation" in an English journal. The results read the success
sentence. {OJS OMP}
Question: should the import keep every language the file gives? Lean:
yes, the export writes them all.
Basis: probe, 2027-01-02. <sup>f-a43</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — DOAJ export list's issue link opens the issue's window headed "DOI Plugin Settings"** · 🐞 · low.
A journal manager or editor who presses an issue's name in the DOAJ
Export Plugin's "Articles" list gets that issue's window, with its
"Table of Contents", "Issue Data" and "Issue Galleys" tabs, but headed
"DOI Plugin Settings" instead of the issue's name. The heading was
borrowed from the DOI export tools' settings link and never fitted this
window. Nothing is lost; only the heading misleads.
Basis: probe, 2026-10-01. <sup>f-ojs1</sup>

<a id="ojs5"></a>
**OJS5 — "Cancel" on the PubMed and DOAJ tools' Settings tabs does nothing, and both forms announce required fields** · 🐞 · low.
On the "Settings" tab of the PubMed XML Export Plugin and of the DOAJ
Export Plugin, a journal manager who has typed a change and presses
"Cancel" under the form expects the change to be thrown away. Nothing
happens: the typed text stays in the box and no message shows. "Cancel"
does turn off one thing: the question the tool asks before another of
its tabs opens with an unsaved change. After "Cancel", the manager can
open "Export Articles" or "Articles", or leave the page, without being
asked. Back on "Settings", the typed text is still in the box, unsaved.
Both forms also end with "Required fields are marked with an asterisk:
*", though no field on them is required or marked with an asterisk.
Basis: probe, 2026-10-01 and 2027-01-02. <sup>f-ojs5</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS) adds that the form's "Cancel" also turns off the browser's own question on leaving the page with a change unsaved, and corrects the DOAJ key's box, which shows the typed key as plain text on 3.5, not as dots (2027-01-02)

<a id="ojs6"></a>
**OJS6 — DOAJ export list's title and author search finds nothing unless the letter case matches** · 🐞 · low.
On a journal whose database is PostgreSQL, a journal manager who
searches the DOAJ Export Plugin's list of articles by "Article Title" or
"Authors" gets "No Items" unless they type the letter case exactly as it
is stored. "signalling" finds nothing where "Signalling" finds "The
Signalling Theory Dividends", and "alan mwandenga" nothing where "Alan
Mwandenga" finds it ("Authors" takes the whole name only, Rule 36a).
Nothing is lost: retyping with the stored capitals, or paging through
the list, finds the article. But "No Items" reads as if the article
were not there to export or deposit.
Installations on MySQL were not checked, for want of a MySQL install;
MySQL's default collations compare text without case, so they are not
expected to show it. The other export tools' lists (Crossref and
DataCite on the DOIs page, Native XML, PubMed) search through another
query that ignores case.
Basis: probe, 2026-10-01. <sup>f-ojs6</sup>

<a id="ojs8"></a>
**OJS8 — "Register" skips the XML check** · ❓ · minor.
"Validate XML before the export and registration." promises a check
before registration, but "Register" checks nothing, box ticked or not:
it sends the articles to DOAJ at once, those included for which
"Export" with the box ticked is refused (Rule 40).
Question: should "Register" validate the file when the box is ticked?
Lean: 🐞 minor, since the label names registration.
Basis: probe. <sup>f-ojs8</sup>

<a id="ojs10"></a>
**OJS10 — A journal manager's "Export Issues" list shows the issues in no set order** · 🐞 · low.
The "Export Issues" list of the "Native XML Plugin" and of the "PubMed
XML Export Plugin" should list a journal's issues in an order a manager
can follow, as the Issues page does. Instead the list is not sorted by
anything the manager can see: published and unpublished issues come
mixed, and the current issue need not come first. An issue that a
manager edits and saves keeps its place. The export itself works.
But to find the issue to tick, the manager reads the whole list, page
after page once the journal has more than 25 issues. Seen on PostgreSQL;
MySQL was not checked.
Since: 2021-08-30 · Basis: probe, 2026-10-01 and 2027-01-02. <sup>f-ojs10</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS) did not see the Summary's and the Cause's "moves to the end": three issues, each edited and saved in turn, kept their places (2027-01-02)

<a id="ojs12"></a>
**OJS12 — Unpublishing an article tells DOAJ nothing** · ❓ · minor.
When a journal unpublishes an article that DOAJ lists, nothing is sent
to DOAJ, and the tool offers "Register", "Export" and "Mark registered"
but nothing that removes an article there. Published again, the article
reads the status it had before (Rule 44). DOAJ goes on listing an
article the journal has withdrawn until someone removes it at DOAJ by
hand.
Question: should unpublishing an article ask DOAJ to remove its record?
Lean: a gap, minor: a withdrawn article should not stay listed. Against
it: the app keeps no DOAJ number for the record, so it has nothing to
name in a removal request.
Basis: probe, 2026-10-09. <sup>f-ojs12</sup>

<a id="ojs13"></a>
**OJS13 — From the command line, the PubMed tool's export of an issue stops with a PHP error and writes no file** · 🐞 · medium · crash: server.
Run from the server's command line, the PubMed tool's export of an
issue should write the PubMed file of that issue's articles, as "Export
Issues" does on the tool's page. Instead the command stops with a PHP
fatal error and writes no file, whichever issue is named, and also when
`issue` has no number after it, where it should print its usage. Near
it, a journal path that does not exist prints the raw text
"##plugins.importexport.pubmed.error.unknownJournal##".

The way round is "Export Issues" on the tool's page, or the same
command's export of articles, given the submission ID of every article
in the issue.
Basis: probe, 2026-12-24 and 2027-01-02. <sup>f-ojs13</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS) adds a second condition, `issue` with no number, which stops with a PHP error instead of printing the usage, and the raw key "##plugins.importexport.pubmed.error.unknownJournal##" for a journal path that does not exist (`PubMedExportPlugin::executeCLI()`) (2027-01-02)

<a id="ojs14"></a>
**OJS14 — Every PubMed export the check refuses ends in a server failure** · ❓ · minor · crash: server.
When a PubMed export fails the check (Rule 31: nothing ticked, an
article with no publication date or in no issue, or a journal with no
ISSN), the journal manager gets the "Validation errors:" page, the
tool's intended answer, but the server fails while sending it instead of
answering normally. The page reads the same and nothing is lost; each
refusal leaves an error in the server's log, so whoever watches that log
sees server failures that are only refused files.
Question: should a refused export be answered as a normal page? Lean:
🐞 minor: the refusal is expected, and the failure comes from an error
the tool never catches.
Basis: probe, 2026-12-14. <sup>f-ojs14</sup>

<a id="ojs15"></a>
**OJS15 — Native XML Plugin refuses the issue files that bring in a section abbreviated "0"** · 🐞 · medium.
An issue file that brings in a section abbreviated "0", one the
journal does not have yet, should import with that section, as it did
before 2026-12-16. Instead it is refused whole with "Nothing was
imported because the section "{title}" in the issue "{issue}" does not
have both a title and an abbreviation." (Rule 18a), and neither the
issue nor the section is created. The message blames an abbreviation
that is there. Creating the section, abbreviated "0", in the importing
journal first does not help with a file the plugin exported: the file
names no section for the article, and the import is refused with
"Nothing was imported because the article "{title}" does not have a
section." (A29). The way round is to give the section another
abbreviation before exporting.
Since: 2026-12-16 · Basis: probe, 2026-12-16 and 2027-01-02. <sup>f-ojs15</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OJS) corrects the Way round: creating the section "0" in the importing journal first does not let in a file the plugin exported, since that file names no section for the article; only another abbreviation, given before exporting, does (2027-01-02)

<a id="ojs16"></a>
**OJS16 — A Native XML issue file leaves out a section's type words, so the imported articles are harvested as "Peer-reviewed Article"** · ❓ · minor.
A journal's section "Essays" has "Zymurgy Digest" in the box "Identify
items published in this section as a(n)", and the records the journal
hands to harvesters ([OAI-PMH](U19-oai-pmh.md)) give its articles that
type. The section's issue is exported and imported into another journal.
There the import makes the section with the box empty, and the same
article's record reads "Peer-reviewed Article". Neither the export's
results nor the import's mention it.
Question: should the file carry the words? Lean: yes, a defect; the
section's title, abbreviation, policy and tick boxes travel in the same
file.
Basis: probe, 2026-12-31. <sup>f-ojs16</sup>

<a id="ojs17"></a>
**OJS17 — An Editor whose role may not change settings finds "Loading" for good on the PubMed and DOAJ tools' "Settings" tab** · 🐞 · low.
With "Permit changes to Settings" unticked, an Editor or a Production
Editor who opens the PubMed XML Export Plugin or the DOAJ Export Plugin
sees "Loading" on "Settings", the tab that opens first, for as long as
they wait: no form comes and nothing says why. The tools' other tabs,
and the other tools, work.
Basis: probe, 2027-01-02. <sup>f-ojs17</sup>

<a id="ojs18"></a>
**OJS18 — An article whose issue is shown by its title alone is imported into an issue named "Vol. No. ()"** · 🐞 · low.
A journal shows an issue by its title alone ("Special Owls"; "Volume",
"Number" and "Year" unticked on "Issue Data"). An article of it,
exported and imported into a journal that lacks the issue, gets a new
unpublished issue that "Future Issues" lists as "Vol. No. ()". The
article's public page names that issue too, in its breadcrumb and under
"Issue". The title is kept in the issue's "Title" box, but the issue is
set to show volume, number and year, which are empty.
Basis: probe, 2027-01-02. <sup>f-ojs18</sup>

<a id="ojs19"></a>
**OJS19 — A Native XML export leaves out an article's JATS XML file** · ❓ · minor.
An article's uploaded JATS XML file is left out of the export, with the
line "The submission file {number} was skipped because it does not have
a valid file stage." under "Submission File".
Question: should the file carry it? Lean: 🐞: it is the article's own
content, and the line tells a manager nothing.
Basis: probe, 2027-01-02. <sup>f-ojs19</sup>

<a id="ojs20"></a>
**OJS20 — Native XML Plugin refuses an issue file whose section has no abstract word count, with a PHP type error** · 🐞 · medium.
A journal manager imports an issue file with Tools › Import/Export ›
"Native XML Plugin", and one of the file's sections has no
`abstract_word_count` attribute, which the plugin's format allows. The
import is refused whole: "Import Results" reads "The process failed"
with a PHP type error, and nothing in the file is imported. The message
does not say what to change, and only an edit of the file gets round it.
The journal's own export always writes the attribute, so the files that
meet this are made by hand or by other tools.
Basis: probe, 2027-01-02. <sup>f-ojs20</sup>

<a id="ojs21"></a>
**OJS21 — PubMed export lists unpublished articles, and ticking one makes the whole export fail** · 🐞 · medium · crash: server.
The "PubMed XML Export Plugin" lets a journal manager or editor tick any
submission on its "Export Articles" tab, unpublished ones included.
PubMed's format requires a publication date, which an unpublished
article usually lacks. One such article in the selection makes the whole
export fail on the server: no file downloads, and a page of "Validation
errors:" appears instead. "Select All" therefore fails on any journal
with work in progress. Neither the list nor the errors say which
articles are unpublished. The way round is to look up the published
articles on the Dashboard and tick only those, or to export whole
published issues on the "Export Issues" tab. An unpublished article
whose issue has a date is not refused: the file gives it to PubMed as
published, and the manager gets no sign.
Basis: probe, 2027-01-02. <sup>f-ojs21</sup>

### OMP

<a id="omp1"></a>
**OMP1 — Pressing "Tab Delimited Content Import Plugin" on a press's Tools page opens no page: the server fails** · 🐞 · low · crash: server.
A press's Tools list links "Tab Delimited Content Import Plugin".
Pressing it makes the server fail, and the browser shows a blank page or
its own error page (in Chromium "This page isn’t working", "HTTP ERROR
500"). The tool works only from the server's command line, and the page
behind the link was meant to say so and name the command. Nothing is
lost, since the tool imports nothing through the screens. But a press
manager who presses the link learns nothing about how to use the tool.
Every press shows the link, with no setting needed.
Basis: probe, 2026-10-01 and 2027-01-02. <sup>f-omp1</sup>
Report: refresh owed — the 3.5 drive of 2027-01-02 (OMP) corrects "opens a blank page": Chromium shows its own error page, "This page isn’t working", "HTTP ERROR 500" (2027-01-02)

<a id="omp2"></a>
**OMP2 — The press's Native XML export asks for ONIX details** · ✅ · minor.
On a press the Native XML "Export" tab shows the reminder of Rule 19
while the press's ONIX details are incomplete, since a press's export
can carry ONIX metadata; a journal's and a preprint server's export tabs
have no such line. An Editor whose role has "Permit changes to Settings"
unticked reads the same reminder and follows "Press Settings" to "The
current role does not have access to this operation.".
Since: 2016-04-04 · Basis: probe, 2027-01-02. <sup>f-omp2</sup>

<a id="omp3"></a>
**OMP3 — A press's import creates a missing series** · ✅ · minor.
A monograph naming a series the press lacks is imported with the
warning "Unknown series {path}", and the press gains that series with
the file's title; a journal and a preprint server refuse a file with
an unknown section (Rule 12a). The press's import is written to create
the series.
Basis: probe. <sup>f-omp3</sup>

<a id="omp5"></a>
**OMP5 — A press importing an OMP Native XML export is warned "Unknown element sequence" for every book in a series** · 🐞 · low.
Importing a Native XML file exported from OMP, the press's own or
another press's, should read as a plain success. Instead the success
text is followed by "Warnings encountered:", "Publication" and one line
"Unknown element sequence" for each book that belongs to a series. The
lines name no book and nothing the manager could correct, and the
manager cannot tell them from a real warning. The books are imported,
each in its series. The same unread element also carries the series'
place in the press's list of series, so when the import has to create a
series the press lacks, that series gets order 0 instead of the file's.
One element the import does not read causes both, and one fix clears
both.
Basis: probe, 2026-10-21. <sup>f-omp5</sup>

<a id="omp6"></a>
**OMP6 — From the command line, a press's Native XML import fails on any book with a publication format, and so does the export once the ONIX details are filled** · 🐞 · medium · crash: server.
Run from the server's command line, a press's Native XML import should
do what the "Import" tab does. Instead a file with any book that has a
publication format stops with "The process failed. Check below for
errors/warnings." and a PHP type error, and nothing from the file is
imported. The export fails the same way once the press has filled its
four ONIX details on Settings › Press › "Masthead" ("Press Publisher
Name", "Geographical Location", "Publisher Code Type", "Publisher
Code"): from then on, the command-line export of any book with a
publication format writes no file. Either way the tool ends with a
success status, so a script that runs it is not told. The same file
imports on the "Import" tab, and the same book exports on the "Export"
tab, with its formats; that is the way round, within the upload size the
server allows. One change in OMP fixes both.
Basis: probe, 2026-10-21. <sup>f-omp6</sup>

<a id="omp8"></a>
**OMP8 — Books a press imports from a CSV file are listed in its catalog but open as "404 Not Found"** · 🐞 · medium · crash: server.
A press loads published books in bulk with "Tab Delimited Content Import
Plugin", which runs from the server's command line. The tool reports
each book as "successfully imported" and the press's "Catalog" lists it,
but its version was never published, so a reader who presses the title
gets "404 Not Found". The Dashboard counts such a book as "Published",
and a signed-in Press Manager gets the book's page with "This is a
preview and has not been published.", so editors have little sign of it.
The press's RSS 2.0 feed also fails with a server error while it
includes such a book. An editor can open each book and publish it by
hand.
Basis: probe, 2027-01-02. <sup>f-omp8</sup>

<a id="omp9"></a>
**OMP9 — A press's CSV import leaves out an author whose name has an accent, a hyphen or an apostrophe** · 🐞 · medium.
Run from the command line, the "Tab Delimited Content Import Plugin"
skips such an author with the line "The author "José
Núñez<jose@mail.test>" has an invalid format and was skipped.", and
imports the book without them.
Basis: probe, 2027-01-02. <sup>f-omp9</sup>

<a id="omp10"></a>
**OMP10 — A row whose PDF is missing stops a press's CSV import and leaves a book without its file** · 🐞 · low · crash: server.
The "Tab Delimited Content Import Plugin" stops with a PHP error at a
row whose PDF is not there. It prints nothing for that row, the rows
after it are not read, and the book is already there, under "Published",
with a "PDF" format holding no file. A row naming an unknown press or
language is skipped with a message and the run goes on.
Basis: probe, 2027-01-02. <sup>f-omp10</sup>

<a id="omp11"></a>
**OMP11 — The press's CSV import offers "--dry-run" and does not understand it** · 🐞 · low.
The usage text of the "Tab Delimited Content Import Plugin" says "The
--dry-run option can be used to test without making changes."; given it,
the tool answers "The file "--dry-run" does not exist.  Exiting.".
Basis: probe, 2027-01-02. <sup>f-omp11</sup>

### OPS

<a id="ops1"></a>
**OPS1 — The "Sections" filters of the Native XML export list filter nothing** · 🐞 · low.
A manager of a preprint server presses a section under "Filters" and
expects its preprints alone. The line turns on, the list loads again,
and every preprint is still there. Nothing says the filter did nothing,
so an export made with "Select All" holds other sections' preprints.
Basis: probe, 2027-01-02. <sup>f-ops1</sup>

### Retired

<a id="a2"></a>
**A2 — Users files never keep the masthead choice** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13390).

<a id="a3"></a>
**A3 — Every imported role starts today** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13390).

<a id="a17"></a>
**A17 — Importing a users file again gives a later-dated role again** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13412).

<a id="a18"></a>
**A18 — An empty or unreadable role date stops a users import part-way** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13412).

<a id="ojs3"></a>
**OJS3 — PubMed files lost the journal's title once the PubMed tool's Settings were saved with no NLM abbreviation** · ✅ · retired. Fixed upstream (pkp/ojs#5896, for pkp/pkp-lib#13449).

<a id="a5"></a>
**A5 — The daily DOAJ deposit sent other journals' "Needs Sync" articles and unpublished versions to DOAJ** · ✅ · retired. Not on this version.

<a id="a10"></a>
**A10 — Native XML export list: no "Stages" filter finds published submissions** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — A published article, book or preprint imported with the Native XML Plugin is missing from the Dashboard's "Published"** · ✅ · retired. Not on this version.

<a id="ojs2"></a>
**OJS2 — With "DOAJ Plugin" switched off, the Plugins list still shows its export tool as on** · ✅ · retired. Not on this version.

<a id="ojs9"></a>
**OJS9 — A DOAJ deposit that cannot connect to DOAJ leaves the article "Submitted" for good, with no error** · ✅ · retired. Not on this version.

<a id="ojs11"></a>
**OJS11 — The daily deposit never sends a "Failed" article again** · ✅ · retired. Not on this version.

<a id="omp4"></a>
**OMP4 — A press's command-line CSV import stops with a fatal error, imports nothing and leaves an empty submission** · ✅ · retired. Not on this version.

<a id="omp7"></a>
**OMP7 — Users XML Plugin: after "Import Users", the "Export Users" list leaves out the accounts just imported** · ✅ · retired. Duplicate of A28.

<a id="ojs4"></a>
**OJS4 — PubMed exports depended on NLM's site** · ✅ · retired. Fixed upstream (pkp/ojs#6209, for pkp/pkp-lib#13970).

<a id="ojs7"></a>
**OJS7 — Validated DOAJ exports depended on DOAJ's site** · ✅ · retired. Fixed upstream (pkp/ojs#6234, for pkp/pkp-lib#14002).

<a id="a9"></a>
**A9 — Native XML import of an article in a missing section shows nothing and leaves an unopenable submission** · ✅ · retired. Fixed upstream (pkp/ojs#6228 and pkp/ops#1575, for pkp/pkp-lib#13144).

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2027-01-02: OJS
`1838d13871`, OMP `079b6c4f8` and OPS `807f78b9f5`, each with lib/pkp
`8b5600c3fc`; lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS).
A probe or test run dated before 2027-01-02 was made on the apps'
development line, unless its note names `stable-3_5_0` or 3.5; it is
kept where the code it passed through reads the same here. Most of the
walks for the issue reports cited under the findings were made on
`stable-3_5_0` too, at the commits each report names. The claim check of
2027-01-02 drove this version on OJS, OMP and OPS (3.5.0.7), two runs
each or more, on scratch journals, presses and servers, with PostgreSQL
and PHP 8.3. Its kept scripts are
`lines/stable-3_5_0/shared/playwright/checks/U63-stable-3_5_0/K<n>/k<n>.js`,
cited below as K1 to K5 with the part's name; each header lists the
parts. The notes q1 to q22 are what that check settled. The Tools page,
the tool list, the shared import/export base class and the users grid
are lib/pkp code each app dispatches unchanged (each
`pages/management/index.php` routes `tools`, `importexport`,
`permissions`, `resetPermissions` to
`PKP\pages\management\PKPToolsHandler`); the tools themselves are each
app's own plugin directories, so the per-app seams are the plugins each
app ships and their templates and locale files, named below (multi-app
rule 8). The test installs cannot reach outside sites (NLM, DOAJ); notes
n and q5 to q7 say what that left to a stand-in.

<a id="fn-a"></a>
**a** — `PKPToolsHandler::__construct()` assigns `tools`,
`importexport`, `permissions` to `ROLE_ID_MANAGER` and
`ROLE_ID_SITE_ADMIN`; `ManagementHandler::authorize()` adds
`ContextAccessPolicy` and adds `CanAccessSettingsPolicy` only for the
`settings` op, so "Permit changes to Settings" (`user_groups.permit_settings`)
does not gate Tools. Every tool page and action is a `management/importexport/plugin/{name}/{op}`
request through the same handler. The side menu's "Tools" entry:
`PKPTemplateManager` `$menu['tools']` for `ROLE_ID_MANAGER` /
`ROLE_ID_SITE_ADMIN` (no `permitSettings` check, unlike `$menu['settings']`).
The grids the pages load (`ExportableUsersGridHandler`,
`ExportableIssuesListGridHandler` via `IssueGridHandler`,
`ExportPublishedSubmissionsListGridHandler`) assign `fetchGrid` and
`fetchRow` to the same two roles. The OJS Editor and Production Editor
groups are `ROLE_ID_MANAGER` (users.md "Traps"); OPS's only
manager-level group is its manager. The "Journal Registration"
recipient: note l. Live-probed 2026-09-27 (Actors rows 1–2, Settings
bullet 1), three apps: the Editor and Production Editor with "Permit
changes to Settings" off
(`roles.{editor,productionEditor}.permitSettings: false`) see "Tools" and no "Settings" in the side menu and open Tools,
its list, the Native and Users pages; the Section Editor, Copyeditor
(OPS Editorial Board Member), Reviewer, Author and Reader are
redirected to `user/authorizationDenied` at `management/tools` and at
each tool's address; signed out, the Login page. `admin` is listed as
"Journal manager" ("Press manager", "Preprint Server manager") on
`publicknowledge` and on scratch contexts. On Settings › Users & Roles ›
"Roles" the Editor's and Production Editor's forms show "Permit
changes to Settings" ticked. Live-probed 2027-01-02 on `stable-3_5_0`,
two runs, three apps (K1, parts `roles`, `permit`, `norole`): every role
an app ships at the Tools page and at every tool's address, as Actors
rows 1 and 2 say; the two boxes unticked and ticked again on screen; the
manager's own row has "Edit" too, and its form the same box, ticked and
greyed out, for the manager and for `admin`. The two "Settings" tabs
that stay on "Loading": note f-ojs17. `admin` with no role in the
context: note f-a30.

<a id="fn-b"></a>
**b** — Live-probed 2026-09-27 (Rule 1), three apps: the heading,
the two tabs with "Import/Export" selected on arrival, the reset on
"Permissions" as Publication metadata's Rule 14 quotes it.
`lib/pkp/templates/management/tools/index.tpl`: heading
`navigation.tools` "Tools"; tabs `navigation.tools.importExport`
"Import/Export" (op `importexport`) and
`settings.libraryFiles.category.permissions` "Permissions" (op
`permissions`), then the hook `Templates::Management::Settings::tools`,
which no plugin in the three checkouts registers. The Permissions tab and
`tools/resetPermissions` belong to the Publication metadata spec's
Rule 14.

<a id="fn-c"></a>
**c** — `PKPToolsHandler::importexport()` loads the `importexport`
category from disk (`PluginRegistry::loadCategory('importexport')`, not
enabled-only) and renders `management/tools/importexport.tpl`:
`<a href="{url op="importexport" path="plugin"|to_array:name}">{displayName}</a>:&nbsp;{description}`
per plugin of `PluginRegistry::getPlugins('importexport')`. Plugin directories:
OJS `plugins/importexport/{doaj,native,pubmed,users}`; OMP
`plugins/importexport/{csv,native,onix30,users}`; OPS
`plugins/importexport/native` only. The generic plugins register the
others into the category: OJS `generic/crossref`, `generic/datacite`;
OPS `generic/crossref`. Names and descriptions:
`plugins.importexport.{native,pubmed,users,doaj,crossref,datacite,csv,onix30}.displayName`
/ `.description` in each plugin's `locale/en/locale.po`. Live-probed
2026-09-27: the lines are `<a>name</a>:&nbsp;description`, strings
verbatim, on `publicknowledge` and on a new scratch context of each
app. The order (code read, lib/pkp, 2026-09-27): `loadCategory()` sorts
by `getSeq()` alone, 0 for every tool, a stable sort, so the lines come
in the order the tools were registered during the request. First the
tools a generic plugin registers as it loads (Crossref, DataCite), in
the row order of `VersionDAO::getCurrentProducts()`, a
`versions` ⟕ `plugin_settings` query with no ORDER BY, whose row order
follows the database's join plan and physical row order and so shifts
as plugin settings are written anywhere on the install; then the tools
of `plugins/importexport/`, in `loadFromDisk()`'s `FilesystemIterator`
order, the file system's unsorted directory order (OJS: doaj, native,
pubmed and users, in whatever order the disk gives). Nothing on screen
orders the list. DOAJ's description reads "Export article metadata to
the Directory of Open Access Journals (DOAJ)." from pkp/pkp-lib#12939
(here ojs `4342473090`, 2026-10-05).

<a id="fn-d"></a>
**d** — `ImportExportPlugin::display()` assigns `pageTitle` (the display
name) and `breadcrumbs` [`navigation.tools` → `management/tools`, the
plugin's name]; `layouts/backend.tpl` prints them as
`app__breadcrumbs`. Live-probed 2026-09-27: the Native, Users, PubMed,
DOAJ and ONIX pages have the name as heading and the trail "Tools / …",
whose "Tools" returns to the Tools page; the Crossref and DataCite pages
(OJS; OPS Crossref) have an empty heading and no trail. "Import/Export Data"
opens the same address in the same tab, three apps. `ImportExportPlugin::getActions()` gives the Plugins
list's row the `manager.importExport` "Import/Export Data" link to
`management/importexport/plugin/{name}`. The Users XML template on OMP
prints `plugins.importexport.users.displayName` instead of
`$pageTitle` (same words).

<a id="fn-e"></a>
**e** — Native templates: `ojs/plugins/importexport/native/templates/index.tpl`
(tabs `plugins.importexport.native.import` "Import",
`.exportSubmissions` "Export Articles", `.exportIssues` "Export
Issues"); OMP's (tabs "Import", `.native.export` "Export"; its export
button `plugins.importexport.native.exportSubmissions` "Export
Submissions" from OMP's `locale/en/manager.po`); OPS's (tabs "Import",
"Export Preprints"). The import form: `FileUploadFormHandler` on
`controllers/fileUploadContainer.tpl` (`common.upload.addFile` "Upload
File", `common.upload.dragFile`, `common.upload.changeFile`), section
title `plugins.importexport.native.import.instructions` "Upload XML file
to import", submit `plugins.importexport.native.import`. The upload
(`uploadImportXML`) is `TemporaryFileManager::handleUpload()` with no
type check. Live-probed 2026-09-27, three apps: a chosen file, a dropped
file, a .txt and a .png each go up at once and show "Change File"; the
tab order's first stop is the "Import" button, the "Upload File" button
carries `tabindex="-1"` (A6); leaving the page with a file up shows no
browser question and the box is empty on return. OJS and OPS also print
"Required fields are marked with an asterisk: *" under the form, with
no field marked. Live-probed 2026-10-09 (Rules 8, 8a), three apps: a
file over the server's upload limit is refused in the box and never
sent (note f-a25); the files of 2026-09-27 were all far under it.
Live-probed 2027-01-02 on `stable-3_5_0`, two runs, three apps (K2, part
`box`): files of 1.9 MB and of exactly 2 MB went up, 2 MB and one byte, 3
MB and 9 MB read "File size error.", and so did a file of 0 bytes; with
"Change File", the second file is the one imported; the box was empty
after the side menu, the browser's Back and a reload, with no question.
A file over the limit after a good one: note f-a32.

<a id="fn-f"></a>
**f** — `PKPNativeImportExportPlugin::display()`: `importBounce` (empty
`temporaryFileId` → `JSONMessage(false)`; otherwise `getBounceTab()`
raising `addTab` with `plugins.importexport.native.results` "Import
Results" (OMP "Results")), then `import` →
`ImportExportPlugin::getImportTemplateResult()` →
`PKPImportExportDeployment::import()`: one database transaction, rolled
back on any `Error`/`Exception` (`processFailed`); `isProcessFailed()`
is also true when libxml reported errors.
`plugins/importexport/resultsImport.tpl`:
`plugins.importexport.native.processFailed` or `.importComplete` with
`getImportedRootEntitiesWithNames()` (headings from `getObjectTypes()`,
lines `PKPSubmission::getUIDisplayString()` =
`plugins.importexport.submission.cli.display` ""{id}" - "{title}"");
`innerResults.tpl` lists
`plugins.importexport.common.warningsEncountered` "Warnings
encountered:" and `.errorsOccured` "Errors occured:";
`.validationErrors` "Validation errors:". `addError()` does not set
`processFailed`, so recorded errors that throw nothing leave the import
committed: the `…::parseIssueIdentification()`-path adds
`plugins.importexport.native.import.error.issueIdentificationMatch` and
creates an unpublished issue (`setPublished(0)`). An unknown section is
no longer one of these (pkp/pkp-lib#13144, ojs `6e92d22ad3`, ops
`be4e3f76fb`): OJS and OPS `NativeXmlPublicationFilter::handleElement()`
throws `plugins.importexport.native.error.missingSection` for an empty
`section_ref` and
`plugins.importexport.native.import.error.sectionNotFound` for one that
no section of the context carries (`filterByAbbrevs()`), which fails the
deployment and rolls it back; the former warning
`…native.error.unknownSection` is gone. App import filters: OJS
`getImportFilter()` picks `native-xml=>article` for an `article` /
`articles` root, else `native-xml=>issue`; OMP `native-xml=>monograph`;
OPS `native-xml=>preprint`. No mailable is sent anywhere in the native
filters. Live-probed 2026-09-27, three apps (Rules 9–13, Side effects
bullet 1; Fields, results tab): a submitted submission exported from
scratch journal A and imported into B read "The import completed
successfully…", heading "Submission", the line with B's new number; B's
Dashboard showed it in its first stage (OPS "Production") with its
contributor and file; the mail catcher got nothing. Two "Import" presses
gave two tabs and two copies, and one click on each tab two more (the
tab's own `…/import?temporaryFileId=…` request repeats on the click;
A7). A round trip listed "Errors occured:" on OJS with the
issue-identification line (A8). The version's `NativeXmlPKPAuthorFilter`
has no line for a contributor without a country (notes z, q13). A file
with an unknown element: "The process failed…", an "Errors occured:"
line such as "Filter (Native XML submission import) supports input
schema(…) - string given" with the file's lines, then "Validation
errors:"; a file that failed part-way left nothing on the Dashboard. An
unknown issue {OJS}: the success text, the line with the file's
`<issue_identification>` markup inside the quotes, and "Vol. 99 No. 9
(2099)" under Issues › "Future Issues" with 0 items. An unknown section
(OJS, OPS): note td18; an unknown series (OMP): note f-omp3. A file of
another major version (Rule 11): `pkp-native.xsd` here wraps an
`<affiliation>`'s text in `<name>` and a `<keyword>`'s (and a
discipline's, subject's and agency's) in `<name>`, and requires
`<masthead>` in a `<user_group>`, where the 3.4 schema takes the plain
text and has no `<masthead>` (the two files compared, 2027-01-02; note
q12). The guide: "The Native XML format changes with each major
version."
(https://docs.pkp.sfu.ca/admin-guide/en/data-import-and-export, read
2026-10-01). Live-probed 2026-10-09 (Rules 9, 10, 10a), OMP and OJS
main, the default dataset as `rvaca`, one run per app, each import from
a freshly opened tool page: the press's own file of its 18 books
imported five times and a file of ten books once, the journal's own file
of its 20 articles four times and a file of ten once; each added one tab
("Results", "Import Results") with the success text, the heading
"Submission" and one line per item, and exactly that many submissions.
Every journal import listed "Errors occured:", "Publication" and the
issue-identification line for each article in no issue (A8); every press
import listed the series warning of note f-omp5. Live-probed 2027-01-02
on `stable-3_5_0`, two runs, three apps (K2, parts `round`, `fail`,
`zero`; K3, part `export`). "Close": with two results tabs, closing the
second opened the first, which ran again (7 submissions after two
imports, 8 after the closing); on the only one it showed "Export
Issues", "Export", "Export Preprints"; pressed from another tab it ran
nothing; an earlier tab's: note f-a31. Refusals: a file that fails
part-way on a journal listed the line of Rule 10a for the articles read
before it, and an unknown role for the refused article too; the
unknown-role refusal opens with "Process failed to parse authors". An
issue file whose issue the journal has (OJS) left the issue as it was,
added its articles and gave the warning of Rule 12. An issue known by
its title alone: note f-ojs18.

<a id="fn-g"></a>
**g** — The export list is
`APP\components\listPanels\SubmissionsListPanel` (`common.publications`
"Articles" / OMP "Monographs" / OPS "Preprints") on `api/v1/submissions`
with `count` 100 and no status parameter, its `addUrl` blanked and its
first filter group (Overdue / Incomplete) sliced off; filters
`settings.roles.stages` "Stages" with each app's `getWorkflowStages()`,
`submission.list.activity` "Activity" /
`submission.list.daysSinceLastActivity` (slider 1–180), and on OJS and
OPS `section.sections` "Sections". The item slot in the plugin's
`index.tpl`: a `selectedSubmissions[]` checkbox, the current
publication's full title, and `common.view` "View" linking
`item.urlWorkflow`. `ImportExportPage.vue::toggleSelectAll()` selects
`components.submissions.items` (the loaded page) and compares with
`itemsMax`; the button is `:disabled="!components.submissions.itemsMax"`
and reads `common.selectAll` / `common.selectNone`. Live-probed
2026-09-27, three apps (Rules 14–15a; Fields, "Filters"): every
submission in every stage and state listed; 101 submissions gave 100
with "Previous 1 2 Next"; Review alone gave 1 line, Review plus
Submission 4 (OJS, OMP); a stage plus a section 1. A published
submission keeps here, so that stage's button lists it (note q14). With
101 submissions "Select All" ticked 100 and kept its label after both
presses; a submission ticked on page 1 was missing from a file exported
on page 2 (A11). With the list empty ("No submissions found.") the
button was disabled. The list's order (Rule 14): note f-a24. Live-probed
2027-01-02 on `stable-3_5_0`, two runs, three apps (K3, parts `list`,
`search`, `pages`): the search box narrowed the list about a second
after the last letter, with no Enter ("kest" and "estrel" found "Kestrel
submitted", "Heron Kestrel" listed both titles, "Lovelace" all, a number
its own); "View" on a draft opened "Make a Submission" at "Details"; the
slider stood in the panel at 30, greyed out, until "+" or its name was
pressed, and the button then cleared it; an item idle for 30 days and 2
hours was listed at 30, one idle for 29½ days was not. The sections on a
preprint server: note f-ops1; Enter: note f-a35; the question on
leaving: note f-a36; a tick the search hides: note f-a11.

<a id="fn-h"></a>
**h** — `exportSubmissionsBounce` → tab
`plugins.importexport.native.export.submissions.results` "Export
Submissions Results"; `exportSubmissions` →
`getExportSubmissionsDeployment()` (ids outside the context dropped) →
`getExportTemplateResult()` writes
`{files_dir}/temp/native-{Ymd-His}-submissions-{contextId}.xml` and
renders `resultsExport.tpl`
(`plugins.importexport.native.export.completed`,
`.export.completed.downloadFile`, button `.export.download.results`
"Download Exported File"). `downloadExportFile` →
`ImportExportPlugin::downloadExportedFile()` streams the file and
deletes it (`deleteByPath`), so the same form's second post names a file
that no longer exists. What the file holds: `pkp-native.xsd` plus each
app's `native.xsd`; submission, publications, authors, galleys /
publication formats and submission files as embedded or referenced
files; the Identifiers and Citations specs record what they saw in it.
Live-probed 2026-09-27, three apps (Rules 16, 17, 20): the file
`native-{date}-submissions-{id}.xml` held the ticked submissions (root
`<article>` for one, `<articles>` for several); nothing ticked, the
tab's `exportSubmissions?selectedSubmissions=` request answered 500 and
the tab stayed empty (A12). A second press of the same button answered
an empty body at `…/downloadExportFile` and the browser showed a blank
page; choosing the tab again re-ran `exportSubmissions` and its button
downloaded a file with a new name. A published submission with a second
version exported both `<publication>` versions, and a fresh journal
showed both after import. The export list and Dashboard read the same
after every export. Ticks stay after an export, so a second export also
carries them. The files left out (Rule 16a): `SubmissionNativeXmlFilter`
(lib/pkp, the three apps) skips a file whose stage is a discussion's
(`SUBMISSION_FILE_QUERY`), a note's (`SUBMISSION_FILE_NOTE`) or a review
round's (`SUBMISSION_FILE_REVIEW_FILE`, `…_REVIEW_ATTACHMENT`,
`…_REVIEW_REVISION`, `…_INTERNAL_REVIEW_FILE`,
`…_INTERNAL_REVIEW_REVISION`) and adds the warning
`plugins.importexport.native.error.submissionFileSkipped` with the
file's id; `resultsExport.tpl` prints warnings through
`innerResults.tpl` (note f). Live-probed 2026-10-09 (Rule 16a), OJS, OMP
and OPS main, the default dataset as `rvaca`, one run per app: every
export of the drive listed the lines under "Download Exported File", on
OJS (three exports; 18 lines for the dataset's 20 articles, "The
submission file 45 was skipped…") and on OMP (three exports; 61 lines
for its 18 books), and each file downloaded. OPS's export of its 19
preprints read only the success text and the button: its dataset holds
no such file. Which of a submission's files each number stood for was
not read on screen. The scratch submissions of 2026-09-27 carried no
such files, so those exports showed no warning. Live-probed 2027-01-02
on `stable-3_5_0`, two runs (K3, part `files`), OJS, OMP and OPS: a
round's "Files for Review" (on OMP of an internal round too), a
reviewer's upload, an uploaded revision and a discussion's file each got
the line, and the file downloaded without them; the number is the one
the workflow's file list shows under "No". The JATS XML file: note
f-ojs19. What else does not come back (Rule 20): notes f-a37 and f-a38.
The data availability statement (Rule 20a): neither
`PKPPublicationNativeXmlFilter::addMetadata()` nor
`NativeXmlPKPPublicationFilter::_getLocalizedPublicationFields()` names
`dataAvailability`, and `pkp-native.xsd` has no element for it (note
q15).

A section with no abbreviation (Rules 16b, 20):
`PublicationNativeXmlFilter::createEntityNode()` (OJS, OPS) writes the
version's `section_ref` from `Section::getLocalizedAbbrev()`, which
returns '' for a section with no abbreviation in any language, and then
adds the warning
`plugins.importexport.native.export.error.sectionAbbrevMissing`
(pkp/pkp-lib#13144, ojs `6e92d22ad3`, ops `be4e3f76fb`). Live-probed
2026-12-16 on the development line, two runs per app
on scratch journals and servers (kept script
`shared/playwright/checks/U63/S13144/s13144.js`): an article (preprint)
of an abbreviated section exported with no such line and
`section_ref="ART"` (`"PRE"`), and imported into a journal holding that
section; one of a section whose abbreviation rows were deleted from the
database listed the line and was written with `section_ref=""`; with
"NAB" then saved as that section's abbreviation, the export listed no
line and wrote `section_ref="NAB"`, and the file, imported into a
journal without "NAB", was refused with the `sectionNotFound` line of
Rule 12a. The section window's "Save" with the box empty showed "This
field is required." under "Abbreviation" and sent nothing. The command line's export printed the
same warning ("1.Publication", OPS "1.Preprint", then "- The article
…").

<a id="fn-i"></a>
**i** — OJS only: `exportIssues-tab` loads
`grid.issues.ExportableIssuesListGridHandler` (`IssueGridHandler`
columns `issue.issue` "Issue", `editor.issues.numArticles` "Items", plus
`SelectableItemsFeature`'s `common.select` "Select" column and
`PagingFeature`); `loadData()` takes every issue of the journal
(`Repo::issue()->getCollector()->filterByContextIds()`, no `orderBy()`,
so no ORDER BY), paged by limit and offset (OJS10).
`NativeImportExportPlugin::display()` `exportIssuesBounce` → tab
`plugins.importexport.native.export.issues.results` "Export Issues
Results"; `exportIssues` → `getExportIssuesDeployment()`, file part
`issues`. OMP and OPS templates have no such tab (diff of the three
`index.tpl`). Live-probed 2026-09-27 (Rule 18; Fields): both scratch
issues listed, published (1 item) and unpublished (0); the issue name
opened "Issue Management: {issue}"; the export tab "Export Issues
Results" and a file with root `<issue>`; nothing ticked,
`exportIssues?selectedIssues=` answered 500 and the tab stayed empty
(A12). OMP and OPS have no such tab. Rules 18 (the section line) and
18a: `IssueNativeXmlFilter` writes the sections of the issue's articles
as `<section>` elements with their `<abbrev>` and `<title>`; on import
`NativeXmlIssueFilter::parseSection()` looks each up among the journal's
sections (`_sectionExist()`), by the abbreviation when the file gives
one and by the title only when it does not, and for one it does not find
throws
`plugins.importexport.native.import.error.sectionTitleOrAbbrevMissing`
when `getLocalizedData('title')` or `getLocalizedData('abbrev')` is
null, before `Repo::section()->add()` (pkp/ojs#6228, for
pkp/pkp-lib#13144). Live-probed 2026-12-16, OJS, two runs on scratch
journals (kept script `shared/playwright/checks/U63/S13144/s13144.js`;
the PR review's kept
`shared/playwright/checks/sync/ojs-6229/issue-import.js` agreed): "Vol.
7 No. 1 (2026)", holding an article of a section with no abbreviation
and one of a section abbreviated "0", exported with Rule 16b's line for
each, its `<section>` for the first with a `<title>` and no `<abbrev>`;
imported into another journal, it was refused naming "Nabbed Notes" and
the issue, and no issue or section was added; a control issue whose
article's section had an abbreviation imported with its article. Issue
files with one new section: a title and the abbreviation "NEW" imported
("Issue "…" - "Vol. 93 No. 1 (2026)"") and the section was created; no
abbreviation, refused naming its title; no title, refused naming its
abbreviation "NOT"; the title "Articles" and no abbreviation, imported
with no section added. Future Issues then held only volumes 93 and 95.
The command line printed the same refusal and exited 0. Live-probed
2027-01-02 on `stable-3_5_0`, OJS, two runs (K2, part `zero`; K3, part
`issues`): the refusals and the control as above; "Articles" abbreviated
"OTH" made a second "Articles", and "ART" under another title was taken
as the journal's "Articles", with no line; 30 issues listed on two
pages, each once, and a tick on the other page left out of the file and
gone on the way back. "Items" counts the published and scheduled
articles (K1, part `pubissue`).

<a id="fn-j"></a>
**j** — `omp/plugins/importexport/native/templates/index.tpl`, the export
tab:
`{if !$currentContext->getData('publisher') || !…'location' || !…'codeType' || !…'codeValue'}` prints
`plugins.importexport.native.onix30.pressMissingFields` with `url` =
`management/settings/context`. Added with "optional ONIX metadata in
native export" (omp `1f666119c`, 2016-04-04). Live-probed 2026-09-27:
note td12. The four fields are the
press's Masthead group of the Journal identity spec (Fields).

<a id="fn-k"></a>
**k** — `plugins/importexport/users/templates/index.tpl` (OJS and OMP;
whitespace and the heading source apart, the same): tabs
`plugins.importexport.users.import.importUsers` "Import Users",
`.export.exportUsers` "Export Users"; the import form's paragraph
`.import.instructions` (OMP "…this press…"), upload section `common.file`
"File", submit "Import Users". `PKPUserImportExportPlugin::display()`
`importBounce` → `addTab` `plugins.importexport.users.results` "Results";
`import` → `importUsers()` and `results.tpl`: libxml errors →
`plugins.importexport.common.validationErrors`; filter errors →
`plugins.importexport.user.importExportErrors` "Import/Export errors:";
else `plugins.importexport.users.importComplete`. OPS has no
`plugins/importexport/users` (removed in ops `cdf014dcac`, "clean
plugins", 2019-06-03), and `PluginRegistry::loadFromDisk()` reads only
the app's own `plugins/` tree, so lib/pkp's base plugin is not loaded
there. Live-probed 2026-09-27, OJS and OMP (Rules 21, 22, 22a; Fields),
with OPS as the absent control (its Tools list lacks the tool; its
address gives Rule 5's raw text): the heading "Users XML Plugin" with
the trail; each "Import Users" press added a "Results" tab with
"Close", none left after a reload; a file with 14 users of which 8
raised a line showed "Import/Export errors:" and no success sentence
while 11 accounts were created or given roles. Four files that do not
match the format (a user with no `<password>`, an unknown element,
another root element, plain text) each left an empty "Results" tab,
the import request answering 500, and created no account (A13); the
`validationErrors` branch never showed. With no file, the tab reads "Please upload a file
under "Import" in order to continue.", one tab per press. After an import
the box keeps the file and a second press imports it again; a file left
up is dropped on leaving the page, with no question. Live-probed again
2026-10-01, OJS and OMP main, two runs each (Rules 22, 22a, 22b;
Fields): the same throughout; "Close" on the open "Results" tab left
"Import Users" and "Export Users" with "Export Users" selected; every
user whose line named one refused role was created, with its other
roles (note l). Live-probed 2027-01-02 on `stable-3_5_0`, OJS and OMP,
two runs (K4, parts `box`, `bad`): as above, a real 3.4 journal file
refused too (note q16). "Close" on the open last "Results" tab showed the
one before it, which imported again (note f-a42); on the only one,
"Export Users".

<a id="fn-l"></a>
**l** — `UserXmlPKPUserFilter::parseUser()` (lib/pkp
`plugins/importexport/users/filter/`): matches `getByUsername()` and
`getByEmail()` (disabled accounts included); same id → existing user
kept; neither → `Repo::user()->add()`; otherwise
`plugins.importexport.user.error.usernameEmailMismatch`; that branch
leaves `$userId` unset, so the later `if ($userId)` logs "PHP Warning:
Undefined variable $userId" for both mismatch cases (the username in use
with another email, an email in use with a free username), while the
request answers 200 and the screen shows only the mismatch line
(live-probed 2026-10-01, OJS and OMP, two runs each; no warning for a
file naming one existing account's username and email). A user with no
`<date_registered>` (optional in `pkp-users.xsd`): note f-a21. Roles:
each `user_user_group` whose `user_group_ref` is in a context group's
localized `name` array, with the file's `<date_start>`, `<date_end>` and
`<masthead>`. A reviewer group gets `$masthead = true` whatever the file
says; since lib/pkp `1fb843f491` (pkp/pkp-lib#13413, for
pkp/pkp-lib#13412, merged 2026-09-30) `parseRoleDate()` trims each date:
empty → none; not readable whole by `date_parse()` (errors, warnings, no
year, month or day, or a weekday that contradicts the date) →
`plugins.importexport.user.error.invalidRoleDate` and the role skipped;
otherwise `Carbon::parse()->toDateTimeString()`, `Y-m-d H:i:s` with
`00:00:00` when the value gives no time. A start not before the end
(`$dateStart >= $dateEnd`, on those full date-and-time strings, so a
start earlier on the same day than its end is accepted) →
`.invalidRolePeriod` and the role skipped. A missing start becomes today
unless the end has passed (the change's own comment: the export writes
no start date for roles from before start dates were stored). The role
is then matched against the user's rows of the same group whose period
overlaps the file's: none → inserted; one with the same start and end
(for a role starting on the import day, one with no start or a start no
later than now, and with no end, or an end no earlier than the file's
when the file gives one) → skipped silently; otherwise `.roleOverlap`
and skipped. A stored row whose start is after its end: note f-a23.
Before that change the role was skipped on a `withActive()` or
`withEnded()` row, and an empty or free-text date reached the insert
(the retired A17 and A18). The masthead and start-date handling is
lib/pkp `8809a197de` (pkp/pkp-lib#13390, 2026-09-24); before it
`if ($userGroup->roleId = Role::ROLE_ID_REVIEWER)` was an assignment
that set every role to appear, and an undefined `$startDate` set every
start to today (A2, A3, both since lib/pkp `74c56f6e8d`,
pkp/pkp-lib#11479, 2025-06-10). `importUserPasswordValidation()`: no
`encryption` attribute → plain text, encrypted when `strlen` ≥
`Site::getMinPasswordLength()`, else
`plugins.importexport.user.error.plainPasswordNotValid`, the account
still added (A4); a missing `<value>` adds `.userHasNoPassword` first;
with `encryption`, `password_needs_rehash($hash, PASSWORD_BCRYPT)` →
`generatePassword()`, `setMustChangePassword(true)`,
`.passwordHasBeenChanged`, and for a new account `UserCreated`
(`USER_REGISTER`, "User Created"; subject `emails.userRegister.subject`
"Journal Registration" / OMP "Press Registration") to the account,
sender the acting user, reply-to the context's `contactEmail` /
`contactName`; otherwise the hash is kept. The check passes no cost, so
it measures against PHP's default bcrypt cost, 12 from PHP 8.4 and 10
before, while the installation stores cost 12
(`Validation::encryptCredentials()`, pkp/pkp-lib#11933): below PHP 8.4 a
hash stored the installation's way is flagged (A16). What an export
writes for each account's password is not described here. Site minimum:
`minPasswordLength`, 6 on a fresh install (Site settings, Rule 10).
Live-probed 2026-09-27, OJS and OMP on PHP 8.4, on the apps' development
line (what it says of PHP 8.4 was not driven on this version: note
php84; Rules 23–25, 28; Actors row 4; Side effects bullet 2; Settings
bullet 8): the three mismatch cases each gave the mismatch line and no
account; an existing account kept its name and password and gained the
file's role; role names match exactly ("reader", "SECTION EDITOR" and an
unknown name passed over, a role held not given twice). "abc", a
5-character and an empty `<value>` gave the row-2 line, an account with
its roles, and no sign-in; 6 and 8 characters signed in; at a site
minimum of 10 (set and put back on Administration › "Site Settings"), 8
and 9 took row 2 and 10 signed in. A bcrypt at the current cost signed
in with the original; an md5 value and a cost-10 bcrypt each gave the
row-4 line, the original no longer signed in, and the mailed password
signed in onto the change-password page. Only those new accounts got
mail ("Journal Registration" / "Press Registration", from the importing
manager, reply-to the journal's principal contact); existing, refused
and mismatched accounts and the manager got none. A move of two accounts
from journal A to B gave the roles of the same names, no email and no
change to name, password or must-change flag. Accounts seeded through
the test tools keep an older stored password until their first sign-in:
such an account, and an existing account given a cost-10 file password,
got the row-4 line while keeping its password and receiving no mail
(A15); after one sign-in the move read the plain success sentence.
Live-probed again 2026-09-29, OJS and OMP on PHP 8.3.33, two runs each:
Rules 22, 23, 25 (rows 1, 2 and 4) and 28 and Settings bullet 8 (read
only, the site's minimum 6) as above, with the PHP 8.3 branch of row 3
(note f-a16); Rules 24a and 24b: note td14. Live-probed 2026-10-01, OJS
(lib/pkp `2e377d27fc`) and OMP (lib/pkp `887ad73d6c`, the same change)
main on PHP 8.3.33, two runs each (Rules 22, 22c, 23, 24, 24a, 24b, 25, 28).
Dates: roles dated "soon", "2027-02-30" and, as an end date, "tomorrow"
each gave the invalid-date line quoting the value; 2025-01-01 to
2025-01-01 and 2026-01-01 to 2025-01-01 the period line; each import
answered 200, the user listed after them was imported with its role, the
user with a second, valid role kept it, and the two users whose only
role was refused signed in and were not on the "Users" list. Empty
`<date_start>` and `<date_end>` elements: the success sentence, the role
from the import day, the next user imported. Overlap: a current Section
editor (Series editor) given the role from 2020-01-01 got the overlap
line and kept one row, and in the same file 2015-01-01 to 2016-01-01 was
given ("Editorial History" "2015 – 2016"), the one line naming neither
period; a role held 2020-01-01 to 2021-06-30 given from 2021-01-01 got
the line, and given the identical period nothing was said and one row
stayed. Re-import: a 2027-06-01 start imported three times (a second
press, then the file uploaded again) and 2020-01-01 to 2030-12-31
imported twice read the success sentence each time and left one row.
Rule 23's mismatch cases, Rule 24's exact names, Rule 24a and Rule 25's
rows 1, 2 and 4 as before. The move of scenario 6: five lines, the
password line for each of the four accounts (the Site Administrator, the
manager, moss, fern) and the overlap line for the manager, whose role in
A began one or two seconds before the one in B; the manager kept one row
in B; the Site Administrator's role, with no start date in either
journal, gave no overlap line; no email; moss signed in to B with its
own password. In a second move, seeded accounts that had never signed in
got the password line as well, so below PHP 8.4 every account of a moved
file gets it. Live-probed 2026-10-13, OJS (`7c6fba2064`) and OMP
(`eb93813147`) main, lib/pkp `f4c2578c94`, one run each, with the kept
checks `shared/playwright/checks/sync/pkp-lib-13414/import-shapes.js`,
`fixed-dates.js` and `role-periods.js` (Rules 22c, 24, 24b), as on
2026-09-29 and 2026-09-30 at the pkp/pkp-lib#13414 heads `ddfcf362ca`,
`ed27614ef0` and `2e377d27fc` before its merge. Date spellings:
`2024-01-05T09:30:00`, `2024-1-5` and `2024-01-05 09:30` (uploaded on
the "Import Users" tab, the success sentence on "Results"),
`Fri, 05 Jan 2024 09:30:00 +0000`, the same with `GMT`,
`Friday, January 5, 2024`, `2024-W01-5`, `5.1.2024`, `2027-06-01` and
`2027-06-01 00:00:00` each read the success sentence and stored the day,
at `09:30:00` where the value gave that time and `00:00:00` otherwise
(`5.1.2024` as `2024-01-05 00:00:00`); `Sun, 07 Jan 2024` stored
2024-01-07, read "2024-01-07" under "Start Date" on the "Users" list.
`0000-00-00 00:00:00`, `Mon, 05 Jan 2024 09:30:00 +0000` and the bare
number `1704447000` each read the invalid-date line quoting the value,
and the user held no role. Period: `2027-01-01` to
`2027-01-01 00:00:00`, and a 2027 start to a 2026 end, each read the
period line and left no row. Re-import: a role from `2027-06-01`, then
the file with `2027-06-01 00:00:00`: the success sentence both times and
one row, `2027-06-01 00:00:00`. A file with no role dates imported for a
user holding the role from 2020-01-01 to 2027-12-31, and a dateless file
imported again after the role it had given was moved to start two days
earlier in the database (standing in for a later day): the success
sentence each time and one row. A file ending 2020-01-01 with no start
date, imported twice: the success sentence both times and one row with
no start. "soon", "2027-02-30", "tomorrow", an empty end date, the
overlap line from a current role and an earlier period given beside it
as on 2026-10-01. Test run 2026-11-11, OJS and OMP (Rule 24; scenario 12):
the first file imported again (sage's role with no start date and an end
of 2020-12-31, quill's from 2099-06-01) and the third file (quill's from
`2099-06-01 00:00:00`) each read the success sentence alone and left
each role once. Live-probed 2027-01-02 on `stable-3_5_0` (OJS, OMP; PHP 8.3.38),
two runs (K4, parts `match`, `dates`, `held`, `mast`, `pass`, `newrole`,
`move`, `min`), all of the above but what needs PHP 8.4, and:
"05/01/2024" stored 1 May 2024, "13/13/2024" refused, "2024-01" stored 1
January, "2024" refused, an offset ignored; a start earlier on the same
day than its end accepted; the two cases of Rule 24 with no start date,
in six combinations. Lines: a mismatched user with an md5 password got
the password line and then the mismatch line, no account and no mail; an
existing account with a short plain password got "The user has not been
imported." and the file's roles. Roles: a role defined in the file and
absent from the journal was added with its level, stages and choices,
also when no user held it, and the "Results" tab said nothing; a file
moved to a second journal took the first one's own role along; a role
named in another of the journal's languages was found ("Lecteur-trice"
for "Reader"). "Start Date" on the "Users" list was empty for every role
with an end date. At a site minimum of 10 (on a copy of the install), 8
and 9 characters took row 2 and 10 signed in.

<a id="fn-m"></a>
**m** — `ExportableUsersGridHandler` (lib/pkp
`controllers/grid/users/exportableUsers/`): title
`grid.user.currentUsers` "Current Users"; action `exportAllUsers`
`grid.action.exportAllUsers` "Export All Users" as a
`RedirectConfirmationModal` (`grid.users.confirmExportAllUsers`) to
`…/plugin/UserImportExportPlugin/exportAllUsers`; columns
`user.givenName`, `user.familyName`, `user.username`, `user.email`
("Email" in lib/pkp `locale/en/user.po`, "Email address" in
`locale/en/common.po`: the duplicate key U41's A19 records, so the
install's locale-file order picks the header), plus the `common.select`
column; `PagingFeature`; `loadData()` filters by context, `searchPhrase`
and `userGroup` (`renderFilter()` also builds field and match lists the
template `userGridFilter.tpl` never shows). The template's form posts
`export` with `selectedUsers[]`; `export` / `exportAllUsers` write
`users-{date}-users-{contextId}.xml`, stream it and delete it.
`loadData()` and `exportAllUsers()` take the users through the users
Collector, whose default `userUserGroupStatus` is `STATUS_ACTIVE` (a
role begun and not ended), so they hold every user with a current role
in the context (A22, note f-a22). The search goes through the users
`Collector::buildSearchFilter()`, which also matches biography, ORCID iD
and reviewing interests. Live-probed 2026-09-27, OJS and OMP (Rules
26–27; Fields): 38 accounts, "Items per page: 10 25 50 75 100" and "1 -
25 of 38 items"; given name, family name (case ignored), username,
email, an affiliation ("Zyxwaff") and a role name ("Copyeditor") each
narrowed the list, two words of which one matches nothing gave "No
Items"; a second header "Search" hid the filter. Test run 2026-09-27,
OJS and OMP: the filter's own "Search" narrowed the list and hid the
filter each time; the header "Search" showed it again. "Export All
Users" opened a "Confirm" window; "Cancel" downloaded nothing; "OK"
downloaded 38 `<user>` elements with this journal's roles only; two
ticked rows gave a file of those two. "Export Users" with nothing
ticked: `POST …/UserImportExportPlugin/export` answered 500 and the
browser showed a blank page, once on each app (A14). Test run 2026-09-27
(OMP; the same code on OJS): a second "Export All Users" pressed within
about 0.3 s of "Cancel" showed no window, twice, while a press 1.25 s
after "Cancel" opened "Confirm": `ModalHandler.modalClose()` removes the
closing window in a 300 ms `setTimeout`, and `ModalRequest.finish()`
then removes `$modal_`, by then the new window. A person pressing again
a moment later is not affected. Test run 2026-09-27 (OJS, the VM's reset
install; Fields; scenario 6): the list's headers read "Select", "Given
Name", "Family Name", "Username", "Email address", where the scenario's
test, then asserting the literal "Email", went red; the test had been
green with it at the feature's build, so that install's header read
"Email". Live-probed 2027-01-02 on `stable-3_5_0`, OJS and OMP, two runs
(K4, parts `list`, `export`): the last column read "Email address" on
both installs; a disabled account was neither listed, nor found by
"Search", nor in the file of "Export All Users", while Settings › Users
& Roles › "Users" listed it; a word of the biography, the ORCID iD and a
reviewing interest each found their account; with the list searched down
to 1 row, "Export All Users" still wrote all 36 accounts. Ticks over two
pages: note f-a11.

<a id="fn-n"></a>
**n** — `ojs/plugins/importexport/pubmed/`: `templates/index.tpl` (tabs
`plugins.importexport.common.settings` "Settings", the native plugin's
`exportSubmissions` / `exportIssues` keys); the Settings tab loads
`settingsPluginGridHandler::manage` `verb=index` →
`templates/settingsForm.tpl` (`nlmTitle`, `maxlength="100"`,
`plugins.importexport.pubmed.settings.form.nlmTitle` and
`.nlmTitle.description`); `PubMedExportPlugin::manage()` `save` →
`createTrivialNotification()` (`common.changesSaved`). `display()`
`exportSubmissions` / `exportIssues` stream
`pubmed-{date}-articles|issues-{contextId}.xml` directly (form posts, no
results tab); `exportIssues()` collects each issue's published and
scheduled articles by section (`Repo::submission()->getInSections()`).
`ArticlePubMedXmlFilter::createJournalNode()`: `JournalTitle` =
`$nlmTitle ?: $journal->getName($journal->getPrimaryLocale())` (`?:`
since pkp/ojs#5896, so a saved empty string falls back too; `??` before
it, OJS3). Each export validates the file against the DOCTYPE's
`https://dtd.nlm.nih.gov/ncbi/pubmed/in/PubMed.dtd` and on errors goes
through `displayXMLValidationErrors()` (note r).
`PubMedExportPlugin::executeExportFilter()` runs both exports' filter
under a `libxml_set_external_entity_loader()` that serves every address
under `ArticlePubMedXmlFilter::DTD_URL`
(`https://dtd.nlm.nih.gov/ncbi/pubmed/in/`) from the plugin's `dtd/`
folder (NLM's 26 files, `realpath()` kept inside it) and passes any
other address to the loader set before, which it puts back afterwards
(pkp/ojs#6209, ojs `de74352074`, for pkp/pkp-lib#13970; before it,
libxml fetched the 26 files from NLM at each export, and where NLM could
not be reached every export failed with "Could not load the external
subset", the retired OJS4). Driven 2026-12-08 at the head of the same
change for the development line, before its merge, on PKP's default test
dataset with `[proxy]` at a dead port (the walk of pkp-e2e#274's report,
deleted when that issue closed on 2026-12-17): "Export Articles" with
"Signalling Theory Dividends" ticked and "Export Issues" with "Vol. 1
No. 2 (2014)" ticked each answered 200 in 0.2 s and downloaded
`pubmed-{date}-articles-1.xml` / `pubmed-{date}-issues-1.xml`, nothing
in the server's log; "Export Articles" with nothing ticked answered 500
with the "Validation errors:" page reading "Element ArticleSet content
does not follow the DTD, expecting (Article)+, got". The same walk on 3.5
at pkp/ojs#6209's head `155c6daa48` gave the same. A file with no `Issn`
(a journal with no ISSN) is refused the same way: the DTD's `Journal`
requires one (a command-line export at the PR head, 2026-12-08).
Live-probed 2026-09-27 (Rules 29–32; Fields; Settings bullet 6), before
that PR: every "Export Articles" and "Export Issues" press answered 500
with the "Validation errors:" page and no download, nothing ticked
included (its file text an empty `<ArticleSet/>`), 7 presses; from that
page's file text, `JournalTitle` read the journal's name before any
save, "J Pub Knowl" after saving it, and was empty after the box was
saved empty (OJS3); an issue's file held its two published articles, and
the unpublished issue's file its scheduled article (read, like the rest,
from the refusal page's file text, since every export was refused then).
"NLM Title Abbreviation" kept 100 of 105 characters typed; "search the
NLM Catalog" links `https://www.ncbi.nlm.nih.gov/nlmcatalog/` in the
same tab. OMP and OPS have no PubMed tool; its address gives Rule 5's
raw text there. Live-probed 2026-12-14 (Rules 29–32a; Fields), OJS
`main` (`a3434179fb`, lib/pkp `8b5643375d`), PHP 8.3, PostgreSQL, two
runs on a scratch journal holding two articles published in "Vol. 61 No.
1 (2026)", "Caracal den survey" scheduled in the unpublished "Vol. 61
No. 2 (2026)" (neither it nor its issue dated), and one submitted (kept
script `shared/playwright/checks/U63/I1/i1.js`): tabs "Settings" (open),
"Export Articles", "Export Issues"; "Save" showed "Your changes have
been saved." and the box kept "U63 I1 Abbr" after a reload;
`JournalTitle` was the journal's name before any save, the abbreviation
after, and the name again once saved empty, on the screens and the
command line. "Export Articles" (one published article) and "Export
Issues" (the published issue, both articles) answered 200 with
`attachment; filename="pubmed-{date}-articles|issues-{journal id}.xml"`,
the page staying on the tool. "Export Issues" with the unpublished issue
ticked, and "Export Articles" with "Caracal den survey" ticked, gave the
"Validation errors:" page with the `PubDate` line of Rule 32 and no
download (the file's `Journal` had no `PubDate`;
`ArticlePubMedXmlFilter::createJournalNode()` takes the publication's
`datePublished`, else the issue's); the command line's `articles` with
that article gave the same lines. Every file opens
`<!DOCTYPE ArticleSet PUBLIC "-//NLM//DTD PubMed 2.8//EN" "https://dtd.nlm.nih.gov/ncbi/pubmed/in/PubMed.dtd">`.
The command line was also run with every PHP stream sent through a dead
proxy, under which a fetch of NLM's DTD failed ("Connection refused")
and libxml could not load it: `articles` with a published article still
wrote a valid file, and `articles` with nothing got the DTD's own
refusal, through the same `executeExportFilter()` the screens' two
exports call. Rule 31a: pkp/ojs#6288 (`56b74070c0`, for
pkp/pkp-lib#4325).
`ArticlePubMedXmlFilter::createCopyrightInformationNode()`
(`submission.copyrightStatement`) and `createCoiStatementNode()` (the
name is the given and family name, never the public name; the statement
goes through `PKPString::html2text()`), both in the publication's
language only. `createGrantObjectNodes()` adds `<Object Type="grant">`
entries from the tables of PKP's separately installed Funding plugin
(`getFundingData()`, `Schema::hasTable('funders')`); the application
ships no such plugin and has no field for funders, so a file made by the
application as installed has none. Test run 2026-12-22, OJS (the
development line), one published article on a scratch journal, its
copyright and statements set by a script, not on the screens, and the
file made by the tool's own filter and format check, not by an export
button (kept script `shared/playwright/checks/sync/ojs-6289/pubmed.js`
with `pubmed-driver.php`): "Copyright (c) 2025 Ada Lovelace & Co <Press>";
"Ada Lovelace: Fees from Acme & Sons.", an empty line (her statement's
second paragraph), "Board member of the Society.", "Ben Okafor: None.",
the third contributor, who had no statement, absent. With no holder and
no statement: neither. No file drew an error from the format check. The
command line's `articles` with the same article printed nothing and
wrote the same parts. Test run 2026-12-22 (scenarios 7 and 13), same
OJS: the file scenario 7 downloaded with the screen's "Export Articles"
read "Copyright (c) 2025 Example Society" and one `CoiStatement`, "Ada
Lovelace: Fees from Acme Foods." (the bold gone) and "Ben Okafor:
Adviser to Bay Seafoods." on a line each, Chen Wu absent. Live-probed
2026-12-31 (Rule 31a), OJS, two runs: "Export Articles" gave an article
submitted in French, on a journal whose primary language is English, no
`CopyrightInformation`, and the English one beside it "Copyright (c)
2026 Ari Author (Author)"; the cause is in the evidence of [Publication
metadata A42](U40-publication-metadata.md#a42). Live-probed 2027-01-02
on `stable-3_5_0`, OJS, two runs (K1, parts `pubset`, `publist`,
`pubissn`, `pubmeta`, `pubissue`, `pubcli`), with every outside address
dead: files that pass downloaded; a holder without a year and a year
without a holder gave no copyright line; a French article with a holder
in French read "© {holder} {year}"; a statement held in French alone was
left out of an English article; "Export Issues" and the command line
gave the same parts. "Export Issues" left out an article assigned to the
issue and not scheduled; an undated scheduled article was exported once
its unpublished issue had a "Date Published", and one undated article
among good ones had the whole file refused. The command line: an unknown
number beside a good one was left out with no message; alone, like
another journal's article, it gave the refusal of an export with no
article.

<a id="fn-o"></a>
**o** — `ojs/plugins/importexport/doaj` is a plugin of the
`importexport` category, loaded from disk with the others (note c); no
`plugins/generic/doaj` exists, and nothing registers the tool from
elsewhere. Import/export plugins' boxes: the Plugins management spec,
Rule 10. Live-probed 2026-09-27 (Rule 3), three apps: every
"Import/Export Plugins" box ticked and not pressable for the manager.
The DOAJ row here: note q1. "Crossref Manager Plugin" and "DataCite
Manager Plugin" arrive unticked; their tools are listed either way.

<a id="fn-p"></a>
**p** — `ojs/plugins/importexport/doaj/templates/index.tpl` settings
tab: the link `plugins.importexport.doaj.export.contact` to
`http://www.doaj.org/application/new` (`target="_blank"`), then
`settingsForm.tpl` (`plugins.importexport.doaj.registrationIntro`,
`apiKey`, a plain text element with `maxlength="50"`, and
`.settings.form.apiKey` / `.apiKey.description`, checkbox
`automaticRegistration`
`.settings.form.automaticRegistration.description`).
`DOAJSettingsForm::isOptional()` lists both fields, so
`PubObjectsExportPlugin::display()` never records a configuration error
for DOAJ; `manage()` `save` → success notification
(`common.changesSaved`). Live-probed 2026-09-27 (Rules 35, 35a; Fields),
OJS: the link opens `http://www.doaj.org/application/new` with
`target="_blank"` (not followed); "Save" empty and unticked, and with a
dummy key and the box ticked, each showed "Your changes have been
saved."; the box itself here: note q2. On both Settings tabs (PubMed's
`settingsForm.tpl` too): the form's "Cancel" left the typed text, asked
nothing and saved nothing (a reload showed the earlier value); both end
with the required-fields note (OJS5); a changed box and another tab
raised the browser's "The data on this form has changed. Do you wish to
continue without saving?", whose "Cancel" stayed and "OK" moved on with
the text kept. Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K1,
part `pubset`; K5, part `settings`), both tabs alike: a side-menu link,
"Tools" in the trail, the browser's Back, a reload and a typed address
each made the browser ask (`beforeunload`) whether to leave, but for a
reload or a typed address with the caret still in the box; staying kept
the text, leaving lost it; after the form's "Cancel" neither another tab
nor leaving the page asked anything. OMP and OPS have no DOAJ tool. The
API key's help takes its present English from pkp/pkp-lib#12939 (here
ojs `4342473090`); the tick box's label was not part of that change.

<a id="fn-q"></a>
**q** — `ojs/plugins/importexport/doaj/templates/index.tpl`: two tabs,
`plugins.importexport.common.settings` "Settings" and
`plugins.importexport.common.export.articles` "Articles", the second
with `grid.submissions.ExportPublishedSubmissionsListGridHandler`.
Articles grid: title `.export.articles`; columns `common.id` "ID",
`grid.submission.itemTitle` "Author; Title", `issue.issue` "Issue",
`common.status` "Status"; `SelectableItemsFeature`, `PagingFeature`;
filter `exportPublishedSubmissionsGridFilter.tpl` (columns
`submission.title` "Article Title" / `submission.authors` "Authors", the
published issues with `plugins.importexport.common.filter.issue` "Any
Issue", `getStatusNames()`). Data: `SubmissionDAO::getExportable()`
with `s.status = STATUS_PUBLISHED`, one row per submission
(`groupBy('s.submission_id')`) on its current publication. Its title
condition is `LIKE '%…%'`, its author condition
`CONCAT(given name, ' ', family name) LIKE '…'` with no wildcard.
`getStatusNames()` (`PubObjectsExportPlugin`): "Any Status", "Not
Deposited", "Marked registered", "Registered". Cells
(`ExportPublishedSubmissionsListGridCellProvider`): title =
`getShortAuthorString()` + "; " + title, a `RedirectAction` to the
workflow; issue = an `AjaxModal` on `grid.issues.BackIssueGridHandler`
`editIssue` titled `plugins.importexport.common.settings.DOIPluginSettings`
(OJS1), from `Repo::issue()->get($issueId)`, whose `int $id` takes no
null (note q21); status = the `doaj::status` setting's name, "Not
Deposited" when unset. A journal has no `doiVersioning` setting
(*[DOIs](U45-dois.md)*, Settings bullet 6). Live-probed 2026-09-27
(Rule 36; Fields), OJS: the columns; "Any Issue" offering published
issues only; only published articles listed; "Author; Title" read
"Lovelace; Axolotl limb memory" and opened the workflow; "Issue" opened
the issue's window headed "DOI Plugin Settings" with "Table of
Contents", "Issue Data" and "Issue Galleys" (OJS1). 26 articles gave 25
rows, "Items per page: 10 25 50 75 100", "1 - 25 of 26 items" and page
links; 3 articles "1 - 3 of 3 items" and no links. "Okapi" found its
article, "okapi" nothing, on the test installs' PostgreSQL databases
(OJS6). Test run 2026-11-11, OJS (Fields; scenario 8): after the
filter's "Search" with "Any Status" had listed "Lovelace; Okapi forest
census" alone, the filter was gone, only the header's "Search" link
showing, and its status list could not be reached until that link was
pressed again. The status list and the "Authors" box here: note q3.
Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K5, parts `list`,
`paging`): with two authors the row read "{family name} et al.; {title}";
"Heron" found "The Heron wading depth", the title typed with its prefix
found nothing; a name saved on the issue window's "Issue Data" showed in
the list at once and after a reload, and closing that window with a
change unsaved asked the question of Rule 36. Ticks over two pages: note
f-a11.

<a id="fn-r"></a>
**r** — `PubObjectsExportPlugin::display()` passes `actionNames` from
`DOAJExportPlugin::getExportActions()` (`export`, `markRegistered`,
`deposit` first when `apiKey` is set; labels
`plugins.importexport.common.action.export` "Export",
`.markRegistered` "Mark registered", `.register` "Register"); the box
`plugins.importexport.common.validation` is `checked=$validation|default:true`.
`prepareAndExportPubObjects()`: nothing selected → an `Exception` with
`plugins.importexport.common.error.noObjectsSelected`, which
`DOAJExportPlugin::display()` does not catch (note q4).
`executeExportAction()` `export` → `exportXML()`; with
validation on, errors go to `ImportExportPlugin::displayXMLValidationErrors()`,
which prints an HTML page ("Validation errors:", "Invalid XML:", the
XML) and then throws; the DOAJ tool's answer is 200 all the same, since
the page has been sent by then. DOAJ's schema,
`doajArticles.xsd`, imports its language list from
`http://www.doaj.org/static/doaj/iso_639-2b.xsd`, which
`DOAJExportPlugin::exportXML()` serves from the plugin's copy,
`schema/iso_639-2b.xsd` (a libxml external entity loader set around
the export, every other address passed to the loader before it, which
is restored afterwards); the file's `xsi:noNamespaceSchemaLocation`
still names DOAJ's `doajArticles.xsd`. `markRegistered` →
`updateStatus(…, markedRegistered)`, redirect. The `deposit` action
does not look at the box (note u). Live-probed 2026-09-27 (Rules 38,
40; Settings bullet 3), OJS: "Export" and "Mark registered" without a
key, "Register" first once a key is saved, the same for the Editor,
Production Editor and Site Administrator. Unticked, "Export" downloaded
`doaj-{date}-articles-{id}.xml` with the ticked records and no status
changed; ticked, before the plugin had its copy of the language list,
every journal got the "Validation errors:" page and a 500, no download
(retired OJS7; note td19). "Mark registered" set the row, kept after a
reload and found by the status filter; no notice follows it.
Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K5, parts
`buttons`, `settings`, `mark`): ticked, a passing article downloaded with
DOAJ's site out of reach, and articles in Upper Sorbian and in Central
Kurdish were refused (200, "Validation errors:"), the whole file with them
when another article was ticked beside; for Central Kurdish the app
writes an empty language code. The box unticked stayed so over tabs and
searches, and was ticked again after "Mark registered". A key saved or
cleared changed the buttons only once the tool was opened again.

<a id="fn-s"></a>
**s** — `registerSchedules()` (`PubObjectsExportPlugin`) adds
`APP\plugins\importexport\doaj\DOAJInfoSender`
(`plugins.importexport.doaj.senderTask.name` "DOAJ automatic
registration task"), `daily()`. `DOAJInfoSender::_getJournals()` takes
the enabled journals with `apiKey` and `automaticRegistration` set;
`getUnregisteredArticles()` the published submissions of each with no
`doaj::status` (`EXPORT_STATUS_NOT_DEPOSITED`, `whereNull`);
`_registerObjects()` calls `exportJSON()` and `depositXML()` (note u)
for each, in the task itself, with no job, and writes a failure to the
task's log (`_addLogEntry()`). The task is run by hand with
`php lib/pkp/tools/scheduler.php test` and its name. Walked 2026-09-30
on `stable-3_5_0`: with another journal depositing, the task queued
nothing for a journal whose own box was unticked. What the task does
here: note q7. A published article with no issue stops it: note q21.

<a id="fn-t"></a>
**t** — Nothing in `plugins/importexport/doaj` or
`classes/plugins/PubObjectsExportPlugin.php` listens to publishing or
unpublishing; the status is a setting of the submission, and the list
takes published submissions alone (note q). Live-probed 2026-10-09 on
OJS `stable-3_5_0`, two runs: a "Marked registered" article, unpublished,
is off the "Articles" list, and its stored status stays
`markedRegistered`; the status list there reads "Any Status", "Not
Deposited", "Marked registered", "Registered". Kept script:
`shared/playwright/checks/U63/I09/doaj35.js`. Published again, and a new
version: note q8.

<a id="fn-u"></a>
**u** — `DOAJExportPlugin::executeExportAction()` `deposit`: for each
ticked article `exportJSON()` then `depositXML()`, a POST to DOAJ's API
with the key, made in the request itself. Any `\Exception`, a refusal or
a connection failure alike, comes back as
`plugins.importexport.doaj.register.error.mdsError` with the exception's
message; so does a status other than 201. Success sets
`doaj::status` to `registered`. No error at all →
`getDepositSuccessNotificationMessageKey()` "Registration successful!";
else one error notification for each failed article; then a redirect to
the tab. The box `validation` is not read on this path, and no status is
left out of it, so a registered article is sent again. Driven
2027-01-02: notes q5, q6.

<a id="fn-v"></a>
**v** — `omp/plugins/importexport/csv/CSVImportExportPlugin.php`:
`getActions()` returns `[]` ("Not available via the web interface"), yet
`display()` renders `$this->getTemplateResource('index.tpl')` and the
plugin has no `templates/` directory. It is still in the `importexport`
category, so `importexport.tpl` links it. The OMP ONIX 3.0 exporter
(`plugins/importexport/onix30`) belongs to [ONIX metadata &
export](U74-onix-metadata-export.md); the CSV importer's Tools link is
OMP1's. The Crossref and DataCite pages: the DOIs spec, Rule 44 and its
notes. Live-probed 2026-09-27 (Rule 6): the OJS Crossref and DataCite
pages and the OPS Crossref page read only "DOI management has moved.
Please see the DOI management and DOI settings pages."; OMP's ONIX 3.0
page opens under its name; OMP's "Tab Delimited Content Import Plugin"
row on the Plugins list has no arrow for the managers (the Site
Administrator has one, with "Delete" and "Upgrade" alone; live-probed
2027-01-02 on `stable-3_5_0`, two runs, K1, part `plugins`), and its
Tools link answered 500 (OMP1). The tool's command-line run,
`php tools/importExport.php CSVImportExportPlugin {file} {username}`:
`executeCLI()` reads the columns `pressPath`, `authorString`, `title`,
`abstract`, `seriesPath`, `year`, `isEditedVolume`, `locale`, `filename`
and `doi`, sets the submission `STATUS_PUBLISHED` in the production
stage without publishing its version, and prints
`plugins.importexport.csv.import.submission` "Submission: '{title}'
successfully imported." for each (note q9).

<a id="fn-w"></a>
**w** — `PKPToolsHandler::importexport()`: when `plugin/{name}` names no
registered plugin it falls through to `fetchJson('management/tools/importexport.tpl')`
and returns the JSON message as the page body. Seen 2026-09-26 on OMP
(DOIs claim check): `management/importexport/plugin/CrossrefExportPlugin`
answered 200 with the plugin list printed as raw JSON. Live-probed
2026-09-27, three apps: `…/plugin/NoSuchPlugin` and, on OMP,
`…/plugin/CrossrefExportPlugin` answered 200 `application/json`, one
line of JSON, no heading, no navigation, no link.

<a id="fn-x"></a>
**x** — PubMed: with no validation error, `display()` streams
`pubmed-{date}-articles|issues-{contextId}.xml`, as driven 2026-12-08 on
3.5 at pkp/ojs#6209's head with the DTD served from the plugin's copy
(note n). DOAJ's own answers were driven 2027-01-02 on `stable-3_5_0`
with a stand-in for its site (notes q6, q7): one request for each
article, with its title and its page's address, and nothing when an
article was unpublished, at once or with the next daily run (OJS12; note
t). The plugin has no removal request anywhere (code).

<a id="fn-y"></a>
**y** — Rule 20b is run on the server's command line, from the app's
directory against the install's config.
`PKPNativeImportExportPlugin::executeCLI()` (lib/pkp
`plugins/importexport/native/`) takes `import` or `export`, finds the
journal by its path and builds the plugin's deployment with it. Its
output carries the results tabs' texts, each problem and each left-out
file on a line beginning "-" (the "…was skipped…" line of Rule 16a once
per file); each imported file also wrote a PHP `tempnam()` notice to the
error stream. Live-probed 2026-10-19, OJS, OMP and OPS `main` (lib/pkp
`042726ebf6`) and `stable-3_5_0` (lib/pkp `092ec34b0f`), PKP's default
dataset, two runs per line after a fresh reset each, as `admin` on the
command line and `rvaca` on the screens: OJS article 17 and OPS preprint
2, both published, exported ("The export completed successfully.") and
the file imported back ("The import completed successfully. The
following items were imported:", "Submission", `-"21" - "{title}"`);
OMP: note f-omp6. Kept script:
`shared/playwright/checks/U63/H19/h19.js`. The account:
`CommandLineTool::checkArgsForUsername()` (lib/pkp `classes/cliTool/`),
which every command-line tool runs, takes the name after `--user_name`
or `-u` out of the arguments and looks it up; with no such option, or a
name no account has, it sets the first account of
`Repo::user()->getAdminUsers()`, and
`PKPNativeImportExportPlugin::executeCLI()` imports as that user. The
usage line (`plugins.importexport.native.cliUsage`) reads
`import [xmlFileName] [journal_path] [--user_name] ...`. A file that
does not match the format: `XMLTypeDescription::checkType()` throws "XML
validation failed with:", written to the error output, and
`getCLIProblems()` prints the deployment's errors, with no "Validation
errors:" list. Live-probed 2026-12-14, OJS, OMP and OPS `main` (OJS
`a3434179fb`, lib/pkp `8b5643375d`; OMP `a97675df4c`; OPS `fd42978548`),
two runs per app on scratch journals (kept script
`shared/playwright/checks/U63/I1/i1.js`): a published article (OJS, OPS)
and a book without a publication format (OMP) imported into a second
journal with the other journal's Journal Manager's username written
after the path, with a name no account has, and with nothing after the
path: each imported, its activity log naming `admin`; with `--user_name`
and that manager's username, the log named the manager; with
`--user_name` and an unknown name, `admin`, with no message. A file with
an element the format lacks (`bogus_element`) printed "The process
failed. Check below for errors/warnings.", "Errors occured:", "1.Generic
Items" and "2.Generic Items" with "- Line 2 Column 0: Element
'{http://pkp.sfu.ca}bogus_element': This element is not expected. …", no
"Validation errors:", wrote "Exception: XML validation failed with:
Array ( … )" and a stack trace to the error output, imported nothing,
and exited 0; the same file on the "Import" tab, as that Journal
Manager, read the same "Errors occured:" lines and then "Validation
errors:" with the element. Every Native command line outcome exited 0.
The export of Rule 16a's lines held (OJS and OMP, a submission with a
file in a review round). Live-probed 2027-01-02 on `stable-3_5_0`, three
apps, two runs (K3, part `cli`): all of Rule 20b, `-u` and the plural
word with two numbers included; a press's and a preprint server's usage
text still shows `[user_name]`, the form that is ignored. An unknown
number and a missing file: notes f-a39, f-a40.

<a id="fn-z"></a>
**z** — Rules 12, 12b, 12c and 20c. `NativeXmlPKPAuthorFilter` (lib/pkp
`plugins/importexport/native/filter/`) reads names, affiliations,
`<country>`, `<email>`, `<url>`, `<orcid>` and `<biography>`, and adds a
line of its own only for a contributor with no given name, or whose
affiliation has no name, in the submission's language
(`plugins.importexport.common.error.missingGivenName`,
`.missingAffiliationName`; the screens make neither). It then looks for
the file's `user_group_ref` among the names, in any language, of the
importing journal's user groups; with none it adds
`plugins.importexport.common.error.unknownUserGroup` and throws
`plugins.importexport.author.exportFailed`, which rolls the import back
(note f). The export, `PKPAuthorNativeXmlFilter`, writes
`user_group_ref` in the journal's primary language, `<email>` always,
and the rest where the contributor has it; it has no preferred public
name, and writes `include_in_browse` only when it is true
(*[Contributors & affiliations](U41-contributors-and-affiliations.md)*,
the evidence of its A49). `pkp-native.xsd`: `<email>` is a required element
of `identity`, of type `string`, so an empty one passes; `<country>` is
optional; `user_group_ref` is a required attribute. Driven 2027-01-02:
notes q11, q13.

<a id="fn-sc"></a>
**sc** — Scenarios. Scenarios 1 to 4 run on OJS, OMP and OPS, 5, 6,
11 and 12 on OJS and OMP, 7 to 10 and 13 on OJS, 14 on OJS and OPS.
The kept check scripts named below are this version's, under
`lines/stable-3_5_0/shared/playwright/checks/U63-stable-3_5_0/` unless a
full path is given.

Scenario 2 reads `publicknowledge` with the roster:
`sectioneditor.ana`, `copyeditor.carla` (OPS `assistant.rita`, Editorial
Board Member), `reviewer.julia` (OJS, OMP), `author.alex`,
`reader.rosa`, and `manager.maya` for its control, each with the
username twice as password (`docs/process/users.md`); its addresses are
`{context}/management/tools` and
`{context}/management/importexport/plugin/NativeImportExportPlugin`,
and its signed-out visitor is a fresh browser context. Every other
scenario builds its contexts with `POST scenarios/context` (with
`contactName`, `contactEmail` and `country`, so scenario 5's email has
a principal contact to reply to) and a throwaway `manager`, named in
both contexts of scenarios 4, 6 and 14 so that one account manages both;
`admin` is enrolled as a manager in each, so the users lists hold it
too. The names in the scenarios ("kiwi", "moss", "Okapi field notes"…)
stand for the test's tag-prefixed throwaways, each with its username
twice as password, as the roster's. "Published" below means
`published: true` with `files[]` and, on OJS and OMP,
`decisions: ['skipExternalReview', 'sendToProduction']`, since a
published seed with no decisions stays at Copyediting
(`lines/stable-3_5_0/NOTES.md`); on OJS always with `issue`, as an
article seeded with none lands in the current one. No submission key of
this version makes a further contributor, a prefix, a data availability
statement or an uploaded revision: a test makes each on screen on the
unpublished submission, and publishes on screen after that.

Scenario 1: one context as created, with an `editor` in `users[]` and
`roles: {editor: {permitSettings: false}}` on OJS and OMP. Scenario 3:
`issues[]` on OJS (one `published`, one not) and
`POST scenarios/submission` for the submissions, "Quokka survey" with
`decisions: ['sendExternalReview']` and one `reviewRounds[]` entry
holding one `files[]` file on OJS and OMP, its revision uploaded by the
manager under the round's "Revisions Uploaded" as `K3/k3.js`, part `files`, does; "Bison
herd ledger" (OMP) with `decisions: ['sendInternalReview']` and
`reviewRounds: [{stage: 'internal', files: […]}]`, a submission of its
own because a press's seed into both rounds was not tried; "Axolotl limb
memory" published. A new press has its ONIX details blank.

Scenario 4: both contexts with `metadata: {dataAvailability: 'request'}`
and on OJS the same `issues[]` entry, `published`. "Okapi field notes"
with a file (`files[]`, or a `galleys[]` entry on OPS, which has no
`files[]` key), its submitter's contributor record seeded with no
country, its statement typed on the "Metadata" page or put through the
publications API as the manager. "Puffin colony notes" submitted by a
throwaway `author` named Ada Lovelace, Ben Okafor added with "Add
Contributor"; on OPS, whose one Author-level role leaves the form no role
choice, his role is the row's badge (seen in the suite's run on
`stable-3_5_0`, 2027-01-02). "Egret count" published, with
`author: {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: true}`,
as `K3/k3.js`, part `carry`, seeds it; A and B share one installation,
so the files its decisions copied do not stop the import (A33). The
further files are written by the test from A's export, the way
`shared/playwright/checks/U63/K2/k2.js` writes them (an
`<issue_identification>` of volume 99, number 9, year 2099; a `<series>`
with path `zzz` and title "Zed Series"; an unknown element after the
first submission); "Kea notes" has an empty `<email>` and a `<country>`
of CA, "Lemur notes" the contributor's `user_group_ref` set to "Quokka
Wrangler"; `empty.xml` has no byte.

Scenario 5: `users[]` with the `author`s "kiwi" and "pipit"; the two
users files written the way `K4/k4.js` writes them, with `<user_groups>`
defining each role but "Quokka Wrangler" (each with `<show_title>` and
`<masthead>`), a `<masthead>` per role of a user and `<date_registered>`
for each user but "pipit", which the import needs (A13, A21), and wren's
password an md5 value with `encryption="md5"`; "Field Keeper" is defined
as its part `newrole` does. Scenario 6: `users[]` with the `author`,
`masthead: {author: false}`, and "lichen", an `author` with
`disabled: true`; "moss" created in A by a users import on A's own
"Import Users" giving "Copyeditor" a `<date_start>` of 2020-01-01, the
`<biography>` and that password in plain text, since no `users[]` key
gives a current role a past start or a biography (`scenarios.md`, "Field
shapes not built yet"); each account of the list then signed in once
through the login form, since a seeded account keeps an older stored
password until then (seed-facts; A15) and the test tools' session
sign-in does not replace it; the manager's role in each context begins
when that context is created; nova's and moss's sign-ins in scenarios 5
and 6 go through the login form too. Scenarios 11 and 12: the users files
written the same way, each role's `<date_start>` and `<date_end>` as
`K4/k4.js`, parts `dates` and `held`, write them (an element left out for
"no date", an empty element for "empty"), `<masthead>` false for "Does
not appear on the masthead"; 12's "rook" is a `users[]` `sectionEditor`
and its files name rook's own username and email. The day of the import
is the server's, in UTC (`seed-facts.md`). nutmeg's sign-in goes through
the login form.

Scenario 7: `issues[]` with one `published` issue and one not,
`onlineIssn: '1234-5679'` and `requireAuthorCompetingInterests: true`;
"Axolotl limb memory" submitted by a throwaway `author` named Ada
Lovelace, with `copyrightHolder`, `copyrightYear` and
`author.competingInterests` (with `<strong>` around "Acme Foods"), left
at Production; Ben Okafor added on the contributor form with his
statement, the requirement then taken off, Chen Wu added without one,
and the article published on screen, as `K1/k1.js`, part `pubmeta`,
does. "Chant du huard" published with `locale: 'fr_CA'`, `title` and
`copyrightHolder` as language maps and `copyrightYear`, on a journal
with French (Canada) among its `supportedSubmissionLocales`. Scenario 8:
one `published` issue; "Okapi forest census" and "Axolotl limb memory"
published, submitted by a throwaway `author` named Ada Lovelace; "Heron
wading depth" left at Production, its prefix typed on "Title &
Abstract", Ben Okafor added, then published on screen, as `K5/k5.js`,
part `list`, does; "Ptači spěw" with `locale: 'hsb'` and language maps
for `title` and `abstract`, after Upper Sorbian was added to the
journal's submission languages on screen, as its `articlesIn()` does.
Scenario 9: two published articles, its deposits failing at connection
since the test installs cannot reach DOAJ (note u). Scenario 10:
`enableDois: true` and `doiPrefix: '10.1234'`; with no "DOI Versioning"
on this version its test needs no run of its own apart from the others.
The new versions of scenarios 8 and 10, and scenario 8's unpublishing and
publishing again, are done on the workflow screen.

Scenario 13: `onlineIssn` and three `issues[]`, one `published`, one not,
and one not with `datePublished: '2030-11-09'`; "Axolotl limb memory"
published; "Caracal den survey" and "Dunlin wader counts" with
`published: true`, `issue` the unpublished issue of each and no
`datePublished`, which makes each a scheduled article with an empty "Date
Published"; "Finch song notes" left at Production and given its issue
with "Assign to Issue" on its "Issue" page, as `K1/k1.js`, part
`pubissue`, does. Scenario 14, as the kept check
`shared/playwright/checks/U63/S13144/s13144.js` seeds it: A with
`sections[]` `{abbrev: 'ART', title: 'Articles'}` (OPS
`{abbrev: 'PRE', title: 'Preprints', wordCount: 0}`, the default section
renamed to itself) and `{abbrev: 'NAB', title: 'Nabbed Notes'}`, on OJS
`issues[]` with volume 7, number 1, year 2026 `published`; "Numbat notes"
published with `section: 'NAB'` (on OJS `issue` that issue); then NAB's
`abbrev` rows deleted from `section_settings` through the app's query
builder (PHP CLI), the state no screen makes (the section window refuses
"Save" with the box empty). B as created, on OPS with the same "Preprints"
section. The "Gecko notes" file is written by the test from A's export of
a throwaway submission in "Articles" ("Preprints"), the way that script
writes its `unknownSecond` file: the `<article>` (`<preprint>`) copied
twice under one root, titled "Gecko notes" and "Mink notes", the second's
`section_ref` set to "ZZZ"; the six issue files the way its `issueXml()`
writes them (one `<issue>` with `published="0"`, its
`<issue_identification>`, one `<section>` with the `<abbrev>` and
`<title>` the scenario names, and `<articles/>`), each `<section>` with
an `abstract_word_count`, which this version's import needs (OJS20).

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-27, three apps, as the Journal Manager:
the lines are the Fields table's, on `publicknowledge` and on a new
scratch journal (press, server). The order moved between installs and between
runs on one install. Why: note c.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-27: the raw text on all three apps at
`…/plugin/NoSuchPlugin`, and on OMP at `…/plugin/CrossrefExportPlugin`
(note w).

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-27 (OMP): the Tools link answered 500
with a blank white page in the probes' browser; the Plugins list's row
has no arrow for the managers (note v). Live-probed 2027-01-02 on
`stable-3_5_0`, two runs (K1, part `tools`): the same 500, and a full
Chromium drew its own "This page isn’t working", "HTTP ERROR 500".

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-27, three apps: "Import" with no file up
posted `importBounce`, added no tab, showed no message, and the
Dashboard counts did not change.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-27, three apps: a plain-text file ("not
xml") and a .png each gave "The process failed…", the "Errors occured:"
line of Rule 13 and the two "Validation errors:" lines; nothing was
imported.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-27, three apps: note f.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-27, three apps: two "Import" presses with
the same file gave two tabs of the same name and two imported copies;
two export presses gave two "Export Submissions Results" tabs (note f,
A7).

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-27, three apps: note h.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-27, three apps: with nothing ticked the
tab stayed empty, its request answered 500, and no file downloaded
(A12).

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-27 on `publicknowledge` (OJS): the
columns "Select", "Issue", "Items" and the rows "Vol. 1 No. 2 (2014)"
and "Vol. 2 No. 1 (2015)", with other features' articles counted on
the shared install; Vol. 2 No. 1's export gave "Export Issues Results"
and a file; nothing ticked: note i.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-27 (OMP): the reminder on a new press's
"Export" tab, not on "Import"; "Press Settings" opened Settings › Press
on "Masthead"; the four fields filled and saved removed it, "Publisher
Code" emptied again brought it back. The OJS and OPS export tabs have no
such line.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-27, OJS and OMP: "abc" gave the row-2
line; Users & Roles › Users listed the account with its roles; "abc"
did not sign in ("Invalid username/email or password. Please try
again."). More lengths: note l.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-09-29, OJS and OMP, two runs each: a new
user given the Section Editor (Series Editor) and Reader roles with
`<masthead>false</masthead>` and `<date_start>2020-01-01</date_start>`
read "Does not appear on the masthead" and 2020-01-01 for both on the
roles page and under "Start Date" on the "Users" list, and was not on
"Editorial Masthead"; exported again, both roles read
`<masthead>false</masthead>`. A Reviewer (on a press also Internal and
External Reviewer) role given `false` read "Appear on the masthead"
with no control, and was exported `true`. A role given 2019 to 2020
was listed on "Editorial History" as "Section editor 2019 – 2020"
("Series editor" on a press). Roles without a start date started on
the import day. Live-probed 2026-10-01, OJS and OMP main, two runs
each (Rule 24b): a role given `<date_end>` 2020-06-30 and no start date
was stored with no start: the roles page read "Section editor ---
2020-06-30" ("Series editor" on a press), "Editorial History" "Section
editor – 2020", and an "Export All Users" wrote it with `<date_end>`
and no `<date_start>`; a role with no start date and an end of
2030-12-31 started on the import day. Moved from journal A to B, a Section Editor not on A's
masthead was written `false` and was not on B's; B's rows started at
A's start time. Before lib/pkp `85f6b3c074` (live-probed 2026-09-27):
every role read "Appear on the masthead" and started on the import day
(A2, A3). Live-probed 2026-10-13, OJS and
OMP main (lib/pkp `f4c2578c94`), one run each, as on 2026-09-30 at the
pkp/pkp-lib#13414 head `ed27614ef0`, with the kept check
`shared/playwright/checks/sync/pkp-lib-13414/import-shapes.js` (Rule
24b): a Section Editor (Series Editor) role ending 2026-01-01, its
start cleared in the database as an older role has none, was written
by "Export Users" with `<date_end>` and no `<date_start>`; that file
imported back into the same journal read no line for the role and
left the rows unchanged, the results holding only the password lines
of A15. Control: a role with neither date, written with neither, the
same. Since ui-library `1f9fb95e` (pkp/pkp-lib#13370, 2026-10-22),
`UserInvitationUserGroupsTable.vue` prints `invitation.masthead.show`
for a reviewer group only while the context's
`enableEnrollmentMastheadReviewers` is on, and `invitation.masthead.hidden`
otherwise; the "Appear on the masthead" of 2026-09-29 predates it. Test
run 2026-11-11, OJS and OMP (Rule 24a; scenario 12): on a new journal
and a new press, tern's reviewer role, given `<masthead>false</masthead>`,
read "Does not appear on the masthead" with no control, its stored
`user_user_groups.masthead` 1.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-09-27, OJS and OMP, once each: with no row
ticked, the request answered 500 and the browser showed a blank page;
nothing downloaded (A14). Live-probed again 2026-09-29, OJS and OMP,
three times each: the same 500 and blank page.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-09-27 (OJS): note n.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-09-27 (OJS): both exports with nothing
ticked gave the "Validation errors:" page with an empty `<ArticleSet/>`,
no download and no message (note n). Driven again 2026-12-08 at
pkp/ojs#6208's head, NLM unreachable: "Export Articles" with nothing
ticked gave the same page, its error now the DTD's own "Element
ArticleSet content does not follow the DTD, expecting (Article)+, got"
(note n).

<a id="fn-td18"></a>
**td18** — Live-probed 2026-09-27: the unknown issue {OJS}: note f; the
unknown series (OMP): note f-omp3. The unknown section (Rule 12a, OJS
and OPS; here pkp/ojs#6228 and pkp/ops#1575, `6e92d22ad3` and
`be4e3f76fb`): live-probed 2026-12-16 on the development line, two runs
each on scratch journals and servers (kept script
`shared/playwright/checks/U63/S13144/s13144.js`): a file whose
`section_ref` is "ZZZ", alone and after a good article, and one whose
`section_ref` is empty, each refused whole with the lines of Rule 12a,
the import request answering 200; no submission was added, the
Dashboard's search for the title read "No Items", and the export list
loaded with every earlier copy. The command line printed
"1.Generic Items" and "- Nothing was imported because …", exited 0 and
added nothing. The PR review's kept
`shared/playwright/checks/sync/ojs-6229/ojs.js` and `ops-native.js`
read the same. A file with the `section_ref` attribute removed fails
as a format mismatch ("The attribute 'section_ref' is required but
missing.").

<a id="fn-td19"></a>
**td19** — Live-probed 2026-09-27 (OJS): with the box ticked, a journal
with no ISSN and one with an online ISSN were refused alike (note r),
DOAJ's site unreachable; unticked, the file downloaded. The ISSN is
optional in DOAJ's format, so a missing ISSN is not what fails the
check. Driven again 2026-12-17 at pkp/ojs#6233's head `878e32b5e3`,
before its merge, DOAJ unreachable, on PKP's default dataset: ticked,
"Export" of "The Signalling Theory Dividends" answered 200 with the
file (at the `main` tip, without the PR: 500, the same "Validation
errors:" page); the same at pkp/ojs#6234's head `88bb505f7d` on 3.5,
and the command-line `export` wrote the file on both. The PR's unit
test refuses a file whose `language` is `xxx` against the plugin's
copy of the list, with no request to DOAJ. The same walk at the merged
tips, 2026-12-17 (OJS `main` `a278d70f6a`, 3.5 `9db4ed4c1e`): the ticked
"Export" 200 with the file on both. Here the refusal page answers 200
(note r).

<a id="fn-td20"></a>
**td20** — Live-probed 2026-09-27 (OJS): note q.

<a id="fn-td22"></a>
**td22** — Live-probed 2026-09-27, OJS and OMP: note a.

<a id="fn-td23"></a>
**td23** — Live-probed 2026-09-27, three apps: note a. The access-denied
page is drawn in the reader-facing layout (the journal's header and
menu), not the editorial one.

<a id="fn-q1"></a>
**q1** — Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K5, parts
`plugins`, `ctl`, `created`; K1, part `plugins`), on a scratch journal,
on `publicknowledge` and on a journal made on "Create Journal": one row
with "DOAJ" in its name, "DOAJ Export Plugin" under "Import/Export
Plugins", its box ticked and disabled for the Journal Manager, the
Editor and the Site Administrator, a press on it changing nothing; its
"Import/Export Data" opens the tool, and Tools › "Import/Export" lists
it with the journal's other five. OMP and OPS: no row, no tool (Rules 3,
33; Settings bullet 2).

<a id="fn-q2"></a>
**q2** — Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K5, parts
`settings`, `created`): tabs "Settings" (open) and "Articles"; "DOAJ API
Key" a plain text box that shows what is typed, 50 of 55 characters
kept; the automatic-deposit box worded as in Fields and unticked on a new
journal, one made on "Create Journal" included; "Your changes have been
saved." after "Save" with both filled, with the tick alone and with
neither, the values read after a reload. Settings › Distribution ›
"DOIs" has "Setup" and "Registration" and no "DOI Versioning" (Rules 34,
35; Settings bullet 5).

<a id="fn-q3"></a>
**q3** — Live-probed 2027-01-02 on `stable-3_5_0`, PostgreSQL, two runs
(K5, parts `list`, `mark`): the status list "Any Status", "Not
Deposited", "Marked registered", "Registered", each narrowing rightly.
"Okapi" and "forest" found "Okapi forest census", "okapi" nothing; "Ada
Lovelace" found her articles, a second author's whole name theirs, and
"ada lovelace", "Lovelace" and "Ada" nothing (Fields; Rules 36a, 37).

<a id="fn-q4"></a>
**q4** — Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K5, parts
`buttons`, `mark`): each of the three buttons with no row ticked,
`POST …/DOAJExportPlugin/exportSubmissions` answered 500 with no text,
and a full Chromium drew its own error page; the browser's Back returned
to the tool. "Mark registered" on a ticked row: the row reads "Marked
registered", on the same page and after a reload, and no notice shows
(Rules 39, 41).

<a id="fn-q5"></a>
**q5** — Live-probed 2027-01-02 on `stable-3_5_0`, DOAJ out of reach, two
runs (K5, part `register`): two ticked articles gave two identical error
notices with the connection's own error inside the quotes after about 2
s, the validation box ticked or not; the rows kept their status, and
Administration › "View Jobs" and "View Failed Jobs" listed nothing (Rules
37, 42; OJS8).

<a id="fn-q6"></a>
**q6** — Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K5, part
`stub`), on a copy of the install whose DOAJ is the kept stand-in
`doaj-stub.js` beside the script, so its answers are ours, and what
DOAJ itself writes in them is not known from here. 201 to all: one
"Registration successful!" however many articles, the rows "Registered".
201 to one and 400 to the other: an error notice for the refused one
alone, the other row "Registered". 400, 401, 500 and 200 each count as a
refusal, and the notice, gone within about six seconds, names no article.
Slow answers, two articles: about 7 s against 2 s, one after another.
A "Registered" and a "Marked registered" row were sent again. An article
that "Export" refuses was sent with the box ticked and reads "Registered"
(Rule 42; OJS8).

<a id="fn-q7"></a>
**q7** — Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K5, part
`task`), the daily task run by hand (note s) on the same copy. Out of
reach, and answered 400: the "Not Deposited" article was tried, kept its
status and was tried again by the next run, with a warning in the task's
log that names neither the article nor the journal; answered 201, it read
"Registered". Not sent: "Marked registered" and "Registered" articles,
also after a new version, an unpublished one, and the articles of
journals with the box unticked, or ticked with no key. A second journal
with its own key and box was sent (Rule 43). With no issue: note q21.

<a id="fn-q8"></a>
**q8** — Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K5, part
`versions`): a "Marked registered" article had one row, with that status,
after a second version was published; the exported file held the current
published version, a draft one left out; unpublished, it was on the list
under no status; published again, its row read "Marked registered" (Rules
44, 45).

<a id="fn-q9"></a>
**q9** — Live-probed 2027-01-02 on `stable-3_5_0`, OMP, two runs (K1,
part `csv`): a file of two rows added two books and printed "Submission:
'{title}' successfully imported." for each. "Published" listed and
counted both; each workflow read "Status: Unscheduled" with the row's
title, abstract and contributors, and a "PDF" format holding the file. A
row naming an unknown press ("Unknown Press: "nosuchpress".  Skipping.")
or language was skipped; an unknown user, a CSV file that is not there
and a wrong header line each ended the run with a message. The public
side and the other rows: notes f-omp8 to f-omp11 (Rule 6a).

<a id="fn-q10"></a>
**q10** — Live-probed 2027-01-02 on `stable-3_5_0`, three apps, two runs
(K2, part `round`): the copy of a published submission opened on its
public page with its PDF; "Published" listed it and "Active submissions"
did not (Rule 10).

<a id="fn-q11"></a>
**q11** — Live-probed 2027-01-02 on `stable-3_5_0`, three apps, two runs
(K2, part `roles`; K3, part `carry`). Each copied contributor had the
role of the same name ("Author", "Translator", a press's "Chapter
Author", a role made by hand on "Roles"), names, affiliation, country,
email, website and biography on the copy's "Edit" window, and the ORCID
iD; the copy's "Preferred Public Name" was empty, its "Competing
Interests" too, its public page showed the iD with "(unauthenticated)",
and the box under "Publication Lists", unticked on the source, was
ticked, with no line for any of it. With a role the journal lacks, the
file was refused with the lines of Rule 12c and nothing was added; with
that role made on "Roles", the same file was imported (Rules 10a, 12c,
20c). Rule 10a's lines: K2, part `fail`.

<a id="fn-q12"></a>
**q12** — Live-probed 2027-01-02 on `stable-3_5_0`, three apps, two runs
(K2, part `fail`), files written by a 3.4 installation's own export: with
an affiliation, and with both an affiliation and a keyword, refused; with
neither, imported; with a subject, a discipline or a supporting agency
alone, typed on the 3.4 form, refused (Rule 11).

<a id="fn-q13"></a>
**q13** — Live-probed 2027-01-02 on `stable-3_5_0`, three apps, two runs
(K2, part `fail`). No country: imported, no line, and the copy's "Edit"
window asks for it ("This field is required."). An empty email: imported,
no line, and "Save" on the copy's "Edit" window refuses with "This field
is required." until one is typed. No email element: refused as a format
mismatch (Rules 12, 12b).

<a id="fn-q14"></a>
**q14** — Live-probed 2027-01-02 on `stable-3_5_0`, three apps, two runs
(K3, part `list`): a submission published from "Production" was listed
under "Production", one published from "Copyediting" under
"Copyediting", a scheduled one under "Production", beside the
unpublished ones of each stage (Rule 14a).

<a id="fn-q15"></a>
**q15** — Live-probed 2027-01-02 on `stable-3_5_0`, three apps, two runs
(K3, part `carry`): a statement typed and saved on the source was not in
the file, the copy's box was empty, and neither results tab had a line
about it (Rule 20a).

<a id="fn-q16"></a>
**q16** — Live-probed 2027-01-02 on `stable-3_5_0`, OJS and OMP, two runs
(K4, part `bad`): a role given with no `<masthead>`, a defined role with
no `<masthead>` and one with no `<show_title>` each left an empty
"Results" tab, the import answering 500, and no account; the same file
complete was imported. A real 3.4 journal file has the title choice and
no masthead choice, and is refused; 3.4's press has no command that
makes one (Rule 22a). `pkp-users.xsd` and `pkp-native.xsd` require each
of them.

<a id="fn-q17"></a>
**q17** — Live-probed 2027-01-02 on `stable-3_5_0`, OJS and OMP, two runs
(K4, part `match`): an affiliation in English and French kept only the
one written first, in either order (note f-a43); an exported account with
a "Preferred Public Name" has none in the file, whose format has no place
for it (Rule 23). `UserXmlPKPUserFilter` reads `<affiliation>`'s first
child alone.

<a id="fn-q18"></a>
**q18** — Live-probed 2027-01-02 on `stable-3_5_0`, OJS and OMP, two runs
(K4, part `export`): "OK" downloaded the file, and the "Confirm" window
was still open 15 s later, its "OK" and "Cancel" greyed out; Escape
closed it, and so did a press beside it (Rule 27; A27).

<a id="fn-q19"></a>
**q19** — Live-probed 2027-01-02 on `stable-3_5_0`, OJS, two runs (K1,
part `pubissn`): with no ISSN, both export tabs answered 500 with
"Element Journal content does not follow the DTD, expecting
(PublisherName , JournalTitle , Issn , Volume? , Issue? , PubDate), got
(PublisherName JournalTitle Volume Issue PubDate)", and the command line
refused alike; with an "Online ISSN" alone, or a "Print ISSN" alone,
saved on "Masthead", the file downloaded; with both, the file gives the
print one (Rule 31).

<a id="fn-q20"></a>
**q20** — Live-probed 2027-01-02 on `stable-3_5_0`, OJS, two runs (K1,
part `pubmeta`): `CopyrightInformation` "Copyright (c) {year} {holder}";
one `CoiStatement` with Ada Lovelace's statement, bold words and two
paragraphs, as plain text, Ben Okafor's on a new line and Chen Wu, who
has none, absent; no `Object` of type "grant". An article with none of
these has neither entry (Rule 31a).

<a id="fn-q21"></a>
**q21** — Live-probed 2027-01-02 on `stable-3_5_0`, OJS, two runs (K5,
parts `noissue`, `task`): the import read "The import completed
successfully." and the line of Rule 10a; the journal's "Articles" list
then stayed on "Loading", its
`GET …/export-published-submissions-list-grid/fetch-grid?plugin=doaj`
answering 500, and came back once the article was unpublished. The cause:
`ExportPublishedSubmissionsListGridCellProvider` asks
`APP\issue\Repository::get()` for an issue with no ID.
`DOAJJsonFilter` does the same in the daily task, which exited 255 with a
TypeError: that journal's other waiting article and the article of a
journal created after it were not sent, a second run stopped the same
way, and the task's log only says it started (Rules 36, 43).

<a id="fn-q22"></a>
**q22** — Live-probed 2027-01-02 on `stable-3_5_0`, OJS, two runs (K1,
part `pubissue`): "Export Issues" with the unpublished, undated issue
ticked and "Export Articles" with its undated scheduled article ticked
each gave the "Validation errors:" page with the line of Rule 32, word
for word, and no download.

<a id="fn-php84"></a>
**php84** — No screen of this version's check shows it: the test
machines run PHP 8.3 and 8.2 only, so nothing said of PHP 8.4 was driven
on `stable-3_5_0`. It rests on the probe of 2026-09-27 on PHP 8.4, OJS
and OMP, in notes l and f-a16, made on the apps' development line, and
on the code of `importUserPasswordValidation()`, which is the same here:
`password_needs_rehash()` is called with no cost, and PHP's default is
12 from 8.4 on.

<a id="fn-f-a1"></a>
**f-a1** — `PKPToolsHandler::importexport()` (note w). Live-probed
2026-09-27 on all three apps (notes w, td3). The same raw text answers
any unknown name after `…/management/importexport/` (such as
`…/importexport/anything`), a tool's address in
lower case (`…/plugin/nativeimportexportplugin`), and every other
application's tool names (OJS: `CSVImportExportPlugin`,
`Onix30ExportPlugin`; OMP: `DOAJExportPlugin`, `PubMedExportPlugin`;
OPS: `UserImportExportPlugin`, `DOAJExportPlugin`,
`DataciteExportPlugin`); each 200 `application/json`, no heading, no
navigation. The bare `…/management/importexport` and
`…/management/permissions` are not part of A1: they are what the Tools
page itself loads into its "Import/Export" and "Permissions" tabs
(`GET …/management/importexport?_=…` on opening Tools,
`…/management/permissions?_=…` on pressing "Permissions"), each 200
`application/json` by design; live-probed 2026-10-01, three apps, two
runs, as the Journal Manager (a Section Editor gets the access-denied
page at each).
Issue report: [pkp-e2e#255](https://github.com/pkp/e2e/issues/255) ([docs/issues/U63-A1-A19-tool-address-without-tool-raw-text.md](../../../../docs/issues/U63-A1-A19-tool-address-without-tool-raw-text.md)).

<a id="fn-f-a4"></a>
**f-a4** — `UserXmlPKPUserFilter::importUserPasswordValidation()` adds
`plugins.importexport.user.error.plainPasswordNotValid` but does not
skip the user; `parseUser()` goes on to `Repo::user()->add()` and the
role rows. Live-probed 2026-09-27, OJS and OMP (notes td13, l): 3 and 5
characters and an empty `<value>`. Live-probed 2027-01-02 on
`stable-3_5_0`, OJS and OMP, two runs (K4, part `pass`): the same, and
"Forgot your password?" then lets the person in. Issue report:
[pkp-e2e#263](https://github.com/pkp/e2e/issues/263)
([docs/issues/U63-A4-A15-users-import-refused-password-creates-account.md](../../../../docs/issues/U63-A4-A15-users-import-refused-password-creates-account.md)).

<a id="fn-f-a6"></a>
**f-a6** — Live-probed 2026-09-27, three apps (note e): the "Upload
File" button carries `tabindex="-1"`, and Tab from the tab strip lands
first on "Import". Live-probed 2026-12-29 (OMP `main`, two runs), the
"Edit" window of a series with a cover: 45 presses of Tab from the back arrow
(named "Close" to a screen reader), more than twice round the window, never stopped on "Upload File"
(`tabindex="-1"`). Kept script:
`shared/playwright/checks/U17/I1229/i1229.js` (`PART=cover`).
Live-probed 2026-12-30 on `main` and 3.5 with the report's `walk.js`: the
workflow's upload windows and the import tab (three apps), a reviewer's
"Upload File" (OJS, OMP), a new preprint's file (OPS) and the series window
with and without a cover (OMP), all the same. Control: a new submission's
"Add File" opened one picker from the keyboard (OJS, OMP). In the series
window Enter in "Prefix" opened the cover's file picker. Fix tried on `main`,
three apps: with the `tabindex` gone alone, Tab stopped on the button while
the upload window still kept it off screen, before a component was chosen;
with the box hidden by `hide()` as well
([U36 A9](U36-submission-files.md#a9)), Tab stopped on it only once it
showed, and Enter opened one picker. The libraries' "Add a file" window:
live-probed 2026-12-30 on `stable-3_5_0`, kept script
`lines/stable-3_5_0/shared/playwright/checks/U39-stable-3_5_0/K2/k2.js`.
Issue report: [pkp-e2e#265](https://github.com/pkp/e2e/issues/265) ([docs/issues/U63-A6-upload-file-out-of-keyboard-reach.md](../../../../docs/issues/U63-A6-upload-file-out-of-keyboard-reach.md)).

<a id="fn-f-a7"></a>
**f-a7** — The results tab's content is loaded by its tab's own request,
`…/import?temporaryFileId=…`, which runs again whenever the tab is
chosen (note f). Live-probed 2026-09-27, three apps: two presses and one
click on each tab left four copies (OJS numbers 802–805, OMP 662–665).
Live-probed 2027-01-02 on `stable-3_5_0`, three apps, two runs (K2, part
`round`): the same, and "Close" on the second of two results tabs opened
the first, which imported again. A published issue imported again
doubled its public table of contents (OJS), with the warning of Rule 12.
Issue report: [pkp-e2e#266](https://github.com/pkp/e2e/issues/266)
([docs/issues/U63-A7-returning-to-import-results-imports-again.md](../../../../docs/issues/U63-A7-returning-to-import-results-imports-again.md)).

<a id="fn-f-a8"></a>
**f-a8** — Live-probed 2026-09-27, three apps (note f): a submitted
submission and a published one with two versions, exported and
re-imported unchanged. The lines come from the native filters'
`addError()` calls, which do not stop the import. Here the line is
`NativeXmlPublicationFilter::parseIssueIdentification()`'s path for a
publication with no `<issue_identification>`; the report's walk names 3.5
among the versions affected. Live-probed 2027-01-02 on `stable-3_5_0`,
OJS, two runs (K2, part `fail`): the journal's own file of an article
assigned to a future issue, with no date, gave the "no published date"
warning
(`plugins.importexport.native.import.error.publishedDateMissing`,
`NativeXmlPublicationFilter::populateObject()`), and the copy was in its
issue. Issue report:
[pkp-e2e#267](https://github.com/pkp/e2e/issues/267)
([docs/issues/U63-A8-native-import-article-without-issue-lists-error.md](../../../../docs/issues/U63-A8-native-import-article-without-issue-lists-error.md)).


<a id="fn-f-a11"></a>
**f-a11** — `ImportExportPage.vue::toggleSelectAll()` selects the loaded
page and compares with `itemsMax` (note g). Live-probed 2026-09-27,
three apps, 101 submissions: 100 ticked, the label "Select All" after
both presses; "Paged item 100" ticked on page 1 and "Paged item 001" on
page 2 gave a file holding "Paged item 001" only. Live-probed 2027-01-02
on `stable-3_5_0`, two runs: the same (K3, part `pages`, three apps, the
ONIX and PubMed lists beside it); a tick hidden by a search (K3, part
`search`, three apps; K1, part `publist`, OJS); "Export Issues" (K3,
part `issues`, OJS, 30 issues); "Export Users" over two pages and after
a search (K4, part `list`, OJS and OMP, 36 accounts); the DOAJ list's
"Export" and "Mark registered" (K5, part `paging`, OJS, 27 articles;
"Register" over two pages was not pressed). Issue report:
[pkp-e2e#257](https://github.com/pkp/e2e/issues/257)
([docs/issues/U63-A11-export-list-selection-stops-at-page.md](../../../../docs/issues/U63-A11-export-list-selection-stops-at-page.md)).

<a id="fn-f-a12"></a>
**f-a12** — Live-probed 2026-09-27 (notes h, i):
`GET …/NativeImportExportPlugin/exportSubmissions?selectedSubmissions=`
answered 500 on all three apps, `GET …/exportIssues?selectedIssues=`
on OJS.
Issue report: [pkp-e2e#258](https://github.com/pkp/e2e/issues/258) ([docs/issues/U63-A12-native-export-nothing-ticked-empty-tab.md](../../../../docs/issues/U63-A12-native-export-nothing-ticked-empty-tab.md)).

<a id="fn-f-a13"></a>
**f-a13** — Live-probed 2026-09-27, OJS and OMP (note k):
`GET …/UserImportExportPlugin/import?temporaryFileId=…` answered 500 for
each of the four files (the format check throws instead of reaching the
`validationErrors` branch); no account was created.
Issue report: [pkp-e2e#259](https://github.com/pkp/e2e/issues/259) ([docs/issues/U63-A13-users-import-unreadable-file-empty-results.md](../../../../docs/issues/U63-A13-users-import-unreadable-file-empty-results.md)).

<a id="fn-f-a14"></a>
**f-a14** — Live-probed 2026-09-27, OJS and OMP, once each (note m):
`POST …/management/importexport/plugin/UserImportExportPlugin/export`
with no `selectedUsers[]` answered 500; the address stayed on
`…/export` with an empty page. Live-probed again 2026-09-29, OJS and
OMP, three times each (note td15): the same 500, empty page and no
download.

<a id="fn-f-a15"></a>
**f-a15** — `importUserPasswordValidation()` (note l) replaces a hash
that `password_needs_rehash()` flags and adds `.passwordHasBeenChanged`
for any user, but only a new account is saved with the new password and
sent `UserCreated`. Live-probed 2026-09-27, OJS and OMP (note l): an
existing account given a cost-10 file password, and a seeded account
moved before its first sign-in, got the line, no mail and kept their
passwords. Live-probed 2026-10-01, OJS and OMP main on PHP 8.3.33, two
runs each (the branch below PHP 8.4, where every exported password gets
the line, A16): the four accounts of scenario 6's move and two seeded
accounts of a second move each got the line, no email and no must-change
flag, and moss signed in to B with its own password. Live-probed
2027-01-02 on `stable-3_5_0`, OJS and OMP, two runs (K4, part `pass`):
an existing account with a short plain password in the file got "The
user has not been imported.", was given the file's roles and signed in
with its own password. Issue report:
[pkp-e2e#263](https://github.com/pkp/e2e/issues/263)
([docs/issues/U63-A4-A15-users-import-refused-password-creates-account.md](../../../../docs/issues/U63-A4-A15-users-import-refused-password-creates-account.md)).

<a id="fn-f-a16"></a>
**f-a16** — Note l: `password_needs_rehash()` is called without a cost,
so below PHP 8.4 it flags the cost-12 hashes the installation writes;
the application requires PHP 8.2.0 or later
(`PKPApplication::PHP_REQUIRED_VERSION`). Test run 2026-09-27, OJS and
OMP on PHP 8.3 (scenario 6, both attempts): the "Results" tab read
"Import/Export errors:" and the "…could not be imported as is. … The
user has been imported." line for every account of the file moved from
journal A to B (the Site Administrator, the manager, moss and fern, each
signed in through the login form before the export) instead of the
success sentence; the same scenario read the success sentence on PHP 8.4.
Live-probed 2026-09-29, OJS and OMP on PHP 8.3.33 (Administration ›
System Information "PHP version 8.3.33"), twice (Rule 25, rows 3 and 4):
a new account given a cost-12 bcrypt got the row-4 line, had to change
its password, got the "Journal Registration" / "Press Registration"
email from the importing manager with the contact as reply-to, and its
original password no longer signed in; a cost-10 bcrypt, PHP's default
below 8.4, got no line and no mail and signed in with the original. Note
l's cost-10 row-4 line of 2026-09-27 is the PHP 8.4 branch. Live-probed
again 2026-10-01, OJS and OMP main on PHP 8.3.33, two runs each: the
same for both hashes; in a move, seeded accounts that had never signed
in (stored at a lower cost than 12) got the line beside the signed-in
ones, so every account of the file did (Rule 28). Live-probed 2027-01-02
on `stable-3_5_0`, OJS and OMP on PHP 8.3.38, two runs (K4, parts
`pass`, `move`): the same. PHP 8.4: note php84. Issue report:
[pkp-e2e#260](https://github.com/pkp/e2e/issues/260)
([docs/issues/U63-A16-users-import-resets-passwords-below-php84.md](../../../../docs/issues/U63-A16-users-import-resets-passwords-below-php84.md)).

<a id="fn-f-a19"></a>
**f-a19** — `PKPToolsHandler::importexport()` (note w) hands the
missing name on to the plugin lookup, which fails: the server log reads
`PKP\plugins\PluginRegistry::getPlugin(): Argument #2 ($name) must be of
type string, null
given`. Live-probed 2026-10-01, OJS, OMP and OPS main, two runs each, as the Journal Manager: `GET
…/management/importexport/plugin` answered 500 with an empty body; as
the Section Editor, the access-denied page. The Tools page's own
address with an unknown word added: `PKPToolsHandler::tools()` serves
only `index`, `permissions` and `resetPermissions` after `tools/` and
ends its `switch` in `default: assert(false);`;
`GET …/management/tools/anything` answered 500
(`Uncaught AssertionError: assert(false)`) on OJS, OMP and OPS main, walked
2026-10-01 as `dbarnes` on the default test dataset, whose installs run
with `zend.assertions` on. Under PHP's production default
(`zend.assertions = -1`) the assertion is compiled out: probed
2026-10-20 on OJS, OMP and OPS main, two runs each, on installs set
that way (U64 claim check UA1), `…/management/tools/u64ua1nosuchpath`
and `…/management/tools/saveStatisticsSettings` answered 200 with an
empty `<body>` (no heading, no menu) and no server log line, to the
Journal (Press, Server) Manager, the Editor at manager level (OJS, OMP)
and `admin`; the Section Editor (Series Editor, Moderator), Author and
Reader got the access-denied page, and a signed-out visitor the Login
page. So A19's "the server fails" holds only where assertions are on;
the blank page is the same either way. The issue
report's fix answers 404 at both addresses (tried 2026-10-01, three
apps). Live-probed 2027-01-02 on `stable-3_5_0`, three apps, two runs (K1,
parts `absent`, `own`): `GET …/management/importexport/plugin` answered
500; `…/management/tools/anything` and `…/management/tools/permissions`
answered 200 with an empty page with PHP's assertions off, and 500 with
them on. A full Chromium drew "This page isn’t working", "HTTP ERROR 500"
for the 500.
Issue report: [pkp-e2e#255](https://github.com/pkp/e2e/issues/255) ([docs/issues/U63-A1-A19-tool-address-without-tool-raw-text.md](../../../../docs/issues/U63-A1-A19-tool-address-without-tool-raw-text.md)).

<a id="fn-f-a20"></a>
**f-a20** — `PKPPublicationNativeXmlFilter::addMetadata()` writes
`<title>` from `getTitles('html')`, the prefix and the title joined,
beside a separate `<prefix>`; `NativeXmlPKPPublicationFilter` reads
both back, so the copy stores the prefix "The" and the title "The
Signalling …". Live-probed 2026-10-01, OJS, OMP and OPS main and OJS
stable-3_5_0, two runs each: "Prefix" "The" saved on Publication ›
"Title & Abstract" (the box read "The" after a reload; stored
`prefix=The`, `title=Signalling Theory Dividends: A Review Of The
Literature`); the exported file read `<title locale="en">The
Signalling Theory Dividends: A Review Of The Literature</title>` and
`<prefix locale="en">The</prefix>`; imported into a second journal
(press, server) and into the same one, the results line read
""46" - "The The Signalling Theory Dividends: A Review Of The
Literature"" (OJS r1), the copy's workflow header the same, its
"Prefix" "The" and stored title "The Signalling …". Control: "Okapi
forest census", no prefix, came back unchanged. Not traced to a
commit; the same on 3.5.
Issue report: [pkp-e2e#261](https://github.com/pkp/e2e/issues/261) ([docs/issues/U63-A20-native-import-doubles-title-prefix.md](../../../../docs/issues/U63-A20-native-import-doubles-title-prefix.md)).

<a id="fn-f-a21"></a>
**f-a21** — Note l. `UserXmlPKPUserFilter::parseUser()` sets the
registration date only from a `<date_registered>` element, so a user
without one reaches `Repo::user()->add()` with none, and the insert
fails on `users.date_registered`'s not-null constraint; the users added
before it stay. Live-probed 2026-10-01, OJS and OMP main, two runs each:
a file of three users, the second without `<date_registered>`:
`GET …/UserImportExportPlugin/import?temporaryFileId=…` answered 500 and
the "Results" tab (with "Close") stayed empty; the first user was
created with its Reader role (Settings › Users & Roles › "Users":
"Current Users (1)", "Reader 2026-10-01"), the second and third were
not. Server log (PostgreSQL): "PHP Fatal error: Uncaught PDOException:
SQLSTATE[23502]: Not null violation: 7 ERROR: null value in column
"date_registered" of relation "users" violates not-null constraint".
Control: the same three users each with `<date_registered>`: 200, the
success sentence, three accounts. Live-probed 2027-01-02 on
`stable-3_5_0`, OJS and OMP, two runs (K4, part `bad`): the same for a
new user; an empty `<date_registered>` and an empty given name each
stopped the import there too (500, an empty tab, the first of three
users imported); an existing account with no date was given its roles
and the import went on. Issue report:
[pkp-e2e#262](https://github.com/pkp/e2e/issues/262)
([docs/issues/U63-A21-users-import-stops-at-user-without-registration-date.md](../../../../docs/issues/U63-A21-users-import-stops-at-user-without-registration-date.md)).

<a id="fn-f-a22"></a>
**f-a22** — Note m (the users Collector's default status). Live-probed
2026-10-01, OJS and OMP main, two runs each, a scratch journal (press)
with: B, "Section editor" ("Series editor") from today; C, the same role
from 2020-01-01 to 2021-06-30 only; D, the role from 2020-01-01 to
2030-12-31 (by users import); A by import, the role from 2027-06-01 as
its only role; A by invitation, a new account invited to the role with
START DATE 2027-06-01 and accepted from the email. "Export Users":
"Current Users", "1 - 9 of 9 items", the Site Administrator, the
manager, B, D and the readers, neither A nor C; "Search" with either A's
given name "No Items", with D's D listed. "Export All Users" › "Confirm"
› "OK" downloaded `users-…-users-<id>.xml` with the same nine accounts,
D's role with `2020-01-01` and `2030-12-31`. Settings › Users & Roles ›
"Users": "Current Users (11)", both A accounts ("Section editor
2027-06-01" / "Series editor 2027-06-01"), C and D. A role not yet begun
is also one the users list cannot end: [Users management, its
A19](U53-users-management.md#a19). Live-probed 2027-01-02 on
`stable-3_5_0`, OJS and OMP, two runs (K4, parts `future`, `list`): the
same, and a disabled account (note m).

<a id="fn-f-a23"></a>
**f-a23** — Note l: the overlap query takes a held row of the same
group that ends after the file's start and starts before the file's
end. A row whose start is after its own end never starts before the
file's end, so it is not found, the "already imported" test never sees
it, and the role is inserted. Such rows come only from users imports
before lib/pkp `85f6b3c074` (pkp/pkp-lib#13390; every 3.5.0 release up
to 3.5.0-5), which stored the import day as every role's start (the
retired A3); `endAssignments()` and the role screens write none. A
regression of lib/pkp `2e377d27fc` (pkp/pkp-lib#13414 on main,
pkp/pkp-lib#13413 on 3.5, for pkp/pkp-lib#13412, merged 2026-09-30):
before it the second import found the ended row and added nothing.
Live-probed 2026-10-01, OJS and OMP stable-3_5_0 (the 3.5 default
dataset as `dbarnes`, and scratch journals and presses): a file of two
new users, each "Section editor" ("Series editor") from 2018-01-01 to
2020-01-01 and "Reader" with no dates, imported with lib/pkp at
`d3216eed72` ("Editorial History": "2026 – 2020"), then again at the
3.5 tip (lib/pkp `1fb843f491`): the success sentence, two rows of the
role per user, "Section editor 2026 – 2020, 2018 – 2020". Control at
lib/pkp `8809a197de` (with #13390, before #13412): the second import
added nothing. On main (OJS `bade233f73`, lib/pkp `2e377d27fc`; OMP
lib/pkp `887ad73d6c`) the same, with the old row written to the
database in the shape the old import stored, since main has no code
that writes one. PostgreSQL; MySQL not checked. Kept script:
`shared/playwright/checks/sync/pkp-lib-13412/legacy-reimport.js`, with
the fix tried beside it (`fix.diff`), both deleted with the report on
2026-12-07 (git keeps them). Issue report:
[pkp-e2e#1141](https://github.com/pkp/e2e/issues/1141),
closed 2026-12-07, risk accepted. Code read on `main` (lib/pkp `bd4dfe1672`):
`PKPUserUserXmlFilter` writes each row's `date_start` and `date_end` as
stored, and `UserXmlPKPUserFilter::parseUser()` refuses a start not
before the end with `.invalidRolePeriod`; not driven for such a row.

<a id="fn-f-a24"></a>
**f-a24** — The export list (note g) asks `api/v1/submissions` for no
order, so `PKP\submission\Collector` sorts by its default,
`ORDERBY_DATE_SUBMITTED` (`s.date_submitted`, date and time) `DESC`,
newest first (A11's walk found the dataset's newest submission at the
top of page 1), with no second key; the same lib/pkp code serves the
three apps. The Native XML export writes `date_submitted` as a date with
no time, so the copies a file brings in tie. Walked 2026-10-01 on
PostgreSQL, OJS, OMP and OPS main (the default test dataset as
`dbarnes`, exported and imported again until the list had four pages;
"Select All" on pages 1, 2 and 3): pages 1–3 held 300 lines on each app,
300 different submissions on OJS, 289 on OMP and 286 on OPS; the order
of page 2's lines differed between runs. MySQL not checked. 3.5 gave the
same numbers on all three apps (the issue report's Evidence). The lists
of a category, a press's catalog and a preprint server: live-probed
2026-12-25 on `stable-3_5_0`, kept script
`lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K4/k4.js`.
The PubMed and ONIX 3.0 export lists use the same list (code read, not
walked). Kept script:
`shared/playwright/checks/issues/export-list-selection-stops-at-page/many.js`.
The A11 issue report names this a separate fault and leaves it out
([docs/issues/U63-A11-export-list-selection-stops-at-page.md](../../../../docs/issues/U63-A11-export-list-selection-stops-at-page.md),
Evidence). Live-probed 2027-01-02 on `stable-3_5_0`, three apps, two
runs (K3, parts `ties`, `public`): of 401 submissions of one imported
file, the export list showed 400, one of them twice, the Dashboard 396,
a press's catalog and a server's "Archives" 394. Of thirteen items
published on one day, a press's catalog and a server's archive listed 11
at two to a page and 8 at one, while a category's page listed each of
them once at both (three apps); the probe of 2026-12-25 above had seen
that page repeat. Issue report:
[pkp-e2e#919](https://github.com/pkp/e2e/issues/919)
([docs/issues/U63-A24-export-list-repeats-submissions-across-pages.md](../../../../docs/issues/U63-A24-export-list-repeats-submissions-across-pages.md)).

<a id="fn-f-a25"></a>
**f-a25** — The page hands PHP's `upload_max_filesize`
(`UPLOAD_MAX_FILESIZE`, `PKPTemplateManager`) to the upload box as its
`max_file_size` (lib/pkp `js/controllers/UploaderHandler.js`); the
upload library refuses a larger file in the browser with its own words,
"File size error.", shown in the box's `.pkpUploaderError`, and sends
no upload request, so the form's `temporaryFileId` stays empty and
"Import" posts `importBounce`, which answers 200 with `status: false`
(note f). Live-probed 2026-10-09, OJS, OMP and OPS main, the default
dataset as `rvaca`, PHP at `upload_max_filesize=2M` and
`post_max_size=8M` (its defaults), one run per app, every file chosen
on a freshly opened tool page. Refused, eight times: plain-text files
of 3.0 MB and of 9.0 MB on the three apps, the press's own export of
100 books (9.58 MB; "Select All" on a list of 118, "Export
Submissions") and the journal's of 100 articles (2.68 MB); each time
the box read "File size error." with "Upload File", "Import" added no
tab, no notice and no window, the count of submissions did not change,
and the server log held nothing. Taken, each with its name and "Change
File": plain text of 1.0 MB (then the failed import of Rule 13), the
press's files of ten books (1.02 MB) and of its 18 books (1.71 MB),
the journal's of ten articles (0.25 MB) and of its 20 (0.53 MB), all
imported. Whether a file of 100 submissions that stays under the limit
imports was not driven; 18 books with their files took 29 s to import
on an install whose requests end at 120 s. The same box serves the
Users XML Plugin's "File" (Rule 22) and the other screens' "Upload
File" boxes: read in the code, driven only here. Kept script:
`shared/playwright/checks/U63/I09/native.js`. Live-probed 2027-01-02 on
`stable-3_5_0`, two runs (K2, parts `box`, `boxes`, `size`): an empty file
got the same message (three apps); of the other boxes, the settings'
logo box and the wizard of a journal and a press named the size and the
limit, and a preprint server's wizard neither; the press's 18 books made
a file of 1,706,251 bytes, 36 one of 3,413,264, which the box refused.
Issue report: [pkp-e2e#1035](https://github.com/pkp/e2e/issues/1035) ([docs/issues/U63-A25-import-over-upload-limit-file-size-error.md](../../../../docs/issues/U63-A25-import-over-upload-limit-file-size-error.md)).

<a id="fn-f-a27"></a>
**f-a27** — Note m. `RedirectConfirmationModalHandler::modalConfirm()`
(lib/pkp `js/controllers/modal/`) sets `document.location` to the
`exportAllUsers` address and never calls `modalClose()`, which its
parent `ConfirmationModalHandler::modalConfirm()` does; the address
answers with the file as a download, so the page stays and the dialog
it opened (`open-dialog-vue`) stays open. Test runs 2026-11-11, OJS
(one run) and OMP (two runs) (Rule 27; scenario 12): after "OK" the
.xml file downloaded and the "Confirm" window, "Are you sure you wish
to export all users?" with "OK" and "Cancel", was still open 30 s later
(OMP, one press and one window each time); its overlay kept the list's
tick boxes from being pressed for 300 s (OJS); "Cancel" then closed it
(OMP). Scenario 6 leaves the page for journal B after "OK" and does not
read the window. Here "OK" and "Cancel" are greyed out after "OK" (the
issue report's walk of 3.5): note q18.
Issue report: [pkp-e2e#1095](https://github.com/pkp/e2e/issues/1095) ([docs/issues/U63-A27-export-all-users-confirm-stays-open.md](../../../../docs/issues/U63-A27-export-all-users-confirm-stays-open.md)).

<a id="fn-f-a28"></a>
**f-a28** — Note m. OMP's `plugins/importexport/users/templates/index.tpl`
loads the users grid once, as the page opens
(`{load_url_in_div id="usersGridContainer"}`), with the page's tabs'
`cache` on, and
nothing reloads it after "Import Users". OJS has its own copy of the
template with the same two lines. OPS has no Users XML Plugin. Test run
2026-11-11, OMP (Rule 26; scenario 12): after "Import Users" pressed
twice with a file creating quill, sage and tern, the "Export Users" tab
of the same page held no row for any of them; the press's tool opened
afresh listed all three.
Walked 2026-11-16 by the issue report's script (OJS and OMP on `main`
and `stable-3_5_0`, PKP's default test dataset, the manager `rvaca`):
after "Import Users" with the Steps' file, the "Export Users" tab of the
same page read "1 - 25 of 39 items" on OJS and "1 - 25 of 38 items" on
OMP, the counts the page opened with; the tool opened again from
"Tools" read 41 and 40.
Issue report: [pkp-e2e#1104](https://github.com/pkp/e2e/issues/1104) ([docs/issues/U63-A28-export-users-list-misses-imported-accounts.md](../../../../docs/issues/U63-A28-export-users-list-misses-imported-accounts.md)).

<a id="fn-f-a29"></a>
**f-a29** — `LocalizedData::getBestLocalizedData()` (lib/pkp) skips a
value for which PHP's `empty()` is true, the string "0" included, so a
section abbreviated "0" gives `getLocalizedData('abbrev')` null and
`Section::getLocalizedAbbrev()` '' (note h), and
`NativeXmlPublicationFilter::handleElement()` refuses the empty
`section_ref` (note f). The change: `pkp/ojs#6229` and `pkp/ops#1576`,
for `pkp/pkp-lib#13144` (on 3.5 `pkp/ojs#6228`, `pkp/ops#1575`); before
it, the same null made `getLocalizedAbbrev(): string` throw a
`TypeError` in the export. Live-probed 2026-12-16, OJS `2fa13d285b` and
OPS `f25ed30cfb`, two runs each on scratch journals and servers (kept
script `shared/playwright/checks/U63/S13144/s13144.js`; the PR review's
`ojs.js` and `ops-native.js` S2 agreed): the section window showed "0"
in "Abbreviation"; its article's (preprint's) export listed Rule 16b's
line naming "Zero Notes" and wrote `section_ref=""`; that file was
refused with "Nothing was imported because the article "…" does not
have a section." (OPS "the preprint"). Walked the same day by the
issue report's script
(`shared/playwright/checks/sync/ojs-6229/zero-abbrev-walk.js`,
`MODE=article`), OJS and OPS `main` and `stable-3_5_0`, PKP's default
test dataset, its section "Articles" ("Preprints") given the
abbreviation "0": the same lines, naming that section, and no request
answered 400 or more.
Issue report: [pkp-e2e#1257](https://github.com/pkp/e2e/issues/1257) ([docs/issues/2026-12-16-ojs-6229.md](../../../../docs/issues/2026-12-16-ojs-6229.md)).

<a id="fn-f-a30"></a>
**f-a30** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OJS, OMP and OPS (K1, parts `norole`, `roles`), as `admin` without a role
in the scratch context: the submissions list's `GET /api/v1/submissions`
answered 401, which the window "Error" reports. The DOAJ tool: K5, part
`created`.

<a id="fn-f-a31"></a>
**f-a31** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs: the
Native XML Plugin's export tabs on three apps (K3, part `export`), the
Users XML Plugin on OJS and OMP (K4, part `box`). What lies on top of the
earlier tab's "Close", at its left, middle and right, is the next tab's
link; a mouse press there opened the next tab and sent its request
again. On the Users XML Plugin, Enter and Space on a focused "Close",
on the only tab too, closed nothing. The cause was not traced.

<a id="fn-f-a32"></a>
**f-a32** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
three apps (K2, part `box`): "First good file" up, then a file over 2 MB
by "Change File"; "Import" imported "First good file". The refused file
is never sent (note f-a25), so the form's `temporaryFileId` still holds
the first one's.

<a id="fn-f-a33"></a>
**f-a33** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OJS and OMP (K2, part `more`): after "Accept and Skip Review" with the
file left ticked, the exported file was imported while the original file
was there, and refused whole once it was gone, as on any other
installation. Issue report:
[pkp-e2e#1206](https://github.com/pkp/e2e/issues/1206)
([docs/issues/pkp-lib-12276-native-import-fails-on-promoted-files.md](../../../../docs/issues/pkp-lib-12276-native-import-fails-on-promoted-files.md)).

<a id="fn-f-a34"></a>
**f-a34** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
three apps (K2, part `more`): `GET …/NativeImportExportPlugin/import`
answered 500, and so did `/issue/view/{id}` (OJS), `/catalog` (OMP), `/`
and `/preprints` (OPS) afterwards. Script errors: "Cannot read
properties of undefined (reading 'fullTitle')" on the export list,
"(reading 'authorsStringShort')" on the Dashboard. The journal's home
page is the issue report's walk. Issue report:
[pkp-e2e#1241](https://github.com/pkp/e2e/issues/1241)
([docs/issues/pkp-lib-12729-native-import-breaks-public-pages.md](../../../../docs/issues/pkp-lib-12729-native-import-breaks-public-pages.md)).

<a id="fn-f-a35"></a>
**f-a35** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs: the
Native XML Plugin on three apps (K3, part `search`; K5, part `list`), the
PubMed tool on OJS (K1, part `publist`). With nothing ticked,
`GET …/NativeImportExportPlugin/exportSubmissions` and
`POST …/PubMedExportPlugin/exportSubmissions` answered 500. By the
requests sent, Enter presses the form's first button, which is the
export before the list has narrowed and "Clear search phrase" after.

<a id="fn-f-a36"></a>
**f-a36** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
three apps (K3, part `leave`): nine states of the list, each left by
another tab, by "View" and by "Tools". Only a searched list asked.

<a id="fn-f-a37"></a>
**f-a37** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
three apps (K3, part `carry`): the agency is in the file, and the copy's
"Supporting Agencies" is empty.
`NativeXmlPKPPublicationFilter::handleChildElement()` sets the values on
the publication as `agencies`, a name `PKP\publication\DAO` does not know
(it stores `supportingAgencies`), and the save that follows empties them.

<a id="fn-f-a38"></a>
**f-a38** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
three apps (K3, part `carry`): the category "Birds" on the source's
public page alone. `pkp-native.xsd` has no element for a category.

<a id="fn-f-a39"></a>
**f-a39** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
three apps (K3, part `cli`). Ids outside the context are dropped before
the export (note h).

<a id="fn-f-a40"></a>
**f-a40** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
three apps (K3, part `cli`). OJS alone defines the key, in its
`locale/en/manager.po`.

<a id="fn-f-a41"></a>
**f-a41** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
three apps (K3, part `carry`): the contributor's window on the source and
on the copy, and the exported file (notes z, q11).

<a id="fn-f-a42"></a>
**f-a42** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs, OJS
and OMP (K4, part `box`). The tab's content is loaded by its own
`…/UserImportExportPlugin/import?temporaryFileId=…` request, which runs
again whenever the tab is chosen, as the Native XML Plugin's does (note
f-a7).

<a id="fn-f-a43"></a>
**f-a43** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs, OJS
and OMP (K4, part `match`): a file with the English name first and one
with the French first, each new account's profile read on screen;
`UserXmlPKPUserFilter::parseUser()` takes `<affiliation>`'s first child
alone.

<a id="fn-f-ojs1"></a>
**f-ojs1** — `ExportPublishedSubmissionsListGridCellProvider::getCellActions()`
`issue`:
`AjaxModal(…BackIssueGridHandler/editIssue…, __('plugins.importexport.common.settings.DOIPluginSettings'))`.
Live-probed 2026-09-27: note q. The issue report's walk read the same on
3.5.
Issue report: [pkp-e2e#270](https://github.com/pkp/e2e/issues/270) ([docs/issues/U63-OJS1-doaj-issue-window-wrong-heading.md](../../../../docs/issues/U63-OJS1-doaj-issue-window-wrong-heading.md)).

<a id="fn-f-ojs3"></a>
**f-ojs3** — Note n (`??` keeps a saved empty string). Live-probed
2026-09-27: the file text on the export page read
`<JournalTitle></JournalTitle>` after the box was saved empty (the box
empty after a reload).
Fixed by pkp/ojs#5896 (`??` to `?:` in `createJournalNode()`, with
unit tests of the filter and the settings form): walked 2026-10-06 at
its head on `stable-3_5_0`, before its merge, on the default dataset:
the box cleared after "J Pub Knowl" and the box saved as it opens each
gave `<JournalTitle>Journal of Public Knowledge</JournalTitle>`, the
abbreviation still `J Pub Knowl`.
Issue report: pkp-e2e#273, closed at the merge (the report and its walk deleted; git keeps them).

<a id="fn-f-ojs5"></a>
**f-ojs5** — Note p. Live-probed 2026-09-27 on both Settings tabs, and
2027-01-02 on `stable-3_5_0`, two runs: the same, and the browser's
question on leaving the page is off after "Cancel" too. Issue report:
[pkp-e2e#275](https://github.com/pkp/e2e/issues/275)
([docs/issues/U63-OJS5-pubmed-doaj-settings-cancel-does-nothing.md](../../../../docs/issues/U63-OJS5-pubmed-doaj-settings-cancel-does-nothing.md)).

<a id="fn-f-ojs6"></a>
**f-ojs6** — Note q. Live-probed 2026-09-27 on the test installs,
whose databases are PostgreSQL; a MySQL install was not tried.
Live-probed again 2026-10-01, OJS main on PostgreSQL 18.6, two runs:
"Article Title" "Okapi" listed "Lovelace; Okapi forest census",
"okapi" and "OKAPI" answered "No Items"; "Authors" "Lovelace" listed
both articles, "lovelace" "No Items". MySQL not checked: no MySQL
install on the test machines. On stable-3_5_0 (walked 2026-10-01, the
default test dataset), the "Authors" box matches only the whole "Given
Family" name, in its stored case ("Alan Mwandenga" lists the article,
"alan mwandenga" answers "No Items"): the author `LIKE` has no `%`
wildcards (note q).
Issue report: [pkp-e2e#276](https://github.com/pkp/e2e/issues/276) ([docs/issues/U63-OJS6-doaj-search-matches-letter-case.md](../../../../docs/issues/U63-OJS6-doaj-search-matches-letter-case.md)).

<a id="fn-f-ojs8"></a>
**f-ojs8** — Notes r, u: `depositXML()` posts the article's JSON
(`exportJSON()`), while the box rules the XML of `exportXML()`; no
validation runs on the "Register" path. Live-probed 2027-01-02 on
`stable-3_5_0`, two runs: an article that "Export" refuses was sent and
reads "Registered" (notes q5, q6).

<a id="fn-f-ojs10"></a>
**f-ojs10** — Note i (`ExportableIssuesListGridHandler::loadData()`, no
order). Before ojs `88aaa6b49f` (pkp/pkp-lib#7129, 2021-08-30)
`loadData()` called `IssueDAO::getIssues()`,
`… ORDER BY current DESC, date_published DESC` (read in
`IssueDAO.inc.php` at the parent commit). Live-probed 2026-10-01, OJS
main, Journal Manager, a scratch journal of 30 issues (every third
unpublished, volumes and years mixed), two runs: "Export Issues" on the
Native XML and the PubMed tools read "1 - 25 of 30 items" with page
links and "Items per page" 10/25/50/75/100; three loads of each tool,
both pages: every issue once, none repeated, none missing, the same
order on both tools. Run 2 listed them in the order they were created
("Vol. 8 No. 2 (2006)", "Vol. 15 No. 3 (2017)", "Vol. 22 No. 1 (1998)"
…); run 1 in neither creation nor any column's order ("Vol. 21 No. 3
(2005)", "Vol. 28 No. 1 (2016)", "Vol. 5 No. 2 (1997)" …). OJS
stable-3_5_0, two runs: the same, `loadData()` identical there.
Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K3, part `issues`):
30 issues, in one run in the order they were created, in the other
starting at the fifth; three issues in turn given a title and saved
stayed where they were. Issue report:
[pkp-e2e#271](https://github.com/pkp/e2e/issues/271)
([docs/issues/U63-OJS10-export-issues-list-no-order.md](../../../../docs/issues/U63-OJS10-export-issues-list-no-order.md)).

<a id="fn-f-ojs12"></a>
**f-ojs12** — Notes t, u: nothing in the DOAJ plugin follows an
unpublishing, `getExportActions()` offers `deposit`, `export` and
`markRegistered` (note r), and the plugin has no removal request and
stores no DOAJ id. Live-probed 2026-10-09 on OJS `stable-3_5_0`, two
runs, the drive of note t: under the list "Register", "Export" and "Mark
registered" and nothing else, a row linking only its title and its
issue; the "Marked registered" article, unpublished, kept its stored
status.

<a id="fn-f-ojs13"></a>
**f-ojs13** — `PubMedExportPlugin::executeCLI()` looks the issue up with
`Repo::issue()->getByBestId()` and hands `[$issue]`, the `Issue` object,
to `exportIssues(array $issueIds, …)`, whose
`Repo::section()->getByIssueId(int $issueId)` refuses it; the
`catch (Exception $e)` around the call does not catch a `TypeError`.
Live-probed 2026-12-14, OJS `main` (`a3434179fb`, lib/pkp `8b5643375d`),
PHP 8.3, PostgreSQL, two runs on a scratch journal (kept script
`shared/playwright/checks/U63/I1/i1.js`): `issue {id}` for the published
issue (two articles) and for the unpublished one (one scheduled
article), before and after an "NLM Title Abbreviation" was saved, and
with every outside address cut off, each exited 255 with "PHP Fatal
error: Uncaught TypeError: APP\section\Repository::getByIssueId():
Argument #1 ($issueId) must be of type int, APP\issue\Issue given" and
its stack trace on the error output, nothing on the standard output, and
no file; `publicknowledge issue 1` the same. An unknown issue number
printed "ERROR:" and "No issue matched the specified issue ID "999999"."
(exit 0, no file). `articles {id} {id}` wrote a valid file of the two
published articles and printed nothing; `articles` with no number
printed "Validation errors:", "Element ArticleSet content does not
follow the DTD, expecting (Article)+, got", "Invalid XML:", the
`<ArticleSet/>` text and "Could not convert selected objects." (exit 0,
no file); with no `articles` or `issue`, the usage ("Usage:", then the
`articles` and `issue` lines). The same journal's "Export Issues" on the
tool's page downloaded the published issue's file with both articles.
Walked again 2026-12-24 for the issue report on `main` and
`stable-3_5_0`: the same; the `articles` form's file is the page's, byte
for byte. Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K1, part
`pubcli`): the same, 255 too for `issue` with no number; a journal path
that does not exist printed "ERROR:", the raw key and the usage, since
no locale file holds `plugins.importexport.pubmed.error.unknownJournal`.
Issue report: [pkp-e2e#1302](https://github.com/pkp/e2e/issues/1302)
([docs/issues/U63-OJS13-command-line-pubmed-issue-export-fails.md](../../../../docs/issues/U63-OJS13-command-line-pubmed-issue-export-fails.md)).

<a id="fn-f-ojs14"></a>
**f-ojs14** — `ImportExportPlugin::displayXMLValidationErrors()` (lib/pkp)
prints the "Validation errors:" page and then throws
`Exception(__('plugins.importexport.common.error.validation'))`
("Could not convert selected objects."), which
`PubMedExportPlugin::display()` does not catch on the screens (on the
command line `executeCLI()` catches it and prints its message, Rule
32a). Live-probed 2026-12-14, OJS `main` (`a3434179fb`), two runs on a
scratch journal (kept script `shared/playwright/checks/U63/I1/i1.js`):
"Export Articles" with nothing ticked and with the scheduled article
of an unpublished issue ticked, and "Export Issues" with nothing
ticked and with that unpublished issue ticked: each
`POST …/PubMedExportPlugin/exportSubmissions` or `…/exportIssues` answered
500 with the "Validation errors:" page, and the server log gained
"PHP Fatal error: Uncaught Exception: Could not convert selected
objects." each time, the same four in each run. The command line's
`articles` with nothing to export also wrote "Exception: Filter output
validation failed, expected "dtd", but found "object"" with a stack
trace to the error output. The DOAJ tool's validated "Export" refuses
through the same method, but its page answers 200 (note r). Live-probed
2027-01-02 on `stable-3_5_0`, two runs (K1, parts `pubissn`, `pubissue`):
500 as well for a journal with no ISSN and for an article in no issue.

<a id="fn-f-ojs15"></a>
**f-ojs15** — `NativeXmlIssueFilter::parseSection()` (note i) tests
`getLocalizedData('abbrev') === null`, which a stored "0" meets (note
f-a29). The change: `pkp/ojs#6229`, for `pkp/pkp-lib#13144` (on 3.5
`pkp/ojs#6228`); `pkp/ops#1576` brought the same change to OPS, which
has no issues. Before it `parseSection()` had no such check and created
the section, which the file's articles then found by
`section_ref="0"`. Live-probed 2026-12-16, OJS `2fa13d285b`, two runs
on scratch journals (kept script
`shared/playwright/checks/U63/S13144/s13144.js`; the PR review's
`issue-import.js` I2 agreed): an issue file whose new section "Zero
Notes" is abbreviated "0" was refused with "Nothing was imported because
the section "Zero Notes …" in the issue "Vol. 92 No. 1 (2026)" does not
have both a title and an abbreviation.", and no issue or section was
created. Walked the same day by the issue report's script
(`shared/playwright/checks/sync/ojs-6229/zero-abbrev-walk.js`), PKP's
default test dataset: `MODE=issue` on OJS `main` and `stable-3_5_0`,
the same refusal; `MODE=way` on `main`, with the section "Zero Notes
u63rr" created first, abbreviated "0", the same file imported with no
second section added: that file named the section for its article, as the
plugin's own export does not. Live-probed 2027-01-02 on `stable-3_5_0`,
two runs (K2, part `zero`): with the section "0" made first, the exported
issue file was refused with "… does not have a section."; with
`section_ref="0"` typed into the same file, it was imported.
Issue report: [pkp-e2e#1257](https://github.com/pkp/e2e/issues/1257) ([docs/issues/2026-12-16-ojs-6229.md](../../../../docs/issues/2026-12-16-ojs-6229.md)).

<a id="fn-f-ojs16"></a>
**f-ojs16** — Live-probed 2026-12-31 (Rule 20; kept script
`shared/playwright/checks/U63/I1231/k3.js`), OJS, two runs on scratch
journals: "Essays" with the words "Zymurgy Digest" and "Plain" with an
empty box, one published article each. Neither the "Export Issues" nor
the "Export Articles" file held the words; the issue file's `<section>`
carried `abbrev`, `policy`, `title` and the tick boxes as attributes,
and no element for `identifyType`. Imported on "Import" into a second
journal ("The import completed successfully."), the file made both
sections with no `identifyType` stored, and the "Essays" window's box
was empty. The `oai_dc` record of the "Essays" article gave
"Zymurgy Digest" in the first journal and "Peer-reviewed Article" in
the second; the lines under "Errors occured:" named countries and
contributor roles alone.

<a id="fn-f-ojs17"></a>
**f-ojs17** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OJS (K1, part `roles`), as the Editor and as the Production Editor. The
form comes through `SettingsPluginGridHandler::manage()`, whose
`authorize()` adds `CanAccessSettingsPolicy`, which refuses a role
without the permission. The press's and the preprint server's tools have
no "Settings" tab.

<a id="fn-f-ojs18"></a>
**f-ojs18** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OJS (K2, part `more`): "Special Owls" in the source, "Vol. No. ()" under
"Future Issues" and on the article's page in the other journal.
`NativeXmlPublicationFilter::parseIssueIdentification()` sets
`setShowVolume(1)`, `setShowNumber(1)`, `setShowYear(1)` and
`setShowTitle(0)` on the issue it creates.

<a id="fn-f-ojs19"></a>
**f-ojs19** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OJS (K3, part `files`): `SubmissionFileNativeXmlFilter` adds
`plugins.importexport.native.error.submissionFileInvalidFileStage`.

<a id="fn-f-ojs20"></a>
**f-ojs20** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OJS (K2, part `more`): the same file with the attribute was imported.
`NativeXmlIssueFilter` hands the missing attribute's empty string to
`Section::setAbstractWordCount(int $wordCount)`. Issue report:
[pkp-e2e#1265](https://github.com/pkp/e2e/issues/1265)
([docs/issues/pkp-lib-14058-issue-import-section-without-word-count-fails.md](../../../../docs/issues/pkp-lib-14058-issue-import-section-without-word-count-fails.md)).

<a id="fn-f-ojs21"></a>
**f-ojs21** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OJS (K1, parts `pubissn`, `pubissue`): a submission in no issue ticked
alone, and "Select All" with one such submission listed;
`POST …/PubMedExportPlugin/exportSubmissions` answered 500 (note f-ojs14).
Issue report:
[pkp-e2e#1328](https://github.com/pkp/e2e/issues/1328)
([docs/issues/pkp-lib-10251-pubmed-export-unpublished-article-refused.md](../../../../docs/issues/pkp-lib-10251-pubmed-export-unpublished-article-refused.md)).

<a id="fn-f-omp1"></a>
**f-omp1** — Note v. Seen 2026-09-27 on OMP (Plugins management claim
check): the "Import/Export Plugins" row of the CSV tool has no link for
the managers where the other rows offer "Import/Export Data".
Live-probed 2026-09-27 (note td4):
`GET …/management/importexport/plugin/CSVImportExportPlugin` answered
500 with a blank page (the missing `templates/index.tpl`). Live-probed
2027-01-02 on `stable-3_5_0`, two runs: the same 500, which Chromium
draws as its own error page (note td4). Issue report:
[pkp-e2e#278](https://github.com/pkp/e2e/issues/278)
([docs/issues/U63-OMP1-command-line-tool-link-blank-page.md](../../../../docs/issues/U63-OMP1-command-line-tool-link-blank-page.md)).

<a id="fn-f-omp2"></a>
**f-omp2** — Note j (omp `1f666119c`, 2016-04-04, "optional ONIX
metadata in native export"). Live-probed 2026-09-27: note td12.
Live-probed 2027-01-02 on `stable-3_5_0`, two runs (K3, part `onix`): the
same, each of the four details blank in turn; a Press Editor with "Permit
changes to Settings" unticked followed "Press Settings" to the
access-denied page.

<a id="fn-f-omp3"></a>
**f-omp3** — OMP `NativeXmlPublicationFilter`: a series path the press
lacks adds the warning `plugins.importexport.native.error.unknownSeries`
and then `Repo::section()->add()` with the file's series data.
Live-probed 2026-09-27: a monograph naming series "zzz" was imported
with "Warnings encountered:" "Publication Unknown series zzz", and
Settings › Press › "Series" gained "Zed Series".

<a id="fn-f-omp5"></a>
**f-omp5** — OMP's export writes a `<sequence>` element inside each
book's `<series>` block (`omp/plugins/importexport/native/filter/PublicationNativeXmlFilter.php`,
the series' own place among the press's series), and the import's
series reader, `NativeXmlPublicationFilter::parseSeries()`, does not
know it: its default branch adds the warning
`plugins.importexport.common.error.unknownElement` ("Unknown element
{$param}"). Live-probed 2026-10-09, OMP main (`57a9235110`), the
default dataset as `rvaca`, one run, seven imports, each from a
freshly opened tool page (note f): the press's file of its 18 books,
six of them in a series, five times, each "Results" tab ending
"Warnings encountered:", "Publication" and six lines "Unknown element
sequence"; a file of ten books, two lines. Every book was imported,
and the copies kept their series (32 of the 100 copies, read in the
database). Each such import also wrote "PHP Warning: Undefined
property: stdClass::$section_id" to the server log
(`omp/classes/section/DAO.php`, `getByPath()`), with nothing seen on
screen. OJS and OPS have no series. Kept script: `shared/playwright/checks/U63/I09/native.js`.
Issue report: [pkp-e2e#1032](https://github.com/pkp/e2e/issues/1032) ([docs/issues/U63-OMP5-native-import-series-unknown-element-sequence.md](../../../../docs/issues/U63-OMP5-native-import-series-unknown-element-sequence.md)).

<a id="fn-f-omp6"></a>
**f-omp6** — Note y. The import's `NativeXmlPublicationFilter::parsePublicationFormat()`
(`omp/plugins/importexport/native/filter/NativeXmlPublicationFilter.php:113`,
3.5 `:110`) and `NativeXmlPublicationFormatFilter::_processProductNode()`
(`:145`) build `new Onix30ExportDeployment($request->getContext(), $request->getUser())`,
and the export's `PublicationFormatNativeXmlFilter.php:63` (main and
3.5) does the same for each format's ONIX product, only when the
press's contact name and email and its `publisher`, `location`,
`codeType` and `codeValue` are all set. A command-line request has no
journal, so `getContext()` is null and the deployment's typed
`private Context $_context` (lib/pkp `PKPImportExportDeployment`)
refuses it; the filter's own deployment holds the press all along.
The plugin catches the error and prints it as one of its problem lines.
`stable-3_4_0` OMP has the same two import calls
(`NativeXmlPublicationFilter.php:118`, `NativeXmlPublicationFormatFilter.php:144`),
the export's at `PublicationFormatNativeXmlFilter.php:63` and the same
typed property (code read); 3.3's property is untyped, so this error
cannot occur there, and what 3.3 does instead was not read.
Live-probed 2026-10-19, OMP `main` (lib/pkp `042726ebf6`) and
`stable-3_5_0` (lib/pkp `092ec34b0f`), PKP's default dataset, two runs
per line after a fresh reset each, as `admin` on the command line and
`rvaca` on the screens, monograph 5 ("Bomb Canada and Other Unkind
Remarks in the American Media", published, one format "PDF"). With
the press's ONIX details blank (the dataset's state): the export
"The export completed successfully.", the file with one
`<publication_format>`; that file imported from the command line:
"The process failed. Check below for errors/warnings.", "Errors
occured:", "1.Generic Items", "- Cannot assign null to property
PKP\plugins\importexport\PKPImportExportDeployment::$_context of type
PKP\context\Context", exit status 0, no submission added; the same
file without its `<publication_format>`: "The import completed
successfully. The following items were imported:", "Submission",
`-"20" - "Bomb Canada …"`, a published copy with no format; the
unchanged file on the "Import" tab: "Results", "The import completed
successfully. The following items were imported: Submission "21" -
"Bomb Canada …"", the copy with its format, its catalog page opening
with the book's title. Then "Press Publisher Name", "Geographical
Location", "Publisher Code Type" "Proprietary (01)" and "Publisher
Code" saved on Settings › Press › "Masthead": the command-line export
"The process failed. Check below for errors/warnings.", "Warnings
encountered:", "1.Submission", "Errors occured:", "1.Generic Items"
and the same "Cannot assign null …" line, no file written, exit status
0; the "Export" tab's export of the same book "The export completed
successfully.", its file's format carrying an ONIX `<Product>`; that
file imported from the command line failed the same way, and on the
"Import" tab succeeded, the copy with its format. Upstream:
pkp/pkp-lib#12956 (open, reported on 3.4) names the import and the
same two lines; the export half has no upstream issue found. Kept
script: `shared/playwright/checks/U63/H19/h19.js`.
Issue report: [pkp-e2e#1033](https://github.com/pkp/e2e/issues/1033) ([docs/issues/U63-OMP6-command-line-native-import-export-formats-fail.md](../../../../docs/issues/U63-OMP6-command-line-native-import-export-formats-fail.md)).

<a id="fn-f-omp8"></a>
**f-omp8** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OMP (K1, part `csv`): signed out, the "Catalog" listed the new books and
a press on a title answered 404 at `/catalog/book/{id}`; signed in as
the Press Manager, the same address showed the preview. The tool sets
the submission `STATUS_PUBLISHED` and leaves its version unpublished
(note v). The RSS 2.0 feed's failure is the issue report's walk of 3.5.
Issue report:
[pkp-e2e#1331](https://github.com/pkp/e2e/issues/1331)
([docs/issues/pkp-lib-10116-csv-import-books-stay-unpublished.md](../../../../docs/issues/pkp-lib-10116-csv-import-books-stay-unpublished.md)).

<a id="fn-f-omp9"></a>
**f-omp9** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OMP (K1, part `csv`): "José Núñez" and "Mary-Jane O'Neil" skipped, a
third author kept. `CSVImportExportPlugin` matches each author against
`/^(\w+)([\w\s]+)?(<([^>]+)>)?$/`, without the modifier for letters
outside ASCII.

<a id="fn-f-omp10"></a>
**f-omp10** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OMP (K1, part `csv`): "PHP Fatal error: Uncaught Exception: Unable to
copy …" from `PKPFileService::add()`, exit 255; the book listed under
"Published", its format with no file.

<a id="fn-f-omp11"></a>
**f-omp11** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OMP (K1, part `csv`): the usage from a run with no arguments; the tool
takes its first argument as the file's name.

<a id="fn-f-ops1"></a>
**f-ops1** — Live-probed 2027-01-02 on `stable-3_5_0` alone, two runs,
OPS, with OJS as the control (K3, part `list`): six preprints in three
sections, six listed under each, the request carrying `sectionIds`; on
OJS the same step listed each section's own. The list asks
`api/v1/submissions`, whose OPS controller
(`APP\API\v1\submissions\SubmissionController`) does not read
`sectionIds`, as OJS's does.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Tools page and its ops (Permissions and its reset: *Publication metadata*) | `{context}/management/tools`, `management/importexport`, `management/permissions` → `PKPToolsHandler` | ROUTE-018 |
| Tools tab bar ("Import/Export", "Permissions") | `management/tools/index.tpl` | AFFM-161 |
| The "Import/Export" list | `management/tools/importexport.tpl` | AFFM-162 |
| A tool's page container | `ImportExportPage.vue` | VUE-019 |
| Native XML Plugin | `management/importexport/plugin/NativeImportExportPlugin` | PLUG-032 |
| Native "Import" tab | `…/uploadImportXML`, `…/importBounce`, `…/import` | AFFM-164 |
| Native export list, "Select All", "View", export | `…/exportSubmissionsBounce`, `…/exportSubmissions`, `…/downloadExportFile` | AFFM-165 |
| Native "Export Issues" {OJS} | `…/exportIssuesBounce`, `…/exportIssues`; grid `grid.issues.ExportableIssuesListGridHandler` | AFFM-166, GRID-071 |
| Users XML Plugin {OJS OMP} | `…/plugin/UserImportExportPlugin` (`importBounce`, `import`, `export`, `exportAllUsers`); grid `grid.users.exportableUsers.ExportableUsersGridHandler` | PLUG-035, AFFM-167, GRID-052 |
| PubMed XML Export Plugin {OJS} | `…/plugin/PubMedExportPlugin` (`exportSubmissions`, `exportIssues`); settings via `grid.settings.plugins.settingsPluginGridHandler` `manage`; command line `tools/importExport.php PubMedExportPlugin` (`executeCLI()`) | PLUG-034, AFFM-168 |
| DOAJ Export Plugin {OJS} | `…/plugin/DOAJExportPlugin` (`exportSubmissions`); settings via `grid.settings.plugins.settingsPluginGridHandler` `manage` | PLUG-012 |
| DOAJ Articles list {OJS} | `grid.submissions.ExportPublishedSubmissionsListGridHandler` | GRID-078 |

| DOAJ daily deposit {OJS} | `DOAJInfoSender` (scheduled) | JOB-061 |
| Unmounted DOI export grids (dead-code candidates, UNASSIGNED item 43) | `grid.pubIds.PubIdExport{Issues,Representations,Submissions}ListGridHandler` (OJS), `PubIdExport{Representations,Submissions}ListGridHandler` and `ExportPublishedSubmissionsListGridHandler` (OPS) | GRID-073, GRID-074, GRID-075, GRID-102, GRID-103, GRID-105 |
| Riders: the Permissions tab and reset (*Publication metadata*) | `management/tools/permissions.tpl`, `tools/resetPermissions` | ROUTE-018, AFFM-161 |

## Reference — code anchors

- Page handler: `lib/pkp/pages/management/PKPToolsHandler.php`,
  `ManagementHandler.php`; each app's `pages/management/index.php`.
- Templates: `lib/pkp/templates/management/tools/{index,importexport,permissions}.tpl`,
  `lib/pkp/templates/plugins/importexport/{resultsImport,resultsExport,innerResults}.tpl`,
  `lib/pkp/templates/controllers/grid/users/exportableUsers/userGridFilter.tpl`,
  `ojs/templates/controllers/grid/submissions/exportPublishedSubmissionsGridFilter.tpl`.
- Base classes: `lib/pkp/classes/plugins/ImportExportPlugin.php`,
  `lib/pkp/classes/plugins/importexport/PKPImportExportDeployment.php`,
  `ojs/classes/plugins/PubObjectsExportPlugin.php`.
- Native: `lib/pkp/plugins/importexport/native/` (plugin, deployment,
  filters), `{ojs,omp,ops}/plugins/importexport/native/`; the section's
  abbreviation as the filters read it: `{ojs,ops}/classes/section/Section.php`,
  `lib/pkp/classes/core/traits/LocalizedData.php`.
- Command line: `{ojs,omp,ops}/tools/importExport.php`,
  `lib/pkp/classes/cliTool/CommandLineTool.php` (`--user_name`).
- Users: `lib/pkp/plugins/importexport/users/` (plugin, filters),
  `{ojs,omp}/plugins/importexport/users/`.
- PubMed: `ojs/plugins/importexport/pubmed/`.
- DOAJ: `ojs/plugins/importexport/doaj/` (`DOAJExportPlugin`,
  `DOAJInfoSender`, `DOAJExportDeployment`,
  `classes/form/DOAJSettingsForm`, `filter/`),
  `ojs/classes/submission/DAO.php` (the list's query).
- OMP-only: `omp/plugins/importexport/csv/`, `omp/plugins/importexport/onix30/`.
- Grids: `lib/pkp/controllers/grid/users/exportableUsers/ExportableUsersGridHandler.php`,
  `ojs/controllers/grid/issues/ExportableIssuesListGridHandler.php`,
  `ojs/controllers/grid/submissions/ExportPublishedSubmissionsListGrid{Handler,CellProvider}.php`,

  `{ojs,ops}/controllers/grid/pubIds/*` (unmounted).
- ui-library: `src/components/Container/ImportExportPage.vue`,
  `src/components/ListPanel/submissions/SubmissionsListPanel.vue`;
  `{ojs,omp,ops}/classes/components/listPanels/SubmissionsListPanel.php`,
  `lib/pkp/classes/components/listPanels/PKPSubmissionsListPanel.php`.
