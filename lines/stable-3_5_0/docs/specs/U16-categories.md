---
name: categories
status: verified
---

# Categories

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Categories let a journal offer its published work by topic, beside and
across its sections. A Journal Manager builds the journal's categories on
Settings › Journal › "Categories": top-level categories and, under each,
sub-categories, one level deep, each with a name, a path that becomes its
address, and optionally a description, a picture, an order for its page
and editors assigned automatically to new submissions made in it. Editors
place each version of an article in any number of categories on the
version's "Issue" page (a preprint server's "Preprint entry" page, a
press's "Catalog Entry" page); an author may pick categories while
submitting when the journal asks for them. Readers browse by category:
every category has a public page listing the published articles placed in
it, reached from the "Browse" block of the sidebar, from an article's own
page and, on a preprint server, from the home page's row of top-level
categories. Unlike a section, a category is optional and many-to-many: an
article sits in exactly one section (a press's book in one series or
none) and in as many categories as its editors choose, none at all
included. <sup>a</sup> <sup>td5</sup>

## Actors & permissions

"Whoever opens the Settings pages" below is the rule
[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)
sets: a manager-level role with "Permit changes to Settings", and the Site
Administrator on a journal. Every other role (Section Editor, the
assistant roles, Author, Reviewer, Reader) is refused the Settings pages
with the access-denied page. Readers need no account.
<sup>b</sup> <sup>td21</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Build the categories** (Settings › Journal › "Categories": "Add Category", "Order", a top-level category's name, a row's "Edit" and "Remove"; Rules 1–7) | • whoever opens the Settings pages; nobody else <sup>b</sup> <sup>td21</sup> |
| **Place a version in categories** (the "Categories" boxes of the "Issue" page {OJS}, "Preprint entry" {OPS} or "Catalog Entry" {OMP}; Rule 16) | • whoever the workflow shows that page to and who may edit the version: [Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#publication-tabs) (Rule 10 there) and [Publication metadata](U40-publication-metadata.md#edit-gate) <sup>f</sup> <sup>td21</sup> |
| **Pick categories while submitting** (the wizard's "For the Editors" step, "For Readers" on a preprint server) | • whoever is submitting, an Author or a Journal Manager or Section Editor with a submission of their own, while the journal's "Categories" setting is "Yes" (Settings bullet 1) and it has categories ([Submission wizard](U21-submission-wizard.md#steps)) <sup>f</sup> <sup>td4</sup> |
| **Be assigned automatically to a new submission** (Rule 18) | • each user ticked under the category's "Editorial Assignments", when a submission arrives carrying that category<br>• on a preprint server: nobody; the window offers no one to tick ⚠ [OPS1](#ops1) <sup>k</sup> <sup>td13</sup> |
| **Browse by category** (the category pages, the "Browse" block; Rules 8–15) | • any visitor, signed in or not; on a journal that requires visitors to sign in, a signed-out visitor gets the Login page ([Journal identity & about pages](U07-journal-identity-and-about-pages.md), Rule 22) <sup>g</sup> <sup>td21</sup> |
| **Choose what the press's "Browse" block lists** {OMP} (Settings › Website › "Plugins", "Browse Block" › "Settings"; Rule 15) | • whoever opens the Settings pages <sup>h</sup> <sup>td21</sup> |

## Fields & validation

**The "Categories" tab** (Settings › Journal › "Categories"; on a press
Settings › Press, on a preprint server Settings › Server). A list headed
"Categories" with "Order" and "Add Category" at its top right; its one
column has the heading "Name" for a screen reader only. Each top-level
category stands with its sub-categories right under it, always showing;
one without sub-categories shows "No Items" there. A top-level category's
name is a link that opens its window; a sub-category's name is plain text.
An arrow at the left of a row, a link a screen reader hears as "Settings",
opens and closes a strip of links under it (Rule 3). A journal with no
category shows "No Items" in the list, and "Order" shows only once the
list holds two categories, sub-categories counted. <sup>c</sup> <sup>td1</sup>

**The category window** ("Add Category" from the button; "Edit Category"
from a top-level category's name or a sub-category's "Edit"). It opens
over the page with the heading "Category Details", the fields below, the
line "Required fields are marked with an asterisk: *" and the buttons
"Cancel" and "OK". With a second form language, the box for that language
("French") shows under "Name" and under "Description" while the field's
own box has the focus; the other fields have one box.
<sup>d</sup> <sup>td9</sup>

What the window does with an "OK" it cannot save:
<sup>d</sup> <sup>td9</sup>

- "Name" or "Path" empty: "This field is required." under the box.
  Nothing is sent, and the rest of the window stays as it was.
  <sup>td9</sup>
- "Path" with a character it does not accept, or already taken: the
  window stays open with the reason under "Path", in place of the line
  "The category's URL will be: …", and in a notice. The rest of the
  window should stay as the manager left it. Instead every box under
  "Editorial Assignments" is unticked and the chosen or saved picture is
  no longer shown. A second "OK" with a good path then saves a new
  category without those editors and that picture, and takes a saved
  category's editors away. A saved category's picture is gone from the
  window only: the category still has it after the save. <sup>td9</sup>
- A file named as a picture but holding none: the row "Cover Image" below.
  <sup>td20</sup>

"Cancel" shuts the window and drops the changes without a question. The
window's "Close" control, with a field changed, makes the browser ask "The
data on this form has changed. Do you wish to continue without saving?":
"OK" there closes the window and drops the change, "Cancel" keeps it open.
It should ask whichever field was changed. Instead, with only
"Description" changed or only a picture chosen, the window closes at once
and the change is lost. Right after an "OK" refused for the path, "Close"
asks nothing and the typed values are lost; after a further change it asks
again. Escape does what "Close" does. Leaving the page with a changed
window open brings the browser's own question.
<sup>d</sup> <sup>td9</sup>

The fields, top to bottom: <sup>d</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Name" | yes, in the primary language | Plain text, per language. What the tab, the category's page, the "Browse" block and the pickers show. Two categories may share a name. A screen reader should hear the box's label; instead it hears "English", the gray text in the box, and after a refusal "This field is required." <sup>d</sup> <sup>td9</sup> |
| "Parent Category" | always has a value | A list: "None", preselected on a new category, then the journal's other top-level categories. With a parent chosen, the category is a sub-category of it. Grayed out for a category that has sub-categories. A screen reader should hear the list's label; instead it hears a list with no name. What it changes: Rule 1 <sup>j</sup> <sup>td9</sup> <sup>td19</sup> |
| "Path" | yes | Typing stops at 32 characters. Under it: "The category's URL will be: {address}", the journal's address followed by "catalog/category/path" ("preprints/category/path" on a preprint server): the last word stays "path" whatever the box holds, also in "Edit Category" for a saved category ⚠ [A21](#a21). Letters, digits, "-", "_", "." and "/" are accepted; anything else is refused with "The category path must consist of only letters and numbers." ⚠ [A9](#a9). Spaces before and after the path are dropped at "OK". A path another category of the journal already has is refused with "The category path already exists. Please enter a unique path." Whether a path differing from another only in letter case counts as taken depends on the site's database (Rule 5a). A path containing "/" is saved, and every link prints it ("sci%2Fphys"), but following one opens the page of the category whose path is the part before the "/" ("Slashed", path "sci/phys", opens "Science"), or the not-found page of Rule 13 when there is none ⚠ [A8](#a8). What the path does: Rule 5 <sup>d</sup> <sup>td2</sup> <sup>td17</sup> |
| "Description" | no | Formatted text per language, in the older editor, with buttons to copy and paste, for bold, italic and underlined text, for a link and its removal, for the source code, the full screen and a picture, and "Insert Tag", which offers none ("No tags are available."). Shown on the category's page (Rule 12) <sup>d</sup> <sup>td9</sup> |
| "Order of articles" ("Order of monographs" on a press, "Order of preprints" on a preprint server) | always has a value | A list under "Choose how to order articles in this category." ("…books…", "…preprints…"): "Title (A-Z)", which a new category starts on, "Title (Z-A)", "Publication date (oldest first)" and "Publication date (newest first)"; a press adds "Series position (lowest first)" and "Series position (highest first)". What it changes: Rule 10 <sup>d</sup> <sup>td8</sup> |
| "Cover Image" | no | The older upload box ("Drag and drop a file here to begin upload", "Upload File"), which shows the file's name and "Change File" once a file is in. "Upload File" cannot be reached with the keyboard ⚠ [A35](#a35). The box takes .jpg, .jpeg and .png files; any other, a .gif included, is refused in the box with "File extension error.". A refused file does not take the place of a picture chosen before it: "OK" still saves that picture ⚠ [A34](#a34). A saved picture shows under the box as a small copy, "Current Image" to a screen reader, with the link "Delete": Rule 12b. A text file named ".png" uploads; "OK" should then say that it is no picture. Instead the window stays open with no message and the upload box empty, nothing is saved, and the ticks under "Editorial Assignments" and a saved picture are gone from the window, as after a refused path; a second "OK" on a new category saves it without a picture. The application's newer picture boxes ("Logo", "Favicon", an announcement's "Image") take such a file with a broken preview ⚠ [A17](#a17). A PNG whose data is damaged, and a WebP picture named ".png", upload like a sound picture, and "OK" then never ends ⚠ [A24](#a24). A JPEG cut off halfway is saved and shown, and so is a JPEG, PNG or GIF picture under another type's name (a PNG named "cat.jpg"). Shown on the category's page (Rule 12) <sup>d</sup> <sup>td20</sup> |
| "Editorial Assignments" | no | Under "Select the editorial users who should be assigned automatically to all new submissions to this category.", one box per user and role, reading "Assign {name} as {role}", for each role that works on the Submission stage at the manager, Section Editor or assistant level: on a new journal Journal editor, Section editor, Guest editor and Funding coordinator; on a new press Press editor, Series editor and Funding coordinator. On a new journal the Journal Manager, Production Editor and Copyeditor roles are not among them. A role joins once it is given the Submission stage on Settings › Users & Roles › "Roles", and leaves once it loses it; a manager-level role joins once its window there is saved, changed or not. A ticked user whose account is disabled has no box here, and "OK" then removes their tick ⚠ [A32](#a32). What a tick does: Rule 18. With none of the offered roles held by anyone, the heading and sentence show with no box under them; a preprint server is always in that state, whatever its roles ([OPS1](#ops1)) <sup>k</sup> <sup>td3</sup> |

**The questions before removing.** "Remove" on a top-level category opens
a window headed "Delete" with "Are you sure you wish to delete this item?
This action cannot be undone."; on a sub-category, one headed "Confirm"
with "Are you sure you wish to remove this category?". Both have "OK" and
"Cancel". What they do: Rule 7. <sup>e</sup> <sup>td6</sup>

<a id="category-picker"></a>
**The category picker.** One field, labelled "Categories", serves every
screen that puts an article in categories or narrows a list by them. Each
screen offers it only while the journal has at least one category. Up to a
number of categories it is a list of tick boxes, one per category; above
it, a typing box that suggests categories. How it behaves: Rule 16.
<sup>f</sup> <sup>td4</sup>

| Where | Tick boxes | Typing box |
|-------|------------|------------|
| The "Issue" {OJS}, "Preprint entry" {OPS} and "Catalog Entry" {OMP} page of a version | always | never <sup>td4</sup> |
| The wizard's "For the Editors" step, "For Readers" on a preprint server ([Submission wizard](U21-submission-wizard.md#steps)), under "Select only the categories that are appropriate for your submission." | up to 10 categories | 11 or more <sup>td4</sup> |
| The submission lists' "Filters" window ([Submissions dashboard (editorial)](U23-submissions-dashboard.md)) | up to 7 categories | 8 or more <sup>td4</sup> |

A sub-category reads after its parent, "Applied Science > Engineering".
On a preprint server's "Preprint entry" page it should read so too.
Instead it reads its own name alone there, so two sub-categories of one
name cannot be told apart. The wizard's "Review" step lists "Categories"
with the chosen names, or "None selected". <sup>f</sup> <sup>td4</sup>

**A category's page** (the visitor's side). Top to bottom: <sup>g</sup>

| Part | Shows | Rules |
|------|-------|-------|
| Breadcrumb | "Home", then the parent category when there is one, then the category's name | Rule 11 <sup>g</sup> <sup>td10</sup> |
| Heading | the category's name | — <sup>g</sup> <sup>td10</sup> |
| Count | "{n} Items" ("{n} Titles" on a press): the published items listed below, over all pages; one item reads "1 Items" ("1 Titles") | Rule 8 <sup>g</sup> <sup>td7</sup> |
| Picture and description | the category's "Cover Image", as a small copy, and its "Description", each only when set | Rule 12 <sup>g</sup> <sup>td11</sup> |
| "Subcategories" | a list of links, one per sub-category; absent when there is none | Rule 2 <sup>g</sup> <sup>td10</sup> |
| "All Items" ("All Books" on a press) | a heading. On a press it is drawn; on a journal and a preprint server it is drawn in a window narrower than 768 pixels, as on a phone, and in a wider one only a screen reader hears it. Under it the published items placed in the category, each shown as its summary, then the links to other pages | Rules 8–10 <sup>g</sup> <sup>td7</sup> |

Read in Arabic, Hebrew or Persian in a window 768 pixels wide or wider, a
journal's or a preprint server's page scrolls sideways far past its
content ⚠ [A29](#a29). <sup>td22</sup>

**The "Browse" block** (the sidebar; Rules 14, 15). Headed "Browse", with
the line "Categories" and the journal's categories as links under it. A
press's block may also carry "New Releases" and a "Series" list. On a
journal and a preprint server "Browse" is a heading for a screen reader
too; on a press it is drawn like one but read as plain text, so the block
cannot be reached by heading ⚠ [OMP3](#omp3). <sup>h</sup> <sup>td12</sup>

## Rules & state

**The categories**

1. **Top-level categories and sub-categories.** "Add Category" makes a
   top-level category while "Parent Category" reads "None", and a
   sub-category of the category chosen there otherwise. Categories go two
   levels deep: only top-level categories are offered as a parent, and
   one that has sub-categories cannot be given one. A sub-category, and a
   top-level category without sub-categories, can be moved at any time:
   "Edit Category", another "Parent Category" or "None", "OK". Its
   articles stay in it. The moved category does not go last in its new
   place: it can land first among the sub-categories there, or in the
   middle of the top level, and "Order" sets where it stands (Rule 2a).
   <sup>j</sup> <sup>td19</sup>
2. **Order.** Every list of categories follows the manager's order: each
   top-level category followed by its own sub-categories, in the tab, the
   "Browse" block, the pickers and an article's page; a category page's
   "Subcategories" and a preprint server's home row follow it too. A new
   category goes last, a new sub-category last under its parent; the
   earlier ones may change places as it is added (Rule 2b). A
   category with no name in the reader's language shows its name in the
   journal's primary language, in the same place.
   <sup>i</sup> <sup>td5</sup>
   - 2a. **Changing the order.** "Order" makes the rows movable with the
     mouse: a top-level category moves with its sub-categories, and a
     sub-category moves among those of its own parent. Meanwhile the
     tab's other links do nothing, and "Done" and "Cancel ordering" stand
     under the list. "Done" keeps the new order, with no message; "Cancel
     ordering" puts the rows back, but the tab's "No Items" lines are gone
     until the page is loaded again ⚠ [A33](#a33). Leaving the page before
     "Done" drops the new order without a question; going to another of
     the page's tabs and back keeps it. <sup>i</sup> <sup>td5</sup>
   - 2b. **After "Add Category".** The order the categories stand in
     should last. But adding a category numbers all the journal's
     categories afresh without regard to it. The order can then be lost,
     whether it was set with "Order" or is the order they were added in,
     on the tab and for readers, until the manager sets it again. Saving a
     category in "Edit Category" leaves the order of the others alone.
     <sup>i</sup> <sup>td5</sup>
3. **The tab's rows.** Pressing a row's arrow shows its links under the
   row; pressed again, it hides them. A sub-category's are "Edit" and
   "Remove"; a top-level category without sub-categories has "Remove"
   alone, its name being the way to its window; a top-level category with
   sub-categories has no arrow and so no "Remove" (Rule 7).
   <sup>c</sup> <sup>td1</sup>
   - 3a. **The keyboard and the screen reader.** A category's name, the
     arrows, the links under them, "Order" and "Add Category" all answer to
     the keyboard; moving a row in "Order" takes a mouse. In "Order" each
     row also adds a stop for the Tab key that has no name and does
     nothing. A screen reader should hear which category an arrow belongs to and whether it is
     open. Instead it hears the same "Settings" at every row.
     <sup>c</sup> <sup>td1</sup>
4. **Saving a category.** "OK" in the window stores the category, closes
   the window and refreshes the tab, with no message. A refused save keeps
   the window open, as Fields describes. <sup>d</sup> <sup>td9</sup>
5. **The path is the address.** A category's page lives at the journal's
   address followed by "catalog/category/" and the path
   ("preprints/category/" on a preprint server). A path is unique within
   the journal; another journal may use the same one. Changing the path
   moves the page: the old address then answers the not-found page of
   Rule 13 (on MySQL and MariaDB not when only the letter case changed,
   Rule 5a), and every link the site prints follows the new path.
   <sup>g</sup> <sup>td2</sup>
   - 5a. **Letter case.** Whether letter case tells two paths apart
     depends on the database the site runs on. The test installs run on
     PostgreSQL. <sup>d</sup> <sup>td17</sup>
     - **On a PostgreSQL site** a path is matched letter for letter.
       "ARTS" beside "arts" saves, and each address opens its own
       category. An address that matches a path only when letter case is
       ignored ("category/Arts" while the paths are "arts" and "ARTS")
       answers the not-found page of Rule 13. A path changed only in
       letter case ("science" to "SCIENCE") moves the page like any other
       change.
     - **On a MySQL or MariaDB site** letter case is ignored. "ARTS"
       beside "arts" is refused as taken (Fields, "Path"). A category's
       address opens it in any capitals: "category/ARTS", "category/Arts"
       and "category/aRtS" all open the category whose path is "arts". A
       path changed only in letter case ("science" to "SCIENCE") saves,
       and the old address still opens the category. <sup>td24</sup>
6. **Editing.** "Edit Category" opens filled with the saved values, its
   editors ticked. Everything the window holds can change, the parent
   included (Rule 1). <sup>d</sup> <sup>td9</sup>
7. **Removing.** "Remove", then "OK", deletes the category and takes it
   off every article placed in it; the articles themselves stay as they
   are. No message follows, the row leaves the tab, and the category's
   address answers the not-found page of Rule 13. "Cancel" deletes
   nothing. The tab offers no "Remove" for a category that has
   sub-categories until each of them is removed or moved (Rule 1). A tab
   left open since before the first one was added should not remove the
   category either. Instead it still offers "Remove", and "OK" there
   deletes the category and leaves its sub-category as a top-level one.
   <sup>e</sup> <sup>td6</sup>

**The category's page**

8. **What the page lists.** The page lists every published article whose
   current version is placed in this category itself; an article placed
   only in one of its sub-categories is not listed on it ⚠ [A3](#a3). A
   scheduled article {OJS} and a submission still in the workflow are
   never listed. <sup>l</sup> <sup>td14</sup>
   - 8a. **Joining and leaving.** A published article joins the page and
     its count at once, and an unpublished one ("Unpublish"; "Unpost" on a
     preprint server) leaves them at once; neither waits for the site's
     background jobs. A category changed on a published version, saved,
     moves the article at once too. <sup>l</sup> <sup>td14</sup>
   - 8b. **An article with several versions.** Only the version readers
     see counts, the article's own page and the category pages naming the
     same categories. A new version still unpublished changes nothing.
     <sup>l</sup> <sup>td18</sup>
   - 8c. **Publishing or unpublishing a version.** Once a new version is
     published ("Publish"; "Post" on a preprint server), the article is
     listed on the new version's categories alone. Unpublishing an earlier
     version changes no category page. Unpublishing the current version
     while an earlier one stays published lists the article on the earlier
     version's categories ([Publish, schedule & versions](U49-publish-schedule-and-versions.md)).
     <sup>l</sup> <sup>td18</sup>
9. **Paging, and the empty page.** The list shows as many articles as the
   journal's "Items per page" and then pages: under the list, "Previous",
   "{start}-{end} of {total}" and "Next", as
   [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)
   (Rule 24) describes, the first page without "Previous" and the last
   without "Next". A list that fits one page shows none of the three. A
   later page's address is the category's followed by its number
   ("…/category/physics/2"). A category with no published article reads
   "0 Items" and "Nothing has been published in this category yet." ("0
   Titles" and "No titles have been published yet." on a press).
   <sup>g</sup> <sup>td7</sup>
   - 9a. **A page number past the last one.** A page the category does
     not have, opened by typing its address (a one-page category's
     address followed by "/2"), should answer the not-found page of Rule
     13. Instead the category's page opens with its real count and, in
     place of the list, the empty category's sentence: "1 Items" over
     "Nothing has been published in this category yet." ("1 Titles", "All
     Books" and "No titles have been published yet." on a press), with no
     link back to a page that lists anything ⚠ [A23](#a23).
     <sup>g</sup> <sup>td16</sup>
10. **The order of the list.** The category's "Order of articles" sets
    the order of this page: by title in the language the page is read in,
    by publication date, or on a press by the position in the series.
    Positions are compared as text, so 10 comes before 2. On a PostgreSQL
    site, the test installs' database, a book with no position comes last
    at "Series position (lowest first)" and first at "Series position
    (highest first)". A press lists the books featured in this category
    first ([Catalog management](U70-catalog-management.md)); a book
    featured only elsewhere keeps its place. Articles published on the same day
    stand in no fixed order under a date order, so a category of several
    pages can show one twice and leave another out
    ([Import & export](U63-import-export.md#a24)).
    <sup>i</sup> <sup>td8</sup>
11. **The breadcrumb.** "Home" links to the journal's home page and a
    sub-category's parent to the parent's page; the category's own name is
    not a link. <sup>g</sup> <sup>td10</sup>
12. **The picture and the description.** With a "Cover Image" set, the
    page shows a small copy of it, never enlarged: at most 100 × 100
    pixels on a journal and a preprint server, at most the press's cover
    sizes on a press (Settings bullet 6). The theme draws it in a narrow
    column beside the description. The picture is not a link: the
    full-size picture has an address, but nothing on the page leads to it
    ⚠ [A6](#a6). The window asks for no description of the picture, and a
    screen reader hears "null" for it on a journal and a preprint server,
    the category's name on a press ⚠ [A7](#a7).
    <sup>g</sup> <sup>td11</sup>
    - 12a. **A category with no picture.** The address of the small copy
      or of the full-size picture (the footnote gives both), typed for a
      category with no "Cover Image", should answer the not-found page of
      Rule 13. Instead, on a journal and a preprint server where some
      category has had a picture, the browser, depending on which one it
      is, shows a blank window or stays on the page it was on; otherwise,
      and on a press, the address answers an empty page ⚠ [A22](#a22). <sup>g</sup> <sup>td15</sup>
    - 12b. **Changing and deleting the picture.** A new "Cover Image" and
      "OK" replace the picture. The window's "Delete", under the saved
      picture, asks "Are you sure you wish to delete this item? This
      action cannot be undone."; "OK" there deletes the picture at once,
      also when the window itself is then cancelled.
      <sup>d</sup> <sup>td11</sup>
13. **An unknown path.** A category address whose path no category of the
    journal has answers a bare page reading "404 Not Found", with no
    header and no links, as an unknown article's or preprint's address
    does. Letter case counts on PostgreSQL only: there "category/Arts" for
    a category with the path "arts" answers this page, while on MySQL and
    MariaDB it opens that category (Rule 5a). <sup>g</sup> <sup>td17</sup>

**The "Browse" block**

14. **On a journal and a preprint server.** Placed in the sidebar
    (Settings bullet 7), the block lists every category of the journal in
    the manager's order, each sub-category indented under its parent
    (Rule 2). Each name links to its category's page. On a category's page
    the block marks that category's link: grayed, with a grey bar at its
    left. With no category at all, the block still shows "Browse" and the
    line "Categories", with nothing under it ⚠ [A10](#a10).
    <sup>h</sup> <sup>td12</sup>
15. **On a press** {OMP}. While its "Settings" keep "Categories" ticked
    (Settings bullet 8), the block lists every category of the press the
    same way and marks the current one alike. With no category the line
    "Categories" is left out. The block's "New Releases" link and "Series"
    list belong to *Catalog browse*. <sup>h</sup> <sup>td12</sup>

**Placing an article in categories**

16. **The picker.** As tick boxes, each category is ticked and unticked on
    its own, in the order of Rule 2; ticking a sub-category does not tick
    its parent. <sup>f</sup> <sup>td4</sup>
    - 16a. **The typing box.** It is an empty box until something is
      chosen; a screen reader hears "Selected:" with the chosen
      categories, or "None". Typing offers the categories whose
      line, the parent's name included, contains the typed letters, in any
      case: "sci" offers "Applied Science" and "Applied Science >
      Engineering". Choosing one adds a chip that reads the same line,
      with a button ("Remove {line}") that removes it again; a category
      already chosen is not offered twice. <sup>f</sup> <sup>td4</sup>
    - 16b. **Saving the choice.** On the "Issue", "Preprint entry" and
      "Catalog Entry" pages the choice is stored only by the page's own
      "Save", and it belongs to the version shown. Moving to another page
      of the version, or reloading, with the choice changed and not saved
      asks nothing and, on return, the boxes show the version's saved
      categories again. A new version starts with the categories of the
      one before it. Someone who sees the page but may not edit the
      version can still tick the boxes; only "Save" is grayed out.
      <sup>f</sup> <sup>td23</sup> <sup>td21</sup>
    - 16c. **An unscheduled article** {OJS}. The "Issue" page's "Save"
      asks for no issue: with none chosen, the categories are saved.
      <sup>f</sup> <sup>td23</sup>
    - 16d. **Letters typed and left.** In the typing box, letters typed
      without choosing a suggestion should choose nothing. Instead
      pressing Tab, anything beside the box, the wizard's "Continue" or
      the "Filters" window's "Apply Filters" adds the first suggested
      category by itself: "sci" adds "Applied Science" ⚠ [A30](#a30).
      Escape, or deleting the letters first, adds nothing, and so do
      letters that match no category. <sup>f</sup> <sup>td4</sup>
17. **What placing an article does.** From the page's "Save" on, the
    submission lists' "Categories" filter finds the submission
    ([Submissions dashboard (editorial)](U23-submissions-dashboard.md)).
    The filter finds only submissions placed in the chosen category
    itself: one placed in "Engineering" is found under "Engineering", not
    under its parent "Applied Science". Once the version is published, the
    article is listed on each of its categories' pages (Rule 8) and its
    own page names the categories, a preprint's page a sub-category after
    its parent ("Applied Science > Engineering";
    [Article landing page & reading](U13-article-landing-page-and-reading.md)).
    <sup>f</sup> <sup>td23</sup>
    - 17a. **Which version the filter reads.** Once an article is
      published, the filter goes by the version readers see: categories
      saved on a new version count from its publication on, and until then
      the article is found under the published version's.
      <sup>f</sup> <sup>td18</sup>
    - 17b. **On the reviewer's list** {OJS OMP}. The "Categories" filter
      changes nothing there: its chip shows and every row stays
      ([Reviewer's review](U28-reviewers-review.md)).
      <sup>f</sup> <sup>td4</sup>
18. **"Editorial Assignments".** When a submission arrives carrying a
    category, every user ticked under that category's "Editorial
    Assignments" is assigned to it in the ticked role, alongside the
    editors of its section; a user whose account is disabled at that
    moment is left out. A sub-category brings its own editors only, not
    its parent's. The assignment itself, its email and its limits are
    [Submission wizard](U21-submission-wizard.md)'s (Side effects there)
    and [Stage participants](U35-stage-participants.md)'s.
    <sup>k</sup> <sup>td13</sup>
    - 18a. **On every journal and press** {OJS OMP}. The ticked users
      stand among the submission's participants and find it under
      "Assigned to me". A ticked Journal editor, Section editor or Guest
      editor (Press editor, Series editor) gets the email "You have been
      assigned as an editor on a submission to {journal}", one email even
      when ticked under the section too; a ticked Funding coordinator is
      assigned with no email. With anyone assigned so, a Funding
      coordinator alone included ⚠ [A31](#a31), the managers get no "needs
      an editor" email. <sup>k</sup> <sup>td13</sup>
    - 18b. **Only on arrival.** Only the categories the author picked in
      the wizard count: a category an editor adds later, on the version's
      page, assigns nobody, and changing the ticks changes nothing for
      submissions already received ⚠ [A14](#a14).
      <sup>k</sup> <sup>td13</sup>

## Side effects

- Saving, ordering or removing a category sends no email and raises no
  notification, and no message on screen confirms it (Rules 2a, 4, 7).
  <sup>d</sup> <sup>e</sup> <sup>td6</sup>
- Removing a category takes it off every article at once: off the
  articles' pages and the submission lists' filter (Rule 7).
  <sup>e</sup> <sup>td6</sup>
- A submission arriving with a category assigns that category's
  "Editorial Assignments" editors and emails them ([Submission wizard](U21-submission-wizard.md),
  Side effects; Rule 18a). <sup>k</sup> <sup>td13</sup>
- An article's place on a category page follows its current version at
  once, with no background job (Rules 8a, 8c).
  <sup>l</sup> <sup>td14</sup>

## Settings that modify behavior

1. **"Categories"** (Settings › Workflow › Submission › "Metadata", under
   "Should the submitting author be asked to select a category when they
   make a new submission?"; "No, do not show authors this field."). "Yes,
   add a categories field to the submission wizard.": the wizard's "For
   the Editors" step ("For Readers" on a preprint server) offers the
   picker while the journal has a category
   ([Submission wizard](U21-submission-wizard.md)), and the categories the
   author picks bring their editors (Rule 18). When it is set back to "No"
   while a draft holds a category, the field is gone from the step and from
   "Review", and the category is still submitted with the draft.
   <sup>m</sup> <sup>td4</sup>
2. **"Editorial Assignments"** {OJS OMP} (a category's window; nothing
   ticked). A ticked user: Rule 18. <sup>k</sup> <sup>td13</sup>
3. **"Order of articles"** (a category's window; "Title (A-Z)"). Another
   choice: Rule 10. <sup>i</sup> <sup>td8</sup>
4. **"Description"** and **"Cover Image"** (a category's window; empty).
   Set: Rule 12. <sup>d</sup> <sup>td11</sup>
5. **"Items per page"** (Settings › Website › "Setup" › "Lists"; 25).
   Another number: Rule 9. "Page links" beside it does nothing here.
   <sup>m</sup> <sup>td7</sup>
6. **"Cover Image Max Width"**, **"Cover Image Max Height"** {OMP}
   (Settings › Website › "Appearance" › "Advanced"; 106 and 100). They
   size the small copy made when a category is given a picture (a new
   "Cover Image" and "OK"), which the press's category page shows (Rule
   12); a category saved again without a new picture keeps the small copy
   it had. <sup>m</sup> <sup>td11</sup>
7. **"Browse Block"** (Settings › Website › "Plugins"; disabled on a new
   journal and preprint server, enabled on a new press) and its box in
   "Sidebar" (Settings › Website › "Appearance" › "Setup"; unticked). On
   a journal and a preprint server "Sidebar" offers the box only once
   the plugin is enabled and the page loaded again. Enabled and ticked:
   Rules 14, 15; placement itself is
   [Appearance & theming](U10-appearance-and-theming.md)'s (Rules 23–25).
   <sup>m</sup> <sup>td12</sup>
8. **The press's "Browse Block" "Settings"** {OMP} (the Plugins list's
   "Settings" for "Browse Block", a window with the group "Browse
   Possibilities" and the boxes "New releases", "Categories" and
   "Series"; all three ticked). "Categories" unticked: the block lists no
   categories and leaves out the line "Categories" (Rule 15); the other
   two boxes: *Catalog browse*. With all three unticked, the placed block
   still shows "Browse" with nothing under it ⚠ [OMP4](#omp4). The
   window's "Close", with a box changed, asks the question of the category
   window (Fields); its "Cancel" asks nothing and drops the change.
   <sup>h</sup> <sup>td12</sup>

## Cross-feature interactions

- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)**:
  who opens the Settings pages, and so the "Categories" tab.
- **[Appearance & theming](U10-appearance-and-theming.md)**: "Items per
  page" (its Rule 29), where the "Browse" block stands in the sidebar (its
  Rules 23–25), and a press's cover sizes.
- **[Article landing page & reading](U13-article-landing-page-and-reading.md)**:
  the "Categories" links on an article's and a preprint's page, and the
  article summary each category page lists (its Rule 22).
- **[Submission wizard](U21-submission-wizard.md)**: the picker of the "For
  the Editors" step ("For Readers" on a preprint server) and the automatic
  assignment on arrival;
  **[Stage participants](U35-stage-participants.md)**: the email an
  automatic assignment sends.
- **[Submissions dashboard (editorial)](U23-submissions-dashboard.md)**,
  **[My submissions](U22-my-submissions.md)**,
  **[Reviewer's review](U28-reviewers-review.md)**: the "Categories"
  filter of their "Filters" windows, which uses this spec's picker.
- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#publication-tabs)**,
  **[Publication metadata](U40-publication-metadata.md#edit-gate)**,
  **[Publish, schedule & versions](U49-publish-schedule-and-versions.md)**:
  who sees and may save the "Issue" and "Preprint entry" pages, and what
  else they hold; *Catalog management*: the press's "Catalog Entry" page.
- **[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)**:
  the press's "Category" menu item type, which offers the top-level
  categories, the breadcrumb frame and the links between a list's pages.
- [Catalog browse](U68-catalog-browse.md): a press's featured books on its
  category pages, which list no "New Releases", and the "Browse" block's
  "New Releases" and "Series".
- [Sections](U17-sections.md): a preprint server's top-level category links
  on its home page and "Archives" page.
- [Monograph landing page](U69-monograph-landing-page.md): the category links on a book's
  page.

## Canonical scenarios

Every scenario runs on a scratch journal, press or preprint server with
throwaway accounts; scenario 5 also reads the seeded press. The accounts,
their passwords and the tooling recipe are in the footnote. <sup>s</sup>

1. **Build the category tree**

   Given: Journal Manager, on a scratch journal with no category, English
   and French as its form languages, an Editor named Eve Editor (on a
   journal or press) and a scratch article in Production, and a visitor,
   signed out, in a second browser.

   - **A journal with no category**: open Settings › Journal ›
     "Categories" (Settings › Press on a press, Settings › Server on a
     preprint server): a list headed "Categories", with "Add Category" at
     its top right and no "Order", reads "No Items". Open the article's
     workflow, then side menu "Publication" › "Issue" ("Catalog Entry" on
     a press; "Preprint" › "Preprint entry" on a preprint server): the
     page has no "Categories" field (Fields, the tab and the picker).
   - **The window's fields**: back on the tab, press "Add Category": a
     window headed "Category Details" opens over the page, with the
     buttons "Cancel" and "OK". "Parent Category" reads "None". Under
     "Path" stands the line "The category's URL will be:" with an address
     ending in "catalog/category/path" ("preprints/category/path" on a
     preprint server). "Order of articles" ("Order of monographs" on a
     press, "Order of preprints" on a preprint server) is set to "Title
     (A-Z)". "Editorial Assignments" reads "Select the editorial users who
     should be assigned automatically to all new submissions to this
     category." over one box, "Assign Eve Editor as Journal editor" ("…as
     Press editor" on a press), unticked; on a preprint server what
     stands under the sentence is left unjudged [OPS1](#ops1) (Fields).
   - **"OK" with nothing typed**: tick "Assign Eve Editor as Journal
     editor" ("…as Press editor"; not on a preprint server) and press
     "OK": "This field is required." shows under "Name" and under "Path",
     the window stays open, and Eve Editor's box is still ticked (Fields,
     the category window; Rule 4).
   - **A top-level category, in two languages**: click into "Name": a box
     for "French" shows under it. Type "Science" in "Name", "Sciences" in
     the French box and "science" in "Path" and press "OK": the window
     closes with no message, and the tab lists "Science" with "No Items"
     under it (Fields, the category window; Rule 4).
   - **Refused paths**: press "Add Category", type "Arts" in "Name" and
     "science" in "Path", tick nothing and choose no picture, since a
     refusal loses both (Fields, the category window), and press "OK":
     the save is refused with "The category path already exists. Please
     enter a unique path." under "Path", and the window stays open with
     "Arts" in "Name". Change "Path" to "my arts" and press "OK": it is
     refused too, with a message under "Path" whose wording is left
     unjudged [A9](#a9) (Fields, "Path"; Rule 4).
   - **Spaces around a path**: in the same window change "Path" to "arts"
     with one space before it and one after it and press "OK": the tab
     lists "Arts" last, and "Order" now stands beside "Add Category".
     Press the name "Arts": "Path" holds "arts" without the spaces. Press
     "Cancel" (Fields, the tab and "Path"; Rules 2, 4, 6).
   - **A path in capitals**: add "Crafts" with the path "ARTS" the same
     way: on a PostgreSQL site, the test installs' database, it saves,
     beside "Arts" with its path "arts" (Fields, "Path"; Rule 5a).
   - **The same path on MySQL or MariaDB**: on a MySQL or MariaDB site,
     "Crafts" with the path "ARTS" is refused instead, with "The category
     path already exists. Please enter a unique path." under "Path", and
     the window stays open. Change "Path" to "crafts" and press "OK": the
     tab lists "Crafts". The visitor opens the journal's address followed
     by "catalog/category/ARTS" ("preprints/category/ARTS" on a preprint
     server): the page headed "Arts" opens (Fields, the category window
     and "Path"; Rules 4, 5a).
   - **Sub-categories**: press "Add Category", type "Physics" in "Name"
     and "physics" in "Path", choose "Science" in "Parent Category" and
     press "OK": "Physics" stands under "Science", in place of "No Items".
     Add "Chemistry" with the path "chemistry" under "Science" the same
     way: it stands last under "Science" (Rules 1, 2).
   - **"Close", Escape and "Cancel"**: press the name "Crafts", change
     "Name" to "Handicrafts" and press the window's "Close": the browser
     asks "The data on this form has changed. Do you wish to continue
     without saving?". Answer "Cancel": the window stays open with
     "Handicrafts" in "Name". Press Escape: the browser asks the same.
     Answer "OK": the window closes, and the tab still lists "Crafts".
     Press "Crafts" again, change "Name" to "Handicrafts" and press the
     window's "Cancel": nothing asks, the window closes, and the tab still
     lists "Crafts" (Fields, the category window).
   - **"Edit Category"**: press the name "Science": the window holds
     "Science" in "Name", "Sciences" in its French box, "science" in
     "Path" and, on a journal or press, "Assign Eve Editor as Journal
     editor" ("…as Press editor") ticked; "Parent Category" is grayed out.
     Press "Insert Tag" in the "Description" editor: it reads "No tags are
     available." Type "Work in the natural sciences." in "Description"
     (Fields; Rules 1, 6).
   - **The picture**: in the same window choose a .gif file in "Cover
     Image": it is refused with "File extension error.". Choose a
     400 × 400 PNG: the box shows its file name and "Change File". Change
     "Path" to "natural-science" and press "OK": the window closes with no
     message. Press "Science" again: the picture shows as a small copy
     with the link "Delete" under it, and Eve Editor's box is still ticked
     on a journal or press. Press "Cancel" (Fields, "Cover Image"; Rules
     4, 6).
   - **The visitor's page, with its description and picture**: the visitor
     opens the journal's address followed by
     "catalog/category/natural-science" ("preprints/category/" on a preprint
     server): the breadcrumb reads "Home" then "Science", "Home" a link and
     "Science" not; the page is headed "Science"; it shows a small copy of
     the picture, 100 × 100 pixels, and "Work in the natural sciences.";
     "Subcategories" lists "Physics" and "Chemistry", each a link (Fields,
     the category's page; Rules 11, 12).
   - **Nothing listed yet**: the same page reads "0 Items" and "Nothing
     has been published in this category yet." ("0 Titles" and "No titles
     have been published yet." on a press) (Rule 9).
   - **The old address and the address in capitals**: the address ending
     in "category/science" shows a bare page reading "404 Not Found",
     with no header and no links. The address ending in "category/arts"
     opens the page headed "Arts", and, on PostgreSQL, the one ending in
     "category/ARTS" the page headed "Crafts" (Rules 5, 5a, 13; Fields,
     "Path").
   - **A path changed only in letter case, and an address in other
     capitals** (Journal Manager): press the name "Science", change "Path"
     from "natural-science" to "NATURAL-SCIENCE" and press "OK": the
     window closes. The visitor opens the address ending in
     "category/NATURAL-SCIENCE": the page headed "Science" opens. On a
     PostgreSQL site the old address, ending in
     "category/natural-science", and the address ending in "category/Arts"
     each show the bare page reading "404 Not Found"; on a MySQL or
     MariaDB site the one ending in "category/natural-science" opens the
     page headed "Science" and the one ending in "category/Arts" the page
     headed "Arts" (Rules 4, 5, 5a, 13).
   - **Other cover sizes** {OMP} (Press Manager): open Settings › Website
     › "Appearance" › "Advanced": "Cover Image Max Width" reads 106 and
     "Cover Image Max Height" 100. Type 50 in "Cover Image Max Width" and
     40 in "Cover Image Max Height" and press "Save". Open Settings ›
     Press › "Categories" again, press the name "Science" and press "OK"
     without a new picture: the window closes. The visitor reloads the
     address ending in "category/NATURAL-SCIENCE": the page's picture,
     opened at its own address, is still 100 × 100 pixels, the small copy
     it showed before the sizes changed. Press the name "Arts", choose the
     same 400 × 400 PNG in "Cover Image" and press "OK". The visitor opens
     the address ending in "category/arts": the page's picture, opened at
     its own address, is 40 × 40 pixels, a small copy no more than 50 wide
     and 40 high (Settings bullet 6; Rule 12).
   - **The picture deleted** (Journal Manager): press the name "Science"
     and, under the picture, "Delete": a question reads "Are you sure you
     wish to delete this item? This action cannot be undone.". Press "OK",
     then the window's "Cancel". The visitor reloads the address ending in
     "category/NATURAL-SCIENCE": the page shows no picture and still reads
     "Work in the natural sciences." (Rule 12b).
   - **Control**: the article's "Issue" page ("Catalog Entry", "Preprint
     entry"), reloaded, now holds "Categories" with one tick box per
     category, none ticked (Fields, the picker; Rule 16). <sup>s</sup>

2. **Remove a category, its sub-categories first**

   Given: Journal Manager, on a scratch journal with the categories
   "Arts" and "History" (path "history"), "History" holding "Modern
   History" ("modern-history") and "Cold War" ("cold-war"), the article
   "Empires" published in "History" and the article "Wall Posters"
   published in "Cold War" and "Arts", and a visitor, signed out, in a
   second browser.

   - **The rows' links**: open Settings › Journal › "Categories": the
     rows "Arts", "Modern History" and "Cold War" each have an arrow at
     their left, and "History", which has sub-categories, has none and no
     "Remove". Press the arrow on "Arts": "Remove" alone shows under the
     row. Press it again: "Remove" is hidden (Rules 3, 7).
   - **"Cancel"**: press the arrow on "Cold War", which shows "Edit" and
     "Remove", then "Remove": a window headed "Confirm" asks "Are you sure
     you wish to remove this category?". Press "Cancel": the tab still
     lists "Cold War" (Fields, the questions before removing; Rules 3, 7).
   - **A sub-category removed**: press "Remove" on "Cold War" again and
     then "OK": no message follows, and the tab no longer lists "Cold
     War". "History" still has no arrow (Rule 7).
   - **The last sub-category, then the category**: remove "Modern
     History" the same way: "History" now has an arrow. Press it, then
     "Remove": a window headed "Delete" asks "Are you sure you wish to
     delete this item? This action cannot be undone.". Press "OK": the tab
     lists "Arts" and no longer "History" (Fields, the questions before
     removing; Rule 7).
   - **The visitor's side**: the visitor opens the article "Empires": it
     still opens and no longer names "History" among its categories;
     "Wall Posters" still opens and names "Arts" alone. The addresses
     ending in "category/history", "category/modern-history" and
     "category/cold-war" each show the bare page reading "404 Not Found"
     (Rules 7, 13; Side effects).
   - **The submission lists' filter**: on the Dashboard's "Active
     submissions", press "Filters": "Categories" holds one tick box,
     "Arts" (Fields, the picker; Side effects).
   - **No email, no notice**: the mail catcher holds no email sent by
     the removals, and the header's Tasks count is what it was before
     (Side effects).
   - **Control**: "Arts", never removed, still opens for the visitor and
     still lists "Wall Posters" (Rule 7). <sup>s</sup>

3. **Place an article in categories**

   Given: a Section Editor assigned to a scratch article in Production, a
   second Section Editor assigned to it without the permission to change
   the publication, and the Journal Manager, on a scratch journal with the
   categories "Arts" and "Applied Science", in this order, "Applied
   Science" holding "Computer Science" and "Engineering"; on a journal,
   also one published issue, the article given none.

   - **The field**: Section Editor: open the article's workflow, then
     side menu "Publication" › "Issue" ("Catalog Entry" on a press;
     "Preprint" › "Preprint entry" on a preprint server): "Categories"
     holds four tick boxes, none ticked: "Arts", "Applied Science",
     "Applied Science > Computer Science" and "Applied Science >
     Engineering", in this order. On a preprint server whether the last
     two name their parent is left unjudged here and below (Fields, the
     picker; Rules 2, 16).
   - **Ticking**: tick "Applied Science > Engineering" and "Arts":
     "Applied Science" stays unticked (Rule 16).
   - **Leaving without saving**: open "Title & Abstract" in the side
     menu, then "Issue" ("Catalog Entry", "Preprint entry") again: nothing
     asks, and no box is ticked (Rule 16b).
   - **Saved**: tick "Applied Science > Engineering" and "Arts" again,
     choose no issue on a journal, and press the page's "Save", then
     reload the page: the two boxes are ticked and the other two are not
     (Rules 16b, 16c).
   - **A saved category unticked, not saved**: untick "Arts", open "Title
     & Abstract" in the side menu, then "Issue" ("Catalog Entry",
     "Preprint entry") again: nothing asks, and "Arts" and "Applied
     Science > Engineering" are both ticked (Rule 16b).
   - **An editor who may not change the version** (second Section Editor):
     open the same page: the same two boxes are ticked and "Save" is
     grayed out. Tick "Applied Science": the box takes the tick, and
     "Save" stays grayed out. Reload the page: "Applied Science" is
     unticked (Rule 16b).
   - **The filter** (Journal Manager): on the Dashboard's "Active
     submissions", press "Filters", tick "Arts" under "Categories" and
     apply the filter (see
     [Submissions dashboard (editorial)](U23-submissions-dashboard.md),
     scenario 5): the article is listed. With "Applied Science >
     Engineering" alone it is listed; with its parent "Applied Science"
     alone it is not (Rule 17).
   - **Control**: the same "Arts" filter, applied before "The field",
     did not list the article (Rule 17). <sup>s</sup>

4. **The author picks categories while submitting**

   Given: Journal Manager and an Author, on a scratch journal with ten
   categories, "Arts", "Applied Science", which holds "Engineering",
   "Botany", "Chemistry", "Economics", "History", "Law", "Music" and
   "Philosophy", and its "Categories" setting as a new journal has it, the
   Author on the "For the Editors" step ("For Readers" on a preprint
   server) of their own draft, with a second draft beside it.

   - **The setting**: Journal Manager: open Settings › Workflow ›
     Submission › "Metadata": "Categories", under "Should the submitting
     author be asked to select a category when they make a new
     submission?", is set to "No, do not show authors this field."
     (Settings bullet 1).
   - **"Yes"**: choose "Yes, add a categories field to the submission
     wizard." and press "Save" (Settings bullet 1).
   - **The Author's step**: the Author reloads the page and, on whichever
     step the wizard opens
     ([Submission wizard](U21-submission-wizard.md#a24), its A24), presses
     "Continue" until "For the Editors" ("For Readers") shows: the step
     now holds "Categories" with the line "Select only the categories that
     are appropriate for your submission." and ten tick boxes, none
     ticked, "Applied Science > Engineering" among them (Fields, the
     picker; Actors row 3).
   - **A category picked**: tick "Arts" and press "Continue" until
     "Review" shows: it lists "Categories" with "Arts" (Fields, the
     picker; Rule 16).
   - **The editor's side**: the Author submits the draft (see
     [Submission wizard](U21-submission-wizard.md), scenario 2). The
     Journal Manager opens the new submission's workflow, then side menu
     "Publication" › "Issue" ("Catalog Entry" on a press; "Preprint" ›
     "Preprint entry" on a preprint server): under "Categories" "Arts"
     alone is ticked (Rule 16).
   - **The typing box in "Filters"** (Journal Manager): on the
     Dashboard's "Active submissions", press "Filters": "Categories" is a
     typing box, not tick boxes. Type "art" in it, choose "Arts" and apply
     the filter: the list holds the new submission (Fields, the picker;
     Rules 16a, 17).
   - **An eleventh category** (Journal Manager): on Settings › Journal ›
     "Categories", press "Add Category", type "Zoology" in "Name" and
     "zoology" in "Path" and press "OK" (Rule 4).
   - **The typing box in the wizard** (Author): open the second draft and
     press "Continue" until "For the Editors" ("For Readers") shows:
     "Categories" is an empty typing box, with no tick boxes. Type "sci":
     it offers "Applied Science" and "Applied Science > Engineering", and
     nothing else. Choose "Applied Science > Engineering": a chip reads
     the same line, with a button "Remove Applied Science > Engineering".
     Type "SCI": it offers "Applied Science" alone. Choose it, so that no
     letters are left in the box [A30](#a30), and press "Remove Applied
     Science" on its chip: the chip "Applied Science > Engineering" alone
     is left (Fields, the picker; Rule 16a).
   - **"Review"**: press "Continue" until "Review" shows: it lists
     "Categories" with "Applied Science > Engineering" (Fields, the
     picker).
   - **"No" again**: Journal Manager: on Settings › Workflow › Submission
     › "Metadata" choose "No, do not show authors this field." and press
     "Save". The Author reloads the second draft and presses "Continue"
     through its steps: neither "For the Editors" ("For Readers") nor
     "Review" shows "Categories". The Author submits it. Journal Manager:
     on the new submission's "Issue" page ("Catalog Entry", "Preprint
     entry") the box of "Engineering" alone is ticked (Settings bullet 1).
   - **Control**: before the first "Save" on Settings, the Author's step
     had no "Categories" field (Settings bullet 1). <sup>s</sup>

5. **A visitor browses by category**

   Given: a visitor, signed out, and the Journal Manager, on a scratch
   journal whose "Items per page" is 2, with the category "Science"
   holding "Astronomy" and "Physics", in this order, the articles "Sun
   Study" and "Moon Study" published in "Science"; "Alpha Result",
   published on 2024-03-02, "Beta Result", on 2024-03-03, and "Gamma
   Result", on 2024-03-01, in "Physics"; and "Draft Theory" placed in
   "Physics" but still in the workflow; on a journal, also "Next Issue
   Theory", placed in "Physics" and scheduled into an issue not yet
   published; on a press, also the seeded press.

   - **A parent's page**: open the journal's address followed by
     "catalog/category/science" ("preprints/category/science" on a
     preprint server): the breadcrumb reads "Home" then "Science",
     "Home" a link to the journal's home page and "Science" not a link;
     the page is headed "Science"; "Subcategories" lists "Astronomy" and
     then "Physics", each a link; the list below shows "Moon Study" and
     then "Sun Study", with no "Previous" and no "Next" under it (Fields,
     the category's page; Rules 2, 8, 9, 10, 11).
   - **A sub-category's page, over two pages**: press "Physics" under
     "Subcategories": the breadcrumb reads "Home", "Science", "Physics",
     "Science" now a link; the page is headed "Physics", reads "3 Items"
     ("3 Titles" on a press) and has no "Subcategories". The list shows
     "Alpha Result" and "Beta Result", then "1-2 of 3" and "Next", with no
     "Previous". Press "Next": the address ends in "/2", and the list
     shows "Gamma Result", then "Previous" and "3-3 of 3", with no "Next".
     Press "Previous": the first page shows again (Fields, the category's
     page; Rules 8, 9, 10, 11).
   - **The heading over the list**: narrow the window to 390 pixels, a
     phone's width: the heading "All Items" shows over the list. Widen it
     to 1280 pixels: the heading is no longer drawn. On a press "All
     Books" shows at both widths (Fields, the category's page).
   - **Back up the breadcrumb**: press "Science" in the breadcrumb:
     "Science"'s page opens again (Rule 11).
   - **An unknown address**: open the journal's address followed by
     "catalog/category/nowhere" ("preprints/category/nowhere"): a bare
     page reads "404 Not Found", with no header and no links (Rule 13).
   - **Another order** (Journal Manager): on Settings › Journal ›
     "Categories", press the arrow on "Physics", then "Edit", choose
     "Title (Z-A)" in "Order of articles" ("Order of monographs", "Order
     of preprints") and press "OK". The visitor opens "Physics"'s page: it
     shows "Gamma Result" and then "Beta Result". With "Publication date
     (oldest first)", chosen the same way, it shows "Gamma Result" and
     then "Alpha Result"; with "Publication date (newest first)", "Beta
     Result" and then "Alpha Result" (Rule 10; Settings bullet 3).
   - **The seeded press's pages** {OMP}: open the seeded press's address
     followed by "catalog/category/applied-science": the page is headed
     "Applied Science", the breadcrumb reads "Home" then "Applied
     Science", a count ending in "Titles" shows, and "Subcategories"
     lists "Computer Science" and "Engineering" (Fields, the category's
     page).
   - **Control**: "Draft Theory", still in the workflow, and, on a
     journal, "Next Issue Theory", scheduled, are listed on none of these
     pages, and "Physics" counts 3 (Rule 8). <sup>s</sup>

6. **An article joins and leaves a category's page**

   Given: Journal Manager and a visitor, signed out, on a scratch journal
   with the categories "Science", "Oceans" and "Rivers"; "Sun Study" and
   "Moon Study" published in "Science"; "Late Study" in Production, placed
   in "Science" and not yet published; and "Star Study" published in
   "Oceans", with a second version, not yet published, placed in "Rivers"
   instead.

   - **Published**: the visitor opens "Science"'s page: it reads "2 Items"
     ("2 Titles" on a press) and lists only "Moon Study" and "Sun Study".
     Journal Manager: open "Late Study"'s workflow and publish it
     ("Schedule For Publication", into the journal's published issue, on a
     journal; "Publish" on a press; "Post" on a preprint server; see
     [Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     scenario 1). The visitor reloads "Science"'s page at once: it reads
     "3 Items" ("3 Titles") and lists "Late Study" too. "Late Study"'s own
     page names "Science" among its categories (Rules 8a, 17; Side
     effects).
   - **Unpublished** (Journal Manager): open "Moon Study"'s workflow and
     unpublish it ("Unpublish"; "Unpost" on a preprint server; see
     [Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     scenario 3). The visitor reloads "Science"'s page at once: it reads
     "2 Items" ("2 Titles") and no longer lists "Moon Study" (Rule 8a).
   - **Moved while published** (Journal Manager): on "Late Study"'s
     "Issue" page ("Catalog Entry", "Preprint entry") untick "Science",
     tick "Oceans" and press "Save". The visitor reloads "Science"'s page
     at once: it no longer lists "Late Study"; "Oceans"'s page lists it
     beside "Star Study" (Rule 8a).
   - **A new version waiting**: the visitor opens "Rivers"'s page: it
     reads "0 Items" ("0 Titles"). "Star Study"'s own page names "Oceans"
     and not "Rivers". Journal Manager: on the Dashboard's "Published"
     list, press "Filters", tick "Oceans" under "Categories" and apply the
     filter: "Star Study" is listed; with "Rivers" alone it is not (Rules
     8b, 17a).
   - **The new version published** (Journal Manager): open "Star Study"'s
     workflow, choose its second version in "All Versions" and publish it
     ("Publish"; "Post" on a preprint server; see
     [Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     scenario 5). The visitor reloads both pages at once: "Rivers" lists
     "Star Study" and "Oceans" no longer does; "Star Study"'s own page
     names "Rivers" and not "Oceans". On the "Published" list the filter
     "Rivers" finds it, and "Oceans" alone does not (Rules 8c, 17a).
   - **The current version unpublished** (Journal Manager): unpublish
     the second version ("Unpublish"; "Unpost"), the first staying
     published. The visitor reloads both pages at once: "Oceans" lists
     "Star Study" again, and "Rivers" does not (Rule 8c).
   - **The earlier version unpublished** (Journal Manager): publish the
     second version again, then choose the first in "All Versions" and
     unpublish it. The visitor reloads both pages at once: "Rivers" lists
     "Star Study", and "Oceans" does not (Rule 8c).
   - **Control**: "Sun Study" stayed listed on "Science"'s page
     throughout, and "Late Study", from its move on, on "Oceans"'s
     (Rule 8). <sup>s</sup>

7. **The "Browse" block on a journal** {OJS OPS}

   Given: Journal Manager, on a scratch journal (preprint server) with
   French among its languages and the categories "Arts" (in French
   "Beaux-arts"), "Zoology" ("Animaux"), "Science" ("Sciences") holding
   "Physics" ("Physique"), then "Topology" and "Mathematics", named in
   English only, in this order, and a visitor, signed out, in a second
   browser.

   - **"Sidebar" before the plugin**: open Settings › Website ›
     "Appearance" › "Setup": "Sidebar" holds no box "Browse Block"
     (Settings bullet 7).
   - **The plugin**: open Settings › Website › "Plugins" › "Installed
     Plugins": "Browse Block" is unticked. Tick it (Settings bullet 7).
   - **Placed**: reload the page and open "Appearance" › "Setup":
     "Sidebar" holds the box "Browse Block", unticked. Tick it and press
     "Save" (Settings bullet 7; see
     [Appearance & theming](U10-appearance-and-theming.md), scenario 4).
   - **The block**: the visitor opens the journal's address followed by
     "catalog/category/arts" ("preprints/category/arts" on a preprint
     server): the sidebar holds a block headed "Browse" with the line
     "Categories" and under it "Arts", "Zoology", "Science", "Physics",
     "Topology" and "Mathematics", in that order, "Physics" indented under
     "Science", each a link; the "Arts" link is grayed, with a grey bar at
     its left (Rules 2, 14).
   - **Another category's link**: press "Physics": its page opens, and
     the block marks the "Physics" link alone (Rule 14).
   - **In French**: open the same address with "fr_CA/" before
     "catalog" ({journal address}/fr_CA/catalog/category/arts; before
     "preprints" on a preprint server): the block lists "Beaux-arts",
     "Animaux", "Sciences", "Physique", "Topology" and "Mathematics", in
     the same places (Rule 2).
   - **Control**: before the "Save", the visitor's "Arts" page had no
     "Browse" block (Settings bullet 7). <sup>s</sup>

8. **The press's "Browse" block** {OMP}

   Given: Press Manager, on a scratch press with the categories "Science",
   holding "Physics", and "Arts", in this order, and a visitor, signed
   out, in a second browser.

   - **Placed**: open Settings › Website › "Appearance" › "Setup":
     "Sidebar" holds the box "Browse Block", unticked. Tick it and press
     "Save" (Settings bullet 7).
   - **The block**: the visitor opens the press's address followed by
     "catalog/category/arts": the sidebar's "Browse" block holds the line
     "Categories" and the links "Science", "Physics" and "Arts", in that
     order, "Physics" indented under "Science"; the "Arts" link is grayed,
     with a grey bar at its left (Rules 2, 15).
   - **Another category's link**: press "Science": its page opens, and
     the block marks the "Science" link (Rule 15).
   - **The window's "Close" and "Cancel"**: open Settings › Website ›
     "Plugins" and press "Settings" on the "Browse Block" row, untick
     "Categories" and press the window's "Close": the browser asks "The
     data on this form has changed. Do you wish to continue without
     saving?". Answer "Cancel": the window stays open. Press "Close"
     again and answer "OK": the window closes. Press "Settings" on the
     "Browse Block" row again, untick "Categories" and press the window's
     own "Cancel": nothing asks, and the window closes. The visitor
     reloads the page: the block still holds the line "Categories" and
     the links "Science", "Physics" and "Arts" (Settings bullet 8).
   - **"Categories" unticked**: open Settings › Website › "Plugins" and
     press "Settings" on the "Browse Block" row: a window holds the group
     "Browse Possibilities" with the boxes "New releases", "Categories"
     and "Series", all three ticked. Untick "Categories" and save the
     window. The visitor reloads the page: the block has no line
     "Categories" and no category link (Settings bullet 8; Rule 15).
   - **Control**: "Arts"'s own page still opens, headed "Arts": only the
     block lost its list (Settings bullet 8). <sup>s</sup>

9. **Order the categories, and give one another parent**

   Given: Journal Manager, on a scratch journal with the categories
   "Arts", "Science", which holds "Physics" and "Chemistry", and
   "History", in this order, the article "Sun Study" published in
   "Physics" and the "Browse" block in the sidebar, and a visitor, signed
   out, in a second browser.

   - **The keyboard**: open Settings › Journal › "Categories". Press Tab
     until the name "Arts" has the focus, then Enter: the window headed
     "Category Details" opens. Press its "Cancel". Press Tab until the
     arrow of "Arts" has the focus, then Enter: "Remove" shows under the
     row (Rule 3a).
   - **"Order"**: press "Order": "Done" and "Cancel ordering" stand under
     the list. Press "Add Category": no window opens (Rule 2a).
   - **"Done"**: drag "History" above "Arts", and "Chemistry" above
     "Physics", and press "Done": no message shows, and the tab lists
     "History", "Arts", "Science", and under it "Chemistry" and then
     "Physics" (Rules 2, 2a; Side effects).
   - **The visitor's side**: the visitor opens the journal's address
     followed by "catalog/category/science" ("preprints/category/science"
     on a preprint server): "Subcategories" lists "Chemistry" and then
     "Physics", and the "Browse" block "History", "Arts", "Science",
     "Chemistry" and "Physics", in that order (Rule 2).
   - **Left before "Done"** (Journal Manager): press "Order", drag "Arts"
     above "History", open the tab "Masthead" and then "Categories" again:
     "Arts" still stands above "History", over "Done" and "Cancel
     ordering". Reload the page: nothing asks, and the tab lists "History"
     above "Arts" (Rule 2a).
   - **"Cancel ordering"**: press "Order", drag "Arts" above "History" and
     press "Cancel ordering": "History" stands above "Arts" again; the
     tab's "No Items" lines are left unjudged [A33](#a33). Reload the
     page (Rule 2a).
   - **Another parent**: press the arrow on "Physics", then "Edit":
     "Parent Category" reads "Science" and offers "None", "History",
     "Arts" and "Science", and no sub-category. Choose "Arts" and press
     "OK": the tab shows "Physics" under "Arts", and "Chemistry" alone
     under "Science". The visitor opens the address ending in
     "category/physics": the breadcrumb reads "Home", "Arts", "Physics",
     and the page still lists "Sun Study" (Fields, "Parent Category";
     Rules 1, 11).
   - **No parent**: open "Physics" with "Edit" again, choose "None" in
     "Parent Category" and press "OK": "Physics" is a top-level category,
     its name now a link; which place it takes among them is left
     unjudged. The visitor reloads the page: the breadcrumb reads "Home",
     "Physics" (Fields, the tab; Rules 1, 11).
   - **A new category**: press "Add Category", type "Zoology" in "Name"
     and "zoology" in "Path" and press "OK": the tab lists "Zoology" last;
     the places of the others are left unjudged (Rules 2, 2b).
   - **Control**: before "Done", the visitor's "Browse" block listed
     "Arts", "Science", "Physics", "Chemistry" and "History", in that
     order (Rule 2). <sup>s</sup>

10. **A category's editors are assigned when a submission arrives** {OJS OMP}

    Given: Journal Manager and an Author, on a scratch journal that lets
    authors pick categories, with "Arts" and "Science", "Science" holding
    "Physics"; the Section Editors Paula Physics, Sam Section and Dan
    Disabled ticked under "Physics" and Una Science under "Science"; Sam
    Section also the editor of the section the Author submits to (a series
    on a press); Dan Disabled's account disabled since; Flo Funding, a
    Funding Coordinator; Cora Copy, a Copyeditor, that role having been
    given the Submission stage on Settings › Users & Roles › "Roles";
    Petra Production, a Production Editor; and two drafts of the Author.

    - **Whom the window offers**: Journal Manager: open Settings › Journal
      › "Categories" and press the name "Arts": under "Editorial
      Assignments" stand, all unticked, "Assign Paula Physics as Section
      editor" ("…as Series editor" on a press), the same for Sam Section
      and Una Science, "Assign Flo Funding as Funding coordinator" and
      "Assign Cora Copy as Copyeditor"; no box names Petra Production or
      the Journal Manager (Fields, "Editorial Assignments").
    - **A user ticked**: tick "Assign Flo Funding as Funding coordinator"
      and press "OK". Press "Arts" again: that box alone is ticked. Press
      "Cancel" (Rules 4, 6).
    - **The submission arrives**: Author: on the first draft's "For the
      Editors" step tick "Arts" and "Science > Physics" under
      "Categories", on a press also choose the series, and submit (see
      [Submission wizard](U21-submission-wizard.md), scenario 2). Journal
      Manager: open the submission's workflow: "Participants" lists Paula
      Physics and Sam Section as Section editor ("Series editor") and Flo
      Funding as Funding coordinator, and neither Una Science, ticked
      under the parent alone, nor Dan Disabled (Rules 18, 18a).
    - **The emails**: the mail catcher holds one email "You have been
      assigned as an editor on a submission to {journal}" for Paula
      Physics and one for Sam Section, who is the section's editor too,
      and none for Flo Funding, Una Science or Dan Disabled (Rule 18a;
      Side effects).
    - **The editor's list**: Paula Physics: sign in and open "Assigned to
      me" on the Dashboard: it lists the submission (Rule 18a).
    - **Control**: Author: submit the second draft the same way, with no
      category ticked. Journal Manager: its "Participants" lists Sam
      Section, and neither Paula Physics nor Flo Funding (Rule 18).
      <sup>s</sup>

11. **Featured books and the series position on a press's category page** {OMP}

    Given: Press Manager, on a scratch press with the category "Oceans"
    and a series, and a visitor, signed out, in a second browser; four
    books published in "Oceans": "Alder Atlas" (position 2 in the
    series), "Birch Book" (position 1), "Cedar Chart" (position 3,
    featured in "Oceans") and "Elm Essay" (in no series, featured in the
    press's catalog alone).

    - **By title**: the visitor opens the press's address followed by
      "catalog/category/oceans": "All Books" lists "Cedar Chart", then
      "Alder Atlas", "Birch Book" and "Elm Essay": the book featured in
      the category first, the one featured elsewhere in its place by title
      (Rule 10).
    - **By series position, lowest first**: Press Manager: on Settings ›
      Press › "Categories" press the name "Oceans", choose "Series
      position (lowest first)" in "Order of monographs" and press "OK".
      The visitor reloads the page: "Cedar Chart", "Birch Book", "Alder
      Atlas" and, on a PostgreSQL site, the test installs' database, "Elm
      Essay" last (Rule 10; Settings bullet 3).
    - **By series position, highest first**: choose "Series position
      (highest first)" the same way. The visitor reloads the page: "Cedar
      Chart", then, on a PostgreSQL site, "Elm Essay", then "Alder Atlas"
      and "Birch Book" (Rule 10; Settings bullet 3).
    - **Control**: Press Manager: press the name "Oceans" again: "Order of
      monographs" is still on "Series position (highest first)" (Rule 6).
      <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - the earlier categories changing places when one is added (Rule 2b): a
    fault rather than a rule to hold in place; scenarios 1 and 9 read the
    new category's place alone
  - {OPS} a sub-category named without its parent on the "Preprint entry"
    page (Fields, the picker): a fault too; scenarios 3 and 4 pass it
  - after a path was refused, the ticks and the picture gone from the
    window, and a second "OK" saving without them (Fields, the category
    window): a fault too; scenario 1 has neither chosen when its path is
    refused
  - "Close" asking nothing after a change to "Description" or a picture
    alone, or right after a refused path (Fields, the category window): a
    fault too; scenario 1 closes the window with "Name" changed
  - "Remove" still offered for a category in a tab left open since before
    its first sub-category was added (Rule 7): a fault too
  - a text file named ".png" as "Cover Image" at "OK" (Fields, "Cover
    Image"): a fault too
  - what a screen reader hears at "Name", at "Parent Category" and at the
    rows' arrows, and the nameless stops for the Tab key in "Order"
    (Fields; Rule 3a): faults too
  - a JPEG cut off halfway, or a picture under another type's name, saved
    and shown (Fields, "Cover Image")
  - the place a category takes under another parent, which is not fixed
    (Rule 1); scenario 9 reads its new parent alone
- **Nothing new to test**:
  - the wizard's field offered to a Journal Manager or a Section Editor
    submitting (Actors row 3): the field scenario 4's Author meets
  - the tab opened by a Site Administrator, an Editor or a Production
    Editor (Actors row 1): the tab scenario 1's Journal Manager works in
  - a category's page opened signed in (Actors row 5): the page scenario
    5's visitor reads
  - a role leaving "Editorial Assignments" once it loses the Submission
    stage, and a manager-level role joining once its window is saved
    (Fields, "Editorial Assignments"): the same list by the same stage as
    scenario 10's Copyeditor and Production Editor
  - a Guest Editor or a Journal editor ticked and assigned (Rule 18a): the
    assignment and email of scenario 10's Section Editors
  - a new picture in place of a saved one (Rule 12b): the upload and save
    of scenario 1
  - the page left with a changed window open (Fields, the category
    window): the browser's question again, as at scenario 1's "Close"
  - two categories with one name, and one path in two journals (Fields,
    "Name"; Rule 5): a save like scenario 1's
  - "Page links" set to another number, which changes nothing here
    (Settings bullet 5)
- **Register carries it**:
  - A3 (an article placed only in a sub-category, missing from the
    parent's page; Rule 8)
  - A6 and A7 (the category's picture that is no link, and what a screen
    reader hears for it; Rule 12; scenario 1 sees the picture alone)
  - A8 (a path containing "/", or made of ".."; Fields, "Path")
  - A9 (the message for a path with a character not accepted; Fields,
    "Path"; scenario 1 passes it)
  - A10 (the "Browse" block on a journal or preprint server with no
    category; Rule 14)
  - A14 (a category added on the version's page after the submission
    arrived, or its ticks changed later; Rule 18b)
  - A17 (a file that is not a picture put in one of the newer picture
    boxes; Fields, "Cover Image")
  - A21 (the "Path" help in "Edit Category" for a saved category;
    Fields, "Path"; scenario 1 reads it in "Add Category")
  - A22 (the picture's address typed for a category with no picture;
    Rule 12a)
  - A23 (a page number typed past a category's last page; Rule 9a)
  - A24 (a damaged PNG, or a WebP picture named ".png", as a category's
    "Cover Image"; Fields, "Cover Image")
  - A29 (a category's page read from right to left; Fields, a category's
    page)
  - A30 (letters typed in the typing box and left there; Rule 16d;
    scenario 4 leaves none)
  - A31 (a Funding Coordinator as the only user assigned; Rule 18a)
  - A32 (a category saved while a ticked user's account is disabled;
    Fields, "Editorial Assignments")
  - A33 (the "No Items" lines after "Cancel ordering"; Rule 2a; scenario 9
    passes it)
  - A34 (a refused file chosen after a good picture; Fields, "Cover
    Image"; scenario 1 chooses the refused file first)
  - A35 ("Upload File" from the keyboard; Fields, "Cover Image")
  - OMP3 (the press's "Browse" for a screen reader; Fields, the "Browse"
    block)
  - OMP4 (the press's "Browse" block with nothing to list, or with
    inactive series only; Settings bullet 8)
  - OPS1 ("Editorial Assignments" on a preprint server, with nothing to
    tick; Fields; scenario 1 passes it)
- **Owned by another feature**:
  - the roles without the Settings pages refused the "Categories" tab
    (Actors row 1; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 2)
  - a Site Administrator without a role on a press or preprint server
    (Actors row 1; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md#a1)*, its A1)
  - {OJS OMP} no "needs an editor" email for the managers when a
    category's editor was assigned (Rule 18a; *[Submission
    wizard](U21-submission-wizard.md)*, scenario 11)
  - {OJS OMP} the "Categories" filter on the reviewer's list, which leaves
    every row (Rule 17b; *[Reviewer's
    review](U28-reviewers-review.md#a1)*, its A1)
  - {OMP} series positions of more than one digit, compared as text (Rule
    10; *[Catalog browse](U68-catalog-browse.md#a6)*, its A6)
  - {OMP} no "New Releases" on a category's page (Cross-feature;
    *[Catalog browse](U68-catalog-browse.md#a7)*, its A7)
  - {OMP} the boxes "New releases" and "Series" of the "Browse Block"
    "Settings" (Settings bullet 8; *Catalog browse*)
  - articles published on one day, shown twice or left out between two
    pages (Rule 10; *[Import & export](U63-import-export.md#a24)*, its
    A24)
  - a signed-out visitor on a journal that requires visitors to sign in,
    sent to the Login page (Actors row 5; *[Article landing page &
    reading](U13-article-landing-page-and-reading.md)*, scenario 5, on an
    article's page)
  - {OPS} a preprint server's home-page row of top-level categories
    (Purpose; *[Sections](U17-sections.md)*, scenario 6)
  - {OPS} a preprint's page naming a sub-category after its parent (Rule
    17; *[Article landing page &
    reading](U13-article-landing-page-and-reading.md)*, scenario 1)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-27), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A6](#a6) | A category's picture is not a link; its full-size version is unreachable from the page | 🐞 | low | issues (claude), 2026-11-10 — re-verified |
| [A7](#a7) | A journal's category page describes the category's picture to a screen reader as "null" | 🐞 | low | issues (claude), 2026-11-10 — re-verified |
| [A8](#a8) | A category path with "/" saves, but the category's links open another category's page or "404 Not Found" | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A9](#a9) | The path message says "only letters and numbers" while "-", "_", "." and "/" are accepted | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A10](#a10) | A journal's "Browse" block with no category shows "Categories" over an empty list | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A17](#a17) | A file that is not a picture, put in an image upload box with "Alternate text", leaves a broken preview | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A22](#a22) | The picture address of a category with no picture shows a blank window instead of "404 Not Found" | 🐞 | low · crash: server | issues (claude), 2026-11-10 — re-verified |
| [A23](#a23) | A category page number typed past the last page opens an empty page instead of "404 Not Found" | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A24](#a24) | A damaged PNG, or a WebP picture named ".png", as a category's "Cover Image" leaves the window stuck with no message, and an existing category loses its picture | 🐞 | medium · crash: server | — |
| [A29](#a29) | A category's page, the Search page and the site's home page read in Arabic, Hebrew or Persian scroll sideways into empty page | 🐞 | minor | — |
| [A30](#a30) | Letters typed in the "Categories" typing box and left there choose the first suggested category | 🐞 | user-visible | — |
| [A31](#a31) | A new submission whose only automatic assignment is a Funding Coordinator is announced to nobody | 🐞 | user-visible | — |
| [A33](#a33) | "Cancel ordering" takes the "No Items" lines off the "Categories" tab until the page is reloaded | 🐞 | minor | — |
| [A34](#a34) | A category's picture chosen before a refused file is saved, though the window shows none | 🐞 | minor | — |
| [A35](#a35) | "Upload File" in the category window cannot be reached with the keyboard | 🐞 | user-visible | — |
| [OMP3](#omp3) | A press's "Browse" block title is not a heading, so screen-reader users cannot reach it by heading | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OMP4](#omp4) | A press's "Browse" block with nothing to list still shows as an empty box | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [OPS1](#ops1) | A preprint server's category offers no moderator to assign automatically, only an empty "Editorial Assignments" | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | A category's page leaves out the articles of its sub-categories | ❓ | minor | — |
| [A14](#a14) | A category added after a submission arrives brings no editors | ❓ | minor | — |
| [A21](#a21) | The "Path" help ends in the word "path", never in a saved category's own path | ❓ | minor | — |
| [A32](#a32) | Saving a category while a ticked user's account is disabled removes that user's tick, with no message | ❓ | minor | — |

### All apps

<a id="a3"></a>
**A3 — Sub-categories' articles stay off the parent's page** · ❓ · minor.
The page of "Applied Science" lists only the articles placed in "Applied
Science" itself; an article placed in its sub-category "Engineering" is
listed on "Engineering"'s page alone, so a parent whose articles all sit
in sub-categories reads "0 Items" and "Nothing has been published in this
category yet." ("0 Titles" and "No titles have been published yet." on a
press).
Question: should a category's page also list its sub-categories' articles? Lean: no, the page's own "Subcategories" links lead there.
Basis: probe, 2026-12-27. <sup>f-a3</sup>

<a id="a6"></a>
**A6 — The category picture is not a link** · 🐞 · low.
The picture on a category's page is meant to open its full-size version;
it is not a link, and nothing on the page leads to the full-size picture,
which answers only at its typed address.
Since: 2018 · Basis: probe, 2026-11-10; its age, code. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — The category picture is described as "null"** · 🐞 · low.
A screen reader should hear what a category's picture shows, or nothing
when nobody described it. Instead it hears "null" on a journal's and a
preprint server's category page, and the category's name, which it has
just read, on a press's. The category window has no box for a
description, so the manager cannot put it right.
Basis: probe, 2026-11-10. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — A category path with "/" saves, but the category's links open another category's page or "404 Not Found"** · 🐞 · medium.
A manager adds a category with a path holding "/" ("applied-science/u16c4")
and presses "OK". The category is saved, but every link to it opens a
different page: the page of the category whose path is the part before the
"/" ("Applied Science"), or a bare "404 Not Found" when no category has
that path. The category's own page cannot be reached.
Readers who press the category in a list of sub-categories, on a book,
article or preprint page, or in a press's navigation menu, land on the
wrong category, and nobody is told. A press's series path with "/"
breaks its links too.

A path that begins with "/" always answers "404 Not Found". With a number
after the "/" ("sci/2") the link opens that page of the other category's
list, an empty one when the category has no such page. A path of ".."
saves too, and its address opens "404 Not Found" on a journal, "Catalog"
on a press and "Archives" on a preprint server.
Basis: probe, 2026-10-02 and 2026-12-27. <sup>f-a8</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OJS, OMP, OPS) widens the reach: a path of ".." saves and its address opens "404 Not Found" (OJS), "Catalog" (OMP) or "Archives" (OPS), a path that begins with "/" answers "404 Not Found", and "sci/2" opens page 2 of the category "sci"; the report's Summary speaks of a "/" between two parts only, and a fix that only bars "/" leaves ".."; its Cause (the path pattern, `PKPCatalogHandler::category()`) is not touched (2026-12-27)

<a id="a9"></a>
**A9 — The path message understates what a path may hold** · 🐞 · low.
A refused path reads "The category path must consist of only letters and
numbers.", yet "-", "_", "." and "/" are accepted, and accented letters
such as "é" are refused; a manager who trusts the message avoids the
hyphens most readable addresses use. A press's series path is refused for
the same pattern with "The series path must consist of only letters and
numbers." ([Sections](U17-sections.md#omp2), its OMP2).
Basis: probe, 2026-10-02. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — A journal's "Browse" block with no category shows "Categories" over an empty list** · 🐞 · low.
When a journal or preprint server has no category and its manager
places the "Browse" block in the sidebar, the block still shows its
heading and the line "Categories", with no link under it. On a press
the line is left out.
Visitors see a heading and a label that lead nowhere; the manager can
take the block out of the sidebar until there is a category.
Basis: probe, 2026-10-02. <sup>f-a10</sup>

<a id="a14"></a>
**A14 — A category added after arrival brings no editors** · ❓ · minor.
Only the categories on the submission when it arrives count: a category
an editor adds later on the version's "Issue" page (a press's "Catalog
Entry") assigns nobody, and changing a category's ticks changes nothing
for submissions already received.
Question: should a category added later bring its editors? Lean: no; the
assignment happens on arrival, like a section's, and an editor who adds a
category can assign its editors by hand.
Basis: probe, 2026-12-27. <sup>f-a14</sup>

<a id="a17"></a>
**A17 — A file that is not a picture, put in an image upload box with "Alternate text", leaves a broken preview** · 🐞 · low.
A manager puts a file that is named as a picture but holds none (a text
file renamed ".png") in an image upload box that asks for "Alternate
text", such as the journal's "Logo" (Settings › Website › "Appearance" ›
"Setup") or an announcement's "Image". The box takes it as if it were a picture: it
shows a broken picture as the preview and offers "Alternate text" for it,
and the browser asks the server for a page named "[object Event]", which
does not exist. Only "Save" refuses the file: a notice reads "The form
was not saved because 1 error(s) were encountered. Please correct these
errors and try again." and the form's foot "Please correct one error."
The reason, "There was an error uploading this image.", shows under an
announcement's "Image" alone; the other boxes show none
([Appearance & theming](U10-appearance-and-theming.md#a16), its A16).
Every image upload box that shows its picture with "Alternate text"
beside it, on the settings and publication forms, takes such a file the
same way; the issue report in the footnote lists them per app. The
category window's "Cover Image" is another kind of box, with a fault of
its own (Fields).
Basis: probe, 2026-10-02 ("Logo"), 2026-12-25 (an announcement's "Image") and 2026-12-27 ("Favicon", "Homepage Image", the thumbnail, a version's "Cover Image"); the site's logo and a highlight's image, read from the code. <sup>f-a17</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OJS, OMP, OPS) walked "Favicon", "Homepage Image", the thumbnail and a version's "Cover Image", which the report's Reach has as checked in the code, and found that "Save" on 3.5 gives the reason, "There was an error uploading this image.", under an announcement's "Image" alone, the other boxes showing only the notice and "Please correct one error."; the report's Summary quotes `main`'s message and its 3.5 route skips the "Save"; its Cause (`FieldUploadImage.vue` `onThumbnail()`) is not touched (2026-12-27)

<a id="a21"></a>
**A21 — The "Path" help ends in the word "path", never in a saved category's own path** · ❓ · minor.
Under "Path" the window reads "The category's URL will be:" with the
journal's address followed by "catalog/category/path"
("preprints/category/path" on a preprint server). In "Add Category" the
word "path" stands in for a path not chosen yet. In "Edit Category" a
manager expects the category's own address ("…/catalog/category/arts"
for the path "arts") and reads the same sample, an address no category
has. Nothing is lost: the box holds the saved path and the page lives
at its own address.
Question: should "Edit Category" show the category's own address?
Lean: yes, a defect, the twin of a press's series window
([Sections](U17-sections.md#omp8), its OMP8).
Basis: probe, 2026-12-27. <sup>f-a21</sup>

<a id="a22"></a>
**A22 — The picture address of a category with no picture shows a blank window instead of "404 Not Found"** · 🐞 · low · crash: server.
On a journal or a preprint server, a category's picture address
(`…/catalog/thumbnail?type=category&id=2` for its small copy,
`…/fullSize?…` for the full size; `…/preprints/…` on a preprint server),
opened for a category that has no "Cover Image", should answer the bare
"404 Not Found" page. Instead, once some category there has had a
picture, the server fails while answering, and the browser shows a blank
window (Chromium) or stays on the page it was on (Firefox). Where no category has ever had a
picture, and always on a press, the address answers a page with nothing
on it. On a press the address of a category that does not exist does so
too.

No page links to these addresses. A visitor meets one by keeping the
address of a picture the manager has since deleted, or by typing or
bookmarking one. (Rule 12a)
Basis: probe, 2026-11-10 and 2026-12-27. <sup>f-a22</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OJS, OPS) saw the browser stop within 0.2 seconds, Chromium on a blank window and Firefox on the page the visitor was on, so "never finishes loading" in the report's title, "keeps the page loading" in its Summary and "waits on a page that never completes" in its Impact are wrong (that reading came from the automation, whose "load" event never fires); the empty page before any category had a picture was seen too; its Cause (`PKPCatalogHandler::thumbnail()`, `fullSize()`, `FileManager::downloadByPath()`) is not touched (2026-12-27)

<a id="a23"></a>
**A23 — A category page number typed past the last page opens an empty page instead of "404 Not Found"** · 🐞 · low.
A visitor who opens a category's page at a page number past its last one
should get the bare "404 Not Found" page. Instead the category's page
opens with its heading and its count over a sentence that denies the
count: a category holding one article, opened at its address followed by
"/2", reads "1 Items" and "Nothing has been published in this category
yet." (a press: "1 Titles", "All Books" and "No titles have been
published yet."). The page answers "200 OK", so a search engine that
holds the address keeps an empty page in its index. No link leads to such
an address: it is typed, bookmarked, or left behind when the category
lost articles or "Items per page" grew.
Basis: probe, 2026-10-21. <sup>f-a23</sup>

<a id="a24"></a>
**A24 — A damaged PNG, or a WebP picture named ".png", as a category's "Cover Image" leaves the window stuck, and an existing category loses its picture** · 🐞 · medium · crash: server.
A manager picks, as a category's "Cover Image", a PNG whose picture data
is damaged (a broken download, a cut-off export), or a sound WebP
picture whose name ends in ".png". It uploads like any picture. The
manager should read, at "OK", that the picture is invalid,
with nothing saved. Instead the save fails on the server halfway: the
window stays open, waiting, with no message at all; "Cancel" closes it.
After a reload a new category is in the "Categories" tab without the picture, and
an existing category's picture is lost: "Edit Category" shows a broken
one, and so does its page, until the manager uploads a sound picture over
it or presses "Delete". "Delete" removes the picture, but answers "The
cover image and thumbnail files could not be found. They may have already
been deleted. Try reloading the page." and leaves its question open over
the broken picture with both buttons grayed out (Escape closes it); after
a reload the picture is gone. A press's series window fails from the same
cause ([Sections](U17-sections.md#omp10), its OMP10).
Basis: probe, 2026-10-13 and 2026-12-27. <sup>f-a24</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OJS, OMP, OPS) widens the cause to a sound picture: a WebP file named ".png" passes the upload box and the size check and fails at "OK" as the damaged PNG does, with the same loss of a saved category's picture; the report's title, Summary and Steps name damaged PNGs only; "Delete" on the broken picture answers that the files could not be found and leaves its question open until Escape and a reload; it rests on `CategoryForm::validate()` and `execute()` (2026-12-27)

<a id="a29"></a>
**A29 — A category's page, the Search page and the site's home page read from right to left scroll sideways into empty page** · 🐞 · minor.
A visitor who reads a journal or a preprint server in Arabic, Hebrew or
Persian and opens a category's page should see a page as wide as the
window. Instead, in a window 768 pixels wide or wider, it scrolls
sideways into about 2000 pixels of empty page beside its content.
Everything on the page can still be read, and at a phone's width the page
fits. A press's page fits at every width.
The Search page of a journal or a preprint server does the same, with
results or without; a press's fits. So does the site's home page, with
its list of journals, presses or servers, in all three applications and
in narrower windows too.
Basis: probe, 2026-12-27 and 2027-01-01. <sup>f-a29</sup>

<a id="a30"></a>
**A30 — Letters typed in the "Categories" typing box and left there choose the first suggested category** · 🐞 · user-visible.
Someone types letters in the "Categories" typing box, picks none of the
suggestions and moves on: Tab, a press beside the box, the submission
wizard's "Continue" or the "Filters" window's "Apply Filters". Nothing
should be chosen. Instead the first suggested category is added: "sci"
adds "Applied Science".
In the wizard the category is saved with the submission and shows on
"Review". In "Filters" it narrows the list, down to "No Items" when no
submission is in that category.
Basis: probe, 2026-12-27. <sup>f-a30</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OJS, OMP, OPS) walked two boxes the report has as read in the code and not walked: "Categories" in the submission wizard, where "Continue" saves the first match with the submission, and "Categories" in the submission lists' "Filters", where "Apply Filters" narrows the list by it; its Cause, the shared suggestion box behind `FieldAutosuggestPreset`, is not touched (2026-12-27)

<a id="a31"></a>
**A31 — When the only user assigned automatically to a new submission is a Funding Coordinator, nobody is told it arrived** · 🐞 · user-visible.
On a journal or a press, a submission arrives, and the only tick under
"Editorial Assignments" in its section (series on a press) and its
category together is a Funding Coordinator. The managers should be told
that it needs an editor, as they are when nobody is ticked. Instead the
Funding Coordinator becomes a participant, with no email, and the
managers get neither the "needs an editor" email nor the task, whether
the tick is the section's or the category's. With the category's tick
the submission was seen in their "Needs editor" list, where only a
manager who looks finds it. The alert itself is described in
[Submission wizard](U21-submission-wizard.md) (Side effects).
Basis: probe, 2026-12-27. <sup>f-a31</sup>

<a id="a32"></a>
**A32 — Saving a category while a ticked user's account is disabled removes that user's tick** · ❓ · minor.
On a journal or a press, a user ticked under a category's "Editorial
Assignments" has no box in the window while their account is disabled. A
manager who presses "OK" there, for any other change, removes the tick,
and nothing says so. Once the account is enabled again the box is back,
unticked, and new submissions no longer reach that user. After "Cancel"
the tick is kept.
Question: should the tick outlast the time the account is disabled? Lean: yes, the manager cannot see that they are removing it.
Basis: probe, 2026-12-27. <sup>f-a32</sup>

<a id="a33"></a>
**A33 — After "Cancel ordering" the "No Items" lines are gone from the "Categories" tab** · 🐞 · minor.
A category without sub-categories shows "No Items" under it. A manager
who presses "Order" and then "Cancel ordering", even with nothing moved,
should see the tab as it was. Instead those lines are gone until the page
is loaded again. Nothing stored is changed.
Basis: probe, 2026-12-27. <sup>f-a33</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OJS, OMP, OPS) saw the same fault on a second list, the Settings › "Categories" tab, for a category without sub-categories, so its reach there is all three apps where the report names a press's chapter list alone; its Cause (`OrderCategoryGridItemsFeature.cancelOrderHandler()`, `CategoryGridHandler.resequenceCategories()`) is not touched (2026-12-27)

<a id="a34"></a>
**A34 — A category's picture chosen before a refused file is saved, though the window shows none** · 🐞 · minor.
A manager chooses a picture in "Cover Image" and then a file the box
refuses, such as a .gif. The box reads "File extension error." over "Upload
File" and shows no file, so "OK" should save no picture. Instead it saves
the picture chosen first.
Basis: probe, 2026-12-27. <sup>f-a34</sup>

<a id="a35"></a>
**A35 — "Upload File" in the category window cannot be reached with the keyboard** · 🐞 · user-visible.
Tab should stop on every control of the window. Instead it goes from
"Order of articles" to the first box under "Editorial Assignments"
("Cancel" on a preprint server) and never stops on "Upload File", so a
manager who works without a mouse cannot give a category a picture.
Basis: probe, 2026-12-27. <sup>f-a35</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 (OJS, OMP, OPS) adds the category window's "Cover Image" to the boxes the report lists under Cause; the Cause, the button's `tabindex="-1"` in `fileUploadContainer.tpl`, is not touched (2026-12-27)

### OMP

<a id="omp3"></a>
**OMP3 — A press's "Browse" block title is not a heading, so screen-reader users cannot reach it by heading** · 🐞 · low.
On a press, the "Browse" block's title is drawn like a heading, but a
screen reader reads it as plain text, so the block cannot be reached by
heading. A journal's and a preprint server's "Browse" is a heading, as
is the title of every other block in a press's sidebar.
A screen-reader user who jumps from heading to heading never lands on
the block, and has to find its links by reading on or by landmark.
Basis: probe, 2026-10-02. <sup>f-omp3</sup>

<a id="omp4"></a>
**OMP4 — A press's "Browse" block with nothing to list still shows as an empty box** · 🐞 · low.
When a press manager unticks all three checkboxes in the "Browse
Block" settings ("New releases", "Categories" and "Series"), the block
in the sidebar still shows its "Browse" title with nothing under it, on
every page.
The same happens with "New releases" unticked when the checkboxes left
ticked have nothing to list: "Categories" on a press with no category,
"Series" on a press with no series. While "New releases" is ticked, as
it is by default, the block always holds that link.
On a press whose series are all inactive the block shows the line
"Series" with nothing under it, whether or not "New Releases" is listed
([Catalog browse](U68-catalog-browse.md)).
Basis: probe, 2026-10-04 and 2026-12-27. <sup>f-omp4</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server's category offers no moderator to assign automatically, only an empty "Editorial Assignments"** · 🐞 · medium.
A preprint server's manager opens a category to name the moderators who
should be assigned to every new preprint in it. The window shows the
heading "Editorial Assignments" with no box under it, on every preprint
server, whatever its roles and members. A new preprint filed under the
category gets no moderator from it.
So a server cannot route preprints to moderators by subject through its
categories. A server upgraded from 3.4 keeps the category moderators it
saved there, and they are still assigned, until a manager saves that
category's window, which removes them without a word.
Basis: probe, 2026-10-02; the upgraded server, 2026-12-27. <sup>f-ops1</sup>

### Retired

<a id="a1"></a>
**A1 — A visitor opening an empty category sees "0 Items" and no "Nothing has been published" message** · ✅ · retired. Not on this version.

<a id="a2"></a>
**A2 — A category's "Order of articles" has no effect: its public page keeps one order whatever is chosen** · ✅ · retired. Not on this version.

<a id="a4"></a>
**A4 — A category stays under the parent it was made in** · ✅ · retired. Not on this version.

<a id="a5"></a>
**A5 — The breadcrumb skips grandparents** · ✅ · retired. Not on this version.

<a id="a11"></a>
**A11 — On the Categories tab, keyboard users cannot open a category's sub-categories, and the arrows are misnamed** · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — A screen reader announces the "Select Categories" window's arrow column as "##common.expand##"** · ✅ · retired. Not on this version.

<a id="a13"></a>
**A13 — Category editors are assigned only on the first journal created** · ✅ · retired. Not on this version.

<a id="a16"></a>
**A16 — An unsaved name comes back in the next "Edit"** · ✅ · retired. Not on this version.

<a id="a18"></a>
**A18 — The box where a manager types a category's name to delete it has no name for a screen reader** · ✅ · retired. Not on this version.

<a id="a20"></a>
**A20 — With the "Browse" block in a journal's sidebar, every page's breadcrumb gets a grey bar** · ✅ · retired. Not on this version.

<a id="a25"></a>
**A25 — A manager's category picture is stored as a file with no extension** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — On MySQL and MariaDB, a category with no name in the reader's language heads every category list** · ✅ · retired. Not on this version.

<a id="a27"></a>
**A27 — A category's page keeps listing an article whose current version left the category** · ✅ · retired. Not on this version.

<a id="a28"></a>
**A28 — A category's page shows an empty error page** · ✅ · retired. Not on this version.

<a id="omp1"></a>
**OMP1 — A press's category page shows a broken-picture mark instead of the category's picture** · ✅ · retired. Not on this version.

<a id="omp2"></a>
**OMP2 — A press's "Browse" block lists sub-categories in one alphabetical run, not under their parents** · ✅ · retired. Not on this version.

<a id="omp5"></a>
**OMP5 — A press's category page fails after its catalog or a settings save** · ✅ · retired. Not on this version.

<a id="a15"></a>
**A15 — Raw codes on the French category screens** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a19"></a>
**A19 — A category with one item reads "1 Items"** · ✅ · retired. Overturned: a count beside the wrong singular or plural is no finding.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read at ojs `f773b2bdae`, omp `2b54ca0344`, ops `a01504111a`, each
with lib/pkp `f8d3de8bd3` (2026-12-23), ui-library `0f33b2fca9` (OJS, OMP)
and `71c96fb7a6` (OPS), and the plugin `plugins/blocks/browse` at
`45ec0ae` (OJS, OPS; OMP's is in the app), unless a note says otherwise.
The td notes are the drive of 2026-12-27: OJS, OMP and OPS on PostgreSQL
unless a note names an app, each part at least twice, on new scratch
contexts with throwaway accounts. The scripts are
`lines/stable-3_5_0/shared/playwright/checks/U16-stable-3_5_0/K1/k1.js`
(the tab), `K2/k2.js` (the window and the path), `K3/k3.js` (the visitor's
page), `K4/k4.js` (the picker and the versions) and `K5/k5.js` (the block,
the assignments, the roles).

<a id="fn-a"></a>
**a** — The tab is lib/pkp's grid: each app's
`templates/management/context.tpl` loads
`grid.settings.category.CategoryCategoryGridHandler` (`fetchGrid`) into the
tab `categories`, labelled `grid.category.categories` "Categories". The
window is `lib/pkp/controllers/grid/settings/category/form/CategoryForm.php`
with `lib/pkp/templates/controllers/grid/settings/category/form/categoryForm.tpl`.
The record: `lib/pkp/schemas/category.json`, stored in `categories`,
`category_settings` and `publication_categories` (one row per version and
category). Reader side: `PKP\pages\catalog\PKPCatalogHandler::category()`
(OJS `pages/catalog/index.php`, OPS `pages/preprints/index.php`; OMP's
`APP\pages\catalog\CatalogHandler` inherits `category()` and overrides
`fullSize()` and `thumbnail()`), each app's
`templates/frontend/pages/catalogCategory.tpl`, and the plugin
`plugins/blocks/browse`. Placement: the `categoryIds` field of OJS's and
OPS's `IssueEntryForm`, OMP's `CatalogEntryForm`, lib/pkp's `ForTheEditors`
and `PKPSubmissionFilters`. Assignment: `SubEditorsDAO::assignEditors()`.
No app subclasses the grid handler, `CategoryForm` or the category
repository, so the tab's and the window's claims carry no app marker; the
reader templates are per-app copies (OJS and OPS differ only in class names
and the `preprints` page). There is no categories API.
OPS's home page prints the top-level categories; OJS's
`indexJournal.tpl` prints none
([Appearance & theming](U10-appearance-and-theming.md), Rule 15).

<a id="fn-b"></a>
**b** — Settings access: `ManagementHandler::authorize()` adds
`CanAccessSettingsPolicy` (a site administrator, or a `ROLE_ID_MANAGER`
group with `permitSettings`) for `settings/context`;
`CategoryCategoryGridHandler` assigns its operations to `ROLE_ID_MANAGER`
and `ROLE_ID_SITE_ADMIN` and adds `ContextAccessPolicy` and the same
settings policy. The visitor pages: `PKPCatalogHandler::authorize()` adds
only `ContextRequiredPolicy`; the journal-wide sign-in restriction applies
as on every public page (U07 Rule 22).

<a id="fn-c"></a>
**c** — `CategoryCategoryGridHandler::initialize()`: title
`grid.category.categories` "Categories", the action `grid.category.add`
"Add Category" (an `AjaxModal`), one column `grid.category.name` "Name".
`initFeatures()` adds `OrderCategoryGridItemsFeature` for categories and
rows (note i). The body is `gridBodyPartWithCategory.tpl`: each top-level
category's block prints its sub-categories, or `grid.noItems` "No Items".
Top-level rows: `CategoryGridCategoryRow` (the name an `AjaxModal` link
titled `grid.category.edit` "Edit Category"; `grid.action.remove` "Remove"
only when `filterByParentIds` counts no sub-category). Sub-category rows:
`CategoryGridRow`, `grid.action.edit` "Edit" and `grid.action.remove`
"Remove". Row actions stand behind `a.show_extras`, whose
screen-reader text is `grid.settings` "Settings", and open a `row_controls`
strip. The column heading is clipped to one pixel, off the screen. "Remove"
is offered by the row as it was drawn: `deleteCategory()` does not look for
sub-categories again, so a tab drawn earlier still deletes the parent.

<a id="fn-d"></a>
**d** — `CategoryForm::__construct()`: `FormValidatorLocale` on `name`
(`grid.category.nameRequired`; the box is `required`, so the browser-side
check prints `validator.required` "This field is required." first),
`FormValidatorRegExp` on `path` with `/^[a-zA-Z0-9\/._-]+$/`
(`grid.category.pathAlphaNumeric`; the browser checks only that the box is
filled, not its characters), a custom check
`grid.category.pathExists` (`filterByPaths`, passed when the category found
has the edited one's `oldPath`): the comparison is the database's, exact on
PostgreSQL, without regard to case on MySQL and MariaDB, whose
`categories.path` column and unique index have a `_ci` collation. No check
on the title's uniqueness. The template (`categoryForm.tpl`):
`grid.category.categoryDetails` "Category Details", `name`, `parentId`,
`path` (`maxlength="32"`, `grid.category.urlWillBe` with a sample address
for the path "path"), `description` (rich text), `sortOption`
(`catalog.sortBy`, `catalog.sortBy.categoryDescription`; options
`Repo::submission()->getSortSelectOptions()`; `fetch()` preselects the
stored value, and a new category has none, so the browser shows the first
option, `title-ASC`, and sends it), the uploader `#plupload` (`mime_types`
extensions "jpg,jpeg,png"), the preview `#coverImagePreview`
(`submission.currentCoverImage` "Current Image", the link
`deleteCoverImageLinkAction` "Delete", a `RemoteActionConfirmationModal`),
the assignments (note k), `common.requiredField`, `fbvFormButtons` (`common.ok`,
`common.cancel`).
`CategoryForm::validate()` checks the uploaded picture before anything else
and returns false after `addError('temporaryFileId', 'form.invalidImage')`,
skipping the parent's `validate()`, which is what raises the form-error
notification; the redrawn form prints no error for `temporaryFileId`.
A refused save redraws the form from `readInputData()`; `subEditors` is
read, but the template ticks from `subeditorUserGroups`, and shows the
preview from `image`, which only `initData()` sets. The redrawn form counts
as unchanged, so "Close" asks nothing until a box is changed again. That a
change to "Description" alone is not noticed looks like
[Custom pages & blocks](U09-custom-pages-and-blocks.md#a19), its A19.
`execute()` stores the category, renumbers (note i), deletes and re-inserts
its assignments, then deletes the old picture files and writes the new ones
into the context's private files, `categories/{id}-category{ext}` and
`categories/{id}-category-thumbnail{ext}`, `{ext}` by the file's content
type; the small copy is limited to `coverThumbnailsMaxWidth` / `Height`,
100 when unset (only a press has the settings). `updateCategory()` answers
with a data-changed event and creates no notification.
`deleteImage()` clears the stored picture and its files at once.
Nothing in the handler or form writes an email, notification or log entry.

<a id="fn-e"></a>
**e** — "Remove": a `RemoteActionConfirmationModal` on `deleteCategory`; on
a top-level row title `common.delete` "Delete", text `common.confirmDelete`;
on a sub-category row no title of its own (the default `common.confirm`
"Confirm"), text `grid.category.removeText` "Are you sure you wish to remove
this category?". `deleteCategory()` calls `Repo::category()->delete()`;
`publication_categories.category_id` cascades, so the versions lose the
category.

<a id="fn-f"></a>
**f** — OJS and OPS `classes/components/forms/publication/IssueEntryForm.php`,
OMP `CatalogEntryForm.php`: a `FieldOptions` `categoryIds` labelled
`submission.submit.placement.categories` "Categories", added only when the
context has a category; options from the collector in note i's order, OJS and
OMP labelled "{parent} > {child}" (`common.categorySeparator`), OPS with the
category's own title, the joined label being computed and not used. The
wizard: `ForTheEditors::addCategoryField()`, only with
`submitWithCategories` and a category; `FieldAutosuggestPreset` above
`MAX_CATEGORY_LIST_SIZE` (10), else `FieldOptions`. The lists:
`PKPSubmissionFilters::addCategories()`, `FieldAutosuggestPreset` above
`OPTIONS_MAX` (7), label `category.category` "Categories". Suggestions:
`FieldAutosuggestPreset`, a case-insensitive match on the label; the box
also matches the number the app keeps the category under. The OJS
page's issue field is not required. Who sees the page and may save it:
U24 Rule 10, U49 Actors. Reader side: OJS `article_details.tpl`, OPS
`preprint_details.tpl`. On OPS the bare sub-category was seen 2026-12-24
(`lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K5/k5.js`).

<a id="fn-g"></a>
**g** — `PKPCatalogHandler::category($args)`: the category by
`filterByPaths([$args[0]])` in the context, none: `NotFoundHttpException`;
the page `(int) $args[1]`, 1 when absent; `itemsPerPage`; note l's list;
`_setupPaginationTemplate()`; direct sub-categories by `filterByParentIds`.
The templates: `breadcrumbs_catalog.tpl` with `parent=$parentCategory`;
`catalog.browseTitles` "{$numTitles} Items" / "{$numTitles} Titles" over
`$total`; `<div class="cover" href="…fullSize…">` around
`<img src="…thumbnail…" alt="null">` (OMP `alt` the category's title);
`catalog.category.subcategories`; `h2.title` `catalog.category.heading`
"All Items" (clipped by the default theme on OJS and OPS from 768 pixels
up) / "All Books";
`{if empty($publishedSubmissions)}` `catalog.category.noItems` / OMP
`catalog.noTitles`, else the list and `pagination.tpl` (`help.previous`,
`common.pagination` "{$start}-{$end} of {$total}", `help.next`, printed only
when there is a previous or a next page). `thumbnail()` and `fullSize()`:
`…/catalog/thumbnail?type=category&id={id}` and `…/catalog/fullSize?…`
(OPS `…/preprints/…`). Paths go into links through `rawurlencode()`
(`PKPPageRouter`), so "/" becomes "%2F".

<a id="fn-h"></a>
**h** — OJS and OPS `plugins/blocks/browse/BrowseBlockPlugin.php`:
`getContents()` assigns every category of the context (a `LazyCollection`,
an object, so `{if $browseCategories}` holds when it is empty) in note i's
order; `templates/block.tpl` prints an `h2` `plugins.block.browse` "Browse",
the line `plugins.block.browse.category` "Categories" and one `<ul>`, a
sub-category's `li` with the class `is_sub`, the current one's with
`current` (the default theme's `sidebar.less`, `.block_browse .current a`).
OMP's own plugin: the same list, as an array (falsy when empty); the title a
`span.title`; `settings.xml` installs it enabled with `browseNewReleases`,
`browseCategories` and `browseSeries` at 1; `getActions()` adds "Settings"
while the plugin is enabled, opening `BrowseBlockSettingsForm`
(`plugins.block.browse.settings.title` "Browse Possibilities"). The
"Sidebar" setting lists the blocks of enabled plugins
([Appearance & theming](U10-appearance-and-theming.md), Rule 23).

<a id="fn-i"></a>
**i** — Categories: `PKP\category\Collector::getQueryBuilder()` joins each
category to its parent and orders by the parent's `seq`, then the
category's own, a parent before its children. The grid's
`OrderCategoryGridItemsFeature` (`ORDER_CATEGORY_GRID_CATEGORIES_AND_ROWS`):
"Order" `grid.action.order`, "Done" `common.done`, "Cancel ordering"
`grid.action.cancelOrdering`; `saveSequence` calls
`setDataElementSequence()` / `setDataElementInCategorySequence()`, one
`Repo::category()->edit()` per moved row; the client side is a jQuery UI
`sortable`, with no keyboard way. `CategoryForm::execute()` on a new
category calls `DAO::resequenceCategories()`, which plucks the context's
category ids with no `ORDER BY` and numbers them 1, 2, 3…, then stores the
new category with `REALLY_BIG_NUMBER` (10000), so it stands last: whether
the earlier order survives is whatever the database returns. Counted
2026-12-27 on PostgreSQL, no other database driven: an order set with
"Order" was kept after 12 of 32 additions of a top-level category, 0 of 32
of a sub-category and 32 of 32 saves in "Edit Category". With "Order" never
used, six categories added one by one stood in the order they were made in
1 of 6 contexts; of 14 further contexts of five, 8 showed another order in
the tab.
The page's list: `category()` splits `getSortOption()` (without one,
`datePublished-DESC`) into the collector's `orderBy()`; the title is
compared in the current language, else the submission's; nothing after the
date settles a tie. OMP's `orderByFeatured(true)` joins the featured list
of this category alone (`ASSOC_TYPE_CATEGORY`). The series orders sort on
the text column `publications.series_position`; where a book with none
stands is the database's rule for empty values.

<a id="fn-j"></a>
**j** — `CategoryForm::fetch()`: `rootCategories` is `common.none` "None"
plus the context's categories with no parent, the edited one left out;
`cannotSelectChild` (the category has children) disables the select.
`execute()` stores `parentId`, null for "None". `CategoryGridRow` and the
grid read two levels only.

<a id="fn-k"></a>
**k** — `CategoryForm::fetch()` takes the user groups of the assignable
roles (manager, sub-editor, assistant) that have
`WORKFLOW_STAGE_ID_SUBMISSION`, and their enabled users; the template prints
`manager.sections.form.assignEditors` "Editorial Assignments",
`manager.categories.form.assignEditors.description` and one box per user,
`manager.sections.form.assignEditorAs`, whatever the list holds. OPS's
groups have stages 5 and 6 only (`registry/userGroups.xml`), so none is
offered. The default manager group has no stages
([Submission wizard](U21-submission-wizard.md)); saving a manager-level
role's window, changed or not, gives it the stages, so its users join the
boxes. Stored in
`subeditor_submission_group` with `ASSOC_TYPE_CATEGORY`;
`execute()` deletes the category's rows on every save and inserts the boxes
sent. Use: `SubEditorsDAO::assignEditors()`, run once when the submission is
submitted, over its section's and its current publication's `categoryIds`;
the assignment email goes to manager-level and sub-editor-level users only.
The listener `AssignEditors::handle()` returns before the managers' alert
when `assignEditors()` assigned any user, whatever the role.
Seen 2026-12-23 in the wizard's build (its note v12), on contexts that are
not the install's first: a category's ticked editor assigned and emailed
once, the managers not alerted; a disabled account left out.

<a id="fn-l"></a>
**l** — The list is a database query, not the search index:
`Repo::submission()->getCollector()` with `filterByCategoryIds([id])`, which
matches `publication_categories.publication_id` against
`submissions.current_publication_id`, and `filterByStatus(STATUS_PUBLISHED)`.
A context's scheduled article has the status scheduled. The current
publication moves with each publish and unpublish
(`Repo::submission()->updateStatus()`,
[Publish, schedule & versions](U49-publish-schedule-and-versions.md)).

<a id="fn-m"></a>
**m** — "Categories" radio: `PKPMetadataSettingsForm`
`submitWithCategories` (`manager.submitWithCategories.description`,
`.yes`, `.no`), schema default false. "Items per page": the context's
`itemsPerPage`. Cover sizes: OMP's `coverThumbnailsMaxWidth` / `Height`,
106 and 100 on a new press
([Appearance & theming](U10-appearance-and-theming.md), Settings
bullet 19).

<a id="fn-s"></a>
**s** — Seeding for the scenarios. Every scenario runs on its own scratch
context from `POST scenarios/context` (`PKP_E2E_LINE=stable-3_5_0`), with
throwaway `users[]` (password: the username twice): `manager` (the Journal
Manager, Press Manager or Preprint Server Manager) everywhere, and a
signed-out visitor in a second browser context. Categories come from
`categories[]` (`{path, title?, description?, children[]?}`, the path given
in the scenario or the name lower-cased with "-" for spaces). The seeder
(`lines/stable-3_5_0/shared/php/classes/testing/CategorySeeder.php`) runs
the window's own form for each entry, then puts the places in the list's
order, depth first, so a seeded order is fixed until a category is added on
screen (Rule 2b). The page's order is "Title (A-Z)", the window's first
choice. A third level, a path over 32 characters and one used twice are
refused (400). Articles come from `POST scenarios/submission` by a throwaway
`author`, with `categories` (a list of paths) and `published: true`; a
category page lists them at once, so no scenario waits for background jobs.
The automatic assignment can be seeded: `users[].categories` (OJS, OMP) ticks
a user under a category's "Editorial Assignments". Letter case (Rule 5a): the
suites run on PostgreSQL and, in the daily configurations run, on MySQL 8.0
and MariaDB 10.11 for the unreleased version only; on this version the MySQL
and MariaDB end is read in the code. The picture is the fixture
`profile-image-400.png`.
Scenario 1: `context.supportedLocales` and `supportedFormLocales`
`['en', 'fr_CA']`, no `categories[]`, an `editor` (`givenName` "Eve",
`familyName` "Editor") on OJS and OMP, and one submitted item taken to
Production by `decisions`; the .gif is any file with that ending. A changed
box counts once it has lost the focus: "Close" is pressed first and Escape
after it. Its question is the browser's own dialog, as in scenario 8.
Scenario 2: the mail catcher is read for the manager's and the author's
addresses.
Scenario 3: `participants[]` with two `sectionEditor`s (Series Editors on
OMP, Moderators on OPS), the second `canChangeMetadata: false`; the item in
Production as in scenario 1; on OJS one published `issues[]` entry.
Scenario 4: two `submitted: false` drafts of the `author`, moved to "For the
Editors" ("For Readers") by "Continue"; `submitWithCategories` is not
seeded, so the setting arrives at "No". On OPS "Relation status" is answered
before the submit.
Scenario 5: `itemsPerPage: 2`; `datePublished` on the three articles of
"Physics"; "Draft Theory" `submitted: true` without `published`; on OJS
"Next Issue Theory" `published: true` with an `issue` that is not published,
which schedules it. The seeded `publicknowledge` press is only read, and its
counts vary with earlier runs, so no count is read there.
Scenario 6: no key makes a second version: "Star Study"'s is made with the
header's "Create New Version", its boxes changed from "Oceans" to "Rivers"
and saved, before the scenario starts. On OJS the journal has one published
issue.
Scenario 7: `title` maps `{en, fr_CA}`, "Topology" and "Mathematics" `en`
alone, French in `supportedLocales`; the plugin and the sidebar box are
ticked on screen.
Scenario 8: the "Browse Block" arrives enabled on a new press, its three
boxes ticked; the sidebar box and the block's "Settings" are changed on
screen.
Scenario 9: `plugins: {browseblockplugin: {enabled: true}}` with
`sidebar: ['browseblockplugin']`; the rows are dragged with the mouse, as in
`checks/U16-stable-3_5_0/K1/lib.js`.
Scenario 10: `submitWithCategories: true`;
`roles: {copyeditor: {stages: {submission: true}}}`; three `sectionEditor`s
with `categories: ['physics']` and one with `['science']`; the section's editor also with `sections` (OMP
`series`); `disabled: true` on Dan Disabled; a `funding`, a `copyeditor` and
a `productionEditor`. The Funding Coordinator is ticked on screen, since
`users[].categories` takes editor roles only, and in "Arts", because "OK" in
"Physics" would remove the disabled user's tick (A32).
Scenario 11: `series` and `seriesPosition` on three books;
`featured: [{in: 'category', path: 'oceans'}]` on "Cedar Chart" and
`featured: [{in: 'catalog'}]` on "Elm Essay".

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-27 (Fields, the tab; Rules 3, 3a): with no
category "No Items" and no "Order"; "Order" absent with one top-level
category and there with two, or with one and its sub-category, at once and
after a reload. Sub-categories stood under their parent on every load, 52
categories on one page. Strips: "Remove" for a top-level category without
sub-categories, "Edit" and "Remove" for a sub-category, no arrow for a
parent. The heading "Name" was clipped to one pixel. Keyboard: Tab reached
the names, the arrows, the strip's links, "Order", "Add Category", "Done"
and "Cancel ordering", and Enter worked each; no key moved a row. Every
arrow's text was "Settings", with no `aria-expanded`; in "Order" each row
added a link with no text (read in the markup and the focus order, without a
screen reader). The Site Administrator and the Editor (OJS, OMP) saw the same list.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-27 (Fields, "Path"; Rule 5; A8, A9, A21): the
line under "Path" ended in "catalog/category/path" ("preprints/…" on OPS)
before and while typing and in "Edit Category"; of 40 characters typed, 32
stayed. Saved: "a-b_c.d", "2024", " edge " as "edge", "..". Refused for the
characters, under the box and in a notice: "my path", "café", "a&b", "a%b",
"a+b", "a?b". Refused as taken: "arts" and a sub-category's "phys"; the same
path in another journal saved. "sci/phys" opened "Science" and
"nosuch/thing" the not-found page from the "Browse" block, "Subcategories"
and an article's page, and on OMP "sci/top" opened "Science" from a
"Category" menu item. "sci/2" opened "Science" with an empty list; "/lead"
answered "404 Not Found"; "trail/", with no category "trail", did too. After
"arts" became "fine-arts" the old address answered the not-found page, and
the links in the block and on an article's page followed.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-27 (Fields, "Editorial Assignments"; OPS1): one
box per user and role, a user with two roles twice, grouped by role with no
heading per role, none ticked; with the manager as the only user, the
heading and the sentence alone; on OPS no box, whatever the roles. Copyeditor
given the Submission stage: offered. Production Editor and the Journal
(Press) Manager role, their windows saved unchanged: offered. Funding
Coordinator with the stage taken away: not offered. Custom assistant-level
and Section Editor-level roles were offered with the stage and not without
it; a custom Author-level role with it was not.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-27 (Fields, the picker; Rules 16, 16a, 16d, 17,
17b; Settings bullet 1), contexts with 0, 7, 8, 10 and 11 categories,
sub-categories counted: the numbers in the picker's table; with none, the
field stood nowhere, "Review" and "Filters" included; no button "Select
Categories" anywhere. OPS's step was headed "For Readers". The entry page of
OPS listed "Physics" twice, under "Science" and under "Arts". The wizard
offered the field to a manager and a Section Editor submitting as to an
Author. "Yes" and "No" were quoted from "Metadata"; a pick made at "Yes" and
submitted after "No" was stored and ticked on the entry page. Typing box: no
word drawn in it when empty, "Selected:" and "None" clipped; "sci" and "SCI"
offered the same lines; a removed category was offered again. The filter found
a submission from "Save" on, under the chosen category and not its parent, on
the editors' dashboard and on "My Submissions"; on the reviewer's list (OJS,
OMP) every row stayed.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-27 (Purpose; Rules 2, 2a, 2b): the tab, the
"Browse" block, the entry page's boxes, "Filters", an article's page,
"Subcategories" and OPS's home row read in one order before and after "Done";
in French a category with no French name kept its place. In "Order", "Add
Category", "Order" and the names did nothing when pressed; a sub-category
dragged to another parent went back; "Cancel ordering" sent nothing. Another
tab and back kept the unsaved order; leaving the page lost it, with no
question. The counts after an addition: note i. An article saved with every
category ticked, and with none, reopened so; a press's "Series" has an empty
choice, a journal's and a preprint server's "Section" has none.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-27 (Fields, the questions before removing; Rule
7; Side effects): both windows as quoted; "Cancel" and Escape sent nothing.
After "OK": no notice, the row gone, "404 Not Found" at the address, the
category gone from the article's page, the entry page, "Filters", the block
and OPS's home row, the article still open. After a save, an ordering and a
removal neither the managers nor the author had mail (a lost-password email
arrived as the control), and the "Tasks" count stood. A parent had no
"Remove" until its last sub-category was gone. In a tab loaded before the
first sub-category was added "Remove" was still there: after "OK" the parent
answered "404 Not Found" and the sub-category stood at the top level.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-27 (Fields, a category's page; Rule 9; Settings
bullet 5): categories with none, one and three articles at 1, 2, 3 and 25
"Items per page", a sub-category too; "Next" and "Previous" pressed to both
ends; the counts, the ranges and the empty sentence as quoted; "Page links"
at 2 changed nothing. "All Items" was clipped at 768 pixels and drawn at 767
and 390 (OJS, OPS); "All Books" was drawn at every width.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-27 (Rule 10; Settings bullet 3): a new category
on "Title (A-Z)", also after reopening; each of the four choices, six on OMP,
read on the page in English and in French, where the French titles give
another order. Six articles of one day at 1 a page: at both date orders one
showed twice and one never; at "Title (A-Z)" each once. OMP: series
positions 10, 2, 1 and none read 1, 10, 2, none at the lowest first and the
reverse at the highest first; the two books featured in the category led at
both title orders, while one featured in the catalog and one in a series
kept their places; no "New Releases" on the category's page, though the same
press's series page showed them.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-27 (Fields, the category window; Rules 4, 6),
as manager, Editor and Site Administrator. Empty "Name", and empty "Path":
the message under the box, nothing sent, ticks and picture kept. A character
not accepted, and a path taken, with two boxes ticked and a picture chosen,
on a new and on a saved category: ticks and picture gone from the window; the
name, parent, description and order kept; after the second "OK" the reopened
window and the database had no editors, a new category no picture, a saved
one its picture. "Close" and Escape asked after a change to "Name", "Path",
"Parent Category", the order list or a tick; not after "Description" or a
picture alone, whose old value was back on reopening; not right after a
refused path, again after one more change, and after an empty "Name".
Leaving the page was tried with "Name" changed. The names for a screen reader
were read in the browser's accessibility tree. Every field changed in one
save, the parent included, reopened with the new values. Two categories named
"Twin" saved.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-27 (Fields, a category's page; Rule 11): the
breadcrumb, the heading and "Subcategories" of a top-level category and a
sub-category, "Home" and the parent pressed; the same for every role signed
in.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-27 (Rules 12, 12b; Settings bullets 4, 6; A6,
A7): small copies of 400 × 400, 40 × 40, 400 × 200 and 200 × 400 pictures came
out 100 × 100, 40 × 40, 100 × 50 (106 × 53 on a press) and 50 × 100. Pressed,
the picture opened nothing; its full-size address opened the 400 × 400 one.
A replaced picture showed at once. "Delete" asked under the heading
"Confirm"; "Cancel" there kept the picture; after "OK" the page had lost it,
and still after the window's "Cancel". OMP, sizes set to 50 and 40: the copy
stayed 100 × 100 also after a save without a new picture, and a new picture
came out 40 × 40. Also walked on this version 2026-11-10 (the A6 report).

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-27 (Fields, the "Browse" block; Rules 14, 15;
Settings bullets 7, 8; A10, OMP3, OMP4): the plugin off on a new journal and
preprint server and on on a new press; the "Sidebar" box offered there once
the plugin was on and the page loaded again. Up to thirty categories in the
tab's order, sub-categories 10 pixels in, each link pressed, the current one
gray with a gray bar; the same signed out, as Reader and as manager. OMP: each
box of "Settings" and all three; "Close" asked, "Cancel" did not; a press
with only inactive series showed the line "Series" over nothing, with "New
Releases" listed and without.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-27 (Actors row 4; Rules 18, 18a, 18b; A14, A31,
OPS1), wizard submissions picking a category with ticked users. OJS, OMP:
each stood in "Participants" in the ticked role beside the section's editors
and had the submission under "Assigned to me"; one email per editor, also
when ticked in two roles, under the section too or in two picked categories;
none to the Funding Coordinator; a disabled user was neither assigned nor
emailed; a sub-category's pick did not bring its parent's editor. A Funding
Coordinator alone: no email and no task for the managers, the submission
under "Needs editor"; with nobody ticked, both arrived. A category added
after arrival, and changed ticks, moved nobody. OPS: the section's Moderators
only.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-27 (Rules 8, 8a; A3), read signed out right
after each press, with the site's oldest waiting background job unchanged
throughout: published into "Physics", on its page and not on "Science"'s;
unpublished, gone; moved on the published version and saved, on the new page
alone, a change not saved moving nothing. OJS: scheduled into a future issue,
not listed. In the workflow or declined, not listed.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-27 (Rule 12a; A22), both addresses of a
category with no picture. Before any category had one, and on OMP always: an
empty page. After another category had been given one, and after "Delete"
(OJS, OPS): Chromium stopped within 0.2 seconds on a blank window, Firefox on
the page it was on. On OMP an unknown category's address answered the empty
page; on OJS and OPS "404 Not Found".

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-27 (Rule 9a; A23): one article at "/2" and
"/9", three at 1 a page at "/4" and "/9", three at 25 a page at "/2", none at
"/2": the real count, the empty sentence, no paging links. The one-article
case was also walked 2026-10-21.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-27 on PostgreSQL (Rules 5, 5a, 13): "KASE"
saved beside "kase", each address opening its own category, "Kase" and "kAsE"
the not-found page; "sci" changed to "SCI" moved the page. An unknown path
answered the bare page to a visitor, a Reader and the manager, as an unknown
article's and preprint's address does. What the lines say of MySQL and
MariaDB is read in the code: note td24.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-27 (Rules 8b, 8c, 17a): version 1 in "Oceans",
version 2 moved to "Rivers" and saved: both pages, the article's "Categories"
and the lists' filter unchanged (OJS: also with version 2 scheduled).
Published: "Rivers" alone, the filter too. Version 1 unpublished and published
again: no change. Version 2 unpublished: back on "Oceans". OPS with "Post" and
"Unpost".

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-27 (Fields, "Parent Category"; Rule 1): "None"
chosen on a new category; the list never offers the category itself nor a
sub-category; grayed out for "Science", and no longer for "Arts" once its only
sub-category was moved out. A sub-category moved to another parent and to
"None", a top-level one under another, and back: the tab, the block, the
article's page and the breadcrumb followed and the article stayed listed.
"Physics" landed above "Painting" under "Arts", and second of five at the top
level.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-27 (Fields, "Cover Image"; A17, A24, A34, A35):
.txt, .gif and .webp refused in the box with nothing sent; .jpg, .jpeg, .png
and "PHOTO.PNG" taken; a PNG named "cat.jpg", a JPEG named "cat.png" and a GIF
named "gif.png" saved and shown, stored with the ending of their real type. A
text file named ".png": nothing stored; on a saved category the ticks and the
picture went from the window, and a second "OK" was not pressed there. PNGs
cut off or scrambled, and a WebP named ".png", on a new and on a saved
category: the window waiting with "OK" grayed out; after a reload the new
category stood there with its editors and no picture, the saved one with its
changed name and a broken picture. A JPEG cut off halfway saved.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-27 (Actors; Rule 16b): the tab opened, and took
a new category and an edit, for the Site Administrator, the manager and, on
OJS and OMP, the Editor and the Production Editor; the access-denied page for
a manager-level role without "Permit changes to Settings" and for every other
role; Login signed out. A Site Administrator with no role there got a
journal's tab, and the access-denied page on a press and a preprint server.
The entry page's boxes with a "Save" to press: the Site Administrator, the
manager, the Editor, an assigned Section Editor or Moderator allowed to edit.
The boxes with "Save" grayed out: a Layout Editor (OJS, OMP), and a Section
Editor or Moderator not allowed to edit. A category's page opened for every
role and signed out, and behind Login on a journal that requires signing in.
OMP: the block's "Settings" saved by the Site Administrator, the manager, the
Press Editor and the Production Editor.

<a id="fn-td22"></a>
**td22** — Live-probed 2026-12-27 (Fields, a category's page; A29), Arabic,
Hebrew and Persian, a category with an article, with none, with
sub-categories and with a picture: 1940 pixels too wide in a window of 1280
and 1980 in one of 768, none at 767 and 390 (OJS, OPS); none in English; none
on OMP at any width.

<a id="fn-td23"></a>
**td23** — Live-probed 2026-12-27 (Rules 16b, 16c, 17): ticks changed and not
saved were gone after another page of the version, a reload, closing the
workflow and another address, with no question; "Save" with no issue chosen
kept them (OJS, on a journal with issues and on one with none). Published, the
article's page named the categories, on OPS "Science > Physics", on OJS and
OMP "Physics" alone; a new version arrived with the earlier one's ticks.

<a id="fn-td24"></a>
**td24** — Not driven: no install of this version runs on MySQL or MariaDB.
The bullet is read from the code (note d) and rests on the unreleased
version's drive of 2026-11-16, whose lookup is the same.

<a id="fn-f-a3"></a>
**f-a3** — Note l: `filterByCategoryIds([$category->getId()])`, no
sub-categories. Live-probed 2026-12-27 on all three apps: note td14.

<a id="fn-f-a6"></a>
**f-a6** — Note g: a `div` carries the `href`; there is no `<a>`. The
markup dates from ojs `ea9c1cefd4` (2018-12-17, pkp/pkp-lib#4158). Walked on
this version by the report, and again 2026-12-27: note td11.
Issue report: [pkp-e2e#599](https://github.com/pkp/e2e/issues/599) ([docs/issues/U16-A6-A7-category-picture-not-link-alt-null.md](../../../../docs/issues/U16-A6-A7-category-picture-not-link-alt-null.md)), shared with [A7](#a7).

<a id="fn-f-a7"></a>
**f-a7** — Note g: OJS and OPS `alt="null"`, OMP
`alt="{$category->getLocalizedTitle()|escape|default:''}"`; the window has
no field for a description. OJS's and OPS's "null" since ojs `caa6c07dc7`
(2019), a regression. Walked on this version by the report, and again
2026-12-27: note td11.
Issue report: [pkp-e2e#599](https://github.com/pkp/e2e/issues/599) ([docs/issues/U16-A6-A7-category-picture-not-link-alt-null.md](../../../../docs/issues/U16-A6-A7-category-picture-not-link-alt-null.md)), shared with [A6](#a6).

<a id="fn-f-a8"></a>
**f-a8** — Note d ("/" is allowed) and note g: the link carries "%2F", and
`category()` looks up `$args[0]` only, the part before the first "/" once
the address is split; the part after it is read as a page number. Before a
"/" at the start stands an empty part, which no category has; a path ending
in "/" follows the rule of the part before it. The browser itself turns
"…/category/.." into the address one step up. Walked on this version by the
report, and again 2026-12-27: note td2.
Issue report: [pkp-e2e#584](https://github.com/pkp/e2e/issues/584) ([docs/issues/U16-A8-category-path-slash-wrong-page.md](../../../../docs/issues/U16-A8-category-path-slash-wrong-page.md)).

<a id="fn-f-a9"></a>
**f-a9** — `grid.category.pathAlphaNumeric` against the pattern of note d.
Walked on this version by the report, which read the sentence under "Path"
and as a notice at the top right, and again 2026-12-27: note td2. An empty box
is refused in the browser with "This field is required." instead. A press's
series window says "The series path must consist of only letters and
numbers.", in a notice alone, with nothing beside "Path".
Issue report: [pkp-e2e#483](https://github.com/pkp/e2e/issues/483) ([docs/issues/U17-OMP2-path-message-only-letters-and-numbers.md](../../../../docs/issues/U17-OMP2-path-message-only-letters-and-numbers.md)).

<a id="fn-f-a10"></a>
**f-a10** — Note h (`{if $browseCategories}` on a `LazyCollection`). Walked
on this version by the report (OJS, OPS), and again 2026-12-27: note td12.
Issue report: [pkp-e2e#603](https://github.com/pkp/e2e/issues/603) ([docs/issues/U16-A10-browse-block-empty-categories-line.md](../../../../docs/issues/U16-A10-browse-block-empty-categories-line.md)).

<a id="fn-f-a14"></a>
**f-a14** — Note k: `assignEditors()` runs once, on submission, and nothing
re-runs it when categories or ticks change later. Live-probed 2026-12-27
(OJS, OMP): note td13.

<a id="fn-f-a17"></a>
**f-a17** — `FieldUploadImage.vue` `onThumbnail()` takes any "thumbnail"
event of its upload library as a finished preview; the category window's
uploader is another (`#plupload`, note d). The report walked "Logo" on this
version; the announcement's "Image" was seen 2026-12-25
(`lines/stable-3_5_0/shared/playwright/checks/U12-stable-3_5_0/K2/k2.js`).
Live-probed 2026-12-27, all three apps: "Logo", "Favicon", "Homepage Image",
the thumbnail ("Journal thumbnail", "Press thumbnail", "Server thumbnail"), an
announcement's "Image" and a version's "Cover Image", each with the broken
preview, "Alternate text" and the 404 for "[object Event]"; at "Save" the
notice and the form's foot, the reason under the announcement's box alone.
Issue report: [pkp-e2e#600](https://github.com/pkp/e2e/issues/600) ([docs/issues/U16-A17-not-a-picture-broken-preview.md](../../../../docs/issues/U16-A17-not-a-picture-broken-preview.md)).

<a id="fn-f-a21"></a>
**f-a21** — Note d: `categoryForm.tpl` builds the help from a sample
address with `path="path"` in both windows. Live-probed 2026-12-27 on all
three apps: note td2. The
Sections OMP8 issue report
([docs/issues/U17-OMP8-series-path-help-never-shows-path.md](../../../../docs/issues/U17-OMP8-series-path-help-never-shows-path.md))
names the same help in the series window.

<a id="fn-f-a22"></a>
**f-a22** — `PKPCatalogHandler::thumbnail()` and `fullSize()` read the
category's `image`, null without a picture, and hand the folder
`categories/` itself to `downloadByPath()`: "200 OK" with the headers of a
directory and no body once the folder exists, which the first category
picture creates; before that nothing is sent. OMP's `CatalogHandler` has its
own methods, which check for the picture and send nothing. Live-probed
2026-12-27 (note td15): "200 OK" for `…/catalog/thumbnail?type=category&id={id}`
and `…/fullSize?…`, 4096 bytes promised and none sent, with a PHP warning in
the server's log ("Trying to access array offset on null"). Walked before by
the report (OJS, OPS), whose "keeps loading" was the automation's reading.
Issue report: [pkp-e2e#934](https://github.com/pkp/e2e/issues/934) ([docs/issues/U16-A22-category-no-picture-address-never-loads.md](../../../../docs/issues/U16-A22-category-no-picture-address-never-loads.md)).

<a id="fn-f-a23"></a>
**f-a23** — Note g: the page number is never compared with the total, and
an empty page's array takes the template's empty branch, which prints no
paging. Walked on this version by the report (all three apps), and again
2026-12-27: note td16.
Issue report: [pkp-e2e#1049](https://github.com/pkp/e2e/issues/1049) ([docs/issues/U16-A23-category-page-past-last-not-404.md](../../../../docs/issues/U16-A23-category-page-past-last-not-404.md)).

<a id="fn-f-a24"></a>
**f-a24** — Note d: `validate()` accepts the upload on `getimagesize()`,
which reads only the picture's header; `execute()` has stored the category
and deleted the old files when `imagecreatefrompng()` returns false and
`imagecopyresampled()` throws. A WebP file named ".png" fails there too. The
answer is 500 with an empty body, which the form's handler has nothing to
show for. Walked on this version 2026-10-13 and 2026-11-03, all three apps,
and again 2026-12-27, the WebP file and "Delete" too (note td20): 500 for
POST `…/grid/settings/category/category-category-grid/update-category`, and on
a press's series window `…/grid/settings/series/series-grid/update-series`.
`deleteImage()` clears the stored picture first, then finds no files to
delete and answers with the failure text.
Issue report: [pkp-e2e#952](https://github.com/pkp/e2e/issues/952) ([docs/issues/U17-OMP10-series-damaged-cover-save-hangs.md](../../../../docs/issues/U17-OMP10-series-damaged-cover-save-hangs.md)).

<a id="fn-f-a29"></a>
**f-a29** — Seen 2026-12-27 on OJS and OPS while another feature was driven
(Article landing page & reading), signed out, in Arabic, Hebrew and
Persian: about 2000 px of empty page
(`lines/stable-3_5_0/shared/playwright/checks/U13-stable-3_5_0/K6/k6.js`).
The search results do the same there. Live-probed again 2026-12-27, with a
press and at four widths: note td22. Live-probed 2027-01-01 in Arabic, two
runs, all three apps
(`lines/stable-3_5_0/shared/playwright/checks/U57-stable-3_5_0/K4/k4.js`):
at 1280 px the Search page on OJS and OPS 3220 px wide, before a search, with
results and with none (1280 the one width measured), a press's fitting; the
site's home on all three 3220 px at 1280, 2748 at 768 and 2767 at 767. Every
other public page read fit. Read in the code, not tested by a change:
`.pkp_screen_reader { left: -2000px }` in the default theme.

<a id="fn-f-a30"></a>
**f-a30** — Live-probed 2026-12-27, all three apps, in the wizard and in
"Filters" (note td4): with "sci" typed, a press beside the box and "Continue"
each left the chip "Applied Science", which "Review" listed and the submission
kept; "Apply Filters" gave the chip "Categories: Applied Science" over "Active
submissions (0)". The cause is that of the report on a press's "Add Entry":
the suggestion box highlights its first line and hands it over on Tab and when
the box is left (`FieldBaseAutosuggest.vue`).
Issue report: [pkp-e2e#731](https://github.com/pkp/e2e/issues/731) ([docs/issues/U70-A8-add-entry-publishes-book-nobody-chose.md](../../../../docs/issues/U70-A8-add-entry-publishes-book-nobody-chose.md)), the same cause.

<a id="fn-f-a31"></a>
**f-a31** — Note k: `AssignEditors::handle()` returns before the alert when
`assignEditors()` assigned any user. Live-probed 2026-12-27 (OJS, OMP): note
td13 for the category's tick. The section's (series') tick, the same day on
both apps, two runs each: the Funding Coordinator and the Author were the only
participants, neither the Funding Coordinator nor a manager was emailed, and
the manager's "Tasks" had no line for the submission; with nobody ticked in
the section both the email and the task came.

<a id="fn-f-a32"></a>
**f-a32** — Note k: the window's users come from a collector that leaves out
disabled accounts, and `execute()` deletes the category's rows and inserts
only the boxes sent. Live-probed 2026-12-27 (OJS, OMP): the box missing while
the account was disabled, there and unticked after "OK" and the account
enabled again; with "Cancel" the tick survived.

<a id="fn-f-a33"></a>
**f-a33** — Live-probed 2026-12-27, all three apps, with nothing moved and
after a drag: the "No Items" lines gone after "Cancel ordering", back after a
reload. The cause is that of a book's chapter list
(`OrderCategoryGridItemsFeature.cancelOrderHandler()`).
Issue report: [pkp-e2e#1059](https://github.com/pkp/e2e/issues/1059) ([docs/issues/U72-A14-cancel-ordering-hides-no-items-line.md](../../../../docs/issues/U72-A14-cancel-ordering-hides-no-items-line.md)), the same cause.

<a id="fn-f-a34"></a>
**f-a34** — Live-probed 2026-12-27, all three apps, a .jpg and then a .gif:
the category was saved with the .jpg. `UploaderHandler.handleError()` prints
the message and leaves the form's `temporaryFileId`, which the first upload
filled, as it was.

<a id="fn-f-a35"></a>
**f-a35** — Live-probed 2026-12-27, all three apps, by pressing Tab through the
window. The button has `tabindex="-1"` in lib/pkp's
`templates/controllers/fileUploadContainer.tpl`; the cause is that of the
report.
Issue report: [pkp-e2e#265](https://github.com/pkp/e2e/issues/265) ([docs/issues/U63-A6-upload-file-out-of-keyboard-reach.md](../../../../docs/issues/U63-A6-upload-file-out-of-keyboard-reach.md)), the same cause.

<a id="fn-f-omp3"></a>
**f-omp3** — Note h: `span.title`, where OJS and OPS print an `h2`. Walked
on this version by the report, and again 2026-12-27: note td12.
Issue report: [pkp-e2e#606](https://github.com/pkp/e2e/issues/606) ([docs/issues/U16-OMP3-press-browse-not-a-heading.md](../../../../docs/issues/U16-OMP3-press-browse-not-a-heading.md)).

<a id="fn-f-omp4"></a>
**f-omp4** — Note h. Walked on this version by the report, and again
2026-12-27, with only inactive series too: note td12.
Issue report: [pkp-e2e#607](https://github.com/pkp/e2e/issues/607) ([docs/issues/U16-OMP4-press-browse-block-empty-box.md](../../../../docs/issues/U16-OMP4-press-browse-block-empty-box.md)).

<a id="fn-f-ops1"></a>
**f-ops1** — Note k. Walked on this version by the report, and again
2026-12-27: notes td3 and td13. The upgraded server was seen 2026-12-27 with
the row such a server keeps put into the database; no real upgrade was run.
The stored Moderator was assigned to a new preprint with no email, the window
showed no box, "Cancel" kept the row, "OK" removed it with no message
(`execute()` deletes the category's rows, the window sending none), and the
next preprint did not get that Moderator.
Issue report: [pkp-e2e#594](https://github.com/pkp/e2e/issues/594) ([docs/issues/U16-OPS1-preprint-category-offers-no-moderator.md](../../../../docs/issues/U16-OPS1-preprint-category-offers-no-moderator.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Categories" tab: list, "Order", "Add Category" | Settings › Journal (Press, Server) › "Categories" | AFFM-013 |
| "Add Category" with a "Parent Category" (sub-category) | same tab | AFFM-014 |
| A top-level category's name; a sub-category's "Edit" | same tab | AFFM-015 |
| A row's "Remove" and its question | same tab | AFFM-016 |
| Row arrows (per row) | same tab | AFFM-017 |
| The category record (name, path, description, order, picture, parent) | — | SET-004 |
| A category's page, its picture and small copy | `catalog/category/{path}` (OPS `preprints/category/{path}`), later pages `…/{path}/{n}`, `…/fullSize`, `…/thumbnail` | ROUTE-006, AFFR-072 |
| "Browse" block {OJS OPS}, press's "Browse" block categories part {OMP} | the sidebar | AFFR-086, PLUG-001 |
| A press's featured books on its category page | category page {OMP} (*Catalog browse*) | AFFR-072 (OMP rows, handed on) |
| A preprint server's category links in its home and "Archives" header | *Sections* (cited) | AFFR-078 |
| "Categories" boxes or typing box | "Issue" / "Preprint entry" / "Catalog Entry"; wizard "For the Editors" ("For Readers" {OPS}); "Filters" | — |
| Not on this version: the categories API, the "Select Categories" window, a journal's home row of categories | — | API-010, VUE-030, VUE-054, VUE-090, AFFR-024 |

## Reference — code anchors

- Management: `lib/pkp/controllers/grid/settings/category/`
  (`CategoryCategoryGridHandler.php`, `CategoryGridCategoryRow.php`,
  `CategoryGridRow.php`, `form/CategoryForm.php`);
  `lib/pkp/templates/controllers/grid/settings/category/form/categoryForm.tpl`;
  `lib/pkp/classes/controllers/grid/feature/OrderCategoryGridItemsFeature.php`;
  each app's `templates/management/context.tpl`.
- Model: `lib/pkp/classes/category/` (`Category.php`, `Repository.php`,
  `Collector.php`, `DAO.php`); `lib/pkp/schemas/category.json`;
  `lib/pkp/classes/context/SubEditorsDAO.php`.
- Picker: OJS and OPS
  `classes/components/forms/publication/IssueEntryForm.php`, OMP
  `classes/components/forms/publication/CatalogEntryForm.php`;
  `lib/pkp/classes/components/forms/submission/ForTheEditors.php`,
  `lib/pkp/classes/components/forms/dashboard/PKPSubmissionFilters.php`,
  `lib/pkp/classes/components/forms/context/PKPMetadataSettingsForm.php`.
- Reader pages: `lib/pkp/pages/catalog/PKPCatalogHandler.php`, OJS
  `pages/catalog/index.php`, OPS `pages/preprints/index.php`, OMP
  `pages/catalog/CatalogHandler.php`; each app's
  `templates/frontend/pages/catalogCategory.tpl`;
  `lib/pkp/templates/frontend/components/breadcrumbs_catalog.tpl`,
  `lib/pkp/templates/frontend/components/pagination.tpl`; OMP
  `templates/frontend/components/monographList.tpl`.
- Browse block: each app's `plugins/blocks/browse/` (`BrowseBlockPlugin.php`,
  `templates/block.tpl`; OMP also `BrowseBlockSettingsForm.php`,
  `settings.xml`, `templates/settingsForm.tpl`).
- Locale: lib/pkp `locale/en/manager.po` (`grid.category.*`,
  `manager.categories.*`, `manager.submitWithCategories.*`,
  `manager.sections.form.assignEditors`), `common.po`
  (`common.categorySeparator`, `common.pagination`,
  `catalog.category.noItems`, `catalog.category.subcategories`,
  `catalog.sortBy.*`, `category.category`, `category.coverImage`); app
  files: `catalog.browseTitles`, `catalog.category.heading`,
  `catalog.sortBy`, OMP `catalog.noTitles`; each app's
  `plugins/blocks/browse/locale/en/locale.po`.
