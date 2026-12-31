---
name: article-landing-page-and-reading
status: verified
---

# Article landing page & reading {OJS OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every published article has a public page of its own, its **landing
page**: the page a reader reaches from an issue's table of contents, the
home page, a category page, a search result, a link someone shared or
the article's address typed by hand. It shows what the article is (title,
contributors, abstract, keywords, dates and versions, references, how to
cite it) and lists the article's galleys, the files a reader opens: a PDF
opens in a reader page, a journal's HTML full text in a reader page of its
own, anything else downloads. This spec describes that
page, its addresses and versions, the galley readers, the "How to Cite"
block and its settings, the extra blocks a journal can switch on, and the
short summary of an article that the listing pages print. On a preprint
server the page is the preprint's page, and "Published" reads "Posted".
<sup>a</sup>

Several blocks on the page are described by the feature that fills them:
the contributors and their biographies
([Contributors & affiliations](U41-contributors-and-affiliations.md)),
the "License" and "Data Availability Statement" blocks
([Publication metadata](U40-publication-metadata.md)) and a journal's
"URN" ([Identifiers](U44-identifiers.md)). A press's book page is a
separate feature, *Monograph landing page*. <sup>a</sup>

## Actors & permissions

The page is public: a **visitor** needs no account, and signing in, as a
Reader or in any other role, changes nothing in a published version's page
content. A journal that requires visitors to sign in ("Users must be
registered and log in to view the journal site."; "…to view the server
site." on a preprint server) or that the Site Administrator has not
enabled sends a signed-out visitor who opens an article's page or a
galley's address to the Login page; a signed-in Reader of the journal
reads it. Both settings are described in
[Journal identity & about pages](U07-journal-identity-and-about-pages.md)
(its Settings bullets 7 and 8). On a journal that sells subscriptions,
what a visitor may open is *Subscriptions & open access control*'s.
<sup>b</sup> <sup>q1</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Read a published version's page** (the current version, or an older one at its own address) | • anyone, signed in or not (Rules 1, 2) <sup>b</sup> <sup>q1</sup> |
| **Open an unpublished version's page** | Once the submission is in Copyediting or Production (a preprint always is), under the preview notice (Rule 4):<br>• the Journal Manager, the Site Administrator, and a Section Editor or a user in an assistant role (a Copyeditor) assigned to the submission, whose workflow then offers "Preview" ([Workflow screen & stage access](U24-workflow-screen-and-stage-access.md), Rule 6); on a preprint server an assigned Editorial Board Member only as Rule 4a says<br>• the Site Administrator is a Journal Manager in every journal they create; one left with Reader alone there gets the "404 Not Found" page<br>• the submission's Author, by typing the page's address; the Author's workflow offers no "Preview"<br>• a Section Editor, a Subscription Manager, or a Copyeditor, Layout Editor, Proofreader or other assistant role of the journal (on a preprint server an Editorial Board Member) not assigned to the submission, by typing the page's address<br>• a visitor, a Reader and a Reviewer get the "404 Not Found" page (Rule 3)<br>While the submission is in the Submission or Review stage {OJS}: everyone gets the "404 Not Found" page, the Journal Manager too <sup>b</sup> <sup>q3</sup> |
| **Open or download a galley** | • anyone who may read the page, on a journal whose content is open and on every preprint server (Rules 10, 11)<br>• on a journal with subscriptions, *Subscriptions & open access control* decides <sup>b</sup> |
| **Show the citation in another format; download a citation** | • anyone who may read the page, while the "Citation Style Language" plugin is on (Rule 15) <sup>h</sup> |
| **Configure "How to Cite" and the journal's extra blocks** (the plugins' "Settings" windows, the chart choice) | • whoever opens the Settings pages ([→ settings access](U07-journal-identity-and-about-pages.md#settings-access)), on Settings › Website › "Plugins" and "Appearance" (Rules 16, 17, 19, 20) <sup>i</sup> |

An application can send a user's API key (made on Profile › "API Key")
with its request, in the header `Authorization: Bearer {API key}`.
No screen of the app sends such a request.
A journal treats it as that user signed in. The key of the Journal Manager
or of the submission's Author opens an unpublished article's preview, its
galley and a new version's preview without signing in, and a Reader's key
gets the "404 Not Found" page on the same addresses, as the row "Open an
unpublished version's page" says for each of them signed in. A value that
is no valid key gets, on every one of these addresses, a published
article's page included, a page reading "The API token could not be
validated. This may indicate an error in the API token or that the API
token is no longer valid.". On a preprint server every request with the
header fails, whatever the key ⚠ [OPS10](#ops10). <sup>b</sup>
<sup>q17</sup>

## Fields & validation

<a id="page"></a>
**The landing page.** Two columns: the main column with the article's
text, and beside it a narrower column with the files and the details. A
part appears only when the version has something to put in it (Rule 6).
Top to bottom, the main column holds: <sup>c</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Breadcrumb** | — | Journal: "Home / Archives / {issue} / {section}", the issue left out on the preview of an article not assigned to one yet; preprint server: "Home / {section}" ("Home / Preprints" on the seeded server). "Home", "Archives" and the issue are links. <sup>c</sup> |
| **Notices** | — | The preview notice (Rule 4) or the older-version notice (Rule 5). |
| **Label line** {OPS} | — | Above the title: "Preprint / Version {number}" (Rule 9). <sup>g</sup> <sup>q5</sup> |
| **Title**, **subtitle** | — | The version's title as the page heading, its subtitle under it. <sup>c</sup> |
| **Contributors** | — | The contributor list described in [Contributors & affiliations](U41-contributors-and-affiliations.md), its Rule 14. |
| **"DOI:"** | — | The version's DOI as its full address ("https://doi.org/…"), a link. On an older version's page a journal still shows the current version's DOI, a preprint server that version's own (Rule 14). How a version gets one is *DOIs*'. <sup>c</sup> <sup>q18</sup> |
| **"Keywords:"** | — | The version's keywords in the interface language, or in the submission's own language when it has none there, joined by commas, as plain text, in the order they were typed. The label is a raw code on a preprint server's French or Spanish page [OPS7](#ops7). <sup>c</sup> <sup>q18</sup> |
| **"Abstract"** | — | The abstract, as formatted in the editor. <sup>c</sup> |
| **"Downloads"** | — | The chart of Rule 17, only when the theme is set to show one. |
| **"Author Biography"** / **"Author Biographies"** | — | Described in [Contributors & affiliations](U41-contributors-and-affiliations.md), its Rule 14. |
| **"References"** | — | Rule 18. |
| **Recommendations** {OJS} | — | Under the article, the lists of Rule 20 when their plugins are on. <sup>n</sup> <sup>q14</sup> |

The side column, top to bottom on a journal: <sup>c</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Cover image** | — | The version's cover image. On a journal, an article with no cover image of its own in an issue with a cover shows the issue's cover instead, as a link to the issue's page. <sup>c</sup> <sup>q6</sup> |
| **Galley links** | — | The main galleys (Rule 10). |
| **Additional files** | — | The galleys of supplementary components (Rule 10). |
| **"Published"** ("Posted") | — | The date line of Rule 7. |
| **"Versions"** | — | The list of Rule 8, once two versions are published. <sup>g</sup> <sup>q5</sup> |
| **"Data Availability Statement"** | — | Described in [Publication metadata](U40-publication-metadata.md), its Rule 15. |
| **"Issue"** {OJS} | — | The issue's name ("Vol. 1 No. 2 (2014)"), a link to the issue's page. <sup>c</sup> |
| **"Section"** {OJS} | — | The section's name, plain text. <sup>c</sup> |
| **"Categories"** | — | The version's categories, each a link to that category's page. A preprint server names a subcategory "{parent} > {subcategory}"; a journal prints the subcategory's own name. <sup>c</sup> <sup>q6</sup> |
| **"URN"** {OJS} | — | Described in [Identifiers](U44-identifiers.md), its Rule 21. |
| **"License"** | — | Described in [Publication metadata](U40-publication-metadata.md), its Rule 15. Left out, the copyright line with it, while the version has no "License URL" and the journal no license terms. <sup>c</sup> |
| **"How to Cite"** | — | Rule 15, after the "License", next to "Publication Facts" where a journal shows that box. On a preprint server it sits right after "Categories", above the statement. <sup>q6</sup> |
| **"Publication Facts"** {OJS} | — | The box of Rule 19, after the "License", next to "How to Cite". <sup>q6</sup> <sup>q13</sup> |

On a preprint server the side column runs: cover image, galley links,
additional files, "Posted", "Versions", "Categories", "How to Cite", "Data
Availability Statement", "License". <sup>c</sup> <sup>q6</sup>

**The PDF reader page.** Opened from a PDF galley (Rule 11). A bar across
the top holds a return arrow, the version's title and a "Download" button;
under it the PDF fills the page in a viewer with its own page, zoom,
search and print controls, a sidebar of page thumbnails, drawing and
highlighting tools ("Highlight", "Text", "Draw", "Add or edit images") and
a "Save" that downloads the file. The viewer's "Tools" menu (the "»" at
the right end of its toolbar) also offers "Open", which shows a PDF chosen
from the reader's own computer in the viewer, under the same bar, its
title and "Download" unchanged. A highlight is not kept: with one drawn
("Highlight", then a drag over a line of text), the return arrow makes the
browser ask whether to leave the page, and the reader opened again from
the article's page shows the PDF without it. On an older version's galley
an outdated-version notice sits between the bar and the viewer (Rule 12).
The browser tab reads "View of {title}", without the subtitle; on a French
page a journal's reads "Vue de {title}" and a preprint server's
"##article.pageTitle##" ⚠ [OPS8](#ops8). In a language written from right
to left the page still runs left to right (Rule 21b, [A19](#a19)).
<sup>d</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Return arrow** | — | An arrow with no visible text. A screen reader reads "Return to Issue Details" for a journal article in an issue ⚠ [OJS6](#ojs6), "Return to Article Details" on the preview of one not assigned to an issue yet, and "##article.return##" on a preprint server ⚠ [OPS5](#ops5). Opens the article's page. <sup>d</sup> <sup>q8</sup> |
| **Title** | — | The galley's version's title, without its subtitle, a link to the article's page. <sup>d</sup> |
| **"Download"** | — | Downloads the PDF under its file name, a space in the name saved as a plus sign ⚠ *[Submission files](U36-submission-files.md#a31)* A31. A screen reader reads "Download PDF". <sup>d</sup> |

**The HTML reader page** {OJS}. Opened from an HTML galley (Rule 11): the
same bar with the return arrow ("Return to Article Details") and the
title, no "Download", and the HTML full text filling the page under it.
The title is the current version's, even on an older version's galley, and
leaves the subtitle out. The browser tab reads "View of {title}:
{subtitle} | {journal}" ("Vue de …" on a French page), the current
version's too. A picture or style sheet the file names that was never
uploaded is missing from the page; its own address answers the "404 Not
Found" page. <sup>e</sup> <sup>q9</sup>

<a id="how-to-cite"></a>
**The "How to Cite" block.** Shown while the "Citation Style Language"
plugin is on (Settings bullet 4). <sup>h</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **"How to Cite"** | — | The heading, then the citation of the shown version in the journal's primary format (APA until a manager chooses another, Rule 16). <sup>h</sup> |
| **"More Citation Formats"** | — | A button that opens a list of the formats the journal offers: "ABNT", "ACM", "ACS", "AMA", "APA", "Chicago", "Harvard", "IEEE", "MLA", "Turabian", "Vancouver" on a new journal (Rule 15a). With none offered it opens nothing (Rule 16, [A9](#a9)). <sup>h</sup> |
| **"Download Citation"** | — | Under the formats, inside the same list, while at least one download format is on: "Endnote/Zotero/Mendeley (RIS)" and "BibTeX" on a new journal (Rule 15b). <sup>h</sup> |

**The "Citation Style Language" settings window.** Settings › Website ›
"Plugins" › "Installed Plugins", the "Citation Style Language" row's
"Settings" (the row offers it only while the plugin is on). <sup>i</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Primary Citation Format** | No | "Select which citation format you would like to display by default on your article landing page." One choice per format, as listed above. On a new journal none is chosen and the page uses APA. <sup>i</sup> <sup>q12</sup> |
| **Additional Citation Formats** | No | "Select which additional formats you'd like to offer your readers." A box per format, all ticked on a new journal. <sup>i</sup> |
| **Downloadable Formats** | No | "Select which downloadable formats you'd like to offer your readers. Downloadable formats are typically used for importing into third-party bibliography management software, like EndNote or Zotero." The two download formats, both ticked on a new journal. <sup>i</sup> |
| **Contributors** | No | "In some citation styles, contributors must be identified differently depending on their role. Please identify the appropriate roles." Two lists of boxes, one box in each for every contributor role of the journal: "Authors" ("Select the roles that should be identified as authors.") and "Translators" ("Select the roles that should be identified as translators."). On a new journal the boxes are "Author", ticked under "Authors", and "Translator", ticked under "Translators"; on a new preprint server "Author" alone, ticked under "Authors". While the window has never been saved, a contributor role a manager adds arrives ticked under "Authors"; once the window has been saved, even unchanged, a role added later arrives unticked in both lists. For an emptied list, see Rule 16. <sup>i</sup> <sup>q19</sup> |
| **Publisher Location** | No | Under 'Some citation formats request the geographic location of the publisher, such as "London, U.K.".' Any text; empty on a new journal. <sup>i</sup> |
| **OK** / **Cancel** | — | "OK" stores them all, closes the window and shows "Your changes have been saved."; "Cancel" stores nothing and asks nothing. The window's "Close" after a change asks "The data on this form has changed. Do you wish to continue without saving?", and leaving the page makes the browser ask whether to leave; nothing is stored either way. <sup>i</sup> <sup>q12</sup> |

**The "Publication Facts Label plugin" settings window** {OJS}. The plugin
row's "Settings". While the Funding plugin, which a journal installs on
its own, is missing or off, the window opens with the warning "Funding
Plugin Not Present": without it the panel's "External funding" reads "N/A"
(Rule 19a). Its "OK", "Cancel" and "Close" behave as the "Citation Style
Language" window's. When "OK" is refused over an index listing, a Scopus
or a Web of Science address, the window stays open with the message, but
its fields show the values saved before: whatever was just typed or ticked
is gone ⚠ [OJS7](#ojs7). <sup>k</sup> <sup>q15</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Society name or acronym**, **URL** | No | Under "Journal Information". The panel's "Society" row (Rules 19, 19a), the name linked to the address. An address that is not a web address is refused in the window with "Please enter a valid URL." under the box; nothing is saved, and the window keeps what was typed. <sup>k</sup> <sup>q15</sup> |
| **Start Date** | No | Under "Exclude by Date": articles submitted before it get no panel (Rule 19b, [OJS22](#ojs22)). A date picker (year-month-day); letters cannot be typed. An impossible date is not refused: "OK" shows "Your changes have been saved.", but "2026-99-99" leaves the date saved before, or none, and "2020-02-30" is stored as "2020-02-03" ⚠ [OJS8](#ojs8). <sup>k</sup> |
| **Directory of Open Access Journals**, **Google Scholar**, **Latindex**, **MEDLINE** | No | Under "Automated Listing of Indexes in the PFL". Each ticked index is listed under the panel's "Indexed in". The journal's listing in DOAJ, Latindex and MEDLINE is checked against the index on "OK"; a listing the check cannot confirm is refused, in a notice and not beside the box, with "The journal's indexing in {index} could not be verified. Ensure that your journal is indexed and the appropriate ISSN is configured in Journal Settings." <sup>k</sup> <sup>q15</sup> |
| **Scopus** and **Web of Science** "URL" | No | Under "Manual Listing of Indexes in the PFL", each with its steps; a saved address adds the index to the panel's "Indexed in". A Scopus address must have the form of a Scopus source page, a Web of Science address must start with the Master Journal List's address; otherwise "The Scopus URL you entered is not correct. Please read the instructions and try again." ("The Web of Science URL you entered is not correct. Please read the instructions and try again."). <sup>k</sup> <sup>q15</sup> |

<a id="summary"></a>
**The article summary.** How the listing pages show one article: an
issue's table of contents (*Issues*), a journal's "Current Issue" and a
preprint server's "Latest preprints" on the home page
([Appearance & theming](U10-appearance-and-theming.md), Rules 14 and 16),
a preprint server's "Archives" page (the main menu's "Archives") and
section pages (*Sections*), category pages (*Categories*) and search
results ([Search](U15-search.md), Rule 6). Top to bottom: <sup>j</sup>
<sup>q27</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Cover image** | — | The current version's cover image, a link to the article's page (Rule 22). <sup>j</sup> |
| **Title** | — | Title and subtitle, a link to the article's page. On the search page of the whole site {OJS} they read on one line, "{title}: {subtitle}", with the journal's name under it. <sup>j</sup> <sup>q27</sup> |
| **Authors** | — | The author line described in [Contributors & affiliations](U41-contributors-and-affiliations.md), its Rule 15, left out in an issue's table of contents when the section omits author names {OJS} (Settings bullet 10). <sup>j</sup> |
| **Pages** {OJS} | — | The version's pages, when set, at the far end of the author line on a screen 768 px wide or wider. In a right-to-left language they stay at the right, on top of the cover when there is one ⚠ [OJS17](#ojs17), and in Hebrew and Arabic a range typed with a hyphen reads backwards, left to right ⚠ [OJS18](#ojs18). <sup>j</sup> |
| **"DOI:"** {OPS} | — | Meant to show the preprint's DOI as a link; never shows ⚠ [OPS6](#ops6). <sup>j</sup> |
| **Keywords** {OPS} | — | The current version's keywords, one after another, in the order they were typed; in the preprint's own language when it has none in the visitor's. <sup>j</sup> <sup>q18</sup> |
| **Details line** {OPS} | — | "Downloads: {count} - Submitted {date} - Posted {date}", then " - Versions: {count}" once more than one version is posted. In Arabic, Hebrew and Persian it reads as codes (Rule 21a). <sup>j</sup> |
| **Date** {OJS} | — | The publication date, on search results only. <sup>j</sup> |
| **Galley links** | — | Each link reads as on the landing page (Rule 10a). Which of the current version's galleys show depends on the list (Rule 22): the main galleys on an issue's table of contents and the home page's "Current Issue" {OJS}; every galley on a preprint server's lists, the additional files and one with no file included [A4](#a4); none on search results and category pages. On a preprint server the links stand in one row that never wraps, so on a phone the last of many lie outside the window ⚠ [OPS11](#ops11). <sup>j</sup> <sup>q7</sup> |

## Rules & state

1. **The page's address.** The article's page lives at the journal's
   address followed by "article/view/" ("preprint/view/") and the
   article's number, or its **URL Path** once one is set on the version's
   "Issue" page (a preprint server's "Preprint entry" page;
   [Publish, schedule & versions](U49-publish-schedule-and-versions.md)).
   With a URL Path set, an address that uses the number forwards to the
   URL Path one, keeping any galley or version part that followed the
   number ⚠ [OPS2](#ops2). <sup>f</sup> <sup>q2</sup>
   - 1a. **When a URL Path counts.** On an article never published, a URL
     Path counts at once: the preview (Rule 4) is at the URL Path, and the
     number address forwards there. On a new version of a published
     article, it counts once that version is published. Until then the
     page stays at its earlier address, the number or the published
     version's own URL Path, and the new path already forwards to it. When
     a later version is published with another path, the earlier path
     forwards to the later one. The path is matched letter for letter:
     typed in capitals it answers the "404 Not Found" page. <sup>q2</sup>
2. **Which version the page shows.** The article's address shows the
   **current version**: of the published versions, the one with the
   highest number. Neither the dates nor the order of publishing matter:
   with version 2 dated before version 1, or version 1 unpublished and
   published again after version 2, it still shows version 2. Each older
   published version has an address of its own, reached from the
   "Versions" list (Rule 8): the article's address followed by "/version/"
   and an id the "Versions" link carries, not the version's number
   ("…/version/68" for version 1). The current version's own such address
   opens the same page as the article's address. A version address naming
   an id the article has no published version under (a mistyped one,
   another article's version, or letters alone) answers the "404 Not
   Found" page. <sup>f</sup> <sup>q2</sup>
3. **Nothing published, no page.** While an article has no published
   version (a scheduled article included), its address answers the "404
   Not Found" page to a visitor and a Reader. So does the own address
   of a version not yet published (a new version's "Preview" opens it,
   Rule 4) or no longer published (Rule 7b), and a number or URL Path
   matching no article of the journal. <sup>f</sup> <sup>q3</sup>
   <sup>g</sup>
4. **The preview.** An unpublished version's page opens for those Actors
   row 2 names, once the submission is in Copyediting or Production, under
   the notice "This is a preview and has not been published. View
   submission". It looks as it will once published, but has no "Published"
   ("Posted") line until a date is saved on the version ("Date Published"
   on a journal's "Issue" page, "Date Posted" on a preprint server's
   "Preprint entry" page). With a date saved, a "Versions" list shows too
   when at least two other versions are published; it lists those, not the
   previewed one. On a preprint server the label line reads as on a posted
   preprint ("Preprint / Version 2"), and previewing a new version while
   an earlier one is posted adds the older-version notice of Rule 5 under
   the preview notice ⚠ [OPS1](#ops1). <sup>f</sup> <sup>q3</sup>
   <sup>q20</sup>
   - 4a. **"View submission".** For those who may open the submission's
     workflow, "View submission" opens it where it always lands
     ([Workflow screen & stage access](U24-workflow-screen-and-stage-access.md),
     its Rule 11): <sup>q3</sup>
     - on the current stage, while nothing is scheduled or published;
     - on "Title & Abstract", for an article scheduled or published from
       Production, the preview of its new version included, and for a
       declined preprint;
     - on "Copyediting", for an article scheduled or published from there
       {OJS}.

     The others who may open the preview are refused ⚠ [A5](#a5):
     <sup>q3</sup>
     - the submission's Author, and on a journal a Subscription Manager,
       get the access-denied page ("The current role does not have access
       to this operation.");
     - a Section Editor, or a user in an assistant role (a Copyeditor; on a
       preprint server an Editorial Board Member), not assigned to the
       submission lands on the Dashboard under a window "Error" with the
       same sentence and "OK".

     On a preprint server an Editorial Board Member assigned to the
     submission is refused in the same way, unless the role's "Production"
     box is ticked on Settings › Users & Roles › "Roles"; on a new server
     it is not
     ([→ Workflow screen & stage access, OPS1](U24-workflow-screen-and-stage-access.md#ops1)).
     <sup>q3</sup>
5. **An older version's notice.** An older version's page opens with "This
   is an outdated version published on {date}. Read the most recent
   version.", the date being that version's own; "most recent version"
   opens the article's address. The page is headed with the older
   version's title, but the browser tab reads the current version's title
   ⚠ [A6](#a6). <sup>f</sup> <sup>q4</sup>
6. **Empty parts are left out.** No part of the landing page (Fields)
   appears unless the version has content for it: on the seeded journal
   (preprint server), an article with only a title, one contributor and
   an abstract shows the breadcrumb, title, contributor, "Abstract" and
   "Published", on a journal also "Issue" (with the issue's cover when
   that issue has one) and "Section", and no other heading.
   <sup>c</sup> <sup>q6</sup>
7. **The date line.** Under "Published" ("Posted"): the first
   version's page, its date; a later version's, "{first date} —
   Updated on {its own date}". The first date is the earliest of the
   article's versions, published or not (Rule 7b); while a version with
   no date of its own is prepared, it is the day the page is read
   (Rule 7a). <sup>g</sup> <sup>q21</sup>
   - 7a. **A version being prepared.** Creating it rewrites every
     published version's line, also with one version published, until it
     is published or a date is saved on it. A saved date later than the
     first version's brings the usual line back; an earlier one takes the
     first place (Rule 7). With versions of 2026-09-01 and 2026-09-24 and
     a third in preparation, a visit on 2026-10-05 reads "Published
     2026-10-05 — Updated on 2026-09-24" on the current page and
     "Published 2026-10-05 — Updated on 2026-09-01" on the first's, and a
     visit the next day "2026-10-06" in both
     ([→ Publish, schedule & versions, A6](U49-publish-schedule-and-versions.md#a6)).
     <sup>q21</sup>
   - 7b. **An unpublished first version.** The first version goes offline
     while a later one stays published by "Unpublish" ("Unpost") on that
     version, or on a journal by the issue's "Remove" when the later
     version is in another issue ([→ Issues, A18](U50-issues.md#a18)).
     With versions published 2024-03-01 and 2026-09-28, the page then
     reads "Published 2024-03-01 — Updated on 2026-09-28" ("Posted
     2024-03-01 — Updated on 2026-09-28"). Yet the page has no "Versions"
     list any more, one published version being left, and the first
     version's own address answers the "404 Not Found" page ⚠ [A12](#a12).
     <sup>g</sup> <sup>q21</sup>
8. **The "Versions" list.** It shows once two versions of the article
   are published; an article with one published version has no "Versions"
   heading. It lists every published version, the newest first, each as
   "{date} ({version number})": "2026-09-24 (2)", then "2026-09-01 (1)".
   The version shown is plain text; the current version links to the
   article's address and each older one to its own address (Rule 2). A
   version not yet published, or unpublished since, is not listed.
   <sup>g</sup> <sup>q5</sup>
9. **The label line** {OPS}. Above the title, "Preprint / Version
   {number}" names the shown version by its number: "Preprint / Version
   1" on a preprint posted once and on the older version's page of one
   posted twice, "Preprint / Version 2" on that one's current page.
   <sup>g</sup> <sup>q5</sup>
10. **The galley links.** The side column lists the shown version's
    galleys, in the order of the "Galleys" page once an order has been
    saved there with "Order" › "Save Order"; until then a galley has no
    place of its own ([→ Galleys, ordering](U46-galleys.md#order), its
    Rule 8d). The galleys come in two lists: first the **main galleys**,
    the remote galleys and those whose file is of a main component, one
    whose supplementary and dependent boxes are both unticked ("Article
    Text", "Preprint Text", or one the journal adds); then the
    **additional files**, those whose file is of a supplementary component
    ("Data Set", "Other" and the rest, Settings bullet 11). The two lists
    carry no visible heading; a screen reader reads "Downloads" and
    "Additional Files" (with a chart chosen, after the chart's own
    "Downloads" [A17](#a17)). Some galleys are not listed (Rule 10c).
    <sup>e</sup> <sup>q7</sup>
    - 10a. **The link text.** Each link reads the galley's label. When the
      galley's language is not the language the page is shown in, the
      language follows in brackets: "HTML (French (Canada))" on an English
      page, "PDF (anglais)" on a French one. <sup>e</sup>
    - 10b. **The link address.** The article's address followed by the
      galley's URL Path, or its number when it has none; on an older
      version's page, the version's own address followed by the same.
      <sup>e</sup>
    - 10c. **What is not listed.** A galley with neither a file nor a
      remote address is not listed. Nor is one whose file's component has
      since been made a dependent one (Settings › Workflow › Submission ›
      "Components", the component's "These are dependent files…" box) and
      is not a supplementary one. With both boxes ticked the galley stays
      under the additional files, as one of "Data Set" does, a component
      that is supplementary from the start. "Image", "HTML Stylesheet" and
      "Multimedia" are dependent components, and the galley upload offers
      none of them. <sup>e</sup> <sup>q7</sup>
11. **Opening a galley.** What a galley link does depends on the file:
    <sup>d</sup> <sup>e</sup> <sup>q8</sup>
    - a PDF opens the PDF reader page (Fields), while "PDF.JS PDF Viewer"
      is on (Settings bullet 1);
    - an HTML file {OJS} opens the HTML reader page (Fields), while "HTML
      Article Galley" is on (Settings bullet 2);
    - an XML file {OJS} opens the article laid out by the eLife Lens
      reader, while "eLife Lens Article Viewer" is on (Settings bullet 3).
      The reader fills the window, the text at the left, "Contents" and
      "Info" at the right, with no journal header, return arrow, link to
      the article's page or "Download"; the browser's Back leaves it, and
      the tab reads "{title} | {journal}". The page's own script fails as it
      loads, so formulas cannot be typeset ⚠ [OJS9](#ojs9);
    - any other file, or one whose reader is switched off, downloads under
      its file name, a space saved as a plus sign ("Reading notes one.txt"
      as "Reading+notes+one.txt"; Fields, "Download"), and the browser
      stays on the article's page. On a preprint server an HTML or XML
      galley always downloads [OPS4](#ops4);
    - a remote galley takes the browser to its remote address.
12. **The readers and older versions.** The return arrow and the title of
    a reader page open the article's address, whichever version the galley
    belongs to. An older version's PDF or HTML galley opens its reader
    under the notice "This is an outdated version published on {date}.
    Read the most recent version.", the date written like "2026-09-25" in
    the PDF reader and like "September 25, 2026" in the HTML reader {OJS}.
    Its XML galley {OJS} opens in the Lens reader with no notice
    ⚠ [OJS19](#ojs19). An older version's PDF reader shows that version's
    document, and its "Download" saves that version's file. <sup>d</sup>
    <sup>e</sup> <sup>q9</sup> <sup>[f-a2](#fn-f-a2)</sup>
    - 12a. **A new version's preview.** On the preview of a new,
      unpublished version (Rule 4), the version's "PDF", and on a journal
      its "HTML", open their readers under the same outdated notice,
      though that version is the next one ⚠ [A13](#a13). The date in the
      notice depends on whether the version has a date of its own, saved
      in its "Date Published" (a journal's "Issue" page) or its "Date
      Posted" (a preprint server's "Preprint entry" page): <sup>q9</sup>
      - without one, the PDF reader leaves the date blank ("This is an
        outdated version published on . Read the most recent version."),
        and the HTML reader {OJS} prints the day it is opened ("…published
        on October 4, 2026. …" that day);
      - with one, both readers print it: "…published on 2026-11-20. …" in
        the PDF reader, "…published on November 20, 2026. …" in the HTML
        reader {OJS}. <sup>q9</sup>
13. **Galley addresses.** On a journal, the number address of a galley
    that has a URL Path forwards to the article's address followed by
    that URL Path, dropping any version part. For a galley of the
    current version that is its own address. For an older version's
    galley, typed after the version's own address
    ("…/version/{id}/{galley number}"), the reader lands on the current
    version's galley with that URL Path, under no outdated-version
    notice, or on the article's page when the current version's galley
    has another URL Path ⚠ [OJS14](#ojs14). On a preprint server every
    number address of a galley that has a URL Path answers the "404 Not
    Found" page ⚠ [OPS3](#ops3), except after the number of a preprint that
    has a URL Path itself: there any galley address, a right one included,
    opens the preprint's page [OPS2](#ops2). <sup>f</sup> <sup>q10</sup>
    - 13a. **An older galley without the version part.** A galley address
      with no version part that names a galley of an older version only
      opens the article's page when it uses the galley's URL Path (one
      changed since) or the number of a galley that has none. The number
      of such a galley that has a URL Path answers the "404 Not Found"
      page. The number of a current version's galley with no URL Path,
      typed after an older version's address, opens the article's page too.
      <sup>q10</sup>
    - 13b. **No such galley.** A galley address that names no galley of
      the article answers the "404 Not Found" page. On a preprint server,
      typed after the number of a preprint that has a URL Path, it opens
      the preprint's page instead [OPS2](#ops2). <sup>q10</sup>
    - 13c. **A new version's galley by its number.** On a journal, the
      galley of a version not yet published, typed by its number after
      the version's own address, answers the "404 Not Found" page once
      the galley has a URL Path, even to those who may open the version's
      preview (Actors row 2), when the current version has no galley with
      that URL Path [OJS14](#ojs14). The preview page links the galley by
      its URL Path, and that link opens its reader (Rule 12a).
      <sup>q10</sup>
    - 13d. **The old supplementary-file address** {OJS}. The address OJS 2
      gave a supplementary file, the journal's address followed by
      "article/downloadSuppFile/", the article's number and the file's
      number, opens no file: it answers the "404 Not Found" page, with or
      without a number after the article's. Two cases fail instead: the
      address typed with nothing after the article's number, on an article
      that has a file and also a galley with no file of its own (a remote
      galley, or one saved without an upload); and any such address, with or
      without a number after it, on an article that has a URL Path. The app
      then fails on the server, and the browser shows an empty page
      ⚠ [OJS16](#ojs16). On a preprint server the old address answers
      the "404 Not Found" page. <sup>[f-ojs16](#fn-f-ojs16)</sup>
14. **Keywords, categories and DOI on an older version.** An older
    version's page shows that version's keywords and categories. On a
    preprint server its "DOI:" line shows that version's own DOI, and is
    left out when it has none; on a journal every version's page shows the
    current version's DOI. <sup>c</sup> <sup>q18</sup>
15. **"How to Cite".** The block (Fields) cites the shown version: its
    title and subtitle ("{title}: {subtitle}"), its contributors and the
    journal's name (on a preprint server the server's name, which "APA"
    prints as "In {server name}"). Where the format prints them it adds
    the journal's abbreviation ("ACS", "AMA", "IEEE" and "Vancouver"; on a
    preprint server "AMA" alone, the other three printing the server's
    name; the journal's acronym when no abbreviation is set), the issue
    and the pages {OJS}, the shown version's date, and the article's
    address, which "ABNT" ⚠ [A14](#a14), "ACM" and "ACS" leave out on a
    journal and "ACM" and "ACS" on a preprint server. When the article has
    a DOI, "ACS", "AMA", "APA", "Chicago", "Harvard", "IEEE" and "MLA",
    and on a journal "ACM", print the DOI where the address would stand;
    "Turabian" and "Vancouver" keep the address, as "ABNT" does on a
    preprint server. The journal's name and abbreviation are the current
    ones: a change on Settings › Journal › "Masthead" shows at once in the
    citation of every article, those published before it included
    ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
    its Rule 7a). An older version's page cites that version's title and
    date with the article's own address. On a later version published
    ("posted") on another day than the first, within one year too, "APA"
    adds "(Original work published {year})", "Chicago" puts the first
    version's year before its own ("(2024) 2026") and "MLA" puts it after
    the title; on the first version's day they add nothing. "ABNT" runs a
    preprint's title into the server's name and joins the month to the
    year ⚠ [A7](#a7). <sup>h</sup> <sup>q11</sup>
    - 15a. **Another format.** "More Citation Formats" opens and closes
      the list; choosing a format replaces the citation in place with that
      format's and closes the list, without leaving the page. A reload
      shows the primary format again.
      No screen shows it: a screen reader is told of the new citation once it has finished what it was reading.
      <sup>q26</sup>
    - 15b. **A download.** "Endnote/Zotero/Mendeley (RIS)" or "BibTeX"
      downloads the citation as a file named after the start of the
      version's title, without its subtitle: the first 60 characters of a
      title in plain English letters, fewer when it has accented or
      non-Latin ones, each space written "+", ending ".ris" or ".bib". A
      long title in Cyrillic gives a file named "ris" or "bibtex" instead
      ⚠ [A20](#a20). The RIS file's dates carry a stray "%" ⚠ [A8](#a8).
      <sup>q11</sup>
    - 15c. **On a preview.** On the page of an article or preprint not
      published yet, the other formats and the downloads work for the
      Journal Manager as they do on a published page. <sup>h</sup>
16. **The "How to Cite" settings.** After "OK" (Fields), every article's
    page follows at once: <sup>i</sup> <sup>q12</sup>
    - the chosen "Primary Citation Format" is the citation shown first;
    - "More Citation Formats" lists the ticked "Additional Citation
      Formats" alone; with none ticked the button stays and opens nothing
      ⚠ [A9](#a9);
    - "Download Citation" lists the ticked "Downloadable Formats" alone,
      disappearing with its heading when none is ticked;
    - under "Contributors", a contributor whose role is ticked under
      "Authors" is cited as an author, and one whose role is ticked under
      "Translators" as a translator in "APA", "Chicago", "Harvard", "MLA"
      and "Turabian". The other six formats leave a translator out, the RIS
      file lists them apart from the authors, and the "BibTeX" file names
      them as an editor ⚠ [A21](#a21). A role ticked in both lists counts
      as a translator's, and a contributor whose role is ticked in neither
      is left out of the citation; <sup>q19</sup>
    - emptying a list that has default boxes does not last: "OK" shows
      "Your changes have been saved.", but on reopening they are ticked
      again, roles a manager added included, and the citation is unchanged.
      A preprint server's "Translators", which has no default box, stays
      empty; <sup>q19</sup>
    - a contributor role added after the window was first saved is ticked
      in neither list (Fields). A contributor with such a role shows on the
      article's page and is missing from every format and both files until a
      manager ticks the role; <sup>q19</sup>
    - "Publisher Location" prints in the citation of every article at
      once, those published before it was typed included, wherever a
      format prints a publisher's place: no on-screen format prints it
      for a journal article; for a preprint "ABNT", "ACS", "Chicago",
      "Harvard", "IEEE", "Turabian" and "Vancouver" do. The "BibTeX" file
      carries it on both, the RIS file does not.
17. **The "Downloads" chart.** While "Usage statistics display options"
    (Settings bullet 6) is on a chart, the main column carries a section
    headed "Downloads" ⚠ [A17](#a17) with a bar or a line chart of the
    article's downloads, one bar (or point) per month (Rule 17a). An
    article with no downloads yet shows an empty chart; the sentence
    "Download data is not yet available." never appears ⚠ [A3](#a3).
    <sup>l</sup>
    - 17a. **The months.** The chart always shows the last twelve months,
      the current month last, whenever the article was published. Each bar
      is labelled with its month alone ("Oct"). Pointing at a bar or a
      point shows the month and "All Downloads: {number}"; a month with no
      downloads has no bar to point at, while the line chart's point reads
      "All Downloads: 0". The months before the article was published have
      no bar and no point. Downloads older than twelve months are not
      shown, and no control beside the chart changes the period.
      <sup>l</sup> <sup>q23</sup>
    - 17b. **What it counts.** It counts the downloads the Statistics ›
      "Articles" chart ("Preprints" on a preprint server) counts with
      "Files" pressed: each download or reader opening of a main galley's
      file (Rule 10), a Word file's included
      ([Statistics — usage](U64-usage-statistics.md), its Rules 1 and 10).
      It counts only those made on or after the date of the earliest
      version that is published. Downloads made before that day, in an
      earlier month or earlier in the same month, are left out, so an
      article published today shows 0 for this month and nothing before
      it, whatever was downloaded before. Once the first of two versions
      is unpublished and the kept figures are renewed (Rule 17c), the
      downloads before the second version's date are gone from the chart.
      An article in a published issue but dated ahead {OJS} counts nothing
      until that day: its chart reads 0 in every month. The Statistics
      chart counts the downloads left out here, so for the same days its
      "Files" line can read more than this chart. On the same page, the
      table's "File Views" and "Total" leave a Word file out
      ⚠ [→ Statistics — usage A17](U64-usage-statistics.md#a17), so for
      the same days this chart can read more than "File Views".
      <sup>l</sup> <sup>q23</sup>
    - 17c. **When counted downloads appear.** A download reaches the chart
      only once the usage statistics have processed its day: the routine
      task "Usage statistics file loader task" does that once a day for
      each finished day, and a test install never runs it, so there a
      scenario seeds the figures instead
      ([Statistics — usage](U64-usage-statistics.md), its Rules 2 and 5).
      Even then the chart keeps the figures it read when any visitor first
      opened the page. Downloads the statistics count after that opening
      do not show, on a reload or in another browser, until a Site
      Administrator presses Administration › "Delete Data Caches"
      ([System administration](U61-system-administration.md), its
      Rule 10). Read from the code (no screen shows it), the kept figures also lapse a day after that first opening. <sup>l</sup>
<a id="references"></a>
18. **The "References" block.** A section headed "References" lists the
    shown version's references, one paragraph each, in list order, with
    each address beginning "http://", "https://" or "ftp://" turned into a
    link that opens in the same tab; "www.example.org/page" and
    "doi:10.1234/abc" stay text. It shows each reference's own text, and
    appears whenever the version has references, even after the journal
    switched the References setting off. A version with no references
    shows no "References" heading. A trailing "." or "," is left out of a
    link, but an address written inside parentheses takes the closing ")"
    into its link ⚠ [A10](#a10). How references are captured is described
    in [Citations & references](U42-citations-and-references.md).
    <sup>m</sup> <sup>q24</sup>
19. **The Publication Facts Label** {OJS}. While the "Publication Facts
    Label plugin" is on (Settings bullet 7), the side column carries,
    after the "License", a box "Publication Facts". Pressing it opens a
    panel under it, and pressing it again closes the panel. The panel sets
    this article beside other articles ("This article", "Other articles"):
    "Peer reviewers" and, under "Author statements", "Data availability",
    "External funding" and "Competing interests". Then it sets the journal
    beside other journals ("This journal", "Other journals"): "Articles
    accepted", and "Days to publication", which is this article's own
    number of days from submission to publication ⚠ [OJS20](#ojs20). Under
    them come "Indexed in", "Editorial team list" (its "list" leads to the
    journal's "Editorial Masthead" page), "Society" (Rule 19a) and
    "Publisher", the last left out while the journal has no publisher
    name. <sup>k</sup> <sup>q13</sup>
    - 19a. **What a row says.** "Peer reviewers" counts the reviewers who
      completed a review of the article. "Data availability" and
      "Competing interests" read "Yes" when the article has such a
      statement (for the second, when one of its contributors has); "No"
      when it has none though the journal has the data availability
      statement turned on, or requires competing interests; and "N/A"
      otherwise. "External funding" reads "N/A" without the Funding plugin
      (Fields). "Society" reads "N/A" until the plugin's settings are
      first saved; saved with the name empty, the row is left out
      ⚠ [OJS21](#ojs21). <sup>q13</sup> <sup>q15</sup>
    - 19b. **Articles without the panel.** An article in a section marked
      "Will not be peer-reviewed", and one submitted before the plugin's
      "Start Date", have no box; on an install that uses a PostgreSQL
      database, a "Start Date" takes the box off the later articles too
      ⚠ [OJS22](#ojs22). While no published article in the journal's
      peer-reviewed sections has had a reviewer assigned, no article's page
      has the box ⚠ [OJS23](#ojs23). The contributors' competing-interests
      statements show all the same: while the plugin is on, each
      contributor's statement stands under the name on every article's
      page. <sup>q13</sup> <sup>q15</sup>
    - 19c. **The other journals' figures.** The journal's server fetches
      them from PKP's own site when an article's page is opened, and keeps
      them. While it has none kept and cannot reach that site, no article's
      page of the journal has the box, and each opening tries again.
      Read from the code, the figures are kept for a day.
      <sup>q13</sup>
    - 19d. **Languages.** On a French (Canada) page, and on a page in any
      other language the plugin has no labels of its own for (62 of the
      80 languages OJS offers), the box does not show ⚠ [OJS3](#ojs3).
    - 19e. **What the panel's words open.** "Indexed in" lists the indexes
      saved in the plugin's settings as "DOAJ", "GS", "M", "L", "S" and
      "WS", each a link to the journal's entry there, or "—" with none.
      "Yes" leads to the statement on the page, and "N/A" to PKP's page on
      the label. The panel ends "To learn about these publication facts,
      click" with an icon that leads to PKP's page too. Links to other
      sites open a new tab. <sup>q13</sup> <sup>q15</sup>
20. **Recommendations** {OJS}. Two lists under the article. With both on,
    which one stands first differs from one installation to another.
    <sup>n</sup> <sup>q14</sup>
    - 20a. **"Most read articles by the same author(s)"**, while
      "Recommend Articles by Author" is on (Settings bullet 8): the
      journal's other published articles by a contributor of the same
      given and family name, the most read first, then those nobody has
      read yet. For a contributor with no family name ("Plato") it lists
      the articles of everyone with that given name ("Plato Smith") too
      ⚠ [OJS24](#ojs24). Each entry reads "{contributors}, {title},
      {journal}: {issue}", the title a link to the article and the issue a
      link to the issue's page. Past ten, page links under the list ("1 2
      > >>") lead to the rest. Pressing one opens the article's page again
      at its top, and puts "Similar Articles" back on its first page
      ⚠ [OJS25](#ojs25). With no such article there is no list.
    - 20b. **"Similar Articles"**, while "Recommend Similar Articles" is
      on (Settings bullet 9): the journal's other published articles that
      have one of the words of the article's keywords among their own
      keywords or in their title or abstract (in a title, also inside a
      longer word). Those sharing the most words come first; those sharing
      equally many stand in no fixed order. A number among the keywords
      also matches the article that has it as its number
      ⚠ [OJS26](#ojs26). Each entry reads as in Rule 20a, ten at a time,
      with "1-10 of 11" and "Next" and "Previous", which reload the page
      as the page links of Rule 20a do. Under them stands "You may also
      start an advanced similarity search for this article.", whose link
      opens the Search page with the article's keywords filled in. An
      article with no keywords, or no match, gets no list.
21. **The page in another language.** Every label on the page follows the
    interface language the visitor chose, except on a preprint server's
    French or Spanish page, whose keywords label reads
    "##preprint.subject##" where the English page reads "Keywords:"
    ⚠ [OPS7](#ops7), and in a language marked incomplete (Rule 21a). A
    French preprint's label line reads "Prépublication / Version 1". The
    article's own texts show in that language where the version has them.
    The contributor list is described in
    [Contributors & affiliations](U41-contributors-and-affiliations.md).
    <sup>c</sup> <sup>q5</sup>
    - 21a. **A language marked incomplete.** The site's list of languages
      (Administration › Site Settings › "Languages") marks a language
      with "*" and the line "Marked locales may be incomplete.". On a
      page in such a language, a label its translation lacks shows its
      raw key. On a Japanese page the breadcrumb's "/" reads
      "##navigation.breadcrumbSeparator##", each entry of "Versions"
      "##submission.versionIdentity##", and a preprint server's
      label line opens with "##common.publication##" for "Preprint" and
      its date line reads "##submissions.published##" for "Posted". A
      Spanish (Mexico) page shows more than a dozen such keys, among them
      "##submission.updatedOn##" in place of a later version's dates,
      "##submission.versions##" for "Versions", and
      "##submission.outdatedVersion##" in place of an older version's
      whole notice. A preprint server's lists in Arabic, Hebrew or Persian
      read "##publication.galley.downloads## - ##submission.dates##" for
      the details line, and the chart of a French (Canada) preprint page is
      headed "##plugins.themes.default.displayStats.downloads##" over
      months reading "undefined". <sup>q25</sup> <sup>q27</sup>
      <sup>q23</sup>
    - 21b. **A language written from right to left.** In Arabic or another
      such language, the article's page runs from right to left, its
      galley links lined up from the right
      ([Languages & locales](U57-languages-and-locales.md#what-follows),
      its Rule 21b). The PDF reader page and, on a journal, the HTML
      reader page do not: they keep the English layout. The return arrow
      sits at the left, the title starts at the left, the PDF reader's
      "تنزيل" ("Download") sits at the right, the PDF viewer's toolbar
      runs left to right, and an older version's notice ("هذه نسخة قديمة
      منشورة في …", "This is an outdated version published on …") stands
      in a box set left to right ⚠ [A19](#a19).
      <sup>[f-a19](#fn-f-a19)</sup>
22. **The article summary** (Fields). The title and cover open the
    article's address, except where the summary's text lies over the
    cover, on a screen 768 px wide or wider. A press there opens nothing
    ⚠ [OPS9](#ops9):
    - on a preprint server's lists, from just under the title to just under
      the "Downloads" line: about half of a square cover with a subtitle
      and keywords beside it; about a quarter, near the top, with neither;
      and all of a low, wide cover but the part beside the title;
    - on a journal's lists, the author line's own row, about an eighth of a
      square cover; on search results the date under it too, together
      nearly a quarter.

    On search results and category pages the summary leaves out the
    galleys. An issue's table of contents, the home page's "Current Issue"
    included, lists only the main galleys. On a preprint server's lists
    every galley of the current version is shown, the additional files
    among the others and one with no file included, whose link answers the
    "404 Not Found" page ⚠ [A4](#a4). <sup>j</sup> <sup>q7</sup>
    <sup>q27</sup>
23. **Peer reviews** {OJS}. The page carries none: neither a review's
    text nor a reviewer's name shows to anyone, whatever the review's
    type, "Open" included. <sup>p</sup> <sup>q28</sup>

A preprint server can also mark a preprint as published elsewhere, with a
notice above the title; that notice belongs to *Preprint relations*
{OPS}. <sup>a</sup>

## Side effects

- **Usage statistics.** Each opening of an article's page and each galley
  download or reader opening is recorded for the journal's usage
  statistics ([Statistics — usage](U64-usage-statistics.md)), which the
  preprint summary's "Downloads: {count}" reads once they are processed
  (never on a test install), and the "Downloads" chart once its kept
  figures are renewed too (Rule 17c). A preprint whose "PDF" was
  downloaded three times and its "Word" twice reads "Downloads: 5", as its
  chart and the Statistics › "Preprints" chart with "Files" pressed do,
  while that page's table reads "File Views" 3 (Rule 17b). The summary
  counts every galley, a "Data Set" too, and every day; the chart leaves
  out the additional files and the days before posting, so the summary can
  read more than the chart. <sup>l</sup> <sup>q23</sup>
- **No email, no notice.** Reading the page, opening a galley or
  downloading a citation sends no email and leaves no notice. <sup>b</sup>
- **The citation settings.** "OK" in the "Citation Style Language"
  settings window shows "Your changes have been saved." and changes every
  article's page of the journal at once (Rule 16). <sup>i</sup>

## Settings that modify behavior

1. **"PDF.JS PDF Viewer"** (Settings › Website › "Plugins" › "Installed
   Plugins", "Generic Plugins"). On for a new journal and preprint
   server: a PDF galley opens the PDF reader page (Rule 11). Off: it
   downloads. <sup>o</sup> <sup>q16</sup>
2. **{OJS} "HTML Article Galley"** (same list). On for a new journal: an
   HTML galley opens the HTML reader page. Off: it downloads (Rule 11). A
   preprint server has no such plugin. <sup>o</sup> <sup>q8</sup> <sup>q16</sup>
3. **{OJS} "eLife Lens Article Viewer"** (same list). On for a new
   journal: an article's XML galley opens in the Lens reader, while an
   issue's XML galley (a "Full Issue" link on the issue's page,
   [Issues](U50-issues.md), its Rule 26) downloads all the same
   ⚠ [OJS15](#ojs15). Off: both download (Rule 11). A preprint server has
   no such plugin. <sup>o</sup> <sup>q8</sup> <sup>q16</sup>
4. **"Citation Style Language"** (same list). Off for a new journal and
   preprint server: no "How to Cite" block. On: the block of Rule 15, and
   the plugin row's "Settings". Ticking the row shows "The plugin
   "Citation Style Language" has been enabled."; unticking asks "Are you
   sure you want to disable this plugin?" ("OK" / "Cancel"), then shows
   "The plugin "Citation Style Language" has been disabled.". The
   plugin's settings are kept while it is off: ticked again, the window
   and the block return as they were left. <sup>o</sup> <sup>i</sup>
   <sup>q16</sup>
5. **The "Citation Style Language" "Settings" window** (bullet 4's
   "Settings"). On a new journal: no primary format chosen (APA shown),
   every additional format and both download formats ticked, "Author"
   ticked under "Authors" and "Translator" under "Translators" (a
   preprint server has no such role), no publisher location. Each
   field's effect: Rule 16. <sup>i</sup> <sup>q19</sup>
6. **"Usage statistics display options"** (Settings › Website ›
   "Appearance" › "Theme",
   [Appearance & theming](U10-appearance-and-theming.md), its Rule 9). "Do
   not display submission usage statistics chart for reader." on a new
   journal: no chart. "Use bar type of the chart for usage statistics
   display." or "Use line type of the chart for usage statistics
   display.": the "Downloads" section of Rule 17. <sup>l</sup>
7. **{OJS} "Publication Facts Label plugin"** (same list as bullet 1). Off
   for a new journal: no box, and no competing-interests statement under a
   contributor's name. On: the statement on every article's page, the box
   on those Rule 19b leaves it on, and the plugin's "Settings" window
   (Fields). A section's "Will not be peer-reviewed" (Settings › Journal ›
   "Sections", *Sections*), unticked on the seeded sections and on a new
   journal's "Articles", keeps the box off its articles once ticked (Rule
   19b). <sup>o</sup> <sup>k</sup> <sup>q13</sup>
8. **{OJS} "Recommend Articles by Author"** (same list). Off for a new
   journal. On: the list of Rule 20a. <sup>o</sup> <sup>q14</sup>
9. **{OJS} "Recommend Similar Articles"** (same list). Off for a new
   journal. On: the list of Rule 20b. <sup>o</sup> <sup>q14</sup>
10. **{OJS} A section's "Omit author names for section items from issues'
    table of contents."** (Settings › Journal › "Sections", *Sections*).
    Unticked on the seeded sections and on a new section: the article
    summary carries the author line. Ticked: an issue's table of contents,
    and the home page's "Current Issue", list the section's articles
    without it; category pages and search results still show it (Fields,
    the article summary). A preprint server's section form has no such
    box. <sup>j</sup> <sup>q27</sup>
11. **A component's "These are supplementary files, such as data sets and
    research materials, and will be displayed separately from the main
    publication files."** (Settings › Workflow › Submission ›
    "Components", the component row's "Settings" › "Edit"). Ticked on a
    new journal and preprint server for "Research Instrument", "Research
    Materials", "Research Results", "Transcripts", "Data Analysis", "Data
    Set", "Source Texts", "Multimedia" and "Other"; a galley of such a
    component is listed under the additional files (Rule 10). "Multimedia"
    is also a dependent component, which the galley upload never offers.
    <sup>e</sup> <sup>q16</sup>
12. **Settings other features describe.** The journal's publishing mode,
    subscriptions and article access (*Subscriptions & open access
    control*), the DOI settings (*DOIs*), and the URN plugin
    ([Identifiers](U44-identifiers.md)) each add or gate a part of this
    page; their rules are there.

## Cross-feature interactions

- **[Contributors & affiliations](U41-contributors-and-affiliations.md)**:
  the contributor list, the author biographies (its Rule 14) and the
  summary's author line (its Rule 15).
- **[Publication metadata](U40-publication-metadata.md)**: the "License"
  and "Data Availability Statement" blocks (its Rule
  15); this spec shows the keywords and the abstract.
- **[Citations & references](U42-citations-and-references.md)**: captures
  the references the "References" block shows (Rule 18).
- **[Identifiers](U44-identifiers.md)**: a journal's "URN" block (its
  Rule 21).
- **[Galleys](U46-galleys.md)**: builds the galleys, their labels,
  languages, URL Paths and order; this spec shows them to readers
  (Rules 10 to 13).
- **[Publish, schedule & versions](U49-publish-schedule-and-versions.md)**:
  publishing, scheduling, "Create New Version", the version numbers, the
  "URL Path", "Cover Image" and "Date Published" fields of the "Issue"
  page (a preprint server's "Preprint entry" page),
  and "Unpublish" ("Unpost") (Rule 7b); its A6 is about this page
  (Rule 7a).
- **[Issues](U50-issues.md)**: the issue's table of contents that lists
  articles, and its "Remove", which can unpublish an article's first
  version (its A18; Rule 7b); its "Full Issue" links (its Rule 26),
  whose XML galley "eLife Lens Article Viewer" does not open
  (Settings bullet 3).
- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)**:
  the workflow header's "View" and "Preview", which open this page (its
  Rule 6).
- **[Search](U15-search.md)**, **[Appearance & theming](U10-appearance-and-theming.md)**:
  the search results and the home page lists that print the article
  summary; the theme's chart choice.
- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md)**:
  the journal name and abbreviation the citations print; a journal closed
  to signed-out visitors.
- [Monograph landing page](U69-monograph-landing-page.md): the press's counterpart.
- [DOIs](U45-dois.md): the DOIs the "DOI:" line shows.
- [Sections](U17-sections.md), [Categories](U16-categories.md): the section pages and
  category pages that list articles.
- [Subscriptions & open access control](U51-subscriptions.md): who may open a
  galley on a journal with subscriptions, and the journal's publishing
  mode.
- [Statistics — usage](U64-usage-statistics.md): the counts behind the chart and the
  preprint summary.
- [System administration](U61-system-administration.md): "Delete Data
  Caches", which renews the chart's kept figures (Rule 17c).
- [Plugins management](U62-plugins-management.md): the Plugins list where the plugins
  of Settings bullets 1 to 4 and 7 to 9 are switched.

## Canonical scenarios

Every scenario reads articles published for it. Scenarios 1 and 4, and
scenario 7's control, run on the seeded journal (preprint server),
scenario 4 with ready accounts; the others run on scratch journals
(preprint servers) with throwaway accounts. The accounts, passwords,
mail catcher's address and tooling recipe are in the footnote. <sup>s</sup>

1. **A published article's page**

   Given: a visitor, signed out, and two articles by the same author,
   published on the seeded journal (preprint server), on a journal in the
   issue "Vol. 1 No. 2 (2014)", which has no cover image, and in the
   section "Articles" (the section "Preprints" on a preprint server):
   "Tidal Patterns in Coastal Waters", with the subtitle "A field study",
   the keywords "tide" and "current", typed in that order, an abstract, a
   cover image, the category "Engineering" (a subcategory of "Applied
   Science"), the four references "Smith, J. (2020). Ridge data.
   https://example.org/ridge.", "Jones, K. (2021). Coastal survey.",
   "Lee, P. (2019). Kelp maps. ftp://files.example.org/kelp.csv" and
   "Ortiz, M. (2018). Shore notes. www.example.org/page and
   doi:10.1234/abc", and a galley "PDF" with no URL Path; and "Harbour
   Notes", with only a title, one contributor and an abstract.

   - **The main column**: open "Tidal Patterns in Coastal Waters" at
     {journal address}/article/view/{number} ("preprint/view/" on a
     preprint server; {number} is the article's number). The breadcrumb
     reads "Home / Archives / Vol. 1 No. 2 (2014) / Articles", with
     "Home", "Archives" and "Vol. 1 No. 2 (2014)" as links ("Home /
     Preprints" on a preprint server). On a preprint server a label line
     above the title reads "Preprint / Version 1". The page is headed
     "Tidal Patterns in Coastal Waters", with "A field study" under it;
     below the contributors come "Keywords: tide, current" as plain text
     and "Abstract" with the abstract (Fields, the landing page; Rules 6,
     9).
   - **"References"**: further down, a section headed "References" lists
     the four references as four paragraphs, in the order of the given.
     "https://example.org/ridge" is a link that opens in the same tab, and
     the final "." is not part of it. "ftp://files.example.org/kelp.csv"
     is a link too; "www.example.org/page" and "doi:10.1234/abc" are plain
     text (Rule 18).
   - **The side column**: top to bottom it shows the cover image, the
     galley link "PDF" and "Published" ("Posted" on a preprint server)
     over a date, with no "Versions" under it, the article having one
     version; on a journal then "Issue" with "Vol. 1 No. 2 (2014)" as a
     link and "Section" with "Articles" as plain text; then "Categories"
     with "Engineering" as a link ("Applied Science > Engineering" on a
     preprint server) (Fields, the side column; Rule 8).
   - **The links in the side column**: on a journal, press "Vol. 1 No. 2
     (2014)" under "Issue": the issue's page opens. Back on the article,
     press the category under "Categories": that category's page opens
     (Fields, the side column).
   - **The old supplementary-file address** {OJS}: back on the article,
     note the number the "PDF" link's address ends in (Rule 10b). Type
     {journal address}/article/downloadSuppFile/{number}/ followed by
     that number: the "404 Not Found" page. Type {journal
     address}/article/downloadSuppFile/{number}, with nothing after the
     article's number: the "404 Not Found" page again. The article has no
     URL Path, and its one galley, "PDF", has a file; on an article with a
     URL Path, or with a galley that has no file of its own, such an
     address fails instead ([OJS16](#ojs16)) (Rule 13d).
   - **An article with little in it**: open "Harbour Notes": the page
     shows the breadcrumb, the title, the contributor, "Abstract" and
     "Published" ("Posted"), on a journal also "Issue" and "Section", and
     no other heading (Rule 6).
   - **Control**: "Harbour Notes" shows no "Keywords:", no "References",
     no "Categories" and no cover image, all of which "Tidal Patterns in
     Coastal Waters" shows. On a journal neither page lists "Most read
     articles by the same author(s)" or "Similar Articles", as both
     plugins are off (Rule 6; Settings bullets 8, 9). <sup>s</sup>

2. **Opening each galley**

   Given: a visitor, signed out, on a scratch journal (preprint server)
   at its install settings but for a DOI prefix, "Citation Style Language"
   switched on and a component of its own, "Field Notes", with neither its
   supplementary nor its dependent box ticked; and two published articles.
   "Tidal Patterns", with the subtitle "A field study", carries a DOI and
   the galleys "PDF" (the file "article.pdf", with the URL Path "pdf"),
   "HTML" (the file "article.html", of the component "Field Notes"; it
   names a picture that was never uploaded), on a journal "XML" (the file
   "article.xml"), "Remote" (hosted at "https://example.org/paper") and
   "Data" (the file "notes.md", of the component "Data Set"), an order
   saved for them on the "Galleys" page as listed here, the files on a
   preprint server being "preprint.pdf", "preprint.html" and
   "not-an-image.txt". "Harbour Currents" has the URL Path
   "harbour-currents" and a galley "PDF" of its own, with no URL Path.

   - **The two lists**: open "Tidal Patterns" at {journal
     address}/article/view/{number} ("preprint/view/" on a preprint
     server): the side column lists "PDF", "HTML", on a journal "XML",
     and "Remote" in one list, in that order, then "Data" alone in a
     second list below it. Neither list has a visible heading; a screen
     reader reads "Downloads" over the first and "Additional Files" over
     the second. The "PDF" link's address is the article's address
     followed by "/pdf", the "HTML" link's the article's address followed
     by "/" and a number (Rules 10, 10b).
   - **The "DOI:" line**: on the same page, the main column shows
     "DOI:" followed by the article's DOI as its full address, beginning
     "https://doi.org/", as a link (Fields, the landing page).
   - **The citation of an article with a DOI**: under "How to Cite" the
     "APA" citation names "Tidal Patterns: A field study" and carries the
     article's DOI where its address would stand. Press "More Citation
     Formats" and choose "Vancouver": the citation carries the article's
     address (Rule 15).
   - **The PDF reader**: press "PDF": the PDF reader page opens. A bar
     across the top holds an arrow, the title "Tidal Patterns" and a
     "Download" button, which a screen reader reads "Download PDF"; under
     it the PDF fills the page in a viewer with its own page, zoom,
     search and print controls. The browser tab reads "View of Tidal
     Patterns", without the subtitle. Press "Download": "article.pdf"
     ("preprint.pdf") downloads. Press the title: the article's page
     opens. Go back and press the arrow: the article's page opens again
     (Fields, the PDF reader page; Rules 11, 12).
   - **The HTML galley**: on a journal, press "HTML": the HTML reader
     page opens, with the same bar holding the arrow, which a screen
     reader reads "Return to Article Details", and the title, no
     "Download", and the HTML full text under it, without the picture it
     names. The browser tab reads "View of Tidal Patterns: A field study |
     {journal name}". Press the arrow: the article's page opens. On a
     preprint server "HTML" downloads "preprint.html" and the browser
     stays on the preprint's page ([OPS4](#ops4)) (Fields, the HTML reader
     page; Rule 11).
   - **The XML galley** {OJS}: press "XML": the article of "article.xml"
     fills the window, laid out by the eLife Lens reader, its text at the
     left and "Contents" and "Info" at the right ([OJS9](#ojs9)). There is
     no journal header, return arrow, link to the article's page or
     "Download", and the browser tab reads "Tidal Patterns | {journal
     name}". Press the browser's Back: the article's page is back
     (Rule 11).
   - **A file with no reader**: press "Data": "notes.md"
     ("not-an-image.txt") downloads, and the browser stays on the
     article's page (Rule 11).
   - **The remote galley**: press "Remote": the browser goes to
     "https://example.org/paper" (Rule 11).
   - **No such galley**: type the article's address followed by
     "/nosuchgalley": the "404 Not Found" page (Rule 13b).
   - **An article's URL Path**: type {journal address}/article/view/{number}
     with "Harbour Currents"'s number ("preprint/view/" on a preprint
     server): the browser lands on {journal
     address}/article/view/harbour-currents, that article's page. Type the
     same address ending in "HARBOUR-CURRENTS": the "404 Not Found" page.
     On a journal, the "PDF" link's address on "Harbour Currents"'s page
     reads {journal address}/article/view/harbour-currents/ followed by a
     number; type {journal address}/article/view/{number}/ followed by
     that number: the browser lands on the "PDF" link's address, and the
     PDF reader page opens ([OPS2](#ops2)) (Rules 1, 1a).
   - **Control**: "Tidal Patterns", which has no URL Path, stays at its
     number address (Rule 1). <sup>s</sup>

3. **An older version beside the current one**

   Given: a visitor, signed out, on a scratch journal (preprint server)
   with "Citation Style Language" on, and an article published twice,
   both times today ({today} below): its first version, titled "Tidal
   Patterns", on a journal in the published issue "Vol. 1 No. 1
   (2026)", and its current version, titled "Tidal Patterns Revised";
   each version carries a galley "PDF" (the file "article.pdf";
   "preprint.pdf" on a preprint server), with no URL Path, a galley
   "Print" (the same file), with the URL Path "print", and, on a
   journal, a galley "HTML"; {print number} below is the number the
   tooling recipe returns for the first version's "Print".

   - **The current version's page**: open the article's address: the
     page is headed "Tidal Patterns Revised", and under "Published"
     ("Posted") reads "{today} — Updated on {today}". "Versions" lists
     two entries, the newest first: "{today} (2)" as plain text, then
     "{today} (1)" as a link. On a preprint server the label line above
     the title reads "Preprint / Version 2". The "APA" citation under "How
     to Cite" names "Tidal Patterns Revised" (Rules 7, 8, 9, 15).
   - **The older version's page**: press "{today} (1)": the address is the
     article's address followed by "/version/" and a number, and the page
     opens under "This is an outdated version published on {today}. Read
     the most recent version.", headed "Tidal Patterns". In "Versions"
     that entry is now plain text and "{today} (2)" a link. On a preprint
     server the label line reads "Preprint / Version 1". The "PDF" link's
     address begins with this page's address. "How to Cite" cites "Tidal
     Patterns" with the article's own address, which has no "/version/" in
     it (Rules 2, 5, 8, 9, 10b, 15).
   - **"most recent version"**: press "most recent version" in the
     notice: the article's address opens, headed "Tidal Patterns
     Revised" (Rule 5).
   - **The older version's PDF reader**: back on the older version's
     page, press "PDF": the PDF reader page shows the title "Tidal
     Patterns" and, between the bar and the viewer, the same notice, the
     date written like "2026-09-25". Press the arrow: the article's
     address opens (Rule 12; Fields, the PDF reader page).
   - **The older version's document**: back on the older version's page,
     press "PDF" again: the viewer shows the document. The new version has a
     copy of its own of this file
     ([Galleys, Rule 11](U46-galleys.md#versions)); the "Download" link's address
     carries "/version/" and the number the older version's page's
     address ends in. Press "Download": "article.pdf"
     ("preprint.pdf") downloads (Rule 12; Fields, the PDF reader page).
   - **The older version's HTML reader** {OJS}: on the older version's
     page press "HTML": the HTML reader page shows the same notice with
     the date written like "September 25, 2026", and its bar reads the
     current version's title, "Tidal Patterns Revised". Press the title:
     the article's address opens (Rule 12; Fields, the HTML reader page).
   - **An older galley without the version part**: type the article's
     address followed by "/" and the number the older version's "PDF"
     link's address ends in: the article's page opens, headed "Tidal
     Patterns Revised". With {print number} in its place: the "404 Not
     Found" page (Rule 13a).
   - **A current galley after the older version's address**: type the older
     version's address followed by "/" and the number the current version's
     "PDF" link's address ends in: the article's page opens, headed "Tidal
     Patterns Revised" (Rule 13a).
   - **A version that does not exist**: type the article's address
     followed by "/version/999999": the "404 Not Found" page (Rule 2).
   - **The home page's summary** {OPS}: on the preprint server's home
     page, the preprint's summary under "Latest preprints" ends its
     details line with " - Versions: 2" (Fields, the article summary).
   - **Control**: the article's address shows no "This is an outdated
     version…" notice (Rule 5). <sup>s</sup>

4. **An unpublished article: the preview, and "404 Not Found" for
   everyone else**

   Given: the Journal Manager, the Author, the Reader, a Section Editor
   assigned to none of the articles below, a Copyeditor assigned to "Tidal
   Draft" (on a preprint server a second Section Editor, assigned to it),
   and a visitor, signed out, on the seeded journal (preprint server),
   with the Author's article "Tidal Draft", in Production and never
   published, with the URL Path "tidal-draft" and on a journal no issue
   ({number} below is its number); and, on a journal, the article "Tidal
   Schedule", scheduled from Production into the unpublished issue "Vol. 2
   No. 1 (2015)", and the Author's article "Harbour Draft", submitted and
   still at the Submission stage, never published ({draft number} below
   is its number).

   - **The visitor**: open {journal address}/article/view/{number}
     ("preprint/view/" here and below on a preprint server), then
     {journal address}/article/view/tidal-draft: the "404 Not Found" page
     both times. On a journal the address of "Tidal Schedule"
     answers the same; on both, so does
     {journal address}/article/view/no-such-article (Rule 3; Actors row 2).
   - **The Reader**: signed in, the Reader opens the same addresses:
     "404 Not Found" each time (Rule 3; Actors row 2).
   - **The Journal Manager's "Preview"**: open "Tidal Draft" from the
     Dashboard and press "Preview" in the workflow's header: the
     article's page opens under "This is a preview and has not been
     published. View submission", headed "Tidal Draft", with no
     "Published" ("Posted") line and no "Versions" list. On a journal the
     breadcrumb leaves the issue out: "Home / Archives / Articles"; on a
     preprint server the label line reads "Preprint / Version 1" (Rule 4;
     Fields, "Breadcrumb"; Actors row 2).
   - **"View submission"**: press "View submission": the article's
     workflow opens on its current stage, Production (Rule 4a).
   - **The URL Path before publication**: the Journal Manager types
     {journal address}/article/view/{number}: the browser lands on
     {journal address}/article/view/tidal-draft, under the same notice
     (Rule 1a).
   - **A scheduled article** {OJS}: the Journal Manager types the address
     of "Tidal Schedule": its page opens under the same notice. Press
     "View submission": the workflow opens on "Title & Abstract"
     (Rules 4, 4a).
   - **The assigned Copyeditor** (on a preprint server the assigned
     Section Editor): signed in, open "Tidal Draft" from the Dashboard and
     press "Preview" in the workflow's header: the same preview opens.
     Press "View submission": the article's workflow opens (Actors row 2;
     Rule 4a).
   - **The Author**: signed in, the Author opens "Tidal Draft" with
     "View" on My Submissions: its workflow offers no "Preview". The
     Author types the article's address: the same preview opens, under
     the same notice. "View submission" is left unpressed ([A5](#a5))
     (Actors row 2; Rule 4).
   - **The unassigned Section Editor**: signed in, the Section Editor
     types {journal address}/article/view/{number}: the same preview
     opens. "View submission" is left unpressed ([A5](#a5)) (Actors row 2;
     Rule 4).
   - **An article still at the Submission stage** {OJS}: the Journal
     Manager, the Author and the Section Editor each type {journal
     address}/article/view/{draft number}: "404 Not Found" each time
     (Actors row 2).
   - **Control**: the address the Journal Manager's "Preview" opened is
     {journal address}/article/view/tidal-draft, which answered "404 Not
     Found" to the visitor and the Reader, as the number address did
     (Rules 1a, 3, 4).
     <sup>s</sup>

5. **A journal closed to visitors**

   Given: a visitor, signed out, and two scratch journals (preprint
   servers), each with a Reader and a published article "Tidal
   Patterns" carrying a galley "PDF" with the URL Path "pdf": one that
   the Site Administrator has not enabled, and one that requires
   visitors to sign in ("Users must be registered and log in to view the
   journal site." ticked; "…to view the server site." on a preprint
   server).

   - **The journal not enabled**: the visitor opens the article's
     address: the Login page. The visitor opens the article's address
     followed by "/pdf", the galley's address: the Login page again
     (Actors, opening paragraph; Rule 10b).
   - **Its Reader**: the journal's Reader signs in and opens the
     article's address: the page headed "Tidal Patterns"; "PDF" opens
     the PDF reader page (Actors, opening paragraph; Rule 11).
   - **The journal that requires sign-in**: the visitor opens the same
     two addresses on the second journal: the Login page each time. That
     journal's Reader signs in and opens the article's address: the page
     headed "Tidal Patterns"; "PDF" opens the PDF reader page (Actors,
     opening paragraph).
   - **Control**: on each journal the Reader reads the article at the
     address that sent the visitor to Login (Actors, opening paragraph).
     <sup>s</sup>

6. **"How to Cite": another format, a download and the settings window**

   Given: the Journal Manager and a visitor, signed out, in a second
   browser, on a scratch journal named "Coastal Review" (a scratch
   preprint server named "Coastal Preprints") with "Citation Style
   Language" on and its "Settings" window never saved, and the article
   "Tidal Patterns in Coastal Waters", with the subtitle "A field study",
   published there, on a journal in the published issue "Vol. 1 No. 1
   (2026)"; and "Harbour Currents", submitted and in Production, not yet
   published.

   - **The citation**: the visitor opens the article's page: the side
     column (at its foot on a journal) shows "How to Cite" over an "APA"
     citation naming "Tidal Patterns in Coastal Waters: A field study",
     "Coastal Review" ("In Coastal Preprints" on a preprint server) and
     the article's address (Fields, "How to Cite"; Rule 15).
   - **"More Citation Formats"**: press it: a list opens with "ABNT",
     "ACM", "ACS", "AMA", "APA", "Chicago", "Harvard", "IEEE", "MLA",
     "Turabian" and "Vancouver", and under them "Download Citation" with
     "Endnote/Zotero/Mendeley (RIS)" and "BibTeX". Press "More Citation
     Formats" again: the list closes (Rule 15a).
   - **Another format**: press "More Citation Formats" and choose "IEEE":
     the citation changes in place to another text, the list closes and
     the browser's address stays the same; note the IEEE text. Reload
     the page: the "APA" citation shows again (Rule 15a).
   - **A download**: press "More Citation Formats" and "BibTeX": the
     file "Tidal+Patterns+in+Coastal+Waters.bib" downloads, its name
     without the subtitle. Press "More Citation Formats" and
     "Endnote/Zotero/Mendeley (RIS)": the file
     "Tidal+Patterns+in+Coastal+Waters.ris" downloads ([A8](#a8))
     (Rule 15b).
   - **The preview of an article not yet published**: the Journal Manager
     opens "Harbour Currents" from the Dashboard and presses "Preview" in
     the workflow's header. On the preview, press "More Citation Formats"
     and choose "IEEE": the citation changes in place to another text.
     Press "More Citation Formats" and "BibTeX": the file
     "Harbour+Currents.bib" downloads (Rule 15c).
   - **No email**: the mail catcher holds no email to the journal's
     accounts from the visitor's steps (Side effects).
   - **The settings window**: the Journal Manager opens Settings ›
     Website › "Plugins" › "Installed Plugins" and presses the "Citation
     Style Language" row's "Settings": "Primary Citation Format" has no
     format chosen, every box under "Additional Citation Formats" is
     ticked, both boxes under "Downloadable Formats" are ticked and
     "Publisher Location" is empty. Under "Contributors", "Author" is
     ticked in the list "Authors" and, on a journal, "Translator" in the
     list "Translators" (Fields, the settings window; Settings bullet 5).
   - **"Cancel"**: choose "IEEE" under "Primary Citation Format" and press
     "Cancel": the window closes without a question. Press "Settings"
     again: no format is chosen (Fields, "OK / Cancel").
   - **"Close" after a change**: choose "IEEE" and press the window's
     "Close": it asks "The data on this form has changed. Do you wish to
     continue without saving?"; confirm it. Press "Settings" again: no
     format is chosen (Fields, "OK / Cancel").
   - **"OK"**: choose "IEEE", untick every "Additional Citation Formats"
     box but "MLA", untick "Endnote/Zotero/Mendeley (RIS)", type "London,
     U.K." in "Publisher Location" and press "OK": the window closes and
     "Your changes have been saved." shows (Fields, "OK / Cancel"; Side
     effects).
   - **The visitor's page after "OK"**: the visitor reloads the article's
     page, published before the "OK": "How to Cite" shows the IEEE
     citation, on a journal the text noted earlier, on a preprint server
     with "London, U.K." in it. "More Citation Formats" lists "MLA"
     alone, and "Download Citation" "BibTeX" alone (Rule 16).
   - **"Publisher Location" in the download**: press "BibTeX" in that list:
     the file "Tidal+Patterns+in+Coastal+Waters.bib" carries "London,
     U.K." (Rule 16).
   - **Switching the plugin off**: the Journal Manager unticks the
     "Citation Style Language" row: it asks "Are you sure you want to
     disable this plugin?"; press "OK": "The plugin "Citation Style
     Language" has been disabled." shows and the row offers no
     "Settings". The visitor reloads the article's page: it has no "How
     to Cite" (Settings bullet 4; Fields, the settings window).
   - **Switching it on again**: the Journal Manager ticks the row: "The
     plugin "Citation Style Language" has been enabled." shows. The
     visitor reloads: "How to Cite" shows the IEEE citation again
     (Settings bullet 4).
   - **Control**: "More Citation Formats" still lists "MLA" alone: the
     settings were kept while the plugin was off (Settings bullet 4).
     <sup>s</sup>

7. **The PDF viewer switched off, and the downloads chart**

   Given: a visitor, signed out, and the Journal Manager, on a scratch
   journal (preprint server) with "PDF.JS PDF Viewer" off and "Usage
   statistics display options" set to "Use bar type of the chart for
   usage statistics display.", and three published articles: "Tidal
   Patterns", published today, carrying a galley "PDF" (the file
   "article.pdf"; "preprint.pdf" on a preprint server); "Harbour
   Currents", published on 2024-03-05, carrying the galleys "PDF" and
   "Word" (a Word file), whose downloads the usage statistics counted
   yesterday: three of "PDF" and two of "Word"; and "Kelp Forests",
   published today, carrying a galley "PDF" and, on a preprint server, a
   galley "Data" (of the component "Data Set"), whose downloads the usage
   statistics counted before that day: two of "PDF" the day before
   yesterday and one 35 days ago, and on a preprint server one of "Data"
   the day before yesterday.

   - **"PDF" with the viewer off**: open "Tidal Patterns" and press
     "PDF": "article.pdf" ("preprint.pdf") downloads, and the browser
     stays on the article's page (Settings bullet 1; Rule 11).
   - **The "Downloads" chart**: the main column carries a section headed
     "Downloads" with an empty chart, since the test install never
     counts the downloads ([A3](#a3)) (Rule 17; Side effects).
   - **The chart's months**: the chart names twelve months, the current
     month last, each by its name alone ("Oct"), and no control beside it
     changes the period (Rule 17a).
   - **Counted downloads**: open "Harbour Currents": its chart names the
     same twelve months, though the article was published in 2024. Point at
     the bar of yesterday's month: that month and "All Downloads: 5" show,
     the three "PDF" downloads and the two "Word" ones together. No other
     month has a bar (Rules 17a, 17b).
   - **The preprint summary's count** {OPS}: open the preprint server's
     home page: under "Latest preprints", the details line of "Harbour
     Currents" opens with "Downloads: 5", the "PDF" and "Word" downloads
     counted together, as on its chart (Side effects; Fields, the
     article summary).
   - **The Journal Manager's statistics**: the Journal Manager opens
     Statistics › "Articles" ("Preprints" on a preprint server) and
     presses "Files" above its chart: the chart reads 5 for yesterday,
     the figure of "Harbour Currents"' bar (Rule
     17b; [Statistics — usage](U64-usage-statistics.md)).
   - **Downloads made before publication**: on the Journal Manager's
     Statistics chart, "Files" still pressed, the day before yesterday
     reads 2, the two "PDF" downloads of "Kelp Forests". The visitor
     opens "Kelp Forests": no month of its chart has a bar ([A3](#a3)),
     those two downloads and the one of 35 days ago left out, as they were
     made before the day the article was first published (Rules 17a, 17b).
   - **The summary counts what the chart leaves out** {OPS}: on the home
     page, the details line of "Kelp Forests" opens with "Downloads: 4":
     its three "PDF" downloads and the one of "Data", all made before the
     preprint was posted (Side effects).
   - **Control**: the seeded journal, at the install default "Do not
     display submission usage statistics chart for reader.", shows no
     "Downloads" section on an article published there (Settings
     bullet 6). <sup>s</sup>

8. **The page in French**

   Given: a visitor, signed out, on a scratch journal (preprint server)
   with French (Canada) among its interface and submission languages,
   and two published articles: one titled "Tidal Patterns" in English and
   "Motifs des marées" in French, with an abstract in each language,
   the keyword "tide" in English and "marée" in French, and two
   galleys, "PDF" in English and "HTML" in French (Canada), saved in that
   order on the "Galleys" page; and "Harbour Notes", in English alone,
   with the keyword "harbour".

   - **The English page**: open {journal address}/en/article/view/{number}
     ("preprint/view/" on a preprint server), {number} being the first
     article's: the page is headed "Tidal Patterns", its keywords read
     "Keywords: tide", and the galley links read "PDF" and "HTML (French
     (Canada))", in that order (Rules 10, 10a, 21).
   - **The French page**: open {journal
     address}/fr_CA/article/view/{number}: the page is headed "Motifs des
     marées", with the French abstract under its heading; on a journal
     the keywords read "Mots-clés : marée" ([OPS7](#ops7)); on a preprint
     server the label line above the title reads "Prépublication / Version
     1"; the galley links read "PDF (anglais)" and "HTML" (Rules 10,
     10a, 21).
   - **The French PDF reader** {OJS}: press "PDF (anglais)": the
     browser tab reads "Vue de Motifs des marées" ([OPS8](#ops8))
     (Fields, the PDF reader page).
   - **An article with no French keywords**: on a journal, open the French
     page of "Harbour Notes": the keywords read "Mots-clés : harbour", in
     the article's own language. On a preprint server, open {server
     address}/fr_CA, the home page in French: in its list of preprints
     "Harbour Notes" carries the keyword "harbour" and "Motifs des marées"
     the keyword "marée" (Fields, the landing page and the article
     summary).
   - **Control**: open {journal address}/en/article/view/{number} again:
     the page is headed "Tidal Patterns", and its galley links read "PDF"
     and "HTML (French (Canada))" once more (Rule 21).
     <sup>s</sup>

9. **The article summary on a journal's lists** {OJS}

   Given: a visitor, signed out, on a scratch journal with the category
   "Oceans" and the published issue "Vol. 1 No. 1 (2026)", which has a
   cover image and is the journal's current issue; two articles are
   published in that issue: "Tidal Patterns", with the subtitle "A field
   study", a cover image of its own, the category "Oceans" and the
   galleys "PDF" (of the component "Article Text") and "Data" (of the
   component "Data Set"), and "Harbour Currents", with no cover image of
   its own, which Rena Reviewer reviewed before its publication, in a
   review of the type "Open" with the comment "Solid ridge data.".

   - **The issue's cover on an article's page**: open "Harbour
     Currents": the side column shows the issue's cover image as a link;
     press it: the issue's page opens (Fields, the side column, "Cover
     image").
   - **No peer review on the page**: back on "Harbour Currents", neither
     "Solid ridge data." nor "Rena Reviewer" is anywhere on the page
     (Rule 23).
   - **The issue's table of contents**: on the issue's page, "Tidal
     Patterns" is listed with its own cover image, the title "Tidal
     Patterns" with "A field study", the author line and the galley link
     "PDF", with no "Data". Press the title: the article's page opens. Go
     back and press the middle of the cover image: the article's page
     opens again (Fields, the article summary; Rule 22).
   - **"Current Issue"**: press "Home" in the breadcrumb: on the home
     page "Tidal Patterns" is listed under "Current Issue" with "PDF" and
     no "Data" (Rule 22).
   - **A category page**: on the article's page press "Oceans" under
     "Categories": the category's page lists "Tidal Patterns" with its
     title and cover image and no galley link (Rule 22).
   - **Control**: the article's own page lists "PDF" and, in a second
     list below it, "Data" (Rule 10). <sup>s</sup>

10. **The preprint summary on a preprint server's lists** {OPS}

    Given: a visitor, signed out, on a scratch preprint server with the
    category "Oceans", and a preprint posted once today ({today} below),
    "Tidal Patterns", with the subtitle "A field study", a cover image,
    the keywords "tide" and "current", typed in that order, the category
    "Oceans" and a galley "PDF".

    - **"Latest preprints"**: open the server's home page: "Tidal
      Patterns" is listed under "Latest preprints" with its cover image,
      the title with "A field study", the author line, the keywords
      "tide" and "current" in that order, the line "Downloads: 0 -
      Submitted {today} - Posted {today}" and the galley link "PDF"
      ([OPS6](#ops6)). Press the title: the preprint's page opens (Fields,
      the article summary; Rule 22; Side effects).
    - **"Archives"**: press "Archives" in the main menu: the "Archives"
      page lists the same summary (Fields, the article summary).
    - **A category page**: on the preprint's page press "Oceans" under
      "Categories": the category's page lists "Tidal Patterns" with no
      galley link (Rule 22).
    - **Control**: the details line ends at "Posted {today}", with no " -
      Versions:" part, the preprint having one version posted (Fields,
      the article summary). <sup>s</sup>

11. **A new version published on another day than the first**

    Given: the Journal Manager, and a visitor, signed out, in a second
    browser, on a scratch journal (preprint server) with "Citation Style
    Language" on, and an article published once, from Production, on
    2024-03-01: "Tidal Patterns", with the URL Path "tidal-patterns" and
    the keyword "tide". A second version of it, made with "Create New
    Version" and not published, has the title "Tidal Patterns Revised",
    the keyword "current", the URL Path "tidal-patterns-revised" and no
    date of its own.

    - **The new version's preview**: the Journal Manager opens the
      article's workflow and presses "Preview" on the second version: its
      page opens under "This is a preview and has not been published. View
      submission", headed "Tidal Patterns Revised", with no "Published"
      ("Posted") line ([OPS1](#ops1)). Press "View submission": the
      workflow opens on "Title & Abstract" (Rules 4, 4a).
    - **A date saved on the new version**: the Journal Manager types
      "2025-06-10" in "Date Published" on the version's "Issue" page
      ("Date Posted" on "Preprint entry") and presses "Save", then opens
      the preview again: under "Published" ("Posted") it reads "2024-03-01
      — Updated on 2025-06-10", and there is no "Versions" list, one other
      version being published. The visitor opens the article's page: it is
      headed "Tidal Patterns", and the date reads "2024-03-01" alone
      (Rules 4, 7, 7a).
    - **The page after the publish**: the Journal Manager publishes the
      second version, as
      [Publish, schedule & versions](U49-publish-schedule-and-versions.md)
      describes. The visitor opens {journal
      address}/article/view/tidal-patterns ("preprint/view/" on a preprint
      server): the browser lands on {journal
      address}/article/view/tidal-patterns-revised, headed "Tidal Patterns
      Revised", with "Keywords: current". Under "Published" ("Posted") it
      reads "2024-03-01 — Updated on 2025-06-10", and "Versions" lists
      "2025-06-10 (2)" as plain text, then "2024-03-01 (1)" as a link
      (Rules 1a, 2, 7, 8).
    - **The first year in the citation**: under "How to Cite" the "APA"
      citation carries "(Original work published 2024)". Press "More
      Citation Formats" and choose "Chicago": the citation carries "(2024)
      2025". Choose "MLA" in the same way: "2024" stands after the title
      (Rule 15).
    - **The older version's page**: press "2024-03-01 (1)": the page opens
      under "This is an outdated version published on 2024-03-01. Read the
      most recent version.", headed "Tidal Patterns", with "Keywords: tide"
      (Rules 5, 14).
    - **The first version unpublished**: note the address of the older
      version's page. The Journal Manager presses "Unpublish" ("Unpost") on
      the first version. The visitor opens the noted address: the "404 Not
      Found" page. The article's address still shows "Tidal Patterns
      Revised" ([A12](#a12)) (Rules 2, 3).
    - **The first version published again**: the Journal Manager publishes
      it again. The visitor opens the article's address: the page is still
      headed "Tidal Patterns Revised", though the first version was
      published last, and "Versions" lists version 2, then version 1
      (Rules 2, 8).
    - **A third version's preview**: the Journal Manager makes a third
      version with "Create New Version", types "2025-09-01" in "Date
      Published" ("Date Posted"), presses "Save" and opens the version's
      "Preview": "Versions" lists version 2 and version 1, and not the
      version previewed ([OPS1](#ops1)) (Rule 4).
    - **Control**: the visitor types the address that preview opened at:
      the "404 Not Found" page (Rule 3). <sup>s</sup>

12. **Contributor roles in "How to Cite"**

    Given: the Journal Manager, and a visitor, signed out, in a second
    browser, on a scratch journal (preprint server) with "Citation Style
    Language" on, its "Settings" window never saved, and the contributor
    role "Field Researcher", which a manager added (on a preprint server
    also "Translator", which a journal has from the start); and the
    published article "Tidal Patterns" with three contributors: Ada
    Quill, an "Author"; Rosa Fielder, a "Field Researcher"; and Tomas
    Tolkner, a "Translator".

    - **The "Contributors" lists**: the Journal Manager opens Settings ›
      Website › "Plugins" › "Installed Plugins" and presses the "Citation
      Style Language" row's "Settings". Under "Contributors", "Authors" has
      "Author" and "Field Researcher" ticked, and "Translators" has
      "Translator" ticked; press "Cancel". On a preprint server
      "Translator" is ticked under "Authors" instead: tick it under
      "Translators" too and press "OK" (Fields, the settings window).
    - **A translator in the citation**: the visitor opens the article's
      page: the "APA" citation under "How to Cite" names "Quill" and
      "Fielder" as the authors and "Tolkner" as the translator. Press "More
      Citation Formats" and choose "IEEE": the citation names "Quill" and
      "Fielder" and no "Tolkner" (Rule 16).
    - **The translator in the RIS file**: press "More Citation Formats" and
      "Endnote/Zotero/Mendeley (RIS)": the file lists "Quill" and
      "Fielder" as authors and "Tolkner" apart from them ([A8](#a8),
      [A21](#a21)) (Rule 16).
    - **An emptied list**: the Journal Manager opens the window again,
      unticks every box under "Authors" and presses "OK": "Your changes
      have been saved." shows. Press "Settings" again: "Author" and "Field
      Researcher" are ticked under "Authors" once more. The visitor reloads
      the page: the "APA" citation is unchanged (Rule 16).
    - **A role ticked in neither list**: the Journal Manager unticks "Field
      Researcher" under "Authors" and presses "OK". The visitor reloads the
      page: the "APA" citation names no "Fielder", and neither does the
      file "BibTeX" downloads (Rule 16).
    - **A role added after the save**: the Journal Manager adds the role
      "Illustrator", with the "Permission level" "Author", on Settings ›
      Users & Roles › "Roles", and opens the settings window again:
      "Illustrator" is unticked in both lists (Fields, the settings window;
      Rule 16).
    - **Control**: Rosa Fielder still stands among the contributors at the
      top of the article's page, and the "APA" citation still names
      "Quill" and "Tolkner" (Rule 16). <sup>s</sup>

13. **Recommendations under an article** {OJS}

    Given: a visitor, signed out, on a scratch journal with "Recommend
    Articles by Author" and "Recommend Similar Articles" on, the search
    index up to date, and sixteen articles published in the issue "Vol. 1
    No. 1 (2026)". By Ada Author: "Tidal Patterns", with the keywords
    "tide" and "kelp", and eleven more, "Tidal Notes 1" to "Tidal Notes
    11", each with the keyword "tide", of which "Tidal Notes 3" alone has
    been read. By Bo Writer: "Kelp Forests", with the keywords "kelp" and
    "tide"; "Ridge Survey", with the keyword "ridge"; and "Deep Water",
    with no keywords and the abstract "A walk along the ridge.". By Cleo
    Single: "Harbour Notes", with no keywords.

    - **"Most read articles by the same author(s)"**: open "Tidal
      Patterns": under the article a list with this heading holds ten
      entries, all of them "Tidal Notes", the first "Ada Author, Tidal
      Notes 3, {journal name}: Vol. 1 No. 1 (2026)", its title a link to
      the article and the issue a link to the issue's page (Rule 20a).
    - **The list's second page**: press "2" under the list: the page opens
      again, and the list holds the one "Tidal Notes" not yet shown
      ([OJS25](#ojs25)) (Rule 20a).
    - **"Similar Articles"**: open "Tidal Patterns" again: under the
      article, "Similar Articles" opens with "Kelp Forests", which shares
      both keywords, then nine of the "Tidal Notes", with "1-10 of 12" and
      "Next". Press "Next": the list holds the other two, with "Previous"
      ([OJS25](#ojs25)) (Rule 20b).
    - **The search link**: under the list stands "You may also start an
      advanced similarity search for this article."; press its link: the
      Search page opens with "tide" and "kelp" in its search box
      (Rule 20b).
    - **A keyword found in an abstract**: open "Ridge Survey": "Similar
      Articles" lists "Deep Water" alone, whose abstract has the word
      "ridge" (Rule 20b).
    - **An article with no keywords**: open "Deep Water": the author's list
      holds "Kelp Forests" and "Ridge Survey", and there is no "Similar
      Articles" (Rules 20a, 20b).
    - **Control**: open "Harbour Notes", by an author with no other article
      and with no keywords: neither list is there (Rules 20a, 20b).
      <sup>s</sup>

14. **The "Publication Facts Label plugin" switched on** {OJS}

    Given: the Journal Manager, and a visitor, signed out, in a second
    browser, on a scratch journal with "Publication Facts Label plugin" on,
    its "Settings" window never saved and no Funding plugin; and the
    published article "Tidal Patterns", whose contributor Ada Author has
    the competing-interests statement "Holds shares in Kestrel Ltd.".

    - **The statement on the article's page**: the visitor opens "Tidal
      Patterns": among the contributors, "Holds shares in Kestrel Ltd."
      stands under "Ada Author". Whether the page also has the box
      "Publication Facts" is not judged here ([OJS23](#ojs23)) (Rule 19b).
    - **The settings window**: the Journal Manager opens Settings › Website
      › "Plugins" › "Installed Plugins" and presses the "Publication Facts
      Label plugin" row's "Settings": the window opens with the warning
      "Funding Plugin Not Present" (Fields, the settings window).
    - **An address that is no web address**: type "Coastal Society" in
      "Society name or acronym" and "not a url" in the "URL" under it, and
      press "OK": "Please enter a valid URL." shows under the box, and the
      window stays open with both texts in it (Fields, the settings
      window).
    - **"OK"**: replace "not a url" with "https://example.org/society" and
      press "OK": the window closes and "Your changes have been saved."
      shows. Press "Settings" again: both texts are there (Fields, the
      settings window).
    - **A Scopus address that is refused**: type
      "https://example.org/source" in the "URL" under "Scopus" and press
      "OK": the window stays open, with "The Scopus URL you entered is not
      correct. Please read the instructions and try again.". What its
      fields then show is not judged ([OJS7](#ojs7)). Press "Cancel"
      (Fields, the settings window).
    - **"Cancel"**: press "Settings", type "Other Society" over "Coastal
      Society" and press "Cancel": the window closes without a question.
      Press "Settings" again: "Society name or acronym" reads "Coastal
      Society", and the Scopus "URL" is empty (Fields, the settings
      window).
    - **Switched off**: the Journal Manager unticks the plugin's row and
      confirms. The visitor reloads the page: "Holds shares in Kestrel
      Ltd." is gone (Settings bullet 7).
    - **Control**: "Ada Author" still stands among the contributors
      (Settings bullet 7). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - an article on the search page of the whole site, its title and
    subtitle on one line over the journal's name {OJS} (Fields, the
    article summary)
  - the "Downloads" chart of an article in a published issue but dated
    ahead, 0 in every month {OJS} (Rule 17b)
  - the "Downloads" chart after the first of two versions was unpublished
    and the kept figures renewed, without the downloads made before the
    second version's date (Rule 17b)
  - a galley with neither a file nor a remote address, which the
    article's page does not list (Rule 10c)
  - the URL Path of a new version not yet published, typed as an address
    and forwarding to the published version's page (Rule 1a)
  - a galley whose component was made a dependent one after the galley
    was built: no longer listed, or kept under the additional files when
    the component is a supplementary one too (Rule 10c; Settings
    bullet 11)
  - an Editorial Board Member assigned to a preprint with the role's
    "Production" box ticked, whose "View submission" opens the workflow
    {OPS} (Actors row 2; Rule 4a)
  - a Site Administrator left with Reader alone in the journal, answered
    "404 Not Found" on an unpublished article's page (Actors row 2)
  - a request with a value that is no valid API key, answered by the
    page "The API token could not be validated. …" {OJS} (Actors, under
    the table)
- **Nothing new to test**:
  - an article published months ago, whose "Downloads" chart leaves out
    the downloads counted before its publication day while Statistics
    with "Files" pressed counts them (Rule 17b): the same cut at the
    publication day scenario 7's "Kelp Forests" shows
  - a section's "Omit author names for section items from issues' table
    of contents." ticked {OJS}: the table of contents and "Current
    Issue" without the author line, the other lists with it (Settings
    bullet 10)
  - "HTML Article Galley" off {OJS}: an HTML galley downloads (Settings
    bullet 2; Rule 11)
  - "eLife Lens Article Viewer" off {OJS}: an XML galley downloads
    (Settings bullet 3; Rule 11)
  - the number address of a galley that has a URL Path, forwarding to
    the URL Path address {OJS}; the page shows no such galley's number
    (Rule 13)
  - the current version at its own version address, the same page as
    the article's address; no link on the page carries the current
    version's id (Rules 2, 8)
  - the article's address showing the version with the highest number
    when that version has the earlier date: the version scenario 11
    reads there after the first one was published again (Rule 2)
  - "Usage statistics display options" set to "Use line type of the
    chart for usage statistics display.": the "Downloads" section with a
    line chart, a month without downloads a point at 0; scenario 7 reads
    the bar chart (Settings bullet 6; Rules 17, 17a)
  - the first version's year in the citation of a later version published
    within the same year: the words scenario 11 reads (Rule 15)
  - the file name of a downloaded citation for a title longer than 60
    characters or with accented letters: the name scenario 6 reads, cut
    shorter (Rule 15b)
  - a contributor whose role was added after the citation settings were
    saved, in no citation: the outcome scenario 12 reads for a role ticked
    in neither list (Rule 16)
  - a keyword found in another article's title: the match scenario 13
    reads in an abstract {OJS} (Rule 20b)
  - a Web of Science address refused in the Publication Facts settings
    window: the refusal scenario 14 reads for a Scopus address {OJS}
    (Fields, the settings window)
  - a signed-in Reader on a published article's page, the page the
    visitor of scenario 1 reads (Actors, opening paragraph; Actors
    row 1)
  - a Subscription Manager, or a user in an assistant role who is not
    assigned, on an unpublished article's page: the preview scenario 4's
    unassigned Section Editor opens (Actors row 2)
  - a component's supplementary box changed, the listing scenario 2's
    "Data" galley already shows (Settings bullet 11; Rule 10)
  - a page in a language the site marks "*" (incomplete), each label its
    translation lacks shown as a raw key: a wording variant of
    scenario 8's French page (Rule 21a)
  - a highlight drawn in the PDF reader, then the return arrow: the
    browser asking whether to leave, and the reader opened again
    showing the PDF without the highlight: one of the viewer's own
    tools, under the bar scenario 2 reads (Fields, the PDF reader page)
  - the PDF reader's "Tools" › "Open" showing a PDF from the reader's
    computer under the same bar, its title and "Download" unchanged: the
    viewer's own menu, under the bar scenario 2 reads (Fields, the PDF
    reader page)
  - a request carrying a user's API key {OJS}: no screen sends it, and
    each key gets what its owner gets signed in, the preview or "404 Not
    Found", as scenario 4 reads (Actors, under the table; Actors row 2)
- **Register carries it**:
  - A5 (the Author's "View submission" on the preview, and an
    unassigned Section Editor's, an assistant's or a Subscription
    Manager's; Rule 4a; scenario 4 opens the Author's and an unassigned
    Section Editor's preview and leaves the link unpressed)
  - OPS1 (a preprint server's preview of a new version with both
    notices; Rule 4; scenario 11 passes it)
  - A13 (the PDF or HTML reader opened from a new version's preview,
    under the outdated notice, blank-dated or dated; Rule 12a)
  - A7 and A8 (the "ABNT" citation and the RIS file's dates; Rules 15,
    15b)
  - A14 (the "ABNT" citation's initials, and a journal's without the
    address or access date; Rule 15)
  - A20 (a citation of an article with a long Cyrillic title downloaded as
    "ris" or "bibtex"; Rule 15b)
  - A9 (no "Additional Citation Formats" ticked, "More Citation
    Formats" opening nothing; Rule 16)
  - A21 (a translator named as an editor in the "BibTeX" file; Rule 16)
  - A6 (an older version's browser tab; Rule 5)
  - OJS9 (the Lens page's failing script {OJS}; Rule 11)
  - OJS19 (an older version's XML galley opened with no notice {OJS};
    Rule 12)
  - OJS6 and OPS5 (the PDF reader's return arrow read to screen
    readers; Fields, the PDF reader page)
  - OPS8 (the PDF reader's browser tab on a preprint server's French
    page; Fields, the PDF reader page)
  - the plus sign for a space in the name of a downloaded galley's file
    (Fields, the PDF reader page; Rule 11;
    [Submission files](U36-submission-files.md#a31), its A31)
  - OPS2 (a preprint with a URL Path losing the galley or version part
    of its number address, a galley that does not exist included;
    Rules 1, 13, 13b)
  - OPS3 (a galley's number address answering "404 Not Found" on a
    preprint server; Rule 13)
  - OPS10 (a preprint's page, galley or version address requested with
    a user's API key; Actors, under the table)
  - OJS14 (an older version's galley typed by its number under the
    version's address, landing on the current version's galley, and a
    new version's galley typed the same way answering "404 Not Found"
    to its preview {OJS}; Rules 13, 13c)
  - OJS15 (an issue's XML galley with "eLife Lens Article Viewer" on
    {OJS}; Settings bullet 3)
  - OJS16 (the old supplementary-file address on an article with a URL
    Path, and typed with nothing after the article's number on one with a
    remote or file-less galley {OJS}; Rule 13d)
  - A10 (an address in parentheses in a reference; Rule 18)
  - OPS7 (the preprint's French keywords label; Rule 21)
  - A19 (the PDF and HTML reader pages laid out left to right in Arabic;
    Rule 21b; Fields, the PDF and HTML reader pages)
  - OJS17 and OJS18 (the page numbers' place and a range's order in a
    right-to-left language {OJS}; Fields, the article summary)
  - A4 (a galley with no file, and the additional files, in a preprint
    server's lists; Rule 22)
  - OPS9 (a press on the cover where the summary's text lies over it,
    in a preprint server's lists and a journal's; Rule 22)
  - OPS6 (the preprint summary's "DOI:" line; Fields, the article
    summary)
  - OPS11 (the last of many galley links outside a phone's window in a
    preprint server's lists; Fields, the article summary)
  - A3 (the empty chart without "Download data is not yet
    available."; Rule 17)
  - A17 (the two "Downloads" headings a screen reader meets with a
    chart chosen, the chart giving no text; Rules 10, 17)
  - OJS3 (the Publication Facts box missing on a French (Canada) page
    {OJS}; Rule 19d)
  - OJS7 and OJS8 (the Publication Facts settings window after a
    refused "OK", and an impossible "Start Date" {OJS}; Fields, the
    settings window; scenario 14 passes the first)
  - OJS20 and OJS21 (the panel's "Days to publication" and "Society"
    rows {OJS}; Rules 19, 19a)
  - OJS22 and OJS23 (no Publication Facts box with a "Start Date" on a
    PostgreSQL database, and none while no published article has had a
    reviewer {OJS}; Rule 19b)
  - OJS24 (the author's list for a contributor with no family name {OJS};
    Rule 20a)
  - OJS25 (the page links under the recommendations opening the article at
    its top, the other list back on its first page {OJS}; Rules 20a, 20b;
    scenario 13 passes it)
  - OJS26 (a number among the keywords matching an article's number
    {OJS}; Rule 20b)
  - A12 (a first version unpublished while a later one stays
    published, still dating the page; Rules 3, 7b, 8; scenario 11 passes
    it)
- **No seed**:
  - the "Publication Facts" box and its panel {OJS}: its rows with "Yes",
    "No" and "N/A", what its words open, an article in a section marked
    "Will not be peer-reviewed", and the box gone while PKP's own site is
    out of reach; the box needs the other journals' figures from that
    site, which a test install does not get (Rules 19, 19a, 19b, 19c, 19e;
    Settings bullet 7)
  - a listing in DOAJ, Latindex or MEDLINE confirmed on "OK" in the
    Publication Facts settings window {OJS}: it is checked against the
    index itself (Fields, the settings window)
  - the "Downloads" chart keeping the figures it read at its first
    opening after more downloads are counted, until a Site Administrator
    presses "Delete Data Caches": a test install has counted downloads
    only as seeded with the article, before its page is first opened
    (Rule 17c)
- **Owned by another feature**:
  - a visitor opening a galley on a journal with subscriptions (Actors
    row 3; *Subscriptions & open access control*)
  - "View submission" landing on "Copyediting" for an article scheduled or
    published from there {OJS} (Rule 4a;
    [Workflow screen & stage access](U24-workflow-screen-and-stage-access.md),
    scenario 8)
  - which DOI an older version's "DOI:" line shows, and how a version
    gets a DOI (Fields, the landing page; Rule 14; [DOIs](U45-dois.md))
  - a journal renamed, or its initials changed, after an article was
    published, the article's citation carrying the new ones (Rule 15;
    [Journal identity & about pages](U07-journal-identity-and-about-pages.md),
    scenario 14)
  - a new version being prepared, rewriting the date line while it has no
    date, or with a date earlier than the first version's (Rule 7a;
    [Publish, schedule & versions](U49-publish-schedule-and-versions.md#a6),
    its A6)
  - the issue's "Remove" unpublishing an article's first version {OJS}
    (Rule 7b; [Issues](U50-issues.md#a18), its A18)
  - usage recorded for each page opening and download (Side effects;
    *Statistics — usage*)
  - the publishing mode, subscriptions, article access, DOIs and URN
    (Settings bullet 12; the features it names)
  - a press's book page, this page's counterpart on a press (Purpose;
    *Monograph landing page*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-26), unreviewed
unless an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A4](#a4) | Preprint lists show additional files and link a galley with no file ("404 Not Found") | 🐞 | low | claim check (claude), 2026-12-27 — re-verified |
| [A5](#a5) | "View submission" on an unpublished article's, book's or preprint's preview refuses its author and unassigned staff | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [A6](#a6) | An older version's browser tab reads the current version's title | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [A7](#a7) | "ABNT" citation runs a preprint's title into the server's name and prints the date as "6 Dec.2026" | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [A8](#a8) | "Endnote/Zotero/Mendeley (RIS)" citation download writes its dates with "%" signs ("PY  - %2026/%09/%30") | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [A9](#a9) | "More Citation Formats" opens nothing when no additional citation format is offered, so readers cannot reach the citation downloads | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [A10](#a10) | A reference's web address written in parentheses becomes a link that includes the closing ")" | 🐞 | low | claim check (claude), 2026-12-27 — re-verified |
| [A13](#a13) | The PDF or HTML reader opened from a new version's preview calls that version outdated | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [A19](#a19) | In Arabic, the PDF and HTML reader pages lay out left to right while the article's page runs right to left | 🐞 | minor | — |
| [A20](#a20) | A citation download of an article with a long Cyrillic title arrives as a file named "ris" or "bibtex" | 🐞 | low | — |
| [OJS3](#ojs3) | In French (Canada) and every other language without its own labels, article pages show no "Publication Facts" panel | 🐞 | medium | claim check (claude), 2026-12-27 — re-verified |
| [OJS6](#ojs6) | On a journal article's PDF reader, the return arrow is announced "Return to Issue Details" but opens the article | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [OJS7](#ojs7) | A refused "OK" in the Publication Facts Label settings shows the saved values again, dropping every change just made | 🐞 | low | claim check (claude), 2026-12-27 — re-verified |
| [OJS8](#ojs8) | A typed impossible date, or one in another format, is silently saved as another date or none | 🐞 | medium | claim check (claude), 2026-12-27 — re-verified |
| [OJS9](#ojs9) | Readers opening an XML galley in the Lens reader see its TeX formulas as blanks | 🐞 | medium · crash: script | claim check (claude), 2026-12-26 — re-verified |
| [OJS14](#ojs14) | A saved link to an older version's galley opens the current version, unannounced, once that galley gets a URL Path | 🐞 | medium | claim check (claude), 2026-12-26 — re-verified |
| [OJS15](#ojs15) | With "eLife Lens Article Viewer" on, an issue's XML galley never opens in the Lens reader | 🐞 | low · crash: server | claim check (claude), 2026-12-26 — re-verified |
| [OJS16](#ojs16) | The old supplementary-file address crashes on an article with a URL Path, a remote galley or a file-less one | 🐞 | medium · crash: server | issues (claude), 2026-12-30 — re-verified |
| [OJS17](#ojs17) | In Hebrew or Arabic, an issue's table of contents prints page numbers on the wrong side, over covers | 🐞 | low | claim check (claude), 2026-12-27 — re-verified |
| [OJS18](#ojs18) | On Hebrew and Arabic pages, an article's page range in an issue's table of contents reads backwards ("71-98") | 🐞 | low | claim check (claude), 2026-12-27 — re-verified |
| [OJS19](#ojs19) | An older version's XML galley opens in the Lens reader with nothing saying the version is outdated | 🐞 | low | — |
| [OJS22](#ojs22) | On an install with a PostgreSQL database, a "Start Date" in the Publication Facts Label settings takes the box off every article | 🐞 | medium | — |
| [OJS23](#ojs23) | With "Publication Facts Label plugin" on, a journal whose published articles have had no reviewer shows no "Publication Facts" box, and nothing says why | 🐞 | medium | — |
| [OPS1](#ops1) | Previewing a new version adds "This is an outdated version published on {the preview day or its saved date}." | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [OPS2](#ops2) | A preprint with a URL Path loses the galley or version part of its ID address; its current version's HTML and other non-PDF downloads answer "404 Not Found" | 🐞 | high | claim check (claude), 2026-12-26 — re-verified |
| [OPS3](#ops3) | A galley's ID address answers "404 Not Found" once the galley has a URL Path | 🐞 | high | claim check (claude), 2026-12-26 — re-verified |
| [OPS5](#ops5) | On a preprint server's PDF reader, the return arrow is announced as the code "##article.return##" | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [OPS6](#ops6) | Preprint lists never show a preprint's DOI, though the preprint's own page does | 🐞 | low | claim check (claude), 2026-12-27 — re-verified |
| [OPS7](#ops7) | On a French or Spanish preprint page the keywords label reads "##preprint.subject##" | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [OPS8](#ops8) | On a French page the PDF reader's browser tab reads "##article.pageTitle##" | 🐞 | low | claim check (claude), 2026-12-26 — re-verified |
| [OPS9](#ops9) | A click on a cover beside its summary text opens nothing, in a journal's issue page and a server's lists | 🐞 | low | claim check (claude), 2026-12-27 — re-verified |
| [OPS10](#ops10) | A preprint's page, galley or version address requested with an API key fails with a server error, whatever the key | 🐞 | minor · crash: server | — |
| [OPS11](#ops11) | On a phone, a preprint with many galleys pushes its last links out of the window on a server's lists | 🐞 | low | — |
| [A3](#a3) | An article with no downloads shows an empty chart instead of "Download data is not yet available." | ❓ | minor | — |
| [A12](#a12) | Once the first version is unpublished, the page still opens its date line with that version's date | ❓ | minor | — |
| [A14](#a14) | The "ABNT" citation shortens given names to initials and, on a journal, prints no address or access date | ❓ | minor | — |
| [A17](#a17) | A screen reader meets two "Downloads" headings, the chart's with nothing to read under it | ❓ | minor | — |
| [A21](#a21) | The "BibTeX" citation download names a translator as an editor | ❓ | minor | — |
| [OJS20](#ojs20) | The "Publication Facts" panel gives this article's own "Days to publication" under "This journal" | ❓ | minor | — |
| [OJS21](#ojs21) | The panel's "Society" row reads "N/A" until the plugin's settings are saved, then is gone | ❓ | minor | — |
| [OJS24](#ojs24) | "Most read articles by the same author(s)" for an author with one name lists everyone with that given name | ❓ | minor | — |
| [OJS25](#ojs25) | A page link under either list of recommendations opens the article at its top and resets the other list | ❓ | minor | — |
| [OJS26](#ojs26) | "Similar Articles" matches a number among the keywords against article numbers | ❓ | minor | — |
| [OPS4](#ops4) | A preprint server has no HTML or XML reader: those galleys download | ✅ | — | — |

### All apps

<a id="a3"></a>
**A3 — No sentence for an article without downloads** · ❓ · minor.
With a chart chosen, an article nobody has downloaded yet shows the
"Downloads" heading over an empty chart. The page carries the sentence
"Download data is not yet available." for that case, but it never
appears.
Question: should an article with no downloads show the sentence instead
of an empty chart? Lean: yes; the sentence exists for exactly this case.
Basis: probe, 2026-12-27. <sup>[f-a3](#fn-f-a3)</sup>

<a id="a4"></a>
**A4 — Preprint lists show additional files and link a galley with no file ("404 Not Found")** · 🐞 · low.
A preprint's own page offers its main galleys, sets its
additional files (a data set, a research instrument) apart under
"Additional Files", and leaves out a galley that has no file. A preprint
server's lists (the home page's "Latest preprints", "Archives", the
section pages) offer every galley instead: the additional files as if
they were the preprint itself, and the galley with no file as a link
that answers "404 Not Found". A journal's lists show the main galleys
only.
A galley has no file when an editor presses "Add galley", saves the
label and then cancels the upload window. A galley at a separate
website is not this case: it has an address, and its link works.
Read from the code, both symptoms come from one missing filter, and one fix covers both.
Every file stays reachable from the preprint's own page.
Basis: probe, 2026-12-27. <sup>[f-a4](#fn-f-a4)</sup>

<a id="a5"></a>
**A5 — "View submission" on an unpublished article's, book's or preprint's preview refuses its author and unassigned staff** · 🐞 · low.
Once a submission is in Copyediting or Production, the page of an
unpublished article, book or preprint opens, under
"This is a preview and has not been published. View submission", for
two kinds of user: the submission's author, and anyone holding a
manager, section editor, assistant or subscription manager role in the
journal, press or server, whether assigned to the submission or not.
Reviewers, readers and visitors get "404 Not Found", and so does a site
administrator who is only a Reader there.
Pressing "View submission" opens the submission's workflow only for
managers, the site administrator and the editors and assistants
assigned to the submission. On a preprint server an Editorial Board
Member can be assigned, and gets in, only while the role's "Production"
box is ticked on Settings › Users & Roles › "Roles"; on a new server it
is not. Everyone else who can open the page is refused: the author, and
on a journal a Subscription Manager, get a page reading "The current role
does not have access to this operation."; a section editor who is not
assigned to the submission (on a press a series editor, on a preprint
server a moderator), or an unassigned user in an assistant role such as
Copyeditor or Editorial Board Member, lands on the dashboard under a
window "Error" with the same sentence. Nothing is lost. The author reaches the submission from "My
Submissions"; the other refused users may not open the workflow at
all, so the link should not be offered to them. No screen gives these
users a "Preview" button.
Read from the code, no default email links to an unpublished item's page.
They reach it only by an address typed or shared with them.
Basis: probe, 2026-12-26. <sup>[f-a5](#fn-f-a5)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-26 narrows two groups of the Summary: a site administrator left with Reader alone in the journal gets "404 Not Found" on the preview, and on a preprint server an assigned Editorial Board Member gets into the workflow only while the role's "Production" box is ticked, which it is not on a new server; no class or method the report names is touched (2026-12-26)

<a id="a6"></a>
**A6 — An older version's browser tab names the current version** · 🐞 · low.
An older version's page is headed with that version's title, but the
browser tab, and a bookmark made from it, reads the current version's
title. On a journal, the page that shows an older version's HTML galley
has the same fault. A reader who bookmarks the version they cite gets a
bookmark named after another version. The fault shows only when a later
version was published under a different title.
Basis: probe, 2026-12-26. <sup>[f-a6](#fn-f-a6)</sup>

<a id="a7"></a>
**A7 — "ABNT" citation runs a preprint's title into the server's name and prints the date as "6 Dec.2026"** · 🐞 · low.
In the "ABNT" format under "How to Cite", a preprint's title and the
preprint server's name are printed with no space or full stop between
them, and on a journal and a preprint server alike the date runs the
month into the year ("6 Dec.2026"). A reader who copies the citation
has to repair it by hand.
Read from the code's history, the citation was punctuated correctly until the plugin's "ABNT" style file was replaced in May 2026.
Once a manager fills in "Publisher Location" in the plugin's settings,
the citation of every preprint also runs the server's name into the
place ("Public Knowledge Preprint ServerLondon, U.K."). A
journal's citation does not print the place.
It shows only where a manager has turned on the "Citation Style
Language" plugin, which is off on a new journal or server. A reader
meets it by choosing "ABNT" under "More Citation Formats", or on every
page when a manager has made "ABNT" the primary format. The other ten
formats, the two citation downloads and a press's "ABNT" citation of a
book are not affected.
Basis: probe, 2026-12-26. <sup>[f-a7](#fn-f-a7)</sup>

<a id="a8"></a>
**A8 — "Endnote/Zotero/Mendeley (RIS)" citation download writes its dates with "%" signs ("PY  - %2026/%09/%30")** · 🐞 · low.
On a journal, a preprint server and a press, the
"Endnote/Zotero/Mendeley (RIS)" file a reader downloads from the "How to
Cite" block writes its dates with a "%" before the year, the month and
the day. An article's and a preprint's file reads
"PY  - %2026/%09/%30" and "Y2  - %2026/%10/%01", and a book's
"PY  - %2026". The reader expects "2026/09/30" and "2026".
The file's publication date and access date are therefore not in the
form the RIS format asks for. The "BibTeX" download of the same page
carries the year correctly.
It needs the "Citation Style Language" plugin turned on. Every RIS
download is affected, whatever the item.
Basis: probe, 2026-12-26. <sup>[f-a8](#fn-f-a8)</sup>

<a id="a9"></a>
**A9 — "More Citation Formats" opens nothing when no additional citation format is offered, so readers cannot reach the citation downloads** · 🐞 · low.
When a manager unticks every "Additional Citation Formats" box in the
"Citation Style Language" settings and leaves the "Downloadable Formats"
ticked, the "How to Cite" block of an article's, a preprint's or a
book's page still shows "More Citation Formats", but pressing it opens
nothing. The reader expects a list with "Download Citation",
"Endnote/Zotero/Mendeley (RIS)" and "BibTeX", and cannot download the
citation.
The page's script attaches the button's handler only when the list
holds at least one format link. With the downloads unticked as well,
the button is still shown and still opens nothing.
Basis: probe, 2026-12-26. <sup>[f-a9](#fn-f-a9)</sup>

<a id="a10"></a>
**A10 — A reference's web address written in parentheses becomes a link that includes the closing ")"** · 🐞 · low.
Under "References" on an article's, preprint's or book's page, a web
address followed directly by ")" becomes a link whose address and text
end in ")". A reference that gives its DOI address in parentheses,
"(https://doi.org/10.1234/u13ir23).", is the usual case: its link leads
to "https://doi.org/10.1234/u13ir23)", which does not exist.
The reader expects the link to stop before the ")", as it does before a
"." or "," after an address.
It shows wherever a reference closes a parenthesis right after an
address, also when the ")" is followed by ".", "," or ";". A ";" or
":" right after an address is taken into the link in the same way. A
closing double quotation mark shows as part of the link, which still
leads to the right address.
Basis: probe, 2026-12-27. <sup>[f-a10](#fn-f-a10)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 adds one sign the report does not name: a closing double quotation mark right after an address stands inside the link's text, while the link's address is right (OJS, OMP, OPS); the Cause, the pattern in `Citation::getCitationWithLinks()`, is not touched (2026-12-27)

<a id="a12"></a>
**A12 — An unpublished first version still dates the article** · ❓ · minor.
Once an article's first version is unpublished while a later one stays
published, the page still opens its "Published" ("Posted") line with the
unpublished version's date: "Published 2024-03-01 — Updated on
2026-09-28". Yet "Versions" no longer lists that version (with one
published version left the page has no list at all), and its own
address answers the "404 Not Found" page. A reader is given a first
publication date for a version they cannot find. The line takes its
first date from every version, published or not, which is also why a
draft rewrites it
([→ Publish, schedule & versions, A6](U49-publish-schedule-and-versions.md#a6)).
Question: should the line date the article from its published versions
only? Lean: yes (🐞); "Versions" and the version's own address already
treat the version as gone.
Basis: probe, 2026-12-26. <sup>[f-a12](#fn-f-a12)</sup>

<a id="a13"></a>
**A13 — The PDF or HTML reader opened from a new version's preview calls that version outdated** · 🐞 · low.
On the preview of a new, unpublished version of a published article or
a posted preprint, pressing "PDF" opens the PDF reader under "This is
an outdated version published on . Read the most recent version." That
notice is meant for an older, superseded version, but this version is
the next one. The date is blank because the new version has none.
On a journal, the version's "HTML" opens the HTML reader under the same
notice, dated today: "This is an outdated version published on October
4, 2026." In both readers, the notice's "most recent version" link goes
back to the published version's page.
The editor checking the new version is told it is outdated. Readers
never see the preview.
On a journal the preview page itself shows the preview notice alone; on
a preprint server it carries the outdated notice too ([OPS1](#ops1)).
Basis: probe, 2026-12-26. <sup>[f-a13](#fn-f-a13)</sup>

<a id="a14"></a>
**A14 — The "ABNT" citation shortens given names to initials and, on a journal, prints no address or access date** · ❓ · minor.
"ABNT" writes each author's given names as
initials ("KWANTES, C.; KEKKONEN, U."), and a journal article's citation
ends at the date, with neither the article's address nor the "Acesso
em" (accessed on) date: "KARBASIZAED, V. {title}. Journal of Public
Knowledge, v. 1, n. 2, 30 Sept.2026." A preprint's still ends
"Disponível em: {address}. Acesso em: {day of the visit}".
Read from the code's history, the plugin's "ABNT" style file was replaced in May 2026 (the same change as [A7](#a7)).
Read from the code, the file it replaced followed the 2018 edition of the Brazilian standard, which writes full given names and the address and access date; the new one follows the 2002 edition.
Question: is "ABNT" meant to follow the 2002 edition?
Lean: no (🐞); read from the code's history, a refresh of every style file swapped in a different style that shared the old file's name, and nothing chose it.
Basis: probe, 2026-12-26. <sup>[f-a14](#fn-f-a14)</sup>

<a id="a17"></a>
**A17 — A screen reader meets two "Downloads" headings, the chart's with nothing to read under it** · ❓ · minor.
With a chart chosen (Settings bullet 6), the page carries two headings
"Downloads": the chart's visible one (Rule 17) and, further down, the
galley list's hidden one (Rule 10). On an article with no "Author
Biographies" and no "References" they come one right after the other.
The chart is a picture with no text, so a screen reader announces a
"Downloads" heading with nothing under it, then another "Downloads" over
the galley links. A sighted reader sees one heading and the chart's
bars.
Question: should the chart's heading differ from the galley list's, and
should the chart give its figures as text? Lean: yes (🐞); a
screen-reader user gets none of the figures the chart shows, and two
headings of one name leave them to guess which one lists the files.
Basis: probe, 2026-12-27. <sup>[f-a17](#fn-f-a17)</sup>

<a id="a19"></a>
**A19 — In Arabic, the PDF and HTML reader pages lay out left to right while the article's page runs right to left** · 🐞 · minor.
On a journal or preprint server shown in Arabic, or another language
written from right to left, the article's or preprint's page runs from
right to left. Pressing its "PDF", or on a journal its "HTML", opens a
reader page laid out as in English: the return arrow at the left, the
title starting at the left, "تنزيل" ("Download") at the right, the PDF
viewer's toolbar running left to right, and an older version's notice
in a box set left to right. A visitor expects the reader page to run
the same way as the page they came from.
Nothing is lost: every control works and the document shows. A press's
PDF and HTML view pages of a book do the same
([Monograph landing page](U69-monograph-landing-page.md)).
Basis: probe, 2026-12-26. <sup>[f-a19](#fn-f-a19)</sup>

<a id="a20"></a>
**A20 — A citation download of an article with a long Cyrillic title arrives as a file named "ris" or "bibtex"** · 🐞 · low.
A reader who downloads "Endnote/Zotero/Mendeley (RIS)" or "BibTeX" from
the "How to Cite" block expects a file named after the title, ending
".ris" or ".bib". With a long title in Cyrillic the browser saves it as
"ris" or "bibtex", with no title and no extension. The file's content is
right. A short title in Cyrillic downloads under its name
("Сезонные+миграции+пустельги.ris").
Basis: probe, 2026-12-26. <sup>[f-a20](#fn-f-a20)</sup>

<a id="a21"></a>
**A21 — The "BibTeX" citation download names a translator as an editor** · ❓ · minor.
An article with a contributor whose role is ticked under "Translators" in
the "Citation Style Language" settings lists that person as an editor in
its "BibTeX" file ("editor={Tolkner, Tomas}"), so a reference manager
that reads the file has an editor where the article has a translator. The
RIS file lists the translator apart from the authors. A new preprint
server has no role ticked there, so it shows once a manager ticks one.
Question: should the "BibTeX" file name a translator as a translator?
Lean: yes (🐞); five of the citation formats beside it do.
Basis: probe, 2026-12-26. <sup>[f-a21](#fn-f-a21)</sup>

### OJS

<a id="ojs3"></a>
**OJS3 — In French (Canada) and every other language without its own labels, article pages show no "Publication Facts" panel** · 🐞 · medium.
With "Publication Facts Label plugin" on, an article page read in French
(Canada) shows no Publication Facts panel, and nothing says so. The same
page in English shows it.
It is one problem with two cases. The panel takes its labels from one
file per language and stays empty when the page's language has no file
of its own:
- French (Canada) and Spanish (Mexico): the labels exist under the base
  language ("fr", "es"), and the page does not look there.
- 60 more of the 80 languages OJS ships, German, Dutch and Arabic among them: the plugin has no labels at all (read from the code).
With the proposed fix a reader of the first case sees the panel with the
base language's labels. A reader of the second sees it with English
labels, or still no panel if the team keeps to no English fallback.
Basis: probe, 2026-12-27. <sup>[f-ojs3](#fn-f-ojs3)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 corrects the counts: OJS offers 80 languages, not 78, and 60 of them, not 58, have no labels at all; the Cause, the label files of `plugins/generic/pflPlugin/pfl/locale/`, is not touched (2026-12-27)

<a id="ojs6"></a>
**OJS6 — On a journal article's PDF reader, the return arrow is announced "Return to Issue Details" but opens the article** · 🐞 · low.
On a journal article in an issue, a screen reader announces the PDF
reader's return arrow as "Return to Issue Details", but pressing it
opens the article's page. The destination is right and the label is
wrong: the arrow should announce "Return to Article Details", as it does
for an article in no issue and as the HTML reader's arrow always does.
Read from the code's history, the arrow announced "Return to Article Details" on these pages until a 2024 change to the reader.
The arrow has no visible text and no hover
tooltip, so only screen-reader users meet the wording.
The reader is the page of the "PDF.JS PDF Viewer" plugin, which is on by
default in every journal.
Basis: probe, 2026-12-26. <sup>[f-ojs6](#fn-f-ojs6)</sup>

<a id="ojs7"></a>
**OJS7 — A refused "OK" in the Publication Facts Label settings shows the saved values again, dropping every change just made** · 🐞 · low.
A journal manager fills in the "Publication Facts Label plugin" settings
window and presses "OK". When the save is refused (a Scopus or Web of
Science address in the wrong form, an index listing that cannot be
verified), the window stays open with the message, but every field
shows the value saved before: the address just typed, a box just ticked
and every other change made in the window are gone.
The stored settings are untouched. The manager has to enter everything
again, with the refused field corrected. A manager who corrects only
the refused field and presses "OK" again gets "Your changes have been
saved." while the other changes are left out.
It happens on any journal with the plugin on, at every refused "OK" but
one: an invalid society "URL" is refused before anything is sent, and the
window keeps what was typed. A refusal does not need a mistake: an index
listing is also refused when the index's server cannot be reached.
Basis: probe, 2026-12-27. <sup>[f-ojs7](#fn-f-ojs7)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 narrows "at every refused "OK"" in the Summary: an invalid society "URL" is refused in the window before anything is sent, and the window keeps the typed values; the Cause, `PflPlugin::manage()`, is not touched (2026-12-27)

<a id="ojs8"></a>
**OJS8 — A typed impossible date, or one in another format, is silently saved as another date or none** · 🐞 · medium.
An editor or manager types a date that does not exist into a date box
and presses "OK": "2030-02-30" as a review's "Review Due Date", or
"2026-99-99" as the "Start Date" in the Publication Facts Label
settings. Or they type a real date in another format than the box shows,
"11/12/2030" for "2030-11-12": the box drops the slashes and shows
"11122030". The window closes as after any save, with no error message,
but what is stored is another date ("2030-02-03"), the date that was
there before, or no date. They expect the date to be refused. For a
review, the reviewer is emailed the wrong due date.
Read from the code, the reminders follow the wrong date too.
When a reviewer is added with a due date in another format,
the invitation names the date the window prefilled. A date picked in the
calendar, or a real date typed in the format the box shows, is saved
correctly.
It was seen in a review's "Edit" window and in the "Add Reviewer" window,
on a press too, and on a journal in the "Resend Review Request" window,
the Publication Facts Label settings, an issue's "Date Published" and
"Open Access Date" and a subscription's "End Date"; on a press, in a
chapter's "Date Published".
Basis: probe, 2026-12-27. <sup>[f-ojs8](#fn-f-ojs8)</sup>
Report: refresh owed — the 3.5 drives of 2026-12-26 and 2026-12-27 saw what the Summary has "By the code": "Resend Review Request", an issue's "Date Published" and "Open Access Date" and a subscription's "End Date" (OJS), and a chapter's "Date Published" (OMP) store another date without a word; the Cause, the shared date box (`textInput.tpl`, `FormHandler.js`), is not touched (2026-12-27)

<a id="ojs9"></a>
**OJS9 — Readers opening an XML galley in the Lens reader see its TeX formulas as blanks** · 🐞 · medium · crash: script.
When a reader opens an article's XML galley, the eLife Lens reader lays
the article out, but the page's own script fails as it finishes, and the
article's formulas written in TeX never appear. A display formula leaves
only its number, such as "(1)", and an inline one leaves a gap in its
sentence. Formulas written in MathML still show, and so does the rest of
the article.
Readers lose the article's mathematics, and nothing tells them anything
is missing.
It concerns journals that publish JATS XML galleys whose formulas are in
TeX. "eLife Lens Article Viewer" is on for a new journal.
Basis: probe, 2026-12-26. <sup>[f-ojs9](#fn-f-ojs9)</sup>

<a id="ojs14"></a>
**OJS14 — A saved link to an older version's galley opens the current version, unannounced, once that galley gets a URL Path** · 🐞 · medium.
On a journal, an older version's page links each galley by the
version's ID and the galley's ID
("…/article/view/{article}/version/{version ID}/{galley ID}"), as long
as the galley has no URL Path. Once the galley is given a URL Path,
that address stops opening the older version.
The reader lands on the current version's galley with the same URL
Path, or, when the current version has none, on the article's page,
which shows the current version. Neither page says that the link named
another version. A reader following a citation or a bookmark of
version 1 reads the latest version, and neither they nor the
journal's editors are told. The address that downloads the galley is
forwarded the same way: it delivers the current version's file, or
answers "404 Not Found" when the current version has no galley with
that URL Path.
It takes an article with more than one published version, and an older
galley that now has a URL Path. The reader opens it through an ID
address: one saved before the galley got its URL Path, or one typed by
hand.
The fix, read from the code, is a few lines in the one place that forwards these addresses.
A lesser case: an editor who types the galley ID of an unpublished
version into its preview address gets "404 Not Found" once that galley
has a URL Path, unless a published version has a galley with the same
URL Path.
Basis: probe, 2026-12-26. <sup>[f-ojs14](#fn-f-ojs14)</sup>

<a id="ojs15"></a>
**OJS15 — With "eLife Lens Article Viewer" on, an issue's XML galley never opens in the Lens reader** · 🐞 · low · crash: server.
With "eLife Lens Article Viewer" on, an article's XML galley opens in
the Lens reader, but an issue's XML galley does not: the app fails on
the server as the plugin prepares the issue galley's Lens page. The
error is caught and logged, and the file is sent instead: the galley's
link under "Full Issue" on the issue's page downloads it and the browser
stays on the issue's page, as with the plugin off.
The reader gets an XML file to save in place of a page to read. A
journal gets round it by publishing the full issue as a PDF galley.
It concerns journals that publish a full issue as an XML galley; the
plugin is on by default when a journal is created.
Read from the code's history, the Lens reader showed an issue's XML galley from 2015 until a change to the plugin in 2018.
Basis: probe, 2026-12-26. <sup>[f-ojs15](#fn-f-ojs15)</sup>

<a id="ojs16"></a>
**OJS16 — The old supplementary-file address crashes on an article with a URL Path, a remote galley or a file-less one** · 🐞 · medium · crash: server.
A reader who follows a link to a supplementary file from a journal's
OJS 2 days, the journal's address followed by
"article/downloadSuppFile/" and the article's number, expects the file,
or at least the "404 Not Found" page that address gives everywhere else
(Rule 13d). Instead the app fails on the server and the browser shows an
empty page:
- on an article that has a URL Path, at every such address, with or
  without a number after the article's, whatever galleys the article has;
- on an article that has a file and also a galley with no file of its own
  (a remote galley, or one saved without an upload), when nothing follows
  the article's number.

It happens signed out, as a Reader and as the Journal Manager on a
published article. No screen links the address: it is met through an old
link or bookmark, or typed.
Basis: probe, 2026-12-30. <sup>[f-ojs16](#fn-f-ojs16)</sup>

<a id="ojs17"></a>
**OJS17 — In Hebrew or Arabic, an issue's table of contents prints page numbers on the wrong side, over covers** · 🐞 · low.
In English, an issue's table of contents starts each article's authors
under its title and puts its page numbers at the far end of the same
line. In a right-to-left language such as Hebrew, Arabic or Persian the
page numbers stay at the right instead of moving to the far left. When
the article has a cover image they are printed on top of it, and on a
dark cover they can hardly be read. Without a cover they take the place
where the authors should start, and the authors begin further in.
Read from the code, a journal can correct its own pages with a few lines in its style sheet.
It shows in the default theme, in a window 768 pixels wide or wider, and
in the same article entries on the home page, on category pages and in
search results.
Basis: probe, 2026-12-27. <sup>[f-ojs17](#fn-f-ojs17)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-26 and 2026-12-27 adds category pages to the lists the Summary names; the Cause, the default theme's `article_summary.less` and `rtl.less`, is not touched (2026-12-27)

<a id="ojs18"></a>
**OJS18 — On Hebrew and Arabic pages, an article's page range in an issue's table of contents reads backwards ("71-98")** · 🐞 · low.
No screen shows how a range is read: Hebrew and Arabic readers read it from right to left, so pages 71 to 98 should appear as "98-71", with the first page at the right, and "71-98" runs from the last page to the first.
In an issue's table of contents in the default theme, a range typed with
an ordinary hyphen appears as "71-98".
No page number is wrong.
Read from the code, a journal can correct its own pages with one rule in its style sheet, which leaves Persian pages, where usage is mixed, as they are.
Basis: probe, 2026-12-27. <sup>[f-ojs18](#fn-f-ojs18)</sup>

<a id="ojs19"></a>
**OJS19 — An older version's XML galley opens in the Lens reader with nothing saying the version is outdated** · 🐞 · low.
An older version's PDF and HTML galleys open their readers under "This is
an outdated version published on {date}. Read the most recent version."
The same version's XML galley opens in the Lens reader with no notice. A
reader with a saved link to version 1's XML is not told that a newer
version exists. On the preview of a new, unpublished version the XML
opens without the notice too, which is right there ([A13](#a13)).
Basis: probe, 2026-12-26. <sup>[f-ojs19](#fn-f-ojs19)</sup>

<a id="ojs20"></a>
**OJS20 — The "Publication Facts" panel gives this article's own "Days to publication" under "This journal"** · ❓ · minor.
The panel's second part compares "This journal" with "Other journals".
Its "Days to publication" is the number of days the article on the page
took from submission to publication: two articles of one journal read 25
and 189, both under "This journal".
Question: should it be the journal's average, or stand under "This
article"? Lean: the average (🐞), as its heading says.
Basis: probe, 2026-12-27. <sup>[f-ojs20](#fn-f-ojs20)</sup>

<a id="ojs21"></a>
**OJS21 — The panel's "Society" row reads "N/A" until the plugin's settings are saved, then is gone** · ❓ · minor.
A journal that belongs to no society shows "Society" with "N/A" while the
"Publication Facts Label plugin" settings have never been saved. After
one "OK" with the name left empty, the panel has no "Society" row. Two
journals without a society so show two different panels.
Question: should a journal without a society show one panel either way?
Lean: yes, with the row left out, as "Publisher" is on a journal with no
publisher name.
Basis: probe, 2026-12-27. <sup>[f-ojs21](#fn-f-ojs21)</sup>

<a id="ojs22"></a>
**OJS22 — On an install with a PostgreSQL database, a "Start Date" in the Publication Facts Label settings takes the box off every article** · 🐞 · medium.
A manager sets "Start Date" to leave older submissions out of the label
and presses "OK": "Your changes have been saved." shows. They expect the
"Publication Facts" box to stay on the articles submitted on or after the
date. It goes from every article's page of the journal, and nothing says
so. It is back once the date is emptied and saved.
Basis: probe, 2026-12-27. <sup>[f-ojs22](#fn-f-ojs22)</sup>

<a id="ojs23"></a>
**OJS23 — With "Publication Facts Label plugin" on, a journal whose published articles have had no reviewer shows no "Publication Facts" box, and nothing says why** · 🐞 · medium.
A manager ticks the plugin and reads "The plugin "Publication Facts Label
plugin" has been enabled.", but no article's page of the journal has the
box, and no message says why. It happens while no published article in a
section that is peer-reviewed has had a reviewer assigned: on a new
journal, and on one that reviews its articles outside OJS. One reviewer
assigned to one such article brings the box on, on the articles without a
reviewer too.
Basis: probe, 2026-12-27. <sup>[f-ojs23](#fn-f-ojs23)</sup>

<a id="ojs24"></a>
**OJS24 — "Most read articles by the same author(s)" for an author with one name lists everyone with that given name** · ❓ · minor.
On the page of an article by "Plato", a contributor with no family name,
the list holds the articles of "Plato Smith" beside Plato's own. The
other way round it does not: on Plato Smith's page Plato's articles are
not listed.
Question: should an empty family name match only an empty one? Lean: yes
(🐞); the heading says "by the same author(s)".
Basis: probe, 2026-12-27. <sup>[f-ojs24](#fn-f-ojs24)</sup>

<a id="ojs25"></a>
**OJS25 — A page link under either list of recommendations opens the article at its top and resets the other list** · ❓ · minor.
Pressing "2" under "Most read articles by the same author(s)", or "Next"
under "Similar Articles", opens the article's page again at its top. The
reader has to scroll down to the list to see its second page, and the
other list is back on its first.
Question: should the page open at the list? Lean: yes (🐞); the address of
the author list's page links already names it.
Basis: probe, 2026-12-27. <sup>[f-ojs25](#fn-f-ojs25)</sup>

<a id="ojs26"></a>
**OJS26 — "Similar Articles" matches a number among the keywords against article numbers** · ❓ · minor.
On the page of an article with the keyword "survey 358", "Similar
Articles" lists the article whose number is 358, which shares nothing
with it.
Question: should a number in a keyword match an article's number? Lean:
no (🐞); a reader sees an unrelated article offered as similar.
Basis: probe, 2026-12-27. <sup>[f-ojs26](#fn-f-ojs26)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preview of a new version also calls itself outdated** · 🐞 · low.
Previewing a new, unposted version of a posted preprint shows "This is
a preview and has not been published. View submission" and under it
"This is an outdated version published on {date}. Read the most recent
version." Until a "Date Posted" is saved on the new version, {date} is
the day of the preview; after that it is the saved date. The version is
not outdated; it is the next one, and "most recent version" leads to the
posted version's page. A journal's preview page shows the preview notice
alone; the PDF viewer opened from a journal's or a preprint server's
preview still carries an outdated banner. The editor or author checking
the new version is told it is outdated and already published; readers
never see the line.
Basis: probe, 2026-12-26. <sup>[f-ops1](#fn-f-ops1)</sup>

<a id="ops2"></a>
**OPS2 — A URL Path cuts the rest of an ID address** · 🐞 · high.
Once a preprint has a URL Path, an address that uses its ID forwards to
the URL Path address but drops what came after the ID. A galley's ID
address opens the preprint's page. Version 1's address answers "404 Not
Found", unless the version's ID equals the ID of one of the preprint's
galleys. Then it opens that galley's PDF reader (a galley of the current
version), or the current version's page with no "outdated version" notice
(a galley of an older one), so a reader following a citation of version 1
reads version 2 without being told.
The current version's galleys that download rather than opening in a
reader (an HTML file, any other non-PDF file; a PDF too when the "PDF.JS
PDF Viewer" plugin is off) pass through such an address, so on that
preprint their links answer "404 Not Found" instead of the file. The same
galleys on an older version's page download. A PDF opens in its reader,
whose "Download" works. A journal keeps the rest of the address.
Basis: probe, 2026-12-26. <sup>[f-ops2](#fn-f-ops2)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-26 corrects two sentences of the Summary: only the current version's non-PDF galleys answer "404 Not Found", the same galleys on an older version's page download; and version 1's ID address, when its ID equals a galley's, opens that galley's PDF reader if the galley is the current version's, and the current version's page only if it is an older one's; the Cause, the redirect in `PreprintHandler::initialize()`, is not touched (2026-12-26)

<a id="ops3"></a>
**OPS3 — A galley's ID address stops working** · 🐞 · high.
Once a galley has a URL Path, its old ID address answers "404 Not
Found", so a link shared before the URL Path was set breaks. A journal
forwards the ID address to the URL Path address, though an older
version's galley lands on the current version's ([OJS14](#ojs14)).
After the ID of a preprint that has a URL Path itself, any galley
address, a right one included, opens the preprint's page instead
([OPS2](#ops2)).
Basis: probe, 2026-12-26. <sup>[f-ops3](#fn-f-ops3)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-26 narrows the Summary's last paragraph: a galley's own ID address answers "404 Not Found" after the preprint's URL Path, or after its ID while it has none; after the ID of a preprint with a URL Path it opens the preprint's page; the Cause, `PreprintHandler::initialize()`, is not touched (2026-12-26)

<a id="ops4"></a>
**OPS4 — No HTML or XML reader on a preprint server** · ✅ · —.
A preprint server installs neither "HTML Article Galley" nor "eLife Lens
Article Viewer", so an HTML or XML galley downloads where a journal shows
it in a reader. Intended: the application ships that way.
Basis: probe, 2026-12-26. <sup>[f-ops4](#fn-f-ops4)</sup>

<a id="ops5"></a>
**OPS5 — On a preprint server's PDF reader, the return arrow is announced as the code "##article.return##"** · 🐞 · low.
The return arrow at the top left of the PDF reader page has no visible
text; on a preprint server a screen reader announces it as the code
"##article.return##". On a journal the same arrow is announced "Return
to Issue Details" or "Return to Article Details".
A blind reader cannot tell where the arrow leads. The arrow works and
opens the preprint's page. It has no hover tooltip, so sighted readers
never see the code.
The code is announced on every preprint's PDF, in every language the
server offers, English included.
Read from the code, OPS's language files lack the `article.return` text that the PDF viewer template, shared with OJS, reads; the fix is in OPS.
Basis: probe, 2026-12-26. <sup>[f-ops5](#fn-f-ops5)</sup>

<a id="ops6"></a>
**OPS6 — Preprint lists never show a preprint's DOI, though the preprint's own page does** · 🐞 · low.
Each preprint's entry in a preprint server's lists has a "DOI:" line,
meant to show the preprint's DOI as a link. It never appears, even for a
preprint whose own page shows "DOI:". Readers browsing the lists see no
DOI; the preprint's own page still shows it.
The lists are the home page's "Latest preprints", "Archives", section
and category pages, and search results.
Read from the code, it applies to every server that uses OPS's own list template; the default theme was driven.
Basis: probe, 2026-12-27. <sup>[f-ops6](#fn-f-ops6)</sup>

<a id="ops7"></a>
**OPS7 — The keywords label is a raw code in French** · 🐞 · low.
A preprint page shown in French or Spanish labels its keywords with a raw
code: "##preprint.subject## : marée, eau" in French (Canada),
"##preprint.subject##: tide, alpha" in Spanish. The English page reads
"Keywords:", and a journal's pages read "Mots-clés :" and "Palabras
clave:". A French or Spanish reader sees a code where the label should
be; the keywords themselves show. A preprint server's site list of
languages marks French (Canada) as one that may be incomplete (Rule 21a);
it does not mark Spanish. French (Canada) and Spanish were walked.
Read from the code, French (France), Catalan, Croatian, Finnish, Indonesian, Norwegian Bokmål and Portuguese show the same code.
Basis: probe, 2026-12-26. <sup>[f-ops7](#fn-f-ops7)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-26 walked Spanish, which the Summary has "By the code": the keywords label reads "##preprint.subject##: tide, alpha" on a Spanish preprint page, a language the site's list does not mark incomplete; the Cause, the empty `preprint.subject` in OPS's `locale.po` files, is not touched (2026-12-26)

<a id="ops8"></a>
**OPS8 — The French PDF reader's browser tab reads a raw code** · 🐞 · low.
On a page shown in French, the PDF reader's browser tab reads
"##article.pageTitle##" where a journal's reads "Vue de {title}" and
the English page "View of {title}". The tab, and a bookmark made from it,
does not name the preprint. French (Canada) was walked.
Read from the code, French (France), Spanish, Catalan, Croatian, Finnish, Indonesian, Norwegian Bokmål and Portuguese show the same code.
Basis: probe, 2026-12-26. <sup>[f-ops8](#fn-f-ops8)</sup>

<a id="ops9"></a>
**OPS9 — A click on a cover beside its summary text opens nothing, in a journal's issue page and a server's lists** · 🐞 · low.
On a preprint server's lists ("Archives", the home page's "Latest
preprints", section, category and search pages), a preprint's cover
image sits to the right of its author line, keywords and "Downloads …
Posted" line. On a screen 768 px wide or wider, a click or tap on the
cover beside those lines does nothing. The dead band runs from just
under the title to just under the "Downloads" line. On a square cover
that is about half when the preprint has a subtitle and keywords, and
about a quarter, near the top, when it has neither; a low, wide cover
opens the preprint only beside the title. Above and below the band the
cover opens the preprint.
A journal's issue page and its other article lists do the same in the
row of the author line, about an eighth of a square cover's height, and
its search results in the row of the date under it too, together nearly a
quarter.
The title and the rest of the cover still open the page, so readers get
there with a second click.
Basis: probe, 2026-12-27. <sup>[f-ops9](#fn-f-ops9)</sup>
Report: refresh owed — the 3.5 drive of 2026-12-26 and 2026-12-27 corrects the Summary's "about the middle half": the band is about half of a square cover beside a subtitle and keywords, about a quarter without them, and nearly all of a low, wide cover; and on a journal's search results the date's row is dead beside the author line's; the Cause, the styles of the summary's text block and cover, is not touched (2026-12-27)

<a id="ops10"></a>
**OPS10 — A preprint's page requested with a user's API key fails** · 🐞 · minor · crash: server.
An application that requests a preprint's page, one of its galleys, a
galley's download address or an older version's address with a user's API
key in the header `Authorization: Bearer {API key}` expects what that user
may open, as a journal gives it (Actors & permissions, under the table).
On a preprint server the app fails on the server instead: the answer is
an error with no text, for which Chrome shows its own page, "This page
isn’t working", "HTTP ERROR 500". It happens whoever owns the key (the
Journal Manager, the submission's Author, a Reader), with a value that is
no key at all, and whether the preprint is posted or not, so even a
posted preprint's page fails.
No screen sends the header, so readers and editors in the browser never meet it.
An application that uses an API key to fetch preprints gets nothing, and
nobody gains access.
Basis: probe, 2026-12-26. <sup>[f-ops10](#fn-f-ops10)</sup>

<a id="ops11"></a>
**OPS11 — On a phone, a preprint with many galleys pushes its last links out of the window on a server's lists** · 🐞 · low.
On a preprint server's home page, "Archives" and section pages, a
preprint's galley links stand in one row that never wraps. In a window
375 px wide, a preprint with six galleys makes the page 571 px wide, and
the last links are reached only by scrolling sideways. One or two galleys
fit. In Arabic and Hebrew the row sticks out at the left in a window
768 px wide too. The reader expects the links to go on in a second row,
as they do on a journal's lists.
Basis: probe, 2026-12-27. <sup>[f-ops11](#fn-f-ops11)</sup>

### Retired

<a id="a1"></a>
**A1 — In any language but English, readers and editors see a raw translation key in place of every version's name and number** · ✅ · retired. Not on this version.

<a id="a2"></a>
**A2 — An older version's PDF opens a reader with no document, and its "Download" gets no file** · ✅ · retired. Fixed upstream (pkp/pdfJsViewer#84, for pkp/pkp-lib#13694).

<a id="a11"></a>
**A11 — Keywords on an article, book or preprint page can appear in another order than the editor typed** · ✅ · retired. Fixed upstream (pkp/pkp-lib#9906).

<a id="a15"></a>
**A15 — In Japanese, every "Versions" entry reads a raw translation key, with no date or version name** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a16"></a>
**A16 — Withdrawn from this register** · ✅ · retired. Kept outside this repo.

<a id="a18"></a>
**A18 — An item published on the 1st of a month, or dated in a later month, shows an empty "Downloads" chart** · ✅ · retired. Not on this version.

<a id="ojs1"></a>
**OJS1 — Readers got no other citation format or citation download on an article published outside a published issue** · ✅ · retired. Not on this version.

<a id="ojs2"></a>
**OJS2 — Publication Facts Label settings always warn "Funding Plugin Not Present", for a plugin that no longer exists** · ✅ · retired. Not on this version.

<a id="ojs4"></a>
**OJS4 — With "Recommend Articles by Author" on, article pages never show "Most read articles by the same author(s)"** · ✅ · retired. Not on this version.

<a id="ojs5"></a>
**OJS5 — With the Publication Facts Label plugin on, no article page shows the "Publication Facts" panel** · ✅ · retired. Not on this version.

<a id="ojs10"></a>
**OJS10 — With "Recommend Similar Articles" on, article pages never show "Similar Articles"** · ✅ · retired. Not on this version.

<a id="ojs11"></a>
**OJS11 — The IEEE citation shown first opens with the number "[1]"** · ✅ · retired. Not on this version.

<a id="ojs12"></a>
**OJS12 — A review marked "Publicly Show Reviewer Comments" never shows on the published article's page** · ✅ · retired. Not on this version.

<a id="ojs13"></a>
**OJS13 — "Similar Articles" would leave out an article that shares only some of the keywords** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-26: OJS
`f773b2bdae`, OPS `a01504111a` and OMP `2b54ca0344`, each with lib/pkp
`f8d3de8bd3`; the plugins at citationStyleLanguage `6d955e1`, pdfJsViewer
`5f50a70`, lensGalley `fe8470f` and pflPlugin `92ce403`. The two apps'
landing pages are app-side copies, so a shared claim was driven on both.
The body and the register were driven line by line on this version on
2026-12-26 and 2026-12-27, on scratch journals, preprint servers and
presses (PostgreSQL, PHP 8.3), each part at least twice, the runs
agreeing. A "Live-probed" line of those two days says what that drive
showed; a note without one carries claims that held as they stood. The
drive's scripts are kept as `K1/k1.js` to `K6/k6.js` in
`lines/stable-3_5_0/shared/playwright/checks/U13-stable-3_5_0/`.
The older walks and probes were made on other installs, and those that
name an OJS or OPS commit on this version; they stay as the history of a
claim. The issue reports cited name the commits each was walked on.

<a id="fn-a"></a>
**a** — The page: OJS `templates/frontend/pages/article.tpl` with
`templates/frontend/objects/article_details.tpl`, served by
`pages/article/ArticleHandler.php`; OPS `templates/frontend/pages/preprint.tpl`
with `templates/frontend/objects/preprint_details.tpl`, served by
`pages/preprint/PreprintHandler.php`. No lib/pkp class is shared between
the two handlers. The blocks other features describe are rendered by the
same templates (contributors, data availability, pubIds, license). OPS's
relation notice: `preprint_details.tpl`,
`relationStatus == PUBLICATION_RELATION_PUBLISHED`, texts `publication.relation.published`
and `publication.relation.vorDoi`; left to *Preprint relations*. OMP's
book page is `pages/catalog/CatalogBookHandler` with `monograph_full.tpl`,
the counterpart feature. Neither template prints a plain language
summary, a funding statement, funders, an article number, reader
comments, a link to the article's JATS XML, a Crossmark button or a "Cited
by" block, and no bundled plugin adds one.

<a id="fn-b"></a>
**b** — Access: `ArticleHandler::initialize()` answers
`NotFoundHttpException` when no submission matches, and when the requested
publication is not `STATUS_PUBLISHED` and the user is absent or fails
`Repo::submission()->canPreview()`. `lib/pkp/classes/submission/Repository.php::canPreview()`
refuses unless the submission's stage is Copyediting or Production, then
admits the roles of `_roleCanPreview()` (manager, sub-editor, assistant,
subscription manager) and the submission's author. `ArticleHandler::authorize()`
adds `OjsJournalMustPublishPolicy` ("This journal does not publish its
content online." under publishing mode none) and galley access runs through
`ArticleHandler::userCanViewGalley()` (subscriptions, purchases, the
journal's article-access restriction: *Subscriptions & open access
control*). OPS: `PreprintHandler::initialize()`, `OpsServerMustPublishPolicy`,
`PreprintHandler::userCanViewGalley()` (published, or `canPreview()`); a
preprint's submission sits in Production from the start. The page has no
per-user content. `view()` and `download()` send no mail; they fire
`UsageEvent` only. The closed journal: `manager.setup.restrictSiteAccess`
"Users must be registered and log in to view the journal site." (OPS "…to
view the server site.") and the context's enabled flag. The API key:
`ArticleHandler::authorize()` and `PreprintHandler::authorize()` read an
`Authorization: Bearer {key}` header and pass the decoded key to
`setApiToken()`, so the request runs as the key's owner; OPS's decoding
call fails (note f-ops10).

<a id="fn-q1"></a>
**q1** — Live-probed 2026-12-26, OJS and OPS (`K1/k1.js`, parts
`levels`, `same`, `closed`): the current page and an older version's
carried the visitor's headings, blocks, links, notices and dates for a
Reader, the author, another author, an assigned and an unassigned Section
Editor (Moderator), a Reviewer and a Copyeditor {OJS}, an Editorial Board
Member {OPS}, the manager and the Site Administrator. On a journal closed
to visitors and on one not enabled, the page, a galley and a download each
led a visitor to "Login"; the Reader, the author, the manager and a user
with a role only in another journal read them.

<a id="fn-q17"></a>
**q17** — Live-probed 2026-12-26 (`K1/k1.js`, part `keys`), requests
with an `Authorization: Bearer` header and no session. OJS: the manager's
and the author's key opened an unpublished article's page under the
preview notice, its galley, its download and a published article's new
version; the Reader's key and no key got "404 Not Found"; every key opened
a published page, galley and older version. A value that is no key got the
same short page at eight addresses, its sentence read on the published
article's. OPS: every request with a header failed (note f-ops10).

<a id="fn-c"></a>
**c** — Parts of the page, `article_details.tpl` / `preprint_details.tpl`
in template order. Breadcrumb `frontend/components/breadcrumbs_article.tpl`
(`common.homepageNavigationLabel` "Home", `navigation.archives`
"Archives", the issue's `getIssueIdentification()`, the section title)
and `breadcrumbs_preprint.tpl` ("Home", the section title);
`navigation.breadcrumbSeparator` "/". DOI: `doi.readerDisplayName` "DOI"
through `semicolon` "{$label}: ", link `doiObject->getData('resolvingUrl')`;
OJS reads the object of `$article->getCurrentPublication()` whichever
version is shown, OPS that of the shown `$publication`. Keywords: OJS
`article.subject`, OPS `preprint.subject`, both "Keywords",
`getLocalizedData('keywords')` joined by `common.commaListSeparator`;
`PKP\publication\DAO::setControlledVocab()` reads them through
`Repository::getBySymbolic()`, ordered by `seq` since pkp/pkp-lib#9906
(`c9944f479a`, 2026-12-07); OPS's `locale/fr_CA/locale.po` holds
`preprint.subject` with an empty translation (OPS7). Abstract: OJS
`article.abstract`, OPS `common.abstract`, both "Abstract". Cover:
`coverImage`, else (OJS only) the issue's cover linked to
`issue/view/{bestIssueId}`. Issue block (OJS): `issue.issue` "Issue",
`section.section` "Section", `category.category` "Categories" (lib/pkp),
each `getLocalizedTitle()`, linked to `catalog/category/{path}`; OPS builds
"{parent} > {title}" in `PreprintHandler::view()`, linked to
`preprints/category/{path}` under `category.categories` "Categories" (app
key). Every part is wrapped in an `{if}` on its data. "License" shows
while the journal has license terms or the version a "License URL"; seen
2026-12-24 (OJS and OPS,
`lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K4/k4.js`
and `K6/k6.js` beside it): with "License URL" empty the page printed no
copyright line, though holder and year were filled. Localized texts come
from `getLocalizedData()`, which reads the visitor's locale first.

<a id="fn-q18"></a>
**q18** — Live-probed 2026-12-26, OJS and OPS (`K2/k2.js`, parts
`versions`, `doi`): "tide, current, alpha" kept its typed order on the
page, on the older version's and after a reopening of the form; on
2026-12-27 (`K6/k6.js`) under "Latest preprints" and on "Archives" too,
version 2 published or not. A French page read "marée, eau" where the
version has French keywords, and the English ones where it has none, on the
page and in the lists. Of two versions the older page showed its own
keywords and categories. A preprint's two pages each showed their own DOI
and no line without one; a journal's two showed the current version's,
also where the first has none.

<a id="fn-q6"></a>
**q6** — Live-probed 2026-12-26, OJS and OPS (`K2/k2.js`, parts `parts`,
`copy`): every part stood in the order of the Fields, on a full and on a
minimal article; the issue's cover showed, linked to the issue, on the
article without one of its own; the server read "Science > Physics", the
journal "Physics"; the breadcrumb of a preview with no issue read "Home /
Archives / Articles". "Publication Facts" stood above "How to Cite" in
every run. Nothing in the code fixes the order of the two: both plugins
print into the same hook, in the order `VersionDAO::getCurrentProducts()`
returns them, and it sorts by nothing. No test asserts it.

<a id="fn-d"></a>
**d** — PDF reader: `plugins/generic/pdfJsViewer/PdfJsViewerPlugin.php`
(the same commit in OJS and OPS), `submissionCallback()` on
`ArticleHandler::view::galley` and `PreprintHandler::view::galley` for a
galley whose file type is `application/pdf`; `templates/display.tpl`:
return link to `parentUrl` (the article's unversioned view) with
screen-reader text `issue.return` "Return to Issue Details" whenever the
page has an issue, else `article.return` "Return to Article Details" (both
OJS app keys; OPS has neither, OPS5; OJS6), title link,
`common.download` "Download" with `common.downloadPdf` "Download PDF" for
screen readers, the pdf.js viewer in an iframe; the outdated notice
`submission.outdatedVersion` when `!isLatestPublication`; browser title
`article.pageTitle` "View of {$title}", which OPS's French locale lacks
(OPS8).
Live-probed 2026-11-09 (Fields, the PDF reader page), OJS and OPS
(pdfJsViewer `99a7b13`, PDF.js 6.4.299), on PKP's test dataset, signed out
and as dbarnes, two runs (kept script
`shared/playwright/checks/U13/H09/h09.js`): the toolbar held "Manage
pages" (it opens the thumbnail sidebar), "Find in Document", "Previous
Page", "Next Page", "Page", "Zoom Out", "Zoom In", "Zoom", "Highlight",
"Text", "Draw", "Add or edit images", "Print", "Save" and "Tools". "Find
in Document" with "Dummy" typed and Enter read "1 of 1 match". "Highlight"
pressed and dragged over the line drew one highlight; the return arrow then
raised one `beforeunload` prompt and opened the article's page, and "PDF"
pressed again showed the PDF with no highlight. Signed out, "Tools" ›
"Open" given a one-page PDF from disk drew it in the viewer, the bar above
keeping the galley's title and "Download".

<a id="fn-e"></a>
**e** — Galley lists: `ArticleHandler::view()` / `PreprintHandler::view()`
skip a galley with neither `urlRemote` nor a file, put remote galleys and
files of `GenreDAO::getPrimaryByContextId()` (enabled, not dependent, not
supplementary) in `primaryGalleys`, files of
`GenreDAO::getBySupplementaryAndContextId(true)` in `supplementaryGalleys`,
and drop the rest; screen-reader headings `submission.downloads`
"Downloads" and `submission.additionalFiles` "Additional Files". Default
components and their flags: `registry/genres.xml` (both apps). Link text
`Galley::getGalleyLabel()`, which appends " ({language name})" when the
galley's locale is not the UI locale. Link addresses:
`frontend/objects/galley_link.tpl` (app copies): OJS `publication.urlPath`
or the article number, then `getBestGalleyId()`, and
`{bestId}/version/{publicationId}/{galley}` for a publication other than
the current one; OPS the same through `getBestId()`. HTML reader (OJS
only): `plugins/generic/htmlArticleGalley/HtmlArticleGalleyPlugin.php`
for `text/html`, `templates/display.tpl` (return link `article.return`,
title from `$article->getCurrentPublication()`, iframe on the `download`
op with `inline=true`, versioned for an older publication, notice dated
with `dateFormatLong`); `articleDownloadCallback()` echoes the galley's
HTML, its links to dependent files rewritten by `_getHTMLContents()`. Lens
(OJS only): `plugins/generic/lensGalley/LensGalleyPlugin.php` for
`application/xml` and `text/xml`, `templates/articleGalley.tpl` inside the
journal's `frontend/components/header.tpl`; its `display.tpl` loads
MathJax 3 from a public CDN (OJS9). Anything else: no plugin claims the
hook, `view()` redirects to the `download` op and
`PKPFileService::download()` sends the file with
`Content-Disposition: attachment`. Remote: `redirectUrl(urlRemote)` in `view()` and
`download()`. `ArticleHandler::download()` answers 404 to a trailing part
that is neither the galley's file nor one of its dependent files: walked
2026-10-14, OJS, on an HTML galley naming a picture nobody uploaded
([docs/issues/U64-OJS2-html-galley-missing-file-counts-view.md](../../../../docs/issues/U64-OJS2-html-galley-missing-file-counts-view.md)).

<a id="fn-q7"></a>
**q7** — Live-probed 2026-12-26, OJS and OPS (`K3/k3.js`, parts `lists`,
`flags`): the two lists, their link texts, addresses and headings; "Draft",
the galley with no file, not listed, its typed address "404 Not Found"; a
component of the journal's own, "Field Notes", among the main galleys. With
"Data Set" made dependent and its supplementary box left ticked, "Data"
stayed under the additional files; with the dependent box alone it was
gone; with neither it was a main galley. Before "Save Order" a galley added
on screen stood first in one run and second in the other; after it the page
followed the "Galleys" page.
Live-probed 2026-12-27 (`K6/k6.js`, part `lists`): the issue's table of
contents and "Current Issue" listed the main galleys alone; "Latest
preprints", "Archives" and a section page all six, "Draft" answering "404
Not Found"; search results and category pages none.

<a id="fn-f"></a>
**f** — Addresses: `ArticleHandler::initialize()`: a digit-only path is
looked up by number, anything else by `Repo::submission()->getByUrlPath()`;
when `getBestId()` differs from the requested path it redirects to
`[$currentUrlPath, ...$args]`; a `version` sub-path picks the publication
by its id, cast to an integer, and an id matching no publication of the
article answers 404; the galley is matched by `getBestGalleyId()`, a
digit-only galley path matching a galley's number redirects to its best id,
a galley found only in another published publication redirects to the
article's view, and anything else is `NotFoundHttpException`. That galley
redirect builds `[$submission->getBestId(), $galley->getBestGalleyId()]`,
so it drops a `version/{id}` part and a trailing file id, and
`getBestGalleyId()` then names the current version's galley of that URL
Path (OJS14). OPS `PreprintHandler::initialize()`: the redirect builds
`$newArgs = $args; $newArgs[0] = $currentUrlPath;` after the path was
shifted off `$args` (OPS2); no digit-only galley redirect (OPS3).
Notices: `submission.viewingPreview` "This is a preview and has not been
published. <a href="{$url}">View submission</a>" with `url` →
`dashboard/editorial?workflowSubmissionId={id}` (A5);
`submission.outdatedVersion` "This is an outdated version published on
{$datePublished}. Read the <a href="{$urlRecentVersion}">most recent
version</a>." OJS chains the two with `{elseif}`; OPS tests them separately
(OPS1). An older publication's page also gets
`<meta name="robots" content="noindex">` and a canonical link to the current version. The
version addresses that answer "404 Not Found" were driven for
[Publish, schedule & versions](U49-publish-schedule-and-versions.md), its
Rule 11, on 2026-12-23.

<a id="fn-q2"></a>
**q2** — Live-probed 2026-12-26, OJS and OPS (`K1/k1.js`, parts `addr`,
`older`): "/version/999999", another article's version id, "/version/abc"
and "/version" alone answered "404 Not Found"; the current version's own
address showed the article. With version 2 dated before version 1, and
with version 1 unpublished and published again last, the article's address
kept showing version 2. The URL Path of an unpublished version 3, on an
article with two published versions and no path, already forwarded to the
number address, and took its place once the version was published; that
path forwarded to version 4's once version 4 was published with another; in
capitals it answered "404 Not Found". From the number address a journal
kept the galley and version parts; a preprint server lost them (OPS2).
Test run 2026-12-27, OJS and OPS, and by hand the same day, on an article
never published, in Production with a URL Path: "Preview" opened the URL
Path address, and the number address forwarded there for the Journal
Manager, under the preview notice; the visitor and the Reader got "404 Not
Found" at both. By hand, OJS, a new version with a path, unpublished: an
article published with no path stayed at its number, one published at
"old-path" stayed there, and each new path forwarded to that address.
`PKPSubmission::getBestId()`, which both apps' `initialize()` compares the
typed path with, reads the current publication's `urlPath`: the highest
numbered published one's, or the highest numbered one's when none is
published (`getCurrentPublicationIdByPublications()`).

<a id="fn-q3"></a>
**q3** — Live-probed 2026-12-26, OJS and OPS, the refusals of A5 on OMP
too (`K1/k1.js`, parts `levels`, `offered`, `newver`, `several`,
`refused`, `assigned`, `fromcopy`, `noroleadmin`), each address typed
signed out and as every role. In Submission and Review everyone got "404
Not Found". "Preview" stood in the workflow's header for the manager, the
Site Administrator, and the Section Editor and the Copyeditor assigned;
beside a published version the header offered "View" and the version page
kept "Preview". A Site Administrator left with Reader alone in the journal
got "404 Not Found". "View submission" opened the current stage; "Title &
Abstract" for an article scheduled or published from Production, a new
version's preview and a declined preprint; "Copyediting" for one scheduled
or published from there. An Editorial Board Member assigned to a preprint
got "Error" while the role's "Production" box was unticked, as it is on a
new server, and the workflow once it was ticked. A saved date brought the
"Published" ("Posted") line; "Versions" stood under it with two or more
other versions published.

<a id="fn-q20"></a>
**q20** — Live-probed 2026-12-26 (`K1/k1.js`, part `newver`;
`K2/k2.js`, part `versions`): the server's preview of a new version carried
both notices, the second dated the day of the visit, then the saved date;
the journal's carried the preview notice alone.

<a id="fn-q4"></a>
**q4** — Live-probed 2026-12-26, OJS and OPS (`K2/k2.js`, part
`versions`): the older page read "This is an outdated version published on
2024-03-01. Read the most recent version.", the link opening the article's
address; its heading was the old title and its browser tab the new one, as
was the tab of the older version's HTML reader {OJS}. The PDF reader's tab
named the older version.

<a id="fn-g"></a>
**g** — Dates and versions: `firstPublication` is the publication with the
earliest `datePublished` among all of the submission's publications, one
with no date counting as the earliest (`ArticleHandler::view()`,
`PreprintHandler::view()`); the template formats an empty date through
`new Carbon(null)`, the moment of the visit
(`PKPTemplateManager::smartyDateFormat()`). `submissions.published`
"Published" (OJS app) / "Posted" (OPS app); `submission.updatedOn`
"{$datePublished} — Updated on {$dateUpdated}"; `submission.versions`
"Versions", printed while `count(getPublishedPublications()) > 1`; entries
`submission.versionIdentity` "{$datePublished} ({$version})" over
`array_reverse(getPublishedPublications())`, `version` the publication's
number, the shown one unlinked, the current one to the plain address,
others to `version/{id}`. The whole block hangs on the shown version's
`datePublished`. OPS label line: `common.publication` "Preprint",
`navigation.breadcrumbSeparator`, `publication.version` "Version
{$version}". The issue's "Remove": `TocGridHandler::removeArticle()`
unpublishes each published or scheduled publication assigned to that
issue. Driven on 2026-12-23 for
[Publish, schedule & versions](U49-publish-schedule-and-versions.md) (its
Rules 9a, 11, 11a and A6; notes there): the line with a version in
preparation, the day of the visit first; the line and the missing
"Versions" list after "Unpublish" on the first of two versions; the
entries "{date} ({number})".

<a id="fn-q21"></a>
**q21** — Live-probed 2026-12-26, OJS and OPS (`K2/k2.js`, parts
`versions`, `dates`): "Published 2024-03-01", then "Published 2024-03-01 —
Updated on 2025-06-10". With an undated new version made, the first date
was the day of the visit on every published version's page, also with one
version published ("Published 2026-12-26 — Updated on 2024-03-01"), on an
install set to Pacific/Pago_Pago that zone's day. A later date saved on it
brought "Published 2024-03-01" back; an earlier one, 2023-01-10, took the
first place. With the first of two versions unpublished: "Published
2024-03-01 — Updated on 2026-12-26", no "Versions", its own address "404
Not Found"; the first issue's "Remove" did the same.

<a id="fn-q5"></a>
**q5** — Live-probed 2026-12-26, OJS and OPS (`K2/k2.js`, parts
`versions`, `lang`): no "Versions" with one version; "2026-12-26 (3)",
"2026-12-26 (2)", "2024-03-01 (1)" with three, a draft not listed, each
kind of entry pressed; the label lines "Preprint / Version 1" to "Version
3" and, in French, "Prépublication / Version 1"; French title and abstract
where the version has them, the English ones where not.

<a id="fn-q8"></a>
**q8** — Live-probed 2026-12-26, OJS and OPS (`K3/k3.js`, parts `open`,
`plugins`): each kind of galley pressed signed out, and again with its
plugin off. The Lens reader filled the window: no journal header, no return
arrow, no "Download", its only links the author's name, "Contents" and
"Info"; its text and MathML showed, its TeX formulas did not (OJS9).
"Reading notes one.txt" was saved as "Reading+notes+one.txt". The PDF
reader's tab left the subtitle out; the HTML reader's read "View of
{title}: {subtitle} | {journal}", "Vue de …" in French. The return arrow
read "Return to Issue Details" on an article in an issue, "Return to
Article Details" on a preview with none, and "##article.return##" on the
server.

<a id="fn-q9"></a>
**q9** — Live-probed 2026-12-26, OJS and OPS (`K3/k3.js`, part
`versions`): the older version's PDF, three pages against the current one's
two, showed and downloaded; the notice read "2024-03-01" in the PDF reader
and "March 1, 2024" in the HTML reader; the HTML reader's bar carried the
current title; the older version's XML opened with no notice (OJS19). A
picture and a style sheet nobody uploaded answered "404 Not Found".
Walked 2026-10-04 (Rule 12a; A13), OJS and OPS, a new version made with
"Create New Version" and opened with "Preview": its PDF reader read "This
is an outdated version published on . Read the most recent version." on
both, and OJS's HTML reader "This is an outdated version published on
October 4, 2026. Read the most recent version.", the day of the walk (note
f-a13).

<a id="fn-q10"></a>
**q10** — Live-probed 2026-12-26, OJS and OPS (`K3/k3.js`, part `addr`):
each galley's number, URL Path and a made-up one, typed after the article's
number, after its URL Path and after each version's address. The number of
a current galley without a URL Path, after an older version's address,
opened the article's page. On the server, after the number of a preprint
that has a URL Path, every galley address opened the preprint's page.
Live-probed 2026-10-23 (Rule 13c; OJS14), OJS, two runs, PKP's default
test dataset, signed out and as `dbarnes`: submission 1 has one version
published (galley 1, no URL Path) and one not (galley 2, URL Path "pdf").
As `dbarnes`, `…/article/view/1/version/2/2` was redirected to the
article's address with "/pdf" and no version part, which answered "404 Not
Found"; `…/version/2/pdf`, the link the preview page carries, opened the
unpublished version's PDF reader (Rule 12a); signed out, both answered
"404 Not Found" at the version address.

<a id="fn-h"></a>
**h** — "How to Cite": `plugins/generic/citationStyleLanguage/CitationStyleLanguagePlugin.php`
(the same commit in OJS and OPS): `register()` hooks `ArticleHandler::view`
and `PreprintHandler::view` to `getTemplateData()`, and
`Templates::Article::Details` to `addCitationMarkup()`, which appends
`templates/citationblock.tpl` at the end of the OJS side column; OPS prints
its own copy inline in `preprint_details.tpl` (`{if $citation}`). Styles:
`getCitationStyles()` with APA `isPrimary`; downloads
`getCitationDownloads()`. Headings `submission.howToCite` "How to Cite",
`submission.howToCite.citationFormats` "More Citation Formats",
`submission.howToCite.downloadCitation` "Download Citation". The format
links carry `data-json-href`; `js/articleCitation.js` fetches it and
replaces `#citationOutput` (`role="region"`, `aria-live="polite"` in both
templates), restoring the old citation silently when the fetch fails.
`getCitation()` reads the context as it is now: `container-title` the
journal's name, `container-title-short` its abbreviation, else its
acronym, both in the journal's primary language, `publisher-place` the
plugin's `publisherLocation`; then volume and issue, section, pages,
authors, URL, DOI, `issued` (the shown version's date) and `original-date`
(the first published version's, set only when its `datePublished` differs
from the shown version's). `downloadCitation()` names the file
`urlencode(substr(title, 0, 60))` plus the format's extension;
`templates/citation-styles/ris.tpl` formats its dates with
`date_format:"%Y/%m/%d"`, which `smartyDateFormat()` hands to
`Carbon::translatedFormat()`, printing the "%" (A8). Formats and downloads come from `pages/CitationStyleLanguageHandler.php`.

<a id="fn-q11"></a>
**q11** — Live-probed 2026-12-26, OJS and OPS (`K4/k4.js`, parts
`formats`, `masthead`, `doi`), the eleven formats and both files read
signed out on each case: a title with a subtitle, two versions a year
apart, two within one year, two on one day, an article with a DOI, and a
renamed journal with and without an abbreviation. "ACS", and "ACM" on a
journal, end with the DOI though they print no address; the RIS file gives
the DOI in its address line, the "BibTeX" file both. "MLA" prints the first
year after the title ("“{title}”. 2024."). File names: a plain English
title cut at 60 characters; "Études+&+relevés_+the+Zostera+meadows+of+Pårup,+their+_ed.ris"
for an accented one, the browser writing ":" and a quotation mark as "_".

<a id="fn-q26"></a>
**q26** — Live-probed 2026-12-26, OJS and OPS (`K4/k4.js`, part `keys`):
the accessibility tree held the citation in a live region marked "polite",
before and after a format was chosen by keyboard. The tree was read; what a
screen reader speaks was not heard.

<a id="fn-i"></a>
**i** — Settings window: `CitationStyleLanguageSettingsForm.php` with
`templates/settings.tpl`; labels `plugins.generic.citationStyleLanguage.settings.citationFormatsPrimary`
"Primary Citation Format", `…citationFormats` "Additional Citation
Formats", `…citationDownloads` "Downloadable Formats",
`…citationUserGroups` "Contributors" with `…citationChooseAuthor` "Authors"
and `…citationChooseTranslator` "Translators", `…publisherLocation`
"Publisher Location", each with its description; `execute()` stores the
settings and posts `common.changesSaved` "Your changes have been saved.";
the row's "Settings" (`manager.plugins.settings`) comes from `getActions()`
only while the plugin is enabled. With no `primaryCitationStyle` stored the
form checks no radio and `getPrimaryStyleName()` falls back to APA. The
role lists hold the context's groups of the author level;
`getContributorGroups()` falls back, while nothing is stored, to the
default groups by their locale key, and counts a group a manager made
under "Authors". Who reaches Settings › Website:
[→ settings access](U07-journal-identity-and-about-pages.md#settings-access).

<a id="fn-q12"></a>
**q12** — Live-probed 2026-12-26, OJS and OPS, the window on OMP too
(`K4/k4.js`, parts `window`, `effects`): the defaults as the Fields give
them; "Cancel" asked nothing and stored nothing, "Close" after a change
asked, leaving the page brought the browser's own question. "IEEE" came
first on articles published before, its "[1]" in the markup and not shown;
"MLA" alone listed; with both downloads unticked their heading was gone.
"London, U.K.", then "Paris", printed in the seven formats named, on the
server alone, and in the "BibTeX" file on both.

<a id="fn-q19"></a>
**q19** — Live-probed 2026-12-26, OJS and OPS, the emptied list on OMP
too (`K4/k4.js`, part `roles`): a translator ticked as an author, as a
translator, in both lists and in neither. With "Translator", the only box
of its list, unticked, "Your changes have been saved." showed and the box
was ticked again on reopening; with both lists emptied every role was back
at its default, which on OPS left "Translators" empty. A role added before
the first "OK" arrived ticked under "Authors", one added after it unticked
in both, and its contributor stood on the page and in no format or file. By
the code an emptied list is stored as no value, which
`getContributorGroups()` takes for never saved.

<a id="fn-l"></a>
**l** — Chart: `article_details.tpl` / `preprint_details.tpl` print the
section when `$activeTheme->getOption('displayStats') != 'none'`,
calling `ThemePlugin::displayUsageStatsGraph()`; heading
`plugins.themes.default.displayStats.downloads` "Downloads", hidden text
`…displayStats.noStats` "Download data is not yet available.", removed by
`lib/pkp/js/usage-stats-chart.js` on `usageStatsChartLoaded.pkp` whatever
the data. `ThemePlugin::getAllDownloadsStats()` reads
`Cache::remember("downloadStats-{id}", 24 h)`, filled by
`ThemePlugin::downloadStatsCacheMiss()` with
`PKPStatsPublicationService::getTimeline('month', …)` for `assocTypes`
[`ASSOC_TYPE_SUBMISSION_FILE`] and no file-type filter, from the
`datePublished` of `getOriginalPublication()`, the first published version.
The script draws the last twelve months whatever the data holds, labelled
by the month alone. Nothing clears the kept figures when the loader runs;
`AdminHandler::clearDataCache()` does. `UsageEvent` fires in `view()` for
the page and in `download()` for a galley's own file.
Live-probed 2026-10-27 (Rules 17b, 17c), OJS, two runs, PKP's default test
data, the theme set to bar: a signed-out reader downloaded a "Word" galley
and opened the PDF in its reader, and the "Usage statistics file loader
task", run by hand for the next day, counted one of each. The chart, first
opened before the loader ran, still read 0 after it, on the page, on a
reload and in a fresh browser; after `admin` pressed "Delete Data Caches"
it read 2 for October, while Statistics › "Articles" read "File Views" 1
and its chart's "Files" 2 for the day. The labels read "Nov" to "Oct".
Live-probed 2026-12-25 for
[Appearance & theming](U10-appearance-and-theming.md) (its Rule 9; notes
td14, td48), OJS, OMP and OPS, two runs: the three choices of the setting,
the section with either chart and without; "Jan" to "Dec" without a year;
downloads of fourteen months before not shown; no control beside it; the
month and "All Downloads: {number}" on pointing at a bar; twelve months
with no bar, and no sentence, on an item without downloads.

<a id="fn-q23"></a>
**q23** — Live-probed 2026-12-27, OJS, OPS and OMP (`K5/k5.js`, parts
`chart`, `first`, `stats`, `cache`, `version`), with counted downloads
seeded: twelve labels "Jan" to "Dec", the current month last; the tip "Sep",
"All Downloads: 8"; no bar in a month without downloads, a point at 0 in
the line chart, neither before publication. An article with 3 downloads of
"PDF", 2 of "Word", 1 of "HTML" and 4 of a "Data Set" drew 6, Statistics
reading "File Views" 4; one published today drew 0; one dated in the next
month drew 0 twelve times {OJS}. A count added after the first opening
showed only after "Delete Data Caches". With the first of two versions
unpublished and the caches deleted, the months before the second were
empty. The server's lists read "Downloads: 10" beside the chart of 6. A
French (Canada) preprint page headed the chart with a raw key, its months
"undefined".

<a id="fn-m"></a>
**m** — References: OJS `article_details.tpl` and OPS
`preprint_details.tpl` both test
`{if count($parsedCitations) || (string) $publication->getData('citationsRaw')}`. Each citation prints
`Citation::getCitationWithLinks()` (`lib/pkp/classes/citation/Citation.php`),
whose pattern links an address up to the next space or bracket and trims
only a trailing "." or "," (A10), and writes the link with no `target`; it
then calls `Templates::Article::Details::Reference`
(`Templates::Preprint::Details::Reference`).

<a id="fn-q24"></a>
**q24** — Live-probed 2026-12-27, OJS, OPS and OMP (`K5/k5.js`, part
`refs`), as a visitor and a Reader: the references in their order, "<" and
"&" as typed; a link opened in the same tab; "www.example.org/page" and
"doi:10.1234/abc" stayed text; an address in square brackets linked right,
one in parentheses or before a closing quotation mark did not (A10). The
block stayed after the References setting was switched off; with no
references there was no heading.

<a id="fn-k"></a>
**k** — Publication Facts Label: `plugins/generic/pflPlugin/PflPlugin.php`
(OJS only), `displayArticlePfl()` on `Templates::Article::Details`, left
out when `$section->getMetaReviewed()` is false (the section form's
`manager.sections.submissionReview` "Will not be peer-reviewed", stored
inverted) or when the setting `dateStart` is after the article's
`dateSubmitted`; `templates/pfl.tpl` mounts `<publication-facts-label>` and
fetches labels from `pfl/locale/{locale}.json`; `pfl/js/pfl.js` draws a
button "Publication Facts" that opens and closes the table. Values:
`YES`/`NO`/`NA`, printed "Yes", "No" and "N/A"; "Data availability" from
the version's statement in its own language, else the journal's
`dataAvailability` setting; "Competing interests" from the contributors'
`competingInterests`, else `requireAuthorCompetingInterests`; "External
funding" from the Funding plugin's records, `NA` when
`PluginRegistry::getPlugin('generic', 'FundingPlugin')` is null.
`getStatistics()` asks `https://pkp.sfu.ca/ojs/pflStatistics.json` and
keeps the answer a day per journal; when the request fails the hook runner
logs the error and the page is served without the box. The request's
figures are counted first, and an error there ends the same way: a "Start
Date" is compared as a number of seconds, which PostgreSQL refuses (OJS22),
and `getReviewerAverage()` has no number to return while no published
article has had a reviewer (OJS23).
`authorCiFilter()` adds each contributor's competing-interests statement
under the name, whether or not the box shows. Settings:
`PflSettingsForm.php` with `templates/settings.tpl`; DOAJ, Latindex and
MEDLINE are checked by outbound requests on the online ISSN,
`academicSocietyUrl` by `FormValidatorUrl`, `scopusUrl` against
`^https://www.scopus.com/sourceid/[0-9]+$`, `wosUrl` against
`^https://mjl.clarivate.com`, `dateStart` by `strtotime()`; the warning
block shows while the Funding plugin is absent or disabled.
Walked 2026-10-01 (Rule 19; Fields, the settings window), OJS at
`92b9a16b48`, PKP's default test data (the issue reports of OJS3, OJS7 and
[docs/issues/U13-OJS5-publication-facts-panel-never-shown.md](../../../../docs/issues/U13-OJS5-publication-facts-panel-never-shown.md)):
the box stood at the end of the side column of two articles; opened, it
listed "Peer reviewers", "Data availability", "External funding",
"Competing interests", "Articles accepted", "Days to publication",
"Indexed in", "Editorial team list", "Society" and "Publisher"; the
settings window opened with "Funding Plugin Not Present".

<a id="fn-q13"></a>
**q13** — Live-probed 2026-12-27, OJS (`K5/k5.js`, part `pfl`, with
`k5-pfl.js`), the other journals' figures answered by the stand-in
`K5/pfl-stub.js`, as a visitor, Reader, author, Section Editor and manager:
the box closed at first, each row for articles with and without a review,
a data availability statement and a competing-interests statement, in
journals that ask for them and that do not. "No" stood under "Data
availability" in a journal that turns the statement on without asking
authors for it. No box: a section with "Will not be peer-reviewed" ticked,
a "Start Date" after the submission, the pages in French (Canada), German,
Spanish (Mexico), Dutch and Arabic; the contributor's statement stood in the
first two, and not with the plugin off. With the stand-in stopped and
figures kept, the box stayed and nothing was asked; with none kept, no box,
and each opening asked again; answering, one request served three
openings.

<a id="fn-q15"></a>
**q15** — Live-probed 2026-12-27, OJS (`K5/k5.js`, part `pfl`): the
window opened with "Funding Plugin Not Present", every field empty and
unticked. "Cancel" asked nothing, "Close" after a change asked, and none
stored anything. "DOAJ", "Latindex" and "MEDLINE" with no entry found, and a
wrong Scopus or Web of Science address, were refused with a notice, the
fields going back to the saved values; "not a url" in the society "URL" was
refused beside its box, with nothing sent and the typed values kept. With
the stand-in confirming them, all six indexes saved and showed as "DOAJ",
"GS", "M", "L", "S" and "WS".

<a id="fn-n"></a>
**n** — Recommendations: `plugins/generic/recommendByAuthor/RecommendByAuthorPlugin.php::callbackTemplateArticlePageFooter()`
on `Templates::Article::Footer::PageFooter` collects the journal's
contributors with the same given and family name, keeps the articles whose
version is published, orders them by `publicationStats` totals (page views
and downloads), those with no figures last, and prints ten a page
(`RECOMMEND_BY_AUTHOR_PLUGIN_COUNT`) through `ArticleSearch::formatResults()`,
which drops an article whose issue is not published; heading
`plugins.generic.recommendByAuthor.heading` "Most read articles by the
same author(s)", `{page_links}` under it. `plugins/generic/recommendBySimilarity/RecommendBySimilarityPlugin.php::buildTemplate()`
joins the keywords of the current version, in every language
(`ArticleSearch::getSimilarityTerms()`), and searches the journal's
published articles for any of their words (`Collector::searchPhrase()`,
twenty words at most), among their titles, abstracts, keywords and, for a
number, article numbers, ordered by the number matched, ten a page with
`frontend/components/pagination.tpl`; heading "Similar Articles",
`…advancedSearchIntro` "You may also {$advancedSearchLink} for this
article." with `…advancedSearch` "start an advanced similarity search",
linked to `search/search?query={keywords}`. The search index is filled by
queued jobs, which the test installs run only on demand (seed facts;
[Search](U15-search.md)).
Which list stands first: both plugins hook
`Templates::Article::Footer::PageFooter` with no sequence of their own, so
they run in the order they were loaded, and
`PluginRegistry::loadFromDatabase()` loads them in the order
`VersionDAO::getCurrentProducts()` reads the enabled plugins. That query,
`versions` joined to `plugin_settings`, has no ORDER BY, so the database
decides.
Walked 2026-10-01 (Rule 20), OJS at `92b9a16b48`, PKP's default test data
([docs/issues/U13-OJS4-recommend-by-author-list-never-shown.md](../../../../docs/issues/U13-OJS4-recommend-by-author-list-never-shown.md),
[docs/issues/U13-OJS10-similar-articles-list-never-shown.md](../../../../docs/issues/U13-OJS10-similar-articles-list-never-shown.md)):
with each plugin on, both lists showed under the articles that should have
one, an article sharing only one of two keywords included; an article
with no keywords had no "Similar Articles".

<a id="fn-q14"></a>
**q14** — Live-probed 2026-12-27, OJS (`K5/k5.js`, part `recs`), signed
out, as a Reader and as the manager: the author list first; an article with
20 downloads, one with 9 page views, one with 3, then those nobody had
read; the co-author's and a second account of the same name found; neither
the scheduled nor the unpublished article listed. "1 2 > >>" under the
first list, "1-10 of 11" and "Next" under the second. "Similar Articles"
found a keyword in a title, inside a longer word of a title, in an abstract
and among the keywords, two shared words before one; articles sharing
equally many stood in another order in the second run. The search link
opened "Search" with the keywords in its box. An article with no keywords
had no "Similar Articles", one by an author with no other article no author
list. The CI install of 2026-12-27 showed the other order, "Similar
Articles" first. Scenario 13 run the same day on the local OJS install in
both orders: author list first as the install stood; "Similar Articles"
first once PostgreSQL was made to read `versions` row by row, with the
`recommendByAuthor` row moved behind the other. Moving the row alone
changed nothing, as PostgreSQL then took the order from `plugin_settings`.

<a id="fn-j"></a>
**j** — Summary: OJS `templates/frontend/objects/article_summary.tpl`,
included by `issue_toc.tpl` (the issue's page and, through
`indexJournal.tpl`, "Current Issue"), `catalogCategory.tpl`
(`hideGalleys=true`) and `search.tpl`
(`showDatePublished=true hideGalleys=true`); OPS `templates/frontend/objects/preprint_summary.tpl`,
included by `indexServer.tpl`, `preprints.tpl`, `sections.tpl`,
`catalogCategory.tpl` and `search.tpl` (the last two `hideGalleys=true`).
Author line: shown when the section's `hideAuthor` is off and the
publication's `hideAuthor` is the default, or the publication forces it;
the per-publication switch has no control on any form. The section's box
is read by the issue's table of contents only. The main-galley filter runs
only where `primaryGenreIds` is assigned, which
`IssueHandler::setupIssueTemplate()` does for the issue's page and the home
page; nothing on a preprint server assigns it (A4). OPS DOI line: a loop
over `$pubIdPlugins` for type `doi`; DOIs are no `pubIds` plugin, and OPS
ships no `plugins/pubIds` at all (OPS6). OPS details:
`publication.galley.downloads` "Downloads: {$downloads}",
`submission.dates` "Submitted {$submitted} - Posted {$published}",
`submission.numberOfVersions` "Versions: {$numberOfVersions}". Section
option `manager.sections.hideTocAuthor` "Omit author names for section
items from issues' table of contents.".

<a id="fn-q27"></a>
**q27** — Live-probed 2026-12-27, OJS and OPS (`K6/k6.js`, parts `lists`,
`sections`, `press`, `site`, `rtl`), windows of 1280, 768, 767 and 375 px:
every part of the summary on every list, for a visitor, Reader, author,
manager and Site Administrator; title and cover pressed on each list, the
dead rows of the cover at 1280 and 768 (note f-ops9), none at the two
narrower widths. On the search page of the whole site a journal article read "{title}:
{subtitle}" on one line with the journal's name under it. The section's box
was unticked on the seeded sections and in "Create Section"; ticked, the
authors were gone from the table of contents and "Current Issue" and stayed
on category pages and in search results. The server's lists in Arabic,
Hebrew and Persian read
"##publication.galley.downloads## - ##submission.dates##".

<a id="fn-p"></a>
**p** — Peer reviews: `ArticleHandler::view()` hands the page no review,
and `article_details.tpl` has no block for one. Walked 2026-10-01, OJS at
`92b9a16b48`: a reviewer row's "Edit" has no control about making a review
public
([docs/issues/U13-OJS12-public-review-never-shown.md](../../../../docs/issues/U13-OJS12-public-review-never-shown.md)).

<a id="fn-q28"></a>
**q28** — Live-probed 2026-12-27, OJS, and a book on OMP (`K5/k5.js`,
part `reviews`): an "Open", an anonymous and a double-anonymous review,
each with a comment, then the item published. Neither text nor name was on
the page or in its source for a visitor, a Reader or the manager, nor, for
the "Open" one, for the author, the reviewer, the Section Editor and the
Site Administrator.

<a id="fn-o"></a>
**o** — Plugin defaults: `settings.xml` with `enabled` true in
`plugins/generic/pdfJsViewer`, `htmlArticleGalley` and `lensGalley`,
installed for each new context; `citationStyleLanguage`, `pflPlugin`,
`recommendByAuthor` and `recommendBySimilarity` declare none and stay off.
OPS's `plugins/generic` holds `pdfJsViewer` and `citationStyleLanguage`
and none of the other five. Display names: `plugins.generic.pdfJsViewer.name`
"PDF.JS PDF Viewer", `…htmlArticleGalley.displayName` "HTML Article
Galley", `…lensGalley.displayName` "eLife Lens Article Viewer",
`…citationStyleLanguage.displayName` "Citation Style Language",
`…pfl.displayName` "Publication Facts Label plugin",
`…recommendByAuthor.displayName` "Recommend Articles by Author",
`…recommendBySimilarity.displayName` "Recommend Similar Articles".

<a id="fn-q16"></a>
**q16** — Live-probed 2026-12-26, OJS and OPS (`K3/k3.js`, parts
`plugins`, `components`; `K4/k4.js`, part `window`): on a new journal the
first three plugins of the Settings section were ticked, on a new server
"PDF.JS PDF Viewer" alone, with no row for the two others; the questions and
notices as quoted; "Settings" on "Citation Style Language" while it is on.
The nine components had the supplementary box ticked on both apps, and
"Multimedia" was missing from the galley upload. The four plugins that are
off on a new journal were read there on 2026-12-27 (`K5/k5.js`).

<a id="fn-q25"></a>
**q25** — Live-probed 2026-12-26, OJS and OPS (`K2/k2.js`, parts `lang`,
`spanish`), on copies of the install where the Site Administrator added
Japanese, Arabic and Spanish (Mexico): "*" and "Marked locales may be
incomplete." in the site's list; each key quoted, at the place it is
quoted for; 18 different keys on the Spanish (Mexico) page of a journal
article, 22 on a preprint's.

<a id="fn-s"></a>
**s** — Scenario seeding. The seeded journal and server
(`publicknowledge`) carry no published item (seed facts), so every
scenario publishes its own articles through `POST scenarios/submission`
(`published: true`, submitter the context's author); galleys come from
`galleys[]` (`{label, file}`, `{label, urlRemote}`, with `locale`,
`urlPath` and `genre` where a scenario names them), which the seed stores
in the order given, as "Save Order" does; the display values come from the
version keys (`subtitle`, `keywords`, `categories`, `coverImage` with the
fixture `profile-image-400.png`, `urlPath`, `datePublished`) and the
references from `citationsRaw`. An article is published only in an issue
here: one seeded with no `issue` goes into the journal's current issue, and
a journal without one gets a published "Vol. 1 No. 1 ({this year})".
Fixtures: `article.pdf`, `article.html` (it names `figure.png` and
`article.css`, never uploaded), `article.xml`, `notes.md` on OJS;
`preprint.pdf`, `preprint.html`, `not-an-image.txt` on OPS. In the
scenarios {journal address} is the context's address, {number} the
submission's id, {journal name} the context's name and {today} the day of
the run, written as the pages write it.

Scenarios 1 and 4, and scenario 7's control, run on `publicknowledge`:
scenario 7's control reads an article seeded `published: true` there (OJS
into `Vol. 1 No. 2 (2014)`). Scenario 1: signed out, submitter
`author.alex`, both articles with OJS `section: 'ART'` and
`issue: {volume: 1, number: 2, year: 2014}`, the first with
`categories: ['eng']` (the leaf path; the seed refuses the full path) and
its "PDF" with no `urlPath`; its old supplementary-file addresses are typed
on OJS alone (`…/article/downloadSuppFile/{id}/{galley id}`, then
`…/article/downloadSuppFile/{id}`). Scenario 4: the ready accounts
`manager.maya`, `author.alex` (the submitter) and `reader.rosa`, passwords
as users.md gives them; the unassigned Section Editor is
`sectioneditor.ravi` on OJS (the Section Editor of "Reviews" alone, the
articles being in "Articles") and `sectioneditor.omar` on OPS (of no
section); the assigned one is in `participants[]`, `copyeditor.carla` with
`role: 'copyeditor'` on OJS and `sectioneditor.ana` with
`role: 'sectionEditor'` on OPS. "Tidal Draft" is carried to Production by
OJS `decisions: ['sendExternalReview', 'accept', 'sendToProduction']` (a
submitted preprint already sits there); its `urlPath` carries the run's
tag, since a URL Path is unique in the journal. "Tidal Schedule" takes the
same `decisions`, `published: true` and
`issue: {volume: 2, number: 1, year: 2015}` (without the decisions it is
scheduled from Copyediting); "Harbour Draft" has `section: 'ART'` and no
`decisions`, which leaves it at the Submission stage.

The others run on their own scratch context from `POST scenarios/context`,
with throwaway `users[]` (password: the username twice): `manager` and
`author` everywhere, `reader` in scenario 5. OJS contexts whose scenario
names a published issue seed
`issues: [{volume: 1, number: 1, year: 2026, published: true}]` and publish
into it with `issue`. Per scenario:

- Scenario 2: `doiPrefix: '10.1234'`, which gives its articles a DOI,
  `plugins: {citationstylelanguageplugin: {enabled: true}}` and
  `components: {'Field Notes': {metadata: 'document'}}`, the "HTML" galley
  with `genre: 'Field Notes'`. "https://example.org/paper" is answered in
  the browser.
- Scenario 3: the same `plugins` entry and the galleys "PDF" (no
  `urlPath`) and "Print" (`urlPath: 'print'`, the same fixture), {print
  number} being the "Print" entry's `galleys[].id` in the seed's answer;
  its second version is made on screen as `manager`, since no key makes one
  ("Create New Version", the title changed on "Title & Abstract", then the
  publish:
  [Publish, schedule & versions](U49-publish-schedule-and-versions.md),
  scenarios 4 and 5).
- Scenario 5: `context.enabled: false` for the first context and
  `restrictSiteAccess: true` ("Users must be registered…") for the second.
- Scenario 6: `context.name` "Coastal Review" ("Coastal Preprints") and
  the same `plugins` entry, the visitor's steps read against the mail
  catcher (Mailpit, `http://127.0.0.1:8025`) scoped by the context's
  addresses; "Harbour Currents" carried to Production as "Tidal Draft" is.
- Scenario 7: `plugins: {pdfjsviewerplugin: {enabled: false}}` and
  `themeOptions: {displayStats: 'bar'}`; "Harbour Currents" with
  `datePublished: '2024-03-05'`, the galleys "PDF" and "Word"
  (`article.docx`, `preprint.docx` on OPS) and
  `usage: [{daysAgo: 1, fileViews: [3, 2]}]`, the counted downloads Rule
  17c says a scenario seeds; "Kelp Forests" with the galley "PDF" and
  `usage: [{daysAgo: 2, fileViews: [2]}, {daysAgo: 35, fileViews: [1]}]`,
  on OPS also "Data" (`genre: 'Data Set'`) and `fileViews: [2, 1]` for the
  first of the two days (published that day, so the downloads predate its
  publication); each article's page is opened only after its figures are
  seeded, since the chart keeps what it first reads; the statistics are
  read as `manager`.
- Scenario 8: `context.supportedLocales` and `supportedSubmissionLocales`
  `['en', 'fr_CA']`, the first article's title, abstract and `keywords` as
  locale maps and its "HTML" galley at `locale: 'fr_CA'` (a `/fr_CA/`
  address switches the session to French, seed facts, so the English page
  is read first and the control opens `/en/` again); "Harbour Notes" with
  English values alone.
- Scenario 9 (OJS): `categories: [{path: 'oceans', title: 'Oceans'}]`, the
  issue's `coverImage`, `review: {defaultReviewMode: 'open'}` and a
  throwaway `externalReviewer` named Rena Reviewer; "Harbour Currents" with
  scenario 4's three `decisions` and one `reviewRounds[]` entry whose
  reviewer has `status: 'completed'` and the `comments` quoted. The home
  page shows the current issue with nothing set for it.
- Scenario 10 (OPS): the same `categories`.
- Scenario 11: scenario 3's `plugins` entry; the first version with
  `datePublished: '2024-03-01'`, `urlPath`, `keywords` and scenario 4's
  three `decisions` on OJS; the second and third versions made, dated,
  published and unpublished on screen as `manager`, the second's title on
  "Title & Abstract", its keyword on "Metadata" and its URL Path on "Issue"
  ("Preprint entry").
- Scenario 12: the same `plugins` entry and `customRoles[]` of
  `level: 'author'` ("Field Researcher", on OPS also "Translator"). The
  seed answers 400 to `contributors[]` on this version, so the article is
  seeded unpublished in Production by an author named Ada Quill, the two
  others are added on its "Contributors" page
  ([Contributors & affiliations](U41-contributors-and-affiliations.md)) and
  it is published on screen, all before the scenario starts and with the
  settings window left alone. "Illustrator" is made with "Create New Role"
  on "Roles".
- Scenario 13 (OJS):
  `plugins: {recommendbyauthorplugin: {enabled: true}, recommendbysimilarityplugin: {enabled: true}}`,
  three throwaway authors, "Tidal Notes 3" with
  `usage: [{daysAgo: 5, abstractViews: 3}]`; "Similar Articles" reads the
  search index, so the queued jobs run after the last seed.
- Scenario 14 (OJS): `plugins: {pflplugin: {enabled: true}}` and the
  article's `author: {competingInterests: 'Holds shares in Kestrel Ltd.'}`.

Scenario 13 (OJS) runs in the serial project, as "Similar Articles" lists
what the search index holds, which only the queued jobs the test runs fill.
A category page reads the published articles themselves on this version
(`PKPCatalogHandler::category()`, the submissions' own collector), so
scenarios 9 and 10 wait for no job. "Omit author names…", a
contributor's Bio Statement (after "Country" is picked) and the URN
"Assign" are set on screen; the upload and the seed refuse "Image" and
"HTML Stylesheet" galleys; a version carries a DOI when its context is
seeded with `doiPrefix` before it is published (scenarios.md).

<a id="fn-f-a2"></a>
**f-a2** — `PdfJsViewerPlugin::submissionCallback()` adds
`version/{publicationId}` after `getBestId()` in the document's address
when the galley's publication is not the current one, since
`pkp/pdfJsViewer#84` (`99a7b13aaa`, 2026-11-04). Walked 2026-11-04 at OJS
`e725cc873a` and OPS `82faa21834`, a freshly loaded dataset, signed out:
the older version's "PDF" on the journal
(`…/article/download/mwandenga/version/1/1/12`) and the preprint server
(`…/preprint/download/3/version/3/3/3`) showed "1 of 1" and its "Download"
saved the file; dbarnes's preview of the unpublished second version showed
its PDF.

<a id="fn-f-a3"></a>
**f-a3** — Note l: `usage-stats-chart.js` removes the sentence as soon
as a chart is drawn, data or none. Live-probed 2026-12-25, OJS, OMP and
OPS, two runs, for *Appearance & theming*: an empty chart and no sentence.

<a id="fn-f-a4"></a>
**f-a4** — Note j: the summary skips non-main galleys only when
`primaryGenreIds` is set, which no page of a preprint server does; so every
galley of the current publication is linked, one with no file too, whose
`download` finds no `submissionFileId` and answers
`NotFoundHttpException`. Walked 2026-10-01, OPS at `cf4fce69bd`.
Live-probed 2026-12-27, OJS and OPS (note q7): six galleys on each of the
server's lists, "Draft" among them; the main ones alone on a journal's.
Issue report: [pkp-e2e#235](https://github.com/pkp/e2e/issues/235) ([docs/issues/U13-A4-listing-offers-galley-without-file.md](../../../../docs/issues/U13-A4-listing-offers-galley-without-file.md)).

<a id="fn-f-a5"></a>
**f-a5** — Note f: the notice's link is always
`dashboard/editorial?workflowSubmissionId={id}`, which the Author's role
may not open. Walked 2026-12-07, OJS at `ee8eb496d5` and OPS at
`1ca63f642b`. Live-probed 2026-12-26, OJS, OPS and OMP (note q3): the author
on the access-denied page; the unassigned Section Editor (Moderator, series
editor) and Copyeditor or Editorial Board Member at the Dashboard with
"Error"; the assigned Copyeditor in the workflow.
Issue report: [pkp-e2e#222](https://github.com/pkp/e2e/issues/222) ([docs/issues/U13-A5-author-view-submission-access-denied.md](../../../../docs/issues/U13-A5-author-view-submission-access-denied.md)).

<a id="fn-f-a6"></a>
**f-a6** — `article.tpl` / `preprint.tpl` pass
`getCurrentPublication()->getLocalizedFullTitle()` to the header as the
page title, whichever publication the page shows. Walked 2026-10-01;
live-probed 2026-12-26, OJS and OPS (note q4).
Issue report: [pkp-e2e#226](https://github.com/pkp/e2e/issues/226) ([docs/issues/U13-A6-older-version-tab-current-title.md](../../../../docs/issues/U13-A6-older-version-tab-current-title.md)). The team's copy for OPS is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-a7"></a>
**f-a7** — The missing separators and the date come from the vendored CSL
style and its locale (`pkp/citationStyleLanguage#164`, `c3a1bb8`). The
place is the plugin's setting of the moment (note h). Walked 2026-12-07,
OJS at `ee8eb496d5` and OPS at `1ca63f642b`: the preprint's citation with
the title and the server's name run together, the place after it once
"Publisher Location" was filled in, the date on both. Live-probed
2026-12-26 (`K4/k4.js`): the same on both apps, "26 Dec.2026"; a book's
"ABNT" and the other ten formats clean.
Issue report: [pkp-e2e#241](https://github.com/pkp/e2e/issues/241) ([docs/issues/U13-A7-abnt-citation-runs-text-together.md](../../../../docs/issues/U13-A7-abnt-citation-runs-text-together.md)).

<a id="fn-f-a8"></a>
**f-a8** — Note h: `ris.tpl`'s `PY` and `Y2` lines (the version's date and
the day of access) pass a `strftime()` pattern to a formatter that takes
PHP's. Walked 2026-10-01, OJS at `92b9a16b48` and OPS at `cf4fce69bd`.
Live-probed 2026-12-26 (`K4/k4.js`): "PY  - %2026/%12/%26" on both apps,
"PY  - %2026" for a book; the "BibTeX" file's year right.
Issue report: [pkp-e2e#244](https://github.com/pkp/e2e/issues/244) ([docs/issues/U13-A8-ris-download-dates-percent-signs.md](../../../../docs/issues/U13-A8-ris-download-dates-percent-signs.md)).

<a id="fn-f-a9"></a>
**f-a9** — With no format ticked, the list holds only the downloads and
the button's toggle does not open it: `articleCitation.js` attaches its
handler only when the list holds a format link. Walked 2026-10-01, OJS at
`92b9a16b48` and OPS at `cf4fce69bd`; live-probed 2026-12-26 on OJS, OPS and
OMP, the downloads ticked and unticked (`K4/k4.js`, part `effects`).
Issue report: [pkp-e2e#246](https://github.com/pkp/e2e/issues/246) ([docs/issues/U13-A9-more-citation-formats-opens-nothing.md](../../../../docs/issues/U13-A9-more-citation-formats-opens-nothing.md)).

<a id="fn-f-a10"></a>
**f-a10** — Note m: the link pattern stops at spaces and square or
angle brackets, not at a parenthesis. Walked 2026-10-01, OJS at
`92b9a16b48` and OPS at `cf4fce69bd`. Live-probed 2026-12-27, OJS, OPS and
OMP (`K5/k5.js`, part `refs`): ")" taken in before ".", ",", ";" and a
space, ";" and ":" right after an address too; a closing double quotation
mark in the link's text and not in its address.
Issue report: [pkp-e2e#243](https://github.com/pkp/e2e/issues/243) ([docs/issues/U13-A10-reference-link-takes-closing-parenthesis.md](../../../../docs/issues/U13-A10-reference-link-takes-closing-parenthesis.md)).

<a id="fn-f-a12"></a>
**f-a12** — Note g: `firstPublication` is the earliest `datePublished`
among all of the submission's publications, whatever their status, and an
unpublish keeps the date
([Publish, schedule & versions](U49-publish-schedule-and-versions.md), its
Rules 9 and 9a). Seen 2026-12-24 in that feature's build, the first of two
versions unpublished: "2025-03-15 — Updated on 2026-12-24" and no
"Versions" list. Live-probed 2026-12-26, OJS and OPS (note q21).

<a id="fn-f-a13"></a>
**f-a13** — Note d: `PdfJsViewerPlugin` decides the outdated notice from
`isLatestPublication` alone, with no test for a preview; a new, unpublished
version is never the current one while an older version is published, so
its preview's reader gets the notice, dated with the version's own empty
`datePublished`. OJS's HTML reader (`htmlArticleGalley`) decides the same
way and formats the empty date as the day of the visit. Walked 2026-10-04,
OJS and OPS, a new version made on screen: the PDF reader read the blank
date on both, and OJS's HTML reader, on an HTML galley added to the new
version, the day of the walk. Live-probed 2026-12-26, OJS and OPS (note q9).
Issue report: [pkp-e2e#920](https://github.com/pkp/e2e/issues/920) ([docs/issues/U13-A13-new-version-preview-reader-called-outdated.md](../../../../docs/issues/U13-A13-new-version-preview-reader-called-outdated.md)).

<a id="fn-f-a14"></a>
**f-a14** — Note h: `citation-styles/associacao-brasileira-de-normas-tecnicas.csl`
was replaced whole in May 2026 (`pkp/citationStyleLanguage#164`), which
refreshed every style from the CSL styles repository's `v1.0.1` branch and
took that repository's file of the same name, a different style (NBR
6023:2002). The plugin had shipped the "Universidade de São Paulo - Escola
de Comunicações e Artes - ABNT" style (NBR 6023:2018), chosen in
`pkp/citationStyleLanguage#73`. Walked 2026-10-01 on PKP's default test
data, OJS and OPS: a preprint's "ABNT" read "KWANTES, C.; KEKKONEN, U. The
Facets Of Job Satisfaction: … Disponível em: {address}. Acesso em: 1 oct.
2026", a journal article's "KARBASIZAED, V. Antimicrobial, heavy metal
resistance … Journal of Public Knowledge, v. 1, n. 2, 30 Sept.2026.". The
earlier file's output rests on the plugin's history and was not walked.
Live-probed 2026-12-26 (`K4/k4.js`, part `formats`): initials on both apps, a
journal's citation ending at the date, a preprint's with "Disponível em" and
"Acesso em: 26 dec. 2026".
Raised for the team in A7's issue report:
[pkp-e2e#241](https://github.com/pkp/e2e/issues/241) ([docs/issues/U13-A7-abnt-citation-runs-text-together.md](../../../../docs/issues/U13-A7-abnt-citation-runs-text-together.md)).

<a id="fn-f-a17"></a>
**f-a17** — Notes e and l: OJS `article_details.tpl` and OPS
`preprint_details.tpl` head the chart's section with `h2.label`
`plugins.themes.default.displayStats.downloads` "Downloads" and the
galley list with `h2.pkp_screen_reader` `submission.downloads`
"Downloads"; the chart is `<canvas class="usageStatsGraph">` with no
role, label or fallback content. Live-probed 2026-10-27, OJS, PKP's
default test data with the theme set to bar: the page's accessibility tree
read two consecutive level-2 headings "Downloads" before the galley links,
and between them one unnamed `Canvas` node with nothing under it.
Live-probed 2026-12-27 on a preprint and a book (`K5/k5.js`, part `chart`):
the same tree.

<a id="fn-f-a19"></a>
**f-a19** — Live-probed 2026-12-26, OJS and OPS (`K2/k2.js`, part `lang`), on
copies of the install with Arabic added: the article's page ran right to
left, its galley links ending at the column's right edge; in the PDF reader
on both and the HTML reader on the journal the arrow stood at the left edge,
"تنزيل" at the right, and the older version's notice in a left-to-right box,
its full stop at the wrong end. OMP (`K3/k3.js`, part `rtl`): a book's page
right to left, its PDF and HTML pages left to right. By the code the reader
pages are the plugins' own documents: `pdfJsViewer`'s
`templates/display.tpl` and `htmlArticleGalley`'s write `lang` on `<html>`
and no `dir`, where the frontend's
`lib/pkp/templates/frontend/components/header.tpl` writes
`dir="{$currentLocaleLangDir}"` on `<body>`; the pdf.js frame's
`web/viewer.html` hard-codes `<html dir="ltr">`.

<a id="fn-f-a20"></a>
**f-a20** — Note h: `downloadCitation()` cuts the title at 60 bytes, not 60
letters. A cut inside a letter leaves a name the browser cannot read, and it
saves the file under the format's own name. Live-probed 2026-12-26, OJS and
OPS, two runs (`K4/k4.js`, part `formats`), in Chromium, with a Cyrillic
title: "ris" and "bibtex"; a shorter one gave
"Сезонные+миграции+пустельги.ris". By the code any title whose 60th byte
falls inside a letter does the same.

<a id="fn-f-a21"></a>
**f-a21** — `citation-styles/bibtex.csl` prints editors and translators in
one field. Live-probed 2026-12-26, OJS and OPS (`K4/k4.js`, part `roles`):
"editor={Tolkner, Tomas}" for a contributor with the role "Translator", on
the server once a role was ticked under "Translators"; the RIS file lists
the person apart from the authors.

<a id="fn-f-ojs3"></a>
**f-ojs3** — `templates/pfl.tpl` fetches `pfl/locale/{locale}.json` for
the page's language; the folder holds `fr.json` and no `fr_CA.json`, and the fetch's
failure only logs "PFL: failed to load translations" to the console.
Walked 2026-10-01 on PKP's default test data, OJS at `92b9a16b48`: the
English page showed the panel and the French (Canada) page none. The folder
holds 18 label files, and 62 of the 80 languages OJS offers have none of
their own: `fr_CA` and `es_MX`, whose labels sit under the base language
(`fr`, `es`), which the fetch never tries, and 60 more with no labels at
all. Live-probed 2026-12-27, OJS (note q13): no box in `fr_CA`, `de`,
`es_MX`, `nl` and `ar`, the box with its labels in `fr`, `es` and `pt_BR`;
"Install Locale" offered 78 languages beside the English and French
(Canada) installed.
Issue report: [pkp-e2e#236](https://github.com/pkp/e2e/issues/236) ([docs/issues/U13-OJS3-publication-facts-panel-missing-without-label-file.md](../../../../docs/issues/U13-OJS3-publication-facts-panel-missing-without-label-file.md)).

<a id="fn-f-ojs6"></a>
**f-ojs6** — Note d: `display.tpl` picks `issue.return` whenever the page
has an issue, though its link is the article's `parentUrl`. Walked
2026-10-01, OJS at `92b9a16b48`; live-probed 2026-12-26 (note q8).
Issue report: [pkp-e2e#239](https://github.com/pkp/e2e/issues/239) ([docs/issues/U13-OJS6-pdf-reader-return-arrow-names-issue.md](../../../../docs/issues/U13-OJS6-pdf-reader-return-arrow-names-issue.md)).

<a id="fn-f-ojs7"></a>
**f-ojs7** — Followed on screen 2026-10-01, OJS at `92b9a16b48`: after a
refused "OK" the window reloaded its fields from the saved settings.
Live-probed 2026-12-27 (note q15): the same for the three checked indexes,
Scopus and Web of Science; the Scopus address alone corrected and saved, the
society name typed the first time was not stored. The society "URL" is
checked in the window: no request, the typed values kept.
Issue report: [pkp-e2e#227](https://github.com/pkp/e2e/issues/227) ([docs/issues/U13-OJS7-publication-facts-settings-refused-save-resets.md](../../../../docs/issues/U13-OJS7-publication-facts-settings-refused-save-resets.md)).

<a id="fn-f-ojs8"></a>
**f-ojs8** — The date picker writes a hidden field that the form
stores, filled only as keys are typed; with "2026-99-99" no refusal from
the `strtotime()` check (note k) appears. Walked 2026-12-07, OJS at
`ee8eb496d5`. Live-probed 2026-12-27 (`K5/k5.js`, parts `pfl`, `dates`):
"2026-99-99" left the stored 2099-01-01 in place and "2020-02-30" was stored
as 2020-02-03; the same boxes misread in the windows OJS8 names, on OJS and
OMP, while a day picked in the calendar was stored right.
Issue report: [pkp-e2e#230](https://github.com/pkp/e2e/issues/230) ([docs/issues/U13-OJS8-impossible-typed-date-saved-wrong.md](../../../../docs/issues/U13-OJS8-impossible-typed-date-saved-wrong.md)).

<a id="fn-f-ojs9"></a>
**f-ojs9** — Note e: `lensGalley`'s `display.tpl` loads MathJax 3.2.2,
while `lib/lens/lens.js` calls the MathJax 2 interface
`MathJax.Hub.Queue`. Walked 2026-10-01, OJS at `92b9a16b48`; seen again
2026-12-23, "Cannot read properties of undefined (reading 'Queue')" on an
XML galley
(`lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K3/check.js`)
and 2026-12-26 at each opening (note q8), MathJax having loaded.
Issue report: [pkp-e2e#221](https://github.com/pkp/e2e/issues/221) ([docs/issues/U13-OJS9-lens-formulas-not-typeset.md](../../../../docs/issues/U13-OJS9-lens-formulas-not-typeset.md)).

<a id="fn-f-ojs14"></a>
**f-ojs14** — Note f: `ArticleHandler::initialize()` redirects a
digit-only galley path matching a galley's number to
`[$submission->getBestId(), $galley->getBestGalleyId()]`, without the
`version/{id}` part or a trailing file id. Live-probed 2026-10-23, OJS,
two runs, PKP's default test dataset, signed out and as `dbarnes`: with
submission 1's second version (galley 2, URL Path "pdf" from the start)
published and then a third made with "Create New Version" (its galley
copying "pdf") published, `…/article/view/1/version/2/2` was redirected to
`…/article/view/mwandenga/pdf`, the third version's PDF reader with no
notice, while `…/version/2/pdf`, the link the second version's page
carries, opened that version's reader under "This is an outdated version
published on 2026-10-22. Read the most recent version."; before the second
version was published, the same ID address answered "404 Not Found" to
`dbarnes` (note q10). Live-probed 2026-12-26, the download address included
(`K3/k3.js`, part `addr`).
Issue report: [pkp-e2e#939](https://github.com/pkp/e2e/issues/939) ([docs/issues/U13-OJS14-older-version-galley-id-link-opens-current.md](../../../../docs/issues/U13-OJS14-older-version-galley-id-link-opens-current.md)).

<a id="fn-f-ojs15"></a>
**f-ojs15** — Note o: `LensGalleyPlugin::issueCallback()`, hooked on
`IssueHandler::view::galley`, assigns `displayTemplatePath`, but the
plugin's `issueGalley.tpl` includes `$displayTemplateResource`, which
nothing sets (`articleGalley.tpl` includes `$displayTemplatePath`). The
template engine throws ("Source: Missing name"), the hook runner catches
and logs it, and the issue handler falls back to the download. The include
dates from the plugin's Smarty 3 update (2018, 7d70165). Walked 2026-10-07,
OJS, PKP's default test data; live-probed 2026-12-26 (`K3/k3.js`, part
`issue`), the log reading "LensGalleyPlugin failed to handle the hook
IssueHandler::view::galley". The page shows no error.
Issue report: [pkp-e2e#940](https://github.com/pkp/e2e/issues/940) ([docs/issues/U13-OJS15-issue-xml-galley-downloads-not-lens.md](../../../../docs/issues/U13-OJS15-issue-xml-galley-downloads-not-lens.md)).

<a id="fn-f-ojs16"></a>
**f-ojs16** — Live-probed 2026-12-26, OJS and OPS (`K3/k3.js`, part `supp`),
signed out, as a Reader and as the Journal Manager. 500 at
`…/article/downloadSuppFile/{number}`, with nothing after the number, on an
article with a PDF and a remote or a file-less galley; 500 at every such
address, a file's, a galley's or any other number after it included, on an
article with a URL Path, the number address first forwarding to
`…/article/downloadSuppFile/{URL Path}`. "404 Not Found" on an article with
a PDF alone or a remote galley alone, at every address with a number after
it, and at every address of a preprint server. The answer has no text: a
blank tab in the test browser, Chrome's own error page in a full one.
By the code, `ArticleHandler::downloadSuppFile()` (the op kept for OJS 2
addresses) matches each of the article's files on its `old-supp-id`
against the second path segment. `schemas/submissionFile.json` has no
`old-supp-id`, so the value is always null: a segment never matches
(pkp/pkp-lib#8004, open). With no segment, `$suppId` defaults to `0`,
which loosely equals null, so every file matches and the handler loads each
current-version galley's file with `Repo::submissionFile()->get()`, whose
`int` parameter throws a `TypeError` for a galley with no file; seen first
2026-12-09, OJS at `de74352074`. With a URL Path the handler passes the path
itself to `Repo::submission()->get()`, which takes a number only, and fails
there whatever galleys the article has.
Issue report: [pkp-e2e#1346](https://github.com/pkp/e2e/issues/1346) ([docs/issues/pkp-lib-8004-old-supplementary-file-links-not-found.md](../../../../docs/issues/pkp-lib-8004-old-supplementary-file-links-not-found.md)).

<a id="fn-f-ojs17"></a>
**f-ojs17** — The default theme's `styles/objects/article_summary.less`
places `.obj_article_summary .pages` with `position: absolute; right: 0`
and gives `.authors` `padding-right: 5em`, both from the tablet width up.
`styles/rtl.less` mirrors neither: its `.obj_article_summary` block sets
`padding-right: 0; padding-left: 5em` on the summary itself, while its
`.cover` rule floats the cover right, under the page numbers. Reported
by a user of a journal in Hebrew and passed on by the team, 2026-12-21.
Live-probed 2026-12-21 on OJS, the default dataset, 1280 wide, signed
out: with a cover on article 1, "71-98" stands on it in Hebrew and Arabic
and clear of it in English, on the issue's page, the home page and search
alike. Live-probed 2026-12-27 (`K6/k6.js`, part `rtl`), the category page
too: Arabic and Hebrew at 1280 and 768, Persian at 1280; off the cover at
767.
Issue report: [pkp-e2e#1266](https://github.com/pkp/e2e/issues/1266) ([docs/issues/U13-OJS17-rtl-toc-page-numbers-wrong-side.md](../../../../docs/issues/U13-OJS17-rtl-toc-page-numbers-wrong-side.md)).

<a id="fn-f-ojs18"></a>
**f-ojs18** — `article_summary.tpl` prints the publication's `pages` as
typed, in a `<div class="pages">` of its own. Under the Unicode
bidirectional algorithm a hyphen-minus between two European digits
counts as part of the number, so the range is laid out left to right; an
en dash, a non-breaking hyphen or a maqaf takes the page's direction.
Live-probed 2026-12-21 on OJS, the default dataset, signed out: "71-98" in
Arabic, Hebrew and Persian on the issue's page, the home page and search.
The Academy of the Hebrew Language says a range is written from right to
left, pp. 24–37 among its examples (its post on X, 2018, read through a
search engine 2026-12-21), as Hebrew Wikipedia's style page does. The W3C's
"Strings and bidi" says an Arabic reader expects 10-12 as "12-10", and
calls left to right "fine for Persian (and Hebrew)". Persian usage is
mixed. Live-probed 2026-12-27 (`K6/k6.js`, part `rtl`): "71-98" drawn left
to right in the three languages, "12–15", typed with an en dash, drawn
"15–12".
Issue report: [pkp-e2e#1267](https://github.com/pkp/e2e/issues/1267) ([docs/issues/U13-OJS18-rtl-toc-page-range-order.md](../../../../docs/issues/U13-OJS18-rtl-toc-page-range-order.md)).

<a id="fn-f-ojs19"></a>
**f-ojs19** — `lensGalley`'s `templates/articleGalley.tpl` prints no
outdated notice, where `htmlArticleGalley` and `pdfJsViewer` print one.
Live-probed 2026-12-26, OJS (`K3/k3.js`, part `versions`): version 1's XML
opened with no notice, its PDF and HTML under theirs. The script error at
that opening, "Cannot read properties of undefined (reading 'Queue')", is
OJS9's and not behind the missing notice.

<a id="fn-f-ojs20"></a>
**f-ojs20** — Note k: the article's own `datePublished` less its
`dateSubmitted`. Live-probed 2026-12-27, OJS (note q13), the other journals'
figures from the stand-in: 25 and 189 days on two articles of one journal.

<a id="fn-f-ojs21"></a>
**f-ojs21** — Live-probed 2026-12-27, OJS (`K5/k5.js`, part `pfl`): "Society"
with "N/A" before the settings were ever saved; no such row after "OK" with
nothing typed.

<a id="fn-f-ojs22"></a>
**f-ojs22** — Note k: `getPublishedReviewableSubmissionCount()` compares
`date_submitted` with `strtotime($dateStart)`, a number of seconds. PostgreSQL
answers `SQLSTATE[22008]: Datetime field overflow`; the hook runner logs it
and the page is served (200) without the box. Live-probed 2026-12-27, OJS
(`K5/k5.js`, part `pfl`): with a date 60 days back, articles submitted 30
days ago and on the day had no box, with the caches cleared too; the date
emptied, the box was back. A date later than every submission logs nothing.
By the code MySQL and MariaDB raise no error there; that was not driven.

<a id="fn-f-ojs23"></a>
**f-ojs23** — Note k: `getReviewerAverage()` averages over the review
assignments of the journal's published articles in peer-reviewed sections;
with none it logs `getReviewerAverage(): Return value must be of type float, null returned`
before PKP's site is asked, and the page is served (200) without the box.
Live-probed 2026-12-27, OJS (`K5/k5.js`, part `pfl`): no box in a journal
with no reviewer, the box on an article without one in a journal that has
some.

<a id="fn-f-ojs24"></a>
**f-ojs24** — Note n: the family name is left out of the match when the
contributor has none. Live-probed 2026-12-27, OJS (`K5/k5.js`, part `recs`):
"Plato Smith, …" and "Plato, …" under Plato's article, no list under Plato
Smith's.

<a id="fn-f-ojs25"></a>
**f-ojs25** — Live-probed 2026-12-27, OJS (`K5/k5.js`, part `recs`): after "2"
the address ended "#articlesBySameAuthor" and the page stood at its top;
after "Next" under the other list the same, each putting the other list on
its first page.

<a id="fn-f-ojs26"></a>
**f-ojs26** — Note n: the search behind the list also takes a word that is a
number for an article's number. Live-probed 2026-12-27, OJS (`K5/k5.js`, part
`recs`): the keyword "survey 358" listed article 358.

<a id="fn-f-ops1"></a>
**f-ops1** — Note f: `preprint_details.tpl` shows the outdated notice
whenever the shown publication is not the current one, previews
included; an unpublished version with no date of its own prints the day of
the preview. Walked 2026-10-06, OPS; seen again 2026-12-24
(`lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K6/k6.js`)
and 2026-12-26, as the manager, the Moderator and the author (note q20).
Issue report: [pkp-e2e#209](https://github.com/pkp/e2e/issues/209) ([docs/issues/U13-OPS1-new-version-preview-called-outdated.md](../../../../docs/issues/U13-OPS1-new-version-preview-called-outdated.md)). The team's copies are `pkp/pkp-lib#13774` for OMP and `pkp/pkp-lib#13775` for OPS (2026-11-10).

<a id="fn-f-ops2"></a>
**f-ops2** — Note f: `PreprintHandler::initialize()` overwrites the first
remaining argument (the galley or "version") with the URL Path; and
`PreprintHandler::view()` redirects a galley with no reader to
`download` with `$preprint->getId()`, the number, so every such download
passes through the broken redirect and ends at a `download` with no
galley. Walked 2026-10-01, OPS at `cf4fce69bd`. Live-probed 2026-12-26
(`K3/k3.js`, parts `addr`, `plugins`, `copy`): on a preprint with a URL Path
the current version's HTML and text galleys, and its PDF with "PDF.JS PDF
Viewer" off, answered "404 Not Found", and the older version's downloaded;
version 1's number address answered "404 Not Found", opened a PDF reader
when its id was a current galley's, and the current page with no notice when
it was an older galley's; the PDF reader's "Download" saved the file.
Issue report: [pkp-e2e#203](https://github.com/pkp/e2e/issues/203) ([docs/issues/U13-OPS2-OPS3-ops-number-address-url-path.md](../../../../docs/issues/U13-OPS2-OPS3-ops-number-address-url-path.md)).

<a id="fn-f-ops3"></a>
**f-ops3** — Note f: OJS's redirect of a galley's number to its URL Path
has no OPS counterpart. Walked 2026-10-01, OPS at `cf4fce69bd`; live-probed
2026-12-26 (note q10).
Issue report: [pkp-e2e#203](https://github.com/pkp/e2e/issues/203) ([docs/issues/U13-OPS2-OPS3-ops-number-address-url-path.md](../../../../docs/issues/U13-OPS2-OPS3-ops-number-address-url-path.md)).

<a id="fn-f-ops4"></a>
**f-ops4** — Note o: OPS ships neither plugin; its HTML galleys take the
download path of note e. Live-probed 2026-12-26 (notes q8, q16).

<a id="fn-f-ops5"></a>
**f-ops5** — Note d: OPS's locale files (app and lib/pkp) have neither
`article.return` nor `issue.return`, so the screen-reader text renders as
the key in `##` marks. Walked 2026-12-07, OPS at `1ca63f642b`; seen again
2026-12-23
(`lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K3/check.js`)
and 2026-12-26 (note q8).
Issue report: [pkp-e2e#240](https://github.com/pkp/e2e/issues/240) ([docs/issues/U13-OPS5-preprint-pdf-reader-return-arrow-raw-key.md](../../../../docs/issues/U13-OPS5-preprint-pdf-reader-return-arrow-raw-key.md)).

<a id="fn-f-ops6"></a>
**f-ops6** — Note j. The landing page's own "DOI:" line reads the
publication's DOI object instead and is unaffected. Walked 2026-10-01, OPS
at `cf4fce69bd`; live-probed 2026-12-27 on the five lists (`K6/k6.js`, part
`lists`).
Issue report: [pkp-e2e#212](https://github.com/pkp/e2e/issues/212) ([docs/issues/U13-OPS6-preprint-summary-doi-never-shown.md](../../../../docs/issues/U13-OPS6-preprint-summary-doi-never-shown.md)). The team's copy is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-ops7"></a>
**f-ops7** — Note c: `preprint.subject` has an empty translation in
OPS's `locale/fr_CA/locale.po`. Walked 2026-10-01, OPS at `cf4fce69bd`.
Live-probed 2026-12-26 (`K2/k2.js`, parts `lang`, `spanish`):
"##preprint.subject## : marée, eau" in French (Canada),
"##preprint.subject##: tide, alpha" in Spanish, a journal's page reading
"Mots-clés :" and "Palabras clave:". The translation is empty in `es`, `ca`,
`fi`, `nb` and `fr_CA` and missing in `fr_FR` and `pt`; `hr` and `id` have no
`locale.po`.
Issue report: [pkp-e2e#207](https://github.com/pkp/e2e/issues/207) ([docs/issues/U13-OPS7-OPS8-ops-french-preprint-raw-keys.md](../../../../docs/issues/U13-OPS7-OPS8-ops-french-preprint-raw-keys.md)). The team's copy is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-ops8"></a>
**f-ops8** — Note d: `article.pageTitle` is absent from OPS's French
locale. Walked 2026-10-01, OPS at `cf4fce69bd`; live-probed 2026-12-26
(note q8).
Issue report: [pkp-e2e#207](https://github.com/pkp/e2e/issues/207) ([docs/issues/U13-OPS7-OPS8-ops-french-preprint-raw-keys.md](../../../../docs/issues/U13-OPS7-OPS8-ops-french-preprint-raw-keys.md)). The team's copy is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-ops9"></a>
**f-ops9** — Note j: both default themes float the summary's cover beside
its text block, which has `position: relative` and so is painted over the
cover in every row it fills (OPS `preprint_summary.less`, OJS
`article_summary.less` and `issue_toc.less`); from tablet width the cover
floats beside the text. Walked 2026-10-01 on PKP's default test data,
1280 × 900, a 400 × 400 px cover shown 200 px tall: on the server's
"Archives" (OPS at `cf4fce69bd`) the band beside the author line, the
keywords and the details line opened nothing; on the journal's current
issue page (OJS at `92b9a16b48`) the author line's row was read as covered
by the text block. Live-probed 2026-12-27 (`K6/k6.js`, part `press`), a cover
200 px tall: on the server a press opened nothing from 47 to 146 px down
beside a subtitle and keywords, and the text lay over 19 to 75 px beside
neither, over 19 to 50 of a cover 50 px tall; on a journal's lists the
author line's 25 px opened nothing, and the date's row on search results.
Issue report: [pkp-e2e#216](https://github.com/pkp/e2e/issues/216) ([docs/issues/U13-OPS9-preprint-summary-cover-middle-dead.md](../../../../docs/issues/U13-OPS9-preprint-summary-cover-middle-dead.md)). The team's copy for OPS is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-ops10"></a>
**f-ops10** — Note b: `PreprintHandler::authorize()` decodes the key
with `JWT::decode($jwt, $secret, ['HS256'])`, php-jwt 5's form. lib/pkp
ships php-jwt v6.11.1, whose third parameter is `?stdClass &$headers`,
so PHP stops at the call before the key is read; any value after "Bearer"
fails the same way. OJS's `ArticleHandler::authorize()` passes
`new Key($secret, 'HS256')` since pkp/pkp-lib#9110 (`6f27726daa`, 2023-06-27);
OPS's call was left as it was. Live-probed 2026-12-26 (`K1/k1.js`, part
`keys`): with the manager's, the author's and the Reader's key and a value
that is no key, 500 and an empty answer at eight addresses, page, galley,
download and older version, published or not; without the header the
published ones opened. The log: `JWT::decode(): Argument #3 ($headers) could not be passed by reference`,
`pages/preprint/PreprintHandler.php`. A full Chromium shows its own "This
page isn’t working", "HTTP ERROR 500".

<a id="fn-f-ops11"></a>
**f-ops11** — OPS `plugins/themes/default/styles/objects/preprint_summary.less`
lays the galley links out with `flex-flow: row nowrap`, OJS's
`article_summary.less` with `row wrap`. Live-probed 2026-12-27, OPS
(`K6/k6.js`, parts `press`, `rtl`): six galleys made the page 571 px wide in
a window of 375, "HTML (French (Canada))" and "Remote" outside it; in Arabic
and Hebrew the row stood out at the left at 768.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Article summary in listings (OJS): cover, title, authors, pages, date, galley links | issue table of contents, home "Current Issue", category and search pages | AFFR-046 |
| Preprint summary in listings (OPS): cover, title, authors, DOI line, keywords, details line, galley links | server home "Latest preprints", "Archives", section, category and search pages | AFFR-081 |
| Galley link (label, language, versioned address; a journal's subscription marks per *Subscriptions & open access control*) | landing page side column; listings | AFFR-047 |
| PDF reader page | a PDF galley's link | AFFR-048 · PLUG-022 |
| HTML reader page {OJS} | an HTML galley's link | AFFR-049 · PLUG-017 |
| Lens XML reader {OJS} | an XML galley's link | AFFR-050 · PLUG-020 |
| Preview and older-version notices | an unpublished version's "Preview"; an older version's address | AFFR-052 |
| Contributors on the page (rules in *Contributors & affiliations*) | landing page main column | AFFR-053 |
| "DOI:" line | landing page main column | AFFR-054 |
| "Keywords:", "Abstract" | landing page main column | AFFR-055 |
| "Downloads" chart (statistics semantics in *Statistics — usage*) | landing page main column, with a chart chosen | AFFR-056 |
| "References" block | landing page main column | AFFR-057 |
| Galley lists: main galleys and additional files | landing page side column | AFFR-059 |
| "Published" line and "Versions" list | landing page side column | AFFR-061 |
| "Issue", "Section", "Categories", issue cover {OJS} | landing page side column | AFFR-062 |
| "How to Cite" block, formats and downloads; its settings window | landing page; Settings › Website › "Plugins" | AFFR-066 · PLUG-008 |
| Publication Facts panel and its settings window {OJS} | landing page side column; Settings › Website › "Plugins" | AFFR-067 · PLUG-023 |
| "Most read articles by the same author(s)", "Similar Articles" {OJS} | under the article | AFFR-068 · PLUG-025 · PLUG-026 |
| Preprint page top matter: label line, "Categories", inline "How to Cite" {OPS} (the relation notice cited from *Preprint relations*) | preprint page | AFFR-082 |
| Article page and galley access: view, download, the legacy file address that forwards to download, and the legacy supplementary-file address, which forwards nowhere (Rule 13d) {OJS} | article addresses | ROUTE-033 |
| Preprint page and galley access: view, download {OPS} | preprint addresses | ROUTE-080 |

## Reference — code anchors

- OJS `pages/article/ArticleHandler.php` (`initialize()`, `view()`, `download()`, `viewFile()`, `downloadSuppFile()`, `userCanViewGalley()`) · OPS `pages/preprint/PreprintHandler.php` (`initialize()`, `view()`, `download()`, `userCanViewGalley()`)
- OJS `classes/security/authorization/OjsJournalMustPublishPolicy.php` · OPS `classes/security/authorization/OpsServerMustPublishPolicy.php` · `lib/pkp/classes/submission/Repository.php::canPreview()`
- OJS `templates/frontend/pages/article.tpl`, `templates/frontend/objects/article_details.tpl`, `article_summary.tpl`, `galley_link.tpl`, `templates/frontend/components/breadcrumbs_article.tpl`
- OPS `templates/frontend/pages/preprint.tpl`, `templates/frontend/objects/preprint_details.tpl`, `preprint_summary.tpl`, `galley_link.tpl`, `templates/frontend/components/breadcrumbs_preprint.tpl`
- `lib/pkp/classes/galley/Galley.php` (`getBestGalleyId()`, `getGalleyLabel()`, `isPdfGalley()`) · `lib/pkp/classes/submission/GenreDAO.php` (`getPrimaryByContextId()`, `getBySupplementaryAndContextId()`) · `registry/genres.xml`
- `lib/pkp/classes/publication/DAO.php` (`fromRow()`, `setControlledVocab()`) · `lib/pkp/classes/controlledVocab/Repository.php::getBySymbolic()` · `lib/pkp/classes/citation/Citation.php::getCitationWithLinks()`
- `lib/pkp/classes/plugins/ThemePlugin.php` (`displayUsageStatsGraph()`, `getAllDownloadsStats()`, `downloadStatsCacheMiss()`) · `lib/pkp/classes/services/PKPStatsPublicationService.php::getTimeline()` · `lib/pkp/js/usage-stats-chart.js`
- `lib/pkp/classes/services/PKPFileService.php::download()`
- `plugins/generic/pdfJsViewer/` (`PdfJsViewerPlugin.php`, `templates/display.tpl`) — OJS and OPS
- `plugins/generic/htmlArticleGalley/` (`HtmlArticleGalleyPlugin.php`, `templates/display.tpl`) — OJS
- `plugins/generic/lensGalley/` (`LensGalleyPlugin.php`, `templates/articleGalley.tpl`, `display.tpl`) — OJS
- `plugins/generic/citationStyleLanguage/` (`CitationStyleLanguagePlugin.php`, `CitationStyleLanguageSettingsForm.php`, `pages/CitationStyleLanguageHandler.php`, `templates/citationblock.tpl`, `templates/citation-styles/ris.tpl`, `templates/settings.tpl`, `js/articleCitation.js`) — OJS and OPS
- `plugins/generic/pflPlugin/` (`PflPlugin.php`, `PflSettingsForm.php`, `templates/pfl.tpl`, `templates/settings.tpl`, `pfl/js/pfl.js`, `pfl/locale/`) — OJS
- `plugins/generic/recommendByAuthor/` (`RecommendByAuthorPlugin.php`, `templates/articleFooter.tpl`) · `plugins/generic/recommendBySimilarity/` (`RecommendBySimilarityPlugin.php`, `templates/articleFooter.tpl`) — OJS · `classes/search/ArticleSearch.php` (`getSimilarityTerms()`, `formatResults()`) · `lib/pkp/classes/submission/Collector.php::searchPhrase()`
- Locale: OJS `locale/en/locale.po` (`article.subject`, `article.abstract`, `article.return`, `common.publication`, `submissions.published`, `issue.issue`, `section.section`), OPS `locale/en/locale.po` (`preprint.subject`, `common.publication`, `submissions.published`, `category.categories`, `submission.dates`, `submission.numberOfVersions`, `publication.galley.downloads`, `publication.relation.*`), `lib/pkp/locale/en/{submission,common,reader}.po`, `plugins/themes/default/locale/en/locale.po`, each plugin's `locale/en/locale.po`
