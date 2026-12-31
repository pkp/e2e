---
name: issues
status: verified
---

# Issues {OJS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal that publishes by issue gathers its articles into issues
(volume, number, year and an optional title) and releases each issue as a
whole. The Journal Manager creates the next issues ahead of time on the
**"Issues"** page, arranges each issue's table of contents, adds
**issue galleys** (files that carry the whole issue, such as a PDF of it)
and presses **"Publish Issue"**: the issue becomes the journal's
**current issue**, and every article scheduled into it goes live at the
same moment. Readers meet the result on the reader side: the header's
"Current" opens the current issue, "Archives" lists every published
issue, and each issue's page shows its table of contents. <sup>a</sup>

Which issue an article goes into is chosen on the article, before or
while publishing it
([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
its Rules 3 and 14); this spec owns the issues themselves.
<sup>own</sup>

OMP and OPS do not install issues: a press's and a preprint server's
editorial side menu has no "Issues" entry, their header has no "Current"
item, and an issue address typed on them opens no issue. A press
publishes through its catalog instead (*Catalog management*,
*Catalog browse*), and a preprint server posts each preprint on its own,
its "Archives" listing the preprints themselves
([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)).
<sup>b</sup> <sup>td1</sup> <sup>td23</sup>

## Actors & permissions

**Manager-level roles** here are the Journal Manager, the Editor and the
Production Editor; the Site Administrator counts with them. **Editorial
roles** adds to them the Section Editor, the Guest Editor and every
assistant role (Copyeditor, Designer, Funding Coordinator, Indexer, Layout
Editor, Marketing and Sales Coordinator, Proofreader, Editorial Board
Member). Nothing here depends on being assigned to a submission: a role
anywhere in the journal is enough. <sup>c</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open "Issues" and use everything on it** (create, edit, arrange the table of contents, issue galleys, publish, unpublish, make current, delete, order; Rules 1–20) | • Manager-level roles: the side menu's own "Issues", between "Editor Dashboard" and "DOIs", opens the page; nothing on it is gated further<br>• A Site Administrator with no role in the journal has no side menu there ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md), its Rule 30): the page opens by its address, and everything on it works<br>• Everyone else: no such entry (the "Issues" under "Statistics", which the Section Editor and the Guest Editor see too, opens the issue statistics); the page's address opens the access-denied page, or the Login page when signed out <sup>c</sup> <sup>td23</sup> |
| **Preview an unpublished issue's page** (the row's "Preview", or the page's address; Rule 22) | • Editorial roles<br>• The Author, Reviewer, Translator, Reader and Subscription Manager are refused, and a signed-out visitor is sent to the Login page <sup>d</sup> <sup>td2</sup> |
| **Read a published issue's page, "Current" and "Archives"** (Rules 21–25) | • Anyone, signed out included, while the journal publishes online<br>• With "Publishing Mode" set to not publish online, editorial roles and the Subscription Manager only: the Reader, Author, Translator and Reviewer get the access-denied page "This journal does not publish its content online.", and a signed-out visitor is sent to the Login page (Settings bullet 1) <sup>e</sup> <sup>td16</sup> |
| **Open a "Full Issue" galley** (Rule 26) | • Anyone who may read the issue's page, on an open-access journal<br>• With "Users must be registered and log in to view open access content." ticked, signed-in visitors only (Settings bullet 3)<br>• On a subscription journal, the access rules of *Subscriptions & open access control* <sup>e</sup> |
| **Receive the issue email** (Side effects) | • Every account with an active role in the journal, the person publishing included, when that person leaves "Send an email about this to all registered users." ticked<br>• Minus those who unticked "Enable these types of notifications." for "An issue has been published." in their profile, and minus those who ticked "Do not send me an email for these types of notifications." there (see [Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)) <sup>f</sup> |
| **Set an issue's identifiers, and its URN while publishing** | • Manager-level roles, on the window's "Identifiers" tab and in "Publish Issue"; the rules are [Identifiers](U44-identifiers.md) (its Rules 4, 15, 16) |
| **Place an article in an issue, or take it out through the article** | • Who may publish, and the issue choices, are [Publish, schedule & versions](U49-publish-schedule-and-versions.md) (its Actors; its Rules 3, 5, 9 and 14) <sup>own</sup> |

## Fields & validation

**The "Issues" page** (side menu › "Issues"). Two tabs, "Future Issues"
and "Back Issues", each holding one list under a heading of the same
name. An empty list reads "No Items". <sup>a</sup> <sup>g</sup>
<sup>td23</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Create Issue" | — | Above the "Future Issues" list only; opens the "Create Issue" window (Rule 3) |
| "Order" | — | Above the "Back Issues" list only, once it holds two issues or more (Rule 20) |
| "Issue" column | — | The issue's name (Rule 2), itself a link that opens the "Issue Management" window (Rule 5) |
| "Published" column | — | "Back Issues" only: the issue's Date Published, in the journal's short date format |
| "Items" column | — | How many articles its "Table of Contents" tab lists (Rules 9, 9a); a declined article is not counted. In the one case of Rule 9b it counts an article the tab may leave out <sup>g</sup> <sup>td24</sup> <sup>td25</sup> |
| Row actions | — | Shown after pressing the small arrow at the start of the row, left to right: "Edit" (Rule 5); "Preview" on an unpublished issue, "View" on a published one, each opening the issue's page in a new tab (Rules 21, 22); "Publish Issue" (Rule 16) or "Unpublish Issue" (Rule 18); "Current Issue" on a published issue that is not the current one (Rule 17); "Delete" (Rule 19) |

<a id="issue-data"></a>
**The "Create Issue" window and the "Issue Data" tab** (the same form, top
to bottom, then "Save" and "Cancel"). <sup>i</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Date Published" | Only on a published issue | A box with a date picker. On an unpublished issue the help line reads "If left empty, the date will be set automatically when the issue is published." Emptied on a published issue, "Save" is refused with "Date Published is required when the issue is published." (Rule 6). After a refused "Save" an empty box shows today's date, though nobody typed it and the issue saved next does not get it ⚠ [A4](#a4). A mistyped date is saved as another date, or not at all, and nothing says so ⚠ [A32](#a32). On a published issue a screen reader finds the box with no name, only its date ⚠ [A30](#a30) <sup>l</sup> |
| "Identification": "Volume", "Number", "Year" | When their box below is ticked (Rule 4) | Three boxes side by side. "Volume" takes digits only ("Volume is required and must be a positive, numeric value."); "Save" with a volume over 32767 saves nothing, says nothing and stays greyed ⚠ [A5](#a5); "Number" takes up to 40 characters of any kind (a 41st typed character does not appear); "Year" takes up to 4 characters; anything after its leading digits is dropped without a word, and a year of letters alone is saved as 0 ⚠ [A6](#a6) <sup>td3</sup> |
| "Title" | When its box below is ticked (Rule 4) | One box; on a journal with several form languages, a box per language opens under it when it is focused. With one form language a screen reader finds the box with no name [A30](#a30) |
| The boxes "Volume", "Number", "Year", "Title" | At least one (Rule 4) | Which parts make the issue's name (Rule 2). All four arrive ticked in "Create Issue" [A1](#a1) |
| "Description" | No | Formatted text, one per form language; shown on the issue's page and in the archive. "Save", even with nothing changed, stores the description as the box writes it: one stored in other HTML than the box's own (an imported one, say) is replaced by the box's version, and the issue's page then shows the same text with its bold, italics, link and line breaks. A description typed in the box is stored as typed <sup>td21</sup> <sup>td36</sup> |
| "Cover image" | No | An upload area, "Drag and drop a file here to begin upload", with "Upload File" (Rule 7). Once a cover is saved: the image, "Alternate text" with its help text, and "Delete" |
| "URL Path" | No | "An optional path to use in the URL instead of the ID." (Rule 8) |

"Cancel" closes the window and drops typed changes without asking. With
an unsaved change in a box, such as "Volume" or "URL Path", "Close" (the
back arrow at the window's top) and switching to another tab ask, in a
browser question, "The data on this form has changed. Do you wish to
continue without saving?"; "Cancel" there keeps the window as it is, and
"OK" leaves without saving. <sup>i</sup> <sup>td37</sup>

Three ways out ask nothing, and what was typed is lost:

- with text typed only in "Description", another tab, "Close", a press on
  the shaded page beside the window or a reload ⚠ [A16](#a16);
  <sup>f-a16</sup>
- "Close" on "Create Issue" after a "Save" refused by a message, until
  something is changed again ⚠ [A33](#a33); <sup>f-a33</sup>
- a press on the shaded page beside the window and, on "Create Issue",
  Escape, with the caret still in the box just changed
  ⚠ [→ Custom pages & blocks A21](U09-custom-pages-and-blocks.md#a21).
  Once the caret has left the box, both ask the question. On "Issue Data"
  Escape does nothing. <sup>td37</sup>

**The "Table of Contents" tab** (the "Issue Management" window's first
tab). A list grouped under the issue's sections, one row per article, with
"Order" above it once the issue holds an article (Rules 9–13). <sup>m</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Section rows | — | The section's title; its articles listed under it |
| "Title" | — | The article's title |
| "Open Access" | — | A tick box per article, only on a journal whose "Publishing Mode" requires subscriptions and only for an issue whose "Access status" is "Subscription" (Rule 13) |
| Row actions | — | Behind the row's arrow: "Submission" (Rule 11) and "Remove" (Rule 12) |

**The "Issue Galleys" tab and its window** ("Create Issue Galley" /
"Edit Issue Galley"). The tab lists the issue galleys with "Create Issue
Galley" above the list, and "Order" once there are two galleys or more;
columns "Galley Label", "Language" (only while the journal has more than
one language) and "Publisher ID"; row actions "Edit" and "Delete". The
window's "Cancel" closes it and drops a typed change without asking. Its
"Close" first asks the question of "Issue Data" when "Galley Label",
"Language" or "URL Path" was changed; a file uploaded and nothing else
changed is dropped without it, and so is everything typed before a
refused "Save" ⚠ [A33](#a33). Escape and a press on the shaded page
beside the window do as on "Create Issue". The window, top to bottom,
then "Save" and "Cancel": <sup>p</sup> <sup>td37</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Issue Galley" | Yes, for a new galley | An upload area with "Upload File"; any kind of file. On an existing galley, the stored file's original name as a link that downloads it in a new tab (Rules 14, 15) |
| "Galley Label" | Yes | The link's text on the issue's page ("PDF", for instance), where the galley's language can follow it (the issue's page below, "Full Issue") |
| "Publisher ID" | No | Only while publisher IDs are on for issue galleys; its checks are [Identifiers](U44-identifiers.md) (its Fields, the issue galley form) |
| "Language" | Yes | The journal's interface languages, arriving on its primary language (Rules 14, 14a) |
| "URL Path" | No | As on "Issue Data", checked against this issue's other galleys (Rule 14) |

**The "Publish Issue" window** (the row's "Publish Issue", Rule 16), top
to bottom: the box "Send an email about this to all registered users.",
arriving ticked; "Are you sure you want to publish the new issue?";
while URNs are on for issues, an area headed "URN"
([Identifiers](U44-identifiers.md), its Rule 16) holding the box
"Assign the URN {urn} to this issue", arriving ticked, or, on an issue
that already holds its URN (one published before, then unpublished),
the line "The URN {urn} has been assigned." with no box; "Cancel" and
"OK". With a box changed, the window's "Close" or Escape first asks "The
data on this form has changed. Do you wish to continue without saving?";
"Cancel" closes at once. Opened again, the box is ticked. <sup>q</sup>
<sup>td20</sup>

**The "Access" tab** (only while "Publishing Mode" requires
subscriptions; Settings bullet 1): "Access status" ("Open access" or
"Subscription", required), "Open access date" (a date box), "Cancel" and
"Save"; an accepted "Save" closes the window. <sup>o</sup>

What each value lets a reader open is *Subscriptions & open access control*. <sup>own</sup>

<a id="issue-page"></a>
**The issue's page**, top to bottom (Rules 21–23): <sup>v</sup> <sup>w</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Breadcrumb | — | "Home / Archives / {issue name}"; "Home" and "Archives" are links |
| Heading | — | The issue's name (Rule 2). The browser tab reads the name followed by " \| " and the journal's name, but leaves out any part of the name written in angle brackets: an issue named `Vol. 1 No. 1 (2025): Tides & <Reefs>` is headed so, and its tab reads `Vol. 1 No. 1 (2025): Tides & \| {journal name}` ⚠ [A27](#a27). A lone "<" stays in the tab (`Ebb < Flow`) <sup>f-a27</sup> |
| "Preview" | — | A warning notice, on an unpublished issue only (Rule 22) |
| Cover image | — | When the issue has one (a cover saved for the journal's primary language shows in every interface language); a screen reader reads its alternate text, or "View {issue name}" when none was typed |
| Description | — | When the issue has one |
| "URN:" and "DOI:" lines | — | When the issue has them ([Identifiers](U44-identifiers.md), its Rule 21; *DOIs*). The "DOI:" line reads "https://doi.org/" followed by the DOI, as a link; a `<` or `"` in the DOI reads "%3c" or "%22", in the text and in the link alike (the DOI `10.99999/jpk.v1i3<x"q'` reads "https://doi.org/10.99999/jpk.v1i3%3cx%22q'"). A DOI or URN holding "&" or "'" reads as stored, but its link opens another address ⚠ [A24](#a24) <sup>td19</sup> |
| "Published:" | — | The issue's Date Published in the journal's short date format, when it has one |
| "Full Issue" | — | A heading and one link per issue galley, in the tab's order (Rule 26). A link reads the "Galley Label", followed by the galley's language in brackets when it is not the page's own: "Texte (French (Canada))" on the English page, "PDF (anglais)" on the French one. A screen reader reads every one of these links as "Full Issue" ⚠ [A34](#a34) <sup>f-a34</sup> |
| Sections | — | Each section's title as a heading, then its articles, each as its article summary ([Article landing page & reading](U13-article-landing-page-and-reading.md#summary)) (Rule 23) |

**The archive's issue summary** (Rule 25), one per published issue: the
cover image as a link to the issue's page (when there is one), the title as
a link (the issue's "Title" when its box is ticked and a title is set,
with the rest of the name under it, otherwise the name), then the
description. A screen reader reads the cover as the alternate text typed
on "Issue Data", and as nothing when none was typed, where the issue's
page reads "View {issue name}" ⚠ [A7](#a7). <sup>v</sup>

## Rules & state

### The "Issues" page

1. **Two lists.** "Future Issues" holds every unpublished issue, ordered
   by year, then volume, then number, lowest first; it cannot be
   reordered. On PostgreSQL an issue with no year comes last (not seen
   on MySQL or MariaDB). The number is compared as text, so "Vol. 1 No.
   10 (2026)" comes before "Vol. 1 No. 2 (2026)" ⚠ [A8](#a8).
   "Back Issues" holds every published issue, in Rule 20's
   order. Publishing moves an issue's row to the second list at once,
   and unpublishing moves it back. <sup>g</sup> <sup>td4</sup>

<a id="issue-name"></a>
2. **The issue's name.** Everywhere an issue is named (the lists, the
   window's title, the issue's page, the email), the name is built from
   the parts whose box is ticked, in this order: "Vol. {volume}", "No.
   {number}", "({year})" (the year alone without brackets when it comes
   first), and the title after a colon. All four
   ticked gives "Vol. 1 No. 2 (2014): Special Issue"; "Volume" and "Year"
   alone give "Vol. 1 (2014)"; "Title" alone gives the title. A ticked
   "Title" with no title in the interface language shows the title of
   another language. The archive shows a set title on its own line,
   with the rest of the name under it (Fields, the archive's issue
   summary). An "&", "<" or ">" in the name reads as typed in the
   lists, on the issue's page, in the archive and in the email, but not
   in the window's title (Rule 5) [A28](#a28) nor in the issue page's
   browser tab (Fields, the issue's page) [A27](#a27). <sup>h</sup>
3. **Creating an issue.** "Create Issue" opens the "Create Issue"
   window, the form of [Fields](#issue-data) with no tabs. A saved issue
   closes the window and appears in "Future Issues", unpublished and
   holding no article. It is born open access on an open-access journal
   and "Subscription" otherwise (Settings bullet 1). The form arrives with
   all four boxes ticked, so an issue without a title needs its "Title"
   box unticked first. With the box ticked and no title, "Save" is
   refused: the window stays open, a notice at its top right reads
   "Title is required for the issue." for a few seconds, nothing on the
   form is marked, and the list still reads "No Items" ⚠ [A1](#a1).
   <sup>i</sup> <sup>td4</sup>
4. **The ticked boxes need values.** A ticked box whose part is empty
   refuses "Save" with that part's message: "Volume is required and must
   be a positive, numeric value.", "Number is required and must be a
   positive, numeric value.", "Year is required and must be a positive,
   numeric value." or "Title is required for the issue.". With no box
   ticked, "Save" is refused with "Issue identification is required.
   Please select at least one of the issue identification options.". An
   empty part whose box is unticked is accepted. 0 counts as empty in
   "Volume" and in "Number". Each message of "Create
   Issue" and "Issue Data" shows for a few seconds in a notice at the
   window's top right. An empty ticked part and a missing identification
   are not marked on the form. A malformed "Volume" or "URL Path", and a
   "Date Published" emptied on a published issue, are also shown under
   their box. <sup>i</sup> <sup>td4</sup>
5. **The "Issue Management" window.** A row's "Edit", or its name, opens
   a window titled "Issue Management: {issue name}" (an "&", "<" or ">"
   of the name reads `&amp;`, `&lt;` or `&gt;` there ⚠ [A28](#a28))
   with the tabs "Table
   of Contents", "Issue Data" and "Issue Galleys"; "Identifiers" follows
   while publisher IDs are on for issues or the URN plugin is on
   ([Identifiers](U44-identifiers.md), its Rule 15), and "Access" while
   the journal requires subscriptions (Settings bullet 1). The window
   opens on "Table of Contents". <sup>a</sup> <sup>g</sup>
6. **Saving "Issue Data".** "Save" closes the window and shows "Your
   changes have been saved.", and the row in its list shows the new name
   at once. "Date Published" may stay empty on an unpublished issue;
   publishing then fills it (Rule 16). On a published issue it is
   required (Fields), and a changed date shows in the "Published" column
   and on the issue's page, a mistyped one as another date [A32](#a32).
   "Publish Issue" also stores the time of day in an empty Date
   Published it fills (Rule 16), unseen in the box and the column; every
   "Save", even with nothing changed, drops that time. So on "Back
   Issues" a saved issue that is not the current one drops below any
   other issue published earlier that same day (Rule 20) ⚠ [A19](#a19).
   <sup>i</sup> <sup>l</sup> <sup>f-a19</sup>
7. **The cover image.** "Upload File" offers JPG, PNG and SVG files; the
   file uploads at once and is kept on "Save". A "Save" refused in
   between makes the form forget a new file and the alternate text of a
   stored cover ⚠ [A36](#a36). An SVG is refused on "Save" with "Invalid
   cover page format. Accepted formats are .gif, .jpg, or .png."; any
   other kind of file, a .gif included ⚠ [A35](#a35), is refused at once
   with "File extension error.". On this tab the cover belongs to the
   interface language it was saved in: in another interface language the
   tab shows none, though the issue's page may still show it (Fields, the
   issue's page). Once saved, the tab shows the image with "Alternate
   text", saved by the next "Save", and "Delete", which asks "Are you
   sure you wish to delete this item? This action cannot be undone." and
   on "OK" removes the cover and its alternate text. <sup>j</sup>
   <sup>td5</sup>
8. **The URL Path.** A saved "URL Path" becomes the issue's address
   (Rule 21), and the old numbered address keeps working. "Save" refuses a
   path that is only digits ("The URL path can not be a number."),
   another issue's path in the journal ("The URL path has already been
   used and can not be used again.") and any path that is not letters
   and digits, with single "-", "_" or "." between them ("This may only
   contain letters, numbers, dashes, underscores and periods."): "ab-"
   and "a..b" are refused, "a-b_c.d" is saved. <sup>k</sup> <sup>td6</sup>

<a id="issue-toc"></a>
### The table of contents

9. **What the tab lists.** Every scheduled or published article that has
   a version placed in the issue, under its section: the sections in the
   issue's section order and the articles in the issue's article order
   (Rules 10, 10a). The version placed here need not be the scheduled or
   published one (Rule 9a). An article assigned to the issue and never
   scheduled is not listed. Nor is a declined article, even one whose
   version still reads "Scheduled" (Rule 16). An article is placed here
   from its own workflow
   ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
   its Rules 3 and 14); nothing on this tab adds one. An issue with no
   article reads "No Items". <sup>m</sup> <sup>td24</sup>
9a. **The version the tab shows.** An article's current version is its
   most recent published version, or its newest one when none is
   published; the tab lists the article under that version's title and
   section. The version placed in the issue can be another one, and a
   version keeps its place in the issue even once unpublished (Rule 12).
   Three kinds of article are then listed that this issue did not publish
   as shown: <sup>m</sup> <sup>f-a17</sup> <sup>td24</sup> <sup>td26</sup>
   - an article whose newer version was published in another issue
     ("Change Issue" on that version's "Issue" page, then "Publish")
     stays on the tab and in "Items", under the newer version's title
     [A17](#a17);
   - an article published in another issue joins the tab and "Items" as
     soon as an unpublished new version of it is given this issue with
     "Change Issue", under its published title [A17](#a17);
   - on a future issue, an article with no published version whose
     version 1 is scheduled here while a newer version 2, assigned to
     another issue, is not scheduled: the tab and the preview (Rule 22)
     list it under version 2's title and section [A17](#a17).
9b. **A scheduled article moved into a published issue.** A scheduled
   article given an already published issue with "Change Issue" stays
   "Scheduled" and does not go live
   ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
   its Rule 14b). "Items" counts it, and the issue's page does not list
   it. The tab lists it only when its section also holds a published
   article of the issue. <sup>m</sup> <sup>td25</sup>
10. **"Order".** "Order" puts a move icon on every row, section heading
    and article alike, and adds "Done" and "Cancel ordering" under the
    list. An article is dragged into place within its section, below its
    heading. "Done" keeps the new order, on the tab and on the issue's
    page, and shows no message. "Cancel ordering" drops the drag.
    Leaving before "Done" drops it too and asks nothing: after pressing
    another tab of the window or the window's "Close", or opening
    another address, the tab next shows the list as it was, out of
    "Order". On a subscription issue, a click on an article's "Open
    Access" box (Rule 13) saves the tick, ends "Order" and drops the
    drag, again without asking. "Done" can also change the order of
    another issue that lists the same article [A17](#a17). Until "Done"
    is pressed once on an issue, a section's articles come in no fixed
    order: the tab or the page, loaded again later, can show another,
    and the two can differ from each other ⚠ [A22](#a22). <sup>m</sup>
    <sup>td7</sup> <sup>td18</sup> <sup>td27</sup>
10a. **Sections in "Order".** A section's heading drags the whole
    section, its articles with it, above or below another section.
    "Done" keeps the new section order on the tab and on the issue's
    page, a future issue's preview included (Rule 22), and "Cancel
    ordering" puts the sections back. The order is this issue's own: the
    journal's section order (Settings › Journal › "Sections") and the
    other issues stay as they were. A heading released inside its own
    section leaves the list as it was. "Done" gives a section a place of
    its own for the issue when its position in the issue's list (first,
    second, third and so on) is not the one it has in the journal's
    list. That is a section somebody moved, and also one nobody moved,
    on an issue that lacks a section standing between its own. The
    others go on following the journal's order, so reordering the
    journal's sections later can change this issue's section order too ⚠
    [A21](#a21). <sup>m</sup> <sup>td18</sup> <sup>td27</sup>
10b. **An article stays in its section.** In "Order" an article cannot
    be dragged out of its section. Dragged toward another section, it
    is still under its own heading when dropped, and "Done" keeps it
    there, on the tab and on the issue's page. Dragged to the top of
    its own section, or dropped above that section's heading, it is
    saved first, and the section's other articles keep their order. To
    move an article to another section, change its "Section" on the
    "Issue" page of the article's workflow and press "Save"; a scheduled
    or published article allows it too. From the next load the tab and
    the issue's page list it under the new section, and a section left
    with no article leaves both. The article takes the number of its
    place along: one that "Done" put second stands next to the new
    section's own second article, just above or just below it, and which
    of the two is not fixed until the next "Done". Moved back, it takes
    its old place again.
    One that no "Done" has placed has no set place in a section never
    put in order (Rule 10). <sup>m</sup> <sup>td7</sup> <sup>td18</sup>
    <sup>td27</sup> <sup>td28</sup>
10c. **Publishing after "Done".** An article keeps the place "Done" gave
    it when a new version of it, made after "Done", is published into
    the same issue, and when it is unpublished in its workflow and
    published again into the same issue. Two other cases put an article
    at the top of its section, on the tab and on the issue's page:
    <sup>f-a29</sup> <sup>f-a31</sup> <sup>td28</sup>
    - a newer version that was already waiting unpublished when "Done"
      was pressed, published into the same issue ⚠ [A29](#a29);
    - an article that joins the issue after "Done", or that "Remove"
      took out of it and that is published into it again
      ⚠ [A31](#a31).
11. **"Submission".** Opens the article's workflow. <sup>m</sup>
12. **"Remove".** Asks "Are you sure you wish to remove this article from
    the issue? The article will be available for scheduling in another
    issue." under the title "Remove Article From Issue". On an article
    with no version published in another issue (Rule 12a has the
    others), "OK" takes the article off the tab and unpublishes each of
    its versions scheduled or published in this issue, as the workflow's
    "Unschedule" / "Unpublish" do (see
    [Publish, schedule & versions](U49-publish-schedule-and-versions.md),
    its Rule 9): a published article's page goes offline. If it was the
    last article of its section, the section's heading leaves the tab.
    The article's workflow then reads "Status: Unscheduled". The article
    is still assigned to the issue: its "Issue" page reads "This has been
    assigned to {issue} but it has not been scheduled for publication.",
    with "Change Issue", and "Schedule For Publication" opens the
    confirmation window at once, without asking for an issue. With a
    newer version waiting, "Status: Unscheduled" is that version's, and
    the one taken offline reads "Unpublished"; "Schedule For
    Publication", pressed as the workflow opens, publishes the newer
    version. <sup>n</sup> <sup>td8</sup> <sup>td29</sup>
12a. **"Remove" on an article that is published in another issue too**
    (Rule 9a). "OK" closes the window as usual, but the article stays on
    the tab, in "Items" and on the issue's page ⚠ [A18](#a18).
    <sup>n</sup> <sup>f-a18</sup> <sup>td26</sup>
    - When this issue published an earlier version of it, that version is
      unpublished instead: its page answers "404 Not Found" and it leaves
      the "Versions" list on the article's page; with one published
      version left there is no list. The article's page stays up as the
      newer version, and its workflow still reads "Published".
    - When this issue published the newer version and another issue the
      earlier one, the newer version goes offline. The article is now
      listed under the earlier version's title and section, and its link
      opens that version's page, which names the other issue.
    - When a version of it is scheduled into this issue, a future one,
      that version goes to "Status: Unpublished". Publishing the issue
      then no longer puts it online, while the tab and "Items" read as
      before and no message says so.
    - When the version placed here was never scheduled, nothing changes
      at all.
13. **"Open Access".** On a subscription journal's subscription issue,
    ticking an article's box makes that article open access and unticking
    returns it to the issue's access; each click saves at once. What that
    lets readers open is *Subscriptions & open access control*. On an
    article whose newer version is in another issue the box stays
    unticked when pressed [A17](#a17). <sup>o</sup> <sup>f-a17</sup>

### Issue galleys

14. **Creating an issue galley.** "Create Issue Galley" opens the window
    of Fields. "Save" needs a file, a "Galley Label" and a "Language". A
    "URL Path" is checked as in Rule 8, against this issue's galleys. A
    saved galley closes the window and joins the end of the list.
    <sup>p</sup> <sup>td9</sup>
14a. **Refused issue galleys.** The "Language" list offers the journal's
    interface languages, but "Save" accepts only one the forms are also
    in: with another, the window stays open with nothing marked and a
    notice at the top right reads "An issue galley locale is required.",
    as if no language had been chosen ⚠ [A11](#a11). A missing file ("A
    file upload is required.") and a refused "URL Path" (Rule 8's
    messages) also show only as that notice. A missing "Galley Label" is
    marked under its box: "This field is required.". <sup>p</sup>
    <sup>td9</sup>
15. **Editing, deleting and ordering.** "Edit" opens the same window
    filled in; a newly uploaded file replaces the stored one, which is
    discarded. A galley whose language has since been turned off for the
    interface moves to the journal's primary language at its next "Save",
    and nothing says so ⚠ [A11](#a11). "Delete" asks "Are you sure you wish to delete this item?
    This action cannot be undone." and on "OK" removes the galley and its
    file. "Order" drags the galleys into the order the issue's page lists
    them in, with "Done" and "Cancel ordering". <sup>p</sup>

### Publishing, the current issue, unpublishing and deleting

<a id="publish-issue"></a>
16. **"Publish Issue".** "OK" in the window of Fields publishes the issue,
    whatever it holds (an issue with no article publishes without a
    warning): <sup>q</sup> <sup>td10</sup>
    - its row moves to "Back Issues" and it becomes the current issue
      (Rule 17);
    - its Date Published stays as typed on "Issue Data", or is today when
      the box was empty;
    - every article scheduled into it is published and its page goes
      live, with the issue's Date Published as its publication date
      unless its version already carries one; <sup>td30</sup>
    - published again after Rule 18, it brings back every article that
      was in it, one with an unpublished newer version included: the
      version in the issue reads "Published" again and the newer one
      stays unpublished. A declined article stays declined and its page
      "404 Not Found". The workflow offers "Decline Submission" only
      once the version is unscheduled; one declined while its version
      is still "Scheduled", which no button leads to (only the
      decision page's typed address <sup>td31</sup> or the decisions
      API <sup>td22</sup>), keeps that version "Scheduled" and offline
      too; <sup>td22</sup> <sup>td31</sup>
    - the email of Side effects goes out, and its notification is
      recorded, when the box was left ticked.
    "Cancel" closes the window and changes nothing.

<a id="current-issue"></a>
17. **The current issue.** A journal has at most one current issue: the
    one the header's "Current" opens (Rule 24) and the home page shows
    ([Appearance & theming](U10-appearance-and-theming.md), its Rule 14).
    Publishing an issue always makes it current, even an older volume
    published late. "Current Issue" on another published issue's row asks
    "Are you sure you want to set this issue as current?" and on "OK"
    makes that issue current; the current issue's own row does not offer
    it. <sup>r</sup>
18. **"Unpublish Issue".** Asks "Are you sure you want to unpublish this
    published issue?"; "OK" moves the issue back to "Future Issues" with
    its Date Published kept. Every article published in it goes back to
    "Scheduled" into it, one with an unpublished newer version too: its
    page answers "404 Not Found" until the issue is published again. An
    article with another version published in another issue stays online
    as that version, and its workflow still reads "Published". The
    journal is then left with no current issue, even when the issue
    unpublished was not the current one ⚠ [A2](#a2). <sup>s</sup>
    <sup>td11</sup> <sup>td31</sup>
19. **"Delete".** Asks "Are you sure you wish to delete this item? This
    action cannot be undone." and nothing more ⚠ [A3](#a3). "OK" removes
    the issue with its cover, its issue galleys and their files. Every
    article in it, scheduled or published, loses its issue and goes back
    to unpublished: its workflow reads "Status: Unscheduled"
    ("Unpublished" on a version that is not the article's newest, or
    while another version of it is published), and a published article's
    page goes offline, which its History does not record ⚠ [A12](#a12).
    An article with another version published in another issue stays
    online as that version, and its workflow still reads "Published".
    When the deleted issue was the current one, the
    journal is left with no current issue, even with other issues
    published: "Current" opens "No Current Issue" (Rule 24) and the home
    page loses its "Current Issue", until "Current Issue" is pressed on a
    published issue's row (Rule 17) or an issue is published. Deleting
    any other issue leaves the current one in place. <sup>t</sup>
    <sup>td12</sup> <sup>td32</sup>
20. **The order of "Back Issues".** Until someone orders them, the
    current issue comes first, then the others by Date Published, newest
    first. "Order" lets the published issues be dragged into any order,
    with "Done" and "Cancel ordering". Switching to "Future Issues" and
    back keeps the list in "Order" with the drag; leaving or reloading
    the page before "Done" drops it, and nothing asks. Once an order is
    saved, the archive follows it (Rule 25a). An issue the order holds no
    place for lands where the journal's database puts it ⚠ [A23](#a23):
    <sup>u</sup> <sup>td13</sup>
    - On PostgreSQL, at the bottom of both lists: a current issue left at
      the top when "Done" is pressed drops there at once, and an issue
      published later joins there, even as the current issue. Several
      such issues stand there in no set order among themselves: the
      newly published one can land above or below the former current one.
      <sup>td13</sup> <sup>td38</sup>
    - On MySQL and MariaDB, at the top of both lists: a current issue
      left at the top stays there, and an issue published later joins
      there (read from the code, not seen running on this version).
      <sup>f-a23</sup>

### What readers see

21. **The issue's page.** Each issue has a page at the journal's address
    followed by "issue/view/" and either the issue's ID (the number in
    the address its row's "Preview" or "View" opens, not the issue's
    "Number") or its URL Path (Rule 8). An address that names no issue of
    the journal sends a signed-out visitor to the Login page, and a
    signed-in Reader to the access-denied page, with "Invalid issue
    requested!" replacing its usual sentence
    ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md),
    its Rule 26a). The issue page's heading, breadcrumb and parts are
    those of Fields. <sup>v</sup> <sup>td19</sup> <sup>td33</sup>
22. **An unpublished issue's page is a preview.** For the roles of Actors
    row 2 it opens with the "Preview" notice at the top and lists the
    articles its "Table of Contents" tab lists, under the same titles
    (Rules 9, 9a). For anyone else it is refused
    (Actors). <sup>d</sup> <sup>w</sup> <sup>td24</sup>
23. **Which articles a published issue lists.** Every published article
    that has a version placed in the issue, shown as its current version
    (Rule 9a): an article unpublished from its own workflow drops out;
    one whose newer version is not yet published stays, shown as its
    published version; one whose version here is not the one readers get
    is listed too (Rule 23a). Sections come in
    the order of the issue's "Table of Contents" tab: the journal's
    section order until a section order is saved for the issue, then
    the issue's own (Rule 10a, with its limit [A21](#a21)). Each is
    headed by its title unless the section omits it (Settings bullet
    4), and a section with no article to show is left out. How each
    article is shown, and which galleys its summary carries, is
    [Article landing page & reading](U13-article-landing-page-and-reading.md),
    its Rule 22. <sup>w</sup> <sup>td18</sup>
23a. **An article whose published version is in another issue.** The
    first two kinds of Rule 9a are on this issue's page, and on the
    other issue's: the article is listed under the title and section of
    the version published there, and its link opens that version's page,
    whose breadcrumb and "Issue" line name the other issue ⚠
    [A17](#a17). The article stays listed even after "Remove" has taken
    the version that was in this issue offline (Rule 12a). <sup>w</sup>
    <sup>f-a17</sup> <sup>td24</sup> <sup>td26</sup>
24. **"Current".** The header's "Current" (and the journal's address
    followed by "issue" or "issue/current") opens the current issue's
    page. With no current issue it opens a page headed "No Current Issue"
    (its browser tab reads only " | {journal name}"), with the breadcrumb
    "Home / Archives / No Current Issue" and the warning "This journal has
    not published any issues.". <sup>v</sup>

<a id="archive"></a>
25. **"Archives".** The header's "Archives" opens a page headed
    "Archives" listing one issue summary (Fields) per published issue, in
    the order of Rule 25a; unpublished issues are never listed. With
    none, the page reads "This journal has not published any issues.". A
    list longer than "Items per page" is split into pages, later ones
    headed "Archives - Page {number}", with the page links of
    [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)
    (its Rule 24); a page number past the last answers "404 Not Found".
    <sup>v</sup>
25a. **The archive's order.** Once an order is saved on "Back Issues"
    (Rule 20), the archive lists the issues in that order. Before one is
    saved, it lists them in no set order: neither the current issue
    first nor newest first, as "Back Issues" does ⚠ [A13](#a13). Split
    into pages, a page can then repeat an issue from another page while
    another issue appears on no page ⚠ [A13](#a13).
    <sup>u</sup> <sup>td13</sup> <sup>f-a13</sup>
26. **A "Full Issue" link.** A PDF opens in the journal's PDF reader: a
    bar across the top holds a return arrow (read to a screen reader as
    "Return to Issue Details") and the issue's name, both leading back to
    the issue's page, and "Download"; the browser tab reads "View of
    {issue name}". Any other file downloads, an XML file included: with
    "eLife Lens Article Viewer" on (Settings › Website › "Plugins"; on
    for a new journal), an article's XML galley opens in the Lens reader,
    but an issue's XML galley still downloads
    ⚠ [→ Article landing page & reading OJS15](U13-article-landing-page-and-reading.md#ojs15).
    A galley address that names no galley of the issue (a wrong number, a
    word, another issue's galley) opens the issue's page.
    <sup>x</sup> <sup>td14</sup> <sup>td34</sup>
27. **The site's home page.** On an install whose home page lists its
    journals, each journal's entry carries "View Journal" and "Current
    Issue"; "Current Issue" opens that journal's "Current" (Rule 24),
    including for a journal with no current issue. <sup>y</sup>
    <sup>td15</sup>
28. **The journal's home page.** Its "Current Issue" part (see
    [Appearance & theming](U10-appearance-and-theming.md), its Rule 14)
    carries the current issue's name, the issue's page parts from the
    cover down (Fields) except the "URN:" line, which only the issue's
    page shows ⚠ [A25](#a25), and "View All Issues". As on the issue's
    page, the "DOI:" link opens a wrong address for a DOI holding "&"
    or "'" [A24](#a24).
    <sup>z</sup> <sup>td19</sup>

## Side effects

- **The issue email** ("Publish Issue" with its box ticked, on a journal
  that publishes online). It is queued for the site's background jobs,
  not sent during the press, and each recipient's copy comes from the
  person who published, with the subject "Just published: {issue name}
  of {journal name}". Recipients are those of Actors row 5; its text is
  the "Issue Published Notify" template on Settings › Workflow ›
  "Emails" (*Emails management*). The body holds: <sup>f</sup>
  <sup>td20</sup>
  - the issue's name as a link to its page;
  - below the message, the issue's table of contents: its articles
    under their sections, with no "Published:" line and no "URN:" line
    [A25](#a25), and a "DOI:" line only when the issue already had its
    DOI before "Publish Issue" was pressed ⚠ [A26](#a26); for a DOI
    holding "&" or "'", that line's link opens another address, as on
    the issue's page [A24](#a24);
  - the unsubscribe footer of
    [Notifications center & email preferences](U05-notifications-center-and-email-preferences.md).
- **The notification** "An issue has been published." is created by the
  same queued job for the people of Actors row 5 (those who ticked "Do
  not send me an email for these types of notifications." included),
  but it is no task and nothing on screen lists it, so only the email
  reaches anyone. <sup>f</sup>
- **Released articles.** Each article that Rule 16 publishes behaves as
  if published from its workflow: its "Activity Log & Notes" records "The
  submission was published.", or "A new version was published." for an
  article with more than one version
  ([Submission activity log & notes](U38-submission-activity-log-and-notes.md#history)),
  and no email or task tells its authors. <sup>se</sup> <sup>td35</sup>
- **Articles taken offline.** Unpublishing the issue records "The
  submission was unpublished." there, then "The submission was scheduled
  for publication."; for an article with more than one version the two
  read "A version was removed from publication." and "A new version was
  scheduled for publication.". "Remove" records the first of the two,
  then "Submission metadata updated". "Delete" records only "Submission
  metadata updated" [A12](#a12). None of the three sends anything.
  <sup>se</sup> <sup>td35</sup>
- **Identifiers.** Publishing an issue assigns its URN when the window's
  URN box is left ticked
  ([Identifiers](U44-identifiers.md), its Rule 16) and, when the journal
  assigns DOIs to issues, creates the issue's DOI (*DOIs*). <sup>q</sup>
- **Statistics.** Each opening of an issue's page and of a "Full Issue"
  is counted for Statistics › "Issues" (*Statistics — usage*); opening a
  PDF "Full Issue" counts as a download, and its "Download" counts
  again. That page shows them from the next day: its date range ends
  yesterday. <sup>se</sup>
- Nothing else sends email: creating, editing, ordering, making current,
  unpublishing and deleting are silent. <sup>se</sup>

## Settings that modify behavior

1. **"Publishing Mode"** — Settings › Distribution › "Access"
   (*Subscriptions & open access control*). Default: on a new journal no
   choice is selected, and the journal behaves as "The journal will
   provide open access to its contents." <sup>sa</sup>
   - Open access: no "Access" tab, no "Open Access" column; a new issue
     is born open access (Rule 3).
   - "The journal will require subscriptions to access some or all of its
     contents.": the window gains "Access" (Rule 5; Fields), a new issue
     is born "Subscription", and the table of contents of a
     "Subscription" issue gains "Open Access" (Rule 13).
   - "OJS will not be used to publish the journal's contents online.": a
     new issue is born "Subscription"; the issue pages, "Current" and
     "Archives" are refused to everyone but editorial roles and the
     Subscription Manager (Actors row 3), and the articles' pages are
     refused the same way. The header then offers no "Current" and no
     "Archives", and the home page no "Current Issue", for every role.
     "Publish Issue" still offers its email box, ticked, but sends no
     email and creates no notification ⚠ [A15](#a15). <sup>td16</sup>
2. **"Delayed Open Access"** — the same screen, shown while subscriptions
   are required. Default: nothing is selected, and the journal behaves as
   with "Disabled": "Publish Issue" changes neither status nor date. Set
   to a number of months ("1 Months" to "60 Months"), "Publish Issue"
   also sets the issue's "Access status" to "Subscription" and its "Open
   access date" to today plus that many months (Fields, the "Access"
   tab). Where the month meant has no such day, the date runs over into
   the month after ⚠ [A37](#a37). <sup>sa</sup> <sup>f-a37</sup>
3. **"Users must be registered and log in to view open access
   content."** — Settings › Users & Roles › "Site Access Options", under
   "View Article Content". Default: unticked.
   - Unticked: a "Full Issue" link opens for anyone (Rule 26).
   - Ticked: a signed-out visitor who presses it is sent to the Login
     page first; the issue pages themselves stay open. Once signed in
     there, the visitor gets the file. A PDF opens the reader (Rule 26);
     with a file that downloads instead, the tab stays on the Login page
     ⚠ [A38](#a38). <sup>sb</sup> <sup>td17</sup>
4. **A section's "Omit the title of this section from issues' table of
   contents."** — Settings › Journal › "Sections", the section's "Edit"
   (*Sections*). Default: unticked. Ticked: the issue's page, and the
   home page's "Current Issue", list the section's articles with no
   section heading above them (Rule 23). They then stand under the
   heading of the section above, with nothing between; listed first,
   they stand above the first heading. The editors' "Table of Contents"
   tab still shows the section. The same form's "Omit author
   names…" is [Article landing page & reading](U13-article-landing-page-and-reading.md)'s
   (its Settings bullet 10). <sup>sc</sup>
5. **"PDF.JS PDF Viewer"** — Settings › Website › "Plugins". Default: on.
   Off, a PDF "Full Issue" link downloads the file instead of opening the
   reader (Rule 26). <sup>x</sup>
6. **"Items per page"** — how many issues an "Archives" page lists
   (Rule 25); its screen and default are
   [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)'s.
   <sup>v</sup>
7. **Each person's "An issue has been published."** — Profile ›
   "Notifications" ([Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)).
   Default: "Enable these types of notifications." ticked, "Do not send me
   an email for these types of notifications." not, so both the
   notification and the email are on. The two decide who gets the email,
   and for whom the unseen notification is recorded (Side effects).
8. **Publisher IDs for issues and issue galleys, and the URN plugin** —
   Settings › Workflow › Submission › "Metadata" ("Enable for Issues",
   "Enable for Issue Galleys") and the "URN" row of Settings › Website ›
   "Plugins" ([Identifiers](U44-identifiers.md)). Default: off. On, the
   window gains "Identifiers" (Rule 5), the galley window "Publisher ID"
   (Fields) and "Publish Issue" the URN step.

## Cross-feature interactions

- *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*:
  choosing an article's issue (its Rules 3 and 14), what the issue
  decides when the article is published (its Rule 5), the journal with no
  issue (its Rule 15), and unpublishing an article from its own workflow
  (its Rule 9). This spec's "Publish Issue" releases the
  articles that spec schedules (Rule 16 here).
- *[Identifiers](U44-identifiers.md)*: the "Identifiers" tab, the issue
  galley's "Publisher ID" and the URN step of "Publish Issue".
- *[Article landing page & reading](U13-article-landing-page-and-reading.md#summary)*:
  the article summary the table of contents is made of, and an article's
  page (its breadcrumb and "Issue" line link back here).
- *[Appearance & theming](U10-appearance-and-theming.md)*: when the home
  page shows its "Current Issue" part (its Rule 14).
- *[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)*:
  the side menu's "Issues", the header's "Current" and "Archives", and
  the archive's page links.
- *[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)*:
  the "An issue has been published." preferences and the email's footer.
- *[Submission activity log & notes](U38-submission-activity-log-and-notes.md#history)*:
  the lines released, removed and unpublished articles leave.
- *[Galleys](U46-galleys.md)*: an article's own galleys, which its
  summary lists; issue galleys are this spec's.
- [Subscriptions & open access control](U51-subscriptions.md): "Publishing
  Mode", "Delayed Open Access", what "Access status", "Open access date"
  and "Open Access" let readers open, and the open-access email.
  <sup>own</sup>
- [DOIs](U45-dois.md), [Sections](U17-sections.md),
  [Emails management](U56-emails-management.md),
  [Statistics — usage](U64-usage-statistics.md),
  [Catalog management](U70-catalog-management.md),
  [Catalog browse](U68-catalog-browse.md): issue DOIs, the section form's
  title box, the "Issue Published Notify" template, issue statistics, and a
  press's counterpart to issues. <sup>own</sup>

## Canonical scenarios

Scenario 7 runs on the seeded journal and scenario 11 on the seeded press
and preprint server, with ready accounts; the others on scratch journals
with throwaway ones. The footnote holds accounts, passwords, mail
catcher's address, background-jobs command and tooling recipe. <sup>s0</sup>

1. **A journal's first issue: created, previewed and published**

   Given: Journal Manager, an Author and a Reader, and a visitor signed
   out in a second browser, on a scratch journal with no published issue
   and one unpublished issue, "Vol. 1 No. 1 (2026)", into which the
   Author's scratch article "Tidal Patterns" (section "Articles") is
   scheduled.

   - **No current issue yet**: the visitor presses "Current" in the
     journal's header: a page headed "No Current Issue", with the
     breadcrumb "Home / Archives / No Current Issue" and the warning
     "This journal has not published any issues." (Rule 24). "Archives"
     in the header opens a page headed "Archives" reading "This journal
     has not published any issues." (Rule 25). On the site's home page
     (the install's address with no journal in it), which lists the
     install's journals, this journal's entry offers "View Journal" and
     "Current Issue"; "Current Issue" opens the same "No Current Issue"
     page (Rule 27).
   - **The "Issues" page**: the Journal Manager presses the side menu's
     own "Issues" (not the one under "Statistics") and chooses "Future
     Issues": the list holds "Vol. 1 No. 1 (2026)" with "Items" 1; "Back
     Issues" reads "No Items" (Actors row 1; Fields; Rule 1).
   - **"Create Issue"**: on "Future Issues" press "Create Issue": the
     "Create Issue" window opens with the boxes "Volume", "Number",
     "Year" and "Title" all ticked [A1](#a1), and under "Date Published"
     the line "If left empty, the date will be set automatically when the
     issue is published." (Fields).
   - **Escape with an unsaved change**: type 2 in the "Volume" field, put
     the caret in the "Number" field and press Escape: the browser asks
     "The data on this form has changed. Do you wish to continue without
     saving?"; press its "Cancel": the window stays, with 2 in "Volume"
     (Fields, after the "Issue Data" table).
   - **No part ticked**: untick all four boxes and press "Save": the
     window stays open, and a notice at its top right reads "Issue
     identification is required. Please select at least one of the issue
     identification options." for a few seconds (Rule 4).
   - **A ticked part left empty**: tick "Volume", "Number" and "Year",
     type 2 in "Volume" and 1 in "Number", leave "Year" empty and press
     "Save": the notice reads "Year is required and must be a positive,
     numeric value.", and nothing on the form is marked (Rule 4).
   - **A malformed "Volume"**: replace 2 with abc in "Volume", type 2027
     in "Year" and press "Save": "Volume is required and must be a
     positive, numeric value." shows under "Volume" and in the notice
     (Rule 4; Fields).
   - **0 in "Number"**: replace abc with 2 in "Volume" and 1 with 0 in
     "Number", and press "Save": the notice reads "Number is required and
     must be a positive, numeric value.", as for an empty box (Rule 4).
   - **Saved**: "Date Published" now shows today's date ⚠ [A4](#a4);
     empty it. Replace 0 with 1 in "Number" and press "Save": the window
     closes, and "Future Issues" lists "Vol. 1 No. 1 (2026)", then "Vol.
     2 No. 1 (2027)" with "Items" 0 (Rules 1, 2, 3).
   - **"Preview"**: press the small arrow at the start of the "Vol. 1
     No. 1 (2026)" row, then "Preview": the issue's page opens in a new
     tab with the "Preview" notice at the top, the heading "Vol. 1 No. 1
     (2026)", and "Tidal Patterns" under the heading "Articles" (Rule
     22; Fields, the issue's page).
   - **"Publish Issue", then "Cancel"**: back on "Issues", the row's
     arrow › "Publish Issue": the window shows, top to bottom, the box
     "Send an email about this to all registered users." (ticked), "Are
     you sure you want to publish the new issue?", "Cancel" and "OK".
     Untick the box and press the window's "Close": the browser asks "The
     data on this form has changed. Do you wish to continue without
     saving?"; press its "Cancel": the window stays. Press Escape: the
     same question; press its "Cancel" again. Press the window's
     "Cancel": it closes without asking, and the issue stays in "Future
     Issues" (Rule 16; Fields, the "Publish Issue" window).
   - **"Publish Issue", then "OK"**: open "Publish Issue" again: the box
     is ticked again. Leave it ticked and press "OK": the row leaves
     "Future Issues", and "Back Issues" lists "Vol. 1 No. 1 (2026)" with
     today's date under "Published"; its arrow offers "Unpublish Issue"
     and no "Current Issue" (Rules 1, 16, 17).
   - **The reader side**: the visitor presses "Current": the issue's
     page opens, with the breadcrumb "Home / Archives / Vol. 1 No. 1
     (2026)", the heading "Vol. 1 No. 1 (2026)", no "Preview" notice,
     "Published:" with today's date, and "Tidal Patterns" under
     "Articles"; the browser tab reads "Vol. 1 No. 1 (2026) | {journal
     name}". Pressing "Tidal Patterns" opens the article's page (Rules
     16, 21, 23, 24; Fields).
   - **"Archives" and the site's home page**: "Archives" lists one
     issue, "Vol. 1 No. 1 (2026)" as a link to the issue's page (Rule
     25; Fields, the archive's issue summary). On the site's home page,
     this journal's "Current Issue" now opens the issue's page (Rule
     27).
   - **The issue email**: run the site's background jobs: the mail
     catcher holds, for the Journal Manager, the Author and the Reader
     each, an email from the Journal Manager with the subject "Just
     published: Vol. 1 No. 1 (2026) of {journal name}", whose body holds
     the issue's name as a link to its page and the issue's table of
     contents with "Tidal Patterns", and which ends with the unsubscribe
     footer of [Notifications center & email
     preferences](U05-notifications-center-and-email-preferences.md)
     (Actors row 5; Side effects).
   - **The email's table of contents**: in the same email, below the
     message, "Tidal Patterns" stands under the section heading
     "Articles", and the table of contents has no "Published:" line
     (Side effects, the issue email).
   - **Control**: "Vol. 2 No. 1 (2027)" is still under "Future Issues",
     and "Archives" does not list it (Rule 25). <sup>s0</sup>

2. **An issue's data: its name, description, cover, URL Path and date**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal with the published, current issue "Vol. 1 No. 1
   (2025)", dated 2025-03-01, with no title, description or cover, and
   the unpublished issue "Vol. 1 No. 2 (2026)", with no title or cover
   and a description stored in other HTML than the box's own (an
   imported one, say) that reads "Spring tides and neap tides: see the
   tide tables", then on a second line "Updated yearly", with "Spring
   tides" in bold, "neap tides" in italics and "the tide tables" a link.

   - **The window**: on "Issues" › "Back Issues", the "Vol. 1 No. 1
     (2025)" row's arrow › "Edit": a window titled "Issue Management:
     Vol. 1 No. 1 (2025)" opens on "Table of Contents", with the tabs
     "Table of Contents", "Issue Data" and "Issue Galleys" and no
     "Access" or "Identifiers" (Rule 5).
   - **A title**: choose "Issue Data", tick the "Title" box, type
     Special Issue in the "Title" field and press "Save": the window
     closes, "Your changes have been saved." shows, and the issue's row in
     "Back Issues" reads "Vol. 1 No. 1 (2025): Special Issue" (Rules 2,
     6). Every "Save" accepted below closes the window the same way; open
     it again with the row's "Edit" › "Issue Data".
   - **Fewer parts**: on "Issue Data" untick the "Number" box and press
     "Save": the row reads "Vol. 1 (2025): Special Issue" (Rule 2).
   - **Leaving with an unsaved change**: on "Issue Data" type An issue
     about tides. in "Description" and tides in "URL Path" (the
     description alone would raise no question ⚠ [A16](#a16)), then press
     the "Table of Contents" tab: the browser asks "The data on this form
     has changed. Do you wish to continue without saving?"; press its
     "Cancel": the window stays on "Issue Data" with both texts. Press the
     window's "Close": the same question; press its "Cancel" again. Put
     the caret in the "Volume" field (left in "URL Path", it would let
     the next press close the window without a question ⚠ [→ Custom pages
     & blocks A21](U09-custom-pages-and-blocks.md#a21)) and press on the
     shaded page beside the window: the same question; press its "Cancel"
     once more. Now press the form's "Cancel": the window closes without
     asking. Reopen "Edit" › "Issue Data": "Description" and "URL Path"
     are empty (Fields, after the "Issue Data" table).
   - **A URL Path**: type 123 in "URL Path" and press "Save": refused with
     "The URL path can not be a number.". Replace it with spring-2025 and
     press "Save". The visitor opens the journal's address followed by
     "issue/view/spring-2025": the issue's page opens, and so does the
     address the row's "View" opens, which carries the issue's ID (Rules
     8, 21).
   - **"Date Published" emptied**: on "Issue Data" empty "Date Published"
     and press "Save": refused with "Date Published is required when the
     issue is published.", under the box and in the notice (Rules 4, 6).
     The box now shows today's date ⚠ [A4](#a4); replace it with
     2025-04-01 and press "Save": the "Published" column of "Back Issues"
     and the issue's "Published:" line show 2025-04-01 (Rule 6).
   - **A description and a cover**: on "Issue Data" type An issue about
     tides. in "Description", press "Upload File" under "Cover image",
     choose profile-image-400.png and press "Save". Reopen "Issue Data":
     it shows the image with "Alternate text" and "Delete". Type A tide
     chart in "Alternate text" and press "Save" (Rules 6, 7; Fields).
   - **The reader side**: the visitor presses "Current": the page is
     headed "Vol. 1 (2025): Special Issue" and shows the cover, which a
     screen reader reads as "A tide chart", then "An issue about tides."
     and "Published:" with 2025-04-01. On "Archives" the issue's summary
     shows the cover as a link, "Special Issue" as a link on its own line
     with "Vol. 1 (2025)" under it, then "An issue about tides." (Rule 2;
     Fields, the issue's page and the archive's issue summary).
   - **The cover deleted**: on "Issue Data" press the cover's "Delete": it
     asks "Are you sure you wish to delete this item? This action cannot
     be undone."; press "OK": the image and its alternate text are gone.
     The visitor reloads the issue's page: it shows no cover (Rule 7;
     Fields). Press the form's "Cancel".
   - **The other issue's description, saved unchanged**: on "Future
     Issues", "Vol. 1 No. 2 (2026)"'s arrow › "Edit" › "Issue Data": press
     "Save" without changing anything: the window closes and "Your changes
     have been saved." shows (Rule 6). Press the row's arrow › "Preview":
     the issue's page opens in a new tab with the "Preview" notice and
     shows the description as the given states it: "Spring tides and neap
     tides: see the tide tables" with "Spring tides" in bold, "neap tides"
     in italics and "the tide tables" a link, then "Updated yearly" on a
     line of its own (Fields, "Description"; Rule 22).
   - **The other issue's path**: on "Future Issues", "Vol. 1 No. 2
     (2026)"'s arrow › "Edit" › "Issue Data": type spring-2025 in "URL
     Path" and press "Save": refused with "The URL path has already been
     used and can not be used again.". Replace it with `a b`, then with
     `ab-`, then with `a..b`, pressing "Save" after each: each is refused
     with "This may only contain letters, numbers, dashes, underscores and
     periods." (Rule 8).
   - **The other issue's cover**: in the same window empty "URL Path",
     press "Upload File" and choose article.pdf: refused at once with
     "File extension error.". Press "Upload File" again and choose
     cover.svg: it uploads at once; press "Save": refused with "Invalid
     cover page format. Accepted formats are .gif, .jpg, or .png." (Rule
     7). Press the form's "Cancel".
   - **Control**: reopen "Vol. 1 No. 2 (2026)"'s "Issue Data", leave
     "Date Published" empty, type a-b_c.d in "URL Path" and press "Save":
     "Your changes have been saved." (Rules 6, 8). <sup>s0</sup>

3. **The table of contents: its order and a removed article**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal with the sections "Articles" and "Reviews", in
   that order, "Reviews" with "Omit the title of this section from
   issues' table of contents." ticked, the published, current issue
   "Vol. 1 No. 1 (2026)" holding the published articles "Tidal Patterns"
   and "Coastal Winds" in "Articles" and "A Review of Tides" in
   "Reviews", and the unpublished issue "Vol. 1 No. 2 (2026)" into which
   "Storm Surges" (in "Articles") and "A Review of Storms" (in
   "Reviews") are scheduled.

   - **What the tab lists**: on "Issues" › "Back Issues" the "Vol. 1
     No. 1 (2026)" row reads "Items" 3; its arrow › "Edit" opens the
     "Table of Contents" tab: "Tidal Patterns" and "Coastal Winds" under
     "Articles", "A Review of Tides" under "Reviews", "Order" above the
     list, and no "Open Access" column (Rule 9; Fields; Settings bullets
     1, 4).
   - **The scheduled issue**: on "Future Issues", "Vol. 1 No. 2
     (2026)"'s "Edit" lists "Storm Surges" under "Articles", then "A
     Review of Storms" under "Reviews" (Rule 9).
   - **The reader side**: the visitor presses "Current": the issue's
     page lists "Tidal Patterns" and "Coastal Winds" under the heading
     "Articles", then "A Review of Tides" under that same heading, with
     nothing between and no heading "Reviews" (Rule 23; Settings bullet
     4). The visitor opens "A Review of Tides", notes its page's address
     and goes back to the issue's page.
   - **"Order", then "Done"**: back on "Vol. 1 No. 1 (2026)"'s "Table of
     Contents" press "Order", drag the lower of the two "Articles" rows
     above the other and press "Done": the tab keeps the new order, and
     the visitor, reloading the issue's page, sees the two articles in
     the same order (Rule 10).
   - **"Order", then "Cancel ordering"**: press "Order", drag the upper
     of the two "Articles" rows below the other and press "Cancel
     ordering": the tab shows the order "Done" saved (Rule 10).
   - **An article dragged toward another section, and one above its
     heading**: press "Order"; drag "A Review of Tides" up between the
     two "Articles" rows and release it: it is still under the "Reviews"
     heading. Drag the lower of the two "Articles" rows above the
     "Articles" heading and release it. Press "Done": the tab lists that
     article first under "Articles", the other after it, and "A Review of
     Tides" under "Reviews"; the visitor, reloading the issue's page, sees
     the two "Articles" articles in the same order, then "A Review of
     Tides" (Rules 10, 10b).
   - **"Done" with no message, then a drag left unsaved**: press
     "Order", drag the lower of the two "Articles" rows above the other
     and press "Done": no message shows, and the tab keeps the new order.
     Press "Order" again, drag the lower of the two "Articles" rows above
     the other, then press the window's "Issue Data" tab: it opens, and
     no question is asked. Press "Table of Contents": the list is out of
     "Order", with no "Done" or "Cancel ordering" under it, and lists the
     two "Articles" articles in the order "Done" saved (Rule 10).
   - **A section dragged by its heading**: press "Order"; drag the
     "Articles" heading and release it with the pointer on the lower of
     its two articles: the list is as it was. Drag the "Reviews" heading
     above the "Articles" heading and release it: "Reviews" moves up with
     "A Review of Tides", and "Articles" follows with its two articles in
     their order. Press "Done": the tab keeps that order, and the
     visitor, reloading the issue's page, sees "A Review of Tides" first,
     above the first heading, then the heading "Articles" with its two
     articles (Rules 10a, 23; Settings bullet 4). Close the window: Settings › Journal › "Sections" still lists "Articles" above
     "Reviews", and on "Issues" › "Future Issues", "Vol. 1 No. 2
     (2026)"'s "Edit" still lists "Articles" above "Reviews". Back on
     "Back Issues", "Vol. 1 No. 1 (2026)"'s "Edit" lists "Reviews" above
     "Articles" (Rule 10a).
   - **The lower article unpublished, then published again**: on the same
     tab, the arrow of the lower of the two "Articles" rows ›
     "Submission" opens the article's workflow (Rule 11). On its "Title &
     Abstract" press "Unpublish", then "Unpublish" in the question. Press
     "Schedule For Publication": the confirmation window opens at once,
     asking for no issue; press its "Publish" (see [Publish, schedule &
     versions](U49-publish-schedule-and-versions.md), its Rules 3, 9 and
     10). Back on "Issues" › "Back Issues", "Vol. 1 No. 1 (2026)"'s
     "Edit" lists the two "Articles" articles in the order "Done" saved,
     and the visitor, reloading the issue's page, sees them in the same
     order (Rule 10c).
   - **A new version of the lower article**: open the same article's
     workflow again, press "Create New Version" on its "Title & Abstract"
     and "Yes" in the question. Open "Title & Abstract" again and choose
     version 2 in "All Versions"; press "Publish": the confirmation window
     opens at once; press its "Publish" (see [Publish, schedule &
     versions](U49-publish-schedule-and-versions.md), its Rules 3b and
     11). The issue's "Table of Contents" tab, opened again, and the
     visitor's reloaded issue page still list the two articles in the
     order "Done" saved (Rule 10c). The visitor opens the lower article
     and notes its page's address.
   - **"Submission"**: "A Review of Tides"'s arrow › "Submission": the
     article's workflow opens; note its address and the lines its
     "Activity Log" › "History" holds (see [Submission activity log &
     notes](U38-submission-activity-log-and-notes.md#history)), and go
     back to "Issues" (Rule 11).
   - **"Remove"**: on "Vol. 1 No. 1 (2026)"'s "Table of Contents",
     "A Review of Tides"'s arrow › "Remove": a window "Remove Article
     From Issue" asks "Are you sure you wish to remove this article from
     the issue? The article will be available for scheduling in another
     issue."; press "OK": the article leaves the tab, and so does the
     "Reviews" heading, whose last article it was (Rule 12).
   - **After the removal**: the visitor reloads the issue's page: "A
     Review of Tides" is gone, and the two "Articles" articles stand in
     the saved order; the visitor opens the article's noted address: its
     page is offline (Rules 12, 23). The Journal Manager opens the
     workflow's noted address: it reads "Status: Unscheduled", and its
     "Schedule For Publication" opens the confirmation window at once,
     asking for no issue (Rule 12); close it without confirming. "History"
     has gained "The submission was unpublished." and "Submission metadata
     updated" (Side effects).
   - **"Remove" with two versions published**: versions 1 and 2 of the
     lower article are both published in this issue. On "Vol. 1 No. 1
     (2026)"'s "Table of Contents", its arrow › "Remove" › "OK": it leaves
     the tab. The visitor opens its noted address: the article's page is
     offline, no earlier version in its place (Rule 12).
   - **An article moved to another section**: on "Issues" › "Future
     Issues", "Vol. 1 No. 2 (2026)"'s "Edit": "Storm Surges"'s arrow ›
     "Submission" opens the article's workflow (Rule 11). In its side
     menu, under "Publication", open "Issue", choose "Reviews" in
     "Section" and press "Save". Back on "Issues" › "Future Issues", "Vol.
     1 No. 2 (2026)"'s "Edit" lists "Storm Surges" and "A Review of
     Storms" under "Reviews", in either order ⚠ [A22](#a22), and no
     "Articles" heading; the row's arrow › "Preview" opens the issue's
     page listing both articles and no "Articles" heading (Rules 10b, 22;
     Settings bullet 4).
   - **Control**: the visitor's issue page still lists the upper of the
     two "Articles" articles, which nobody removed. Run the site's
     background jobs: the mail catcher holds no email that arrived after
     the first "OK" on "Remove" (Rule 12; Side effects). <sup>s0</sup>

4. **Issue galleys and the "Full Issue"**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal in English and French, for its interface and its
   forms alike, with English its primary language and the published,
   current issue "Vol. 1 No. 1 (2026)", which has no issue galley. Both
   read the journal in English.

   - **The empty tab**: on "Issues" › "Back Issues", the row's arrow ›
     "Edit" › "Issue Galleys": the list reads "No Items", with "Create
     Issue Galley" above it and no "Order" (Fields).
   - **No file**: press "Create Issue Galley", type PDF in "Galley
     Label", leave "Language" as it arrives and press "Save" with no
     file: the window stays open and the notice at its top right reads
     "A file upload is required." (Rule 14a).
   - **No label**: press "Upload File" under "Issue Galley" and choose
     article.pdf, empty "Galley Label" and press "Save": "This field is
     required." shows under "Galley Label" (Rule 14a).
   - **Saved**: type PDF in "Galley Label" and press "Save": the window
     closes and the list shows "PDF" (Rule 14).
   - **The window left with an unsaved change**: press "Create Issue
     Galley", type Draft in "Galley Label" and press the window's "Close":
     the browser asks "The data on this form has changed. Do you wish to
     continue without saving?"; press its "Cancel": the window stays, with
     "Draft" in the box. Press the window's own "Cancel": it closes
     without asking, and the list holds "PDF" alone (Fields, the issue
     galley window).
   - **The window left after an upload alone**: press "Create Issue
     Galley", upload notes.md, change nothing else and press "Close": the
     window closes without a question, and the list still holds "PDF"
     alone (Fields, the issue galley window).
   - **A second galley, in French**: press "Create Issue Galley", upload
     notes.md, type Notes in "Galley Label", choose French in "Language"
     and press "Save": "Notes" joins the end of the list, and "Order"
     shows above it (Rule 14; Fields).
   - **The reader side**: the visitor presses "Current": under the
     heading "Full Issue" the page lists "PDF", then "Notes (French
     (Canada))", the language named because it is not the page's. Press
     "PDF": the journal's PDF reader opens, with a bar across the top
     holding a return arrow (read to a screen reader as "Return to Issue
     Details"), "Vol. 1 No. 1 (2026)" and "Download"; the browser tab
     reads "View of Vol. 1 No. 1 (2026)". Press the return arrow: the
     issue's page is back. Press "Notes (French (Canada))": the file
     downloads (Actors row 4; Rule 26; Fields).
   - **"Order"**: the Journal Manager presses "Order" on "Issue
     Galleys", drags "Notes" above "PDF" and presses "Done". The visitor
     reloads the issue's page: "Notes (French (Canada))", then "PDF" (Rule
     15).
   - **A file replaced**: "PDF"'s "Edit" opens "Edit Issue Galley" with
     "PDF" in "Galley Label" and "article.pdf" as a link under "Issue
     Galley"; press "Upload File", choose replacement.pdf and press
     "Save". Reopen "Edit": the link reads "replacement.pdf" (Rule 15;
     Fields).
   - **A galley deleted**: "Notes"'s "Delete" asks "Are you sure you
     wish to delete this item? This action cannot be undone."; press
     "OK": "Notes" leaves the list. The visitor reloads the issue's
     page: "Full Issue" lists "PDF" alone (Rule 15).
   - **An address that names no galley**: the visitor presses "PDF",
     changes the number at the end of the reader's address to 999999 and
     opens that address: the issue's page opens (Rule 26).
   - **Control**: the visitor's "PDF" still opens the PDF reader (Rule
     26). <sup>s0</sup>

5. **The current issue and the order of "Back Issues"**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal with the published issues "Vol. 1 No. 1 (2024)"
   dated 2024-03-01, "Vol. 2 No. 1 (2025)" dated 2025-03-01 (the current
   issue) and "Vol. 3 No. 1 (2026)" dated 2026-03-01, and the unpublished
   issue "Vol. 4 No. 1 (2027)" holding no article.

   - **Before any order**: "Issues" › "Back Issues" lists "Vol. 2 No. 1
     (2025)", "Vol. 3 No. 1 (2026)", "Vol. 1 No. 1 (2024)", with "Order"
     above the list: the current issue first, then the others newest
     first (Rule 20). The visitor's "Current" opens "Vol. 2 No. 1
     (2025)" (Rule 24).
   - **"Current Issue"**: "Vol. 2 No. 1 (2025)"'s arrow offers no
     "Current Issue". On "Vol. 3 No. 1 (2026)"'s arrow press "Current
     Issue": it asks "Are you sure you want to set this issue as
     current?"; press "OK". The visitor's "Current" now opens "Vol. 3
     No. 1 (2026)", and after a reload "Back Issues" lists "Vol. 3 No. 1
     (2026)", "Vol. 2 No. 1 (2025)", "Vol. 1 No. 1 (2024)" (Rules 17,
     20).
   - **"Order", then "Done"**: press "Order", drag "Vol. 1 No. 1
     (2024)" to the top and press "Done": "Back Issues" lists "Vol. 1
     No. 1 (2024)", "Vol. 3 No. 1 (2026)", "Vol. 2 No. 1 (2025)", and
     the visitor's "Archives" lists them in the same order (Rules 20,
     25a).
   - **"Order", then "Cancel ordering"**: press "Order", drag "Vol. 2
     No. 1 (2025)" to the top and press "Cancel ordering": the list is
     as "Done" left it (Rule 20).
   - **"Order", then the page left before "Done"**: press "Order" and
     drag "Vol. 2 No. 1 (2025)" to the top. Choose "Future Issues", then
     "Back Issues": the list is still in "Order", with "Vol. 2 No. 1
     (2025)" at the top. Reload the page: no question is asked, and "Back
     Issues" lists the issues as "Done" left them (Rule 20).
   - **Published later**: on "Future Issues", "Vol. 4 No. 1 (2027)"'s
     arrow › "Publish Issue"; untick "Send an email about this to all
     registered users." and press "OK": it publishes with no warning
     though it holds no article. The visitor's "Current" opens it, and
     "Back Issues" and "Archives" both list it; where in the two lists it
     stands is not judged ⚠ [A23](#a23) (Rules 16, 17, 20, 25).
   - **Control**: "Vol. 4 No. 1 (2027)"'s arrow offers no "Current
     Issue", and "Vol. 3 No. 1 (2026)"'s offers it again (Rule 17).
     <sup>s0</sup>

6. **"Unpublish Issue" and "Delete"**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal with the published issues "Vol. 1 No. 1 (2025)",
   dated 2025-03-01 and holding the published article "Tidal Patterns",
   and "Vol. 1 No. 2 (2026)", dated 2026-03-01, the current issue,
   holding the published articles "Coastal Winds", which has a newer
   version 2 not yet published, and "Harbour Lights", published from its
   Copyediting stage and never sent to review.

   - **The pages before**: the visitor opens "Coastal Winds" and
     "Harbour Lights" from the issue's page that "Current" opens, and
     notes their addresses; the issue's row on "Back Issues" reads
     "Items" 2.
   - **"Unpublish Issue"**: on "Issues" › "Back Issues", "Vol. 1 No. 2
     (2026)"'s arrow › "Unpublish Issue" asks "Are you sure you want to
     unpublish this published issue?"; press "OK": the issue moves to
     "Future Issues", and its "Edit" › "Issue Data" still shows
     2026-03-01 in "Date Published" (Rule 18).
   - **The reader side**: the visitor reloads "Coastal Winds"'s page: it
     answers "404 Not Found". "Current" opens "No Current Issue", and
     "Archives" lists "Vol. 1 No. 1 (2025)" alone (Rules 18, 24, 25).
   - **The History**: open "Coastal Winds"'s workflow (the arrow ›
     "Submission" on "Vol. 1 No. 2 (2026)"'s "Table of Contents"): the
     header's "Activity Log" › "History" holds "A version was removed
     from publication." and "A new version was scheduled for
     publication.", the wording of an article with more than one
     version (Side effects). Note the workflow's address.
   - **A declined article**: open "Harbour Lights"'s workflow the same
     way: its version is "Scheduled" again, and neither its "Submission"
     nor its "Copyediting" entry offers "Decline Submission" (Rule 16). On
     its "Title & Abstract" press "Unschedule", then "Unschedule" in the
     question. On "Copyediting" press "Cancel Copyediting", skip the email
     and record the decision, which takes the article back to its
     Submission stage (see [Copyediting
     stage](U32-copyediting-stage.md#move-to-review), its Rule 9a). On
     "Submission" press "Decline Submission", now offered, skip the email
     and record the decision: the workflow reads "Declined".
   - **Published again**: on "Future Issues", "Vol. 1 No. 2 (2026)"'s
     arrow › "Publish Issue"; untick the email box and press "OK". The
     visitor reloads "Coastal Winds"'s page: it opens again, and
     "Current" opens "Vol. 1 No. 2 (2026)", whose page lists "Coastal
     Winds" alone; "Harbour Lights"'s page still answers "404 Not
     Found", and the row on "Back Issues" reads "Items" 1. "Coastal
     Winds"'s workflow, with each version chosen in "All Versions", reads
     "Status: Published" on version 1 and "Status: Unpublished" on version
     2, and its "History" now holds "A new version was published." (Rules
     16, 17, 18; Fields "Items"; Side effects).
   - **"Remove" with a newer version waiting**: on "Back Issues", "Vol. 1
     No. 2 (2026)"'s "Edit": "Coastal Winds"'s arrow › "Remove" › "OK":
     the tab reads "No Items" (Rules 9, 12). The visitor reloads "Coastal
     Winds"'s page: it answers "404 Not Found". The Journal Manager opens
     its workflow, "Title & Abstract": it shows version 2, "Status:
     Unscheduled"; version 1, chosen in "All Versions", reads "Status:
     Unpublished" (Rule 12).
   - **The waiting version published**: open the workflow afresh and on
     "Title & Abstract" press "Schedule For Publication": the confirmation
     window opens at once, asking for no issue; press its "Publish":
     version 2 reads "Status: Published" and version 1 still "Status:
     Unpublished". The visitor reloads "Coastal Winds"'s page: it opens
     again (Rule 12).
   - **"Delete"**: on "Back Issues", "Vol. 1 No. 2 (2026)"'s arrow ›
     "Delete" asks "Are you sure you wish to delete this item? This
     action cannot be undone." and nothing about its article ⚠
     [A3](#a3); press "OK": the row is gone, and "Back Issues" lists "Vol.
     1 No. 1 (2025)" alone (Rule 19).
   - **After the delete**: the visitor reloads "Coastal Winds"'s page: it
     answers "404 Not Found". Its workflow reads "Status: Unpublished" on
     version 1 and "Status: Unscheduled" on version 2 (Rule 19); its
     "History" is left unread ⚠ [A12](#a12).
   - **Control**: "Tidal Patterns" stays listed on "Vol. 1 No. 1
     (2025)"'s page, opened from "Archives", throughout (Rules 19, 25).
     <sup>s0</sup>

7. **Who may open "Issues" and an unpublished issue's page**

   Given: the Journal Manager, a Section Editor, a Copyeditor, an Author
   and a Reader, and a visitor signed out, on the seeded journal with its
   published issue "Vol. 1 No. 2 (2014)" and its unpublished issue "Vol.
   2 No. 1 (2015)".

   - **The Journal Manager**: the side menu's own "Issues", between
     "Editor Dashboard" and "DOIs", opens the "Issues" page; copy its
     address. On "Future Issues", "Vol. 2
     No. 1 (2015)"'s arrow › "Preview" opens the issue's page with the
     "Preview" notice; copy that address too (Actors rows 1, 2).
   - **The Section Editor and the Copyeditor**: neither's side menu has
     that entry, and the "Issues" address opens the access-denied page.
     The preview's address opens the issue's page with the "Preview"
     notice (Actors rows 1, 2; Rule 22).
   - **The Section Editor's "Issues" under "Statistics"**: in the side
     menu open "Statistics" and press "Issues": the issue statistics open,
     not the "Issues" page (Actors row 1).
   - **The Author and the Reader**: the "Issues" address opens the
     access-denied page, and the preview's address is refused: no
     issue's page opens (Actors rows 1, 2).
   - **The Reader at an address that names no issue**: the Reader opens
     the journal's address followed by "issue/view/999999": the
     access-denied page opens, reading "Invalid issue requested!" in
     place of the sentence the "Issues" address gave, "The current role
     does not have access to this operation.", and no issue's page opens
     (Rule 21). Know the page by its sentence: its heading is empty
     ⚠ [→ Navigation menus & site chrome A3](U08-navigation-menus-and-site-chrome.md#a3).
   - **Signed out**: the "Issues" address and the preview's address each
     open the Login page, and so does the journal's address followed by
     "issue/view/999999", which names no issue (Actors rows 1, 2; Rule
     21).
   - **Control**: each of them, the visitor included, opens "Vol. 1 No.
     2 (2014)" with the header's "Current" (Actors row 3). <sup>s0</sup>

8. **A journal that requires subscriptions**

   Given: Journal Manager, on a scratch journal whose "Publishing Mode"
   is "The journal will require subscriptions to access some or all of
   its contents.", with the unpublished issue "Vol. 1 No. 1 (2026)" into
   which the scratch article "Tidal Patterns" is scheduled.

   - **The window's tabs**: on "Issues" › "Future Issues", the row's
     arrow › "Edit": the tabs read "Table of Contents", "Issue Data",
     "Issue Galleys" and "Access" (Rule 5; Settings bullet 1).
   - **"Access"**: the tab holds "Access status" on "Subscription",
     "Open access date", "Cancel" and "Save" (Fields; Rule 3).
   - **"Open Access"**: on "Table of Contents" the "Tidal Patterns" row
     carries an "Open Access" tick box; tick it, close the window and
     reopen "Edit": the box is still ticked (Rule 13).
   - **"Access status" changed**: on "Access" choose "Open access" in
     "Access status" and press "Save": the window closes. Reopen "Edit":
     "Access" shows "Access status" on "Open access", and the "Table of
     Contents" has no "Open Access" column (Fields, the "Table of
     Contents" and "Access" tabs).
   - **A new issue**: press "Create Issue", type 1 in "Volume", 2 in
     "Number" and 2026 in "Year", untick "Title" and press "Save". "Vol.
     1 No. 2 (2026)"'s "Edit" › "Access" shows "Access status" on
     "Subscription" (Rule 3; Settings bullet 1).
   - **Control**: on the open-access journals of scenarios 2 and 3 the
     same window had no "Access" tab and the "Table of Contents" no
     "Open Access" column (Settings bullet 1). <sup>s0</sup>

9. **A journal that does not publish online**

   Given: the Journal Manager, a Section Editor, a Subscription Manager,
   a Reader, an Author, a Translator and a Reviewer, and a visitor signed
   out, on a scratch journal whose "Publishing Mode" is "OJS will not be
   used to publish the journal's contents online.", with the published
   issue "Vol. 1 No. 1 (2026)" holding the published article "Tidal
   Patterns" and the unpublished issue "Vol. 1 No. 2 (2026)".

   - **The addresses**: the Journal Manager opens "Issues" › "Back
     Issues", the row's arrow › "View": the issue's page opens in a new
     tab; copy its address and that of "Tidal Patterns"'s page (Actors
     row 3).
   - **Signed out**: the journal's header has no "Current" and no
     "Archives", and its home page no "Current Issue". The issue's
     address and the article's address each open the Login page
     (Settings bullet 1; Actors row 3).
   - **The Reader, the Author, the Translator and the Reviewer**: each
     one's header has no "Current" and no "Archives"; the issue's address
     and the article's address each open the access-denied page "This
     journal does not publish its content online." (Settings bullet 1;
     Actors row 3).
   - **The Section Editor and the Subscription Manager**: each one's
     header has no "Current" and no "Archives"; the issue's address
     opens the page headed "Vol. 1 No. 1 (2026)" with "Tidal Patterns",
     and the article's address opens the article's page (Actors row 3;
     Settings bullet 1).
   - **"Publish Issue"**: the Journal Manager opens "Vol. 1 No. 2
     (2026)"'s "Publish Issue": the box "Send an email about this to all
     registered users." arrives ticked ⚠ [A15](#a15); press "OK": the
     issue moves to "Back Issues". Run the site's background jobs: the
     mail catcher holds no "Just published: Vol. 1 No. 2 (2026) of
     {journal name}" email for any of the journal's accounts (Settings
     bullet 1).
   - **Control**: on the seeded journal, which publishes online, the
     signed-out visitor's header offers "Current" and "Archives"
     (Settings bullet 1). <sup>s0</sup>

10. **Registered readers only, with the PDF reader off**

    Given: a Reader, signed out, on a scratch journal with "Users must
    be registered and log in to view open access content." ticked and
    "PDF.JS PDF Viewer" off, with the published, current issue "Vol. 1
    No. 1 (2026)" whose issue galley is "PDF".

    - **Signed out**: press "Current" in the header: the issue's page
      opens and lists "PDF" under "Full Issue"; press "PDF": the Login
      page opens (Settings bullet 3).
    - **Signed in**: sign in there as the Reader; the file may download at
      once, and the page the browser is then left on is not judged ⚠
      [A38](#a38). Press "Current" in the header, then "PDF" again: the
      browser downloads the file instead of opening the PDF reader (Actors
      row 4; Settings bullets 3, 5).
    - **Control**: scenario 4's signed-out visitor, on a journal with the
      box unticked and "PDF.JS PDF Viewer" on (both install defaults),
      opened "PDF" at once in the PDF reader (Settings bullets 3, 5).
      <sup>s0</sup>

11. **No issues** {OMP OPS}

    Given: Press Manager (Preprint Server Manager), and a visitor signed
    out, on the seeded press (the seeded preprint server).

    - **The side menu**: the Press Manager's editorial side menu has no
      "Issues" (Purpose, the absence paragraph).
    - **The header**: the visitor's header has no "Current" (Purpose,
      the absence paragraph).
    - **An issue address**: the visitor opens the press's (the
      server's) address followed by "issue/current": no issue's page
      opens (Purpose, the absence paragraph).
    - **Control**: on the seeded journal the Journal Manager's side menu
      has its own "Issues", and the visitor's "Current", like the
      journal's address followed by "issue/current", opens "Vol. 1 No. 2
      (2014)" (Actors rows 1, 3; Rule 24). <sup>s0</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - an issue saved with no year, last on "Future Issues" (Rule 1)
  - "Unpublish Issue" and "Delete" on an issue whose article has an
    earlier version published in another issue: the article stays online
    as that version (Rules 18, 19)
  - an "Open Access" tick while the list is in "Order", ending "Order"
    and dropping the drag (Rule 10)
  - a Site Administrator with no role in the journal, opening "Issues" by
    its address with no side menu (Actors row 1)
  - an article declined while its version still reads "Scheduled", which
    no button leads to (Rule 16), on neither the "Table of Contents" tab
    nor the preview, nor published with the issue (Rules 9, 16, 22)
- **Nothing new to test**:
  - a cover saved for the journal's primary language, shown on the
    issue's page in another interface language while "Issue Data"
    there shows none (Rule 7; Fields, the issue's page)
  - an "Archives" page number past the last, answering "404 Not Found"
    (Rule 25)
  - the Editor, the Production Editor and the Site Administrator,
    offered the "Issues" page the Journal Manager of scenarios 1 to 6
    is (Actors row 1)
  - the Guest Editor and the other assistant roles, offered what the
    Section Editor and the Copyeditor of scenario 7 are (Actors rows 1,
    2)
  - a DOI holding `<` or `"`, its "DOI:" line reading "%3c" or "%22"
    in the text and the link alike: a wording variant of the "DOI:" line
    no scenario here reads (Fields, the issue's page)
- **Register carries it**:
  - A1 ("Create Issue" refusing its own ticked "Title" with a passing
    notice; Rule 3; scenario 1 passes the ticked box)
  - A2 (unpublishing a back issue that is not current leaving no
    current issue; Rule 18)
  - A5 (a "Volume" over 32767 failing the save and leaving "Save" greyed;
    Fields)
  - A6 (a "Year" with letters saved as its leading digits, one of letters
    alone as 0; Fields)
  - A7 (an archive cover with no alternate text read as nothing; Fields,
    the archive's issue summary)
  - A8 ("Future Issues" comparing numbers as text; Rule 1)
  - A11 (an interface-only language refused for an issue galley, and a
    galley in a forms-only language changing language at "Save"; Rules
    14a, 15)
  - A12 (a deleted issue's articles taken offline with no line for it in
    their History; Rule 19; scenario 6 passes it)
  - A13 ("Archives" in no set order before "Back Issues" is ordered;
    Rule 25a)
  - A15 (the email box still offered, ticked, on a journal that does not
    publish online; Settings bullet 1; scenario 9 passes it)
  - A16 (another tab, "Close", a press beside the window and a reload
    asking nothing after text typed only in "Description"; Fields, after
    the "Issue Data" table; scenario 2 passes it)
  - A17 (an article listed under a version that is in another issue, its
    place there changed by "Done" here, and its "Open Access" box doing
    nothing; Rules 9a, 10, 13, 23a)
  - A18 ("Remove" on an article published in another issue too, taking
    this issue's version offline and leaving the article in the issue;
    Rule 12a)
  - A19 (a saved "Issue Data" dropping its issue below another back
    issue published earlier the same day; Rule 6)
  - A21 (an issue's saved section order changing after the journal's
    sections are reordered; Rules 10a, 23)
  - A22 (a section's never-ordered articles changing order between
    loads, and the tab and the issue's page disagreeing; Rule 10;
    scenario 3 passes it)
  - A23 (where an issue without a saved place lands in "Back Issues" and
    "Archives"; Rule 20; scenario 5 publishes one and leaves its place
    unread)
  - A24 (an issue's DOI or URN holding "&" or "'" whose link opens
    another address; Fields, the issue's page; Rule 28; Side effects,
    the issue email)
  - A25 (the home page's "Current Issue" and the "Just published" email
    without the issue's "URN:" line; Rule 28; Side effects, the issue
    email)
  - A26 (the "Just published" email without the issue's "DOI:" line
    when "Publish Issue" made the DOI; Side effects, the issue email)
  - A27 (an issue page's browser tab without the part of the name in
    angle brackets; Fields, the issue's page)
  - A28 (the "Issue Management" window's title showing an "&", "<" or
    ">" of the name as its code; Rule 5)
  - A29 (a version waiting unpublished at "Done" taking its article to
    the top of the section when published; Rule 10c)
  - A30 (the "Title" box, and a published issue's "Date Published", with
    no name for a screen reader; Fields)
  - A31 (an article added after "Done" going to the top of its section;
    Rule 10c)
  - A32 (a mistyped "Date Published" saved as another date, or not at
    all; Fields; Rule 6)
  - A33 ("Close" asking nothing after a "Save" refused by a message;
    Fields)
  - A34 (every "Full Issue" link read as "Full Issue" by a screen
    reader; Fields, the issue's page)
  - A35 (a .gif cover refused, though the message for an SVG names it;
    Rule 7)
  - A36 (a refused "Save" losing a new cover, or a stored cover's
    alternate text; Rule 7; scenario 2 makes its refused saves on that
    issue before it has a cover)
  - A37 (an "Open access date" running over into the next month;
    Settings bullet 2)
  - A38 (the tab left on the Login page after signing in for a file that
    downloads; Settings bullet 3; scenario 10 passes near it)
  - Rule 19, which records it itself, with no entry here (after "Delete"
    on the current issue no other published issue is current until
    "Current Issue" is pressed on one or an issue is published; scenario
    6 deletes the current issue and leaves "Current" unread)
- **Owned by another feature**:
  - the issue's "Identifiers" tab, the issue galley's "Publisher ID" and
    the URN step of "Publish Issue", including its line "The URN {urn}
    has been assigned." on an issue published before (Actors row 6;
    Fields, the "Publish Issue" window; Settings bullet 8;
    *[Identifiers](U44-identifiers.md)*, scenario 6)
  - an issue published with its URN box unticked, given no URN (Side
    effects, "Identifiers"; *[Identifiers](U44-identifiers.md)*,
    scenario 6)
  - placing an article in an issue (Actors row 7; *[Publish, schedule &
    versions](U49-publish-schedule-and-versions.md)*, scenario 11)
  - "Archives" over more than one page (Rule 25; *[Navigation menus &
    site chrome](U08-navigation-menus-and-site-chrome.md)*, scenario 10)
  - "Items per page" (Settings bullet 6; *[Navigation menus & site
    chrome](U08-navigation-menus-and-site-chrome.md)*, scenario 10)
  - the journal home page's "Current Issue" part (Rule 28;
    *[Appearance & theming](U10-appearance-and-theming.md)*, scenario
    10)
  - a person's "An issue has been published." turned off (Settings
    bullet 7; *[Notifications center & email
    preferences](U05-notifications-center-and-email-preferences.md)*,
    scenario 9)
  - the two boxes of "An issue has been published." as they arrive in the
    profile (Settings bullet 7; *[Notifications center & email
    preferences](U05-notifications-center-and-email-preferences.md)*,
    scenario 7)
  - "Delayed Open Access" as it arrives and set to a number of months,
    with the "Access status" and "Open access date" "Publish Issue" then
    sets (Settings bullet 2; *[Subscriptions & open access
    control](U51-subscriptions.md)*)
  - issue views and downloads in Statistics › "Issues" (Side effects,
    "Statistics"; *[Statistics — usage](U64-usage-statistics.md)*)
  - an issue's XML galley with "eLife Lens Article Viewer" on (Rule 26;
    *[Article landing page & reading](U13-article-landing-page-and-reading.md)*,
    its register entry OJS15)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-25; A17, A18 2026-09-28;
A19, A20 2026-10-05; A21, A22 2026-10-08; A24, A25 2026-12-02; A26
2026-12-04; A27, A28 2026-12-09; A29 2026-12-29; A5, A6, A9 to A12,
A14, A16 to A18, A20 to A23 and A30 to A38 2026-12-31), unreviewed unless an entry notes
otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | "Create Issue" arrives with "Title" ticked and refuses an untitled issue with only a passing notice | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A2](#a2) | Unpublishing an older back issue leaves the journal with no current issue | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A4](#a4) | After a refused "Save" on an issue's form, an empty "Date Published" shows today's date | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [A5](#a5) | "Save" with a "Volume" over 32767 saves nothing, shows nothing and stays greyed | 🐞 | medium · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A6](#a6) | "Year" accepts letters: "20a6" is saved as 20, and "abcd" as 0, without a message | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A8](#a8) | "Future Issues" lists "No. 10" before "No. 2" of the same volume and year | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A11](#a11) | An issue galley in an interface-only language is refused as if no language were chosen, and one in a forms-only language changes language at "Save" | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A12](#a12) | After "Delete" on an issue, its articles' History does not say they were taken offline | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A13](#a13) | A journal's "Archives" lists its issues in no set order, and its pages can skip one, until a manager orders "Back Issues" | 🐞 | medium | issues (claude), 2026-12-21 — re-verified |
| [A16](#a16) | With only "Description" changed on "Issue Data", every way out loses the text without the unsaved-change question | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A17](#a17) | An issue lists an article under a version that is in another issue, linking to a page that names the other issue | 🐞 | medium | issues (claude), 2026-12-21 — re-verified |
| [A18](#a18) | On an article published in another issue too, "Remove" leaves it in the issue and takes offline the version this issue published | 🐞 | medium | issues (claude), 2026-12-21 — re-verified |
| [A19](#a19) | Saving an issue's "Issue Data" drops it below the other issues published the same day on "Back Issues" | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A21](#a21) | An issue's saved section order changes when a manager reorders the journal's sections | 🐞 | medium | issues (claude), 2026-10-15 — re-verified |
| [A23](#a23) | Ordering "Back Issues" drops the current issue to the bottom on PostgreSQL, where a new issue then lands above or below it; on each database a new issue lands in a different place | 🐞 | medium | @beaug, 2026-12-10; issues (claude), 2026-11-17 — re-verified |
| [A24](#a24) | A reader pressing an issue's DOI or URN link that holds "&" or "'" reaches another address | 🐞 | low | issues (claude), 2026-12-02 — re-verified |
| [A25](#a25) | The journal home page's "Current Issue" and the "Just published" email leave out the issue's "URN:" line | 🐞 | low | issues (claude), 2026-12-02 — re-verified |
| [A26](#a26) | The "Just published" email leaves out the issue's "DOI:" line when "Publish Issue" itself gave the issue its DOI | 🐞 | minor | — |
| [A27](#a27) | The browser tab of an issue's page leaves out any part of the issue's name written in angle brackets | 🐞 | minor | — |
| [A28](#a28) | The "Issue Management" window's title shows an "&", "<" or ">" of the issue's name as `&amp;`, `&lt;` or `&gt;` | 🐞 | minor | — |
| [A29](#a29) | An article whose newer version was waiting unpublished at "Done" jumps to the top of its section when that version is published | 🐞 | user-visible | — |
| [A30](#a30) | An issue's "Title" box, and a published issue's "Date Published" box, have no name for a screen reader | 🐞 | minor | — |
| [A31](#a31) | An article added to an issue already in order goes to the top of its section | 🐞 | low | — |
| [A32](#a32) | A mistyped "Date Published" is saved as another date, or not at all, and nothing says so | 🐞 | user-visible | — |
| [A33](#a33) | After a "Save" refused by a message, "Close" asks nothing and everything typed is lost | 🐞 | user-visible | — |
| [A34](#a34) | A screen reader reads every link under "Full Issue" as "Full Issue", never by its label | 🐞 | minor | — |
| [A36](#a36) | A refused "Save" makes the form forget the cover: a new one is not stored, and a stored one loses its alternate text | 🐞 | user-visible | — |
| [A3](#a3) | "Delete" takes an issue's published articles offline behind a generic confirmation | ❓ | user-visible | — |
| [A7](#a7) | On "Archives", a cover with no alternate text is a link with no name | ❓ | minor | — |
| [A15](#a15) | On a journal that does not publish online, "Publish Issue" still offers its email, ticked, and sends nothing | ❓ | user-visible | — |
| [A22](#a22) | Until the first "Done" in an issue's "Order", a section's articles can change order between loads, on the published issue's page too, and the tab and the page can disagree | ❓ | user-visible | — |
| [A35](#a35) | The refusal of an SVG cover names .gif as accepted, but "Upload File" refuses a .gif | ❓ | minor | — |
| [A37](#a37) | An issue published late in a month can get an "Open access date" in the month after the one expected | ❓ | minor | — |
| [A38](#a38) | After signing in to open a "Full Issue" file that downloads, the reader is left on the Login page | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — "Create Issue" arrives with "Title" ticked and refuses an untitled issue with only a passing notice** · 🐞 · low.
Under its boxes, the "Create Issue" form has four tick boxes, "Volume",
"Number", "Year" and "Title". Each one puts that part in the issue's
name and makes its box required. The form ticks all four on every
journal, every time it opens, and most issues have no title. A Journal
Manager or editor who fills in Volume, Number and Year and presses
"Save" gets no new issue. The window stays open, and a notice at its top
right reads "Title is required for the issue." for a few seconds.
Nothing on the form is marked, so once the notice has gone the form
looks as it did before "Save". Unticking the "Title" tick box costs
readers nothing on an untitled issue: it is then named by volume, number
and year only ("Vol. 3 No. 1 (2026)"), the usual name. The same unmarked
refusal follows on "Issue Data" when a title is deleted, and on either
form for an empty "Volume", "Number" or "Year" box whose tick box is
ticked.
Basis: probe, 2026-10-02. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — Unpublishing an older back issue leaves the journal with no current issue** · 🐞 · medium.
A Journal Manager or editor presses "Unpublish Issue" on an older back
issue, one that is not the current issue. The journal then has no
current issue at all: "Current" opens "No Current Issue" with "This
journal has not published any issues.", and the home page loses its
"Current Issue" part, while "Archives" still lists the newer issue that
was current. Nobody is told. The current issue stays missing until a
manager presses "Current Issue" on the right issue's row; that this row
now offers the link is the only hint. Publishing any issue makes that
issue current, so only publishing a newer issue brings back the right
one.
Basis: probe, 2026-10-02. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — Deleting an issue unpublishes its articles with a generic warning** · ❓ · user-visible.
"Delete" on an issue asks only "Are you sure you wish to delete this item?
This action cannot be undone.". Pressing "OK" also takes every article
published in the issue offline and sends every article in it back to
unpublished, which the question does not mention; the app carries a
fitting warning ("All articles will be returned to the editing queue and
all associated files will be permanently removed. Are you sure you want
to remove this issue?") that nothing shows. Question: should deleting an
issue that holds articles warn about them, or be refused while it holds
published ones? Lean: warn with the existing text; a published issue is
better unpublished first. Basis: probe, 2026-09-25. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — After a refused "Save" on an issue's form, an empty "Date Published" shows today's date** · 🐞 · medium.
A journal manager or editor leaves "Date Published" empty on "Create
Issue" or "Issue Data", and "Save" is refused for another reason, such
as a "Volume" that is not a number. The form comes back with today's
date in "Date Published", though nobody typed it. They expect the box to
stay empty. The date is only shown, never saved. If the editor fixes the
other error and saves again without touching the box, the issue is saved
with no Date Published. On a published issue whose date was emptied, the
next "Save" is refused again with "Date Published is required when the
issue is published.", because the shown date is not sent.
After any "Save" a press's chapter window does the same ([→ Chapters & work type](U72-chapters-work-type.md#a4)). <sup>own</sup>
Basis: probe, 2026-10-04. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — A large "Volume" fails the save** · 🐞 · medium · crash: server.
On "Create Issue" or "Issue Data", "Save" with a "Volume" over 32767
(32767 is saved, 32768 is not) fails on the server. The window stays open
with no message and nothing is saved, "Save" and "Upload File" stay
greyed, and the waiting circle keeps turning. Correcting the volume does
not bring "Save" back, so the Journal Manager has to close the window and
type everything again. They expect either the issue or a message saying
what "Volume" accepts; the form checks only that it is digits. One cause
with A6.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a5</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (two runs, "Create Issue" and "Issue Data") saw "Save" and "Upload File" stay greyed and the waiting circle keep turning after the failed save, also once "Volume" was corrected, so the report's Way round ("retype the value") does not hold: the window has to be closed and everything typed again. The Summary, Impact and Observed name neither; "Issue Data", which the report reads in the code, is now driven for the volume. The save is `IssueForm` through `IssueGridHandler::updateIssue()` (2026-12-31)

<a id="a6"></a>
**A6 — "Year" accepts letters** · 🐞 · medium.
A "Year" of "20a6" is saved without a message as 20, and the issue is
named "Vol. 3 No. 1 (20)" in the lists and on its page; the likely case
is a typo inside the year, a letter O for a zero ("2O26" is stored as
2). "Issue Data" uses the same form, so the same typo changes a
published issue's year and its public name. A "Year" of "abcd" is saved
as 0 and listed as "(0)". "Volume" refuses letters with a message;
"Year" should do the same. One cause with A5.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a6</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (two runs) saw a "Year" of letters alone ("abcd") saved as 0 and listed "(0)", which the Summary does not name (it speaks of the leading digits), and a published issue's name become "Vol. 1 No. 1 (20)" on its page after "Issue Data", which the report has from the code only; `IssueForm` has no check on the year (2026-12-31)

<a id="a7"></a>
**A7 — The archive's cover has no name when no alternate text was typed** · ❓ · minor.
On "Archives", an issue's cover is a link to the issue's page. With no
alternate text typed on "Issue Data", a screen reader reads the cover as
nothing, so the link has no name, while the issue's page reads the same
cover as "View {issue name}". Question: should the archive's cover fall
back to "View {issue name}" as the issue's page does? Lean: yes; a link
with no name is announced as a bare link. Basis: probe, 2026-09-25.
<sup>f-a7</sup> <sup>td38</sup>

<a id="a8"></a>
**A8 — "Future Issues" lists "No. 10" before "No. 2" of the same volume and year** · 🐞 · low.
"Future Issues" on the Issues page is ordered by year, volume and
number, lowest first, but the number is compared as text. So "Vol. 2 No.
10 (2015)" is listed before "Vol. 2 No. 2 (2015)", where a Journal
Manager planning issues ahead expects No. 2 before No. 10. It shows when
one volume and year has both No. 2 and No. 10 unpublished, for example
on a journal that sets up a year of monthly issues ahead.
Basis: probe, 2026-10-02. <sup>f-a8</sup>

<a id="a11"></a>
**A11 — An issue galley in an interface-only language is refused as if no language were chosen** · 🐞 · medium.
A Journal Manager adds a galley to an issue and picks, in the "Language"
list of "Create Issue Galley", a language the journal offers as an
interface language but has not turned on for its forms. "Save" keeps the
window open with no box marked, and a notice reads "An issue galley
locale is required.". No galley is saved. The same refusal blocks edits.
A manager may turn a language off for forms while keeping it for the
interface. After that, every "Save" on a galley already in that language
is refused with the same notice. Readers still see the galley on the
issue's page; only the edit is blocked. A second symptom has the same
cause and the same fix. The save check accepts a language that is turned
on for forms but not for the interface, but the "Language" list never
offers it. So a galley in a language since turned off for the interface,
and left on for forms, opens in "Edit" with the primary language chosen,
the only choice. A manager who changes only the "Galley Label" and
presses "Save" stores the galley in the primary language, and nothing
says so.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a11</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (two runs) drove what the report's Proposed fix only warns of: French turned off as an interface language and left on for forms, "Edit" on a French galley showed "English" chosen, the only choice, and "Save" with the "Galley Label" alone changed stored the galley as English. The Summary's second symptom, the Impact and the Steps do not name it. The list is `IssueGalleyForm::fetch()` with `Context::getSupportedLocaleNames()`, the check its `FormValidatorCustom` with `getSupportedFormLocales()` (2026-12-31)

<a id="a12"></a>
**A12 — After "Delete" on an issue, its articles' History does not say they were taken offline** · 🐞 · low.
A Journal Manager or editor deletes an issue that holds published
articles. The articles go offline, as they should: their pages answer
"404 Not Found" and their workflow reads "Status: Unscheduled". But
their History records only "Submission metadata updated". Unpublishing
the issue, or removing the article from the issue's table of contents
with "Remove", records "The submission was unpublished.". An editor who
later asks when and how the article went offline finds no line for it.
Basis: issue report walk, 2026-10-02. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — A journal's "Archives" lists its issues in no set order, and its pages can skip one, until a manager orders "Back Issues"** · 🐞 · medium.
A reader opens a journal's "Archives" and expects its issues in the
order the editors see on "Back Issues": the current issue first, then
the rest newest first. Until a Journal Manager saves an order with
"Order" on "Back Issues", the archive instead lists them in an order the
database picks, which has nothing to do with the issues' dates. When
the archive runs to several pages, a page can repeat an issue from
another page, and another issue then appears on no page at all.

Nobody is told, and "Back Issues" looks right, so editors have no
reason to check. Saving an order once on "Back Issues" fixes the
archive. This reaches every journal with two or more published issues
that has never saved an order: every new journal starts without one,
and no upgrade saves one.
Basis: probe, 2026-10-02; issue report walk, 2026-12-21. <sup>f-a13</sup>

<a id="a15"></a>
**A15 — "Publish Issue" offers an email that never goes** · ❓ · user-visible.
With "Publishing Mode" set to "OJS will not be used to publish the
journal's contents online.", the "Publish Issue" window still arrives
with "Send an email about this to all registered users." ticked, and
"OK" sends no email and creates no notification. Question: should the
box be hidden on such a journal, or say that it has no effect? Lean:
hide it; the email would link to pages readers cannot open. Basis:
probe, 2026-09-25. <sup>f-a15</sup> <sup>td38</sup>

<a id="a16"></a>
**A16 — A description alone raises no unsaved-change question** · 🐞 · medium.
On "Issue Data", a change typed in a text box such as "Volume" or "URL
Path" makes another tab ask "The data on this form has changed. Do you
wish to continue without saving?" before it opens. Text typed only in
"Description", a text box with formatting buttons, does not: another tab
opens at once, the window's "Close" and a press on the shaded page
beside it close it, and a reload leaves the page, all with no question.
The description is gone when "Issue Data" is opened again. A Journal
Manager who has written only a description expects the same question
before leaving the form. The same fault loses the text of the static
page, custom block and reviewer email windows ([Custom pages &
blocks](U09-custom-pages-and-blocks.md), its A19).
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — An issue lists an article whose published version is in another issue** · 🐞 · medium.
An editor moves a newer version of an article that is in a published
issue to another issue ("Change Issue" on the version's "Issue" page)
and publishes it there. The first issue still lists the article, now
under the newer version's title: on its page (so, for the current issue,
under "Current" and in the home page's "Current Issue"), in "Items", in
its "Table of Contents" and in the current-issue web feeds ([Web
feeds](U18-web-feeds.md), its Rules 5b and 5c). The link opens the newer
version's page, which names the other issue. "Unpublish" on the newer
version makes the earlier version current again, and the issue lists it
under its own title. The other issue goes on listing it too, under that
same title, with a link to the page that names the first issue.

It also happens the other way round, before anything is published. When
an article published in one issue gets a new version and that version is
given a second issue with "Change Issue", the second issue lists the
article at once, under the published title. Readers of the second issue
see an article it does not hold yet. And a future issue with an
article's version 1 scheduled into it, while no version is published,
lists the article under the title and section of a newer version 2 that
is assigned to another issue and not scheduled.

An article listed in two issues has one place number for both. The
editor puts the second issue in order, then presses "Order" and "Done" in
the first with nothing dragged: the article's place in the second issue
changes, on its tab and on its page, and no message says so. On a
subscription issue the tab offers an article whose newer version is in
another issue an "Open Access" box; pressed, it stays unticked, and no
message says why.

An issue should list the version that is in it, once that version is
published, or leave the article out. One cause with A18.
Basis: issue report walk, 2026-12-21; probe, 2026-12-28 and 2026-12-31. <sup>f-a17</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (two runs a part) adds four things the Summary, Steps and Reach do not name: a future issue listing an article under the title and section of a version 2 that is neither scheduled nor in it (`Repository::getInSections()`); the other issue going on listing the article after "Unpublish" on the newer version (`Collector::filterByIssueIds()`), which the report's Way round reads as putting the listing right; "Done" in the first issue changing the article's place in the second (`TocGridHandler::setDataElementInCategorySequence()`, one number on the current publication); and the "Open Access" box seen on screen to do nothing (`TocGridHandler::setAccessStatus()`, in the report's Cause from the code) (2026-12-31)

<a id="a18"></a>
**A18 — "Remove" takes this issue's version offline and leaves the article in the issue** · 🐞 · medium.
On an article of A17, the "Table of Contents" tab's "Remove" asks its
usual question, and "OK" closes the window as if the article had been
taken out. It has not: it stays on the tab, in "Items" and on the
issue's page. Instead "Remove" takes offline the version the issue
published: that version's page answers "404 Not Found" and drops out of
the article's "Versions" list, while the article's page and its workflow
still read "Published". Nothing tells the editor.

The same happens when this issue published the newer version and another
issue the earlier one: the newer version goes offline, and the article
stays, now under the earlier version's title and section, with a link to
the page that names the other issue. In a future issue, "Remove" on an
article published elsewhere unschedules the version waiting there, so the
issue will no longer publish it, and still lists the article.

The editor can publish the version again from the workflow, if they
notice. To take the article out, they choose the version now offline in
"All Versions" and give it the other issue with "Change Issue" on its
"Issue" page: the article then leaves this issue's tab, "Items" and page,
and the version stays offline. For an article listed through an
unpublished version alone, that step is enough without "Remove". One
cause with A17.
Basis: issue report walk, 2026-12-21; probe, 2026-12-31. <sup>f-a18</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (two runs or more) saw "Remove" (`TocGridHandler::removeArticle()`) leave the article in two more cases the Summary and Steps do not name: this issue holding the newer published version and another issue the earlier one, and a version scheduled into a future issue on an article published elsewhere; and it found a way round on 3.5 where the report's Impact says nothing on the issue's screens helps: after "Remove", "Change Issue" on the offline version (or that step alone, on an article listed through an unpublished version) takes the article out of the issue, since `Collector::filterByIssueIds()` then finds no version in it (2026-12-31)

<a id="a19"></a>
**A19 — Saving an issue's "Issue Data" drops it below the other issues published the same day on "Back Issues"** · 🐞 · low.
"Publish Issue" gives an issue whose "Date Published" box is empty the
date and time it was published; the box and the "Published" column show
the date alone. Every "Save" on "Issue Data", even with nothing changed,
keeps the date and drops the time. "Back Issues" lists the newest issue
first after the current one, so the saved issue then drops below every
other issue published the same day, where a Journal Manager who only
corrected a description expects the list to stay as it was.

Nothing tells the editor, and the dates shown do not change. It reaches
journals that publish two or more issues on one day, such as a journal
entering its back issues, and that have never saved an order on "Back
Issues". Readers do not see it: the journal's "Archives" does not sort
by these dates.
Basis: probe, 2026-10-15. <sup>f-a19</sup>

<a id="a21"></a>
**A21 — An issue's saved section order changes when a manager reorders the journal's sections** · 🐞 · medium.
A Journal Manager who orders an issue with "Order" on its "Table of
Contents" tab expects the section order "Done" shows to stay the issue's
own. But "Done" gives a section a place of its own only when its position
in the issue's list is not the one it has in the journal's list. The
others go on following the journal's section order.

So when someone later reorders the journal's sections on Settings ›
Journal › "Sections", the issue's sections can come out in a third
order, neither the one saved for the issue nor the journal's new one.
It shows on the issue's tab and on its page, a published issue's page
included, and nobody is told.

It happens without moving a section, too. The journal's sections are
Articles, Reviews, Essays, Notes, and an issue holds only "Articles" and
"Notes". The manager drags one article and presses "Done". Later the
journal's order becomes Reviews, Essays, Articles, Notes, and the issue
lists "Notes" above "Articles".

This reaches issues of two or more sections ordered since OJS 3.4.0-10
and 3.5.0-2, many of them at once. Issues last ordered before those
releases keep their order. Ordering an issue again restores it until the
next reordering of the journal's sections.
Basis: probe, 2026-10-15 and 2026-12-31. <sup>f-a21</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 (two runs) saw "Done" with only an article dragged turn an issue's sections round after a later reordering of the journal's: on an issue holding the first and last of the journal's four sections, `OrderCategoryGridItemsFeature::saveSequence()` stored a place for the last alone, since `TocGridHandler::getDataElementSequence()` returned the journal's place 3 where the issue's list gave 1. So a section nobody moved can be stored, two sections are enough, and an order of articles alone does it: the Summary's "only for the sections whose position changed" and "most issues of three or more sections", and the Impact's "With two sections any move changes both", need the change (2026-12-31)

<a id="a22"></a>
**A22 — A section's never-ordered articles can change order between loads** · ❓ · user-visible.
Until "Done" is pressed once in an issue's "Order" (Rule 10), a
section's articles keep no fixed order. The "Table of Contents" tab and
the issue's page, a published issue's included, can each show another
order when loaded again later. Read one after the other, the two can
also differ. The order can change after "Unpublish", then "Publish", on
one of the issue's articles. It can also change with nothing saved on
the issue itself, as seen after "Done" in another issue's "Order". What
triggers the change is not known. One "Done", even one that saves the
list as it stood, fixes the order of the articles the section then
holds; what happens to an article published into it later is [A29](#a29)
and [A31](#a31). Question: should an issue list a section's articles in
one fixed order, such as the order they were scheduled in, before anyone
orders them? Lean: yes; a published table of contents should not
reshuffle for readers.
Basis: probe, 2026-10-08, 2026-12-29 and 2026-12-31. <sup>f-a22</sup>
Report: refresh owed — the fold of 2026-12-29 widened the reach: on a never-ordered issue the order changed with nothing published or saved on that issue, and the tab and the issue's page, read one after the other, gave different orders (each in two runs of five on PostgreSQL, other work going on in the same database). The report's Summary and Steps tie the change to a publish, its Observed and Impact give the tab the page's order, and its Evidence says loads with no work on the articles between them gave one order; the two lists are those of `IssueHandler` and `Repo::submission()->getInSections()`. The separate fault under "Not covered" ("Done" numbering only the current version, `TocGridHandler::setDataElementInCategorySequence()`) is A29 here now. The 3.5 claim check of 2026-12-31 saw "Unpublish", then "Publish", change nothing in four tries (two runs), while the order changed after "Done" on another issue in both runs, so the report's trigger is one of several at most (2026-12-31)

<a id="a23"></a>
**A23 — Ordering "Back Issues" drops the current issue to the bottom on PostgreSQL; a new issue lands in a different place on each database** · 🐞 · medium.
A Journal Manager orders "Back Issues" by hand ("Order", drag, "Done").
An issue the order has no saved place for then lands wherever the
journal's database puts it, in "Back Issues" and on the "Archives" page
readers see:
- On PostgreSQL, a current issue left at the top when "Done" is pressed
  gets no saved place and drops to the bottom at once. An issue published
  afterwards lands at the bottom too. The two then stand there in no set
  order: the new issue can land above or below the former current one.
  <sup>td38</sup>
- On MySQL and MariaDB, a current issue left at the top stays there, and
  an issue published afterwards lands at the top too, below that one
  (read from the code on this version, not seen running).
  <sup>f-a23</sup>

The manager can drag the issue back each time; nothing tells them it
moved.
Basis: probe, 2026-11-17 and 2026-12-31. <sup>f-a23</sup> <sup>td38</sup>
Report: refresh owed — the 3.5 claim check of 2026-12-31 on PostgreSQL saw the former current issue and the newly published one share the bottom in either order: the same steps gave Vol. 1, 3, 2, 4 in one run and Vol. 1, 3, 4, 2 in the other, where the report's Observed gives one order ("after publishing Vol. 4: Vol. 1, Vol. 2, Vol. 3, Vol. 4"); neither has a row, and `APP\issue\DAO::resequenceCustomIssueOrders()` sorts by `o.seq` alone (2026-12-31)

> **Reviewed — @beaug, 2026-12-10**: confirmed 🐞. Ruling: not critical; fixed as the team has capacity, the issue open until then (Mattermost, the daily upstream session's thread).

<a id="a24"></a>
**A24 — A reader pressing an issue's DOI or URN link that holds "&" or "'" reaches another address** · 🐞 · low.
When an issue's DOI or URN holds an "&", the issue's "DOI:" or "URN:"
line shows it correctly, but its link sends `&amp;` to the resolver in
place of the "&". When the DOI holds a "'", the link's address stops
just before it, ends in "&", and the rest of the DOI never reaches the
resolver. Either way the reader who presses the link asks doi.org or
the URN resolver for an identifier other than the issue's.

This happens on the issue's own page, in the "Current Issue" part of
the journal's home page, and in the "Just published" email whenever it
carries the "DOI:" line ([A26](#a26)); a mail program showing the
email's plain-text version prints the wrong address in brackets after
the DOI. The reader can copy the identifier from the line's text
instead.
Basis: probe, 2026-12-02. <sup>f-a24</sup>
Report: refresh owed — the fold of 2026-12-04 saw the same wrong link in the "Just published" email's "DOI:" line (two runs: HTML `href="https://doi.org/10.99999/jpk.v1i3&amp;amp;x"` and `href="https://doi.org/10.99999/jpk.v1i2%3cx%22q&amp;#039;"`, the plain-text part "( https://doi.org/10.99999/jpk.v1i3&amp;x )"), a third place the report's Summary and Reach do not list; the email renders the same `issue_toc.tpl` (`templates/frontend/objects/issue_toc.tpl`, its `{$doiUrl|escape}`) through `IssueEmailVariable::getIssueToc()`, so the proposed fix there reaches it, and the Steps can read the email after a publish again, the only press whose email carries the line (A26) (2026-12-04)

<a id="a25"></a>
**A25 — The journal home page's "Current Issue" and the "Just published" email leave out the issue's "URN:" line** · 🐞 · low.
The "Current Issue" block on a journal's home page shows the same
table of contents as the issue's own page, including the issue's
"DOI:" line. It leaves out the issue's "URN:" line, though the issue
has a URN and its own page shows it. The issue email's table of
contents leaves it out too, on a first publish and on a publish again
alike. Neither copy of the table of contents is given the list of
identifier plugins that the URN line comes from.

It affects journals that assign URNs to issues with the "URN" plugin,
which ships with OJS. Readers who want the URN have to open the issue.
The default theme was checked; the articles listed in the block show
no URN on either page.
Basis: probe, 2026-12-02. <sup>f-a25</sup>
Report: refresh owed — the fold of 2026-12-04 saw the "Just published" email leave out the "URN:" line on all five presses of two runs (first publishes and publishes again, every issue holding its URN), a second place for the title, Summary and Reach, which name the home page only (the report's Cause already reads the email in `IssueEmailVariable::getIssueToc()`); the fix through `IssueHandler::setupIssueTemplate()` and `pubIdPlugins` reaches both (2026-12-04)

<a id="a26"></a>
**A26 — The "Just published" email leaves out the issue's "DOI:" line when "Publish Issue" itself gave the issue its DOI** · 🐞 · minor.
On a journal that gives issues DOIs, a reader expects the "Just
published" email's table of contents to show the issue's "DOI:" line,
as the issue's page does. The email shows it only when the issue
already had its DOI before "Publish Issue" was pressed: one given its
DOI beforehand with "Assign DOIs" on the "DOIs" page's "Issues" tab,
or one published again after "Unpublish Issue". On an issue's first
publish, which is when the DOI is normally made, the email has no
"DOI:" line, though the issue's page and the home page's "Current
Issue" show the DOI as soon as the issue is published. Readers who
want the DOI have to open the issue.
Basis: probe, 2026-12-04. <sup>f-a26</sup> <sup>td38</sup>

<a id="a27"></a>
**A27 — The browser tab of an issue's page leaves out any part of the issue's name written in angle brackets** · 🐞 · minor.
A reader opening an issue's page expects the browser tab to name the
issue as the page's heading does. When the name holds a part written in
angle brackets, the tab leaves that part out: an issue named
`Vol. 1 No. 1 (2025): Tides & <Reefs>` is headed so, but its tab reads
`Vol. 1 No. 1 (2025): Tides & | {journal name}`. The same happens under
"Current" and with the interface in French. The name is saved as typed,
and "Issue Data" shows it whole; only the tab loses the part.
Basis: probe, 2026-12-09. <sup>f-a27</sup> <sup>td38</sup>

<a id="a28"></a>
**A28 — The "Issue Management" window's title shows an "&", "<" or ">" of the issue's name as `&amp;`, `&lt;` or `&gt;`** · 🐞 · minor.
A Journal Manager opens an issue from "Issues", by its name or by its
row's "Edit", on "Future Issues" or "Back Issues", and expects the
window's title to name the issue as the list beside it does. When the
name holds an "&", "<" or ">", the title shows the character's code
instead: an issue named `Vol. 1 No. 1 (2025): Tides & <Reefs>` opens a
window titled `Issue Management: Vol. 1 No. 1 (2025): Tides &amp; &lt;Reefs&gt;`,
and one named `Ebb < Flow` reads `Ebb &lt; Flow` there. A screen reader
announces the window by the same text.
Basis: probe, 2026-12-09. <sup>f-a28</sup> <sup>td38</sup>

<a id="a29"></a>
**A29 — An article whose newer version was waiting unpublished at "Done" jumps to the top of its section when that version is published** · 🐞 · user-visible.
A Journal Manager puts an issue's articles in order with "Order" and
"Done" while one of them has a newer version not yet published. They
expect the article to keep its place when that version is published into
the same issue later. Instead it moves to the top of its section, on the
"Table of Contents" tab and on the issue's page readers see: articles
saved in the order "Three", "One", "Two" read "Two", "Three", "One" once
the newer version of "Two" is published. No message says so. "Done"
gives a place only to the version the tab lists, not to the one waiting.
Basis: probe, 2026-12-29. <sup>f-a29</sup>

<a id="a30"></a>
**A30 — An issue's "Title" box, and a published issue's "Date Published" box, have no name for a screen reader** · 🐞 · minor.
A Journal Manager who works with a screen reader opens a published
issue's "Issue Data" and moves to the box under "Date Published". They
expect to hear "Date Published" and the date. They hear only the date,
and nothing says what it is. The "Title" box has no name either, on
"Create Issue" and on "Issue Data"; on a journal with two form languages
it is read as "Title". "URL Path", the date of an unpublished issue and
the cover's "Alternate text" are announced by their help text, not by
their label: the date reads "If left empty, the date will be set
automatically when the issue is published.".
Basis: probe, 2026-12-30 and 2026-12-31. <sup>f-a30</sup>

<a id="a31"></a>
**A31 — An article added to an issue already in order goes to the top of its section** · 🐞 · low.
A Journal Manager puts an issue's articles in order with "Order" and
"Done", and later publishes another article into the same issue. The new
article should come last in its section. Instead it stands first, above
the articles the editor had placed, on the issue's page readers see and
on the "Table of Contents" tab. No message says so. An article taken out
with "Remove" and published into the issue again comes first too. The
saved order of the others is not lost: "Order", a drag and "Done" put the
new article right, until the next one is added. Two such articles come in
no fixed order between themselves ([A22](#a22)). One cause with A29: a
version "Done" has not numbered sorts before all it has.
Basis: issue report walk, 2026-12-30; probe, 2026-12-31. <sup>f-a31</sup>

<a id="a32"></a>
**A32 — A mistyped "Date Published" is saved as another date, or not at all, and nothing says so** · 🐞 · user-visible.
A Journal Manager types "2024-02-31" in a published issue's "Date
Published". They expect "Save" to refuse a date that does not exist. The
box shows what was typed, "Save" says "Your changes have been saved.",
and the issue's date becomes 2024-02-03, in the "Published" column and on
the page readers see. "31/12/2024" loses its slashes in the box, and
"Save" keeps the old date with the same message. On an unpublished issue
"31/12/2027" and "soon" are saved as no date. Only "soon" on a published
issue is refused: it empties the box, and "Save" answers as for an empty
date.
Basis: probe, 2026-12-31. <sup>f-a32</sup>

<a id="a33"></a>
**A33 — After a "Save" refused by a message, "Close" asks nothing and everything typed is lost** · 🐞 · user-visible.
On "Create Issue", after a "Save" refused for the empty "Title" (the
ordinary case of [A1](#a1)), the form still shows what was typed. A
Journal Manager who then presses "Close" expects the question "The data
on this form has changed. Do you wish to continue without saving?".
Instead the window closes at once and all of it is gone. After one more
change it asks again. The "Create Issue Galley" window does the same
after "A file upload is required.".
Basis: probe, 2026-12-31. <sup>f-a33</sup>

<a id="a34"></a>
**A34 — A screen reader reads every link under "Full Issue" as "Full Issue", never by its label** · 🐞 · minor.
A reader who uses a screen reader opens an issue with a "PDF" and a
"Notes" galley and expects to hear "PDF" and "Notes". They hear two links
of the same name, "Full Issue" ("Numéro complet" in French). Neither the
label nor the language in brackets is read out. The same under "Current"
and in the home page's "Current Issue".
Basis: probe, 2026-12-31. <sup>f-a34</sup>

<a id="a35"></a>
**A35 — The refusal of an SVG cover names .gif as accepted, but "Upload File" refuses a .gif** · ❓ · minor.
A Journal Manager told "Invalid cover page format. Accepted formats are
.gif, .jpg, or .png." uploads a .gif and gets "File extension error.".
Question: should the upload take .gif, or the message leave it out? Lean:
leave it out of the message; nothing else offers .gif.
Basis: probe, 2026-12-31. <sup>f-a35</sup>

<a id="a36"></a>
**A36 — A refused "Save" makes the form forget the cover: a new one is not stored, and a stored one loses its alternate text** · 🐞 · user-visible.
A Journal Manager uploads a cover on "Create Issue", and "Save" is
refused with "Title is required for the issue.". The form comes back
without the file and says nothing about it, and the next "Save" stores
the issue with no cover.

On an issue that has a cover, a refused "Save" (a "Volume" that is not a
number, an emptied date) brings the form back without the image,
"Alternate text" and "Delete". The next good "Save" keeps the cover and
erases its alternate text, and nothing says so. On a published issue the
page then reads the cover as "View {issue name}", and "Archives" reads
nothing.
Basis: probe, 2026-12-31. <sup>f-a36</sup>

<a id="a37"></a>
**A37 — An issue published late in a month can get an "Open access date" in the month after the one expected** · ❓ · minor.
With "Delayed Open Access" set, "Publish Issue" pressed on 2026-12-31
gives the issue the "Open access date" 2027-03-03 for "2 Months" and
2027-07-01 for "6 Months". Where the month meant has no such day, the
date runs over into the next, so readers wait up to three days longer.
Question: should the date be the last day of the month meant? Lean: yes,
a small bug.
Basis: probe, 2026-12-31. <sup>f-a37</sup>

<a id="a38"></a>
**A38 — After signing in to open a "Full Issue" file that downloads, the reader is left on the Login page** · ❓ · minor.
With "Users must be registered and log in to view open access content."
ticked, a signed-out visitor presses "Notes" (a Markdown file) and signs
in. "notes.md" downloads, but the tab stays on the Login page with an
empty form, though the visitor is signed in. A PDF opens the reader
instead. Question: should the visitor come back to the issue's page?
Lean: yes; the empty form reads as a failed sign-in.
Basis: probe, 2026-12-31. <sup>f-a38</sup>

### Retired

<a id="a9"></a>
**A9 — No section can be moved in the table of contents' "Order"** · ✅ · retired. Not on this version.

<a id="a10"></a>
**A10 — In an issue's "Order", an article dropped past a section heading jumps back and reorders its section** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — A galley address that names no galley of the issue fails with an empty page** · ✅ · retired. Not on this version.

<a id="a20"></a>
**A20 — What "Done" saves after a section heading is dropped below its articles** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-12-31 at the version's checkouts: ojs `1838d13871`, omp
`079b6c4f89`, ops `807f78b9f5`, each on lib/pkp `8b5600c3fc`; ui-library
`0f33b2fca9` (OJS, OMP) and `71c96fb7a6` (OPS). The code these notes cite
was read there. Commits a note names beside an older drive are those the
drive ran on.

A probe, drive or walk dated before 2026-12-31 ran on the apps'
development line unless its note names `stable-3_5_0`; it is kept where
the code it passed through is the same here, as the history of the claim.
Notes td1 to td22 and the f-a notes are such drives, with what this
version showed added where it differs or adds to them.

The whole page was driven on this version on 2026-12-31, on PostgreSQL,
each part in two runs or more on scratch journals of its own, by five
kept scripts under
`lines/stable-3_5_0/shared/playwright/checks/U50-stable-3_5_0/`:
`K1/k1.js` (Purpose, Actors, the "Issues" page, the issue form, Rules 1
to 8), `K2/k2.js` (Rules 9 to 9b, 11, 12, 12a, 23, 23a), `K3/k3.js`
(Rules 10 to 10c, 13; Settings 1, 2, 4), `K4/k4.js` (Rules 16 to 20; Side
effects; Settings 7, 8) and `K5/k5.js` (issue galleys, the reader's
pages, Settings 3, 5, 6). OMP and OPS were read as the control. Notes td23
to td38 hold what those runs settled; a note that says "this version" or
names K1 to K5 means them. A claim read only in the code says so where it
is made.

<a id="fn-own"></a>
**own** — A pointer to the spec that holds the rule, with no screen of this feature to check it through. Several of the specs named have no file for this version yet; the link then opens the development line's.

<a id="fn-a"></a>
**a** — Page: OJS `pages/manageIssues/ManageIssuesHandler.php` (`index`, roles `ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN`, `PKPSiteAccessPolicy`) renders `templates/manageIssues/issues.tpl`: heading `editor.navigation.issues` "Issues", `<tabs>` `future` (`editor.navigation.futureIssues` "Future Issues") and `back` (`editor.navigation.issueArchive` "Back Issues"), each a `load_url_in_div` of `grid.issues.FutureIssueGridHandler` / `BackIssueGridHandler`. The edit window: `IssueGridHandler::editIssue()` → `templates/controllers/grid/issues/issue.tpl` (`#editIssueTabs`: `issue.toc` "Table of Contents", `editor.issues.issueData` "Issue Data", `editor.issues.galleys` "Issue Galleys", `editor.issues.identifiers` under `{if $enableIdentifiers}`, `editor.issues.access` "Access" under `publishingMode == PUBLISHING_MODE_SUBSCRIPTION`); `enableIdentifiers` is set when `enablePublisherId` holds `issue` or any `pubIds` plugin is registered. Article placement: `Repo::publication()` `issueId` via the workflow (U49). Side menu entry: [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md), its Rule 30.

<a id="fn-b"></a>
**b** — OMP `pages/` and OPS `pages/` have no `issue` or `manageIssues` directory; neither app has an issue schema, an issue grid or issue templates (OMP `pages/catalog`, `pages/manageCatalog`; OPS `pages/preprints`). An unknown page segment answers the page router's 404.

<a id="fn-c"></a>
**c** — Role gates: `IssueGridHandler`, `BackIssueGridHandler::saveSequence`, `grid.toc.TocGridHandler` and `grid.issueGalleys.IssueGalleyGridHandler` all assign their operations to `ROLE_ID_MANAGER` and `ROLE_ID_SITE_ADMIN` only, behind `ContextAccessPolicy` (plus `OjsIssueRequiredPolicy` when an `issueId` is passed). OJS `registry/userGroups.xml`: "Journal manager", "Journal editor" and "Production editor" carry role `0x10` (`ROLE_ID_MANAGER`); Section editor and Guest editor `0x11`; the assistant groups `0x1001`; Subscription Manager `0x200000`. A denied page request: `PKPPageRouter::handleAuthorizationFailure()` sends a signed-out visitor to Login and a signed-in one to `user/authorizationDenied` with the policy's message (`user.authorization.roleBasedAccessDenied` "The current role does not have access to this operation.").

<a id="fn-d"></a>
**d** — Preview: `pages/issue/IssueHandler::authorize()` adds `OjsIssueRequiredPolicy` for `view` and `download`; for an unpublished issue it permits only `ROLE_ID_SITE_ADMIN`, `ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR`, `ROLE_ID_ASSISTANT`, otherwise denies with `user.authorization.invalidIssue` "Invalid issue requested!". The denial goes through `handleAuthorizationFailure()` (note c). The row's "Preview" is `IssueGridRow` `previewIssue` (`grid.action.previewIssue` "Preview"), an `OpenWindowAction` on `issue/view/{issueId}`.

<a id="fn-e"></a>
**e** — `OjsJournalMustPublishPolicy` (on every `IssueHandler` op): permits `ROLE_ID_MANAGER`, `SITE_ADMIN`, `ASSISTANT`, `SUB_EDITOR`, `SUBSCRIPTION_MANAGER`; denies everyone else when `publishingMode == PUBLISHING_MODE_NONE` (`user.authorization.journalDoesNotPublish` "This journal does not publish its content online."). Galleys: `IssueHandler::userCanViewGalley()` lets `IssueAction::allowedIssuePrePublicationAccess()` roles (manager, sub-editor, assistant, subscription manager) through, then on a published issue redirects a signed-out visitor to Login when `restrictArticleAccess` is set, and applies `subscriptionRequired()` / payments (U51, U52).

<a id="fn-f"></a>
**f** — `IssueGridHandler::publishIssue()`: when `sendIssueNotification` is posted and `publishingMode != PUBLISHING_MODE_NONE`, `NotificationSubscriptionSettingsDAO::getSubscribedUserIds()` picks every user with an active `user_user_groups` row in the journal (start ≤ now < end) not blocking `NOTIFICATION_TYPE_PUBLISHED_ISSUE` (`notificationPublishedIssue`), and separately those also not blocking its email (`emailNotificationPublishedIssue`); a `Bus::batch` of `jobs/notifications/IssuePublishedNotifyUsers` jobs (chunks of `NOTIFICATION_CHUNK_SIZE_LIMIT` / `Mailer::BULK_EMAIL_SIZE_LIMIT`) creates the notification for all of them and sends `IssuePublishedNotify` (`ISSUE_PUBLISH_NOTIFY`, "Issue Published Notify", `emails.issuePublishNotify.subject` "Just published: {$issueIdentification} of {$contextName}", body with `{$issueUrl}` and `{$issueToc}`) with the publishing user as sender to the second set only, footer from `setupUnsubscribeFooter()`. `notification.type.issuePublished` "An issue has been published."; `NotificationManager::getNotificationUrl()` points it at `issue/current`. U05 scenario 9 drove the email 2026-09-04 (subject "Just published: Vol. 1 No. 1 (2026): {title} of {journal name}", footer present, a Reader with "Enable…" unticked got none) after running the jobs. Live-probed 2026-09-25 (Actors row 5; Side effects bullets 1–2), OJS: after the queue ran the email reached every account with a role, the publisher and the Site Administrator included, from the publisher; not a Reader who unticked "Enable these types of notifications.", nor, on a second publish, one who ticked "Do not send me an email for these types of notifications."; right after "OK" none had arrived. The notification was recorded for every enrolled account but the one who unticked "Enable…", and nothing on screen listed it: the Tasks panels showed only tasks, and `notification` answered "404 Not Found".

<a id="fn-g"></a>
**g** — Grids: `FutureIssueGridHandler` (title `editor.issues.futureIssues`, action `addIssue` `grid.action.addIssue` "Create Issue", `loadData` unpublished, `ORDERBY_UNPUBLISHED_ISSUES` = year, volume, number ASC, no order feature); `BackIssueGridHandler` (title `editor.issues.backIssues`, extra column `published` `editor.issues.published` "Published" in `getLocalizedDateFormatShort()`, `OrderGridItemsFeature`). Columns from `IssueGridHandler::initialize()`: `identification` (`issue.issue` "Issue", the cell a link to `editIssue`), `numArticles` (`editor.issues.numArticles` "Items" = `Issue::getNumArticles()`: `filterByIssueIds()`, as note m, and `filterByStatus([STATUS_SCHEDULED, STATUS_PUBLISHED])` on the submission's own status). `IssueGridRow` actions in order: `edit` (`grid.action.edit`), `previewIssue`/`viewIssue` ("Preview"/"View"), `publish`/`unpublish`, `setCurrentIssue`, `delete`. U05 note s9 (2026-09-04): the row actions sit behind the row's expander arrow. `js/controllers/grid/issues/BackIssueGridHandler.js` refreshes on the global `issuePublished` event, `FutureIssueGridHandler.js` on `issueUnpublished`. Empty grid: `grid.noItems` "No Items". Live-probed 2026-09-25: "Order" above "Back Issues" was hidden with no issue or one and shown from two; the galley tab's likewise from two galleys; the table of contents' from one article.

<a id="fn-h"></a>
**h** — `APP\issue\Issue::getIssueIdentification()`: parts in `showVolume`, `showNumber`, `showYear`, `showTitle` order, `issue.vol` "Vol." / `issue.no` "No.", year bracketed when not first, a `:` appended before the title; the title for the given locale falling back to `getLocalizedTitle()`; an empty result forces volume, number and year. `getIssueSeries()` is the same without the title (the archive's second line). Live-probed 2026-09-25 (Rule 2): every combination named as stated in the lists, on the issue's page and in the email subject; a title given only in French showed in the English lists ("Vol. 5 No. 1 (2030): Numéro spécial K1"); "Archives" put "Special Issue" on one line and "Vol. 1 No. 2 (2014)" under it. Live-probed 2026-12-09 (Rule 2), OJS, two runs on scratch journals in English and French, seven issues made on screen: every combination again named as stated in the lists (after the save and a reload), on the issue's page, its breadcrumb, the archive, the article page's breadcrumb and "Issue" link, and in the email; a name holding `&` and `<…>` (`Vol. 1 No. 1 (2025): Tides & <Reefs>`) read as typed in all of them, the email's HTML part escaping it once, but not in the window's title (f-a28) nor in the tab (f-a27).

<a id="fn-i"></a>
**i** — `controllers/grid/issues/form/IssueForm.php` and `templates/controllers/grid/issues/form/issueForm.tpl`. `initData()` for a new issue ticks `showVolume`, `showNumber`, `showYear`, `showTitle`. Checks: `volume` regexp `^[0-9]+$` (optional), `FormValidatorCustom` on each `show*` requiring its value (`editor.issues.volumeRequired`, `numberRequired`, `yearRequired`, `titleRequired`), and in `readInputData()` a check on the field `issueForm` requiring one `show*` (`editor.issues.issueIdentificationRequired`). The `showTitle` error is attached to the check box, not to the "Title" box. `execute()` sets `accessStatus` `ISSUE_ACCESS_SUBSCRIPTION` under subscription or none publishing mode and `ISSUE_ACCESS_OPEN` otherwise, `published` 0. Save: `IssueGridHandler::updateIssue()` → `createTrivialNotification()` (`common.changesSaved` "Your changes have been saved.") and a data-changed event. Fields: `number` maxlength 40, `year` maxlength 4; the schema stores `volume` and `year` as integers (`smallint` columns). `editor.issues.datePublished.notPublished.description`. The incidental of 2026-09-04 (Rule 3): see f-a1. Live-probed 2026-09-25 (Fields, after the "Issue Data" table): "Cancel" with typed changes closed the window with no question; "Close" and switching to another tab raised the browser's question, whose "Cancel" kept the window ("OK": td37). The "Title" box for a second form language stays hidden until the first is focused.

<a id="fn-j"></a>
**j** — Cover: `issueForm.tpl` binds `FileUploadFormHandler` with `mime_types` "jpg,jpeg,png,svg" to `IssueGridHandler::uploadFile()`; `IssueForm::validate()` refuses a temporary file whose type `FileManager::getImageExtension()` does not map (gif, jpeg, png, ico, webp and some media types map; `image/svg+xml` does not) with `editor.issues.invalidCoverImageFormat`; `execute()` stores `cover_issue_{id}_{locale}{ext}` for `Locale::getLocale()` and the alt text for that locale. Delete: `IssueForm::fetch()` builds `deleteCoverImage` (`common.delete`, `RemoteActionConfirmationModal` `common.confirmDelete`, title defaulting to `common.confirm` "Confirm") → `IssueGridHandler::deleteCoverImage()` (clears image and alt text, removes the file). Alt text box: `common.altText` "Alternate text", `common.altTextInstructions`. Seeded covers: scenarios.md `issues[].coverImage`. A file outside `mime_types` never leaves the browser: the upload area reads "File extension error." (f-a35). What a refused "Save" loses: f-a36.

<a id="fn-k"></a>
**k** — `IssueForm`: `urlPath` regexp `^[a-zA-Z0-9]+([\.\-_][a-zA-Z0-9]+)*$` (`validator.alpha_dash_period`); `validate()` refuses digits (`publication.urlPath.numberInvalid`) and another issue's path (`Repo::issue()->getByBestId()`, `publication.urlPath.duplicate`). `Issue::getBestIssueId()` prefers the path; `OjsIssueRequiredPolicy` / `getByBestId()` read digits as the id, so the numbered address still resolves. The galley form's twin check: note p.

<a id="fn-l"></a>
**l** — `IssueForm::validate()`: a non-empty `datePublished` must be `Y-m-d` (`editor.issues.datePublished.invalid`; the date picker normalises input first, per the code's own comment, so a mistyped date never meets this check: f-a32); an empty one on a published issue adds `editor.issues.datePublished.requiredWhenPublished`. `execute()` stores null for an empty date on an unpublished issue.

<a id="fn-m"></a>
**m** — `controllers/grid/toc/TocGridHandler.php` (category grid, loaded by `issueToc.tpl`): `loadData()` = `Repo::submission()->getInSections()` (`filterByIssueIds()` keeps every submission with any publication carrying the issue's id, whatever that publication's status; then `filterByStatus()` on the submission's status, published or scheduled, grouped by the current publication's `sectionId`; f-a17) and, for the section rows, `Repo::section()->getByIssueId()`, which on a published issue keeps only sections where an article with status `STATUS_PUBLISHED` has its current publication, and on an unpublished one scheduled articles count too (Rule 9b; td25). Where no version is published, the current publication is the newest one, whatever issue it carries (Rule 9a's third case; td24). The submission's status is `getStatusByPublications()`: declined stays declined, else published if any version is, else scheduled if any is, else queued; columns `title` (`article.title` "Title") and, under `publishingMode == SUBSCRIPTION && accessStatus == ISSUE_ACCESS_SUBSCRIPTION`, `access` (`reader.openAccess` "Open Access", `selectStatusCell.tpl`). `OrderCategoryGridItemsFeature(ORDER_CATEGORY_GRID_CATEGORIES_AND_ROWS)` (`grid.action.order` "Order", finish controls `common.done` "Done" / `grid.action.cancelOrdering` "Cancel ordering"). Section order: `setDataElementSequence()` → `upsertCustomSectionOrder(issueId, sectionId, seq)`; article order: `setDataElementInCategorySequence()` edits the current publication's `seq` and, when the target category differs, its `sectionId`. Unordered articles share `seq` 0 and `ORDERBY_SEQUENCE` has no tie-breaker. `TocGridRow` actions: `workflow` (`submission.submission` "Submission", `RedirectAction` to `dashboard/editorial?workflowSubmissionId={id}`) and `removeArticle` (note n). Live-probed 2026-09-28 (Rule 11): each row's arrow offered "Submission" and "Remove".

<a id="fn-n"></a>
**n** — `TocGridHandler::removeArticle()`: `RemoteActionConfirmationModal` `editor.article.remove.confirm`, title `grid.action.removeArticle` "Remove Article From Issue", link label `editor.article.remove` "Remove"; for each publication of the submission in this issue with status scheduled or published: `Repo::publication()->unpublish()` (status `STATUS_QUEUED`, `issueId` kept) and `seq` cleared (each of them, not the current one alone: td29); the section's custom order row is deleted when it was the section's only article. Only publications carrying this issue's id and scheduled or published are touched. On an article whose current publication is in another issue the older one is unpublished, the submission stays published and the row, read through note m's filter, stays; where the publication carrying this issue's id is unpublished, none is touched. An article whose newer version is here and whose earlier one is published in another issue stays the same way, now through its earlier version (td26). Read in the code, not driven: a version only scheduled in another issue can keep the article on the tab and in "Items" too, since the submission's status is then scheduled (`filterByStatus()`). Live-probed 2026-09-28 (Rule 12): the window's title and question as Rule 12 quotes them. Rule 12a: f-a18.

<a id="fn-o"></a>
**o** — `TocGridCellProvider::getCellActions()` `access`: an `AjaxAction` to `setAccessStatus` toggling the current publication's `accessStatus` between `ARTICLE_ACCESS_OPEN` and `ARTICLE_ACCESS_ISSUE_DEFAULT` (its accessible label `manager.plugins.disable` "Disable"). Access tab: `IssueGridHandler::access()`/`updateAccess()`, `IssueAccessForm` + `issueAccessForm.tpl` (`editor.issues.accessStatus` "Access status", options `editor.issues.openAccess` "Open access" / `editor.issues.subscription` "Subscription", `editor.issues.accessDate` "Open access date"); the save is *Subscriptions & open access control*'s. This version, 2026-12-31 (K1): the tab carries "Cancel" beside "Save", and an accepted "Save" closed the window.

<a id="fn-p"></a>
**p** — `controllers/grid/issueGalleys/IssueGalleyGridHandler.php` (add `grid.action.addIssueGalley` "Create Issue Galley"; columns `submission.layout.galleyLabel` "Galley Label", `common.language` "Language" only when `getSupportedLocaleNames()` > 1, `submission.publisherId` "Publisher ID" always; `OrderGridItemsFeature`; `update()` answers `JSONMessage(false)` on a failed validation without re-rendering the form), `IssueGalleyGridRow` (`edit` titled `editor.issues.editIssueGalley`, `delete` `common.confirmDelete`), `controllers/grid/issues/form/IssueGalleyForm.php` (`label` required `editor.issues.galleyLabelRequired`; `galleyLocale` must be in `getSupportedFormLocales()` `editor.issues.galleyLocaleRequired` while the list offers `getSupportedLocaleNames()`; `temporaryFileId` required for a new galley `form.fileRequired`; publisher id checks; `urlPath` as note k against `IssueGalleyDAO::getByBestId(…, issueId)`; `execute()` deletes the replaced file), `issueGalleyForm.tpl` (the "Language" list selected on `$formLocale`, the form's default locale, the journal's primary locale, ojs `d030dc544a`; `editor.issues.galley` "Issue Galley" upload, the download link with `getOriginalFileName()` `target="_blank"`, `enablePublisherId` guard on `issueGalley`). New galleys take `getNextGalleySequence()`; `IssueGalleyDAO::getByIssueId()` orders by `seq`. U46 note on `editor.issues.galleyLabelRequired`.

<a id="fn-q"></a>
**q** — `IssueGridHandler::publishIssue()`: first call renders `AssignPublicIdentifiersForm` with `assignPublicIdentifiersForm.tpl` (`editor.issues.confirmPublish`, box `sendIssueNotification` `notification.sendNotificationConfirmation` checked, `common.ok`, Cancel shown); on `confirmed`: pub-ids assigned (U44; the URN only with its box ticked), `Repo::issue()->createDoi()`, `setPublished(1)`, `datePublished` set to now only when empty, delayed-OA dates under subscription mode (Settings bullet 2), `Repo::issue()->updateCurrent($contextId, $issue)`, `Repo::doi()->issueUpdated()`, then, for each scheduled or published submission of the issue (a declined one is passed over), `Repo::publication()->publish()` on each publication in the issue with status `STATUS_SCHEDULED`, after giving one with no `datePublished` the issue's; the notification jobs (note f); global event `issuePublished`. An issue with no articles publishes without a warning: U05 note s9, 2026-09-04. Live-probed 2026-09-25: the window reads, top to bottom, the box, the question, the URN step (on a journal with URNs on for issues), "Cancel" and "OK". Live-probed 2026-12-31 on this version (K4, two runs): with a box unticked, "Close" and Escape raised the question of note i, "Cancel" closed the window without it, and the window opened again had the box ticked; published with the URN box unticked, the issue had no URN, and after "Unpublish Issue" the window offered the box again, ticked.

<a id="fn-r"></a>
**r** — `Repo::issue()->updateCurrent($contextId, ?Issue)` writes `journals.current_issue_id`, or clears it when no issue is passed; `getCurrent()` reads it. `IssueGridRow` offers `setCurrentIssue` (`editor.issues.currentIssue` "Current Issue", `editor.issues.confirmSetCurrentIssue`) only when the issue is published and not current; `IssueGridHandler::setCurrentIssue()`.

<a id="fn-s"></a>
**s** — `IssueGridHandler::unpublishIssue()`: `RemoteActionConfirmationModal` `editor.issues.confirmUnpublish`, title `editor.issues.unpublishIssue`; `Repo::issue()->edit($issue, ['published' => 0])` (date kept), then `Repo::issue()->updateCurrent($contextId)` with no issue, which clears the current issue whichever issue was unpublished; each publication published in the issue is `unpublish()`ed and `publish()`ed again, which with the issue unpublished yields `STATUS_SCHEDULED`. Global event `issueUnpublished`. Incidental of 2026-09-24 (U10 claim check K2): after "Unpublish Issue" › "OK" the issue's articles answered 404; U15 note (2026-09-24): the article's landing page "404 Not Found" and its search entry gone at once.

<a id="fn-t"></a>
**t** — `IssueGridHandler::deleteIssue()` (`IssueGridRow` `delete`, `common.confirmDelete`, title `grid.action.delete` "Delete"): each publication in the issue gets `issueId` null and `STATUS_QUEUED` through `Repo::publication()->edit()`, then `updateStatus()` runs on its submission as read afresh, which gives it its new status; `Repo::issue()->delete()` removes the cover files, the custom section and issue orders, the issue galleys and issue files. Only after that delete does the method read `Repo::issue()->getCurrent()` and compare it with the deleted issue. By then the foreign key's `ON DELETE SET NULL` has cleared `journals.current_issue_id`, so for a deleted current issue the comparison never holds, `updateCurrent()` on the top of "Back Issues" does not run, and the journal keeps no current issue (td32). The specific text `editor.issues.confirmIssueDelete` is referenced by no template or class.

<a id="fn-u"></a>
**u** — `Collector::ORDERBY_PUBLISHED_ISSUES` = custom `o.seq` ASC, then current issue first, then `date_published` DESC (Back Issues); `ORDERBY_SEQUENCE` = `o.seq` ASC alone (the archive, `IssueHandler::archive()`). `BackIssueGridHandler::setDataElementSequence()` → `DAO::moveCustomIssueOrder()`; `DAO::insert()/update()/delete()` call `resequenceCustomIssueOrders()`, which, once any custom order exists, renumbers the published issues by `o.seq`, an issue with no row sorting last. Without any custom order the archive's `ORDER BY o.seq` has nothing to order by.

<a id="fn-v"></a>
**v** — `pages/issue/IssueHandler.php`: `index` → `current`; `current()` redirects to `issue/view/{bestId}` when `Repo::issue()->getCurrent()` returns one, else renders `frontend/pages/issue.tpl` without an issue (`current.noCurrentIssue` "No Current Issue", `current.noCurrentIssueDesc` "This journal has not published any issues.", `breadcrumbs_issue.tpl` with `common.homepageNavigationLabel` "Home" / `navigation.archives` "Archives"); `view()` renders the same template with `issue_toc.tpl`; `archive()` pages by the context's `itemsPerPage` (else the config default), throws 404 for an empty page past the first, and renders `issueArchive.tpl` (`archive.archives` "Archives", `archive.archivesPageNumber` "Archives - Page {$pageNumber}", `issue_summary.tpl`, `pagination.tpl`). `issue_summary.tpl`: cover link, `getLocalizedTitle()` when `getShowTitle()`, else `getIssueSeries()`, the series under a title, description. Live-probed 2026-09-25 (Rules 21, 24, 25), OJS: the issue's tab read "Vol. 1 No. 2 (2025) | {journal}"; `issue/view/73` (the ID) and its URL Path opened the page, `issue/view/2` (another issue's "Number", no ID of the journal) sent a signed-out visitor to Login; "No Current Issue"'s tab read "| {journal}"; with "Items per page" at 2, `issue/archive/2` was headed "Archives - Page 2" and `/3` answered "404 Not Found".

<a id="fn-w"></a>
**w** — `IssueHandler::_setupIssueTemplate()` fetches with `filterByIssueIds()` (any publication carrying the issue's id, whatever its status; note m) and `filterByStatus()` on the submission's status, `STATUS_PUBLISHED` (published issue) or scheduled/published (unpublished issue), and passes over one whose current publication has no section; sections from `Repo::section()->getByIssueId()` (`COALESCE(custom_section_orders.seq, sections.seq)`), a section's title null when `hideTitle`. `frontend/objects/issue_toc.tpl`: `editor.issues.preview` "Preview" warning when unpublished; cover with alt `getLocalizedCoverImageAltText()` or `issue.viewIssueIdentification` "View {$identification}"; description; pub-id plugins' lines; DOI line; `submissions.published` "Published" with `date_format:$dateFormatShort` (`includeIssuePublishDate` true); `issue.fullIssue` "Full Issue" with `galley_link.tpl` per galley; sections with `article_summary.tpl`. Live-probed 2026-09-25 (Rule 23), OJS: an article unpublished from its workflow left the page and the tab; one with a newer version left unpublished stayed, as its published version. Live-probed 2026-09-28 (Rule 23): a new version saved and left unpublished left the issue's page, the article's page and the feeds on the first version. Rule 23a: f-a17.

<a id="fn-x"></a>
**x** — `galley_link.tpl` builds `issue/view/{issueBestId}/{galleyBestId}`; `IssueHandler::initialize()` redirects an unknown galley to `issue/view/{id}`, the path passed as a list (Rule 26; td34); `view()` with a galley calls hook `IssueHandler::view::galley` and otherwise redirects to `issue/download/…`. `plugins/generic/pdfJsViewer/PdfJsViewerPlugin::issueCallback()` takes `application/pdf` galleys: `templates/display.tpl` header with the return link (`issue.return` "Return to Issue Details", screen-reader text), the title link (`getIssueIdentification()`), `common.download` "Download"; page title `article.pageTitle` "View of {$title}". Seed facts (2026-09-25): "PDF.JS PDF Viewer" arrives ticked on a new journal. `lensGalley` also hooks issue galleys (`issueCallback()`); with it on, walked 2026-10-05 on OJS, an issue's XML galley still downloaded and the server log recorded the plugin's failure ([Article landing page & reading](U13-article-landing-page-and-reading.md) note f-ojs15).

<a id="fn-y"></a>
**y** — OJS `templates/frontend/pages/indexSite.tpl`: per journal `site.journalView` "View Journal" and `site.journalCurrent` "Current Issue" (`issue/current`), unconditionally. `pages/index/IndexHandler::index()` shows the list only when no journal is requested and `getTargetContext()` resolves none (two or more enabled journals, no site redirect).

<a id="fn-z"></a>
**z** — `templates/frontend/pages/indexJournal.tpl` `.current_issue`: `journal.currentIssue` "Current Issue", `getIssueIdentification()`, `issue_toc.tpl` with `heading="h3"`, `journal.viewAllIssues` "View All Issues" → `issue/archive`; `IndexHandler` sets the issue up only when `publishingMode != NONE`, and assigns no `pubIdPlugins` (f-a25). The part's conditions are U10 Rule 14. Live-probed 2026-12-02 (Rule 28): td19.

<a id="fn-se"></a>
**se** — Released articles: `Repo::publication()->publish()` logs `publication.event.published` (or `versionPublished`; `scheduled` or `versionScheduled` when the issue is unpublished) and fires `PublicationPublished`, whose listeners are `VersionDois`, `SendSubmissionToOrcid` and `UpdateSubmissionInSearchIndex`: none writes to the author; `unpublish()` logs `publication.event.unpublished` (or `versionUnpublished`). The lines on this version: td35. Statistics: `IssueHandler::view()` and `download()` fire `UsageEvent` with `ASSOC_TYPE_ISSUE` / `ASSOC_TYPE_ISSUE_GALLEY`. No mail is sent by `updateIssue`, `saveSequence`, `setCurrentIssue`, `unpublishIssue`, `deleteIssue`, `removeArticle` or the galley operations. Live-probed 2026-09-25 (Side effects, the articles, statistics and the closing bullet), OJS: the History read "The submission was published."; unpublishing the issue and "Remove" logged "The submission was unpublished."; "Delete": f-a12; no action here sent mail after the queue ran. Statistics: opening an issue's page and its PDF "Full Issue", then "Download", logged two issue views and two galley downloads at once, while Statistics › "Issues" read "Date Range 2026-08-25 — 2026-09-24" and "0 of 0 issues": the daily statistics task that moves the log into that page never runs on the test installs.

<a id="fn-sa"></a>
**sa** — `classes/components/forms/context/AccessForm.php`: `publishingMode` radio (`manager.distribution.publishingMode` "Publishing Mode"; `…openAccess`, `…subscription`, `…none`), `delayedOpenAccessDuration` (`about.delayedOpenAccess` "Delayed Open Access", `common.disabled` "Disabled" or `manager.subscriptionPolicies.xMonths`) shown when subscription. Effects here: `issue.tpl` "Access" tab guard, `IssueForm::execute()` access status, `TocGridHandler` column guard, `publishIssue()` delayed-OA dates and the notification guard, `OjsJournalMustPublishPolicy`. Live-probed 2026-09-25: on a new journal the three "Publishing Mode" choices arrive unselected, and an issue created there is open access; the publisher-ID boxes sit on Settings › Workflow › Submission › "Metadata" and the "URN" row on Settings › Website › "Plugins" (Distribution's tabs: "License", "DOIs", "Search Indexing", "Payments", "Statistics", "Access", "Archiving"). Live-probed 2026-12-31 on this version (Settings bullet 2; K3, two runs): "Delayed Open Access" shows only while the subscription choice is selected, arrives with nothing selected, also on a journal made with "Create Journal", stays so after that choice alone is saved, and lists "Disabled" and "1 Months" to "60 Months"; unset, "Publish Issue" changed neither "Access status" nor "Open access date"; at "6 Months" it set "Subscription" on an "Open access" issue too, and the date (f-a37). An issue published before the change kept its own.

<a id="fn-sb"></a>
**sb** — `restrictArticleAccess` (`manager.setup.restrictArticleAccess`), read by `IssueHandler::userCanViewGalley()` only; the issue pages themselves do not read it. Box and default: seed facts (2026-09-25).

<a id="fn-sc"></a>
**sc** — OJS `templates/controllers/grid/settings/sections/form/sectionForm.tpl` `hideTitle` (`manager.sections.hideTocTitle` "Omit the title of this section from issues' table of contents."); read by `_setupIssueTemplate()` and `Repo::submission()->getInSections()` (reader side only; the editors' `TocGridCategoryRow::getCategoryLabel()` prints the title regardless). Live-probed 2026-12-31 on this version (Settings bullet 4; Rule 23; K3, two runs): with "Articles" titled and "Reviews" omitted below it, the review followed the articles under the heading "Articles" on the issue's page and in the home page's "Current Issue"; dragged first, it stood above the first heading; unticked again, the headings were back.

<a id="fn-s0"></a>
**s0** — Scenario seeding. Scenario 7 runs on `publicknowledge` with `manager.maya` (the Journal Manager), `sectioneditor.ana`, `copyeditor.carla`, `author.alex` and `reader.rosa`, passwords as `docs/process/users.md` gives them; its issues are the seeded "Vol. 1 No. 2 (2014)" (published, current) and "Vol. 2 No. 1 (2015)" (unpublished), which it only reads; the controls of scenarios 9 and 11 read the same journal. Scenario 11 runs on OMP and OPS `publicknowledge` as `manager.maya` (the Press Manager, the Preprint Server Manager). Every other scenario runs on its own scratch journal from `POST scenarios/context`, with throwaway `users[]` (password: the username twice): `manager` in each, plus `author` and `reader` in scenario 1, `sectionEditor`, `subscriptionManager`, `reader`, `author`, `translator` and `externalReviewer` in scenario 9, `reader` in scenario 10. Issues come from `issues[]` (`{volume, number, year}`, `published: true` for a published one, `datePublished` where a date is named, `galleys: [{label: 'PDF', file: 'article.pdf'}]` in scenario 10); the last published entry is the current issue, so scenario 5 lists 2024, 2026, then 2025. Articles are scratch submissions from `POST scenarios/submission` with `title`, `published: true` and `issue` (`{volume, number, year}`); into an unpublished issue that gives a scheduled article; `section` names the section by its abbrev. Scenario 1: the article's submitter is `author`. Scenario 2: "Vol. 1 No. 2 (2026)" carries `description` `<p><b>Spring tides</b> and <i>neap tides</i>: see <a href="https://example.org/" target="_blank" rel="noopener">the tide tables</a><br/>Updated yearly</p>` (stored as given, since it starts with `<`; scenarios.md "`issues[]`"), and its bullet is the first "Save" on that issue; the refused saves on the other issue come before its cover is stored, since a refused save would make the next good one erase the alternate text (A36). Scenario 3: `sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'REV', title: 'Reviews', hideTitle: true}]` (the journal's order, "Articles" first), the three published articles seeded in the order named, and "Storm Surges" (`ART`) and "A Review of Storms" (`REV`) scheduled into "Vol. 1 No. 2 (2026)"; every drag is a mouse drag, the row pressed, moved in steps and released on its target (note td18), and "Storm Surges"'s "Section" is changed on screen. The article published again and given version 2 is the lower of the two "Articles" rows for both, because an article that lost its saved place would move to the top; both are done on screen (no seed key makes a second version) and before the first "Remove", as the new-version email goes out at the press and the scenario's mail check counts from that "Remove". The seeded articles stand at Copyediting, so "Create New Version" lands on that stage's page and version 2 is then chosen in "All Versions". The History may hold "Submission metadata updated" lines from before "Remove", so what "Remove" adds is read against the lines noted before it, by the lines gained and not their places. Scenario 4: `context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}`; the "Language" list calls the second one "French", the issue's page "French (Canada)". Scenario 6: "Coastal Winds"'s version 2 is made by the request "Create New Version" sends, in the Journal Manager's session, before the first step; "Harbour Lights" is seeded at Copyediting with no review round, so "Cancel Copyediting" takes it to the Submission stage; which issue is current after "Delete" is left to a `test.fixme` of its own (Rule 19). Scenario 8: `publishingMode: 'subscription'`; scenario 9: `publishingMode: 'none'`. Scenario 10: `restrictArticleAccess: true` and `plugins: {pdfjsviewerplugin: {enabled: false}}`. Uploads are the fixtures `profile-image-400.png` (the cover), `article.pdf`, `replacement.pdf` and `notes.md`, and `cover.svg`; `article.pdf` is also the file scenario 2 tries as a cover. "Run the site's background jobs" is `runJobs()` (`shared/playwright/support/jobs.js`), so the tests that read the issue email belong in the serial project; the mail catcher is Mailpit at `MAILPIT_URL` (default `http://127.0.0.1:8025`), scoped by recipient address. The site's home page is `index.php/index` (seed facts: every enabled journal on one page). The visitor is a browser with no session.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-25 (the absence paragraph), as Journal Manager and signed out: neither the OMP nor the OPS side menu has "Issues", the OJS one has. The press's header has no "Current" and no "Archives"; the server's has "Archives" only, opening its preprints. On OMP and OPS, `issue/archive`, `issue/current`, `issue/view/1` and `manageIssues` answer the "404 Not Found" page.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-25 (Actors rows 1–2; Rule 22), OJS, one scratch account per role and the seeded journal's "Vol. 2 No. 1 (2015)": the Author, Reader, Reviewer, Translator and Subscription Manager get the access-denied page reading "Invalid issue requested!", a signed-out visitor the Login page; the Journal Manager, Editor, Production Editor, Site Administrator, Section Editor, Guest Editor and all eight assistant roles, none assigned to a submission, get the page with "Preview", which lists a scheduled article. Every role below the manager-level ones had no "Issues" entry and got "The current role does not have access to this operation." at the page's address.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-25 (Fields, "Identification"; A5, A6): "abc" in "Volume" gave "Volume is required and must be a positive, numeric value." under the box; "Number" kept 40 of 41 typed characters and accepted "2a"; "Year" kept 4 of 5 typed digits. "20a6" and 99999: f-a6, f-a5. This version, 2026-12-31 (K1), the same, and "abc" and "-1" in "Volume" marked under the box.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-25 (Rules 3, 4; A1): each part's message and "Issue identification is required. Please select at least one of the issue identification options." showed verbatim in the passing notice, with nothing marked; a part left empty with its box unticked saved ("2031" alone). The notice's timing: f-a1. Live-probed 2026-12-31 on this version (K1, two runs): the five messages the same, several faults at once in one notice; "0" in "Volume" and in "Number" gave that part's message in the notice alone, nothing marked (`IssueForm`'s check reads "0" as empty); an issue saved with its title alone, no year, stood last on "Future Issues" (Rule 1), on PostgreSQL alone. The code sorts by year ascending with nothing said of empty years (`APP\issue\Collector`, `ORDERBY_UNPUBLISHED_ISSUES`); MySQL and MariaDB put empty values first, and were not driven.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-25 (Rule 7): the chooser offered .jpg, .jpeg, .png and .svg; an SVG uploaded at once and "Save" gave "Invalid cover page format. Accepted formats are .gif, .jpg, or .png." in a passing notice. A PNG saved and reopened with the image, "Alternate text" (kept by the next "Save") and "Delete"; "Delete" opened "Confirm" with "Are you sure you wish to delete this item? This action cannot be undone." and "OK" removed the image and its alternate text. A cover saved in the English interface was absent from "Issue Data" in the French one; a cover seeded for the primary language showed on the French issue's page and archive with its alternate text (two runs). This version, 2026-12-31 (K1), the same; a .gif and a PDF were refused at once with "File extension error." under the upload area (f-a35).

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-25 (Rule 8): "123", another issue's path, and "a b", "a..b", "-ab", "é1" each gave their message under the box and in a passing notice; "spring-2026" saved, and both `issue/view/spring-2026` and the numbered address opened the issue. The row's "Preview" kept the numbered address. Live-probed 2026-12-31 on this version (K1, two runs): "ab-", "ab_", "-ab" and "a..b" refused, "a-b_c.d" and "Spring-2026" saved; another journal's path was accepted.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-25 (Rules 10, 10b; A10): within a section, an article dropped below the section's heading kept its place after "Done" on the tab and on the issue's page, and "Cancel ordering" dropped a drag. Never-ordered articles came in the same order on the tab and on the page at each read; that the order differs between reads: f-a22. The journal's section list was unchanged. Section drags, and an article dragged toward another section or to the top of its own: td18.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-25 (Rule 12): "OK" took the row off at once and the issue's "Items" dropped by one; the article's page answered "404 Not Found" while the issue's other articles stayed; the emptied section's heading left the tab; the workflow read "Status: Unscheduled" with "Schedule For Publication". The version still carries the issue in the install's data (note n: `issueId` kept).

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-25 (Rules 14, 14a; A11): English with no label: "This field is required." under "Galley Label", refused in the browser; a label with no file: "A file upload is required." as the notice; "123", "a b" and a path another galley of the same issue holds: Rule 8's messages as the notice, while another issue's galley path saved. A `.md` file was accepted as a galley and joined the end of the list. Language: f-a11.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-25 (Rule 16): an issue with "2026-01-15" typed published with 2026-01-15 in "Published" and on its page; an empty date became 2026-09-25 (today). A scheduled article carrying the date 2023-05-05 of its own kept it. An issue with no article published through the same window. "Cancel" left the issue in "Future Issues".

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-25 (Rule 18; A2): with the later issue current, "Unpublish Issue" › "OK" on the older one moved it to "Future Issues" with its date kept; "Current" then opened "No Current Issue", the home page's "Current Issue" part was gone, and the later issue's row offered "Current Issue". The unpublished issue's articles answered "404 Not Found" and read "Status: Scheduled"; publishing the issue again brought them back.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-25 (Rule 19; A3, A12): the generic question showed on a published issue holding an article, an unpublished one and an empty one. After "OK" the cover file, the galley and its file were gone. Deleting a non-current one left the current issue; deleting the last published one left "No Current Issue". A scheduled article in a deleted unpublished issue read "Status: Unscheduled".

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-25 (Rules 20, 25a; A13): three issues dated 2024, 2025 and 2026, the 2025 one made current: "Back Issues" read 2025, 2026, 2024. After "Order" moved 2024 to the top and "Done", "Back Issues" and "Archives" both read 2024, 2025, 2026, and a fourth issue published later joined the bottom of both though it became current. The archive before any order: f-a13.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-09-25 (Rule 26; A14), signed out: "PDF" opened the reader with the return arrow ("Return to Issue Details" to a screen reader; pressed, it landed on the issue's page), the issue's name and "Download" (served as an attachment); the tab read "View of Vol. 1 No. 2 (2025)". A `.md` galley downloaded as "notes.md" and the issue's page stayed. A galley the issue lacks: td34.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-09-25 (Rule 27), signed out: the site's home page listed the enabled journals (116) on one page, each with "View Journal" and "Current Issue"; for a journal with no issue it opened "No Current Issue", for another the issue's page. OMP's site home offers "View Press Website" alone, OPS's "View Server" alone.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-09-25 (Actors row 3; Settings bullet 1; A15): signed out, "Archives", "Current", an issue's page and an article's page went to Login; the Reader, Author and Reviewer (on this version, 2026-12-31, the Translator too) got "This journal does not publish its content online."; the Section Editor, Copyeditor, Subscription Manager and Journal Manager read them. For every account the header had no "Current" and no "Archives" and the home page no "Current Issue" part. The issue created on screen was "Subscription". The email: f-a15.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-09-25 (Settings bullet 3): with the box ticked, the issue's page opened signed out; its "PDF" went to the Login page, and signing in there as a Reader landed on the PDF reader (a file that downloads: f-a38). Unticked (the default, as on the seeded journal), a signed-out visitor opened the "PDF". OMP's box sits under "View Monograph Content" and OPS's under "View Preprint Content", unticked.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-10-08 (Rules 10, 10a, 10b, 23; A21, A22), OJS (ojs `a7f55c18f6`, lib/pkp `151e6e9d69`, where a heading row carries its `category` class as here, note f-a10), PostgreSQL. Two runs, each on a scratch journal of its own with the sections "Articles" (three articles an issue), "Reviews" (two) and "Essays" (one), six published issues and one future issue, as the journal's Journal Manager unless said; every fact below was seen in both. A drag: the mouse pressed on the row, moved in steps, released on the target.
Sections (Rule 10a): pressed, a heading lifted its whole section (the section's `tbody`), the articles in their order. "Reviews" (second) dropped above the "Articles" heading read Reviews, Articles, Essays; then the first heading dropped below the last row of the list read Articles, Essays, Reviews; on the future issue, "Essays" (last) dropped above "Articles" read Essays, Articles, Reviews; as the journal's Editor, "Essays" dropped onto "Reviews" read Articles, Essays, Reviews. After each "Done" (`save-sequence` 200) the tab, the tab after a fresh load and the issue's page (the future issue's "Preview" page) read the order as dropped, while Settings › Journal › "Sections" and another issue's tab and page read as before. A heading released on its own first article or its own last article (the first section, the middle one, and the last one with the pointer below the end of the list) left the list unchanged, and "Done" posted and saved it heading first. "Cancel ordering" after a section drag put the list back.
Articles (Rules 10, 10b): the last article of "Articles" dragged below the "Reviews" heading, the first of "Reviews" dragged above the last of "Articles" and the one article of "Essays" dragged above the last of "Reviews" were each under their own heading at the drop, after "Done", after a fresh load and on the issue's page, and each one's "Section" was unchanged. The last article of a section dragged above the first, and an article dropped above its own section's heading (also at the top of the list), were first in their section after "Done", the others in their order. "Section" changed from "Reviews" to "Essays", for a scheduled article of the future issue and for a published article of a published issue ("Save" 200 both times): on the next load the tab and the issue's page listed the article under "Essays" (on the published issue, never ordered, first in one run and last in the other), and "Reviews", left with no article on the published issue, was on neither.
"Order" itself (Rule 10): every row, heading and article, carried a move icon; "Done" and "Cancel ordering" stood under the list and "Order" stayed above it. None of the 15 "Done" presses on the tab in a run raised a notice or a browser question. With a section drag not saved, pressing "Issue Data", the window's "Close" and opening another address each raised no question; the tab came back out of "Order" with the list as it was, and nothing was stored. Neither run recorded a response of 400 or more or a page error.
Not driven: "Cancel ordering" after an article drag (scenario 3 presses it). The saved section order after the journal's sections are reordered: f-a21. Never-ordered articles between reads: f-a22.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-02 (Fields, the issue's page: "URN:" and "DOI:" lines, "Published:"; Rules 21, 24, 28; A24, A25), OJS `main` (ojs `1ecda99591`), Default theme, two runs, each on scratch journals of its own, every fact below seen in both; no response of 400 or more, no page error, no browser dialog, no server log line. Journal A: DOIs on for issues, prefix 10.99999, "Custom pattern"; the URN plugin on for issues. Vol. 1 No. 1 (2025), seeded published 2025-03-01 with the DOI `10.99999/jpk.v1i1` (and, seeded so, no URN); Vol. 1 No. 2 (2026) given a URL Path and published on screen after the "Issues" pattern was set to `jpk.v%vi%i&x` on Settings › Distribution › "DOIs" › "Setup" ("Publish Issue" offered "Assign the URN urn:nbn:de:0000-jpka.v1i2 to this issue"), which stored the DOI `10.99999/jpk.v1i2&x`. Journal Q: the pattern typed as `jpk.v%vi%i<x"q'` and the URN pattern `jpk.v%vi%i&u`, Vol. 1 No. 3 published on screen: DOI `10.99999/jpk.v1i3<x"q'`, URN `urn:nbn:de:0000-jpk.v1i3&u`. Journal N: no issue. The DOI and URN links were pressed with doi.org and nbn-resolving.de answered by a stand-in, so the address requested was recorded; each page's markup was read as served. Fields: Vol. 1 No. 1 showed "DOI: https://doi.org/10.99999/jpk.v1i1" alone, its link the same address; Vol. 1 No. 2 "URN: https://nbn-resolving.de/urn:nbn:de:0000-jpka.v1i2", then "DOI:", then "Published: 2026-12-02" (Vol. 1 No. 1: "Published: 2025-03-01", the short format `Y-m-d`); the unpublished preview had no "URN:", "DOI:" or "Published:" line. Q's "DOI:" text and link read `…jpk.v1i3%3cx%22q'`; no page printed `<x"q` unescaped. "&" and "'": f-a24. Rule 21: `issue/view/{id}` and `issue/view/{URL Path}` opened the page signed out, headed "Vol. 1 No. 2 (2026)", tab "Vol. 1 No. 2 (2026) | {journal}", breadcrumb "Home / Archives / Vol. 1 No. 2 (2026)"; `issue/view/99999999` and `issue/view/nosuchpath` sent the signed-out visitor to Login ("Home / Login"); as a Reader of the journal `issue/view/99999999` landed on `user/authorizationDenied?message=user.authorization.invalidIssue` with "Invalid issue requested!" (note c's denial; the page's frame here: td33). Rule 24: the header's "Current", `issue` and `issue/current` opened the current issue, Vol. 1 No. 1 and then Vol. 1 No. 2 after the publish, signed out and as the Reader; on N all three showed "No Current Issue" with "This journal has not published any issues." and N's home page had no "Current Issue" part. Rule 28: the home page's "Current Issue" showed the name, "DOI:", "Published:", "Articles" and "View All Issues", which opened "Archives"; no "URN:" line (f-a25). "Archives" printed the issue names and no DOI or URN; an article's page in the issue showed no issue DOI. Not driven: an issue with a cover. The "&" link was first seen on `stable-3_5_0`, 2026-12-01, with the Default theme.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-04 (Fields, the "Publish Issue" window; Side effects, the issue email and the notification; A24, A25, A26), OJS `main` (ojs `d030dc544a`), Default theme, two runs, each on scratch journals of its own, every fact below seen in both; no response of 500 or more, no page error, no browser dialog, no server log line. Journal A: DOIs on for articles and issues, prefix 10.99999, "Custom pattern", the "Issues" pattern `jpk.v%vi%i&x`; the URN plugin on for issues, pattern `jpk.v%vi%i&u`; a Journal Manager who published, a Reader and an Author. Vol. 1 No. 1 (2025) seeded published with its DOI; Vol. 1 No. 2 (2026) holding a scheduled article; Vol. 1 No. 3 (2026) empty. Presses, each with the email box left ticked: E1 Vol. 1 No. 2 "Publish Issue" › "OK" (the press made the DOI); E2 DOIs › "Issues", Vol. 1 No. 3 ticked, "Assign DOIs" (notice "Items successfully assigned new DOIs"), then its "Publish Issue" › "OK"; E3 Vol. 1 No. 2 "Unpublish Issue" › "OK", then "Publish Issue" › "OK". Journal Q the same with the "Issues" pattern `jpk.v%vi%i<x"q'`: E4 its Vol. 1 No. 2 published, E5 unpublished and published again. After each press the queue was run and the Reader's and the publisher's copies read in the mail catcher. Every press: 1.5 s after "OK" neither inbox held the email; after the queue ran, one copy per recipient, from the Journal Manager who pressed, subject "Just published: Vol. 1 No. 2 (2026) of {journal name}" (and so on), the issue's name linking to `…/issue/view/{id}`, the body the template's English text ("Dear {name}, We are pleased to announce the publication of {issue} of {journal}. …"), then "Thank you," the publisher's name and "Unsubscribe from emails sent by {journal name}." linking to `notification/unsubscribe?validate=…&id=…`. The email's table of contents (`div.obj_issue_toc`): the article under "Articles" with its author; no "Published:" line and no "URN:" line on any press, the database holding every issue's URN (`pub-id::other::urn`) and DOI after each press; a "DOI:" line on E2, E3 and E5 only (A26, f-a26), its link as f-a24. Code (ojs `d030dc544a`): `IssueEmailVariable::getIssueToc()` renders `frontend/objects/issue_toc.tpl` after `IssueHandler::setupIssueTemplate()`, sets `includeIssuePublishDate` false and never assigns `pubIdPlugins` (A25). The notification: after the queue ran, every account enrolled in the journal (the Site Administrator, the Journal Manager, the Author, the Reader) held one notification of type `0x10000015` per publish, read in the database. Template: Settings › Workflow › "Emails", "Add and edit templates" opened "Manage Emails" (`management/settings/manageEmails`), listing "Issue Published Notify" ("This email is automatically sent to registered users when the new issue is published.", "Edit Issue Published Notify"). "Publish Issue" window: on E1, E2 and E4 the "URN" area held the ticked box "Assign the URN urn:nbn:de:0000-jpk.v1i2&u to this issue"; on E3 and E5 (published before) the line "The URN urn:nbn:de:0000-jpk.v1i2&u has been assigned." and no box. Unticking the email box, then "Cancel", sent nothing and left the issue unpublished; reopened, the box arrived ticked. "Unpublish Issue" asked "Are you sure you want to unpublish this published issue?". The issue's page after each press: "URN:" then "DOI:" (td19); `publicknowledge`'s current issue Vol. 1 No. 2 (2014), with neither, showed no line, only "Published:". The email's links use the install's configured base address, the job running from the command line.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-08 (Fields, "Description"), OJS `main` (ojs `baf7bfcec1`), PostgreSQL, four runs, each on scratch journals of its own, as the journal's Journal Manager; every fact below seen in all four. An unpublished issue's description, stored in English as `<p><b>Bold seed</b> then <span data-probe="kept" class="probecls" title="ttl" style="color: red;">span</span> <a href="https://example.org/" target="_blank" rel="noopener" data-x="y">link</a> <i>it</i> <font color="red">font</font><br>line<br/>two</p><p></p><div id="d1" align="center">div</div>`: on "Issue Data" the hidden `textarea[name="description[en]"]` held it verbatim, while the editor's content (`tinymce.get(id).getContent()`) read it rewritten: `<b>` as `<strong>`, `<i>` as `<em>`, the `<font color="red">` as `<span style="color: red;">`, the empty paragraph as `<p>&nbsp;</p>`, `<br/>` as `<br>`, the span's attributes reordered and none dropped. Leaving the tab untouched raised no question and stored nothing. "Save" with nothing touched ("Your changes have been saved.") posted `description[en]` as the editor's rewrite and stored it, with CRLF line breaks between the blocks; reopened, the tab showed the rewrite. The issue's page ("Preview") then showed "Bold seed then span link it font line two div", its markup `<p><strong>Bold seed</strong> then span <a href="https://example.org/" target="_blank" rel="noreferrer noopener">link</a> <em>it</em> font<br>line<br>two</p> <p>&nbsp;</p> div` (the reader side drops the `<span>` and `<font>` tags); the page before the save was not read. A description stored as `<p>D4 plain description.</p>` and saved untouched was stored unchanged.

<a id="fn-td22"></a>
**td22** — Driven 2026-12-15 and 2026-12-17 on OJS, PostgreSQL (Rules 16, 18). On PKP's test dataset ("Vol. 1 No. 2 (2014)", article 1 with a published version and an unpublished newer one, article 17 with one version), "Unpublish Issue" then "Publish Issue" brought both back on the issue's page and their own, "Items" 2 throughout, the older version "Published" and the newer unpublished. On a scratch journal, two scheduled articles, one with an unpublished newer version, were published with their issue; the issue was unpublished, both declined through the decisions API (`POST submissions/{id}/decisions`, "Decline Submission"'s decision) and the issue published again: both stayed declined, their versions "Scheduled" and "404 Not Found", the issue's page listing neither. Kept check `shared/playwright/checks/sync/ojs-5713/s12.js`. Read here: `publishIssue()` takes scheduled and published submissions only (note q), and `getStatusByPublications()` gives a submission whose older version is scheduled the status scheduled, whatever its newer version is (note m). On this version: td31.

<a id="fn-td23"></a>
**td23** — Live-probed 2026-12-31 on this version (Purpose; Actors rows 1 to 6; Fields, the "Issues" page; K1, two runs). OJS, 19 accounts, none assigned to a submission: the side menu's own "Issues" stood between "Editor Dashboard" and "DOIs", outside any group, for the Journal Manager, the Editor, the Production Editor and the Site Administrator alone, and all four pressed every control of the page; the Section Editor and the Guest Editor had an "Issues" under "Statistics", which opened the issue statistics; everyone below the manager-level roles got "The current role does not have access to this operation." at the page's address, signed out the Login page. The unpublished issue's page opened for the editorial roles; the Author, Reviewer, Translator, Reader and Subscription Manager got "Invalid issue requested!". A published issue's PDF: anyone on open access; Login first with the log-in box ticked; on a subscription journal a Reader without one went to the journal's home page and a subscriber read it. OMP and OPS, as manager, Section Editor's counterpart, Site Administrator and signed out: no "Issues" entry, no "Current", and `manageIssues`, `issue`, `issue/archive`, `issue/current` and `issue/view/1` answered "404 Not Found". The Site Administrator without a manager role in the journal (OJS, K1's part `adminless`, two runs, on a subscription journal and on one that does not publish online): with no role there at all, a state set in the database since no screen ends an administrator's last role, no side menu showed, the page opened by its address, and creating, editing, the table of contents, galleys, "Access", publishing, "Current Issue", ordering, unpublishing and deleting were each carried through; the "Identifiers" tab was not driven. With Reader alone the menu and its "Issues" showed and the same worked; each load also opened the "Error" window such an account meets on every editorial page ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md), its Rule 30a), which "OK" closed.

<a id="fn-td24"></a>
**td24** — Live-probed 2026-12-31 on this version (Fields "Items"; Rules 9, 9a, 22, 23a; A17; K2, two runs; the declined reads in two of three). A new version of an article published in one issue, given a second issue with "Change Issue" and left unpublished: "Items" of the second went from 2 to 3 at once, and its tab, its page and, for a future issue, its "Preview" page listed the article under its published title. An article assigned and never scheduled: "Items" 0, "No Items", not on the preview. A declined article, declined after "Unschedule" or while still "Scheduled" (td31): off the tab, "Items" (5 to 3 for the two) and the preview, its version still reading "Scheduled" in the second case. The third case of Rule 9a: version 1 "Scheduled for publication in Vol. 3 No. 1 (2027).", version 2 "This has been assigned to Vol. 1 No. 1 (2024) but it has not been scheduled for publication.", no version published: the tab and the preview of Vol. 3 listed the article under version 2's title and section.

<a id="fn-td25"></a>
**td25** — Live-probed 2026-12-31 on this version (Fields "Items"; Rule 9b; K2, two runs): two scheduled articles, one in "Articles" and one in "Reviews", given a published issue with "Change Issue" read "Status: Scheduled" and "Scheduled for publication in Vol. 1 No. 1 (2024).", and both addresses answered "404 Not Found"; that issue's "Items" went from 1 to 3, the future issue's to 0. The tab listed the one in "Articles", where the issue had a published article, and not the one in "Reviews" until an article was published there; the issue's page listed neither.

<a id="fn-td26"></a>
**td26** — Live-probed 2026-12-31 on this version (Rules 9a, 12a, 23a; A17, A18; K2, two runs; the second case also K4, three runs). (1) A newer version published in another issue: the first issue's "Items" stayed 2 and its tab, page and the home page's "Current Issue" listed the article under the newer title and section, the link opening a page that named the other issue. "Remove", "OK": no notice, the row stayed, also after reopening, "Items" and the page as before; the first version's page "404 Not Found", the article's page up with no "Versions" list (two lines before; three published versions were not driven), the workflow "Published". (2) The newer version published here and the earlier one elsewhere: "OK" took the newer one to "Unpublished", and the article stayed on the tab, in "Items" and on the page under the earlier title and section, its link opening the page that named the other issue. (3) A version scheduled into a future issue of an article published elsewhere: "Status: Unpublished" after "OK", the tab and "Items" as before. (4) A version placed here and never scheduled: nothing changed. The way round of A18: "Change Issue" on the version now offline took the article off the tab, "Items", the page, the home page and the current-issue feed.

<a id="fn-td27"></a>
**td27** — Live-probed 2026-12-31 on this version (Rules 10, 10a, 10b, 23; A9, A10, A20 retired; A21; K3, two runs, `leave` three). "Order" put a move icon on all nine rows, headings and articles, with "Done" and "Cancel ordering" under the list. A heading lifted its whole section; the order after "Done" was the same on the open tab, after a fresh load, on the issue's page and on a future issue's preview, with no notice; "Cancel ordering" put an article and a section back. Headings released on their own articles changed nothing. Articles dragged into the section above or below, or to the end of the list, stayed under their own heading; one dropped above its heading was first after "Done". The Editor, the Production Editor and the Site Administrator got the same. With a section and an article dragged and not saved, another tab, "Close", a press beside the window, another address, a reload and Back asked nothing and saved nothing; a click on an article's "Open Access" box saved the tick and brought the list back out of "Order", the drag gone. Settings › Journal › "Sections" and another issue read as before. The journal's sections reordered afterwards: f-a21.

<a id="fn-td28"></a>
**td28** — Live-probed 2026-12-31 on this version (Rules 10b, 10c; A29, A31; K3, two runs). An article published into the ordered issue came first in its section, on a future issue too, and so did one taken out with "Remove" and published into it again; "Order", a drag to the end and "Done" put them right. "Save" on the "Issue" page is offered on a published version: a second article moved to another section stood directly above that section's second one in both runs, and on a future issue below it in one and above it in the other; moved back it took its old place. Saved "Three", "One", "Two" with a newer version of "Two" waiting, that version published: "Two", "Three", "One". A version made after "Done" and published, and an article unpublished and published again, kept their places. On a never-ordered issue the moved article came first in one run and last in the other.

<a id="fn-td29"></a>
**td29** — Live-probed 2026-12-31 on this version (Rule 12; K2, two runs). On an article published here and on one scheduled into a future issue, "OK" took the row off, with the section's heading when it was the last; the workflow read "Status: Unscheduled", the "Issue" page the sentence of Rule 12 with "Change Issue"; "Schedule For Publication" opened at once on "This will be published immediately because the date of publication has been set to December 31, 2026. …" and "This will be published when Vol. 3 No. 1 (2027) is published. …"; the published one's address answered "404 Not Found". "Cancel" and Escape closed the question and changed nothing. An article with two versions published in the issue: both offline, version 1 "Unpublished", version 2 "Unscheduled". One with version 2 waiting unpublished: version 1 "Unpublished", version 2 "Unscheduled", the workflow open on version 2, whose "Schedule For Publication" published version 2, and the issue then listed the newer title. Pressed as Journal Manager, Editor, Production Editor and Site Administrator.

<a id="fn-td30"></a>
**td30** — Live-probed 2026-12-31 on this version (Rule 16; K4, two runs). An issue with "Date Published" 2026-01-15: the article dated 2023-05-05 kept its date, the one with none took 2026-01-15, on the public page and the "Issue" page alike; an issue with no date took today, and so did its article. An issue with no article published through the same window. Pressed as Journal Manager, Editor and Production Editor; an issue older than the others became current too.

<a id="fn-td31"></a>
**td31** — Live-probed 2026-12-31 on this version (Rules 16, 18; K4, two runs; the article published in two issues in three). "Unpublish Issue": each article "Scheduled" and "404 Not Found", the one with an unpublished newer version too, listed on the tab under the newer title until published again. While "Scheduled", no stage page offered "Decline Submission", also after going back to "Submission"; after "Unschedule" and "Cancel Copyediting" it did. The decision page opened by its address declined a "Scheduled" article, as Journal Manager. The address, after the journal's own: `/decision/record/{submission number}?decision={n}`, the number being the one that opens the workflow's header. The article stood in Copyediting, with no review round: `?decision=30` ("Cancel Copyediting", also a button there), "Record Decision", took it back to Submission with its version still "Scheduled"; then `?decision=8` ("Decline Submission", which the code takes in the Submission stage only), "Record Decision", window "Submission Declined". Published again: the others online, the older version "Published" and the newer "Unpublished", both declined articles "404 Not Found", the second's version still "Scheduled". An article whose newer version was in the issue and whose earlier one was published in another stayed online as the earlier one, its page naming the other issue, its workflow "Published", after "Unpublish Issue" and after "Delete" alike.

<a id="fn-td32"></a>
**td32** — Live-probed 2026-12-31 on this version (Rules 17, 19; A3, A12; K4, two runs). "Delete" on an issue that was not current left the current one. On the current one: "Current" opened "No Current Issue", the home page had no "Current Issue", and the rows of "Back Issues" offered "Current Issue"; pressed, or a further issue published, the journal had a current issue again. The same with an order saved on "Back Issues" and with no other published issue. The cover file, the galley and its file were gone. The articles: "Status: Unscheduled", the "Issue" page "This has not been scheduled for publication in an issue.", the public page "404 Not Found", History "Submission metadata updated" alone, once per version in the issue. With two versions in the issue version 1 read "Unpublished" and version 2 "Unscheduled"; a version whose article was published in another issue read "Unpublished".

<a id="fn-td33"></a>
**td33** — Live-probed 2026-12-31 on this version (Rules 21, 22; K5, two runs). A number, a word and another journal's issue after `issue/view/`: the Login page signed out; as a Reader, and as the Journal Manager, "Invalid issue requested!" on the access-denied page, with an empty heading, the breadcrumb "Home /" and the tab "| {journal}". The issue's "Number" opened no page. "Preview" and "View" opened the address with the ID. An unpublished issue's page opened with "Preview" for fourteen roles, and it and its galleys' addresses were refused to the Author, Reviewer, Translator, Reader and Subscription Manager and sent a signed-out visitor to Login.

<a id="fn-td34"></a>
**td34** — Live-probed 2026-12-31 on this version (Rule 26; A14 retired; K5, two runs), signed out: `999`, a word, another issue's galley and an unpublished issue's galley after the issue's address, by its ID and by its URL Path, under `issue/view/` and `issue/download/`, each opened the issue's page; `issue/download/{issue}` with no galley answered "404 Not Found". A PDF opened the reader; a Markdown, an XML and an HTML file downloaded, the XML with "eLife Lens Article Viewer" on and off.

<a id="fn-td35"></a>
**td35** — Live-probed 2026-12-31 on this version (Side effects, "Released articles" and "Articles taken offline"; K4, three runs). History after "Publish Issue": "The submission was published." with one version, "A new version was published." with more than one; after "Unpublish Issue" both wordings of the bullet; after "Remove" "The submission was unpublished." ("A version was removed from publication."), then "Submission metadata updated"; after "Delete" that last line alone. After the jobs ran the Author's inbox was empty and Tasks unchanged, while an issue email sent last did reach the same inbox.

<a id="fn-td36"></a>
**td36** — Live-probed 2026-12-31 on this version (Fields, "Description"; K1, two runs): a description stored with `<b>`, `<i>` and `<br/>` was stored as `<strong>`, `<em>` and `<br>` by an untouched "Save", the preview showing the same text with its bold, italics, link and line break before and after; a second untouched "Save" changed nothing, and leaving the tab untouched stored nothing. A text typed with a bold word was stored as typed, in English and French.

<a id="fn-td37"></a>
**td37** — Live-probed 2026-12-31 on this version (Fields, after the "Issue Data" table and the issue galley window; K1 and K5, two runs each). With "Volume", "URL Path", a tick box or the date changed: "Close" asked, with the caret in the box and out of it, and so did another tab; "OK" closed the window or opened the tab, "Cancel" kept the window. With the caret out of the box a press beside the window asked, and Escape on "Create Issue"; with the caret in, both closed the window with no question and nothing was kept. On "Issue Data" Escape did nothing. A reload with the caret in the box asked nothing; with it out it raised the browser's own leave question. "Cancel" never asked. The galley window ("Create Issue Galley" and "Edit Issue Galley"): the same for a changed "Galley Label", "Language" and "URL Path"; a file uploaded and nothing else changed was dropped by "Close" with no question. The caret's part is the fault of [Custom pages & blocks](U09-custom-pages-and-blocks.md), its A21. After a refused "Save": f-a33; "Description" alone: f-a16.

<a id="fn-td38"></a>
**td38** — Live-probed 2026-12-31 on this version (A7, A15, A23, A26, A27, A28). A7 (K5): a cover with no alternate text is a link with no name on "Archives" and "View Vol. 1 No. 2 (2025)" on the issue's page. A15 (K4, three runs): the box ticked, "OK" published, no email and no notification after the jobs, while a second journal's email arrived. A23 (K4, two runs, PostgreSQL): the current issue left at the top dropped to the bottom at "Done", in both lists; Vol. 4 published afterwards stood below it in one run (Vol. 1, 3, 2, 4) and above it in the other (Vol. 1, 3, 4, 2); with every issue placed, the later one joined the bottom. An order dragged and not saved stood through "Future Issues" and back, and was gone after another address or a reload, no question asked, nothing stored. A26 (K4): no "DOI:" line in the first publish's email, one in the email after "Assign DOIs" first and after publishing again. A27 (K5): the tab without `<Reefs>`, in both languages; the PDF reader's tab keeps the name whole. A28 (K1): the window's title with `&amp;` and `&lt;`, by the name's link and by "Edit", on both lists.

<a id="fn-f-a1"></a>
**f-a1** — Incidental of 2026-09-04 (U05 test author, OJS): on Issues › Future Issues › "Create Issue" the "Title" box arrived ticked, "Save" with an empty title re-rendered the form with no visible error line and the grid stayed "No Items". Mechanism: `IssueForm::initData()` ticks `showTitle` for a new issue; its `FormValidatorCustom` is registered on the field `showTitle` (the check box) with `editor.issues.titleRequired`. The scenario API seeds its issues with the box unticked for this reason (scenarios.md `issues[]`). Live-probed 2026-09-25 (td4): the notice "Title is required for the issue." showed at the window's top right from about 0.2 s to 4.5 s after "Save" and was gone at 6 s; nothing on the form was marked; the list still read "No Items" 16 s later.
Issue report: [pkp-e2e#413](https://github.com/pkp/e2e/issues/413) ([docs/issues/U50-A1-create-issue-ticked-title-passing-notice.md](../../../../docs/issues/U50-A1-create-issue-ticked-title-passing-notice.md)).

<a id="fn-f-a2"></a>
**f-a2** — `IssueGridHandler::unpublishIssue()` calls `Repo::issue()->updateCurrent($request->getContext()->getId())` with no issue, and `updateCurrent()` then runs `JournalDAO::removeCurrentIssue()` regardless of which issue was unpublished. The home page's part: U10 Rule 14 needs a current issue. Probe: td11; "Archives" still listed the published issues. The issue report walked it on `stable-3_5_0` too.
Issue report: [pkp-e2e#407](https://github.com/pkp/e2e/issues/407) ([docs/issues/U50-A2-unpublish-back-issue-clears-current-issue.md](../../../../docs/issues/U50-A2-unpublish-back-issue-clears-current-issue.md)).

<a id="fn-f-a3"></a>
**f-a3** — Confirmation: `IssueGridRow` `delete` uses `common.confirmDelete`; `editor.issues.confirmIssueDelete` exists in `locale/en/editor.po` and is used nowhere. Cascade: note t. Probe: td12; the specific warning never appeared.

<a id="fn-f-a4"></a>
**f-a4** — Live-probed 2026-09-25 (Fields "Date Published"; Rule 3), OJS: on "Create Issue" with the date box empty, the refused "Save" of A1 left "2026-09-25" in the box; after unticking "Title" and saving, the issue's "Issue Data" showed the date empty. On a published issue, after "Date Published is required when the issue is published." the box showed today again. Mechanism not read.
Issue report: [pkp-e2e#416](https://github.com/pkp/e2e/issues/416) ([docs/issues/U50-A4-refused-save-date-published-today.md](../../../../docs/issues/U50-A4-refused-save-date-published-today.md)).

<a id="fn-f-a5"></a>
**f-a5** — Live-probed 2026-09-25 (td3), OJS: "Volume" 99999 with a valid "Year": `POST …/$$$call$$$/grid/issues/future-issue-grid/update-issue` answered 500, the window stayed open with no message and the list was unchanged. The schema stores `volume` in a `smallint` column (note i), whose limit is 32767. Live-probed 2026-12-31 on this version (Fields; A5; K1, two runs): 32767 saved; 32768 and 99999 answered 500 on `…/future-issue-grid/update-issue` and `…/back-issue-grid/update-issue`, the server log reading "PDOException: SQLSTATE[22003]: Numeric value out of range: 7 ERROR:  value "99999" is out of range for type smallint"; "Save" and "Upload File" stayed disabled and the spinner on, also after "Volume" was corrected. "Close" still asked its question.
Issue report: [pkp-e2e#409](https://github.com/pkp/e2e/issues/409) ([docs/issues/U50-A5-A6-issue-big-volume-or-lettered-year.md](../../../../docs/issues/U50-A5-A6-issue-big-volume-or-lettered-year.md)).

<a id="fn-f-a6"></a>
**f-a6** — Live-probed 2026-09-25 (td3), OJS: Volume 1, Number "2a", "Year" "20a6", "Title" unticked: saved without a message and listed as "Vol. 1 No. 2a (20)". `IssueForm` has no check on `year` beyond the box's `maxlength` 4; the stored integer keeps the leading digits (note i). Live-probed 2026-12-31 on this version (A6; K1, two runs): "20a6" the same, on "Issue Data" of a published issue too, whose page then read "Vol. 1 No. 1 (20)"; "abcd" was stored as 0 and listed "Vol. 3 No. 4c (0)".
Issue report: [pkp-e2e#409](https://github.com/pkp/e2e/issues/409) ([docs/issues/U50-A5-A6-issue-big-volume-or-lettered-year.md](../../../../docs/issues/U50-A5-A6-issue-big-volume-or-lettered-year.md)).

<a id="fn-f-a7"></a>
**f-a7** — Live-probed 2026-09-25 (Fields, the archive's issue summary), OJS, two runs: on "Archives" the cover of an issue with no alternate text carried `alt=""` while its page read "View Vol. 1 No. 2 (2025)"; an issue with "K3 cover alt" typed read that on both. `issue_summary.tpl` defaults the alt to `''`, where `issue_toc.tpl` defaults it to `issue.viewIssueIdentification` (note w).

<a id="fn-f-a8"></a>
**f-a8** — Live-probed 2026-09-25 (Rule 1), OJS: "Future Issues" read 2025 Vol. 3; then 2026 Vol. 1 No. 1, No. 10, No. 2; then 2027. `ORDERBY_UNPUBLISHED_ISSUES` sorts year, volume, number (note g); `schemas/issue.json` types `number` as a string.
Issue report: [pkp-e2e#414](https://github.com/pkp/e2e/issues/414) ([docs/issues/U50-A8-future-issues-number-as-text.md](../../../../docs/issues/U50-A8-future-issues-number-as-text.md)).

<a id="fn-f-a10"></a>
**f-a10** — Rule 10b (A9, A10, A20 retired). `gridRow.tpl` gives a heading row its `category` class by `is_a($row, 'GridCategoryRow')` and `grid.tpl` a category grid its `tbody` per section the same way; here the short names are class aliases, so both tests hold, a heading drags its whole section and an article stays in its own. Section and article drags on this version: td27.

<a id="fn-f-a11"></a>
**f-a11** — Live-probed 2026-09-25 (td9), OJS: on a journal whose interface is English and French and whose forms are English only, a galley in French answered the notice "An issue galley locale is required." and was not listed; on a journal where French is also a form language the same galley saved as "PDF | French". `IssueGalleyForm` checks `galleyLocale` against `getSupportedFormLocales()` while the list offers `getSupportedLocaleNames()` (note p). Live-probed 2026-12-31 on this version (Rules 14a, 15; A11; K5, two runs or more): the same refusal, and of every "Save" on a galley in a language since turned off for forms; French turned off as an interface language and left on for forms, "Edit" on a French galley showed "English" as the one choice, and "Save" with the "Galley Label" alone changed stored it as English, the issue's page no longer reading "(French (Canada))" after its label.
Issue report: [pkp-e2e#411](https://github.com/pkp/e2e/issues/411) ([docs/issues/U50-A11-issue-galley-interface-language-refused.md](../../../../docs/issues/U50-A11-issue-galley-interface-language-refused.md)).

<a id="fn-f-a12"></a>
**f-a12** — Walked 2026-10-02 on `stable-3_5_0` by the issue report, PKP's default test dataset, OJS: after "Delete" of an issue holding a published article, the workflow's header read "Production", with "Preview", "Activity Log" and "Library", the publication "Status: Unscheduled", the article's page "404 Not Found"; History had gained only "Submission metadata updated". `deleteIssue()` sets the status through `Repo::publication()->edit()`, not `unpublish()` (note t), so no unpublication is logged (note se). The impact is this version's: with the workflow's status right, only the missing line is left.
Issue report: [pkp-e2e#408](https://github.com/pkp/e2e/issues/408) ([docs/issues/U50-A12-delete-issue-articles-still-published.md](../../../../docs/issues/U50-A12-delete-issue-articles-still-published.md)).

<a id="fn-f-a13"></a>
**f-a13** — Live-probed 2026-09-25 (td13; Rule 25a), OJS, three journals, before any saved order: "Back Issues" 2025, 2026, 2024 (2025 current) against "Archives" 2024, 2026, 2025; "Back Issues" 2023, 2022, 2021 against 2021, 2022, 2023; after an unpublish, 2020, 2026, 2025 against 2026, 2020, 2025. Mechanism: note u, the archive orders by the saved order alone. Walked 2026-10-02 by the issue report, three walks on PKP's default test dataset (PostgreSQL; `main` and `stable-3_5_0`): a "Save" with nothing changed on an issue's "Issue Data" moved that issue to the end of the archive. Driven 2026-12-08 (A13), OJS `main` (`baf7bfcec1`), PostgreSQL, two runs, four scratch journals of four or five published issues, two under the Default theme and two under Eidos, no order saved: two "Issue Data" saves (each rewriting the issue's row and moving its place in the table) left the archive's order as it was, at six reads after each save, and the archive's query run six times in the database returned that order each time. The order matched the issues' IDs on one journal and neither their IDs nor their places in the table on another. What decides the order PostgreSQL returns was not established.
Issue report: [pkp-e2e#412](https://github.com/pkp/e2e/issues/412) ([docs/issues/U50-A13-archive-issues-no-set-order.md](../../../../docs/issues/U50-A13-archive-issues-no-set-order.md)). Walked 2026-12-21 (issue report refresh, kept walk `shared/playwright/checks/issues/archive-issues-no-set-order/paging.js`), OJS `main`, PKP's default test dataset on PostgreSQL, no order saved, nine published issues, "Items per page" at 2: "Vol. 1 No. 2 (2014)" on pages 1 and 2, "Vol. 3 No. 1 (2016)" on no page; with the report's fix tried, each issue once, in "Back Issues" order.

<a id="fn-f-a15"></a>
**f-a15** — Live-probed 2026-09-25 (td16; Settings bullet 1), OJS, two journals: on a journal set to not publish online, "Publish Issue" arrived with the box ticked; "OK" published the issue, queued no job, and after the queue ran no email had arrived and no notification was recorded. `publishIssue()` skips both when `publishingMode == PUBLISHING_MODE_NONE` (note f); `assignPublicIdentifiersForm.tpl` shows the box ticked whatever the mode.

<a id="fn-f-a16"></a>
**f-a16** — Test run 2026-09-25 (Fields, after the "Issue Data" table; scenario 2), OJS: with An issue about tides. typed only in "Description" on a published issue's "Issue Data", pressing "Table of Contents" raised no browser question and the selected tab read "Table of Contents". A follow-up probe the same day on a scratch journal tried three ways (the tab pressed at once, 1.5 s after typing, after first clicking into "Volume"): no question in any, the tab moved each time. A typed "URL Path" raised the question in the same run, as a typed "Volume" had in note i's probe. Driven 2026-12-08, two runs: with text typed only in "Description", the window's "Close" closed it with no question, and the reopened "Issue Data" showed the box empty and no description stored. Mechanism not read. Live-probed 2026-12-31 on this version (K1, two runs), on "Future Issues" and "Back Issues": another tab, "Close", a press beside the window and a reload each asked nothing; with "Volume" changed as well, the question came.
Issue report: [pkp-e2e#375](https://github.com/pkp/e2e/issues/375) ([docs/issues/U09-A19-static-page-content-change-lost-on-close.md](../../../../docs/issues/U09-A19-static-page-content-change-lost-on-close.md)).

<a id="fn-f-a17"></a>
**f-a17** — Walked on `stable-3_5_0` by the issue report (2026-12-21; Rules 9a, 23a), PKP's default test dataset: the newer version of submission 1 given "Vol. 2 No. 1 (2015)" with "Change Issue", scheduled, and published with that issue: "Vol. 1 No. 2 (2014)" went on listing the article under the newer title; its link opened `article/view/mwandenga` with the breadcrumb "Home / Archives / Vol. 2 No. 1 (2015) / Articles" and "Issue Vol. 2 No. 1 (2015)", while the first version's page named "Vol. 1 No. 2 (2014)". Probe 2026-12-28 on `stable-3_5_0`, two runs on scratch journals ([Web feeds](U18-web-feeds.md), its note q5; `lines/stable-3_5_0/shared/playwright/checks/U18-stable-3_5_0/K2/k2.js`): the same with a version moved to another published issue and published there; and an article published in Vol. 1 No. 1 alone joined the feeds and the page of the current issue, Vol. 1 No. 2, under its published title as soon as its unpublished second version was given that issue; that version published, both issues' pages listed the article under its title. Code: the issue's page, the tab and "Items" start from `APP\submission\Collector::filterByIssueIds()`, which keeps a submission when any of its publications carries the issue's id, whatever that publication's status, and then test the submission's status only (notes g, m, w); the title, section and link are the current publication's. The current-issue feed applies the same filter. Live-probed 2026-12-31 on this version (K2, two runs): both ways round again (td24, td26). "Unpublish" on the newer version: the first issue listed the article under its own title, the second went on listing it under that title ("Items" 2 and 3). The place number: the second issue put in order "Second review", "Moving second"; "Order" and "Done" in the first with nothing dragged; the second's tab and page then read "Moving second", "Second review". "Done" writes `seq` on the current publication alone (note m), the one both issues list; the two articles then share a number, so their order among themselves is A22's. "Open Access" on such an article: `set-access-status` answered 200 with `"status":false` and the box stayed unticked, while the article beside it could be ticked.
Issue report: [pkp-e2e#410](https://github.com/pkp/e2e/issues/410) ([docs/issues/U50-A17-A18-issue-lists-version-published-outside-it.md](../../../../docs/issues/U50-A17-A18-issue-lists-version-published-outside-it.md)).

<a id="fn-f-a18"></a>
**f-a18** — Walked on `stable-3_5_0` by the issue report (2026-12-21; Rule 12a), on the article of f-a17: "Remove" showed Rule 12's window and question, and "OK" answered with success (`remove-article` 200, `{"status":true}`) and closed the window. The row stayed on the tab, "Items" still read 2, the issue's page still listed the article and the workflow read "Status: Published". The first version was unpublished instead: its page answered "404 Not Found" and the article's page no longer linked to it under "Versions". Mechanism: note n. The other cases and the way round on this version: td26.
Issue report: [pkp-e2e#410](https://github.com/pkp/e2e/issues/410) ([docs/issues/U50-A17-A18-issue-lists-version-published-outside-it.md](../../../../docs/issues/U50-A17-A18-issue-lists-version-published-outside-it.md)).

<a id="fn-f-a19"></a>
**f-a19** — Walked 2026-10-02 (Rule 6; A19), OJS `main`, PKP's default test dataset on PostgreSQL, where "Vol. 2 No. 1 (2015)" carries a Date Published on the same day as "Vol. 1 No. 2 (2014)", a few minutes later, while walking the steps of the A13 issue report: with both published and "Vol. 3 No. 1 (2016)" the current issue, "Save" with nothing changed on the 2015 issue's "Issue Data" moved it below the 2014 issue on "Back Issues". `IssueForm::execute()` stores the form's `datePublished`, a date without a time (the date picker's `Y-m-d`, note l), in place of the stored date and time; `IssueGridHandler::publishIssue()` fills an empty date with `Core::getCurrentDate()`, date and time; "Back Issues" sorts by `date_published` after the current issue (note u). Live-probed 2026-12-31 on this version (Rule 6; A19; K4, two runs): four issues published on one day, "Save" with nothing changed on the third: 4, 2, 1, 3; saving the current one left it first.
Issue report: [pkp-e2e#996](https://github.com/pkp/e2e/issues/996) ([docs/issues/U50-A19-issue-data-save-drops-publish-time.md](../../../../docs/issues/U50-A19-issue-data-save-drops-publish-time.md)).

<a id="fn-f-a21"></a>
**f-a21** — Live-probed 2026-10-08 (Rules 10a, 23; A21), the drive of td18, both runs, OJS `main` on PostgreSQL. The journal's section order was Articles, Reviews, Essays (stored places 0, 1, 2). Then Settings › Journal › "Sections" was reordered on screen to Reviews, Essays, Articles ("Done" there 200) and every issue's tab and page were read again; the two agreed at every read. "Vol. 1 No. 1 (2026)" (places stored for it: Articles 0, Essays 1, Reviews 2, every section having changed position over two "Done"s) and "Vol. 2 No. 1 (2027)" (Essays 0, Articles 1, Reviews 2) read as before. "Vol. 1 No. 2 (2026)" and "Vol. 1 No. 3 (2026)" ("Done" pressed with no section moved, nothing stored) and "Vol. 1 No. 6 (2026)" (never ordered) read Reviews, Essays, Articles, the journal's new order. "Vol. 1 No. 4 (2026)", saved by the journal's Editor as Articles, Essays, Reviews (stored: Essays 1, Reviews 2; nothing for "Articles", which had stayed first), read Essays, Reviews, Articles in one run and Essays, Articles, Reviews in the other: "Articles" now took the journal's place 2, the same number as the stored place of "Reviews". Code read 2026-10-08: `OrderCategoryGridItemsFeature::saveSequence()` calls `setDataElementSequence()` (note m) only for a section whose new place number differs from the one `getDataElementSequence()` returns (the issue's stored place, or the journal's when none is stored), and `section/DAO::getByIssueId()` orders by `COALESCE(custom_section_orders.seq, sections.seq)` (note w) with no tie-breaker. On a journal whose own stored places have a gap (a scratch journal seeded with three sections stores 0, 2, 3 until its "Sections" list is reordered on screen), "Order" and "Done" with nothing dragged stored places for the second and third sections of "Vol. 1 No. 7 (2026)". The issue report walked it on `stable-3_5_0` too. Live-probed 2026-12-31 on this version (Rule 10a; A21; K3, two runs a part): an issue saved Articles, Essays, Reviews read Essays, Articles, Reviews after the journal became Reviews, Essays, Articles, on the tab and the page; one whose three sections had all moved kept its order, and ordering the first again brought its order back. The example of the entry: the journal's four sections put in order on screen first, so its places have no gap; after an article alone was dragged and "Done" pressed, a place was stored for "Notes" (1) and none for "Articles"; after the journal's reordering the issue read "Notes", "Articles" on the tab and the page, while a twin issue never put in order kept "Articles" first. Code: `saveSequence()` counts new places from the first section's own (`$firstSeqValue + $rowPosition`), so an issue that lacks only the journal's first sections stores nothing (not driven).
Issue report: [pkp-e2e#995](https://github.com/pkp/e2e/issues/995) ([docs/issues/U50-A21-issue-section-order-changes-with-journal.md](../../../../docs/issues/U50-A21-issue-section-order-changes-with-journal.md)).

<a id="fn-f-a22"></a>
**f-a22** — Live-probed 2026-10-08 (Rule 10; A22), the drive of td18, OJS `main` on PostgreSQL; not driven on MySQL. A never-ordered issue's "Articles" section read differently at two reads between which only other issues' orders and the journal's "Sections" list were saved: "Vol. 1 No. 4 (2026)" in one run (second, first, third article as seeded, then first, third, second), "Vol. 1 No. 1 (2026)" in the other (first, second, third, then second, third, first), and "Vol. 1 No. 3 (2026)" in both. The tab and the issue's page agreed at each read. After one "Done" on the issue (with a section dragged, or after a drag that left the list as it stood) every later load of the tab and the page gave the same order. Never-ordered articles share `seq` 0 and `ORDERBY_SEQUENCE` has no tie-breaker (note m); what decides the order among them was not established. The issue report walked it on `stable-3_5_0` too. Live-probed 2026-12-29 (Rule 10; A22), OJS `8d2302c8f6` (lib/pkp `df3295ba5e`) on PostgreSQL, `shared/playwright/checks/U50/I1229/order.js`, five runs, each on a scratch journal of its own, three articles an issue, the issue's page loaded five times at each read (always one order), then the tab once, other work going on in the same database: "Vol. 1", with nothing saved on it, changed after "Done" in "Vol. 2" in two runs (from 1, 2, 3 to 2, 3, 1 on the page with the tab still 1, 2, 3; from 1, 2, 3 to 3, 1, 2 on both) and stayed in three. The page and the tab differed in those same two runs, in the second on "Vol. 3" after a new version was published (2, 3, 1 against 1, 2, 3; then 2, 1, 3 against 3, 1, 2). "Unpublish", then "Publish", of article 2 of "Vol. 3" was followed by another order in four runs of five; as the order also moves without it, that is no proof of cause. The current-issue web feeds show the same looseness ([Web feeds](U18-web-feeds.md), its Rule 5). Live-probed 2026-12-31 on this version (K3, two runs): the tab and the page differed at the first read in both; lists changed after "Done" on another issue in both; "Unpublish", then "Publish", on two articles in each run changed nothing; after an issue's own "Done" every read agreed. In one run of two (K2) the order also changed after "Remove" on an article of another section. How often a publish changes it is open.
Issue report: [pkp-e2e#1313](https://github.com/pkp/e2e/issues/1313) ([docs/issues/pkp-lib-12136-issue-articles-change-order-between-loads.md](../../../../docs/issues/pkp-lib-12136-issue-articles-change-order-between-loads.md)), the team's pkp/pkp-lib#12136.

<a id="fn-f-a23"></a>
**f-a23** — Live-probed 2026-11-13 on the `mysql` line (MySQL 8.0.46, PHP 8.3; OJS `3c99722dc8`) and the `mariadb` line (MariaDB 10.11), each from a reset install: a scratch journal with Vol. 1 (2024), Vol. 2 (2025), Vol. 3 (2026) published and Vol. 4 (2027) not; "Order", Vol. 1 dragged to the top, "Done" (Vol. 1, 3, 2); Vol. 4 published. "Back Issues" and "Archives" both read Vol. 4, 1, 3, 2 (PostgreSQL: 1, 3, 2, 4). The configurations run [43340246182](https://github.com/pkp/e2e/actions/runs/43340246182) reds U50 S5 the same way on PHP 8.2 MySQL, PHP 8.2 MariaDB and PHP 8.3 MySQL. Code: `APP\issue\DAO::resequenceCustomIssueOrders()` (called on every issue insert, update and delete once a custom order exists) renumbers the published issues in `orderBy('o.seq')` over `leftJoin('custom_issue_orders as o', …)`; the issue just published has no row, so its `o.seq` is NULL, which MySQL and MariaDB sort first, PostgreSQL last. In this form since `88aaa6b49f` (pkp/pkp-lib#7129, 2021-07-14); 3.4 the same (code), `ore` too. On this version the MySQL and MariaDB halves of Rule 20 and A23 are read from the code (2026-12-31): the same sort over the same join; no install of this version on either database was driven, and part `order` of `K4/k4.js` on one would settle it. PostgreSQL here: td38. That first fix (rows with no `o.seq` last) was tried on the `mysql` line only. Re-walked 2026-11-17 by the issue report's script `shared/playwright/checks/issues/back-issues-new-issue-on-top-mysql/walk.js` (OJS `925ed49f3b`; MySQL 8.0.46, MariaDB 10.11.19, PostgreSQL 18.6), the same order and publication on a new journal: the same lists. A second group, Vol. 3 the current issue left at the top and Vol. 1 dragged under it, "Done": PostgreSQL then read Vol. 1, 2, 3 at once and Vol. 1, 2, 3, 4 after Vol. 4 was published; MySQL Vol. 3, 1, 2, then Vol. 3, 4, 1, 2. "Done" runs `OrderGridItemsFeature::saveSequence()`, which stores only the places that changed, and before any order is saved `BackIssueGridHandler::getDataElementSequence()` gives the current issue place 0, so a current issue left where it was gets no row. The report's fix (`BackIssueGridHandler::saveSequence()` renumbering after "Done", issues with no place sorted first on every database) showed the saved order on all three databases for both groups.
Issue report: [pkp-e2e#1097](https://github.com/pkp/e2e/issues/1097) ([docs/issues/U50-A23-back-issues-new-issue-on-top-mysql.md](../../../../docs/issues/U50-A23-back-issues-new-issue-on-top-mysql.md)).

<a id="fn-f-a24"></a>
**f-a24** — Live-probed 2026-12-02 (Fields, the issue's page; Rule 28; A24), the drive of td19, both runs. A's Vol. 1 No. 2: text "https://doi.org/10.99999/jpk.v1i2&x", markup `href="https://doi.org/10.99999/jpk.v1i2&amp;amp;x"`, pressed `https://doi.org/10.99999/jpk.v1i2&amp;x`; Q's URN: text `…jpk.v1i3&u`, markup `&amp;amp;u`, pressed `https://nbn-resolving.de/urn:nbn:de:0000-jpk.v1i3&amp;u`; Q's DOI: text `…jpk.v1i3%3cx%22q'`, markup `href="https://doi.org/10.99999/jpk.v1i3%3cx%22q&amp;#039;"`, pressed `https://doi.org/10.99999/jpk.v1i3%3cx%22q&` (the rest, `#039;`, a fragment). The same on the issue's page by its ID and by its URL Path, under "Current", and on the home page's "Current Issue", signed out and as a Reader. Code (ojs `1ecda99591`): `templates/frontend/objects/issue_toc.tpl` assigns `$doiUrl` with `|escape` and prints `href="{$doiUrl|escape}"`; the pub-id plugins' line assigns `$resolvingUrl` the same way. `PKP\doi\Doi::getResolvingUrl()` passes the DOI through `_doiURLEncode()`, which writes `%`, `"`, `#`, space, `<`, `>`, `{` as percent codes (Fields' "%3c", "%22") but leaves `&` and `'` to the double escape. `article_details.tpl` escapes the article's DOI once. The DOI pattern box accepting such characters, and "Publish Issue" storing them: [DOIs](U45-dois.md). Live-probed 2026-12-04, the drive of td20, both runs: the "Just published" email's "DOI:" line, when present, carries the same links: Vol. 1 No. 3 of A `href="https://doi.org/10.99999/jpk.v1i3&amp;amp;x"`, Vol. 1 No. 2 of Q published again `href="https://doi.org/10.99999/jpk.v1i2%3cx%22q&amp;#039;"`; the plain-text part reads "DOI: https://doi.org/10.99999/jpk.v1i3&x ( https://doi.org/10.99999/jpk.v1i3&amp;x )". The email renders the same `issue_toc.tpl` (td20). Read in the code, not driven: a pattern's `%i` puts the issue's "Number", which takes any character (Fields), into the DOI. First seen 2026-12-01 on `stable-3_5_0` (`39e61ecc49`), PKP's dataset with the Default theme.
Issue report: [pkp-e2e#1135](https://github.com/pkp/e2e/issues/1135) ([docs/issues/U50-A24-issue-doi-link-ampersand-opens-other-address.md](../../../../docs/issues/U50-A24-issue-doi-link-ampersand-opens-other-address.md)).

<a id="fn-f-a25"></a>
**f-a25** — Live-probed 2026-12-02 (Rule 28; A25), the drive of td19, both runs: the home page's `.current_issue` part of journals A and Q showed only the "DOI:" line, where the issue's own page (A's Vol. 1 No. 2, Q's Vol. 1 No. 3) showed "URN:" then "DOI:". Code (ojs `1ecda99591`): `issue_toc.tpl` loops over `$pubIdPlugins` for the pub-id lines; `pages/issue/IssueHandler` assigns `pubIdPlugins` (in `current()` and `view()`), while `pages/index/IndexHandler` never does, so the loop on the home page has nothing to show (note z). Live-probed 2026-12-04, the drive of td20, both runs: the "Just published" email's table of contents had no "URN:" line on any of five presses, first publishes and publishes again, while every issue held its URN and its page showed "URN:"; the home page's "Current Issue" again showed "DOI:" alone. Code (ojs `d030dc544a`): `IssueEmailVariable::getIssueToc()`, like `IndexHandler`, never assigns `pubIdPlugins`.
Issue report: [pkp-e2e#1136](https://github.com/pkp/e2e/issues/1136) ([docs/issues/U50-A25-home-current-issue-no-urn-line.md](../../../../docs/issues/U50-A25-home-current-issue-no-urn-line.md)).

<a id="fn-f-a26"></a>
**f-a26** — Live-probed 2026-12-04 (Side effects, the issue email; A26), the drive of td20, both runs: the emails of E1 and E4 (a first publish, the DOI made by the press) held no "DOI:" line; those of E2 (the DOI given with "Assign DOIs" before the first publish), E3 and E5 (published again) held it; after E1 the issue's page and the home page's "Current Issue" showed the DOI, and the database held it. Code (ojs `d030dc544a`): `IssueGridHandler::publishIssue()` calls `Repo::issue()->createDoi($issue)`, which sets only `doiId` on the issue object, and hands that same object to the `IssuePublishedNotifyUsers` jobs; `issue_toc.tpl` prints "DOI:" from `$issue->getData('doiObject')`, unset on that object. A DOI the issue held before the press comes with the issue as loaded, `doiObject` set.

<a id="fn-f-a27"></a>
**f-a27** — `lib/pkp/templates/frontend/components/headerHead.tpl` prints the page title as `{$pageTitleTranslated|strip_tags}` before " | " and the journal's name; `frontend/pages/issue.tpl` passes `pageTitleTranslated=$issueIdentification`, while the heading and breadcrumb print the name escaped. `strip_tags` removes everything from a "<" to the next ">", so a part of the name in angle brackets goes and a "<" followed by a space stays. Live-probed 2026-12-09 (Fields, the issue's page, row "Heading"; Rule 2; A27), OJS `main` `a57f39a5c9`, two runs on scratch journals in English and French, read signed out: the heading and the breadcrumb read `Vol. 1 No. 1 (2025): Tides & <Reefs>`, the tab (and the `<title>` the server sent) `Vol. 1 No. 1 (2025): Tides & | {journal}`, the same under `/fr_CA/` (`… Tides & | {journal's French name}`) and on `issue/current`; `Ebb < Flow` kept whole in the tab; five names without a "<" read in the tab as in the heading, in both languages; the title box saved and read back on "Issue Data" as typed. On this version: td38.

<a id="fn-f-a28"></a>
**f-a28** — `controllers/grid/issues/IssueGridCellProvider.php` (the name's link) and `IssueGridRow.php` (the row's "Edit") pass `htmlspecialchars($issue->getIssueIdentification())` into `editor.issues.editIssue` ("Issue Management: {$issueIdentification}") as the `AjaxModal`'s title, and the window escapes its title again when it draws it, so the name is escaped twice. The `htmlspecialchars()` came with pkp/pkp-lib#9283 (ojs `c3c9799acd`, 2023-09-07, "Correctly escape special characters in issue title", in 3.5.0-0 onward); the window escaping its title as well came later, which commit not traced. The list's link, escaped once, reads as typed. Live-probed 2026-12-09 (Rule 5; Rule 2; A28), OJS `main` `a57f39a5c9`, two runs, as the scratch journal's Journal Manager: from the name on "Future Issues" the window's heading and its accessible label (the dialog's `aria-labelledby` text) read `Issue Management: Vol. 1 No. 1 (2025): Tides &amp; &lt;Reefs&gt;` and `… Ebb &lt; Flow`, the list's link `Tides & <Reefs>` and `Ebb < Flow`; the same from "Back Issues" › the row's arrow › "Edit" after publishing; names without those characters read in the title as in the list. On this version: td38.

<a id="fn-f-a29"></a>
**f-a29** — Rule 10c. Live-probed 2026-12-29, the drive of f-a22's second part, five runs, the same in each (the entry's "One", "Two" and "Three" are articles 1, 2 and 3). "Vol. 4": a new version of article 2 made and left unpublished, article 3 dragged to the top and "Done" (3, 1, 2 in two runs, 3, 2, 1 in three), then the new version published into the same issue: 2, 3, 1 on the tab and the issue's page. Control, "Vol. 5": the same drag and "Done" (3, 1, 2 in four runs, 3, 2, 1 in one), then a new version of article 2 made and published, then article 1 "Unpublish" and "Publish": the saved order at each read, on the tab and the page. In the database "Done" wrote `publications.seq` 1, 2, 3 on the published versions, the waiting version kept 0 and so sorts first, and a version made after "Done" copied its article's number. Code: `TocGridHandler::setDataElementInCategorySequence()` edits `getCurrentPublication()` alone. On this version, the same: td28. The issue report of f-a22 names this as a separate fault its fix leaves; first seen 2026-12-25, its `walk.js` with `MODE=draft`.

<a id="fn-f-a30"></a>
**f-a30** — Seen 2026-12-30 on `stable-3_5_0`, OJS, in the accessibility reads of another feature's drive (`lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K3/k3.js`): on a published issue's "Issue Data" the date box had no accessible name, only its value. Code: `issueForm.tpl` gives the `datePublished` box the label `editor.issues.datePublished.notPublished.description` on an unpublished issue and an empty one on a published issue; "Date Published" above it is the section's title, not tied to the box. Live-probed 2026-12-31 on this version (Fields; A30; K1, two runs), accessible names as Chromium computes them: the published issue's date box none; on an unpublished issue "If left empty, the date will be set automatically when the issue is published."; "Title" none with one form language, "Title" with two; "URL Path" "An optional path to use in the URL instead of the ID."; the cover's text box its help text; "Volume", "Number" and "Year" their labels.

<a id="fn-f-a31"></a>
**f-a31** — Rule 10c. Walked 2026-12-30 on `stable-3_5_0` and on the development line by the issue report, PKP's default test dataset on PostgreSQL (`shared/playwright/checks/issues/article-added-to-ordered-issue-comes-first/walk.js`): "Vol. 1 No. 2 (2014)" put in order with "Order" and "Done"; submission 5 published into it stood first in its section on the tab and the issue's page, and submission 6 after it also above the two in order. Walked on the development line only (`MODE=reach`): an article taken out with "Remove" and published into the issue again came first; a published one with number 2 moved to another section and back kept the number and took its old place again (Rule 10b). Code: a publication's `seq` starts at 0 and `setStatusOnPublish()` never sets it, "Done" numbers from 1 (`TocGridHandler::setDataElementInCategorySequence()`), `removeArticle()` clears the number, and the lists sort by it ascending. On this version: td28. Two articles added one after the other (K3, two runs): in one run the tab and the page both listed the first of them first, in the other the tab the second and the page the first (A22).
Issue report: [pkp-e2e#1347](https://github.com/pkp/e2e/issues/1347) ([docs/issues/pkp-lib-8998-article-added-to-ordered-issue-comes-first.md](../../../../docs/issues/pkp-lib-8998-article-added-to-ordered-issue-comes-first.md)), the team's pkp/pkp-lib#8998.

<a id="fn-f-a32"></a>
**f-a32** — Live-probed 2026-12-31 on this version (Fields, "Date Published"; Rule 6; A32; K1, two runs), OJS. Published issue: "2024-02-31" stayed in the box, was posted as 2024-02-03 and shown so in "Published" and on the page; "31/12/2024" read "31122024" in the box, and the stored date was posted again; "soon" emptied the box, "Save" was refused with "Date Published is required when the issue is published.". Unpublished: "2027-02-31" stored 2027-02-03, "31/12/2027" and "soon" stored no date. Each accepted one with "Your changes have been saved.". Code: `FormHandler.js` gives every `.datepicker` box a hidden `-altField`, the value that is posted; the widget writes it only from what it can read, so the form's own check (note l) sees a well-formed date or none.

<a id="fn-f-a33"></a>
**f-a33** — Live-probed 2026-12-31 on this version (Fields, after the "Issue Data" table and the issue galley window; A33; K1 and K5, two runs each), OJS. "Create Issue" with "Volume", "Number", "Year" and "URL Path" typed and "Title" empty: refused, the boxes as typed, "Close" closed with no question, and the window opened again was empty; after one more change the question came. The galley window after "A file upload is required.": the same. Code: `FormHandler.js` sets `formChangesTracked` to false before it sends the form, and a refusal does not set it back. "Issue Data" uses the same form; its "Close" after a refusal was not driven.

<a id="fn-f-a34"></a>
**f-a34** — Live-probed 2026-12-31 on this version (Fields, the issue's page, "Full Issue"; Rule 28; A34; K5, two runs or more), OJS, accessible names as Chromium computes them: every galley link "Full Issue" on the issue's page, under "Current" and on the home page, "Numéro complet" in French. Code: `issue_toc.tpl` passes `labelledBy="issueTocGalleyLabel"`, the heading's id, and `galley_link.tpl` prints it as each link's `aria-labelledby`, which replaces the link's text. The language in brackets, visible only: `IssueGalley::getGalleyLabel()` adds it when the galley's locale is not the page's; "Texte (French (Canada))" on the English page, "PDF (anglais)" on the French one, the same on the home page.

<a id="fn-f-a35"></a>
**f-a35** — Live-probed 2026-12-31 on this version (Rule 7; A35; K1, two runs), OJS: an SVG uploaded and refused at "Save" with the message quoted; a .gif and a PDF refused at once with "File extension error.", nothing sent. Code: note j, the upload's `mime_types` "jpg,jpeg,png,svg" against the save's `getImageExtension()`, which maps gif.

<a id="fn-f-a36"></a>
**f-a36** — Live-probed 2026-12-31 on this version (Rule 7; A36; K1, two runs), OJS. "Create Issue" with a PNG uploaded, refused for the empty "Title": the form came back with the bare upload area; the title's error corrected, "Save" accepted, no cover stored. An unpublished issue with a cover and the alternate text "A tide pool", refused for a "Volume" of abc, and a published one with "Published cover", refused for an emptied date: no image, "Alternate text" or "Delete" on the form; after the accepted "Save" the cover was stored and its alternate text empty, the issue's page reading "View Vol. 1 No. 4 (2025)" and "Archives" nothing. Code: `IssueForm::readInputData()` does not read the stored cover, and `issueForm.tpl` prints an empty `temporaryFileId` and shows the image and the alternate text only when `coverImage` is set, so the next post carries neither; `execute()` stores the missing alternate text as none.

<a id="fn-f-a37"></a>
**f-a37** — Live-probed 2026-12-31 on this version (Settings bullet 2; A37; K3, two runs), OJS, published on 2026-12-31: "6 Months" stored 2027-07-01, "2 Months" 2027-03-03. Code: `IssueGridHandler::publishIssue()` passes today's day and the month meant to `mktime()`, which carries a day the month lacks into the next.

<a id="fn-f-a38"></a>
**f-a38** — Live-probed 2026-12-31 on this version (Settings bullet 3; A38; K5, two runs), OJS: "Notes" pressed signed out went to `login?source=…/issue/view/{issue}/{galley}`; signed in there, "notes.md" downloaded and the tab stayed at the Login address, its form empty, the header still offering "Register" and "Login". "PDF" the same way landed on the reader.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Issues" page, tabs "Future Issues" / "Back Issues" | side menu › "Issues" (`{journal}/manageIssues`) | ROUTE-041 · AFFM-243 |
| "Future Issues" list, "Create Issue" | "Issues" › "Future Issues" | GRID-072 · AFFM-244 |
| "Back Issues" list and its "Order" | "Issues" › "Back Issues" | GRID-070 · AFFM-262 |
| Row "Edit" and the "Issue Management" window's tabs | a row's arrow › "Edit" | AFFM-245 · AFFW-740 |
| "Issue Data" form, "Save", date, show boxes, cover "Delete" and alternate text | "Issue Management" › "Issue Data"; "Create Issue" | AFFM-246 · AFFW-744 · AFFW-745 · AFFW-746 · AFFW-747 |
| "Table of Contents" tab and list | "Issue Management" › "Table of Contents" | AFFW-743 · GRID-085 |
| Table of contents "Order" | the tab's "Order" | AFFM-247 |
| Article row "Submission" | a TOC row's arrow | AFFM-248 |
| Article row "Remove" | a TOC row's arrow | AFFM-249 |
| "Open Access" per article (subscription issue) | the TOC list's column | AFFM-250 |
| "Issue Galleys" tab, "Create Issue Galley", row "Edit", "Delete", "Order" | "Issue Management" › "Issue Galleys" | GRID-069 · AFFM-251 · AFFM-252 · AFFM-253 · AFFM-254 |
| Issue galley window: "Save", stored-file download link | "Create Issue Galley" / "Edit Issue Galley" | AFFW-749 · AFFW-750 |
| "Access" tab (subscription journals) | "Issue Management" › "Access" | AFFM-256 |
| Row "Preview" / "View" | a row's arrow | AFFM-257 |
| Row "Publish Issue" and its window's email box | "Future Issues" row's arrow | AFFM-258 · AFFW-606 |
| Row "Unpublish Issue" | "Back Issues" row's arrow | AFFM-259 |
| Row "Current Issue" | "Back Issues" row's arrow (not the current issue) | AFFM-260 |
| Row "Delete" | any row's arrow | AFFM-261 |
| Issue page, "Current", "Archives", galley view and download | `{journal}/issue`, `issue/current`, `issue/view/{id}[/{galley}]`, `issue/archive[/{page}]`, `issue/download/{id}/{galley}` | ROUTE-040 · AFFR-042 · AFFR-043 · AFFR-044 · AFFR-045 |
| Journal home "Current Issue" part (the part is U10's) | `{journal}` | AFFR-022 |
| Site home per-journal "Current Issue" link | the site's home page listing journals | AFFR-020 |
| Issues API: list, current, one issue, assignment options (read by the publish panel and the DOI screens, not by this spec's pages) | `api/v1/issues[/current\|/{id}\|/assignmentOptions]` | API-053 |
| Issue email "Issue Published Notify" and its queued job | "Publish Issue" with the box ticked | MAIL-060 · JOB-031 |
| Notification "An issue has been published." | same | NOTIF-055 |
| The issue's stored fields | — | SET-031 |

Handed to other specs: the "Identifiers" tab, the issue galley's "Publisher
ID" and the URN step of "Publish Issue" (AFFM-255, AFFW-741, AFFW-751,
AFFW-605) are [Identifiers](U44-identifiers.md)'s; the "Access" tab's save
(AFFW-742, AFFW-748), "Publishing Mode" (AFFM-096) and the open-access email
(MAIL-061) are *Subscriptions & open access control*'s.

## Reference — code anchors

- OJS pages: `pages/manageIssues/ManageIssuesHandler.php` · `pages/issue/IssueHandler.php` · `pages/index/IndexHandler.php`
- OJS grids and forms: `classes/controllers/grid/issues/IssueGridHandler.php` · `controllers/grid/issues/FutureIssueGridHandler.php` · `BackIssueGridHandler.php` · `IssueGridRow.php` · `IssueGridCellProvider.php` · `form/IssueForm.php` · `form/IssueAccessForm.php` · `form/IssueGalleyForm.php` · `controllers/grid/toc/TocGridHandler.php` · `TocGridRow.php` · `TocGridCellProvider.php` · `TocGridCategoryRow.php` · `controllers/grid/issueGalleys/IssueGalleyGridHandler.php` · `IssueGalleyGridRow.php` · `IssueGalleyGridCellProvider.php` · `classes/controllers/grid/pubIds/form/AssignPublicIdentifiersForm.php` · `js/controllers/grid/issues/FutureIssueGridHandler.js` · `BackIssueGridHandler.js`
- OJS templates: `templates/manageIssues/issues.tpl` · `templates/controllers/grid/issues/issue.tpl` · `issueToc.tpl` · `form/issueForm.tpl` · `form/issueAccessForm.tpl` · `templates/controllers/grid/issueGalleys/form/issueGalleyForm.tpl` · `templates/controllers/grid/pubIds/form/assignPublicIdentifiersForm.tpl` · `templates/frontend/pages/issue.tpl` · `issueArchive.tpl` · `indexJournal.tpl` · `indexSite.tpl` · `templates/frontend/objects/issue_toc.tpl` · `issue_summary.tpl` · `galley_link.tpl` · `templates/frontend/components/breadcrumbs_issue.tpl`
- OJS classes: `classes/issue/Issue.php` · `Repository.php` · `Collector.php` · `DAO.php` · `IssueAction.php` · `IssueGalleyDAO.php` · `IssueFileDAO.php` · `classes/section/DAO.php::getByIssueId()` · `classes/submission/Repository.php::getInSections()` · `classes/publication/Repository.php` (`publish()`, `unpublish()`, `setStatusOnPublish()`) · `classes/security/authorization/OjsIssueRequiredPolicy.php` · `OjsJournalMustPublishPolicy.php` · `classes/components/forms/context/AccessForm.php` · `schemas/issue.json`
- OJS email and notification: `classes/mail/mailables/IssuePublishedNotify.php` · `classes/mail/variables/IssueEmailVariable.php` (`getIssueToc()`) · `jobs/notifications/IssuePublishedNotifyUsers.php` · `classes/notification/NotificationManager.php` · `classes/notification/Notification.php` (`NOTIFICATION_TYPE_PUBLISHED_ISSUE`)
- OJS API: `api/v1/issues/IssueController.php`
- OJS plugins: `plugins/generic/pdfJsViewer/PdfJsViewerPlugin.php::issueCallback()` · `templates/display.tpl`
- lib/pkp: `classes/notification/NotificationSubscriptionSettingsDAO.php::getSubscribedUserIds()` · `classes/core/PKPPageRouter.php::handleAuthorizationFailure()` · `classes/controllers/grid/feature/OrderGridItemsFeature.php` · `OrderCategoryGridItemsFeature.php` · `classes/publication/Repository.php` (`publish()`, `unpublish()`)
- Locale: OJS `locale/en/editor.po` `editor.issues.*`, `grid.action.addIssue`, `grid.action.addIssueGalley`, `grid.action.removeArticle`, `editor.article.remove*`, `editor.navigation.*`; `locale/en/locale.po` `issue.*`, `current.*`, `archive.*`, `journal.currentIssue`, `journal.viewAllIssues`, `notification.type.issuePublished`; `locale/en/emails.po` `emails.issuePublishNotify.*`; lib/pkp `common.confirmDelete`, `publication.urlPath*`, `validator.alpha_dash_period`
