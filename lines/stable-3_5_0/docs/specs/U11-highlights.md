---
name: highlights
status: verified
---

# Highlights {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Highlights are the promotional slides at the top of a journal's home page:
each one is a headline, a short text, an optional picture and a button that
takes the visitor to any web address (a call for papers, a special issue, a
new book, a conference). A Journal Manager keeps the list on the journal's
Website settings, adds and edits slides in a side panel and sets their
order; the home page shows them at once, as a carousel every visitor can
page through. When the install hosts several journals, the Site Settings
offer the Site Administrator a second, separate set for the site's own
home page, but nothing can be saved there ⚠ [A5](#a5). There is no
scheduling, no on/off switch and no reader-side setting: a saved highlight
is live until it is deleted. <sup>a</sup> <sup>td1</sup>

## Actors & permissions

A highlight belongs either to one journal or to the site (Rule 1). The
journal's list is managed on the journal's Website settings. A role
reaches them when it is at the manager level and permits changes to
settings, as Journal Manager, Editor and Production Editor do on a new
journal (a new preprint server has its manager alone). Both are read on
Users & Roles › Roles: a role at the manager level has "Journal Manager"
in the "Permission level" column ("Press Manager" on a press, "Manager" on
a preprint server), and its "Edit" window has the box "Permit changes to
Settings". The site's list is managed on the Site Settings, which only the
Site Administrator reaches, and only while the site hosts two or more
journals (Rule 12). No other role has any highlights screen. Readers need
no account. <sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See the journal's Highlights tab; add, edit, delete and reorder its highlights** | • Journal Manager, Editor and Production Editor of that journal (on a preprint server its manager alone), while the role permits changes to settings<br>• Site Administrator working in the journal (the same tab, the same panel)<br>• a manager-level role that does not permit changes to settings: no "Settings" in its menu; the settings address answers the access-denied page<br>• Section Editor, Assistant, Author, Reviewer, Reader, and Subscription Manager {OJS}: the same refusal <sup>b</sup> |
| **See the site's Highlights tab; add, edit, delete and reorder the site's highlights** | • Site Administrator, on the Site Settings, only while the site hosts two or more journals (Rule 12): the tab, "Order" and "Add Highlight" are offered, but nothing can be saved there [A5](#a5)<br>• Journal Manager: never; the Site Settings are the administrator's alone <sup>b</sup> <sup>c</sup> <sup>td1</sup> |
| **See the carousel** | • any visitor, signed in or not, on the journal's home page (its own highlights) while at least one highlight exists there (Rules 2 and 3)<br>• the site's home page shows none, because no site highlight can be saved [A5](#a5) (Rule 13) <sup>j</sup> <sup>td1</sup> |
| **Follow a slide's button** | • any visitor; the button opens the address typed into "URL", exactly as typed (Rule 4) ⚠ [A2](#a2) <sup>e</sup> |

## Fields & validation

The "Add Highlight" and "Edit Highlight" side panels carry the same five
fields and one "Save" button; no field is marked required on the panel.

A save that fails validation is refused in place: the panel stays open and
the message sits under each flagged field. At the foot of the panel,
beside "Save", stand "Please correct one error." (or "Please correct {n}
errors.") and a "Jump to next error" button. A click or the space bar on
that button brings the first flagged box into view; the Enter key stops
before it, as on the journal's settings forms ⚠ [Journal identity & About
pages A16](U07-journal-identity-and-about-pages.md#a16). A screen reader
also meets one "Go to {field}: {message}" button per fault, which the
screen does not show. "Save" is grayed out until every flagged box is
changed. A notice on the page also reads "The form was not saved because
{n} error(s) were encountered. Please correct these errors and try again."
for a few seconds. <sup>d</sup> <sup>e</sup>

"Title", "Description" and "Button Label" are entered per language when the
form has more than one: a language button at the top of the panel shows the
second language's boxes, labelled "{Field} in {language}" (Rule 11). With
two form languages each of these boxes, in either language, carries a globe
icon: at the left edge of "Title" and "Button Label", and under the text at
the left on "Description". Pointing at it shows "{n}/2 languages
completed", and a screen reader hears the same, n being how many of the two
languages are filled. <sup>d</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Title" | yes, in the primary language | One line of formatted text: a "Formatting" button on the box opens bold, italic, underline, superscript and subscript; the box refuses a line break (Enter does nothing). Empty on save: "This field is required." (with two or more form languages, on an edit: "You must complete this field in {language}.", naming the primary language). Shown as the slide's headline and as the row's name in the list, where its formatting prints as tags ⚠ [A3](#a3) <sup>d</sup> <sup>n</sup> |
| "Description" | no | Formatted text with bold, italic, superscript, subscript and a link control. Shown under the headline on the slide; an empty description leaves the slide with headline and button only <sup>d</sup> <sup>n</sup> |
| "URL" | yes | Plain text under the hint "The full URL, including https://, for the button in the highlight." Any non-empty text is accepted and becomes the button's address as typed: nothing checks that it is a web address ⚠ [A2](#a2). Empty: "This field is required." <sup>e</sup> |
| "Button Label" | yes, in the primary language | Short plain text under the hint "The label, such as Read More, for the button in the highlight."; the text on the slide's button. Empty: "This field is required." (the primary-language wording as for "Title") <sup>d</sup> <sup>e</sup> |
| "Image" | no | An upload box ("Upload File"; "Drop files here to upload") that takes image files only. Any other file is refused and nothing is sent. Its name is listed in the box with a "Remove file" link and "You can't upload files of this type." under it, and the panel counts the refusal as a form error: "Please correct one error." and "Jump to next error" appear beside "Save", and "Save" and "Upload File" are grayed out. A picture dropped in the box next uploads and clears both messages; the screen then shows the picture in place of the box and the refused name. A file over the server's upload limit is likewise refused in the box, with "File is too big ({size}MiB). Max filesize: {limit}MiB.", and nothing is sent. A chosen image shows a preview (a screen reader hears it as "Preview of the currently selected image."; nothing is printed) and an "Alternate text" box under the guidance "Describe this image for visitors viewing the site in a text-only browser or with assistive devices. Example: "Our editor speaking at the PKP conference.""; "Remove" clears the image, "Restore Original" brings back the image the highlight had when the panel opened (Rule 10a). Some pictures are refused only at "Save" (Rule 10b). Saved with the highlight; shown on the slide with the alternate text as the picture's description (Rule 10) <sup>g</sup> |

## Rules & state

1. **Scope.** Every highlight belongs to exactly one journal, or to the site.
   A journal's list holds only its own highlights and its home page shows
   only those; nothing is shared between journals. The site's list and the
   site's home page carry none of the journals' highlights; they are for
   the site's own, and stay empty because no site highlight can be saved
   ([A5](#a5)). <sup>a</sup> <sup>j</sup> <sup>td1</sup>
2. **Where the carousel shows.** On the home page the carousel is the first
   block under the header. Below it come, in this order:
   - on a journal, the homepage image, "About the Journal",
     "Announcements" and "Current Issue";
   - on a press, the homepage image, "About the Press", "Featured", "New
     Releases" and "Announcements";
   - on a preprint server, the homepage image, "Announcements", the
     preprint search box, "Latest preprints" and "About the Server".

   The image, the about text and the announcements show only when their own
   setting is on; a journal's current issue, once one is published, and a
   preprint server's search box and list need none. The image leaves this
   place for the header when "Show the homepage image as the header
   background." is ticked. No other page shows highlights but the site's
   home page, which has a place for the site's own (Rule 13). <sup>j</sup>
   <sup>td2</sup>
3. **No highlights, no carousel.** While the list is empty the home page
   carries no carousel, no heading and no empty frame: the next block moves
   up. The list itself reads "No items found." <sup>j</sup>
4. **What a slide shows.** One slide per highlight, in the list's order
   (Rule 9): the image when there is one, then the headline
   ("Title"), the "Description" text and a button carrying the "Button
   Label" whose link is the "URL" as typed. With two or more highlights
   the carousel has a "Previous slide" and a "Next slide" arrow and one
   dot per slide; with one highlight the slide shows alone, without arrows
   or a dot. The arrows stop at the ends: "Previous slide" is disabled on
   the first slide and "Next slide" on the last. The dots show which slide
   is on and do nothing when pressed ⚠ [A6](#a6). A screen reader also
   hears the heading "Highlights" above the carousel. <sup>j</sup>
5. **Adding.** "Add Highlight" above the list opens the "Add Highlight"
   panel (Fields & validation). "Save" closes the panel; with no reload
   and no further step the new highlight appears as the last slide on the
   home page and as the last row of the list, except from the 101st
   highlight on, when the list drops to its first 100 rows until a reload
   ⚠ [A12](#a12). <sup>a</sup> <sup>d</sup>
6. **Editing.** "Edit" on a row opens the "Edit Highlight" panel with the
   row's values filled in, the current image previewed. "Save" closes the
   panel and the row shows the new title in place; the slide changes on the
   next load of the home page. <sup>a</sup> <sup>d</sup>

6a. **Closing a panel without "Save".** Either panel closes with its close
   control, with Escape in "URL" or "Button Label" (in "Title" and
   "Description" Escape does nothing) or with a click outside the panel.
   No warning shows and nothing is saved then; leaving the page does the
   same. After "Edit Highlight" is closed this way, a changed "URL" or
   "Alternate text" is dropped. "Title", "Description" and "Button Label",
   in each language, keep the unsaved text: the row shows the unsaved
   title, "Edit" reopens the panel with all of it, and the next "Save",
   even one changing another box, stores it. Only a reload before editing
   again puts the saved text back ⚠ [A4](#a4). <sup>a</sup> <sup>d</sup>

7. **Ordering position of a new highlight.** A new highlight always goes
   last, whatever ordering was saved before. <sup>i</sup>
8. **Deleting.** "Delete" on a row opens the "Delete Highlight" dialog:
   "Are you sure you want to delete {title}? This action can not be
   undone." (the title printed with its formatting: a bold word shows bold)
   with "Yes" and "No". "Yes" removes the row, the slide and the
   highlight's image file; "No" closes the dialog and keeps everything.
   <sup>h</sup>
9. **Reordering.** "Order" above the list switches the list into ordering
   mode: "Order" is replaced by "Save Order" and "Cancel", "Add Highlight"
   is grayed out, the rows' "Edit" and "Delete" buttons give way to an up
   and a down arrow per row (read to a screen reader as "Increase position
   of {title}" and "Decrease position of {title}"). The arrows move the row
   one place; the first row's up arrow and the last row's down arrow do
   nothing. "Save Order" saves the order shown and leaves ordering mode;
   the home page follows the saved order. On a list of more than 100
   highlights the list then shows only its first 100 rows until a reload
   ⚠ [A12](#a12). While the list holds a highlight whose replacement
   picture was refused (Rule 10b), "Save Order" fails and saves only a part
   of the moves ([A11](#a11)). <sup>i</sup>

9a. **Leaving ordering mode without saving.** "Cancel" leaves ordering
   mode without saving ⚠ [A1](#a1): the rows stay where the arrows put
   them until the page is reloaded, which shows the saved order again.
   Ordering mode is kept while the manager visits another side tab of
   Setup and comes back: "Save Order", "Cancel" and the moved rows are
   still there. Leaving the page (another address, a reload) drops the
   unsaved moves with no warning. With an empty list "Order" still enters
   ordering mode, and "Save Order" then shows the dialog "Error / An
   unexpected error has occurred. Please reload the page and try again."
   with "OK", which returns the normal header ⚠ [A8](#a8). <sup>i</sup>

10. **The image.** A saved image is kept as a file of the journal's public
    files, one per highlight, and shown on the slide with the "Alternate
    text" as its description. It is deleted with the highlight.
    <sup>g</sup>

10a. **Removing or replacing the image.** While "Edit Highlight" shows a
    picture, the "Image" box offers "Remove" and no way to upload another
    (a screen reader still meets the hidden upload box and "Upload File").
    "Remove" clears the picture together with its "Alternate text" box and
    brings back the drop box and "Upload File"; "Restore Original" then
    brings back the picture and its alternate text. "Remove" then "Save"
    deletes the file and leaves the slide text-only. "Remove", a new upload
    and "Save" put the new picture in the old one's place; the new picture
    arrives with an empty "Alternate text" box ⚠ [A9](#a9). <sup>g</sup>

10b. **A picture refused at "Save".** PNG, JPEG, GIF and WebP pictures are
    saved. The app refuses a picture of a type it does not store, such as a
    BMP or an SVG, and one whose file name's extension does not match the
    kind of picture it holds, such as a PNG named "photo.jpg": the panel
    stays open with "There was an error uploading this image." under
    "Image", printed one letter to a line on both panels ⚠ [A11](#a11). On
    "Add Highlight" nothing has been added, and "Remove" and "Save" in the
    same panel add the highlight once, without a picture. On "Edit
    Highlight" the old picture should stay; instead it is deleted and the
    slide is left empty ⚠ [A11](#a11). <sup>g</sup>

11. **Languages.** The panel's text fields are entered in each language
    ticked under "Forms" on the journal's Languages settings; the site's
    panel offers every language the site has. Only the primary language is
    required. The list shows each highlight's title in the language the
    panel is viewed in when it has one, otherwise in the primary language;
    the slide follows the visitor's language the same way, falling back to
    the primary language for any text not entered in theirs. In the French
    interface the Highlights side tab, the list's heading and the
    carousel's screen-reader heading read "En vedette".
    <sup>d</sup> <sup>l</sup>
12. **The site's tab exists only on a multi-journal site.** The Site
    Settings show their "Highlights" tab (under "Site Setup") only while
    the site hosts two or more journals, public or not; a site with
    exactly one journal has no site-level highlights screen. The same rule hides the site's
    "Appearance", "Announcements" and "Plugins" tabs and the Site Setup
    side tabs "Settings", "Information" and "Navigation": a
    one-journal site shows only "Site Setup" with "Languages", "Bulk
    Emails", "Statistics" and "ORCID". The rule belongs to *Site
    settings*. <sup>c</sup> <sup>td3</sup>
13. **The site's home page.** The site's highlights belong to the site's
    own home page, the page that lists the hosted journals. The place of
    their carousel is first under the header, above the site's about text,
    the announcements and the list of journals. None can be saved
    ([A5](#a5)), so that page opens with no carousel. The site's address
    opens that page while no "Journal redirect" is set (Settings that
    modify behavior), except on a site where exactly one journal is public
    ("Enable this journal to appear publicly on the site" is ticked for it
    alone). There the address goes straight to that journal's home, for
    visitors and the Site Administrator alike, however many journals the
    site hosts. <sup>k</sup> <sup>td1</sup> <sup>td4</sup>
14. **Live at once, for everyone.** A highlight is public from the moment
    it is saved: there is no draft state, no publish step, no date range
    and no per-role visibility. <sup>a</sup> <sup>m</sup>
15. **The programming interface.** The Highlights panel lists, adds,
    edits, deletes and orders highlights through the install's
    programming interface, which programs outside the apps can also call
    (the address is in the footnote). With each highlight listed, the
    interface gives the address to read it back from on its own. For a
    journal's highlight that address points at the site, not the journal.
    At the site's address no request for highlights succeeds ([A5](#a5)),
    so no highlight can be read back there ⚠ [A10](#a10); at the
    journal's own address it is returned to the Journal Manager and the
    Site Administrator and refused to a visitor who is not signed in. The
    panel never reads one highlight on its own, so no screen meets this.
    <sup>p</sup> <sup>td5</sup>
16. **A press upgraded from OMP 3.4** {OMP}.
    OMP 3.4 promoted books and series on a press's home page with "spotlights" (no screen of 3.5 shows them).
    The upgrade to 3.5 turns each spotlight it keeps (Rule 16a) into one of
    the press's highlights, in the spotlights' order. Each carries the
    spotlight's title and description in every language the spotlight had
    them, and "Read More" as "Button Label" in every form language ("En
    lire davantage" in French). Its "URL" is the full address of a catalog
    page. On a press that has English among two or more interface
    languages, that is the page in English, whatever language the visitor
    reads in and whatever the press's primary language. Its picture is that
    of the series or the book it opens: a series' image comes with an empty
    "Alternate text", a book's cover with the cover's own. It has no
    picture when that series or book has none. <sup>q</sup>

16a. **Which spotlights the upgrade keeps** {OMP}. A book's spotlight
    should become a highlight that opens that book's page, and a series'
    spotlight one that opens that series' page. Instead the upgrade keeps
    a book's spotlight only when a series has the same number as the book
    (the number the upgrade's messages below print), and the highlight
    then opens that series' page; it keeps a series' spotlight only when a
    published book has the same number as the series, and the highlight
    then opens that book's page ⚠ [OMP1](#omp1). Every other spotlight is
    dropped. Nothing on the press's screens says so; only the upgrade's
    output does, one line per spotlight: "Unable to upgrade spotlight {id}
    to a highlight because the series {id} does not exist in the press
    {id}." or "Unable to upgrade spotlight {id} to a highlight because the
    submission {id} does not exist in the press {id}." <sup>q</sup>

## Side effects

- No email is sent and no notification or task is raised by adding,
  editing, reordering or deleting a highlight. <sup>m</sup>
- Nothing is written to any log by those actions (server files no screen shows; the footnote names them). <sup>m</sup>
- The image is stored as a file in the journal's public files directory. A
  new upload replaces it, under the same name when the new picture is of
  the same kind, and it is deleted when it is removed or the highlight is
  deleted (Rules 10, 10a). <sup>g</sup>
- Deleting a journal deletes its highlights and their images with it
  (*Hosted journals* owns the deletion). <sup>m</sup>

## Settings that modify behavior

The feature has no setting of its own: no enable box, no count, no
placement choice. Three settings owned elsewhere change what is seen: <sup>a</sup>

- **"Theme"** (Website settings › Appearance › Theme; default "Default
  Theme", the only theme a stock install offers). The carousel, its arrows
  and dots are the default theme's. *Appearance & theming* owns the theme.
  <sup>o</sup>
- **"Journal redirect"** ("Press redirect" on a press, "Server redirect"
  on a preprint server; Site Settings › Site Setup › Settings; default
  blank, shown only on a multi-journal site). With a journal chosen, the
  site address opens that journal's home instead of the site's home page,
  the page the site's highlights belong to; with the blank choice saved
  again the site address opens the site's home page as Rule 13 says. *Site
  settings* owns it. <sup>k</sup>
- **"Forms"** column (Website settings › Setup › Languages; default: the
  primary language only). Each language ticked adds that language to the
  panel's "Title", "Description" and "Button Label" (Rule 11). *Languages &
  locales* owns it. <sup>d</sup>

## Cross-feature interactions

- *Site settings* owns the Site Settings page, the rule that hides its
  tabs on a one-journal site (Rule 12) and "Journal redirect" (Rule 13);
  this spec owns what the site's "Highlights" tab does.
- *Appearance & theming* owns the theme and the homepage image the
  carousel sits above (Rule 2); the carousel's look is the default theme's.
- *Hosted journals* owns creating and deleting journals; a deleted
  journal's highlights go with it (Side effects).
- *Languages & locales* owns the "Forms" languages that give the panel its
  language fields (Rule 11).
- *Announcements* is the neighbouring tab under Setup; nothing is shared:
  a highlight is not an announcement and appears in no announcement list
  or feed. <sup>a</sup>
- *Navigation menus & site chrome* owns the header and footer around the
  home page; the carousel is content between them.

## Canonical scenarios

Every scenario runs on a scratch journal with throwaway accounts, because
highlights change the home page and the seeded journal keeps its
defaults. Each scenario's accounts, seeding and the mail catcher's
address are in its footnote.

1. **Add, edit and delete a highlight**

   Given: Journal Manager, on a scratch journal with no highlights, with a
   throwaway Section Editor, Author, Reader and Subscription Manager {OJS},
   and a throwaway account whose only role is at the manager level with
   "Permit changes to Settings" unticked.

   - **The empty list**: open Settings › Website › Setup › Highlights: the
     list reads "No items found." with "Order" and "Add Highlight" above
     it; in a second browser, signed out, the journal's home page carries
     no carousel (Rules 3, 5, 9).
   - **An empty save**: press "Add Highlight": the "Add Highlight" panel
     opens with "Title", "Description", "URL", "Button Label" and "Image",
     none marked required; press "Save" with nothing filled: the panel
     stays open, "This field is required." sits under "Title", "URL" and
     "Button Label", "Please correct 3 errors." and a "Jump to next error"
     button appear beside "Save" at the foot of the panel, and "Save" is
     grayed out; a screen reader also meets the buttons "Go to Title: This
     field is required.", "Go to URL: This field is required." and "Go to
     Button Label: This field is required.", which the screen does not
     show (Fields).
   - **The page notice**: at that same "Save", a notice on the page reads
     "The form was not saved because 3 error(s) were encountered. Please
     correct these errors and try again." for a few seconds (Fields).
   - **The jump to the first error**: scroll the panel down until "Title"
     is out of view and click "Jump to next error": "Title", the first
     flagged box, comes into view (Fields).
   - **The first highlight**: type "Call for papers" in "Title",
     "Submissions open until June." in "Description",
     "https://example.org/cfp" in "URL" and "Read more" in "Button Label",
     leave "Image" empty and press "Save": the panel closes and "Call for
     papers" is the list's only row, with no reload; signed out, the home
     page shows the slide as the first block under the header, the
     headline "Call for papers", "Submissions open until June." and a
     "Read more" button, alone, without arrows or a dot (Rules 2, 4, 5,
     14).
   - **The second highlight, with a picture**: press "Add Highlight", type
     "Annual conference" in "Title", "Programme and registration." in
     "Description", "https://example.org/conference" in "URL" and
     "Register" in "Button Label"; drop a text file (notes.txt) in
     "Image": "notes.txt" is listed in the box with "Remove file" and
     "You can't upload files of this type." under it, "Please correct one
     error." and "Jump to next error" appear beside "Save" (a screen
     reader also meets "Go to Image: You can't upload files of this
     type."), "Save" and "Upload File" are grayed out, and nothing is
     sent; drop a PNG picture instead: "Please correct one error." and the
     message under the box are gone, and a preview of the picture ("Preview
     of the currently selected image." is its description for a screen
     reader) with an "Alternate text" box stands in place of the box and
     "notes.txt"; type "Conference hall" in "Alternate text" and press
     "Save": "Annual conference" is the last row; signed out, the home page
     now has two slides, "Call for papers" first and "Annual conference"
     last, with the "Previous slide" and "Next slide" arrows and one dot
     per slide, and the second slide shows the picture with "Conference
     hall" as its description (Fields; Rules 4, 5, 10).
   - **An edit closed without "Save"**: press "Edit" on "Annual
     conference", type "https://example.org/changed" over the address in
     "URL" and "Main hall" over the text in "Alternate text", leave the
     other boxes alone and close the panel with its close control: no
     warning shows; press "Edit" on "Annual conference" again: "URL" reads
     "https://example.org/conference" and "Alternate text" "Conference
     hall" (Rule 6a).
   - **Edit**: in that "Edit Highlight" panel the row's values are filled
     in and the picture is previewed; press "Remove": the picture is
     cleared together with its "Alternate text" box, and the drop box and
     "Upload File" are back; press "Restore Original": the picture is back,
     with "Conference hall" in "Alternate text"; press "Remove" again,
     change "Title" to "Annual conference 2027" and press "Save": the
     panel closes and the row reads "Annual conference 2027" in place;
     signed out, the home page's second slide reads "Annual conference
     2027" and is text-only, with no picture (Fields; Rules 6, 10a).
   - **Delete**: press "Delete" on "Annual conference 2027": the "Delete
     Highlight" dialog asks "Are you sure you want to delete Annual
     conference 2027? This action can not be undone." with "Yes" and
     "No"; press "No": the dialog closes and the row is still there;
     press "Delete" again, then "Yes": the row is gone and, signed out,
     the home page shows "Call for papers" alone again, without arrows or
     a dot (Rules 4, 8).
   - **A picture refused at "Save"**: press "Add Highlight", type "Open
     day" in "Title", "https://example.org/open-day" in "URL" and "Visit"
     in "Button Label", drop a PNG picture named "photo.jpg" in "Image"
     and press "Save": the panel stays open with "There was an error
     uploading this image." under "Image", printed one letter to a line
     ⚠ [A11](#a11), and, signed out, the home page still shows "Call for
     papers" alone; press "Remove", then "Save": the panel closes and the
     list holds two rows, "Call for papers" and one "Open day"; signed
     out, the home page's second and last slide is "Open day", with no
     picture (Rules 5, 10b).
   - **Nothing else happens**: no email arrived in the mail catcher from
     these saves and deletes, and the header's Tasks panel holds no task
     (Side effects).
   - **A manager-level role that may not change settings**: sign in with
     the account whose role has "Permit changes to Settings" unticked: its
     menu has no "Settings"; open the Website settings at the address the
     Journal Manager used: the access-denied page (Actors row 1).
   - **Control**: Section Editor, Author, Reader and Subscription Manager
     {OJS} each sign in and open the Website settings at the address the
     Journal Manager used: each gets the access-denied page (Actors
     row 1). <sup>s1</sup>

2. **Reorder the highlights**

   Given: Journal Manager, on a scratch journal with three highlights
   "First", "Second" and "Third", added in that order.

   - **Ordering mode**: on Settings › Website › Setup › Highlights press
     "Order": "Order" is replaced by "Save Order" and "Cancel", "Add
     Highlight" is grayed out, and each row's "Edit" and "Delete" give way
     to an up and a down arrow (Rule 9).
   - **The ends**: press the up arrow on "First" and the down arrow on
     "Third": nothing moves (Rule 9).
   - **A move saved**: press the up arrow on "Third" twice: the rows read
     "Third", "First", "Second"; press "Save Order": ordering mode ends,
     "Order" is back above the list and "Edit" and "Delete" on each row,
     with the rows still "Third", "First", "Second"; reload the tab: the
     same order; signed out, the home page's slides come "Third", "First",
     "Second" as "Next slide" walks them (Rules 4, 9, 9a).
   - **A new highlight after a saved order**: press "Add Highlight", type
     "Fourth" in "Title", "https://example.org/fourth" in "URL" and "Open"
     in "Button Label" and press "Save": "Fourth" is the last row, under
     "Second", and, signed out, the last slide on the home page (Rules 5,
     7).
   - **Control**: before "Save Order", signed out, the home page showed the
     slides "First", "Second", "Third", the order they were added in
     (Rules 4, 5). <sup>s2</sup>

3. **Read the carousel as a visitor**

   Given: any visitor, signed out, on a scratch journal with three
   highlights: "Call for papers" with the description "Submissions open
   until June.", the button "Read more" and the address
   "https://example.org/cfp" and no picture; "Annual conference" with a
   JPEG picture described "Conference hall", the description "Programme and
   registration." and the button "Register"; and "New book series" with no
   description and the button "Browse".

   - **The first slide**: open the journal's home page: the carousel is
     the first block under the header, showing "Call for papers",
     "Submissions open until June." and a "Read more" button, with the
     "Previous slide" and "Next slide" arrows and three dots; "Previous
     slide" is disabled (Rules 2, 4).
   - **The button**: press "Read more": the browser goes to
     "https://example.org/cfp", the address exactly as typed (Actors row
     4; Rule 4).
   - **The second slide**: back on the journal's home page press "Next
     slide": the slide shows the picture with "Conference hall" as its
     description, the headline "Annual conference", "Programme and
     registration." and a "Register" button; the second dot now shows
     which slide is on (Rules 4, 10, 10b).
   - **The last slide**: press "Next slide" again: "New book series"
     shows its headline and its "Browse" button only, no description;
     "Next slide" is now disabled and "Previous slide" is not (Fields
     "Description"; Rule 4).
   - **Control**: the seeded journal's home page, on the same install,
     shows none of these three slides (Rule 1). <sup>s3</sup>

4. **Highlights in a second language**

   Given: Journal Manager and the Site Administrator, on a site with
   English and French and no highlights of its own, hosting the seeded
   journal and a scratch journal that offers its visitors French beside
   English, has French ticked under "Forms" on Settings › Website › Setup
   › Languages and holds one highlight "Call for papers" (button "Read
   more") entered in English only.

   - **The two-language panel**: on Settings › Website › Setup › Highlights
     press "Add Highlight" and press the language button at the top of
     the panel: it shows the boxes "Title in French", "Description in
     French" and "Button Label in French" (Fields; Rule 11).
   - **The language counts**: each of the six boxes, "Title",
     "Description" and "Button Label" and their French boxes, carries the
     globe icon, and pointing at each icon shows "0/2 languages
     completed" (Fields; Rule 11).
   - **A French-only save refused**: type "Appel à contributions" in
     "Title in French", "Lire" in "Button Label in French" and
     "https://example.org/appel" in "URL", leave "Title" and "Button
     Label" empty and press "Save": the panel stays open with "Please
     correct 2 errors." and "This field is required." under "Title" and
     under "Button Label" (Fields; Rule 11).
   - **Saved in both languages**: type "Second call" in "Title" and "Read
     on" in "Button Label" and press "Save": the panel closes and "Second
     call" is the last row (Rules 5, 11).
   - **The list in French**: open the same tab with "/fr_CA" in place of
     "/en" in its address: the side tab reads "En vedette" instead of
     "Highlights"; the rows read "Call for papers" and "Appel à
     contributions", the first in its primary-language title because it
     has no French one (Rule 11).
   - **The slides in French**: signed out, open the home page with
     "/fr_CA" in place of "/en" in its address: one slide reads "Call for
     papers" with the button "Read more", its primary-language text, and
     the other "Appel à contributions" with the button "Lire" (Rule 11).
   - **An edit emptying the primary language**: with "/en" back in the
     address, press "Edit" on "Second call" and press the language button:
     "Title in French" reads "Appel à contributions" and "Button Label in
     French" "Lire"; clear "Title" and press "Save": the panel stays open
     with "You must complete this field in English." under "Title" (Fields
     "Title"; Rules 6, 11).
   - **The site's highlights, Site Administrator**: open Administration ›
     Site Settings › Site Setup › Highlights: the list reads "No items
     found." with "Order" and "Add Highlight" above it; press "Add
     Highlight" and press the language button at the top of the panel: it
     shows "Title in French", "Description in French" and "Button Label in
     French"; close the panel with its close control and leave "Save"
     alone, because nothing can be saved here [A5](#a5); signed out, the
     site's address opens the site's home page, which lists the journals
     and carries no carousel (Actors row 2; Rules 3, 11, 12, 13).
   - **Control**: signed out, the home page in English shows "Second call"
     with the button "Read on" (Rule 11). <sup>s4</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Nothing new to test**:
  - a file over the server's upload limit refused in the "Image" box
    (Fields): the same box's refusal scenario 1 meets with a text file,
    with a file larger than the limit
  - a GIF or WebP picture saved and shown (Rule 10b): the same as scenario
    1's PNG and scenario 3's JPEG
  - a BMP or an SVG refused at "Save" on "Add Highlight" (Rule 10b): the
    same message as scenario 1's PNG named "photo.jpg"
  - Escape on a plain box or a click outside the panel closing "Add
    Highlight", and leaving the page closing either panel, with nothing
    saved (Rule 6a)
  - ordering mode kept across a side-tab switch and dropped by a reload
    (Rule 9a)
  - a bold word in "Title" shown bold on the slide and in the "Delete
    Highlight" sentence (Fields "Title"; Rule 8)
  - Editor and Production Editor on the Highlights tab {OJS OMP} (Actors
    row 1): the same tab and panel scenario 1's Journal Manager uses
  - the Site Administrator working in the journal (Actors row 1): the
    same tab and panel
  - nothing written to any log (Side effects): the app's log is a file on
    the server, not a screen; scenario 1 reads the mail catcher and the
    Tasks panel
- **Register carries it**:
  - A1 ("Cancel" in ordering mode keeping the moved rows on screen; Rule
    9a)
  - A2 ("URL" accepting text that is not a web address; Fields)
  - A3 (a formatted title's tags printed in its row; Fields "Title")
  - A4 ("Edit Highlight" closed without "Save", by its close control,
    Escape or a click outside, keeping the unsaved "Title", "Description"
    and "Button Label" for the next "Save" to store; Rule 6a)
  - A5 (a site highlight added, edited, ordered or deleted, and shown in a
    carousel on the site's home page; Actors rows 2 and 3; Rule 13)
  - A6 (a dot pressed under the carousel; Rule 4)
  - A8 ("Save Order" refused, on an empty list or after a listed
    highlight was deleted in another tab; Rule 9a)
  - A9 (the image replaced on an edit emptying "Alternate text"; Rule 10a)
  - A10 (a highlight read back through the programming interface from
    the address listed with it; Rule 15)
  - A11 (a replacement picture the app refuses at "Save", which deletes
    the old one and spoils the later saves, and the refusal's message
    printed one letter to a line; Rules 9, 10b)
  - A12 (past 100 highlights, an add or a "Save Order" leaving the list
    at its first 100 rows until a reload; Rule 5)
  - OMP1 (a press upgraded from OMP 3.4 losing its book and series
    spotlights or getting them as highlights of the wrong series or
    book; Rule 16a)
- **No seed**:
  - a one-journal site with no site "Highlights" tab (Rule 12): the
    install stops being a one-journal site once its first scratch journal
    exists
  - a site with several journals and only one of them public, its address
    opening that journal's home (Rule 13): the scratch journals the other
    tests make on the install are public too
  - a press upgraded from OMP 3.4: the texts, the address and the picture
    of the highlights made from its spotlights {OMP} (Rule 16): the
    suite's press is a new install
  - a theme other than the default (Settings "Theme"): a stock install
    offers "Default Theme" alone
- **Owned by another feature**:
  - "Jump to next error" pressed with the Enter key (Fields; *Journal
    identity & About pages*)
  - the Journal Manager having no Site Settings (Actors row 2; *Site
    settings*)
  - "Journal redirect" set, the site's home page never opening (Settings;
    Rule 13; *Site settings*)
  - the home page's other blocks switched on under the carousel (Rule 2;
    *Appearance & theming*, *Announcements*)
  - a deleted journal's highlights and images going with it (Side
    effects; *Hosted journals*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-25), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A1](#a1) | Highlights list: "Cancel" in ordering mode keeps the moved rows, and the next "Save Order" saves them | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A3](#a3) | The Highlights settings list shows a title's bold word as `<b>…</b>` and "&" as `&amp;` | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A4](#a4) | "Edit Highlight" closed without "Save" keeps the unsaved title, description and button label, and the next "Save" stores them | 🐞 | medium | issues (claude), 2026-11-09 — re-verified |
| [A5](#a5) | The site administrator cannot add site highlights: "Save" leaves the panel open and "Save Order" shows an error | 🐞 | medium · crash: server | issues (claude), 2026-10-04 — re-verified |
| [A10](#a10) | Through the programming interface, a highlight cannot be read back from the address listed with it: a journal's points at the site, where every read fails | 🐞 | low · crash: server | issues (claude), 2026-11-09 — re-verified |
| [A11](#a11) | A manager's refused replacement picture deletes a highlight's old picture and leaves its home page slide empty | 🐞 | medium · crash: server | issues (claude), 2026-12-07 — re-verified |
| [A12](#a12) | Highlights list shows only its first 100 rows after adding a highlight or saving the order | 🐞 | low | issues (claude), 2026-11-09 — re-verified |
| [OMP1](#omp1) | A press upgraded from OMP 3.4 loses its book and series spotlights, or gets them as highlights of the wrong series or book | 🐞 | user-visible | — |
| [A2](#a2) | "URL" accepts any text although its hint asks for a full web address, so a slide's button can point nowhere | ❓ | user-visible | — |
| [A6](#a6) | The carousel's dots do nothing when pressed and have no name for a screen reader | ❓ | minor | — |
| [A8](#a8) | A refused "Save Order" (an empty list, or a listed highlight deleted in another tab) shows the generic "An unexpected error has occurred…" dialog | ❓ | minor | — |
| [A9](#a9) | Replacing a highlight's image on an edit empties "Alternate text", and the highlight saves without one unless it is typed again | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Highlights list: "Cancel" in ordering mode keeps the moved rows, and the next "Save Order" saves them** · 🐞 · low.
A manager who moves highlights with the arrows in ordering mode and then
presses "Cancel" expects the list to go back to the saved order. Instead
the list leaves ordering mode with the rows still where the arrows put
them. No notice says the moves were discarded, and the home page keeps
the saved order.
The list keeps showing the discarded order until the page is reloaded.
The next time the manager presses "Order", ordering mode starts from it,
and "Save Order" saves it to the home page, even when nothing was moved
that time. The same happens after a "Save Order" the server refuses: the
moved rows stay on the list as if they had been saved.
Basis: probe, 2026-10-04; 2026-12-25. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — "URL" accepts any text** · ❓ · user-visible.
The "URL" hint reads "The full URL, including https://, for the button in
the highlight.", and the profile's "Homepage URL" refuses an address
without "http://" with "Please enter a valid URL.". The highlight's "URL"
refuses nothing but emptiness: "read more" or "example.org/cfp" saves, and
the slide's button then links to that text as a path under the home page,
landing on a not-found page. Question: should the save refuse a value that
is not a full web address? Lean: yes, refuse it under the field with the
same "Please enter a valid URL." sentence; the hint already promises it.
Basis: probe, 2026-12-25. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — The Highlights settings list shows a title's bold word as `<b>…</b>` and "&" as `&amp;`** · 🐞 · low.
A manager who makes a word of a highlight's "Title" bold expects the
Highlights list to show it bold, as the home page's slide and the
"Delete Highlight" question do. Instead the list prints the title's
codes: "Special issue" with "Special" in bold reads
`<b>Special</b> issue`, and a title typed as "Books & ideas" reads
`Books &amp; ideas`.
Readers are not affected: the slide on the home page shows the title
right. In ordering mode, a screen reader hears the same codes in each
arrow's name ("Increase position of <b>Special</b> issue").
It shows for every title with formatting or with "&", "<" or ">", in a
journal's, press's or server's Highlights list.
Basis: probe, 2026-10-04; 2026-12-25. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — "Edit Highlight" closed without "Save" keeps the unsaved title, description and button label, and the next "Save" stores them** · 🐞 · medium.
A manager who changes a text in "Edit Highlight" and closes the panel
without "Save" (its close control, Escape or a click outside the panel)
expects the change dropped, as a changed "URL" or "Alternate text" is.
Instead "Title", "Description" and "Button Label", in each form language,
keep the unsaved text. The row shows the unsaved title, "Edit" reopens the
panel with all of it, and the next "Save" of the highlight, made to change
another box, stores it and puts it on the home page. Only a reload before
editing again puts the saved text back.
The same happens to a title emptied in the panel: "Save" is refused, and
once the panel is closed the row shows the title in the other form
language until a reload.
The same as [Announcements A11](U12-announcements.md#a11)
and [Institutions A2](U66-institutions.md#a2).
Basis: probe, 2026-09-30; 2026-11-06; 2026-11-09; 2026-12-25. <sup>f-a4</sup>
Report: refresh owed — the 3.5 drive of 2026-12-25 widens the Highlights part: every box entered per language ("Title", "Description", "Button Label", the second language's boxes too) keeps the unsaved text and is stored by the next "Save", where the report names "Title" alone; and an emptied "Title" refused at "Save" leaves the row on the other language's title after the panel is closed (2026-12-25)

<a id="a5"></a>
**A5 — The site administrator cannot add site highlights: "Save" leaves the panel open and "Save Order" shows an error** · 🐞 · medium · crash: server.
The application fails on the server when the Site Administrator saves
or orders the site's own highlights under Site Settings › "Site Setup"
› "Highlights". "Save" in the "Add Highlight" panel leaves the panel
open, and the page shows "An unexpected error has occurred. Please
reload the page and try again." for a few seconds; reloading does not
help. "Order" is offered on the empty list, and "Save Order" shows
"Error / Call to a member function getId() on null".
No site highlight can be created, so the list keeps reading "No items
found." and the site's home page shows no carousel.
The tab is offered only on a site that hosts two or more journals
(presses on OMP, preprint servers on OPS).
Basis: probe, 2026-10-04; 2026-11-05; 2026-12-25. <sup>f-a5</sup> <sup>td1</sup>
Report: refresh owed — the report's Impact says that an OJS site upgraded from 3.4 with `[features] highlights` on keeps its site highlights; the 3.4 code read on 2026-12-25 has no install or upgrade step that creates the highlights tables (`HighlightsMigration`, `I9262_Highlights` are in none of its `dbscripts/xml` files), so only a site whose tables someone made by hand could hold any, which also takes the ground from the Severity paragraph's "It would be high if …" (2026-12-25)

<a id="a6"></a>
**A6 — The carousel's dots are not buttons** · ❓ · minor.
A visitor who presses a dot under the carousel expects to move to that
slide. Pressing a dot does nothing, and a screen reader hears no name for
the dots; only the arrows move the slides. Question: should the dots move
to their slide and carry a name? Lean: yes; the dots look like the usual
slide picker, and the arrows alone make a long carousel slow to page.
Basis: probe, 2026-12-25. <sup>f-a6</sup>

<a id="a8"></a>
**A8 — A refused "Save Order" shows a generic error** · ❓ · minor.
With no highlights "Order" still switches the list into ordering mode, and
"Save Order" shows "Error / An unexpected error has occurred. Please reload
the page and try again. / OK"; "OK" returns the normal header. Refusing
the save is right, but the dialog is the generic one and nothing needs
reloading. The same dialog shows when "Save Order" is refused because a
highlight on the list was deleted meanwhile in another tab; after "OK"
the list keeps the moved rows and still shows the deleted one until a
reload ([A1](#a1)). Question: should "Order" be offered on an
empty list, and should the dialog say why the save was refused? Lean: gray
"Order" out while the list is empty, and say in the dialog when a listed
highlight no longer exists. Basis: probe, 2026-09-16; 2026-11-06;
2026-12-25. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — Replacing the image empties "Alternate text"** · ❓ · minor.
A manager who replaces the picture in "Edit Highlight" expects the
"Alternate text" to stay until changed. Instead "Remove", which has to
come before a new upload (Rule 10a), takes the "Alternate text" box away with the old picture, and
the new picture brings an empty one. Unless the text is typed again the
highlight saves without an alternate text. Question: should the alternate
text survive a replaced picture? Lean: keep it; the emptied box is easy to
miss, and a picture without a description fails visitors on assistive
devices. Basis: probe, 2026-12-25. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — Through the programming interface, a highlight cannot be read back from the address listed with it** · 🐞 · low · crash: server.
The apps' own screens never read one highlight on its own, so no user of
them meets this. A program listing a journal's highlights through the
install's programming interface (Rule 15) gets, with each highlight, the
address to read it back from, and expects it to give the highlight.
The address points at the site instead of the journal. There the
journal's Journal Manager is refused with "The current role does not
have access to this operation." and the Site Administrator's request
fails with a server error. At the journal's own address the highlight is
returned to the Journal Manager and the Site Administrator. A visitor
who is not signed in is refused at both addresses.
Since: 2023-10-12 · Basis: probe, 2026-11-09; 2026-12-25. <sup>f-a10</sup> <sup>td5</sup>

<a id="a11"></a>
**A11 — A manager's refused replacement picture deletes a highlight's old picture and leaves its home page slide empty** · 🐞 · medium · crash: server.
A manager replaces a highlight's picture in "Edit Highlight" with a
picture the app refuses at "Save": one whose file name's extension does
not match the kind of picture it holds (a PNG named `photo.jpg`), or a
picture of a type the app does not store, such as a BMP or an SVG. The
panel stays open with "There was an error uploading this image.", printed
one letter to a line, but the old picture is already deleted.
Reopened without a reload, the panel still shows the old picture. After
a reload the "Image" box shows no picture, only an empty "Alternate text"
box with "Remove" and "Restore Original", and on the home page that
highlight's slide is an empty grey band in place of its picture, headline,
text and button. Nothing tells the manager that the old picture is gone.
Later saves go wrong too. A "Save" of that highlight that leaves "Image"
alone keeps the panel open with the same image error, although the other
change is stored. "Save Order" on its list makes the application fail on
the server: an "Error" window opens, and only the moves above that
highlight are saved; the rows stay as moved until a reload.
"Remove" and "Save" on that highlight end all of this, with a text-only
slide; "Remove" and a picture the app accepts put the slide right.
A file that is not a picture, such as a PDF, does not reach it: the
"Image" box refuses it before "Save", and the old picture stays.
On "Add Highlight" the message is printed one letter to a line too, but
nothing is lost there.
A regression, not a choice (code reading): until 2026-10-14 such a picture was stored in place of the old one.
Since: 2026-10-14 (pkp/pkp-lib#13512; code reading) · Basis: probe, 2026-12-07; 2026-12-25. <sup>f-a11</sup> <sup>td6</sup>
Report: refresh owed — the 3.5 drive of 2026-12-25 adds two consequences the report does not name: while the highlight keeps the refused `temporaryFileId`, every later `Repository::edit()` of it runs `handleImageUpload()` again, so a "Save" of another box is refused with the image error though the change is stored, and `HighlightsController::order()`, which has no `catch`, answers 500 after saving the rows above it; an SVG and a BMP were driven on the three apps (the report: a BMP on OJS); and step 6's box shows no "Upload File", which is there for a screen reader only, so "Remove" comes before the new upload; and the message is printed one letter to a line on "Add Highlight" too, where `HighlightsController::add()` answers the same bare string from its `catch`, while the report shows it on "Edit Highlight" alone and calls the add clean (2026-12-25)

<a id="a12"></a>
**A12 — Highlights list shows only its first 100 rows after adding a highlight or saving the order** · 🐞 · low.
A manager who adds a 101st highlight or a later one expects it as the
list's last row, as on a shorter list. Instead "Save" closes the "Add
Highlight" form and the list drops to its first 100 rows: the new
highlight is not among them, nor are the earlier ones past the
hundredth, and nothing says rows are hidden. A reload shows them all,
the new one last, and the home page's carousel shows the new highlight
at once. "Save Order" on a list of more than 100 drops it to its first
100 rows the same way, though the order of every highlight is saved.
Editing or deleting a highlight leaves the list whole. The cut comes
from the server: after an add the list is fetched again, and "Save Order"
brings its own answer. Both hold at most 100 highlights, and the page
replaces its rows with them.
Basis: probe, 2026-11-06; 2026-11-09; 2026-12-25. <sup>f-a12</sup>

### OMP

<a id="omp1"></a>
**OMP1 — A press upgraded from OMP 3.4 loses its book and series spotlights, or gets them as highlights of the wrong series or book** · 🐞 · user-visible.
A Press Manager whose press is upgraded from 3.4 expects each spotlight
to become a highlight that opens the same book or series. Instead a
book's spotlight is dropped unless a series happens to share the book's
number, and then becomes a highlight whose "Read More" button opens that
series; a series' spotlight is dropped unless a published book happens
to share the series' number, and then opens that book (Rule 16a).
The picture follows the page: a book's spotlight shows that series' image,
and a series' spotlight that book's cover. Nothing on the press's screens
says spotlights were dropped; only the upgrade's output names them.
Since: 2023-10-11 · Basis: probe, 2026-12-18; 2026-12-25. <sup>f-omp1</sup>

### Retired

<a id="a7"></a>
**A7 — Raw keys on the carousel's arrows in the French interface** · ✅ · retired. Overturned: a missing translation is no finding.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-25: OJS
`f773b2bdae`, OMP `2b54ca0344` and OPS `a01504111a`, each with lib/pkp
`f8d3de8bd3`; lib/ui-library `0f33b2fca9` (OJS, OMP) and `71c96fb7a6`
(OPS), which hold the same files under `src`. Labels are resolved app
locale first, then lib/pkp; no app overrides a key quoted here.
"Live-probed 2026-12-25" in a note is the drive of that code on
`stable-3_5_0`, on OJS, OMP and OPS, each step at least twice per app,
unless the note says otherwise. The older probes, walks and test runs were
driven on the apps' development line unless a note names `stable-3_5_0` or
3.5; they stay as the history of a claim, and where one differs from the
drive of 2026-12-25 that drive counts.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-25 (Purpose; Actors rows 2 and 3; Rules 1 and
13; A5), as the Site Administrator on an install with several journals
(presses, servers): Administration › Site Settings › "Site Setup" ›
"Highlights" read "No items found." with "Order" and "Add Highlight".
"Save" in a filled-in "Add Highlight" left the panel open with the typed
values, no text under a field or beside "Save", "Save" not grayed out, and
the notice "An unexpected error has occurred. Please reload the page and
try again." for about five seconds; a second press failed the same way,
and closing the panel asked nothing. After a reload the list was empty.
"Order", then "Save Order" showed "Error", "Call to a member function
getId() on null", "OK". Signed out, the site's home page had no carousel.
Code: notes a and f-a5.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-25 (Rule 2), signed out, on two scratch
contexts per app, one with every block of the home page switched on and one
with none, with one and with two highlights: the carousel came first on
both. Below it, with every block on: OJS the homepage image, "About the
Journal", "Announcements", "Current Issue"; OMP the image, "About the
Press", "Featured", "New Releases", "Announcements"; OPS the image,
"Announcements", the search box (with the category's name beside it),
"Latest preprints", "About the Server". With none on: OJS "Current Issue"
(an issue was published), OMP nothing, OPS the search box and "Latest
preprints". With "Show the homepage image as the header background."
ticked the image was in the header. Of 19 to 20 addresses per app, two
not-found pages included, only the home page and its `/index` address
carried a carousel. Code: note j.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-25 (Rule 12), as the Site Administrator. With
the one seeded context: "Site Setup" alone, with "Languages", "Bulk
Emails", "Statistics", "ORCID"; `admin/settings#highlights` opened
"Languages". With a second one: also "Appearance", "Announcements" and
"Plugins", and under "Site Setup" "Settings", "Information", "Languages",
"Navigation", "Highlights", "Bulk Emails", "Statistics", "ORCID"; the same
with all but one of the contexts not public. Code: note c.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-25 (Rule 13), on a copy of each app's install
with two site rows written into `highlights` and `highlight_settings` by
hand, a state the screens cannot make: the site's home page showed both in
a carousel first under the header, above the about text, the announcements
and the list of journals, and `publicknowledge`'s home showed neither. The
site's tab listed both. "Save" in "Edit Highlight" failed as td1 tells for
a new highlight; "Save Order" and "Yes" in "Delete Highlight" showed td1's
"Error" dialog, and after its "OK" the rows stayed as the arrows had put
them until a reload (A1); nothing had changed in the database. An upgrade
from 3.4 leaves no such rows on its own: OJS 3.4 (`080fc03646`, lib/pkp
`c0bff44f51`) offers highlights with `highlights` on in the `[features]`
section of `config.inc.php`, but none of its `dbscripts/xml` install and
upgrade files names `HighlightsMigration` or `I9262_Highlights`, so the two
tables are there only when someone created them apart (code; PKP's three
3.4 datasets have none). On 3.5 `I9262_Highlights` creates them when they
are missing. `PKPIndexHandler::getHighlights()` and
`AdminHandler::getHighlightsListPanel()` read the site's rows straight from
the database, while edit, order and delete go through the interface that
fails (note f-a5).

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-25 (Rule 15; A10): the journal's list at
`{journal}/api/v1/highlights` gave the highlight an address (`_href`) that
starts at `index`. There the Journal Manager got 401 "The current role does
not have access to this operation.", the Site Administrator 500, a
signed-out request 401. At the journal's own address the two got the
highlight (200) and the signed-out request 401. The site's list,
`index/api/v1/highlights`, answered the administrator 500. From outside the
browser, with the manager's API key, list, add, edit, order and delete at
the journal's address answered 200, and the tab showed the result. The
panel's own requests held none for one highlight. Code: notes p and f-a10.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-25 (Rules 9, 10b; A11), on a scratch context
with English and French under "Forms" and a highlight that has a PNG and the
alternate text "Conference hall": "Remove", then a PNG named "photo.jpg", a
BMP or an SVG, then "Save": 400
`{"image":"There was an error uploading this image."}`, the message one
letter to a line, the old file gone from the folder. Reopened without a
reload: the old picture. After a reload: no picture, an empty "Alternate
text", "Remove", "Restore Original", the drop box and "Upload File" in the
page for a screen reader only. The signed-out slide: an empty grey band. A
WebP and a JPEG picture were stored and shown. So was a GIF, both on "Add
Highlight" and, after "Remove", over the PNG on "Edit Highlight": 200, the
panel closed with no message, the file stored as `{id}.gif` (the PNG gone),
the picture on the signed-out slide and in the panel after a reload. Another
box ("URL") changed and saved while the picture was still refused: 400 with
the image error, the new "URL" there after a reload. "Order", rows moved,
"Save Order": 500 and an "Error" dialog; after "OK" the rows stayed moved;
after a reload a move above that highlight was kept, also on the home page,
and a move below it was not. "Remove" and "Save" on it: 200, and "Save
Order" worked again. On "Add Highlight" "photo.jpg" was refused with the
same message, one letter to a line on OJS, OMP and OPS alike, no row was
added, and "Remove" and "Save" added one row. Test run 2026-12-25, OMP,
scenario 1: the message under "Image" on "Add Highlight" read "T h e r e
w a s …", each letter a piece of text of its own. Code: note f-a11.

<a id="fn-a"></a>
**a — the two panels and their shared code.** Journal scope:
`PKPManagementHandler::website()` builds `getHighlightsListPanel()` (a
`HighlightsListPanel` with a `HighlightForm`, items filtered by
`filterByContextIds([$context->getId()])`) and
`templates/management/website.tpl` mounts `<highlights-list-panel>` as the
`highlights` side tab of the "Setup" tab (label `common.highlights`, between
"Announcements" and "Lists"). Site scope: `AdminHandler::settings()` builds
the same panel with `withSiteHighlights(Collector::SITE_ONLY)` and
`templates/admin/settings.tpl` mounts it under "Site Setup" behind
`$componentAvailability['highlights']` (note c). Panel: ui-library
`components/ListPanel/highlights/HighlightsListPanel.vue` (header title,
"Order"/"Save Order"/"Cancel", "Add Highlight", row "Edit"/"Delete",
`Orderer` arrows) and `HighlightsEditModal.vue` (a side modal wrapping
`PkpForm`). The list the tab opens with is read in full
(`getHighlightsListPanel()` sets no limit); the list the panel fetches again
after an add (`GET highlights`, whose `count` it ignores) is capped at 100
by `HighlightsController::MAX_COUNT` (A12); the home page has no cap.
Shared-code evidence: the three checkouts share one lib/pkp, both components
are the same file in each, and the app-level `api/v1/highlights/index.php`
only mounts the lib/pkp controller. No app overrides
`getHighlightsListPanel()`. Nothing on either panel offers a schedule, a
toggle or a visibility choice, and the record has no such property:
`lib/pkp/schemas/highlight.json` has nine properties (`_href`, `contextId`,
`description`, `id`, `image`, `sequence`, `title`, `url`, `urlText`) and
nothing else. The migration `I9262_Highlights` creates the tables on an
upgrade; on OMP it also turns a 3.4 press's spotlights into highlights
(Rules 16, 16a; OMP1). Live-probed 2026-09-16 (Purpose; Rules 5, 14), OJS,
OMP and OPS: the side tab reads "Highlights", fifth under Setup between
"Announcements" and "Lists" (fourth on OPS, whose Setup has no "Information"
tab); "Save" closes the panel by itself, the row appears without a reload,
and the slide is on the home page at once, in a second signed-out browser
too. The panels offer only the five fields and "Save". Live-probed
2026-11-06 (Rule 5), OJS, OMP and OPS `main`, twice each: a scratch
journal's tab opened with 31 highlights lists 31 rows and with 101 lists
101, with no pager, and the home page shows every slide (note f-a12).
Live-probed 2026-12-25 (Purpose; Rules 1, 5, 6, 6a, 14): the tab, the panel's
five fields and "Save"; a new highlight last in the list and on the home
page without a reload; two contexts with a highlight each listed and showed
their own alone, and `publicknowledge` and the site none; no draft, date or
visibility control.

<a id="fn-b"></a>
**b — who reaches the panels.** The Website settings page is guarded by
`CanAccessSettingsPolicy` (added in `ManagementHandler::authorize()` for the
`settings` op): a Site Administrator group, or a `ROLE_ID_MANAGER` group
with `permitSettings`. `registry/userGroups.xml`: on OJS and OMP the
manager, editor and productionEditor groups carry `permitSettings="true"`
(the roster's `editor.diana` is "Journal editor", manager level,
seed-facts); OPS ships one manager-level group (manager; its Moderator is a
sub-editor). The API (`HighlightsController::getRouteGroupMiddleware()`)
admits `ROLE_ID_MANAGER` and `ROLE_ID_SITE_ADMIN`; with no context in the
request `getSiteRoleAssignments()` keeps only `ROLE_ID_SITE_ADMIN`, and the
role check that follows then fails for the administrator too (note f-a5).
Sub-editors, assistants, authors, reviewers and readers have no settings op:
`management/settings/website` answers the access-denied page ("The current
role does not have access to this operation.", the shared `Handler`
refusal). Live-probed 2026-09-16 (Actors rows 1–2), OJS, OMP and OPS, on a
scratch journal: its manager, editor and production editor reach the tab
with "Order" and "Add Highlight" (the manager alone on OPS, whose
`registry/userGroups.xml` installs no editor or productionEditor group); the
section editor, assistant (editorial board member on OPS), author, reviewer
and reader get the access-denied page at `management/settings/website` and
their navigation has no "Settings"; the journal manager gets the same page
at the site's settings address and at `/index/en/admin`.
Live-probed 2026-12-25 (Actors rows 1–2): journal manager, journal editor and
production editor (OJS, OMP), the manager (OPS) and the Site Administrator
each added, edited, reordered and deleted highlights on a scratch context.
The "Permission level" column read "Journal Manager" (OJS), "Press Manager"
(OMP), "Manager" (OPS); OPS lists no Editor or Production Editor. A user
whose one role is at that level with "Permit changes to Settings" off had
no "Settings" in the menu and got the access-denied page at the settings
address; so did, on OJS, a user whose one role is Subscription Manager, and
the section editor, assistant, author, reviewer (OPS installs none) and
reader. The manager got that page at the Site Settings and at `/admin`.

<a id="fn-c"></a>
**c — the site tab's availability.**
`AdminHandler::siteSettingsAvailability()` sets `highlights` (with
`siteAppearance`, `navigationMenus`, `announcements`, `siteTheme`,
`siteInfo`, `siteConfig`, `siteAppearanceSetup`, `sitePlugins`) to
`app()->get('context')->getCount() !== 1`: the tab shows on a site with no
journal or with two or more, and never with exactly one. On a fleet the
seeded `publicknowledge` is alone until the first scratch context is
created. `siteSetup`, `languages`, `bulkEmails`, `statistics` and
`orcidSiteSettings` are always `true`, and `templates/admin/settings.tpl`
has no other side tab under "Site Setup": what each count shows is note
td3's to see. The no-journal end (`getCount()` 0) is code only: a fleet
always has `publicknowledge`.
Live-probed 2026-12-25: note td3.

<a id="fn-d"></a>
**d — the panel's form.** `PKP\components\forms\highlight\HighlightForm`:
`FieldRichText` `title` (label `common.title`, multilingual),
`FieldRichTextarea` `description` (`common.description`, multilingual, size
large), `FieldText` `url` (`common.url`, description
`manager.highlights.url.description`), `FieldText` `urlText`
(`manager.highlights.urlText` "Button Label", description
`manager.highlights.urlText.description`, multilingual, size small),
`FieldUploadImage` `image` (`manager.highlights.image` "Image", upload
through the `temporaryFiles` API). The form's locales are
`$context->getSupportedFormLocaleNames()` at journal scope and the site's
`getSupportedLocaleNames()` at site scope (`HighlightForm::getLocales()`);
on the test installs the site is installed with `en,fr_CA`
(`make-test-config.js`, `installed_locales`) while `publicknowledge` and
every scratch context have only `en` under "Forms" (seed-facts), so the
journal's panel is single-language and the site's should offer English and
French. The default page's submit button is `common.save` "Save"
(`FormComponent`). Errors: `form.errorOne` / `form.errorMany`, the
`form.errorA11y` "Go to {$fieldLabel}: {$errorMessage}" buttons. Edit: the
panel pre-fills every field whose name is a key of the row's item
(`openEditModal`), and a successful edit replaces the item in the list from
the response (`formSuccess`); a successful add re-fetches the list
(`this.get()`) and the new item lands last by sequence (note i). Live-probed
2026-09-16 (Fields), OJS, OMP and OPS: no field carries a required mark
(`required: false` on all five); the empty save keeps the panel open with
"Please correct 3 errors." under the fields, above "Save", one "Go to
{field}: This field is required." button per fault, a "Jump to next error"
button and "Save" disabled; the journal's panel is single-language until
French is ticked under "Forms", then "Title", "Description" and "Button
Label" gain a "Title in French" (and so on) box hidden behind a "French"
button at the top of the panel, with "URL" and "Image" single; the site's
panel offers English and the "French" button with no tick; a French-only add
is refused on the English "Title" and "Button Label". Live-probed 2026-11-06
(Fields), OJS `2db1d0b008`, OMP `828150a8f`, OPS `0acd73102d`, twice each:
every refused save (the empty add, one fault, the French-only add, "Button
Label" emptied on an edit, a refused picture) also showed the page notice
`form.errors` "The form was not saved because {n} error(s) were encountered.
Please correct these errors and try again." (n = 3, 1, 2, 1, 1); with French
under "Forms" every "Title", "Description" and "Button Label" box of "Add
Highlight", English and French, carried `form.multilingualProgress` "0/2
languages completed", and an "Edit Highlight" with the English "Title" and
"Button Label" filled read "1/2 languages completed" for those two and "0/2"
for "Description". Test run 2026-11-12 (Fields), OJS: the count is not a
printed line; it is a `.-screenReader` span inside an `aria-hidden` globe
icon button at the box's start (20×24 at the left of "Title" and
"Description", 40×40 over the left edge of "Button Label"), and hovering the
icon shows the tooltip "0/2 languages completed" on all six boxes; filling
"Button Label" turned it to "1/2 languages completed". OMP and OPS read the
same count text on the six boxes (the shared `pkp-lib` form component).
Live-probed 2026-12-25 (Fields; Rules 5, 6, 6a, 11), which corrects the places
above: the count of errors and "Jump to next error" stand in the panel's
foot to the left of "Save"; the "Go to {field}: {message}" buttons are
`.-screenReader`, not drawn. With "Title" out of view, a click or Space on
"Jump to next error" brought it into view and Enter moved the panel about a
third of the way (the "Go to" buttons the same); the focus stayed on the
button. The globe icon is at the left edge of "Title" and "Button Label"
and in a strip under the text area, at the left, on "Description". "Save"
stayed disabled until each flagged box had changed, and the page notice was
gone after nine seconds. With one form language there was no icon and no
language button.

<a id="fn-e"></a>
**e — validation and the unchecked URL.** `Repository::validate()` runs the
schema's rules (`PKPSchemaService::getValidationRules()`), then
`ValidatorFactory::required()` for the schema's required props (`sequence`,
`title`, `url`, `urlText`): on an add a multilingual prop is required in the
primary locale with `validator.required` "This field is required."; on an
edit, an emptied primary-locale value gets `form.requirePrimaryLocale` "You
must complete this field in {$language}." when more than one locale is
allowed, `validator.required` otherwise; `sequence` is filled by the
controller before validation (`HighlightsController::add()`,
`getNextSequence()`). `url` is `"type": "string"` with
`"validation": ["nullable"]`: the schema's `"format": "uri"` is not among
the rules `addPropValidationRules()` applies (only `type` and `validation`
are), so no URL shape is checked, and `highlights.tpl` prints
`$highlight->getUrl()|escape` straight into the button's `href`. Compare the
profile form's "Homepage URL", which refuses with "Please enter a valid
URL." (the profile spec, its Fields table). Live-probed 2026-09-16 (A2; the
"URL" and "Button Label" rows), OJS, OMP and OPS: "read more" saves with no
message, the slide's button `href` is `read more`
(`/index.php/{journal}/read%20more`) and lands on "404 Not Found";
`https://example.org/cfp` and an address with query and fragment are kept as
typed; the hints print verbatim.
Live-probed 2026-12-25: the empty save, both wordings of the empty message, and
`https://example.org/cfp?a=1&b=two#top` carried and opened unchanged by the
slide's button.

<a id="fn-g"></a>
**g — the image.** `FieldUploadImage` sets `acceptedFiles: 'image/*'` and
`maxFilesize` = `Application::getIntMaxFileMBs()` (PHP's
`upload_max_filesize`; the test servers run on PHP's default, 2M, so the box
reads "Max filesize: 2MiB.", seed-facts "Picture uploads beyond the file
name"); Dropzone refuses the rest client-side, and because the PKP
`form.dropzone.*` strings (`dictInvalidFileType` "Files of this type can not
be uploaded.", `dictFileTooBig`) are passed to the field as options the Vue
field never maps onto Dropzone, Dropzone's own English defaults print: "You
can't upload files of this type." and "File is too big ({size}MiB). Max
filesize: {limit}MiB.". Labels `common.upload.addFile` "Upload File",
`form.dropzone.dictDefaultMessage` "Drop files here to upload",
`common.upload.thumbnailPreview`, `common.altText` "Alternate text",
`common.altTextInstructions` "Describe this image for visitors viewing the
site in a text-only browser…", `common.remove`, `common.upload.restore`
"Restore Original". On save `Repository::handleImageUpload()` copies the
temporary file to `<public files>/highlights/{highlightId}.{ext}`
(`copyContextFile` for a journal, `copySiteFile` for the site) and stores
`name`, `uploadName`, `dateUploaded`, `altText`; `edit()` deletes the old
file when the image is emptied or a new `temporaryFileId` arrives, and
`delete()` deletes it with the highlight. A failed copy answers
`api.400.errorUploadingImage` "There was an error uploading this image." The
slide's `<img>` uses `Highlight::getImageUrl()` (base URL + the public files
path + `highlights/{uploadName}?{timestamp}`) and `getImageAltText()`. A
test asserts the `<img>` element, its alternate text and the stored file.
Live-probed 2026-09-16 (the "Image" row; Rule 10; Side effects), OJS, OMP
and OPS: a `.txt` and a 101 MiB file are refused in the box with the two
Dropzone sentences and no request is sent; the file lands as
`public/journals/{id}/highlights/{highlightId}.png` (OJS),
`public/presses/{id}/…` (OMP), `public/contexts/{id}/…` (OPS); the slide's
`<img>` carries the typed `alt` and no width or height attributes (the
template sets none); "Remove" › "Save" deletes the file and the slide is
text-only; a new upload over a PNG keeps the same file name with a new
`dateUploaded`, so whether the old file is deleted first is code only
(`edit()` deletes it when a new `temporaryFileId` arrives); the new preview
shows with an empty "Alternate text" box and the saved record's `altText` is
empty (A9); "Delete" › "Yes" removes the file. The refusal as a form error:
`FieldUpload.vue` `onError()` pushes Dropzone's message into the field's
errors (`set-errors`), which the form counts like a validation fault
(`form.errorOne`, the "Go to Image: …" button, "Save" disabled);
`onAddFile()` clears the errors when the next file is added, and the "Upload
File" button is `:disabled="!!uploadFile"`, so it grays out from the refused
drop on; Dropzone keeps the refused file's preview entry (its name and
"Remove file", `dictRemoveFile`) in the box. Test run 2026-09-17 (the
"Image" row; scenario 1), OJS, OMP and OPS, on a scratch context's "Add
Highlight" panel with the four text fields filled: after `notes.txt` the box
lists "notes.txt" with "Remove file" and "You can't upload files of this
type." under it, "Upload File" is disabled, "Please correct one error.", the
button "Go to Image: You can't upload files of this type." and "Jump to next
error" sit above a disabled "Save", and no temporary-file request was sent;
after the PNG (OJS) the preview `<img>` (its `alt` "Preview of the currently
selected image."; no printed caption), the "Alternate text" box and "Remove"
show, "notes.txt" with "Remove file" is still listed under them beside the
PNG's own entry, the summary and the field message are gone and "Save" is
enabled. On OMP the suite's scenario 1 asserts that whole shape, before and
after the PNG, and was green on its first run the same day. Live-probed
2026-11-06 (Rule 10; the "Image" row), OJS, OMP and OPS `main`, twice each:
the slide's `<img>` loads from
`/public/{journals|presses|contexts}/{id}/highlights/{highlightId}.png?{timestamp}`
(200 `image/png`; the 400 × 400 picture shown at 430 × 430), the public
files directory being relative on the test installs since 2026-09-24
(seed-facts); a 101 MiB file is refused with "File is too big (101MiB). Max
filesize: 2MiB."; a new PNG over a stored one keeps the file name with a new
modification time.
Live-probed 2026-12-25 (the "Image" row; Rules 10, 10a; Side effects): a `.txt`
and a PDF refused in the box with nothing sent; after the PNG that followed
`notes.txt` the screen showed the picture, "Alternate text" and "Remove"
alone, the drop box with "notes.txt", "Remove file" and "Upload File" being
`.-screenReader` while a picture shows (this corrects "still listed"
above). "Remove" took the "Alternate text" box away and brought the drop
box, "Upload File" and "Restore Original"; "Restore Original" brought back
the picture and "Conference hall"; a JPEG over a PNG was stored as
`{id}.jpg`, `{id}.png` gone; a PNG over a PNG keeps the name; "Remove" ›
"Save" and "Delete" › "Yes" removed the file. The site's folder is code
only while the site's save fails (A5). Refused pictures: note td6.

<a id="fn-h"></a>
**h — deleting.** `HighlightsListPanel.vue` `openDeleteModal()`: dialog
title `manager.highlights.delete` "Delete Highlight", message
`manager.highlights.confirmDelete` with `{$title}` replaced by the localized
title, actions `common.yes` (warnable, sends `DELETE highlights/{id}`
through the POST override) and `common.no`; on success the item is filtered
out of the list. The title is a rich-text value (note n) and the dialog
renders its formatting. Live-probed 2026-09-16 (Rule 8), OJS, OMP and OPS:
the dialog is titled "Delete Highlight", its sentence prints "Bold title
one" bold, not its tags; "No" keeps the row, the file and the slide; "Yes"
removes all three, and the focus then lands on the page body, not the panel.
Live-probed 2026-12-25: the same, a bold word in the question included, and the
file gone after "Yes".

<a id="fn-i"></a>
**i — ordering and the Cancel defect.** `HighlightsListPanel.vue`:
`isOrdering` swaps the header buttons ("Order" → `i18nSaveOrder`
`grid.action.saveOrdering` "Save Order" + `common.cancel`) and disables "Add
Highlight" (`:disabled="isOrdering"`); the row actions show `<Orderer>`
instead of "Edit"/"Delete" (its drag handle is hidden by the panel's CSS,
leaving the up/down buttons with the screen-reader texts `common.orderUp` /
`common.orderDown`). `orderUp()` / `orderDown()` splice the local items
(no-op at the ends). `saveOrder()` numbers the items 0…n and sends
`PUT highlights/order` (`HighlightsController::order()`, which edits each
`sequence` and returns the list by `sequence` ascending). The "Cancel"
button is `@click="isOrdering = false"` and nothing else: the locally
reordered items stay on screen (A1). A new highlight gets
`getNextSequence()` = the highest saved sequence + 1, hence last (Rule 7);
`Collector::getQueryBuilder()` orders by `sequence` ascending everywhere
(panel and home page). "Save Order" on an empty list: the request is refused
(400, `api.highlights.400.noOrderData` "Highlight order could not be saved
because no ordering information was found.") and the panel shows the generic
error dialog instead (A8). Live-probed 2026-09-16 (Rules 7, 9, 9a), OJS
(twice), OMP and OPS: every clause as written; the drag handle is not
visible; after "Cancel" the rows stay moved on screen while the panel's own
list request, the home page and a reload show the saved order (A1); a
side-tab switch and back keeps "Save Order", "Cancel" and the moved rows; a
reload or another address drops them with no browser prompt; a fourth
highlight added after a saved order lands last in the list and on the home
page.
Live-probed 2026-12-25 (Rules 7, 9, 9a): every clause again, the empty list's
dialog and the kept ordering mode after a visit to "Announcements" and
"Lists" included; on a list of 101 "Save Order" left 100 rows until a
reload (note f-a12).

<a id="fn-j"></a>
**j — the carousel.**
`lib/pkp/templates/frontend/components/highlights.tpl`:
`<div class="highlights">` with a screen-reader `<h2>` `common.highlights`,
a `.swiper` with one `li.swiper-slide` per highlight (`-has-image` and the
`<img>` when `getImage()`; `h3.swiper-slide-title` =
`getLocalizedTitle()|strip_unsafe_html`; `.swiper-slide-desc` =
`getLocalizedDescription()`; `a.swiper-slide-button.pkp_button` with
`getUrl()` and `getLocalizedUrlText()`), then `.swiper-pagination`,
`button.swiper-button-prev`, `button.swiper-button-next`. Included as
`{if $highlights->count()}` (no block at all when empty) at the top of
`ojs/templates/frontend/pages/indexJournal.tpl` (after the
`Templates::Index::journal` hook, before the homepage image, the
description, the announcements and the current issue),
`omp/templates/frontend/pages/index.tpl` and
`ops/templates/frontend/pages/indexServer.tpl` (same position), and of each
app's `indexSite.tpl` (before `.about_site`, the announcements and the
journals list). `PKPIndexHandler::getHighlights()` filters by the current
context's id, or `SITE_ONLY` on the site page, so the two sets never mix;
each app's `IndexHandler::index()` assigns it identically. The default theme
of each app loads Swiper (`DefaultThemePlugin.php`, `js/lib/swiper/`) and
`js/main.js` initialises `.swiper` with `navigation`,
`pagination: {type: 'bullets'}`, `autoHeight`, and a11y messages
`plugins.themes.default.prevSlide` "Previous slide" /
`plugins.themes.default.nextSlide` "Next slide" (each app's theme locale;
the OMP and OPS `fr_CA` theme locales lack both keys, A7); the three apps'
theme files are identical for this block. Live-probed 2026-09-16 (Rules 2–4;
Actors row 3), OJS, OMP and OPS: the `.highlights` block is the first child
of the page block after the header (the blocks below it are note td2's to
see); with one highlight the arrows and the dot are in the page but hidden
(Swiper's `swiper-button-lock` / `swiper-pagination-lock`); with three,
"Next slide" moves 1→2→3, the current dot carries `aria-current="true"`,
"Next slide" is `aria-disabled` on the last slide and "Previous slide" on
the first, no wrap-around; the pagination is initialised without
`clickable`, so a dot press changes nothing and the dots have no accessible
name (A6); the `<h2>` "Highlights" is `pkp_screen_reader`; `/about`,
`/announcement`, `/search`, `/login`, `/user/register` and the archive,
catalog or preprints page carry no block. The site's home page as found
lists the journals with no `.highlights` block.
Live-probed 2026-12-25 (Rules 1, 3, 4; Actors row 3): with one highlight the
arrows and the dot not displayed; with two, both arrows and two dots; with
three, "Previous slide" disabled on the first and "Next slide" on the last,
no wrap, a pressed dot changing nothing; no block on an empty list; the
carousel the same signed out, as a reader and as a section editor. The
order of the home page's blocks: note td2.

<a id="fn-k"></a>
**k — the site's home page.** `PKPHandler::getTargetContext()`: with one
context the site path redirects to it; with two or more it consults the
site's redirect (`getSiteRedirectContext()`, the "Journal redirect" setting,
`admin.settings.redirect`, on the site's Settings form) and shows the site
index only when none is set; each app's `IndexHandler::index()` follows that
before rendering `indexSite.tpl`. Live-probed 2026-09-16 (Rule 13; the
redirect bullet), OJS, OMP and OPS: with one journal on the fleet
`/index.php/index` landed on `publicknowledge`'s home; with scratch contexts
it opened the site index listing the journals, with no carousel (A5, no site
highlight exists); the setting's label reads "Journal redirect" / "Press
redirect" / "Server redirect" with a blank first option selected by default;
with a scratch journal chosen and saved the site address opened that
journal's home, carousel first; with the blank option saved again it opened
the site index. The site's Settings form refuses every save until "Site
Name" is filled (empty on a fresh test install; "Test site" was typed on the
three fleets).
Live-probed 2026-12-25 (Rule 13; "Journal redirect"): with one context the site's
address opened its home; with several, the site's home page. On a copy of
the install with all but one context not public it opened that context's
home, signed out and as the Site Administrator, and with none public the
site's home page: `getTargetContext()` counts the enabled contexts only
(`getAll(true)`), while note c's count takes them all. The three labels,
blank at first; set, that context's home; blank again, the site's home
page.

<a id="fn-l"></a>
**l — language fallback.** `Highlight::getLocalizedTitle()` and friends use
`DataObject::getLocalizedData()`, which falls back to the context's (or
site's) primary locale; the panel's row uses the ui-library `localize()`
helper with the same fallback. Live-probed 2026-09-16 (Rule 11), OJS, OMP
and OPS: under `/fr_CA/` the list and the slide read "Troisième en vedette"
/ "Allez" for the highlight with French text and the English title and label
for the rest; under `/en/` all English.
Live-probed 2026-12-25 (Rule 11): the same on the list and the slides in both
languages, "En vedette" in the French interface; the site's panel offered
English and French.

<a id="fn-m"></a>
**m — no side effects.** `Repository::add()`, `edit()`, `delete()` and
`HighlightsController` send no `Mailable`, create no `Notification`, and
write no event log entry; the only hooks are the generic
`Highlight::add|edit|delete`. `PKPContextService::delete()` runs
`Repo::highlight()->getCollector()->filterByContextIds([...])->deleteMany()`
when a journal is deleted, and `Repository::delete()` removes each image
file. Live-probed 2026-09-16 (Side effects), OJS, OMP and OPS: the mail
catcher's newest message predates the run and the count did not move; the
header's Tasks window is empty before and after adding, editing, reordering
and deleting, and no badge appears. The log half is a file read, not a
screen: the app's own log (`files/<app>-test/logs/app-{date}.log`) gained
only the plugin gallery's blocked fetch and the slide image's not-found
entries, nothing from highlights. Deleting a journal (Hosted Journals ›
"Remove" › "OK") removes its highlights rows and image files and leaves the
other journal's list unchanged.
Live-probed 2026-12-25 (Side effects): after an add, an edit, a reorder and a
delete no message had come to the manager or a reader, while a password
reset asked for next arrived; the Tasks window of both read "No Items"; the
server log gained no line of these actions; a deleted context took its rows
and files, another's stayed.

<a id="fn-n"></a>
**n — the rich-text boxes.** `FieldRichText.php` toolbar
`bold italic underline superscript subscript`, no plugins;
`FieldRichText.vue` forces a `<div>` root and cancels the Enter key
("Disable new line by preventing enter key"). `FieldRichTextarea.php`
toolbar `bold italic superscript subscript | link`, plugins `['link']`. The
templates print both through `strip_unsafe_html`, so formatting survives on
the slide; the panel's row, `HighlightsListPanel.vue`'s `item-title` slot,
interpolates `localize(item.title)` as text, so the tags print (A3). The
toolbar is collapsed into one overflow button labelled "Formatting".
Live-probed 2026-09-16 (the "Title" and "Description" rows), OJS, OMP and
OPS: "Alpha", Enter, "Beta" leaves `<div>AlphaBeta</div>`; "Formatting"
opens Bold, Italic, Underline, Superscript, Subscript; the "Description"
toolbar shows Bold, Italic, Superscript, Subscript and "Insert/edit link"; a
bold word is bold on the slide and in the delete dialog and `<b>…</b>` in
the row.
Live-probed 2026-12-25: the same, a title's "<", ">" and "&" printing as codes in
the row; "Bold" and a link in "Description" shown on the slide.

<a id="fn-o"></a>
**o — the theme dependence.** The carousel's markup is lib/pkp's but its
behaviour (Swiper) and styling (`styles/components/swiper.less`) are the
default theme's; `highlight.json`'s description reads "may be used by a
theme to show a slider or similar highlighted items". A child theme inherits
the default theme's script; a theme that does not include `highlights.tpl`'s
host page or Swiper shows nothing or an unstyled list (code only, no second
theme installed). Live-probed 2026-09-16 (the "Theme" bullet), OJS, OMP and
OPS: the "Theme" select offers "Default Theme" alone, and every Setup and
Appearance side tab and the theme's option list carry nothing named after
highlights.
Live-probed 2026-12-25: "Default Theme" is the only option, and no tab but
"Highlights" names highlights.

<a id="fn-p"></a>
**p — the programming interface.** `HighlightsController` serves
`{journal}/api/v1/highlights` and, at site scope, `index/api/v1/highlights`:
list, get, add, edit, delete and `highlights/order`. The panel
(`HighlightsListPanel.vue`) builds each item's address as
`apiUrl + '/' + id`, sends list, add, edit, delete and order, and never
reads `_href` nor sends the single-item `get`. Each record's `_href` comes
from `PKP\highlight\maps\Schema::mapByProperties()` (A10). Live-probed
2026-10-13 (Rule 15), OJS, OMP and OPS: the panel's "Save" sends the add to
`{journal}/api/v1/highlights` (answered 200), and the journal's list reads
from the same address (note f-a10).
Live-probed 2026-12-25: note td5.

<a id="fn-q"></a>
**q — the upgrade from OMP 3.4.** OMP's
`APP\migration\upgrade\v3_5_0\I9262_Highlights::up()` (after lib/pkp's
migration of the same name, which creates the highlights tables) walks 3.4's
`spotlights` rows: a kept spotlight becomes a highlight of its press,
`sequence` from `getNextSequence()` in the order the rows are read, `url`
built by the dispatcher as the press's `catalog/series/{path}` or
`catalog/book/{urlPath or id}` page; `migrateSettings()` copies every
`spotlight_settings` row (`title`, `description`, per locale) and adds
`urlText` `common.readMore` in each of the press's `supportedFormLocales`. A
series' `image` or a book's `coverImage` (the primary locale's first) is
copied into the public files' `highlights/` folder as the picture when there
is one. The step then
drops `spotlight_settings` and `spotlights` and deletes the press setting
`displayInSpotlight`. OJS and OPS 3.4 have no `classes/spotlight/`, so their
upgrade has nothing to convert. The file is the same at `2b54ca0344` and at
`1cd9cfbb7`, the commit walked. Live-probed 2026-12-18 (Rules 16, 16a), OMP
`main` and `stable-3_5_0`, twice each: PKP's stable-3_4_0 dataset loaded
un-upgraded (press `publicknowledge`, English and French), four spotlights
written as 3.4's `SpotlightDAO` stores them (English and French titles, an
English description): 21 a book spotlight on book 14 (published; no series
14), 22 a series spotlight on series 2 "Political Economy" (book 2 not
published), 23 a book spotlight on book 5 "Bomb Canada and Other Unkind
Remarks in the American Media" (published; series 5 "Psychology" exists), 24
a series spotlight on series 5. The upgrade exited 0 ("Successfully upgraded
to version 3.6.0.0" on `main`, "3.5.0.7" on 3.5) and logged "Unable to
upgrade spotlight 21 to a highlight because the series 14 does not exist in
the press 1." and "Unable to upgrade spotlight 22 to a highlight because the
submission 2 does not exist in the press 1."; the spotlight tables were gone
and two highlights remained, both of the press: "Book 5 spotlight" with
"URL" `…/index.php/publicknowledge/en/catalog/series/psy` and "Series 5
spotlight" with `…/publicknowledge/en/catalog/book/5`. Settings › Website ›
Setup › Highlights, as the press manager `rvaca` and as `admin`, listed
exactly those two rows in that order; each "Edit Highlight" showed Title,
Description, URL, Button Label, Image (empty) and Save, "Title" and "Button
Label" "2/2 languages completed", "Description" "1/2", "Button Label" "Read
More" and, behind "French", "En lire davantage". Signed out, the press's
home page showed the two slides with "Read More" buttons opening the
Psychology series page and the book "Bomb Canada and Other Unkind Remarks in
the American Media" (both answered 200). Kept check
`shared/playwright/checks/U11/I1218/i1218.js`.
Live-probed 2026-12-25 (Rules 16, 16a), OMP, seven upgrades of the same dataset
with the same four spotlights to 3.5.0.7 (`2b54ca0344`): the same two kept
and two dropped, with the same two messages. In two of the runs series 5
had an image and book 5 a cover with an alternate text: "Book 5 spotlight"
showed the series' image with an empty alternate text and "Series 5
spotlight" the cover with the cover's own. In two runs the press had
English alone as interface language: "URL" was
`…/publicknowledge/catalog/series/psy` and `…/catalog/book/5`, with no
language. In two runs its primary language was French, with English and
French as interface languages: `…/publicknowledge/en/catalog/…` as in the
others. A press of several languages without English gets its primary
language (code).

<a id="fn-s1"></a>
**s1 — scenario 1 seeding.** `POST scenarios/context` with `users[]`
`manager`, `sectionEditor`, `author`, `reader` and, on OJS,
`subscriptionManager` (passwords: the username twice), and one more user
whose only role is a `customRoles[]` entry of `level: 'manager'`, which
arrives with "Permit changes to Settings" unticked on the three apps
(seed-facts). A fresh scratch context has no highlights, and this scenario
adds its own through the panel, the surface under test; the kept claim-check
scripts under
`lines/stable-3_5_0/shared/playwright/checks/U11-stable-3_5_0/` drive the
panel and the home page on the three apps. The PNG picture is
`apps/ojs/playwright/fixtures/files/profile-image-400.png`, "photo.jpg" the
same file under that name, the refused file any `.txt` (the suites write
`notes.txt`). The suites assert the slide's `<img>` with its alternate text
and the stored file under the public files directory. They compare the
message under the refused "photo.jpg" with its white space left out, since it
is printed one letter to a line (A11). Signed-out reads run in a second
browser context. Mail is read in the mail catcher (Mailpit,
`http://127.0.0.1:8025`); the absence is read against a positive control the
test sends the same way (scenarios.md "Mailpit"); the Tasks panel is the
header's. The access-denied page is `management/settings/website` on the
scratch context (note b).

<a id="fn-s2"></a>
**s2 — scenario 2 seeding.** As s1 with the `manager` alone; the three
highlights ("First", "Second", "Third", each with a URL and a button
label) come in that order from the context's `highlights[]` key (scenarios.md
"`highlights[]`") or through the panel. The home page's order is read from
the slides' headlines in document order (note j's `li.swiper-slide` list)
and by pressing "Next slide"; the tab's order after a reload from the rows.

<a id="fn-s3"></a>
**s3 — scenario 3 seeding.** As s1 with the `manager` alone; the three
highlights are added through the panel in the given's order, because a
`highlights[]` entry carries no image, with "https://example.org/conference"
and "https://example.org/books" as the second and third addresses. The
picture is a real JPEG named `.jpg`; the fixtures hold none, and the kept
`K1/k1.js` (note s1) draws one in the browser (`pictures()`). The button's
address is asserted from the link (`href`, note e), since the test installs
reach no outside address. The control reads the seeded journal
`publicknowledge`'s home page signed out.

<a id="fn-s4"></a>
**s4 — scenario 4 seeding.** `POST scenarios/context` with
`context.supportedLocales: ['en', 'fr_CA']` (French under "UI" only,
seed-facts), `context.supportedFormLocales: ['en', 'fr_CA']` (French
under "Forms" too; scenarios.md "POST scenarios/context") and the
`manager`. The English-only highlight comes from `highlights[]`, a plain
string being the primary language's text, or through the panel after the
seed. The French pages are the `/fr_CA/` addresses (note l). The Site
Administrator is `admin` (password `admin`), enrolled as a manager in
every scratch context (seed-facts); the scratch context beside
`publicknowledge` is what shows the site's tab and opens the site's home
page (notes c, k). The site's languages are the install's `en,fr_CA`
(note d). The site's tab is `admin/settings#highlights` under the site's
`index` path (note c), its home page `index/` (note k). The site bullet only
reads those screens and saves nothing (A5), so it leaves nothing behind on
the install.

<a id="fn-f-a1"></a>
**f-a1 — A1 evidence.** `HighlightsListPanel.vue`, the "Cancel" button in
the header's ordering state: `@click="isOrdering = false"`; `orderUp()` /
`orderDown()` commit each move to the shared `items` through `setItems()`
(`$emit('set', …)`), and no copy of the pre-ordering list is kept, so
nothing restores it. Compare the Contributors list of a submission, whose
`cancelOrdering()` puts the rows' order from before back. Live-probed
2026-09-16, OJS (twice), OMP and OPS: after "Cancel" the rows stay moved
with "Edit" and "Delete" back and no message, while the home page and a
reload of the tab show the saved order. Walked 2026-10-04 by the issue
reporter on `stable-3_5_0`, OJS `c1cee76b95`, OMP `9c5e24246c`, OPS
`38b61882d3`: the same, and the next "Save Order" saves the moved rows. The
"Save Order" the server refuses was walked on the development line only.
Live-probed 2026-12-25: the same; "Order" and "Save Order" with nothing moved put
the discarded order on the home page, and after a "Save Order" the server
refused the rows stayed moved until a reload.
Issue report: [pkp-e2e#898](https://github.com/pkp/e2e/issues/898) ([docs/issues/U11-A1-highlights-cancel-ordering-keeps-moved-rows.md](../../../../docs/issues/U11-A1-highlights-cancel-ordering-keeps-moved-rows.md)).

<a id="fn-f-a2"></a>
**f-a2 — A2 evidence.** `lib/pkp/schemas/highlight.json` `url`:
`"type": "string", "format": "uri", "validation": ["nullable"]`;
`PKPSchemaService::addPropValidationRules()` builds rules from `type` and
`validation` only; `Repository::validate()` adds no rule of its own. The
profile's `user.json` `url` carries `"validation": ["nullable", "url"]` (the
"Please enter a valid URL." refusal). Live-probed 2026-09-16, OJS, OMP and
OPS: "read more" saves, the button's link is `read more` under the journal's
address and lands on "404 Not Found".
Live-probed 2026-12-25: "example.org/cfp" saved and its button led to a not-found
page; the profile's "Homepage URL" refused it.

<a id="fn-f-a3"></a>
**f-a3 — A3 evidence.** `HighlightsListPanel.vue` renders the row's name
through the `item-title` slot as `{{ localize(item.title) }}`, a text
interpolation that escapes the stored HTML, while the delete dialog's
message and `highlights.tpl` render it. Live-probed 2026-09-16, OJS, OMP
and OPS: a title saved as `<b>Bold title one</b>` reads that way in the
row and bold on the slide and in the "Delete Highlight" sentence. Walked
2026-10-04 by the issue reporter on `stable-3_5_0`, OJS `c1cee76b95`, OMP
`9c5e24246c`, OPS `38b61882d3`: the row, the slide and the sentence as the
entry says.
Live-probed 2026-12-25: the same; "<" and ">" print as `&lt;` and `&gt;`.
Issue report: [pkp-e2e#897](https://github.com/pkp/e2e/issues/897) ([docs/issues/U11-A3-highlights-list-title-html-codes.md](../../../../docs/issues/U11-A3-highlights-list-title-html-codes.md)).

<a id="fn-f-a4"></a>
**f-a4 — A4 evidence.** Live-probed 2026-09-16, OJS (twice), OMP and OPS:
"Edit" › the title changed to "Changed but not saved" › the panel's close
control: no dialog, the row reads "Changed but not saved", the panel
reopened after a reload shows the old title; the panel's own list request
still returns the saved title. Walked again 2026-09-30 on `main` and
`stable-3_5_0`, OJS, OMP and OPS, with the issue's kept script
`shared/playwright/checks/issues/unsaved-name-kept-after-closing-edit-panel/walk.js`
(steps 17 to 20): " Draft" added to "Open call" and the panel closed with
its close control; the row read "Open call Draft", "Edit" reopened with
it, and a "Save" that changed only "URL" stored it: after a reload the
row and "Title" read "Open call Draft". Checked against that evidence
2026-10-01. Live-probed 2026-11-06, OJS `2db1d0b008`, OMP `828150a8f`,
OPS `0acd73102d`, twice each, on a scratch journal: the close-control
steps as above, then "Edit", the title changed to "Escape draft" and
Escape pressed on "URL": the panel closed with no dialog and the row
read "Escape draft"; "Outside draft" and a click outside the panel: the
same; a reload put the saved "Open call Draft" back on the row. Walked again
2026-11-09 by the issue reporter on `main` and `stable-3_5_0`, OJS, OMP
and OPS (`checks/issues/unsaved-name-kept-after-closing-edit-panel/highlights.js`,
the report's steps 17 to 28; `stable-3_5_0` at OJS `d3e13caf53`, OMP
`eb4c09649`, OPS `ffdd27e05c`): the close control, Escape in "URL" and a
click outside each leave the unsaved title on the row, and the next
"Save" stores it.
Live-probed 2026-12-25, twice per app, on a context with English and French under
"Forms": "Title", "Title in French", "Description", "URL", "Button Label"
and "Alternate text" changed and the panel closed: reopened, the first
three and "Button Label" held the unsaved text, "URL" and "Alternate text"
the saved one; a "Save" that changed "URL" stored the unsaved texts and the
home page showed them. "Title" emptied, "Save" refused ("You must complete
this field in English."), the panel closed: the row read the French title
until a reload.
Issue report: [pkp-e2e#4](https://github.com/pkp/e2e/issues/4) ([docs/issues/U66-A2-unsaved-name-kept-after-closing-edit-panel.md](../../../../docs/issues/U66-A2-unsaved-name-kept-after-closing-edit-panel.md)).

<a id="fn-f-a5"></a>
**f-a5 — A5 evidence.** Every request the site's panel sends to
`index/api/v1/highlights` (list, add, edit, order, delete) answers 500 from
the `has.roles` middleware: `HighlightsController` lists the manager role
before the administrator's, and `HasRoles::handle()`'s role matcher calls
`$context->getId()` for it although a site-level request carries no context
(`SetupContextBasedOnRequestUrl` sets it to null). The panel's "Save" gets
no field error from a 500, so `Form.vue` `error()` shows
`common.unknownError` as a notice; `ajaxErrorCallback()` prints the answer's
own text in the "Error" dialog after "Save Order" and after "Yes" in the
delete dialog. The journals' panels, whose requests carry the journal, are
unaffected. The development line's fix, pkp/pkp-lib#13521, is not in lib/pkp
`f8d3de8bd3`; its port to 3.5 is pkp/pkp-lib#14097, open on 2026-12-21.
Walked by the issue reporter on `stable-3_5_0`, OJS, OMP and OPS, 2026-10-04
and 2026-11-05 (OJS `55963418be`, OMP `4aeacacc2a`, OPS `82faa21834`): add,
order and the typed list address answer 500 "Call to a member function
getId() on null", and the journal's own tab saves.
Live-probed 2026-12-25: note td1.
Issue report: [pkp-e2e#899](https://github.com/pkp/e2e/issues/899) ([docs/issues/U11-A5-site-highlights-cannot-be-saved.md](../../../../docs/issues/U11-A5-site-highlights-cannot-be-saved.md)). The team's copy is `pkp/pkp-lib#14096` (2026-12-21).

<a id="fn-f-a6"></a>
**f-a6 — A6 evidence.** The default theme's `js/main.js` initialises
`pagination: {type: 'bullets'}` without `clickable`, so Swiper renders the
dots as plain `<span>`s with no role or name. Live-probed 2026-09-16, OJS,
OMP and OPS: pressing the first or third dot leaves the active slide
unchanged; `aria-label` and `role` are empty on every dot; the current one
carries `aria-current="true"`.
Live-probed 2026-12-25: the same.

<a id="fn-f-a8"></a>
**f-a8 — A8 evidence.** `HighlightsController::order()` answers 400 with
`api.highlights.400.noOrderData` when no ordering arrives, and the panel's
`saveOrder()` hands any failed response to the shared `ajaxError` mixin,
which shows the `common.error` / `common.unknownError` dialog whatever the
response said. Live-probed 2026-09-16, OJS, OMP and OPS: on an empty scratch
list "Order" flips the header to "Save Order" / "Cancel"; "Save Order" sends
the request, which is refused, and the dialog "Error / An unexpected error
has occurred. Please reload the page and try again. / OK" appears; "OK"
returns the normal header. Live-probed 2026-11-06, OJS, OMP and OPS `main`,
twice each: in ordering mode with "Ord three" moved up and "Ord two" deleted
in a second tab, "Save Order" was answered 400
`{"sequence":"Highlight order could not be saved because one or more of the highlights could not be found."}`
and showed the same dialog; after "OK" the rows stayed moved and "Ord two"
stayed listed until a reload.
Live-probed 2026-12-25: both cases the same.

<a id="fn-f-a9"></a>
**f-a9 — A9 evidence.** Live-probed 2026-09-16, OJS, OMP and OPS: "Edit" on
a highlight with an image and an alternate text, a new PNG dropped in the
box: the new preview shows with "Remove" and "Restore Original" and an empty
"Alternate text" box; after "Save" the stored `altText` is empty.
`FieldUploadImage.vue` watches its value and sets the box to the new value's
`altText` whenever the value changes; a fresh upload's value has none, so
the box empties.
Live-probed 2026-12-25: note g; the highlight saved with the emptied box had an
empty alternate text on its slide.

<a id="fn-f-a10"></a>
**f-a10 — A10 evidence.** `PKP\highlight\maps\Schema::mapByProperties()`
builds `_href` with `getApiUrl('highlights/' . $item->getId())` and no
second argument, so `core/maps/Schema::getApiUrl()` falls back to
`PKPApplication::SITE_CONTEXT_PATH` (`index`); the publication, ROR and
submission-file maps pass the context's `urlPath`. Since 9984fe44707
(2023-10-12). `HighlightsController::get()` reads the highlight with
`getContext()->getId()` (lib/pkp `092ec34b0f`, 2026-10-14, in the tags from
`3_5_0-6`; before it the journal's address failed too). At the site's
address the request does not get that far: `authorize()` refuses the manager
(`user.authorization.roleBasedAccessDenied`), and the administrator meets
A5's failure in the `has.roles` middleware. Walked 2026-11-09 by the issue
reporter (`checks/issues/highlight-read-on-its-own-fails/walk.js`) on
`stable-3_5_0`, OJS `d3e13caf53`, OMP `eb4c09649`, OPS `ffdd27e05c`: the
journal's list carries `_href` `/index.php/index/api/v1/highlights/{id}`;
that address answers the journal's manager 401, the administrator 500 and a
signed-out request 401; `{journal}/api/v1/highlights/{id}` answers the
manager and the administrator 200 with the highlight and a signed-out
request 401.
Live-probed 2026-12-25: note td5.
Issue report: [pkp-e2e#974](https://github.com/pkp/e2e/issues/974) ([docs/issues/U11-A10-highlight-read-on-its-own-fails.md](../../../../docs/issues/U11-A10-highlight-read-on-its-own-fails.md)).

<a id="fn-f-a11"></a>
**f-a11 — A11 evidence.** lib/pkp `092ec34b0f` (pkp/pkp-lib#13512, Alec
Smecher, 2026-10-14, a direct commit, in the tags `3_5_0-6` and `3_5_0-7`)
adds `FileManager::isValidImage()` to
`PKP\highlight\Repository::handleImageUpload()`, which now throws
`StoreTemporaryFileException` for a file whose name's extension disagrees
with its contents. By then `Repository::edit()` has already stored the
request's image (`$this->dao->update()`, `{"temporaryFileId": N}`) and run
`deleteImage()` on the old file (the order since `9984fe44707`, 2023-10-12,
unchanged), and the same commit removed
`Repo::highlight()->delete($highlight)` from
`HighlightsController::edit()`'s `catch`, so the highlight stays saved with
no file. `Highlight::getImageUrl()` builds the address from the missing
`uploadName` and `dateUploaded`, hence `…/highlights/?`. The issue's
intention: settings uploads "should be checked for type" ("Expected Result:
The file should be rejected."). An add with a refused picture
loses nothing: `HighlightsController::add()` still deletes the new highlight
in its `catch`, which answers the same bare string as `edit()`'s, hence the
same letters (code). Live-probed 2026-10-19 on PKP's default dataset
(pkp/datasets `eaf024c`, PostgreSQL), freshly loaded, as `rvaca`, OJS, OMP and OPS `main`
(lib/pkp `042726ebf6`) and `stable-3_5_0` (`092ec34b0f`): a highlight added
with `photo.png` (stored `1.png`, shown on the slide), then "Edit",
"Remove", `photo.jpg` (a PNG under a `.jpg` name), "Save":
`PUT {context}/api/v1/highlights/1` 400
`{"image":"There was an error uploading this image."}` (a bare string; the
field printed it a character to a line), the panel open,
`public/journals/1/highlights/` empty, the stored image
`{"temporaryFileId":2}`; reopened after a reload, no picture; the home
page's slide an `<img src="…/public/journals/1/highlights/?">` that loads
nothing, the headline and button not visible in the screenshot, and on each
view
`PHP Deprecated: strtotime(): Passing null to parameter #1 … in lib/pkp/classes/highlight/Highlight.php`;
OMP and OPS the same (`…/presses/1/highlights/?`,
`…/contexts/1/highlights/?`). The same replacement with `photo2.png` under
its own name: stored and shown. Before the change, `photo.jpg` was stored as
`1.png` and shown (the development line with it reversed). A fix tried (the
picture checked in `Repository::validate()` before any write, through a new
`ValidatorFactory::temporaryFilesAreImages()`): 400
`{"image":["There was an error uploading this image."]}`, the message under
the picture, `photo.png` kept on disk, in the panel and on the slide. Kept
check `shared/playwright/checks/sync/pkp-lib-13512/followup.js`, fix
`fix-followup.diff` in the same folder. Live-probed 2026-11-06, OJS
`2db1d0b008`, OMP `828150a8f`, OPS `0acd73102d`, twice each, on a scratch
journal with English and French under "Forms": the same refusal (400
`{"image":"There was an error uploading this image."}`, the message one
letter to a line, the context's highlights folder empty); "Edit Highlight"
reopened without a reload previews the deleted `…/highlights/{id}.png` with
"Conference hall" in "Alternate text"; after a reload no preview, an empty
"Alternate text" box, "Remove", "Restore Original" and "Upload File"; the
signed-out slide an `<img src="…/highlights/?">` with natural width 0
filling the band, the headline and button pushed out of the slide's box;
each view logs the deprecation line above; a real PNG saved afterwards puts
the slide right. Walked 2026-12-07 by the issue reporter on `stable-3_5_0`,
OJS `ee8eb496d5`, OMP `e0274aa190`, OPS `1ca63f642b`, lib/pkp `b02a51381d`:
the same in every step; a BMP was walked on the development line's OJS only.
Live-probed 2026-12-25: note td6. While `image` stays `{"temporaryFileId": N}`,
every later `Repository::edit()` of the highlight finds a "new" image and
runs `handleImageUpload()` again, after `$this->dao->update()` has stored
the change: `HighlightsController::edit()` turns the exception into the
400, and `HighlightsController::order()`, which edits the highlights one by
one and has no `catch`, stops there with a 500 (`POST …/highlights/order`),
the ones before it saved.
Issue report: [pkp-e2e#1166](https://github.com/pkp/e2e/issues/1166) ([docs/issues/2026-10-19-pkp-lib-13512.md](../../../../docs/issues/2026-10-19-pkp-lib-13512.md)).

<a id="fn-f-a12"></a>
**f-a12 — A12 evidence.** The tab opens with the list
`getHighlightsListPanel()` reads in full (no limit; note a). After a
successful add `HighlightsListPanel.vue` fetches the list again
(`this.get()`, note d) with `GET highlights?count=30&offset=0`;
`HighlightsController::getMany()` ignores `count` and limits the answer to
`MAX_COUNT` (100), and the panel replaces its rows with that answer. The
home page reads every highlight (`PKPIndexHandler::getHighlights()`, no
limit). Live-probed 2026-11-06, OJS `2db1d0b008`, OMP `828150a8f`, OPS
`0acd73102d`, twice each, on a scratch journal holding 101 highlights ("Many
001" to "Many 101"): the tab listed 101 rows with no pager; after "Save" of
one more the list showed 100 rows ending "Many 099", "Many 100", the new
title and "Many 101" absent, the one list request answered with 100 items; a
reload listed 102, the new one last; the signed-out home page showed 102
slides. Walked again 2026-11-09 by the issue reporter on `main` and
`stable-3_5_0` (OJS `d3e13caf53`, OMP `eb4c09649`, OPS `ffdd27e05c`)
(`checks/issues/highlights-list-drops-past-100/walk.js`): after the 101st
and 102nd adds the list shows rows 001 to 100, the refetch answering 100
items with `itemsMax` 100; "Save Order" on 102 drops the list to 100 too,
the order of all 102 saved; Edit and Delete fetch nothing (code).
Live-probed 2026-12-25, twice per app: 100 rows after the 101st and the 102nd
add, all after a reload; an edit and a delete left the list whole; "Save
Order" sent no list request, its own answer held 100 items (`order()`
limits it to `MAX_COUNT` too) and the page took it as its rows.
Issue report: [pkp-e2e#1088](https://github.com/pkp/e2e/issues/1088) ([docs/issues/U11-A12-highlights-list-drops-past-100.md](../../../../docs/issues/U11-A12-highlights-list-drops-past-100.md)).

<a id="fn-f-omp1"></a>
**f-omp1 — OMP1 evidence.** OMP `I9262_Highlights::up()` tests
`$row->assoc_type === self::SPOTLIGHT_TYPE_BOOK` (3) and sends that branch
to the `series` lookup by `series_id = assoc_id`, building a
`catalog/series` address; every other type, `SPOTLIGHT_TYPE_SERIES` (4)
included, goes to the `submissions` lookup by `submission_id = assoc_id`
(published only), building a `catalog/book` address. 3.4's
`Spotlight::getSpotlightItem()` reads type 3 as a book and 4 as a series, so
each branch body is right for the other type: the test should name
`SPOTLIGHT_TYPE_SERIES` (the fix). The test dates from `328d82267`
(2023-10-11, pkp/pkp-lib#9262) and is in every 3.5.0 tag (`3_5_0-0` to
`3_5_0-7`) and at `2b54ca0344`. Live-probed 2026-12-18 as note q tells, OMP
`stable-3_5_0` `1cd9cfbb7`, twice: book spotlight 21 (no series 14) and
series spotlight 22 (book 2 unpublished) dropped with the two log lines;
book spotlight 23 kept as a highlight opening series 5's page, series
spotlight 24 kept as one opening book 5's page.
Live-probed 2026-12-25: note q. Series numbers are small, so on an older press a
series' spotlight would most often land on one of its first books
(inference).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Journal's Highlights panel: "Order" / "Save Order" / "Cancel" | Settings › Website › Setup › Highlights | AFFM-037 |
| "Add Highlight" (side panel) | the same tab | AFFM-038 · VUE-097 |
| Row "Edit" | the same tab | AFFM-039 |
| Row "Delete" (confirm dialog) | the same tab | AFFM-040 |
| Site's Highlights panel (same controls, site scope) | Administration › Site Settings › Site Setup › Highlights (multi-journal site only) | AFFM-219 |
| Home-page carousel: slide button, "Previous slide" / "Next slide", dots | the journal's home page; the site's home page | AFFR-017 |
| Highlights API | `highlights` (list, get, add, edit, delete) and `highlights/order` at journal scope; the list answers at most 100 ([A12](#a12)). At the site's address every request fails ([A5](#a5)); a journal highlight's `_href` points there all the same, while at the journal's address the single-item `get` reads it ([A10](#a10)). The panel never calls `get`. | API-022 |
| Highlight record shape | — | SET-015 |

## Reference — code anchors

- `lib/pkp/api/v1/highlights/HighlightsController.php` — the six
  operations, the manager/administrator role gate, `MAX_COUNT`;
  `<app>/api/v1/highlights/index.php` mounts it;
  `lib/pkp/classes/middleware/HasRoles.php` — the role check that fails at
  the site's address.
- `lib/pkp/classes/highlight/Highlight.php`, `Repository.php`, `DAO.php`,
  `Collector.php`, `maps/Schema.php` — the record, validation, image
  storage and deletion, ordering; `lib/pkp/schemas/highlight.json` — the
  shape; `lib/pkp/classes/migration/install/HighlightsMigration.php`.
- `lib/pkp/classes/components/forms/highlight/HighlightForm.php` — the
  panel's form; `lib/pkp/classes/components/listPanels/HighlightsListPanel.php`
  — the panel's server-side config and its strings.
- `lib/pkp/pages/management/ManagementHandler.php`
  (`getHighlightsListPanel()`, `website()`),
  `lib/pkp/templates/management/website.tpl` — the journal's tab;
  `lib/pkp/pages/admin/AdminHandler.php` (`getHighlightsListPanel()`,
  `siteSettingsAvailability()`), `lib/pkp/templates/admin/settings.tpl` —
  the site's tab.
- `lib/ui-library/src/components/ListPanel/highlights/HighlightsListPanel.vue`,
  `HighlightsEditModal.vue`; `components/Orderer/Orderer.vue`;
  `components/Form/fields/FieldUploadImage.vue`, `FieldRichText.vue`.
- `lib/pkp/pages/index/PKPIndexHandler.php` (`getHighlights()`),
  `<app>/pages/index/IndexHandler.php`;
  `lib/pkp/templates/frontend/components/highlights.tpl`;
  `ojs/templates/frontend/pages/indexJournal.tpl`,
  `omp/templates/frontend/pages/index.tpl`,
  `ops/templates/frontend/pages/indexServer.tpl`, each app's
  `indexSite.tpl`.
- `<app>/plugins/themes/default/DefaultThemePlugin.php` (Swiper,
  `getSwiperI18n()`), `js/main.js`, `styles/components/swiper.less`.
- `lib/pkp/classes/services/PKPContextService.php` (`delete()`) — the
  journal-deletion cascade.
- `omp/classes/migration/upgrade/v3_5_0/I9262_Highlights.php` — a 3.4
  press's spotlights turned into highlights on upgrade (Rules 16, 16a).
- Strings: `lib/pkp/locale/en/manager.po` (`manager.highlights.*`),
  `common.po` (`common.highlights`, `common.order`, `common.orderUp`,
  `common.orderDown`, `common.altText`, `common.upload.*`),
  `grid.po` (`grid.action.saveOrdering`), `api.po` (`api.highlights.*`),
  `<app>/plugins/themes/default/locale/en/locale.po`
  (`plugins.themes.default.prevSlide|nextSlide`).
